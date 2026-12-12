"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowRight, Menu, X } from "lucide-react";

import { ProofPassLogo } from "@/components/shared/proofpass-logo";
import { Button } from "@/components/ui/button";

const navItems = [
  { href: "/", label: "Home" },
  { href: "/dashboard", label: "Dashboard" },
  { href: "/dashboard/certificates/new", label: "Issue" },
  { href: "/verify", label: "Verify" },
];

export function Navbar() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  return (
    <header className="sticky top-0 z-40 border-b border-[#cdcbca]/10 bg-[#080808]/88 backdrop-blur-2xl">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-5 px-4 py-3.5 sm:px-6 lg:px-8">
        <Link href="/" className="flex items-center gap-3.5 group">
          <ProofPassLogo size={44} className="shrink-0 rounded-full ring-1 ring-[#cdcbca]/25 drop-shadow-[0_0_20px_rgba(239,42,40,0.55)] transition-transform duration-200 group-hover:scale-105" />
          <div>
            <div className="font-display text-[10px] uppercase tracking-[0.34em] text-[#e2e0df]">ProofPass</div>
            <div className="text-sm font-semibold tracking-[-0.02em] text-white sm:text-base">Where Merit Becomes Proof</div>
          </div>
        </Link>

        <nav className="hidden items-center gap-8 font-mono text-xs uppercase tracking-[0.2em] text-[#cdcbca]/80 lg:flex">
          {navItems.map((item) => (
            <Link key={item.href} href={item.href} className="transition hover:text-white">
              {item.label}
            </Link>
          ))}
        </nav>

        <div className="flex items-center gap-2 sm:gap-3">
          <Link
            href="/sign-in"
            className="inline-flex h-9 items-center justify-center rounded-full border border-[#cdcbca]/22 bg-transparent px-3.5 font-mono text-xs font-medium uppercase tracking-[0.14em] text-[#cdcbca] transition hover:border-[#cdcbca] hover:bg-white/5 hover:text-white sm:px-4"
          >
            Sign In
          </Link>

          <Link href="/dashboard/certificates/new" className="hidden sm:inline-flex">
            <Button size="sm" className="h-9 rounded-full px-4 font-mono text-xs uppercase tracking-[0.14em]">
              Issue Certificate
              <ArrowRight className="h-3.5 w-3.5" />
            </Button>
          </Link>

          <button
            type="button"
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="flex h-9 w-9 items-center justify-center rounded-full border border-[#cdcbca]/16 bg-white/5 text-white transition hover:bg-white/10 lg:hidden"
            aria-label="Toggle navigation menu"
          >
            {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {mobileMenuOpen && (
        <div className="border-t border-[#cdcbca]/10 bg-[#080808]/95 px-4 py-4 backdrop-blur-xl lg:hidden">
          <div className="flex flex-col gap-2">
            {navItems.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileMenuOpen(false)}
                className="flex items-center justify-between rounded-lg px-3 py-2 text-sm font-medium text-[#cdcbca] hover:bg-white/5"
              >
                {item.label}
                <ArrowRight className="h-4 w-4 text-[#9d9b99]" />
              </Link>
            ))}

            <div className="my-1 border-t border-[#cdcbca]/10" />

            <Link
              href="/dashboard/certificates/new"
              onClick={() => setMobileMenuOpen(false)}
              className="flex items-center justify-center gap-2 rounded-full bg-[#d41514] py-2.5 text-sm font-medium text-white hover:bg-[#b31211] sm:hidden"
            >
              Issue Certificate
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      )}
    </header>
  );
}
