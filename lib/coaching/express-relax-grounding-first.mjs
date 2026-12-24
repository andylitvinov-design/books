import {resolveGroundingFirstBodyPractice,bodyRelaxBlockCue} from './express-body-relax-assessment.mjs';
import {expressOpeningQuestions,expressOpeningReady} from './express-relax-opening-standard.mjs';
// Staged editorial candidate; not registered or enabled by this module.
// Historical VARIED_REST_RELEASE and its protocol must remain immutable.
export const GROUNDING_FIRST_RELEASE = 'express-antistress-20261210-grounding-first';
const locales = Object.freeze(['ru','en','es']);
const entries = [
 ['mira','welcoming-rest','course',[
  ['Мира','Искусство уюта','Внутреннее гостеприимство','Можно отдыхать, ничего не заслуживая.',['Стул','Стопы','Окружение'],
   'Выберите удобное положение. Почувствуйте опору стула, контакт стоп с полом или просто присутствие предметов рядом. Дыхание не меняйте. Если удобно, дайте плечам отдохнуть. Останемся так немного.',
   'Представьте, если хочется, место, где вам рады. Можно просто оставаться в этой комнате. Здесь не нужно быть полезным, убедительным или собранным. Скажите себе: сейчас мне можно отдохнуть.',
   'Заметьте, есть ли хотя бы немного удобства. Если нет, ничего исправлять не нужно. Разрешите себе оставаться таким, какой вы есть. Побудьте в тишине.'],
  ['Mira','The Art of Comfort','Welcoming rest','You do not have to earn rest.',['Chair','Feet','Surroundings'],
   'Settle in a comfortable position. Notice the chair, your feet on the floor, or the objects around you. Let your breathing remain natural. If comfortable, let your shoulders rest. Stay here for a little while.',
   'If you like, imagine a place where you are welcome. Or simply stay in this room. Here you need not be useful, convincing, or composed. Tell yourself: I am allowed to rest now.',
   'Notice whether there is even a little ease. If not, there is nothing to fix. Allow yourself to be as you are. Stay with a little quiet.'],
  ['Mira','El arte del confort','Acogida interior','No tienes que ganarte el descanso.',['Silla','Pies','Entorno'],
   'Acomódate. Nota el apoyo de la silla, los pies en el suelo o los objetos cercanos. Deja que la respiración siga su ritmo natural. Si te resulta cómodo, deja descansar los hombros. Quédate así un momento.',
   'Si quieres, imagina un lugar donde te reciben con agrado, o simplemente quédate en esta habitación. No tienes que ser útil, convincente ni mostrar seguridad. Puedes decirte: ahora me permito descansar.',
   'Nota si hay un poco de comodidad. Si no la hay, no tienes que corregir nada. Permítete estar tal como estás. Quédate un momento en silencio.']]],
 ['max','gentle-armor-release','course',[
  ['Макс','Искусство освобождения','Снять доспехи','Сила не требует постоянного усилия.',['Кисти','Плечи','Челюсть'],
   'Найдите удобную опору. Мысленно пройдите от стоп к плечам, не стараясь изменить ощущения. Можно оставить глаза открытыми. Дышите как обычно. Дайте телу немного времени, ничего от него не требуя.',
   'Если это удобно, едва согните пальцы или чуть приподнимите плечи на мгновение, затем отпустите. Можно вообще не двигаться. Челюсть не сжимайте. Не задерживайте дыхание и не делайте ничего через боль.',
   'Заметьте разницу между усилием и отдыхом, если она появилась. Снимать все доспехи сразу не нужно. Пусть выбранная область просто отдыхает. Ничего больше не требуется.'],
  ['Max','The Art of Letting Go','Putting down the armor','Strength does not require constant effort.',['Hands','Shoulders','Jaw'],
   'Find comfortable support. Let attention travel from your feet toward your shoulders without trying to change any sensation. Your eyes may stay open. Breathe normally. Give your body a little time without demands.',
   'If comfortable, briefly bend your fingers or lift your shoulders very slightly, then release. You may stay completely still instead. Do not clench your jaw, hold your breath, or move through pain.',
   'Notice any contrast between effort and rest. You do not have to remove all your armor at once. Let the chosen area rest. Nothing more is required.'],
  ['Max','El arte de soltar','Dejar la armadura','La fuerza no exige esfuerzo constante.',['Manos','Hombros','Mandíbula'],
   'Encuentra un apoyo cómodo. Recorre con la atención los pies y los hombros sin intentar cambiar ninguna sensación. Puedes mantener los ojos abiertos. Respira con normalidad. Dale un momento al cuerpo sin exigirle nada.',
   'Si te resulta cómodo, flexiona apenas los dedos o eleva un poco los hombros un instante y suelta. También puedes quedarte inmóvil. No aprietes la mandíbula, no retengas el aire ni te muevas si duele.',
   'Nota si hay alguna diferencia entre esfuerzo y descanso. No tienes que quitarte toda la armadura de golpe. Deja descansar la zona elegida. No hace falta nada más.']]],
 ['harry','permission-to-be-imperfect','course',[
  ['Гарри','Искусство лёгкости','Разрешение быть несовершенным','Даже отдых не обязан получаться на отлично.',['Стопы','Спинка стула','Окружение'],
   'Устройтесь удобно. Почувствуйте стопы, спинку стула или комнату вокруг. Если хочется, смягчите взгляд и дайте лицу и плечам отдохнуть. Дыхание пусть идёт само. Пока ничего не нужно делать. Останемся в тишине.',
   'Знаете, даже отдых иногда превращают в экзамен. Сегодня ваш внутренний экзаменатор ушёл на обед. Если заметите желание сделать всё правильно, попробуйте сказать себе: мне не нужно получать оценку даже за расслабление.',
   'Не получается расслабиться идеально? Это вполне подходит для сегодняшней практики. Не нужно улыбаться или заставлять себя чувствовать лёгкость. Разрешите себе немного побыть без требований. Я побуду тихо.'],
  ['Harry','The Art of Lightness','Permission to be imperfect','Even resting need not be done perfectly.',['Feet','Chair back','Surroundings'],
   'Get comfortable. Notice your feet, the chair back, or the room around you. If you like, soften your gaze and let your face and shoulders rest. Let breathing take its own course. Nothing to do for now. Stay quiet a little.',
   'You know, even resting can turn into an exam. Today your inner examiner is out to lunch. If you notice the wish to get everything right, try telling yourself: I do not need a grade for relaxing.',
   'Not relaxing perfectly? That suits this practice just fine. There is no need to smile or force a feeling of lightness. Give yourself a moment without demands. I will stay quiet.'],
  ['Harry','El arte de la ligereza','Permiso para ser imperfecto','Ni siquiera descansar tiene que salir perfecto.',['Pies','Respaldo','Entorno'],
   'Acomódate. Nota los pies, el respaldo o la habitación. Si quieres, suaviza la mirada y deja descansar el rostro y los hombros. Deja que la respiración siga sola. Por ahora no hay nada que hacer. Quédate un poco en silencio.',
   'Hasta el descanso puede convertirse en un examen. Hoy tu examinador interior ha salido a comer. Si notas las ganas de hacerlo todo bien, puedes decirte: no necesito una nota ni siquiera por relajarme.',
   '¿No te relajas a la perfección? Eso encaja muy bien con esta práctica. No hace falta sonreír ni forzar la ligereza. Permítete un momento sin exigencias. Me quedaré en silencio.']]],
 ['genie','gentle-sensory-savoring','course',[
  ['Самир','Искусство наслаждения','Вкус настоящего мгновения','Приятное не обязательно искать далеко.',['Цвет','Звук','Предмет'],
   'Устройтесь удобно и почувствуйте, что тело опирается на поверхность. Не ищите ничего особенного. Позвольте глазам или слуху отдохнуть на спокойной детали вокруг. Дыхание естественное. Дайте себе время замедлиться.',
   'Если есть нейтральная или приятная деталь, задержитесь рядом с ней вниманием: мягкий оттенок, тихий звук или фактура предмета. Не надо усиливать ощущение. Можно представить сад, но только если это действительно удобно.',
   'Побудьте с одной деталью, не переходя к следующей. Если ничего приятного не находится, нейтрального достаточно. Сейчас не нужно создавать радость. Просто оставим место тому, что уже есть.'],
  ['Samir','The Art of Enjoyment','Savoring the present moment','Something pleasant need not be far away.',['Color','Sound','Object'],
   'Settle comfortably and notice the surface supporting your body. Do not search for anything special. Let your eyes or ears rest on a calm detail nearby. Breathe naturally. Give yourself time to slow down.',
   'If there is a neutral or pleasant detail, linger with it: a soft color, a quiet sound, or a texture. No need to intensify it. You may imagine a garden, only if that feels comfortable.',
   'Stay with one detail without looking for another. If nothing pleasant is available, neutral is enough. There is no need to manufacture joy. Let there be space for what is already here.'],
  ['Samir','El arte del disfrute','Saborear el momento presente','Lo agradable no tiene que estar lejos.',['Color','Sonido','Objeto'],
   'Acomódate y nota la superficie que sostiene tu cuerpo. No busques nada especial. Deja que la vista o el oído descansen en un detalle tranquilo cercano. Respira naturalmente. Date tiempo para bajar el ritmo.',
   'Si hay un detalle neutro o agradable, permanece con él: un color suave, un sonido tranquilo o una textura. No necesitas intensificarlo. Puedes imaginar un jardín, solo si te resulta cómodo.',
   'Quédate con un detalle sin buscar otro. Si no encuentras nada agradable, lo neutro basta. No hace falta fabricar alegría. Deja espacio para lo que ya está presente.']]],
 ['alex','thoughts-without-decisions','course',[
  ['Алекс','Искусство ясности','Мысли без решений','Не каждую мысль нужно превращать в задачу.',['Дыхание','Стопы','Предмет'],
   'Примите удобное положение. Заметьте обычное дыхание, контакт стоп или предмет перед вами. Не считайте вдохи и не управляйте ими. Если мысль отвлекает, вернитесь к выбранной опоре без оценки. Побудем так.',
   'Когда появится мысль, можно тихо отметить: это мысль. Не нужно выяснять, верна ли она, решать связанную задачу или прогонять её. Пусть она остаётся незавершённой, пока вы отдыхаете.',
   'Если появится другая мысль, с ней тоже ничего не нужно делать. Ясность сейчас не цель и не обязательный результат. Просто оставьте себе несколько мгновений без необходимости принимать решение.'],
  ['Alex','The Art of Clarity','Thoughts without decisions','Not every thought needs to become a task.',['Breathing','Feet','Object'],
   'Find a comfortable position. Notice ordinary breathing, your feet, or an object in front of you. Do not count or control breaths. If a thought distracts you, return to the chosen anchor without judging. Stay here a little.',
   'When a thought appears, you may quietly note: this is a thought. There is no need to decide whether it is right, solve its task, or push it away. Let it remain unfinished while you rest.',
   'If another thought appears, there is nothing you need to do with that one either. Clarity is not a goal or a required result right now. Allow a few moments without needing to decide.'],
  ['Alex','El arte de la claridad','Pensamientos sin decisiones','No todo pensamiento tiene que convertirse en tarea.',['Respiración','Pies','Objeto'],
   'Busca una postura cómoda. Nota la respiración habitual, los pies o un objeto frente a ti. No cuentes ni controles las respiraciones. Si un pensamiento te distrae, vuelve al apoyo elegido sin juzgar. Quédate así un poco.',
   'Cuando aparezca un pensamiento, puedes decirte: esto es un pensamiento. No necesitas decidir si es correcto, resolver su tarea ni expulsarlo. Puede quedar sin resolver mientras descansas.',
   'Si aparece otro pensamiento, tampoco necesitas hacer nada con él. La claridad no es una meta ni un resultado obligatorio ahora. Permítete unos instantes sin tener que decidir.']]],
 ['sofia','dignified-presence','course',[
  ['София','Искусство достоинства','Королевское присутствие','Ваше достоинство не требует доказательств.',['Осанка','Взгляд','Тишина'],
   'Устройтесь так, чтобы спина имела удобную опору. Не нужно выпрямляться через усилие. Позвольте рукам и взгляду спокойно отдыхать. Дыхание обычное. Почувствуйте, что вам можно занимать своё место без спешки.',
   'Если близко, представьте, что вы входите в зал как хозяин своего времени. Никакого представления для публики. Можно просто сидеть там, где вы есть, с естественной осанкой. Вам не нужно заслуживать право на этот момент.',
   'Произнесите про себя, если хочется: я могу относиться к себе с уважением, даже когда ничего не достигаю. Не нужно верить в это сразу. Побудьте в спокойном присутствии без доказательств.'],
  ['Sofia','The Art of Dignity','Regal presence','Your dignity needs no proof.',['Posture','Gaze','Quiet'],
   'Settle so that your back has comfortable support. Do not straighten by force. Allow your hands and gaze to rest. Breathe normally. Notice that you may occupy your own place without haste.',
   'If you like, imagine entering a room as the sovereign of your own time. There is no audience to impress. Or sit exactly where you are, with natural posture. You need not earn the right to this moment.',
   'If you wish, say inwardly: I may treat myself with respect even when I achieve nothing. You do not have to believe it immediately. Stay with calm presence, without proving anything.'],
  ['Sofia','El arte de la dignidad','Presencia regia','Tu dignidad no exige pruebas.',['Postura','Mirada','Silencio'],
   'Acomódate de modo que la espalda tenga un apoyo cómodo. No te endereces a la fuerza. Deja descansar las manos y la mirada. Respira normalmente. Puedes ocupar tu propio lugar sin prisa.',
   'Si te apetece, imagina entrar en una sala como soberano de tu propio tiempo. No hay público al que impresionar. O permanece donde estás con una postura natural. No necesitas ganarte el derecho a este instante.',
   'Si quieres, di para ti: puedo tratarme con respeto incluso cuando no logro nada. No tienes que creerlo de inmediato. Permanece en calma, sin demostrar nada.']]],
 ['merlin','open-contemplation','course',[
  ['Мерлин','Искусство покоя','Озеро тишины','Покой не требует остановить весь мир.',['Звуки','Взгляд','Тишина'],
   'Почувствуйте поверхность под телом. Пусть глаза будут открыты или прикрыты, как удобно. Заметьте звуки комнаты и естественное дыхание, не выбирая ничего специально. Не спешите. Останемся здесь в тишине.',
   'Если вам подходит образ, представьте спокойное озеро. На поверхности могут появляться круги, как мысли и звуки. Не надо разглаживать воду. Можно вместо образа просто замечать то, что происходит вокруг.',
   'Пусть ощущения появляются и исчезают в своём ритме. Не нужно удерживать тишину или бороться с мыслями. Можно возвращаться к опоре тела, если так удобнее. Побудем немного без слов.'],
  ['Merlin','The Art of Stillness','The lake of quiet','Stillness does not require the world to stop.',['Sounds','Gaze','Silence'],
   'Feel the surface beneath your body. Keep your eyes open or softly closed, whichever is comfortable. Notice the room sounds and natural breathing without selecting anything in particular. There is no hurry. Stay here in quiet.',
   'If imagery suits you, picture a quiet lake. Ripples may appear like thoughts and sounds. There is no need to smooth the water. Or simply notice what happens around you without imagery.',
   'Let sensations come and go in their own rhythm. No need to hold on to silence or fight thoughts. Return to bodily support if more comfortable. Let us spend a little time without words.'],
  ['Merlin','El arte de la quietud','El lago del silencio','La quietud no exige que el mundo se detenga.',['Sonidos','Mirada','Silencio'],
   'Nota la superficie bajo el cuerpo. Mantén los ojos abiertos o suavemente cerrados, como prefieras. Percibe los sonidos de la habitación y la respiración natural sin elegir nada en particular. No hay prisa. Quédate en silencio.',
   'Si te sirve una imagen, imagina un lago tranquilo. Pueden aparecer ondas como pensamientos y sonidos. No hace falta alisar el agua. O simplemente nota lo que sucede alrededor sin imaginar nada.',
   'Deja que las sensaciones aparezcan y se vayan a su ritmo. No necesitas retener el silencio ni luchar con los pensamientos. Vuelve al apoyo del cuerpo si resulta más cómodo. Pasemos un momento sin palabras.']]],
 ['caesar','off-duty-boundaries','standalone-candidate',[
  ['Цезарь','Искусство отпускать контроль','Император на отдыхе','Даже ответственность допускает паузу.',['Стопы','Спина','Руки'],
   'Найдите опору для стоп, спины или рук. Сидите так, как вам удобно. Не требуется военная выправка. Пусть дыхание остаётся обычным. Почувствуйте, что ближайшие мгновения не требуют от вас действий.',
   'Если хочется, представьте, что вы на время оставляете обязанности за дверью. Не отказываетесь от них, а просто выбираете не решать их сейчас. Можно мысленно отложить одну несрочную задачу до окончания практики.',
   'Ничего не нужно забывать или отменять. К действительно срочному можно вернуться. Сейчас достаточно побыть без управления всем сразу. Позвольте опоре удерживать тело, пока вы отдыхаете.'],
  ['Caesar','The Art of Releasing Control','The emperor off duty','Even responsibility allows a break.',['Feet','Back','Hands'],
   'Find support for your feet, back, or hands. Sit as comfortably as you can. No military bearing is required. Let your breathing remain normal. Notice that the next few moments do not require action.',
   'If you like, imagine leaving your duties outside the door for a moment. You are not abandoning them; you are choosing not to solve them now. Set aside one nonurgent task in your mind until practice ends.',
   'There is no need to forget or cancel anything. Truly urgent matters can be attended to. For now, do not manage everything at once. Let your body be supported while you rest.'],
  ['César','El arte de soltar el control','El emperador en descanso','Incluso la responsabilidad permite una pausa.',['Pies','Espalda','Manos'],
   'Encuentra apoyo para los pies, la espalda o las manos. Siéntate como te resulte cómodo. No hace falta una postura militar. Respira normalmente. Nota que estos próximos instantes no requieren actuar.',
   'Si quieres, imagina dejar tus obligaciones fuera de la puerta por un momento. No las abandonas: eliges no resolverlas ahora. Aparta mentalmente una tarea no urgente hasta que termine la práctica.',
   'No necesitas olvidar ni cancelar nada. Puedes atender lo verdaderamente urgente. Por ahora basta no gestionarlo todo a la vez. Deja que el apoyo sostenga tu cuerpo mientras descansas.']]],
 ['cleopatra','personal-space-choice','admission-held',[
  ['Клеопатра','Искусство внутренней силы','Моё пространство','Свобода начинается с права выбирать.',['Стопы','Спина','Окружение'],
   'Устройтесь удобно. Почувствуйте стопы, спину или пространство комнаты. Не требуется закрывать глаза, менять дыхание или направлять внимание внутрь, если это неприятно. Заметьте опору и дайте телу время замедлиться.',
   'Если удобно, представьте вокруг себя столько пространства, сколько хочется. Можно просто заметить реальное место, которое вы занимаете. Вы сами выбираете, на что смотреть, что слушать и чему сейчас уделять внимание.',
   'Попробуйте тихо сказать себе: я могу выбирать, что мне сейчас подходит. Не нужно вспоминать конфликты или чьи-то поступки. Останьтесь с ощущением свободы выбора, если оно доступно, или с обычной опорой.'],
  ['Cleopatra','The Art of Inner Strength','My own space','Freedom begins with the right to choose.',['Feet','Back','Surroundings'],
   'Settle comfortably. Notice your feet, back, or the space around you. There is no need to close your eyes, change breathing, or turn inward if uncomfortable. Notice support and give your body time to slow down.',
   'If comfortable, imagine as much space around you as you wish. Or simply notice the real space you occupy. You choose what to look at, listen to, and attend to right now.',
   'Try saying quietly: I may choose what suits me now. There is no need to revisit conflicts or other people’s actions. Stay with that sense of choice if available, or with ordinary support.'],
  ['Cleopatra','El arte de la fuerza interior','Mi propio espacio','La libertad empieza por el derecho a elegir.',['Pies','Espalda','Entorno'],
   'Acomódate. Nota los pies, la espalda o el espacio alrededor. No tienes que cerrar los ojos, cambiar la respiración ni mirar hacia dentro si te incomoda. Percibe el apoyo y dale tiempo al cuerpo para bajar el ritmo.',
   'Si te resulta cómodo, imagina tanto espacio a tu alrededor como desees. O nota el lugar real que ocupas. Tú eliges qué mirar, escuchar y atender ahora.',
   'Puedes decirte en silencio: puedo elegir lo que me conviene ahora. No hace falta recordar conflictos ni acciones ajenas. Quédate con esa libertad de elección si está disponible, o con el apoyo habitual.']]],
 ['carmen','free-micro-movement','admission-held',[
  ['Кармен','Искусство свободы','Танец свободы','Движение не обязано быть красивым.',['Кисти','Плечи','Покой'],
   'Устройтесь сидя или в другом устойчивом удобном положении. Почувствуйте опору, пусть дыхание будет естественным. Дайте рукам отдохнуть и не спешите двигаться. Можно оставить глаза открытыми. Побудем так немного.',
   'Если хочется и это удобно, позвольте одной кисти или плечу сделать совсем маленькое медленное движение. Без амплитуды, усилия и боли. Можно остаться неподвижно и только представить движение или просто отдыхать.',
   'Позвольте движению закончиться в удобный момент. Не нужно повторять его или танцевать красиво. Заметьте разницу между движением и покоем, если она появилась. Останемся в тишине и опоре.'],
  ['Carmen','The Art of Freedom','A dance of freedom','Movement does not have to look beautiful.',['Hands','Shoulders','Stillness'],
   'Sit or find another stable comfortable position. Notice support and let breathing remain natural. Rest your hands without hurrying to move. Your eyes may stay open. Spend a little time here.',
   'If you wish and it is comfortable, let one hand or shoulder make a tiny, slow movement. No large range, force, or pain. You may stay still and imagine movement, or simply rest instead.',
   'Let the movement end whenever comfortable. No need to repeat it or dance beautifully. Notice any contrast between movement and rest. Stay with quiet and support.'],
  ['Carmen','El arte de la libertad','La danza de la libertad','El movimiento no tiene que ser bonito.',['Manos','Hombros','Quietud'],
   'Siéntate o busca otra postura estable y cómoda. Nota el apoyo y deja que la respiración siga su ritmo natural. Descansa las manos sin prisa por moverte. Puedes mantener los ojos abiertos. Quédate así un momento.',
   'Si quieres y resulta cómodo, deja que una mano o un hombro haga un movimiento muy pequeño y lento. Sin amplitud, fuerza ni dolor. Puedes quedarte inmóvil e imaginar el movimiento o simplemente descansar.',
   'Deja que el movimiento termine cuando te resulte cómodo. No tienes que repetirlo ni bailar bonito. Nota si hay diferencia entre movimiento y reposo. Quédate en silencio y con apoyo.']]]
];
function deepFreeze(value) {
  if (value && typeof value === 'object' && !Object.isFrozen(value)) {
    Object.values(value).forEach(deepFreeze);
    Object.freeze(value);
  }
  return value;
}
const rows = new Map(deepFreeze(entries).map(([id,method,status,translations]) => [id,{id,method,status,translations}]));
export const GROUNDING_FIRST_EDITORIAL_IDS = Object.freeze([...rows.keys()]);
// This only describes the existing admission boundary; never use it to grant access.
export const GROUNDING_FIRST_EXISTING_COURSE_IDS = Object.freeze([...rows.values()].filter(row => row.status === 'course').map(row => row.id));
export const GROUNDING_FIRST_PACING = Object.freeze({groundingMinMs:45000, groundingAudioMinMs:15000, groundingQuietMinMs:10000, groundingTargetMs:65000, signatureMinMs:75000, signatureTargetMs:100000, closingReserveMs:55000});
export function groundingFirstPractice(id, locale) {
  const row = rows.get(id), i = locales.indexOf(locale);
  if (!row || i < 0) return null;
  const [name,title,methodLabel,perspective,anchors,grounding,exercise,integration] = row.translations[i];
  const copy = {
    ru: {welcome:`Здравствуйте, я ${name}, ваш ИИ-коуч. Сегодня — ${title.toLocaleLowerCase('ru')}. Готовы начать?`, desired:`Какой вариант опоры или внимания вам удобнее: ${anchors.map(x=>x.toLocaleLowerCase('ru')).join(', ')}?`, permission:`Предлагаю сначала медитацию расслабления, затем практику «${methodLabel}». Хотите, я проведу вас через неё?`},
    en: {welcome:`Hello, I’m ${name}, your AI coach. Today: ${title.toLowerCase()}. Are you ready to begin?`, desired:`Which support or focus feels comfortable: ${anchors.map(x=>x.toLowerCase()).join(', ')}?`, permission:`I suggest a grounding meditation, then ${methodLabel.toLowerCase()}. Would you like me to guide you through it?`},
    es: {welcome:`Hola, soy ${name}, tu coach de IA. Hoy: ${title.toLowerCase()}. ¿Quieres empezar?`, desired:`¿Qué apoyo o foco te resulta cómodo: ${anchors.map(x=>x.toLowerCase()).join(', ')}?`, permission:`Te propongo una meditación de relajación y después la práctica «${methodLabel}». ¿Quieres que te guíe?`}
  }[locale];
  const opening=expressOpeningQuestions({id,perspective,permission:copy.permission},locale);
  return deepFreeze({releaseId:GROUNDING_FIRST_RELEASE,id,locale,method:row.method,status:row.status,title,methodLabel,perspective,anchors,...copy,opening,question:copy.desired,defaultAnchorIndex:0,blocks:[grounding,exercise,integration],blockKinds:['grounding','signature','signature-integration']});
}
// Stateless contract for the existing playback pacer. Durations must come from
// contiguous, acknowledged media playback/intentional silence, not wall time.
// The runtime must reset interrupted or stale evidence and bind it to the
// admitted session/release/block. No claim of relaxation or therapeutic effect.
export function canStartGroundingFirstSignature(evidence) {
  if (!evidence || evidence.releaseId !== GROUNDING_FIRST_RELEASE || evidence.practiceConsent !== true || evidence.groundingDelivered !== true || evidence.paused !== false || evidence.interrupted !== false || evidence.stopped !== false || evidence.connected !== true) return false;
  const {groundingAudioMs:a, groundingQuietMs:q, remainingMs:r} = evidence;
  if (![a,q,r].every(n=>Number.isFinite(n)&&n>=0)) return false;
  const p=GROUNDING_FIRST_PACING;
  return a>=p.groundingAudioMinMs && q>=p.groundingQuietMinMs && a+q>=p.groundingMinMs && r>=p.signatureMinMs+p.closingReserveMs;
}

