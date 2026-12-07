// Small, reusable building blocks for the form.
//
// Every field follows the same accessibility pattern:
//   - a visible <label> connected to the input with htmlFor/id
//   - required fields show "(required)" in the label text, not only a "*"
//   - when there is an error, the input gets aria-invalid="true" and
//     aria-describedby points at the error text, so screen readers read
//     the error when the user reaches that field.

import type { ReactNode } from "react";

// Shared Tailwind classes for text boxes, drop-downs and text areas.
// "focus:" classes draw a thick outline when the field has keyboard focus.
const inputClasses =
  "mt-1 block w-full rounded-md border border-gray-400 bg-white px-3 py-2 text-base " +
  "focus:border-blue-700 focus:outline-3 focus:outline-blue-300 " +
  "aria-invalid:border-red-700";

function RequiredMark({ required }: { required?: boolean }) {
  if (!required) return <span className="font-normal text-gray-600"> (optional)</span>;
  return <span className="font-normal text-red-800"> (required)</span>;
}

function ErrorText({ id, message }: { id: string; message?: string }) {
  if (!message) return null;
  return (
    <p id={id} className="mt-1 text-sm font-medium text-red-800">
      {message}
    </p>
  );
}

// Props every field shares.
type BaseProps = {
  name: string;          // used for both the input's name and its id
  label: string;
  required?: boolean;
  error?: string;
  hint?: string;         // extra help text shown under the label
};

// Builds the aria-describedby value from whichever help texts exist.
function describedBy(name: string, hint?: string, error?: string) {
  const ids = [hint ? `${name}-hint` : null, error ? `${name}-error` : null].filter(Boolean);
  return ids.length ? ids.join(" ") : undefined;
}

function LabelAndHint({ name, label, required, hint }: BaseProps) {
  return (
    <>
      <label htmlFor={name} className="block font-semibold text-gray-900">
        {label}
        <RequiredMark required={required} />
      </label>
      {hint && (
        <p id={`${name}-hint`} className="text-sm text-gray-600">
          {hint}
        </p>
      )}
    </>
  );
}

// Text box: also used for email, phone and date inputs via "type".
export function TextField({
  type = "text",
  autoComplete,
  ...props
}: BaseProps & { type?: "text" | "email" | "tel" | "date"; autoComplete?: string }) {
  const { name, required, error, hint } = props;
  return (
    <div>
      <LabelAndHint {...props} />
      <input
        id={name}
        name={name}
        type={type}
        autoComplete={autoComplete}
        required={required}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy(name, hint, error)}
        className={inputClasses}
      />
      <ErrorText id={`${name}-error`} message={error} />
    </div>
  );
}

// Multi-line text box.
export function TextAreaField(props: BaseProps) {
  const { name, required, error, hint } = props;
  return (
    <div>
      <LabelAndHint {...props} />
      <textarea
        id={name}
        name={name}
        rows={4}
        required={required}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy(name, hint, error)}
        className={inputClasses}
      />
      <ErrorText id={`${name}-error`} message={error} />
    </div>
  );
}

// Drop-down list.
export function SelectField({
  options,
  autoComplete,
  ...props
}: BaseProps & { options: readonly { value: string; label: string }[]; autoComplete?: string }) {
  const { name, required, error, hint } = props;
  return (
    <div>
      <LabelAndHint {...props} />
      <select
        id={name}
        name={name}
        required={required}
        autoComplete={autoComplete}
        defaultValue=""
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy(name, hint, error)}
        className={inputClasses}
      >
        <option value="">Choose one</option>
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
      <ErrorText id={`${name}-error`} message={error} />
    </div>
  );
}

// A group of radio buttons. A <fieldset> with a <legend> is the correct
// way to give a group of radios one shared question.
export function RadioGroup({
  options,
  ...props
}: BaseProps & { options: readonly { value: string; label: string }[] }) {
  const { name, label, required, error } = props;
  return (
    <fieldset aria-describedby={error ? `${name}-error` : undefined}>
      <legend className="font-semibold text-gray-900">
        {label}
        <RequiredMark required={required} />
      </legend>
      <div className="mt-2 flex flex-wrap gap-x-6 gap-y-2">
        {options.map((o, index) => (
          <label key={o.value} className="flex items-center gap-2">
            <input
              // The first radio gets the plain name as its id, so the
              // error summary link can jump to the group.
              id={index === 0 ? name : `${name}-${o.value}`}
              type="radio"
              name={name}
              value={o.value}
              required={required}
              className="h-5 w-5 accent-blue-700 focus-visible:outline-3 focus-visible:outline-blue-300"
            />
            {o.label}
          </label>
        ))}
      </div>
      <ErrorText id={`${name}-error`} message={error} />
    </fieldset>
  );
}

// A titled section of the form, such as "Personal Information".
export function FormSection({ title, children }: { title: string; children: ReactNode }) {
  return (
    <fieldset className="rounded-lg border border-gray-300 bg-white p-4 sm:p-6">
      <legend className="px-2 text-xl font-bold text-gray-900">{title}</legend>
      <div className="grid gap-4 sm:grid-cols-2">{children}</div>
    </fieldset>
  );
}
