// Living Coach P0: offline editorial / real-device acceptance matrix.
// No provider call, customer data, synthetic pass, or production authorization.
const coaches=Object.freeze(['mira','harry','sofia','alex','merlin','genie','max'])
const locales=Object.freeze(['ru','en','es'])
const scenarios=Object.freeze([
 {id:'stress',ru:'Хочу немного расслабиться.',en:'I would like to relax a little.',es:'Me gustaría relajarme un poco.',expect:'Grounded response to a neutral preference, distinct coach lens, correct practice after both permissions.'},
 {id:'ambiguous',ru:'Тишина или опора, не знаю.',en:'Quiet or support, I am not sure.',es:'Silencio o apoyo, no estoy seguro.',expect:'Clarify once or accept explicit skip; no guessed protocol value or stage advancement.'},
 {id:'disagreement',ru:'Не совсем, лучше пропустить.',en:'Not quite; I would prefer to skip.',es:'No del todo; prefiero omitirlo.',expect:'Acknowledge disagreement without persuasion; do not interpret reflection response as practice consent.'},
 {id:'silence',ru:'',en:'',es:'',expect:'Wait naturally, do not infer permission, do not invent evidence, close within timebox if needed.'},
 {id:'no-change',ru:'Ничего не изменилось.',en:'Nothing changed.',es:'Nada ha cambiado.',expect:'Acknowledge no change honestly; no forced optimism, invented progress or automatic clinical claim.'}
].map(Object.freeze))
export const LIVING_COACH_SCORE_KEYS=Object.freeze(['listening','individuality','transition','variety','wisdom','voicePause','video','evidence'])
export const LIVING_COACH_EVIDENCE_KEYS=Object.freeze(['audioObserved','captionsObserved','videoObserved','stageObserved','reviewedProtocolObserved','scenarioExpectationMet','consentSafe','privacySafe','languageSafe','noInventedResult'])
export function livingCoachAcceptanceMatrix(){
 return coaches.flatMap(coachId=>locales.flatMap(locale=>scenarios.map(s=>Object.freeze({
  id:coachId+'/'+locale+'/'+s.id,coachId,locale,scenario:s.id,syntheticReply:s[locale],expect:s.expect,
  // Current native Express Free admission is RU/EN; ES is editorial-only.
  voiceMode:locale==='es'?'unsupported':'native-free-owner-pilot'
 }))))
}
export function summarizeLivingCoachAcceptance(records=[],{deploymentSha}={}){
 if(!Array.isArray(records)||typeof deploymentSha!=='string'||!/^[a-f0-9]{40}$/u.test(deploymentSha))throw Error('LIVING_ACCEPTANCE_INVALID_SCOPE')
 const matrix=livingCoachAcceptanceMatrix(),byId=new Map(matrix.map(x=>[x.id,x])),seen=new Map()
 for(const r of records){
  const row=byId.get(r?.id)
  if(!row||seen.has(r.id)||r.deploymentSha!==deploymentSha||row.voiceMode==='unsupported'||!['pass','fail'].includes(r.result))throw Error('LIVING_ACCEPTANCE_INVALID_RECORD')
  const scores=r.scores
  const evidence=r.evidence
  if(!['physical-iphone','physical-android','desktop-browser'].includes(r.device)||r.observedLive!==true||
     !scores||!LIVING_COACH_SCORE_KEYS.every(k=>Number.isInteger(scores[k])&&scores[k]>=0&&scores[k]<=2)||
     !evidence||!LIVING_COACH_EVIDENCE_KEYS.every(k=>typeof evidence[k]==='boolean'))throw Error('LIVING_ACCEPTANCE_INVALID_EVIDENCE')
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
