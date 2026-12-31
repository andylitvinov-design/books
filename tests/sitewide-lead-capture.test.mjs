import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { classifyPublicLead, courseTopicForPath, trainingEnquiryUrl } from "../lib/public-lead-capture.js";

const read = path => readFileSync(new URL("../" + path, import.meta.url), "utf8");

test("public services, learning and reading pages get contextual final captures", () => {
  const cases = [
    ["/en/services", "en", "personal"],
    ["/ru/services/imagery-therapy", "ru", "personal"],
    ["/es/masters/andy-litvinov", "es", "personal"],
    ["/en/masters/another-practitioner", "en", "network"],
    ["/ru/services/another-practitioner/therapy-session", "ru", "network"],
    ["/en/services/andy-litvinov/homeopathy-consultation", "en", "personal"],
    ["/en/academy", "en", "training"],
    ["/ru/academy/reiki/yggdrasil/basic-course", "ru", "training"],
    ["/es/academy/reiki/tantra-reiki", "es", "training"],
    ["/es/library/distance-homeopathy", "es", "reading"],
    ["/ru/homeopathy/remedies/aconitum", "ru", "reading"],
    ["/en/wu-xing", "en", "reading"],
    ["/books/dao-wuxing-model-steps", "ru", "reading"],
  ];
  for (const [url, locale, kind] of cases) {
    assert.deepEqual(classifyPublicLead(url), { locale, kind }, url);
  }
});

test("no generic capture on private routes, results or dedicated free landings", () => {
  for (const path of [
    "/", "/en", "/ru", "/es", "/en/client", "/es/client/tests",
    "/ru/app/consultations", "/admin", "/api/health", "/en/account/history",
    "/ru/prescriptions/patient", "/en/tests/results",
    "/en/services/free-situation-review", "/ru/services/free-situation-review",
    "/es/services/free-situation-review", "/en/services/dao-health-profile",
    "/ru/services/dao-health-profile", "/es/services/dao-health-profile",
    "/en/about", "/es/privacy", "/ru/terms", "/document-preview/a",
    "/en/auth/callback", "/en/private/report", "/en/settings", "/en/dashboard",
  ]) assert.equal(classifyPublicLead(path), null, "No extra capture on " + path);
});

test("training enquiry still identifies the correct programme on existing direct CTAs", () => {
  assert.equal(courseTopicForPath("/en/academy/reiki/yggdrasil/basic-course"), "DAO Reiki Yggdrasil");
  assert.equal(courseTopicForPath("/ru/academy/reiki/tantra-reiki"), "Tantra Reiki");
  assert.equal(courseTopicForPath("/es/academy/mysteries"), "Mysteries & Ancient Traditions");
  for (const locale of ["en", "ru", "es"]) {
    const url = new URL(trainingEnquiryUrl(locale, "/" + locale + "/academy/reiki/tantra-reiki"));
    assert.equal(url.hostname, "wa.me");
    assert.ok((url.searchParams.get("text") || "").includes("Tantra Reiki"));
  }
});

test("global fallback is a short consented footer after page content and preserves provider ownership", () => {
  const shell = read("components/site-shell.tsx");
  const component = read("components/sitewide-lead-capture.tsx");
  const css = read("components/sitewide-lead-capture.module.css");
  const suppress = read("app/sitewide-capture.css");
  assert.ok(shell.indexOf("{children}") < shell.indexOf("<SitewideLeadCapture"));
  assert.ok(shell.indexOf("<SitewideLeadCapture") < shell.indexOf("<MobileBottomNavigation"));
  assert.match(component, /clientPath \? classifyPublicLead\(clientPath\) : null/);
  assert.match(component, /setClientPath\(pathname\)/);
  assert.match(component, /setLegacyBookLocale/);
  assert.match(component, /window.location.search/);
  assert.match(component, /<CompactLeadCapture/);
  assert.match(component, /courseTopicForPath\(pathname\)/);
  assert.match(component, /kind === "network"/);
  assert.match(component, /networkService \? "#request-service"/);
  assert.match(component, /networkMaster \? "#practitioner-services"/);
  assert.match(component, /data-sitewide-capture=\{kind\}/);
  assert.match(component, /Independent practitioners own their enquiries/);
  assert.match(suppress, /body:has\(\[data-consultation-cta\]\) \[data-sitewide-capture\]/);
  assert.match(suppress, /body:has\(\[data-reiki-choice-capture\]\) \[data-sitewide-capture\]/);
  assert.match(suppress, /body:has\(\[data-free-entry-landing\]\) \[data-sitewide-capture\]/);
  assert.match(suppress, /body:has\(\[data-personal-service\]\[data-visual-service-landing\]\) \[data-sitewide-capture\]/);
  assert.match(css, /@media\(max-width:767px\)/);
  assert.match(css, /min-height:48px/);
  assert.match(css, /:focus-visible/);
});

