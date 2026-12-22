import { bucket } from '../../utils/db'
export default defineEventHandler(async (event) => {
  const key=(getRouterParam(event,'key')||'').replace(/^\/+/,'')
  if(!key || key.includes('..')) throw createError({statusCode:404})
  const object=await bucket(event).get(key)
  if(!object) throw createError({statusCode:404})
  setHeader(event,'Content-Type',object.httpMetadata?.contentType||'application/octet-stream')
  setHeader(event,'Cache-Control','public, max-age=31536000, immutable')
  return object.body
})
