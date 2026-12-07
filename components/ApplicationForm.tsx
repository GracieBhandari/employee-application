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
//   4. In Milestone 4 we will send valid data to the backend. For now we
//      just show a message saying the form is valid.

import { useRef, useState } from "react";
import {
  EMPLOYMENT_TYPES,
  EMPLOYMENT_TYPE_LABELS,
  US_STATES,
  checkResumeFile,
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
  const [errors, setErrors] = useState<FieldErrors>({});
  const [isValid, setIsValid] = useState(false);
  // A "ref" lets us reach the real HTML element, here to move focus to it.
  const summaryRef = useRef<HTMLDivElement>(null);

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    // Stop the browser from reloading the page, its default for forms.
    event.preventDefault();

    const formData = new FormData(event.currentTarget);

    // Turn FormData into a plain object. Text inputs become strings.
    const raw: Record<string, unknown> = {};
    for (const [key, value] of formData.entries()) {
      if (typeof value === "string") raw[key] = value;
    }
    // A checked checkbox sends "on"; an unchecked one sends nothing.
    raw.certificationAccepted = formData.get("certificationAccepted") === "on";

    const result = validateApplication(raw);
    const newErrors: FieldErrors = result.success ? {} : { ...result.errors };

    const resume = formData.get("resume");
    const resumeError = checkResumeFile(resume instanceof File ? resume : null);
    if (resumeError) newErrors.resume = resumeError;

    setErrors(newErrors);
    const ok = Object.keys(newErrors).length === 0;
    setIsValid(ok);

    // Move focus to the summary after React has redrawn the page.
    requestAnimationFrame(() => summaryRef.current?.focus());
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
        {errorEntries.length > 0 && (
          <div role="alert" className="rounded-lg border-2 border-red-700 bg-red-50 p-4">
            <h2 className="text-lg font-bold text-red-900">
              Please fix {errorEntries.length === 1 ? "1 problem" : `${errorEntries.length} problems`}:
            </h2>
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
          </div>
        )}
        {isValid && (
          <div role="status" className="rounded-lg border-2 border-green-700 bg-green-50 p-4">
            <h2 className="text-lg font-bold text-green-900">Everything looks good.</h2>
            <p className="text-green-900">
              Sending the application to the server will be added in Milestone 4.
            </p>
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
        className="w-full rounded-lg bg-blue-700 px-6 py-3 text-lg font-semibold text-white hover:bg-blue-800 focus-visible:outline-4 focus-visible:outline-offset-2 focus-visible:outline-blue-900 sm:w-auto"
      >
        Submit Application
      </button>
    </form>
  );
}
