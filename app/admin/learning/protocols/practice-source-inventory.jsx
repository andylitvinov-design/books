import {practiceSourceInventory} from '@/lib/coaching/practice-source-inventory.mjs'

const names={'express-relax':'Express Relax','express-coaching':'Express Coaching · Day 1 workbook','my-goal':'My Goal · workbook','deep-anti-stress':'Deep Anti-Stress · source editions','psychosomatics':'Psychosomatics · draft templates','opora':'OPORA · editorial passports'}
const status={'existing-express-source':'Existing neutral script; registry review is separate','existing-workbook-review-required':'Existing workbook; selection metadata needs review','protocol-bound-review-required':'Exact protocol and admission required','draft-not-admitted':'Draft · not admitted','editorial-safety-rights-review-required':'Editorial, safety and rights review required'}
export default function PracticeSourceInventory(){
 let rows
 try{rows=practiceSourceInventory()}catch{
  return <section aria-labelledby="practice-source-inventory"><h2 id="practice-source-inventory">Practice sources</h2><p role="status">Source inventory unavailable. No automatic approval.</p></section>
 }
 const count=new Set(rows.map(r=>JSON.stringify([r.group,r.resourceId]))).size
 return <section aria-labelledby="practice-source-inventory">
  <h2 id="practice-source-inventory">Practice sources · editorial inventory</h2>
  <p>{count} source resources · {rows.length} versioned entries. Existing authored content is not proof of safety review, access, or live availability.</p>
  <p>This is the existing Protocol Studio review queue, not a second editable library. It cannot approve or start a practice. A missing duration or coach mapping stays unknown.</p>
  {Object.entries(names).map(([group,title])=>{
   const items=rows.filter(r=>r.group===group)
   return <details key={group}><summary>{title} ({items.length})</summary>
    <ul>{items.map(r=><li key={r.key}>
     <strong>{r.title.en}</strong>{r.title.ru&&' · '+r.title.ru}{r.title.es&&' · '+r.title.es}
     <p>{r.resourceId} · {r.version} · {r.locales.join('/').toUpperCase()}</p>
     <p>{status[r.reviewStatus]} · {r.coachIds.length?'Coach: '+r.coachIds.join(', '):'Coach mapping not verified'} · {r.practiceDurationSeconds===null?'Practice duration not verified':r.practiceDurationSeconds+' seconds'}{r.sessionDurationSeconds!==null?' · Session '+r.sessionDurationSeconds/60+' min':''}</p>
     <p>Source: {r.sourcePath}{r.group==='opora'?' · '+Object.values(r.sourceIds).join(' / '):''}</p>
    </li>)}</ul>
   </details>
  })}
  <p>Further review: published meditation and test catalogues, MyTube material rights, business programs, future courses and personalized protocol editions. No entries are synthesized for missing sources.</p>
 </section>
}
