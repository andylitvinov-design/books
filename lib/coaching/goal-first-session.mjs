// Achieve My Goal, G1 "Find Your Goal", methodology v1.0 (27 November 2026).
// These windows describe active conversation minutes. Field values come from the client's answers.
export const GOAL_FIRST_VERSION = 'hh-goal-g1-v1-20261129'

const translations = (en, ru, es) => ({ en, ru, es })
const field = (key, label, question) => ({ id: 'G1.' + key, label, question })

const stages = [
  {
    id: 'contact', start: 0, end: 2,
    label: translations('Contact', 'Контакт', 'Contacto'),
    instruction: 'Invite the client to name their focus and what they want from this conversation. Check any goal card or earlier context with their permission.',
    fields: [
      field('focus', translations('Focus for today', 'Тема встречи', 'Tema de hoy'),
        translations('What would you like to work on today?', 'С чем хотите поработать сегодня?', '¿En qué te gustaría trabajar hoy?')),
      field('session_intent', translations('Desired outcome of this conversation', 'Желаемый итог разговора', 'Resultado deseado de esta conversación'),
        translations('What would make this conversation useful for you?', 'Что было бы для вас полезным итогом разговора?', '¿Qué te gustaría llevarte de esta conversación?'))
    ]
  },
  {
    id: 'situation', start: 2, end: 5,
    label: translations('Current reality', 'Реальность', 'Situación actual'),
    instruction: 'Explore the current situation and one specific example from the client’s experience.',
    fields: [
      field('baseline', translations('Starting point', 'Исходная ситуация', 'Punto de partida'),
        translations('What is happening for you right now?', 'Что происходит сейчас?', '¿Qué está pasando ahora mismo?')),
      field('baseline_evidence', translations('A concrete example', 'Конкретный пример', 'Un ejemplo concreto'),
        translations('What is one example of this from your life?', 'На каком конкретном примере это заметно?', '¿Qué ejemplo concreto de tu vida lo ilustra?'))
    ]
  },
  {
    id: 'method', start: 5, end: 9,
    label: translations('Life area and meaning', 'Сфера и смысл', 'Ámbito de vida y sentido'),
    instruction: 'Explore the life area, a personally meaningful direction of growth and the underlying need. Use the client’s own words.',
    fields: [
      field('life_area', translations('Life area', 'Сфера жизни', 'Ámbito de vida'),
        translations('Which area of your life does this affect?', 'Какую сферу вашей жизни это затрагивает?', '¿A qué ámbito de tu vida afecta esto?')),
      field('inner_vector', translations('Personal growth direction', 'Направление внутреннего развития', 'Dirección de crecimiento personal'),
        translations('What would you like to develop in yourself through this?', 'Что вам хотелось бы развить в себе благодаря этому?', '¿Qué te gustaría desarrollar en ti a través de esto?')),
      field('need', translations('Underlying need', 'Личная потребность', 'Necesidad personal'),
        translations('What personal need is behind this?', 'Какая ваша потребность за этим стоит?', '¿Qué necesidad tuya hay detrás de esto?'))
    ]
  },
  {
    id: 'insight', start: 9, end: 13,
    label: translations('Goal', 'Цель', 'Meta'),
    instruction: 'Invite one goal in the client’s own words, an observable sign of success and a time horizon. Leave unresolved details open.',
    fields: [
      field('goal_statement', translations('Goal in your words', 'Цель своими словами', 'Meta en tus palabras'),
        translations('What would you like to happen instead?', 'Что вы хотите получить вместо нынешней ситуации?', '¿Qué te gustaría que pasara en lugar de lo que ocurre ahora?')),
      field('success_criterion', translations('Observable sign of success', 'Наблюдаемый критерий успеха', 'Señal observable de éxito'),
        translations('How will you know you have reached that goal?', 'Как вы узнаете, что достигли этой цели?', '¿Cómo sabrás que has alcanzado esa meta?')),
      field('horizon', translations('Goal time horizon', 'Срок цели', 'Plazo de la meta'),
        translations('By when would you like to see that result?', 'К какому сроку вы хотели бы увидеть этот результат?', '¿Para cuándo te gustaría ver ese resultado?'))
    ]
  },
  {
    id: 'support', start: 13, end: 17,
    label: translations('First step', 'Первый шаг', 'Primer paso'),
    instruction: 'Clarify what is within the client’s control. Invite a realistic action in the next 24–48 hours and let them choose when or under what conditions to take it.',
    fields: [
      field('controllable_scope', translations('What is within your control', 'Что зависит от вас', 'Lo que depende de ti'),
        translations('Which part of this is within your control?', 'Что в этой ситуации зависит от вас?', '¿Qué parte de esta situación depende de ti?')),
      field('action', translations('First action', 'Первое действие', 'Primera acción'),
        translations('What could you realistically do in the next 24–48 hours?', 'Какой шаг вам реально сделать в ближайшие 24–48 часов?', '¿Qué paso podrías dar en las próximas 24–48 horas?')),
      field('action_due', translations('When to take the first step', 'Когда сделать первый шаг', 'Cuándo dar el primer paso'),
        translations('When would it work for you to take that step?', 'Когда вам будет удобно сделать этот шаг?', '¿Cuándo te vendría bien dar ese paso?'))
    ]
  },
  {
    id: 'integration', start: 17, end: 20,
    label: translations('Review', 'Сверка', 'Revisión'),
    instruction: 'Reflect the client’s stated goal and first step when available, invite corrections, and record their own status: chosen, exploring or deferred. Keep an unchosen goal open; document how the client wants to clarify it. Do not introduce a new topic.',
    fields: [
      field('reviewed_summary', translations('Reviewed summary', 'Сверенный итог', 'Resumen revisado'),
        translations('How would you put today’s takeaway in your own words?', 'Как бы вы своими словами подвели итог нашей встречи?', '¿Cómo resumirías lo que te llevas de esta conversación con tus propias palabras?')),
      field('goal_status', translations('Goal status', 'Статус выбора цели', 'Estado de la elección de la meta'),
        translations('Where do you stand on this goal now?', 'Как вы сейчас описали бы своё решение по поводу этой цели?', '¿En qué punto estás ahora con la elección de esta meta?'))
    ]
  }
]

export function goalFirstStages(locale = 'en') {
  const language = locale === 'ru' || locale === 'es' ? locale : 'en'
  return stages.map(({ id, label, start, end, instruction, fields }) => ({
    id, label: label[language], start, end, instruction,
    fields: fields.map(field => ({
      id: field.id, label: field.label[language], question: field.question[language], progressStage: id
    }))
  }))
}
