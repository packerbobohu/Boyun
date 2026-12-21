import { db, logAdmin } from '../../../utils/db'
import { assertSameOrigin, requireAdmin } from '../../../utils/auth'
export default defineEventHandler(async (event) => {
  assertSameOrigin()
  const admin = await requireAdmin()
  const id = getRouterParam(event,'id')!
  await db().prepare('DELETE FROM resources WHERE id=?').bind(id).run()
  await logAdmin(admin.id,'resource.delete','resource',id,'删除资源')
  return {ok:true}
})
