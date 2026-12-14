// Shared on-device topic matching for public question forms.
export const ideaTopics = Object.freeze(["relationships", "stress", "resources", "work", "direction"]);

const stems = {
  relationships: ["отношен", "расстав", "развод", "муж", "жен", "ссор", "любов", "любв", "любл", "близост", "партнер", "партнерш", "семь", "супруг", "довер", "конфликт", "друж", "одиноч", "relationship", "love", "partner", "family", "marriage", "friend", "conflict", "trust", "relacion", "amor", "pareja", "familia", "amistad", "conflicto", "soledad"],
  stress: ["тревог", "тревож", "страш", "бою", "волн", "страх", "паник", "боюс", "стыд", "стыж", "стресс", "нерв", "напряж", "беспокой", "неуверен", "anxiet", "anxious", "afraid", "worried", "stress", "fear", "panic", "asham", "worri", "nervous", "ansiedad", "estres", "miedo", "panico", "verguenz", "preocup"],
  resources: ["ресурс", "отдых", "высп", "энерг", "устал", "выгор", "истощ", "переутом", "сон", "сплю", "сил", "восстанов", "energy", "burnout", "exhaust", "fatigu", "sleep", "tired", "resource", "energia", "agotad", "cansad", "descans", "sueno"],
  work: ["работ", "карьер", "бизнес", "проект", "доход", "деньг", "финанс", "клиент", "предприним", "зарплат", "job", "work", "career", "business", "money", "financ", "income", "client", "project", "trabaj", "carrera", "negocio", "dinero", "ingreso", "proyecto", "empleo"],
  direction: ["выбор", "выбрат", "выбир", "перемен", "решен", "смысл", "будущ", "цель", "путь", "направлен", "изменен", "призван", "choice", "decis", "purpose", "future", "direction", "change", "meaning", "goal", "decision", "proposito", "sentido", "futuro", "direccion", "cambio", "decision", "meta"],
};

export function tokensFor(text) {
  return String(text ?? "").slice(0, 500).toLocaleLowerCase().normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "").replace(/ё/g, "е").match(/[\p{L}\p{N}]+/gu) ?? [];
}

export function matchIdeasTopic(question) {
  const tokens = tokensFor(question);
  let topic = "direction";
  let score = 0;
  for (const candidate of ideaTopics) {
    // Count different matched words, not repeated usage of the same word.
    const count = new Set(tokens.filter(token => stems[candidate].some(stem => token.startsWith(stem)))).size;
    if (count > score) { score = count; topic = candidate; }
  }
  return { topic, matched: score > 0 };
}
