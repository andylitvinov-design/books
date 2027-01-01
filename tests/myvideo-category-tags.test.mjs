import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {getMyVideoCategoryTags,matchesMyVideoCategory,MY_VIDEO_CATEGORIES} from "../lib/video-discovery/myvideo-category-tags.mjs";
import {originalPsiMasterPracticeMetadata,myTubePracticeCollectionIds} from "../lib/video-discovery/mytube-practice-collections.mjs";
import {buildPublishedVideoIndex} from "../lib/video-discovery/catalog.mjs";
import {matchesMyTubeShelf} from "../lib/video-discovery/mytube-shelves.mjs";

const load=p=>JSON.parse(readFileSync(new URL(p,import.meta.url),"utf8"));
const approval=load("../data/academy/psimaster-mytube-owner-approval-20261112.json");
const archive=load("../data/academy/psimaster-media.generated.json");
test("exact owner-approved Golden Calf practice belongs to both tabs, once",()=>{
  const raw=approval.additionalPractices.find(v=>v.youtubeId==="QBq_kFdm09c");
  assert.ok(raw);assert.deepEqual(raw.categoryTags,["money","egypt"]);
  const video={id:raw.youtubeId,youtubeId:raw.youtubeId,kind:"video",title:raw.title,sourceApproved:true,
    curation:"verified",sourceGroup:"psimaster-original-meditations",audioLanguage:"ru",contentType:"soft_meditation",
    topicTags:originalPsiMasterPracticeMetadata(raw.youtubeId).topicTags,categoryTags:raw.categoryTags,
    lifeAreas:["business"],directions:["temple"],traditions:["egyptian"]};
  const index=buildPublishedVideoIndex([video,video]);
  assert.equal(index.length,1);assert.equal(matchesMyTubeShelf(index[0],"practices"),true);
  assert.deepEqual(getMyVideoCategoryTags(index[0]),["money","egypt"]);
  for(const tag of ["money","egypt"])assert.equal(matchesMyVideoCategory(index[0],tag),true);
  assert.equal(matchesMyVideoCategory(index[0],"greek"),false);
  assert.deepEqual(myTubePracticeCollectionIds(index[0]),["golden"]);
  assert.equal(buildPublishedVideoIndex([{...video,sourceApproved:false}]).length,0);
  assert.equal(index[0].durationVerifiedSeconds,undefined);
});
test("every archived original receives an explicit category or Other, without false tradition",()=>{
  for(const row of archive){
    const tags=getMyVideoCategoryTags({youtubeId:row.videoId,sourceGroup:row.logicalId,title:row.lessonTitle});
    assert.ok(tags.length>0,row.videoId);
    if(row.logicalId==="videos/egypt-osiris")assert.ok(tags.includes("egypt"));
    if(row.logicalId.startsWith("videos/greek"))assert.ok(tags.includes("greek"));
    if(row.logicalId==="videos/maya-archetypes")assert.ok(!tags.includes("egypt")&&!tags.includes("greek"));
  }
  assert.deepEqual(getMyVideoCategoryTags({title:"General introduction"}),["other"]);
  assert.equal(MY_VIDEO_CATEGORIES.length,4);
  assert.ok(getMyVideoCategoryTags({title:"Круг денег (Золотой храм)"}).includes("money"));
});
test("both public surfaces use canonical projection and shared filter",()=>{
  const hub=readFileSync(new URL("../components/library-hub.tsx",import.meta.url),"utf8");
  const discovery=readFileSync(new URL("../components/video-discovery.tsx",import.meta.url),"utf8");
  assert.match(hub,/\.\.\.additionalOwnerPractices/);
  assert.match(hub,/categoryTags:getMyVideoCategoryTags\(video\)/);
  assert.match(discovery,/matchesMyVideoCategory\(item,myVideoCategory\)/);
  assert.match(discovery,/data-myvideo-category-rail/);
});
