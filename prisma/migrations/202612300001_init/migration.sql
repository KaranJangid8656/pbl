-- CreateSchema
CREATE SCHEMA IF NOT EXISTS "public";

-- CreateTable
CREATE TABLE "District" (
    "id" TEXT NOT NULL,

    CONSTRAINT "District_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Block" (
    "id" TEXT NOT NULL,
    "districtId" TEXT NOT NULL,

    CONSTRAINT "Block_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "School" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "districtId" TEXT NOT NULL,
    "blockId" TEXT NOT NULL,

    CONSTRAINT "School_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "MonthlyResponse" (
    "id" TEXT NOT NULL,
    "schoolId" TEXT NOT NULL,
    "month" TEXT NOT NULL,
    "timestamp" TEXT NOT NULL,
    "conducted" BOOLEAN NOT NULL,
    "evidence" BOOLEAN NOT NULL,
    "classes" TEXT NOT NULL,
    "subject" TEXT NOT NULL,
    "sourceFile" TEXT NOT NULL,
    "sourceRow" INTEGER NOT NULL,
    "importId" TEXT NOT NULL,
    "raw" JSONB NOT NULL,

    CONSTRAINT "MonthlyResponse_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "GradeResponse" (
    "responseId" TEXT NOT NULL,
    "grade" INTEGER NOT NULL,
    "enrollment" INTEGER NOT NULL,
    "science" INTEGER NOT NULL,
    "math" INTEGER NOT NULL,

    CONSTRAINT "GradeResponse_pkey" PRIMARY KEY ("responseId","grade")
);

-- CreateTable
CREATE TABLE "Grant" (
    "id" TEXT NOT NULL,
    "donor" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "periodStart" TEXT NOT NULL,
    "periodEnd" TEXT NOT NULL,

    CONSTRAINT "Grant_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "GrantCoverage" (
    "grantId" TEXT NOT NULL,
    "districtId" TEXT NOT NULL,

    CONSTRAINT "GrantCoverage_pkey" PRIMARY KEY ("grantId","districtId")
);

-- CreateTable
CREATE TABLE "GrantMonth" (
    "id" TEXT NOT NULL,
    "grantId" TEXT NOT NULL,
    "month" TEXT NOT NULL,

    CONSTRAINT "GrantMonth_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "FinanceLine" (
    "grantMonthId" TEXT NOT NULL,
    "line" TEXT NOT NULL,
    "approved" INTEGER NOT NULL,
    "monthly" INTEGER NOT NULL,
    "cumulative" INTEGER NOT NULL,
    "sourceRate" DOUBLE PRECISION NOT NULL,
    "note" TEXT NOT NULL,
    "sourceFile" TEXT NOT NULL,
    "sourceRow" INTEGER NOT NULL,

    CONSTRAINT "FinanceLine_pkey" PRIMARY KEY ("grantMonthId","line")
);

-- CreateTable
CREATE TABLE "GrantPerformance" (
    "grantMonthId" TEXT NOT NULL,
    "data" JSONB NOT NULL,
    "sourceFile" TEXT NOT NULL,
    "sourceRow" INTEGER NOT NULL,

    CONSTRAINT "GrantPerformance_pkey" PRIMARY KEY ("grantMonthId")
);

-- CreateTable
CREATE TABLE "EvidenceAsset" (
    "id" TEXT NOT NULL,
    "grantMonthId" TEXT NOT NULL,
    "data" JSONB NOT NULL,
    "sourceFile" TEXT NOT NULL,
    "sourceRow" INTEGER NOT NULL,

    CONSTRAINT "EvidenceAsset_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ImportBatch" (
    "id" TEXT NOT NULL,
    "source" TEXT NOT NULL,
    "hash" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "summary" JSONB NOT NULL,

    CONSTRAINT "ImportBatch_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "Block_districtId_idx" ON "Block"("districtId");

-- CreateIndex
CREATE INDEX "School_districtId_blockId_idx" ON "School"("districtId", "blockId");

-- CreateIndex
CREATE INDEX "MonthlyResponse_month_idx" ON "MonthlyResponse"("month");

-- CreateIndex
CREATE UNIQUE INDEX "MonthlyResponse_schoolId_month_key" ON "MonthlyResponse"("schoolId", "month");

-- CreateIndex
CREATE INDEX "GrantMonth_month_idx" ON "GrantMonth"("month");

-- CreateIndex
CREATE UNIQUE INDEX "GrantMonth_grantId_month_key" ON "GrantMonth"("grantId", "month");

-- CreateIndex
CREATE INDEX "EvidenceAsset_grantMonthId_idx" ON "EvidenceAsset"("grantMonthId");

-- CreateIndex
CREATE UNIQUE INDEX "ImportBatch_source_hash_key" ON "ImportBatch"("source", "hash");

-- AddForeignKey
ALTER TABLE "Block" ADD CONSTRAINT "Block_districtId_fkey" FOREIGN KEY ("districtId") REFERENCES "District"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "School" ADD CONSTRAINT "School_districtId_fkey" FOREIGN KEY ("districtId") REFERENCES "District"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "School" ADD CONSTRAINT "School_blockId_fkey" FOREIGN KEY ("blockId") REFERENCES "Block"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MonthlyResponse" ADD CONSTRAINT "MonthlyResponse_schoolId_fkey" FOREIGN KEY ("schoolId") REFERENCES "School"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MonthlyResponse" ADD CONSTRAINT "MonthlyResponse_importId_fkey" FOREIGN KEY ("importId") REFERENCES "ImportBatch"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "GradeResponse" ADD CONSTRAINT "GradeResponse_responseId_fkey" FOREIGN KEY ("responseId") REFERENCES "MonthlyResponse"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "GrantCoverage" ADD CONSTRAINT "GrantCoverage_grantId_fkey" FOREIGN KEY ("grantId") REFERENCES "Grant"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "GrantCoverage" ADD CONSTRAINT "GrantCoverage_districtId_fkey" FOREIGN KEY ("districtId") REFERENCES "District"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "GrantMonth" ADD CONSTRAINT "GrantMonth_grantId_fkey" FOREIGN KEY ("grantId") REFERENCES "Grant"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "FinanceLine" ADD CONSTRAINT "FinanceLine_grantMonthId_fkey" FOREIGN KEY ("grantMonthId") REFERENCES "GrantMonth"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "GrantPerformance" ADD CONSTRAINT "GrantPerformance_grantMonthId_fkey" FOREIGN KEY ("grantMonthId") REFERENCES "GrantMonth"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "EvidenceAsset" ADD CONSTRAINT "EvidenceAsset_grantMonthId_fkey" FOREIGN KEY ("grantMonthId") REFERENCES "GrantMonth"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
