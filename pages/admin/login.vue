<script setup lang="ts">
const email=ref(''),password=ref(''),error=ref('')
async function login(){error.value='';try{await $fetch('/api/auth/login',{method:'POST',body:{email:email.value,password:password.value}});const me:any=await $fetch('/api/auth/me');if(me.user?.role!=='admin'){await $fetch('/api/auth/logout',{method:'POST'});throw new Error('当前账号不是管理员')}await navigateTo('/admin')}catch(e:any){error.value=e.data?.statusMessage||e.message||'登录失败'}}
</script>
<template><div class="container page" style="max-width:460px"><NuxtLink to="/" class="brand">资源集 · 管理后台</NuxtLink><div class="panel" style="margin-top:28px"><h2>管理员登录</h2><form class="stack" @submit.prevent="login"><input class="field" v-model="email" type="email" placeholder="管理员邮箱" required><input class="field" v-model="password" type="password" placeholder="密码" required><p class="error">{{error}}</p><button class="btn">进入后台</button></form></div></div></template>
