import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { stripTypeScriptTypes } from "node:module";
import test from "node:test";

const key = "mysteries/archetypes-of-gods";
const base = new URL("../data/academy/", import.meta.url);

// Test the actual catalogue functions without starting a server, and keep
// the source JSON manifests intact. Only the Node test loader inlines imports.
async function catalogue(change = (source) => source) {
  let source = change(await readFile(new URL("catalog.ts", base), "utf8"));
  for (const match of source.matchAll(/import (\w+) from "(\.\/[^"]+\.json)";/g)) {
    const content = await readFile(new URL(match[2], base), "utf8");
    source = source.replace(match[0], "const " + match[1] + " = JSON.parse(" + JSON.stringify(content) + ");");
  }
  source = source.replace(/import type \{ PublicLocale \} from "[^"]+";/, "");
  return import("data:text/javascript;base64," + Buffer.from(stripTypeScriptTypes(source)).toString("base64"));
}

test("Spanish mystery editorial translates every admitted heading and paragraph", async () => {
  const c = await catalogue();
  const r = c.findAcademyRecord(key, "es");
  const en = c.academyPublicBlocks(r, "en");
  const es = c.academyPublicBlocks(r, "es");
  assert.equal(r.sourceLocale, "en");
  assert.equal(en.length, 13);
  assert.equal(es.length, en.length);
  assert.deepEqual(es.map(b => b.type), en.map(b => b.type));
  assert.equal(es[0].text, "Grandes misterios — Arquetipos de los dioses");
  assert.match(es.at(-1).text, /Isis.*Hathor.*Maat.*Thoth.*Horus.*Ra.*Osiris/);
  for (let i = 0; i < es.length; i++) assert.notEqual(es[i].text, en[i].text);
  assert.equal(c.academyPublicOmittedCount(r, "es"), c.academyPublicOmittedCount(r, "en"));
  assert.equal(c.academyPublicOmittedCount(r, "es"), 1);
  assert.match(c.sourceLanguageNotice(r, "es"), /Traducción al español.*archivo original de PsiTrends/);
});

test("original, Russian edition, and media provenance are not replaced", async () => {
  const c = await catalogue();
  const r = c.findAcademyRecord(key, "es");
  const before = structuredClone(r);
  const media = structuredClone(c.mediaForRecord(r));
  c.academyPublicBlocks(r, "es");
  assert.deepEqual(r, before);
  assert.deepEqual(c.mediaForRecord(r), media);
  assert.equal(r.sourceUrl, "https://psitrends.com/mysteries/great-mysteries-archetypes-of-the-gods");
  assert.equal(c.academyPublicBlocks(r, "en")[0].text, "Great Mysteries — Archetypes of the Gods");
  assert.equal(c.academyPublicBlocks(c.findAcademyRecord(key, "ru"), "ru")[0].text, "Большие мистерии — Архетипы Богов");
});

test("untranslated records and unexpected source identity retain honest fallback", async () => {
  const c = await catalogue();
  const r = c.findAcademyRecord(key, "es");
  const other = c.findAcademyRecord("reiki/master-shamanic-healing", "es");
  assert.deepEqual(c.academyPublicBlocks(other, "es"), c.academyPublicBlocks(other, "en"));
  assert.equal(c.sourceLanguageNotice(other, "es"), "Material original en inglés.");
  const unknown = {...r, sourceUrl: "https://example.test/different"};
  assert.deepEqual(c.academyPublicBlocks(unknown, "es"), c.academyPublicBlocks(r, "en"));
  assert.equal(c.sourceLanguageNotice(unknown, "es"), "Material original en inglés.");
});

test("a changed editorial source invalidates the pinned translation, not source text", async () => {
  const c = await catalogue(source => source.replace("The first step is to clarify the situation and define a concrete question or intention.", "The first step is to clarify the exact situation and define a concrete question or intention."));
  const r = c.findAcademyRecord(key, "es");
  assert.deepEqual(c.academyPublicBlocks(r, "es"), c.academyPublicBlocks(r, "en"));
  assert.equal(c.sourceLanguageNotice(r, "es"), "Material original en inglés.");
});

test("the other three Spanish article bodies retain all archived blocks, source notices and media", async () => {
  const c = await catalogue();
  const component = await readFile(new URL("../components/academy-record-page.tsx", import.meta.url), "utf8");
  const start = component.indexOf("export function makeFacultiesRecord(");
  assert.ok(start >= 0);
  const makeFacultiesRecord = new Function(stripTypeScriptTypes(component.slice(start).replace("export function", "function")) + "; return makeFacultiesRecord;")();
  const faculties = makeFacultiesRecord(c.findAcademyRecord("history", "es"), "es");
  const cases = [
    [faculties, 17, /tradición destacada/i],
    [c.findAcademyRecord("applied/archetypal-attunements", "es"), 20, /Misterios e iniciaciones/],
    [c.findAcademyRecord("reiki/yggdrasil/faq", "es"), 34, /PREGUNTAS FRECUENTES SOBRE REIKI RÚNICO/],
  ];
  for (const [record, count, heading] of cases) {
    const before = c.academyPublicBlocks(record, "en");
    const source = structuredClone(record), media = structuredClone(c.mediaForRecord(record));
    const es = c.academyPublicBlocks(record, "es");
    assert.equal(es.length, count);
    assert.deepEqual(es.map(b => b.type), before.map(b => b.type));
    assert.match(es[0].text, heading);
    assert.ok(es.filter((b, i) => b.text !== before[i].text).length >= count - 1);
    assert.match(c.sourceLanguageNotice(record, "es"), /Traducción al español/);
    assert.deepEqual(c.academyPublicBlocks({...record, sourceUrl: "https://example.test/replaced"}, "es"), before);
    assert.deepEqual(c.mediaForRecord(record), media);
    assert.deepEqual(record, source);
    assert.equal(c.academyPublicOmittedCount(record, "es"), c.academyPublicOmittedCount(record, "en"));
  }
});


