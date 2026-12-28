import assert from "node:assert/strict";

let input = "";
for await (const chunk of process.stdin) input += chunk;

/** @type {{ files: { path: string }[] }[]} */
const packs = JSON.parse(input);
assert(Array.isArray(packs), "Expected an array from npm pack");
const [pack] = packs;
assert(pack, "Missing npm pack result");
const files = new Set(pack.files.map(({ path }) => path));
const allowed =
  /^(?:lib\/|src\/|ios\/|android\/src\/|android\/build\.gradle$|Package\.swift$|RNWindowLayout\.podspec$|react-native\.config\.cjs$|package\.json$|README\.md$|LICENSE$)/;
for (const file of files) {
  assert.match(file, allowed, `Unexpected npm file: ${file}`);
  assert.doesNotMatch(file, /(?:\.test\.|\/__tests__\/)/, `Test in npm package: ${file}`);
}

for (const file of [
  "lib/module/nativeSource.web.js",
  "lib/commonjs/nativeSource.web.js",
  "src/specs/NativeWindowLayout.ts",
  "ios/System/RNWLSystem.m",
  "ios/System/include/RNWLSystem.h",
  "ios/System/include/RNWLWindowLayoutCore.h",
  "ios/TurboModule/RNWindowLayout.mm",
  "ios/TurboModule/include/RNWindowLayout.h",
  "ios/WindowLayoutCore.swift",
  "android/build.gradle",
  "android/src/main/AndroidManifest.xml",
  "android/src/main/java/com/windowlayout/WindowLayoutModule.kt",
  "Package.swift",
  "react-native.config.cjs",
  "RNWindowLayout.podspec",
  "README.md",
  "LICENSE",
]) {
  assert(files.has(file), `Missing npm file: ${file}`);
}

const { exports } = await import("../package.json", { with: { type: "json" } }).then(
  (m) => m.default,
);
for (const entry of [exports["."], exports["./jest"]]) {
  for (const target of [entry.import, entry.require]) {
    for (const file of Object.values(target)) {
      assert(files.has(file.slice(2)), `Missing export file: ${file}`);
    }
  }
}

process.stdout.write(`Checked ${files.size} npm files.\n`);
