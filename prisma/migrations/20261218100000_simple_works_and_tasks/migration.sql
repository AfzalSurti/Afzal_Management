-- DropForeignKey
ALTER TABLE "RequestLink" DROP CONSTRAINT "RequestLink_departmentId_fkey";

-- DropForeignKey
ALTER TABLE "RequestLink" DROP CONSTRAINT "RequestLink_createdById_fkey";

-- DropForeignKey
ALTER TABLE "WorkRequest" DROP CONSTRAINT "WorkRequest_linkId_fkey";

-- DropForeignKey
ALTER TABLE "WorkRequest" DROP CONSTRAINT "WorkRequest_assignedToId_fkey";

-- DropForeignKey
ALTER TABLE "Attachment" DROP CONSTRAINT "Attachment_requestId_fkey";

-- DropForeignKey
ALTER TABLE "Message" DROP CONSTRAINT "Message_requestId_fkey";

-- DropForeignKey
ALTER TABLE "Message" DROP CONSTRAINT "Message_authorId_fkey";

-- DropForeignKey
ALTER TABLE "Activity" DROP CONSTRAINT "Activity_requestId_fkey";

-- DropForeignKey
ALTER TABLE "Activity" DROP CONSTRAINT "Activity_actorId_fkey";

-- DropForeignKey
ALTER TABLE "DailyLog" DROP CONSTRAINT "DailyLog_userId_fkey";

-- DropForeignKey
ALTER TABLE "DailyLog" DROP CONSTRAINT "DailyLog_requestId_fkey";

-- DropForeignKey
ALTER TABLE "Notification" DROP CONSTRAINT "Notification_userId_fkey";

-- DropForeignKey
ALTER TABLE "Notification" DROP CONSTRAINT "Notification_requestId_fkey";

-- DropTable
DROP TABLE "RequestLink";

-- DropTable
DROP TABLE "WorkRequest";

-- DropTable
DROP TABLE "Attachment";

-- DropTable
DROP TABLE "Message";

-- DropTable
DROP TABLE "Activity";

-- DropTable
DROP TABLE "DailyLog";

-- DropTable
DROP TABLE "Notification";

-- DropEnum
DROP TYPE "RequestStatus";

-- DropEnum
DROP TYPE "Priority";

-- DropEnum
DROP TYPE "WorkType";

-- DropEnum
DROP TYPE "MessageKind";

-- CreateTable
CREATE TABLE "Work" (
    "id" TEXT NOT NULL,
    "personName" TEXT NOT NULL,
    "department" TEXT NOT NULL,
    "mobile" TEXT,
    "title" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "days" INTEGER NOT NULL,
    "dueDate" DATE NOT NULL,
    "progress" INTEGER NOT NULL DEFAULT 0,
    "finishedAt" TIMESTAMP(3),
    "createdById" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Work_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Task" (
    "id" TEXT NOT NULL,
    "workId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "startedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "endedAt" TIMESTAMP(3),
    "minutes" INTEGER,
    "description" TEXT,
    "progress" INTEGER,
    "openFor" TEXT,

    CONSTRAINT "Task_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "Work_createdById_finishedAt_idx" ON "Work"("createdById", "finishedAt");

-- CreateIndex
CREATE UNIQUE INDEX "Task_openFor_key" ON "Task"("openFor");

-- CreateIndex
CREATE INDEX "Task_userId_startedAt_idx" ON "Task"("userId", "startedAt");

-- CreateIndex
CREATE INDEX "Task_workId_idx" ON "Task"("workId");

-- AddForeignKey
ALTER TABLE "Work" ADD CONSTRAINT "Work_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Task" ADD CONSTRAINT "Task_workId_fkey" FOREIGN KEY ("workId") REFERENCES "Work"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Task" ADD CONSTRAINT "Task_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

