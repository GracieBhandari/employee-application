import { z } from "zod";

// ---------------------------------------------------------------------------
// Validation rules for the application form.
//
// We use a library called Zod. A Zod "schema" describes what valid data
// looks like. We can then ask Zod "is this data valid?" and it gives back
// either the cleaned-up data or a list of problems, one per field.
//
// This file does not depend on the browser, so the SAME rules can run in
// the browser (to give quick feedback) and on the server (because we must
// never trust data just because it came from the browser).
// ---------------------------------------------------------------------------

// Reusable building blocks -------------------------------------------------

// A required text field: trims spaces, then must not be empty.
const requiredText = (label: string, max = 100) =>
  z
    .string()
    .trim()
    .min(1, `${label} is required.`)
    .max(max, `${label} must be ${max} characters or fewer.`);

// An optional text field: trims spaces; an empty box is allowed.
const optionalText = (label: string, max = 100) =>
  z.string().trim().max(max, `${label} must be ${max} characters or fewer.`);

// <input type="date"> always gives us text shaped like "2026-12-07".
const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

// Checks that a "YYYY-MM-DD" string is a real calendar date
// (for example, rejects "2026-02-31").
function isRealDate(value: string): boolean {
  if (!DATE_PATTERN.test(value)) return false;
  const date = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().startsWith(value);
}

const requiredDate = (label: string) =>
  z
    .string()
    .trim()
    .min(1, `${label} is required.`)
    .refine(isRealDate, `${label} must be a valid date.`);

const optionalDate = (label: string) =>
  z
    .string()
    .trim()
    .refine((v) => v === "" || isRealDate(v), `${label} must be a valid date.`);

// Today's date as "YYYY-MM-DD", used to stop birth dates in the future.
function today(): string {
  return new Date().toISOString().slice(0, 10);
}

// Choices for the radio buttons and drop-downs ----------------------------

export const EMPLOYMENT_TYPES = ["FULL_TIME", "PART_TIME", "CONTRACT"] as const;

export const EMPLOYMENT_TYPE_LABELS: Record<(typeof EMPLOYMENT_TYPES)[number], string> = {
  FULL_TIME: "Full Time",
  PART_TIME: "Part Time",
  CONTRACT: "Contract",
};

export const US_STATES = [
  "AL", "AK", "AZ", "AR", "CA", "CO", "CT", "DE", "DC", "FL", "GA", "HI", "ID",
  "IL", "IN", "IA", "KS", "KY", "LA", "ME", "MD", "MA", "MI", "MN", "MS", "MO",
  "MT", "NE", "NV", "NH", "NJ", "NM", "NY", "NC", "ND", "OH", "OK", "OR", "PA",
  "RI", "SC", "SD", "TN", "TX", "UT", "VT", "VA", "WA", "WV", "WI", "WY",
] as const;

// Resume rules --------------------------------------------------------------

export const MAX_RESUME_BYTES = 5 * 1024 * 1024; // 5 MB
export const ALLOWED_RESUME_EXTENSIONS = [".pdf", ".doc", ".docx"];

// Returns an error message, or null if the file is acceptable.
// The server repeats this check (plus a file-contents check) in lib/resumeStorage.ts.
export function checkResumeFile(file: { name: string; size: number } | null): string | null {
  if (!file || file.size === 0) return "Please choose a resume file to upload.";
  const name = file.name.toLowerCase();
  const allowed = ALLOWED_RESUME_EXTENSIONS.some((ext) => name.endsWith(ext));
  if (!allowed) return "Resume must be a PDF (.pdf) or Word document (.doc or .docx).";
  if (file.size > MAX_RESUME_BYTES) return "Resume must be 5 MB or smaller.";
  return null;
}

// The main schema -----------------------------------------------------------

