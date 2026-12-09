// Additional spoken cues for full Deep sessions; no clock, data or admission changes.
const cues={
 anti_stress_ground:{
 en:'Use the client’s approved anchor, eyes open if preferred. Give one cue and wait 10–20 seconds. Notice one approved detail, breathe naturally, return to the room. Ask what was actually noticed; no forced imagery. The separate meditation text is not the live trial.',
 ru:'Используй согласованную опору клиента, глаза можно оставить открытыми. Одна реплика и 10–20 секунд тишины. Заметь одну согласованную деталь, дыши естественно, верни внимание в комнату. Спроси о реальном отклике; не требуй образов. Текст медитации не равен живой пробе.',
 es:'Usa el apoyo acordado, ojos abiertos si prefiere. Una indicación y 10–20 segundos de silencio. Nota un detalle acordado, respira naturalmente y vuelve al entorno. Pregunta qué notó; no fuerces imágenes. El texto de meditación no equivale a una prueba en vivo.'},
 anti_stress_calm:{
 en:'Rehearse a mild everyday example, without provoking distress: external orientation, name one early signal, try the chosen small step with natural breathing, return to the room. One cue and real pause at a time, 60–90 seconds if comfortable. At closure: signal → pause → chosen action → fallback. Do not repeat an attempted practice.',
 ru:'Репетируй лёгкий бытовой пример без вызова дистресса: внешний ориентир, назвать ранний сигнал, попробовать выбранный малый шаг при естественном дыхании, вернуться в комнату. Одна реплика и реальная пауза за раз, 60–90 секунд при комфорте. В конце: сигнал → пауза → действие → запасной вариант. Не повторяй уже опробованную практику.',
 es:'Ensaya un ejemplo cotidiano leve sin provocar malestar: orientación externa, nombra una señal temprana, prueba el paso elegido con respiración natural, vuelve al entorno. Una indicación y pausa real cada vez, 60–90 segundos si resulta cómodo. Al cerrar: señal → pausa → acción → alternativa. No repitas una práctica ya probada.'},
 anti_stress_resource:{
 en:'With permission rehearse one ordinary moment, not a difficult memory. Pause after each cue: what reminds the client, what small action is feasible, what is possible with little energy? Return to the surroundings. Agree a flexible option up to five minutes, a smaller fallback, permission to rest or skip, and when human support is preferable.',
 ru:'С разрешения отрепетируй один обычный момент, не тяжёлое воспоминание. Паузы после реплик: что напомнит о практике, какой шаг посилен, что доступно при нехватке сил? Вернись к окружению. Согласуй гибкий вариант до пяти минут, минимальную альтернативу, право отдохнуть или пропустить и когда нужна помощь человека.',
 es:'Con permiso ensaya un momento cotidiano, no un recuerdo difícil. Pausa tras cada indicación: ¿qué lo recordará, qué paso es viable, qué es posible con poca energía? Vuelve al entorno. Acuerda una opción flexible de hasta cinco minutos, alternativa mínima, permiso para descansar u omitir y cuándo buscar apoyo humano.'}
}
export function deepPracticeGuidance(id,locale='en'){return Object.hasOwn(cues,id)?cues[id][locale]||cues[id].en:''}
