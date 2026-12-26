import { nanoid } from 'nanoid'
import { assertSameOrigin, verifyPassword } from '../../../utils/auth'
import { db } from '../../../utils/db'
import { getHiddenPage, hiddenPageCookieName, sha256 } from '../../../utils/hidden-pages'

export default defineEventHandler(async (event) => {
  assertSameOrigin(event)
  const slug = getRouterParam(event, 'slug', { decode: true }) || ''
  const page = await getHiddenPage(event, slug)
  const body = await readBody(event)
  const password = String(body?.password || '')
  if (!password || password.length > 72) throw createError({ statusCode: 400, statusMessage: '请输入正确的访问密码' })
  const ip = getRequestHeader(event, 'cf-connecting-ip') || getRequestHeader(event, 'x-forwarded-for')?.split(',')[0]?.trim() || 'unknown'
  const ipHash = await sha256(ip)
  const now = new Date()
  const attempt = await db(event).prepare('SELECT failures,window_started_at,blocked_until FROM hidden_page_attempts WHERE page_id=? AND ip_hash=?')
    .bind(page.id, ipHash).first<any>()
  if (attempt?.blocked_until && new Date(attempt.blocked_until).getTime() > now.getTime()) {
    throw createError({ statusCode: 429, statusMessage: '尝试次数过多，请 15 分钟后再试' })
  }
  const withinWindow = attempt && now.getTime() - new Date(attempt.window_started_at).getTime() < 15 * 60 * 1000
  const ok = await verifyPassword(password, page.password_hash)
  if (!ok) {
    const failures = withinWindow ? Number(attempt.failures || 0) + 1 : 1
    const blockedUntil = failures >= 8 ? new Date(now.getTime() + 15 * 60 * 1000).toISOString() : null
    await db(event).prepare(`INSERT INTO hidden_page_attempts(page_id,ip_hash,failures,window_started_at,blocked_until) VALUES(?,?,?,?,?) ON CONFLICT(page_id,ip_hash) DO UPDATE SET failures=excluded.failures,window_started_at=excluded.window_started_at,blocked_until=excluded.blocked_until`)
      .bind(page.id, ipHash, failures, withinWindow ? attempt.window_started_at : now.toISOString(), blockedUntil).run()
    throw createError({ statusCode: blockedUntil ? 429 : 401, statusMessage: blockedUntil ? '尝试次数过多，请 15 分钟后再试' : '访问密码错误' })
  }
  await db(event).prepare('DELETE FROM hidden_page_attempts WHERE page_id=? AND ip_hash=?').bind(page.id, ipHash).run()
  await db(event).prepare('DELETE FROM hidden_page_sessions WHERE page_id=? AND expires_at <= ?').bind(page.id, now.toISOString()).run()
  const token = nanoid(48)
  const tokenHash = await sha256(token)
  const expires = new Date(now.getTime() + 12 * 60 * 60 * 1000).toISOString()
  await db(event).prepare('INSERT INTO hidden_page_sessions(id,page_id,token_hash,expires_at) VALUES(?,?,?,?)')
    .bind(crypto.randomUUID(), page.id, tokenHash, expires).run()
  const cookieName = await hiddenPageCookieName(page.slug)
  setCookie(event, cookieName, token, { httpOnly: true, secure: getRequestURL(event).protocol === 'https:', sameSite: 'lax', path: `/api/hidden-pages/${encodeURIComponent(page.slug)}`, maxAge: 12 * 60 * 60 })
  return { ok: true }
})
