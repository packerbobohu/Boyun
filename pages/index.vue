<script setup lang="ts">
const keyword = ref('')
const { data: categories } = await useFetch<any[]>('/api/categories')
const { data: resources } = await useFetch<any>('/api/resources', { query: { size: 6 } })
function search() { navigateTo({ path: '/library', query: keyword.value.trim() ? { q: keyword.value.trim() } : {} }) }
</script>
<template>
  <div>
    <SiteHeader active="home" />
    <main>
      <section class="hero">
        <div class="container hero-content">
          <span class="eyebrow"><span class="eyebrow-dot"></span> RESOURCE HUB · 精选数字资源</span>
          <h1>发现优质资源，<br><em>让灵感与效率</em>触手可及。</h1>
          <p class="hero-description">汇集实用软件、学习资料、设计素材与精选网盘分享。用更简单的方式，找到真正值得收藏的好资源。</p>
          <div class="search-box"><span class="search-icon">⌕</span><input v-model="keyword" placeholder="搜索软件、教程、工具或关键词…" @keyup.enter="search"><button class="btn" @click="search">搜索资源 <span>→</span></button></div>
          <div v-if="categories?.length" class="hero-categories"><span>热门分类</span><NuxtLink v-for="c in categories.slice(0,6)" :key="c.id" :to="`/library?category=${c.slug}`">{{ c.name }}</NuxtLink></div>
        </div>
      </section>
      <section class="container section">
        <div class="section-head"><div><span class="section-kicker">HANDPICKED FOR YOU</span><h2>精选资源</h2><p>从海量内容中，发现值得保存的实用好物。</p></div><NuxtLink to="/library" class="text-link">浏览全部资源　→</NuxtLink></div>
        <div v-if="resources?.items?.length" class="resource-grid"><ResourceCard v-for="r in resources.items" :key="r.id" :resource="r" /></div>
        <div v-else class="empty-state"><span class="empty-icon">✦</span><strong>精彩资源即将上线</strong><p>资源库暂时还没有已发布内容，管理员可以登录后台添加资源。</p><NuxtLink to="/admin/login" class="text-link" style="display:inline-block;margin-top:13px">进入管理后台 →</NuxtLink></div>
      </section>
      <section class="container"><div class="feature-strip"><div class="feature-item"><span class="feature-icon">⌕</span><div><strong>快速发现</strong><small>关键词与分类双重检索</small></div></div><div class="feature-item"><span class="feature-icon">♧</span><div><strong>轻松收藏</strong><small>登录后保存喜欢的资源</small></div></div><div class="feature-item"><span class="feature-icon">↗</span><div><strong>便捷获取</strong><small>集中查看网盘分享信息</small></div></div></div></section>
    </main>
    <SiteFooter />
  </div>
</template>