test("Spanish elemental and water study pages preserve the admitted symbolic curriculum", async () => {
 const c = await catalogue();
 const cases = [
   ["elements/elemental-magic", 12, "Magia elemental — estructura del curso"],
   ["elements/water", 10, "Magia del Agua — estudio simbólico de los Arcanos Menores"],
 ];
 for (const [key, count, title] of cases) {
   const r = c.findAcademyRecord(key, "es");
   const before = structuredClone(r), media = structuredClone(c.mediaForRecord(r));
   const en = c.academyPublicBlocks(r,"en"), es = c.academyPublicBlocks(r,"es");
   assert.equal(es.length,count);
   assert.deepEqual(es.map(b=>b.type),en.map(b=>b.type));
   assert.equal(es[0].text,title);
   assert.ok(es.every((b,i)=>b.text!==en[i].text));
   assert.match(c.sourceLanguageNotice(r,"es"),/Traducción al español.*PsiTrends/);
   assert.equal(c.academyPublicOmittedCount(r,"es"),c.academyPublicOmittedCount(r,"en"));
   assert.deepEqual(c.academyPublicBlocks({...r,sourceUrl:"https://example.test/drift"},"es"),en);
   assert.deepEqual(r,before);
   assert.deepEqual(c.mediaForRecord(r),media);
 }
});

test("Spanish source-bound Russian Academy pages preserve original locale and English editorial", async () => {
 const c = await catalogue();
 const cases = [
    ["symbolic/tarot/major-arcana-mysteries", 6, "Magia occidental y misterios de los Arcanos del Tarot", "PsiMaster"],
    ["symbolic/scandinavian-mysteries", 15, "Misterios nórdicos escandinavos de las runas", "PsiMaster"],
    ["runes/northern-runes", 21, "Magia nórdica de las runas", "PsiTrends"],
 ];
 for(const [key,count,title,provider] of cases) {
   const r=c.findAcademyRecord(key,"es");assert.equal(r.sourceLocale,"ru");
   const original=structuredClone(r), media=structuredClone(c.mediaForRecord(r));
   const ru=c.academyPublicBlocks(r,"ru"),en=c.academyPublicBlocks(r,"en"),es=c.academyPublicBlocks(r,"es");
   assert.equal(es.length,count);assert.equal(es[0].text,title);
   const raw=c.academyPublicBlocks({...r,sourceUrl:"https://example.test/drift"},"es");
   assert.equal(raw.length,count);assert.deepEqual(es.map(b=>b.type),raw.map(b=>b.type));
   assert.ok(es.every((b,i)=>b.text!==raw[i].text));
   assert.match(c.sourceLanguageNotice(r,"es"),new RegExp("Traducción al español del original ruso de "+provider));
   assert.equal(c.sourceLanguageNotice({...r,sourceUrl:"https://example.test/drift"},"es"),"Material original en ruso.");
   assert.notEqual(c.sourceLanguageNotice({...r,sourceLocale:"en"},"es"),c.sourceLanguageNotice(r,"es"));
   assert.deepEqual(c.academyPublicBlocks(r,"ru"),ru);assert.deepEqual(c.academyPublicBlocks(r,"en"),en);
   assert.deepEqual(r,original);assert.deepEqual(c.mediaForRecord(r),media);
 }
});

test("A changed Russian archive block invalidates translated source notice and output", async () => {
 const c=await catalogue();
 const r=c.findAcademyRecord("symbolic/scandinavian-mysteries","es");
 assert.match(c.sourceLanguageNotice(r,"es"),/Traducción al español/);
 const altered={...r,content:r.content.map(b=>b.text==="Отдельная программа PsiMaster по рунической символике и архетипам Севера."?{...b,text:"Изменённая программа PsiMaster по рунической символике и архетипам Севера."}:b)};
 assert.notDeepEqual(altered.content,r.content);
 assert.equal(c.sourceLanguageNotice(altered,"es"),"Material original en ruso.");
 assert.match(c.academyPublicBlocks(altered,"es")[1].text,/Изменённая программа/);
});


test("Spanish Academy school, love, runes and artifacts program maps preserve source order", async () => {
 const c=await catalogue();
 for(const [key,count,title] of [
  ["history",8,"Academia de Artes del Templo — estructura histórica"],
  ["mysteries/archetypes-of-love",19,"Misterios del Amor — mapa del curso"],
  ["runes/runes-business",12,"Runas y negocios — estructura del programa"],
  ["symbolic/artifacts-talismans",20,"Artefactos y talismanes — programa de estudios"]
 ]) {
  const r=c.findAcademyRecord(key,"es"),original=structuredClone(r), media=structuredClone(c.mediaForRecord(r));
  const en=c.academyPublicBlocks(r,"en"),es=c.academyPublicBlocks(r,"es");
  assert.equal(es.length,count);assert.equal(es[0].text,title);
  assert.deepEqual(es.map(b=>b.type),en.map(b=>b.type));
  assert.ok(es.every((b,i)=>b.text!==en[i].text));
  assert.match(c.sourceLanguageNotice(r,"es"),/Traducción al español.*PsiTrends/);
  assert.deepEqual(c.academyPublicBlocks({...r,sourceUrl:"https://example.test/drift"},"es"),en);
  assert.equal(c.academyPublicOmittedCount(r,"es"),c.academyPublicOmittedCount(r,"en"));
  assert.deepEqual(r,original);assert.deepEqual(c.mediaForRecord(r),media);
 }
});


