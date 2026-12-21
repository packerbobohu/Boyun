import { db } from '../../utils/db'
import { requireAdmin } from '../../utils/auth'
export default defineEventHandler(async () => {
  await requireAdmin()
  const {results}=await db().prepare('SELECT l.*,u.username FROM admin_logs l LEFT JOIN users u ON u.id=l.admin_id ORDER BY l.created_at DESC LIMIT 200').all()
  return results
})
