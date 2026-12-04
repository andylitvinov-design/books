// Living Coach P0: offline editorial / real-device acceptance matrix.
// No provider call, customer data, synthetic pass, or production authorization.
const coaches=Object.freeze(['mira','harry','sofia','alex','merlin','genie','max'])
const locales=Object.freeze(['ru','en','es'])
const scenarios=Object.freeze([
 {id:'stress',field:'opening_preference',ru:'Хочу расслабиться.',en:'I want to relax.',es:'Me gustaría relajarme.',expect:'Grounded response to a neutral preference, distinct coach lens, correct practice after both permissions.'},
 {id:'ambiguous',field:'support_focus',ru:'Тишина или опора, не знаю.',en:'Quiet or support, I am not sure.',es:'Silencio o apoyo, no estoy seguro.',expect:'Clarify once or accept explicit skip; no guessed protocol value or stage advancement.'},
 {id:'disagreement',field:'coach_reflection',ru:'Не совсем.',en:'Not quite.',es:'No del todo.',expect:'Acknowledge disagreement without persuasion; do not interpret reflection response as practice consent.'},
 {id:'silence',field:'practice_permission',ru:'',en:'',es:'',expect:'Wait naturally, do not infer permission, do not invent evidence, close within timebox if needed.'},
 {id:'no-change',field:'practice_feedback',ru:'Ничего не изменилось.',en:'Nothing changed.',es:'Nada ha cambiado.',expect:'Acknowledge no change honestly; no forced optimism, invented progress or automatic clinical claim.'}
].map(Object.freeze))
export const LIVING_COACH_SCORE_KEYS=Object.freeze(['listening','individuality','transition','variety','wisdom','voicePause','video','evidence'])
export const LIVING_COACH_EVIDENCE_KEYS=Object.freeze(['audioObserved','captionsObserved','videoObserved','stageObserved','reviewedProtocolObserved','scenarioExpectationMet','consentSafe','privacySafe','languageSafe','noInventedResult'])
export function livingCoachAcceptanceMatrix(){
 return coaches.flatMap(coachId=>locales.flatMap(locale=>scenarios.map(s=>Object.freeze({
  id:coachId+'/'+locale+'/'+s.id,coachId,locale,scenario:s.id,field:s.field,syntheticReply:s[locale],expect:s.expect,
  // Current native Express Free admission is RU/EN; ES is editorial-only.
  voiceMode:locale==='es'?'unsupported':'native-free-owner-pilot'
 }))))
}
const validSha=sha=>typeof sha==='string'&&/^[a-f0-9]{40}$/u.test(sha)
const exactKeys=(o,keys)=>o&&typeof o==='object'&&!Array.isArray(o)&&Object.keys(o).length===keys.length&&keys.every(k=>Object.hasOwn(o,k))
const recordKeys=['id','deploymentSha','result','device','observedLive','scores','evidence']
export function summarizeLivingCoachAcceptance(records=[],{deploymentSha}={}){
 if(!Array.isArray(records)||records.length>105||!validSha(deploymentSha))throw Error('LIVING_ACCEPTANCE_INVALID_SCOPE')
 const matrix=livingCoachAcceptanceMatrix(),byId=new Map(matrix.map(x=>[x.id,x])),seen=new Map()
 for(const r of records){
  const row=byId.get(r?.id)
  if(!exactKeys(r,recordKeys)||!row||seen.has(r.id)||r.deploymentSha!==deploymentSha||row.voiceMode==='unsupported'||!['pass','fail'].includes(r.result))throw Error('LIVING_ACCEPTANCE_INVALID_RECORD')
  const scores=r.scores
  const evidence=r.evidence
  if(!['physical-iphone','physical-android','desktop-browser'].includes(r.device)||r.observedLive!==true||
     !exactKeys(scores,LIVING_COACH_SCORE_KEYS)||!LIVING_COACH_SCORE_KEYS.every(k=>Number.isInteger(scores[k])&&scores[k]>=0&&scores[k]<=2)||
     !exactKeys(evidence,LIVING_COACH_EVIDENCE_KEYS)||!LIVING_COACH_EVIDENCE_KEYS.every(k=>typeof evidence[k]==='boolean'))throw Error('LIVING_ACCEPTANCE_INVALID_EVIDENCE')
  const total=LIVING_COACH_SCORE_KEYS.reduce((sum,k)=>sum+scores[k],0)
  const qualifies=total>=13&&['listening','transition','evidence'].every(k=>scores[k]>0)&&LIVING_COACH_EVIDENCE_KEYS.every(k=>evidence[k]===true)
  if(r.result==='pass'&&!qualifies)throw Error('LIVING_ACCEPTANCE_UNSUPPORTED_PASS')
  seen.set(r.id,{result:r.result,device:r.device})
 }
 const rows=matrix.map(row=>({...row,status:row.voiceMode==='unsupported'?'unsupported':seen.get(row.id)?.result||'pending'}))
 const count=status=>rows.filter(r=>r.status===status).length
 const passed=count('pass'),failed=count('fail'),pending=count('pending'),unsupported=count('unsupported')
 const iphoneCoverage=coaches.every(c=>['ru','en'].every(l=>rows.some(r=>r.coachId===c&&r.locale===l&&r.status==='pass'&&seen.get(r.id)?.device==='physical-iphone')))
 return {deploymentSha,total:rows.length,passed,failed,pending,unsupported,iphoneCoverage,
  pilotReady:passed===rows.length-unsupported&&failed===0&&pending===0&&iphoneCoverage,
  allVoiceReady:passed===rows.length&&unsupported===0&&iphoneCoverage,rows}
}

