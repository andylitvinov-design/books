import {createRequire} from 'node:module'
import {rename,rm,writeFile} from 'node:fs/promises'
import {resolve} from 'node:path'
const require=createRequire(import.meta.url)
const sharp=require('sharp')
export const GENIE_RAIL_WIDTHS=Object.freeze([256,512])
// Derive the small chooser portraits from the same approved opening frame.
// Never replace the full-resolution hero or introduce a runtime optimizer.
export async function prepareGenieRailPosters(frame,root){
 const source=await sharp(frame,{failOn:'error'}).metadata()
 if(!Number.isInteger(source.width)||source.width<GENIE_RAIL_WIDTHS.at(-1))throw Error('Approved Genie opening frame is too small for the rail variants')
 const outputs=[]
 for(const width of GENIE_RAIL_WIDTHS){
  const name='genie-natural-opening-v2-rail-w'+width+'.webp'
  const file=resolve(root,name),temp=file+'.tmp'
  try{
   const bytes=await sharp(frame,{failOn:'error'}).resize({width,withoutEnlargement:true,kernel:'lanczos3'}).webp({quality:86,effort:4}).toBuffer()
   const image=await sharp(bytes).metadata()
   if(image.format!=='webp'||image.width!==width||image.height!==Math.round(source.height*width/source.width))throw Error('Invalid responsive Genie rail poster '+width)
   await writeFile(temp,bytes)
   await rename(temp,file)
   outputs.push({name,width,height:image.height,bytes:bytes.length})
  }finally{await rm(temp,{force:true})}
 }
 return outputs
}
