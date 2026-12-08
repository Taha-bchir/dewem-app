# 🔴 BE · PB-025 · Optional health and safety profile

Status: Backlog
Assignee: islem.benboubaker
Priority: Must
Description: Maintain an optional health profile relevant to exercise safety.
Acceptance criteria: support user-entered limitations, injuries, mobility needs and relevant conditions; require explicit consent; support edits/deletion
Definition of Done: - [ ] OpenAPI documented

- [ ] Zod validation and authorization checks added
- [ ] RLS migration reviewed/applied and denial test added
- [ ] Unit and integration tests pass
- [ ] Error codes documented and privileged actions audited
- [ ] Database types and documentation updated
      Depends on: 🔴 BE · PB-003 · Data consent controls (%F0%9F%94%B4%20BE%20%C2%B7%20PB-003%20%C2%B7%20Data%20consent%20controls%206b9197798e9682ceb50b81e3a5fc8fef.md), 🔴 BE · PB-005 · Role-based access (%F0%9F%94%B4%20BE%20%C2%B7%20PB-005%20%C2%B7%20Role-based%20access%2013c197798e9682508f6b0193d62cde4c.md)
      ID: PB-025
      Mock used: No
      Module: M5
      Permissions rule: Enforce authentication and resource authorization server-side and with database RLS; scope access by owner, role, active coach relationship and explicit consent. Age/guardian rule: guardians manage child profiles; request only necessary information; not a medical record.. Deny cross-account reads and writes.
      Side: BE
      Sprint: Sprint 4
      Sprint 1: Untitled (https://app.notion.com/p/7d9197798e96836096d28168b623f03a?pvs=21)
      Test requirement: Unit-test validation and business rules; integration-test API and persistence; verify RLS/cross-account denial, authorization failures, and audit/safety behavior where relevant. Acceptance: support user-entered limitations, injuries, mobility needs and relevant conditions; require explicit consent; support edits/deletion
      Title: Optional health and safety profile
