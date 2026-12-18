import { resolveHomeEntry } from "../../../lib/home-entry-routing.mjs";
import { rootWelcomeDocument } from "../../../lib/root-welcome-document.mjs";

export function GET(request: Request) {
  const params: Record<string, string[]> = Object.create(null);
  for (const [name, value] of new URL(request.url).searchParams) (params[name] ??= []).push(value);
  const {locale, redirectTo} = resolveHomeEntry(params);
  if (redirectTo) return new Response(null, {status:307, headers:{Location:redirectTo,"Cache-Control":"private, no-store"}});
  return new Response(rootWelcomeDocument(locale), {headers:{"Content-Type":"text/html; charset=utf-8",Vary:"RSC, Next-Router-State-Tree, Next-Router-Prefetch, Next-Router-Segment-Prefetch, Next-Url, Accept"}});
}
