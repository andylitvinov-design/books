import test from 'node:test';
import assert from 'node:assert/strict';
import {readOwnerDotReviewRequest,REVIEW_COOKIE_OPTIONS,REVIEW_PATH} from '../lib/practitioners/owner-dot-review-request.mjs';
const origin='https://holistichouse.pro',reference='HH-DOT-'+'A'.repeat(32);
const body=JSON.stringify({reference});
function request({host=origin,requestOrigin=origin,path=REVIEW_PATH,type='application/json',data=body,method='POST'}={}){
 return new Request(host+path,{method,headers:{origin:requestOrigin,'content-type':type},...(method==='POST'?{body:data}:{})});
}
test('only canonical same-origin JSON POST can identify a review draft',async()=>{
 assert.equal(await readOwnerDotReviewRequest(request()),reference);
 for(const opts of [{host:'https://another.example'},{requestOrigin:'https://another.example'},{path:'/elsewhere'},{type:'text/plain'},{method:'GET'}])
  assert.equal(await readOwnerDotReviewRequest(request(opts)),null);
});
test('the request cannot carry draft text, actor, receipt, grant or oversized content',async()=>{
 for(const data of ['x'.repeat(513),'null','[]',JSON.stringify({reference,text:'Fake review'}),JSON.stringify({reference,ownerVerified:true})])
  assert.equal(await readOwnerDotReviewRequest(request({data})),null);
});
test('the review token is not script-readable or sent on cross-site requests',()=>{
 assert.equal(REVIEW_COOKIE_OPTIONS.httpOnly,true);
 assert.equal(REVIEW_COOKIE_OPTIONS.secure,true);
 assert.equal(REVIEW_COOKIE_OPTIONS.sameSite,'strict');
 assert.equal(REVIEW_COOKIE_OPTIONS.path,REVIEW_PATH);
 assert.equal(REVIEW_COOKIE_OPTIONS.maxAge,300);
});
