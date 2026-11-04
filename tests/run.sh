#!/bin/sh
# Run every suite in tests/. One command, one exit code: CI and humans get the same answer.
#
#   ./tests/run.sh            run all, quiet per-file output, summary at the end
#   ./tests/run.sh -v         show each suite's own output
#   ./tests/run.sh badges     only suites whose name matches "badges"
#
# No dependencies and no package.json on purpose: the site is static and these are plain node
# scripts, so a fresh clone can verify itself with nothing installed.
set -u

verbose=0
filter=""
for arg in "$@"; do
  case "$arg" in
    -v|--verbose) verbose=1 ;;
    -h|--help)
      sed -n '2,9p' "$0" | sed 's/^# \{0,1\}//'
      exit 0 ;;
    *) filter="$arg" ;;
  esac
done

root=$(CDPATH= cd -- "$(dirname -- "$0")/.." && pwd)
cd "$root" || exit 1

if ! command -v node >/dev/null 2>&1; then
  echo "node is required to run the suites and was not found on PATH." >&2
  exit 127
fi

passed=0
failed=0
failed_names=""

for suite in tests/test-*.js; do
  name=$(basename "$suite" .js)
  name=${name#test-}
  if [ -n "$filter" ] && ! printf '%s' "$name" | grep -qi -- "$filter"; then
    continue
  fi

  if [ "$verbose" -eq 1 ]; then
    if node "$suite"; then
      printf 'ok    %s\n' "$name"
      passed=$((passed + 1))
    else
      printf 'FAIL  %s\n' "$name"
      failed=$((failed + 1))
      failed_names="$failed_names $name"
    fi
  else
    if out=$(node "$suite" 2>&1); then
      printf 'ok    %s\n' "$name"
      passed=$((passed + 1))
    else
      printf 'FAIL  %s\n' "$name"
      # The useful line is the assertion message, not the whole stack.
      printf '%s\n' "$out" | grep -m1 -E 'AssertionError|Error:' | sed 's/^/        /'
      failed=$((failed + 1))
      failed_names="$failed_names $name"
    fi
  fi
done

if [ "$((passed + failed))" -eq 0 ]; then
  echo "No suites matched${filter:+ \"$filter\"}." >&2
  exit 2
fi

printf '\n%d passed, %d failed\n' "$passed" "$failed"
if [ "$failed" -ne 0 ]; then
  printf 'failing:%s\n' "$failed_names"
  exit 1
fi
