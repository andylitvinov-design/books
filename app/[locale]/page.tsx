import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { homeMetadataFor } from "@/lib/home-seo";

type Props = { params: Promise<{ locale: string }> };

export function generateStaticParams() { return [{ locale: "ru" }]; }
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  return (await params).locale === "ru"
    ? homeMetadataFor("ru")
    : { title: "Not found", robots: { index: false } };
}

export default async function LocalizedHomePage({ params }: Props) {
  const { locale } = await params;
  if (locale !== "ru") notFound();
  redirect("/ru/my-coach");
}
