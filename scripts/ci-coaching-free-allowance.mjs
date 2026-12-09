// Runs reviewed SQL fixtures only on the existing disposable App R1 service.
import pg from 'pg'
import {spawnSync} from 'node:child_process'
import {readFile} from 'node:fs/promises'
import {fileURLToPath} from 'node:url'
import {createHash} from 'node:crypto'
import {coachingRlsCiUrls} from './ci-coaching-rls-guard.mjs'

const DATABASE='hh_coaching_allowance_test'
const FIXTURE='../tests/coaching-free-allowance-isolated.sql'
const BOUND_STORAGE='../supabase/migrations/20261128124824_hh_coaching_bound_run_storage_v1_20261128.sql'
const ALLOWANCE='../supabase/migrations/20261130161515_hh_coaching_shared_free_allowance.sql'
const HOSTED_IDENTITY='../supabase/migrations/20261202221931_hh_coaching_allowance_hosted_jwt_identity.sql'
const META=[
 '\\set ON_ERROR_STOP on',
 '\\ir '+BOUND_STORAGE,
 '\\i :migration',
 '\\ir '+HOSTED_IDENTITY,
]

// Internal fixed profiles: callers and environment cannot select SQL or a database.
const CAESAR_DATABASE='hh_6022_simli_route_test'
const CAESAR_SOURCES=Object.freeze([
 {
  "key": "bootstrap",
  "path": "../tests/caesar-video-sql-bootstrap.sql",
  "sha256": "3e6ff8f1e60ba3fe953a6b41ea9032778fc08c9b6e0ee1185db9d59a33921957"
 },
 {
  "key": "boundStorage",
  "path": "../supabase/migrations/20261128124824_hh_coaching_bound_run_storage_v1_20261128.sql",
  "sha256": "7a58b088a8f41868c490281fa9b67c050ebc2fcd1140adac55ec3e02c502cfea"
 },
 {
  "key": "allowance",
  "path": "../supabase/migrations/20261130161515_hh_coaching_shared_free_allowance.sql",
  "sha256": "2349e224a1def6f1c002f55466954797273b90c07ed6c2aba4050b85186108d6"
 },
 {
  "key": "foundation",
  "path": "../supabase/migrations/20261130165814_hh_simli_video_reservations.sql",
  "sha256": "58701d9f28c74665264a9e8e7d094fb16824fad3cd5eb5d7be1684bb3eec66de"
 },
 {
  "key": "reconcile",
  "path": "../supabase/migrations/20261130170343_hh_reconcile_expired_caesar_video.sql",
  "sha256": "bc7586f631b71b4dcfd1001d260e160413d296da1218d5b0073892f0cd8939a3"
 },
 {
  "key": "reconcileFixture",
  "path": "../tests/caesar-video-reconcile-isolated.sql",
  "sha256": "ab781a9ec43b42cc7a74609e9c3c234452dfbcdf2efab860b00534c69e2f777b"
 },
 {
  "key": "paired",
  "path": "../supabase/migrations/20261130173116_hh_caesar_paired_voice_window.sql",
  "sha256": "93a4ca0329bb37d6f44b5a995727b91756623a73b908207b181a2dc0eec30e06"
 },
 {
  "key": "pairedFixture",
  "path": "../tests/caesar-paired-voice-isolated.sql",
  "sha256": "c2a1cfb777bed5b8d011f51bd7c0452411498e106b03deb98be3b711cf3fc442"
 }
].map(source=>Object.freeze(source)))
const CAESAR_SEQUENCE=Object.freeze([0,1,2,3,4,5,6,5,7])
const ALLOWANCE_PROFILE=Object.freeze({database:DATABASE,prefix:'COACHING_ALLOWANCE',caesar:false})
const CAESAR_PROFILE=Object.freeze({database:CAESAR_DATABASE,prefix:'CAESAR_VIDEO',caesar:true})

export function coachingFreeAllowanceCiUrls(env=process.env){
 const checked=coachingRlsCiUrls(env)
 const test=new URL(checked.test)
 test.pathname='/'+DATABASE
 return {control:checked.control,test:test.toString()}
}

