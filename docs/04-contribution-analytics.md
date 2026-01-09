# RepoSphere: Contribution Analytics Design

## Aggregation Rules

| Metric | Source |
|--------|--------|
| Commits | Count per contributor from commit history |
| PRs Opened/Merged/Closed | Count by author/status |
| Issues Opened/Closed | Count by author/status |
| Reviews | Count by reviewer |
| Lines Added/Deleted | Sum from commit/PR stats |

---

## Activity Score

Weighted formula for relative activity visibility:

```
Score = Commits×1 + PRsMerged×5 + PRsOpened×2 + 
        IssuesOpened×1 + IssuesClosed×2 + Reviews×3
```

> **Note:** Score indicates activity level, not performance evaluation.

---

## Time-Series Snapshots

| Period | Frequency | Use Case |
|--------|-----------|----------|
| Daily | 24 hours | Detailed trends |
| Weekly | 7 days | Week-over-week |
| Monthly | 30 days | Long-term analytics |

**Source of Truth:** `ContributionSnapshot` table in database.

---

## Service Architecture

```
/lib/analytics/
├── aggregation.service.ts  # Metric aggregation
├── scoring.service.ts      # Score calculation
├── snapshot.service.ts     # Snapshot CRUD
└── types.ts                # Interfaces
```

---

**Status:** ✅ Approved (2026-01-09)  
**Next Phase:** Dashboard Data Contracts
