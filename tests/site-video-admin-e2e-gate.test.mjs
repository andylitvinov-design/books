
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import test from 'node:test'
const workflow=readFileSync('.github/workflows/site-video-browser.yml','utf8')
const source=readFileSync('scripts/verify-site-video-admin-browser.mjs','utf8')
const publicSource=readFileSync('scripts/verify-site-video-browser.mjs','utf8')
test('owner browser E2E uses real protected v2 session bridge and isolated provider, never legacy static credentials',()=>{
  assert.match(workflow,/admin-verified-owner-browser:/)
  assert.match(workflow,/postgres:17-alpine/)
  assert.match(workflow,/redis:7-alpine/)
  assert.match(workflow,/HH_APP_TEST_RUNTIME: isolated/)
  assert.match(workflow,/HH_APP_PRODUCTION_APPROVED: 'false'/)
  assert.ok(workflow.includes("if: ${{ github.event_name == 'workflow_dispatch' || (github.event_name == 'pull_request' && github.event.pull_request.draft == false) }}"))
  assert.match(workflow,/node scripts\/ci-site-video-scope\.mjs/)
  assert.match(source,/\/api\/app\/practitioner\/open/)
  assert.match(source,/\/admin\/videos/)
  assert.match(source,/\^v2/)
  assert.match(source,/context.request.post/)
  assert.match(source,/createServerClient/)
  assert.match(source,/alg:'HS256'/)
  assert.match(source,/Next dev server did not start/)
  assert.match(source,/owner bridge must mint/i)
  assert.doesNotMatch(source,/prescriptions-admin-v1/)
  assert.doesNotMatch(publicSource,/prescriptions-admin-v1/)
  assert.match(source,/adminContext.newPage/)
  assert.match(source,/const videoLanguage = target.locator/)
  assert.match(source,/await ru.click\(\)/)
  assert.match(source,/await en.click\(\)/)
  assert.match(source,/await save\('publish'\)/)
  assert.match(source,/pageErrors\.push\('public: '/)
  assert.match(source,/pageErrors\.push\('owner editor: '/)
  assert.match(source,/assert\.deepEqual\(pageErrors,\[\],/)
  assert.match(source,/await save\('hide'/)
  assert.match(source,/await save\('draft'\)/)
  assert.match(source,/Concurrent edit rejected/)
  assert.match(source,/Spanish About/)
  assert.match(publicSource,/Guest cannot access video editor/)
  assert.match(publicSource,/Nine video service routes/)
})

test('video editor reconciles locale after independently hydrated header and manager',()=>{
  const s=readFileSync('components/site-video-manager.tsx','utf8')
  const h=readFileSync('components/prescription-admin-header.jsx','utf8')
  assert.match(s,/setUiLocale\(readUiLocale\(document\.cookie\) === "ru" \? "ru" : "en"\)/)
  assert.match(s,/window\.addEventListener\("holistic-house-ui-locale", onLocale\)/)
  assert.match(h,/saveUiLocale\(nextLocale\)/)
  assert.match(source,/await expect\(target\.locator\('\.site-video-manager'\)\)\.toHaveAttribute\('lang', 'ru'\)/)
  assert.match(source,/await expect\(target\.locator\('\.site-video-manager'\)\)\.toHaveAttribute\('lang', 'en'\)/)
})



test('shared homeopathy players wait for hydration before another publication',()=>{
  const navigate=source.slice(source.indexOf('async function navigate(target)'),source.indexOf('\n}',source.indexOf('async function navigate(target)')))
  assert.match(navigate,/main\.homeopathy-shell[\s\S]*await page\.waitForFunction\(\(\)=>history\.pushState\.toString\(\)\.includes\('__NA'\)\)/)
  assert.match(source,/assert\.deepEqual\(pageErrors,\s*\[\]/)
})

test('both published slots stay interactive in their own locale after FAQ replaces the document',()=>{
  const check=source.slice(source.indexOf("if (slot.id === 'homeopathy-intro'"),source.indexOf('pass(`All ${publicSlots.length}'))
  assert.match(check,/\['homeopathy-intro', 'homeopathy-faq'\]/)
  assert.ok(check.includes('[data-video-slot="${id}"][data-video-locale="${locale}"]'))
  assert.ok(check.includes('await expect(section).toContainText(`QA ${id} ${locale}`)'))
  assert.match(check,/button\.site-video-play[\s\S]*await expect\(play\)\.toBeEnabled\(\)/)
  assert.ok(check.includes("await expect(play).toHaveAttribute('aria-busy', 'false')"))
  assert.match(check,/assert\.deepEqual\(pageErrors, \[\]/)
})

test('owner publication reads the anonymous page first and loads the real priority covers',()=>{
  const generate=source.indexOf("await exec(process.execPath, ['scripts/build-public-card-artwork.mjs'])")
  assert.ok(generate>=0 && generate<source.indexOf('app=spawn('))
  const loop=source.slice(source.indexOf('for (const slot of publicSlots)'))
  assert.ok(loop.includes("if (slot.id === 'homeopathy-intro' || slot.id === 'services-intro')"))
  const before=loop.indexOf('await publicContext.request.get(origin + destination')
  assert.ok(before>=0 && before<loop.indexOf("await save('publish')"))
  assert.match(loop,/!markup\.includes\(title\)/)
  assert.match(loop,/await save\('publish'\)[\s\S]*await navigate\(destination\)[\s\S]*remedies-book-grid[\s\S]*image\.decode\(\)/)
})

test('same-document anchor navigation reloads published snapshot without popstate recursion',()=>{
  for (const script of [source, publicSource]) {
    assert.match(script,/const sameDocument\s*=/);
    assert.match(script,/previous\.origin\s*===\s*destination\.origin/);
    assert.match(script,/previous\.pathname\s*===\s*destination\.pathname/);
    assert.match(script,/previous\.search\s*===\s*destination\.search/);
    assert.match(script,/await expect\(page\.locator\('main'\)\.first\(\)\)\.toBeVisible\(\)/);
  }
  // The owner verifier needs an exact fragment after a real publish. A
  // same-path reload cannot move to another fragment.
  assert.match(source,/if\(sameDocument&&previous\.hash!==destination\.hash\)await page\.goto\('about:blank',options\)/);
  assert.match(source,/sameDocument&&previous\.hash===destination\.hash\s*\?\s*await page\.reload\(options\)\s*:\s*await page\.goto\(destination\.href,\s*options\)/);
  assert.match(source,/if\(destination\.hash\)await expect\(page\)\.toHaveURL\(destination\.href\)/);
  assert.match(publicSource,/sameDocument\s*\?\s*await page\.reload\(options\)\s*:\s*await page\.goto\(destination\.href,\s*options\)/);
  assert.match(source,/assert\.deepEqual\(pageErrors,\[\],/);
  assert.doesNotMatch(source,/^[ \t]*pageErrors\s*=\s*\[\]/m); // no post-initialization reset.
});

// Publishing keeps the editor's client-side aria-live confirmation mounted.
// Public route/tag invalidation is still mandatory; never publish a stale site.
test('site-video publish invalidates public pages but does not remount active editor before feedback',()=>{
  const actions=readFileSync('app/admin/videos/actions.js','utf8');
  assert.match(actions,/revalidateTag\('holistic-house-published-site-videos'\)/);
  assert.match(actions,/revalidatePath\(page\)/);
  assert.match(actions,/if \(record\.slot === 'consultation'\) revalidatePath/);
  assert.doesNotMatch(actions,/^\s*revalidatePath\('\/admin\/videos'\)/m);
  const ui=readFileSync('components/site-video-manager.tsx','utf8');
  assert.match(ui,/setRecords\(previous =>/);
  assert.match(ui,/setNotice\(\{ key, kind: intent \}\)/);
  assert.match(ui,/<div aria-live="polite" aria-atomic="true">/);
  assert.match(source,/await expect\(target\.locator\('\[aria-live="polite"\]'\)\)\.toContainText\('Video published to the selected page\.', \{ timeout: 30_000 \}\)/);
});

test('draft acknowledgement follows an actual action and durable revision; only public changes invalidate',()=>{
  const actions=readFileSync('app/admin/videos/actions.js','utf8')
  const saved=actions.indexOf('await store.save(record, input.expectedRevision)')
  const draft=actions.indexOf("if (input.intent === 'draft') return { ok: true, record }")
  const invalidation=actions.indexOf("revalidateTag('holistic-house-published-site-videos')")
  assert.ok(saved>=0&&draft>saved&&invalidation>draft)
  assert.match(source,/target\.waitForResponse\(response => \{/)
  assert.match(source,/input\?\.intent === 'draft' && input\.title === draftTitle/)
  assert.match(source,/assert\.equal\(response\.status\(\), 200, 'real draft action must respond'\)/)
  assert.match(source,/assert\.equal\(stored\.revision, input\.expectedRevision \+ 1/)
  assert.match(source,/assert\.deepEqual\(await publishedSnapshot\(\), beforeDraft/)
})

test('video language buttons accept the first click only once the editor has subscribed',()=>{
  const ui=readFileSync('components/site-video-manager.tsx','utf8')
  assert.match(ui,/const \[editorReady, setEditorReady\] = useState\(false\)/)
  assert.match(ui,/window\.addEventListener\("holistic-house-ui-locale", onLocale\);[^}]*setEditorReady\(true\)/)
  assert.match(ui,/site-video-language-picker[^]*?aria-pressed=\{locale === language\} disabled=\{!editorReady \|\| pending\}/)
  assert.match(source,/await videoLanguage\.nth\(1\)\.click\(\)\s*await expect\(videoLanguage\.nth\(1\)\)\.toHaveAttribute\('aria-pressed', 'true'\)/)
})

test('one isolated editor worker uses Turbopack without overriding Next memory limits or replaying actions',()=>{
  const spawn=source.slice(source.indexOf('app=spawn(process.execPath'),source.indexOf('app.stdout.pipe(log)'))
  assert.ok(spawn.includes("['node_modules/next/dist/bin/next','dev','--turbopack','-p','3100','-H','127.0.0.1']"))
  assert.equal(source.match(/app=spawn\(process\.execPath/g)?.length,1)
  assert.doesNotMatch(spawn,/--disable-source-maps/)
  assert.doesNotMatch(spawn,/max[-_]old[-_]space[-_]size|NEXT_DISABLE_MEM_OVERRIDE|NODE_OPTIONS/)
  assert.match(spawn,/HH_APP_TEST_RUNTIME:'isolated'/)
  assert.match(spawn,/HH_APP_PRODUCTION_APPROVED:'false'/)
})
