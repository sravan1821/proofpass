"use client";

import { useState } from "react";
import { Bot, CalendarDays, CheckCircle2, ClipboardCheck, FileText, LayoutTemplate, Loader2, MessageSquareText, Sparkles, Wand2 } from "lucide-react";
import { createFormAction } from "../actions";
import type { FormField } from "@/lib/form-builder/types";

interface NewFormClientProps {
  events: Array<{ id: string; name: string; start_date?: string | null; status?: string | null }>;
}

const TEMPLATES = [
  {
    value: "registration",
    label: "Registration",
    description: "Full name, email, phone, organization, and intent fields.",
    icon: <ClipboardCheck size={18} />,
  },
  {
    value: "check_in",
    label: "Check-in",
    description: "Fast event-day capture for attendees at the door.",
    icon: <CalendarDays size={18} />,
  },
  {
    value: "feedback",
    label: "Feedback",
    description: "Ratings plus open-ended responses after the event.",
    icon: <MessageSquareText size={18} />,
  },
  {
    value: "blank",
    label: "Blank Builder",
    description: "Start from scratch and design every field yourself.",
    icon: <LayoutTemplate size={18} />,
  },
] as const;

const AI_SUGGESTIONS = [
  "Hackathon registration with team size, tech stack, and GitHub profile",
  "AI Workshop feedback survey with ratings and takeaway questions",
  "Speaker & Mentor application with bio, talk topic, and LinkedIn",
  "Conference attendee RSVP with dietary preferences and attendance mode",
];

