const { keys, ready, close } = require("./fixture.cjs"),
  assert = require("node:assert/strict");
async function call(i, action = "read", params = {}, status = 200) {
  const r = await fetch("http://127.0.0.1:4289/api/relay", {
    method: "POST",
    headers: { authorization: "Bearer " + keys[i] },
    body: JSON.stringify({ action, ...params }),
  });
  assert.equal(r.status, status);
  if (r.ok) return r.json();
}
(async () => {
  await ready;
  await call(10, "read", {}, 401);
  await call(0, "read", { role: "hospital" }, 400);
  await call(0, "unknown", {}, 400);
  await call(0, "send", { share: "yes" }, 400);
  const { sites } = await call(0),
    to = (await call(2)).me.id;
  await call(0, "history", { version: 0, text: "sample" });
  await call(0, "send", { to, kind: "Emergency", share: true, text: "test" });
  assert.equal((await call(2)).jobs[0].history, "sample");
  for (const i of [1, 3, 4]) assert.equal((await call(i)).jobs.length, 0);
  await call(0, "update", { n: 1, revision: 0, zone: "Red" }, 400);
  await call(
    2,
    "update",
    { n: 1, revision: 0, zone: "Red", status: "Closed" },
    400,
  );
  await call(2, "update", { n: 1, revision: 0, zone: "Red" });
  await call(2, "update", { n: 1, revision: 1, status: "Acknowledged" });
  assert.equal((await call(0)).jobs[0].zone, "Red");
  await call(2, "update", { n: 1, revision: 2, status: "Closed" });
  await call(0, "send", { to, kind: "OPD", text: "" });
  assert.equal((await call(2)).jobs[1].history, "");
  const { me } = await call(2);
  const patch = { version: me.time, stock: { ...me.stock, Beds: 17 } };
  await call(2, "stock", patch);
  await call(2, "stock", patch, 400);
  assert.equal((await call(0)).sites.find((s) => s.id === to).stock.Beds, 17);
  for (const i of [4, 6]) {
    await call(2, "send", {
      to: (await call(i)).me.id,
      kind: i === 4 ? "A+" : "Callback",
      units: 2,
      text: "",
    });
    await call(i, "update", {
      revision: 0,
      n: (await call(i)).jobs[0].n,
      status: "Acknowledged",
    });
  }
  console.log("API tests passed");
})().finally(close);
