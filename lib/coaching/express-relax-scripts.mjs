import {CAESAR_MINI_SCRIPT} from './caesar-mini-relax.mjs'
import {expressRelaxArt} from './express-relax-arts.mjs'
// Three short authored sensory invitations; never read all at once or demand a spoken reply during practice.
export function expressRelaxScript(coachId,locale,{nonpersonal=true}={}){
 if(coachId==='caesar'&&nonpersonal)return CAESAR_MINI_SCRIPT[locale]?.slice()??null
 const art=expressRelaxArt(coachId),i=['en','ru','es'].indexOf(locale)
 return art&&i>=0?art.script[i].slice():null
}
