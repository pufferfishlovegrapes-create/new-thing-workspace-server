import http from "node:http";
import { server as wisp, logging } from "@mercuryworkshop/wisp-js/server";

const PORT = Number.parseInt(process.env.PORT || "25434", 10);
const HOST = process.env.HOST || "0.0.0.0";
const WISP_PATH = process.env.WISP_PATH || "/wisp/";
const allowedOrigins = (process.env.ALLOWED_ORIGINS || "http://localhost:3000,http://127.0.0.1:3000")
  .split(",")
  .map((origin) => origin.trim())
  .filter(Boolean);

if (!Number.isInteger(PORT) || PORT < 1 || PORT > 65535) {
  throw new Error("PORT must be a valid TCP port number.");
}

if (!WISP_PATH.startsWith("/") || !WISP_PATH.endsWith("/")) {
  throw new Error("WISP_PATH must start and end with a slash, e.g. /wisp/.");
}

logging.set_level(logging.INFO);

// Keep this as a restricted web proxy, not an unrestricted TCP/UDP tunnel.
wisp.options.wisp_version = 2;
wisp.options.allow_tcp_streams = true;
wisp.options.allow_udp_streams = false;
wisp.options.port_whitelist = [80, 443];
wisp.options.allow_direct_ip = false;
wisp.options.allow_private_ips = false;
wisp.options.allow_loopback_ips = false;
wisp.options.stream_limit_per_host = 8;
wisp.options.stream_limit_total = 32;

const server = http.createServer((req, res) => {
  if (req.method === "GET" && req.url === "/health") {
    res.writeHead(200, {
      "content-type": "application/json; charset=utf-8",
      "cache-control": "no-store"
    });
    res.end(JSON.stringify({
      status: "ok",
      service: "wisp",
      websocketPath: WISP_PATH,
      protocolVersion: 2
    }));
    return;
  }

  res.writeHead(200, {
    "content-type": "text/plain; charset=utf-8",
    "cache-control": "no-store"
  });
  res.end("Wisp server is running. WebSocket endpoint: " + WISP_PATH + "\n");
});

function rejectUpgrade(socket, status, message) {
  if (!socket.destroyed) {
    socket.write(
      "HTTP/1.1 " + status + "\r\n" +
      "Connection: close\r\n" +
      "Content-Type: text/plain; charset=utf-8\r\n" +
      "Content-Length: " + Buffer.byteLength(message) + "\r\n" +
      "\r\n" +
      message
    );
    socket.destroy();
  }
}

server.on("upgrade", (req, socket, head) => {
  const requestPath = (req.url || "").split("?")[0];

  if (requestPath !== WISP_PATH) {
    rejectUpgrade(socket, "404 Not Found", "Unknown WebSocket endpoint.");
    return;
  }

  const origin = req.headers.origin;
  if (typeof origin !== "string" || !allowedOrigins.includes(origin)) {
    rejectUpgrade(socket, "403 Forbidden", "This website origin is not allowed.");
    console.warn("Rejected Wisp connection with unapproved Origin:", origin || "(missing)");
    return;
  }

  try {
    wisp.routeRequest(req, socket, head);
  } catch (error) {
    console.error("Failed to route Wisp connection:", error);
    socket.destroy();
  }
});

server.on("error", (error) => {
  console.error("HTTP server error:", error);
  process.exitCode = 1;
});

server.listen(PORT, HOST, () => {
  console.log("Wisp server listening on " + HOST + ":" + PORT);
  console.log("WebSocket endpoint: " + WISP_PATH);
  console.log("Health check: http://localhost:" + PORT + "/health");
  console.log("Allowed website origins: " + allowedOrigins.join(", "));
  console.log("Restrictions: TCP ports 80/443 only; UDP, direct IPs, private IPs and loopback are disabled.");
});

function shutdown(signal) {
  console.log(signal + " received; shutting down.");
  server.close(() => process.exit(0));
  setTimeout(() => process.exit(1), 10000).unref();
}

process.on("SIGTERM", () => shutdown("SIGTERM"));
process.on("SIGINT", () => shutdown("SIGINT"));
