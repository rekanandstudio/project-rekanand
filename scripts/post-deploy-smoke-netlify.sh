#!/usr/bin/env bash
set -euo pipefail

# ==============================================================================
# Rekan& Studio — Post-Deploy Netlify Smoke Test
# Usage: ./scripts/post-deploy-smoke-netlify.sh https://your-site.netlify.app
# Exit code 0 ONLY if 100% of checks PASS.
# ==============================================================================

if [[ $# -lt 1 || -z "${1:-}" ]]; then
  echo "Usage: $0 <BASE_URL>  (example: $0 https://example.netlify.app)" >&2
  exit 2
fi

BASE_URL="${1%/}"
PASS_COUNT=0
FAIL_COUNT=0

pass() {
  PASS_COUNT=$((PASS_COUNT + 1))
  printf "[PASS] %s\n" "$1"
}

fail() {
  FAIL_COUNT=$((FAIL_COUNT + 1))
  printf "[FAIL] %s\n" "$1" >&2
}

fetch_headers() {
  curl -sS -D - -o /dev/null --max-time 20 "$1" | tr -d '\r'
}

http_status_from_headers() {
  awk 'toupper($1) ~ /^HTTP\// { code = $2 } END { print code }' <<< "$1"
}

header_values() {
  local headers="$1"
  local name="$2"
  awk -F': *' -v k="$(printf '%s' "$name" | tr '[:upper:]' '[:lower:]')" '
    tolower($1) == k { sub(/^[^:]+:[ \t]*/, ""); print }
  ' <<< "$headers"
}

check_single_cache_control() {
  local path="$1"
  local must_contain="$2"
  local must_not_contain="$3"
  local hdrs status cc_lines cc_count cc_val
  hdrs="$(fetch_headers "${BASE_URL}${path}")"
  status="$(http_status_from_headers "$hdrs")"
  cc_lines="$(header_values "$hdrs" "cache-control")"
  cc_count="$(printf '%s\n' "$cc_lines" | sed '/^$/d' | wc -l | tr -d ' ')"
  cc_val="$(printf '%s' "$cc_lines" | tr '\n' ' ' | sed 's/ *$//')"

  if [[ "$status" != "200" ]]; then
    fail "$path expected HTTP 200, got $status"
    return
  fi
  if [[ "$cc_count" -ne 1 ]]; then
    fail "$path expected exactly 1 Cache-Control header, got $cc_count ($cc_val)"
    return
  fi
  if ! grep -qi "$must_contain" <<< "$cc_val"; then
    fail "$path Cache-Control missing '$must_contain' (got: $cc_val)"
    return
  fi
  if [[ -n "$must_not_contain" ]] && grep -qi "$must_not_contain" <<< "$cc_val"; then
    fail "$path Cache-Control has conflicting token '$must_not_contain' (got: $cc_val)"
    return
  fi
  pass "$path HTTP 200 & single Cache-Control ($cc_val)"
}

echo "=== Rekan& Netlify Post-Deploy Smoke Test: $BASE_URL ==="

# 1. Root page HTTP 200 + discover hashed CSS/JS paths
ROOT_HDRS="$(fetch_headers "${BASE_URL}/")"
ROOT_STATUS="$(http_status_from_headers "$ROOT_HDRS")"
if [[ "$ROOT_STATUS" == "200" ]]; then
  pass "GET / -> HTTP 200"
else
  fail "GET / -> expected HTTP 200, got ${ROOT_STATUS:-NONE}"
fi

ROOT_BODY="$(curl -sS --max-time 20 "${BASE_URL}/")"
CSS_PATH="$(grep -oE 'assets/app\.[0-9a-f]{8}\.css' <<< "$ROOT_BODY" | head -n 1 || true)"
JS_PATH="$(grep -oE 'assets/app\.[0-9a-f]{8}\.js' <<< "$ROOT_BODY" | head -n 1 || true)"

if [[ -n "$CSS_PATH" && -n "$JS_PATH" ]]; then
  pass "Discovered hashed assets in live HTML: /$CSS_PATH & /$JS_PATH"
else
  fail "Could not discover hashed assets/app.<hash>.{css,js} in GET / HTML"
fi

# 2. HTTP 404 verification (true 404 status + branded 404.html content, zero SPA 200 rewrite)
TMP_404_BODY="$(mktemp)"
trap 'rm -f "$TMP_404_BODY"' EXIT
STATUS_404="$(curl -sS -o "$TMP_404_BODY" -w "%{http_code}" --max-time 20 "${BASE_URL}/jalur-tidak-ada-404")"
if [[ "$STATUS_404" == "404" ]] && grep -qiE "HALAMAN TIDAK DITEMUKAN|ERROR 404" "$TMP_404_BODY"; then
  pass "GET /jalur-tidak-ada-404 -> HTTP 404 with branded 404.html body"
else
  fail "GET /jalur-tidak-ada-404 -> expected HTTP 404 + 404.html body, got HTTP $STATUS_404"
fi

# 3. Negative leak tests (forbidden config/repo files must return HTTP 404)
for leak_path in "/nginx.conf.example" "/netlify.toml" "/.git/HEAD" "/scripts/build-netlify.sh"; do
  leak_code="$(curl -sS -o /dev/null -w "%{http_code}" --max-time 20 "${BASE_URL}${leak_path}")"
  if [[ "$leak_code" == "404" ]]; then
    pass "Leak guard $leak_path -> HTTP 404"
  else
    fail "Leak guard $leak_path -> expected HTTP 404, got HTTP $leak_code"
  fi
done

# 4. All 6 Security Headers active on /
HSTS_VAL="$(header_values "$ROOT_HDRS" "strict-transport-security")"
[[ -n "$HSTS_VAL" ]] && pass "Header Strict-Transport-Security present ($HSTS_VAL)" || fail "Missing Strict-Transport-Security"

CSP_ENF="$(header_values "$ROOT_HDRS" "content-security-policy")"
CSP_RO="$(header_values "$ROOT_HDRS" "content-security-policy-report-only")"
if [[ -n "$CSP_ENF" ]]; then
  pass "Header Content-Security-Policy (ENFORCING) active"
elif [[ -n "$CSP_RO" ]]; then
  pass "Header Content-Security-Policy-Report-Only (REPORT_ONLY) active"
else
  fail "Missing Content-Security-Policy / Content-Security-Policy-Report-Only"
fi

XCTO_VAL="$(header_values "$ROOT_HDRS" "x-content-type-options")"
grep -qi "nosniff" <<< "$XCTO_VAL" && pass "Header X-Content-Type-Options: nosniff" || fail "Missing/invalid X-Content-Type-Options ($XCTO_VAL)"

XFO_VAL="$(header_values "$ROOT_HDRS" "x-frame-options")"
grep -qi "deny" <<< "$XFO_VAL" && pass "Header X-Frame-Options: DENY" || fail "Missing/invalid X-Frame-Options ($XFO_VAL)"

REF_VAL="$(header_values "$ROOT_HDRS" "referrer-policy")"
[[ -n "$REF_VAL" ]] && pass "Header Referrer-Policy present ($REF_VAL)" || fail "Missing Referrer-Policy"

PERM_VAL="$(header_values "$ROOT_HDRS" "permissions-policy")"
[[ -n "$PERM_VAL" ]] && pass "Header Permissions-Policy present" || fail "Missing Permissions-Policy"

ROBOTS_HDR="$(header_values "$ROOT_HDRS" "x-robots-tag")"
if [[ -n "$ROBOTS_HDR" ]]; then
  printf "[INFO] X-Robots-Tag active on /: %s (expected in PREVIEW_FAST)\n" "$ROBOTS_HDR"
fi

# 5. Single, non-conflicting Cache-Control headers
check_single_cache_control "/" "must-revalidate" "immutable"
[[ -n "$CSS_PATH" ]] && check_single_cache_control "/${CSS_PATH}" "immutable" "must-revalidate"
[[ -n "$JS_PATH" ]]  && check_single_cache_control "/${JS_PATH}"  "immutable" "must-revalidate"
check_single_cache_control "/media/hero_poster.v2.webp" "immutable" "must-revalidate"

# 6. Hero videos: HTTP 200/206 + accept-ranges: bytes
for vid in "/media/hero_showreel.v2.mp4" "/media/hero_showreel.v2.webm"; do
  vid_hdrs="$(curl -sS -D - -o /dev/null -r 0-1023 --max-time 20 "${BASE_URL}${vid}" | tr -d '\r')"
  vid_code="$(http_status_from_headers "$vid_hdrs")"
  ar_val="$(header_values "$vid_hdrs" "accept-ranges")"
  if [[ "$vid_code" == "200" || "$vid_code" == "206" ]] && grep -qi "bytes" <<< "$ar_val"; then
    pass "Video $vid -> HTTP $vid_code & accept-ranges: $ar_val"
  else
    fail "Video $vid -> expected HTTP 200/206 + accept-ranges: bytes, got HTTP $vid_code (accept-ranges: $ar_val)"
  fi
done

# 7. Root metadata assets: HTTP 200 + valid Content-Type
check_ct() {
  local path="$1"
  local expected_ct="$2"
  local hdrs code ct
  hdrs="$(fetch_headers "${BASE_URL}${path}")"
  code="$(http_status_from_headers "$hdrs")"
  ct="$(header_values "$hdrs" "content-type")"
  if [[ "$code" == "200" ]] && grep -qi "$expected_ct" <<< "$ct"; then
    pass "$path -> HTTP 200 & Content-Type ($ct)"
  else
    fail "$path -> expected HTTP 200 + '$expected_ct', got HTTP $code (Content-Type: $ct)"
  fi
}

check_ct "/favicon.svg" "image/svg+xml"
check_ct "/robots.txt"  "text/plain"
check_ct "/sitemap.xml" "xml"

# 8. All 14 canonical static routes: HTTP 200 + self-referencing canonical tag
CANONICAL_ROUTES=(
  "/"
  "/about/"
  "/services/"
  "/works/"
  "/contact/"
  "/works/simpeda-xxxv/"
  "/works/simpeda-xxxvi/"
  "/works/four-points/"
  "/works/2d-safety-induction/"
  "/works/langkah-kedua/"
  "/works/andai-ibu/"
  "/works/sabda-mofy/"
  "/works/mak-abe-lowbat/"
  "/works/ars-harmonia/"
)
SITE_ORIGIN="https://rekanand.id"
TMP_ROUTE_BODY="$(mktemp)"
trap 'rm -f "$TMP_404_BODY" "$TMP_ROUTE_BODY"' EXIT

for route in "${CANONICAL_ROUTES[@]}"; do
  r_code="$(curl -sS -o "$TMP_ROUTE_BODY" -w "%{http_code}" --max-time 20 "${BASE_URL}${route}")"
  expected_canon="<link rel=\"canonical\" href=\"${SITE_ORIGIN}${route}\">"
  if [[ "$r_code" == "200" ]] && grep -Fq "$expected_canon" "$TMP_ROUTE_BODY"; then
    pass "Canonical route ${route} -> HTTP 200 & canonical OK"
  else
    fail "Canonical route ${route} -> expected HTTP 200 + ${expected_canon}, got HTTP ${r_code}"
  fi
done

# 9. All 6 legacy slug redirects: HTTP 301 + Location pointing to new slug (no -L)
LEGACY_REDIRECTS=(
  "/works/garuda-yamato|/works/2d-safety-induction/"
  "/works/garuda-yamato/|/works/2d-safety-induction/"
  "/works/yamaha-gear|/works/mak-abe-lowbat/"
  "/works/yamaha-gear/|/works/mak-abe-lowbat/"
  "/works/pertamina-csr|/works/ars-harmonia/"
  "/works/pertamina-csr/|/works/ars-harmonia/"
)
for pair in "${LEGACY_REDIRECTS[@]}"; do
  src="${pair%%|*}"
  dst="${pair##*|}"
  red_hdrs="$(fetch_headers "${BASE_URL}${src}")"
  red_code="$(http_status_from_headers "$red_hdrs")"
  red_loc="$(header_values "$red_hdrs" "location" | head -n 1)"
  if [[ "$red_code" == "301" ]] && [[ "$red_loc" == "$dst" || "$red_loc" == "${SITE_ORIGIN}${dst}" ]]; then
    pass "Redirect ${src} -> HTTP 301 (Location: ${red_loc})"
  else
    fail "Redirect ${src} -> expected HTTP 301 to ${dst}, got HTTP ${red_code} (Location: ${red_loc:-NONE})"
  fi
done

# 10. Additional invalid route check: HTTP 404
INVALID_CODE="$(curl -sS -o /dev/null -w "%{http_code}" --max-time 20 "${BASE_URL}/halaman-tidak-ditemukan-404-smoke")"
if [[ "$INVALID_CODE" == "404" ]]; then
  pass "GET /halaman-tidak-ditemukan-404-smoke -> HTTP 404"
else
  fail "GET /halaman-tidak-ditemukan-404-smoke -> expected HTTP 404, got HTTP ${INVALID_CODE}"
fi

echo "================================================================="
echo "Smoke Test Result: PASS=$PASS_COUNT | FAIL=$FAIL_COUNT"
echo "================================================================="
[[ "$FAIL_COUNT" -eq 0 ]]
