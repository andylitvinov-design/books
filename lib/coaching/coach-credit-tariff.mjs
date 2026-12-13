// Owner-approved introductory My Coach tariff, 2026-12-13.
// Pricing policy, not a payment currency, wallet conversion, credit grant or runtime admission.
// Dollar amounts are the owner's reference denomination; CAD/USD settlement remains
// unconfigured until the existing wallet adapter and authoritative SKU are verified.
export const COACH_CREDIT_TARIFF=Object.freeze({
 revision:"hh-coach-credit-intro-20261213-v1",
 creditsPerDollar:10,paidSessionCredits:10,
 recommendedMonthlyCredits:100,recommendedMonthlyDollars:10,
 regularCredits:Object.freeze({"advanced-anti-stress":25,"dreams-coaching":70}),
 settlementCurrency:null,autoRenew:false
});
const FREE_LABELS=new Set(["Free","Бесплатно","Gratis"]);
export function coachCreditTariff(id,access){
 const p=COACH_CREDIT_TARIFF;
 if(access==="free")return {access,credits:0,regularCredits:null,referenceDollars:0,discountPercent:null,revision:p.revision};
 if(access!=="paid")return {access:"unknown",credits:null,regularCredits:null,referenceDollars:null,discountPercent:null,revision:p.revision};
 const regular=Object.hasOwn(p.regularCredits,id)?p.regularCredits[id]:null;
 return {access,credits:p.paidSessionCredits,regularCredits:regular,referenceDollars:p.paidSessionCredits/p.creditsPerDollar,discountPercent:regular?Math.round((1-p.paidSessionCredits/regular)*100):null,revision:p.revision};
}
// Use only source-owned product catalogue metadata; no inferred paid status
// from unknown/held routes or guessed currency conversions.
export function coachCatalogCreditTariff(entry){
 const product=entry?.program||entry;
 const id=product?.id||entry?.id;
 const amount=product?.amount;
 const access=entry?.access==="free"||entry?.access==="paid"?entry.access:
  Number.isFinite(amount)&&amount>=0?(amount===0?"free":"paid"):
  FREE_LABELS.has(entry?.priceLabel)||FREE_LABELS.has(product?.price)?"free":"unknown";
 return coachCreditTariff(id,access);
}
const copy={
 ru:{credits:"кредитов",promo:"Акция",regular:"Обычно",session:"за сессию",unknown:"Тариф уточняется",monthly:"Рекомендуемое пополнение: 100 кредитов за $10 в месяц",reference:"Долларовый эквивалент ориентировочный; оплата пока не подключена.",noRenew:"Без автоматического списания."},
 en:{credits:"credits",promo:"Introductory price",regular:"Standard tariff",session:"per session",unknown:"Tariff pending",monthly:"Suggested top-up: 100 credits for $10 per month",reference:"Dollar equivalent is indicative; payment is not enabled yet.",noRenew:"No automatic renewal."},
 es:{credits:"créditos",promo:"Precio promocional",regular:"Tarifa habitual",session:"por sesión",unknown:"Tarifa por confirmar",monthly:"Recarga sugerida: 100 créditos por $10 al mes",reference:"El equivalente en dólares es orientativo; el pago aún no está habilitado.",noRenew:"Sin renovación automática."}
};
export function coachCreditCopy(locale="en"){return copy[locale]||copy.en}
export function coachCreditLabel(tariff,locale="en"){
 const c=coachCreditCopy(locale);
 if(tariff?.credits===0)return "0 "+c.credits;
 if(tariff?.credits==null)return c.unknown;
 return tariff.credits+" "+c.credits+" / $"+tariff.referenceDollars;
}
export function coachCreditDetail(tariff,locale="en"){
 const c=coachCreditCopy(locale);
 if(tariff?.access!=="paid")return coachCreditLabel(tariff,locale);
 return c.promo+": "+coachCreditLabel(tariff,locale)+" "+c.session+(tariff.regularCredits?" · "+c.regular+": "+tariff.regularCredits+" "+c.credits+" (−"+tariff.discountPercent+"%)":"");
}
export function coachCreditMonthlyOffer(locale="en"){
 const c=coachCreditCopy(locale),p=COACH_CREDIT_TARIFF;
 return {credits:p.recommendedMonthlyCredits,referenceDollars:p.recommendedMonthlyDollars,discountedSessions:p.recommendedMonthlyCredits/p.paidSessionCredits,autoRenew:false,settlementCurrency:p.settlementCurrency,label:c.monthly,notice:c.reference+" "+c.noRenew};
}

// Course totals for the existing catalogue/landing presentation only. All
// regular and introductory tariffs remain per session; no course SKU created.
export function coachCreditCourseLabel(tariff,count,locale="en"){
 if(tariff?.access!=="paid"||!Number.isSafeInteger(count)||count<1)return coachCreditLabel(tariff,locale);
 const credits=tariff.credits*count,c=coachCreditCopy(locale);
 return credits+" "+c.credits+" / $"+(credits/COACH_CREDIT_TARIFF.creditsPerDollar);
}
export function applyCoachCreditCatalogPricing(product,locale="en"){
 const tariff=coachCatalogCreditTariff(product);
 if(tariff.access!=="paid")return product;
 // Preserve legacy numeric preview metadata for compatibility; replace only
 // the user-facing price. No consumer may treat either as a payment quote.
 return {...product,price:coachCreditCourseLabel(tariff,product.count,locale),
  ...(Array.isArray(product.variants)?{variants:product.variants.map(v=>({...v,price:coachCreditCourseLabel(tariff,v.count,locale)}))}:{})};
}
