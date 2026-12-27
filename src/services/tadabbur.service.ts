import "server-only";

import {
  getSurah,
  getSurahList,
  type Ayat,
  type SurahDetail,
  type SurahSummary,
} from "@/lib/content-api";
import type { TadabburMode } from "@/validators/tadabbur";

export type TadabburItem = {
  id: string;
  surah: number;
  surahNama: string;
  surahArab: string;
  surahArti: string;
  ayat: number;
  jumlahAyat: number;
  teksArab: string;
  teksLatin: string;
  teksIndonesia: string;
  audio: Record<string, string>;
};

const SHORT_ARAB_MAX = 220;
const SHORT_INDO_MAX = 240;

function pickWeightedSurahs(
  pool: SurahSummary[],
  desiredCount: number,
): SurahSummary[] {
  const remaining = [...pool];
  const chosen: SurahSummary[] = [];

  while (chosen.length < desiredCount && remaining.length > 0) {
    const totalWeight = remaining.reduce(
      (sum, item) => sum + Math.max(1, item.jumlahAyat),
      0,
    );
    let r = Math.random() * totalWeight;
    let index = remaining.length - 1;
    for (let i = 0; i < remaining.length; i++) {
      r -= Math.max(1, remaining[i].jumlahAyat);
      if (r <= 0) {
        index = i;
        break;
      }
    }
    chosen.push(remaining[index]);
    remaining.splice(index, 1);
  }

  return chosen;
}

function pickRandom<T>(list: readonly T[]): T | null {
  if (list.length === 0) return null;
  return list[Math.floor(Math.random() * list.length)];
}

function isShortAyat(ayat: Ayat): boolean {
  return (
    ayat.teksArab.length <= SHORT_ARAB_MAX &&
    ayat.teksIndonesia.length <= SHORT_INDO_MAX
  );
}

function toTadabburItem(detail: SurahDetail, ayat: Ayat): TadabburItem {
  return {
    id: `${detail.nomor}:${ayat.nomorAyat}`,
    surah: detail.nomor,
    surahNama: detail.namaLatin,
    surahArab: detail.nama,
    surahArti: detail.arti,
    ayat: ayat.nomorAyat,
    jumlahAyat: detail.jumlahAyat,
    teksArab: ayat.teksArab,
    teksLatin: ayat.teksLatin,
    teksIndonesia: ayat.teksIndonesia,
    audio: ayat.audio,
  };
}

export async function getRandomTadabburBatch({
  mode,
  count,
  exclude = [],
}: {
  mode: TadabburMode;
  count: number;
  exclude?: string[];
}): Promise<TadabburItem[]> {
  const allSurahs = await getSurahList();
  const excluded = new Set(exclude);

  const pool =
    mode === "juz30"
      ? allSurahs.filter((s) => s.nomor >= 78 && s.nomor <= 114)
      : allSurahs;

  // Fetch a few extra surahs in case some have no matching short/unseen verses.
  const fetchCount = Math.min(pool.length, count + 3);
  const selectedSurahs = pickWeightedSurahs(pool, fetchCount);

  const details = (
    await Promise.all(
      selectedSurahs.map((s) => getSurah(s.nomor).catch(() => null)),
    )
  ).filter((d): d is SurahDetail => d !== null);

  const items: TadabburItem[] = [];

  for (const detail of details) {
    if (items.length >= count) break;
    const unseen = detail.ayat.filter(
      (a) => !excluded.has(`${detail.nomor}:${a.nomorAyat}`),
    );
    const candidates = mode === "pendek" ? unseen.filter(isShortAyat) : unseen;
    const picked = pickRandom(candidates);
    if (!picked) continue;

    const item = toTadabburItem(detail, picked);
    excluded.add(item.id);
    items.push(item);
  }

  // Fallback: if strict filtering left the batch short, fill from remaining unseen verses in fetched surahs.
  if (items.length < count) {
    for (const detail of details) {
      if (items.length >= count) break;
      const unseen = detail.ayat.filter(
        (a) => !excluded.has(`${detail.nomor}:${a.nomorAyat}`),
      );
      const preferred = mode === "pendek" ? unseen.filter(isShortAyat) : unseen;
      const picked = pickRandom(preferred.length > 0 ? preferred : unseen);
      if (!picked) continue;

      const item = toTadabburItem(detail, picked);
      excluded.add(item.id);
      items.push(item);
    }
  }

  return items;
}
