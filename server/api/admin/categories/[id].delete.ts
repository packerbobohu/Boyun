import { db, logAdmin } from '../../../utils/db'
import { assertSameOrigin, requireAdmin } from '../../../utils/auth'
export default defineEventHandler(async (event) => {
  assertSameOrigin(); const admin=await requireAdmin(); const id=getRouterParam(event,'id')!
  await db().prepare('DELETE FROM categories WHERE id=?').bind(id).run()
  await logAdmin(admin.id,'category.delete','category',id,'删除分类')
  return {ok:true}
})
