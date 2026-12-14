import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import test from "node:test";

const read = (path) => readFileSync(new URL("../" + path, import.meta.url), "utf8");

test("all approved service videos reuse exactly reviewed EN/RU sources, never generated or Drive links", () => {
  const registry = read("data/service-video-library.ts");
  for (const id of ["s30Y42IwPcg", "Cz6SxXJNZbw", "ILyRWyHtJoE", "Q9NvYECKWuc",
    "8c1634ce904434a91931429b6a7eefe1", "7c6b243f048b9c0581ae29619a4a89fc"]) {
    assert.ok(registry.includes(id), "missing original approved media " + id);
  }
  assert.match(registry, /siteVideoWatchUrl/);
  assert.match(registry, /locale === "es" \? "en" : locale/);
  assert.match(registry, /general: true/);
  assert.doesNotMatch(registry, /drive\.google\.com|private|clientId|api[_-]?key|autoplay/);
  for (const poster of ["services-en-v2.webp", "services-ru-v1.webp", "constellations-en-v1.webp",
    "hypnotherapy-en-v1.webp", "homeopathy-en-v2.webp", "homeopathy-ru-v1.webp"]) {
    const path = "public/images/holistic-house/video-posters/" + poster;
    assert.ok(existsSync(new URL("../" + path, import.meta.url)), path);
    const magic = readFileSync(new URL("../" + path, import.meta.url)).subarray(0, 12);
    assert.equal(magic.toString("ascii", 0, 4), "RIFF");
    assert.equal(magic.toString("ascii", 8, 12), "WEBP");
  }
});

