import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { homeMetadataFor } from "@/lib/home-seo";

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

export async function generateMetadata(): Promise<Metadata> {
  return homeMetadataFor("en");
}

export default async function HomePage({ searchParams }: Props) {
  const params = await searchParams;
  const requested = Array.isArray(params.lang) ? params.lang[0] : params.lang;
  const locale = requested === "ru" || requested === "es" ? requested : "en";
  const query = new URLSearchParams();
  for (const [key, raw] of Object.entries(params)) {
    if (key === "lang" || raw === undefined) continue;
    for (const value of Array.isArray(raw) ? raw : [raw]) query.append(key, value);
  }
  const suffix = query.toString();
  redirect(`/${locale}/my-coach${suffix ? "?" + suffix : ""}`);
}
