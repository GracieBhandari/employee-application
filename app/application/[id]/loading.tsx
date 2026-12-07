// Placeholder shown while the application details load (see the comment in
// app/confirmation/loading.tsx for why this file is needed).
export default function Loading() {
  return (
    <main className="mx-auto max-w-3xl px-4 py-16 sm:px-6">
      <p role="status" className="text-lg text-gray-700">
        Loading your application...
      </p>
    </main>
  );
}
