// Declarative content for the existing profile recorder and shared Director.
// These projections confer no provider, playback, journal or billing authority.
const langs=['ru','en','es']
const plain=v=>v!==null&&typeof v==='object'&&!Array.isArray(v)&&[Object.prototype,null].includes(Object.getPrototypeOf(v))
const exact=(v,keys)=>plain(v)&&Object.keys(v).length===keys.length&&keys.every(k=>Object.hasOwn(v,k))
const text=(v,n=1200)=>typeof v==='string'&&v.trim().length>0&&v.length<=n
const loc=(v,n)=>exact(v,langs)&&langs.every(l=>text(v[l],n))
const int=(v,a,b)=>Number.isSafeInteger(v)&&v>=a&&v<=b
const pair=(v,a,b)=>Array.isArray(v)&&v.length===2&&v.every(n=>int(n,a,b))&&v[0]<=v[1]
const slug=v=>typeof v==='string'&&/^[a-z][a-z0-9_]{1,31}$/.test(v)
const safeId=v=>typeof v==='string'&&/^[a-z][a-z0-9-]{1,63}$/.test(v)&&!['constructor','prototype','__proto__','rest-01'].includes(v)
const edition=v=>typeof v==='string'&&/^[a-z][a-z0-9-]{1,95}$/.test(v)
const list=(v,min,max)=>Array.isArray(v)&&v.length>=min&&v.length<=max&&v.every(s=>text(s))
const words=s=>s.trim().split(/\s+/u).length
const clone=v=>JSON.parse(JSON.stringify(v))
const freeze=v=>{if(v&&typeof v==='object'&&!Object.isFrozen(v)){Object.values(v).forEach(freeze);Object.freeze(v)}return v}
const httpsSource=s=>typeof s==='string'&&s.length<=1200&&/^https:\/\/[a-z0-9](?:[a-z0-9.-]*[a-z0-9])?(?::443)?(?:[/?#][^\s\\\u0000-\u001f]*)?$/iu.test(s)
export const GUIDED_SCENARIO_FORMAT='guided-practice-v1'
export const GUIDED_PHASE_IDS=Object.freeze(['greeting','attunement','practice-consent','recording','silence','return'])
export function compileGuidedProgram(input){
 const fail=code=>{throw Error('GUIDED_SCENARIO_INVALID:'+code)}
 const keys=['kind','format','slug','edition','published','coachId','access','durationSeconds','contentEdition','guidanceEdition','title','description','voiceStyle','presentation','sessions']
 if(!exact(input,keys)||input.kind!=='guided-program'||input.format!==GUIDED_SCENARIO_FORMAT||!slug(input.slug)||!int(input.edition,1,999)||typeof input.published!=='boolean'||!safeId(input.coachId)||input.access!=='free'||!int(input.durationSeconds,300,1200)||!edition(input.contentEdition)||!edition(input.guidanceEdition)||!loc(input.title,160)||!loc(input.description,600)||!Array.isArray(input.sessions)||input.sessions.length<1||input.sessions.length>24)fail('header')
 const v=input.voiceStyle
 if(!exact(v,['id','wpm','phrasePauseSeconds','stanzaPauseMaxSeconds','quietSeconds'])||!edition(v.id)||!pair(v.wpm,45,120)||!pair(v.phrasePauseSeconds,1,15)||!int(v.stanzaPauseMaxSeconds,1,20)||!int(v.quietSeconds,15,120))fail('voice style')
 const p=input.presentation,pkeys=['notice','prepare','finish','listen','duration','source','before']
 if(!exact(p,pkeys)||pkeys.some(k=>!loc(p[k],600)))fail('presentation')
 const seen=new Set(),count=input.sessions.length,programId='guided-program-'+input.slug.replaceAll('_','-')+'-v'+input.edition
 return input.sessions.map((s,i)=>{
  if(!exact(s,['trackId','title','source','content'])||!safeId(s.trackId)||seen.has(s.trackId)||!loc(s.title,160)||!exact(s.content,langs))fail('session')
  seen.add(s.trackId)
  if(!exact(s.source,['label','url','kind'])||!text(s.source.label,240)||!['text-context','translation-context','object-context','original-authored'].includes(s.source.kind)||!httpsSource(s.source.url))fail('source')
  for(const l of langs){
   const c=s.content[l]
   if(!exact(c,['greeting','attunement','consent','segments','quiet','closing','unavailable','returnNow'])||!list(c.greeting,2,6)||!list(c.attunement,3,10)||!list(c.consent,2,3)||!list(c.quiet,1,2)||!list(c.closing,1,5)||!text(c.unavailable)||!text(c.returnNow)||!Array.isArray(c.segments)||c.segments.length!==3||c.segments.some(t=>!text(t,500)||words(t)<30||words(t)>60))fail('localized phases:'+l)
   const estimate=[c.greeting,c.attunement,c.consent,c.quiet,c.closing].reduce((n,a)=>n+Math.ceil(words(a.join(' '))*60/((v.wpm[0]+v.wpm[1])/2)+Math.max(0,a.length-1)*((v.phrasePauseSeconds[0]+v.phrasePauseSeconds[1])/2)),150+v.quietSeconds)
   if(Math.abs(estimate-input.durationSeconds)>120)fail('duration:'+l)
  }
  return {id:'guided_'+input.slug+'_'+s.trackId.replaceAll('-','_')+'_v'+input.edition,format:GUIDED_SCENARIO_FORMAT,published:input.published,trackId:s.trackId,coachId:input.coachId,durationSeconds:input.durationSeconds,contentEdition:input.contentEdition,guidanceEdition:input.guidanceEdition,voiceStyle:clone(v),presentation:clone(p),title:clone(s.title),source:clone(s.source),content:clone(s.content),program:{id:programId,slug:input.slug,edition:input.edition,title:clone(input.title),description:clone(input.description),access:'free',number:i+1,count}}
 })
}
export function projectGuidedScenarios(rows){
 if(!Array.isArray(rows))throw Error('GUIDED_SCENARIO_ROSTER_INVALID')
 const sorted=rows.slice().sort((a,b)=>a.id<b.id?-1:a.id>b.id?1:0),ids=new Set(),tracks=new Map(),coaches=new Map()
 for(const row of sorted){
  if(ids.has(row.id))throw Error('GUIDED_SCENARIO_DUPLICATE:'+row.id)
  ids.add(row.id)
  const key=row.coachId+':'+row.trackId,owner=tracks.get(key)
  if(owner&&owner!==row.program.slug)throw Error('GUIDED_SCENARIO_TRACK_COLLISION:'+key)
  tracks.set(key,row.program.slug)
  const coach=coaches.get(row.program.slug)
  if(coach&&coach!==row.coachId)throw Error('GUIDED_SCENARIO_COACH_CHANGED:'+row.program.slug)
  coaches.set(row.program.slug,row.coachId)
 }
 const runtime=sorted.filter(r=>r.published).map(({published,...row})=>row)
 const publicRows=runtime.map(({id,format,trackId,coachId,durationSeconds,title,program})=>({id,format,trackId,coachId,durationSeconds,title,program,delivery:'profile-guided'}))
 return {runtime,publicRows}
}
export function createGuidedScenarioRegistry(runtime,publicRows){
 if(!Array.isArray(runtime)||!Array.isArray(publicRows)||runtime.length!==publicRows.length)throw Error('GUIDED_SCENARIO_PROJECTION_MISMATCH')
 const rows=new Map(runtime.map(r=>[r.id,freeze(r)])),pub=new Map(publicRows.map(r=>[r.id,freeze(r)])),latest=new Map(),programVersions=new Map()
 if(rows.size!==runtime.length||pub.size!==publicRows.length)throw Error('GUIDED_SCENARIO_PROJECTION_MISMATCH')
 for(const row of rows.values()){
  const p=pub.get(row.id)
  if(!p||row.format!==GUIDED_SCENARIO_FORMAT||p.delivery!=='profile-guided'||JSON.stringify([p.format,p.trackId,p.coachId,p.durationSeconds,p.title,p.program])!==JSON.stringify([row.format,row.trackId,row.coachId,row.durationSeconds,row.title,row.program]))throw Error('GUIDED_SCENARIO_PROJECTION_MISMATCH')
  const key=row.coachId+':'+row.trackId,prior=latest.get(key)
  if(prior&&prior.program.slug!==row.program.slug)throw Error('GUIDED_SCENARIO_TRACK_COLLISION:'+key)
  if(!prior||prior.program.edition<row.program.edition)latest.set(key,row)
  programVersions.set(row.program.slug,Math.max(programVersions.get(row.program.slug)||0,row.program.edition))
 }
 const scope=(row,locale,coachId)=>row&&row.coachId===coachId&&langs.includes(locale)?row:null
 return Object.freeze({
  byId:(id,locale,coachId)=>scope(rows.get(id),locale,coachId),
  byTrack:(id,locale,coachId)=>scope(latest.get(coachId+':'+id),locale,coachId),
  tracks:coachId=>[...latest.values()].filter(r=>r.coachId===coachId&&r.program.edition===programVersions.get(r.program.slug)).sort((a,b)=>a.program.id<b.program.id?-1:a.program.id>b.program.id?1:a.program.number-b.program.number).map(r=>r.trackId),
  program:(slug,edition)=>[...rows.values()].filter(r=>r.program.slug===slug&&r.program.edition===edition).sort((a,b)=>a.program.number-b.program.number),
  publicRows:Object.freeze([...pub.values()])
 })
}
export function guidedScenarioProfileProjection(row,locale){
 if(!row||!langs.includes(locale))return null
 const c=row.content[locale],p=row.presentation,v=k=>p[k][locale]
 // Existing profile renderer compatibility shape; no per-program switch.
 return {id:row.trackId,title:row.title[locale],segments:c.segments.slice(),temple:{courseTitle:row.program.title[locale],description:row.program.description[locale],notice:v('notice'),prepare:v('prepare'),finish:v('finish'),listen:v('listen'),duration:v('duration'),source:v('source'),sourceLabel:row.source.label,sourceUrl:row.source.url,prelude:[c.greeting[0],c.greeting.at(-1),c.attunement[1],c.attunement[2],c.consent[0],v('before')].join(' '),closing:[...c.quiet,...c.closing].join(' '),edition:row.contentEdition,guidanceEdition:row.guidanceEdition}}
}
export function guidedScenarioSpeechDirection(style){
 return 'GUIDED MEDITATION. Preserve the admitted coach voice and session language. Read only the supplied authored cue in a warm, soft, supported, unhurried tone. Target '+style.wpm[0]+'–'+style.wpm[1]+' articulated words per minute; natural '+style.phrasePauseSeconds[0]+'–'+style.phrasePauseSeconds[1]+' second pauses between thoughts. Do not read metadata. No forced breathing, imagery, disclosure or supernatural guarantees. No extra questions; wait after the explicit invitation. Do not recite or improvise the fixed recording: the application owns its playback. Respect stop, pause and correction immediately.'
}
export function guidedScenarioPlan(row,locale,recordingHref=null){
 if(!row||!langs.includes(locale))return null
 const c=row.content[locale],expected='/api/coaching/profile-meditation/'+locale+'/'+row.coachId+'/'+row.trackId+'?edition=profile-meditation-v2'
 const href=locale!=='es'&&recordingHref===expected?expected:null
 const phases=[{id:'greeting',kind:'speech',cues:c.greeting},{id:'attunement',kind:'speech',cues:c.attunement},{id:'practice-consent',kind:'permission',cues:c.consent},{id:'recording',kind:'recorded-track',segments:c.segments,durationRangeSeconds:[120,180],href},{id:'silence',kind:'quiet',cues:c.quiet,seconds:row.voiceStyle.quietSeconds},{id:'return',kind:'speech',cues:c.closing}]
 return freeze({id:row.id,format:row.format,trackId:row.trackId,coachId:row.coachId,locale,programId:row.program.id,durationSeconds:row.durationSeconds,voiceStyle:row.voiceStyle,speechDirection:guidedScenarioSpeechDirection(row.voiceStyle),voiceAvailable:!!href,phases,source:row.source,notice:row.presentation.notice[locale],unavailable:c.unavailable,returnNow:c.returnNow})
}
