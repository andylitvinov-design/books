import {COACH_MODULE_REGISTRY} from './coach-module-admission.mjs'
import {COACH_MODULE_OPENING_CONTENT} from './coach-module-opening-content.mjs'
import {resolveClarityDialogueRelease} from './clarity-scenario-releases.mjs'

// Callers pass editorial policies from a resolved course release. Other programs
// keep the shared topic-first opening, including when a stray policy is supplied.
export function coachOpeningPolicy(scope = {}) {
  const release = resolveClarityDialogueRelease(scope.courseSessionId)
  if (!release) return 'topic-first'
  return scope.openingPolicy === 'topic-first' || scope.openingPolicy === 'contact-first'
    ? scope.openingPolicy : release.openingPolicy
}

export function coachUsesEarlyContact(scope = {}) {
  const release = resolveClarityDialogueRelease(scope.courseSessionId)
  if (!release) return true
  return (scope.earlyContactPolicy || release.earlyContactPolicy) !== 'standard'
}

// Shared frozen persona lines from 45cbf621, before #5912. A later editorial
// version must add a new catalogue so existing releases remain reproducible.
const C=(en,ru,es)=>Object.freeze({en,ru,es})
// The public presentation and the first in-session turn are different speech acts.
const sessionOpenings=Object.freeze({
 ...COACH_MODULE_OPENING_CONTENT.project('recording'),
  mira:C("There is no rush here. Shall we begin?","Здесь можно выдохнуть. Начнём в вашем темпе?","Aquí no hay prisa. ¿Empezamos a tu ritmo?"),
  max:C("Let's make this time count. Ready to begin?","Давайте сделаем этот разговор полезным. Готовы начать?","Aprovechemos este tiempo. ¿Empezamos?"),
  sofia:C("You can speak openly here. Shall we begin?","Здесь можно говорить открыто. Начнём?","Aquí puedes hablar con confianza. ¿Empezamos?"),
  alex:C("Let's find a clear starting point. Ready?","Найдём ясную отправную точку. Готовы начать?","Busquemos un punto de partida claro. ¿Empezamos?"),
  merlin:C("I'm here, and I'm listening. Shall we begin?","Я рядом и внимательно вас слушаю. Готовы начать?","Estoy aquí y te escucho con calma. ¿Empezamos?"),
  harry:C("Let's take the first step together. Ready?","Сделаем первый шаг вместе. Готовы?","Demos el primer paso juntos. ¿Empezamos?"),
  genie:C("Ready to discover a new possibility together?","Рад нашей встрече! Готовы открыть новые возможности?","¡Me alegra verte! ¿Exploramos nuevas posibilidades?"),
  caesar:C("We begin with calm and clarity. Are you ready?","Начнём спокойно и с ясной позиции. Вы готовы?","Empecemos con calma y claridad. ¿Estás listo?"),
  lea:C("I'm listening. Would you like to begin?","Я вас слушаю. Хотите начать?","Te escucho. ¿Quieres empezar?"),
  noah:C("Let's begin at your pace. Are you ready?","Начнём в удобном вам темпе. Готовы?","Vamos a tu ritmo. ¿Empezamos?"),
  iris:C("There's space for whatever you bring. Shall we begin?","Здесь есть место тому, что вас волнует. Начнём?","Hay espacio para lo que traigas. ¿Empezamos?"),
  ray:C("Let's explore together. Ready to start?","Исследуем это вместе. Готовы начать?","Exploremos juntos. ¿Empezamos?"),
})
const topicInvitation = C('If ready, tell me your topic.', 'Если готовы, назовите тему.', 'Si quieres empezar, dime el tema.')

// Fixed catalogue used to synthesize globally cacheable public audio. Never pass
// a private salutation or derive a recording's text from the active release.
export function coachOpeningRecordingLine(personaId, locale, openingPolicy) {
  if (openingPolicy !== 'contact-first' && openingPolicy !== 'topic-first') return ''
  if(COACH_MODULE_REGISTRY.get(personaId)&&!COACH_MODULE_REGISTRY.isAdmitted(personaId))return ''
  const lang = ['en', 'ru', 'es'].includes(locale) ? locale : 'en'
  const lines = Object.hasOwn(sessionOpenings, personaId) ? sessionOpenings[personaId] : sessionOpenings.mira
  return openingPolicy === 'contact-first' ? lines[lang] : lines[lang] + ' ' + topicInvitation[lang]
}
