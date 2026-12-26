// One-time authoring tool. Not called by CI, Next build, or production runtime.
// Run on a network-enabled checkout, review all images, and commit the resulting WebPs.
// No API keys, new packages, or paid providers. Sharp is the installed Next image dependency.
import {createHash} from 'node:crypto'
import {mkdir,writeFile,rename} from 'node:fs/promises'
import {fileURLToPath} from 'node:url'
import {createRequire} from 'node:module'
import {GOAL_CHANNEL_PHOTOS,goalChannelPhotoPath} from '../lib/goal-channel-photos.mjs'
const require=createRequire(import.meta.url)
const sharp=require('sharp')
const photos=Object.values(GOAL_CHANNEL_PHOTOS).flat(2)
const assets=new URL('../public/images/goal-channel-photos/',import.meta.url)
await mkdir(assets,{recursive:true})
const staged=[]
for(const photo of photos){
 const file=photo.file.replaceAll(' ','_')
 const hash=createHash('md5').update(file).digest('hex')
 const path=encodeURIComponent(file)
 // Original file URLs follow the Commons content-addressed filename convention.
 const url='https://upload.wikimedia.org/wikipedia/commons/'+hash[0]+'/'+hash.slice(0,2)+'/'+path
 const response=await fetch(url,{redirect:'error',headers:{'User-Agent':'HolisticHouseGoalPhotos/1.0 (https://holistichouse.vercel.app)'},signal:AbortSignal.timeout(45000)})
 if(!response.ok||!/^image\/(jpeg|png|webp)/i.test(response.headers.get('content-type')||''))throw Error(photo.id+' download failed: '+response.status)
 const bytes=Buffer.from(await response.arrayBuffer())
 if(bytes.length>40*1024*1024)throw Error(photo.id+' exceeds source size limit')
 const image=sharp(bytes,{limitInputPixels:65000000}).rotate().resize({width:960,height:960,fit:'inside',withoutEnlargement:true})
 const webp=await image.webp({quality:78}).toBuffer()
 if(webp.length<1000||webp.length>350000)throw Error(photo.id+' invalid optimized size: '+webp.length)
 staged.push({photo,webp})
 console.log(photo.id,webp.length)
}
for(const {photo,webp} of staged){
 const dest=fileURLToPath(new URL('../public'+goalChannelPhotoPath(photo),import.meta.url))
 await writeFile(dest+'.tmp',webp)
 await rename(dest+'.tmp',dest)
}
console.log('Imported '+staged.length+' local images. Review their visual identity before opening the protected release gate.')
