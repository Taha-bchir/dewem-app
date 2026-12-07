# 🔴 BE · PB-011 · Guided exercise player

Status: Backlog
Assignee: islem.benboubaker
Priority: Must
Description: Provide a guided player for exercises and set logging.
Acceptance criteria: instructions, sets, reps, rest timer, pause, resume and completion; session state survives navigation
Definition of Done: - [ ] OpenAPI documented

- [ ] Zod validation and authorization checks added
- [ ] RLS migration reviewed/applied and denial test added
- [ ] Unit and integration tests pass
- [ ] Error codes documented and privileged actions audited
- [ ] Database types and documentation updated
      Depends on: 🔴 BE · PB-008 · Safe exercise search and filters (%F0%9F%94%B4%20BE%20%C2%B7%20PB-008%20%C2%B7%20Safe%20exercise%20search%20and%20filters%20125197798e968353a8c781e07cabca9e.md)
      ID: PB-011
      Mock used: No
      Module: M5
      Permissions rule: Enforce authentication and resource authorization server-side and with database RLS; scope access by owner, role, active coach relationship and explicit consent. Age/guardian rule: short sessions and large controls; optional, controllable audio guidance.. Deny cross-account reads and writes.
      Side: BE
      Sprint: Sprint 2
      Sprint 1: Untitled (https://app.notion.com/p/198197798e9683e09b1a81d28465eb86?pvs=21)
      Test requirement: Unit-test validation and business rules; integration-test API and persistence; verify RLS/cross-account denial, authorization failures, and audit/safety behavior where relevant. Acceptance: instructions, sets, reps, rest timer, pause, resume and completion; session state survives navigation
      Title: Guided exercise player
