// Public editorial topics and commands only. Never describes the actual person.
const copy=(en,ru)=>Object.freeze({en,ru})
const topic=(id,title,prompt,relax=false)=>Object.freeze({id,title,prompt,relax})
export const PUBLIC_LIVE_PRACTICES=Object.freeze([
 topic('clarity_day_1',copy('Clarify a goal','Прояснение цели'),'defining a fictional ordinary learning goal'),
 topic('clarity_day_2',copy('Explore options','Исследование возможностей'),'comparing options in a fictional ordinary learning project'),
 topic('clarity_day_3',copy('Next step','Следующий шаг'),'choosing a small next step in a fictional ordinary learning project'),
 topic('anti_stress_ground',copy('Grounding','Опора'),'optional general exercise of noticing contact with a chair and the room',true),
 topic('anti_stress_calm',copy('Calm','Спокойствие'),'optional general exercise of noticing the room and breathing naturally without breath control',true),
 topic('anti_stress_resource',copy('Resources','Ресурсы'),'general examples of pleasant ordinary activities and rest',true),
 topic('anti_stress_mini',copy('Mini relaxation','Мини-расслабление'),'optional nonclinical relaxation using ordinary external sensory attention',true)
])
export const PUBLIC_LIVE_COMMANDS=Object.freeze([
 Object.freeze({id:'explain',label:copy('Explain the exercise','Объясни упражнение'),prompt:'Explain the general exercise briefly.'}),
 Object.freeze({id:'example',label:copy('Give an example','Приведи пример'),prompt:'Give one fictional example of the general exercise.'}),
 Object.freeze({id:'next',label:copy('Suggest a next step','Предложи следующий шаг'),prompt:'Offer one small optional next step for the general exercise.'}),
 Object.freeze({id:'simpler',label:copy('Explain more simply','Объясни проще'),prompt:'Explain the general exercise in simpler language without assuming an earlier response.'})
])
export function publicLivePracticeSelection(value){
 if(!value||typeof value!=='object'||Object.keys(value).length!==2||
    !Object.hasOwn(value,'courseSessionId')||!Object.hasOwn(value,'commandId'))return null
 const practice=PUBLIC_LIVE_PRACTICES.find(x=>x.id===value.courseSessionId)
 const command=PUBLIC_LIVE_COMMANDS.find(x=>x.id===value.commandId)
 return practice&&command?{practice,command}:null
}
export function publicLiveCommandText(value){
 const selected=publicLivePracticeSelection(value)
 return selected?'Public instructional request about '+selected.practice.prompt+'. '+selected.command.prompt:null
}
