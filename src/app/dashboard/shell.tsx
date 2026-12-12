"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ChevronLeft, Award, CalendarDays, Home, History, Settings, Menu, X } from "lucide-react";
import { ProofPassLogo } from "@/components/shared/proofpass-logo";
import { signOutAction } from "../sign-in/actions";

const NAV_ITEMS = [
  { label: "Home", href: "/dashboard", icon: Home },
  { label: "Events", href: "/dashboard/events", icon: CalendarDays },
  { label: "Certificates", href: "/dashboard/certificates", icon: Award },
  { label: "History", href: "/dashboard/history", icon: History },
  { label: "Settings", href: "/dashboard/settings", icon: Settings },
];

export function DashboardShell({
  user,
  children,
}: {
  user: { fullName: string; orgName: string | null };
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  const sidebarWidth = collapsed ? 74 : 248;
  const initials = (user?.fullName || "User")
    .split(" ")
    .filter(Boolean)
    .map((part) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase() || "U";

  return (
    <div className="min-h-screen">
      {/* Mobile Top Header */}
      <header className="sticky top-0 z-30 flex items-center justify-between border-b border-white/8 bg-[color:var(--surface-2)]/90 px-4 py-3 backdrop-blur-xl md:hidden">
        <div className="flex items-center gap-2.5">
          <ProofPassLogo size={28} className="shrink-0" />
          <span className="font-display font-semibold uppercase tracking-[0.12em] text-lg text-white">ProofPass</span>
        </div>
        <div className="flex items-center gap-3">
          <div className="dashboard-user-avatar !h-8 !w-8 !text-xs">{initials}</div>
          <button
            type="button"
            onClick={() => setMobileOpen(!mobileOpen)}
            className="flex h-9 w-9 items-center justify-center rounded-lg border border-white/10 bg-white/5 text-white"
            aria-label="Toggle navigation"
          >
            {mobileOpen ? <X size={18} /> : <Menu size={18} />}
          </button>
        </div>
      </header>

      {/* Mobile Backdrop */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/60 backdrop-blur-sm md:hidden"
          onClick={() => setMobileOpen(false)}
        />
      )}

      {/* Sidebar (Desktop + Mobile Drawer) */}
      <aside
        className={`dashboard-sidebar fixed top-0 bottom-0 z-50 flex flex-col transition-all duration-200 ${
          mobileOpen ? "left-0 w-64 shadow-2xl" : "-left-64 md:left-0"
        }`}
        style={{
          width: mobileOpen ? "260px" : undefined,
        }}
      >
        <div className="border-b border-white/6 p-4">
          <div className="flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => {
                if (collapsed) setCollapsed(false);
              }}
              className="flex items-center gap-2.5 bg-transparent text-left text-inherit"
            >
              <ProofPassLogo size={30} className="shrink-0" />
              {(!collapsed || mobileOpen) && (
                <span className="font-display text-xl font-semibold uppercase tracking-[0.12em] text-white">ProofPass</span>
              )}
            </button>

            {/* Close / Collapse toggles */}
            {mobileOpen ? (
              <button
                type="button"
                onClick={() => setMobileOpen(false)}
                className="dashboard-sidebar-toggle md:hidden"
                aria-label="Close menu"
              >
                <X size={16} />
              </button>
            ) : !collapsed ? (
              <button
                type="button"
                onClick={() => setCollapsed(true)}
                className="dashboard-sidebar-toggle hidden md:flex"
                aria-label="Collapse sidebar"
              >
                <ChevronLeft size={16} />
              </button>
            ) : null}
          </div>
        </div>

        {/* Navigation Items */}
        <nav className="flex-1 overflow-y-auto p-2.5 space-y-1">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = item.href === "/dashboard" ? pathname === "/dashboard" : pathname.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                className={`dashboard-nav-item${isActive ? " dashboard-nav-item-active" : ""}`}
                style={{
                  justifyContent: collapsed && !mobileOpen ? "center" : "flex-start",
                  padding: collapsed && !mobileOpen ? "11px 0" : "11px 14px",
                }}
                title={collapsed && !mobileOpen ? item.label : undefined}
              >
                <Icon size={18} />
                {(!collapsed || mobileOpen) && (
                  <span className="text-[0.95rem] font-medium">{item.label}</span>
                )}
              </Link>
            );
          })}
        </nav>

        {/* User Account Info & Sign Out */}
        <div className="border-t border-white/6 p-3">
          <div
            className="dashboard-account-panel"
            style={{
              justifyContent: collapsed && !mobileOpen ? "center" : "flex-start",
              padding: collapsed && !mobileOpen ? "10px 0" : "12px",
            }}
          >
            <div className="dashboard-user-avatar">{initials}</div>
            {(!collapsed || mobileOpen) && (
              <div className="overflow-hidden">
                <p className="truncate text-xs font-semibold text-white">{user?.fullName || "Organizer"}</p>
                <p className="truncate text-[11px] text-[color:var(--muted-foreground)]">
                  {user?.orgName || "Organizer"}
                </p>
              </div>
            )}
          </div>

          {(!collapsed || mobileOpen) && (
            <form action={signOutAction} className="mt-2.5">
              <button type="submit" className="dashboard-signout-button w-full py-2 text-xs font-medium">
                Sign Out
              </button>
            </form>
          )}
        </div>
      </aside>

      {/* Main Content Area */}
      <main
        className="transition-all duration-200 ml-0"
        style={{
          marginLeft: undefined,
        }}
      >
        <div
          className={`p-4 sm:p-6 lg:p-8 transition-all duration-200 ${
            collapsed ? "md:ml-[74px]" : "md:ml-[248px]"
          } ml-0`}
        >
          {children}
        </div>
      </main>
    </div>
  );
}
