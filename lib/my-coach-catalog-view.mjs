// Only the public fields actually rendered by the catalog cross the server/client boundary.
export function projectCatalogCourse(course,{sessionSummary,variantSummary,launchHref,coachIds}){
 return {id:course.id,title:course.title,description:course.description??'',price:course.price??null,
  available:Boolean(course.available),artId:course.artId??null,publicFormat:Boolean(course.publicFormat),
  previewOnly:Boolean(course.previewOnly),promotion:Boolean(course.promotion),
  ...(course.standardSession===true?{selectable:false}:{}),
  sessionSummary:sessionSummary(course),variants:(course.variants??[]).map(v=>({id:v.id,summary:variantSummary(v)})),
  href:launchHref(course.id,null),coachHrefs:Object.fromEntries(coachIds.map(id=>[id,launchHref(course.id,id)]))}
}
// Links are produced by the existing canonical server-side route builder.
export function catalogCourseHref(course,coachId){
 if(!course)return null
 const id=course.fixedCoachId||coachId
 if(typeof id==='string'&&Object.hasOwn(course.coachHrefs??{},id)){
  const href=course.coachHrefs[id]
  // The server compacts existing URLs, never their authorization decisions.
  // In particular, null stays null and a missing fixed coach stays blocked.
  return typeof href==='string'?(course.coachHrefPrefix??'')+href:course.fixedCoachId?(href??null):href
 }
 return course.fixedCoachId?null:course.href
}

// Magic is a discovery projection, not a separate course or authorization.
// A draft Egyptian programme never gains a guessed URL or price.
const magicCopy={
 en:{title:'Egyptian Magic',coach:'Cleopatra',soon:'In development',liveSoon:'Live guidance in development',practice:'practices · guided text',description:'Egyptian hymns and guided practices with Cleopatra.'},
 ru:{title:'Египетская магия',coach:'Клеопатра',soon:'В разработке',liveSoon:'Живое сопровождение в разработке',practice:'практик · текстовое сопровождение',description:'Египетские гимны и практики с Клеопатрой.'},
 es:{title:'Magia egipcia',coach:'Cleopatra',soon:'En desarrollo',liveSoon:'Guía en directo en desarrollo',practice:'prácticas · guía escrita',description:'Himnos egipcios y prácticas guiadas con Cleopatra.'}
}
const magicSlug=value=>String(value??'').toLowerCase().replace(/-/g,'_')
// This is a public profile-practice preview, never a live course launch.
// Only the existing authored temple library can unlock this destination.
export function egyptianMagicPracticePreview(locale,profileHref,tracks){
 if(!['ru','en','es'].includes(locale)||profileHref!=='/'+locale+'/my-coach/profile/cleopatra'||!Array.isArray(tracks))return null
 const ids=tracks.filter(row=>row?.temple?.edition==='egyptian-practices-v1'&&typeof row.title==='string'&&row.title.trim()&&
  Array.isArray(row.segments)&&row.segments.length&&row.segments.every(segment=>typeof segment==='string'&&segment.trim())).map(row=>row.id)
 const required=['temple-ra','temple-isis','temple-hathor','temple-osiris','temple-thoth','temple-amun-ra']
 if(required.some(id=>!ids.includes(id))||new Set(ids).size!==ids.length)return null
 return {href:profileHref+'#coach-profile-meditations',count:required.length}
}
export function magicCatalogOptions(locale,featured,standalone=[],programs=[],practicePreview=null){
 const t=magicCopy[locale]||magicCopy.en
 const tarotId=standalone.find(row=>magicSlug(row.slug)==='tarot_session')?.id
 const tarot=featured.find(row=>row.id===tarotId)
 const egyptianId=[...programs,...standalone].find(row=>['egyptian_magic','egyptian_practices'].includes(magicSlug(row.slug)))?.id
 const egyptian=featured.find(row=>row.id===egyptianId)
 const admitted=Object.hasOwn(egyptian?.coachHrefs??{},'cleopatra')&&Boolean(catalogCourseHref({...egyptian,fixedCoachId:'cleopatra'},'cleopatra'))
 const practiceHref=practicePreview?.count===6&&practicePreview.href==='/'+locale+'/my-coach/profile/cleopatra#coach-profile-meditations'?practicePreview.href:null
 const egyptianCard=admitted?{...egyptian,title:t.title,fixedCoachId:'cleopatra',selectable:false,available:true,
  coachPrices:{},coachStatuses:{},sessionSummary:t.coach+' · '+egyptian.sessionSummary}:
  {id:egyptian?.id||'egyptian-magic',title:t.title,description:t.description,fixedCoachId:'cleopatra',available:false,publicFormat:false,
   selectable:false,previewOnly:true,practicePreview:Boolean(practiceHref),promotion:false,variants:[],price:null,status:practiceHref?t.liveSoon:t.soon,
   sessionSummary:t.coach+' · '+(practiceHref?practicePreview.count+' '+t.practice:t.soon),href:practiceHref,coachHrefs:practiceHref?{cleopatra:practiceHref}:{}}
 return [...(tarot?[tarot]:[]),egyptianCard]
}
