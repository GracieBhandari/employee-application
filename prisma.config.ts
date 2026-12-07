// Prisma's settings file. It tells the Prisma command line tool where the
// schema and migrations live, and how to connect to the database.
//
// "dotenv/config" loads the values from the .env file into process.env,
// so DATABASE_URL below comes from .env (which is never committed).
import "dotenv/config";
import { defineConfig, env } from "prisma/config";

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
  },
  datasource: {
    url: env("DATABASE_URL"),
  },
});
