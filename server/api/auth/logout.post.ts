import { assertSameOrigin, destroySession } from '../../utils/auth'
export default defineEventHandler(async () => {
  assertSameOrigin()
  await destroySession()
  return { ok: true }
})
