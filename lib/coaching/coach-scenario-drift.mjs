// Advisory observation of bounded conversation history, never consent or durable evidence.
// No model call, storage, new provider or raw client text in the result.
const ordinary=Object.freeze(['substantive_reply','emotion_shared']);
// Exclude incomplete, corrected-away or private recall material. History is
// advisory and must never be used as a source of personal facts in a cue.
const eligible=row=>row&&typeof row.content==='string'&&row.content.trim()&&row.content.length<=4000&&row.interrupted!==true&&row.unanswered!==true&&row.requestedSavedContext!==true&&row.privateGreetingPrefix!==true&&row.rejected!==true&&row.final!==false;
export function inspectScenarioDrift({turns=[],conversationAct,previousAct,exitOffer=false,offStageQuestion=false,persistentRepeatEligible=false}={}){
 const result=(codes,assessed=false,persistentRepeat=false)=>({
   version:'hh-scenario-drift-v2',authority:'advisory_only',codes,
   signal:!assessed?'unknown':codes.includes('possible_off_stage_question')||codes.includes('possible_unsolicited_exit')||codes.length>=2||persistentRepeat?'red':codes.length?'yellow':'green',
   persistentRepeat:assessed&&persistentRepeat
 });
 if(!Array.isArray(turns)||!ordinary.includes(conversationAct)||!ordinary.includes(previousAct))return result([]);
 const rows=turns.slice(-10),last=rows.at(-1),prior=rows.at(-2);
 if(last?.role!=='assistant'||prior?.role!=='user'||!eligible(last)||!eligible(prior))return result([]);
 const q=s=>typeof s==='string'?[...s.matchAll(/[^.!?？。！\n]{4,250}[?？]/gu)].map(m=>m[0].normalize('NFKC').toLowerCase().replace(/ё/g,'е').replace(/[^\p{L}\p{N}\s]/gu,' ').replace(/\s+/gu,' ').trim()):[];
 const lastQ=q(last.content),codes=[];
 if(exitOffer===true)codes.push('possible_unsolicited_exit');
 if(offStageQuestion===true)codes.push('possible_off_stage_question');
 if(lastQ.length>1)codes.push('question_overload');
 if(lastQ.length===1&&prior.content.trim().split(/\s+/u).length>=4){
   for(let i=rows.length-3;i>=0;i--){
     if(rows[i]?.role!=='assistant'||rows[i+1]?.role!=='user'||!eligible(rows[i])||!eligible(rows[i+1]))continue;
     if(q(rows[i].content).includes(lastQ[0])&&typeof rows[i+1].content==='string'&&rows[i+1].content.trim().split(/\s+/u).length>=4){codes.push('possible_repeated_question');break}
   }
 }
 // Escalate only a contiguous three-question repetition. Older user turn
 // must have passed the same ordinary-act/boundary eligibility upstream.
 const older=rows.at(-4),olderCoach=rows.at(-5),middleCoach=rows.at(-3);
 const substantive=row=>row?.role==='user'&&eligible(row)&&row.content.trim().split(/\s+/u).length>=4;
 const same=row=>row?.role==='assistant'&&eligible(row)&&q(row.content).length===1&&q(row.content)[0]===lastQ[0];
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
 // Tight voice sideband: a complete high-priority instruction is better
 // than dropping all corrective guidance. Never truncate or replace the
 // authoritative checkpoint, and never attach new stage/consent authority.
 const short={
   possible_off_stage_question:' Stay with the authorized step.',
   possible_unsolicited_exit:' Do not invite an exit.',
   question_overload:' One question at most.',
   possible_repeated_question:' Reflect; avoid repeating.'
 };
 let out=base;
 for(const code of Object.keys(short)){
   if(!review.codes.includes(code))continue;
   if(out.length+short[code].length<=limit)out+=short[code];
 }
 return out;
}
