# New Thing Workspace — Wisp Server

A small Node.js Wisp v2 WebSocket server for connecting browser-based Linux environments such as unkernel to the internet.

It uses the maintained `@mercuryworkshop/wisp-js/server` implementation.

## Requirements

- Node.js 20 or newer
- A host that runs a persistent Node.js process and supports WebSocket upgrades
- HTTPS/WSS at the public edge (usually provided by your hosting platform)

A static-only website host cannot run this server.

## Run locally

```bash
npm install
cp .env.example .env
npm start
```

The server listens on port 5001 by default.

- Health check: `http://localhost:5001/health`
- WebSocket endpoint: `ws://localhost:5001/wisp/`

For local browser testing, the default allowed origins are `http://localhost:3000` and `http://127.0.0.1:3000`.

## Deploy

Deploy this repository as a Node.js service, or build it with the included Dockerfile.

Set these environment variables in the host dashboard:

| Variable | Value |
| --- | --- |
| `PORT` | Usually supplied automatically by the host |
| `HOST` | `0.0.0.0` |
| `WISP_PATH` | `/wisp/` |
| `ALLOWED_ORIGINS` | Exact HTTPS origin of the unkernel website |

Example:

```env
HOST=0.0.0.0
WISP_PATH=/wisp/
ALLOWED_ORIGINS=https://your-unkernel-site.example
```

Do not include a path or trailing slash in an allowed origin. If your website has more than one legitimate origin, separate them with commas.

Once deployed behind HTTPS, the Wisp URL will look like:

```
wss://your-wisp-service.example/wisp/
```

Use that URL in unkernel's Wisp setting.

## Security defaults

This server is intentionally restricted:

- Only TCP destination ports 80 and 443 are allowed.
- UDP is disabled.
- Direct-IP destinations are disabled.
- Private and loopback IP destinations are disabled.
- Each connection is limited to 8 streams per destination and 32 total streams.
- WebSocket connections must use an origin listed in `ALLOWED_ORIGINS`.

**Important:** Origin checks are useful browser-side protection, but they are not authentication; non-browser clients can forge an Origin header. Do not advertise this as a public shared proxy or rely on it for sensitive use. Add proper Wisp v2 authentication or an access-control layer before opening it to untrusted users.

## Health check

A successful request to `/health` returns JSON with `status: "ok"`.

## License

The server code in this repository is provided under the MIT License. The Wisp implementation remains a separate dependency under its own LGPL-3.0 license.
