"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ShieldCheck, Search, QrCode, ArrowRight, CheckCircle2, AlertTriangle } from "lucide-react";
import { AppShell } from "@/components/shared/shell";
import { Button } from "@/components/ui/button";
import { QrScanner } from "./qr-scanner";

export default function VerifyPortalPage() {
  const router = useRouter();
  const [token, setToken] = useState("");
  const [showScanner, setShowScanner] = useState(false);

  function handleSearch(e: React.FormEvent) {
    e.preventDefault();
    const cleanToken = token.trim();
    if (cleanToken) {
      router.push(`/verify/${encodeURIComponent(cleanToken)}`);
    }
  }

  return (
    <AppShell>
      <div className="mx-auto max-w-4xl px-4 py-14 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="text-center">
          <div className="inline-flex items-center gap-2 rounded-full border border-[#d41514]/45 bg-[#d41514]/10 px-4 py-1.5 font-mono text-[0.7rem] font-medium uppercase tracking-[0.24em] text-[#cdcbca]">
            <ShieldCheck className="h-3.5 w-3.5 text-[#d41514]" />
            Public Verification Engine
          </div>
          <h1 className="font-display mt-5 text-3xl font-bold uppercase tracking-[0.02em] text-white sm:text-4xl">
            Verify ProofPass <span className="text-[#d41514]">Credentials</span>
          </h1>
          <p className="mt-3 text-base text-[color:var(--muted-foreground)] sm:text-lg">
            Instantly validate cryptographic certificates issued on ProofPass.
          </p>
        </div>

        {/* Search & Scanner Card */}
        <div className="mt-10 rounded-[1.1rem] border border-[#cdcbca]/14 bg-[linear-gradient(180deg,rgba(14,14,14,0.96),rgba(8,8,8,0.99))] p-6 shadow-2xl backdrop-blur-xl sm:p-8">
          <form onSubmit={handleSearch} className="flex flex-col gap-3 sm:flex-row">
            <div className="relative flex-1">
              <Search className="absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-[#cdcbca]/70" />
              <input
                type="text"
                value={token}
                onChange={(e) => setToken(e.target.value)}
                placeholder="Enter Certificate Token, Hash or ID..."
                className="font-mono w-full rounded-full border border-[#cdcbca]/18 bg-[#080808]/90 py-3.5 pl-12 pr-4 text-sm text-white placeholder-[#9d9b99] outline-none transition focus:border-[#d41514] focus:ring-2 focus:ring-[#d41514]/20"
              />
            </div>
            <Button
              type="submit"
              disabled={!token.trim()}
              className="h-[50px] rounded-full bg-[#d41514] px-6 font-mono text-xs font-semibold uppercase tracking-[0.16em] text-white hover:bg-[#ef2a28]"
            >
              Verify Certificate
              <ArrowRight className="ml-2 h-4 w-4" />
            </Button>
          </form>

          <div className="mt-5 flex items-center justify-between border-t border-[#cdcbca]/10 pt-5">
            <span className="text-sm text-[#9d9b99]">Have a physical certificate or badge?</span>
            <Button
              type="button"
              variant="secondary"
              onClick={() => setShowScanner(!showScanner)}
              className="rounded-full border border-[#cdcbca]/22 bg-transparent font-mono text-xs uppercase tracking-[0.14em] text-[#cdcbca] hover:border-[#d41514] hover:text-white"
            >
              <QrCode className="mr-2 h-4 w-4 text-[#d41514]" />
              {showScanner ? "Close QR Scanner" : "Scan QR Code"}
            </Button>
          </div>

          {showScanner && (
            <div className="mt-6 rounded-xl border border-[#cdcbca]/12 bg-[#080808]/80 p-4">
              <QrScanner />
            </div>
          )}
        </div>

        {/* Demo verification options */}
        <div className="mt-10 grid gap-4 sm:grid-cols-2">
          <Link
            href="/verify/active-demo-token"
            className="group flex items-start gap-4 rounded-[1rem] border border-[#cdcbca]/14 bg-[#0e0e0e]/95 p-5 transition hover:border-emerald-400/40 hover:bg-[#121212]"
          >
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-emerald-400/25 bg-emerald-400/10 text-emerald-300">
              <CheckCircle2 className="h-5 w-5" />
            </div>
            <div>
              <h3 className="font-semibold text-white group-hover:text-emerald-300">
                Test Valid Certificate
              </h3>
              <p className="mt-1 text-sm text-[#9d9b99]">
                Inspect a fully verified, cryptographically active demo certificate with metadata.
              </p>
            </div>
          </Link>

          <Link
            href="/verify/revoked-demo-token"
            className="group flex items-start gap-4 rounded-[1rem] border border-[#cdcbca]/14 bg-[#0e0e0e]/95 p-5 transition hover:border-[#d41514]/50 hover:bg-[#121212]"
          >
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-[#d41514]/35 bg-[#d41514]/12 text-[#d41514]">
              <AlertTriangle className="h-5 w-5" />
            </div>
            <div>
              <h3 className="font-semibold text-white group-hover:text-[#d41514]">
                Test Revoked State
              </h3>
              <p className="mt-1 text-sm text-[#9d9b99]">
                Experience how ProofPass detects and flags a compromised or revoked credential.
              </p>
            </div>
          </Link>
        </div>
      </div>
    </AppShell>
  );
}
