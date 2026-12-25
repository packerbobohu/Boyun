import { db, logAdmin } from '../../../utils/db'
import { assertSameOrigin, requireAdmin } from '../../../utils/auth'

export default defineEventHandler(async (event) => {
  assertSameOrigin(event)
  const admin = await requireAdmin(event)
  const id = getRouterParam(event, 'id') || ''
  const page = await db(event).prepare('SELECT title FROM hidden_pages WHERE id = ?').bind(id).first<any>()
  if (!page) throw createError({ statusCode: 404, statusMessage: '隐藏页面不存在' })
  await db(event).prepare('DELETE FROM hidden_pages WHERE id = ?').bind(id).run()
  await logAdmin(event, admin.id, 'hidden_page.delete', 'hidden_page', id, page.title)
  return { ok: true }
})
