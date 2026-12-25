import { db, logAdmin } from '../../../../../utils/db'
import { assertSameOrigin, requireAdmin } from '../../../../../utils/auth'

export default defineEventHandler(async (event) => {
  assertSameOrigin(event)
  const admin = await requireAdmin(event)
  const pageId = getRouterParam(event, 'id') || ''
  const resourceId = getRouterParam(event, 'resourceId') || ''
  const resource = await db(event).prepare(`
    SELECT r.title FROM resources r
    INNER JOIN hidden_page_resources hpr ON hpr.resource_id=r.id
    WHERE hpr.hidden_page_id=? AND r.id=?
  `).bind(pageId, resourceId).first<any>()
  if (!resource) throw createError({ statusCode: 404, statusMessage: '该资源不属于当前隐藏页面' })
  // Detach safely: keep the resource record but return it to draft so it is not exposed publicly.
  await db(event).batch([
    db(event).prepare('UPDATE resources SET status=\'draft\',updated_at=CURRENT_TIMESTAMP WHERE id=?').bind(resourceId),
    db(event).prepare('DELETE FROM hidden_page_resources WHERE hidden_page_id=? AND resource_id=?').bind(pageId, resourceId)
  ])
  await logAdmin(event, admin.id, 'hidden_page.resource.remove', 'resource', resourceId, resource.title)
  return { ok: true }
})
