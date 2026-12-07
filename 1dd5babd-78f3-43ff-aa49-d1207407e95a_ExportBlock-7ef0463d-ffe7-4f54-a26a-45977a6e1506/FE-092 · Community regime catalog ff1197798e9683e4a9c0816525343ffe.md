# FE-092 · Community regime catalog

Status: Backlog
Description: Members can browse published built-in and community regimes; details show goal, duration, level, meal structure, and only available macro data.
Acceptance criteria: Members can browse published built-in and community regimes; details show goal, duration, level, meal structure, and only available macro data. Members can start/stop tracking; unpublished or unreviewed regimes are not shown.
Definition of Done: - [ ] Acceptance criteria met

- [ ] Loading, empty, error, and success states covered
- [ ] Responsive and accessible behavior verified
- [ ] API contract and permission behavior followed
- [ ] Relevant tests, lint, typecheck, and build pass
- [ ] Documentation updated
      Depends on: 🔴 BE · PB-018 · Meal regimes (%F0%9F%94%B4%20BE%20%C2%B7%20PB-018%20%C2%B7%20Meal%20regimes%20902197798e96824e84e6813a0b2da2e3.md)
      ID: FE-092
      Mock used: No
      Module: M6
      Permissions rule: Only published/reviewed regimes are discoverable; regime tracking is scoped to the signed-in member. Apply age/safeguarding restrictions once audience scope is decided.
      Side: FE
      Sprint 1: Untitled (https://app.notion.com/p/7d9197798e96836096d28168b623f03a?pvs=21)
      Test requirement: Test catalog filtering, detail rendering, start/stop flows, unknown nutrition values, empty/error states, and visibility of unpublished regimes.
      Title: Community regime catalog
