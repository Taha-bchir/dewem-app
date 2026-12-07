# 🔴 BE · PB-005 · Role-based access

Status: Backlog
Assignee: islem.benboubaker
Priority: Must
Description: Implement role-based access for members, guardians, coaches and admins.
Acceptance criteria: enforce permissions server-side and with database policies; explicit, revocable guardian/caregiver relationships; audit privileged actions
Definition of Done: - [ ] OpenAPI documented

- [ ] Zod validation and authorization checks added
- [ ] RLS migration reviewed/applied and denial test added
- [ ] Unit and integration tests pass
- [ ] Error codes documented and privileged actions audited
- [ ] Database types and documentation updated
      Depends on: 🔴 BE · PB-003 · Data consent controls (%F0%9F%94%B4%20BE%20%C2%B7%20PB-003%20%C2%B7%20Data%20consent%20controls%206b9197798e9682ceb50b81e3a5fc8fef.md), 🔴 BE · PB-004 · Configurable age-band rules (%F0%9F%94%B4%20BE%20%C2%B7%20PB-004%20%C2%B7%20Configurable%20age-band%20rules%20f13197798e9682c0847d8117f1ba03a7.md)
      ID: PB-005
      Mock used: No
      Module: M1
      Permissions rule: Enforce authentication and resource authorization server-side and with database RLS; scope access by owner, role, active coach relationship and explicit consent. Age/guardian rule: guardians access linked child profiles; caregivers see only explicitly shared senior data.. Deny cross-account reads and writes.
      Side: BE
      Sprint: Sprint 1
      Sprint 1: Untitled (https://app.notion.com/p/0c7197798e96831ba4d181f048fe8f06?pvs=21)
      Test requirement: Unit-test validation and business rules; integration-test API and persistence; verify RLS/cross-account denial, authorization failures, and audit/safety behavior where relevant. Acceptance: enforce permissions server-side and with database policies; explicit, revocable guardian/caregiver relationships; audit privileged actions
      Title: Role-based access
