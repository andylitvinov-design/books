import sources from "./sources.generated.json";
import media from "./media.generated.json";
import psimasterSources from "./psimaster-sources.generated.json";
import psimasterMedia from "./psimaster-media.generated.json";
import psimasterSupplementalMedia from "./psimaster-supplemental-media.generated.json";
import psimasterTranslations from "./psimaster-translations.generated.json";
import legacyTranslations from "./legacy-translations.generated.json";
import tantraReikiFullArchive from "./tantra-reiki-full.generated.json";
import type { PublicLocale } from "@/lib/public-locales";

export type AcademyDirectionId = "reiki" | "mysteries" | "symbolic" | "applied" | "school" | "archive";
export type AcademyView = "programs" | "videos";
export type AcademyStatus = "current" | "historical" | "availability_unknown" | "archive_only" | "needs_review";
export type AcademyBlock = { type: "h1" | "h2" | "h3" | "h4" | "p" | "li"; text: string };

export type AcademySourceRecord = {
  sourceUrl: string;
  path: string;
  linkText: string;
  classification: string;
  routeKey: string;
  direction: AcademyDirectionId | "videos";
  logicalId: string;
  sourceLocale: "en" | "ru";
  sourceTitle?: string;
  title: string;
  content: AcademyBlock[];
  contentHash?: string | null;
  hashAlgorithm?: string;
  reviewState?: string;
  status: AcademyStatus;
  httpStatus?: number | null;
  finalUrl?: string;
  skippedRiskyBlocks?: number;
  sourceProvider?: "psitrends" | "psimaster" | "reiki-yggdrasil-canonical";
  sourceTaxonomyId?: string;
};

export type AcademyMediaRecord = {
  sourceUrl: string;
  mediaUrl: string;
  logicalId: string;
  status: string;
  sourceProvider?: "psitrends" | "psimaster" | "reiki-yggdrasil-canonical";
  sourceTaxonomyId?: string;
  lessonTitle?: string;
  lessonTitleEn?: string;
  order?: number;
  extractionMethod?: string;
};

export const academyDirections: Array<{
  id: AcademyDirectionId;
  path: string;
  image: string;
  title: Record<PublicLocale, string>;
  description: Record<PublicLocale, string>;
}> = [
  { id: "reiki", path: "reiki", image: "/academy/reiki-yggdrasil/source/basic-program.jpg", title: { en: "Reiki & Energy Systems", ru: "Рейки и энергетические системы", es: "Reiki y sistemas energéticos" }, description: { en: "Yggdrasil, Tantra Reiki, Kundalini Reiki and other symbolic energy-work study paths.", ru: "Иггдрасиль, Тантра Рейки, Кундалини Рейки и другие символические энергетические системы.", es: "Yggdrasil, Tantra Reiki, Kundalini Reiki y otras tradiciones simbólicas." } },
  { id: "mysteries", path: "mysteries", image: "/library/maya-mysteries/media/post-244-1.jpg", title: { en: "Mysteries & Ancient Traditions", ru: "Мистерии и древние традиции", es: "Misterios y tradiciones antiguas" }, description: { en: "Greek, Egyptian, Maya and archetypal study material.", ru: "Греческие, египетские, майянские и архетипические материалы.", es: "Materiales griegos, egipcios, mayas y arquetípicos." } },
  { id: "symbolic", path: "symbolic", image: "/academy/reiki-yggdrasil/source/advanced-runes.png", title: { en: "Runes, Elements & Symbolic Arts", ru: "Руны, стихии и символические искусства", es: "Runas, elementos y artes simbólicas" }, description: { en: "Runes, elements, water, talismans and symbolic practice.", ru: "Руны, стихии, вода, талисманы и символические практики.", es: "Runas, elementos, agua, talismanes y práctica simbólica." } },
  { id: "applied", path: "applied", image: "/images/holistic-house/video-posters/constellations-en-v1.webp", title: { en: "Applied Archetypal Practice", ru: "Прикладная архетипическая практика", es: "Práctica arquetípica aplicada" }, description: { en: "Applied attunement and archetypal-method learning material.", ru: "Прикладные настройки и обучение архетипическим методам.", es: "Material aplicado sobre sintonización y métodos arquetípicos." } },
  { id: "school", path: "path", image: "/academy/reiki-yggdrasil/source/school-introduction.jpg", title: { en: "Academy Path & School", ru: "Путь Академии и школа", es: "Trayectoria y escuela de la Academia" }, description: { en: "Long-form study paths, school structure and historical faculties.", ru: "Долгие учебные пути, структура школы и исторические факультеты.", es: "Trayectorias largas, estructura de la escuela y facultades históricas." } },
  { id: "archive", path: "archive", image: "/academy/reiki-yggdrasil/source/program-overview.jpg", title: { en: "Archive", ru: "Архив", es: "Archivo" }, description: { en: "Historical programs, festivals and previous Academy material.", ru: "Исторические программы, фестивали и прежние материалы Академии.", es: "Programas históricos, festivales y materiales anteriores de la Academia." } },
];

export const academyProgramTitles: Record<string, Record<PublicLocale, string>> = {
  "applied/archetypal-attunements": { en: "Archetypal Attunements", ru: "Архетипические настройки", es: "Sintonizaciones arquetípicas" },
  "applied/archetypal-therapy/program": { en: "Archetypal Therapy", ru: "Архетипическая терапия", es: "Terapia arquetípica" },
  "applied/archetypal-therapy/big-figures": { en: "Big Figures — Archetypal Program", ru: "Большие фигуры — архетипическая программа", es: "Grandes figuras — programa arquetípico" },
  "applied/body-psychotherapy-bodynamics": { en: "Body Psychotherapy — Bodynamics Archive", ru: "Телесная психотерапия — Бодинамика", es: "Psicoterapia corporal — Bodynamics" },
  "applied/business/demiurges-of-creation": { en: "Demiurges of Creation — Business Hypno-Coaching", ru: "Демиурги Творения — гипнокоучинг для бизнеса", es: "Demiurgos de la creación — hipnocoaching empresarial" },
  "applied/energy-massage": { en: "Energy Massage — Historical Course", ru: "Энергетические массажи — исторический курс", es: "Masaje energético — curso histórico" },
  "applied/hypnotherapy-regressions": { en: "Hypnotherapy & Regression Imagery", ru: "Гипнотерапия и регрессионные образы", es: "Hipnoterapia e imágenes regresivas" },
  "applied/imagery-therapy-symboldrama": { en: "Imagery Therapy — Symboldrama", ru: "Образная терапия — Символдрама", es: "Terapia de imágenes — Symboldrama" },
  "applied/imagery-therapy/mirrorland": { en: "Imagery Therapy — Mirrorland", ru: "Образная терапия — Зазеркалье", es: "Terapia de imágenes — Más allá del espejo" },
  "applied/sexual-energy-greek-gods": { en: "Sexual Energy & Greek Love Archetypes", ru: "Сексуальная энергетика и Греческие Боги Любви", es: "Energía sexual y arquetipos griegos del amor" },
  "applied/tantric-healing": { en: "Tantric Healing — Historical Program", ru: "Тантрическое целительство — историческая программа", es: "Sanación tántrica — programa histórico" },
  "archive/circle-of-eros": { en: "Circle of Eros — Historical Marathon", ru: "Круг Эроса — исторический марафон", es: "Círculo de Eros — maratón histórico" },
  "archive/dionysian-tantra-club": { en: "Temple of Love — Dionysian Tantra Archive", ru: "Храм Любви — архив Дионисийской Тантры", es: "Templo del Amor — archivo de Tantra Dionisíaco" },
  "archive/dionysus-dreams-marathon": { en: "Dreams in Dionysus — Historical Marathon", ru: "Марафон Мечты в энергиях Диониса", es: "Sueños con Dioniso — maratón histórico" },
  "archive/constellations-of-love": { en: "Constellations of Love — Historical Program", ru: "Расстановки любви — историческая программа", es: "Constelaciones del amor — programa histórico" },
  "archive/events": { en: "Academy Events Archive", ru: "Архив мероприятий Академии", es: "Archivo de eventos de la Academia" },
  "archive/festival": { en: "Festival Archive", ru: "Архив фестиваля", es: "Archivo del festival" },
  "archive/festival-details": { en: "Festival Details", ru: "Материалы фестиваля", es: "Detalles del festival" },
  "elements/elemental-magic": { en: "Elemental Magic", ru: "Магия стихий", es: "Magia de los elementos" },
  "elements/water": { en: "Water Magic", ru: "Магия воды", es: "Magia del agua" },
  "history": { en: "Academy of Temple Arts — History", ru: "История Академии храмовых искусств", es: "Historia de la Academia de Artes del Templo" },
  "history/student-experiences": { en: "Student Experiences — MAAT Archive", ru: "Отзывы студентов — архив МААТ", es: "Experiencias de estudiantes — archivo MAAT" },
  "mysteries/archetypes-of-gods": { en: "Great Mysteries: Archetypes of the Gods", ru: "Большие мистерии: Архетипы Богов", es: "Grandes misterios: Arquetipos de los dioses" },
  "mysteries/egypt/high-wisdom": { en: "High Wisdom of the Egyptian Gods", ru: "Высокая мудрость Египетских Богов", es: "Alta sabiduría de los dioses egipcios" },
  "mysteries/greece-rome/beauty-and-power": { en: "Beauty & Power of Antiquity — Greece & Rome", ru: "Красота и Сила Античности — Греция и Рим", es: "Belleza y poder de la Antigüedad — Grecia y Roma" },
  "mysteries/maya-aztec/feathered-serpent": { en: "Maya & Aztec Mysteries — Feathered Serpent", ru: "Мистерии Майя и Ацтеков — Пернатый Змей", es: "Misterios mayas y aztecas — Serpiente Emplumada" },
  "mysteries/slavic/fairy-tales-mysteries": { en: "Slavic Fairy Tales & Mysteries", ru: "Славянские сказки и мистерии", es: "Cuentos y misterios eslavos" },
  "mysteries/slavic/shamanism": { en: "Slavic Shamanism — Historical Course", ru: "Славянский шаманизм — исторический курс", es: "Chamanismo eslavo — curso histórico" },
  "mysteries/zoroastrism/eastern-magic": { en: "Zoroastrianism & Eastern Magic", ru: "Зороастризм и Магия Востока", es: "Zoroastrismo y magia oriental" },
  "mysteries/archetypes-of-love": { en: "Lesser Mysteries: Archetypes of Love", ru: "Малые мистерии: Архетипы любви", es: "Misterios menores: Arquetipos del amor" },
  "mysteries/egyptian-hypno-course": { en: "Egyptian Hypno-Coaching Course", ru: "Гипно-коучинг: Египетский курс", es: "Hipnocoaching: curso egipcio" },
  "mysteries/guidance-of-gods": { en: "Guidance of the Gods", ru: "Подсказки Богов", es: "Guía de los dioses" },
  "mysteries/hypno-love": { en: "Hypno-Coaching of Love", ru: "Гипно-коучинг любви", es: "Hipnocoaching del amor" },
  "mysteries/initiations": { en: "Mysteries & Initiations", ru: "Мистерии и инициации", es: "Misterios e iniciaciones" },
  "path/magister-archetypal-therapies": { en: "Historical Magister Program — Archetypal Therapies & Shamanism", ru: "Историческая программа Magister — архетипические терапии и шаманизм", es: "Programa histórico Magister — terapias arquetípicas y chamanismo" },
  "reiki/free-energy-healing": { en: "Energy Healing — Introductory Course", ru: "Введение в энергетическую практику", es: "Introducción a la práctica energética" },
  "reiki/master-shamanic-healing": { en: "Reiki Yggdrasil — Shamanic Practice Program", ru: "Рейки Иггдрасиль — программа шаманской практики", es: "Reiki Yggdrasil — programa de práctica chamánica" },
  "reiki/kundalini-reiki": { en: "Kundalini Reiki — 3 Levels", ru: "Кундалини Рейки — 3 ступени", es: "Kundalini Reiki — 3 niveles" },
  "reiki/tantra-reiki": { en: "Tantra Reiki", ru: "Тантра Рейки", es: "Tantra Reiki" },
  "reiki/yggdrasil": { en: "Tao Reiki Yggdrasil", ru: "Дао Рейки Иггдрасиль", es: "Tao Reiki Yggdrasil" },
  "reiki/yggdrasil/faq": { en: "Reiki Yggdrasil — FAQ", ru: "Рейки Иггдрасиль — вопросы и ответы", es: "Reiki Yggdrasil — preguntas frecuentes" },
  "runes/northern-runes": { en: "Northern Rune Tradition", ru: "Северная магия рун", es: "Tradición rúnica del norte" },
  "runes/runes-business": { en: "Runes & Business", ru: "Руны и бизнес", es: "Runas y negocios" },
  "symbolic/artifacts-talismans": { en: "Artifacts & Talismans", ru: "Артефакты и талисманы", es: "Artefactos y talismanes" },
  "symbolic/scandinavian-mysteries": { en: "Scandinavian Runic Mysteries", ru: "Северные Скандинавские мистерии рун", es: "Misterios rúnicos escandinavos" },
  "symbolic/tarot/major-arcana-mysteries": { en: "Western Magic & Major Arcana Mysteries", ru: "Западная магия и Мистерии Арканов Таро", es: "Magia occidental y misterios de los Arcanos Mayores" },
  "traditions/egypt": { en: "Mysteries of Egypt", ru: "Мистерии Египта", es: "Misterios de Egipto" },
  "traditions/greece": { en: "Mysteries of Greece", ru: "Мистерии Греции", es: "Misterios de Grecia" },
  "videos/egypt-osiris": { en: "Egypt — Osiris", ru: "Египет — Осирис", es: "Egipto — Osiris" },
  "videos/energy-pump-ups": { en: "Energy Practice Video Course", ru: "Видео-курс «Подкачки»", es: "Videocurso de prácticas energéticas" },
  "videos/greek-mysteries-demeter": { en: "Greek Mysteries — Demeter", ru: "Греческие мистерии — Деметра", es: "Misterios griegos — Deméter" },
  "videos/greek-mysteries-dionysus": { en: "Greek Mysteries — Dionysus", ru: "Мистерии Диониса", es: "Misterios griegos — Dioniso" },
  "videos/maya-archetypes": { en: "Maya Archetypes", ru: "Архетипы Майя", es: "Arquetipos mayas" },
  "videos/planetary-power": { en: "Planetary Power", ru: "Сила планет", es: "Poder planetario" },
  "videos/strength-protection": { en: "Strength & Protection Meditations", ru: "Медитации силы и защиты", es: "Meditaciones de fuerza y protección" },
  "videos/sun-meditations": { en: "Sun Meditations", ru: "Медитации Солнца", es: "Meditaciones del Sol" },
};

export function academyDisplayTitle(record: AcademySourceRecord, locale: PublicLocale) {
  return academyProgramTitles[record.logicalId]?.[locale] ?? record.title;
}

export const academyCopy = {
  en: { title: "Academy", lead: "Structured learning paths from the PsiTrends and PsiMaster teaching archives, now organized inside Holistic House.", programs: "Programs", videos: "Videos", allPrograms: "Learning directions", videoCollections: "Video courses & meditations", back: "Academy", source: "Original source", sourceLanguage: "Original material in", en: "English", ru: "Russian", historical: "Historical program", availability_unknown: "Availability unknown", current: "Current", archive_only: "Archive only", needs_review: "Needs review", filtered: "Legacy prices, registration or claims were omitted from the public migration.", reading: "Library & reading", services: "Individual work", noContent: "The source page is preserved in the migration manifest, but its body needs manual review before publication." },
  ru: { title: "Академия", lead: "Учебные направления из архивов PsiTrends и PsiMaster, теперь структурированные внутри Holistic House.", programs: "Программы", videos: "Видео", allPrograms: "Направления обучения", videoCollections: "Видео-курсы и медитации", back: "Академия", source: "Оригинальный источник", sourceLanguage: "Оригинальный материал на", en: "английском", ru: "русском", historical: "Историческая программа", availability_unknown: "Актуальность уточняется", current: "Актуальная", archive_only: "Только архив", needs_review: "Требует проверки", filtered: "Старые цены, регистрационные блоки и спорные заявления не перенесены в публичный текст.", reading: "Библиотека и материалы", services: "Индивидуальная работа", noContent: "Источник сохранён в манифесте миграции, но текст требует ручной проверки перед публикацией." },
  es: { title: "Academia", lead: "Rutas de aprendizaje de los archivos de PsiTrends y PsiMaster, ahora organizadas dentro de Holistic House.", programs: "Programas", videos: "Videos", allPrograms: "Áreas de aprendizaje", videoCollections: "Videocursos y meditaciones", back: "Academia", source: "Fuente original", sourceLanguage: "Material original en", en: "inglés", ru: "ruso", historical: "Programa histórico", availability_unknown: "Disponibilidad por confirmar", current: "Actual", archive_only: "Solo archivo", needs_review: "Pendiente de revisión", filtered: "Los precios, formularios de inscripción y afirmaciones antiguas se omitieron de la migración pública.", reading: "Biblioteca y lecturas", services: "Trabajo individual", noContent: "La fuente está preservada en el manifiesto de migración, pero el texto requiere revisión manual antes de publicarse." },
} as const;

const sourceRecords = [...(sources as AcademySourceRecord[]), ...(psimasterSources as AcademySourceRecord[])];
const mediaRecords = [...(media as AcademyMediaRecord[]), ...(psimasterMedia as AcademyMediaRecord[]), ...(psimasterSupplementalMedia as AcademyMediaRecord[])];

