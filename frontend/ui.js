const $ = (s) => document.querySelector(s),
  el = (id) => $("#" + id);
const esc = (s) =>
  String(s)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
const select = (id, list) =>
  '<select id="' +
  id +
  '">' +
  list.map((v) => "<option>" + esc(v) + "</option>").join("") +
  "</select>";
const number = (id, v, max = 9999, min = 0) =>
  '<input required type=number id="' +
  id +
  '" min="' +
  min +
  '" max="' +
  max +
  '" value="' +
  v +
  '">';
const date = (t) => new Date(t).toLocaleString();
function toast(msg) {
  const o = $("output");
  o.hidden = false;
  o.textContent = msg;
  clearTimeout(o.timer);
  o.timer = setTimeout(() => (o.hidden = true), 4500);
}
export { $, el, esc, select, number, date, toast };
