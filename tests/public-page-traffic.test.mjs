import test from 'node:test'
import assert from 'node:assert/strict'
import {safePublicPagePath,safePublicSource,sourceFromPublicEntry,privateCoachingReflectionUrl} from '../lib/analytics/public-page-traffic.mjs'
import {summarizePublicPageTraffic,publicPageDigestLines} from '../lib/analytics/public-page-traffic-report.mjs'
import {existsSync, readFileSync} from 'node:fs'

// Guest reflection URLs are already source-owned. Exercise the exact public
// links and malformed mixed starts without admitting them to analytics.
test('all intimate guest launches opt out of automatic page and click statistics',()=>{
 for(const locale of ['ru','en','es']){
  const route='https://holistichouse.vercel.app/'+locale+'/coaching/sessions'
  for(const suffix of ['?start=hh_sex_guided_sex_express_01_v1','?start=hh_sex_guided_unknown_v1','?start=hh_sex_guided_sensual_01_v1&coach=mira','?start=ordinary&start=hh_sex_guided_x','?start=tantric_intimacy_reflective_v1','?start=hh%5Fsex%5Fguided%5Fx']){
   assert.equal(privateCoachingReflectionUrl(route+suffix),true)
  }
  for(const suffix of ['', '?start=grow_overload_20_v1','?topic=sex','?start=unrelated&coach=mira']){
   assert.equal(privateCoachingReflectionUrl(route+suffix),false)
  }
  assert.equal(privateCoachingReflectionUrl(route+'/?start=hh_sex_guided_x'),true)
  assert.equal(privateCoachingReflectionUrl(route+'-other?start=hh_sex_guided_x'),false)
  assert.equal(privateCoachingReflectionUrl('https://holistichouse.vercel.app/'+locale+'/my-coach/programs?start=hh_sex_guided_x'),false)
  assert.equal(safePublicPagePath('/'+locale+'/coaching/sessions'),'/'+locale+'/coaching/sessions')
 }
 assert.equal(privateCoachingReflectionUrl('invalid'),false)
 assert.equal(privateCoachingReflectionUrl(null),false)
 const collector=readFileSync(new URL('../components/public-page-traffic.tsx',import.meta.url),'utf8')
 const middleware=readFileSync(new URL('../middleware.ts',import.meta.url),'utf8')
 assert.match(collector,/!privateCoachingReflectionUrl\(window\.location\.href\)/)
 assert.match(collector,/referrerPolicy: "no-referrer"/)
 assert.match(collector,/function sendPublicStat[\s\S]*?if \(!countAllowed\(\)\) return;/)
 assert.match(collector,/const recordClick = \(event: MouseEvent\) => \{\s*if \(!countAllowed\(\)/)
 assert.match(middleware,/const sensitiveReflectionDocument = privateCoachingReflectionUrl\(request\.url\)/)
 assert.match(middleware,/if \(sensitiveReflectionDocument \|\| privateDocument \|\| authCookieChanges\.length\) \{[\s\S]*?'X-Robots-Tag', 'noindex, nofollow, noarchive'[\s\S]*?'Referrer-Policy', 'no-referrer'/)
})
const period={yesterday:'2026-10-24',weekStart:'2026-10-18'}
test('strictly public marketing paths, no private pages, queries or arbitrary slugs',()=>{
 assert.equal(safePublicPagePath('/en/services/alchemy-of-soul'),'/en/services/alchemy-of-soul')
 assert.equal(safePublicPagePath('/ru/holistic-support'),'/ru/holistic-support')
 assert.equal(safePublicPagePath('/es/explore/business'),'/es/explore/business')
 for(const p of ['/en/app/practice','/admin','/api','/en/tests/test','/en/client',
 '/en/report','/en/services/a?email=hi','/en/services/%20','/en/services//bad','/en/services/a/b/c/d'])
  assert.equal(safePublicPagePath(p),null,p)
 assert.equal(safePublicSource('evil-referrer'),null)
})
test('referral taxonomy never stores untrusted UTM/source names or referral URL',()=>{
 assert.equal(sourceFromPublicEntry('https://holistichouse.vercel.app/en/services/a'),'direct')
 assert.equal(sourceFromPublicEntry('https://holistichouse.vercel.app/en/services/a?utm_source=ig&utm_medium=paid_social'),'instagram-paid')
 assert.equal(sourceFromPublicEntry('https://holistichouse.vercel.app/en?utm_source=google&utm_medium=cpc'),'google-paid')
 assert.equal(sourceFromPublicEntry('https://holistichouse.vercel.app/en','https://www.google.com/search?q=sensitive'),'google-organic')
 assert.equal(sourceFromPublicEntry('https://holistichouse.vercel.app/en','https://any.example/path?private=abc'),'referral')
 assert.equal(sourceFromPublicEntry('https://holistichouse.vercel.app/en?utm_source=someone@example.com'),'unknown')
 assert.equal(sourceFromPublicEntry('https://holistichouse.vercel.app/en?utm_source=google&utm_source=facebook'),'unknown')
})
test('yesterday/weekly page ranking and sources are accurate and exclude invalid/private rows',()=>{
 const rows=[
  {day:'2026-10-24',pagePath:'/en/services/a',source:'google-organic',landings:6,views:10,clicks:3},
  {day:'2026-10-24',pagePath:'/en/services/a',source:'instagram-paid',landings:2,views:4,clicks:2},
  {day:'2026-10-21',pagePath:'/en/services/b',source:'telegram',landings:9,views:12,clicks:6},
  {day:'2026-10-24',pagePath:'/en/app/private',source:'direct',landings:999,clicks:999},
  {day:'2026-10-24',pagePath:'/en/services/a',source:'private-email@test',landings:200,clicks:300},
  {day:'2026-10-25',pagePath:'/en/services/a',source:'google-paid',landings:200,clicks:400}
 ]
 const got=summarizePublicPageTraffic(rows,period)
 assert.deepEqual(got.totals.yesterday,{landings:8,views:14,clicks:5})
 assert.deepEqual(got.totals.week,{landings:17,views:26,clicks:11})
 assert.equal(got.periods.yesterday[0].path,'/en/services/a')
 assert.equal(got.periods.week[0].path,'/en/services/a')
 const message=publicPageDigestLines(rows,period).join('\n')
 assert.match(message,/Google поиск 6 · Instagram реклама 2/)
 assert.match(message,/топ-10 страниц по просмотрам/)
 assert.match(message,/26|14/)
 assert.doesNotMatch(message,/private-email|any\.example|999|400|sensitive|уникальных посетителей: 26/)
})
test('GA4/Meta remain off; anonymous public counts are automatic but honor durable opt-out',()=>{
 const tag=readFileSync(new URL('../lib/public-analytics.ts',import.meta.url),'utf8')
 const collector=readFileSync(new URL('../components/public-page-traffic.tsx',import.meta.url),'utf8')
 const endpoint=readFileSync(new URL('../app/api/analytics/public-page/route.js',import.meta.url),'utf8')
 const service=readFileSync(new URL('../app/api/marketplace/service-event/route.js',import.meta.url),'utf8')
 const migration=readFileSync(new URL('../supabase/migrations/20261025175000_hh_public_page_source_daily.sql',import.meta.url),'utf8')
 assert.match(tag,/PUBLIC_ANALYTICS_AVAILABLE = false/)
 assert.match(collector,/window\.location\.hostname === "holistichouse\.vercel\.app"/)
 assert.match(collector,/!hasCookie\("hh_public_stats_consent", "denied"\)/)
 assert.match(endpoint,/new URL\(request\.url\)\.hostname !== 'holistichouse\.vercel\.app'/)
 assert.match(collector,/!hasCookie\("hh_public_stats_skip", "1"\)/)
 assert.doesNotMatch(collector,/"hh_public_stats_consent", "v1"/)
 assert.match(endpoint,/request\.cookies\.get\('hh_public_stats_consent'\)\?\.value === 'denied'/)
 assert.doesNotMatch(endpoint,/request\.cookies\.get\('hh_public_stats_consent'\)\?\.value !== 'v1'/)
 assert.match(collector,/credentials: "same-origin"/)
 assert.match(endpoint,/requireSameOrigin\(request,config\)/)
 assert.match(endpoint,/publicStatsExclusion\(request,config\)/)
 assert.match(endpoint,/public_page_source_daily/)
 assert.match(service,/publicStatsExclusion\(request,config\)/)
 assert.match(migration,/force row level security/i)
 assert.match(migration,/revoke all on table.*public_page_source_daily/s)
 assert.match(migration,/hh_app_backend/)
 assert.doesNotMatch(migration,/email|ip_address|user_id|visitor_id|referrer_url/i)
})

test('top pages are ranked by views, not by clicks, for two completed Toronto periods',()=>{
 const rows=[]
 for(let i=0;i<12;i++){
   const p='/en/services/page-'+String(i).padStart(2,'0')
   rows.push({day:period.yesterday,pagePath:p,source:'google-organic',
     landings:i+1,views:(12-i)*10,clicks:i*100})
   rows.push({day:period.weekStart,pagePath:p,source:'telegram',
     landings:1,views:1,clicks:0})
 }
 const stats=summarizePublicPageTraffic(rows,period)
 assert.equal(stats.periods.yesterday[0].path,'/en/services/page-00')
 assert.equal(stats.periods.week[0].path,'/en/services/page-00')
 const message=publicPageDigestLines(rows,period).join('\n')
 assert.match(message,/Вчера · топ-10 страниц по просмотрам/)
 assert.match(message,/За 7 дней · топ-10 страниц по просмотрам/)
 assert.ok(message.indexOf('page-00')<message.indexOf('page-01'))
 assert.doesNotMatch(message,/page-10|page-11/)
 assert.match(message,/Источники входов вчера: Google поиск/)
 assert.match(message,/Источники входов за 7 дней: Google поиск/)
 assert.ok(message.length<2600,message.length)
})
test('empty aggregates are not called zero visitors and never include private pages',()=>{
 const message=publicPageDigestLines([],period).join('\n')
 assert.match(message,/нет измеренных данных/)
 assert.match(message,/пока нет измеренных агрегированных посещений/)
 assert.doesNotMatch(message,/посещений: 0/)
 const tracker=readFileSync(new URL('../components/public-page-traffic.tsx',import.meta.url),'utf8')
 const choice=readFileSync(new URL('../components/analytics-consent.tsx',import.meta.url),'utf8')
 const privacy=readFileSync(new URL('../app/privacy/page.tsx',import.meta.url),'utf8')
 const layout=readFileSync(new URL('../app/layout.tsx',import.meta.url),'utf8')
 // A fresh browser must never see a sitewide analytics popup.
 assert.doesNotMatch(layout,/FirstPartyStatsNotice/)
 assert.match(layout,/<PublicPageTraffic\s*\/>/)
 assert.match(tracker,/function countAllowed\(\)/)
 assert.match(tracker,/!countAllowed\(\)/)
 assert.match(tracker,/holistic-house:public-stats-consent/)
 assert.match(choice,/setFirstPartyConsent\(allow\)/)
 assert.match(choice,/allow \? "v1" : "denied"/)
 assert.match(choice,/firstPartyCookie\(publicStatsCookie\) !== "denied"/)
 assert.match(privacy,/<FirstPartyStatsPreferences \/>/)
 assert.match(choice,/export function FirstPartyStatsPreferences\(\)/)
 assert.match(privacy,/automatically count aggregate entrances/)
 assert.doesNotMatch(tracker,/analytics\.google|gtag|facebook\.com\/tr/)
 assert.doesNotMatch(choice,/<aside\b/)
})


test('P0 nonessential popup policy: approved global shell only, no automatic request overlays',()=>{
 const layout=readFileSync(new URL('../app/layout.tsx',import.meta.url),'utf8')
 const rules=readFileSync(new URL('../AGENTS.md',import.meta.url),'utf8')
 const privacy=readFileSync(new URL('../app/privacy/page.tsx',import.meta.url),'utf8')
 // Deliberate review gate: every new global JSX mount requires an owner-approved
 // noninterruptive UX review, not a silent addition of another popup.
 const mounted=[...layout.matchAll(/<([A-Z][A-Za-z0-9]*)\b/g)].map(match=>match[1])
 assert.deepEqual(mounted,[
  'DocumentPathProvider', // Context only: stable SSR state for existing navigation.
  'PwaRegistration',
  'NativeLinkHandler',
  'NativeExternalLinks',
  'CspNavigationBoundary',
  'Ga4Analytics',
  'SitewideAntistressBanner',
  'HomePersonalSpaceProvider',
  'SitewideLeadCaptureDeferred',
  'AnalyticsConsent',
  'PublicPageTraffic',
  'MobileBottomNavigation',
  // Approved shared six-tab dock is a persistent navigation surface, not an auto-open popup.
  'UnifiedMobileDock',
  // Owner-requested iHelp is a small button; the dialogue exists only after an explicit click.
  'SitewideIHelp'
 ],'Unexpected global widget: review for nonessential auto-open prompts before changing this guard')
 const deferred=readFileSync(new URL('../components/sitewide-lead-capture-deferred.tsx',import.meta.url),'utf8')
 assert.match(deferred,/if \(!route\) return null;/)
 assert.match(deferred,/if \(Capture\) return <Capture \/>;/)
 assert.doesNotMatch(deferred,/<(?:dialog|AlertDialog|Modal|Toast|BottomSheet)\b/)
 const dock=readFileSync(new URL('../components/unified-mobile-dock.tsx',import.meta.url),'utf8')
 assert.match(dock,/if \(!visible\) return null;/,'Global MyTube nav stays route-scoped')
 assert.match(dock,/<nav ref=\{navRef\} data-hh-unified-dock/,'Only the approved navigation region is mounted')
 assert.match(dock,/UNIFIED_DOCK_IDS\.map\(id =>/,'Only the six approved destinations are used')
 assert.doesNotMatch(dock,/<(?:dialog|AlertDialog|Modal|Toast|BottomSheet)\b/,'Navigation must not introduce a popup')
 assert.equal(existsSync(new URL('../components/first-party-stats-notice.tsx',import.meta.url)),false,
   'Delete obsolete notice rather than remounting or renaming its popup')
 assert.doesNotMatch(layout,/FirstPartyStatsNotice|[<]dialog\b|[<](?:AlertDialog|Modal|Toast|BottomSheet)\b/,
   'No auto-open dialog or floating consent box in the shared site layout')
 assert.match(rules,/Sitewide UX policy — no unsolicited popup requests/)
 assert.match(rules,/Never automatically open or mount/)
 assert.match(privacy,/<FirstPartyStatsPreferences\s*\/>/,
   'Privacy settings must remain accessible without an unsolicited prompt')
})

test('owner-invoked sitewide iHelp reuses the existing guest-safe agent and never auto-opens',()=>{
 const layout=readFileSync(new URL('../app/layout.tsx',import.meta.url),'utf8')
 const trigger=readFileSync(new URL('../components/sitewide-ihelp.tsx',import.meta.url),'utf8')
 const chat=readFileSync(new URL('../components/holistic-agent-chat.tsx',import.meta.url),'utf8')
 assert.match(layout,/<SitewideIHelp\s*\/>/)
 assert.match(trigger,/data-hh-ihelp-trigger/)
 assert.match(trigger,/setOpen\(true\)/)
 assert.match(trigger,/function show\(\)/)
 assert.match(trigger,/pageHelpFromRoute/)
 assert.match(trigger,/<HolisticAgentChat locale=\{locale\} compact messengerView pageHelp=\{context\}/)
 assert.match(trigger,/\[data-orders-clients-hub\]/)
 assert.doesNotMatch(trigger,/useEffect\(\(\)=>\{\s*setOpen\(true\)/)
 assert.match(chat,/data-hh-ihelp-actions/)
 const start=readFileSync(new URL('../components/assistant-start.tsx',import.meta.url),'utf8')
 assert.match(chat,/import \{AssistantStart\} from "@\/components\/assistant-start"/)
 assert.match(chat,/<AssistantStart locale=\{locale\} pageHelp section=\{pageHelp.section\} onAsk=\{\(\)=>\{\s*composerRef.current\?\.focus\(/)
 assert.match(start,/<button[^>]+data-hh-ihelp-ask=\{pageHelp\|\|undefined\} onClick=\{onAsk\}/)
 assert.match(chat,/data-page-help=\{pageHelp\?/)
});
