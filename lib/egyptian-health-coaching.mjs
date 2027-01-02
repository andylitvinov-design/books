// Separate practitioner-led offer; never alters the goal-course session IDs or progress.
export const HEALTH_COACHING_TRADITION = 'health';
export const HEALTH_COACHING_EDITION = 'v18';
export const HEALTH_COACHING_CHANNELS = [
  ['osiris'], ['min'], ['hathor'], ['tefnut','maat'],
  ['isis'], ['amun-ra'], ['horus'], ['thoth','maat'],
];
export const HEALTH_COACHING_LEVEL_IDS = ['Ka','Ba','Ib','Khaibit','Sah','Hu','Ren','Sekhem'];
export const healthCoachingPdfLocale = locale => locale === 'ru' ? 'ru' : 'en';
export const healthCoachingPdf = locale => '/reports/egyptian-health-coaching/'+healthCoachingPdfLocale(locale)+'-'+HEALTH_COACHING_EDITION+'.pdf';
export const healthCoachingHref = locale => '/'+locale+'/business?tab=personal-goal&tradition=health';
const COPY = {
 ru:{
  tab:'Коучинг здоровья', title:'Египетские мистерии: очищение и инициация',
  eyebrow:'ЛИЧНЫЙ КОУЧИНГ · ЗДОРОВЬЕ И РЕСУРСЫ', tagline:'Индивидуальная программа · 4 или 8 дней',
  intro:'Практики самопознания в Египетской традиции: работа с внутренними ограничениями, чувствами, жизненными ресурсами и личным предназначением.',
  request:'Хочу узнать подробности программы «Египетские мистерии: очищение и инициация» (4 или 8 дней).',
  packageTitle:'Что входит в каждый день',
  package:['Символическая поддержка на месте силы с артефактом Канала','Аудиосессия настройки и символического очищения','Личный разбор состояния и запроса в контексте Канала','Персональная мини-мандала для закрепления фокуса'],
  structure:'Восемь уровней работы', phases:['Часть А. Очищение · дни 1–4','Часть Б. Инициация · дни 5–8'],
  phaseDescriptions:['На каждом занятии работаем с Ка, Ба, Иб и Хайбид.','На каждом занятии продолжаем первые четыре уровня и добавляем Сах, Ху, Рен и Секхем.'],
  levels:[['Ка','Творчество, сексуальность, жизненная сила'],['Ба','Сознание и ясность мышления'],['Иб','Душа, сердце, чувства и устремления'],['Хайбид','Тень прошлого и будущего: опыт и цели'],['Сах','Свет сознания'],['Ху','Тело Духа и смысл'],['Рен','Идентичность и предназначение'],['Секхем','Связь с космической силой в авторской традиции']],
  plan:'План программы', day:'День', focus:'Акцент сессии', channel:'Особенность Канала',
  sessions:[
    ['Осирис','Освобождение','Образ возрождения и эталонной матрицы человека.','Исследуем устаревшие убеждения, привязанности и ограничения; находим опору для нового начала.'],
    ['Мин','Сексуальность','Полнота, чувственность и праздник жизни.','Исследуем запреты на желания и удовольствие, творческую проявленность и жизненную силу.'],
    ['Хатхор','Питание и полнота жизни','Небесная полнота, забота и принятие.','Работа с дефицитом заботы и внутренней опоры, возвращение внимания к своим потребностям.'],
    ['Тефнут и Маат','Жизненная сила и гармония','Тефнут — растительная жизненная сила, влага творения и рост; Маат — эталон порядка.','Сонастраиваем естественный рост, питание и расцвет с гармонией и внутренними ценностями.'],
    ['Исида','Изящество','Проницательность и изысканные решения больших перемен малыми шагами.','Исследуем жёсткие сценарии мышления и ищем более гибкие решения через ясность и находчивость.'],
    ['Ра','Сила расцвета и масштаб','Сила и первопотенция творения.','Осмысляем ограничения собственного масштаба, намерение и связь с предназначением.'],
    ['Гор','Высшая победа','Масштаб, скорость, сила и решительность.','Исследуем страх проявленности и барьеры к действию; выбираем решительные шаги.'],
    ['Тот и Маат','Мудрость и безупречность','Ясность сознания, намерение и эталон порядка.','Проясняем установки и ценности; соотносим мысли, чувства, намерения и действия.'],
  ],
  priceTitle:'Выберите формат', priceUnit:'Обычная стоимость: €100 за сессию.', offer:'По программе со скидкой 75%: €25 за сессию. Условия акции уточняются при записи.',
  prices:[['4 дня','€100','€400'],['8 дней','€200','€800']],
  notice:'Это добровольная авторская духовная и символическая практика, а не медицинская диагностика, лечение или замена медицинской помощи. Результаты индивидуальны, гарантии исцеления нет.',
  pdfLabel:'Скачать PDF', pdfAria:'Скачать полную методичку египетского коучинга здоровья на русском', closing:'В методичке: полный план, авторские настройки по каналам и фотографии.',
  resized:'кадрировано / формат изменён',
 },
 en:{
  tab:'Health Coaching', title:'Egyptian Mysteries: Cleansing & Initiation',
  eyebrow:'PERSONAL COACHING · HEALTH & RESOURCES', tagline:'Individual program · 4 or 8 days',
  intro:'Self-exploration in the Egyptian tradition: reflect on inner limitations, emotions, personal resources and your sense of purpose.',
  request:'I would like details about Egyptian Mysteries: Cleansing & Initiation (4 or 8 days).',
  packageTitle:'What each day includes',
  package:['Symbolic support at a place of power with a channel artifact','Audio attunement and symbolic cleansing session','Personal review of your state and intention in the context of the channel','A personal mini-mandala to reinforce your focus'],
  structure:'Eight levels of practice', phases:['Part A. Cleansing · days 1–4','Part B. Initiation · days 5–8'],
  phaseDescriptions:['Every session explores Ka, Ba, Ib and Khaibit.','Every session continues the first four levels and adds Sah, Hu, Ren and Sekhem.'],
  levels:[['Ka','Creativity, sexuality and life force'],['Ba','Consciousness and clarity of thought'],['Ib','Soul, heart, feelings and aspirations'],['Khaibit','Shadow of past and future: experience and goals'],['Sah','Light of consciousness'],['Hu','Body of spirit and meaning'],['Ren','Identity and purpose'],['Sekhem','Connection to cosmic power in the author’s tradition']],
  plan:'Program outline', day:'Day', focus:'Session focus', channel:'Channel theme',
  sessions:[
    ['Osiris','Release','The archetype of renewal and the ideal human pattern.','Explore outdated beliefs, attachments and limitations; find support for a fresh start.'],
    ['Min','Sexuality','Fullness, sensuality and celebration of life.','Explore restrictions around desire and pleasure, creative expression and vitality.'],
    ['Hathor','Nourishment and fullness of life','Heavenly fullness, care and acceptance.','Explore unmet needs for care and inner support; reconnect with your own needs.'],
    ['Tefnut and Ma’at','Life force and harmony','Tefnut represents vegetal life force, moisture of creation and growth; Ma’at represents the pattern of order.','Align natural growth, nourishment and flourishing with harmony and inner values.'],
    ['Isis','Grace','Insight and refined ways to address major changes through small actions.','Explore rigid thought patterns and seek more flexible solutions with clarity and resourcefulness.'],
    ['Ra','The power to flourish and expand','The power and primordial potential of creation.','Reflect on limits to personal growth, intention and connection with your purpose.'],
    ['Horus','Higher victory','Scope, speed, strength and decisiveness.','Explore fear of visibility and barriers to action; choose decisive next steps.'],
    ['Thoth and Ma’at','Wisdom and impeccability','Clarity of consciousness, intention and the pattern of order.','Clarify beliefs and values; align thoughts, feelings, intentions and actions.'],
  ],
  priceTitle:'Choose your format', priceUnit:'Regular price: €100 per session.', offer:'Program offer, 75% off: €25 per session. Confirm availability of the offer when enquiring.',
  prices:[['4 days','€100','€400'],['8 days','€200','€800']],
  notice:'This is a voluntary, author-developed spiritual and symbolic practice, not medical diagnosis, treatment or a substitute for medical care. Individual experiences vary; healing is not guaranteed.',
  pdfLabel:'Download PDF', pdfAria:'Download the complete Egyptian health coaching guide in English', closing:'The guide includes the complete schedule, the author’s channel attunements and photographs.',
  resized:'cropped / reformatted',
 },
 es:{
  tab:'Coaching de salud', title:'Misterios egipcios: purificación e iniciación',
  eyebrow:'COACHING PERSONAL · SALUD Y RECURSOS', tagline:'Programa individual · 4 u 8 días',
  intro:'Autoexploración en la tradición egipcia: reflexiona sobre tus limitaciones, emociones, recursos personales y propósito.',
  request:'Me gustaría conocer los detalles de Misterios egipcios: purificación e iniciación (4 u 8 días).',
  packageTitle:'Qué incluye cada día',
  package:['Apoyo simbólico en un lugar de poder con un artefacto del canal','Sesión de audio de sintonización y purificación simbólica','Revisión personal de tu estado e intención en el contexto del canal','Minimandala personal para reforzar el enfoque'],
  structure:'Ocho niveles de práctica', phases:['Parte A. Purificación · días 1–4','Parte B. Iniciación · días 5–8'],
  phaseDescriptions:['En cada sesión se exploran Ka, Ba, Ib y Khaibit.','En cada sesión se continúa con los cuatro primeros niveles y se añaden Sah, Hu, Ren y Sekhem.'],
  levels:[['Ka','Creatividad, sexualidad y fuerza vital'],['Ba','Conciencia y claridad del pensamiento'],['Ib','Alma, corazón, sentimientos y aspiraciones'],['Khaibit','Sombra del pasado y futuro: experiencia y metas'],['Sah','Luz de la conciencia'],['Hu','Cuerpo del espíritu y sentido'],['Ren','Identidad y propósito'],['Sekhem','Conexión con la fuerza cósmica en la tradición del autor']],
  plan:'Plan del programa', day:'Día', focus:'Enfoque de la sesión', channel:'Tema del canal',
  sessions:[
    ['Osiris','Liberación','Arquetipo de renovación y patrón humano ideal.','Explorar creencias, apegos y límites antiguos; encontrar apoyo para volver a empezar.'],
    ['Min','Sexualidad','Plenitud, sensualidad y celebración de la vida.','Explorar restricciones al deseo y placer, expresión creativa y vitalidad.'],
    ['Hathor','Nutrición y plenitud de vida','Plenitud celestial, cuidado y aceptación.','Explorar necesidades de cuidado y apoyo interior; reconectar con tus necesidades.'],
    ['Tefnut y Maat','Fuerza vital y armonía','Tefnut representa la fuerza vital vegetal, la humedad de la creación y el crecimiento; Maat representa el orden.','Alinear crecimiento, nutrición y florecimiento con armonía y valores interiores.'],
    ['Isis','Gracia','Perspicacia y soluciones refinadas a grandes cambios mediante pequeñas acciones.','Explorar patrones rígidos y buscar soluciones más flexibles.'],
    ['Ra','Poder de florecer y ampliar','Poder y potencial primordial de la creación.','Reflexionar sobre los límites del crecimiento, la intención y el propósito.'],
    ['Horus','Victoria superior','Amplitud, velocidad, fuerza y determinación.','Explorar el miedo a expresarse y las barreras a la acción; elegir pasos concretos.'],
    ['Thot y Maat','Sabiduría e impecabilidad','Claridad de conciencia, intención y patrón de orden.','Aclarar creencias y valores; alinear pensamientos, sentimientos, intenciones y acciones.'],
  ],
  priceTitle:'Elige tu formato', priceUnit:'Precio habitual: 100 € por sesión.', offer:'Oferta del programa, 75 % de descuento: 25 € por sesión. Confirma su disponibilidad al consultar.',
  prices:[['4 días','100 €','400 €'],['8 días','200 €','800 €']],
  notice:'Práctica espiritual y simbólica voluntaria de autor, no diagnóstico ni tratamiento médico ni sustituto de atención médica. Las experiencias varían; no se garantiza la curación.',
  pdfLabel:'PDF (EN)', pdfAria:'Descargar la guía completa en inglés', closing:'La guía incluye el plan completo, las sintonizaciones del autor y fotografías.',
  resized:'recortado / formato modificado',
 }
};
export function getHealthCoaching(locale='en') {
 const lang=Object.hasOwn(COPY,locale)?locale:'en';
 return {...COPY[lang],locale:lang,sessionPhotos:HEALTH_COACHING_CHANNELS,pdfHref:healthCoachingPdf(lang),pdfLocale:healthCoachingPdfLocale(lang)};
}
