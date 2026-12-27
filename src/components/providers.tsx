"use client";

import { MotionConfig } from "motion/react";
import { PwaRegister } from "@/components/pwa-register";

export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <MotionConfig reducedMotion="user">
      <PwaRegister />
      {children}
    </MotionConfig>
  );
}
