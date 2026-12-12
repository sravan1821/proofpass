import { NextRequest, NextResponse } from "next/server";
import { cleanAttendeeData } from "@/lib/ai/gemini";
import { getCurrentUser } from "@/lib/auth";

export async function POST(request: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();
    const rawData = body.rawData;

    if (!rawData || typeof rawData !== "string" || !rawData.trim()) {
      return NextResponse.json({ error: "Please provide attendee data to clean." }, { status: 400 });
    }

    const result = cleanAttendeeData(rawData);
    return NextResponse.json(result);
  } catch (error) {
    console.error("AI clean attendees error:", error);
    return NextResponse.json(
      { error: "Failed to parse attendee data." },
      { status: 500 }
    );
  }
}
