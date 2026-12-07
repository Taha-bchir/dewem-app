# 🔴 BE · PB-034 · Interactive exercise demonstration

Status: Needs decision
Assignee: Omar Waness
Priority: Should
Description: Provide an interactive exercise demo with clear cues.
Acceptance criteria: pause, replay and supported speed controls; identify target muscles and key movement cues; retain fallback instructions
Definition of Done: - [ ] OpenAPI documented

- [ ] Zod validation and authorization checks added
- [ ] RLS migration reviewed/applied and denial test added
- [ ] Unit and integration tests pass
- [ ] Error codes documented and privileged actions audited
- [ ] Database types and documentation updated
      Depends on: 🔴 BE · PB-033 · 3D exercise demo feasibility (%F0%9F%94%B4%20BE%20%C2%B7%20PB-033%20%C2%B7%203D%20exercise%20demo%20feasibility%20f85197798e968356942f814eb231e75a.md)
      ID: PB-034
      Mock used: No
      Module: M3
      Permissions rule: Enforce authentication and resource authorization server-side and with database RLS; scope access by owner, role, active coach relationship and explicit consent. Age/guardian rule: accessible audio/text explanations and low-impact variants.. Deny cross-account reads and writes.
      Side: BE
      Sprint: Sprint 5
      Test requirement: Unit-test validation and business rules; integration-test API and persistence; verify RLS/cross-account denial, authorization failures, and audit/safety behavior where relevant. Acceptance: pause, replay and supported speed controls; identify target muscles and key movement cues; retain fallback instructions
      Title: Interactive exercise demonstration
