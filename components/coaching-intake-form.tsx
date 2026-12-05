"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { ArrowRight, Check, ClipboardCopy, LockKeyhole, Plus, ShieldCheck, Trash2 } from "lucide-react";
import { appFetch } from "@/lib/app/client-fetch";
import { COACHING_FIELDS, COACHING_GROUPS, COACHING_INTAKE_VERSION, COACHING_TOPICS, coachingIntakeEntryTopic } from "@/lib/coaching/intake-model";
import { DIAGNOSTIC_START_KEY, parseDiagnosticStart } from "@/lib/coaching/diagnostic-enquiry.mjs";
import type { PublicLocale } from "@/lib/public-locales";
import styles from "./coaching-intake-form.module.css";
import { EXPRESS_ANALYSIS_COPY, EXPRESS_ANALYSIS_FIELDS, analysisDrawingMessengerLinks } from "@/lib/coaching/express-analysis-intake.mjs";
import ExpressAnalysisVoicePanel from "./express-analysis-voice-panel";
import ExpressAnalysisSubmissionPanel from "./express-analysis-submission-panel";
import ExpressGoogleParityForm from "./express-google-parity-form";
import {MandatoryMessengerActions} from "@/components/mandatory-messenger-actions";
import {websiteMessengerOnlyUi} from "@/lib/crm/website-messenger-only.mjs";


type Draft = {
  topic: string;
  name: string;
  city: string;
  answers: Record<string, string>;
  questions: string[];
  status: "draft" | "complete";
};
type Saved = { accountId: string; revision: number; intake: Draft | null; updatedAt: string | null };
const key = "hh-coaching-intake-oauth-v1";
const blank = (): Draft => ({ topic: "personal", name: "", city: "", answers: {}, questions: [""], status: "draft" });

