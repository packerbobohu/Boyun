import { db } from '../utils/db'
export default defineEventHandler(async (event) => {
  const q = getQuery(event)
  const search = String(q.q || '').trim().slice(0, 100)
  const category = String(q.category || '')
  const page = Math.max(1, Math.min(10000, Number(q.page || 1)))
  const size = Math.max(1, Math.min(50, Number(q.size || 12)))
  const where = ["r.status='published'"]
  const args: any[] = []
  if (search) { where.push('(r.title LIKE ? OR r.summary LIKE ? OR r.description LIKE ?)'); args.push(`%${search}%`,`%${search}%`,`%${search}%`) }
  if (category) { where.push('c.slug=?'); args.push(category) }
  const clause = where.join(' AND ')
  const count = await db(event).prepare(`SELECT COUNT(*) AS total FROM resources r LEFT JOIN categories c ON c.id=r.category_id WHERE ${clause}`).bind(...args).first<any>()
  const { results } = await db(event).prepare(`
    SELECT r.id,r.title,r.slug,r.summary,r.cover_url,r.is_featured,r.view_count,r.created_at,
           c.name AS category_name,c.slug AS category_slug
    FROM resources r LEFT JOIN categories c ON c.id=r.category_id
    WHERE ${clause} ORDER BY r.is_featured DESC,r.published_at DESC,r.created_at DESC
    LIMIT ? OFFSET ?
  `).bind(...args,size,(page-1)*size).all()
  return { items: results, total: Number(count?.total || 0), page, size }
})
