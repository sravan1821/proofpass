import { NextRequest, NextResponse } from "next/server";
import { generateFormWithAI } from "@/lib/ai/gemini";
import { getCurrentUser } from "@/lib/auth";

export async function POST(request: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();
    const prompt = body.prompt;
    const eventContext = body.eventContext;

    if (!prompt || typeof prompt !== "string" || !prompt.trim()) {
      return NextResponse.json({ error: "Please provide a description or prompt for the form." }, { status: 400 });
    }

    const result = await generateFormWithAI(prompt.trim(), eventContext);
    return NextResponse.json(result);
  } catch (error) {
    console.error("AI form generation error:", error);
    return NextResponse.json(
      { error: "Failed to generate form. Please try again." },
      { status: 500 }
    );
  }
}
