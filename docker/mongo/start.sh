#!/usr/bin/env bash
# Starts MongoDB as a one-node replica set (transactions need one) with sign-in required.
set -euo pipefail
KEYFILE=/data/db/replica.key
if [ ! -f "$KEYFILE" ]; then
  head -c 756 /dev/urandom | base64 | tr -d '\n' > "$KEYFILE"
fi
chmod 400 "$KEYFILE"
if [ "$(id -u)" = "0" ] && id mongodb >/dev/null 2>&1 && command -v gosu >/dev/null 2>&1; then
  chown -R mongodb:mongodb /data/db
  exec gosu mongodb mongod --dbpath /data/db --replSet rs0 --bind_ip_all --keyFile "$KEYFILE"
fi
exec mongod --dbpath /data/db --replSet rs0 --bind_ip_all --keyFile "$KEYFILE"
