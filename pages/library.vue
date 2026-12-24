<script setup lang="ts">
const route = useRoute()
const router = useRouter()
const q = ref(String(route.query.q || ''))
const category = ref(String(route.query.category || ''))

const { data: categories } = await useFetch<any[]>('/api/categories', {
  default: () => [],
  key: 'library-categories'
})
const { data: result, error: resultError } = await useFetch<any>('/api/resources', {
  query: computed(() => ({ q: q.value, category: category.value, size: 30 })),
  default: () => ({ items: [], total: 0, page: 1, size: 30 }),
  key: 'library-resources'
})

watch([q, category], () => {
  const query = {
    ...(q.value.trim() ? { q: q.value.trim() } : {}),
    ...(category.value ? { category: category.value } : {})
  }
  const currentQ = typeof route.query.q === 'string' ? route.query.q : ''
  const currentCategory = typeof route.query.category === 'string' ? route.query.category : ''
  if (currentQ !== (query.q || '') || currentCategory !== (query.category || '')) {
    void router.replace({ path: '/library', query })
  }
}, { flush: 'post' })

watch(() => [route.query.q, route.query.category], ([nextQ, nextCategory]) => {
  q.value = typeof nextQ === 'string' ? nextQ : ''
  category.value = typeof nextCategory === 'string' ? nextCategory : ''
})
</script>

<template>
  <div>
    <SiteHeader active="library" />
    <main class="container page">
      <div class="page-heading">
        <div><span class="section-kicker">EXPLORE LIBRARY</span><h1>探索资源库</h1><p>按关键词或分类筛选，发现适合你的数字资源。</p></div>
        <span class="result-count">共 {{ result?.total || 0 }} 项资源</span>
      </div>
      <div class="filter-panel">
        <input v-model="q" class="field filter-search" placeholder="输入资源名称、关键词或用途…">
        <select v-model="category" class="field filter-select">
          <option value="">全部分类</option>
          <option v-for="c in categories" :key="c.id" :value="c.slug">{{ c.name }}</option>
        </select>
        <button class="btn btn-secondary" type="button" @click="q='';category=''">重置筛选</button>
      </div>
      <div v-if="resultError" class="empty-state"><span class="empty-icon">!</span><strong>资源加载失败</strong><p>请稍后重试，或刷新页面。</p></div>
      <div v-else-if="result?.items?.length" class="resource-grid"><ResourceCard v-for="r in result.items" :key="r.id" :resource="r" /></div>
      <div v-else class="empty-state"><span class="empty-icon">⌕</span><strong>暂未找到匹配资源</strong><p>试试更换关键词，或选择其他分类。</p></div>
    </main>
    <SiteFooter />
  </div>
</template>
