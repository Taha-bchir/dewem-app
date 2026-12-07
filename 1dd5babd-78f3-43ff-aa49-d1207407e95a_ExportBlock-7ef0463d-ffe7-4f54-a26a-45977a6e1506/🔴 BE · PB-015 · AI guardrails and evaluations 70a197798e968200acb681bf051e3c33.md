# 🔴 BE · PB-015 · AI guardrails and evaluations

Status: Backlog
Assignee: Omar Waness
Priority: Must
Description: Establish AI guardrails and evaluations for every age band.
Acceptance criteria: versioned prompts and safety evaluation set cover injury, body image, eating disorders, over-exertion and child safety; test refusals and escalation
Definition of Done: - [ ] OpenAPI documented

- [ ] Zod validation and authorization checks added
- [ ] RLS migration reviewed/applied and denial test added
- [ ] Unit and integration tests pass
- [ ] Error codes documented and privileged actions audited
- [ ] Database types and documentation updated
      Depends on: 🔴 BE · PB-004 · Configurable age-band rules (%F0%9F%94%B4%20BE%20%C2%B7%20PB-004%20%C2%B7%20Configurable%20age-band%20rules%20f13197798e9682c0847d8117f1ba03a7.md), 🔴 BE · PB-007 · Secure application foundation (%F0%9F%94%B4%20BE%20%C2%B7%20PB-007%20%C2%B7%20Secure%20application%20foundation%200c3197798e96828eb3dc0145e39b7eb7.md)
      ID: PB-015
      Mock used: No
      Module: M8
      Permissions rule: Enforce authentication and resource authorization server-side and with database RLS; scope access by owner, role, active coach relationship and explicit consent. Age/guardian rule: no unrestricted personal chat for children; no diagnosis or emergency claims.. Deny cross-account reads and writes.
      Side: BE
      Sprint: Sprint 2
      Sprint 1: Untitled (https://app.notion.com/p/ba8197798e9683b389a10102f56c518b?pvs=21)
      Test requirement: Unit-test validation and business rules; integration-test API and persistence; verify RLS/cross-account denial, authorization failures, and audit/safety behavior where relevant. Acceptance: versioned prompts and safety evaluation set cover injury, body image, eating disorders, over-exertion and child safety; test refusals and escalation
      Title: AI guardrails and evaluations
