import { db } from '../../../utils/db'
import { requireAdmin } from '../../../utils/auth'
export default defineEventHandler(async (event) => { await requireAdmin(event); const {results}=await db(event).prepare('SELECT key,value FROM site_settings ORDER BY key').all(); return results })
