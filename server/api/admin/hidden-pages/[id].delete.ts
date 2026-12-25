import { db, logAdmin } from '../../../utils/db'
import { assertSameOrigin, requireAdmin } from '../../../utils/auth'

export default defineEventHandler(async (event) => {
  assertSameOrigin(event)
  const admin = await requireAdmin(event)
  const id = getRouterParam(event, 'id') || ''
  const page = await db(event).prepare('SELECT title FROM hidden_pages WHERE id = ?').bind(id).first<any>()
  if (!page) throw createError({ statusCode: 404, statusMessage: '隐藏页面不存在' })
  // Keep associated resource records, but make them drafts before removing the page association.
  await db(event).batch([
    db(event).prepare(`UPDATE resources SET status='draft',updated_at=CURRENT_TIMESTAMP WHERE id IN (SELECT resource_id FROM hidden_page_resources WHERE hidden_page_id=?)`).bind(id),
    db(event).prepare('DELETE FROM hidden_pages WHERE id = ?').bind(id)
  ])
  await logAdmin(event, admin.id, 'hidden_page.delete', 'hidden_page', id, page.title)
  return { ok: true }
})
