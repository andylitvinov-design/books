import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import ts from "typescript";

const read = path => readFileSync(new URL("../" + path, import.meta.url), "utf8");
const ui = read("components/holistic-support-mobile.tsx");
const css = read("components/holistic-support-mobile.module.css");
const manifest = read("data/academy/holistic-support-meditations.ts");
const mobilePage = read("app/[locale]/holistic-support/mobile/page.tsx");

test("four canonical content directions and All share one source-backed mobile player across EN/RU/ES", () => {
  const chooser = ui.indexOf("data-support-meditation-category-switcher");
  const player = ui.indexOf('id="support-meditation-player"');
  const thumbnails = ui.indexOf('id="support-meditation-gallery"');
  assert.ok(chooser > 0 && player > chooser && thumbnails > player);
  assert.match(ui,/meditationCategoryOptions\.map/);
  assert.match(ui,/meditationCategory === id/);
  assert.match(ui,/aria-controls="meditation-category-options"/);
  assert.match(ui,/data-support-meditation-categories-next/);
  for (const id of ["goals-money","love-relationships","energy-confidence","stress-anxiety","all"]) {
    assert.match(ui,new RegExp('id: "'+id+'"'),id+" category");
    assert.ok(css.includes('.meditationCategoryCard[data-category="'+id+'"]'));
  }
  for (const label of ["Деньги и развитие","Любовь и отношения","Энергия и уверенность","Стресс и тревога","Все записи",
    "Goals & development","Love & relationships","Energy & confidence","Stress & anxiety","All recordings",
    "Metas y desarrollo","Amor y relaciones","Energía y confianza","Estrés y ansiedad","Todas las grabaciones"]) {
    assert.ok(ui.includes(label),"missing label "+label);
  }
  // Keep source-backed legacy video tags under the canonical content directions.
  assert.match(ui,/const meditationCategoryTopics: Partial<Record<MeditationCategory, readonly MeditationTopic\[\]>>/);
  // Verify each old-recording tag maps to its specific new content direction.
  assert.match(ui,/"goals-money": \["business"\]/);
  assert.match(ui,/"love-relationships": \["love"\]/);
  assert.match(ui,/"energy-confidence": \["energy", "health"\]/);
  assert.match(ui,/"stress-anxiety": \["health"\]/);
  assert.match(ui,/const categoryFiltered = choice !== "meditation" \|\| meditationCategory === "all" \? filtered/);
  assert.match(ui,/\.some\(topic => video\.topics\.includes\(topic\)\)/);
  assert.ok(!css.includes('.meditationCategoryCard[data-category="meaning"]'),
    "retired category styling must not override the canonical content directions");
  const start = ui.indexOf("const chooseMeditationCategory = (value: MeditationCategory) => {");
  const end = ui.indexOf("const scrollMeditationCategories = ", start);
  assert.ok(start > 0 && end > start, "real meditation-category handler is present");
  const handler = ui.slice(start,end);
  assert.match(handler,/setTheme\("all"\); setProgram\("all"\); setMaster\("all"\); setSelectedId\(null\); setPlaying\(false\)/,
    "category switch resets playback and source filters");
  assert.doesNotMatch(handler,/setGoalSelection\(null\)/,
    "switching original videos must retain the accepted goal, currency, amounts and format choices");
  assert.match(ui,/const meditationCategory: MeditationCategory = meditationCategoryOverride \?\? "all"/,
    "initial catalogue stays complete until a user explicitly selects a topic");
  assert.match(ui,/if \(goalMatch && choice === "meditation"\)/,
    "an accepted personal goal still ranks the full published catalogue");
  assert.match(ui,/if \(suggested && choice === "meditation"\)/,
    "check-in recommendations still rank full source-backed recordings");
  assert.equal((ui.match(/<iframe\b/g)||[]).length,1,"only the canonical video player");
  assert.match(ui,/youtube-nocookie\.com\/embed/);
});
test("full source-backed catalogue follows four featured posters without a second player", () => {
  const featured = ui.indexOf("data-support-video={video.id}");
  const feed = ui.indexOf("data-support-meditation-feed aria-labelledby=",featured);
  const original = ui.indexOf("data-support-video-source",feed);
  assert.ok(featured > 0 && feed > featured && original > feed);
  assert.match(ui,/const catalogVideos = useMemo/);
  assert.match(ui,/const relevantVideos = choice === "pump" && program !== "all" \? catalogVideos : catalogVideos\.slice\(0, 4\)/);
  assert.match(ui,/const selected = catalogVideos\.find\(video => video\.id === selectedId\) \?\? catalogVideos\[0\]/);
  assert.match(ui,/catalogVideos\.map\(video => <li key=\{video\.id\}>/);
  assert.match(ui,/data-support-meditation-feed-item=\{video\.id\}/);
  assert.match(ui,/video\.sourceLanguage === "ru" \? t\.feedAudioRu : t\.feedAudioEn/);
  assert.match(ui,/video\.description \|\| t\.feedFallback/);
  assert.match(ui,/pickVideo\(video\.id\); scrollToSupport\("support-meditation-player"\)/);
  assert.match(ui,/data-selected-video=\{selected\?\.id \?\? ""\}/);
  assert.match(ui,/data-support-fullscreen-selected/);
  assert.match(ui,/encodeURIComponent\(selected\.id\)/);
  assert.match(ui,/meditations\?video=/);
  assert.match(css,/\.meditationCategoryRail \{[^}]*overflow-x: auto/);
  assert.match(css,/scroll-snap-type: x mandatory/);
  assert.match(css,/\.videoFeedItem \{[^}]*grid-template-columns:/);
  assert.match(css,/\.videoFeedList \{[^}]*display: grid/);
  assert.match(css,/-webkit-line-clamp: 3/);
  assert.match(ui,/data-support-mystery-courses/);
  assert.match(ui,/TaoistTalismanCatalog/);
  assert.match(ui,/HolisticSupportInlineGuide/);
});
test("all descriptions and source IDs remain editorial/verified; no fabricated clips", () => {
  assert.match(manifest,/const originalRuDescriptions = \[/);
  assert.match(manifest,/description: originalRuDescriptions\[index\]/);
  assert.match(manifest,/description: englishSun\.description/);
  assert.match(mobilePage,/const russianMeditationDescriptions: Record<string, string>/);
  assert.match(mobilePage,/const spanishMeditationDescriptions: Record<string, string>/);
  assert.match(mobilePage,/description: locale === "ru" \? russianMeditationDescriptions\[video\.key\]/);
  assert.match(mobilePage,/locale === "es" \? spanishMeditationDescriptions\[video\.key\] : video\.description/);
  assert.doesNotMatch(ui,/hardcodedYoutubeId|fakePlaylist|navigator\.sendBeacon/);
  const parsed=ts.transpileModule(ui,{fileName:"holistic-support-mobile.tsx",reportDiagnostics:true,
    compilerOptions:{jsx:ts.JsxEmit.ReactJSX,target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.ESNext}});
  assert.deepEqual((parsed.diagnostics||[]).filter(x=>x.category===ts.DiagnosticCategory.Error)
    .map(x=>ts.flattenDiagnosticMessageText(x.messageText," ")),[]);
});

test("recording-source labels maintain AA contrast in normal, hover and selected cards", () => {
  const tokens = read("app/holistic-light-tokens.css");
  const label = css.match(/\.videoFeedFooter\s*>\s*small\s*\{[^}]*?color:\s*([^;]+);/);
  assert.ok(label, "actual recording-source label");
  const value = label[1].trim();
  const variable = value.match(/^var\((--[\w-]+),\s*(#[\da-f]{6})\)$/i);
  const foreground = variable ? tokens.match(new RegExp(variable[1] + ":\\s*(#[\\da-f]{6})\\s*;", "i"))?.[1] : value;
  assert.match(foreground ?? "", /^#[\da-f]{6}$/i);
  const backgrounds = [
    [".videoFeedItem", /\.videoFeedItem\s*\{[^}]*?background:\s*(#[\da-f]{6});/i],
    [".videoFeedItem:hover", /\.videoFeedItem:hover\s*\{[^}]*?background:\s*(#[\da-f]{6});/i],
    [".videoFeedItem[aria-pressed=true]", /\.videoFeedItem\[aria-pressed="true"\]\s*\{[^}]*?background:\s*(#[\da-f]{6});/i],
  ];
  const luminance = hex => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255)
    .map(n => n <= 0.04045 ? n / 12.92 : ((n + 0.055) / 1.055) ** 2.4)
    .reduce((sum, channel, i) => sum + channel * [0.2126, 0.7152, 0.0722][i], 0);
  const contrast = (a, b) => {
    const [low, high] = [luminance(a), luminance(b)].sort((x, y) => x - y);
    return (high + 0.05) / (low + 0.05);
  };
  for (const [state, pattern] of backgrounds) {
    const background = css.match(pattern)?.[1];
    assert.ok(background, state + " must retain a known opaque surface");
    assert.ok(contrast(foreground, background) >= 4.5, state + " source-label contrast " + contrast(foreground, background).toFixed(2));
    if (variable) assert.ok(contrast(variable[2], background) >= 4.5, state + " fallback contrast");
  }
  assert.match(ui, /<span className=\{styles\.videoFeedFooter\}>\s*<small>/);
});
