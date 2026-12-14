"use client";

import Link from "next/link";
import Image from "next/image";
import { usePathname, useRouter } from "next/navigation";
import { Avatar, Button, Dropdown, DropdownTrigger, DropdownMenu, DropdownItem } from "@heroui/react";
import {
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
  ArrowLeft,
  PlusCircle,
  Database,
  BarChart3,
  Percent,
  BellRing,
  HandCoins,
  Calculator,
  LogOut,
  ShieldCheck,
} from "lucide-react";

export default function Header({
  collapsed,
  onToggleSidebar,
  onOpenMobileMenu,
  maskedPhone,
  onLogout,
}: {
  collapsed: boolean;
  onToggleSidebar: () => void;
  onOpenMobileMenu: () => void;
  maskedPhone?: string;
  onLogout: () => void;
}) {
  const pathname = usePathname();
  const router = useRouter();

  return (
    <header className="sticky top-0 z-30 flex items-center gap-2 sm:gap-3 px-3 sm:px-5 py-2.5 bg-[#FAF7EF] border-b-2 border-double border-[#EB9323]/55">
      {pathname !== "/" && (
        <button
          type="button"
          onClick={() => router.back()}
          aria-label="Go back"
          title="Go back"
          className="md:hidden p-2 -ml-1 rounded-md text-[#061B68] hover:bg-[#EB9323]/15 active:bg-[#EB9323]/25"
        >
          <ArrowLeft size={22} />
        </button>
      )}

      <button
        type="button"
        onClick={onOpenMobileMenu}
        aria-label="Open menu"
        className={`md:hidden p-2 rounded-md text-[#061B68] hover:bg-[#EB9323]/15 active:bg-[#EB9323]/25 ${
          pathname === "/" ? "-ml-1" : ""
        }`}
      >
        <Menu size={22} />
      </button>

      <button
        type="button"
        onClick={onToggleSidebar}
        aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
        aria-pressed={collapsed}
        title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
        className="hidden md:inline-flex p-2 -ml-1 rounded-md text-[#061B68] hover:bg-[#EB9323]/15 active:bg-[#EB9323]/25"
      >
        {collapsed ? <PanelLeftOpen size={20} /> : <PanelLeftClose size={20} />}
      </button>

      <Link href="/" className="flex items-center gap-2.5 min-w-0">
        <Image
          src="/logo.png"
          alt="Track My Rupee logo"
          width={54}
          height={32}
          className="rounded-md object-cover border border-[#EB9323]/40 shrink-0"
        />
        <span
          className="inline text-lg sm:text-2xl font-bold truncate"
          style={{ fontFamily: "var(--font-display)" }}
        >
          <span className="text-[#EB9323]">Track</span>{" "}
          <span className="text-[#061B68]">My Rupee</span>
        </span>
      </Link>

      <div className="flex-1" />

      <div className="hidden sm:flex items-center gap-2">
        <Button
          as={Link}
          href="/expenses?add=1"
          size="sm"
          color="primary"
          radius="sm"
          className="font-semibold text-[#061B68]"
          startContent={<PlusCircle size={15} />}
        >
          Add Spending
        </Button>
      </div>

      <Dropdown placement="bottom-end">
        <DropdownTrigger>
          <button
            type="button"
            aria-label="Account menu"
            className="rounded-full outline-none focus-visible:ring-2 focus-visible:ring-[#EB9323] focus-visible:ring-offset-2 focus-visible:ring-offset-[#FAF7EF]"
          >
            <Avatar
              name="₹"
              size="sm"
              classNames={{ base: "bg-[#061B68] text-[#FAF7EF] font-bold" }}
            />
          </button>
        </DropdownTrigger>
        <DropdownMenu aria-label="Account Menu">
          <DropdownItem key="whoami" isReadOnly textValue="Encrypted Vault" className="cursor-default opacity-100 data-[hover=true]:bg-transparent">
            <p className="text-sm font-bold text-[#061B68] flex items-center gap-1.5">
              <ShieldCheck size={14} className="text-[#16803C]" /> Encrypted Vault
            </p>
            <p className="text-[11px] text-[#061B68]/60" style={{ fontFamily: "var(--font-mono)" }}>
              {maskedPhone || "Signed in"} &middot; AES-256-GCM
            </p>
          </DropdownItem>
          <DropdownItem key="interests" as={Link} href="/interests" startContent={<Percent size={16} />}>
            Interests Ledger
          </DropdownItem>
          <DropdownItem key="lend" as={Link} href="/lend" startContent={<HandCoins size={16} />}>
            Lend / Borrow
          </DropdownItem>
          <DropdownItem key="calculator" as={Link} href="/calculator" startContent={<Calculator size={16} />}>
            Interest Calculator
          </DropdownItem>
          <DropdownItem key="chitts" as={Link} href="/chitts" startContent={<BellRing size={16} />}>
            Chitts Reminders
          </DropdownItem>
          <DropdownItem key="analytics" as={Link} href="/analytics" startContent={<BarChart3 size={16} />}>
            Analytics
          </DropdownItem>
          <DropdownItem key="backup" as={Link} href="/backup" startContent={<Database size={16} />}>
            Data &amp; Backup
          </DropdownItem>
          <DropdownItem
            key="logout"
            color="danger"
            className="text-danger"
            startContent={<LogOut size={16} />}
            onPress={onLogout}
          >
            Sign out &amp; Lock
          </DropdownItem>
        </DropdownMenu>
      </Dropdown>
    </header>
  );
}
