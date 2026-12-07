# 🔴 BE · PB-014 · Age-aware AI coaching chat

Status: Backlog
Assignee: Omar Waness
Priority: Must
Description: Let members ask the AI coach training and motivation questions.
Acceptance criteria: use approved context; show loading/failure states; support conversation deletion; don't invent provider results
Definition of Done: - [ ] OpenAPI documented

- [ ] Zod validation and authorization checks added
- [ ] RLS migration reviewed/applied and denial test added
- [ ] Unit and integration tests pass
- [ ] Error codes documented and privileged actions audited
- [ ] Database types and documentation updated
      Depends on: 🔴 BE · PB-010 · Personalized weekly plan (%F0%9F%94%B4%20BE%20%C2%B7%20PB-010%20%C2%B7%20Personalized%20weekly%20plan%20413197798e9683e0bd9c01ecd50e46c5.md), 🔴 BE · PB-015 · AI guardrails and evaluations (%F0%9F%94%B4%20BE%20%C2%B7%20PB-015%20%C2%B7%20AI%20guardrails%20and%20evaluations%2070a197798e968200acb681bf051e3c33.md)
      ID: PB-014
      Mock used: No
      Module: M8
      Permissions rule: Enforce authentication and resource authorization server-side and with database RLS; scope access by owner, role, active coach relationship and explicit consent. Age/guardian rule: guardian-visible restricted topic mode for children, safety filtering for teens, plain language for seniors.. Deny cross-account reads and writes.
      Side: BE
      Sprint: Sprint 2
      Sprint 1: Untitled (https://app.notion.com/p/ba8197798e9683b389a10102f56c518b?pvs=21)
      Test requirement: Unit-test validation and business rules; integration-test API and persistence; verify RLS/cross-account denial, authorization failures, and audit/safety behavior where relevant. Acceptance: use approved context; show loading/failure states; support conversation deletion; don't invent provider results
      Title: Age-aware AI coaching chat