export const applicationSchema = z
  .object({
    // Personal information
    firstName: requiredText("First name", 50),
    middleName: optionalText("Middle name", 50),
    lastName: requiredText("Last name", 50),
    dateOfBirth: requiredDate("Date of birth").refine(
      (v) => v < today(),
      "Date of birth must be in the past.",
    ),
    email: requiredText("Email address", 254).pipe(
      z.email("Enter an email address like name@example.com."),
    ),
    phone: requiredText("Phone number", 30).refine(
      // Allow digits, spaces, dashes, dots, brackets and +, with 10 to 15 digits.
      (v) => /^[0-9+().\-\s]+$/.test(v) && v.replace(/\D/g, "").length >= 10 && v.replace(/\D/g, "").length <= 15,
      "Enter a phone number with at least 10 digits, like 555-123-4567.",
    ),

    // Address
    streetAddress: requiredText("Street address", 200),
    apartment: optionalText("Apartment / unit", 50),
    city: requiredText("City", 100),
    state: z.enum(US_STATES, "Please choose a state."),
    zipCode: requiredText("ZIP code", 10).regex(/^\d{5}(-\d{4})?$/, "ZIP code must be 5 digits, like 12345 or 12345-6789."),

    // Position information
    positionAppliedFor: requiredText("Position applying for", 100),
    desiredStartDate: optionalDate("Desired start date"),
    employmentType: z.enum(EMPLOYMENT_TYPES, "Please choose an employment type."),
    workAuthorized: z.enum(["yes", "no"], "Please answer whether you are authorized to work in the United States."),

    // Work history (all optional in Version 1)
    employerName: optionalText("Employer", 100),
    jobTitle: optionalText("Job title", 100),
    employmentStartDate: optionalDate("Start date"),
    employmentEndDate: optionalDate("End date"),
    responsibilities: optionalText("Responsibilities", 2000),

    // Education (all optional in Version 1)
    schoolName: optionalText("School / college name", 150),
    degree: optionalText("Degree or qualification", 100),
    fieldOfStudy: optionalText("Field of study", 100),

    // Certification: must be exactly true.
    certificationAccepted: z.literal(true, "You must certify that your information is accurate."),
  })
  // Rules that compare two fields go here.
  .refine(
    (data) =>
      !data.employmentStartDate ||
      !data.employmentEndDate ||
      data.employmentEndDate >= data.employmentStartDate,
    { path: ["employmentEndDate"], message: "End date cannot be before the start date." },
  );

// TypeScript type for valid application data, generated from the schema.
export type ApplicationInput = z.infer<typeof applicationSchema>;

// A map from field name to its error message, for showing errors in the form.
export type FieldErrors = Partial<Record<string, string>>;

// Turns the raw form contents into either valid data or a list of errors.
export function validateApplication(raw: Record<string, unknown>):
  | { success: true; data: ApplicationInput }
  | { success: false; errors: FieldErrors } {
  // Start every field as an empty string, so a field that is missing
  // entirely gets the friendly "is required" message, not a technical one.
  const withDefaults: Record<string, unknown> = {};
  for (const key of Object.keys(applicationSchema.shape)) withDefaults[key] = "";
  const result = applicationSchema.safeParse({ ...withDefaults, ...raw });
  if (result.success) return { success: true, data: result.data };

  const errors: FieldErrors = {};
  for (const issue of result.error.issues) {
    const field = String(issue.path[0]);
    // Keep only the first problem for each field so messages stay short.
    if (!errors[field]) errors[field] = issue.message;
  }
  return { success: false, errors };
}

// Turns FormData (what a <form> sends) into a plain object that
// validateApplication understands. Used by BOTH the browser and the server,
// so they read the form in exactly the same way.
export function formDataToRaw(formData: FormData): Record<string, unknown> {
  const raw: Record<string, unknown> = {};
  for (const [key, value] of formData.entries()) {
    if (typeof value === "string") raw[key] = value;
  }
  // A checked checkbox sends "on"; an unchecked one sends nothing at all.
  raw.certificationAccepted = formData.get("certificationAccepted") === "on";
  return raw;
}

// ---------------------------------------------------------------------------
// Rules for the "Retrieve My Application" lookup form (Milestone 6).
// ---------------------------------------------------------------------------
export const retrieveSchema = z.object({
  firstName: requiredText("First name", 50),
  lastName: requiredText("Last name", 50),
  dateOfBirth: requiredDate("Date of birth"),
});

export type RetrieveInput = z.infer<typeof retrieveSchema>;

export function validateRetrieve(raw: Record<string, unknown>):
  | { success: true; data: RetrieveInput }
  | { success: false; errors: FieldErrors } {
  // Missing fields count as empty, so the user sees "is required".
  const withDefaults = { firstName: "", lastName: "", dateOfBirth: "", ...raw };
  const result = retrieveSchema.safeParse(withDefaults);
  if (result.success) return { success: true, data: result.data };

  const errors: FieldErrors = {};
  for (const issue of result.error.issues) {
    const field = String(issue.path[0]);
    if (!errors[field]) errors[field] = issue.message;
  }
  return { success: false, errors };
}
