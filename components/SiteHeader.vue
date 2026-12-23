<script setup lang="ts">
const props = withDefaults(defineProps<{ active?: string }>(), { active: '' })
const { data: auth } = await useFetch<any>('/api/auth/me')
</script>
<template>
  <header class="site-header">
    <div class="container header-inner">
      <NuxtLink to="/" class="brand-lockup" aria-label="资源集首页">
        <span class="brand-mark"><span></span><span></span><span></span></span>
        <span class="brand-copy"><strong>资源集</strong><small>RESOURCE HUB</small></span>
      </NuxtLink>
      <nav class="main-nav" aria-label="主导航">
        <NuxtLink to="/" :class="{ active: props.active === 'home' }">首页</NuxtLink>
        <NuxtLink to="/library" :class="{ active: props.active === 'library' }">资源库</NuxtLink>
        <NuxtLink to="/favorites" :class="{ active: props.active === 'favorites' }">我的收藏</NuxtLink>
      </nav>
      <div class="header-actions">
        <NuxtLink v-if="auth?.user" to="/favorites" class="user-chip"><span class="avatar-dot">{{ String(auth.user.username || 'U').slice(0,1).toUpperCase() }}</span><span>{{ auth.user.username }}</span></NuxtLink>
        <NuxtLink v-else to="/login" class="btn btn-small btn-outline">登录 / 注册</NuxtLink>
        <NuxtLink to="/admin/login" class="admin-entry" title="管理后台">管理入口 <span>↗</span></NuxtLink>
      </div>
    </div>
  </header>
</template>
