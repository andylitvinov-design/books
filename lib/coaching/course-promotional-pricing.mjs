// Owner-approved introductory course price display, 2026-12-04.
// The regular price is the intended standard course price, not a claim of past sales.
// Presentation only: never use these values as checkout or entitlement authority.
const offers=Object.freeze({'express-relax':0,clarity:0,'anti-stress':599})
const words={en:{free:'Free',regular:'Standard price',now:'Now'},ru:{free:'Бесплатно',regular:'Обычная цена',now:'Сейчас'},es:{free:'Gratis',regular:'Precio habitual',now:'Ahora'}}
export function coachPromotionalPricing(id,locale='en'){
 if(!Object.hasOwn(offers,id))return null
 const lang=Object.hasOwn(words,locale)?locale:'en',t=words[lang]
 const money=value=>new Intl.NumberFormat(lang==='en'?'en-IE':lang==='es'?'es-ES':'ru-RU',{style:'currency',currency:'EUR',minimumFractionDigits:value%100===0?0:2,maximumFractionDigits:2}).format(value/100)
 const regularPrice=money(9900),currentPrice=offers[id]===0?t.free:money(offers[id])
 return {currency:'EUR',regularCents:9900,currentCents:offers[id],regularPrice,currentPrice,regularLabel:t.regular,nowLabel:t.now,summary:t.regular+' '+regularPrice+' · '+t.now+' '+currentPrice}
}
