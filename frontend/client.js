export async function request(body, token, authenticated) {
  const r = await fetch("/api/relay", {
    method: "POST",
    signal: AbortSignal.timeout(12000),
    headers: {
      Authorization: "Bearer " + token,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(body),
  });
  if (r.status === 401) {
    sessionStorage.removeItem("relay");
    if (authenticated) location.reload();
    throw Error("Invalid access key");
  }
  if (r.status === 503)
    throw Error("Service unavailable. Please retry shortly.");
  if (!r.ok)
    throw Error(
      "Check inputs, active requests or outdated inventory. Reload to refresh.",
    );
  return r.json();
}
