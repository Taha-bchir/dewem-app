# 🔴 BE · PB-010 · Personalized weekly plan

Status: Backlog
Assignee: islem.benboubaker
Priority: Must
Description: Generate a weekly plan tailored to goals, ability, equipment and schedule.
Acceptance criteria: return within 30 seconds; each activity has rationale and duration; enforce safe volume and age-band rules
Definition of Done: - [ ] OpenAPI documented

- [ ] Zod validation and authorization checks added
- [ ] RLS migration reviewed/applied and denial test added
- [ ] Unit and integration tests pass
- [ ] Error codes documented and privileged actions audited
- [ ] Database types and documentation updated
      Depends on: 🔴 BE · PB-002 · Age-aware onboarding (%F0%9F%94%B4%20BE%20%C2%B7%20PB-002%20%C2%B7%20Age-aware%20onboarding%202ac197798e968398adf5014805c71bcf.md), 🔴 BE · PB-004 · Configurable age-band rules (%F0%9F%94%B4%20BE%20%C2%B7%20PB-004%20%C2%B7%20Configurable%20age-band%20rules%20f13197798e9682c0847d8117f1ba03a7.md), 🔴 BE · PB-008 · Safe exercise search and filters (%F0%9F%94%B4%20BE%20%C2%B7%20PB-008%20%C2%B7%20Safe%20exercise%20search%20and%20filters%20125197798e968353a8c781e07cabca9e.md)
      ID: PB-010
      Mock used: No
      Module: M3
      Permissions rule: Enforce authentication and resource authorization server-side and with database RLS; scope access by owner, role, active coach relationship and explicit consent. Age/guardian rule: play-based activity for children, growth-safe loading for teens, low-impact balance/strength for seniors.. Deny cross-account reads and writes.
      Side: BE
      Sprint: Sprint 2
      Sprint 1: Untitled (https://app.notion.com/p/198197798e9683e09b1a81d28465eb86?pvs=21)
      Test requirement: Unit-test validation and business rules; integration-test API and persistence; verify RLS/cross-account denial, authorization failures, and audit/safety behavior where relevant. Acceptance: return within 30 seconds; each activity has rationale and duration; enforce safe volume and age-band rules
      Title: Personalized weekly plan
