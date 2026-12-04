// P0: pure shared selector; no network, storage, provider permissions or clinical clearance.
const META={
  "mira": {
    "method": "external-grounding",
    "primary": "grounding",
    "secondary": [
      "calm",
      "quiet",
      "resource"
    ],
    "avoid": [
      "body-focus"
    ],
    "alternatives": [
      "merlin",
      "genie",
      "sofia"
    ]
  },
  "harry": {
    "method": "gentle-muscle-release",
    "primary": "calm",
    "secondary": [
      "grounding"
    ],
    "avoid": [
      "body-focus",
      "muscle-effort"
    ],
    "alternatives": [
      "mira",
      "merlin",
      "sofia"
    ]
  },
  "sofia": {
    "method": "self-compassion",
    "primary": "kindness",
    "secondary": [
      "calm",
      "quiet",
      "resource"
    ],
    "avoid": [
      "inward-attention"
    ],
    "alternatives": [
      "mira",
      "merlin",
      "genie"
    ]
  },
  "alex": {
    "method": "mental-unloading",
    "primary": "clarity",
    "secondary": [
      "small-step",
      "calm"
    ],
    "avoid": [],
    "alternatives": [
      "max",
      "mira"
    ]
  },
  "merlin": {
    "method": "quiet-observation",
    "primary": "quiet",
    "secondary": [
      "calm",
      "grounding",
      "clarity"
    ],
    "avoid": [
      "inward-attention"
    ],
    "alternatives": [
      "mira",
      "alex",
      "genie"
    ]
  },
  "genie": {
    "method": "pleasant-sensory-imagery",
    "primary": "resource",
    "secondary": [
      "calm",
      "quiet",
      "grounding"
    ],
    "avoid": [
      "imagery"
    ],
    "alternatives": [
      "mira",
      "sofia",
      "merlin"
    ]
  },
  "max": {
    "method": "small-voluntary-action",
    "primary": "small-step",
    "secondary": [
      "clarity",
      "resource"
    ],
    "avoid": [
      "imagery"
    ],
    "alternatives": [
      "alex",
      "mira"
    ]
  }
}
const LOCALES=["en","ru","es"]
export const PRACTICE_GOALS=Object.freeze(["grounding","calm","kindness","clarity","quiet","resource","small-step"])
const GOALS=PRACTICE_GOALS
const RESTRICTIONS=["body-focus","muscle-effort","inward-attention","imagery"]
const ID=coach=>'express_relax_'+coach
function validExpressPracticeHref(href,locale,coachId){
 return href==="/"+locale+"/app/daybook?program=express-relax#exercise-"+coachId||href==="/"+locale+"/app/daybook/practice/"+coachId
}
export function buildExpressPracticeRegistry(lessons,scriptFor,hrefFor,version){
 if(!Array.isArray(lessons)||lessons.length!==Object.keys(META).length||typeof version!=="string"||!version||new Set(lessons.map(l=>l.coachId)).size!==lessons.length)throw Error("PRACTICE_REGISTRY_INVALID");
 return Object.freeze(lessons.map(lesson=>{
  const meta=Object.hasOwn(META,lesson.coachId)?META[lesson.coachId]:null;
  if(!meta||lesson.id!==ID(lesson.coachId)||lesson.methodId!==meta.method||lesson.durationSeconds!==180)throw Error("PRACTICE_RESOURCE_INVALID");
  const instructions={},resourceUrls={};
  for(const locale of LOCALES){
   const script=scriptFor(lesson.coachId,locale,{nonpersonal:true}),href=hrefFor(locale,lesson.coachId);
   if(!lesson.title?.[locale]||!lesson.description?.[locale]||!Array.isArray(script)||script.length<1||script.some(s=>typeof s!=="string"||!s.trim())||!validExpressPracticeHref(href,locale,lesson.coachId))throw Error("PRACTICE_RESOURCE_UNAVAILABLE");
   instructions[locale]=Object.freeze([...script]);resourceUrls[locale]=href;
  }
  return Object.freeze({practiceId:lesson.id,resourceId:lesson.id,version,resourceType:"exercise",title:lesson.title,description:lesson.description,
   goals:Object.freeze([meta.primary,...meta.secondary]),primaryGoal:meta.primary,methodologyId:lesson.methodId,coachIds:Object.freeze([lesson.coachId]),courseIds:Object.freeze(["express-relax"]),
   sessionStages:Object.freeze(["ground","self-guided"]),durationSeconds:40,durationKind:"guided-target",minDurationSeconds:30,maxDurationSeconds:45,intensity:"low",
   indications:Object.freeze([meta.primary,...meta.secondary]),contraindications:Object.freeze([...meta.avoid,"active-crisis","increased-distress","client-stop"]),
   alternativeIds:Object.freeze(meta.alternatives.map(ID)),executionModes:Object.freeze(["self-guided","live-neutral"]),instructions:Object.freeze(instructions),
   assessmentType:"optional-client-self-report",languages:Object.freeze([...LOCALES]),editorialStatus:"existing-authored-neutral",safetyReviewStatus:"source-reviewed-existing-path-only",clinicalClearance:false,
   resourceUrls:Object.freeze(resourceUrls),source:"existing Express Relax lesson and neutral authored script"});
 }));
}

