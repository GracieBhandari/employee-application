"use client";

// The full employee application form.
//
// How it works:
//   1. The inputs are "uncontrolled": the browser keeps track of what the
//      user typed. We only read the values when Submit is pressed.
//   2. On Submit we collect every value with FormData, run our validation
//      rules from lib/validation.ts, and check the resume file.
//   3. If anything is wrong, we show an error summary at the top (and move
//      keyboard focus to it) plus a message under each problem field.
//   4. If everything is valid, we send the form to our backend at
//      POST /api/applications. The backend checks everything AGAIN, saves it,
//      and replies with the new application ID. Then we go to the
//      confirmation page.

import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import {
  EMPLOYMENT_TYPES,
  EMPLOYMENT_TYPE_LABELS,
  US_STATES,
  checkResumeFile,
  formDataToRaw,
  validateApplication,
  type FieldErrors,
} from "@/lib/validation";
import { FormSection, RadioGroup, SelectField, TextAreaField, TextField } from "./FormField";
import { ResumeUpload } from "./ResumeUpload";

const stateOptions = US_STATES.map((s) => ({ value: s, label: s }));
const employmentTypeOptions = EMPLOYMENT_TYPES.map((t) => ({ value: t, label: EMPLOYMENT_TYPE_LABELS[t] }));
const yesNoOptions = [
  { value: "yes", label: "Yes" },
  { value: "no", label: "No" },
];

