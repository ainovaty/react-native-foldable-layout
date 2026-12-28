import UIKit
#if SWIFT_PACKAGE
import RNWLObjC
#endif

/// Reads the window size, folds, occlusions, hinge, vertical bar edge and window controls.
/// UIKit reads run on the main thread. Synchronous callers read the cache under a lock and
/// go to the main thread for the first read.
///
/// - The probe's `layoutSubviews()` tracks size changes.
/// - Its `updateConstraints()` reads division and occlusion regions so UIKit tracks changes.
/// - Safe-area changes refresh the window controls inset; trait changes refresh the bar edge.
/// - `UIHingeInteraction` reports hinge status and angle.
/// - Scene and window notifications keep the probe attached to the current window.
///
/// The new UIKit APIs and their SDK checks live in `RNWLSystem.m`.
@objc(RNWLWindowLayoutCore)
@MainActor
public final class WindowLayoutCore: NSObject, WindowLayoutCoreProtocol {
  public nonisolated static let shared: any WindowLayoutCoreProtocol = WindowLayoutCore()

  // Guarded by `lock`; read from any thread.
  private nonisolated let lock = NSLock()
  private nonisolated(unsafe) var cached: [String: Any]?

  // Main queue only.
  private static let angleStep = 3.0
  private static let angleSettleMilliseconds = 150
  private var owner: WindowLayoutOwner?
  private var onChange: (@Sendable ([String: Any]) -> Void)?
  private weak var selectedScene: UIWindowScene?
  private weak var observedWindow: UIWindow?
  private var probe: WindowLayoutProbe?
  private var traitRegistration: Any?  // a `UITraitChangeRegistration`, iOS 17 and later
  private var hingeToken: Any?
  private var hingeStatus: String?
  private var hingeAngle: Double?
  private var hingeReport: DispatchWorkItem?
  private var refreshScheduled = false
  private var observers: [NSObjectProtocol] = []

  private nonisolated override init() {
    super.init()
  }

  // MARK: Public

  /// Always enqueue ownership changes so calls from the main thread cannot overtake queued calls.
  public nonisolated func start(owner: WindowLayoutOwner, onChange: @escaping @Sendable ([String: Any]) -> Void) {
    DispatchQueue.main.async { [self] in
      let wasWatching = self.owner != nil
      self.owner = owner
      self.onChange = onChange
      guard !wasWatching else { return }
      let center = NotificationCenter.default
      let names: [Notification.Name] = [
        UIApplication.didBecomeActiveNotification,
        UIWindow.didBecomeVisibleNotification,
        UIWindow.didBecomeHiddenNotification,
        UIWindow.didBecomeKeyNotification,
        UIScene.didActivateNotification,
        UIScene.willEnterForegroundNotification,
        UIScene.didEnterBackgroundNotification,
        UIScene.didDisconnectNotification,
      ]
      observers = names.map { name in
        center.addObserver(forName: name, object: nil, queue: .main) { [weak self] notification in
          let window = name == UIWindow.didBecomeKeyNotification ? notification.object as? UIWindow : nil
          let scene = name == UIScene.didActivateNotification ? notification.object as? UIWindowScene : nil
          MainActor.assumeIsolated {
            guard let self, self.owner != nil else { return }
            self.attach(preferring: window?.windowScene ?? scene)
            self.scheduleRefresh()
          }
        }
      }
      attach()
      scheduleRefresh()
    }
  }

  /// A module invalidated after a reload cannot stop its replacement.
  public nonisolated func stop(owner: WindowLayoutOwner) {
    DispatchQueue.main.async { [self] in
      guard self.owner === owner else { return }
      self.owner = nil
      onChange = nil
      observers.forEach { NotificationCenter.default.removeObserver($0) }
      observers = []
      detach()
      selectedScene = nil
      lock.lock()
      cached = nil
      lock.unlock()
    }
  }

  public nonisolated func cachedSnapshot() -> [String: Any]? {
    lock.lock()
    defer { lock.unlock() }
    return cached
  }

  /// Called by the TurboModule on the main thread when it sees an empty cache.
  public func firstSnapshot() -> [String: Any] {
    if let known = cachedSnapshot() { return known }
    let snapshot = compute()
    lock.lock()
    cached = snapshot
    lock.unlock()
    return snapshot
  }

  // MARK: Watching (main queue)

  /// Picks the most active scene, favoring the given scene and then the current one on ties.
  private func foregroundScene(preferring preferred: UIWindowScene? = nil) -> UIWindowScene? {
    let scenes = UIApplication.shared.connectedScenes.compactMap { $0 as? UIWindowScene }
    func scene(in state: UIScene.ActivationState) -> UIWindowScene? {
      if let preferred, preferred.activationState == state, scenes.contains(preferred) {
        return preferred
      }
      if let selectedScene, selectedScene.activationState == state, scenes.contains(selectedScene) {
        return selectedScene
      }
      return scenes.first { $0.activationState == state }
    }
    return scene(in: .foregroundActive) ?? scene(in: .foregroundInactive) ?? scene(in: .background)
  }

