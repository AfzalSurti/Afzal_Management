#!/usr/bin/env bash
# One-time server setup. Run on the server:  sudo bash /var/www/afzal-mgmt/deploy/setup-server.sh
# It only adds new things for this app. It stops if a name is already taken by something else.
set -euo pipefail

APP_DIR=/var/www/afzal-mgmt
APP=afzal-mgmt
DOMAIN=mgmt.geoapp.in
PORT=3400
DB=afzal_mgmt
DB_PORT=5433 # PostgreSQL 17 on this server

[[ $EUID -eq 0 ]] || { echo "Please run with sudo."; exit 1; }
cd "$APP_DIR"
as_app() { sudo -u appuser -H "$@"; }
sql() { (cd /tmp && sudo -u postgres psql -p "$DB_PORT" -v ON_ERROR_STOP=1 -qtA "$@"); }

echo "1/5 Database"
# The password is read from .env, so it is never written in this public file.
DB_PASSWORD=$(as_app node -e '
  require("dotenv").config({ quiet: true });
  process.stdout.write(decodeURIComponent(new URL(process.env.DATABASE_URL).password))')
[[ -n "$DB_PASSWORD" ]] || { echo "No database password in .env"; exit 1; }
if [[ $(sql -c "SELECT 1 FROM pg_roles WHERE rolname='$DB'") != 1 ]]; then
  sql -c "CREATE ROLE $DB LOGIN"
fi
export DB_PASSWORD
(cd /tmp && sudo --preserve-env=DB_PASSWORD -u postgres psql -p "$DB_PORT" -v ON_ERROR_STOP=1 -q <<SQL
\getenv pw DB_PASSWORD
ALTER ROLE $DB PASSWORD :'pw';
SQL
)
unset DB_PASSWORD
if [[ $(sql -c "SELECT 1 FROM pg_database WHERE datname='$DB'") != 1 ]]; then
  sql -c "CREATE DATABASE $DB OWNER $DB"
fi
sql -c "REVOKE ALL ON DATABASE $DB FROM PUBLIC"

echo "2/5 Tables and first accounts"
as_app npx prisma migrate deploy
as_app npm run db:seed

echo "3/5 Background service"
UNIT=/etc/systemd/system/$APP.service
if [[ ! -e $UNIT ]] && ss -tln | grep -q ":$PORT "; then
  echo "Port $PORT is already used by another app."; exit 1
fi
cp deploy/$APP.service "$UNIT"
systemctl daemon-reload
systemctl enable --quiet $APP
systemctl restart $APP

echo "4/5 Nginx"
SITE=/etc/nginx/sites-available/$DOMAIN
if [[ ! -e $SITE ]]; then
  cp deploy/nginx.conf "$SITE"
  ln -s "$SITE" /etc/nginx/sites-enabled/$DOMAIN
  # If the check fails, remove our files so the other sites are safe.
  nginx -t || { rm -f /etc/nginx/sites-enabled/$DOMAIN "$SITE"; exit 1; }
  systemctl reload nginx
fi

echo "5/5 HTTPS"
certbot --nginx -d $DOMAIN --redirect --non-interactive

echo "DONE. Open https://$DOMAIN"
