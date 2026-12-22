import { db } from '../../utils/db'
export default defineEventHandler(async (event) => {
  const slug = getRouterParam(event, 'slug')
  const resource = await db(event).prepare(`
    SELECT r.*,c.name AS category_name,c.slug AS category_slug
    FROM resources r LEFT JOIN categories c ON c.id=r.category_id
    WHERE r.slug=? AND r.status='published' LIMIT 1
  `).bind(slug).first<any>()
  if (!resource) throw createError({ statusCode: 404, statusMessage: '资源不存在' })
  await db(event).prepare('UPDATE resources SET view_count=view_count+1 WHERE id=?').bind(resource.id).run()
  const { results: links } = await db(event).prepare('SELECT id,platform,url,access_code,note FROM resource_links WHERE resource_id=? ORDER BY sort_order').bind(resource.id).all()
  const { results: tags } = await db(event).prepare('SELECT t.name,t.slug FROM tags t JOIN resource_tags rt ON rt.tag_id=t.id WHERE rt.resource_id=?').bind(resource.id).all()
  return { ...resource, links, tags }
})
