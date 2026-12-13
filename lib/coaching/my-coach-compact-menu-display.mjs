// Compact portrait menu presentation only. The public EUR amounts for the
// two Pro formats are planned course totals, never a charge or a credit SKU.
const COPY={
 en:{free:'0 credits / €0',freeNote:'Free per session',pending:'Price pending',planned:'Planned per session; credit rate pending',credit:'cr',note:'Pro prices are estimates per session; credit rates pending.'},
 ru:{free:'0 кредитов / €0',freeNote:'Бесплатно за сессию',pending:'Цена уточняется',planned:'План за сессию; тариф кредитов уточняется',credit:'кр.',note:'Плановые цены Pro за сессию; тариф кредитов уточняется.'},
 es:{free:'0 créditos / €0',freeNote:'Gratis por sesión',pending:'Precio por confirmar',planned:'Precio previsto por sesión; créditos por confirmar',credit:'cr.',note:'Precios Pro previstos por sesión; créditos por confirmar.'}
}
const FREE=new Set(['Free','Бесплатно','Gratis'])
export function compactCoachMenuDisplay(locale,entry){
 const lang=Object.hasOwn(COPY,locale)?locale:'en',t=COPY[lang]
 // The existing menu's summary is count · duration · total price.
 const parts=(entry.summary||'').split(' · ')
 const duration=parts.length>=3?parts.slice(0,2).join(' · '):entry.duration||parts[0]||''
 const amount=entry.program?.amount,count=entry.count
 if(entry.id==='new-year-dream-session'&&FREE.has(entry.priceLabel)){
  return {duration,price:({en:'0 credits',ru:'0 кредитов',es:'0 créditos'})[lang],priceNote:t.freeNote,estimated:false}
 }
 if(FREE.has(entry.priceLabel)||(amount===0&&entry.priceLabel)){
  return {duration,price:t.free,priceNote:t.freeNote,estimated:false}
 }
 // The approved catalog explicitly defines these two amounts as EUR course
 // totals. No inference from arbitrary display strings, no guessed FX/credits.
 if(['dreams-coaching','advanced-anti-stress'].includes(entry.id)&&Number.isFinite(amount)&&amount>0&&Number.isInteger(count)&&count>0){
  const perSession=new Intl.NumberFormat(lang==='en'?'en-IE':lang,{style:'currency',currency:'EUR',minimumFractionDigits:2,maximumFractionDigits:2}).format(amount/count)
  return {duration,price:'— '+t.credit+' / ≈'+perSession,priceNote:t.planned,estimated:true}
 }
 return {duration,price:t.pending,priceNote:entry.status||t.pending,estimated:false}
}
export function compactCoachMenuPriceNote(locale){return (COPY[locale]||COPY.en).note}
