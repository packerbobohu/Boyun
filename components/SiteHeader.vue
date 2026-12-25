<script setup lang="ts">
const props = withDefaults(defineProps<{ active?: string }>(), { active: '' })
const auth = ref<any>({ user: null })
const menuOpen = ref(false)
const userMenuRoot = ref<HTMLElement | null>(null)
const loggingOut = ref(false)
const logoutError = ref('')
const isAdmin = computed(() => auth.value?.user?.role === 'admin')

async function refreshAuth() {
  try {
    const result: any = await $fetch('/api/auth/me', { credentials: 'same-origin' })
    auth.value = result ?? { user: null }
  } catch {
    auth.value = { user: null }
  }
}

function toggleUserMenu() {
  menuOpen.value = !menuOpen.value
  logoutError.value = ''
}

function closeUserMenu() {
  menuOpen.value = false
}

function onDocumentPointerDown(event: PointerEvent) {
  if (!userMenuRoot.value?.contains(event.target as Node)) closeUserMenu()
}

function onDocumentKeyDown(event: KeyboardEvent) {
  if (event.key === 'Escape') closeUserMenu()
}

async function logout() {
  if (loggingOut.value) return
  loggingOut.value = true
  logoutError.value = ''
  try {
    await $fetch('/api/auth/logout', {
      method: 'POST',
      credentials: 'same-origin'
    })
    // The server deletes the session row and expires the HttpOnly cookie.
    auth.value = { user: null }
    closeUserMenu()
    await navigateTo('/')
  } catch (error: any) {
    logoutError.value = error?.data?.statusMessage || '退出登录失败，请重试。'
  } finally {
    loggingOut.value = false
  }
}

onMounted(() => {
  void refreshAuth()
  document.addEventListener('pointerdown', onDocumentPointerDown)
  document.addEventListener('keydown', onDocumentKeyDown)
})

onBeforeUnmount(() => {
  document.removeEventListener('pointerdown', onDocumentPointerDown)
  document.removeEventListener('keydown', onDocumentKeyDown)
})
</script>

<template>
  <header class="site-header site-header-fixed-nav">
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
        <div v-if="auth?.user" ref="userMenuRoot" class="user-menu-root">
          <button
            type="button"
            class="user-chip user-menu-trigger"
            :aria-expanded="menuOpen"
            aria-haspopup="menu"
            aria-label="打开用户菜单"
            @click.stop="toggleUserMenu"
          >
            <span class="avatar-dot">{{ String(auth.user.username || 'U').slice(0, 1).toUpperCase() }}</span>
            <span class="user-chip-name">{{ auth.user.username }}</span>
            <span class="user-menu-chevron" aria-hidden="true">⌄</span>
          </button>
          <div v-if="menuOpen" class="user-dropdown" role="menu">
            <div class="user-dropdown-heading">
              <strong>{{ auth.user.username }}</strong>
              <small>{{ auth.user.email }}</small>
              <span class="user-account-role">{{ isAdmin ? '管理员账户' : '普通用户账户' }}</span>
            </div>
            <NuxtLink to="/favorites" role="menuitem" @click="closeUserMenu">♡ 我的收藏</NuxtLink>
            <NuxtLink
              v-if="isAdmin"
              to="/admin"
              role="menuitem"
              @click="closeUserMenu"
            >▦ 进入后台管理</NuxtLink>
            <button type="button" role="menuitem" :disabled="loggingOut" @click="logout">
              {{ loggingOut ? '正在退出…' : '↪ 退出登录' }}
            </button>
            <p v-if="logoutError" class="user-dropdown-error" role="alert">{{ logoutError }}</p>
          </div>
        </div>
        <NuxtLink v-else to="/login" class="btn btn-small btn-outline">登录 / 注册</NuxtLink>
      </div>
    </div>
  </header>
</template>

<style scoped>
.site-header-fixed-nav { position: sticky; top: 0; z-index: 1000; isolation: isolate; pointer-events: auto; }
.site-header-fixed-nav a,
.site-header-fixed-nav button { pointer-events: auto; cursor: pointer; }
.site-header-fixed-nav .header-inner { position: relative; z-index: 1; }
.user-menu-root { position: relative; }
.user-menu-trigger { border: 0; padding: 0; background: transparent; }
.user-menu-chevron { color: #829397; font-size: 15px; line-height: 1; }
.user-dropdown { position: absolute; top: calc(100% + 12px); right: 0; z-index: 1100; width: 218px; padding: 8px; border: 1px solid #e4eeea; border-radius: 13px; background: #fff; box-shadow: 0 16px 42px rgba(24, 54, 53, .16); }
.user-dropdown-heading { display: grid; gap: 4px; padding: 10px 11px 12px; border-bottom: 1px solid #edf2ef; }
.user-dropdown-heading strong { color: #263e42; font-size: 13px; }
.user-dropdown-heading small { overflow: hidden; color: #8a9999; font-size: 11px; text-overflow: ellipsis; white-space: nowrap; }
.user-account-role { width: fit-content; margin-top: 2px; padding: 3px 7px; border-radius: 5px; color: #6f8580; background: #f0f5f2; font-size: 10px; }
.user-dropdown > a,
.user-dropdown > button { display: flex; width: 100%; min-height: 39px; align-items: center; padding: 0 11px; border: 0; border-radius: 8px; color: #52676b; background: transparent; font-size: 12px; text-align: left; text-decoration: none; }
.user-dropdown > a { margin-top: 6px; }
.user-dropdown > a:hover,
.user-dropdown > button:hover:not(:disabled) { color: #167b70; background: #f0f8f5; }
.user-dropdown > button:disabled { cursor: wait; opacity: .65; }
.user-dropdown-error { margin: 6px 8px 4px; color: #bd4d47; font-size: 11px; line-height: 1.5; }
@media (max-width: 680px) {
  .site-header-fixed-nav { height: auto; min-height: 66px; }
  .site-header-fixed-nav .header-inner { min-height: 66px; flex-wrap: wrap; gap: 8px 12px; padding-block: 9px; }
  .site-header-fixed-nav .main-nav { order: 3; width: 100%; height: 38px; justify-content: center; gap: clamp(18px, 7vw, 34px); }
  .site-header-fixed-nav .main-nav a:first-child { display: inline-flex; }
  .site-header-fixed-nav .header-actions { margin-left: auto; }
  .user-chip-name { display: none; }
  .user-dropdown { right: -6px; }
}
@media (max-width: 390px) {
  .site-header-fixed-nav .main-nav { gap: 20px; font-size: 12px; }
}
</style>
