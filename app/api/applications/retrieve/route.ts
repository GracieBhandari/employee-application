// POST /api/applications/retrieve
//
// Finds a submitted application using First Name + Last Name + Date of Birth.
// The search happens HERE on the server, never in the browser: the browser
// never receives anyone else's data.
//
// Steps:
//   1. Read and validate the three lookup fields.
//   2. Normalize the names the same way we did when saving.
//   3. Search the database.
//   4. No match: reply 404 with a friendly message and NO application data.
//      Match: reply with the application and give the browser an access
//      pass (cookie) for the details page and the resume.

import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { validateRetrieve } from "@/lib/validation";
import { normalizeName, publicApplicationFields, toDate } from "@/lib/applications";
import { ACCESS_COOKIE_NAME, accessCookieOptions, createAccessToken } from "@/lib/access";

export async function POST(request: Request) {
  // 1. This endpoint accepts JSON, for example:
  //    { "firstName": "Maria", "lastName": "Garcia", "dateOfBirth": "1995-04-12" }
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ message: "The request could not be read." }, { status: 400 });
  }
  if (typeof body !== "object" || body === null) {
    return NextResponse.json({ message: "The request could not be read." }, { status: 400 });
  }

  const result = validateRetrieve(body as Record<string, unknown>);
  if (!result.success) {
    return NextResponse.json(
      { message: "Please correct the highlighted fields.", errors: result.errors },
      { status: 400 },
    );
  }
  const { firstName, lastName, dateOfBirth } = result.data;

  try {
    // 2 + 3. Search using the normalized names, so "MARIA" finds "Maria".
    // If the same person applied more than once, we return the newest one.
    const application = await prisma.application.findFirst({
      where: {
        firstNameNormalized: normalizeName(firstName),
        lastNameNormalized: normalizeName(lastName),
        dateOfBirth: toDate(dateOfBirth),
      },
      orderBy: { createdAt: "desc" },
      select: publicApplicationFields,
    });

    // 4a. No match. The message doesn't say WHICH detail was wrong, so it
    // can't be used to find out whether a certain person applied.
    if (!application) {
      return NextResponse.json(
        {
          message:
            "We couldn't find an application with those details. Please check the spelling of your name and your date of birth.",
        },
        { status: 404 },
      );
    }

    // 4b. Match: send the application and set the access pass cookie.
    const response = NextResponse.json({ application });
    response.cookies.set(ACCESS_COOKIE_NAME, createAccessToken(application.id), accessCookieOptions);
    return response;
  } catch (error) {
    console.error("Failed to retrieve application:", error);
    return NextResponse.json(
      { message: "Something went wrong while looking up your application. Please try again." },
      { status: 500 },
    );
  }
}
