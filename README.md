# Employee Application System

A beginner full-stack project: candidates fill out an employment application,
upload a resume, and later retrieve it with First Name + Last Name + Date of Birth.

Built with Next.js (App Router), TypeScript, Tailwind CSS, Prisma, and PostgreSQL.

## Run it locally

Requirements: Node.js 20.9 or newer, and PostgreSQL 14 or newer.

1. Install the libraries:

   ```bash
   npm install
   ```

2. Create a PostgreSQL user and database (run in `psql` as an admin user,
   and pick your own password):

   ```sql
   CREATE USER app_user WITH PASSWORD 'choose_a_password' CREATEDB;
   CREATE DATABASE employee_application OWNER app_user;
   ```

3. Copy `.env.example` to `.env`. Put your user, password and database
   name into `DATABASE_URL`, and set `ACCESS_TOKEN_SECRET` to a long random
   string (the file shows a command that makes one). Never commit `.env`.

4. Create the tables, then check the database connection:

   ```bash
   npm run db:migrate   # applies the migrations in prisma/migrations
   npm run db:test      # writes, reads and deletes one test record
   ```

5. Start the development server:

   ```bash
   npm run dev
   ```

Open http://localhost:3000 in your browser.

## Security note

Looking up an application with First Name + Last Name + Date of Birth is
fine for this learning project, but it is not strong enough for a real
employment system, because other people may know those details. A real
system should add a one-time code sent to the applicant's email, a secure
access code, or a user account.

After a successful lookup, the server gives the browser a signed,
httpOnly cookie that allows viewing that one application and its resume
for 30 minutes.

## Useful commands

| Command | What it does |
| --- | --- |
| `npm run dev` | Start the app at http://localhost:3000 |
| `npm run db:migrate` | Apply database changes from `prisma/schema.prisma` |
| `npm run db:studio` | Open Prisma Studio, a web page for browsing the database |
| `npm run db:test` | Check that the app can write to and read from the database |
| `npm test` | Run the unit and API tests (fast, no database needed) |
| `npm run test:e2e` | Run the browser tests (needs the database; starts the app if it isn't running) |

## Tests

- `tests/unit/` checks small pieces on their own: validation rules, resume
  checks, name normalizing, date handling and the access pass.
- `tests/api/` calls the backend routes directly with a fake database, to
  test missing fields, bad and oversized resumes, a database failure, and
  successful and unsuccessful retrieval.
- `tests/e2e/` uses Playwright to drive a real browser against the real
  app and database: the full submit-and-retrieve flow, error messages,
  blocked access, and keyboard-only use. It deletes the records it creates.

The first time, install the browser Playwright uses: `npx playwright install chromium`.

## Progress

- [x] Milestone 1: Project setup and home page
- [x] Milestone 2: Static application form
- [x] Milestone 3: PostgreSQL + Prisma
- [x] Milestone 4: Submit application
- [x] Milestone 5: Resume upload
- [x] Milestone 6: Retrieve application
- [x] Milestone 7: Testing
- [ ] Milestone 8: Cleanup and documentation
