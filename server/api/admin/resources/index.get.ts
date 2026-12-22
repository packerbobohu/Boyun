import { db } from '../../../utils/db'
import { requireAdmin } from '../../../utils/auth'
export default defineEventHandler(async (event) => {
  await requireAdmin(event)
  const q = String(getQuery(event).q || '').trim()
  const { results } = await db(event).prepare(`
    SELECT r.id,r.title,r.slug,r.status,r.is_featured,r.created_at,c.name category_name
    FROM resources r LEFT JOIN categories c ON c.id=r.category_id
    WHERE (?='' OR r.title LIKE ? OR r.slug LIKE ?)
    ORDER BY r.created_at DESC LIMIT 300
  `).bind(q,`%${q}%`,`%${q}%`).all()
  return results
})
