// Owner workstation, no network or paid calls. Private manifests/registry must stay out of Git.
import {readFile} from 'node:fs/promises'
import {createReadStream} from 'node:fs'
import {createHash} from 'node:crypto'
import {execFileSync} from 'node:child_process'
import {resolve} from 'node:path'
import {inspectInfluencerShot,inspectInfluencerClip,inspectInfluencerMaster} from '../lib/coaching/influencer-production.mjs'
const load=async p=>JSON.parse(await readFile(p,'utf8'))
async function validBytes(r){
 if(!r||typeof r.path!=='string')return false
 try{const h=createHash('sha256');for await(const chunk of createReadStream(r.path))h.update(chunk);return h.digest('hex')===r.sha256}catch{return false}
}
async function verifiedReceipt(r){
 if(!await validBytes(r))return null
 try{
  const path=resolve(r.path)
  const probe=JSON.parse(execFileSync('ffprobe',['-v','error','-show_streams','-show_format','-of','json',path],{timeout:30000,maxBuffer:2_000_000,encoding:'utf8'}))
  const video=probe.streams?.find(x=>x.codec_type==='video'),audio=probe.streams?.find(x=>x.codec_type==='audio')
  if(!video)return null
  execFileSync('ffmpeg',['-nostdin','-v','error','-xerror','-i',path,'-map','0:v:0','-map','0:a:0?','-f','null','-'],{timeout:180000,stdio:'ignore'})
  if(!await validBytes(r))return null
  return {...r,fullDecode:true,hasVideo:true,durationSeconds:Number(probe.format?.duration),width:video.width,height:video.height,videoCodec:video.codec_name,audioCodec:audio?.codec_name??null}
 }catch{return null}
}
async function main(){
 const [manifestPath,registryPath,phase='plan',...rest]=process.argv.slice(2)
 if(!manifestPath||!registryPath||rest.length||!['plan','publish'].includes(phase))throw Error('usage: influencer-production-check.mjs <private-manifest.json> <owner-registry.json> [plan|publish]')
 const manifest=await load(manifestPath),registry=await load(registryPath),assets={...registry.assets}
 for(const [id,a] of Object.entries(assets))if(!await validBytes(a))delete assets[id]
 if(!Array.isArray(manifest.shots)||!manifest.shots.length||new Set(manifest.shots.map(s=>s.id)).size!==manifest.shots.length)throw Error('invalid shot list')
 let reservedCents=registry.reservedCents??0
 const shots=manifest.shots.map(s=>{const r=inspectInfluencerShot(s,registry.passport,assets,{budgetCents:registry.budgetCents,reservedCents,jobState:registry.jobs?.[s.id]??null,reviewOnly:phase==='publish'});if(r.ok&&phase==='plan')reservedCents+=s.quoteCents;return {id:s.id,...r}})
 if(phase==='plan'){console.log(JSON.stringify({phase,shots,reservedCents,providerCalls:0},null,2));if(shots.some(s=>!s.ok))process.exitCode=2;return}
 const receipts=await Promise.all((registry.clipReceipts||[]).map(verifiedReceipt))
 const reviews=manifest.shots.map((s,i)=>({id:s.id,...inspectInfluencerClip(s,receipts[i])}))
 const master=await verifiedReceipt(registry.masterReceipt)
 const publication=shots.every(s=>s.ok)?inspectInfluencerMaster(manifest.shots,receipts,master):{ok:false,state:'blocked',errors:['INVALID_SHOT_PLAN']}
 console.log(JSON.stringify({phase,shots,reviews,publication,providerCalls:0},null,2))
 if(!publication.ok)process.exitCode=2
}
main().catch(e=>{console.error(e.message);process.exitCode=1})