const academyCuratedPublicBlocks: Partial<Record<string, Partial<Record<AcademySourceRecord["sourceLocale"], AcademyBlock[]>>>> = {
  "reiki/tantra-reiki": tantraReikiFullArchive.blocks as Partial<Record<AcademySourceRecord["sourceLocale"], AcademyBlock[]>>,
  "mysteries/initiations": {
    ru: [
      { type: "h2", text: "Мистерии и инициации — обзор" },
      { type: "p", text: "Архивная программа PsiTrends объединяет архетипические расстановки, символические инициации и практики разных традиций как способы исследования личного запроса, отношений, целей и внутренних конфликтов." },
      { type: "h2", text: "Основные направления" },
      { type: "h3", text: "Архетипические мистерии любви" },
      { type: "p", text: "Исследование внутренних частей и образов души через расстановочную форму: скрытые напряжения, желания, страхи и отношения с собственными архетипическими фигурами." },
      { type: "h3", text: "Инициация в Канал" },
      { type: "p", text: "Исторический формат включал символическую сонастройку с выбранной традицией, создание мандалы и работу с личным артефактом как с фокусом внимания и смысла." },
      { type: "li", text: "Анализ качеств выбранного архетипического Канала в расстановочном поле." },
      { type: "li", text: "Исследование внутренних ограничений и конфликтов относительно этих качеств." },
      { type: "li", text: "Закрепление переживания через образную / гипнотическую практику и исторический ритуал инициации." },
      { type: "h3", text: "Руны и бизнес" },
      { type: "p", text: "Отдельное направление использовало скандинавские рунические архетипы как символическую модель для анализа целей, вариантов решения и личной стратегии." },
      { type: "h3", text: "Архетипическая диагностика и поддержка" },
      { type: "p", text: "В архиве также описаны системные расстановки, работа с рунами, Таро и образами богов как способы структурировать ситуацию и сформулировать возможные действия." },
      { type: "p", text: "Страница сохранена как историческое описание методов Академии. Старые цены, регистрационные предложения и обещания результата не переносятся как актуальные условия." }
    ]
  },
  "mysteries/hypno-love": {
    ru: [
      { type: "h2", text: "Гипно-коучинг любви — структура курса" },
      { type: "p", text: "Архив PsiTrends описывает курс как цикл из восьми и более встреч, где жизненные стадии исследуются через архетипы греческой традиции, расстановочную работу и образные практики." },
      { type: "h3", text: "1. Зарождение — Эрос" },
      { type: "p", text: "Тема начала жизненного импульса, желания жить и контакта с Эросом как символом зарождения." },
      { type: "h3", text: "2. Рождение — Кибела и Зевс" },
      { type: "p", text: "Фундамент личности, право существовать и образы Великой Матери и Великого Отца как внутренних опор." },
      { type: "h3", text: "3. Желание — Деметра, Персефона, Психея" },
      { type: "p", text: "Право желать, понимать собственные потребности, принимать заботу и исследовать образ внутреннего ребёнка и души." },
      { type: "h3", text: "4. Автономия — Артемида" },
      { type: "p", text: "Контакт со своими интересами, границами и способностью выбирать собственное направление." },
      { type: "h3", text: "5. Воля — Афина" },
      { type: "p", text: "Способность действовать, добиваться выбранного и доводить начатое до результата." },
      { type: "h3", text: "6. Любовь и сексуальность — Афродита и Дионис" },
      { type: "p", text: "Темы любви к себе, отношений, привлекательности, мужского и женского образа и права проявляться." },
      { type: "h3", text: "7. Ценность — Геката" },
      { type: "p", text: "Исследование собственного голоса, взглядов, талантов и способности быть услышанным." },
      { type: "h3", text: "8. Признание — Гера и Гестия" },
      { type: "p", text: "Принадлежность, уважение, место в группе и способность быть в связи с другими, не теряя себя." },
      { type: "p", text: "Старые терапевтические обещания и регистрационные блоки PsiTrends не публикуются как актуальные утверждения; здесь сохраняется образовательная структура курса." }
    ]
  },
  "mysteries/egyptian-hypno-course": {
    ru: [
      { type: "h2", text: "Египетский курс — восемь шагов" },
      { type: "p", text: "В архиве PsiTrends Египетский курс соединяет символику египетских архетипов с восьмишаговой моделью работы с личной или проектной целью." },
      { type: "h3", text: "1. Первичный анализ — Хатхор" },
      { type: "p", text: "Прояснение ситуации, желаний и исходного запроса. В исходном курсе этот этап символически связывался с КА — «витальной силой»." },
      { type: "h3", text: "2. Ясность — Тот" },
      { type: "p", text: "Выбор фокуса, отделение существенного от лишнего и формулировка цели. В терминологии архива здесь использовался образ БА — «тела сознания»." },
      { type: "h3", text: "3. Решение — Исида" },
      { type: "p", text: "Поиск вариантов и превращение идеи в более ясный план. Исторический текст связывал этот шаг с ИБ — символическим «телом интуиции»." },
      { type: "h3", text: "4. Действия — Гор" },
      { type: "p", text: "Переход от плана к действиям, контактам и необходимым ресурсам. В архиве этому соответствовал образ Хайбид — «тела действий»." },
      { type: "h3", text: "5. Освобождение от ограничений — Осирис" },
      { type: "p", text: "Исследование внутренних страхов, установок и привычных ограничений, которые мешают движению. Источник использовал здесь образ САХ — «тела света / масштаба»." },
      { type: "h3", text: "6. Ресурсы — Мин" },
      { type: "p", text: "Поиск новых идей, людей, возможностей и дополнительных ресурсов для проекта. В историческом словаре курса этот шаг связывался с СЕКХЕМ — «телом силы»." },
      { type: "h3", text: "7. Масштаб — Ра" },
      { type: "p", text: "Расширение горизонта задачи и исследование следующего уровня проявленности. В исходном материале использовался образ РЕН — «тела сути / имени»." },
      { type: "h3", text: "8. Новое видение — Маат" },
      { type: "p", text: "Переоценка направления, образа себя, миссии и возможных новых путей развития. Исторический текст связывал финальный шаг с ХУ — образом «тела духа»." },
      { type: "p", text: "Это историческая структура курса. Утверждения о здоровье, гарантированном достижении целей и старые условия регистрации не переносятся как действующие обещания." }
    ]
  },
  "mysteries/guidance-of-gods": {
    ru: [
      { type: "h2", text: "Подсказки Богов — архетипическое чтение" },
      { type: "p", text: "Материал PsiTrends описывает этот подход как работу с древними архетипическими системами для дополнительного взгляда на ситуацию. Человек выбирает традицию и формулирует вопрос, а символический материал используется для размышления о возможных решениях." },
      { type: "h2", text: "Традиции и символические системы" },
      { type: "p", text: "В архиве перечислены греческий, египетский, скандинавский, даосский пантеоны, образы Майя и Ацтеков, а также фигуры Сефиротической традиции." },
      { type: "h2", text: "Процесс" },
      { type: "h3", text: "1. Постановка цели" },
      { type: "p", text: "Сначала уточняется проблема и формулируется вопрос или цель." },
      { type: "h3", text: "2. Архетипический совет" },
      { type: "p", text: "Затем выбранная традиция используется как символическая рамка для поиска ассоциаций, подсказок и вариантов действия." },
      { type: "h3", text: "3. Интеграция" },
      { type: "p", text: "Полученный материал переводится в конкретные наблюдения и действия, которые человек может проверить в реальной ситуации." },
      { type: "h2", text: "Руническая линия" },
      { type: "p", text: "Отдельный шестисессионный блок использует пары рун — Феху; Уруз и Турисаз; Альгиз и Райдо; Вуньо и Манназ; Кеназ и Гебо — как последовательность тем от вариантов и движения к опоре, самооценке и выражению идей." },
      { type: "p", text: "Старые заявления об энергетическом воздействии, медицинских результатах, цены и регистрационные предложения оставлены в источнике и не представлены здесь как проверенные эффекты или актуальные условия." }
    ]
  },
  "mysteries/archetypes-of-love": {
    en: [
      { type: "h2", text: "Mysteries of Love — course map" },
      { type: "p", text: "This course is a series of personal constellation-mysteries, each devoted to a particular theme for inner transformation. The PsiTrends archive describes an archetypal journey through relationships, desire, intimacy, identity and the symbolic “light and shadow” parts of the psyche." },
      { type: "h3", text: "1. Eros and libido" },
      { type: "p", text: "Exploring desire, vitality, hidden wishes and tensions around the life impulse." },
      { type: "h3", text: "2. Love and sexuality" },
      { type: "p", text: "Questions of pleasure, passion, fears, restrictions and permission to experience closeness." },
      { type: "h3", text: "3. Yin and Yang" },
      { type: "p", text: "Receiving and acting, openness to support, creativity and the balance of receptive and active qualities." },
      { type: "h3", text: "4. Feminine and masculine" },
      { type: "p", text: "Relationships with maternal and paternal images, women and men, attraction and inner masculine/feminine qualities." },
      { type: "h3", text: "5. Love and rejection" },
      { type: "p", text: "Patterns of rejecting others, feeling rejected, and excluding parts of oneself." },
      { type: "h3", text: "6. Closeness and freedom" },
      { type: "p", text: "The tension between intimacy and autonomy and the personal meaning of both." },
      { type: "h3", text: "7. Light and Shadow — Lilith, Eve and Adam" },
      { type: "p", text: "Using mythic figures to explore disowned wishes, fears, power and identity." },
      { type: "h3", text: "8. Life and death" },
      { type: "p", text: "Change, endings, beginnings and what may need to be released when a new phase starts." },
      { type: "p", text: "The page preserves the historical course structure without reproducing legacy therapeutic guarantees or promotional offers." }
    ],
    ru: [
      { type: "h2", text: "Малые мистерии: Архетипы любви" },
      { type: "p", text: "Этот курс — серия личных расстановок-мистерий по отдельным темам для внутренней трансформации. В архиве PsiTrends программа представлена как исследование отношений, желания, близости, свободы и внутренних мужских и женских образов через расстановочную форму." },
      { type: "h3", text: "1. Эрос и либидо" },
      { type: "p", text: "Исследование желания, жизненного импульса и скрытых напряжений." },
      { type: "h3", text: "2. Любовь и сексуальность" },
      { type: "p", text: "Темы удовольствия, страсти, страхов и разрешения быть в близости." },
      { type: "h3", text: "3. Инь и Ян" },
      { type: "p", text: "Баланс принимающего и действующего начала, открытость поддержке и творчеству." },
      { type: "h3", text: "4. Женское и мужское" },
      { type: "p", text: "Контакт с материнскими и отцовскими образами, отношениями с мужчинами и женщинами и собственными полярностями." },
      { type: "h3", text: "5. Любовь и отвержение" },
      { type: "p", text: "Исследование переживания отвержения и тех частей себя, которые человек склонен исключать." },
      { type: "h3", text: "6. Близость и свобода" },
      { type: "p", text: "Личный баланс между автономией и способностью углубляться в отношения." },
      { type: "h3", text: "7. Свет и Тень — Лилит, Ева и Адам" },
      { type: "p", text: "Мифологические фигуры используются как язык для исследования вытесненных желаний, страхов и силы." },
      { type: "h3", text: "8. Жизнь и смерть" },
      { type: "p", text: "Тема завершений, переходов и рождения нового этапа." },
      { type: "p", text: "Сохранена структура курса; старые рекламные и терапевтические обещания не переносятся как актуальные утверждения." }
    ]
  },
  "runes/runes-business": {
    en: [
      { type: "h2", text: "Runes & Business — program structure" },
      { type: "p", text: "The archived program uses Scandinavian runes and mythic figures as symbolic models for situation analysis, intuition, planning and decision-making in personal and business contexts." },
      { type: "h3", text: "Level 1 — Runic diagnostics" },
      { type: "p", text: "Choosing a direction and learning the basic symbolic language through figures such as Valkyries and Norns." },
      { type: "h3", text: "Level 2 — In-depth diagnostics" },
      { type: "p", text: "Comparing options through a model of 24 runic streams and practicing multi-angle situation analysis." },
      { type: "h3", text: "Level 3 — Gods and larger archetypes" },
      { type: "p", text: "Working with Scandinavian mythic figures as a framework for advice, perspective and ritual symbolism." },
      { type: "h3", text: "Level 4 — practical rune work" },
      { type: "p", text: "Applying the symbolic system to concrete questions in projects, relationships and personal goals." },
      { type: "h3", text: "Level 5 — artifacts and Yggdrasil worlds" },
      { type: "p", text: "Study of the main Scandinavian deities, the Yggdrasil cosmology and symbolic artifact-making." },
      { type: "p", text: "Legacy duration, certification, pricing and effectiveness claims are not treated as current promises on Holistic House." }
    ],
    ru: [
      { type: "h2", text: "Руны и бизнес — структура программы" },
      { type: "p", text: "Архивная программа использует скандинавские руны и мифологические фигуры как символические модели для анализа ситуации, интуиции, планирования и принятия решений." },
      { type: "h3", text: "1 уровень — руническая диагностика" },
      { type: "p", text: "Выбор направления и знакомство с символическим языком через образы Валькирий, Норн и других фигур северной традиции." },
      { type: "h3", text: "2 уровень — углублённая диагностика" },
      { type: "p", text: "Сравнение вариантов через модель 24 рунических потоков и многогранный анализ ситуации." },
      { type: "h3", text: "3 уровень — Боги и большие архетипы" },
      { type: "p", text: "Скандинавские мифологические фигуры как рамка для получения новых перспектив и символической ритуальной работы." },
      { type: "h3", text: "4 уровень — практическое применение" },
      { type: "p", text: "Применение рунического языка к конкретным вопросам проектов, отношений и личных целей." },
      { type: "h3", text: "5 уровень — артефакты и миры Иггдрасиля" },
      { type: "p", text: "Знакомство с основными фигурами скандинавского пантеона, космологией Иггдрасиля и символической работой с артефактами." },
      { type: "p", text: "Старые сроки, цены, сертификационные и рекламные обещания сохранены только в исходном архиве и не публикуются как действующие условия." }
    ]
  },
  "elements/water": {
    en: [
      { type: "h2", text: "Water Magic — symbolic study of the Minor Arcana" },
      { type: "p", text: "Although this legacy source sits under an English URL, its surviving body is in Russian. It presents Water Magic as a branch of the Academy’s Elemental Magic curriculum using the Minor Arcana of Tarot as symbolic states for reflection, perception and goal work." },
      { type: "h2", text: "How the material is organised" },
      { type: "p", text: "For each card the source explains an idea, a set of key glyphs and a short verse used as a focusing aid. The sequence runs from the lower numbered cards toward Pages and Aces, with each degree building on previous practice." },
      { type: "h2", text: "Water themes" },
      { type: "p", text: "The archive associates the Water element with memory, personal story, branding and how a person or project is perceived." },
      { type: "h3", text: "2 of Water — looking back" },
      { type: "p", text: "A symbolic exercise for revisiting earlier turning points, separating from an old narrative and identifying alternative possibilities." },
      { type: "h3", text: "3 of Water — growth and scaling" },
      { type: "p", text: "A symbolic exercise for sensing a process, seeing strategy and directing attention toward growth." },
      { type: "p", text: "The original page contains old prices, promotions and strong outcome claims; Holistic House preserves the study map without presenting those as current or verified effects." }
    ]
  },
  "symbolic/artifacts-talismans": {
    en: [
      { type: "h2", text: "Artifacts & Talismans — curriculum" },
      { type: "p", text: "The PsiTrends archive frames this as a specialization in symbolic object-making and ritual space design. Holistic House preserves it as historical/esoteric study material rather than as a claim that objects have guaranteed external effects." },
      { type: "h3", text: "Creating Places of Power" },
      { type: "p", text: "Designing intentional spaces and using place, objects and ritual structure as supports for attention and practice." },
      { type: "h3", text: "Western Mandalas" },
      { type: "p", text: "Constructing geometric and symbolic diagrams to focus a chosen theme or intention." },
      { type: "h3", text: "Artifacts and Amulets" },
      { type: "p", text: "Creating physical symbolic objects for themes such as protection, love, relationships or prosperity within the course’s ritual framework." },
      { type: "h3", text: "Taoist Talismans" },
      { type: "p", text: "Study of scroll talismans, elemental symbolism and ritual algorithms attributed to Taoist traditions." },
      { type: "h3", text: "Ifrits and symbolic helpers" },
      { type: "p", text: "An advanced historical module describing the construction of imagined or ritual “helpers” linked to an artifact." },
      { type: "h3", text: "Kabbalistic talisman work" },
      { type: "p", text: "Use of Kabbalistic symbols and ritual structure in the design of talismans." },
      { type: "h3", text: "Shrines, living icons and astral helpers" },
      { type: "p", text: "Creating shrine-like compositions and symbolic figures used as anchors for contemplative or ritual practice." },
      { type: "h2", text: "Talisman, amulet and artifact — distinction in the backup archive" },
      { type: "p", text: "A separate preserved PsiTrends/Quix page distinguishes three historical categories. A talisman is described as a symbolic written formula or mandala representing an intention; an amulet as a personal carried object associated with a chosen intention; and an artifact as a larger symbolic 'object of power' used within the course's ritual framework." },
      { type: "p", text: "The source also grouped some archetypal mandalas under the artifact category. Holistic House preserves this terminology as historical/esoteric classification rather than a verified claim that an object can produce effects at a distance." },
      { type: "p", text: "Promotional promises, business case-study outcomes and claims of immediate magical efficacy from the legacy page are deliberately excluded." }
    ]
  },
  "mysteries/archetypes-of-gods": {
    en: [
      { type: "h2", text: "Great Mysteries — Archetypes of the Gods" },
      { type: "p", text: "The PsiTrends archive presents this material as an archetypal method for looking at a life, relationship or business question through figures from ancient mythological traditions." },
      { type: "h2", text: "How the method was structured" },
      { type: "h3", text: "1. Formulate the question" },
      { type: "p", text: "The first step is to clarify the situation and define a concrete question or intention." },
      { type: "h3", text: "2. Choose an archetypal lens" },
      { type: "p", text: "A mythological figure or tradition is used as a symbolic perspective for associations, reflection and new ways of seeing the problem." },
      { type: "h3", text: "3. Translate symbols into action" },
      { type: "p", text: "The useful part of the reading is brought back to practical observations, decisions or experiments that can be tested in ordinary life." },
      { type: "h2", text: "Traditions represented in the archive" },
      { type: "p", text: "The source material references Egyptian, Greek, Scandinavian, Taoist, Maya/Aztec and Kabbalistic archetypal systems." },
      { type: "h2", text: "Egyptian archetypes" },
      { type: "p", text: "Isis is associated with communication and non-obvious solutions; Hathor with support and beginning; Maat with balance and checking a situation; Thoth with learning and perspective; Horus with action; Ra with scale and vision; Osiris with endings and letting go." },
      { type: "p", text: "Holistic House preserves these as symbolic and educational descriptions. Legacy prices, claims of supernatural influence, guaranteed predictions and promotional promises are intentionally not presented as verified effects or current offers." }
    ],
    ru: [
      { type: "h2", text: "Большие мистерии — Архетипы Богов" },
      { type: "p", text: "В архиве PsiTrends этот материал построен как архетипический способ посмотреть на жизненный, отношенческий или бизнес-вопрос через образы древних мифологических традиций." },
      { type: "h2", text: "Как была устроена работа" },
      { type: "h3", text: "1. Сформулировать вопрос" },
      { type: "p", text: "Сначала уточняется ситуация и формулируется конкретный вопрос или намерение." },
      { type: "h3", text: "2. Выбрать архетипическую оптику" },
      { type: "p", text: "Мифологическая фигура или традиция используется как символическая перспектива для ассоциаций, размышления и нового взгляда на проблему." },
      { type: "h3", text: "3. Перевести символы в действия" },
      { type: "p", text: "Полезные наблюдения переводятся в решения, шаги или эксперименты, которые можно проверить в обычной жизни." },
      { type: "h2", text: "Традиции в архиве" },
      { type: "p", text: "В исходных материалах упоминаются египетская, греческая, скандинавская, даосская, майянская/ацтекская и каббалистическая архетипические системы." },
      { type: "h2", text: "Египетские архетипы" },
      { type: "p", text: "Исида связана с коммуникацией и нестандартными решениями; Хатхор — с поддержкой и началом; Маат — с балансом и проверкой ситуации; Тот — с обучением и перспективой; Гор — с действием; Ра — с масштабом и видением; Осирис — с завершением и отпусканием." },
      { type: "p", text: "Holistic House сохраняет эти описания как символический и образовательный материал. Старые цены, заявления о сверхъестественном воздействии, гарантированных предсказаниях и рекламные обещания намеренно не публикуются как проверенные эффекты или актуальные предложения." }
    ]
  },
  "elements/elemental-magic": {
    en: [
      { type: "h2", text: "Elemental Magic — course structure" },
      { type: "p", text: "The PsiTrends archive presents Elemental Magic as a symbolic study of the Minor Arcana of Tarot within the Sephirotic tradition, using the four elements as a framework for attention, reflection and goal modelling." },
      { type: "h2", text: "Four-element framework" },
      { type: "p", text: "Air is associated with options, ideas and movement; Fire with vitality and action; Earth with material structure and resources; Water with memory, perception and emotional meaning." },
      { type: "h2", text: "Progression through the Minor Arcana" },
      { type: "p", text: "The archived curriculum moves through numbered Minor Arcana and later Pages and Aces. Each card is introduced through its central idea, key symbols or glyphs, and a short focusing text." },
      { type: "h3", text: "Introductory study" },
      { type: "p", text: "Learning the symbolic language of the elements and noticing how different states affect perception, choices and a chosen goal." },
      { type: "h3", text: "Applied practice" },
      { type: "p", text: "Exercises with mandalas and symbolic models are used to compare perspectives and organise a project or personal intention." },
      { type: "h3", text: "Advanced historical modules" },
      { type: "p", text: "The legacy course also references elemental spirits, ritual initiations and deeper Sephirotic material. Holistic House presents these as historical/esoteric study topics rather than claims of objective supernatural effects." },
      { type: "p", text: "Old promotions, prices, registration offers, effectiveness claims and certification language are omitted from the current public presentation." }
    ],
    ru: [
      { type: "h2", text: "Магия Стихий — структура курса" },
      { type: "p", text: "В архиве PsiTrends Магия Стихий описывается как символическое изучение Младших Арканов Таро в рамках Сефиротической традиции, где четыре стихии используются как модель внимания, рефлексии и работы с целью." },
      { type: "h2", text: "Модель четырёх стихий" },
      { type: "p", text: "Воздух связан с вариантами, идеями и движением; Огонь — с жизненностью и действием; Земля — с материальной структурой и ресурсами; Вода — с памятью, восприятием и эмоциональным смыслом." },
      { type: "h2", text: "Последовательность Младших Арканов" },
      { type: "p", text: "Историческая программа проходит через числовые Младшие Арканы, а затем Пажей и Тузов. Для каждой карты раскрывается основная идея, ключевые символы/глифы и короткий текст для концентрации." },
      { type: "h3", text: "Вводный уровень" },
      { type: "p", text: "Знакомство с символическим языком стихий и наблюдение за тем, как разные состояния меняют восприятие, выбор и отношение к поставленной цели." },
      { type: "h3", text: "Прикладная практика" },
      { type: "p", text: "Мандалы и символические модели используются для сравнения разных перспектив и структурирования проекта или личного намерения." },
      { type: "h3", text: "Продвинутые исторические модули" },
      { type: "p", text: "В старом курсе также упоминаются духи стихий, ритуальные инициации и более глубокие материалы Сефиротической традиции. На Holistic House это представлено как исторический/эзотерический учебный материал, а не как утверждение об объективном сверхъестественном эффекте." },
      { type: "p", text: "Старые акции, цены, регистрационные предложения, обещания эффективности и сертификационные формулировки в текущую публичную версию не переносятся." }
    ]
  },
  "history": {
    en: [
      { type: "h2", text: "Academy of Temple Arts — historical structure" },
      { type: "p", text: "The PsiTrends archive describes a long-form school that combined Reiki systems, temple and mythological studies, symbolic arts and applied archetypal practice. This page preserves that historical structure rather than presenting every legacy claim or credential as current." },
      { type: "h2", text: "How learning was organised" },
      { type: "p", text: "The school used an initiation-based progression combined with individual study, practice with partners, seminars and assessment. Reiki Yggdrasil functioned as one of the organising frameworks for the wider curriculum." },
      { type: "h2", text: "Historical faculties" },
      { type: "p", text: "The archive groups study into Ancient Egypt, Greek and Roman Mysteries, spiritual studies, Tantra and Vedic heritage, Slavic imagery traditions, Scandinavian runes, Taoism and Sufism, and Pan-American/Maya/Toltec material." },
      { type: "h2", text: "Specializations" },
      { type: "p", text: "Historical specializations included relationships and Tantra, archetypal practice and personal development, astrology and symbolic perception, handmade artifacts, and research-oriented study." },
      { type: "p", text: "Holistic House keeps the archive for educational continuity. Historical speed claims, institutional endorsements, qualification language and therapeutic outcome claims are not carried forward as current guarantees." }
    ],
    ru: [
      { type: "h2", text: "Академия Храмовых Искусств — историческая структура" },
      { type: "p", text: "Архив PsiTrends описывает школу длительного обучения, где соединялись системы Рейки, храмовые и мифологические традиции, символические искусства и прикладная архетипическая практика. Здесь сохраняется структура школы, а не все старые рекламные или статусные утверждения." },
      { type: "h2", text: "Как было организовано обучение" },
      { type: "p", text: "Использовалась последовательность инициаций в сочетании с самостоятельным изучением, практикой с партнёрами, семинарами и проверкой освоения материала. Рейки Иггдрасиль выступала одним из организующих каркасов большой программы." },
      { type: "h2", text: "Исторические факультеты" },
      { type: "p", text: "В архиве выделены Египетская традиция, Греческие и Римские мистерии, духовные исследования, Тантра и Ведическое наследие, славянские образные традиции, скандинавские руны, Даосизм и Суфизм, а также материалы Майя, Толтеков и других традиций Америки." },
      { type: "h2", text: "Специализации" },
      { type: "p", text: "Исторически отдельно выделялись отношения и Тантра, архетипическая практика и личностное развитие, астрология и символическое восприятие, создание артефактов и исследовательская работа." },
      { type: "p", text: "Holistic House сохраняет этот архив для образовательной преемственности. Старые заявления о скорости обучения, институциональных подтверждениях, квалификациях и терапевтических результатах не переносятся как текущие гарантии." }
    ]
  },
  "path/magister-archetypal-therapies": {
    en: [
      { type: "h2", text: "Magister of Shamanic Therapies — program map" },
      { type: "p", text: "The PsiTrends archive presents this as the broad advanced Academy curriculum built around Reiki Yggdrasil, temple studies, symbolic systems and comparative spiritual traditions. The original page contains extensive legacy certification and efficacy language; the structure below preserves the educational map without carrying those claims forward." },
      { type: "h2", text: "Eight study areas" },
      { type: "li", text: "Greek heritage and temple mysteries" },
      { type: "li", text: "Ancient Egyptian heritage" },
      { type: "li", text: "Indian and Vedic heritage" },
      { type: "li", text: "Scandinavian runes and the Yggdrasil tradition" },
      { type: "li", text: "Western European tradition, Kabbalah and Tarot" },
      { type: "li", text: "Taoism and Chinese medicine" },
      { type: "li", text: "Slavic magic and shamanic imagery" },
      { type: "li", text: "American shamanism and Toltec material" },
      { type: "h2", text: "Module 1 — Master of Runic Reiki Yggdrasil" },
      { type: "p", text: "The archived levels move from health, intuition and protection into clearing, symbolic money themes, personal power, sexuality and intellect, then to extrasensory vision/regression imagery and a final master-level connection-with-gods theme." },
      { type: "h2", text: "Module 2 — Advanced Energy Healing" },
      { type: "p", text: "Historical sub-levels include advanced healing, life-force and planetary imagery, masculine/feminine and relationship themes, money-stream symbolism, energy management / Fireball, and sexual-energy practice." },
      { type: "h2", text: "Module 3 — Temple Studies" },
      { type: "p", text: "The source lists egregor/religious-symbol study, Ancient Egyptian temple therapy, zodiac and planetary symbolism, Kundalini material and Tantra Reiki." },
      { type: "h3", text: "3.1 — Egregors and symbolic communities" },
      { type: "p", text: "Historical material explored religious, professional, business, shamanic and healing communities as symbolic collective systems." },
      { type: "h3", text: "3.2 — Ancient Egypt Temple Therapy" },
      { type: "p", text: "Egyptian tradition, ritual symbolism and the mythic language of Egyptian deities were studied as part of the temple-therapy curriculum." },
      { type: "h3", text: "3.3 — Zodiac and planetary symbolism" },
      { type: "p", text: "The archived course connected Greek/Roman heritage, Hermetic ideas, zodiac imagery and planetary symbolism." },
      { type: "h3", text: "3.4 — Indian heritage / Kundalini" },
      { type: "p", text: "A historical module used Kundalini and Vedic imagery to explore vitality, transformation and masculine/feminine archetypal themes." },
      { type: "h3", text: "3.5 — Tantra Reiki / Beauty of Love" },
      { type: "p", text: "The backup version explicitly linked Tantra Reiki with Greek love archetypes, Dionysian imagery, sensuality and emotional expression." },
      { type: "h2", text: "Module 4 — Scandinavian Runes" },
      { type: "p", text: "Runic healing, runic prediction and the worlds of the Yggdrasil tree form the core of the Northern-tradition module." },
      { type: "h2", text: "Module 5 — Western European Tradition: Tarot" },
      { type: "p", text: "Great Arcana, elemental symbolism, the Sephiroth tree, higher Tarot material and prediction practice are grouped here as one symbolic-study sequence." },
      { type: "h2", text: "Module 6 — Taoism and Chinese Heritage" },
      { type: "p", text: "This part of the archive connects holistic Chinese-medicine principles, body–mind harmony, Chinese forecasting and I Ching study." },
      { type: "h2", text: "Module 7 — Slavic Magic & Shamanism" },
      { type: "p", text: "Myths, legends, fairy-tale imagery, dream material and transformational mystery work form the Slavic-study module." },
      { type: "h2", text: "Module 8 — American Shamanism / Toltec Material" },
      { type: "p", text: "The advanced archive lists a symbolic 'Machinery Room' or place-of-power practice, ritual helpers, Toltec material, historical money-magic modules and Sufi material." },
      { type: "p", text: "Old prices, duration promises, qualification/certification claims and statements of guaranteed therapeutic or supernatural effectiveness are intentionally excluded from the current Holistic House presentation." }
    ]
  },
  "videos/energy-pump-ups": {
    ru: [
      { type: "h2", text: "Видео-курс «Подкачки» — сохранившаяся структура" },
      { type: "p", text: "На исходной странице PsiTrends сами встроенные материалы сейчас технически не загружаются, но сохранилось оглавление курса. Holistic House сохраняет его как исторический индекс и не придумывает отсутствующие описания уроков." },
      { type: "h3", text: "Солнечные медитации" },
      { type: "h3", text: "Жизненная сила" },
      { type: "h3", text: "Защита и деньги" },
      { type: "h3", text: "Сила огня" },
      { type: "h3", text: "Круг огня" },
      { type: "h3", text: "Планетарные подкачки" },
      { type: "h3", text: "Связь с учителем" },
      { type: "p", text: "Это архивное оглавление. Доступность оригинальных видео требует отдельного восстановления источников; сломанные технические блоки PsiTrends не переносятся." }
    ]
  },
  "history/student-experiences": {
    ru: [
      { type: "h2", text: "Исторические отзывы студентов" },
      { type: "p", text: "Текстовая часть старой страницы PsiTrends сейчас практически не сохранилась, однако в архиве миграции подтверждены три публичных видео-отзыва. Поэтому страница оформляется как исторический видео-архив, а не как пустая учебная программа." },
      { type: "p", text: "Отзывы отражают личный опыт участников прежних программ Академии и не являются гарантией результата для других людей." }
    ]
  },
  "archive/festival": {
    en: [
      { type: "h2", text: "London Festival of Holistic Temple Arts — historical archive" },
      { type: "p", text: "This archived PsiTrends page documented a week-long London gathering held 9–15 July, bringing together Reiki, constellations, imagery work, symbolic traditions and body-oriented practices." },
      { type: "h2", text: "Historical program" },
      { type: "h3", text: "Sunday" },
      { type: "p", text: "Reiki Therapy Club followed by Shamanic Constellations: Temple of Love & Money." },
      { type: "h3", text: "Monday" },
      { type: "p", text: "Dreams Temple / Imagerial Hypnotherapy." },
      { type: "h3", text: "Wednesday" },
      { type: "p", text: "Shamanic Constellations: Animal of Your Power." },
      { type: "h3", text: "Thursday" },
      { type: "p", text: "Money Magic Club with Runic Reiki as part of the historical program." },
      { type: "h3", text: "Friday" },
      { type: "p", text: "Tarot Mysteries School, including a class around the Star / 17th Arcana." },
      { type: "h3", text: "Saturday" },
      { type: "p", text: "Family Constellations, Love Magic Club / Tantra Reiki, a Temple Mysteries session around Eros or Aphrodite, and Shamanic Bodywork." },
      { type: "h2", text: "What the festival was intended to connect" },
      { type: "p", text: "The source describes a meeting point for enthusiasts of ancient temple traditions, family and business constellations, imagery psychotherapy/hypnotherapy, Reiki systems, bodywork and experiential group formats." },
      { type: "p", text: "This is a historical archive only. Old dates, London location, donation language, registration contacts and promotional offers are not current event information." }
    ]
  },
  "archive/constellations-of-love": {
    en: [
      { type: "h2", text: "Constellations of Love — historical program" },
      { type: "p", text: "The surviving PsiTrends page describes an experiential constellation program using relationship themes and archetypal imagery to explore desire, closeness, autonomy and personal history." },
      { type: "h2", text: "Program themes" },
      { type: "h3", text: "Session 1 — Eros and hidden desire" },
      { type: "p", text: "Exploration of attraction, neglected wishes and the parts of oneself that may be difficult to acknowledge." },
      { type: "h3", text: "Session 2 — Love and sex" },
      { type: "p", text: "Fears, limitations, pleasure, vitality and permission to experience intimacy." },
      { type: "h3", text: "Session 3 — Yin & Yang / feminine and masculine" },
      { type: "p", text: "Receiving and acting, openness to love, creativity, sensitivity and inner masculine/feminine qualities." },
      { type: "h3", text: "Session 4 — Love and rejection" },
      { type: "p", text: "Expectations of acceptance or rejection and how those expectations can shape relationships." },
      { type: "h3", text: "Session 5 — Freedom and connection" },
      { type: "p", text: "The tension between wanting closeness and protecting autonomy." },
      { type: "h3", text: "Session 6 — Life and death" },
      { type: "p", text: "Change, endings, transition and making room for a new phase of life." },
      { type: "h2", text: "Inner-child framing in the original archive" },
      { type: "p", text: "The page also links eye contact and constellation work with reflection on early experiences of acceptance, trust, autonomy and desire. Holistic House preserves this as the historical conceptual framing of the program, not as a diagnostic or guaranteed therapeutic claim." },
      { type: "p", text: "Old event registration, donation requests and claims of healing are excluded. Six verified legacy public videos remain attached to this archive record." }
    ]
  },
  "archive/festival-details": {
    en: [
      { type: "h2", text: "Festival details — historical program notes" },
      { type: "p", text: "This page expanded the London festival schedule with background notes on several sessions. The original copy mixed educational descriptions with old prices, promotional claims and registration details; only the program content is preserved here." },
      { type: "h3", text: "Kundalini Reiki introduction" },
      { type: "p", text: "The Sunday program introduced Kundalini Reiki as a combination of Reiki practice and Kundalini-oriented energy imagery, intended as an entry point before more advanced Academy material." },
      { type: "h3", text: "Love & Money constellations" },
      { type: "p", text: "Systemic constellations were presented in a theatre-like group format for exploring questions around money, relationships and the underlying structure of a situation." },
      { type: "h3", text: "Dreams Temple" },
      { type: "p", text: "Imagery / hypnotherapy themes focused on inner images, dreams and symbolic sources of personal strength." },
      { type: "h3", text: "Animal of Power" },
      { type: "p", text: "A shamanic-constellation session used the 'animal of power' image as a symbolic resource and reflection tool." },
      { type: "h3", text: "Money Magic / Runic Reiki" },
      { type: "p", text: "A historical session combined money-related reflection with the symbolic language of Runic Reiki." },
      { type: "h3", text: "Tarot Mysteries — The Star" },
      { type: "p", text: "A Tarot-focused class explored the Star / 17th Arcana and symbolic forces of nature." },
      { type: "h3", text: "Love Magic / Tantra Reiki and Eros or Aphrodite" },
      { type: "p", text: "The Saturday material combined Tantra Reiki themes with a Temple Mysteries session centred on Eros or Aphrodite." },
      { type: "p", text: "This is historical context only. Old prices, claims that one system is stronger than another, health/outcome promises and registration instructions are intentionally omitted." }
    ]
  }
};

const academySupplementalPublicBlocks: Partial<Record<string, Partial<Record<AcademySourceRecord["sourceLocale"], AcademyBlock[]>>>> = {
  "reiki/free-energy-healing": {
    en: [
      { type: "h2", text: "Recovered five-initiation introductory path" },
      { type: "p", text: "A backup-only Quix version preserves the course structure more clearly than the main extracted page. It lists five introductory practices:" },
      { type: "h3", text: "1 — Shamanic Flight" },
      { type: "p", text: "Grounding and visualization were used as introductory practices before the later energy-work modules." },
      { type: "h3", text: "2 — Tantra Reiki" },
      { type: "p", text: "An introductory Osho Tantra Reiki attunement paired with meditation, awareness of sensation and partner practice." },
      { type: "h3", text: "3 — Kundalini Reiki" },
      { type: "p", text: "A historical module combining Reiki and Kundalini/chakra imagery with meditation and partner practice." },
      { type: "h3", text: "4 — Runic Reiki Yggdrasil" },
      { type: "p", text: "An introduction to the Runic Reiki Yggdrasil treatment/massage sequence and the course's symbolic intuition exercises." },
      { type: "h3", text: "5 — Egyptian Ritual" },
      { type: "p", text: "An introductory Egyptian-tradition module combining goal reflection, reading, ritual/initiatory symbolism and practice." },
      { type: "p", text: "The backup page also contained old credential, medical/outcome and promotional language. Those claims are not carried forward here." }
    ]
  },
  "reiki/yggdrasil": {
    en: [
      { type: "h2", text: "Recovered program lines from the live source" },
      { type: "p", text: "A line-by-line audit found several level labels that were present on PsiTrends but dropped during extraction:" },
      { type: "li", text: "Basic Reiki Yggdrasil Level 1 — Health, Intuition, Protection, Work on Situation." },
      { type: "li", text: "Advanced Shamanic Therapy Level 1 — Advanced Healing." },
      { type: "li", text: "Scandinavian Runes Level 1 — Runes and Runic Tradition." },
      { type: "li", text: "Scandinavian Runes Level 5 — Runic Healing." },
      { type: "li", text: "Slavic / Northern Shamanism Level 1 — Teleport, Astral Flight, Clairvoyance." },
      { type: "li", text: "Slavic / Northern Shamanism Level 4 — Civilization Healing, Myth and Legends." },
      { type: "p", text: "These are preserved as historical curriculum labels; they are not presented as verified health or supernatural effects." }
    ]
  },
  "reiki/master-shamanic-healing": {
    en: [
      { type: "h2", text: "Recovered Level 1 summary" },
      { type: "p", text: "The live PsiTrends page labels the first basic level 'Health, Intuition, Protection' and describes it as the entry point before the cleaning, activation, power, regression/vision and master-level material that follows." }
    ]
  },
  "reiki/yggdrasil/faq": {
    en: [
      { type: "h2", text: "Recovered introduction to the Reiki Yggdrasil framework" },
      { type: "p", text: "The live FAQ introduction, which was partly lost in migration, describes Reiki Yggdrasil as Nikolay Zhuravlev's composite system joining Reiki terminology with the Scandinavian Yggdrasil / World Tree and rune symbolism." },
      { type: "p", text: "In the source, runes are presented as a symbolic glyph language and Yggdrasil as the organizing 'world tree' that holds the runic framework. The name Reiki Yggdrasil reflects the combination of Reiki-style energy practice with that mythological/runic model." },
      { type: "p", text: "The legacy FAQ makes many strong claims about health, money, relationships and safety. Holistic House preserves the historical model and terminology without presenting those claims as medically or scientifically established effects." }
    ]
  },
  "archive/events": {
    en: [
      { type: "h2", text: "Recovered historical event themes" },
      { type: "p", text: "Additional event notes that survived on the live PsiTrends archive but were dropped from the migration include Family & Love Healing / constellations, money and business-project exploration, Runic Reiki bodywork, Tarot-archetype sessions and Tantra-themed exploration of love and sexuality." },
      { type: "p", text: "These are preserved only as a record of past programming. Old dates, fees, free-attunement offers, health claims and registration contacts are not current event information." }
    ]
  }
};

const psimasterTranslationRecords = psimasterTranslations as Partial<Record<string, { en?: AcademyBlock[] }>>;
const legacyTranslationRecords = legacyTranslations as Partial<Record<string, Partial<Record<"en" | "ru", AcademyBlock[]>>>>;

function academyLocalizedTranslation(record: AcademySourceRecord, locale?: PublicLocale) {
  if (locale !== "en" && locale !== "ru") return undefined;
  if (record.sourceProvider === "psimaster" && locale === "en") {
    return psimasterTranslationRecords[record.logicalId]?.en;
  }
  if (record.sourceProvider !== "psimaster" && record.sourceLocale !== locale) {
    return legacyTranslationRecords[record.logicalId]?.[locale];
  }
  return undefined;
}

function academySourceBlocks(record: AcademySourceRecord, locale?: PublicLocale) {
  const translated = academyLocalizedTranslation(record, locale);
  if (translated?.length) return translated;
  const base = academyCuratedPublicBlocks[record.logicalId]?.[record.sourceLocale] ?? record.content;
  const supplement = academySupplementalPublicBlocks[record.logicalId]?.[record.sourceLocale] ?? [];
  return [...base, ...supplement];
}

// Curated + supplemental blocks above are source-backed recovery from live PsiTrends and preserved Joomla/Quix evidence.
const academyPublicOmitPattern = /(free online course|limited time|register|registration|book your session|schedule your first|price|costs?:|certificate|certification|qualification|approx hours|full program takes|takes? (?:around )?\d+ (?:weeks?|months?|years?)|5\s*[-–]?\s*10 times|5 times faster|revenue growth.*times|^loading\.\.\.$|регистрац|записат|стоимост|сертифик|квалификац|бесплатн|ограниченн.*время)/i;

const academyVerbatimArchiveIds = new Set(["reiki/tantra-reiki"]);

// Reviewed against the existing admitted English editorial blocks; preserve original sources and omission policy.
const spanishMysteryEditorial = [
  {
    "type": "h2",
    "source": "Great Mysteries — Archetypes of the Gods",
    "translation": "Grandes misterios — Arquetipos de los dioses"
  },
  {
    "type": "p",
    "source": "The PsiTrends archive presents this material as an archetypal method for looking at a life, relationship or business question through figures from ancient mythological traditions.",
    "translation": "El archivo de PsiTrends presenta este material como un método arquetípico para examinar una cuestión vital, relacional o empresarial a través de figuras de antiguas tradiciones mitológicas."
  },
  {
    "type": "h2",
    "source": "How the method was structured",
    "translation": "Cómo se estructuraba el método"
  },
  {
    "type": "h3",
    "source": "1. Formulate the question",
    "translation": "1. Formular la pregunta"
  },
  {
    "type": "p",
    "source": "The first step is to clarify the situation and define a concrete question or intention.",
    "translation": "El primer paso consiste en aclarar la situación y definir una pregunta o intención concreta."
  },
  {
    "type": "h3",
    "source": "2. Choose an archetypal lens",
    "translation": "2. Elegir una perspectiva arquetípica"
  },
  {
    "type": "p",
    "source": "A mythological figure or tradition is used as a symbolic perspective for associations, reflection and new ways of seeing the problem.",
    "translation": "Se recurre a una figura mitológica o tradición como perspectiva simbólica para establecer asociaciones, reflexionar y encontrar nuevas maneras de ver el problema."
  },
  {
    "type": "h3",
    "source": "3. Translate symbols into action",
    "translation": "3. Traducir los símbolos en acciones"
  },
  {
    "type": "p",
    "source": "The useful part of the reading is brought back to practical observations, decisions or experiments that can be tested in ordinary life.",
    "translation": "La parte útil de la lectura se transforma en observaciones prácticas, decisiones o experimentos que puedan comprobarse en la vida cotidiana."
  },
  {
    "type": "h2",
    "source": "Traditions represented in the archive",
    "translation": "Tradiciones representadas en el archivo"
  },
  {
    "type": "p",
    "source": "The source material references Egyptian, Greek, Scandinavian, Taoist, Maya/Aztec and Kabbalistic archetypal systems.",
    "translation": "El material de origen hace referencia a sistemas arquetípicos egipcios, griegos, escandinavos, taoístas, mayas y aztecas, y cabalísticos."
  },
  {
    "type": "h2",
    "source": "Egyptian archetypes",
    "translation": "Arquetipos egipcios"
  },
  {
    "type": "p",
    "source": "Isis is associated with communication and non-obvious solutions; Hathor with support and beginning; Maat with balance and checking a situation; Thoth with learning and perspective; Horus with action; Ra with scale and vision; Osiris with endings and letting go.",
    "translation": "Isis se asocia con la comunicación y las soluciones poco evidentes; Hathor, con el apoyo y los comienzos; Maat, con el equilibrio y la comprobación de una situación; Thoth, con el aprendizaje y la perspectiva; Horus, con la acción; Ra, con la amplitud y la visión; Osiris, con los finales y la capacidad de dejar ir."
  }
] as const;

