<script setup lang="ts">
const requestFetch = useRequestFetch()
const { data: collection, refresh } = await useAsyncData('favorites-page-data', async () => {
  const me: any = await requestFetch('/api/auth/me').catch(() => ({ user: null }))
  if (!me?.user) return { user: null, items: [] as any[] }
  const items = await requestFetch<any[]>('/api/favorites').catch(() => [])
  return { user: me.user, items: Array.isArray(items) ? items : [] }
}, {
  default: () => ({ user: null, items: [] as any[] })
})
const me = computed(() => collection.value?.user ?? null)
const items = computed(() => collection.value?.items ?? [])
const actionError = ref('')

async function remove(id: string) {
  actionError.value = ''
  try {
    await $fetch(`/api/favorites/${id}`, { method: 'DELETE', credentials: 'same-origin' })
    await refresh()
  } catch (error: any) {
    actionError.value = error.data?.statusMessage || '取消收藏失败，请重新登录后重试'
  }
}
</script>

<template>
  <div>
    <SiteHeader active="favorites" />
    <main class="container page">
      <div class="page-heading"><div><span class="section-kicker">YOUR COLLECTION</span><h1>我的收藏</h1><p>把喜欢的资源收集起来，方便下次快速找到。</p></div></div>
      <p v-if="actionError" class="error">{{ actionError }}</p>
      <div v-if="!me" class="empty-state"><span class="empty-icon">♡</span><strong>登录后查看你的收藏</strong><p>登录账号即可保存和管理感兴趣的资源。</p><NuxtLink to="/login" class="btn" style="margin-top:16px">立即登录</NuxtLink></div>
      <div v-else-if="items.length" class="stack">
        <div v-for="r in items" :key="r.id" class="favorite-row">
          <div><NuxtLink :to="`/resource/${r.slug}`" class="favorite-title">{{ r.title }}</NuxtLink><p>{{ r.summary }}</p></div>
          <div class="row"><NuxtLink :to="`/resource/${r.slug}`" class="text-link">查看资源 →</NuxtLink><button type="button" class="btn btn-danger btn-small" @click="remove(r.id)">取消收藏</button></div>
        </div>
      </div>
      <div v-else class="empty-state"><span class="empty-icon">♡</span><strong>收藏夹还是空的</strong><p>去资源库逛逛，遇到喜欢的内容就收藏起来。</p><NuxtLink to="/library" class="btn" style="margin-top:16px">浏览资源</NuxtLink></div>
    </main>
    <SiteFooter />
  </div>
</template>
