// Where the Nuxt server forwards /api and /uploads. Inside docker this is the
// backend service (http://backend:8000); outside it is the local backend.
// Trailing slashes are stripped so the proxy target never becomes "//api".
const apiBase = (process.env.NUXT_API_BASE || "http://localhost:8000").replace(
  /\/+$/,
  "",
);

// https://nuxt.com/docs/api/configuration/nuxt-config
export default defineNuxtConfig({
  compatibilityDate: "2025-07-15",
  devtools: { enabled: true },
  css: ["~/assets/css/tokens.css", "~/assets/css/main.css"],

  app: {
    head: {
      link: [
        { rel: "icon", type: "image/x-icon", href: "/favicon.ico" },
        { rel: "preconnect", href: "https://fonts.googleapis.com" },
        {
          rel: "preconnect",
          href: "https://fonts.gstatic.com",
          crossorigin: "",
        },
        {
          rel: "stylesheet",
          href: "https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap",
        },
        {
          rel: "stylesheet",
          href: "https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.5.2/css/all.min.css",
        },
      ],
    },
  },

  // The browser only talks to this server, so there is no CORS and the
  // httpOnly session cookie stays same-origin.
  routeRules: {
    "/api/**": { proxy: `${apiBase}/api/**` },
    "/uploads/**": { proxy: `${apiBase}/uploads/**` },
  },

  modules: ["@nuxt/eslint"],
});
