import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
const read = path => readFileSync(new URL("../" + path, import.meta.url), "utf8");

test("EN/RU homepage uses only the newly approved presentation and keeps withdrawn legacy introductions retired", () => {
  const en = read("app/page.tsx"), ru = read("app/[locale]/page.tsx");
  const es = read("app/es/page.tsx");
  const home = read("components/holistic-house-home.tsx");
  for(const page of [en,ru,es])
    assert.doesNotMatch(page,/HomeIntroVideoSection|introVideoContent|service-home-video|getPublishedSiteVideo/);
  assert.match(en,/redirect\(resolveHomeEntry/);
  assert.doesNotMatch(en,/HomeQuickStart|HolisticHouseLoadingScene|<HolisticHouseHome/);
  assert.match(ru,/<HolisticHouseHome locale="ru"/);
  assert.match(es,/<HomeDialogueEntry locale="es"/);
  assert.match(home,/<HomeDialogueEntry locale=\{locale\}/);
  assert.match(home,/data-home-video-below-fold/);
  assert.doesNotMatch(home,/introVideoContent|HomeIntroVideoSection|SiteVideoPlayer|<PersonalTestimonials/);
  assert.match(read("components/home-expanded-catalog.tsx"),/<PersonalTestimonials locale=\{locale\} variant="home"/);
  assert.match(home,/<HomePresentationVideoSection locale=\{locale\}\s*\/>/);
  const presentation = read("components/home-presentation-video-section.tsx");
  assert.match(read("lib/crm/telegram-presentation.mjs"), /youtubeId: 'G0Db6yOCMto'/);
  assert.match(presentation, /youtubeId: approvedTelegramPresentation\("ru"\)\?\.youtubeId \?\? ""/);
  assert.match(presentation, /data-video-slot="home-presentation"/);
  assert.match(presentation, /videoKey\("home-intro", "en"\)/);
  assert.match(presentation, /isApprovedEnglishPresentation/);
  assert.match(presentation, /approvedEnglishYoutubeId: string = approvedTelegramPresentation\("en"\)\?\.youtubeId \?\? ""/);
  assert.match(presentation, /if \(locale === "en" && !approvedEnglishYoutubeId\) return null/);
  assert.match(presentation, /video\.youtubeId === approvedEnglishYoutubeId/);
  assert.match(presentation, /video\?\.language === "en"/);
  assert.match(presentation, /durationSeconds \?\? 0\) >= 70/);
  assert.doesNotMatch(presentation, /72e3e6f45c3664b0b8d75281b1b413a5\.mp4/);
  // Archive / owner video manager entries remain available, but may not
  // make an unapproved AI introduction reappear on the homepage.
  const archived = read("components/home-intro-video-section.tsx");
  assert.match(archived, /getPublishedSiteVideo\(videoKey\("home-intro", locale\)\)/);
  assert.match(read("lib/site-videos/defaults.js"), /existingHomeIntroVideoEn/);
  assert.match(read("lib/site-videos/defaults.js"), /existingHomeIntroVideoRu/);
});

test("EN/RU/ES first screen presents seven visible steps and genuine free/paid routes", () => {
  const en = read("components/holistic-house-home.tsx");
  const es = read("app/es/page.tsx");
  const stage = read("components/home-featured-workspace.tsx");
  const seo = read("lib/home-seo.ts");
  for(const page of [en,es]){
    assert.match(page,/<HomeDialogueEntry locale=/);
    assert.match(page,/<HomeDeferredSections locale=/);
    assert.ok(page.indexOf("<HomeDialogueEntry")<page.indexOf("<HomeDeferredSections"));
    assert.doesNotMatch(page,/<HomeSectionCarousel|<HomeFeaturedWorkspace|<HomeMoreDisclosure|<HomeFreeDiagnosisBanner|service-home-hero/);
  }
  const expanded=read("components/home-expanded-catalog.tsx");
  assert.match(expanded,/<HomeSectionCarousel locale=\{locale\}\s*\/>/);
  assert.match(expanded,/<HomeFeaturedWorkspace locale=\{locale\}\s*\/>/);
  assert.match(read("lib/unified-mobile-dock.mjs"),/"business","services","coach","chats","practice","tests","profile"/);
  for (const name of ["Free courses","Бесплатные курсы","Cursos gratuitos",
    "Заказать бесплатный письменный разбор","Start free coaching","Request a session · from €50"]) {
    assert.ok(stage.includes(name), "Missing offer: " + name);
  }
  for (const route of ["/services/free-situation-review","/client/tests","/services#consultation"])
    assert.ok(stage.includes(route), "Missing conversion route "+route);
  assert.match(stage, /<h1 id="hh-home-features-title">/);
  assert.match(seo, /Personal Sessions in Toronto & Online/);
  assert.match(read("app/es/services/page.tsx"), /<PublicConsultationCta locale="es" id="consultation"/);
});

test("canonical TTFB measurement and nonce safety remain intact", () => {
  const meter = read("scripts/measure-hh-public-ttfb.mjs");
  assert.match(meter, /for \(const suffix of \['\/', '\/ru', '\/es'\]\)/);
  assert.doesNotMatch(meter, /for \(const suffix of \['\/\?lang=en', '\/\?lang=ru'\]\)/);
  assert.match(meter, /response\.status !== 200/);
  assert.match(read("middleware.ts"), /private, no-store, max-age=0, must-revalidate/);
  assert.match(read("app/layout.tsx"), /nonce=\{nonce\}/);
  assert.doesNotMatch(read("lib/site-videos/public.ts"), /force-static/);
});
