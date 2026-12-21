import { db } from '../../utils/db'
import { assertSameOrigin, requireUser } from '../../utils/auth'
export default defineEventHandler(async (event) => {
  assertSameOrigin()
  const user = await requireUser()
  await db().prepare('DELETE FROM favorites WHERE user_id=? AND resource_id=?')
    .bind(user.id,getRouterParam(event,'resourceId')).run()
  return { ok: true }
})
