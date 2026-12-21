import { db } from '../../../utils/db'
import { requireAdmin } from '../../../utils/auth'
export default defineEventHandler(async () => { await requireAdmin(); const {results}=await db().prepare('SELECT key,value FROM site_settings ORDER BY key').all(); return results })