export function practiceById(registry,practiceId){return Array.isArray(registry)?registry.find(row=>row.practiceId===practiceId)||null:null}

export function expressPracticeMemoryFromProgress(progress){
 const excluded=new Set();
 const rows=Array.isArray(progress?.lessons)?progress.lessons:[];
 for(const row of rows){
  const coach=row?.lesson?.coachId;
  if(!Object.hasOwn(META,coach)||row.lesson.id!==ID(coach))continue;
  for(const note of Array.isArray(row.notes)?row.notes:[]){
   const tags=note?.tags;
   if(note?.kind!=="note"||!Number.isInteger(note.revision)||note.revision<1||!Array.isArray(tags)||!["native-practice","relax-preferences","express-relax",ID(coach),"express-relax-reviewed","relax-feedback-uncomfortable"].every(t=>tags.includes(t)))continue;
   if(Object.keys(META).some(c=>c!==coach&&tags.includes(ID(c)))||["comfortable","neutral","uncomfortable"].filter(v=>tags.includes("relax-feedback-"+v)).length!==1)continue;
   excluded.add(ID(coach));
  }
 }
 const complete=progress?.complete===true&&rows.length===Object.keys(META).length&&new Set(rows.map(r=>r?.lesson?.id)).size===rows.length&&Object.keys(META).every(c=>rows.some(r=>r?.lesson?.id===ID(c)&&r?.lesson?.coachId===c&&Array.isArray(r.notes)));
 return {complete,discomfortPracticeIds:[...excluded]};
}

export function selectPractice(registry,context={}){
 const {courseId,locale,mode,stage,goal,coachId,sessionResourceId,remainingSeconds,risk,avoid=[],memory}=context;
 if(!Array.isArray(registry)||courseId!=="express-relax"||!LOCALES.includes(locale)||!Array.isArray(avoid)||avoid.some(x=>!RESTRICTIONS.includes(x)))return {status:"unavailable"};
 const live=mode==="live-neutral";
 if(live?(stage!=="ground"||risk!=="no-alert"||!Object.hasOwn(META,coachId)||sessionResourceId!==ID(coachId)||!Number.isFinite(remainingSeconds)||remainingSeconds<45):mode!=="self-guided"||stage!=="self-guided"||risk!=="not-assessed")return {status:"unavailable"};
 // Only a first-party explicit goal, never inferred symptoms or raw speech.
 if(!GOALS.includes(goal))return {status:"need-goal"};
 // Do not recommend on incomplete, errored or unauthorised history. The caller must obtain
 // owner-scoped reviewed history; missing rows are not evidence of no prior discomfort.
 if(memory?.complete!==true||!Array.isArray(memory.discomfortPracticeIds)||memory.discomfortPracticeIds.some(id=>!practiceById(registry,id)))return {status:"history-unavailable"};
 const eligible=registry.filter(r=>r.editorialStatus==="existing-authored-neutral"&&r.safetyReviewStatus==="source-reviewed-existing-path-only"&&r.courseIds.includes(courseId)&&r.languages.includes(locale)&&r.executionModes.includes(mode)&&r.sessionStages.includes(stage)&&r.goals.includes(goal)&&!r.contraindications.some(x=>avoid.includes(x))&&!memory.discomfortPracticeIds.includes(r.practiceId)&&(!live||(r.resourceId===sessionResourceId&&r.coachIds.includes(coachId)&&remainingSeconds>=r.minDurationSeconds+15)));
 const ranked=eligible.map(r=>({r,score:r.primaryGoal===goal?2:1})).sort((a,b)=>b.score-a.score||a.r.practiceId.localeCompare(b.r.practiceId));
 const primary=ranked[0]?.r;
 if(!primary)return {status:"no-match"};
 const project=r=>({practiceId:r.practiceId,resourceId:r.resourceId,version:r.version,coachId:r.coachIds[0],title:r.title[locale],description:r.description[locale],href:r.resourceUrls[locale],durationSeconds:r.durationSeconds,durationKind:r.durationKind,reason:r.primaryGoal===goal?"primary-goal":"related-goal"});
 return {status:"ready",primary:project(primary),alternatives:live?[]:ranked.slice(1).filter(x=>primary.alternativeIds.includes(x.r.practiceId)).slice(0,2).map(x=>project(x.r)),startsPractice:false,requiresSeparateConsent:true};
}
