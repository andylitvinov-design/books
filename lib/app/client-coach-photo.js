import sharp from 'sharp'
import {AppError} from '../assessments/contracts.js'
import {validClientCoachPhoto,CLIENT_COACH_PHOTO_MAX_BYTES} from '../coaching/client-coach-draft.mjs'

// A bounded local JPEG only. Never transfer to a model, external URL, public bucket
// or any other account. Re-encode without EXIF, XMP or other input metadata.
export async function cleanClientCoachPhoto(value){
 const invalid=()=>new AppError('CLIENT_COACH_PHOTO_INVALID',400)
 if(!value||!validClientCoachPhoto(value))throw invalid()
 try{
  const input=Buffer.from(value,'base64')
  if(input.length>CLIENT_COACH_PHOTO_MAX_BYTES||input.toString('base64')!==value)throw invalid()
  const settings={limitInputPixels:1024*1024,failOn:'error'}
  const metadata=await sharp(input,settings).metadata()
  if(metadata.format!=='jpeg'||metadata.pages>1)throw invalid()
  for(const quality of [70,55,40,25]){
   const cleaned=await sharp(input,settings).rotate().resize(256,256,{fit:'cover',withoutEnlargement:true}).jpeg({quality,mozjpeg:true}).toBuffer()
   if(cleaned.length<=CLIENT_COACH_PHOTO_MAX_BYTES)return cleaned.toString('base64')
  }
  throw invalid()
 }catch{throw invalid()}
}
