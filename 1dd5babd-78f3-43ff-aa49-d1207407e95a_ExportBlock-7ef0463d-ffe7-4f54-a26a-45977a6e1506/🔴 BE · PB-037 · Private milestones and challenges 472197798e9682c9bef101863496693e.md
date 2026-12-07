# 🔴 BE · PB-037 · Private milestones and challenges

Status: Needs decision
Assignee: islem.benboubaker
Priority: Should
Description: Offer encouraging milestones and private challenges for members/families.
Acceptance criteria: streaks and badges reward consistency; users can disable them; no public leaderboard by default
Definition of Done: - [ ] OpenAPI documented

- [ ] Zod validation and authorization checks added
- [ ] RLS migration reviewed/applied and denial test added
- [ ] Unit and integration tests pass
- [ ] Error codes documented and privileged actions audited
- [ ] Database types and documentation updated
      Depends on: 🔴 BE · PB-012 · Workout history and logging (%F0%9F%94%B4%20BE%20%C2%B7%20PB-012%20%C2%B7%20Workout%20history%20and%20logging%209a6197798e96823c8830816d4c1528ef.md), 🔴 BE · PB-028 · Healthy goals and milestones (%F0%9F%94%B4%20BE%20%C2%B7%20PB-028%20%C2%B7%20Healthy%20goals%20and%20milestones%201a0197798e9682d99a3c01383bf4dc39.md)
      ID: PB-037
      Mock used: No
      Module: M5
      Permissions rule: Enforce authentication and resource authorization server-side and with database RLS; scope access by owner, role, active coach relationship and explicit consent. Age/guardian rule: no weight/body-shape rewards, loot boxes or pay-to-win; guardian approval for family challenges.. Deny cross-account reads and writes.
      Side: BE
      Sprint: Sprint 5
      Test requirement: Unit-test validation and business rules; integration-test API and persistence; verify RLS/cross-account denial, authorization failures, and audit/safety behavior where relevant. Acceptance: streaks and badges reward consistency; users can disable them; no public leaderboard by default
      Title: Private milestones and challenges
