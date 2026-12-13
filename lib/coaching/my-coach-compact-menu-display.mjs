// Shared owner-approved credit tariff presentation. No checkout authority.
import {coachCatalogCreditTariff,coachCreditLabel,coachCreditDetail,coachCreditCopy} from './coach-credit-tariff.mjs'
const FREE=new Set(['Free','Бесплатно','Gratis'])
export function compactCoachMenuDisplay(locale,entry){
 const lang=['ru','en','es'].includes(locale)?locale:'en'
 const parts=(entry.summary||'').split(' · ')
 const duration=parts.length>=3?parts.slice(0,2).join(' · '):entry.duration||parts[0]||''
 const tariff=coachCatalogCreditTariff(entry)
 const c=coachCreditCopy(lang)
 if(tariff.access==='free')return {duration,price:coachCreditLabel(tariff,lang),priceNote:({ru:'Бесплатно за сессию',en:'Free per session',es:'Gratis por sesión'})[lang],estimated:false}
 if(tariff.access==='paid')return {duration,price:coachCreditLabel(tariff,lang),priceNote:coachCreditDetail(tariff,lang)+' · '+c.reference,estimated:true}
 return {duration,price:c.unknown,priceNote:entry.status||c.unknown,estimated:false}
}
export function compactCoachMenuPriceNote(locale){return coachCreditCopy(locale).reference}
