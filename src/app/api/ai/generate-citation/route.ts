import { NextRequest, NextResponse } from "next/server";
import { generateCertificateCopy } from "@/lib/ai/gemini";
import { getCurrentUser } from "@/lib/auth";

export async function POST(request: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();
    const { eventName, eventType, recipientRole, customContext } = body;

    if (!eventName || typeof eventName !== "string") {
      return NextResponse.json({ error: "Event name is required." }, { status: 400 });
    }

    const result = await generateCertificateCopy({
      eventName: eventName.trim(),
      eventType,
      recipientRole,
      customContext,
    });

    return NextResponse.json(result);
  } catch (error) {
    console.error("AI certificate copy generation error:", error);
    return NextResponse.json(
      { error: "Failed to generate certificate copy. Please try again." },
      { status: 500 }
    );
  }
}
