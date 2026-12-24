import "./mandala-storyboard-photo-semantic.test.mjs";
import "./video-gift-live-sequence.test.mjs";
import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync } from "node:fs";
import {stripApprovedIntroVideoSources} from "./helpers/approved-mandala-intro-sources.mjs";
import {ownerCaesarDialogueCsp} from "../lib/coaching/owner-caesar-video-csp.mjs";

const read = path => readFileSync(new URL("../" + path, import.meta.url), "utf8");

test("free video lives inside original mandala editor and reuses its private local PNG", () => {
  const parent = read("components/mandala-meditation-client.tsx");
  const video = read("components/mandala-free-video-studio.tsx");
  const png = read("lib/mandala/export-png.ts");
  assert.match(parent, /<MandalaFreeVideoStudio locale=\{locale\} frameUrl=\{pngHref\} photoUrl=\{imageUrl\}/);
  assert.match(parent, /renderMandalaPng/);
  assert.match(png, /options\.photoUrl \? await decode\(options\.photoUrl\)/);
  assert.match(video, /data-mandala-free-video/);
  assert.match(video, /canvas\.captureStream\(framesPerSecond\)/);
  assert.match(video, /new MediaRecorder\(stream/);
  assert.match(video, /recorder\.start\(\)/);
  assert.match(video, /URL\.createObjectURL\(blob\)/);
  assert.match(video, /URL\.revokeObjectURL\(result\.url\)/);
  assert.match(video, /loadSceneImage\(snapshot\)/);
  assert.match(video, /sourceRef\.current !== snapshot/);
  assert.doesNotMatch(stripApprovedIntroVideoSources(video), /\bfetch\s*\(|XMLHttpRequest|FormData|localStorage|sessionStorage|sendBeacon|supabase|kling|higgsfield|heygen/i);
});

test("video recorder keeps legacy durations and adds the 15-second brief option across EN/RU/ES", () => {
  const source = read("components/mandala-free-video-studio.tsx");
  assert.match(source, /const durations = \[10, 15, 20, 30, 60\] as const/);
  assert.match(source, /type Aspect = "square" \| "portrait" \| "landscape"/);
  for (const key of ['"glow"', '"energy"', '"prosperity"', '"temple"']) assert.ok(source.includes(key));
  for (const language of ["en:", "ru:", "es:"]) assert.ok(source.includes(language));
  assert.match(source, /data-mandala-video-generate[\s\S]*?onClick=\{openReadyForGeneration\}/);
   assert.match(source, /onGenerateBasicVideo=\{\(\)=>\{[\s\S]*?return createQuickVideo\(\)/);
  assert.match(source, /data-mandala-video-download/);
  assert.match(source, /playsInline/);
  assert.match(source, /recorder\.ondataavailable/);
  assert.match(source, /job\.stream\.getTracks\(\)\.forEach\(track => track\.stop\(\)\)/);
  // Real file container bytes, not Safari's unreliable declared MIME,
  // determine the saved format on the new iPhone recorder path.
  assert.match(source, /const extension=isWebm\?"webm":"mp4"/);
  assert.ok(source.includes('const type=isWebm?"video/webm":"video/mp4"'));
  assert.match(source, /isMp4=header\.length>=8/);
});

test("Mandala video preview has path-scoped blob media CSP and iPhone-safe compact controls", () => {
  const middleware = read("middleware.ts");
  const css = read("components/mandala-meditation.module.css");
  assert.match(middleware, /const publicMandalaLocalImages = \/\^\\\/\(en\|ru\|es\)\\\/holistic-support\\\/mandala/);
  // Check the exact, route-scoped media allowance instead of a trailing
  // substring that broke when the reviewed owner avatar routes were added.
  const media = middleware.split("\n").find(line => line.includes("media-src 'self'") && line.includes("publicMandalaLocalImages"));
  assert.ok(media, "Mandala must retain its scoped media-src directive");
  const gate = media.match(/\+\s*\(\(([A-Za-z0-9_| \t]+)\)\s*\?\s*' blob:'\s*:\s*''\)/);
  assert.ok(gate, "blob media must be conditional, not globally enabled");
  assert.deepEqual(gate[1].split("||").map(value => value.trim()).sort(), [
    "ownerRecorderPage", "deliveryOrigin", "reportNarrationReader",
    "reikiIntroAudioManager", "coachingOwnerAudioManager", "practitionerCourseEditor",
    "publicMandalaLocalImages", "ownerMessengerImages", "liveAudioPage",
    "ownerAvatarPilotPage", "ownerSimliDialoguePage", "ownerCaesarDialoguePage", "ownerLukasVideoCheckPage",
  ].sort());
  assert.match(middleware, /const publicMandalaLocalImages = \/\^\\\/\(en\|ru\|es\)\\\/holistic-support\\\/mandala\\\/\?\$\/\.test\(pathname\)/);
  assert.match(css, /\.focus \.freeVideoPanel\{display:none\}/);
  assert.match(css, /@media\(max-width:350px\)\{\.freeVideoSettings\{grid-template-columns:1fr\}/);
  assert.match(css, /\.freeVideoDownload/);
});

test("Caesar blob media exception remains an exact flagged owner session document", () => {
  const middleware = read("middleware.ts");
  assert.match(middleware, /const ownerCaesarDialoguePage = ownerCaesarDialogueCsp\(pathname, process\.env\)/);
  const env = {
    VERCEL_ENV: "production",
    HH_MY_COACH_GEMINI_LIVE_FREE_ENABLED: "true",
    NEXT_PUBLIC_HH_SIMLI_OWNER_DIALOGUE_PILOT: "true",
    HH_SIMLI_OWNER_DIALOGUE_PILOT: "owner-caesar-non-sensitive-only",
    HH_SIMLI_DIALOGUE_PRIVACY_APPROVED: "true",
    HH_COACH_AVATAR_PILOT: "owner-free-only",
    HH_SIMLI_FREE_ACCOUNT_VERIFIED: "true",
  };
  for (const path of ["/ru/coaching/sessions", "/en/coaching/sessions", "/ru/coaching/sessions/"]) {
    assert.equal(ownerCaesarDialogueCsp(path, env), true, path);
  }
  for (const path of ["/es/coaching/sessions", "/ru/my-coach", "/ru/app/messages", "/en/coaching/sessions/extra", "/api/app/my-coach/owner-caesar-video", "/ru/app/daybook", "/"]) {
    assert.equal(ownerCaesarDialogueCsp(path, env), false, path);
  }
  for (const key of Object.keys(env)) {
    assert.equal(ownerCaesarDialogueCsp("/en/coaching/sessions", {...env, [key]: ""}), false, key);
  }
  assert.equal(ownerCaesarDialogueCsp("/en/coaching/sessions", {...env, VERCEL_ENV: "preview"}), false);
});


test("client money-flow studio offers 16 original and licensed looks and starts with four favourites", async () => {
  const ts = await import("typescript");
  const studio = read("components/mandala-free-video-studio.tsx");
  const effects = read("lib/mandala/money-flow-effects.ts");
  const css = read("components/mandala-meditation.module.css");
  const browser = read("scripts/verify-holistic-mandala-browser.mjs");

  const ids = [
    "golden-rain", "abundance-tree", "money-magnet", "infinite-flow",
    "cosmic-flow", "opportunity-falls", "path-to-goals", "partners",
    "golden-shield", "abundance-circle", "life-gifts", "dreams",
    "wealth-sunrise","golden-harvest","radiant-portal","prosperity-coast",
  ];
  for (const id of ids) assert.match(effects, new RegExp('id: "' + id + '"'));
  assert.equal((effects.match(/ id: "/g) || []).length, 16, "sixteen client-safe concepts");
  for (const locale of ["en", "ru", "es"]) assert.match(effects, new RegExp(locale + ': "'));
  assert.match(studio, /moneyTemplates/);
  assert.match(studio, /data-mandala-money-option/);
  assert.match(studio, /data-mandala-money-preview/);
  assert.match(studio, /setMoneyScene\(null\)/);
  assert.match(studio, /paintCinematicMoneyFrame\(ctx, art, moneyScene, adjustedTime, aspect, title\)/);
  assert.match(studio, /window\.requestAnimationFrame\(draw\)/);
  assert.match(studio, /!document\.hidden/);
  assert.match(effects, /ctx\.clip\("evenodd"\)/);
  assert.match(css, /@media\(max-width:350px\)\{\.moneyFlowSection/);
  assert.match(browser, /data-mandala-money-option/);
  // Ignore only code comments and the separately approved native intro sources;
  // preserve the hard prohibition on external network/provider use in local video.
  const executableCode=(stripApprovedIntroVideoSources(studio)+effects).replace(/^[ \t]*\/\/.*$/gm,"");
  assert.doesNotMatch(executableCode, /\bfetch\s*\(|XMLHttpRequest|FormData|localStorage|sessionStorage|sendBeacon|supabase|kling\.ai|higgsfield|heygen|publish/i);

  const diagnostic = ts.transpileModule(effects, {
    fileName: "lib/mandala/money-flow-effects.ts",
    reportDiagnostics: true,
    compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ESNext },
  }).diagnostics || [];
  assert.equal(diagnostic.filter(error => error.category === ts.DiagnosticCategory.Error).length, 0);
});


test("cinematic customer video renders real layered motion, portrait and 720/1080 plus 16:9", async () => {
  const ts = await import("typescript");
  const studio=read("components/mandala-free-video-studio.tsx");
  const renderer=read("lib/mandala/cinematic-money-video.ts");
  const parent=read("components/mandala-meditation-client.tsx");
  const css=read("components/mandala-meditation.module.css");
  const browser=read("scripts/verify-holistic-mandala-browser.mjs");
  assert.match(studio, /data-mandala-cinematic-canvas/);
  assert.match(studio, /paintCinematicMoneyFrame\(ctx, art, moneyScene, adjustedTime, aspect, title\)/);
  assert.match(studio, /const \[outputWidth, outputHeight\] = formatDimensions\(aspect, quality\)/);
  assert.match(studio, /quality === "fullhd" \? 1080 : 720/);
  assert.match(studio, /type Aspect = "square" \| "portrait" \| "landscape"/);
  assert.match(studio, /source = backgroundOnly \? BACKGROUND_CLIP : photoUrl \|\| frameUrl \|\| BACKGROUND_CLIP/);
  assert.match(studio, /CinematicSceneThumbnail/);
  assert.match(studio, /const \[moneyScene, setMoneyScene\] = useState<MoneySceneId \| null>\("golden-rain"\)/);
  assert.match(studio, /videoBitsPerSecond:isApplePhone\?1_400_000:quality==="fullhd"\?5_000_000:3_000_000/);
  assert.match(parent, /photoUrl=\{imageUrl\}/);
  assert.match(renderer, /movingCoins\(ctx,scene,t,w,h,false\)/);
  assert.match(renderer, /movingCoins\(ctx,scene,t,w,h,true\)/);
  assert.match(renderer, /getPortraitLayer\(image\)/);
  assert.match(renderer, /coinTexture\(\)/);
  assert.match(renderer, /ctx\.arc\(0,0,radius,0,Math\.PI\*2\);ctx\.clip\(\)/);
  assert.match(renderer, /ctx\.drawImage\(src,-src\.width\*scale\/2,-src\.height\*scale\/2,src\.width\*scale,src\.height\*scale\)/);
  assert.match(renderer, /c\.fillText\("\$", 70\.5, 72\)/);
  assert.match(renderer, /if\(front&&Math\.abs\(x-w\*\.5\)<w\*\.24/);
  assert.match(css, /\.moneyFlowThumb/);
  assert.match(css, /\.freeVideoPreview\{max-height:500px/);
  assert.match(browser, /data-mandala-cinematic-canvas/);
  assert.match(browser, /money-frame-motion/);
  for (const file of ["components/mandala-free-video-studio.tsx","lib/mandala/cinematic-money-video.ts"]) {
    const diagnostics=ts.transpileModule(read(file),{
      fileName:file,reportDiagnostics:true,
      compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.ESNext,jsx:ts.JsxEmit.ReactJSX},
    }).diagnostics||[];
    assert.equal(diagnostics.filter(d=>d.category===ts.DiagnosticCategory.Error).length,0,file);
  }
  assert.doesNotMatch(stripApprovedIntroVideoSources(studio)+renderer, /\bfetch\s*\(|XMLHttpRequest|FormData|localStorage|sessionStorage|sendBeacon|supabase|kling\.ai|higgsfield|heygen/i);
});


test("existing 12 money scenes retain tap-triggered animated thumbnails", () => {
  const studio=read("components/mandala-free-video-studio.tsx");
  const browser=read("scripts/verify-holistic-mandala-browser.mjs");
  assert.match(studio,/data-mandala-scene-preview=\{scene\}/);
  assert.match(studio,/data-scene-playing=\{playing&&visible\?"true":"false"\}/);
  assert.match(studio,/IntersectionObserver/);
  assert.match(studio,/window\.requestAnimationFrame\(draw\)/);
  assert.match(studio,/playing=\{moneyScene===money\.id&&previewPlaying&&!recording\}/);
  assert.match(studio,/setPreviewPlaying\(true\)/);
  assert.match(studio,/CinematicSceneThumbnail scene=\{money\.id\}/);
  assert.match(studio,/data-real-mp4=\{film\.src\}/);
  assert.match(browser,/actual H\.264 video must advance in time/);
  assert.match(browser,/actual H\.264 video must advance in time/);
});

test("background-only reusable clip is the default, with an explicit photo checkbox", () => {
  const studio=read("components/mandala-free-video-studio.tsx");
  const browser=read("scripts/verify-holistic-mandala-browser.mjs");
  assert.match(studio,/const BACKGROUND_CLIP="local-money-background-only"/);
  assert.match(studio,/url===BACKGROUND_CLIP\?Promise\.resolve\(null\):loadLocalImage\(url\)/);
  assert.match(studio,/const \[backgroundOnly,setBackgroundOnly\]=useState\(true\)/);
  assert.match(studio,/const source = backgroundOnly \? BACKGROUND_CLIP/);
  assert.match(studio,/data-mandala-output-mode/);
  assert.match(studio,/data-video-photo-enabled/);
  assert.doesNotMatch(studio,/className=\{videoStyles\.backgroundChoices\}/);
  assert.match(studio,/setBackgroundOnly\(true\)/);
  assert.match(studio,/backgroundOnly\?\(theme==="money"\?"money-background":theme\+"-background"\)/);
  assert.match(studio,/paintCinematicMoneyFrame\(ctx, art, moneyScene, adjustedTime, aspect, title\)/);
  assert.match(studio,/if \(!art\) return/);
  assert.match(browser,/holistic-house-money-background/);
  for(const label of ['"Animated background only"','"Только видеофон"','"Solo fondo animado"'])
    assert.ok(studio.includes(label),label);
});

test("Safari failed render offers only a source-backed unedited MP4 without pretending it is customized", () => {
  const studio = read("components/mandala-free-video-studio.tsx");
  assert.match(studio, /const originalFallbackCandidate=creationMode==="generated"\?null:cinematicPlan\?\.shots\[0\]/);
  assert.match(studio, /firstPartyFilmFor\(cinematicPlan\.shots\[0\]\.theme,cinematicPlan\.shots\[0\]\.sceneId\)/);
  assert.match(studio, /playbackStatus==="failed" && originalFallbackMp4/);
  assert.match(studio, /data-video-original-fallback-download/);
  assert.match(studio, /exportUnavailable && !result && originalFallbackMp4/);
  assert.match(studio, /setExportUnavailable\(true\)/);
  assert.match(studio, /setExportUnavailable\(false\)/);
  assert.match(studio, /holistic-house-original-scene\.mp4/);
  assert.match(studio, /Это НЕ ваш готовый фильм/);
  assert.match(studio, /duration, format, photo, captions and music were not applied/);
  assert.match(studio, /playbackStatus==="ready"&&\(result\.mode==="catalog"\|\|creditConfirmed\)&&\s*\(!creditCatalog\?\.chargeRequired\|\|creditSession==="signed_in"\|\|result\.mode==="catalog"\) \? <>/,
    "generated files cannot be downloaded before native decode AND authenticated credit confirmation");
  // No user-generated blob is advertised as ready when native decoding fails.
  assert.match(studio, /playbackStatus==="failed"\?<div role="alert" data-video-playback-error>/);
  const allowPublicMp4 = /^\/videos\/holistic-house\/[a-z0-9_-]+(?:\/[a-z0-9_-]+)*\.mp4$/;
  assert.equal(allowPublicMp4.test("/videos/holistic-house/money-films-v1/golden-rain.mp4"), true);
  assert.equal(allowPublicMp4.test("/videos/holistic-house/film-collection-v2/mountain-air.mp4"), true);
  for (const malicious of ["https://other.example/a.mp4", "/api/private.mp4",
    "/videos/holistic-house/../secret.mp4", "/videos/holistic-house/clip.mp4?token=abc",
    "//other.example/videos/holistic-house/a.mp4"]) {
    assert.equal(allowPublicMp4.test(malicious), false, "no unapproved fallback: " + malicious);
  }
});

test("AI Video Create acknowledges only an actually accepted local render preflight", () => {
  const studio=read("components/mandala-free-video-studio.tsx");
  const chat=read("components/mandala-video-director-chat.tsx");
  const startHandler=studio.indexOf("  const startFromHero=()=>{");
  const endHandler=studio.indexOf("    void createVideo();\n    return true;\n  };",startHandler);
  assert.ok(startHandler>=0&&endHandler>startHandler,"existing recorder preflight handler must exist");
  const start=studio.slice(startHandler,endHandler+"    void createVideo();\n    return true;\n  };".length);
  const quick=studio.slice(studio.indexOf("  const createQuickVideo = () => {"),
    studio.indexOf("  const deepAudioPane = ("));
  assert.ok(start.includes("if(recording||preparing||preparingRef.current||jobRef.current||webCodecJobRef.current||photoPending)return false;"),
    "never start a new render while a source photo is decoding or an encoder is active");
  assert.doesNotMatch(start,/\breturn\s*;/);
  assert.ok(start.includes("if(!canGenerate){"),"a blocked Create must explain why");
   assert.ok(start.includes('setNotice("")'),"successful Create clears the previous error notice");
   assert.ok(start.indexOf("if(!canGenerate){")<start.indexOf("void createVideo()"),
     "the encoder still starts only after readiness checks");
   assert.ok(start.includes("return true;"),"the acknowledged local video render remains unchanged");
  assert.match(quick,/if\(narrationInvalid\)[\s\S]*?return false;/);
  assert.match(quick,/return startFromHero\(\);/);
  assert.doesNotMatch(quick,/startFromHero\(\);\s*return true;/);
  assert.match(chat,/if\(accepted===false\)\{addLine\("assistant",t.blocked\);return;\}/);
  assert.match(chat,/setCaptureObserved\(false\);setCaptureStarted\(true\)/);
});

test("only loads the first master MP4 after Play/Create, without deadlocking Create", async () => {
  const studio = read("components/mandala-free-video-studio.tsx");
  assert.match(studio,/data-mandala-master-mp4=\{activeFilm\.src\}/);
  assert.match(studio,/muted playsInline loop preload="none"[\s\S]*?data-mandala-master-mp4/);
  assert.doesNotMatch(studio,/if\(activeFilm && master && !decoded\)master\.load\(\)/);
  assert.match(studio,/const masterPreparation=activeFilm[\s\S]*?ensureDecodedVideoOnUserIntent\(premiumVideoRef\.current,\{timeoutMs:20000\}\)/);
  assert.match(studio,/if\(!\(await masterPreparation\)\)[\s\S]*?setExportUnavailable\(true\)/);
  assert.match(studio,/const canGenerate = Boolean\(source\) &&/);
  assert.doesNotMatch(studio,/const canGenerate = Boolean\(source\) && \(!activeFilm \|\| premiumReady\)/);
  assert.match(studio,/onClick=\{openReadyForGeneration\}/);
  assert.match(studio,/data-mandala-video-generate[\s\S]*?onClick=\{openReadyForGeneration\}/);
  const { ensureDecodedVideoOnUserIntent }=await import("../lib/mandala/intent-video-loading.mjs");
  class FakeVideo extends EventTarget {
    readyState=0;videoWidth=0;videoHeight=0;error=null;networkState=1;muted=false;
    loadCalls=0;playCalls=0;removed=0;
    load(){this.loadCalls++;}
    play(){this.playCalls++;return Promise.resolve();}
    removeEventListener(...args){super.removeEventListener(...args);this.removed++;}
    emitReady(){this.readyState=2;this.videoWidth=1080;this.videoHeight=1920;this.dispatchEvent(new Event("canplay"));}
  }
  const v=new FakeVideo();
  assert.equal(v.loadCalls,0,"mount alone never starts a request");
  const result=ensureDecodedVideoOnUserIntent(v,{timeoutMs:1500});
  assert.equal(v.loadCalls,1,"trusted Create starts exactly one media load");
  assert.equal(v.playCalls,1,"iPhone play starts in the same event, not a later effect");
  v.emitReady();
  assert.equal(await result,true,"only a real decoded frame unblocks export");
  assert.equal(v.removed,3,"media listeners are cleaned up");
  assert.equal(await ensureDecodedVideoOnUserIntent(v),true);
  assert.equal(v.loadCalls,1,"reusing a decoded video does not reload");
  const loading=new FakeVideo();loading.networkState=2;
  const pending=ensureDecodedVideoOnUserIntent(loading,{timeoutMs:1500});
  assert.equal(loading.loadCalls,0,"existing in-flight MP4 load is never reset");
  loading.emitReady();assert.equal(await pending,true);
  const bad=new FakeVideo();const failed=ensureDecodedVideoOnUserIntent(bad,{timeoutMs:1500});
  bad.error={code:4};bad.dispatchEvent(new Event("error"));
  assert.equal(await failed,false,"codec errors never produce a claimed video");
  const stalled=new FakeVideo();
  assert.equal(await ensureDecodedVideoOnUserIntent(stalled,{timeoutMs:10}),false,
    "stalled Safari decoders have a finite timeout");
});
