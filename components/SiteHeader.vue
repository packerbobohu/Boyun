<script setup lang="ts">
const props = withDefaults(defineProps<{ active?: string }>(), { active: '' })
const auth = ref<any>({ user: null })
onMounted(async () => {
  try {
    const result: any = await $fetch('/api/auth/me', { credentials: 'same-origin' })
    auth.value = result ?? { user: null }
  } catch {
    auth.value = { user: null }
  }
})
</script>

<template>
  <header class="site-header site-header-fixed-nav">
    <div class="container header-inner">
      <a href="/" class="brand-lockup" aria-label="资源集首页">
        <span class="brand-mark"><span></span><span></span><span></span></span>
        <span class="brand-copy"><strong>资源集</strong><small>RESOURCE HUB</small></span>
      </a>
      <nav class="main-nav" aria-label="主导航">
        <a href="/" :class="{ active: props.active === 'home' }">首页</a>
        <a href="/library" :class="{ active: props.active === 'library' }">资源库</a>
        <a href="/favorites" :class="{ active: props.active === 'favorites' }">我的收藏</a>
      </nav>
      <div class="header-actions">
        <a v-if="auth?.user" href="/favorites" class="user-chip">
          <span class="avatar-dot">{{ String(auth.user.username || 'U').slice(0, 1).toUpperCase() }}</span>
          <span>{{ auth.user.username }}</span>
        </a>
        <a v-else href="/login" class="btn btn-small btn-outline">登录 / 注册</a>
        <a href="/admin/login" class="admin-entry" title="管理后台">进入后台 <span>↗</span></a>
      </div>
    </div>
  </header>
</template>

<style scoped>
.site-header-fixed-nav { position: sticky; top: 0; z-index: 1000; isolation: isolate; pointer-events: auto; }
.site-header-fixed-nav a { pointer-events: auto; cursor: pointer; }
.site-header-fixed-nav .header-inner { position: relative; z-index: 1; }
@media (max-width: 680px) {
  .site-header-fixed-nav { height: auto; min-height: 66px; }
  .site-header-fixed-nav .header-inner { min-height: 66px; flex-wrap: wrap; gap: 8px 12px; padding-block: 9px; }
  .site-header-fixed-nav .main-nav { order: 3; width: 100%; height: 38px; justify-content: center; gap: clamp(18px, 7vw, 34px); }
  .site-header-fixed-nav .main-nav a:first-child { display: inline-flex; }
  .site-header-fixed-nav .header-actions { margin-left: auto; }
  .site-header-fixed-nav .admin-entry { display: inline-flex; }
}
@media (max-width: 390px) {
  .site-header-fixed-nav .admin-entry { font-size: 11px; }
  .site-header-fixed-nav .main-nav { gap: 20px; font-size: 12px; }
}
</style>
