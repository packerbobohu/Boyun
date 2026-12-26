<script setup lang="ts">
const route = useRoute()
const resourceKey = computed(() => {
  const value = route.params.slug
  return Array.isArray(value) ? String(value[0] || '') : String(value || '')
})

// Encode the route parameter exactly once. The API also accepts legacy slugs,
// while new cards and favorites consistently link by database ID.
const { data: r, error, refresh } = await useFetch<any>(
  () => resourceKey.value
    ? `/api/resources/${encodeURIComponent(resourceKey.value)}`
    : '/api/resources/__missing_resource_key__',
  { watch: [resourceKey], key: `resource-detail-${resourceKey.value || 'missing'}` }
)
const { data: me } = await useFetch<any>('/api/auth/me')
const message = ref('')
const favoriteLoading = ref(false)

useHead(() => ({
  title: r.value?.title ? `${r.value.title} · 资源集` : '资源详情 · 资源集',
  meta: [{ name: 'description', content: r.value?.summary || '查看资源详情与获取方式。' }]
}))

async function favorite() {
  if (!me.value?.user) {
    await navigateTo('/login')
    return
  }
  if (!r.value?.id || favoriteLoading.value) return
  favoriteLoading.value = true
  message.value = ''
  try {
    await $fetch('/api/favorites', {
      method: 'POST',
      body: { resourceId: r.value.id },
      credentials: 'same-origin'
    })
    message.value = '已加入收藏'
  } catch (e: any) {
    message.value = e?.data?.statusMessage || '收藏失败，请稍后重试。'
  } finally {
    favoriteLoading.value = false
  }
}
</script>

<template>
  <div class="inner-page">
    <SiteHeader active="library" />
    <main class="container page">
      <div v-if="error" class="empty-state" role="alert">
        <span class="empty-icon">!</span>
        <strong>{{ error.statusCode === 404 ? '资源不存在或已下架' : '资源详情暂时无法加载' }}</strong>
        <p>{{ error.data?.statusMessage || '请检查网络连接后重试，或返回资源库继续浏览。' }}</p>
        <div class="row" style="justify-content:center; margin-top:16px">
          <button class="btn btn-secondary" type="button" @click="refresh()">重新加载</button>
          <NuxtLink to="/library" class="btn">返回资源库</NuxtLink>
        </div>
      </div>

      <article v-else-if="r" class="detail-panel">
        <NuxtLink to="/library" class="text-link">← 返回资源库</NuxtLink>
        <div class="detail-heading" style="margin-top:22px">
          <span class="category-label">{{ r.category_name || '精选资源' }}</span>
          <h1>{{ r.title }}</h1>
          <p v-if="r.summary" class="detail-summary">{{ r.summary }}</p>
          <div class="detail-meta-line">
            <span v-if="r.created_at">收录于 {{ String(r.created_at).slice(0, 10) }}</span>
            <span v-if="Number(r.view_count) >= 0">浏览 {{ Number(r.view_count || 0) }} 次</span>
          </div>
        </div>

        <img v-if="r.cover_url" :src="r.cover_url" :alt="`${r.title}封面`" class="detail-cover">
        <div v-if="r.description" class="detail-description">{{ r.description }}</div>

        <div v-if="r.tags?.length" class="detail-tags" aria-label="资源标签">
          <span v-for="tag in r.tags" :key="tag.slug || tag.name"># {{ tag.name }}</span>
        </div>

        <div class="spread detail-actions" style="margin:28px 0 15px">
          <h2 class="detail-section-title">获取资源</h2>
          <button class="btn btn-secondary" type="button" :disabled="favoriteLoading" @click="favorite">
            {{ favoriteLoading ? '处理中…' : '☆ 收藏资源' }}
          </button>
        </div>
        <p v-if="message" class="notice" role="status">{{ message }}</p>

        <div v-for="link in r.links || []" :key="link.id" class="share-link-card">
          <div class="share-platform">
            <span class="drive-icon">↗</span>
            <div>
              <strong>{{ link.platform || '网盘分享' }}</strong>
              <p>{{ link.note || '通过分享链接获取资源' }}</p>
              <div v-if="link.access_code" class="access-code">提取码：{{ link.access_code }}</div>
            </div>
          </div>
          <a class="btn" :href="link.url" target="_blank" rel="noopener noreferrer">打开分享链接 ↗</a>
        </div>
        <div v-if="!r.links?.length" class="notice">该资源暂未配置分享链接，请稍后再来查看。</div>
      </article>

      <div v-else class="empty-state" role="status" aria-live="polite">
        <span class="empty-icon">⌕</span>
        <strong>正在加载资源详情</strong>
        <p>请稍候，正在读取资源信息。</p>
      </div>
    </main>
    <SiteFooter />
  </div>
</template>

<style scoped>
.detail-meta-line { display: flex; flex-wrap: wrap; gap: 14px; margin-top: 12px; color: #9aa8a7; font-size: 11px; }
.detail-tags { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 22px; }
.detail-tags span { padding: 6px 10px; border-radius: 20px; color: #438477; background: #eef7f3; font-size: 11px; }
@media (max-width: 680px) { .detail-actions { align-items: flex-start; flex-direction: column; gap: 12px; } }
</style>
