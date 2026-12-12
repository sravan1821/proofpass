import Link from "next/link";
import {
  ArrowRight,
  BadgeCheck,
  Layers3,
  ScanSearch,
  Tag,
} from "lucide-react";

import { LandingEventCard } from "@/components/landing-event-card";
import { ProofPassLogo } from "@/components/shared/proofpass-logo";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { QrScanner } from "@/app/verify/qr-scanner";
import { createMongoServerClient } from "@/lib/db/mongo/server";
import { MarketingNavbar } from "@/components/shared/marketing-navbar";

const verifyHref = "/verify";

const categoryColorMap: Record<string, string> = {
  hackathon: "#d41514", workshop: "#cdcbca", seminar: "#e8d48b",
  conference: "#cdcbca", competition: "#ef2a28", webinar: "#b9b7b6", other: "#9d9b99",
};

const categoryGradientMap: Record<string, string> = {
  hackathon: "linear-gradient(135deg, #d41514 0%, #7a0c0b 100%)",
  workshop: "linear-gradient(135deg, #cdcbca 0%, #4a4948 100%)",
  seminar: "linear-gradient(135deg, #d41514 0%, #1a1a1a 100%)",
  conference: "linear-gradient(135deg, #8a8887 0%, #1c1c1c 100%)",
  competition: "linear-gradient(135deg, #ef2a28 0%, #4a0707 100%)",
  webinar: "linear-gradient(135deg, #cdcbca 0%, #d41514 100%)",
  other: "linear-gradient(135deg, #6b6a69 0%, #080808 100%)",
};

const sampleEvents = [
  {
    id: "demo-1",
    slug: "techfest-2026",
    name: "TechFest 2026",
    description: "A premier tech festival featuring hackathons, workshops, and keynotes from industry leaders.",
    category: "Hackathon",
    startDate: "15 Apr 2026 – 16 Apr",
    time: "9:00 AM - 6:00 PM",
    venue: "JNTU Innovation Hub",
    fee: 299,
    org: "CodeCraft Society",
    advantages: ["Networking", "Internship Opportunities", "Free Lunch"],
    gradient: "linear-gradient(135deg, #d41514 0%, #7a0c0b 100%)",
    catColor: "#d41514",
  },
  {
    id: "demo-2",
    slug: "design-thinking-seminar",
    name: "Design Thinking Masterclass",
    description: "Learn human-centered design principles with interactive exercises and real case studies.",
    category: "Seminar",
    startDate: "10 May 2026",
    time: "2:00 PM - 5:00 PM",
    venue: "Creative Arts Building, Room 201",
    fee: 149,
    org: "UX Design Academy",
    advantages: ["Design Toolkit", "Certificate", "Portfolio Review"],
    gradient: "linear-gradient(135deg, #cdcbca 0%, #4a4948 100%)",
    catColor: "#cdcbca",
  },
  {
    id: "demo-3",
    slug: "cloud-computing-webinar",
    name: "Cloud Computing Deep Dive",
    description: "AWS, Azure, and GCP compared. Learn cloud architecture, deployment, and cost optimization.",
    category: "Webinar",
    startDate: "15 May 2026",
    time: "3:00 PM - 5:00 PM",
    venue: "Online (Google Meet)",
    fee: 0,
    org: "CloudTech Foundation",
    advantages: ["Free", "Cloud Credits", "Certificate"],
    gradient: "linear-gradient(135deg, #1a1a1a 0%, #d41514 100%)",
    catColor: "#ef2a28",
  },
];


const steps = [
  {
    num: "01",
    title: "Register & Get Approved",
    desc: "Submit your organization details. Our team verifies and approves your account within 24 hours.",
  },
  {
    num: "02",
    title: "Create Events & Collect Data",
    desc: "Set up your event, build registration forms, and collect participant data - all in one place.",
  },
  {
    num: "03",
    title: "Issue Verified Certificates",
    desc: "Categorize participants, configure templates, and issue tamper-evident certificates with unique QR codes in bulk.",
  },
];

