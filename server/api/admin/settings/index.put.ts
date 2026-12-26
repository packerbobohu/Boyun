import { db, logAdmin } from '../../../utils/db'
import { assertSameOrigin, requireAdmin } from '../../../utils/auth'

export default defineEventHandler(async (event) => {
  assertSameOrigin(event)
  const admin = await requireAdmin(event)
  const body = await readBody(event)
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    throw createError({ statusCode: 400, statusMessage: '设置数据格式不正确' })
  }

  const allowed = ['site_name', 'site_description', 'announcement']
  const statements = allowed
    .filter(key => body[key] !== undefined)
    .map(key => db(event).prepare(`
      INSERT INTO site_settings(key, value, updated_at) VALUES(?, ?, CURRENT_TIMESTAMP)
      ON CONFLICT(key) DO UPDATE SET value=excluded.value, updated_at=CURRENT_TIMESTAMP
    `).bind(key, String(body[key]).slice(0, 500)))

  if (body.social_links !== undefined) {
    if (!Array.isArray(body.social_links) || body.social_links.length > 30) {
      throw createError({ statusCode: 400, statusMessage: '社交平台数据格式不正确，最多添加 30 个入口' })
    }
    const links = body.social_links.map((item: any, index: number) => {
      const name = String(item?.name || item?.platform || '').trim().slice(0, 40)
      const platform = String(item?.platform || name).trim().slice(0, 40)
      const url = String(item?.url || '').trim()
      const icon = String(item?.icon || 'custom').trim().slice(0, 24)
      const iconUrl = String(item?.icon_url || '').trim()
      if (!name || !platform) throw createError({ statusCode: 400, statusMessage: `第 ${index + 1} 个社交入口缺少平台名称` })
      if (url) {
        try {
          const parsed = new URL(url)
          if (!['http:', 'https:'].includes(parsed.protocol)) throw new Error('protocol')
        } catch { throw createError({ statusCode: 400, statusMessage: `第 ${index + 1} 个社交入口主页链接无效，请填写 http 或 https 地址` }) }
      }
      if (iconUrl) {
        try {
          const parsed = new URL(iconUrl)
          if (!['http:', 'https:'].includes(parsed.protocol)) throw new Error('protocol')
        } catch { throw createError({ statusCode: 400, statusMessage: `第 ${index + 1} 个社交入口图标地址无效` }) }
      }
      return { name, platform, url, icon, icon_url: iconUrl, enabled: item?.enabled !== false, sort_order: Number.isFinite(Number(item?.sort_order)) ? Number(item.sort_order) : index }
    })
    statements.push(db(event).prepare(`
      INSERT INTO site_settings(key, value, updated_at) VALUES('social_links', ?, CURRENT_TIMESTAMP)
      ON CONFLICT(key) DO UPDATE SET value=excluded.value, updated_at=CURRENT_TIMESTAMP
    `).bind(JSON.stringify(links)))
  }

  if (statements.length) await db(event).batch(statements)
  await logAdmin(event, admin.id, 'settings.update', 'settings', '', `更新 ${statements.length} 项站点设置`)
  return { ok: true, saved: statements.length }
})
