# Baadshah Restaurant Operations

A light-mode, mobile- and desktop-friendly restaurant operations app for Baadshah Casino. It includes separate admin, captain/waiter, and kitchen dashboards. Guest, menu, order, and activity data are shared through the included password-protected Node.js server with SQLite storage. Food and drinks have no prices and remain complimentary.

## Requirements

- Node.js 22.13 or newer (uses the built-in `node:sqlite` module)
- HTTPS for production and PWA installation

## Local development without sign-in

To open and edit the app on this PC without staff credentials, run this from PowerShell in the project folder:

```powershell
powershell.exe -NoProfile -ExecutionPolicy Bypass -File .\start-local-dev.ps1
```

Open the URL printed in PowerShell (normally `http://localhost:8080`; if that port is in use, the script selects an available port from 8081–8090). This mode grants administrator access and is restricted to loopback; do not expose it through the LAN, a reverse proxy, or the internet. It uses the default restaurant database, so changes are saved there.

For LAN hosting, use `.\start-lan-server.ps1` instead. That script disables local development mode, and staff must sign in with administrator-assigned IDs and passwords.

## Start the server on Windows

Open PowerShell in this folder:

```powershell
npm.cmd test
$env:ADMIN_SETUP_KEY = [guid]::NewGuid().ToString('N') + [guid]::NewGuid().ToString('N') + [guid]::NewGuid().ToString('N')
Write-Host "One-time setup key: $env:ADMIN_SETUP_KEY"
npm.cmd start
```

Open `http://localhost:8080`. On first launch, enter the one-time setup key and your manually assigned numeric administrator ID (1–32 digits). The key must remain secret and be at least 32 characters. After creating the administrator, stop the server with Ctrl+C, remove the setup key, and restart:

```powershell
Remove-Item Env:ADMIN_SETUP_KEY
npm.cmd start
```

The default SQLite database is `%USERPROFILE%\.baadshah-restaurant\restaurant.sqlite`. To select another location before starting:

```powershell
$env:DATABASE_PATH = 'D:\BaadshahData\restaurant.sqlite'
```

Keep the database on a protected, backed-up disk. Stop the server before making a manual database backup.

## Offline access on the company LAN

The company PC can host the shared server without internet access. Keep it powered on and connected to the company’s private Wi-Fi/LAN. Other PCs and phones must be connected to that same local network.

On the server PC, open PowerShell in this folder and start the LAN server:

```powershell
powershell.exe -NoProfile -ExecutionPolicy Bypass -File .\start-lan-server.ps1
```

Keep the PowerShell window open. The script listens on port 8080 by default (or the value of `PORT` if set) and prints a one-time administrator setup key. Enter that key when creating the first administrator; it is only needed if the setup screen asks for it. The shared SQLite database is stored under the Windows account running the server, at `%USERPROFILE%\.baadshah-restaurant\restaurant.sqlite`.

Find the server PC’s local IPv4 address with `ipconfig`. On each staff device connected to the same LAN, open `http://<server-PC-IPv4>:8080` in a browser, replacing the placeholder with that address. If you set a custom `PORT`, use that port in the URL and firewall rule. If the address changes, staff must use the new one; reserve a fixed local address for the server PC if your network supports it.

If Windows Firewall blocks connections, an administrator can allow the app only from the local subnet on the Private network profile:

```powershell
New-NetFirewallRule -DisplayName 'Baadshah Restaurant LAN' -Direction Inbound -Action Allow -Protocol TCP -LocalPort 8080 -Profile Private -RemoteAddress LocalSubnet
```

Use this only on a trusted company LAN. LAN mode uses HTTP, which does not encrypt traffic. Do not create router port-forwarding rules or expose this server to the public internet. The responsive app works in a mobile browser; installing it as a PWA requires HTTPS. Authenticated API responses are not cached by the service worker, so devices need a connection to the company LAN to use shared data. Table names and built-in layout choices are shared; uploaded table images are stored per browser and are not synchronized between devices.

For internet-facing hosting, deploy behind an HTTPS reverse proxy, keep the Node server bound to localhost, and configure the proxy to set `X-Forwarded-Host` and `X-Forwarded-Proto` correctly.

## Staff access

- **Admin:** use the Admin Dashboard and open the captain or kitchen dashboards for full operational access; manage staff accounts, guest IDs, orders, tables, and menu items.
- **Captain / Waiter:** use restaurant operations to add guest IDs, select returning guests, create orders, serve ready orders, and cancel active orders. Guest and order history is shared.
- **Kitchen staff:** use the kitchen dashboard only and record cooking progress.

Staff IDs are manually assigned numeric values such as `7`, `101`, or `456`. Leading zeros are preserved. Admins create and manage these IDs in **Admin Dashboard → Staff accounts**. Existing legacy IDs can be changed there; changing an ID revokes its sessions, so that person must sign in again with the new number. Passwords can be short (1–128 characters) to support assigned short codes; they are stored as salted scrypt hashes. Sessions expire after 12 hours and are revoked when an account is disabled, its ID changes, or its password is reset. Avoid shared accounts and sign out on shared devices.

The included server writes shared state and staff accounts to its SQLite database. In LAN mode, all staff devices use the company PC as the shared server; no external server or internet connection is required.

## Included features

- Shared guest-name/ID history, with guests selectable for multiple orders and separate guest groups at the same table.
- Shared occupied/available tables, complimentary orders, kitchen progress, and activity updates, synchronized across signed-in clients.
- Captain-side order cancellation with cancellation history retained.
- Editable menu items with availability, food/drink categories, and PNG uploads. Items referenced by order history are retained when unavailable.
- Water, soft drinks, Red Bull, and alcoholic drinks; alcohol orders require age verification.
- Editable displayed table numbers and names, built-in table shapes, plus custom PNG, JPG, WebP, GIF, or AVIF layout uploads stored locally in the browser. The internal table ID stays fixed to preserve order history.
- Responsive desktop/mobile layout, installable PWA shell, and 24/7 service display with no fixed restaurant hours.
- Synthetic starter records for demonstration; an administrator can restore them with **Settings → Reset sample service data**.

## Tests

Run the backend tests with:

```powershell
npm.cmd test
```
