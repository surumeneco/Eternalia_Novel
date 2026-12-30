export default defineNuxtConfig({
  compatibilityDate: '2026-10-28',
  // Only Bootstrap's responsive grid: no Reboot, typography or DOM-state JS.
  css: ['bootstrap/dist/css/bootstrap-grid.min.css', 'bootstrap-icons/font/bootstrap-icons.min.css', '~/assets/css/eternalia.css'],
  app: { head: { title: 'Eternalia' } },
  runtimeConfig: {
    apiInternalUrl: process.env.NUXT_API_INTERNAL_URL ?? 'http://127.0.0.1:3001',
  },
});
