import { el, esc, date } from "./ui.js";
export function createQueue(getState, save) {
  const done = (j) => ["Closed", "Cancelled", "Declined"].includes(j.status);
  const zones = ["Red", "Yellow", "Green"];
  function renderJobs() {
    const rank = (j) =>
      done(j) ? 99 : j.kind === "Emergency" ? 0 : j.kind === "OPD" ? 1 : 2;
    const priority = (j) =>
      ["Red", "Unreviewed", "Yellow", "Green"].indexOf(j.zone);
    summaryPanel();
    const html =
      getState()
        .jobs.filter(match)
        .sort(
          (a, b) => rank(a) - rank(b) || priority(a) - priority(b) || a.n - b.n,
        )
        .map((j) => {
          const incoming = j.to === getState().me.id;
          const btn = (v) =>
            '<button class="alt ' +
            v +
            '" data-job="' +
            j.n +
            '" data-v="' +
            v +
            '">' +
            v +
            "</button>";
          return (
            "<article><small>#" +
            j.n +
            " · " +
            date(j.created) +
            " · " +
            j.status +
            "</small><h3>" +
            esc(j.kind) +
            (j.units ? " × " + j.units : "") +
            " · " +
            esc(incoming ? j.name : j.dest) +
            "</h3><p>" +
            esc(j.text) +
            "</p>" +
            (j.history
              ? "<p>Shared history · " + esc(j.history) + "</p>"
              : "") +
            (["Emergency", "OPD"].includes(j.kind)
              ? '<strong class="' + j.zone + '">' + j.zone + "</strong> "
              : "") +
            (done(j)
              ? ""
              : incoming
                ? (getState().me.role === "hospital"
                    ? zones.map(btn).join("")
                    : "") +
                  (j.status === "Pending"
                    ? btn("Acknowledge") + btn("Decline")
                    : btn("Close"))
                : btn("Cancel")) +
            "</article>"
          );
        })
        .join("") || "<p>No requests match this view.</p>";
    if (el("jobs").innerHTML !== html) el("jobs").innerHTML = html;
  }
  el("jobs").onclick = (e) => {
    const { job, v } = e.target.dataset;
    if (job)
      save({
        action: "update",
        revision: getState().jobs.find((j) => j.n === +job).revision,
        n: +job,
        ...(zones.includes(v)
          ? { zone: v }
          : {
              status: {
                Acknowledge: "Acknowledged",
                Close: "Closed",
                Cancel: "Cancelled",
                Decline: "Declined",
              }[v],
            }),
      });
  };
  function match(j) {
    const v = el("status").value,
      q = el("search").value.toLowerCase();
    return (
      [j.n, j.name, j.dest, j.kind].join(" ").toLowerCase().includes(q) &&
      (v === "All requests" ||
        v === j.status ||
        (v === "Open" && !done(j)) ||
        (v === "Finished" && done(j)))
    );
  }
  function summaryPanel() {
    const active = getState().jobs.filter((j) => !done(j));
    el("metrics").innerHTML = [
      ["Pending", active.filter((j) => j.status === "Pending").length],
      [
        "Acknowledged",
        active.filter((j) => j.status === "Acknowledged").length,
      ],
      ["Active emergency", active.filter((j) => j.kind === "Emergency").length],
    ]
      .map(([k, v]) => "<div><b>" + v + "</b>" + k + "</div>")
      .join("");
    el("activity").innerHTML =
      getState()
        .activity.map(
          (a) =>
            "<p>" +
            esc(date(a.at_time)) +
            " · " +
            esc(a.event) +
            (a.ticket ? " #" + a.ticket : "") +
            "</p>",
        )
        .join("") || "<p>No changes recorded.</p>";
    if (getState().limited)
      el("network").querySelector("h2").textContent =
        "Partial directory · First 500 sites";
  }
  el("search").oninput = el("status").onchange = renderJobs;
  return renderJobs;
}
