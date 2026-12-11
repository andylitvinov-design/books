// Source-only data adapter for a future coach. No custom provider or admission logic.
export function createFixedCoachModuleAudio({voices,greetings,styles,directions}){
 const locales=['ru','en','es'],active=locales.filter(l=>typeof voices?.[l]==='string'&&voices[l])
 if(!active.length||active.some(l=>typeof greetings?.[l]!=='string'||!greetings[l].trim()||typeof styles?.[l]!=='string'||!styles[l].trim()||!['coaching','therapy'].every(k=>typeof directions?.[l]?.[k]==='string'&&directions[l][k].trim())))throw Error('COACH_MODULE_AUDIO_INCOMPLETE')
 const records=Object.freeze(Object.fromEntries(active.map(l=>[l,Object.freeze({text:greetings[l],style:styles[l],approvedVoice:voices[l],voice:null,coaching:directions[l].coaching,therapy:directions[l].therapy})])))
 return Object.freeze({
  presentation(locale){const p=typeof locale==='string'&&Object.hasOwn(records,locale)?records[locale]:null;return p?Object.freeze({text:p.text,style:p.style,approvedVoice:p.approvedVoice,voice:null}):null},
  vocalDirection(locale,voiceName,mode='coaching'){const p=typeof locale==='string'&&Object.hasOwn(records,locale)?records[locale]:null;return p?.approvedVoice===voiceName&&p?p[mode==='therapy'?'therapy':'coaching']:''}
 })
}
