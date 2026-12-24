<script setup lang="ts">
const router = useRouter()
const keyword = ref('')
const categories = ref<any[]>([])
const categoriesPending = ref(true)
const resources = ref<any>({ items: [], total: 0, page: 1, size: 6 })
const resourcesPending = ref(true)
const resourcesError = ref(false)

const popularSearches = ['AI 工具', '办公软件', '设计素材', '学习教程']
const categoryIcons = ['▦', '⌘', '✳', '◈', '▤', '⌁', '✦', '◉']
const resourceItems = computed(() => Array.isArray(resources.value) ? resources.value : (resources.value?.items ?? []))
const resourceTotal = computed(() => Number(Array.isArray(resources.value) ? resources.value.length : (resources.value?.total ?? resourceItems.value.length)))
const categoryTotal = computed(() => categories.value.length)

function search(value = keyword.value) {
  const q = value.trim()
  void router.push(q ? { path: '/library', query: { q } } : { path: '/library' })
}
function categoryIcon(index: number) { return categoryIcons[index % categoryIcons.length] }

// Load the home data through Nuxt's async-data lifecycle. This keeps the
// server-rendered page and client navigation in sync and avoids a blank/loading
// frame on every route return.
await useAsyncData('home-page-data', async () => {
  const [categoryResult, resourceResult] = await Promise.allSettled([
    $fetch<any[]>('/api/categories'),
    $fetch<any>('/api/resources', { query: { size: 6 } })
  ])
  if (categoryResult.status === 'fulfilled') {
    categories.value = Array.isArray(categoryResult.value) ? categoryResult.value : []
  } else {
    categories.value = []
  }
  if (resourceResult.status === 'fulfilled') {
    resources.value = resourceResult.value ?? { items: [], total: 0 }
  } else {
    resourcesError.value = true
    resources.value = { items: [], total: 0 }
  }
  categoriesPending.value = false
  resourcesPending.value = false
  return true
})
</script>

