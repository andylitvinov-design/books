import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {suspectSpokenLanguage,speechEvidenceLanguage,isSuspectShortRussianSpeech,speechEvidenceCandidate,speechWordErrors,shouldReviewSpeech,speechReviewCandidateText} from '../lib/coaching/coach-speech-evidence.mjs'
test('reported short wrong-script token is review-only, not a guessed correction',()=>{
  assert.equal(isSuspectShortRussianSpeech('postawszym','ru'),true)
  for(const text of ['уставшим','Whisper','GPT','business','stop','нет','не хочу','Я использую Whisper','postawszym and other words'])assert.equal(isSuspectShortRussianSpeech(text,'ru'),false,text)
  assert.equal(isSuspectShortRussianSpeech('postawszym','en'),false)
  assert.equal(speechEvidenceLanguage('Я использую Whisper','ru'),'mixed')
})
test('machine agreement never labels a user confirmation; stale edits win',()=>{
  assert.deepEqual(speechEvidenceCandidate({raw:'Уставшим.',candidate:'уставшим',locale:'ru',revision:1,currentRevision:1}),{state:'machine_checked',text:'уставшим'})
  assert.equal(speechEvidenceCandidate({raw:'Я хочу',candidate:'Я не хочу',locale:'ru',revision:1,currentRevision:1}).state,'uncertain')
  assert.equal(speechEvidenceCandidate({raw:'postawszym',candidate:'уставшим',locale:'ru',revision:1,currentRevision:1}).state,'uncertain')
  assert.equal(speechEvidenceCandidate({raw:'нет',candidate:'да',revision:1,currentRevision:2}).state,'stale')
  assert.equal(speechEvidenceCandidate({raw:'нет',candidate:'да',revision:1,currentRevision:1,userEdited:true}).state,'stale')
})
test('word error counts substitutions, insertions and deletions',()=>{
  assert.deepEqual(speechWordErrors('Я не хочу','Я хочу'),{errors:1,words:3})
  assert.deepEqual(speechWordErrors('уставшим','postawszym'),{errors:1,words:1})
  assert.deepEqual(speechWordErrors('Hola','Hola mundo'),{errors:1,words:1})
})
test('live review uses speech only and never replays a candidate',()=>{
  const live=readFileSync(new URL('../components/my-coach-gemini-live.jsx',import.meta.url),'utf8')
  const parent=readFileSync(new URL('../components/my-coach-live-dialogue.jsx',import.meta.url),'utf8')
  assert.ok(live.indexOf('if(decision?.transcriptReview)')<live.indexOf('void checkpoint(r,value,preceding)'))
  assert.match(parent,/details\?\.source==='speech'/)
  assert.match(live,/onInputFinal\?\.\(body,\{source:'typed'\}\)/)
})

test('expanded review is optional and candidate output stays unverified',()=>{
 assert.equal(shouldReviewSpeech('postawszym','ru',false),true)
 assert.equal(shouldReviewSpeech('это совершенно русская фраза','en',false),false)
 assert.equal(shouldReviewSpeech('это совершенно русская фраза','en',true),true)
 assert.equal(shouldReviewSpeech('это совершенно русская фраза','es',true),true)
 assert.equal(shouldReviewSpeech('Я использую Whisper','ru',true),false)
 assert.equal(shouldReviewSpeech('business','ru',true),false)
 assert.equal(speechReviewCandidateText('postawszym','postawszym','ru'),'')
 assert.equal(speechReviewCandidateText('Уставшим','postawszym','ru'),'Уставшим')
 assert.equal(speechReviewCandidateText('bad\u0000text','postawszym','ru'),'')
})

test('distinct short Portuguese captions cannot be silently accepted in English',()=>{
 for(const text of ['Errei. Tá bom.','Errei. Ta bom.','Tá bom.','Está bom.'])assert.equal(suspectSpokenLanguage(text,'en'),true,text);
 for(const text of ["I'm good.","I'm okay.",'Fine.','Tom','I feel good'])assert.equal(suspectSpokenLanguage(text,'en'),false,text);
});

test('standalone language evidence preserves contractions without treating mixed answers or typed text as foreign',()=>{
 for(const text of ["I don't know.","I don’t know.", "I DON’T KNOW!"]){
  assert.equal(suspectSpokenLanguage(text,'es'),true,text)
  assert.equal(suspectSpokenLanguage(text,'en'),false,text)
 }
 for(const text of ["I don't know, pero quiero intentarlo.", "I don’t know, gracias.", "No sé.", "Tom O’Neil", "No"]){
  assert.equal(suspectSpokenLanguage(text,'es'),false,text)
 }
 assert.equal(suspectSpokenLanguage("I don't know.",'ru'),true)
 assert.equal(suspectSpokenLanguage("Я не знаю, I don't know.",'ru'),false)
 const live=readFileSync(new URL('../components/my-coach-gemini-live.jsx',import.meta.url),'utf8')
 assert.match(live,/suspectSpokenLanguage\(value,r.locale,evidence\?\.inputLanguage\)/)
 assert.match(live,/suspectSpokenLanguage\(preview,r.locale,frame.inputLanguage\)/)
})
