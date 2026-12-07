// GET /api/applications/<id>/resume
//
// Sends the stored resume file, but only to a browser that has a valid
// access pass for this exact application (given after a successful lookup).
// The folder name "[id]" makes the ID part of the address a variable.

import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { ACCESS_COOKIE_NAME, hasAccess } from "@/lib/access";
import { readResume } from "@/lib/resumeStorage";

const CONTENT_TYPES: Record<string, string> = {
  pdf: "application/pdf",
  doc: "application/msword",
  docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
};

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;

  // 1. Authorization check: does this browser hold a pass for this ID?
  const cookieStore = await cookies();
  if (!hasAccess(cookieStore.get(ACCESS_COOKIE_NAME)?.value, id)) {
    // 403 means "you are not allowed". We say the same thing whether or not
    // the application exists, so this can't be used to probe for IDs.
    return NextResponse.json(
      { message: "Please look up your application first to view the resume." },
      { status: 403 },
    );
  }

  try {
    // 2. Find where the file is stored.
    const application = await prisma.application.findUnique({
      where: { id },
      select: { resumeFileName: true, resumeStoragePath: true },
    });
    if (!application) {
      return NextResponse.json({ message: "Resume not found." }, { status: 404 });
    }

    // 3. Read the file and send it as a download.
    const file = await readResume(application.resumeStoragePath);
    const extension = application.resumeStoragePath.split(".").pop() ?? "";

    return new NextResponse(new Uint8Array(file), {
      headers: {
        "Content-Type": CONTENT_TYPES[extension] ?? "application/octet-stream",
        // "attachment" downloads the file instead of opening it inside our site.
        "Content-Disposition": `attachment; filename="${application.resumeFileName.replace(/"/g, "")}"`,
        // Tells the browser not to guess a different file type.
        "X-Content-Type-Options": "nosniff",
        // Don't keep copies of personal documents in shared caches.
        "Cache-Control": "private, no-store",
      },
    });
  } catch (error) {
    console.error("Failed to send resume:", error);
    return NextResponse.json({ message: "Resume not found." }, { status: 404 });
  }
}
