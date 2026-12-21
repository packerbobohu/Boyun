export function db() {
  const event = useEvent()
  const database = (event.context.cloudflare as any)?.env?.DB
  if (!database) throw createError({ statusCode: 503, statusMessage: 'D1 数据库未绑定，请检查 wrangler.jsonc' })
  return database as D1Database
}

export function bucket() {
  const event = useEvent()
  const storage = (event.context.cloudflare as any)?.env?.BUCKET
  if (!storage) throw createError({ statusCode: 503, statusMessage: 'R2 存储桶未绑定' })
  return storage
}

export async function logAdmin(adminId: string, action: string, targetType = '', targetId = '', detail = '') {
  const event = useEvent()
  const ip = getRequestHeader(event, 'cf-connecting-ip') || ''
  await db().prepare(
    'INSERT INTO admin_logs(id,admin_id,action,target_type,target_id,detail,ip) VALUES(?,?,?,?,?,?,?)'
  ).bind(crypto.randomUUID(), adminId, action, targetType, targetId, detail.slice(0, 1000), ip).run()
}