test("Spanish catalogue discovers only exact translated Russian sources", async () => {
 const c=await catalogue();
 const expected=["symbolic/tarot/major-arcana-mysteries","symbolic/scandinavian-mysteries","runes/northern-runes","mysteries/maya-aztec/feathered-serpent","mysteries/slavic/fairy-tales-mysteries","mysteries/zoroastrism/eastern-magic","mysteries/egypt/high-wisdom","mysteries/greece-rome/beauty-and-power","mysteries/slavic/shamanism","applied/archetypal-therapy/big-figures","applied/archetypal-therapy/program","applied/business/demiurges-of-creation","applied/body-psychotherapy-bodynamics","applied/imagery-therapy-symboldrama","applied/hypnotherapy-regressions","mysteries/egyptian-hypno-course","mysteries/guidance-of-gods","mysteries/initiations","applied/energy-massage","traditions/egypt","applied/imagery-therapy/mirrorland","videos/egypt-osiris","videos/greek-mysteries-demeter","videos/greek-mysteries-dionysus","videos/maya-archetypes","videos/energy-pump-ups","videos/planetary-power","videos/strength-protection","traditions/greece","applied/sexual-energy-greek-gods","applied/tantric-healing","mysteries/hypno-love","history/student-experiences"];
 const es=c.preferredAcademyRecords("es");
 const en=c.preferredAcademyRecords("en");
 for (const key of expected) {
  const card=es.find(r=>r.routeKey===key);
  assert.ok(card,key+" absent from Spanish browse");
  assert.equal(card.sourceLocale,"ru");
  assert.deepEqual(card,c.findAcademyRecord(key,"es"));
  assert.match(c.sourceLanguageNotice(card,"es"),/Traducción al español del original ruso/);
  assert.ok(c.recordsForDirection(card.direction,"es").some(r=>r.routeKey===key));
  assert.ok(!en.some(r=>r.routeKey===key),"do not expose Russian-only card in English");
 }
 const originalRuOnly=c.getAcademyRecords().filter(r=>r.sourceLocale==="ru"&&!c.getAcademyRecords().some(e=>e.logicalId===r.logicalId&&e.sourceLocale==="en"));
 for(const r of originalRuOnly.filter(r=>!expected.includes(r.routeKey))) assert.ok(!es.some(x=>x.logicalId===r.logicalId),"untranslated Russian-only record "+r.logicalId);
 const drifted=await catalogue(source=>source.replace("Отдельная программа PsiMaster по рунической символике и архетипам Севера.","Неподтверждённый оригинал."));
 assert.ok(!drifted.preferredAcademyRecords("es").some(r=>r.routeKey==="symbolic/scandinavian-mysteries"),"do not advertise a stale translation");
 assert.equal(drifted.sourceLanguageNotice(drifted.findAcademyRecord("symbolic/scandinavian-mysteries","es"),"es"),"Material original en ruso.");
});

test("Academy language of parts follows exact translated or original content, not shell locale",async()=>{
 const c=await catalogue();
 const loc=(key,locale)=>c.academyPublicContentLanguage(c.findAcademyRecord(key,locale),locale);
 assert.equal(loc("mysteries/archetypes-of-gods","es"),"es");
 assert.equal(loc("runes/runes-business","es"),"es");
 assert.equal(loc("runes/northern-runes","es"),"es");
 assert.equal(loc("path/magister-archetypal-therapies","es"),"es");
 assert.equal(loc("archive/events","es"),"es");
 assert.equal(loc("reiki/free-energy-healing","es"),"es");
 assert.equal(loc("reiki/master-shamanic-healing","es"),"en");
 assert.equal(loc("mysteries/egypt/high-wisdom","es"),"es");
 assert.equal(loc("traditions/egypt","es"),"es");
 assert.equal(loc("traditions/greece","es"),"es");
 assert.equal(loc("history/student-experiences","es"),"es");
 assert.equal(loc("archive/circle-of-eros","es"),"ru");
 assert.equal(loc("reiki/tantra-reiki","es"),"en");
 const russian=c.findAcademyRecord("symbolic/scandinavian-mysteries","es");
 assert.equal(c.academyPublicContentLanguage(russian,"en"),"en");
 assert.equal(c.academyPublicContentLanguage(russian,"ru"),"ru");
 assert.equal(c.academyPublicContentLanguage({...russian,sourceUrl:"https://example.test/unknown"},"es"),"ru");
 const english=c.findAcademyRecord("mysteries/archetypes-of-gods","es");
 assert.equal(c.academyPublicContentLanguage({...english,sourceUrl:"https://example.test/unknown"},"es"),"en");
 const drifted=await catalogue(source=>source.replace("The first step is to clarify the situation and define a concrete question or intention.","The first step is to clarify the exact situation and define a concrete question or intention."));
 assert.equal(drifted.academyPublicContentLanguage(drifted.findAcademyRecord("mysteries/archetypes-of-gods","es"),"es"),"en");
 // Preserve all UI page-shell languages while marking only actual reading and outline content.
 const component=await readFile(new URL("../components/academy-record-page.tsx",import.meta.url),"utf8");
 assert.match(component,/<main[^\n]+lang=\{locale\}>/);
 assert.match(component,/const publicContentLanguage = academyPublicContentLanguage\(record, locale\)/);
 assert.match(component,/<div className="academy-source-content" lang=\{publicContentLanguage\}>\{renderBlocks\(publicBlocks\)\}/);
 assert.match(component,/<a href=\{"#academy-section-" \+ index\} lang=\{publicContentLanguage\}>\{block.text\}<\/a>/);
 assert.match(component,/<p className="academy-empty-source">\{text.noContent\}<\/p>/);
});

