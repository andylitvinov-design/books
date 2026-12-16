import { ServicesSupportPrograms } from "@/components/services-assist-quiz";
import type { PublicLocale } from "@/lib/public-locales";

export type ServicesSearchParams = {
  catalog?: string;
  assist?: string;
  consultation?: string;
  resource?: string;
  tradition?: string;
  view?: string;
};

export async function ServicesSupportProgramsDocument({
  locale,
  query,
}: {
  locale: PublicLocale;
  query?: ServicesSearchParams;
}) {
  const { resource, tradition, view } = query ?? {};
  const initialResource = resource === "artifacts" || resource === "talismans" || resource === "therapy"
    ? resource
    : undefined;
  const artifactView = view === "video" ? "video" : "grid";
  const artifactTradition = tradition === "egyptian" || tradition === "taoist" ? tradition : "all";
  const Artifacts = initialResource === "artifacts" || initialResource === "talismans"
    ? (await import("@/components/resources-artifacts-content")).ResourcesArtifactsContent
    : null;

  return (
    <ServicesSupportPrograms
      key={initialResource ?? "default"}
      locale={locale}
      initialResource={initialResource}
      artifactVideoMode={artifactView === "video"}
      artifactContent={Artifacts && <Artifacts locale={locale} tradition={artifactTradition} view={artifactView} />}
    />
  );
}
