import type { FieldType, FormField } from "@/lib/form-builder/types";

interface GeminiResponse {
  candidates?: Array<{
    content?: {
      parts?: Array<{
        text?: string;
      }>;
    };
  }>;
  error?: {
    message?: string;
  };
}

async function callGemini(prompt: string, systemInstruction?: string): Promise<string | null> {
  const apiKey = process.env.GEMINI_API_KEY || process.env.NEXT_PUBLIC_GEMINI_API_KEY;
  if (!apiKey) return null;

  try {
    const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${apiKey}`;
    const payload = {
      contents: [
        {
          role: "user",
          parts: [{ text: prompt }],
        },
      ],
      generationConfig: {
        temperature: 0.2,
        topP: 0.95,
        responseMimeType: "application/json",
      },
      ...(systemInstruction ? {
        systemInstruction: {
          parts: [{ text: systemInstruction }]
        }
      } : {})
    };

    const response = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });

    if (!response.ok) {
      console.warn("Gemini API returned error status:", response.status, await response.text());
      return null;
    }

    const data = (await response.json()) as GeminiResponse;
    const rawText = data.candidates?.[0]?.content?.parts?.[0]?.text;
    return rawText || null;
  } catch (err) {
    console.warn("Gemini API call failed, falling back to local heuristic:", err);
    return null;
  }
}

// -------------------------------------------------------------
// 1. AI Form Generation
// -------------------------------------------------------------

export interface GeneratedFormResult {
  title: string;
  description: string;
  fields: FormField[];
}

export async function generateFormWithAI(
  userPrompt: string,
  eventContext?: string
): Promise<GeneratedFormResult> {
  const systemPrompt = `You are an expert form designer for conferences, hackathons, and institutional events.
Given an event or form description, generate a complete form schema in JSON with this exact structure:
{
  "title": string,
  "description": string,
  "fields": [
    {
      "id": string (unique uuid/alphanumeric),
      "type": "short_text" | "long_text" | "email" | "phone" | "dropdown" | "radio" | "checkbox" | "date" | "number" | "rating" | "file_upload",
      "label": string,
      "description": string (optional),
      "required": boolean,
      "placeholder": string (optional),
      "options": string[] (required only for dropdown, radio, checkbox)
    }
  ]
}
Ensure standard essential fields (Full Name, Email) are included, followed by 4-7 specific questions relevant to the prompt.`;

  const prompt = `Form Request: ${userPrompt}\n${eventContext ? `Associated Event: ${eventContext}` : ""}`;
  const geminiResult = await callGemini(prompt, systemPrompt);

  if (geminiResult) {
    try {
      const parsed = JSON.parse(geminiResult);
      if (parsed.title && Array.isArray(parsed.fields)) {
        return {
          title: parsed.title,
          description: parsed.description || "Generated with ProofPass AI Copilot",
          fields: parsed.fields.map((f: Record<string, unknown>, idx: number) => ({
            id: (f.id as string) || `field_${Date.now()}_${idx}`,
            type: (f.type as FieldType) || "short_text",
            label: (f.label as string) || `Question ${idx + 1}`,
            description: (f.description as string) || "",
            required: Boolean(f.required),
            placeholder: (f.placeholder as string) || "",
            options: Array.isArray(f.options) ? (f.options as string[]) : undefined,
          })),
        };
      }
    } catch {
      // JSON parse error, proceed to fallback
    }
  }

  // Intelligent Heuristic Fallback
  return fallbackGenerateForm(userPrompt, eventContext);
}

function fallbackGenerateForm(prompt: string, eventContext?: string): GeneratedFormResult {
  const lower = prompt.toLowerCase();
  const idPrefix = `ai_${Date.now().toString(36)}`;

  const baseFields: FormField[] = [
    {
      id: `${idPrefix}_name`,
      type: "short_text",
      label: "Full Name",
      required: true,
      placeholder: "e.g. Alex Morgan",
    },
    {
      id: `${idPrefix}_email`,
      type: "email",
      label: "Email Address",
      required: true,
      placeholder: "alex@example.com",
    },
  ];

  let title = "Registration Form";
  let description = "Please fill out this registration form to secure your spot.";
  const extraFields: FormField[] = [];

  if (lower.includes("hackathon") || lower.includes("hack") || lower.includes("coding")) {
    title = eventContext ? `${eventContext} Hackathon Registration` : "Hackathon Registration Form";
    description = "Register your team and project track for the upcoming hackathon.";
    extraFields.push(
      {
        id: `${idPrefix}_role`,
        type: "radio",
        label: "Primary Role / Track",
        required: true,
        options: ["Frontend Developer", "Backend / Cloud", "AI / Machine Learning", "UI/UX Designer", "Product Manager"],
      },
      {
        id: `${idPrefix}_team`,
        type: "dropdown",
        label: "Participation Status",
        required: true,
        options: ["I already have a team", "I am looking for teammates", "Solo Hacker"],
      },
      {
        id: `${idPrefix}_github`,
        type: "short_text",
        label: "GitHub or Portfolio URL",
        required: false,
        placeholder: "https://github.com/username",
      },
      {
        id: `${idPrefix}_diet`,
        type: "checkbox",
        label: "Dietary Preferences / Needs",
        required: false,
        options: ["Vegetarian", "Vegan", "Halal", "Gluten-Free", "No Dietary Restrictions"],
      },
      {
        id: `${idPrefix}_experience`,
        type: "long_text",
        label: "What do you plan to build or learn?",
        required: false,
        placeholder: "Tell us about past hackathon projects or your idea for this event...",
      }
    );
  } else if (lower.includes("feedback") || lower.includes("survey") || lower.includes("review")) {
    title = eventContext ? `${eventContext} Feedback Survey` : "Event Feedback Form";
    description = "Help us improve! Share your honest thoughts and experience.";
    extraFields.push(
      {
        id: `${idPrefix}_rating`,
        type: "rating",
        label: "Overall Event Experience",
        required: true,
        ratingScale: 5,
      },
      {
        id: `${idPrefix}_highlight`,
        type: "long_text",
        label: "What was the most valuable part of the event?",
        required: true,
        placeholder: "Keynote, networking, hands-on workshop...",
      },
      {
        id: `${idPrefix}_improvements`,
        type: "long_text",
        label: "What could we improve for the next edition?",
        required: false,
        placeholder: "Venue, pacing, topics...",
      },
      {
        id: `${idPrefix}_recommend`,
        type: "radio",
        label: "Would you recommend this event to a friend or colleague?",
        required: true,
        options: ["Definitely Yes", "Probably", "Not Sure", "No"],
      }
    );
  } else if (lower.includes("volunteer") || lower.includes("mentor") || lower.includes("speaker")) {
    title = eventContext ? `${eventContext} Contributor Application` : "Speaker & Volunteer Application";
    description = "Join our event leadership team as a speaker, workshop host, or volunteer.";
    extraFields.push(
      {
        id: `${idPrefix}_category`,
        type: "radio",
        label: "Application Type",
        required: true,
        options: ["Keynote Speaker", "Hands-on Workshop Lead", "Student Mentor", "Event Operations Volunteer"],
      },
      {
        id: `${idPrefix}_topic`,
        type: "short_text",
        label: "Proposed Topic or Area of Expertise",
        required: true,
        placeholder: "e.g. Distributed Systems at Scale",
      },
      {
        id: `${idPrefix}_bio`,
        type: "long_text",
        label: "Short Bio & Previous Experience",
        required: true,
        placeholder: "Share 2-3 sentences about your background and past talks...",
      },
      {
        id: `${idPrefix}_linkedin`,
        type: "short_text",
        label: "LinkedIn Profile",
        required: false,
        placeholder: "https://linkedin.com/in/username",
      }
    );
  } else {
    // General Event Registration
    title = eventContext ? `${eventContext} Attendee RSVP` : "Event Registration Form";
    description = "Complete this quick form to receive your badge and event pass.";
    extraFields.push(
      {
        id: `${idPrefix}_phone`,
        type: "phone",
        label: "Phone / WhatsApp Number",
        required: false,
        placeholder: "+1 555-0199",
      },
      {
        id: `${idPrefix}_org`,
        type: "short_text",
        label: "Organization / University / Company",
        required: true,
        placeholder: "e.g. Stanford University or Acme Inc.",
      },
      {
        id: `${idPrefix}_attendance_mode`,
        type: "radio",
        label: "Attendance Mode",
        required: true,
        options: ["In-Person", "Virtual / Live Stream"],
      },
      {
        id: `${idPrefix}_expectations`,
        type: "long_text",
        label: "What are you most excited to learn or achieve?",
        required: false,
        placeholder: "Let us know your goals for this session...",
      }
    );
  }

  return {
    title,
    description,
    fields: [...baseFields, ...extraFields],
  };
}

// -------------------------------------------------------------
// 2. AI Certificate Copywriter & Citation Generator
// -------------------------------------------------------------

export interface CertificateCopyResult {
  title: string;
  subtitle: string;
  statement: string;
  achievementSuggestions: string[];
}

export async function generateCertificateCopy(params: {
  eventName: string;
  eventType?: string;
  recipientRole?: string;
  customContext?: string;
}): Promise<CertificateCopyResult> {
  const systemPrompt = `You are a professional credential copywriter for international summits, hackathons, universities, and tech conferences.
Given event details and recipient role, generate prestigious, inspiring certificate text in JSON with this exact format:
{
  "title": string (e.g. "Certificate of Excellence" or "Certificate of Achievement"),
  "subtitle": string (e.g. "Proudly Presented To"),
  "statement": string (a comprehensive, elegant 1-2 sentence statement recognizing their contribution),
  "achievementSuggestions": string[] (3-5 short badges or bullet points, e.g. "1st Place Winner", "Distinguished Speaker")
}`;

  const prompt = `Event: ${params.eventName}\nType: ${params.eventType || "Conference / Hackathon"}\nRole: ${params.recipientRole || "Participant"}\nAdditional Notes: ${params.customContext || "None"}`;
  const geminiResult = await callGemini(prompt, systemPrompt);

  if (geminiResult) {
    try {
      const parsed = JSON.parse(geminiResult);
      if (parsed.title && parsed.statement) {
        return {
          title: parsed.title,
          subtitle: parsed.subtitle || "Proudly Presented To",
          statement: parsed.statement,
          achievementSuggestions: Array.isArray(parsed.achievementSuggestions) ? parsed.achievementSuggestions : [],
        };
      }
    } catch {
      // Fallback
    }
  }

  // Fallback Certificate Wording
  const role = (params.recipientRole || "Participant").toLowerCase();
  const event = params.eventName || "the event";

  if (role.includes("win") || role.includes("1st") || role.includes("first") || role.includes("award")) {
    return {
      title: "Certificate of Excellence",
      subtitle: "In Recognition of Outstanding Achievement",
      statement: `This certificate is awarded in honor of exceptional ingenuity, technical execution, and competitive excellence demonstrated at ${event}.`,
      achievementSuggestions: [
        "1st Place Overall Winner",
        "Best Technical Innovation",
        "Grand Prize Awardee",
        "Audience Choice Winner",
      ],
    };
  }

  if (role.includes("speaker") || role.includes("keynote")) {
    return {
      title: "Certificate of Appreciation",
      subtitle: "Honoring Distinguished Contribution",
      statement: `Presented with profound gratitude for delivering an inspiring session and generously sharing expertise and insights with the global community at ${event}.`,
      achievementSuggestions: [
        "Keynote Speaker",
        "Distinguished Guest Lecturer",
        "Industry Thought Leader",
      ],
    };
  }

  if (role.includes("mentor") || role.includes("judge") || role.includes("volunteer")) {
    return {
      title: "Certificate of Recognition",
      subtitle: "In Sincere Appreciation of Service",
      statement: `Awarded for invaluable leadership, dedication, and guidance in empowering participants and advancing the mission of ${event}.`,
      achievementSuggestions: [
        "Distinguished Mentor",
        "Grand Jury Member",
        "Organizing Committee Leader",
      ],
    };
  }

  return {
    title: "Certificate of Participation",
    subtitle: "This Is Proudly Conferred Upon",
    statement: `For active and successful participation in ${event}, demonstrating commitment to continuous learning, collaborative development, and technical growth.`,
    achievementSuggestions: [
      "Official Participant",
      "Completed All Tracks",
      "Certified Attendee",
    ],
  };
}

// -------------------------------------------------------------
// 3. Smart Attendee Data Cleaner
// -------------------------------------------------------------

export interface CleanedAttendee {
  name: string;
  email: string;
  organization?: string;
  category?: string;
  status: "valid" | "warning";
  note?: string;
}

export interface CleanAttendeesResult {
  attendees: CleanedAttendee[];
  stats: {
    total: number;
    valid: number;
    corrected: number;
  };
}

export function cleanAttendeeData(rawText: string): CleanAttendeesResult {
  const lines = rawText.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  const attendees: CleanedAttendee[] = [];
  let correctedCount = 0;

  for (const line of lines) {
    // If it's a header line like "name,email,org", skip it
    if (/^(name|full name|email|recipient)/i.test(line)) continue;

    // Detect delimiter: comma, tab, semicolon, or pipe
    const delimiter = line.includes("\t")
      ? "\t"
      : line.includes("|")
      ? "|"
      : line.includes(";")
      ? ";"
      : ",";

    const parts = line.split(delimiter).map((p) => p.trim());
    let rawName = parts[0] || "";
    let rawEmail = parts[1] || "";
    const rawOrg = parts[2] || "";
    const rawCategory = parts[3] || "";

    // If email is in first column and name in second
    if (rawName.includes("@") && !rawEmail.includes("@")) {
      const temp = rawName;
      rawName = rawEmail;
      rawEmail = temp;
      correctedCount++;
    }

    // Clean name: proper case (e.g. "JOHN DOE" -> "John Doe")
    const cleanName = rawName
      .toLowerCase()
      .split(/\s+/)
      .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
      .join(" ")
      .trim();

    // Clean email: lowercased, remove whitespace or angle brackets
    const cleanEmail = rawEmail.replace(/[<>]/g, "").trim().toLowerCase();
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    const isValidEmail = emailRegex.test(cleanEmail);

    let status: "valid" | "warning" = "valid";
    let note: string | undefined;

    if (!isValidEmail) {
      status = "warning";
      note = "Invalid email format";
    } else if (!cleanName || cleanName.length < 2) {
      status = "warning";
      note = "Missing or very short recipient name";
    }

    if (cleanName !== rawName) {
      correctedCount++;
    }

    attendees.push({
      name: cleanName || rawName || "Attendee",
      email: cleanEmail,
      organization: rawOrg ? rawOrg.trim() : undefined,
      category: rawCategory ? rawCategory.trim() : undefined,
      status,
      note,
    });
  }

  const validCount = attendees.filter((a) => a.status === "valid").length;

  return {
    attendees,
    stats: {
      total: attendees.length,
      valid: validCount,
      corrected: correctedCount,
    },
  };
}

// -------------------------------------------------------------
// 4. Google Automatic Email Generation
// -------------------------------------------------------------

export type EmailGenerationPurpose =
  | "event_update"
  | "schedule_reminder"
  | "venue_details"
  | "pre_event_checklist"
  | "payment_reminder"
  | "post_event_certificates"
  | "registration_confirmation"
  | "certificate_delivery";

export interface GeneratedEmailResult {
  subject: string;
  body: string;
  source: "gemini" | "template";
}

export async function generateEmailWithAI(params: {
  purpose?: EmailGenerationPurpose | string;
  eventName: string;
  eventDate?: string | null;
  eventTime?: string | null;
  venue?: string | null;
  organizationName?: string | null;
  audience?: string | null;
  recipientName?: string | null;
  recipientCategory?: string | null;
  customPrompt?: string | null;
}): Promise<GeneratedEmailResult> {
  const purpose = String(params.purpose || "event_update");
  const eventName = params.eventName.trim() || "your upcoming event";
  const orgName = params.organizationName?.trim() || "ProofPass Organizer";
  const audience = params.audience?.trim() || "all registrants";
  const recipientCategory = params.recipientCategory?.trim() || "Participant";

  const systemPrompt = `You are a clear, professional event communications assistant writing emails on behalf of an event organizer using ProofPass.
Generate a crisp, engaging email in JSON with this exact structure:
{
  "subject": string (concise, compelling subject line under 80 characters, no spammy all-caps),
  "body": string (clean multi-paragraph plain text body with clear line breaks, no HTML tags, no markdown code blocks, ready to send directly to recipients; do not include a "Subject:" prefix inside body)
}
Keep the tone warm, trustworthy, and actionable. Reference only the real event details provided.`;

  const promptDetails = [
    `Purpose: ${purpose}`,
    `Event Name: ${eventName}`,
    `Organization: ${orgName}`,
    params.eventDate ? `Date: ${params.eventDate}` : null,
    params.eventTime ? `Time: ${params.eventTime}` : null,
    params.venue ? `Venue / Platform: ${params.venue}` : null,
    `Audience: ${audience}`,
    params.recipientName ? `Recipient Name: ${params.recipientName}` : null,
    purpose === "certificate_delivery" ? `Award Category: ${recipientCategory}` : null,
    params.customPrompt ? `Organizer Instructions: ${params.customPrompt}` : null,
  ]
    .filter(Boolean)
    .join("\n");

  const geminiResult = await callGemini(promptDetails, systemPrompt);
  if (geminiResult) {
    try {
      const parsed = JSON.parse(geminiResult) as { subject?: unknown; body?: unknown };
      if (typeof parsed.subject === "string" && parsed.subject.trim() && typeof parsed.body === "string" && parsed.body.trim()) {
        return {
          subject: parsed.subject.trim(),
          body: parsed.body.trim(),
          source: "gemini",
        };
      }
    } catch {
      // Fall back to deterministic copy
    }
  }

  return fallbackGenerateEmail({
    purpose,
    eventName,
    eventDate: params.eventDate,
    eventTime: params.eventTime,
    venue: params.venue,
    orgName,
    audience,
    recipientCategory,
    customPrompt: params.customPrompt,
  });
}

function fallbackGenerateEmail(params: {
  purpose: string;
  eventName: string;
  eventDate?: string | null;
  eventTime?: string | null;
  venue?: string | null;
  orgName: string;
  audience: string;
  recipientCategory: string;
  customPrompt?: string | null;
}): GeneratedEmailResult {
  const logistics = [
    params.eventDate ? `Date: ${params.eventDate}` : null,
    params.eventTime ? `Time: ${params.eventTime}` : null,
    params.venue ? `Venue / Link: ${params.venue}` : null,
  ]
    .filter(Boolean)
    .join("\n");

  if (params.purpose === "registration_confirmation") {
    return {
      subject: `You're confirmed for ${params.eventName}`,
      body: [
        `Thank you for registering for ${params.eventName} hosted by ${params.orgName}.`,
        logistics ? `\nEvent Details:\n${logistics}` : "",
        `\nKeep your receipt handy—we look forward to seeing you there!`,
      ]
        .filter(Boolean)
        .join("\n"),
      source: "template",
    };
  }

  if (params.purpose === "certificate_delivery") {
    return {
      subject: `Your ${params.recipientCategory} certificate for ${params.eventName} is ready`,
      body: `Congratulations! Your verified ${params.recipientCategory} certificate for ${params.eventName} from ${params.orgName} has been issued. Your personalized PDF is attached, and anyone can verify its authenticity instantly via ProofPass.`,
      source: "template",
    };
  }

  if (params.purpose === "payment_reminder") {
    return {
      subject: `Action needed: Complete your registration for ${params.eventName}`,
      body: [
        `Your registration for ${params.eventName} is currently awaiting payment confirmation.`,
        logistics ? `\nEvent Schedule:\n${logistics}` : "",
        params.customPrompt ? `\nNote from ${params.orgName}: ${params.customPrompt}` : "",
        `\nPlease complete your payment at your earliest convenience to lock in your spot.`,
      ]
        .filter(Boolean)
        .join("\n"),
      source: "template",
    };
  }

  if (params.purpose === "post_event_certificates") {
    return {
      subject: `Thank you for attending ${params.eventName} — Credentials & Next Steps`,
      body: [
        `Thank you for being part of ${params.eventName} with ${params.orgName}!`,
        `\nVerified digital credentials and certificates are being finalized and will be delivered directly to checked-in attendees.`,
        params.customPrompt ? `\nAdditional note: ${params.customPrompt}` : "",
        `\nStay tuned for your ProofPass verification link!`,
      ]
        .filter(Boolean)
        .join("\n"),
      source: "template",
    };
  }

  if (params.purpose === "pre_event_checklist" || params.purpose === "schedule_reminder" || params.purpose === "venue_details") {
    return {
      subject: `Important reminder for ${params.eventName}`,
      body: [
        `Here is a quick update ahead of ${params.eventName} (${params.audience}).`,
        logistics ? `\nConfirmed Details:\n${logistics}` : "",
        params.customPrompt ? `\nInstructions:\n${params.customPrompt}` : `\nPlease arrive 15 minutes early with your registration receipt ready for quick check-in.`,
        `\nBest regards,\n${params.orgName}`,
      ]
        .filter(Boolean)
        .join("\n"),
      source: "template",
    };
  }

  return {
    subject: `${params.eventName} — Important Organizer Update`,
    body: [
      `We have an update regarding ${params.eventName} from ${params.orgName}.`,
      params.customPrompt ? `\n${params.customPrompt}` : "",
      logistics ? `\nEvent Info:\n${logistics}` : "",
      `\nBest regards,\n${params.orgName}`,
    ]
      .filter(Boolean)
      .join("\n"),
    source: "template",
  };
}