test("Spanish Maya, Slavic and Zoroastrian records retain source-pinned historical curricula", async () => {
 const c=await catalogue();
 const cases=[
  ["mysteries/maya-aztec/feathered-serpent",17,"Misterios mayas y aztecas. El susurro de la Serpiente Emplumada"],
  ["mysteries/slavic/fairy-tales-mysteries",14,"Cuentos y misterios eslavos"],
  ["mysteries/zoroastrism/eastern-magic",8,"Zoroastrismo y magia de Oriente"],
 ];
 const shown=new Set(c.preferredAcademyRecords("es").map(r=>r.routeKey));
 for(const [key,count,title] of cases){
  const r=c.findAcademyRecord(key,"es"),orig=structuredClone(r),media=structuredClone(c.mediaForRecord(r));
  assert.equal(r.sourceLocale,"ru");
  const ru=c.academyPublicBlocks(r,"ru"),en=c.academyPublicBlocks(r,"en"),es=c.academyPublicBlocks(r,"es");
  const drift={...r,sourceUrl:"https://example.test/drift"};
  const raw=c.academyPublicBlocks(drift,"es");
  assert.equal(es.length,count);assert.equal(es[0].text,title);assert.deepEqual(es.map(b=>b.type),raw.map(b=>b.type));
  assert.ok(es.every(b=>!/\p{Script=Cyrillic}/u.test(b.text)));
  assert.ok(shown.has(key));assert.equal(c.academyPublicContentLanguage(r,"es"),"es");
  assert.match(c.sourceLanguageNotice(r,"es"),/Traducción al español del original ruso de PsiMaster/);
  assert.equal(c.sourceLanguageNotice(drift,"es"),"Material original en ruso.");
  assert.equal(c.academyPublicContentLanguage(drift,"es"),"ru");
  assert.deepEqual(c.academyPublicBlocks(r,"ru"),ru);assert.deepEqual(c.academyPublicBlocks(r,"en"),en);
  assert.deepEqual(c.mediaForRecord(r),media);assert.deepEqual(r,orig);
  assert.equal(c.academyPublicOmittedCount(r,"es"),c.academyPublicOmittedCount(drift,"es"));
 }
});

test("Spanish Egyptian, Greco-Roman and Slavic studies preserve complete historical curricula and source isolation", async () => {
 const c=await catalogue();
 const cases=[
  ["mysteries/egypt/high-wisdom",17,"La sabiduría superior de los dioses egipcios"],
  ["mysteries/greece-rome/beauty-and-power",32,"Belleza y poder de la Antigüedad: Grecia y Roma"],
  ["mysteries/slavic/shamanism",17,"Chamanismo eslavo"],
 ];
 const shown=new Set(c.preferredAcademyRecords("es").map(r=>r.routeKey));
 for(const [key,count,title] of cases){
  const r=c.findAcademyRecord(key,"es"),orig=structuredClone(r),media=structuredClone(c.mediaForRecord(r));
  const ru=c.academyPublicBlocks(r,"ru"),en=c.academyPublicBlocks(r,"en"),es=c.academyPublicBlocks(r,"es");
  const drift={...r,sourceUrl:"https://example.test/drift"};
  const raw=c.academyPublicBlocks(drift,"es");
  assert.equal(r.sourceLocale,"ru");assert.equal(es.length,count);assert.equal(es[0].text,title);
  assert.deepEqual(es.map(b=>b.type),raw.map(b=>b.type));
  assert.ok(es.every(b=>!/\p{Script=Cyrillic}/u.test(b.text)));
  assert.ok(shown.has(key));assert.equal(c.academyPublicContentLanguage(r,"es"),"es");
  assert.match(c.sourceLanguageNotice(r,"es"),/Traducción al español del original ruso de PsiMaster/);
  assert.equal(c.sourceLanguageNotice(drift,"es"),"Material original en ruso.");
  assert.equal(c.academyPublicContentLanguage(drift,"es"),"ru");
  assert.deepEqual(c.academyPublicBlocks(r,"ru"),ru);assert.deepEqual(c.academyPublicBlocks(r,"en"),en);
  assert.deepEqual(c.mediaForRecord(r),media);assert.deepEqual(r,orig);
  assert.equal(c.academyPublicOmittedCount(r,"es"),c.academyPublicOmittedCount(drift,"es"));
 }
 const egypt=c.findAcademyRecord("mysteries/egypt/high-wisdom","es");
 assert.match(c.academyPublicBlocks(egypt,"es")[1].text,/sin las antiguas promesas de curación ni de efectos sobrenaturales/);
 const slavic=c.findAcademyRecord("mysteries/slavic/shamanism","es");
 assert.match(c.academyPublicBlocks(slavic,"es")[1].text,/no como técnicas sobrenaturales comprobadas/);
});

test("Spanish applied studies preserve historical archetypal and business source order",async()=>{
 const c=await catalogue();
 const cases=[
  ["applied/archetypal-therapy/big-figures",24,"Grandes figuras"],
  ["applied/archetypal-therapy/program",11,"Curso de terapia arquetípica"],
  ["applied/business/demiurges-of-creation",10,"Demiurgos de la creación. Hipnocoaching para empresas"],
 ];
 const shown=new Set(c.preferredAcademyRecords("es").map(r=>r.routeKey));
 for(const [key,count,title] of cases){
  const r=c.findAcademyRecord(key,"es"),orig=structuredClone(r),media=structuredClone(c.mediaForRecord(r));
  const ru=c.academyPublicBlocks(r,"ru"),en=c.academyPublicBlocks(r,"en"),es=c.academyPublicBlocks(r,"es");
  const drift={...r,sourceUrl:"https://example.test/drift"},raw=c.academyPublicBlocks(drift,"es");
  assert.equal(r.sourceLocale,"ru");assert.equal(es.length,count);assert.equal(es[0].text,title);
  assert.deepEqual(es.map(b=>b.type),raw.map(b=>b.type));assert.ok(es.every(b=>!/\p{Script=Cyrillic}/u.test(b.text)));
  assert.ok(shown.has(key));assert.equal(c.academyPublicContentLanguage(r,"es"),"es");
  assert.match(c.sourceLanguageNotice(r,"es"),/Traducción al español del original ruso de PsiMaster/);
  assert.equal(c.sourceLanguageNotice(drift,"es"),"Material original en ruso.");
  assert.equal(c.academyPublicContentLanguage(drift,"es"),"ru");
  assert.deepEqual(c.academyPublicBlocks(r,"ru"),ru);assert.deepEqual(c.academyPublicBlocks(r,"en"),en);
  assert.deepEqual(c.mediaForRecord(r),media);assert.deepEqual(r,orig);
  assert.equal(c.academyPublicOmittedCount(r,"es"),c.academyPublicOmittedCount(drift,"es"));
 }
 const r=c.findAcademyRecord("applied/archetypal-therapy/big-figures","es");
 assert.match(c.academyPublicBlocks(r,"es")[21].text,/temas simbólicos, no promesas médicas/);
});

