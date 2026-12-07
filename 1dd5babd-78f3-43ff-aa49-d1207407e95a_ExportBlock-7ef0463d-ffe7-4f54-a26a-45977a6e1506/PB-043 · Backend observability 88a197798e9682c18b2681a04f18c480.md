# PB-043 · Backend observability

Status: Backlog
Description: API health checks report service and Supabase connectivity; operational errors are observable with safe context and do not expose secrets or unnecessary personal/health data.
Acceptance criteria: API health checks report service and Supabase connectivity; operational errors are observable with safe context and do not expose secrets or unnecessary personal/health data.
Definition of Done: - [ ] OpenAPI contract documented

- [ ] Zod validation and server-side authorization implemented
- [ ] RLS migration reviewed/applied and denial tests pass
- [ ] Unit and integration tests pass
- [ ] Error behavior documented; sensitive actions auditable
- [ ] Database types and documentation updated
      Depends on: 🔴 BE · PB-007 · Secure application foundation (%F0%9F%94%B4%20BE%20%C2%B7%20PB-007%20%C2%B7%20Secure%20application%20foundation%200c3197798e96828eb3dc0145e39b7eb7.md), 🔴 BE · PB-039 · Release-quality accessibility, privacy, and performance (%F0%9F%94%B4%20BE%20%C2%B7%20PB-039%20%C2%B7%20Release-quality%20accessibility,%20pri%20706197798e9683e3a0d1818d163bd71e.md), 🔴 BE · PB-040 · Safe MVP release and support (%F0%9F%94%B4%20BE%20%C2%B7%20PB-040%20%C2%B7%20Safe%20MVP%20release%20and%20support%20568197798e96831cb12f01ed5cae2739.md)
      ID: PB-043
      Mock used: No
      Module: M10
      Permissions rule: Operational telemetry is restricted to authorized operators; redact secrets and minimize personal/health data in logs.
      Side: BE
      Sprint 1: Untitled (https://app.notion.com/p/c00197798e968299b97301b250272bd8?pvs=21)
      Test requirement: Test health endpoints, error reporting for representative failures, secret/PII redaction, and authorization for operational views.
      Title: Backend observability
