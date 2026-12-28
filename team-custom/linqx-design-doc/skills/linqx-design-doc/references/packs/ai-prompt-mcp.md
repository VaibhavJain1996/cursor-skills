# Section Pack: ai-prompt-mcp

Activate when the work item modifies LLM prompts, AI narratives/parsers, agent instructions, or MCP server tools/schemas. (For minimal/general work items with no specialized surface, set `Section packs: none` and use the Stable Core alone.)

Fold these subsections into the Stable Core:
1. **Section 2 (Current state) — Prompt / Tool Contract Inventory:**
   - Cite exact prompt templates, system instructions, parser regexes/markdown expectations, or MCP tool schemas (`file:line`).
2. **Section 4 (Detailed design) — Schema, Guardrails & Determinism:**
   - Input/output schema changes, required headings/markers consumed by downstream parsers, fallback/confidence/empty-data guardrails, and token/latency bounds.
3. **Section 6 (Testing) — Eval & Regression Cases:**
   - Golden prompt/parser fixture tests, malformed-output fallback tests, and non-regression checks against existing downstream consumers.
