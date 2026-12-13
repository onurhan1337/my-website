import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";

export default defineConfig([
  ...nextVitals,
  globalIgnores([
    "out/**",
    ".next*/**",
    "node_modules/**",
    "public/**",
    "next-env.d.ts",
  ]),
]);
