import type { Metadata } from "next";
import Link from "next/link";
import { RetrieveForm } from "@/components/RetrieveForm";

export const metadata: Metadata = { title: "Retrieve Application | Employee Application" };

export default function RetrievePage() {
  return (
    <main className="mx-auto max-w-xl px-4 py-10 sm:px-6">
      <Link href="/" className="text-blue-800 underline focus-visible:outline-3 focus-visible:outline-blue-300">
        Back to home
      </Link>
      <h1 className="mt-4 text-3xl font-bold text-gray-900">Retrieve My Application</h1>
      <p className="mt-2 mb-8 text-gray-700">
        Enter the same first name, last name and date of birth you used when you applied.
      </p>
      <RetrieveForm />
    </main>
  );
}
