// Helpers for turning validated form data into a database record.
// This file only runs on the server.

import type { ApplicationInput } from "@/lib/validation";

// Makes names comparable: "  María " and "maría" both become "maría".
// Used when saving (Milestone 4) and when searching (Milestone 6), so both
// sides are always normalized the same way.
export function normalizeName(name: string): string {
  return name.trim().replace(/\s+/g, " ").toLowerCase();
}

// "2026-12-07" -> a Date at midnight UTC. The database column only keeps
// the date part, so the time and time zone never cause off-by-one days.
export function toDate(value: string): Date {
  return new Date(`${value}T00:00:00.000Z`);
}

// Optional fields: an empty text box becomes NULL in the database.
function emptyToNull(value: string): string | null {
  return value === "" ? null : value;
}

function optionalDate(value: string): Date | null {
  return value === "" ? null : toDate(value);
}

// Builds the object Prisma needs, from data that already passed validation.
// The resume details are passed in separately (they come from file storage).
export function toApplicationRecord(
  input: ApplicationInput,
  resume: { fileName: string; storagePath: string },
) {
  return {
    firstName: input.firstName,
    middleName: emptyToNull(input.middleName),
    lastName: input.lastName,
    firstNameNormalized: normalizeName(input.firstName),
    lastNameNormalized: normalizeName(input.lastName),
    dateOfBirth: toDate(input.dateOfBirth),
    email: input.email,
    phone: input.phone,

    streetAddress: input.streetAddress,
    apartment: emptyToNull(input.apartment),
    city: input.city,
    state: input.state,
    zipCode: input.zipCode,

    positionAppliedFor: input.positionAppliedFor,
    desiredStartDate: optionalDate(input.desiredStartDate),
    employmentType: input.employmentType,
    workAuthorized: input.workAuthorized === "yes",

    employerName: emptyToNull(input.employerName),
    jobTitle: emptyToNull(input.jobTitle),
    employmentStartDate: optionalDate(input.employmentStartDate),
    employmentEndDate: optionalDate(input.employmentEndDate),
    responsibilities: emptyToNull(input.responsibilities),

    schoolName: emptyToNull(input.schoolName),
    degree: emptyToNull(input.degree),
    fieldOfStudy: emptyToNull(input.fieldOfStudy),

    resumeFileName: resume.fileName,
    resumeStoragePath: resume.storagePath,

    certificationAccepted: input.certificationAccepted,
    // createdAt and updatedAt are NOT here: the server sets them itself.
  };
}
