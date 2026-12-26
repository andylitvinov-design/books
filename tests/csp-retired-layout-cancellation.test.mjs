import test from 'node:test'
import assert from 'node:assert/strict'
import {classifyRetiredLayoutChunk as classify} from '../scripts/csp-navigation-diagnostics.mjs'

const origin='http://127.0.0.1:3123'
const about=origin+'/en/about'
const tantra=origin+'/en/academy/reiki/tantra-reiki'
const chunk=origin+'/_next/static/chunks/app/layout-e0db102278a66ccf.js'
const error={type:'window-error',time:27,documentProbe:'outgoing',url:about,ownsHistoryEntry:false,
 message:'Uncaught ChunkLoadError: Loading chunk 7177 failed.\n(error: '+chunk+')'}
const evidence={engine:'chromium',readiness:'rapid-history',origin,
 failedRequests:[{phase:'back-from-tantra',url:chunk,method:'GET',error:'net::ERR_ABORTED'}],
 lifecycle:[
  {type:'navigate',time:1,documentProbe:'outgoing',url:tantra,navigationType:'traverse',sameDocument:true,ownsHistoryEntry:true,destination:about},
  {type:'navigate',time:4,documentProbe:'outgoing',url:about,navigationType:'replace',sameDocument:false,ownsHistoryEntry:false,destination:about},
  {type:'resource-error',time:9,documentProbe:'outgoing',targetTag:'SCRIPT',resourceUrl:chunk},
  error,
  {type:'pagehide',time:33,documentProbe:'outgoing',url:about},
  {type:'init',time:43,documentProbe:'arrival',url:about},
  {type:'domcontentloaded',time:56,documentProbe:'arrival',url:about,documentClass:'public-video',ownsHistoryEntry:true},
 ]}
test('rapid Back proves the aborted layout belongs only to the retired Tantra renderer',()=>{
 const result=classify(error,evidence)
 assert.equal(result?.kind,'chromium-retired-layout-chunk')
 assert.equal(result?.sourceDocument,'outgoing')
 assert.equal(result?.destinationDocument,'arrival')
})
test('other policy, destination, network and active-document errors stay fatal',()=>{
 const without=kind=>evidence.lifecycle.filter(e=>e.type!==kind)
 for(const c of [
  {...evidence,engine:'webkit'}, {...evidence,readiness:'loaded-history'},
  {...evidence,failedRequests:[]},
  {...evidence,failedRequests:[{...evidence.failedRequests[0],error:'net::ERR_BLOCKED_BY_CSP'}]},
  {...evidence,lifecycle:without('resource-error')}, {...evidence,lifecycle:without('pagehide')},
  {...evidence,lifecycle:without('domcontentloaded')},
  {...evidence,lifecycle:[...evidence.lifecycle,{type:'policy-violation',time:10,documentProbe:'outgoing'}]},
 ])assert.equal(classify(error,c),null)
 assert.equal(classify({...error,ownsHistoryEntry:true},evidence),null)
 assert.equal(classify({...error,type:'unhandled-rejection'},evidence),null)
 assert.equal(classify({...error,message:error.message.replace('/layout-','/page-')},evidence),null)
})
