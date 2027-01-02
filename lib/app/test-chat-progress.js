import {appFetch} from './client-fetch';
import {buildExplorerEntries} from '../assessments/test-explorer';
import {verifiedTestChatSelection,launchVerifiedTestChat} from './test-chat-selection.mjs';

export async function loadTestChatSelection({accountId,locale,signal}){
 if(!accountId||signal?.aborted||!['ru','en','es'].includes(locale))return null;
 const boot=await appFetch('bootstrap',undefined,'GET',{accountId,signal});
 if(signal?.aborted||boot?.account?.id!==accountId)return null;
 const next=boot.activeTestPlan?.definitionIds?.[boot.activeTestPlan.currentIndex];
 if(typeof next!=='string')return null;
 const entry=buildExplorerEntries({locale,audience:'account',localizedAssessmentIds:boot.localizedAssessmentIds||[]})
  .find(row=>row.definition?.id===next&&row.selectable===true);
 return verifiedTestChatSelection(boot,{accountId,locale,
  lookup:()=>entry&&{...entry.definition,title:entry.title,selectable:entry.selectable}});
}
export function startTestChatSelection({selection,accountId,locale,signal}){
 return launchVerifiedTestChat({selection,accountId,locale,signal,confirmed:true,request:appFetch,newOperationId:()=>crypto.randomUUID()});
}
