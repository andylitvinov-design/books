// Advisory observation of bounded conversation history, never consent or durable evidence.
// No model call, storage, new provider or raw client text in the result.
const ordinary=Object.freeze(['substantive_reply','emotion_shared']);
export function inspectScenarioDrift({turns=[],conversationAct,previousAct,exitOffer=false,offStageQuestion=false,persistentRepeatEligible=false}={}){
 const result=(codes,assessed=false,persistentRepeat=false)=>({
   version:'hh-scenario-drift-v2',authority:'advisory_only',codes,
   signal:!assessed?'unknown':codes.includes('possible_off_stage_question')||codes.includes('possible_unsolicited_exit')||codes.length>=2||persistentRepeat?'red':codes.length?'yellow':'green',
   persistentRepeat:assessed&&persistentRepeat
 });
 if(!Array.isArray(turns)||!ordinary.includes(conversationAct)||!ordinary.includes(previousAct))return result([]);
 const rows=turns.slice(-10),last=rows.at(-1),prior=rows.at(-2);
 if(last?.role!=='assistant'||last.interrupted===true||prior?.role!=='user'||prior.interrupted===true||typeof last.content!=='string'||typeof prior.content!=='string')return result([]);
 const q=s=>typeof s==='string'?[...s.matchAll(/[^.!?？。！\n]{4,250}[?？]/gu)].map(m=>m[0].normalize('NFKC').toLowerCase().replace(/ё/g,'е').replace(/[^\p{L}\p{N}\s]/gu,' ').replace(/\s+/gu,' ').trim()):[];
 const lastQ=q(last.content),codes=[];
 if(exitOffer===true)codes.push('possible_unsolicited_exit');
 if(offStageQuestion===true)codes.push('possible_off_stage_question');
 if(lastQ.length>1)codes.push('question_overload');
 if(lastQ.length===1&&prior.content.trim().split(/\s+/u).length>=4){
   for(let i=rows.length-3;i>=0;i--){
     if(rows[i]?.role!=='assistant'||rows[i].interrupted===true||rows[i+1]?.role!=='user'||rows[i+1].interrupted===true)continue;
     if(q(rows[i].content).includes(lastQ[0])&&typeof rows[i+1].content==='string'&&rows[i+1].content.trim().split(/\s+/u).length>=4){codes.push('possible_repeated_question');break}
   }
 }
 // Escalate only a contiguous three-question repetition. Older user turn
 // must have passed the same ordinary-act/boundary eligibility upstream.
 const older=rows.at(-4),olderCoach=rows.at(-5),middleCoach=rows.at(-3);
 const substantive=row=>row?.role==='user'&&row.interrupted!==true&&typeof row.content==='string'&&row.content.trim().split(/\s+/u).length>=4;
 const same=row=>row?.role==='assistant'&&row.interrupted!==true&&q(row.content).length===1&&q(row.content)[0]===lastQ[0];
 const persistentRepeat=persistentRepeatEligible===true&&codes.includes('possible_repeated_question')&&substantive(older)&&substantive(prior)&&same(olderCoach)&&same(middleCoach);
 return result(codes,true,persistentRepeat);
}
// Existing mandatory course/consent instructions always retain priority.
export function appendScenarioDriftGuidance(base,review,limit=620){
 if(typeof base!=='string'||base.length>limit||!review?.codes?.length||!['yellow','red'].includes(review.signal))return base;
 const map={possible_unsolicited_exit:' Do not offer an unsolicited exit.',possible_off_stage_question:' Do not repeat the off-stage question; gently reconnect to the current authorized scenario.',question_overload:' Ask at most one question.',possible_repeated_question:' Acknowledge answers; avoid repeating.'};
 const suffix=review.codes.map(c=>map[c]||'').join('');
 if(!suffix)return base;
 const cue=review.signal==='red'
   ?' RED drift: gently return at the next appropriate reply; acknowledge the client first. Never force consent or override safety.'
   :' YELLOW drift: gently return within 1–2 turns if appropriate; acknowledge the client first. Respect consent and safety.';
 const compact=review.signal==='red'
   ?' RED: gently resume authorized step next; honor client choice/safety.'
   :' YELLOW: gently resume authorized step soon; honor client choice/safety.';
 for(const addition of [cue+suffix,compact+suffix])if(base.length+addition.length<=limit)return base+addition;
 return base;
}
