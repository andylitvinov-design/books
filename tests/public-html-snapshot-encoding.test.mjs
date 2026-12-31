import test from 'node:test';
import assert from 'node:assert/strict';
import {gunzipSync,brotliDecompressSync} from 'node:zlib';
import {blockingStyleHints,encodePublicSnapshot,negotiateSnapshotEncoding,snapshotRepresentation} from '../lib/public-html-snapshot-encoding.mjs';

const html='<!DOCTYPE html><html lang="ru"><body data-my-coach-page>'+('Моя опора / My Coach / Mi objetivo. <span>Practice</span>'.repeat(2500))+'</body></html>';
const original={version:1,path:'/ru/my-coach',html,csp:"script-src 'strict-dynamic' 'sha256-example'"};
test('build-time Brotli and gzip round-trip exact UTF-8 HTML, including CSP and identity',()=>{
 const snapshot=encodePublicSnapshot(original),raw=Buffer.from(html);
 assert.equal(snapshot.html,html);assert.equal(snapshot.csp,original.csp);assert.equal(snapshot.path,original.path);
 assert.deepEqual(snapshotRepresentation(snapshot,'identity').body,raw);
 const gzip=snapshotRepresentation(snapshot,'gzip');const br=snapshotRepresentation(snapshot,'gzip, deflate, br');
 assert.equal(gzip.encoding,'gzip');assert.equal(br.encoding,'br');
 assert.deepEqual(gunzipSync(gzip.body),raw);assert.deepEqual(brotliDecompressSync(br.body),raw);
 assert.ok(gzip.body.length<raw.length/2);assert.ok(br.body.length<raw.length/2);
});
test('negotiation honors no-header clients, weights, wildcards and explicit exclusions',()=>{
 for(const [header,expected] of [[null,'identity'],['','identity'],['identity','identity'],['gzip','gzip'],['br, gzip','br'],['BR; q=1, GZIP;q=0','br'],['br;q=0,gzip;q=1','gzip'],['br;q=0,gzip;q=0','identity'],['*;q=1,br;q=0','gzip'],['*;q=0, gzip;q=1','gzip'],['*;q=0','null'],['identity;q=0,br;q=0,gzip;q=0','null'],['br;q=0.4,gzip;q=0.8,identity;q=0','gzip'],['br;q=0.2,gzip;q=0.5','identity'],['gzip;q=garbage','identity'],['gzip;q=1,gzip;q=0','identity'],['deflate','identity']])
  assert.equal(negotiateSnapshotEncoding(header),expected==='null'?null:expected,String(header));
});
test('identity remains available for a valid old artifact; missing negotiated bytes fail closed',()=>{
 assert.equal(snapshotRepresentation(original,'identity').encoding,'identity');
 assert.equal(snapshotRepresentation(original,'*;q=0'),null);
 assert.throws(()=>snapshotRepresentation(original,'gzip'),/missing or invalid/);
 assert.throws(()=>snapshotRepresentation({...original,encodings:{gzip:'%%%%'}},'gzip'),/invalid/);
 assert.throws(()=>snapshotRepresentation({...original,encodings:{gzip:'AB=='}},'gzip'),/invalid/);
});

test('blocking style hints are bounded, content addressed and preserve the deployment pin',()=>{
 const href='/_next/static/css/hh-critical-'+'a'.repeat(64)+'.css';
 const pinned=href+'?dpl=previous-release&v=1';
 assert.deepEqual(blockingStyleHints(),[]);
 assert.deepEqual(blockingStyleHints([href,pinned]),[href,pinned].map(src=>'<'+src+'>; rel=preload; as="style"'));
 for(const bad of [null,href,[1],[href,href],[href,pinned,href+'?dpl=b'],['https://other.invalid'+href],
   [href+'?dpl=a>,<x'],[href+'?cookie=x'],[href+'\r\nX: y'],[href.replace('hh-critical-','')]])
   assert.throws(()=>blockingStyleHints(bad),/invalid critical stylesheet/);
});
