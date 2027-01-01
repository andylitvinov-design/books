import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
const src=readFileSync(new URL('../components/app/messages-simple-inbox.jsx',import.meta.url),'utf8');
test('tab is read reactively from Next search params and observes history changes',()=>{
 assert.match(src,/const routeParams=useSearchParams\(\)/);
 assert.match(src,/const routeTab=normalizeMessagesTab\(routeParams.get\('tab'\)\)/);
 assert.match(src,/\},\[accountId,routeTab,routeRequestId\]\)/);
});
function tabEffect(routeTab,routeRequestId){
 const a=src.indexOf('  // The query string is the canonical folder');
 const b=src.indexOf('  const onCrmThreads=',a);
 assert.ok(a>=0&&b>a);
 const writes=[];
 runInNewContext(src.slice(a,b),{routeTab,routeRequestId,accountId:'owner',useEffect:fn=>fn(),setTab:v=>writes.push(v)});
 return writes;
}
test('browser history returns to the folder in the URL',()=>{
 assert.deepEqual(tabEffect('requests',''),['requests']);
 assert.deepEqual(tabEffect('chats',''),['chats']);
});
test('specific authorized request selection owns its folder, not stale tab query',()=>{
 assert.deepEqual(tabEffect('requests','11111111-1111-1111-1111-111111111111'),[]);
});
