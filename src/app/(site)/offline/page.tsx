import type { Metadata } from "next";
import Link from "next/link";
import { Home, WifiOff } from "lucide-react";
import { OfflineRetryButton } from "@/components/offline-retry-button";
import { Button } from "@/components/ui/button";

export const metadata: Metadata = {
  title: "Sedang Offline",
  description: "Koneksi internet sedang terputus.",
};

export default function OfflinePage() {
  return (
    <section className="mx-auto max-w-xl py-10 text-center sm:py-16">
      <div className="rounded-3xl border bg-card p-8 shadow-sm sm:p-10">
        <span className="mx-auto flex size-16 items-center justify-center rounded-2xl bg-primary/10 text-primary">
          <WifiOff className="size-8" aria-hidden="true" />
        </span>
        <h1 className="mt-6 text-2xl font-bold tracking-tight sm:text-3xl">
          Anda sedang offline
        </h1>
        <p className="mt-3 text-sm leading-6 text-muted-foreground sm:text-base">
          Halaman ini belum tersimpan di perangkat Anda. Periksa koneksi
          internet, lalu coba muat ulang. Halaman yang pernah dibuka sebelumnya
          tetap bisa diakses secara offline.
        </p>
        <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
          <OfflineRetryButton />
          <Button
            asChild
            size="lg"
            variant="outline"
            className="rounded-full px-6"
          >
            <Link href="/">
              <Home aria-hidden="true" />
              Ke Beranda
            </Link>
          </Button>
        </div>
      </div>
    </section>
  );
}
