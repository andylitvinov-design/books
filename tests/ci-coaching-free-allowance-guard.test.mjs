import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {
 coachingFreeAllowanceCiUrls,verifyFreeAllowanceFixture,
 runCoachingFreeAllowanceFixture,requireClientMemoryAcceptance,
 caesarVideoCiUrls,verifyCaesarVideoSqlSources,runCaesarVideoSqlFixtures,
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


// P5 extends this already mandatory isolated runner suite; it never changes the CI service.
const caesarPaths=[
 '../tests/caesar-video-sql-bootstrap.sql',
 '../supabase/migrations/20261128124824_hh_coaching_bound_run_storage_v1_20261128.sql',
 '../supabase/migrations/20261130161515_hh_coaching_shared_free_allowance.sql',
 '../supabase/migrations/20261130165814_hh_simli_video_reservations.sql',
 '../supabase/migrations/20261130170343_hh_reconcile_expired_caesar_video.sql',
 '../tests/caesar-video-reconcile-isolated.sql',
 '../supabase/migrations/20261130173116_hh_caesar_paired_voice_window.sql',
 '../tests/caesar-paired-voice-isolated.sql',
]
const caesarContents=caesarPaths.map(path=>readFileSync(new URL(path,import.meta.url),'utf8'))
const caesarKeys=['bootstrap','boundStorage','allowance','foundation','reconcile','reconcileFixture','paired','pairedFixture']
const caesarSequence=[0,1,2,3,4,5,6,5,7]

function setupCaesar(options={}){
 const calls=[]
 let elapsed=0,sqlCount=0
 class Client{
  constructor(config){calls.push({kind:'client',config})}
  async connect(){calls.push({kind:'connect'});if(options.connectError)throw options.connectError}
  async query(sql,values){
   calls.push({kind:'query',sql,values})
   if(sql.startsWith('SELECT 1 FROM pg_database'))return {rowCount:options.exists?1:0}
   if(sql==='CREATE DATABASE hh_6022_simli_route_test'){
    if(options.createError)throw options.createError
    return {}
   }
   if(sql==='DROP DATABASE hh_6022_simli_route_test WITH (FORCE)'){
    if(options.dropError)throw options.dropError
    return {}
   }
   throw new Error('Unexpected Caesar control SQL')
  }
  async end(){calls.push({kind:'end'});if(options.endError)throw options.endError}
 }
 const spawn=(command,args,config)=>{
  calls.push({kind:'spawn',command,args,config})
  if(args.includes('--version'))return options.version??{status:0,stdout:'psql (PostgreSQL) 17.12\n'}
  sqlCount++
  elapsed+=options.advanceBy?.[sqlCount-1]??0
  if(sqlCount===options.failAt){
   if(options.sqlThrow)throw options.sqlThrow
   return options.sqlResult??{status:1}
  }
  return {status:0}
 }
 const read=async path=>{
  calls.push({kind:'read',path})
  const index=caesarPaths.findIndex(file=>path.endsWith(file.slice(2)))
  if(index<0)throw new Error('Unexpected Caesar input')
  if(index===options.readFailAt)throw new Error('Missing Caesar SQL input')
  return options.contents?.[index]??caesarContents[index]
 }
 const run=changes=>runCaesarVideoSqlFixtures({
  env:{...valid,...options.env,...changes},Client,spawn,read,clock:()=>elapsed,
  log:message=>calls.push({kind:'log',message}),
  // Deliberately unsupported overrides cannot select another file or target.
  database:'production',files:['/unreviewed.sql'],profile:'arbitrary',
 })
 return {calls,run}
}

test('Caesar uses only its fixed fresh target on the same exact existing CI service',async()=>{
 assert.deepEqual(caesarVideoCiUrls(valid),{
  control:'postgres://postgres:synthetic-ci-admin@127.0.0.1:5432/postgres',
  test:'postgres://postgres:synthetic-ci-admin@127.0.0.1:5432/hh_6022_simli_route_test',
 })
 for(const changed of [
  {CI:'false'},{GITHUB_ACTIONS:''},{NODE_ENV:'production'},{HH_APP_TEST_RUNTIME:'production'},{VERCEL:'1'},
  {HH_TEST_ADMIN_DATABASE_URL:valid.HH_TEST_ADMIN_DATABASE_URL+'?host=remote.example'},
  {HH_TEST_ADMIN_DATABASE_URL:valid.HH_TEST_ADMIN_DATABASE_URL.replace('127.0.0.1','localhost')},
  {HH_TEST_ADMIN_DATABASE_URL:valid.HH_TEST_ADMIN_DATABASE_URL.replace('/hh_app_test','/hh_6022_simli_route_test')},
 ]){
  const f=setupCaesar()
  await assert.rejects(()=>f.run(changed),/ISOLATED_POSTGRES_REQUIRED/)
  assert.equal(f.calls.length,0)
 }
})

test('all eight Caesar SQL sources are exact reviewed bytes before any connection',()=>{
 const verified=verifyCaesarVideoSqlSources(caesarContents)
 assert.deepEqual(verified.map(source=>source.key),caesarKeys)
 assert.deepEqual(verified.map(source=>source.path),caesarPaths)
 for(let index=0;index<caesarContents.length;index++){
  assert.equal(verified[index].sha256,createHash('sha256').update(caesarContents[index],'utf8').digest('hex'))
  const changed=[...caesarContents]
  changed[index]+='\n-- unreviewed change\n'
  assert.throws(()=>verifyCaesarVideoSqlSources(changed),new RegExp('CAESAR_VIDEO_SQL_SOURCE_CHANGED: '+caesarKeys[index]))
  changed[index]=undefined
  assert.throws(()=>verifyCaesarVideoSqlSources(changed),/SQL_SOURCE_MISSING/)
 }
 assert.throws(()=>verifyCaesarVideoSqlSources(caesarContents.slice(1)),/SQL_SOURCE_COUNT_CHANGED/)
 assert.throws(()=>verifyCaesarVideoSqlSources([...caesarContents,'extra']),/SQL_SOURCE_COUNT_CHANGED/)
 assert.throws(()=>verifyCaesarVideoSqlSources(null),/SQL_SOURCE_COUNT_CHANGED/)
})

test('Caesar rejects extra psql commands, changed inputs and missing inputs before binary or database work',async()=>{
 for(const injection of ['\n\\! command\n','\nselect 1; \\connect production\n','\n\\i arbitrary.sql\n']){
  const changed=[...caesarContents]
  changed[0]+=injection
  const f=setupCaesar({contents:changed})
  await assert.rejects(()=>f.run(),/SQL_METACOMMANDS_CHANGED/)
  assert.ok(f.calls.every(call=>call.kind==='read'))
 }
 for(let index=0;index<caesarContents.length;index++){
  const changed=[...caesarContents]
  changed[index]+='\n'
  const f=setupCaesar({contents:changed})
  await assert.rejects(()=>f.run(),/SQL_SOURCE_CHANGED/)
  assert.ok(f.calls.every(call=>call.kind==='read'))
  const missing=setupCaesar({readFailAt:index})
  await assert.rejects(()=>missing.run(),/Missing Caesar SQL input/)
  assert.ok(missing.calls.every(call=>call.kind==='read'))
 }
})

test('Caesar executes foundation then reconcile fixture and both fixtures after paired replacement',async()=>{
 const f=setupCaesar({env:{
  PGHOSTADDR:'203.0.113.4',PGSERVICE:'external',PGSERVICEFILE:'/tmp/other',PGPASSFILE:'/tmp/secret',
  PGOPTIONS:'-c role=other',PGDATABASE:'production',PGPORT:'9999',pgsslmode:'require',KEEP_CI:'yes',
  HH_CAESAR_TEST_DATABASE:'production',HH_CAESAR_SQL_FILE:'/unreviewed.sql',
 }})
 const receipt=await f.run()
 const processes=f.calls.filter(call=>call.kind==='spawn')
 assert.equal(processes.length,10)
 assert.deepEqual(processes[0].args,['--no-psqlrc','--version'])
 const steps=processes.slice(1)
 assert.deepEqual(steps.map(call=>call.args.find(arg=>arg.startsWith('--file=')).split('/').at(-1)),
  caesarSequence.map(index=>caesarPaths[index].split('/').at(-1)))
 for(const step of steps){
  assert.equal(step.command,'psql')
  assert.equal(step.args.length,7)
  for(const arg of ['--no-psqlrc','--host=127.0.0.1','--port=5432','--username=postgres',
   '--dbname=hh_6022_simli_route_test','--set=ON_ERROR_STOP=1'])assert.ok(step.args.includes(arg))
  assert.equal(step.args.some(arg=>arg.startsWith('--set=migration=')),false)
  assert.equal(step.config.timeout,90000)
  assert.equal(step.config.killSignal,'SIGKILL')
  assert.equal(step.config.stdio,'inherit')
 }
 for(const process of processes){
  for(const key of ['PGHOSTADDR','PGSERVICE','PGSERVICEFILE','PGPASSFILE','PGDATABASE','PGPORT','pgsslmode'])
   assert.equal(process.config.env[key],undefined)
  assert.equal(process.config.env.PGPASSWORD,'synthetic-ci-admin')
  assert.equal(process.config.env.PGSSLMODE,'disable')
  assert.equal(process.config.env.PGAPPNAME,'hh-caesar-video-ci')
  assert.equal(process.config.env.PGOPTIONS,'-c statement_timeout=90000 -c lock_timeout=10000')
  assert.equal(process.config.env.KEEP_CI,'yes')
 }
 const config=f.calls.find(call=>call.kind==='client').config
 assert.equal(config.connectionString,'postgres://postgres:synthetic-ci-admin@127.0.0.1:5432/postgres')
 assert.equal(config.database,'postgres')
 assert.equal(config.host,'127.0.0.1')
 assert.equal(config.port,5432)
 assert.equal(config.ssl,false)
 assert.equal(config.query_timeout,10000)
 assert.deepEqual(f.calls.filter(call=>call.kind==='query').map(call=>[call.sql,call.values]),[
  ['SELECT 1 FROM pg_database WHERE datname=$1',['hh_6022_simli_route_test']],
  ['CREATE DATABASE hh_6022_simli_route_test',undefined],
  ['DROP DATABASE hh_6022_simli_route_test WITH (FORCE)',undefined],
 ])
 assert.equal(receipt.database,'hh_6022_simli_route_test')
 assert.deepEqual(receipt.steps.map(step=>step.key),caesarSequence.map(index=>caesarKeys[index]))
 for(const [position,index] of caesarSequence.entries()){
  assert.equal(receipt.steps[position].step,position+1)
  assert.equal(receipt.steps[position].sha256,createHash('sha256').update(caesarContents[index],'utf8').digest('hex'))
 }
 assert.equal(f.calls.at(-1).kind,'log')
 assert.match(f.calls.at(-1).message,/^CAESAR_VIDEO_SQL_OK /)
 assert.equal(f.calls.filter(call=>call.kind==='end').length,1)
})

test('each of the nine Caesar SQL stages is mandatory and failure stops later SQL but retains cleanup',async()=>{
 for(let failAt=1;failAt<=9;failAt++){
  const f=setupCaesar({failAt})
  await assert.rejects(()=>f.run(),new RegExp('CAESAR_VIDEO_SQL_FAILED: '+caesarKeys[caesarSequence[failAt-1]]+': 1'))
  assert.equal(f.calls.filter(call=>call.kind==='spawn').length,1+failAt)
  assert.equal(f.calls.filter(call=>call.kind==='query'&&call.sql==='DROP DATABASE hh_6022_simli_route_test WITH (FORCE)').length,1)
  assert.equal(f.calls.filter(call=>call.kind==='end').length,1)
  assert.equal(f.calls.filter(call=>call.kind==='log').length,0)
 }
})

test('Caesar refuses existing databases and invalid psql without dropping anything',async()=>{
 const existing=setupCaesar({exists:true})
 await assert.rejects(()=>existing.run(),/CAESAR_VIDEO_DB_ALREADY_EXISTS/)
 assert.deepEqual(existing.calls.filter(call=>call.kind==='query').map(call=>call.sql),['SELECT 1 FROM pg_database WHERE datname=$1'])
 assert.equal(existing.calls.filter(call=>call.kind==='spawn').length,1)
 assert.equal(existing.calls.filter(call=>call.kind==='end').length,1)
 for(const version of [{status:127,stdout:''},{status:0,stdout:'unknown client'},{error:new Error('ENOENT')}]){
  const f=setupCaesar({version})
  await assert.rejects(()=>f.run())
  assert.equal(f.calls.filter(call=>call.kind==='client').length,0)
  assert.equal(f.calls.filter(call=>call.kind==='log').length,0)
 }
 for(const options of [{connectError:new Error('connect failed')},{createError:new Error('create failed')}]){
  const f=setupCaesar(options)
  await assert.rejects(()=>f.run(),/failed/)
  assert.equal(f.calls.filter(call=>call.kind==='query'&&call.sql.startsWith('DROP')).length,0)
  assert.equal(f.calls.filter(call=>call.kind==='end').length,1)
 }
})

test('Caesar uses one bounded monotonic chain deadline and preserves process timeout failures',async()=>{
 const f=setupCaesar({advanceBy:[90000,30000]})
 await assert.rejects(()=>f.run(),/CAESAR_VIDEO_SQL_TIMEOUT/)
 const processes=f.calls.filter(call=>call.kind==='spawn'&&!call.args.includes('--version'))
 assert.equal(processes.length,2)
 assert.equal(processes[0].config.timeout,90000)
 assert.equal(processes[1].config.timeout,30000)
 assert.equal(f.calls.filter(call=>call.kind==='query'&&call.sql.startsWith('DROP')).length,1)
 assert.equal(f.calls.filter(call=>call.kind==='log').length,0)
 for(const options of [
  {failAt:6,sqlResult:{status:null,signal:'SIGKILL'}},
  {failAt:8,sqlResult:{status:null,error:new Error('psql timeout')}},
  {failAt:9,sqlThrow:new Error('spawn failed')},
 ]){
  const stopped=setupCaesar(options)
  await assert.rejects(()=>stopped.run())
  assert.equal(stopped.calls.filter(call=>call.kind==='query'&&call.sql.startsWith('DROP')).length,1)
  assert.equal(stopped.calls.filter(call=>call.kind==='log').length,0)
 }
})

test('Caesar cleanup failures cannot publish PASS and never replace earlier execution errors',async()=>{
 for(const options of [{dropError:new Error('drop failed')},{endError:new Error('close failed')}]){
  const f=setupCaesar(options)
  await assert.rejects(()=>f.run(),/failed/)
  assert.equal(f.calls.filter(call=>call.kind==='end').length,1)
  assert.equal(f.calls.filter(call=>call.kind==='log').length,0)
 }
 const sqlError=new Error('original SQL error'),dropError=new Error('drop failed'),endError=new Error('close failed')
 const f=setupCaesar({failAt:8,sqlThrow:sqlError,dropError,endError})
 await assert.rejects(()=>f.run(),error=>{
  assert.equal(error.name,'AggregateError')
  assert.equal(error.message,'CAESAR_VIDEO_EXECUTION_OR_CLEANUP_FAILED')
  assert.deepEqual(error.errors,[sqlError,dropError,endError])
  return true
 })
 assert.equal(f.calls.filter(call=>call.kind==='log').length,0)
})

test('existing memory orchestration runs allowance and Caesar once after every child-result combination',async()=>{
 const entry=readFileSync(new URL('../scripts/ci-client-memory-rls.mjs',import.meta.url),'utf8')
 const AsyncFunction=Object.getPrototypeOf(async function(){}).constructor
 const execute=new AsyncFunction('pg','spawnSync','coachingFreeAllowanceCiUrls',
  'runCoachingFreeAllowanceFixture','runCaesarVideoSqlFixtures','requireClientMemoryAcceptance','process','URL',
  entry.replace(/^import .*$/gm,''))
 for(let mask=0;mask<8;mask++){
  const calls=[]
  class Client{
   async connect(){calls.push('connect')}
   async query(sql){calls.push(sql);return {rowCount:0}}
   async end(){calls.push('end')}
  }
  const memoryError=new Error('memory child failed'),allowanceError=new Error('allowance failed'),caesarError=new Error('Caesar failed')
  const errors=[mask&1?memoryError:null,mask&2?allowanceError:null,mask&4?caesarError:null].filter(Boolean)
  const result=await execute({Client},()=>{
   calls.push('memory')
   return mask&1?{error:memoryError}:{status:0}
  },coachingFreeAllowanceCiUrls,async()=>{
   calls.push('allowance')
   if(mask&2)throw allowanceError
  },async()=>{
   calls.push('caesar')
   if(mask&4)throw caesarError
  },requireClientMemoryAcceptance,{env:valid,execPath:'synthetic-node'},URL).then(()=>null,error=>error)
  assert.deepEqual(calls.filter(call=>['memory','allowance','caesar'].includes(call)),['memory','allowance','caesar'])
  if(!errors.length)assert.equal(result,null)
  else if(errors.length===1)assert.equal(result,errors[0])
  else{
   assert.equal(result.name,'AggregateError')
   assert.deepEqual(result.errors,errors)
   assert.equal(result.message,mask&4?'CLIENT_MEMORY_FREE_ALLOWANCE_AND_CAESAR_ACCEPTANCE_FAILED':
    'CLIENT_MEMORY_AND_FREE_ALLOWANCE_ACCEPTANCE_FAILED')
  }
 }
})
