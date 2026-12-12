// Immutable editorial source staging; never authorizes a course run,
// published head, provider, consent, enrollment, checkout or voice session.
import {canonicalJSON} from '../assessments/contracts.js'
import {coachFormatDraftTemplates} from './coach-format-draft-templates.mjs'
import {sexCoachingProtocolDraftTemplates,SEX_COACHING_PROTOCOL_VARIANT,isSexCoachingReservedSession} from './sex-coaching-protocol-drafts.mjs'
import {validateProtocolTemplate} from './protocol-template-contract.mjs'
const scopeKey=t=>JSON.stringify([t.sessionId,t.releaseId])
const versionKey=t=>JSON.stringify([t.sessionId,t.releaseId,t.templateVersion])
const expectedCounts={'basic-coaching:standard':1,'dreams-coaching:standard':6,'advanced-anti-stress:standard':8,'advanced-anti-stress:relaxed-style':8,'bright-mind-coaching:tao':4,'bright-mind-coaching:olympus':4,'bright-mind-coaching:kemet':4}
const sexCounts=Object.fromEntries(Object.entries({sex_express:1,sensual_awakening:14,sex_pro:8,sex_couples:4,erotic_fantasies:8,sex_resources:8}).map(([key,count])=>[key+':'+SEX_COACHING_PROTOCOL_VARIANT,count]))
export function coachFormatSourceInventory({family='coach-formats'}={}){
 if(!['coach-formats','sex-coaching'].includes(family))throw Error('COACH_FORMAT_SOURCE_MODE_INVALID')
 const templates=(family==='sex-coaching'?sexCoachingProtocolDraftTemplates():coachFormatDraftTemplates()).map(validateProtocolTemplate)
 const expected=family==='sex-coaching'?sexCounts:expectedCounts
 const counts={}
 const total=Object.values(expected).reduce((sum,n)=>sum+n,0)
 if(templates.length!==total||new Set(templates.map(scopeKey)).size!==total||new Set(templates.map(versionKey)).size!==total)throw Error('COACH_FORMAT_SOURCE_INVENTORY_MISMATCH')
 for(const t of templates){
  const key=t.programId+':'+t.variant
  if(!Object.hasOwn(expected,key)||t.releaseId!==t.variant||!t.templateVersion.includes('-protocol-draft-')||t.templateVersion!==t.schemaVersion)throw Error('COACH_FORMAT_SOURCE_SCOPE_MISMATCH')
  counts[key]=(counts[key]||0)+1
 }
 if(canonicalJSON(counts)!==canonicalJSON(expected))throw Error('COACH_FORMAT_SOURCE_INVENTORY_MISMATCH')
 return templates
}
// Caller uses the existing privileged maintenance transaction. Exact authorial
// source mismatch is a hard error, not a mutable update or a new release.
export async function stageCoachFormatSources(db,{verifyOnly=false,family='coach-formats'}={}){
 if(typeof verifyOnly!=='boolean')throw Error('COACH_FORMAT_SOURCE_MODE_INVALID')
 const inventory=coachFormatSourceInventory({family})
 // Lock the existing registry table against concurrent head publication only
 // during explicit staging. Verification uses a read-only repeatable snapshot.
 if(!verifyOnly)await db.query('lock table app_private.protocol_template_heads in share row exclusive mode')
 const {rows:heads}=await db.query('select session_id,release_id,version from app_private.protocol_template_heads')
 const scopes=new Set(inventory.map(scopeKey))
 if(heads.some(r=>scopes.has(JSON.stringify([r.session_id,r.release_id]))||(family==='sex-coaching'&&isSexCoachingReservedSession(r.session_id))))throw Error('COACH_FORMAT_SOURCE_ALREADY_PUBLISHED')
 let inserted=0
 for(const t of inventory){
  const args=[t.sessionId,t.releaseId,t.templateVersion]
  if(!verifyOnly){
   const result=await db.query('insert into app_private.protocol_templates(session_id,release_id,version,payload) values($1,$2,$3,$4) on conflict do nothing', [...args,t])
   if(![0,1].includes(result.rowCount))throw Error('COACH_FORMAT_SOURCE_INSERT_UNCONFIRMED')
   inserted+=result.rowCount
  }
  const {rows}=await db.query('select payload from app_private.protocol_templates where session_id=$1 and release_id=$2 and version=$3',args)
  if(rows.length!==1||canonicalJSON(rows[0].payload)!==canonicalJSON(t))throw Error('COACH_FORMAT_SOURCE_CONTENT_MISMATCH '+t.sessionId)
 }
 const {rows:after}=await db.query('select session_id,release_id,version from app_private.protocol_template_heads')
 if(canonicalJSON(heads.slice().sort((a,b)=>JSON.stringify(a).localeCompare(JSON.stringify(b))))!==canonicalJSON(after.slice().sort((a,b)=>JSON.stringify(a).localeCompare(JSON.stringify(b)))))throw Error('COACH_FORMAT_SOURCE_HEAD_CHANGED')
 return {mode:verifyOnly?'verify':'stage',sources:inventory.length,inserted,admitted:0,headsChanged:0}
}
