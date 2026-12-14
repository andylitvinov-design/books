import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {PHQ_RU,PHQ_ANCHORS_RU,sumComplete,level,importedWho,safety,ranges,wellbeingSnapshot,wellbeingReportText,readWellbeingReport,previousWellbeingReport,wellbeingChanges,WELLBEING_REPORT_TAG} from '../lib/app/wellbeing-golden.mjs'
test('PHQ-9 and GAD-7 retain original score ranges and missing answers never score as zero',()=>{
 assert.equal(PHQ_RU.length,9);assert.equal(PHQ_ANCHORS_RU.length,4)
 for(const length of [9,7]){
  assert.equal(sumComplete(Array(length).fill(0),length),0)
  assert.equal(sumComplete(Array(length).fill(3),length),3*length)
  for(const bad of [null,undefined,-1,4,1.5,'1',NaN]){
   const a=Array(length).fill(1);a[0]=bad;assert.equal(sumComplete(a,length),null)
  }
  assert.equal(sumComplete(Array(length),length),null)
  assert.equal(sumComplete(Array(length-1).fill(0),length),null)
 }
 for(let n=0;n<=27;n++)assert.equal(level('phq',n),n<5?0:n<10?1:n<15?2:n<20?3:4)
 for(let n=0;n<=21;n++)assert.equal(level('gad',n),n<5?0:n<10?1:n<15?2:3)
 assert.equal(level('phq',null),null)
 assert.equal(ranges.phq.at(-1),28);assert.equal(ranges.gad.at(-1),22)
})
test('WHO-5 is manually imported and remains separate; raw 0–25 converted exactly',()=>{
 for(let n=0;n<=25;n++){assert.equal(importedWho(String(n)),4*n);assert.equal(level('who',4*n),n<13?1:0)}
 for(const bad of ['', '26','-1','2.5','01','1e1',' ',null,5])assert.equal(importedWho(bad),null)
})
test('PHQ-9 item 9 activates independent safety, even with incomplete score',()=>{
 for(const v of [null,0,1,2,3]){
  const a=Array(9).fill(null);a[8]=v;assert.equal(safety(a),v>0);assert.equal(sumComplete(a,9),null)
 }
})
test('site route, native shared style, server-visible cover and account guard are present',()=>{
 const ui=readFileSync(new URL('../components/app/wellbeing-golden.jsx',import.meta.url),'utf8')
 const page=readFileSync(new URL('../app/[locale]/app/daybook/self-discovery/wellbeing/page.jsx',import.meta.url),'utf8')
 assert.match(ui,/discovery-golden-frame\.module\.css/)
 assert.ok(ui.includes('<h1>Моё самочувствие</h1>'))
 assert.ok(ui.includes("appFetch('bootstrap')"))
 assert.ok(ui.includes("onboardingState!=='active'"))
 assert.ok(ui.includes('locked||'))
 assert.ok(ui.includes('safetyAck'))
 assert.ok(ui.includes('Официальный бланк WHO-5'))
 assert.ok(!ui.includes('localStorage'))
 assert.ok(!ui.includes('sessionStorage'))
 assert.ok(page.includes('index:false'))
 assert.ok(page.includes('<WellbeingGolden/>'))
})

