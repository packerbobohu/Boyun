import { db, logAdmin } from '../../../utils/db'
import { assertSameOrigin, requireAdmin } from '../../../utils/auth'
export default defineEventHandler(async (event) => {
  assertSameOrigin(event); const admin=await requireAdmin(event); const body=await readBody(event)
  const allowed=['site_name','site_description','announcement']
  for(const key of allowed) if(body[key]!==undefined) await db(event).prepare('INSERT INTO site_settings(key,value,updated_at) VALUES(?,?,CURRENT_TIMESTAMP) ON CONFLICT(key) DO UPDATE SET value=excluded.value,updated_at=CURRENT_TIMESTAMP').bind(key,String(body[key]).slice(0,500)).run()
  await logAdmin(event, admin.id,'settings.update','settings','','更新站点设置')
  return {ok:true}
})
