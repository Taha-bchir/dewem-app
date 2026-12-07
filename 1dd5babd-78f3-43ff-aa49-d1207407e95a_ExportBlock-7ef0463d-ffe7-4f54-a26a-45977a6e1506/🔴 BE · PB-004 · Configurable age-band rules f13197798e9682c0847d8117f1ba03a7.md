# 🔴 BE · PB-004 · Configurable age-band rules

Status: Backlog
Assignee: Omar Waness
Priority: Must
Description: Configure age-band rules for features, content and AI.
Acceptance criteria: cover Kids (6–12), Teens (13–17), Adults (18–59) and Seniors (60+); audit changes; test every band
Definition of Done: - [ ] OpenAPI documented

- [ ] Zod validation and authorization checks added
- [ ] RLS migration reviewed/applied and denial test added
- [ ] Unit and integration tests pass
- [ ] Error codes documented and privileged actions audited
- [ ] Database types and documentation updated
      ID: PB-004
      Mock used: No
      Module: M1
      Permissions rule: Enforce authentication and resource authorization server-side and with database RLS; scope access by owner, role, active coach relationship and explicit consent. Age/guardian rule: review for each launch market; don't rely on client-supplied age alone.. Deny cross-account reads and writes.
      Side: BE
      Sprint: Sprint 1
      Sprint 1: Untitled (https://app.notion.com/p/0c7197798e96831ba4d181f048fe8f06?pvs=21)
      Test requirement: Unit-test validation and business rules; integration-test API and persistence; verify RLS/cross-account denial, authorization failures, and audit/safety behavior where relevant. Acceptance: cover Kids (6–12), Teens (13–17), Adults (18–59) and Seniors (60+); audit changes; test every band
      Title: Configurable age-band rules
