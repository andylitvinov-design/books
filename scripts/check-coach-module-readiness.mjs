// Read-only source readiness. Never renders media, calls a provider, or changes admission.
import {fileURLToPath} from 'node:url'

const LOCALES=['ru','en','es']
const ID=/^[a-z][a-z0-9-]{1,63}$/
const HELP='Usage: node scripts/check-coach-module-readiness.mjs [--coach=<id>] [--require-admitted [--locale=ru|en|es]]\n--require-admitted requires --coach; --locale requires both. Exit 1: held package or selected locale not admitted; exit 2: invalid arguments or source.\nSource readiness is not device, provider or production acceptance.'

export function summarizeCoachModuleReadiness({packages,registry,runtime},coachId=null){
 const selected=coachId===null?packages.all:[packages.get(coachId)]
 if(selected.some(p=>!p))throw Error('COACH_MODULE_UNKNOWN:'+coachId)
 return selected.map(p=>{
  const entry=registry.get(p.id)
  if(!runtime[p.id]||runtime[p.id].skillScores!==p.skillScores||Boolean(entry)!==(p.kind==='new'))throw Error('COACH_MODULE_READINESS_INCONSISTENT:'+p.id)
  return {
   id:p.id,kind:p.kind,sourceReady:true,
   admission:p.kind==='established'?'established':entry.admitted?'admitted':'held',
   gates:entry?{...entry.gates}:null,
   blockedBy:entry?[...entry.blockedBy]:[],
   locales:Object.fromEntries(LOCALES.map(locale=>{
    const v=p.voiceProfiles.find(profile=>profile.locale===locale)
    return [locale,{voice:v?.voiceName??null,presentationVersion:v?.presentationVersion??null,
     admission:!v?'not-configured':!entry?'established':registry.voiceAllowed(p.id,locale,v.voiceName)?'approved-live':'editorial-only'}]
   }))
  }
 })
}

export async function inspectCoachModuleReadiness(coachId=null){
 const {syncCoachModuleIndexes}=await import('./generate-coach-module-index.mjs')
 syncCoachModuleIndexes({check:true})
 const [{COACH_MODULE_PACKAGES:packages},{COACH_MODULE_REGISTRY:registry},{COACH_RUNTIME_PACKAGES:runtime},{assertCoachModuleSkillKeys},{COACH_SKILL_KEYS}]=await Promise.all([
  import('../lib/coaching/coach-modules/public-index.mjs'),
  import('../lib/coaching/coach-module-admission.mjs'),
  import('../lib/coaching/coach-modules/runtime-index.mjs'),
  import('../lib/coaching/coach-module-skill-rows.mjs'),
  import('../lib/coaching/coach-skill-catalog.mjs'),
  // Imports validate all authored projection rows, including held packages.
  import('../lib/coaching/coach-module-core-content.mjs'),
  import('../lib/coaching/coach-module-dialogue-content.mjs'),
  import('../lib/coaching/coach-module-opening-content.mjs')
 ])
 assertCoachModuleSkillKeys(COACH_SKILL_KEYS)
 return summarizeCoachModuleReadiness({packages,registry,runtime},coachId)
}

export async function runCoachModuleReadiness(args,{inspect=inspectCoachModuleReadiness,write=console.log,error=console.error}={}){
 if(args.length===1&&args[0]==='--help'){write(HELP);return 0}
 let coachId=null,requireAdmitted=false,locale=null
 try{
  for(const arg of args){
   if(arg.startsWith('--coach=')&&coachId===null&&ID.test(arg.slice(8)))coachId=arg.slice(8)
   else if(arg==='--require-admitted'&&!requireAdmitted)requireAdmitted=true
   else if(arg.startsWith('--locale=')&&locale===null&&LOCALES.includes(arg.slice(9)))locale=arg.slice(9)
   else throw Error('COACH_MODULE_READINESS_ARGUMENT_INVALID:'+arg)
  }
  if(requireAdmitted&&coachId===null)throw Error('COACH_MODULE_READINESS_COACH_REQUIRED')
  if(locale!==null&&!requireAdmitted)throw Error('COACH_MODULE_READINESS_LOCALE_REQUIRES_ADMISSION')
  const modules=await inspect(coachId)
  write(JSON.stringify({scope:'source-only',...(locale?{requiredLocale:locale}:{}),modules},null,2))
  return requireAdmitted&&modules.some(m=>m.admission==='held'||(locale!==null&&!['approved-live','established'].includes(m.locales[locale]?.admission)))?1:0
 }catch(e){error(e instanceof Error?e.message:String(e));return 2}
}

if(process.argv[1]&&fileURLToPath(import.meta.url)===process.argv[1])process.exitCode=await runCoachModuleReadiness(process.argv.slice(2))
