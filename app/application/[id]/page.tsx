import type { Metadata } from "next";
import Link from "next/link";
import { cookies } from "next/headers";
import { io } from "next/cache";
import { prisma } from "@/lib/prisma";
import { ACCESS_COOKIE_NAME, hasAccess } from "@/lib/access";
import { publicApplicationFields } from "@/lib/applications";
import { formatDate, formatEmploymentType } from "@/lib/format";

export const metadata: Metadata = { title: "Your Application | Employee Application" };

// The page at /application/<id>. It runs on the server.
// It only shows the application if this browser has a valid access pass
// for this ID, which it gets by looking the application up first.
export default async function ApplicationDetailsPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const cookieStore = await cookies();
  // The access check reads the current time. io() tells Next.js to do that
  // when someone visits, not ahead of time while building the page.
  await io();
  const allowed = hasAccess(cookieStore.get(ACCESS_COOKIE_NAME)?.value, id);

  const application = allowed
    ? await prisma.application.findUnique({ where: { id }, select: publicApplicationFields })
    : null;

  if (!application) {
    // Same message whether the ID is wrong or the pass is missing/expired.
    return (
      <main className="mx-auto max-w-xl px-4 py-16 sm:px-6">
        <h1 className="text-3xl font-bold text-gray-900">Please look up your application</h1>
        <p className="mt-3 text-gray-700">
          For your privacy, you need to enter your name and date of birth before you can view an
          application. Access lasts 30 minutes.
        </p>
        <p className="mt-6">
          <Link href="/retrieve" className="font-semibold text-blue-800 underline focus-visible:outline-3 focus-visible:outline-blue-300">
            Retrieve My Application
          </Link>
        </p>
      </main>
    );
  }

  const a = application;
  return (
    <main className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
      <Link href="/" className="text-blue-800 underline focus-visible:outline-3 focus-visible:outline-blue-300">
        Back to home
      </Link>
      <h1 className="mt-4 text-3xl font-bold text-gray-900">Your Application</h1>
      <p className="mt-2 text-gray-700">
        Submitted on {a.createdAt.toLocaleDateString("en-US", { dateStyle: "long" })}. Application ID:{" "}
        <span className="break-all font-mono">{a.id}</span>
      </p>

      <div className="mt-8 space-y-6">
        <Section title="Personal Information">
          <Item label="First name" value={a.firstName} />
          <Item label="Middle name" value={a.middleName} />
          <Item label="Last name" value={a.lastName} />
          <Item label="Date of birth" value={formatDate(a.dateOfBirth)} />
          <Item label="Email address" value={a.email} />
          <Item label="Phone number" value={a.phone} />
        </Section>

        <Section title="Address">
          <Item label="Street address" value={a.streetAddress} />
          <Item label="Apartment / unit" value={a.apartment} />
          <Item label="City" value={a.city} />
          <Item label="State" value={a.state} />
          <Item label="ZIP code" value={a.zipCode} />
        </Section>

        <Section title="Position Information">
          <Item label="Position applying for" value={a.positionAppliedFor} />
          <Item label="Desired start date" value={formatDate(a.desiredStartDate)} />
          <Item label="Employment type" value={formatEmploymentType(a.employmentType)} />
          <Item label="Authorized to work in the United States" value={a.workAuthorized ? "Yes" : "No"} />
        </Section>

        <Section title="Work History">
          <Item label="Current or most recent employer" value={a.employerName} />
          <Item label="Job title" value={a.jobTitle} />
          <Item label="Start date" value={formatDate(a.employmentStartDate)} />
          <Item label="End date" value={formatDate(a.employmentEndDate)} />
          <Item label="Brief responsibilities" value={a.responsibilities} wide />
        </Section>

        <Section title="Education">
          <Item label="School / college name" value={a.schoolName} />
          <Item label="Degree or qualification" value={a.degree} />
          <Item label="Field of study" value={a.fieldOfStudy} />
        </Section>

        <Section title="Resume">
          <div className="sm:col-span-2">
            <dt className="font-semibold text-gray-700">File</dt>
            <dd className="mt-1">
              {/* A plain <a> (not <Link>) because this downloads a file
                  instead of opening another page of our site. */}
              <a
                href={`/api/applications/${a.id}/resume`}
                className="font-semibold text-blue-800 underline focus-visible:outline-3 focus-visible:outline-blue-300"
              >
                Download {a.resumeFileName}
              </a>
            </dd>
          </div>
        </Section>

        <Section title="Certification">
          <Item
            label="Certified that the information is accurate"
            value={a.certificationAccepted ? "Yes" : "No"}
            wide
          />
        </Section>
      </div>
    </main>
  );
}

// A read-only section. A <dl> ("description list") is the semantic HTML
// element for label/value pairs like these.
function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="rounded-lg border border-gray-300 bg-white p-4 sm:p-6">
      <h2 className="text-xl font-bold text-gray-900">{title}</h2>
      <dl className="mt-4 grid gap-4 sm:grid-cols-2">{children}</dl>
    </section>
  );
}

function Item({ label, value, wide }: { label: string; value: string | null; wide?: boolean }) {
  return (
    <div className={wide ? "sm:col-span-2" : undefined}>
      <dt className="font-semibold text-gray-700">{label}</dt>
      <dd className="mt-1 whitespace-pre-line text-gray-900">{value || "Not provided"}</dd>
    </div>
  );
}
