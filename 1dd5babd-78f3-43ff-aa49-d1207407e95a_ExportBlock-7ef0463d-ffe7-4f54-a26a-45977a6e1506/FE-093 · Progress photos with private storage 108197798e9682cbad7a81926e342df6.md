# FE-093 · Progress photos with private storage

Status: Backlog
Description: A member can upload and delete their own dated progress photos.
Acceptance criteria: A member can upload and delete their own dated progress photos. The flow enforces file type/size limits, uses private storage, and unauthorized accounts cannot retrieve photos.
Definition of Done: - [ ] Acceptance criteria met

- [ ] Loading, empty, error, and success states covered
- [ ] Responsive and accessible behavior verified
- [ ] API contract and permission behavior followed
- [ ] Relevant tests, lint, typecheck, and build pass
- [ ] Documentation updated
      Depends on: 🔴 BE · PB-019 · Private progress tracking (%F0%9F%94%B4%20BE%20%C2%B7%20PB-019%20%C2%B7%20Private%20progress%20tracking%2090d197798e968324b09a8144920dcc57.md)
      ID: FE-093
      Mock used: No
      Module: M5
      Permissions rule: Photos are owner-private by default. Coach access requires explicit sharing and a permitted active relationship; enforce on API/storage, not only in UI.
      Side: FE
      Sprint 1: Untitled (https://app.notion.com/p/7d9197798e96836096d28168b623f03a?pvs=21)
      Test requirement: Test upload/delete, file limits, ownership, cross-account denial, private URLs, and error/retry states.
      Title: Progress photos with private storage
