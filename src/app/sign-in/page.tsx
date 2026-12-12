"use client";

import { Suspense, useEffect, useMemo, useState } from "react";
import { signInAction } from "./actions";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { ProofPassLogo } from "@/components/shared/proofpass-logo";

function SignInContent() {
  const searchParams = useSearchParams();
  const initialError = useMemo(() => {
    const errorCode = searchParams.get("error");
    if (errorCode === "oauth_callback_failed") return "Unable to complete sign-in. Please try again.";
    if (errorCode === "service_unavailable") return "Authentication service unavailable. Please try again later.";
    if (errorCode === "profile_not_found") return "Profile not found. Please contact support.";
    if (errorCode === "application_rejected") return "Your application has been rejected. Please contact support.";
    if (errorCode === "oauth_unavailable") return "OAuth sign-in is not available in the MongoDB auth mode.";
    return "";
  }, [searchParams]);
  const [error, setError] = useState(initialError);
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  useEffect(() => {
    setError(initialError);
  }, [initialError]);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const formData = new FormData(e.currentTarget);
      const result = await signInAction(formData);

      if (result?.error) {
        setError(result.error);
        setLoading(false);
        return;
      }

      if (result?.redirectTo) {
        window.location.assign(result.redirectTo);
        return;
      }

      setLoading(false);
    } catch (err) {
      if (
        err &&
        typeof err === "object" &&
        "digest" in err &&
        String((err as { digest?: unknown }).digest).startsWith("NEXT_REDIRECT")
      ) {
        return;
      }
      setError("Unable to sign in right now. Please try again.");
      setLoading(false);
    }
  }

  return (
    <main className="min-h-screen flex items-center justify-center p-4">
      <div className="w-full max-w-md animate-fade-in">
        {/* Logo / Brand */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center gap-3 mb-3">
            <ProofPassLogo size={46} className="shrink-0 rounded-full ring-1 ring-[#cdcbca]/25 drop-shadow-[0_0_20px_rgba(239,42,40,0.55)]" />
            <h1 className="font-display text-2xl font-bold uppercase tracking-[0.08em]" style={{ color: "var(--foreground)" }}>
              ProofPass
            </h1>
          </div>
          <p className="font-mono uppercase tracking-[0.18em]" style={{ color: "var(--muted-foreground)", fontSize: "0.75rem" }}>
            Sign in to your account
          </p>
        </div>

        {/* Sign In Card */}
        <div className="glass-card" style={{ padding: "32px" }}>
          <form onSubmit={handleSubmit}>
            {/* Error Alert */}
            {error && (
              <div style={{ background: "rgba(212,21,20,0.12)", border: "1px solid rgba(212,21,20,0.32)", borderRadius: "10px", padding: "12px 16px", marginBottom: "20px", color: "#ff7a79", fontSize: "0.875rem", display: "flex", alignItems: "center", gap: "8px" }}>
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="10"/><line x1="15" y1="9" x2="9" y2="15"/><line x1="9" y1="9" x2="15" y2="15"/></svg>
                {error}
              </div>
            )}

            {/* Email */}
            <div style={{ marginBottom: "20px" }}>
              <label style={{ display: "block", marginBottom: "6px", fontSize: "0.875rem", fontWeight: 500, color: "var(--muted-foreground)" }}>
                Email Address
              </label>
              <input
                type="email"
                name="email"
                required
                className="input-field"
                placeholder="you@example.com"
                autoComplete="email"
              />
            </div>

            {/* Password */}
            <div style={{ marginBottom: "20px" }}>
              <label style={{ display: "block", marginBottom: "6px", fontSize: "0.875rem", fontWeight: 500, color: "var(--muted-foreground)" }}>
                Password
              </label>
              <div style={{ position: "relative" }}>
                <input
                  type={showPassword ? "text" : "password"}
                  name="password"
                  required
                  className="input-field"
                  placeholder="••••••••"
                  autoComplete="current-password"
                  style={{ paddingRight: "44px" }}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  style={{ position: "absolute", right: "12px", top: "50%", transform: "translateY(-50%)", background: "none", border: "none", color: "var(--muted-foreground)", cursor: "pointer", padding: "4px" }}
                >
                  {showPassword ? (
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M17.94 17.94A10.07 10.07 0 0112 20c-7 0-11-8-11-8a18.45 18.45 0 015.06-5.94M9.9 4.24A9.12 9.12 0 0112 4c7 0 11 8 11 8a18.5 18.5 0 01-2.16 3.19m-6.72-1.07a3 3 0 11-4.24-4.24"/><line x1="1" y1="1" x2="23" y2="23"/></svg>
                  ) : (
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>
                  )}
                </button>
              </div>
            </div>

            {/* Remember Me + Forgot Password */}
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "24px" }}>
              <label style={{ display: "flex", alignItems: "center", gap: "8px", fontSize: "0.875rem", color: "var(--muted-foreground)", cursor: "pointer" }}>
                <input type="checkbox" name="remember" style={{ accentColor: "var(--primary)" }} />
                Remember me
              </label>
              <Link href="/forgot-password" style={{ fontSize: "0.875rem", color: "var(--primary-soft)" }}>
                Forgot password?
              </Link>
            </div>

            {/* Submit */}
            <button type="submit" className="btn-primary" disabled={loading} style={{ width: "100%" }}>
              {loading ? (
                <>
                  <svg className="animate-spin" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M21 12a9 9 0 11-6.219-8.56"/></svg>
                  Signing in...
                </>
              ) : (
                "Sign In"
              )}
            </button>
          </form>

          <p style={{ margin: "20px 0 12px", fontSize: "0.8rem", color: "var(--muted-foreground)", textAlign: "center" }}>
            MongoDB mode is using email and password authentication only.
          </p>

          {/* Register Link */}
          <Link href="/register" className="btn-secondary" style={{ width: "100%", textAlign: "center" }}>
            Register as Event Organizer
          </Link>
        </div>

        {/* Admin Link */}
        <div className="text-center" style={{ marginTop: "24px" }}>
          <Link href="/admin/login" style={{ fontSize: "0.8rem", color: "var(--muted-foreground)", opacity: 0.6 }}>
            Admin Access →
          </Link>
        </div>
      </div>
    </main>
  );
}

export default function SignInPage() {
  return (
    <Suspense fallback={null}>
      <SignInContent />
    </Suspense>
  );
}
