// Owner draft metadata only: not a payable SKU, entitlement or voice-provider approval.
export const FREE_STUDIO_COURSE_PRICING=Object.freeze({mode:'free'})
export const STUDIO_COURSE_MAX_PRICE_MINOR=1_000_000
export const STUDIO_COURSE_DRAFT_CURRENCIES=Object.freeze(['EUR','USD','CAD'])
export const PERSONAL_BOUNDARIES_DRAFT_OFFER=Object.freeze({mode:'paid',currency:'USD',amountMinor:2000,freeLessons:3})
const record=x=>x&&typeof x==='object'&&!Array.isArray(x)&&[Object.prototype,null].includes(Object.getPrototypeOf(x))
export function normalizeStudioCoursePricing(input,lessonCount=null){
 if(!record(input))throw Error('COURSE_PRICING')
 const keys=Object.keys(input)
 if(input.mode==='free'&&keys.length===1&&Object.hasOwn(input,'mode'))return {mode:'free'}
 const fields=['mode','currency','amountMinor']
 const trial=Object.hasOwn(input,'freeLessons')
 const count=input.freeLessons??0
 if(input.mode!=='paid'||keys.length!==fields.length+Number(trial)||!fields.every(k=>Object.hasOwn(input,k))||
  !STUDIO_COURSE_DRAFT_CURRENCIES.includes(input.currency)||
  !Number.isSafeInteger(input.amountMinor)||input.amountMinor<1||input.amountMinor>STUDIO_COURSE_MAX_PRICE_MINOR||
  (trial&&(!Number.isSafeInteger(input.freeLessons)||count<0||count>23||
    (count>0&&(!Number.isSafeInteger(lessonCount)||count>=lessonCount)))))
  throw Error('COURSE_PRICING')
 return {mode:'paid',currency:input.currency,amountMinor:input.amountMinor,...(trial?{freeLessons:count}:{})}
}
// Authoring preview only; this never grants access to a session.
export function studioCourseOfferPreview(pricing,lessonCount){
 if(!Number.isSafeInteger(lessonCount)||lessonCount<1||lessonCount>24)throw Error('COURSE_PRICING')
 const p=normalizeStudioCoursePricing(pricing,lessonCount)
 const free=p.mode==='free'?lessonCount:p.freeLessons??0
 return {free,locked:lessonCount-free,lessons:Array.from({length:lessonCount},(_,i)=>({number:i+1,access:i<free?'free':'paid'}))}
}
export function studioCoursePriceMinor(value){
 if(typeof value!=='string'||value.length>12||!/^(?:0|[1-9]\d{0,4})(?:[.,]\d{1,2})?$/.test(value.trim()))return null
 const [whole,fraction='']=value.trim().split(/[,.]/)
 const minor=Number(whole)*100+Number(fraction.padEnd(2,'0'))
 return minor>=1&&minor<=STUDIO_COURSE_MAX_PRICE_MINOR?minor:null
}
export function studioCoursePriceInput(pricing){
 return pricing?.mode==='paid'?(pricing.amountMinor/100).toFixed(2):''
}
