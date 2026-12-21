import { db } from '../../utils/db'
import { assertSameOrigin, requireUser } from '../../utils/auth'
export default defineEventHandler(async (event) => {
  assertSameOrigin()
  const user = await requireUser()
  const body = await readBody(event)
  const resourceId = String(body.resourceId || '')
  const exists = await db().prepare("SELECT id FROM resources WHERE id=? AND status='published'").bind(resourceId).first()
  if (!exists) throw createError({ statusCode: 404, statusMessage: '资源不存在' })
  await db().prepare('INSERT OR IGNORE INTO favorites(user_id,resource_id) VALUES(?,?)').bind(user.id,resourceId).run()
  return { ok: true }
})
