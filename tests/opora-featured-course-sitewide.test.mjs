import assert from 'node:assert/strict'
import test from 'node:test'
import { readFileSync } from 'node:fs'
import { ACTIVE_COURSE_PROGRAM_ID, isPublicCourseProgramAvailable, getCourseProgram } from '../lib/inner-growth/course-programs.js'

const read = file => readFileSync(new URL('../' + file, import.meta.url), 'utf8')

test('public course enrollments focus on Anti-Stress without deleting old programme definitions', () => {
  assert.equal(ACTIVE_COURSE_PROGRAM_ID, 'stress')
  assert.equal(isPublicCourseProgramAvailable('stress'), true)
  assert.equal(isPublicCourseProgramAvailable('focus'), false)
  assert.equal(isPublicCourseProgramAvailable('confidence'), false)
  assert.ok(getCourseProgram('focus'))
  assert.ok(getCourseProgram('confidence'))
  const ui = read('components/app/my-course.jsx')
  assert.match(ui, /program.id !== ACTIVE_COURSE_PROGRAM_ID/)
  assert.match(ui, /data-coming-soon/)
  assert.match(ui, /programId !== null && programId !== ACTIVE_COURSE_PROGRAM_ID/)
  assert.match(ui, /const entryConcerns=courseConcernsFromIntent\(entry, locale\)/)
  assert.match(ui, /applyProgramIntake\(started,programme,epoch,entryConcerns\)/)
})

