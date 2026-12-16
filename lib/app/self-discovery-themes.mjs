import {discoveryLesson,SELF_DISCOVERY_LESSONS,discoveryLessonTestKeys} from './self-discovery-lessons.mjs'
import {discoveryV4Session,discoveryV4Href,discoveryV4SourceQuery} from './self-discovery-v4-catalog.mjs'
import {v16SourceNavigation} from './personality-v16-source-route.mjs'
// Editorial discovery categories, not diagnostic constructs. Canonical eligibility and scores remain authoritative.
export const DISCOVERY_THEMES=[
  {
    "id": "love",
    "label": {
      "en": "Love",
      "ru": "Любовь",
      "es": "Amor"
    },
    "title": {
      "en": "Love and intimacy",
      "ru": "Любовь и близость",
      "es": "Amor e intimidad"
    },
    "tags": [
      "love",
      "intimacy",
      "sexuality",
      "tantra"
    ],
    "prompt": {
      "en": "Notice what helps you feel safe and close. Choose one small gesture of care.",
      "ru": "Заметьте, что помогает чувствовать безопасность и близость. Выберите небольшой жест заботы.",
      "es": "Observa qué te ayuda a sentir seguridad y cercanía. Elige un pequeño gesto de cuidado."
    },
    "choices": [
      {
        "en": "Offer warmth",
        "ru": "Проявить тепло",
        "es": "Mostrar cariño"
      },
      {
        "en": "Respect my boundary",
        "ru": "Уважить свою границу",
        "es": "Respetar mi límite"
      },
      {
        "en": "Make time to connect",
        "ru": "Выделить время для контакта",
        "es": "Dedicar tiempo a conectar"
      }
    ]
  },
  {
    "id": "money",
    "label": {
      "en": "Money",
      "ru": "Деньги",
      "es": "Dinero"
    },
    "title": {
      "en": "Money and work",
      "ru": "Деньги и реализация",
      "es": "Dinero y trabajo"
    },
    "tags": [
      "money",
      "finance",
      "financial_wellbeing",
      "work",
      "function",
      "career",
      "business"
    ],
    "prompt": {
      "en": "Notice one money or work concern. Choose a manageable action without making a financial commitment.",
      "ru": "Заметьте одну заботу о деньгах или работе. Выберите посильное действие без финансовых обязательств.",
      "es": "Observa una preocupación económica o laboral. Elige una acción manejable sin compromisos financieros."
    },
    "choices": [
      {
        "en": "Review a plan",
        "ru": "Посмотреть на план",
        "es": "Revisar un plan"
      },
      {
        "en": "Clarify a priority",
        "ru": "Уточнить приоритет",
        "es": "Aclarar una prioridad"
      },
      {
        "en": "Set aside thinking time",
        "ru": "Выделить время на размышление",
        "es": "Reservar tiempo para pensar"
      }
    ]
  },
  {
    "id": "energy",
    "label": {
      "en": "Energy",
      "ru": "Энергия",
      "es": "Energía"
    },
    "title": {
      "en": "Energy and recovery",
      "ru": "Энергия и восстановление",
      "es": "Energía y recuperación"
    },
    "tags": [
      "energy",
      "sleep",
      "recovery",
      "resources",
      "self-support"
    ],
    "prompt": {
      "en": "Notice your energy without judging it. Choose a comfortable way to recharge.",
      "ru": "Заметьте уровень энергии без оценки. Выберите комфортный способ восстановиться.",
      "es": "Observa tu energía sin juzgarla. Elige una forma cómoda de recuperarte."
    },
    "choices": [
      {
        "en": "Rest briefly",
        "ru": "Немного отдохнуть",
        "es": "Descansar un momento"
      },
      {
        "en": "Take a gentle walk",
        "ru": "Спокойно пройтись",
        "es": "Dar un paseo suave"
      },
      {
        "en": "Reduce one demand",
        "ru": "Снизить одну нагрузку",
        "es": "Reducir una exigencia"
      }
    ]
  },
  {
    "id": "relationships",
    "label": {
      "en": "Relations",
      "ru": "Отношения",
      "es": "Vínculos"
    },
    "title": {
      "en": "Relationships and boundaries",
      "ru": "Отношения и границы",
      "es": "Relaciones y límites"
    },
    "tags": [
      "relationships",
      "support",
      "boundaries",
      "social",
      "attachment"
    ],
    "prompt": {
      "en": "Recall a recent interaction and what you needed. Choose a respectful next step.",
      "ru": "Вспомните недавний контакт и свою потребность. Выберите уважительный следующий шаг.",
      "es": "Recuerda una interacción reciente y lo que necesitabas. Elige un siguiente paso respetuoso."
    },
    "choices": [
      {
        "en": "Listen",
        "ru": "Выслушать",
        "es": "Escuchar"
      },
      {
        "en": "Ask for support",
        "ru": "Попросить поддержки",
        "es": "Pedir apoyo"
      },
      {
        "en": "Express a boundary",
        "ru": "Обозначить границу",
        "es": "Expresar un límite"
      }
    ]
  },
  {
    "id": "meaning",
    "label": {
      "en": "Meaning",
      "ru": "Смысл",
      "es": "Sentido"
    },
    "title": {
      "en": "Meaning and purpose",
      "ru": "Смысл и предназначение",
      "es": "Sentido y propósito"
    },
    "tags": [
      "meaning",
      "purpose",
      "values",
      "strengths",
      "spirituality"
    ],
    "prompt": {
      "en": "Recall a moment that felt meaningful. Choose one way to make space for that value.",
      "ru": "Вспомните момент, наполненный смыслом. Выберите способ уделить внимание этой ценности.",
      "es": "Recuerda un momento significativo. Elige una forma de dar espacio a ese valor."
    },
    "choices": [
      {
        "en": "Create something",
        "ru": "Создать что-то",
        "es": "Crear algo"
      },
      {
        "en": "Help someone",
        "ru": "Помочь кому-то",
        "es": "Ayudar a alguien"
      },
      {
        "en": "Make time for a value",
        "ru": "Уделить время ценности",
        "es": "Dedicar tiempo a un valor"
      }
    ]
  },
  {
    "id": "wellbeing",
    "label": {
      "en": "Wellbeing",
      "ru": "Здоровье",
      "es": "Bienestar"
    },
    "title": {
      "en": "Body and emotions",
      "ru": "Тело и эмоции",
      "es": "Cuerpo y emociones"
    },
    "tags": [
      "body",
      "health",
      "mood",
      "stress",
      "anxiety",
      "trauma",
      "emotions",
      "emotion",
      "wellbeing",
      "symptoms"
    ],
    "prompt": {
      "en": "Notice a comfortable sensation or neutral object around you. Choose a gentle action.",
      "ru": "Заметьте комфортное ощущение или нейтральный предмет вокруг. Выберите мягкое действие.",
      "es": "Observa una sensación cómoda o un objeto neutro. Elige una acción suave."
    },
    "choices": [
      {
        "en": "Feel my feet",
        "ru": "Почувствовать стопы",
        "es": "Sentir mis pies"
      },
      {
        "en": "Look around",
        "ru": "Осмотреться",
        "es": "Mirar a mi alrededor"
      },
      {
        "en": "Take a break",
        "ru": "Сделать паузу",
        "es": "Hacer una pausa"
      }
    ]
  },
  {
    "id": "personality",
    "label": {
      "en": "Personality",
      "ru": "Личность",
      "es": "Personalidad"
    },
    "title": {
      "en": "Personality and growth",
      "ru": "Личность и развитие",
      "es": "Personalidad y crecimiento"
    },
    "tags": [
      "personality",
      "attention",
      "clarity",
      "learning",
      "growth",
      "self-esteem",
      "self_compassion"
    ],
    "prompt": {
      "en": "Recall one ability you used recently. Choose an opportunity to use it again.",
      "ru": "Вспомните качество, которое недавно проявили. Выберите возможность использовать его снова.",
      "es": "Recuerda una capacidad que usaste recientemente. Elige una oportunidad de usarla otra vez."
    },
    "choices": [
      {
        "en": "Learn something",
        "ru": "Узнать что-то новое",
        "es": "Aprender algo"
      },
      {
        "en": "Use a strength",
        "ru": "Применить сильную сторону",
        "es": "Usar una fortaleza"
      },
      {
        "en": "Try a small task",
        "ru": "Попробовать маленькую задачу",
        "es": "Probar una tarea pequeña"
      }
    ]
  },
  {
  "id": "integration",
  "label": {
    "en": "Integration",
    "ru": "Итоги",
    "es": "Integración"
  },
  "title": {
    "en": "My life & my potential",
    "ru": "Моя целостная картина жизни",
    "es": "Mi vida y mi potencial"
  },
  "tags": [],
  "prompt": {
    "en": "What do I want to strengthen next?",
    "ru": "Что я хочу укрепить в себе дальше?",
    "es": "¿Qué quiero fortalecer a continuación?"
  },
  "choices": [
    {
      "en": "Choose one priority",
      "ru": "Выбрать один приоритет",
      "es": "Elegir una prioridad"
    },
    {
      "en": "Set a small next action",
      "ru": "Определить небольшой следующий шаг",
      "es": "Definir un pequeño paso"
    },
    {
      "en": "Schedule a personal review",
      "ru": "Назначить себе время для пересмотра",
      "es": "Reservar tiempo para una revisión personal"
    }
  ]
},
  {
    "id": "other",
    "label": {
      "en": "Other",
      "ru": "Другие",
      "es": "Otras"
    },
    "title": {
      "en": "Other measurements",
      "ru": "Другие измерения",
      "es": "Otras mediciones"
    },
    "tags": [],
    "prompt": {
      "en": "Notice one area you are curious about. Choose one simple action.",
      "ru": "Заметьте область, которую хочется исследовать. Выберите простое действие.",
      "es": "Observa un área que te interesa explorar. Elige una acción sencilla."
    },
    "choices": [
      {
        "en": "Observe",
        "ru": "Понаблюдать",
        "es": "Observar"
      },
      {
        "en": "Explore",
        "ru": "Исследовать",
        "es": "Explorar"
      },
      {
        "en": "Reflect",
        "ru": "Поразмышлять",
        "es": "Reflexionar"
      }
    ]
  },
  {
    "id": "all",
    "label": {
      "en": "All",
      "ru": "Все",
      "es": "Todas"
    },
    "title": {
      "en": "All themes",
      "ru": "Все темы",
      "es": "Todos los temas"
    },
    "tags": []
  }
]
export const discoveryTag=id=>'self-discovery:'+id
export function themeMatches(entry,id){
 if(id==='all')return true
 const primary=discoveryLesson(id)
 if(primary&&discoveryLessonTestKeys(primary).includes(entry?.key))return true
 if(id==='integration')return false
 const tags=Array.isArray(entry?.topics)?entry.topics:[]
 if(id==='other')return !DISCOVERY_THEMES.some(t=>t.tags.some(tag=>tags.includes(tag)))
 return Boolean(DISCOVERY_THEMES.find(t=>t.id===id)?.tags.some(tag=>tags.includes(tag)))
}
export const freeDiscoveryEntries=entries=>entries.filter(e=>e.selectable===true&&e.free===true)
export function themeProgress(entries,verified,id){
 const keys=new Set(entries.filter(e=>themeMatches(e,id)).map(e=>e.key))
 return {total:keys.size,done:new Set(verified.filter(r=>keys.has(r.definitionKey)).map(r=>r.definitionKey)).size}
}
export function themeResults(results,entries,id){
 if(id==='all')return results
 if(id==='integration')return results.filter(r=>SELF_DISCOVERY_LESSONS.some(lesson=>discoveryLessonTestKeys(lesson).includes(r.definitionKey)))
 const index=new Map(entries.map(e=>[e.key,e]))
 return results.filter(r=>themeMatches(index.get(r.definitionKey),id))
}

