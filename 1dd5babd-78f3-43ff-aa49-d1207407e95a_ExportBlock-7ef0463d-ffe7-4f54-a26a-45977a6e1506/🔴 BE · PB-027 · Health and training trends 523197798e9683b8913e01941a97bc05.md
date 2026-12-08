# 🔴 BE · PB-027 · Health and training trends

Status: Backlog
Assignee: islem.benboubaker
Priority: Must
Description: Show understandable health and training trends.
Acceptance criteria: day/week/month/90-day views; charts use recorded data and identify its source; provide empty states
Definition of Done: - [ ] OpenAPI documented

- [ ] Zod validation and authorization checks added
- [ ] RLS migration reviewed/applied and denial test added
- [ ] Unit and integration tests pass
- [ ] Error codes documented and privileged actions audited
- [ ] Database types and documentation updated
      Depends on: 🔴 BE · PB-012 · Workout history and logging (%F0%9F%94%B4%20BE%20%C2%B7%20PB-012%20%C2%B7%20Workout%20history%20and%20logging%209a6197798e96823c8830816d4c1528ef.md), 🔴 BE · PB-019 · Private progress tracking (%F0%9F%94%B4%20BE%20%C2%B7%20PB-019%20%C2%B7%20Private%20progress%20tracking%2090d197798e968324b09a8144920dcc57.md), 🔴 BE · PB-026 · Habit tracking (%F0%9F%94%B4%20BE%20%C2%B7%20PB-026%20%C2%B7%20Habit%20tracking%206b9197798e968207ae0c01cb999fc11f.md)
      ID: PB-027
      Mock used: No
      Module: M5
      Permissions rule: Enforce authentication and resource authorization server-side and with database RLS; scope access by owner, role, active coach relationship and explicit consent. Age/guardian rule: simple activity summaries for children; large print and simplified charts available for seniors.. Deny cross-account reads and writes.
      Side: BE
      Sprint: Sprint 4
      Sprint 1: Untitled (https://app.notion.com/p/7d9197798e96836096d28168b623f03a?pvs=21)
      Test requirement: Unit-test validation and business rules; integration-test API and persistence; verify RLS/cross-account denial, authorization failures, and audit/safety behavior where relevant. Acceptance: day/week/month/90-day views; charts use recorded data and identify its source; provide empty states
      Title: Health and training trends
