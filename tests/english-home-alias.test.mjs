import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {test} from "node:test";
import {resolveHomeEntry} from '../lib/home-entry-routing.mjs';
const read=path=>readFileSync(new URL("../"+path,import.meta.url),"utf8");
const source=read("next.config.ts");
const block=source.slice(source.indexOf("  async redirects() {"),source.indexOf("  // Vercel redirects these images"));
const rows=new Function(block.slice(block.indexOf("return ["),block.indexOf("];")+2))();
const entryRules=rows.filter(row=>["/","/en","/ru","/es"].includes(row.source));
function destination(url){
 const parsed=new URL(url,"https://holistichouse.vercel.app");
 return entryRules.find(row=>row.source===parsed.pathname&&(!row.has||row.has.every(rule=>rule.type==="query"&&parsed.searchParams.get(rule.key)===rule.value)))?.destination;
}
test("root and former welcome link open My Coach directly; locale aliases still work",()=>{
 for(const [path,target] of [["/en","/en/my-coach"],["/ru","/ru/my-coach"],["/es","/es/my-coach"],["/en?lang=ru","/ru/my-coach"],["/en?lang=es","/es/my-coach"]]){
  assert.equal(destination(path),target,path);
  assert.equal(destination(target),undefined,"No loop "+target);
 }
 assert.equal(entryRules.length,5);
 assert.equal(destination("/"),undefined);
 assert.deepEqual(resolveHomeEntry({}),{locale:"en",redirectTo:"/en/my-coach"});
 assert.deepEqual(resolveHomeEntry({welcome:"ru"}),{locale:"ru",redirectTo:"/ru/my-coach?welcome=ru"});
 assert.equal(resolveHomeEntry({full:"1"}).redirectTo,"/en/my-coach?full=1");
 assert.equal(resolveHomeEntry({lang:"ru"}).redirectTo,"/ru/my-coach?lang=ru");
 assert.equal(resolveHomeEntry({lang:"es",full:"1"}).redirectTo,"/es/my-coach?lang=es&full=1");
 assert.match(read("app/welcome/page.tsx"),/export \{ default \} from "\.\.\/page"/);
 assert.equal(resolveHomeEntry({lang:"unknown"}).redirectTo,"/en/my-coach?lang=unknown");
 assert.ok(entryRules.every(row=>row.permanent===false));
 for(const path of ["/en/my-page","/ru/my-coach/programs","/es/services","/en/app/messages","/api/app/bootstrap","/privacy","/sitemap.xml"])assert.equal(destination(path),undefined);
 assert.match(read("app/[locale]/my-coach/page.jsx"),/<MyCoachCatalog studioCardsEnabled=\{coachStudioCardsApproved\(\)\} locale=\{locale\}/);
 assert.match(read("app/[locale]/my-coach/page.jsx"),/locales = \['en', 'ru', 'es'\]/);
});


test("visible brand links use the actual localized My Coach destination, not a redirecting RSC alias",()=>{
 const header=read("components/public-site-header.tsx");
 const catalog=read("components/my-coach-catalog.jsx");
 const audit=read("scripts/verify-release-reaudit.mjs");
 const brand=read("components/holistic-house-brand.tsx");
 assert.ok(header.includes('<HolisticHouseBrand locale={locale}'));
 assert.ok(catalog.includes('<HolisticHouseBrand locale={lang} dark'));
 assert.ok(brand.includes('const href = `/${locale}/my-coach`'));
 assert.ok(brand.includes('href={href}') && brand.includes('prefetch={false}'));
 assert.ok(audit.includes("privateWordmark).toHaveAttribute('href', '/en/my-coach')"));
 assert.ok(audit.includes("await privateWordmark.click()"));
 assert.ok(audit.includes("assert.deepEqual(unexpectedErrors, [], 'No unexplained JavaScript diagnostics during CSP navigation')"));
});
