# RepoSphere: GitHub OAuth Design

## Overview

GitHub OAuth authentication using the standard Web Application Flow with state-based CSRF protection.

---

## OAuth Flow

```mermaid
sequenceDiagram
    participant U as User
    participant R as RepoSphere
    participant G as GitHub

    U->>R: Click "Login with GitHub"
    R->>G: Redirect to /login/oauth/authorize
    Note right of G: client_id, redirect_uri, scope, state
    G->>U: Show authorization page
    U->>G: Approve access
    G->>R: Redirect to callback with code + state
    R->>R: Verify state token
    R->>G: POST /login/oauth/access_token
    G->>R: Return access_token
    R->>G: GET /user (with token)
    G->>R: Return user profile
    R->>R: Create/update User record
    R->>U: Set session cookie, redirect to dashboard
```

---

## OAuth Scopes

| Scope | Purpose |
|-------|---------|
| `repo` | Access private repos, commits, PRs, issues |
| `read:user` | Read user profile data |
| `read:org` | List orgs user belongs to |

---

## Environment Variables

```env
GITHUB_CLIENT_ID=your_client_id
GITHUB_CLIENT_SECRET=your_client_secret
GITHUB_REDIRECT_URI=http://localhost:3000/api/auth/callback
NEXTAUTH_SECRET=random-secret-key
NEXTAUTH_URL=http://localhost:3000
```

---

## Token Storage

| Aspect | Design |
|--------|--------|
| Storage | PostgreSQL via Prisma |
| Encryption | Database-level encryption at rest |
| Exposure | Never sent to frontend |
| Retrieval | Server-side only for GitHub API calls |

---

## Session Management

| Aspect | Design |
|--------|--------|
| Type | HTTP-only cookie with JWT |
| Expiry | 7 days |
| Refresh | Sliding expiration |
| Flags | `httpOnly`, `secure`, `sameSite=lax` |

---

## Security

| Risk | Mitigation |
|------|------------|
| CSRF | Secure random state token |
| Token exposure | Never sent to frontend |
| Cookie theft | `httpOnly`, `secure`, `sameSite=lax` |
| Stale tokens | Handle 401, prompt re-auth |

---

## API Routes

```
/api/auth/
├── login       # Initiates OAuth flow
├── callback    # Handles GitHub callback
├── logout      # Clears session
└── session     # Returns current session
```

---

**Status:** ✅ Approved (2026-01-09)  
**Next Phase:** GitHub Service Layer Design
