// Optional original editorial guidance, never a fact about a client or permission.
const rows={
 "mira": [
  [
   "A quiet pause can make room for your own pace; it need not serve another demand.",
   "Тихая пауза может вернуть место вашему ритму: она не обязана служить ещё одной задаче.",
   "Una pausa tranquila puede dar espacio a tu ritmo; no tiene que servir a otra exigencia."
  ],
  [
   "Calm need not be earned by trying harder. I would begin with what makes the moment easier.",
   "Спокойствие не обязательно заслуживать усилием. Я бы начала с того, что делает этот момент легче.",
   "No hace falta ganarse la calma esforzándose más. Yo empezaría por lo que hace este momento más llevadero."
  ],
  [
   "Support can mean letting the chair or floor take a little of the work.",
   "Опора может означать, что стул или пол берут на себя часть нагрузки.",
   "El apoyo puede consistir en dejar que la silla o el suelo asuman parte del esfuerzo."
  ]
 ],
 "harry": [
   [
     "There is room for a little lightness.",
     "Можно дать место лёгкости.",
     "Hay espacio para un poco de ligereza."
   ],
   [
     "You don't have to take every moment seriously.",
     "Не обязательно относиться к каждому мгновению серьёзно.",
     "No hace falta tomar cada instante tan en serio."
   ],
   [
     "A smile is welcome, never required.",
     "Улыбка может появиться, но она необязательна.",
     "Una sonrisa es bienvenida, nunca obligatoria."
   ]
 ],
 "sofia": [
  [
   "Silence is a choice worth respecting, even when there is nothing to explain.",
   "Тишина — выбор, достойный уважения, даже если нечего объяснять.",
   "El silencio es una elección que merece respeto, aunque no haya nada que explicar."
  ],
  [
   "In my approach, calm begins with not demanding a different feeling from yourself.",
   "В моём подходе важно не требовать от себя другого чувства ради спокойствия.",
   "En mi enfoque, la calma empieza por no exigirte sentir algo distinto."
  ],
  [
   "Support can be gentle without deciding for you what you ought to feel.",
   "Поддержка может быть бережной, не определяя за вас, что вы должны чувствовать.",
   "El apoyo puede ser amable sin decidir por ti lo que deberías sentir."
  ]
 ],
 "alex": [
  [
   "A quiet interval can be useful in its own right; it does not need another objective.",
   "Тихий промежуток может быть полезен сам по себе. Необязательно ставить ещё одну цель.",
   "Un intervalo tranquilo puede ser útil por sí mismo; no necesita otro objetivo."
  ],
  [
   "I would reduce the number of things competing for attention, rather than add a task.",
   "Я бы сократил число вещей, требующих внимания, вместо того чтобы добавлять задачу.",
   "Yo reduciría las cosas que compiten por tu atención en lugar de añadir una tarea."
  ],
  [
   "A clear, available point of support is enough to begin; no need to optimize everything.",
   "Для начала достаточно одной понятной доступной опоры. Не нужно оптимизировать всё.",
   "Para empezar basta con un punto de apoyo claro y disponible; no hace falta optimizarlo todo."
  ]
 ],
 "merlin": [
  [
   "Quiet need not mean the absence of thoughts; an ordinary pause is enough.",
   "Тишина не обязательно означает отсутствие мыслей. Достаточно обычной паузы.",
   "La quietud no exige que desaparezcan los pensamientos; basta una pausa ordinaria."
  ],
  [
   "I would give attention some space, without making calm another result to achieve.",
   "Я бы дал вниманию пространство, не превращая спокойствие в очередной результат.",
   "Yo daría espacio a la atención, sin convertir la calma en otro resultado que alcanzar."
  ],
  [
   "An ordinary sound or visible point can be a place to return attention, without explaining every thought.",
   "Обычный звук или зрительная точка могут стать местом, куда возвращается внимание, без объяснения каждой мысли.",
   "Un sonido corriente o un punto visible pueden ser un lugar al que volver con la atención, sin explicar cada pensamiento."
  ]
 ],
 "genie": [
  [
   "Quiet can leave room for a simple detail without requiring a perfect image.",
   "Тишина может оставить место для простой детали, не требуя идеального образа.",
   "La quietud puede dejar espacio para un detalle sencillo, sin exigir una imagen perfecta."
  ],
  [
   "I would make room for one comfortable detail, without insisting the whole moment become pleasant.",
   "Я бы оставил место для одной комфортной детали, не требуя, чтобы всё мгновение стало приятным.",
   "Yo dejaría espacio para un detalle cómodo, sin exigir que todo el momento resulte agradable."
  ],
  [
   "A color, a sound or an object may offer a small point of support, if any suits you.",
   "Цвет, звук или предмет могут стать небольшой опорой, если вам что-то подходит.",
   "Un color, un sonido o un objeto pueden ofrecer un pequeño apoyo, si alguno te resulta adecuado."
  ]
 ],
 "max": [
   [
     "You need not stay in armor all day.",
     "Не нужно весь день оставаться в доспехах.",
     "No tienes que llevar armadura todo el día."
   ],
   [
     "Let the effort ease without forcing anything.",
     "Позвольте усилию ослабнуть без принуждения.",
     "Deja que el esfuerzo disminuya sin forzar nada."
   ],
   [
     "No need to hold tension to prove anything.",
     "Не нужно удерживать напряжение, чтобы что-то доказать.",
     "No necesitas mantener la tensión para demostrar nada."
   ]
 ]
}
const locales=Object.freeze(['en','ru','es'])
const contexts=Object.freeze(['quiet','calm','support'])
export const LIVING_COACH_CONTEXT_LIBRARY_VERSION='hh-living-context-v1'
export function livingCoachContextLibrary(){
 return Object.entries(rows).flatMap(([coachId,items])=>items.map((translations,i)=>Object.freeze({
  id:coachId+'-reflection-'+contexts[i],coachId,stage:'coach_reflection',topic:contexts[i],
  emotionalContext:'neutral-preference',kind:'perspective',attribution:'hh_original',source:'Holistic House authored editorial guidance',
  rights:'original',editorialStatus:'authored-awaiting-device-review',
  text:Object.freeze(Object.fromEntries(locales.map((l,j)=>[l,translations[j]])))
 })))
}
export function selectLivingCoachSupportCue(coachId,locale,context){
 if(!Object.hasOwn(rows,coachId)||!locales.includes(locale)||!contexts.includes(context))return null
 const entry=livingCoachContextLibrary().find(x=>x.coachId===coachId&&x.topic===context)
 return entry?Object.freeze({id:entry.id,kind:entry.kind,locale,text:entry.text[locale]}):null
}
