import type { Metadata } from "next";
import { TadabburFeed } from "@/components/tadabbur-feed";
import { getRandomTadabburBatch } from "@/services/tadabbur.service";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Tadabbur — Ayat Acak",
  description:
    "Geser layar untuk membaca dan mendengarkan ayat Al-Qur'an acak beserta terjemahan dan audio murottal.",
};

export default async function TadabburPage() {
  const initialItems = await getRandomTadabburBatch({
    mode: "semua",
    count: 8,
  }).catch(() => []);

  return <TadabburFeed initialItems={initialItems} />;
}
