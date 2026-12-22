import { db, logAdmin } from '../../../utils/db'
import { assertSameOrigin, requireAdmin } from '../../../utils/auth'
export default defineEventHandler(async (event) => {
  assertSameOrigin(event); const admin=await requireAdmin(event); const id=getRouterParam(event,'id')!; const b=await readBody(event)
  if(id===admin.id && b.status==='disabled') throw createError({statusCode:400,statusMessage:'不能禁用当前登录管理员'})
  const role=b.role==='admin'?'admin':'user', status=b.status==='disabled'?'disabled':'active'
  await db(event).prepare('UPDATE users SET role=?,status=?,updated_at=CURRENT_TIMESTAMP WHERE id=?').bind(role,status,id).run()
  await logAdmin(event, admin.id,'user.update','user',id,`${role}/${status}`)
  return {ok:true}
})
