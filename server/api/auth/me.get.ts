
import { currentUser } from '../../utils/auth'

export default defineEventHandler(async (event) => {
  return {
    user: await currentUser(event)
  }
})
