# 🔴 BE · PB-012 · Workout history and logging

Status: Backlog
Assignee: islem.benboubaker
Priority: Must
Description: Record workouts and review history.
Acceptance criteria: save date, exercises, sets, reps, optional load and effort; allow viewing and correcting past logs
Definition of Done: - [ ] OpenAPI documented

- [ ] Zod validation and authorization checks added
- [ ] RLS migration reviewed/applied and denial test added
- [ ] Unit and integration tests pass
- [ ] Error codes documented and privileged actions audited
- [ ] Database types and documentation updated
      Depends on: 🔴 BE · PB-011 · Guided exercise player (%F0%9F%94%B4%20BE%20%C2%B7%20PB-011%20%C2%B7%20Guided%20exercise%20player%2072d197798e9683e3aa81815c461a9f74.md)
      ID: PB-012
      Mock used: No
      Module: M5
      Permissions rule: Enforce authentication and resource authorization server-side and with database RLS; scope access by owner, role, active coach relationship and explicit consent. Age/guardian rule: children log time or effort, not body-weight prompts; keep logging simple for all ages.. Deny cross-account reads and writes.
      Side: BE
      Sprint: Sprint 2
      Sprint 1: Untitled (https://app.notion.com/p/198197798e9683e09b1a81d28465eb86?pvs=21)
      Test requirement: Unit-test validation and business rules; integration-test API and persistence; verify RLS/cross-account denial, authorization failures, and audit/safety behavior where relevant. Acceptance: save date, exercises, sets, reps, optional load and effort; allow viewing and correcting past logs
      Title: Workout history and logging
