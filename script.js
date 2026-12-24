/* ==========================================================================
   Youth Perspectives on Gender Equality
   Every number on the page is computed here from data/survey-data.js.
   ========================================================================== */
(function () {
  "use strict";

  const D = window.SURVEY;
  if (!D) { console.error("Survey data not loaded"); return; }
  const ROWS = D.rows;
  const N = ROWS.length;
  const MIN_GROUP = 5;       // groups smaller than this are not shown separately (privacy + stability)
  const SMALL = 30;          // below this, show a caution flag

  /* ---------------- palette (validated: see README) ---------------- */
  const NA = "#4a4553";
  const R3 = ["#c4b0f4", "#8a6ad6", "#5b3f94"];
  const R2 = ["#c4b0f4", "#7f5ec8"];
  const R4 = ["#dacdf8", "#a98cec", "#7f5ec8", "#5b3f94"];
  const R5 = ["#553a8c", "#7453c0", "#9676e0", "#bba4f0", "#e0d5fa"];

  /* ---------------- variables ---------------- */
  const V = {
    gender: { label: "Gender", cats: ["Female", "Male"] },
    age: { label: "Age", cats: ["14-17", "18+ / other"], show: { "14-17": "14–17", "18+ / other": "18 and over / other", "18-20": "18–20", "20-25": "20–25" } },
    location: { label: "Location", cats: ["Big city", "Town / small city", "Rural area"] },
    occupation: { label: "Education / occupation", cats: ["Private school student", "Public school student", "International school student", "University student", "Employed"] },
    region: { label: "Region", cats: null },
    lang: { label: "Survey language", cats: ["en", "fr", "ar"], show: { en: "English", fr: "French", ar: "Arabic" } },
    harassment: { label: "Harassment", cats: ["Yes", "No", "Prefer not to say"], colors: [R2[0], R2[1], NA] },
    walkAlone: { label: "Walking alone", cats: ["Always", "Most of the time", "Rarely", "Never"], colors: R4 },
    curfew: { label: "Curfew", cats: ["Before 6 PM", "6-7 PM", "8-9 PM", "10 PM-midnight", "After midnight"], colors: R5,
      show: { "6-7 PM": "6–7 PM", "8-9 PM": "8–9 PM", "10 PM-midnight": "10 PM–midnight" } },
    beauty: { label: "Beauty pressure", cats: ["A lot", "Not that much", "None"], colors: R3,
      show: { "A lot": "A lot of pressure", "Not that much": "Not that much", "None": "None at all" } },
    bodyJudged: { label: "Judged for body", cats: ["Yes", "No", "Prefer not to say"], colors: [R2[0], R2[1], NA] },
    sibling: { label: "Treated differently from sibling", cats: ["Yes", "No"], colors: R2 },
    consentEd: { label: "Consent education", cats: ["Yes", "Barely", "No"], colors: R3 },
    knowsVictim: { label: "Knows a woman assaulted", cats: ["Yes", "No", "Prefer not to say"], colors: [R2[0], R2[1], NA] },
  };
  // the body question is published as a separate list, not linked to the other answers
  const BODY = D.bodyRows;
  const show = (field, v) => (V[field] && V[field].show && V[field].show[v]) || v;

  /* ---------------- helpers ---------------- */
  function count(rows, f) { const o = {}; rows.forEach(r => { if (r[f] != null) o[r[f]] = (o[r[f]] || 0) + 1; }); return o; }
  function share(rows, f, vals) {
    const valid = rows.filter(r => r[f] != null);
    const k = valid.filter(r => vals.includes(r[f])).length;
    return { k, n: valid.length, p: valid.length ? k / valid.length : NaN };
  }
  function median(a) { const s = a.slice().sort((x, y) => x - y); const m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; }
  function mean(a) { return a.reduce((x, y) => x + y, 0) / a.length; }
  function wilson(k, n) {
    if (!n) return [NaN, NaN];
    const z = 1.96, p = k / n, d = 1 + z * z / n;
    const c = (p + z * z / (2 * n)) / d, h = (z * Math.sqrt(p * (1 - p) / n + z * z / (4 * n * n))) / d;
    return [Math.max(0, c - h), Math.min(1, c + h)];
  }
  const by = (f, v) => r => r[f] === v;
  const pct = (p, d = 0) => isNaN(p) ? "–" : (p * 100).toFixed(d) + "%";
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  function el(tag, cls, html) { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; }
  function lum(hex) { const n = parseInt(hex.slice(1), 16); const c = [n >> 16, (n >> 8) & 255, n & 255].map(v => { v /= 255; return v <= .03928 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4); }); return .2126 * c[0] + .7152 * c[1] + .0722 * c[2]; }
  const inkOn = hex => lum(hex) > 0.28 ? "#0b0a0e" : "#ffffff";
  const fmtMed = v => Number.isInteger(v) ? String(v) : v.toFixed(1);

  /* ---------------- headline statistics ---------------- */
  const F = ROWS.filter(by("gender", "Female")), M = ROWS.filter(by("gender", "Male"));
  const eq = ROWS.map(r => r.equality);
  const ex = D.meta.exactDemographics;
  const vc = D.voices;
  const theme = (q, id) => vc[q].themes.find(t => t.id === id).count;
  const sibRows = ROWS.filter(r => r.sibling && r.sibling !== "Not applicable");
  const bodyRows = BODY, bF = BODY.filter(by("gender", "Female")), bM = BODY.filter(by("gender", "Male"));
  const comfy = ["Always", "Most of the time"];
  const before8 = ["Before 6 PM", "6-7 PM"];
  const top2 = (ex.region["Rabat-Salé-Kénitra"] || 0) + (ex.region["Casablanca-Settat"] || 0);

  const S = {
    n: N, nEn: ex.lang.en || 0, nFr: ex.lang.fr || 0, nAr: ex.lang.ar || 0,
    nF: F.length, nM: M.length,
    eqMedian: median(eq), eqMedF: median(F.map(r => r.equality)), eqMedM: median(M.map(r => r.equality)),
    eqMedHY: median(ROWS.filter(by("harassment", "Yes")).map(r => r.equality)),
    eqMedHN: median(ROWS.filter(by("harassment", "No")).map(r => r.equality)),
    eqLow5: eq.filter(v => v <= 5).length / N, eqLow5N: eq.filter(v => v <= 5).length,
    eqHighN: eq.filter(v => v >= 8).length, eq10N: eq.filter(v => v === 10).length,
    harassAll: share(ROWS, "harassment", ["Yes"]).p, harassAllN: share(ROWS, "harassment", ["Yes"]).k,
    harassF: share(F, "harassment", ["Yes"]).p, harassFN: share(F, "harassment", ["Yes"]).k,
    harassM: share(M, "harassment", ["Yes"]).p, harassMN: share(M, "harassment", ["Yes"]).k,
    walkF: share(F, "walkAlone", comfy).p, walkM: share(M, "walkAlone", comfy).p,
    walkNeverRarelyF: share(F, "walkAlone", ["Rarely", "Never"]).p,
    cur8F: share(F, "curfew", before8).p, cur8M: share(M, "curfew", before8).p,
    curMidF: share(F, "curfew", ["After midnight"]).p, curMidM: share(M, "curfew", ["After midnight"]).p,
    consentYes: share(ROWS, "consentEd", ["Yes"]).p, consentYesN: share(ROWS, "consentEd", ["Yes"]).k,
    consentBarely: share(ROWS, "consentEd", ["Barely"]).p, consentNo: share(ROWS, "consentEd", ["No"]).p,
    consentNot: share(ROWS, "consentEd", ["Barely", "No"]).p,
    knows: share(ROWS, "knowsVictim", ["Yes"]).p, knowsN: share(ROWS, "knowsVictim", ["Yes"]).k,
    knowsF: share(F, "knowsVictim", ["Yes"]).p, knowsM: share(M, "knowsVictim", ["Yes"]).p,
    nBody: bodyRows.length, bodyF: share(bF, "bodyJudged", ["Yes"]).p, bodyM: share(bM, "bodyJudged", ["Yes"]).p,
    nBodyF: share(bF, "bodyJudged", ["Yes"]).n, nBodyM: share(bM, "bodyJudged", ["Yes"]).n,
    beautyLotF: share(F, "beauty", ["A lot"]).p, beautyLotM: share(M, "beauty", ["A lot"]).p,
    sibN: sibRows.length, sibNA: ROWS.filter(by("sibling", "Not applicable")).length,
    sibYes: share(sibRows, "sibling", ["Yes"]).p,
    sibF: share(sibRows.filter(by("gender", "Female")), "sibling", ["Yes"]).p,
    sibM: share(sibRows.filter(by("gender", "Male")), "sibling", ["Yes"]).p,
    pAge1417: (ex.age["14-17"] || 0) / N, pPrivate: (ex.occupation["Private school student"] || 0) / N,
    pBigCity: (ex.location["Big city"] || 0) / N, pTop2: top2 / N,
    nRural: ex.location["Rural area"] || 0, nEmployed: ex.occupation["Employed"] || 0,
    momentN: vc.moment.n, momentF: vc.moment.female, momentM: vc.moment.male, bodyTextN: vc.body.n,
    thFamily: theme("moment", "family"), thMobility: theme("moment", "mobility"), thHousehold: theme("moment", "household"),
    bodyThinN: theme("body", "thin"), bodyHeavyN: theme("body", "heavy"),
  };
  document.querySelectorAll("[data-s]").forEach(node => {
    const v = S[node.dataset.s];
    if (v === undefined) { console.warn("Unknown statistic:", node.dataset.s); node.textContent = "–"; return; }
    const f = node.dataset.f;
    node.textContent = f === "pct0" ? pct(v) : f === "pct1" ? pct(v, 1) : f === "int" ? fmtMed(v) : String(v);
  });

  /* ---------------- tooltip ---------------- */
  const tip = document.getElementById("tip");
  function showTip(html, e) {
    tip.innerHTML = html; tip.hidden = false;
    let x, y;
    if (e && e.clientX != null && e.type.startsWith("mouse")) { x = e.clientX; y = e.clientY; }
    else { const b = e.target.getBoundingClientRect(); x = b.left + b.width / 2; y = b.top; }
    const w = tip.offsetWidth, h = tip.offsetHeight;
    tip.style.left = Math.min(window.innerWidth - w - 8, Math.max(8, x - w / 2)) + "px";
    tip.style.top = (y - h - 14 < 8 ? y + 18 : y - h - 14) + "px";
  }
  const hideTip = () => { tip.hidden = true; };
  function bindTip(node, html) {
    node.tabIndex = 0;
    node.setAttribute("aria-label", html.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim());
    node.addEventListener("mousemove", e => showTip(html, e));
    node.addEventListener("mouseleave", hideTip);
    node.addEventListener("focus", e => showTip(html, e));
    node.addEventListener("blur", hideTip);
  }
  window.addEventListener("scroll", hideTip, { passive: true });

  /* ---------------- chart building blocks ---------------- */
  function head(title, sub, right) {
    const h = el("div", "ch-head");
    const t = el("div"); t.appendChild(el("p", "ch-title", title)); if (sub) t.appendChild(el("p", "ch-sub", sub));
    h.appendChild(t); if (right) h.appendChild(right); return h;
  }
  function legend(field) {
    const ul = el("ul", "legend"); ul.setAttribute("aria-label", "Legend");
    V[field].cats.forEach((c, i) => ul.appendChild(el("li", null, `<i style="background:${V[field].colors[i]}"></i>${esc(show(field, c))}`)));
    return ul;
  }
  function tableToggle(card, buildTable) {
    const btn = el("button", "ch-table-btn", "View as table"); btn.type = "button"; btn.setAttribute("aria-expanded", "false");
    let wrap = null;
    btn.addEventListener("click", () => {
      if (wrap) { wrap.remove(); wrap = null; btn.textContent = "View as table"; btn.setAttribute("aria-expanded", "false"); return; }
      wrap = el("div", "table-wrap ch-table"); wrap.appendChild(buildTable()); card.appendChild(wrap);
      btn.textContent = "Hide table"; btn.setAttribute("aria-expanded", "true");
    });
    return btn;
  }
  function makeTable(headers, rows, numFrom = 1) {
    const t = el("table", "table");
    t.innerHTML = "<thead><tr>" + headers.map((h, i) => `<th scope="col"${i >= numFrom ? ' class="num"' : ""}>${esc(h)}</th>`).join("") + "</tr></thead>" +
      "<tbody>" + rows.map(r => "<tr>" + r.map((c, i) => i === 0 ? `<th scope="row">${esc(c)}</th>` : `<td class="num">${esc(c)}</td>`).join("") + "</tr>").join("") + "</tbody>";
    return t;
  }
  const grow = fn => requestAnimationFrame(() => requestAnimationFrame(fn));

  /* simple horizontal bar list (counts) */
  function hbars(container, items, total, opts = {}) {
    const wrap = el("div", "hb");
    const max = Math.max(...items.map(i => i.count), 1);
    const bars = [];
    items.forEach(it => {
      wrap.appendChild(el("div", "hb__label", (opts.indent && it.sub ? "<span style='color:var(--muted)'>" : "") + esc(it.label) + (opts.indent && it.sub ? "</span>" : "")));
      const tr = el("div", "hb__track");
      const b = el("div", "hb__bar"); if (it.sub) b.style.opacity = ".55";
      const val = el("span", "hb__val", `${it.count}<small> · ${pct(it.count / total, opts.dp || 0)}</small>`);
      tr.appendChild(b); tr.appendChild(val); wrap.appendChild(tr);
      bindTip(tr, `<b>${esc(it.label)}</b><br>${it.count} of ${total} (${pct(it.count / total, 1)})${it.extra ? "<br><span class='muted'>" + it.extra + "</span>" : ""}`);
      bars.push([b, it.count / max]);
    });
    container.appendChild(wrap);
    grow(() => bars.forEach(([b, f]) => { b.style.width = `calc(${(f * 100).toFixed(2)}% - ${f * 90}px)`; }));
  }

  /* 100% stacked rows. groups: [{label, rows, ref?}] */
  function stacked(container, field, groups, opts = {}) {
    const st = el("div", "st");
    const cats = V[field].cats, colors = V[field].colors;
    const pending = [];
    groups.forEach(g => {
      const c = count(g.rows, field);
      const n = cats.reduce((s, k) => s + (c[k] || 0), 0);
      const row = el("div", "st__row" + (g.ref ? " is-ref" : "") + (n < SMALL && !g.ref ? " is-small" : ""));
      const flag = n < SMALL && !g.ref ? `<span class="flag" title="Small sample: interpret cautiously">small n</span>` : "";
      row.appendChild(el("div", "st__label", `${esc(g.label)}${flag}<b>n = ${n}</b>`));
      const bar = el("div", "st__bar"); bar.setAttribute("role", "img");
      bar.setAttribute("aria-label", `${g.label}, n = ${n}: ` + cats.map(k => `${show(field, k)} ${pct((c[k] || 0) / n)}`).join(", "));
      cats.forEach((k, i) => {
        const v = c[k] || 0; if (!v) return;
        const p = v / n, ci = wilson(v, n);
        const seg = el("div", "st__seg");
        seg.style.background = colors[i]; seg.style.color = inkOn(colors[i]);
        seg.dataset.p = p;
        bindTip(seg, `<b>${esc(g.label)} · ${esc(show(field, k))}</b><br>${v} of ${n} (${pct(p, 1)})<br><span class="muted">95% CI ${pct(ci[0], 0)}–${pct(ci[1], 0)}${n < SMALL ? " · small sample" : ""}</span>`);
        bar.appendChild(seg);
      });
      row.appendChild(bar); st.appendChild(row);
      pending.push(bar);
    });
    container.appendChild(st);
    grow(() => pending.forEach(bar => {
      const w = bar.clientWidth, tall = bar.clientHeight >= 18;
      bar.querySelectorAll(".st__seg").forEach(s => {
        const p = +s.dataset.p; s.style.flexBasis = (p * 100) + "%";
        const label = pct(p);
        if (!opts.noLabels && tall && p * w >= label.length * 7.5 + 12) s.textContent = label;
      });
    }));
    return groups.map(g => { const c = count(g.rows, field); const n = cats.reduce((s, k) => s + (c[k] || 0), 0); return { g, c, n }; });
  }

  function groupsFor(dim, rows) {
    const cats = V[dim].cats;
    const out = [], hidden = [];
    cats.forEach(c => {
      const r = rows.filter(by(dim, c));
      if (!r.length) return;
      if (r.length < MIN_GROUP) hidden.push(`${show(dim, c)} (${r.length})`);
      else out.push({ label: show(dim, c), rows: r });
    });
    return { out, hidden };
  }

  function segControl(options, current, onChange, label = "Compare by") {
    const w = el("div", "seg-wrap");
    w.appendChild(el("span", "seg__label", label));
    const s = el("div", "seg"); s.setAttribute("role", "group"); s.setAttribute("aria-label", label);
    options.forEach(([k, l]) => {
      const b = el("button", null, esc(l)); b.type = "button"; b.setAttribute("aria-pressed", k === current);
      b.addEventListener("click", () => { s.querySelectorAll("button").forEach(x => x.setAttribute("aria-pressed", x === b)); onChange(k); });
      s.appendChild(b);
    });
    w.appendChild(s); return w;
  }

  /* comparison chart: a question split by a chosen demographic */
  const DIMS = [["gender", "Gender"], ["age", "Age"]];
  function compareChart(card, cfg) {
    let dim = "gender";
    const base = cfg.rows || (cfg.filter ? ROWS.filter(cfg.filter) : ROWS);
    const dims = cfg.dims || DIMS;
    function draw() {
      card.innerHTML = "";
      card.appendChild(head(cfg.title, cfg.sub, segControl(dims, dim, k => { dim = k; draw(); })));
      card.appendChild(legend(cfg.field));
      const { out, hidden } = groupsFor(dim, base);
      const groups = [{ label: cfg.allLabel || "All respondents", rows: base, ref: true }].concat(out);
      const res = stacked(card, cfg.field, groups);
      const foot = el("div", "ch-foot");
      foot.appendChild(el("span", null, (hidden.length ? `Not shown separately (fewer than ${MIN_GROUP}): ${esc(hidden.join(", "))}. ` : "") + (cfg.note || "")));
      foot.appendChild(tableToggle(card, () => makeTable(["Group", "n"].concat(V[cfg.field].cats.map(k => show(cfg.field, k))),
        res.map(r => [r.g.label, r.n].concat(V[cfg.field].cats.map(k => `${r.c[k] || 0} (${pct((r.c[k] || 0) / r.n)})`))))));
      card.appendChild(foot);
    }
    draw();
  }

  /* equality histogram */
  function eqHist(container, rows, opts = {}) {
    const c = {}; for (let i = 1; i <= 10; i++) c[i] = 0;
    rows.forEach(r => c[r.equality]++);
    const n = rows.length;
    const vals = Object.values(c);
    const max = Math.max(...vals.map(v => opts.pct ? v / n : v), 0.0001);
    const step = opts.pct ? (max > .3 ? .1 : .05) : (max > 30 ? 10 : 5);
    const top = Math.ceil(max / step) * step;
    const hist = el("div", "hist");
    const y = el("div", "hist__y");
    for (let t = 0; t <= top + 1e-9; t += step) y.appendChild(el("span", null, opts.pct ? Math.round(t * 100) + "%" : Math.round(t))).style.bottom = (t / top * 100) + "%";
    const plot = el("div", "hist__plot");
    for (let t = step; t <= top + 1e-9; t += step) { const g = el("div", "hist__grid"); g.style.bottom = (t / top * 100) + "%"; plot.appendChild(g); }
    const bars = [];
    for (let i = 1; i <= 10; i++) {
      const v = c[i], f = (opts.pct ? v / n : v) / top;
      const col = el("div", "hist__col");
      const cap = el("span", "cap", opts.pct ? (v ? pct(v / n) : "") : v || "");
      const b = el("div", "bar"); col.appendChild(b); col.appendChild(cap); b._cap = cap;
      bindTip(col, `<b>Rating ${i}</b><br>${v} of ${n} respondents (${pct(v / n, 1)})`);
      plot.appendChild(col); bars.push([b, f]);
    }
    hist.appendChild(y); hist.appendChild(plot);
    const x = el("div", "hist__x"); for (let i = 1; i <= 10; i++) x.appendChild(el("span", null, i));
    hist.appendChild(x);
    if (n) {
      const med = median(rows.map(r => r.equality));
      if (Number.isInteger(med)) x.children[med - 1].classList.add("is-med");
      const m = el("div", "hist__median"); const lab = el("span", null, "median " + fmtMed(med));
      lab.style.left = ((med - 0.5) / 10 * 100) + "%"; m.appendChild(lab); hist.appendChild(m);
    }
    hist.appendChild(el("div", "hist__xl", "<span>← very low equality</span><span>complete equality →</span>"));
    container.appendChild(hist);
    grow(() => bars.forEach(([b, f]) => { b.style.height = (f * 100).toFixed(2) + "%"; b._cap.style.bottom = `calc(${(f * 100).toFixed(2)}% + 5px)`; }));
    return c;
  }

  /* ---------------- individual charts ---------------- */
  const CHARTS = {};

  function demo(field, title, opts = {}) {
    return card => {
      const cts = ex[field];
      const cats = opts.order || Object.keys(cts).sort((a, b) => cts[b] - cts[a]);
      const items = cats.filter(k => cts[k]).map(k => ({ label: show(field, k), count: cts[k] }));
      card.appendChild(head(title, `Share of all ${N} respondents`));
      hbars(card, items, N);
      const foot = el("div", "ch-foot");
      foot.appendChild(el("span", null, opts.note || ""));
      foot.appendChild(tableToggle(card, () => makeTable([V[field].label, "Respondents", "Share"], items.map(i => [i.label, i.count, pct(i.count / N, 1)]))));
      card.appendChild(foot);
    };
  }
  CHARTS["demo-gender"] = demo("gender", "Gender", { order: ["Female", "Male", "Other / not stated"] });
  CHARTS["demo-age"] = demo("age", "Age group", { order: ["14-17", "18-20", "20-25", "Other"], note: "“Other” was an option in the French version only." });
  CHARTS["demo-location"] = demo("location", "Type of place", { order: V.location.cats });
  CHARTS["demo-occupation"] = demo("occupation", "Education / occupation", { order: V.occupation.cats });
  CHARTS["demo-region"] = demo("region", "Region", { note: "Morocco has 12 regions; respondents came from 10 of them." });
  CHARTS["demo-lang"] = demo("lang", "Survey language", { order: V.lang.cats });

  CHARTS["eq-hist"] = card => {
    card.appendChild(head("Rating of gender equality in Morocco", `Number of respondents giving each rating · n = ${N} · mean ${mean(eq).toFixed(1)}, median ${fmtMed(median(eq))}`));
    const c = eqHist(card, ROWS);
    const foot = el("div", "ch-foot");
    foot.appendChild(el("span", null, "1 = very low equality, 10 = complete equality. No respondent chose 9."));
    foot.appendChild(tableToggle(card, () => makeTable(["Rating", "Respondents", "Share"], Object.keys(c).map(k => [k, c[k], pct(c[k] / N, 1)]))));
    card.appendChild(foot);
  };
  // guard: keep the "No respondent chose 9" note honest
  if (ROWS.some(r => r.equality === 9)) console.warn("Update eq-hist note: some respondents chose 9");

  CHARTS["eq-groups"] = card => {
    let dim = "gender";
    const dims = [["gender", "Gender"], ["age", "Age"], ["harassment", "Harassment experience"]];
    function draw() {
      card.innerHTML = "";
      card.appendChild(head("Distribution of equality ratings by group", "Bars show the share of each group giving each rating (1–10); the white bar marks the median.",
        segControl(dims, dim, k => { dim = k; draw(); })));
      const cats = V[dim].cats;
      const groups = [{ label: "All respondents", rows: ROWS }], hidden = [];
      const HL = { "Yes": "Reported harassment", "No": "Did not report harassment", "Prefer not to say": "Preferred not to say" };
      const lab = k => dim === "harassment" ? HL[k] : show(dim, k);
      cats.forEach(k => { const r = ROWS.filter(by(dim, k)); if (!r.length) return; if (r.length < MIN_GROUP) hidden.push(`${lab(k)} (${r.length})`); else groups.push({ label: lab(k), rows: r }); });
      const stats = groups.map(g => {
        const c = Array(10).fill(0); g.rows.forEach(r => c[r.equality - 1]++);
        return { g, c, n: g.rows.length, med: median(g.rows.map(r => r.equality)), low: g.rows.filter(r => r.equality <= 5).length / g.rows.length };
      });
      const max = Math.max(...stats.flatMap(s => s.c.map(v => v / s.n)));
      const mh = el("div", "mh");
      mh.appendChild(el("div", "mh__head", "<span>Group</span><span>Ratings 1 → 10</span><span style='text-align:right'>Median</span><span style='text-align:right'>Rated ≤ 5</span>"));
      stats.forEach(s => {
        const row = el("div", "mh__row" + (s.n < SMALL ? " is-small" : ""));
        row.appendChild(el("div", "mh__label", `${esc(s.g.label)}${s.n < SMALL ? '<span class="flag">small n</span>' : ""}<b>n = ${s.n}</b>`));
        const cols = el("div", "mh__cols");
        s.c.forEach((v, i) => {
          const b = el("i", Math.floor(s.med) === i + 1 || Math.ceil(s.med) === i + 1 ? "is-med" : "");
          b.style.height = (v / s.n / max * 100) + "%";
          cols.appendChild(b);
        });
        bindTip(cols, `<b>${esc(s.g.label)}</b> (n = ${s.n})<br>` + s.c.map((v, i) => `${i + 1}: ${v}`).join(" · "));
        row.appendChild(cols);
        const m = el("div", "mh__num", fmtMed(s.med)); m.dataset.l = "Median"; row.appendChild(m);
        const l = el("div", "mh__num", pct(s.low)); l.dataset.l = "Rated ≤ 5:"; row.appendChild(l);
        mh.appendChild(row);
      });
      card.appendChild(mh);
      const foot = el("div", "ch-foot");
      foot.appendChild(el("span", null, (hidden.length ? `Not shown separately (fewer than ${MIN_GROUP}): ${esc(hidden.join(", "))}. ` : "") + "Differences describe this sample; see Methodology for the one test run on this comparison (by gender)."));
      foot.appendChild(tableToggle(card, () => makeTable(["Group", "n", "Median", "Mean", "Rated ≤ 5"].concat([1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(String)),
        stats.map(s => [s.g.label, s.n, fmtMed(s.med), mean(s.g.rows.map(r => r.equality)).toFixed(1), pct(s.low)].concat(s.c)))));
      card.appendChild(foot);
    }
    draw();
  };

  CHARTS["cmp-harassment"] = card => compareChart(card, { field: "harassment", title: "Experienced harassment or inappropriate behaviour because of gender", sub: "Share of each group" });
  CHARTS["cmp-beauty"] = card => compareChart(card, { field: "beauty", title: "Pressure regarding beauty standards", sub: "Share of each group" });
  CHARTS["cmp-body"] = card => compareChart(card, { field: "bodyJudged", title: "Ever been judged for their body", sub: "English & French versions only", rows: BODY, allLabel: "All (EN & FR)",
    note: "Arabic answers excluded: that version asked a different question." });
  CHARTS["cmp-walk"] = card => compareChart(card, { field: "walkAlone", title: "Comfortable walking alone in their neighbourhood", sub: "Share of each group" });
  CHARTS["cmp-knows"] = card => compareChart(card, { field: "knowsVictim", title: "Know a woman who was a victim of physical assault", sub: "Share of each group" });
  CHARTS["cmp-curfew"] = card => compareChart(card, { field: "curfew", title: "Curfew time when going out", sub: "Share of each group; darker = earlier" });
  CHARTS["cmp-sibling"] = card => compareChart(card, { field: "sibling", title: "Feel treated differently from an opposite-gender sibling", sub: "Respondents with such a sibling", filter: r => r.sibling && r.sibling !== "Not applicable", allLabel: "All with such a sibling" });
  CHARTS["cmp-consent"] = card => compareChart(card, { field: "consentEd", title: "Received proper education on relationships, consent and body autonomy", sub: "Share of each group" });

  CHARTS["walk-by-harass"] = card => {
    let who = "all";
    function draw() {
      card.innerHTML = "";
      card.appendChild(head("Comfort walking alone, by whether harassment was reported", null,
        segControl([["all", "All respondents"], ["female", "Female respondents only"]], who, k => { who = k; draw(); }, "Show")));
      card.appendChild(legend("walkAlone"));
      const base = who === "all" ? ROWS : F;
      const { out, hidden } = groupsFor("harassment", base);
      const labels = { "Yes": "Reported harassment", "No": "Did not report harassment", "Prefer not to say": "Preferred not to say" };
      out.forEach(g => { g.label = labels[g.label] || g.label; });
      const res = stacked(card, "walkAlone", out);
      const foot = el("div", "ch-foot");
      foot.appendChild(el("span", null, (hidden.length ? `Not shown (fewer than ${MIN_GROUP}): preferred not to say (${hidden.map(h => h.match(/\((\d+)\)/)[1]).join(", ")}). ` : "") + "Association only, not cause and effect."));
      foot.appendChild(tableToggle(card, () => makeTable(["Group", "n"].concat(V.walkAlone.cats), res.map(r => [r.g.label, r.n].concat(V.walkAlone.cats.map(k => `${r.c[k] || 0} (${pct((r.c[k] || 0) / r.n)})`))))));
      card.appendChild(foot);
    }
    draw();
  };

  function themeChart(q, title) {
    return card => {
      const t = vc[q];
      card.appendChild(head(title, `Number of written responses mentioning each theme · n = ${t.n} responses`));
      const items = t.themes.map(x => ({ label: x.label.replace(/^…of which: /, "↳ "), count: x.count, sub: /^…/.test(x.label),
        extra: `Female respondents: ${x.female} · Male respondents: ${x.male}` }));
      hbars(card, items, t.n, { indent: true });
      const foot = el("div", "ch-foot");
      foot.appendChild(el("span", null, q === "moment"
        ? `${t.uncoded} responses had no codable content (for example “-” or a joke); ${t.other} did not fit a recurring theme.`
        : "Themes not listed were mentioned by fewer than four respondents."));
      foot.appendChild(tableToggle(card, () => makeTable(["Theme", "Responses", "Female", "Male"], t.themes.map(x => [x.label, x.count, x.female, x.male]))));
      card.appendChild(foot);
    };
  }
  CHARTS["themes-moment"] = themeChart("moment", "Themes in descriptions of being treated differently");
  CHARTS["themes-body"] = themeChart("body", "Themes in descriptions of body judgement");

  /* lazy render with entrance animation */
  const renderCard = card => { const fn = CHARTS[card.dataset.chart]; if (fn && !card.dataset.done) { card.dataset.done = "1"; fn(card); } };
  const cards = document.querySelectorAll("[data-chart]");
  if ("IntersectionObserver" in window) {
    const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { renderCard(e.target); io.unobserve(e.target); } }), { rootMargin: "0px 0px 120px 0px" });
    cards.forEach(c => io.observe(c));
  } else cards.forEach(renderCard);

  /* ---------------- consent association table ---------------- */
  (function () {
    const t = document.getElementById("consent-assoc");
    const rows = V.consentEd.cats.map(k => {
      const r = ROWS.filter(by("consentEd", k));
      return [k === "Barely" ? "Barely" : k, r.length, fmtMed(median(r.map(x => x.equality))), mean(r.map(x => x.equality)).toFixed(1),
        pct(share(r, "harassment", ["Yes"]).p), pct(share(r, "walkAlone", comfy).p)];
    });
    t.replaceWith(makeTable(["Received proper consent education?", "n", "Median equality rating", "Mean rating", "Reported harassment", "Comfortable walking alone*"], rows));
    const note = el("p", "fine", "* Always or most of the time. Percentages are shares of each row’s respondents.");
    document.querySelector("#consent .table-wrap").after(note);
  })();

  /* ---------------- tests table ---------------- */
  (function () {
    const t = document.getElementById("tests-table");
    const fp = p => p < 0.001 ? "< 0.001" : p.toFixed(3);
    const rows = D.tests.map(x => [x.label, x.test, `${x.nF} / ${x.nM}`, fp(x.p), fp(x.pHolm), x.pHolm < 0.05 ? "Unlikely to be chance alone" : "Could plausibly be chance"]);
    t.replaceWith(makeTable(["Comparison (female vs male)", "Test", "n (F / M)", "p", "p (Holm-adjusted)", "Reading"], rows));
  })();

  /* ---------------- explorer ---------------- */
  (function () {
    const filters = {};
    const selects = document.querySelectorAll("[data-filter]");
    selects.forEach(sel => {
      const f = sel.dataset.filter, c = count(ROWS, f);
      sel.innerHTML = `<option value="">All</option>` + V[f].cats.filter(k => c[k]).map(k => `<option value="${esc(k)}">${esc(show(f, k))} (${c[k]})</option>`).join("");
      sel.addEventListener("change", () => { filters[f] = sel.value || null; sel.classList.toggle("is-set", !!sel.value); update(); });
    });
    document.getElementById("reset-filters").addEventListener("click", () => {
      selects.forEach(s => { s.value = ""; s.classList.remove("is-set"); filters[s.dataset.filter] = null; }); update();
    });
    const grid = document.getElementById("ex-grid"), nEl = document.getElementById("ex-n"), warn = document.getElementById("ex-warn");
    const QS = [
      ["harassment", "Experienced gender-based harassment or inappropriate behaviour"],
      ["walkAlone", "Comfortable walking alone in their neighbourhood"],
      ["curfew", "Curfew when going out"],
      ["beauty", "Pressure regarding beauty standards"],
      ["bodyJudged", "Ever been judged for their body", "English & French versions only"],
      ["sibling", "Treated differently from an opposite-gender sibling", "Only respondents with such a sibling"],
      ["consentEd", "Received proper education on relationships, consent and body autonomy"],
      ["knowsVictim", "Know a woman who was a victim of physical assault"],
    ];
    function valid(field, rows) { return rows.filter(r => r[field] != null && (field !== "sibling" || r.sibling !== "Not applicable")); }
    function update() {
      const match = r => Object.entries(filters).every(([f, v]) => !v || r[f] === v);
      const sel = ROWS.filter(match);
      const n = sel.length, active = Object.values(filters).some(Boolean);
      nEl.textContent = n;
      warn.hidden = true; warn.classList.remove("is-severe");
      grid.classList.remove("is-hidden");
      if (n < MIN_GROUP) {
        warn.hidden = false; warn.classList.add("is-severe");
        warn.textContent = n === 0 ? "No respondents match this selection." : `Fewer than ${MIN_GROUP} respondents match this selection. Results are hidden to protect anonymity, and percentages would not be meaningful.`;
        grid.innerHTML = ""; return;
      }
      if (n < SMALL) {
        warn.hidden = false; if (n < 10) warn.classList.add("is-severe");
        warn.textContent = `Small sample: interpret these results cautiously. With n = ${n}, one respondent changes a percentage by about ${Math.round(100 / n)} points.`;
      }
      grid.innerHTML = "";
      // equality
      const eqBox = el("div", "ex-q ex-q--wide");
      eqBox.appendChild(el("h4", null, "Rating of gender equality in Morocco (1–10)"));
      eqBox.appendChild(el("p", "ex-q__sub", active ? `Selection, n = ${n}. Bars show the share of the selection giving each rating.` : `All respondents, n = ${n}. Share giving each rating.`));
      const eqWrap = el("div", "ex-eq");
      eqHist(eqWrap, sel, { pct: true });
      const e = sel.map(r => r.equality);
      eqWrap.appendChild(el("div", "ex-eq__nums",
        `<div><b>${fmtMed(median(e))}</b>median${active ? ` <br>(all: ${fmtMed(median(eq))})` : ""}</div><div><b>${mean(e).toFixed(1)}</b>mean${active ? ` <br>(all: ${mean(eq).toFixed(1)})` : ""}</div><div><b>${pct(e.filter(v => v <= 5).length / n)}</b>rated ≤ 5${active ? ` <br>(all: ${pct(S.eqLow5)})` : ""}</div>`));
      eqBox.appendChild(eqWrap); grid.appendChild(eqBox);
      QS.forEach(([f, title, sub]) => {
        const box = el("div", "ex-q");
        box.appendChild(el("h4", null, esc(title)));
        const src = f === "bodyJudged" ? BODY : ROWS;
        const vs = valid(f, src.filter(match));
        box.appendChild(el("p", "ex-q__sub", (sub ? sub + " · " : "") + `n = ${vs.length}`));
        box.appendChild(legend(f));
        if (vs.length < MIN_GROUP) { box.appendChild(el("p", "fine", `Fewer than ${MIN_GROUP} respondents in this selection answered this question.`)); grid.appendChild(box); return; }
        const groups = [{ label: active ? "Selection" : "All", rows: vs }];
        if (active) groups.push({ label: "All respondents", rows: valid(f, src), ref: true });
        stacked(box, f, groups, {});
        grid.appendChild(box);
      });
    }
    update();
  })();

  /* ---------------- voices ---------------- */
  (function () {
    const LANG = { en: "English", fr: "French", ar: "Arabic" };
    function card(v) {
      const fig = el("figure", "quote");
      fig.dataset.theme = v.theme;
      const bq = el("blockquote"); bq.textContent = v.text;
      bq.lang = v.lang; if (v.lang === "ar") bq.dir = "rtl";
      fig.appendChild(bq);
      if (v.translation) {
        const tr = el("p", "tr"); tr.innerHTML = `<span>English translation (prepared for this site)</span>`;
        tr.appendChild(document.createTextNode(v.translation)); fig.appendChild(tr);
      }
      const who = v.gender === "Female" ? "Female respondent" : v.gender === "Male" ? "Male respondent" : "Respondent";
      fig.appendChild(el("figcaption", null, `Anonymous survey response · ${who} · Original in ${LANG[v.lang]}`));
      return fig;
    }
    const qm = document.getElementById("quotes-moment"), qb = document.getElementById("quotes-body");
    const ex = D.voices.excerpts;
    ex.filter(v => v.q === "moment").forEach(v => qm.appendChild(card(v)));
    ex.filter(v => v.q === "body").forEach(v => qb.appendChild(card(v)));
    // theme chips
    const chips = document.getElementById("chips-moment");
    const labels = Object.fromEntries(D.voices.moment.themes.map(t => [t.id, t.label]));
    const present = [...new Set(ex.filter(v => v.q === "moment").map(v => v.theme))];
    [["all", "All excerpts"]].concat(present.map(k => [k, labels[k]])).forEach(([k, l], i) => {
      const b = el("button", null, esc(l)); b.type = "button"; b.setAttribute("aria-pressed", i === 0);
      b.addEventListener("click", () => {
        chips.querySelectorAll("button").forEach(x => x.setAttribute("aria-pressed", x === b));
        qm.querySelectorAll(".quote").forEach(q => q.classList.toggle("is-out", k !== "all" && q.dataset.theme !== k));
      });
      chips.appendChild(b);
    });
  })();

  /* ---------------- navigation ---------------- */
  (function () {
    const toggle = document.querySelector(".nav__toggle"), links = document.getElementById("navlinks");
    toggle.addEventListener("click", () => {
      const open = toggle.getAttribute("aria-expanded") !== "true";
      toggle.setAttribute("aria-expanded", open); links.classList.toggle("is-open", open);
    });
    links.addEventListener("click", e => { if (e.target.tagName === "A") { toggle.setAttribute("aria-expanded", "false"); links.classList.remove("is-open"); } });
    const navA = [...links.querySelectorAll("a")];
    const secs = navA.map(a => document.querySelector(a.getAttribute("href")));
    const bar = document.querySelector(".nav__progress span");
    function onScroll() {
      const y = window.scrollY + window.innerHeight * 0.3;
      let idx = -1; secs.forEach((s, i) => { if (s && s.offsetTop <= y) idx = i; });
      navA.forEach((a, i) => a.classList.toggle("is-active", i === idx));
      const h = document.documentElement.scrollHeight - window.innerHeight;
      bar.style.width = (h > 0 ? window.scrollY / h * 100 : 0) + "%";
    }
    window.addEventListener("scroll", onScroll, { passive: true }); onScroll();

    // subtle entrance
    if ("IntersectionObserver" in window && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      const els = document.querySelectorAll(".sec-head, .finding, .chart-card, .block__text, .callout, .method, .cancannot, .summary-line, .explorer, .quote, .limits");
      const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add("is-in"); io.unobserve(e.target); } }), { rootMargin: "0px 0px -40px 0px" });
      els.forEach(x => { x.classList.add("reveal"); io.observe(x); });
    }
  })();
})();
