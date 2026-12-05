import CourseLanding from './course-landing'
import Link from 'next/link'
import {discoveryV4Locale} from '@/lib/app/self-discovery-v4-catalog.mjs'
import {ChevronDown,Clock3,Heart,Flower2,Compass,Layers,BookOpen,Gift,CheckCircle2} from 'lucide-react'
import styles from './course-landing.module.css'

// Editorial V13.1 programme preview only. The existing V8 runner, saved
// reports, test keys, permissions and scoring remain untouched.
// Individual test durations are planning estimates, not validated timings.
// Two final lessons are explicitly provisional pending source/rights review.
const MODULES=[
  {
    "title": {
      "ru": "Тело и энергия",
      "en": "Body and energy",
      "es": "Cuerpo y energía"
    },
    "lessons": [
      {
        "title": {
          "ru": "Моё самочувствие",
          "en": "My well-being",
          "es": "Mi bienestar"
        },
        "tests": [
          {
            "name": "PHQ-9",
            "min": 2,
            "max": 3,
            "scales": {
              "ru": "Выраженность депрессивных симптомов",
              "en": "Depressive symptom severity",
              "es": "Intensidad de síntomas depresivos"
            }
          },
          {
            "name": "GAD-7",
            "min": 2,
            "max": 3,
            "scales": {
              "ru": "Выраженность тревожных симптомов",
              "en": "Anxiety symptom severity",
              "es": "Intensidad de síntomas de ansiedad"
            }
          },
          {
            "name": "WHO-5",
            "min": 1,
            "max": 2,
            "scales": {
              "ru": "Субъективное благополучие",
              "en": "Subjective well-being",
              "es": "Bienestar subjetivo"
            }
          }
        ],
        "provisional": false
      },
      {
        "title": {
          "ru": "Стресс и восстановление",
          "en": "Stress and recovery",
          "es": "Estrés y recuperación"
        },
        "tests": [
          {
            "name": "K6",
            "min": 1,
            "max": 2,
            "scales": {
              "ru": "Неспецифический психологический дистресс",
              "en": "Nonspecific psychological distress",
              "es": "Malestar psicológico inespecífico"
            }
          },
          {
            "name": "CBI · Personal burnout",
            "min": 2,
            "max": 3,
            "scales": {
              "ru": "Личное истощение",
              "en": "Personal exhaustion",
              "es": "Agotamiento personal"
            }
          },
          {
            "name": "BRS",
            "min": 1,
            "max": 2,
            "scales": {
              "ru": "Способность восстанавливаться после стресса",
              "en": "Ability to recover from stress",
              "es": "Capacidad de recuperación tras el estrés"
            }
          }
        ],
        "provisional": false
      },
      {
        "title": {
          "ru": "Мои эмоции",
          "en": "My emotions",
          "es": "Mis emociones"
        },
        "tests": [
          {
            "name": "ERQ",
            "min": 2,
            "max": 3,
            "scales": {
              "ru": "Когнитивная переоценка; подавление выражения эмоций",
              "en": "Cognitive reappraisal; expressive suppression",
              "es": "Reevaluación cognitiva; supresión expresiva"
            }
          },
          {
            "name": "IPIP · Attention to Emotions",
            "min": 2,
            "max": 3,
            "scales": {
              "ru": "Внимание к собственным эмоциям",
              "en": "Attention to emotions",
              "es": "Atención a las emociones"
            }
          },
          {
            "name": "DERS-16",
            "min": 3,
            "max": 6,
            "scales": {
              "ru": "Ясность эмоций; принятие; цели; импульсы; доступ к стратегиям регуляции",
              "en": "Emotional clarity; acceptance; goals; impulses; access to regulation strategies",
              "es": "Claridad emocional; aceptación; metas; impulsos; acceso a estrategias de regulación"
            }
          }
        ],
        "provisional": false
      },
      {
        "title": {
          "ru": "Контакт с телом",
          "en": "Connection with my body",
          "es": "Conexión con mi cuerpo"
        },
        "tests": [
          {
            "name": "Brief MAIA-2",
            "min": 6,
            "max": 8,
            "scales": {
              "ru": "Замечание ощущений; отсутствие отвлечения и беспокойства; регуляция внимания; эмоциональная осознанность; саморегуляция; слушание тела; доверие телу",
              "en": "Noticing; not distracting; not worrying; attention regulation; emotional awareness; self-regulation; body listening; trusting",
              "es": "Percepción; no distracción; no preocupación; regulación de la atención; conciencia emocional; autorregulación; escucha corporal; confianza"
            }
          },
          {
            "name": "CDC Healthy Days",
            "min": 1,
            "max": 3,
            "scales": {
              "ru": "Самооценка здоровья; дни физического и психического неблагополучия; ограничения активности",
              "en": "Self-rated health; physically and mentally unhealthy days; activity limitation",
              "es": "Salud autopercibida; días de malestar físico y mental; limitación de actividad"
            }
          }
        ],
        "provisional": false
      }
    ]
  },
  {
    "title": {
      "ru": "Любовь и отношения",
      "en": "Love and relationships",
      "es": "Amor y relaciones"
    },
    "lessons": [
      {
        "title": {
          "ru": "Связь с людьми",
          "en": "Connection with others",
          "es": "Conexión con los demás"
        },
        "tests": [
          {
            "name": "MSPSS",
            "min": 2,
            "max": 3,
            "scales": {
              "ru": "Поддержка семьи, друзей и значимого человека",
              "en": "Support from family, friends and significant other",
              "es": "Apoyo de familia, amigos y persona significativa"
            }
          },
          {
            "name": "Three-Item Loneliness",
            "min": 1,
            "max": 2,
            "scales": {
              "ru": "Субъективное одиночество",
              "en": "Perceived loneliness",
              "es": "Soledad percibida"
            }
          }
        ],
        "provisional": false
      },
      {
        "title": {
          "ru": "Близость и доверие",
          "en": "Closeness and trust",
          "es": "Cercanía y confianza"
        },
        "tests": [
          {
            "name": "ECR-RS",
            "min": 2,
            "max": 4,
            "scales": {
              "ru": "Тревога и избегание в выбранных отношениях",
              "en": "Attachment anxiety and avoidance in the selected relationship",
              "es": "Ansiedad y evitación del apego en la relación elegida"
            }
          },
          {
            "name": "CSI-4",
            "min": 1,
            "max": 2,
            "scales": {
              "ru": "Удовлетворённость отношениями в паре",
              "en": "Couple relationship satisfaction",
              "es": "Satisfacción con la relación de pareja"
            }
          }
        ],
        "provisional": false
      },
      {
        "title": {
          "ru": "Эмоциональный контакт",
          "en": "Emotional connection",
          "es": "Conexión emocional"
        },
        "tests": [
          {
            "name": "IPIP · Empathic Concern",
            "min": 2,
            "max": 3,
            "scales": {
              "ru": "Эмпатическая забота",
              "en": "Empathic concern",
              "es": "Preocupación empática"
            }
          },
          {
            "name": "IPIP · Responsive Distress",
            "min": 3,
            "max": 4,
            "scales": {
              "ru": "Эмоциональный отклик на чужое страдание",
              "en": "Responsive distress",
              "es": "Malestar en respuesta al sufrimiento ajeno"
            }
          }
        ],
        "provisional": false
      },
      {
        "title": {
          "ru": "Мой стиль общения",
          "en": "My interpersonal style",
          "es": "Mi estilo interpersonal"
        },
        "tests": [
          {
            "name": "IPIP-IPC-32",
            "min": 7,
            "max": 11,
            "scales": {
              "ru": "Восемь межличностных стилей в координатах доминирования и аффилиации",
              "en": "Eight interpersonal styles along dominance and affiliation",
              "es": "Ocho estilos interpersonales según dominancia y afiliación"
            }
          }
        ],
        "provisional": false
      }
    ]
  },
  {
    "title": {
      "ru": "Личность и развитие",
      "en": "Personality and growth",
      "es": "Personalidad y desarrollo"
    },
    "lessons": [
      {
        "title": {
          "ru": "Отношение к себе",
          "en": "My relationship with myself",
          "es": "Mi relación conmigo"
        },
        "tests": [
          {
            "name": "RSES",
            "min": 2,
            "max": 3,
            "scales": {
              "ru": "Глобальная самооценка",
              "en": "Global self-esteem",
              "es": "Autoestima global"
            }
          },
          {
            "name": "SCS-SF",
            "min": 3,
            "max": 5,
            "scales": {
              "ru": "Общий показатель самосострадания",
              "en": "Overall self-compassion",
              "es": "Autocompasión global"
            }
          }
        ],
        "provisional": false
      },
      {
        "title": {
          "ru": "Мой характер",
          "en": "My personality",
          "es": "Mi personalidad"
        },
        "tests": [
          {
            "name": "Mini-IPIP",
            "min": 5,
            "max": 7,
            "scales": {
              "ru": "Экстраверсия; доброжелательность; добросовестность; нейротизм; открытость опыту",
              "en": "Extraversion; agreeableness; conscientiousness; neuroticism; openness",
              "es": "Extraversión; amabilidad; responsabilidad; neuroticismo; apertura"
            }
          }
        ],
        "provisional": false
      },
      {
        "title": {
          "ru": "Внутренняя опора",
          "en": "Inner support",
          "es": "Apoyo interior"
        },
        "tests": [
          {
            "name": "SAPS",
            "min": 2,
            "max": 3,
            "scales": {
              "ru": "Высокие стандарты; расхождение между ожиданиями и результатом",
              "en": "Standards; discrepancy between expectations and performance",
              "es": "Estándares; discrepancia entre expectativas y rendimiento"
            }
          },
          {
            "name": "IPIP · Internality",
            "min": 2,
            "max": 4,
            "scales": {
              "ru": "Внутренний локус контроля",
              "en": "Internal locus of control",
              "es": "Locus de control interno"
            }
          }
        ],
        "provisional": false
      },
      {
        "title": {
          "ru": "Ценности и смысл",
          "en": "Values and meaning",
          "es": "Valores y sentido"
        },
        "tests": [
          {
            "name": "PVQ-21",
            "min": 5,
            "max": 7,
            "scales": {
              "ru": "Базовые ценности по модели Шварца",
              "en": "Basic values in Schwartz’s model",
              "es": "Valores básicos del modelo de Schwartz"
            }
          },
          {
            "name": "MLQ",
            "min": 4,
            "max": 6,
            "scales": {
              "ru": "Наличие смысла; поиск смысла",
              "en": "Presence of meaning; search for meaning",
              "es": "Presencia de sentido; búsqueda de sentido"
            }
          }
        ],
        "provisional": false
      }
    ]
  },
  {
    "title": {
      "ru": "Работа и самореализация",
      "en": "Work and fulfilment",
      "es": "Trabajo y realización"
    },
    "lessons": [
      {
        "title": {
          "ru": "Способность действовать",
          "en": "Ability to act",
          "es": "Capacidad de actuar"
        },
        "tests": [
          {
            "name": "IPIP · Industriousness",
            "min": 2,
            "max": 3,
            "scales": {
              "ru": "Трудолюбие и настойчивость",
              "en": "Industriousness",
              "es": "Laboriosidad"
            }
          },
          {
            "name": "GSE",
            "min": 3,
            "max": 5,
            "scales": {
              "ru": "Общая самоэффективность",
              "en": "General self-efficacy",
              "es": "Autoeficacia general"
            }
          }
        ],
        "provisional": false
      },
      {
        "title": {
          "ru": "Оптимизм и ресурсы",
          "en": "Optimism and resources",
          "es": "Optimismo y recursos"
        },
        "tests": [
          {
            "name": "IPIP · Optimism",
            "min": 2,
            "max": 3,
            "scales": {
              "ru": "Оптимистичные ожидания",
              "en": "Optimistic expectations",
              "es": "Expectativas optimistas"
            }
          },
          {
            "name": "Flourishing Scale",
            "min": 2,
            "max": 4,
            "scales": {
              "ru": "Общее психологическое процветание",
              "en": "Overall psychological flourishing",
              "es": "Prosperidad psicológica general"
            }
          }
        ],
        "provisional": false
      },
      {
        "title": {
          "ru": "Работа и деньги",
          "en": "Work and money",
          "es": "Trabajo y dinero"
        },
        "tests": [
          {
            "name": "CFPB-5",
            "min": 2,
            "max": 3,
            "scales": {
              "ru": "Финансовое благополучие (кандидат на включение)",
              "en": "Financial well-being (candidate instrument)",
              "es": "Bienestar financiero (instrumento candidato)"
            }
          }
        ],
        "provisional": true
      },
      {
        "title": {
          "ru": "Качество жизни",
          "en": "Quality of life",
          "es": "Calidad de vida"
        },
        "tests": [
          {
            "name": "SWLS",
            "min": 2,
            "max": 3,
            "scales": {
              "ru": "Удовлетворённость жизнью (кандидат на включение)",
              "en": "Life satisfaction (candidate instrument)",
              "es": "Satisfacción con la vida (instrumento candidato)"
            }
          }
        ],
        "provisional": true
      }
    ]
  }
]
const COPY={
 ru:{badge:'Бесплатное самопознание',tagline:'Узнайте себя. Найдите своё направление.',description:'Четыре сферы вашей жизни — тело, отношения, личность и самореализация. Исследуйте свои ресурсы и то, чему хочется уделить внимание. Ниже — план V13.1, который готовится к запуску.',free:'Бесплатно',count:'занятий',start:'Начать действующий курс V8',archive:'Мой профиль и отчёты',programme:'Программа самопознания V13.1',subtitle:'4 модуля · раскройте любое занятие, чтобы увидеть методики, шкалы и время',notice:'V13.1 — предварительный просмотр программы. Сейчас доступен действующий бесплатный курс V8. Методики новой версии ещё проходят проверку наличия, лицензий, локализаций и подсчёта результатов.',timing:'Время ориентировочное; без чтения итогового отчёта.',provisional:'Предварительно · состав уточняется',min:'мин',scales:'Что измеряет',testTime:'Время теста',outcome:'Ваши ориентиры для развития',outcomeText:'Планируемый результат V13.1: карта показателей по четырём сферам, пояснения к отдельным шкалам и рекомендации по дальнейшему исследованию. Не медицинский диагноз; результаты не определяют ценность человека.',steps:[{title:'Выберите сферу',description:'Начните с наиболее актуальной для вас темы.'},{title:'Ответьте в своём темпе',description:'Изучите вопросы и отмечайте наиболее подходящие ответы. Чувствительные вопросы можно не проходить.'},{title:'Осмыслите результаты',description:'Отдельные шкалы помогут определить, что стоит исследовать глубже.'}]},
 en:{badge:'Free self-discovery',tagline:'Understand yourself. Find your direction.',description:'Four areas of your life: body, relationships, personality and fulfilment. Explore your resources and what deserves your attention. The V13.1 programme below is being prepared.',free:'Free',count:'lessons',start:'Start the current V8 course',archive:'My profile and reports',programme:'V13.1 self-discovery programme',subtitle:'4 modules · expand any lesson for instruments, scales and estimated time',notice:'V13.1 is a programme preview. The current free V8 course is available now. Availability, permissions, translations and scoring of new instruments still require verification.',timing:'Estimated questionnaire time; excludes reading results.',provisional:'Provisional · content to be confirmed',min:'min',scales:'What it measures',testTime:'Test time',outcome:'Your personal directions for growth',outcomeText:'Planned V13.1 outcome: a map of measures across four areas, explanations of individual scales and suggestions for further exploration. Not a medical diagnosis; scores do not define your worth.',steps:[{title:'Choose an area',description:'Begin with the topic most relevant to you.'},{title:'Answer at your own pace',description:'Choose the answers that fit you. Sensitive questions may be skipped.'},{title:'Reflect on results',description:'Individual scales help you decide what to explore further.'}]},
 es:{badge:'Autoconocimiento gratuito',tagline:'Conócete. Encuentra tu dirección.',description:'Cuatro ámbitos de tu vida: cuerpo, relaciones, personalidad y realización. Explora tus recursos y lo que merece tu atención. El programa V13.1 se está preparando.',free:'Gratis',count:'lecciones',start:'Empezar el curso V8 disponible',archive:'Mi perfil e informes',programme:'Programa de autoconocimiento V13.1',subtitle:'4 módulos · abre cualquier lección para ver instrumentos, escalas y tiempo estimado',notice:'V13.1 es una vista previa del programa. El curso gratuito V8 ya está disponible. Los nuevos instrumentos requieren verificar disponibilidad, permisos, traducciones y puntuación.',timing:'Tiempo estimado de cuestionarios; no incluye leer resultados.',provisional:'Provisional · contenido por confirmar',min:'min',scales:'Qué mide',testTime:'Tiempo del test',outcome:'Tu orientación para el desarrollo',outcomeText:'Resultado previsto de V13.1: mapa de medidas de cuatro ámbitos, explicación de escalas y sugerencias de exploración. No es un diagnóstico médico; los resultados no definen tu valor.',steps:[{title:'Elige un ámbito',description:'Empieza por el tema más relevante para ti.'},{title:'Responde a tu ritmo',description:'Elige las respuestas adecuadas. Puedes omitir preguntas sensibles.'},{title:'Reflexiona sobre resultados',description:'Las escalas ayudan a decidir qué explorar a fondo.'}]}
}
const time=(min,max)=>min===max?String(min):min+'–'+max
const duration=tests=>time(tests.reduce((n,t)=>n+t.min,0),tests.reduce((n,t)=>n+t.max,0))
const ART=['magic-mirror-lotus.webp','reiki-week-sunrise-approved.webp','reiki-approved-sunrise-v3.webp','course-focus-mountain-boy.webp']
const DISPLAY={
 ru:{title:'Самопознание',intro:'Узнайте себя глубже',lead:'Что помогает вам жить полной жизнью? Исследуйте свои эмоции, отношения, характер и внутренние ресурсы. Найдите своё направление развития.',heading:'Четыре сферы вашей жизни',module:'Модуль',lesson:'Занятие',tests:'тесты',example:'Пример будущего отчёта · не ваши результаты',resultTitle:'Ваша карта результатов',resultLabels:['Депрессивные симптомы','Тревожность','Благополучие'],resultValues:['6 / 27','4 / 21','72 / 100'],sub:['Эмоции, стресс и восстановление','Близость, доверие и общение','Самооценка, характер и ценности','Мотивация, ресурсы и качество жизни'],preview:'Предпросмотр V13.1'},
 en:{title:'Self-discovery',intro:'Get to know yourself',lead:'What helps you live a fulfilling life? Explore your emotions, relationships, personality and resources. Find your direction for growth.',heading:'Four areas of your life',module:'Module',lesson:'Lesson',tests:'tests',example:'Illustrative future report · not your results',resultTitle:'Your results map',resultLabels:['Mood symptoms','Anxiety','Well-being'],resultValues:['6 / 27','4 / 21','72 / 100'],sub:['Emotions, stress and recovery','Closeness, trust and communication','Self-esteem, personality and values','Motivation, resources and quality of life'],preview:'V13.1 preview'},
 es:{title:'Autoconocimiento',intro:'Conócete mejor',lead:'¿Qué te ayuda a vivir plenamente? Explora tus emociones, relaciones, personalidad y recursos. Encuentra tu dirección de crecimiento.',heading:'Cuatro ámbitos de tu vida',module:'Módulo',lesson:'Lección',tests:'tests',example:'Ejemplo del informe futuro · no son tus resultados',resultTitle:'Tu mapa de resultados',resultLabels:['Síntomas del ánimo','Ansiedad','Bienestar'],resultValues:['6 / 27','4 / 21','72 / 100'],sub:['Emociones, estrés y recuperación','Cercanía, confianza y comunicación','Autoestima, personalidad y valores','Motivación, recursos y calidad de vida'],preview:'Vista previa V13.1'}
}

