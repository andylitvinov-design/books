// Runs the existing SQL fixture only on the existing disposable App R1 service.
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

export function requireClientMemoryAcceptance(memoryResult,allowanceError){
 const errors=[]
 if(memoryResult.error)errors.push(memoryResult.error)
 else if(memoryResult.status!==0)errors.push(new Error('CLIENT_MEMORY_ACCEPTANCE_FAILED: '+String(memoryResult.status)))
 if(allowanceError)errors.push(allowanceError)
 if(errors.length===1)throw errors[0]
 if(errors.length>1)throw new AggregateError(errors,'CLIENT_MEMORY_AND_FREE_ALLOWANCE_ACCEPTANCE_FAILED')
}

export async function runCoachingFreeAllowanceFixture({
 env=process.env,Client=pg.Client,spawn=spawnSync,read=readFile,log=console.log,
}={}){
 // This existing protected guard accepts one exact CI URI; query overrides,
 // alternate credentials, host, scheme, database and production flags fail.
 const urls=coachingFreeAllowanceCiUrls(env)
 const paths=[FIXTURE,BOUND_STORAGE,ALLOWANCE,HOSTED_IDENTITY].map(path=>fileURLToPath(new URL(path,import.meta.url)))
 const contents=await Promise.all(paths.map(path=>read(path,'utf8')))
 verifyFreeAllowanceFixture(contents[0])
 // libpq must not inherit PGHOSTADDR, PGSERVICE, PGPASSFILE or PGOPTIONS.
 const psqlEnv=Object.fromEntries(Object.entries(env).filter(([key])=>!/^PG/i.test(key)))
 Object.assign(psqlEnv,{
  PGPASSWORD:'synthetic-ci-admin',PGCONNECT_TIMEOUT:'10',PGSSLMODE:'disable',
  PGAPPNAME:'hh-coaching-allowance-ci',
  PGOPTIONS:'-c statement_timeout=90000 -c lock_timeout=10000',
 })
 const version=spawn('psql',['--no-psqlrc','--version'],{env:psqlEnv,encoding:'utf8',timeout:10000})
 if(version.error)throw version.error
 if(version.status!==0||!/^psql \(PostgreSQL\) \d/.test(String(version.stdout).trim()))
  throw new Error('COACHING_ALLOWANCE_PSQL_REQUIRED')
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
  const exists=await control.query('SELECT 1 FROM pg_database WHERE datname=$1',[DATABASE])
  if(exists.rowCount)throw new Error('COACHING_ALLOWANCE_DB_ALREADY_EXISTS')
  await control.query('CREATE DATABASE hh_coaching_allowance_test')
  created=true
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
 }catch(error){errors.push(error)}
 finally{
  // Never drop a preexisting database, including when setup or psql fails.
  if(created){
   try{await control.query('DROP DATABASE hh_coaching_allowance_test WITH (FORCE)')}
   catch(error){errors.push(error)}
  }
  try{await control.end()}catch(error){errors.push(error)}
 }
 if(errors.length===1)throw errors[0]
 if(errors.length>1)throw new AggregateError(errors,'COACHING_ALLOWANCE_EXECUTION_OR_CLEANUP_FAILED')
 log('COACHING_ALLOWANCE_SQL_OK '+JSON.stringify(receipt))
 return receipt
}
