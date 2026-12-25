import js from "@eslint/js";
import next from "@next/eslint-plugin-next";
import { defineConfig, globalIgnores } from "eslint/config";
import tseslint from "typescript-eslint";

export default defineConfig([
  js.configs.recommended,
  { files: ["**/*.{ts,tsx}"], extends: [tseslint.configs.recommended] },
  { files: ["**/*.{ts,tsx}"], extends: [next.configs["core-web-vitals"]] },
  globalIgnores([".next/**", ".npm-cache/**", "coverage/**", "next-env.d.ts"]),
]);
