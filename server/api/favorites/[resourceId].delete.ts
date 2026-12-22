import { db } from '../../utils/db'
import { assertSameOrigin, requireUser } from '../../utils/auth'
export default defineEventHandler(async (event) => {
  assertSameOrigin(event)
  const user = await requireUser(event)
  await db(event).prepare('DELETE FROM favorites WHERE user_id=? AND resource_id=?')
    .bind(user.id,getRouterParam(event,'resourceId')).run()
  return { ok: true }
})
