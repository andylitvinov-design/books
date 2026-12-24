import { validateIntelligenceRequest } from './intelligence-request.mjs';
import { inspectIntelligenceRisk } from './intelligence-risk.mjs';
import { reasonAcrossMeditations } from './client-reasoning-bridge.mjs';
import { CLIENT_REASONING_VERSION } from './client-reasoning-core.mjs';
import { rankPracticeAssessments, reviewedPracticeVideos } from './practice-library-sources.mjs';

const copy = {
  en: { reason: 'Matches the topic you selected.', urgent: 'If you may be in danger, contact local emergency services or a qualified crisis service now. This service is not monitored in real time.', preflight: 'Answer both safety questions before receiving a suggestion.', unavailable: 'Suggestions are temporarily unavailable.', limitation: 'Your answers are not a clinical assessment.' },
  ru: { reason: 'Соответствует выбранной вами теме.', urgent: 'Если вам угрожает опасность, немедленно обратитесь в местную экстренную или кризисную службу. Этот сервис не отслеживается в реальном времени.', preflight: 'Ответьте на оба вопроса о безопасности, чтобы получить рекомендацию.', unavailable: 'Рекомендации временно недоступны.', limitation: 'Ваши ответы не являются клинической оценкой.' },
  es: { reason: 'Coincide con el tema que elegiste.', urgent: 'Si puedes estar en peligro, contacta ahora con los servicios locales de emergencia o de crisis. Este servicio no se supervisa en tiempo real.', preflight: 'Responde a las dos preguntas de seguridad antes de recibir una sugerencia.', unavailable: 'Las sugerencias no están disponibles temporalmente.', limitation: 'Tus respuestas no constituyen una evaluación clínica.' },
};

async function loadExistingAssessments(locale) {
  const { buildExplorerEntries } = await import('../assessments/test-explorer.js');
  return buildExplorerEntries({ locale, audience: 'account' });
}

// This is a navigation recommendation only. No practice starts, no test plan
// is created, and no private results or profile are read.
async function planPracticeLibrary(request, safety, base, messages, { loadCatalog, loadAssessments }) {
  const intent = request.intent;
  if (request.clientAction === 'decline') return { ...base, status: 'no_match', explanation: messages.unavailable };
  if (!intent.selectedTopics?.length) return { ...base, status: 'clarify', explanation: messages.unavailable };
  const actions = [], seen = new Set();
  const dismissedIds = request.session?.dismissedIds || [];
  let failed = false;
  for (const format of [...new Set(intent.formats)]) {
    try {
      if (format === 'test') {
        const entries = await loadAssessments(intent.language);
        for (const item of rankPracticeAssessments(entries, intent, dismissedIds)) {
          if (!seen.has(item.id)) { seen.add(item.id); actions.push({ ...item, reasons: [messages.reason] }); }
        }
      } else if (format === 'video' && request.surface === 'coaching') {
        if (typeof loadCatalog !== 'function') { failed = true; continue; }
        const catalog = await loadCatalog(intent.language);
        const videos = reviewedPracticeVideos(catalog?.videos, intent);
        const result = reasonAcrossMeditations({ intent, safety, videos, publishedSourceIds: [], feedback: { dismissedIds }, limit: 3 });
        if (result.status === 'safety_handoff') return { ...base, status: 'safety_handoff', explanation: messages.urgent };
        for (const item of result.suggestions || []) {
          const source = videos.find(v => item.id === 'youtube:' + v.youtube_id);
          if (!source || seen.has(item.id)) continue;
          seen.add(item.id);
          actions.push({ id: item.id, kind: 'video', title: item.title, href: item.href, resourceId: source.youtube_id, resourceVersion: source.content_checked_at, audioLanguage: source.audio_language, durationSeconds: source.duration_verified_seconds, durationKind: 'verified', reasons: [messages.reason], requiresUserConfirmation: true });
        }
      }
    } catch { failed = true; }
  }
  const safe = actions.filter(item => inspectIntelligenceRisk({ language: intent.language, goalText: item.title }).status !== 'urgent').slice(0, 3);
  if (!safe.length) return { ...base, status: failed ? 'unavailable' : 'no_match', explanation: messages.unavailable };
  return { ...base, status: 'recommend', primary: safe[0], alternatives: safe.slice(1), explanation: messages.reason };
}

// The route owns authentication, same-origin and request-size enforcement.
// No profile is read here; the loader must be the server's public catalog.
export async function planIntelligenceRequest(input, { loadCatalog, loadAssessments = loadExistingAssessments } = {}) {
  const request = validateIntelligenceRequest(input);
  const messages = copy[request.intent.language];
  const safety = inspectIntelligenceRisk(request.intent, request.preflight);
  const base = { decisionId: globalThis.crypto.randomUUID(), policyVersion: CLIENT_REASONING_VERSION,
    alternatives: [], limitations: [messages.limitation], feedbackRecording: 'session_only' };
  if (safety.status === 'urgent') return { ...base, status: 'safety_handoff', explanation: messages.urgent };
  if (safety.status !== 'clear') return { ...base, status: 'unavailable', explanation: messages.preflight };
  // The existing route already authenticates the caller. New explicit test and
  // coaching-video modes reuse that gate, without another API or provider call.
  const formats = request.intent.formats || [];
  if (request.surface === 'coaching' && formats.some(x => x === 'test' || x === 'video') ||
      request.surface === 'cabinet' && formats.includes('test') && !formats.includes('video')) {
    return planPracticeLibrary(request, safety, base, messages, { loadCatalog, loadAssessments });
  }
  if (typeof loadCatalog !== 'function') return { ...base, status: 'unavailable', explanation: messages.unavailable };
  try {
    const catalog = await loadCatalog(request.intent.language);
    const result = reasonAcrossMeditations({ intent: request.intent, safety,
      videos: catalog?.videos, publishedSourceIds: catalog?.publishedSourceIds,
      feedback: { dismissedIds: request.session?.dismissedIds }, limit: 3 });
    const toAction = item => ({ id: item.id, kind: item.kind, title: item.title, href: item.href,
      audioLanguage: request.intent.audioLanguage || request.intent.language,
      reasons: [messages.reason], requiresUserConfirmation: true });
    if (result.status === 'recommend') {
      // Check untrusted source titles again before returning them. A cue in a
      // title is not evidence about the client; discard the item, not escalate.
      const safe = result.suggestions.filter(item =>
        inspectIntelligenceRisk({ language: request.intent.language, goalText: item.title }).status !== 'urgent');
      if (!safe.length) return { ...base, status: 'no_match', explanation: messages.unavailable };
      return { ...base, status: 'recommend', primary: toAction(safe[0]),
        alternatives: safe.slice(1, 3).map(toAction), explanation: messages.reason };
    }
    if (result.status === 'clarify' || result.status === 'no_match') return { ...base,
      status: result.status, question: result.question, explanation: result.question?.text || messages.unavailable };
    if (result.status === 'safety_handoff') return { ...base, status: 'safety_handoff', explanation: messages.urgent };
    return { ...base, status: 'unavailable', explanation: messages.unavailable };
  } catch {
    return { ...base, status: 'unavailable', explanation: messages.unavailable };
  }
}
