# 🔴 BE · PB-020 · Coach applications and age-group eligibility

Status: Backlog
Assignee: islem.benboubaker
Priority: Must
Description: Let coaches submit credentials and specify age groups served.
Acceptance criteria: capture profile and credentials; support pending/approved/rejected status; authorized reviewers record decisions and reasons
Definition of Done: - [ ] OpenAPI documented

- [ ] Zod validation and authorization checks added
- [ ] RLS migration reviewed/applied and denial test added
- [ ] Unit and integration tests pass
- [ ] Error codes documented and privileged actions audited
- [ ] Database types and documentation updated
      Depends on: 🔴 BE · PB-005 · Role-based access (%F0%9F%94%B4%20BE%20%C2%B7%20PB-005%20%C2%B7%20Role-based%20access%2013c197798e9682508f6b0193d62cde4c.md), 🔴 BE · PB-009 · Exercise and programme management (%F0%9F%94%B4%20BE%20%C2%B7%20PB-009%20%C2%B7%20Exercise%20and%20programme%20management%2016e197798e9683738f2b81265e7a1bd2.md)
      ID: PB-020
      Mock used: No
      Module: M7
      Permissions rule: Enforce authentication and resource authorization server-side and with database RLS; scope access by owner, role, active coach relationship and explicit consent. Age/guardian rule: safeguarding review and guardian-approved contact for coaches serving minors.. Deny cross-account reads and writes.
      Side: BE
      Sprint: Sprint 3
      Sprint 1: Untitled (https://app.notion.com/p/ba8197798e9683b389a10102f56c518b?pvs=21)
      Test requirement: Unit-test validation and business rules; integration-test API and persistence; verify RLS/cross-account denial, authorization failures, and audit/safety behavior where relevant. Acceptance: capture profile and credentials; support pending/approved/rejected status; authorized reviewers record decisions and reasons
      Title: Coach applications and age-group eligibility
