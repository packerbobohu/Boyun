import { nanoid } from 'nanoid'
import { db, logAdmin } from '../../../utils/db'
import { assertSameOrigin, requireAdmin } from '../../../utils/auth'
function slugify(value: string) {
  return value.toLowerCase().trim().replace(/[\s_]+/g,'-').replace(/[^\p{L}\p{N}-]/gu,'').replace(/-+/g,'-').slice(0,80) || nanoid(8)
}
export default defineEventHandler(async (event) => {
  assertSameOrigin(event)
  const admin = await requireAdmin(event)
  const b = await readBody(event)
  const title = String(b.title || '').trim()
  if (!title) throw createError({ statusCode: 400, statusMessage: '标题不能为空' })
  const id = nanoid()
  const slug = String(b.slug || slugify(title))
  const status = ['draft','published','archived'].includes(b.status) ? b.status : 'draft'
  await db(event).prepare(`
    INSERT INTO resources(id,title,slug,summary,description,cover_url,category_id,status,is_featured,created_by,published_at)
    VALUES(?,?,?,?,?,?,?,?,?,?,?)
  `).bind(id,title,slug,String(b.summary||''),String(b.description||''),String(b.cover_url||''),b.category_id||null,status,b.is_featured?1:0,admin.id,status==='published'?new Date().toISOString():null).run()
  for (const link of (Array.isArray(b.links)?b.links:[]).slice(0,20)) {
    if (!link.url || !link.platform) continue
    await db(event).prepare('INSERT INTO resource_links(id,resource_id,platform,url,access_code,note,sort_order) VALUES(?,?,?,?,?,?,?)')
      .bind(nanoid(),id,String(link.platform),String(link.url),String(link.access_code||''),String(link.note||''),Number(link.sort_order||0)).run()
  }
  await logAdmin(event, admin.id,'resource.create','resource',id,title)
  return { ok:true,id,slug }
})
