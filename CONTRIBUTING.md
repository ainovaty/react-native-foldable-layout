# Contributing

Use the Node version in `.nvmrc`. From the repository root, run `npm ci` and `npm run check`. The check runs ESLint, Prettier, TypeScript, Vitest and the package build. TypeScript checks the source, tests, scripts and example app code with the root dependencies.

Run `npm pack --dry-run --json | node scripts/check-pack.mjs` to verify the npm files. Run `npm run format` to apply formatting.

SwiftPM builds the Objective-C headers and shim in `ios/System`, the core in `ios/WindowLayoutCore.swift` and the TurboModule in `ios/TurboModule`. Both SwiftPM targets that use the core protocol depend directly on `RNWLObjC`. CocoaPods exposes the same Objective-C headers to Swift through the pod module and keeps the TurboModule header private. [Package.swift](Package.swift), [RNWindowLayout.podspec](RNWindowLayout.podspec)

## Example app

On macOS, React Native recommends Watchman for file watching. See [React Native environment setup](https://reactnative.dev/docs/set-up-your-environment).

From the repository root:

```sh
cd example
npm ci
npm start
```

Use a second terminal in `example` for `npm run android`. On macOS, install the pods with `cd ios && pod install && cd ..`, then run `npm run ios`. The Android project declares its SDK and NDK versions in `example/android/build.gradle`. The screen shows the window areas, folds, occlusions and full snapshot. Rotate the device or change its posture to update the snapshot.

## Add a pose

- Phone with no fold (`iphone`).
- iPhone Duo measured on the iOS 27.1 simulator (`duoClosed`, `duoOpen`, `duoBook`, `duoPortrait`, `duoTabletop`).
- Android foldable examples (`foldCover`, `foldOpen`, `foldLandscape`, `foldFlex`).
- iPad examples (`ipadPortrait`, `ipadLandscape`).

Add the name and snapshot to `src/jest/poses.ts`. Use points on iOS and dp on Android. Include the fold bounds, orientation, state and separating flag. Use `null` for fields the system does not report. Update the preset list and add a test that asserts the geometry in `src/jest/jest.test.ts`.

## Release setup

The GitHub repository is the source of truth. For a new npm name, the [staged publishing flow](https://docs.npmjs.com/creating-and-publishing-unscoped-public-packages/#staged-publishing) can create the package entry needed for trusted publishing. Configure the npm package's trusted publisher for `ainovaty/react-native-foldable-layout` and `release.yml` with permission to publish directly. Publish a GitHub release with a tag matching the version in `package.json`, such as `v0.1.0`. See the [npm trusted publishing guide](https://docs.npmjs.com/trusted-publishers/).

For the first publish from a local machine, use `npm publish --provenance=false` because provenance can only be created in CI.