type SpanishEditorialEntry = {
  sourceLocale?: "en" | "ru";
  sourceUrl: string;
  notice: string;
  blocks: readonly { type: AcademyBlock["type"]; source: string; translation: string }[];
};
const spanishAcademyEditorial: Readonly<Record<string, SpanishEditorialEntry>> = {
  "archive/events": {
    "sourceLocale": "en",
    "sourceUrl": "https://psitrends.com/stud-prog/trpy-events",
    "notice": "Traducción al español del original inglés de PsiTrends. Archivo histórico; no es una convocatoria actual, no confirma precios, contactos ni efectos actuales.",
    "blocks": [
      {
        "type": "h1",
        "source": "ARCHETYPAL THERAPY ACADEMY NEAREST EVENTS",
        "translation": "Academia de Terapia Arquetípica — eventos históricos"
      },
      {
        "type": "p",
        "source": "August 2023 London",
        "translation": "Londres, agosto de 2023"
      },
      {
        "type": "p",
        "source": "London",
        "translation": "Londres"
      },
      {
        "type": "p",
        "source": "9.08 Money & Business consulting (business constellations)",
        "translation": "9 de agosto: consultoría sobre dinero y negocios (constelaciones empresariales)."
      },
      {
        "type": "p",
        "source": "10.08 Body & Energy Therapy class (Runic Reiki Circle).",
        "translation": "10 de agosto: clase de trabajo corporal y energético (círculo de Reiki rúnico)."
      },
      {
        "type": "p",
        "source": "11.08 Friday - Tarot Ritual (Shamanic Mysteries).",
        "translation": "Viernes 11 de agosto: ritual del tarot (misterios chamánicos)."
      },
      {
        "type": "p",
        "source": "- TIME: 7.00-9.45 pm.",
        "translation": "Horario anunciado entonces: de 19:00 a 21:45."
      },
      {
        "type": "p",
        "source": "- London Center. Theatre Deli, 107 Leadenhall St, London EC3A 4AF",
        "translation": "Lugar histórico: London Center, Theatre Deli, 107 Leadenhall St, Londres EC3A 4AF."
      },
      {
        "type": "p",
        "source": "* FREE for the newcomers & volunteers. * 20£ recommended donation for any group class. * 50-100£ for the personal session within a class.",
        "translation": "Condiciones anunciadas en 2023: gratis para participantes nuevos y voluntarios; donación recomendada de 20 £ por clase grupal; 50–100 £ por sesión individual dentro de una clase. No son precios actuales."
      },
      {
        "type": "p",
        "source": "* 20£ recommended donation for any group class.",
        "translation": "Donación recomendada entonces: 20 £ por clase de grupo."
      },
      {
        "type": "p",
        "source": "* 50-100£ for the personal session within a class.",
        "translation": "Tarifa histórica anunciada: 50–100 £ por sesión individual dentro de una clase."
      },
      {
        "type": "p",
        "source": "Tantric Antique Mysteries School. Tantra is the Cosmic Dance of Masculine & Feminine. Tantric men and women - are the one that are able to combine the Universe of the Power and Beauty within. We study how to accept your power and face your weaknesses, to erose & balance your desires. The first level of our school is the self exploration and tantric therapy: - Tantric Family Constellations, - Body psychotherapy, - Imagerial hypnotherapy, - Archetypal Reiki energy therapy. At the second level of study we are discovering - Archetypal shamanic technologies - Ancient Greek & Egyptian Mysteries & attunements to embody the powers of transcedental Archetypes of Humanity for your clarity and realization. That is the brief study plan of the Archetypal Therapy Academy.",
        "translation": "Escuela de misterios tántricos antiguos. El archivo describe el Tantra como una danza cósmica de lo masculino y lo femenino. Según el texto, la persona tántrica integra dentro de sí los ideales de poder y belleza. El programa estudiaba cómo aceptar la propia fuerza, afrontar las dificultades y explorar y equilibrar los deseos. El primer nivel se centraba en la autoexploración y las prácticas tántricas: constelaciones familiares tántricas, psicoterapia corporal, hipnoterapia mediante imágenes y trabajo energético con Reiki arquetípico. El segundo nivel abordaba técnicas chamánicas arquetípicas, misterios griegos y egipcios antiguos y sintonizaciones simbólicas con arquetipos trascendentales de la humanidad. Esta es la descripción histórica del plan de estudios de la Academia de Terapia Arquetípica, no una afirmación de eficacia médica."
      },
      {
        "type": "p",
        "source": "Tantra is the Cosmic Dance of Masculine & Feminine.",
        "translation": "El archivo describe el Tantra como la danza cósmica de lo masculino y lo femenino."
      },
      {
        "type": "p",
        "source": "Tantric men and women - are the one that are able to combine the Universe of the Power and Beauty within.",
        "translation": "Según el texto, la persona tántrica puede integrar dentro de sí los ideales de poder y belleza."
      },
      {
        "type": "p",
        "source": "We study how to accept your power and face your weaknesses, to erose & balance your desires.",
        "translation": "El programa estudiaba cómo aceptar la propia fuerza, afrontar las dificultades y explorar y equilibrar los deseos."
      },
      {
        "type": "p",
        "source": "The first level of our school is the self exploration and tantric therapy:",
        "translation": "El primer nivel de la escuela se centraba en la autoexploración y las prácticas tántricas:"
      },
      {
        "type": "p",
        "source": "- Tantric Family Constellations,",
        "translation": "— Constelaciones familiares tántricas,"
      },
      {
        "type": "p",
        "source": "- Body psychotherapy,",
        "translation": "— Psicoterapia corporal,"
      },
      {
        "type": "p",
        "source": "- Imagerial hypnotherapy,",
        "translation": "— Hipnoterapia mediante imágenes,"
      },
      {
        "type": "p",
        "source": "- Archetypal Reiki energy therapy.",
        "translation": "— Trabajo energético con Reiki arquetípico."
      },
      {
        "type": "p",
        "source": "At the second level of study we are discovering",
        "translation": "El segundo nivel del programa abordaba:"
      },
      {
        "type": "p",
        "source": "- Archetypal shamanic technologies",
        "translation": "— Técnicas chamánicas arquetípicas,"
      },
      {
        "type": "p",
        "source": "- Ancient Greek & Egyptian Mysteries & attunements",
        "translation": "— Misterios y sintonizaciones simbólicas de la Grecia y el Egipto antiguos,"
      },
      {
        "type": "p",
        "source": "to embody the powers of transcedental Archetypes of Humanity for your clarity and realization.",
        "translation": "Con el propósito expresado en el archivo de explorar arquetipos trascendentales de la humanidad como símbolos de claridad y realización."
      },
      {
        "type": "p",
        "source": "That is the brief study plan of the Archetypal Therapy Academy.",
        "translation": "Este era el plan de estudios resumido de la Academia de Terapia Arquetípica."
      },
      {
        "type": "p",
        "source": "To get more details, news you can join our whatsapp group:",
        "translation": "La convocatoria original remitía a un antiguo grupo de WhatsApp para información; no se confirma que siga activo."
      },
      {
        "type": "h2",
        "source": "THE LIST OF EVENTS:",
        "translation": "Lista histórica de eventos:"
      },
      {
        "type": "p",
        "source": "Everybody will get personal exploration.",
        "translation": "El anuncio indicaba que cada participante tendría un espacio de exploración personal."
      },
      {
        "type": "p",
        "source": "You will find new ideas how to grow you projects.",
        "translation": "El programa proponía buscar ideas para desarrollar proyectos."
      },
      {
        "type": "p",
        "source": "You can visit all classes or the one that you prefer. For every event: - Time: 7.00-9.30 p.m. You are welcome!",
        "translation": "El anuncio permitía asistir a todas las clases o elegir una. Indicaba el horario de 19:00 a 21:30 y daba la bienvenida a los asistentes. No es una convocatoria actual."
      },
      {
        "type": "p",
        "source": "For every event:",
        "translation": "Horario anunciado para cada evento:"
      },
      {
        "type": "p",
        "source": "- Time: 7.00-9.30 p.m.",
        "translation": "— De 19:00 a 21:30."
      },
      {
        "type": "p",
        "source": "You are welcome!",
        "translation": "Saludo de bienvenida de la convocatoria histórica."
      },
      {
        "type": "h2",
        "source": "A few words of the therapies I like doing worldwide.",
        "translation": "Descripción histórica de las prácticas del facilitador"
      },
      {
        "type": "p",
        "source": "It is totally free.",
        "translation": "El archivo presentaba este servicio como gratuito en aquel momento."
      },
      {
        "type": "p",
        "source": "To get the diagnistics all you need is to fill in the request form and send a photo. No online participation required.",
        "translation": "La antigua convocatoria pedía completar una solicitud y enviar una fotografía para una evaluación sin participación en línea. No era un diagnóstico clínico y no se debe utilizar el enlace histórico para transmitir datos personales."
      },
      {
        "type": "p",
        "source": "You will get the answer in text or audio format within a few days after the request.",
        "translation": "El anuncio antiguo indicaba que se enviaría una respuesta en texto o audio unos días después de la solicitud. No se confirma ningún servicio actual."
      },
      {
        "type": "p",
        "source": "Tantric Family Constellation program usually includes topics:",
        "translation": "El programa histórico de constelaciones familiares tántricas solía incluir los temas siguientes:"
      },
      {
        "type": "p",
        "source": "Session 1. 3 stages of Love & Eros in your life.",
        "translation": "Sesión 1. Tres etapas del amor y Eros en la vida."
      },
      {
        "type": "p",
        "source": "Session 2. Balance of Love & Sex Constellation",
        "translation": "Sesión 2. Constelación del equilibrio entre el amor y el sexo."
      },
      {
        "type": "p",
        "source": "Session 3. Yin & Yang.",
        "translation": "Sesión 3. Yin y Yang."
      },
      {
        "type": "p",
        "source": "Session 4. Love & Rejection",
        "translation": "Sesión 4. Amor y rechazo."
      },
      {
        "type": "p",
        "source": "Session 5. Freedom & Connection",
        "translation": "Sesión 5. Libertad y conexión."
      },
      {
        "type": "p",
        "source": "Session 6. The Hidden Desires.",
        "translation": "Sesión 6. Los deseos ocultos."
      },
      {
        "type": "p",
        "source": "Sessions are held online individually and offline in groups.",
        "translation": "En aquella convocatoria, las sesiones se describían como individuales en línea y grupales presenciales."
      },
      {
        "type": "p",
        "source": "In August: 50% discount.",
        "translation": "Descuento histórico anunciado para agosto de 2023: 50 %. No es una oferta actual."
      },
      {
        "type": "p",
        "source": "Its amazingly to see when the clients are opening up the direction of their real predestination. They find out the true perspective directions in their life, business, career, self realization etc. They start moving towards it and achieve the outstanding results. At the beginning my clients are afraid of their true potential. But eventually they start moving towards it, increase their financial potential in a few times and open up the new streams in their life. I love this method. And are proud to share it. The first class in this direction we gonna held on 9.08. Usually personal support program consists of 8 sessions (online) or group sessions offline.",
        "translation": "El facilitador describía su experiencia con participantes que exploraban posibles direcciones en su vida, trabajo, negocios y desarrollo personal. Atribuía a este método resultados destacados, un mayor potencial económico y nuevas posibilidades; esas afirmaciones son testimonios/promesas históricas del autor y no resultados verificados ni garantías. La primera clase de esa línea estaba prevista para el 9 de agosto. El acompañamiento individual se describía como un programa de ocho sesiones en línea o encuentros grupales presenciales."
      },
      {
        "type": "p",
        "source": "At the beginning my clients are afraid of their true potential. But eventually they start moving towards it, increase their financial potential in a few times and open up the new streams in their life.",
        "translation": "El autor afirmaba que sus participantes podían superar el temor a sus posibilidades e incrementar su potencial económico. Se conserva como relato histórico del autor, no como promesa financiera."
      },
      {
        "type": "p",
        "source": "I love this method.",
        "translation": "El autor expresaba su aprecio por este método."
      },
      {
        "type": "p",
        "source": "And are proud to share it.",
        "translation": "Y decía estar orgulloso de compartirlo."
      },
      {
        "type": "p",
        "source": "The first class in this direction we gonna held on 9.08.",
        "translation": "La primera clase de esta área estaba prevista para el 9 de agosto de 2023."
      },
      {
        "type": "p",
        "source": "Usually personal support program consists of 8 sessions (online) or group sessions offline.",
        "translation": "El acompañamiento individual se describía como un programa de ocho sesiones en línea o encuentros grupales presenciales."
      },
      {
        "type": "p",
        "source": "More information:",
        "translation": "Información adicional del archivo:"
      },
      {
        "type": "p",
        "source": "Inner power and balance gives to my clients the sense of harmony and happiness, their relationships flourish and realization growth.",
        "translation": "El facilitador atribuía a la fuerza interior y al equilibrio una sensación de armonía y bienestar, relaciones florecientes y crecimiento personal. Es una opinión histórica, no una garantía."
      },
      {
        "type": "p",
        "source": "How do I work:",
        "translation": "Descripción del trabajo según el facilitador:"
      },
      {
        "type": "p",
        "source": "- usually our sessions are based on imagerial psychotherapy (dreams alive),",
        "translation": "— Las sesiones se basaban habitualmente en la psicoterapia mediante imágenes (sueños vivos)."
      },
      {
        "type": "p",
        "source": "These sessions help to get your power back and realise your dreams.",
        "translation": "El autor decía que estas sesiones ayudaban a recuperar la fuerza personal y realizar los sueños; no se afirma una eficacia garantizada."
      },
      {
        "type": "p",
        "source": "- Body therapy session",
        "translation": "— Sesión de trabajo corporal."
      },
      {
        "type": "p",
        "source": "- Imagery therapy",
        "translation": "— Trabajo mediante imágenes."
      },
      {
        "type": "p",
        "source": "- Plus the energy therapy session through Runic Reiki or Tantra Reiki flow.",
        "translation": "— Además, una sesión de trabajo energético mediante Reiki rúnico o Tantra Reiki."
      },
      {
        "type": "p",
        "source": "I like this type of body & energy therapy classes, because they allow you to revitalize your body and soul and activate your goals.",
        "translation": "El facilitador decía que apreciaba estas clases corporales y energéticas porque les atribuía efectos revitalizantes y apoyo a las metas personales. Son afirmaciones del archivo, no efectos clínicos comprobados."
      },
      {
        "type": "p",
        "source": "More information:",
        "translation": "Información adicional del archivo:"
      },
      {
        "type": "p",
        "source": "This is the most profound and advanced program. Why do I like it? 1) It's highly practical. Tunings into the ancient archetypes activates your mental potential. Your desires, goals start realizing much faster comparing to other technologies. 2) It's beautiful. Ancient archetypes possess the ideals of power and beauty of the Humanity. 3) It is the Path of spiritual growth. By Synchronizing with the Temple and shamanic archetypes we activate our potential and harmonize our life and soul. Archetypal Therapy - is the main Study Program of our Academy. We deeply study archetypes it through Egypt, Greece attunements, Runes & Tarot. The Class on 11.08 will be dedicated to the Tarot Mysteries & Technologies to attract any goals to your life.",
        "translation": "El autor presentaba este programa como especialmente profundo y avanzado. 1) Lo consideraba práctico y atribuía a las sintonizaciones arquetípicas un aumento del potencial mental y una realización más rápida de los deseos y las metas; no hay garantía de tales resultados. 2) Lo consideraba bello, por los ideales humanos de poder y belleza representados en los arquetipos antiguos. 3) Lo describía como un camino de crecimiento espiritual y atribuía a la sincronización con arquetipos de los templos y chamánicos una armonización personal. La terapia arquetípica constituía, según el archivo, el programa principal de la Academia; incluía el estudio de las tradiciones de Egipto y Grecia, las runas y el tarot. La clase del 11 de agosto de 2023 iba a tratar los misterios del tarot y su uso simbólico en relación con las metas personales."
      },
      {
        "type": "p",
        "source": "Why do I like it?",
        "translation": "¿Por qué apreciaba el autor este programa?"
      },
      {
        "type": "p",
        "source": "1) It's highly practical. Tunings into the ancient archetypes activates your mental potential. Your desires, goals start realizing much faster comparing to other technologies.",
        "translation": "1) Lo consideraba práctico y atribuía a las sintonizaciones con arquetipos antiguos un aumento del potencial mental y una consecución más rápida de las metas. Es una afirmación histórica no verificada."
      },
      {
        "type": "p",
        "source": "2) It's beautiful. Ancient archetypes possess the ideals of power and beauty of the Humanity.",
        "translation": "2) Lo consideraba bello porque los arquetipos antiguos representaban ideales humanos de poder y belleza."
      },
      {
        "type": "p",
        "source": "3) It is the Path of spiritual growth. By Synchronizing with the Temple and shamanic archetypes we activate our potential and harmonize our life and soul.",
        "translation": "3) Lo describía como un camino de crecimiento espiritual: atribuía a la sincronización con arquetipos de los templos y chamánicos la activación del potencial personal y la armonía vital. No es una garantía ni un resultado clínico."
      },
      {
        "type": "p",
        "source": "Archetypal Therapy - is the main Study Program of our Academy.",
        "translation": "La terapia arquetípica era el programa principal de estudios de la Academia, según el anuncio."
      },
      {
        "type": "p",
        "source": "We deeply study archetypes it through Egypt, Greece attunements, Runes & Tarot.",
        "translation": "En él se estudiaban los arquetipos de Egipto y Grecia, las runas y el tarot."
      },
      {
        "type": "p",
        "source": "The Class on 11.08 will be dedicated to the Tarot Mysteries & Technologies to attract any goals to your life.",
        "translation": "La clase del 11 de agosto de 2023 iba a estar dedicada a los misterios del tarot y al uso simbólico de sus temas en relación con las metas."
      },
      {
        "type": "h2",
        "source": "Facilitator:",
        "translation": "Facilitador anunciado en 2023:"
      },
      {
        "type": "h3",
        "source": "Andy Li",
        "translation": "Andy Li"
      },
      {
        "type": "p",
        "source": "Hypnotherapist, psychologist,",
        "translation": "Descrito en la fuente como hipnoterapeuta y psicólogo,"
      },
      {
        "type": "p",
        "source": "Instructor of System & Business Constellations,",
        "translation": "instructor de constelaciones sistémicas y empresariales,"
      },
      {
        "type": "p",
        "source": "Master of Reiki, Magister of Egypt & Greece Sacral Temple Mysteries.)",
        "translation": "maestro de Reiki y magíster de misterios sagrados de los templos de Egipto y Grecia. Son las descripciones históricas de la convocatoria, no una verificación de credenciales actuales."
      },
      {
        "type": "p",
        "source": "See you soon!",
        "translation": "Despedida de la convocatoria histórica."
      },
      {
        "type": "h2",
        "source": "COSTS",
        "translation": "Costes históricos"
      },
      {
        "type": "p",
        "source": "Recommended donation: 20£. Free Participation for volunteers.",
        "translation": "Donación recomendada entonces: 20 £. Participación gratuita para los voluntarios."
      },
      {
        "type": "p",
        "source": "Free Participation for volunteers.",
        "translation": "En el anuncio de 2023, participación gratuita para voluntarios."
      },
      {
        "type": "p",
        "source": "Or email your name, contact and what events you would like to visit to This email address is being protected from spambots. You need JavaScript enabled to view it. or message to WhatsApp 07858362877 (Olha)",
        "translation": "La convocatoria antigua incluía instrucciones para proporcionar nombre, contacto y eventos elegidos por correo electrónico o WhatsApp. No se confirma que los contactos sigan activos; no envíe información personal mediante datos de contacto históricos."
      },
      {
        "type": "p",
        "source": "contact and what events you would like",
        "translation": "Los datos de contacto mencionados pertenecían a la inscripción histórica."
      },
      {
        "type": "p",
        "source": "to visit to",
        "translation": "La inscripción se refería a los eventos de esa convocatoria antigua."
      },
      {
        "type": "p",
        "source": "or message to WhatsApp 07858362877 (Olha)",
        "translation": "El anuncio indicaba un número de WhatsApp con una persona de contacto; no se publica aquí como contacto actual."
      },
      {
        "type": "p",
        "source": "To get more details, news you can join our whatsapp group:",
        "translation": "El anuncio remitía a un antiguo grupo de WhatsApp para noticias; no se confirma su vigencia."
      },
      {
        "type": "h2",
        "source": "Recovered historical event themes",
        "translation": "Temas de eventos históricos recuperados"
      },
      {
        "type": "p",
        "source": "Additional event notes that survived on the live PsiTrends archive but were dropped from the migration include Family & Love Healing / constellations, money and business-project exploration, Runic Reiki bodywork, Tarot-archetype sessions and Tantra-themed exploration of love and sexuality.",
        "translation": "Las notas adicionales de eventos conservadas en el archivo de PsiTrends, que no se habían trasladado en la migración, incluían sanación familiar y del amor / constelaciones, exploración del dinero y los proyectos empresariales, trabajo corporal con Reiki rúnico, sesiones sobre los arquetipos del tarot y exploración tántrica de temas de amor y sexualidad."
      }
    ]
  },
  "history/student-experiences": {
    "sourceLocale": "ru",
    "sourceUrl": "https://psitrends.com/ru/cat-train-ru/advanced-ru/review-maat-ru",
    "notice": "Traducción al español del original ruso de PsiTrends. Archivo histórico; no es una convocatoria actual, no confirma precios, contactos ni efectos actuales.",
    "blocks": [
      {
        "type": "h2",
        "source": "Исторические отзывы студентов",
        "translation": "Testimonios históricos de estudiantes"
      },
      {
        "type": "p",
        "source": "Текстовая часть старой страницы PsiTrends сейчас практически не сохранилась, однако в архиве миграции подтверждены три публичных видео-отзыва. Поэтому страница оформляется как исторический видео-архив, а не как пустая учебная программа.",
        "translation": "El texto de la antigua página de PsiTrends apenas se conserva en la actualidad, pero el archivo de migración confirma tres testimonios públicos en vídeo. Por ello, esta página se presenta como archivo histórico de vídeos, no como un programa de estudios vacío."
      },
      {
        "type": "p",
        "source": "Отзывы отражают личный опыт участников прежних программ Академии и не являются гарантией результата для других людей.",
        "translation": "Los testimonios reflejan experiencias personales de participantes de antiguos programas de la Academia y no garantizan resultados para otras personas."
      }
    ]
  },
  "reiki/free-energy-healing": {
    "sourceLocale": "en",
    "sourceUrl": "https://psitrends.com/studies/adv/reiki",
    "notice": "Traducción al español del original inglés de PsiTrends. Se conservan los fragmentos históricos y simbólicos, no se certifican credenciales, facultades ni efectos clínicos ni se confirma una convocatoria actual.",
    "blocks": [
      {
        "type": "h1",
        "source": "SHAMANIC REIKI SCHOOL",
        "translation": "Escuela de Reiki chamánico"
      },
      {
        "type": "h2",
        "source": "ACADEMY OF ANCIENT TEMPLE ARTS",
        "translation": "Academia de artes de los templos antiguos"
      },
      {
        "type": "p",
        "source": "Tantra Reiki, Kundalini Reiki, Runic Reiki,",
        "translation": "Tantra Reiki, Kundalini Reiki, Reiki rúnico,"
      },
      {
        "type": "p",
        "source": "Shamanic Flight & Egyptian Ritual.",
        "translation": "Vuelo chamánico y ritual egipcio."
      },
      {
        "type": "p",
        "source": "We want everyone to get the chance to experience the power of Reiki",
        "translation": "El archivo expresa la intención de que todos puedan conocer lo que denomina el poder del Reiki"
      },
      {
        "type": "p",
        "source": "and have the opportunity to help others along their path. Activate your",
        "translation": "y tengan la oportunidad de acompañar a otras personas en su camino. La fuente habla de activar"
      },
      {
        "type": "p",
        "source": "extra sensual abilities for personal development and mental growth.",
        "translation": "capacidades extrasensoriales para el desarrollo personal y mental; es una afirmación histórica no comprobada."
      },
      {
        "type": "h2",
        "source": "Course Structure",
        "translation": "Estructura del curso"
      },
      {
        "type": "p",
        "source": "Resources: 15-min video meditation to practice",
        "translation": "Recursos: meditación en vídeo de 15 minutos para practicar."
      },
      {
        "type": "p",
        "source": "Examination: 3 questions",
        "translation": "Evaluación: tres preguntas."
      },
      {
        "type": "p",
        "source": "Resources: 15-min video meditation to practice",
        "translation": "Recursos: meditación en vídeo de 15 minutos para practicar."
      },
      {
        "type": "p",
        "source": "Examination: 3 questions",
        "translation": "Evaluación: tres preguntas."
      },
      {
        "type": "h2",
        "source": "ABOUT THE SCHOOL",
        "translation": "Acerca de la escuela"
      },
      {
        "type": "p",
        "source": "in shamanic psychotechnologies. Nicolai is",
        "translation": "Fragmento de la fuente: «en psicotecnologías chamánicas. Nikolái es…»."
      },
      {
        "type": "p",
        "source": "Mantek Chia",
        "translation": "La fuente menciona a Mantek Chia."
      },
      {
        "type": "p",
        "source": "Master Teacher: Reiki Usui Shiki Ryoho, Kundalini",
        "translation": "Fragmento de credenciales del archivo: maestro docente de Reiki Usui Shiki Ryoho, Kundalini"
      },
      {
        "type": "p",
        "source": "Reiki, Tantra Reiki, Reiki-Yggdrasil (author of the",
        "translation": "Reiki, Tantra Reiki y Reiki-Yggdrasil (autor del"
      },
      {
        "type": "p",
        "source": "system)",
        "translation": "sistema). La información se conserva como fragmento histórico, no como credencial verificada."
      },
      {
        "type": "p",
        "source": "Head of the Order of the World Tree.",
        "translation": "El archivo menciona la dirección de la Orden del Árbol del Mundo."
      },
      {
        "type": "p",
        "source": "the creation of the system of spiritual",
        "translation": "Fragmento sobre la creación del sistema de desarrollo espiritual"
      },
      {
        "type": "p",
        "source": "development \"Reiki Yggdrasil\", issued by the",
        "translation": "«Reiki Yggdrasil», emitido por la"
      },
      {
        "type": "p",
        "source": "Scientific European Society, Hannover",
        "translation": "Sociedad Científica Europea, Hannover, según el texto histórico."
      },
      {
        "type": "p",
        "source": "Academy is functioning for more than 30",
        "translation": "El archivo afirmaba que la Academia llevaba más de treinta"
      },
      {
        "type": "p",
        "source": "years, preparing hundreds of advanced",
        "translation": "años formando a cientos de especialistas"
      },
      {
        "type": "p",
        "source": "holistic specialists worldwide.",
        "translation": "holísticos avanzados en distintos países; no es una verificación independiente."
      },
      {
        "type": "p",
        "source": "Academy is providing Advanced practical",
        "translation": "El material histórico describía una formación práctica avanzada"
      },
      {
        "type": "p",
        "source": "education in",
        "translation": "en:"
      },
      {
        "type": "p",
        "source": "- Holistic Shamanic studies.",
        "translation": "— Estudios chamánicos holísticos."
      },
      {
        "type": "p",
        "source": "- Temple therapy and rituals.",
        "translation": "— Estudios y rituales de los templos."
      },
      {
        "type": "p",
        "source": "enhancement technologies from",
        "translation": "Técnicas de desarrollo procedentes del"
      },
      {
        "type": "p",
        "source": "temple magic heritage.",
        "translation": "patrimonio simbólico de la magia de los templos."
      },
      {
        "type": "p",
        "source": "The academy uses an initiation",
        "translation": "La Academia describía un sistema de"
      },
      {
        "type": "p",
        "source": "system. This progressive learning",
        "translation": "iniciaciones. Según el texto, este método"
      },
      {
        "type": "p",
        "source": "method means you can start to use",
        "translation": "progresivo permitía empezar a utilizar"
      },
      {
        "type": "p",
        "source": "each skill as you learn it. Students",
        "translation": "cada habilidad al aprenderla. El autor afirmaba que los estudiantes"
      },
      {
        "type": "p",
        "source": "following this approach are able to",
        "translation": "que seguían este enfoque podían"
      },
      {
        "type": "p",
        "source": "use the key shamanic technologies",
        "translation": "utilizar las técnicas chamánicas principales."
      },
      {
        "type": "p",
        "source": "Each initiation requires individual",
        "translation": "Cada iniciación se describía como un proceso que requería estudio"
      },
      {
        "type": "p",
        "source": "study, practice with partners and",
        "translation": "individual, práctica con compañeros y"
      },
      {
        "type": "p",
        "source": "clients and a final examination.",
        "translation": "clientes y una evaluación final."
      },
      {
        "type": "h2",
        "source": "EDUCATION SYSTEM IN ACADEMY. INITIATIONS",
        "translation": "Sistema educativo e iniciaciones de la Academia"
      },
      {
        "type": "p",
        "source": "tunings towards the unconscious level.",
        "translation": "Sintonizaciones dirigidas al nivel inconsciente, según la terminología del archivo."
      },
      {
        "type": "p",
        "source": "So you are getting able to start using the skills",
        "translation": "El texto afirmaba que así se podía empezar a usar las habilidades"
      },
      {
        "type": "p",
        "source": "at once. Through your own practice and",
        "translation": "de inmediato. Mediante la práctica personal y"
      },
      {
        "type": "p",
        "source": "seminars you are uncovering the technologies",
        "translation": "los seminarios, se describía el descubrimiento de las técnicas"
      },
      {
        "type": "p",
        "source": "transmitted through initiation.",
        "translation": "transmitidas en la iniciación."
      },
      {
        "type": "p",
        "source": "This approach allows students to study and use",
        "translation": "El autor atribuía al método un proceso de estudio y uso"
      },
      {
        "type": "p",
        "source": "sooner than usually.",
        "translation": "más rápido de lo habitual; no se promete ese efecto."
      },
      {
        "type": "p",
        "source": "Reiki Systems are used as the tool, technology",
        "translation": "Los sistemas de Reiki se describían como medios"
      },
      {
        "type": "p",
        "source": "to transmit Key Shamanic Temple Initiations",
        "translation": "de transmitir las iniciaciones simbólicas de los templos chamánicos"
      },
      {
        "type": "p",
        "source": "towards the students. Wide variety of",
        "translation": "a los estudiantes. Según el archivo, una amplia variedad de"
      },
      {
        "type": "p",
        "source": "shamanic, temple traditions and initiations are",
        "translation": "tradiciones chamánicas y de los templos e iniciaciones"
      },
      {
        "type": "p",
        "source": "combined within Reiki Yggdrasil system,",
        "translation": "se combinaban en el sistema Reiki Yggdrasil,"
      },
      {
        "type": "p",
        "source": "that were developed at the Academy.",
        "translation": "desarrollado en la Academia."
      },
      {
        "type": "p",
        "source": "This system uncovers your mental &",
        "translation": "El autor atribuía al sistema la exploración de capacidades mentales y"
      },
      {
        "type": "p",
        "source": "extrasensual abilities to enhance your life.",
        "translation": "extrasensoriales para mejorar la vida. No se trata de facultades o efectos comprobados."
      },
      {
        "type": "p",
        "source": "Our school is based on tremendous studies of Human Mental abilities and Shamanic psychotechnology that were started during and after the Second World War by Psychic abilities studies institutes of the Governments of formal USSR and USA. After the demolition of USSR these technologies became widely opened by numerous schools. And studies and continuing these days and mastering every year more and more. More information about it you can read in the next documents.",
        "translation": "El archivo afirmaba que los estudios de capacidades mentales y psicotecnologías chamánicas en los que se basaba la escuela habían comenzado durante y después de la Segunda Guerra Mundial en institutos de investigación psíquica de los gobiernos de la antigua URSS y de los Estados Unidos. Según su relato, tras la disolución de la URSS, distintas escuelas difundieron estas técnicas y la investigación continuó. Se conserva como versión histórica del autor, sin verificar esas afirmaciones ni presentar las capacidades psíquicas como demostradas. El texto remitía a otros documentos."
      },
      {
        "type": "p",
        "source": "Human Mental abilities and Shamanic",
        "translation": "Capacidades mentales y psicotecnologías"
      },
      {
        "type": "p",
        "source": "psychotechnology that were started during",
        "translation": "chamánicas que, según el relato de la escuela, se empezaron a estudiar durante"
      },
      {
        "type": "p",
        "source": "and after the Second World War",
        "translation": "y después de la Segunda Guerra Mundial"
      },
      {
        "type": "p",
        "source": "by Psychic abilities studies institutes of the",
        "translation": "en institutos de investigación sobre capacidades psíquicas"
      },
      {
        "type": "p",
        "source": "Governments of formal USSR and USA.",
        "translation": "de los gobiernos de la antigua URSS y de los Estados Unidos."
      },
      {
        "type": "p",
        "source": "After the demolition of USSR these technologies",
        "translation": "Según el archivo, tras la disolución de la URSS estas técnicas"
      },
      {
        "type": "p",
        "source": "became widely opened by numerous schools.",
        "translation": "fueron difundidas por numerosas escuelas."
      },
      {
        "type": "p",
        "source": "And studies and continuing these days and mastering",
        "translation": "El autor afirmaba que los estudios continuaban y se perfeccionaban"
      },
      {
        "type": "p",
        "source": "every year more and more. More information about",
        "translation": "cada año. El texto remitía a más información"
      },
      {
        "type": "p",
        "source": "it you can read in the next documents.",
        "translation": "en otros documentos."
      },
      {
        "type": "h2",
        "source": "ABOUT YOUR TEACHER",
        "translation": "Acerca del docente — fragmentos históricos"
      },
      {
        "type": "p",
        "source": "enhancement technologies from",
        "translation": "Técnicas de desarrollo procedentes del"
      },
      {
        "type": "p",
        "source": "temple magic heritage.",
        "translation": "patrimonio simbólico de la magia de los templos."
      },
      {
        "type": "p",
        "source": "The academy uses an initiation",
        "translation": "La Academia describía un sistema de"
      },
      {
        "type": "p",
        "source": "system. This progressive learning",
        "translation": "iniciaciones. Según el texto, este método"
      },
      {
        "type": "p",
        "source": "method means you can start to use",
        "translation": "progresivo permitía empezar a utilizar"
      },
      {
        "type": "p",
        "source": "each skill as you learn it. Students",
        "translation": "cada habilidad al aprenderla. El autor afirmaba que los estudiantes"
      },
      {
        "type": "p",
        "source": "following this approach are able to",
        "translation": "que seguían este enfoque podían"
      },
      {
        "type": "p",
        "source": "use the key shamanic technologies",
        "translation": "utilizar las técnicas chamánicas principales."
      },
      {
        "type": "p",
        "source": "Each initiation requires individual",
        "translation": "Cada iniciación se describía como un proceso que requería estudio"
      },
      {
        "type": "p",
        "source": "study, practice with partners and",
        "translation": "individual, práctica con compañeros y"
      },
      {
        "type": "p",
        "source": "clients and a final examination.",
        "translation": "clientes y una evaluación final."
      },
      {
        "type": "h2",
        "source": "Recovered five-initiation introductory path",
        "translation": "Itinerario introductorio recuperado de cinco iniciaciones"
      },
      {
        "type": "p",
        "source": "A backup-only Quix version preserves the course structure more clearly than the main extracted page. It lists five introductory practices:",
        "translation": "Una versión de respaldo en Quix conserva la estructura del curso con mayor claridad que la página principal extraída. Enumera cinco prácticas introductorias:"
      },
      {
        "type": "h3",
        "source": "1 — Shamanic Flight",
        "translation": "1 — Vuelo chamánico"
      },
      {
        "type": "p",
        "source": "Grounding and visualization were used as introductory practices before the later energy-work modules.",
        "translation": "Se utilizaban ejercicios de conexión con el suelo y visualización como prácticas introductorias antes de los módulos posteriores de trabajo energético."
      },
      {
        "type": "h3",
        "source": "2 — Tantra Reiki",
        "translation": "2 — Tantra Reiki"
      },
      {
        "type": "p",
        "source": "An introductory Osho Tantra Reiki attunement paired with meditation, awareness of sensation and partner practice.",
        "translation": "Una sintonización introductoria de Osho Tantra Reiki combinada con meditación, atención a las sensaciones y práctica en pareja."
      },
      {
        "type": "h3",
        "source": "3 — Kundalini Reiki",
        "translation": "3 — Kundalini Reiki"
      },
      {
        "type": "p",
        "source": "A historical module combining Reiki and Kundalini/chakra imagery with meditation and partner practice.",
        "translation": "Módulo histórico que combina Reiki e imágenes de Kundalini y de los chakras con meditación y práctica en pareja."
      },
      {
        "type": "h3",
        "source": "4 — Runic Reiki Yggdrasil",
        "translation": "4 — Reiki rúnico Yggdrasil"
      },
      {
        "type": "p",
        "source": "An introduction to the Runic Reiki Yggdrasil treatment/massage sequence and the course's symbolic intuition exercises.",
        "translation": "Introducción a la secuencia histórica de tratamiento o masaje Reiki rúnico Yggdrasil y a los ejercicios simbólicos de intuición del curso; no se presenta como tratamiento médico."
      },
      {
        "type": "h3",
        "source": "5 — Egyptian Ritual",
        "translation": "5 — Ritual egipcio"
      },
      {
        "type": "p",
        "source": "An introductory Egyptian-tradition module combining goal reflection, reading, ritual/initiatory symbolism and practice.",
        "translation": "Módulo introductorio de tradición egipcia que combina reflexión sobre metas, lectura, simbolismo ritual e iniciático y práctica."
      },
      {
        "type": "p",
        "source": "The backup page also contained old credential, medical/outcome and promotional language. Those claims are not carried forward here.",
        "translation": "La página de respaldo también contenía antiguas descripciones de credenciales, afirmaciones médicas y de resultados y lenguaje promocional. Esas afirmaciones no se trasladan aquí."
      }
    ]
  },
  "traditions/greece": {
    "sourceLocale": "ru",
    "sourceUrl": "https://psitrends.com/ru/cat-train-ru/skoly/misterii-gretsii",
    "notice": "Traducción al español del original ruso de PsiTrends. El contenido histórico y simbólico no implica efectos comprobados ni confirma una convocatoria actual.",
    "blocks": [
      {
        "type": "h1",
        "source": "Мистерии Греции",
        "translation": "Misterios de Grecia"
      },
      {
        "type": "p",
        "source": "Работа в Греческой Традиции",
        "translation": "Trabajo en la tradición griega"
      },
      {
        "type": "p",
        "source": "● Эти энергии наполняет ваш мир жизнью, а жизнь любовью.",
        "translation": "● En el lenguaje esotérico del archivo, se dice que estas energías llenan el mundo de vida y la vida de amor."
      },
      {
        "type": "p",
        "source": "● Экзорцизм в Греческой Традиции прекрасно работает со связями: распутывает сложные узлы, блоки.",
        "translation": "● El autor atribuye al exorcismo de la tradición griega la capacidad simbólica de trabajar con los vínculos y desenredar nudos o bloqueos complejos; no se presenta como un efecto comprobado."
      },
      {
        "type": "p",
        "source": "● Египетская культура держит Канал Связи с предыдущей цивилизацией, цивилизацией Атлантов. И имеет выход на праотцов, архонтов.",
        "translation": "● Según la interpretación esotérica del texto, la cultura egipcia mantendría un canal de comunicación con una supuesta civilización anterior de la Atlántida y con los antepasados y arcontes; no se trata de un hecho histórico demostrado."
      },
      {
        "type": "p",
        "source": "● Ты - это те связи, которые ты создаешь, и творчество, которое ты рождаешь.",
        "translation": "● La persona se describe aquí a través de los vínculos que crea y la creatividad que da a luz."
      },
      {
        "type": "p",
        "source": "● Вернуть гармонию и красоту в ваши отношения, бизнес, жизнь - помогает Чистка/ экзорцизм в Греческой Традиции.",
        "translation": "● El archivo atribuye a la limpieza o al exorcismo de la tradición griega la posibilidad de recuperar armonía y belleza en las relaciones, los negocios y la vida. Es una afirmación histórica del autor, no una garantía de resultados."
      },
      {
        "type": "h2",
        "source": "Включение в Греческую Традицию",
        "translation": "Incorporación a la tradición griega"
      },
      {
        "type": "p",
        "source": "1. Надо отличать жреческую работу от магической. Магическая модель: - Я сила и центр Земли. От меня идет влияние. Жреческая модель: - Я пустой проводник. Мудрость Богов течет через меня. Они знают что нужно. Мы работаем именно в жреческом подходе, потому что считаем, что для нас так более корректно и гармонично. 2. Для Посвящений мы берем мистериальную модель работы. Т.е. включение и сонастройка с глифами/ модальностями Канала в шаманском поле. Поле показывает реальное состояние дел и лучше подстраивает адепта, гармонизируя его блоки и травмы. 3. Есть несколько уровней посвящений. * Посвящение 1й ступени: личная сессия. * Посвящение 2й ступени: Курс из 8 сессий. * Посвящение 3й ступени: Курс работы с Хранителями Храмов, опыт личных, исследований, ведения сессий и Мистерий. После 1й ступени: статус Адепта (Практика). После 2й ступени: статус Миста (Мастера). После 3й ступени: статус Мистагога (Учителя). 4. В основе деятельности нашей Академии лежат разработки центра Ассгард Н.Журавлева, плюс личные исследования храмовых культур порядка 20 лет. 5. Направления, по которым мы проводим обучение и инициации сейчас: - Египетская Традиция - Греческая Традиция - Скандинавская культура 6. Ключевые Каналы Античной Греческой Традиции: 1. Канал Диониса (Энергия удовольствия). 2. Канал Деметры и Персефоны (Энергия плодородия и возрождения). 3. Канал Аполлона (Гармония света и порядка) 4. Канал Афродиты (Изысканность чувств) 5. Канал Гермеса (Скорость мышления и предприимчивость). 6. Канал Геркулеса (Личная сила и победа) 7. Канал Афины (Мудрость влияния) 8. Канал Зевса (Влияние и власть). А так же: - Канал Эроса - Канал Психеи - Канал Пана - Каналы Муз - Канал Тихе - Канал Артемиды - Канал Асклепия - Канал Сатурна - Канал Посейдона",
        "translation": "1. El archivo distingue el trabajo sacerdotal del mágico. Modelo mágico: «Yo soy la fuerza y el centro de la Tierra. De mí procede la influencia». Modelo sacerdotal: «Soy un conducto vacío. La sabiduría de los dioses fluye a través de mí. Ellos saben lo que se necesita». Los autores preferían el enfoque sacerdotal por considerarlo más adecuado y armónico. 2. Para las iniciaciones utilizaban un modelo de misterios: incorporación y sintonización con los glifos o modalidades del canal en un campo chamánico. Atribuían a ese campo la capacidad de mostrar la situación y armonizar los bloqueos y traumas del adepto; esto es lenguaje esotérico de la fuente, no tratamiento ni efecto clínico demostrado. 3. Se describen varios niveles de iniciación: primer grado, sesión individual; segundo grado, curso de ocho sesiones; tercer grado, curso de trabajo con los guardianes de los templos y experiencia personal, de investigación y de conducción de sesiones y misterios. Tras el primer grado, estatus de adepto o practicante; tras el segundo, de mista o maestro; tras el tercero, de mistagogo o docente. 4. La actividad de la Academia se basaba, según el texto, en los trabajos del Centro Asgard de N. Zhuravlev y en unos veinte años de investigación propia sobre culturas de los templos. 5. Las áreas de formación e iniciación enumeradas entonces eran la tradición egipcia, la tradición griega y la cultura escandinava. 6. Principales canales simbólicos de la tradición griega antigua: Dioniso (placer), Deméter y Perséfone (fertilidad y renacimiento), Apolo (armonía de la luz y el orden), Afrodita (refinamiento de los sentimientos), Hermes (rapidez de pensamiento e iniciativa), Hércules (fuerza personal y victoria), Atenea (sabiduría de la influencia) y Zeus (influencia y poder). Además: Eros, Psique, Pan, las musas, Tique, Artemisa, Asclepio, Saturno y Poseidón. Se conserva la descripción histórica y simbólica, sin afirmar efectos ni disponibilidad actuales."
      },
      {
        "type": "p",
        "source": "Магическая модель:",
        "translation": "Modelo mágico:"
      },
      {
        "type": "p",
        "source": "- Я сила и центр Земли.",
        "translation": "— «Yo soy la fuerza y el centro de la Tierra»."
      },
      {
        "type": "p",
        "source": "От меня идет влияние.",
        "translation": "«De mí procede la influencia»."
      },
      {
        "type": "p",
        "source": "Жреческая модель:",
        "translation": "Modelo sacerdotal:"
      },
      {
        "type": "p",
        "source": "- Я пустой проводник. Мудрость Богов течет через меня. Они знают что нужно.",
        "translation": "— «Soy un conducto vacío. La sabiduría de los dioses fluye a través de mí. Ellos saben lo que se necesita»."
      },
      {
        "type": "p",
        "source": "Мы работаем именно в жреческом подходе, потому что считаем, что для нас так более корректно и гармонично.",
        "translation": "Los autores preferían el enfoque sacerdotal por considerarlo más adecuado y armónico."
      },
      {
        "type": "p",
        "source": "2. Для Посвящений мы берем мистериальную модель работы.",
        "translation": "2. Para las iniciaciones utilizaban un modelo de trabajo con misterios."
      },
      {
        "type": "p",
        "source": "Т.е. включение и сонастройка с глифами/ модальностями Канала в шаманском поле.",
        "translation": "Es decir, incorporación y sintonización con los glifos o modalidades del canal en un campo chamánico."
      },
      {
        "type": "p",
        "source": "Поле показывает реальное состояние дел и лучше подстраивает адепта, гармонизируя его блоки и травмы.",
        "translation": "El autor atribuye a ese campo la capacidad de mostrar la situación y de sintonizar al adepto, armonizando sus bloqueos y traumas. Se conserva esta idea como concepto esotérico histórico, no como diagnóstico ni tratamiento comprobado."
      },
      {
        "type": "p",
        "source": "3. Есть несколько уровней посвящений.",
        "translation": "3. Se describen varios niveles de iniciación."
      },
      {
        "type": "p",
        "source": "* Посвящение 1й ступени: личная сессия.",
        "translation": "* Iniciación de primer grado: sesión individual."
      },
      {
        "type": "p",
        "source": "* Посвящение 2й ступени: Курс из 8 сессий.",
        "translation": "* Iniciación de segundo grado: curso de ocho sesiones."
      },
      {
        "type": "p",
        "source": "* Посвящение 3й ступени: Курс работы с Хранителями Храмов, опыт личных, исследований, ведения сессий и Мистерий.",
        "translation": "* Iniciación de tercer grado: curso de trabajo con los guardianes de los templos, experiencia personal y de investigación y conducción de sesiones y misterios."
      },
      {
        "type": "p",
        "source": "После 1й ступени: статус Адепта (Практика).",
        "translation": "Tras el primer grado: estatus de adepto (practicante)."
      },
      {
        "type": "p",
        "source": "После 2й ступени: статус Миста (Мастера).",
        "translation": "Tras el segundo grado: estatus de mista (maestro)."
      },
      {
        "type": "p",
        "source": "После 3й ступени: статус",
        "translation": "Tras el tercer grado: estatus de"
      },
      {
        "type": "p",
        "source": "Мистагога (Учителя).",
        "translation": "mistagogo (docente)."
      },
      {
        "type": "p",
        "source": "4. В основе деятельности нашей Академии лежат разработки центра Ассгард Н.Журавлева, плюс личные исследования храмовых культур порядка 20 лет.",
        "translation": "4. Según la fuente, la actividad de la Academia se basaba en los trabajos del Centro Asgard de N. Zhuravlev y en unos veinte años de investigación propia sobre culturas de los templos."
      },
      {
        "type": "p",
        "source": "5. Направления, по которым мы проводим обучение и инициации сейчас:",
        "translation": "5. Las áreas de formación e iniciación que el archivo enumeraba entonces eran:"
      },
      {
        "type": "p",
        "source": "- Египетская Традиция",
        "translation": "— Tradición egipcia"
      },
      {
        "type": "p",
        "source": "- Греческая Традиция",
        "translation": "— Tradición griega"
      },
      {
        "type": "p",
        "source": "- Скандинавская культура",
        "translation": "— Cultura escandinava"
      },
      {
        "type": "p",
        "source": "6. Ключевые Каналы Античной Греческой Традиции:",
        "translation": "6. Principales canales simbólicos de la tradición griega antigua:"
      },
      {
        "type": "p",
        "source": "1. Канал Диониса",
        "translation": "1. Canal de Dioniso"
      },
      {
        "type": "p",
        "source": "(Энергия удовольствия).",
        "translation": "(Energía del placer)."
      },
      {
        "type": "p",
        "source": "2. Канал Деметры и Персефоны",
        "translation": "2. Canal de Deméter y Perséfone"
      },
      {
        "type": "p",
        "source": "(Энергия плодородия и возрождения).",
        "translation": "(Energía de la fertilidad y el renacimiento)."
      },
      {
        "type": "p",
        "source": "3. Канал Аполлона",
        "translation": "3. Canal de Apolo"
      },
      {
        "type": "p",
        "source": "(Гармония света и порядка)",
        "translation": "(Armonía de la luz y el orden)."
      },
      {
        "type": "p",
        "source": "4. Канал Афродиты",
        "translation": "4. Canal de Afrodita"
      },
      {
        "type": "p",
        "source": "(Изысканность чувств)",
        "translation": "(Refinamiento de los sentimientos)."
      },
      {
        "type": "p",
        "source": "5. Канал Гермеса",
        "translation": "5. Canal de Hermes"
      },
      {
        "type": "p",
        "source": "(Скорость мышления и предприимчивость).",
        "translation": "(Rapidez de pensamiento e iniciativa)."
      },
      {
        "type": "p",
        "source": "6. Канал Геркулеса",
        "translation": "6. Canal de Hércules"
      },
      {
        "type": "p",
        "source": "(Личная сила и победа)",
        "translation": "(Fuerza personal y victoria)."
      },
      {
        "type": "p",
        "source": "7. Канал Афины",
        "translation": "7. Canal de Atenea"
      },
      {
        "type": "p",
        "source": "(Мудрость влияния)",
        "translation": "(Sabiduría de la influencia)."
      },
      {
        "type": "p",
        "source": "8. Канал Зевса",
        "translation": "8. Canal de Zeus"
      },
      {
        "type": "p",
        "source": "(Влияние и власть).",
        "translation": "(Influencia y poder)."
      },
      {
        "type": "p",
        "source": "А так же:",
        "translation": "Además:"
      },
      {
        "type": "p",
        "source": "- Канал Эроса",
        "translation": "— Canal de Eros"
      },
      {
        "type": "p",
        "source": "- Канал Психеи",
        "translation": "— Canal de Psique"
      },
      {
        "type": "p",
        "source": "- Канал Пана",
        "translation": "— Canal de Pan"
      },
      {
        "type": "p",
        "source": "- Каналы Муз",
        "translation": "— Canales de las musas"
      },
      {
        "type": "p",
        "source": "- Канал Тихе",
        "translation": "— Canal de Tique"
      },
      {
        "type": "p",
        "source": "- Канал Артемиды",
        "translation": "— Canal de Artemisa"
      },
      {
        "type": "p",
        "source": "- Канал Асклепия",
        "translation": "— Canal de Asclepio"
      },
      {
        "type": "p",
        "source": "- Канал Сатурна",
        "translation": "— Canal de Saturno"
      },
      {
        "type": "p",
        "source": "- Канал Посейдона",
        "translation": "— Canal de Poseidón"
      }
    ]
  },
  "applied/sexual-energy-greek-gods": {
    "sourceLocale": "ru",
    "sourceUrl": "https://psimaster.net/service?shs_term_node_tid_depth=12449",
    "notice": "Traducción al español del original ruso de PsiMaster. El contenido histórico y simbólico no implica efectos comprobados ni confirma una convocatoria actual.",
    "blocks": [
      {
        "type": "h1",
        "source": "Сексуальная энергетика и Греческие Боги Любви",
        "translation": "Energía sexual y dioses griegos del amor"
      },
      {
        "type": "p",
        "source": "Семимодульный исторический курс с греческими архетипами как символическим языком жизненности, отношений и творчества.",
        "translation": "Curso histórico de siete módulos que utiliza los arquetipos griegos como lenguaje simbólico de la vitalidad, las relaciones y la creatividad."
      },
      {
        "type": "h2",
        "source": "7 модулей",
        "translation": "Siete módulos"
      },
      {
        "type": "li",
        "source": "Асклепий и Гигея",
        "translation": "Asclepio e Higía"
      },
      {
        "type": "li",
        "source": "Дионис",
        "translation": "Dioniso"
      },
      {
        "type": "li",
        "source": "Пан и Эрос",
        "translation": "Pan y Eros"
      },
      {
        "type": "li",
        "source": "Аполлон и Афродита",
        "translation": "Apolo y Afrodita"
      },
      {
        "type": "li",
        "source": "Деметра и Лето",
        "translation": "Deméter y Leto"
      },
      {
        "type": "li",
        "source": "Музы и вакханки",
        "translation": "Las musas y las bacantes"
      },
      {
        "type": "li",
        "source": "Приап — историческая амулетная и сексуальная символика",
        "translation": "Príapo — simbolismo histórico de los amuletos y la sexualidad"
      },
      {
        "type": "p",
        "source": "Заявления о здоровье, потенции, омоложении и гарантированном воздействии исключены.",
        "translation": "Se han excluido las afirmaciones sobre la salud, la potencia sexual, el rejuvenecimiento y la garantía de efectos."
      }
    ]
  },
  "applied/tantric-healing": {
    "sourceLocale": "ru",
    "sourceUrl": "https://psimaster.net/service?shs_term_node_tid_depth=12060",
    "notice": "Traducción al español del original ruso de PsiMaster. El contenido histórico y simbólico no implica efectos comprobados ni confirma una convocatoria actual.",
    "blocks": [
      {
        "type": "h1",
        "source": "Тантрическое целительство",
        "translation": "Sanación tántrica"
      },
      {
        "type": "p",
        "source": "Историческая исследовательская программа телесно-ориентированных и символических практик; название источника сохраняется, но курс не представлен как медицинское лечение.",
        "translation": "Programa histórico de investigación sobre prácticas orientadas al cuerpo y prácticas simbólicas. Se conserva el título de la fuente, pero el curso no se presenta como tratamiento médico."
      },
      {
        "type": "h2",
        "source": "7 этапов",
        "translation": "Siete etapas"
      },
      {
        "type": "li",
        "source": "Контакт с собой, чувствами и желаниями",
        "translation": "Contacto consigo mismo, con los sentimientos y con los deseos"
      },
      {
        "type": "li",
        "source": "Контакт с миром и потребностями внутреннего ребёнка",
        "translation": "Contacto con el mundo y con las necesidades del niño interior"
      },
      {
        "type": "li",
        "source": "Мужской и женский круг",
        "translation": "Círculo masculino y femenino"
      },
      {
        "type": "li",
        "source": "Практики в паре и границы",
        "translation": "Prácticas en pareja y límites"
      },
      {
        "type": "li",
        "source": "Творческая / сексуальная энергия",
        "translation": "Energía creativa y sexual"
      },
      {
        "type": "li",
        "source": "Архетипы Египта и Греции",
        "translation": "Arquetipos de Egipto y Grecia"
      },
      {
        "type": "li",
        "source": "Манифестация жизненности",
        "translation": "Manifestación de la vitalidad"
      },
      {
        "type": "h2",
        "source": "4 модуля",
        "translation": "Cuatro módulos"
      },
      {
        "type": "li",
        "source": "Египетская традиция",
        "translation": "Tradición egipcia"
      },
      {
        "type": "li",
        "source": "Дионисийские мистерии",
        "translation": "Misterios dionisíacos"
      },
      {
        "type": "li",
        "source": "Северные мистерии",
        "translation": "Misterios del Norte"
      },
      {
        "type": "li",
        "source": "Ведическая тантра",
        "translation": "Tantra védico"
      }
    ]
  },
  "mysteries/hypno-love": {
    "sourceLocale": "ru",
    "sourceUrl": "https://psitrends.com/ru/cat-train-ru/advanced-ru/hypno-love-ru",
    "notice": "Traducción al español del original ruso de PsiTrends. El contenido histórico y simbólico no implica efectos comprobados ni confirma una convocatoria actual.",
    "blocks": [
      {
        "type": "h2",
        "source": "Гипно-коучинг любви — структура курса",
        "translation": "Hipnocoaching del amor — estructura del curso"
      },
      {
        "type": "p",
        "source": "Архив PsiTrends описывает курс как цикл из восьми и более встреч, где жизненные стадии исследуются через архетипы греческой традиции, расстановочную работу и образные практики.",
        "translation": "El archivo de PsiTrends describe un ciclo de ocho encuentros o más en el que se exploran las etapas de la vida mediante arquetipos de la tradición griega, constelaciones y prácticas con imágenes."
      },
      {
        "type": "h3",
        "source": "1. Зарождение — Эрос",
        "translation": "1. Origen — Eros"
      },
      {
        "type": "p",
        "source": "Тема начала жизненного импульса, желания жить и контакта с Эросом как символом зарождения.",
        "translation": "Tema del comienzo del impulso vital, del deseo de vivir y del contacto con Eros como símbolo del origen."
      },
      {
        "type": "h3",
        "source": "2. Рождение — Кибела и Зевс",
        "translation": "2. Nacimiento — Cibeles y Zeus"
      },
      {
        "type": "p",
        "source": "Фундамент личности, право существовать и образы Великой Матери и Великого Отца как внутренних опор.",
        "translation": "Fundamentos de la personalidad, derecho a existir e imágenes de la Gran Madre y el Gran Padre como apoyos interiores."
      },
      {
        "type": "h3",
        "source": "3. Желание — Деметра, Персефона, Психея",
        "translation": "3. Deseo — Deméter, Perséfone y Psique"
      },
      {
        "type": "p",
        "source": "Право желать, понимать собственные потребности, принимать заботу и исследовать образ внутреннего ребёнка и души.",
        "translation": "Derecho a desear, comprender las propias necesidades, aceptar los cuidados y explorar la imagen del niño interior y del alma."
      },
      {
        "type": "h3",
        "source": "4. Автономия — Артемида",
        "translation": "4. Autonomía — Artemisa"
      },
      {
        "type": "p",
        "source": "Контакт со своими интересами, границами и способностью выбирать собственное направление.",
        "translation": "Contacto con los intereses propios, los límites personales y la capacidad de elegir la propia dirección."
      },
      {
        "type": "h3",
        "source": "5. Воля — Афина",
        "translation": "5. Voluntad — Atenea"
      },
      {
        "type": "p",
        "source": "Способность действовать, добиваться выбранного и доводить начатое до результата.",
        "translation": "Capacidad de actuar, alcanzar lo elegido y llevar a término lo iniciado."
      },
      {
        "type": "h3",
        "source": "6. Любовь и сексуальность — Афродита и Дионис",
        "translation": "6. Amor y sexualidad — Afrodita y Dioniso"
      },
      {
        "type": "p",
        "source": "Темы любви к себе, отношений, привлекательности, мужского и женского образа и права проявляться.",
        "translation": "Temas de amor propio, relaciones, atractivo, imágenes de lo masculino y lo femenino y derecho a expresarse."
      },
      {
        "type": "h3",
        "source": "7. Ценность — Геката",
        "translation": "7. Valor — Hécate"
      },
      {
        "type": "p",
        "source": "Исследование собственного голоса, взглядов, талантов и способности быть услышанным.",
        "translation": "Exploración de la propia voz, las opiniones, los talentos y la capacidad de ser escuchado."
      },
      {
        "type": "h3",
        "source": "8. Признание — Гера и Гестия",
        "translation": "8. Reconocimiento — Hera y Hestia"
      },
      {
        "type": "p",
        "source": "Принадлежность, уважение, место в группе и способность быть в связи с другими, не теряя себя.",
        "translation": "Pertenencia, respeto, lugar dentro del grupo y capacidad de vincularse con otras personas sin perder la propia identidad."
      }
    ]
  },
  "videos/energy-pump-ups": {
    "sourceLocale": "ru",
    "sourceUrl": "https://psitrends.com/ru/%D1%81ourse-swap",
    "notice": "Traducción al español del original ruso de PsiTrends. Solo se traduce el texto del catálogo; las grabaciones conservan su idioma y disponibilidad originales.",
    "blocks": [
      {
        "type": "h2",
        "source": "Видео-курс «Подкачки» — сохранившаяся структура",
        "translation": "Videocurso «Recargas energéticas» — estructura conservada"
      },
      {
        "type": "p",
        "source": "На исходной странице PsiTrends сами встроенные материалы сейчас технически не загружаются, но сохранилось оглавление курса. Holistic House сохраняет его как исторический индекс и не придумывает отсутствующие описания уроков.",
        "translation": "Los materiales integrados en la página original de PsiTrends actualmente no se cargan por motivos técnicos, pero se conserva el índice del curso. Holistic House lo preserva como índice histórico y no inventa las descripciones de las lecciones que faltan."
      },
      {
        "type": "h3",
        "source": "Солнечные медитации",
        "translation": "Meditaciones solares"
      },
      {
        "type": "h3",
        "source": "Жизненная сила",
        "translation": "Fuerza vital"
      },
      {
        "type": "h3",
        "source": "Защита и деньги",
        "translation": "Protección y dinero"
      },
      {
        "type": "h3",
        "source": "Сила огня",
        "translation": "Fuerza del fuego"
      },
      {
        "type": "h3",
        "source": "Круг огня",
        "translation": "Círculo de fuego"
      },
      {
        "type": "h3",
        "source": "Планетарные подкачки",
        "translation": "Recargas planetarias"
      },
      {
        "type": "h3",
        "source": "Связь с учителем",
        "translation": "Conexión con el maestro"
      },
      {
        "type": "p",
        "source": "Это архивное оглавление. Доступность оригинальных видео требует отдельного восстановления источников; сломанные технические блоки PsiTrends не переносятся.",
        "translation": "Este es un índice de archivo. La disponibilidad de los vídeos originales requiere una recuperación independiente de las fuentes; no se trasladan los componentes técnicos de PsiTrends que han dejado de funcionar."
      }
    ]
  },
  "videos/planetary-power": {
    "sourceLocale": "ru",
    "sourceUrl": "https://psitrends.com/ru/video-kursy/kurs-sila-planet",
    "notice": "Traducción al español del original ruso de PsiTrends. Solo se traduce el texto del catálogo; las grabaciones conservan su idioma y disponibilidad originales.",
    "blocks": [
      {
        "type": "h1",
        "source": "Курс Сила Планет",
        "translation": "Curso El poder de los planetas"
      },
      {
        "type": "p",
        "source": "Академия архетипического консалтинга",
        "translation": "Academia de consultoría arquetípica"
      },
      {
        "type": "p",
        "source": "Откройте для себя наш обширный спектр программ",
        "translation": "La página original invitaba a descubrir su amplia variedad de programas."
      },
      {
        "type": "h2",
        "source": "Понедельник. Луна. Связь с учителем.",
        "translation": "Lunes. Luna. Conexión con el maestro."
      },
      {
        "type": "h2",
        "source": "Вторник. Марс. Сила Огня.",
        "translation": "Martes. Marte. Fuerza del fuego."
      },
      {
        "type": "h2",
        "source": "Марс. Круг Огня.",
        "translation": "Marte. Círculo de fuego."
      },
      {
        "type": "h2",
        "source": "Марс. Защита и Активизация.",
        "translation": "Marte. Protección y activación."
      },
      {
        "type": "h2",
        "source": "Среда. Меркурий. Деньги.",
        "translation": "Miércoles. Mercurio. Dinero."
      },
      {
        "type": "h2",
        "source": "Меркурий. Круг Денег.",
        "translation": "Mercurio. Círculo del dinero."
      },
      {
        "type": "h2",
        "source": "Четверг. Юпитер. Власть.",
        "translation": "Jueves. Júpiter. Poder."
      },
      {
        "type": "h2",
        "source": "Пятница. Венера. Любовь.",
        "translation": "Viernes. Venus. Amor."
      },
      {
        "type": "h2",
        "source": "Суббота. Сатурн. Сила Жизни.",
        "translation": "Sábado. Saturno. Fuerza de la vida."
      },
      {
        "type": "h2",
        "source": "Сатурн. Жизненая Сила.",
        "translation": "Saturno. Fuerza vital."
      },
      {
        "type": "h2",
        "source": "Воскресенье. Солнце. Полет к Солнцу.",
        "translation": "Domingo. Sol. Vuelo hacia el Sol."
      }
    ]
  },
  "videos/strength-protection": {
    "sourceLocale": "ru",
    "sourceUrl": "https://psitrends.com/ru/video-kursy/meditatsii-sily-i-zashchity",
    "notice": "Traducción al español del original ruso de PsiTrends. Solo se traduce el texto del catálogo; las grabaciones conservan su idioma y disponibilidad originales.",
    "blocks": [
      {
        "type": "h1",
        "source": "Медитации Силы и Защиты",
        "translation": "Meditaciones de fuerza y protección"
      },
      {
        "type": "p",
        "source": "Академия архетипического консалтинга",
        "translation": "Academia de consultoría arquetípica"
      },
      {
        "type": "p",
        "source": "Откройте для себя наш обширный спектр программ",
        "translation": "La página original invitaba a descubrir su amplia variedad de programas."
      },
      {
        "type": "h2",
        "source": "Марс. Круг Огня.",
        "translation": "Marte. Círculo de fuego."
      },
      {
        "type": "h2",
        "source": "Марс. Защита и Активизация.",
        "translation": "Marte. Protección y activación."
      },
      {
        "type": "h2",
        "source": "Сатурн. Жизненая Сила.",
        "translation": "Saturno. Fuerza vital."
      },
      {
        "type": "h2",
        "source": "Меркурий. Круг Денег.",
        "translation": "Mercurio. Círculo del dinero."
      },
      {
        "type": "h2",
        "source": "Медитации на Солнце 1.",
        "translation": "Meditaciones sobre el Sol 1."
      },
      {
        "type": "h2",
        "source": "Медитации на Солнце 2.",
        "translation": "Meditaciones sobre el Sol 2."
      },
      {
        "type": "h2",
        "source": "Медитации на Солнце 3.",
        "translation": "Meditaciones sobre el Sol 3."
      }
    ]
  },
  "videos/egypt-osiris": {
    "sourceLocale": "ru",
    "sourceUrl": "https://psitrends.com/ru/video-kursy/kurs-zhrechestvo-egipta-osiris",
    "notice": "Traducción al español del original ruso de PsiTrends. Solo se traduce el texto del catálogo; las grabaciones conservan su idioma y disponibilidad originales.",
    "blocks": [
      {
        "type": "h1",
        "source": "Курс Жречество Египта. Осирис",
        "translation": "Curso del sacerdocio de Egipto. Osiris"
      },
      {
        "type": "p",
        "source": "Академия архетипического консалтинга",
        "translation": "Academia de consultoría arquetípica"
      },
      {
        "type": "p",
        "source": "Откройте для себя наш обширный спектр программ",
        "translation": "La página original invitaba a descubrir su amplia variedad de programas."
      },
      {
        "type": "h2",
        "source": "Жречество Древнего Египта. Модуль 1. Осирис. День 1",
        "translation": "Sacerdocio del antiguo Egipto. Módulo 1. Osiris. Día 1"
      },
      {
        "type": "h2",
        "source": "Жречество Древнего Египта. Модуль 1. Осирис. День 2",
        "translation": "Sacerdocio del antiguo Egipto. Módulo 1. Osiris. Día 2"
      },
      {
        "type": "h2",
        "source": "Жречество Древнего Египта. Модуль 1. Осирис. День 3",
        "translation": "Sacerdocio del antiguo Egipto. Módulo 1. Osiris. Día 3"
      },
      {
        "type": "h2",
        "source": "Жречество Древнего Египта. Модуль 1. Осирис. День 4",
        "translation": "Sacerdocio del antiguo Egipto. Módulo 1. Osiris. Día 4"
      },
      {
        "type": "h2",
        "source": "Жречество Древнего Египта. Модуль 1. Осирис. День 5",
        "translation": "Sacerdocio del antiguo Egipto. Módulo 1. Osiris. Día 5"
      },
      {
        "type": "h2",
        "source": "Жречество Древнего Египта. Модуль 1. Осирис. День 6",
        "translation": "Sacerdocio del antiguo Egipto. Módulo 1. Osiris. Día 6"
      },
      {
        "type": "h2",
        "source": "Жречество Древнего Египта. Модуль 1. Осирис. День 7",
        "translation": "Sacerdocio del antiguo Egipto. Módulo 1. Osiris. Día 7"
      }
    ]
  },
  "videos/greek-mysteries-demeter": {
    "sourceLocale": "ru",
    "sourceUrl": "https://psitrends.com/ru/video-kursy/kurs-grecheskie-misterii-kanal-demetry",
    "notice": "Traducción al español del original ruso de PsiTrends. Solo se traduce el texto del catálogo; las grabaciones conservan su idioma y disponibilidad originales.",
    "blocks": [
      {
        "type": "h1",
        "source": "Курс Греческие Мистерии. Канал Деметры.",
        "translation": "Curso de misterios griegos. El canal de Deméter."
      },
      {
        "type": "p",
        "source": "Академия архетипического консалтинга",
        "translation": "Academia de consultoría arquetípica"
      },
      {
        "type": "p",
        "source": "Откройте для себя наш обширный спектр программ",
        "translation": "La página original invitaba a descubrir su amplia variedad de programas."
      },
      {
        "type": "h2",
        "source": "1. Три этапа ритуала: Анодос, Нестея, Калигения.",
        "translation": "1. Tres etapas del ritual: ánodos, nesteía y caligeneia."
      },
      {
        "type": "h2",
        "source": "2. Канал Деметры. Посейдон, Пан, Мойры, Деспина и Арион.",
        "translation": "2. Canal de Deméter. Poseidón, Pan, las Moiras, Despoina y Arión."
      },
      {
        "type": "h2",
        "source": "3. Канал Деметры. Келей, Печь, Амрита, Колесница, Триптолем.",
        "translation": "3. Canal de Deméter. Céleo, el horno, amrita, el carro y Triptólemo."
      },
      {
        "type": "h2",
        "source": "4. Канал Деметры. Гелиус, Геката и Факел, Элизиум, Аид, Персефона.",
        "translation": "4. Canal de Deméter. Helios, Hécate y la antorcha, el Elíseo, Hades y Perséfone."
      },
      {
        "type": "h2",
        "source": "5. Канал Деметры: Колос, Кролик, Голубь, Гранат, Мак, Нарцисс.",
        "translation": "5. Canal de Deméter: la espiga, el conejo, la paloma, la granada, la amapola y el narciso."
      }
    ]
  },
  "videos/greek-mysteries-dionysus": {
    "sourceLocale": "ru",
    "sourceUrl": "https://psitrends.com/ru/video-kursy/kurs-misterii-dionisa",
    "notice": "Traducción al español del original ruso de PsiTrends. Solo se traduce el texto del catálogo; las grabaciones conservan su idioma y disponibilidad originales.",
    "blocks": [
      {
        "type": "h1",
        "source": "Курс Мистерии Диониса",
        "translation": "Curso de los misterios de Dioniso"
      },
      {
        "type": "p",
        "source": "Академия архетипического консалтинга",
        "translation": "Academia de consultoría arquetípica"
      },
      {
        "type": "p",
        "source": "Откройте для себя наш обширный спектр программ",
        "translation": "La página original invitaba a descubrir su amplia variedad de programas."
      },
      {
        "type": "h2",
        "source": "Мистерии Греции. Дионис. Модуль 1. Введение.",
        "translation": "Misterios de Grecia. Dioniso. Módulo 1. Introducción."
      },
      {
        "type": "h2",
        "source": "Мистерии Греции. Дионис. Модуль 1. День 2.",
        "translation": "Misterios de Grecia. Dioniso. Módulo 1. Día 2."
      },
      {
        "type": "h2",
        "source": "Мистерии Греции. Дионис. Модуль 1. День 3.",
        "translation": "Misterios de Grecia. Dioniso. Módulo 1. Día 3."
      },
      {
        "type": "h2",
        "source": "Мистерии Греции. Дионис. Модуль 1. День 4.",
        "translation": "Misterios de Grecia. Dioniso. Módulo 1. Día 4."
      },
      {
        "type": "h2",
        "source": "Мистерии Греции. Дионис. Модуль 1. День 5. Сатиры и менады.",
        "translation": "Misterios de Grecia. Dioniso. Módulo 1. Día 5. Sátiros y ménades."
      },
      {
        "type": "h2",
        "source": "Мистерии Греции. Дионис. Модуль 1. День 6. Музыка Диониса.",
        "translation": "Misterios de Grecia. Dioniso. Módulo 1. Día 6. Música de Dioniso."
      },
      {
        "type": "h2",
        "source": "Мистерии Греции. Дионис. Модуль 1. День 7. Любовь и друзья.",
        "translation": "Misterios de Grecia. Dioniso. Módulo 1. Día 7. Amor y amigos."
      }
    ]
  },
  "videos/maya-archetypes": {
    "sourceLocale": "ru",
    "sourceUrl": "https://psitrends.com/ru/video-kursy/arkhetipy-majya",
    "notice": "Traducción al español del original ruso de PsiTrends. Solo se traduce el texto del catálogo; las grabaciones conservan su idioma y disponibilidad originales.",
    "blocks": [
      {
        "type": "h1",
        "source": "Архетипы Майя",
        "translation": "Arquetipos mayas"
      },
      {
        "type": "p",
        "source": "Академия архетипического консалтинга",
        "translation": "Academia de consultoría arquetípica"
      },
      {
        "type": "p",
        "source": "Откройте для себя наш обширный спектр программ",
        "translation": "La página original invitaba a descubrir su amplia variedad de programas."
      },
      {
        "type": "h2",
        "source": "1 неделя - Рождение Кетцалькоатля.",
        "translation": "Semana 1 — Nacimiento de Quetzalcóatl."
      },
      {
        "type": "h2",
        "source": "1 неделя - Принципы работы",
        "translation": "Semana 1 — Principios de trabajo."
      },
      {
        "type": "h2",
        "source": "1 неделя - Настройка на Кетцалькоатля.",
        "translation": "Semana 1 — Sintonización con Quetzalcóatl."
      },
      {
        "type": "h2",
        "source": "2 неделя - Канал Шолотля.",
        "translation": "Semana 2 — Canal de Xólotl."
      },
      {
        "type": "h2",
        "source": "3 неделя- Бог Солнца Майя и Ацтеков",
        "translation": "Semana 3 — Dios del Sol de los mayas y los aztecas."
      },
      {
        "type": "h2",
        "source": "4 неделя - Бог Жизни Юм Кааш",
        "translation": "Semana 4 — Dios de la vida Yum Kaax."
      }
    ]
  },
  "archive/constellations-of-love": {
    "sourceLocale": "en",
    "sourceUrl": "https://psitrends.com/fest-program-2",
    "notice": "Traducción al español del original inglés de PsiTrends. Programa histórico; no confirma una convocatoria actual ni implica efectos comprobados.",
    "blocks": [
      {
        "type": "h2",
        "source": "Constellations of Love — historical program",
        "translation": "Constelaciones del amor — programa histórico"
      },
      {
        "type": "p",
        "source": "The surviving PsiTrends page describes an experiential constellation program using relationship themes and archetypal imagery to explore desire, closeness, autonomy and personal history.",
        "translation": "La página conservada de PsiTrends describe un programa experiencial de constelaciones que utiliza temas de las relaciones e imágenes arquetípicas para explorar el deseo, la cercanía, la autonomía y la historia personal."
      },
      {
        "type": "h2",
        "source": "Program themes",
        "translation": "Temas del programa"
      },
      {
        "type": "h3",
        "source": "Session 1 — Eros and hidden desire",
        "translation": "Sesión 1 — Eros y el deseo oculto"
      },
      {
        "type": "p",
        "source": "Exploration of attraction, neglected wishes and the parts of oneself that may be difficult to acknowledge.",
        "translation": "Exploración de la atracción, los deseos desatendidos y las partes de uno mismo que pueden ser difíciles de reconocer."
      },
      {
        "type": "h3",
        "source": "Session 2 — Love and sex",
        "translation": "Sesión 2 — Amor y sexo"
      },
      {
        "type": "p",
        "source": "Fears, limitations, pleasure, vitality and permission to experience intimacy.",
        "translation": "Miedos, limitaciones, placer, vitalidad y permiso para experimentar la intimidad."
      },
      {
        "type": "h3",
        "source": "Session 3 — Yin & Yang / feminine and masculine",
        "translation": "Sesión 3 — Yin y Yang / lo femenino y lo masculino"
      },
      {
        "type": "p",
        "source": "Receiving and acting, openness to love, creativity, sensitivity and inner masculine/feminine qualities.",
        "translation": "Recibir y actuar, apertura al amor, creatividad, sensibilidad y cualidades internas masculinas y femeninas."
      },
      {
        "type": "h3",
        "source": "Session 4 — Love and rejection",
        "translation": "Sesión 4 — Amor y rechazo"
      },
      {
        "type": "p",
        "source": "Expectations of acceptance or rejection and how those expectations can shape relationships.",
        "translation": "Expectativas de aceptación o rechazo y cómo pueden influir en las relaciones."
      },
      {
        "type": "h3",
        "source": "Session 5 — Freedom and connection",
        "translation": "Sesión 5 — Libertad y conexión"
      },
      {
        "type": "p",
        "source": "The tension between wanting closeness and protecting autonomy.",
        "translation": "La tensión entre buscar cercanía y proteger la autonomía."
      },
      {
        "type": "h3",
        "source": "Session 6 — Life and death",
        "translation": "Sesión 6 — Vida y muerte"
      },
      {
        "type": "p",
        "source": "Change, endings, transition and making room for a new phase of life.",
        "translation": "Cambios, finales, transiciones y apertura de espacio para una nueva etapa de la vida."
      },
      {
        "type": "h2",
        "source": "Inner-child framing in the original archive",
        "translation": "Marco del niño interior en el archivo original"
      },
      {
        "type": "p",
        "source": "The page also links eye contact and constellation work with reflection on early experiences of acceptance, trust, autonomy and desire. Holistic House preserves this as the historical conceptual framing of the program, not as a diagnostic or guaranteed therapeutic claim.",
        "translation": "La página también vincula el contacto visual y el trabajo de constelaciones con la reflexión sobre las experiencias tempranas de aceptación, confianza, autonomía y deseo. Holistic House conserva este marco conceptual histórico del programa, no como diagnóstico ni como garantía terapéutica."
      }
    ]
  },
  "archive/festival": {
    "sourceLocale": "en",
    "sourceUrl": "https://psitrends.com/fest",
    "notice": "Traducción al español del original inglés de PsiTrends. Programa histórico; no confirma una convocatoria actual ni implica efectos comprobados.",
    "blocks": [
      {
        "type": "h2",
        "source": "London Festival of Holistic Temple Arts — historical archive",
        "translation": "Festival de Londres de Artes Holísticas de los Templos — archivo histórico"
      },
      {
        "type": "p",
        "source": "This archived PsiTrends page documented a week-long London gathering held 9–15 July, bringing together Reiki, constellations, imagery work, symbolic traditions and body-oriented practices.",
        "translation": "Esta página archivada de PsiTrends documentaba un encuentro de una semana celebrado en Londres del 9 al 15 de julio, que reunía Reiki, constelaciones, trabajo con imágenes, tradiciones simbólicas y prácticas orientadas al cuerpo."
      },
      {
        "type": "h2",
        "source": "Historical program",
        "translation": "Programa histórico"
      },
      {
        "type": "h3",
        "source": "Sunday",
        "translation": "Domingo"
      },
      {
        "type": "p",
        "source": "Reiki Therapy Club followed by Shamanic Constellations: Temple of Love & Money.",
        "translation": "Club de terapia Reiki, seguido de Constelaciones chamánicas: Templo del amor y el dinero."
      },
      {
        "type": "h3",
        "source": "Monday",
        "translation": "Lunes"
      },
      {
        "type": "p",
        "source": "Dreams Temple / Imagerial Hypnotherapy.",
        "translation": "Templo de los sueños / hipnoterapia mediante imágenes."
      },
      {
        "type": "h3",
        "source": "Wednesday",
        "translation": "Miércoles"
      },
      {
        "type": "p",
        "source": "Shamanic Constellations: Animal of Your Power.",
        "translation": "Constelaciones chamánicas: animal de tu poder."
      },
      {
        "type": "h3",
        "source": "Thursday",
        "translation": "Jueves"
      },
      {
        "type": "p",
        "source": "Money Magic Club with Runic Reiki as part of the historical program.",
        "translation": "Club de magia del dinero con Reiki rúnico como parte del programa histórico."
      },
      {
        "type": "h3",
        "source": "Friday",
        "translation": "Viernes"
      },
      {
        "type": "p",
        "source": "Tarot Mysteries School, including a class around the Star / 17th Arcana.",
        "translation": "Escuela de misterios del tarot, con una clase sobre La Estrella / arcano XVII."
      },
      {
        "type": "h3",
        "source": "Saturday",
        "translation": "Sábado"
      },
      {
        "type": "p",
        "source": "Family Constellations, Love Magic Club / Tantra Reiki, a Temple Mysteries session around Eros or Aphrodite, and Shamanic Bodywork.",
        "translation": "Constelaciones familiares, Club de magia del amor / Tantra Reiki, una sesión de misterios de los templos sobre Eros o Afrodita y trabajo corporal chamánico."
      },
      {
        "type": "h2",
        "source": "What the festival was intended to connect",
        "translation": "Qué pretendía conectar el festival"
      },
      {
        "type": "p",
        "source": "The source describes a meeting point for enthusiasts of ancient temple traditions, family and business constellations, imagery psychotherapy/hypnotherapy, Reiki systems, bodywork and experiential group formats.",
        "translation": "La fuente describe un punto de encuentro para personas interesadas en las antiguas tradiciones de los templos, las constelaciones familiares y empresariales, la psicoterapia e hipnoterapia mediante imágenes, los sistemas de Reiki, el trabajo corporal y las experiencias grupales."
      }
    ]
  },
  "archive/festival-details": {
    "sourceLocale": "en",
    "sourceUrl": "https://psitrends.com/fest-details",
    "notice": "Traducción al español del original inglés de PsiTrends. Programa histórico; no confirma una convocatoria actual ni implica efectos comprobados.",
    "blocks": [
      {
        "type": "h2",
        "source": "Festival details — historical program notes",
        "translation": "Detalles del festival — notas del programa histórico"
      },
      {
        "type": "h3",
        "source": "Kundalini Reiki introduction",
        "translation": "Introducción a Kundalini Reiki"
      },
      {
        "type": "p",
        "source": "The Sunday program introduced Kundalini Reiki as a combination of Reiki practice and Kundalini-oriented energy imagery, intended as an entry point before more advanced Academy material.",
        "translation": "El programa del domingo presentaba Kundalini Reiki como una combinación de la práctica de Reiki y las imágenes energéticas de Kundalini, a modo de introducción al material más avanzado de la Academia."
      },
      {
        "type": "h3",
        "source": "Love & Money constellations",
        "translation": "Constelaciones del amor y el dinero"
      },
      {
        "type": "p",
        "source": "Systemic constellations were presented in a theatre-like group format for exploring questions around money, relationships and the underlying structure of a situation.",
        "translation": "Las constelaciones sistémicas se presentaban en un formato grupal semejante al teatro para explorar cuestiones relacionadas con el dinero, las relaciones y la estructura subyacente de una situación."
      },
      {
        "type": "h3",
        "source": "Dreams Temple",
        "translation": "Templo de los sueños"
      },
      {
        "type": "p",
        "source": "Imagery / hypnotherapy themes focused on inner images, dreams and symbolic sources of personal strength.",
        "translation": "Los temas de trabajo con imágenes e hipnoterapia se centraban en imágenes interiores, sueños y fuentes simbólicas de fuerza personal."
      },
      {
        "type": "h3",
        "source": "Animal of Power",
        "translation": "Animal de poder"
      },
      {
        "type": "p",
        "source": "A shamanic-constellation session used the 'animal of power' image as a symbolic resource and reflection tool.",
        "translation": "Una sesión de constelaciones chamánicas utilizaba la imagen del «animal de poder» como recurso simbólico y herramienta de reflexión."
      },
      {
        "type": "h3",
        "source": "Money Magic / Runic Reiki",
        "translation": "Magia del dinero / Reiki rúnico"
      },
      {
        "type": "p",
        "source": "A historical session combined money-related reflection with the symbolic language of Runic Reiki.",
        "translation": "Una sesión histórica combinaba la reflexión sobre el dinero con el lenguaje simbólico del Reiki rúnico."
      },
      {
        "type": "h3",
        "source": "Tarot Mysteries — The Star",
        "translation": "Misterios del tarot — La Estrella"
      },
      {
        "type": "p",
        "source": "A Tarot-focused class explored the Star / 17th Arcana and symbolic forces of nature.",
        "translation": "Una clase de tarot exploraba La Estrella / arcano XVII y las fuerzas simbólicas de la naturaleza."
      },
      {
        "type": "h3",
        "source": "Love Magic / Tantra Reiki and Eros or Aphrodite",
        "translation": "Magia del amor / Tantra Reiki y Eros o Afrodita"
      },
      {
        "type": "p",
        "source": "The Saturday material combined Tantra Reiki themes with a Temple Mysteries session centred on Eros or Aphrodite.",
        "translation": "El material del sábado combinaba temas de Tantra Reiki con una sesión de misterios de los templos centrada en Eros o Afrodita."
      }
    ]
  },
  "applied/imagery-therapy/mirrorland": {
    "sourceLocale": "ru",
    "sourceUrl": "https://psimaster.net/service?shs_term_node_tid_depth=12308",
    "notice": "Traducción al español del original ruso de PsiMaster. El contenido histórico y simbólico no implica efectos comprobados.",
    "blocks": [
      {
        "type": "h1",
        "source": "Образная терапия — Зазеркалье",
        "translation": "Terapia mediante imágenes — Al otro lado del espejo"
      },
      {
        "type": "p",
        "source": "Четырёхступенчатая историческая программа PsiMaster по эмоционально-образной работе. Сохраняется как образовательный curriculum без старых терапевтических гарантий, отзывов-обещаний и цен.",
        "translation": "Programa histórico de PsiMaster en cuatro etapas sobre el trabajo con emociones e imágenes. Se conserva como currículo educativo, sin las antiguas garantías terapéuticas, testimonios que prometían resultados ni precios."
      },
      {
        "type": "h2",
        "source": "Ступень 1. Дорога к Себе",
        "translation": "Etapa 1. El camino hacia uno mismo"
      },
      {
        "type": "li",
        "source": "Мужчина и Женщина",
        "translation": "El hombre y la mujer"
      },
      {
        "type": "li",
        "source": "Круг Счастья",
        "translation": "El círculo de la felicidad"
      },
      {
        "type": "li",
        "source": "Сила Духа",
        "translation": "La fuerza del espíritu"
      },
      {
        "type": "li",
        "source": "Законы Богатства",
        "translation": "Las leyes de la riqueza"
      },
      {
        "type": "h2",
        "source": "Ступень 2. Зазеркалье — Возврат силы",
        "translation": "Etapa 2. Al otro lado del espejo — Recuperación de la fuerza"
      },
      {
        "type": "li",
        "source": "Страшный лес — образ Тени и страхов",
        "translation": "El bosque temible: imagen de la sombra y los miedos"
      },
      {
        "type": "li",
        "source": "Животное в цепях — привязанности",
        "translation": "El animal encadenado: los apegos"
      },
      {
        "type": "li",
        "source": "Источник силы / вектор развития",
        "translation": "La fuente de fuerza / dirección del desarrollo"
      },
      {
        "type": "li",
        "source": "Мужской и женский поток",
        "translation": "El flujo masculino y femenino"
      },
      {
        "type": "h2",
        "source": "Ступень 3. Сборка личности",
        "translation": "Etapa 3. Integración de la personalidad"
      },
      {
        "type": "li",
        "source": "Хорошее Я — Плохое Я",
        "translation": "El yo bueno y el yo malo"
      },
      {
        "type": "li",
        "source": "Больное и здоровое животное",
        "translation": "El animal enfermo y el animal sano"
      },
      {
        "type": "li",
        "source": "Уставшее Я и творческое Я",
        "translation": "El yo cansado y el yo creativo"
      },
      {
        "type": "li",
        "source": "Несчастное Я и Счастливое Я",
        "translation": "El yo desdichado y el yo feliz"
      },
      {
        "type": "h2",
        "source": "Ступень 4. Большие фигуры",
        "translation": "Etapa 4. Grandes figuras"
      },
      {
        "type": "li",
        "source": "Жизнь — Смерть",
        "translation": "La vida y la muerte"
      },
      {
        "type": "li",
        "source": "Секс, страсть и ненависть",
        "translation": "Sexo, pasión y odio"
      },
      {
        "type": "li",
        "source": "Доверие и Контроль / Любовь и Власть",
        "translation": "Confianza y control / amor y poder"
      },
      {
        "type": "li",
        "source": "Я и Они / предназначение",
        "translation": "El yo y los demás / propósito vital"
      },
      {
        "type": "li",
        "source": "Счастье и Свобода",
        "translation": "Felicidad y libertad"
      }
    ]
  },
  "path/magister-archetypal-therapies": {
    "sourceLocale": "en",
    "sourceUrl": "https://psitrends.com/studies/magister-sham-trpi",
    "notice": "Traducción al español del original inglés de PsiTrends. El contenido histórico y simbólico no implica efectos comprobados.",
    "blocks": [
      {
        "type": "h2",
        "source": "Magister of Shamanic Therapies — program map",
        "translation": "Magíster de terapias chamánicas — mapa del programa"
      },
      {
        "type": "h2",
        "source": "Eight study areas",
        "translation": "Ocho áreas de estudio"
      },
      {
        "type": "li",
        "source": "Greek heritage and temple mysteries",
        "translation": "Patrimonio griego y misterios de los templos"
      },
      {
        "type": "li",
        "source": "Ancient Egyptian heritage",
        "translation": "Patrimonio del antiguo Egipto"
      },
      {
        "type": "li",
        "source": "Indian and Vedic heritage",
        "translation": "Herencia india y védica"
      },
      {
        "type": "li",
        "source": "Scandinavian runes and the Yggdrasil tradition",
        "translation": "Runas escandinavas y tradición de Yggdrasil"
      },
      {
        "type": "li",
        "source": "Western European tradition, Kabbalah and Tarot",
        "translation": "Tradición de Europa occidental, cábala y tarot"
      },
      {
        "type": "li",
        "source": "Taoism and Chinese medicine",
        "translation": "Taoísmo y medicina china"
      },
      {
        "type": "li",
        "source": "Slavic magic and shamanic imagery",
        "translation": "Magia eslava e imágenes chamánicas"
      },
      {
        "type": "li",
        "source": "American shamanism and Toltec material",
        "translation": "Chamanismo americano y material tolteca"
      },
      {
        "type": "h2",
        "source": "Module 1 — Master of Runic Reiki Yggdrasil",
        "translation": "Módulo 1 — Maestro de Reiki rúnico Yggdrasil"
      },
      {
        "type": "p",
        "source": "The archived levels move from health, intuition and protection into clearing, symbolic money themes, personal power, sexuality and intellect, then to extrasensory vision/regression imagery and a final master-level connection-with-gods theme.",
        "translation": "Los niveles archivados pasan de temas de salud, intuición y protección a la purificación simbólica, el dinero, el poder personal, la sexualidad y el intelecto; después abordan la visión extrasensorial y las imágenes de regresión, hasta llegar a un tema final de conexión con las deidades. Son conceptos del archivo, no facultades o efectos demostrados."
      },
      {
        "type": "h2",
        "source": "Module 2 — Advanced Energy Healing",
        "translation": "Módulo 2 — Sanación energética avanzada"
      },
      {
        "type": "p",
        "source": "Historical sub-levels include advanced healing, life-force and planetary imagery, masculine/feminine and relationship themes, money-stream symbolism, energy management / Fireball, and sexual-energy practice.",
        "translation": "Los subniveles históricos incluyen sanación avanzada, imágenes de fuerza vital y planetarias, temas masculinos y femeninos y de relaciones, el simbolismo del flujo del dinero, la gestión energética o Fireball y la práctica de la energía sexual."
      },
      {
        "type": "h2",
        "source": "Module 3 — Temple Studies",
        "translation": "Módulo 3 — Estudios de los templos"
      },
      {
        "type": "p",
        "source": "The source lists egregor/religious-symbol study, Ancient Egyptian temple therapy, zodiac and planetary symbolism, Kundalini material and Tantra Reiki.",
        "translation": "La fuente enumera el estudio de los egregores y símbolos religiosos, la terapia de los templos del antiguo Egipto, el simbolismo zodiacal y planetario, material de Kundalini y Tantra Reiki."
      },
      {
        "type": "h3",
        "source": "3.1 — Egregors and symbolic communities",
        "translation": "3.1 — Egregores y comunidades simbólicas"
      },
      {
        "type": "p",
        "source": "Historical material explored religious, professional, business, shamanic and healing communities as symbolic collective systems.",
        "translation": "El material histórico exploraba comunidades religiosas, profesionales, empresariales, chamánicas y de sanación como sistemas colectivos simbólicos."
      },
      {
        "type": "h3",
        "source": "3.2 — Ancient Egypt Temple Therapy",
        "translation": "3.2 — Terapia de los templos del antiguo Egipto"
      },
      {
        "type": "p",
        "source": "Egyptian tradition, ritual symbolism and the mythic language of Egyptian deities were studied as part of the temple-therapy curriculum.",
        "translation": "La tradición egipcia, el simbolismo ritual y el lenguaje mítico de las deidades egipcias se estudiaban como parte del currículo de terapia de los templos."
      },
      {
        "type": "h3",
        "source": "3.3 — Zodiac and planetary symbolism",
        "translation": "3.3 — Simbolismo zodiacal y planetario"
      },
      {
        "type": "p",
        "source": "The archived course connected Greek/Roman heritage, Hermetic ideas, zodiac imagery and planetary symbolism.",
        "translation": "El curso archivado vinculaba el patrimonio grecorromano, las ideas herméticas, las imágenes zodiacales y el simbolismo planetario."
      },
      {
        "type": "h3",
        "source": "3.4 — Indian heritage / Kundalini",
        "translation": "3.4 — Herencia india / Kundalini"
      },
      {
        "type": "p",
        "source": "A historical module used Kundalini and Vedic imagery to explore vitality, transformation and masculine/feminine archetypal themes.",
        "translation": "Un módulo histórico utilizaba imágenes de Kundalini y de la tradición védica para explorar la vitalidad, la transformación y temas arquetípicos masculinos y femeninos."
      },
      {
        "type": "h3",
        "source": "3.5 — Tantra Reiki / Beauty of Love",
        "translation": "3.5 — Tantra Reiki / La belleza del amor"
      },
      {
        "type": "p",
        "source": "The backup version explicitly linked Tantra Reiki with Greek love archetypes, Dionysian imagery, sensuality and emotional expression.",
        "translation": "La versión de respaldo relacionaba expresamente el Tantra Reiki con los arquetipos griegos del amor, las imágenes dionisíacas, la sensualidad y la expresión emocional."
      },
      {
        "type": "h2",
        "source": "Module 4 — Scandinavian Runes",
        "translation": "Módulo 4 — Runas escandinavas"
      },
      {
        "type": "p",
        "source": "Runic healing, runic prediction and the worlds of the Yggdrasil tree form the core of the Northern-tradition module.",
        "translation": "La sanación rúnica, la predicción mediante runas y los mundos del árbol Yggdrasil constituyen los temas centrales del módulo de tradición nórdica."
      },
      {
        "type": "h2",
        "source": "Module 5 — Western European Tradition: Tarot",
        "translation": "Módulo 5 — Tradición de Europa occidental: tarot"
      },
      {
        "type": "p",
        "source": "Great Arcana, elemental symbolism, the Sephiroth tree, higher Tarot material and prediction practice are grouped here as one symbolic-study sequence.",
        "translation": "Los arcanos mayores, el simbolismo de los elementos, el árbol de las sefirot, el material de tarot avanzado y la práctica de la predicción se agrupan en una secuencia de estudio simbólico."
      },
      {
        "type": "h2",
        "source": "Module 6 — Taoism and Chinese Heritage",
        "translation": "Módulo 6 — Taoísmo y herencia china"
      },
      {
        "type": "p",
        "source": "This part of the archive connects holistic Chinese-medicine principles, body–mind harmony, Chinese forecasting and I Ching study.",
        "translation": "Esta parte del archivo reúne los principios holísticos de la medicina china, la armonía entre cuerpo y mente, la predicción china y el estudio del I Ching."
      },
      {
        "type": "h2",
        "source": "Module 7 — Slavic Magic & Shamanism",
        "translation": "Módulo 7 — Magia y chamanismo eslavos"
      },
      {
        "type": "p",
        "source": "Myths, legends, fairy-tale imagery, dream material and transformational mystery work form the Slavic-study module.",
        "translation": "Los mitos, las leyendas, las imágenes de los cuentos de hadas, el material de los sueños y los misterios de transformación forman el módulo de estudios eslavos."
      },
      {
        "type": "h2",
        "source": "Module 8 — American Shamanism / Toltec Material",
        "translation": "Módulo 8 — Chamanismo americano / material tolteca"
      },
      {
        "type": "p",
        "source": "The advanced archive lists a symbolic 'Machinery Room' or place-of-power practice, ritual helpers, Toltec material, historical money-magic modules and Sufi material.",
        "translation": "El archivo avanzado enumera una práctica simbólica llamada «Sala de máquinas» o lugar de poder, ayudantes rituales, material tolteca, módulos históricos de magia del dinero y material sufí."
      }
    ]
  },
  "applied/energy-massage": {
    "sourceLocale": "ru",
    "sourceUrl": "https://psimaster.net/service?shs_term_node_tid_depth=12362",
    "notice": "Traducción al español del original ruso de PsiMaster. El contenido histórico y simbólico no implica efectos comprobados.",
    "blocks": [
      {
        "type": "h1",
        "source": "Курс энергетических массажей",
        "translation": "Curso de masajes energéticos"
      },
      {
        "type": "p",
        "source": "Исторический практический курс, сочетающий разогрев тела, телесное внимание и язык Reiki/energy-work.",
        "translation": "Curso práctico histórico que combina el calentamiento del cuerpo, la atención corporal y el lenguaje del Reiki y el trabajo energético."
      },
      {
        "type": "h2",
        "source": "Базовая структура",
        "translation": "Estructura básica"
      },
      {
        "type": "li",
        "source": "Разогрев тела и настройка внимания",
        "translation": "Calentamiento corporal y enfoque de la atención"
      },
      {
        "type": "li",
        "source": "Практики телесного ресурса",
        "translation": "Prácticas de recursos corporales"
      },
      {
        "type": "li",
        "source": "Парная практика и наблюдение за ощущениями",
        "translation": "Práctica en pareja y observación de las sensaciones"
      },
      {
        "type": "p",
        "source": "Не представлен как медицинский массаж или лечение.",
        "translation": "No se presenta como masaje médico ni tratamiento."
      }
    ]
  },
  "traditions/egypt": {
    "sourceLocale": "ru",
    "sourceUrl": "https://psitrends.com/ru/cat-train-ru/skoly/misterii-egipta",
    "notice": "Traducción al español del original ruso de PsiTrends. El contenido histórico y simbólico no implica efectos comprobados.",
    "blocks": [
      {
        "type": "h1",
        "source": "Мистерии Египта",
        "translation": "Misterios de Egipto"
      },
      {
        "type": "p",
        "source": "Работа в Египетской Традиции",
        "translation": "Trabajo en la tradición egipcia"
      },
      {
        "type": "p",
        "source": "● Египетская Культура существовала более 4000 лет. Это в два раза дольше, чем наша современная цивилизация. ● Египетская магия была известна далеко за пределами Египта. Это именно у Египетских жрецов обучался Моисей. ● Египетская культура держит фундамент знаний для западной магии, христианству, античным орденам и др. Египетские знание пытались постичь ведушие полководцы мира. ● Египетская культура держит Канал Связи с предыдущей цивилизацией, цивилизацией Атлантов. И имеет выход на праотцов, архонтов. ● Египетская Традиция - это именно та система, которая помогает вам вернуться ближе к себе, к Первоистоку.",
        "translation": "● El texto histórico sostiene que la cultura egipcia existió durante más de 4000 años y la compara con la civilización moderna, afirmando que duró el doble. ● El autor afirma que la magia egipcia era conocida mucho más allá de Egipto y atribuye a los sacerdotes egipcios la formación de Moisés. ● Según la exposición histórica, la cultura egipcia sostiene una base de conocimientos para la magia occidental, el cristianismo, las órdenes antiguas y otras tradiciones; los grandes jefes militares habrían tratado de conocerla. ● En su interpretación esotérica, la cultura egipcia mantendría un canal de conexión con la supuesta civilización anterior de la Atlántida, los antepasados y los arcontes. ● El autor presenta la tradición egipcia como un sistema para acercarse a uno mismo y a la fuente primigenia. Estas son afirmaciones del archivo, no hechos históricos ni efectos demostrados."
      },
      {
        "type": "p",
        "source": "Это в два раза дольше, чем наша современная цивилизация.",
        "translation": "Según la comparación del texto histórico, habría durado el doble que nuestra civilización moderna."
      },
      {
        "type": "p",
        "source": "● Египетская магия была известна далеко за пределами Египта. Это именно у Египетских жрецов обучался Моисей.",
        "translation": "● El texto histórico afirma que la magia egipcia era conocida mucho más allá de Egipto y atribuye a los sacerdotes egipcios la formación de Moisés."
      },
      {
        "type": "p",
        "source": "● Египетская культура держит фундамент знаний для западной магии, христианству, античным орденам и др. Египетские знание пытались постичь ведушие полководцы мира.",
        "translation": "● El autor presenta la cultura egipcia como fundamento de conocimientos de la magia occidental, el cristianismo, las órdenes antiguas y otras tradiciones, y afirma que grandes jefes militares intentaron comprender ese saber."
      },
      {
        "type": "p",
        "source": "● Египетская культура держит Канал Связи с предыдущей цивилизацией, цивилизацией Атлантов. И имеет выход на праотцов, архонтов.",
        "translation": "● En el marco esotérico del archivo, se postula un canal de conexión con la supuesta civilización de la Atlántida, los antepasados y los arcontes; no es una afirmación histórica comprobada."
      },
      {
        "type": "p",
        "source": "● Египетская Традиция - это именно та система, которая помогает вам вернуться ближе к себе, к Первоистоку.",
        "translation": "● La tradición egipcia se presenta en el archivo como un sistema para volver a acercarse a uno mismo y a la fuente primigenia."
      },
      {
        "type": "h2",
        "source": "Включение в Египетскую Традицию",
        "translation": "Incorporación a la tradición egipcia"
      },
      {
        "type": "p",
        "source": "Включение в Египетскую Традицию дает размах в тех вопросах, которыми вы занимаетесь. 1. Расширение, проявленность, масштаб - при работе с Каналом Ра. 2. Победы - при работе с Каналом Гора - быстрое и масштабное достижение целей. 3. Изысканность в управление и изящное решение проблем - при работе с Каналом Исиды. 4. Глубокую интуицию, видение, мудрость - при работе с Каналом Тота. 5. Безупречность. В здоровье, отношениях и делах - при работе с Каналом Маат. 6. Полнота и благополучие. Женская и мужская Сила - при работе с Каналами Хатхор и Мин. 7. Освобождение, очищение, слияние с Первоистоком - при работе с Каналом Осириса. Это ключевые энергии, которые в первую очередь раскачивают ваше сознание, расширяют и укрепляют ваше Духовное тело, тело Души, что кардинально влияет на вашу проявлянность в мире.",
        "translation": "El archivo atribuye a la incorporación a la tradición egipcia una mayor amplitud en las actividades personales, y describe siete asociaciones simbólicas: 1. Expansión, manifestación y escala — canal de Ra. 2. Victoria y logro rápido y amplio de objetivos — canal de Horus. 3. Refinamiento en la gestión y resolución elegante de problemas — canal de Isis. 4. Intuición profunda, visión y sabiduría — canal de Thot. 5. Impecabilidad en salud, relaciones y asuntos personales — canal de Maat. 6. Plenitud y bienestar, fuerza femenina y masculina — canales de Hathor y Min. 7. Liberación, purificación y unión con la fuente primigenia — canal de Osiris. El autor atribuye a estas energías un efecto sobre la conciencia, el cuerpo espiritual y el alma; se conservan como conceptos simbólicos del texto, no como efectos o resultados comprobados."
      },
      {
        "type": "p",
        "source": "1. Расширение, проявленность, масштаб - при работе с Каналом Ра.",
        "translation": "1. Expansión, manifestación y escala: asociación simbólica con el canal de Ra."
      },
      {
        "type": "p",
        "source": "2. Победы - при работе с Каналом Гора - быстрое и масштабное достижение целей.",
        "translation": "2. Victoria y logro rápido y amplio de objetivos: asociación simbólica con el canal de Horus, según el archivo."
      },
      {
        "type": "p",
        "source": "3. Изысканность в управление и изящное решение проблем - при работе с Каналом Исиды.",
        "translation": "3. Refinamiento en la gestión y resolución elegante de problemas: asociación simbólica con el canal de Isis."
      },
      {
        "type": "p",
        "source": "4. Глубокую интуицию, видение, мудрость - при работе с Каналом Тота.",
        "translation": "4. Intuición profunda, visión y sabiduría: asociación simbólica con el canal de Thot."
      },
      {
        "type": "p",
        "source": "5. Безупречность. В здоровье, отношениях и делах - при работе с Каналом Маат.",
        "translation": "5. Impecabilidad en salud, relaciones y asuntos personales: asociación simbólica con el canal de Maat; no es una promesa de salud."
      },
      {
        "type": "p",
        "source": "6. Полнота и благополучие. Женская и мужская Сила - при работе с Каналами Хатхор и Мин.",
        "translation": "6. Plenitud y bienestar, fuerza femenina y masculina: asociación simbólica con los canales de Hathor y Min."
      },
      {
        "type": "p",
        "source": "7. Освобождение, очищение, слияние с Первоистоком - при работе с Каналом Осириса.",
        "translation": "7. Liberación, purificación y unión con la fuente primigenia: asociación simbólica con el canal de Osiris."
      },
      {
        "type": "p",
        "source": "Это ключевые энергии, которые в первую очередь раскачивают ваше сознание, расширяют и укрепляют ваше Духовное тело, тело Души, что кардинально влияет на вашу проявлянность в мире.",
        "translation": "El autor describe estas energías clave como capaces de impulsar la conciencia, ampliar y fortalecer el cuerpo espiritual y el alma e influir en la manifestación personal en el mundo. Se conserva esta descripción como lenguaje esotérico histórico, sin presentar esos efectos como comprobados."
      }
    ]
  },
  "mysteries/egyptian-hypno-course": {
    "sourceLocale": "ru",
    "sourceUrl": "https://psitrends.com/ru/cat-train-ru/advanced-ru/gypno-egypt",
    "notice": "Traducción al español del original ruso de PsiTrends. El contenido histórico y simbólico no implica efectos comprobados.",
    "blocks": [
      {
        "type": "h2",
        "source": "Египетский курс — восемь шагов",
        "translation": "Curso egipcio: ocho pasos"
      },
      {
        "type": "p",
        "source": "В архиве PsiTrends Египетский курс соединяет символику египетских архетипов с восьмишаговой моделью работы с личной или проектной целью.",
        "translation": "En el archivo de PsiTrends, el curso egipcio combina el simbolismo de los arquetipos egipcios con un modelo de ocho pasos para trabajar con un objetivo personal o de un proyecto."
      },
      {
        "type": "h3",
        "source": "1. Первичный анализ — Хатхор",
        "translation": "1. Análisis inicial — Hathor"
      },
      {
        "type": "p",
        "source": "Прояснение ситуации, желаний и исходного запроса. В исходном курсе этот этап символически связывался с КА — «витальной силой».",
        "translation": "Aclarar la situación, los deseos y la petición inicial. En el curso original, esta etapa se asociaba simbólicamente con el KA, la «fuerza vital»."
      },
      {
        "type": "h3",
        "source": "2. Ясность — Тот",
        "translation": "2. Claridad — Thot"
      },
      {
        "type": "p",
        "source": "Выбор фокуса, отделение существенного от лишнего и формулировка цели. В терминологии архива здесь использовался образ БА — «тела сознания».",
        "translation": "Elegir el foco, distinguir lo esencial de lo superfluo y formular el objetivo. En la terminología del archivo se utilizaba la imagen del BA, el «cuerpo de la conciencia»."
      },
      {
        "type": "h3",
        "source": "3. Решение — Исида",
        "translation": "3. Decisión — Isis"
      },
      {
        "type": "p",
        "source": "Поиск вариантов и превращение идеи в более ясный план. Исторический текст связывал этот шаг с ИБ — символическим «телом интуиции».",
        "translation": "Buscar opciones y convertir una idea en un plan más claro. El texto histórico asociaba este paso con el IB, el «cuerpo de la intuición» simbólico."
      },
      {
        "type": "h3",
        "source": "4. Действия — Гор",
        "translation": "4. Acciones — Horus"
      },
      {
        "type": "p",
        "source": "Переход от плана к действиям, контактам и необходимым ресурсам. В архиве этому соответствовал образ Хайбид — «тела действий».",
        "translation": "Pasar del plan a las acciones, los contactos y los recursos necesarios. En el archivo correspondía a la imagen de Jaibit, el «cuerpo de las acciones»."
      },
      {
        "type": "h3",
        "source": "5. Освобождение от ограничений — Осирис",
        "translation": "5. Liberación de las limitaciones — Osiris"
      },
      {
        "type": "p",
        "source": "Исследование внутренних страхов, установок и привычных ограничений, которые мешают движению. Источник использовал здесь образ САХ — «тела света / масштаба».",
        "translation": "Explorar los miedos internos, creencias y limitaciones habituales que dificultan avanzar. La fuente utilizaba la imagen del SAH, el «cuerpo de luz / amplitud»."
      },
      {
        "type": "h3",
        "source": "6. Ресурсы — Мин",
        "translation": "6. Recursos — Min"
      },
      {
        "type": "p",
        "source": "Поиск новых идей, людей, возможностей и дополнительных ресурсов для проекта. В историческом словаре курса этот шаг связывался с СЕКХЕМ — «телом силы».",
        "translation": "Buscar ideas, personas, oportunidades y recursos adicionales para el proyecto. En el vocabulario histórico del curso, este paso se asociaba con el SEKHEM, el «cuerpo de fuerza»."
      },
      {
        "type": "h3",
        "source": "7. Масштаб — Ра",
        "translation": "7. Amplitud — Ra"
      },
      {
        "type": "p",
        "source": "Расширение горизонта задачи и исследование следующего уровня проявленности. В исходном материале использовался образ РЕН — «тела сути / имени».",
        "translation": "Ampliar el horizonte de la tarea y explorar el siguiente nivel de manifestación. El material original utilizaba la imagen del REN, el «cuerpo de la esencia / nombre»."
      },
      {
        "type": "h3",
        "source": "8. Новое видение — Маат",
        "translation": "8. Nueva visión — Maat"
      },
      {
        "type": "p",
        "source": "Переоценка направления, образа себя, миссии и возможных новых путей развития. Исторический текст связывал финальный шаг с ХУ — образом «тела духа».",
        "translation": "Reevaluar la dirección, la imagen de uno mismo, la misión y posibles nuevas vías de desarrollo. El texto histórico asociaba el último paso con el HU, imagen del «cuerpo del espíritu»."
      }
    ]
  },
  "mysteries/guidance-of-gods": {
    "sourceLocale": "ru",
    "sourceUrl": "https://psitrends.com/ru/misterii/podskazki-bogov",
    "notice": "Traducción al español del original ruso de PsiTrends. El contenido histórico y simbólico no implica efectos comprobados.",
    "blocks": [
      {
        "type": "h2",
        "source": "Подсказки Богов — архетипическое чтение",
        "translation": "Orientación de los dioses: lectura arquetípica"
      },
      {
        "type": "p",
        "source": "Материал PsiTrends описывает этот подход как работу с древними архетипическими системами для дополнительного взгляда на ситуацию. Человек выбирает традицию и формулирует вопрос, а символический материал используется для размышления о возможных решениях.",
        "translation": "El material de PsiTrends describe este enfoque como un trabajo con antiguos sistemas arquetípicos para obtener una perspectiva adicional de una situación. La persona elige una tradición y formula una pregunta; el material simbólico se utiliza para reflexionar sobre posibles soluciones."
      },
      {
        "type": "h2",
        "source": "Традиции и символические системы",
        "translation": "Tradiciones y sistemas simbólicos"
      },
      {
        "type": "p",
        "source": "В архиве перечислены греческий, египетский, скандинавский, даосский пантеоны, образы Майя и Ацтеков, а также фигуры Сефиротической традиции.",
        "translation": "El archivo enumera los panteones griego, egipcio, escandinavo y taoísta, las imágenes de mayas y aztecas y las figuras de la tradición de las Sefirot."
      },
      {
        "type": "h2",
        "source": "Процесс",
        "translation": "Proceso"
      },
      {
        "type": "h3",
        "source": "1. Постановка цели",
        "translation": "1. Formulación del objetivo"
      },
      {
        "type": "p",
        "source": "Сначала уточняется проблема и формулируется вопрос или цель.",
        "translation": "Primero se aclara el problema y se formula una pregunta u objetivo."
      },
      {
        "type": "h3",
        "source": "2. Архетипический совет",
        "translation": "2. Orientación arquetípica"
      },
      {
        "type": "p",
        "source": "Затем выбранная традиция используется как символическая рамка для поиска ассоциаций, подсказок и вариантов действия.",
        "translation": "Después se emplea la tradición elegida como marco simbólico para buscar asociaciones, pistas y opciones de acción."
      },
      {
        "type": "h3",
        "source": "3. Интеграция",
        "translation": "3. Integración"
      },
      {
        "type": "p",
        "source": "Полученный материал переводится в конкретные наблюдения и действия, которые человек может проверить в реальной ситуации.",
        "translation": "El material obtenido se traduce en observaciones y acciones concretas que la persona puede comprobar en la situación real."
      },
      {
        "type": "h2",
        "source": "Руническая линия",
        "translation": "Línea rúnica"
      },
      {
        "type": "p",
        "source": "Отдельный шестисессионный блок использует пары рун — Феху; Уруз и Турисаз; Альгиз и Райдо; Вуньо и Манназ; Кеназ и Гебо — как последовательность тем от вариантов и движения к опоре, самооценке и выражению идей.",
        "translation": "Un bloque independiente de seis sesiones utiliza parejas de runas —Fehu; Uruz y Thurisaz; Algiz y Raidho; Wunjo y Mannaz; Kenaz y Gebo— como secuencia temática que va de las opciones y el movimiento al apoyo, la autoestima y la expresión de ideas."
      }
    ]
  },
  "mysteries/initiations": {
    "sourceLocale": "ru",
    "sourceUrl": "https://psitrends.com/ru/cat-train-ru/advanced-ru/myst-ru",
    "notice": "Traducción al español del original ruso de PsiTrends. El contenido histórico y simbólico no implica efectos comprobados.",
    "blocks": [
      {
        "type": "h2",
        "source": "Мистерии и инициации — обзор",
        "translation": "Misterios e iniciaciones: panorama general"
      },
      {
        "type": "p",
        "source": "Архивная программа PsiTrends объединяет архетипические расстановки, символические инициации и практики разных традиций как способы исследования личного запроса, отношений, целей и внутренних конфликтов.",
        "translation": "El programa de archivo de PsiTrends combina constelaciones arquetípicas, iniciaciones simbólicas y prácticas de distintas tradiciones como formas de explorar una petición personal, las relaciones, los objetivos y los conflictos internos."
      },
      {
        "type": "h2",
        "source": "Основные направления",
        "translation": "Áreas principales"
      },
      {
        "type": "h3",
        "source": "Архетипические мистерии любви",
        "translation": "Misterios arquetípicos del amor"
      },
      {
        "type": "p",
        "source": "Исследование внутренних частей и образов души через расстановочную форму: скрытые напряжения, желания, страхи и отношения с собственными архетипическими фигурами.",
        "translation": "Exploración de las partes internas y las imágenes del alma mediante el formato de constelaciones: tensiones ocultas, deseos, miedos y relaciones con las propias figuras arquetípicas."
      },
      {
        "type": "h3",
        "source": "Инициация в Канал",
        "translation": "Iniciación en el Canal"
      },
      {
        "type": "p",
        "source": "Исторический формат включал символическую сонастройку с выбранной традицией, создание мандалы и работу с личным артефактом как с фокусом внимания и смысла.",
        "translation": "El formato histórico incluía la sintonización simbólica con la tradición elegida, la creación de un mandala y el trabajo con un artefacto personal como foco de atención y significado."
      },
      {
        "type": "li",
        "source": "Анализ качеств выбранного архетипического Канала в расстановочном поле.",
        "translation": "Análisis de las cualidades del Canal arquetípico elegido en el campo de las constelaciones."
      },
      {
        "type": "li",
        "source": "Исследование внутренних ограничений и конфликтов относительно этих качеств.",
        "translation": "Exploración de las limitaciones internas y los conflictos relacionados con esas cualidades."
      },
      {
        "type": "li",
        "source": "Закрепление переживания через образную / гипнотическую практику и исторический ритуал инициации.",
        "translation": "Afianzamiento de la experiencia mediante una práctica imaginativa o hipnótica y el antiguo ritual de iniciación."
      },
      {
        "type": "h3",
        "source": "Руны и бизнес",
        "translation": "Runas y negocios"
      },
      {
        "type": "p",
        "source": "Отдельное направление использовало скандинавские рунические архетипы как символическую модель для анализа целей, вариантов решения и личной стратегии.",
        "translation": "Un área independiente utilizaba los arquetipos rúnicos escandinavos como modelo simbólico para analizar objetivos, opciones de solución y estrategia personal."
      },
      {
        "type": "h3",
        "source": "Архетипическая диагностика и поддержка",
        "translation": "Diagnóstico y apoyo arquetípicos"
      },
      {
        "type": "p",
        "source": "В архиве также описаны системные расстановки, работа с рунами, Таро и образами богов как способы структурировать ситуацию и сформулировать возможные действия.",
        "translation": "El archivo también describe las constelaciones sistémicas y el trabajo con runas, Tarot e imágenes de dioses como formas de estructurar una situación y formular posibles acciones."
      }
    ]
  },
  "applied/body-psychotherapy-bodynamics": {
    "sourceLocale": "ru",
    "sourceUrl": "https://psimaster.net/service?shs_term_node_tid_depth=12403",
    "notice": "Traducción al español del original ruso de PsiMaster. El contenido histórico y simbólico no implica efectos comprobados.",
    "blocks": [
      {
        "type": "h1",
        "source": "Телесная психотерапия (Бодинамика)",
        "translation": "Psicoterapia corporal (Bodinámica)"
      },
      {
        "type": "p",
        "source": "Архивная программа о телесных ощущениях, ранних переживаниях, границах и поддержке внутреннего ребёнка.",
        "translation": "Programa de archivo sobre sensaciones corporales, experiencias tempranas, límites y apoyo al niño interior."
      },
      {
        "type": "h2",
        "source": "Темы",
        "translation": "Temas"
      },
      {
        "type": "li",
        "source": "Контакт с телом и ощущениями",
        "translation": "Contacto con el cuerpo y las sensaciones"
      },
      {
        "type": "li",
        "source": "Ранние этапы развития",
        "translation": "Etapas tempranas del desarrollo"
      },
      {
        "type": "li",
        "source": "Границы и автономия",
        "translation": "Límites y autonomía"
      },
      {
        "type": "li",
        "source": "Получение поддержки",
        "translation": "Recibir apoyo"
      },
      {
        "type": "li",
        "source": "Телесные реакции на стресс",
        "translation": "Reacciones corporales al estrés"
      },
      {
        "type": "p",
        "source": "Перенесено без обещаний излечения травм через прикосновение.",
        "translation": "Se reproduce sin promesas de curación de traumas mediante el contacto físico."
      }
    ]
  },
  "applied/hypnotherapy-regressions": {
    "sourceLocale": "ru",
    "sourceUrl": "https://psimaster.net/service?shs_term_node_tid_depth=12408",
    "notice": "Traducción al español del original ruso de PsiMaster. El contenido histórico y simbólico no implica efectos comprobados.",
    "blocks": [
      {
        "type": "h1",
        "source": "Гипнотерапия и регрессии прошлых жизней",
        "translation": "Hipnoterapia y regresiones a vidas pasadas"
      },
      {
        "type": "p",
        "source": "Архивная страница PsiMaster объединяет гипнотерапевтическую, образную и регрессионную работу.",
        "translation": "Página de archivo de PsiMaster que reúne el trabajo hipnoterapéutico, imaginativo y regresivo."
      },
      {
        "type": "h2",
        "source": "Ключевая рамка",
        "translation": "Marco fundamental"
      },
      {
        "type": "p",
        "source": "Образы «прошлых жизней» сохраняются как субъективный образный материал бессознательного, а не утверждение об их объективной реальности.",
        "translation": "Las imágenes de «vidas pasadas» se conservan como material subjetivo e imaginativo del inconsciente, no como afirmación de su realidad objetiva."
      },
      {
        "type": "h2",
        "source": "Связанные методы",
        "translation": "Métodos relacionados"
      },
      {
        "type": "li",
        "source": "Гипнотерапевтическое исследование стрессовых реакций",
        "translation": "Exploración hipnoterapéutica de las reacciones al estrés"
      },
      {
        "type": "li",
        "source": "Образная терапия",
        "translation": "Terapia mediante imágenes"
      },
      {
        "type": "li",
        "source": "Системные/бизнес-расстановки в историческом контексте",
        "translation": "Constelaciones sistémicas y empresariales en su contexto histórico."
      }
    ]
  },
  "applied/imagery-therapy-symboldrama": {
    "sourceLocale": "ru",
    "sourceUrl": "https://psimaster.net/service?shs_term_node_tid_depth=12405",
    "notice": "Traducción al español del original ruso de PsiMaster. El contenido histórico y simbólico no implica efectos comprobados.",
    "blocks": [
      {
        "type": "h1",
        "source": "Образная терапия. Символдрама",
        "translation": "Terapia mediante imágenes. Simbolodrama"
      },
      {
        "type": "p",
        "source": "Пяти-модульная программа работы с образами и воображением.",
        "translation": "Programa de cinco módulos de trabajo con imágenes y la imaginación."
      },
      {
        "type": "h2",
        "source": "1. Фундамент личности",
        "translation": "1. Fundamentos de la personalidad"
      },
      {
        "type": "p",
        "source": "Луг, цветок, безопасное место",
        "translation": "Prado, flor, lugar seguro"
      },
      {
        "type": "h2",
        "source": "2. Жизненная сила",
        "translation": "2. Fuerza vital"
      },
      {
        "type": "p",
        "source": "Ручей, место силы, источник, оазис, купель",
        "translation": "Arroyo, lugar de fuerza, fuente, oasis, pila de inmersión"
      },
      {
        "type": "h2",
        "source": "3. Импульс развития",
        "translation": "3. Impulso de desarrollo"
      },
      {
        "type": "p",
        "source": "Гора, дом, опушка леса",
        "translation": "Montaña, casa, claro del bosque"
      },
      {
        "type": "h2",
        "source": "4. Мужская / женская идентичность",
        "translation": "4. Identidad masculina y femenina"
      },
      {
        "type": "p",
        "source": "Сосуд, меч, мастерская, родовые образы",
        "translation": "Vasija, espada, taller, imágenes del linaje"
      },
      {
        "type": "h2",
        "source": "5. Любовь и отношения",
        "translation": "5. Amor y relaciones"
      },
      {
        "type": "p",
        "source": "Озеро, два берега, парные мотивы",
        "translation": "Lago, dos orillas, motivos de pareja"
      },
      {
        "type": "p",
        "source": "Старые медицинские гарантии, цены и рекламные формулировки не переносятся.",
        "translation": "No se reproducen las antiguas garantías médicas, precios ni formulaciones publicitarias."
      }
    ]
  },
  "applied/archetypal-therapy/big-figures": {
    "sourceLocale": "ru",
    "sourceUrl": "https://psimaster.net/service?shs_term_node_tid_depth=12425",
    "notice": "Traducción al español del original ruso de PsiMaster. El contenido histórico y simbólico no implica efectos comprobados.",
    "blocks": [
      {
        "type": "h1",
        "source": "Большие фигуры",
        "translation": "Grandes figuras"
      },
      {
        "type": "p",
        "source": "Большая historical/applied программа архетипической работы.",
        "translation": "Amplio programa histórico y aplicado de trabajo arquetípico."
      },
      {
        "type": "h2",
        "source": "1A. Демиурги",
        "translation": "1A. Demiurgos"
      },
      {
        "type": "p",
        "source": "Хронос, Эрос, Кетцалькоатль, I Аркан",
        "translation": "Cronos, Eros, Quetzalcóatl, Arcano I"
      },
      {
        "type": "h2",
        "source": "1B. Сила стихий",
        "translation": "1B. El poder de los elementos"
      },
      {
        "type": "p",
        "source": "Огонь, Воздух, Земля, Вода",
        "translation": "Fuego, aire, tierra, agua"
      },
      {
        "type": "h2",
        "source": "1C. Сила Солнца",
        "translation": "1C. El poder del Sol"
      },
      {
        "type": "p",
        "source": "Ра, Гелиос, Митра, Кинич Ахау",
        "translation": "Ra, Helios, Mitra, Kinich Ahau"
      },
      {
        "type": "h2",
        "source": "2A. Женские инициации",
        "translation": "2A. Iniciaciones femeninas"
      },
      {
        "type": "p",
        "source": "Артемида, Афродита, Афина, Гера",
        "translation": "Artemisa, Afrodita, Atenea, Hera"
      },
      {
        "type": "h2",
        "source": "2B. Материнство",
        "translation": "2B. Maternidad"
      },
      {
        "type": "p",
        "source": "Деметра, Хатхор, Кибела, III Аркан",
        "translation": "Deméter, Hathor, Cibeles, Arcano III"
      },
      {
        "type": "h2",
        "source": "3A. Мужские инициации",
        "translation": "3A. Iniciaciones masculinas"
      },
      {
        "type": "p",
        "source": "Геракл, Арес/Марс, Аполлон, Гор",
        "translation": "Heracles, Ares/Marte, Apolo, Horus"
      },
      {
        "type": "h2",
        "source": "3B. Владыки",
        "translation": "3B. Soberanos"
      },
      {
        "type": "p",
        "source": "Один, Зевс/Юпитер, Нептун, IV Аркан",
        "translation": "Odín, Zeus/Júpiter, Neptuno, Arcano IV"
      },
      {
        "type": "h2",
        "source": "4. Любовь и полнота жизни",
        "translation": "4. Amor y plenitud de la vida"
      },
      {
        "type": "p",
        "source": "Эрос, Психея, Фрейя/Фрейр, Дионис, Пан, Мин/Ярило",
        "translation": "Eros, Psique, Freyja/Freyr, Dioniso, Pan, Min/Yarilo"
      },
      {
        "type": "h2",
        "source": "5. Власть и деньги",
        "translation": "5. Poder y dinero"
      },
      {
        "type": "p",
        "source": "Исида, Гор, Гермес/Меркурий, Гефест, Ньерд",
        "translation": "Isis, Horus, Hermes/Mercurio, Hefesto, Njord"
      },
      {
        "type": "h2",
        "source": "6. Исторический блок «Сила здоровья»",
        "translation": "6. Bloque histórico «La fuerza de la salud»"
      },
      {
        "type": "p",
        "source": "Маат, Ахура Мазда, Эйр, Асклепий, Осирис, Тефнут — как символические темы, не медицинские обещания",
        "translation": "Maat, Ahura Mazda, Eir, Asclepio, Osiris y Tefnut como temas simbólicos, no promesas médicas"
      },
      {
        "type": "h2",
        "source": "7. Знание и предназначение",
        "translation": "7. Conocimiento y propósito"
      },
      {
        "type": "p",
        "source": "Норны, Гна, Тот, Аид/Геката и ряд Арканов",
        "translation": "Nornas, Gná, Thot, Hades/Hécate y varios arcanos"
      }
    ]
  },
  "applied/archetypal-therapy/program": {
    "sourceLocale": "ru",
    "sourceUrl": "https://psimaster.net/service?shs_term_node_tid_depth=12462",
    "notice": "Traducción al español del original ruso de PsiMaster. El contenido histórico y simbólico no implica efectos comprobados.",
    "blocks": [
      {
        "type": "h1",
        "source": "Курс Архетипической терапии",
        "translation": "Curso de terapia arquetípica"
      },
      {
        "type": "p",
        "source": "Исторический курс, опирающийся на юнгианскую идею архетипов и символический материал бессознательного.",
        "translation": "Curso histórico basado en la idea junguiana de los arquetipos y el material simbólico del inconsciente."
      },
      {
        "type": "h2",
        "source": "Инструменты",
        "translation": "Herramientas"
      },
      {
        "type": "li",
        "source": "Наблюдение и свободные ассоциации",
        "translation": "Observación y asociaciones libres"
      },
      {
        "type": "li",
        "source": "Работа с образами воображения",
        "translation": "Trabajo con imágenes de la imaginación"
      },
      {
        "type": "li",
        "source": "Символдрама",
        "translation": "Simbolodrama"
      },
      {
        "type": "li",
        "source": "Эмоционально-образная терапия",
        "translation": "Terapia emocional mediante imágenes"
      },
      {
        "type": "li",
        "source": "Гипнотерапия",
        "translation": "Hipnoterapia"
      },
      {
        "type": "li",
        "source": "Системные расстановки",
        "translation": "Constelaciones sistémicas"
      },
      {
        "type": "h2",
        "source": "Архетип и тень",
        "translation": "Arquetipo y sombra"
      },
      {
        "type": "p",
        "source": "Исследование скрытых или подавленных частей личности и способов их интеграции.",
        "translation": "Exploración de las partes ocultas o reprimidas de la personalidad y de las formas de integrarlas."
      }
    ]
  },
  "applied/business/demiurges-of-creation": {
    "sourceLocale": "ru",
    "sourceUrl": "https://psimaster.net/service?shs_term_node_tid_depth=12407",
    "notice": "Traducción al español del original ruso de PsiMaster. El contenido histórico y simbólico no implica efectos comprobados.",
    "blocks": [
      {
        "type": "h1",
        "source": "Демиурги Творения. Гипнокоучинг для бизнеса",
        "translation": "Demiurgos de la creación. Hipnocoaching para empresas"
      },
      {
        "type": "p",
        "source": "Applied-программа, где мифологические и Таро-образы используются как рамки анализа бизнес-задач.",
        "translation": "Programa aplicado en el que las imágenes mitológicas y del Tarot se utilizan como marcos para analizar tareas empresariales."
      },
      {
        "type": "h2",
        "source": "1. Демиурги древних традиций",
        "translation": "1. Demiurgos de las tradiciones antiguas"
      },
      {
        "type": "p",
        "source": "Ра; Эрос и Яйцо Смысла; Вишну; Пернатый Змей; Митра; афро-карибская традиция; Алатырь.",
        "translation": "Ra; Eros y el Huevo del Sentido; Vishnú; la Serpiente Emplumada; Mitra; la tradición afrocaribeña; Alatyr."
      },
      {
        "type": "h2",
        "source": "2. Порталы стихий",
        "translation": "2. Portales de los elementos"
      },
      {
        "type": "p",
        "source": "Огонь, Вода, Воздух, Земля и историческая фигура Тролля.",
        "translation": "Fuego, agua, aire, tierra y la figura histórica del trol."
      },
      {
        "type": "h2",
        "source": "3. Античность и новые возможности",
        "translation": "3. La Antigüedad y nuevas posibilidades"
      },
      {
        "type": "p",
        "source": "Гермес/Меркурий, Фортуна, Тихе, Нептун, Афина, Ника, Зевс.",
        "translation": "Hermes/Mercurio, Fortuna, Tique, Neptuno, Atenea, Niké, Zeus."
      },
      {
        "type": "h2",
        "source": "4. Арканы в бизнесе",
        "translation": "4. Arcanos en los negocios"
      },
      {
        "type": "p",
        "source": "1, 10, 19, 7, 15, 6 и 4 Арканы.",
        "translation": "Arcanos 1, 10, 19, 7, 15, 6 y 4."
      }
    ]
  },
  "mysteries/egypt/high-wisdom": {
    "sourceLocale": "ru",
    "sourceUrl": "https://psimaster.net/service?shs_term_node_tid_depth=12455",
    "notice": "Traducción al español del original ruso de PsiMaster. El contenido histórico y simbólico no implica efectos comprobados.",
    "blocks": [
      {
        "type": "h1",
        "source": "Высокая мудрость Египетских Богов",
        "translation": "La sabiduría superior de los dioses egipcios"
      },
      {
        "type": "p",
        "source": "Историческая программа PsiMaster по египетской символической традиции. Сохраняется как учебный архив без старых обещаний исцеления и сверхъестественного эффекта.",
        "translation": "Programa histórico de PsiMaster sobre la tradición simbólica egipcia. Se conserva como archivo de estudio, sin las antiguas promesas de curación ni de efectos sobrenaturales."
      },
      {
        "type": "h2",
        "source": "7 модулей",
        "translation": "7 módulos"
      },
      {
        "type": "h3",
        "source": "1. Осирис",
        "translation": "1. Osiris"
      },
      {
        "type": "p",
        "source": "Очищение и завершение старого этапа; образы Ка, Ба, Иб и Хайбид в языке курса.",
        "translation": "Purificación y cierre de una etapa anterior; las imágenes de Ka, Ba, Ib y Jaibit en el lenguaje del curso."
      },
      {
        "type": "h3",
        "source": "2. Маат",
        "translation": "2. Maat"
      },
      {
        "type": "p",
        "source": "Порядок, баланс и внутренние ориентиры.",
        "translation": "Orden, equilibrio y orientación interior."
      },
      {
        "type": "h3",
        "source": "3. Гор",
        "translation": "3. Horus"
      },
      {
        "type": "p",
        "source": "Действие, творчество и запуск дела.",
        "translation": "Acción, creatividad e inicio de proyectos."
      },
      {
        "type": "h3",
        "source": "4. Исида",
        "translation": "4. Isis"
      },
      {
        "type": "p",
        "source": "Стратегия и нестандартные решения.",
        "translation": "Estrategia y soluciones no convencionales."
      },
      {
        "type": "h3",
        "source": "5. Хатхор и Тефнут",
        "translation": "5. Hathor y Tefnut"
      },
      {
        "type": "p",
        "source": "Поддержка, забота и восстановление как символические темы.",
        "translation": "Apoyo, cuidado y recuperación como temas simbólicos."
      },
      {
        "type": "h3",
        "source": "6. Тот",
        "translation": "6. Thot"
      },
      {
        "type": "p",
        "source": "Знание, письмо, символические формулы и артефакты.",
        "translation": "Conocimiento, escritura, fórmulas simbólicas y artefactos."
      },
      {
        "type": "h3",
        "source": "7. Амун-Ра и Мин-Ра",
        "translation": "7. Amón-Ra y Min-Ra"
      },
      {
        "type": "p",
        "source": "Масштаб и выход за привычные рамки.",
        "translation": "Ampliación de la perspectiva y superación de los límites habituales."
      }
    ]
  },
  "mysteries/greece-rome/beauty-and-power": {
    "sourceLocale": "ru",
    "sourceUrl": "https://psimaster.net/service?shs_term_node_tid_depth=12399",
    "notice": "Traducción al español del original ruso de PsiMaster. El contenido histórico y simbólico no implica efectos comprobados.",
    "blocks": [
      {
        "type": "h1",
        "source": "Красота и Сила Античности. Греция и Рим",
        "translation": "Belleza y poder de la Antigüedad: Grecia y Roma"
      },
      {
        "type": "p",
        "source": "Шестимодульная программа PsiMaster, использующая образы античной мифологии как материал для архетипической и образной работы.",
        "translation": "Programa de seis módulos de PsiMaster que utiliza las imágenes de la mitología clásica como material para el trabajo arquetípico e imaginativo."
      },
      {
        "type": "h2",
        "source": "1. Базовые архетипы",
        "translation": "1. Arquetipos básicos"
      },
      {
        "type": "li",
        "source": "Кибела",
        "translation": "Cibeles"
      },
      {
        "type": "li",
        "source": "Зевс",
        "translation": "Zeus"
      },
      {
        "type": "li",
        "source": "Персефона / Кора",
        "translation": "Perséfone / Core"
      },
      {
        "type": "li",
        "source": "Эрос",
        "translation": "Eros"
      },
      {
        "type": "h2",
        "source": "2. Архетипы любви",
        "translation": "2. Arquetipos del amor"
      },
      {
        "type": "li",
        "source": "Артемида",
        "translation": "Artemisa"
      },
      {
        "type": "li",
        "source": "Гермес",
        "translation": "Hermes"
      },
      {
        "type": "li",
        "source": "Афина",
        "translation": "Atenea"
      },
      {
        "type": "li",
        "source": "Арес / Марс",
        "translation": "Ares / Marte"
      },
      {
        "type": "h2",
        "source": "3. Архетипы красоты",
        "translation": "3. Arquetipos de la belleza"
      },
      {
        "type": "li",
        "source": "Музы, грации и сатиры",
        "translation": "Musas, gracias y sátiros"
      },
      {
        "type": "li",
        "source": "Дионис",
        "translation": "Dioniso"
      },
      {
        "type": "li",
        "source": "Афродита",
        "translation": "Afrodita"
      },
      {
        "type": "li",
        "source": "Аполлон",
        "translation": "Apolo"
      },
      {
        "type": "h2",
        "source": "4. Страсть жизни",
        "translation": "4. Pasión por la vida"
      },
      {
        "type": "li",
        "source": "Деметра",
        "translation": "Deméter"
      },
      {
        "type": "li",
        "source": "Пан",
        "translation": "Pan"
      },
      {
        "type": "li",
        "source": "Менады",
        "translation": "Ménades"
      },
      {
        "type": "li",
        "source": "Посейдон",
        "translation": "Poseidón"
      },
      {
        "type": "h2",
        "source": "5. Путь Героя",
        "translation": "5. El camino del héroe"
      },
      {
        "type": "li",
        "source": "Геракл",
        "translation": "Heracles"
      },
      {
        "type": "li",
        "source": "Персефона",
        "translation": "Perséfone"
      },
      {
        "type": "li",
        "source": "Орфей",
        "translation": "Orfeo"
      },
      {
        "type": "li",
        "source": "Эрос и Психея",
        "translation": "Eros y Psique"
      },
      {
        "type": "h2",
        "source": "6. Жизнь и перерождение",
        "translation": "6. Vida y renacimiento"
      },
      {
        "type": "li",
        "source": "Аид",
        "translation": "Hades"
      },
      {
        "type": "li",
        "source": "Геката",
        "translation": "Hécate"
      },
      {
        "type": "li",
        "source": "Кронос",
        "translation": "Cronos"
      },
      {
        "type": "li",
        "source": "Гера и Гестия",
        "translation": "Hera y Hestia"
      }
    ]
  },
  "mysteries/slavic/shamanism": {
    "sourceLocale": "ru",
    "sourceUrl": "https://psimaster.net/service?shs_term_node_tid_depth=12389",
    "notice": "Traducción al español del original ruso de PsiMaster. El contenido histórico y simbólico no implica efectos comprobados.",
    "blocks": [
      {
        "type": "h1",
        "source": "Славянский шаманизм",
        "translation": "Chamanismo eslavo"
      },
      {
        "type": "p",
        "source": "Отдельный двенадцатизанятийный курс PsiMaster по славянским мифологическим образам и шаманской символике. Практики представлены как историко-образный материал, а не как проверенные сверхъестественные технологии.",
        "translation": "Curso independiente de doce sesiones de PsiMaster sobre imágenes de la mitología eslava y simbolismo chamánico. Las prácticas se presentan como material histórico e imaginativo, no como técnicas sobrenaturales comprobadas."
      },
      {
        "type": "h2",
        "source": "Модуль 1",
        "translation": "Módulo 1"
      },
      {
        "type": "li",
        "source": "Алатырь-камень",
        "translation": "La piedra Alatyr"
      },
      {
        "type": "li",
        "source": "Нижний мир / Сбор Души",
        "translation": "Mundo inferior / Reunión del alma"
      },
      {
        "type": "li",
        "source": "Верхний мир / Ведагон",
        "translation": "Mundo superior / Vedagón"
      },
      {
        "type": "li",
        "source": "Мёртвая вода",
        "translation": "Agua de muerte"
      },
      {
        "type": "h2",
        "source": "Модуль 2",
        "translation": "Módulo 2"
      },
      {
        "type": "li",
        "source": "Живая вода",
        "translation": "Agua de vida"
      },
      {
        "type": "li",
        "source": "Тотем / животное силы",
        "translation": "Tótem / animal de poder"
      },
      {
        "type": "li",
        "source": "Сила трав",
        "translation": "El poder de las hierbas"
      },
      {
        "type": "li",
        "source": "Горний Мир / Предки",
        "translation": "Mundo de lo alto / Antepasados"
      },
      {
        "type": "h2",
        "source": "Модуль 3",
        "translation": "Módulo 3"
      },
      {
        "type": "li",
        "source": "Велес",
        "translation": "Veles"
      },
      {
        "type": "li",
        "source": "Ярило",
        "translation": "Yarilo"
      },
      {
        "type": "li",
        "source": "Лада",
        "translation": "Lada"
      },
      {
        "type": "li",
        "source": "Макошь",
        "translation": "Makosh"
      }
    ]
  },
  "mysteries/maya-aztec/feathered-serpent": {
    "sourceLocale": "ru",
    "sourceUrl": "https://psimaster.net/service?shs_term_node_tid_depth=12392",
    "notice": "Traducción al español del original ruso de PsiMaster. El contenido histórico y simbólico no implica efectos comprobados.",
    "blocks": [
      {
        "type": "h1",
        "source": "Мистерии Майя и Ацтеков. Шепот Пернатого Змея",
        "translation": "Misterios mayas y aztecas. El susurro de la Serpiente Emplumada"
      },
      {
        "type": "p",
        "source": "Исторический курс PsiMaster по пантеону Майя/Ацтеков и работе с целью.",
        "translation": "Curso histórico de PsiMaster sobre los panteones maya y azteca y el trabajo con los objetivos."
      },
      {
        "type": "h2",
        "source": "Ключевые фигуры",
        "translation": "Figuras principales"
      },
      {
        "type": "li",
        "source": "Иик / Эхекатль",
        "translation": "Iik / Ehécatl"
      },
      {
        "type": "li",
        "source": "Чаак / Тлалок",
        "translation": "Chaac / Tláloc"
      },
      {
        "type": "li",
        "source": "Кинич Ахау / Ягуар",
        "translation": "Kinich Ahau / Jaguar"
      },
      {
        "type": "li",
        "source": "Иш-Чель",
        "translation": "Ixchel"
      },
      {
        "type": "li",
        "source": "Ишиим / Юм Кааш",
        "translation": "Ixiim / Yum Kaax"
      },
      {
        "type": "li",
        "source": "Ицамна",
        "translation": "Itzamná"
      },
      {
        "type": "li",
        "source": "Кетцалькоатль",
        "translation": "Quetzalcóatl"
      },
      {
        "type": "li",
        "source": "Шолотль",
        "translation": "Xólotl"
      },
      {
        "type": "h2",
        "source": "Дополнительные темы",
        "translation": "Temas adicionales"
      },
      {
        "type": "li",
        "source": "К'ух",
        "translation": "K’uh"
      },
      {
        "type": "li",
        "source": "Змей Видения",
        "translation": "Serpiente de la Visión"
      },
      {
        "type": "li",
        "source": "Календарные циклы Майя",
        "translation": "Ciclos del calendario maya"
      },
      {
        "type": "h2",
        "source": "Видео-лекции",
        "translation": "Clases en vídeo"
      },
      {
        "type": "p",
        "source": "Сохранились лекции о Кетцалькоатле, принципах работы, Шолотле, Солнце и Юм Кааш; медиа привязываются после проверки ID.",
        "translation": "Se conservan clases sobre Quetzalcóatl, los principios de trabajo, Xólotl, el Sol y Yum Kaax; los materiales multimedia se vinculan tras verificar sus identificadores."
      }
    ]
  },
  "mysteries/slavic/fairy-tales-mysteries": {
    "sourceLocale": "ru",
    "sourceUrl": "https://psimaster.net/service?shs_term_node_tid_depth=12400",
    "notice": "Traducción al español del original ruso de PsiMaster. El contenido histórico y simbólico no implica efectos comprobados.",
    "blocks": [
      {
        "type": "h1",
        "source": "Славянские сказки и мистерии",
        "translation": "Cuentos y misterios eslavos"
      },
      {
        "type": "p",
        "source": "Архетипическая программа вокруг сюжетов славянских сказок и мифов.",
        "translation": "Programa arquetípico en torno a las historias de los cuentos y mitos eslavos."
      },
      {
        "type": "h2",
        "source": "Часть 1. Основание мира",
        "translation": "Parte 1. Los fundamentos del mundo"
      },
      {
        "type": "li",
        "source": "Алатырь-камень",
        "translation": "La piedra Alatyr"
      },
      {
        "type": "li",
        "source": "Дух-помощник / тотем",
        "translation": "Espíritu auxiliar / tótem"
      },
      {
        "type": "li",
        "source": "Путь в нижний мир",
        "translation": "El camino al mundo inferior"
      },
      {
        "type": "li",
        "source": "Мёртвая вода",
        "translation": "Agua de muerte"
      },
      {
        "type": "li",
        "source": "Живая вода",
        "translation": "Agua de vida"
      },
      {
        "type": "li",
        "source": "Ведагон",
        "translation": "Vedagón"
      },
      {
        "type": "li",
        "source": "Горний мир — предки и Род",
        "translation": "El mundo superior: antepasados y linaje"
      },
      {
        "type": "h2",
        "source": "Часть 2. Высшие Предки",
        "translation": "Parte 2. Los antepasados superiores"
      },
      {
        "type": "p",
        "source": "Велес, Ярило, Лада, Макошь и другие фигуры традиции.",
        "translation": "Veles, Yarilo, Lada, Makosh y otras figuras de la tradición."
      },
      {
        "type": "h2",
        "source": "Часть 3. Мистерии сказок и мифов",
        "translation": "Parte 3. Misterios de cuentos y mitos"
      },
      {
        "type": "p",
        "source": "Углубление через символические сюжеты и архетипические расстановки.",
        "translation": "Profundización mediante relatos simbólicos y constelaciones arquetípicas."
      }
    ]
  },
  "mysteries/zoroastrism/eastern-magic": {
    "sourceLocale": "ru",
    "sourceUrl": "https://psimaster.net/service?shs_term_node_tid_depth=12410",
    "notice": "Traducción al español del original ruso de PsiMaster. El contenido histórico y simbólico no implica efectos comprobados.",
    "blocks": [
      {
        "type": "h1",
        "source": "Зороастризм и Магия Востока",
        "translation": "Zoroastrismo y magia de Oriente"
      },
      {
        "type": "p",
        "source": "Исторический марафон PsiMaster по образам света, порядка, истины и ясности. Медицинские формулировки старого периода не переносятся.",
        "translation": "Maratón histórico de PsiMaster sobre las imágenes de luz, orden, verdad y claridad. No se reproducen las formulaciones médicas de aquella época."
      },
      {
        "type": "h2",
        "source": "Фигуры курса",
        "translation": "Figuras del curso"
      },
      {
        "type": "li",
        "source": "Аша",
        "translation": "Asha"
      },
      {
        "type": "li",
        "source": "Чиста",
        "translation": "Chista"
      },
      {
        "type": "li",
        "source": "Митра",
        "translation": "Mitra"
      },
      {
        "type": "li",
        "source": "Рашну",
        "translation": "Rashnu"
      },
      {
        "type": "li",
        "source": "Сраоша",
        "translation": "Sraosha"
      }
    ]
  },
  "history": {
    "sourceUrl": "https://psitrends.com/studies/about-us",
    "notice": "Traducción al español del contenido editorial histórico basado en el archivo original de PsiTrends.",
    "blocks": [
      {
        "type": "h2",
        "source": "Academy of Temple Arts — historical structure",
        "translation": "Academia de Artes del Templo — estructura histórica"
      },
      {
        "type": "p",
        "source": "The PsiTrends archive describes a long-form school that combined Reiki systems, temple and mythological studies, symbolic arts and applied archetypal practice. This page preserves that historical structure rather than presenting every legacy claim or credential as current.",
        "translation": "El archivo de PsiTrends describe una escuela de formación prolongada que combinaba sistemas de Reiki, estudios de templos y mitología, artes simbólicas y práctica arquetípica aplicada. Esta página conserva esa estructura histórica en lugar de presentar todas las afirmaciones o credenciales antiguas como vigentes."
      },
      {
        "type": "h2",
        "source": "How learning was organised",
        "translation": "Cómo se organizaba el aprendizaje"
      },
      {
        "type": "p",
        "source": "The school used an initiation-based progression combined with individual study, practice with partners, seminars and assessment. Reiki Yggdrasil functioned as one of the organising frameworks for the wider curriculum.",
        "translation": "La escuela utilizaba una progresión basada en iniciaciones, combinada con estudio individual, práctica en pareja, seminarios y evaluación. Reiki Yggdrasil funcionaba como uno de los marcos organizadores del programa general."
      },
      {
        "type": "h2",
        "source": "Historical faculties",
        "translation": "Facultades históricas"
      },
      {
        "type": "p",
        "source": "The archive groups study into Ancient Egypt, Greek and Roman Mysteries, spiritual studies, Tantra and Vedic heritage, Slavic imagery traditions, Scandinavian runes, Taoism and Sufism, and Pan-American/Maya/Toltec material.",
        "translation": "El archivo agrupa los estudios en el antiguo Egipto, los misterios griegos y romanos, los estudios espirituales, el Tantra y la herencia védica, las tradiciones eslavas de la imaginería, las runas escandinavas, el taoísmo y el sufismo, y los materiales panamericanos, mayas y toltecas."
      },
      {
        "type": "h2",
        "source": "Specializations",
        "translation": "Especializaciones"
      },
      {
        "type": "p",
        "source": "Historical specializations included relationships and Tantra, archetypal practice and personal development, astrology and symbolic perception, handmade artifacts, and research-oriented study.",
        "translation": "Las especializaciones históricas incluían las relaciones y el Tantra, la práctica arquetípica y el desarrollo personal, la astrología y la percepción simbólica, los artefactos artesanales y el estudio orientado a la investigación."
      }
    ]
  },
  "mysteries/archetypes-of-love": {
    "sourceUrl": "https://psitrends.com/mysteries/mysteries-of-love",
    "notice": "Traducción al español del contenido editorial histórico basado en el archivo original de PsiTrends.",
    "blocks": [
      {
        "type": "h2",
        "source": "Mysteries of Love — course map",
        "translation": "Misterios del Amor — mapa del curso"
      },
      {
        "type": "p",
        "source": "This course is a series of personal constellation-mysteries, each devoted to a particular theme for inner transformation. The PsiTrends archive describes an archetypal journey through relationships, desire, intimacy, identity and the symbolic “light and shadow” parts of the psyche.",
        "translation": "Este curso consiste en una serie de constelaciones-misterios personales, cada una dedicada a un tema concreto de transformación interior. El archivo de PsiTrends describe un recorrido arquetípico por las relaciones, el deseo, la intimidad, la identidad y los aspectos simbólicos de «luz y sombra» de la psique."
      },
      {
        "type": "h3",
        "source": "1. Eros and libido",
        "translation": "1. Eros y libido"
      },
      {
        "type": "p",
        "source": "Exploring desire, vitality, hidden wishes and tensions around the life impulse.",
        "translation": "Exploración del deseo, la vitalidad, los deseos ocultos y las tensiones en torno al impulso vital."
      },
      {
        "type": "h3",
        "source": "2. Love and sexuality",
        "translation": "2. Amor y sexualidad"
      },
      {
        "type": "p",
        "source": "Questions of pleasure, passion, fears, restrictions and permission to experience closeness.",
        "translation": "Cuestiones relacionadas con el placer, la pasión, los miedos, las restricciones y el permiso para experimentar la cercanía."
      },
      {
        "type": "h3",
        "source": "3. Yin and Yang",
        "translation": "3. Yin y Yang"
      },
      {
        "type": "p",
        "source": "Receiving and acting, openness to support, creativity and the balance of receptive and active qualities.",
        "translation": "Recibir y actuar, apertura al apoyo, creatividad y equilibrio entre las cualidades receptivas y activas."
      },
      {
        "type": "h3",
        "source": "4. Feminine and masculine",
        "translation": "4. Lo femenino y lo masculino"
      },
      {
        "type": "p",
        "source": "Relationships with maternal and paternal images, women and men, attraction and inner masculine/feminine qualities.",
        "translation": "Relaciones con las imágenes materna y paterna, con mujeres y hombres, la atracción y las cualidades femeninas y masculinas interiores."
      },
      {
        "type": "h3",
        "source": "5. Love and rejection",
        "translation": "5. Amor y rechazo"
      },
      {
        "type": "p",
        "source": "Patterns of rejecting others, feeling rejected, and excluding parts of oneself.",
        "translation": "Patrones de rechazo hacia los demás, sensación de rechazo y exclusión de partes de uno mismo."
      },
      {
        "type": "h3",
        "source": "6. Closeness and freedom",
        "translation": "6. Cercanía y libertad"
      },
      {
        "type": "p",
        "source": "The tension between intimacy and autonomy and the personal meaning of both.",
        "translation": "La tensión entre la intimidad y la autonomía, y el significado personal de ambas."
      },
      {
        "type": "h3",
        "source": "7. Light and Shadow — Lilith, Eve and Adam",
        "translation": "7. Luz y sombra — Lilith, Eva y Adán"
      },
      {
        "type": "p",
        "source": "Using mythic figures to explore disowned wishes, fears, power and identity.",
        "translation": "Utilización de figuras míticas para explorar los deseos rechazados, los miedos, el poder y la identidad."
      },
      {
        "type": "h3",
        "source": "8. Life and death",
        "translation": "8. Vida y muerte"
      },
      {
        "type": "p",
        "source": "Change, endings, beginnings and what may need to be released when a new phase starts.",
        "translation": "El cambio, los finales, los comienzos y aquello que quizá sea necesario dejar atrás cuando se inicia una nueva etapa."
      },
      {
        "type": "p",
        "source": "The page preserves the historical course structure without reproducing legacy therapeutic guarantees or promotional offers.",
        "translation": "La página conserva la estructura histórica del curso sin reproducir antiguas garantías terapéuticas ni ofertas promocionales."
      }
    ]
  },
  "runes/runes-business": {
    "sourceUrl": "https://psitrends.com/studies/adv/runes-business",
    "notice": "Traducción al español del contenido editorial histórico basado en el archivo original de PsiTrends.",
    "blocks": [
      {
        "type": "h2",
        "source": "Runes & Business — program structure",
        "translation": "Runas y negocios — estructura del programa"
      },
      {
        "type": "p",
        "source": "The archived program uses Scandinavian runes and mythic figures as symbolic models for situation analysis, intuition, planning and decision-making in personal and business contexts.",
        "translation": "El programa archivado utiliza las runas escandinavas y las figuras míticas como modelos simbólicos para el análisis de situaciones, la intuición, la planificación y la toma de decisiones en contextos personales y empresariales."
      },
      {
        "type": "h3",
        "source": "Level 1 — Runic diagnostics",
        "translation": "Nivel 1 — Diagnóstico rúnico"
      },
      {
        "type": "p",
        "source": "Choosing a direction and learning the basic symbolic language through figures such as Valkyries and Norns.",
        "translation": "Elección de una dirección y aprendizaje del lenguaje simbólico básico mediante figuras como las valquirias y las nornas."
      },
      {
        "type": "h3",
        "source": "Level 2 — In-depth diagnostics",
        "translation": "Nivel 2 — Diagnóstico en profundidad"
      },
      {
        "type": "p",
        "source": "Comparing options through a model of 24 runic streams and practicing multi-angle situation analysis.",
        "translation": "Comparación de opciones mediante un modelo de 24 corrientes rúnicas y práctica del análisis de situaciones desde distintos ángulos."
      },
      {
        "type": "h3",
        "source": "Level 3 — Gods and larger archetypes",
        "translation": "Nivel 3 — Dioses y arquetipos más amplios"
      },
      {
        "type": "p",
        "source": "Working with Scandinavian mythic figures as a framework for advice, perspective and ritual symbolism.",
        "translation": "Trabajo con figuras míticas escandinavas como marco para el consejo, la perspectiva y el simbolismo ritual."
      },
      {
        "type": "h3",
        "source": "Level 4 — practical rune work",
        "translation": "Nivel 4 — Trabajo práctico con las runas"
      },
      {
        "type": "p",
        "source": "Applying the symbolic system to concrete questions in projects, relationships and personal goals.",
        "translation": "Aplicación del sistema simbólico a preguntas concretas sobre proyectos, relaciones y objetivos personales."
      },
      {
        "type": "h3",
        "source": "Level 5 — artifacts and Yggdrasil worlds",
        "translation": "Nivel 5 — Artefactos y mundos de Yggdrasil"
      },
      {
        "type": "p",
        "source": "Study of the main Scandinavian deities, the Yggdrasil cosmology and symbolic artifact-making.",
        "translation": "Estudio de las principales deidades escandinavas, la cosmología de Yggdrasil y la elaboración de artefactos simbólicos."
      }
    ]
  },
  "symbolic/artifacts-talismans": {
    "sourceUrl": "https://psitrends.com/studies/adv/artifacts",
    "notice": "Traducción al español del contenido editorial histórico basado en el archivo original de PsiTrends.",
    "blocks": [
      {
        "type": "h2",
        "source": "Artifacts & Talismans — curriculum",
        "translation": "Artefactos y talismanes — programa de estudios"
      },
      {
        "type": "p",
        "source": "The PsiTrends archive frames this as a specialization in symbolic object-making and ritual space design. Holistic House preserves it as historical/esoteric study material rather than as a claim that objects have guaranteed external effects.",
        "translation": "El archivo de PsiTrends lo presenta como una especialización en la elaboración de objetos simbólicos y el diseño de espacios rituales. Holistic House lo conserva como material de estudio histórico y esotérico, no como una afirmación de que los objetos tengan efectos externos garantizados."
      },
      {
        "type": "h3",
        "source": "Creating Places of Power",
        "translation": "Creación de lugares de poder"
      },
      {
        "type": "p",
        "source": "Designing intentional spaces and using place, objects and ritual structure as supports for attention and practice.",
        "translation": "Diseño de espacios intencionales y uso del lugar, los objetos y la estructura ritual como apoyos para la atención y la práctica."
      },
      {
        "type": "h3",
        "source": "Western Mandalas",
        "translation": "Mandalas occidentales"
      },
      {
        "type": "p",
        "source": "Constructing geometric and symbolic diagrams to focus a chosen theme or intention.",
        "translation": "Construcción de diagramas geométricos y simbólicos para centrar la atención en un tema o intención elegidos."
      },
      {
        "type": "h3",
        "source": "Artifacts and Amulets",
        "translation": "Artefactos y amuletos"
      },
      {
        "type": "p",
        "source": "Creating physical symbolic objects for themes such as protection, love, relationships or prosperity within the course’s ritual framework.",
        "translation": "Creación de objetos simbólicos físicos para temas como la protección, el amor, las relaciones o la prosperidad dentro del marco ritual del curso."
      },
      {
        "type": "h3",
        "source": "Taoist Talismans",
        "translation": "Talismanes taoístas"
      },
      {
        "type": "p",
        "source": "Study of scroll talismans, elemental symbolism and ritual algorithms attributed to Taoist traditions.",
        "translation": "Estudio de los talismanes en pergaminos, el simbolismo elemental y los procedimientos rituales atribuidos a las tradiciones taoístas."
      },
      {
        "type": "h3",
        "source": "Ifrits and symbolic helpers",
        "translation": "Ifrits y ayudantes simbólicos"
      },
      {
        "type": "p",
        "source": "An advanced historical module describing the construction of imagined or ritual “helpers” linked to an artifact.",
        "translation": "Módulo histórico avanzado que describe la creación de «ayudantes» imaginados o rituales vinculados a un artefacto."
      },
      {
        "type": "h3",
        "source": "Kabbalistic talisman work",
        "translation": "Trabajo cabalístico con talismanes"
      },
      {
        "type": "p",
        "source": "Use of Kabbalistic symbols and ritual structure in the design of talismans.",
        "translation": "Uso de símbolos cabalísticos y de la estructura ritual en el diseño de talismanes."
      },
      {
        "type": "h3",
        "source": "Shrines, living icons and astral helpers",
        "translation": "Santuarios, iconos vivos y ayudantes astrales"
      },
      {
        "type": "p",
        "source": "Creating shrine-like compositions and symbolic figures used as anchors for contemplative or ritual practice.",
        "translation": "Creación de composiciones similares a santuarios y figuras simbólicas utilizadas como anclajes para la práctica contemplativa o ritual."
      },
      {
        "type": "h2",
        "source": "Talisman, amulet and artifact — distinction in the backup archive",
        "translation": "Talismán, amuleto y artefacto — distinción en el archivo de respaldo"
      },
      {
        "type": "p",
        "source": "A separate preserved PsiTrends/Quix page distinguishes three historical categories. A talisman is described as a symbolic written formula or mandala representing an intention; an amulet as a personal carried object associated with a chosen intention; and an artifact as a larger symbolic 'object of power' used within the course's ritual framework.",
        "translation": "Una página independiente conservada de PsiTrends/Quix distingue tres categorías históricas. El talismán se describe como una fórmula escrita simbólica o un mandala que representa una intención; el amuleto, como un objeto personal que se lleva consigo y se asocia con una intención elegida; y el artefacto, como un «objeto de poder» simbólico de mayor tamaño utilizado dentro del marco ritual del curso."
      },
      {
        "type": "p",
        "source": "The source also grouped some archetypal mandalas under the artifact category. Holistic House preserves this terminology as historical/esoteric classification rather than a verified claim that an object can produce effects at a distance.",
        "translation": "La fuente también incluía algunos mandalas arquetípicos en la categoría de artefactos. Holistic House conserva esta terminología como clasificación histórica y esotérica, no como una afirmación verificada de que un objeto pueda producir efectos a distancia."
      },
      {
        "type": "p",
        "source": "Promotional promises, business case-study outcomes and claims of immediate magical efficacy from the legacy page are deliberately excluded.",
        "translation": "Se excluyen deliberadamente las promesas promocionales, los resultados de casos empresariales y las afirmaciones de eficacia mágica inmediata de la página antigua."
      }
    ]
  },
  "symbolic/tarot/major-arcana-mysteries": {
    "sourceLocale": "ru",
    "sourceUrl": "https://psimaster.net/service?shs_term_node_tid_depth=12343",
    "notice": "Traducción al español del original ruso de PsiMaster. El contenido histórico y simbólico no implica efectos comprobados.",
    "blocks": [
      {
        "type": "h1",
        "source": "Западная магия и Мистерии Арканов Таро",
        "translation": "Magia occidental y misterios de los Arcanos del Tarot"
      },
      {
        "type": "p",
        "source": "Отдельный курс PsiMaster по Старшим Арканам и Древу Сефирот; не дублирует курс Младших Арканов/Стихий.",
        "translation": "Curso diferenciado de PsiMaster sobre los Arcanos Mayores y el Árbol de las Sefirot; no duplica el curso de los Arcanos Menores y los elementos."
      },
      {
        "type": "h2",
        "source": "Старшие Арканы как символические модели",
        "translation": "Los Arcanos Mayores como modelos simbólicos"
      },
      {
        "type": "p",
        "source": "Арканы используются как архетипические перспективы для самонаблюдения, выбора, отношений и целей.",
        "translation": "Los arcanos se utilizan como perspectivas arquetípicas para la autoobservación, las decisiones, las relaciones y los objetivos."
      },
      {
        "type": "h3",
        "source": "Пример: VI Аркан",
        "translation": "Ejemplo: Arcano VI"
      },
      {
        "type": "p",
        "source": "В исходном курсе связан с Хокмой и Хесед, будущим, гармонией и направлением движения.",
        "translation": "En el curso original se relaciona con Jojmá y Jésed, el futuro, la armonía y la dirección del movimiento."
      }
    ]
  },
  "symbolic/scandinavian-mysteries": {
    "sourceLocale": "ru",
    "sourceUrl": "https://psimaster.net/service?shs_term_node_tid_depth=12329",
    "notice": "Traducción al español del original ruso de PsiMaster. El contenido histórico y simbólico no implica efectos comprobados.",
    "blocks": [
      {
        "type": "h1",
        "source": "Северные Скандинавские мистерии рун",
        "translation": "Misterios nórdicos escandinavos de las runas"
      },
      {
        "type": "p",
        "source": "Отдельная программа PsiMaster по рунической символике и архетипам Севера.",
        "translation": "Programa diferenciado de PsiMaster sobre el simbolismo rúnico y los arquetipos del Norte."
      },
      {
        "type": "h2",
        "source": "10 рун курса",
        "translation": "Las 10 runas del curso"
      },
      {
        "type": "li",
        "source": "Кена",
        "translation": "Kenaz"
      },
      {
        "type": "li",
        "source": "Иса",
        "translation": "Isa"
      },
      {
        "type": "li",
        "source": "Феху",
        "translation": "Fehu"
      },
      {
        "type": "li",
        "source": "Уруз",
        "translation": "Uruz"
      },
      {
        "type": "li",
        "source": "Перт",
        "translation": "Perthro"
      },
      {
        "type": "li",
        "source": "Тейваз",
        "translation": "Tiwaz"
      },
      {
        "type": "li",
        "source": "Соул",
        "translation": "Sowilo"
      },
      {
        "type": "li",
        "source": "Гебо",
        "translation": "Gebo"
      },
      {
        "type": "li",
        "source": "Йера",
        "translation": "Jera"
      },
      {
        "type": "li",
        "source": "Ингуз",
        "translation": "Inguz"
      },
      {
        "type": "h2",
        "source": "Архетипическая линия",
        "translation": "La línea arquetípica"
      },
      {
        "type": "p",
        "source": "Бальдр → Фрейр → Тор → Один как историческая символическая модель взросления и мужской идентичности.",
        "translation": "Balder → Freyr → Thor → Odín como modelo simbólico histórico de maduración e identidad masculina."
      }
    ]
  },
  "runes/northern-runes": {
    "sourceLocale": "ru",
    "sourceUrl": "https://psitrends.com/ru/cat-train-ru/skoly/severnaya-magiya-run",
    "notice": "Traducción al español del original ruso de PsiTrends. El contenido histórico y simbólico no implica efectos comprobados.",
    "blocks": [
      {
        "type": "h1",
        "source": "Северная магия рун",
        "translation": "Magia nórdica de las runas"
      },
      {
        "type": "p",
        "source": "Описание",
        "translation": "Descripción"
      },
      {
        "type": "p",
        "source": "● Этим энергиям созвучна фраза: трудное - это то, что можно решить сразу. А невозможное - это то, на что потребуется чуть больше времени. ● В скандинавских энергиях ты ясно видишь цель и стрелой летишь к ней на встречу. В этом Потоке нет препятствий, ибо ничто не сдержит человека, наполненными энергиями Скандинавских Богов. ● Экзорцизм в Скандинавской Традиции сразу работает и с будущим, и с прошлым. Убирает не только препятствия в будущем, но и вычищает ранние страхи, установки, которые мешают сделать верный шаг. ● Меняя прошлое, мы меняем будущее. Здесь четкая, практичная энергия для Больших целей и бизнес-задач.",
        "translation": "● A estas energías les corresponde la frase: lo difícil es aquello que puede resolverse de inmediato. Y lo imposible es aquello que requerirá un poco más de tiempo. ● En las energías escandinavas ves con claridad el objetivo y vuelas hacia él como una flecha. En esta Corriente, según el texto histórico, no hay obstáculos, pues nada detiene a una persona llena de las energías de los dioses escandinavos. ● El exorcismo en la tradición escandinava trabaja simultáneamente con el futuro y el pasado, según este marco histórico. Elimina tanto los obstáculos del futuro como los antiguos miedos y creencias que impiden dar el paso correcto. ● Al cambiar el pasado, cambiamos el futuro. Aquí se describe una energía clara y práctica para grandes objetivos y tareas empresariales."
      },
      {
        "type": "p",
        "source": "А невозможное - это то, на что потребуется чуть больше времени.",
        "translation": "Y lo imposible es aquello que requerirá un poco más de tiempo."
      },
      {
        "type": "p",
        "source": "● В скандинавских энергиях ты ясно видишь цель и стрелой летишь к ней на встречу.",
        "translation": "● En las energías escandinavas ves con claridad el objetivo y vuelas hacia él como una flecha."
      },
      {
        "type": "p",
        "source": "В этом Потоке нет препятствий, ибо ничто не сдержит человека, наполненными энергиями Скандинавских Богов.",
        "translation": "En esta Corriente, según el texto histórico, no hay obstáculos, pues nada detiene a una persona llena de las energías de los dioses escandinavos."
      },
      {
        "type": "p",
        "source": "● Экзорцизм в Скандинавской Традиции сразу работает и с будущим, и с прошлым.",
        "translation": "● El exorcismo en la tradición escandinava trabaja simultáneamente con el futuro y el pasado, según este marco histórico."
      },
      {
        "type": "p",
        "source": "Убирает не только препятствия в будущем, но и вычищает ранние страхи, установки, которые мешают сделать верный шаг.",
        "translation": "Elimina tanto los obstáculos del futuro como los antiguos miedos y creencias que impiden dar el paso correcto."
      },
      {
        "type": "p",
        "source": "● Меняя прошлое, мы меняем будущее.",
        "translation": "● Al cambiar el pasado, cambiamos el futuro."
      },
      {
        "type": "p",
        "source": "Здесь четкая, практичная энергия для Больших целей и бизнес-задач.",
        "translation": "Aquí se describe una energía clara y práctica para grandes objetivos y tareas empresariales."
      },
      {
        "type": "h2",
        "source": "Включение в Северную Магию Рун",
        "translation": "Incorporación a la magia nórdica de las runas"
      },
      {
        "type": "p",
        "source": "Инициации и посвящения: 1. Шепот рун. Северное гадание. - Включение в поток рунного гадания. - Мелодия Рун. - Прорицание Вельвы. Подсказки Богов. 2. Посвящение в Канал Скандинавских Валькирий. - Работа в Канале Валькирий помогает сделать правильный выбор в сложной ситуации и развернуть события в максимально выгодном ключе. - Работа с энергиями Валькирий - это ключ к энергиям и Силам в Скандинавской Традиции. 3. Курс подготовки Прорицателей в традиции рунной магии. 4. Курс подготовки Эрилей (рунические технологии воздействия на ситуацию).",
        "translation": "Iniciaciones y consagraciones: 1. El susurro de las runas. Adivinación nórdica. - Incorporación a la corriente de la adivinación rúnica. - Melodía de las runas. - Profecía de la volva. Indicaciones de los dioses. 2. Consagración al canal de las valquirias escandinavas. - El trabajo con el canal de las valquirias, según el texto histórico, ayuda a tomar la decisión correcta en una situación difícil y orientar los acontecimientos de la manera más favorable. - El trabajo con las energías de las valquirias es la clave de las energías y fuerzas de la tradición escandinava. 3. Curso de preparación de adivinos en la tradición de la magia rúnica. 4. Curso de preparación de eriles (técnicas rúnicas para influir en una situación)."
      },
      {
        "type": "p",
        "source": "1. Шепот рун. Северное гадание.",
        "translation": "1. El susurro de las runas. Adivinación nórdica."
      },
      {
        "type": "p",
        "source": "- Включение в поток рунного гадания.",
        "translation": "- Incorporación a la corriente de la adivinación rúnica."
      },
      {
        "type": "p",
        "source": "- Мелодия Рун.",
        "translation": "- Melodía de las runas."
      },
      {
        "type": "p",
        "source": "- Прорицание Вельвы. Подсказки Богов.",
        "translation": "- Profecía de la volva. Indicaciones de los dioses."
      },
      {
        "type": "p",
        "source": "2. Посвящение в Канал Скандинавских Валькирий.",
        "translation": "2. Consagración al canal de las valquirias escandinavas."
      },
      {
        "type": "p",
        "source": "- Работа в Канале Валькирий помогает сделать правильный выбор в сложной ситуации и развернуть события в максимально выгодном ключе.",
        "translation": "- El trabajo con el canal de las valquirias, según el texto histórico, ayuda a tomar la decisión correcta en una situación difícil y orientar los acontecimientos de la manera más favorable."
      },
      {
        "type": "p",
        "source": "- Работа с энергиями Валькирий - это ключ к энергиям и Силам в Скандинавской Традиции.",
        "translation": "- El trabajo con las energías de las valquirias es la clave de las energías y fuerzas de la tradición escandinava."
      },
      {
        "type": "p",
        "source": "3. Курс подготовки Прорицателей в традиции рунной магии.",
        "translation": "3. Curso de preparación de adivinos en la tradición de la magia rúnica."
      },
      {
        "type": "p",
        "source": "4. Курс подготовки Эрилей (рунические технологии воздействия на ситуацию).",
        "translation": "4. Curso de preparación de eriles (técnicas rúnicas para influir en una situación)."
      }
    ]
  },
  "elements/elemental-magic": {
    "sourceUrl": "https://psitrends.com/studies/adv/elemental-en",
    "notice": "Traducción al español del contenido editorial basado en el archivo original de PsiTrends.",
    "blocks": [
      {
        "type": "h2",
        "source": "Elemental Magic — course structure",
        "translation": "Magia elemental — estructura del curso"
      },
      {
        "type": "p",
        "source": "The PsiTrends archive presents Elemental Magic as a symbolic study of the Minor Arcana of Tarot within the Sephirotic tradition, using the four elements as a framework for attention, reflection and goal modelling.",
        "translation": "El archivo de PsiTrends presenta la magia elemental como un estudio simbólico de los Arcanos Menores del Tarot dentro de la tradición sefirótica, utilizando los cuatro elementos como marco para la atención, la reflexión y la formulación de objetivos."
      },
      {
        "type": "h2",
        "source": "Four-element framework",
        "translation": "El marco de los cuatro elementos"
      },
      {
        "type": "p",
        "source": "Air is associated with options, ideas and movement; Fire with vitality and action; Earth with material structure and resources; Water with memory, perception and emotional meaning.",
        "translation": "El Aire se asocia con las opciones, las ideas y el movimiento; el Fuego, con la vitalidad y la acción; la Tierra, con la estructura material y los recursos; y el Agua, con la memoria, la percepción y el significado emocional."
      },
      {
        "type": "h2",
        "source": "Progression through the Minor Arcana",
        "translation": "Progresión por los Arcanos Menores"
      },
      {
        "type": "p",
        "source": "The archived curriculum moves through numbered Minor Arcana and later Pages and Aces. Each card is introduced through its central idea, key symbols or glyphs, and a short focusing text.",
        "translation": "El programa archivado recorre los Arcanos Menores numerados y, más adelante, las Sotas y los Ases. Cada carta se introduce mediante su idea central, sus símbolos o glifos principales y un breve texto de concentración."
      },
      {
        "type": "h3",
        "source": "Introductory study",
        "translation": "Estudio introductorio"
      },
      {
        "type": "p",
        "source": "Learning the symbolic language of the elements and noticing how different states affect perception, choices and a chosen goal.",
        "translation": "Aprender el lenguaje simbólico de los elementos y observar cómo influyen distintos estados en la percepción, las decisiones y un objetivo elegido."
      },
      {
        "type": "h3",
        "source": "Applied practice",
        "translation": "Práctica aplicada"
      },
      {
        "type": "p",
        "source": "Exercises with mandalas and symbolic models are used to compare perspectives and organise a project or personal intention.",
        "translation": "Los ejercicios con mandalas y modelos simbólicos se utilizan para comparar perspectivas y organizar un proyecto o una intención personal."
      },
      {
        "type": "h3",
        "source": "Advanced historical modules",
        "translation": "Módulos históricos avanzados"
      },
      {
        "type": "p",
        "source": "The legacy course also references elemental spirits, ritual initiations and deeper Sephirotic material. Holistic House presents these as historical/esoteric study topics rather than claims of objective supernatural effects.",
        "translation": "El curso histórico también menciona espíritus elementales, iniciaciones rituales y materiales sefiróticos más profundos. Holistic House los presenta como temas de estudio histórico y esotérico, no como afirmaciones de efectos sobrenaturales objetivos."
      }
    ]
  },
  "elements/water": {
    "sourceUrl": "https://psitrends.com/studies/adv/elemental-water",
    "notice": "Traducción al español del contenido editorial basado en el archivo original de PsiTrends.",
    "blocks": [
      {
        "type": "h2",
        "source": "Water Magic — symbolic study of the Minor Arcana",
        "translation": "Magia del Agua — estudio simbólico de los Arcanos Menores"
      },
      {
        "type": "p",
        "source": "Although this legacy source sits under an English URL, its surviving body is in Russian. It presents Water Magic as a branch of the Academy’s Elemental Magic curriculum using the Minor Arcana of Tarot as symbolic states for reflection, perception and goal work.",
        "translation": "Aunque esta fuente histórica está alojada en una URL en inglés, el texto conservado está en ruso. Presenta la Magia del Agua como una rama del programa de magia elemental de la Academia que utiliza los Arcanos Menores del Tarot como estados simbólicos para la reflexión, la percepción y el trabajo con objetivos."
      },
      {
        "type": "h2",
        "source": "How the material is organised",
        "translation": "Cómo se organiza el material"
      },
      {
        "type": "p",
        "source": "For each card the source explains an idea, a set of key glyphs and a short verse used as a focusing aid. The sequence runs from the lower numbered cards toward Pages and Aces, with each degree building on previous practice.",
        "translation": "Para cada carta, la fuente explica una idea, un conjunto de glifos principales y un breve verso utilizado como ayuda para la concentración. La secuencia avanza desde las cartas numeradas inferiores hacia las Sotas y los Ases, y cada grado se apoya en la práctica anterior."
      },
      {
        "type": "h2",
        "source": "Water themes",
        "translation": "Temas del Agua"
      },
      {
        "type": "p",
        "source": "The archive associates the Water element with memory, personal story, branding and how a person or project is perceived.",
        "translation": "El archivo asocia el elemento Agua con la memoria, la historia personal, la identidad de marca y la manera en que se percibe a una persona o un proyecto."
      },
      {
        "type": "h3",
        "source": "2 of Water — looking back",
        "translation": "2 de Agua — mirar hacia atrás"
      },
      {
        "type": "p",
        "source": "A symbolic exercise for revisiting earlier turning points, separating from an old narrative and identifying alternative possibilities.",
        "translation": "Un ejercicio simbólico para revisar momentos decisivos anteriores, tomar distancia de un relato antiguo e identificar posibilidades alternativas."
      },
      {
        "type": "h3",
        "source": "3 of Water — growth and scaling",
        "translation": "3 de Agua — crecimiento y ampliación de escala"
      },
      {
        "type": "p",
        "source": "A symbolic exercise for sensing a process, seeing strategy and directing attention toward growth.",
        "translation": "Un ejercicio simbólico para percibir un proceso, reconocer una estrategia y orientar la atención hacia el crecimiento."
      }
    ]
  },

  "mysteries/archetypes-of-gods": {
    sourceUrl: "https://psitrends.com/mysteries/great-mysteries-archetypes-of-the-gods",
    notice: "Traducción al español del texto editorial en inglés, basado en el archivo original de PsiTrends.",
    blocks: spanishMysteryEditorial,
  },
  "history/faculties": {
    "sourceUrl": "https://psitrends.com/studies/about-us",
    "notice": "Traducción al español del material histórico en inglés de PsiTrends. Se conservan incluso los fragmentos y repeticiones de la fuente; sus afirmaciones simbólicas no son resultados garantizados.",
    "blocks": [
      {
        "type": "p",
        "source": "This is the outstanding Tradition that holds the keys to the Supremy states of consciosnes. It holds the powers of supreme purity and devotion. Egyption tradition helps you to deeply cleanse and enhance your mind and soul to get closer to the Gods, to Creators. Egyptian Tradition provides the transformation model that at the same time empowers you deeply and cleans your soul facing the Eturnal Gods.",
        "translation": "Esta es la tradición destacada que, según el texto, contiene las claves de los estados supremos de conciencia. Custodia los poderes de la pureza y la entrega supremas. La tradición egipcia te invita a purificar y cultivar profundamente la mente y el alma para acercarte a los dioses, a los creadores. La tradición egipcia propone un modelo de transformación que, al mismo tiempo, te fortalece profundamente y purifica tu alma ante los dioses eternos."
      },
      {
        "type": "p",
        "source": "same time empowers you deeply and cleans your soul facing the Eturnal Gods.",
        "translation": "Al mismo tiempo, te fortalece profundamente y purifica tu alma ante los dioses eternos."
      },
      {
        "type": "p",
        "source": "You are falling into realization of your own potential you was granted by the Gods.",
        "translation": "Vas tomando conciencia del propio potencial que, según esta tradición, te concedieron los dioses."
      },
      {
        "type": "p",
        "source": "Greek Traditions shares the energies of unique deep and sensual pleasure of",
        "translation": "La tradición griega comparte las energías de un placer singular, profundo y sensual de"
      },
      {
        "type": "p",
        "source": "connection and shows you the high ideals of your personal growth and love being.",
        "translation": "conexión y te muestra los altos ideales del crecimiento personal y el amor."
      },
      {
        "type": "p",
        "source": "The Glory and the Powers comes with the Roman Heirtage. You are connecting with wisdom and strength of the Roman Gods.",
        "translation": "La gloria y los poderes llegan con la herencia romana. Te conectas con la sabiduría y la fuerza de los dioses romanos."
      },
      {
        "type": "p",
        "source": "you needed. You are just making the reality following your own will and following the will of the Gods.",
        "translation": "que necesitabas. Vas creando la realidad siguiendo tu propia voluntad y la voluntad de los dioses."
      },
      {
        "type": "p",
        "source": "New Faculty that is discovering principles of working with Arabic Saints, Ifritas, Gins, Arabic Saints and God.",
        "translation": "Nueva facultad que explora los principios del trabajo con los santos árabes, ifrits, genios, los santos árabes y Dios."
      },
      {
        "type": "p",
        "source": "with Arabic Saints, Ifritas, Gins, Arabic Saints and God.",
        "translation": "con los santos árabes, ifrits, genios, los santos árabes y Dios."
      },
      {
        "type": "p",
        "source": "relationships, money and life improves.",
        "translation": "las relaciones, el dinero y la vida mejoran."
      },
      {
        "type": "p",
        "source": "Slavic Shamanic Model allows you to see the world alive, full of spirits, angels and daemons. It’s like a fairytale approach. You are connecting to the spirits and through the talk and journey among the spirits you are shifting the reality.",
        "translation": "El modelo chamánico eslavo permite imaginar un mundo vivo, lleno de espíritus, ángeles y demonios. Es como una aproximación de cuento de hadas. Te conectas con los espíritus y, mediante el diálogo y el viaje entre ellos, transformas la realidad en el lenguaje de esta tradición."
      },
      {
        "type": "p",
        "source": "You are connecting to the spirits and through the talk and journey among the spirits you are shifting the reality.",
        "translation": "Te conectas con los espíritus y, mediante el diálogo y el viaje entre ellos, transformas la realidad."
      },
      {
        "type": "p",
        "source": "To listen to the Dragon, to follow it makes your life",
        "translation": "Escuchar al Dragón y seguirlo hace que tu vida"
      },
      {
        "type": "p",
        "source": "happy, balanced and senseful.",
        "translation": "sea feliz, equilibrada y tenga sentido."
      },
      {
        "type": "p",
        "source": "The world is the Game of the Gods. Every opportunity might appear if you are good with the Gods.",
        "translation": "El mundo es el Juego de los Dioses. Según el texto, cualquier oportunidad puede aparecer si mantienes una buena relación con los dioses."
      },
      {
        "type": "p",
        "source": "Every opportunity might appear if you are good with the",
        "translation": "Cualquier oportunidad puede aparecer si mantienes una buena relación con los"
      },
      {
        "type": "p",
        "source": "Gods.",
        "translation": "dioses."
      }
    ]
  },
  "applied/archetypal-attunements": {
    "sourceUrl": "https://psitrends.com/studies/adv/myst",
    "notice": "Traducción al español del material histórico en inglés de PsiTrends. La biografía y las descripciones pertenecen al archivo; no son una verificación de credenciales vigentes ni garantías de resultados.",
    "blocks": [
      {
        "type": "h1",
        "source": "mysteries and initiations",
        "translation": "Misterios e iniciaciones"
      },
      {
        "type": "p",
        "source": "Personal initiation into the Channel, consolidation in energies + creation of a mandala, + charging a personal artifact in the energies of the Channel.",
        "translation": "Iniciación personal en el Canal, consolidación de las energías, creación de un mandala y carga de un artefacto personal en las energías del Canal."
      },
      {
        "type": "p",
        "source": "+ creation of a mandala,",
        "translation": "+ Creación de un mandala,"
      },
      {
        "type": "p",
        "source": "+ charging a personal artifact in the energies of the Channel.",
        "translation": "+ Carga de un artefacto personal en las energías del Canal."
      },
      {
        "type": "p",
        "source": "- analysis of the qualities of the Channel in the arrangement field, - harmonization of internal blockages to the qualities of the channel - consolidation of the effect through hypnotic immersion and initiation during the Channel’s operation.",
        "translation": "- Análisis de las cualidades del Canal en el campo de la constelación; - armonización de los bloqueos internos relacionados con las cualidades del canal; - consolidación del efecto mediante la inmersión hipnótica y la iniciación durante el trabajo con el Canal."
      },
      {
        "type": "p",
        "source": "- harmonization of internal blockages to the qualities of the channel",
        "translation": "- Armonización de los bloqueos internos relacionados con las cualidades del canal."
      },
      {
        "type": "p",
        "source": "- consolidation of the effect through hypnotic immersion and initiation during the Channel’s operation.",
        "translation": "- Consolidación del efecto mediante la inmersión hipnótica y la iniciación durante el trabajo con el Canal."
      },
      {
        "type": "h3",
        "source": "Testimonials",
        "translation": "Testimonios"
      },
      {
        "type": "h2",
        "source": "About me",
        "translation": "Sobre mí"
      },
      {
        "type": "h3",
        "source": "Andrey Litvinov",
        "translation": "Andrey Litvinov"
      },
      {
        "type": "p",
        "source": "- Psychologist",
        "translation": "- Psicólogo"
      },
      {
        "type": "p",
        "source": "- Hypnotherapist",
        "translation": "- Hipnoterapeuta"
      },
      {
        "type": "p",
        "source": "- Specialist in figurative psychotherapy",
        "translation": "- Especialista en psicoterapia figurativa"
      },
      {
        "type": "p",
        "source": "(Jungian method of symbol drama)",
        "translation": "(Método junguiano de drama simbólico)"
      },
      {
        "type": "p",
        "source": "- Specialist in Linde's Emotional Image Therapy",
        "translation": "- Especialista en terapia de imágenes emocionales de Linde"
      },
      {
        "type": "p",
        "source": "- Family constellation specialist",
        "translation": "- Especialista en constelaciones familiares"
      },
      {
        "type": "p",
        "source": "- Master in Business Modeling.",
        "translation": "- Máster en modelización de negocios."
      },
      {
        "type": "p",
        "source": "I conduct a lot of patients online, working as a psychotherapist.",
        "translation": "Atiendo a muchos pacientes en línea, trabajando como psicoterapeuta."
      },
      {
        "type": "p",
        "source": "He also leads a number of business projects and businessmen.",
        "translation": "También dirige varios proyectos empresariales y acompaña a empresarios."
      },
      {
        "type": "p",
        "source": "But since I just arrived in Toronto, I am open to acquaintances.",
        "translation": "Pero como acabo de llegar a Toronto, estoy abierto a conocer gente."
      }
    ]
  },
  "reiki/yggdrasil/faq": {
    "sourceUrl": "https://psitrends.com/studies/master-taory/reiki-faq",
    "notice": "Traducción al español del FAQ histórico en inglés de PsiTrends. Las creencias y afirmaciones del texto son un registro de la tradición, no resultados médicos, económicos ni científicos demostrados.",
    "blocks": [
      {
        "type": "h1",
        "source": "RUNIC REIKI FAQ",
        "translation": "PREGUNTAS FRECUENTES SOBRE REIKI RÚNICO"
      },
      {
        "type": "h2",
        "source": "What really is Reiki Yggdrasil",
        "translation": "Qué es realmente Reiki Yggdrasil"
      },
      {
        "type": "h2",
        "source": "Why I prefer Reiki Yggdrasil to other modalities",
        "translation": "Por qué prefiero Reiki Yggdrasil a otras modalidades"
      },
      {
        "type": "h2",
        "source": "Why is it called Reiki",
        "translation": "Por qué se llama Reiki"
      },
      {
        "type": "h2",
        "source": "ABOUT TUNINGS",
        "translation": "SOBRE LAS SINTONIZACIONES"
      },
      {
        "type": "h2",
        "source": "Tunings to increase energy flow business",
        "translation": "Sintonizaciones para aumentar el flujo de energía en los negocios"
      },
      {
        "type": "h2",
        "source": "Healing using RY tunings",
        "translation": "Sanación mediante las sintonizaciones de RY"
      },
      {
        "type": "h2",
        "source": "About some of my favorite tunings",
        "translation": "Sobre algunas de mis sintonizaciones favoritas"
      },
      {
        "type": "h2",
        "source": "About attunement ‘healing’",
        "translation": "Sobre la sintonización «sanación»"
      },
      {
        "type": "h2",
        "source": "How does tuning ‘healing’ work",
        "translation": "Cómo funciona la sintonización «sanación»"
      },
      {
        "type": "h2",
        "source": "About tuning ‘sexuality’",
        "translation": "Sobre la sintonización «sexualidad»"
      },
      {
        "type": "h2",
        "source": "Tunings for removing blocks",
        "translation": "Sintonizaciones para eliminar bloqueos"
      },
      {
        "type": "h2",
        "source": "Tunings for relationship healing",
        "translation": "Sintonizaciones para la sanación de las relaciones"
      },
      {
        "type": "h2",
        "source": "About tuning ‘work on situation’",
        "translation": "Sobre la sintonización «trabajo con una situación»"
      },
      {
        "type": "h2",
        "source": "About tuning ‘intellect’",
        "translation": "Sobre la sintonización «intelecto»"
      },
      {
        "type": "h2",
        "source": "About some level 5 tunings",
        "translation": "Sobre algunas sintonizaciones del nivel 5"
      },
      {
        "type": "h2",
        "source": "About Reiki Yggdrasil system",
        "translation": "Sobre el sistema Reiki Yggdrasil"
      },
      {
        "type": "h2",
        "source": "How broadcasting reiki iggdasil tunings",
        "translation": "Cómo se transmiten las sintonizaciones de Reiki Yggdrasil"
      },
      {
        "type": "h2",
        "source": "INTRODUCTION",
        "translation": "INTRODUCCIÓN"
      },
      {
        "type": "p",
        "source": "The hieroglyph ‘Rei' has got many meanings in the Japanese language but the most wide-spread of them are the Universe, the God, the Absolute. The concept of ‘Tao’, which is more familiar to us from the Oriental culture and philosophy is very close to the concept of ‘Rei’. ‘Tao’ means divine light, supreme law and order, or so-called ‘Model’. The hieroglyph ‘Ki’ (Qi/Chi) means vital energy, vital strength, breath of life, so the simplest translation of the word ‘Reiki’ is ‘universal energy of life.’",
        "translation": "El ideograma «Rei» tiene muchos significados en japonés, pero los más extendidos son el Universo, Dios y el Absoluto. El concepto de «Tao», que nos resulta más familiar por la cultura y la filosofía orientales, es muy cercano al de «Rei». «Tao» significa luz divina, ley y orden supremos, o el llamado «Modelo». El ideograma «Ki» (Qi/Chi) significa energía vital, fuerza vital, aliento de vida; por eso la traducción más sencilla de «Reiki» es «energía universal de la vida»."
      },
      {
        "type": "p",
        "source": "What exactly is ‘Yggdrasil’? ‘Yggdrasil’ is world tree of German- Scandinavian mythology. It is a huge evergreen ash-tree or a yew-tree saturated with sacred honey. This tree connects 9 worlds, and the people’s fate is written on its leaves. The ancient Scandinavian people imagined the reality as this tree. ‘Yggdrasil’ is a classical Axis Mundi, Axis of the World connecting Heavens and Ground or the Underground world, the world of people and the world of gods.",
        "translation": "¿Qué es exactamente «Yggdrasil»? «Yggdrasil» es el árbol del mundo de la mitología germanoescandinava. Es un enorme fresno de hoja perenne o un tejo impregnado de miel sagrada. Este árbol conecta nueve mundos y el destino de las personas está escrito en sus hojas. Los antiguos escandinavos imaginaban la realidad como este árbol. «Yggdrasil» es un Axis Mundi clásico, el Eje del Mundo que conecta los cielos con la tierra o el mundo subterráneo, el mundo de las personas con el de los dioses."
      },
      {
        "type": "p",
        "source": "‘Yggdrasil’ is world tree of German- Scandinavian mythology. It is a huge evergreen ash-tree or a yew-tree saturated with sacred honey. This tree connects 9 worlds, and the people’s fate is written on its leaves. The ancient Scandinavian people imagined the reality as this tree. ‘Yggdrasil’ is a classical Axis Mundi, Axis of the World connecting Heavens and Ground or the Underground world, the world of people and the world of gods.",
        "translation": "«Yggdrasil» es el árbol del mundo de la mitología germanoescandinava. Es un enorme fresno de hoja perenne o un tejo impregnado de miel sagrada. Este árbol conecta nueve mundos y el destino de las personas está escrito en sus hojas. Los antiguos escandinavos imaginaban la realidad como este árbol. «Yggdrasil» es un Axis Mundi clásico, el Eje del Mundo que conecta los cielos con la tierra o el mundo subterráneo, el mundo de las personas con el de los dioses."
      },
      {
        "type": "p",
        "source": "What is Axis Mundi? In simple terms, an Axis Mundi is a space bridge, or a road between all worlds. ‘Yggdrasil’ is literally translated as “lgg’s horse”. Igg was one of Odin’s names, it meant “Terrible.” This name also hints that Odin spent 9 days and nights hanging nailed to the ash- tree with spear for getting sacred Knowledge. This name also hints that one can travel from one world to other with help of the Tree. Every day the Council of Gods gathered under the sacred Tree because three roots of Yggdrasil’ were going into 3 worlds: the world of people - Midgard, the world of icy giants-Yotunheim, and the world of the deceased and fog –Nifelheim.",
        "translation": "¿Qué es el Axis Mundi? En términos sencillos, es un puente en el espacio, o un camino entre todos los mundos. «Yggdrasil» se traduce literalmente como «caballo de Igg». Igg era uno de los nombres de Odín y significaba «Terrible». Este nombre también alude a los nueve días y noches que Odín pasó suspendido del fresno, atravesado por una lanza, para obtener el Conocimiento sagrado. También sugiere que se puede viajar de un mundo a otro con ayuda del Árbol. Cada día el Consejo de los Dioses se reunía bajo el Árbol sagrado, cuyas tres raíces llegaban a tres mundos: Midgard, el mundo de las personas; Jötunheim, el mundo de los gigantes de hielo; y Nifelheim, el mundo de los difuntos y la niebla."
      },
      {
        "type": "p",
        "source": "In simple terms, an Axis Mundi is a space bridge, or a road between all worlds. ‘Yggdrasil’ is literally translated as “lgg’s horse”. Igg was one of Odin’s names, it meant “Terrible.” This name also hints that Odin spent 9 days and nights hanging nailed to the ash- tree with spear for getting sacred Knowledge. This name also hints that one can travel from one world to other with help of the Tree. Every day the Council of Gods gathered under the sacred Tree because three roots of Yggdrasil’ were going into 3 worlds: the world of people - Midgard, the world of icy giants-Yotunheim, and the world of the deceased and fog –Nifelheim.",
        "translation": "En términos sencillos, es un puente en el espacio, o un camino entre todos los mundos. «Yggdrasil» se traduce literalmente como «caballo de Igg». Igg era uno de los nombres de Odín y significaba «Terrible». Este nombre también alude a los nueve días y noches que Odín pasó suspendido del fresno, atravesado por una lanza, para obtener el Conocimiento sagrado. También sugiere que se puede viajar de un mundo a otro con ayuda del Árbol. Cada día el Consejo de los Dioses se reunía bajo el Árbol sagrado, cuyas tres raíces llegaban a tres mundos: Midgard, el mundo de las personas; Jötunheim, el mundo de los gigantes de hielo; y Nifelheim, el mundo de los difuntos y la niebla."
      },
      {
        "type": "p",
        "source": "According to a legend, the first couple was created by animation of two trunks which were found at the seaside. The first man was created from ash-tree branch, so he was named Ask, that means “Ash-tree”. The first woman’s name was Ambla, that literally means “willow” (according to other source, it means “alder” or “elm”). The idea of human’s origin from trees was widely spread all over the ancient Europe.",
        "translation": "Según una leyenda, la primera pareja fue creada al dar vida a dos troncos hallados a orillas del mar. El primer hombre fue creado de una rama de fresno y por eso recibió el nombre de Ask, que significa «fresno». La primera mujer se llamaba Ambla, que literalmente significa «sauce» (según otra fuente, «aliso» u «olmo»). La idea del origen humano a partir de los árboles estaba muy extendida en la Europa antigua."
      },
      {
        "type": "p",
        "source": "Tree of life is the Universe where the God lives. A human himself is a miniature Tree of life. A human gets back his lost immortality by connecting with the Tree. All negative deeds, reactions and emotions take a person away from his ideal state. This Reiki energy stream takes a person back to God through the Yggdrasil Tree. Conducting the runes’ energy through himself, a person makes his life conscious, he controls his life, he realizes wisdom, and he develops faster.",
        "translation": "El Árbol de la Vida es el Universo en el que habita Dios. El ser humano es en sí mismo un Árbol de la Vida en miniatura. Según este relato simbólico, recupera la inmortalidad perdida al conectarse con el Árbol. Los actos, reacciones y emociones negativos alejan a la persona de su estado ideal. Esta corriente de energía Reiki la conduce de nuevo a Dios a través del Árbol Yggdrasil. Al hacer pasar por sí misma la energía de las runas, la persona vuelve consciente su vida, la dirige, comprende la sabiduría y se desarrolla más deprisa, según el texto histórico."
      },
      {
        "type": "p",
        "source": "What is special about the system? The ‘Reiki Yggdrasil’ system, in spite of its depth, is available for any person. Not only can the God Odin drink wisdom from the Mimir spring, but any common man. The system is easy to understand, simple to use, and any person can master it making minimum effort. Gradually, a person understands and realizes all the power of the Reiki Yggdrasil stream. He realizes that the Yggdrasil Tree’s structure is a structure of the Universe’s space consciousness (so, the Stream is a part of this structure, and the Tree itself is a part of the Stream). Having realized it, a person’s consciousness can ascend higher, step by step, by mastering the levels of the Reiki Yggdrasil system. The ‘Reiki Yggdrasil’ system includes 5 base levels of initiation. After learning 5 levels a person receives the Degree of Master of Reiki Yggdrasil. Each level includes different tunings. A tuning is a specific peculiarity of the Stream, its special frequency- and can be used for certain types of tasks.",
        "translation": "¿Qué tiene de especial el sistema? El sistema «Reiki Yggdrasil», a pesar de su profundidad, está al alcance de cualquier persona. No solo el dios Odín puede beber sabiduría del manantial de Mimir, sino también cualquier persona común. Según el texto histórico, el sistema es fácil de entender y sencillo de utilizar, y puede dominarse con un esfuerzo mínimo. Poco a poco, la persona comprende y reconoce todo el poder de la corriente de Reiki Yggdrasil. Comprende que la estructura del Árbol Yggdrasil corresponde a la estructura de la conciencia espacial del Universo (por tanto, la Corriente forma parte de esa estructura, y el propio Árbol forma parte de la Corriente). Al comprenderlo, la conciencia de la persona puede ascender paso a paso al dominar los niveles del sistema Reiki Yggdrasil. El sistema comprende cinco niveles básicos de iniciación. Tras aprender los cinco niveles se obtiene, según la descripción histórica, el grado de Maestro de Reiki Yggdrasil. Cada nivel incluye diferentes sintonizaciones. Una sintonización es una característica particular de la Corriente, su frecuencia específica, y puede utilizarse para ciertos tipos de tareas."
      },
      {
        "type": "p",
        "source": "The ‘Reiki Yggdrasil’ system, in spite of its depth, is available for any person. Not only can the God Odin drink wisdom from the Mimir spring, but any common man. The system is easy to understand, simple to use, and any person can master it making minimum effort.",
        "translation": "El sistema «Reiki Yggdrasil», a pesar de su profundidad, está al alcance de cualquier persona. No solo el dios Odín puede beber sabiduría del manantial de Mimir, sino también cualquier persona común. Según el texto histórico, el sistema es fácil de entender y sencillo de utilizar, y puede dominarse con un esfuerzo mínimo."
      },
      {
        "type": "p",
        "source": "Gradually, a person understands and realizes all the power of the Reiki Yggdrasil stream. He realizes that the Yggdrasil Tree’s structure is a structure of the Universe’s space consciousness (so, the Stream is a part of this structure, and the Tree itself is a part of the Stream). Having realized it, a person’s consciousness can ascend higher, step by step, by mastering the levels of the Reiki Yggdrasil system.",
        "translation": "Poco a poco, la persona comprende y reconoce todo el poder de la corriente de Reiki Yggdrasil. Comprende que la estructura del Árbol Yggdrasil corresponde a la estructura de la conciencia espacial del Universo (por tanto, la Corriente forma parte de esa estructura, y el propio Árbol forma parte de la Corriente). Al comprenderlo, la conciencia de la persona puede ascender paso a paso al dominar los niveles del sistema Reiki Yggdrasil."
      },
      {
        "type": "p",
        "source": "The ‘Reiki Yggdrasil’ system includes 5 base levels of initiation. After learning 5 levels a person receives the Degree of Master of Reiki Yggdrasil. Each level includes different tunings. A tuning is a specific peculiarity of the Stream, its special frequency- and can be used for certain types of tasks.",
        "translation": "El sistema «Reiki Yggdrasil» comprende cinco niveles básicos de iniciación. Tras aprender los cinco niveles se obtiene, según la descripción histórica, el grado de Maestro de Reiki Yggdrasil. Cada nivel incluye diferentes sintonizaciones. Una sintonización es una característica particular de la Corriente, su frecuencia específica, y puede utilizarse para ciertos tipos de tareas."
      },
      {
        "type": "h2",
        "source": "Recovered introduction to the Reiki Yggdrasil framework",
        "translation": "Introducción recuperada al marco de Reiki Yggdrasil"
      },
      {
        "type": "p",
        "source": "The live FAQ introduction, which was partly lost in migration, describes Reiki Yggdrasil as Nikolay Zhuravlev's composite system joining Reiki terminology with the Scandinavian Yggdrasil / World Tree and rune symbolism.",
        "translation": "La introducción original del FAQ, parcialmente perdida durante la migración, describe Reiki Yggdrasil como un sistema compuesto de Nikolay Zhuravlev que combina la terminología de Reiki con el Yggdrasil escandinavo, o Árbol del Mundo, y el simbolismo de las runas."
      },
      {
        "type": "p",
        "source": "In the source, runes are presented as a symbolic glyph language and Yggdrasil as the organizing 'world tree' that holds the runic framework. The name Reiki Yggdrasil reflects the combination of Reiki-style energy practice with that mythological/runic model.",
        "translation": "En la fuente, las runas se presentan como un lenguaje de glifos simbólicos y Yggdrasil como el «árbol del mundo» que organiza el marco rúnico. El nombre Reiki Yggdrasil refleja la combinación de la práctica energética de Reiki con ese modelo mitológico y rúnico."
      },
      {
        "type": "p",
        "source": "The legacy FAQ makes many strong claims about health, money, relationships and safety. Holistic House preserves the historical model and terminology without presenting those claims as medically or scientifically established effects.",
        "translation": "El FAQ histórico contiene muchas afirmaciones contundentes sobre salud, dinero, relaciones y seguridad. Holistic House conserva el modelo histórico y la terminología sin presentar esas afirmaciones como efectos establecidos médica o científicamente."
      }
    ]
  }
};

