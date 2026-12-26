import { db, logAdmin } from '../../utils/db'
import { assertSameOrigin, requireAdmin } from '../../utils/auth'

export default defineEventHandler(async (event) => {
  assertSameOrigin(event)
  const admin = await requireAdmin(event)
  const id = getRouterParam(event, 'id')!
  const body = await readBody(event)
  if (id === admin.id && (body.role !== 'admin' || body.status === 'disabled')) {
    throw createError({ statusCode: 400, statusMessage: '不能移除或禁用当前登录管理员的管理员权限' })
  }
  const role = body.role === 'admin' ? 'admin' : 'user'
  const status = body.status === 'disabled' ? 'disabled' : 'active'
  const result = await db(event).prepare(
    'UPDATE users SET role=?,status=?,updated_at=CURRENT_TIMESTAMP WHERE id=?'
  ).bind(role, status, id).run()
  if (!result.meta.changes) throw createError({ statusCode: 404, statusMessage: '用户不存在' })
  await logAdmin(event, admin.id, 'user.update', 'user', id, `${role}/${status}`)
  return { ok: true }
})
