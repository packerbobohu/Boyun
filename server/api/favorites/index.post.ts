import { db } from '../../utils/db'
import { assertSameOrigin, requireUser } from '../../utils/auth'
export default defineEventHandler(async (event) => {
  assertSameOrigin(event)
  const user = await requireUser(event)
  const body = await readBody(event)
  const resourceId = String(body.resourceId || '')
  if (!resourceId || resourceId.length > 128) {
    throw createError({ statusCode: 400, statusMessage: '资源标识无效' })
  }
  const exists = await db(event).prepare(`
    SELECT r.id FROM resources r
    WHERE r.id = ? AND r.status = 'published'
      AND NOT EXISTS (
        SELECT 1 FROM hidden_page_resources hpr WHERE hpr.resource_id = r.id
      )
  `).bind(resourceId).first()
  if (!exists) throw createError({ statusCode: 404, statusMessage: '资源不存在' })
  await db(event).prepare('INSERT OR IGNORE INTO favorites(user_id,resource_id) VALUES(?,?)').bind(user.id,resourceId).run()
  return { ok: true }
})
