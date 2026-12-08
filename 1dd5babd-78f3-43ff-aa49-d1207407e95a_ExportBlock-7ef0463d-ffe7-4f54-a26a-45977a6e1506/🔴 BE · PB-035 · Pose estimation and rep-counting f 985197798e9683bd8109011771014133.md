# 🔴 BE · PB-035 · Pose estimation and rep-counting feasibility

Status: Needs decision
Assignee: islem.benboubaker
Priority: Should
Description: Assess on-device pose estimation and rep counting.
Acceptance criteria: test representative devices and lighting; document measurement error, latency, privacy impact and go/no-go criteria before product claims
Definition of Done: - [ ] OpenAPI documented

- [ ] Zod validation and authorization checks added
- [ ] RLS migration reviewed/applied and denial test added
- [ ] Unit and integration tests pass
- [ ] Error codes documented and privileged actions audited
- [ ] Database types and documentation updated
      Depends on: 🔴 BE · PB-033 · 3D exercise demo feasibility (%F0%9F%94%B4%20BE%20%C2%B7%20PB-033%20%C2%B7%203D%20exercise%20demo%20feasibility%20f85197798e968356942f814eb231e75a.md), 🔴 BE · PB-036 · Camera and movement-data privacy (%F0%9F%94%B4%20BE%20%C2%B7%20PB-036%20%C2%B7%20Camera%20and%20movement-data%20privacy%206f4197798e9683e5981d81b4af07d475.md)
      ID: PB-035
      Mock used: No
      Module: M5
      Permissions rule: Enforce authentication and resource authorization server-side and with database RLS; scope access by owner, role, active coach relationship and explicit consent. Age/guardian rule: validate all age bands and mobility needs; no camera capture without explicit consent.. Deny cross-account reads and writes.
      Side: BE
      Sprint: Sprint 5
      Test requirement: Unit-test validation and business rules; integration-test API and persistence; verify RLS/cross-account denial, authorization failures, and audit/safety behavior where relevant. Acceptance: test representative devices and lighting; document measurement error, latency, privacy impact and go/no-go criteria before product claims
      Title: Pose estimation and rep-counting feasibility
