import assert from "node:assert/strict";
import test from "node:test";
import {readFileSync} from "node:fs";
const read=path=>readFileSync(new URL("../"+path,import.meta.url),"utf8");
const discovery=read("components/video-discovery.tsx");
const css=read("components/video-discovery.module.css");
test("only embedded MyVideo gets the compact dark deck; shared shell remains canonical",()=>{
 const page=read("components/academy-section-page.tsx");
 assert.match(page,/view==="myvideo"&&panelStyles.videoDeck/);
 assert.match(page,/<MyReikiHeader .*academyView=\{view\}/);
 assert.match(page,/<AcademyNavigation /);
 assert.match(read("components/academy-section-page.module.css"),/\.videoDeck\{background:#101010/);
 assert.match(discovery,/const compactMyVideo=embedded&&variant==="mytube"/);
 assert.match(discovery,/compactMyVideo\?<>{formatTabs}{topicTabs}<\/>:<>{topicTabs}{formatTabs}<\/>/);
});
test("advanced filters remain usable and the collection chooser follows the first video",()=>{
 assert.match(discovery,/hidden=\{compactMyVideo&&!filtersOpen\}/);
 assert.match(discovery,/\{compactMyVideo&&formatMode==="practices"&&practiceGoals\}/);
 assert.match(css,/academyEmbedded \.panel\[hidden\]\{display:none!important\}/);
 assert.match(discovery,/afterFirstVideo=\{inlineCollections\}/);
 const feed=read("components/library-feed.tsx");
 assert.match(feed,/<\/article>\s*\{index===0&&afterFirstVideo/);
 assert.match(feed,/\{playing \? \(item\.videoSrc \? \(/);
 assert.match(feed,/onClick=\{\(\) => setPlayingId\(item.id\)\}/);
});