const EDITORIAL={
 ru:{title:'Искусство познания себя',eyebrow:'Курс самопознания',brand:'Personality Assessment V13.1',lead:'Познакомьтесь с собой глубже. Исследуйте свои эмоции, отношения, характер и возможности для развития.',benefits:['Понимание себя','Внутренние ресурсы','Путь развития'],about:'О курсе',aboutText:'Четыре модуля и 16 занятий помогут вам составить личную карту психологических параметров и выбрать направления развития.',stats:['модуля','занятий','бесплатно'],program:'Программа курса',sub:'Четыре искусства самопознания',receive:'Что вы получите',items:['Карту отдельных психологических показателей','Понимание своих сильных сторон и зон роста','Ориентиры для развития и дальнейших практик','Предложения для дополнительного исследования'],finish:'Ваше путешествие к себе начинается здесь',start:'Начать бесплатно · V8',access:'V13.1 — программа для ознакомления. Сейчас можно начать бесплатный действующий курс V8.'},
 en:{title:'The art of self-discovery',eyebrow:'Self-discovery course',brand:'Personality Assessment V13.1',lead:'Get to know yourself better. Explore your emotions, relationships, personality and possibilities for growth.',benefits:['Self-understanding','Inner resources','Path to growth'],about:'About the course',aboutText:'Four modules and 16 lessons help you build a personal map of psychological measures and choose directions for growth.',stats:['modules','lessons','free'],program:'Course programme',sub:'Four arts of self-discovery',receive:'What you will receive',items:['A map of individual psychological measures','Insight into strengths and areas for growth','Directions for further practice and development','Suggestions for further exploration'],finish:'Your journey to yourself starts here',start:'Start free · V8',access:'V13.1 is a programme preview. The current free V8 course is available now.'},
 es:{title:'El arte de conocerte',eyebrow:'Curso de autoconocimiento',brand:'Personality Assessment V13.1',lead:'Conócete mejor. Explora tus emociones, relaciones, personalidad y posibilidades de crecimiento.',benefits:['Conocerte','Recursos internos','Camino de desarrollo'],about:'Sobre el curso',aboutText:'Cuatro módulos y 16 lecciones te ayudan a crear un mapa personal de medidas psicológicas y elegir áreas de desarrollo.',stats:['módulos','lecciones','gratis'],program:'Programa del curso',sub:'Cuatro artes del autoconocimiento',receive:'Qué recibirás',items:['Un mapa de medidas psicológicas individuales','Comprensión de fortalezas y áreas de crecimiento','Orientación para prácticas y desarrollo','Sugerencias para seguir explorando'],finish:'Tu viaje hacia ti comienza aquí',start:'Empezar gratis · V8',access:'V13.1 es una vista previa del programa. El curso gratuito V8 ya está disponible.'}
}
const BENEFITS=[Heart,Flower2,Compass],FACTS=[Layers,BookOpen,Gift]

