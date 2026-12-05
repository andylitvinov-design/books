import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {
 coachingFreeAllowanceCiUrls,verifyFreeAllowanceFixture,
 runCoachingFreeAllowanceFixture,requireClientMemoryAcceptance,
} from '../scripts/ci-coaching-free-allowance.mjs'

const valid={CI:'true',GITHUB_ACTIONS:'true',NODE_ENV:'test',HH_APP_TEST_RUNTIME:'isolated',
 HH_TEST_ADMIN_DATABASE_URL:'postgres://postgres:synthetic-ci-admin@127.0.0.1:5432/hh_app_test'}
const fixture=readFileSync(new URL('./coaching-free-allowance-isolated.sql',import.meta.url),'utf8')
const bound=readFileSync(new URL('../supabase/migrations/20261128124824_hh_coaching_bound_run_storage_v1_20261128.sql',import.meta.url),'utf8')
const allowance=readFileSync(new URL('../supabase/migrations/20261130161515_hh_coaching_shared_free_allowance.sql',import.meta.url),'utf8')
const hostedIdentity=readFileSync(new URL('../supabase/migrations/20261202221931_hh_coaching_allowance_hosted_jwt_identity.sql',import.meta.url),'utf8')

function setup(options={}){
 const calls=[]
 class Client{
  constructor(config){calls.push({kind:'client',config})}
  async connect(){calls.push({kind:'connect'});if(options.connectError)throw options.connectError}
  async query(sql,values){
   calls.push({kind:'query',sql,values})
   if(sql.startsWith('SELECT 1 FROM pg_database'))return {rowCount:options.exists?1:0}
   if(sql.startsWith('CREATE DATABASE')){if(options.createError)throw options.createError;return {}}
   if(sql.startsWith('DROP DATABASE')){if(options.dropError)throw options.dropError;return {}}
   throw new Error('Unexpected control SQL')
  }
  async end(){calls.push({kind:'end'});if(options.endError)throw options.endError}
 }
 const spawn=(command,args,config)=>{
  calls.push({kind:'spawn',command,args,config})
  if(args.includes('--version'))return options.version??{status:0,stdout:'psql (PostgreSQL) 18.7\n'}
  if(options.sqlThrow)throw options.sqlThrow
  return options.sqlResult??{status:0}
 }
 const read=async path=>{
  calls.push({kind:'read',path})
  if(path.endsWith('/coaching-free-allowance-isolated.sql'))return options.fixture??fixture
  if(path.endsWith('/20261128124824_hh_coaching_bound_run_storage_v1_20261128.sql'))return bound
  if(path.endsWith('/20261130161515_hh_coaching_shared_free_allowance.sql'))return allowance
  if(path.endsWith('/20261202221931_hh_coaching_allowance_hosted_jwt_identity.sql'))return hostedIdentity
  throw new Error('Unexpected fixture read')
 }
 const run=changes=>runCoachingFreeAllowanceFixture({
  env:{...valid,...options.env,...changes},Client,spawn,read,
  log:message=>calls.push({kind:'log',message}),
 })
 return {calls,run}
}

test('allowance runner uses the same exact protected CI service guard and fixed target',()=>{
 const urls=coachingFreeAllowanceCiUrls(valid)
 assert.equal(urls.control,'postgres://postgres:synthetic-ci-admin@127.0.0.1:5432/postgres')
 assert.equal(urls.test,'postgres://postgres:synthetic-ci-admin@127.0.0.1:5432/hh_coaching_allowance_test')
 for(const env of [
  {CI:'false'},{GITHUB_ACTIONS:''},{NODE_ENV:'production'},{HH_APP_TEST_RUNTIME:'production'},{VERCEL:'1'},
  {HH_TEST_ADMIN_DATABASE_URL:'postgres://postgres:synthetic-ci-admin@remote.example:5432/hh_app_test'},
  {HH_TEST_ADMIN_DATABASE_URL:valid.HH_TEST_ADMIN_DATABASE_URL+'?host=remote.example'},
  {HH_TEST_ADMIN_DATABASE_URL:valid.HH_TEST_ADMIN_DATABASE_URL+'#override'},
  {HH_TEST_ADMIN_DATABASE_URL:valid.HH_TEST_ADMIN_DATABASE_URL.replace('postgres://','https://')},
  {HH_TEST_ADMIN_DATABASE_URL:valid.HH_TEST_ADMIN_DATABASE_URL.replace('/hh_app_test','/production')},
  {HH_TEST_ADMIN_DATABASE_URL:valid.HH_TEST_ADMIN_DATABASE_URL.replace('synthetic-ci-admin','other')},
 ])assert.throws(()=>coachingFreeAllowanceCiUrls({...valid,...env}),/ISOLATED_POSTGRES_REQUIRED/)
})

