const path = require("node:path");
const { getDefaultConfig, mergeConfig } = require("@react-native/metro-config");

const librarySource = path.resolve(__dirname, "..", "src");
const exampleEntry = path.join(__dirname, "index.js");
const libraryEntry = path.join(librarySource, "index.ts");

module.exports = mergeConfig(getDefaultConfig(__dirname), {
  watchFolders: [librarySource],
  resolver: {
    resolveRequest(context, moduleName, platform) {
      if (moduleName === "react-native-foldable-layout") {
        return context.resolveRequest(context, libraryEntry, platform);
      }
      if (/^(react|react-native)(\/|$)/.test(moduleName)) {
        return context.resolveRequest(
          { ...context, originModulePath: exampleEntry },
          moduleName,
          platform,
        );
      }
      return context.resolveRequest(context, moduleName, platform);
    },
  },
});
