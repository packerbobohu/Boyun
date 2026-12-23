<script setup lang="ts">
const route = useRoute()
const { data: r, error } = await useFetch<any>(() => `/api/resources/${route.params.slug}`)
const { data: me } = await useFetch<any>('/api/auth/me')
const message = ref('')
async function favorite() {
  if (!me.value?.user) { await navigateTo('/login'); return }
  try { await $fetch('/api/favorites', { method: 'POST', body: { resourceId: r.value.id } }); message.value = '已加入收藏' }
  catch (e: any) { message.value = e.data?.statusMessage || '操作失败' }
}
</script>
<template>
  <div><SiteHeader active="library" /><main class="container page">
    <div v-if="error" class="empty-state"><span class="empty-icon">!</span><strong>资源不存在或已下架</strong><p>返回资源库，继续发现其他内容。</p><NuxtLink to="/library" class="btn" style="margin-top:16px">返回资源库</NuxtLink></div>
    <article v-else-if="r" class="detail-panel">
      <NuxtLink to="/library" class="text-link">← 返回资源库</NuxtLink>
      <div style="margin-top:22px"><span class="category-label">{{ r.category_name || '精选资源' }}</span><h1>{{ r.title }}</h1><p class="detail-summary">{{ r.summary }}</p></div>
      <img v-if="r.cover_url" :src="r.cover_url" :alt="r.title" class="detail-cover">
      <div v-if="r.description" class="detail-description">{{ r.description }}</div>
      <div class="spread" style="margin:28px 0 15px"><h2 class="detail-section-title">获取资源</h2><button class="btn btn-secondary" @click="favorite">☆ 收藏资源</button></div>
      <p v-if="message" class="notice">{{ message }}</p>
      <div v-for="link in r.links" :key="link.id" class="share-link-card">
        <div class="share-platform"><span class="drive-icon">↗</span><div><strong>{{ link.platform || '网盘分享' }}</strong><p>{{ link.note || '通过分享链接获取资源' }}</p><div v-if="link.access_code" class="access-code">提取码：{{ link.access_code }}</div></div></div>
        <a class="btn" :href="link.url" target="_blank" rel="noopener noreferrer">打开分享链接 ↗</a>
      </div>
      <div v-if="!r.links?.length" class="notice">该资源暂未配置分享链接，请稍后再来查看。</div>
    </article>
  </main><SiteFooter /></div>
</template>
