#!/usr/bin/env bash
# Installs the Ubuntu packages a Playwright browser needs. The runner's default mirror sometimes
# serves them so slowly that the job runs out of time before any test starts. Each attempt has a
# time limit, and after the first one the other mirrors are used. apt keeps what it downloaded.
#
# Usage: install-playwright-deps.sh <browser>
set -euo pipefail

browser=$1
attempts=3
limit=${ATTEMPT_LIMIT:-3m}
mirrors=${APT_MIRRORS_FILE:-/etc/apt/apt-mirrors.txt}

# An apt that was just stopped can hold its lock a little longer, so the next one waits for it.
echo 'DPkg::Lock::Timeout "60";' | sudo tee /etc/apt/apt.conf.d/99-lock-timeout >/dev/null

for ((attempt = 1; attempt <= attempts; attempt++)); do
  # As root, Playwright calls apt directly, so the time limit can stop apt too.
  if sudo env "PATH=$PATH" timeout --kill-after=10s "$limit" \
    node_modules/.bin/playwright install-deps "$browser"; then
    exit 0
  fi
  echo "::warning::Installing the packages for $browser failed or passed $limit (attempt $attempt of $attempts)."

  sleep 5
  # Finish anything dpkg left half installed. If this fails, the next attempt reports why.
  sudo dpkg --configure -a || true
  # Drop the default mirror, but only when the list has another one.
  if [[ -f $mirrors ]] && grep -v 'azure\.archive\.ubuntu\.com' "$mirrors" | grep -q '://'; then
    sudo sed -i '/azure\.archive\.ubuntu\.com/d' "$mirrors"
  fi
done

echo "::error::Could not install the packages for $browser after $attempts attempts."
exit 1
