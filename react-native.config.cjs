// Tells the React Native community CLI how to autolink the Android package. The iOS pod is found through
// `RNWindowLayout.podspec`. Expo autolinking does not read `.cjs` files and infers these values, so keep
// only values it can infer.
module.exports = {
  dependency: {
    platforms: {
      android: {
        sourceDir: "./android",
        packageImportPath: "import com.windowlayout.WindowLayoutPackage;",
        packageInstance: "new WindowLayoutPackage()",
      },
    },
  },
};