test("Spanish historical imagery and therapy curricula preserve source cautions, order and access",async()=>{
 const c=await catalogue();
 const cases=[
  ["applied/body-psychotherapy-bodynamics",9,"Psicoterapia corporal (Bodinámica)"],
  ["applied/imagery-therapy-symboldrama",13,"Terapia mediante imágenes. Simbolodrama"],
  ["applied/hypnotherapy-regressions",8,"Hipnoterapia y regresiones a vidas pasadas"],
 ];
 const shown=new Set(c.preferredAcademyRecords("es").map(r=>r.routeKey));
 for(const [key,count,title] of cases){
  const r=c.findAcademyRecord(key,"es"),orig=structuredClone(r),media=structuredClone(c.mediaForRecord(r));
  const ru=c.academyPublicBlocks(r,"ru"),en=c.academyPublicBlocks(r,"en"),es=c.academyPublicBlocks(r,"es");
  const drift={...r,sourceUrl:"https://example.test/drift"},raw=c.academyPublicBlocks(drift,"es");
  assert.equal(r.sourceLocale,"ru");assert.equal(es.length,count);assert.equal(es[0].text,title);
  assert.deepEqual(es.map(b=>b.type),raw.map(b=>b.type));assert.ok(es.every(b=>!/\p{Script=Cyrillic}/u.test(b.text)));
  assert.ok(shown.has(key));assert.equal(c.academyPublicContentLanguage(r,"es"),"es");
  assert.match(c.sourceLanguageNotice(r,"es"),/Traducción al español del original ruso de PsiMaster/);
  assert.equal(c.sourceLanguageNotice(drift,"es"),"Material original en ruso.");
  assert.equal(c.academyPublicContentLanguage(drift,"es"),"ru");
  assert.deepEqual(c.academyPublicBlocks(r,"ru"),ru);assert.deepEqual(c.academyPublicBlocks(r,"en"),en);
  assert.deepEqual(c.mediaForRecord(r),media);assert.deepEqual(r,orig);
  assert.equal(c.academyPublicOmittedCount(r,"es"),c.academyPublicOmittedCount(drift,"es"));
 }
 const block=(key,i)=>c.academyPublicBlocks(c.findAcademyRecord(key,"es"),"es")[i].text;
 assert.match(block("applied/body-psychotherapy-bodynamics",8),/sin promesas de curación/);
 assert.match(block("applied/imagery-therapy-symboldrama",12),/No se reproducen las antiguas garantías médicas/);
 assert.match(block("applied/hypnotherapy-regressions",3),/no como afirmación de su realidad objetiva/);
});

test("Spanish historical mysteries and goal studies preserve exact Russian archive blocks",async()=>{
 const c=await catalogue();
 const cases=[
  ["mysteries/egyptian-hypno-course",18,"Curso egipcio: ocho pasos"],
  ["mysteries/guidance-of-gods",13,"Orientación de los dioses: lectura arquetípica"],
  ["mysteries/initiations",14,"Misterios e iniciaciones: panorama general"],
 ];
 const shown=new Set(c.preferredAcademyRecords("es").map(r=>r.routeKey));
 for(const [key,count,title] of cases){
  const r=c.findAcademyRecord(key,"es"),orig=structuredClone(r),media=structuredClone(c.mediaForRecord(r));
  const ru=c.academyPublicBlocks(r,"ru"),en=c.academyPublicBlocks(r,"en"),es=c.academyPublicBlocks(r,"es");
  const drift={...r,sourceUrl:"https://example.test/drift"},raw=c.academyPublicBlocks(drift,"es");
  assert.equal(r.sourceLocale,"ru");assert.equal(es.length,count);assert.equal(es[0].text,title);
  assert.deepEqual(es.map(b=>b.type),raw.map(b=>b.type));assert.ok(es.every(b=>!/\p{Script=Cyrillic}/u.test(b.text)));
  assert.ok(shown.has(key));assert.equal(c.academyPublicContentLanguage(r,"es"),"es");
  assert.match(c.sourceLanguageNotice(r,"es"),/Traducción al español del original ruso de PsiTrends/);
  assert.equal(c.sourceLanguageNotice(drift,"es"),"Material original en ruso.");
  assert.equal(c.academyPublicContentLanguage(drift,"es"),"ru");
  assert.deepEqual(c.academyPublicBlocks(r,"ru"),ru);assert.deepEqual(c.academyPublicBlocks(r,"en"),en);
  assert.deepEqual(c.mediaForRecord(r),media);assert.deepEqual(r,orig);
  assert.equal(c.academyPublicOmittedCount(r,"es"),c.academyPublicOmittedCount(drift,"es"));
 }
});

