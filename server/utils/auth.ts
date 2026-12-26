
import type { H3Event } from 'h3'
import { nanoid } from 'nanoid'
import bcrypt from 'bcryptjs'
import { db } from './db'

const COOKIE = 'rp_session'
const SESSION_DAYS = 14

async function hashToken(token: string): Promise<string> {
  const buffer = await crypto.subtle.digest(
    'SHA-256',
    new TextEncoder().encode(token)
  )

  return Array.from(new Uint8Array(buffer))
    .map(x => x.toString(16).padStart(2, '0'))
    .join('')
}

export async function hashPassword(password: string) {
  const byteLength = new TextEncoder().encode(password).byteLength
  if (password.length < 10 || byteLength > 72) {
    throw createError({
      statusCode: 400,
      statusMessage: '密码至少 10 个字符，且 UTF-8 编码不能超过 72 字节'
    })
  }

  return bcrypt.hash(password, 12)
}

export async function verifyPassword(password: string, hash: string) {
  if (!password || !hash) return false
  return bcrypt.compare(password, hash)
}

export async function createSession(event: H3Event, userId: string) {
  const token = nanoid(48)
  const tokenHash = await hashToken(token)

  const expires = new Date(
    Date.now() + SESSION_DAYS * 86400000
  ).toISOString()

  // Opportunistic cleanup keeps the sessions table bounded without a scheduled job.
  await db(event).prepare('DELETE FROM sessions WHERE expires_at <= ?')
    .bind(new Date().toISOString()).run()

  await db(event).prepare(
    `INSERT INTO sessions
    (id, user_id, token_hash, expires_at)
    VALUES (?, ?, ?, ?)`
  ).bind(
    crypto.randomUUID(),
    userId,
    tokenHash,
    expires
  ).run()

  setCookie(event, COOKIE, token, {
    httpOnly: true,
    secure: getRequestURL(event).protocol === 'https:',
    sameSite: 'lax',
    path: '/',
    maxAge: SESSION_DAYS * 86400
  })
}

export async function currentUser(event: H3Event) {
  const token = getCookie(event, COOKIE)

  if (!token) return null

  const tokenHash = await hashToken(token)

  const row = await db(event).prepare(`
    SELECT
      u.id,
      u.email,
      u.username,
      u.role,
      u.status
    FROM sessions s
    JOIN users u ON u.id = s.user_id
    WHERE s.token_hash = ?
      AND s.expires_at > ?
    LIMIT 1
  `).bind(
    tokenHash,
    new Date().toISOString()
  ).first<any>()

  if (!row || row.status !== 'active') return null

  return row
}

export async function requireUser(event: H3Event) {
  const user = await currentUser(event)

  if (!user) {
    throw createError({
      statusCode: 401,
      statusMessage: '请先登录'
    })
  }

  return user
}

export async function requireAdmin(event: H3Event) {
  const user = await requireUser(event)

  if (user.role !== 'admin') {
    throw createError({
      statusCode: 403,
      statusMessage: '无管理员权限'
    })
  }

  return user
}

export function assertSameOrigin(event: H3Event) {
  const origin = getRequestHeader(event, 'origin')
  const host = getRequestHeader(event, 'host')

  if (!origin || !host) {
    throw createError({
      statusCode: 403,
      statusMessage: '缺少请求来源信息'
    })
  }

  let parsed: URL

  try {
    parsed = new URL(origin)
  } catch {
    throw createError({
      statusCode: 403,
      statusMessage: '非法请求来源'
    })
  }

  const isLocalHost = /^(localhost|127\.0\.0\.1)(:\d+)?$/i.test(host)
  const expectedProtocol = isLocalHost ? 'http:' : 'https:'

  if (
    parsed.protocol !== expectedProtocol ||
    parsed.host.toLowerCase() !== host.toLowerCase()
  ) {
    throw createError({
      statusCode: 403,
      statusMessage: '跨站请求已拦截'
    })
  }
}

export async function destroySession(event: H3Event) {
  const token = getCookie(event, COOKIE)

  if (token) {
    const tokenHash = await hashToken(token)

    await db(event).prepare(
      'DELETE FROM sessions WHERE token_hash = ?'
    ).bind(tokenHash).run()
  }

  deleteCookie(event, COOKIE, { path: '/' })
}
