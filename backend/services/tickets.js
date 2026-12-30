import { fields, check, str } from "./policy.js";
export async function submit({ query, me, id, role, now, audit }, b) {
  check(typeof b.to === "string");
  const target = (
    await query("select data from relay_users where id=$1", b.to)
  )[0]?.data;
  check(target);
  const visit =
    role === "patient" &&
    target.role === "hospital" &&
    ["Emergency", "OPD"].includes(b.kind);
  const supply =
    role === "hospital" &&
    ((target.role === "blood" &&
      fields.blood.includes(b.kind) &&
      Number.isInteger(b.units) &&
      b.units > 0 &&
      b.units <= 999) ||
      (target.role === "transplant" && b.kind === "Callback"));
  check(visit || supply);
  check(
    !(
      await query(
        "select id from relay_jobs where sender=$1 and active and ($2::boolean or recipient=$3) limit 1",
        id,
        visit,
        target.id,
      )
    ).length,
  );
  const job = {
    from: id,
    to: target.id,
    name: me.name,
    dest: target.name,
    kind: b.kind,
    units: supply && target.role === "blood" ? b.units : null,
    text: str(b.text),
    history: visit && b.share === true ? me.history : "",
    zone: "Unreviewed",
    status: "Pending",
    created: now,
    revision: 0,
  };
  const [row] = await query(
    "insert into relay_jobs(sender,recipient,active,data) values($1,$2,true,$3) returning id",
    id,
    target.id,
    JSON.stringify(job),
  );
  await audit(row.id);
  return { n: row.id };
}
export async function transition({ query, id, role, now, audit }, b) {
  check(Boolean(b.zone) !== Boolean(b.status));
  check(Number.isSafeInteger(b.n) && b.n > 0 && b.n < 2147483648);
  const j = (
    await query(
      "select data from relay_jobs where id=$1 and active and (sender=$2 or recipient=$2) for update",
      b.n,
      id,
    )
  )[0]?.data;
  check(j && b.revision === j.revision);
  if (j.from === id) check(!b.zone && b.status === "Cancelled");
  else if (b.zone) {
    check(role === "hospital" && ["Red", "Yellow", "Green"].includes(b.zone));
    j.zone = b.zone;
  } else
    check(
      (j.status === "Pending"
        ? ["Acknowledged", "Declined"]
        : ["Closed"]
      ).includes(b.status),
    );
  if (!b.zone) j.status = b.status;
  j.updated = now;
  j.revision++;
  await query(
    "update relay_jobs set data=$1,active=$2 where id=$3",
    JSON.stringify(j),
    ["Pending", "Acknowledged"].includes(j.status),
    b.n,
  );
  await audit(b.n);
  return {};
}
