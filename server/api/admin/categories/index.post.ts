import { nanoid } from 'nanoid'
import { db, logAdmin } from '../../../utils/db'
import { assertSameOrigin, requireAdmin } from '../../../utils/auth'

export default defineEventHandler(async (event) => {
  assertSameOrigin(event)
  const admin = await requireAdmin(event)
  const body = await readBody(event)
  const name = String(body?.name || '').trim()
  const slug = String(body?.slug || '').trim().toLowerCase()

  if (!name || !slug) throw createError({ statusCode: 400, statusMessage: '分类名称和 slug 必填' })
  if (name.length > 60 || !/^[a-z0-9-]{2,80}$/.test(slug)) {
    throw createError({ statusCode: 400, statusMessage: '分类名称不能超过 60 个字符，slug 仅允许 2–80 位小写字母、数字和连字符' })
  }

  const id = nanoid()
  try {
    await db(event).prepare(
      'INSERT INTO categories(id,name,slug,description,sort_order,is_active) VALUES(?,?,?,?,?,?)'
    ).bind(
      id, name, slug, String(body?.description || '').slice(0, 300),
      Number.isFinite(Number(body?.sort_order)) ? Number(body.sort_order) : 0,
      body?.is_active === false ? 0 : 1
    ).run()
  } catch (error: any) {
    if (String(error?.message || '').toLowerCase().includes('unique')) {
      throw createError({ statusCode: 409, statusMessage: '分类 slug 已存在，请更换后重试' })
    }
    throw error
  }

  await logAdmin(event, admin.id, 'category.create', 'category', id, name)
  return { ok: true, id }
})
