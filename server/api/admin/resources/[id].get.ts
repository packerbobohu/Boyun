import { db } from '../../../utils/db'
import { requireAdmin } from '../../../utils/auth'
export default defineEventHandler(async (event) => {
  await requireAdmin(event)
  const id = getRouterParam(event,'id')
  const item = await db(event).prepare('SELECT * FROM resources WHERE id=?').bind(id).first<any>()
  if (!item) throw createError({statusCode:404,statusMessage:'资源不存在'})
  const {results:links}=await db(event).prepare('SELECT platform,url,access_code,note,sort_order FROM resource_links WHERE resource_id=? ORDER BY sort_order').bind(id).all()
  return {...item,links}
})
