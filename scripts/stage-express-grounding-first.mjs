// Local staging helper. It never pushes, deploys, enables providers, or changes
// the default release. Apply only in an isolated, clean Holistic House worktree
// after the content file has been committed locally and its SHA verified.
import {readFileSync,writeFileSync,existsSync,mkdirSync} from 'node:fs';
import {resolve,dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
import {execFileSync,spawnSync} from 'node:child_process';
throw Error('STAGING HOLD: owner five-stage opening and body-assessment Director/pacer integration must be reconciled with #6612 before staging. Do not bypass.');
const args=process.argv.slice(2),root=resolve(args[0]??'.'),source=args[1],here=resolve(dirname(fileURLToPath(import.meta.url)),'..');
if(!/^[0-9a-f]{40}$/.test(source??''))throw Error('usage: node stage-express-grounding-first.mjs <worktree> <local-content-commit-sha> [--write]');
const git=(...a)=>execFileSync('git',a,{cwd:root,encoding:'utf8'}).trim();
const modulePath='lib/coaching/express-relax-grounding-first.mjs';
const exact=readFileSync(resolve(here,modulePath),'utf8');
const recorded=execFileSync('git',['show',`${source}:${modulePath}`],{cwd:root,encoding:'utf8'});
if(recorded!==exact||readFileSync(resolve(root,modulePath),'utf8')!==exact)throw Error('Content provenance mismatch: commit and checkout must contain exact tested module');
if(git('status','--porcelain'))throw Error('Stage only in a clean isolated worktree');
const changes=new Map();
function load(path){return changes.get(path)??readFileSync(resolve(root,path),'utf8')}
function replace(path,from,to){const s=load(path),i=s.indexOf(from);if(i<0||s.indexOf(from,i+from.length)>=0)throw Error('Missing/nonunique anchor: '+path+' '+from.slice(0,140));changes.set(path,s.slice(0,i)+to+s.slice(i+from.length))}
function prefix(path,imports){const s=load(path);if(s.includes(imports.trim()))throw Error('Already staged: '+path);changes.set(path,imports+'\n'+s)}
const c='lib/coaching/';
// Independent immutable edition, initially selectable for QA only. Activation
// is deliberately a separate owner release decision after full preflight/E2E.
let p=c+'express-scenario-releases.mjs';
prefix(p,"import {GROUNDING_FIRST_RELEASE,GROUNDING_FIRST_EXISTING_COURSE_IDS} from './express-relax-grounding-first.mjs'");
replace(p,'const catalog=Object.freeze({','const catalog=Object.freeze({\n [GROUNDING_FIRST_RELEASE]:Object.freeze({id:GROUNDING_FIRST_RELEASE,sourceCommit:\''+source+'\',protocolEdition:\'hh-express-relax-preferences-v4\',durationSeconds:300,coachIds:GROUNDING_FIRST_EXISTING_COURSE_IDS,locales:Object.freeze([\'ru\',\'en\'])}),');
p=c+'express-deep-rest.mjs';
prefix(p,"import {GROUNDING_FIRST_RELEASE,groundingFirstCoursePractice} from './express-relax-grounding-first.mjs'");
replace(p,'export function deepRestPracticeTitle(coachId,locale,releaseId){','export function deepRestPracticeTitle(coachId,locale,releaseId){if(releaseId===GROUNDING_FIRST_RELEASE)return groundingFirstCoursePractice(coachId,locale)?.title??null;');
replace(p,'export function deepRestPracticeOffer(coachId,locale,releaseId){','export function deepRestPracticeOffer(coachId,locale,releaseId){if(releaseId===GROUNDING_FIRST_RELEASE){const p=groundingFirstCoursePractice(coachId,locale);return p?p.methodLabel+\'. \'+p.perspective:null;}');
replace(p,'export function deepRestScript(coachId,locale,releaseId){','export function deepRestScript(coachId,locale,releaseId){if(releaseId===GROUNDING_FIRST_RELEASE)return groundingFirstCoursePractice(coachId,locale)?.blocks.slice()??null;');
replace(p,'id===DEEP_REST_RELEASE||id===VARIED_REST_RELEASE','id===DEEP_REST_RELEASE||id===VARIED_REST_RELEASE||id===GROUNDING_FIRST_RELEASE');
p=c+'relax-chat-preferences-v20261208.mjs';
prefix(p,"import {GROUNDING_FIRST_RELEASE,groundingFirstProtocolFields,groundingFirstCoursePractice} from './express-relax-grounding-first.mjs'");
replace(p,'return releaseId===VARIED_REST_RELEASE?variedRestProtocolFields(fields,coachId,locale):fields','return releaseId===GROUNDING_FIRST_RELEASE?groundingFirstProtocolFields(fields,coachId,locale):releaseId===VARIED_REST_RELEASE?variedRestProtocolFields(fields,coachId,locale):fields');
replace(p,'snapshot.releaseId===VARIED_REST_RELEASE?variedRestCoursePractice(snapshot.coachId,snapshot.locale)?.title:null','snapshot.releaseId===GROUNDING_FIRST_RELEASE?groundingFirstCoursePractice(snapshot.coachId,snapshot.locale)?.title:snapshot.releaseId===VARIED_REST_RELEASE?variedRestCoursePractice(snapshot.coachId,snapshot.locale)?.title:null');
p=c+'anti-stress-free-native.mjs';
prefix(p,"import {GROUNDING_FIRST_RELEASE,groundingFirstInstruction} from './express-relax-grounding-first.mjs'");
replace(p,'const relax=mini?(captureSpec.releaseId===VARIED_REST_RELEASE?','const relax=mini?(captureSpec.releaseId===GROUNDING_FIRST_RELEASE?groundingFirstInstruction(personaId,locale):captureSpec.releaseId===VARIED_REST_RELEASE?');
p=c+'native-relax-capture-runtime.mjs';
prefix(p,"import {GROUNDING_FIRST_RELEASE,groundingFirstCoursePractice} from './express-relax-grounding-first.mjs'");
replace(p,'const varied=spec.releaseId===VARIED_REST_RELEASE?variedRestCoursePractice(spec.coachId,spec.locale):null','const varied=spec.releaseId===GROUNDING_FIRST_RELEASE?groundingFirstCoursePractice(spec.coachId,spec.locale):spec.releaseId===VARIED_REST_RELEASE?variedRestCoursePractice(spec.coachId,spec.locale):null');
p=c+'express-live-practice-selection.mjs';
prefix(p,"import {GROUNDING_FIRST_RELEASE,groundingFirstCoursePractice,groundingFirstBudget,groundingFirstBlockCue} from './express-relax-grounding-first.mjs'");
replace(p,'if(spec.releaseId===VARIED_REST_RELEASE){\n  const authored=variedRestCoursePractice(spec.coachId,spec.locale)','if(spec.releaseId===GROUNDING_FIRST_RELEASE||spec.releaseId===VARIED_REST_RELEASE){\n  const authored=spec.releaseId===GROUNDING_FIRST_RELEASE?groundingFirstCoursePractice(spec.coachId,spec.locale):variedRestCoursePractice(spec.coachId,spec.locale)');
replace(p,'(isDeepRestRelease(spec.releaseId)?deepRestBudget(elapsedSeconds,remainingSeconds):','(spec.releaseId===GROUNDING_FIRST_RELEASE?groundingFirstBudget(elapsedSeconds,remainingSeconds):isDeepRestRelease(spec.releaseId)?deepRestBudget(elapsedSeconds,remainingSeconds):');
replace(p,'...(spec.releaseId===VARIED_REST_RELEASE?{scenarioReleaseId:spec.releaseId}:{})','...([GROUNDING_FIRST_RELEASE,VARIED_REST_RELEASE].includes(spec.releaseId)?{scenarioReleaseId:spec.releaseId}:{})');
replace(p,'if(selection.scenarioReleaseId===VARIED_REST_RELEASE)return','if(selection.scenarioReleaseId===GROUNDING_FIRST_RELEASE)return groundingFirstBlockCue({blocks:selection.steps},1)\n if(selection.scenarioReleaseId===VARIED_REST_RELEASE)return');
// Native practice pacing changes are release-specific. The existing app owns
// consent, transport identity and actual player callbacks. Historical branches
// continue to use the previous pacing path without alteration.
p=c+'anti-stress-guided-voice.mjs';
prefix(p,"import {GROUNDING_FIRST_RELEASE,groundingFirstCoursePractice,groundingFirstBudget,createGroundingFirstDelivery,matchesGroundingFirstBlockCaption,groundingFirstBlockCue,GROUNDING_FIRST_PACING} from './express-relax-grounding-first.mjs'");
replace(p,'releaseId)=>releaseId===VARIED_REST_RELEASE?','releaseId)=>releaseId===GROUNDING_FIRST_RELEASE?groundingFirstCoursePractice(coachId,locale)?.permission:releaseId===VARIED_REST_RELEASE?');
replace(p,"if(deepRest)return 'GUIDED AUDIO PRACTICE:","if(releaseId===GROUNDING_FIRST_RELEASE)return 'GUIDED AUDIO PRACTICE: exact grounding meditation first. After explicit permission, speak only this first block verbatim: '+groundingFirstCoursePractice(personaId,locale).blocks[0]+' Wait in silence for the separate application cue to authorize the signature block and its integration. Never start the next block, ask a question or return independently. Respect a stop or discomfort immediately.'\n if(deepRest)return 'GUIDED AUDIO PRACTICE:");
replace(p,'const transcript=createAntiStressObservedTranscript()','const transcript=createAntiStressObservedTranscript()\n const grounding=releaseId===GROUNDING_FIRST_RELEASE?groundingFirstCoursePractice(coachId,locale):null\n const delivery=grounding?createGroundingFirstDelivery():null\n let signatureStartedAt=null,blockCaptionVerified=false,groundingRetry=false,stageBudget=null');
replace(p,'replayPending=false;transcript.reset()}','replayPending=false;signatureStartedAt=null;blockCaptionVerified=false;groundingRetry=false;stageBudget=null;delivery?.reset();transcript.reset()}');
replace(p,'pausedAt=now\n  if(playing)',"if(grounding&&playing)return false // never count hidden/parked grounding audio\n  if(grounding&&issued===1&&!delivery.pause(now))return false\n  pausedAt=now\n  if(playing)");
replace(p,'if(turnPlaybackAt!==null)turnPlaybackAt+=delta\n  pausedAt=null','if(turnPlaybackAt!==null)turnPlaybackAt+=delta\n  if(signatureStartedAt!==null)signatureStartedAt+=delta\n  if(grounding&&issued===1&&!delivery.resume(now)){reset();return false}\n  pausedAt=null');
replace(p,'const seconds=express?(deepRest?deepRestBudget(elapsed,effectiveRemaining):','const seconds=express?(grounding?groundingFirstBudget(elapsed,effectiveRemaining):deepRest?deepRestBudget(elapsed,effectiveRemaining):');
replace(p,'if(seconds!==null){active=true;issued=1;startedAt=deepRest?turnPlaybackAt:null;finishAt=now+seconds*1000}','if(seconds!==null){active=true;issued=1;startedAt=grounding?null:deepRest?turnPlaybackAt:null;finishAt=now+seconds*1000;if(grounding){delivery.begin(now);stageBudget=seconds;signatureStartedAt=null;blockCaptionVerified=false;groundingRetry=false}}');
replace(p,'coachTurn=true\n    if((norm(row.text)','coachTurn=true\n    if(grounding&&active&&turnAudio){blockCaptionVerified=matchesGroundingFirstBlockCaption(grounding,issued,row.text);if(issued===1)delivery.completeTurn(now,blockCaptionVerified)}\n    if((norm(row.text)');
replace(p,'function playbackStart(now){playing=true;playedAt=null;if(deepRest&&Number.isSafeInteger(now)){if(turnAudio&&turnPlaybackAt===null)turnPlaybackAt=now;if(active&&startedAt===null)startedAt=now}}','function playbackStart(now){playing=true;playedAt=null;if(deepRest&&Number.isSafeInteger(now)){if(turnAudio&&turnPlaybackAt===null)turnPlaybackAt=now;if(active&&startedAt===null){startedAt=now;if(grounding)finishAt=now+stageBudget*1000}if(grounding&&active){if(issued===1)delivery.audioStart(now);if(issued===2&&signatureStartedAt===null)signatureStartedAt=now}}}');
replace(p,'function playbackEnd(now){playing=false;playedAt=Number.isSafeInteger(now)?now:null}','function playbackEnd(now){playing=false;playedAt=Number.isSafeInteger(now)?now:null;if(grounding&&active&&issued===1)delivery.audioEnd(now)}');
replace(p,'if(!completeAudio||playing||playedAt===null)return null\n  const pause=',`if(!completeAudio||playing||playedAt===null)return null
  if(grounding){
   // Do not fabricate completion when the admitted window cannot fit both phases.
   const incomplete=()=>{reset();return {realtimeInput:{text:'[APPLICATION PRACTICE INCOMPLETE — NOT HUMAN SPEECH OR CONSENT] The complete guided exercise could not be delivered within this window. Gently return to the room, say that the practice is incomplete without claiming a result, and offer the existing separate feedback and readiness-to-finish questions, one at a time. Never mark the exercise complete or read this control event aloud.'}}}
   const advance=block=>{issued=block;completeAudio=false;playedAt=null;blockCaptionVerified=false;groundingRetry=false;return groundingFirstBlockCue(grounding,block)}
   if(!Number.isFinite(effectiveRemaining)||effectiveRemaining<=GROUNDING_FIRST_PACING.closingReserveMs/1000){
    if(issued!==3||!blockCaptionVerified||signatureStartedAt===null||now-signatureStartedAt<GROUNDING_FIRST_PACING.signatureMinMs)return incomplete()
   }
   if(!blockCaptionVerified){
    if(groundingRetry||effectiveRemaining<=(issued===1?175:95))return incomplete()
    groundingRetry=true;completeAudio=false;playedAt=null;if(issued===1){delivery.begin(now);startedAt=null}if(issued===2)signatureStartedAt=null
    return groundingFirstBlockCue(grounding,issued,{replay:true})
   }
   if(issued===1){
    if(effectiveRemaining<130)return incomplete()
    return delivery.authorize(now,effectiveRemaining*1000)?advance(2):null
   }
   if(issued===2){
    if(effectiveRemaining<=70)return incomplete()
    return now-playedAt>=15000?advance(3):null
   }
   if(issued===3&&signatureStartedAt!==null&&now-signatureStartedAt>=GROUNDING_FIRST_PACING.signatureMinMs&&now-playedAt>=10000&&(now>=finishAt||effectiveRemaining<=55)){
    reset();return {realtimeInput:{text:'[APPLICATION PRACTICE PACING — NOT HUMAN SPEECH OR CONSENT] Gently return to the room now; invite the existing authored feedback, wait and acknowledge, then follow the separate rating and finish checkpoints. Do not claim a result or read this event aloud.'}}
   }
   return null
  }
  const pause=`);
// Preserve historical title; display the correct current title for explicit new QA sessions.
p='components/express-relax-completion.jsx';
prefix(p,"import {GROUNDING_FIRST_RELEASE,groundingFirstCourseCard} from '@/lib/coaching/express-relax-grounding-first.mjs'");
replace(p,'const currentTitle=spec.releaseId===VARIED_REST_RELEASE?','const currentTitle=spec.releaseId===GROUNDING_FIRST_RELEASE?groundingFirstCourseCard(current.coachId,lang)?.title||current.title[lang]:spec.releaseId===VARIED_REST_RELEASE?');
// Add tests without touching prior pinned-edition assertions.
// The draft can already contain these exact files. Do not overwrite a
// different version in the destination worktree or publish duplicate files.
for(const path of ['tests/express-relax-grounding-first.test.mjs','docs/coaching/HH_EXPRESS_GROUNDING_FIRST_20261210.md']){
 const expected=readFileSync(resolve(here,path),'utf8'),dest=resolve(root,path);
 if(existsSync(dest)){
  if(readFileSync(dest,'utf8')!==expected)throw Error('Existing staged file differs: '+path);
 }else changes.set(path,expected);
}
for(const [path,content] of changes){if(!path.endsWith('.mjs'))continue;const check=spawnSync(process.execPath,['--input-type=module','--check'],{input:content,encoding:'utf8'});if(check.status!==0)throw Error('Staged syntax failed: '+path+' '+check.stderr)}
console.log('Staged source plan:',[...changes.keys()]);
if(!args.includes('--write')){console.log('Dry run: no files changed.');process.exit(0)}
// All replacements and provenance checks succeeded before the first write.
for(const [path,content] of changes){mkdirSync(dirname(resolve(root,path)),{recursive:true});writeFileSync(resolve(root,path),content)}
console.log('Local candidate written. Run focused tests, full source preflight, exact runtime and voice acceptance. No branch push/deploy performed. Default remains unchanged.');
