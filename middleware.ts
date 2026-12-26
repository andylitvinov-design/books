import { isExpressAnalysisDocument } from './lib/coaching/express-analysis-document.mjs'
import { snapshotCandidate, SNAPSHOT_PREFIX, SNAPSHOT_REWRITE } from './lib/public-html-snapshot-policy.mjs'
import { coachVideoPilotPath, configuredCoachVideoOrigin } from './lib/coaching/coach-video-sources.mjs'
import { coachPracticeVideoPath, COACH_PRACTICE_VIDEO_CSP } from './lib/coaching/coach-practice-videos.mjs'
import { carmenDiariesProfilePath, CARMEN_DIARIES_MEDIA_CSP } from './lib/coaching/carmen-diaries-media.mjs'
import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'
import { canonicalRedirectTarget, privateMigrationBridge } from './lib/canonical-redirect'
import { refreshAdminAuth } from './lib/app/admin-auth-refresh'
import { personalVideoStorageCsp } from './lib/app/personal-video-storage-csp.mjs'
import { ownerCaesarDialogueCsp } from './lib/coaching/owner-caesar-video-csp.mjs'
import { instantHomeLocale } from './lib/instant-home-policy.mjs'
import { fastAnonymousHomeEntry } from './lib/home-entry-routing.mjs'

