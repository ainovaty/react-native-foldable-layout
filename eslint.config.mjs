import js from "@eslint/js";
import { defineConfig, globalIgnores } from "eslint/config";
import tseslint from "typescript-eslint";

export default defineConfig(
  globalIgnores([
    ".review/**",
    "lib/**",
    "coverage/**",
    "example/android/**",
    "example/ios/**",
    "example/vendor/**",
  ]),
  {
    files: ["**/*.{js,mjs,cjs,ts,tsx}"],
    extends: [js.configs.recommended, tseslint.configs.recommended],
  },
  { files: ["scripts/*.mjs"], languageOptions: { globals: { process: "readonly" } } },
  {
    files: ["**/*.cjs", "example/*.config.js"],
    languageOptions: {
      sourceType: "commonjs",
      globals: { __dirname: "readonly", require: "readonly" },
    },
    rules: { "@typescript-eslint/no-require-imports": "off" },
  },
);
