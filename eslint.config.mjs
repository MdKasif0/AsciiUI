import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    // wrangler dev's scratch output, and other sessions' worktrees.
    ".wrangler/**",
    ".claude/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
    // Generated: the registry, the script-tag build and the MCP package's output.
    "public/r/**",
    "public/v1/**",
    "public/python/runtime-*/**",
    "packages/*/dist/**",
  ]),
]);

export default eslintConfig;
