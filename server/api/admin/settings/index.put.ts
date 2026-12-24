import { db, logAdmin } from '../../../utils/db'
import { assertSameOrigin, requireAdmin } from '../../../utils/auth'

export default defineEventHandler(async (event) => {
  assertSameOrigin(event)
  const admin = await requireAdmin(event)
  const body = await readBody(event)
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    throw createError({ statusCode: 400, statusMessage: '设置数据格式不正确' })
  }

  const allowed = ['site_name', 'site_description', 'announcement']
  const statements = allowed
    .filter(key => body[key] !== undefined)
    .map(key => db(event).prepare(`
      INSERT INTO site_settings(key, value, updated_at) VALUES(?, ?, CURRENT_TIMESTAMP)
      ON CONFLICT(key) DO UPDATE SET value=excluded.value, updated_at=CURRENT_TIMESTAMP
    `).bind(key, String(body[key]).slice(0, 500)))

  if (statements.length) await db(event).batch(statements)
  await logAdmin(event, admin.id, 'settings.update', 'settings', '', `更新 ${statements.length} 项站点设置`)
  return { ok: true, saved: statements.length }
})
