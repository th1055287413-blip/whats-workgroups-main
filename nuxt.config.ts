import pkg from "./package.json";

export default defineNuxtConfig({
  compatibilityDate: "2026-02-13",
  ssr: false,
  devtools: { enabled: true },

  modules: ["@nuxt/ui", "@pinia/nuxt", "@nuxtjs/i18n"],

  css: ["~/assets/css/main.css"],

  ui: {
    theme: {
      colors: ["primary", "secondary", "success", "info", "warning", "error"],
    },
  },

  colorMode: {
    preference: "system",
    fallback: "light",
  },

  i18n: {
    locales: [
      { code: "zh-TW", name: "繁體中文", file: "zh-TW.json" },
      { code: "en", name: "English", file: "en.json" },
    ],
    defaultLocale: "zh-TW",
    langDir: "locales/",
    strategy: "no_prefix",
  },

  runtimeConfig: {
    public: {
      apiBase: "",
      appVersion: pkg.version,
    },
  },
});
