import { nanoid } from 'nanoid'
import bcrypt from 'bcryptjs'
import { db } from './db'

const COOKIE = 'rp_session'
const SESSION_DAYS = 14

function hashToken(token: string) {
  return crypto.subtle.digest('SHA-256', new TextEncoder().encode(token))
    .then(buf => Array.from(new Uint8Array(buf)).map(x => x.toString(16).padStart(2, '0')).join(''))
}

export async function hashPassword(password: string) {
  if (password.length < 10 || password.length > 72) {
    throw createError({ statusCode: 400, statusMessage: '密码长度必须为 10–72 个字符' })
  }
  return bcrypt.hash(password, 12)
}

export async function verifyPassword(password: string, hash: string) {
  return bcrypt.compare(password, hash)
}

export async function createSession(userId: string) {
  const token = nanoid(48)
  const tokenHash = await hashToken(token)
  const expires = new Date(Date.now() + SESSION_DAYS * 86400000).toISOString()
  await db().prepare('INSERT INTO sessions(id,user_id,token_hash,expires_at) VALUES(?,?,?,?)')
    .bind(crypto.randomUUID(), userId, tokenHash, expires).run()
  setCookie(useEvent(), COOKIE, token, {
    httpOnly: true, secure: process.env.NODE_ENV !== 'development',
    sameSite: 'lax', path: '/', maxAge: SESSION_DAYS * 86400
  })
}

export async function currentUser() {
  const token = getCookie(useEvent(), COOKIE)
  if (!token) return null
  const tokenHash = await hashToken(token)
  const row = await db().prepare(`
    SELECT u.id,u.email,u.username,u.role,u.status
    FROM sessions s JOIN users u ON u.id=s.user_id
    WHERE s.token_hash=? AND s.expires_at>? LIMIT 1
  `).bind(tokenHash, new Date().toISOString()).first<any>()
  if (!row || row.status !== 'active') return null
  return row
}

export async function requireUser() {
  const user = await currentUser()
  if (!user) throw createError({ statusCode: 401, statusMessage: '请先登录' })
  return user
}

export async function requireAdmin() {
  const user = await requireUser()
  if (user.role !== 'admin') throw createError({ statusCode: 403, statusMessage: '无管理员权限' })
  return user
}

export function assertSameOrigin() {
  const event = useEvent()
  const origin = getRequestHeader(event, 'origin')
  const host = getRequestHeader(event, 'host')
  if (!origin || !host) throw createError({ statusCode: 403, statusMessage: '缺少请求来源信息' })
  let parsed: URL
  try { parsed = new URL(origin) } catch { throw createError({ statusCode: 403, statusMessage: '非法请求来源' }) }
  if (parsed.host !== host) throw createError({ statusCode: 403, statusMessage: '跨站请求已拦截' })
}

export async function destroySession() {
  const token = getCookie(useEvent(), COOKIE)
  if (token) {
    const tokenHash = await hashToken(token)
    await db().prepare('DELETE FROM sessions WHERE token_hash=?').bind(tokenHash).run()
  }
  deleteCookie(useEvent(), COOKIE, { path: '/' })
}
