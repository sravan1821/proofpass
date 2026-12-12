"use client";

import { useState } from "react";
import Link from "next/link";
import { Menu, X, ArrowRight, Sparkles } from "lucide-react";
import { ProofPassLogo } from "@/components/shared/proofpass-logo";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const navItems = [
  { href: "/", label: "Home" },
  { href: "/#events", label: "Events" },
  { href: "/verify", label: "Verify" },
];

export function MarketingNavbar() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  return (
    <header className="fixed inset-x-0 top-0 z-50 px-4 pt-4 sm:px-6 lg:px-8">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 rounded-full border border-[#cdcbca]/14 bg-[#080808]/86 px-4 py-2.5 shadow-[0_18px_50px_rgba(0,0,0,0.55)] backdrop-blur-xl sm:px-5">
        <Link href="/" className="flex items-center gap-3.5 group">
          <ProofPassLogo size={44} className="shrink-0 rounded-full ring-1 ring-[#cdcbca]/25 drop-shadow-[0_0_20px_rgba(239,42,40,0.55)] transition-transform duration-200 group-hover:scale-105" />
          <div>
            <p className="font-display text-[0.66rem] font-semibold uppercase tracking-[0.28em] text-[#e2e0df]">ProofPass</p>
            <p className="text-[0.82rem] font-semibold tracking-[-0.01em] text-white sm:text-[0.9rem]">Where Merit Becomes Proof</p>
          </div>
        </Link>

        <nav className="hidden items-center gap-8 font-mono text-[0.78rem] uppercase tracking-[0.2em] text-[#cdcbca]/80 lg:flex">
          {navItems.map((item) => (
            <Link key={item.href} href={item.href} className="transition hover:text-white">
              {item.label}
            </Link>
          ))}
        </nav>

        <div className="flex items-center gap-2 sm:gap-3">
          <Link
            href="/sign-in"
            className="inline-flex h-9 items-center justify-center rounded-full border border-[#cdcbca]/22 bg-transparent px-3.5 font-mono text-[0.74rem] font-medium uppercase tracking-[0.14em] text-[#cdcbca] transition hover:border-[#cdcbca] hover:bg-white/5 hover:text-white sm:h-10 sm:px-4"
          >
            Sign In
          </Link>

          <Link
            href="/register"
            className={cn(
              buttonVariants({ size: "sm" }),
              "hidden h-9 rounded-full border border-[#d41514]/50 bg-[#d41514] px-4 font-mono text-[0.74rem] uppercase tracking-[0.16em] shadow-[0_10px_24px_rgba(212,21,20,0.35)] hover:bg-[#ef2a28] sm:inline-flex sm:h-10 sm:px-5",
            )}
          >
            Get Started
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
        <div className="mx-auto mt-2 max-w-[1180px] animate-fade-in rounded-2xl border border-[#cdcbca]/12 bg-[#080808]/95 p-4 shadow-2xl backdrop-blur-2xl lg:hidden">
          <div className="flex flex-col gap-2">
            {navItems.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileMenuOpen(false)}
                className="flex items-center justify-between rounded-xl px-4 py-2.5 text-sm font-medium text-[#cdcbca] hover:bg-white/5"
              >
                {item.label}
                <ArrowRight className="h-4 w-4 text-[#9d9b99]" />
              </Link>
            ))}

            <div className="my-2 border-t border-[#cdcbca]/10" />

            <Link
              href="/sign-in"
              onClick={() => setMobileMenuOpen(false)}
              className="flex items-center justify-center rounded-xl border border-[#cdcbca]/16 bg-white/5 py-2.5 text-sm font-medium text-white hover:bg-white/10"
            >
              Sign In to Account
            </Link>

            <Link
              href="/register"
              onClick={() => setMobileMenuOpen(false)}
              className="flex items-center justify-center gap-2 rounded-xl bg-[#d41514] py-2.5 text-sm font-medium text-white shadow-lg"
            >
              <Sparkles className="h-4 w-4" />
              Get Started as Organizer
            </Link>
          </div>
        </div>
      )}
    </header>
  );
}
