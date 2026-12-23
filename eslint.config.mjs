import js from "@eslint/js";
import tseslint from "typescript-eslint";

export default [
  js.configs.recommended,
  ...tseslint.configs.recommended,
  {
    ignores: [
      "dist/**",
      "node_modules/**",
      ".next/**",
      "docs/**",
      "src/app/**",
      "src/components/**",
      "src/modules/**",
      "src/lib/**",
      "src/cli/**",
    ],
  },
];
