import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {expressRelaxCatalogDurationSeconds,expressRelaxCatalogIds} from '../lib/coaching/express-relax-catalog.mjs'
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8')
test('the overview uses the executable course duration, not a stale five-minute label',()=>{
 for(const lang of ['ru','en']){assert.equal(expressRelaxCatalogDurationSeconds(lang),480);assert.ok(expressRelaxCatalogIds(lang).length>0)}
 const src=read('components/my-coach-greeting-gate.jsx');const quick=src.split('\n').find(l=>l.includes('data-coach-greeting-relax')&&l.includes('approvedQuickButton'))
 assert.ok(quick?.includes('{expressRelaxCatalogIds(lang).length} × {expressRelaxCatalogDurationSeconds(lang)/60}'))
 assert.doesNotMatch(quick,/× 5 /)
 const browser=read('scripts/helpers/signed-in-clarity-greeting.mjs');assert.ok(browser.includes("relaxCoaches.length+' × '+(expressRelaxCatalogDurationSeconds('en')/60)+' min'"))
})
