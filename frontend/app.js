import { $, el, esc, select, number, toast } from "./ui.js";
import { request } from "./client.js";
import { createQueue } from "./queue.js";
import { createDirectory } from "./directory.js";
import "./lab.js";
let token = sessionStorage.relay,
  state,
  version,
  busy = false;
const api = (body) => request(body, token, Boolean(state));
const patient = () => state.me.role === "patient";
const renderJobs = createQueue(() => state, save);
const directory = createDirectory(() => state, patient, save);
async function refresh() {
  if (busy) return;
  busy = true;
  try {
    const first = !state;
    const next = await api({ action: "read" });
    if (
      !first &&
      next.jobs.some(
        (j) => j.to === next.me.id && !state.jobs.some((k) => k.n === j.n),
      )
    )
      toast("New request received");
    state = next;
    sessionStorage.relay = token;
    if (first) setup();
    renderJobs();
    directory();
    el("sync").textContent = "Synced " + new Date().toLocaleTimeString();
  } catch (e) {
    el("sync").textContent = "Offline · Data may be outdated";
    toast(e.message);
  } finally {
    busy = false;
  }
}
async function save(body) {
  try {
    const result = await api(body);
    $("dialog").close();
    toast("Saved");
    await refresh();
    if (result.version) version = result.version;
  } catch (e) {
    if ($("dialog").open) alert(e.message);
    else toast(e.message);
  }
}
el("login").onsubmit = (e) => {
  e.preventDefault();
  token = el("key").value.trim();
  refresh();
};
el("logout").onclick = () => {
  sessionStorage.removeItem("relay");
  location.reload();
};
function setup() {
  const m = state.me;
  el("login").hidden = true;
  el("welcome").hidden = true;
  el("near").hidden = !["patient", "hospital"].includes(m.role);
  requestAnimationFrame(showPanel);
  el("app").hidden = el("logout").hidden = false;
  el("user").textContent = m.name;
  el("label").textContent = m.role.toUpperCase() + "  /  LOCAL ID " + m.id;
  el("heading").textContent = patient()
    ? "Find care nearby"
    : m.role === "hospital"
      ? "Hospital desk"
      : "Coordination desk";
  version = m.time;
  el("controls").innerHTML = patient()
    ? '<details><summary>My health history · Self-reported</summary><form id=edit><textarea id=history maxlength=1200 placeholder="Allergies, prior episodes, medications, treatment and lab summaries">' +
      esc(m.history) +
      "</textarea><button>Save history</button></form></details>"
    : "<form id=edit><small>AVAILABLE NOW</small><div class=row>" +
      Object.entries(m.stock)
        .map(([k, v], i) => "<label>" + k + number("f" + i, v) + "</label>")
        .join("") +
      "<button>Publish counts</button></div></form>";
  el("edit").onsubmit = (e) => {
    e.preventDefault();
    save(
      patient()
        ? { action: "history", version, text: el("history").value }
        : {
            action: "stock",
            version,
            stock: Object.fromEntries(
              Object.keys(m.stock).map((k, i) => [k, +el("f" + i).value]),
            ),
          },
    );
  };
  if (!["patient", "hospital"].includes(m.role)) {
    el("network").hidden = true;
    return;
  }
  el("filters").innerHTML =
    "<div class=row>" +
    (patient()
      ? "<label>Latitude<input id=x type=number step=any value=28.63></label><label>Longitude<input id=y type=number step=any value=77.22></label><button id=gps>Use location</button>"
      : "") +
    "<label>Radius (km)" +
    number("radius", 25, 5000, 1) +
    "</label><label>Resource" +
    select(
      "filter",
      patient()
        ? ["All", "Beds", "ICU", "Doctors", "Staff", "Ventilators", "CT"]
        : [
            "All",
            "A+",
            "A-",
            "B+",
            "B-",
            "AB+",
            "AB-",
            "O+",
            "O-",
            "Coordinators",
          ],
    ) +
    "</label><label><input type=checkbox id=fresh> Recent & available</label></div>";
  el("filters").oninput = directory;
  if (patient())
    el("gps").onclick = () =>
      navigator.geolocation?.getCurrentPosition(
        (p) => {
          el("x").value = p.coords.latitude;
          el("y").value = p.coords.longitude;
          directory();
        },
        () => toast("Location unavailable. Enter coordinates manually."),
      ) ?? undefined;
}
if (token) refresh();
setInterval(() => state && !document.hidden && refresh(), 5000);
document.addEventListener("visibilitychange", () => {
  if (!document.hidden && state) refresh();
});
function showPanel() {
  const section = location.hash.slice(1);
  if (["lab", "audit"].includes(section)) {
    el(section).open = true;
    el(section).scrollIntoView();
  }
  document
    .querySelectorAll("nav a")
    .forEach((link) =>
      link.classList.toggle(
        "current",
        link.hash === (location.hash || "#heading"),
      ),
    );
}
window.addEventListener("hashchange", showPanel);
document.querySelector("nav").onclick = (e) => {
  if (e.target.hash === location.hash) showPanel();
};
