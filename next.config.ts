import type { NextConfig } from "next";

// Server-side client PDFs must be able to load the published remedy catalogue
// and the approved source JPEGs even in Vercel's traced function filesystem.
const reportPdfAssets = [
  "./assets/fonts/NotoSans-Regular.ttf",
  "./assets/documents/*",
  "./content/remedies/**/*.md",
  "./public/media/remedies/**/*",
];

// MediaRecorder uses getUserMedia() only inside authenticated practitioner
// editors. All public pages and client report readers remain blocked.
const practitionerRecordingSources = [
  "/admin/consultations/:id/edit",
  "/admin/documents/:id",
  "/admin/prescriptions/:id",
  "/admin/clients/:id/assessments/:assessmentId/edit",
  "/admin/clients/:id/sessions/:path*",
];

// Cache only existing first-screen PUBLIC imagery. No HTML, API, RSC or
// private client media is added to the CDN. Paths stay unchanged and design
// remains pixel-identical to the approved Max/Andrey homepage.
const homepagePublicImageSources = [
  "/images/holistic-house/my-coach-motion/:path*",
  "/images/holistic-house/ideas-pine-reference.webp",
  "/images/video-goal-art/:path*",
  "/images/holistic-house/andy-about.png",
] as const;

// Public versioned coach MP4s only. Keep a bounded browser TTL (not immutable):
// an approved replacement or rollback may still reuse a versioned path.
const coachPublicVideoSources = [
  "/images/holistic-house/my-coach-motion/:clip([a-z0-9-]+-v[0-9]+).mp4",
  "/images/holistic-house/my-coach-motion/reaction-v4/:clip([a-z0-9-]+-reaction-v[0-9]+).mp4",
] as const;

// Only approved pages with an explicit Record button may ask for microphone.
// The public Messenger needs the same narrowly scoped permission as Studio;
// microphone remains denied across the rest of the site.
// The existing authenticated one-to-one coaching page supports voice dictation
// and optional AI voice. Grant microphone only to these exact private pages;
// all other Cabinet, reports and API routes remain denied.
const privateCoachingVoiceSources = ["/en/app/coaching", "/ru/app/coaching", "/es/app/coaching"];
// Same-origin permission only on voice entry and coaching pages; consent and
// the explicit user gesture remain required. Camera and location stay denied.
const publicMyCoachVoiceSources = [
  "/", "/en", "/ru", "/es",
  "/my-coach", "/en/my-coach", "/ru/my-coach", "/es/my-coach",
  "/coaching/sessions", "/en/coaching/sessions", "/ru/coaching/sessions", "/es/coaching/sessions",
];

const liveAudioHostSources = [
  "/en/live/host", "/ru/live/host", "/es/live/host",
  "/en/holistic-support/mandala", "/ru/holistic-support/mandala",
  "/es/holistic-support/mandala",
  "/en/app/messages", "/ru/app/messages", "/es/app/messages",
];