// Release-specific projection into the existing Express fields. No new
// protocol rows, storage, entitlement or second Director.
export function groundingFirstCoursePractice(id,locale){
 const p=groundingFirstPractice(id,locale);
 return p?.status==='course'?p:null;
}
export function groundingFirstCourseCard(id,locale){
 const p=groundingFirstCoursePractice(id,locale);
 return p?{title:p.title,description:p.methodLabel+'. '+p.perspective,methodId:p.method}:null;
}
const anchorAliases={
 ru:{mira:[['стул','кресло','спинка стула'],['стопы','ноги','пол'],['окружение','комната','предмет']],max:[['кисти','руки','пальцы'],['плечи','плечо'],['челюсть','лицо']],harry:[['стопы','ноги','пол'],['спинка стула','спина','стул','кресло'],['окружение','комната','предмет']],genie:[['цвет','оттенок'],['звук','звуки'],['предмет','вещь']],alex:[['дыхание','вдох','выдох'],['стопы','ноги','пол'],['предмет','внешний ориентир']],sofia:[['осанка','поза','спина'],['взгляд','точка'],['тишина','покой']],merlin:[['звук','звуки'],['зрительная точка','точка','взгляд'],['тишина','покой']]},
 en:{mira:[['chair','seat'],['feet','floor'],['surroundings','room']],max:[['hands','fingers'],['shoulders','shoulder'],['jaw','face']],harry:[['feet','floor'],['chair back','back','chair'],['surroundings','room']],genie:[['color','colour','shade'],['sound','sounds'],['object','thing']],alex:[['breathing','breath'],['feet','floor'],['object','external anchor']],sofia:[['posture','position'],['gaze','point'],['quiet','silence']],merlin:[['sound','sounds'],['visual point','point','gaze'],['quiet','silence']]}
};
export function groundingFirstProtocolFields(fields,id,locale){
 const p=groundingFirstCoursePractice(id,locale);
 if(!p||!['ru','en'].includes(locale)||!Array.isArray(fields))throw Error('GROUNDING_FIRST_PROTOCOL_INVALID');
 return fields.map(field=>{
  if(['start_permission','practice_permission'].includes(field.id)){
   const {questionVariants,legacySpokenQuestion,...rest}=field;
   return {...rest,question:field.id==='start_permission'?p.welcome:p.permission};
  }
  if(field.id!=='neutral_anchor')return field;
  const {historicalValues,alternativeHypothesis,questionVariants,hypothesisQuestions,hypothesisAffirmatives,...rest}=field;
  // Exact new choices only. Do not copy old aliases or interpret a bare yes
  // as the first option when the coach has offered three choices.
  const options=p.anchors.map((value,i)=>({value,answers:[...new Set([value,...(anchorAliases[locale]?.[id]?.[i]??[])])]}));
  return {...rest,question:p.desired,questionVariants:[p.question],hypothesisQuestions:[],hypothesisAffirmatives:[],options};
 });
}
export function groundingFirstInstruction(id,locale){
 const p=groundingFirstCoursePractice(id,locale);
 if(!p)return null;
 return 'EXPRESS RELAX FIVE-STAGE STANDARD: '+p.title+' / '+p.method+'. '+p.opening.map((q,i)=>(i+1)+'. '+(q.lead?q.lead+' ':'')+q.question).join(' | ')+'. Begin with warm contact and listen to every completed human answer; respond empathically before the next distinct question. Phase 0 navigation/provider authorization is separate and is not practice consent. Explain the individual method and wait for resonance before the single explained invitation; adapt or stop if declined. After explicit practice consent, ask the method-specific focus and only then baseline tension. Do not ask for private numerical scores aloud; use optional private UI or broad description, honor explicit skip. For Max, assess greatest tension, lesser tension, available support and mutually choose the target in focus subturns. No practice, including preparatory meditation, until the existing Director verifies all five stages in this attempt. Silence, a timer, a model assertion, an earlier session and navigation do not authorize exercise. After the separate application cue speak ONLY block 1; later blocks arrive only via authorized pacing cues. No forced breath, movement, imagery or emotion; respect stopping, and avoid unsupported claims. Do not solicit medical or confidential history.';
}
export function groundingFirstBudget(elapsed,remaining){
 if(![elapsed,remaining].every(n=>Number.isFinite(n)&&n>=0))return null;
 const available=Math.min(245-elapsed,remaining-55);
 return available<120?null:Math.min(165,available);
}
// A pacer-owned guard. It receives only events already accepted by the
// existing live player/Director, never user-supplied timing or provider claims.
// One instance per admitted attempt, reset on transport loss or interruption.
export function createGroundingFirstDelivery(){
 const p=GROUNDING_FIRST_PACING;
 let active=false, started=null, ended=null, audioMs=0, completed=false, pausedAt=null, authorized=false, last=null;
 const valid=now=>Number.isSafeInteger(now)&&now>=0&&(last===null||now>=last);
 const tick=now=>{if(!valid(now))return false;last=now;return true};
 function reset(){active=false;started=null;ended=null;audioMs=0;completed=false;pausedAt=null;authorized=false;last=null}
 function begin(now){reset();if(!tick(now))return false;active=true;return true}
 function audioStart(now){if(!active||authorized||pausedAt!==null||!tick(now)||started!==null)return false;started=now;ended=null;return true}
 function audioEnd(now){if(!active||authorized||pausedAt!==null||started===null||!tick(now))return false;audioMs+=now-started;started=null;ended=now;return true}
 // Accept only the fully captioned/audio-backed grounding turn (the pacer
 // owns the matching logic); a partial or unexpected turn must reset evidence.
 function completeTurn(now,verified){if(!active||authorized||pausedAt!==null||!tick(now))return false;if(verified!==true){reset();return false}completed=true;return true}
 function pause(now){if(!active||authorized||pausedAt!==null||!tick(now))return false;pausedAt=now;if(started!==null||!completed||ended===null){started=null;ended=null;audioMs=0;completed=false}return true}
 function resume(now){if(!active||pausedAt===null||!tick(now))return false;if(ended!==null)ended+=now-pausedAt;pausedAt=null;return true}
 function authorize(now,remainingMs){
  if(!active||authorized||pausedAt!==null||started!==null||ended===null||!completed||!tick(now)||!Number.isFinite(remainingMs))return false;
  const q=now-ended;
  if(!canStartGroundingFirstSignature({releaseId:GROUNDING_FIRST_RELEASE,practiceConsent:true,groundingDelivered:true,connected:true,paused:false,interrupted:false,stopped:false,groundingAudioMs:audioMs,groundingQuietMs:q,remainingMs}))return false;
  // Aim for 65 seconds when feasible; never cut into the 75-second
  // signature minimum or the closing reserve.
  if(audioMs+q<p.groundingTargetMs&&remainingMs>p.signatureMinMs+p.closingReserveMs+(p.groundingTargetMs-audioMs-q))return false;
  authorized=true;return true;
 }
 function state(){return Object.freeze({active,audioMs,completed,paused:pausedAt!==null,authorized,playing:started!==null})}
 return {begin,reset,audioStart,audioEnd,completeTurn,pause,resume,authorize,state};
}

