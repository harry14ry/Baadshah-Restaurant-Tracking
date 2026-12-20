# Chaudhary Restaurant Operations

A light-mode, mobile- and desktop-friendly restaurant operations app for Chaudhary Restaurant. It includes admin, captain/waiter, and kitchen dashboards. Use browser-only mode on one PC with data saved in that browser, or optionally run the password-protected Node.js server for shared, multi-device operation. Food and drinks have no prices and remain complimentary.

## Requirements

- A modern browser for browser-only use
- Node.js 22.13 or newer only when running the optional shared server
- HTTPS for production and PWA installation

## Open without a server

Double-click `open-browser-only.cmd`, or open `index.html` directly in your browser. The app opens with local administrator access; no server, setup key, or staff login is used.

Restaurant data is saved only in the current browser on this PC. It is not shared with other devices, and clearing the browser's site data can erase it. Staff accounts and sign-in are unavailable in browser-only mode. Browser-only data does not transfer automatically to the server database. To use shared data and staff passwords, run the optional server below.

## Optional shared server on Windows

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

The existing SQLite database remains at `%USERPROFILE%\.baadshah-restaurant\restaurant.sqlite` so the rebrand keeps using your saved accounts and restaurant data. To select another location before starting:

```powershell
$env:DATABASE_PATH = 'D:\ChaudharyData\restaurant.sqlite'
```

Keep the database on a protected, backed-up disk. Stop the server before making a manual database backup.

## Offline access on the company LAN

The company PC can host the shared server without internet access. Keep it powered on and connected to the company’s private Wi-Fi/LAN. Other PCs and phones must be connected to that same local network.

On the server PC, open PowerShell in this folder and start the LAN server:

```powershell
powershell.exe -NoProfile -ExecutionPolicy Bypass -File .\start-lan-server.ps1
```

Keep the PowerShell window open. The script listens on port 8080 by default (or the value of `PORT` if set) and prints a one-time administrator setup key. Enter that key when creating the first administrator; it is only needed if the setup screen asks for it. The shared SQLite database is stored under the Windows account running the server, at `%USERPROFILE%\.baadshah-restaurant\restaurant.sqlite` to preserve existing data.

Find the server PC’s local IPv4 address with `ipconfig`. On each staff device connected to the same LAN, open `http://<server-PC-IPv4>:8080` in a browser, replacing the placeholder with that address. If you set a custom `PORT`, use that port in the URL and firewall rule. If the address changes, staff must use the new one; reserve a fixed local address for the server PC if your network supports it.

If Windows Firewall blocks connections, an administrator can allow the app only from the local subnet on the Private network profile:

```powershell
New-NetFirewallRule -DisplayName 'Chaudhary Restaurant LAN' -Direction Inbound -Action Allow -Protocol TCP -LocalPort 8080 -Profile Private -RemoteAddress LocalSubnet
```

Use this only on a trusted company LAN. LAN mode uses HTTP, which does not encrypt traffic. Do not create router port-forwarding rules or expose this server to the public internet. The responsive app works in a mobile browser; installing it as a PWA requires HTTPS. Authenticated API responses are not cached by the service worker, so devices need a connection to the company LAN to use shared data. Table names and built-in layout choices are shared; uploaded table images are stored per browser and are not synchronized between devices.

For internet-facing hosting, deploy behind an HTTPS reverse proxy, keep the Node server bound to localhost, and configure the proxy to set `X-Forwarded-Host` and `X-Forwarded-Proto` correctly.

## Staff access

- **Admin:** use the Admin Dashboard and open the captain or kitchen dashboards for full operational access; manage staff accounts, guest names and IDs, orders, tables, and menu items. Renaming a guest ID updates that guest's saved order history. Add tables from **Floor & Tables** and save table details there. Deleting a table also permanently deletes its associated orders.
- **Captain / Waiter:** use restaurant operations to add guest IDs, edit guest names, select returning guests, create orders, serve ready orders, and cancel active orders from the separate cancellation panel. Only administrators can rename existing guest IDs. Table details are read-only, and captains cannot add or delete tables. Guest and order history is shared.
- **Kitchen staff:** use the kitchen dashboard only and record cooking progress.

Staff IDs are manually assigned numeric values such as `7`, `101`, or `456`. Leading zeros are preserved. Admins create and manage these IDs in **Admin Dashboard → Staff accounts**. Existing legacy IDs can be changed there; changing an ID revokes its sessions, so that person must sign in again with the new number. Passwords can be short (1–128 characters) to support assigned short codes; they are stored as salted scrypt hashes. Sessions expire after 12 hours and are revoked when an account is disabled, its ID changes, or its password is reset. Avoid shared accounts and sign out on shared devices.

The included server writes shared state and staff accounts to its SQLite database. In LAN mode, all staff devices use the company PC as the shared server; no external server or internet connection is required.

## Included features

- Shared guest-name/ID history, with guests selectable for multiple orders and separate guest groups at the same table.
- Shared table names and numbers, complimentary orders, kitchen progress, and activity updates, synchronized across signed-in clients.
- Persistent in-app notifications for shared restaurant and staff activity, visible to all signed-in staff with individual unread/read status.
- Separate captain-side cancellation panel for preparing and ready orders; cancellation history is retained.
- Kitchen tickets and kitchen notifications include dish items only; drinks and alcoholic beverages remain in the guest order without being sent to the kitchen.
- Editable menu items with availability, food/drink categories, and PNG uploads. Items referenced by order history are retained when unavailable.
- Water, soft drinks, Red Bull, and alcoholic drinks; alcohol orders require age verification.
- Administrator-editable table names and optional numbers displayed together, such as `Baccarat 1`; table lists are automatically sorted by name, numbers may repeat when table names differ, and each name-number combination stays unique. Built-in table shapes, plus custom PNG, JPG, WebP, GIF, or AVIF layout uploads stored locally in the browser. The internal table ID stays fixed to preserve order history.
- Responsive desktop/mobile layout, installable PWA shell, and 24/7 service display with no fixed restaurant hours.
- Synthetic starter records for demonstration; an administrator can restore them with **Settings → Reset sample service data**.

## Tests

Run the backend tests with:

```powershell
npm.cmd test
```
