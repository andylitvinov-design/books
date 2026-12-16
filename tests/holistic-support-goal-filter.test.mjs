import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import ts from "typescript";
import { goalTopicForSelection, rankSupportGoalVideos } from "../lib/holistic-support/goal-filter.js";

const read = path => readFileSync(new URL("../" + path, import.meta.url), "utf8");
const editor = read("components/holistic-support-goal-filter.tsx");
const client = read("components/holistic-support-mobile.tsx");
const guide = read("components/holistic-support-inline-guide.tsx");
const css = read("components/holistic-support-goal-filter.module.css");
const mainCss = read("components/holistic-support-mobile.module.css");
const sample = [
  { id: "aaaaaaaaaaa", title: "Energy", topics: ["energy"], sourceLanguage: "ru" },
  { id: "bbbbbbbbbbb", title: "Work", topics: ["business"], sourceLanguage: "ru" },
  { id: "ccccccccccc", title: "Love", topics: ["love"], sourceLanguage: "ru" },
  { id: "ddddddddddd", title: "Rest", topics: ["health"], sourceLanguage: "ru" },
];

test("left CTA expands the existing player, keeps portrait quick match, and has reset/close", () => {
  assert.match(client, /data-support-goal-filter-trigger/);
  assert.match(client, /aria-expanded=\{goalFilterOpen\}/);
  assert.match(client, /onClick=\{openGoalFilter\}/);
  assert.match(client, /goalFilterOpen \? <HolisticSupportGoalFilter/);
  assert.match(client, /initial=\{goalSelection\} onApply=\{applyGoalFilter\} onReset=\{resetGoalFilter\}/);
  assert.match(client, /data-support-active-focus/);
  assert.match(client, /data-support-recommendations/);
  assert.match(client, /data-support-applied-goal/);
  assert.match(editor, /data-support-goal-reset/);
  assert.match(editor, /data-support-goal-apply/);
  assert.match(editor, /data-support-goal-save/);
  assert.match(editor, /data-support-goal-next/);
  assert.match(editor, /data-goal-accepted=\{id\}/);
  assert.match(editor, /saveCurrent\(\)/);
  assert.match(editor, /nextSector\(\)/);
  const nextBody = editor.split("function nextSector() {")[1]?.split("function apply(")[0];
  assert.ok(nextBody && nextBody.indexOf("saveCurrent();") < nextBody.indexOf("changeSector("),
    "Next must commit current sector before switching");
  assert.match(nextBody, /flushSync\(\(\) => \{\s*saveCurrent\(\);\s*\}\)/,
    "WebKit must see the accepted badge before Next switches sectors");
  assert.match(editor, /savedSectors: all/);
  assert.match(client, /goalSavedSectors/);
  assert.match(client, /onSave=\{saveGoalSector\}/);
  assert.match(mainCss, /\.page \.assessment > \.goalFilterTrigger/);
  assert.match(mainCss, /\.page \.profile > \.recommendButton/);
});
test("the fifth stress sector preserves the four existing data keys in EN/RU/ES", () => {
  for (const sector of ["energy", "money", "love", "meaning", "stress"]) {
    assert.match(editor, new RegExp('id: "' + sector + '"'));
    assert.match(editor, new RegExp('' + sector + ': \{'));
  }
  assert.doesNotMatch(editor, /\{ id: "goals", Icon:|^  goals: \{/m);
  for (const label of ["Фильтр целей и задач", "Сейчас", "Хочу", "Уверенность и гармония", "Love & connection", "Confianza y armonía"]) {
    assert.ok(editor.includes(label), label);
  }
  assert.match(editor, /data-goal-concern=\{option\.id\}/);
  assert.match(editor, /data-goal-task=\{option\.id\}/);
  assert.doesNotMatch(editor, /values\.length < 3|Select up to 3|до 3 пунктов|hasta 3/);
  assert.match(editor, /\[\.\.\.values, id\]/);
  assert.match(editor, /type="range" min="1" max="10" step="1"/);
  assert.match(editor, /aria-valuetext=\{getRating\(item\.id, index\)\[field\]/);
  assert.match(css, /grid-template-columns: minmax\(155px,\.35fr\)/);
  assert.match(css, /\.axis \{ display: grid;/);
  assert.match(css, /\.metricsGroup \{/);
  assert.match(css, /\.metricsGroup \{ min-width: 0; margin-top:/);
  assert.match(css, /\.categoryActions \{ display: grid; grid-template-columns: repeat\(2,minmax\(0,1fr\)\)/);
  assert.match(css, /\.panel \.save,.panel \.next/);
  assert.match(css, /\.panel \.accepted/);
  assert.match(css, /@media \(max-width: 360px\)/);
  assert.match(css, /\.actions \{ position: static;/);
  assert.doesNotMatch(css, /\.actions \{ position: sticky|\.actions \{ bottom: calc/);
  assert.match(css, /\.panel \.apply \{/);
  assert.match(css, /\.panel \.reset \{/);
  assert.match(css, /\.panel \.sector \{/);
  assert.match(mainCss, /\.page:has\(\[data-support-goal-filter\]\) \.experience/);
  assert.match(editor, /data-support-goal-actions/);
  assert.doesNotMatch(editor, /data-support-goal-formats|onSelectedFormatsChange|selectedFormats\.includes/);
  assert.doesNotMatch(css, /\.formatFieldset|\.formatChoice|\.formatGrid/);
  assert.match(editor, /recommendationFormats: \[\.\.\.GOAL_RECOMMENDATION_FORMATS\]/);
  assert.match(editor, /data-support-goal-cabinet-cta/);
  assert.match(editor, /data-support-goal-cabinet-save/);
  assert.match(css, /\.cabinetCard \{ display: grid;/);
  assert.match(css, /\.panel \.cabinetButton \{/);
  assert.match(client, /onSaveToCabinet=\{saveGoalProfileToCabinet\}/);
  const footer = editor.split('<footer className={styles.actions}')[1] ?? '';
  assert.ok(footer.indexOf('data-support-goal-cabinet-cta') > footer.indexOf('data-support-goal-reset'));
  assert.ok(footer.indexOf('data-support-goal-cabinet-cta') > footer.indexOf('data-support-goal-apply'));
  assert.match(css, /prefers-reduced-motion/);
  for (const sector of ["energy","money","love","meaning","stress"]) {
    const section = editor.split("  " + sector + ": {")[1]?.split("  },")[0];
    assert.equal((section?.match(/\baxis\("/g) || []).length,sector === "meaning" ? 6 : 3,
      sector+" preserves all independent measures");
  }
  for (const name of ["vitality","sleepQuality","calm",
    "monthlyIncome","incomeStability","reserveMonths",
    "connection","trust","communication",
    "goalClarity","actions","progress",
    "meaningAxis","selfContact","inspirationAxis"]) {
    assert.ok(editor.includes('axis("'+name+'"'), name);
  }
  assert.match(editor, /data-goal-metric=\{item\.id\}/);
  assert.match(editor, /data-goal-currency/);
  assert.match(editor, /value=\{amounts\[item\.id\]\?\.\[field\] \?\? ""\}/);
  assert.match(editor, /updateAmount\(item\.id, field/);
  assert.match(editor, /initialDraft\?\.currency \?\? "CAD"/);
  assert.match(editor, /monthlyIncome: \{ current: null, desired: null \}/);
  assert.match(editor, /"Сохранить"/);
  assert.match(editor, /"Следующая категория"/);
  assert.match(editor, /"Принято"/);
  assert.match(editor, /setDrafts\(previous/);
  assert.match(editor, /setAccepted\(previous/);
  assert.match(editor, /onSave\(sector, snapshot\)/);
  assert.match(editor, /setDirty\(previous/);
  assert.match(editor, /setDrafts\(\{\}\); setAccepted\(\{\}\); setDirty\(\{\}\)/);
  assert.match(editor, /currency,? \}\s*:\s*\{\}/);
});
test("all former Goals questions, tasks and metrics live inside the single Meaning sector", () => {
  const meaning = editor.split("  meaning: {")[1]?.split("  },")[0] ?? "";
  for (const id of ["stuck","distraction","procrastination","fear","tooMany","unclearGoals",
    "emptiness","lostPurpose","valueConflict","noInspiration","uncertainty","littleSpace",
    "direction","nextStep","habits","courage","priorities","motivation",
    "purpose","innerContact","creativity","quiet","values","inspiration",
    "goalClarity","actions","progress","meaningAxis","selfContact","inspirationAxis"]) {
    assert.ok(meaning.includes('"' + id + '"'), "Meaning preserves " + id);
  }
  assert.ok(meaning.indexOf('axis("meaningAxis"') < meaning.indexOf('axis("goalClarity"'),
    "overall Meaning rating must not be silently equated with only goal clarity");
  assert.match(editor, /goalSectorCheckinKey: Record<GoalSector, GoalCheckinKey>/);
  assert.match(editor, /meaning: "meaning"/);
  assert.doesNotMatch(editor, /goals: "goals", meaning: "meaning"/);
  assert.ok(client.includes('const checkinOrder: CheckinArea[] = ["energy", "money", "relationships", "meaning", "stress"]'));
  assert.ok(!client.includes('energy: 5, money: 5, relationships: 5, goals: 5, meaning: 5'));
});

test("confidence and harmony aligns top scale, guide, profile, questions and positive 1–10 measures", () => {
  const profile = read("components/holistic-support-course-profiles.tsx");
  const labels = [
    ["Тело и энергия", "Уверенность", "Уверенность и гармония"],
    ["Body & energy", "Confidence", "Confidence & harmony"],
    ["Cuerpo y energía", "Confianza", "Confianza y armonía"],
  ];
  for (const group of labels) {
    for (const label of group) assert.ok(editor.includes(label) || client.includes(label), label);
    assert.ok(profile.includes(group[2]), "course profile mirrors " + group[2]);
    assert.ok(guide.includes(group[2]), "guide mirrors " + group[2]);
  }
  assert.match(client, /id === "meaning" \? t\.foci\.goals : t\.foci\[id\]/,
    "fourth check-in gets short Confidence, while the filter has the long category");
  const confidence = editor.split("  meaning: {")[1]?.split("  },")[0] ?? "";
  for (const phrase of ["Стресс и перегрузка", "Сомнения в себе", "Нет чувства стабильности",
    "Внутренний конфликт", "Потеря смысла", "Нет ясных целей", "Самореализация",
    "Уверенность в себе", "Внутренняя устойчивость", "Спокойствие и гармония",
    "Смыслы и ясность целей", "Умение справляться со стрессом"]) {
    assert.ok(confidence.includes(phrase), phrase);
  }
  assert.equal((confidence.match(/\bmake\("/g) || []).length, 24,
    "12 non-diagnostic concerns and 12 actionable goals");
  assert.equal((confidence.match(/\baxis\("/g) || []).length, 6,
    "six independent higher-is-better now/want measures");
  assert.equal(goalTopicForSelection({ sector: "meaning", concerns: ["tooMany"] }), "health");
  assert.equal(goalTopicForSelection({ sector: "meaning", concerns: ["fear"] }), "health");
  assert.equal(goalTopicForSelection({ sector: "meaning", tasks: ["quiet"] }), "health");
  assert.equal(goalTopicForSelection({ sector: "meaning", tasks: ["direction"] }), "business");
  assert.equal(rankSupportGoalVideos({ selection: {sector: "meaning", tasks: ["quiet"]},
    videos: sample, locale: "ru" }).matchedVideo, false,
    "related public recordings are not represented as exact confidence therapy");
});

test("mobile readability: narrower categories and larger legible controls", () => {
  // Explicitly prioritize content space without hiding the four life areas.
  assert.match(css, /\.columns \{ grid-template-columns: minmax\(88px,28%\) minmax\(0,1fr\)/);
  assert.match(css, /@media \(max-width: 360px\) \{[\s\S]*?\.columns \{ grid-template-columns: minmax\(82px,27%\)/);
  assert.match(css, /font-size: clamp\(11\.5px,3\.1vw,14px\)/);
  assert.match(css, /font-size: clamp\(14\.5px,3\.9vw,17px\)/);
  assert.match(css, /font-size: clamp\(12px,3\.25vw,14px\)/);
  assert.match(css, /\.check \{ min-height: 47px;/);
  assert.match(css, /\.check input \{ width: 18px; height: 18px;/);
  assert.match(css, /\.sharedCheckinTop strong \{ font-size: clamp\(13px,3\.55vw,15px\)/);
  // The assessment still shares one state with the goal editor.
  assert.match(editor, /data-support-goal-checkin-input value=\{currentCheckin\}/);
  assert.match(editor, /data-goal-accepted=\{id\}/);
  assert.match(css, /\.actions \{ position: static;/);
});

test("all published goal formats stay available, with recommendations gated behind an explicit conversation", () => {
  for (const kind of ["meditation","consultation","tests","courses","talismans",
    "healing","masters","initiations","mandala"]) {
    assert.ok(editor.includes('"'+kind+'"'),"goal filter retains category "+kind);
  }
  for (const kind of ["meditation","consultation","tests","courses","healing","mandala"]) {
    assert.ok(guide.includes('"'+kind+'"'),"guide supports "+kind);
  }
  assert.match(client, /guideOpen && !goalFilterOpen \? <HolisticSupportInlineGuide/);
  assert.match(guide, /goalSelection\.recommendationFormats/);
  assert.match(guide, /data-support-guide-show-recommendations/);
  assert.match(guide, /data-guide-go-meditations/);
  assert.match(guide, /data-guide-test-options/);
  assert.match(guide, /data-support-guide-recommendations aria-labelledby=/);
  assert.match(guide, /client\/tests\?journey=/);
  assert.match(guide, /\/explore\/business/);
  assert.match(guide, /holistic-support\/mandala/);
  assert.match(guide, /onChoice\(kind==="healing"\?"healing":"consultation"\)/);
  assert.match(client, /goalHasInlineFormat/);
  assert.match(client, /setGoalRecommendationFormats\(formats\)/);
  assert.match(client, /goalSectorCheckinKey\[sector\]/);
  assert.match(client, /checkinOrder: CheckinArea\[\]/);
  assert.match(client, /onCheckinChange\(id, Number\(event\.target\.value\)\)/);
  // These labels belonged to the owner-removed fourth checkbox step, not to
  // the automatic nine-format catalogue. Keep the real format IDs and guide
  // routes above, and assert only currently rendered localized CTA labels.
  for (const text of ["Show recommendations", "Показать рекомендации", "Mostrar recomendaciones",
    "Save your data and take tests", "Сохранить данные и пройти тесты",
    "Guardar datos y hacer pruebas"]) {
    assert.ok(editor.includes(text),text);
  }
  assert.doesNotMatch(editor, /formatTitle:|formatHelp:|formatLabels:|data-support-goal-formats/);
  assert.doesNotMatch(client, /92% match|Найдено 32|Found 32/);
});

test("specific concerns/intentions change matching topic and only sort verified sources", () => {
  assert.equal(goalTopicForSelection({ sector: "energy", concerns: ["fatigue"] }), "energy");
  assert.equal(goalTopicForSelection({ sector: "energy", concerns: ["symptoms"] }), "health");
  assert.equal(goalTopicForSelection({ sector: "energy", tasks: ["sleepWell"] }), "health");
  assert.equal(goalTopicForSelection({ sector: "money" }), "business");
  assert.equal(goalTopicForSelection({ sector: "stress", concerns: ["overload"], tasks: ["grounding"] }), "health");
  assert.equal(goalTopicForSelection({ sector: "love" }), "love");
  assert.equal(goalTopicForSelection({ sector: "meaning", tasks: ["direction"] }), "business");
  assert.equal(goalTopicForSelection({ sector: "meaning", concerns: ["unclearGoals"] }), "business");
  assert.equal(goalTopicForSelection({ sector: "meaning", tasks: ["purpose"] }), "energy");
  const money = rankSupportGoalVideos({ selection: { sector: "money" }, videos: sample, locale: "ru" });
  assert.equal(money.videos[0].id, "bbbbbbbbbbb");
  assert.equal(money.matchedVideo, true);
  const sleep = rankSupportGoalVideos({ selection: { sector: "energy", tasks: ["sleepWell"] }, videos: sample, locale: "ru" });
  assert.equal(sleep.videos[0].id, "ddddddddddd");
  const love = rankSupportGoalVideos({ selection: { sector: "love" }, videos: sample, locale: "ru" });
  assert.equal(love.videos[0].id, "ccccccccccc");
  const stress = rankSupportGoalVideos({ selection: { sector: "stress" }, videos: sample, locale: "ru" });
  assert.equal(stress.videos[0].id, "ddddddddddd");
  assert.equal(stress.matchedVideo, false, "related health recordings are not verified as anti-stress-specific");
  const meaning = rankSupportGoalVideos({ selection: { sector: "meaning" }, videos: sample, locale: "ru" });
  assert.equal(meaning.matchedVideo, false, "never claim exact meaning source");
  assert.equal(meaning.videos.length,4);
  const invalid = rankSupportGoalVideos({ selection: { sector: "money" },
    videos: [...sample, { id: "not-an-id", title: "Fake", topics: ["business"] }, sample[1]] });
  assert.equal(invalid.videos.length,4,"dedupe and reject fake IDs");
});
test("no medical inference, URL health params, storage, hidden CRM send or fabricated count", () => {
  for (const source of [editor, read("lib/holistic-support/goal-filter.js")]) {
    assert.doesNotMatch(source, /fetch\(|localStorage|sessionStorage|sendBeacon|URLSearchParams|\/api\/|diagnos\w*\(|Found 24|Найдено 24/);
  }
  assert.match(client, /setRecommendation\(asFocusScores\(scores\)\)/);
  assert.doesNotMatch(client, /nextScores\[goalSectorFocus|value\.ratings\[primary/);
  assert.match(editor, /goalSectorCheckinKey: Record<GoalSector, GoalCheckinKey>/);
  assert.match(editor, /meaning: "meaning"/);
  assert.match(editor, /data-support-goal-checkin=\{sector\}/);
  assert.match(editor, /data-support-goal-checkin-input value=\{currentCheckin\}/);
  assert.match(editor, /onCheckinChange\(sector, Number\(event\.target\.value\)\)/);
  assert.match(editor, /accepted\[id\]\?\.checkin === scores\[goalSectorCheckinKey\[id\]\]/);
  assert.match(editor, /checkin: currentCheckin/);
  assert.match(css, /\.sharedCheckin \{ display: grid;/);
  assert.match(client, /rankSupportGoalVideos/);
});
test("new TSX parses with no diagnostics", () => {
  const result = ts.transpileModule(editor, {
    fileName: "holistic-support-goal-filter.tsx", reportDiagnostics: true,
    compilerOptions: { jsx: ts.JsxEmit.ReactJSX, target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ESNext },
  });
  const errors = (result.diagnostics ?? []).filter(item => item.category === ts.DiagnosticCategory.Error);
  assert.deepEqual(errors.map(item => ts.flattenDiagnosticMessageText(item.messageText, " ")),[]);
});


// A focused input still owns its current value at pointerdown. Both buttons
// preserve the native click after preventing blur-triggered WebKit remount.
test("money editor Save and Next keep native click stable with focused numbers", () => {
  const actions = editor.slice(editor.indexOf('data-support-goal-category-actions'),
    editor.indexOf('<fieldset', editor.indexOf('data-support-goal-category-actions')));
  assert.match(actions, /data-support-goal-save\s+onMouseDown=\{event=>event\.preventDefault\(\)\}\s+onClick=\{saveCurrent\}/);
  assert.match(actions, /data-support-goal-next\s+onMouseDown=\{event=>event\.preventDefault\(\)\}\s+onClick=\{nextSector\}/);
  assert.match(editor, /function nextSector\(\)[\s\S]*?flushSync\(\(\) => \{\s*saveCurrent\(\);\s*\}\)/);
});

test("stress editor has six concerns, six actions, three measures and a local self-recheck", () => {
  const sector = editor.split("  stress: {\n    concerns: [")[1]?.split("  },")[0] ?? "";
  assert.equal((sector.match(/make\("/g) ?? []).length,12);
  assert.equal((sector.match(/axis\("/g) ?? []).length,3);
  for(const id of ["overload","worry","innerTension","racingThoughts","restless",
    "difficultySwitchingOff","lowerPressure","regulateWorry","grounding","restoreSleep",
    "takeBreaks","selfSupport","stressBalance","stressRecovery","stressFocus"])
    assert.ok(sector.includes('"'+id+'"'),id);
  for(const text of ["Anti-stress","Антистресс","Antiestrés"]) assert.ok(editor.includes(text));
  assert.match(editor,/isAccepted\("stress"\)/);
  assert.match(editor,/data-support-stress-after/);
  assert.match(editor,/setStressAfter\(Number\(event.target.value\)\)/);
  assert.match(editor,/data-support-stress-delta/);
  assert.match(client,/stress: values.stress/);
  assert.match(read("components/holistic-support-course-profiles.tsx"),/courses\/antistress/);
});
