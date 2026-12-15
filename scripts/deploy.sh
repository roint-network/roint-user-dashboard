#!/bin/sh
# Production deploy from Woodpecker CI (runs on the ROInt server itself): uploads the built
# checkout as a new release and activates it. The deploy key may only do this (the server's
# ci-gate); `activate` health-checks the release and rolls back if it doesn't come up.
# Usage: scripts/deploy.sh user|admin   (needs SSH_KEY and CI_COMMIT_SHA).
set -eu
APP="$1"

apt-get update -qq && apt-get install -y -qq rsync >/dev/null

install -m 700 -d "$HOME/.ssh"
printf '%s\n' "$SSH_KEY" > "$HOME/.ssh/deploy" && chmod 600 "$HOME/.ssh/deploy"
echo "roint-network ssh-ed25519 AAAAC3NzaC1lZDI1NTE5AAAAICo0YDzea/KZBU8zMvMEe9bXrUvOaM490F0v/eSYXbFV" > "$HOME/.ssh/known_hosts"

# The build container's default gateway is the server.
set -- $(awk '$2 == "00000000" { print $3; exit }' /proc/net/route | sed -E 's/(..)(..)(..)(..)/0x\4 0x\3 0x\2 0x\1/')
HOST="$(printf '%d.%d.%d.%d' "$@")"
SSH="ssh -i $HOME/.ssh/deploy -o IdentitiesOnly=yes -o HostKeyAlias=roint-network"

RELEASE="$(date -u +%Y%m%d%H%M%S)-$CI_COMMIT_SHA"
# Unchanged files are hard-linked to the live release: fast uploads, little disk.
LIVE="$($SSH "app@$HOST" "current $APP")"
rsync -a --info=stats1 -e "$SSH" \
  --exclude .git --exclude .next/cache --exclude '.env*' --exclude .simulator --exclude server.log \
  ${LIVE:+--link-dest=/$APP/releases/$LIVE/} ./ "app@$HOST:$APP/releases/$RELEASE/"

$SSH "app@$HOST" "activate $APP $RELEASE"
