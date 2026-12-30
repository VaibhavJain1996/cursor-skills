#!/usr/bin/env bash
set -u
. "$(dirname "$0")/lib.sh"
# Marketplace and root README integration; archive preserved and unpublished.
M="$REPO_ROOT/.cursor-plugin/marketplace.json"
RD="$REPO_ROOT/README.md"
if errors="$(python3 - "$M" 2>&1 <<'PY'
import json, sys, os
d = json.load(open(sys.argv[1]))
root = os.path.dirname(os.path.dirname(sys.argv[1]))
plugins = d["plugins"]
names = [p["name"] for p in plugins]
sources = [os.path.normpath(p["source"]) for p in plugins]
srcs = {p["name"]: p["source"] for p in plugins}
errs = []

def subdirs(path):
    return sorted(n for n in os.listdir(path) if not n.startswith(".") and os.path.isdir(os.path.join(path, n)))

# Every team-custom directory is an active plugin except the unpublished deprecated archives.
expected_tc = {
    "team-custom/" + n for n in subdirs(os.path.join(root, "team-custom"))
    if "deprecated" not in n and n != "__pycache__"
}
expected_root = {
    n for n in subdirs(root)
    if "deprecated" not in n and os.path.isfile(os.path.join(root, n, ".cursor-plugin", "plugin.json"))
}
expected = expected_root | expected_tc

if not plugins: errs.append("marketplace lists no plugins")
if len(plugins) != len(expected): errs.append(f"plugin count {len(plugins)} != {len(expected)} active plugin directories")
if len(names) != len(set(names)): errs.append("duplicate plugin names in marketplace")
if len(sources) != len(set(sources)): errs.append("duplicate plugin sources in marketplace")
if srcs.get("linqx-code-review") != "team-custom/linqx-code-review": errs.append("linqx-code-review entry/source wrong")
if "linqx-pr-review" in names: errs.append("linqx-pr-review still listed")
if any("deprecated" in p["source"] for p in plugins): errs.append("deprecated archive listed")
tc = [os.path.normpath(p["source"]) for p in plugins if os.path.normpath(p["source"]).startswith("team-custom/")]
if len(tc) != len(expected_tc): errs.append(f"team-custom count {len(tc)} != {len(expected_tc)} active team-custom directories")
for missing in sorted(expected - set(sources)): errs.append("plugin directory not listed in marketplace " + missing)

for p, source in zip(plugins, sources):
    plugin_dir = os.path.join(root, source)
    if not os.path.isdir(plugin_dir):
        errs.append("missing source " + p["source"])
        continue
    manifest = os.path.join(plugin_dir, ".cursor-plugin", "plugin.json")
    if not os.path.isfile(manifest):
        errs.append("missing .cursor-plugin/plugin.json in " + p["source"])
        continue
    try:
        with open(manifest) as f:
            data = json.load(f)
        if not isinstance(data, dict): errs.append("plugin.json is not an object in " + p["source"])
    except (OSError, ValueError) as e:
        errs.append(f"invalid .cursor-plugin/plugin.json in {p['source']}: {e}")

if errs: print("; ".join(errs))
sys.exit(1 if errs else 0)
PY
)"; then ok "marketplace matches plugin directories, all listed plugins have plugin.json, linqx-code-review listed, linqx-pr-review and archive not listed"; else fail "marketplace integration" "$errors"; fi
assert_file_contains "root README table row links linqx-code-review" "$RD" "[linqx-code-review](team-custom/linqx-code-review/skills/linqx-code-review/SKILL.md)"
assert_file_lacks "root README has no active linqx-pr-review row" "$RD" "[linqx-pr-review](team-custom/linqx-pr-review/"
assert_file_contains "root README keeps the archive note" "$RD" "team-custom/linqx-pr-review-deprecated/"
[ -f "$REPO_ROOT/team-custom/linqx-pr-review-deprecated/.cursor-plugin/plugin.json" ] && ok "archive team-custom/linqx-pr-review-deprecated/ present" || fail "archive present"
assert_eq "archive has its 17 files" 17 "$(find "$REPO_ROOT/team-custom/linqx-pr-review-deprecated" -type f | grep -c .)"
finish