  private func visibleWindow(in scene: UIWindowScene?) -> UIWindow? {
    scene?.windows.first { $0.isKeyWindow && !$0.isHidden }
      ?? scene?.windows.first { !$0.isHidden }
  }

  /// Moves the probe, trait observer and hinge interaction when the selected window changes.
  private func attach(preferring preferred: UIWindowScene? = nil) {
    let scene = foregroundScene(preferring: preferred)
    selectedScene = scene
    let window = visibleWindow(in: scene)
    if let window, let probe, probe.superview === window { return }
    detach()
    guard let window else { return }

    let probe = WindowLayoutProbe(frame: window.bounds)
    probe.onChange = { [weak self] in self?.scheduleRefresh() }
    window.insertSubview(probe, at: 0)
    observedWindow = window
    self.probe = probe
    probe.setNeedsUpdateConstraints()

    if #available(iOS 17.0, *) {
      // Objective-C imports the trait types as `__UITrait`. They conform to `UITraitDefinition`.
      let system = RNWLSystem.traitsAffectingVerticalBarEdge().compactMap { $0 as? any UITraitDefinition.Type }
      let traits: [UITrait] = [
        UITraitHorizontalSizeClass.self,
        UITraitVerticalSizeClass.self,
        UITraitUserInterfaceIdiom.self,
      ] + system
      traitRegistration = probe.registerForTraitChanges(traits) { [weak self] (_: WindowLayoutProbe, _) in
        self?.scheduleRefresh()
      }
    }

    hingeToken = RNWLSystem.observeHinge(in: window) { [weak self, weak probe] status, angle in
      guard let self, let probe, self.probe === probe else { return }
      self.updateHinge(status: status, angle: angle?.doubleValue)
    }

