// Standalone Anti-Stress Mini for Caesar, NOT an eighth Seven Arts lesson.
export const CAESAR_MINI_PROTOCOL=Object.freeze({courseId:'anti-stress-mini',lessonId:'anti_stress_mini_caesar',coachId:'caesar',version:'hh-caesar-mini-attunement-v1'})
export const CAESAR_MINI_LESSON=Object.freeze({
 id:CAESAR_MINI_PROTOCOL.lessonId,coachId:'caesar',methodId:'caesar-rest-without-effort',
 title:Object.freeze({ru:'Спокойная сила',en:'Calm strength',es:'Fuerza serena'}),
 description:Object.freeze({ru:'Короткий отдых без необходимости что-либо решать.',en:'A brief rest without needing to decide anything.',es:'Un breve descanso sin necesidad de decidir nada.'}),
 cue:'Invite a comfortable moment of rest: notice the support of the seat or floor, let the hands rest, or simply notice a nearby object. Adapt to the verified choice. No command, challenge, posture correction or breath control.',
 durationSeconds:180
})
const L=(ru,en)=>Object.freeze({ru,en})
export const CAESAR_MINI_ATTUNEMENT=Object.freeze({
 welcome:L('Рад нашей встрече. Я Цезарь, ваш ИИ-коуч. Предлагаю на несколько минут оставить дела и дать себе возможность восстановить силы. Мы никуда не будем спешить. Хотите провести эти минуты вместе?','I am glad we have met. I am Caesar, your AI coach. I suggest setting things aside for a few minutes and giving yourself a chance to rest and recover. There is no need to hurry. Would you like to spend these minutes together?'),
 perspective:L('В моём подходе настоящая сила не требует постоянного напряжения. Иногда самый разумный шаг — позволить себе отдохнуть, ничего не доказывая.','In my approach, strength does not require constant effort. Sometimes the wisest thing is to allow yourself to rest without proving anything.'),
 resonance:L('Как вам такой взгляд?','How does that perspective sound to you?'),
 state:L('Мне хотелось бы немного настроиться на вас. Если вам комфортно, поделитесь, с каким настроением вы пришли к этим минутам?','I would like to tune in to you a little. If you feel comfortable, what mood do you bring to these minutes?'),
 desired:L('Возможно, вам сейчас было бы приятно устроиться удобнее и почувствовать, как поверхность поддерживает вас. Вам близок такой вариант?','Perhaps it would feel good to settle comfortably and notice the surface supporting you. Would that suit you?'),
 repair:L('Было бы приятно просто почувствовать доступную опору, не прилагая усилий?','Would it feel welcome simply to notice the support available without making an effort?'),
 permission:L('Предлагаю несколько мгновений спокойно замечать выбранную опору, без усилий и специальных дыхательных упражнений. Хотите, я проведу вас через эту практику?','I suggest a few moments of gently noticing your chosen point of support, without effort or special breathing exercises. Would you like me to guide you through this practice?'),
 closing:L('Можно не торопиться возвращаться к делам. Если хочется поделиться, как вам были эти минуты?','There is no need to hurry back to your tasks. If you feel like sharing, how were these minutes for you?'),
 anchor:0
})
export const CAESAR_MINI_SCRIPT=Object.freeze({
 ru:Object.freeze(['Устройтесь так, как вам удобно. Мягко обратите внимание на выбранную опору. Ничего не нужно менять.','Позвольте себе несколько мгновений просто замечать её. Дыхание может оставаться совершенно естественным.','Если хочется, побудьте так ещё немного в тишине. Когда будете готовы, мягко верните внимание к окружающему пространству.']),
 en:Object.freeze(['Settle however you feel comfortable. Gently notice your chosen point of support. Nothing needs to change.','Allow yourself a few moments simply to notice it. Let your breathing remain entirely natural.','If you wish, spend a little longer in quiet. When you are ready, gently return your attention to the space around you.'])
})
export const CAESAR_MINI_VARIANT=Object.freeze(['На какую доступную опору вам было бы удобно обратить внимание?','What point of support would feel comfortable to notice?',[['Опора поверхности','Support of the surface','стул|кресло|пол|поверхность|опора|опору|на пол|на стул','chair|the chair|seat|floor|the floor|surface|support'],['Отдых кистей','Resting hands','кисти|руки|ладони|отдохнуть рукам','hands|my hands|rest my hands'],['Предмет рядом','Nearby object','предмет|предмет рядом|окружение','object|an object|a nearby object|surroundings']]])
export const CAESAR_MINI_OPEN_ANCHOR=Object.freeze([['Что рядом могло бы помочь вам спокойно отдохнуть?','What nearby might help you rest comfortably?'],['На чём вам было бы удобно ненадолго остановить внимание?','What would you feel comfortable resting your attention on for a moment?']])
export function caesarMiniReaction(locale,context){
 const rows={ru:{fits:'Рад, что вам близок этот подход.',disagreement:'Спасибо, что сказали. Не обязательно смотреть на это так же, как я.',skip:'Не нужно искать ответ. Можно оставить это открытым.',comfortable:'Рад, что эти минуты вам подошли.',neutral:'Спасибо. Не нужно ожидать каких-либо изменений.',uncomfortable:'Спасибо, что сказали. Нет необходимости повторять то, что вам не подходит.'},en:{fits:'I am glad this approach resonates with you.',disagreement:'Thank you for saying so. You do not need to see it the same way I do.',skip:'There is no need to find an answer. We can leave that open.',comfortable:'I am glad these minutes suited you.',neutral:'Thank you. There is no need to expect any change.',uncomfortable:'Thank you for saying so. There is no need to repeat what does not suit you.'}}
 const text=rows[locale]?.[context];return text?{text}:null
}
