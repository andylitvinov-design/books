// Advisory observation of bounded conversation history, never consent or durable evidence.
// No model call, storage, new provider or raw client text in the result.
const blocked=Object.freeze(["greeting","topic_shift","correction","question_to_coach","clarification_request","gratitude","negation","uncertainty","hesitation","option_reference","affirmation"]);
export function inspectScenarioDrift({turns=[],conversationAct,previousAct,exitOffer=false}={}){
 const result=codes=>({version:'hh-scenario-drift-v1',authority:'advisory_only',codes});
 if(!Array.isArray(turns)||!conversationAct||!previousAct||blocked.includes(conversationAct)||blocked.includes(previousAct))return result([]);
 const rows=turns.slice(-10),last=rows.at(-1),prior=rows.at(-2);
 if(last?.role!=='assistant'||last.interrupted===true||prior?.role!=='user'||prior.interrupted===true||typeof last.content!=='string'||typeof prior.content!=='string')return result([]);
 const q=s=>typeof s==='string'?[...s.matchAll(/[^.!?？。！\n]{4,250}[?？]/gu)].map(m=>m[0].normalize('NFKC').toLowerCase().replace(/ё/g,'е').replace(/[^\p{L}\p{N}\s]/gu,' ').replace(/\s+/gu,' ').trim()):[];
 const lastQ=q(last.content),codes=[];
 if(exitOffer===true)codes.push('possible_unsolicited_exit');
 if(lastQ.length>1)codes.push('question_overload');
 if(lastQ.length===1&&prior.content.trim().split(/\s+/u).length>=4){
   for(let i=rows.length-3;i>=0;i--){
     if(rows[i]?.role!=='assistant'||rows[i].interrupted===true||rows[i+1]?.role!=='user'||rows[i+1].interrupted===true)continue;
     if(q(rows[i].content).includes(lastQ[0])&&typeof rows[i+1].content==='string'&&rows[i+1].content.trim().split(/\s+/u).length>=4){codes.push('possible_repeated_question');break}
   }
 }
 return result(codes);
}
export function appendScenarioDriftGuidance(base,review,limit=620){
 if(typeof base!=='string'||base.length>limit||!review?.codes?.length)return base;
 const map={possible_unsolicited_exit:' Do not offer an unsolicited exit.',question_overload:' Ask at most one question.',possible_repeated_question:' Acknowledge answers; avoid repeating.'};
 const suffix=review.codes.map(c=>map[c]||'').join('');
 const cue=' If client consent and safety permit, answer their latest point; resume the authorized step.'+suffix;
 return suffix&&base.length+cue.length<=limit?base+cue:base;
}
