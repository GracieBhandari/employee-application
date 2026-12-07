import Link from "next/link";

// The home page. Next.js shows this file at the address "/".
// It is a "Server Component": it runs on the server and sends plain HTML
// to the browser, which is all a page with no interactivity needs.
export default function Home() {
  return (
    <main className="mx-auto flex min-h-screen max-w-2xl flex-col justify-center gap-8 px-6 py-16">
      <header className="space-y-3">
        <h1 className="text-3xl font-bold text-gray-900">Employee Application</h1>
        <p className="text-lg text-gray-700">
          Apply for a position with us, or look up an application you already
          submitted.
        </p>
      </header>

      {/* <nav> tells screen readers this is a group of navigation links. */}
      <nav aria-label="Application options" className="flex flex-col gap-4 sm:flex-row">
        {/* <Link> is Next.js's version of <a>. It moves between pages
            without reloading the whole site. */}
        <Link
          href="/apply"
          className="rounded-lg bg-blue-700 px-6 py-4 text-center text-lg font-semibold text-white hover:bg-blue-800 focus-visible:outline-4 focus-visible:outline-offset-2 focus-visible:outline-blue-900"
        >
          Start New Application
        </Link>
        <Link
          href="/retrieve"
          className="rounded-lg border-2 border-blue-700 px-6 py-4 text-center text-lg font-semibold text-blue-800 hover:bg-blue-50 focus-visible:outline-4 focus-visible:outline-offset-2 focus-visible:outline-blue-900"
        >
          Retrieve My Application
        </Link>
      </nav>
    </main>
  );
}
