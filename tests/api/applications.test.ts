// API tests: they call our backend route functions directly, the same way
// Next.js does when a request arrives, and check the response.
//
// We replace ("mock") the database and file saving with fakes. That lets us
// test situations that are hard to create for real, such as the database
// being down, and keeps these tests fast. The browser tests in tests/e2e
// use the real database instead.

import { beforeEach, describe, expect, it, vi } from "vitest";

// vi.hoisted creates the fakes before the route files are loaded.
const db = vi.hoisted(() => ({
  application: { create: vi.fn(), findFirst: vi.fn() },
}));
const storage = vi.hoisted(() => ({ saveResume: vi.fn(), deleteResume: vi.fn() }));

// Whenever the app imports "@/lib/prisma", give it our fake database.
vi.mock("@/lib/prisma", () => ({ prisma: db }));
// Keep the real file checks, but fake the saving and deleting of files.
vi.mock("@/lib/resumeStorage", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/resumeStorage")>()),
  saveResume: storage.saveResume,
  deleteResume: storage.deleteResume,
}));

import { POST as submitApplication } from "@/app/api/applications/route";
import { POST as retrieveApplication } from "@/app/api/applications/retrieve/route";

const validFields: Record<string, string> = {
  firstName: "Maria",
  lastName: "Garcia",
  dateOfBirth: "1995-04-12",
  email: "maria@example.com",
  phone: "555-123-4567",
  streetAddress: "12 Main St",
  city: "Austin",
  state: "TX",
  zipCode: "78701",
  positionAppliedFor: "Cashier",
  employmentType: "FULL_TIME",
  workAuthorized: "yes",
  certificationAccepted: "on",
};

const pdf = () => new File(["%PDF-1.4 test resume"], "resume.pdf", { type: "application/pdf" });

// Builds a request like the one our form sends.
function submitRequest(fields: Record<string, string>, resume: File | null = pdf()) {
  const body = new FormData();
  for (const [key, value] of Object.entries(fields)) body.append(key, value);
  if (resume) body.append("resume", resume);
  return new Request("http://localhost/api/applications", { method: "POST", body });
}

function retrieveRequest(body: unknown) {
  return new Request("http://localhost/api/applications/retrieve", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
}

beforeEach(() => {
  vi.resetAllMocks();
  vi.spyOn(console, "error").mockImplementation(() => {}); // keep test output tidy
  storage.saveResume.mockResolvedValue({ fileName: "resume.pdf", storagePath: "stored.pdf" });
  db.application.create.mockResolvedValue({ id: "new-application-id" });
});

describe("POST /api/applications", () => {
  it("saves a valid application and returns its ID", async () => {
    const response = await submitApplication(submitRequest(validFields));

    expect(response.status).toBe(201);
    expect(await response.json()).toEqual({ id: "new-application-id" });
    // The record sent to the database is linked to the saved file.
    const saved = db.application.create.mock.calls[0][0].data;
    expect(saved.resumeStoragePath).toBe("stored.pdf");
    expect(saved.firstNameNormalized).toBe("maria");
  });

  it("rejects missing required fields and saves nothing", async () => {
    const fields = { ...validFields };
    delete fields.firstName;
    delete fields.email;
    const response = await submitApplication(submitRequest(fields));
    const body = await response.json();

    expect(response.status).toBe(400);
    expect(body.errors.firstName).toBe("First name is required.");
    expect(body.errors.email).toBe("Email address is required.");
    expect(storage.saveResume).not.toHaveBeenCalled();
    expect(db.application.create).not.toHaveBeenCalled();
  });

  it("rejects a missing resume", async () => {
    const response = await submitApplication(submitRequest(validFields, null));
    expect(response.status).toBe(400);
    expect((await response.json()).errors.resume).toMatch(/choose a resume/);
  });

  it("rejects an unsupported resume type", async () => {
    const response = await submitApplication(submitRequest(validFields, new File(["hi"], "notes.txt")));
    expect(response.status).toBe(400);
    expect((await response.json()).errors.resume).toMatch(/PDF/);
    expect(db.application.create).not.toHaveBeenCalled();
  });

  it("rejects a text file pretending to be a PDF", async () => {
    const response = await submitApplication(submitRequest(validFields, new File(["hi"], "resume.pdf")));
    expect(response.status).toBe(400);
    expect((await response.json()).errors.resume).toMatch(/does not look like/);
  });

  it("rejects a resume larger than 5 MB", async () => {
    const big = new File(["%PDF", new Uint8Array(5 * 1024 * 1024)], "big.pdf");
    const response = await submitApplication(submitRequest(validFields, big));
    expect(response.status).toBe(400);
    expect((await response.json()).errors.resume).toBe("Resume must be 5 MB or smaller.");
  });

  it("shows a friendly message and removes the file when the database fails", async () => {
    db.application.create.mockRejectedValue(new Error("connection refused"));

    const response = await submitApplication(submitRequest(validFields));
    const body = await response.json();

    expect(response.status).toBe(500);
    expect(body.message).toBe("Something went wrong while saving your application. Please try again.");
    expect(JSON.stringify(body)).not.toContain("connection refused"); // no technical details leak
    expect(storage.deleteResume).toHaveBeenCalledWith("stored.pdf");
  });
});

describe("POST /api/applications/retrieve", () => {
  const lookup = { firstName: "  MARIA ", lastName: "garcia", dateOfBirth: "1995-04-12" };

  it("finds an application, ignoring capital letters and spaces, and gives an access pass", async () => {
    db.application.findFirst.mockResolvedValue({ id: "app-1", firstName: "Maria" });

    const response = await retrieveApplication(retrieveRequest(lookup));

    expect(response.status).toBe(200);
    expect((await response.json()).application.id).toBe("app-1");
    // The database was searched with normalized names and a real date.
    expect(db.application.findFirst.mock.calls[0][0].where).toEqual({
      firstNameNormalized: "maria",
      lastNameNormalized: "garcia",
      dateOfBirth: new Date("1995-04-12T00:00:00.000Z"),
    });
    // The access pass cookie is set and hidden from page JavaScript.
    expect(response.headers.get("set-cookie")).toMatch(/application_access=app-1\..*HttpOnly/i);
  });

  it("returns a friendly 404 and no data when nothing matches", async () => {
    db.application.findFirst.mockResolvedValue(null);

    const response = await retrieveApplication(retrieveRequest(lookup));
    const body = await response.json();

    expect(response.status).toBe(404);
    expect(body.message).toMatch(/couldn't find an application/);
    expect(body.application).toBeUndefined();
    expect(response.headers.get("set-cookie")).toBeNull();
  });

  it("requires all three lookup fields", async () => {
    const response = await retrieveApplication(retrieveRequest({ firstName: "Maria" }));
    expect(response.status).toBe(400);
    expect(db.application.findFirst).not.toHaveBeenCalled();
  });

  it("shows a friendly message when the database fails", async () => {
    db.application.findFirst.mockRejectedValue(new Error("database down"));
    const response = await retrieveApplication(retrieveRequest(lookup));
    expect(response.status).toBe(500);
    expect((await response.json()).message).toMatch(/Something went wrong/);
  });
});
