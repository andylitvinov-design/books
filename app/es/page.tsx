import { redirect } from "next/navigation";
import { spanishMetadata } from "@/lib/spanish-metadata";

export const metadata = spanishMetadata(
  "/es",
  "My Coach · Coaches IA y profesionales reales | Holistic House",
  "Elige un coach de IA o un profesional real y solicita una sesión personal."
);

export default function SpanishHomePage() {
  redirect("/es/my-coach");
}
