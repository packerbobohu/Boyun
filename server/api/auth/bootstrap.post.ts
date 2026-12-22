
import { nanoid } from 'nanoid'
import { db } from '../../utils/db'
import {
  assertSameOrigin,
  createSession,
  hashPassword
} from '../../utils/auth'

export default defineEventHandler(async (event) => {
  assertSameOrigin(event)

  const env = (event.context.cloudflare as any)?.env || {}
  const expected = env.BOOTSTRAP_SECRET

  if (!expected) {
    throw createError({
      statusCode: 503,
      statusMessage: '管理员初始化密钥尚未配置'
    })
  }

  const body = await readBody(event)

  if (!body || body.secret !== expected) {
    throw createError({
      statusCode: 403,
      statusMessage: '初始化密钥错误'
    })
  }

  const email = String(body.email || '').trim().toLowerCase()
  const username = String(body.username || '站点管理员').trim()
  const password = String(body.password || '')

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw createError({
      statusCode: 400,
      statusMessage: '管理员邮箱格式不正确'
    })
  }

  if (username.length < 2 || username.length > 30) {
    throw createError({
      statusCode: 400,
      statusMessage: '管理员用户名长度应为 2–30 个字符'
    })
  }

  const passwordHash = await hashPassword(password)
  const id = nanoid()
  const database = db(event)

  // 使用条件插入，避免并发请求创建多个管理员
  const result = await database.prepare(`
    INSERT INTO users (
      id,
      email,
      username,
      password_hash,
      role,
      status
    )
    SELECT ?, ?, ?, ?, 'admin', 'active'
    WHERE NOT EXISTS (
      SELECT 1 FROM users WHERE role = 'admin'
    )
  `).bind(
    id,
    email,
    username,
    passwordHash
  ).run()

  if (!result.success) {
    throw createError({
      statusCode: 500,
      statusMessage: '管理员账户创建失败'
    })
  }

  if (!result.meta.changes) {
    throw createError({
      statusCode: 409,
      statusMessage: '管理员已经初始化，不能重复创建'
    })
  }

  await createSession(event, id)

  return {
    ok: true,
    message: '管理员初始化成功'
  }
})
