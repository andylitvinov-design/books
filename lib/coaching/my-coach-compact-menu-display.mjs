// Compact portrait picker: credits per session only; no currency or checkout authority.
import {coachCatalogCreditTariff,coachCreditCopy} from './coach-credit-tariff.mjs'

const COPY={
 en:{session:'1 session',freeNote:'Free per session',paidNote:'Introductory credit rate; payment is not enabled yet.'},
 ru:{session:'1 сессия',freeNote:'Бесплатно за сессию',paidNote:'Акционный тариф в кредитах; оплата пока не подключена.'},
 es:{session:'1 sesión',freeNote:'Gratis por sesión',paidNote:'Tarifa promocional en créditos; el pago aún no está habilitado.'}
}

export function compactCoachMenuDisplay(locale,entry){
 const lang=Object.hasOwn(COPY,locale)?locale:'en'
 const t=COPY[lang],c=coachCreditCopy(lang)
 const parts=(entry.summary||'').split(' · ')
 const duration=parts.length>=3?parts.slice(0,2).join(' · '):entry.duration||parts[0]||''
 const tariff=coachCatalogCreditTariff(entry)
 if(tariff.access==='free')return {duration,price:'0 '+c.credits,priceNote:t.freeNote,estimated:false}
 if(tariff.access==='paid')return {duration,price:t.session+' — '+tariff.credits+' '+c.credits,priceNote:t.paidNote,estimated:true}
 return {duration,price:entry.status||c.unknown,priceNote:entry.status||c.unknown,estimated:false}
}
export function compactCoachMenuPriceNote(locale){return (COPY[locale]||COPY.en).paidNote}
