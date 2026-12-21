import { db } from '../../../utils/db'
import { requireAdmin } from '../../../utils/auth'
export default defineEventHandler(async () => { await requireAdmin(); const {results}=await db().prepare('SELECT * FROM categories ORDER BY sort_order').all(); return results })
