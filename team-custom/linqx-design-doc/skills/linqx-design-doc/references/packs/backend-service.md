# Section Pack: backend-service

Activate when the work item modifies backend controllers, services, repositories, calculations, queries, or DTO/API contracts.

Fold these subsections into the Stable Core:
1. **Section 2 (Current state) — Existing Test Inventory (Getter/Symbol-Aware):**
   - Before proposing any new unit/integration test, list existing test classes and methods covering the touched service/controller (searching Java `get<Field>()`/`set...`/`is...`, TS aliases, Python keys) with `file:line`.
2. **Section 4 (Detailed design) — Contracts, Calculations & Edge Cases:**
   - DTO / API request & response contracts, field nullability, backward compatibility with existing consumers.
   - Calculation / aggregation formulas and edge cases (empty/partial datasets, unticketed vs. ticketed subsets, offsetting positive/negative lines, divide-by-zero, signed vs. absolute deltas, units and rounding).
   - Query/index/transaction impacts (if persistence is touched).
3. **Section 6 (Testing) — Backend Test Matrix:**
   - Distinguish **extend existing test** (`file:line`) vs. **new test** (only after Step 3c check 1 confirms absence).