    // Populate regions before the first snapshot while UIKit tracks the reads.
    probe.updateConstraintsIfNeeded()
  }

  /// Reports 3-degree steps or status changes, and settles 150 ms after the last update.
  private func updateHinge(status: String?, angle: Double?) {
    probe?.setNeedsUpdateConstraints()
    cancelHingeReport()

    let moved: Bool
    if let angle, let previousAngle = hingeAngle {
      moved = abs(angle - previousAngle) >= Self.angleStep
    } else {
      moved = angle != hingeAngle
    }
    let statusChanged = status != hingeStatus
    guard statusChanged || moved else {
      if angle != hingeAngle {
        let report = DispatchWorkItem { [weak self] in
          guard let self else { return }
          self.hingeReport = nil
          self.hingeAngle = angle
          self.refresh()
        }
        hingeReport = report
        DispatchQueue.main.asyncAfter(
          deadline: .now() + .milliseconds(Self.angleSettleMilliseconds), execute: report
        )
      }
      return
    }
    hingeStatus = status
    hingeAngle = angle
    if statusChanged {
      refresh()
    } else {
      scheduleRefresh()
    }
  }

  private func cancelHingeReport() {
    hingeReport?.cancel()
    hingeReport = nil
  }

  private func detach() {
    cancelHingeReport()
    let oldProbe = probe
    // Removing the interaction can call its handler synchronously.
    probe = nil
    if let window = observedWindow, let hingeToken {
      RNWLSystem.stopObservingHinge(hingeToken, in: window)
    }
    observedWindow = nil
    if let oldProbe {
      if #available(iOS 17.0, *), let registration = traitRegistration as? any UITraitChangeRegistration {
        oldProbe.unregisterForTraitChanges(registration)
      }
      oldProbe.removeFromSuperview()
    }
    traitRegistration = nil
    hingeToken = nil
    hingeStatus = nil
    hingeAngle = nil
  }

  /// Coalesces layout updates into one refresh on the next main-queue turn.
  private func scheduleRefresh() {
    guard !refreshScheduled else { return }
    refreshScheduled = true
    DispatchQueue.main.async { [self] in
      refreshScheduled = false
      refresh()
    }
  }

  private func refresh() {
    guard owner != nil else { return }
    let next = compute()
    lock.lock()
    let changed = cached.map { !NSDictionary(dictionary: $0).isEqual(to: next) } ?? true
    if changed { cached = next }
    lock.unlock()
    if changed { onChange?(next) }
  }

  // MARK: Snapshot (main queue)

  private func rect(_ region: [String: NSNumber]) -> CGRect {
    CGRect(
      x: region["x"]?.doubleValue ?? 0, y: region["y"]?.doubleValue ?? 0,
      width: region["width"]?.doubleValue ?? 0, height: region["height"]?.doubleValue ?? 0
    )
  }

  private func rectValue(_ rect: CGRect) -> [String: Double] {
    ["x": Double(rect.minX), "y": Double(rect.minY), "width": Double(rect.width), "height": Double(rect.height)]
  }

  /// A zero-width or zero-height fold intersects the window only if its line reaches the interior.
  private func intersectsWindow(_ frame: CGRect, bounds: CGRect) -> Bool {
    !bounds.isEmpty && (frame.width > 0 || frame.height > 0)
      && frame.minX < bounds.maxX && frame.maxX > bounds.minX
      && frame.minY < bounds.maxY && frame.maxY > bounds.minY
  }

  private func folds(in bounds: CGRect) -> [[String: Any]] {
    let divisions = (probe?.divisionRegions ?? []).compactMap { region -> (frame: CGRect, active: Bool)? in
      let frame = rect(region)
      guard intersectsWindow(frame, bounds: bounds) else { return nil }
      return (frame, region["active"]?.boolValue == true)
    }
    let activeFrames = divisions.filter { $0.active }.map { $0.frame }
    let isOpen = hingeStatus == "partiallyOpen" || hingeStatus == "fullyOpen"

    return divisions.compactMap { division in
      let frame = division.frame
      let vertical = frame.height >= frame.width
      let foldFrame: CGRect
      if division.active {
        foldFrame = frame
      } else {
        guard isOpen else { return nil }
        foldFrame = vertical
          ? CGRect(x: frame.midX, y: frame.minY, width: 0, height: frame.height)
          : CGRect(x: frame.minX, y: frame.midY, width: frame.width, height: 0)
        guard intersectsWindow(foldFrame, bounds: bounds) else { return nil }

        // Prefer the active frame when it covers the same centre line along the fold.
        let hasActiveFold = activeFrames.contains { active in
          guard (active.height >= active.width) == vertical else { return false }
          if vertical {
            return active.minX <= frame.midX && frame.midX <= active.maxX
              && active.minY < frame.maxY && frame.minY < active.maxY
          }
          return active.minY <= frame.midY && frame.midY <= active.maxY
            && active.minX < frame.maxX && frame.minX < active.maxX
        }
        guard !hasActiveFold else { return nil }
      }
      let isHalfOpened = hingeStatus == "partiallyOpen" || (hingeStatus == nil && division.active)
      return [
        "bounds": rectValue(foldFrame),
        "orientation": vertical ? "vertical" : "horizontal",
        "state": isHalfOpened ? "halfOpened" : "flat",
        "separating": true,
      ]
    }
  }

  private func compute() -> [String: Any] {
    let scene = observedWindow?.windowScene ?? foregroundScene()
    let window = observedWindow ?? visibleWindow(in: scene)
    let size = window?.bounds.size ?? scene?.screen.bounds.size ?? .zero
    let bounds = probe?.bounds ?? window?.bounds ?? CGRect(origin: .zero, size: size)
    let edge: Any = window.flatMap { RNWLSystem.verticalBarEdge(for: $0.traitCollection) } ?? NSNull()
    let windowControls: Any = window.flatMap { RNWLSystem.windowControlsBottom(in: $0) } ?? NSNull()
    let occlusions = probe?.occlusionRegions ?? window.map { RNWLSystem.occlusionRegions(in: $0) } ?? []

    return [
      "width": Double(size.width),
      "height": Double(size.height),
      "folds": folds(in: bounds),
      "occlusions": occlusions.map(rect).filter { intersectsWindow($0, bounds: bounds) }.map(rectValue),
      "hinge": hingeStatus ?? NSNull(),
      "hingeAngle": hingeAngle ?? NSNull(),
      "verticalBarEdge": edge,
      "windowControlsBottom": windowControls,
    ]
  }
}

/// A transparent view that fills the window and tracks its layout and reserved regions.
private final class WindowLayoutProbe: UIView {
  var onChange: (() -> Void)?
  private(set) var divisionRegions: [[String: NSNumber]] = []
  private(set) var occlusionRegions: [[String: NSNumber]] = []

  override class var requiresConstraintBasedLayout: Bool { true }

  override init(frame: CGRect) {
    super.init(frame: frame)
    autoresizingMask = [.flexibleWidth, .flexibleHeight]
    isUserInteractionEnabled = false
    isAccessibilityElement = false
    accessibilityElementsHidden = true
    backgroundColor = .clear
  }

  @available(*, unavailable)
  required init?(coder: NSCoder) { fatalError("init(coder:) is not supported") }

  override func updateConstraints() {
    // The system tracks reserved-region reads made during this pass.
    let divisions = RNWLSystem.divisionRegions(in: self)
    let occlusions = RNWLSystem.occlusionRegions(in: self)
    let changed = divisions != divisionRegions || occlusions != occlusionRegions
    divisionRegions = divisions
    occlusionRegions = occlusions
    super.updateConstraints()
    if changed { onChange?() }
  }

  override func layoutSubviews() {
    super.layoutSubviews()
    setNeedsUpdateConstraints()
    onChange?()
  }

  /// The system's window controls can come or go without the window changing its size.
  override func safeAreaInsetsDidChange() {
    super.safeAreaInsetsDidChange()
    setNeedsUpdateConstraints()
    onChange?()
  }
}
