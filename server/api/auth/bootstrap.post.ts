import { nanoid } from 'nanoid'
import { db } from '../../utils/db'
import { assertSameOrigin, createSession, hashPassword } from '../../utils/auth'

export default defineEventHandler(async (event) => {
  assertSameOrigin()
  const env = (event.context.cloudflare as any)?.env || {}
  const expected = env.BOOTSTRAP_SECRET
  const body = await readBody(event)
  if (!expected || !body.secret || body.secret !== expected) throw createError({ statusCode: 403, statusMessage: '初始化密钥错误或未配置' })
  const count = await db().prepare("SELECT COUNT(*) AS n FROM users WHERE role='admin'").first<any>()
  if (Number(count?.n || 0) > 0) throw createError({ statusCode: 409, statusMessage: '管理员已初始化，请勿重复执行' })
  const email = String(body.email || '').trim().toLowerCase()
  const username = String(body.username || '站点管理员').trim()
  const passwordHash = await hashPassword(String(body.password || ''))
  const id = nanoid()
  await db().prepare("INSERT INTO users(id,email,username,password_hash,role) VALUES(?,?,?,?, 'admin')")
    .bind(id, email, username, passwordHash).run()
  await createSession(id)
  return { ok: true, message: '管理员初始化成功。请立即从 Cloudflare 环境变量中移除 BOOTSTRAP_SECRET。' }
})
