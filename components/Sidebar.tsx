"use client";

import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { Button, Tooltip } from "@heroui/react";
import { NAV_ITEMS, ADD_SPENDING_ITEM, ADD_INTEREST_ITEM, ADD_LEND_ITEM, ADD_CHITT_ITEM } from "@/lib/nav";
import { useStore } from "@/lib/StoreContext";

function isActive(pathname: string, href: string): boolean {
  if (href === "/") return pathname === "/";
  return pathname === href || pathname.startsWith(href + "/");
}

export default function Sidebar({
  onNavigate,
  collapsed = false,
  showBrand = true,
}: {
  onNavigate?: () => void;
  collapsed?: boolean;
  showBrand?: boolean;
}) {
  const pathname = usePathname();
  const { store } = useStore();
  const activeInterestsCount = store.interests.filter((i) => i.status === "active").length;
  const pendingChittsCount = store.chitts.filter((c) => c.status === "pending").length;
  const pendingLendsCount = store.lends.filter((l) => l.status === "pending").length;
  const isInterestsRoute = (pathname ?? "").startsWith("/interests");
  const isChittsRoute = (pathname ?? "").startsWith("/chitts");
  const isLendRoute = (pathname ?? "").startsWith("/lend");

  return (
    <div className="flex h-full flex-col bg-[#FAF7EF]">
      {showBrand && (
        <Link
          href="/"
          onClick={onNavigate}
          className="flex items-center gap-3 px-5 py-5 border-b border-[#EB9323]/35"
        >
          <Image
            src="/logo.png"
            alt="Track My Rupee logo"
            width={48}
            height={36}
            className="rounded-md border border-[#EB9323]/40 object-cover shrink-0"
          />
          <div className="leading-tight min-w-0">
            <p className="text-base font-bold truncate" style={{ fontFamily: "var(--font-display)" }}>
              <span className="text-[#EB9323]">Track</span>{" "}
              <span className="text-[#061B68]">My Rupee</span>
            </p>
            <p
              className="text-[10px] uppercase tracking-[0.16em] text-[#061B68]/70 font-semibold"
              style={{ fontFamily: "var(--font-mono)" }}
            >
              Income &bull; Growth
            </p>
          </div>
        </Link>
      )}

      <nav className={`flex-1 overflow-y-auto py-5 space-y-1.5 ${collapsed ? "px-2" : "px-3"}`}>
        {NAV_ITEMS.map((item) => {
          const active = isActive(pathname ?? "", item.href);
          const Icon = item.icon;
          const badge =
            item.href === "/interests" && activeInterestsCount > 0
              ? activeInterestsCount
              : item.href === "/lend" && pendingLendsCount > 0
                ? pendingLendsCount
                : item.href === "/chitts" && pendingChittsCount > 0
                  ? pendingChittsCount
                  : item.href === "/expenses" && store.expenses.length > 0
                    ? store.expenses.length
                    : null;

          const link = (
            <Link
              href={item.href}
              onClick={onNavigate}
              aria-label={item.label}
              className={`flex items-center justify-between gap-2 rounded-md text-sm transition-colors ${
                collapsed ? "justify-center px-0 py-2.5" : "px-3 py-2.5"
              } ${
                active
                  ? "bg-[#EB9323]/18 text-[#061B68] font-bold border-l-3 border-[#EB9323]"
                  : "text-[#061B68]/75 hover:bg-[#EB9323]/10 hover:text-[#061B68]"
              }`}
              style={{ fontFamily: "var(--font-mono)" }}
            >
              <span className="flex items-center gap-3 min-w-0">
                <Icon size={18} className={`shrink-0 ${active ? "text-[#C96F12]" : ""}`} />
                {!collapsed && <span className="truncate">{item.label}</span>}
              </span>
              {!collapsed && badge !== null && (
                <span
                  className={`text-[10px] px-1.5 py-0.5 rounded-full font-semibold ${
                    active ? "bg-[#061B68] text-[#FAF7EF]" : "bg-[#061B68]/10 text-[#061B68]/80"
                  }`}
                >
                  {badge}
                </span>
              )}
            </Link>
          );

          if (!collapsed) return <div key={item.href}>{link}</div>;

          return (
            <Tooltip key={item.href} content={item.label} placement="right" delay={200}>
              {link}
            </Tooltip>
          );
        })}
      </nav>

      {/* Bottom CTA Button */}
      <div className={`pb-5 pt-3 border-t border-[#EB9323]/35 ${collapsed ? "px-2" : "px-3"}`}>
        {(() => {
          const cta = isInterestsRoute
            ? ADD_INTEREST_ITEM
            : isLendRoute
              ? ADD_LEND_ITEM
              : isChittsRoute
                ? ADD_CHITT_ITEM
                : ADD_SPENDING_ITEM;
          const isSecondary = isInterestsRoute || isChittsRoute || isLendRoute;
          return collapsed ? (
            <Tooltip content={cta.label} placement="right" delay={200}>
              <Button
                as={Link}
                href={cta.href}
                onClick={onNavigate}
                isIconOnly
                color={isSecondary ? "secondary" : "primary"}
                radius="sm"
                aria-label={cta.label}
                className={`w-full ${isSecondary ? "text-[#FAF7EF]" : "text-[#061B68]"}`}
              >
                <cta.icon size={18} />
              </Button>
            </Tooltip>
          ) : (
            <Button
              as={Link}
              href={cta.href}
              onClick={onNavigate}
              color={isSecondary ? "secondary" : "primary"}
              radius="sm"
              className={`w-full font-semibold ${isSecondary ? "text-[#FAF7EF]" : "text-[#061B68]"}`}
              startContent={<cta.icon size={18} />}
            >
              {cta.label}
            </Button>
          );
        })()}
      </div>
    </div>
  );
}
