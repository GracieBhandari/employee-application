import type { Metadata } from "next";
import "./globals.css";

// "metadata" sets the browser tab title and the page description.
export const metadata: Metadata = {
  title: "Employee Application",
  description: "Submit and retrieve an employee application.",
};

// The root layout wraps every page in the app. Whatever page the user
// visits is passed in as "children" and placed inside <body>.
export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body className="bg-gray-50 text-gray-900 antialiased">{children}</body>
    </html>
  );
}
