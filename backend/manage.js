import { randomBytes, createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { transaction, finish } from "./db/dev.js";
import { fields } from "./services/policy.js";
const hash = (k) => createHash("sha256").update(k).digest("hex");
const output = [];
try {
  await transaction(async (db) => {
    for (const sql of readFileSync("backend/db/schema.sql", "utf8").split(";"))
      if (sql.trim()) await db.query(sql);
    async function add(role, name, lat, lon, phone = "", values = []) {
      const id = randomBytes(6).toString("hex"),
        key = randomBytes(24).toString("hex");
      const stock = Object.fromEntries(
        (fields[role] || []).map((f, i) => [f, values[i] || 0]),
      );
      await db.query("INSERT INTO relay_users VALUES($1,$2,$3,$4)", [
        id,
        hash(key),
        role,
        JSON.stringify({
          id,
          name,
          role,
          lat,
          lon,
          phone,
          stock,
          time: values.length ? Date.now() : 0,
          history: "",
        }),
      ]);
      output.push([id, name, role, key]);
    }
    if (process.argv[2] === "demo") {
      if ((await db.query("select id from relay_users limit 1")).rows.length)
        throw Error("Use an empty database");
      await add("patient", "Mira");
      await add("patient", "Dev");
      await add(
        "hospital",
        "Riverbend Medical",
        28.634,
        77.218,
        "",
        [8, 2, 4, 12, 3, 1],
      );
      await add(
        "hospital",
        "Orchard Hospital",
        28.597,
        77.23,
        "",
        [4, 0, 2, 6, 0, 1],
      );
      await add(
        "blood",
        "Rose Blood Centre",
        28.62,
        77.21,
        "",
        [6, 2, 1, 4, 1, 0, 8, 2],
      );
      await add(
        "blood",
        "Willow Blood Centre",
        28.66,
        77.21,
        "",
        [3, 1, 4, 0, 0, 1, 3, 4],
      );
      await add("transplant", "Lake Transplant Desk", 28.65, 77.24, "", [2]);
      return;
    }
    if (process.argv[2] === "add") {
      const [role, name, x, y, phone] = process.argv.slice(3);
      if (
        !name ||
        !(
          role === "patient" ||
          (Object.hasOwn(fields, role) &&
            Math.abs(+x) <= 90 &&
            Math.abs(+y) <= 180 &&
            /^\+?\d{7,15}$/.test(phone))
        )
      )
        throw Error("Check arguments");
      await add(role, name, +x, +y, phone);
      return;
    }
    if (process.argv[2] === "rotate") {
      const id = process.argv[3],
        key = randomBytes(24).toString("hex");
      if (
        !(
          await db.query(
            "update relay_users set hash=$1 where id=$2 returning id",
            [hash(key), id],
          )
        ).rows.length
      )
        throw Error("Unknown ID");
      output.push([id, key]);
    }
  });
} finally {
  await finish();
}
for (const row of output) console.log(...row);