export function verifyFreeAllowanceFixture(fixture){
 const actual=String(fixture).split(/\r?\n/).filter(line=>/^\s*\\/.test(line))
 if(JSON.stringify(actual)!==JSON.stringify(META))
  throw new Error('COACHING_ALLOWANCE_FIXTURE_METACOMMANDS_CHANGED')
 return {metacommands:[...META]}
}

export function caesarVideoCiUrls(env=process.env){
 const checked=coachingRlsCiUrls(env)
 const test=new URL(checked.test)
 test.pathname='/'+CAESAR_DATABASE
 return {control:checked.control,test:test.toString()}
}

export function verifyCaesarVideoSqlSources(contents){
 if(!Array.isArray(contents)||contents.length!==CAESAR_SOURCES.length)
  throw new Error('CAESAR_VIDEO_SQL_SOURCE_COUNT_CHANGED')
 return CAESAR_SOURCES.map((source,index)=>{
  const content=contents[index]
  if(typeof content!=='string')throw new Error('CAESAR_VIDEO_SQL_SOURCE_MISSING: '+source.key)
  // These exact pinned inputs contain no other backslash command, even inline.
  const commands=content.split(/\r?\n/).filter(line=>line.includes('\\'))
  const expected=['bootstrap','reconcileFixture','pairedFixture'].includes(source.key)
   ?['\\set ON_ERROR_STOP on']:[]
  if(JSON.stringify(commands)!==JSON.stringify(expected))
   throw new Error('CAESAR_VIDEO_SQL_METACOMMANDS_CHANGED: '+source.key)
  const sha256=createHash('sha256').update(content,'utf8').digest('hex')
  if(sha256!==source.sha256)throw new Error('CAESAR_VIDEO_SQL_SOURCE_CHANGED: '+source.key)
  return {key:source.key,path:source.path,sha256}
 })
}

export function requireClientMemoryAcceptance(memoryResult,allowanceError,caesarError){
 const errors=[]
 if(memoryResult.error)errors.push(memoryResult.error)
 else if(memoryResult.status!==0)errors.push(new Error('CLIENT_MEMORY_ACCEPTANCE_FAILED: '+String(memoryResult.status)))
 if(allowanceError)errors.push(allowanceError)
 if(caesarError)errors.push(caesarError)
 if(errors.length===1)throw errors[0]
 if(errors.length>1)throw new AggregateError(errors,caesarError?
  'CLIENT_MEMORY_FREE_ALLOWANCE_AND_CAESAR_ACCEPTANCE_FAILED':'CLIENT_MEMORY_AND_FREE_ALLOWANCE_ACCEPTANCE_FAILED')
}

export async function runCoachingFreeAllowanceFixture(options={}){
 return runSqlProfile(ALLOWANCE_PROFILE,options)
}

export async function runCaesarVideoSqlFixtures(options={}){
 return runSqlProfile(CAESAR_PROFILE,options)
}

