// Reject unexpected fields before taking database locks.
const allowed = {
  read: [],
  history: ["version", "text"],
  stock: ["version", "stock"],
  send: ["kind", "to", "units", "text", "share"],
  update: ["n", "revision", "zone", "status"],
};
export function accepts(body) {
  if (
    !body ||
    typeof body.action !== "string" ||
    !Object.hasOwn(allowed, body.action)
  )
    return false;
  if (
    !Object.keys(body).every(
      (k) => k === "action" || allowed[body.action].includes(k),
    )
  )
    return false;
  if (
    body.action === "stock" &&
    (!body.stock || typeof body.stock !== "object" || Array.isArray(body.stock))
  )
    return false;
  if (
    body.action === "send" &&
    "share" in body &&
    typeof body.share !== "boolean"
  )
    return false;
  return true;
}