// Navigation carries only fixed editorial theme and locale, never an account ID or arbitrary destination.
export const discoveryTheme=id=>DISCOVERY_THEMES.some(row=>row.id===id)?id:'love'
export const discoveryView=value=>['tests','results','practice'].includes(value)?value:null
export function discoverySourceQuery(theme,locale,exercise=null){
 const params=new URLSearchParams({from:'self-discovery',discoveryTheme:discoveryTheme(theme),discoveryLocale:['en','ru','es'].includes(locale)?locale:'en'})
 if(exercise===3&&discoveryLesson(theme))params.set('discoveryExercise','3')
 return params.toString()
}
export function discoveryNavigation(query,accountLocale){
 if(!query||query.getAll('from').length!==1||query.get('from')!=='self-discovery')return null
 const locale=['en','ru','es'].includes(accountLocale)?accountLocale:'en'
 const requested=query.getAll('discoveryLocale').length===1?query.get('discoveryLocale'):null
 const displayLocale=requested===locale||(locale==='en'&&requested==='es')?requested:locale
 if(query.has('discoveryVersion')&&query.get('discoveryVersion')==='16')return v16SourceNavigation(query,accountLocale)
 const v13=query.getAll('discoveryVersion')
 if(v13.length){
  if(v13.length!==1||v13[0]!=='13'||query.getAll('discoveryLocale').length!==1||!['en','ru','es'].includes(requested)||query.has('discoverySession')||query.has('discoveryExercise'))return null
  const lessonValues=query.getAll('discoveryLesson')
  if(lessonValues.length&&(lessonValues.length!==1||!/^(?:[1-9]|1[0-6])$/.test(lessonValues[0])))return null
  const lesson=lessonValues.length?Number(lessonValues[0]):null
  const audioValues=query.getAll('discoveryAudio')
  if(audioValues.length&&(!lesson||audioValues.length!==1||audioValues[0]!=='1'))return null
  const audio=audioValues.length===1
  const source=new URLSearchParams({from:'self-discovery',discoveryVersion:'13',discoveryLocale:requested,...(lesson?{discoveryLesson:String(lesson),...(audio?{discoveryAudio:'1'}:{})}:{})}).toString()
  return {source,href:'/'+requested+'/app/daybook/self-discovery?version=13'+(lesson?'&lesson='+lesson+'&phase=practice'+(audio?'&audio=1':''):''),locale:requested,...(lesson?{lesson,audio}:{})}
 }
 const theme=discoveryTheme(query.getAll('discoveryTheme').length===1?query.get('discoveryTheme'):null)
 const rawTheme=query.getAll('discoveryTheme').length===1?query.get('discoveryTheme'):null
 const sessionValues=query.getAll('discoverySession')
 if(sessionValues.length){
  const row=sessionValues.length===1&&discoveryV4Session(sessionValues[0])
  if(!row||rawTheme!==row.theme||query.getAll('discoveryExercise').length!==1||query.get('discoveryExercise')!=='3')return null
  const href=discoveryV4Href(displayLocale,row.id)
  return {source:discoveryV4SourceQuery(row.id,displayLocale),href,exercise:3,theme:row.theme,session:row.id,locale:displayLocale,practiceHref:href}
 }
 const exercise=query.getAll('discoveryExercise').length===1&&query.get('discoveryExercise')==='3'&&rawTheme===theme&&discoveryLesson(theme)?3:null
 return {source:discoverySourceQuery(theme,displayLocale,exercise),href:'/'+displayLocale+'/app/daybook/self-discovery?theme='+encodeURIComponent(theme)+'&view=results',...(exercise===3?{exercise,theme,locale:displayLocale,practiceHref:'/'+displayLocale+'/app/daybook/self-discovery?theme='+encodeURIComponent(theme)+'&view=practice'}:{})}
}

// Count only distinct, saved, correctly tagged journal entries, never an in-memory choice.
export function discoveryPracticeCount(rows,id){
 if(!DISCOVERY_THEMES.some(t=>t.id===id&&t.choices?.length))return 0
 const tag=discoveryTag(id)
 return new Set((Array.isArray(rows)?rows:[]).filter(row=>typeof row?.id==='string'&&row.id&&Number.isSafeInteger(row.revision)&&row.revision>0&&row.kind==='note'&&Array.isArray(row.tags)&&row.tags.includes(tag)&&typeof row.text==='string'&&row.text.trim()).map(row=>row.id)).size
}
