import {expressRelaxArt} from './express-relax-arts.mjs'
// Three short authored sensory invitations; never read all at once or demand a spoken reply during practice.
export function expressRelaxScript(coachId,locale,{nonpersonal=true}={}){
 const art=expressRelaxArt(coachId),i=['en','ru','es'].indexOf(locale)
 return art&&i>=0?art.script[i].slice():null
}
