import {COACH_COURSE_IDS, coachCourseTitle} from "../lib/coaching/course-catalog.mjs";
import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
const read=p=>readFileSync(new URL("../"+p,import.meta.url),"utf8");
test("Samir home shows the shared coaching catalog and Reiki and no old stages or audience selector",()=>{
 const home=read("components/home-dialogue-entry.tsx"),css=read("components/home-dialogue-entry.module.css");
 assert.equal((home.match(/<form className=\{styles\.composer\}/g)||[]).length,1);
 assert.doesNotMatch(home,/data-home-mode-button=|data-home-stage-option=|data-home-stage-scroll|data-home-how-it-works/);
 assert.match(home,/getVisibleCoachPrograms\(locale\)/);
 for(const id of [...COACH_COURSE_IDS,"reiki"])assert.ok(home.includes(id));
 assert.match(home,/data-home-intent-option=\{program\.id\}/);
 assert.ok(home.includes('coachCourseDetailsHref(locale, program.id)'));
 assert.match(home,/<Link href=\{program.href\}/);
 assert.match(home,/useAliPersona\("alex"\)/);
 assert.match(css,/\.programGrid\{display:grid;grid-template-columns:minmax\(0,1fr\)/);
 assert.match(css,/\.programCard\{position:relative;display:grid/);
 assert.match(css,/\.composerButtons \.send/);
});
test("the canonical course names and five tools have complete localized copy",()=>{
 const home=read("components/home-dialogue-entry.tsx");
 for(const locale of ["en","ru","es"])for(const id of COACH_COURSE_IDS)assert.ok(coachCourseTitle(id,locale));
 for(const phrase of ["Reiki Practic","ИИ-коучи","Программы","Видео","Тесты","Практики"])assert.ok(home.includes(phrase),phrase);
 assert.match(home,/const msg=programCopy\[locale\]/);
 assert.match(home,/methodIcons=\[UsersRound,GraduationCap,Play,BarChart3,Flower2\]/);
 assert.match(home,/program\.steps\.map/);
});
test("existing persona, audio, microphone, same-tab chat handoff and shared dock remain",()=>{
 const home=read("components/home-dialogue-entry.tsx"),dock=read("components/unified-mobile-dock.tsx");
 for(const image of ["sun-warm-ocean-dawn.jpg","course-focus-mountain-boy.webp","shamanic-cards-business-hd.avif","reiki-approved-sunrise-v3.webp","ali-inner-alchemist-hero.webp"])assert.ok(home.includes(image),image);
 assert.match(home,/src=\{picture\}/);
 assert.match(home,/playAliPersonaAudio\(persona\.id,locale/);
 assert.match(home,/variant="dictation" micMarker="data-home-intent-mic"/);
 assert.match(home,/stageHomeAliHandoff\(window\.sessionStorage/);
 assert.match(home,/router\.push\(chatPath\)/);
 assert.match(home,/app\/messages\?section=ai/);

 assert.match(home,/data-home-methods/);
 assert.match(home,/MessengerVoiceNote locale=\{locale\} variant="dictation"/);
 assert.match(dock,/UNIFIED_DOCK_IDS/);
 assert.doesNotMatch(home,/URLSearchParams|UnifiedMobileDock|data-hh-unified-dock/);
});