export function NewFormClient({ events }: NewFormClientProps) {
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [selectedTemplate, setSelectedTemplate] = useState<(typeof TEMPLATES)[number]["value"] | "ai">("registration");
  
  // AI states
  const [aiPrompt, setAiPrompt] = useState("");
  const [generatingAi, setGeneratingAi] = useState(false);
  const [aiSuccessMsg, setAiSuccessMsg] = useState("");
  const [aiFields, setAiFields] = useState<FormField[] | null>(null);

  // Form input states (allows AI auto-fill)
  const [title, setTitle] = useState("Event Registration Form");
  const [description, setDescription] = useState("Collect registrations, basic attendee details, and planning context before the event.");
  const [selectedEventId, setSelectedEventId] = useState("");

  async function handleGenerateAi() {
    if (!aiPrompt.trim()) return;
    setGeneratingAi(true);
    setError("");
    setAiSuccessMsg("");

    const selectedEvent = events.find((e) => e.id === selectedEventId);

    try {
      const res = await fetch("/api/ai/generate-form", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          prompt: aiPrompt,
          eventContext: selectedEvent ? selectedEvent.name : undefined,
        }),
      });

      const data = await res.json();
      if (!res.ok || data.error) {
        throw new Error(data.error || "Failed to generate form");
      }

      setTitle(data.title || title);
      setDescription(data.description || description);
      setAiFields(data.fields);
      setSelectedTemplate("ai");
      setAiSuccessMsg(`✨ Generated ${data.fields.length} smart fields tailored to your prompt!`);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Error generating form with AI");
    } finally {
      setGeneratingAi(false);
    }
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setLoading(true);
    const formData = new FormData(event.currentTarget);
    if (aiFields && selectedTemplate === "ai") {
      formData.set("customFields", JSON.stringify(aiFields));
    }
    const result = await createFormAction(formData);
    if (result?.error) {
      setError(result.error);
      setLoading(false);
    }
  }

  return (
    <div style={{ maxWidth: "1180px" }}>
      <div style={{ marginBottom: "28px" }}>
        <div style={{ display: "flex", gap: "10px", alignItems: "center", marginBottom: "14px" }}>
          <span className="badge badge-info">Google-Forms style builder</span>
          <span className="badge" style={{ background: "rgba(212,21,20,0.14)", color: "#f4f2ef", border: "1px solid rgba(212,21,20,0.35)" }}>
            <Sparkles size={12} style={{ display: "inline", marginRight: "4px", color: "#d41514" }} /> AI Copilot Enabled
          </span>
        </div>
        <h1 className="text-3xl font-bold" style={{ marginBottom: "10px", maxWidth: "700px", lineHeight: 1.05 }}>
          Launch a registration flow that feels polished before you even open the builder.
        </h1>
        <p style={{ color: "var(--muted-foreground)", maxWidth: "760px", lineHeight: 1.7 }}>
          Create an event-linked form, prompt the AI Copilot to generate fields automatically, or pick a starter template.
        </p>
      </div>

      {/* AI Copilot Prompt Bar */}
      <div
        className="glass-card"
        style={{
          padding: "24px",
          marginBottom: "28px",
          background: "linear-gradient(135deg, rgba(212,21,20,0.10) 0%, rgba(205,203,202,0.06) 100%)",
          border: "1px solid rgba(212,21,20,0.25)",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: "10px", marginBottom: "12px" }}>
          <div style={{ background: "linear-gradient(135deg, #d41514, #7a0c0b)", padding: "6px", borderRadius: "8px", color: "#fff" }}>
            <Wand2 size={18} />
          </div>
          <div>
            <h2 className="font-bold text-base">Generate Form with AI Copilot</h2>
            <p style={{ fontSize: "0.82rem", color: "var(--muted-foreground)", margin: 0 }}>
              Describe what information you want to collect, and AI will configure the questions, input types, and options for you.
            </p>
          </div>
        </div>

        <div style={{ display: "flex", gap: "10px", alignItems: "center", marginTop: "14px" }}>
          <input
            type="text"
            className="input-field"
            placeholder="e.g. AI Hackathon RSVP with team name, project category, GitHub URL, and meal requirements..."
            value={aiPrompt}
            onChange={(e) => setAiPrompt(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                handleGenerateAi();
              }
            }}
            style={{ flex: 1 }}
          />
          <button
            type="button"
            onClick={handleGenerateAi}
            disabled={generatingAi || !aiPrompt.trim()}
            className="btn-primary"
            style={{
              display: "flex",
              alignItems: "center",
              gap: "8px",
              background: "linear-gradient(135deg, #d41514 0%, #7a0c0b 100%)",
              whiteSpace: "nowrap",
            }}
          >
            {generatingAi ? (
              <>
                <Loader2 size={16} className="animate-spin" /> Generating...
              </>
            ) : (
              <>
                <Sparkles size={16} /> Generate Form
              </>
            )}
          </button>
        </div>

        {/* Quick prompt pills */}
        <div style={{ display: "flex", flexWrap: "wrap", gap: "8px", marginTop: "12px" }}>
          <span style={{ fontSize: "0.75rem", color: "var(--muted-foreground)", alignSelf: "center" }}>Quick prompts:</span>
          {AI_SUGGESTIONS.map((suggestion) => (
            <button
              key={suggestion}
              type="button"
              onClick={() => setAiPrompt(suggestion)}
              style={{
                fontSize: "0.74rem",
                padding: "4px 10px",
                borderRadius: "20px",
                background: "rgba(255,255,255,0.04)",
                border: "1px solid rgba(255,255,255,0.08)",
                color: "var(--muted-foreground)",
                cursor: "pointer",
                textAlign: "left",
              }}
            >
              {suggestion}
            </button>
          ))}
        </div>

        {aiSuccessMsg ? (
          <div style={{ marginTop: "14px", display: "flex", alignItems: "center", gap: "8px", color: "var(--success)", fontSize: "0.85rem" }}>
            <CheckCircle2 size={16} />
            <span>{aiSuccessMsg}</span>
          </div>
        ) : null}
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "1.25fr 0.9fr", gap: "24px", alignItems: "start" }}>
        <div className="glass-card" style={{ padding: "30px" }}>
          <form onSubmit={handleSubmit}>
            {error ? (
              <div style={{ background: "rgba(239,68,68,0.1)", border: "1px solid rgba(239,68,68,0.2)", borderRadius: "12px", padding: "12px 14px", marginBottom: "20px", color: "var(--danger)", fontSize: "0.875rem" }}>
                {error}
              </div>
            ) : null}

            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "16px", marginBottom: "18px" }}>
              <div>
                <label style={{ display: "block", marginBottom: "6px", fontSize: "0.82rem", fontWeight: 500, color: "var(--muted-foreground)" }}>Form Title *</label>
                <input
                  type="text"
                  name="title"
                  required
                  className="input-field"
                  placeholder="AI Summit Registration"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                />
              </div>
              <div>
                <label style={{ display: "block", marginBottom: "6px", fontSize: "0.82rem", fontWeight: 500, color: "var(--muted-foreground)" }}>Link to Event</label>
                <select
                  name="eventId"
                  className="input-field"
                  value={selectedEventId}
                  onChange={(e) => setSelectedEventId(e.target.value)}
                >
                  <option value="">Standalone form</option>
                  {events.map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.name}{item.start_date ? ` · ${new Date(item.start_date).toLocaleDateString()}` : ""}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div style={{ marginBottom: "22px" }}>
              <label style={{ display: "block", marginBottom: "6px", fontSize: "0.82rem", fontWeight: 500, color: "var(--muted-foreground)" }}>Description</label>
              <textarea
                name="description"
                className="input-field"
                rows={3}
                placeholder="Tell attendees what this form is for, what happens after submission, and any deadlines."
                style={{ resize: "vertical" }}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
              />
            </div>

            <div style={{ marginBottom: "24px" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "10px" }}>
                <label style={{ fontSize: "0.82rem", fontWeight: 500, color: "var(--muted-foreground)" }}>Starter Blueprint</label>
                {aiFields ? (
                  <span style={{ fontSize: "0.74rem", color: "#d41514", fontWeight: 600 }}>AI Blueprint Active</span>
                ) : (
                  <span style={{ fontSize: "0.74rem", color: "var(--muted-foreground)" }}>Choose template</span>
                )}
              </div>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px" }}>
                {aiFields ? (
                  <label
                    style={{
                      display: "block",
                      border: selectedTemplate === "ai" ? "1px solid rgba(212,21,20,0.6)" : "1px solid var(--border)",
                      background: selectedTemplate === "ai" ? "rgba(212,21,20,0.12)" : "rgba(255,255,255,0.02)",
                      borderRadius: "18px",
                      padding: "16px",
                      cursor: "pointer",
                      gridColumn: "span 2",
                    }}
                  >
                    <input
                      type="radio"
                      name="template"
                      value="ai"
                      checked={selectedTemplate === "ai"}
                      onChange={() => setSelectedTemplate("ai")}
                      style={{ display: "none" }}
                    />
                    <div style={{ display: "flex", alignItems: "center", gap: "10px", marginBottom: "6px", color: selectedTemplate === "ai" ? "var(--foreground)" : "var(--muted-foreground)" }}>
                      <span style={{ color: "#d41514" }}><Sparkles size={18} /></span>
                      <span className="font-semibold">AI Generated Custom Form ({aiFields.length} fields)</span>
                    </div>
                    <p style={{ fontSize: "0.82rem", color: "var(--muted-foreground)", lineHeight: 1.6, margin: 0 }}>
                      Pre-populated from your AI prompt: {aiFields.map((f) => f.label).slice(0, 4).join(", ")}...
                    </p>
                  </label>
                ) : null}

                {TEMPLATES.map((template) => {
                  const selected = selectedTemplate === template.value;
                  return (
                    <label
                      key={template.value}
                      style={{
                        display: "block",
                        border: selected ? "1px solid rgba(212,21,20,0.55)" : "1px solid var(--border)",
                        background: selected ? "rgba(212,21,20,0.10)" : "rgba(255,255,255,0.02)",
                        borderRadius: "18px",
                        padding: "16px",
                        cursor: "pointer",
                      }}
                    >
                      <input
                        type="radio"
                        name="template"
                        value={template.value}
                        checked={selected}
                        onChange={() => setSelectedTemplate(template.value)}
                        style={{ display: "none" }}
                      />
                      <div style={{ display: "flex", alignItems: "center", gap: "10px", marginBottom: "8px", color: selected ? "var(--foreground)" : "var(--muted-foreground)" }}>
                        <span style={{ color: "var(--primary-soft)" }}>{template.icon}</span>
                        <span className="font-semibold">{template.label}</span>
                      </div>
                      <p style={{ fontSize: "0.82rem", color: "var(--muted-foreground)", lineHeight: 1.6, margin: 0 }}>{template.description}</p>
                    </label>
                  );
                })}
              </div>
            </div>

            <button type="submit" className="btn-primary" disabled={loading || generatingAi} style={{ width: "100%" }}>
              {loading ? "Creating..." : "Create Form and Open Builder"}
            </button>
          </form>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: "18px" }}>
          <div className="glass-card" style={{ padding: "24px" }}>
            <div className="inline-flex items-center gap-2" style={{ marginBottom: "12px", color: "var(--primary-soft)" }}>
              <Bot size={18} />
              <span className="font-semibold">Smart Form Copilot</span>
            </div>
            <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
              {[
                "Prompt AI to structure multi-question hackathon or workshop forms in seconds.",
                "Questions automatically include the best input types (dropdowns, checkboxes, ratings, or text).",
                "Once in the builder, you can reorder, edit labels, or add custom validation.",
              ].map((point) => (
                <div key={point} style={{ padding: "12px 14px", borderRadius: "14px", background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.06)", color: "var(--muted-foreground)", lineHeight: 1.6 }}>
                  {point}
                </div>
              ))}
            </div>
          </div>

          <div className="glass-card" style={{ padding: "24px" }}>
            <div className="inline-flex items-center justify-between" style={{ marginBottom: "12px", width: "100%" }}>
              <div className="inline-flex items-center gap-2" style={{ color: "var(--primary-soft)" }}>
                <FileText size={18} />
                <span className="font-semibold">Fields Preview</span>
              </div>
              {aiFields && selectedTemplate === "ai" ? (
                <span className="badge badge-success" style={{ fontSize: "0.72rem" }}>AI Generated</span>
              ) : null}
            </div>
            <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
              {(aiFields && selectedTemplate === "ai"
                ? aiFields.map((f) => `${f.label} (${f.type})`)
                : selectedTemplate === "registration"
                  ? ["Full Name", "Email Address", "Phone Number", "College / Organization", "Why do you want to attend?"]
                  : selectedTemplate === "check_in"
                    ? ["Full Name", "Email Address", "Registration ID"]
                    : selectedTemplate === "feedback"
                      ? ["Full Name", "Event Rating", "What worked well?", "What should we improve?"]
                      : ["Blank canvas"]
              ).map((field, idx) => (
                <div key={idx} style={{ padding: "11px 14px", borderRadius: "14px", background: "rgba(9,17,32,0.9)", border: "1px solid var(--border)", fontSize: "0.88rem", display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                  <span>{field}</span>
                  {aiFields && selectedTemplate === "ai" ? (
                    <span style={{ fontSize: "0.72rem", color: "var(--primary-soft)" }}>AI</span>
                  ) : null}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
