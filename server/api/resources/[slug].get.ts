import { db } from '../../utils/db'

export default defineEventHandler(async (event) => {
  const routeKey = String(getRouterParam(event, 'slug') || '').trim()

  if (!routeKey) {
    throw createError({ statusCode: 400, statusMessage: '资源标识不能为空' })
  }

  // 兼容两种详情地址：
  // 1. /resource/<slug>：正常资源链接
  // 2. /resource/<id>：兼容旧资源或缺少 slug 的历史卡片
  // getRouterParam 通常会自动解码；这里额外解码一次以兼容被双重编码的旧链接。
  let decodedKey = routeKey
  try {
    decodedKey = decodeURIComponent(routeKey)
  } catch {
    // 保留原始值，避免非法百分号编码导致详情接口直接 500。
  }

  const database = db(event)
  const resource = await database.prepare(`
    SELECT
      r.*,
      c.name AS category_name,
      c.slug AS category_slug
    FROM resources r
    LEFT JOIN categories c ON c.id = r.category_id
    WHERE (r.slug = ? OR r.id = ?)
      AND r.status = 'published'
    LIMIT 1
  `).bind(decodedKey, decodedKey).first<any>()

  if (!resource) {
    throw createError({
      statusCode: 404,
      statusMessage: '资源不存在或尚未发布'
    })
  }

  // 浏览量更新失败不应阻断详情页展示。
  try {
    await database.prepare(
      'UPDATE resources SET view_count = view_count + 1 WHERE id = ?'
    ).bind(resource.id).run()
  } catch {
    // 忽略浏览量统计异常。
  }

  const [{ results: links }, { results: tags }] = await Promise.all([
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
    links: links || [],
    tags: tags || []
  }
})
