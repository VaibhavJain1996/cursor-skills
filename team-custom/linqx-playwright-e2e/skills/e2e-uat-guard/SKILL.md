---
name: e2e-uat-guard
description: Use when checking whether a Healer edit weakened a // [UAT-n] assertion. Locator fixes are allowed; matcher and expected-value edits are not.
---

# E2E UAT guard

Import `scripts/lib/uat-ast.mjs` or run `node scripts/uat-guard.mjs <before.ts> <after.ts>`.

Frozen: matcher chain, expected arguments, expected-value variable initializers. Allowed: locator target and locator consts. Blocked: tautologies, new try/if wrappers, `test.skip`, `return`, `if (false)`, malformed `test.fixme`.

Used by `e2e-heal`. Spec Sec 5.2.
