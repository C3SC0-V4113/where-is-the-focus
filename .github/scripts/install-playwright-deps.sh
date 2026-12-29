#!/usr/bin/env bash
# Installs the Ubuntu packages a Playwright browser needs. The runner's first mirror sometimes
# serves them so slowly that the job runs out of time before any test starts. So the download has
# a time limit and retries, and after the first attempt the next mirrors are used. The install
# runs afterwards without a limit, because stopping dpkg can leave packages half installed.
#
# Usage: install-playwright-deps.sh <browser>
set -euo pipefail

browser=$1
attempts=3
limit=${ATTEMPT_LIMIT:-3m}
mirrors=/etc/apt/apt-mirrors.txt
download_only=$(mktemp)
echo 'APT::Get::Download-Only "true";' >"$download_only"

for ((attempt = 1; attempt <= attempts; attempt++)); do
  # As root, Playwright calls apt directly, so the time limit can stop apt too.
  if sudo env "PATH=$PATH" "APT_CONFIG=$download_only" timeout --kill-after=10s "$limit" \
    node_modules/.bin/playwright install-deps "$browser"; then
    echo "Packages for $browser downloaded. Installing them."
    exec sudo env "PATH=$PATH" node_modules/.bin/playwright install-deps "$browser"
  fi
  echo "::warning::Downloading the packages for $browser failed or passed $limit (attempt $attempt of $attempts)."

  # Drop the first mirror once, and only when the list has another one. apt keeps what it
  # already downloaded.
  if ((attempt == 1)) && [[ -f $mirrors ]] && (($(grep -c '^[^#]*://' "$mirrors") > 1)); then
    sudo sed -i '0,/^[^#]*:\/\//{/^[^#]*:\/\//d}' "$mirrors"
  fi
  # Give the stopped apt a moment to release its lock.
  sleep 5
done

echo "::error::Could not download the packages for $browser after $attempts attempts."
exit 1
