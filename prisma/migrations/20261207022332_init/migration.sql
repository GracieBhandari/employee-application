-- CreateEnum
CREATE TYPE "EmploymentType" AS ENUM ('FULL_TIME', 'PART_TIME', 'CONTRACT');

-- CreateTable
CREATE TABLE "Application" (
    "id" TEXT NOT NULL,
    "firstName" TEXT NOT NULL,
    "middleName" TEXT,
    "lastName" TEXT NOT NULL,
    "dateOfBirth" DATE NOT NULL,
    "email" TEXT NOT NULL,
    "phone" TEXT NOT NULL,
    "streetAddress" TEXT NOT NULL,
    "apartment" TEXT,
    "city" TEXT NOT NULL,
    "state" TEXT NOT NULL,
    "zipCode" TEXT NOT NULL,
    "positionAppliedFor" TEXT NOT NULL,
    "desiredStartDate" DATE,
    "employmentType" "EmploymentType" NOT NULL,
    "workAuthorized" BOOLEAN NOT NULL,
    "employerName" TEXT,
    "jobTitle" TEXT,
    "employmentStartDate" DATE,
    "employmentEndDate" DATE,
    "responsibilities" TEXT,
    "schoolName" TEXT,
    "degree" TEXT,
    "fieldOfStudy" TEXT,
    "resumeFileName" TEXT NOT NULL,
    "resumeStoragePath" TEXT NOT NULL,
    "certificationAccepted" BOOLEAN NOT NULL,
    "firstNameNormalized" TEXT NOT NULL,
    "lastNameNormalized" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Application_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "Application_lastNameNormalized_firstNameNormalized_dateOfBi_idx" ON "Application"("lastNameNormalized", "firstNameNormalized", "dateOfBirth");
