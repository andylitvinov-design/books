import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {runInNewContext} from 'node:vm'
const source=readFileSync(new URL('../components/app/coaching-course-dashboard.jsx',import.meta.url),'utf8')
const banner=source.match(/<div className=\{css\.banner\}>[\s\S]*?<progress max=\{([^}]+)\} value=\{([^}]+)\}/)
assert.ok(banner)
const value=(loaded,count)=>runInNewContext('('+banner[2]+')',{known:loaded&&count!=null,count})
test('partial verified journal fetch leaves selected practice progress indeterminate',()=>{assert.equal(value(false,{done:2,total:3}),undefined)})
test('missing selected practice count leaves progress indeterminate, not numeric zero',()=>{assert.equal(value(true,null),undefined)})
test('known empty, partial and complete saved practices retain exact numerical counts',()=>{assert.equal(value(true,{done:0,total:3}),0);assert.equal(value(true,{done:2,total:3}),2);assert.equal(value(true,{done:3,total:3}),3)})
