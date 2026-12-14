import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PublicSiteHeader } from "@/components/public-site-header";
import { isPublicLocale } from "@/data/academy/catalog";
import { metadataBaseFor } from "@/data/site-metadata";
import { getAppConfig } from "@/lib/app/config";
import { createPractitionerRepository } from "@/lib/practitioners/repository";
import { createServiceReviewRepository } from "@/lib/practitioners/reviews";
import { createArticleRepository } from "@/lib/practitioners/article-repository";
import { createArticleSocialRepository } from "@/lib/practitioners/article-social-repository";
import { createPractitionerCourseRepository } from "@/lib/practitioners/course-repository";
import type { PublicMentorCourse, PublicPractitioner } from "@/lib/practitioners/public-types";
import { MarketplaceMasterFinder } from "@/components/master-network-explorer";
import { ArticleDirectory } from "@/components/practitioner-article-directory";
import { MentorCommunitySwitch } from "@/components/mentor-community-switch";
import { CommunityServiceHighlights } from "@/components/community-service-highlights";
import { MasterModeSwitch } from "@/components/master-mode-switch";
import masterStyles from "./masters-page.module.css";

type PageProps = { params: Promise<{ locale: string }>; searchParams?: Promise<{ view?: string | string[] }> };
type PublishedCourseRow = {
  slug: string;
  practitionerSlug: string;
  course: { title: string; description?: string; locale: string };
};
type PublicArticle = {
  id: string;
  slug: string;
  practitionerSlug: string;
  practitionerName: string;
  publishedAt: string | null;
  published: {
    title: string;
    excerpt: string;
    coverPath?: string;
    tags?: string[];
    kind?: "note" | "article";
    locale?: "en" | "ru" | "es";
  };
};

export const dynamic = "force-dynamic";
export const revalidate = 0;

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { locale } = await params;
  if (!isPublicLocale(locale)) return { title: "Not found" };
  return {
    metadataBase: metadataBaseFor(),
    title: (locale === "ru" ? "Наставники и статьи" : locale === "es"
      ? "Mentores y artículos" : "Mentors & Articles") + " | Holistic House",
    description: locale === "ru"
      ? "Читайте статьи мастеров, знакомьтесь с их методами и выбирайте наставника."
      : locale === "es"
        ? "Lee artículos de profesionales, descubre sus enfoques y encuentra un mentor."
        : "Read practitioner articles, explore their approaches and find a mentor.",
    alternates: {
      canonical: `/${locale}/masters`,
      languages: { en: "/en/masters", ru: "/ru/masters", es: "/es/masters" },
    },
  };
}

