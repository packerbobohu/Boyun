import { db, logAdmin } from '../../../utils/db'
import { assertSameOrigin, requireAdmin } from '../../../utils/auth'
export default defineEventHandler(async (event) => {
  assertSameOrigin(event)
  const admin = await requireAdmin(event)
  const id = getRouterParam(event,'id')!
  const b = await readBody(event)
  const title = String(b.title||'').trim()
  if (!title) throw createError({statusCode:400,statusMessage:'标题不能为空'})
  const status = ['draft','published','archived'].includes(b.status)?b.status:'draft'
  const result = await db(event).prepare(`
    UPDATE resources SET title=?,slug=?,summary=?,description=?,cover_url=?,category_id=?,status=?,is_featured=?,updated_at=CURRENT_TIMESTAMP,
    published_at=CASE WHEN ?='published' AND published_at IS NULL THEN CURRENT_TIMESTAMP ELSE published_at END WHERE id=?
  `).bind(title,String(b.slug||''),String(b.summary||''),String(b.description||''),String(b.cover_url||''),b.category_id||null,status,b.is_featured?1:0,status,id).run()
  if (!result.meta.changes) throw createError({statusCode:404,statusMessage:'资源不存在'})
  await db(event).prepare('DELETE FROM resource_links WHERE resource_id=?').bind(id).run()
  for (const link of (Array.isArray(b.links)?b.links:[]).slice(0,20)) {
    if (!link.url || !link.platform) continue
    await db(event).prepare('INSERT INTO resource_links(id,resource_id,platform,url,access_code,note,sort_order) VALUES(?,?,?,?,?,?,?)')
      .bind(crypto.randomUUID(),id,String(link.platform),String(link.url),String(link.access_code||''),String(link.note||''),Number(link.sort_order||0)).run()
  }
  await logAdmin(event, admin.id,'resource.update','resource',id,title)
  return {ok:true}
})
