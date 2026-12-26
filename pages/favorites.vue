<script setup lang="ts">
/**
 * Favorites page intentionally loads after mount. Authentication failures are
 * treated as a signed-out state, while network/server failures are displayed
 * as a retryable error instead of leaving the route blank.
 */
type Favorite = { id: string | number; title: string; slug: string; summary?: string }

const me = ref<any>(null)
const items = ref<Favorite[]>([])
const loading = ref(true)
const loadError = ref('')
const actionError = ref('')
const removingId = ref<string | number | null>(null)
const favoriteState = useState<Record<string, boolean>>('resource-favorite-state', () => ({}))
let requestVersion = 0

async function loadFavorites() {
  const currentRequest = ++requestVersion
  loading.value = true
  loadError.value = ''
  actionError.value = ''

  try {
    const profile: any = await $fetch('/api/auth/me', { credentials: 'same-origin' })
    if (currentRequest !== requestVersion) return
    me.value = profile?.user ?? null

    if (!me.value) {
      items.value = []
      loading.value = false
      return
    }

    const favorites: any = await $fetch('/api/favorites', { credentials: 'same-origin' })
    if (currentRequest !== requestVersion) return
    items.value = Array.isArray(favorites) ? favorites : (Array.isArray(favorites?.items) ? favorites.items : [])
    // 收藏页是服务端真实收藏关系的基准，将结果同步到全站共享状态。
    const nextState: Record<string, boolean> = {}
    for (const item of items.value) nextState[String(item.id)] = true
    favoriteState.value = nextState
  } catch (error: any) {
    if (currentRequest !== requestVersion) return
    // A 401 from the favorites endpoint means the session is no longer valid.
    if (Number(error?.statusCode || error?.status || error?.response?.status) === 401) {
      me.value = null
      items.value = []
    } else {
      loadError.value = error?.data?.statusMessage || '收藏列表暂时无法加载，请稍后重试。'
    }
  } finally {
    if (currentRequest === requestVersion) loading.value = false
  }
}

async function remove(id: string | number) {
  actionError.value = ''
  removingId.value = id
  try {
    await $fetch(`/api/favorites/${encodeURIComponent(String(id))}`, {
      method: 'DELETE',
      credentials: 'same-origin'
    })
    items.value = items.value.filter(item => String(item.id) !== String(id))
    favoriteState.value[String(id)] = false
  } catch (error: any) {
    actionError.value = error?.data?.statusMessage || '取消收藏失败，请重新登录后重试。'
  } finally {
    removingId.value = null
  }
}

onMounted(() => {
  void loadFavorites()
})

onBeforeUnmount(() => {
  requestVersion++
})
</script>

<template>
  <div class="inner-page">
    <SiteHeader active="favorites" />
    <main class="container page">
      <div class="page-heading">
        <div>
          <span class="section-kicker">YOUR COLLECTION</span>
          <h1>我的收藏</h1>
          <p>把喜欢的资源收集起来，方便下次快速找到。</p>
        </div>
      </div>

      <p v-if="actionError" class="error" role="alert">{{ actionError }}</p>

      <div v-if="loading" class="empty-state" role="status" aria-live="polite">
        <span class="empty-icon">♡</span>
        <strong>正在加载我的收藏</strong>
        <p>请稍候，正在读取你的收藏列表。</p>
      </div>
      <div v-else-if="loadError" class="empty-state" role="alert">
        <span class="empty-icon">!</span>
        <strong>收藏列表加载失败</strong>
        <p>{{ loadError }}</p>
        <button class="btn" type="button" style="margin-top:16px" @click="loadFavorites">重新加载</button>
      </div>
      <div v-else-if="!me" class="empty-state">
        <span class="empty-icon">♡</span>
        <strong>登录后查看你的收藏</strong>
        <p>登录账号即可保存和管理感兴趣的资源。</p>
        <NuxtLink to="/login" class="btn" style="margin-top:16px">立即登录</NuxtLink>
      </div>
      <div v-else-if="items.length" class="stack">
        <div v-for="resource in items" :key="resource.id" class="favorite-row">
          <div>
            <NuxtLink :to="`/resource/id-${encodeURIComponent(String(resource.id))}`" class="favorite-title">{{ resource.title }}</NuxtLink>
            <p>{{ resource.summary }}</p>
          </div>
          <div class="row">
            <NuxtLink :to="`/resource/id-${encodeURIComponent(String(resource.id))}`" class="text-link">查看资源 →</NuxtLink>
            <button
              type="button"
              class="btn btn-danger btn-small"
              :disabled="removingId === resource.id"
              @click="remove(resource.id)"
            >{{ removingId === resource.id ? '处理中…' : '取消收藏' }}</button>
          </div>
        </div>
      </div>
      <div v-else class="empty-state">
        <span class="empty-icon">♡</span>
        <strong>收藏夹还是空的</strong>
        <p>去资源库逛逛，遇到喜欢的内容就收藏起来。</p>
        <NuxtLink to="/library" class="btn" style="margin-top:16px">浏览资源</NuxtLink>
      </div>
    </main>
    <SiteFooter />
  </div>
</template>
