"use client";

import Link from "next/link";
import { Card, CardBody } from "@heroui/react";

interface NavCardProps {
  href: string;
  title: string;
  count: number | string;
  sub: string;
}

export default function NavCard({ href, title, count, sub }: NavCardProps) {
  return (
    <Card as={Link} href={href} isPressable isHoverable className="bg-content1 border border-[#EB9323]/25 shadow-lg">
      <CardBody className="p-5">
        <p className="text-3xl font-bold text-[#EB9323]" style={{ fontFamily: "var(--font-display)" }}>
          {count}
        </p>
        <p className="text-lg font-semibold text-[#061B68] mt-1" style={{ fontFamily: "var(--font-display)" }}>
          {title}
        </p>
        <p className="text-xs text-[#061B68]/55 mt-0.5" style={{ fontFamily: "var(--font-mono)" }}>
          {sub}
        </p>
      </CardBody>
    </Card>
  );
}
