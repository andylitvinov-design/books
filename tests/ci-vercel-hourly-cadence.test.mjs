import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
const workflow=readFileSync(new URL('../.github/workflows/hh-hourly-vercel-production.yml',import.meta.url),'utf8')

test('Vercel workflow keeps off-peak wakeups with one trusted publisher',()=>{
  assert.match(workflow,/cron:\s*'13,43 \* \* \* \*'/)
  assert.doesNotMatch(workflow,/cron:\s*'0 \* \* \* \*'/)
  assert.match(workflow,/HH_VERCEL_HOURLY_ENABLED/)
  assert.match(workflow,/refs\/heads\/codex\/public-book-library/)
})

test('routine production releases skip any build already started in rolling 90 minutes',()=>{
  assert.match(workflow,/cutoff_ms="\$\(\( \$\(date -u \+%s\) \* 1000 - 5400000 \)\)"/)
  assert.match(workflow,/\.created \/\/ \.createdAt \/\/ 0/)
  assert.match(workflow,/\.target == "production"/)
  assert.match(workflow,/Production deployment created within the last 90 minutes/)
  assert.match(workflow,/Production build still in progress/)
  assert.match(workflow,/concurrency:[\s\S]*cancel-in-progress: false/)
})

// Extract the literal Bash block by YAML indentation, not by a later comment.
function publisherBashStep(id){
  const lines=workflow.split('\n')
  const ids=lines.flatMap((line,i)=>line===`        id: ${id}`?[i]:[])
  assert.equal(ids.length,1,`expected exactly one publisher step ${id}`)
  const next=lines.findIndex((line,i)=>i>ids[0]&&/^      - /.test(line))
  const end=next===-1?lines.length:next
  const run=lines.findIndex((line,i)=>i>ids[0]&&i<end&&line==='        run: |')
  assert.ok(run>=0,`missing bash block for ${id}`)
  const body=[]
  for(let i=run+1;i<end;i++){
    if(lines[i].trim()===''){body.push('');continue}
    if(!lines[i].startsWith('          '))break
    body.push(lines[i])
  }
  assert.ok(body.some(line=>line.trim()),`empty bash block for ${id}`)
  return body.join('\n').trimEnd()
}

test('publisher shell fixtures isolate each YAML step without swallowing the next step',()=>{
  const gate=publisherBashStep('gate')
  const delta=publisherBashStep('scenario_delta')
  assert.match(gate,/echo 'run=true' >> "\$GITHUB_OUTPUT"$/)
  assert.doesNotMatch(gate,/^      - name:|echo 'seed=true'/m)
  assert.match(delta,/echo 'seed=true' >> "\$GITHUB_OUTPUT"$/)
  assert.match(delta,/echo 'seed=false' >> "\$GITHUB_OUTPUT"/)
  assert.doesNotMatch(delta,/^      - name:|echo 'run=true'/m)
  assert.throws(()=>publisherBashStep('missing-step'))
})

