"use client";

import Link from "next/link";
import {
  ArrowLeft,
  Bookmark,
  BookmarkCheck,
  BookOpen,
  ChevronDown,
  ChevronUp,
  Headphones,
  Loader2,
  Pause,
  Play,
  RefreshCw,
  Settings2,
  Share2,
  Sparkles,
  Volume2,
  VolumeX,
  X,
} from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { TadabburShareDialog } from "@/components/tadabbur-share-dialog";
import { Button } from "@/components/ui/button";
import { useLocalStorage } from "@/lib/use-local-storage";
import { usePenanda } from "@/lib/use-penanda";
import { cn } from "@/lib/utils";
import type { TadabburItem } from "@/services/tadabbur.service";
import type { TadabburMode } from "@/validators/tadabbur";

const QARI_LIST = [
  { kode: "01", nama: "Abdullah Al-Juhany" },
  { kode: "02", nama: "Abdul Muhsin Al-Qasim" },
  { kode: "03", nama: "Abdurrahman as-Sudais" },
  { kode: "04", nama: "Ibrahim Al-Dossari" },
  { kode: "05", nama: "Misyari Rasyid Al-Afasi" },
  { kode: "06", nama: "Yasser Al-Dosari" },
] as const;

const MODE_OPTIONS: readonly {
  id: TadabburMode;
  label: string;
}[] = [
  { id: "semua", label: "Semua" },
  { id: "pendek", label: "Ayat Pendek" },
  { id: "juz30", label: "Juz 30" },
];

// Serene emerald-family gradients so each swipe feels fresh while staying calm.
const SLIDE_SURFACES = [
  "bg-[radial-gradient(circle_at_85%_12%,rgba(227,189,98,0.26),transparent_44%),radial-gradient(circle_at_8%_95%,rgba(79,209,165,0.22),transparent_48%),linear-gradient(155deg,#0d7556_0%,#06382a_74%)]",
  "bg-[radial-gradient(circle_at_15%_15%,rgba(79,209,165,0.24),transparent_45%),radial-gradient(circle_at_90%_85%,rgba(227,189,98,0.22),transparent_46%),linear-gradient(155deg,#0f5f68_0%,#072830_74%)]",
  "bg-[radial-gradient(circle_at_82%_18%,rgba(241,223,174,0.22),transparent_44%),radial-gradient(circle_at_12%_88%,rgba(67,181,129,0.20),transparent_46%),linear-gradient(155deg,#1b5e43_0%,#0b281c_74%)]",
  "bg-[radial-gradient(circle_at_20%_14%,rgba(227,189,98,0.24),transparent_44%),radial-gradient(circle_at_85%_90%,rgba(56,189,248,0.16),transparent_48%),linear-gradient(155deg,#0c4f5c_0%,#06202a_74%)]",
  "bg-[radial-gradient(circle_at_86%_15%,rgba(227,189,98,0.28),transparent_44%),radial-gradient(circle_at_10%_92%,rgba(134,239,172,0.16),transparent_46%),linear-gradient(155deg,#25543e_0%,#10251b_74%)]",
  "bg-[radial-gradient(circle_at_18%_12%,rgba(241,223,174,0.20),transparent_45%),radial-gradient(circle_at_84%_86%,rgba(79,209,165,0.22),transparent_46%),linear-gradient(155deg,#11475a_0%,#071f2c_74%)]",
] as const;

const isQari = (value: unknown): value is string =>
  typeof value === "string" && QARI_LIST.some((q) => q.kode === value);

const isBool = (value: unknown): value is boolean => typeof value === "boolean";

function arabicSizeClass(length: number) {
  if (length <= 80) return "text-3xl/[2.15] sm:text-5xl/[2.05]";
  if (length <= 180) return "text-2xl/[2.15] sm:text-4xl/[2.05]";
  return "text-xl/[2.15] sm:text-3xl/[2.05]";
}

