# 🔴 BE · PB-032 · Plan adaptation from feedback

Status: Backlog
Assignee: Omar Waness
Priority: Should
Description: Adapt plans from feedback and recent performance.
Acceptance criteria: explain proposed changes; require user/guardian approval; allow rejection or undo; safety limits can't be overridden
Definition of Done: - [ ] OpenAPI documented

- [ ] Zod validation and authorization checks added
- [ ] RLS migration reviewed/applied and denial test added
- [ ] Unit and integration tests pass
- [ ] Error codes documented and privileged actions audited
- [ ] Database types and documentation updated
      Depends on: 🔴 BE · PB-010 · Personalized weekly plan (%F0%9F%94%B4%20BE%20%C2%B7%20PB-010%20%C2%B7%20Personalized%20weekly%20plan%20413197798e9683e0bd9c01ecd50e46c5.md), 🔴 BE · PB-012 · Workout history and logging (%F0%9F%94%B4%20BE%20%C2%B7%20PB-012%20%C2%B7%20Workout%20history%20and%20logging%209a6197798e96823c8830816d4c1528ef.md), 🔴 BE · PB-025 · Optional health and safety profile (%F0%9F%94%B4%20BE%20%C2%B7%20PB-025%20%C2%B7%20Optional%20health%20and%20safety%20profile%20860197798e968397861f8127703ebe75.md)
      ID: PB-032
      Mock used: No
      Module: M8
      Permissions rule: Enforce authentication and resource authorization server-side and with database RLS; scope access by owner, role, active coach relationship and explicit consent. Age/guardian rule: smaller changes for children and seniors; soreness or pain triggers conservative guidance.. Deny cross-account reads and writes.
      Side: BE
      Sprint: Sprint 4
      Sprint 1: Untitled (https://app.notion.com/p/ba8197798e9683b389a10102f56c518b?pvs=21)
      Test requirement: Unit-test validation and business rules; integration-test API and persistence; verify RLS/cross-account denial, authorization failures, and audit/safety behavior where relevant. Acceptance: explain proposed changes; require user/guardian approval; allow rejection or undo; safety limits can't be overridden
      Title: Plan adaptation from feedback
