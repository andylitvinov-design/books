import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
const read=p=>readFileSync(new URL("../"+p,import.meta.url),"utf8");
test("cream Shamanic landing keeps six functional categories, places four before featured catalogue",()=>{
 const s=read("components/shamanica-mobile.tsx"),css=read("components/shamanica-mobile.module.css");
 assert.match(s,/data-shamanic-artifact-hero/);
 assert.match(s,/data-shamanic-featured-artifacts/);
 assert.match(s,/href="#shamanic-artifact-list"/);
 assert.match(s,/id="shamanic-artifact-list"/);
 assert.match(s,/Request Session/);
 assert.match(s,/aria-expanded=\{requestOpen\}/);
 assert.match(s,/hidden=\{!requestOpen\}/);
 assert.match(s,/whatsappEnquiryUrl\(/);
 assert.match(s,/telegramEnquiryUrlFromWhatsApp\(whatsapp\)/);
 assert.match(s,/featuredArtifacts\.map/);
 for(const key of ["guidance","rituals","remedies","mysteries","energy","academy"]) assert.ok(read("lib/shamanica-personal-catalog.ts").includes('id:"'+key+'"'));
 for(const key of ["personal","fu","mandala"])assert.ok(s.includes('id:"'+key+'"'));
 assert.match(css,/SHAMANIC_ARTIFACT_CREAM_20261127/);
 assert.match(css,/grid-template-columns:33% minmax\(0,1fr\)/);
 const slides=read("lib/shamanic-landing-slides.ts");
 const names=["AI Taoist Advice","AI Homeopath Advice","Live Reading","Shamanic Artifacts"];
 const positions=names.map(name=>slides.indexOf('title: "'+name+'"'));
 assert.ok(positions.every(pos=>pos>=0));
 assert.deepEqual(positions,[...positions].sort((a,b)=>a-b));
 assert.match(s,/href=\{"#" \+ slide\.id\}/);
 assert.match(s,/ShamanicServiceSlide key=\{slide\.id\}/);
 assert.ok(s.indexOf('href={"#" + slide.id}')<s.indexOf('id="shamanic-artifact-list"'));
 assert.ok(s.indexOf('id="shamanic-artifact-list"')<s.indexOf("data-shamanic-more-practices"));
 assert.ok(s.indexOf("data-shamanic-more-practices")<s.indexOf("<ShamanicServiceSlide"));
 assert.match(css,/shamanic-owner-artifact-hero-20261127\.webp/);
 assert.match(css,/shamanic-owner-category-crops-20261127\.webp/);
 assert.match(css,/aspect-ratio:1;min-height:0/);
 assert.match(css,/background-size:cover/);
 assert.match(css,/\.sessionContact\[hidden\]\{display:none\}/);
 assert.match(s,/ShamanicaBusinessContent locale=\{locale\}/);
});

// The native anchor stays inert only on a newly restored history document.
import {createShamanicFragmentReadiness} from "../lib/shamanic-fragment-readiness.mjs";
function fake(type,readyState){let seq=0;const pending=new Map(),events=new Map();const w={document:{readyState},performance:{getEntriesByType:()=>[{type}]},requestAnimationFrame(fn){pending.set(++seq,fn);return seq},cancelAnimationFrame(id){pending.delete(id)},addEventListener(k,fn){events.set(k,fn)},removeEventListener(k,fn){if(events.get(k)===fn)events.delete(k)}};return {w,show:()=>events.get("pageshow")?.(),frame:()=>{const jobs=[...pending.values()];pending.clear();jobs.forEach(fn=>fn())},pending,events}}
test("Shamanica history restoration does not race native fragment clicks",()=>{
 for(const [type,doc] of [["navigate","interactive"],["reload","complete"],["back_forward","interactive"],["back_forward","complete"]]){
  const f=fake(type,doc);let notified=0;const gate=createShamanicFragmentReadiness(()=>f.w);
  const cleanup=gate.subscribe(()=>notified++);
  if(type!=="back_forward"){assert.equal(gate.ready(),true);assert.equal(notified,0)}
  else{assert.equal(gate.ready(),false);if(doc==="interactive"){f.frame();assert.equal(gate.ready(),false);f.w.document.readyState="complete";f.show()}f.frame();assert.equal(gate.ready(),false);f.frame();assert.equal(gate.ready(),true);assert.equal(notified,1)}
  cleanup();assert.equal(f.pending.size,0);assert.equal(f.events.size,0);
 }
 assert.equal(createShamanicFragmentReadiness(()=>null).ready(),false);
 const f=fake("back_forward","complete");const gate=createShamanicFragmentReadiness(()=>f.w);let called=0;const off=gate.subscribe(()=>called++);off();f.frame();f.frame();assert.equal(called,0);assert.equal(gate.ready(),false);
 const source=read("components/shamanica-mobile.tsx");assert.match(source,/createShamanicFragmentReadiness\(\)/);assert.match(source,/inert=\{!fragmentNavigationReady\}/);
});
