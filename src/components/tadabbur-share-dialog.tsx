"use client";

import { Check, Copy, Download, Loader2, Share2, XIcon } from "lucide-react";
import { Dialog as DialogPrimitive } from "radix-ui";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import {
  CARD_DIMENSIONS,
  CARD_THEMES,
  canvasToPngBlob,
  renderVerseCardToCanvas,
  type CardFormat,
  type CardThemeId,
} from "@/lib/verse-card-canvas";
import { cn } from "@/lib/utils";
import type { TadabburItem } from "@/services/tadabbur.service";

export function TadabburShareDialog({
  item,
  defaultShowLatin,
  onClose,
}: {
  item: TadabburItem | null;
  defaultShowLatin: boolean;
  onClose: () => void;
}) {
  const [format, setFormat] = useState<CardFormat>("story");
  const [themeId, setThemeId] = useState<CardThemeId>("zamrud");
  const [includeLatin, setIncludeLatin] = useState(defaultShowLatin);
  const [canvasEl, setCanvasEl] = useState<HTMLCanvasElement | null>(null);
  const [renderedKey, setRenderedKey] = useState<string | null>(null);
  const [sharing, setSharing] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [copiedText, setCopiedText] = useState(false);

  const currentKey = item
    ? `${item.id}|${format}|${themeId}|${includeLatin}`
    : null;
  const rendering = currentKey !== null && renderedKey !== currentKey;

  useEffect(() => {
    if (!item || !canvasEl || !currentKey) return;
    let cancelled = false;

    void renderVerseCardToCanvas(canvasEl, {
      item,
      format,
      themeId,
      showLatin: includeLatin,
    }).then(() => {
      if (!cancelled) {
        setRenderedKey(currentKey);
      }
    });

    return () => {
      cancelled = true;
    };
  }, [canvasEl, currentKey, format, includeLatin, item, themeId]);

  async function buildPngFile(current: TadabburItem): Promise<{
    blob: Blob;
    file: File;
    filename: string;
  }> {
    if (!canvasEl) {
      throw new Error("Canvas belum siap.");
    }
    const blob = await canvasToPngBlob(canvasEl);
    const filename = `vonmuslim-qs-${current.surah}-${current.ayat}-${format}.png`;
    const file = new File([blob], filename, { type: "image/png" });
    return { blob, file, filename };
  }

  function triggerDownload(blob: Blob, filename: string) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  async function handleShareImage() {
    if (!item || sharing) return;
    setSharing(true);
    setStatusMessage(null);
    try {
      const { blob, file, filename } = await buildPngFile(item);
      const refLabel = `QS. ${item.surahNama}: ${item.ayat}`;
      const caption = `${refLabel} — "${item.teksIndonesia}"\n\nDibagikan dari VonMuslim`;

      if (
        typeof navigator !== "undefined" &&
        navigator.share &&
        navigator.canShare?.({ files: [file] })
      ) {
        await navigator.share({
          files: [file],
          title: refLabel,
          text: caption,
        });
        setStatusMessage("Kartu ayat berhasil dibagikan.");
        return;
      }

      // Desktop / browsers without file-sharing: download PNG directly so user can upload to IG/WA.
      triggerDownload(blob, filename);
      setStatusMessage(
        "Kartu tersimpan sebagai PNG — siap diunggah ke Instagram atau WhatsApp.",
      );
    } catch (error) {
      if ((error as Error).name !== "AbortError") {
        setStatusMessage("Gagal menyiapkan gambar. Coba unduh PNG langsung.");
      }
    } finally {
      setSharing(false);
    }
  }

  async function handleDownloadPng() {
    if (!item || sharing) return;
    setSharing(true);
    setStatusMessage(null);
    try {
      const { blob, filename } = await buildPngFile(item);
      triggerDownload(blob, filename);
      setStatusMessage("Kartu PNG berhasil diunduh.");
    } catch {
      setStatusMessage("Gagal mengunduh gambar.");
    } finally {
      setSharing(false);
    }
  }

  async function handleCopyText() {
    if (!item) return;
    const refLabel = `QS. ${item.surahNama}: ${item.ayat}`;
    const url = `${window.location.origin}/quran/${item.surah}#ayat-${item.ayat}`;
    const text = `${item.teksArab}\n\n"${item.teksIndonesia}"\n— ${refLabel} (VonMuslim)\n${url}`;
    try {
      await navigator.clipboard.writeText(text);
      setCopiedText(true);
      setStatusMessage("Teks ayat & tautan berhasil disalin.");
      window.setTimeout(() => setCopiedText(false), 2000);
    } catch {
      setStatusMessage("Tidak dapat menyalin teks di browser ini.");
    }
  }

  return (
    <DialogPrimitive.Root
      open={item !== null}
      onOpenChange={(open) => {
        if (!open) {
          setStatusMessage(null);
          onClose();
        }
      }}
    >
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:animate-in data-[state=open]:fade-in-0" />
        <DialogPrimitive.Content className="fixed top-1/2 left-1/2 z-50 flex max-h-[92dvh] w-[calc(100%-1.5rem)] max-w-lg -translate-x-1/2 -translate-y-1/2 flex-col overflow-hidden rounded-3xl border bg-card text-card-foreground shadow-2xl data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=closed]:zoom-out-95 data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=open]:zoom-in-95">
          <div className="flex items-start justify-between gap-4 border-b px-5 py-4">
            <div>
              <DialogPrimitive.Title className="text-base font-bold sm:text-lg">
                Bagikan Kartu Ayat
              </DialogPrimitive.Title>
              <DialogPrimitive.Description className="text-xs text-muted-foreground sm:text-sm">
                Siap dibagikan ke Instagram Story, Status WA, atau chat.
              </DialogPrimitive.Description>
            </div>
            <DialogPrimitive.Close
              aria-label="Tutup dialog bagikan"
              className="flex size-9 shrink-0 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring"
            >
              <XIcon className="size-4" aria-hidden="true" />
            </DialogPrimitive.Close>
          </div>

          <div className="flex-1 space-y-4 overflow-y-auto px-5 py-4">
            {/* Live preview of the exact generated PNG card */}
            <div className="relative flex items-center justify-center rounded-2xl bg-muted/70 p-3">
              <canvas
                ref={setCanvasEl}
                aria-label={
                  item
                    ? `Pratinjau kartu ayat ${item.surahNama} ayat ${item.ayat}`
                    : "Pratinjau kartu ayat"
                }
                className={cn(
                  "rounded-2xl shadow-xl ring-1 ring-black/10 transition-all",
                  format === "story"
                    ? "h-72 w-auto sm:h-80"
                    : "h-64 w-auto sm:h-72",
                )}
              />
              {rendering && (
                <div className="absolute inset-0 flex items-center justify-center rounded-2xl bg-background/50 backdrop-blur-[2px]">
                  <Loader2
                    className="size-6 animate-spin text-primary"
                    aria-hidden="true"
                  />
                </div>
              )}
            </div>

            {/* Format selector (Story vs Post) */}
            <div className="grid grid-cols-2 gap-2">
              {(["story", "post"] as const).map((key) => {
                const meta = CARD_DIMENSIONS[key];
                const active = format === key;
                return (
                  <button
                    key={key}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setFormat(key)}
                    className={cn(
                      "rounded-2xl border px-3 py-2 text-left transition-all focus-visible:outline-2 focus-visible:outline-ring",
                      active
                        ? "border-primary bg-primary/8 ring-1 ring-primary/20"
                        : "bg-background hover:border-primary/40",
                    )}
                  >
                    <span className="block text-xs font-bold sm:text-sm">
                      {meta.label}
                    </span>
                    <span className="block text-[11px] text-muted-foreground">
                      {meta.subtitle}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Theme swatches + Latin toggle */}
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-muted/60 px-3.5 py-2.5">
              <div className="flex items-center gap-2">
                <span className="text-xs font-medium text-muted-foreground">
                  Tema
                </span>
                {CARD_THEMES.map((t) => {
                  const active = themeId === t.id;
                  return (
                    <button
                      key={t.id}
                      type="button"
                      aria-pressed={active}
                      aria-label={`Tema ${t.label}`}
                      title={t.label}
                      onClick={() => setThemeId(t.id)}
                      className={cn(
                        "flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium transition-all focus-visible:outline-2 focus-visible:outline-ring",
                        active
                          ? "border-primary bg-background text-foreground shadow-xs"
                          : "border-transparent text-muted-foreground hover:text-foreground",
                      )}
                    >
                      <span
                        aria-hidden="true"
                        className="size-3.5 rounded-full ring-1 ring-black/15"
                        style={{ background: t.swatch }}
                      />
                      {t.label}
                    </button>
                  );
                })}
              </div>

              <label className="flex cursor-pointer items-center gap-2 text-xs font-medium">
                <input
                  type="checkbox"
                  checked={includeLatin}
                  onChange={(e) => setIncludeLatin(e.target.checked)}
                  className="size-4 accent-primary"
                />
                Latin
              </label>
            </div>

            {statusMessage && (
              <p
                role="status"
                className="rounded-2xl bg-primary/10 px-3.5 py-2 text-center text-xs font-medium text-primary"
              >
                {statusMessage}
              </p>
            )}
          </div>

          <div className="flex flex-col gap-2 border-t bg-card px-5 py-4">
            <Button
              type="button"
              size="lg"
              disabled={rendering || sharing}
              onClick={() => void handleShareImage()}
              className="w-full rounded-full"
            >
              {sharing ? (
                <Loader2 className="animate-spin" aria-hidden="true" />
              ) : (
                <Share2 aria-hidden="true" />
              )}
              Bagikan ke IG, WA, atau Lainnya
            </Button>
            <div className="grid grid-cols-2 gap-2">
              <Button
                type="button"
                variant="outline"
                disabled={rendering || sharing}
                onClick={() => void handleDownloadPng()}
                className="rounded-full"
              >
                <Download aria-hidden="true" />
                Unduh PNG
              </Button>
              <Button
                type="button"
                variant="outline"
                onClick={() => void handleCopyText()}
                className="rounded-full"
              >
                {copiedText ? (
                  <Check aria-hidden="true" />
                ) : (
                  <Copy aria-hidden="true" />
                )}
                {copiedText ? "Tersalin" : "Salin Teks"}
              </Button>
            </div>
          </div>
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}
