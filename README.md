# react-native-foldable-layout

Read the window size, folds, hinge posture and areas covered by the system in React Native. Use the hook to respond to layout changes and split content into panes at separating folds on iPhone Duo and Android foldables.

## Requirements and compatibility

Version 0.1.0 is unreleased.

| Requirement  | Version          |
| ------------ | ---------------- |
| React        | 19 or later      |
| React Native | 0.82 or later    |
| Architecture | New Architecture |

| Platform                                   | React Native | Verification                                                                                                                                         |
| ------------------------------------------ | ------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------- |
| iOS 27.1, iPhone Duo simulator (CocoaPods) | 0.89         | Ran closed, half open and open, after reloads and after returning from the background. An earlier 0.1.0 build also ran rotated.                      |
| iOS 27.1, iPhone Duo simulator (SwiftPM)   | 0.89         | Ran half open and after reloads.                                                                                                                     |
| iOS (SDK guards forced off)                | 0.89         | Compiles without the iOS 26 and 27.1 APIs.                                                                                                           |
| iOS and Android                            | 0.82         | Earlier 0.1.0 build compiled on both. iOS used prebuilt binaries (Xcode 27 cannot compile RN 0.82's fmt).                                            |
| Physical iPhone Duo                        | —            | Untested.                                                                                                                                            |
| Android 17, Galaxy Z Fold 8                | 0.89         | A release build ran closed, open and rotated by hand, after a cold start and after returning from the background. Half open was emulated with `adb`. |
| Expo SDK 58 (prebuild)                     | 0.88         | Ran closed, half open and open on the iPhone Duo simulator, and after app restarts. The Android library compiled. No device run.                     |

## Install

```sh
npm install react-native-foldable-layout
```

React Native CLI autolinks the module. On iOS, the module supports CocoaPods (`pod install`) and React Native's SwiftPM setup (React Native 0.87+, `npx react-native spm`). Rebuild the app after installing.

Using Expo? See [Expo](#expo).

## Expo

Use Expo SDK 55 or later. Autolinking links the package when you make a [development build](https://docs.expo.dev/develop/development-builds/introduction/) or run `npx expo prebuild`. It needs no config plugin or separate Expo package.

```sh
npx expo install react-native-foldable-layout
npx expo run:ios # or: npx expo run:android, or an EAS build
```

See [Platform support](#platform-support) for the layout data available in Expo Go and on Expo web.

| Expo SDK  | iPhone Duo setup                                                                                                                           |
| --------- | ------------------------------------------------------------------------------------------------------------------------------------------ |
| 58        | Prebuild sets up `UIScene`, and the default EAS Build image for SDK 58 has Xcode 27.1.                                                     |
| 57        | Build with Xcode 27.1 or later and set `ios.enableSceneSupport` with `expo-build-properties` (`expo` 57.0.23 or later). Untested.          |
| 55 and 56 | iPhone Duo data is unavailable with the default setup. These SDKs lack `UIScene` support, and their default EAS Build images use Xcode 26. |

The Expo template locks the app to portrait. Set `"orientation": "default"` in `app.json` to lay out for landscape postures.

If you only need the hinge angle in an Expo app, see [`expo-hinge`](https://docs.expo.dev/versions/latest/sdk/hinge/). This package does not require the `expo` package.

## Usage

Mount these examples in a view that fills the window and shares its origin.

![The example app on a half-open iPhone Duo: orange marks the fold, red the area covered by the camera and status bar](https://raw.githubusercontent.com/ainovaty/react-native-foldable-layout/main/docs/assets/iphone-duo.png)

### Two panes at a fold

`splitByFolds` leaves a gap for the thickness of a separating fold. With no separating fold, this example shows one pane.

```tsx
import { Text, View } from "react-native";
import { splitByFolds, useWindowLayout } from "react-native-foldable-layout";

export function WindowPanes() {
  const { width, height, folds } = useWindowLayout();
  const panes = splitByFolds({ x: 0, y: 0, width, height }, folds);

  return (
    <View style={{ flex: 1 }}>
      {panes.map(({ x, y, width, height }, index) => (
        <View key={index} style={{ position: "absolute", left: x, top: y, width, height }}>
          <Text>Pane {index + 1}</Text>
        </View>
      ))}
    </View>
  );
}
```

### Tabletop posture with a selector

Place the controls below a half-open horizontal fold. The selector returns only the offset the component needs, so changes to unrelated values like the hinge angle do not trigger a render.

```tsx
import { Text, View } from "react-native";
import { useWindowLayout } from "react-native-foldable-layout";

export function TabletopControls() {
  const top = useWindowLayout(({ folds }) => {
    const fold = folds.find(
      ({ orientation, state, separating }) =>
        orientation === "horizontal" && state === "halfOpened" && separating,
    );
    return fold ? fold.bounds.y + fold.bounds.height : 0;
  });

  return (
    <View style={{ flex: 1, paddingTop: top }}>
      <Text>Playback controls</Text>
    </View>
  );
}
```

### Keep content clear of occlusions

On iPhone Duo, the camera and status bar can cover small areas at a corner or edge. This header checks its own window rectangle and pads only where an occlusion overlaps it. The safe area is enough when it already keeps your content clear of those regions.

```tsx
import { Text, View } from "react-native";
import { useWindowLayout } from "react-native-foldable-layout";

export function WindowHeader() {
  const { width, occlusions } = useWindowLayout();
  const headerHeight = 56;
  let paddingLeft = 0;
  let paddingRight = 0;

  for (const { x, y, width: occlusionWidth, height } of occlusions) {
    const left = Math.max(0, x);
    const right = Math.min(width, x + occlusionWidth);
    if (left >= right || height <= 0 || y >= headerHeight || y + height <= 0) continue;

    if (left + right <= width) {
      paddingLeft = Math.max(paddingLeft, right);
    } else {
      paddingRight = Math.max(paddingRight, width - left);
    }
  }

  return (
    <View
      style={{
        position: "absolute",
        top: 0,
        left: 0,
        width,
        height: headerHeight,
        direction: "ltr",
        paddingLeft,
        paddingRight,
      }}
    >
      <Text numberOfLines={1}>Now playing</Text>
    </View>
  );
}
```

## API reference

### `getWindowLayout`

```ts
function getWindowLayout(): WindowLayoutSnapshot;
```

Returns the current snapshot. Its reference stays the same while its values stay the same.

### `subscribe`

```ts
function subscribe(listener: (snapshot: WindowLayoutSnapshot) => void): () => void;
```

Calls the listener with each changed snapshot and returns an unsubscribe function. Subscribers share one source subscription.

### `useWindowLayout`

```ts
function useWindowLayout(): WindowLayoutSnapshot;
function useWindowLayout<T>(
  selector: (snapshot: WindowLayoutSnapshot) => T,
  isEqual?: (a: T, b: T) => boolean,
): T;
```

Returns and subscribes to the whole snapshot or a value picked by `selector`. With a selector, layout updates trigger a render only when the selected value changes according to `isEqual`, which defaults to `Object.is`.

### `splitByFolds`

```ts
function splitByFolds(rect: Rect, folds: readonly FoldFeature[]): readonly Rect[];
```

Splits a rectangle in window coordinates at separating folds. Returns the remaining rectangles sorted top to bottom, then left to right.

### WindowLayoutSnapshot

| Field                  | Type                      | Meaning                                                                           |
| ---------------------- | ------------------------- | --------------------------------------------------------------------------------- |
| `width`                | `number`                  | Window width in points on iOS or dp on Android.                                   |
| `height`               | `number`                  | Window height in points on iOS or dp on Android.                                  |
| `folds`                | `readonly FoldFeature[]`  | Reported folds in the window. Empty when the system reports none.                 |
| `occlusions`           | `readonly Rect[]`         | Areas where the system can cover content. Rectangles can overlap.                 |
| `hinge`                | `HingeState \| null`      | `"closed"`, `"partiallyOpen"` or `"fullyOpen"`. `null` when unavailable.          |
| `hingeAngle`           | `number \| null`          | Hinge angle in degrees (0 closed, 180 flat), or `null` when unavailable.          |
| `verticalBarEdge`      | `VerticalBarEdge \| null` | `"leading"` or `"trailing"` for vertical system bars, or `null` when unavailable. |
| `windowControlsBottom` | `number \| null`          | Bottom edge of iPad window controls.                                              |

`windowControlsBottom` is measured in points from the top of the window. It is `null` when the controls stay within the safe area or the API is unavailable. It requires iPadOS 26 or later and a matching SDK.

### FoldFeature

| Field         | Type                         | Meaning                                                          |
| ------------- | ---------------------------- | ---------------------------------------------------------------- |
| `bounds`      | `Rect`                       | The fold in window coordinates. A line has zero width or height. |
| `orientation` | `"vertical" \| "horizontal"` | The direction the fold runs.                                     |
| `state`       | `"flat" \| "halfOpened"`     | Whether the fold is flat or half open.                           |
| `separating`  | `boolean`                    | Whether the fold divides the window into separate layout areas.  |

A `Rect` has numeric `x`, `y`, `width` and `height` fields. The origin is the top-left corner of the window. Units are points on iOS and dp on Android.

## Platform support

The minimum iOS version depends on your React Native version. iPhone Duo full-window layout requires the iOS 27.1 SDK or later and the `UIScene` life cycle. The React Native 0.89 template uses `UIScene`. The 0.82 template uses the app delegate life cycle.

| Platform                                                        | Size                                   | Folds and hinge                                                                                               | Occlusions and vertical bar edge                         | Window controls                                                                |
| --------------------------------------------------------------- | -------------------------------------- | ------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------- | ------------------------------------------------------------------------------ |
| iPhone Duo, iOS 27.1+ with `UIScene`                            | Window bounds                          | When UIKit reports them                                                                                       | When UIKit reports them                                  | —                                                                              |
| Other supported iOS devices                                     | Window bounds                          | —                                                                                                             | When UIKit reports them on iOS 27.1+ with a matching SDK | On iPadOS 26+ with a matching SDK when the controls extend below the safe area |
| Android, API 24+                                                | WindowMetrics for the current activity | Folds and posture from WindowManager. Hinge angle and closed posture from a sensor when available on API 30+. | —                                                        | —                                                                              |
| Web (Metro), Expo Go, or native snapshot unavailable or invalid | React Native `Dimensions`              | —                                                                                                             | —                                                        | —                                                                              |

See [Native APIs](docs/native-apis.md) for platform calls and SDK guards.

## Behavior notes

- On Android, `width` and `height` come from WindowMetrics for the current activity. These cover the whole window, including system bars, so they can differ from `useWindowDimensions()`. Before the activity is attached, the native module uses display metrics.
- On iPhone Duo, an inactive division region at an open hinge can produce a separating line with zero width or height. An active region can include margins. On Android, use the `separating` flag reported by WindowManager.
- On iPhone Duo, iOS can report the camera and status bar as separate, overlapping occlusions. The simulator reports them too.
- Right after start on iPhone Duo, `hinge` and `hingeAngle` can be `null` until the system reports them. A flat-open device reports its zero-width fold once the hinge status arrives (measured 3–9 ms after the first snapshot). A half-open device reports its fold in the first snapshot.
- Posture changes can produce intermediate snapshots. Values can be stale while the app is in the background.
- On Android, the posture comes from WindowManager and the angle from the hinge sensor, so they can disagree. Their detail depends on the device. A Galaxy Z Fold 8 reported only 0, 90 and 180 degrees, and it stayed `flat` and `fullyOpen` while held at about 104 degrees. Base layout on `folds`, not on `hingeAngle`.
- The native modules use a 3-degree threshold for angle updates while the hinge moves. They can report smaller changes after a 150 ms pause. On iOS, a hinge status change can also report a smaller change. iOS may stop sending updates slightly before the hinge reaches its final angle, leaving the last value a degree or two off (measured 109.2° for 110° and 128.1° for 130°).
- The native module tracks one window. On iOS it prefers the foreground scene. On Android it uses the current activity.
- Fold and occlusion rectangles use window coordinates. Convert them before drawing in a nested view.

## Testing

In a Jest test or setup file, replace the main entry point with the mock.

```ts
import { jest } from "@jest/globals";

jest.mock("react-native-foldable-layout", () =>
  jest.requireActual("react-native-foldable-layout/jest"),
);
```

In Vitest, use `vi.mock`.

```ts
import { getWindowLayout } from "react-native-foldable-layout";
import { resetMockWindowLayout, setMockWindowLayout } from "react-native-foldable-layout/jest";
import { beforeEach, expect, it, vi } from "vitest";

vi.mock("react-native-foldable-layout", () => import("react-native-foldable-layout/jest"));

beforeEach(resetMockWindowLayout);
it("reports the book posture", () => {
  setMockWindowLayout("duoBook");
  expect(getWindowLayout().hinge).toBe("partiallyOpen");
});
```

Pass a pose name or a snapshot to `setMockWindowLayout`. Use `windowLayoutPoseNames` to list the poses and `windowLayoutPoses` to read them. `plainWindow(width, height)` creates a snapshot with no folds or occlusions.

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md) for checks and the example app.

## License

[MIT](LICENSE)
