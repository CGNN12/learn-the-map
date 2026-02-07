// https://nuxt.com/docs/api/configuration/nuxt-config
export default defineNuxtConfig({
  modules: ["@nuxt/eslint", "@nuxt/ui", "@nuxthub/core", "@nuxtjs/leaflet"],

  devtools: {
    enabled: true,
  },

  css: ["leaflet/dist/leaflet.css", "~/assets/css/main.css"],

  routeRules: {
    "/": { prerender: false },
    "/login": { prerender: true },
    "/register": { prerender: true },
  },

  compatibilityDate: "2025-01-15",

  hub: {
    db: "sqlite",
  },

  eslint: {
    config: {
      stylistic: {
        commaDangle: "never",
        braceStyle: "1tbs",
      },
    },
  },

  // Leaflet should not be server-side rendered
  leaflet: {
    markerCluster: false,
  },
});
