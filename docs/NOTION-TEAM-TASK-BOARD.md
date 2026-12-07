# Dewem Team Task Board

This Markdown file is prepared for import into Notion. Import it as a
Markdown/ZIP file, then turn each task into a Notion database item if the team
wants owners, statuses, and due dates as database properties.

## Project goal

Build the first usable Dewem web experience with secure accounts, member
training flows, coach applications, and a small admin area. The existing
repository is a foundation: the separate API in `apps/api` is not implemented
yet, and its framework is intentionally for the backend team to choose.

## Team

Replace these role labels with the three frontend and two backend members'
names in Notion.

- **Frontend 1:** `TAHA BCHIR`
- **Frontend 2:** `Jessica`
- **Frontend 3:** `MOHAMED AZIZ BEN SALEM`
- **Backend 1:** `Omar Waness`
- **Backend 2:** `islem.benboubaker`

## Shared working agreements

- Each person works on a separate Git branch and opens a pull request for
  review before merging to `main`.
- Agree on API request/response shapes before frontend and backend implement
  the same feature. Keep the agreed contract in the backend's OpenAPI docs.
- Use the hosted development Supabase project. Do not commit credentials or
  use the service-role key in browser code.
- Enforce roles and permissions in the backend and database policies, not
  only by hiding frontend screens.
- Include loading, empty, success, and error states in user-facing features.
- Test responsive layouts, keyboard navigation, and accessible form labels.
- Keep PWA installation, offline behavior, payments, AI, private health
  tracking, and messaging out of this first implementation unless the product
  owner explicitly prioritizes them.

## Suggested Notion properties

Create these database properties after importing, if desired:

| Property     | Type             | Suggested values                                   |
| ------------ | ---------------- | -------------------------------------------------- |
| Status       | Status           | Not started, In progress, In review, Blocked, Done |
| Owner        | Person or text   | Assign one named team member                       |
| Team         | Select           | Frontend, Backend, Shared                          |
| Priority     | Select           | P0, P1, P2                                         |
| Depends on   | Relation or text | Link prerequisite task IDs                         |
| Pull request | URL              | Add the implementation PR                          |

---

# Frontend tasks

## FE-01 — Build account access screens

- **Owner:** Frontend 1
- **Priority:** P0
- **Depends on:** BE-01 API/auth contract; BE-02 token and role contract
- **Description:** Build the public sign-in, member registration, email
  verification, password recovery, and sign-out screens. Use the existing
  authentication helpers where suitable. There is one sign-in experience;
  admins and coaches do not get public role-specific registration. Show
  clear validation and safe error messages.
- **Acceptance criteria:**
  - A member can register, verify their email, sign in, and sign out.
  - A member can request a password reset and see clear success/failure states.
  - An unverified or unauthenticated user cannot open protected pages.
  - Admin or coach privileges are never chosen or set in browser form data.
  - Forms work on mobile and with keyboard navigation.

## FE-02 — Create member onboarding and profile flow

- **Owner:** Frontend 1
- **Priority:** P1
- **Depends on:** FE-01; BE-03 profile/onboarding API
- **Description:** Build the initial profile and onboarding flow for goals,
  experience, available equipment, schedule, and accessibility or mobility
  preferences. Keep questions minimal and allow a member to update their
  profile later.
- **Acceptance criteria:**
  - Inputs are validated and errors are shown beside the relevant field.
  - A member can save, revisit, and edit their onboarding information.
  - The flow has loading, success, failure, and incomplete-profile states.
  - Age-related choices follow the product's reviewed rules; the client is
    not treated as the authority for age or permissions.

## FE-03 — Build the member exercise and programme catalog

- **Owner:** Frontend 2
- **Priority:** P1
- **Depends on:** BE-01 API contract; BE-05 catalog API
- **Description:** Build the member-facing exercise and programme browsing
  experience. Include search/filter controls and accessible details for
  instructions, equipment, level, target area, impact, and safety notes.
- **Acceptance criteria:**
  - Results come from the API; no hard-coded data is presented as saved
    product content.
  - Search/filter, empty results, loading, and API error states are handled.
  - Only published content returned by the API is shown.
  - Layout works on narrow mobile screens and larger screens.

## FE-04 — Build a basic workout flow

