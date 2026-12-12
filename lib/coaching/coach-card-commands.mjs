// Recognition candidates only. Never authorizes an action or triggers voice I/O.
const words={
 ru:{'первую':1,'первая':1,'вторую':2,'вторая':2,'третью':3,'третья':3,'четвёртую':4,'четвертую':4,'пятую':5,'шестую':6,'седьмую':7,'восьмую':8},
 en:{first:1,second:2,third:3,fourth:4,fifth:5,sixth:6,seventh:7,eighth:8},
 es:{primera:1,segunda:2,tercera:3,cuarta:4,quinta:5,sexta:6,séptima:7,septima:7,octava:8}
}
const copy={
 ru:{accept:['давай карты','давай попробуем карты','согласен на карты','согласна на карты','да, карты'],decline:['не сейчас','не хочу карты','нет, без карт'],reveal:['открой','открой карты'],drawForMe:['выбери за меня','вытяни за меня'],cancel:['закрой карты','останови расклад','хватит','остановись','не хочу'],clarifyCard:['дополнительную карту','открой дополнительную карту'],complete:['заверши расклад'],select:/^(?:выбираю |выбери )?(.+)$/u,focus:/^(?:покажи|увеличь) (.+)$/u,split:/\s*(?:,| и )\s*/u},
 en:{accept:['yes, cards','let’s try cards',"let's try cards",'i agree to the cards'],decline:['not now','no cards','no, no cards'],reveal:['reveal','reveal the cards','open the cards'],drawForMe:['choose for me','draw for me'],cancel:['close cards','stop the reading','stop','enough'],clarifyCard:['another card','draw a clarifier'],complete:['finish the reading'],select:/^(?:i choose |choose )?(.+)$/u,focus:/^(?:show|enlarge) (.+)$/u,split:/\s*(?:,| and )\s*/u},
 es:{accept:['sí, las cartas','probemos las cartas','acepto las cartas'],decline:['ahora no','no quiero cartas','no, sin cartas'],reveal:['revela','revela las cartas','abre las cartas'],drawForMe:['elige por mí','saca por mí'],cancel:['cierra las cartas','detén la tirada','para','basta'],clarifyCard:['otra carta','saca una carta adicional'],complete:['termina la tirada'],select:/^(?:elijo |elige )?(.+)$/u,focus:/^(?:muestra|amplía) (.+)$/u,split:/\s*(?:,| y )\s*/u}
}
export function parseCardCommand(text,{locale,final=false,speaker,verifiedHuman=false,status,slotCount=0,cardCount=0}={}){
 if(!final||speaker!=='user'||!verifiedHuman||typeof text!=='string'||text.length>180||!Object.hasOwn(copy,locale)||!['offered','selecting','revealed'].includes(status))return null
 const s=text.normalize('NFKC').trim().toLowerCase().replace(/[.!¡]+$/u,'').trim(),c=copy[locale]
 if(!s||/[?"«»“”¿]/u.test(s))return null
 const permitted=status==='offered'?['accept','decline','cancel']:status==='selecting'?['reveal','drawForMe','cancel']:['clarifyCard','complete','cancel']
 for(const type of permitted)if(c[type].includes(s))return {type}
 const number=x=>/^\d{1,3}$/.test(x)?Number(x):Object.hasOwn(words[locale],x)?words[locale][x]:null
 if(status==='revealed'){const m=s.match(c.focus),n=m?number(m[1]):null;return Number.isInteger(n)&&n>=1&&n<=cardCount?{type:'focus',index:n-1}:null}
 if(status!=='selecting')return null
 const m=s.match(c.select);if(!m)return null
 const chosen=m[1].split(c.split).map(t=>number(t.trim()))
 return chosen.length>=1&&chosen.length<=5&&chosen.every(n=>Number.isInteger(n)&&n>=1&&n<=slotCount)&&new Set(chosen).size===chosen.length?{type:'selectSlots',numbers:chosen}:null
}
