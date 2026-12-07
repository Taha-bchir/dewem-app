# 🔴 BE · PB-024 · Subscription and plan management

Status: Backlog
Assignee: Omar Waness
Priority: Must
Description: Compare plans and manage a subscription.
Acceptance criteria: enforce Free, Plus and Ultimate entitlements server-side; clarify status and renewal; use configured billing provider and verified events
Definition of Done: - [ ] OpenAPI documented

- [ ] Zod validation and authorization checks added
- [ ] RLS migration reviewed/applied and denial test added
- [ ] Unit and integration tests pass
- [ ] Error codes documented and privileged actions audited
- [ ] Database types and documentation updated
      Depends on: 🔴 BE · PB-003 · Data consent controls (%F0%9F%94%B4%20BE%20%C2%B7%20PB-003%20%C2%B7%20Data%20consent%20controls%206b9197798e9682ceb50b81e3a5fc8fef.md), 🔴 BE · PB-005 · Role-based access (%F0%9F%94%B4%20BE%20%C2%B7%20PB-005%20%C2%B7%20Role-based%20access%2013c197798e9682508f6b0193d62cde4c.md)
      ID: PB-024
      Mock used: No
      Module: M7
      Permissions rule: Enforce authentication and resource authorization server-side and with database RLS; scope access by owner, role, active coach relationship and explicit consent. Age/guardian rule: minors cannot purchase directly; avoid manipulative child-mode upgrades; billing sandbox-only until configured.. Deny cross-account reads and writes.
      Side: BE
      Sprint: Sprint 3
      Sprint 1: Untitled (https://app.notion.com/p/c00197798e968299b97301b250272bd8?pvs=21)
      Test requirement: Unit-test validation and business rules; integration-test API and persistence; verify RLS/cross-account denial, authorization failures, and audit/safety behavior where relevant. Acceptance: enforce Free, Plus and Ultimate entitlements server-side; clarify status and renewal; use configured billing provider and verified events
      Title: Subscription and plan management
