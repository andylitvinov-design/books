import {coachCoursePriceDisplay} from './coach-course-price-display.mjs'

export function compactCoachMenuDisplay(locale,entry){
 const parts=(entry.summary||'').split(' · ')
 const duration=parts.length>=3?parts.slice(0,2).join(' · '):entry.duration||parts[0]||''
 const price=coachCoursePriceDisplay(entry,locale)
 return {duration,price:price.label||entry.status||price.note,priceNote:price.note,estimated:price.access==='paid'}
}
