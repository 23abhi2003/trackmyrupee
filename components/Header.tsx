"use client";

import Link from "next/link";
import Image from "next/image";
import { usePathname, useRouter } from "next/navigation";
import {
  Avatar,
  Button,
  Dropdown,
  DropdownTrigger,
  DropdownMenu,
  DropdownItem,
  useDisclosure,
} from "@heroui/react";
import { Menu, PanelLeftClose, PanelLeftOpen, ArrowLeft, PlusCircle, LogOut, User } from "lucide-react";
import { useStore } from "@/lib/StoreContext";
import ProfileModal from "@/components/ProfileModal";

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
  const { store } = useStore();
  const { isOpen: profileOpen, onOpen: openProfile, onOpenChange: onProfileOpenChange } = useDisclosure();

  const displayName = store.profile?.name?.trim() || "Profile";
  const displaySub = store.profile?.email || store.profile?.phone || maskedPhone || "";
  const dp = store.profile?.dp || undefined;
  const initial = (store.profile?.name?.trim() || "₹").charAt(0).toUpperCase();

  return (
    <>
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
              aria-label="Profile menu"
              className="rounded-full outline-none focus-visible:ring-2 focus-visible:ring-[#EB9323] focus-visible:ring-offset-2 focus-visible:ring-offset-[#FAF7EF]"
            >
              <Avatar
                src={dp}
                name={initial}
                size="sm"
                classNames={{ base: "bg-[#061B68] text-[#FAF7EF] font-bold ring-1 ring-[#EB9323]/50" }}
              />
            </button>
          </DropdownTrigger>
          <DropdownMenu aria-label="Profile Menu">
            <DropdownItem
              key="whoami"
              isReadOnly
              textValue={displayName}
              className="cursor-default opacity-100 data-[hover=true]:bg-transparent"
            >
              <div className="flex items-center gap-2.5 py-0.5">
                <Avatar
                  src={dp}
                  name={initial}
                  size="sm"
                  classNames={{ base: "bg-[#061B68] text-[#FAF7EF] font-bold shrink-0" }}
                />
                <div className="min-w-0">
                  <p className="text-sm font-bold text-[#061B68] truncate">{displayName}</p>
                  {displaySub && (
                    <p className="text-[11px] text-[#061B68]/60 truncate" style={{ fontFamily: "var(--font-mono)" }}>
                      {displaySub}
                    </p>
                  )}
                </div>
              </div>
            </DropdownItem>
            <DropdownItem key="profile" startContent={<User size={16} />} onPress={openProfile}>
              Profile &amp; DP
            </DropdownItem>
            <DropdownItem
              key="logout"
              color="danger"
              className="text-danger"
              startContent={<LogOut size={16} />}
              onPress={onLogout}
            >
              Logout
            </DropdownItem>
          </DropdownMenu>
        </Dropdown>
      </header>

      <ProfileModal isOpen={profileOpen} onOpenChange={onProfileOpenChange} maskedPhone={maskedPhone} />
    </>
  );
}
