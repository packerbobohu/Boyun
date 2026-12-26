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

  const target = await db(event).prepare(
    'SELECT id, role, status FROM users WHERE id = ?'
  ).bind(id).first<any>()
  if (!target) throw createError({ statusCode: 404, statusMessage: '用户不存在' })

  if (target.role === 'admin' && target.status === 'active' && (role !== 'admin' || status !== 'active')) {
    const activeAdmins = await db(event).prepare(
      "SELECT COUNT(*) AS total FROM users WHERE role='admin' AND status='active'"
    ).first<any>()
    if (Number(activeAdmins?.total || 0) <= 1) {
      throw createError({ statusCode: 409, statusMessage: '系统至少需要保留一名正常状态的管理员' })
    }
  }

  const result = await db(event).prepare(
    'UPDATE users SET role=?, status=?, updated_at=CURRENT_TIMESTAMP WHERE id=?'
  ).bind(role, status, id).run()
  if (!result.meta.changes) throw createError({ statusCode: 404, statusMessage: '用户不存在' })

  await logAdmin(event, admin.id, 'user.update', 'user', id, `${role}/${status}`)
  return { ok: true }
})
