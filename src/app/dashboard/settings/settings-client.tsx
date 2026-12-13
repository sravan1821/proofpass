"use client";

import { useRef, useState } from "react";
import { Mail, Send, ShieldCheck, Sparkles } from "lucide-react";
import { saveOrganizerSmtpSettingsAction, testOrganizerSmtpSettingsAction } from "./actions";

type SmtpProvider = "google" | "outlook" | "custom";

function detectInitialProvider(profile: Record<string, unknown> | null): SmtpProvider {
  const saved = String(profile?.smtp_provider || "").toLowerCase();
  if (saved === "google" || saved === "outlook" || saved === "custom") {
    return saved;
  }
  const host = String(profile?.smtp_host || "").toLowerCase();
  if (!host || host.includes("gmail") || host.includes("google")) {
    return "google";
  }
  if (host.includes("office365") || host.includes("outlook")) {
    return "outlook";
  }
  return "custom";
}

export function SettingsClient({ profile }: { profile: Record<string, unknown> | null }) {
  const formRef = useRef<HTMLFormElement | null>(null);
  const initialProvider = detectInitialProvider(profile);
  const [provider, setProvider] = useState<SmtpProvider>(initialProvider);
  const [enabled, setEnabled] = useState<boolean>(Boolean(profile?.smtp_enabled));
  const [host, setHost] = useState<string>(
    String(profile?.smtp_host || (initialProvider === "google" ? "smtp.gmail.com" : initialProvider === "outlook" ? "smtp.office365.com" : "")),
  );
  const [port, setPort] = useState<string>(
    String(profile?.smtp_port || (initialProvider === "google" ? 465 : 587)),
  );
  const [secure, setSecure] = useState<boolean>(
    profile?.smtp_secure !== undefined ? Boolean(profile.smtp_secure) : initialProvider === "google",
  );
  const [username, setUsername] = useState<string>(String(profile?.smtp_username || ""));
  const [fromEmail, setFromEmail] = useState<string>(String(profile?.smtp_from_email || ""));
  const [autoAiEmails, setAutoAiEmails] = useState<boolean>(
    profile?.smtp_auto_ai_emails !== undefined ? Boolean(profile.smtp_auto_ai_emails) : true,
  );
  const [saving, setSaving] = useState(false);
  const [testingMode, setTestingMode] = useState<"verify" | "email" | null>(null);
  const [message, setMessage] = useState("");

  function selectProvider(nextProvider: SmtpProvider) {
    setProvider(nextProvider);
    if (nextProvider === "google") {
      setHost("smtp.gmail.com");
      setPort("465");
      setSecure(true);
      if (!fromEmail && username) {
        setFromEmail(username);
      }
    } else if (nextProvider === "outlook") {
      setHost("smtp.office365.com");
      setPort("587");
      setSecure(false);
    } else if (host === "smtp.gmail.com" || host === "smtp.office365.com") {
      setHost("");
      setPort("587");
      setSecure(false);
    }
  }

  function handlePortChange(nextPort: string) {
    setPort(nextPort);
    const numeric = Number(nextPort);
    if (numeric === 465) {
      setSecure(true);
    } else if (numeric === 587 || numeric === 25) {
      setSecure(false);
    }
  }

  function handleUsernameChange(nextUsername: string) {
    const previous = username;
    setUsername(nextUsername);
    if (provider === "google" && (!fromEmail || fromEmail === previous)) {
      setFromEmail(nextUsername);
    }
  }

  async function handleSave(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setMessage("");
    const result = await saveOrganizerSmtpSettingsAction(new FormData(event.currentTarget));
    setSaving(false);
    setMessage(result?.error || "SMTP settings saved.");
  }

  async function handleTest(sendTestEmail = false) {
    setTestingMode(sendTestEmail ? "email" : "verify");
    setMessage("");
    if (formRef.current) {
      const saveResult = await saveOrganizerSmtpSettingsAction(new FormData(formRef.current));
      if (saveResult?.error) {
        setTestingMode(null);
        setMessage(saveResult.error);
        return;
      }
    }
    const result = await testOrganizerSmtpSettingsAction(sendTestEmail);
    setTestingMode(null);
    if (result?.error) {
      setMessage(result.error);
      return;
    }
    setMessage(
      sendTestEmail
        ? `Verification test email sent to ${result?.testedRecipient || "your inbox"}.`
        : "SMTP connection verified.",
    );
  }

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "24px", maxWidth: "920px" }}>
      <div>
        <h1 className="font-display text-2xl font-bold uppercase tracking-[0.02em] mb-2">Settings</h1>
        <p style={{ color: "var(--muted-foreground)" }}>Manage your organization profile, branding, and outbound mail delivery.</p>
      </div>

      <div className="glass-card" style={{ padding: "24px" }}>
        <h2 className="font-bold mb-4">Organization Profile</h2>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "16px" }}>
          <div>
            <p style={{ fontSize: "0.75rem", color: "var(--muted-foreground)", textTransform: "uppercase", letterSpacing: "0.05em", marginBottom: "4px" }}>Organization Name</p>
            <p className="font-semibold">{String(profile?.org_name || "—")}</p>
          </div>
          <div>
            <p style={{ fontSize: "0.75rem", color: "var(--muted-foreground)", textTransform: "uppercase", letterSpacing: "0.05em", marginBottom: "4px" }}>Type</p>
            <p>{String(profile?.org_type || "—")}</p>
          </div>
          <div>
            <p style={{ fontSize: "0.75rem", color: "var(--muted-foreground)", textTransform: "uppercase", letterSpacing: "0.05em", marginBottom: "4px" }}>Website</p>
            <p>{String(profile?.org_website || "—")}</p>
          </div>
          <div>
            <p style={{ fontSize: "0.75rem", color: "var(--muted-foreground)", textTransform: "uppercase", letterSpacing: "0.05em", marginBottom: "4px" }}>Location</p>
            <p>{[profile?.city, profile?.state, profile?.country].filter(Boolean).join(", ") || "—"}</p>
          </div>
        </div>
      </div>

      <div className="glass-card" style={{ padding: "24px" }}>
        <div className="inline-flex items-center gap-2" style={{ marginBottom: "10px", color: "var(--primary-soft)" }}>
          <Mail size={18} />
          <h2 className="font-bold" style={{ margin: 0 }}>Organizer SMTP & Google AI Mail</h2>
        </div>
        <p style={{ color: "var(--muted-foreground)", marginBottom: "20px", lineHeight: 1.6 }}>
          Connect Google / Gmail SMTP or your custom mailbox so registration confirmations, certificate deliveries, and Google AI-generated event updates go out seamlessly from your organization.
        </p>

        <form ref={formRef} onSubmit={handleSave}>
          <input type="hidden" name="smtpProvider" value={provider} />

          <div style={{ marginBottom: "18px" }}>
            <label style={{ display: "block", marginBottom: "8px", fontSize: "0.82rem", color: "var(--muted-foreground)", textTransform: "uppercase", letterSpacing: "0.08em" }}>
              SMTP Provider Preset
            </label>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(170px, 1fr))", gap: "10px" }}>
              {[
                { id: "google" as const, title: "Google / Gmail", hint: "smtp.gmail.com · Port 465 / 587" },
                { id: "outlook" as const, title: "Outlook / M365", hint: "smtp.office365.com · Port 587" },
                { id: "custom" as const, title: "Custom SMTP", hint: "Any third-party mail relay" },
              ].map((option) => {
                const active = provider === option.id;
                return (
                  <button
                    key={option.id}
                    type="button"
                    onClick={() => selectProvider(option.id)}
                    style={{
                      textAlign: "left",
                      padding: "12px 14px",
                      borderRadius: "10px",
                      border: active ? "1px solid #D41514" : "1px solid rgba(205, 203, 202, 0.16)",
                      background: active ? "rgba(212, 21, 20, 0.12)" : "rgba(255, 255, 255, 0.02)",
                      color: "#CDCBCA",
                      cursor: "pointer",
                      transition: "all 0.2s ease",
                    }}
                  >
                    <div style={{ fontWeight: 700, fontSize: "0.9rem", color: active ? "#FFFFFF" : "#CDCBCA" }}>
                      {option.title}
                    </div>
                    <div style={{ fontSize: "0.75rem", color: active ? "rgba(255, 255, 255, 0.78)" : "rgba(205, 203, 202, 0.58)", marginTop: "3px" }}>
                      {option.hint}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {provider === "google" ? (
            <div
              style={{
                marginBottom: "18px",
                padding: "12px 14px",
                borderRadius: "10px",
                border: "1px solid rgba(212, 21, 20, 0.35)",
                background: "rgba(212, 21, 20, 0.07)",
                fontSize: "0.84rem",
                lineHeight: 1.55,
                color: "rgba(205, 203, 202, 0.9)",
              }}
            >
              <strong style={{ color: "#FFFFFF" }}>Google / Gmail App Password Guide:</strong> Enable 2-Step Verification in your Google Account, create a 16-character{" "}
              <span style={{ color: "#FFFFFF", fontWeight: 600 }}>App Password</span> under Security, and paste it into SMTP Password below (spaces are stripped automatically). Use Port{" "}
              <span style={{ color: "#FFFFFF", fontWeight: 600 }}>465 (SSL)</span> or <span style={{ color: "#FFFFFF", fontWeight: 600 }}>587 (STARTTLS)</span>.
            </div>
          ) : null}

          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "16px", marginBottom: "16px" }}>
            <label style={{ display: "flex", alignItems: "center", gap: "8px", fontSize: "0.9rem" }}>
              <input
                type="checkbox"
                name="smtpEnabled"
                checked={enabled}
                onChange={(e) => setEnabled(e.target.checked)}
              />
              Enable SMTP delivery
            </label>
            <label style={{ display: "flex", alignItems: "center", gap: "8px", fontSize: "0.9rem" }}>
              <input
                type="checkbox"
                name="smtpSecure"
                checked={secure}
                onChange={(e) => setSecure(e.target.checked)}
              />
              Use SSL/TLS connection (recommended for Port 465)
            </label>
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "1fr 180px", gap: "16px", marginBottom: "16px" }}>
            <div>
              <label style={{ display: "block", marginBottom: "6px", fontSize: "0.85rem", color: "var(--muted-foreground)" }}>SMTP Host</label>
              <input
                name="smtpHost"
                className="input-field"
                value={host}
                onChange={(e) => setHost(e.target.value)}
                placeholder="smtp.gmail.com"
              />
            </div>
            <div>
              <label style={{ display: "block", marginBottom: "6px", fontSize: "0.85rem", color: "var(--muted-foreground)" }}>
                Port {provider === "google" ? "(465 SSL / 587)" : ""}
              </label>
              <input
                name="smtpPort"
                type="number"
                className="input-field"
                value={port}
                onChange={(e) => handlePortChange(e.target.value)}
              />
            </div>
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "16px", marginBottom: "16px" }}>
            <div>
              <label style={{ display: "block", marginBottom: "6px", fontSize: "0.85rem", color: "var(--muted-foreground)" }}>
                {provider === "google" ? "Gmail Address (SMTP Username)" : "SMTP Username"}
              </label>
              <input
                name="smtpUsername"
                className="input-field"
                value={username}
                onChange={(e) => handleUsernameChange(e.target.value)}
                placeholder={provider === "google" ? "yourname@gmail.com" : "mailer@yourorg.com"}
              />
            </div>
            <div>
              <label style={{ display: "block", marginBottom: "6px", fontSize: "0.85rem", color: "var(--muted-foreground)" }}>
                {provider === "google" ? "Google App Password" : "SMTP Password"}
              </label>
              <input
                name="smtpPassword"
                type="password"
                className="input-field"
                placeholder={
                  profile?.smtp_has_saved_password || profile?.smtp_password
                    ? "Saved password (leave blank to keep)"
                    : provider === "google"
                      ? "16-character Google App Password"
                      : "App password or mailbox password"
                }
              />
            </div>
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "16px", marginBottom: "16px" }}>
            <div>
              <label style={{ display: "block", marginBottom: "6px", fontSize: "0.85rem", color: "var(--muted-foreground)" }}>From Name</label>
              <input name="smtpFromName" className="input-field" defaultValue={String(profile?.smtp_from_name || profile?.org_name || "")} placeholder="ProofPass Labs" />
            </div>
            <div>
              <label style={{ display: "block", marginBottom: "6px", fontSize: "0.85rem", color: "var(--muted-foreground)" }}>From Email</label>
              <input
                name="smtpFromEmail"
                type="email"
                className="input-field"
                value={fromEmail}
                onChange={(e) => setFromEmail(e.target.value)}
                placeholder={provider === "google" ? "yourname@gmail.com" : "events@yourorg.com"}
              />
            </div>
          </div>

          <div style={{ marginBottom: "16px" }}>
            <label style={{ display: "block", marginBottom: "6px", fontSize: "0.85rem", color: "var(--muted-foreground)" }}>Reply-To Email</label>
            <input name="smtpReplyTo" type="email" className="input-field" defaultValue={String(profile?.smtp_reply_to || "")} placeholder="team@yourorg.com" />
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "16px", marginBottom: "16px" }}>
            <label style={{ display: "flex", alignItems: "center", gap: "8px", fontSize: "0.9rem" }}>
              <input type="checkbox" name="smtpSendRegistrationEmails" defaultChecked={Boolean(profile?.smtp_send_registration_emails)} />
              Auto-send registration confirmations
            </label>
            <label style={{ display: "flex", alignItems: "center", gap: "8px", fontSize: "0.9rem" }}>
              <input type="checkbox" name="smtpSendCertificateEmails" defaultChecked={Boolean(profile?.smtp_send_certificate_emails)} />
              Auto-send certificate delivery mails
            </label>
          </div>

          <div
            style={{
              marginBottom: "20px",
              padding: "14px 16px",
              borderRadius: "12px",
              border: autoAiEmails ? "1px solid rgba(212, 21, 20, 0.45)" : "1px solid rgba(205, 203, 202, 0.14)",
              background: "rgba(18, 18, 18, 0.72)",
            }}
          >
            <label style={{ display: "flex", alignItems: "flex-start", gap: "10px", cursor: "pointer" }}>
              <input
                type="checkbox"
                name="smtpAutoAiEmails"
                checked={autoAiEmails}
                onChange={(e) => setAutoAiEmails(e.target.checked)}
                style={{ marginTop: "3px" }}
              />
              <div>
                <div className="inline-flex items-center gap-2" style={{ fontWeight: 700, fontSize: "0.92rem", color: "#FFFFFF" }}>
                  <Sparkles size={15} style={{ color: "#D41514" }} />
                  Enable Google AI Automatic Email Generation (Gemini)
                </div>
                <div style={{ fontSize: "0.81rem", color: "var(--muted-foreground)", marginTop: "3px", lineHeight: 1.5 }}>
                  Automatically generates personalized, event-aware subject lines and email copy via Google Gemini for registration confirmations, certificate deliveries, and one-click registrant updates.
                </div>
              </div>
            </label>
          </div>

          <div style={{ display: "flex", flexWrap: "wrap", gap: "12px", alignItems: "center" }}>
            <button type="submit" className="btn-primary" disabled={saving}>
              <ShieldCheck size={16} />
              {saving ? "Saving..." : "Save SMTP Settings"}
            </button>
            <button type="button" onClick={() => handleTest(false)} className="btn-secondary" disabled={testingMode !== null || saving}>
              <Send size={16} />
              {testingMode === "verify" ? "Verifying..." : "Test Connection"}
            </button>
            <button type="button" onClick={() => handleTest(true)} className="btn-secondary" disabled={testingMode !== null || saving}>
              <Sparkles size={16} />
              {testingMode === "email" ? "Sending AI Test..." : "Send Test Email"}
            </button>
          </div>

          {message ? (
            <div style={{ marginTop: "14px", padding: "12px 14px", borderRadius: "12px", background: message.toLowerCase().includes("error") || message.toLowerCase().includes("failed") || message.toLowerCase().includes("incomplete") ? "rgba(239,68,68,0.1)" : "rgba(16,185,129,0.1)", color: message.toLowerCase().includes("error") || message.toLowerCase().includes("failed") || message.toLowerCase().includes("incomplete") ? "var(--danger)" : "var(--success)", fontSize: "0.875rem" }}>
              {message}
            </div>
          ) : null}
        </form>
      </div>
    </div>
  );
}
