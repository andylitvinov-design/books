import pg from 'pg'
import { seedProtocolTemplates, verifyProtocolTemplateParity } from '../lib/coaching/protocol-template-seed.mjs'
import { stageCoachFormatSources } from '../lib/coaching/coach-format-source-stage.mjs'
import {stageExpressAnalysisTemplate} from '../lib/coaching/express-analysis-session-template.mjs'

const args=process.argv.slice(2)
let verifyOnly=false,stageRelease=null,stageCoachFormats=false,stageExpressAnalysis=false,stageSexCoaching=false,standardModulesOnly=false,standardModuleId=null,boundariesTrialOnly=false
for(let i=0;i<args.length;i++){
  if(args[i]==='--verify-only'&&!verifyOnly){verifyOnly=true;continue}
  if(args[i]==='--stage-release'&&stageRelease===null&&args[i+1]&&!args[i+1].startsWith('--')){stageRelease=args[++i];continue}
  if(args[i]==='--stage-coach-formats'&&!stageCoachFormats){stageCoachFormats=true;continue}
  if(args[i]==='--stage-express-analysis'&&!stageExpressAnalysis){stageExpressAnalysis=true;continue}
  if(args[i]==='--stage-sex-coaching'&&!stageSexCoaching){stageSexCoaching=true;continue}
  if(args[i]==='--boundaries-trial'&&!boundariesTrialOnly){boundariesTrialOnly=true;continue}
  if(args[i]==='--standard-modules'&&!standardModulesOnly){standardModulesOnly=true;continue}
  if(args[i]==='--standard-module'&&standardModuleId===null&&args[i+1]&&!args[i+1].startsWith('--')){standardModuleId=args[++i];continue}
  throw Error('EXPECTED_VERIFY_ONLY_OR_STAGE_RELEASE_OR_COACH_FORMATS_OR_EXPRESS_ANALYSIS_OR_SEX_COACHING_OR_STANDARD_MODULES')
}
if(Number(stageCoachFormats)+Number(stageRelease!==null)+Number(stageExpressAnalysis)+Number(stageSexCoaching)+Number(standardModulesOnly)+Number(standardModuleId!==null)+Number(boundariesTrialOnly)>1)throw Error('COACH_FORMAT_SOURCE_MODE_CONFLICT')
if(!process.env.HH_PROTOCOL_SEED_DATABASE_URL)throw Error('HH_PROTOCOL_SEED_DATABASE_URL_REQUIRED')
const client=new pg.Client({connectionString:process.env.HH_PROTOCOL_SEED_DATABASE_URL})
await client.connect()
try {
  await client.query(verifyOnly?'BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY':'BEGIN')
  let result
  if(stageExpressAnalysis)result=await stageExpressAnalysisTemplate(client,{verifyOnly})
  else if(stageCoachFormats)result=await stageCoachFormatSources(client,{verifyOnly})
  else if(stageSexCoaching)result=await stageCoachFormatSources(client,{verifyOnly,family:'sex-coaching'})
  else{
    if(!verifyOnly)await seedProtocolTemplates(client,{stageRelease,standardModulesOnly,standardModuleId,boundariesTrialOnly})
    result=await verifyProtocolTemplateParity(client,{stageRelease,standardModulesOnly,standardModuleId,boundariesTrialOnly})
  }
  await client.query('COMMIT')
  console.log(JSON.stringify(result))
} catch(error) {
  await client.query('ROLLBACK')
  throw error
} finally {
  await client.end()
}