function matchedSpanishEditorial(record: AcademySourceRecord, publicBlocks: AcademyBlock[]): SpanishEditorialEntry | undefined {
  const entry = Object.hasOwn(spanishAcademyEditorial, record.logicalId) ? spanishAcademyEditorial[record.logicalId] : undefined;
  if (!entry || record.sourceLocale !== (entry.sourceLocale ?? "en") || record.sourceUrl !== entry.sourceUrl ||
      publicBlocks.length !== entry.blocks.length ||
      !publicBlocks.every((block, index) => block.type === entry.blocks[index].type &&
        block.text === entry.blocks[index].source)) return undefined;
  return entry;
}

function availableSpanishEditorial(record: AcademySourceRecord): SpanishEditorialEntry | undefined {
  // A catalogue card must never imply a translation when a pinned original has drifted.
  if (academyVerbatimArchiveIds.has(record.logicalId) || !Object.hasOwn(spanishAcademyEditorial, record.logicalId)) return undefined;
  return matchedSpanishEditorial(record, academySourceBlocks(record, "es").filter(block => !academyPublicOmitPattern.test(block.text)));
}

function academySpanishEditorialBlocks(record: AcademySourceRecord, publicBlocks: AcademyBlock[]): AcademyBlock[] | undefined {
  return matchedSpanishEditorial(record, publicBlocks)?.blocks.map(block => ({ type: block.type, text: block.translation }));
}

