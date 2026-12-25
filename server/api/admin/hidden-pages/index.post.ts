import { nanoid } from 'nanoid'
import { db, logAdmin } from '../../../utils/db'
import { assertSameOrigin, hashPassword, requireAdmin } from '../../../utils/auth'

function validSlug(value: string) { return /^[\p{L}\p{N}][\p{L}\p{N}_-]{0,79}$/u.test(value) }

export default defineEventHandler(async (event) => {
  assertSameOrigin(event)
  const admin = await requireAdmin(event)
  const body = await readBody(event)
  const title = String(body?.title || '').trim()
  const slug = String(body?.slug || '').trim()
  const content = String(body?.content || '')
  const password = String(body?.password || '')
  const status = body?.status === 'draft' ? 'draft' : 'published'
  if (!title || title.length > 120) throw createError({ statusCode: 400, statusMessage: '标题不能为空且不能超过 120 个字符' })
  if (!validSlug(slug)) throw createError({ statusCode: 400, statusMessage: '访问路径仅允许中文、字母、数字、下划线和连字符，长度不超过 80' })
  if (!content.trim() || content.length > 100000) throw createError({ statusCode: 400, statusMessage: '页面内容不能为空或超过 100000 个字符' })
  const passwordHash = await hashPassword(password)
  const id = nanoid()
  try {
    await db(event).prepare(`INSERT INTO hidden_pages(id,title,slug,content,password_hash,status,created_by) VALUES(?,?,?,?,?,?,?)`)
      .bind(id, title, slug, content, passwordHash, status, admin.id).run()
  } catch (error: any) {
    if (String(error?.message || '').toLowerCase().includes('unique')) throw createError({ statusCode: 409, statusMessage: '该访问路径已经存在' })
    throw error
  }
  await logAdmin(event, admin.id, 'hidden_page.create', 'hidden_page', id, title)
  return { ok: true, id, slug }
})
