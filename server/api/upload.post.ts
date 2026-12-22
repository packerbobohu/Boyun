import { nanoid } from 'nanoid'
import { bucket } from '../utils/db'
import { assertSameOrigin, requireAdmin } from '../utils/auth'
export default defineEventHandler(async (event) => {
  assertSameOrigin(event); await requireAdmin(event)
  const form=await readMultipartFormData(event)
  const file=form?.find(x=>x.name==='file')
  if(!file?.data) throw createError({statusCode:400,statusMessage:'请选择文件'})
  const type=file.type||'application/octet-stream'
  const allowed=['image/jpeg','image/png','image/webp','image/gif']
  if(!allowed.includes(type)) throw createError({statusCode:400,statusMessage:'仅允许上传 JPG、PNG、WEBP、GIF 图片'})
  if(file.data.length>5*1024*1024) throw createError({statusCode:413,statusMessage:'图片不能超过 5MB'})
  const ext=type.split('/')[1].replace('jpeg','jpg')
  const key=`covers/${new Date().toISOString().slice(0,10)}/${nanoid()}.${ext}`
  await bucket(event).put(key,file.data,{httpMetadata:{contentType:type}})
  return {ok:true,key,url:`/api/files/${key}`}
})