- **Owner:** Frontend 2
- **Priority:** P1
- **Depends on:** FE-03; BE-06 workout API
- **Description:** Build a first workout experience where a member can start
  a selected exercise or programme, follow instructions, record completion,
  and review their saved workout history.
- **Acceptance criteria:**
  - The user can start, pause or leave, and complete a workout with clear
    controls.
  - Completed workout data is persisted through the API and can be retrieved.
  - The UI clearly distinguishes unsaved, saving, saved, and failed states.
  - Controls are touch-friendly, keyboard accessible, and responsive.

## FE-05 — Build coach application and coach workspace screens

- **Owner:** Frontend 3
- **Priority:** P1
- **Depends on:** BE-04 coach application API; BE-02 role contract
- **Description:** Build the coach application form and a minimal protected
  coach workspace. Applicants should be able to check application status.
  Pending or rejected applicants must not see approved-coach tools or client
  information.
- **Acceptance criteria:**
  - A signed-in member can submit a coach application and see its status.
  - The application form captures the fields agreed with the backend, such
    as qualifications, experience, and age groups served.
  - Only approved coaches can open coach-only routes.
  - Pending, rejected, and approved states have clear next steps.

## FE-06 — Build the initial admin area and shared UI patterns

- **Owner:** Frontend 3
- **Priority:** P1
- **Depends on:** BE-02 role contract; BE-04 review endpoints; BE-05 content
  management endpoints
- **Description:** Build a small protected `/admin` area for reviewing coach
  applications and managing exercise/programme content. Reuse accessible
  buttons, inputs, dialogs, tables, and status indicators. This is an internal
  role-based area in the web app, not a separate application.
- **Acceptance criteria:**
  - Only an authorized admin can load admin pages or perform admin actions.
  - An admin can view and approve/reject coach applications with a recorded
    reason where required.
  - An authorized editor can create/update content and change publication
    status.
  - Destructive or consequential actions require confirmation.
  - UI permission checks improve the experience but are not relied on as the
    security boundary.

---

# Backend tasks

## BE-01 — Choose the API stack and initialize `apps/api`

- **Owner:** Backend 1, with Backend 2
- **Priority:** P0
- **Depends on:** None
- **Description:** Decide and record the API framework/runtime as a backend
  team decision. HonoJS is only a candidate, not a requirement. Initialize
  `apps/api` as a pnpm workspace app, add local run/build/lint/typecheck/test
  scripts, connect it to the root Turborepo tasks, and document its local
  development workflow.
- **Acceptance criteria:**
  - The chosen stack and the reason for choosing it are documented.
  - `apps/api` installs and runs using documented root-level commands.
  - The API exposes a basic health endpoint and has a test for it.
  - CORS allows only the configured frontend development/deployment origins.
  - Lint, typecheck, tests, and build are included in the repository workflow.
  - No frontend or backend secrets are committed.

## BE-02 — Implement API authentication and role authorization

- **Owner:** Backend 1
- **Priority:** P0
- **Depends on:** BE-01
- **Description:** Define how the API validates Supabase Auth access tokens
  and obtains trusted user identity. Implement server-side authorization
  checks for member, coach, and admin actions. Roles must come from protected
  server/database records, never from a role supplied by the browser.
- **Acceptance criteria:**
  - Requests without a valid token cannot access protected endpoints.
  - Valid users can access only endpoints permitted to their role/status.
  - A pending coach application does not grant coach permissions.
  - Admin creation/role assignment is controlled and cannot be self-service.
  - Authorization denials and privileged changes are auditable.
  - Service-role credentials, if genuinely required, remain server-only.

## BE-03 — Define profile and onboarding data

- **Owner:** Backend 1
- **Priority:** P1
- **Depends on:** BE-01; BE-02
- **Description:** Agree the minimum profile/onboarding model with the
  frontend team. Add reviewed SQL migrations, typed database models, API
  validation, and endpoints to read/update the signed-in user's own profile.
- **Acceptance criteria:**
  - Profile fields are limited to what the first release needs.
  - Inputs are validated server-side with shared or API Zod schemas.
  - Database policies prevent one member from reading or editing another
    member's profile.
  - Migration and API tests cover valid input, invalid input, and access
    denial.
  - No sensitive health information is collected as part of basic onboarding.

## BE-04 — Implement coach applications and admin review

