"use server";

import { createMongoServerClient } from "@/lib/db/mongo/server";
import { generateEmailWithAI } from "@/lib/ai/gemini";
import { getAppBaseUrl, getOrganizerSmtpSettings, sendOrganizerEmail } from "@/lib/mail/organizer-mail";
import { revalidatePath } from "next/cache";

function escapeHtml(value: string) {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export async function registerForEventAction(formData: FormData) {
  const supabase = await createMongoServerClient();
  if (!supabase) return { error: "Service unavailable" };

  const eventId = formData.get("eventId") as string;
  const fullName = formData.get("fullName") as string;
  const email = formData.get("email") as string;
  const phone = formData.get("phone") as string;
  const collegeName = formData.get("collegeName") as string;

  const teamSize = parseInt(formData.get("teamSize") as string) || 1;
  const teamMembersRaw = formData.get("teamMembers") as string;
  let teamMembers: Array<{ name: string; email: string }> = [];
  if (teamMembersRaw) {
    try {
      teamMembers = JSON.parse(teamMembersRaw);
    } catch {
      // ignore parse errors
    }
  }

  if (!eventId || !fullName || !email) {
    return { error: "Name and email are required." };
  }

  // Check event exists and is approved
  const { data: event } = await supabase
    .from("events")
    .select("id, admin_approval, registration_deadline, slug, name, start_date, event_time, venue_details, organizer_id")
    .eq("id", eventId)
    .single();

  if (!event || event.admin_approval !== "approved") {
    return { error: "Event is not available for registration." };
  }

  // Check deadline
  if (event.registration_deadline && new Date(event.registration_deadline) < new Date()) {
    return { error: "Registration deadline has passed." };
  }

  // Check duplicate email
  const { data: existing } = await supabase
    .from("event_registrations")
    .select("id")
    .eq("event_id", eventId)
    .eq("email", email)
    .single();

  if (existing) {
    return { error: "You have already registered for this event." };
  }

  // Generate receipt number
  const receipt_number = `PP-${Date.now().toString(36).toUpperCase()}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`;

  const { data, error } = await supabase
    .from("event_registrations")
    .insert({
      event_id: eventId,
      full_name: fullName,
      email,
      phone: phone || null,
      college_name: collegeName || null,
      team_size: teamSize,
      team_members: teamMembers.length > 0 ? teamMembers : null,
      payment_status: "pending",
      receipt_number,
      checked_in: false,
    })
    .select()
    .single();

  if (error) return { error: error.message };

  const organizerSmtp = await getOrganizerSmtpSettings(String(event.organizer_id));
  if (organizerSmtp?.sendRegistrationEmails) {
    const eventUrl = `${getAppBaseUrl()}/events/${event.slug}`;
    const eventName = String(event.name || "ProofPass Event");
    const formattedDate = event.start_date ? new Date(String(event.start_date)).toLocaleDateString() : null;
    const eventTime = event.event_time ? String(event.event_time) : null;
    const venueDetails = event.venue_details ? String(event.venue_details) : null;

    let subject = `Registration confirmed for ${eventName}`;
    let aiBody: string | null = null;
    if (organizerSmtp.autoAiEmails) {
      const aiCopy = await generateEmailWithAI({
        purpose: "registration_confirmation",
        eventName,
        eventDate: formattedDate,
        eventTime,
        venue: venueDetails,
        organizationName: organizerSmtp.fromName || "ProofPass Organizer",
        recipientName: fullName,
      }).catch(() => null);
      if (aiCopy) {
        subject = aiCopy.subject;
        aiBody = aiCopy.body;
      }
    }

    const detailLines = [
      formattedDate ? `Date: ${formattedDate}` : "",
      eventTime ? `Time: ${eventTime}` : "",
      venueDetails ? `Venue: ${venueDetails}` : "",
    ].filter(Boolean);

    const textBody = aiBody
      ? `${aiBody}\n\n${detailLines.length > 0 ? `${detailLines.join("\n")}\n\n` : ""}View event details: ${eventUrl}`
      : `Hi ${fullName}, your registration for ${eventName} is confirmed.${detailLines.length > 0 ? `\n\n${detailLines.join("\n")}` : ""}\n\nView event details here: ${eventUrl}`;

    const introHtml = aiBody
      ? `<p style="margin:0 0 18px;font-size:15px;line-height:1.7;color:#CDCBCA;">${escapeHtml(aiBody).replace(/\n/g, "<br/>")}</p>`
      : `<p style="margin:0 0 12px;font-size:15px;line-height:1.7;color:#CDCBCA;">Hi ${escapeHtml(fullName)},</p><p style="margin:0 0 18px;font-size:15px;line-height:1.7;color:#CDCBCA;">Your registration for <strong style="color:#FFFFFF;">${escapeHtml(eventName)}</strong> has been confirmed.</p>`;

    await sendOrganizerEmail({
      organizerId: String(event.organizer_id),
      to: email,
      subject,
      text: textBody,
      html: `
        <div style="margin:0;padding:24px;background:#080808;color:#CDCBCA;font-family:Inter,Segoe UI,Arial,sans-serif;">
          <div style="max-width:600px;margin:0 auto;background:#101010;border:1px solid rgba(205,203,202,0.16);border-top:4px solid #D41514;border-radius:16px;padding:28px;">
            <div style="font-size:11px;letter-spacing:0.18em;text-transform:uppercase;color:#D41514;font-weight:700;margin-bottom:8px;">
              Registration Confirmed
            </div>
            <h2 style="margin:0 0 18px;font-size:22px;line-height:1.25;color:#FFFFFF;">${escapeHtml(eventName)}</h2>
            ${introHtml}
            ${
              detailLines.length > 0
                ? `<div style="margin:0 0 22px;padding:14px 16px;border-radius:12px;background:#161616;border:1px solid rgba(205,203,202,0.12);font-size:13px;line-height:1.8;color:#CDCBCA;">${detailLines.map((line) => escapeHtml(line)).join("<br/>")}</div>`
                : ""
            }
            <a href="${eventUrl}" style="display:inline-block;padding:12px 22px;border-radius:999px;background:#D41514;color:#FFFFFF;text-decoration:none;font-size:14px;font-weight:700;">
              Open Event Page
            </a>
            <div style="margin-top:22px;padding-top:14px;border-top:1px solid rgba(205,203,202,0.12);font-size:12px;color:rgba(205,203,202,0.68);">
              Sent via ProofPass · <strong style="color:#FFFFFF;">${escapeHtml(organizerSmtp.fromName || "ProofPass")}</strong>
            </div>
          </div>
        </div>
      `,
    }).catch(() => null);
  }

  revalidatePath(`/events/${event.slug}`);
  return { success: true, registrationId: data.id, slug: event.slug };
}

export async function confirmPaymentAction(registrationId: string) {
  const supabase = await createMongoServerClient();
  if (!supabase) return { error: "Service unavailable" };

  const paymentRef = `PAY-${Date.now().toString(36).toUpperCase()}`;

  const { data, error } = await supabase
    .from("event_registrations")
    .update({
      payment_status: "paid",
      payment_ref: paymentRef,
    })
    .eq("id", registrationId)
    .select("*, events(slug)")
    .single();

  if (error) return { error: error.message };

  const slug = (data.events as Record<string, unknown>)?.slug as string;

  return { success: true, registrationId: data.id, slug };
}
