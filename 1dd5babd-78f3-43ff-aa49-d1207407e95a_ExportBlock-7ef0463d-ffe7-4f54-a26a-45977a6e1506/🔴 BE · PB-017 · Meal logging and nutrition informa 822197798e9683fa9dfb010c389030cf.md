# 🔴 BE · PB-017 · Meal logging and nutrition information

Status: Backlog
Assignee: islem.benboubaker
Priority: Must
Description: Log meals and review nutrition information.
Acceptance criteria: add, edit and remove dated meals; calculate known nutrition totals from saved entries; identify missing values
Definition of Done: - [ ] OpenAPI documented

- [ ] Zod validation and authorization checks added
- [ ] RLS migration reviewed/applied and denial test added
- [ ] Unit and integration tests pass
- [ ] Error codes documented and privileged actions audited
- [ ] Database types and documentation updated
      Depends on: 🔴 BE · PB-002 · Age-aware onboarding (%F0%9F%94%B4%20BE%20%C2%B7%20PB-002%20%C2%B7%20Age-aware%20onboarding%202ac197798e968398adf5014805c71bcf.md), 🔴 BE · PB-004 · Configurable age-band rules (%F0%9F%94%B4%20BE%20%C2%B7%20PB-004%20%C2%B7%20Configurable%20age-band%20rules%20f13197798e9682c0847d8117f1ba03a7.md)
      ID: PB-017
      Mock used: No
      Module: M6
      Permissions rule: Enforce authentication and resource authorization server-side and with database RLS; scope access by owner, role, active coach relationship and explicit consent. Age/guardian rule: no restrictive calorie targets for minors; age-appropriate healthy-habit guidance.. Deny cross-account reads and writes.
      Side: BE
      Sprint: Sprint 3
      Sprint 1: Untitled (https://app.notion.com/p/7d9197798e96836096d28168b623f03a?pvs=21)
      Test requirement: Unit-test validation and business rules; integration-test API and persistence; verify RLS/cross-account denial, authorization failures, and audit/safety behavior where relevant. Acceptance: add, edit and remove dated meals; calculate known nutrition totals from saved entries; identify missing values
      Title: Meal logging and nutrition information
