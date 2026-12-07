// Browser tests ("end-to-end" tests). Playwright opens a real Chromium
// browser and uses the app like a person: clicking, typing, uploading.
// These use the REAL server and the REAL database, so they prove that the
// frontend, backend, database and file storage all work together.
//
// Run with:  npm run test:e2e

import { readFile, unlink } from "node:fs/promises";
import path from "node:path";
import { expect, test, type Page } from "@playwright/test";
import "dotenv/config"; // loads DATABASE_URL from .env for the cleanup code
import { prisma } from "@/lib/prisma";

const fixtures = path.join(import.meta.dirname, "..", "fixtures");

// A last name that is unique to this test run, so we can find and delete
// exactly the records these tests create.
const lastName = `Testcase${Date.now()}`;
const applicant = { firstName: "Jordan", lastName, dateOfBirth: "1992-08-30" };

// Fills in every required field (and a few optional ones).
async function fillApplication(page: Page) {
  await page.getByLabel("First name").fill(applicant.firstName);
  await page.getByLabel("Last name").fill(applicant.lastName);
  await page.getByLabel("Date of birth").fill(applicant.dateOfBirth);
  await page.getByLabel("Email address").fill("jordan@example.com");
  await page.getByLabel("Phone number").fill("555-987-6543");
  await page.getByLabel("Street address").fill("42 Oak Ave");
  await page.getByLabel("City").fill("Denver");
  await page.getByLabel("State").selectOption("CO");
  await page.getByLabel("ZIP code").fill("80202");
  await page.getByLabel("Position applying for").fill("Warehouse Associate");
  await page.getByLabel("Part Time").check();
  await page.getByLabel("Yes").check();
  await page.getByLabel("School / college name").fill("Denver High School");
  await page.getByLabel("I certify").check();
}

// Presses Tab until the given element has focus (or fails after a few
// presses). This proves the element can be reached with the keyboard.
async function tabTo(page: Page, target: ReturnType<Page["getByRole"]>, maxPresses = 6) {
  for (let i = 0; i < maxPresses; i++) {
    await page.keyboard.press("Tab");
    if (await target.evaluate((el) => el === document.activeElement)) return;
  }
  throw new Error("Could not reach the element with the Tab key");
}

// After all tests: delete the test records and their resume files.
test.afterAll(async () => {
  const created = await prisma.application.findMany({ where: { lastName } });
  for (const record of created) {
    await unlink(path.join(process.cwd(), "uploads", record.resumeStoragePath)).catch(() => {});
  }
  await prisma.application.deleteMany({ where: { lastName } });
  await prisma.$disconnect();
});

test("submit an application, then retrieve it (the final demo flow)", async ({ page }) => {
  // Home page -> Start New Application
  await page.goto("/");
  await page.getByRole("link", { name: "Start New Application" }).click();
  await expect(page).toHaveURL("/apply");

  // Fill the form and upload a resume
  await fillApplication(page);
  await page.getByLabel("Resume").setInputFiles(path.join(fixtures, "resume.pdf"));
  await expect(page.getByText("Selected file: resume.pdf")).toBeVisible();

  // Submit -> confirmation page with an ID
  await page.getByRole("button", { name: "Submit Application" }).click();
  await expect(page.getByRole("heading", { name: "Application submitted" })).toBeVisible();
  const applicationId = new URL(page.url()).searchParams.get("id")!;
  await expect(page.getByText(applicationId)).toBeVisible();

  // The record is really in PostgreSQL, linked to a stored resume file
  const record = await prisma.application.findUniqueOrThrow({ where: { id: applicationId } });
  expect(record.positionAppliedFor).toBe("Warehouse Associate");
  expect(record.resumeFileName).toBe("resume.pdf");
  expect(record.resumeStoragePath).toMatch(/^[0-9a-f-]{36}\.pdf$/);

  // Back home -> Retrieve My Application (with different capitalization)
  await page.getByRole("link", { name: "Back to home" }).click();
  await page.getByRole("link", { name: "Retrieve My Application" }).click();
  await page.getByLabel("First name").fill("JORDAN");
  await page.getByLabel("Last name").fill(` ${lastName.toLowerCase()} `);
  await page.getByLabel("Date of birth").fill(applicant.dateOfBirth);
  await page.getByRole("button", { name: "Find My Application" }).click();

  // The same application is shown, read-only
  await expect(page).toHaveURL(`/application/${applicationId}`);
  await expect(page.getByRole("heading", { name: "Your Application" })).toBeVisible();
  await expect(page.getByText("Warehouse Associate")).toBeVisible();
  await expect(page.getByText("August 30, 1992")).toBeVisible();
  await expect(page.getByRole("textbox")).toHaveCount(0); // nothing editable

  // The resume downloads and is the same file we uploaded
  const downloadPromise = page.waitForEvent("download");
  await page.getByRole("link", { name: "Download resume.pdf" }).click();
  const download = await downloadPromise;
  const downloaded = await readFile(await download.path());
  expect(downloaded.equals(await readFile(path.join(fixtures, "resume.pdf")))).toBe(true);
});

