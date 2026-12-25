import { db, logAdmin } from '../../../utils/db'
import { assertSameOrigin, hashPassword, requireAdmin } from '../../../utils/auth'

function validSlug(value: string) { return /^[\p{L}\p{N}][\p{L}\p{N}_-]{0,79}$/u.test(value) }

export default defineEventHandler(async (event) => {
  assertSameOrigin(event)
  const admin = await requireAdmin(event)
  const id = getRouterParam(event, 'id') || ''
  const body = await readBody(event)
  const title = String(body?.title || '').trim()
  const slug = String(body?.slug || '').trim()
  const content = String(body?.content || '')
  const status = body?.status === 'draft' ? 'draft' : 'published'
  if (!id) throw createError({ statusCode: 400, statusMessage: '缺少页面 ID' })
  if (!title || title.length > 120) throw createError({ statusCode: 400, statusMessage: '标题不能为空且不能超过 120 个字符' })
  if (!validSlug(slug)) throw createError({ statusCode: 400, statusMessage: '访问路径格式不正确' })
  if (!content.trim() || content.length > 100000) throw createError({ statusCode: 400, statusMessage: '页面内容不能为空或超过 100000 个字符' })
  const current = await db(event).prepare('SELECT id,slug FROM hidden_pages WHERE id = ?').bind(id).first<any>()
  if (!current) throw createError({ statusCode: 404, statusMessage: '隐藏页面不存在' })
  try {
    if (String(body?.password || '').trim()) {
      const passwordHash = await hashPassword(String(body.password))
      await db(event).prepare(`UPDATE hidden_pages SET title=?,slug=?,content=?,password_hash=?,status=?,updated_at=CURRENT_TIMESTAMP WHERE id=?`)
        .bind(title, slug, content, passwordHash, status, id).run()
    } else {
      await db(event).prepare(`UPDATE hidden_pages SET title=?,slug=?,content=?,status=?,updated_at=CURRENT_TIMESTAMP WHERE id=?`)
        .bind(title, slug, content, status, id).run()
    }
  } catch (error: any) {
    if (String(error?.message || '').toLowerCase().includes('unique')) throw createError({ statusCode: 409, statusMessage: '该访问路径已经存在' })
    throw error
  }
  await db(event).prepare('DELETE FROM hidden_page_sessions WHERE page_id = ?').bind(id).run()
  await logAdmin(event, admin.id, 'hidden_page.update', 'hidden_page', id, title)
  return { ok: true }
})
