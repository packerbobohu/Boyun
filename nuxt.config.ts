export default defineNuxtConfig({
  compatibilityDate: '2025-09-01',
  experimental: {
    asyncContext: true
  },
  devtools: { enabled: false },
  modules: [],
  css: ['~/assets/css/main.css'],
  nitro: {
    preset: 'cloudflare_module',
    cloudflare: {
      deployConfig: true,
      nodeCompat: true
    }
  },
  app: {
    pageTransition: false,
    layoutTransition: false,
    head: {
      title: '资源集 · 高效发现优质资源',
      meta: [{ name: 'description', content: '综合资源导航与网盘资源分享平台' }]
    }
  }
})