function Equalizer({ paused }: { paused: boolean }) {
  return (
    <span aria-hidden="true" className="flex h-3.5 items-end gap-[3px]">
      {[0, 150, 300].map((delay) => (
        <span
          key={delay}
          className={cn(
            "animate-eq h-full w-[3px] rounded-full bg-current",
            paused && "[animation-play-state:paused]",
          )}
          style={{ animationDelay: `${delay}ms` }}
        />
      ))}
    </span>
  );
}

export function TadabburFeed({
  initialItems,
}: {
  initialItems: TadabburItem[];
}) {
  const [mode, setMode] = useState<TadabburMode>("semua");
  const [items, setItems] = useState<TadabburItem[]>(initialItems);
  const [activeIndex, setActiveIndex] = useState(0);
  const [hasSwiped, setHasSwiped] = useState(false);
  const [switchingMode, setSwitchingMode] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [feedError, setFeedError] = useState<string | null>(null);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [shareItem, setShareItem] = useState<TadabburItem | null>(null);

  // Audio state
  const [qari, setQari] = useLocalStorage("vonmuslim:qari", "05", isQari);
  const [autoPlay, setAutoPlay] = useLocalStorage(
    "vonmuslim:tadabbur:autoplay",
    false,
    isBool,
  );
  const [showLatin, setShowLatin] = useLocalStorage(
    "vonmuslim:tadabbur:latin",
    true,
    isBool,
  );
  const [playingId, setPlayingId] = useState<string | null>(null);
  const [paused, setPaused] = useState(true);
  const [audioProgress, setAudioProgress] = useState(0);
  const [audioError, setAudioError] = useState(false);

  const { has, toggle } = usePenanda();

  const containerRef = useRef<HTMLDivElement>(null);
  const slideRefs = useRef<(HTMLElement | null)[]>([]);
  const audioRef = useRef<HTMLAudioElement>(null);
  const fetchAbortRef = useRef<AbortController | null>(null);
  const inFlightMoreRef = useRef(false);

  // Refs for fresh state inside IntersectionObserver / keyboard callbacks.
  const itemsRef = useRef(items);
  const activeIndexRef = useRef(activeIndex);
  const autoPlayRef = useRef(autoPlay);
  const qariRef = useRef(qari);

  useEffect(() => {
    itemsRef.current = items;
  }, [items]);
  useEffect(() => {
    activeIndexRef.current = activeIndex;
  }, [activeIndex]);
  useEffect(() => {
    autoPlayRef.current = autoPlay;
  }, [autoPlay]);
  useEffect(() => {
    qariRef.current = qari;
  }, [qari]);

  const playItemAudio = useCallback((item: TadabburItem) => {
    const el = audioRef.current;
    const src = item.audio[qariRef.current] ?? Object.values(item.audio)[0];
    if (!el || !src) {
      setAudioError(true);
      return;
    }
    setAudioError(false);
    setAudioProgress(0);
    setPlayingId(item.id);
    if (el.src !== src) {
      el.src = src;
    }
    el.currentTime = 0;
    el.play().catch(() => {
      setPaused(true);
      setAudioError(true);
    });
  }, []);

  const stopAudio = useCallback(() => {
    const el = audioRef.current;
    if (el) {
      el.pause();
    }
    setPlayingId(null);
    setPaused(true);
    setAudioProgress(0);
    setAudioError(false);
  }, []);

  const toggleItemAudio = useCallback(
    (item: TadabburItem) => {
      const el = audioRef.current;
      if (playingId === item.id && el) {
        if (el.paused) {
          setAudioError(false);
          el.play().catch(() => setAudioError(true));
        } else {
          el.pause();
        }
        return;
      }
      playItemAudio(item);
    },
    [playItemAudio, playingId],
  );

  const fetchBatch = useCallback(
    async (
      targetMode: TadabburMode,
      excludeIds: string[],
      signal?: AbortSignal,
    ) => {
      const params = new URLSearchParams({
        mode: targetMode,
        count: "8",
      });
      if (excludeIds.length > 0) {
        params.set("exclude", excludeIds.slice(-40).join(","));
      }
      const res = await fetch(`/api/tadabbur?${params.toString()}`, {
        signal,
        cache: "no-store",
      });
      if (!res.ok) {
        throw new Error(`HTTP ${res.status}`);
      }
      const data = (await res.json()) as { items: TadabburItem[] };
      return data.items;
    },
    [],
  );

  const loadMore = useCallback(async () => {
    if (inFlightMoreRef.current) return;
    inFlightMoreRef.current = true;
    setLoadingMore(true);
    setFeedError(null);
    try {
      const excludeIds = itemsRef.current.map((i) => i.id);
      const nextBatch = await fetchBatch(mode, excludeIds);
      setItems((prev) => {
        const seen = new Set(prev.map((p) => p.id));
        const unique = nextBatch.filter((item) => !seen.has(item.id));
        return [...prev, ...unique];
      });
    } catch (error) {
      if ((error as Error).name !== "AbortError") {
        setFeedError("Gagal memuat ayat berikutnya.");
      }
    } finally {
      inFlightMoreRef.current = false;
      setLoadingMore(false);
    }
  }, [fetchBatch, mode]);

  const handleModeChange = useCallback(
    async (nextMode: TadabburMode) => {
      if (nextMode === mode && itemsRef.current.length > 0) return;
      fetchAbortRef.current?.abort();
      const controller = new AbortController();
      fetchAbortRef.current = controller;

      stopAudio();
      setMode(nextMode);
      setSwitchingMode(true);
      setFeedError(null);

      try {
        const fresh = await fetchBatch(nextMode, [], controller.signal);
        if (controller.signal.aborted) return;
        setItems(fresh);
        setActiveIndex(0);
        slideRefs.current = [];
        containerRef.current?.scrollTo({ top: 0, behavior: "instant" });
      } catch (error) {
        if ((error as Error).name !== "AbortError") {
          setFeedError("Ayat belum bisa dimuat. Periksa koneksi lalu coba.");
        }
      } finally {
        if (!controller.signal.aborted) {
          setSwitchingMode(false);
        }
      }
    },
    [fetchBatch, mode, stopAudio],
  );

  const scrollToIndex = useCallback((index: number) => {
    const clamped = Math.max(0, Math.min(index, itemsRef.current.length - 1));
    const target = slideRefs.current[clamped];
    if (target) {
      target.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }, []);

  // Track active slide via IntersectionObserver and manage slide-change audio.
  useEffect(() => {
    const root = containerRef.current;
    if (!root || items.length === 0) return;

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting || entry.intersectionRatio < 0.6) continue;
          const idx = Number((entry.target as HTMLElement).dataset.index);
          if (!Number.isInteger(idx) || idx === activeIndexRef.current) {
            continue;
          }
          activeIndexRef.current = idx;
          setActiveIndex(idx);
          if (idx > 0) setHasSwiped(true);

          const nextItem = itemsRef.current[idx];
          if (autoPlayRef.current && nextItem) {
            playItemAudio(nextItem);
          } else {
            stopAudio();
          }

          if (idx >= itemsRef.current.length - 3) {
            void loadMore();
          }
        }
      },
      { root, threshold: 0.65 },
    );

    for (const el of slideRefs.current) {
      if (el) observer.observe(el);
    }

    return () => observer.disconnect();
  }, [items, loadMore, playItemAudio, stopAudio]);

  // Keyboard navigation for desktop users.
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (shareItem !== null) return;
      const target = event.target as HTMLElement | null;
      const tag = target?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;

      if (event.key === "ArrowDown" || event.key === "j") {
        event.preventDefault();
        scrollToIndex(activeIndexRef.current + 1);
      } else if (event.key === "ArrowUp" || event.key === "k") {
        event.preventDefault();
        scrollToIndex(activeIndexRef.current - 1);
      } else if (event.key === " " && tag !== "BUTTON" && tag !== "A") {
        event.preventDefault();
        const current = itemsRef.current[activeIndexRef.current];
        if (current) toggleItemAudio(current);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [scrollToIndex, shareItem, toggleItemAudio]);

  // Cleanup on unmount.
  useEffect(() => {
    const el = audioRef.current;
    return () => {
      fetchAbortRef.current?.abort();
      el?.pause();
    };
  }, []);

  function handleToggleAutoPlay() {
    const next = !autoPlay;
    setAutoPlay(next);
    autoPlayRef.current = next;
    const current = itemsRef.current[activeIndexRef.current];
    if (next && current && playingId !== current.id) {
      playItemAudio(current);
    }
  }

  function handleQariChange(nextQari: string) {
    setQari(nextQari);
    qariRef.current = nextQari;
    const current = itemsRef.current[activeIndexRef.current];
    if (current && playingId === current.id && !paused) {
      playItemAudio(current);
    }
  }

  const namaQari = QARI_LIST.find((q) => q.kode === qari)?.nama ?? "";

  return (
    <div className="relative h-dvh w-full overflow-hidden bg-deep text-white select-none">
      <audio
        ref={audioRef}
        preload="none"
        onPlay={() => setPaused(false)}
        onPause={() => setPaused(true)}
        onTimeUpdate={(e) => {
          const { currentTime, duration } = e.currentTarget;
          if (Number.isFinite(duration) && duration > 0) {
            setAudioProgress(Math.min(1, currentTime / duration));
          }
        }}
        onEnded={() => {
          setAudioProgress(0);
          if (
            autoPlayRef.current &&
            activeIndexRef.current < itemsRef.current.length - 1
          ) {
            scrollToIndex(activeIndexRef.current + 1);
          } else {
            setPlayingId(null);
            setPaused(true);
          }
        }}
        onError={() => {
          if (audioRef.current?.src) {
            setPaused(true);
            setAudioError(true);
          }
        }}
        className="hidden"
      />

      {/* Floating top navigation & filter bar */}
      <header className="pointer-events-none fixed inset-x-0 top-0 z-30 bg-linear-to-b from-black/50 via-black/20 to-transparent px-4 pt-3 pb-6 sm:px-6 sm:pt-4">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-y-2.5 sm:grid sm:grid-cols-[1fr_auto_1fr] sm:gap-2">
          <div className="order-1 sm:justify-self-start">
            <Link
              href="/"
              aria-label="Kembali ke beranda"
              className="pointer-events-auto inline-flex h-9 items-center gap-1.5 rounded-full bg-black/30 px-3 text-sm font-semibold text-white ring-1 ring-white/15 backdrop-blur-md transition-colors hover:bg-black/45 focus-visible:outline-2 focus-visible:outline-white sm:h-10 sm:px-3.5"
            >
              <ArrowLeft className="size-4" aria-hidden="true" />
              <span>Beranda</span>
            </Link>
          </div>

          <div className="order-3 flex w-full justify-center sm:order-2 sm:w-auto sm:justify-self-center">
            <nav
              aria-label="Filter ayat acak"
              className="pointer-events-auto inline-flex items-center gap-1 rounded-full bg-black/30 p-1 ring-1 ring-white/15 backdrop-blur-md"
            >
              {MODE_OPTIONS.map((opt) => {
                const active = mode === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => void handleModeChange(opt.id)}
                    className={cn(
                      "rounded-full px-3.5 py-1.5 text-xs font-semibold whitespace-nowrap transition-all sm:px-4 sm:text-sm",
                      active
                        ? "bg-gold-soft text-deep shadow-sm"
                        : "text-white/80 hover:text-white",
                    )}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </nav>
          </div>

          <div className="pointer-events-auto order-2 flex items-center gap-1.5 sm:order-3 sm:justify-self-end">
            <button
              type="button"
              aria-pressed={autoPlay}
              aria-label={
                autoPlay
                  ? "Matikan auto-play murottal"
                  : "Aktifkan auto-play murottal saat swipe"
              }
              title={
                autoPlay
                  ? "Auto-play murottal aktif"
                  : "Auto-play murottal nonaktif"
              }
              onClick={handleToggleAutoPlay}
              className={cn(
                "inline-flex h-9 items-center gap-1.5 rounded-full px-2.5 text-xs font-semibold ring-1 backdrop-blur-md transition-all focus-visible:outline-2 focus-visible:outline-white sm:h-10 sm:px-3",
                autoPlay
                  ? "bg-gold-soft text-deep ring-gold-soft"
                  : "bg-black/30 text-white/85 ring-white/15 hover:bg-black/45",
              )}
            >
              {autoPlay ? (
                <Volume2 className="size-4" aria-hidden="true" />
              ) : (
                <VolumeX className="size-4" aria-hidden="true" />
              )}
              <span className="hidden md:inline">Auto-play</span>
            </button>
            <button
              type="button"
              aria-expanded={settingsOpen}
              aria-label="Pengaturan tadabbur"
              onClick={() => setSettingsOpen((prev) => !prev)}
              className={cn(
                "flex size-9 items-center justify-center rounded-full ring-1 backdrop-blur-md transition-colors focus-visible:outline-2 focus-visible:outline-white sm:size-10",
                settingsOpen
                  ? "bg-white text-deep ring-white"
                  : "bg-black/30 text-white ring-white/15 hover:bg-black/45",
              )}
            >
              {settingsOpen ? (
                <X className="size-4" aria-hidden="true" />
              ) : (
                <Settings2 className="size-4" aria-hidden="true" />
              )}
            </button>
          </div>
        </div>

        {settingsOpen && (
          <div className="pointer-events-auto mx-auto mt-3 max-w-5xl">
            <div className="ml-auto max-w-sm rounded-3xl bg-deep/95 p-4 text-white shadow-2xl ring-1 ring-white/15 backdrop-blur-xl">
              <div className="space-y-3">
                <div>
                  <label
                    htmlFor="tadabbur-qari"
                    className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold tracking-wider text-gold-soft uppercase"
                  >
                    <Headphones className="size-3.5" aria-hidden="true" />
                    Qari Murottal
                  </label>
                  <select
                    id="tadabbur-qari"
                    value={qari}
                    onChange={(e) => handleQariChange(e.target.value)}
                    className="h-10 w-full rounded-full border border-white/20 bg-white/10 px-4 text-sm text-white focus-visible:outline-2 focus-visible:outline-gold-soft"
                  >
                    {QARI_LIST.map((q) => (
                      <option
                        key={q.kode}
                        value={q.kode}
                        className="bg-deep text-white"
                      >
                        {q.nama}
                      </option>
                    ))}
                  </select>
                </div>
                <label className="flex cursor-pointer items-center justify-between rounded-2xl bg-white/5 px-3.5 py-2.5 text-sm">
                  <span>Tampilkan bacaan latin</span>
                  <input
                    type="checkbox"
                    checked={showLatin}
                    onChange={(e) => setShowLatin(e.target.checked)}
                    className="size-4 accent-gold-soft"
                  />
                </label>
                <label className="flex cursor-pointer items-center justify-between rounded-2xl bg-white/5 px-3.5 py-2.5 text-sm">
                  <span>Auto-play murottal saat geser</span>
                  <input
                    type="checkbox"
                    checked={autoPlay}
                    onChange={handleToggleAutoPlay}
                    className="size-4 accent-gold-soft"
                  />
                </label>
              </div>
            </div>
          </div>
        )}
      </header>

      {/* Main vertical snap-scroll feed */}
      {switchingMode ? (
        <div className="surface-hero flex h-dvh w-full flex-col items-center justify-center gap-3 px-6 text-center">
          <Loader2
            className="size-8 animate-spin text-gold-soft"
            aria-hidden="true"
          />
          <p className="text-sm text-white/80">Menyiapkan ayat acak…</p>
        </div>
      ) : items.length === 0 ? (
        <div className="surface-hero flex h-dvh w-full flex-col items-center justify-center gap-4 px-6 text-center">
          <p className="max-w-sm text-base text-white/85">
            {feedError ?? "Ayat belum bisa dimuat saat ini."}
          </p>
          <Button
            type="button"
            onClick={() => void handleModeChange(mode)}
            className="rounded-full bg-gold-soft px-6 text-deep hover:bg-white"
          >
            <RefreshCw aria-hidden="true" />
            Coba lagi
          </Button>
        </div>
      ) : (
        <div
          ref={containerRef}
          className="h-dvh w-full snap-y snap-mandatory overflow-y-auto overscroll-y-contain [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        >
          {items.map((item, index) => {
            const surface = SLIDE_SURFACES[index % SLIDE_SURFACES.length];
            const isActive = index === activeIndex;
            const isPlayingThis = playingId === item.id && !paused;
            const bookmarked = has(item.surah, item.ayat);

            return (
              <article
                key={`${item.id}-${index}`}
                ref={(el) => {
                  slideRefs.current[index] = el;
                }}
                data-index={index}
                aria-label={`Surat ${item.surahNama} ayat ${item.ayat}`}
                className={cn(
                  "relative isolate flex h-dvh w-full shrink-0 snap-start snap-always flex-col items-center justify-center overflow-hidden px-5 py-28 sm:px-24 sm:py-24",
                  surface,
                )}
              >
                <div
                  aria-hidden="true"
                  className="bg-pattern-light pointer-events-none absolute inset-0 -z-10 opacity-75 [mask-image:radial-gradient(circle_at_center,black_30%,transparent_85%)]"
                />

                {/* Centered verse stage (horizontally & vertically centered) */}
                <div className="mx-auto flex max-h-full w-full max-w-2xl flex-col items-center justify-center text-center">
                  <span className="inline-flex shrink-0 items-center gap-2 rounded-full bg-white/10 px-4 py-1.5 text-xs font-semibold tracking-wide text-gold-soft ring-1 ring-white/15 backdrop-blur-md sm:text-sm">
                    <Sparkles className="size-3.5" aria-hidden="true" />
                    <span>
                      QS. {item.surahNama} : {item.ayat}
                    </span>
                    <span aria-hidden="true" className="text-white/40">
                      ·
                    </span>
                    <span className="font-normal text-white/75">
                      {item.surahArti}
                    </span>
                  </span>

                  <div className="mt-6 max-h-[52dvh] w-full overflow-y-auto overscroll-contain px-2 text-center select-text [scrollbar-width:thin] sm:mt-8 sm:max-h-[58dvh]">
                    <p
                      dir="rtl"
                      lang="ar"
                      className={cn(
                        "font-arabic text-center font-normal text-balance text-white drop-shadow-xs",
                        arabicSizeClass(item.teksArab.length),
                      )}
                    >
                      {item.teksArab}
                    </p>
                    {showLatin && (
                      <p className="mx-auto mt-5 max-w-xl text-center text-sm leading-6 italic text-gold-soft/85 sm:text-base">
                        {item.teksLatin}
                      </p>
                    )}
                    <p className="mx-auto mt-4 max-w-xl text-center text-base leading-7 text-pretty text-white/90 sm:text-lg sm:leading-8">
                      &ldquo;{item.teksIndonesia}&rdquo;
                    </p>
                  </div>

                  <div className="mt-6 flex shrink-0 flex-col items-center gap-2 sm:mt-8">
                    {isActive && audioError && (
                      <p
                        role="alert"
                        className="rounded-full bg-black/35 px-3.5 py-1 text-xs text-gold-soft ring-1 ring-white/15"
                      >
                        Audio gagal diputar. Coba ketuk Putar lagi atau ganti
                        qari.
                      </p>
                    )}

                    <div className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-xs text-white/70">
                      <span className="font-arabic text-base text-gold-soft">
                        {item.surahArab}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>
                        Ayat {item.ayat} dari {item.jumlahAyat}
                      </span>
                      {playingId === item.id && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="inline-flex items-center gap-1.5 text-gold-soft">
                            <Equalizer paused={paused} />
                            {namaQari}
                          </span>
                        </>
                      )}
                    </div>
                  </div>
                </div>

                {index === 0 && !hasSwiped && (
                  <p className="pointer-events-none absolute inset-x-0 bottom-24 z-10 flex items-center justify-center gap-1 text-xs text-white/60 motion-safe:animate-bounce sm:bottom-6">
                    <ChevronUp className="size-3.5" aria-hidden="true" />
                    Geser ke atas untuk ayat berikutnya
                  </p>
                )}

                {/* Action bar: centered horizontal dock on mobile, vertical right rail on desktop */}
                <aside
                  aria-label="Aksi ayat"
                  className="absolute bottom-5 left-1/2 z-20 flex -translate-x-1/2 items-center gap-3 rounded-full bg-black/30 px-4 py-2 ring-1 ring-white/15 backdrop-blur-md sm:top-1/2 sm:right-6 sm:bottom-auto sm:left-auto sm:translate-x-0 sm:-translate-y-1/2 sm:flex-col sm:gap-4 sm:rounded-none sm:bg-transparent sm:p-0 sm:ring-0 sm:backdrop-blur-none"
                >
                  <button
                    type="button"
                    onClick={() => toggleItemAudio(item)}
                    aria-label={
                      isPlayingThis
                        ? `Jeda murottal ayat ${item.ayat}`
                        : `Putar murottal ayat ${item.ayat}`
                    }
                    className="group flex flex-col items-center gap-1 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white"
                  >
                    <span
                      className={cn(
                        "flex size-10 items-center justify-center rounded-full shadow-lg ring-1 backdrop-blur-md transition-transform group-hover:scale-105 group-active:scale-95 sm:size-12",
                        isPlayingThis
                          ? "bg-gold-soft text-deep ring-gold-soft"
                          : "bg-white/10 text-white ring-white/20 hover:bg-white/20 sm:bg-black/30 sm:hover:bg-black/45",
                      )}
                    >
                      {isPlayingThis ? (
                        <Pause
                          className="size-4 fill-current sm:size-5"
                          aria-hidden="true"
                        />
                      ) : (
                        <Play
                          className="size-4 translate-x-0.5 fill-current sm:size-5"
                          aria-hidden="true"
                        />
                      )}
                    </span>
                    <span className="text-[10px] font-medium text-white/85 sm:text-[11px]">
                      {isPlayingThis ? "Jeda" : "Putar"}
                    </span>
                  </button>

                  <button
                    type="button"
                    aria-pressed={bookmarked}
                    aria-label={
                      bookmarked
                        ? `Hapus simpanan ${item.surahNama} ayat ${item.ayat}`
                        : `Simpan ${item.surahNama} ayat ${item.ayat}`
                    }
                    onClick={() => toggle(item.surah, item.ayat)}
                    className="group flex flex-col items-center gap-1 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white"
                  >
                    <span
                      className={cn(
                        "flex size-10 items-center justify-center rounded-full shadow-lg ring-1 backdrop-blur-md transition-transform group-hover:scale-105 group-active:scale-95 sm:size-12",
                        bookmarked
                          ? "bg-gold text-white ring-gold-soft/50"
                          : "bg-white/10 text-white ring-white/20 hover:bg-white/20 sm:bg-black/30 sm:hover:bg-black/45",
                      )}
                    >
                      {bookmarked ? (
                        <BookmarkCheck
                          className="size-4 fill-current sm:size-5"
                          aria-hidden="true"
                        />
                      ) : (
                        <Bookmark
                          className="size-4 sm:size-5"
                          aria-hidden="true"
                        />
                      )}
                    </span>
                    <span className="text-[10px] font-medium text-white/85 sm:text-[11px]">
                      {bookmarked ? "Tersimpan" : "Simpan"}
                    </span>
                  </button>

                  <button
                    type="button"
                    aria-label={`Bagikan kartu ${item.surahNama} ayat ${item.ayat}`}
                    onClick={() => setShareItem(item)}
                    className="group flex flex-col items-center gap-1 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white"
                  >
                    <span className="flex size-10 items-center justify-center rounded-full bg-white/10 text-white shadow-lg ring-1 ring-white/20 backdrop-blur-md transition-transform group-hover:scale-105 group-active:scale-95 hover:bg-white/20 sm:size-12 sm:bg-black/30 sm:hover:bg-black/45">
                      <Share2 className="size-4 sm:size-5" aria-hidden="true" />
                    </span>
                    <span className="text-[10px] font-medium text-white/85 sm:text-[11px]">
                      Bagikan
                    </span>
                  </button>

                  <Link
                    href={`/quran/${item.surah}#ayat-${item.ayat}`}
                    aria-label={`Buka surat ${item.surahNama} ayat ${item.ayat}`}
                    className="group flex flex-col items-center gap-1 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white"
                  >
                    <span className="flex size-10 items-center justify-center rounded-full bg-white/10 text-white shadow-lg ring-1 ring-white/20 backdrop-blur-md transition-transform group-hover:scale-105 group-active:scale-95 hover:bg-white/20 sm:size-12 sm:bg-black/30 sm:hover:bg-black/45">
                      <BookOpen
                        className="size-4 sm:size-5"
                        aria-hidden="true"
                      />
                    </span>
                    <span className="text-[10px] font-medium text-white/85 sm:text-[11px]">
                      Surat
                    </span>
                  </Link>
                </aside>

                {/* Subtle bottom audio progress bar */}
                {playingId === item.id && (
                  <div
                    aria-hidden="true"
                    className="absolute inset-x-0 bottom-0 h-1 bg-white/10"
                  >
                    <div
                      className="h-full bg-gold-soft transition-[width] duration-150"
                      style={{ width: `${Math.round(audioProgress * 100)}%` }}
                    />
                  </div>
                )}
              </article>
            );
          })}

          {/* Tail loader / retry slide indicator */}
          <div
            className={cn(
              "flex w-full shrink-0 items-center justify-center bg-deep px-4 text-center",
              loadingMore || feedError ? "h-40 snap-start" : "h-24",
            )}
          >
            {loadingMore ? (
              <span className="inline-flex items-center gap-2 text-sm text-white/75">
                <Loader2
                  className="size-4 animate-spin text-gold-soft"
                  aria-hidden="true"
                />
                Mengambil ayat acak lainnya…
              </span>
            ) : feedError ? (
              <Button
                type="button"
                variant="outline"
                onClick={() => void loadMore()}
                className="rounded-full border-white/25 bg-white/10 text-white hover:bg-white/20 hover:text-white"
              >
                <RefreshCw aria-hidden="true" />
                Muat ayat lainnya
              </Button>
            ) : (
              <Button
                type="button"
                variant="ghost"
                onClick={() => void loadMore()}
                className="rounded-full text-white/70 hover:bg-white/10 hover:text-white"
              >
                <RefreshCw aria-hidden="true" />
                Muat lebih banyak ayat
              </Button>
            )}
          </div>
        </div>
      )}

      {/* Desktop prev/next arrow buttons (mirrored vertically on the left) */}
      {items.length > 1 && !switchingMode && (
        <div className="pointer-events-none fixed top-1/2 left-6 z-20 hidden -translate-y-1/2 flex-col gap-2 sm:flex">
          <button
            type="button"
            disabled={activeIndex === 0}
            aria-label="Ayat sebelumnya"
            onClick={() => scrollToIndex(activeIndex - 1)}
            className="pointer-events-auto flex size-10 items-center justify-center rounded-full bg-black/30 text-white ring-1 ring-white/15 backdrop-blur-md transition-all hover:bg-black/45 disabled:opacity-30"
          >
            <ChevronUp className="size-5" aria-hidden="true" />
          </button>
          <button
            type="button"
            disabled={activeIndex >= items.length - 1 && !loadingMore}
            aria-label="Ayat berikutnya"
            onClick={() => scrollToIndex(activeIndex + 1)}
            className="pointer-events-auto flex size-10 items-center justify-center rounded-full bg-black/30 text-white ring-1 ring-white/15 backdrop-blur-md transition-all hover:bg-black/45 disabled:opacity-30"
          >
            <ChevronDown className="size-5" aria-hidden="true" />
          </button>
        </div>
      )}

      <TadabburShareDialog
        item={shareItem}
        defaultShowLatin={showLatin}
        onClose={() => setShareItem(null)}
      />
    </div>
  );
}
