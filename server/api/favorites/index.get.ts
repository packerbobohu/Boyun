import { db } from '../../utils/db'
import { requireUser } from '../../utils/auth'
export default defineEventHandler(async (event) => {
  const user = await requireUser(event)
  const { results } = await db(event).prepare(`
    SELECT r.id,r.title,r.slug,r.summary,r.cover_url,r.created_at
    FROM favorites f JOIN resources r ON r.id=f.resource_id
    WHERE f.user_id=? ORDER BY f.created_at DESC
  `).bind(user.id).all()
  return results
})
