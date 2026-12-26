import { db } from '../utils/db'

// Public footer data: expose only enabled entries with a valid destination.
export default defineEventHandler(async (event) => {
  const row = await db(event).prepare("SELECT value FROM site_settings WHERE key = 'social_links' LIMIT 1").first<{ value: string }>()
  if (!row?.value) return []
  try {
    const links = JSON.parse(row.value)
    if (!Array.isArray(links)) return []
    return links
      .filter((item: any) => item?.enabled !== false && typeof item?.url === 'string' && /^https?:\/\//i.test(item.url))
      .sort((a: any, b: any) => Number(a.sort_order || 0) - Number(b.sort_order || 0))
      .map((item: any) => ({
        name: String(item.name || item.platform || '').slice(0, 40),
        platform: String(item.platform || item.name || '').slice(0, 40),
        url: item.url,
        icon: String(item.icon || 'custom').slice(0, 24),
        icon_url: typeof item.icon_url === 'string' && /^https?:\/\//i.test(item.icon_url) ? item.icon_url : ''
      }))
  } catch {
    return []
  }
})
