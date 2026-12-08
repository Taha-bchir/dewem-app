# 🔴 BE · PB-013 · Age- and goal-fit programmes

Status: Backlog
Assignee: Omar Waness
Priority: Should
Description: Offer ready-made programmes that fit a member's age and goal.
Acceptance criteria: catalog filters by age band, goal, level and duration; each published programme has a reviewed schedule and exercise list
Definition of Done: - [ ] OpenAPI documented

- [ ] Zod validation and authorization checks added
- [ ] RLS migration reviewed/applied and denial test added
- [ ] Unit and integration tests pass
- [ ] Error codes documented and privileged actions audited
- [ ] Database types and documentation updated
      Depends on: 🔴 BE · PB-009 · Exercise and programme management (%F0%9F%94%B4%20BE%20%C2%B7%20PB-009%20%C2%B7%20Exercise%20and%20programme%20management%2016e197798e9683738f2b81265e7a1bd2.md)
      ID: PB-013
      Mock used: No
      Module: M3
      Permissions rule: Enforce authentication and resource authorization server-side and with database RLS; scope access by owner, role, active coach relationship and explicit consent. Age/guardian rule: at least 3 reviewed starter programmes per age band before public launch.. Deny cross-account reads and writes.
      Side: BE
      Sprint: Sprint 2
      Sprint 1: Untitled (https://app.notion.com/p/198197798e9683e09b1a81d28465eb86?pvs=21)
      Test requirement: Unit-test validation and business rules; integration-test API and persistence; verify RLS/cross-account denial, authorization failures, and audit/safety behavior where relevant. Acceptance: catalog filters by age band, goal, level and duration; each published programme has a reviewed schedule and exercise list
      Title: Age- and goal-fit programmes
