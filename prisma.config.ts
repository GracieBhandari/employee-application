// Prisma's settings file. It tells the Prisma command line tool where the
// schema and migrations live, and how to connect to the database.
//
// "dotenv/config" loads the values from the .env file into process.env,
// so DATABASE_URL below comes from .env (which is never committed).
import "dotenv/config";
import { defineConfig } from "prisma/config";

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
  },
  datasource: {
    // We read process.env directly (instead of Prisma's env() helper) so
    // that "npm install" can still generate the client before you have
    // created your .env file. Migrations need the real value.
    //
    // Hosted databases like Neon give two addresses: a "pooled" one for the
    // running app (DATABASE_URL) and a direct one (DATABASE_URL_UNPOOLED)
    // that migrations need. We use the direct one when it exists.
    url: process.env.DATABASE_URL_UNPOOLED || process.env.DATABASE_URL,
  },
});