test('private wellbeing report versions, missing values, separate score directions and comparison',()=>{
 const t='2026-12-05T16:00:00.000Z',old='2026-11-21T16:00:00.000Z'
 const a=wellbeingSnapshot([11,7,44],t),b=wellbeingSnapshot([14,null,36],old)
 assert.deepEqual(wellbeingChanges(a.values,b.values),[-3,null,8])
 assert.equal(wellbeingSnapshot([null,null,null],t),null)
 for(const bad of [[28,0,0],[0,22,0],[0,0,43],[0,0,104],[0,0,'44'],[0,0],[0,,44]])assert.equal(wellbeingSnapshot(bad,t),null)
 assert.equal(wellbeingSnapshot([0,0,0],'not a date'),null)
 const entry=(id,s)=>({id,kind:'note',locale:'ru',tags:[WELLBEING_REPORT_TAG],revision:1,text:wellbeingReportText(s,{observation:'example'})})
 const first=entry('a',a),prev=entry('b',b)
 assert.deepEqual(readWellbeingReport(first),{...a,id:'a'})
 assert.equal(readWellbeingReport({...first,tags:[]}),null)
 assert.equal(readWellbeingReport({...first,text:first.text.replace('phq9-pfizer-russia','wrong-version')}),null)
 assert.deepEqual(previousWellbeingReport([prev,first],'a'),{...b,id:'b'})
 assert.equal(previousWellbeingReport([first],'a'),null)
 assert.ok(!first.text.includes('phq9.09'))
})
test('report requires explicit consent and acknowledged journal save; links from the current course',()=>{
 const ui=readFileSync(new URL('../components/app/wellbeing-golden.jsx',import.meta.url),'utf8')
 const landing=readFileSync(new URL('../components/self-discovery-course.jsx',import.meta.url),'utf8')
 assert.ok(ui.includes('!saveConsent'))
 assert.ok(ui.includes('createJournalSaver(appFetch,accountId)'))
 assert.ok(ui.includes('await attempt.saver.save(attempt.draft)'))
 assert.ok(ui.includes('if(saveRef.current!==attempt||owner.current!==accountId)return'))
 assert.ok(ui.includes('previousWellbeingReport(data.entries'))
 assert.ok(landing.includes('data-assessment-v13-first-start'))
 assert.ok(landing.includes('/ru/app/daybook/self-discovery/wellbeing'))
})

test('wellbeing cover uses separate audio, short visible text and explicit continue acknowledgment',()=>{
 const ui=readFileSync(new URL('../components/app/wellbeing-golden.jsx',import.meta.url),'utf8')
 const welcome=readFileSync(new URL('../components/app/discovery-welcome.jsx',import.meta.url),'utf8')
 const css=readFileSync(new URL('../components/app/discovery-golden-frame.module.css',import.meta.url),'utf8')
 assert.match(welcome,/<\/div>}\s*\{coach&&enabled&&!portraitOverlay&&<div className=\{styles.portraitAudio\}/)
 assert.match(welcome,/portraitOverlay=false/)
 assert.doesNotMatch(ui,/<DiscoveryWelcome[^>]*portraitOverlay/)
 assert.match(welcome,/portraitOverlay&&enabled&&<AssessmentVoice[^>]*variant="portraitOverlay"/)
 assert.match(welcome,/item=\{\{id:itemId,locale,text\}\}/)
 assert.ok(welcome.includes('<p>{displayText}</p>'))
 assert.ok(ui.includes('text={DISCOVERY_WELLBEING_WELCOME} displayText='))
 assert.ok(!ui.includes('checked={consent}'))
 assert.ok(ui.includes("if(locked)return;if(step.kind==='cover')setConsent(true)"))
 assert.ok(ui.includes('const nextDisabled=locked||question'))
 assert.ok(ui.includes('вы подтверждаете возраст 18+'))
 assert.ok(ui.includes('checked={safetyAck}'))
 assert.ok(ui.includes('checked={saveConsent}'))
 assert.ok(css.includes('.welcome>.portraitAudio{position:static'))
 assert.ok(css.includes('.welcome[data-compact=true] .coachPortrait{height:clamp'))
})


test('legacy wellbeing and external WHO-5 use the shared directional gauge',()=>{
 const ui=readFileSync(new URL('../components/app/wellbeing-golden.jsx',import.meta.url),'utf8')
 const who=readFileSync(new URL('../components/app/v13-who-result.jsx',import.meta.url),'utf8')
 assert.match(ui,/<ScoreGauge dimension=\{\{key,value,min:0,max,direction:key==='who'\?'higher-reported-resource':'lower-reported-difficulty'/)
 assert.match(who,/<ScoreGauge dimension=\{\{key:'who-5',value:prior.score,min:0,max:100,direction:'higher-reported-resource'/)
 assert.match(ui,/if\(value===null\)return <svg/)
})
