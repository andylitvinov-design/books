import {STAGES} from './app/daybook-stages.mjs'
import {GOAL_V2_GROUP,GOAL_V2_WEEKS} from './coaching/my-goal-v2.mjs'
// Stage art IDs remain presentation-only; session identities and copy are v2.
const COPY={
 en:{heading:'8 stages to my goal',subtitle:'From vision to self-realization.',week:'Session',practice:'In this session',result:'Your takeaway',benefits:'What you’ll gain',benefitsList:[['Clarity & direction','Choose a meaningful goal'],['Personal power','Discover your inner resources'],['Real-world action','Create concrete change'],['New horizons','Review outer and inner progress']]},
 ru:{heading:'8 этапов к моей цели',subtitle:'От видения к самореализации.',week:'Сессия',practice:'На этом занятии',result:'Ваш итог',benefits:'Что даст программа',benefitsList:[['Ясность и направление','Выбрать осмысленную цель'],['Личная сила','Раскрыть внутренние ресурсы'],['Действия','Создавать реальные изменения'],['Новые горизонты','Оценить внешний и внутренний прогресс']]},
 es:{heading:'8 etapas hacia mi meta',subtitle:'De la visión a la autorrealización.',week:'Sesión',practice:'En esta sesión',result:'Tu resultado',benefits:'Qué conseguirás',benefitsList:[['Claridad y dirección','Elegir una meta significativa'],['Poder personal','Descubrir tus recursos internos'],['Acción real','Crear cambios concretos'],['Nuevos horizontes','Revisar el progreso externo e interno']]}
};
// Landing methodology accents; optional specialist services are not AI treatment or included access.
const METHODS={
  "en": [
    "Systemic constellation-inspired mapping and goal/perspective assessment: explore your situation, possible directions and starting point.",
    "Resource mapping and first action; optional homeopathy consultation with a practitioner. Homeopathy has no reliable evidence of effectiveness for treating health conditions.",
    "Explore inner conflicts through parts-based reflection; optional psycho-homeopathy and parts-oriented hypnotherapy with a qualified professional, not an AI treatment.",
    "Business constellation-inspired mapping: explore the goal, people, resources, barriers and decisions, then choose a practical strategy.",
    "Archetypal coaching and guided imagery: explore talents, values and personal meaning through symbolic reflection.",
    "Systemic mapping of external resources and alliances: identify partners, opportunities and possible ways to expand.",
    "Archetypal mandala as a symbolic reflection exercise and rehearsal of self-expression: translate personal style into a concrete creation or action.",
    "Repeat goal and perspective assessment; review actual results and inner changes, then identify a new direction and next action."
  ],
  "ru": [
    "Системные расстановки (исследовательская карта) и диагностика целей и перспектив: исследуем ситуацию, возможные направления и точку отсчёта.",
    "Карта ресурсов и первый шаг; по желанию — консультация специалиста по гомеопатии. Надёжных доказательств эффективности гомеопатии для лечения заболеваний нет.",
    "Работа с внутренними конфликтами через исследование субличностей; по желанию — психогомеопатия и гипнотерапия субличностей с профильным специалистом, а не лечение с помощью ИИ.",
    "Бизнес-расстановка (системная карта): исследуем цель, людей, ресурсы, препятствия и решения, формируем практическую стратегию.",
    "Архетипический коучинг и направленная работа с образами: исследуем таланты, ценности и личный смысл через символические образы.",
    "Системная карта внешних ресурсов и союзников: определяем партнёров, возможности и способы расширения.",
    "Архетипическая мандала как символическая практика и репетиция самовыражения: воплощаем индивидуальный стиль в конкретном действии или проекте.",
    "Повторная диагностика целей и перспектив: сравниваем реальные результаты и внутренние изменения, определяем новый горизонт и следующий шаг."
  ],
  "es": [
    "Mapa inspirado en constelaciones sistémicas y evaluación de metas y perspectivas: explorar la situación, las direcciones posibles y el punto de partida.",
    "Mapa de recursos y primera acción; consulta opcional de homeopatía con un profesional. No hay pruebas fiables de que la homeopatía sea eficaz para tratar enfermedades.",
    "Exploración de conflictos internos mediante reflexión sobre subpersonalidades; psicohomeopatía e hipnoterapia de subpersonalidades opcionales con un profesional cualificado, no como tratamiento por IA.",
    "Mapa inspirado en constelaciones empresariales: explorar la meta, las personas, los recursos, los obstáculos y las decisiones para definir una estrategia práctica.",
    "Coaching arquetípico e imaginación guiada: explorar talentos, valores y sentido personal mediante reflexión simbólica.",
    "Mapa sistémico de recursos externos y alianzas: identificar colaboradores, oportunidades y vías de expansión.",
    "Mandala arquetípico como ejercicio de reflexión simbólica y ensayo de expresión personal: llevar el estilo propio a una creación o acción concreta.",
    "Reevaluación de metas y perspectivas: comparar resultados reales y cambios internos, identificar un nuevo horizonte y el siguiente paso."
  ]
};
const METHOD_LABEL={"en":"Methods","ru":"Инструменты","es":"Métodos"};
// Optional bonus themes; no automatic treatment, entitlement or promised supernatural effect.
const SUPPORT_EXTRAS={
  "ru": {
    "phases": [
      "Часть 1. Ресурс перемен",
      "Часть 2. Ускорение перемен"
    ],
    "label": "Бонус сессии",
    "bonus": [
      "Системная расстановка и даосская подсказка для выбора направления и исследования перспектив.",
      "Ресурсная системная расстановка и даосская подсказка для выбора опоры и первого шага.",
      "По желанию — консультация специалиста по гипнотерапии и гомеопатии в контексте работы с личностными ресурсами. Без автоматического назначения препаратов.",
      "По желанию — гипнотерапия со специалистом и консультация по гомеопатии в контексте выбранных изменений. Эффективность гомеопатии для усиления ресурсов личности не доказана.",
      "Личная мандала или талисман как символическое напоминание о своих талантах и внутренней силе.",
      "Личная мандала или талисман как символический ориентир для расширения возможностей и привлечения поддержки.",
      "Работа с артефактами и архетипами богов как символическими образами индивидуальности и самореализации.",
      "Работа с артефактами и архетипами богов как символическими ориентирами для следующего цикла развития."
    ]
  },
  "en": {
    "phases": [
      "Part 1. Resources for Change",
      "Part 2. Accelerating Change"
    ],
    "label": "Session bonus",
    "bonus": [
      "Systemic constellation reflection and a Taoist-inspired prompt for exploring direction and perspectives.",
      "Resource-focused systemic constellation reflection and a Taoist-inspired prompt for choosing support and a first step.",
      "Optional specialist consultation on hypnotherapy and homeopathy in the context of personal resources. No automatic remedy prescriptions.",
      "Optional hypnotherapy and homeopathy consultation with a specialist in the context of planned changes. Homeopathy is not proven to strengthen personal resources.",
      "A personal mandala or talisman as a symbolic reminder of your talents and inner strengths.",
      "A personal mandala or talisman as a symbolic reminder to explore opportunities and seek support.",
      "Reflect on artifacts and archetypes of deities as symbols of individuality and self-realization.",
      "Reflect on artifacts and archetypes of deities as symbolic guides for the next cycle of growth."
    ]
  },
  "es": {
    "phases": [
      "Parte 1. Recursos para el cambio",
      "Parte 2. Aceleración del cambio"
    ],
    "label": "Bono de la sesión",
    "bonus": [
      "Reflexión mediante constelaciones sistémicas y una sugerencia inspirada en el taoísmo para explorar la dirección y las perspectivas.",
      "Reflexión mediante constelaciones sistémicas centradas en recursos y una sugerencia taoísta para elegir apoyo y un primer paso.",
      "Consulta opcional con un especialista sobre hipnoterapia y homeopatía en el contexto de los recursos personales. Sin prescripción automática de preparados.",
      "Hipnoterapia y consulta homeopática opcionales con un especialista en el contexto de los cambios previstos. No se ha demostrado que la homeopatía fortalezca los recursos personales.",
      "Mandala personal o talismán como recordatorio simbólico de los talentos y fortalezas interiores.",
      "Mandala personal o talismán como recordatorio simbólico para explorar oportunidades y buscar apoyo.",
      "Reflexión con artefactos y arquetipos de deidades como símbolos de individualidad y autorrealización.",
      "Reflexión con artefactos y arquetipos de deidades como referencias simbólicas para el siguiente ciclo de desarrollo."
    ]
  }
};
export function getGoalLanding(locale='en'){
 const lang=Object.hasOwn(COPY,locale)?locale:'en',t=COPY[lang];
 return {...t,lessons:GOAL_V2_GROUP.sessions.map((s,i)=>({id:STAGES[i]?.id??'review',sessionId:s.id,number:s.number,title:s.title[lang],phase:SUPPORT_EXTRAS[lang].phases[i<4?0:1],methods:METHODS[lang][i],bonus:SUPPORT_EXTRAS[lang].bonus[i],methodLabel:METHOD_LABEL[lang],bonusLabel:SUPPORT_EXTRAS[lang].label,subtitle:`${SUPPORT_EXTRAS[lang].phases[i<4?0:1]}. ${s.description[lang]}. ${METHOD_LABEL[lang]}: ${METHODS[lang][i]} ${SUPPORT_EXTRAS[lang].label}: ${SUPPORT_EXTRAS[lang].bonus[i]}`,points:GOAL_V2_WEEKS[i].steps.map(p=>p.title[lang]),outcome:s.outcome[lang]}))};
}
