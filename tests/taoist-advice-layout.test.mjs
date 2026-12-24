import {test} from "node:test";import assert from "node:assert/strict";import {readFileSync} from "node:fs";const read=p=>readFileSync(new URL("../"+p,import.meta.url),"utf8");test("dedicated Taoist flow retains the real draw, three attributed aphorisms and full reading",()=>{const s=read("components/ideas-discovery.tsx");assert.match(s,/variant === "taoist-advice"/);assert.match(s,/drawRandomHexagram\(\)/);assert.match(s,/aphorismMatches\.slice\(0,3\)/);assert.match(s,/data-ideas-dao-expanded/);assert.match(s,/downloadReading/);assert.match(read("app/[locale]/shamanica/[service]/page.tsx"),/variant="taoist-advice"/);assert.match(read("lib/reiki-navigation.ts"),/section === "ai-advice"/);});

test("Taoist page keeps four primary and three dependent diagnostic pills before the cream panel",()=>{
 const page=read("app/[locale]/shamanica/[service]/page.tsx");
 const shell=read("components/shamanica-mobile.module.css");
 const css=read("components/taoist-advice.module.css");
 const source=read("components/ideas-discovery.tsx");
 assert.match(page,/data-taoist-guidance-page[^>]*>.*<ShamanicaHeader[^>]*>.*<IdeasDiscovery[^>]*variant="taoist-advice"/);
 assert.match(shell,/\[data-taoist-guidance-page\] \.mainNavigation \{ order:1/);
 assert.match(shell,/\[data-taoist-guidance-page\] \.container > \[data-taoist-advice\] \{ order:2/);
 assert.match(shell,/\[data-taoist-guidance-page\] \.mainNavigation strong \{ white-space:normal/);
 assert.match(css,/\.hero:lang\(en\) h1\{max-width:9ch\}/);
 assert.match(source,/aria-expanded=\{showTaoQuestions\}/);
 assert.match(source,/moreTaoQuestions\.items\.map/);
 assert.match(source,/className=\{tao\.privacy\}/);
 assert.match(source,/\{t\.daoNote\} \{t\.privacy\}/);
});
