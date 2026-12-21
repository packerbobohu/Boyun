<script setup lang="ts">
const route=useRoute()
const {data:r,error}=await useFetch<any>(()=>`/api/resources/${route.params.slug}`)
const {data:me}=await useFetch<any>('/api/auth/me')
const message=ref('')
async function favorite(){if(!me.value?.user){navigateTo('/login');return}try{await $fetch('/api/favorites',{method:'POST',body:{resourceId:r.value.id}});message.value='已加入收藏'}catch(e:any){message.value=e.data?.statusMessage||'操作失败'}}
</script>
<template>
  <div><header class="topbar"><div class="container nav"><NuxtLink to="/" class="brand">资源集.</NuxtLink><nav class="navlinks"><NuxtLink to="/library">资源库</NuxtLink><NuxtLink to="/favorites">我的收藏</NuxtLink><NuxtLink to="/login">登录</NuxtLink></nav></div></header>
  <main class="container page"><div v-if="error" class="panel">资源不存在或已下架。</div><article v-else-if="r" class="panel"><span class="pill">{{r.category_name||'资源'}}</span><h1>{{r.title}}</h1><p class="muted">{{r.summary}}</p><img v-if="r.cover_url" :src="r.cover_url" style="width:100%;max-height:360px;object-fit:cover;border-radius:12px"><div style="white-space:pre-wrap;line-height:1.9;margin:24px 0">{{r.description}}</div><div class="spread"><h3>获取资源</h3><button class="btn secondary" @click="favorite">☆ 收藏资源</button></div><p class="muted" v-if="message">{{message}}</p><div v-for="link in r.links" :key="link.id" class="panel" style="margin-top:12px;background:#f9fbfc"><div class="spread"><div><strong>{{link.platform}}</strong><p class="muted">{{link.note}}</p><small v-if="link.access_code">提取码：{{link.access_code}}</small></div><a class="btn" :href="link.url" target="_blank" rel="noopener noreferrer">打开分享链接</a></div></div><div v-if="!r.links?.length" class="notice">该资源暂未配置分享链接。</div></article></main></div>
</template>