export function academyPublicBlocks(record: AcademySourceRecord, locale?: PublicLocale) {
  const blocks = academySourceBlocks(record, locale);
  if (academyVerbatimArchiveIds.has(record.logicalId)) return blocks;
  const admitted = blocks.filter((block) => !academyPublicOmitPattern.test(block.text));
  return locale === "es" ? academySpanishEditorialBlocks(record, admitted) ?? admitted : admitted;
}

/** Language of the ordinary rendered Academy source body, not its localized page shell.
 * An unverified original stays in its recorded source language. */
export function academyPublicContentLanguage(record: AcademySourceRecord, locale: PublicLocale): PublicLocale {
  if (locale === "es" && availableSpanishEditorial(record)) return "es";
  if ((locale === "en" || locale === "ru") && academyLocalizedTranslation(record, locale)?.length) return locale;
  return record.sourceLocale;
}

export function academyPublicOmittedCount(record: AcademySourceRecord, locale?: PublicLocale) {
  const blocks = academySourceBlocks(record, locale);
  return blocks.length - academyPublicBlocks(record, locale).length;
}

export function isPublicLocale(value: string): value is PublicLocale { return value === "en" || value === "ru" || value === "es"; }
export function getAcademyRecords(): AcademySourceRecord[] { return sourceRecords; }
function localeRank(record: AcademySourceRecord, locale: PublicLocale) { if (locale !== "es" && record.sourceLocale === locale) return 0; if (record.sourceLocale === "en") return 1; return 2; }
function academyRecordHasBody(record: AcademySourceRecord) { return academySourceBlocks(record).some((block) => block.type === "p" || block.type === "li"); }
function compareAcademyRecords(a: AcademySourceRecord, b: AcademySourceRecord, locale: PublicLocale) {
  const bodyRank = Number(!academyRecordHasBody(a)) - Number(!academyRecordHasBody(b));
  const spanishRank = locale === "es" ? Number(!availableSpanishEditorial(a)) - Number(!availableSpanishEditorial(b)) : 0;
  return bodyRank || spanishRank || localeRank(a, locale) - localeRank(b, locale);
}
export function preferredAcademyRecords(locale: PublicLocale, filter?: (record: AcademySourceRecord) => boolean) {
  const byId = new Map<string, AcademySourceRecord[]>();
  for (const record of sourceRecords) { if (filter && !filter(record)) continue; if (locale !== "ru" && record.sourceLocale === "ru" && !(locale === "es" && availableSpanishEditorial(record))) continue; const list = byId.get(record.logicalId) ?? []; list.push(record); byId.set(record.logicalId, list); }
  return [...byId.values()].map((list) => [...list].sort((a, b) => compareAcademyRecords(a, b, locale))[0]).sort((a, b) => a.routeKey.localeCompare(b.routeKey));
}
export function recordsForDirection(direction: AcademyDirectionId, locale: PublicLocale) { return preferredAcademyRecords(locale, (record) => record.direction === direction); }
export function videoRecords(locale: PublicLocale) { return preferredAcademyRecords(locale, (record) => record.direction === "videos").filter(academyHasSourceBackedVideo); }
export function findAcademyRecord(routeKey: string, locale: PublicLocale) { const matches = sourceRecords.filter((record) => record.routeKey === routeKey); if (!matches.length) return undefined; const record = [...matches].sort((a, b) => compareAcademyRecords(a, b, locale))[0]; return record.direction === "videos" && !academyHasSourceBackedVideo(record) ? undefined : record; }
// Retain the archived source reference, but temporarily hide publicly broken
// previews. The nightly crawl observed this video's YouTube poster HTTP 404 on
// 2026-10-18. Re-enable after the video and poster are externally reverified.
const unavailablePublicYouTubeIds = new Set(["OrdMvKn2Zg8"]);
export function mediaForRecord(record: AcademySourceRecord) {
  const visible = mediaRecords.filter(item =>
    !unavailablePublicYouTubeIds.has(youtubeIdFromUrl(item.mediaUrl) ?? ""));
  const exact = visible.filter(item => item.logicalId === record.logicalId && item.sourceUrl === record.sourceUrl);
  if (exact.some((item) => youtubeIdFromUrl(item.mediaUrl))) return exact;
  return visible.filter(item => item.logicalId === record.logicalId);
}
export function youtubeIdFromUrl(url: string) { const match = url.match(/youtube\.com\/embed\/([A-Za-z0-9_-]{6,})/); return match?.[1]; }
/** Source-backed presence check only. An 11-character ID does not prove YouTube playback. */
export function academyHasSourceBackedVideo(record: AcademySourceRecord) {
  return mediaForRecord(record).some((item) => /^[A-Za-z0-9_-]{11}$/.test(youtubeIdFromUrl(item.mediaUrl) ?? ""));
}
export function sourceLanguageNotice(record: AcademySourceRecord, locale: PublicLocale) {
  if (locale === "es") {
    const entry = availableSpanishEditorial(record);
    if (entry) return entry.notice;
  }
  if ((locale === "en" || locale === "ru") && academyLocalizedTranslation(record, locale)?.length) {
    if (locale === "ru") return record.sourceProvider === "psimaster"
      ? "Переведено с оригинального русскоязычного источника PsiMaster."
      : "Переведено с оригинального англоязычного источника PsiTrends.";
    return record.sourceProvider === "psimaster"
      ? "Translated from the original Russian PsiMaster source."
      : "Translated from the original Russian PsiTrends source.";
  }
  if (locale !== "es" && record.sourceLocale === locale) return null;
  return academyCopy[locale].sourceLanguage + " " + academyCopy[locale][record.sourceLocale] + ".";
}
