// Only the public fields actually rendered by the catalog cross the server/client boundary.
export function projectCatalogCourse(course,{sessionSummary,variantSummary,launchHref,coachIds}){
 return {id:course.id,title:course.title,description:course.description??'',price:course.price??null,
  available:Boolean(course.available),artId:course.artId??null,publicFormat:Boolean(course.publicFormat),
  previewOnly:Boolean(course.previewOnly),promotion:Boolean(course.promotion),
  sessionSummary:sessionSummary(course),variants:(course.variants??[]).map(v=>({id:v.id,summary:variantSummary(v)})),
  href:launchHref(course.id,null),coachHrefs:Object.fromEntries(coachIds.map(id=>[id,launchHref(course.id,id)]))}
}
// Links are produced by the existing canonical server-side route builder.
export function catalogCourseHref(course,coachId){
 if(!course)return null
 if(course.fixedCoachId)return course.coachHrefs?.[course.fixedCoachId]??null
 return typeof coachId==='string'&&Object.hasOwn(course.coachHrefs,coachId)?course.coachHrefs[coachId]:course.href
}

// Magic is a discovery projection, not a separate course or authorization.
// A draft Egyptian programme never gains a guessed URL or price.
const magicCopy={
 en:{title:'Egyptian Magic',soon:'In development',description:'Egyptian hymns and guided practices with Cleopatra.'},
 ru:{title:'Египетская магия',soon:'В разработке',description:'Египетские гимны и практики с Клеопатрой.'},
 es:{title:'Magia egipcia',soon:'En desarrollo',description:'Himnos egipcios y prácticas guiadas con Cleopatra.'}
}
const magicSlug=value=>String(value??'').toLowerCase().replace(/-/g,'_')
export function magicCatalogOptions(locale,featured,standalone=[],programs=[]){
 const t=magicCopy[locale]||magicCopy.en
 const tarotId=standalone.find(row=>magicSlug(row.slug)==='tarot_session')?.id
 const tarot=featured.find(row=>row.id===tarotId)
 const egyptianId=[...programs,...standalone].find(row=>['egyptian_magic','egyptian_practices'].includes(magicSlug(row.slug)))?.id
 const egyptian=featured.find(row=>row.id===egyptianId)
 const admitted=Boolean(egyptian?.coachHrefs?.cleopatra)
 const egyptianCard=egyptian?{...egyptian,title:t.title,fixedCoachId:'cleopatra',selectable:false,available:admitted,
  price:admitted?egyptian.price:null,coachPrices:{},status:admitted?egyptian.status:t.soon,coachStatuses:{},
  sessionSummary:'Cleopatra · '+(admitted?egyptian.sessionSummary:t.soon)}:
  {id:'egyptian-magic',title:t.title,description:t.description,fixedCoachId:'cleopatra',available:false,publicFormat:false,
   selectable:false,previewOnly:true,promotion:false,variants:[],price:null,status:t.soon,sessionSummary:'Cleopatra · '+t.soon,href:null,coachHrefs:{}}
 return [...(tarot?[tarot]:[]),egyptianCard]
}