test("the requested psychotherapy YouTube video is limited to RU service media", () => {
  const registry = read("data/service-video-library.ts");
  const showcase = read("components/service-video-showcase.tsx");
  const landing = read("components/personal-service-landing.tsx");
  const ruVideo = registry.match(/const hypnotherapyRu: ServiceVideoMedia = \{[\s\S]*?\n\};/);
  const enVideo = registry.match(/const hypnotherapyEn: ServiceVideoMedia = \{[\s\S]*?\n\};/);
  assert.ok(ruVideo, "Russian psychotherapy media must be defined");
  assert.ok(enVideo, "English psychotherapy media must remain defined");
  assert.match(ruVideo[0], /youtubeId: "eLsjFaKCBhI", language: "ru"/);
  assert.match(ruVideo[0], /general: false/);
  assert.doesNotMatch(enVideo[0], /eLsjFaKCBhI/);
  assert.match(registry, /ru: \{[\s\S]*?hypnotherapy: hypnotherapyRu,/);
  assert.match(registry, /en: \{[\s\S]*?hypnotherapy: hypnotherapyEn,/);
  assert.match(registry, /return media\[locale === "es" \? "en" : locale\]\[topic\]/);
  assert.match(landing, /service === "systemic-constellations" \? "constellation-case" : service === "psychohomeopathy" \? "homeopathy" : "hypnotherapy"/);
  assert.match(read("data/personal-service-pages.ts"), /PersonalServiceKey = "psychohomeopathy" \| "imagery-therapy" \| "systemic-constellations" \| "business-consulting"/);
  assert.match(showcase, /heading: "Образная психотерапия — видео о подходе"/);
});

test("Services MyTube retains its verified method gallery with two accessible compact actions", () => {
  const page = read("app/[locale]/services/page.tsx");
  const extras = read("components/services-studio-extras.tsx");
  const begin = page.indexOf('<ServicesCompactPanel id="mytube"><ServicesMethodVideos locale={locale} />');
  assert.match(extras, /<details\b[^>]*id="method-videos"[^>]*\bopen(?:\s|>)/);
  const testimonials = page.indexOf('<ServicesCompactPanel id="testimonials"><PersonalTestimonials locale={locale} variant="services" />');
  assert.ok(testimonials > page.indexOf("<PublicConsultationCta") && begin > testimonials,
    "Method videos remain accessible under MyTube after booking and testimonials");
  const catalog = read("components/services-unified-catalog.tsx");
  assert.match(catalog, /data-services-unified-panel=\{id\}/);
  assert.match(catalog, /<ServicesCardActions locale=\{context\.locale\} title=\{title\}/);
  assert.match(catalog, /mytube: "\/mytube"/);
  const actions = read("components/services-card-actions.tsx");
  assert.match(actions, /hidden=\{expanded !== "details"\}/);
  assert.match(actions, /hidden=\{expanded !== "order"\}/);
  assert.match(actions, /<Link href=\{href\} prefetch=\{false\}/);
  assert.match(actions, /<MandatoryMessengerActions locale=\{locale\} whatsappUrl=\{messageUrl\}/);
  assert.match(page, /<ServicesIntroMedia locale=\{locale\} \/>/);
  assert.match(extras, /<PageVideo slot="services-intro" locale=\{locale\} \/>/);
  assert.match(extras, /<PageVideo slot="method-hypnotherapy" locale=\{locale\} \/>/);
  assert.match(extras, /<PageVideo slot="method-constellations" locale=\{locale\} \/>/);
  assert.match(extras, /<ServiceVideoShowcase locale="es" topic="hypnotherapy" id="es-service-video-hypnotherapy"/);
  assert.match(extras, /<ServiceVideoShowcase locale="es" topic="constellations" id="es-service-video-constellations"/);
  assert.match(page, /<PublicConsultationCta/);
  const browser = read("scripts/verify-site-video-browser.mjs");
  // The approved 30-option Services UI tests its two native actions rather
  // than toggling the legacy method gallery to expose compact offer cards.
  assert.match(browser, /data-service-card-actions/);
  assert.match(browser, /toHaveAttribute\('aria-expanded','false'\)/);
  assert.match(browser, /toHaveAttribute\('aria-expanded','true'\)/);
  // The separate video release browser still guards real method gallery open state.
  assert.match(read("scripts/verify-page-video-release.mjs"),
    /disclosure\.getAttribute\('open'\) === null/);
});

test("Services cards keep exact method media accessible on-page with transcript if the HeyGen player fails", () => {
  const cards = read("components/services-solutions.tsx");
  const css = read("components/services-solutions.module.css");
  assert.match(cards, /getServiceVideoWatchUrl\(offer\.id, locale\)/);
  assert.match(cards, /data-service-card-video=\{offer\.id\}/);
  assert.match(cards, /locale === "ru" \? getServiceVideoWatchUrl\(offer\.id, locale\) :/);
  assert.match(cards, /\$\{offer\.href\}#service-video/);
  assert.match(cards, /Video & transcript/);
  assert.match(cards, /target=\{locale === "ru" \? "_blank" : undefined\}/);
  assert.match(cards, /isHome \? homepageMedia\[offer\.id\] : offer\.image/);
  assert.match(css, /\.cardVideo/);
  assert.match(css, /\.card\{position:relative/);
  assert.match(css, /@media\(max-width:760px\)/);
  assert.doesNotMatch(cards, /<iframe/);
});

test("the dedicated video appears on every service detail, with accurate EN/RU/ES language and disclosure", () => {
  const showcase = read("components/service-video-showcase.tsx");
  const css = read("components/service-video-showcase.module.css");
  const core = read("components/core-service-detail.tsx");
  const personal = read("components/personal-service-landing.tsx");
  const free = read("components/free-entry-landing.tsx");
  assert.match(core, /<ServiceVideoShowcase topic=\{kind === "dao" \? "overview" : kind\} locale=\{locale\} id="service-video"/);
  assert.match(personal, /<ServiceVideoShowcase/);
  assert.match(personal, /service === "psychohomeopathy" \? "homeopathy"/);
  assert.match(personal, /service === "systemic-constellations" \? "constellation-case" : service === "psychohomeopathy" \? "homeopathy" : "hypnotherapy"/);
  assert.match(read("data/personal-service-pages.ts"), /PersonalServiceKey = "psychohomeopathy" \| "imagery-therapy" \| "systemic-constellations" \| "business-consulting"/);
  assert.match(free, /<SiteVideoPlayer video=\{situationVideo\.video\}/);
  assert.match(free, /getServiceVideoMedia\("overview", locale\)/);
  assert.match(free, /const situationVideo = kind !== "situation" \? null/);
  assert.match(showcase, /<SiteVideoPlayer video=\{video\.video\} locale=\{locale\}/);
  assert.match(showcase, /textLanguage=\{video\.video\.language\}/);
  assert.match(showcase, /data-video-kind=\{video\.general \? "general" : "method"\}/);
  assert.match(showcase, /"Vídeo · audio en inglés"/);
  assert.match(showcase, /Отдельного русскоязычного ролика/);
  assert.match(showcase, /не заменяющей медицинскую помощь/);
  assert.match(css, /grid-template-columns: minmax\(0, 1fr\)/);
  assert.match(css, /@media \(max-width: 767px\)/);
});

test("public intro playback requires verified English YouTube and preserves the other approved mirrors", () => {
  const player = read("components/site-video-player.tsx");
  const minimal = read("components/site-video-minimal.module.css");
  for (const id of ["Y4K4piEwwA8", "s30Y42IwPcg", "ILyRWyHtJoE", "AE8Pelpo424", "Cz6SxXJNZbw", "Q9NvYECKWuc"]) {
    assert.ok(player.includes(id), "published mirror not accessible: " + id);
  }
  assert.match(player, /existingYouTubeMirrors/);
  // English HeyGen records stay as source metadata. Playback requires a verified YouTube upload.
  assert.match(player, /const englishYoutubeOnly = isHeygen && video\.language === "en"/);
  assert.match(player, /await resolveVerifiedEnglishYouTubeId\(video\.heygenId,\s*controller\.signal\)/);
  assert.match(player, /const mirrorLink = mirrorId && !englishYoutubeOnly && !internalOnly/);
  assert.match(player, /const directFallbackLink = isHeygen && !englishYoutubeOnly && !playbackYouTubeId/);
  assert.match(player, /\(mirrorLink \|\| \(directFallbackLink && externalLink\)\)/);
  assert.match(player, /\{mirrorLink \|\| externalLink\}/);
  assert.match(player, /data-video-direct-watch=\{directFallbackLink \? "heygen-fallback" : undefined\}/);
  assert.match(player, /const playbackYouTubeId = englishYoutubeOnly \? verifiedEnglishYoutubeId : \(mirrorId \|\| video\.youtubeId\)/);
  assert.match(player, /youtube-nocookie\.com\/embed\/\$\{playbackYouTubeId\}/);
  assert.match(player, /: englishYoutubeOnly \? null : `https:\/\/app\.heygen\.com\/embeds\//);
  assert.match(player, /data-video-playback=\{playbackYouTubeId \? "youtube" : "heygen"\}/);
  assert.match(player, /!englishYoutubeOnly && !playbackYouTubeId && showRecovery/);
  assert.match(player, /data-video-recovery="heygen"/);
  assert.match(player, /transcriptRef\.current\.open = true/);
  assert.match(minimal, /\.quickWatch/);
  assert.match(minimal, /\.recovery/);
});

test("method showcases expose original HeyGen links for non-English videos and release tests handle open galleries", () => {
  const showcase = read("components/service-video-showcase.tsx");
  const css = read("components/service-video-showcase.module.css");
  const verifier = read("scripts/verify-page-video-release.mjs");
  assert.match(showcase, /video\.video\.heygenId && video\.video\.language !== "en" && \(/);
  assert.ok(showcase.includes("siteVideoWatchUrl(video.video)"));
  assert.ok(showcase.includes("className={styles.original}"));
  assert.ok(showcase.includes('target="_blank" rel="noopener noreferrer"'));
  assert.ok(css.includes(".original:focus-visible"));
  assert.ok(verifier.includes("disclosure.getAttribute('open') === null"));
});
