import { $, el, esc, select, number, date, toast } from "./ui.js";
export function createDirectory(getState, patient, save) {
  let to;
  function directory() {
    if (el("network").hidden) return;
    const x = patient() ? el("x").value : getState().me.lat,
      y = patient() ? el("y").value : getState().me.lon;
    const rad = Math.PI / 180,
      f = el("filter").value;
    const dist = (s) =>
      12742 *
      Math.asin(
        Math.sqrt(
          Math.sin(((x - s.lat) * rad) / 2) ** 2 +
            Math.cos(x * rad) *
              Math.cos(s.lat * rad) *
              Math.sin(((y - s.lon) * rad) / 2) ** 2,
        ),
      );
    if (x === "" || y === "" || Math.abs(x) > 90 || Math.abs(y) > 180) {
      el("sites").textContent = "Check coordinates";
      return;
    }
    el("sites").innerHTML =
      getState()
        .sites.filter((s) => (s.role !== "hospital" ? !patient() : patient()))
        .sort((a, b) => dist(a) - dist(b))
        .map((s) => {
          const recent = s.time && Date.now() - s.time < 900000,
            d = dist(s);
          if (
            d > +el("radius").value ||
            (f !== "All" && !(f in s.stock)) ||
            (el("fresh").checked &&
              (!recent ||
                !(f === "All"
                  ? Object.values(s.stock).some(Boolean)
                  : s.stock[f])))
          )
            return "";
          return (
            "<article><small>" +
            s.role.toUpperCase() +
            " · " +
            d.toFixed(1) +
            " KM DIRECT</small><h3>" +
            esc(s.name) +
            "</h3><p>" +
            (recent ? "Updated " : s.time ? "Stale · " : "No report") +
            (s.time ? date(s.time) : "") +
            "</p><div class=chips>" +
            Object.entries(s.stock)
              .map(([k, v]) => "<span>" + k + " <b>" + v + "</b></span>")
              .join("") +
            '</div><button data-to="' +
            s.id +
            '">' +
            (patient()
              ? "Notify hospital"
              : s.role === "blood"
                ? "Request units"
                : "Request callback") +
            "</button> " +
            (s.phone
              ? '<a href="tel:' +
                s.phone +
                '">Call</a> <a target=_blank rel=noopener href="https://www.google.com/maps/dir/?api=1&destination=' +
                s.lat +
                "," +
                s.lon +
                '">Route ↗</a>'
              : "<small>Demo site · No contact</small>") +
            "</article>"
          );
        })
        .join("") || "<p>No matching sites. Check filters or radius.</p>";
  }
  el("sites").onclick = (e) => {
    to = e.target.dataset.to;
    if (!to) return;
    const s = getState().sites.find((v) => v.id === to);
    el("recipient").textContent = s.name;
    el("options").innerHTML = patient()
      ? select("kind", ["Emergency", "OPD"]) +
        "<label><input type=checkbox id=share> Share saved history with this hospital</label>"
      : s.role === "blood"
        ? select("kind", Object.keys(s.stock)) +
          "<label>Units" +
          number("units", 1, 999, 1) +
          "</label>"
        : "Coordinator contact only. No organ allocation.";
    el("note").value = "";
    $("dialog").showModal();
  };
  el("cancel").onclick = () => $("dialog").close();
  el("request").onsubmit = (e) => {
    e.preventDefault();
    save({
      action: "send",
      to,
      kind: el("kind")?.value || "Callback",
      units: +el("units")?.value,
      share: el("share")?.checked,
      text: el("note").value,
    });
  };
  return directory;
}
