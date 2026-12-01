import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";
import ts from "typescript";
import { formatHeaderCredits, headerCreditPercentage } from "../lib/video-credits/header-display.mjs";
const read = path => readFileSync(new URL("../" + path, import.meta.url), "utf8");

test("credit indicator prints full numbers with the meter underneath", () => {
  assert.equal(formatHeaderCredits(8000), "8\u00a0000");
  assert.equal(formatHeaderCredits(1300), "1\u00a0300");
  assert.equal(formatHeaderCredits(0), "0");
  for (const bad of [null, undefined, -1, NaN, 1.2]) assert.equal(formatHeaderCredits(bad), "—");
  assert.equal(headerCreditPercentage(800, 1600), 50);
  assert.equal(headerCreditPercentage(1300, 1600), 81);
  assert.equal(headerCreditPercentage(0, 1600), 0);
  assert.equal(headerCreditPercentage(9000, 1600), 100);
  assert.equal(headerCreditPercentage(null, 1600), null);
  assert.equal(headerCreditPercentage(800, 0), null);
});

test("both mobile headers and desktop video nav use the shared compact credit profile", () => {
  const widget = read("components/header-credit-profile.tsx");
  const css = read("components/header-credit-profile.module.css");
  const studio = read("components/mandala-free-video-studio.tsx");
  const coach = read("components/my-coach-catalog.jsx");
  const nav = read("components/site-navigation.tsx");
  assert.match(widget, /fetchVideoCreditCatalog\(\)/);
  assert.match(widget, /fetchVideoCreditStatus\(\)/);
  assert.match(widget, /if \(!catalog\.ready\)/);
  assert.match(widget, /Number\.isSafeInteger\(status\.balanceCredits\)/);
  assert.match(widget, /data-hh-credit-profile/);
  assert.match(widget, /data-hh-credit-count/);
  assert.match(widget, /data-hh-credit-profile-link/);
  assert.match(widget, /<details/);
  assert.match(widget, /data-hh-credit-details/);
  assert.match(widget, /locale === "es" \? "en"/);
  assert.match(css, /\.readout\{display:grid/);
  assert.match(css, /\.track\{display:block/);
  const studioCss = read("components/mandala-video-mobile.module.css");
  assert.match(studioCss, /\.quickBrandIHelp\{margin-left:auto!important\}/);
  assert.match(studio, /<HeaderCreditProfile locale=\{locale\}/);
  assert.match(coach, /<HeaderCreditProfile locale=\{lang\}/);
  assert.match(nav, /<HeaderCreditProfile locale=\{activeLocale\}/);
  assert.doesNotMatch(widget, /8000|8[ ,]000|localStorage|service_role|postVideoCreditAction/);
  assert.doesNotMatch(widget, /setInterval|setTimeout|fetch\(/);
  for (const language of ["en", "ru", "es"]) assert.match(widget, new RegExp(language + ": \\{ title:"));
});

test("balance refresh follows only server-acknowledged credit changes", () => {
  const client = read("lib/video-credits/client.mjs");
  const api = read("app/api/app/video-credits/[action]/route.js");
  assert.match(client, /if\(!response\.ok\)throw Error/);
  assert.match(client, /hh:video-credits-changed/);
  assert.match(api, /auth\.verified\(\)/);
  assert.match(api, /PRIVATE_HEADERS/);
});

function creditProfileFixture(publicCreditState) {
  const effects = [];
  const listeners = new Map();
  const calls = { catalog: 0, status: 0 };
  const document = { visibilityState: "visible", addEventListener() {}, removeEventListener() {} };
  const window = {
    addEventListener(name, callback) { listeners.set(name, callback); },
    removeEventListener(name, callback) { if (listeners.get(name) === callback) listeners.delete(name); },
  };
  const element = (type, props) => ({ type, props });
  const modules = {
    "react": {
      useCallback: callback => callback,
      useEffect: callback => effects.push(callback),
      useRef: value => ({ current: value }),
      useState: value => [value, () => {}],
    },
    "react/jsx-runtime": { jsx: element, jsxs: element },
    "next/link": { default: "a" },
    "lucide-react": { Sparkles: "span", UserRound: "span" },
    "@/lib/video-credits/client.mjs": {
      async fetchVideoCreditCatalog() { calls.catalog++; return { ready: true, starterGrant: 10, monthlyGrant: 10 }; },
      async fetchVideoCreditStatus() { calls.status++; return { balanceCredits: 5 }; },
    },
    "@/lib/video-credits/header-display.mjs": { formatHeaderCredits, headerCreditPercentage },
    "./header-credit-profile.module.css": { default: {} },
  };
  const compiled = ts.transpileModule(read("components/header-credit-profile.tsx"), {
    compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX },
  }).outputText;
  const testModule = { exports: {} };
  runInNewContext(compiled, { module: testModule, exports: testModule.exports, document, window,
    require(name) { assert.ok(Object.hasOwn(modules, name), name); return modules[name]; } });
  const root = testModule.exports.HeaderCreditProfile({ locale: "en", publicCreditState });
  const disclosure = root.props.children.find(child => child.type === "details");
  const details = { open: false };
  disclosure.props.ref.current = details;
  const cleanups = effects.map(effect => effect());
  const settled = () => new Promise(resolve => setImmediate(resolve));
  return {
    calls, document, settled,
    async emit(name) { listeners.get(name)?.(); await settled(); },
    async toggle(open) { details.open = open; disclosure.props.onToggle({ currentTarget: details }); await settled(); },
    unmount() { for (const cleanup of cleanups) cleanup?.(); },
  };
}

test("cached guest credit hints stay idle on focus until the disclosure is opened", async () => {
  for (const initial of ["guest", "disabled"]) {
    const fixture = creditProfileFixture(initial);
    await fixture.settled();
    await fixture.emit("focus");
    assert.deepEqual(fixture.calls, { catalog: 0, status: 0 });
    await fixture.toggle(true);
    assert.deepEqual(fixture.calls, { catalog: 1, status: 1 });
    await fixture.emit("focus");
    assert.deepEqual(fixture.calls, { catalog: 2, status: 2 });
    await fixture.toggle(false);
    await fixture.emit("focus");
    assert.deepEqual(fixture.calls, { catalog: 2, status: 2 });
    await fixture.emit("hh:video-credits-changed");
    assert.deepEqual(fixture.calls, { catalog: 3, status: 3 });
    fixture.unmount();
    await fixture.emit("focus");
    await fixture.emit("hh:video-credits-changed");
    assert.deepEqual(fixture.calls, { catalog: 3, status: 3 });
  }
});

test("ordinary credit headers refresh on mount, visible focus and acknowledged changes", async () => {
  const fixture = creditProfileFixture();
  await fixture.settled();
  assert.deepEqual(fixture.calls, { catalog: 1, status: 1 });
  fixture.document.visibilityState = "hidden";
  await fixture.emit("focus");
  assert.deepEqual(fixture.calls, { catalog: 1, status: 1 });
  fixture.document.visibilityState = "visible";
  await fixture.emit("focus");
  assert.deepEqual(fixture.calls, { catalog: 2, status: 2 });
  await fixture.emit("hh:video-credits-changed");
  assert.deepEqual(fixture.calls, { catalog: 3, status: 3 });
  fixture.unmount();
});
