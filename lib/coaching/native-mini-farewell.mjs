// A complete admitted coach turn may establish an early spoken end.
// Questions, quoted examples and wishes inside a practice do not end it.
const endings={
 ru:/^(?:до свидания|до встречи|всего доброго|всего хорошего|хорошего (?:вам )?(?:дня|вечера)|приятного (?:вам )?(?:дня|вечера)|берегите себя)[!.…]*$/u,
 en:/^(?:goodbye|good bye|see you (?:next time|soon)|take care|have (?:a )?(?:good|great|lovely|wonderful|peaceful) (?:day|evening))[!.…]*$/u
}
const closure={
 ru:/(?:^|[\s.!])(?:спасибо|благодарю)(?:[\s,!.]|$)|(?:сессия|практика|встреча)\s+(?:завершена|закончена|подошла к концу)|(?:на этом|мы с вами)\s+(?:завершаем|закончили|заканчиваем)/u,
 en:/\b(?:thank(?:s| you)|our (?:session|practice) (?:is|has) (?:complete|finished|ended)|we(?:'re| are) (?:done|finished)|that concludes)\b/u
}
export function nativeMiniFarewell(rows,locale){
 if(!Object.hasOwn(endings,locale)||!Array.isArray(rows))return false
 const last=rows.at(-1)
 if(last?.role!=='coach'||last.rejected===true||typeof last.text!=='string')return false
 const text=last.text.normalize('NFKC').toLowerCase().replace(/\s+/gu,' ').trim()
 if(!text||/[?«»“”"]/u.test(text))return false
 const sentences=text.split(/(?<=[.!…])\s+/u)
 if(!endings[locale].test(sentences.at(-1)))return false
 return sentences.length===1||closure[locale].test(sentences.slice(0,-1).join(' '))
}
