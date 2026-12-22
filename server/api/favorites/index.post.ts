import { db } from '../../utils/db'
import { assertSameOrigin, requireUser } from '../../utils/auth'
export default defineEventHandler(async (event) => {
  assertSameOrigin(event)
  const user = await requireUser(event)
  const body = await readBody(event)
  const resourceId = String(body.resourceId || '')
  const exists = await db(event).prepare("SELECT id FROM resources WHERE id=? AND status='published'").bind(resourceId).first()
  if (!exists) throw createError({ statusCode: 404, statusMessage: '资源不存在' })
  await db(event).prepare('INSERT OR IGNORE INTO favorites(user_id,resource_id) VALUES(?,?)').bind(user.id,resourceId).run()
  return { ok: true }
})