const nextConfig: NextConfig = {
  reactStrictMode: true,
  // Reduce peak Webpack compilation memory after the Vercel SIGKILL/OOM.
  // Keep normal typechecking, build workers and release gates intact.
  experimental: {
    webpackMemoryOptimizations: true,
    // Explicitly keep the worker when using the custom Webpack callback.
    webpackBuildWorker: true,
  },
  // Next dev compiles routes on demand. Retaining an entire navigation
  // history can restart the server in the middle of a subsequent GET.
  // Keep active entries, evict idle entries earlier and recompile on demand.
  onDemandEntries: { maxInactiveAge: 20_000, pagesBufferLength: 3 },
  webpack(config, { dev }) {
    // Cap concurrent module work in dev as well as in production. No change
    // to the runner, V8 heap limit, memory watchdog or verification timeouts.
    config.parallelism = 8;
    if (!dev) {
      // The standard 2-core/8 GiB Vercel build was killed twice during
      // Webpack compilation, including with memory optimizations enabled.
      // Avoid restoring or accumulating a large Webpack cache on Vercel.
      if (process.env.VERCEL === "1") config.cache = false;
    }
    return config;
  },
  // ffmpeg-static uses __dirname to locate its downloaded native executable.
  // Keep the package external to Next webpack so its binary path remains valid.
  // The private Gemini Live socket uses Node resolution for its optional native masking addon.
  serverExternalPackages: ["ffmpeg-static", "ws"],
  // The idle Next badge covers fixed mobile navigation in isolated browser CI.
  // This supported option preserves compile/runtime error badges and overlays.
  devIndicators: process.env.CI === "true" &&
    process.env.HH_APP_TEST_RUNTIME === "isolated" &&
    process.env.NODE_ENV === "development" && !process.env.VERCEL
    ? false : undefined,
  poweredByHeader: false,
  // Keep optimization for existing book/media redirect paths.
  // Verified static course photographs and the hot-path portrait opt out locally.
  // Bound the number of public image variants to contain future Vercel
  // transformation usage. Keep Next optimization available for book readers.
  // Already-optimized portraits, courses and posters opt out at call sites.
  images: {
    deviceSizes: [640, 828, 1080, 1440, 1920, 2560],
    imageSizes: [32, 64, 96, 160, 256, 384],
    formats: ["image/webp"],
    // Prevent arbitrary quality parameters from multiplying billed variants.
    // The site uses the Next.js default (75) for transformed book covers.
    qualities: [75],
    // This corpus is mostly immutable-by-path book/media assets. Cache resized
    // originals for 31 days instead of regenerating billed MISS/STALE variants
    // every 24 hours. For changed source bytes, change the image URL/path too.
    // User-uploaded master/service photos already bypass Next's optimizer.
    minimumCacheTTL: 2678400,
    remotePatterns: [
    { protocol: "https", hostname: "i.ytimg.com" },
    // The site owns the original course photographs; proxy them same-origin
    // so iOS Safari does not have to hotlink PsiTrends directly.
    { protocol: "https", hostname: "psitrends.com", pathname: "/images/**" },
    { protocol: "https", hostname: "www.psitrends.com", pathname: "/images/**" },
    ],
  },
  async headers() {
    return [
      // Only precompressed, build-hashed catalogue JS. Never attach encoding
      // headers to normal Next chunks, documents or dynamic responses.
      {
        source: "/_next/static/hh-br/:digest([0-9a-f]{64}).js",
        headers: [
          { key: "Content-Encoding", value: "br" },
          { key: "Content-Type", value: "application/javascript; charset=utf-8" },
          { key: "Cache-Control", value: "public, max-age=31536000, immutable" },
        ],
      },
      // Responsive Andy portrait variants include their content hash in the name.
      // Immutable caching saves repeated bytes without Vercel image transforms.
      {
        source: "/images/holistic-house/portrait-static/:path*",
        headers: [{ key: "Cache-Control", value: "public, max-age=31536000, immutable" }],
      },
      // Build-generated public artwork is content-addressed and never requests
      // paid Vercel /_next/image transformations. Not applied to client files.
      {
        source: "/images/holistic-house/static-card-media/:path*",
        headers: [{ key: "Cache-Control", value: "public, max-age=31536000, immutable" }],
      },
      // Reuse exactly the already-approved public hero photography on repeat
      // visits. Never apply these headers to session, report, auth, API or HTML.
      ...homepagePublicImageSources.map((source) => ({
        source,
        headers: [{ key: "Cache-Control", value: "public, max-age=3600, s-maxage=86400, stale-while-revalidate=120" }],
      })),
      // Versioned WebP posters used by the initial coach screen. Public
      // unversioned stills and versioned MP4s retain their own policies.
      ...[
        "/images/holistic-house/my-coach-motion/mira-natural-calm-v2.webp",
        "/images/holistic-house/my-coach-motion/carmen-directory-456-v1.webp",
        "/images/holistic-house/my-coach-motion/dion/dion-directory-456-v2.webp",
      ].map((source) => ({
        source,
        headers: [{ key: "Cache-Control", value: "public, max-age=2592000, s-maxage=2592000" }],
      })),
      // This follows the broader public imagery rule: preserve its edge TTL,
      // but reuse large versioned MP4s on return visits for four days.
      ...coachPublicVideoSources.map((source) => ({
        source,
        headers: [{ key: "Cache-Control", value: "public, max-age=345600, s-maxage=86400" }],
      })),
      // Versioned public video artwork is safe to cache; never apply this policy
      // to HTML, sessions, consultations, prescriptions, API or RSC payloads.
      ...["/images/holistic-house/video-posters/:path*", "/images/holistic-house/testimonial-posters/:path*", "/images/reiki-originals/:path*"].map((source) => ({
        source,
        headers: [{ key: "Cache-Control", value: "public, max-age=3600, s-maxage=86400, stale-while-revalidate=3600" }],
      })),
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "X-Frame-Options", value: "SAMEORIGIN" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
        ],
      },
      // The global policy blocks camera/mic. Last matching rule overrides it
      // only for the practitioner editors that actually offer recording.
      ...practitionerRecordingSources.map((source) => ({
        source,
        headers: [
          { key: "Permissions-Policy", value: "camera=(self), microphone=(self), geolocation=()" },
        ],
      })),
      ...privateCoachingVoiceSources.map((source) => ({
        source,
        headers: [{ key: "Permissions-Policy", value: "camera=(), microphone=(self), geolocation=()" }],
      })),
      ...publicMyCoachVoiceSources.map((source) => ({
        source,
        headers: [{ key: "Permissions-Policy", value: "camera=(), microphone=(self), geolocation=()" }],
      })),
      // The owner audition document alone can request the microphone.
      ...["/admin/my-coach/coaches/audition"].map((source) => ({
        source,
        headers: [{ key: "Permissions-Policy", value: "camera=(), microphone=(self), geolocation=()" }],
      })),
      // Explicit Express Analysis document only, never the ordinary intake or API.
      ...["/en/coaching/intake", "/ru/coaching/intake", "/es/coaching/intake"].map((source) => ({
        source,
        has: [{ type: "query" as const, key: "express", value: "1" }],
        headers: [{ key: "Permissions-Policy", value: "camera=(), microphone=(self), geolocation=()" }],
      })),
      ...liveAudioHostSources.map((source) => ({
        source,
        headers: [{ key: "Permissions-Policy", value: "camera=(), microphone=(self), geolocation=()" }],
      })),
      // Record the owner's course narration directly on iPhone Safari. Only
      // these two PIN-protected editing pages need a microphone, not a camera.
      // All public pages, material indexes and JSON upload APIs stay denied.
      ...["/admin/materials/coaching/egyptian", "/admin/materials/coaching/greek"].map((source) => ({
        source,
        headers: [
          { key: "Permissions-Policy", value: "camera=(), microphone=(self), geolocation=()" },
        ],
      })),
    ];
  },
  async redirects() {
    return [
      // The locale aliases lead directly to the corresponding My Coach page.
      { source: "/en", has: [{ type: "query", key: "lang", value: "ru" }], destination: "/ru/my-coach", permanent: false },
      { source: "/en", has: [{ type: "query", key: "lang", value: "es" }], destination: "/es/my-coach", permanent: false },
      { source: "/en", destination: "/en/my-coach", permanent: false },
      { source: "/ru", destination: "/ru/my-coach", permanent: false },
      { source: "/es", destination: "/es/my-coach", permanent: false },
      // Old campaign/CTA links should always reach the public tool or cabinet.
      { source: "/:locale(en|ru|es)/cabinet", destination: "/:locale/client", permanent: true },
      { source: "/:locale(en|ru|es)/review", destination: "/:locale/services/free-situation-review", permanent: true },
      { source: "/book", destination: "/books", permanent: true },
      { source: "/book/:bookId", destination: "/books/:bookId", permanent: true },
      { source: "/homeopathy", destination: "/ru/homeopathy", permanent: true },
      { source: "/homeopathy/remedies/:path*", destination: "/ru/homeopathy/remedies/:path*", permanent: true },
    ];
  },
  // Vercel redirects these images to pinned public sources; do not bundle
  // the ~211 MB original corpus into each retained Function deployment.
  outputFileTracingExcludes: {
    // The signed CRM /video handler only hands off to Dot; never trace the native encoder.
    "/api/app/crm/messenger/webhook/*": ["./node_modules/ffmpeg-static/ffmpeg"],
    // Public-only artwork is served statically, never read by document PDFs.
    "/*": ["./public/images/reiki-originals/**/*", "./public/images/holistic-house/portrait-static/**/*", "./public/images/holistic-house/static-card-media/**/*"],
    "/media/**": [
      "./source-books/book-1-alchemy-soul/media/**/*",
      "./source-books/book-2-dao-books/photos/**/*",
      "./source-books/book-3-maya-tradition/raw/photos/**/*",
    ],
  },
  outputFileTracingIncludes: {
    // Studio uploads run inside the editor's Server Action.
    "/admin/my-coach/coaches/*": [
      "./node_modules/@img/sharp-linux-x64/**/*",
      "./node_modules/@img/sharp-libvips-linux-x64/**/*",
    ],
    // Only the internal public document reader traces build-generated HTML.
    "/internal-public-html/*/*": ["./assets/public-html-snapshots/*.json"],
    // Reuse the pinned encoder only when recording a missing public greeting.
    "/api/coaching/intro/*/*": ["./node_modules/ffmpeg-static/ffmpeg"],
    "/api/coaching/profile-meditation/*/*/*": ["./node_modules/ffmpeg-static/ffmpeg"],
    // The /sitemap.xml metadata route reads remedy files through fs at runtime.
    // They exist in Git, but automatic NFT tracing can omit them from Vercel Functions.
    // Keep this scoped to the sitemap; do not replicate the corpus across all routes.
    // Sharp 0.35 loads libvips from an optional native package. Next tracing
    // otherwise bundles the .node file without libvips-cpp.so into the Function.
    // Include only for this small private upload route, never all routes.
    // CRM video commands use a lightweight redirect; no FFmpeg here.
    // Owner-private Dot /audio → /video uses its existing signed webhook.
    // The same pinned FFmpeg binary must be available in this function too.
    "/api/app/notification-channels/telegram/webhook": ["./node_modules/ffmpeg-static/ffmpeg"],
    "/api/holistic-support/talismans": [
      "./node_modules/@img/sharp-linux-x64/**/*",
      "./node_modules/@img/sharp-libvips-linux-x64/**/*",
    ],
    // This route also re-encodes personal drawings/photos with Sharp. Vercel's
    // file tracer may omit native libvips from a dynamically imported module.
    // Scope native assets to this PRIVATE upload Function, not all app routes.
    "/api/free-express/media": [
      "./node_modules/@img/sharp-linux-x64/**/*",
      "./node_modules/@img/sharp-libvips-linux-x64/**/*",
    ],
    // The nine-stage Tantra Reiki guide loads immutable author archives server-side.
    // Scope these to the PDF API route instead of copying them into all Functions.
    "/api/academy/reiki-guide": [
      "./data/academy/tantra-reiki-full.generated.json",
      "./data/academy/tantra-reiki-ru-en.generated.json",
    ],
    "/sitemap.xml": [
      "./data/spanish-remedies.json",
      "./content/remedies/en/*.md",
      "./content/remedies/ru/*.md",
    ],
    "/[locale]/client/[selector]/documents/[id]": ["./assets/documents/*"],
    "/api/client/[selector]/documents/[id]/pdf": reportPdfAssets,
    "/[locale]/prescriptions/[selector]": ["./assets/documents/andrii-signature-left-90.png", "./content/remedies/**/*.md"],
    "/admin/documents/[id]": ["./assets/documents/andrii-signature-left-90.png"],
    "/document-preview/[kind]": ["./assets/documents/andrii-signature-left-90.png"],
    // Tracing keys are route globs, not literal Next.js dynamic-segment names.
    // Readers load these existing HTML files dynamically at request time.
    ...["/books/*", "/[locale]/books/*"].map((route) => [route, [
      "./source-books/book-1-alchemy-soul/*.html",
      "./source-books/book-2-dao-books/*.html",
      "./source-books/book-3-maya-tradition/manuscript/*.md",
      "./source-books/book-3-maya-tradition/outputs/*.html",
      // Restore only the 8 small, published tradition HTML manuals to reader
      // functions. Exclude raw archives and photographs to protect function size.
      "./source-books/book-4-egyptian-tradition/*.html",
      "./source-books/book-5-greek-mysteries/*.html",
      "./source-books/book-6-roman-tradition/*.html",
      "./source-books/book-7-zoroastrian-mithra/*.html",
    ]] as const).reduce<Record<string, string[]>>((all, [route, files]) => {
      all[route] = [...files]; return all;
    }, {}),
    "/[locale]/homeopathy/remedies/[slug]": ["./content/remedies/**/*.md"],
    "/api/prescriptions/[selector]/pdf": reportPdfAssets,
    "/document-preview/[kind]/pdf": reportPdfAssets,
    "/admin/api/documents/[id]/pdf": reportPdfAssets,
    "/admin/api/consultations/preview": reportPdfAssets,
    // The wildcard forms cover Next.js dynamic route globs during tracing.
    "/api/prescriptions/*/pdf": reportPdfAssets,
    "/document-preview/*/pdf": reportPdfAssets,
    "/admin/api/documents/*/pdf": reportPdfAssets,
    "/api/client/*/documents/*/pdf": reportPdfAssets,
  },
};

export default nextConfig;
