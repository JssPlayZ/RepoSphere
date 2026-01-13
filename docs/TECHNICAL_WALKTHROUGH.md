# RepoSphere Technical Walkthrough

A GitHub-integrated project management and contribution analytics platform built with Next.js 16, TypeScript, and PostgreSQL.

---

## High-Level Architecture

```mermaid
graph TB
    subgraph Client
        UI[Next.js UI]
    end
    
    subgraph API["Next.js API Routes"]
        Auth["/api/auth/*"]
        Repos["/api/repos/*"]
        Dashboard["/api/dashboard"]
    end
    
    subgraph Services
        AuthLib["Auth Service"]
        GitHub["GitHub Service"]
        Analytics["Analytics Service"]
    end
    
    subgraph External
        GitHubAPI["GitHub API"]
        DB[(PostgreSQL)]
    end
    
    UI --> API
    Auth --> AuthLib
    Repos --> GitHub
    Repos --> Analytics
    Dashboard --> Analytics
    AuthLib --> GitHubAPI
    GitHub --> GitHubAPI
    Analytics --> DB
    GitHub --> DB
```

### Tech Stack

| Layer | Technology |
|-------|------------|
| Frontend | Next.js 16 (App Router), React 19, Tailwind CSS |
| Backend | Next.js API Routes, TypeScript |
| Database | PostgreSQL + Prisma 7 ORM |
| Charts | Recharts |
| Auth | GitHub OAuth + JWT (jose) |

### Directory Structure

```
src/
├── app/                    # Next.js App Router
│   ├── api/               # API routes
│   │   ├── auth/          # OAuth endpoints
│   │   ├── repos/         # Repository CRUD + sync
│   │   └── dashboard/     # Dashboard data
│   ├── dashboard/         # Dashboard page
│   └── repos/             # Repository pages
├── components/
│   ├── ui/                # Reusable primitives
│   ├── layout/            # Sidebar, navigation
│   ├── dashboard/         # Dashboard-specific
│   └── repo/              # Repository-specific
└── lib/
    ├── auth/              # OAuth + sessions
    ├── github/            # GitHub API client
    ├── analytics/         # Scoring + snapshots
    ├── prisma.ts          # DB client
    └── types/             # TypeScript definitions
```

---

## Authentication Flow

### GitHub OAuth Web Flow

```mermaid
sequenceDiagram
    participant User
    participant App
    participant GitHub
    
    User->>App: GET /api/auth/login
    App->>App: Generate CSRF state token
    App->>User: Redirect to GitHub OAuth
    User->>GitHub: Authorize
    GitHub->>App: GET /api/auth/callback?code=...
    App->>GitHub: Exchange code for access token
    GitHub->>App: Access token
    App->>App: Upsert user in DB
    App->>App: Create JWT session cookie
    App->>User: Redirect to /dashboard
```

### Key Files

| File | Purpose |
|------|---------|
| `src/lib/auth/github.ts` | OAuth URL builder, token exchange |
| `src/lib/auth/session.ts` | JWT creation, cookie management |
| `src/app/api/auth/login/route.ts` | Initiates OAuth flow |
| `src/app/api/auth/callback/route.ts` | Handles OAuth callback |

### Session Management

- **JWT in HTTP-only cookie** (`reposphere_session`)
- **CSRF state token** stored in separate cookie during OAuth
- **7-day expiration** with automatic refresh on request

---

## Repository Sync Pipeline

### Sync Flow

```mermaid
flowchart LR
    A[Connect Repo] --> B[Status: pending]
    B --> C[User clicks Sync]
    C --> D[Status: syncing]
    D --> E[Fetch GitHub Data]
    E --> F[Store Contributors]
    F --> G[Create Snapshot]
    G --> H[Status: synced]
    H --> I[Log Activity]
```

### Data Fetched from GitHub

| Data Type | API | Used For |
|-----------|-----|----------|
| Repository metadata | REST | Stars, forks, language |
| Contributors | REST | Contributor list + commit counts |
| Pull Requests | REST | PR metrics per contributor |
| Issues | REST | Issue metrics per contributor |
| Contribution stats | GraphQL | Aggregated totals |

### Key Files

