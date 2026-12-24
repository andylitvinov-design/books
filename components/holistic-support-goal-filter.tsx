"use client";

import { useState, type FormEvent } from "react";
import { flushSync } from "react-dom";
import { ArrowRight, Check, Coins, Filter, Flower2, Heart, LockKeyhole, RotateCcw, Sparkles, UserRound, Wind, X, Zap, type LucideIcon } from "lucide-react";
import type { PublicLocale } from "@/lib/public-locales";
import styles from "./holistic-support-goal-filter.module.css";

export type GoalSector = "energy" | "money" | "love" | "meaning" | "stress";
export type GoalCheckinKey = "energy" | "money" | "relationships" | "meaning" | "stress";
// The Confidence check-in also covers inner harmony, resilience, purpose and goals.
export const goalSectorCheckinKey: Record<GoalSector, GoalCheckinKey> = {
  energy: "energy", money: "money", love: "relationships", meaning: "meaning", stress: "stress",
};
export type GoalRating = { current: number; desired: number };
export type GoalAmount = { current: number | null; desired: number | null };
export type GoalCurrency = "CAD" | "EUR" | "USD" | "GBP";
// Only existing, published site paths / in-page viewers are offered.
// This is a presentation preference, not authorization to book or contact anyone.
export const GOAL_RECOMMENDATION_FORMATS = [
  "meditation", "consultation", "tests", "courses", "talismans",
  "healing", "masters", "initiations", "mandala",
] as const;
export type GoalRecommendationFormat = typeof GOAL_RECOMMENDATION_FORMATS[number];
export type GoalSectorSnapshot = {
  // Captured from the same live slider shown in the top-left self-rating card.
  // If that shared slider changes, "Accepted" must no longer be shown.
  checkin?: number;
  concerns: string[];
  tasks: string[];
  ratings: Record<string, GoalRating>;
  amounts?: Record<string, GoalAmount>;
  currency?: GoalCurrency;
};
export type GoalSelection = GoalSectorSnapshot & {
  sector: GoalSector;
  // Accepted categories stay only in this page's React state, never on a server.
  savedSectors?: Partial<Record<GoalSector, GoalSectorSnapshot>>;
  recommendationFormats?: GoalRecommendationFormat[];
};
type Item = { id: string; en: string; ru: string; es: string };
type Axis = Item & { unit: "score" | "currency" | "months" };
type Items = { concerns: Item[]; tasks: Item[]; axes: Axis[] };

export const goalSectorFocus: Record<GoalSector, "energy" | "money" | "relationships" | "goals" | "stress"> = {
  energy: "energy", money: "money", love: "relationships", meaning: "goals", stress: "stress",
};
const make = (id: string, en: string, ru: string, es: string): Item => ({ id, en, ru, es });
const axis = (id: string, en: string, ru: string, es: string, unit: Axis["unit"] = "score"): Axis =>
  ({ ...make(id, en, ru, es), unit });
const sectorOrder: { id: GoalSector; Icon: LucideIcon }[] = [
  { id: "energy", Icon: Zap },
  { id: "money", Icon: Coins },
  { id: "love", Icon: Heart },
  { id: "meaning", Icon: Flower2 },
  { id: "stress", Icon: Wind },
];

