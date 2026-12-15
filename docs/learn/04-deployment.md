# Lesson 4: Putting the app on a server

After this lesson you can say what each part of the server does and put a new version live.

## 1. The path of a visit

1. You open `https://mgmt.geoapp.in`.
2. **DNS** turns the name into the server's address. This is the `A` record you added.
3. **Nginx** receives the visit on port 443 and looks at the name.
4. Nginx passes it to our app on `127.0.0.1:3400`. `127.0.0.1` means "only from this same machine", so nobody can skip Nginx.
5. Our app asks PostgreSQL and sends the page back.

One server can hold many websites because Nginx sends each name to a different port.

## 2. The files in `deploy/`

| File | Job |
|---|---|
| `setup-server.sh` | First-time setup; you run it with `sudo` |
| `afzal-mgmt.service` | Tells **systemd** to run our app, restart it after a crash, and start it after a reboot |
| `nginx.conf` | Sends `mgmt.geoapp.in` to port 3400 |
| `update.sh` | Puts new code live |

**Certbot** gets a free HTTPS certificate, so passwords are encrypted on the way.

## 3. Why `sudo`?

Our app runs as the normal user `appuser`. Changing Nginx, services or database users affects the whole server, so Linux asks for the administrator password. Daily updates don't need it.

## 4. Putting a new version live

1. Push the code to GitHub.
2. On the server, run `bash /var/www/afzal-mgmt/deploy/update.sh`.

It downloads the code, installs libraries, builds, updates the tables and restarts the app. Visitors may see errors for a few seconds.

## 5. If something breaks

| Command on the server | Shows |
|---|---|
| `systemctl status afzal-mgmt` | Is the app running? |
| `sudo journalctl -u afzal-mgmt -n 50` | The app's last 50 log lines |
| `sudo nginx -t` | Is the Nginx configuration valid? |