test('an invalid runner environment is rejected before file, binary or database work',async()=>{
 for(const env of [{CI:''},{VERCEL:'1'},{HH_TEST_ADMIN_DATABASE_URL:valid.HH_TEST_ADMIN_DATABASE_URL+'?hostaddr=10.0.0.1'}]){
  const f=setup()
  await assert.rejects(()=>f.run(env),/ISOLATED_POSTGRES_REQUIRED/)
  assert.equal(f.calls.length,0)
 }
})

test('the SQL fixture keeps exactly its four reviewed psql commands',async()=>{
 assert.deepEqual(verifyFreeAllowanceFixture(fixture).metacommands,[
  '\\set ON_ERROR_STOP on',
  '\\ir ../supabase/migrations/20261128124824_hh_coaching_bound_run_storage_v1_20261128.sql',
  '\\i :migration',
  '\\ir ../supabase/migrations/20261202221931_hh_coaching_allowance_hosted_jwt_identity.sql',
 ])
 for(const changed of [
  fixture+'\n\\! arbitrary-command\n',
  fixture.replace('\\i :migration','\\i /unreviewed/file.sql'),
  fixture.replace('\\set ON_ERROR_STOP on','\\set ON_ERROR_STOP off'),
  fixture.replace('\\ir ../supabase','\\ir ../../other'),
  fixture+'\n\\i :migration\n',
 ]){
  const f=setup({fixture:changed})
  await assert.rejects(()=>f.run(),/METACOMMANDS_CHANGED/)
  assert.ok(f.calls.every(call=>call.kind==='read'))
 }
})

test('the exact psql fixture runs once with fixed connection and sanitized libpq environment',async()=>{
 const f=setup({env:{PGHOSTADDR:'203.0.113.4',PGSERVICE:'external',PGSERVICEFILE:'/tmp/other',
  PGPASSFILE:'/tmp/secret',PGOPTIONS:'-c role=other',PGDATABASE:'production',PGPORT:'9999',KEEP_CI:'yes'}})
 const result=await f.run()
 const processes=f.calls.filter(call=>call.kind==='spawn')
 assert.equal(processes.length,2)
 assert.deepEqual(processes[0].args,['--no-psqlrc','--version'])
 const psql=processes[1]
 assert.equal(psql.command,'psql')
 for(const arg of ['--no-psqlrc','--host=127.0.0.1','--port=5432','--username=postgres',
  '--dbname=hh_coaching_allowance_test','--set=ON_ERROR_STOP=1'])assert.ok(psql.args.includes(arg))
 assert.ok(psql.args.some(arg=>arg.startsWith('--file=')&&arg.endsWith('/tests/coaching-free-allowance-isolated.sql')))
 assert.ok(psql.args.some(arg=>arg.startsWith('--set=migration=')&&arg.endsWith('/supabase/migrations/20261130161515_hh_coaching_shared_free_allowance.sql')))
 for(const process of processes){
  assert.equal(process.config.env.PGHOSTADDR,undefined)
  assert.equal(process.config.env.PGSERVICE,undefined)
  assert.equal(process.config.env.PGSERVICEFILE,undefined)
  assert.equal(process.config.env.PGPASSFILE,undefined)
  assert.equal(process.config.env.PGDATABASE,undefined)
  assert.equal(process.config.env.PGPORT,undefined)
  assert.equal(process.config.env.PGPASSWORD,'synthetic-ci-admin')
  assert.equal(process.config.env.PGSSLMODE,'disable')
  assert.equal(process.config.env.PGOPTIONS,'-c statement_timeout=90000 -c lock_timeout=10000')
  assert.equal(process.config.env.KEEP_CI,'yes')
 }
 assert.equal(psql.config.timeout,90000)
 assert.equal(psql.config.killSignal,'SIGKILL')
 const config=f.calls.find(call=>call.kind==='client').config
 assert.equal(config.host,'127.0.0.1')
 assert.equal(config.port,5432)
 assert.equal(config.database,'postgres')
 assert.equal(config.ssl,false)
 const queries=f.calls.filter(call=>call.kind==='query')
 assert.equal(queries.length,3)
 assert.deepEqual(queries[0].values,['hh_coaching_allowance_test'])
 assert.equal(queries[1].sql,'CREATE DATABASE hh_coaching_allowance_test')
 assert.equal(queries[2].sql,'DROP DATABASE hh_coaching_allowance_test WITH (FORCE)')
 assert.equal(f.calls.filter(call=>call.kind==='end').length,1)
 assert.equal(f.calls.at(-1).kind,'log')
 assert.equal(result.database,'hh_coaching_allowance_test')
 assert.equal(result.fixtureSha256,createHash('sha256').update(fixture,'utf8').digest('hex'))
 assert.equal(result.boundStorageSha256,createHash('sha256').update(bound,'utf8').digest('hex'))
 assert.equal(result.allowanceSha256,createHash('sha256').update(allowance,'utf8').digest('hex'))
 assert.equal(result.hostedIdentitySha256,createHash('sha256').update(hostedIdentity,'utf8').digest('hex'))
 assert.match(f.calls.at(-1).message,/^COACHING_ALLOWANCE_SQL_OK /)
})