test('published standard module delta is fail-closed and unchanged rosters do not seed',async()=>{
  const {spawnSync}=await import('node:child_process')
  const {mkdtempSync,writeFileSync,rmSync}=await import('node:fs')
  const {tmpdir}=await import('node:os')
  const {join}=await import('node:path')
  const delta=publisherBashStep('scenario_delta')
  const expected='1'.repeat(40),live='2'.repeat(40),blob='3'.repeat(40)
  const content=rows=>Buffer.from('// Generated fixture\nexport const STANDARD_SCENARIO_PUBLIC_ROWS='+JSON.stringify(rows,null,2)+'\n').toString('base64')
  const head={sha:blob,content:content([{id:'module_test_v1',revision:1}])}
  const repacked={sha:'4'.repeat(40),content:content([{revision:1,id:'module_test_v1'}])}
  const changed={...repacked,content:content([{revision:2,id:'module_test_v1'}])}
  const mock=`
    gh() {
      case "$2" in
        */branches/codex%2Fpublic-book-library) printf '%s\\n' "$PROTECTED";;
        */contents/lib/coaching/scenario-modules/public-index.mjs?ref="$EXPECTED_SHA")
          [[ -n "$HEAD_RECORD" ]] || return 22
          printf '%s\\n' "$HEAD_RECORD";;
        */contents/lib/coaching/scenario-modules/public-index.mjs?ref="$LIVE_SHA")
          [[ -n "$LIVE_RECORD" ]] || return 22
          printf '%s\\n' "$LIVE_RECORD";;
        *) return 99;;
      esac
    }
  `
  const run=(inputs={})=>{
    const dir=mkdtempSync(join(tmpdir(),'hh-scenario-delta-')),output=join(dir,'outputs')
    try{
      writeFileSync(output,'')
      const result=spawnSync('bash',['-c',mock+delta],{encoding:'utf8',env:{...process.env,EXPECTED_SHA:expected,LIVE_SHA:live,PROTECTED:'true',HEAD_RECORD:JSON.stringify(head),LIVE_RECORD:JSON.stringify(head),GITHUB_OUTPUT:output,...inputs}})
      return {...result,outputs:readFileSync(output,'utf8')}
    }finally{rmSync(dir,{recursive:true,force:true})}
  }
  for(const [inputs,seed] of [[{},false],[{HEAD_RECORD:JSON.stringify({...head,content:content([])})},false],[{LIVE_RECORD:JSON.stringify(repacked)},false],[{LIVE_RECORD:JSON.stringify(changed)},true],[{LIVE_RECORD:JSON.stringify({...repacked,content:content({id:'wrong'})})},true],[{LIVE_RECORD:''},true],[{LIVE_SHA:''},true],[{LIVE_SHA:'invalid'},true]]){
    const result=run(inputs)
    assert.equal(result.status,0,result.stdout+result.stderr)
    assert.deepEqual(result.outputs.trim().split('\n'),['seed='+seed])
  }
  for(const inputs of [{PROTECTED:'false'},{EXPECTED_SHA:'invalid'},{HEAD_RECORD:''},{HEAD_RECORD:JSON.stringify({...head,sha:'invalid'})},{HEAD_RECORD:JSON.stringify({...head,content:content({id:'wrong'})})},{HEAD_RECORD:JSON.stringify({...head,content:'invalid-base64'})}]){
    const result=run(inputs)
    assert.notEqual(result.status,0,result.stdout+result.stderr)
    assert.equal(result.outputs,'')
  }
})

async function publisherGateFixture(){
  const {spawnSync} = await import('node:child_process')
  const sha = '0123456789012345678901234567890123456789'
  const otherSha = '1'.repeat(40)
  const domain = 'holistichouse.vercel.app'
  const ready = {id: 'dpl_Expected', target: 'production', readyState: 'READY', meta: {githubCommitSha: sha}}
  const gate = publisherBashStep('gate')
  const mock = `
    date() {
      case "$*" in
        '+%H%M') printf '1200\\n';;
        '-u +%s') printf '1800000000\\n';;
        *) return 99;;
      esac
    }
    git() { printf '%s\\trefs/heads/codex/public-book-library\\n' "$EXPECTED"; }
    curl() {
      case "$*" in
        *'/v6/deployments?'*) printf '%s\\n' "$HISTORY";;
        *'/v13/deployments/holistichouse.vercel.app?'*)
          [[ -n "$ALIAS_RECORD" ]] || return 22
          printf '%s\\n' "$ALIAS_RECORD";;
        *) return 99;;
      esac
    }
  `
  const run = (aliasRecord,deployments=[{...ready,created:1799990000000}],inputs={}) => spawnSync('bash', ['-c', mock + gate], {
    encoding: 'utf8',
    env: {
      ...process.env,
      EXPECTED: sha,
      GITHUB_OUTPUT: '/dev/null',
      GITHUB_TOKEN: 'test-only',
      VERCEL_TOKEN: 'test-only',
      EMERGENCY: 'false',
      PREBUILT_TEST: 'false',
      HISTORY: JSON.stringify({deployments}),
      ...inputs,
      ALIAS_RECORD: aliasRecord ? JSON.stringify(aliasRecord) : '',
    },
  })

  return {sha,otherSha,domain,ready,run}
}

