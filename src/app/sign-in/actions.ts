"use server";

import { findProfile, verifyPassword } from "@/lib/auth/mongo";
import { createUserSession, clearUserSession } from "@/lib/auth/session";
import { getPostSignInRedirect } from "@/lib/auth";
import { redirect } from "next/navigation";

export async function signInAction(formData: FormData) {
  try {
    const email = formData.get("email") as string;
    const password = formData.get("password") as string;

    if (!email || !password) {
      return { error: "Email and password are required." };
    }

    const user = await verifyPassword(email, password);
    if (!user) {
      return { error: "Invalid email or password." };
    }

    const profile = await findProfile({ auth_user_id: user.id });
    if (!profile) {
      return { error: "Profile not found. Please contact support." };
    }

    if (profile.approval_status === "rejected") {
      return { error: "Your application has been rejected. Please contact support." };
    }

    await createUserSession({ id: user.id, email: user.email });

    const redirectTo = getPostSignInRedirect({
      role: profile.role as "super_admin" | "organizer",
      approval_status: profile.approval_status as
        | "submitted"
        | "under_review"
        | "approved"
        | "rejected"
        | "suspended"
        | "revoked",
    });

    return { success: true, redirectTo };
  } catch (error) {

    console.error("[SignInAction Error]", error);

    const message = error instanceof Error ? error.message : String(error);
    const errorStr = String(error);

    if (message.includes("AUTH_SECRET") || errorStr.includes("AUTH_SECRET")) {
      return { error: "Authentication secret is missing. Please set AUTH_SECRET in your environment variables." };
    }

    if (
      message.includes("ENOTFOUND") ||
      message.includes("querySrv") ||
      message.includes("EAI_AGAIN") ||
      errorStr.includes("ENOTFOUND") ||
      errorStr.includes("querySrv")
    ) {
      return {
        error:
          "Cannot resolve the MongoDB host configured in MONGODB_URI (DNS lookup failed). Verify your Atlas cluster is active or update MONGODB_URI in .env / .env.local.",
      };
    }

    if (
      message.includes("MONGODB") ||
      message.includes("ECONNREFUSED") ||
      message.includes("MongoServerSelectionError") ||
      message.includes("timed out") ||
      errorStr.includes("MongoServerSelectionError") ||
      errorStr.includes("MongoNetworkTimeoutError")
    ) {
      return { error: "Database connection timed out. Please verify your internet connection or MongoDB Atlas network access and try again." };
    }

    return { error: message || "Unable to sign in right now. Please try again." };
  }
}

export async function signOutAction() {
  await clearUserSession();
  redirect("/");
}