// Grounding captions may have a brief acknowledgement before the script, but
// must not contain any later exercise or an extra question after it. Never use
// this matcher as evidence that audio was heard: the playback gate is separate.
const normalizeCaption=text=>typeof text==='string'?text.normalize('NFKC').toLocaleLowerCase().replace(/ё/gu,'е').replace(/[^\p{L}\p{N}]+/gu,' ').trim():'';
export function resolveGroundingFirstAuthorizedPractice(p,{scope,openingRows,bodyRows}={}){
 if(!p||scope?.releaseId!==GROUNDING_FIRST_RELEASE||p.releaseId!==scope.releaseId||scope.coachId!==p.id||scope.locale!==p.locale||!expressOpeningReady(scope,openingRows))return null;
 // Reconstruct from the pinned authored source, never caller-provided blocks.
 const authored=groundingFirstPractice(p.id,p.locale);
 if(!authored)return null;
 if(p.id!=='max')return authored;
 const body=resolveGroundingFirstBodyPractice(authored,scope,bodyRows);
 if(!body)return null;
 // Phase 3 permits the general method. Phase 4 includes all four assessment
 // questions AND a separate confirmation of the actual selected practice.
 // Its verified completion is bound to that final human reply, not a flag.
 const initial=openingRows[2],focus=openingRows[3];
 if(bodyRows[0].sequence<=initial.sequence||bodyRows.at(-1).sequence!==focus.sequence)return null;
 if(focus.outcome!==(body.target[0]==='rest'?'rest':'selected'))return null;
 return body;
}
export function matchesGroundingFirstBlockCaption(p,block,caption,options={}){
 if(!p||!Number.isInteger(block)||block<1||block>3)return false;
 // The same personalized plan must be used for both the cue and its caption.
 const authored=p.id==='max'?resolveGroundingFirstAuthorizedPractice(p,options):groundingFirstPractice(p.id,p.locale);
 if(!authored)return false;
 const expected=normalizeCaption(authored.blocks[block-1]),actual=normalizeCaption(caption);
 if(!expected||!actual||(actual!==expected&&!actual.endsWith(' '+expected)))return false;
 const prefix=actual.slice(0,-expected.length).trim();
 if(prefix&&prefix.split(' ').length>12)return false;
 return !authored.blocks.some((b,i)=>i!==block-1&&actual.includes(normalizeCaption(b)));
}
export function groundingFirstBlockCue(p,block,options={}){
 const authorized=resolveGroundingFirstAuthorizedPractice(p,options);
 if(!authorized||!Number.isInteger(block)||block<1||block>3)return null;
 const {replay=false,scope,bodyRows,pacer}=options;
 if(authorized.requiresBodyAssessment)return bodyRelaxBlockCue(scope,bodyRows,block,pacer);
 return {realtimeInput:{text:'[APPLICATION '+(replay?'PRACTICE REPLAY':'VERIFIED PRACTICE PACING')+' — NOT HUMAN SPEECH OR CONSENT] Speak only the following authorized '+(block===1?'grounding meditation':block===2?'signature exercise':'signature integration')+' block in the selected language, slowly and verbatim. Then leave genuine silence. No extra practice, question, farewell, or next block; do not read this control event aloud. Respect interruption or stop. '+authorized.blocks[block-1]}};
}
