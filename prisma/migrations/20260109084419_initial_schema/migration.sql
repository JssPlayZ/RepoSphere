-- CreateEnum
CREATE TYPE "SyncStatus" AS ENUM ('pending', 'syncing', 'synced', 'error');

-- CreateEnum
CREATE TYPE "ContributorRole" AS ENUM ('owner', 'admin', 'maintainer', 'contributor');

-- CreateEnum
CREATE TYPE "EventType" AS ENUM ('commit_pushed', 'pr_opened', 'pr_merged', 'pr_closed', 'issue_opened', 'issue_closed', 'review_submitted', 'repo_connected', 'repo_synced', 'user_joined', 'collaborator_invited', 'collaborator_joined');

-- CreateEnum
CREATE TYPE "EventSource" AS ENUM ('github', 'internal');

-- CreateEnum
CREATE TYPE "PeriodType" AS ENUM ('daily', 'weekly', 'monthly');

-- CreateTable
CREATE TABLE "users" (
    "id" TEXT NOT NULL,
    "githubId" TEXT NOT NULL,
    "username" TEXT NOT NULL,
    "email" TEXT,
    "avatarUrl" TEXT,
    "accessToken" TEXT NOT NULL,
    "tokenScope" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "users_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "connected_repositories" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "githubRepoId" TEXT NOT NULL,
    "fullName" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "isPrivate" BOOLEAN NOT NULL DEFAULT false,
    "defaultBranch" TEXT NOT NULL DEFAULT 'main',
    "language" TEXT,
    "starCount" INTEGER NOT NULL DEFAULT 0,
    "forkCount" INTEGER NOT NULL DEFAULT 0,
    "connectedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "lastSyncedAt" TIMESTAMP(3),
    "syncStatus" "SyncStatus" NOT NULL DEFAULT 'pending',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "connected_repositories_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "contributors" (
    "id" TEXT NOT NULL,
    "repositoryId" TEXT NOT NULL,
    "githubUserId" TEXT NOT NULL,
    "username" TEXT NOT NULL,
    "avatarUrl" TEXT,
    "linkedUserId" TEXT,
    "role" "ContributorRole" NOT NULL DEFAULT 'contributor',
    "totalCommits" INTEGER NOT NULL DEFAULT 0,
    "totalPRs" INTEGER NOT NULL DEFAULT 0,
    "totalIssues" INTEGER NOT NULL DEFAULT 0,
    "totalReviews" INTEGER NOT NULL DEFAULT 0,
    "linesAdded" INTEGER NOT NULL DEFAULT 0,
    "linesDeleted" INTEGER NOT NULL DEFAULT 0,
    "firstContributionAt" TIMESTAMP(3),
    "lastContributionAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "contributors_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "activity_logs" (
    "id" TEXT NOT NULL,
    "repositoryId" TEXT,
    "userId" TEXT,
    "contributorId" TEXT,
    "eventType" "EventType" NOT NULL,
    "eventSource" "EventSource" NOT NULL,
    "payload" JSONB,
    "githubEventId" TEXT,
    "occurredAt" TIMESTAMP(3) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "activity_logs_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "contribution_snapshots" (
    "id" TEXT NOT NULL,
    "repositoryId" TEXT NOT NULL,
    "contributorId" TEXT,
    "snapshotDate" DATE NOT NULL,
    "periodType" "PeriodType" NOT NULL,
    "commits" INTEGER NOT NULL DEFAULT 0,
    "prsOpened" INTEGER NOT NULL DEFAULT 0,
    "prsMerged" INTEGER NOT NULL DEFAULT 0,
    "prsClosed" INTEGER NOT NULL DEFAULT 0,
    "issuesOpened" INTEGER NOT NULL DEFAULT 0,
    "issuesClosed" INTEGER NOT NULL DEFAULT 0,
    "reviewsSubmitted" INTEGER NOT NULL DEFAULT 0,
    "linesAdded" INTEGER NOT NULL DEFAULT 0,
    "linesDeleted" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "contribution_snapshots_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "users_githubId_key" ON "users"("githubId");

-- CreateIndex
CREATE UNIQUE INDEX "users_username_key" ON "users"("username");

-- CreateIndex
CREATE INDEX "connected_repositories_userId_idx" ON "connected_repositories"("userId");

-- CreateIndex
CREATE INDEX "connected_repositories_lastSyncedAt_idx" ON "connected_repositories"("lastSyncedAt");

-- CreateIndex
CREATE UNIQUE INDEX "connected_repositories_userId_githubRepoId_key" ON "connected_repositories"("userId", "githubRepoId");

-- CreateIndex
CREATE INDEX "contributors_repositoryId_idx" ON "contributors"("repositoryId");

-- CreateIndex
CREATE INDEX "contributors_linkedUserId_idx" ON "contributors"("linkedUserId");

-- CreateIndex
CREATE INDEX "contributors_lastContributionAt_idx" ON "contributors"("lastContributionAt" DESC);

-- CreateIndex
CREATE UNIQUE INDEX "contributors_repositoryId_githubUserId_key" ON "contributors"("repositoryId", "githubUserId");

-- CreateIndex
CREATE UNIQUE INDEX "activity_logs_githubEventId_key" ON "activity_logs"("githubEventId");

-- CreateIndex
CREATE INDEX "activity_logs_repositoryId_occurredAt_idx" ON "activity_logs"("repositoryId", "occurredAt" DESC);

-- CreateIndex
CREATE INDEX "activity_logs_userId_occurredAt_idx" ON "activity_logs"("userId", "occurredAt" DESC);

-- CreateIndex
CREATE INDEX "activity_logs_eventType_occurredAt_idx" ON "activity_logs"("eventType", "occurredAt" DESC);

-- CreateIndex
CREATE INDEX "contribution_snapshots_repositoryId_snapshotDate_idx" ON "contribution_snapshots"("repositoryId", "snapshotDate" DESC);

-- CreateIndex
CREATE INDEX "contribution_snapshots_contributorId_snapshotDate_idx" ON "contribution_snapshots"("contributorId", "snapshotDate" DESC);

-- CreateIndex
CREATE UNIQUE INDEX "contribution_snapshots_repositoryId_contributorId_snapshotD_key" ON "contribution_snapshots"("repositoryId", "contributorId", "snapshotDate", "periodType");

-- AddForeignKey
ALTER TABLE "connected_repositories" ADD CONSTRAINT "connected_repositories_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "contributors" ADD CONSTRAINT "contributors_repositoryId_fkey" FOREIGN KEY ("repositoryId") REFERENCES "connected_repositories"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "contributors" ADD CONSTRAINT "contributors_linkedUserId_fkey" FOREIGN KEY ("linkedUserId") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "activity_logs" ADD CONSTRAINT "activity_logs_repositoryId_fkey" FOREIGN KEY ("repositoryId") REFERENCES "connected_repositories"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "activity_logs" ADD CONSTRAINT "activity_logs_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "activity_logs" ADD CONSTRAINT "activity_logs_contributorId_fkey" FOREIGN KEY ("contributorId") REFERENCES "contributors"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "contribution_snapshots" ADD CONSTRAINT "contribution_snapshots_repositoryId_fkey" FOREIGN KEY ("repositoryId") REFERENCES "connected_repositories"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "contribution_snapshots" ADD CONSTRAINT "contribution_snapshots_contributorId_fkey" FOREIGN KEY ("contributorId") REFERENCES "contributors"("id") ON DELETE CASCADE ON UPDATE CASCADE;
