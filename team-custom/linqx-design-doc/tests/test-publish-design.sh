#!/usr/bin/env bash
# Tests for scripts/publish-design.sh (linqx-design-doc v0.3.0 Step 7 publish to the docs/designs branch).
set -u
. "$(dirname "$0")/lib.sh"

PUB="$SK/scripts/publish-design.sh"
[ -x "$PUB" ] && ok "publish-design.sh is executable" || fail "publish-design.sh is executable"

TMP="$(mktemp -d)"
trap 'rm -rf "$TMP"' EXIT

# setup <name>: bare remote with an orphan docs/designs branch + developer clone on a dirty feature branch.
setup() {
  local n="$1"
  git init -q --bare "$TMP/$n-remote.git"
  git init -q "$TMP/$n-seed"
  (
    cd "$TMP/$n-seed" || exit 1
    git config user.name t; git config user.email t@example.com
    mkdir -p docs/designs/100001
    sed 's/171447/100001/g' "$FIX/valid-approved.md" > docs/designs/100001/approved.md
    git checkout -q --orphan docs/designs
    git add -A && git commit -q -m "seed docs/designs"
    git push -q "$TMP/$n-remote.git" docs/designs
  )
  git clone -q "$TMP/$n-remote.git" "$TMP/$n" 2>/dev/null
  (
    cd "$TMP/$n" || exit 1
    git config user.name dev; git config user.email dev@example.com
    git checkout -q --orphan feature/us-171447
    git rm -rq --cached . >/dev/null 2>&1 || true
    rm -rf docs
    echo "app code" > app.txt
    git add app.txt && git commit -q -m "feature base"
    mkdir -p .linqx/design/171447
    cp "$FIX/valid-approved.md" .linqx/design/171447/approved.md
    echo "dirty" >> app.txt
    echo "untracked" > scratch.txt
  )
}

state() { (cd "$1" && echo "$(git rev-parse --abbrev-ref HEAD) $(git rev-parse HEAD)"; git status --porcelain; git worktree list); }
remote_has() { git -C "$TMP/$1-remote.git" show "docs/designs:docs/designs/$2/approved.md" >/dev/null 2>&1; }

# 1. Happy path
setup ok1
before="$(state "$TMP/ok1")"
out="$(bash "$PUB" 171447 --repo-root "$TMP/ok1" 2>&1)"; rc=$?
after="$(state "$TMP/ok1")"
[ "$rc" -eq 0 ] && ok "publish exits 0" || fail "publish exits 0" "$out"
case "$out" in *"RESULT: PUBLISHED"*) ok "prints RESULT: PUBLISHED" ;; *) fail "prints RESULT: PUBLISHED" "$out" ;; esac
[ "$before" = "$after" ] && ok "working branch, HEAD, dirty tree and worktrees unchanged" || fail "working branch, HEAD, dirty tree and worktrees unchanged" "before: $before / after: $after"
[ ! -e "$TMP/ok1/docs" ] && ok "design not written into the feature branch working tree" || fail "design not written into the feature branch working tree"
git -C "$TMP/ok1-remote.git" show docs/designs:docs/designs/171447/approved.md > "$TMP/published.md" 2>/dev/null \
  && cmp -s "$TMP/published.md" "$FIX/valid-approved.md" && ok "approved.md published at docs/designs/171447/approved.md on docs/designs" || fail "approved.md published at docs/designs/171447/approved.md on docs/designs"
msg="$(git -C "$TMP/ok1-remote.git" log -1 --format=%s docs/designs)"
[ "$msg" = "docs(design): publish approved design for 171447 v0.1" ] && ok "commit message format" || fail "commit message format" "$msg"
remote_has ok1 100001 && ok "existing designs on docs/designs kept" || fail "existing designs on docs/designs kept"
files="$(git -C "$TMP/ok1-remote.git" ls-tree -r --name-only docs/designs | grep -v '^docs/designs/' || true)"
[ -z "$files" ] && ok "docs/designs stays docs-only" || fail "docs/designs stays docs-only" "$files"
git -C "$TMP/ok1-remote.git" show feature/us-171447:docs/designs/171447/approved.md >/dev/null 2>&1 && fail "feature branch has no design" || ok "feature branch has no design"
[ -f "$TMP/ok1/.linqx/design/171447/approved.md" ] && ok "local .linqx approved.md kept" || fail "local .linqx approved.md kept"
case "$out" in *"ADO_ATTACH: ask the developer before writing to ADO"*"AttachedFile"*) ok "prints ADO attachment step that asks first" ;; *) fail "prints ADO attachment step that asks first" "$out" ;; esac
n_commits="$(git -C "$TMP/ok1-remote.git" rev-list --count docs/designs)"