test('a previously READY production SHA is only reported live when the canonical alias serves it', async () => {
  const {otherSha,domain,ready,run}=await publisherGateFixture()
  for (const aliasRecord of [
    {...ready, id: 'dpl_Older', meta: {githubCommitSha: otherSha}, alias: [domain]},
    {...ready, id: 'dpl_Unlisted', alias: [domain]},
    {...ready, alias: ['preview.example']},
    null,
  ]) {
    const mismatch = run(aliasRecord)
    assert.equal(mismatch.status, 1, mismatch.stdout + mismatch.stderr)
    assert.match(mismatch.stdout, /canonical production could not be verified/)
  }

  const live = run({...ready, alias: [domain]})
  assert.equal(live.status, 0, live.stderr)
  assert.match(live.stdout, /Canonical production already serves dpl_Expected/)
})

test('a recorded failed production request cannot automatically bill the same source again',async()=>{
  const {sha,otherSha,ready,run}=await publisherGateFixture()
  const canceled={...ready,readyState:undefined,state:'CANCELED',created:1799990000000}
  const failed={...canceled,state:undefined,readyState:'ERROR'}
  for(const prior of [canceled,failed,{...canceled,state:'BLOCKED'}]){
    const result=run(null,[prior])
    assert.equal(result.status,1,result.stdout+result.stderr)
    assert.match(result.stdout,/previous production request for .* cannot be retried automatically/)
    assert.ok(result.stdout.includes(sha))
  }
  for(const prior of [{...canceled,target:'preview'},{...failed,meta:{githubCommitSha:otherSha}}]){
    const result=run(null,[prior])
    assert.equal(result.status,0,result.stdout+result.stderr)
  }
  for(const inputs of [{EMERGENCY:'true'},{PREBUILT_TEST:'true'}]){
    const result=run(null,[canceled],inputs)
    assert.equal(result.status,0,result.stdout+result.stderr)
  }
})

test('daytime emergency Deploy Now and guarded cleanup remain available',()=>{
  assert.match(workflow,/workflow_dispatch:/)
  assert.match(workflow,/emergency:[\s\S]*type: boolean/)
  assert.match(workflow,/if \[\[ "\$EMERGENCY" != "true" && "\$PREBUILT_TEST" != "true" \]\]; then/)
  assert.match(workflow,/if \[\[ "\$EMERGENCY" == "true" \]\]; then url="\$url&forceNew=1"/)
  assert.match(workflow,/github\.event_name == 'workflow_dispatch' && inputs\.cleanup_mode != 'off'/)
  assert.doesNotMatch(workflow,/push:\s*\n\s*branches:/)
})

