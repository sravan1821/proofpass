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
    .select("id, admin_approval, registration_deadline, slug, name, start_date, event_time, venue_details, organizer_id, registration_fee")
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
      `Receipt ID: ${receipt_number}`,
      Number(event.registration_fee || 0) > 0
        ? `Fee: INR ${Number(event.registration_fee)} (Payment pending)`
        : "Entry: Free",
    ].filter(Boolean);

    const actionUrl =
      Number(event.registration_fee || 0) > 0
        ? `${getAppBaseUrl()}/events/${event.slug}/payment?rid=${data.id}`
        : `${getAppBaseUrl()}/events/${event.slug}/receipt/${data.id}`;
    const actionLabel = Number(event.registration_fee || 0) > 0 ? "Complete Payment" : "View Registration Pass";

    const textBody = aiBody
      ? `${aiBody}\n\n${detailLines.join("\n")}\n\n${actionLabel}: ${actionUrl}\nEvent page: ${eventUrl}`
      : `Hi ${fullName}, your registration for ${eventName} is confirmed.\n\n${detailLines.join("\n")}\n\n${actionLabel}: ${actionUrl}\nEvent page: ${eventUrl}`;

    const introHtml = aiBody
      ? `<p style="margin:0 0 18px;font-size:15px;line-height:1.7;color:#CDCBCA;">${escapeHtml(aiBody).replace(/\n/g, "<br/>")}</p>`
      : `<p style="margin:0 0 12px;font-size:15px;line-height:1.7;color:#CDCBCA;">Hi ${escapeHtml(fullName)},</p><p style="margin:0 0 18px;font-size:15px;line-height:1.7;color:#CDCBCA;">Your registration for <strong style="color:#FFFFFF;">${escapeHtml(eventName)}</strong> has been received.</p>`;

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
            <div style="margin:0 0 22px;padding:14px 16px;border-radius:12px;background:#161616;border:1px solid rgba(205,203,202,0.12);font-size:13px;line-height:1.8;color:#CDCBCA;">${detailLines.map((line) => escapeHtml(line)).join("<br/>")}</div>
            <a href="${actionUrl}" style="display:inline-block;padding:12px 22px;border-radius:999px;background:#D41514;color:#FFFFFF;text-decoration:none;font-size:14px;font-weight:700;">
              ${actionLabel}
            </a>
            <div style="margin-top:22px;padding-top:14px;border-top:1px solid rgba(205,203,202,0.12);font-size:12px;color:rgba(205,203,202,0.68);">
              Sent via ProofPass · <strong style="color:#FFFFFF;">${escapeHtml(organizerSmtp.fromName || "ProofPass")}</strong>
            </div>
          </div>
        </div>
      `,
    }).catch((mailErr) => {
      console.error("[registerForEventAction Mail Error]", mailErr);
      return null;
    });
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
    .select("*, events(slug, name, organizer_id, start_date, event_time, venue_details, registration_fee)")
    .single();

  if (error) return { error: error.message };

  const eventRow = (data.events as Record<string, unknown> | undefined) || {};
  const slug = String(eventRow.slug || "");
  const organizerId = String(eventRow.organizer_id || "");
  const recipientEmail = String(data.email || "").trim();

  if (organizerId && recipientEmail) {
    const organizerSmtp = await getOrganizerSmtpSettings(organizerId);
    if (organizerSmtp?.sendRegistrationEmails) {
      const eventName = String(eventRow.name || "ProofPass Event");
      const receiptUrl = `${getAppBaseUrl()}/events/${slug}/receipt/${data.id}`;
      const fullName = String(data.full_name || "Participant");
      const amount = Number(eventRow.registration_fee || 0);

      let subject = `Payment confirmed & pass ready — ${eventName}`;
      let bodyText = `Hi ${fullName}, your payment (${paymentRef}) for ${eventName} has been confirmed. Access your official registration receipt and check-in pass here: ${receiptUrl}`;

      if (organizerSmtp.autoAiEmails) {
        const aiCopy = await generateEmailWithAI({
          purpose: "registration_confirmation",
          eventName,
          eventDate: eventRow.start_date ? new Date(String(eventRow.start_date)).toLocaleDateString() : null,
          eventTime: eventRow.event_time ? String(eventRow.event_time) : null,
          venue: eventRow.venue_details ? String(eventRow.venue_details) : null,
          organizationName: organizerSmtp.fromName || "ProofPass Organizer",
          recipientName: fullName,
          customPrompt: `Confirm payment receipt (${paymentRef}, INR ${amount}) and highlight that their official check-in pass is now active.`,
        }).catch(() => null);
        if (aiCopy) {
          subject = aiCopy.subject;
          bodyText = aiCopy.body;
        }
      }

      await sendOrganizerEmail({
        organizerId,
        to: recipientEmail,
        subject,
        text: `${bodyText}\n\nPayment Reference: ${paymentRef}\nReceipt Number: ${data.receipt_number || "—"}\nView Pass: ${receiptUrl}`,
        html: `
          <div style="margin:0;padding:24px;background:#080808;color:#CDCBCA;font-family:Inter,Segoe UI,Arial,sans-serif;">
            <div style="max-width:600px;margin:0 auto;background:#101010;border:1px solid rgba(205,203,202,0.16);border-top:4px solid #D41514;border-radius:16px;padding:28px;">
              <div style="font-size:11px;letter-spacing:0.18em;text-transform:uppercase;color:#10b981;font-weight:700;margin-bottom:8px;">
                Payment Confirmed · Pass Active
              </div>
              <h2 style="margin:0 0 18px;font-size:22px;line-height:1.25;color:#FFFFFF;">${escapeHtml(eventName)}</h2>
              <p style="margin:0 0 18px;font-size:15px;line-height:1.7;color:#CDCBCA;">${escapeHtml(bodyText).replace(/\n/g, "<br/>")}</p>
              <div style="margin:0 0 22px;padding:14px 16px;border-radius:12px;background:#161616;border:1px solid rgba(205,203,202,0.12);font-size:13px;line-height:1.8;color:#CDCBCA;">
                Payment Reference: <strong style="color:#FFFFFF;">${escapeHtml(paymentRef)}</strong><br/>
                Receipt Number: <strong style="color:#FFFFFF;">${escapeHtml(String(data.receipt_number || "—"))}</strong><br/>
                Amount Paid: <strong style="color:#FFFFFF;">INR ${amount}</strong>
              </div>
              <a href="${receiptUrl}" style="display:inline-block;padding:12px 22px;border-radius:999px;background:#D41514;color:#FFFFFF;text-decoration:none;font-size:14px;font-weight:700;">
                Open Entry Pass & Receipt
              </a>
            </div>
          </div>
        `,
      }).catch((mailErr) => {
        console.error("[confirmPaymentAction Mail Error]", mailErr);
        return null;
      });
    }
  }

  return { success: true, registrationId: data.id, slug };
}