export default function SelfDiscoveryCourse({locale='en',publicId='personality-assessment'}){
 const lang=discoveryV4Locale(locale),t=COPY[lang]||COPY.en,d=DISPLAY[lang]||DISPLAY.en,e=EDITORIAL[lang]||EDITORIAL.en
 const heroExtras=<><div className={styles.v13Benefits}>{e.benefits.map((label,i)=>{const Icon=BENEFITS[i];return <div key={label}><Icon size={32} aria-hidden="true"/><span>{label}</span></div>})}</div><p className={styles.v13Access}>{e.access}</p></>
 const about=<section className={styles.v13About} data-assessment-v13-about><h2>{e.about}</h2><p>{e.aboutText}</p><div className={styles.v13Facts}>{[4,16,"0 €"].map((value,i)=>{const Icon=FACTS[i];return <div key={i} data-course-count={i===1?16:undefined} data-course-price={i===2?true:undefined}><Icon size={28} aria-hidden="true"/><strong>{value}</strong><span>{e.stats[i]}</span></div>})}</div><img src="/images/holistic-house/reiki-week-sunrise-approved.webp" alt="" width={640} height={210} loading="lazy"/></section>
 const programme=<section className={styles.program+' '+styles.v13Programme} id="assessment-v13-program" data-course-session-details aria-labelledby="assessment-v13-heading">
   <h2 id="assessment-v13-heading">{e.program}</h2><p className={styles.subtitle}>{e.sub}</p>
   {MODULES.map((group,index)=>{
    return <details key={index} className={styles.v13Module} data-course-module={index+1} open={index===0}>
     <summary className={styles.v13ModuleHead}>
      <img src={'/images/holistic-house/'+ART[index]} alt="" width={96} height={96} loading="lazy"/>
      <span><small>{d.module} {index+1} · 4 {t.count}</small><strong>{group.title[lang]}</strong><span>{d.sub[index]}</span></span>
      <ChevronDown size={24} aria-hidden="true"/>
     </summary>
     <ol className={styles.v13Lessons}>
      {group.lessons.map((lesson,i)=>{
       const n=index*4+i+1
       return <li key={n} id={'course-session-v13-'+n}>
        <details className={styles.v13Lesson} data-assessment-v13-lesson={n} open={n===1}>
         <summary className={styles.v13LessonHead}>
          <span><small>{d.lesson} {n}</small><strong>{lesson.title[lang]}</strong><span className={styles.v13Time}><Clock3 size={18} aria-hidden="true"/> {duration(lesson.tests)} {t.min} · {lesson.tests.length} {d.tests}</span></span>
          <ChevronDown size={24} aria-hidden="true"/>
         </summary>
         {lesson.provisional&&<p className={styles.question}>{t.provisional}</p>}
         {lang==='ru'&&n===1&&<Link className={styles.lessonLink} href="/ru/app/daybook/self-discovery/wellbeing" prefetch={false}>Начать занятие →</Link>}
         {lesson.tests.map(test=><div className={styles.v13Test} key={test.name} data-assessment-v13-test={test.name}>
          <div><strong>{test.name}</strong><span className={styles.v13Time}><Clock3 size={16} aria-hidden="true"/> {time(test.min,test.max)} {t.min}</span></div>
          <p>{test.scales[lang]}</p>
         </div>)}
        </details>
       </li>
      })}
     </ol>
    </details>
   })}
   <p className={styles.subtitle}>{t.timing}</p>
 </section>
 const result=<><section className={styles.v13Result} aria-label={d.resultTitle}>
   <h2>{d.resultTitle}</h2><p>{t.outcomeText}</p>
   <div className={styles.v13ResultCard}>
    {d.resultLabels.map((label,i)=><div key={label} className={styles.v13Measure}><div><span><b>{["PHQ-9","GAD-7","WHO-5"][i]}</b> · {label}</span><strong>{d.resultValues[i]}</strong></div><span className={styles.v13Track} aria-hidden="true"><span style={{width:[6/27*100,4/21*100,72][i]+"%",background:i===2?"#639b39":"#d98a30"}}/></span></div>)}
    <p>{d.example}</p>
   </div>
   <p>{t.notice}</p>
   {lang==='ru'&&<><p>Первое занятие V13.1 уже доступно отдельно: PHQ-9, GAD-7, WHO-5 (перенос результата из официального бланка) и карта самочувствия.</p><Link className={styles.cta} data-assessment-v13-first-start href="/ru/app/daybook/self-discovery/wellbeing" prefetch={false}>Пройти занятие 1 · Моё самочувствие →</Link></>}
 </section><section className={styles.v13Receive}><h2>{e.receive}</h2>{e.items.map(item=><p key={item}><CheckCircle2 size={24} aria-hidden="true"/><span>{item}</span></p>)}</section><section className={styles.v13Finish}><h2>{e.finish}</h2></section></>
 return <CourseLanding lang={lang} id={publicId} title={e.title} badge={e.eyebrow} tagline={e.brand} description={e.lead} heroExtras={heroExtras} art="personality-v13" beforeProgram={<>{about}{programme}</>} footer={result} startHref={'/'+lang+'/app/daybook/self-discovery'} startLabel={e.start} steps={t.steps} archiveHref={'/'+lang+'/app/daybook/self-discovery?theme=integration&view=results#my-discovery-reports'} archiveLabel={t.archive}/>
}
