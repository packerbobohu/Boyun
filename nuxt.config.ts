export default defineNuxtConfig({	
  compatibilityDate: '2025-09-01',
  experimental: {
    asyncContext: true
  },
  devtools: { enabled: true },
  modules: [],
  css: ['~/assets/css/main.css'],
  nitro: { preset: 'cloudflare_module' },
  app: {
    head: {
      title: '资源集 · 高效发现优质资源',
      meta: [{ name: 'description', content: '综合资源导航与网盘资源分享平台' }]
    }
  }
  
})
