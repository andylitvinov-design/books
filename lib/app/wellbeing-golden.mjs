// My Wellbeing, separate practice version; no modifications of existing test registry or journals.
// Source: Pfizer PHQ/GAD original forms, free reproduction; Russian PHQ-9 official form.
// GAD-7 uses existing HH Russian definition, separately unvalidated. WHO-5 score is imported, not reproduced.
export const PHQ_RU=[
'Вам не хотелось ничего делать',
'У Вас было плохое настроение, Вы были подавлены или испытывали чувство безысходности',
'Вам было трудно заснуть, у Вас был прерывистый сон, или Вы слишком много спали',
'Вы были утомлены, или у Вас было мало сил',
'У Вас был плохой аппетит, или Вы переедали',
'Вы плохо о себе думали: считали себя неудачником (неудачницей), или были в себе разочарованы, или считали, что подвели свою семью',
'Вам было трудно сосредоточиться (например, на чтении газеты или на просмотре телепередач)',
'Вы двигались или говорили настолько медленно, что окружающие это замечали? Или, наоборот, Вы были настолько суетливы или взбудоражены, что двигались гораздо больше обычного',
'Вас посещали мысли о том, что Вам лучше было бы умереть, или о том, чтобы причинить себе какой-нибудь вред'
]
export const PHQ_ANCHORS_RU=['Ни разу','Несколько дней','Более недели','Почти каждый день']
export function sumComplete(answers,length,max=3){
 if(!Array.isArray(answers)||answers.length!==length)return null
 for(let i=0;i<length;i++)if(!Number.isInteger(answers[i])||answers[i]<0||answers[i]>max)return null
 return answers.reduce((a,b)=>a+b,0)
}
export function level(key,value){
 if(value===null)return null
 if(key==='who')return value<52?1:0
 if(key==='phq')return value<5?0:value<10?1:value<15?2:value<20?3:4
 if(key==='gad')return value<5?0:value<10?1:value<15?2:3
 return null
}
export function importedWho(raw){
 if(typeof raw!=='string'||!/^(0|[1-9][0-9]?)$/.test(raw))return null
 const n=Number(raw);return n<=25?n*4:null
}
export function safety(answers){return Number.isInteger(answers?.[8])&&answers[8]>=1}
export const ranges={phq:[0,5,10,15,20,28],gad:[0,5,10,15,22],who:[0,52,101]}
