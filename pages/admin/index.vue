<script setup lang="ts">
type AdminSection = 'resources' | 'categories' | 'users' | 'settings' | 'logs'
const route = useRoute(), router = useRouter()
const validSections: AdminSection[] = ['resources', 'categories', 'users', 'settings', 'logs']
const requestedSection = typeof route.query.section === 'string' ? route.query.section : ''
const section = ref<AdminSection>(validSections.includes(requestedSection as AdminSection) ? requestedSection as AdminSection : 'resources')
const me = ref<any>(null), stats = ref<any>(null), pending = ref(true)
const resources = ref<any[]>([]), categories = ref<any[]>([]), users = ref<any[]>([]), settings = ref<any[]>([]), logs = ref<any[]>([])
const editing = ref<any>(null), formOpen = ref(false), notice = ref(''), error = ref('')
const sectionLoadId = ref(0)
const blank = () => ({ title:'', slug:'', summary:'', description:'', cover_url:'', category_id:'', status:'draft', is_featured:false, links:[] })
const form = ref<any>(blank())
const newCategory = ref({ name:'', slug:'', description:'' })

async function verifyAdmin() {
  try {
    const result:any = await $fetch('/api/auth/me', { credentials:'same-origin' })
    if (!result?.user || result.user.role !== 'admin') { await navigateTo('/admin/login', { replace:true }); return false }
    me.value = result
    return true
  } catch { await navigateTo('/admin/login', { replace:true }); return false }
}
async function loadStats() {
  try { stats.value = await $fetch('/api/admin/dashboard', { credentials:'same-origin' }) }
  catch (e:any) { error.value = e.data?.statusMessage || e.message || '统计数据加载失败' }
}
async function loadSection(target:AdminSection=section.value) {
  const requestId = ++sectionLoadId.value
  error.value = ''
  try {
    if (target === 'resources') {
      const [r, c] = await Promise.all([
        $fetch<any[]>('/api/admin/resources', { credentials: 'same-origin' }),
        $fetch<any[]>('/api/admin/categories', { credentials: 'same-origin' })
      ])
      if (requestId !== sectionLoadId.value) return
      resources.value = r
      categories.value = c
    } else if (target === 'categories') {
      const result = await $fetch<any[]>('/api/admin/categories', { credentials: 'same-origin' })
      if (requestId === sectionLoadId.value) categories.value = result
    } else if (target === 'users') {
      const result = await $fetch<any[]>('/api/admin/users', { credentials: 'same-origin' })
      if (requestId === sectionLoadId.value) users.value = result
    } else if (target === 'settings') {
      const result = await $fetch<any[]>('/api/admin/settings', { credentials: 'same-origin' })
      if (requestId === sectionLoadId.value) settings.value = result
    } else if (target === 'logs') {
      const result = await $fetch<any[]>('/api/admin/logs', { credentials: 'same-origin' })
      if (requestId === sectionLoadId.value) logs.value = result
    }
  } catch (e:any) {
    if (requestId === sectionLoadId.value) error.value = e.data?.statusMessage || e.message || '后台数据加载失败，请检查登录状态和接口'
  }
}
// Keep panel state and URL synchronized without a full page navigation.
function normalizeSection(value: unknown): AdminSection {
  const candidate = typeof value === 'string' ? value : ''
  return validSections.includes(candidate as AdminSection) ? candidate as AdminSection : 'resources'
}
async function selectSection(target: AdminSection) {
  if (section.value === target && route.query.section === target) return
  section.value = target
  await router.replace({ path: '/admin', query: { section: target } })
  if (me.value?.user?.role === 'admin') await loadSection(target)
}
watch(() => route.query.section, async (value) => {
  const next = normalizeSection(value)
  if (section.value === next) return
  section.value = next
  if (me.value?.user?.role === 'admin' && !pending.value) await loadSection(next)
})
onMounted(async () => {
  pending.value = true
  section.value = normalizeSection(route.query.section)
  try {
    const ok = await verifyAdmin()
    if (ok) await Promise.all([loadStats(), loadSection(section.value)])
  } finally {
    pending.value = false
  }
})
async function edit(item:any) { error.value=''; notice.value=''; formOpen.value=true; editing.value=item?.id||null; try { form.value=item?await $fetch(`/api/admin/resources/${item.id}`, { credentials:'same-origin' }):blank() } catch(e:any) { formOpen.value=false; editing.value=null; error.value=e.data?.statusMessage||'资源详情加载失败' } }
async function save() { error.value=''; notice.value=''; try { if(editing.value) await $fetch(`/api/admin/resources/${editing.value}`,{method:'PUT',body:form.value}); else await $fetch('/api/admin/resources',{method:'POST',body:form.value}); notice.value='资源已保存'; editing.value=null; formOpen.value=false; form.value=blank(); await loadSection(); await loadStats() } catch(e:any) { error.value=e.data?.statusMessage||'保存失败' } }
async function del(id:string) { if(!confirm('确定删除该资源？此操作不可恢复。'))return; try { await $fetch(`/api/admin/resources/${id}`,{method:'DELETE'}); await loadSection(); await loadStats() } catch(e:any) { error.value=e.data?.statusMessage||'删除失败' } }
async function addCategory() { error.value=''; notice.value=''; try { await $fetch('/api/admin/categories',{method:'POST',body:newCategory.value}); newCategory.value={name:'',slug:'',description:''}; notice.value='分类已添加'; await loadSection() } catch(e:any) { error.value=e.data?.statusMessage||'添加失败' } }
async function removeCategory(id:string) { if(!confirm('确定删除分类？'))return; try { await $fetch(`/api/admin/categories/${id}`,{method:'DELETE'}); notice.value='分类已删除'; await loadSection() } catch(e:any) { error.value=e.data?.statusMessage||'删除失败' } }
async function changeUser(u:any) { error.value=''; notice.value=''; try { await $fetch(`/api/admin/users/${u.id}`,{method:'PUT',body:{role:u.role,status:u.status}}); notice.value='用户信息已更新' } catch(e:any) { error.value=e.data?.statusMessage||'用户更新失败' } }
async function saveSettings() { error.value=''; notice.value=''; try { const obj=Object.fromEntries(settings.value.map(x=>[x.key,x.value])); await $fetch('/api/admin/settings',{method:'PUT',body:obj}); notice.value='设置已保存' } catch(e:any) { error.value=e.data?.statusMessage||'设置保存失败' } }
async function logout() { try { await $fetch('/api/auth/logout',{method:'POST'}) } finally { window.location.assign('/admin/login') } }
</script>
<template>
<div v-if="pending" class="container page">正在验证管理员身份…</div>
<div v-else-if="me?.user?.role==='admin'" class="admin-shell">
  <aside class="admin-side">
    <div class="admin-brand"><span class="brand-mark"><span></span><span></span><span></span></span><div><strong>资源集 · 控制台</strong><small>RESOURCE HUB ADMIN</small></div></div>
    <div class="admin-nav-label">内容管理</div>
    <button type="button" class="admin-nav-link admin-nav-button" :class="{ active: section === 'resources' }" :aria-current="section === 'resources' ? 'page' : undefined" @click="selectSection('resources')"><span class="admin-nav-icon">▦</span>资源管理</button>
    <button type="button" class="admin-nav-link admin-nav-button" :class="{ active: section === 'categories' }" :aria-current="section === 'categories' ? 'page' : undefined" @click="selectSection('categories')"><span class="admin-nav-icon">▤</span>分类管理</button>
    <div class="admin-nav-label">平台管理</div>
    <button type="button" class="admin-nav-link admin-nav-button" :class="{ active: section === 'users' }" :aria-current="section === 'users' ? 'page' : undefined" @click="selectSection('users')"><span class="admin-nav-icon">♙</span>用户管理</button>
    <button type="button" class="admin-nav-link admin-nav-button" :class="{ active: section === 'settings' }" :aria-current="section === 'settings' ? 'page' : undefined" @click="selectSection('settings')"><span class="admin-nav-icon">⚙</span>站点设置</button>
    <button type="button" class="admin-nav-link admin-nav-button" :class="{ active: section === 'logs' }" :aria-current="section === 'logs' ? 'page' : undefined" @click="selectSection('logs')"><span class="admin-nav-icon">◷</span>操作日志</button>
    <div class="admin-side-bottom"><a href="/" target="_blank"><span class="admin-nav-icon">↗</span>访问前台</a><a href="#" @click.prevent="logout"><span class="admin-nav-icon">⇥</span>退出登录</a></div>
  </aside>
  <main class="admin-main"><div class="admin-content">
    <div class="admin-topline"><div><span class="section-kicker">OVERVIEW / MANAGEMENT</span><h1>管理控制台</h1><p>你好，{{me?.user?.username || '管理员'}}。欢迎回来管理你的资源平台。</p></div><button class="btn btn-secondary btn-small" @click="loadStats">↻ 刷新数据</button></div>
    <div v-if="stats" class="stat-grid"><div class="stat"><span class="stat-label">用户总数</span><strong>{{stats.users}}</strong></div><div class="stat"><span class="stat-label">资源总数</span><strong>{{stats.resources}}</strong></div><div class="stat"><span class="stat-label">已发布资源</span><strong>{{stats.published}}</strong></div><div class="stat"><span class="stat-label">累计收藏</span><strong>{{stats.favorites}}</strong></div></div>
    <p v-if="notice" class="notice">{{notice}}</p><p v-if="error" class="error">{{error}}</p>
    <section v-if="section==='resources'" class="admin-panel">
      <div class="admin-panel-head"><div><h2>资源管理</h2><p class="muted" style="font-size:12px;margin:6px 0 0">维护资源内容、网盘分享链接与发布状态。</p></div><button class="btn btn-small" @click="edit(null)">＋ 新增资源</button></div>
      <div v-if="formOpen" class="admin-form">
        <h3>{{editing?'编辑资源':'新建资源'}}</h3>
        <div class="admin-form-grid"><label>资源标题<input v-model="form.title" class="field" placeholder="输入资源标题"></label><label>URL Slug<input v-model="form.slug" class="field" placeholder="可留空自动生成"></label><label class="admin-field-wide">简短摘要<input v-model="form.summary" class="field" placeholder="用一句话介绍资源"></label></div>
        <label>详细介绍<textarea v-model="form.description" class="field" rows="5" placeholder="填写资源详细说明"></textarea></label>
        <div class="row"><label>资源分类<select v-model="form.category_id" class="field"><option value="">选择分类</option><option v-for="c in categories" :key="c.id" :value="c.id">{{c.name}}</option></select></label><label>发布状态<select v-model="form.status" class="field"><option value="draft">草稿</option><option value="published">发布</option><option value="archived">归档</option></select></label><label style="display:flex;align-items:center;gap:7px"><input type="checkbox" v-model="form.is_featured"> 首页精选</label></div>
        <h3>网盘 / 外部分享链接</h3><div v-for="(l,i) in form.links" :key="i" class="admin-form-grid"><label>分享平台<input v-model="l.platform" class="field" placeholder="如百度网盘 / 夸克网盘"></label><label>分享 URL<input v-model="l.url" class="field" placeholder="分享链接"></label><label>提取码<input v-model="l.access_code" class="field" placeholder="选填"></label><label>备注<input v-model="l.note" class="field" placeholder="链接说明（选填）"></label><button class="btn btn-danger btn-small" @click="form.links.splice(i,1)">删除此链接</button></div>
        <div class="row"><button class="btn btn-secondary btn-small" @click="form.links.push({platform:'',url:'',access_code:'',note:'',sort_order:form.links.length})">＋ 添加分享链接</button><button class="btn btn-small" @click="save">保存资源</button><button class="btn btn-outline btn-small" @click="editing=null;formOpen=false;form=blank()">取消</button></div>
      </div>
      <div v-if="resources.length" class="admin-resource-list">
        <article v-for="r in resources" :key="r.id" class="admin-resource-card">
          <div class="admin-resource-card-main">
            <div class="admin-resource-meta"><span class="category-label">{{ r.category_name || '未分类' }}</span><time>{{ String(r.created_at || '').slice(0, 10) }}</time><span v-if="r.is_featured" class="resource-featured-label">精选资源</span></div>
            <h3>{{ r.title }}</h3>
            <p>{{ r.summary || '暂无资源简介' }}</p>
            <div class="admin-resource-submeta"><span class="admin-status" :class="`status-${r.status}`">{{ r.status === 'published' ? '已发布' : r.status === 'draft' ? '草稿' : '已归档' }}</span><span>{{ r.links_count || 0 }} 条分享链接</span><span>Slug：{{ r.slug }}</span></div>
          </div>
          <div class="admin-resource-actions"><button class="btn btn-secondary btn-small" @click="edit(r)">编辑</button><button class="btn btn-danger btn-small" @click="del(r.id)">删除</button></div>
        </article>
      </div>
      <div v-else class="admin-resource-empty">暂无资源，点击“新增资源”开始添加。</div>
    </section>
    <section v-else-if="section==='categories'" class="admin-panel"><div class="admin-panel-head"><div><h2>分类管理</h2><p class="muted" style="font-size:12px;margin:6px 0 0">通过清晰的分类帮助访客快速找到资源。</p></div></div><div class="row"><input v-model="newCategory.name" class="field" placeholder="分类名称"><input v-model="newCategory.slug" class="field" placeholder="分类 slug"><input v-model="newCategory.description" class="field" placeholder="分类描述"><button class="btn btn-small" @click="addCategory">添加分类</button></div><div class="admin-table-wrap"><table class="table"><tbody><tr v-for="c in categories" :key="c.id"><td>{{c.name}}</td><td>{{c.slug}}</td><td>{{c.description}}</td><td><button class="btn btn-danger btn-small" @click="removeCategory(c.id)">删除</button></td></tr></tbody></table></div></section>
    <section v-else-if="section==='users'" class="admin-panel"><div class="admin-panel-head"><h2>用户管理</h2></div><div class="admin-table-wrap"><table class="table"><thead><tr><th>用户</th><th>邮箱</th><th>角色</th><th>状态</th><th>操作</th></tr></thead><tbody><tr v-for="u in users" :key="u.id"><td>{{u.username}}</td><td>{{u.email}}</td><td><select v-model="u.role" class="field"><option value="user">普通用户</option><option value="admin">管理员</option></select></td><td><select v-model="u.status" class="field"><option value="active">正常</option><option value="disabled">禁用</option></select></td><td><button class="btn btn-secondary btn-small" @click="changeUser(u)">保存</button></td></tr></tbody></table></div></section>
    <section v-else-if="section==='settings'" class="admin-panel"><div class="admin-panel-head"><h2>站点设置</h2></div><div v-for="s in settings" :key="s.key" class="admin-setting"><label>{{s.key}}</label><textarea v-model="s.value" class="field" rows="2"></textarea></div><button class="btn" @click="saveSettings">保存设置</button></section>
    <section v-else-if="section==='logs'" class="admin-panel"><div class="admin-panel-head"><h2>操作日志</h2><span class="muted" style="font-size:12px">最近 200 条记录</span></div><div class="admin-table-wrap"><table class="table"><thead><tr><th>时间</th><th>管理员</th><th>动作</th><th>详情</th><th>IP</th></tr></thead><tbody><tr v-for="l in logs" :key="l.id"><td>{{l.created_at}}</td><td>{{l.username}}</td><td>{{l.action}}</td><td>{{l.detail}}</td><td>{{l.ip}}</td></tr></tbody></table></div></section>
  </div></main>
</div>
<div v-else class="container page">正在跳转到管理员登录页…</div>
</template>
<style scoped>
.admin-setting { display:grid; gap:7px; max-width:760px; margin:16px 0; color:#63777b; font-size:12px; font-weight:700; }
</style>
