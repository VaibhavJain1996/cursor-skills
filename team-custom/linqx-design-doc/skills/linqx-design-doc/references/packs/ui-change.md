# Section Pack: ui-change

Activate when the work item modifies frontend templates, components, styles, client-side state, or browser-side exports/printing.

Fold these subsections into the Stable Core:
1. **Section 2 (Current state) — UI Event & Handler Trace Table:**
   | UI Control / Binding | Template `file:line` | Component Method `file:line` | Actual Execution (client lib e.g. `html2canvas`/`jsPDF` vs. HTTP endpoint) |
   |---|---|---|---|
2. **Section 4 (Detailed design) — Layout, CSS & Responsive Wrapping:**
   - Specify exact CSS grid/flex column counts, label length/wrapping behavior, legend placement, and Bootstrap/design-system classes (e.g. Color Admin / Bootstrap 4 for `fracproop-ui`).
   - Specify component states: loading, empty, error, filter/toggle interactions (note which summary totals update vs. stay whole-scope).
   - If the screen has browser-side Export/Print (`html2canvas`/`jsPDF`/CSS `@media print`), explicitly note what changes automatically in the DOM capture and what layout/overflow checks are required.
3. **Section 6 (Testing) — UI & Visual Verification:**
   - Component unit tests (cite existing `*.spec.ts` before proposing new ones) + manual/UAT checks for wrapping, sign/currency formatting, and client-side export rendering.
