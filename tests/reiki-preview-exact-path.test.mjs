import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {validReikiIntroAudioPath,REIKI_INTRO_DRAFT_BUCKET,reikiIntroAudioPath} from '../lib/academy/reiki-intro-audio-model.js';
const source=readFileSync(new URL('../lib/academy/reiki-intro-audio-store.js',import.meta.url),'utf8');
const start=source.indexOf('export async function reikiIntroAudioPreview(');
const end=source.indexOf('/** Publish is a separate',start);
assert.ok(start>=0&&end>start);
const body=source.slice(start,end).replace('export async function','async function');
const url='https://shervdixkaxurnaecioe.supabase.co';
const path=reikiIntroAudioPath('flight','ru','a'.repeat(32),'audio/mpeg');
const prefix='/storage/v1/object/sign/'+REIKI_INTRO_DRAFT_BUCKET+'/';
const signed=prefix+path+'?token=synthetic-not-a-real-token';
const cfg={supabaseUrl:url};
const args={lesson:'flight',locale:'ru',path};
const mockPreview=(signedUrl,infoExists=true)=>{
 let calls=[];
 const storage={info:async p=>{calls.push(['info',p]);return {data:infoExists?{ok:true}:null,error:infoExists?null:'mock missing'}},createSignedUrl:async(p,t)=>{calls.push(['sign',p,t]);return {data:{signedUrl}}}};
 const preview=new Function('validReikiIntroAudioPath','checkedDraftStorage','validAudioInfo','failure','REIKI_INTRO_DRAFT_BUCKET',body+';return reikiIntroAudioPreview')(validReikiIntroAudioPath,async()=>storage,info=>info?.ok,code=>{throw Error(code||'INVALID_PREVIEW')},REIKI_INTRO_DRAFT_BUCKET);
 return {promise:preview(cfg,args),calls};
};
test('same-origin exact private object signed preview is allowed, relative and absolute',async()=>{
 for(const u of [signed,url+signed]) {
  const a=mockPreview(u);const result=await a.promise;
  assert.equal(result.previewUrl,url+signed);assert.equal(result.expiresInSeconds,300);assert.deepEqual(a.calls,[['info',path],['sign',path,300]]);
 }
});
test('signer response for wrong private lesson, language or object must fail closed',async()=>{
 for(const p of [path.replace('/flight/','/tantra/'),path.replace('/ru/','/en/'),path.replace('a'.repeat(32),'b'.repeat(32)),path+'-other']){
  await assert.rejects(mockPreview(prefix+p+'?token=synthetic').promise,/INVALID_PREVIEW/);
 }
});
test('credentials, duplicate or extra token fields, and fragments are not valid preview URLs',async()=>{
 for(const u of [url.replace('https://','https://user:pass@')+signed,signed+'&token=second',signed+'&download=1',signed+'#fragment']){
  await assert.rejects(mockPreview(u).promise,/INVALID_PREVIEW/);
 }
});
test('arbitrary origin, public bucket and missing object still reject',async()=>{
 for(const u of ['https://example.invalid'+signed,signed.replace(REIKI_INTRO_DRAFT_BUCKET,'hh-reiki-course-audio'),prefix+path]){
  await assert.rejects(mockPreview(u).promise,/INVALID_PREVIEW/);
 }
 const a=mockPreview(signed,false);await assert.rejects(a.promise,/REIKI_AUDIO_UPLOAD_NOT_FOUND/);assert.equal(a.calls.length,1);
});
