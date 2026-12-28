# Section Pack: cross-repo-integration

Activate when the work item spans 2+ repositories or services (e.g. `frac-pro-ops` ↔ `chat-ai`, or service-to-service HTTP/MCP contracts).

Fold these subsections into the Stable Core:
1. **Section 2 (Current state) — Architecture Graph & Wire-Format Inventory:**
   - List every cross-repo edge from `graph/` and verify each against live pinned code; log any mismatch under `GRAPH_DRIFT:` in `notes.md` and in `## Open questions`.
2. **Section 3 (Architectural boundary) — Mandatory Coupling Invariants:**
   - Document hidden parser/prompt/wire-format couplings (e.g. markdown table headers, JSON keys, enum strings) that **must remain intact** across repos.
3. **Section 6 (Testing & Rollout) — Multi-Repo Rollout & Compatibility Order:**
   - Specify deployment order (backward-compatible producer/consumer sequencing), rollback plan per repo, and how the secondary repo's `linqx-dev-loop` will reference the primary repo's `approved.md` via `--design-path`.
