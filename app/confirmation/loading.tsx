// Shown for a moment while the confirmation page looks up the application.
//
// This project has "cacheComponents" turned on (see next.config.ts), so
// Next.js tries to build every page ahead of time. This page can't be built
// ahead of time, because it needs the ID from the address bar and data from
// the database. A loading.tsx file tells Next.js: "build this placeholder
// ahead of time, then fill in the real page when someone visits."
export default function Loading() {
  return (
    <main className="mx-auto max-w-2xl px-4 py-16 sm:px-6">
      <p role="status" className="text-lg text-gray-700">
        Loading your confirmation...
      </p>
    </main>
  );
}
