// Three sketches of the same case screen. Each look is a function that returns HTML;
// state (which look, which claim, which drawer) lives in `state` and survives republishes.
const C = window.CASE;
const GRADES = [
  { key: "verified", label: "Verified", blurb: "Two or more independent sources, quote confirmed." },
  { key: "debated", label: "Up for debate", blurb: "One source, or sources disagree." },
  { key: "speculation", label: "Speculation", blurb: "No document found supports it." },
];
const NAV = [
  ["Findings", C.claims.length], ["Documents", C.docs.length], ["Connections", 10], ["World map", C.places.length], ["Footage", 0],
];
const ICONS = {
  share: '<path d="M4 12v7a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-7M12 15V3m0 0L8 7m4-4 4 4"/>',
  file: '<path d="M14 3H7a1 1 0 0 0-1 1v16a1 1 0 0 0 1 1h10a1 1 0 0 0 1-1V7l-4-4Zm0 0v4h4"/>',
  check: '<path d="m5 12 5 5 9-10"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  out: '<path d="M14 5h5v5m0-5-8 8M10 6H6a1 1 0 0 0-1 1v11a1 1 0 0 0 1 1h11a1 1 0 0 0 1-1v-4"/>',
};
const icon = (name) => `<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[name]}</svg>`;
const esc = (s) => String(s).replace(/[&<>"]/g, (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[ch]));
const doc = (id) => C.docs.find((d) => d.id === id);
const num = (id) => id.replace(/\D/g, "");
const gradeOf = (key) => GRADES.find((g) => g.key === key);
const count = (key) => C.claims.filter((c) => c.grade === key).length;

const saved = window.claude?.hot?.data || {};
const state = { look: saved.look || "a", claim: saved.claim || "c1", drawer: saved.drawer || "verified", filter: saved.filter || "all" };
window.claude?.hot?.snapshot(() => state);

/* ---------- 1. Filing drawers ---------- */
function lookA() {
  const card = (c) => `
    <article class="a-card g-${c.grade}">
      <span class="a-tab">C-${num(c.id).padStart(2, "0")}</span>
      <h3>${esc(c.text)}</h3>
      <p>${esc(c.reason)}</p>
      ${c.grade_note ? `<p class="a-note">${esc(c.grade_note)}</p>` : ""}
      <ul class="a-marks">
        ${c.supports.map((id) => `<li><span class="a-mark">D-${num(id)}</span>${esc(doc(id).name)}${doc(id).date ? ", " + doc(id).date : ""}</li>`).join("")}
        ${c.disputes.map((id) => `<li class="against"><span class="a-mark">D-${num(id)}</span>Disputed by ${esc(doc(id).name)}</li>`).join("")}
      </ul>
    </article>`;
  return `
  <div class="a">
    <aside class="a-rail">
      <div class="a-brand">PatternDecoder</div>
      <button class="a-new">${icon("plus")} New investigation</button>
      <nav aria-label="Case sections">
        ${NAV.map(([name, n], i) => `<a href="#" class="${i === 0 ? "on" : ""}" ${i === 0 ? 'aria-current="page"' : ""}>${name}<span>${n}</span></a>`).join("")}
      </nav>
      <div class="a-shelf">
        <p>On the shelf</p>
        ${C.docs.map((d) => `<div><span class="a-mark">D-${num(d.id)}</span><b>${esc(d.name)}</b><small>${esc(d.kind)}${d.date ? " · " + d.date : ""}</small></div>`).join("")}
      </div>
    </aside>
    <section class="a-main">
      <header class="a-head">
        <div>
          <h1>${esc(C.query)}</h1>
          <p>${esc(C.finding)}</p>
        </div>
        <div class="a-actions"><button>${icon("share")} Share</button><button>${icon("file")} PDF</button></div>
      </header>
      <div class="a-switch" role="tablist" aria-label="Drawers">
        ${GRADES.map((g) => `<button role="tab" aria-selected="${state.drawer === g.key}" data-drawer="${g.key}" class="g-${g.key}">${g.label} <span>${count(g.key)}</span></button>`).join("")}
      </div>
      <div class="a-drawers">
        ${GRADES.map((g) => `
          <section class="a-drawer g-${g.key} ${state.drawer === g.key ? "open" : ""}">
            <header><h2>${g.label}</h2><span>${count(g.key)}</span><p>${g.blurb}</p></header>
            ${C.claims.filter((c) => c.grade === g.key).map(card).join("")}
          </section>`).join("")}
      </div>
    </section>
  </div>`;
}

/* ---------- 2. Exhibit binder ---------- */
function lookB() {
  const sel = C.claims.find((c) => c.id === state.claim) || C.claims[0];
  const exhibit = (id, against) => {
    const d = doc(id);
    return `
      <figure class="b-ex ${against ? "against" : ""}">
        <span class="b-sticker">${against ? "Against" : "Exhibit"} ${num(id)}</span>
        <blockquote>“${esc(d.q)}”</blockquote>
        <figcaption>
          <b>${esc(d.name)}${d.date ? ", " + d.date : ""}</b>
          <span>${esc(d.by)} · ${esc(d.kind)}</span>
          <span class="b-ok">${icon("check")} Wording confirmed on the page</span>
          <a href="#">Open the source ${icon("out")}</a>
        </figcaption>
      </figure>`;
  };
  return `
  <div class="b">
    <header class="b-bar">
      <div class="b-brand">PatternDecoder</div>
      <nav aria-label="Case sections">${NAV.map(([name, n], i) => `<a href="#" class="${i === 0 ? "on" : ""}" ${i === 0 ? 'aria-current="page"' : ""}>${name} <span>${n}</span></a>`).join("")}</nav>
      <button class="b-new">${icon("plus")} New</button>
    </header>
    <div class="b-case">
      <div><h1>${esc(C.query)}</h1><p>${esc(C.finding)}</p></div>
      <div class="b-actions"><button>${icon("share")} Share proof</button><button>${icon("file")} PDF</button></div>
    </div>
    <div class="b-panes">
      <section class="b-list" aria-label="Claims">
        <table>
          <thead><tr><th>No.</th><th>Claim</th><th>Grade</th><th class="n">Exhibits</th></tr></thead>
          <tbody>
            ${C.claims.map((c) => `
              <tr data-claim="${c.id}" tabindex="0" aria-selected="${c.id === sel.id}" class="${c.id === sel.id ? "on" : ""}">
                <td class="n">${num(c.id)}</td><td>${esc(c.text)}</td>
                <td><span class="b-grade g-${c.grade}">${gradeOf(c.grade).label}</span></td>
                <td class="n">${c.supports.length + c.disputes.length}</td>
              </tr>`).join("")}
          </tbody>
        </table>
      </section>
      <section class="b-detail" id="b-detail" aria-live="polite">
        <span class="b-grade g-${sel.grade}">${gradeOf(sel.grade).label}</span>
        <h2>${esc(sel.text)}</h2>
        <p>${esc(sel.reason)} ${sel.grade_note ? esc(sel.grade_note) : ""}</p>
        <div class="b-exhibits">
          ${sel.supports.map((id) => exhibit(id, false)).join("")}
          ${sel.disputes.map((id) => exhibit(id, true)).join("")}
          ${sel.supports.length + sel.disputes.length === 0 ? '<p class="b-none">No document found supports or disputes this claim.</p>' : ""}
        </div>
        <dl class="b-settle"><dt>What would settle it</dt><dd>${esc(sel.would_settle)}</dd></dl>
      </section>
    </div>
  </div>`;
}

/* ---------- 3. The usual ---------- */
function lookC() {
  const rows = C.claims.filter((c) => state.filter === "all" || c.grade === state.filter);
  const total = C.claims.length;
  return `
  <div class="c">
    <aside class="c-side">
      <div class="c-brand">PatternDecoder</div>
      <nav aria-label="Case sections">${NAV.map(([name, n], i) => `<a href="#" class="${i === 0 ? "on" : ""}" ${i === 0 ? 'aria-current="page"' : ""}>${name}<span>${n}</span></a>`).join("")}</nav>
    </aside>
    <section class="c-main">
      <header class="c-top">
        <h1>${esc(C.query)}</h1>
        <div><button>${icon("file")} PDF</button><button class="primary">${icon("share")} Share</button></div>
      </header>
      <div class="c-grid">
        <section class="c-card c-finding">
          <h2>What the documents show</h2>
          <p>${esc(C.finding)}</p>
          <div class="c-bar" role="img" aria-label="3 verified, 3 up for debate, 3 speculation">
            ${GRADES.map((g) => `<i class="g-${g.key}" style="flex:${count(g.key)}"></i>`).join("")}
          </div>
          <ul class="c-legend">${GRADES.map((g) => `<li class="g-${g.key}"><b>${count(g.key)}</b> ${g.label} <span>${Math.round((count(g.key) / total) * 100)}%</span></li>`).join("")}</ul>
        </section>
        <section class="c-card c-against">
          <h2>The case against</h2>
          <p>${esc(C.against)}</p>
        </section>
        <section class="c-card c-claims">
          <div class="c-claims-head">
            <h2>Claims</h2>
            <div class="c-filter" role="tablist" aria-label="Filter claims">
              ${[{ key: "all", label: "All" }, ...GRADES].map((g) => `<button role="tab" aria-selected="${state.filter === g.key}" data-filter="${g.key}">${g.label}</button>`).join("")}
            </div>
          </div>
          <table>
            <thead><tr><th>Claim</th><th>Grade</th><th>Sources</th></tr></thead>
            <tbody>${rows.map((c) => `
              <tr><td>${esc(c.text)}</td><td><span class="c-pill g-${c.grade}">${gradeOf(c.grade).label}</span></td>
              <td>${[...c.supports, ...c.disputes].map((id) => `<span class="c-src">${esc(doc(id).name)}</span>`).join("") || '<span class="c-nosrc">None</span>'}</td></tr>`).join("")}
            </tbody>
          </table>
        </section>
        <section class="c-card c-places">
          <h2>Places</h2>
          <ol>${C.places.map((p) => `<li><b>${esc(p.name)}</b><span>${esc(p.date)}</span></li>`).join("")}</ol>
        </section>
      </div>
    </section>
  </div>`;
}

const LOOKS = { a: lookA, b: lookB, c: lookC };
function render() {
  document.getElementById("stage").innerHTML = LOOKS[state.look]();
  document.querySelectorAll(".pick-tabs button").forEach((b) => b.setAttribute("aria-selected", String(b.dataset.look === state.look)));
}
document.addEventListener("click", (event) => {
  const t = event.target.closest("[data-look],[data-claim],[data-drawer],[data-filter],a[href='#']");
  if (!t) return;
  if (t.matches("a")) return event.preventDefault();
  if (t.dataset.look) state.look = t.dataset.look;
  if (t.dataset.drawer) state.drawer = t.dataset.drawer;
  if (t.dataset.filter) state.filter = t.dataset.filter;
  if (t.dataset.claim) state.claim = t.dataset.claim;
  render();
  if (t.dataset.claim && window.innerWidth < 900) document.getElementById("b-detail").scrollIntoView({ behavior: "smooth", block: "start" });
  if (t.dataset.look) window.scrollTo(0, 0);
});
document.addEventListener("keydown", (event) => {
  const row = event.target.closest("tr[data-claim]");
  if (row && (event.key === "Enter" || event.key === " ")) { event.preventDefault(); row.click(); }
});
render();
