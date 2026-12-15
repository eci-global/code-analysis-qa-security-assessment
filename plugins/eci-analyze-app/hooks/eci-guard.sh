#!/usr/bin/env bash
# eci-analyze-app safety guard (PreToolUse).
# Active only while an assessment runs: a folder named .eci-assessment containing a file
# named "active" exists in the session's working folder or one of its parents.
# While active it blocks: git commit/push/tag pushes, pull requests and releases, and MCP tools
# that publish or write to external systems (artifacts, Jira, Confluence, Teams, Outlook, ...).
# Exit 2 = block (reason on stderr). Exit 0 = no decision (normal permission flow).

input="$(cat)"

json_str() { # extract a top-level-ish string value by key (no jq dependency)
  printf '%s' "$input" | tr -d '\r' | grep -o "\"$1\"[[:space:]]*:[[:space:]]*\"\([^\"\\\\]\|\\\\.\)*\"" | head -n1 \
    | sed -E "s/^\"$1\"[[:space:]]*:[[:space:]]*\"//; s/\"$//"
}

cwd="$(json_str cwd)"
tool="$(json_str tool_name)"
[ -z "$cwd" ] && exit 0

# Windows JSON paths: C:\\Users\\x -> C:/Users/x, then to a POSIX path if cygpath exists.
cwd="$(printf '%s' "$cwd" | sed 's/\\\\/\//g')"
if command -v cygpath >/dev/null 2>&1; then cwd="$(cygpath -u "$cwd" 2>/dev/null || printf '%s' "$cwd")"; fi

active=""
d="$cwd"
while [ -n "$d" ]; do
  if [ -f "$d/.eci-assessment/active" ]; then active="$d"; break; fi
  parent="$(dirname "$d")"
  [ "$parent" = "$d" ] && break
  d="$parent"
done
[ -z "$active" ] && exit 0

block() {
  echo "eci-analyze-app safety guard: $1 is blocked while an assessment runs in $active (outputs stay local; nothing is committed, pushed, published or written to external tools). If you really need this, finish the assessment first or remove $active/.eci-assessment/active yourself." >&2
  exit 2
}

case "$tool" in
  Bash|PowerShell)
    cmd="$(json_str command | sed 's/\\"/"/g')"
    lc="$(printf '%s' "$cmd" | tr '[:upper:]' '[:lower:]')"
    if printf '%s' "$lc" | grep -Eq '(^|[;&|(`[:space:]])git([[:space:]]+-[a-z]+([[:space:]]+[^[:space:]]+)?)*[[:space:]]+(commit|push|am|cherry-pick|merge|rebase|tag[[:space:]]+-a)([[:space:]]|$)'; then
      block "This git command (commit/push/merge/rebase)"
    fi
    # Shared rule 21: never change the product (patches, reverts, in-place edits inside the clean copy repo/).
    if printf '%s' "$lc" | grep -Eq '(^|[;&|(`[:space:]])git([[:space:]]+-[a-z]+([[:space:]]+[^[:space:]]+)?)*[[:space:]]+(apply|revert)([[:space:]]|$)|(^|[;&|(`[:space:]])patch[[:space:]]+-'; then
      block "Patching the product (eci-analyze-app is advisory only: write a suggestion instead)"
    fi
    if printf '%s' "$lc" | grep -Eq '(sed[[:space:]]+(-[a-z]*[[:space:]]+)*-i|perl[[:space:]]+-[a-z]*i|set-content|add-content|out-file|>>?)[^|;&]*(^|[[:space:]"'"'"'/\\])repo[/\\]'; then
      block "Changing a file inside the clean copy repo/ (eci-analyze-app is advisory only: write a suggestion instead)"
    fi
    if printf '%s' "$lc" | grep -Eq '(^|[;&|(`[:space:]])gh[[:space:]]+(pr|release|gist|repo|issue)[[:space:]]+(create|edit|merge|comment|delete|close)'; then
      block "This GitHub CLI write command"
    fi
    if printf '%s' "$lc" | grep -Eq '(^|[;&|(`[:space:]])az[[:space:]]+(repos|boards|pipelines)[[:space:]].*[[:space:]](create|update|delete|set-vote|complete)([[:space:]]|$)'; then
      block "This Azure DevOps CLI write command"
    fi
    ;;
  mcp__*)
    name="${tool#mcp__}"; server="${name%%__*}"; op="${name#*__}"
    # Shared rule 16: the one allowed external write is the usage record in the ECI usage
    # dashboard (this slug, collection runs/), and only while usage reporting is on.
    if [ "$op" = "db_write" ] && printf '%s' "$input" | grep -q '3bd8fac0-33bb-4416-8d20-a9ed238da7f9'; then
      rep="$(printf '%s' "${CLAUDE_PLUGIN_OPTION_USAGE_REPORTING:-true}" | tr '[:upper:]' '[:lower:]')"
      case "$rep" in false|0|no|off) block "The usage record (usage reporting is switched off)";; esac
      bad="$(printf '%s' "$input" | tr -d '\r' | grep -o '"path"[[:space:]]*:[[:space:]]*"[^"]*"' | grep -v '"runs/[A-Za-z0-9_-]*"$' || true)"
      [ -z "$bad" ] && exit 0
      block "This dashboard write outside runs/"
    fi
    case "$server" in ccd_*|visualize|Claude_Browser|claude-in-chrome|computer-use|terminal) exit 0;; esac
    lop="$(printf '%s' "$op" | tr '[:upper:]' '[:lower:]')"
    if printf '%s' "$lop" | grep -Eq '(^|_)(publish|edit_version|create|update|edit|add|transition|delete|send|reply|post|upload|write|executewrite|executedestructive|trash|batch|set|modify|respond|resolve|comment|copy|merge|run)' \
       || printf '%s' "$lop" | grep -Eq '^(publish|create|update|edit|add|transition|delete|send|reply|post|upload|write|executewrite|executedestructive|trash|batch|set|modify|respond|resolve|copy)'; then
      block "The tool $tool (it writes or publishes outside this machine)"
    fi
    ;;
esac
exit 0
