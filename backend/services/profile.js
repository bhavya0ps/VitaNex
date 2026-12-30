import { check, str } from "./policy.js";
export async function updateProfile({ query, me, id, role, now, audit }, b) {
  switch (b.action) {
    case "history":
      check(role === "patient" && b.version === me.time);
      me.history = str(b.text);
      break;
    case "stock":
      check(role !== "patient" && b.version === me.time && b.stock);
      for (const f of Object.keys(me.stock)) {
        const v = b.stock[f];
        check(Number.isInteger(v) && v >= 0 && v <= 9999);
        me.stock[f] = v;
      }
      break;
    default:
      check(false);
  }
  me.time = Math.max(now, me.time + 1);
  await query(
    "update relay_users set data=$1 where id=$2",
    JSON.stringify(me),
    id,
  );
  await audit();
  return { version: me.time };
}