export function ApplicationForm() {
  const router = useRouter();
  const [errors, setErrors] = useState<FieldErrors>({});
  // A general message, such as "Something went wrong", not tied to one field.
  const [formMessage, setFormMessage] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  // A "ref" lets us reach the real HTML element, here to move focus to it.
  const summaryRef = useRef<HTMLDivElement>(null);

  function showProblems(newErrors: FieldErrors, message: string | null) {
    setErrors(newErrors);
    setFormMessage(message);
    // Move focus to the summary after React has redrawn the page.
    requestAnimationFrame(() => summaryRef.current?.focus());
  }

  // "async" lets us use "await" to wait for the server's reply.
  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    // Stop the browser from reloading the page, its default for forms.
    event.preventDefault();
    if (isSubmitting) return; // ignore double clicks

    const formData = new FormData(event.currentTarget);

    // Step 1: check in the browser first, for instant feedback.
    const result = validateApplication(formDataToRaw(formData));
    const newErrors: FieldErrors = result.success ? {} : { ...result.errors };
    const resume = formData.get("resume");
    const resumeError = checkResumeFile(resume instanceof File ? resume : null);
    if (resumeError) newErrors.resume = resumeError;

    if (Object.keys(newErrors).length > 0) {
      showProblems(newErrors, null);
      return;
    }

    // Step 2: send it to the backend. We send the FormData as-is, which
    // includes the resume file.
    setIsSubmitting(true);
    setErrors({});
    setFormMessage(null);
    try {
      const response = await fetch("/api/applications", { method: "POST", body: formData });

      // 413 means "too large". Some hosts (Vercel limits requests to about
      // 4.5 MB) answer this before our code runs, without a JSON body.
      if (response.status === 413) {
        showProblems(
          { resume: "This file is too large for the server. Please choose a resume under 4 MB." },
          "Please correct the highlighted fields.",
        );
        setIsSubmitting(false);
        return;
      }
      const body = await response.json();

      if (response.ok) {
        // Success: go to the confirmation page, passing the new ID.
        router.push(`/confirmation?id=${encodeURIComponent(body.id)}`);
        return; // keep the button disabled while the next page loads
      }
      // The server found problems (status 400) or failed (status 500).
      showProblems(body.errors ?? {}, body.message ?? "Something went wrong. Please try again.");
    } catch {
      // fetch itself failed: no internet, or the server is not running.
      showProblems({}, "We could not reach the server. Check your connection and try again.");
    }
    setIsSubmitting(false);
  }

  const errorEntries = Object.entries(errors);

  return (
    // noValidate turns off the browser's own pop-up messages so that our
    // clearer messages are used instead. The "required" attributes stay,
    // because screen readers still use them to announce required fields.
    <form onSubmit={handleSubmit} noValidate className="space-y-8">
      {/* Error summary or success message. tabIndex={-1} lets us focus it
          from code without adding it to the normal Tab order. */}
      <div ref={summaryRef} tabIndex={-1} className="focus:outline-none">
        {(formMessage || errorEntries.length > 0) && (
          <div role="alert" className="rounded-lg border-2 border-red-700 bg-red-50 p-4">
            <h2 className="text-lg font-bold text-red-900">
              {errorEntries.length > 0
                ? `Please fix ${errorEntries.length === 1 ? "1 problem" : `${errorEntries.length} problems`}:`
                : formMessage}
            </h2>
            {errorEntries.length > 0 && (
              <ul className="mt-2 list-disc space-y-1 pl-6">
                {errorEntries.map(([field, message]) => (
                  <li key={field}>
                    {/* Each link jumps to the field with the problem. */}
                    <a href={`#${field}`} className="text-red-900 underline">
                      {message}
                    </a>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}
      </div>

      <FormSection title="Personal Information">
        <TextField name="firstName" label="First name" required autoComplete="given-name" error={errors.firstName} />
        <TextField name="middleName" label="Middle name" autoComplete="additional-name" error={errors.middleName} />
        <TextField name="lastName" label="Last name" required autoComplete="family-name" error={errors.lastName} />
        <TextField name="dateOfBirth" label="Date of birth" type="date" required autoComplete="bday" error={errors.dateOfBirth} />
        <TextField name="email" label="Email address" type="email" required autoComplete="email" error={errors.email} />
        <TextField name="phone" label="Phone number" type="tel" required autoComplete="tel" hint="For example, 555-123-4567" error={errors.phone} />
      </FormSection>

      <FormSection title="Address">
        <TextField name="streetAddress" label="Street address" required autoComplete="address-line1" error={errors.streetAddress} />
        <TextField name="apartment" label="Apartment / unit" autoComplete="address-line2" error={errors.apartment} />
        <TextField name="city" label="City" required autoComplete="address-level2" error={errors.city} />
        <SelectField name="state" label="State" required autoComplete="address-level1" options={stateOptions} error={errors.state} />
        <TextField name="zipCode" label="ZIP code" required autoComplete="postal-code" error={errors.zipCode} />
      </FormSection>

      <FormSection title="Position Information">
        <TextField name="positionAppliedFor" label="Position applying for" required error={errors.positionAppliedFor} />
        <TextField name="desiredStartDate" label="Desired start date" type="date" error={errors.desiredStartDate} />
        <div className="sm:col-span-2">
          <RadioGroup name="employmentType" label="Employment type" required options={employmentTypeOptions} error={errors.employmentType} />
        </div>
        <div className="sm:col-span-2">
          <RadioGroup name="workAuthorized" label="Are you legally authorized to work in the United States?" required options={yesNoOptions} error={errors.workAuthorized} />
        </div>
      </FormSection>

      <FormSection title="Work History">
        <TextField name="employerName" label="Current or most recent employer" autoComplete="organization" error={errors.employerName} />
        <TextField name="jobTitle" label="Job title" autoComplete="organization-title" error={errors.jobTitle} />
        <TextField name="employmentStartDate" label="Start date" type="date" error={errors.employmentStartDate} />
        <TextField name="employmentEndDate" label="End date" type="date" hint="Leave blank if you still work there" error={errors.employmentEndDate} />
        <div className="sm:col-span-2">
          <TextAreaField name="responsibilities" label="Brief responsibilities" error={errors.responsibilities} />
        </div>
      </FormSection>

      <FormSection title="Education">
        <TextField name="schoolName" label="School / college name" error={errors.schoolName} />
        <TextField name="degree" label="Degree or qualification" error={errors.degree} />
        <TextField name="fieldOfStudy" label="Field of study" error={errors.fieldOfStudy} />
      </FormSection>

      <FormSection title="Resume">
        <ResumeUpload error={errors.resume} />
      </FormSection>

      <FormSection title="Certification">
        <div className="sm:col-span-2">
          <div className="flex items-start gap-3">
            <input
              id="certificationAccepted"
              name="certificationAccepted"
              type="checkbox"
              required
              aria-invalid={errors.certificationAccepted ? true : undefined}
              aria-describedby={errors.certificationAccepted ? "certificationAccepted-error" : undefined}
              className="mt-1 h-5 w-5 shrink-0 accent-blue-700 focus-visible:outline-3 focus-visible:outline-blue-300"
            />
            <label htmlFor="certificationAccepted">
              I certify that the information provided in this application is accurate to the best of my
              knowledge. <span className="text-red-800">(required)</span>
            </label>
          </div>
          {errors.certificationAccepted && (
            <p id="certificationAccepted-error" className="mt-1 text-sm font-medium text-red-800">
              {errors.certificationAccepted}
            </p>
          )}
        </div>
      </FormSection>

      <button
        type="submit"
        disabled={isSubmitting}
        className="w-full disabled:cursor-wait disabled:opacity-70 rounded-lg bg-blue-700 px-6 py-3 text-lg font-semibold text-white hover:bg-blue-800 focus-visible:outline-4 focus-visible:outline-offset-2 focus-visible:outline-blue-900 sm:w-auto"
      >
        {isSubmitting ? "Submitting..." : "Submit Application"}
      </button>
    </form>
  );
}
