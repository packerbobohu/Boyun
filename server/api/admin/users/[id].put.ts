import { db, logAdmin } from '../../../utils/db'
import { assertSameOrigin, requireAdmin } from '../../../utils/auth'

export default defineEventHandler(async (event) => {
  assertSameOrigin(event)
  const admin = await requireAdmin(event)
  const id = getRouterParam(event, 'id')
  if (!id) throw createError({ statusCode: 400, statusMessage: '用户 ID 缺失' })
  const body = await readBody(event)
  const role = body?.role === 'admin' ? 'admin' : 'user'
  const status = body?.status === 'disabled' ? 'disabled' : 'active'

  if (id === admin.id && (role !== 'admin' || status !== 'active')) {
    throw createError({ statusCode: 400, statusMessage: '不能移除或禁用当前登录管理员的管理员权限' })
  }

  const result = await db(event).prepare(
    'UPDATE users SET role=?, status=?, updated_at=CURRENT_TIMESTAMP WHERE id=?'
  ).bind(role, status, id).run()
  if (!result.meta.changes) throw createError({ statusCode: 404, statusMessage: '用户不存在' })

  await logAdmin(event, admin.id, 'user.update', 'user', id, `${role}/${status}`)
  return { ok: true }
})