# 2. Re-publish identical content: unchanged, no new commit
out="$(bash "$PUB" 171447 --repo-root "$TMP/ok1" 2>&1)"; rc=$?
[ "$rc" -eq 0 ] && case "$out" in *"RESULT: UNCHANGED"*) true ;; *) false ;; esac && ok "identical re-publish reports UNCHANGED" || fail "identical re-publish reports UNCHANGED" "$out"
[ "$(git -C "$TMP/ok1-remote.git" rev-list --count docs/designs)" = "$n_commits" ] && ok "identical re-publish adds no commit" || fail "identical re-publish adds no commit"

# 3. Dry run
setup dry
before="$(state "$TMP/dry")"
remote_before="$(git -C "$TMP/dry-remote.git" rev-parse docs/designs)"
out="$(bash "$PUB" 171447 --repo-root "$TMP/dry" --dry-run 2>&1)"; rc=$?
[ "$rc" -eq 0 ] && case "$out" in *"docs(design): publish approved design for 171447 v0.1"*"RESULT: DRY_RUN"*) true ;; *) false ;; esac && ok "--dry-run reports what would be committed" || fail "--dry-run reports what would be committed" "$out"
[ "$(git -C "$TMP/dry-remote.git" rev-parse docs/designs)" = "$remote_before" ] && ok "--dry-run pushes nothing" || fail "--dry-run pushes nothing"
[ "$before" = "$(state "$TMP/dry")" ] && ok "--dry-run leaves working tree unchanged" || fail "--dry-run leaves working tree unchanged"

# 4. Branch missing
setup nob
git -C "$TMP/nob-remote.git" update-ref -d refs/heads/docs/designs
git -C "$TMP/nob" update-ref -d refs/remotes/origin/docs/designs
out="$(bash "$PUB" 171447 --repo-root "$TMP/nob" 2>&1)"; rc=$?
[ "$rc" -ne 0 ] && case "$out" in *"does not exist"*"RESULT: FAILED"*) true ;; *) false ;; esac && ok "missing docs/designs branch: stops and says so" || fail "missing docs/designs branch: stops and says so" "$out"
git -C "$TMP/nob-remote.git" show-ref --verify -q refs/heads/docs/designs && fail "missing branch is not created" || ok "missing branch is not created"

# 5. Push rejected for permissions
setup perm
cat > "$TMP/perm-remote.git/hooks/pre-receive" <<'EOF'
#!/bin/sh
echo "TF401027: You need the Git 'GenericContribute' permission to perform this action." >&2
exit 1
EOF
chmod +x "$TMP/perm-remote.git/hooks/pre-receive"
remote_before="$(git -C "$TMP/perm-remote.git" rev-parse docs/designs)"
out="$(bash "$PUB" 171447 --repo-root "$TMP/perm" 2>&1)"; rc=$?
[ "$rc" -ne 0 ] && case "$out" in *"Rishabh Suri"*"Srihari Vellaturi"*"RESULT: FAILED"*) true ;; *) false ;; esac && ok "permission rejection: tells developer to ask Rishabh Suri or Srihari Vellaturi" || fail "permission rejection: tells developer to ask Rishabh Suri or Srihari Vellaturi" "$out"
[ "$(git -C "$TMP/perm-remote.git" rev-parse docs/designs)" = "$remote_before" ] && ok "permission rejection: remote unchanged" || fail "permission rejection: remote unchanged"
[ -f "$TMP/perm/.linqx/design/171447/approved.md" ] && ok "permission rejection: local approved.md kept" || fail "permission rejection: local approved.md kept"
[ -z "$(git -C "$TMP/perm" worktree list | tail -n +2)" ] && ok "permission rejection: temporary worktree cleaned up" || fail "permission rejection: temporary worktree cleaned up"

