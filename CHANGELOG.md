# Changelog

This file follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/).

## [0.1.1] - 2026-12-28

### Changed

- The README lists the Galaxy Z Fold 8 run and explains that posture and hinge angle detail depends on the Android device. The library code is unchanged.

## [0.1.0] - 2026-12-28

### Added

- A New Architecture TurboModule and a React hook for window size, folds, hinge posture and occlusions. `subscribe` passes each new snapshot to its listener.
- CocoaPods and SwiftPM support for the iOS TurboModule.
- iPhone Duo support for UIKit division regions, hinge posture, camera and status bar occlusions, and vertical bar edge on iOS 27.1 or later. Full-window support requires the iOS 27.1 SDK or newer and the `UIScene` life cycle.
- Separating folds from iPhone Duo division regions and the WindowManager `isSeparating` flag on Android.
- Window controls inset on iPadOS 26 or later with a matching SDK. The inset is `null` when the system reports no controls below the safe area.
- Android fold data through Jetpack WindowManager and hinge angle on API 30 or later when a sensor is present.
- React Native `Dimensions` fallback when the native snapshot is unavailable or has an invalid size.
- Support for Expo development builds through autolinking, without a config plugin. In Expo Go and on Expo web the package reports only the window size.
- `splitByFolds` for separating folds.
- ESM and CommonJS entry points with TypeScript declarations, plus a Jest and Vitest mock with five measured iPhone Duo poses, including tabletop, and example Android and iPad poses.
- A React Native CLI example that overlays the window geometry and displays the full snapshot.
