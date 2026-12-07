// Small helpers for showing stored values to people.

import { EMPLOYMENT_TYPE_LABELS } from "@/lib/validation";

// Dates of birth etc. are stored as midnight UTC, so we format them in UTC
// too. Otherwise someone in California would see the day before.
export function formatDate(date: Date | null): string | null {
  if (!date) return null;
  return date.toLocaleDateString("en-US", { dateStyle: "long", timeZone: "UTC" });
}

export function formatEmploymentType(value: string): string {
  return EMPLOYMENT_TYPE_LABELS[value as keyof typeof EMPLOYMENT_TYPE_LABELS] ?? value;
}
