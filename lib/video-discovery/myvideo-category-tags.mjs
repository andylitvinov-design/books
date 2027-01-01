/**
 * Broad Academy/MyTube editorial navigation tags. These describe subject
 * matter only, never approval, clinical efficacy, visual evidence or audio.
 * Unmatched material remains discoverable under All / Other, not falsely
 * assigned to one of the four user-facing subjects.
 */
export const MY_VIDEO_CATEGORIES=Object.freeze([
  {id:"energy",label:{ru:"Энергия",en:"Energy",es:"Energía"}},
  {id:"money",label:{ru:"Деньги",en:"Money",es:"Dinero"}},
  {id:"egypt",label:{ru:"Египет",en:"Egypt",es:"Egipto"}},
  {id:"greek",label:{ru:"Греция",en:"Greek",es:"Grecia"}},
]);
export function getMyVideoCategoryTags(video={}){
  const tags=new Set(Array.isArray(video.topicTags)?video.topicTags:[]);
  const explicit=new Set(Array.isArray(video.categoryTags)?video.categoryTags:[]);
  const traditions=new Set(Array.isArray(video.traditions)?video.traditions:[]);
  const group=String(video.sourceGroup||"");
  const title=[video.title,video.description,video.seriesTitle].filter(Boolean).join(" ");
  const result=new Set(MY_VIDEO_CATEGORIES.map(c=>c.id).filter(id=>explicit.has(id)));
  // Exact owner request: preserve BOTH categories and do not broaden it
  // to a third category simply because it is a meditation.
  if(video.youtubeId==="QBq_kFdm09c")return ["money","egypt"];
  if(["energy","energy_health","health","body","recovery","stress","stress-relief","anxiety"].some(t=>tags.has(t))||
     video.lifeAreas?.includes("energy_health")||
     /^(?:videos\/(?:planetary-power|strength-protection|energy-pump-ups|sun-meditations)|reiki\/|tantra-reiki|reiki-yggdrasil|kundalini-reiki|psimaster-original-meditations)/iu.test(group)||
     /энерг|рейки|чакр|жизненн(?:ая|ой) сил|медитаци[яию].*солнц|\b(?:energy|reiki|chakra|vitality|stress|relaxation)\b|energ[ií]a|estr[eé]s/iu.test(title))result.add("energy");
  if(["money","money-mindset","business","work","goals-money"].some(t=>tags.has(t))||
     video.lifeAreas?.includes("business")||
     /деньг|денег|денеж|богатств|финанс|бизнес|карьер|золотой телец|\b(?:money|wealth|business|financial|career)\b|dinero|riqueza|negocio/iu.test(title))result.add("money");
  if(traditions.has("egyptian")||tags.has("egypt")||tags.has("egyptian")||
     /^videos\/egypt/iu.test(group)||/егип|осирис|амун|амон|хатчепсут|\b(?:egypt(?:ian)?|osiris|amun|amon|hatshepsut)\b|egipto/iu.test(title))result.add("egypt");
  if(traditions.has("greek")||tags.has("greek")||
     /^videos\/greek/iu.test(group)||/греческ|дионис|деметр|\b(?:greek|dionysus|demeter)\b|grieg[oa]/iu.test(title))result.add("greek");
  return result.size?MY_VIDEO_CATEGORIES.map(c=>c.id).filter(id=>result.has(id)):["other"];
}
export function matchesMyVideoCategory(video={},id="all"){
  return id==="all"||getMyVideoCategoryTags(video).includes(id);
}