| File | Purpose |
|------|---------|
| `src/app/api/repos/[repoId]/sync/route.ts` | Sync API endpoint |
| `src/lib/github/rest.service.ts` | REST API methods |
| `src/lib/github/graphql.service.ts` | GraphQL queries |
| `src/lib/github/rate-limiter.ts` | Rate limit tracking |

### Rate Limiting Strategy

1. Track `X-RateLimit-Remaining` from responses
2. Exponential backoff on 403/429 errors
3. Per-user rate limit tracking
4. Automatic retry with jitter

---

## Analytics & Scoring Model

### Activity Score Formula

```typescript
score = commits × 3 +
        prsMerged × 5 +
        prsOpened × 2 +
        issuesOpened × 1 +
        issuesClosed × 1 +
        reviewsSubmitted × 2
```

> **Note**: Score indicates activity level, not performance evaluation.

### Contribution Snapshots

| Period | Purpose |
|--------|---------|
| Daily | Fine-grained activity tracking |
| Weekly | Week-over-week trends |
| Monthly | Long-term patterns |

### Key Files

| File | Purpose |
|------|---------|
| `src/lib/analytics/scoring.service.ts` | Score calculation |
| `src/lib/analytics/snapshot.service.ts` | Time-series CRUD |
| `src/lib/analytics/aggregation.service.ts` | Data aggregation |

---

## Database Schema

### Entity Relationship

```mermaid
erDiagram
    User ||--o{ ConnectedRepository : owns
    User ||--o{ ActivityLog : triggers
    ConnectedRepository ||--o{ Contributor : has
    ConnectedRepository ||--o{ ContributionSnapshot : tracks
    Contributor ||--o{ ContributionSnapshot : has
    Contributor }o--|| User : "linked (optional)"
```

### Core Models

| Model | Purpose |
|-------|---------|
| `User` | Authenticated GitHub users |
| `ConnectedRepository` | Tracked repositories |
| `Contributor` | GitHub users who contributed |
| `ActivityLog` | Internal event log |
| `ContributionSnapshot` | Time-series metrics |

---

## UI Pages

### Dashboard (`/dashboard`)

- **Stats cards**: Repos, contributors, commits, PRs
- **Repository list**: Quick access to connected repos
- **Activity feed**: Recent sync and contribution events

### Repositories (`/repos`)

- **Connect form**: Add new repos by `owner/repo`
- **Repository cards**: Status, stats, sync button

### Repository Detail (`/repos/[repoId]`)

- **Header**: Repo info, sync status, action button
- **Stats grid**: Contributors, commits, PRs, issues
- **Activity chart**: Line chart of daily activity (Recharts)
- **Contributors chart**: Bar chart comparing top 8
- **Leaderboard**: Ranked list with medals 🥇🥈🥉

---

## API Endpoints

| Endpoint | Method | Purpose |
|----------|--------|---------|
| `/api/auth/login` | GET | Initiate OAuth |
| `/api/auth/callback` | GET | OAuth callback |
| `/api/auth/logout` | GET/POST | Clear session |
| `/api/auth/session` | GET | Current user info |
| `/api/dashboard` | GET | Dashboard summary |
| `/api/repos` | GET | List connected repos |
| `/api/repos` | POST | Connect a repo |
| `/api/repos/[id]` | GET | Repo overview |
| `/api/repos/[id]/sync` | POST | Trigger sync |
| `/api/repos/[id]/contributors` | GET | Contributor list |
| `/api/repos/[id]/activity` | GET | Activity timeline |

---

## Environment Variables

```env
# Database
DATABASE_URL="postgresql://user:pass@localhost:5432/reposphere"

# GitHub OAuth
GITHUB_CLIENT_ID="..."
GITHUB_CLIENT_SECRET="..."
GITHUB_REDIRECT_URI="http://localhost:3000/api/auth/callback"

# Auth
NEXTAUTH_SECRET="..."  # Generate: openssl rand -base64 32
NEXTAUTH_URL="http://localhost:3000"
```

---

## Running Locally

```bash
# Install dependencies
npm install

# Generate Prisma client
npx prisma generate

# Run migrations
npx prisma migrate dev

# Start development server
npm run dev
```

---

## Future Considerations

- [ ] Background sync queue (vs synchronous)
- [ ] GitHub webhook integration
- [ ] Discussion threads via GraphQL
- [ ] Team/organization analytics
- [ ] Export reports (CSV/PDF)
