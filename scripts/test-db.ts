// Milestone 3 check: write one test application to the database, read it
// back, then delete it so it doesn't get in the way later.
//
// Run with:  npm run db:test

import "dotenv/config";
import { prisma } from "../lib/prisma";

async function main() {
  // 1. Write a record. Notice we never write SQL: Prisma builds safe,
  //    parameterized SQL for us.
  const created = await prisma.application.create({
    data: {
      firstName: "Test",
      lastName: "Applicant",
      firstNameNormalized: "test",
      lastNameNormalized: "applicant",
      dateOfBirth: new Date("1990-01-15"),
      email: "test@example.com",
      phone: "555-123-4567",
      streetAddress: "1 Test Street",
      city: "Austin",
      state: "TX",
      zipCode: "78701",
      positionAppliedFor: "Test Position",
      employmentType: "FULL_TIME",
      workAuthorized: true,
      resumeFileName: "placeholder.pdf",
      resumeStoragePath: "placeholder",
      certificationAccepted: true,
    },
  });
  console.log("Created application with id:", created.id);
  console.log("createdAt was set automatically:", created.createdAt.toISOString());

  // 2. Read it back by its id.
  const found = await prisma.application.findUnique({ where: { id: created.id } });
  console.log("Read it back:", found?.firstName, found?.lastName, found?.dateOfBirth.toISOString().slice(0, 10));

  // 3. Count rows, then clean up.
  console.log("Rows in Application table:", await prisma.application.count());
  await prisma.application.delete({ where: { id: created.id } });
  console.log("Deleted the test record. Database works!");
}

main()
  .catch((error) => {
    console.error("Database test failed:", error);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
