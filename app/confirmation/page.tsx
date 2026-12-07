import type { Metadata } from "next";
import Link from "next/link";
import { prisma } from "@/lib/prisma";

export const metadata: Metadata = { title: "Application Submitted | Employee Application" };

// The page at /confirmation?id=...
// It runs on the server, so it can check the database directly. We look the
// ID up to make sure it is real, and fetch only the ID and the date: nothing
// personal is shown on this page.
export default async function ConfirmationPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const { id } = await searchParams;

  const application =
    typeof id === "string"
      ? await prisma.application
          .findUnique({ where: { id }, select: { id: true, createdAt: true } })
          .catch(() => null) // an ID in the wrong format just counts as "not found"
      : null;

  return (
    <main className="mx-auto max-w-2xl px-4 py-16 sm:px-6">
      {application ? (
        <section className="rounded-lg border-2 border-green-700 bg-green-50 p-6">
          <h1 className="text-3xl font-bold text-green-900">Application submitted</h1>
          <p className="mt-3 text-lg text-green-900">
            Thank you. We received your application on{" "}
            {application.createdAt.toLocaleDateString("en-US", { dateStyle: "long" })}.
          </p>
          <p className="mt-4 text-green-900">Your application ID is:</p>
          <p className="mt-1 break-all rounded bg-white px-3 py-2 font-mono text-lg font-semibold text-gray-900">
            {application.id}
          </p>
          <p className="mt-4 text-green-900">
            Please keep this ID for your records. You can look up your application later with your
            first name, last name and date of birth.
          </p>
        </section>
      ) : (
        <section>
          <h1 className="text-3xl font-bold text-gray-900">Application not found</h1>
          <p className="mt-3 text-gray-700">
            We could not find that application. If you just submitted one, please check the link.
          </p>
        </section>
      )}
      <p className="mt-8">
        <Link href="/" className="text-blue-800 underline focus-visible:outline-3 focus-visible:outline-blue-300">
          Back to home
        </Link>
      </p>
    </main>
  );
}
