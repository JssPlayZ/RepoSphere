# RepoSphere: GitHub Service Layer Design

## REST vs GraphQL Responsibilities

| Use Case | API | Rationale |
|----------|-----|-----------|
| Repository metadata | REST | Simple, direct endpoint |
| Contributors list | REST | Direct endpoint |
| Commits, PRs, Issues | REST | Paginated endpoints |
| **Aggregated stats** | GraphQL | Single query, multiple metrics |
| **Discussions** | GraphQL | Only available via GraphQL |
| **Bulk data fetching** | GraphQL | Reduce API call count |

---

## Rate Limit Mitigation

| Strategy | Implementation |
|----------|----------------|
| Header tracking | Parse `x-ratelimit-*` per user |
| Backoff | Exponential with jitter (3 retries max) |
| Low limit | Log warning, proceed cautiously |
| Exhausted | Wait for reset timestamp |

---

## Caching Strategy

| Data Type | TTL | Storage |
|-----------|-----|---------|
| User profile | 1 hour | In-memory |
| Repository metadata | 15 min | In-memory |
| Contributors | 15 min | In-memory |
| Commits/PRs/Issues | 5 min | In-memory |
| Contribution snapshots | Permanent | Database (source of truth) |

**Invalidation:** Key-based on manual sync trigger only.

---

## Service Architecture

```
/lib/github/
├── client.ts           # Base client with retry/cache
├── rest.service.ts     # REST API operations
├── graphql.service.ts  # GraphQL operations
├── cache.ts            # In-memory cache utilities
├── rate-limiter.ts     # Rate limit tracking
└── types.ts            # TypeScript interfaces
```

---

## Error Handling

| Status | Action |
|--------|--------|
| 403 (rate limit) | Exponential backoff |
| 401 | Prompt re-authentication |
| 404 | Return null, log warning |
| 5xx | Retry with backoff |

---

**Status:** ✅ Approved (2026-01-09)  
**Next Phase:** Contribution Analytics Design
