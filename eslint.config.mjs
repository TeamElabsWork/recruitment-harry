import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  {
    // React Three Fiber scenes mutate three.js objects every frame inside
    // useFrame and generate procedural data once in useMemo. That is the
    // intended imperative model for WebGL, so the React Compiler purity /
    // immutability rules are scoped off for 3D code only.
    files: [
      "src/components/chamber/**/*.{ts,tsx}",
      "src/components/experience/**/*.{ts,tsx}",
      "src/components/three/**/*.{ts,tsx}",
      "src/components/**/*Scene*.tsx",
      "src/components/**/*Canvas*.tsx",
    ],
    rules: {
      "react-hooks/immutability": "off",
      "react-hooks/purity": "off",
    },
  },
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
  ]),
]);

export default eslintConfig;