# 6. Remote moved between fetch and push (another publish landed): rebase and retry, never force
setup race
(
  git clone -q -b docs/designs "$TMP/race-remote.git" "$TMP/race-other" 2>/dev/null
  cd "$TMP/race-other" && git config user.name o && git config user.email o@example.com
  mkdir -p docs/designs/100002 && echo other > docs/designs/100002/approved.md
  git add -A && git commit -q -m "other publish"
)
git -C "$TMP/race-remote.git" fetch -q "$TMP/race-other" docs/designs:refs/tmp/other
other_sha="$(git -C "$TMP/race-other" rev-parse HEAD)"
cat > "$TMP/race-remote.git/hooks/update" <<EOF
#!/bin/sh
if [ ! -f "$TMP/race-done" ]; then
  touch "$TMP/race-done"
  git --git-dir="$TMP/race-remote.git" update-ref refs/heads/docs/designs $other_sha
fi
exit 0
EOF
chmod +x "$TMP/race-remote.git/hooks/update"
out="$(bash "$PUB" 171447 --repo-root "$TMP/race" 2>&1)"; rc=$?
[ "$rc" -eq 0 ] && case "$out" in *"RESULT: PUBLISHED"*) true ;; *) false ;; esac && ok "non-fast-forward: rebases and retries" || fail "non-fast-forward: rebases and retries" "$out"
remote_has race 100002 && ok "non-fast-forward: concurrent publish kept (no force)" || fail "non-fast-forward: concurrent publish kept (no force)" "$out"
remote_has race 171447 && ok "non-fast-forward: our design published" || fail "non-fast-forward: our design published"

# 7. Not approved
setup draft
cp "$FIX/valid-draft.md" "$TMP/draft/.linqx/design/171447/approved.md"
remote_before="$(git -C "$TMP/draft-remote.git" rev-parse docs/designs)"
out="$(bash "$PUB" 171447 --repo-root "$TMP/draft" 2>&1)"; rc=$?
[ "$rc" -ne 0 ] && case "$out" in *"RESULT: FAILED"*) true ;; *) false ;; esac && ok "unapproved design refused" || fail "unapproved design refused" "$out"
[ "$(git -C "$TMP/draft-remote.git" rev-parse docs/designs)" = "$remote_before" ] && ok "unapproved design: nothing pushed" || fail "unapproved design: nothing pushed"

# 8. Wrong story id in doc
setup wrong
out="$(bash "$PUB" 999999 --repo-root "$TMP/wrong" --approved-file "$TMP/wrong/.linqx/design/171447/approved.md" 2>&1)"; rc=$?
[ "$rc" -ne 0 ] && ok "doc that does not name the story id refused" || fail "doc that does not name the story id refused" "$out"

# 9. Branch not docs-only
setup code
(
  git clone -q -b docs/designs "$TMP/code-remote.git" "$TMP/code-other" 2>/dev/null
  cd "$TMP/code-other" && git config user.name o && git config user.email o@example.com
  echo x > src.txt && git add -A && git commit -q -m "code on docs branch" && git push -q origin docs/designs
)
out="$(bash "$PUB" 171447 --repo-root "$TMP/code" 2>&1)"; rc=$?
[ "$rc" -ne 0 ] && case "$out" in *"not docs-only"*) true ;; *) false ;; esac && ok "branch with application code refused" || fail "branch with application code refused" "$out"

# 10. Usage and no force-push
bash "$PUB" >/dev/null 2>&1; [ $? -eq 2 ] && ok "no story id: exit 2" || fail "no story id: exit 2"
bash "$PUB" "../x" --repo-root "$TMP/ok1" >/dev/null 2>&1; [ $? -eq 2 ] && ok "non-numeric story id: exit 2" || fail "non-numeric story id: exit 2"
grep -Eq 'push[^|]*--force|push[^|]* -f( |$)' "$PUB" && fail "script never force-pushes" || ok "script never force-pushes"

finish
