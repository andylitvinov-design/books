import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { HomeQuickStart } from "@/components/home-quick-start";
import { resolveHomeEntry } from "@/lib/home-entry-routing.mjs";

export const metadata: Metadata = {
  title: "Holistic House",
  description: "Choose a coach, a practice, testing, or a course.",
  alternates: { canonical: "/" },
};

type Props = { searchParams: Promise<Record<string,string|string[]|undefined>> };
export default async function WelcomePage({ searchParams }: Props) {
  const {locale,redirectTo}=resolveHomeEntry(await searchParams);
  if(redirectTo)redirect(redirectTo);
  return <main><HomeQuickStart locale={locale} /></main>;
}
