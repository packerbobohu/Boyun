import { nanoid } from 'nanoid'
import { db } from '../../utils/db'
import { assertSameOrigin, createSession, hashPassword } from '../../utils/auth'

export default defineEventHandler(async (event) => {
  assertSameOrigin()
  const body = await readBody(event)
  const email = String(body.email || '').trim().toLowerCase()
  const username = String(body.username || '').trim()
  const password = String(body.password || '')
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw createError({ statusCode: 400, statusMessage: '邮箱格式不正确' })
  if (username.length < 2 || username.length > 30) throw createError({ statusCode: 400, statusMessage: '用户名长度应为 2–30 个字符' })
  const exists = await db().prepare('SELECT id FROM users WHERE email=?').bind(email).first()
  if (exists) throw createError({ statusCode: 409, statusMessage: '该邮箱已注册' })
  const id = nanoid()
  const passwordHash = await hashPassword(password)
  await db().prepare('INSERT INTO users(id,email,username,password_hash) VALUES(?,?,?,?)')
    .bind(id, email, username, passwordHash).run()
  await createSession(id)
  return { ok: true }
})