test("Spanish energy studies and Egyptian archive preserve historical attribution and health cautions",async()=>{
 const c=await catalogue();
 const cases=[
  ["applied/energy-massage",7,"Curso de masajes energéticos"],
  ["traditions/egypt",18,"Misterios de Egipto"],
 ];
 const shown=new Set(c.preferredAcademyRecords("es").map(r=>r.routeKey));
 for(const [key,count,title] of cases){
  const r=c.findAcademyRecord(key,"es"),orig=structuredClone(r),media=structuredClone(c.mediaForRecord(r));
  const ru=c.academyPublicBlocks(r,"ru"),en=c.academyPublicBlocks(r,"en"),es=c.academyPublicBlocks(r,"es");
  const drift={...r,sourceUrl:"https://example.test/drift"},raw=c.academyPublicBlocks(drift,"es");
  assert.equal(r.sourceLocale,"ru");assert.equal(es.length,count);assert.equal(es[0].text,title);
  assert.deepEqual(es.map(b=>b.type),raw.map(b=>b.type));assert.ok(es.every(b=>!/\p{Script=Cyrillic}/u.test(b.text)));
  assert.ok(shown.has(key));assert.equal(c.academyPublicContentLanguage(r,"es"),"es");
  assert.match(c.sourceLanguageNotice(r,"es"),/Traducción al español del original ruso de Psi(?:Master|Trends)/);
  assert.equal(c.sourceLanguageNotice(drift,"es"),"Material original en ruso.");
  assert.equal(c.academyPublicContentLanguage(drift,"es"),"ru");
  assert.deepEqual(c.academyPublicBlocks(r,"ru"),ru);assert.deepEqual(c.academyPublicBlocks(r,"en"),en);
  assert.deepEqual(c.mediaForRecord(r),media);assert.deepEqual(r,orig);
  assert.equal(c.academyPublicOmittedCount(r,"es"),c.academyPublicOmittedCount(drift,"es"));
 }
 const b=(key,i)=>c.academyPublicBlocks(c.findAcademyRecord(key,"es"),"es")[i].text;
 assert.match(b("applied/energy-massage",6),/No se presenta como masaje médico ni tratamiento/);
 assert.match(b("traditions/egypt",2),/no hechos históricos ni efectos demostrados/);
 assert.match(b("traditions/egypt",14),/no es una promesa de salud/);
});

test("Spanish Mirrorland and Magister programme maps keep exact historical scope",async()=>{
 const c=await catalogue();
 const shown=new Set(c.preferredAcademyRecords("es").map(r=>r.routeKey));
 for(const [key,count,sourceLocale,title] of [
  ["applied/imagery-therapy/mirrorland",23,"ru","Terapia mediante imágenes — Al otro lado del espejo"],
  ["path/magister-archetypal-therapies",36,"en","Magíster de terapias chamánicas — mapa del programa"],
 ]){
  const r=c.findAcademyRecord(key,"es"),original=structuredClone(r),media=structuredClone(c.mediaForRecord(r));
  const en=c.academyPublicBlocks(r,"en"),ru=c.academyPublicBlocks(r,"ru"),es=c.academyPublicBlocks(r,"es");
  const drift={...r,sourceUrl:"https://example.test/drift"},raw=c.academyPublicBlocks(drift,"es");
  assert.equal(r.sourceLocale,sourceLocale);assert.equal(es.length,count);assert.equal(es[0].text,title);
  assert.deepEqual(es.map(b=>b.type),raw.map(b=>b.type));assert.ok(es.every(b=>!/\p{Script=Cyrillic}/u.test(b.text)));
  assert.ok(shown.has(key));assert.equal(c.academyPublicContentLanguage(r,"es"),"es");
  assert.match(c.sourceLanguageNotice(r,"es"),/Traducción al español del original/);
  assert.equal(c.academyPublicContentLanguage(drift,"es"),sourceLocale);
  assert.deepEqual(c.academyPublicBlocks(r,"en"),en);assert.deepEqual(c.academyPublicBlocks(r,"ru"),ru);
  assert.deepEqual(c.mediaForRecord(r),media);assert.deepEqual(r,original);
  assert.equal(c.academyPublicOmittedCount(r,"es"),c.academyPublicOmittedCount(drift,"es"));
 }
 assert.match(c.academyPublicBlocks(c.findAcademyRecord("applied/imagery-therapy/mirrorland","es"),"es")[1].text,/sin las antiguas garantías terapéuticas/);
 assert.match(c.academyPublicBlocks(c.findAcademyRecord("path/magister-archetypal-therapies","es"),"es")[11].text,/no facultades o efectos demostrados/);
});

test("Spanish historical London festival and Constellations preserve dates and archive status",async()=>{
 const c=await catalogue();
 for(const [key,count,title] of [
  ["archive/constellations-of-love",17,"Constelaciones del amor — programa histórico"],
  ["archive/festival",17,"Festival de Londres de Artes Holísticas de los Templos — archivo histórico"],
  ["archive/festival-details",15,"Detalles del festival — notas del programa histórico"],
 ]){
  const r=c.findAcademyRecord(key,"es"),original=structuredClone(r),media=structuredClone(c.mediaForRecord(r));
  const en=c.academyPublicBlocks(r,"en"),ru=c.academyPublicBlocks(r,"ru"),es=c.academyPublicBlocks(r,"es");
  assert.equal(r.sourceLocale,"en");assert.equal(r.status,"historical");assert.equal(es.length,count);assert.equal(es[0].text,title);
  assert.deepEqual(es.map(b=>b.type),en.map(b=>b.type));assert.equal(c.academyPublicContentLanguage(r,"es"),"es");
  assert.match(c.sourceLanguageNotice(r,"es"),/programa histórico.*no confirma una convocatoria actual/i);
  assert.deepEqual(c.academyPublicBlocks({...r,sourceUrl:"https://example.test/drift"},"es"),en);
  assert.deepEqual(c.academyPublicBlocks(r,"en"),en);assert.deepEqual(c.academyPublicBlocks(r,"ru"),ru);
  assert.deepEqual(c.mediaForRecord(r),media);assert.deepEqual(r,original);
 }
 const body=c.academyPublicBlocks(c.findAcademyRecord("archive/festival","es"),"es");
 assert.match(body[1].text,/9 al 15 de julio/);assert.doesNotMatch(body[1].text,/20\d{2}/);
 assert.match(c.academyPublicBlocks(c.findAcademyRecord("archive/constellations-of-love","es"),"es")[16].text,/no como diagnóstico ni como garantía terapéutica/);
});

