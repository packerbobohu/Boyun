<script setup lang="ts">
const email = ref(''), password = ref(''), error = ref(''), loading = ref(false)
async function login() {
  error.value = ''; loading.value = true
  try { await $fetch('/api/auth/login', { method: 'POST', body: { email: email.value, password: password.value } }); const me: any = await $fetch('/api/auth/me'); if (me.user?.role !== 'admin') { await $fetch('/api/auth/logout', { method: 'POST' }); throw new Error('当前账号不是管理员') }; // 整页跳转，确保登录响应中的 HttpOnly Session Cookie 生效
    window.location.assign('/admin') }
  catch (e: any) { error.value = e.data?.statusMessage || e.message || '登录失败' }
  finally { loading.value = false }
}
</script>
<template>
  <div class="auth-wrap"><aside class="auth-aside"><NuxtLink to="/" class="brand-lockup"><span class="brand-mark"><span></span><span></span><span></span></span><span class="brand-copy"><strong style="color:white">资源集</strong><small style="color:#a8c7be">ADMIN CONSOLE</small></span></NuxtLink><div class="auth-aside-content"><span class="eyebrow" style="color:#c5e8dc;border-color:#ffffff30;background:#ffffff10">CONTROL CENTER</span><h1>让每一份好资源，<br>都井然有序。</h1><p>在这里管理资源内容、分类、用户与站点设置，持续完善资源分享体验。</p></div><div class="auth-aside-foot">仅授权管理员可以访问此区域。</div></aside>
    <main class="auth-main"><div class="auth-card"><NuxtLink to="/" class="auth-back">← 返回网站首页</NuxtLink><h2>管理员登录</h2><p class="auth-subtitle">请输入管理员账号信息以进入控制台。</p><form class="auth-form" @submit.prevent="login"><label class="form-label">管理员邮箱</label><input v-model="email" class="field" type="email" placeholder="管理员邮箱" autocomplete="username" required><label class="form-label">登录密码</label><input v-model="password" class="field" type="password" placeholder="请输入密码" autocomplete="current-password" required><p v-if="error" class="error">{{ error }}</p><button class="btn" :disabled="loading">{{ loading ? '正在验证…' : '进入管理后台 →' }}</button></form><p class="auth-hint">管理入口仅供授权人员使用。请勿在公共设备上保存登录状态。</p></div></main>
  </div>
</template>
