import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {TEMPLE_CHANNEL_PAGES} from '../lib/app/temple-channel-pages.mjs'
const read=path=>readFileSync(new URL('../'+path,import.meta.url),'utf8')
test('individual deity pages cover every existing channel in all three locales',()=>{
  const expected={greek:['hermes','dionysus','eros','pan','ares','artemis','athena','demeter','poseidon','zeus','apollo','aphrodite'],egyptian:['isis','osiris','min','tefnut','maat','hathor','amun-ra','horus','thoth']}
  for(const [tradition,ids] of Object.entries(expected)){
    const pages=TEMPLE_CHANNEL_PAGES[tradition]
    assert.deepEqual(pages.map(p=>p.id),ids)
    for(const lang of ['en','ru','es']){
      assert.equal(new Set(pages.map(p=>p[lang].title)).size,ids.length)
      for(const p of pages)for(const key of ['title','subtitle','intro'])assert.ok(p[lang][key].trim())
    }
  }
})
test('Tantra Reiki Academy and Resources share all nine original stages',()=>{
  const source=read('lib/academy/tantra-reiki-stages.ts')
  const stages=JSON.parse(source.slice(source.indexOf(' = ')+3,source.lastIndexOf(' as const;')))
  assert.equal(stages.length,9)
  for(const lang of ['en','ru','es']){
    assert.equal(new Set(stages.map(p=>p[lang].title)).size,9)
    for(const p of stages){
      for(const k of ['title','subtitle','intro','practice'])assert.ok(p[lang][k].trim())
      assert.ok(p[lang].att.length)
    }
  }
  assert.ok(read('components/tantra-reiki-journey.tsx').includes('const stages = TANTRA_REIKI_STAGES;'))
  const landing=read('components/app/temple-mysteries-landing.jsx')
  assert.ok(landing.includes('TANTRA_REIKI_STAGES:TEMPLE_CHANNEL_PAGES[selected.id]'))
  assert.ok(landing.includes('data-temple-channel-page='))
  assert.ok(landing.includes("selected.id!=='norse'"))
})
