import { db } from '../../utils/db'
import { requireUser } from '../../utils/auth'

export default defineEventHandler(async (event) => {
  const user = await requireUser(event)
  const { results } = await db(event).prepare(`
    SELECT r.id,r.title,r.slug,r.summary,r.cover_url,r.created_at,
      c.name AS category_name,c.slug AS category_slug,
      EXISTS(
        SELECT 1 FROM favorites f2
        WHERE f2.user_id = ? AND f2.resource_id = r.id
      ) AS is_favorited
    FROM favorites f
    JOIN resources r ON r.id = f.resource_id
    LEFT JOIN categories c ON c.id = r.category_id
    WHERE f.user_id = ?
      AND r.status = 'published'
      AND NOT EXISTS (
        SELECT 1 FROM hidden_page_resources hpr
        WHERE hpr.resource_id = r.id
      )
    ORDER BY f.created_at DESC
  `).bind(user.id, user.id).all()
  return results || []
})
