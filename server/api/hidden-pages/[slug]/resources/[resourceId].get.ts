import { getHiddenPage, requireHiddenPageSession } from '../../../../utils/hidden-pages'
import { db } from '../../../../utils/db'

export default defineEventHandler(async (event) => {
  const pageSlug = getRouterParam(event, 'slug', { decode: true }) || ''
  const resourceId = getRouterParam(event, 'resourceId', { decode: true }) || ''

  if (!resourceId.trim()) {
    throw createError({ statusCode: 400, statusMessage: '缺少资源标识' })
  }

  // 隐藏资源详情必须同时满足：页面存在、页面密码会话有效、资源确实属于该页面。
  const page = await getHiddenPage(event, pageSlug)
  await requireHiddenPageSession(event, page)

  const database = db(event)
  const resource = await database.prepare(`
    SELECT r.id, r.title, r.slug, r.summary, r.description, r.cover_url,
      r.status, r.is_featured, r.created_at, r.view_count,
      c.name AS category_name, c.slug AS category_slug
    FROM hidden_page_resources hpr
    INNER JOIN resources r ON r.id = hpr.resource_id
    LEFT JOIN categories c ON c.id = r.category_id
    WHERE hpr.hidden_page_id = ? AND CAST(r.id AS TEXT) = ? AND r.status = 'published'
    LIMIT 1
  `).bind(page.id, resourceId).first<any>()

  if (!resource) {
    throw createError({ statusCode: 404, statusMessage: '该资源不存在、未发布或不属于当前隐藏页面' })
  }

  const [linkResult, tagResult] = await Promise.all([
    database.prepare(`SELECT id, platform, url, access_code, note FROM resource_links WHERE resource_id = ? ORDER BY sort_order, id`)
      .bind(resource.id).all<any>(),
    database.prepare(`
      SELECT t.name, t.slug FROM tags t
      INNER JOIN resource_tags rt ON rt.tag_id = t.id
      WHERE rt.resource_id = ?
    `).bind(resource.id).all<any>()
  ])

  try {
    await database.prepare('UPDATE resources SET view_count = COALESCE(view_count, 0) + 1 WHERE id = ?')
      .bind(resource.id).run()
  } catch {
    // 浏览量统计失败不影响详情展示。
  }

  return {
    ...resource,
    hidden_page: { title: page.title, slug: page.slug },
    links: linkResult.results || [],
    tags: tagResult.results || []
  }
})
