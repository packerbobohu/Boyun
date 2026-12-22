import { db } from '../utils/db'
export default defineEventHandler(async (event) => {
  const { results } = await db(event).prepare('SELECT id,name,slug,description FROM categories WHERE is_active=1 ORDER BY sort_order,id').all()
  return results
})
