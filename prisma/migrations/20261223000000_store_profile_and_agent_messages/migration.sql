-- Personalized Store Profile & Copilot Chat History migration
-- Multi-tenant scoped by ownerId with cascading cleanup on User deletion

-- CreateEnum
CREATE TYPE "AgentMessageRole" AS ENUM ('USER', 'ASSISTANT');

-- CreateTable
CREATE TABLE "StoreProfile" (
    "id" TEXT NOT NULL,
    "ownerId" TEXT NOT NULL,
    "shopName" TEXT NOT NULL DEFAULT 'Ramesh Kirana',
    "ownerName" TEXT NOT NULL DEFAULT 'Ramesh',
    "preferredLanguage" TEXT NOT NULL DEFAULT 'Hinglish',
    "lowStockThresholdDefault" DOUBLE PRECISION NOT NULL DEFAULT 10,
    "tonePreference" TEXT NOT NULL DEFAULT 'concise',
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "StoreProfile_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AgentMessage" (
    "id" TEXT NOT NULL,
    "ownerId" TEXT NOT NULL,
    "role" "AgentMessageRole" NOT NULL,
    "content" TEXT NOT NULL,
    "language" TEXT,
    "detectedIntent" TEXT,
    "proposedActionJson" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "AgentMessage_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "StoreProfile_ownerId_key" ON "StoreProfile"("ownerId");

-- CreateIndex
CREATE INDEX "AgentMessage_ownerId_createdAt_idx" ON "AgentMessage"("ownerId", "createdAt");

-- AddForeignKey
ALTER TABLE "StoreProfile" ADD CONSTRAINT "StoreProfile_ownerId_fkey" FOREIGN KEY ("ownerId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AgentMessage" ADD CONSTRAINT "AgentMessage_ownerId_fkey" FOREIGN KEY ("ownerId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
