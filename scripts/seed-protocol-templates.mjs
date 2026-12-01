import pg from 'pg'
import { seedProtocolTemplates } from '../lib/coaching/protocol-template-seed.mjs'

if(!process.env.HH_PROTOCOL_SEED_DATABASE_URL)throw Error('HH_PROTOCOL_SEED_DATABASE_URL_REQUIRED')
const client=new pg.Client({connectionString:process.env.HH_PROTOCOL_SEED_DATABASE_URL})
await client.connect()
try {
  await client.query('BEGIN')
  const result=await seedProtocolTemplates(client)
  await client.query('COMMIT')
  console.log(JSON.stringify(result))
} catch(error) {
  await client.query('ROLLBACK')
  throw error
} finally {
  await client.end()
}
