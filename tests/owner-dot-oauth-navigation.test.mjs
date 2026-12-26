import test from 'node:test'
import assert from 'node:assert/strict'
import {DOT_CALLBACK,DOT_SETUP,dotIsCanonicalUrl,dotOAuthContinuation} from '../lib/practitioners/owner-dot-oauth-navigation.mjs'
test('Gmail consent, callback and owner setup use exactly one HTTPS origin',()=>{
 assert.equal(dotIsCanonicalUrl(DOT_CALLBACK),true)
 assert.equal(dotIsCanonicalUrl(DOT_SETUP),true)
 for(const u of ['https://holistichouse.vercel.app','https://holistichouse.pro.example.test','http://holistichouse.pro','https://holistichouse.pro:444','not a URL'])assert.equal(dotIsCanonicalUrl(u),false,u)
})
test('cross-site callback response requires a real same-site click and does not reflect parameters',async()=>{
 for(const mode of ['finish','denied','unavailable','<script>syntheticSecret</script>']){
  const r=dotOAuthContinuation(mode),html=await r.text()
  assert.equal(r.status,200)
  assert.equal(r.headers.get('location'),null)
  assert.equal(r.headers.get('referrer-policy'),'no-referrer')
  assert.match(r.headers.get('cache-control'),/private, no-store/)
  assert.match(html,/href="https:\/\/holistichouse\.pro\/admin\/command-center\/dots-gmail\?dots_gmail=(?:finish|denied|unavailable)"/)
  assert.doesNotMatch(html,/<script|syntheticSecret|access_token|refresh_token|[?&]code=/)
 }
})
