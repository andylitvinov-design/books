import pg from 'pg'
import { seedProtocolTemplates, verifyProtocolTemplateParity } from '../lib/coaching/protocol-template-seed.mjs'
import { stageCoachFormatSources } from '../lib/coaching/coach-format-source-stage.mjs'

const args=process.argv.slice(2)
let verifyOnly=false,stageRelease=null,stageCoachFormats=false
for(let i=0;i<args.length;i++){
  if(args[i]==='--verify-only'&&!verifyOnly){verifyOnly=true;continue}
  if(args[i]==='--stage-release'&&stageRelease===null&&args[i+1]&&!args[i+1].startsWith('--')){stageRelease=args[++i];continue}
  if(args[i]==='--stage-coach-formats'&&!stageCoachFormats){stageCoachFormats=true;continue}
  throw Error('EXPECTED_VERIFY_ONLY_OR_STAGE_RELEASE_OR_COACH_FORMATS')
}
if(stageCoachFormats&&stageRelease!==null)throw Error('COACH_FORMAT_SOURCE_MODE_CONFLICT')
if(!process.env.HH_PROTOCOL_SEED_DATABASE_URL)throw Error('HH_PROTOCOL_SEED_DATABASE_URL_REQUIRED')
const client=new pg.Client({connectionString:process.env.HH_PROTOCOL_SEED_DATABASE_URL})
await client.connect()
try {
  await client.query(verifyOnly?'BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY':'BEGIN')
  let result
  if(stageCoachFormats)result=await stageCoachFormatSources(client,{verifyOnly})
  else{
    if(!verifyOnly)await seedProtocolTemplates(client,{stageRelease})
    result=await verifyProtocolTemplateParity(client,{stageRelease})
  }
  await client.query('COMMIT')
  console.log(JSON.stringify(result))
} catch(error) {
  await client.query('ROLLBACK')
  throw error
} finally {
  await client.end()
}
