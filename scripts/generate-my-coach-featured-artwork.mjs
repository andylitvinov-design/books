import {readFileSync,writeFileSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import {resolve} from 'node:path'

export function featuredArtworkProjection(component, images, reikiWeek) {
 const art=component.match(/^const art=\{([\s\S]*?)^\}/m)?.[1]
 if(!art)throw Error('Featured artwork map not found')
 const files=[...art.matchAll(/:\s*'([a-z0-9-]+\.(?:webp|svg))'/g)].map(([,file])=>file)
 if(files.length!==(art.match(/:/g)||[]).length||!files.length)throw Error('Featured artwork source map is not static')
 // The component can use the checked-in Reiki source or the generated static alias.
 const candidates=new Set([...files.map(file=>'/images/holistic-house/'+file),reikiWeek])
 return Object.fromEntries([...candidates].filter(Boolean).flatMap(source=>{
  const value=Object.hasOwn(images,source)?images[source]?.responsive:null
  return value?[[source,value]]:[]
 }))
}
export function canonicalFeaturedArtwork() {
 const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8')
 const source=read('components/my-coach-featured-courses.jsx')
 const registry=JSON.parse(read('data/public-card-artwork-urls.json'))
 const checkedInArt=read('lib/coaching/my-coach-static-artwork.mjs')
 const reikiWeek=checkedInArt.match(/["']?reikiWeek["']?\s*:\s*["']([^"']+)["']/u)?.[1]
 if(!reikiWeek)throw Error('Reiki artwork alias not found')
 return JSON.stringify(featuredArtworkProjection(source,registry.images,reikiWeek),null,2)+'\n'
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 if(process.argv.length!==3||!['--check','--write'].includes(process.argv[2]))throw Error('Use --check or --write')
 const target=new URL('../data/my-coach-featured-artwork.json',import.meta.url), generated=canonicalFeaturedArtwork()
 if(process.argv[2]==='--write')writeFileSync(target,generated)
 else if(readFileSync(target,'utf8')!==generated)throw Error('Featured artwork projection is stale')
}
