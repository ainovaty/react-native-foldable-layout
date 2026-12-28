# Native APIs

## iOS

| Snapshot data     | API                                                                                                                                                                    |
| ----------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Size              | The selected scene's window bounds, the scene's screen bounds if there is no visible window, or zero size if there is no scene                                         |
| Folds             | Division regions from `-[UIView reservedRegionsOfKind:options:]` with `UIViewReservedRegionQueryOptionsIncludeInactive`                                                |
| Occlusions        | Active occlusion regions, including separate camera and status bar frames that can overlap                                                                             |
| Hinge             | `UIHingeInteraction` reads `UIHinge.status` and converts `UIHinge.angle` from radians to degrees                                                                       |
| Vertical bar edge | `UITraitCollection.verticalBarEdge`; updates use `systemTraitsAffectingVerticalBarEdge`                                                                                |
| Window controls   | The top inset of a vertically corner-adapted safe-area region on iPadOS. It is `null` if that inset does not exceed the top safe-area inset or the API is unavailable. |

The Objective-C shim checks SDK headers and runtime availability for the iOS 27.1 folding APIs and the iPadOS 26 window-controls API. The app needs the iOS 27.1 SDK or newer and the `UIScene` life cycle for iPhone Duo full-window layout. [RNWLSystem.m](../ios/System/RNWLSystem.m)

The Swift core uses a probe view to detect layout, safe-area and trait changes. It also watches scene, window and hinge updates and coalesces layout refreshes on the main queue. The TurboModule reads the cache under a lock and runs the first read on the main queue if the cache is empty. JavaScript falls back to React Native `Dimensions` if either native dimension fails to be a finite positive number. [WindowLayoutCore.swift](../ios/WindowLayoutCore.swift), [RNWindowLayout.mm](../ios/TurboModule/RNWindowLayout.mm)

CocoaPods and SwiftPM use the same Objective-C protocol for the TurboModule calls into Swift. The Swift compiler checks conformance, including which methods require the main actor. The TurboModule links directly to the Swift class through its Objective-C name, `RNWLWindowLayoutCore`. [RNWLWindowLayoutCore.h](../ios/System/include/RNWLWindowLayoutCore.h)

The probe fills the window and reads division and occlusion regions in `updateConstraints()`. UIKit calls that method again when the regions change, including when a region becomes inactive. The probe also requests a constraint update after attachment and on layout, safe-area and hinge changes. It caches the region frames and division active flags, then schedules a snapshot refresh when they change. Before the probe is attached, the core can read occlusions directly from the window. [Apple's reserved-region documentation](https://developer.apple.com/documentation/uikit/uiview/reservedregion)

The core ignores regions outside the probe bounds. Active division regions produce separating folds with their full frames, including margins. While the hinge is partially or fully open, an inactive division region produces a separating centre line. If both regions describe the same fold, the active frame takes precedence. A partially open hinge gives the fold the `halfOpened` state. All other reported iOS folds are `flat`. Folds require a reported division region.

The iPhone Duo simulator reports camera and status bar occlusions. Posture changes can produce intermediate snapshots, and values can be stale while the app is in the background. The core can report angle changes smaller than 3 degrees on a hinge status change or 150 ms after the last hinge update, including when the scene deactivates before the report.

## Android

Jetpack WindowManager 1.5.1 supplies the current activity's window size through `WindowMetricsCalculator`. Its bounds include system bars and can differ from `useWindowDimensions()`. Before an activity is attached, the module uses display metrics. The module converts pixels to dp.

`WindowInfoTrackerCallbackAdapter` supplies the folding features. The module copies their bounds, orientation, state and `isSeparating` flag. A flat hinge can still separate content.

`Sensor.TYPE_HINGE_ANGLE` can supply angles on API 30 and later. The module attaches the tracker and starts the sensor on host resume, including when the module is created after resume. The sensor stops on pause and the tracker detaches on host destroy. Angle changes smaller than 3 degrees can be reported after a 150 ms pause. When no folding feature is reported, an angle of 5 degrees or less counts as closed. Configuration callbacks refresh the size. The app's activity should handle the standard React Native configuration changes, including `orientation`, `screenSize`, `smallestScreenSize` and `screenLayout`.
