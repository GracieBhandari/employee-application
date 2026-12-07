import type { Metadata } from "next";
import Link from "next/link";
import { ApplicationForm } from "@/components/ApplicationForm";

export const metadata: Metadata = { title: "Apply | Employee Application" };

// The page at "/apply". The page itself runs on the server; it just places
// the ApplicationForm component (which runs in the browser) on the page.
export default function ApplyPage() {
  return (
    <main className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
      <Link href="/" className="text-blue-800 underline focus-visible:outline-3 focus-visible:outline-blue-300">
        Back to home
      </Link>
      <h1 className="mt-4 text-3xl font-bold text-gray-900">Employee Application</h1>
      <p className="mt-2 mb-8 text-gray-700">
        Fields marked <span className="text-red-800">(required)</span> must be filled in.
      </p>
      <ApplicationForm />
    </main>
  );
}
