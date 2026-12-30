const { spawn, execFileSync } = require("node:child_process"),
  fs = require("node:fs");
const dir = fs.mkdtempSync(
    require("node:path").join(require("node:os").tmpdir(), "relay-"),
  ),
  env = { ...process.env, DB: dir + "/pg", DATABASE_URL: "", PORT: "4289" };
const keys = execFileSync(process.execPath, ["backend/manage.js", "demo"], {
  env,
  encoding: "utf8",
})
  .trim()
  .split("\n")
  .map((s) => s.split(" ").pop());
const server = spawn(process.execPath, ["backend/local.js"], {
  env,
  stdio: ["ignore", "pipe", "inherit"],
});
const ready = new Promise((resolve, reject) => {
  server.stdout.once("data", resolve);
  server.once("exit", () => reject(Error("Server exited")));
});
module.exports = {
  keys,
  ready,
  close: () => {
    server.once("exit", () =>
      fs.rmSync(dir, { recursive: true, force: true, maxRetries: 3 }),
    );
    server.kill();
  },
};
