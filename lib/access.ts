// "Access passes" for viewing an application. This file only runs on the server.
//
// The problem: after someone looks up their application with name + date
// of birth, we show it on /application/<id> and let them open their resume.
// But we must not let ANYONE who knows (or guesses) an ID see it.
//
// The solution: when a lookup succeeds, the server gives the browser a
// small "pass" in a cookie. The pass says "this browser may view
// application X until time T", and is signed with a secret key that only
// the server knows (ACCESS_TOKEN_SECRET in .env). The details page and the
// resume download both check the pass first. Because of the signature, a
// user cannot edit the pass to point at someone else's application.
//
// A cookie marked "httpOnly" cannot be read by JavaScript in the page, which
// protects it from many kinds of attacks.

import { createHmac, timingSafeEqual } from "node:crypto";

export const ACCESS_COOKIE_NAME = "application_access";
export const ACCESS_MINUTES = 30;

function getSecret(): string {
  const secret = process.env.ACCESS_TOKEN_SECRET;
  if (!secret || secret.length < 32) {
    throw new Error("ACCESS_TOKEN_SECRET is missing or too short. See .env.example.");
  }
  return secret;
}

// An HMAC is a "signature": a code made from the message plus the secret.
// Without the secret, nobody can produce the right code for a new message.
function sign(message: string): string {
  return createHmac("sha256", getSecret()).update(message).digest("base64url");
}

// Creates a pass, for example "af84d6fa-...-96c7.1765078000000.Xy3k...".
export function createAccessToken(applicationId: string): string {
  const expiresAt = Date.now() + ACCESS_MINUTES * 60 * 1000;
  const message = `${applicationId}.${expiresAt}`;
  return `${message}.${sign(message)}`;
}

// True only if the pass is for this exact application, has not expired,
// and has a valid signature.
export function hasAccess(token: string | undefined, applicationId: string): boolean {
  if (!token) return false;
  const parts = token.split(".");
  if (parts.length !== 3) return false;
  const [id, expiresAt, signature] = parts;

  if (id !== applicationId) return false;
  if (!(Number(expiresAt) > Date.now())) return false;

  const expected = Buffer.from(sign(`${id}.${expiresAt}`));
  const actual = Buffer.from(signature);
  // timingSafeEqual compares in constant time, so attackers can't learn
  // the right signature by measuring how long the comparison takes.
  return expected.length === actual.length && timingSafeEqual(expected, actual);
}

// Settings for the cookie that carries the pass.
export const accessCookieOptions = {
  httpOnly: true, // JavaScript in the page can't read it
  sameSite: "lax" as const, // not sent with requests started by other sites
  secure: process.env.NODE_ENV === "production", // HTTPS only when live
  path: "/",
  maxAge: ACCESS_MINUTES * 60, // in seconds
};
