import { config } from "@workspace/eslint-config/base"

export default [
  {
    ignores: ["out/**"],
  },
  ...config,
  {
    languageOptions: {
      globals: {
        __dirname: "readonly",
        console: "readonly",
        document: "readonly",
        navigator: "readonly",
        process: "readonly",
        window: "readonly",
      },
    },
  },
]
