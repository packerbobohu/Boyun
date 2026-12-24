<script setup lang="ts">
/**
 * Resource library page.
 * Fetch data after the route component is mounted instead of awaiting useFetch
 * in setup. This keeps client-side navigation from being held by an SSR-style
 * async dependency and always renders a visible loading/error state.
 */
const route = useRoute()
const router = useRouter()

type Category = { id: string | number; name: string; slug: string }
type Resource = Record<string, any>
type ResourceResult = { items: Resource[]; total: number; page?: number; size?: number }

const q = ref(typeof route.query.q === 'string' ? route.query.q : '')
const category = ref(typeof route.query.category === 'string' ? route.query.category : '')
const categories = ref<Category[]>([])
const result = ref<ResourceResult>({ items: [], total: 0, page: 1, size: 30 })
const loading = ref(true)
const loadError = ref('')
let requestVersion = 0
let filterTimer: ReturnType<typeof setTimeout> | undefined

async function loadLibrary() {
  const currentRequest = ++requestVersion
  loading.value = true
  loadError.value = ''

  const [categoryResponse, resourceResponse] = await Promise.allSettled([
    $fetch<Category[]>('/api/categories', { credentials: 'same-origin' }),
    $fetch<ResourceResult>('/api/resources', {
      query: {
        q: q.value.trim(),
        category: category.value,
        page: 1,
        size: 30
      },
      credentials: 'same-origin'
    })
  ])

  // Ignore a slower response if the user has already changed the filters.
  if (currentRequest !== requestVersion) return

  if (categoryResponse.status === 'fulfilled') {
    categories.value = Array.isArray(categoryResponse.value) ? categoryResponse.value : []
  }

  if (resourceResponse.status === 'fulfilled') {
    const payload: any = resourceResponse.value
    result.value = {
      items: Array.isArray(payload) ? payload : (Array.isArray(payload?.items) ? payload.items : []),
      total: Number(payload?.total ?? (Array.isArray(payload) ? payload.length : 0)),
      page: Number(payload?.page ?? 1),
      size: Number(payload?.size ?? 30)
    }
  } else {
    result.value = { items: [], total: 0, page: 1, size: 30 }
    loadError.value = '资源列表暂时无法加载，请检查网络连接后重试。'
  }


  loading.value = false
}

function syncFiltersToUrl() {
  const query = {
    ...(q.value.trim() ? { q: q.value.trim() } : {}),
    ...(category.value ? { category: category.value } : {})
  }
  const currentQ = typeof route.query.q === 'string' ? route.query.q : ''
  const currentCategory = typeof route.query.category === 'string' ? route.query.category : ''

  if (currentQ !== (query.q || '') || currentCategory !== (query.category || '')) {
    void router.replace({ path: '/library', query })
  }
  void loadLibrary()
}

watch([q, category], () => {
  if (filterTimer) clearTimeout(filterTimer)
  filterTimer = setTimeout(syncFiltersToUrl, 250)
})

// Browser back/forward navigation updates the visible filters and reloads data.
watch(() => [route.query.q, route.query.category], ([nextQ, nextCategory]) => {
  const nextSearch = typeof nextQ === 'string' ? nextQ : ''
  const nextCategoryValue = typeof nextCategory === 'string' ? nextCategory : ''
  if (q.value !== nextSearch || category.value !== nextCategoryValue) {
    q.value = nextSearch
    category.value = nextCategoryValue
  }
})

onMounted(() => {
  void loadLibrary()
})

onBeforeUnmount(() => {
  if (filterTimer) clearTimeout(filterTimer)
  requestVersion++
})
</script>

<template>
  <div class="inner-page">
    <SiteHeader active="library" />
    <main class="container page">
      <div class="page-heading">
        <div>
          <span class="section-kicker">EXPLORE LIBRARY</span>
          <h1>探索资源库</h1>
          <p>按关键词或分类筛选，发现适合你的数字资源。</p>
        </div>
        <span class="result-count">共 {{ result.total }} 项资源</span>
      </div>

      <div class="filter-panel">
        <input v-model="q" class="field filter-search" placeholder="输入资源名称、关键词或用途…" aria-label="搜索资源">
        <select v-model="category" class="field filter-select" aria-label="资源分类">
          <option value="">全部分类</option>
          <option v-for="item in categories" :key="item.id" :value="item.slug">{{ item.name }}</option>
        </select>
        <button class="btn btn-secondary" type="button" :disabled="loading && !q && !category" @click="q = ''; category = ''">重置筛选</button>
      </div>

      <div v-if="loading" class="empty-state" role="status" aria-live="polite">
        <span class="empty-icon">⌕</span>
        <strong>正在加载资源库</strong>
        <p>请稍候，正在为你整理资源。</p>
      </div>
      <div v-else-if="loadError" class="empty-state" role="alert">
        <span class="empty-icon">!</span>
        <strong>资源加载遇到问题</strong>
        <p>{{ loadError }}</p>
        <button class="btn" type="button" style="margin-top:16px" @click="loadLibrary">重新加载</button>
      </div>
      <div v-else-if="result.items.length" class="resource-grid">
        <ResourceCard v-for="resource in result.items" :key="resource.id" :resource="resource" />
      </div>
      <div v-else class="empty-state">
        <span class="empty-icon">⌕</span>
        <strong>暂未找到匹配资源</strong>
        <p>试试更换关键词，或选择其他分类。</p>
      </div>
    </main>
    <SiteFooter />
  </div>
</template>
