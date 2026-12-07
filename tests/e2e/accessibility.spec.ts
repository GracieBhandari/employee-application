// Automated accessibility check. axe-core scans each page for common
// problems: missing labels, low color contrast, wrong heading order,
// buttons without names, and more. It can't catch everything (a person
// still needs to try the keyboard and a screen reader), but it catches a lot.

import "dotenv/config";
import { readFile, unlink } from "node:fs/promises";
import path from "node:path";
import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { prisma } from "@/lib/prisma";

const lastName = `Axecheck${Date.now()}`;

test.afterAll(async () => {
  const created = await prisma.application.findMany({ where: { lastName } });
  for (const record of created) {
    await unlink(path.join(process.cwd(), "uploads", record.resumeStoragePath)).catch(() => {});
  }
  await prisma.application.deleteMany({ where: { lastName } });
  await prisma.$disconnect();
});

async function expectNoAccessibilityProblems(page: Page) {
  const results = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"]) // the common WCAG rules
    .analyze();
  // On failure, this prints each problem and the elements it affects.
  expect(
    results.violations.map((v) => ({ rule: v.id, problem: v.help, elements: v.nodes.map((n) => n.target) })),
  ).toEqual([]);
}

test("home page", async ({ page }) => {
  await page.goto("/");
  await expectNoAccessibilityProblems(page);
});

test("application form, empty", async ({ page }) => {
  await page.goto("/apply");
  await expectNoAccessibilityProblems(page);
});

test("application form, showing errors", async ({ page }) => {
  await page.goto("/apply");
  await page.getByRole("button", { name: "Submit Application" }).click();
  await expect(page.getByText("Please fix 14 problems")).toBeVisible();
  await expectNoAccessibilityProblems(page);
});

test("retrieve page, showing a no-match message", async ({ page }) => {
  await page.goto("/retrieve");
  await page.getByLabel("First name").fill("Nobody");
  await page.getByLabel("Last name").fill("Here");
  await page.getByLabel("Date of birth").fill("2000-01-01");
  await page.getByRole("button", { name: "Find My Application" }).click();
  await expect(page.getByText("We couldn't find an application")).toBeVisible();
  await expectNoAccessibilityProblems(page);
});

test("application details page, without access", async ({ page }) => {
  await page.goto("/application/not-a-real-id");
  await expectNoAccessibilityProblems(page);
});

test("confirmation page, unknown ID", async ({ page }) => {
  await page.goto("/confirmation?id=not-a-real-id");
  await expectNoAccessibilityProblems(page);
});

test("confirmation and details pages for a real application", async ({ page }) => {
  // Create an application straight through the API (faster than the form).
  const resume = await readFile(path.join(import.meta.dirname, "..", "fixtures", "resume.pdf"));
  const submit = await page.request.post("/api/applications", {
    multipart: {
      firstName: "Axe", lastName, dateOfBirth: "1990-05-05", email: "axe@example.com",
      phone: "555-111-2222", streetAddress: "1 Test St", city: "Boston", state: "MA",
      zipCode: "02101", positionAppliedFor: "Tester", employmentType: "CONTRACT",
      workAuthorized: "yes", certificationAccepted: "on",
      resume: { name: "resume.pdf", mimeType: "application/pdf", buffer: resume },
    },
  });
  expect(submit.status()).toBe(201);
  const { id } = await submit.json();

  await page.goto(`/confirmation?id=${id}`);
  await expect(page.getByRole("heading", { name: "Application submitted" })).toBeVisible();
  await expectNoAccessibilityProblems(page);

  // Look it up (this also gives the browser its access pass), then check the details page.
  const lookup = await page.request.post("/api/applications/retrieve", {
    data: { firstName: "Axe", lastName, dateOfBirth: "1990-05-05" },
  });
  expect(lookup.status()).toBe(200);
  await page.goto(`/application/${id}`);
  await expect(page.getByRole("heading", { name: "Your Application" })).toBeVisible();
  await expectNoAccessibilityProblems(page);
});
