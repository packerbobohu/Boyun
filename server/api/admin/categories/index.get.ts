import { db } from '../../../utils/db'
import { requireAdmin } from '../../../utils/auth'
export default defineEventHandler(async (event) => { await requireAdmin(event); const {results}=await db(event).prepare('SELECT * FROM categories ORDER BY sort_order').all(); return results })
