import { describe, expect, it } from "vitest";
import { normalizeName, toApplicationRecord, toDate } from "@/lib/applications";
import { createAccessToken, hasAccess } from "@/lib/access";
import { safeDisplayName, validateResume } from "@/lib/resumeStorage";
import { formatDate } from "@/lib/format";

describe("normalizeName", () => {
  it("ignores capital letters and extra spaces", () => {
    expect(normalizeName("  MARIA  ")).toBe("maria");
    expect(normalizeName("Mary   Ann")).toBe("mary ann");
  });
});

describe("dates", () => {
  it("stores a date at midnight UTC and shows the same day back", () => {
    const date = toDate("1995-04-12");
    expect(date.toISOString()).toBe("1995-04-12T00:00:00.000Z");
    expect(formatDate(date)).toBe("April 12, 1995");
  });
});

describe("toApplicationRecord", () => {
  it("converts form text into database values", () => {
    const record = toApplicationRecord(
      {
        firstName: "Maria", middleName: "", lastName: "Garcia", dateOfBirth: "1995-04-12",
        email: "m@example.com", phone: "5551234567", streetAddress: "1 St", apartment: "",
        city: "Austin", state: "TX", zipCode: "78701", positionAppliedFor: "Cashier",
        desiredStartDate: "", employmentType: "CONTRACT", workAuthorized: "no",
        employerName: "", jobTitle: "", employmentStartDate: "", employmentEndDate: "",
        responsibilities: "", schoolName: "", degree: "", fieldOfStudy: "",
        certificationAccepted: true,
      },
      { fileName: "cv.pdf", storagePath: "abc.pdf" },
    );
    expect(record.middleName).toBeNull(); // empty box -> NULL
    expect(record.workAuthorized).toBe(false); // "no" -> false
    expect(record.lastNameNormalized).toBe("garcia");
    expect(record.resumeStoragePath).toBe("abc.pdf");
  });
});

describe("access pass", () => {
  it("opens the application it was made for", () => {
    expect(hasAccess(createAccessToken("app-1"), "app-1")).toBe(true);
  });

  it("does not open a different application", () => {
    expect(hasAccess(createAccessToken("app-1"), "app-2")).toBe(false);
  });

  it("rejects a pass that was edited or is missing", () => {
    const [, expires, signature] = createAccessToken("app-1").split(".");
    expect(hasAccess(`app-2.${expires}.${signature}`, "app-2")).toBe(false);
    expect(hasAccess("garbage", "app-1")).toBe(false);
    expect(hasAccess(undefined, "app-1")).toBe(false);
  });
});

describe("resume file checks", () => {
  // In Node, we can build a File in memory: contents, then the file name.
  it("accepts a file whose contents really are a PDF", async () => {
    expect(await validateResume(new File(["%PDF-1.4 ..."], "cv.pdf"))).toBeNull();
  });

  it("rejects a text file renamed to .pdf", async () => {
    expect(await validateResume(new File(["hello"], "cv.pdf"))).toMatch(/does not look like/);
  });

  it("makes a dangerous file name safe to store and show", () => {
    expect(safeDisplayName("../../etc/passwd")).toBe("passwd");
    expect(safeDisplayName('my<script>"cv".pdf')).toBe("my_script__cv_.pdf");
  });
});
