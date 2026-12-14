"use client";

import { HeroUIProvider } from "@heroui/react";
import type { ReactNode } from "react";
import { AuthProvider } from "@/lib/Auth";
import { StoreProvider } from "@/lib/StoreContext";

export default function Providers({ children }: { children: ReactNode }) {
  return (
    <HeroUIProvider>
      <AuthProvider>
        <StoreProvider>{children}</StoreProvider>
      </AuthProvider>
    </HeroUIProvider>
  );
}
