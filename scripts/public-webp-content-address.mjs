import {createHash} from 'node:crypto'
import {mkdir,rename,rm,writeFile} from 'node:fs/promises'
import {resolve} from 'node:path'
import {createRequire} from 'node:module'
const require=createRequire(import.meta.url)
const sharp=require('sharp')
const publicPrefix='/images/holistic-house/static-card-media/'
const hash=bytes=>createHash('sha256').update(bytes).digest('hex')

// Change encoded bytes only when the decoded image is exactly identical.
export async function smallerPixelExactWebp(original){
 const image=await sharp(original,{failOn:'error'}).metadata()
 if(image.format!=='webp')throw Error('Expected approved WebP')
 // Preserve color/orientation/animation semantics, not just a sampled frame.
 if((image.pages||1)!==1||image.icc||image.exif||image.xmp||image.orientation)return original
 const decoded=await sharp(original,{failOn:'error'}).ensureAlpha().raw().toBuffer({resolveWithObject:true})
 const {width,height,channels}=decoded.info
 const candidate=await sharp(decoded.data,{raw:{width,height,channels}}).webp({lossless:true,effort:6}).toBuffer()
 if(candidate.length>=original.length)return original
 const verified=await sharp(candidate,{failOn:'error'}).ensureAlpha().raw().toBuffer({resolveWithObject:true})
 if(verified.info.width!==width||verified.info.height!==height||verified.info.channels!==channels||!verified.data.equals(decoded.data))return original
 return candidate
}

// The current static-card-media CDN rule is already immutable for a year.
// Hash the output, never the mutable source name or the choice of fallback.
export async function publishPixelExactWebp(original,root){
 const bytes=await smallerPixelExactWebp(original)
 const name='pixel-exact-'+hash(bytes)+'.webp'
 await mkdir(root,{recursive:true})
 const file=resolve(root,name),temp=file+'.tmp'
 try{await writeFile(temp,bytes);await rename(temp,file)}finally{await rm(temp,{force:true})}
 return {url:publicPrefix+name,originalBytes:original.length,bytes:bytes.length}
}
