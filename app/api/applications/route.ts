// POST /api/applications
//
// This is the backend for submitting an application. In Next.js, a file
// named route.ts inside app/api/... becomes an API endpoint. The exported
// function name (POST) is the HTTP method it answers.
//
// Steps:
//   1. Read the form data the browser sent.
//   2. Validate the fields and the resume on the server (never trust the browser).
//   3. Save the resume file to the uploads folder.
//   4. Save the application to PostgreSQL, including where the resume is.
//   5. Reply with the new application's ID, or with error messages.

import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { formDataToRaw, validateApplication } from "@/lib/validation";
import { toApplicationRecord } from "@/lib/applications";
import { deleteResume, saveResume, validateResume } from "@/lib/resumeStorage";

// Reject very large requests before reading them: a 5 MB resume plus the
// text fields fits easily in 6 MB.
const MAX_REQUEST_BYTES = 6 * 1024 * 1024;

export async function POST(request: Request) {
  const declaredSize = Number(request.headers.get("content-length") ?? 0);
  if (declaredSize > MAX_REQUEST_BYTES) {
    return NextResponse.json(
      { message: "Please correct the highlighted fields.", errors: { resume: "Resume must be 5 MB or smaller." } },
      { status: 413 }, // 413 means "too large"
    );
  }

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

  // 2. Validate the text fields AND the resume, and report every problem
  //    at once so the user can fix them all in one go.
  const result = validateApplication(formDataToRaw(formData));
  const errors = result.success ? {} : { ...result.errors };

  const resumeEntry = formData.get("resume");
  const resumeFile = resumeEntry instanceof File ? resumeEntry : null;
  const resumeError = await validateResume(resumeFile);
  if (resumeError) errors.resume = resumeError;

  if (!result.success || resumeError || !resumeFile) {
    // 400 means "the request has a problem the user can fix".
    return NextResponse.json(
      { message: "Please correct the highlighted fields.", errors },
      { status: 400 },
    );
  }

  // 3. Save the file first, so we know its storage path.
  let resume: { fileName: string; storagePath: string };
  try {
    resume = await saveResume(resumeFile);
  } catch (error) {
    console.error("Failed to save resume file:", error);
    return NextResponse.json(
      { message: "Something went wrong while saving your resume. Please try again." },
      { status: 500 },
    );
  }

  // 4. Save the application. Prisma turns this into safe, parameterized SQL.
  try {
    const application = await prisma.application.create({
      data: toApplicationRecord(result.data, resume),
      select: { id: true }, // we only need the new ID back
    });

    // 5. 201 means "created".
    return NextResponse.json({ id: application.id }, { status: 201 });
  } catch (error) {
    // The database failed, so remove the file we just saved; otherwise it
    // would sit in the uploads folder with no application pointing to it.
    await deleteResume(resume.storagePath);
    // Log the real error for us (the developers) in the terminal, but send
    // the user a simple message that reveals nothing about our database.
    console.error("Failed to save application:", error);
    return NextResponse.json(
      { message: "Something went wrong while saving your application. Please try again." },
      { status: 500 },
    );
  }
}
