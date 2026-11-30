#!/bin/sh
# Fails when a staged text file is too large for an agent to read in one go.
# Tokens are estimated as bytes / 4, a rough rule of thumb for code and English.
# Reads sizes from the index, so it checks what is committed, not the working tree.

max_tokens=5500
max_bytes=$((max_tokens * 4))

oversized=$(
  git diff --cached --no-renames --diff-filter=AM --raw --no-abbrev |
    awk -F'\t' '{ split($1, meta, " "); print meta[4] " " $2 }' |
    git cat-file --batch-check='%(objectsize) %(rest)' |
    awk -v max="$max_bytes" '$1 > max { print }'
)

failed=0
while read -r bytes path; do
  [ -z "$path" ] && continue
  case "$path" in
    # Generated or vendored: nobody edits these by hand, so their size isn't ours to fix.
    pnpm-lock.yaml | apps/website/migrations/meta/* | .agents/* | .claude/skills/*) continue ;;
    # GitHub reads a workflow as one file, so it cannot be split.
    .github/workflows/*) continue ;;
  esac
  # numstat prints "-" for binary files, which agents don't read as text.
  git diff --cached --numstat -- "$path" | grep -q '^-' && continue
  echo "$path: ~$((bytes / 4)) tokens (limit $max_tokens). Split it into smaller files." >&2
  failed=1
done <<EOF
$oversized
EOF

exit $failed
