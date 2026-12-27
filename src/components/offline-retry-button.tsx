"use client";

import { RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";

export function OfflineRetryButton() {
  return (
    <Button
      type="button"
      size="lg"
      className="rounded-full px-6"
      onClick={() => window.location.reload()}
    >
      <RefreshCw aria-hidden="true" />
      Coba muat ulang
    </Button>
  );
}
