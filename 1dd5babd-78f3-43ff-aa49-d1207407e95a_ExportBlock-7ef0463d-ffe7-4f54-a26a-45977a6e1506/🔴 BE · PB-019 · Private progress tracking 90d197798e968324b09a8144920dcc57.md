# 🔴 BE · PB-019 · Private progress tracking

Status: Backlog
Assignee: islem.benboubaker
Priority: Must
Description: Privately track measurements, weight and progress photos.
Acceptance criteria: dated, editable, owner-restricted entries; private photo storage, file limits and explicit delete controls; charts show recorded data only
Definition of Done: - [ ] OpenAPI documented

- [ ] Zod validation and authorization checks added
- [ ] RLS migration reviewed/applied and denial test added
- [ ] Unit and integration tests pass
- [ ] Error codes documented and privileged actions audited
- [ ] Database types and documentation updated
      Depends on: 🔴 BE · PB-003 · Data consent controls (%F0%9F%94%B4%20BE%20%C2%B7%20PB-003%20%C2%B7%20Data%20consent%20controls%206b9197798e9682ceb50b81e3a5fc8fef.md), 🔴 BE · PB-007 · Secure application foundation (%F0%9F%94%B4%20BE%20%C2%B7%20PB-007%20%C2%B7%20Secure%20application%20foundation%200c3197798e96828eb3dc0145e39b7eb7.md)
      ID: PB-019
      Mock used: No
      Module: M5
      Permissions rule: Enforce authentication and resource authorization server-side and with database RLS; scope access by owner, role, active coach relationship and explicit consent. Age/guardian rule: body metrics optional and off by default for minors; no public photo sharing.. Deny cross-account reads and writes.
      Side: BE
      Sprint: Sprint 3
      Sprint 1: Untitled (https://app.notion.com/p/7d9197798e96836096d28168b623f03a?pvs=21)
      Test requirement: Unit-test validation and business rules; integration-test API and persistence; verify RLS/cross-account denial, authorization failures, and audit/safety behavior where relevant. Acceptance: dated, editable, owner-restricted entries; private photo storage, file limits and explicit delete controls; charts show recorded data only
      Title: Private progress tracking
