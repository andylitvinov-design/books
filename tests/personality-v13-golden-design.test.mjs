import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8')
test('Reiki overview preserves the real programme and report navigation',()=>{
 const h=read('components/app/personality-assessment-v13-hub.jsx'),c=read('components/app/personality-v13-golden.module.css')
 for(const s of ['aria-pressed={selectedModule===i}','hidden={selectedModule!==mi}','data-v13-lesson={mi*4+li+1}','v13OwnedHistory','v13LibraryHref','/ru/app/daybook/self-discovery/wellbeing'])assert.ok(h.includes(s),s)
 assert.ok(c.includes('grid-template-columns:repeat(4,minmax(0,1fr))'))
 assert.ok(c.includes('.module[hidden]{display:none}'))
 assert.ok(c.includes('background:#fff8e9;color:#392313'))
 assert.ok(!h.includes('<summary className={styles.action}'))
})
test('normal text contrast meets AA in lesson and active controls',()=>{
 const L=h=>h.match(/../g).map(x=>parseInt(x,16)/255).map(x=>x<=.04045?x/12.92:((x+.055)/1.055)**2.4).reduce((n,x,i)=>n+x*[.2126,.7152,.0722][i],0)
 for(const [a,b] of [['392313','fff8e9'],['075238','e4eee0'],['fff8e7','08734d'],['fff8e7','004832']])assert.ok((Math.max(L(a),L(b))+.05)/(Math.min(L(a),L(b))+.05)>=4.5)
})
