import { dirname } from "path";
import { fileURLToPath } from "url";
import { FlatCompat } from "@eslint/eslintrc";

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const compat = new FlatCompat({
  baseDirectory: __dirname,
});

const eslintConfig = [
  ...compat.extends("next/core-web-vitals", "next/typescript"),
  {
    ignores: [".next/**", "node_modules/**", "mock-api.mjs", "vitest.config.ts", "next-env.d.ts"],
  },
  {
    // Tests stub next/image with a plain <img>; the optimisation rule
    // only matters for shipped components.
    files: ["tests/**/*.{ts,tsx}", "src/test/**/*.{ts,tsx}"],
    rules: {
      "@next/next/no-img-element": "off",
    },
  },
];

export default eslintConfig;
