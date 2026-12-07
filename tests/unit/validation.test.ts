// Unit tests: they check one small piece of code at a time, with no
// browser, server or database involved. They run in well under a second.
//
// Each test follows the same pattern:
//   1. prepare some input,
//   2. call the function,
//   3. "expect" the result to be what we want.

import { describe, expect, it } from "vitest";
import { checkResumeFile, validateApplication, validateRetrieve } from "@/lib/validation";

// A complete, valid application. Tests copy it and change one thing.
const validApplication = {
  firstName: "Maria",
  middleName: "",
  lastName: "Garcia",
  dateOfBirth: "1995-04-12",
  email: "maria@example.com",
  phone: "555-123-4567",
  streetAddress: "12 Main St",
  apartment: "",
  city: "Austin",
  state: "TX",
  zipCode: "78701",
  positionAppliedFor: "Cashier",
  desiredStartDate: "",
  employmentType: "FULL_TIME",
  workAuthorized: "yes",
  employerName: "",
  jobTitle: "",
  employmentStartDate: "",
  employmentEndDate: "",
  responsibilities: "",
  schoolName: "",
  degree: "",
  fieldOfStudy: "",
  certificationAccepted: true,
};

describe("validateApplication", () => {
  it("accepts a complete, valid application", () => {
    expect(validateApplication(validApplication).success).toBe(true);
  });

  it("trims extra spaces from text fields", () => {
    const result = validateApplication({ ...validApplication, firstName: "  Maria  " });
    expect(result.success && result.data.firstName).toBe("Maria");
  });

  it("lists every missing required field", () => {
    const result = validateApplication({});
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.errors.firstName).toBe("First name is required.");
      expect(result.errors.lastName).toBe("Last name is required.");
      expect(result.errors.email).toBe("Email address is required.");
      expect(result.errors.certificationAccepted).toBeDefined();
    }
  });

  it("treats a name made only of spaces as missing", () => {
    const result = validateApplication({ ...validApplication, lastName: "   " });
    expect(!result.success && result.errors.lastName).toBe("Last name is required.");
  });

  it.each([
    ["email", "not-an-email"],
    ["phone", "123"],
    ["zipCode", "1234"],
    ["state", "XX"],
    ["employmentType", "WEEKENDS"],
    ["dateOfBirth", "2026-02-31"], // February 31st doesn't exist
  ])("rejects an invalid %s (%s)", (field, value) => {
    const result = validateApplication({ ...validApplication, [field]: value });
    expect(!result.success && result.errors[field]).toBeTruthy();
  });

  it("rejects a date of birth in the future", () => {
    const result = validateApplication({ ...validApplication, dateOfBirth: "2999-01-01" });
    expect(!result.success && result.errors.dateOfBirth).toBe("Date of birth must be in the past.");
  });

  it("requires the certification box to be checked", () => {
    const result = validateApplication({ ...validApplication, certificationAccepted: false });
    expect(!result.success && result.errors.certificationAccepted).toBeTruthy();
  });

  it("rejects a job end date before its start date", () => {
    const result = validateApplication({
      ...validApplication,
      employmentStartDate: "2023-01-01",
      employmentEndDate: "2022-01-01",
    });
    expect(!result.success && result.errors.employmentEndDate).toBe(
      "End date cannot be before the start date.",
    );
  });
});

describe("checkResumeFile", () => {
  it.each(["resume.pdf", "Resume.PDF", "cv.doc", "cv.docx"])("accepts %s", (name) => {
    expect(checkResumeFile({ name, size: 1000 })).toBeNull();
  });

  it("rejects a missing or empty file", () => {
    expect(checkResumeFile(null)).toMatch(/choose a resume/);
    expect(checkResumeFile({ name: "resume.pdf", size: 0 })).toMatch(/choose a resume/);
  });

  it.each(["photo.jpg", "notes.txt", "resume.pdf.exe"])("rejects %s", (name) => {
    expect(checkResumeFile({ name, size: 1000 })).toMatch(/PDF/);
  });

  it("accepts exactly 5 MB but rejects anything bigger", () => {
    expect(checkResumeFile({ name: "a.pdf", size: 5 * 1024 * 1024 })).toBeNull();
    expect(checkResumeFile({ name: "a.pdf", size: 5 * 1024 * 1024 + 1 })).toMatch(/5 MB/);
  });
});

describe("validateRetrieve", () => {
  it("accepts the three lookup fields", () => {
    const result = validateRetrieve({ firstName: "Maria", lastName: "Garcia", dateOfBirth: "1995-04-12" });
    expect(result.success).toBe(true);
  });

  it("requires all three fields", () => {
    const result = validateRetrieve({});
    expect(result.success).toBe(false);
    if (!result.success) expect(Object.keys(result.errors).sort()).toEqual(["dateOfBirth", "firstName", "lastName"]);
  });
});
