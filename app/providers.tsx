"use client";

import { HeroUIProvider } from "@heroui/react";
import type { ReactNode } from "react";
import { StoreProvider } from "@/lib/StoreContext";

export default function Providers({ children }: { children: ReactNode }) {
  return (
    <HeroUIProvider>
      <StoreProvider>{children}</StoreProvider>
    </HeroUIProvider>
  );
}
