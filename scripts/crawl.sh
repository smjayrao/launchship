#!/usr/bin/env bash
#
# Mirror the live launchship.com site into ./public so it can be served from
# Cloudflare Workers Static Assets.
#
# REQUIREMENTS:
#   - This must run in an environment whose network policy ALLOWS launchship.com
#     (the default Claude Code web sandbox blocks it). See README.md.
#   - wget must be installed.
#
# Usage:
#   bash scripts/crawl.sh [URL]
#   (defaults to https://launchship.com/)
#
set -euo pipefail

SITE_URL="${1:-https://launchship.com/}"
OUT_DIR="public"

echo "Crawling ${SITE_URL} -> ${OUT_DIR}/ ..."

# Preflight: fail early with a clear message if the host is blocked/unreachable.
if ! curl -sfI --max-time 20 "${SITE_URL}" >/dev/null 2>&1; then
  echo "ERROR: cannot reach ${SITE_URL}." >&2
  echo "If you see 'host_not_allowed', this environment's network policy is" >&2
  echo "blocking the domain. Create/edit a web environment that allows it." >&2
  exit 1
fi

mkdir -p "${OUT_DIR}"

# --mirror              : recursive, timestamping, infinite depth
# --convert-links       : rewrite links to work locally / on the new host
# --adjust-extension    : save text/html as .html
# --page-requisites     : also grab CSS/JS/images needed to render pages
# --no-parent           : don't ascend above the start path
# --no-host-directories : don't create a launchship.com/ wrapper dir
# --restrict-file-names : keep filenames filesystem-safe
# -e robots=off         : ignore robots.txt (mirroring your own site)
wget \
  --mirror \
  --convert-links \
  --adjust-extension \
  --page-requisites \
  --no-parent \
  --no-host-directories \
  --restrict-file-names=windows \
  --user-agent="Mozilla/5.0 (launchship-migration crawler)" \
  -e robots=off \
  --directory-prefix="${OUT_DIR}" \
  "${SITE_URL}"

echo
echo "Done. Review ${OUT_DIR}/ — check that index.html and assets are present,"
echo "then run 'npm run dev' to preview and 'npm run deploy' to publish."
