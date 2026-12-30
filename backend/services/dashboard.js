export async function dashboard({ query, me, id, role }) {
  const roles =
    role === "patient"
      ? ["hospital"]
      : role === "hospital"
        ? ["blood", "transplant"]
        : [];
  const sites = roles.length
    ? (
        await query(
          "select data from relay_users where role=any($1::text[]) order by id limit 501",
          roles,
        )
      ).map((r) => r.data)
    : [];
  const jobs = (
    await query(
      "select id,data from relay_jobs where (sender=$1 or recipient=$1) and (active or id in (select id from relay_jobs where (sender=$1 or recipient=$1) and not active order by id desc limit 30)) order by id",
      id,
    )
  ).map((r) => ({ ...r.data, n: r.id }));
  const activity = await query(
    "select event,ticket,at_time from relay_audit where actor=$1 order by id desc limit 12",
    id,
  );
  return {
    me,
    sites: sites.slice(0, 500),
    limited: sites.length > 500,
    jobs,
    activity,
  };
}
