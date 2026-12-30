import { el, esc } from "./ui.js";
let report;
el("lab").ontoggle = async () => {
  if (!el("lab").open) return;
  try {
    report ??= await (await fetch("/benchmark.json")).json();
    benchmark();
  } catch {
    el("results").textContent = "Benchmark unavailable";
  }
};
el("sample").onchange = benchmark;
function benchmark() {
  const split = el("sample").value;
  const selected = report.models[report.selected][split];
  const red = selected.matrix[2],
    total = red.reduce((a, b) => a + b);
  el("results").innerHTML =
    "<h3>Selected on validation · " +
    esc(report.selected) +
    "</h3>" +
    Object.entries(report.models)
      .map(
        ([name, m]) =>
          "<div class=bar><b>" +
          esc(name) +
          '</b><progress max="1" value="' +
          m[split].macroF1 +
          '"></progress><span>' +
          m[split].macroF1.toFixed(3) +
          "</span></div>",
      )
      .join("") +
    "<p>Macro F1 averages performance across all three classes. Higher is better.</p><h3>Where the selected model missed</h3><p>Of " +
    total +
    " simulated red cases, " +
    red[0] +
    " were predicted green and " +
    red[1] +
    " yellow.</p><table><caption>Rows show simulated labels. Columns show predictions.</caption><tr><th>Label</th><th>Green</th><th>Yellow</th><th>Red</th></tr>" +
    selected.matrix
      .map(
        (row, i) =>
          "<tr><th>" +
          esc(report.classes[i]) +
          "</th>" +
          row.map((v) => "<td>" + v + "</td>").join("") +
          "</tr>",
      )
      .join("") +
    "</table>";
}
