import { db } from '../../../../utils/db'
import { requireAdmin } from '../../../../utils/auth'

export default defineEventHandler(async (event) => {
  await requireAdmin(event)
  const pageId = getRouterParam(event, 'id') || ''
  const page = await db(event).prepare('SELECT id FROM hidden_pages WHERE id=?').bind(pageId).first()
  if (!page) throw createError({ statusCode: 404, statusMessage: '隐藏页面不存在' })

  const { results } = await db(event).prepare(`
    SELECT r.*, c.name AS category_name, hpr.sort_order
    FROM hidden_page_resources hpr
    INNER JOIN resources r ON r.id=hpr.resource_id
    LEFT JOIN categories c ON c.id=r.category_id
    WHERE hpr.hidden_page_id=?
    ORDER BY hpr.sort_order, hpr.created_at
  `).bind(pageId).all<any>()

  const items = await Promise.all((results || []).map(async (resource: any) => {
    const links = await db(event).prepare(`
      SELECT platform,url,access_code,note,sort_order
      FROM resource_links WHERE resource_id=? ORDER BY sort_order,id
    `).bind(resource.id).all<any>()
    return { ...resource, links: links.results || [] }
  }))
  return items
})
