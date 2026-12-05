// Presentation only: keep the immutable archive, Russian editorial texts and
// later English adaptations unchanged. A display token is consumed by the two
// library components; it never leaves the raw reading API.
export const SUN_TZU_PLACEHOLDER = "__HH_SUN_TZU_STRATEGY__";
export function prepareDaoReadingForSunTzu(text) {
  const input = String(text ?? "");
  if (!input.trim()) return SUN_TZU_PLACEHOLDER;
  if (input.includes(SUN_TZU_PLACEHOLDER)) return input;
  const legacy = /(?:📜 Императорская стратегия в духе Сунь-цзы[^\n]*|📖 (?:Сунь-Цзы — стратегия[^\n]*|Стратегия в духе Сунь-цзы[^\n]*))[\s\S]*?(?=\n\s*(?:🧠 Смысл:|🧬 Психотерапевтический смысл:|🪞 Аффирмации:))/iu;
  if (legacy.test(input)) return input.replace(legacy, "\n\n" + SUN_TZU_PLACEHOLDER + "\n\n");
  return input + "\n\n" + SUN_TZU_PLACEHOLDER;
}
