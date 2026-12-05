// Candidate-only scoring; never imported by the production runner.
export function scoreGseCandidate(pack,editionId,answers){
 if(pack?.kind!=='hh-source-candidate'||pack.candidateOnly!==true||pack.registered!==false||pack.key!=='gse')throw Error('GSE_CANDIDATE_REQUIRED')
 const edition=pack.editions.find(e=>e.editionId===editionId)
 if(!edition||!answers||typeof answers!=='object'||Array.isArray(answers))throw Error('INVALID_GSE_INPUT')
 const ids=pack.score.itemIds
 if(ids.length!==10||new Set(ids).size!==10||edition.items.length!==10||edition.items.some((q,i)=>q.id!==ids[i])||Object.keys(answers).length!==10||Object.keys(answers).some(k=>!ids.includes(k)))throw Error('GSE_EXACT_ANSWERS_REQUIRED')
 let total=0
 for(const id of ids){const n=answers[id];if(!Number.isInteger(n)||n<1||n>4)throw Error('INVALID_GSE_RESPONSE');total+=n}
 return {candidateOnly:true,editionId,instrumentLocale:edition.locale,sourceGitBlob:pack.source.sourceGitBlob,scale:'general-self-efficacy',value:total,min:10,max:40}
}
export function compareGseCandidate(after,before){
 if(!after?.candidateOnly||!before?.candidateOnly||after.editionId!==before.editionId||after.instrumentLocale!==before.instrumentLocale||after.sourceGitBlob!==before.sourceGitBlob||![after.value,before.value].every(v=>Number.isInteger(v)&&v>=10&&v<=40))throw Error('GSE_INCOMPATIBLE_EDITIONS')
 return after.value-before.value
}
