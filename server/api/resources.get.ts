import { db } from '../utils/db'
import { currentUser } from '../utils/auth'
export default defineEventHandler(async (event) => {
  const q = getQuery(event)
  const user = await currentUser(event)
  const search = String(q.q || '').trim().slice(0, 100)
  const category = String(q.category || '')
  const requestedPage = Number.parseInt(String(q.page ?? '1'), 10)
  const requestedSize = Number.parseInt(String(q.size ?? '12'), 10)
  const page = Number.isFinite(requestedPage) ? Math.max(1, Math.min(10000, requestedPage)) : 1
  const size = Number.isFinite(requestedSize) ? Math.max(1, Math.min(50, requestedSize)) : 12
  const where = ["r.status='published'", "NOT EXISTS (SELECT 1 FROM hidden_page_resources hpr WHERE hpr.resource_id=r.id)"]
  const args: any[] = []
  if (search) { where.push('(r.title LIKE ? OR r.summary LIKE ? OR r.description LIKE ?)'); args.push(`%${search}%`,`%${search}%`,`%${search}%`) }
  if (category) { where.push('c.slug=?'); args.push(category) }
  const clause = where.join(' AND ')
  const count = await db(event).prepare(`SELECT COUNT(*) AS total FROM resources r LEFT JOIN categories c ON c.id=r.category_id WHERE ${clause}`).bind(...args).first<any>()
  const { results } = await db(event).prepare(`
    SELECT r.id,r.title,r.slug,r.summary,r.is_featured,r.view_count,r.created_at,
           c.name AS category_name,c.slug AS category_slug,
           CASE WHEN ? <> '' AND EXISTS (
             SELECT 1 FROM favorites f WHERE f.user_id = ? AND f.resource_id = r.id
           ) THEN 1 ELSE 0 END AS is_favorited,
           (SELECT json_group_array(json_object(
             'id', rl.id,
             'platform', rl.platform,
             'url', rl.url,
             'access_code', rl.access_code,
             'note', rl.note
           )) FROM resource_links rl WHERE rl.resource_id=r.id) AS links_json
    FROM resources r LEFT JOIN categories c ON c.id=r.category_id
    WHERE ${clause} ORDER BY r.is_featured DESC,r.published_at DESC,r.created_at DESC
    LIMIT ? OFFSET ?
  `).bind(user?.id || '', user?.id || '', ...args,size,(page-1)*size).all()
  const items = (results || []).map((item: any) => {
    let links: any[] = []
    try { links = item.links_json ? JSON.parse(item.links_json) : [] } catch { links = [] }
    const { links_json, ...resource } = item
    return { ...resource, links }
  })
  return { items, total: Number(count?.total || 0), page, size }
})
