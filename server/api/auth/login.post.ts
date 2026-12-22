
import { db } from '../../utils/db'
import {
  assertSameOrigin,
  createSession,
  verifyPassword
} from '../../utils/auth'

export default defineEventHandler(async (event) => {
  assertSameOrigin(event)

  const body = await readBody(event)

  const email = String(body?.email || '').trim().toLowerCase()
  const password = String(body?.password || '')

  if (!email || !password) {
    throw createError({
      statusCode: 400,
      statusMessage: '请输入邮箱和密码'
    })
  }

  const user = await db(event).prepare(`
    SELECT id, password_hash, status
    FROM users
    WHERE email = ?
    LIMIT 1
  `).bind(email).first<any>()

  if (
    !user ||
    user.status !== 'active' ||
    !(await verifyPassword(password, user.password_hash))
  ) {
    throw createError({
      statusCode: 401,
      statusMessage: '邮箱或密码错误'
    })
  }

  await createSession(event, user.id)

  return {
    ok: true,
    message: '登录成功'
  }
})
