import { db } from '../../../utils/db'
import { requireAdmin } from '../../../utils/auth'

export default defineEventHandler(async (event) => {
  await requireAdmin(event)
  const result = await db(event).prepare(`SELECT id,title,slug,content,status,created_at,updated_at FROM hidden_pages ORDER BY updated_at DESC, created_at DESC`).all<any>()
  return result.results || []
})
