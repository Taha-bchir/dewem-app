# 🔴 BE · PB-008 · Safe exercise search and filters

Status: Backlog
Assignee: islem.benboubaker
Priority: Must
Description: Search and filter safe exercises by muscle, equipment and level.
Acceptance criteria: details include instructions, media, equipment, difficulty, impact, target area and contraindication tags; filters return matches
Definition of Done: - [ ] OpenAPI documented

- [ ] Zod validation and authorization checks added
- [ ] RLS migration reviewed/applied and denial test added
- [ ] Unit and integration tests pass
- [ ] Error codes documented and privileged actions audited
- [ ] Database types and documentation updated
      Depends on: 🔴 BE · PB-004 · Configurable age-band rules (%F0%9F%94%B4%20BE%20%C2%B7%20PB-004%20%C2%B7%20Configurable%20age-band%20rules%20f13197798e9682c0847d8117f1ba03a7.md), 🔴 BE · PB-009 · Exercise and programme management (%F0%9F%94%B4%20BE%20%C2%B7%20PB-009%20%C2%B7%20Exercise%20and%20programme%20management%2016e197798e9683738f2b81265e7a1bd2.md)
      ID: PB-008
      Mock used: No
      Module: M3
      Permissions rule: Enforce authentication and resource authorization server-side and with database RLS; scope access by owner, role, active coach relationship and explicit consent. Age/guardian rule: show reviewed, age-suitable exercises; include seated and low-impact options.. Deny cross-account reads and writes.
      Side: BE
      Sprint: Sprint 2
      Sprint 1: Untitled (https://app.notion.com/p/198197798e9683e09b1a81d28465eb86?pvs=21)
      Test requirement: Unit-test validation and business rules; integration-test API and persistence; verify RLS/cross-account denial, authorization failures, and audit/safety behavior where relevant. Acceptance: details include instructions, media, equipment, difficulty, impact, target area and contraindication tags; filters return matches
      Title: Safe exercise search and filters
