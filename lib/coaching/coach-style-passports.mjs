// The full dialogue passport retains the canonical public copy plus character/speech banks.
import {getCoachCharacterSignature} from './coach-character-signature.mjs'
import {getCoachSignatureSpeech} from './coach-signature-speech.mjs'
import {PUBLIC_COACH_STYLE_PASSPORTS as passports} from './coach-style-passports-public.mjs'
export {COACH_STYLE_PASSPORTS_VERSION} from './coach-style-passports-public.mjs'

export const COACH_STYLE_PASSPORTS=Object.freeze(Object.fromEntries(Object.entries(passports).map(([id,p])=>[id,Object.freeze({...p,signatureSpeech:getCoachSignatureSpeech(id),characterSignature:getCoachCharacterSignature(id)})])));

export function getCoachStylePassport(personaId){
  return typeof personaId==='string'&&Object.hasOwn(COACH_STYLE_PASSPORTS,personaId)
    ? COACH_STYLE_PASSPORTS[personaId] : null;
}
