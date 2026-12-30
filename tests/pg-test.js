// Only use an empty throwaway database named relay_ci.
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { createServer } from "node:http";
import handler from "../api/relay.js";
import { remote, close } from "../backend/db/cloud.js";
assert.equal(new URL(process.env.DATABASE_URL).pathname, "/relay_ci");
const server = createServer(handler);
try {
  const keys = execFileSync(process.execPath, ["backend/manage.js", "demo"], {
    encoding: "utf8",
  })
    .trim()
    .split("\n")
    .map((s) => s.split(" ").pop());
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const request = async (i, body = { action: "read" }) =>
    fetch("http://127.0.0.1:" + server.address().port, {
      method: "POST",
      headers: {
        authorization: "Bearer " + keys[i],
        "content-type": "application/json",
      },
      body: JSON.stringify(body),
    });
  const h = await (await request(2)).json();
  const send = { action: "send", to: h.me.id, kind: "OPD", text: "sample" };
  const results = await Promise.all(
    Array.from({ length: 12 }, () => request(0, send)),
  );
  assert.equal(results.filter((r) => r.status === 200).length, 1);
  assert.equal(results.filter((r) => r.status === 400).length, 11);
  const ticket = (await (await request(2)).json()).jobs[0];
  const updates = await Promise.all(
    ["Red", "Yellow"].map((zone) =>
      request(2, { action: "update", n: ticket.n, revision: 0, zone }),
    ),
  );
  assert.deepEqual(updates.map((r) => r.status).sort(), [200, 400]);
  assert.equal(
    (await remote((db) => db.query("select * from relay_audit"))).rows.length,
    2,
  );
  console.log("PostgreSQL concurrency and audit checks passed");
} finally {
  server.close();
  await close();
}
