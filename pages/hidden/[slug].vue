<script setup lang="ts">
const route = useRoute()
const slug = computed(() => String(route.params.slug || ''))
const page = ref<{ title: string; slug: string } | null>(null)
const content = ref('')
const resources = ref<any[]>([])
const password = ref('')
const pending = ref(true)
const unlocking = ref(false)
const unlocked = ref(false)
const error = ref('')

function resourceDetailPath(resource: any) {
  const resourceId = resource?.id
  if (resourceId === undefined || resourceId === null || String(resourceId).trim() === '') return ''
  return `/hidden/${encodeURIComponent(slug.value)}/resource/${encodeURIComponent(String(resourceId))}`
}

async function loadPage() {
  pending.value = true
  error.value = ''
  try {
    page.value = await $fetch(`/api/hidden-pages/${encodeURIComponent(slug.value)}`)
    try {
      const result: any = await $fetch(`/api/hidden-pages/${encodeURIComponent(slug.value)}/content`)
      content.value = result.content || ''
      resources.value = Array.isArray(result.resources) ? result.resources : []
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
    resources.value = Array.isArray(result.resources) ? result.resources : []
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
        <div v-if="content" class="hidden-content-text">{{ content }}</div>
        <section v-if="resources.length" class="hidden-resources-section">
          <div class="hidden-resources-heading"><div><span class="hidden-eyebrow">PRIVATE COLLECTION</span><h2>专属资源</h2><p>以下资源仅在通过本页面密码验证后显示。</p></div><span class="hidden-resource-count">{{ resources.length }} 条资源</span></div>
          <div class="hidden-resources-grid">
            <article v-for="resource in resources" :key="resource.id" class="resource-card resource-text-card hidden-resource-card">
              <div v-if="resource.cover_url" class="hidden-resource-cover"><img :src="resource.cover_url" :alt="resource.title" loading="lazy"></div>
              <div class="resource-card-body">
                <div class="resource-card-meta"><span class="category-label">{{ resource.category_name || '专属资源' }}</span><div class="resource-meta-right"><time>{{ String(resource.created_at || '').slice(0,10) }}</time><span v-if="resource.is_featured" class="resource-featured-label">精选</span></div></div>
                <h3 class="resource-text-title">{{ resource.title }}</h3>
                <p class="resource-text-summary">{{ resource.summary || '查看下方资源介绍与分享链接。' }}</p>
                <div class="hidden-resource-actions">
                  <NuxtLink v-if="resourceDetailPath(resource)" :to="resourceDetailPath(resource)" class="hidden-resource-detail-button">资源详情</NuxtLink>
                  <span v-else class="hidden-resource-id-warning">资源标识缺失，暂无法查看详情</span>
                </div>
              </div>
            </article>
          </div>
        </section>
        <div v-else-if="!content" class="hidden-resource-empty-state">当前页面暂未添加介绍内容或资源。</div>
        <NuxtLink to="/" class="hidden-back-link">返回资源集首页</NuxtLink>
      </article>
    </main>
    <SiteFooter />
  </div>
</template>

<style scoped>
.hidden-page-shell{min-height:100vh;display:flex;flex-direction:column;background:#f5f8f6}.hidden-page-main{width:min(100% - 32px,1160px);margin:0 auto;flex:1;display:grid;place-items:center;padding:58px 0}.hidden-page-card{width:100%;max-width:620px;padding:clamp(25px,5vw,48px);border:1px solid #e1ebe6;border-radius:22px;background:#fff;box-shadow:0 18px 60px #153d2c0d}.hidden-lock-icon{display:grid;place-items:center;width:48px;height:48px;margin-bottom:22px;border-radius:15px;color:#fff;background:linear-gradient(135deg,#168b76,#13574f);font-size:27px}.hidden-eyebrow{color:#18816f;font-size:10px;font-weight:800;letter-spacing:2px}.hidden-page-card h1{margin:10px 0 12px;color:#1d3937;font-size:clamp(25px,4vw,34px);font-weight:850}.hidden-description,.hidden-page-card>p{color:#82928e;font-size:13px;line-height:1.8}.hidden-password-form{display:grid;gap:10px;margin:26px 0 18px}.hidden-password-form label{color:#506963;font-size:12px;font-weight:700}.hidden-password-form .btn{width:100%;margin-top:5px}.hidden-error{margin:0;color:#bd4b4b;font-size:12px}.hidden-back-link{display:inline-block;margin-top:14px;color:#16816f;font-size:12px;text-decoration:none}.hidden-page-content{max-width:1160px}.hidden-content-text{min-height:80px;margin:25px 0;padding:22px;border:1px solid #e7efeb;border-radius:14px;background:#f9fbfa;color:#405b55;font-size:14px;line-height:1.95;white-space:pre-wrap;overflow-wrap:anywhere}

.hidden-resources-section{margin:30px 0 12px}
.hidden-resources-heading{display:flex;align-items:flex-end;justify-content:space-between;gap:16px;margin-bottom:18px;padding-bottom:14px;border-bottom:1px solid #e5eee9}
.hidden-resources-heading h2{margin:7px 0 4px;color:#1d3937;font-size:23px;font-weight:850}
.hidden-resources-heading p{margin:0;color:#82928e;font-size:12px}
.hidden-resource-count{padding:7px 11px;border-radius:999px;background:#edf7f2;color:#16816f;font-size:11px;font-weight:750;white-space:nowrap}
.hidden-resources-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:18px}
.hidden-resource-card{max-width:none;overflow:hidden;padding:0}
.hidden-resource-cover{height:160px;overflow:hidden;background:#edf3ef}
.hidden-resource-cover img{width:100%;height:100%;object-fit:cover}
.hidden-resource-card .resource-card-body{padding:20px}
.hidden-resource-actions{display:flex;justify-content:flex-end;margin-top:16px}.hidden-resource-detail-button{display:inline-flex;align-items:center;justify-content:center;padding:9px 16px;border:1px solid #cfe5da;border-radius:9px;background:#eff8f3;color:#137663;font-size:12px;font-weight:750;text-decoration:none;transition:background .2s,border-color .2s}.hidden-resource-detail-button:hover{background:#e2f3e9;border-color:#a9d5c2}.hidden-resource-id-warning{color:#b7791f;font-size:11px}
.hidden-resource-links{display:grid;gap:9px;margin-top:16px}
.hidden-resource-link{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:11px 12px;border:1px solid #e4ede8;border-radius:11px;background:#fbfdfc}
.hidden-resource-link>div{display:grid;gap:3px;min-width:0}
.hidden-resource-link strong{color:#35564f;font-size:12px}
.hidden-resource-link span,.hidden-resource-link small{color:#82928e;font-size:10px;overflow-wrap:anywhere}
.hidden-resource-link a{flex:none;color:#16816f;font-size:11px;font-weight:750;text-decoration:none}
.hidden-resource-no-link,.hidden-resource-empty-state{padding:16px;border:1px dashed #dce8e2;border-radius:12px;color:#91a09a;font-size:12px;text-align:center}
@media(max-width:760px){.hidden-resources-grid{grid-template-columns:1fr}.hidden-resources-heading{align-items:flex-start;flex-direction:column}.hidden-resource-cover{height:145px}}
</style>
