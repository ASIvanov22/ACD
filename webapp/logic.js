/* Логика на CRM асистента без потребителски интерфейс.
   Същите стъпки като app_logic в notebook-а (раздел 6.2): суров вход -> preprocessing.json -> вектор -> модел -> резултат.
   Файлът се зарежда от index.html в браузъра и от test_logic.mjs в Node (за проверка спрямо notebook-а). */
(function (root) {
  "use strict";

  // Нормализира стойност от формата или CSV: махат се интервали и кавички, текстът става с малки букви.
  function clean(v) {
    if (v === undefined || v === null) return "";
    return String(v).trim().replace(/^"(.*)"$/, "$1").trim();
  }

  // Проверява суровия запис по input_fields. Връща {record, errors, warnings}.
  function validate(raw, prep) {
    const record = {}, errors = [], warnings = [];
    for (const f of prep.input_fields) {
      const v = clean(raw[f.name]);
      if (f.type === "number") {
        const x = Number(v.replace(",", "."));
        if (v === "" || !Number.isFinite(x)) { errors.push(`${f.label}: липсва или не е число`); continue; }
        if (x < f.min || x > f.max) { errors.push(`${f.label}: ${x} е извън обхвата на данните (${f.min}–${f.max})`); continue; }
        record[f.name] = x;
      } else {
        const s = v.toLowerCase();
        if (s === "") { record[f.name] = "unknown"; warnings.push(`${f.label}: празно, прието за „Неизвестно“`); continue; }
        if (!f.options.includes(s)) warnings.push(`${f.label}: непозната стойност „${v}“ (не се отчита)`);
        record[f.name] = s;
      }
    }
    return { record, errors, warnings };
  }

  // Подготовка на входа по правилата в preprocessing.features (същият ред като входа на модела).
  function encodeRecord(rec, prep) {
    const maps = prep.value_maps || {};
    return prep.features.map(function (f) {
      const v = rec[f.source];
      if (f.type === "numeric") {
        let x = Number(v);
        if (f.replace && x === f.replace.if_equals) x = f.replace.with;
        if (f.transform === "log1p") x = Math.log1p(x);
        return (x - f.mean) / f.std;
      }
      if (f.type === "onehot") {
        const m = (maps[f.source] || {})[v];
        return (m !== undefined ? m : v) === f.value ? 1 : 0;
      }
      if (f.type === "not_equal") return v !== f.value ? 1 : 0;
      return (Number(v) >= f.low && Number(v) < f.high) ? 1 : 0;   // bin
    });
  }

  // Температурно мащабиране: p_i ~ p_i^(1/T), после нормализация (подредбата на класовете не се променя).
  function applyTemperature(probs, T) {
    if (!T || T === 1) return probs.slice();
    const z = probs.map(p => Math.log(Math.max(p, 1e-12)) / T);
    const mx = Math.max.apply(null, z);
    const e = z.map(v => Math.exp(v - mx));
    const s = e.reduce((a, b) => a + b, 0);
    return e.map(v => v / s);
  }

  // От 11 вероятности до това, което вижда служителят.
  function postprocess(rawProbs, prep) {
    const p = applyTemperature(Array.from(rawProbs), prep.temperature || 1);
    const order = p.map((v, i) => i).sort((a, b) => p[b] - p[a]);
    const k = prep.top_k || 3;
    const top = order.slice(0, k).map(i => ({ job: prep.class_names[i], label: prep.class_labels[prep.class_names[i]], prob: p[i] }));
    const mass = top.reduce((a, t) => a + t.prob, 0);
    const levels = prep.confidence_levels || {};
    let status, level;
    if (mass < prep.reject_threshold) { status = "insufficient"; level = "ниска"; }
    else { status = "ok"; level = mass >= (levels.high || 1.01) ? "висока" : "средна"; }
    return { status, level, top3_mass: mass, top, probs: p };
  }

  // Прост CSV парсер: разделител ; или , (определя се по заглавния ред), стойности в кавички.
  function parseCSV(text) {
    text = text.replace(/^\uFEFF/, "").replace(/\r\n?/g, "\n");
    const first = text.split("\n", 1)[0];
    const sep = (first.split(";").length >= first.split(",").length) ? ";" : ",";
    const rows = [];
    let row = [], cell = "", q = false;
    for (let i = 0; i < text.length; i++) {
      const c = text[i];
      if (q) {
        if (c === '"' && text[i + 1] === '"') { cell += '"'; i++; }
        else if (c === '"') q = false;
        else cell += c;
      } else if (c === '"') q = true;
      else if (c === sep) { row.push(cell); cell = ""; }
      else if (c === "\n") { row.push(cell); rows.push(row); row = []; cell = ""; }
      else cell += c;
    }
    if (cell !== "" || row.length) { row.push(cell); rows.push(row); }
    const nonEmpty = rows.filter(r => r.some(v => v.trim() !== ""));
    if (!nonEmpty.length) return { header: [], records: [], sep };
    const header = nonEmpty[0].map(h => h.trim().toLowerCase());
    const records = nonEmpty.slice(1).map(r => Object.fromEntries(header.map((h, i) => [h, r[i] === undefined ? "" : r[i]])));
    return { header, records, sep };
  }

  function toCSV(header, rows) {
    const esc = v => { const s = String(v); return /[;"\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; };
    return [header.map(esc).join(";")].concat(rows.map(r => r.map(esc).join(";"))).join("\n");
  }

  const api = { clean, validate, encodeRecord, applyTemperature, postprocess, parseCSV, toCSV };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else root.CRMLogic = api;
})(typeof self !== "undefined" ? self : this);
