---
name: e2e-generate
description: Use when an approved E2E plan should be turned into Playwright specs. Requires approval.mjs check to exit 0 first.
---

# E2E generate (M0 stub)

Precondition: `e2e-approval` `check` exits 0. Invoke the Generator agent (`agents/playwright-test-generator.md`). Tag assertions `// [UAT-n]`. Then verify and, on failure, `e2e-heal`.

Spec Sec 4 steps 6–7.