export default async function MastersPage({ params, searchParams }: PageProps) {
  const { locale } = await params;
  const requestedView = (await searchParams)?.view;
  if (!isPublicLocale(locale)) notFound();
  let practitioners: PublicPractitioner[] = [];
  let articles: PublicArticle[] = [];
  let config: ReturnType<typeof getAppConfig> | null = null;
  let mastersUnavailable = false;
  let articlesUnavailable = false;
  let coursesUnavailable = false;
  let publishedCourseRows: PublishedCourseRow[] = [];
  try {
    config = getAppConfig();
  } catch {
    // A public route must still render a truthful unavailable state when the
    // private app backend is disabled or unconfigured. Never query the DB
    // with partial configuration or turn this into a fake empty directory.
    mastersUnavailable = true;
    articlesUnavailable = true;
    coursesUnavailable = true;
  }
  if (config) {
    const [mastersResult, articlesResult, coursesResult] = await Promise.allSettled([
      createPractitionerRepository(config).listPublicPractitioners(locale),
      createArticleRepository(config).publicFeed(),
      createPractitionerCourseRepository(config).catalog(),
    ]);
    if (mastersResult.status === "fulfilled") practitioners = mastersResult.value as PublicPractitioner[];
    else mastersUnavailable = true;
    if (articlesResult.status === "fulfilled") articles = (articlesResult.value as PublicArticle[]).slice(0, 24);
    else articlesUnavailable = true;
    coursesUnavailable = coursesResult.status === "rejected";
    // Keep only published courses from the same successful public master read.
    // The value is used below, after the single source has been resolved.
    publishedCourseRows = coursesResult.status === "fulfilled"
      ? coursesResult.value as PublishedCourseRow[]
      : [];
  }
  // Derived only from published reviews of public services; no private client data.
  // A database error must not be shown as an apparent zero rating.
  if (config && practitioners.length) {
    try {
      const summaries: {practitionerId: string;count: number;average: number}[] =
        await createServiceReviewRepository(config)
          .listPublicSummariesForPractitioners(practitioners.map(master=>master.id));
      const byId = new Map<string,{count:number;average:number}>();
      for (const {practitionerId,count,average} of summaries) {
        byId.set(practitionerId,{count,average});
      }
      practitioners = practitioners.map(master=>({
        ...master,
        reviewSummary: byId.get(master.id) ?? {count:0,average:0},
      }));
    } catch { /* Preserve the existing directory if review statistics are unavailable. */ }
  }
  // The separate course repository returns only published courses from active, approved masters.
  // Send title/locale/slug only; course slides, draft data and private media stay server-side.
  const masterSlugs = new Set(practitioners.map((master) => master.slug));
  const courses: PublicMentorCourse[] = publishedCourseRows
    .filter((row) => masterSlugs.has(row.practitionerSlug) &&
      ["en", "ru", "es"].includes(row.course?.locale) && Boolean(row.course?.title))
    .map((row) => ({
      slug: row.slug,
      practitionerSlug: row.practitionerSlug,
      title: row.course.title,
      description: row.course.description || "",
      locale: row.course.locale as PublicMentorCourse["locale"],
    }));
  // The existing repository returns approved public service snapshots for these practitioners.
  const services = practitioners.flatMap((practitioner) => practitioner.services || []);

  let social: Record<string, { likes: number; comments: number }> = {};
  let socialAvailable = false;
  if (config && articles.length) {
    try {
      social = await createArticleSocialRepository(config).publicStats(articles.map(article => article.id));
      socialAvailable = true;
    } catch {
      // Keep the public feed available when the reactions store is unavailable.
    }
  }

  return (
    <main className={`services-shell services-shell--studio ${masterStyles.directory}`} lang={locale} data-master-directory>
      <PublicSiteHeader locale={locale} showAssessmentStrip={false} />
      <MasterModeSwitch locale={locale} active="find" />
      <MentorCommunitySwitch locale={locale} initialView={requestedView === "articles" ? "articles" : "mentors"} hasArticles={articles.length > 0} hasServices={services.length > 0}
        mastersUnavailable={mastersUnavailable}
        articlesUnavailable={articlesUnavailable}
        mentors={<MarketplaceMasterFinder practitioners={practitioners} courses={courses} coursesUnavailable={coursesUnavailable} locale={locale} />}
        articles={<>
          <CommunityServiceHighlights locale={locale} services={services} articlesAvailable={articles.length > 0 || articlesUnavailable} />
          {articles.length > 0 && <ArticleDirectory locale={locale} preview social={social} socialAvailable={socialAvailable} articles={articles.map((a) => ({
          id: a.id,
          slug: a.slug,
          practitionerName: a.practitionerName,
          practitionerSlug: a.practitionerSlug,
          publishedAt: String(a.publishedAt || ""),
          title: a.published.title,
          excerpt: a.published.excerpt,
          coverPath: a.published.coverPath || "",
          tags: Array.isArray(a.published.tags) ? a.published.tags : [],
          kind: a.published.kind === "note" ? "note" : "article",
          language: a.published.locale || locale,
        }))} />}
          
        </>}
      />
    </main>
  );
}
