"use server";

import { createMongoServerClient } from "@/lib/db/mongo/server";
import { generateEmailWithAI } from "@/lib/ai/gemini";
import { getAppBaseUrl, sendPlatformEmail } from "@/lib/mail/organizer-mail";
import { requireAdmin } from "@/lib/auth";
import { revalidatePath } from "next/cache";

export async function approveApplicationAction(profileId: string) {
  const admin = await requireAdmin();
  const supabase = await createMongoServerClient();
  if (!supabase) return { error: "Service unavailable" };

  const { data: application } = await supabase
    .from("profiles")
    .select("email, full_name, org_name")
    .eq("id", profileId)
    .single();

  const { error } = await supabase
    .from("profiles")
    .update({
      approval_status: "approved",
      approved_at: new Date().toISOString(),
      approved_by: admin.id,
    })
    .eq("id", profileId);

  if (error) return { error: error.message };

  if (application?.email) {
    const orgName = String(application.org_name || "your organization");
    const fullName = String(application.full_name || "Organizer");
    const dashboardUrl = `${getAppBaseUrl()}/dashboard`;
    const aiCopy = await generateEmailWithAI({
      purpose: "event_update",
      eventName: `ProofPass Organizer Approval — ${orgName}`,
      organizationName: "ProofPass",
      recipientName: fullName,
      customPrompt: `Inform ${fullName} that their organizer application for ${orgName} has been approved on ProofPass and they can now sign in to launch events and issue verified certificates at ${dashboardUrl}.`,
    }).catch(() => null);

    const subject = aiCopy?.subject || `Your ProofPass organizer account for ${orgName} is approved`;
    const textBody = aiCopy?.body || `Hi ${fullName}, your organizer application for ${orgName} has been approved! Sign in at ${dashboardUrl}`;

    await sendPlatformEmail({
      to: String(application.email),
      subject,
      text: textBody,
      html: `
        <div style="margin:0;padding:24px;background:#080808;color:#CDCBCA;font-family:Inter,Segoe UI,Arial,sans-serif;">
          <div style="max-width:600px;margin:0 auto;background:#101010;border:1px solid rgba(205,203,202,0.16);border-top:4px solid #D41514;border-radius:16px;padding:28px;">
            <div style="font-size:11px;letter-spacing:0.18em;text-transform:uppercase;color:#D41514;font-weight:700;margin-bottom:8px;">Organizer Account Approved</div>
            <h2 style="margin:0 0 16px;color:#FFFFFF;">Welcome to ProofPass, ${fullName}</h2>
            <p style="margin:0 0 20px;font-size:15px;line-height:1.7;color:#CDCBCA;">${textBody.replace(/\n/g, "<br/>")}</p>
            <a href="${dashboardUrl}" style="display:inline-block;padding:12px 22px;border-radius:999px;background:#D41514;color:#FFFFFF;text-decoration:none;font-size:14px;font-weight:700;">Open Organizer Dashboard</a>
          </div>
        </div>
      `,
    }).catch(() => null);
  }

  revalidatePath("/admin");
  revalidatePath("/admin/applications");
  return { success: true };
}

export async function rejectApplicationAction(profileId: string, reason: string) {
  await requireAdmin();
  const supabase = await createMongoServerClient();
  if (!supabase) return { error: "Service unavailable" };

  const { data: application } = await supabase
    .from("profiles")
    .select("email, full_name, org_name")
    .eq("id", profileId)
    .single();

  const { error } = await supabase
    .from("profiles")
    .update({
      approval_status: "rejected",
      approval_notes: reason,
    })
    .eq("id", profileId);

  if (error) return { error: error.message };

  if (application?.email) {
    const orgName = String(application.org_name || "your organization");
    const fullName = String(application.full_name || "Applicant");
    await sendPlatformEmail({
      to: String(application.email),
      subject: `Update on your ProofPass organizer application (${orgName})`,
      text: `Hi ${fullName}, your ProofPass organizer application for ${orgName} was not approved. Reason: ${reason}`,
      html: `
        <div style="margin:0;padding:24px;background:#080808;color:#CDCBCA;font-family:Inter,Segoe UI,Arial,sans-serif;">
          <div style="max-width:600px;margin:0 auto;background:#101010;border:1px solid rgba(205,203,202,0.16);border-top:4px solid #D41514;border-radius:16px;padding:28px;">
            <div style="font-size:11px;letter-spacing:0.18em;text-transform:uppercase;color:#D41514;font-weight:700;margin-bottom:8px;">Application Update</div>
            <h2 style="margin:0 0 14px;color:#FFFFFF;">${orgName}</h2>
            <p style="margin:0 0 12px;font-size:15px;line-height:1.7;color:#CDCBCA;">Hi ${fullName}, thank you for applying to ProofPass. Unfortunately, your application was not approved at this time.</p>
            <div style="padding:14px;border-radius:10px;background:#161616;border:1px solid rgba(205,203,202,0.12);font-size:14px;color:#FFFFFF;">${reason}</div>
          </div>
        </div>
      `,
    }).catch(() => null);
  }

  revalidatePath("/admin");
  revalidatePath("/admin/applications");
  return { success: true };
}

export async function suspendOrganizerAction(profileId: string, reason: string) {
  await requireAdmin();
  const supabase = await createMongoServerClient();
  if (!supabase) return { error: "Service unavailable" };

  const { error } = await supabase
    .from("profiles")
    .update({
      approval_status: "suspended",
      approval_notes: reason,
    })
    .eq("id", profileId);

  if (error) return { error: error.message };

  revalidatePath("/admin");
  revalidatePath("/admin/applications");
  return { success: true };
}

export async function revokeOrganizerAction(profileId: string, reason: string) {
  await requireAdmin();
  const supabase = await createMongoServerClient();
  if (!supabase) return { error: "Service unavailable" };

  const { error } = await supabase
    .from("profiles")
    .update({
      approval_status: "revoked",
      approval_notes: reason,
    })
    .eq("id", profileId);

  if (error) return { error: error.message };

  revalidatePath("/admin");
  revalidatePath("/admin/applications");
  return { success: true };
}

export async function requestInfoAction(profileId: string, message: string) {
  await requireAdmin();
  const supabase = await createMongoServerClient();
  if (!supabase) return { error: "Service unavailable" };

  const { error } = await supabase
    .from("profiles")
    .update({
      approval_status: "pending_info",
      approval_notes: message,
    })
    .eq("id", profileId);

  if (error) return { error: error.message };

  revalidatePath("/admin");
  revalidatePath("/admin/applications");
  return { success: true };
}

export async function approveEventAction(eventId: string, notes?: string) {
  await requireAdmin();
  const supabase = await createMongoServerClient();
  if (!supabase) return { error: "Service unavailable" };

  const { error } = await supabase
    .from("events")
    .update({
      admin_approval: "approved",
      admin_event_notes: notes || null,
      status: "published",
    })
    .eq("id", eventId);

  if (error) return { error: error.message };

  revalidatePath("/admin");
  revalidatePath("/admin/events");
  revalidatePath(`/admin/events/${eventId}`);
  return { success: true };
}

export async function rejectEventAction(eventId: string, reason: string) {
  await requireAdmin();
  const supabase = await createMongoServerClient();
  if (!supabase) return { error: "Service unavailable" };

  const { error } = await supabase
    .from("events")
    .update({
      admin_approval: "rejected",
      admin_event_notes: reason,
      status: "draft",
    })
    .eq("id", eventId);

  if (error) return { error: error.message };

  revalidatePath("/admin");
  revalidatePath("/admin/events");
  revalidatePath(`/admin/events/${eventId}`);
  return { success: true };
}
