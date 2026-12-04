"use client";

import Link from "next/link";
import { Button } from "@heroui/react";
import { Home } from "lucide-react";

export default function NotFound() {
  return (
    <div className="py-24 text-center space-y-4">
      <p className="text-5xl font-bold text-[#EB9323]" style={{ fontFamily: "var(--font-display)" }}>
        404
      </p>
      <h1 className="text-2xl font-semibold text-[#FAF7EF]" style={{ fontFamily: "var(--font-display)" }}>
        Page not found
      </h1>
      <p className="text-sm text-[#FAF7EF]/70">The page you requested does not exist in Track My Rupee.</p>
      <Button
        as={Link}
        href="/"
        color="primary"
        radius="full"
        className="font-semibold text-[#061B68]"
        startContent={<Home size={16} />}
      >
        Back to Dashboard
      </Button>
    </div>
  );
}
