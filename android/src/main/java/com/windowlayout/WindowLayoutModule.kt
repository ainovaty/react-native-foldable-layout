package com.windowlayout

import android.app.Activity
import android.content.ComponentCallbacks
import android.content.Context
import android.content.res.Configuration
import android.hardware.Sensor
import android.hardware.SensorEvent
import android.hardware.SensorEventListener
import android.hardware.SensorManager
import android.os.Build
import android.os.Handler
import android.os.Looper
import androidx.core.util.Consumer
import androidx.window.layout.FoldingFeature
import androidx.window.layout.WindowInfoTracker
import androidx.window.layout.WindowLayoutInfo
import androidx.window.layout.WindowMetricsCalculator
import androidx.window.java.layout.WindowInfoTrackerCallbackAdapter
import com.facebook.react.bridge.Arguments
import com.facebook.react.bridge.LifecycleEventListener
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.WritableMap
import com.facebook.react.common.LifecycleState
import java.util.concurrent.Executor
import kotlin.math.abs

/**
 * Reads folds from [WindowInfoTracker] and window size from [WindowMetricsCalculator].
 * Configuration changes refresh the size. Width and height are in dp and include system bars
 * when using window metrics. Display metrics supply the size before an activity is attached.
 *
 * Attaches the tracker on host resume and detaches it at host destroy. When available,
 * [Sensor.TYPE_HINGE_ANGLE] supplies the angle in degrees between host resume and pause.
 * The main thread updates the cached snapshot. [getSnapshot] can read it from any thread.
 */
