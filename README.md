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

3. Copy `.env.example` to `.env` and put your user, password and database
   name into `DATABASE_URL`. Never commit `.env`.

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

## Useful commands

| Command | What it does |
| --- | --- |
| `npm run dev` | Start the app at http://localhost:3000 |
| `npm run db:migrate` | Apply database changes from `prisma/schema.prisma` |
| `npm run db:studio` | Open Prisma Studio, a web page for browsing the database |
| `npm run db:test` | Check that the app can write to and read from the database |

## Progress

- [x] Milestone 1: Project setup and home page
- [x] Milestone 2: Static application form
- [x] Milestone 3: PostgreSQL + Prisma
- [x] Milestone 4: Submit application
- [x] Milestone 5: Resume upload
- [ ] Milestone 6: Retrieve application
- [ ] Milestone 7: Testing
- [ ] Milestone 8: Cleanup and documentation
