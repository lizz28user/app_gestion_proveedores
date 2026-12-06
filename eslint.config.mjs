import coreWebVitals from "eslint-config-next/core-web-vitals";
import typescript from "eslint-config-next/typescript";

const eslintConfig = [
  {
    ignores: [".next/**", "node_modules/**", "next-env.d.ts", "out/**", "build/**", ".respaldo/**"],
  },
  ...coreWebVitals,
  ...typescript,
  {
    rules: {
      // Reglas nuevas del compilador de React 19: informan pero no bloquean.
      // Marcan patrones intencionales (sincronizar desde localStorage/DOM al montar).
      "react-hooks/set-state-in-effect": "warn",
      "react-hooks/immutability": "warn",
      // Variables o argumentos sin usar a propósito: prefijarlos con "_".
      "@typescript-eslint/no-unused-vars": [
        "warn",
        { argsIgnorePattern: "^_", varsIgnorePattern: "^_", caughtErrorsIgnorePattern: "^_" },
      ],
    },
  },
];

export default eslintConfig;
