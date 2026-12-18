import test from 'node:test';
import assert from 'node:assert/strict';
import {ownerDotOAuthStore} from '../lib/practitioners/owner-dot-oauth-store.mjs';
const id='aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',epoch='bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';
const challenge={practitionerId:id,actorId:id,sessionHash:'session',stateHash:'a'.repeat(64),epoch,expiresAt:5000,verifier:'synthetic-verifier-only-123'};
function harness(){
 let row=null,observed=[];
 const tx=async fn=>fn({query:async(sql,args)=>{
  observed.push({sql,args});
  if(sql.startsWith('INSERT')){row={dots_oauth_epoch:args[1],state:args[2],dots_oauth_challenge_ciphertext:args[3],grant:row?.grant};return {rows:[{practitioner_id:id}]}};
  if(sql.startsWith('SELECT dots_oauth_epoch'))return {rows:row?.state===args[1]?[row]:[]};
  if(sql.includes('dots_oauth_state_hash=NULL')&&sql.includes('AND dots_oauth_state_hash=$3')){row.state=null;row.dots_oauth_challenge_ciphertext=null;return {rows:[{practitioner_id:id}]}};
  if(sql.includes('dots_oauth_grant_ciphertext=$3')){if(row?.dots_oauth_epoch!==args[1]||row.state!==null)return {rows:[]};row.grant=args[2];return {rows:[{practitioner_id:id}]}};
  if(sql.includes('dots_oauth_grant_ciphertext=NULL')){row={dots_oauth_epoch:args[1],state:null,grant:null};return {rows:[{practitioner_id:id}]}};
  if(sql.startsWith('SELECT dots_oauth_grant_ciphertext'))return {rows:[{dots_oauth_grant_ciphertext:row?.grant}]};
  throw Error('unknown sql');
 }});
 const vault=new Map();let n=0;
 const seal=(v,c)=>{const k='ciphertext-'+(++n);vault.set(k,{v,c});return k};
 const openSealed=(v,c)=>{const found=vault.get(v);assert.deepEqual(found.c,c);return found.v};
 const store=ownerDotOAuthStore({tx,seal,openSealed,practitionerId:id});
 return {store,observed};
}
test('challenge encrypted, owner/session mismatch does not consume, valid consumes once',async()=>{let h=harness(),s=h.store;assert.equal(await s.saveChallenge(challenge),true);assert.equal(JSON.stringify(h.observed).includes('synthetic-verifier-only-123'),false);assert.equal(await s.consumeChallenge({...challenge,sessionHash:'wrong',now:1000}),null);assert.deepEqual(await s.consumeChallenge({...challenge,now:1000}),challenge);assert.equal(await s.consumeChallenge({...challenge,now:1000}),null)});
test('grant save requires consumed current epoch and encrypted refresh',async()=>{let h=harness(),s=h.store;await s.saveChallenge(challenge);const p={practitionerId:id,epoch,grant:{ownerId:id},refreshToken:'synthetic-refresh'};assert.equal(await s.saveGrant(p),false);await s.consumeChallenge({...challenge,now:1000});assert.equal(await s.saveGrant(p),true);assert.deepEqual(await s.loadGrant(),{grant:p.grant,refreshToken:p.refreshToken});assert.equal(JSON.stringify(h.observed).includes('synthetic-refresh'),false)});
test('disconnect invalidates in-flight finish and clears stored grant',async()=>{let h=harness(),s=h.store;await s.saveChallenge(challenge);await s.consumeChallenge({...challenge,now:1000});await s.disconnect();assert.equal(await s.saveGrant({practitionerId:id,epoch,grant:{ownerId:id},refreshToken:'test'}),false);assert.equal(await s.loadGrant(),null)});