test("single-field request is explicit opt-in with real CRM commit receipt and no private details", () => {
  const form = read("components/compact-lead-capture.tsx");
  const css = read("components/compact-lead-capture.module.css");
  const api = read("app/api/service-enquiries/route.js");
  const writer = read("lib/practitioners/public-service-enquiry.js");
  for (const locale of ["en:", "ru:", "es:"]) assert.ok(form.includes(locale));
  assert.match(form, /data-compact-last-slide/);
  assert.match(form, /data-compact-lead-form/);
  assert.match(form, /contactConsent: true/);
  assert.match(form, /if \(busy \|\| reference\) return;/);
  assert.match(form, /if \(!consent\) \{ setError\(t\.consentRequired\); return; \}/);
  assert.match(form, /disabled=\{busy !== null\}/);
  assert.match(form, /parseContact\(address\)/);
  assert.match(form, /window.crypto.randomUUID\(\)/);
  assert.match(form, /fetch\("\/api\/service-enquiries"/);
  assert.match(form, /result\?\.saved !== true/);
  assert.match(form, /committedReference = result\.referenceCode/);
  assert.match(form, /setReference\(committedReference\)/);
  assert.match(form, /RECEIPT_SESSION_KEY/);
  assert.doesNotMatch(form, /lead_created|booking_confirmed|payment_received|gtag\(/);
  assert.match(api, /createPublicServiceEnquiry/);
  assert.match(writer, /insert into app\.public_service_enquiries/);
  assert.match(writer, /insert into app\.crm_contacts/);
  assert.match(writer, /if \(\(contact\|\|linkedTelegram\) && !crmEnabled\(\)\)/);
  assert.match(writer, /linkedTelegram\.ownerId !== practitioner\.owner_id/);
  assert.match(writer, /TELEGRAM_HANDOFF_REVOKED/);
  assert.match(css, /@media\(max-width:600px\)/);
  assert.match(css, /grid-template-columns:1fr/);
  assert.match(css, /:focus-visible/);
});

test("free landing keeps one compact form; EN/RU/ES Services use approved consultation CTA", () => {
  const page = read("components/free-entry-landing.tsx");
  const pageCss = read("components/free-entry-landing.module.css");
  const main = read("app/[locale]/services/page.tsx");
  const es = read("app/es/services/page.tsx");
  assert.match(page, /const finalCopy = \{/);
  assert.match(page, /tests: \{ title:/);
  assert.match(page, /situation: \{ title:/);
  assert.match(page, /dao: \{ title:/);
  assert.match(page, /id=\{captureId\}/);
  assert.match(page, /disclaimer=\{common.limitations\}/);
  assert.ok(page.lastIndexOf("<CompactLeadCapture") > page.lastIndexOf("<PersonalTestimonials"));
  assert.ok(page.lastIndexOf("<CompactLeadCapture") > page.lastIndexOf("<ServiceVideoShowcase"));
  assert.doesNotMatch(page, /<section className=\{styles\.end\}/);
  assert.doesNotMatch(page, /<FreeResourceEnquiry/);
  assert.match(page, /data-optional-written-review/);
  assert.match(pageCss, /\.page\{padding-bottom:0\}/);
  // The free-entry page finishes with CompactLeadCapture. The newer
  // approved Services catalogue instead books via PublicConsultationCta
  // inside its consultation panel; never demand or add a duplicate footer.
  for (const [language, services, localeSyntax] of [
    ["EN/RU", main, /<PublicConsultationCta locale=\{locale\} id="consultation" serviceBooking/],
    ["ES", es, /<PublicConsultationCta locale="es" id="consultation" serviceBooking/],
  ]) {
    assert.match(services, /<ServicesCompactPanel id="consultation">/, language);
    assert.match(services, localeSyntax, language + " real booking CTA");
    assert.match(services, /<ServicesDirectoryInvitation locale=/, language);
    assert.doesNotMatch(services, /<CompactLeadCapture/, language + " no duplicate capture");
    assert.ok(
      services.indexOf("<ServicesPersonalConsultationMobile") <
        services.indexOf("<PublicConsultationCta"),
      language + " booking immediately follows the real consultation",
    );
  }
});


test("academy footer offers one Order button then two prepared chat links, never a duplicate contact form", () => {
  const source = read("components/sitewide-lead-capture.tsx");
  const css = read("components/sitewide-lead-capture.module.css");
  const academyBranch = source.split('if (kind === "training") {')[1]?.split('const offer = coreKind')[0];
  assert.ok(academyBranch, "dedicated Academy CTA exists");
  assert.match(academyBranch, /data-academy-messenger-order/);
  assert.match(academyBranch, /data-academy-order-button/);
  assert.match(academyBranch, /aria-expanded=\{messengerOpen\}/);
  assert.match(academyBranch, /trainingEnquiryUrl\(locale, pathname\)/);
  assert.match(academyBranch, /telegramEnquiryUrlFromWhatsApp\(whatsappHref\)/);
  assert.equal((academyBranch.match(/data-messenger-channel/g) || []).length, 2);
  assert.doesNotMatch(academyBranch, /<CompactLeadCapture|<input|<textarea|contactConsent|\/api\/service-enquiries/);
  assert.match(academyBranch, /hidden=\{!messengerOpen\}/);
  assert.match(source, /setMessengerOpen\(false\)/);
  for (const order of ["Order", "Заказать", "Solicitar"]) assert.ok(source.includes(order));
  assert.match(css, /\.trainingChannels\[hidden\]/);
  assert.match(css, /@media\(max-width:720px\)/);
  assert.match(css, /@media\(max-width:345px\)/);
  assert.match(css, /env\(safe-area-inset-bottom\)/);
});

test("Kundalini course appears correctly in all locales' prepared messenger requests", () => {
  for (const locale of ["en", "ru", "es"]) {
    const path = "/" + locale + "/academy/reiki/kundalini-reiki";
    assert.equal(courseTopicForPath(path), "Kundalini Reiki");
    const url = new URL(trainingEnquiryUrl(locale, path));
    assert.equal(url.hostname, "wa.me");
    const text = url.searchParams.get("text") || "";
    assert.match(text, /Kundalini Reiki/);
    assert.ok(text.includes("holistichouse.vercel.app" + path));
    assert.doesNotMatch(text, /secret|health|password/i);
  }
});

test("deferred public lead capture contains interrupted imports and recovers only on active documents", async () => {
  const {loadOptionalLeadCapture}=await import("../lib/deferred-lead-capture.mjs");
  let active=true, attempts=0;
  const pause=async()=>{};
  const loadedModule={SitewideLeadCapture:()=>null};
  const recovered=await loadOptionalLeadCapture(async()=>{
    if (++attempts===1) throw Error("ChunkLoadError");
    return loadedModule;
  },()=>active,pause);
  assert.equal(attempts,2);
  assert.equal(recovered.status,"ready");
  assert.equal(recovered.module,loadedModule);
  attempts=0;
  const cancelled=await loadOptionalLeadCapture(async()=>{
    attempts++;active=false;throw Error("ChunkLoadError");
  },()=>active,pause);
  assert.equal(cancelled.status,"cancelled");
  assert.equal(attempts,1);
  active=true;attempts=0;
  const failed=await loadOptionalLeadCapture(async()=>{
    attempts++;throw Error("ChunkLoadError");
  },()=>active,pause);
  assert.equal(failed.status,"failed");
  assert.equal(attempts,2);
  const component=read("components/sitewide-lead-capture-deferred.tsx");
  assert.match(component,/classifyPublicLead\(pathname\)/);
  assert.match(component,/__hhOptionalReadsDeparting/);
  assert.match(component,/data-sitewide-capture-retry/);
  assert.match(component,/addEventListener\("pageshow"/);
});
