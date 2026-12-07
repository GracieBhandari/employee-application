// Tests for where resumes are stored. We fake ("mock") Vercel Blob so these
// tests never touch the internet, and check that the right storage is used.

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const blob = vi.hoisted(() => ({ put: vi.fn(), get: vi.fn(), del: vi.fn() }));
vi.mock("@vercel/blob", () => blob);

import { deleteResume, readResume, saveResume, usesBlobStorage } from "@/lib/resumeStorage";

const pdf = () => new File(["%PDF-1.4 test resume"], "My Resume.pdf", { type: "application/pdf" });

describe("resume storage on Vercel Blob", () => {
  beforeEach(() => {
    vi.stubEnv("BLOB_STORE_ID", "store_test");
    vi.clearAllMocks();
  });
  afterEach(() => vi.unstubAllEnvs());

  it("uses Blob storage only when a store is configured", () => {
    expect(usesBlobStorage()).toBe(true);
    vi.stubEnv("BLOB_STORE_ID", "");
    expect(usesBlobStorage()).toBe(false);
  });

  it("saves the resume privately under a random name", async () => {
    const saved = await saveResume(pdf());

    expect(saved.fileName).toBe("My Resume.pdf");
    expect(saved.storagePath).toMatch(/^resumes\/[0-9a-f-]{36}\.pdf$/);
    expect(blob.put).toHaveBeenCalledWith(
      saved.storagePath,
      expect.any(File),
      expect.objectContaining({ access: "private", addRandomSuffix: false }),
    );
  });

  it("reads a stored resume back", async () => {
    blob.get.mockResolvedValue({ statusCode: 200, stream: new Blob(["%PDF-1.4"]).stream() });
    const path = "resumes/3f1c9a2e-8b7d-4c1e-9f3a-2b6d8e4f1a7c.pdf";

    const bytes = await readResume(path);

    expect(bytes.toString()).toBe("%PDF-1.4");
    expect(blob.get).toHaveBeenCalledWith(path, { access: "private" });
  });

  it("refuses storage paths we did not create", async () => {
    await expect(readResume("../secret.pdf")).rejects.toThrow("Invalid resume storage path");
    await expect(readResume("resumes/other-file.pdf")).rejects.toThrow("Invalid resume storage path");
    expect(blob.get).not.toHaveBeenCalled();
  });

  it("deletes a resume from Blob storage", async () => {
    const path = "resumes/3f1c9a2e-8b7d-4c1e-9f3a-2b6d8e4f1a7c.docx";
    await deleteResume(path);
    expect(blob.del).toHaveBeenCalledWith(path);
  });
});
