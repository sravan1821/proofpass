import nodemailer from "nodemailer";
import { createMongoServerClient } from "@/lib/db/mongo/server";
import { getAppUrl } from "@/lib/env";

export type SmtpProvider = "google" | "outlook" | "custom";

export interface OrganizerSmtpSettings {
  enabled: boolean;
  provider: SmtpProvider;
  host: string;
  port: number;
  secure: boolean;
  username: string;
  password: string;
  fromName: string;
  fromEmail: string;
  replyTo?: string;
  sendRegistrationEmails?: boolean;
  sendCertificateEmails?: boolean;
  autoAiEmails?: boolean;
}

export interface OrganizerMailAttachment {
  filename: string;
  content: Buffer | string;
  contentType?: string;
  cid?: string;
  disposition?: "attachment" | "inline";
}

function normalizeSmtpProvider(provider: unknown, host: string): SmtpProvider {
  if (provider === "google" || provider === "outlook" || provider === "custom") {
    return provider;
  }
  const normalizedHost = host.toLowerCase();
  if (normalizedHost.includes("gmail") || normalizedHost.includes("google")) {
    return "google";
  }
  if (normalizedHost.includes("office365") || normalizedHost.includes("outlook")) {
    return "outlook";
  }
  return "custom";
}

function getEnvGoogleFallback(): Partial<OrganizerSmtpSettings> | null {
  const user = process.env.GOOGLE_SMTP_USER?.trim() || process.env.SMTP_USER?.trim();
  const pass = (process.env.GOOGLE_SMTP_APP_PASSWORD?.trim() || process.env.SMTP_PASS?.trim() || "").replace(/\s+/g, "");
  if (!user || !pass) return null;

  const host = process.env.SMTP_HOST?.trim() || "smtp.gmail.com";
  const port = Number(process.env.SMTP_PORT || 465);

  return {
    provider: normalizeSmtpProvider(undefined, host),
    host,
    port,
    secure: port === 465 ? true : port === 587 ? false : true,
    username: user,
    password: pass,
    fromEmail: process.env.SMTP_FROM_EMAIL?.trim() || user,
    fromName: process.env.SMTP_FROM_NAME?.trim() || "ProofPass",
  };
}

export function getPlatformSmtpSummary() {
  const envFallback = getEnvGoogleFallback();
  if (!envFallback || !envFallback.host || !envFallback.username || !envFallback.fromEmail) {
    return null;
  }

  return {
    provider: envFallback.provider || ("google" as SmtpProvider),
    host: envFallback.host,
    port: envFallback.port || 465,
    secure: envFallback.secure ?? true,
    username: envFallback.username,
    fromEmail: envFallback.fromEmail,
    fromName: envFallback.fromName || "ProofPass",
  };
}

export async function getOrganizerSmtpSettings(organizerId: string): Promise<OrganizerSmtpSettings | null> {
  const envFallback = getEnvGoogleFallback();
  const supabase = await createMongoServerClient();
  const { data: profile } = supabase
    ? await supabase.from("profiles").select("*").eq("id", organizerId).single()
    : { data: null };

  const explicitlyDisabled =
    profile?.smtp_enabled === false &&
    Boolean(profile?.smtp_host || profile?.smtp_username);

  if (explicitlyDisabled) {
    return null;
  }

  const usingPlatformFallback = !profile?.smtp_enabled && Boolean(envFallback);
  if (!profile?.smtp_enabled && !usingPlatformFallback) {
    return null;
  }

  const rawHost = String(profile?.smtp_host || envFallback?.host || "").trim();
  const provider = normalizeSmtpProvider(profile?.smtp_provider, rawHost);
  const resolvedHost = rawHost || (provider === "google" ? "smtp.gmail.com" : provider === "outlook" ? "smtp.office365.com" : "");
  const resolvedUsername = String(profile?.smtp_username || envFallback?.username || "").trim();
  const resolvedPassword = String(profile?.smtp_password || envFallback?.password || "").trim();
  const resolvedFromEmail = String(profile?.smtp_from_email || resolvedUsername || envFallback?.fromEmail || "").trim();

  if (!resolvedHost || !resolvedUsername || !resolvedPassword || !resolvedFromEmail) {
    return null;
  }

  const port = Number(profile?.smtp_port || envFallback?.port || (provider === "google" ? 465 : 587));
  const secure = port === 465 ? true : port === 587 ? false : Boolean(profile?.smtp_secure ?? envFallback?.secure ?? true);

  return {
    enabled: true,
    provider,
    host: resolvedHost,
    port,
    secure,
    username: resolvedUsername,
    password: resolvedPassword,
    fromName: String(profile?.smtp_from_name || profile?.org_name || envFallback?.fromName || "ProofPass"),
    fromEmail: resolvedFromEmail,
    replyTo: profile?.smtp_reply_to ? String(profile.smtp_reply_to) : undefined,
    sendRegistrationEmails: usingPlatformFallback
      ? profile?.smtp_send_registration_emails !== false
      : Boolean(profile?.smtp_send_registration_emails),
    sendCertificateEmails: usingPlatformFallback
      ? profile?.smtp_send_certificate_emails !== false
      : Boolean(profile?.smtp_send_certificate_emails),
    autoAiEmails: profile?.smtp_auto_ai_emails !== false,
  };
}

function createTransport(settings: OrganizerSmtpSettings) {
  const isGoogle = settings.provider === "google" || settings.host.toLowerCase().includes("gmail.com");

  return nodemailer.createTransport({
    ...(isGoogle && settings.port === 465 ? { service: "gmail" } : {}),
    host: settings.host,
    port: settings.port,
    secure: settings.port === 465 ? true : settings.port === 587 ? false : settings.secure,
    requireTLS: settings.port === 587,
    auth: {
      user: settings.username,
      pass: settings.password.replace(/\s+/g, ""),
    },
    tls: {
      minVersion: "TLSv1.2",
    },
  });
}

export async function verifyOrganizerSmtp(organizerId: string) {
  const settings = await getOrganizerSmtpSettings(organizerId);
  if (!settings) {
    return { error: "SMTP configuration is incomplete. Enable SMTP and provide your Gmail/SMTP credentials first." };
  }

  const transport = createTransport(settings);
  await transport.verify();
  return { success: true, provider: settings.provider, fromEmail: settings.fromEmail };
}

export async function sendOrganizerEmail(params: {
  organizerId: string;
  to: string | string[];
  subject: string;
  html: string;
  text?: string;
  attachments?: OrganizerMailAttachment[];
}) {
  const settings = await getOrganizerSmtpSettings(params.organizerId);
  if (!settings) {
    return { skipped: true, error: "SMTP configuration is incomplete." };
  }

  const transport = createTransport(settings);
  await transport.sendMail({
    from: `"${settings.fromName}" <${settings.fromEmail}>`,
    to: params.to,
    replyTo: settings.replyTo || settings.fromEmail,
    subject: params.subject,
    html: params.html,
    text: params.text,
    attachments: params.attachments,
  });

  return { success: true };
}

export function getAppBaseUrl() {
  return getAppUrl();
}
