<script setup lang="ts">
const route=useRoute(), router=useRouter()
const q=ref(String(route.query.q||'')), category=ref(String(route.query.category||''))
const {data:categories}=await useFetch<any[]>('/api/categories')
const {data:result,refresh}=await useFetch<any>('/api/resources',{query:computed(()=>({q:q.value,category:category.value,size:30}))})
watch([q,category],()=>router.replace({query:{...(q.value?{q:q.value}:{}),...(category.value?{category:category.value}:{})}}))
</script>
<template>
  <div><header class="topbar"><div class="container nav"><NuxtLink to="/" class="brand">资源集.</NuxtLink><nav class="navlinks"><NuxtLink to="/library">资源库</NuxtLink><NuxtLink to="/favorites">我的收藏</NuxtLink><NuxtLink to="/login">登录</NuxtLink></nav></div></header>
  <main class="container page"><div class="section-head"><div><h2>资源库</h2><p class="muted">搜索并发现适合你的资源</p></div><span class="muted">共 {{result?.total||0}} 项</span></div><div class="row" style="margin-bottom:20px"><input class="field" style="max-width:420px" v-model="q" placeholder="输入关键词搜索"><select class="field" style="max-width:220px" v-model="category"><option value="">全部分类</option><option v-for="c in categories" :key="c.id" :value="c.slug">{{c.name}}</option></select></div><div class="grid"><NuxtLink v-for="r in result?.items||[]" :key="r.id" :to="`/resource/${r.slug}`" class="resource-card"><img class="cover" :src="r.cover_url||'https://images.unsplash.com/photo-1497366754035-f200968a6e72?w=800'"><div class="card-body"><span class="pill">{{r.category_name||'未分类'}}</span><h3>{{r.title}}</h3><p class="muted">{{r.summary}}</p><small class="muted">浏览 {{r.view_count}}</small></div></NuxtLink></div><div v-if="!result?.items?.length" class="panel muted">没有找到匹配资源。</div></main></div>
</template>