class WindowLayoutModule(private val context: ReactApplicationContext) :
  NativeWindowLayoutSpec(context), LifecycleEventListener {

  private data class Fold(
    val x: Double,
    val y: Double,
    val width: Double,
    val height: Double,
    val vertical: Boolean,
    val halfOpened: Boolean,
    val separating: Boolean,
  )

  private data class State(
    val width: Double,
    val height: Double,
    val folds: List<Fold>,
    val hinge: String?,
    val hingeAngle: Double?,
  )

  private data class WindowTracking(
    val activity: Activity,
    val adapter: WindowInfoTrackerCallbackAdapter,
    val listener: Consumer<WindowLayoutInfo>,
  )

  private val main = Handler(Looper.getMainLooper())
  private val mainExecutor = Executor { main.post(it) }

  // Written on the main thread, read from any thread.
  @Volatile private var state: State = initialState()
  @Volatile private var invalidated = false

  // Main thread only.
  private var tracking: WindowTracking? = null
  private var foldingFeatures: List<FoldingFeature> = emptyList()
  private var hingeAngle: Double? = null
  private var latestHingeAngle: Double? = null
  private var sensorManager: SensorManager? = null

  private val reportHingeAngle = Runnable {
    val angle = latestHingeAngle
    if (!invalidated && sensorManager != null && angle != hingeAngle) {
      hingeAngle = angle
      refresh()
    }
  }

  private val configurationCallbacks = object : ComponentCallbacks {
    override fun onConfigurationChanged(newConfig: Configuration) {
      main.post { refresh() }
    }

    @Deprecated("Retained for compatibility with older Android versions.")
    override fun onLowMemory() = Unit
  }

  private val angleListener = object : SensorEventListener {
    override fun onSensorChanged(event: SensorEvent) {
      if (invalidated || sensorManager == null) return
      val angle = event.values.firstOrNull()?.toDouble() ?: return
      latestHingeAngle = angle
      main.removeCallbacks(reportHingeAngle)
      val last = hingeAngle
      if (last == null || abs(angle - last) >= ANGLE_STEP) {
        hingeAngle = angle
        refresh()
      } else if (angle != last) {
        main.postDelayed(reportHingeAngle, ANGLE_SETTLE_MS)
      }
    }

    override fun onAccuracyChanged(sensor: Sensor?, accuracy: Int) = Unit
  }

  init {
    context.addLifecycleEventListener(this)
    context.applicationContext.registerComponentCallbacks(configurationCallbacks)
    // A late-created module may miss resume. Catch up only if the host is resumed when this runs.
    main.post {
      if (context.lifecycleState == LifecycleState.RESUMED) {
        onHostResume()
      }
    }
  }

  override fun getName(): String = MODULE_NAME

  override fun invalidate() {
    invalidated = true
    context.removeLifecycleEventListener(this)
    context.applicationContext.unregisterComponentCallbacks(configurationCallbacks)
    main.post { detach() }
    super.invalidate()
  }

  override fun getSnapshot(): WritableMap = toMap(state)

  override fun onHostResume() {
    if (invalidated || context.lifecycleState != LifecycleState.RESUMED) return
    val activity = context.currentActivity ?: return
    if (activity.isFinishing || activity.isDestroyed) return
    attach(activity)
    startHingeSensor(activity)
  }

  override fun onHostPause() {
    stopHingeSensor()
  }

  override fun onHostDestroy() {
    detach()
  }

  // region watching

  private fun attach(activity: Activity) {
    if (tracking?.activity === activity) {
      refresh()
      return
    }
    detach()
    val adapter = WindowInfoTrackerCallbackAdapter(WindowInfoTracker.getOrCreate(activity))
    val listener = Consumer<WindowLayoutInfo> { info ->
      // An update queued by a previous attachment no longer describes this window.
      if (invalidated || tracking?.adapter !== adapter) return@Consumer
      foldingFeatures = info.displayFeatures.filterIsInstance<FoldingFeature>()
      refresh()
    }
    tracking = WindowTracking(activity, adapter, listener)
    adapter.addWindowLayoutInfoListener(activity, mainExecutor, listener)
    refresh()
  }

  private fun detach() {
    val previous = tracking
    tracking = null
    previous?.let { it.adapter.removeWindowLayoutInfoListener(it.listener) }
    stopHingeSensor()
    foldingFeatures = emptyList()
    hingeAngle = null
  }

  private fun stopHingeSensor() {
    main.removeCallbacks(reportHingeAngle)
    latestHingeAngle = null
    sensorManager?.unregisterListener(angleListener)
    sensorManager = null
  }

  private fun startHingeSensor(activity: Activity) {
    if (sensorManager != null || Build.VERSION.SDK_INT < Build.VERSION_CODES.R) return
    val manager = activity.getSystemService(Context.SENSOR_SERVICE) as? SensorManager ?: return
    val sensor = manager.getDefaultSensor(Sensor.TYPE_HINGE_ANGLE) ?: return
    if (manager.registerListener(angleListener, sensor, SensorManager.SENSOR_DELAY_NORMAL, main)) {
      sensorManager = manager
    }
  }

  // endregion

  // region state

  private fun toFold(feature: FoldingFeature, scale: Double): Fold {
    val bounds = feature.bounds
    return Fold(
      x = bounds.left / scale,
      y = bounds.top / scale,
      width = bounds.width() / scale,
      height = bounds.height() / scale,
      vertical = feature.orientation == FoldingFeature.Orientation.VERTICAL,
      halfOpened = feature.state == FoldingFeature.State.HALF_OPENED,
      separating = feature.isSeparating,
    )
  }

  private fun initialState(): State {
    val metrics = context.resources.displayMetrics
    val scale = metrics.density.toDouble()
    return State(metrics.widthPixels / scale, metrics.heightPixels / scale, emptyList(), null, null)
  }

  private fun windowSize(activity: Activity?, scale: Double): Pair<Double, Double> {
    if (activity == null) {
      val metrics = context.resources.displayMetrics
      return metrics.widthPixels / scale to metrics.heightPixels / scale
    }
    val bounds = WindowMetricsCalculator.getOrCreate().computeCurrentWindowMetrics(activity).bounds
    return bounds.width() / scale to bounds.height() / scale
  }

  /** Posture of the hinge: the folding feature says half open or flat; the sensor tells a closed device. */
  private fun hingeState(fold: Fold?): String? {
    val angle = hingeAngle
    return when {
      fold != null -> if (fold.halfOpened) "partiallyOpen" else "fullyOpen"
      angle != null && angle <= CLOSED_BELOW -> "closed"
      else -> null
    }
  }

  private fun refresh() {
    if (invalidated) return
    val activity = tracking?.activity
    val scale = (activity?.resources ?: context.resources).displayMetrics.density.toDouble()
    val (width, height) = windowSize(activity, scale)
    val folds = foldingFeatures.map { toFold(it, scale) }
    val next = State(width, height, folds, hingeState(folds.firstOrNull()), hingeAngle)
    if (next == state) return
    state = next
    // Codegen installs the callback after module construction.
    if (!invalidated && mEventEmitterCallback != null && context.hasActiveReactInstance()) {
      emitOnChange(toMap(next))
    }
  }

  private fun rect(x: Double, y: Double, width: Double, height: Double): WritableMap =
    Arguments.createMap().apply {
      putDouble("x", x)
      putDouble("y", y)
      putDouble("width", width)
      putDouble("height", height)
    }

  private fun toMap(value: State): WritableMap {
    val foldList = Arguments.createArray()
    for (fold in value.folds) {
      foldList.pushMap(
        Arguments.createMap().apply {
          putMap("bounds", rect(fold.x, fold.y, fold.width, fold.height))
          putString("orientation", if (fold.vertical) "vertical" else "horizontal")
          putString("state", if (fold.halfOpened) "halfOpened" else "flat")
          putBoolean("separating", fold.separating)
        },
      )
    }
    return Arguments.createMap().apply {
      putDouble("width", value.width)
      putDouble("height", value.height)
      putArray("folds", foldList)
      putArray("occlusions", Arguments.createArray())
      if (value.hinge != null) putString("hinge", value.hinge) else putNull("hinge")
      if (value.hingeAngle != null) putDouble("hingeAngle", value.hingeAngle) else putNull("hingeAngle")
      putNull("verticalBarEdge")
      putNull("windowControlsBottom")
    }
  }

  // endregion

  companion object {
    const val MODULE_NAME = "RNWindowLayout"

    /** Minimum change in degrees to report a new angle immediately. */
    private const val ANGLE_STEP = 3.0

    /** Milliseconds after the last sensor update before reporting a smaller change. */
    private const val ANGLE_SETTLE_MS = 150L

    /** At or below this angle in degrees, the device counts as closed if no fold is reported. */
    private const val CLOSED_BELOW = 5.0
  }
}
