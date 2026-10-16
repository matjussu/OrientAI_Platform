import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";
import jsxA11y from "eslint-plugin-jsx-a11y";

// RGAA / WCAG — règles a11y bloquantes en build.
// `eslint-config-next` enregistre déjà le plugin jsx-a11y mais en active peu
// de règles. On reprend ici la config `recommended` du plugin pour activer
// l'ensemble des anti-patterns courants (alt manquant, onClick sur <div>,
// label orphelin, role invalide, etc.) sans redéclarer le plugin (sinon
// ESLint refuse).
const a11yRulesConfig = {
  files: ["**/*.{jsx,tsx}"],
  rules: jsxA11y.flatConfigs.recommended.rules,
};

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  a11yRulesConfig,
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
    // MapLibre servi tel quel (F3), copie à l'octet de node_modules : code tiers minifié.
    "public/vendor/**",
  ]),
]);

export default eslintConfig;
