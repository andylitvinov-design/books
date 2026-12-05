import test from 'node:test'
import assert from 'node:assert/strict'
import {asSyntheticHttps,asLoopback} from '../scripts/helpers/business-oauth-loopback-proxy.mjs'
test('OAuth bridge preserves PKCE query and accepts only the loopback double',()=>{
 const auth='http://localhost:54329'
 const original=auth+'/auth/v1/authorize?code_challenge=synthetic&redirect_to=http%3A%2F%2Flocalhost%3A3100%2Fapi%2Fapp%2Fauth%2Fcallback'
 assert.equal(asLoopback(asSyntheticHttps(original,auth),auth),original)
 assert.throws(()=>asSyntheticHttps('https://accounts.google.com/auth',auth))
 assert.throws(()=>asSyntheticHttps(original,'http://example.com:54329'))
 assert.throws(()=>asLoopback('https://hh-auth-double.invalid/other',auth))
})
