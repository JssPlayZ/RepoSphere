# RepoSphere: Dashboard Data Contracts

## API Endpoints

| Endpoint | Method | Description |
|----------|--------|-------------|
| `/api/dashboard` | GET | User dashboard summary |
| `/api/repos` | GET | List connected repositories |
| `/api/repos/[repoId]` | GET | Repository overview |
| `/api/repos/[repoId]/contributors` | GET | Contributor activity |
| `/api/repos/[repoId]/activity` | GET | Activity timeline |
| `/api/repos/[repoId]/health` | GET | Health indicators |

---

## Response Shapes

All responses use TypeScript interfaces defined in `/lib/types/api.ts`.

Key contracts:
- `DashboardResponse` — user stats + recent activity
- `RepositoryListResponse` — paginated repo list
- `RepositoryOverviewResponse` — repo details + stats
- `ContributorListResponse` — contributor metrics
- `ActivityTimelineResponse` — time-series data points
- `ProjectHealthResponse` — health indicators (raw metrics, UI interprets)

---

## Health Indicators (Heuristics)

| Indicator | Metric |
|-----------|--------|
| PR Merge Rate | Merged / Opened |
| Issue Close Rate | Closed / Opened |
| Review Coverage | PRs with reviews / Total |
| Activity Recency | Days since last commit |

> **Note:** Return raw metrics. UI interprets thresholds.

---

## Error Format

```typescript
interface ErrorResponse {
  error: { code: string; message: string }
}
```

---

**Status:** ✅ Approved (2026-01-09)  
**Next:** Implementation begins
