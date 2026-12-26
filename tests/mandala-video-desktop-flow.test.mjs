import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {orderStudioSteps} from "../lib/mandala/desktop-studio-order.mjs";
import {pickSingleVideoTextSource} from "../lib/mandala/single-video-text-track.mjs";
const read=path=>readFileSync(new URL("../"+path,import.meta.url),"utf8");
const studio=read("components/mandala-free-video-studio.tsx");
const css=read("components/mandala-video-mobile.module.css");
const ideas=read("components/mandala-video-ideas.tsx");
test("desktop orders existing steps while mobile retains the preview-first DOM",()=>{
 const markers=['data-video-quick-section="1"','data-video-topic-section','data-video-live-stage','data-video-quick-section="4"','data-video-scene-library','data-video-quick-tier data-workspace-section'];
 const pos=markers.map(v=>studio.indexOf(v));assert.ok(pos.every(n=>n>=0));assert.deepEqual(pos,[...pos].sort((a,b)=>a-b));
 assert.equal((studio.match(/data-video-quick-tier\s+data-workspace-section/g)||[]).length,1);
 assert.match(studio,/desktopStudio&&activeWorkspace==="video"&&\(showAdvancedVideo\|\|videoScenarioOpen\),studioStepOf/);
 const nodes=["goal","topic","preview","styles","library","format","audio"].map(step=>({step}));
 const stepOf=child=>child.step;
 assert.strictEqual(orderStudioSteps(nodes,false,stepOf),nodes);
 const result=orderStudioSteps(nodes,true,stepOf);
 assert.deepEqual(result,[nodes[0],nodes[1],nodes[5],nodes[3],nodes[2],nodes[4],nodes[6]]);
 assert.equal(new Set(result).size,nodes.length);
 for (const node of nodes) assert.ok(result.includes(node),"all original objects are reused");
 const missing=nodes.filter(n=>n.step!=="format");
 assert.strictEqual(orderStudioSteps(missing,true,stepOf),missing);
});
test("eight axes and concept approval precede the existing personal phrase editor",()=>{
 assert.ok(studio.indexOf("<MandalaVideoEightAxes")<studio.indexOf('id="video-ideas-concept-panel"'));
 assert.ok(studio.indexOf('id="video-ideas-concept-panel"')<studio.indexOf("data-video-desktop-phrase-step"));
 assert.match(studio,/extraTextChoice==="personal"&&personalPhrasesOpen/);
 assert.match(css,/@media\(min-width:760px\)/);
 assert.match(ideas,/onExplicitSelection\?\.\(signature\)/);
 assert.match(studio,/desktopPhraseSignature===affirmations\.ideasDraft\?\.signature/);
});
test("explicit desktop phrase preference never replaces manually authored or explicitly empty text",()=>{
 const q={affirmationsEnabled:true,affirmationLines:["I am calm"],affirmationVisibility:["large"],storyboardCaptions:["different auto caption"],preferSelectedAffirmations:true};
 assert.equal(pickSingleVideoTextSource(q),"affirmations");
 assert.equal(pickSingleVideoTextSource({...q,timelineCaptions:[]}),"none");
 assert.equal(pickSingleVideoTextSource({...q,timelineCaptions:[{text:"Own text"}]}),"stage");
 assert.equal(pickSingleVideoTextSource({...q,captionMode:"custom",caption:"Own caption"}),"caption");
});
