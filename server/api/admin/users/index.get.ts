import { db } from '../../../utils/db'
import { requireAdmin } from '../../../utils/auth'
export default defineEventHandler(async (event) => {
  await requireAdmin(event)
  const {results}=await db(event).prepare('SELECT id,email,username,role,status,created_at FROM users ORDER BY created_at DESC LIMIT 500').all()
  return results
})
