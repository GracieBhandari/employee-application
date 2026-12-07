"use client";

// The resume file picker.
// "use client" means this component runs in the browser, because it needs
// to react when the user picks a file (to show the file name).

import { useState } from "react";
import { ALLOWED_RESUME_EXTENSIONS, checkResumeFile } from "@/lib/validation";

export function ResumeUpload({ error }: { error?: string }) {
  // "useState" stores a value that, when changed, redraws the component.
  const [fileName, setFileName] = useState<string | null>(null);
  const [fileProblem, setFileProblem] = useState<string | null>(null);

  function handleChange(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0] ?? null;
    setFileName(file ? file.name : null);
    // Check right away so the user does not have to wait until Submit.
    setFileProblem(file ? checkResumeFile(file) : null);
  }

  // Show the instant problem if there is one, otherwise the Submit error.
  const message = fileProblem ?? error;
  const describedBy = ["resume-hint", message ? "resume-error" : null].filter(Boolean).join(" ");

  return (
    <div className="sm:col-span-2">
      <label htmlFor="resume" className="block font-semibold text-gray-900">
        Resume <span className="font-normal text-red-800">(required)</span>
      </label>
      <p id="resume-hint" className="text-sm text-gray-600">
        PDF or Word document (.pdf, .doc, .docx), 5 MB or smaller.
      </p>
      <input
        id="resume"
        name="resume"
        type="file"
        required
        // "accept" filters the file picker, but users can still get around
        // it, so we also check the file in code (and later on the server).
        accept={ALLOWED_RESUME_EXTENSIONS.join(",")}
        onChange={handleChange}
        aria-invalid={message ? true : undefined}
        aria-describedby={describedBy}
        className="mt-2 block w-full text-base file:mr-4 file:rounded-md file:border-0 file:bg-blue-700 file:px-4 file:py-2 file:font-semibold file:text-white hover:file:bg-blue-800 focus-visible:outline-3 focus-visible:outline-blue-300"
      />
      {fileName && (
        // aria-live makes screen readers announce the change.
        <p className="mt-2 text-sm text-gray-800" aria-live="polite">
          Selected file: <strong>{fileName}</strong>
        </p>
      )}
      {message && (
        <p id="resume-error" className="mt-1 text-sm font-medium text-red-800">
          {message}
        </p>
      )}
    </div>
  );
}
