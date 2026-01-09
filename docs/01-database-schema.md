# RepoSphere: Database Schema Design

## Overview

This document defines the database schema for RepoSphere, a GitHub-integrated project management and contribution analytics platform. The schema is designed for **PostgreSQL with Prisma ORM**.

---

## Schema Decision: PostgreSQL over MongoDB

**Rationale:**
- Strong relational integrity for user-repository-contributor relationships
- Better aggregation performance for analytics queries
- Native timestamp indexing for time-series activity logs
- Prisma has mature PostgreSQL support

---

## Entity Relationship Diagram

```mermaid
erDiagram
    User ||--o{ ConnectedRepository : owns
    User ||--o{ ActivityLog : generates
    User ||--o{ ContributionSnapshot : has
    ConnectedRepository ||--o{ Contributor : contains
    ConnectedRepository ||--o{ ActivityLog : tracks
    ConnectedRepository ||--o{ ContributionSnapshot : stores
    Contributor }o--|| User : "may link to"
```

---

## Tables

### 1. `User`

**Purpose:** Stores authenticated users who connect via GitHub OAuth.

| Column | Type | Constraints | Description |
|--------|------|-------------|-------------|
| `id` | UUID | PK, auto | Internal user ID |
| `githubId` | String | Unique, Not Null | GitHub user ID |
| `username` | String | Unique, Not Null | GitHub username |
| `email` | String | Nullable | GitHub email (if public) |
| `avatarUrl` | String | Nullable | Profile picture URL |
| `accessToken` | String | Encrypted, Not Null | GitHub OAuth access token |
| `tokenScope` | String | Not Null | Granted OAuth scopes |
| `createdAt` | DateTime | Default now | Account creation |
| `updatedAt` | DateTime | Auto-update | Last modification |

**Indexes:** Primary: `id` | Unique: `githubId`, `username`

---

### 2. `ConnectedRepository`

**Purpose:** Repositories a user has "connected" for tracking within RepoSphere.

| Column | Type | Constraints | Description |
|--------|------|-------------|-------------|
| `id` | UUID | PK, auto | Internal repo ID |
| `userId` | UUID | FK → User.id | Owner in RepoSphere |
| `githubRepoId` | String | Not Null | GitHub repository ID |
| `fullName` | String | Not Null | `owner/repo` format |
| `name` | String | Not Null | Repository name |
| `description` | String | Nullable | Repo description |
| `isPrivate` | Boolean | Default false | Private repo flag |
| `defaultBranch` | String | Default "main" | Default branch |
| `language` | String | Nullable | Primary language |
| `starCount` | Int | Default 0 | Star count |
| `forkCount` | Int | Default 0 | Fork count |
| `connectedAt` | DateTime | Default now | When connected |
| `lastSyncedAt` | DateTime | Nullable | Last data sync |
| `syncStatus` | Enum | Default "pending" | `pending`, `syncing`, `synced`, `error` |

**Indexes:** Unique: `(userId, githubRepoId)` | Index: `userId`, `lastSyncedAt`

---

### 3. `Contributor`

**Purpose:** GitHub users who have contributed to connected repositories.

| Column | Type | Constraints | Description |
|--------|------|-------------|-------------|
| `id` | UUID | PK, auto | Internal contributor ID |
| `repositoryId` | UUID | FK → ConnectedRepository.id | Parent repository |
| `githubUserId` | String | Not Null | GitHub user ID |
| `username` | String | Not Null | GitHub username |
| `avatarUrl` | String | Nullable | Profile picture |
| `linkedUserId` | UUID | FK → User.id, Nullable | If contributor is a RepoSphere user |
| `role` | Enum | Default "contributor" | `owner`, `admin`, `maintainer`, `contributor` |
| `totalCommits` | Int | Default 0 | Aggregated commit count |
| `totalPRs` | Int | Default 0 | PRs opened |
| `totalIssues` | Int | Default 0 | Issues opened |
| `totalReviews` | Int | Default 0 | Reviews submitted |
| `linesAdded` | Int | Default 0 | Total lines added |
| `linesDeleted` | Int | Default 0 | Total lines deleted |
| `firstContributionAt` | DateTime | Nullable | First activity |
| `lastContributionAt` | DateTime | Nullable | Most recent activity |

**Indexes:** Unique: `(repositoryId, githubUserId)` | Index: `repositoryId`, `linkedUserId`, `lastContributionAt DESC`

---

### 4. `ActivityLog`

**Purpose:** Time-stamped internal event log for all trackable actions.

| Column | Type | Constraints | Description |
|--------|------|-------------|-------------|
| `id` | UUID | PK, auto | Event ID |
| `repositoryId` | UUID | FK, Nullable | Related repo |
| `userId` | UUID | FK, Nullable | Related RepoSphere user |
| `contributorId` | UUID | FK, Nullable | Related contributor |
| `eventType` | Enum | Not Null | See below |
| `eventSource` | Enum | Not Null | `github`, `internal` |
| `payload` | JSON | Nullable | Event-specific data |
| `githubEventId` | String | Nullable | GitHub event ID (dedup) |
| `occurredAt` | DateTime | Not Null | When event happened |

**Event Types:** `commit_pushed`, `pr_opened`, `pr_merged`, `pr_closed`, `issue_opened`, `issue_closed`, `review_submitted`, `repo_connected`, `repo_synced`, `user_joined`, `collaborator_invited`, `collaborator_joined`

**Indexes:** Index: `(repositoryId, occurredAt DESC)`, `(userId, occurredAt DESC)` | Unique: `githubEventId`

---

### 5. `ContributionSnapshot`

**Purpose:** Periodic snapshots of contribution metrics for time-series analytics.

| Column | Type | Constraints | Description |
|--------|------|-------------|-------------|
| `id` | UUID | PK, auto | Snapshot ID |
| `repositoryId` | UUID | FK → ConnectedRepository.id | Parent repo |
| `contributorId` | UUID | FK, Nullable | Specific contributor |
| `snapshotDate` | Date | Not Null | Date of snapshot |
| `periodType` | Enum | Not Null | `daily`, `weekly`, `monthly` |
| `commits` | Int | Default 0 | Commits in period |
| `prsOpened` | Int | Default 0 | PRs opened |
| `prsMerged` | Int | Default 0 | PRs merged |
| `issuesOpened` | Int | Default 0 | Issues opened |
| `issuesClosed` | Int | Default 0 | Issues closed |
| `reviewsSubmitted` | Int | Default 0 | Reviews submitted |
| `linesAdded` | Int | Default 0 | Lines added |
| `linesDeleted` | Int | Default 0 | Lines deleted |

**Indexes:** Unique: `(repositoryId, contributorId, snapshotDate, periodType)` | Index: `(repositoryId, snapshotDate DESC)`

---

## Relationships Summary

| Relationship | Type | Description |
|--------------|------|-------------|
| User → ConnectedRepository | 1:N | User connects multiple repos |
| User → ActivityLog | 1:N | User generates events |
| ConnectedRepository → Contributor | 1:N | Repo has multiple contributors |
| ConnectedRepository → ActivityLog | 1:N | Repo tracks events |
| ConnectedRepository → ContributionSnapshot | 1:N | Repo stores periodic snapshots |
| Contributor → User | N:1 (optional) | Contributor may be a RepoSphere user |

---

**Status:** ✅ Approved (2026-01-09)  
**Next Phase:** GitHub OAuth Design
