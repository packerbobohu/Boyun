import { db } from '../../utils/db'

export default defineEventHandler(async (event) => {
  // H3 通常会先解码动态路由参数。若某些旧链接仍以百分号编码形式
  // 到达 Worker，则从 URL 最后一段兜底读取并安全解码，避免空参数误报 400。
  const routeParam = getRouterParam(event, 'slug') || ''
  const pathParam = getRequestURL(event).pathname.split('/').filter(Boolean).pop() || ''
  const rawParam = routeParam || pathParam
  if (!rawParam) {
    throw createError({ statusCode: 400, statusMessage: '缺少资源标识' })
  }

  let key = rawParam
  for (let attempt = 0; attempt < 2 && /%[0-9a-f]{2}/i.test(key); attempt++) {
    try {
      const decoded = decodeURIComponent(key)
      if (decoded === key) break
      key = decoded
    } catch {
      break
    }
  }

  // 新版资源卡片使用 id-<数据库主键>，不再依赖中文或历史 slug。
  const isIdRoute = key.startsWith('id-')
  const lookup = isIdRoute ? key.slice(3) : key

  if (!lookup) {
    throw createError({ statusCode: 400, statusMessage: '资源标识无效' })
  }

  const database = db(event)
  const resource = isIdRoute
    ? await database.prepare(`
        SELECT r.*, c.name AS category_name, c.slug AS category_slug
        FROM resources r
        LEFT JOIN categories c ON c.id = r.category_id
        WHERE CAST(r.id AS TEXT) = ? AND r.status = 'published'
        LIMIT 1
      `).bind(lookup).first<any>()
    : await database.prepare(`
        SELECT r.*, c.name AS category_name, c.slug AS category_slug
        FROM resources r
        LEFT JOIN categories c ON c.id = r.category_id
        WHERE (r.slug = ? OR CAST(r.id AS TEXT) = ?)
          AND r.status = 'published'
        LIMIT 1
      `).bind(lookup, lookup).first<any>()

  if (!resource) {
    throw createError({
      statusCode: 404,
      statusMessage: '资源不存在或尚未发布'
    })
  }

  // 浏览量统计失败不能影响详情内容返回。
  try {
    await database.prepare(
      'UPDATE resources SET view_count = COALESCE(view_count, 0) + 1 WHERE id = ?'
    ).bind(resource.id).run()
  } catch {
    // 忽略统计异常。
  }

  const [linkResult, tagResult] = await Promise.all([
    database.prepare(`
      SELECT id, platform, url, access_code, note
      FROM resource_links
      WHERE resource_id = ?
      ORDER BY sort_order, id
    `).bind(resource.id).all<any>(),
    database.prepare(`
      SELECT t.name, t.slug
      FROM tags t
      INNER JOIN resource_tags rt ON rt.tag_id = t.id
      WHERE rt.resource_id = ?
    `).bind(resource.id).all<any>()
  ])

  return {
    ...resource,
    links: linkResult.results || [],
    tags: tagResult.results || []
  }
})
