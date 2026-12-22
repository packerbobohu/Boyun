import { nanoid } from 'nanoid'
import { db, logAdmin } from '../../../utils/db'
import { assertSameOrigin, requireAdmin } from '../../../utils/auth'
export default defineEventHandler(async (event) => {
  assertSameOrigin(event); const admin=await requireAdmin(event); const b=await readBody(event)
  const name=String(b.name||'').trim(), slug=String(b.slug||'').trim()
  if(!name||!slug) throw createError({statusCode:400,statusMessage:'分类名称和 slug 必填'})
  const id=nanoid()
  await db(event).prepare('INSERT INTO categories(id,name,slug,description,sort_order,is_active) VALUES(?,?,?,?,?,?)')
    .bind(id,name,slug,String(b.description||''),Number(b.sort_order||0),b.is_active===false?0:1).run()
  await logAdmin(event, admin.id,'category.create','category',id,name)
  return {ok:true,id}
})