// Editorial reflection options: not a clinical, financial, or validated assessment.
const sectors: Record<GoalSector, Items> = {
  energy: {
    concerns: [
      make("fatigue", "Fatigue", "Усталость", "Cansancio"),
      make("lowEnergy", "Low energy", "Мало энергии", "Poca energía"),
      make("stress", "Stress / worry", "Стресс, тревога", "Estrés, ansiedad"),
      make("tension", "Tension / discomfort", "Напряжение", "Tensión"),
      make("sleepTrouble", "Trouble sleeping", "Трудности со сном", "Problemas de sueño"),
      make("symptoms", "Health concerns", "Беспокоят симптомы", "Síntomas preocupantes"),
    ],
    tasks: [
      make("moreEnergy", "More energy", "Больше энергии", "Más energía"),
      make("sleepWell", "Better rest", "Лучше спать", "Descansar mejor"),
      make("stayCalm", "Feel calmer", "Больше спокойствия", "Más calma"),
      make("easeTension", "Ease tension", "Снизить напряжение", "Aliviar tensión"),
      make("selfCare", "Care for myself", "Позаботиться о себе", "Cuidarme"),
      make("endurance", "Build stamina", "Больше выносливости", "Más resistencia"),
    ],
    axes: [
      axis("vitality", "Energy", "Энергия", "Energía"),
      axis("sleepQuality", "Sleep quality", "Качество сна", "Calidad del sueño"),
      axis("calm", "Inner calm", "Спокойствие", "Calma interior"),
    ],
  },
  money: {
    concerns: [
      make("income", "Irregular income", "Нестабильный доход", "Ingresos irregulares"),
      make("moneyStress", "Money worries", "Тревога о деньгах", "Preocupación económica"),
      make("workStuck", "Feeling stuck", "Нет роста", "Estancamiento"),
      make("decisions", "Hard decisions", "Трудно решать", "Decisiones difíciles"),
      make("moneyFocus", "No clear direction", "Нет направления", "Falta de rumbo"),
      make("overworked", "Overwork", "Перегрузка", "Sobrecarga"),
    ],
    tasks: [
      make("stableIncome", "More stability", "Стабильный доход", "Más estabilidad"),
      make("moneyConfidence", "Confidence", "Уверенность", "Confianza"),
      make("growth", "Create opportunities", "Новые возможности", "Nuevas oportunidades"),
      make("clearPlan", "A clear plan", "Ясный план", "Un plan claro"),
      make("balance", "Work-life balance", "Баланс работы и жизни", "Equilibrio"),
      make("newProject", "Start a project", "Начать проект", "Iniciar un proyecto"),
    ],
    axes: [
      axis("monthlyIncome", "Monthly income", "Доход в месяц", "Ingreso mensual", "currency"),
      axis("incomeStability", "Income stability", "Стабильность дохода", "Estabilidad de ingresos"),
      axis("reserveMonths", "Reserve in months", "Финансовый резерв", "Meses de reserva", "months"),
    ],
  },
  love: {
    concerns: [
      make("loneliness", "Loneliness", "Одиночество", "Soledad"),
      make("distance", "Emotional distance", "Мало близости", "Distancia emocional"),
      make("conflicts", "Conflicts", "Конфликты", "Conflictos"),
      make("trustIssues", "Difficulty trusting", "Сложно доверять", "Falta de confianza"),
      make("boundaries", "Weak boundaries", "Трудно с границами", "Límites difíciles"),
      make("fearOfCloseness", "Fear of closeness", "Страх близости", "Miedo a la intimidad"),
    ],
    tasks: [
      make("closeness", "Feel closer", "Больше близости", "Más cercanía"),
      make("trust", "Build trust", "Больше доверия", "Más confianza"),
      make("communication", "Open dialogue", "Улучшить диалог", "Mejor comunicación"),
      make("healthyBounds", "Set boundaries", "Укрепить границы", "Poner límites"),
      make("harmony", "More harmony", "Больше гармонии", "Más armonía"),
      make("selfRespect", "Self-respect", "Уважать себя", "Respetarme"),
    ],
    axes: [
      axis("connection", "Closeness", "Близость", "Cercanía"),
      axis("trust", "Trust", "Доверие", "Confianza"),
      axis("communication", "Communication", "Взаимопонимание", "Comunicación"),
    ],
  },
  stress: {
    concerns: [
      make("overload", "Overload", "Перегрузка", "Sobrecarga"),
      make("worry", "Worry and uncertainty", "Тревога, неопределённость", "Preocupación e incertidumbre"),
      make("innerTension", "Inner tension", "Внутреннее напряжение", "Tensión interna"),
      make("racingThoughts", "Racing thoughts", "Навязчивые мысли", "Pensamientos acelerados"),
      make("restless", "Hard to relax", "Трудно расслабиться", "Dificultad para relajarse"),
      make("difficultySwitchingOff", "Can't switch off", "Не могу отключиться от дел", "No logro desconectar"),
    ],
    tasks: [
      make("lowerPressure", "Reduce pressure", "Снизить нагрузку", "Reducir la presión"),
      make("regulateWorry", "Feel more at ease", "Больше спокойствия", "Sentirme más tranquilo"),
      make("grounding", "Find a sense of safety", "Вернуть ощущение опоры", "Recuperar el apoyo"),
      make("restoreSleep", "Rest and recover", "Восстановить отдых", "Descansar y recuperarme"),
      make("takeBreaks", "Create pauses", "Научиться делать паузы", "Hacer pausas"),
      make("selfSupport", "Support myself gently", "Поддерживать себя", "Apoyarme con amabilidad"),
    ],
    axes: [
      axis("stressBalance", "Feeling calm", "Внутреннее спокойствие", "Calma interior"),
      axis("stressRecovery", "Ability to recover", "Восстановление", "Recuperación"),
      axis("stressFocus", "Sense of support", "Ощущение опоры", "Sensación de apoyo"),
    ],
  },
  meaning: {
    // Keep established IDs: previously chosen goals and published recommendation mappings stay valid.
    // Reorder and explain this area as confidence, calm, stability, harmony and self-realization.
    concerns: [
      make("tooMany", "Stress and overload", "Стресс и перегрузка", "Estrés y sobrecarga"),
      make("fear", "Self-doubt and fear of failure", "Сомнения в себе, страх ошибки", "Dudas sobre mí y miedo a fallar"),
      make("uncertainty", "Feeling unstable", "Нет чувства стабильности", "Falta de estabilidad"),
      make("valueConflict", "Inner conflict", "Внутренний конфликт", "Conflicto interior"),
      make("emptiness", "Loss of meaning", "Потеря смысла", "Pérdida de sentido"),
      make("unclearGoals", "Unclear goals", "Нет ясных целей", "Metas poco claras"),
      make("littleSpace", "No time for myself", "Нет времени на себя", "Sin tiempo para mí"),
      make("stuck", "Feeling stuck in life", "Застой в развитии", "Estancamiento personal"),
      make("distraction", "Stress disrupts focus", "Тревога мешает сосредоточиться", "El estrés dificulta concentrarme"),
      make("procrastination", "Putting off what matters", "Откладываю важное", "Pospongo lo importante"),
      make("lostPurpose", "No sense of direction", "Нет направления в жизни", "Falta de rumbo"),
      make("noInspiration", "Lack of inspiration", "Нет вдохновения", "Falta de inspiración"),
    ],
    tasks: [
      make("quiet", "Feel calmer under stress", "Спокойнее справляться со стрессом", "Afrontar el estrés con más calma"),
      make("courage", "Build self-confidence", "Укрепить уверенность", "Fortalecer mi confianza"),
      make("innerContact", "Build inner stability", "Обрести внутреннюю опору", "Encontrar estabilidad interior"),
      make("values", "Find inner harmony", "Найти гармонию с собой", "Encontrar armonía interior"),
      make("purpose", "Explore what gives life meaning", "Найти смысл", "Encontrar sentido"),
      make("direction", "Clarify my direction", "Определить своё направление", "Aclarar mi rumbo"),
      make("nextStep", "Take a step toward my goals", "Сделать шаг к цели", "Dar un paso hacia mis metas"),
      make("motivation", "Realize my potential", "Реализовать свой потенциал", "Desarrollar mi potencial"),
      make("habits", "Build steady habits", "Создать устойчивые привычки", "Crear hábitos estables"),
      make("priorities", "Set healthy priorities", "Расставить приоритеты", "Definir prioridades"),
      make("creativity", "Express myself", "Проявлять себя", "Expresarme"),
      make("inspiration", "Find inspiration", "Вернуть вдохновение", "Recuperar inspiración"),
    ],
    axes: [
      // First measure mirrors the top-left Confidence check-in (higher = better).
      axis("meaningAxis", "Self-confidence", "Уверенность в себе", "Confianza en mí"),
      axis("selfContact", "Inner stability", "Внутренняя устойчивость", "Estabilidad interior"),
      axis("inspirationAxis", "Calm and harmony", "Спокойствие и гармония", "Calma y armonía"),
      axis("goalClarity", "Meaning and goal clarity", "Смыслы и ясность целей", "Sentido y claridad de metas"),
      axis("actions", "Self-realization", "Самореализация", "Autorrealización"),
      axis("progress", "Ability to manage stress", "Умение справляться со стрессом", "Capacidad para gestionar el estrés"),
    ],
  },
};
const ui = {
  en: {
    title: "Goal & task filter", sector: "Life area", current: "1. What matters right now?",
    desired: "2. What would you like?", select: "Select any that fit", rating: "3. Now → Want",
    ratingHelp: "Area indicators (up to six). Self-ratings 1–10; financial amounts have their own units.",
    now: "Now", want: "Want", show: "Show recommendations", original: "Meditations, tests, courses, talismans & masters",
    currency: "Currency", perMonth: "per month", reserveUnit: "months of expenses", optional: "Optional; leave blank if unknown. Changing currency clears income values.",
    clear: "Reset filter", close: "Close filter",
    save: "Save", next: "Next category", accepted: "Accepted",
    savedNote: "Saved on this page only",
    cabinetTitle: "Build your free psychological profile",
    cabinetText: "Save your Now → Want ratings privately, then choose free self-reflection tests.",
    cabinetButton: "Save your data and take tests",
    cabinetButtonSub: "(Create your psychological profile for free)",
    cabinetNote: "Google sign-in saves privately. Free tests follow; no booking or mailing list.",
    cabinetBusy: "Opening your account…",
    cabinetFailed: "Could not open Google sign-in. Try again; your choices are still here.",
    checkinTitle: "Overall now",
    checkinHint: "Same rating as the top-left check-in",
    labels: { energy: "Body & energy", money: "Money & work", love: "Love & connection", meaning: "Confidence & harmony", stress: "Anti-stress" },
    stressHint: "1 = very tense, 10 = calm and supported. A personal check-in, not a clinical test.",
    stressRecheckTitle: "Recheck after your practice", stressRecheckLabel: "How calm do you feel now?",
    stressRecheckHint: "Compare your own ratings. Edit your goals above if needed; nothing is sent elsewhere.",
    stressDelta: "Change in your rating",
  },
  ru: {
    title: "Фильтр целей и задач", sector: "Сфера жизни", current: "1. Что сейчас беспокоит?",
    desired: "2. Какая твоя задача?", select: "Выбери любые подходящие пункты", rating: "3. Сейчас → Хочу",
    ratingHelp: "Показатели сферы (до шести). Оценки 1–10; доход и резерв — в реальных единицах.",
    now: "Сейчас", want: "Хочу", show: "Показать рекомендации", original: "Медитации, тесты, курсы, талисманы и мастера",
    currency: "Валюта", perMonth: "в месяц", reserveUnit: "месяцев расходов", optional: "Необязательно. Смена валюты очищает суммы дохода без конвертации.",
    clear: "Сбросить фильтр", close: "Закрыть фильтр",
    save: "Сохранить", next: "Следующая категория", accepted: "Принято",
    savedNote: "Сохранено только на этой странице",
    cabinetTitle: "Ваш бесплатный психологический профиль",
    cabinetText: "Сохраним ваши оценки «Сейчас → Хочу» приватно, затем предложим бесплатные психологические тесты.",
    cabinetButton: "Сохранить данные и пройти тесты",
    cabinetButtonSub: "(создать свой психологический профиль бесплатно)",
    cabinetNote: "Для приватного сохранения нужен вход через Google. Тесты бесплатны; заявка не создаётся.",
    cabinetBusy: "Открываем кабинет…",
    cabinetFailed: "Не удалось начать вход через Google. Повторите попытку — выбор остаётся на странице.",
    checkinTitle: "Общая оценка сейчас",
    checkinHint: "Связана с оценкой вверху слева",
    labels: { energy: "Тело и энергия", money: "Деньги", love: "Любовь и отношения", meaning: "Уверенность и гармония", stress: "Антистресс" },
    stressHint: "1 — сильное напряжение, 10 — спокойствие и опора. Самооценка, не медицинский тест.",
    stressRecheckTitle: "Проверь состояние после практики", stressRecheckLabel: "Насколько спокойно сейчас?",
    stressRecheckHint: "Сравни свои оценки «до» и «после». Цель можно исправить выше. Данные никуда не отправляются.",
    stressDelta: "Изменение самооценки",
  },
  es: {
    title: "Filtro de metas y tareas", sector: "Área de vida", current: "1. ¿Qué te preocupa?",
    desired: "2. ¿Qué te gustaría?", select: "Elige todos los que correspondan", rating: "3. Ahora → Quiero",
    ratingHelp: "Indicadores del área (hasta seis). Escalas 1–10; ingresos y reserva con unidades reales.",
    now: "Ahora", want: "Quiero", show: "Mostrar recomendaciones", original: "Meditaciones, pruebas, cursos, talismanes y guías",
    currency: "Moneda", perMonth: "por mes", reserveUnit: "meses de gastos", optional: "Opcional. Cambiar moneda borra los ingresos sin convertirlos.",
    clear: "Restablecer filtro", close: "Cerrar filtro",
    save: "Guardar", next: "Siguiente categoría", accepted: "Aceptado",
    savedNote: "Guardado solo en esta página",
    cabinetTitle: "Crea tu perfil psicológico gratuito",
    cabinetText: "Guarda tus valoraciones Ahora → Quiero en privado y después elige pruebas gratuitas.",
    cabinetButton: "Guardar datos y hacer pruebas",
    cabinetButtonSub: "(crear gratis tu perfil psicológico)",
    cabinetNote: "Google permite guardar los datos en privado. Pruebas gratuitas; sin solicitudes.",
    cabinetBusy: "Abriendo tu cuenta…",
    cabinetFailed: "No se pudo iniciar sesión con Google. Vuelve a intentarlo; tus datos siguen aquí.",
    checkinTitle: "Valoración general actual",
    checkinHint: "La misma puntuación del bloque superior izquierdo",
    labels: { energy: "Cuerpo y energía", money: "Dinero y trabajo", love: "Amor y vínculos", meaning: "Confianza y armonía", stress: "Antiestrés" },
    stressHint: "1 = mucha tensión, 10 = calma. Autoevaluación, no prueba clínica.",
    stressRecheckTitle: "Revisa tu estado después de la práctica", stressRecheckLabel: "¿Qué tan tranquilo te sientes?",
    stressRecheckHint: "Compara tus puntuaciones. Puedes corregir tu meta arriba; no se envían datos.",
    stressDelta: "Cambio en tu autoevaluación",
  },
} as const;