test("missing required fields show helpful errors", async ({ page }) => {
  await page.goto("/apply");
  await page.getByRole("button", { name: "Submit Application" }).click();

  // (Next.js adds its own empty "alert" for page changes, so we pick ours by its text.)
  const summary = page.getByRole("alert").filter({ hasText: "Please fix" });
  await expect(summary).toContainText("Please fix 14 problems");
  await expect(summary).toContainText("First name is required.");
  // The error is connected to its field for screen readers
  await expect(page.getByLabel("First name")).toHaveAttribute("aria-invalid", "true");
  await expect(page.getByLabel("First name")).toHaveAccessibleDescription("First name is required.");
  // Clicking an error in the summary jumps to the field
  await summary.getByRole("link", { name: "Last name is required." }).click();
  await expect(page.getByLabel("Last name")).toBeFocused();
});

test("an unsupported resume type is rejected", async ({ page }) => {
  await page.goto("/apply");
  await page.getByLabel("Resume").setInputFiles(path.join(fixtures, "notes.txt"));
  await expect(page.getByText("Resume must be a PDF (.pdf) or Word document")).toBeVisible();
});

test("a resume over 5 MB is rejected", async ({ page }) => {
  await page.goto("/apply");
  await page.getByLabel("Resume").setInputFiles({
    name: "huge.pdf",
    mimeType: "application/pdf",
    buffer: Buffer.alloc(6 * 1024 * 1024),
  });
  await expect(page.getByText("Resume must be 5 MB or smaller.")).toBeVisible();
});

test("a fake PDF is caught by the server", async ({ page }) => {
  await page.goto("/apply");
  await fillApplication(page);
  await page.getByLabel("Resume").setInputFiles(path.join(fixtures, "fake.pdf"));
  await page.getByRole("button", { name: "Submit Application" }).click();
  await expect(page.getByRole("alert").filter({ hasText: "does not look like a real PDF or Word document" })).toBeVisible();
});

test("a lookup with no match shows a friendly message", async ({ page }) => {
  await page.goto("/retrieve");
  await page.getByLabel("First name").fill("Nobody");
  await page.getByLabel("Last name").fill(lastName);
  await page.getByLabel("Date of birth").fill("2000-01-01");
  await page.getByRole("button", { name: "Find My Application" }).click();
  await expect(page.getByRole("alert").filter({ hasText: "We couldn't find an application with those details" })).toBeVisible();
  await expect(page).toHaveURL("/retrieve");
});

test("an application can't be viewed without looking it up first", async ({ page, request }) => {
  const anyRecord = await prisma.application.findFirst({ select: { id: true } });
  test.skip(!anyRecord, "needs at least one application in the database");

  await page.goto(`/application/${anyRecord!.id}`);
  await expect(page.getByRole("heading", { name: "Please look up your application" })).toBeVisible();

  const resume = await request.get(`/api/applications/${anyRecord!.id}/resume`);
  expect(resume.status()).toBe(403);
});

test("the retrieve form works with only the keyboard", async ({ page }) => {
  await page.goto("/");
  // Tab to "Retrieve My Application" and press Enter
  await tabTo(page, page.getByRole("link", { name: "Retrieve My Application" }));
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL("/retrieve");

  // Tab to the first field, then type and Tab through the other two
  await tabTo(page, page.getByRole("textbox", { name: "First name" }));
  await page.keyboard.type("Nobody");
  await page.keyboard.press("Tab");
  await expect(page.getByLabel("Last name")).toBeFocused();
  await page.keyboard.type("Here");
  await page.keyboard.press("Tab");
  await expect(page.getByLabel("Date of birth")).toBeFocused();
  await page.keyboard.type("01012000"); // date inputs take typed digits
  await page.keyboard.press("Enter"); // Enter submits the form
  await expect(page.getByRole("alert").filter({ hasText: "We couldn't find an application" })).toBeVisible();
});
