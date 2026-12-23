<script setup lang="ts">
const { data: me } = await useFetch<any>('/api/auth/me')
const { data: items, refresh } = await useFetch<any[]>('/api/favorites')
async function remove(id: string) { await $fetch(`/api/favorites/${id}`, { method: 'DELETE' }); await refresh() }
</script>
<template>
  <div><SiteHeader active="favorites" /><main class="container page">
    <div class="page-heading"><div><span class="section-kicker">YOUR COLLECTION</span><h1>我的收藏</h1><p>把喜欢的资源收集起来，方便下次快速找到。</p></div></div>
    <div v-if="!me?.user" class="empty-state"><span class="empty-icon">♡</span><strong>登录后查看你的收藏</strong><p>登录账号即可保存和管理感兴趣的资源。</p><NuxtLink to="/login" class="btn" style="margin-top:16px">立即登录</NuxtLink></div>
    <div v-else-if="items?.length" class="stack"><div v-for="r in items" :key="r.id" class="favorite-row"><div><NuxtLink :to="`/resource/${r.slug}`" class="favorite-title">{{ r.title }}</NuxtLink><p>{{ r.summary }}</p></div><div class="row"><NuxtLink :to="`/resource/${r.slug}`" class="text-link">查看资源 →</NuxtLink><button class="btn btn-danger btn-small" @click="remove(r.id)">取消收藏</button></div></div></div>
    <div v-else class="empty-state"><span class="empty-icon">♡</span><strong>收藏夹还是空的</strong><p>去资源库逛逛，遇到喜欢的内容就收藏起来。</p><NuxtLink to="/library" class="btn" style="margin-top:16px">浏览资源</NuxtLink></div>
  </main><SiteFooter /></div>
</template>