test("Spanish video archive translates text only, not audio or availability",async()=>{
 const c=await catalogue();
 for(const [key,count,title,mediaCount] of [
 ["videos/egypt-osiris",10,"Curso del sacerdocio de Egipto. Osiris",8],
 ["videos/greek-mysteries-demeter",8,"Curso de misterios griegos. El canal de Deméter.",6],
 ["videos/greek-mysteries-dionysus",10,"Curso de los misterios de Dioniso",8],
 ["videos/maya-archetypes",9,"Arquetipos mayas",7],
 ]){
  const r=c.findAcademyRecord(key,"es"),original=structuredClone(r),media=structuredClone(c.mediaForRecord(r));
  const ru=c.academyPublicBlocks(r,"ru"),en=c.academyPublicBlocks(r,"en"),es=c.academyPublicBlocks(r,"es");
  assert.equal(r.sourceLocale,"ru");assert.equal(r.status,"availability_unknown");assert.equal(es.length,count);assert.equal(es[0].text,title);
  assert.equal(media.length,mediaCount);assert.deepEqual(es.map(b=>b.type),ru.map(b=>b.type));assert.equal(c.academyPublicContentLanguage(r,"es"),"es");
  assert.match(c.sourceLanguageNotice(r,"es"),/Solo se traduce el texto del catálogo/);
  assert.match(c.sourceLanguageNotice(r,"es"),/grabaciones conservan su idioma y disponibilidad originales/);
  assert.deepEqual(c.academyPublicBlocks({...r,sourceUrl:"https://example.test/drift"},"es"),ru);
  assert.deepEqual(c.academyPublicBlocks(r,"en"),en);assert.deepEqual(c.academyPublicBlocks(r,"ru"),ru);
  assert.deepEqual(c.mediaForRecord(r),media);assert.deepEqual(r,original);
 }
});

test("Spanish remaining video indexes keep unavailable recordings and source warnings",async()=>{
 const c=await catalogue();
 for(const [key,count,title,mediaCount] of [
 ["videos/energy-pump-ups",10,"Videocurso «Recargas energéticas» — estructura conservada",3],
 ["videos/planetary-power",14,"Curso El poder de los planetas",12],
 ["videos/strength-protection",10,"Meditaciones de fuerza y protección",8],
 ]){
  const r=c.findAcademyRecord(key,"es"),original=structuredClone(r),media=structuredClone(c.mediaForRecord(r));
  const ru=c.academyPublicBlocks(r,"ru"),en=c.academyPublicBlocks(r,"en"),es=c.academyPublicBlocks(r,"es");
  assert.equal(r.sourceLocale,"ru");assert.equal(r.status,"availability_unknown");assert.equal(es.length,count);assert.equal(es[0].text,title);
  assert.equal(media.length,mediaCount);assert.deepEqual(es.map(b=>b.type),ru.map(b=>b.type));assert.equal(c.academyPublicContentLanguage(r,"es"),"es");
  assert.match(c.sourceLanguageNotice(r,"es"),/grabaciones conservan su idioma y disponibilidad originales/);
  assert.deepEqual(c.academyPublicBlocks({...r,sourceUrl:"https://example.test/drift"},"es"),ru);
  assert.deepEqual(c.academyPublicBlocks(r,"en"),en);assert.deepEqual(c.academyPublicBlocks(r,"ru"),ru);
  assert.deepEqual(c.mediaForRecord(r),media);assert.deepEqual(r,original);
 }
 const index=c.academyPublicBlocks(c.findAcademyRecord("videos/energy-pump-ups","es"),"es");
 assert.match(index[1].text,/no inventa las descripciones/);
 assert.match(index[9].text,/disponibilidad de los vídeos originales requiere una recuperación independiente/);
});

test("Spanish Greek tradition preserves historical attribution, structure and no clinical claim",async()=>{
 const c=await catalogue(),key="traditions/greece",r=c.findAcademyRecord(key,"es");
 const original=structuredClone(r),media=structuredClone(c.mediaForRecord(r)),ru=c.academyPublicBlocks(r,"ru"),en=c.academyPublicBlocks(r,"en"),es=c.academyPublicBlocks(r,"es");
 assert.equal(r.sourceLocale,"ru");assert.equal(r.status,"availability_unknown");assert.equal(es.length,58);assert.equal(es[0].text,"Misterios de Grecia");
 assert.deepEqual(es.map(b=>b.type),ru.map(b=>b.type));assert.equal(c.academyPublicContentLanguage(r,"es"),"es");
 assert.match(c.sourceLanguageNotice(r,"es"),/no implica efectos comprobados ni confirma una convocatoria actual/);
 assert.match(es[4].text,/no se trata de un hecho histórico demostrado/);
 assert.match(es[8].text,/no tratamiento ni efecto clínico demostrado/);
 assert.match(es[17].text,/no como diagnóstico ni tratamiento comprobado/);
 assert.match(es[20].text,/ocho sesiones/);assert.equal(es[57].text,"— Canal de Poseidón");
 assert.deepEqual(c.academyPublicBlocks({...r,sourceUrl:"https://example.test/drift"},"es"),ru);
 assert.deepEqual(c.academyPublicBlocks(r,"en"),en);assert.deepEqual(c.academyPublicBlocks(r,"ru"),ru);assert.deepEqual(c.mediaForRecord(r),media);assert.deepEqual(r,original);
});

