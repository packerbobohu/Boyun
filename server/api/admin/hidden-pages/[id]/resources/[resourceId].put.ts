import { db, logAdmin } from '../../../../../utils/db'
import { assertSameOrigin, requireAdmin } from '../../../../../utils/auth'

export default defineEventHandler(async (event) => {
  assertSameOrigin(event)
  const admin = await requireAdmin(event)
  const pageId = getRouterParam(event, 'id') || ''
  const resourceId = getRouterParam(event, 'resourceId') || ''
  const body = await readBody(event)
  const title = String(body?.title || '').trim()
  if (!title) throw createError({ statusCode: 400, statusMessage: '资源标题不能为空' })
  const slug = String(body?.slug || '').trim()
  if (!slug || slug.length > 100) throw createError({ statusCode: 400, statusMessage: '资源 Slug 长度不正确' })
  const status = ['draft', 'published', 'archived'].includes(body?.status) ? body.status : 'published'
  const links = Array.isArray(body?.links) ? body.links.slice(0, 20) : []
  const linked = await db(event).prepare('SELECT resource_id FROM hidden_page_resources WHERE hidden_page_id=? AND resource_id=?').bind(pageId, resourceId).first()
  if (!linked) throw createError({ statusCode: 404, statusMessage: '该资源不属于当前隐藏页面' })

  const statements = [
    db(event).prepare(`UPDATE resources SET title=?,slug=?,summary=?,description=?,cover_url=?,category_id=?,status=?,is_featured=?,updated_at=CURRENT_TIMESTAMP,published_at=CASE WHEN ?='published' AND published_at IS NULL THEN CURRENT_TIMESTAMP ELSE published_at END WHERE id=?`)
      .bind(title, slug, String(body?.summary || '').slice(0, 300), String(body?.description || ''), String(body?.cover_url || ''), body?.category_id || null, status, body?.is_featured ? 1 : 0, status, resourceId),
    db(event).prepare('DELETE FROM resource_links WHERE resource_id=?').bind(resourceId),
    db(event).prepare('UPDATE hidden_page_resources SET sort_order=? WHERE hidden_page_id=? AND resource_id=?').bind(Number(body?.sort_order || 0), pageId, resourceId)
  ]
  for (const [index, link] of links.entries()) {
    const platform = String(link?.platform || '').trim()
    const url = String(link?.url || '').trim()
    if (!platform && !url) continue
    if (!platform || !/^https?:\/\//i.test(url)) throw createError({ statusCode: 400, statusMessage: `第 ${index + 1} 条分享链接的平台或 URL 不正确` })
    statements.push(db(event).prepare('INSERT INTO resource_links(id,resource_id,platform,url,access_code,note,sort_order) VALUES(?,?,?,?,?,?,?)')
      .bind(crypto.randomUUID(), resourceId, platform, url, String(link?.access_code || ''), String(link?.note || ''), Number(link?.sort_order ?? index)))
  }
  try { await db(event).batch(statements) }
  catch (error: any) {
    if (String(error?.message || '').toLowerCase().includes('unique')) throw createError({ statusCode: 409, statusMessage: '资源 Slug 已存在，请修改后重试' })
    throw error
  }
  await logAdmin(event, admin.id, 'hidden_page.resource.update', 'resource', resourceId, title)
  return { ok: true }
})
