<script setup lang="ts">
const keyword=ref('')
const {data:categories}=await useFetch<any[]>('/api/categories')
const {data:resources}=await useFetch<any>('/api/resources',{query:{size:6}})
function search(){navigateTo({path:'/library',query:keyword.value?{q:keyword.value}:{}})}
</script>
<template>
  <div>
    <header class="topbar"><div class="container nav"><NuxtLink to="/" class="brand">资源集<span style="color:#a3b6ae">.</span></NuxtLink><nav class="navlinks"><NuxtLink to="/library">资源库</NuxtLink><NuxtLink to="/favorites">我的收藏</NuxtLink><NuxtLink to="/login">登录 / 注册</NuxtLink></nav></div></header>
    <section class="hero"><div class="container"><span class="pill">RESOURCE DIRECTORY</span><h1>发现好资源，<br>让效率更进一步。</h1><p class="muted">聚合实用工具、设计素材、学习资料与数字资源，方便检索、收藏和分享。</p><div class="search"><input v-model="keyword" class="field" placeholder="搜索资源名称、关键词或用途…" @keyup.enter="search"><button class="btn" @click="search">搜索资源</button></div><p class="muted" style="font-size:13px;margin-top:12px">按分类探索：<NuxtLink v-for="c in categories" :key="c.id" :to="`/library?category=${c.slug}`" style="margin-right:12px;color:#26765e">{{c.name}}</NuxtLink></p></div></section>
    <section class="section container"><div class="section-head"><h2>精选资源</h2><NuxtLink to="/library" class="muted">查看全部 →</NuxtLink></div><div class="grid"><NuxtLink v-for="r in resources?.items||[]" :key="r.id" :to="`/resource/${r.slug}`" class="resource-card"><img class="cover" :src="r.cover_url||'https://images.unsplash.com/photo-1497366754035-f200968a6e72?w=800'" alt=""><div class="card-body"><span class="pill">{{r.category_name||'精选'}}</span><h3>{{r.title}}</h3><p class="muted">{{r.summary}}</p></div></NuxtLink></div><div v-if="!resources?.items?.length" class="panel muted">资源库暂时还没有已发布内容，请管理员登录后台添加资源。</div></section>
    <footer class="footer"><div class="container">© {{new Date().getFullYear()}} 资源集 · 请尊重资源版权及原作者权益。</div></footer>
  </div>
</template>
