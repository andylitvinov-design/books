// Separate immutable editorial scenario; admission and persistence remain server-owned.
export {NEW_YEAR_DREAM_LIVE_ID} from './new-year-dream-live-id.mjs'
export const NEW_YEAR_DREAM_ID='new-year-dream-session'
export const NEW_YEAR_DREAM_RELEASE='new-year-dream-20261208-v2'
export const NEW_YEAR_DREAM_TIME=Object.freeze({minimum:600,target:720,closureBy:780,maximum:900})
const freeze=x=>{if(x&&typeof x==='object'){Object.values(x).forEach(freeze);Object.freeze(x)}return x}
const titles=freeze({ru:'Новогоднее желание',en:'New Year Dream Session',es:'Deseo de Año Nuevo'})
const rows=freeze([
 ['contact',0,120,'Приветствие и подстройка','Greeting and attunement','Saludo y conexión','Как вы себя чувствуете сейчас?','How are you feeling right now?','¿Cómo se siente ahora?'],
 ['clarify',120,300,'Прояснение желания','Clarify the wish','Aclarar el deseo','Какое желание вы хотите взять с собой в новый год?','What wish would you like to carry into the new year?','¿Qué deseo quiere llevar al año nuevo?'],
 ['ground',300,345,'Вход и опора','Grounding','Anclaje','Если вы согласны, почувствуйте опору; глаза можно оставить открытыми.','If you agree, notice your support; you may keep your eyes open.','Si está de acuerdo, note su apoyo; puede mantener los ojos abiertos.'],
 ['archetype',345,405,'Встреча с архетипом','Meet the archetype','Encuentro con el arquetipo','Какой образ мог бы воплотить нужное качество?','What image might embody the quality you need?','¿Qué imagen podría representar la cualidad que necesita?'],
 ['resource',405,480,'Получение ресурса','Receive a resource','Recibir un recurso','Какое качество, символ или слово этот образ вам напоминает?','What quality, symbol or word does this image bring to mind?','¿Qué cualidad, símbolo o palabra le sugiere esa imagen?'],
 ['embody',480,540,'Телесная интеграция','Embodiment','Integración corporal','Если комфортно, заметьте, как это качество ощущается в теле или позе.','If comfortable, notice how this quality feels in your body or posture.','Si le resulta cómodo, observe cómo se siente esa cualidad en su cuerpo o postura.'],
 ['future',540,630,'Образ будущего','Future rehearsal','Ensayo del futuro','Представьте реалистичный момент нового года. Какое действие помогает приблизиться к желанию?','Imagine a realistic moment in the new year. What action helps you move toward the wish?','Imagine un momento realista del nuevo año. ¿Qué acción le acerca a su deseo?'],
 ['close',630,720,'Возвращение и интеграция','Return and integration','Regreso e integración','Посмотрите вокруг, почувствуйте опору. Что берёте с собой?','Look around and notice your support. What are you taking with you?','Mire a su alrededor y note el apoyo. ¿Qué se lleva de esta experiencia?']
])
export const NEW_YEAR_DREAM_FIELDS=freeze([
 ['readiness_before','contact','scale',false],['wish','clarify','text',true],['outcome_sign','clarify','text',true],
 ['motivation','clarify','text',false],['controllable_scope','clarify','text',true],['needed_quality','clarify','text',true],
 ['practice_consent','clarify','consent',true],['archetype','archetype','text',false],['resource_quality','resource','text',false],
 ['resource_symbol','resource','text',false],['body_observation','embody','text',false],['future_scene','future','text',false],
 ['next_action','close','text',false],['action_timing','close','text',false],['readiness_after','close','scale',false],
 ['reflection','close','text',false],['practice_status','close','practice_status',true]
].map(([id,stage,type,required])=>({id,stage,type,required})))
const archetypes=freeze([
 ['magician','Маг','Magician','Mago','творчество и возможности','creativity and possibilities','creatividad y posibilidades'],
 ['warrior','Воин','Warrior','Guerrero','смелость и границы','courage and boundaries','valor y límites'],
 ['sovereign','Король / Королева','Sovereign','Soberano/a','самостоятельность и ответственность','agency and responsibility','autonomía y responsabilidad'],
 ['lover','Любовник / Любовница','Lover','Amante','связь и открытость','connection and openness','conexión y apertura'],
 ['creator','Творец','Creator','Creador','созидание и выражение','creation and expression','creación y expresión'],
 ['sage','Мудрец','Sage','Sabio','ясность и различение','clarity and discernment','claridad y discernimiento'],
 ['explorer','Искатель','Explorer','Explorador','любопытство и свобода','curiosity and freedom','curiosidad y libertad'],
 ['caregiver','Заботящийся','Caregiver','Cuidador','забота и поддержка','care and support','cuidado y apoyo'],
 ['hero','Герой','Hero','Héroe','настойчивость','perseverance','perseverancia']
])
export function newYearDreamScenario(locale){
 const i=['ru','en','es'].indexOf(locale)
 if(i<0)return null
 return freeze({id:NEW_YEAR_DREAM_ID,release:NEW_YEAR_DREAM_RELEASE,locale,title:titles[locale],time:NEW_YEAR_DREAM_TIME,
 stages:rows.map(r=>({id:r[0],start:r[1],end:r[2],title:r[3+i],prompt:r[6+i],music:newYearDreamMusicMode(r[0])})),fields:NEW_YEAR_DREAM_FIELDS,
 archetypes:archetypes.map(r=>({id:r[0],label:r[1+i],quality:r[4+i]}))})
}
export function newYearDreamInstruction(locale){
 const s=newYearDreamScenario(locale);if(!s)return null
 return [
 'Separate personal coaching scenario '+s.release+'. Use only authorized private provider, approved persona and voice. Speak in '+locale+'. Never read stage labels or control events.',
 'Target 720 seconds; advisory 600–900 seconds, including replies and silence. At 600 seconds compress optional depth; start safe closure by 780 seconds. Do not interrupt the client or rush safety. Stop immediately on request; orient to surroundings.',
 'On an exact-scope saved attempt, offer continue/restart and await explicit choice; resume only unresolved fields, obtain fresh imagery consent, never resume halfway through practice. Never import other Express answers or restart a running session.',
 'Respond naturally and empathically to each actual reply before the next question. One question at a time. Gemini owns speech; asynchronous Director hints are advisory. Clarify wish, observable outcome, meaning, controllable scope and needed quality; confirm wish; obtain separate explicit current permission before imagery. Optional scale 0–10 before and after.',
 'The local application may accompany consented imagery with quiet music. Begin grounding only after separate explicit consent; leave real pauses for the music. Respect any request to turn it off or stop. Never promise that music is playing or call it a client answer; the application controls its playback. Return to surroundings before post-practice questions.',
 'Offer eyes open, nonvisual anchor, or skip. Let the client choose the image; archetypes are metaphors, not supernatural instructions. Offer at most two options if needed. Do not force breathing, images, positive feelings or disclosure. Optional 5–20 seconds of silence; never fill silence with scripted questions. No guarantees, predictions, diagnosis or interpretation of images. If distressed, stop, orient and use existing safety path.',
 'Invite a realistic future moment, a voluntary next step and timing within 24–48 hours if suitable. Return attention to surroundings and review actual client responses. Do not invent or infer answers, consent, completed practice or improvement. Respect skip/refusal; save only reviewed data through existing authorized pipeline.',
 ...s.stages.map(r=>r.start+'–'+r.end+'s '+r.title+': '+r.prompt),
 'Resource options: '+s.archetypes.map(a=>a.label+' — '+a.quality).join('; '),
 'Protocol fields: '+s.fields.map(f=>f.id).join(', ')
 ].join('\n')
}

export function newYearDreamMusicMode(stageId) {
 return ["ground","archetype","resource","embody","future"].includes(stageId)?"ambient":stageId==="close"?"fade-out":"off";
}
