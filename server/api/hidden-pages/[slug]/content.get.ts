import { getHiddenPage, requireHiddenPageSession } from '../../../utils/hidden-pages'

export default defineEventHandler(async (event) => {
  const page = await getHiddenPage(event, getRouterParam(event, 'slug') || '')
  await requireHiddenPageSession(event, page)
  return { title: page.title, content: page.content }
})
