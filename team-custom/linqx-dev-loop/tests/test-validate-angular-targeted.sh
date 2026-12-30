#!/usr/bin/env bash
set -u
. "$(dirname "$0")/lib.sh"
# validate.sh Angular: inner runs test only the affected specs (--include), falling back to the full
# suite when no spec matches; --full runs the full suite; the typecheck uses src/tsconfig.app.json
# (fracproop-ui layout) instead of ng build. A stub npx on PATH logs its arguments.

mk_ng_repo() { # mk_ng_repo <tsconfig location: root|src|none>
  local root; root="$(mk_tmp)"
  REPO="$root/repo"; OUTD="$root/out"; STUBBIN="$root/bin"; NPXLOG="$root/npx.log"
  mkdir -p "$STUBBIN" "$REPO/ui/src/app" "$REPO/ui/node_modules"
  git_quiet_init "$REPO"
  cd "$REPO" || exit 1
  echo '{"projects":{}}' > ui/angular.json
  case "$1" in
    root) echo '{}' > ui/tsconfig.app.json ;;
    src)  echo '{}' > ui/src/tsconfig.app.json ;;
  esac
  echo 'export const a = 1;' > ui/src/app/a.util.ts
  echo 'describe("a", () => {});' > ui/src/app/a.util.spec.ts
  echo 'export class B {}' > ui/src/app/b.component.ts
  echo '<p>b</p>' > ui/src/app/b.component.html
  echo 'describe("b", () => {});' > ui/src/app/b.component.spec.ts
  echo 'export const c = 1;' > ui/src/app/c.util.ts
  printf 'node_modules/\n' > .gitignore
  git add -A && git commit -q -m base
  BASE="$(git rev-parse HEAD)"
  cat > "$STUBBIN/npx" <<'X'
#!/bin/sh
echo "$*" >> "$NPXLOG"
echo "stub npx ok: $*"
exit 0
X
  chmod +x "$STUBBIN/npx"
}
run_ng_validate() { # run_ng_validate [extra args...]
  rm -rf "$OUTD"; : > "$NPXLOG"; RC=0
  NPXLOG="$NPXLOG" PATH="$STUBBIN:$PATH" bash "$VALIDATE" --base "$BASE" --out "$OUTD" "$@" >/dev/null 2>&1 || RC=$?
  REPORT="$OUTD/validation-report.md"
}

# --- 1: changed .ts -> sibling spec only ---
mk_ng_repo src
echo 'export const a = 2;' > ui/src/app/a.util.ts
echo 'describe("a2", () => {});' >> ui/src/app/a.util.spec.ts
git add -A && git commit -q -m change-a
run_ng_validate
assert_file_contains "changed .ts: A2 PASS" "$REPORT" "| PASS |"
assert_file_contains "changed .ts: T1 FAIL only because the stub never fails on BASE" "$REPORT" "| T1 | all touched | FAIL |"
assert_contains "changed .ts: A2 uses --include of the sibling spec" "$(cat "$NPXLOG")" "ng test --watch=false --browsers=ChromeHeadless --include=src/app/a.util.spec.ts"
assert_not_contains "changed .ts: A2 does not include unrelated specs" "$(grep 'ng test' "$NPXLOG" | head -n1)" "b.component.spec.ts"
assert_file_contains "changed .ts: report shows the targeted command" "$REPORT" "--include=src/app/a.util.spec.ts"

# --- 2: src/tsconfig.app.json is used for the typecheck, not ng build ---
assert_contains "src/tsconfig.app.json: tsc uses it" "$(cat "$NPXLOG")" "tsc --noEmit -p src/tsconfig.app.json"
assert_not_contains "src/tsconfig.app.json: no ng build" "$(cat "$NPXLOG")" "ng build"

# --- 3: root tsconfig.app.json still preferred ---
mk_ng_repo root
echo 'export const a = 3;' > ui/src/app/a.util.ts
git add -A && git commit -q -m change-a
run_ng_validate
assert_contains "root tsconfig.app.json: tsc uses it" "$(cat "$NPXLOG")" "tsc --noEmit -p tsconfig.app.json"
assert_not_contains "root tsconfig.app.json: not src/" "$(cat "$NPXLOG")" "src/tsconfig.app.json"

# --- 4: no tsconfig at all -> ng build ---
mk_ng_repo none
echo 'export const a = 4;' > ui/src/app/a.util.ts
git add -A && git commit -q -m change-a
run_ng_validate
assert_contains "no tsconfig: falls back to ng build" "$(cat "$NPXLOG")" "ng build"

# --- 5: changed template -> component spec ---
mk_ng_repo src
echo '<p>b2</p>' > ui/src/app/b.component.html
git add -A && git commit -q -m change-b-html
run_ng_validate
assert_contains "changed html: includes the component spec" "$(cat "$NPXLOG")" "--include=src/app/b.component.spec.ts"

# --- 6: nothing matches -> full suite ---
mk_ng_repo src
echo 'export const c = 2;' > ui/src/app/c.util.ts
git add -A && git commit -q -m change-c-no-spec
run_ng_validate
ng_line="$(grep 'ng test' "$NPXLOG" | head -n1)"
assert_contains "no matching spec: full suite runs" "$ng_line" "ng test --watch=false --browsers=ChromeHeadless"
assert_not_contains "no matching spec: no --include" "$ng_line" "--include"

# --- 7: --full runs the full suite even when specs match ---
mk_ng_repo src
echo 'export const a = 5;' > ui/src/app/a.util.ts
git add -A && git commit -q -m change-a
run_ng_validate --full
assert_file_contains "--full: A2 PASS" "$REPORT" "| PASS |"
ng_line="$(grep 'ng test' "$NPXLOG" | head -n1)"
assert_contains "--full: full suite runs" "$ng_line" "ng test --watch=false --browsers=ChromeHeadless"
assert_not_contains "--full: no --include" "$ng_line" "--include"

# --- 8: docs ---
B="$SK/roles/builder.md"; PL="$SK/references/post-loop.md"
assert_file_contains "builder: never bare ng test / npm test / Karma watch" "$B" 'never run bare `ng test`, `npm test`'
assert_file_contains "builder: checks port 8086" "$B" "start port is **8086**"
assert_file_contains "builder: never kill or restart the developer's server" "$B" "Never kill or restart a dev server the developer already has running"
assert_file_contains "builder: graph-only commit skips validate.sh" "$B" 'don'"'"'t re-run `validate.sh`' 
assert_file_contains "post-loop: P4D final full suite" "$PL" "P4D FINAL FULL SUITE"
assert_file_contains "post-loop: --full command" "$PL" "final-validation --full"
assert_file_contains "SKILL: P4D" "$SK/SKILL.md" "P4D"
finish
