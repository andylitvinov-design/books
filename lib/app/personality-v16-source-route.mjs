// Strict RU course return route. No authority comes from a URL.
export function v16SourceQuery(lesson){
 if(!Number.isInteger(lesson)||lesson<1||lesson>16)throw Error('V16_LESSON_INVALID')
 return new URLSearchParams({from:'self-discovery',discoveryVersion:'16',discoveryLocale:'ru',discoveryLesson:String(lesson)}).toString()
}
export function v16SourceNavigation(query,accountLocale){
 if(accountLocale!=='ru'||!query||query.getAll('from').length!==1||query.get('from')!=='self-discovery'||query.getAll('discoveryVersion').length!==1||query.get('discoveryVersion')!=='16'||query.getAll('discoveryLocale').length!==1||query.get('discoveryLocale')!=='ru'||query.getAll('discoveryLesson').length!==1||!/^(?:[1-9]|1[0-6])$/.test(query.get('discoveryLesson'))||['discoveryAudio','discoverySession','discoveryExercise','course','plan'].some(k=>query.has(k)))return null
 const lesson=Number(query.get('discoveryLesson'))
 // Keep the existing generic canonical Runner until the shared inline V16
 // presentation is reconciled after #6441. No fake V13 lesson or score.
 return {source:v16SourceQuery(lesson),href:'/ru/app/daybook/self-discovery?version=16&lesson='+lesson+'&phase=practice',locale:'ru',discoveryVersion:16,lessonNumber:lesson}
}
