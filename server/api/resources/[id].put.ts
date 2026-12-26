import { db, logAdmin } from '../../utils/db'
import { assertSameOrigin, requireAdmin } from '../../utils/auth'

export default defineEventHandler(async (event) => {
  assertSameOrigin(event)
  const admin = await requireAdmin(event)
  // 与 [slug].get.ts 共用同一动态路由，兼容 Nitro 合并后的参数名称。
  const routeParams = getRouterParams(event) as Record<string, string | undefined>
  const id = getRouterParam(event, 'id') || getRouterParam(event, 'slug') || routeParams.id || routeParams.slug
  if (!id) throw createError({ statusCode: 400, statusMessage: '缺少资源标识' })
  const body = await readBody(event)
  const title = String(body?.title || '').trim()
  if (!title) throw createError({ statusCode: 400, statusMessage: '标题不能为空' })

  const current = await db(event).prepare('SELECT id,slug FROM resources WHERE id=?').bind(id).first<any>()
  if (!current) throw createError({ statusCode: 404, statusMessage: '资源不存在' })
  const slug = String(body.slug || current.slug).trim()
  if (!slug || slug.length > 100) throw createError({ statusCode: 400, statusMessage: 'Slug 长度不正确' })
  const status = ['draft', 'published', 'archived'].includes(body.status) ? body.status : 'draft'
  const statements = [
    db(event).prepare(`
      UPDATE resources SET title=?,slug=?,summary=?,description=?,cover_url=?,category_id=?,status=?,is_featured=?,updated_at=CURRENT_TIMESTAMP,
      published_at=CASE WHEN ?='published' AND published_at IS NULL THEN CURRENT_TIMESTAMP ELSE published_at END WHERE id=?
    `).bind(title, slug, String(body.summary || ''), String(body.description || ''), String(body.cover_url || ''),
      body.category_id || null, status, body.is_featured ? 1 : 0, status, id),
    db(event).prepare('DELETE FROM resource_links WHERE resource_id=?').bind(id)
  ]

  for (const [index, link] of (Array.isArray(body.links) ? body.links : []).slice(0, 20).entries()) {
    const platform = String(link?.platform || '').trim()
    const url = String(link?.url || '').trim()
    if (!platform && !url) continue
    if (!platform || !/^https?:\/\//i.test(url)) {
      throw createError({ statusCode: 400, statusMessage: `第 ${index + 1} 条分享链接的平台或 URL 不正确` })
    }
    statements.push(db(event).prepare(
      'INSERT INTO resource_links(id,resource_id,platform,url,access_code,note,sort_order) VALUES(?,?,?,?,?,?,?)'
    ).bind(crypto.randomUUID(), id, platform, url, String(link.access_code || ''), String(link.note || ''), Number(link.sort_order ?? index)))
  }

  try {
    const results = await db(event).batch(statements)
    if (!results[0]?.meta?.changes) throw createError({ statusCode: 404, statusMessage: '资源不存在或未发生更新' })
  } catch (error: any) {
    if (error?.statusCode) throw error
    if (String(error?.message || '').toLowerCase().includes('unique')) {
      throw createError({ statusCode: 409, statusMessage: '资源 Slug 已存在，请修改后重试' })
    }
    throw error
  }

  await logAdmin(event, admin.id, 'resource.update', 'resource', id, title)
  return { ok: true }
})
