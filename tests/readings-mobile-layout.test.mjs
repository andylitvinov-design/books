import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";
import test from "node:test";
const read = p => readFileSync(p, "utf8");
const panel = read("components/readings-panel.tsx");
const css = read("components/readings-panel.module.css");
test("Readings uses the existing section, retains four working options and the personal reading destination", () => {
  assert.match(read("components/reiki-service-sections.tsx"), /if \(section === "readings"\) return <ReadingsPanel locale=\{locale\}/);
  assert.deepEqual([...panel.matchAll(/\{ id: "([^"]+)"/g)].map(m=>m[1]),["iching","tao","tarot","business"]);
  for (const href of ["/holistic-support#dao-guidance","/services/spiritual-reading#spiritual-tao","/services/spiritual-reading#spiritual-tarot","/shamanica/business"]) assert.ok(panel.includes(href));
  assert.match(panel,/Business Analyses & Hints/);
  assert.doesNotMatch(panel,/Cycles & Timing/);
  assert.match(panel,/data-readings-personalized/);
  for (const image of panel.matchAll(/art \+ "([^"]+)"/g)) assert.ok(existsSync("public/images/holistic-house/"+image[1]),image[1]);
});
test("Readings keeps four upper navigation buttons, local editable questions and deliberate dictation", () => {
  assert.match(read("components/principles-of-energywork.tsx"),/AcademyNavigation locale=\{locale\} selection=\{academySelection\(program,section\)\}/);
  assert.match(panel,/mode === "free" \? card\.id === "iching" : card\.id !== "iching"/);
  assert.match(panel,/mode !== "free" && <Link/);
  assert.match(panel,/getShamanicServiceHint\("guidance", locale, value\)/);
  assert.match(panel,/MessengerDictationButton/);
  assert.doesNotMatch(panel,/localStorage|sessionStorage|fetch\(/);
  assert.match(panel,/not a personal reading from a master/);
  assert.match(css, /max-width:354px/);
  assert.match(css, /min-width:700px/);
  assert.match(css, /focus-visible/);
  for(const locale of ["en","ru","es"]) assert.match(panel,new RegExp(locale+": \\["));
});
