export default defineNuxtConfig({
  devtools: { enabled: true },

  nitro: {
    compatibilityDate: '2026-02-26',
  },

  runtimeConfig: {
    public: {
      apiBase: process.env.NUXT_PUBLIC_API_BASE || 'http://127.0.0.1:8000',
    },
  },

  vite: {
    server: {
      host: '0.0.0.0',
      port: 3000,
      strictPort: true,
      allowedHosts: true,
      hmr: process.env.CLOUDFLARE_TUNNEL
        ? false
        : {
            protocol: 'ws',
            host: 'localhost',
            port: 3000,
            clientPort: 3000,
          },
    },
  },

  modules: ['@nuxtjs/tailwindcss', '@nuxtjs/google-fonts', '@pinia/nuxt'],

  googleFonts: {
    families: {
      Poppins: [400, 500, 600, 700, 800],
    },
    display: 'swap',
  },

  css: ['~/assets/css/main.css'],
})
