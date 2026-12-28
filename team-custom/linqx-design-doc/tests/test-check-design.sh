#!/usr/bin/env bash
set -u
. "$(dirname "$0")/lib.sh"
run() { bash "$CHECK" "$@" >/dev/null 2>&1; echo $?; }

[ "$(run "$FIX/valid-draft.md")" = 0 ] && ok "valid draft passes" || fail "valid draft passes" "$(bash "$CHECK" "$FIX/valid-draft.md")"
[ "$(run --approved "$FIX/valid-approved.md")" = 0 ] && ok "approved doc with Judge PASS passes --approved" || fail "approved doc passes --approved" "$(bash "$CHECK" --approved "$FIX/valid-approved.md")"
[ "$(run --approved "$FIX/valid-draft.md")" = 1 ] && ok "draft fails --approved (Status not Approved)" || fail "draft fails --approved"
[ "$(run --approved "$FIX/approved-no-judge-pass.md")" = 1 ] && ok "approved doc without Judge PASS fails --approved" || fail "approved doc without Judge PASS fails --approved"
bash "$CHECK" --approved "$FIX/approved-no-judge-pass.md" | grep -q "Judge verdict row does not contain PASS" && ok "missing Judge PASS is named" || fail "missing Judge PASS is named"

[ "$(run "$FIX/missing-open-questions.md")" = 1 ] && ok "missing Open questions fails" || fail "missing Open questions fails"
bash "$CHECK" "$FIX/missing-open-questions.md" | grep -q "Open questions section missing" && ok "missing Open questions is named" || fail "missing Open questions is named"
[ "$(run "$FIX/missing-section-7.md")" = 1 ] && ok "missing section 7 fails" || fail "missing section 7 fails"
bash "$CHECK" "$FIX/missing-section-7.md" | grep -q "section 7 heading missing" && ok "missing section 7 is named" || fail "missing section 7 is named"
[ "$(run "$FIX/uncited-current-state.md")" = 1 ] && ok "uncited Current state fails" || fail "uncited Current state fails"
bash "$CHECK" "$FIX/uncited-current-state.md" | grep -q "no line citations" && ok "uncited Current state is named" || fail "uncited Current state is named"

[ "$(run "$FIX/bare-not-found.md")" = 1 ] && ok "bare 'not found' without checked patterns fails" || fail "bare 'not found' fails"
[ "$(run "$FIX/valid-not-found.md")" = 0 ] && ok "'not found (checked patterns: ...)' passes" || fail "'not found (checked patterns: ...)' passes" "$(bash "$CHECK" "$FIX/valid-not-found.md")"

[ "$(run --notes "$FIX/notes-clean.md" "$FIX/valid-draft.md")" = 0 ] && ok "--notes clean passes" || fail "--notes clean passes"
[ "$(run --notes "$FIX/notes-drift.md" "$FIX/valid-draft.md")" = 1 ] && ok "--notes with GRAPH_DRIFT & UNREAD_ATTACHMENTS fails when omitted from Open questions" || fail "--notes drift fails when omitted"
[ "$(run --notes "$FIX/notes-drift.md" "$FIX/valid-with-drift-openq.md")" = 0 ] && ok "--notes with GRAPH_DRIFT & UNREAD_ATTACHMENTS passes when reflected in Open questions" || fail "--notes drift passes when reflected" "$(bash "$CHECK" --notes "$FIX/notes-drift.md" "$FIX/valid-with-drift-openq.md")"

[ "$(run)" = 2 ] && ok "no argument is a usage error (exit 2)" || fail "no argument is a usage error (exit 2)"
[ "$(run "$FIX/does-not-exist.md")" = 2 ] && ok "missing file is exit 2" || fail "missing file is exit 2"
[ "$(run --notes "$FIX/does-not-exist.md" "$FIX/valid-draft.md")" = 2 ] && ok "missing notes file is exit 2" || fail "missing notes file is exit 2"
finish
