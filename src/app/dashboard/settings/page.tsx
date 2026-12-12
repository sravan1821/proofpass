import { requireApprovedOrganizer } from "@/lib/auth";
import { createMongoServerClient } from "@/lib/db/mongo/server";
import { getPlatformSmtpSummary } from "@/lib/mail/organizer-mail";
import { SettingsClient } from "./settings-client";

function serialize<T>(data: T): T {
  return JSON.parse(JSON.stringify(data));
}

export default async function SettingsPage() {
  const user = await requireApprovedOrganizer();
  const supabase = await createMongoServerClient();
  const platformSmtp = getPlatformSmtpSummary();

  const { data: profile } = supabase
    ? await supabase.from("profiles").select("*").eq("id", user.id).single()
    : { data: null };

  const hasCustomProfileSmtp = Boolean(profile?.smtp_host || profile?.smtp_username);
  const { smtp_password: rawPassword, ...safeProfile } = (profile || {}) as Record<string, unknown>;

  const hydratedProfile = {
    ...safeProfile,
    smtp_enabled: profile?.smtp_enabled ?? Boolean(platformSmtp),
    smtp_provider: profile?.smtp_provider || platformSmtp?.provider || "google",
    smtp_host: profile?.smtp_host || platformSmtp?.host || "smtp.gmail.com",
    smtp_port: profile?.smtp_port || platformSmtp?.port || 465,
    smtp_secure: profile?.smtp_secure ?? platformSmtp?.secure ?? true,
    smtp_username: profile?.smtp_username || platformSmtp?.username || "",
    smtp_from_name: profile?.smtp_from_name || profile?.org_name || platformSmtp?.fromName || "ProofPass",
    smtp_from_email: profile?.smtp_from_email || platformSmtp?.fromEmail || "",
    smtp_send_registration_emails:
      profile?.smtp_send_registration_emails ?? (!hasCustomProfileSmtp && Boolean(platformSmtp)),
    smtp_send_certificate_emails:
      profile?.smtp_send_certificate_emails ?? (!hasCustomProfileSmtp && Boolean(platformSmtp)),
    smtp_auto_ai_emails: profile?.smtp_auto_ai_emails ?? true,
    smtp_has_saved_password: Boolean(rawPassword || platformSmtp),
  };

  return <SettingsClient profile={serialize(hydratedProfile)} />;
}