test("Spanish historical relationship curricula preserve limits and original programme structure",async()=>{
 const c=await catalogue();
 for(const [key,count,title] of [
 ["applied/sexual-energy-greek-gods",11,"Energía sexual y dioses griegos del amor"],
 ["applied/tantric-healing",15,"Sanación tántrica"],
 ["mysteries/hypno-love",18,"Hipnocoaching del amor — estructura del curso"],
 ]){
  const r=c.findAcademyRecord(key,"es"),original=structuredClone(r),media=structuredClone(c.mediaForRecord(r));
  const ru=c.academyPublicBlocks(r,"ru"),en=c.academyPublicBlocks(r,"en"),es=c.academyPublicBlocks(r,"es");
  assert.equal(r.sourceLocale,"ru");assert.equal(es.length,count);assert.equal(es[0].text,title);
  assert.deepEqual(es.map(b=>b.type),ru.map(b=>b.type));assert.equal(c.academyPublicContentLanguage(r,"es"),"es");
  assert.match(c.sourceLanguageNotice(r,"es"),/no implica efectos comprobados ni confirma una convocatoria actual/);
  assert.deepEqual(c.academyPublicBlocks({...r,sourceUrl:"https://example.test/drift"},"es"),ru);
  assert.deepEqual(c.academyPublicBlocks(r,"en"),en);assert.deepEqual(c.academyPublicBlocks(r,"ru"),ru);
  assert.deepEqual(c.mediaForRecord(r),media);assert.deepEqual(r,original);
 }
 assert.match(c.academyPublicBlocks(c.findAcademyRecord("applied/sexual-energy-greek-gods","es"),"es")[10].text,/Se han excluido las afirmaciones sobre la salud/);
 assert.match(c.academyPublicBlocks(c.findAcademyRecord("applied/tantric-healing","es"),"es")[1].text,/no se presenta como tratamiento médico/);
});

test("Spanish historical events and student archive preserve past dates, privacy and non-guarantees",async()=>{
 const c=await catalogue();
 for(const [key,count,sourceLocale,title] of [
 ["archive/events",86,"en","Academia de Terapia Arquetípica — eventos históricos"],
 ["history/student-experiences",3,"ru","Testimonios históricos de estudiantes"],
 ]){
  const r=c.findAcademyRecord(key,"es"),original=structuredClone(r),media=structuredClone(c.mediaForRecord(r));
  const ru=c.academyPublicBlocks(r,"ru"),en=c.academyPublicBlocks(r,"en"),es=c.academyPublicBlocks(r,"es"),raw=sourceLocale==="en"?en:ru;
  assert.equal(r.sourceLocale,sourceLocale);assert.equal(es.length,count);assert.equal(es[0].text,title);
  assert.deepEqual(es.map(b=>b.type),raw.map(b=>b.type));assert.equal(c.academyPublicContentLanguage(r,"es"),"es");
  assert.match(c.sourceLanguageNotice(r,"es"),/no es una convocatoria actual/);
  assert.deepEqual(c.academyPublicBlocks({...r,sourceUrl:"https://example.test/drift"},"es"),raw);
  assert.deepEqual(c.academyPublicBlocks(r,"en"),en);assert.deepEqual(c.academyPublicBlocks(r,"ru"),ru);
  assert.deepEqual(c.mediaForRecord(r),media);assert.deepEqual(r,original);
 }
 const ev=c.academyPublicBlocks(c.findAcademyRecord("archive/events","es"),"es");
 assert.match(ev[1].text,/agosto de 2023/);assert.match(ev[8].text,/20 £.*50–100 £.*No son precios actuales/);
 assert.match(ev[35].text,/no se debe utilizar el enlace histórico para transmitir datos personales/);
 assert.match(ev[46].text,/no resultados verificados ni garantías/);
 assert.doesNotMatch(ev.map(p=>p.text).join(" "),/07858362877/);
 assert.match(ev[82].text,/no se publica aquí como contacto actual/);
 const st=c.academyPublicBlocks(c.findAcademyRecord("history/student-experiences","es"),"es");
 assert.match(st[1].text,/tres testimonios públicos en vídeo/);assert.match(st[2].text,/no garantizan resultados/);
});

test("Spanish introductory Reiki archive preserves fragmented source and five recovered modules",async()=>{
 const c=await catalogue(),r=c.findAcademyRecord("reiki/free-energy-healing","es"),original=structuredClone(r),media=structuredClone(c.mediaForRecord(r));
 const en=c.academyPublicBlocks(r,"en"),ru=c.academyPublicBlocks(r,"ru"),es=c.academyPublicBlocks(r,"es");
 assert.equal(r.sourceLocale,"en");assert.equal(r.status,"availability_unknown");assert.equal(es.length,92);assert.equal(es[0].text,"Escuela de Reiki chamánico");
 assert.deepEqual(es.map(b=>b.type),en.map(b=>b.type));assert.equal(c.academyPublicContentLanguage(r,"es"),"es");
 assert.match(c.sourceLanguageNotice(r,"es"),/no se certifican credenciales, facultades ni efectos clínicos/);
 assert.match(es[17].text,/no como credencial verificada/);
 assert.match(es[56].text,/sin verificar esas afirmaciones ni presentar las capacidades psíquicas como demostradas/);
 assert.match(es[79].text,/cinco iniciaciones/);assert.equal(es[89].text,"5 — Ritual egipcio");
 assert.match(es[88].text,/no se presenta como tratamiento médico/);
 assert.match(es[91].text,/Esas afirmaciones no se trasladan aquí/);
 assert.deepEqual(c.academyPublicBlocks({...r,sourceUrl:"https://example.test/drift"},"es"),en);
 assert.deepEqual(c.academyPublicBlocks(r,"en"),en);assert.deepEqual(c.academyPublicBlocks(r,"ru"),ru);
 assert.deepEqual(c.mediaForRecord(r),media);assert.deepEqual(r,original);
});