/** Human-readable chosen goals. This is displayed locally, never serialized in a URL. */
export function summarizeGoalSelection(locale: PublicLocale, selection: GoalSelection): string {
  const available = sectors[selection.sector];
  const selected = selection.tasks.length ? selection.tasks : selection.concerns;
  const options = selection.tasks.length ? available.tasks : available.concerns;
  return selected.slice(0, 2)
    .map(id => options.find(item => item.id === id)?.[locale])
    .filter((item): item is string => Boolean(item)).join(" · ");
}

type Props = {
  locale: PublicLocale;
  scores: Record<GoalCheckinKey, number>;
  onCheckinChange: (sector: GoalSector, value: number) => void;
  initial: GoalSelection | null;
  preferredSector?: GoalSector;
  savedSectors: Partial<Record<GoalSector, GoalSectorSnapshot>>;
  onSaveToCabinet: (profile: { scores: Record<GoalCheckinKey, number>;
    savedSectors: Partial<Record<GoalSector, GoalSectorSnapshot>>; activeSector: GoalSector }) => Promise<void>;
  onSave: (sector: GoalSector, value: GoalSectorSnapshot) => void;
  onApply: (value: GoalSelection) => void;
  onReset: () => void;
  onClose: () => void;
};

export function HolisticSupportGoalFilter({
  locale, scores, onCheckinChange, initial, preferredSector, savedSectors,
  onSaveToCabinet, onSave, onApply, onReset, onClose,
}: Props) {
  const t = ui[locale];
  const initialSector = preferredSector ?? initial?.sector ?? "energy";
  const initialDraft = initial?.sector === initialSector ? initial : savedSectors[initialSector];
  const [sector, setSector] = useState<GoalSector>(initialSector);
  const [concerns, setConcerns] = useState<string[]>(initialDraft?.concerns ?? []);
  const [tasks, setTasks] = useState<string[]>(initialDraft?.tasks ?? []);
  const [ratings, setRatings] = useState<Record<string, GoalRating>>(initialDraft?.ratings ?? {});
  const [amounts, setAmounts] = useState<Record<string, GoalAmount>>(initialDraft?.amounts ?? {});
  const [currency, setCurrency] = useState<GoalCurrency>(initialDraft?.currency ?? "CAD");
  const [drafts, setDrafts] = useState<Partial<Record<GoalSector, GoalSectorSnapshot>>>(
    () => ({ ...savedSectors, ...(initial ? { [initial.sector]: initial } : {}) }));
  const [accepted, setAccepted] = useState<Partial<Record<GoalSector, GoalSectorSnapshot>>>(savedSectors);
  const [dirty, setDirty] = useState<Partial<Record<GoalSector, boolean>>>({});
  const [cabinetBusy, setCabinetBusy] = useState(false);
  const [cabinetError, setCabinetError] = useState(false);
  const [stressAfter, setStressAfter] = useState<number | null>(null);
  const selected = sectors[sector];
  const currentCheckin = scores[goalSectorCheckinKey[sector]];
  const markDirty = () => setDirty(previous => ({ ...previous, [sector]: true }));
  const isAccepted = (id: GoalSector) => Boolean(accepted[id] && !dirty[id] &&
    accepted[id]?.checkin === scores[goalSectorCheckinKey[id]]);

  function changeSector(value: GoalSector) {
    if (value === sector) return;
    setDrafts(previous => ({ ...previous, [sector]: snapshotCurrent() }));
    const next = drafts[value] ?? accepted[value];
    setSector(value);
    setConcerns(next?.concerns ?? []);
    setTasks(next?.tasks ?? []);
    setRatings(next?.ratings ?? {});
    setAmounts(next?.amounts ?? {});
    setCurrency(next?.currency ?? "CAD");
  }
  function toggle(id: string, values: string[], update: (next: string[]) => void) {
    update(values.includes(id) ? values.filter(item => item !== id) : [...values, id]);
    markDirty();
  }
  function getRating(id: string, index: number): GoalRating {
    const current = sector === "money" && id === "incomeStability" ? scores.money
      : index === 0 && sector !== "money" ? scores[goalSectorCheckinKey[sector]] : 5;
    return ratings[id] ?? { current, desired: Math.max(current, 8) };
  }
  function updateRating(id: string, index: number, field: keyof GoalRating, value: number) {
    setRatings(previous => ({
      ...previous, [id]: { ...getRating(id, index), ...previous[id], [field]: value },
    }));
    markDirty();
  }
  // Blank money values remain blank; no fabricated income or target is stored.
  function updateAmount(id: string, field: keyof GoalAmount, raw: string, max: number) {
    const numeric = raw === "" ? null : Number(raw);
    if (numeric !== null && (!Number.isFinite(numeric) || numeric < 0 || numeric > max)) return;
    setAmounts(previous => ({
      ...previous,
      [id]: {
        current: field === "current" ? numeric : (previous[id]?.current ?? null),
        desired: field === "desired" ? numeric : (previous[id]?.desired ?? null),
      },
    }));
    markDirty();
  }
  function snapshotCurrent(): GoalSectorSnapshot {
    const values: Record<string, GoalRating> = {};
    const entered: Record<string, GoalAmount> = {};
    selected.axes.forEach((item, index) => {
      if (item.unit === "score") values[item.id] = getRating(item.id, index);
      else if (amounts[item.id]) entered[item.id] = amounts[item.id];
    });
    return { checkin: currentCheckin, concerns: [...concerns], tasks: [...tasks], ratings: values,
      ...(sector === "money" ? { amounts: entered, currency } : {}) };
  }
  function saveCurrent() {
    const snapshot = snapshotCurrent();
    setDrafts(previous => ({ ...previous, [sector]: snapshot }));
    setAccepted(previous => ({ ...previous, [sector]: snapshot }));
    setDirty(previous => ({ ...previous, [sector]: false }));
    if (sector === "stress") setStressAfter(null); // a revised goal needs a new recheck
    onSave(sector, snapshot); // no API, session storage, or analytics
  }
  function nextSector() {
    // Advance is an explicit acceptance: commit the current snapshot BEFORE
    // switching. Works even when the visitor never clicked the separate Save.
    // React batches Save and Next; commit the accepted snapshot before the
    // next sector is mounted, so Safari/WebKit never loses the checkmark.
    // Only a deliberate click invokes this synchronous UI transition.
    flushSync(() => {
      saveCurrent();
    });
    const index = sectorOrder.findIndex(item => item.id === sector);
    changeSector(sectorOrder[(index + 1) % sectorOrder.length].id);
    window.requestAnimationFrame(() => document.getElementById("support-goal-filter-title")
      ?.scrollIntoView({ behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches
        ? "auto" : "smooth", block: "start" }));
  }
  function apply(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const snapshot = snapshotCurrent();
    const all = { ...accepted, [sector]: snapshot };
    onSave(sector, snapshot);
    onApply({ ...snapshot, sector, savedSectors: all,
      recommendationFormats: [...GOAL_RECOMMENDATION_FORMATS] });
  }
  async function saveToCabinet() {
    if (cabinetBusy || sector === "stress") return;
    const snapshot = snapshotCurrent();
    const all = { ...accepted, ...drafts, [sector]: snapshot };
    setCabinetError(false); setCabinetBusy(true);
    try {
      onSave(sector, snapshot);
      await onSaveToCabinet({ scores, savedSectors: all, activeSector: sector });
    } catch {
      setCabinetError(true);
    } finally { setCabinetBusy(false); }
  }
  function reset() {
    setSector("energy"); setConcerns([]); setTasks([]); setRatings({}); setAmounts({}); setCurrency("CAD");
    setDrafts({}); setAccepted({}); setDirty({}); setStressAfter(null);
    onReset();
  }
  return (
    <form id="support-goal-filter" className={styles.panel} onSubmit={apply}
      aria-labelledby="support-goal-filter-title" data-support-goal-filter>
      <header className={styles.header}>
        <h2 id="support-goal-filter-title"><Filter size={23} aria-hidden="true" />{t.title}</h2>
        <button type="button" className={styles.close} aria-label={t.close} onClick={onClose}>
          <X size={24} aria-hidden="true" />
        </button>
      </header>
      <div className={styles.columns}>
        <nav className={styles.sectors} aria-label={t.sector} data-support-goal-sectors>
          {sectorOrder.map(({ id, Icon }) => (
            <button type="button" key={id} className={styles.sector}
              aria-pressed={sector === id} data-goal-sector={id}
              onClick={() => changeSector(id)}>
              <Icon size={23} strokeWidth={1.85} aria-hidden="true" />
              <span>{t.labels[id]}</span>
              {isAccepted(id) ? <span className={styles.accepted} data-goal-accepted={id}>
                <Check size={13} aria-hidden="true" />{t.accepted}
              </span> : null}
            </button>
          ))}
        </nav>
        <div className={styles.fields} data-support-goal-details>
          <label className={styles.sharedCheckin} data-support-goal-checkin={sector}>
            <span className={styles.sharedCheckinTop}>
              <strong>{t.checkinTitle}</strong>
              <output data-support-goal-checkin-value>{currentCheckin}/10</output>
            </span>
            <input type="range" min="1" max="10" step="1"
              data-support-goal-checkin-input value={currentCheckin}
              aria-label={t.labels[sector] + ": " + t.checkinTitle}
              aria-valuetext={currentCheckin + " / 10"}
              onChange={event => {
                onCheckinChange(sector, Number(event.target.value));
                markDirty();
              }} />
            <small>{sector === "stress" ? t.stressHint : t.checkinHint}</small>
          </label>
          <section className={styles.fieldGroup} aria-labelledby="goal-problems">
            <h3 id="goal-problems">{t.current}</h3>
            <p>{t.select}</p>
            <div className={styles.checks}>
              {selected.concerns.map(option => (
                <label className={styles.check} key={option.id} data-goal-concern={option.id}
                  data-checked={concerns.includes(option.id)}>
                  <input type="checkbox" checked={concerns.includes(option.id)}
                    onChange={() => toggle(option.id, concerns, setConcerns)} />
                  <span>{option[locale]}</span>
                </label>
              ))}
            </div>
          </section>
          <section className={styles.fieldGroup} aria-labelledby="goal-tasks">
            <h3 id="goal-tasks">{t.desired}</h3>
            <p>{t.select}</p>
            <div className={styles.checks}>
              {selected.tasks.map(option => (
                <label className={styles.check} key={option.id} data-goal-task={option.id}
                  data-checked={tasks.includes(option.id)}>
                  <input type="checkbox" checked={tasks.includes(option.id)}
                    onChange={() => toggle(option.id, tasks, setTasks)} />
                  <span>{option[locale]}</span>
                </label>
              ))}
            </div>
          </section>

          <section className={styles.metricsGroup} aria-labelledby="goal-ratings" data-support-goal-axes>
            <div className={styles.metricsHeading}>
              <div><h3 id="goal-ratings">{t.rating}</h3><p>{t.ratingHelp}</p></div>
              {sector === "money" ? <label className={styles.currencyLabel}>
                {t.currency}
                <select data-goal-currency value={currency}
                  onChange={event => {
                    // No exchange-rate conversion: changing currency clears only cash amounts.
                    setCurrency(event.target.value as GoalCurrency);
                    setAmounts(previous => ({ ...previous, monthlyIncome: { current: null, desired: null } }));
                    markDirty();
                  }}>
                  {(["CAD", "EUR", "USD", "GBP"] as GoalCurrency[]).map(id =>
                    <option key={id} value={id}>{id}</option>)}
                </select>
              </label> : null}
            </div>
            <div className={styles.ratings}>
              {selected.axes.map((item, index) => (
                <div className={styles.axis} key={item.id} data-goal-axis={item.id} data-unit={item.unit}>
                  <strong>{item[locale]}</strong>
                  <div className={styles.sliders}>
                    {(["current", "desired"] as const).map(field => (
                      <label className={styles.slider} key={field}>
                        <span>{field === "current" ? t.now : t.want}
                          {item.unit === "score" ? <output>{getRating(item.id, index)[field]}</output> : null}
                        </span>
                        {item.unit === "score" ? <input type="range" min="1" max="10" step="1"
                          value={getRating(item.id, index)[field]}
                          aria-label={item[locale] + ": " + (field === "current" ? t.now : t.want)}
                          aria-valuetext={getRating(item.id, index)[field] + " / 10"}
                          onChange={event => updateRating(item.id, index, field, Number(event.target.value))} /> :
                          <div className={styles.amountField}>
                            <input type="number" min="0" max={item.unit === "months" ? 120 : 100000000}
                              step={item.unit === "months" ? "1" : "any"} inputMode="decimal"
                              data-goal-metric={item.id} data-metric-field={field}
                              value={amounts[item.id]?.[field] ?? ""} placeholder="—"
                              aria-label={item[locale] + " " + (field === "current" ? t.now : t.want) +
                                " (" + (item.unit === "months" ? t.reserveUnit : currency + " " + t.perMonth) + ")"}
                              onChange={event => updateAmount(item.id, field, event.target.value,
                                item.unit === "months" ? 120 : 100000000)} />
                            <small>{item.unit === "months" ? (locale === "ru" ? "мес." : "mo.") : currency}</small>
                          </div>}
                      </label>
                    ))}
                  </div>
                </div>
              ))}
            </div>
            {sector === "money" ? <p className={styles.amountHint}>{t.optional}</p> : null}
          </section>
          {sector === "stress" && isAccepted("stress") ? <section className={styles.stressRecheck}
            data-support-stress-recheck aria-label={t.stressRecheckTitle}>
            <h3>{t.stressRecheckTitle}</h3><p>{t.stressRecheckHint}</p>
            <label htmlFor="support-stress-after">{t.stressRecheckLabel}
              <output>{stressAfter ?? accepted.stress?.checkin ?? currentCheckin}/10</output>
            </label>
            <input id="support-stress-after" data-support-stress-after type="range"
              min="1" max="10" step="1"
              value={stressAfter ?? accepted.stress?.checkin ?? currentCheckin}
              aria-valuetext={String(stressAfter ?? accepted.stress?.checkin ?? currentCheckin) + " / 10"}
              onChange={event => setStressAfter(Number(event.target.value))} />
            {stressAfter !== null ? <strong role="status" data-support-stress-delta>
              {t.stressDelta}: {stressAfter - (accepted.stress?.checkin ?? currentCheckin) > 0 ? "+" : ""}
              {stressAfter - (accepted.stress?.checkin ?? currentCheckin)}
            </strong> : null}
          </section> : null}
        </div>
      </div>
      <footer className={styles.actions} data-support-goal-actions>
        <div className={styles.categoryActions} data-support-goal-category-actions>
          <button type="button" className={styles.save} data-support-goal-save
            onMouseDown={event=>event.preventDefault()}
            onClick={saveCurrent}><Check size={19} aria-hidden="true" />{t.save}</button>
          <button type="button" className={styles.next} data-support-goal-next
            onMouseDown={event=>event.preventDefault()}
            onClick={nextSector}>{t.next}<ArrowRight size={18} aria-hidden="true" /></button>
        </div>
       <button type="submit" className={styles.apply} data-support-goal-apply>
          <Sparkles size={22} aria-hidden="true" /><span>{t.show}<small>{t.original}</small></span>
        </button>
        <button type="button" className={styles.reset} data-support-goal-reset onClick={reset}>
          <RotateCcw size={18} aria-hidden="true" />{t.clear}
        </button>
        {Object.values(accepted).some(Boolean) ? <p className={styles.savedNote}
          role="status">{t.savedNote}</p> : null}
        {sector !== "stress" ? <section className={styles.cabinetCard} data-support-goal-cabinet-cta aria-label={t.cabinetTitle}>
          <div className={styles.cabinetIcon}><UserRound size={24} aria-hidden="true" /></div>
          <div className={styles.cabinetCopy}>
            <h3>{t.cabinetTitle}</h3>
            <p>{t.cabinetText}</p>
          </div>
          <button type="button" className={styles.cabinetButton} data-support-goal-cabinet-save
            disabled={cabinetBusy} onClick={saveToCabinet}>
            <LockKeyhole size={18} aria-hidden="true" />
            <span className={styles.cabinetButtonText}>
              <strong>{cabinetBusy ? t.cabinetBusy : t.cabinetButton}</strong>
              {!cabinetBusy ? <small>{t.cabinetButtonSub}</small> : null}
            </span>
            {!cabinetBusy ? <ArrowRight size={19} aria-hidden="true" /> : null}
          </button>
          <small>{t.cabinetNote}</small>
          {cabinetError ? <p className={styles.cabinetError} role="alert">{t.cabinetFailed}</p> : null}
        </section> : null}
      </footer>
    </form>
  );
}
