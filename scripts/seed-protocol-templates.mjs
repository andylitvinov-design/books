import pg from 'pg'
import { seedProtocolTemplates, verifyProtocolTemplateParity } from '../lib/coaching/protocol-template-seed.mjs'

const args=process.argv.slice(2)
if(args.length>1||args.length===1&&args[0]!=='--verify-only')throw Error('EXPECTED_NO_ARGUMENTS_OR_VERIFY_ONLY')
const verifyOnly=args[0]==='--verify-only'
if(!process.env.HH_PROTOCOL_SEED_DATABASE_URL)throw Error('HH_PROTOCOL_SEED_DATABASE_URL_REQUIRED')
const client=new pg.Client({connectionString:process.env.HH_PROTOCOL_SEED_DATABASE_URL})
await client.connect()
try {
  await client.query(verifyOnly?'BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY':'BEGIN')
  if(!verifyOnly)await seedProtocolTemplates(client)
  const result=await verifyProtocolTemplateParity(client)
  await client.query('COMMIT')
  console.log(JSON.stringify(result))
} catch(error) {
  await client.query('ROLLBACK')
  throw error
} finally {
  await client.end()
}