const copy = {
  en: {
    sendEyebrow: "FINAL STEP · SEND YOUR REQUEST",
    sendTitle: "Request your free written diagnostic",
    sendPaidTitle: "Request a personal coaching session",
    sendLead: "When you send your answers, the questionnaire and reply contact are saved automatically in the secure Holistic House CRM. No second save step is needed.",
    sendOption: "Response format",
    moreQuestions: "Add details · {n} optional questions",
    lessQuestions: "Hide optional questions",
    phoneInstead: "Prefer to leave a phone number?",
    sendFree: "Free · €0",
    sendShort: "30 min · €50",
    sendFull: "60 min · €100",
    telegramLinked: "Your answers will attach to the existing verified Telegram CRM conversation. Email and phone are optional.",
    telegramMiniLinked: "Telegram verified. Your questionnaire will attach to the existing private conversation.",
    telegramUnavailable: "Telegram is not verified for this form. Return to the original bot conversation and send /form to receive a new secure link.",
    telegramChecking: "Checking your Telegram connection…",
    sendEmail: "Email for a reply",
    sendPhone: "Phone (optional if email is supplied)",
    sendDisclosure: "By selecting “Send answers to Andrey”, you agree to share your answers and reply contact with Andrey for this one request only. No marketing.",
    sendButton: "Send answers to Andrey",
    sendError: "Complete the three essential questions and provide an email or phone for a reply.",
    sendFailure: "Your request could not be confirmed. Please retry; your answers are still here.",
    sendSuccess: "Your questionnaire and contact were received. Reference:",
    sendUpgrade: "Would you prefer a live consultation? Request 30 minutes (€50) or 60 minutes (€100).",
    sendNext: "Your request awaits personal review. This does not book an appointment, collect payment or guarantee availability.",
    saveOptional: "OPTIONAL · KEEP A PRIVATE COPY",
    eyebrow: "AUTHOR'S COACHING QUESTIONNAIRE · HOLISTIC HOUSE",
    title: "Your coaching questions",
    lead: "One question per line. Answer at your own pace.",
    labelTopic: "What is your request about?",
    yourName: "How should we address you? (optional)",
    location: "City and country (optional)",
    addQuestion: "Add another question", ownQuestions: "What would you like to ask the coach?",
    ownHint: "List concrete questions you want to discuss. Choose ONE priority question in the field above.",
    questionPlaceholder: "Write your question here",
    optional: "Optional", required: "Essential to complete", requiredLegend: "* Essential; all other answers are optional.", answerPlaceholder: "Your answer…", note: "These are open coaching reflections, not a scored psychological test.",
    signedOut: "Fill it out without signing in. Google is only needed to save privately.",
    signedIn: "Private questionnaire · visible only to you.",
    login: "Sign in to save privately", signInError: "Google sign-in is currently unavailable. You can still copy your answers.",
    loading: "Checking your private account…", unavailable: "Private saving is unavailable. You can keep filling in and copy your answers.",
    consent: "Save my coaching answers encrypted in my Holistic House account. They are not sent to a coach, messenger or CRM.",
    temporary: "If you sign in, a temporary copy stays in this browser tab during Google login (up to 15 minutes).",
    draft: "Save private draft", complete: "Complete my questionnaire",
    needsRequired: "Complete the three essential questions: your request, desired outcome and one priority question.",
    saved: "Private draft saved. Your coach has not received it.",
    completed: "Your questionnaire is saved as complete — it has not been sent to a coach.",
    saveError: "Could not save your answers. Please retry or copy them.",
    conflict: "This questionnaire changed in another tab. Reload your saved version before editing.",
    copy: "Copy for personal use", copied: "Copied for personal use. Keep private materials in your Cabinet.",
    copyFailed: "Automatic copying was blocked. Select the text below and copy it manually.",
    preview: "Your personal copy", questions: "Questions for the coach",
    downloaded: "Export answers", downloadName: "my-coaching-questions.txt",
    delete: "Delete saved questionnaire", deleteConfirm: "Delete your saved coaching answers permanently from your account?",
    deleted: "Saved questionnaire deleted.", deleteError: "Could not delete. Please try again.",
    unsaved: "Not saved yet", upToDate: "All changes saved", dirty: "You have changes not yet saved.",
    saveRequired: "Sign in before using private save. Copying remains available without an account.",
    returnToServices: "Explore sessions", contact: "Contact Holistic House",
    contactNote: "Copying does not submit a request or book a session. Do not send answers, drawings or test results through messengers or email. Use Contact only to agree a secure handoff, without private materials.",
    chooseSaved: "Load my saved version", chooseLocal: "Keep answers from before sign-in",
    accountConflict: "You already have a saved questionnaire. Choose which version to work with; nothing is overwritten automatically.",
    privacy: "Your draft is visible only to you until you deliberately copy or share it. Do not include medical emergencies here; seek qualified urgent help instead.",
  },
  ru: {
    sendEyebrow: "ЗАВЕРШЕНИЕ · ОТПРАВКА ЗАЯВКИ",
    sendTitle: "Запросить бесплатную письменную диагностику",
    sendPaidTitle: "Запросить личную коучинговую сессию",
    sendLead: "После отправки ответы и контакт автоматически сохраняются в защищённой CRM Holistic House для личного ответа Андрея. Повторно сохранять ничего не нужно.",
    sendOption: "Формат ответа",
    moreQuestions: "Добавить подробности · ещё {n} вопросов",
    lessQuestions: "Скрыть дополнительные вопросы",
    phoneInstead: "Оставить телефон вместо email",
    sendFree: "Бесплатно · €0",
    sendShort: "30 мин · €50",
    sendFull: "60 мин · €100",
    telegramLinked: "Ответы привяжутся к существующему подтверждённому диалогу Telegram в CRM. Email и телефон необязательны.",
    telegramMiniLinked: "Telegram подтверждён. Анкета будет привязана к существующему приватному диалогу.",
    telegramUnavailable: "Telegram не подтверждён для этой анкеты. Вернитесь в прежний диалог с ботом и отправьте /form для новой защищённой ссылки.",
    telegramChecking: "Проверяем соединение с Telegram…",
    sendEmail: "Email для ответа",
    sendPhone: "Телефон (необязателен, если указан email)",
    sendDisclosure: "Нажимая «Отправить ответы Андрею», вы передаёте ответы и контакт Андрею для одного личного ответа. Без рекламы и рассылок.",
    sendButton: "Отправить ответы Андрею",
    sendError: "Ответьте на три основных вопроса и укажите email или телефон для ответа.",
    sendFailure: "Не удалось подтвердить получение заявки. Попробуйте повторить: ответы сохранились на экране.",
    sendSuccess: "Ваша анкета и контакт получены. Номер заявки:",
    sendUpgrade: "Хотите обсудить вопрос лично? Запросите 30 минут (€50) или 60 минут (€100).",
    sendNext: "Андрей рассмотрит заявку. Это пока не подтверждённая запись, не оплата и не гарантия свободного времени.",
    saveOptional: "ДОПОЛНИТЕЛЬНО · ПРИВАТНАЯ КОПИЯ",
    eyebrow: "АВТОРСКАЯ КОУЧИНГ-АНКЕТА · HOLISTIC HOUSE",
    title: "Вопросы и ответы",
    lead: "Один пункт — один вопрос. Отвечайте в своём темпе.",
    labelTopic: "К какой теме относится ваш запрос?",
    yourName: "Как к вам обращаться? (необязательно)",
    location: "Город и страна (необязательно)",
    addQuestion: "Добавить вопрос", ownQuestions: "Что вы хотели бы спросить у коуча?",
    ownHint: "Перечислите конкретные вопросы. ОДИН самый важный укажите в отдельном поле выше.",
    questionPlaceholder: "Напишите свой вопрос",
    optional: "Необязательно", required: "Нужно для завершения", requiredLegend: "* Обязательные вопросы; остальные по желанию.", answerPlaceholder: "Ваш ответ…", note: "Это коучинговая рефлексия, а не психологический тест с баллами.",
    signedOut: "Заполняйте без входа. Google нужен только для приватного сохранения.",
    signedIn: "Приватная анкета · ответы видны только вам.",
    login: "Войти и сохранить приватно", signInError: "Вход через Google пока недоступен. Вы можете скопировать ответы.",
    loading: "Проверяем ваш личный кабинет…", unavailable: "Приватное сохранение недоступно. Можно заполнить анкету и скопировать ответы.",
    consent: "Сохранить ответы в зашифрованном виде в моём кабинете Holistic House. Коучу, в мессенджер и CRM они не отправляются.",
    temporary: "При входе через Google временная копия сохраняется только в этой вкладке браузера (до 15 минут).",
    draft: "Сохранить черновик", complete: "Завершить мою анкету",
    needsRequired: "Заполните три основных вопроса: ваш запрос, желаемый результат и один главный вопрос.",
    saved: "Черновик сохранён приватно. Коучу он не отправлен.",
    completed: "Анкета завершена и сохранена. Коучу она ещё не отправлена.",
    saveError: "Не удалось сохранить ответы. Повторите попытку или скопируйте их.",
    conflict: "Анкета изменилась в другой вкладке. Загрузите сохранённую версию перед изменениями.",
    copy: "Личная копия ответов", copied: "Создана личная копия. Храните частные материалы в кабинете.",
    copyFailed: "Браузер запретил автоматическое копирование. Скопируйте текст ниже вручную.",
    preview: "Ваша личная копия", questions: "Вопросы коучу",
    downloaded: "Экспортировать ответы", downloadName: "moya-coaching-anketa.txt",
    delete: "Удалить сохранённую анкету", deleteConfirm: "Безвозвратно удалить ваши сохранённые ответы из кабинета?",
    deleted: "Сохранённая анкета удалена.", deleteError: "Не удалось удалить. Повторите попытку.",
    unsaved: "Пока не сохранено", upToDate: "Все изменения сохранены", dirty: "Есть несохранённые изменения.",
    saveRequired: "Для приватного сохранения войдите в аккаунт. Без входа можно скопировать ответы.",
    returnToServices: "Посмотреть сессии", contact: "Написать в Holistic House",
    contactNote: "Копирование не отправляет заявку и не бронирует сессию. Не отправляйте ответы, рисунки и результаты тестов через мессенджеры или email. Через «Контакты» согласуйте защищённую передачу без частных материалов.",
    chooseSaved: "Загрузить из кабинета", chooseLocal: "Оставить ответы до входа",
    accountConflict: "В кабинете уже есть анкета. Выберите версию, с которой продолжите; автоматически ничего не перезапишется.",
    privacy: "Черновик видите только вы, пока сами не решите им поделиться. При неотложных состояниях обращайтесь за квалифицированной помощью.",
  },
  es: {
    sendEyebrow: "ÚLTIMO PASO · ENVÍA TU SOLICITUD",
    sendTitle: "Solicitar evaluación escrita gratuita",
    sendPaidTitle: "Solicitar una sesión personal de coaching",
    sendLead: "Al enviar tus respuestas, el formulario y tu contacto se guardan automáticamente en el CRM privado de Holistic House. No necesitas guardarlos otra vez.",
    sendOption: "Formato de respuesta",
    moreQuestions: "Añadir detalles · {n} preguntas opcionales",
    lessQuestions: "Ocultar preguntas opcionales",
    phoneInstead: "¿Prefieres dejar tu teléfono?",
    sendFree: "Gratis · €0",
    sendShort: "30 min · €50",
    sendFull: "60 min · €100",
    telegramLinked: "Las respuestas se vincularán a tu conversación verificada de Telegram. Correo y teléfono son opcionales.",
    telegramMiniLinked: "Telegram verificado. Las respuestas se añadirán al mismo chat privado.",
    telegramUnavailable: "Telegram no está verificado para este formulario. Vuelve al chat original con el bot y envía /form para obtener un enlace seguro nuevo.",
    telegramChecking: "Verificando tu cuenta de Telegram…",
    sendEmail: "Email de contacto",
    sendPhone: "Teléfono (opcional con email)",
    sendDisclosure: "Al pulsar «Enviar respuestas a Andrey», aceptas compartir el formulario y tu contacto solo para esta respuesta personal. Sin publicidad.",
    sendButton: "Enviar respuestas a Andrey",
    sendError: "Completa las tres preguntas esenciales e indica un email o teléfono para responderte.",
    sendFailure: "No se pudo confirmar el envío. Vuelve a intentarlo; tus respuestas siguen aquí.",
    sendSuccess: "Hemos recibido tu cuestionario y contacto. Referencia:",
    sendUpgrade: "¿Prefieres una sesión en vivo? Solicita 30 minutos (€50) o 60 minutos (€100).",
    sendNext: "Andrey revisará la solicitud. No confirma una cita, disponibilidad ni pago.",
    saveOptional: "OPCIONAL · GUARDAR COPIA PRIVADA",
    eyebrow: "FORMULARIO DE COACHING DEL AUTOR · HOLISTIC HOUSE",
    title: "Tus preguntas de coaching",
    lead: "Una pregunta por apartado. Responde a tu ritmo.",
    labelTopic: "¿De qué trata tu consulta?",
    yourName: "¿Cómo podemos llamarte? (opcional)",
    location: "Ciudad y país (opcional)",
    addQuestion: "Añadir otra pregunta", ownQuestions: "¿Qué deseas preguntar al coach?",
    ownHint: "Escribe preguntas concretas. Elige UNA pregunta prioritaria en el campo anterior.",
    questionPlaceholder: "Escribe tu pregunta aquí",
    optional: "Opcional", required: "Necesario para completar", requiredLegend: "* Preguntas esenciales; las demás son opcionales.", answerPlaceholder: "Tu respuesta…", note: "Son reflexiones de coaching, no una prueba psicológica puntuable.",
    signedOut: "Puedes responder sin iniciar sesión. Google solo es necesario para guardar.",
    signedIn: "Formulario privado · solo tú puedes ver las respuestas.",
    login: "Iniciar sesión para guardar", signInError: "Google no está disponible. Aún puedes copiar tus respuestas.",
    loading: "Comprobando tu cuenta privada…", unavailable: "No se puede guardar ahora. Puedes completar y copiar tus respuestas.",
    consent: "Guardar mis respuestas cifradas en mi cuenta de Holistic House. No se enviarán al coach, mensajería o CRM.",
    temporary: "Al iniciar sesión, una copia temporal queda solo en esta pestaña (máximo 15 minutos).",
    draft: "Guardar borrador privado", complete: "Completar mi formulario",
    needsRequired: "Completa las tres preguntas esenciales: situación, resultado deseado y una pregunta prioritaria.",
    saved: "Borrador guardado en privado. No se ha enviado al coach.",
    completed: "Formulario completado y guardado. No se ha enviado al coach.",
    saveError: "No se pudo guardar. Inténtalo de nuevo o copia tus respuestas.",
    conflict: "El formulario cambió en otra pestaña. Carga la versión guardada antes de editar.",
    copy: "Copiar para uso personal", copied: "Copia personal creada. Conserva los materiales privados en tu área privada.",
    copyFailed: "El navegador impidió copiar automáticamente. Selecciona y copia el texto de abajo.",
    preview: "Tu copia personal", questions: "Preguntas para el coach",
    downloaded: "Exportar respuestas", downloadName: "mis-preguntas-coaching.txt",
    delete: "Eliminar formulario guardado", deleteConfirm: "¿Eliminar definitivamente tus respuestas guardadas?",
    deleted: "Formulario guardado eliminado.", deleteError: "No se pudo eliminar. Inténtalo de nuevo.",
    unsaved: "No guardado", upToDate: "Todos los cambios guardados", dirty: "Hay cambios sin guardar.",
    saveRequired: "Inicia sesión para guardar en privado. Puedes copiar sin una cuenta.",
    returnToServices: "Explorar sesiones", contact: "Contactar Holistic House",
    contactNote: "Copiar no envía una solicitud ni reserva una cita. No envíes respuestas, dibujos ni resultados por mensajería o correo. Usa Contacto solo para acordar una entrega segura, sin materiales privados.",
    chooseSaved: "Cargar mi versión guardada", chooseLocal: "Conservar respuestas previas",
    accountConflict: "Ya tienes un formulario guardado. Elige con cuál seguir; no se sobrescribe automáticamente.",
    privacy: "Tu borrador es solo tuyo hasta que decidas compartirlo. Ante una urgencia médica, busca ayuda profesional.",
  },
} as const;

