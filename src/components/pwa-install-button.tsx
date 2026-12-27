"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { Download, Share } from "lucide-react";
import { Button } from "@/components/ui/button";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

const emptySubscribe = () => () => {};

function getIsStandalone() {
  if (typeof window === "undefined") {
    return true;
  }
  const nav = navigator as Navigator & { standalone?: boolean };
  return (
    window.matchMedia("(display-mode: standalone)").matches ||
    nav.standalone === true
  );
}

function getIsIOS() {
  if (typeof navigator === "undefined") {
    return false;
  }
  return (
    /iPad|iPhone|iPod/.test(navigator.userAgent) &&
    !(window as Window & { MSStream?: unknown }).MSStream
  );
}

export function PwaInstallButton() {
  const isStandalone = useSyncExternalStore(
    emptySubscribe,
    getIsStandalone,
    () => true,
  );
  const isIOS = useSyncExternalStore(emptySubscribe, getIsIOS, () => false);
  const [deferredPrompt, setDeferredPrompt] =
    useState<BeforeInstallPromptEvent | null>(null);
  const [installed, setInstalled] = useState(false);

  useEffect(() => {
    const onBeforeInstallPrompt = (event: Event) => {
      event.preventDefault();
      setDeferredPrompt(event as BeforeInstallPromptEvent);
    };
    const onAppInstalled = () => {
      setDeferredPrompt(null);
      setInstalled(true);
    };

    window.addEventListener("beforeinstallprompt", onBeforeInstallPrompt);
    window.addEventListener("appinstalled", onAppInstalled);
    return () => {
      window.removeEventListener("beforeinstallprompt", onBeforeInstallPrompt);
      window.removeEventListener("appinstalled", onAppInstalled);
    };
  }, []);

  if (isStandalone || installed) {
    return null;
  }

  if (deferredPrompt) {
    return (
      <div className="mx-4 mb-4 rounded-2xl border bg-muted/60 p-4">
        <p className="text-sm font-semibold">Pasang VonMuslim</p>
        <p className="mt-1 text-xs leading-5 text-muted-foreground">
          Akses lebih cepat dari layar utama seperti aplikasi bawaan.
        </p>
        <Button
          type="button"
          size="sm"
          className="mt-3 w-full rounded-full"
          onClick={async () => {
            await deferredPrompt.prompt();
            const choice = await deferredPrompt.userChoice;
            if (choice.outcome === "accepted") {
              setDeferredPrompt(null);
            }
          }}
        >
          <Download aria-hidden="true" />
          Pasang Aplikasi
        </Button>
      </div>
    );
  }

  if (isIOS) {
    return (
      <div className="mx-4 mb-4 rounded-2xl border bg-muted/60 p-4">
        <p className="flex items-center gap-1.5 text-sm font-semibold">
          <Share className="size-4 text-primary" aria-hidden="true" />
          Pasang di Layar Utama
        </p>
        <p className="mt-1 text-xs leading-5 text-muted-foreground">
          Ketuk tombol <strong>Bagikan</strong> di Safari, lalu pilih{" "}
          <strong>Tambah ke Layar Utama</strong>.
        </p>
      </div>
    );
  }

  return null;
}
