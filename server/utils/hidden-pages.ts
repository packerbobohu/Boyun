import type { H3Event } from 'h3'
import { db } from './db'

export async function sha256(value: string) {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(value))
  return Array.from(new Uint8Array(digest)).map(v => v.toString(16).padStart(2, '0')).join('')
}

export async function hiddenPageCookieName(slug: string) {
  return `rp_hidden_${(await sha256(slug)).slice(0, 16)}`
}

export async function getHiddenPage(event: H3Event, slug: string, publishedOnly = true) {
  const normalized = String(slug || '').trim()
  if (!/^[\p{L}\p{N}][\p{L}\p{N}_-]{0,79}$/u.test(normalized)) {
    throw createError({ statusCode: 404, statusMessage: '隐藏页面不存在' })
  }
  const page = await db(event).prepare(`SELECT id,title,slug,content,password_hash,status FROM hidden_pages WHERE slug = ? ${publishedOnly ? "AND status = 'published'" : ''} LIMIT 1`).bind(normalized).first<any>()
  if (!page) throw createError({ statusCode: 404, statusMessage: '隐藏页面不存在或尚未发布' })
  return page
}

export async function requireHiddenPageSession(event: H3Event, page: any) {
  const cookieName = await hiddenPageCookieName(page.slug)
  const token = getCookie(event, cookieName)
  if (!token) throw createError({ statusCode: 401, statusMessage: '请先输入访问密码' })
  const tokenHash = await sha256(token)
  const session = await db(event).prepare(`SELECT id FROM hidden_page_sessions WHERE page_id = ? AND token_hash = ? AND expires_at > ? LIMIT 1`)
    .bind(page.id, tokenHash, new Date().toISOString()).first()
  if (!session) {
    deleteCookie(event, cookieName, { path: `/api/hidden-pages/${encodeURIComponent(page.slug)}` })
    throw createError({ statusCode: 401, statusMessage: '访问凭证已失效，请重新输入密码' })
  }
}
