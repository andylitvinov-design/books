import { createElement as h } from 'react';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { PublicSiteHeader } from '@/components/public-site-header';
import { metadataBaseFor } from '@/data/site-metadata';
import { publicLocales } from '@/lib/public-locales';
import { businessReportPdf } from '@/lib/app/business-daybook.mjs';
import styles from './page.module.css';

const copy = {
  "ru": {
    "title": "Программа развития и трансформации организации",
    "kicker": "MY BUSINESS · СЕССИЯ 04 / 08",
    "checkpoint": "Контрольная точка № 1 · Business Strategy",
    "lead": "От стратегического видения к управляемой программе изменений. Определим, что должна изменить сама организация, чтобы реализовать выбранные цели.",
    "duration": "90 минут · для собственников и руководителей",
    "cta": "К программе и записи",
    "back": "Все 8 сессий",
    "resultTitle": "Что вы получите",
    "results": [
      "Диагностика потенциала организации и ключевых ограничений.",
      "Выбранная стратегия трансформации с учётом готовности команды, ресурсов и рисков.",
      "Портфель из 3–5 приоритетных проектов с ожидаемым эффектом.",
      "Дорожная карта 30/60/90 дней с владельцами, бюджетом и KPI.",
      "Клиентский документ Business Transformation Program & Roadmap."
    ],
    "uniqueTitle": "От стратегии — к реальным изменениям",
    "unique": "Первые три сессии определяют направление, функции и ресурсы, решения и инновации. Четвёртая проектирует сам переход: как существующая компания сможет стать той организацией, которая реализует стратегические цели.",
    "path": [
      "Текущая организация",
      "Программа трансформации",
      "Целевая модель бизнеса"
    ],
    "methodTitle": "Шесть подходов в одной методологии",
    "methods": [
      [
        "Strategic Execution",
        "Перевод стратегии в конкретные инициативы."
      ],
      [
        "Value Creation",
        "Оценка экономического эффекта."
      ],
      [
        "Organizational Design",
        "Функции, структура, ресурсы."
      ],
      [
        "Change Management",
        "Готовность собственника и команды."
      ],
      [
        "Systemic Transformation",
        "Ограничения и точки воздействия."
      ],
      [
        "Balanced Scorecard",
        "Измеримые цели и KPI."
      ]
    ],
    "agendaTitle": "Как проходит сессия",
    "resultLabel": "Результат",
    "minutes": "мин",
    "steps": [
      [
        "Анализ текущей динамики",
        "Проверяем обратную связь руководителей, принятые решения, результаты пилотов и экономику изменений.",
        "Актуальная картина состояния бизнеса."
      ],
      [
        "Диагностика потенциала и ограничений",
        "Исследуем готовность собственника и команды, ресурсы, противоречия функций и ключевые препятствия.",
        "Ключевые ограничения и точки роста."
      ],
      [
        "Сценарии трансформации",
        "Сопоставляем три варианта по масштабу, скорости, рискам и доступным ресурсам.",
        "Выбранная стратегия перехода."
      ],
      [
        "Проектирование программы изменений",
        "Выбираем 3–5 проектов; решаем, какие пилоты масштабировать, доработать или остановить, учитываем зависимости и эффект.",
        "Портфель приоритетных проектов."
      ],
      [
        "Механизмы реализации",
        "Определяем владельцев, полномочия, команду, бюджет, компетенции и технологии.",
        "Управленческая модель реализации."
      ],
      [
        "Дорожная карта и KPI",
        "Согласуем исходные и целевые показатели, сроки, контроль и порядок коррекции.",
        "План на 30/60/90 дней."
      ]
    ],
    "questionsTitle": "Три центральных вопроса",
    "questions": [
      "Что необходимо сохранить?",
      "Что необходимо изменить или перестроить?",
      "Что необходимо создать принципиально нового?"
    ],
    "scenarioTitle": "Три стратегии трансформации",
    "scenarios": [
      [
        "А. Эволюционная",
        "Постепенное улучшение существующей модели; умеренные требования к ресурсам и команде."
      ],
      [
        "Б. Целевая",
        "Концентрация ресурсов на ключевых направлениях с наибольшим ожидаемым эффектом."
      ],
      [
        "В. Радикальная",
        "Существенная перестройка бизнес-модели, структуры или принципов работы; повышенные требования и риски."
      ]
    ],
    "directionsTitle": "Шесть направлений развития",
    "directions": [
      "Стратегическое развитие",
      "Маркетинг и продажи",
      "Продукты и инновации",
      "Организация и бизнес-процессы",
      "Менеджмент и персонал",
      "Цифровизация и управление"
    ],
    "priorityTitle": "Как выбираем приоритеты",
    "priority": "Оцениваем вклад в стратегию, экономический эффект, ресурсы, готовность организации, сроки, зависимости и риски.",
    "matrix": [
      [
        "Высокий эффект · высокая готовность",
        "Запускать первыми"
      ],
      [
        "Высокий эффект · низкая готовность",
        "Подготовить ресурсы"
      ],
      [
        "Низкий эффект · высокая готовность",
        "Quick Wins, если затраты оправданы"
      ],
      [
        "Низкий эффект · низкая готовность",
        "Отложить"
      ]
    ],
    "passportTitle": "Паспорт каждого проекта",
    "passport": "Цель и конкретное изменение · владелец и команда · бюджет и ресурсы · исходный и целевой KPI, источник данных · сроки и контрольные точки · риски, зависимости и ожидаемый бизнес-эффект.",
    "roadmapTitle": "Дорожная карта 30 / 60 / 90",
    "days": "дней",
    "roadmap": [
      [
        "Запуск и мобилизация",
        "Назначаем ответственных, выделяем ресурсы, запускаем приоритетные проекты."
      ],
      [
        "Внедрение и коррекция",
        "Проверяем новые решения и промежуточные KPI, корректируем программу."
      ],
      [
        "Оценка и масштабирование",
        "Оцениваем эффект, закрепляем успешные изменения, обновляем план."
      ]
    ],
    "weekTitle": "После встречи: следующая неделя",
    "week": "Согласовать программу с руководителями, уточнить бюджеты и показатели, передать задачи владельцам функций и запустить приоритетные изменения.",
    "quality": "Критерий качества: план финансово обоснован и связан со стратегией; для каждой цели определены база, KPI, срок, бюджет и владелец. Недостающие данные фиксируются отдельно.",
    "nextTitle": "Переход к Business Transformation",
    "next": "Сессии 5–8: маркетинг и продажи, продукт и процессы, менеджмент и персонал, цифровое управление и KPI.",
    "note": "Это целевые результаты консультации, а не гарантированные финансовые показатели. Эффект зависит от качества данных и последующего внедрения.",
    "pdf": "Программа My Business (PDF)"
  },
  "en": {
    "title": "Organisation Development & Transformation",
    "kicker": "MY BUSINESS · SESSION 04 / 08",
    "checkpoint": "Checkpoint 01 · Business Strategy",
    "lead": "Move from strategic vision to a manageable change program. Define how the organisation itself needs to evolve to achieve its chosen goals.",
    "duration": "90 minutes · for owners and executives",
    "cta": "View program & request details",
    "back": "All 8 sessions",
    "resultTitle": "What you will work towards",
    "results": [
      "Assessment of organisational potential and key constraints.",
      "A transformation strategy matched to team readiness, resources and risks.",
      "A portfolio of 3–5 priority projects with expected impact.",
      "A 30/60/90-day roadmap with owners, budget and KPIs.",
      "Client document: Business Transformation Program & Roadmap."
    ],
    "uniqueTitle": "From strategy to real change",
    "unique": "The first three sessions define direction, functions and resources, decisions and innovations. Session four designs the transition itself: how the existing company can become the organisation capable of delivering the strategy.",
    "path": [
      "Current organisation",
      "Transformation program",
      "Target business model"
    ],
    "methodTitle": "Six complementary approaches",
    "methods": [
      [
        "Strategic Execution",
        "Translate strategy into initiatives."
      ],
      [
        "Value Creation",
        "Evaluate economic impact."
      ],
      [
        "Organizational Design",
        "Functions, structure and resources."
      ],
      [
        "Change Management",
        "Owner and team readiness."
      ],
      [
        "Systemic Transformation",
        "Constraints and leverage points."
      ],
      [
        "Balanced Scorecard",
        "Measurable goals and KPIs."
      ]
    ],
    "agendaTitle": "How the session works",
    "resultLabel": "Outcome",
    "minutes": "min",
    "steps": [
      [
        "Review current progress",
        "Review management feedback, decisions, pilot results and change economics.",
        "An up-to-date view of the business."
      ],
      [
        "Assess potential and constraints",
        "Explore owner and team readiness, resources, functional tensions and bottlenecks.",
        "Key constraints and growth opportunities."
      ],
      [
        "Transformation scenarios",
        "Compare three approaches by scale, speed, risks and available resources.",
        "A chosen transition strategy."
      ],
      [
        "Design the change program",
        "Select 3–5 projects; decide which pilots to scale, refine or stop, and assess dependencies and impact.",
        "A prioritised project portfolio."
      ],
      [
        "Implementation mechanisms",
        "Define owners, authority, team, budget, capabilities and technology.",
        "An implementation governance model."
      ],
      [
        "Roadmap and KPIs",
        "Agree on baselines, targets, timelines, monitoring and corrections.",
        "A 30/60/90-day plan."
      ]
    ],
    "questionsTitle": "Three central questions",
    "questions": [
      "What should be preserved?",
      "What should be changed or rebuilt?",
      "What must be created from scratch?"
    ],
    "scenarioTitle": "Three transformation strategies",
    "scenarios": [
      [
        "A. Evolutionary",
        "Gradual improvement of the current model with moderate resource and team demands."
      ],
      [
        "B. Targeted",
        "Concentrate resources on areas with the greatest expected impact."
      ],
      [
        "C. Radical",
        "Substantially redesign the business model, structure or operating principles; higher demands and risks."
      ]
    ],
    "directionsTitle": "Six development areas",
    "directions": [
      "Strategic development",
      "Marketing and sales",
      "Products and innovation",
      "Organisation and business processes",
      "Management and people",
      "Digital management"
    ],
    "priorityTitle": "How priorities are selected",
    "priority": "Assess strategic contribution, economic impact, resources, organisational readiness, timing, dependencies and risks.",
    "matrix": [
      [
        "High impact · high readiness",
        "Launch first"
      ],
      [
        "High impact · low readiness",
        "Prepare resources"
      ],
      [
        "Low impact · high readiness",
        "Quick wins when justified"
      ],
      [
        "Low impact · low readiness",
        "Defer"
      ]
    ],
    "passportTitle": "Project charter",
    "passport": "Goal and concrete change · owner and team · budget and resources · baseline and target KPI with source · milestones · risks, dependencies and expected business impact.",
    "roadmapTitle": "30 / 60 / 90-day roadmap",
    "days": "days",
    "roadmap": [
      [
        "Launch and mobilisation",
        "Assign owners, allocate resources and launch priority projects."
      ],
      [
        "Implementation and adjustment",
        "Test new solutions and interim KPIs; adjust the program."
      ],
      [
        "Evaluation and scaling",
        "Evaluate impact, embed successful changes and update the plan."
      ]
    ],
    "weekTitle": "After the meeting: next week",
    "week": "Align the program with key managers, refine budgets and indicators, assign tasks to function owners and launch priority changes.",
    "quality": "Quality criterion: the plan is financially grounded and linked to strategy; every goal has a baseline, KPI, deadline, budget and owner. Record missing data separately.",
    "nextTitle": "Move into Business Transformation",
    "next": "Sessions 5–8: marketing and sales, product and processes, management and people, digital management and KPIs.",
    "note": "These are intended consulting deliverables, not guaranteed financial results. Impact depends on data quality and implementation.",
    "pdf": "My Business program (PDF)"
  },
  "es": {
    "title": "Desarrollo y transformación organizativa",
    "kicker": "MY BUSINESS · SESIÓN 04 / 08",
    "checkpoint": "Punto de control 01 · Business Strategy",
    "lead": "De la visión estratégica a un programa de cambios gestionable. Definiremos cómo debe evolucionar la organización para alcanzar sus metas.",
    "duration": "90 minutos · para propietarios y directivos",
    "cta": "Ver programa y solicitar detalles",
    "back": "Las 8 sesiones",
    "resultTitle": "Resultados previstos",
    "results": [
      "Diagnóstico del potencial organizativo y las principales limitaciones.",
      "Estrategia de transformación ajustada al equipo, los recursos y los riesgos.",
      "Cartera de 3–5 proyectos prioritarios con impacto esperado.",
      "Hoja de ruta a 30/60/90 días con responsables, presupuesto y KPI.",
      "Documento para el cliente: Business Transformation Program & Roadmap."
    ],
    "uniqueTitle": "De la estrategia al cambio real",
    "unique": "Las tres primeras sesiones definen el rumbo, las funciones y recursos, las decisiones y la innovación. La cuarta diseña la transición: cómo la empresa actual puede convertirse en la organización capaz de ejecutar la estrategia.",
    "path": [
      "Organización actual",
      "Programa de transformación",
      "Modelo empresarial objetivo"
    ],
    "methodTitle": "Seis enfoques complementarios",
    "methods": [
      [
        "Strategic Execution",
        "Traducir la estrategia en iniciativas."
      ],
      [
        "Value Creation",
        "Evaluar el impacto económico."
      ],
      [
        "Organizational Design",
        "Funciones, estructura y recursos."
      ],
      [
        "Change Management",
        "Preparación de propietarios y equipo."
      ],
      [
        "Systemic Transformation",
        "Limitaciones y puntos de intervención."
      ],
      [
        "Balanced Scorecard",
        "Metas medibles y KPI."
      ]
    ],
    "agendaTitle": "Cómo transcurre la sesión",
    "resultLabel": "Resultado",
    "minutes": "min",
    "steps": [
      [
        "Revisión de avances",
        "Revisamos comentarios de directivos, decisiones, pilotos y economía del cambio.",
        "Visión actualizada del negocio."
      ],
      [
        "Diagnóstico de potencial y limitaciones",
        "Exploramos preparación del equipo, recursos, tensiones funcionales y obstáculos.",
        "Limitaciones y oportunidades de crecimiento."
      ],
      [
        "Escenarios de transformación",
        "Comparamos tres enfoques por alcance, velocidad, riesgos y recursos.",
        "Estrategia de transición elegida."
      ],
      [
        "Diseño del programa de cambios",
        "Elegimos 3–5 proyectos, decidimos qué pilotos ampliar, mejorar o detener y evaluamos dependencias e impacto.",
        "Cartera priorizada de proyectos."
      ],
      [
        "Mecanismos de ejecución",
        "Definimos responsables, autoridad, equipo, presupuesto, capacidades y tecnología.",
        "Modelo de gestión de la ejecución."
      ],
      [
        "Hoja de ruta y KPI",
        "Acordamos valores iniciales, objetivos, plazos, seguimiento y correcciones.",
        "Plan a 30/60/90 días."
      ]
    ],
    "questionsTitle": "Tres preguntas centrales",
    "questions": [
      "¿Qué debemos conservar?",
      "¿Qué debemos cambiar o reconstruir?",
      "¿Qué debemos crear desde cero?"
    ],
    "scenarioTitle": "Tres estrategias de transformación",
    "scenarios": [
      [
        "A. Evolutiva",
        "Mejora gradual del modelo actual, con exigencias moderadas de recursos y equipo."
      ],
      [
        "B. Focalizada",
        "Concentración de recursos en áreas de mayor impacto esperado."
      ],
      [
        "C. Radical",
        "Rediseño sustancial del modelo, la estructura o la forma de operar; mayores exigencias y riesgos."
      ]
    ],
    "directionsTitle": "Seis áreas de desarrollo",
    "directions": [
      "Desarrollo estratégico",
      "Marketing y ventas",
      "Productos e innovación",
      "Organización y procesos",
      "Gestión y personal",
      "Gestión digital"
    ],
    "priorityTitle": "Cómo elegimos prioridades",
    "priority": "Evaluamos aportación estratégica, impacto económico, recursos, preparación, plazos, dependencias y riesgos.",
    "matrix": [
      [
        "Impacto alto · preparación alta",
        "Iniciar primero"
      ],
      [
        "Impacto alto · preparación baja",
        "Preparar recursos"
      ],
      [
        "Impacto bajo · preparación alta",
        "Mejoras rápidas si se justifican"
      ],
      [
        "Impacto bajo · preparación baja",
        "Posponer"
      ]
    ],
    "passportTitle": "Ficha de cada proyecto",
    "passport": "Meta y cambio concreto · responsable y equipo · presupuesto y recursos · KPI inicial y objetivo con fuente · hitos · riesgos, dependencias e impacto esperado.",
    "roadmapTitle": "Hoja de ruta 30 / 60 / 90",
    "days": "días",
    "roadmap": [
      [
        "Inicio y movilización",
        "Asignar responsables, recursos e iniciar proyectos prioritarios."
      ],
      [
        "Implementación y ajuste",
        "Probar soluciones y KPI intermedios, ajustar el programa."
      ],
      [
        "Evaluación y ampliación",
        "Evaluar impacto, consolidar cambios exitosos y actualizar el plan."
      ]
    ],
    "weekTitle": "Después de la reunión: próxima semana",
    "week": "Acordar el programa con directivos, precisar presupuestos e indicadores, asignar tareas e iniciar cambios prioritarios.",
    "quality": "Criterio de calidad: plan fundamentado financieramente y vinculado a la estrategia; cada meta cuenta con referencia, KPI, plazo, presupuesto y responsable. Registrar datos faltantes.",
    "nextTitle": "Paso a Business Transformation",
    "next": "Sesiones 5–8: marketing y ventas, producto y procesos, gestión y personal, gestión digital y KPI.",
    "note": "Son resultados previstos de la consultoría, no garantías financieras. El impacto depende de la calidad de los datos y la ejecución.",
    "pdf": "Programa My Business (PDF en inglés)"
  }
};
const timings = [10,15,15,20,15,15];
const horizons = [30,60,90];
const route = locale => '/'+locale+'/business/session-04';
const program = locale => '/'+locale+'/business';
const valid = locale => Object.prototype.hasOwnProperty.call(copy,locale);
export function generateStaticParams(){return publicLocales.map(locale=>({locale}));}
export async function generateMetadata({params}){
  const {locale}=await params;
  if(!valid(locale)) return {title:'Not found',robots:{index:false}};
  return {metadataBase:metadataBaseFor(),title:copy[locale].title+' | My Business | Holistic House',description:copy[locale].lead,alternates:{canonical:route(locale),languages:{en:route('en'),ru:route('ru'),es:route('es'),'x-default':route('en')}}};
}
const panel=(id,title,...children)=>h('section',{id,className:styles.panel,'aria-labelledby':id+'-title'},h('h2',{id:id+'-title'},title),...children);
const paragraph=(text)=>h('p',null,text);
const cards=(items)=>h('div',{className:styles.grid},items.map(([title,detail])=>h('article',{key:title,className:styles.card},h('h3',null,title),paragraph(detail))));
export default async function Session04({params}){
 const {locale}=await params;
 if(!valid(locale)) notFound();
 const t=copy[locale];
 const cta=()=>h(Link,{href:program(locale),prefetch:false,className:styles.cta},t.cta);
 const pdf=()=>h('a',{href:businessReportPdf(locale),hrefLang:locale==='ru'?'ru':'en',className:styles.pdf},t.pdf);
 return h('main',{className:styles.page,lang:locale,'data-business-session-landing':'04'},
  h(PublicSiteHeader,{locale,showAssessmentStrip:false}),
  h('div',{className:styles.shell},
   h(Link,{href:program(locale)+'#business-day-detail-4',prefetch:false,className:styles.back},'← '+t.back),
   h('header',{className:styles.hero},h('p',{className:styles.kicker},t.kicker),h('h1',null,t.title),paragraph(t.lead),h('p',{className:styles.duration},t.duration),cta(),pdf()),
   h('p',{className:styles.checkpoint},t.checkpoint),
   panel('results',t.resultTitle,h('ul',{className:styles.results},t.results.map(x=>h('li',{key:x},x)))),
   panel('concept',t.uniqueTitle,paragraph(t.unique),h('ol',{className:styles.path},t.path.map(x=>h('li',{key:x},x)))),
   panel('agenda',t.agendaTitle,h('ol',{className:styles.steps},t.steps.map(([title,detail,outcome],i)=>h('li',{key:title,className:styles.step},h('div',{className:styles.stepTop},h('span',{className:styles.number},String(i+1).padStart(2,'0')),h('span',{className:styles.time},timings[i]+' '+t.minutes)),h('h3',null,title),paragraph(detail),h('div',{className:styles.outcome},h('strong',null,t.resultLabel),paragraph(outcome)))))),
   panel('questions',t.questionsTitle,h('ol',{className:styles.questions},t.questions.map(x=>h('li',{key:x},x)))),
   panel('scenarios',t.scenarioTitle,cards(t.scenarios)),
   panel('directions',t.directionsTitle,h('ol',{className:styles.directions},t.directions.map(x=>h('li',{key:x},x)))),
   panel('priorities',t.priorityTitle,paragraph(t.priority),cards(t.matrix)),
   panel('passport',t.passportTitle,paragraph(t.passport)),
   panel('roadmap',t.roadmapTitle,h('ol',{className:styles.roadmap},t.roadmap.map(([title,detail],i)=>h('li',{key:title},h('div',{className:styles.day},h('strong',null,horizons[i]),h('span',null,t.days)),h('div',null,h('h3',null,title),paragraph(detail)))))),
   panel('week',t.weekTitle,paragraph(t.week),h('p',{className:styles.outcome},t.quality)),
   panel('methods',t.methodTitle,cards(t.methods)),
   panel('next',t.nextTitle,paragraph(t.next),paragraph(t.note),cta(),pdf())
  )
 );
}
