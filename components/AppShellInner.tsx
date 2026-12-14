"use client";

import { useEffect, useState, type ReactNode } from "react";
import { usePathname, useRouter } from "next/navigation";
import { Spinner } from "@heroui/react";
import Providers from "@/app/providers";
import Sidebar from "@/components/Sidebar";
import Header from "@/components/Header";
import MobileDrawer from "@/components/MobileDrawer";
import { useAuth } from "@/lib/Auth";
import { useStore } from "@/lib/StoreContext";

const SIDEBAR_COLLAPSED_KEY = "trackmyrupee_sidebar_collapsed";

function Shell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { session, loading: authLoading, logout } = useAuth();
  const { ready: storeReady } = useStore();

  const [drawerOpen, setDrawerOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);

  useEffect(() => {
    try {
      setCollapsed(window.localStorage.getItem(SIDEBAR_COLLAPSED_KEY) === "1");
    } catch {
      // ignore storage errors
    }
  }, []);

  function toggleCollapsed(): void {
    setCollapsed((prev) => {
      const next = !prev;
      try {
        window.localStorage.setItem(SIDEBAR_COLLAPSED_KEY, next ? "1" : "0");
      } catch {
        // ignore storage errors
      }
      return next;
    });
  }

  const isLoginRoute = pathname === "/login";

  useEffect(() => {
    if (authLoading) return;
    if (!session && !isLoginRoute) {
      router.replace("/login");
    } else if (session && isLoginRoute) {
      router.replace("/");
    }
  }, [authLoading, session, isLoginRoute, router]);

  if (isLoginRoute) {
    return <>{children}</>;
  }

  if (authLoading || !session || !storeReady) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#061B68]">
        <Spinner color="primary" label="Unlocking Track My Rupee..." labelColor="primary" />
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col">
      <Header
        collapsed={collapsed}
        onToggleSidebar={toggleCollapsed}
        onOpenMobileMenu={() => setDrawerOpen(true)}
        maskedPhone={session.maskedLabel}
        onLogout={logout}
      />

      <div className="md:flex md:flex-1 md:min-h-0">
        <aside
          className={`hidden md:block md:shrink-0 md:border-r md:border-[#EB9323]/35 transition-[width] duration-200 ease-in-out ${
            collapsed ? "md:w-[76px]" : "md:w-64"
          }`}
        >
          <Sidebar collapsed={collapsed} showBrand={false} />
        </aside>

        <MobileDrawer open={drawerOpen} onClose={() => setDrawerOpen(false)} />

        <div className="flex-1 min-w-0 flex flex-col">
          <main className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 py-6 sm:py-8">{children}</main>
          <footer
            className="max-w-6xl w-full mx-auto px-4 sm:px-6 pb-8 text-xs text-[#FAF7EF]/65"
            style={{ fontFamily: "var(--font-mono)" }}
          >
            Track My Rupee &middot; Income &bull; Tracking &bull; Growth &middot; End-to-End Encrypted Vault
          </footer>
        </div>
      </div>
    </div>
  );
}

export default function AppShellInner({ children }: { children: ReactNode }) {
  return (
    <Providers>
      <Shell>{children}</Shell>
    </Providers>
  );
}
