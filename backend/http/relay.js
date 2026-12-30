import { accepts } from "./contract.js";
import { randomUUID } from "node:crypto";
import { remote } from "../db/cloud.js";
import { service } from "../services/service.js";
export async function handle(req, res, tx = remote) {
  res.setHeader("Cache-Control", "private, no-store");
  res.setHeader("Content-Type", "application/json");
  const requestId = randomUUID();
  res.setHeader("X-Request-Id", requestId);
  function send(status, value = {}) {
    res.statusCode = status;
    res.end(
      JSON.stringify(
        status < 400
          ? value
          : {
              requestId,
              error: {
                400: "INVALID_ACTION",
                401: "INVALID_KEY",
                405: "POST_REQUIRED",
                413: "BODY_TOO_LARGE",
                503: "UNAVAILABLE",
              }[status],
            },
      ),
    );
  }
  if (req.method !== "POST") return send(405);
  const key = req.headers.authorization?.match(/^Bearer ([a-f0-9]{48})$/)?.[1];
  if (!key) return send(401);
  try {
    let body = req.body;
    if (body === undefined) {
      body = "";
      req.setEncoding("utf8");
      for await (const chunk of req) {
        body += chunk;
        if (body.length > 20000) return send(413);
      }
    }
    if (typeof body === "string") body = JSON.parse(body);
    if (
      !accepts(body) ||
      typeof body.action !== "string" ||
      JSON.stringify(body).length > 20000
    )
      return send(400);
    const result = await tx((db) => service(db, key, body));
    return send(result ? 200 : 401, result);
  } catch (e) {
    if (e instanceof RangeError || e instanceof SyntaxError) return send(400);
    console.error("Database failure", requestId, e.code || "unavailable");
    return send(503);
  }
}
export default function handler(req, res) {
  return handle(req, res, remote);
}
