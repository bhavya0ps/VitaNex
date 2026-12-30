import { createServer } from "node:http";
import { readFileSync } from "node:fs";
import { transaction, finish } from "./db/dev.js";
import { handle } from "./http/relay.js";
const headers = JSON.parse(readFileSync("vercel.json")).headers[0].headers;
const pages = {
  "/": "index.html",
  "/app.js": "app.js",
  ...Object.fromEntries(
    ["ui", "client", "directory", "queue", "lab"].map((name) => [
      "/" + name + ".js",
      name + ".js",
    ]),
  ),
  "/style.css": "style.css",
  "/benchmark.json": "benchmark.json",
};
await transaction((db) => db.query("select id from relay_users limit 1")).catch(
  (e) => {
    console.error("Run npm run db -- demo first");
    throw e;
  },
);
const port = process.env.PORT || 4180;
const server = createServer(async (req, res) => {
  for (const { key, value } of headers) res.setHeader(key, value);
  if (req.url === "/api/relay") return handle(req, res, transaction);
  if (req.url === "/healthz") return res.end("ok");
  if (!Object.hasOwn(pages, req.url)) {
    res.writeHead(404);
    return res.end();
  }
  const file = pages[req.url];
  res.setHeader(
    "Content-Type",
    {
      js: "text/javascript",
      html: "text/html",
      css: "text/css",
      json: "application/json",
    }[file.split(".").pop()] + "; charset=utf-8",
  );
  res.end(readFileSync("frontend/" + file));
}).listen(port, "127.0.0.1", () => console.log("http://127.0.0.1:" + port));
for (const signal of ["SIGINT", "SIGTERM"])
  process.on(signal, () =>
    server.close(async () => {
      await finish();
      process.exit();
    }),
  );
