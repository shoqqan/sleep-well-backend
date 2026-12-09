-- CreateEnum
CREATE TYPE "SleepStage" AS ENUM ('BRIGHT', 'DIM', 'TOO_EARLY');

-- CreateTable
CREATE TABLE "User" (
    "id" UUID NOT NULL,
    "email" TEXT NOT NULL,
    "passwordHash" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "birthYear" INTEGER,
    "sleepGoalMinutes" INTEGER NOT NULL DEFAULT 480,
    "bedtimeMinutes" INTEGER NOT NULL DEFAULT 1380,
    "wakeMinutes" INTEGER NOT NULL DEFAULT 420,
    "timezone" TEXT NOT NULL DEFAULT 'Asia/Almaty',
    "coins" INTEGER NOT NULL DEFAULT 0,
    "currentStreak" INTEGER NOT NULL DEFAULT 0,
    "bestStreak" INTEGER NOT NULL DEFAULT 0,
    "lastStreakNight" DATE,
    "activeSkyItemId" UUID,
    "onboardedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "User_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SleepSession" (
    "id" UUID NOT NULL,
    "userId" UUID NOT NULL,
    "startedAt" TIMESTAMP(3) NOT NULL,
    "endedAt" TIMESTAMP(3),
    "durationMinutes" INTEGER,
    "nightDate" DATE,
    "stage" "SleepStage",
    "coinsEarned" INTEGER NOT NULL DEFAULT 0,
    "skyItemId" UUID,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "SleepSession_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SkyItem" (
    "id" UUID NOT NULL,
    "slug" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "price" INTEGER NOT NULL,
    "imagePath" TEXT NOT NULL,
    "sortOrder" INTEGER NOT NULL,

    CONSTRAINT "SkyItem_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "UserSkyItem" (
    "userId" UUID NOT NULL,
    "skyItemId" UUID NOT NULL,
    "purchasedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "UserSkyItem_pkey" PRIMARY KEY ("userId","skyItemId")
);

-- CreateIndex
CREATE UNIQUE INDEX "User_email_key" ON "User"("email");

-- CreateIndex
CREATE INDEX "SleepSession_userId_startedAt_idx" ON "SleepSession"("userId", "startedAt");

-- CreateIndex
CREATE INDEX "SleepSession_userId_nightDate_idx" ON "SleepSession"("userId", "nightDate");

-- CreateIndex
CREATE UNIQUE INDEX "SkyItem_slug_key" ON "SkyItem"("slug");

-- AddForeignKey
ALTER TABLE "User" ADD CONSTRAINT "User_activeSkyItemId_fkey" FOREIGN KEY ("activeSkyItemId") REFERENCES "SkyItem"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SleepSession" ADD CONSTRAINT "SleepSession_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SleepSession" ADD CONSTRAINT "SleepSession_skyItemId_fkey" FOREIGN KEY ("skyItemId") REFERENCES "SkyItem"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "UserSkyItem" ADD CONSTRAINT "UserSkyItem_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "UserSkyItem" ADD CONSTRAINT "UserSkyItem_skyItemId_fkey" FOREIGN KEY ("skyItemId") REFERENCES "SkyItem"("id") ON DELETE CASCADE ON UPDATE CASCADE;