function normalise(value: Draft | null | undefined): Draft {
  if (!value) return blank();
  return {
    topic: COACHING_TOPICS.some(item => item.id === value.topic) ? value.topic : "personal",
    name: typeof value.name === "string" ? value.name : "",
    city: typeof value.city === "string" ? value.city : "",
    answers: value.answers && typeof value.answers === "object" && !Array.isArray(value.answers) ? value.answers : {},
    questions: Array.isArray(value.questions) && value.questions.length ? value.questions.slice(0, 8).map(value => typeof value === "string" ? value : "") : [""],
    status: value.status === "complete" ? "complete" : "draft",
  };
}
function hasSomeAnswers(draft: Draft) {
  return Boolean(draft.name || draft.city || Object.values(draft.answers).some(Boolean) || draft.questions.some(Boolean));
}
function formatAnswers(draft: Draft, locale: PublicLocale) {
  const lines = ["Holistic House — " + copy[locale].title, "", copy[locale].labelTopic + " " +
    (COACHING_TOPICS.find(topic => topic.id === draft.topic)?.label[locale] || ""), ""];
  if (draft.name.trim()) lines.push(copy[locale].yourName + ": " + draft.name.trim(), "");
  if (draft.city.trim()) lines.push(copy[locale].location + ": " + draft.city.trim(), "");
  for (const field of COACHING_FIELDS) {
    const value = draft.answers[field.id]?.trim();
    if (value) lines.push(field.label[locale], value, "");
  }
  const questions = draft.questions.map(question => question.trim()).filter(Boolean);
  if (questions.length) lines.push(copy[locale].ownQuestions, ...questions.map((question, index) => String(index + 1) + ". " + question), "");
  return lines.join("\n");
}

