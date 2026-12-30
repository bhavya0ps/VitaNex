import { createHash } from "node:crypto";
const hash = (k) => createHash("sha256").update(k).digest("hex");
import { dashboard } from "./dashboard.js";
import { submit, transition } from "./tickets.js";
import { updateProfile } from "./profile.js";
export async function service(db, key, b) {
  const query = async (sql, ...args) => (await db.query(sql, args)).rows;
  const read = b.action === "read";
  const me = (
    await query(
      "select data from relay_users where hash=$1" +
        (read ? "" : " for update"),
      hash(key),
    )
  )[0]?.data;
  if (!me) return null;
  const { id, role } = me,
    now = Date.now();
  const audit = (ticket = null) =>
    query(
      "insert into relay_audit(actor,event,ticket) values($1,$2,$3)",
      id,
      b.action + (b.action === "update" ? "/" + (b.zone || b.status) : ""),
      ticket,
    );

  const ctx = { query, me, id, role, now, audit };
  switch (b.action) {
    case "read":
      return dashboard(ctx);
    case "send":
      return submit(ctx, b);
    case "update":
      return transition(ctx, b);
    default:
      return updateProfile(ctx, b);
  }
}
