<script setup lang="ts">
type AdminSection = 'resources' | 'categories' | 'users' | 'settings' | 'logs' | 'hidden-pages'
const route = useRoute(), router = useRouter()
const validSections: AdminSection[] = ['resources', 'categories', 'users', 'settings', 'logs', 'hidden-pages']
const requestedSection = typeof route.query.section === 'string' ? route.query.section : ''
const section = ref<AdminSection>(validSections.includes(requestedSection as AdminSection) ? requestedSection as AdminSection : 'resources')
const me = ref<any>(null), stats = ref<any>(null), pending = ref(true)
const resources = ref<any[]>([]), categories = ref<any[]>([]), users = ref<any[]>([]), settings = ref<any[]>([]), logs = ref<any[]>([]), hiddenPages = ref<any[]>([])
const defaultSocialLinks = () => ([{ name:'X', platform:'X', url:'', icon:'x', icon_url:'', enabled:true, sort_order:0 }, { name:'Telegram', platform:'Telegram', url:'', icon:'telegram', icon_url:'', enabled:true, sort_order:1 }])
const socialLinks = ref<any[]>(defaultSocialLinks())
const editing = ref<any>(null), formOpen = ref(false), notice = ref(''), error = ref('')
const sectionLoadId = ref(0)
const blank = () => ({ title:'', slug:'', summary:'', description:'', cover_url:'', category_id:'', status:'draft', is_featured:false, links:[] })
const form = ref<any>(blank())
const newCategory = ref({ name:'', slug:'', description:'' })
const hiddenFormOpen = ref(false), hiddenEditing = ref<string | null>(null)
const hiddenForm = ref({ title:'', slug:'', content:'', password:'', status:'published' })
const hiddenResourceItems = ref<any[]>([])
const hiddenResourceBlank = () => ({ title:'', slug:'', summary:'', description:'', cover_url:'', category_id:'', status:'published', is_featured:false, links:[] as any[] })
function resetHiddenForm() { hiddenForm.value = { title:'', slug:'', content:'', password:'', status:'published' }; hiddenResourceItems.value = []; hiddenEditing.value = null; hiddenFormOpen.value = false }
function addHiddenResource() { hiddenResourceItems.value.push(hiddenResourceBlank()) }
function removeHiddenResource(index:number) { hiddenResourceItems.value.splice(index, 1) }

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
      if (requestId === sectionLoadId.value) {
        settings.value = result.filter((item:any) => item.key !== 'social_links')
        const socialSetting = result.find((item:any) => item.key === 'social_links')
        try { socialLinks.value = socialSetting?.value ? JSON.parse(socialSetting.value) : defaultSocialLinks() }
        catch { socialLinks.value = defaultSocialLinks() }
      }
    } else if (target === 'logs') {
      const result = await $fetch<any[]>('/api/admin/logs', { credentials: 'same-origin' })
      if (requestId === sectionLoadId.value) logs.value = result
    } else if (target === 'hidden-pages') {
      const [result, categoryResult] = await Promise.all([
        $fetch<any[]>('/api/admin/hidden-pages', { credentials: 'same-origin' }),
        $fetch<any[]>('/api/admin/categories', { credentials: 'same-origin' })
      ])
      if (requestId === sectionLoadId.value) { hiddenPages.value = result; categories.value = categoryResult }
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
function addSocialLink() { socialLinks.value.push({ name:'', platform:'', url:'', icon:'custom', icon_url:'', enabled:true, sort_order:socialLinks.value.length }) }
function removeSocialLink(index:number) { socialLinks.value.splice(index, 1) }
async function saveSettings() {
  error.value=''; notice.value=''
  try {
    const obj = Object.fromEntries(settings.value.map(x=>[x.key,x.value]))
    obj.social_links = socialLinks.value.map((item:any, index:number) => ({ ...item, sort_order:index }))
    await $fetch('/api/admin/settings',{method:'PUT',body:obj})
    notice.value='站点设置与联系平台已保存'
    await loadSection('settings')
  } catch(e:any) { error.value=e.data?.statusMessage||'设置保存失败' }
}
async function editHiddenPage(item:any = null) {
  error.value=''; notice.value=''; hiddenFormOpen.value=true; hiddenEditing.value=item?.id || null
  hiddenForm.value = item ? { title:item.title, slug:item.slug, content:item.content, password:'', status:item.status } : { title:'', slug:'', content:'', password:'', status:'published' }
  hiddenResourceItems.value = []
  if (item?.id) {
    try {
      const [linkedResources, categoryResult] = await Promise.all([
        $fetch<any[]>(`/api/admin/hidden-pages/${item.id}/resources`, { credentials:'same-origin' }),
        $fetch<any[]>('/api/admin/categories', { credentials:'same-origin' })
      ])
      categories.value = categoryResult
      hiddenResourceItems.value = linkedResources.map((resource:any) => ({ ...resource, id:resource.id, links:Array.isArray(resource.links) ? resource.links : [] }))
    } catch (e:any) { error.value=e.data?.statusMessage || '隐藏页面资源加载失败' }
  }
}
async function saveHiddenPage() {
  error.value=''; notice.value=''
  try {
    let pageId = hiddenEditing.value
    if (pageId) await $fetch(`/api/admin/hidden-pages/${pageId}`, { method:'PUT', body:hiddenForm.value })
    else {
      const created:any = await $fetch('/api/admin/hidden-pages', { method:'POST', body:hiddenForm.value })
      pageId = created.id
      hiddenEditing.value = pageId
    }
    for (let index=0; index<hiddenResourceItems.value.length; index++) {
      const resource = hiddenResourceItems.value[index]
      const payload = { ...resource, sort_order:index }
      if (resource.id) await $fetch(`/api/admin/hidden-pages/${pageId}/resources/${resource.id}`, { method:'PUT', body:payload })
      else { const createdResource:any = await $fetch(`/api/admin/hidden-pages/${pageId}/resources`, { method:'POST', body:payload }); resource.id = createdResource.id }
    }
    notice.value='隐藏页面及其资源已保存'
    resetHiddenForm()
    await loadSection('hidden-pages')
  } catch(e:any) { error.value=e.data?.statusMessage || e.message || '隐藏页面或资源保存失败' }
}
async function deleteHiddenPage(id:string) { if(!confirm('确定删除该隐藏页面？页面关联资源将保留为草稿，访问会话也会失效。')) return; try { await $fetch(`/api/admin/hidden-pages/${id}`, { method:'DELETE' }); notice.value='隐藏页面已删除'; await loadSection('hidden-pages') } catch(e:any) { error.value=e.data?.statusMessage || '删除失败' } }
async function removeLinkedHiddenResource(resource:any, index:number) {
  if (resource.id) {
    if (!confirm('确定从当前隐藏页面移除此资源？资源记录会保留为草稿。')) return
    try { await $fetch(`/api/admin/hidden-pages/${hiddenEditing.value}/resources/${resource.id}`, { method:'DELETE' }) }
    catch(e:any) { error.value=e.data?.statusMessage || '移除资源失败'; return }
  }
  hiddenResourceItems.value.splice(index, 1)
}
function copyHiddenUrl(slug:string) { const url = `${window.location.origin}/hidden/${encodeURIComponent(slug)}`; navigator.clipboard.writeText(url).then(() => notice.value='访问地址已复制').catch(() => error.value='复制失败，请手动复制地址') }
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
    <button type="button" class="admin-nav-link admin-nav-button" :class="{ active: section === 'hidden-pages' }" :aria-current="section === 'hidden-pages' ? 'page' : undefined" @click="selectSection('hidden-pages')"><span class="admin-nav-icon">♙</span>隐藏页面</button>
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
    <section v-else-if="section==='settings'" class="admin-panel">
      <div class="admin-panel-head"><div><h2>站点设置</h2><p class="muted" style="font-size:12px;margin:6px 0 0">管理网站基础信息及前台页脚的管理员联系入口。</p></div></div>
      <div v-for="s in settings" :key="s.key" class="admin-setting"><label>{{s.key}}</label><textarea v-model="s.value" class="field" rows="2"></textarea></div>
      <div class="social-admin-head"><div><h3>页脚联系平台</h3><p>可添加 X、Telegram、Discord、WhatsApp、GitHub、邮箱或其他平台。平台数量不限于预设选项，最多支持 30 个入口。</p></div><button type="button" class="btn btn-secondary btn-small" @click="addSocialLink">＋ 添加平台</button></div>
      <div v-if="socialLinks.length" class="social-admin-list">
        <article v-for="(item, index) in socialLinks" :key="index" class="social-admin-item">
          <div class="social-admin-item-head"><strong>联系入口 {{ index + 1 }}</strong><label class="social-admin-enabled"><input v-model="item.enabled" type="checkbox"> 前台显示</label><button type="button" class="btn btn-danger btn-small" @click="removeSocialLink(index)">删除</button></div>
          <div class="admin-form-grid">
            <label>平台名称<input v-model="item.platform" class="field" maxlength="40" placeholder="例如：Discord / WhatsApp"></label>
            <label>前台显示名称<input v-model="item.name" class="field" maxlength="40" placeholder="例如：联系管理员"></label>
            <label class="admin-field-wide">用户主页链接<input v-model="item.url" class="field" type="url" placeholder="https://..." /></label>
            <label>图标类型<select v-model="item.icon" class="field"><option value="x">X 图标</option><option value="telegram">Telegram 图标</option><option value="custom">自定义 / 字母图标</option></select></label>
            <label>自定义图标图片 URL<input v-model="item.icon_url" class="field" type="url" placeholder="可选，填写 https 图片地址"></label>
          </div>
          <p class="social-admin-tip">X 和 Telegram 会显示内置矢量图标；其他平台可填写图标图片 URL，不填写时自动显示名称首字母。</p>
        </article>
      </div>
      <div v-else class="social-admin-empty">尚未添加联系平台，点击“添加平台”创建第一个入口。</div>
      <div class="social-admin-save"><button class="btn" @click="saveSettings">保存全部设置</button></div>
    </section>
    <section v-else-if="section==='logs'" class="admin-panel"><div class="admin-panel-head"><h2>操作日志</h2><span class="muted" style="font-size:12px">最近 200 条记录</span></div><div class="admin-table-wrap"><table class="table"><thead><tr><th>时间</th><th>管理员</th><th>动作</th><th>详情</th><th>IP</th></tr></thead><tbody><tr v-for="l in logs" :key="l.id"><td>{{l.created_at}}</td><td>{{l.username}}</td><td>{{l.action}}</td><td>{{l.detail}}</td><td>{{l.ip}}</td></tr></tbody></table></div></section>
    <section v-else-if="section==='hidden-pages'" class="admin-panel">
      <div class="admin-panel-head"><div><h2>隐藏页面管理</h2><p class="muted" style="font-size:12px;margin:6px 0 0">创建独立密码保护页面。页面不加入公开导航，访问者需输入密码。</p></div><button class="btn btn-small" @click="editHiddenPage()">＋ 新建隐藏页面</button></div>
      <div v-if="hiddenFormOpen" class="admin-form">
        <h3>{{ hiddenEditing ? '编辑隐藏页面' : '新建隐藏页面' }}</h3>
        <div class="admin-form-grid"><label>页面名称<input v-model="hiddenForm.title" class="field" maxlength="120" placeholder="例如：会员专属资料"></label><label>访问路径（slug）<input v-model="hiddenForm.slug" class="field" maxlength="80" placeholder="例如：member-zone"></label></div>
        <label>页面内容<textarea v-model="hiddenForm.content" class="field" rows="9" maxlength="100000" placeholder="填写页面介绍或说明内容"></textarea></label>
        <div class="hidden-resource-editor-head"><div><h3>页面资源</h3><p class="muted" style="font-size:12px;margin:5px 0 0">添加到当前隐藏页面的专属资源，不会显示在公开资源库中。可添加多条资源，每条资源最多 20 个分享链接。</p></div><button type="button" class="btn btn-secondary btn-small" @click="addHiddenResource">＋ 添加资源</button></div>
        <div v-if="hiddenResourceItems.length" class="hidden-resource-editor-list">
          <section v-for="(resource, ri) in hiddenResourceItems" :key="resource.id || `new-${ri}`" class="hidden-resource-editor-item">
            <div class="hidden-resource-editor-title"><strong>资源 {{ ri + 1 }}{{ resource.id ? ' · 已关联' : ' · 新增' }}</strong><button type="button" class="btn btn-danger btn-small" @click="removeLinkedHiddenResource(resource, ri)">移除此资源</button></div>
            <div class="admin-form-grid"><label>资源标题<input v-model="resource.title" class="field" placeholder="输入资源标题"></label><label>URL Slug<input v-model="resource.slug" class="field" placeholder="可留空自动生成"></label><label class="admin-field-wide">简短摘要<input v-model="resource.summary" class="field" maxlength="300" placeholder="用一句话介绍资源"></label><label>封面图片 URL<input v-model="resource.cover_url" class="field" placeholder="https://..."></label></div>
            <label>详细介绍<textarea v-model="resource.description" class="field" rows="4" placeholder="填写资源详细说明"></textarea></label>
            <div class="row"><label>资源分类<select v-model="resource.category_id" class="field"><option value="">选择分类</option><option v-for="c in categories" :key="c.id" :value="c.id">{{ c.name }}</option></select></label><label>发布状态<select v-model="resource.status" class="field"><option value="draft">草稿</option><option value="published">发布到隐藏页面</option><option value="archived">归档</option></select></label><label style="display:flex;align-items:center;gap:7px"><input type="checkbox" v-model="resource.is_featured"> 精选标记</label></div>
            <h4>网盘 / 外部分享链接</h4>
            <div v-for="(link, li) in resource.links" :key="li" class="admin-form-grid hidden-resource-link-row"><label>分享平台<input v-model="link.platform" class="field" placeholder="如百度网盘 / 夸克网盘"></label><label>分享 URL<input v-model="link.url" class="field" placeholder="https://..."></label><label>提取码<input v-model="link.access_code" class="field" placeholder="选填"></label><label>备注<input v-model="link.note" class="field" placeholder="链接说明（选填）"></label><button type="button" class="btn btn-danger btn-small" @click="resource.links.splice(li,1)">删除此链接</button></div>
            <button type="button" class="btn btn-secondary btn-small" @click="resource.links.push({ platform:'', url:'', access_code:'', note:'', sort_order:resource.links.length })">＋ 添加分享链接</button>
          </section>
        </div>
        <div v-else class="hidden-resource-empty">当前页面还没有关联资源，点击“添加资源”开始添加。</div>
        <label>独立访问密码<input v-model="hiddenForm.password" class="field" type="password" maxlength="72" :placeholder="hiddenEditing ? '留空表示不修改当前密码' : '至少 10 位，建议使用高强度独立密码'" :required="!hiddenEditing" autocomplete="new-password"></label>
        <label>页面状态<select v-model="hiddenForm.status" class="field"><option value="published">已发布（可通过密码访问）</option><option value="draft">草稿（外部不可访问）</option></select></label>
        <div class="row"><button class="btn btn-small" @click="saveHiddenPage">保存页面</button><button class="btn btn-outline btn-small" @click="resetHiddenForm">取消</button></div>
        <p class="muted" style="font-size:11px;margin:0">密码使用 bcrypt 哈希保存，不会在列表或页面接口中返回明文。修改密码后，原访问会话立即失效。</p>
      </div>
      <div v-if="hiddenPages.length" class="resource-grid admin-hidden-grid">
        <article v-for="item in hiddenPages" :key="item.id" class="resource-card resource-text-card admin-hidden-card">
          <div class="resource-card-body">
            <div class="resource-card-meta">
              <span class="category-label">独立密码保护</span>
              <div class="resource-meta-right">
                <span class="admin-hidden-status" :class="item.status === 'published' ? 'is-published' : 'is-draft'">{{ item.status === 'published' ? '已发布' : '草稿' }}</span>
                <time>{{ String(item.updated_at || item.created_at || '').slice(0,10) }}</time>
              </div>
            </div>
            <h3 class="resource-text-title">{{ item.title }}</h3>
            <p class="resource-text-summary">访问路径：/hidden/{{ item.slug }}。该页面需要输入独立密码后才能查看。</p><p class="muted" style="font-size:11px">关联资源：{{ item.resource_count || 0 }} 条</p>
            <div class="resource-card-bottom resource-text-actions admin-hidden-actions">
              <button type="button" class="resource-action-primary" @click="copyHiddenUrl(item.slug)">复制地址</button>
              <button type="button" class="resource-action-button" @click="editHiddenPage(item)">编辑</button>
              <button type="button" class="resource-action-button is-danger" @click="deleteHiddenPage(item.id)">删除</button>
            </div>
          </div>
        </article>
      </div>
      <div v-else-if="!hiddenFormOpen" class="admin-resource-empty">暂未创建隐藏页面，点击“新建隐藏页面”开始创建。</div>
    </section>
  </div></main>
</div>
<div v-else class="container page">正在跳转到管理员登录页…</div>
</template>
<style scoped>
.admin-setting { display:grid; gap:7px; max-width:760px; margin:16px 0; color:#63777b; font-size:12px; font-weight:700; }
.admin-hidden-grid { margin-top:18px; }
.admin-hidden-card { min-height:250px; }
.admin-hidden-status { font-size:11px; font-weight:750; }
.admin-hidden-status.is-published { color:#23816f; }
.admin-hidden-status.is-draft { color:#a66a20; }
.admin-hidden-actions { gap:16px; }
.admin-hidden-actions .is-danger { color:#c45b5b; }
.admin-hidden-actions .is-danger:hover { color:#a83e3e; }
@media (max-width:680px) {
  .admin-hidden-card { min-height:225px; }
  .admin-hidden-actions { gap:14px; }
}

.hidden-resource-editor-head{display:flex;align-items:center;justify-content:space-between;gap:14px;margin:26px 0 14px;padding-top:20px;border-top:1px solid #e7efeb}
.hidden-resource-editor-head h3{margin:0;color:#25423d;font-size:16px}
.hidden-resource-editor-list{display:grid;gap:14px}
.hidden-resource-editor-item{display:grid;gap:13px;padding:18px;border:1px solid #dfeae5;border-radius:14px;background:#f9fbfa}
.hidden-resource-editor-title{display:flex;align-items:center;justify-content:space-between;gap:12px;color:#35564f}
.hidden-resource-editor-item h4{margin:8px 0 0;color:#49645e;font-size:13px}
.hidden-resource-link-row{padding:12px;border:1px dashed #d5e2dc;border-radius:10px}
.hidden-resource-empty{padding:22px;border:1px dashed #d5e2dc;border-radius:12px;color:#879792;text-align:center;font-size:12px}
@media(max-width:680px){.hidden-resource-editor-head{align-items:flex-start;flex-direction:column}.hidden-resource-editor-title{align-items:flex-start}}

.social-admin-head { display:flex; align-items:center; justify-content:space-between; gap:18px; margin:28px 0 16px; padding-top:24px; border-top:1px solid #e6eeea; }
.social-admin-head h3 { margin:0; color:#294640; font-size:17px; }
.social-admin-head p { max-width:620px; margin:6px 0 0; color:#829397; font-size:12px; line-height:1.7; }
.social-admin-list { display:grid; gap:13px; }
.social-admin-item { padding:17px; border:1px solid #e2ece7; border-radius:14px; background:#fbfdfc; }
.social-admin-item-head { display:flex; align-items:center; gap:14px; margin-bottom:14px; color:#35564e; font-size:13px; }
.social-admin-enabled { display:flex; align-items:center; gap:6px; margin-left:auto; color:#70827d; font-size:12px; font-weight:600; }
.social-admin-tip { margin:10px 0 0; color:#91a09c; font-size:11px; line-height:1.6; }
.social-admin-empty { padding:22px; border:1px dashed #d8e6df; border-radius:12px; color:#8b9a95; text-align:center; font-size:12px; }
.social-admin-save { margin-top:22px; }
@media(max-width:680px) { .social-admin-head { align-items:flex-start; flex-direction:column; }.social-admin-item-head { flex-wrap:wrap; }.social-admin-enabled { margin-left:0; } }
</style>
