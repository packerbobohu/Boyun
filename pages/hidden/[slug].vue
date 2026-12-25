<script setup lang="ts">
const route = useRoute()
const slug = computed(() => String(route.params.slug || ''))
const page = ref<{ title: string; slug: string } | null>(null)
const content = ref('')
const password = ref('')
const pending = ref(true)
const unlocking = ref(false)
const unlocked = ref(false)
const error = ref('')

async function loadPage() {
  pending.value = true
  error.value = ''
  try {
    page.value = await $fetch(`/api/hidden-pages/${encodeURIComponent(slug.value)}`)
    try {
      const result: any = await $fetch(`/api/hidden-pages/${encodeURIComponent(slug.value)}/content`)
      content.value = result.content || ''
      page.value.title = result.title || page.value.title
      unlocked.value = true
    } catch (e: any) {
      if (e?.statusCode !== 401 && e?.status !== 401) error.value = e.data?.statusMessage || '页面内容加载失败'
    }
  } catch (e: any) {
    error.value = e.data?.statusMessage || '页面不存在或尚未发布'
  } finally { pending.value = false }
}

async function unlock() {
  error.value = ''
  unlocking.value = true
  try {
    await $fetch(`/api/hidden-pages/${encodeURIComponent(slug.value)}/unlock`, { method: 'POST', body: { password: password.value } })
    const result: any = await $fetch(`/api/hidden-pages/${encodeURIComponent(slug.value)}/content`)
    content.value = result.content || ''
    page.value!.title = result.title || page.value!.title
    unlocked.value = true
    password.value = ''
  } catch (e: any) { error.value = e.data?.statusMessage || '验证失败，请检查访问密码' }
  finally { unlocking.value = false }
}

useHead(() => ({ title: page.value?.title ? `${page.value.title} · 资源集` : '密码访问 · 资源集', meta: [{ name: 'robots', content: 'noindex, nofollow' }] }))
watch(slug, loadPage)
onMounted(loadPage)
</script>

<template>
  <div class="hidden-page-shell">
    <SiteHeader />
    <main class="hidden-page-main">
      <section v-if="pending" class="hidden-page-card"><p>正在加载页面…</p></section>
      <section v-else-if="error && !page" class="hidden-page-card"><h1>页面暂不可用</h1><p>{{ error }}</p><NuxtLink to="/" class="hidden-back-link">返回资源集首页</NuxtLink></section>
      <section v-else-if="page && !unlocked" class="hidden-page-card">
        <div class="hidden-lock-icon">⌑</div>
        <span class="hidden-eyebrow">PRIVATE ACCESS</span>
        <h1>{{ page.title }}</h1>
        <p class="hidden-description">这是一个受密码保护的页面，请输入访问密码继续。</p>
        <form class="hidden-password-form" @submit.prevent="unlock">
          <label for="hidden-page-password">访问密码</label>
          <input id="hidden-page-password" v-model="password" class="field" type="password" autocomplete="current-password" placeholder="请输入独立访问密码" required maxlength="72">
          <p v-if="error" class="hidden-error">{{ error }}</p>
          <button class="btn" type="submit" :disabled="unlocking">{{ unlocking ? '正在验证…' : '验证并访问' }}</button>
        </form>
        <NuxtLink to="/" class="hidden-back-link">返回资源集首页</NuxtLink>
      </section>
      <article v-else-if="page && unlocked" class="hidden-page-card hidden-page-content">
        <span class="hidden-eyebrow">PRIVATE PAGE</span>
        <h1>{{ page.title }}</h1>
        <div class="hidden-content-text">{{ content }}</div>
        <NuxtLink to="/" class="hidden-back-link">返回资源集首页</NuxtLink>
      </article>
    </main>
    <SiteFooter />
  </div>
</template>

<style scoped>
.hidden-page-shell{min-height:100vh;display:flex;flex-direction:column;background:#f5f8f6}.hidden-page-main{width:min(100% - 32px,900px);margin:0 auto;flex:1;display:grid;place-items:center;padding:58px 0}.hidden-page-card{width:100%;max-width:620px;padding:clamp(25px,5vw,48px);border:1px solid #e1ebe6;border-radius:22px;background:#fff;box-shadow:0 18px 60px #153d2c0d}.hidden-lock-icon{display:grid;place-items:center;width:48px;height:48px;margin-bottom:22px;border-radius:15px;color:#fff;background:linear-gradient(135deg,#168b76,#13574f);font-size:27px}.hidden-eyebrow{color:#18816f;font-size:10px;font-weight:800;letter-spacing:2px}.hidden-page-card h1{margin:10px 0 12px;color:#1d3937;font-size:clamp(25px,4vw,34px);font-weight:850}.hidden-description,.hidden-page-card>p{color:#82928e;font-size:13px;line-height:1.8}.hidden-password-form{display:grid;gap:10px;margin:26px 0 18px}.hidden-password-form label{color:#506963;font-size:12px;font-weight:700}.hidden-password-form .btn{width:100%;margin-top:5px}.hidden-error{margin:0;color:#bd4b4b;font-size:12px}.hidden-back-link{display:inline-block;margin-top:14px;color:#16816f;font-size:12px;text-decoration:none}.hidden-content-text{min-height:180px;margin:25px 0;padding:22px;border:1px solid #e7efeb;border-radius:14px;background:#f9fbfa;color:#405b55;font-size:14px;line-height:1.95;white-space:pre-wrap;overflow-wrap:anywhere}
</style>
