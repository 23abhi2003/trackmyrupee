"use client";

import { useEffect, useState, type ReactNode } from "react";
import { Spinner } from "@heroui/react";
import Providers from "@/app/providers";
import Sidebar from "@/components/Sidebar";
import Header from "@/components/Header";
import MobileDrawer from "@/components/MobileDrawer";
import { useStore } from "@/lib/StoreContext";

const SIDEBAR_COLLAPSED_KEY = "trackmyrupee_sidebar_collapsed";

function Shell({ children }: { children: ReactNode }) {
  const { ready } = useStore();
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

  if (!ready) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#061B68]">
        <Spinner color="primary" label="Loading Track My Rupee..." labelColor="primary" />
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col">
      <Header
        collapsed={collapsed}
        onToggleSidebar={toggleCollapsed}
        onOpenMobileMenu={() => setDrawerOpen(true)}
      />

      <div className="md:flex md:flex-1 md:min-h-0">
        {/* Desktop collapsible sidebar */}
        <aside
          className={`hidden md:block md:shrink-0 md:border-r md:border-[#EB9323]/35 transition-[width] duration-200 ease-in-out ${
            collapsed ? "md:w-[76px]" : "md:w-64"
          }`}
        >
          <Sidebar collapsed={collapsed} showBrand={false} />
        </aside>

        {/* Mobile drawer */}
        <MobileDrawer open={drawerOpen} onClose={() => setDrawerOpen(false)} />

        {/* Content column */}
        <div className="flex-1 min-w-0 flex flex-col">
          <main className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 py-6 sm:py-8">{children}</main>
          <footer
            className="max-w-6xl w-full mx-auto px-4 sm:px-6 pb-8 text-xs text-[#FAF7EF]/65"
            style={{ fontFamily: "var(--font-mono)" }}
          >
            Track My Rupee &middot; Income &bull; Tracking &bull; Growth &middot; Personal Finance &amp; Interest Ledger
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
