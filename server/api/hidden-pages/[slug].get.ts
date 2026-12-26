import { getHiddenPage } from '../../utils/hidden-pages'

export default defineEventHandler(async (event) => {
  const page = await getHiddenPage(event, getRouterParam(event, 'slug', { decode: true }) || '')
  return { title: page.title, slug: page.slug }
})