<template>
  <div class="home-page">
    <SiteHeader active="home" />

    <main>
      <section class="home-hero">
        <div class="home-hero-grid" aria-hidden="true"></div>
        <div class="home-hero-glow home-hero-glow-a" aria-hidden="true"></div>
        <div class="home-hero-glow home-hero-glow-b" aria-hidden="true"></div>

        <div class="container home-hero-inner">
          <div class="home-hero-copy">
            <div class="home-eyebrow">
              <span class="home-eyebrow-pulse"></span>
              RESOURCE HUB
              <span class="home-eyebrow-divider"></span>
              精选数字资源平台
            </div>

            <h1>
              发现好资源，<br>
              <span>让效率与灵感</span>触手可及。
            </h1>
            <p class="home-hero-desc">
              汇集实用软件、AI 工具、学习教程与设计素材。用一次搜索，发现真正值得收藏的数字好物。
            </p>

            <form class="home-search" role="search" @submit.prevent="search()">
              <span class="home-search-icon" aria-hidden="true">
                <svg viewBox="0 0 24 24" fill="none">
                  <circle cx="10.8" cy="10.8" r="6.8" stroke="currentColor" stroke-width="1.8" />
                  <path d="m16 16 4.2 4.2" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" />
                </svg>
              </span>
              <input v-model="keyword" type="search" placeholder="搜索软件、教程、AI 工具或关键词…" aria-label="搜索资源">
              <button type="submit" class="home-search-button">搜索资源 <span>↗</span></button>
            </form>

            <div class="home-popular-searches">
              <span class="home-popular-label">大家都在搜</span>
              <button v-for="term in popularSearches" :key="term" type="button" @click="search(term)">{{ term }}</button>
            </div>

            <div class="home-hero-proof">
              <div class="home-proof-item">
                <strong>{{ resourceTotal.toLocaleString() }}<i>+</i></strong>
                <span>精选资源</span>
              </div>
              <span class="home-proof-line"></span>
              <div class="home-proof-item">
                <strong>{{ categoryTotal.toLocaleString() }}<i>+</i></strong>
                <span>资源分类</span>
              </div>
              <span class="home-proof-line"></span>
              <div class="home-proof-item">
                <strong>持续</strong>
                <span>更新收录</span>
              </div>
            </div>
          </div>

          <div class="home-hero-art" aria-label="资源集数字资源展示">
            <div class="home-art-orbit home-art-orbit-one"></div>
            <div class="home-art-orbit home-art-orbit-two"></div>
            <div class="home-art-spark home-art-spark-one">✦</div>
            <div class="home-art-spark home-art-spark-two">✧</div>

            <div class="home-art-main-card">
              <div class="home-art-card-top">
                <div class="home-art-window-dots"><i></i><i></i><i></i></div>
                <span>RESOURCE COLLECTION</span>
              </div>
              <div class="home-art-card-title">灵感资源库</div>
              <div class="home-art-card-subtitle">为每一次探索，提供一点新可能</div>
              <div class="home-art-files">
                <div class="home-art-file home-art-file-green">
                  <span class="home-art-file-icon">⌘</span>
                  <span><b>效率工具</b><small>TOOLS & APPS</small></span>
                  <i>↗</i>
                </div>
                <div class="home-art-file home-art-file-blue">
                  <span class="home-art-file-icon">◈</span>
                  <span><b>学习资料</b><small>LEARNING</small></span>
                  <i>↗</i>
                </div>
                <div class="home-art-file home-art-file-violet">
                  <span class="home-art-file-icon">✳</span>
                  <span><b>设计素材</b><small>CREATIVE ASSETS</small></span>
                  <i>↗</i>
                </div>
              </div>
              <div class="home-art-card-footer"><span><i></i> 持续发现 · 持续更新</span><b>RH / 01</b></div>
            </div>

            <div class="home-art-float home-art-float-top">
              <span class="home-float-icon">✦</span>
              <span><b>精选好物</b><small>CURATED FOR YOU</small></span>
            </div>
            <div class="home-art-float home-art-float-bottom">
              <span class="home-float-check">✓</span>
              <span><b>一站式发现</b><small>搜索 · 收藏 · 分享</small></span>
            </div>
          </div>
        </div>

        <div class="container home-hero-bottom">
          <span>EXPLORE WHAT YOU NEED</span>
          <span class="home-hero-bottom-line"></span>
          <span>好资源，不必到处找</span>
        </div>
      </section>

      <section class="container home-category-section">
        <div class="home-section-heading">
          <div>
            <span class="home-section-kicker">BROWSE BY CATEGORY</span>
            <h2>按分类，快速找到所需</h2>
            <p>清晰的资源分类，让每一次查找都更高效。</p>
          </div>
          <NuxtLink to="/library" class="home-section-link">全部资源分类 <span>↗</span></NuxtLink>
        </div>

        <div v-if="categories?.length" class="home-category-grid">
          <NuxtLink
            v-for="(category, index) in categories.slice(0, 8)"
            :key="category.id"
            :to="{ path: '/library', query: { category: category.slug } }"
            class="home-category-card"
          >
            <span class="home-category-icon" :class="`tone-${index % 4}`">{{ categoryIcon(index) }}</span>
            <span class="home-category-copy"><b>{{ category.name }}</b><small>{{ category.description || '发现更多优质内容' }}</small></span>
            <span class="home-category-arrow">↗</span>
          </NuxtLink>
        </div>
        <div v-else-if="!categoriesPending" class="home-category-empty">
          <span>分类正在整理中</span>
          <NuxtLink to="/library">先去资源库逛逛 ↗</NuxtLink>
        </div>
        <div v-else class="home-category-loading" aria-label="正在加载分类"><i></i><i></i><i></i><i></i></div>
      </section>

      <section class="home-featured-section">
        <div class="container">
          <div class="home-section-heading home-featured-heading">
            <div>
              <span class="home-section-kicker">HANDPICKED RESOURCES</span>
              <h2>值得收藏的精选资源</h2>
              <p>从实用工具到学习资料，发现能真正帮到你的内容。</p>
            </div>
            <NuxtLink to="/library" class="home-section-link">探索全部资源 <span>↗</span></NuxtLink>
          </div>

          <div v-if="resourceItems.length" class="resource-grid home-resource-grid">
            <ResourceCard v-for="resource in resourceItems" :key="resource.id" :resource="resource" />
          </div>
          <div v-else-if="resourcesPending" class="home-resource-loading">
            <div v-for="n in 3" :key="n" class="home-resource-skeleton"><i></i><span></span><span></span></div>
          </div>
          <div v-else class="home-resource-empty">
            <span class="home-empty-symbol">✦</span>
            <h3>{{ resourcesError ? '资源暂时无法加载' : '第一批精选资源，正在路上' }}</h3>
            <p>{{ resourcesError ? '请稍后刷新页面，或前往资源库重试。' : '资源库正在持续整理中，欢迎先浏览分类，发现更多内容。' }}</p>
            <NuxtLink to="/library" class="home-empty-button">浏览资源库 <span>↗</span></NuxtLink>
          </div>
        </div>
      </section>

      <section class="container home-value-section">
        <div class="home-value-panel">
          <div class="home-value-intro">
            <span class="home-section-kicker">A BETTER WAY TO DISCOVER</span>
            <h2>把寻找资源这件事，<br><span>变得简单一点。</span></h2>
            <p>从发现到收藏，从浏览到获取，让好资源自然融入你的工作与学习。</p>
            <NuxtLink to="/library" class="home-value-cta">现在开始探索 <span>↗</span></NuxtLink>
          </div>
          <div class="home-value-list">
            <div class="home-value-item"><span class="home-value-number">01</span><span class="home-value-icon">⌕</span><div><b>快速发现</b><small>关键词搜索与分类浏览，快速定位需要的内容。</small></div></div>
            <div class="home-value-item"><span class="home-value-number">02</span><span class="home-value-icon">♡</span><div><b>随时收藏</b><small>登录后收藏优质资源，建立自己的资源清单。</small></div></div>
            <div class="home-value-item"><span class="home-value-number">03</span><span class="home-value-icon">↗</span><div><b>便捷获取</b><small>在资源详情页集中查看分享平台与获取说明。</small></div></div>
          </div>
          <div class="home-value-decoration" aria-hidden="true">R</div>
        </div>
      </section>
    </main>

    <SiteFooter />
  </div>
</template>