- **Owner:** Backend 2
- **Priority:** P1
- **Depends on:** BE-01; BE-02; BE-03
- **Description:** Implement coach application submission and status tracking,
  plus admin-only review actions. Keep an applicant's normal member account
  intact. Approval should grant coach access only through a trusted
  server-side operation; rejection must not grant coach access.
- **Acceptance criteria:**
  - Authenticated members can create and view only their own application.
  - Admins can list and review applications; non-admins cannot.
  - Application state transitions are constrained and validated.
  - Approval/rejection records reviewer and decision time; rejection can
    include a reason.
  - Tests prove pending/rejected applications cannot use coach endpoints.
  - Database policies prevent applicants from changing their own status or
    assigning themselves a role.

## BE-05 — Implement exercise and programme content APIs

- **Owner:** Backend 2
- **Priority:** P1
- **Depends on:** BE-01; BE-02; BE-04
- **Description:** Create the first content model and endpoints for listing
  published exercises/programmes and for authorized admins to draft, edit,
  publish, or retire them. Agree required safety metadata with the product
  owner before accepting public content.
- **Acceptance criteria:**
  - Public/member catalog endpoints return published items only.
  - Admin write endpoints require an authorized admin/editor role.
  - Input validation covers required instructions, level, equipment, and
    agreed safety/age suitability metadata.
  - Changes to publication state and important edits are auditable.
  - Tests cover unauthorized writes and exclusion of unpublished content.

## BE-06 — Implement basic workout logging endpoints

- **Owner:** Backend 1
- **Priority:** P1
- **Depends on:** BE-01; BE-02; BE-05
- **Description:** Add the minimum API needed for a member to create and view
  their own completed workout records. Keep the first version simple; defer
  advanced adaptive plans and coaching analytics.
- **Acceptance criteria:**
  - A member can save and retrieve only their own workout records.
  - Request data is validated and references valid published content where
    applicable.
  - Database policies prevent cross-member access.
  - Tests cover successful save/read, malformed requests, and access denial.
  - API errors use the agreed response format documented for the frontend.

---

# Shared integration tasks

## SH-01 — Agree API contracts before parallel feature work

- **Owner:** Backend 1 and Frontend 1
- **Priority:** P0
- **Depends on:** BE-01
- **Description:** Agree endpoint paths, request/response types, error
  responses, authentication behavior, and OpenAPI documentation for sign-in
  integration, profiles, coach applications, content, and workouts. Share the
  contract with all five team members before the corresponding UI/API work
  starts.
- **Acceptance criteria:**
  - The contract is versioned in the repository and readable by both teams.
  - Frontend and backend agree on role/status values and error handling.
  - Any breaking contract change is communicated and reviewed by both teams.

## SH-02 — Integrate and verify the first end-to-end member journey

- **Owner:** All five members; one person coordinates the test
- **Priority:** P0
- **Depends on:** FE-01, FE-02, BE-02, BE-03
- **Description:** Test the full path from member registration through profile
  onboarding using the hosted development Supabase project and local web/API
  services.
- **Acceptance criteria:**
  - A new member can verify email, sign in, complete onboarding, sign out, and
    sign back in.
  - A second account cannot access the first member's protected profile data.
  - The flow has documented setup steps and no secrets in Git.

## SH-03 — Integrate and verify coach approval and admin boundaries

- **Owner:** All five members; Backend 2 coordinates authorization checks
- **Priority:** P1
- **Depends on:** FE-05, FE-06, BE-02, BE-04
- **Description:** Verify the coach application lifecycle and the admin
  permission boundary from browser through API/database.
- **Acceptance criteria:**
  - A member can apply, but cannot access coach tools while pending.
  - A non-admin cannot access admin pages or call admin endpoints directly.
  - An admin can approve/reject an application and the updated status is
    visible to the applicant.
  - Role changes and decisions are recorded as required by the agreed design.

## Future work — Not in this first task board

Review the full [product backlog](./PRODUCT-BACKLOG.md) after the first
end-to-end journeys are working. Candidate later work includes AI coaching,
health tracking, subscriptions/payments, coach-client messaging, advanced
analytics, media uploads, and PWA/offline installation. Add these as separate
Notion tasks only after scope, safety/privacy requirements, and owners are
agreed.
