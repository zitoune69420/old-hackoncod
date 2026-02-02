"use client";

import Link from "next/link";
import { useSound } from "@/hooks/use-sound";

interface SidebarHeaderLinkProps {
  href: string;
  children: React.ReactNode;
  className?: string;
}

export function SidebarHeaderLink({ href, children, className }: SidebarHeaderLinkProps) {
  const playSound = useSound();
  return (
    <Link href={href} onClick={() => playSound("click")} className={className}>
      {children}
    </Link>
  );
}
