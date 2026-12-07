// Saving and checking resume files. This file only runs on the server.
//
// Rules (from the assignment):
//   - Only PDF (.pdf) and Word (.doc / .docx) files, at most 5 MB.
//   - Check the file ON THE SERVER, because a browser can be tricked.
//   - Never use the applicant's file name as the name on disk. We create a
//     random, unique name instead. (A name like "../../secret" could
//     otherwise write files in the wrong place.)
//   - Store the file outside the database. The database only keeps the
//     file's name and where we saved it.
//
// Where files go:
//   - On your computer (no Blob settings in .env): the "uploads" folder.
//   - On Vercel: a PRIVATE Vercel Blob store. Hosting like Vercel throws
//     away files written to disk between requests, so a local folder would
//     lose every resume. "Private" means nobody can open a file by its URL;
//     only our server can read it, after checking the access cookie.
//   The rest of the app calls saveResume / readResume / deleteResume and
//   does not need to know which one is used.

import { randomUUID } from "node:crypto";
import { mkdir, readFile, unlink, writeFile } from "node:fs/promises";
import path from "node:path";
import { del, get, put } from "@vercel/blob";
import { checkResumeFile } from "@/lib/validation";

// The "uploads" folder at the project root. It is listed in .gitignore,
// so resumes are never committed to GitHub.
const UPLOAD_DIR = path.join(process.cwd(), "uploads");

// Vercel adds BLOB_STORE_ID automatically when a Blob store is connected
// to the project. BLOB_READ_WRITE_TOKEN lets you use a store from your own
// computer too. If neither is set, we use the local folder.
export function usesBlobStorage(): boolean {
  return Boolean(process.env.BLOB_STORE_ID || process.env.BLOB_READ_WRITE_TOKEN);
}

// Blob names look like "resumes/<uuid>.pdf". This pattern only accepts
// names we created ourselves, so a bad value can never point elsewhere.
const BLOB_PATH_PATTERN = /^resumes\/[0-9a-f-]{36}\.(pdf|docx?)$/;

// The first bytes of a file ("magic numbers") reveal its real type, no
// matter what the file is called. Renaming photo.exe to photo.pdf does
// not change these bytes.
const FILE_SIGNATURES: Record<string, number[]> = {
  ".pdf": [0x25, 0x50, 0x44, 0x46], // "%PDF"
  ".docx": [0x50, 0x4b, 0x03, 0x04], // "PK..", a .docx is really a zip file
  ".doc": [0xd0, 0xcf, 0x11, 0xe0], // the old Word format
};

function getExtension(fileName: string): string {
  return path.extname(fileName).toLowerCase();
}

function startsWithSignature(bytes: Uint8Array, signature: number[]): boolean {
  return signature.every((byte, i) => bytes[i] === byte);
}

// Checks a file. Returns an error message, or null if the file is OK.
export async function validateResume(file: File | null): Promise<string | null> {
  // Same extension and size rules as the browser (shared code).
  const basicProblem = checkResumeFile(file);
  if (basicProblem || !file) return basicProblem;

  // Extra server-only check: do the contents match the extension?
  const firstBytes = new Uint8Array(await file.slice(0, 8).arrayBuffer());
  const signature = FILE_SIGNATURES[getExtension(file.name)];
  if (!signature || !startsWithSignature(firstBytes, signature)) {
    return "This file does not look like a real PDF or Word document. Please choose another file.";
  }
  return null;
}

// Makes the original name safe to store and show: keeps only the final
// name part, removes unusual characters and limits the length.
export function safeDisplayName(fileName: string): string {
  const base = path.basename(fileName).replace(/[^\w.\- ()]/g, "_").trim();
  return base.slice(-150) || "resume";
}

// Saves the file under a new random name and returns where it went.
// Call validateResume first!
export async function saveResume(file: File): Promise<{ fileName: string; storagePath: string }> {
  // For example: "3f1c9a2e-8b7d-4c1e-9f3a-2b6d8e4f1a7c.pdf"
  const storedName = `${randomUUID()}${getExtension(file.name)}`;
  const fileName = safeDisplayName(file.name); // shown to people

  if (usesBlobStorage()) {
    const blobPath = `resumes/${storedName}`;
    await put(blobPath, file, {
      access: "private",
      addRandomSuffix: false, // our UUID is already unique
      contentType: file.type || "application/octet-stream",
    });
    return { fileName, storagePath: blobPath };
  }

  await mkdir(UPLOAD_DIR, { recursive: true });
  const bytes = Buffer.from(await file.arrayBuffer());
  await writeFile(path.join(UPLOAD_DIR, storedName), bytes);

  return {
    fileName,
    storagePath: storedName, // used by the server to find the file
  };
}

// Checks a Blob name before we use it.
function blobPath(storagePath: string): string {
  if (!BLOB_PATH_PATTERN.test(storagePath)) throw new Error("Invalid resume storage path");
  return storagePath;
}

// Builds the full path from a stored name, refusing anything that tries to
// leave the uploads folder.
function fullPath(storagePath: string): string {
  const resolved = path.resolve(UPLOAD_DIR, storagePath);
  if (path.dirname(resolved) !== UPLOAD_DIR) throw new Error("Invalid resume storage path");
  return resolved;
}

// Reads a stored resume (used by the resume download route).
export async function readResume(storagePath: string): Promise<Buffer> {
  if (usesBlobStorage()) {
    const result = await get(blobPath(storagePath), { access: "private" });
    if (!result || result.statusCode !== 200) throw new Error("Resume not found in Blob storage");
    // Resumes are at most 5 MB, so reading the whole file into memory is fine.
    return Buffer.from(await new Response(result.stream).arrayBuffer());
  }
  return readFile(fullPath(storagePath));
}

// Deletes a stored resume. Used when the database save fails, so we don't
// keep a file that no application points to.
export async function deleteResume(storagePath: string): Promise<void> {
  if (usesBlobStorage()) {
    try {
      await del(blobPath(storagePath));
    } catch {
      // Nothing to clean up, or the store is unreachable: ignore.
    }
    return;
  }
  await unlink(fullPath(storagePath)).catch(() => {});
}
