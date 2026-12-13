"use server";

import { requireApprovedOrganizer } from "@/lib/auth";
import { createMongoServerClient } from "@/lib/db/mongo/server";
import { sendOrganizerEmail, verifyOrganizerSmtp } from "@/lib/mail/organizer-mail";
import { generateEmailWithAI } from "@/lib/ai/gemini";
import { revalidatePath } from "next/cache";

export async function saveOrganizerSmtpSettingsAction(formData: FormData) {
  const user = await requireApprovedOrganizer();
  const supabase = await createMongoServerClient();
  if (!supabase) return { error: "Service unavailable" };

  const smtpPassword = String(formData.get("smtpPassword") || "").replace(/\s+/g, "");
  const enabled = formData.get("smtpEnabled") === "on";
  const provider = String(formData.get("smtpProvider") || "google");
  const rawHost = String(formData.get("smtpHost") || "").trim();
  const host =
    rawHost ||
    (provider === "google" ? "smtp.gmail.com" : provider === "outlook" ? "smtp.office365.com" : "");
  const port = Number(formData.get("smtpPort") || (provider === "google" ? 465 : 587));
  const username = String(formData.get("smtpUsername") || "").trim();
  const fromEmail = String(formData.get("smtpFromEmail") || "").trim() || username;

  const { data: existing } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", user.id)
    .single();

  const payload = {
    smtp_enabled: enabled,
    smtp_manually_disabled: !enabled,
    smtp_provider: provider,
    smtp_host: host,
    smtp_port: port,
    smtp_secure: port === 465 ? true : port === 587 ? false : formData.get("smtpSecure") === "on",
    smtp_username: username,
    smtp_password: smtpPassword || existing?.smtp_password || "",
    smtp_from_name: String(formData.get("smtpFromName") || "").trim() || user.orgName || "ProofPass",
    smtp_from_email: fromEmail,
    smtp_reply_to: String(formData.get("smtpReplyTo") || "").trim(),
    smtp_send_registration_emails: formData.get("smtpSendRegistrationEmails") === "on",
    smtp_send_certificate_emails: formData.get("smtpSendCertificateEmails") === "on",
    smtp_auto_ai_emails: formData.get("smtpAutoAiEmails") === "on",
  };

  const { error } = await supabase
    .from("profiles")
    .update(payload)
    .eq("id", user.id);

  if (error) return { error: error.message };

  revalidatePath("/dashboard/settings");
  revalidatePath("/dashboard/certificates");
  return { success: true };
}

export async function testOrganizerSmtpSettingsAction(sendTestEmail = false) {
  const user = await requireApprovedOrganizer();

  try {
    const verification = await verifyOrganizerSmtp(user.id);
    if (verification?.error) {
      return { error: verification.error };
    }

    if (sendTestEmail) {
      const targetEmail = verification.fromEmail || user.email;
      const aiCopy = await generateEmailWithAI({
        purpose: "event_update",
        eventName: "ProofPass Google SMTP Verification",
        organizationName: user.orgName || user.fullName || "ProofPass",
        customPrompt:
          "Confirm that Google SMTP connection and Google Gemini automatic email generation are both active and ready to deliver event confirmations and certificates.",
      });

      const sendResult = await sendOrganizerEmail({
        organizerId: user.id,
        to: targetEmail,
        subject: aiCopy.subject,
        text: aiCopy.body,
        html: `
          <div style="margin:0;padding:28px 16px;background:#080808;font-family:Segoe UI,Arial,sans-serif;color:#f4f2ef;">
            <div style="max-width:580px;margin:0 auto;border-radius:18px;border:1px solid rgba(205,203,202,0.16);background:#101010;overflow:hidden;">
              <div style="height:4px;background:#d41514;"></div>
              <div style="padding:28px;">
                <div style="font-size:11px;letter-spacing:0.2em;text-transform:uppercase;color:#d41514;margin-bottom:8px;">ProofPass · Google Mailer Active</div>
                <h2 style="margin:0 0 14px;color:#ffffff;">${aiCopy.subject}</h2>
                <p style="margin:0;font-size:15px;line-height:1.7;color:#cdcbca;">${aiCopy.body.replace(/\n/g, "<br/>")}</p>
              </div>
            </div>
          </div>
        `,
      });

      if (sendResult?.error) {
        return { error: sendResult.error };
      }

      return { success: true, testedRecipient: targetEmail };
    }

    return { success: true };
  } catch (error) {
    return { error: error instanceof Error ? error.message : "SMTP test failed." };
  }
}
