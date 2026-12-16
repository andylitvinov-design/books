import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import test from 'node:test'

test('canonical .pro cutover is explicitly enabled and preserves incumbent callbacks', () => {
  const code = `
    import assert from 'node:assert/strict'
    import {metadataBaseFor} from './data/site-metadata.js'
    import {canonicalRedirectTarget as redirect} from './lib/canonical-redirect.js'
    const target=process.env.NEXT_PUBLIC_HH_CANONICAL_PRO==='true'?'https://holistichouse.pro':'https://holistichouse.vercel.app'
    const suffix='/en/books?lang=en#one'
    assert.equal(metadataBaseFor().origin,target)
    assert.equal(redirect('https://codex-public-book-library.vercel.app'+suffix),target+suffix)
    assert.equal(redirect('https://holistichouse.vercel.app'+suffix),undefined)
    assert.equal(redirect('https://codex-public-book-library.vercel.app/api/app/auth/callback'),undefined)
  `
  for (const state of ['', 'false', 'true']) {
    const result=spawnSync(process.execPath,['--input-type=module','-e',code],{
      cwd:new URL('..',import.meta.url),
      env:{...process.env,NEXT_PUBLIC_HH_CANONICAL_PRO:state},
      encoding:'utf8',
    })
    assert.equal(result.status,0,result.stderr||String(result.error))
  }
})