async function runSqlProfile(profile,{
 env=process.env,Client=pg.Client,spawn=spawnSync,read=readFile,log=console.log,
 clock=()=>performance.now(),
}={}){
 // This existing protected guard accepts one exact CI URI; query overrides,
 // alternate credentials, host, scheme, database and production flags fail.
 const urls=profile.caesar?caesarVideoCiUrls(env):coachingFreeAllowanceCiUrls(env)
 const sources=profile.caesar?CAESAR_SOURCES.map(source=>source.path):[FIXTURE,BOUND_STORAGE,ALLOWANCE,HOSTED_IDENTITY]
 const paths=sources.map(path=>fileURLToPath(new URL(path,import.meta.url)))
 const contents=await Promise.all(paths.map(path=>read(path,'utf8')))
 const verified=profile.caesar?verifyCaesarVideoSqlSources(contents):verifyFreeAllowanceFixture(contents[0])
 // The P5 chain has one bounded monotonic budget, not nine independent 90s waits.
 const deadline=profile.caesar?clock()+120000:null
 // libpq must not inherit PGHOSTADDR, PGSERVICE, PGPASSFILE or PGOPTIONS.
 const psqlEnv=Object.fromEntries(Object.entries(env).filter(([key])=>!/^PG/i.test(key)))
 Object.assign(psqlEnv,{
  PGPASSWORD:'synthetic-ci-admin',PGCONNECT_TIMEOUT:'10',PGSSLMODE:'disable',
  PGAPPNAME:profile.caesar?'hh-caesar-video-ci':'hh-coaching-allowance-ci',
  PGOPTIONS:'-c statement_timeout=90000 -c lock_timeout=10000',
 })
 const version=spawn('psql',['--no-psqlrc','--version'],{env:psqlEnv,encoding:'utf8',timeout:10000})
 if(version.error)throw version.error
 if(version.status!==0||!/^psql \(PostgreSQL\) \d/.test(String(version.stdout).trim()))
  throw new Error(profile.prefix+'_PSQL_REQUIRED')
 const control=new Client({
  connectionString:urls.control,host:'127.0.0.1',port:5432,user:'postgres',
  password:'synthetic-ci-admin',database:'postgres',ssl:false,
  connectionTimeoutMillis:10000,query_timeout:10000,
  options:'-c statement_timeout=10000 -c lock_timeout=10000',
 })
 let created=false,receipt
 const errors=[]
 try{
  await control.connect()
  const exists=await control.query('SELECT 1 FROM pg_database WHERE datname=$1',[profile.database])
  if(exists.rowCount)throw new Error(profile.prefix+'_DB_ALREADY_EXISTS')
  await control.query('CREATE DATABASE '+profile.database)
  created=true
  if(profile.caesar){
   const steps=[]
   for(const index of CAESAR_SEQUENCE){
    const remaining=Math.floor(deadline-clock())
    if(!Number.isFinite(remaining)||remaining<=0)throw new Error('CAESAR_VIDEO_SQL_TIMEOUT')
    const result=spawn('psql',[
     '--no-psqlrc','--host=127.0.0.1','--port=5432','--username=postgres',
     '--dbname='+profile.database,'--set=ON_ERROR_STOP=1','--file='+paths[index],
    ],{env:psqlEnv,stdio:'inherit',timeout:Math.min(90000,remaining),killSignal:'SIGKILL'})
    if(result.error)throw result.error
    if(result.status!==0)throw new Error('CAESAR_VIDEO_SQL_FAILED: '+verified[index].key+': '+String(result.status))
    steps.push({...verified[index],step:steps.length+1})
   }
   receipt={database:profile.database,psql:String(version.stdout).trim(),steps}
  }else{
   // Keep the exact original psql file, relative include and statement timing.
   const result=spawn('psql',[
    '--no-psqlrc','--host=127.0.0.1','--port=5432','--username=postgres',
    '--dbname='+DATABASE,'--set=ON_ERROR_STOP=1',
    '--set=migration='+paths[2],'--file='+paths[0],
   ],{env:psqlEnv,stdio:'inherit',timeout:90000,killSignal:'SIGKILL'})
   if(result.error)throw result.error
   if(result.status!==0)throw new Error('COACHING_ALLOWANCE_SQL_FAILED: '+String(result.status))
   const digest=source=>createHash('sha256').update(source,'utf8').digest('hex')
   receipt={database:DATABASE,psql:String(version.stdout).trim(),
    fixtureSha256:digest(contents[0]),boundStorageSha256:digest(contents[1]),allowanceSha256:digest(contents[2]),hostedIdentitySha256:digest(contents[3])}
  }
 }catch(error){errors.push(error)}
 finally{
  // Never drop a preexisting database, including when setup or psql fails.
  if(created){
   try{await control.query('DROP DATABASE '+profile.database+' WITH (FORCE)')}
   catch(error){errors.push(error)}
  }
  try{await control.end()}catch(error){errors.push(error)}
 }
 if(errors.length===1)throw errors[0]
 if(errors.length>1)throw new AggregateError(errors,profile.prefix+'_EXECUTION_OR_CLEANUP_FAILED')
 log(profile.prefix+'_SQL_OK '+JSON.stringify(receipt))
 return receipt
}
