import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
const source=readFileSync(new URL('../components/express-analysis-voice-panel.jsx',import.meta.url),'utf8')
function extract(s){const i=s.indexOf(" async function prepare("),j=s.indexOf(" function record(",i);return s.slice(i,j);}
async function exercise(s,opts){const calls=[];const alive={current:true},busy={current:false};
const p={busy,alive,recorder:{current:null},owner:'owner',ready:true,voice:'Despina',voiceConsent:true,storageConsent:true,coach:'carmen',attemptId:null,restored:null,lang:'en',ANALYSIS_SESSION_ID:'basic',flushSync:fn=>fn(),installRecord:()=>({id:'exact-draft'}),primeStandardVoiceOutput:()=>opts.output?{cancel(){calls.push('cancel')}}:null,
persist:async()=>{calls.push('persist');if(opts.unmount)alive.current=false;return opts.save;},voiceRef:{current:opts.ref===false?null:{startPreparedAnalysis:(out,scope)=>{if(!out||scope.protocolId!=='exact-draft')throw Error('scope');calls.push('start');return opts.ack;}}},setConnectionEnded:b=>{if(b)calls.push('notice')},setSaveState:()=>calls.push('error')};
await Function(...Object.keys(p),extract(s)+"\nreturn prepare")(...Object.values(p))(true);return calls;
}
for(const x of [{"save":true,"ack":false,"output":true,"start":1,"notice":1},{"save":true,"ack":true,"output":true,"start":1,"notice":0},{"save":false,"ack":true,"output":true,"start":0,"notice":0},{"save":true,"ack":true,"output":false,"start":0,"notice":1},{"save":true,"ack":true,"output":true,"ref":false,"start":0,"notice":1},{"save":true,"ack":true,"output":true,"unmount":true,"start":0,"notice":0}])test('Basic Interview voice launch '+JSON.stringify(x),async()=>{
 const result=await exercise(source,x)
 for(const event of ['start','notice'])assert.equal(result.filter(y=>y===event).length,x[event])
 assert.ok(!result.includes('error'))
 if(x.start)assert.ok(result.indexOf('persist')<result.indexOf('start'))
})
