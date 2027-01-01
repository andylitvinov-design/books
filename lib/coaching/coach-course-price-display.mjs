const copy={
 en:{free:'Free',course:'for the full course',module:'per module',pending:'Price to be confirmed',closed:'Paid enrollment is not open yet.'},
 ru:{free:'Бесплатно',course:'за весь курс',module:'за модуль',pending:'Цена уточняется',closed:'Платная запись пока не открыта.'},
 es:{free:'Gratis',course:'por el curso completo',module:'por módulo',pending:'Precio por confirmar',closed:'La inscripción de pago aún no está abierta.'},
}
const freeLabels=new Set(Object.values(copy).map(words=>words.free))

// Read the authored display price. Access and checkout are decided by their own registries.
export function coachCoursePriceDisplay(entry,locale='en'){
 const t=copy[locale]||copy.en
 const product=entry.program||entry
 const price=product.price||entry.price||entry.priceLabel
 const positiveAmount=Number.isFinite(product.amount)&&product.amount>0
 if(entry.access!=='paid'&&!positiveAmount&&(product.amount===0||freeLabels.has(price)))return {access:'free',label:t.free,detail:t.free,note:t.free}
 if(!price||freeLabels.has(price))return {access:'unknown',label:null,detail:null,note:t.pending}
 const unit=product.traditions?.length?t.module:t.course
 return {access:'paid',label:price,detail:price+' '+unit,note:unit+'. '+t.closed}
}

export function coachCourseEnrollmentNote(locale='en'){
 return (copy[locale]||copy.en).closed
}
