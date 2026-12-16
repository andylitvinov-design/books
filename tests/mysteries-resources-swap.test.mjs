import {readFileSync} from "node:fs";
import assert from "node:assert/strict";
import test from "node:test";
import {academyGroups,academyHref,academySelection,resolveMysterySection,resourcesArtifactsHref} from "../lib/academy-navigation.mjs";
import {ownerArtifactVideos,selectArtifactVideos} from "../lib/app/artifact-video-feed.mjs";
const read=p=>readFileSync(new URL("../"+p,import.meta.url),"utf8");
test("Mysteries is the third Academy group, with stable Love/Business/tradition destinations",()=>{
 assert.deepEqual(academyGroups.map(g=>g.id),["diagnostics","study","mysteries","myvideo"]);
 for(const lang of ["ru","en","es"]){
  for(const tab of ["mysteries","mysteries-love","mysteries-business","mysteries-egyptian","mysteries-greek","mysteries-tantra","mysteries-norse","mysteries-energy"]){
   assert.equal(resolveMysterySection(tab),tab);
   assert.deepEqual(academySelection("free",tab),{group:"mysteries",child:tab});
   assert.equal(academyHref(lang,tab),"/"+lang+"/academy/principles-of-energywork?section="+tab);
  }
  assert.equal(academyHref(lang,"egyptian"),resourcesArtifactsHref(lang,"egyptian"));
  assert.equal(academyHref(lang,"taoist"),resourcesArtifactsHref(lang,"taoist"));
  assert.equal(resourcesArtifactsHref(lang,"taoist","video"),"/"+lang+"/services?resource=artifacts&tradition=taoist&view=video");
 }
 assert.equal(resolveMysterySection(["mysteries-love"]),undefined);
});
test("Artifact video mode excludes unapproved, unrelated and duplicate clips",()=>{
 const video={kind:"video",sourceApproved:true,curation:"verified",youtubeId:"aBcDef12345",title:"Даосский талисман",traditions:["taoist"]};
 const other={...video,youtubeId:"qBcDef12345",title:"Egyptian meditation",traditions:["egyptian"]};
 const missing={...video,youtubeId:"not-valid"};
 assert.deepEqual(selectArtifactVideos([video,video,other,missing,{...video,sourceApproved:false}]),[video]);
 assert.deepEqual(selectArtifactVideos([video],"egyptian"),[]);
 assert.deepEqual(selectArtifactVideos([video],"taoist"),[video]);
});
test("resources use existing artifact catalogue and player; grid does not load the video catalogue",()=>{
 const view=read("components/resources-artifacts-content.tsx");
 assert.match(view,/if\(view==="video"\)\{[\s\S]*?import\("@\/lib\/public-library-feed"\)/);
 assert.match(view,/selectArtifactVideos\(\[\s*\.\.\.ownerArtifactVideos\(locale\),\.\.\.buildPublicVideoDiscoveryItems/);
 assert.match(view,/<LibraryFeed [^/]*videoLayout="mytube"/);
 assert.match(view,/<ArtifactsPanel locale=\{locale\} tradition=\{tradition\}/);
 assert.match(read("components/resources-artifacts-content.module.css"),/grid-template-columns:repeat\(2,minmax\(0,1fr\)\)/);
 assert.match(read("components/academy-mysteries-section.tsx"),/<MyReikiHeader/);
 assert.match(read("app/[locale]/academy/[[...slug]]/page.tsx"),/redirect\(resourcesArtifactsHref\(locale, query.section\)\)/);
});

test("Resources document links send the exact tab, tradition and video query to the server", () => {
 const dashboard=read("components/app/profile-space-dashboard.jsx");
 const mode=read("components/resources-artifacts-content.tsx");
 assert.match(dashboard,/if\(resourcesMenu&&\(id==='pro'\|\|talismanActive\)\) \{[\s\S]*?return <a key=\{id\}[^>]*href=\{href\}[^>]*aria-current=/);
 assert.match(mode,/<a href=\{resourcesArtifactsHref\(locale,tradition,"grid"\)\}/);
 assert.match(mode,/<a href=\{resourcesArtifactsHref\(locale,tradition,"video"\)\}/);
 assert.match(mode,/<a key=\{key\} href=\{resourcesArtifactsHref\(locale,key,view\)\}/);
 assert.doesNotMatch(mode,/<Link\b/);
});

test("the four verified owner artifacts stay scoped to the video feed and retain Russian audio",()=>{
 const ids=["ctpUcOLmAww","BfkO3mpJGNA","4zJsMNAwspo","vRQ1RjCecF4"];
 for(const lang of ["ru","en","es"]){
  const approved=ownerArtifactVideos(lang);
  const all=selectArtifactVideos([...approved,...approved]);
  assert.deepEqual(all.map(item=>item.youtubeId),ids);
  assert.deepEqual(all.map(item=>item.durationVerifiedSeconds),[141,93,138,100]);
  assert.ok(all.every(item=>item.audioLanguage==="ru"&&item.sourceApproved&&item.href==="https://www.youtube.com/watch?v="+item.youtubeId));
  assert.deepEqual(selectArtifactVideos(all,"egyptian").map(item=>item.youtubeId),["vRQ1RjCecF4"]);
  assert.deepEqual(selectArtifactVideos(all,"taoist"),[]);
 }
 assert.deepEqual(ownerArtifactVideos("ru").map(item=>item.title),["Чаша Посейдона","Король Земных Духов","Британская Корона","Сила Ра"]);
 assert.ok(ownerArtifactVideos("en").every((item,i)=>item.title!==ownerArtifactVideos("ru")[i].title));
});
