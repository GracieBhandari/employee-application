// POST /api/applications
//
// This is the backend for submitting an application. In Next.js, a file
// named route.ts inside app/api/... becomes an API endpoint. The exported
// function name (POST) is the HTTP method it answers.
//
// Steps:
//   1. Read the form data the browser sent.
//   2. Validate it again on the server (never trust the browser).
//   3. Save it to PostgreSQL with Prisma.
//   4. Reply with the new application's ID, or with error messages.

import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { formDataToRaw, validateApplication } from "@/lib/validation";
import { toApplicationRecord } from "@/lib/applications";

export async function POST(request: Request) {
  // 1. Read the body. If it isn't form data at all, say so politely.
  let formData: FormData;
  try {
    formData = await request.formData();
  } catch {
    return NextResponse.json(
      { message: "The request could not be read. Please submit the form again." },
      { status: 400 },
    );
  }

  // 2. Validate with the same rules the browser used.
  const result = validateApplication(formDataToRaw(formData));
  if (!result.success) {
    // 400 means "the request has a problem the user can fix".
    return NextResponse.json(
      { message: "Please correct the highlighted fields.", errors: result.errors },
      { status: 400 },
    );
  }

  // TEMPORARY for Milestone 4: resume upload is added in Milestone 5.
  // Until then we store a placeholder so the required columns are filled.
  const resume = { fileName: "not-uploaded-yet", storagePath: "not-uploaded-yet" };

  // 3. Save. Prisma turns this into safe, parameterized SQL.
  try {
    const application = await prisma.application.create({
      data: toApplicationRecord(result.data, resume),
      select: { id: true }, // we only need the new ID back
    });

    // 4. 201 means "created".
    return NextResponse.json({ id: application.id }, { status: 201 });
  } catch (error) {
    // Log the real error for us (the developers) in the terminal, but send
    // the user a simple message that reveals nothing about our database.
    console.error("Failed to save application:", error);
    return NextResponse.json(
      { message: "Something went wrong while saving your application. Please try again." },
      { status: 500 },
    );
  }
}
