// Accept exact client utterances bound to an active rating field.
// Never infer a number from a feeling, range, multiple scores or uncertainty.
const words=[
 ['zero','ноль','нуль','cero'],['one','один','одна','uno','una'],['two','два','две','dos'],
 ['three','три','tres'],['four','четыре','cuatro'],['five','пять','cinco'],
 ['six','шесть','seis'],['seven','семь','siete'],['eight','восемь','ocho'],
 ['nine','девять','nueve'],['ten','десять','diez']
]
// Speech recognizers frequently spell the repeated scale maximum, including
// Russian genitive forms after «из». Match it exactly, never infer the scale.
const russianScaleWords=['нуля','одного','двух','трёх','четырёх','пяти','шести','семи','восьми','девяти','десяти']
const explicitNumber=value=>/^\d+$/u.test(value)?Number(value):words.findIndex(group=>group.includes(value))
const explicitScale=value=>{
 const number=explicitNumber(value)
 if(number>=0)return number
 return russianScaleWords.indexOf(value.replace(/е(?=х$)/u,'ё'))
}
export function parseProtocolRating(text,{min=0,max=10}={}){
 if(typeof text!=='string'||text.length>120||!Number.isInteger(min)||!Number.isInteger(max)||min<0||max>100||min>max)return null
 const value=text.normalize('NFKC').trim().toLowerCase().replace(/[.!]+$/u,'').trim()
 // Accept a grammatical prefix only on a complete explicit answer.
 const m=/^(?:(?:(?:ну,?\s+)?на|at|a|un|una)\s+)?([\p{L}]+|0|[1-9]\d{0,2})(?:\s+(?:балл(?:а|ов)?|points?|puntos?))?(?:\s*(?:\/|\s+(?:из|out of|de)\s+)\s*([\p{L}]+|0|[1-9]\d{0,2}))?$/u.exec(value)
 if(!m||m[2]!==undefined&&explicitScale(m[2])!==max)return null
 const score=explicitNumber(m[1])
 return score>=min&&score<=max?score:null
}

