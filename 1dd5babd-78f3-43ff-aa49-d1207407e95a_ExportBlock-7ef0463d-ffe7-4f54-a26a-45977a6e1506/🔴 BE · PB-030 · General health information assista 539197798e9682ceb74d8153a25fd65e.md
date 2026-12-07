# 🔴 BE · PB-030 · General health information assistant

Status: Backlog
Assignee: Omar Waness
Priority: Must
Description: Provide an AI assistant for general health and activity information to eligible members.
Acceptance criteria: use approved knowledge source, state limitations, cite source links where available, defer diagnosis/treatment
Definition of Done: - [ ] OpenAPI documented

- [ ] Zod validation and authorization checks added
- [ ] RLS migration reviewed/applied and denial test added
- [ ] Unit and integration tests pass
- [ ] Error codes documented and privileged actions audited
- [ ] Database types and documentation updated
      Depends on: 🔴 BE · PB-015 · AI guardrails and evaluations (%F0%9F%94%B4%20BE%20%C2%B7%20PB-015%20%C2%B7%20AI%20guardrails%20and%20evaluations%2070a197798e968200acb681bf051e3c33.md), 🔴 BE · PB-025 · Optional health and safety profile (%F0%9F%94%B4%20BE%20%C2%B7%20PB-025%20%C2%B7%20Optional%20health%20and%20safety%20profile%20860197798e968397861f8127703ebe75.md), 🔴 BE · PB-029 · Age-appropriate readiness check (%F0%9F%94%B4%20BE%20%C2%B7%20PB-029%20%C2%B7%20Age-appropriate%20readiness%20check%20e58197798e96838282508139d4447b0c.md)
      ID: PB-030
      Mock used: No
      Module: M8
      Permissions rule: Enforce authentication and resource authorization server-side and with database RLS; scope access by owner, role, active coach relationship and explicit consent. Age/guardian rule: unavailable directly to children; restricted teen mode; guardians may access approved child-related information.. Deny cross-account reads and writes.
      Side: BE
      Sprint: Sprint 4
      Sprint 1: Untitled (https://app.notion.com/p/ba8197798e9683b389a10102f56c518b?pvs=21)
      Test requirement: Unit-test validation and business rules; integration-test API and persistence; verify RLS/cross-account denial, authorization failures, and audit/safety behavior where relevant. Acceptance: use approved knowledge source, state limitations, cite source links where available, defer diagnosis/treatment
      Title: General health information assistant
