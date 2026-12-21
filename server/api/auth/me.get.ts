import { currentUser } from '../../utils/auth'
export default defineEventHandler(async () => ({ user: await currentUser() }))
