<script setup lang="ts">
const {data:me,pending}=await useFetch<any>('/api/auth/me')
const {data:stats,refresh}=await useFetch<any>('/api/admin/dashboard')
const section=ref('resources')
const resources=ref<any[]>([]),categories=ref<any[]>([]),users=ref<any[]>([]),settings=ref<any[]>([]),logs=ref<any[]>([])
const editing=ref<any>(null),notice=ref(''),error=ref('')
const blank=()=>({title:'',slug:'',summary:'',description:'',cover_url:'',category_id:'',status:'draft',is_featured:false,links:[]})
const form=ref<any>(blank())
const newCategory=ref({name:'',slug:'',description:''})
async function guard(){if(!me.value?.user){await navigateTo('/admin/login');return false}if(me.value.user.role!=='admin'){await navigateTo('/');return false}return true}
async function load(){if(!await guard())return; if(section.value==='resources')resources.value=await $fetch('/api/admin/resources') as any[];if(section.value==='categories')categories.value=await $fetch('/api/admin/categories') as any[];if(section.value==='users')users.value=await $fetch('/api/admin/users') as any[];if(section.value==='settings')settings.value=await $fetch('/api/admin/settings') as any[];if(section.value==='logs')logs.value=await $fetch('/api/admin/logs') as any[]}
onMounted(load);watch(section,load)
async function edit(item:any){editing.value=item?.id||null;form.value=item?await $fetch(`/api/admin/resources/${item.id}`):blank()}
async function save(){error.value='';try{if(editing.value)await $fetch(`/api/admin/resources/${editing.value}`,{method:'PUT',body:form.value});else await $fetch('/api/admin/resources',{method:'POST',body:form.value});notice.value='资源已保存';editing.value=null;form.value=blank();await load();await refresh()}catch(e:any){error.value=e.data?.statusMessage||'保存失败'}}
async function del(id:string){if(!confirm('确定删除该资源？此操作不可恢复。'))return;await $fetch(`/api/admin/resources/${id}`,{method:'DELETE'});await load();await refresh()}
async function addCategory(){try{await $fetch('/api/admin/categories',{method:'POST',body:newCategory.value});newCategory.value={name:'',slug:'',description:''};await load()}catch(e:any){error.value=e.data?.statusMessage||'添加失败'}}
async function removeCategory(id:string){if(confirm('确定删除分类？')){await $fetch(`/api/admin/categories/${id}`,{method:'DELETE'});await load()}}
async function changeUser(u:any){await $fetch(`/api/admin/users/${u.id}`,{method:'PUT',body:{role:u.role,status:u.status}})}
async function saveSettings(){const obj=Object.fromEntries(settings.value.map(x=>[x.key,x.value]));await $fetch('/api/admin/settings',{method:'PUT',body:obj});notice.value='设置已保存'}
async function uploadCover(e:Event){const file=(e.target as HTMLInputElement).files?.[0];if(!file)return;const fd=new FormData();fd.append('file',file);try{const r:any=await $fetch('/api/upload',{method:'POST',body:fd});form.value.cover_url=r.url}catch(err:any){error.value=err.data?.statusMessage||'上传失败'}}
async function logout(){await $fetch('/api/auth/logout',{method:'POST'});await navigateTo('/admin/login')}
</script>
<template>
<div v-if="pending" class="container page">正在验证身份…</div>
<div v-else-if="me?.user?.role==='admin'" class="admin-shell">
  <aside class="admin-side"><h3>资源集 · 控制台</h3><a href="#" :class="{'router-link-active':section==='resources'}" @click.prevent="section='resources'">资源管理</a><a href="#" @click.prevent="section='categories'">分类管理</a><a href="#" @click.prevent="section='users'">用户管理</a><a href="#" @click.prevent="section='settings'">站点设置</a><a href="#" @click.prevent="section='logs'">操作日志</a><a href="/" target="_blank">访问前台 ↗</a><a href="#" @click.prevent="logout">退出登录</a></aside>
  <main class="admin-main">
    <div class="spread"><div><h1 style="margin:0 0 5px">管理控制台</h1><span class="muted">你好，{{me.user.username}}</span></div><button class="btn secondary" @click="refresh">刷新数据</button></div>
    <div v-if="stats" class="stat-grid" style="margin:22px 0"><div class="stat">用户总数<strong>{{stats.users}}</strong></div><div class="stat">资源总数<strong>{{stats.resources}}</strong></div><div class="stat">已发布<strong>{{stats.published}}</strong></div><div class="stat">收藏总数<strong>{{stats.favorites}}</strong></div></div>
    <p v-if="notice" class="notice">{{notice}}</p><p v-if="error" class="error">{{error}}</p>
    <section v-if="section==='resources'" class="panel">
      <div class="spread"><h2>资源管理</h2><button class="btn" @click="edit(null)">＋ 新增资源</button></div>
      <div v-if="editing!==null || form.title!==''" class="stack" style="padding:16px 0;border-bottom:1px solid #edf0f4">
        <h3>{{editing?'编辑资源':'新建资源'}}</h3><input v-model="form.title" class="field" placeholder="资源标题"><input v-model="form.slug" class="field" placeholder="URL Slug（可留空自动生成）"><input v-model="form.summary" class="field" placeholder="简短摘要"><textarea v-model="form.description" class="field" rows="5" placeholder="详细介绍"></textarea><input v-model="form.cover_url" class="field" placeholder="封面图片 URL / 上传后自动填入"><input type="file" accept="image/png,image/jpeg,image/webp,image/gif" @change="uploadCover"><select v-model="form.category_id" class="field"><option value="">选择分类</option><option v-for="c in categories" :key="c.id" :value="c.id">{{c.name}}</option></select><div class="row"><select v-model="form.status" class="field"><option value="draft">草稿</option><option value="published">发布</option><option value="archived">归档</option></select><label><input type="checkbox" v-model="form.is_featured"> 首页精选</label></div>
        <h4>网盘 / 外部链接</h4><div v-for="(l,i) in form.links" :key="i" class="row"><input v-model="l.platform" class="field" placeholder="平台，如夸克网盘"><input v-model="l.url" class="field" placeholder="分享 URL"><input v-model="l.access_code" class="field" placeholder="提取码"><button class="btn danger" @click="form.links.splice(i,1)">删除</button></div><button class="btn secondary" @click="form.links.push({platform:'',url:'',access_code:'',note:'',sort_order:form.links.length})">＋ 添加链接</button><div class="row"><button class="btn" @click="save">保存资源</button><button class="btn secondary" @click="editing=null;form=blank()">取消</button></div>
      </div>
      <div style="overflow:auto"><table class="table"><thead><tr><th>标题</th><th>分类</th><th>状态</th><th>操作</th></tr></thead><tbody><tr v-for="r in resources" :key="r.id"><td>{{r.title}}</td><td>{{r.category_name}}</td><td>{{r.status}}</td><td><button class="btn secondary" @click="edit(r)">编辑</button> <button class="btn danger" @click="del(r.id)">删除</button></td></tr></tbody></table></div>
    </section>
    <section v-else-if="section==='categories'" class="panel"><h2>分类管理</h2><div class="row"><input v-model="newCategory.name" class="field" placeholder="分类名称"><input v-model="newCategory.slug" class="field" placeholder="slug"><input v-model="newCategory.description" class="field" placeholder="描述"><button class="btn" @click="addCategory">添加</button></div><table class="table"><tbody><tr v-for="c in categories" :key="c.id"><td>{{c.name}}</td><td>{{c.slug}}</td><td><button class="btn danger" @click="removeCategory(c.id)">删除</button></td></tr></tbody></table></section>
    <section v-else-if="section==='users'" class="panel"><h2>用户管理</h2><div style="overflow:auto"><table class="table"><thead><tr><th>用户</th><th>邮箱</th><th>角色</th><th>状态</th><th>操作</th></tr></thead><tbody><tr v-for="u in users" :key="u.id"><td>{{u.username}}</td><td>{{u.email}}</td><td><select v-model="u.role" class="field"><option value="user">普通用户</option><option value="admin">管理员</option></select></td><td><select v-model="u.status" class="field"><option value="active">正常</option><option value="disabled">禁用</option></select></td><td><button class="btn secondary" @click="changeUser(u)">保存</button></td></tr></tbody></table></div></section>
    <section v-else-if="section==='settings'" class="panel"><h2>站点设置</h2><div v-for="s in settings" :key="s.key" class="stack" style="margin:14px 0"><label>{{s.key}}</label><textarea v-model="s.value" class="field" rows="2"></textarea></div><button class="btn" @click="saveSettings">保存设置</button></section>
    <section v-else-if="section==='logs'" class="panel"><h2>操作日志（最近 200 条）</h2><table class="table"><thead><tr><th>时间</th><th>管理员</th><th>动作</th><th>详情</th><th>IP</th></tr></thead><tbody><tr v-for="l in logs" :key="l.id"><td>{{l.created_at}}</td><td>{{l.username}}</td><td>{{l.action}}</td><td>{{l.detail}}</td><td>{{l.ip}}</td></tr></tbody></table></section>
  </main>
</div>
<div v-else class="container page">正在跳转到管理员登录页…</div>
</template>
