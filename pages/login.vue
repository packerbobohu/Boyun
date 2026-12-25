<script setup lang="ts">
const mode = ref<'login'|'register'>('login')
const email = ref(''), username = ref(''), password = ref(''), error = ref(''), loading = ref(false)
async function submit() {
  error.value = ''; loading.value = true
  try { await $fetch(`/api/auth/${mode.value}`, { method: 'POST', body: { email: email.value, username: username.value, password: password.value } }); await navigateTo('/') }
  catch (e: any) { error.value = e.data?.statusMessage || '提交失败，请检查信息后重试' }
  finally { loading.value = false }
}
</script>
<template>
  <div class="auth-wrap">
    <aside class="auth-aside"><NuxtLink to="/" class="brand-lockup"><span class="brand-mark"><span></span><span></span><span></span></span><span class="brand-copy"><strong style="color:white">资源集</strong><small style="color:#a8c7be">RESOURCE HUB</small></span></NuxtLink><div class="auth-aside-content"><span class="eyebrow" style="color:#c5e8dc;border-color:#ffffff30;background:#ffffff10">YOUR RESOURCE SPACE</span><h1>好资源，<br>值得被发现与珍藏。</h1><p>登录资源集，收藏实用工具、学习资料与精选内容，让每一次发现都有迹可循。</p></div><div class="auth-aside-foot">© {{ new Date().getFullYear() }} 资源集 · RESOURCE HUB</div></aside>
    <main class="auth-main"><div class="auth-card"><NuxtLink to="/" class="auth-back">← 返回首页</NuxtLink><h2>{{ mode === 'login' ? '欢迎回来' : '创建你的账号' }}</h2><p class="auth-subtitle">{{ mode === 'login' ? '登录后继续探索和收藏优质资源。' : '注册账号，开启你的资源收藏空间。' }}</p>
      <div class="auth-tabs"><button :class="{active:mode==='login'}" @click="mode='login';error=''">账号登录</button><button :class="{active:mode==='register'}" @click="mode='register';error=''">创建账号</button></div>
      <form class="auth-form" @submit.prevent="submit">
        <label v-if="mode==='register'" class="form-label">用户名</label><input v-if="mode==='register'" v-model="username" class="field" placeholder="请输入用户名" required>
        <label class="form-label">邮箱地址</label><input v-model="email" class="field" type="email" placeholder="name@example.com" autocomplete="email" required>
        <label class="form-label">登录密码</label><input v-model="password" class="field" type="password" placeholder="至少 10 位密码" :minlength="10" :autocomplete="mode === 'register' ? 'new-password' : 'current-password'" required>
        <p v-if="error" class="error">{{ error }}</p><button class="btn" type="submit" :disabled="loading">{{ loading ? '请稍候…' : (mode==='login' ? '登录资源集 →' : '注册并登录 →') }}</button>
      </form><p class="auth-hint">请使用安全且独立的密码。账号信息仅用于本站登录与收藏功能。</p>
    </div></main>
  </div>
</template>
