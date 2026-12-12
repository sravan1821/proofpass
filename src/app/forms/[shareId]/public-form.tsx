"use client";

/* eslint-disable @next/next/no-img-element */

import { useState } from "react";
import { Star } from "lucide-react";
import type { FormField } from "@/lib/form-builder/types";

interface PublicFormClientProps {
  form: {
    id: string;
    title: string;
    description: string | null;
    fields_json: FormField[];
    settings_json: Record<string, unknown>;
    status: string;
    share_id: string;
    org_name?: string;
  };
}

export function PublicFormClient({ form }: PublicFormClientProps) {
  const [values, setValues] = useState<Record<string, unknown>>({});
  const [loading, setLoading] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState("");
  const [confirmMessage, setConfirmMessage] = useState("");

  const fields = form.fields_json || [];
  const settings = form.settings_json || {};

  function setValue(fieldId: string, value: unknown) {
    setValues((prev) => ({ ...prev, [fieldId]: value }));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();

    // Check required fields
    for (const field of fields) {
      if (field.required && !values[field.id] && field.type !== "section_header" && field.type !== "image_banner") {
        setError(`"${field.label}" is required.`);
        return;
      }
    }

    setError("");
    setLoading(true);

    try {
      const res = await fetch(`/api/forms/${form.share_id}/submit`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ data: values }),
      });
      const result = await res.json();

      if (result.error) {
        setError(result.error);
      } else {
        setSubmitted(true);
        setConfirmMessage(result.confirmationMessage || "Thank you for your response!");
      }
    } catch {
      setError("Something went wrong. Please try again.");
    }

    setLoading(false);
  }

  if (form.status !== "published") {
    return (
      <div style={{ minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center", background: "#080808", padding: "24px" }}>
        <div className="glass-card" style={{ textAlign: "center", padding: "40px", maxWidth: "480px" }}>
          <h2 className="font-display uppercase" style={{ fontSize: "1.4rem", fontWeight: 700, color: "#ffffff", marginBottom: "8px" }}>Form Closed</h2>
          <p style={{ color: "var(--muted-foreground)" }}>{(settings.closedMessage as string) || "This form is no longer accepting responses."}</p>
        </div>
      </div>
    );
  }

  if (submitted) {
    return (
      <div style={{ minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center", background: "#080808", padding: "24px" }}>
        <div className="glass-card" style={{ textAlign: "center", padding: "40px", maxWidth: "500px" }}>
          <div style={{ width: "60px", height: "60px", borderRadius: "50%", background: "rgba(52,211,153,0.12)", border: "1px solid rgba(52,211,153,0.3)", display: "inline-flex", alignItems: "center", justifyContent: "center", marginBottom: "16px" }}>
            <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="#34d399" strokeWidth="2.5"><path d="M20 6L9 17l-5-5"/></svg>
          </div>
          <h2 className="font-display uppercase" style={{ fontSize: "1.4rem", fontWeight: 700, color: "#ffffff", marginBottom: "8px" }}>Response Submitted!</h2>
          <p style={{ color: "var(--muted-foreground)" }}>{confirmMessage}</p>
        </div>
      </div>
    );
  }

  return (
    <div style={{ minHeight: "100vh", background: "#080808", padding: "40px 16px" }}>
      <div style={{ maxWidth: "640px", margin: "0 auto" }}>
        {/* Form Header */}
        <div className="glass-card" style={{ padding: "32px", marginBottom: "16px", borderTop: "4px solid #d41514" }}>
          <h1 className="font-display uppercase" style={{ fontSize: "1.5rem", fontWeight: 700, color: "#ffffff", marginBottom: "8px" }}>{form.title}</h1>
          {form.description && <p style={{ color: "var(--muted-foreground)", lineHeight: 1.6 }}>{form.description}</p>}
        </div>

        <form onSubmit={handleSubmit}>
          {error && (
            <div style={{ background: "rgba(212,21,20,0.12)", border: "1px solid rgba(212,21,20,0.32)", borderRadius: "12px", padding: "12px 16px", marginBottom: "16px", color: "#ff7a79", fontSize: "0.875rem" }}>
              {error}
            </div>
          )}

          {fields.map((field) => (
            <div key={field.id} className="glass-card" style={{ padding: "24px", marginBottom: "12px" }}>
              {field.type === "section_header" ? (
                <>
                  <h3 style={{ fontSize: "1.1rem", fontWeight: 600, color: "#ffffff" }}>{field.label}</h3>
                  {field.description && <p style={{ color: "var(--muted-foreground)", fontSize: "0.875rem", marginTop: "4px" }}>{field.description}</p>}
                </>
              ) : field.type === "image_banner" ? (
                field.imageUrl && <img src={field.imageUrl} alt={field.label} style={{ width: "100%", borderRadius: "8px" }} />
              ) : (
                <>
                  <label style={{ display: "block", fontWeight: 500, color: "#cdcbca", marginBottom: "8px", fontSize: "0.95rem" }}>
                    {field.label}
                    {field.required && <span style={{ color: "#d41514" }}> *</span>}
                  </label>

                  {(field.type === "short_text" || field.type === "email" || field.type === "phone") && (
                    <input
                      type={field.type === "email" ? "email" : field.type === "phone" ? "tel" : "text"}
                      value={(values[field.id] as string) || ""}
                      onChange={(e) => setValue(field.id, e.target.value)}
                      placeholder={field.placeholder}
                      className="input-field"
                    />
                  )}

                  {field.type === "long_text" && (
                    <textarea
                      value={(values[field.id] as string) || ""}
                      onChange={(e) => setValue(field.id, e.target.value)}
                      placeholder={field.placeholder}
                      rows={4}
                      className="input-field"
                      style={{ resize: "vertical" }}
                    />
                  )}

                  {field.type === "number" && (
                    <input
                      type="number"
                      value={(values[field.id] as string) || ""}
                      onChange={(e) => setValue(field.id, e.target.value)}
                      min={field.minValue}
                      max={field.maxValue}
                      className="input-field"
                    />
                  )}

                  {field.type === "dropdown" && (
                    <select
                      value={(values[field.id] as string) || ""}
                      onChange={(e) => setValue(field.id, e.target.value)}
                      className="input-field"
                    >
                      <option value="">Select...</option>
                      {field.options?.map((opt) => <option key={opt} value={opt}>{opt}</option>)}
                    </select>
                  )}

                  {field.type === "radio" && (
                    <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
                      {field.options?.map((opt) => (
                        <label key={opt} style={{ display: "flex", alignItems: "center", gap: "8px", cursor: "pointer", fontSize: "0.95rem", color: "#f4f2ef" }}>
                          <input type="radio" name={field.id} value={opt} checked={values[field.id] === opt} onChange={() => setValue(field.id, opt)} style={{ accentColor: "#d41514" }} />
                          {opt}
                        </label>
                      ))}
                    </div>
                  )}

                  {field.type === "checkbox" && (
                    <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
                      {field.options?.map((opt) => (
                        <label key={opt} style={{ display: "flex", alignItems: "center", gap: "8px", cursor: "pointer", fontSize: "0.95rem", color: "#f4f2ef" }}>
                          <input
                            type="checkbox"
                            checked={((values[field.id] as string[]) || []).includes(opt)}
                            onChange={(e) => {
                              const current = (values[field.id] as string[]) || [];
                              setValue(field.id, e.target.checked ? [...current, opt] : current.filter((v) => v !== opt));
                            }}
                            style={{ accentColor: "#d41514" }}
                          />
                          {opt}
                        </label>
                      ))}
                    </div>
                  )}

                  {field.type === "date" && (
                    <input type="date" value={(values[field.id] as string) || ""} onChange={(e) => setValue(field.id, e.target.value)} className="input-field" />
                  )}

                  {field.type === "time" && (
                    <input type="time" value={(values[field.id] as string) || ""} onChange={(e) => setValue(field.id, e.target.value)} className="input-field" />
                  )}

                  {field.type === "rating" && (
                    <div style={{ display: "flex", gap: "4px" }}>
                      {Array.from({ length: field.ratingScale || 5 }, (_, i) => i + 1).map((star) => (
                        <button
                          key={star}
                          type="button"
                          onClick={() => setValue(field.id, star)}
                          style={{ background: "none", border: "none", fontSize: "1.5rem", cursor: "pointer", opacity: star <= ((values[field.id] as number) || 0) ? 1 : 0.3 }}
                        >
                          <Star size={22} fill={star <= ((values[field.id] as number) || 0) ? "#f5c451" : "transparent"} color="#f5c451" />
                        </button>
                      ))}
                    </div>
                  )}

                  {field.type === "file_upload" && (
                    <input type="file" onChange={(e) => setValue(field.id, e.target.files?.[0]?.name || "")} className="input-field" />
                  )}
                </>
              )}
            </div>
          ))}

          <button
            type="submit"
            disabled={loading}
            className="btn-primary"
            style={{ width: "100%", padding: "14px 32px" }}
          >
            {loading ? "Submitting..." : "Submit"}
          </button>
        </form>

        <p className="font-mono" style={{ textAlign: "center", marginTop: "24px", fontSize: "0.75rem", letterSpacing: "0.14em", textTransform: "uppercase", color: "#9d9b99" }}>
          Powered by <strong style={{ color: "#cdcbca" }}>ProofPass</strong>
        </p>
      </div>
    </div>
  );
}
