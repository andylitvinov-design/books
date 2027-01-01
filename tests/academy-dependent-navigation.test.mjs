import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {academyGroups,academyHref,academySelection,resolveAcademySection,resourcesArtifactsHref} from "../lib/academy-navigation.mjs";
const read=p=>readFileSync(new URL("../"+p,import.meta.url),"utf8");
test("Academy has 4 groups with 3/4/8/0 children and stable locale URLs",()=>{
 assert.deepEqual(academyGroups.map(g=>[g.id,g.children.map(c=>c.id)]),[["diagnostics",["free-reading","tao-advice","deep-analyses"]],["study",["free","master","pro","special"]],["mysteries",["mysteries","mysteries-love","mysteries-business","mysteries-egyptian","mysteries-greek","mysteries-tantra","mysteries-norse","mysteries-energy"]],["myvideo",[]]]);
 for(const locale of ["en","ru","es"]){
  const root="/"+locale+"/academy/principles-of-energywork";
  assert.equal(academyHref(locale,academyGroups[0].children[0].id),root+"?section=free-reading");
  assert.deepEqual(academySelection("free","free-reading"),{group:"diagnostics",child:"free-reading"});
  assert.equal(academyHref(locale,"tao-advice"),"/"+locale+"/shamanica/guidance");
  assert.equal(academyHref(locale,"free"),root);
  for(const id of ["master","pro"])assert.equal(academyHref(locale,id),root+"?program="+id);
  for(const id of ["free-reading","deep-analyses","egyptian","taoist","special","myvideo"]){
   assert.equal(resolveAcademySection(id),id);
   assert.equal(academyHref(locale,id),["egyptian","taoist"].includes(id)?resourcesArtifactsHref(locale,id):root+"?section="+id);
  }
 }
 assert.deepEqual(academySelection("master"),{group:"study",child:"master"});
 assert.equal(academyHref("en","taoist"),"/en/services?resource=artifacts&tradition=taoist");
 assert.deepEqual(academySelection("free","myvideo"),{group:"myvideo"});
 assert.deepEqual(academySelection("free","mysteries-egyptian"),{group:"mysteries",child:"mysteries-egyptian"});
 assert.equal(resolveAcademySection(["myvideo","special"]),undefined);
 for(const id of ["readings","rituals","artifacts","unknown"])assert.equal(resolveAcademySection(id),undefined);
});
test("Actual pages share navigation and MyVideo reuses gated MyTube content",()=>{
 const nav=read("components/shamanic-main-navigation.tsx"), page=read("components/academy-section-page.tsx");
 assert.match(nav,/active\?\.children\.length/);
 assert.match(nav,/prefetch=\{false\}/);
 assert.match(page,/view==="myvideo"\?\(await import/);
 assert.match(page,/AcademyHub locale=\{locale\} embedded/);
 assert.match(read("components/my-reiki-header.tsx"),/academyHref\(language,academyView\)/);
 assert.match(read("components/academy-hub.tsx"),/if \(embedded\) return <div/);
 const video=read("components/academy-mytube-content.tsx");
 for(const method of ["loadPublicMyTubeVideos","loadApprovedVideoDiscoveries","buildPublicVideoDiscoveryItems","VideoDiscovery"])assert.ok(video.includes(method));
 assert.match(video,/variant="mytube" embedded/);
 assert.doesNotMatch(video,/<iframe|autoplay/i);
 const discovery=read("components/video-discovery.tsx");
 assert.match(discovery,/!embedded&&<Link className=\{styles\.mytubeBack\}/);
 assert.match(discovery,/MyTubeYoutubeContinuation/);
 assert.match(read("components/artifacts-panel.tsx"),/shownDirections=directions\.filter/);
 assert.match(read("components/readings-panel.tsx"),/visibleCards = cards\.filter/);
});
