import {coachPromotionalPricing} from '@/lib/coaching/course-promotional-pricing.mjs'

export default function CoachPromotionalPrice({id,locale='en',className}){
 const offer=coachPromotionalPricing(id,locale)
 if(!offer)return null
 return <span className={className} data-coach-promotional-price={id} aria-label={offer.summary} style={{display:'inline-flex',flexWrap:'wrap',alignItems:'baseline',justifyContent:'inherit',gap:'3px 7px',lineHeight:1.25}}><del title={offer.regularLabel} style={{fontWeight:500,fontSize:'.85em'}}>{offer.regularPrice}</del><strong>{offer.nowLabel} {offer.currentPrice}</strong></span>
}
