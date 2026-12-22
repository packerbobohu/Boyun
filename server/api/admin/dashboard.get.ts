import { db } from '../../utils/db'
import { requireAdmin } from '../../utils/auth'
export default defineEventHandler(async (event) => {
  await requireAdmin(event)
  const [users, resources, published, favorites] = await Promise.all([
    db(event).prepare('SELECT COUNT(*) n FROM users').first<any>(),
    db(event).prepare('SELECT COUNT(*) n FROM resources').first<any>(),
    db(event).prepare("SELECT COUNT(*) n FROM resources WHERE status='published'").first<any>(),
    db(event).prepare('SELECT COUNT(*) n FROM favorites').first<any>()
  ])
  return { users: users?.n || 0, resources: resources?.n || 0, published: published?.n || 0, favorites: favorites?.n || 0 }
})
