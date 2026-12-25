import { db } from '../../../utils/db'
import { requireAdmin } from '../../../utils/auth'

export default defineEventHandler(async (event) => {
  await requireAdmin(event)
  const result = await db(event).prepare(`
    SELECT hp.id,hp.title,hp.slug,hp.content,hp.status,hp.created_at,hp.updated_at,
      (SELECT COUNT(*) FROM hidden_page_resources hpr WHERE hpr.hidden_page_id=hp.id) AS resource_count
    FROM hidden_pages hp
    ORDER BY hp.updated_at DESC, hp.created_at DESC
  `).all<any>()
  return result.results || []
})
