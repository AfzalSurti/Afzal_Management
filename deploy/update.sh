#!/usr/bin/env bash
# Puts the newest code from GitHub live. Run on the server, no sudo needed:
#   bash /var/www/afzal-mgmt/deploy/update.sh
set -euo pipefail
cd /var/www/afzal-mgmt

git pull --ff-only
npm ci --no-audit --no-fund
npm run build
npx prisma migrate deploy

# Stop our app. The service has Restart=always, so it starts again by itself.
PID=$(systemctl show -p MainPID --value afzal-mgmt)
[[ "$PID" -gt 0 ]] && kill "$PID"
sleep 6
curl -fsS -o /dev/null http://127.0.0.1:3400/login && echo "Update is live."
