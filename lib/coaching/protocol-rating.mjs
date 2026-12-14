// Accept exact client utterances bound to an active rating field.
// Never infer a number from a feeling, range, multiple scores or uncertainty.
const words=[
 ['zero','ноль','нуль','cero'],['one','один','одна','uno','una'],['two','два','две','dos'],
 ['three','три','tres'],['four','четыре','cuatro'],['five','пять','cinco'],
 ['six','шесть','seis'],['seven','семь','siete'],['eight','восемь','ocho'],
 ['nine','девять','nueve'],['ten','десять','diez']
]
export function parseProtocolRating(text,{min=0,max=10}={}){
 if(typeof text!=='string'||text.length>120||!Number.isInteger(min)||!Number.isInteger(max)||min<0||max>100||min>max)return null
 const value=text.normalize('NFKC').trim().toLowerCase().replace(/[.!]+$/u,'').trim()
 const m=/^([\p{L}]+|0|[1-9]\d{0,2})(?:\s+(?:балл(?:а|ов)?|points?|puntos?))?(?:\s*(?:\/|\s+(?:из|out of|de)\s+)\s*(0|[1-9]\d{0,2}))?$/u.exec(value)
 if(!m||m[2]!==undefined&&Number(m[2])!==max)return null
 const score=/^\d+$/u.test(m[1])?Number(m[1]):words.findIndex(group=>group.includes(m[1]))
 return score>=min&&score<=max?score:null
}
