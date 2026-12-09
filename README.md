# Employee Application System

A full-stack job application web app. A candidate fills out an employment
application, uploads a resume, and submits it. Everything is saved in a
PostgreSQL database. Later, the candidate can retrieve the application with
their First Name + Last Name + Date of Birth.

**Live demo:** [employee-application-smoky.vercel.app](https://employee-application-smoky.vercel.app)

![Home page](docs/screenshots/home.png)

| Validation errors | Confirmation | Retrieved application | Mobile |
| --- | --- | --- | --- |
| ![Form with validation errors](docs/screenshots/validation-errors.png) | ![Confirmation page with application ID](docs/screenshots/confirmation.png) | ![Read-only application details](docs/screenshots/application-details.png) | ![Form on a phone](docs/screenshots/mobile.png) |

## Project guides

Three PDF guides that explain this project in depth, checked against the code
at commit `97e876b`:

| Guide | Pages | What it covers |
| --- | --- | --- |
| [Project Master Bible](docs/guides/Project_Master_Bible.pdf) | 276 | Architecture, every file explained, database, APIs, testing, security, deployment, design decisions, 60 interview questions, a rebuild checklist and the full source code |
| [Quick Revision Guide](docs/guides/Project_Quick_Revision_Guide.pdf) | 17 | The important parts, condensed for a fast review |
| [Interview Cheat Sheet](docs/guides/Project_Interview_Cheat_Sheet.pdf) | 11 | Talking points, short answers to likely questions and a demo order |

## Tech stack

| Layer | Tools |
| --- | --- |
| Frontend | Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS |
| Backend | Next.js API routes, Zod validation (shared by browser and server) |
| Database | PostgreSQL with Prisma ORM and migrations |
| File storage | Private Vercel Blob store in production, local `uploads/` folder in development |
| Testing | Vitest (unit and API tests), Playwright (browser tests), axe-core (accessibility) |
| Hosting | Vercel, with a Neon PostgreSQL database |

## Features

- Home page with **Start New Application** and **Retrieve My Application**
- Application form with personal, address, position, work history,
  education, resume and certification sections
- Validation in the browser **and** on the server, with clear messages
  linked to each field
- Resume upload (PDF, DOC, DOCX, up to 5 MB), checked by extension, size and
  real file contents, stored under a random file name in private storage
- Confirmation page with a unique application ID
- Lookup by name and date of birth (not case-sensitive), showing the
  application read-only with a resume download
- Works with only a keyboard, on desktop and mobile

## Requirements

- [Node.js](https://nodejs.org/) 20.9 or newer
- [PostgreSQL](https://www.postgresql.org/download/) 14 or newer

## Setup from scratch

1. **Get the code and install the libraries**

   ```bash
   git clone https://github.com/GracieBhandari/employee-application.git
   cd employee-application
   npm install
   ```

   `npm install` also runs `prisma generate`, which builds the database
   client code in `lib/generated/prisma`.

2. **Create a PostgreSQL user and database.** Open `psql` as an admin user
   (for example `sudo -u postgres psql` on Linux, or `psql postgres` on a
   Mac with Homebrew) and run, using your own password:

   ```sql
   CREATE USER app_user WITH PASSWORD 'choose_a_password' CREATEDB;
   CREATE DATABASE employee_application OWNER app_user;
   ```

3. **Create your `.env` file**

   ```bash
   cp .env.example .env
   ```

   Then edit `.env`:
   - `DATABASE_URL`: put in your user, password and database name.
   - `ACCESS_TOKEN_SECRET`: a long random string. Make one with
     `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`.

   `.env` is in `.gitignore`. Never commit it.

4. **Create the database tables and check the connection**

   ```bash
   npm run db:migrate   # creates the Application table
   npm run db:test      # writes, reads and deletes one test record
   ```

5. **Start the app**

   ```bash
   npm run dev
   ```

   Open http://localhost:3000.

## Commands

| Command | What it does |
| --- | --- |
| `npm run dev` | Start the app at http://localhost:3000 |
| `npm run build` | Build for production (also checks for errors) |
| `npm run vercel-build` | What Vercel runs: applies database migrations, then builds |
| `npm run lint` | Check the code for common mistakes |
| `npm run db:migrate` | Apply database changes from `prisma/schema.prisma` |
| `npm run db:studio` | Open Prisma Studio, a web page for browsing the database |
| `npm run db:test` | Check that the app can write to and read from the database |
| `npm test` | Run the unit and API tests (fast, no database needed) |
| `npm run test:e2e` | Run the browser and accessibility tests (needs the database) |

Before the first `npm run test:e2e`, install the browser Playwright uses:
`npx playwright install chromium`.

## Demo walkthrough

1. Open http://localhost:3000 and click **Start New Application**.
2. Fill in the form, choose a PDF or Word resume, check the certification
   box, and click **Submit Application**.
3. Note the application ID on the confirmation page.
4. Show the saved record: run `npm run db:studio` and open the
   `Application` table, or run this in `psql`:
   ```sql
   SELECT id, "firstName", "lastName", "resumeFileName", "resumeStoragePath", "createdAt"
   FROM "Application" ORDER BY "createdAt" DESC LIMIT 1;
   ```
   On your computer, the resume itself is in the `uploads/` folder under the
   name shown in `resumeStoragePath`. On Vercel it is in the private Blob
   store under that name.
5. Go back to the home page and click **Retrieve My Application**.
6. Enter the same first name, last name and date of birth, then click
   **Find My Application**. The application appears read-only, with a link
   to download the resume.

## How it works

```
Browser (React form)  --fetch-->  API route (Next.js server)  --Prisma-->  PostgreSQL
                                        |
                                        +--> resume files: uploads/ folder (local)
                                                         or private Vercel Blob (online)
```

The browser never talks to the database directly. It sends requests to
these API routes:

| Method and path | What it does |
| --- | --- |
| `POST /api/applications` | Takes the form and resume (multipart form data). Validates everything, saves the file, saves the record, and returns `{ id }`. Status 201 = saved, 400 = something to fix, 500 = server problem. |
| `POST /api/applications/retrieve` | Takes JSON `{ firstName, lastName, dateOfBirth }`. Normalizes the names, searches the database, and returns `{ application }` plus an access cookie, or 404 with a friendly message. |
| `GET /api/applications/:id/resume` | Sends the resume file, but only to a browser with a valid access cookie for that application (otherwise 403). |

## Project structure

```
app/
  page.tsx                          Home page (/)
  apply/page.tsx                    Application form page (/apply)
  confirmation/page.tsx             Confirmation with application ID
  retrieve/page.tsx                 Lookup page (/retrieve)
  application/[id]/page.tsx         Read-only application details
  api/applications/route.ts         POST: submit an application
  api/applications/retrieve/route.ts      POST: look up an application
  api/applications/[id]/resume/route.ts   GET: download a resume
components/
  ApplicationForm.tsx               The full form and its submit logic
  FormField.tsx                     Reusable, accessible form fields
  ResumeUpload.tsx                  Resume picker with instant checks
  RetrieveForm.tsx                  The three-field lookup form
lib/
  validation.ts                     Validation rules (shared by browser and server)
  applications.ts                   Converts form data to database records
  resumeStorage.ts                  Checks, saves and reads resume files (local folder or Vercel Blob)
  access.ts                         Signed access cookie for viewing an application
  prisma.ts                         Shared database client
  format.ts                         Date and label formatting
prisma/
  schema.prisma                     Database table definition
  migrations/                       SQL that creates the tables
docs/screenshots/                   Images used in this README
docs/guides/                        PDF guides to the project (see above)
scripts/test-db.ts                  Database connection check
tests/
  unit/                             Small, fast tests of single functions
  api/                              Tests of the API routes with a fake database
  e2e/                              Real-browser tests, including accessibility
  fixtures/                         Sample files used by the tests
uploads/                            Uploaded resumes (local only, gitignored)
.env.example                        Example settings (copy to .env)
```

## Deploying to Vercel

The live version runs on [Vercel](https://vercel.com) (free Hobby plan)
with a [Neon](https://neon.com) PostgreSQL database and a private
[Vercel Blob](https://vercel.com/docs/vercel-blob) store for resumes.

1. Import this GitHub repository in Vercel (**Add New... > Project**).
2. Before the first deploy, add one environment variable:
   `ACCESS_TOKEN_SECRET`, a long random string (see step 3 of the setup).
3. In the project's **Storage** tab, create a **Neon** Postgres database and
   connect it. This adds `DATABASE_URL` and `DATABASE_URL_UNPOOLED`.
4. In the same tab, create a **Blob** store with access set to **Private**
   and connect it. This adds `BLOB_STORE_ID`.
5. Redeploy. `vercel.json` tells Vercel to run the `vercel-build` script,
   which runs `prisma migrate deploy` to
   create the tables, then builds the app.

How the code adapts:

- `lib/resumeStorage.ts` uses Vercel Blob when `BLOB_STORE_ID` (or
  `BLOB_READ_WRITE_TOKEN`) is set, and the local `uploads/` folder otherwise.
  Serverless hosting deletes files written to disk, so a folder would not work
  online.
- `prisma.config.ts` uses the direct (unpooled) database address for
  migrations when one exists.
- Vercel limits a request to about 4.5 MB, so online the largest resume that
  fits is a little over 4 MB. The form shows a clear message if a file is
  too large for the server.

## Security notes

- **Lookup is not strong authentication.** First Name + Last Name + Date of
  Birth is fine for this learning project, but other people may know those
  details. A real system should add a one-time code sent to the applicant's
  email, a secure access code, or a user account. It should also limit how
  many lookups one visitor can try.
- After a successful lookup, the server sets a signed, `httpOnly` cookie
  that allows viewing that one application and its resume for 30 minutes.
- All input is validated again on the server. Prisma builds parameterized
  queries, so there is no hand-written SQL.
- Resumes are checked on the server by extension, size (5 MB) and file
  signature, and saved under a random name. The applicant's file name is
  only stored as text for display.
- `.env`, `uploads/` and generated files are in `.gitignore`.
- Online, resumes are kept in a **private** Vercel Blob store. Files there
  have no public link: the only way to download one is through our resume
  route, which checks the access cookie first.
