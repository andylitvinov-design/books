// Source adapters for the existing authenticated Intelligence planner. No new catalog or access authority.
// Only explicit, nonclinical self-monitoring choices and fully checked video sources are offered.
const GOALS={
  "hh-current-state": [
    "stress",
    "calm",
    "mood",
    "energy"
  ],
  "hh-weekly-pulse": [
    "sleep",
    "recovery",
    "stress",
    "energy",
    "mood",
    "support"
  ],
  "hh-resource-pulse": [
    "resource",
    "resources",
    "grounding",
    "support",
    "energy",
    "meaning",
    "self_support",
    "relationships"
  ]
}
export function rankPracticeAssessments(entries,intent,dismissedIds=[]){
 const locale=intent?.language
 if(!["en","ru","es"].includes(locale)||!Array.isArray(entries)||!Array.isArray(intent.selectedTopics)||!intent.selectedTopics.length||!Array.isArray(dismissedIds)||intent.avoidSafetyFlags?.length)return []
 // Spanish picker uses the existing English definition; never advertise an unverified Spanish questionnaire.
 const instrumentLanguage=locale==="es"?"en":locale
 const dismiss=new Set(dismissedIds),seen=new Set(),out=[]
 const max=intent.maxDurationMinutes
 for(const entry of entries){
  const key=entry?.key
  if(!Object.hasOwn(GOALS,key)||seen.has(key))continue
  const catalog=entry.catalog,definition=entry.definition
  if(entry.selectable!==true||entry.startable!==true||entry.free!==true||entry.rightsStatus!=="cleared"||entry.testKind!=="monitoring"||entry.managedSafety===true||entry.explicitOptIn===true||entry.starterEligible===false||entry.keyAudit?.status!=="ready"||
     !catalog||catalog.key!==key||catalog.instrumentLocale!=="dynamic"||catalog.startable!==true||catalog.rightsStatus!=="cleared"||catalog.free!==true||catalog.access!=="account"||!definition||definition.key!==key||definition.version!==catalog.version||definition.instrumentLocale!==instrumentLanguage||typeof definition.contentHash!=="string"||!definition.contentHash.startsWith("sha256:"))continue
  const title=catalog.title?.[locale],duration=catalog.durationMinutes
  if(typeof title!=="string"||!title.trim()||title.length>200||!Number.isFinite(duration)||duration<=0||duration>5||max!==undefined&&(!Number.isFinite(max)||duration>max)||typeof catalog.version!=="string"||!/^v[0-9]+$/.test(catalog.version))continue
  const matched=GOALS[key].filter(goal=>intent.selectedTopics.includes(goal))
  if(!matched.length)continue
  const id="test:"+key+":"+catalog.version+":"+instrumentLanguage
  if(dismiss.has(id)||dismiss.has("test:"+key))continue
  seen.add(key)
  out.push({id,kind:"test",title,href:"/"+locale+"/app/tests?suggest="+encodeURIComponent(key),resourceId:key,resourceVersion:catalog.version,instrumentLanguage,durationSeconds:duration*60,durationKind:"estimated",matchedTopics:matched.length,requiresUserConfirmation:true})
 }
 return out.sort((a,b)=>b.matchedTopics-a.matchedTopics||a.durationSeconds-b.durationSeconds||a.id.localeCompare(b.id)).map(({matchedTopics,...item})=>item)
}
export function reviewedPracticeVideos(videos,intent){
 const lang=intent.audioLanguage||intent.language,max=intent.maxDurationMinutes
 if(!Array.isArray(videos)||!["en","ru","es"].includes(lang))return []
 // A catalogue listing, published-source ID, hint in title, or external link-only row is not
 // a reviewed practice. Preserve the ordinary discovery path elsewhere.
 return videos.filter(v=>typeof v?.youtube_id==="string"&&/^[A-Za-z0-9_-]{11}$/.test(v.youtube_id)&&v.source_url==="https://www.youtube.com/watch?v="+v.youtube_id&&v.editorial_status==="approved"&&v.embed_status==="confirmed"&&v.rights_status==="embed_approved"&&typeof v.content_checked_at==="string"&&Number.isFinite(Date.parse(v.content_checked_at))&&v.claims_risk==="low"&&["guided","practice"].includes(v.content_type)&&v.audio_language===lang&&Array.isArray(v.safety_flags)&&v.safety_flags.every(x=>typeof x==="string")&&!v.safety_flags.some(x=>(intent.avoidSafetyFlags||[]).includes(x))&&Number.isSafeInteger(v.duration_verified_seconds)&&v.duration_verified_seconds>0&&(max===undefined||Number.isFinite(max)&&v.duration_verified_seconds<=max*60))
}
