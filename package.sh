#!/usr/bin/env bash
set -euo pipefail

# Package the paprika skill for deployment.
# Produces skill.zip containing only what's needed to run:
#   dist/        — pre-compiled JS (zero runtime deps)
#   SKILL.md     — nanobot skill definition
#   package.json — minimal, just for "type": "module"

SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
cd "$SCRIPT_DIR"

OUTFILE="$SCRIPT_DIR/skill.zip"

# Build fresh dist if source is newer
if [ -f src/cli/load-recipes.ts ]; then
  SRC_NEWEST=$(find src -name '*.ts' -newer dist/cli/load-recipes.js 2>/dev/null | head -1)
  if [ -n "$SRC_NEWEST" ]; then
    echo "Source changed, rebuilding dist/..."
    npx tsc
  fi
fi

# Create minimal package.json (strip dev stuff)
TMPDIR=$(mktemp -d)
trap 'rm -rf "$TMPDIR"' EXIT

node -e '
  const pkg = JSON.parse(require("fs").readFileSync("package.json", "utf8"));
  const minimal = {
    name: pkg.name,
    version: pkg.version,
    private: true,
    type: "module",
    engines: pkg.engines
  };
  process.stdout.write(JSON.stringify(minimal, null, 2) + "\n");
' > "$TMPDIR/package.json"

rm -f "$OUTFILE"
zip -r "$OUTFILE" dist/ SKILL.md -x '*.d.ts' '*.js.map' > /dev/null
cd "$TMPDIR" && zip "$OUTFILE" package.json > /dev/null

SIZE=$(du -h "$OUTFILE" | cut -f1 | xargs)
echo "Packaged: $OUTFILE ($SIZE)"
echo "Contents:"
unzip -l "$OUTFILE" | awk 'NR>3 && NF==4 && $1 ~ /^[0-9]/ {print "  " $4}'
