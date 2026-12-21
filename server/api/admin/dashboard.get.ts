import { db } from '../../utils/db'
import { requireAdmin } from '../../utils/auth'
export default defineEventHandler(async () => {
  await requireAdmin()
  const [users, resources, published, favorites] = await Promise.all([
    db().prepare('SELECT COUNT(*) n FROM users').first<any>(),
    db().prepare('SELECT COUNT(*) n FROM resources').first<any>(),
    db().prepare("SELECT COUNT(*) n FROM resources WHERE status='published'").first<any>(),
    db().prepare('SELECT COUNT(*) n FROM favorites').first<any>()
  ])
  return { users: users?.n || 0, resources: resources?.n || 0, published: published?.n || 0, favorites: favorites?.n || 0 }
})