export function CoachingIntakeForm({ locale, initialPrivateCopyMode = false, initialExpressMode = false, initialCoachId = "mira", initialAnalysisAttempt = null }: { locale: PublicLocale; initialPrivateCopyMode?: boolean; initialExpressMode?: boolean; initialCoachId?: string; initialAnalysisAttempt?: string | null }) {
  const t = copy[locale];
  const [draft, setDraft] = useState<Draft>(blank);
  const [saved, setSaved] = useState<Saved | null>(null);
  const [auth, setAuth] = useState<"checking" | "guest" | "signed" | "error">("checking");
  const [consent, setConsent] = useState(false);
  // Only an explicit private-copy link opens the legacy personal-account tools.
  // Standard Telegram/public questionnaires have one CRM submission, not two save choices.
  const [privateCopyMode, setPrivateCopyMode] = useState(initialPrivateCopyMode);
  const [dirty, setDirty] = useState(false);
  const [collision, setCollision] = useState(false);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const [fallbackCopy, setFallbackCopy] = useState(false);
  const [replyContact, setReplyContact] = useState({ email: "", phone: "" });
  const [crmEmailConsent,setCrmEmailConsent]=useState(false);
  const [showMore, setShowMore] = useState(false);
  const [showPhone, setShowPhone] = useState(false);
  const [offerChoice, setOfferChoice] = useState<"free" | "short" | "full">("free");
  const [telegramHandoff, setTelegramHandoff] = useState<string | null>(null);
  const [telegramInitData, setTelegramInitData] = useState<string | null>(null);
  const [telegramStatus, setTelegramStatus] = useState<"none" | "checking" | "linked" | "unavailable">("none");
  const [telegramEntry, setTelegramEntry] = useState(false);
  const [leadBusy, setLeadBusy] = useState(false);
  const [leadError, setLeadError] = useState("");
  const [leadReceipt, setLeadReceipt] = useState("");
  const [expressStep, setExpressStep] = useState(-1);
  const [expressVoiceFinished,setExpressVoiceFinished] = useState(false);
  const [analysisSubmission,setAnalysisSubmission]=useState<{attemptId:string;revision:number;accountId:string}|null>(null);
  const expressCopy = EXPRESS_ANALYSIS_COPY[locale];
  const expressMode = initialExpressMode && !privateCopyMode && !telegramEntry && !telegramHandoff;
  const expressDone = expressStep > EXPRESS_ANALYSIS_FIELDS.length;
  const expressField = COACHING_FIELDS.find(field => field.id === EXPRESS_ANALYSIS_FIELDS[expressStep]);
  const leadAttempt = useRef<{ id: string; body: string; endpoint: string } | null>(null);
  const fallbackRef = useRef<HTMLTextAreaElement>(null);
  const fullText = useMemo(() => formatAnswers(draft, locale), [draft, locale]);
  const missing = COACHING_FIELDS.filter(field => field.required && !draft.answers[field.id]?.trim()).length;
  const visibleFields = COACHING_FIELDS.filter(field => expressMode ? EXPRESS_ANALYSIS_FIELDS.includes(field.id) : showMore || privateCopyMode || field.required);
  const filled = visibleFields.filter(field => Boolean(draft.answers[field.id]?.trim())).length;
  const total = visibleFields.length;
  const optionalCount = COACHING_FIELDS.filter(field => !field.required).length;
  const miniLinked=telegramStatus==="linked" && Boolean(telegramInitData);
  const freeDiagnosticLinked=Boolean(telegramHandoff?.startsWith('h2.'));

  useEffect(() => {
    // Read and erase the short-lived opaque bearer token from the URL fragment.
    // Never persist it in analytics, history, draft storage or query params.
    const url = new URL(window.location.href);
    const handoff = new URLSearchParams(url.hash.slice(1)).get("handoff");
    setTelegramEntry(url.searchParams.get("from") === "telegram");
    if (handoff && /^h(?:1\.[A-Za-z0-9_-]{120,1100}|2\.[A-Za-z0-9_-]{120,1200})$/.test(handoff)) {
      setTelegramHandoff(handoff);
      if(handoff.startsWith('h2.'))setOfferChoice('free');
    }
    if (handoff) {
      url.hash = "";
      window.history.replaceState(window.history.state, "", url.pathname + url.search);
    }
    let active = true;
    let restored: Draft | null = null;
    let privateCopyRequested = new URLSearchParams(window.location.search).get("private") === "1";
    // Only a public, allowlisted topic may cross this page link.
    setDraft(previous => hasSomeAnswers(previous) ? previous
      : { ...previous, topic: coachingIntakeEntryTopic(window.location.search) });
    try {
      const value = sessionStorage.getItem(key);
      sessionStorage.removeItem(key);
      if (value) {
        const parsed = JSON.parse(value);
        if (parsed.version === COACHING_INTAKE_VERSION && Number(parsed.expires) > Date.now()) {
          privateCopyRequested = privateCopyRequested || parsed.privateMode === true;
          restored = normalise(parsed.draft);
          setDraft(restored);
          setDirty(hasSomeAnswers(restored));
        }
      }
      const staged = parseDiagnosticStart(sessionStorage.getItem(DIAGNOSTIC_START_KEY), locale);
      if (staged) {
        setReplyContact({ email: staged.email, phone: staged.phone });
        if (staged.phone) setShowPhone(true);
        if (!restored) {
          restored = normalise({
            ...blank(), name: staged.name, topic: staged.topic,
            answers: staged.question ? { request: staged.question } : {},
          });
          setDraft(restored);
          setDirty(hasSomeAnswers(restored));
        }
      }
    } catch {
      // The private account remains the source of truth if browser storage is blocked.
    }
    setPrivateCopyMode(privateCopyRequested);
    if (privateCopyRequested) appFetch("coaching-intake").then((result: Saved) => {
      if (!active) return;
      setSaved(result);
      setAuth("signed");
      setConsent(Boolean(result.intake));
      if (result.intake && restored && hasSomeAnswers(restored)) {
        setCollision(true);
      } else if (result.intake) {
        setDraft(normalise(result.intake));
        setDirty(false);
      }
    }).catch((reason: { status?: number }) => {
      if (!active) return;
      setAuth(reason?.status === 401 ? "guest" : "error");
    });
    else setAuth("guest");
    const onSignOut = (event: MessageEvent) => {
      if (privateCopyRequested && event.data === "signed-out") {
        setSaved(null); setAuth("guest"); setDraft(blank()); setConsent(false); setDirty(false);
        setCollision(false); setNotice(""); setError("");
      }
    };
    let channel: BroadcastChannel | null = null;
    try { channel = new BroadcastChannel("hh-app-session"); channel.onmessage = onSignOut; } catch { /* unavailable */ }
    return () => { active = false; channel?.close(); };
  }, []);

  useEffect(() => {
    // Never trust a URL flag for identity. The server must verify raw Telegram
    // Mini App HMAC initData and the still-consented original CRM thread.
    let active = true;
    const url=new URL(window.location.href);
    const parameters=new URLSearchParams(url.hash.slice(1));
    const signed=(window as Window & {Telegram?:{WebApp?:{initData?:string}}})
      .Telegram?.WebApp?.initData || parameters.get("tgWebAppData");
    if(parameters.has("tgWebAppData")){
      url.hash="";
      window.history.replaceState(window.history.state,"",url.pathname+url.search);
    }
    if(!signed || parameters.has("handoff") ||
      url.searchParams.get("private")==="1")return;
    setTelegramStatus("checking");
    void fetch("/api/coaching-diagnostic/telegram", {
      method:"POST", credentials:"same-origin",
      headers:{"content-type":"application/json"},
      body:JSON.stringify({action:"context",initData:signed}),
    }).then(async response=>response.ok?response.json():null)
      .then(result=>{
        if(!active)return;
        if(result?.linked===true && COACHING_TOPICS.some(topic=>topic.id===result.topic)){
          setTelegramInitData(signed);
          setTelegramStatus("linked");
          setDraft(previous=>({...previous,topic:result.topic}));
        }else setTelegramStatus("unavailable");
      }).catch(()=>{if(active)setTelegramStatus("unavailable")});
    return ()=>{active=false};
  },[]);

  function edit(next: (draft: Draft) => Draft) {
    if (collision || busy) return;
    setDraft(previous => ({ ...next(previous), status: "draft" }));
    setDirty(true); setNotice(""); setError(""); setFallbackCopy(false);
  }
  function fieldChange(id: string, value: string) {
    edit(previous => ({ ...previous, answers: { ...previous.answers, [id]: value } }));
  }
  async function signIn() {
    if (busy) return;
    setBusy(true); setError(""); setNotice("");
    try {
      const result = await appFetch("auth/start", { locale, continueTo: "coaching-intake" });
      if (!result?.redirectUrl) throw new Error("SIGN_IN_UNAVAILABLE");
      try {
        sessionStorage.setItem(key, JSON.stringify({ version: COACHING_INTAKE_VERSION, expires: Date.now() + 15 * 60 * 1000, privateMode: true, draft }));
      } catch { /* browser storage may be disabled; no private data sent in OAuth URL */ }
      window.location.assign(result.redirectUrl);
    } catch {
      setError(t.signInError);
      setBusy(false);
    }
  }
  async function save(status: "draft" | "complete") {
    if (collision || busy) return;
    if (status === "complete" && missing) { setError(t.needsRequired); return; }
    if (!saved?.accountId) { setError(t.saveRequired); return; }
    if (!consent) { setError(t.consent); return; }
    setBusy(true); setError(""); setNotice("");
    try {
      const result: Saved = await appFetch("coaching-intake", {
        action: "save", revision: saved.revision, consent: true,
        topic: draft.topic, name: draft.name, city: draft.city,
        answers: draft.answers, questions: draft.questions, status,
      }, "POST", { accountId: saved.accountId });
      setSaved(result);
      setDraft(normalise(result.intake));
      setDirty(false);
      setNotice(status === "complete" ? t.completed : t.saved);
    } catch (reason: unknown) {
      const code = (reason as { code?: string })?.code;
      setError(code === "COACHING_REVISION_CONFLICT" ? t.conflict :
        code === "COACHING_REQUIRED_ANSWERS" ? t.needsRequired : t.saveError);
    } finally { setBusy(false); }
  }
  async function remove() {
    if (!saved?.intake || !saved.accountId || busy || !window.confirm(t.deleteConfirm)) return;
    setBusy(true); setError(""); setNotice("");
    try {
      const result: Saved = await appFetch("coaching-intake", {
        action: "delete", revision: saved.revision, confirmed: true,
      }, "POST", { accountId: saved.accountId });
      setSaved(result); setDraft(blank()); setDirty(false); setConsent(false);
      setNotice(t.deleted);
    } catch { setError(t.deleteError); } finally { setBusy(false); }
  }
  async function submitDiagnostic() {
    if (privateCopyMode || leadBusy || leadReceipt || busy || collision) return;
    if(telegramStatus==="checking"){setLeadError(t.telegramChecking);return;}
    if (websiteMessengerOnlyUi() && !miniLinked && !telegramHandoff) {
      setLeadError(t.telegramUnavailable);return;
    }
    if(telegramEntry && !miniLinked && !telegramHandoff){
      setLeadError(t.telegramUnavailable);return;
    }
    if(freeDiagnosticLinked&&replyContact.email.trim()&&
      (!/^[^\s@]{1,64}@[^\s@]{1,185}\.[A-Za-z]{2,24}$/.test(replyContact.email.trim())||!crmEmailConsent)){
      setLeadError(locale==='ru'
        ?'Укажите корректный email и подтвердите, что его можно сохранить для ответа в CRM.'
        :locale==='es'
          ?'Indica un correo válido y autoriza guardarlo en el CRM para responderte.'
          :'Enter a valid email and agree to save it in the CRM for your reply.');
      return;
    }
    if(missing || (!miniLinked && !replyContact.email.trim() && !replyContact.phone.trim() && !telegramHandoff)){
      setLeadError(t.sendError);return;
    }
    setLeadBusy(true); setLeadError("");
    let expiredFreeLink=false;
    try {
      if (!leadAttempt.current) {
        const id = window.crypto.randomUUID();
        const intake={operationId:id,locale,offer:offerChoice,
          topic:draft.topic,name:draft.name,city:draft.city,
          answers:draft.answers,questions:draft.questions};
        const endpoint=miniLinked?"/api/coaching-diagnostic/telegram"
          :freeDiagnosticLinked?"/api/coaching-diagnostic/telegram"
          :"/api/coaching-diagnostic";
        const payload=miniLinked
          ? {action:"submit",initData:telegramInitData,questionnaire:{...intake,confirmed:true}}
          : freeDiagnosticLinked
          ? {action:"submit",handoff:telegramHandoff,
             questionnaire:{...intake,offer:"free",confirmed:true,
               replyEmail:replyContact.email.trim(),
               replyEmailConsent:Boolean(replyContact.email.trim())&&crmEmailConsent}}
          : {...intake,contact:{displayName:draft.name,email:replyContact.email.trim(),phone:replyContact.phone.trim()},
             contactConsent:true,website:"",...(telegramHandoff?{handoff:telegramHandoff}:{})};
        // A lost response never changes the destination or creates a new lead.
        leadAttempt.current={id,endpoint,body:JSON.stringify(payload)};
      }
      const response = await fetch(leadAttempt.current.endpoint, {
        method: "POST", credentials: "same-origin",
        headers: { "content-type": "application/json" },
        body: leadAttempt.current.body,
      });
      const result = await response.json().catch(() => null);
      if(response.status===409&&freeDiagnosticLinked)expiredFreeLink=true;
      if (!response.ok || result?.saved !== true || !/^HH-[A-F0-9]{12}$/.test(result.referenceCode || "")) {
        // A rejected payload was never saved, so edits must get a fresh idempotency key.
        if (response.status === 400) leadAttempt.current = null;
        throw new Error("COACHING_ENQUIRY_NOT_CONFIRMED");
      }
      setLeadReceipt(result.referenceCode);
      try { sessionStorage.removeItem(DIAGNOSTIC_START_KEY); } catch { /* optional */ }
    } catch {
      // Retain the exact idempotency key and frozen payload across retries.
      // A lost response must not create a second coach request.
      setLeadError(expiredFreeLink
        ?locale==="ru"
          ?"Ссылка на анкету больше не действует. Вернитесь в чат Ali и отправьте /form — новая ссылка позволит повторить отправку."
          :locale==="es"
            ?"El enlace ha caducado. Vuelve al chat de Ali y envía /form para recibir uno nuevo."
            :"The form link has expired. Return to Ali in Telegram and send /form for a fresh link."
        :t.sendFailure);
    } finally { setLeadBusy(false); }
  }

  async function copyAnswers() {
    try {
      await navigator.clipboard.writeText(fullText);
      setNotice(t.copied); setError(""); setFallbackCopy(false);
    } catch {
      setFallbackCopy(true); setNotice(""); setError(t.copyFailed);
      window.requestAnimationFrame(() => fallbackRef.current?.select());
    }
  }
  function downloadAnswers() {
    const url = URL.createObjectURL(new Blob([fullText], { type: "text/plain;charset=utf-8" }));
    const element = document.createElement("a");
    element.href = url; element.download = t.downloadName; document.body.appendChild(element);
    element.click(); element.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  function loadSaved() {
    setDraft(normalise(saved?.intake)); setCollision(false); setDirty(false); setNotice(""); setError("");
  }
  function keepLocal() {
    setCollision(false); setDirty(true); setNotice(""); setError("");
  }

  // A verified V3 Telegram handoff renders the source-faithful Express Google
  // questionnaire; unrelated public forms, V2 Mini App and private drafts retain
  // the original questionnaire and authorization path.
  if(freeDiagnosticLinked&&telegramHandoff&&(locale==="ru"||locale==="en"))
    return <ExpressGoogleParityForm locale={locale} handoff={telegramHandoff}/>;

  if(expressMode&&analysisSubmission)return <ExpressAnalysisSubmissionPanel key={analysisSubmission.attemptId} locale={locale} {...analysisSubmission}/>;
  if(expressMode&&!expressVoiceFinished)return <ExpressAnalysisVoicePanel key={locale+':'+initialCoachId+':'+(initialAnalysisAttempt||'new')} locale={locale} personaId={initialCoachId} attemptId={initialAnalysisAttempt}
    onComplete={(_answers: Record<string,string>,scope: {attemptId:string;revision:number;accountId:string})=>{setAnalysisSubmission(scope);}}
    onTextFallback={()=>{setExpressStep(-1);setExpressVoiceFinished(true);}}/>;
  return <section className={styles.form} aria-labelledby="coaching-form-title" data-coaching-intake lang={locale}>
    <header className={styles.intro}>
      <div className={styles.introCopy}>
        <h2 id="coaching-form-title">{freeDiagnosticLinked
          ?locale==="ru"?"Экспресс-диагностика — анкета":locale==="es"?"Formulario de diagnóstico exprés":"Express Diagnostic Form"
          :expressMode?expressCopy.title:t.title}</h2>
        <p className={styles.lead}>{freeDiagnosticLinked
          ?locale==="ru"
            ?"Выберите одну ситуацию и ответьте на ключевые вопросы. Ответы останутся в защищённой CRM Holistic House и будут отмечены как полученные только после успешной отправки."
            :locale==="es"
              ?"Describe una situación y responde a las preguntas esenciales. Solo se confirmará la recepción tras guardar el formulario en el CRM protegido."
              :"Please describe one situation and answer the essential questions. Receipt is confirmed only after the answers are saved to your protected Holistic House CRM conversation."
          :expressMode?expressCopy.privacy:t.lead}</p>
        <p className={styles.education}><ShieldCheck size={15} aria-hidden="true" />{t.note}</p>
      </div>
      <div className={styles.stats} role="status" aria-live="polite">
        <span className={styles.count}><strong>{filled}</strong> / {total}</span>
        <span>{locale === "ru" ? "ответов" : locale === "es" ? "respuestas" : "answered"}</span>
        <div className={styles.progress} role="progressbar" aria-valuenow={filled} aria-valuemin={0} aria-valuemax={total} aria-label={locale === "ru" ? "Заполнено вопросов" : locale === "es" ? "Preguntas respondidas" : "Questions answered"}><span style={{ width: String(Math.round(filled / total * 100)) + "%" }} /></div>
      </div>
    </header>

    {privateCopyMode ? <div className={styles.authBar} data-coaching-private-copy>
      <LockKeyhole size={19} aria-hidden="true" />
      <div><p>{auth === "signed" ? t.signedIn : auth === "guest" ? t.signedOut : auth === "checking" ? t.loading : t.unavailable}</p>
        {auth === "guest" ? <small>{t.temporary}</small> : null}
      </div>
      {auth === "guest" ? <button type="button" disabled={busy} onClick={() => void signIn()} className={styles.login}>{t.login}<ArrowRight size={16} aria-hidden="true" /></button> : null}
    </div> : null}

    {privateCopyMode && collision ? <div role="alert" className={styles.conflict}>
      <p>{t.accountConflict}</p>
      <div><button type="button" onClick={loadSaved}>{t.chooseSaved}</button><button type="button" onClick={keepLocal}>{t.chooseLocal}</button></div>
    </div> : null}

    {expressMode && !expressDone && <section className={styles.group} data-express-analysis-step={expressStep}>
      <div className={styles.groupHeading}><div><h3>{expressStep < 0 ? expressCopy.title + " · " + expressCopy.duration : expressField ? expressCopy.questions[expressStep] : expressCopy.review}</h3></div></div>
      <div className={styles.fieldRow}>
        {expressStep < 0 ? <p>{expressCopy.intro}</p> : expressField ? <label>{expressCopy.questions[expressStep]}<textarea value={draft.answers[expressField.id] || ""} maxLength={expressField.max} rows={4} disabled={collision || busy} onChange={event => fieldChange(expressField.id,event.target.value)} /></label> : <>
          {EXPRESS_ANALYSIS_FIELDS.map((id,index) => <div key={id}><strong>{expressCopy.questions[index]}</strong><p>{draft.answers[id] || "—"}</p></div>)}
          <p>{expressCopy.drawing}</p>
        </>}
        <div className={styles.actions}>
          {expressStep >= 0 && <button type="button" className={styles.saveDraft} onClick={()=>setExpressStep(step=>step-1)}>{expressCopy.back}</button>}
          <button type="button" className={styles.primary} disabled={collision||busy||Boolean(expressField?.required&&!draft.answers[expressField.id]?.trim())} onClick={()=>setExpressStep(step=>step+1)}>{expressStep < 0 ? expressCopy.begin : expressField ? (!expressField.required&&!draft.answers[expressField.id]?.trim()?expressCopy.skip:expressCopy.next) : expressCopy.finish}<ArrowRight size={17} aria-hidden="true"/></button>
        </div>
      </div>
    </section>}
    {(!expressMode || expressDone) && <div className={styles.basic}>
      <label>{t.labelTopic}
        <select value={draft.topic} disabled={collision || busy || miniLinked} onChange={event => edit(previous => ({ ...previous, topic: event.target.value }))}>
          {COACHING_TOPICS.map(topic => <option key={topic.id} value={topic.id}>{topic.label[locale]}</option>)}
        </select>
      </label>
      {(showMore || privateCopyMode) ? <label>{t.yourName}
        <input value={draft.name} disabled={collision || busy} onChange={event => edit(previous => ({ ...previous, name: event.target.value }))} maxLength={120} autoComplete="nickname" />
      </label> : null}
      {(showMore || privateCopyMode) ? <label>{t.location}
        <input value={draft.city} disabled={collision || busy} onChange={event => edit(previous => ({ ...previous, city: event.target.value }))} maxLength={150} autoComplete="address-level2" />
      </label> : null}
    </div>

    }
    {!expressMode && <>
    <p className={styles.requiredLegend}>{t.requiredLegend}</p>
    {!privateCopyMode ? <button type="button" className={styles.moreToggle} aria-expanded={showMore}
      disabled={collision || busy} onClick={() => setShowMore(value => !value)}>
      {showMore ? t.lessQuestions : t.moreQuestions.replace("{n}", String(optionalCount))}
      <span aria-hidden="true">{showMore ? "−" : "+"}</span>
    </button> : null}
    {COACHING_GROUPS.filter(group => showMore || privateCopyMode || COACHING_FIELDS.some(field => field.group === group.id && field.required)).map((group, groupIndex) => <section key={group.id} className={styles.group} aria-labelledby={"coaching-" + group.id}>
      <div className={styles.groupHeading}><span className={styles.number}>{String(groupIndex + 1).padStart(2, "0")}</span>
        <div><h3 id={"coaching-" + group.id}>{group.title[locale]}</h3><p>{group.hint[locale]}</p></div>
        <span className={styles.groupCount}>{COACHING_FIELDS.filter(field => field.group === group.id && (showMore || privateCopyMode || field.required) && draft.answers[field.id]?.trim()).length}/{COACHING_FIELDS.filter(field => field.group === group.id && (showMore || privateCopyMode || field.required)).length}</span>
      </div>
      <ol className={styles.fields} start={COACHING_FIELDS.findIndex(item => item.group === group.id) + 1}>
        {COACHING_FIELDS.filter(field => field.group === group.id && (showMore || privateCopyMode || field.required)).map(field => <li key={field.id} className={styles.fieldRow} data-coaching-question={field.id}>
          <label htmlFor={"coaching-field-" + field.id} className={styles.questionLabel}>
            <span className={styles.ordinal} aria-hidden="true">{String(COACHING_FIELDS.findIndex(item => item.id === field.id) + 1).padStart(2, "0")}</span>
            <span>{field.label[locale]} {field.required ? <em title={t.required}>*</em> : null}</span>
          </label>
          <textarea
            id={"coaching-field-" + field.id}
            value={draft.answers[field.id] || ""} disabled={collision || busy}
            onChange={event => fieldChange(field.id, event.target.value)}
            rows={2} maxLength={field.max}
            placeholder={t.answerPlaceholder}
            aria-required={field.required}
          />
        </li>)}
      </ol>
      {(showMore || privateCopyMode) && group.id === "session" ? <div className={styles.ownQuestions}>
        <div className={styles.ownHeader}><div><h4>{t.ownQuestions}</h4><p>{t.ownHint}</p></div>
          <button type="button" disabled={collision || busy || draft.questions.length >= 8} onClick={() => edit(previous => ({ ...previous, questions: [...previous.questions, ""] }))}>
            <Plus size={16} aria-hidden="true" />{t.addQuestion}
          </button>
        </div>
        {draft.questions.map((question, index) => <div className={styles.questionRow} key={index} data-extra-question={index + 1}>
          <label htmlFor={"coaching-question-" + index}>{index + 1}</label>
          <textarea id={"coaching-question-" + index} rows={2} maxLength={600} value={question} disabled={collision || busy}
            placeholder={t.questionPlaceholder} onChange={event => edit(previous => ({ ...previous, questions: previous.questions.map((item, i) => i === index ? event.target.value : item) }))} />
          <button type="button" className={styles.removeQuestion} aria-label={locale === "ru" ? "Удалить вопрос" : locale === "es" ? "Eliminar pregunta" : "Remove question"} disabled={collision || busy || draft.questions.length <= 1} onClick={() => edit(previous => ({ ...previous, questions: previous.questions.filter((_, i) => i !== index) }))}><Trash2 size={17} /></button>
        </div>)}
      </div> : null}
    </section>)}

    </>}
    {expressMode && expressDone && !leadReceipt && <div className={styles.actions}><button type="button" className={styles.saveDraft} disabled={leadBusy} onClick={()=>setExpressStep(EXPRESS_ANALYSIS_FIELDS.length)}>{expressCopy.back}</button></div>}
    {(!expressMode || expressDone) && <section className={styles.finish} aria-label={locale === "ru" ? "Сохранение анкеты" : locale === "es" ? "Guardar formulario" : "Save questionnaire"}>
      {!privateCopyMode ? <div className={styles.requestBox} data-coaching-request>
        <p className={styles.requestEyebrow}>{t.sendEyebrow}</p>
        <h3>{offerChoice === "free" ? t.sendTitle : t.sendPaidTitle}</h3>
        <p className={styles.requestLead}>{miniLinked?t.telegramMiniLinked:freeDiagnosticLinked?t.telegramLinked:t.sendLead}</p>
        {leadReceipt ? <div className={styles.requestSuccess} data-coaching-enquiry-saved role="status">
          <Check size={18} aria-hidden="true" /><div><strong>{t.sendSuccess} {leadReceipt}</strong><p>{t.sendNext}</p></div>
          {offerChoice === "free" && !freeDiagnosticLinked ? <Link className={styles.requestUpgrade} href={"/" + locale + "/holistic-support#personal-insights-master"} prefetch={false}>
            {t.sendUpgrade}<ArrowRight size={17} aria-hidden="true" />
          </Link> : null}
        </div> : <>
          <fieldset className={styles.choiceFieldset} disabled={leadBusy || busy || collision}>
            <legend>{t.sendOption}</legend>
            <div className={styles.choiceGrid}>
              {(["free", "short", "full"] as const).filter(option=>(!freeDiagnosticLinked&&!expressMode)||option==='free').map(option => <label key={option} data-selected={offerChoice === option}>
                <input type="radio" name="coaching-service-request" checked={offerChoice === option}
                  onChange={() => { setOfferChoice(option); setLeadError(""); }} />
                <span>{option === "free" ? t.sendFree : option === "short" ? t.sendShort : t.sendFull}</span>
              </label>)}
            </div>
          </fieldset>
          {miniLinked ? <p className={styles.requestFootnote} role="status">{t.telegramMiniLinked}</p>
            : telegramHandoff ? <p className={styles.requestFootnote}>{t.telegramLinked}</p> : null}
          {freeDiagnosticLinked ? <div className={styles.replyFields} data-free-diagnostic-reply-email>
             <label htmlFor="hh-free-reply-email">
               {locale==="ru"?"Email для ответа специалиста (по желанию)":
                 locale==="es"?"Email para recibir respuesta (opcional)":
                 "Email for a reply from the practitioner (optional)"}
               <input id="hh-free-reply-email" type="email" autoComplete="email" maxLength={254}
                 value={replyContact.email} disabled={leadBusy||busy||collision||Boolean(leadAttempt.current)}
                 placeholder="you@example.com"
                 onChange={event=>{setReplyContact(p=>({...p,email:event.target.value}));setLeadError("");}}/>
             </label>
             {replyContact.email.trim() ? <label className={styles.requestDisclosure}>
               <input type="checkbox" checked={crmEmailConsent}
                 disabled={leadBusy||busy||collision||Boolean(leadAttempt.current)}
                 onChange={event=>setCrmEmailConsent(event.target.checked)}/>
               <span>{locale==="ru"
                 ?"Согласен сохранить мой email вместе с анкетой в защищённой CRM для личного ответа. Это не согласие на рассылку."
                 :locale==="es"
                   ?"Acepto guardar mi email con el formulario en el CRM privado para una respuesta personal. No autorizo marketing."
                   :"I agree to save my email with this form in the protected CRM for a personal reply. This is not marketing consent."}</span>
             </label> : null}
           </div> : null}
           {telegramStatus==="checking" ? <p role="status">{t.telegramChecking}</p> : null}
          {telegramEntry && !miniLinked && !telegramHandoff && telegramStatus!=="checking"
            ? <p className={styles.requestError} role="alert">{t.telegramUnavailable}</p> : null}
          {websiteMessengerOnlyUi() && !miniLinked && !telegramHandoff
            ? <MandatoryMessengerActions locale={locale}
                label={locale==="ru"?"Подтвердите мессенджер":locale==="es"?"Verifica tu mensajería":"Verify your messenger"}
                telegramUrl={expressMode?analysisDrawingMessengerLinks(locale).telegram:"https://t.me/holistichouse_bot?start=hhreview_"+locale}
                whatsappUrl={expressMode?analysisDrawingMessengerLinks(locale).whatsapp:"https://wa.me/14376066502?text="+encodeURIComponent("Holistic House: please contact me about a written situation review.")}/> : null}
          {!miniLinked && !telegramHandoff && !telegramEntry && !websiteMessengerOnlyUi() ? <div className={styles.replyFields}>
            <label>{t.sendEmail}<input type="email" autoComplete="email" maxLength={254}
              disabled={leadBusy || busy || collision} value={replyContact.email}
              onChange={event => { setReplyContact(value => ({ ...value, email: event.target.value })); setLeadError(""); }} /></label>
            {(showPhone || Boolean(replyContact.phone)) ? <label>{t.sendPhone}<input type="tel" autoComplete="tel" maxLength={28}
              disabled={leadBusy || busy || collision} value={replyContact.phone}
              onChange={event => { setReplyContact(value => ({ ...value, phone: event.target.value })); setLeadError(""); }} /></label>
              : <button type="button" className={styles.phoneInstead} disabled={leadBusy || busy || collision}
                  onClick={() => setShowPhone(true)}>{t.phoneInstead}</button>}
          </div> : null}
          <p className={styles.requestDisclosure}>{t.sendDisclosure}</p>
          {leadError ? <p className={styles.requestError} role="alert">{leadError}</p> : null}
          <button className={styles.sendButton} type="button" disabled={leadBusy || busy || collision || missing > 0 ||
            (websiteMessengerOnlyUi() && !miniLinked && !telegramHandoff) ||
            (!miniLinked && !replyContact.email.trim() && !replyContact.phone.trim() && !telegramHandoff) ||
            (telegramEntry && !miniLinked && !telegramHandoff) || telegramStatus==="checking"} onClick={() => void submitDiagnostic()}>
            {leadBusy ? "…" : t.sendButton}<ArrowRight size={17} aria-hidden="true" />
          </button>
          <p className={styles.requestFootnote}>{t.sendNext}</p>
        </>}
      </div> : null}
      {privateCopyMode ? <>
      <p className={styles.requestEyebrow}>{t.saveOptional}</p>
      <div className={styles.saveStatus}><ShieldCheck size={19} aria-hidden="true" />{dirty ? t.dirty : saved?.intake ? t.upToDate : t.unsaved}</div>
      {auth === "signed" ? <label className={styles.consent}>
        <input type="checkbox" checked={consent} disabled={busy || collision} onChange={event => setConsent(event.target.checked)} />
        <span>{t.consent}</span>
      </label> : null}
      {error ? <p className={styles.error} role="alert">{error}</p> : null}
      {notice ? <p className={styles.success} role="status"><Check size={16} aria-hidden="true" />{notice}</p> : null}
      <div className={styles.actions}>
        {auth === "signed"
          ? <>
            <button type="button" disabled={busy || collision || !consent} className={styles.saveDraft} onClick={() => void save("draft")}>{t.draft}</button>
            <button type="button" disabled={busy || collision || !consent || missing > 0} className={styles.primary} onClick={() => void save("complete")}>{t.complete}<ArrowRight size={17} aria-hidden="true" /></button>
          </>
          : <button type="button" className={styles.saveDraft} disabled={busy} onClick={() => void signIn()}>{t.login}</button>}
        <button type="button" className={styles.copy} onClick={() => void copyAnswers()}><ClipboardCopy size={17} aria-hidden="true" />{t.copy}</button>
        <button type="button" className={styles.export} onClick={downloadAnswers}>{t.downloaded}</button>
      </div>
      {fallbackCopy ? <label className={styles.fallback}>{t.preview}<textarea ref={fallbackRef} readOnly rows={7} value={fullText} onFocus={event => event.target.select()} /></label> : null}
      <div className={styles.links}><Link href={"/" + locale + "/services"} prefetch={false}>{t.returnToServices}<ArrowRight size={15} aria-hidden="true" /></Link>
        <Link href={"/" + locale + "/contact"} prefetch={false}>{t.contact}<ArrowRight size={15} aria-hidden="true" /></Link></div>
      <p className={styles.small}>{t.contactNote}</p>
      <p className={styles.small}>{t.privacy}</p>
      {saved?.intake && auth === "signed" ? <button className={styles.delete} type="button" disabled={busy || collision} onClick={() => void remove()}><Trash2 size={15} aria-hidden="true" />{t.delete}</button> : null}
      </> : null}
    </section>}
  </section>;
}
