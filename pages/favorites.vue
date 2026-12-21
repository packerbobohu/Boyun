<script setup lang="ts">
const {data:me}=await useFetch<any>('/api/auth/me')
const {data:items,refresh}=await useFetch<any[]>('/api/favorites')
async function remove(id:string){await $fetch(`/api/favorites/${id}`,{method:'DELETE'});await refresh()}
</script>
<template><div><header class="topbar"><div class="container nav"><NuxtLink to="/" class="brand">资源集.</NuxtLink><NuxtLink to="/library">资源库</NuxtLink></div></header><main class="container page"><h2>我的收藏</h2><div v-if="!me?.user" class="panel">请先 <NuxtLink to="/login" style="color:#176b55">登录</NuxtLink> 后查看收藏。</div><div v-else class="stack"><div v-for="r in items||[]" :key="r.id" class="panel spread"><div><NuxtLink :to="`/resource/${r.slug}`"><strong>{{r.title}}</strong></NuxtLink><p class="muted">{{r.summary}}</p></div><button class="btn danger" @click="remove(r.id)">取消收藏</button></div><p v-if="!items?.length" class="muted">还没有收藏资源。</p></div></main></div></template>
