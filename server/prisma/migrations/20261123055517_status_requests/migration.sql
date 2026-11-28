-- CreateEnum
CREATE TYPE "RequestState" AS ENUM ('PENDING', 'APPROVED', 'REJECTED');

-- CreateTable
CREATE TABLE "StatusRequest" (
    "id" SERIAL NOT NULL,
    "reportId" INTEGER NOT NULL,
    "requesterId" INTEGER NOT NULL,
    "status" "ReportStatus" NOT NULL,
    "message" TEXT NOT NULL,
    "imageUrl" TEXT,
    "state" "RequestState" NOT NULL DEFAULT 'PENDING',
    "reviewerId" INTEGER,
    "reviewedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "StatusRequest_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "StatusRequest_state_createdAt_idx" ON "StatusRequest"("state", "createdAt");

-- CreateIndex
CREATE INDEX "StatusRequest_reportId_idx" ON "StatusRequest"("reportId");

-- AddForeignKey
ALTER TABLE "StatusRequest" ADD CONSTRAINT "StatusRequest_reportId_fkey" FOREIGN KEY ("reportId") REFERENCES "Report"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "StatusRequest" ADD CONSTRAINT "StatusRequest_requesterId_fkey" FOREIGN KEY ("requesterId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "StatusRequest" ADD CONSTRAINT "StatusRequest_reviewerId_fkey" FOREIGN KEY ("reviewerId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
