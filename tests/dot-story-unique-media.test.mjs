import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {distinctPhysicalMediaHashes} from '../lib/mandala/dot-story-unique-media.mjs';
import {storySceneCandidates,verifyStoryShotSources} from '../lib/mandala/dot-story-asset-runtime.mjs';
const rights={kind:'existing_approved_first_party_master'};
const scenes=Array.from({length:4},(_,i)=>({id:'scene-'+i,theme:'life',collection:'film-collection-v2',
 video:'/videos/holistic-house/film-collection-v2/scene-'+i+'.mp4',status:'approved',media:'licensed_mp4',rightsReference:rights,
 tags:['nature'],motifs:['nature'],categories:['life']}));
const manifests={catalog:{count:4,scenes},moneyManifest:{sourceLicense:'https://supareels.com/stock-footage-licence',scenes:[]},
 filmManifest:{license:'https://supareels.com/stock-footage-licence',scenes:scenes.map(s=>({id:s.id,video:s.video,bytes:12000,durationSeconds:5,width:1280,height:720,originalSourcePage:'https://example.org/shot/'+s.id}))},stockManifest:[]};
const bytes=Buffer.alloc(12000);bytes.write('ftyp',4,'ascii');
const response=b=>new Response(b,{headers:{'content-length':String(b.length),'content-type':'video/mp4'}});
test('four receipts require distinct valid SHA256, not merely different labels',()=>{
 const rows=Array.from({length:4},(_,i)=>({sha256:i.toString(16).repeat(64)}));
 assert.equal(distinctPhysicalMediaHashes(rows,4),true);
 assert.equal(distinctPhysicalMediaHashes([rows[0],rows[0],rows[2],rows[3]],4),false);
 assert.equal(distinctPhysicalMediaHashes([...rows.slice(0,3),{sha256:'x'}],4),false);
 assert.equal(distinctPhysicalMediaHashes(rows.slice(0,3),4),false);
});
test('same bytes under different approved MP4 IDs fail before a render; distinct fixture bytes pass',async()=>{
 const candidates=storySceneCandidates(manifests);
 const options={scenes:candidates,sceneIds:candidates.map(x=>x.id),executable:'/usr/bin/ffmpeg',probe:async()=>5000};
 let dir=await mkdtemp(join(tmpdir(),'hh-dot-story-'));
 try{await assert.rejects(verifyStoryShotSources({...options,tempDir:dir,fetcher:async()=>response(bytes)}),/DUPLICATE_PHYSICAL_MEDIA/)}finally{await rm(dir,{recursive:true,force:true})}
 dir=await mkdtemp(join(tmpdir(),'hh-dot-story-'));
 try{
  const x=await verifyStoryShotSources({...options,tempDir:dir,fetcher:async url=>{const b=Buffer.from(bytes);b[b.length-1]=Number(/scene-(\d+)\.mp4$/.exec(url)?.[1]||0);return response(b)}});
  assert.equal(x.scenes.length,4);assert.equal(distinctPhysicalMediaHashes(x.scenes,4),true);
 }finally{await rm(dir,{recursive:true,force:true})}
});