test('original navy and burgundy free-review banner stays distinct from contextual course offers', () => {
  const bar = read('components/sitewide-review-ribbon.tsx')
  const offers = read('components/sitewide-antistress-banner.tsx')
  const style = read('components/sitewide-antistress-banner.module.css')
  const shell = read('components/site-shell.tsx')
  const home = read('components/holistic-house-home.tsx')
  const picker = read('app/[locale]/client/tests/page.tsx')
  const publicExplorer = read('components/app/public-test-explorer.jsx')
  const client = read('components/app/cabinet-landing.jsx')
  const course = offers.slice(offers.indexOf('export function TestSelectionCourseBanner'))
  assert.match(shell, /<SitewideAntistressBanner initialLocale=\{lang\} \/>/)
  assert.match(bar, /export function SitewideAntistressBanner/)
  assert.match(bar, /data-sitewide-personal-review-banner/)
  // The global marketing ribbon must never appear above Video Studio.
  const videoGuard = String.raw`/^\/(?:ru|en|es)\/holistic-support\/mandala\/?$/`;
  assert.ok(bar.includes(videoGuard),"all Studio locales suppress the global ribbon");
  assert.ok(bar.includes("if (isDistractionSensitivePage(pathname)) return null"));
  const videoPath = /^\/(?:ru|en|es)\/holistic-support\/mandala\/?$/;
  for (const locale of ["ru","en","es"]) {
    assert.ok(videoPath.test("/"+locale+"/holistic-support/mandala"));
    assert.ok(videoPath.test("/"+locale+"/holistic-support/mandala/"));
    assert.equal(videoPath.test("/"+locale+"/holistic-support"),false);
    assert.equal(videoPath.test("/"+locale+"/services/free-situation-review"),false);
  }

  assert.ok(bar.includes('className={styles.cta} href={`/${locale}/services/free-situation-review`}'))
  assert.match(bar, /Get free review/)
  assert.match(style, /\.ribbon\{/)
  assert.ok(style.includes('background:#102849'), 'original navy background')
  assert.ok(style.includes('background:#922f51'), 'original burgundy CTA')
  assert.ok(course.includes('data-tests-course-banner'))
  assert.ok(course.includes('app/course?program=stress'))
  assert.ok(course.includes('locale === "es" ? "en" : locale'))
  // Home's approved dialogue-first layout defers discovery sections; course
  // offers remain contextual to the test explorer instead of its first paint.
  assert.match(home, /<HomeDialogueEntry locale=\{locale\} \/>/)
  assert.match(home, /<HomeDeferredSections locale=\{locale\} \/>/)
  assert.ok(home.indexOf('<HomeDialogueEntry') < home.indexOf('<HomeDeferredSections'))
  assert.doesNotMatch(home, /<HomepageTopicJourneys|<TestSelectionCourseBanner/)
  assert.ok(picker.includes('<PublicTestExplorer locale={locale} embedded'))
  assert.ok(!picker.includes('<TestSelectionCourseBanner'))
  const leadingReview = '{reviewFirst && <TestSelectionCourseBanner locale={locale} showCourse={false} showReview />}'
  const trailingOffers = '<TestSelectionCourseBanner locale={locale} showReview={!reviewFirst} />'
  assert.match(publicExplorer, /reviewFirst = false/)
  assert.ok(publicExplorer.includes(leadingReview))
  assert.ok(publicExplorer.includes(trailingOffers))
  assert.equal((publicExplorer.match(/<TestSelectionCourseBanner\b/g) ?? []).length, 2)
  assert.ok(publicExplorer.indexOf(leadingReview) < publicExplorer.indexOf('<TestExplorer'))
  assert.ok(publicExplorer.indexOf('<TestExplorer') < publicExplorer.indexOf(trailingOffers))
  assert.match(client, /phase === 'catalog' && <div id="cabinet-tests"><PublicTestExplorer/)
  assert.ok(!client.includes('TestSelectionCourseBanner'))
  assert.match(course, /coursePrimary/)
  assert.match(course, /courseSecondary/)
  assert.ok(course.includes('course-focus-mountain-boy.webp'))
  assert.ok(course.includes('data-tests-review-banner'))
  assert.ok(course.includes('services/free-situation-review'))
  assert.ok(course.includes('andy-about.png'))
  assert.ok(course.includes('showReview &&'))
  assert.ok(course.includes('showCourse &&'))
  assert.match(style, /\.courseCard,\s*\.reviewCard\s*\{[^}]*background:\s*#fffefa/)
  assert.match(style, /\.courseCardInner\s*\{[^}]*display:\s*grid;[^}]*grid-template-columns:\s*minmax\(122px,\s*31%\) minmax\(0,\s*1fr\)/)
  assert.match(style, /@media\s*\(max-width:\s*560px\)[\s\S]*?\.courseCardInner,\s*\.testOffersPair \.courseCardInner\s*\{\s*grid-template-columns:\s*minmax\(98px,\s*30%\) minmax\(0,\s*1fr\)/)
  for (const translation of ['Пройдите курс «Антистресс»', 'Take the free Anti-Stress course', 'Haz el curso gratuito «Antiestrés»']) {
    assert.ok(offers.includes(translation), translation)
  }
  assert.match(style, /\.courseActions\s*\{[^}]*display:\s*flex/)
  assert.ok(style.includes('max-width:680px'))
  for (const unwanted of ['localStorage', 'sessionStorage', 'fetch(']) {
    assert.ok(!bar.includes(unwanted) && !offers.includes(unwanted))
  }
})

test('all public course banners and landing pages lead to the Anti-Stress option', () => {
  const academy = read('components/academy-free-course-banner.tsx')
  const report = read('components/app/free-course-banner.jsx')
  const landing = read('components/public-growth-courses.tsx')
  const cabinet = read('components/public-course-cabinet.tsx')
  assert.match(academy, /app\/course\?program=stress/)
  assert.match(report, /app\/course\?program=stress/)
  assert.match(landing, /\["stress"\] as const/)
  assert.match(landing, /app\/course\?program=stress/)
  assert.doesNotMatch(landing, /\?entry=personal/)
  assert.match(cabinet, /\?program=stress/)
})


test('global review ribbon and iHelp route checks do not import contextual media/catalogue modules',()=>{
 const shell=read('components/site-shell.tsx'), ribbon=read('components/sitewide-review-ribbon.tsx');
 const offers=read('components/sitewide-antistress-banner.tsx'), help=read('components/sitewide-ihelp.tsx');
 const routes=read('lib/shamanica-route-scope.ts'), catalog=read('lib/shamanica-personal-catalog.ts');
 assert.match(shell,/from "@\/components\/sitewide-review-ribbon"/);
 assert.doesNotMatch(shell,/from "@\/components\/sitewide-antistress-banner"/);
 assert.doesNotMatch(ribbon,/next\/image|static-portrait|public-card-artwork|course-catalog|TestSelectionCourseBanner|shamanica-personal-catalog/);
 assert.match(offers,/export \{ SitewideAntistressBanner \} from "\.\/sitewide-review-ribbon"/);
 assert.match(ribbon,/from "@\/lib\/shamanica-route-scope"/);
 assert.match(help,/from "@\/lib\/shamanica-route-scope"/);
 assert.doesNotMatch(help,/from "@\/lib\/shamanica-personal-catalog"/);
 assert.doesNotMatch(routes,/^import /m);
 assert.match(catalog,/export \{ isShamanicServiceId, isShamanicPracticePage \} from "\.\/shamanica-route-scope"/);
});
