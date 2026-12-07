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

// 2026-12-07: practitioner-led Egyptian New Year offer. Presentation only;
// preserve the immutable self-guided goal sessions, IDs and stored progress.
export const EGYPTIAN_GOAL_REGISTRATION = 'https://t.me/AndyTherapist';
const EGYPTIAN_GOAL_COPY = {
  "ru": {
    "compact": {
      "title": "Достижение цели",
      "tagline": "Архетипический коучинг в Египетской традиции",
      "intro": "У вас есть цель? Хотите к ней приблизиться? Под Новый год поработаем с вашей целью: восемь личных разборов, групповые практики и инструменты поддержки.",
      "register": "Зарегистрироваться в Telegram",
      "start": "Начать самостоятельную практику",
      "details": "Методология работы",
      "progress": "Самостоятельная практика в личном кабинете",
      "progressNote": "Дополнительно можно создать цель и отслеживать собственные шаги в дневнике.",
      "benefits": [
        "Ясность",
        "Энергия",
        "План действий",
        "Новые возможности"
      ]
    },
    "heading": "8 сессий достижения цели",
    "subtitle": "От анализа цели к самореализации и новым горизонтам.",
    "channelLabel": "Практика с Каналом",
    "bonusLabel": "Бонус · инструмент поддержки",
    "methodIntro": "В рамках архетипического коучинга я работаю лично с каждым участником. Каждая сессия включает три части.",
    "methodology": [
      [
        "Личная диагностика и разбор",
        "Понимаем, что делать: анализируем ситуацию, ресурсы и следующие шаги."
      ],
      [
        "Практика с Каналом",
        "Групповая инициация и архетипическая практика для настройки на выбранные качества и поддержки действий."
      ],
      [
        "Бонус сессии",
        "Дополнительная поддержка цели с помощью инструмента конкретной сессии."
      ]
    ],
    "packageTitle": "Что вы получаете",
    "package": [
      [
        "8",
        "сессий личных разборов"
      ],
      [
        "8",
        "групповых инициаций и практик работы с Каналами Богов"
      ],
      [
        "4",
        "личных мандалы / талисмана"
      ]
    ],
    "notice": "Инициации, каналы, артефакты и ритуалы относятся к авторской духовной и символической практике; они не гарантируют внешних результатов. Гомеопатия не имеет надёжных доказательств эффективности для лечения заболеваний или укрепления личных ресурсов. Консультации по ней добровольны, не заменяют медицинскую помощь; на курсе нет автоматического назначения препаратов.",
    "finalTitle": "Готовы приблизиться к своей цели?",
    "finalLead": "Расскажите о своей цели Андрею и уточните условия участия в новогодней программе.",
    "rows": [
      [
        "Разбор цели",
        "Вектор цели, перспективы и возможности",
        "Канал Исиды — изысканные решения",
        "Системные расстановки и персональный разбор.",
        [
          "Анализ вектора и перспектив цели",
          "Исследование путей, возможностей и ресурсов",
          "Определение направления и пути"
        ],
        "Ясный вектор и выбранный путь."
      ],
      [
        "Первый шаг",
        "Рост ресурсов и внутренней мотивации",
        "Канал Осириса — триумф возрождения",
        "Анализ личных ресурсов и ограничений через модель У-Син; по желанию — консультация специалиста по гомеопатии.",
        [
          "Разбор навыков и доступных ресурсов",
          "Исследование внутренней энергии и мотивации",
          "Определение ключевых первых шагов"
        ],
        "Карта опор и конкретный первый шаг."
      ],
      [
        "Снятие ступора",
        "Работа с ограничениями и движением",
        "Канал Тефнут — питание Жизни",
        "По желанию — консультация по подходу психогомеопатии в контексте исследования внутренних блоков.",
        [
          "Разбор внутренних блоков, страхов и ограничений",
          "Поиск способов преодолеть ступор и возобновить действия",
          "Расширение сети контактов"
        ],
        "Посильные действия и новые контакты."
      ],
      [
        "Стратегия трансформации",
        "Порядок перемен и план-программа",
        "Канал Маат — закон и порядок",
        "Даосские талисманы как символические ориентиры порядка перемен.",
        [
          "Определение путей достижения цели",
          "Выбор последовательности и алгоритмов действий",
          "Составление конкретной план-программы"
        ],
        "План действий и критерии проверки прогресса."
      ],
      [
        "Личная сила и уникальность",
        "Позиционирование и проявление идеи",
        "Канал Хатхор — материя мира",
        "Сефиротические мандалы.",
        [
          "Исследование личных сильных сторон",
          "Формулирование своего позиционирования",
          "Донесение идеи и позиции в мир"
        ],
        "Ясная позиция и способы её выразить."
      ],
      [
        "Расширение и масштаб",
        "Дополнительные ресурсы и возможности",
        "Канал Амун Ра — сила Источника",
        "Сефиротические мандалы и сефиротические ритуалы.",
        [
          "Поиск дополнительных возможностей",
          "Определение людей и ресурсов для поддержки",
          "Выбор реалистичного направления масштабирования"
        ],
        "Карта возможностей, связей и ресурсов."
      ],
      [
        "Индивидуальность и самореализация",
        "Брендинг и лидерская позиция",
        "Канал Гора — безупречность победы",
        "Работа с Артефактами: Предметы Силы и Места Силы.",
        [
          "Прояснение уникального личного бренда",
          "Развитие лидерской позиции",
          "Определение необходимых изменений и результатов"
        ],
        "План проявления индивидуальности и лидерства."
      ],
      [
        "Новые горизонты",
        "Закрепление результата и следующий уровень",
        "Канал Тота — безграничность возможностей",
        "Символические ритуалы, открывающие возможности (работа с Духами в рамках традиции).",
        [
          "Анализ фактических изменений",
          "Закрепление достигнутого и выводы",
          "Проектирование перспектив следующего уровня"
        ],
        "Обзор результатов и новый вектор развития."
      ]
    ]
  },
  "en": {
    "compact": {
      "title": "Achieve your goal",
      "tagline": "Archetypal coaching in the Egyptian tradition",
      "intro": "Do you have a goal? Would you like to move closer to it? Explore your goal around the New Year through eight personal reviews, group practices and supporting tools.",
      "register": "Register on Telegram",
      "start": "Start self-guided practice",
      "details": "How we work",
      "progress": "Self-guided practice in your account",
      "progressNote": "You can also create a goal and track your own steps in the Daybook.",
      "benefits": [
        "Clarity",
        "Energy",
        "Action plan",
        "New opportunities"
      ]
    },
    "heading": "8 sessions towards your goal",
    "subtitle": "From goal analysis to self-realization and new horizons.",
    "channelLabel": "Channel practice",
    "bonusLabel": "Bonus · support tool",
    "methodIntro": "In archetypal coaching, I work personally with every participant. Each session includes three parts.",
    "methodology": [
      [
        "Personal assessment and review",
        "Understand what to do: explore your situation, resources and next steps."
      ],
      [
        "Channel practice",
        "Group initiation and archetypal practice to reflect on selected qualities and support action."
      ],
      [
        "Session bonus",
        "Additional goal support through the specific tool of the session."
      ]
    ],
    "packageTitle": "What you receive",
    "package": [
      [
        "8",
        "personal review sessions"
      ],
      [
        "8",
        "group initiations and deity-channel practices"
      ],
      [
        "4",
        "personal mandalas / talismans"
      ]
    ],
    "notice": "Initiations, channels, artifacts and rituals are part of an author's spiritual and symbolic practice; they do not guarantee external results. There is no reliable evidence that homeopathy treats health conditions or strengthens personal resources. Consultations are voluntary and do not replace medical care; the course does not automatically prescribe remedies.",
    "finalTitle": "Ready to move closer to your goal?",
    "finalLead": "Tell Andrey about your goal and ask about joining the New Year program.",
    "rows": [
      [
        "Goal analysis",
        "Goal direction, prospects and possibilities",
        "Isis channel — refined solutions",
        "Systemic constellations and a personal review.",
        [
          "Explore goal direction and prospects",
          "Explore pathways, opportunities and resources",
          "Choose a direction and pathway"
        ],
        "A clear direction and chosen pathway."
      ],
      [
        "First step",
        "Resources and inner motivation",
        "Osiris channel — the triumph of renewal",
        "Explore personal resources and constraints through the Wu Xing model; optional consultation with a homeopathy practitioner.",
        [
          "Review skills and available resources",
          "Explore energy and motivation",
          "Identify key first steps"
        ],
        "A resource map and concrete first action."
      ],
      [
        "Overcoming blocks",
        "Explore limitations and regain momentum",
        "Tefnut channel — nourishment of life",
        "Optional consultation on the psycho-homeopathy approach in the context of exploring inner blocks.",
        [
          "Explore blocks, fears and limitations",
          "Find ways to regain momentum and resume action",
          "Expand your network of contacts"
        ],
        "Manageable actions and new contacts."
      ],
      [
        "Transformation strategy",
        "Order of change and action program",
        "Ma'at channel — law and order",
        "Taoist talismans as symbolic reminders of the order of change.",
        [
          "Identify pathways to the goal",
          "Choose a sequence and approach to action",
          "Build a concrete action program"
        ],
        "An action plan and criteria for reviewing progress."
      ],
      [
        "Personal power and uniqueness",
        "Positioning and expressing your idea",
        "Hathor channel — the matter of the world",
        "Sephirotic mandalas.",
        [
          "Explore personal strengths",
          "Define your positioning",
          "Communicate your idea and position"
        ],
        "A clear position and ways to express it."
      ],
      [
        "Expansion and scale",
        "Additional resources and opportunities",
        "Amun-Ra channel — power of the source",
        "Sephirotic mandalas and Sephirotic rituals.",
        [
          "Look for additional opportunities",
          "Identify people and resources for support",
          "Choose a realistic direction for expansion"
        ],
        "A map of opportunities, connections and resources."
      ],
      [
        "Individuality and self-realization",
        "Branding and leadership",
        "Horus channel — excellence in victory",
        "Work with artifacts: objects of power and places of power.",
        [
          "Clarify your unique personal brand",
          "Develop a leadership position",
          "Identify necessary changes and outcomes"
        ],
        "A plan for expressing individuality and leadership."
      ],
      [
        "New horizons",
        "Consolidate results and explore the next level",
        "Thoth channel — limitless possibilities",
        "Symbolic rituals opening possibilities (spirit work within the tradition).",
        [
          "Review actual changes",
          "Consolidate gains and lessons",
          "Map the prospects of your next level"
        ],
        "A review of results and a new direction for growth."
      ]
    ]
  },
  "es": {
    "compact": {
      "title": "Alcanza tu meta",
      "tagline": "Coaching arquetípico en la tradición egipcia",
      "intro": "¿Tienes una meta? ¿Quieres acercarte a ella? Trabajemos en tu meta en torno al Año Nuevo: ocho revisiones personales, prácticas grupales y herramientas de apoyo.",
      "register": "Inscribirme en Telegram",
      "start": "Iniciar práctica autoguiada",
      "details": "Metodología de trabajo",
      "progress": "Práctica autoguiada en tu cuenta",
      "progressNote": "También puedes crear una meta y seguir tus propios pasos en el diario.",
      "benefits": [
        "Claridad",
        "Energía",
        "Plan de acción",
        "Nuevas oportunidades"
      ]
    },
    "heading": "8 sesiones hacia tu meta",
    "subtitle": "Del análisis de la meta a la autorrealización y nuevos horizontes.",
    "channelLabel": "Práctica con el canal",
    "bonusLabel": "Bono · herramienta de apoyo",
    "methodIntro": "En el coaching arquetípico trabajo personalmente con cada participante. Cada sesión incluye tres partes.",
    "methodology": [
      [
        "Evaluación y revisión personal",
        "Comprender qué hacer: explorar la situación, los recursos y los siguientes pasos."
      ],
      [
        "Práctica con el canal",
        "Iniciación grupal y práctica arquetípica para reflexionar sobre las cualidades elegidas y apoyar la acción."
      ],
      [
        "Bono de la sesión",
        "Apoyo adicional a la meta con la herramienta específica de cada sesión."
      ]
    ],
    "packageTitle": "Qué recibes",
    "package": [
      [
        "8",
        "sesiones de revisión personal"
      ],
      [
        "8",
        "iniciaciones grupales y prácticas con canales de deidades"
      ],
      [
        "4",
        "mandalas / talismanes personales"
      ]
    ],
    "notice": "Las iniciaciones, canales, artefactos y rituales forman parte de una práctica espiritual y simbólica de autor; no garantizan resultados externos. No hay pruebas fiables de que la homeopatía trate enfermedades o fortalezca los recursos personales. Las consultas son voluntarias, no sustituyen la atención médica; el curso no receta preparados automáticamente.",
    "finalTitle": "¿Quieres acercarte a tu meta?",
    "finalLead": "Cuéntale tu meta a Andrey y consulta las condiciones del programa de Año Nuevo.",
    "rows": [
      [
        "Análisis de la meta",
        "Dirección, perspectivas y posibilidades",
        "Canal de Isis — soluciones refinadas",
        "Constelaciones sistémicas y revisión personal.",
        [
          "Analizar la dirección y las perspectivas",
          "Explorar vías, oportunidades y recursos",
          "Elegir un rumbo y un camino"
        ],
        "Un rumbo claro y un camino elegido."
      ],
      [
        "Primer paso",
        "Recursos y motivación interna",
        "Canal de Osiris — triunfo de la renovación",
        "Explorar recursos y limitaciones mediante Wu Xing; consulta opcional con un profesional de homeopatía.",
        [
          "Revisar habilidades y recursos disponibles",
          "Explorar la energía y la motivación",
          "Identificar los primeros pasos clave"
        ],
        "Un mapa de recursos y un primer paso concreto."
      ],
      [
        "Superar bloqueos",
        "Explorar limitaciones y recuperar el impulso",
        "Canal de Tefnut — nutrición de la vida",
        "Consulta opcional sobre el enfoque de psicohomeopatía en el contexto de explorar bloqueos internos.",
        [
          "Explorar bloqueos, miedos y limitaciones",
          "Buscar maneras de recuperar el impulso y actuar",
          "Ampliar la red de contactos"
        ],
        "Acciones asumibles y nuevos contactos."
      ],
      [
        "Estrategia de transformación",
        "Orden de los cambios y programa de acción",
        "Canal de Maat — ley y orden",
        "Talismanes taoístas como recordatorios simbólicos del orden de los cambios.",
        [
          "Identificar vías hacia la meta",
          "Elegir una secuencia y un enfoque de acción",
          "Construir un programa de acción concreto"
        ],
        "Un plan de acción y criterios de revisión."
      ],
      [
        "Poder personal y singularidad",
        "Posicionamiento y expresión de tu idea",
        "Canal de Hathor — materia del mundo",
        "Mandalas sefiróticos.",
        [
          "Explorar fortalezas personales",
          "Definir el posicionamiento",
          "Comunicar tu idea y tu posición"
        ],
        "Una posición clara y formas de expresarla."
      ],
      [
        "Expansión y escala",
        "Recursos y oportunidades adicionales",
        "Canal de Amón-Ra — poder de la fuente",
        "Mandalas sefiróticos y rituales sefiróticos.",
        [
          "Buscar oportunidades adicionales",
          "Identificar personas y recursos de apoyo",
          "Elegir una vía realista de expansión"
        ],
        "Un mapa de oportunidades, conexiones y recursos."
      ],
      [
        "Individualidad y autorrealización",
        "Marca personal y liderazgo",
        "Canal de Horus — excelencia de la victoria",
        "Trabajo con artefactos: objetos de poder y lugares de poder.",
        [
          "Aclarar tu marca personal única",
          "Desarrollar una posición de liderazgo",
          "Identificar cambios y resultados necesarios"
        ],
        "Un plan de expresión de individualidad y liderazgo."
      ],
      [
        "Nuevos horizontes",
        "Consolidar resultados y explorar el siguiente nivel",
        "Canal de Thot — posibilidades ilimitadas",
        "Rituales simbólicos que abren posibilidades (trabajo con espíritus dentro de la tradición).",
        [
          "Analizar cambios reales",
          "Consolidar logros y aprendizajes",
          "Diseñar perspectivas del siguiente nivel"
        ],
        "Una revisión de resultados y una nueva dirección."
      ]
    ]
  }
};
export function getEgyptianGoalLanding(locale='en'){
 const lang=Object.hasOwn(EGYPTIAN_GOAL_COPY,locale)?locale:'en';
 const {rows, ...copy}=EGYPTIAN_GOAL_COPY[lang];
 const original=getGoalLanding(lang);
 return {...original,...copy,lessons:original.lessons.map((lesson,i)=>{
  const [title,description,channel,bonus,points,outcome]=rows[i];
  return {...lesson,title,description,channel,bonus,points,outcome,subtitle:description,channelLabel:copy.channelLabel,bonusLabel:copy.bonusLabel};
 })};
}
