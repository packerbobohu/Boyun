
import type { H3Event } from 'h3'

export function db(event: H3Event): D1Database {
  const database = (event.context.cloudflare as any)?.env?.DB

  if (!database) {
    throw createError({
      statusCode: 503,
      statusMessage: 'D1 数据库未绑定，请检查 Cloudflare DB 配置'
    })
  }

  return database as D1Database
}

export function bucket(event: H3Event) {
  const storage = (event.context.cloudflare as any)?.env?.BUCKET

  if (!storage) {
    throw createError({
      statusCode: 503,
      statusMessage: 'R2 存储桶未绑定'
    })
  }

  return storage
}

export async function logAdmin(
  event: H3Event,
  adminId: string,
  action: string,
  targetType = '',
  targetId = '',
  detail = ''
) {
  const ip = getRequestHeader(event, 'cf-connecting-ip') || ''

  // Audit logging must never turn a successfully committed business mutation
  // into an apparent API failure (which would cause clients to retry it).
  try {
    await db(event).prepare(
      `INSERT INTO admin_logs
      (id, admin_id, action, target_type, target_id, detail, ip)
      VALUES (?, ?, ?, ?, ?, ?, ?)`
    ).bind(
      crypto.randomUUID(),
      adminId,
      action,
      targetType,
      targetId,
      detail.slice(0, 1000),
      ip
    ).run()
  } catch (error) {
    console.error('[admin-log] Failed to write audit record', error)
  }
}
