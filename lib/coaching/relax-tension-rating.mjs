// A rating is a person's explicit self-report, never inferred from voice tone.
const words={
 en:['zero','one','two','three','four','five','six','seven','eight','nine','ten'],
 ru:['ноль','один','два','три','четыре','пять','шесть','семь','восемь','девять','десять'],
 es:['cero','uno','dos','tres','cuatro','cinco','seis','siete','ocho','nueve','diez']
}
export const validTensionRating=value=>Number.isInteger(value)&&value>=0&&value<=10
const normalize=value=>typeof value==='string'?value.normalize('NFKC').toLowerCase().replace(/[.!?…]+$/u,'').trim().replace(/\s+/gu,' '):''
export function parseTensionRating(value,locale='en'){
 if(validTensionRating(value))return value
 if(typeof value!=='string'||value.length>80||!Object.hasOwn(words,locale))return null
 let v=normalize(value)
 const prefix={en:/^(?:about |around |approximately |i would say |i'd say )/u,ru:/^(?:примерно |около |где-то |на |я бы сказал[а]? )/u,es:/^(?:aproximadamente |unos |diría que )/u}[locale]
 const suffix={en:/ (?:out of (?:10|ten)|points?)$/u,ru:/ (?:из (?:10|десяти)|балл(?:а|ов)?)$/u,es:/ (?:de (?:10|diez)|puntos?)$/u}[locale]
 v=v.replace(prefix,'').replace(suffix,'').replace(/\s*\/\s*10$/u,'')
 if(/^(?:10|[0-9])$/u.test(v))return Number(v)
 if(locale==='ru'&&v==='нуль')return 0
 if(locale==='ru'&&v==='единица')return 1
 const i=words[locale].indexOf(v);return i<0?null:i
}
// Qualitative descriptions are not measurements. Offer an editable starting
// point only; a deliberate numeric confirmation is required before saving.
export function suggestTensionRating(value,locale='en'){
 const v=normalize(value)
 const map={en:{'no tension':0,'mild':2,'mild tension':2,'moderate':5,'moderate tension':5,'strong':8,'strong tension':8,'very strong tension':9},ru:{'нет напряжения':0,'слабое':2,'слабое напряжение':2,'небольшое напряжение':2,'среднее':5,'среднее напряжение':5,'умеренное напряжение':5,'сильное':8,'сильное напряжение':8,'очень сильное напряжение':9},es:{'sin tensión':0,'leve':2,'tensión leve':2,'moderada':5,'tensión moderada':5,'fuerte':8,'tensión fuerte':8,'tensión muy fuerte':9}}
 return Object.hasOwn(map,locale)&&Object.hasOwn(map[locale],v)?map[locale][v]:null
}
export function tensionChange(before,after){return validTensionRating(before)&&validTensionRating(after)?after-before:null}
