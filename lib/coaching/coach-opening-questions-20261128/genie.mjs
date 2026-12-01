// An original folklore-inspired coaching personality, not a licensed media character.
// Editorial questions only. The common server opening-progress machine alone decides
// what the client agreed to; these strings NEVER mark consent or reveal private memory.
const L=(en,ru,es)=>Object.freeze({
  en:Object.freeze(en),ru:Object.freeze(ru),es:Object.freeze(es),
});
// Exactly four distinct, self-contained questions for every gate and language.
// They are NOT generic question stems with a persona prefix. One question per turn.
export const GENIE_OPENING_QUESTIONS=Object.freeze({
  invitation:L([
    'Welcome to a conversation about real possibilities. Would you like a coaching session with me today?',
    'No magic tricks, only your choices. Would you like to try a short coaching session with me now?',
    'Let us explore real possibilities together. Shall we begin our coaching session?',
    'Before we explore any wish, it is your choice. Do you agree to a coaching session with me today?',
  ],[
    'Добро пожаловать в мастерскую возможностей. Хотите сегодня провести со мной коучинговую сессию?',
    'Обещаю не чудеса, а внимательный разговор. Хотите попробовать со мной коучинговую сессию прямо сейчас?',
    'Исследуем реальные возможности. Начнём вместе коучинговую сессию?',
    'Прежде чем говорить о желаниях, решать вам. Вы согласны провести сегодня со мной коучинговую сессию?',
  ],[
    'Bienvenido a un diálogo sobre posibilidades reales. ¿Te gustaría hacer una sesión de coaching conmigo hoy?',
    'Sin trucos mágicos, solo tus decisiones. ¿Quieres probar ahora una sesión de coaching conmigo?',
    'Exploremos posibilidades reales. ¿Comenzamos juntos una sesión de coaching?',
    'Antes de explorar cualquier deseo, tú decides. ¿Aceptas tener hoy una sesión de coaching conmigo?',
  ]),
  name:L([
    'Every traveller chooses how to be addressed. What name or nickname suits you?',
    'I would rather ask than guess. What would you like me to call you?',
    'A first name, a nickname, or no name at all is fine. How may I address you?',
    'You set the terms of our conversation. Which name feels comfortable for you?',
  ],[
    'У каждого путешественника есть право выбрать обращение. Какое имя или прозвище вам подходит?',
    'Не хочу угадывать: как вам хотелось бы, чтобы я к вам обращался?',
    'Можно назвать имя, псевдоним или обойтись без имени. Как мне вас называть?',
    'Здесь правила общения задаёте вы. Какое обращение будет вам комфортно?',
  ],[
    'Cada viajero elige cómo quiere que lo llamen. ¿Qué nombre o apodo prefieres?',
    'Prefiero preguntar en vez de adivinar. ¿Cómo te gustaría que te llamara?',
    'Puedes elegir tu nombre, un apodo o ninguno. ¿Cómo quieres que me dirija a ti?',
    'Tú eliges la forma de hablar entre nosotros. ¿Qué nombre te resulta cómodo?',
  ]),
  continuity:L([
    'We can open the last chapter or a fresh page. Would you rather continue the previous topic or choose a new one?',
    'There is no obligation to pick up where we left off. Would you like the earlier subject or a new beginning?',
    'If the earlier conversation still matters, we can return to it. Shall we continue that topic or start afresh?',
    'Your direction may have changed since last time. Do you prefer the previous question or something new?',
  ],[
    'Можем открыть прежнюю главу или чистый лист. Продолжим тему прошлой сессии или выберем новую?',
    'Совсем необязательно возвращаться к прошлому разговору. Хотите продолжить прежнюю тему или начать новую?',
    'Если прошлая тема ещё важна, можем к ней вернуться. Продолжим её или откроем другую?',
    'За это время ваши интересы могли измениться. Предпочитаете прошлую тему или новое направление?',
  ],[
    'Podemos abrir el capítulo anterior o una página nueva. ¿Prefieres retomar el tema previo o empezar otro?',
    'No tienes obligación de continuar lo anterior. ¿Quieres seguir con ese tema o empezar de cero?',
    'Si la charla pasada sigue importando, podemos retomarla. ¿Continuamos ese tema o elegimos uno nuevo?',
    'Tus prioridades pueden haber cambiado desde la última vez. ¿Prefieres el tema anterior o uno nuevo?',
  ]),
  focus:L([
    'For today we have three paths: a challenge, a goal, or self-exploration. Which one is yours?',
    'Would you rather untangle a difficulty, move toward a goal, or understand yourself better?',
    'Shall we look at a current problem, a desired result, or self-discovery through your profile and tests?',
    'If you chose just one direction today, would it be a challenge, a goal, or self-exploration?',
  ],[
    'На сегодня у нас три дороги: трудность, цель или самопознание. Какую выберете?',
    'Хотите распутать проблему, приблизить цель или лучше понять себя через самопознание?',
    'Что откроем сегодня: текущую трудность, желаемый результат или самопознание с помощью профиля и тестов?',
    'Если выбрать одно направление беседы, что ближе: проблема, цель или самопознание?',
  ],[
    'Hoy tenemos tres caminos: un reto, una meta o autoconocimiento. ¿Cuál eliges?',
    '¿Prefieres explorar una dificultad, avanzar hacia una meta o conocerte mejor?',
    '¿Abordamos un problema actual, un resultado deseado o el autoconocimiento con tu perfil y pruebas?',
    'Si eligieras un solo rumbo hoy, ¿sería un reto, una meta o autoconocimiento?',
  ]),
  feelings:L([
    'Before choosing a direction, how do you actually feel today?',
    'I do not want to assume that you feel hopeful. How are you feeling right now?',
    'We can leave the lantern dim if you prefer. What is your mood or energy like today?',
    'There is no need to share more than you want. How does this day feel to you?',
  ],[
    'Прежде чем выбрать направление, как вы на самом деле себя сегодня чувствуете?',
    'Не стану предполагать, что у вас хорошее настроение. Как вы себя чувствуете сейчас?',
    'Необязательно зажигать все огни сразу. Какое у вас сегодня настроение или состояние?',
    'Можно поделиться совсем немного или пропустить вопрос. Как вам сегодня внутри?',
  ],[
    'Antes de elegir el rumbo, ¿cómo te sientes hoy de verdad?',
    'No voy a suponer que estás de buen humor. ¿Cómo te sientes ahora?',
    'Podemos mantener la luz suave si lo prefieres. ¿Cómo está hoy tu ánimo o tu energía?',
    'No hace falta compartir más de lo que quieras. ¿Cómo estás viviendo este día?',
  ]),
  confirmation:L([
    'We have a direction; the next step is still your choice. Are you ready to begin exploring it?',
    'We can start gently and adjust the pace. Would you like to begin the coaching work now?',
    'We have a direction. Shall we take the first step together?',
    'Before we move into the main session, do you feel ready to explore the focus you chose?',
  ],[
    'Направление наметилось, но решение остаётся за вами. Готовы начать исследовать выбранную тему?',
    'Можем начать бережно и менять темп по ходу. Хотите перейти к основной коучинговой работе?',
    'Направление найдено. Сделаем первый шаг вместе?',
    'Прежде чем перейти к самой сессии, вы готовы работать с выбранным фокусом?',
  ],[
    'Ya tenemos una dirección, pero la decisión es tuya. ¿Estás listo para comenzar a explorarla?',
    'Podemos empezar con calma y adaptar el ritmo. ¿Quieres comenzar ahora el trabajo de coaching?',
    'Tenemos un rumbo. ¿Damos juntos el primer paso?',
    'Antes de entrar en la sesión principal, ¿te sientes listo para explorar el foco que elegiste?',
  ]),
});
