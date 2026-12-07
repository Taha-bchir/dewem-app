# 🔴 BE · PB-026 · Habit tracking

Status: Needs decision
Assignee: Omar Waness
Priority: Should
Description: Track habits such as sleep, water, mood and activity.
Acceptance criteria: quick entry, reminders and backfill; dated, editable values; clearly identify unsupported integrations
Definition of Done: - [ ] OpenAPI documented

- [ ] Zod validation and authorization checks added
- [ ] RLS migration reviewed/applied and denial test added
- [ ] Unit and integration tests pass
- [ ] Error codes documented and privileged actions audited
- [ ] Database types and documentation updated
      Depends on: 🔴 BE · PB-025 · Optional health and safety profile (%F0%9F%94%B4%20BE%20%C2%B7%20PB-025%20%C2%B7%20Optional%20health%20and%20safety%20profile%20860197798e968397861f8127703ebe75.md)
      ID: PB-026
      Mock used: No
      Module: M5
      Permissions rule: Enforce authentication and resource authorization server-side and with database RLS; scope access by owner, role, active coach relationship and explicit consent. Age/guardian rule: children focus on sleep and active minutes; avoid body-image metrics for minors.. Deny cross-account reads and writes.
      Side: BE
      Sprint: Sprint 4
      Test requirement: Unit-test validation and business rules; integration-test API and persistence; verify RLS/cross-account denial, authorization failures, and audit/safety behavior where relevant. Acceptance: quick entry, reminders and backfill; dated, editable values; clearly identify unsupported integrations
      Title: Habit tracking
