import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { generateEmailWithAI } from "@/lib/ai/gemini";

export async function POST(request: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();
    const {
      purpose,
      eventName,
      eventDate,
      eventTime,
      venue,
      audience,
      recipientCategory,
      customPrompt,
    } = body as Record<string, unknown>;

    if (!eventName || typeof eventName !== "string") {
      return NextResponse.json({ error: "Event name is required." }, { status: 400 });
    }

    const result = await generateEmailWithAI({
      purpose: typeof purpose === "string" ? purpose : "event_update",
      eventName: eventName.trim(),
      eventDate: typeof eventDate === "string" ? eventDate : null,
      eventTime: typeof eventTime === "string" ? eventTime : null,
      venue: typeof venue === "string" ? venue : null,
      organizationName: user.orgName || user.fullName || "ProofPass",
      audience: typeof audience === "string" ? audience : null,
      recipientCategory: typeof recipientCategory === "string" ? recipientCategory : null,
      customPrompt: typeof customPrompt === "string" ? customPrompt : null,
    });

    return NextResponse.json(result);
  } catch (error) {
    console.error("Google AI email generation error:", error);
    return NextResponse.json(
      { error: "Failed to generate email copy. Please try again." },
      { status: 500 },
    );
  }
}
