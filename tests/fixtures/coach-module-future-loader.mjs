// Test-only future persona registration; no production folder, provider requests or acceptance changes.
import {registerHooks} from 'node:module'
const id='fixture-module-zz'
registerHooks({load(url,context,nextLoad){
 const loaded=nextLoad(url,context)
 if(!url.includes('/lib/coaching/coach-modules/'))return loaded
 let source=String(loaded.source)
 if(url.endsWith('/public-index.mjs')){
  const alias=/import \{coachModule as (p\d+)\} from '\.\/carmen\/public\.mjs'/.exec(source)?.[1]
  const match=/export const COACH_MODULE_PACKAGES=createCoachPackageIndex\(\[([^\]]*)\],(\[[^\]]+\])\)/.exec(source)
  if(!alias||!match)throw Error('Missing generated public package registry')
  const row=`const template=${alias}
const id='${id}',version='v17'
const voices={ru:'Despina',en:'Kore',es:'Aoede'},greetings={ru:'Тестовый коуч.',en:'Fixture coach.',es:'Coach de prueba.'}
const root='/images/holistic-house/my-coach-motion/'+id+'/'
const motion={poster:{path:root+'portrait.jpg',sha256:'a'.repeat(64)},opening:{path:root+'opening.mp4',sha256:'b'.repeat(64)},listening:{path:root+'listening.mp4',sha256:'c'.repeat(64)}}
const synthetic={...template,id,speechStyle:['crisp','gentle','direct'],admission:{id,version:'test-only',presentationVersion:version,voices,gates:{mediaStaged:true,visualDeviceAccepted:true,acousticReviewed:true,runtimeWired:true,publicAdmission:true}},publicContent:{...template.publicContent,persona:{...template.publicContent.persona,id,name:{ru:'Тестовый коуч',en:'Fixture coach',es:'Coach de prueba'}}},motion,preview:{greeting:greetings,mediaStaged:true,portrait:motion.poster.path,directoryPortrait:null,motion:{opening:motion.opening.path,listening:motion.listening.path}},voiceProfiles:['ru','en','es'].map(locale=>({...template.voiceProfiles[0],personaId:id,locale,profileKey:id+'-gemini-'+locale,presentationVersion:version,voiceName:voices[locale]})),presentation:locale=>voices[locale]?{text:greetings[locale],style:'Test fixture',approvedVoice:voices[locale],voice:null}:null,vocalDirection:(locale,v)=>voices[locale]===v?'Test-only delivery.':''}
export const COACH_MODULE_PACKAGES=createCoachPackageIndex([${match[1]},synthetic],${JSON.stringify([...JSON.parse(match[2]),id])})`
  source=source.replace(match[0],row)
  return {...loaded,source}
 }
 for(const kind of ['core','dialogue','opening'])if(url.endsWith('/'+kind+'-index.mjs')){
  const alias=new RegExp("import \\{"+kind+"Content as (p\\d+)\\} from '\\./carmen/"+kind+"\\.mjs'").exec(source)?.[1]
  const match=new RegExp('export const COACH_MODULE_'+kind.toUpperCase()+'_ROWS=Object.freeze\\((\\{[^\\n]+\\})\\)').exec(source)
  if(!alias||!match)throw Error('Missing generated '+kind+' slice')
  const value=kind==='dialogue'?`JSON.parse(JSON.stringify(${alias}).replaceAll('carmen','${id}'))`:`${alias}`
  source=source.replace(match[0],"export const COACH_MODULE_"+kind.toUpperCase()+"_ROWS=Object.freeze({..."+match[1]+','+JSON.stringify(id)+':'+value+'})')
  return {...loaded,source}
 }
 return loaded
}})
