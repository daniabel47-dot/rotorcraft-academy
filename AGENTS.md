---
description: Repository rules for Rotorcraft Academy (git commit identity and package entitlement governance)
---

# Rotorcraft Academy Workspace Rules

## 1. Git Commit Identity (Mandatory)
- **Always commit as Dani Abel.** Before running `git commit` in this repository, ensure both author and committer are configured as:
  - `user.name`: `Dani Abel`
  - `user.email`: `337982177+daniabel47-dot@users.noreply.github.com`
- Never commit as `Antigravity <noreply@github.com>`. If `git config` is unset or set to another identity, update it with `git config --local` before committing.

## 2. Package Entitlements & Super Admin Governance
- All ATO and student features must remain strictly gated to the active package tier (`STUDENT_6M`, `STUDENT_12M`, `ATO_COHORT`, `ATO_PRO`, `ATO_ENTERPRISE`) in both UI components and server-side API routes via `src/lib/packageEntitlements.ts`.
- Only the Primary Super Admin (**Dani Abel**, `daniabel47@gmail.com` / `usr_super_admin_dani`) may change or upgrade a flight school's or individual user's package level.
