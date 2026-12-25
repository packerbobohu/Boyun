<script setup lang="ts">
const route = useRoute()
const pageSlug = computed(() => String(route.params.slug || ''))
const resourceId = computed(() => String(route.params.resourceId || ''))
const detailUrl = computed(() => `/api/hidden-pages/${encodeURIComponent(pageSlug.value)}/resources/${encodeURIComponent(resourceId.value)}`)
const { data: resource, error, pending } = await useFetch<any>(detailUrl)
const message = ref('')

async function favorite() {
  message.value = '隐藏页面专属资源暂不支持加入公开收藏。'
}

useHead(() => ({
  title: resource.value?.title ? `${resource.value.title} · ${resource.value.hidden_page?.title || '专属资源'} · 资源集` : '专属资源详情 · 资源集',
  meta: [{ name: 'robots', content: 'noindex, nofollow' }]
}))
</script>

<template>
  <div class="hidden-detail-shell">
    <SiteHeader />
    <main class="container page hidden-detail-main">
      <div v-if="pending" class="empty-state"><p>正在加载资源详情…</p></div>
      <div v-else-if="error" class="empty-state">
        <span class="empty-icon">!</span>
        <strong>资源详情无法加载</strong>
        <p>{{ (error as any)?.data?.statusMessage || '请确认已通过隐藏页面密码验证，或该资源仍然有效。' }}</p>
        <NuxtLink :to="`/hidden/${encodeURIComponent(pageSlug)}`" class="btn" style="margin-top:16px">返回隐藏页面</NuxtLink>
      </div>
      <article v-else-if="resource" class="detail-panel hidden-detail-panel">
        <NuxtLink :to="`/hidden/${encodeURIComponent(pageSlug)}`" class="text-link">← 返回{{ resource.hidden_page?.title || '隐藏页面' }}</NuxtLink>
        <div class="hidden-detail-private-label">PRIVATE COLLECTION · 专属资源</div>
        <img v-if="resource.cover_url" :src="resource.cover_url" :alt="resource.title" class="hidden-detail-cover">
        <div class="hidden-detail-heading">
          <span class="category-label">{{ resource.category_name || '专属资源' }}</span>
          <h1>{{ resource.title }}</h1>
          <p class="detail-summary">{{ resource.summary || '暂无资源简介' }}</p>
        </div>
        <div v-if="resource.description" class="detail-description">{{ resource.description }}</div>
        <div class="spread hidden-detail-links-heading"><h2 class="detail-section-title">获取资源</h2></div>
        <div v-if="resource.links?.length" class="hidden-detail-links">
          <div v-for="link in resource.links" :key="link.id" class="share-link-card">
            <div class="share-platform"><span class="drive-icon">↗</span><div><strong>{{ link.platform || '网盘分享' }}</strong><p>{{ link.note || '通过分享链接获取资源' }}</p><div v-if="link.access_code" class="access-code">提取码：{{ link.access_code }}</div></div></div>
            <a class="btn" :href="link.url" target="_blank" rel="noopener noreferrer">打开分享链接 ↗</a>
          </div>
        </div>
        <div v-else class="notice">该资源暂未配置分享链接。</div>
        <p v-if="message" class="notice">{{ message }}</p>
        <p class="hidden-detail-security-note">本资源属于密码保护页面，仅通过该页面验证后可访问。</p>
      </article>
    </main>
    <SiteFooter />
  </div>
</template>

<style scoped>
.hidden-detail-shell{min-height:100vh;display:flex;flex-direction:column;background:#f5f8f6}.hidden-detail-main{flex:1}.hidden-detail-panel{max-width:980px;margin:0 auto}.hidden-detail-private-label{margin-top:24px;color:#16816f;font-size:10px;font-weight:800;letter-spacing:2px}.hidden-detail-cover{display:block;width:100%;max-height:360px;margin:20px 0;object-fit:cover;border-radius:16px;background:#edf3ef}.hidden-detail-heading{margin-top:20px}.hidden-detail-heading h1{margin:12px 0;color:#1d3937;font-size:clamp(26px,4vw,38px);font-weight:850}.hidden-detail-links-heading{margin:30px 0 15px}.hidden-detail-links{display:grid;gap:12px}.hidden-detail-security-note{margin-top:24px;padding:12px 14px;border-radius:10px;background:#f0f7f3;color:#658078;font-size:11px}
</style>