test('a preexisting database is never changed, claimed, executed or cleaned up',async()=>{
 const f=setup({exists:true})
 await assert.rejects(()=>f.run(),/COACHING_ALLOWANCE_DB_ALREADY_EXISTS/)
 assert.deepEqual(f.calls.filter(call=>call.kind==='query').map(call=>call.sql),['SELECT 1 FROM pg_database WHERE datname=$1'])
 assert.equal(f.calls.filter(call=>call.kind==='spawn').length,1)
 assert.equal(f.calls.filter(call=>call.kind==='end').length,1)
 assert.equal(f.calls.filter(call=>call.kind==='log').length,0)
})

test('failed connection or creation cannot authorize destructive cleanup',async()=>{
 for(const options of [{connectError:new Error('connection failed')},{createError:new Error('create failed')}]){
  const f=setup(options)
  await assert.rejects(()=>f.run(),/failed/)
  assert.equal(f.calls.filter(call=>call.kind==='query'&&call.sql.startsWith('DROP')).length,0)
  assert.equal(f.calls.filter(call=>call.kind==='end').length,1)
  assert.equal(f.calls.filter(call=>call.kind==='log').length,0)
 }
})

test('psql failure, timeout or synchronous throw still clean up only the created database',async()=>{
 for(const options of [
  {sqlResult:{status:1}},{sqlResult:{status:null,signal:'SIGKILL'}},
  {sqlResult:{status:null,error:new Error('psql timeout')}},{sqlThrow:new Error('spawn failed')},
 ]){
  const f=setup(options)
  await assert.rejects(()=>f.run())
  assert.equal(f.calls.filter(call=>call.kind==='query'&&call.sql==='DROP DATABASE hh_coaching_allowance_test WITH (FORCE)').length,1)
  assert.equal(f.calls.filter(call=>call.kind==='end').length,1)
  assert.equal(f.calls.filter(call=>call.kind==='log').length,0)
 }
})

test('cleanup failure cannot publish a SQL PASS and combined failures remain visible',async()=>{
 for(const options of [
  {dropError:new Error('drop failed')},{endError:new Error('close failed')},
  {dropError:new Error('drop failed'),sqlResult:{status:1}},
 ]){
  const f=setup(options)
  const error=await f.run().then(()=>null,error=>error)
  assert.ok(error)
  if(options.sqlResult){
   assert.equal(error.name,'AggregateError')
   assert.equal(error.errors.length,2)
   assert.match(error.errors[0].message,/SQL_FAILED/)
   assert.match(error.errors[1].message,/drop failed/)
  }
  assert.equal(f.calls.filter(call=>call.kind==='end').length,1)
  assert.equal(f.calls.filter(call=>call.kind==='log').length,0)
 }
})

test('a missing or unknown psql binary is rejected before creating any database',async()=>{
 for(const version of [{status:127,stdout:''},{status:0,stdout:'unknown client'}, {error:new Error('ENOENT')}]){
  const f=setup({version})
  await assert.rejects(()=>f.run())
  assert.equal(f.calls.filter(call=>call.kind==='client').length,0)
  assert.equal(f.calls.filter(call=>call.kind==='log').length,0)
 }
})

test('the existing memory result and new SQL result are both mandatory and neither is hidden',()=>{
 assert.equal(requireClientMemoryAcceptance({status:0},undefined),undefined)
 assert.throws(()=>requireClientMemoryAcceptance({status:1},undefined),/CLIENT_MEMORY_ACCEPTANCE_FAILED: 1/)
 assert.throws(()=>requireClientMemoryAcceptance({status:null},undefined),/CLIENT_MEMORY_ACCEPTANCE_FAILED: null/)
 const memoryError=new Error('memory timeout'),sqlError=new Error('SQL fixture failed')
 assert.throws(()=>requireClientMemoryAcceptance({error:memoryError},undefined),error=>error===memoryError)
 assert.throws(()=>requireClientMemoryAcceptance({status:0},sqlError),error=>error===sqlError)
 assert.throws(()=>requireClientMemoryAcceptance({status:1},sqlError),error=>{
  assert.equal(error.name,'AggregateError')
  assert.equal(error.errors.length,2)
  assert.match(error.errors[0].message,/CLIENT_MEMORY_ACCEPTANCE_FAILED/)
  assert.equal(error.errors[1],sqlError)
  return true
 })
})
