import { nanoid } from 'nanoid'
import { db, logAdmin } from '../../../../../utils/db'
import { assertSameOrigin, requireAdmin } from '../../../../../utils/auth'

function slugify(value: string) {
  return value.toLowerCase().trim().replace(/[\s_]+/g, '-').replace(/[^\p{L}\p{N}-]/gu, '').replace(/-+/g, '-').slice(0, 80) || nanoid(8)
}

export default defineEventHandler(async (event) => {
  assertSameOrigin(event)
  const admin = await requireAdmin(event)
  const pageId = getRouterParam(event, 'id') || ''
  const page = await db(event).prepare('SELECT id FROM hidden_pages WHERE id=?').bind(pageId).first()
  if (!page) throw createError({ statusCode: 404, statusMessage: '隐藏页面不存在' })

  const body = await readBody(event)
  const title = String(body?.title || '').trim()
  if (!title) throw createError({ statusCode: 400, statusMessage: '资源标题不能为空' })
  const id = nanoid()
  const slug = String(body?.slug || slugify(title)).trim()
  if (!slug || slug.length > 100) throw createError({ statusCode: 400, statusMessage: '资源 Slug 长度不正确' })
  const status = ['draft', 'published', 'archived'].includes(body?.status) ? body.status : 'published'
  const links = Array.isArray(body?.links) ? body.links.slice(0, 20) : []
  const statements = [db(event).prepare(`
    INSERT INTO resources(id,title,slug,summary,description,cover_url,category_id,status,is_featured,created_by,published_at)
    VALUES(?,?,?,?,?,?,?,?,?,?,?)
  `).bind(id, title, slug, String(body?.summary || '').slice(0, 300), String(body?.description || ''),
    String(body?.cover_url || ''), body?.category_id || null, status, body?.is_featured ? 1 : 0,
    admin.id, status === 'published' ? new Date().toISOString() : null)]

  for (const [index, link] of links.entries()) {
    const platform = String(link?.platform || '').trim()
    const url = String(link?.url || '').trim()
    if (!platform && !url) continue
    if (!platform || !/^https?:\/\//i.test(url)) {
      throw createError({ statusCode: 400, statusMessage: `第 ${index + 1} 条分享链接的平台或 URL 不正确` })
    }
    statements.push(db(event).prepare(
      'INSERT INTO resource_links(id,resource_id,platform,url,access_code,note,sort_order) VALUES(?,?,?,?,?,?,?)'
    ).bind(nanoid(), id, platform, url, String(link?.access_code || ''), String(link?.note || ''), Number(link?.sort_order ?? index)))
  }
  statements.push(db(event).prepare(
    'INSERT INTO hidden_page_resources(hidden_page_id,resource_id,sort_order) VALUES(?,?,?)'
  ).bind(pageId, id, Number(body?.sort_order || 0)))

  try {
    await db(event).batch(statements)
  } catch (error: any) {
    if (String(error?.message || '').toLowerCase().includes('unique')) {
      throw createError({ statusCode: 409, statusMessage: '资源 Slug 已存在或该资源已关联其他隐藏页面' })
    }
    throw error
  }
  await logAdmin(event, admin.id, 'hidden_page.resource.create', 'resource', id, title)
  return { ok: true, id, slug }
})
