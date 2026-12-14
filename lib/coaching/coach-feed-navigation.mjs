import {coachPresentationFormat} from './coach-profile-navigation.mjs'
import {validCoachFeedCategory} from './coach-feed-categories.mjs'
// Public browsing origin only. The fragment is never an admission, account, or course parameter.
export const COACH_FEED_ORIGIN_HASH='#coach-feed'
const publicKeys=new Set(['coach','warmth','directness','pace','depth','greetingProgram','greetingTopic','coachFormat'])
function unboundProfile(href){
 if(typeof href!=='string')return null
 const match=/^(\/(?:ru|en|es)\/coaching\/sessions\?)([^#\r\n]+)(#[^\r\n]*)?$/.exec(href)
 if(!match)return null
 const params=new Map()
 for(const pair of match[2].split('&')){
   const at=pair.indexOf('=')
   if(at<=0)return null
   let key,value
   try{key=decodeURIComponent(pair.slice(0,at).replace(/\+/g,' '));value=decodeURIComponent(pair.slice(at+1).replace(/\+/g,' '))}catch{return null}
   if(!publicKeys.has(key)||params.has(key))return null
   params.set(key,value)
 }
 if(!params.get('coach')||params.has('coachFormat')&&coachPresentationFormat(params.get('coachFormat'))!==params.get('coachFormat'))return null
 if((params.has('greetingProgram')||params.has('greetingTopic'))&&(params.get('greetingProgram')!=='clarity'||params.get('greetingTopic')!=='introductory'))return null
 return {path:match[1]+match[2],hash:match[3]||''}
}
export function coachFeedProfileHref(href){
 const url=unboundProfile(href)
 return url&&(!url.hash||url.hash===COACH_FEED_ORIGIN_HASH)?url.path+COACH_FEED_ORIGIN_HASH:href
}
export function isCoachFeedOrigin(href){
 return [COACH_FEED_ORIGIN_HASH,'#coach-feed-practice'].includes(portraitHash(unboundProfile(href)?.hash).base)
}
export function coachFeedBackHref(locale,fallback,fromFeed,unbound){
 return fromFeed===true&&unbound===true&&['ru','en','es'].includes(locale)?'/'+locale+'/my-coach#all-coaches':fallback
}

function portraitHash(hash=''){
 const [base,value,...rest]=hash.split(':')
 const category=rest.length===0?validCoachFeedCategory(value):null
 if(value!==undefined&&(!category||!['#coach-feed','#coach-feed-practice','#coach-practice','#coach-category'].includes(base)))return {base:'',category:null}
 return {base,category}
}
export function coachPortraitMode(href){
 const {base}=portraitHash(unboundProfile(href)?.hash)
 return base==='#coach-practice'||base==='#coach-feed-practice'?'practice':'coach'
}
export function coachPortraitCategory(href){
 return portraitHash(unboundProfile(href)?.hash).category??null
}
export function coachPortraitModeHref(href,mode,fromFeed=false,category=coachPortraitCategory(href)){
 const url=unboundProfile(href)
 if(!url||!['coach','practice'].includes(mode))return href
 const selected=validCoachFeedCategory(category)
 const hash=mode==='practice'?(fromFeed?'#coach-feed-practice':'#coach-practice'):(fromFeed?COACH_FEED_ORIGIN_HASH:selected?'#coach-category':'')
 return url.path+hash+(selected?':'+selected:'')
}