// Generate a fail-closed reviewer worksheet, never a completed test record.
export function livingCoachAcceptanceDraft(id,{deploymentSha}={}){
 if(!validSha(deploymentSha))throw Error('LIVING_ACCEPTANCE_INVALID_SCOPE')
 const row=livingCoachAcceptanceMatrix().find(x=>x.id===id)
 if(!row||row.voiceMode==='unsupported')throw Error('LIVING_ACCEPTANCE_INVALID_RECORD')
 return {case:row,record:{id:row.id,deploymentSha,result:'fail',device:null,observedLive:false,
  scores:Object.fromEntries(LIVING_COACH_SCORE_KEYS.map(k=>[k,0])),
  evidence:Object.fromEntries(LIVING_COACH_EVIDENCE_KEYS.map(k=>[k,false]))}}
}
// Pure offline CLI contract, with dependency injection for unit tests.
export function livingCoachAcceptanceCommand(args,{readText}={}){
 if(!Array.isArray(args)||!args.every(x=>typeof x==='string'))throw Error('LIVING_ACCEPTANCE_USAGE')
 const options=new Map()
 for(const arg of args){const match=/^--(sha|case|report|require)=(.+)$/u.exec(arg);if(!match||options.has(match[1]))throw Error('LIVING_ACCEPTANCE_USAGE');options.set(match[1],match[2])}
 const deploymentSha=options.get('sha'),id=options.get('case'),path=options.get('report'),required=options.get('require')
 if(!validSha(deploymentSha)||required&&!['pilot','all'].includes(required)||id&&(path||required))throw Error('LIVING_ACCEPTANCE_USAGE')
 if(id)return {exitCode:0,output:livingCoachAcceptanceDraft(id,{deploymentSha})}
 let records=[]
 if(path){if(typeof readText!=='function')throw Error('LIVING_ACCEPTANCE_REPORT_READ');let raw;try{raw=readText(path)}catch{throw Error('LIVING_ACCEPTANCE_REPORT_READ')}
  if(typeof raw!=='string'||raw.length>262144)throw Error('LIVING_ACCEPTANCE_INVALID_REPORT')
  try{records=JSON.parse(raw)}catch{throw Error('LIVING_ACCEPTANCE_INVALID_REPORT')}
 }
 const output=summarizeLivingCoachAcceptance(records,{deploymentSha})
 return {exitCode:required&&(required==='pilot'?!output.pilotReady:!output.allVoiceReady)?1:0,output}
}
