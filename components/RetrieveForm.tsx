"use client";

// The "Retrieve My Application" form: exactly three fields.
// It sends them to POST /api/applications/retrieve. The search itself
// happens on the server; this component only shows the result.

import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { validateRetrieve, type FieldErrors } from "@/lib/validation";
import { TextField } from "./FormField";

export function RetrieveForm() {
  const router = useRouter();
  const [errors, setErrors] = useState<FieldErrors>({});
  const [message, setMessage] = useState<string | null>(null);
  const [isSearching, setIsSearching] = useState(false);
  const messageRef = useRef<HTMLDivElement>(null);

  function showMessage(newErrors: FieldErrors, newMessage: string | null) {
    setErrors(newErrors);
    setMessage(newMessage);
    requestAnimationFrame(() => messageRef.current?.focus());
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isSearching) return;

    const formData = new FormData(event.currentTarget);
    const raw = {
      firstName: String(formData.get("firstName") ?? ""),
      lastName: String(formData.get("lastName") ?? ""),
      dateOfBirth: String(formData.get("dateOfBirth") ?? ""),
    };

    // Quick check in the browser so empty fields are caught right away.
    const result = validateRetrieve(raw);
    if (!result.success) {
      showMessage(result.errors, "Please fill in all three fields.");
      return;
    }

    setIsSearching(true);
    setErrors({});
    setMessage(null);
    try {
      // This time we send JSON, since there is no file to upload.
      const response = await fetch("/api/applications/retrieve", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(raw),
      });
      const body = await response.json();

      if (response.ok) {
        // Found it. The server also gave us an access pass (cookie), so
        // the details page will let us in.
        router.push(`/application/${body.application.id}`);
        return;
      }
      // 404 = no match, 400 = bad input, 500 = server problem.
      showMessage(body.errors ?? {}, body.message ?? "Something went wrong. Please try again.");
    } catch {
      showMessage({}, "We could not reach the server. Check your connection and try again.");
    }
    setIsSearching(false);
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-6">
      <div ref={messageRef} tabIndex={-1} className="focus:outline-none">
        {message && (
          <div role="alert" className="rounded-lg border-2 border-red-700 bg-red-50 p-4 text-red-900">
            {message}
          </div>
        )}
      </div>

      <fieldset className="space-y-4 rounded-lg border border-gray-300 bg-white p-4 sm:p-6">
        <legend className="px-2 text-xl font-bold text-gray-900">Your details</legend>
        <TextField name="firstName" label="First name" required autoComplete="given-name" error={errors.firstName} />
        <TextField name="lastName" label="Last name" required autoComplete="family-name" error={errors.lastName} />
        <TextField name="dateOfBirth" label="Date of birth" type="date" required autoComplete="bday" error={errors.dateOfBirth} />
      </fieldset>

      <button
        type="submit"
        disabled={isSearching}
        className="w-full rounded-lg bg-blue-700 px-6 py-3 text-lg font-semibold text-white hover:bg-blue-800 focus-visible:outline-4 focus-visible:outline-offset-2 focus-visible:outline-blue-900 disabled:cursor-wait disabled:opacity-70 sm:w-auto"
      >
        {isSearching ? "Searching..." : "Find My Application"}
      </button>
    </form>
  );
}
