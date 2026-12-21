// Owner draft metadata only: not a payable SKU, entitlement or voice-provider approval.
export const FREE_STUDIO_COURSE_PRICING=Object.freeze({mode:'free'})
export const STUDIO_COURSE_MAX_PRICE_MINOR=1_000_000
const record=x=>x&&typeof x==='object'&&!Array.isArray(x)&&[Object.prototype,null].includes(Object.getPrototypeOf(x))
export function normalizeStudioCoursePricing(input){
 if(!record(input))throw Error('COURSE_PRICING')
 const keys=Object.keys(input)
 if(input.mode==='free'&&keys.length===1&&Object.hasOwn(input,'mode'))return {mode:'free'}
 if(input.mode!=='paid'||keys.length!==3||!['mode','currency','amountMinor'].every(k=>Object.hasOwn(input,k))||
  input.currency!=='EUR'||!Number.isSafeInteger(input.amountMinor)||input.amountMinor<1||input.amountMinor>STUDIO_COURSE_MAX_PRICE_MINOR)
  throw Error('COURSE_PRICING')
 return {mode:'paid',currency:'EUR',amountMinor:input.amountMinor}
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
