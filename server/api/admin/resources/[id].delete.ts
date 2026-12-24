import { db, logAdmin } from '../../../utils/db'
import { assertSameOrigin, requireAdmin } from '../../../utils/auth'

export default defineEventHandler(async (event) => {
  assertSameOrigin(event)
  const admin = await requireAdmin(event)
  const id = getRouterParam(event, 'id')
  if (!id) throw createError({ statusCode: 400, statusMessage: '资源 ID 缺失' })
  const result = await db(event).prepare('DELETE FROM resources WHERE id=?').bind(id).run()
  if (!result.meta.changes) throw createError({ statusCode: 404, statusMessage: '资源不存在' })
  await logAdmin(event, admin.id, 'resource.delete', 'resource', id, '删除资源')
  return { ok: true }
})
