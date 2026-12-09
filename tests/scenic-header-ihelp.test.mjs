import {test} from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {inlineHelpReady,registerInlineHelp,subscribeInlineHelp} from "../lib/ihelp/inline-help-readiness.mjs";
const read = path => readFileSync(new URL("../"+path, import.meta.url), "utf8");

test("Support and both Shamanic headers open the shared iHelp dialog", () => {
 const support=read("components/services-assist-quiz.tsx");
 const shamanic=read("components/shamanica-mobile.tsx");
 const help=read("components/sitewide-ihelp.tsx");
 assert.match(support,/data-services-ihelp-trigger[\s\S]{0,250}hh:open-ihelp/);
 assert.doesNotMatch(support,/className=\{styles.help\} href=/);
 assert.match(shamanic,/data-shamanica-ihelp-trigger[^>]+aria-haspopup="dialog"[\s\S]{0,180}hh:open-ihelp/);
 assert.ok(!shamanic.includes('"/holistic-support/mobile"}><Sparkles size={18}/>{t.help}'));
 assert.ok(help.includes('window.addEventListener("hh:open-ihelp",onBusinessHelp)'));
 assert.ok(help.includes('{!inlineHelpRoute&&<button'));
 assert.ok(!help.includes('services\\/?$/.test(pathname))return null'));
 assert.ok(help.includes('[data-services-ihelp-trigger]'));
 assert.ok(help.includes('<IHelpTopics locale={locale}'));
});

test("the Services help button follows the mounted listener for its locale, including overlapping mounts", () => {
 const support=read("components/services-assist-quiz.tsx");
 const help=read("components/sitewide-ihelp.tsx");
 assert.match(support,/useSyncExternalStore\(subscribeInlineHelp,[^\n]+\(\) => false\)/);
 assert.match(support,/data-services-ihelp-trigger[^>]+disabled=\{!helpReady\}/);
 assert.match(help,/window\.addEventListener\("hh:open-ihelp",onBusinessHelp\);\s*const unregister=registerInlineHelp\(pathname\)/);
 const path="/ru/services";
 const states=[];
 const unsubscribe=subscribeInlineHelp(()=>states.push(inlineHelpReady(path)));
 assert.equal(inlineHelpReady(path),false);
 const leaveEnglish=registerInlineHelp("/en/services");
 const leaveFirst=registerInlineHelp(path+"/");
 const leaveSecond=registerInlineHelp(path);
 leaveFirst();
 assert.equal(inlineHelpReady(path),true);
 leaveSecond();
 assert.equal(inlineHelpReady(path),false);
 unsubscribe();
 leaveEnglish();
 assert.deepEqual(states,[false,true,true,true,false]);
});

test("Shamanic help waits for the mounted listener on the actual route", () => {
 const shamanic=read("components/shamanica-mobile.tsx");
 assert.match(shamanic,/useSyncExternalStore\(subscribeInlineHelp, \(\) => inlineHelpReady\(pathname\), \(\) => false\)/);
 assert.match(shamanic,/data-shamanica-ihelp-trigger[^>]+disabled=\{!helpReady\}/);
 for(const path of ["/en/shamanica","/ru/shamanica/business","/es/shamanica/remedies"]) {
  assert.equal(inlineHelpReady(path),false);
  const leave=registerInlineHelp(path);
  assert.equal(inlineHelpReady(path),true);
  leave();
  assert.equal(inlineHelpReady(path),false);
 }
});
