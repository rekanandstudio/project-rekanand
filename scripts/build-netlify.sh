#!/usr/bin/env bash
set -euo pipefail

# ==============================================================================
# Rekan& Studio — Deterministic Netlify Static Build Pipeline (Zero-Dependency)
# Default: DEPLOY_MODE=PREVIEW_FAST, CSP_MODE=REPORT_ONLY
# Override via env, e.g.:
#   DEPLOY_MODE=PRODUCTION_FINAL CSP_MODE=ENFORCING bash scripts/build-netlify.sh
# ==============================================================================

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT_DIR"

DEPLOY_MODE="${DEPLOY_MODE:-PREVIEW_FAST}"
CSP_MODE="${CSP_MODE:-REPORT_ONLY}"
DIST_DIR="$ROOT_DIR/dist"

echo "[build-netlify] DEPLOY_MODE=$DEPLOY_MODE | CSP_MODE=$CSP_MODE"

# 1. Validate mode parameters
case "$DEPLOY_MODE" in
  PREVIEW_FAST|PRODUCTION_FINAL) ;;
  *) echo "[ERROR] Invalid DEPLOY_MODE: $DEPLOY_MODE (expected PREVIEW_FAST or PRODUCTION_FINAL)" >&2; exit 1 ;;
esac

case "$CSP_MODE" in
  REPORT_ONLY) HEADER_SRC="config/_headers.report-only" ;;
  ENFORCING)   HEADER_SRC="config/_headers.enforcing" ;;
  *) echo "[ERROR] Invalid CSP_MODE: $CSP_MODE (expected REPORT_ONLY or ENFORCING)" >&2; exit 1 ;;
esac

if [[ ! -f "$HEADER_SRC" ]]; then
  echo "[ERROR] Header template not found: $HEADER_SRC" >&2
  exit 1
fi

# 2. Production Gate Guard (never publish placeholder domain or Google Drive link in PRODUCTION_FINAL)
if [[ "$DEPLOY_MODE" == "PRODUCTION_FINAL" ]]; then
  if grep -q "DOMAIN-PRODUKSI.COM" index.html robots.txt sitemap.xml; then
    echo "[NO-GO] PRODUCTION_FINAL blocked: placeholder DOMAIN-PRODUKSI.COM still present." >&2
    exit 1
  fi
  if grep -q "drive.google.com" assets/app.*.js; then
    echo "[NO-GO] PRODUCTION_FINAL blocked: drive.google.com link still present in assets/app.*.js." >&2
    exit 1
  fi
fi

# 3. Clean & recreate isolated dist/
rm -rf "$DIST_DIR"
mkdir -p "$DIST_DIR"

# 4. Copy ONLY whitelisted production artifacts
WHITELIST_FILES=(
  "index.html"
  "404.html"
  "favicon.svg"
  "apple-touch-icon.png"
  "robots.txt"
  "sitemap.xml"
)
for f in "${WHITELIST_FILES[@]}"; do
  if [[ ! -f "$f" ]]; then
    echo "[ERROR] Required production file missing: $f" >&2
    exit 1
  fi
  cp -p "$f" "$DIST_DIR/$f"
done

for d in assets media; do
  if [[ ! -d "$d" ]]; then
    echo "[ERROR] Required production directory missing: $d" >&2
    exit 1
  fi
  cp -Rp "$d" "$DIST_DIR/$d"
done

# 4b. Generate static SEO HTML pages and canonical dist/sitemap.xml
if ! command -v python3 >/dev/null 2>&1; then
  echo "[ERROR] python3 is required to generate static SEO pages." >&2
  exit 1
fi
python3 scripts/generate_static.py

# 5. Materialize dist/_headers (inject X-Robots-Tag: noindex, nofollow on /* only in PREVIEW_FAST)
if [[ "$DEPLOY_MODE" == "PREVIEW_FAST" ]]; then
  awk '
    BEGIN { inserted = 0 }
    /^\/\*$/ && !inserted {
      print $0
      print "  X-Robots-Tag: noindex, nofollow"
      inserted = 1
      next
    }
    { print $0 }
  ' "$HEADER_SRC" > "$DIST_DIR/_headers"
else
  cp -p "$HEADER_SRC" "$DIST_DIR/_headers"
fi

# 6. Verify <noscript><style> SHA-256 hash matches dist/_headers when openssl is available
if command -v openssl >/dev/null 2>&1; then
  NOSCRIPT_CSS="$(sed -n 's/.*<noscript><style>\(.*\)<\/style><\/noscript>.*/\1/p' "$DIST_DIR/index.html" | head -n 1)"
  if [[ -n "$NOSCRIPT_CSS" ]]; then
    CALC_HASH="'sha256-$(printf '%s' "$NOSCRIPT_CSS" | openssl dgst -sha256 -binary | openssl base64 -A)'"
    if ! grep -Fq "$CALC_HASH" "$DIST_DIR/_headers"; then
      echo "[ERROR] <noscript><style> hash mismatch! Expected $CALC_HASH in dist/_headers" >&2
      exit 1
    fi
    echo "[build-netlify] Verified <noscript> CSP hash: $CALC_HASH"
  fi
fi

# 7. Hard verification: non-public & forbidden files must NOT exist in dist/
FORBIDDEN_PATHS=(
  "dist/nginx.conf.example"
  "dist/netlify.toml"
  "dist/scripts"
  "dist/config"
  "dist/.git"
  "dist/.gitignore"
  "dist/_redirects"
)
for p in "${FORBIDDEN_PATHS[@]}"; do
  if [[ -e "$p" ]]; then
    echo "[ERROR] Forbidden artifact leaked into publish dir: $p" >&2
    exit 1
  fi
done

echo "[build-netlify] Build complete -> dist/ ($(du -sh "$DIST_DIR" | awk '{print $1}'))"