test('hourly release recovers previously accepted minimal GitSource POST and reports sanitized errors',()=>{
  assert.match(workflow,/payload=.*gitSource:/)
  assert.match(workflow,/repoId:1229814825,ref:"codex\/public-book-library",sha:/)
  assert.doesNotMatch(workflow,/meta:\{hhReleaseController/)
  assert.match(workflow,/http_status=.*curl -sS --max-time 30/)
  assert.match(workflow,/if \[\[ "\$http_status" != "200" && "\$http_status" != "201" \]\]; then/)
  assert.match(workflow,/error_code=.*jq -r '.error.code/)
  assert.match(workflow,/code=\$error_code/)
  assert.match(workflow,/No automatic retry/)
  assert.match(workflow,/response_file=.*mktemp/)
  assert.doesNotMatch(workflow,/echo "\$response"/)
})

test('hourly 400 diagnostics preserve fields without leaking error text or retrying POST',()=>{
  assert.match(workflow,/error_field=.*jq -r/);
  assert.match(workflow,/\.error\.errors \/\/ \.error\.details \/\/ \.error\.validationErrors/);
  assert.match(workflow,/case "\$error_field" in gitSource\|gitSource\.\*\|name\|project\|target/);
  assert.match(workflow,/code=\$error_code, field=\$error_field/);
  assert.doesNotMatch(workflow,/echo "\$\(cat "\$response_file"\)"/);
  assert.doesNotMatch(workflow,/\bcurl[^\n]*--retry[^\n]*-X POST|\bcurl[^\n]*-X POST[^\n]*--retry/);
  assert.match(workflow,/No automatic retry/);
  assert.match(workflow,/Production deployment created within the last 90 minutes/);
  assert.match(workflow,/Canonical production already serves/);
  assert.doesNotMatch(workflow,/skipAutoDetectionConfirmation|forceNew=1.*cron/);
});

test('trusted native merge-controller completion wakes the SAME guarded publisher',()=>{
  const top=workflow.slice(0,workflow.indexOf('jobs:'))
  const pub=workflow.slice(workflow.indexOf('  publish:'),workflow.indexOf('  cleanup:'))
  assert.match(top,/workflow_run:/)
  assert.match(top,/workflows: \['HH native auto-merge'\]/)
  assert.doesNotMatch(top,/workflows:.*HH closed PR Actions cleanup/)
  assert.match(pub,/github\.event_name == 'workflow_run'/)
  assert.match(pub,/github\.event\.workflow_run\.event == 'workflow_run'/)
  assert.match(pub,/github\.event\.workflow_run\.head_branch == 'codex\/bootstrap-books'/)
  assert.match(pub,/github\.event\.workflow_run\.path == '\.github\/workflows\/hh-native-auto-merge\.yml'/)
  assert.match(pub,/github\.event\.workflow_run\.repository\.full_name == github\.repository/)
  assert.match(pub,/github\.event\.workflow_run\.conclusion == 'success'/)
  assert.match(pub,/github\.event\.workflow_run\.head_repository\.full_name == github\.repository/)
  assert.match(pub,/vars\.HH_VERCEL_HOURLY_ENABLED == 'true'/)
  assert.match(pub,/cutoff_ms=.*5400000/)
  assert.match(pub,/Canonical production already serves/)
  assert.match(pub,/ref: \$\{\{ steps\.gate\.outputs\.sha \}\}/)
  assert.doesNotMatch(pub,/github\.event\.pull_request\.head\.sha|github\.event\.workflow_run\.head_sha/)
})

test('Toronto night freeze applies before gate and before POST, including emergency',()=>{
  const pub=workflow.slice(workflow.indexOf('  publish:'),workflow.indexOf('  cleanup:'))
  const gate=pub.slice(pub.indexOf('id: gate'),pub.indexOf('Deploy exact production SHA'))
  const post=pub.slice(pub.indexOf('Deploy exact production SHA'))
  for(const step of [gate,post]) {
    assert.match(step,/TZ=America\/Toronto date \+%H%M/)
    assert.match(step,/10#\$local_hhmm >= 100 && 10#\$local_hhmm < 700/)
    assert.match(step,/10#\$local_hhmm < 100/)
    assert.match(step,/Toronto night publication freeze/)
    assert.ok(step.indexOf('Toronto night publication freeze')<step.indexOf(step===gate?'if [[ "$EMERGENCY"':'-X POST'))
  }
})

test('Toronto timezone window handles EST and EDT and midnight buffer',async()=>{
  const {spawnSync}=await import('node:child_process')
  const pub=workflow.slice(workflow.indexOf('id: gate'),workflow.indexOf('Deploy exact production SHA'))
  const guard=pub.slice(pub.indexOf('          local_hhmm='),pub.indexOf('          if [[ -z "$VERCEL_TOKEN"'))
  assert.ok(guard.includes('Toronto night publication freeze'))
  const check=(stamp,allowed)=>{
    const mockDate = process.platform === 'darwin'
      ? 'date() { command date -r "$TEST_EPOCH" "$@"; }'
      : 'date() { command date -d "@$TEST_EPOCH" "$@"; }'
    const r=spawnSync('bash',['-c',mockDate+'\n'+guard+'\necho ALLOWED'],{encoding:'utf8',env:{...process.env,TEST_EPOCH:String(Date.parse(stamp)/1000)}})
    assert.equal(r.status,0,r.stderr)
    assert.equal(r.stdout.includes('ALLOWED'),allowed,stamp)
  }
  for(const [stamp,allowed] of [['2026-11-27 05:30:00 UTC',false],['2026-11-27 06:00:00 UTC',false],['2026-11-27 11:59:00 UTC',false],['2026-11-27 12:00:00 UTC',true],['2026-11-27 04:59:00 UTC',true],['2026-07-01 05:00:00 UTC',false],['2026-07-01 11:00:00 UTC',true]]) check(stamp,allowed)
})

test('prebuilt pilot never deploys, never uploads artifacts and is isolated from emergency',()=>{
  const pub=workflow.slice(workflow.indexOf('  publish:'),workflow.indexOf('  cleanup:'))
  assert.match(pub,/inputs\.prebuilt_test == true &&\s*inputs\.emergency != true/)
  assert.match(pub,/node-version: '24'/)
  assert.match(pub,/npm install --global vercel@66\.6\.0/)
  assert.match(pub,/vercel pull --yes --environment=production/)
  assert.match(pub,/vercel build --prod/)
  assert.match(pub,/test -s \.vercel\/output\/config\.json/)
  assert.match(pub,/vars\.HH_VERCEL_PREBUILT_ENABLED == 'true' && inputs\.prebuilt_test != true && inputs\.emergency != true/)
  assert.match(pub,/inputs\.prebuilt_test != true && \(vars\.HH_VERCEL_PREBUILT_ENABLED != 'true' \|\| inputs\.emergency == true\)/)
  assert.doesNotMatch(pub,/actions\/upload-artifact|actions\/cache|--token\s/)
  assert.match(pub,/run: rm -rf \.vercel/)
})

test('prebuilt promotion is fail closed on exact deployment, smoke and provider status',()=>{
  const stage=workflow.slice(workflow.indexOf('      - name: Stage prebuilt'),workflow.indexOf('      - name: Remove pulled'))
  assert.match(stage,/vercel deploy --prebuilt --prod --skip-domain/)
  assert.match(stage,/\.meta\.githubCommitSha == \$sha/)
  assert.match(stage,/vercel curl \/ --deployment/)
  assert.match(stage,/vercel curl \/api\/public\/release-evidence/)
  assert.match(stage,/\.deployment_id == \$id/)
  assert.match(stage,/\.state == "success" and \.target_url == \$url/)
  assert.ok(stage.indexOf('vercel promote')>stage.indexOf('.state == "success"'))
  assert.match(stage,/\/v4\/aliases\/holistichouse\.vercel\.app/)
  assert.match(stage,/https:\/\/holistichouse\.vercel\.app\/api\/public\/release-evidence/)
})

test('prebuilt staging and promotion both recheck Toronto freeze and exact HEAD',()=>{
  const stage=workflow.slice(workflow.indexOf('      - name: Stage prebuilt'),workflow.indexOf('      - name: Remove pulled'))
  const upload=stage.indexOf('vercel deploy --prebuilt')
  const promotion=stage.indexOf('vercel promote')
  assert.ok(stage.indexOf('Toronto night publication freeze')<upload)
  assert.ok(stage.lastIndexOf('Toronto night publication freeze')>upload && stage.lastIndexOf('Toronto night publication freeze')<promotion)
  assert.ok(stage.indexOf('cutoff_ms=')<upload)
  assert.ok(stage.lastIndexOf('Protected production advanced')<promotion)
})


test('scenario protocol publisher refuses missing credentials, stale HEAD and failed parity',async()=>{
  const {spawnSync}=await import('node:child_process')
  const {mkdtempSync,rmSync}=await import('node:fs')
  const {tmpdir}=await import('node:os')
  const {join}=await import('node:path')
  const from=workflow.indexOf('      - name: Publish and verify immutable standard module protocol templates')
  const to=workflow.indexOf('      - name: Install pinned Vercel CLI',from)
  assert.ok(from>=0&&to>from)
  const block=workflow.slice(from,to)
  assert.match(block,/if: steps\.scenario_delta\.outputs\.seed == 'true'/)
  const runAt=block.indexOf('        run: |\n')
  assert.ok(runAt>=0)
  const script=block.slice(runAt+'        run: |\n'.length)
  const sha='a'.repeat(40)
  const mock=`
    git() {
      case "$*" in
        'rev-parse HEAD') printf '%s\\n' "$CHECKOUT_SHA";;
        'ls-remote '* ) printf '%s\\trefs/heads/codex/public-book-library\\n' "$REMOTE_SHA";;
        'diff --quiet') return "$DIRTY";;
        *) return 99;;
      esac
    }
    date() { printf '%s\\n' "$LOCAL_HHMM"; }
    node() {
      case "$*" in
        '--conditions=react-server scripts/seed-protocol-templates.mjs --standard-modules') printf 'seed\\n' >> "$TRACE"; return "$SEED_STATUS";;
        '--conditions=react-server scripts/seed-protocol-templates.mjs --standard-modules --verify-only') printf 'verify\\n' >> "$TRACE"; return "$VERIFY_STATUS";;
        *) return 99;;
      esac
    }
  `
  const dir=mkdtempSync(join(tmpdir(),'hh-scenario-gate-'))
  try{
    for(const [name,overrides,calls,success] of [
      ['missing credential',{HH_PROTOCOL_SEED_DATABASE_URL:''},[],false],
      ['wrong checkout',{CHECKOUT_SHA:'b'.repeat(40)},[],false],
      ['advanced production',{REMOTE_SHA:'b'.repeat(40)},[],false],
      ['dirty checkout',{DIRTY:'1'},[],false],
      ['seed failure',{SEED_STATUS:'1'},['seed'],false],
      ['parity failure',{VERIFY_STATUS:'1'},['seed','verify'],false],
      ['pre-night buffer',{LOCAL_HHMM:'0059'},[],false],
      ['night window',{LOCAL_HHMM:'0100'},[],false],
      ['end of night',{LOCAL_HHMM:'0659'},[],false],
      ['first daylight minute',{LOCAL_HHMM:'0700'},['seed','verify'],true],
      ['invalid clock',{LOCAL_HHMM:'unavailable'},[],false],
      ['success',{},['seed','verify'],true],
    ]){
      const trace=join(dir,name.replaceAll(' ','-'))
      const r=spawnSync('bash',['-c',mock+script],{encoding:'utf8',env:{...process.env,EXPECTED_SHA:sha,CHECKOUT_SHA:sha,REMOTE_SHA:sha,DIRTY:'0',LOCAL_HHMM:'1200',SEED_STATUS:'0',VERIFY_STATUS:'0',HH_PROTOCOL_SEED_DATABASE_URL:'synthetic-test-only',TRACE:trace,...overrides}})
      let observed=[];try{observed=readFileSync(trace,'utf8').trim().split('\n')}catch(error){if(error.code!=='ENOENT')throw error}
      assert.deepEqual(observed,calls,name);assert.equal(r.status===0,success,name+' '+r.stderr)
      assert.equal(r.stdout.includes('Standard scenario protocol registry verified'),success,name)
      assert.doesNotMatch(r.stdout+r.stderr,/synthetic-test-only/)
    }
  }finally{rmSync(dir,{recursive:true,force:true})}
})
