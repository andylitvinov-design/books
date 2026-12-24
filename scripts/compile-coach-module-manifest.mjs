// Author once; emit the existing source-owned package contract. No QA is fabricated.
import {existsSync,readFileSync,writeFileSync} from 'node:fs'
import {join} from 'node:path'
import {createCoachPackageIndex,collectCoachRuntimePackages} from '../lib/coaching/coach-modules/package-contract.mjs'
import {createFixedCoachModuleAudio} from '../lib/coaching/coach-modules/fixed-audio.mjs'
import {createCoachModuleRegistry} from '../lib/coaching/coach-module-registry.mjs'
import {validCoachModuleSkillScores} from '../lib/coaching/coach-modules/skill-scores-contract.mjs'
const locales=["en","ru","es"]
const plain=v=>v!==null&&typeof v==="object"&&!Array.isArray(v)&&[Object.prototype,null].includes(Object.getPrototypeOf(v))
const loc=(v,max=1200)=>plain(v)&&Object.keys(v).length===3&&locales.every(l=>typeof v[l]==="string"&&v[l].trim().length>0&&v[l].length<=max)
const genMarker="// Generated from module.json by scripts/compile-coach-module-manifest.mjs. Do not hand-edit.\n"
function validateManifestPackage(descriptor,skillScores,audio,coreContent,dialogueContent,openingContent){
 if(!validCoachModuleSkillScores(skillScores))throw Error('COACH_MANIFEST_INVALID:canonical skill keys')
 // Validate a detached data snapshot: do not freeze the author's input object.
 const p=structuredClone({...descriptor,skillScores})
 const index=createCoachPackageIndex([{...p,...createFixedCoachModuleAudio(audio)}],[p.id])
 createCoachModuleRegistry([p.admission])
 collectCoachRuntimePackages(index,[{id:p.id,skillScores:p.skillScores,coreContent,dialogueContent,openingContent}])
}
function renderCoachManifest(manifest,expectedId,validatePackage){
 const fail=detail=>{throw Error("COACH_MANIFEST_INVALID:"+detail)};
 const exact=(obj,keys)=>plain(obj)&&Object.keys(obj).length===keys.length&&keys.every(k=>Object.hasOwn(obj,k));
 const required=["id","version","presentationVersion","publicContent","skillScores","speechStyle","voice","media","coreContent","dialogueContent","openingContent"];
 const allowed=[...required,"gates","archivedGreetingVoices","writtenChat","ownerAudition"];
 if(!plain(manifest)||required.some(k=>!Object.hasOwn(manifest,k))||Object.keys(manifest).some(k=>!allowed.includes(k))||
  typeof expectedId!=="string"||!/^[a-z][a-z0-9-]{1,63}$/.test(expectedId)||["constructor","prototype","__proto__"].includes(expectedId)||manifest.id!==expectedId||
  typeof manifest.version!=="string"||!manifest.version.trim()||typeof manifest.presentationVersion!=="string"||!/^v(?:1[5-9]|[2-9][0-9]|[1-9][0-9]{2,3})$/.test(manifest.presentationVersion))fail("identity");
 function checkData(v){
  if(v===null||["string","boolean"].includes(typeof v)||typeof v==="number"&&Number.isFinite(v))return;
  if(Array.isArray(v)){v.forEach(checkData);return}
  if(!plain(v)||Object.keys(v).some(k=>["__proto__","constructor","prototype"].includes(k)))fail("data only");
  Object.values(v).forEach(checkData);
 }
 checkData(manifest);
 if(Object.hasOwn(manifest,"ownerAudition")&&typeof manifest.ownerAudition!=="boolean")fail("owner audition");
 const {id,version,presentationVersion,publicContent,skillScores,speechStyle,voice,media,coreContent,dialogueContent,openingContent}=manifest;
 if(publicContent?.persona?.id!==id||!plain(skillScores)||Object.keys(skillScores).length!==49||Object.values(skillScores).some(v=>!Number.isInteger(v)||v<1||v>10))fail("profile");
 if(!exact(coreContent,["core","biography","memory","memoryIndex","personalExample","matrix","earlyContact","audio"])||
  !exact(dialogueContent,["dialogue","living","distinctive","characterSignature","signatureSpeech","speechVariants","reference","practice","conversation","flexibility"])||
  !exact(openingContent,["questions","intro","recording"]))fail("runtime slices");
 if(!exact(voice,["greetings","styles","directions","profiles"])||!loc(voice.greetings,900)||!plain(voice.profiles)||
  Object.keys(voice.profiles).some(k=>!locales.includes(k))||!Object.keys(voice.profiles).length)fail("voice");
 const gateKeys=["mediaStaged","visualDeviceAccepted","acousticReviewed","runtimeWired","publicAdmission"];
 const gates=manifest.gates??Object.fromEntries(gateKeys.map(k=>[k,false]));
 if(!exact(gates,gateKeys)||Object.values(gates).some(v=>typeof v!=="boolean"))fail("gates");
 if(!plain(media)||!Object.hasOwn(media,"motion")||Object.keys(media).some(k=>!["motion","staticMedia"].includes(k))||media.motion!==null&&!plain(media.motion))fail("media");
 if(gates.mediaStaged&&(!media.motion?.poster||!media.motion?.opening||!media.motion?.listening))fail("motion");
 const voices=Object.fromEntries(["ru","en","es"].map(l=>[l,voice.profiles[l]?.voiceName??null]));
 const voiceProfiles=["ru","en","es"].filter(l=>voices[l]!==null).map(locale=>{
  const p=voice.profiles[locale];
  if(!exact(p,["voiceName","register","coaching","therapy","output","acousticStatus"])||typeof p.voiceName!=="string"||!/^[A-Za-z][A-Za-z0-9_-]{0,63}$/.test(p.voiceName)||typeof p.register!=="string"||!p.register.trim()||
   typeof voice.styles?.[locale]!=="string"||!voice.styles[locale].trim()||!["coaching","therapy"].every(k=>typeof voice.directions?.[locale]?.[k]==="string"&&voice.directions[locale][k].trim()))fail("voice "+locale);
  return {...p,version:"hh-coach-live-voice-passports-20261208-v1",profileKey:id+"-gemini-"+locale,personaId:id,locale,presentationVersion,admission:"editorial-only"};
 });
 if(!voiceProfiles.length||voiceProfiles.length!==Object.keys(voice.profiles).length)fail("voice profiles");
 const preview={greeting:voice.greetings,mediaStaged:gates.mediaStaged,portrait:gates.mediaStaged?media.motion.poster.path:null,
  directoryPortrait:media.staticMedia?.directory?.path??null,motion:gates.mediaStaged?{opening:media.motion.opening.path,listening:media.motion.listening.path}:null,
  ...(media.staticMedia?{staticMedia:media.staticMedia}:{})};
 const descriptor={id,kind:"new",speechStyle,admission:{id,version,presentationVersion,voices,gates},publicContent,motion:media.motion,preview,voiceProfiles,...(manifest.archivedGreetingVoices?{archivedGreetingVoices:manifest.archivedGreetingVoices}:{}),...(manifest.writtenChat?{writtenChat:manifest.writtenChat}:{}) ,...(Object.hasOwn(manifest,"ownerAudition")?{ownerAudition:manifest.ownerAudition}:{})};
 const audio={voices,greetings:voice.greetings,styles:voice.styles,directions:voice.directions};
 validatePackage(descriptor,skillScores,audio,coreContent,dialogueContent,openingContent);
 const js=v=>JSON.stringify(v,null,2);
 return {
  "skills.mjs":genMarker+"export const skillScores=Object.freeze("+js(skillScores)+")\n",
  "public.mjs":genMarker+"import {skillScores} from './skills.mjs'\nimport {createFixedCoachModuleAudio} from '../fixed-audio.mjs'\nconst audio=createFixedCoachModuleAudio("+js(audio)+")\nexport const coachModule={..."+js(descriptor)+",skillScores,...audio}\n",
  "core.mjs":genMarker+"export const coreContent="+js(coreContent)+"\n",
  "dialogue.mjs":genMarker+"export const dialogueContent="+js(dialogueContent)+"\n",
  "opening.mjs":genMarker+"export const openingContent="+js(openingContent)+"\n",
  "runtime.mjs":genMarker+"import {coreContent} from './core.mjs'\nimport {dialogueContent} from './dialogue.mjs'\nimport {openingContent} from './opening.mjs'\nimport {skillScores} from './skills.mjs'\nexport const runtimePackage=Object.freeze({id:"+JSON.stringify(id)+",coreContent,dialogueContent,openingContent,skillScores})\n"
 };
}
export const compileCoachModuleManifest=(manifest,id)=>renderCoachManifest(manifest,id,validateManifestPackage)
export function syncCoachManifest(directory,id,{check=false}={}){
 const path=join(directory,'module.json')
 if(!existsSync(path)){
  // Generated wrappers must not become an untracked second source of truth.
  for(const name of ['public.mjs','runtime.mjs','core.mjs','dialogue.mjs','opening.mjs','skills.mjs']){
   const target=join(directory,name)
   if(existsSync(target)&&readFileSync(target,'utf8').startsWith(genMarker))throw Error('COACH_MANIFEST_MISSING:'+id)
  }
  return false
 }
 const files=compileCoachModuleManifest(JSON.parse(readFileSync(path,'utf8')),id)
 for(const [name,body] of Object.entries(files)){
  const target=join(directory,name),old=existsSync(target)?readFileSync(target,'utf8'):null
  if(old!==null&&!old.startsWith(genMarker))throw Error('COACH_MANIFEST_WOULD_OVERWRITE_AUTHORED:'+id+'/'+name)
  if(check&&old!==body)throw Error('COACH_MANIFEST_GENERATED_STALE:'+id+'/'+name)
 }
 if(!check)for(const [name,body] of Object.entries(files))writeFileSync(join(directory,name),body)
 return true
}
