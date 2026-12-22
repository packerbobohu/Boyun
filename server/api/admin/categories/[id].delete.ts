import { db, logAdmin } from '../../../utils/db'
import { assertSameOrigin, requireAdmin } from '../../../utils/auth'
export default defineEventHandler(async (event) => {
  assertSameOrigin(event); const admin=await requireAdmin(event); const id=getRouterParam(event,'id')!
  await db(event).prepare('DELETE FROM categories WHERE id=?').bind(id).run()
  await logAdmin(event, admin.id,'category.delete','category',id,'删除分类')
  return {ok:true}
})
