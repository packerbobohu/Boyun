import { getHiddenPage, requireHiddenPageSession } from '../../../utils/hidden-pages'
import { db } from '../../../utils/db'

export default defineEventHandler(async (event) => {
  const page = await getHiddenPage(event, getRouterParam(event, 'slug', { decode: true }) || '')
  await requireHiddenPageSession(event, page)

  const { results } = await db(event).prepare(`
    SELECT r.id,r.title,r.slug,r.summary,r.description,r.cover_url,r.status,r.is_featured,
      r.created_at,c.name AS category_name,hpr.sort_order
    FROM hidden_page_resources hpr
    INNER JOIN resources r ON r.id=hpr.resource_id
    LEFT JOIN categories c ON c.id=r.category_id
    WHERE hpr.hidden_page_id=? AND r.status='published'
    ORDER BY hpr.sort_order,hpr.created_at
  `).bind(page.id).all<any>()

  const resources = await Promise.all((results || []).map(async (resource: any) => {
    const { results: links } = await db(event).prepare(`
      SELECT id,platform,url,access_code,note
      FROM resource_links WHERE resource_id=? ORDER BY sort_order,id
    `).bind(resource.id).all<any>()
    return { ...resource, links: links || [] }
  }))

  return { title: page.title, content: page.content, resources }
})
