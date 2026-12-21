import { db } from '../../utils/db'
import { assertSameOrigin, createSession, verifyPassword } from '../../utils/auth'

export default defineEventHandler(async (event) => {
  assertSameOrigin()
  const body = await readBody(event)
  const email = String(body.email || '').trim().toLowerCase()
  const password = String(body.password || '')
  const user = await db().prepare('SELECT id,password_hash,status FROM users WHERE email=?').bind(email).first<any>()
  if (!user || user.status !== 'active' || !(await verifyPassword(password, user.password_hash))) {
    throw createError({ statusCode: 401, statusMessage: '邮箱或密码错误' })
  }
  await createSession(user.id)
  return { ok: true }
})
