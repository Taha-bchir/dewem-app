# 🔴 BE · PB-022 · Coaching relationship management

Status: Backlog
Assignee: islem.benboubaker
Priority: Must
Description: Request, hire or end a coaching relationship.
Acceptance criteria: explicit statuses, cancellation rules and audit history; prevent duplicate active requests
Definition of Done: - [ ] OpenAPI documented

- [ ] Zod validation and authorization checks added
- [ ] RLS migration reviewed/applied and denial test added
- [ ] Unit and integration tests pass
- [ ] Error codes documented and privileged actions audited
- [ ] Database types and documentation updated
      Depends on: 🔴 BE · PB-003 · Data consent controls (%F0%9F%94%B4%20BE%20%C2%B7%20PB-003%20%C2%B7%20Data%20consent%20controls%206b9197798e9682ceb50b81e3a5fc8fef.md), 🔴 BE · PB-020 · Coach applications and age-group eligibility (%F0%9F%94%B4%20BE%20%C2%B7%20PB-020%20%C2%B7%20Coach%20applications%20and%20age-group%20e%20164197798e9683a2be9281544ecdde81.md), 🔴 BE · PB-021 · Coach discovery (%F0%9F%94%B4%20BE%20%C2%B7%20PB-021%20%C2%B7%20Coach%20discovery%20177197798e96832eaffd012958642243.md)
      ID: PB-022
      Mock used: No
      Module: M7
      Permissions rule: Enforce authentication and resource authorization server-side and with database RLS; scope access by owner, role, active coach relationship and explicit consent. Age/guardian rule: guardian approval for minors; coach access ends with assignment.. Deny cross-account reads and writes.
      Side: BE
      Sprint: Sprint 3
      Sprint 1: Untitled (https://app.notion.com/p/ba8197798e9683b389a10102f56c518b?pvs=21)
      Test requirement: Unit-test validation and business rules; integration-test API and persistence; verify RLS/cross-account denial, authorization failures, and audit/safety behavior where relevant. Acceptance: explicit statuses, cancellation rules and audit history; prevent duplicate active requests
      Title: Coaching relationship management
