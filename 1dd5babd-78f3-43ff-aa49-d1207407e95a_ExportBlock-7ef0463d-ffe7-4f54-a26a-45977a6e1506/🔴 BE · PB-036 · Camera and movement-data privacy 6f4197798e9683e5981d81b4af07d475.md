# 🔴 BE · PB-036 · Camera and movement-data privacy

Status: Needs decision
Assignee: Omar Waness
Priority: Must
Description: Keep camera and movement data private.
Acceptance criteria: camera processing off until consent; storage/sharing disabled by default; sharing revocable; privacy tests verify behavior
Definition of Done: - [ ] OpenAPI documented

- [ ] Zod validation and authorization checks added
- [ ] RLS migration reviewed/applied and denial test added
- [ ] Unit and integration tests pass
- [ ] Error codes documented and privileged actions audited
- [ ] Database types and documentation updated
      Depends on: 🔴 BE · PB-003 · Data consent controls (%F0%9F%94%B4%20BE%20%C2%B7%20PB-003%20%C2%B7%20Data%20consent%20controls%206b9197798e9682ceb50b81e3a5fc8fef.md), 🔴 BE · PB-005 · Role-based access (%F0%9F%94%B4%20BE%20%C2%B7%20PB-005%20%C2%B7%20Role-based%20access%2013c197798e9682508f6b0193d62cde4c.md), 🔴 BE · PB-035 · Pose estimation and rep-counting feasibility (%F0%9F%94%B4%20BE%20%C2%B7%20PB-035%20%C2%B7%20Pose%20estimation%20and%20rep-counting%20f%20985197798e9683bd8109011771014133.md)
      ID: PB-036
      Mock used: No
      Module: M10
      Permissions rule: Enforce authentication and resource authorization server-side and with database RLS; scope access by owner, role, active coach relationship and explicit consent. Age/guardian rule: guardian opt-in for minors; prefer on-device processing and don't retain video by default.. Deny cross-account reads and writes.
      Side: BE
      Sprint: Sprint 5
      Test requirement: Unit-test validation and business rules; integration-test API and persistence; verify RLS/cross-account denial, authorization failures, and audit/safety behavior where relevant. Acceptance: camera processing off until consent; storage/sharing disabled by default; sharing revocable; privacy tests verify behavior
      Title: Camera and movement-data privacy
