#!/usr/bin/env bash
set -euo pipefail

# Helper for Google Play Console upload key verification & reset certificate generation.
# Expected Play Console SHA-1 from release 6 (1.0.5):
EXPECTED_SHA1="${EXPECTED_UPLOAD_SHA1:-AD:4E:A2:62:FD:49:EB:89:62:7D:6F:8D:82:88:44:70:C1:D8:7D:42}"

usage() {
  cat <<'EOF'
Usage:
  1) Verify an existing keystore against Play Console release 6 (1.0.5) SHA-1:
     bash scripts/verify-upload-key.sh /path/to/upload.jks [alias]

  2) Generate a brand-new upload key + PEM certificate for Play Console upload key reset:
     bash scripts/verify-upload-key.sh --generate [output-dir]

Environment variables (optional):
  EXPECTED_UPLOAD_SHA1   Override the expected SHA-1 fingerprint to compare against.
  ANDROID_KEYSTORE_PASSWORD  Pass store password non-interactively when checking a keystore.
  ANDROID_KEY_ALIAS      Override key alias (default when generating: upload).
EOF
}

if ! command -v keytool >/dev/null 2>&1; then
  echo "ERROR: 'keytool' not found. Install Java 17 (JDK) and try again." >&2
  exit 1
fi

if [ $# -lt 1 ] || [ "$1" = "-h" ] || [ "$1" = "--help" ]; then
  usage
  exit 0
fi

if [ "$1" = "--generate" ]; then
  OUT_DIR="${2:-./keystore-out}"
  ALIAS="${ANDROID_KEY_ALIAS:-upload}"
  KEYSTORE_FILE="${OUT_DIR}/knowiq-upload-key.jks"
  CERT_PEM="${OUT_DIR}/upload_certificate.pem"
  mkdir -p "$OUT_DIR"

  if [ -f "$KEYSTORE_FILE" ]; then
    echo "ERROR: ${KEYSTORE_FILE} already exists. Refusing to overwrite an existing keystore!" >&2
    exit 1
  fi

  echo "==> Generating a new 2048-bit RSA upload keystore (alias: ${ALIAS})..."
  keytool -genkeypair -v \
    -keystore "$KEYSTORE_FILE" \
    -alias "$ALIAS" \
    -keyalg RSA \
    -keysize 2048 \
    -validity 10000

  echo "==> Exporting public PEM certificate for Google Play Console upload key reset..."
  keytool -export -rfc \
    -keystore "$KEYSTORE_FILE" \
    -alias "$ALIAS" \
    -file "$CERT_PEM"

  NEW_SHA1="$(keytool -list -v -keystore "$KEYSTORE_FILE" -alias "$ALIAS" | awk -F'SHA1: ' '/SHA1:/{print $2; exit}' | tr -d '[:space:]')"

  echo ""
  echo "DONE! Keep ${KEYSTORE_FILE} and its password backed up safely (NEVER commit to git)."
  echo "  New upload key SHA-1: ${NEW_SHA1}"
  echo "  Reset certificate:    ${CERT_PEM}"
  echo ""
  echo "Next steps in Google Play Console:"
  echo "  1. Open Play Console -> your KnowIQ app -> App integrity -> App signing."
  echo "  2. Click 'Request upload key reset' -> 'I lost my upload key'."
  echo "  3. Upload ${CERT_PEM} and submit."
  echo "  4. Once approved (usually within 48h), run 'npm run build:aab' with your new keystore env vars."
  exit 0
fi

KEYSTORE_PATH="$1"
ALIAS="${2:-${ANDROID_KEY_ALIAS:-}}"

if [ ! -f "$KEYSTORE_PATH" ]; then
  echo "ERROR: Keystore file not found: ${KEYSTORE_PATH}" >&2
  exit 1
fi

KEYTOOL_ARGS=(-list -v -keystore "$KEYSTORE_PATH")
if [ -n "$ALIAS" ]; then
  KEYTOOL_ARGS+=(-alias "$ALIAS")
fi
if [ -n "${ANDROID_KEYSTORE_PASSWORD:-}" ]; then
  KEYTOOL_ARGS+=(-storepass "$ANDROID_KEYSTORE_PASSWORD")
fi

ACTUAL_SHA1="$(keytool "${KEYTOOL_ARGS[@]}" | awk -F'SHA1: ' '/SHA1:/{print $2; exit}' | tr -d '[:space:]' | tr '[:lower:]' '[:upper:]')"
CLEAN_EXPECTED="$(echo "$EXPECTED_SHA1" | tr -d '[:space:]' | tr '[:lower:]' '[:upper:]')"

echo "Expected SHA-1: ${CLEAN_EXPECTED}"
echo "Found    SHA-1: ${ACTUAL_SHA1:-<none>}"

if [ -n "$ACTUAL_SHA1" ] && [ "$ACTUAL_SHA1" = "$CLEAN_EXPECTED" ]; then
  echo "MATCH! This keystore matches the Play Console upload key from release 6 (1.0.5)."
  exit 0
else
  echo "MISMATCH! This keystore does NOT match ${CLEAN_EXPECTED}." >&2
  exit 2
fi
