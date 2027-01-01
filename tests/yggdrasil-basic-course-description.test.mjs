import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { createHash } from "node:crypto";

const contentPath = "components/yggdrasil-basic-course-description.tsx";
const routePath = "app/[locale]/academy/[[...slug]]/page.tsx";

test("Basic Course has its own localized reading page with all five levels", async () => {
  const content = await readFile(contentPath, "utf8");
  const route = await readFile(routePath, "utf8");

  assert.match(route, /reiki\/yggdrasil\/basic-course\/description/);
  assert.match(route, /YggdrasilBasicCourseDescription locale=\{locale\}/);
  assert.match(route, /const languageSuffix = slug\?\.length/);
  assert.match(route, /languages: \{ en: .*ru: .*es:/);

  for (const title of [
    "Базовый курс Рейки Иггдрасиль",
    "Reiki Yggdrasil Basic Course",
    "Curso Básico de Reiki Yggdrasil",
  ]) assert.ok(content.includes(title), "Missing localized title: " + title);

  assert.equal((content.match(/settings: \[/g) ?? []).length, 15, "All five levels need their own list in each of three languages");
  assert.match(content, /Связь с миром/);
  assert.match(content, /Connection with the World/);
  assert.match(content, /Conexión con el Mundo/);
  assert.match(content, /Полёт/);
  assert.match(content, /Flight/);
  assert.match(content, /Vuelo/);
});

function assertCourseStyleOwnership(route, layout) {
  assert.match(route, /^import "@\/app\/yggdrasil-basic-description\.css";$/m);
  assert.doesNotMatch(layout, /import\s+["'][^"']*yggdrasil-basic-description\.css["']/);
}

test("Course landing, program landing and sidebar all link to the new reading page", async () => {
  const [program, module, sidebar, layout, route, css] = await Promise.all([
    readFile("components/yggdrasil-program-landing.tsx", "utf8"),
    readFile("components/yggdrasil-module-landing.tsx", "utf8"),
    readFile("components/reiki-course-side-nav.tsx", "utf8"),
    readFile("app/layout.tsx", "utf8"),
    readFile(routePath, "utf8"),
    readFile("app/yggdrasil-basic-description.css", "utf8"),
  ]);

  for (const item of [program, module, sidebar]) assert.match(item, /basic-course\/description/);
  assert.match(sidebar, /activeSlug/);
  assertCourseStyleOwnership(route, layout);
  assert.match(css, /@media \(max-width: 780px\)/);
});

test("course CSS ownership rejects a missing route import or accidental root reintroduction", async () => {
  const [route, layout] = await Promise.all([readFile(routePath, "utf8"), readFile("app/layout.tsx", "utf8")]);
  assertCourseStyleOwnership(route, layout);
  assert.throws(() => assertCourseStyleOwnership(route.replace('import "@/app/yggdrasil-basic-description.css";', ''), layout));
  assert.throws(() => assertCourseStyleOwnership(route, layout + '\nimport "./yggdrasil-basic-description.css";'));
});

test("Public reading description respects historical and health boundaries", async () => {
  const content = await readFile(contentPath, "utf8");
  assert.match(content, /не заменяют медицинскую помощь/);
  assert.match(content, /do not replace professional medical care/);
  assert.match(content, /sustituyen la atención médica profesional/);
  assert.match(content, /полный русский оригинал книги воспроизведён/);
  assert.doesNotMatch(content, /гарантированное исцеление/i);
});

test("Complete Russian manual is preserved on the book page, not replaced by summaries", async () => {
  const [bookText, component] = await Promise.all([
    readFile("data/academy/yggdrasil-basic-manual-original.ru.json", "utf8"),
    readFile(contentPath, "utf8"),
  ]);
  const book = JSON.parse(bookText);
  assert.equal(book.originalPages, 38);
  assert.equal(book.pages.length, 38);
  assert.deepEqual(book.pages.map((entry) => entry.page), Array.from({ length: 38 }, (_, index) => index + 1));
  const original = book.pages.flatMap((entry) => entry.paragraphs).join(" ");
  assert.ok(original.length > 64000, "Whole source text must be retained, not an outline");
  for (const marker of ["Введение", "Интуиция", "Разрушение связи", "Предназначение", "Видение", "Связь с миром", "ОПИСАНИЕ БОГОВ", "Вар", "Эйр"]) {
    assert.ok(original.includes(marker), "Missing chapter / attunement: " + marker);
  }
  assert.match(component, /import fullManual/);
  assert.match(component, /manualForLocale\.pages\.filter/);
  assert.match(component, /locale === "en" \? englishManual : fullManual/);
  assert.match(component, /chapters = spanishEdition \? manualChaptersEs : locale === "en" \? manualChaptersEn : manualChapters/);
  assert.match(component, /yggdrasil-book-toc/);
  assert.match(component, /lang=\{manualLanguage\}/);
  assert.doesNotMatch(component, /полная методичка не размещается/);
});


test("English edition faithfully covers all 38 source pages, in English", async () => {
  const [sourceText, translationText, component] = await Promise.all([
    readFile("data/academy/yggdrasil-basic-manual-original.ru.json", "utf8"),
    readFile("data/academy/yggdrasil-basic-manual.en.json", "utf8"),
    readFile(contentPath, "utf8"),
  ]);
  const source = JSON.parse(sourceText);
  const translated = JSON.parse(translationText);
  assert.equal(translated.language, "en");
  assert.equal(translated.originalPages, 38);
  assert.equal(translated.pages.length, source.pages.length);
  assert.deepEqual(
    translated.pages.map((entry) => entry.page),
    source.pages.map((entry) => entry.page),
  );
  for (let index = 0; index < source.pages.length; index += 1) {
    assert.equal(
      translated.pages[index].paragraphs.length,
      source.pages[index].paragraphs.length,
      "Translation paragraph alignment mismatch on page " + (index + 1),
    );
  }
  const english = translated.pages.flatMap((entry) => entry.paragraphs).join(" ");
  assert.ok(english.length > 65000, "Full English text must not be an abbreviated synopsis");
  assert.doesNotMatch(english, /[А-Яа-яЁё]/u, "English book should contain no untranslated Cyrillic passages");
  for (const marker of [
    "Introduction",
    "Intuition",
    "Breaking a Connection",
    "Life Purpose",
    "Vision",
    "Connection with the World",
    "Principal Deities",
    "Var",
    "Eir",
  ]) assert.ok(english.includes(marker), "Missing translated chapter or attunement: " + marker);
  assert.match(component, /import englishManual/);
  assert.match(component, /manualForLocale = spanishEdition \?\? \(locale === "en" \? englishManual : fullManual\)/);
  assert.match(component, /manualLanguage = spanishEdition \? "es" : locale === "en" \? "en" : "ru"/);
  assert.match(component, /English translation aligned with all 38 pages/);
  assert.doesNotMatch(component, /Full English translation is not yet available/);
});


test("Spanish manual is complete, exact-source pinned and preserves Russian and English editions", async () => {
  const { selectSpanishYggdrasilManual } = await import("../lib/academy/yggdrasil-manual-edition.mjs");
  const [sourceText, englishText, spanishText, component, route] = await Promise.all([
    readFile("data/academy/yggdrasil-basic-manual-original.ru.json", "utf8"),
    readFile("data/academy/yggdrasil-basic-manual.en.json", "utf8"),
    readFile("data/academy/yggdrasil-basic-manual.es.json", "utf8"),
    readFile(contentPath, "utf8"), readFile(routePath, "utf8")
  ]);
  const hash = value => createHash("sha256").update(value).digest("hex");
  assert.equal(hash(sourceText), "fad24a84112d814be6bf658faf677dc2f3d7bf4103c7c63f94a6506f74986f23");
  assert.equal(hash(englishText), "11beebf80418c2c84579ecc9f3b8927ae4dd7b159e6e0ac8696bcfe557284f90");
  const source=JSON.parse(sourceText), english=JSON.parse(englishText), spanish=JSON.parse(spanishText);
  const edition=selectSpanishYggdrasilManual(source,spanish);
  assert.ok(edition);assert.equal(edition.originalPages,38);
  assert.equal(edition.pages.length,38);
  assert.equal(edition.pages.flatMap(p=>p.paragraphs).length,362);
  assert.equal(edition.pages.filter(p=>p.page>=3).flatMap(p=>p.paragraphs).length,361);
  assert.deepEqual(edition.pages.map(p=>p.paragraphs.length),source.pages.map(p=>p.paragraphs.length));
  assert.deepEqual(english.pages.map(p=>p.paragraphs.length),source.pages.map(p=>p.paragraphs.length));
  assert.doesNotMatch(edition.pages.flatMap(p=>p.paragraphs).join(" "),/[А-Яа-яЁё]/u);
  assert.match(edition.pages[2].paragraphs[1],/Introducción/);
  assert.match(edition.pages[7].paragraphs[0],/Primer nivel/);
  assert.match(edition.pages[13].paragraphs[0],/Segundo nivel/);
  assert.match(edition.pages[18].paragraphs[0],/Tercer nivel/);
  assert.match(edition.pages[27].paragraphs[0],/Cuarto nivel/);
  assert.match(edition.pages[31].paragraphs[0],/Quinto nivel/);
  assert.match(edition.pages[36].paragraphs[0],/DESCRIPCIÓN DE LOS DIOSES/);
  assert.match(component,/const spanishEdition = locale === "es" \? selectSpanishYggdrasilManual\(fullManual, spanishManual\) : null/);
  assert.match(component,/manualForLocale = spanishEdition \?\? \(locale === "en" \? englishManual : fullManual\)/);
  assert.match(component,/Leer el original íntegro en ruso/);
  assert.match(component,/href="\/ru\/academy\/reiki\/yggdrasil\/basic-course\/description#full-book"/);
  assert.match(component,/no constituyen tratamientos demostrados, garantías de resultados ni asesoramiento médico o financiero/);
  assert.match(component,/la traducción completa aún está pendiente/);
  assert.match(route,/con acceso al original ruso/);
  const mutations=[
    c=>{c.status="COMPLETE_TRANSLATION_AWAITING_REVIEW_DO_NOT_PUBLISH"},
    c=>{c.pages.pop()},
    c=>{c.pages[3].page=99},
    c=>{c.pages[4].paragraphs.pop()},
    c=>{c.pages[3].paragraphs[0].translation=" "},
    c=>{c.pages[4].paragraphs[0].sourceSHA256="bad"},
    c=>{c.pages[4].paragraphs[0].translation=source.pages[4].paragraphs[0]},
    c=>{c.totalParagraphs=361},
  ];
  for(const mutate of mutations){const c=structuredClone(spanish);mutate(c);assert.equal(selectSpanishYggdrasilManual(source,c),null);}
  const changed=structuredClone(source);changed.pages[3].paragraphs[0]+=" изменение";
  assert.equal(selectSpanishYggdrasilManual(changed,spanish),null);
  assert.equal(hash(sourceText), "fad24a84112d814be6bf658faf677dc2f3d7bf4103c7c63f94a6506f74986f23");
});
