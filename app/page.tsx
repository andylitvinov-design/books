import { redirect } from "next/navigation";
import { resolveHomeEntry } from "@/lib/home-entry-routing.mjs";

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };
export default async function HomePage({ searchParams }: Props) {
  // One ordinary server redirect, with no intermediate screen to render.
  redirect(resolveHomeEntry(await searchParams).redirectTo);
}
