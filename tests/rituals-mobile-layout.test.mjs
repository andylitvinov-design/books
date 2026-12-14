import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";
import test from "node:test";
const read = p => readFileSync(p,"utf8");
const source=read("components/rituals-panel.tsx");
const data=JSON.parse(source.match(/const directions = ([\s\S]*?) as const;/)[1]);
test("Rituals: approved order, translations, distinct detail screens and local resource paths",()=>{
  assert.deepEqual(data.map(x=>x.id),["reiki-support","situation-support","personal-power","mysteries-initiations"]);
  for(const row of data){
    assert.ok(existsSync("public/images/holistic-house/"+row.image),row.image);
    assert.ok(row.links.length>=3);
    for(const locale of ["en","ru","es"]){
      assert.equal(row.labels[locale].length,4);
      assert.ok(row.labels[locale].every(Boolean));
      for(const item of [...row.links,row.primary]){assert.ok(item[locale]);assert.match(item.path,/^\/(?!\/)/);}
    }
  }
  for(const id of ["data-ritual-shortcut","data-ritual-option","data-ritual-detail","data-ritual-material","data-ritual-primary","data-rituals-personalized"]) assert.ok(source.includes(id),id);
  assert.ok(source.includes('id={direction.id}'));
  assert.ok(source.includes('href={"#"+direction.id}'));
  assert.ok(source.includes('"/services/remote-energy-support"'));
  assert.ok(read("components/reiki-service-sections.tsx").includes('if (section === "rituals") return <RitualsPanel locale={locale} />'));
  assert.ok(read("components/principles-of-energywork.tsx").includes('selection={academySelection(program,section)}'));
  assert.ok(read("components/academy-section-page.tsx").includes('root+"?section=rituals"'));
});
test("No invented booking, data storage or automatic provider call; mobile focus and wrap retained",()=>{
  assert.ok(source.includes('getShamanicServiceHint("rituals", locale, value)'));
  assert.ok(source.includes("MessengerDictationButton"));
  assert.doesNotMatch(source,/localStorage|sessionStorage|fetch\(/);
  assert.ok(source.includes("not a booked session"));
  const css=read("components/rituals-panel.module.css");
  for(const rule of ["max-width:354px","min-width:700px","focus-visible","scroll-margin-top","minmax(0,1fr)"]) assert.ok(css.includes(rule));
});
