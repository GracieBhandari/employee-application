// One shared Prisma client for the whole app.
//
// Prisma 7 talks to PostgreSQL through a "driver adapter". Here we use the
// standard "pg" driver via @prisma/adapter-pg.
//
// Why the globalThis trick? In development, Next.js reloads our code every
// time we save a file. Without this, each reload would open a brand-new
// set of database connections until PostgreSQL runs out. Storing the client
// on globalThis lets every reload reuse the same one.

import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@/lib/generated/prisma/client";

function createPrismaClient() {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    throw new Error("DATABASE_URL is not set. Copy .env.example to .env and fill it in.");
  }
  const adapter = new PrismaPg({ connectionString });
  return new PrismaClient({ adapter });
}

const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

export const prisma = globalForPrisma.prisma ?? createPrismaClient();

if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = prisma;
