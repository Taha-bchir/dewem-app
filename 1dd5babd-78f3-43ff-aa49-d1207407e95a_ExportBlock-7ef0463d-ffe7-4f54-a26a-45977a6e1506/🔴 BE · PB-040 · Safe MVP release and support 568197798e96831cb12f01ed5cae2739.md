# 🔴 BE · PB-040 · Safe MVP release and support

Status: Backlog
Assignee: Omar Waness
Priority: Must
Description: Release and support the MVP safely.
Acceptance criteria: document deployment checklist, health checks, incident/rollback runbooks, support process and environment setup; protect production secrets
Definition of Done: - [ ] OpenAPI documented

- [ ] Zod validation and authorization checks added
- [ ] RLS migration reviewed/applied and denial test added
- [ ] Unit and integration tests pass
- [ ] Error codes documented and privileged actions audited
- [ ] Database types and documentation updated
      Depends on: 🔴 BE · PB-007 · Secure application foundation (%F0%9F%94%B4%20BE%20%C2%B7%20PB-007%20%C2%B7%20Secure%20application%20foundation%200c3197798e96828eb3dc0145e39b7eb7.md), 🔴 BE · PB-039 · Release-quality accessibility, privacy, and performance (%F0%9F%94%B4%20BE%20%C2%B7%20PB-039%20%C2%B7%20Release-quality%20accessibility,%20pri%20706197798e9683e3a0d1818d163bd71e.md)
      ID: PB-040
      Mock used: No
      Module: M10
      Permissions rule: Enforce authentication and resource authorization server-side and with database RLS; scope access by owner, role, active coach relationship and explicit consent. Age/guardian rule: complete market-specific privacy, safeguarding and age-rating review before onboarding minors.. Deny cross-account reads and writes.
      Side: BE
      Sprint: Sprint 5
      Sprint 1: Untitled (https://app.notion.com/p/c00197798e968299b97301b250272bd8?pvs=21)
      Test requirement: Unit-test validation and business rules; integration-test API and persistence; verify RLS/cross-account denial, authorization failures, and audit/safety behavior where relevant. Acceptance: document deployment checklist, health checks, incident/rollback runbooks, support process and environment setup; protect production secrets
      Title: Safe MVP release and support
