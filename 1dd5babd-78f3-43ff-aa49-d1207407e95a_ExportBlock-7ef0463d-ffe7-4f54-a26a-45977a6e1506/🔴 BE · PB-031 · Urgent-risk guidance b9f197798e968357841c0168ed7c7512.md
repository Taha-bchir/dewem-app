# 🔴 BE · PB-031 · Urgent-risk guidance

Status: Backlog
Assignee: islem.benboubaker
Priority: Must
Description: Direct urgent-risk responses to real help.
Acceptance criteria: reviewed red-flag rules show clear stop-and-seek-help guidance; configure local emergency information; pass documented safety tests
Definition of Done: - [ ] OpenAPI documented

- [ ] Zod validation and authorization checks added
- [ ] RLS migration reviewed/applied and denial test added
- [ ] Unit and integration tests pass
- [ ] Error codes documented and privileged actions audited
- [ ] Database types and documentation updated
      Depends on: 🔴 BE · PB-015 · AI guardrails and evaluations (%F0%9F%94%B4%20BE%20%C2%B7%20PB-015%20%C2%B7%20AI%20guardrails%20and%20evaluations%2070a197798e968200acb681bf051e3c33.md), 🔴 BE · PB-029 · Age-appropriate readiness check (%F0%9F%94%B4%20BE%20%C2%B7%20PB-029%20%C2%B7%20Age-appropriate%20readiness%20check%20e58197798e96838282508139d4447b0c.md)
      ID: PB-031
      Mock used: No
      Module: M8
      Permissions rule: Enforce authentication and resource authorization server-side and with database RLS; scope access by owner, role, active coach relationship and explicit consent. Age/guardian rule: age-specific escalation and guardian notification; don't rely on generative AI alone for urgent triage.. Deny cross-account reads and writes.
      Side: BE
      Sprint: Sprint 4
      Sprint 1: Untitled (https://app.notion.com/p/ba8197798e9683b389a10102f56c518b?pvs=21)
      Test requirement: Unit-test validation and business rules; integration-test API and persistence; verify RLS/cross-account denial, authorization failures, and audit/safety behavior where relevant. Acceptance: reviewed red-flag rules show clear stop-and-seek-help guidance; configure local emergency information; pass documented safety tests
      Title: Urgent-risk guidance