export default async function LandingPage() {
  // Fetch real events from DB
  let displayEvents = sampleEvents;
  let isDemo = true;

  const supabase = await createMongoServerClient();
  if (supabase) {
    // Only fetch approved, published/active events whose end_date (or start_date) >= today
    const todayStr = new Date().toISOString().split("T")[0];
    const { data } = await supabase
      .from("events")
      .select("*, profiles!events_organizer_id_fkey(org_name, full_name)")
      .eq("admin_approval", "approved")
      .in("status", ["published", "active"])
      .gte("end_date", todayStr)
      .order("start_date", { ascending: true });

    // Also auto-mark completed events in the background (fire & forget)
    supabase
      .from("events")
      .update({ status: "completed" })
      .in("status", ["published", "active"])
      .lt("end_date", todayStr)
      .then(() => {});

    if (data && data.length > 0) {
      isDemo = false;
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      displayEvents = (data as any[]).map((evt: any) => {
        const cat = String(evt.category || "other").toLowerCase();
        const startDate = evt.start_date
          ? new Date(String(evt.start_date)).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })
          : "TBA";
        const endDate = evt.end_date && evt.end_date !== evt.start_date
          ? ` – ${new Date(String(evt.end_date)).toLocaleDateString("en-IN", { day: "numeric", month: "short" })}`
          : "";

        // Determine if event is ongoing (started but not ended)
        const now = new Date();
        const evtStart = evt.start_date ? new Date(String(evt.start_date)) : null;
        const evtEnd = evt.end_date ? new Date(String(evt.end_date)) : evtStart;
        const isOngoing = evtStart && evtEnd && evtStart <= now && evtEnd >= now;

        return {
          id: String(evt.id),
          slug: String(evt.slug),
          name: String(evt.name),
          description: String(evt.description || ""),
          category: cat.charAt(0).toUpperCase() + cat.slice(1),
          startDate: `${startDate}${endDate}`,
          time: String(evt.event_time || ""),
          venue: String(evt.venue_details || evt.venue || "Online"),
          fee: Number(evt.registration_fee || 0),
          org: String(evt.org_name_display || evt.profiles?.org_name || evt.profiles?.full_name || "Organizer"),
          advantages: (evt.advantages as string[]) || [],
          gradient: categoryGradientMap[cat] || categoryGradientMap.other,
          catColor: categoryColorMap[cat] || categoryColorMap.other,
          isOngoing: Boolean(isOngoing),
        };
      });
    }
  }

  return (
    <main className="relative overflow-x-hidden">
      <MarketingNavbar />

      <div className="h-24 sm:h-28" />

      {/* ── Hero Section ── */}
      <section className="relative mx-auto max-w-7xl px-5 pb-10 pt-2 sm:px-6 lg:px-8 lg:pb-14">
        <div className="relative grid min-h-[calc(100vh-8.5rem)] items-center gap-8 lg:grid-cols-[1.08fr_0.92fr] lg:gap-4">
          <div className="relative z-10 flex flex-col justify-center">
            {/* Top-left vertical crimson line + 4-line stacked mono label */}
            <div className="animate-hero-reveal flex items-stretch gap-3.5 [animation-delay:60ms] [animation-fill-mode:both]">
              <span className="w-[2px] shrink-0 bg-[#d41514] shadow-[0_0_12px_rgba(212,21,20,0.85)]" />
              <div className="font-mono flex flex-col justify-between text-[0.66rem] uppercase leading-[1.55] tracking-[0.28em] text-[#cdcbca]/85">
                <span>Effort</span>
                <span>Earned</span>
                <span>Merit</span>
                <span>Sealed</span>
              </div>
            </div>

            <h1 className="animate-hero-reveal font-display mt-8 text-[clamp(2.55rem,6.3vw,5.45rem)] font-bold uppercase leading-[0.94] tracking-[0.02em] text-white [animation-delay:140ms] [animation-fill-mode:both]">
              Proof
              <br />
              <span className="text-[#d41514] drop-shadow-[0_0_28px_rgba(212,21,20,0.45)]">Outlives</span>
              <br />
              Applause
            </h1>

            <p className="animate-hero-reveal font-mono mt-7 max-w-md text-[0.76rem] uppercase leading-[1.85] tracking-[0.24em] text-[#cdcbca]/75 [animation-delay:220ms] [animation-fill-mode:both]">
              Unforgeable credentials forged for
              <br />
              every milestone you earn
            </p>

            <div className="animate-hero-reveal mt-9 flex flex-col items-start gap-4 [animation-delay:300ms] [animation-fill-mode:both] sm:flex-row sm:items-center">
              <Link
                href="/register"
                className="hero-cta-pill h-12 px-7 font-mono text-[0.75rem] font-medium uppercase tracking-[0.24em]"
              >
                <span>Explore now</span>
                <ArrowRight className="h-4 w-4 text-[#d41514] transition-transform duration-200 group-hover:translate-x-0.5" />
              </Link>
              <Link
                href={verifyHref}
                className="inline-flex h-12 items-center gap-2.5 rounded-full border border-[#cdcbca]/20 bg-[#080808]/75 px-5 font-mono text-[0.73rem] font-medium uppercase tracking-[0.18em] text-[#cdcbca] transition hover:border-[#cdcbca]/55 hover:text-white"
              >
                <ScanSearch className="h-4 w-4 text-[#d41514]" />
                Verify a certificate
              </Link>
            </div>
          </div>

          {/* Right Hero Cybernetic Centerpiece */}
          <div className="relative flex min-h-[340px] items-center justify-center sm:min-h-[420px] lg:min-h-[540px]">
            <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_56%_46%,rgba(212,21,20,0.28),rgba(212,21,20,0.06)_38%,transparent_66%)]" />
            <div className="hero-orbit-ring h-[310px] w-[310px] sm:h-[410px] sm:w-[410px] lg:h-[500px] lg:w-[500px]" />
            <div className="hero-orbit-ring h-[360px] w-[360px] opacity-35 sm:h-[470px] sm:w-[470px] lg:h-[580px] lg:w-[580px]" />
            <div className="animate-gentle-float relative z-10 flex w-full max-w-[490px] items-center justify-center">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/images/hero-cyber.jpg"
                alt="Futuristic obsidian and crimson cybernetic credential sculpture"
                className="hero-cyber-mask h-auto w-full select-none object-contain mix-blend-lighten drop-shadow-[0_0_50px_rgba(212,21,20,0.22)]"
              />
            </div>
          </div>
        </div>

        <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-2 border-t border-[#cdcbca]/12 pt-5 font-mono text-[0.68rem] uppercase tracking-[0.34em] text-[#cdcbca]/70">
          <span>Issue</span>
          <span className="text-[#d41514]/70">|</span>
          <span>Verify</span>
          <span className="text-[#d41514]/70">|</span>
          <span>Endure</span>
        </div>
      </section>

      {/* ── Events Grid (Static, no auto-scroll) ── */}
      <section id="events" className="w-full pb-14 sm:pb-18 lg:pb-22 scroll-mt-28">
        <div className="mx-auto max-w-3xl px-5 text-center sm:px-6 lg:px-8" style={{ marginBottom: "36px" }}>
          <p className="font-mono text-[0.7rem] font-medium uppercase tracking-[0.32em] text-[#d41514]">Upcoming & Ongoing Events</p>
          <h2 className="font-display mt-3 text-2xl font-bold uppercase tracking-[0.02em] text-white sm:text-3xl">Discover & Register</h2>
          <p className="mt-3 text-sm leading-7 text-[color:var(--muted-foreground)]">
            Browse upcoming events, register as a participant, and collect your verified credentials.
          </p>
        </div>

        {isDemo && (
          <div className="mx-auto max-w-7xl px-5 sm:px-6 lg:px-8" style={{ marginBottom: "20px" }}>
            <div style={{ padding: "12px 20px", borderRadius: "12px", background: "rgba(212,21,20,0.06)", border: "1px solid rgba(205,203,202,0.16)", display: "flex", alignItems: "center", gap: "10px" }}>
              <span>📋</span>
              <p style={{ fontSize: "0.8rem", color: "#cdcbca", margin: 0 }}>
                <strong style={{ color: "#ffffff" }}>Sample events</strong> — Create events from the organizer dashboard to see your real events here.
              </p>
            </div>
          </div>
        )}

        <div className="mx-auto max-w-7xl px-5 sm:px-6 lg:px-8">
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(340px, 1fr))", gap: "24px" }}>
            {displayEvents.map((event) => (
              <LandingEventCard key={event.id} event={event} isDemo={isDemo} />
            ))}
          </div>
        </div>

        <div className="mt-8 flex justify-center">
          <Link
            href="/events"
            className={cn(buttonVariants({ variant: "secondary", size: "lg" }), "rounded-full border-[#cdcbca]/25 bg-transparent px-8 font-mono text-xs uppercase tracking-[0.2em]")}
          >
            <Tag className="h-4 w-4 text-[#d41514]" />
            View All Events
          </Link>
        </div>
      </section>

      {/* ── How It Works ── */}
      <section className="mx-auto max-w-7xl px-5 py-14 sm:px-6 lg:px-8 lg:py-18">
        <div className="grid gap-6 lg:grid-cols-[1.05fr_0.95fr]">
          <div className="rounded-[1.1rem] border border-[#cdcbca]/14 bg-[linear-gradient(180deg,rgba(14,14,14,0.96),rgba(8,8,8,0.99))] p-6 sm:p-8">
            <div className="flex items-center justify-between">
              <div>
                <p className="font-mono text-[0.7rem] uppercase tracking-[0.32em] text-[#d41514]">How It Works</p>
                <h2 className="font-display mt-3 text-2xl font-bold uppercase tracking-[0.01em] text-white sm:text-3xl">Three Steps to Verified Credentials</h2>
              </div>
              <Layers3 className="hidden h-6 w-6 text-[#d41514] sm:block" />
            </div>

            <div className="mt-8 space-y-4">
              {steps.map((step) => (
                <article key={step.num} className="rounded-[0.85rem] border border-[#cdcbca]/12 bg-white/[0.02] p-5 transition hover:border-[#d41514]/35">
                  <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
                    <div className="inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-full border border-[#d41514]/45 bg-[#d41514]/12 font-display text-sm font-semibold text-[#d41514]">
                      {step.num}
                    </div>
                    <div>
                      <h3 className="text-lg font-semibold text-white">{step.title}</h3>
                      <p className="mt-2 text-sm leading-7 text-[color:var(--muted-foreground)]">{step.desc}</p>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          </div>

          <div className="rounded-[1.1rem] border border-[#d41514]/30 bg-[linear-gradient(180deg,rgba(78,10,10,0.68),rgba(8,8,8,0.98))] p-6 sm:p-8">
            <p className="font-mono text-[0.7rem] uppercase tracking-[0.32em] text-[#cdcbca]">Trust System</p>
            <h3 className="font-display mt-3 text-2xl font-bold uppercase tracking-[0.01em] text-white sm:text-3xl">Curated approval before issuance.</h3>
            <p className="mt-4 text-sm leading-7 text-[#cdcbca]/80">
              Every organizer is vetted and approved before they can issue certificates. No unverified issuers, no credential fraud.
            </p>

            <div className="mt-8 rounded-[0.85rem] border border-[#cdcbca]/14 bg-[#080808]/65 p-5">
              <div className="flex items-center justify-between">
                <span className="text-sm font-medium text-white">Organizer approval</span>
                <span className="rounded-full border border-emerald-300/20 bg-emerald-400/10 px-3 py-1 text-xs font-medium text-emerald-100">
                  Approved
                </span>
              </div>
              <div className="mt-6 space-y-3">
                {["Organization details submitted", "Identity reviewed", "Issuance privileges enabled"].map((item) => (
                  <div key={item} className="flex items-center gap-3 rounded-[0.65rem] border border-[#cdcbca]/10 bg-white/[0.03] px-4 py-3">
                    <BadgeCheck className="h-4 w-4 text-emerald-300" />
                    <span className="text-sm text-white/88">{item}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── Verify Certificate ── */}
      <section className="mx-auto max-w-7xl px-5 py-14 sm:px-6 lg:px-8 lg:py-18">
        <div className="grid gap-6 rounded-[1.1rem] border border-[#cdcbca]/14 bg-[linear-gradient(180deg,rgba(14,14,14,0.96),rgba(8,8,8,0.99))] p-6 sm:p-8 lg:grid-cols-[0.95fr_1.05fr]">
          <div>
            <p className="font-mono text-[0.7rem] uppercase tracking-[0.32em] text-[#d41514]">Instant Verification</p>
            <h2 className="font-display mt-3 text-2xl font-bold uppercase tracking-[0.01em] text-white sm:text-3xl">Verify Any Certificate in Seconds</h2>
            <p className="mt-4 text-sm leading-7 text-[color:var(--muted-foreground)]">
              Scan the QR code on any ProofPass certificate or enter the Certificate ID to instantly check its authenticity. No login required.
            </p>

            <div className="mt-8 rounded-[0.85rem] border border-[#cdcbca]/12 bg-white/[0.02] p-4">
              <label className="font-mono text-[0.68rem] uppercase tracking-[0.22em] text-[#cdcbca]/80">
                Certificate ID
              </label>
              <div className="mt-3 flex flex-col gap-3 sm:flex-row">
                <input
                  type="text"
                  readOnly
                  value="PP-2025-TF-00001"
                  suppressHydrationWarning
                  className="font-mono h-12 flex-1 rounded-full border border-[#cdcbca]/16 bg-[#080808]/90 px-5 text-sm text-[#cdcbca] outline-none"
                />
                <Link href={verifyHref} className={cn(buttonVariants(), "h-12 rounded-full px-6 font-mono text-xs uppercase tracking-[0.18em]")}>
                  Verify
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-[0.72fr_1.28fr]">
            <div className="rounded-[0.85rem] border border-[#cdcbca]/12 bg-white/[0.02] p-5">
              <p className="font-mono text-[0.68rem] uppercase tracking-[0.22em] text-[#cdcbca]/80">
                QR Scanner
              </p>
              <div className="mt-4">
                <QrScanner />
              </div>
            </div>

            <div className="rounded-[0.85rem] border border-[#cdcbca]/12 bg-white/[0.02] p-5">
              <div className="flex items-center justify-between">
                <p className="font-mono text-[0.68rem] uppercase tracking-[0.22em] text-[#cdcbca]/80">
                  Verification Result
                </p>
                <span className="rounded-full border border-emerald-300/20 bg-emerald-400/10 px-3 py-1 text-xs font-medium text-emerald-100">
                  Authentic
                </span>
              </div>
              <div className="mt-5 space-y-3">
                {["Unique ID matched", "Issuer approved", "Certificate status active", "QR validation completed"].map((item) => (
                  <div key={item} className="flex items-center justify-between rounded-[0.65rem] border border-[#cdcbca]/10 bg-[#080808]/65 px-4 py-3">
                    <span className="text-sm text-white/88">{item}</span>
                    <BadgeCheck className="h-4 w-4 text-emerald-300" />
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── CTA ── */}
      <section className="mx-auto max-w-7xl px-5 py-16 sm:px-6 lg:px-8 lg:py-22">
        <div className="rounded-[1.2rem] border border-[#d41514]/30 bg-[linear-gradient(180deg,rgba(72,9,9,0.72),rgba(8,8,8,0.98))] px-6 py-14 text-center sm:px-10">
          <p className="font-mono text-[0.7rem] uppercase tracking-[0.32em] text-[#cdcbca]">Launch Your Credential Flow</p>
          <h2 className="font-display mt-4 text-3xl font-bold uppercase tracking-[0.01em] text-white sm:text-5xl">
            Ready to Issue Trusted Credentials?
          </h2>
          <p className="mx-auto mt-5 max-w-2xl text-base leading-8 text-[color:var(--muted-foreground)]">
            Join the platform that makes every certificate verifiable and every achievement distinguishable.
          </p>
          <div className="mt-8 flex flex-col justify-center gap-4 sm:flex-row">
            <Link href="/register" className={cn(buttonVariants({ size: "lg" }), "rounded-full px-8 font-mono text-xs uppercase tracking-[0.18em]")}>
              Register Your Organization
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link href="/dashboard/certificates/new" className={cn(buttonVariants({ variant: "secondary", size: "lg" }), "rounded-full px-8 font-mono text-xs uppercase tracking-[0.18em]")}>
              Issue Certificate
            </Link>
          </div>
        </div>
      </section>

      {/* ── Footer ── */}
      <footer className="border-t border-[#cdcbca]/10">
        <div className="mx-auto flex max-w-7xl flex-col gap-6 px-5 py-8 text-sm text-[color:var(--muted-foreground)] sm:px-6 lg:flex-row lg:items-center lg:justify-between lg:px-8">
          <div className="flex items-center gap-3.5">
            <ProofPassLogo size={44} className="shrink-0 rounded-full ring-1 ring-[#cdcbca]/25 drop-shadow-[0_0_20px_rgba(239,42,40,0.55)]" />
            <div>
              <p className="font-display text-[0.68rem] uppercase tracking-[0.28em] text-[#e2e0df]">ProofPass</p>
              <p className="text-sm font-semibold text-white">Where Merit Becomes Proof</p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-5">
            <Link href="/sign-in" className="transition hover:text-white">
              Sign In
            </Link>
            <Link href="/register" className="transition hover:text-white">
              Register
            </Link>
            <Link href={verifyHref} className="transition hover:text-white">
              Verify
            </Link>
            <Link href="/admin/login" className="transition hover:text-white">
              Admin
            </Link>
          </div>

          <p>© {new Date().getFullYear()} ProofPass. All rights reserved.</p>
        </div>
      </footer>
    </main>
  );
}
