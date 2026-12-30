#!/usr/bin/env bash
set -u
. "$(dirname "$0")/lib.sh"

M="$REPO_ROOT/.cursor-plugin/marketplace.json"
python3 -c '
import json, sys
m = json.load(open(sys.argv[1]))
names = [p["name"] for p in m["plugins"]]
assert "linqx-design-doc" in names, "linqx-design-doc missing from marketplace.json"
assert "linqx-dev-loop" in names, "linqx-dev-loop missing from marketplace.json"
assert "technical-design-doc-creator" not in names, "technical-design-doc-creator still in marketplace.json"
' "$M" && ok "marketplace.json registers linqx-design-doc & linqx-dev-loop (no technical-design-doc-creator)" || fail "marketplace.json check"

hits="$(grep -rli 'technical-design-doc-creator' "$PLUGIN_ROOT" --exclude-dir=tests 2>/dev/null || true)"
[ -z "$hits" ] && ok "plugin never mentions technical-design-doc-creator" || fail "plugin never mentions technical-design-doc-creator" "$hits"

# linqx-dev-loop v0.2.0 wiring
L="$REPO_ROOT/team-custom/linqx-dev-loop/skills/linqx-dev-loop"
row="$(grep -F '{{DESIGN_POINTERS}}` |' "$L/references/placeholders.md")"
case "$row" in *'approved design saved by the S0 DESIGN-CHECK'*) ok "DESIGN_POINTERS row names the saved approved design" ;; *) fail "DESIGN_POINTERS row names the saved approved design" "$row" ;; esac
chars="$(wc -m < "$L/SKILL.md" | tr -d ' ')"
[ "$chars" -lt 20000 ] && ok "linqx-dev-loop SKILL.md under 20,000 characters ($chars)" || fail "linqx-dev-loop SKILL.md under 20,000 characters" "$chars"
assert_file_contains "linqx-dev-loop has warn-only S0 DESIGN-CHECK" "$L/SKILL.md" "S0 DESIGN-CHECK"
assert_file_lacks "linqx-dev-loop has no mandatory S0 DESIGN-GATE" "$L/SKILL.md" "S0 DESIGN-GATE"
assert_file_contains "linqx-dev-loop has check-design-gate.sh" "$L/SKILL.md" "check-design-gate.sh"
[ -x "$L/scripts/check-design-gate.sh" ] && ok "check-design-gate.sh is executable" || fail "check-design-gate.sh is executable"
assert_file_contains "Builder reads the saved approved design" "$L/roles/builder.md" "approved design file"
assert_file_contains "Builder updates graph directly" "$L/roles/builder.md" "graph/<module>.yaml"
assert_file_lacks "Builder has no graph-patch.md gate" "$L/roles/builder.md" "graph-patch.md"
assert_file_contains "Judge verifies against approved design" "$L/roles/judge.md" "docs/designs/<work-item>/approved.md"
assert_file_lacks "Judge no longer requires a design waiver" "$L/roles/judge.md" "DESIGN_GATE_WAIVER"
assert_file_lacks "Judge no longer checks graph (moved to post-loop Gate B)" "$L/roles/judge.md" "graph/"
assert_file_contains "post-loop Gate B updates graph" "$L/references/post-loop.md" "graph/<module>.yaml"
stale="$(grep -rn 'linqx-dev-workflow' "$REPO_ROOT/team-custom/linqx-dev-loop" --exclude-dir=tests 2>/dev/null || true)"
[ -z "$stale" ] && ok "linqx-dev-loop has no stale linqx-dev-workflow reference" || fail "linqx-dev-loop stale references" "$stale"
finish