// Separate static-only CSP. Never weaken Next's nonce policy on private/API/RSC.
const INSTANT_PUBLIC_HOME_CSP = [
  "default-src 'self'", "script-src 'self'", "style-src 'self'",
  "img-src 'self' data:", "connect-src 'self'", "font-src 'self'",
  "media-src 'self'", "frame-src 'none'", "object-src 'none'",
  "base-uri 'none'", "form-action 'self'", "frame-ancestors 'none'",
].join('; ')
function privatePath(pathname: string) {
  const decoded = (() => { try { return decodeURIComponent(pathname) } catch { return pathname } })().replace(/\/+/g, '/')
  return /^\/(en|ru|es)\/client(?:\/|$)/.test(decoded)
    || /^\/(ru|en)\/report(?:\/|$)/.test(decoded)
    || /^\/(ru|en)\/prescriptions\//.test(decoded)
    || /^\/(ru|en|es)\/app(?:\/|$)/.test(decoded)
    || /^\/api\/app(?:\/|$)/.test(decoded)
    || decoded.startsWith('/api/client')
    || decoded.startsWith('/api/prescriptions/')
    || decoded.startsWith('/api/prescription-access')
    || decoded.startsWith('/api/admin/')
    || /^\/admin(?:\/|$)/.test(decoded)
    || decoded.startsWith('/document-preview/')
}
export async function middleware(request: NextRequest) {
  const redirectTarget = canonicalRedirectTarget(request.url, request.method)
  if (redirectTarget) return NextResponse.redirect(redirectTarget, 308)
  // Build-generated public HTML only. All query, RSC, authenticated and
  // private paths keep their existing per-request nonce and server rendering.
  if (request.nextUrl.pathname.startsWith(SNAPSHOT_PREFIX)) {
    if (process.env.HH_PUBLIC_HTML_STATIC_PILOT === 'true' && request.headers.get(SNAPSHOT_REWRITE) === '1') return NextResponse.next()
    return new NextResponse(null,{status:404,headers:{'Cache-Control':'private, no-store','X-Robots-Tag':'noindex'}})
  }
  const publicSnapshot = snapshotCandidate({
    pathname:request.nextUrl.pathname,method:request.method,headers:request.headers,
    search:request.nextUrl.search,enabled:process.env.HH_PUBLIC_HTML_STATIC_PILOT === 'true',
  })
  if (publicSnapshot) {
    const snapshotHeaders = new Headers(request.headers)
    snapshotHeaders.set(SNAPSHOT_REWRITE,'1')
    return NextResponse.rewrite(new URL(SNAPSHOT_PREFIX+publicSnapshot.locale+'/'+publicSnapshot.page,request.url),{
      request:{headers:snapshotHeaders},
    })
  }
  // Rewrites can traverse middleware again at their internal static document.
  // Exempt these two public files only; every private route keeps strict CSP.
  if (/^\/instant-home\/(?:en|ru)\.html$/.test(request.nextUrl.pathname)
      && ['GET','HEAD'].includes(request.method)) {
    const response = NextResponse.next()
    response.headers.set('Content-Security-Policy', INSTANT_PUBLIC_HOME_CSP)
    response.headers.set('Cache-Control','public, max-age=0, s-maxage=3600, stale-while-revalidate=120')
    response.headers.set('X-Content-Type-Options','nosniff')
    response.headers.set('X-Frame-Options','DENY')
    response.headers.set('Referrer-Policy','strict-origin-when-cross-origin')
    return response
  }
  // Only anonymous-safe direct HTML Home requests. RSC, client navigation,
  // explicit full React Home and ALL app/account routes bypass this gate.
  // OWNER-APPROVED_HOME_RESTORE_20261120: PR #5214 shipped the new React UI,
  // but the legacy CDN HTML was still rewriting the public EN/RU home by default.
  // Keep one canonical home view across EN/RU/ES. An explicit *new*, verified
  // legacy opt-in is required for performance experiments; never silently
  // replace the approved persona hero, wide Ali composer and mobile cards.
  const fastLocale = process.env.HH_ENABLE_LEGACY_INSTANT_HOME === 'true'
    ? instantHomeLocale({
        pathname:request.nextUrl.pathname,method:request.method,
        headers:request.headers,searchParams:request.nextUrl.searchParams,
      })
    : null
  if (fastLocale) {
    const requested = request.nextUrl.searchParams.get('lang')
    if (request.nextUrl.pathname === '/' && (requested === 'ru' || requested === 'es'))
      return NextResponse.redirect(new URL('/' + requested, request.url),307)
    const fastCsp = INSTANT_PUBLIC_HOME_CSP
    const fastRequestHeaders = new Headers(request.headers)
    fastRequestHeaders.set('Content-Security-Policy', fastCsp)
    const response = NextResponse.rewrite(new URL('/instant-home/' + fastLocale + '.html',request.url),{
      request: { headers: fastRequestHeaders },
    })
    response.headers.set('Content-Security-Policy', fastCsp)
    response.headers.set('Cache-Control', 'public, max-age=0, s-maxage=3600, stale-while-revalidate=120')
    response.headers.set('Vary','RSC, Next-Router-State-Tree, Next-Router-Prefetch, Next-Url, Accept')
    response.headers.set('X-Content-Type-Options','nosniff')
    response.headers.set('X-Frame-Options','DENY')
    response.headers.set('Referrer-Policy','strict-origin-when-cross-origin')
    return response
  }
  // Plain My Practice entry is the new, public practitioner dashboard. Do this
  // before streaming the old Account layout: an in-page redirect can return
  // HTTP 200 + delayed meta refresh and reveal the old personal login on iOS.
  // Explicit editing URLs stay in the existing server-authorized private app.
  const oldPractice = request.nextUrl.pathname.match(/^\/(en|ru|es)\/app\/practice\/?$/)
  if (oldPractice && ['GET', 'HEAD'].includes(request.method) &&
      !['panel', 'materialTab', 'create', 'starter', 'meditation', 'requestId']
        .some(key => request.nextUrl.searchParams.has(key))) {
    return NextResponse.redirect(new URL('/' + oldPractice[1] + '/practice', request.url), {
      status: 307,
      headers: { 'Cache-Control': 'private, no-store', 'X-Robots-Tag': 'noindex, nofollow' },
    })
  }
  // Legacy book URLs are 301, preserving the former ?lang= selection.
  // The Maya collection hub is a separate route, not an individual book.
  const oldBook = request.nextUrl.pathname.match(/^\/books\/([a-z0-9-]+)\/?$/)
  if (oldBook && oldBook[1] !== 'maya-tradition' && ['GET', 'HEAD'].includes(request.method)) {
    const requested = request.nextUrl.searchParams.get('lang')
    const locale = requested === 'ru' || requested === 'es' ? requested : 'en'
    const destination = new URL(`/${locale}/books/${oldBook[1]}`, request.url)
    return NextResponse.redirect(destination, 301)
  }
  const bridgeNonce = crypto.randomUUID().replaceAll('-', '')
  const bridge = privateMigrationBridge(request.url, bridgeNonce)
  if (bridge && ['GET', 'HEAD'].includes(request.method)) return new NextResponse(request.method === 'HEAD' ? null : bridge, { headers: {
    'Content-Type': 'text/html; charset=utf-8',
    'Cache-Control': 'private, no-store, max-age=0, must-revalidate',
    'X-Robots-Tag': 'noindex, nofollow, noarchive',
    'Referrer-Policy': 'no-referrer',
    'Content-Security-Policy': `default-src 'none'; script-src 'nonce-${bridgeNonce}'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'`,
    'X-Content-Type-Options': 'nosniff',
  } })
  // The anonymous entry is a redirect, not an application render. Preserve the
  // canonical target and all query values without running the Next page/layout.
  const homeEntry = fastAnonymousHomeEntry({pathname:request.nextUrl.pathname,method:request.method,headers:request.headers,searchParams:request.nextUrl.searchParams})
  if (homeEntry) return NextResponse.redirect(new URL(homeEntry,request.url), {
    status:307,headers:{'Cache-Control':'private, no-store','Referrer-Policy':'no-referrer'},
  })
  const authCookieChanges = await refreshAdminAuth(request)
  const requestHeaders = new Headers(request.headers)
  // Derive the public document language only from the URL. Private locale gates
  // and all security headers below remain unchanged.
  const pathname = request.nextUrl.pathname
  const urlLocale = pathname.match(/^\/(en|ru|es)(?:\/|$)/)?.[1]
  const requestedLanguage = request.nextUrl.searchParams.get('lang')
  // The unprefixed book routes have their own explicit locale contract:
  // the Maya hub defaults to EN, while individual readers default to RU.
  // Keep the document <html lang> and mobile navigation aligned with the
  // actual page content instead of a remembered public-locale cookie.
  const queryLocale = pathname === '/'
    ? requestedLanguage
    : pathname === '/books/maya-tradition'
      ? (requestedLanguage === 'ru' ? 'ru' : 'en')
      : /^\/books\/[^/]+$/.test(pathname)
        ? (requestedLanguage === 'en' ? 'en' : 'ru')
        : null
  const preference = request.cookies.get('holistic_house_public_locale')?.value === 'es' ? 'es'
    : request.cookies.get('holistic_house_ui_locale')?.value === 'ru' ? 'ru' : 'en'
  // The canonical unprefixed home always renders English; /ru renders Russian.
  // Legacy ?lang=ru links redirect at the page boundary, never emit mixed-language HTML.
  const pageLocale = pathname === '/' ? 'en' : (urlLocale ?? (['en', 'ru', 'es'].includes(queryLocale ?? '') ? queryLocale : preference) ?? 'en')
  requestHeaders.set('x-hh-document-pathname', pathname)
  requestHeaders.set('x-public-page-locale', pathname === '/commander-connect.html' ? 'ru' : pageLocale)
  if (pathname === '/commander-connect.html') requestHeaders.set('x-standalone-commander', '1')
  const nonce = crypto.randomUUID().replaceAll('-', '')
  const developmentEval = process.env.NODE_ENV === 'development' ? " 'unsafe-eval'" : ''
  const videoManager = pathname === '/admin/videos'
  const materialLibraryPage = pathname === '/admin/materials'
  // The signed-in Studio audition shares the existing constrained WebSocket
  // with the My Coach session page. Other private pages stay same-origin.
  const geminiCoachLiveSocket = (pathname === '/admin/my-coach/coaches/audition' || /^\/(en|ru|es)\/coaching\/sessions\/?$/.test(pathname)) &&
    process.env.HH_MY_COACH_GEMINI_LIVE_FREE_ENABLED === 'true'
  const geminiCoachLiveOrigin = geminiCoachLiveSocket ? ' wss://generativelanguage.googleapis.com' : ''
  const liveAudioPage = /^\/(en|ru|es)\/live(?:\/host)?\/?$/.test(pathname)
  const liveAudioOrigin = (() => {
    if (!liveAudioPage || process.env.HH_LIVE_AUDIO_ENABLED !== 'true') return ''
    try {
      const origin = new URL(process.env.LIVEKIT_URL || '')
      return origin.protocol === 'wss:' && origin.pathname === '/' &&
        !origin.username && !origin.password && !origin.search && !origin.hash
        ? ' ' + origin.origin + ' ' + origin.origin.replace(/^wss:/, 'https:') : ''
    } catch { return '' }
  })()
  const youtubePhoneUploader = pathname === '/admin/youtube-upload'
  const youtubePracticeUploader = /^\/(en|ru|es)\/app\/practice\/?$/.test(pathname)
  const youtubeOAuthUploadAllowed = youtubePhoneUploader || youtubePracticeUploader
  // Separate public Reiki lesson audio and owner-only upload route.
  const reikiIntroAudioManager = /^\/admin\/materials\/courses\/reiki-practitioner\/?$/.test(pathname)
  const coachingOwnerAudioManager = /^\/admin\/materials\/coaching\/(egyptian|greek)\/?$/.test(pathname)
  const coachingLearnerAudioPlayer = /^\/(en|ru)\/app\/coaching\/(egyptian|greek)\/?$/.test(pathname)
  const reikiLessonAudioPage = /^\/(en|ru|es)\/academy\/principles-of-energywork\/(?:learn|daybook)\/?$/.test(pathname)
  // Only the authenticated course editor and published standalone course player
  // can fetch signed media from the dedicated PRIVATE educational Storage bucket.
  const practitionerCourseEditor = /^\/(en|ru|es)\/app\/practice\/?$/.test(pathname)
  const practitionerCourseReader = /^\/(en|ru|es)\/courses\/masters\/[a-z0-9-]{3,120}\/?$/.test(pathname)
  const practitionerCourseMediaOrigin = (()=>{
    if(!practitionerCourseEditor&&!practitionerCourseReader)return ''
    try{
      const value=new URL(process.env.HH_APP_SUPABASE_URL||'')
      return value.protocol==='https:'&&value.hostname.endsWith('.supabase.co')?' '+value.origin:''
    }catch{return ''}
  })()
  const reikiIntroAudioOrigin = (() => {
    if (!reikiIntroAudioManager && !reikiLessonAudioPage && !coachingOwnerAudioManager && !coachingLearnerAudioPlayer) return ''
    try {
      const url = new URL(process.env.HH_APP_SUPABASE_URL || '')
      return url.protocol === 'https:' && /^[a-z0-9]{20}\.supabase\.co$/.test(url.hostname)
        ? ' ' + url.origin : ''
    } catch { return '' }
  })()
  // Signed PRIVATE photos belong only to the Reiki learner and owner CRM views.
  const reikiPhotoOrigin = (() => {
    if (!reikiLessonAudioPage && pathname !== '/admin/reiki-leads') return ''
    try {
      const url = new URL(process.env.HH_APP_SUPABASE_URL || '')
      return url.protocol === 'https:' && url.hostname.endsWith('.supabase.co') ? ' ' + url.origin : ''
    } catch { return '' }
  })()
  const academyVideoPage = /^\/(en|ru|es)\/academy(?:\/|$)/.test(pathname)
  // Public, click-to-play practitioner videos use the same published-media
  // contract as the real My Coach page. Do not extend this to AI sessions,
  // Account/CRM or private reports.
  const humanSpecialistVideoPage = /^\/(en|ru|es)\/my-coach\/real\/[a-z0-9][a-z0-9-]{1,79}\/?$/.test(pathname)
  // Scope blob image previews to the existing owner inbox and the one
  // public, browser-local mandala studio. Other public/private routes keep
  // the default restrictive policy; no network upload is introduced.
  const ownerMessengerImages = /^\/(en|ru|es)\/app\/(?:messages|practice)\/?$/.test(pathname)
  const publicMandalaLocalImages = /^\/(en|ru|es)\/holistic-support\/mandala\/?$/.test(pathname)
  // Only the existing public Video Studio music selector may stream the
  // signed private music preview or fetch the selected source for local export.
  // Derive the exact origin from server configuration; never allow arbitrary hosts.
  const studioMusicStorageOrigin = (() => {
    if (!publicMandalaLocalImages) return ''
    try {
      const url = new URL(process.env.HH_APP_SUPABASE_URL || '')
      return url.protocol === 'https:' && /^[a-z0-9]{20}\.supabase\.co$/.test(url.hostname)
        ? ' ' + url.origin : ''
    } catch { return '' }
  })()
  // Exact Dream page: fetch the pinned acoustic recording for local
  // WebAudio decoding. No wildcard, media-src, or private-route expansion.
  const dreamMusicStorageOrigin = (() => {
    const dreamPaths = ['/en/my-coach/programs/new-year-dream-session','/ru/my-coach/programs/new-year-dream-session','/es/my-coach/programs/new-year-dream-session']
    if (!dreamPaths.includes(pathname.endsWith('/') ? pathname.slice(0,-1) : pathname)) return ''
    try {
      const url = new URL(process.env.HH_APP_SUPABASE_URL || '')
      return url.origin === 'https://shervdixkaxurnaecioe.supabase.co' && url.pathname === '/' && !url.username && !url.password
        ? ' ' + url.origin : ''
    } catch { return '' }
  })()
  // Signed user-owned photos are displayed by the same private photo library
  // in My Videos and in Video Studio. The API still requires the owner's session.
  const privateSupportPhotoCabinet = /^\/(en|ru|es)\/app\/videos\/?$/.test(pathname)
  const privateSupportPhotoOrigin = (() => {
    if (!privateSupportPhotoCabinet && !publicMandalaLocalImages) return ''
    try {
      const url = new URL(process.env.HH_APP_SUPABASE_URL || '')
      return url.protocol === 'https:' && /^[a-z0-9]{20}\.supabase\.co$/.test(url.hostname)
        ? ' ' + url.origin : ''
    } catch { return '' }
  })()
  // First-party private Messages uploads use a signed URL on the configured
  // private Supabase project. Allow only that exact storage origin on these
  // protected inbox routes; never widen arbitrary client/guest pages.
  const personalVideoStorage = personalVideoStorageCsp(pathname,process.env)
  const directMessageStorageOrigin = (() => {
    if (!ownerMessengerImages) return ''
    try {
      const url = new URL(process.env.HH_APP_SUPABASE_URL || '')
      return url.protocol === 'https:' && /^[a-z0-9]{20}\.supabase\.co$/.test(url.hostname)
        ? ' ' + url.origin : ''
    } catch { return '' }
  })()
  const expressAnalysisDocument = isExpressAnalysisDocument(pathname, request.nextUrl.searchParams)
  const privateDocument = privatePath(pathname) || expressAnalysisDocument
  const publicDocument = !privateDocument && !pathname.startsWith('/api/')
  const tantraReikiPage = /^\/(en|ru|es)\/academy\/reiki\/tantra-reiki(?:\/|$)/.test(pathname)
  // Public video pages use only these two reviewed embed providers. Keep the
  // cabinet, reports, APIs and document previews on the restrictive policy.
  const publicVideoDocument = publicDocument || videoManager
  // The published Messenger welcome is click-to-load, on this exact private
  // route only. All unrelated Account, client and API pages still forbid iframes.
  // Approved native captioned MP4 playback is restricted to two first-party UI routes.
  const messengerIntroductionVideo = /^\/(en|ru|es)\/app\/messages\/?$/.test(pathname)
  const studioIntroductionVideo = /^\/(en|ru|es)\/holistic-support\/mandala\/?$/.test(pathname)
  // Only actual client-session pages and their owner preview may display the
  // explicit, click-to-load YouTube education iframe. Keep all other private
  // pages, Account routes, reports, and APIs at frame-src 'none'.
  const sessionEducationEmbed = /^\/(en|ru)\/client\/session\/[^/]+\/?$/.test(pathname)
    || /^\/(en|ru)\/client\/[^/]+\/sessions\/[^/]+\/?$/.test(pathname)
    || /^\/(en|ru)\/app\/sessions\/[^/]+\/?$/.test(pathname)
    || /^\/admin\/clients\/[^/]+\/sessions\/[^/]+\/?$/.test(pathname)
    || /^\/admin\/documents\/[^/]+\/session-preview\/?$/.test(pathname)
    || materialLibraryPage
  // Only the practitioner consultation editor may frame a locally generated PDF blob.
  // Client cabinets and every other private page keep frame-src 'none'.
  const practitionerDraftPreview = pathname === '/admin/consultations/new'
    || /^\/admin\/consultations\/[^/]+\/edit\/?$/.test(pathname)
  const deliveryPath = /^\/admin\/prescriptions\/[^/]+\/?$/.test(pathname)
    || /^\/admin\/clients\/[^/]+\/assessments\/[^/]+\/edit\/?$/.test(pathname)
    || /^\/admin\/clients\/[^/]+\/sessions(?:\/|$)/.test(pathname)
    || /^\/admin\/documents\/[^/]+\/?$/.test(pathname)
    || /^\/admin\/consultations\/[^/]+\/edit\/?$/.test(pathname)
    || materialLibraryPage
    || /^\/(en|ru)\/client\/session\/[^/]+\/?$/.test(pathname)
    || /^\/(en|ru)\/client\/[^/]+\/sessions\/[^/]+\/?$/.test(pathname)
  // A local MediaRecorder preview uses a blob: URL even if the optional
  // private Storage connection is temporarily unavailable. Scope this to
  // existing staff session editors, never public/client report readers.
  // Only authorized private report readers can play local narration blobs.
  const reportNarrationReader = /^\/(en|ru)\/client\/session\/[^/]+\/?$/.test(pathname)
    || /^\/(en|ru)\/client\/[^/]+\/sessions\/[^/]+\/?$/.test(pathname)
    || /^\/(en|ru)\/client\/[^/]+\/documents\/[^/]+\/?$/.test(pathname)
    || /^\/(en|ru)\/prescriptions\/[^/]+\/?$/.test(pathname)
    || /^\/(en|ru)\/app\/sessions\/[^/]+\/?$/.test(pathname)
    || /^\/(en|ru)\/app\/document-view\/[^/]+\/?$/.test(pathname)
  const ownerRecorderPage = deliveryPath && pathname.startsWith('/admin/')
  const deliveryOrigin = (() => {
    if((process.env.HH_CLIENT_DELIVERY_ENABLED !== 'true'&&!materialLibraryPage) || !deliveryPath) return ''
    try {
      const value = new URL(process.env.HH_APP_SUPABASE_URL || '')
      if (value.protocol !== 'https:' || !value.hostname.endsWith('.supabase.co')) return ''
      return ' ' + value.origin
    } catch {return ''}
  })()
  // The mobile Support gallery displays moderated public practitioner media.
  // Keep this exact allowlist off private Account, reports and all API paths.
  const supportMobilePublishedMedia = /^\/(en|ru|es)\/holistic-support\/mobile\/?$/.test(pathname)
  // Public-only master marketing images. Never grant the private client media
  // origin to unrelated Account, client report, admin, or API pages.
  const listingImageOrigin = (() => {
    if(!(/^\/(en|ru|es)\/(app\/practice(?:\/|$)|masters(?:\/|$)|m\/[a-z0-9-]{3,24}\/?$|services(?:\/|$))/.test(pathname) ||
      /^\/m\/[a-z0-9-]{3,24}\/?$/.test(pathname) || supportMobilePublishedMedia || humanSpecialistVideoPage))return ''
    try{
      const url=new URL(process.env.HH_APP_SUPABASE_URL||'')
      return url.protocol==='https:'&&url.hostname.endsWith('.supabase.co')?' '+url.origin:''
    }catch{return ''}
  })()
  // Only the first-party PUBLIC presentation bucket can stream video in the
  // human specialist player. listingImageOrigin is validated from the pinned
  // Supabase project; append the bucket path (never any user-provided URL).
  const humanSpecialistPresentationOrigin = humanSpecialistVideoPage && listingImageOrigin
    ? listingImageOrigin + '/storage/v1/object/public/hh-practitioner-presentations/'
    : ''
  // Only public Events directories and their verified leaf pages may fetch
  // the organizer's Eventbrite image CDN. Private Account/client/API routes
  // and calendar downloads keep their restrictive CSP.
  const eventsPosterImageOrigin = /^\/(en|ru|es)\/events(?:\/[^/]+)?\/?$/.test(pathname)
    ? ' https://img.evbuc.com https://cdn.evbuc.com' : ''
  // Owner-only private video PUT; never widen client/guest playback CSP.
  // Read-only weekly Daybook Pexels preview, isolated to signed-in goal plans.
  const daybookWeeklyImageOrigin = /^\/(en|ru)\/app\/my-coaching-plan\/?$/.test(pathname)
    ? ' https://images.pexels.com' : ''
  const externalVideoUploadOrigin = (() => {
    if ((process.env.HH_CLIENT_DELIVERY_ENABLED!=='true'&&!materialLibraryPage) ||
      process.env.HH_CLIENT_VIDEO_EXTERNAL_ENABLED!=='true' ||
      !deliveryPath || !pathname.startsWith('/admin/')) return ''
    if (process.env.HH_CLIENT_VIDEO_BACKEND==='s3_ca') return ' https://s3.ca-central-1.amazonaws.com'
    if (process.env.HH_CLIENT_VIDEO_BACKEND==='r2' &&
      /^[a-f0-9]{32}$/i.test(process.env.HH_CLIENT_R2_ACCOUNT_ID||''))
      return ' https://'+process.env.HH_CLIENT_R2_ACCOUNT_ID+'.r2.cloudflarestorage.com'
    return ''
  })()
  // A single authenticated synthetic avatar lab may contact only avatar transport.
  const ownerAvatarPilotPage = /^\/admin\/coach-live-avatar\/?$/.test(pathname) && process.env.HH_COACH_AVATAR_PILOT==='owner-free-only'
  const ownerAvatarPilotOrigin = ownerAvatarPilotPage ? (() => {
    let extra=''
    try{const u=new URL(process.env.HH_COACH_AVATAR_LIVEKIT_ORIGIN||'');if(u.protocol==='wss:'&&!u.username&&!u.password&&!u.port&&u.pathname==='/'&&!u.search&&!u.hash)extra=' '+u.origin+' https://'+u.host}catch{}
    try{const storage=new URL(process.env.HH_APP_SUPABASE_URL||'');if(storage.protocol==='https:'&&/^[a-z0-9]{20}\.supabase\.co$/.test(storage.hostname)&&!storage.port&&!storage.username&&!storage.password&&storage.pathname==='/'&&!storage.search&&!storage.hash)extra+=' '+storage.origin}catch{}
    return ' wss://api.simli.ai https://api.simli.ai wss://*.livekit.cloud https://*.livekit.cloud'+extra
  })() : ''
  const ownerSimliDialoguePage = /^\/(en|ru|es)\/(?:app\/messages|coaching\/sessions)\/?$/.test(pathname) &&
    process.env.NEXT_PUBLIC_HH_SIMLI_OWNER_DIALOGUE_PILOT==='true' &&
    process.env.HH_SIMLI_OWNER_DIALOGUE_PILOT==='owner-non-sensitive-only' &&
    process.env.HH_SIMLI_DIALOGUE_PRIVACY_APPROVED==='true' &&
    process.env.HH_COACH_AVATAR_PILOT==='owner-free-only' &&
    process.env.HH_SIMLI_FREE_ACCOUNT_VERIFIED==='true'
  // The native Caesar route has its own narrower owner-only scope. The
  // legacy dialogue scope above does not admit it and blocked the WebRTC SDK.
  const ownerCaesarDialoguePage = ownerCaesarDialogueCsp(pathname, process.env)
  const ownerLukasVideoCheckPage = /^\/(en|ru|es)\/app\/messages\/?$/.test(pathname) &&
    process.env.NEXT_PUBLIC_HH_LUKAS_VIDEO_CHECK==='true' &&
    process.env.HH_COACH_AVATAR_PILOT==='owner-free-only' &&
    process.env.HH_SIMLI_FREE_ACCOUNT_VERIFIED==='true'
  const ownerSimliDialogueOrigin = (ownerSimliDialoguePage||ownerCaesarDialoguePage||ownerLukasVideoCheckPage) ? ' wss://api.simli.ai https://api.simli.ai wss://*.livekit.cloud https://*.livekit.cloud' : ''
  const coachVideoOrigin = coachVideoPilotPath(pathname) ? configuredCoachVideoOrigin() : ''
  const carmenDiariesMedia = carmenDiariesProfilePath(pathname)
  // Session transport CSP differs from public course pages and between locales.
  // Classify by path even with providers disabled; client code cannot read their flags.
  const coachSessionLocale = /^\/(en|ru|es)\/coaching\/sessions\/?$/.exec(pathname)?.[1]
  const cspClass = ownerAvatarPilotPage ? 'owner-avatar-pilot' : liveAudioPage ? 'live-audio'
    : youtubePhoneUploader ? 'youtube-uploader'
    : youtubePracticeUploader ? 'practitioner-youtube'
    : videoManager ? 'video-manager'
    : privateDocument ? 'private'
      : tantraReikiPage ? 'tantra-media'
        : carmenDiariesMedia ? 'carmen-diaries-media'
        : coachSessionLocale ? `coach-session-${coachSessionLocale}`
        : coachPracticeVideoPath(pathname) ? (coachVideoOrigin ? 'coach-practice-r2' : 'coach-practice-media')
        : coachVideoOrigin ? 'public-coach-r2'
          : publicDocument ? 'public-video'
          : 'restricted'
  const csp = [
    "default-src 'self'", `script-src 'self' 'nonce-${nonce}' 'strict-dynamic' https://www.googletagmanager.com${youtubeOAuthUploadAllowed ? ' https://accounts.google.com' : ''}${developmentEval}`, "style-src 'self' 'unsafe-inline'",
    (academyVideoPage ? "img-src 'self' data: https://i.ytimg.com https://psitrends.com https://www.psitrends.com https://www.google-analytics.com" : publicVideoDocument ? "img-src 'self' data: https://i.ytimg.com https://psitrends.com https://www.psitrends.com https://www.google-analytics.com" : "img-src 'self' data: https://www.google-analytics.com") + (ownerMessengerImages || publicMandalaLocalImages || supportMobilePublishedMedia || privateSupportPhotoCabinet ? ' blob:' : '') + listingImageOrigin + eventsPosterImageOrigin + daybookWeeklyImageOrigin + practitionerCourseMediaOrigin + reikiPhotoOrigin + directMessageStorageOrigin + privateSupportPhotoOrigin,
    youtubeOAuthUploadAllowed ? "frame-src https://accounts.google.com" : publicVideoDocument ? "frame-src https://www.youtube-nocookie.com https://app.heygen.com" + (practitionerCourseReader || humanSpecialistVideoPage ? ' https://player.vimeo.com' : '') : messengerIntroductionVideo ? "frame-src https://app.heygen.com" : sessionEducationEmbed ? "frame-src https://www.youtube-nocookie.com" : practitionerDraftPreview ? "frame-src blob:" : "frame-src 'none'",
    (tantraReikiPage ? "media-src 'self' https://psitrends.com" : "media-src 'self'") + ((ownerRecorderPage||deliveryOrigin||reportNarrationReader||reikiIntroAudioManager||coachingOwnerAudioManager||practitionerCourseEditor||publicMandalaLocalImages||ownerMessengerImages||liveAudioPage||ownerAvatarPilotPage||ownerSimliDialoguePage||ownerCaesarDialoguePage||ownerLukasVideoCheckPage) ? ' blob:' : '') + deliveryOrigin + reikiIntroAudioOrigin + practitionerCourseMediaOrigin + (supportMobilePublishedMedia ? listingImageOrigin : '') + humanSpecialistPresentationOrigin + (coachVideoOrigin ? ' ' + coachVideoOrigin : '') + (carmenDiariesMedia ? ' ' + CARMEN_DIARIES_MEDIA_CSP : '') + (coachPracticeVideoPath(pathname) ? ' ' + COACH_PRACTICE_VIDEO_CSP : '') + directMessageStorageOrigin + personalVideoStorage.media + studioMusicStorageOrigin + ((messengerIntroductionVideo||studioIntroductionVideo) ? ' https://resource2.heygen.ai' : ''),
    "font-src 'self'", "connect-src 'self'" + liveAudioOrigin + geminiCoachLiveOrigin + ownerAvatarPilotOrigin + ownerSimliDialogueOrigin + (youtubeOAuthUploadAllowed ? " https://www.googleapis.com https://accounts.google.com https://oauth2.googleapis.com" : "") + deliveryOrigin + directMessageStorageOrigin + personalVideoStorage.connect + studioMusicStorageOrigin + externalVideoUploadOrigin + dreamMusicStorageOrigin + practitionerCourseMediaOrigin + ((reikiIntroAudioManager||coachingOwnerAudioManager) ? reikiIntroAudioOrigin : '') + (privateDocument ? "" : " https://www.google-analytics.com https://region1.google-analytics.com https://www.googletagmanager.com"), "object-src 'none'", "base-uri 'none'", "form-action 'self'" + (youtubeOAuthUploadAllowed ? " https://accounts.google.com" : ""), "frame-ancestors 'none'",
  ].join('; ')
  requestHeaders.set('x-nonce', nonce)
  requestHeaders.set('x-csp-class', cspClass)
  requestHeaders.delete('x-hh-express-analysis')
  if(expressAnalysisDocument)requestHeaders.set('x-hh-express-analysis','1')
  requestHeaders.set('Content-Security-Policy', csp)
  // The standalone Commander sign-in document must be rendered by Next so its
  // external bootstrap script receives this request's CSP nonce. A static file
  // under public/ cannot know the per-request nonce and strict-dynamic blocks it.
  const commanderConnectDocument = pathname === '/commander-connect.html'
    && ['GET', 'HEAD'].includes(request.method)
  const response = commanderConnectDocument
    ? NextResponse.rewrite(new URL('/commander-connect' + request.nextUrl.search, request.url), {
        request: { headers: requestHeaders },
      })
    : NextResponse.next({ request: { headers: requestHeaders } })
  for (const { name, value, options } of authCookieChanges) response.cookies.set(name, value, options)
  response.headers.set('Content-Security-Policy', csp)
  if (privateDocument || authCookieChanges.length) {
    response.headers.set('Cache-Control', 'private, no-store, max-age=0, must-revalidate')
    response.headers.set('X-Robots-Tag', 'noindex, nofollow, noarchive')
    response.headers.set('Content-Security-Policy', csp)
    response.headers.set('Referrer-Policy', 'no-referrer')
    response.headers.set('X-Content-Type-Options', 'nosniff')
    response.headers.set('X-Frame-Options', 'DENY')
  }
  return response
}
export const config = { matcher: ['/((?!_next/static|_next/image|favicon.ico).*)', '/', '/books/:path*', '/sitemap.xml', '/robots.txt', '/ru/:path*', '/en/:path*', '/api/:path*', '/admin/:path*', '/document-preview/:path*'] }


