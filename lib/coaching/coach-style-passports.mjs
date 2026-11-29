// Eight localized editorial style passports for fictional Holistic House AI coaches.
import {getCoachCharacterSignature} from './coach-character-signature.mjs'
import {getCoachSignatureSpeech} from './coach-signature-speech.mjs'
import {COACH_CATALOG_STYLES} from './coach-catalog-styles.mjs'

export const COACH_STYLE_PASSPORTS_VERSION='hh-coach-style-passports-20261122';

export const COACH_STYLE_PASSPORTS=Object.freeze(Object.fromEntries(Object.entries(COACH_CATALOG_STYLES).map(([id,p])=>[id,Object.freeze({...p,signatureSpeech:getCoachSignatureSpeech(id),characterSignature:getCoachCharacterSignature(id)})])));

export function getCoachStylePassport(personaId){
  return typeof personaId==='string'&&Object.hasOwn(COACH_STYLE_PASSPORTS,personaId)
    ? COACH_STYLE_PASSPORTS[personaId] : null;
}
