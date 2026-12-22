import { db, logAdmin } from '../../../utils/db'
import { assertSameOrigin, requireAdmin } from '../../../utils/auth'
export default defineEventHandler(async (event) => {
  assertSameOrigin(event)
  const admin = await requireAdmin(event)
  const id = getRouterParam(event,'id')!
  await db(event).prepare('DELETE FROM resources WHERE id=?').bind(id).run()
  await logAdmin(event, admin.id,'resource.delete','resource',id,'删除资源')
  return {ok:true}
})
