"use strict";
/* ---------- utilidades ---------- */
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const e = v => String(v ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
const pad = n => String(n).padStart(2, "0");
const clamp = (n, a, b) => Math.min(b, Math.max(a, n));
/* los colores de la primera versión se muestran con su equivalente de la paleta actual; el dato guardado no cambia */
const OLD = { "#d81b7f": "#a81c32", "#17101a": "#6b4433", "#ff8cc3": "#d98583", "#7b52c4": "#80678f", "#0f8f88": "#4f7a74", "#c27a00": "#b57f25", "#c2293f": "#7a1428", "#2f6fd0": "#4f7596", "#5d8a1f": "#5f7a45", "#8a7a86": "#8c7462", "#ffd1e6": "#f7d3cd", "#e8d9f7": "#e9dbe6", "#d6f2ec": "#dfe6cd", "#fff0b8": "#f8e3b0", "#2b1a2c": "#6d1424" };
const color = c => /^#[0-9a-f]{6}$/i.test(c || "") ? OLD[c.toLowerCase()] || c : "#a81c32";
const inkOn = c => { const n = parseInt(color(c).slice(1), 16); return ((n >> 16) * .299 + (n >> 8 & 255) * .587 + (n & 255) * .114) > 150 ? "#3a1f1d" : "#fff"; };
const link = u => { u = String(u || "").trim(); if (u && !/^[a-z]+:/i.test(u)) u = "https://" + u; return /^https:\/\//i.test(u) ? u : ""; };
const norm = s => String(s ?? "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
const plural = (n, a, b) => n + " " + (n === 1 ? a : b);
const sum = (a, f) => a.reduce((t, x) => t + (+f(x) || 0), 0);
const by = f => (a, b) => { const x = f(a), y = f(b); return x < y ? -1 : x > y ? 1 : 0; };

/* ---------- fechas (siempre locales) ---------- */
const DIAS = ["domingo", "lunes", "martes", "miércoles", "jueves", "viernes", "sábado"];
const DIA3 = ["dom", "lun", "mar", "mié", "jue", "vie", "sáb"];
const MESES = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];
const iso = d => d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate());
const today = () => iso(new Date());
const hm = d => pad(d.getHours()) + ":" + pad(d.getMinutes());
const dn = s => { const [y, m, d] = s.split("-").map(Number); return Date.UTC(y, m - 1, d) / 864e5; };
const nd = n => new Date(n * 864e5).toISOString().slice(0, 10);
const addD = (s, n) => nd(dn(s) + n);
const wd = s => (dn(s) + 4) % 7;
const monday = s => addD(s, -((wd(s) + 6) % 7));
const mlen = ym => { const [y, m] = ym.split("-").map(Number); return new Date(y, m, 0).getDate(); };
const addM = (ym, n) => { const [y, m] = ym.split("-").map(Number), d = new Date(y, m - 1 + n, 1); return d.getFullYear() + "-" + pad(d.getMonth() + 1); };
const addMonths = (s, n) => { const ym = addM(s.slice(0, 7), n); return ym + "-" + pad(Math.min(+s.slice(8), mlen(ym))); };
const isDate = s => /^\d{4}-\d\d-\d\d$/.test(s || "");
const fDate = (s, long) => { if (!isDate(s)) return ""; const m = MESES[+s.slice(5, 7) - 1], y = s.slice(0, 4) === today().slice(0, 4) ? "" : (long ? " de " : " ") + s.slice(0, 4); return long ? `${DIAS[wd(s)]} ${+s.slice(8)} de ${m}${y}` : `${DIA3[wd(s)]} ${+s.slice(8)} ${m.slice(0, 3)}${y}`; };
const fMonth = ym => MESES[+ym.slice(5, 7) - 1] + " " + ym.slice(0, 4);
const cap = s => s.charAt(0).toUpperCase() + s.slice(1);
const rel = s => { const n = dn(s) - dn(today()); return n === 0 ? "hoy" : n === 1 ? "mañana" : n === -1 ? "ayer" : n > 1 ? `en ${n} días` : `hace ${-n} días`; };
const mins = t => { const [h, m] = (t || "0:0").split(":").map(Number); return h * 60 + m; };
const tm = m => pad(Math.floor(m / 60) % 24) + ":" + pad(m % 60);

/* ---------- repeticiones: {f:D|W|M|Y, n, days:[0-6], until} ---------- */
function hits(it, n) {
  const s = dn(it.date), r = it.rep;
  if (n < s || (it.ex || []).includes(nd(n))) return false;
  if (!r || !r.f) return n === s;
  if (r.until && n > dn(r.until)) return false;
  const i = r.n || 1;
  if (r.f === "D") return (n - s) % i === 0;
  if (r.f === "W") {
    const days = r.days?.length ? r.days : [(s + 4) % 7], wk = x => Math.floor((x + 3) / 7);
    return days.includes((n + 4) % 7) && (wk(n) - wk(s)) % i === 0;
  }
  const a = nd(s), b = nd(n);
  if (a.slice(8) !== b.slice(8)) return false;
  const md = (+b.slice(0, 4) - +a.slice(0, 4)) * 12 + (+b.slice(5, 7) - +a.slice(5, 7));
  return r.f === "M" ? md % i === 0 : md % (12 * i) === 0;
}
function occ(it, from, to) {
  if (!isDate(it.date)) return [];
  const span = it.end && it.end > it.date ? dn(it.end) - dn(it.date) : 0;
  if (!it.rep?.f) return it.date <= to && addD(it.date, span) >= from ? [it.date] : [];
  const out = [];
  for (let n = Math.max(dn(from) - span, dn(it.date)); n <= dn(to); n++) if (hits(it, n)) out.push(nd(n));
  return out;
}

/* ---------- almacenamiento ----------
   local: IndexedDB de este navegador (funciona sin cuenta y sin internet).
   Si config.js tiene un repositorio, sync.js combina esa copia con GitHub.
   claude: base privada de la cuenta, cuando la app se abre como vista previa dentro de Claude. */
const COLS = ["tasks", "events", "cats", "notes", "counts", "links", "projects", "contacts", "docs", "mails", "checks", "subjects", "exams", "papers", "habits", "hlog", "tx", "budgets", "bills", "debts", "savings", "goals", "focus", "settings"];
const S = Object.fromEntries(COLS.map(c => [c, new Map()]));
const inClaude = !!window.claude?.use;
if (!inClaude) { const m = document.createElement("meta"); m.httpEquiv = "Content-Security-Policy"; m.content = "script-src 'self'; connect-src 'self' https://api.github.com https://fonts.googleapis.com https://fonts.gstatic.com; object-src 'none'; base-uri 'none'; form-action 'none'"; document.head.append(m); }
const store = { mode: "wait", kind: "local", stale: false, db: null, root: "", assets: null, dl: null, loaded: new Set(), chain: {} };
const L = c => [...S[c].values()];
const G = (c, id) => S[c].get(id);
const plain = o => JSON.parse(JSON.stringify(o));
const isObj = v => v && typeof v === "object" && !Array.isArray(v);
const merge = (a, b) => { const o = { ...a }; for (const k in b) o[k] = isObj(b[k]) && isObj(o[k]) ? merge(o[k], b[k]) : b[k]; return o; };

/* IndexedDB: un registro por elemento, con clave "colección/id" */
const idb = {
  open() { return this.p ||= new Promise((ok, no) => { const r = indexedDB.open("tuki-proyect", 1); r.onupgradeneeded = () => r.result.createObjectStore("docs"); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); }); },
  async run(mode, fn) { const d = await this.open(); return new Promise((ok, no) => { const t = d.transaction("docs", mode), q = fn(t.objectStore("docs")); t.oncomplete = () => ok(q?.result); t.onerror = t.onabort = () => no(t.error); }); },
  set(k, v) { return this.run("readwrite", s => s.put(v, k)); },
  del(k) { return this.run("readwrite", s => s.delete(k)); },
  clear() { return this.run("readwrite", s => s.clear()); },
  async all() { const d = await this.open(); return new Promise((ok, no) => { const out = [], r = d.transaction("docs").objectStore("docs").openCursor(); r.onsuccess = () => { const c = r.result; if (c) { out.push([c.key, c.value]); c.continue(); } else ok(out); }; r.onerror = () => no(r.error); }); }
};
const chan = "BroadcastChannel" in window ? new BroadcastChannel("tuki") : null;
if (chan) chan.onmessage = () => store.mode === "local" && loadLocal();

const ref = (c, id) => store.db.collection(store.root + c).doc(id);
const ERR = { quota_exceeded: "Se llenó el espacio de tu agenda. Borrá registros viejos o fotos.", revoked: "Se cortó la conexión con tus datos. Recargá la página.", resource_exhausted: "Demasiados cambios seguidos. Esperá unos segundos.", invalid_argument: "Ese dato no se pudo guardar.", QuotaExceededError: "Este dispositivo se quedó sin espacio. Borrá fotos o registros viejos." };
const fail = x => { toast(ERR[x?.code] || ERR[x?.name] || "No se pudo guardar el último cambio. Probá de nuevo."); console.warn("guardar", x?.code || x?.name, x?.message); };
function write(c, id, op) {
  if (store.mode === "local") {
    seq++; const p = op.del ? idb.run("readwrite", s => { s.delete(c + "/" + id); if (cloudOn()) s.put(op.del, "_del/" + c + "/" + id); }) : idb.set(c + "/" + id, op.full);
    return p.then(() => { chan?.postMessage(1); markDirty(c); }).catch(fail);
  }
  const k = c + "/" + id, r = ref(c, id), go = async () => {
    if (op.del) return r.delete(); if (!op.part) return r.set(op.full);
    try { await r.update(op.part); } catch (x) { if (x?.code !== "invalid_argument" || (await r.get()).exists) throw x; await r.set(op.full); }
  };
  return store.chain[k] = (store.chain[k] || Promise.resolve()).then(() => go().catch(async x => { if (x?.code !== "unavailable") throw x; await new Promise(q => setTimeout(q, 600 + Math.random() * 900)); await go(); })).catch(fail);
}
const stamp = o => Math.max(Date.now(), (o?._u || 0) + 1);
let seq = 0;
const ready = () =>  store.mode !== "wait" || (toast("La agenda todavía se está abriendo. Probá en un segundo."), false);
function put(c, o) {
  if (!ready()) return null;
  o = plain({ ...o, id: o.id || uid(), at: o.at || Date.now(), _u: stamp(S[c].get(o.id) || o) }); S[c].set(o.id, o); write(c, o.id, { full: o }); paint(); return o;
}
function patch(c, id, p) {
  if (!ready()) return;
  p = plain({ ...p, _u: stamp(S[c].get(id)) }); const full = merge(S[c].get(id) || { id, at: Date.now() }, p); S[c].set(id, full);
  write(c, id, { part: { id, ...p }, full }); paint();
}
function drop(c, id, quiet) {
  const old = S[c].get(id); if (!old || !ready()) return; S[c].delete(id); write(c, id, { del: stamp(old) });
  paint(); if (!quiet) toast("Eliminado", { label: "Deshacer", fn: () => put(c, old) });
}
async function loadLocal() {
  let rows = [], n; try { do { n = seq; rows = await idb.all(); } while (n !== seq); } catch (x) { toast("Este navegador no deja guardar datos (¿modo privado?). Lo que cargues se pierde al cerrar."); }
  for (const c of COLS) S[c] = new Map();
  for (const [k, v] of rows) { const i = k.indexOf("/"), c = k.slice(0, i); if (S[c]) S[c].set(k.slice(i + 1), v); }
  store.mode = "local"; store.kind = "local"; status(); paint();
}
function subscribe(db, root) {
  Object.assign(store, { kind: "claude", db, root }); const timer = setTimeout(() => { store.stale = true; status(); paint(); }, 10000);
  for (const c of COLS) db.collection(root + c).onSnapshot(q => {
    S[c] = new Map(q.docs.map(d => [d.id, { ...d.data(), id: d.id }])); if (!q.metadata.fromCache) store.loaded.add(c);
    if (store.loaded.size === COLS.length) { clearTimeout(timer); store.stale = false; store.mode = "cloud"; }
    status(); paint();
  }, x => { clearTimeout(timer); store.dead = true; console.warn("leer", c, x?.code); status(); paint(); });
}
async function connect() {
  if (inClaude) {
    const use = n => window.claude.use(n).catch(() => null);
    use("downloads").then(d => { store.dl = d; }); use("assets").then(a => { store.assets = a; });
    const [db, user] = await Promise.all([use("db"), use("user")]), id = db && user ? await user.id() : null;
    if (id) return subscribe(db, `data/users/${id}/lists/`);
  }
  await loadLocal(); if (cloudOn()) sync();
}
const THEMES = { cereza: ["Cereza", "#a81c32", "#eeb0a9", "#faeee0", "#7c1024", "#4d0f1a"], frutilla: ["Frutillas con crema", "#bd3a52", "#f4bcbd", "#fdefec", "#8f2439", "#5f1a2b"], terciopelo: ["Rosa de terciopelo", "#7d1730", "#d9a3a0", "#f3e7da", "#5c0d20", "#37101a"], jardin: ["Jardín", "#4f6b3a", "#c5d1a3", "#f5f1e0", "#39502a", "#2a3a22"] };
const PAPERS = { puntos: "Punteado", cuadros: "Vichy", liso: "Liso", textura: "Lino" };
const SECT = { facu: "Facultad", trab: "Trabajos y contactos", habitos: "Hábitos", finanzas: "Finanzas", metas: "Metas y vision board" };
const DEF = { name: "", app: "Tuki Proyect", phrase: "", theme: "cereza", paper: "puntos", hide: {}, cur: "ARS", total: 0, pass: 4, promo: 7, remind: 15 };
const cfg = () => { const c = { ...DEF, ...(G("settings", "main") || {}) }; c.hide ||= {}; if (!THEMES[c.theme]) c.theme = "cereza"; c.acad = !c.hide.facu; return c; };
const setCfg = p => patch("settings", "main", p);

/* categorías y accesos: los de fábrica se pueden pisar u ocultar */
const PAL = ["#a81c32", "#6b4433", "#d98583", "#80678f", "#4f7a74", "#b57f25", "#7a1428", "#4f7596", "#5f7a45", "#8c7462"];
const CATS0 = [["facu", "Facultad", "#a81c32"], ["estudio", "Estudio", "#80678f"], ["citas", "Citas y turnos", "#4f7a74"], ["eventos", "Eventos", "#d98583"], ["personal", "Personal", "#6b4433"]].map(([id, name, color]) => ({ id, name, color }));
const LINKS0 = [["gmail", "Gmail", "https://mail.google.com"], ["gcal", "Google Calendar", "https://calendar.google.com"], ["drive", "Drive", "https://drive.google.com"], ["wa", "WhatsApp", "https://web.whatsapp.com"], ["spoti", "Spotify", "https://open.spotify.com"], ["yt", "YouTube", "https://www.youtube.com"]].map(([id, name, url]) => ({ id, name, url }));
const over = (c, d) => [...d.map(x => G(c, x.id) || x), ...L(c).filter(x => !d.some(y => y.id === x.id))].filter(x => !x.hidden);
const cats = () => over("cats", CATS0), links = () => over("links", LINKS0);
const cat = id => G("cats", id) || CATS0.find(x => x.id === id) || { name: "Sin categoría", color: "#8c7462" };
const subj = id => G("subjects", id);

/* ---------- lógica de tareas ---------- */
const taskDone = (t, d) => t.rep?.f ? (t.dones || []).includes(d) : !!t.done;
function toggleTask(id, d) {
  const t = G("tasks", id); if (!t) return;
  if (t.rep?.f) { const has = (t.dones || []).includes(d); patch("tasks", id, { dones: has ? t.dones.filter(x => x !== d) : [...(t.dones || []), d].slice(-800) }); }
  else patch("tasks", id, { done: !t.done, doneAt: t.done ? null : today() });
}
const PR = { 3: "Alta", 2: "Media", 1: "Baja" };
const tsort = (a, b) => (a.done - b.done) || (a.date || "9").localeCompare(b.date || "9") || (a.time || "99").localeCompare(b.time || "99") || (b.prio || 2) - (a.prio || 2);
/* instancias de tareas en un rango */
function taskIn(from, to) {
  const out = []; for (const t of L("tasks")) if (t.date) for (const d of occ(t, from, to)) out.push({ ...t, date: d, done: taskDone(t, d) });
  return out.sort(tsort);
}
const overdue = () => L("tasks").filter(t => t.date && !t.rep?.f && !t.done && t.date < today()).sort(tsort);
const doneOn = d => L("tasks").reduce((n, t) => n + (t.rep?.f ? (t.dones || []).includes(d) : !!t.done && t.doneAt === d), 0);
function dayStat(d = today()) { const l = [...taskIn(d, d), ...(d === today() ? overdue() : [])], done = l.filter(t => t.done).length; return { all: l.length, done, left: l.length - done, pct: l.length ? Math.round(done / l.length * 100) : 0 }; }

/* ---------- agregador del calendario ---------- */
const SRC = { event: "Eventos", task: "Tareas", clase: "Clases", exam: "Exámenes y entregas", pay: "Pagos", other: "Metas y fechas" };
const billDue = (b, ym) => ym + "-" + pad(Math.min(b.day || 1, mlen(ym)));
function agenda(from, to, srcs) {
  const out = [], on = s => !srcs || srcs.includes(s), ac = cfg().acad;
  if (on("event")) for (const v of L("events")) for (const d of occ(v, from, to)) { const span = v.end > v.date ? dn(v.end) - dn(v.date) : 0; out.push({ src: "event", col: "events", id: v.id, title: v.title, date: d, end: addD(d, span), time: v.time, to: v.to, color: v.color || cat(v.cat).color, sub: v.place || cat(v.cat).name, remind: v.remind }); }
  if (on("task")) for (const t of taskIn(from, to)) out.push({ src: "task", col: "tasks", id: t.id, title: t.title, date: t.date, end: t.date, time: t.time, color: cat(t.cat).color, sub: "Tarea", done: t.done, remind: t.time ? cfg().remind : null });
  if (ac && on("clase")) for (const m of L("subjects")) if (m.status !== "aprobada") (m.slots || []).forEach(s => {
    const base = m.from || iso(new Date(m.at || Date.now())); if (!s.from) return;
    for (const d of occ({ date: base, rep: { f: "W", days: [+s.d], until: m.to } }, from, to)) out.push({ src: "clase", col: "subjects", id: m.id, title: m.name, date: d, end: d, time: s.from, to: s.to, color: m.color, sub: "Clase" + (s.room ? " · " + s.room : "") });
  });
  if (ac && on("exam")) for (const x of L("exams")) if (x.date >= from && x.date <= to) out.push({ src: "exam", col: "exams", id: x.id, title: x.title, date: x.date, end: x.date, time: x.time, color: subj(x.subject)?.color || "#a81c32", sub: [KIND[x.kind], subj(x.subject)?.name].filter(Boolean).join(" · "), done: x.done, remind: 1440, big: 1 });
  if (on("exam")) for (const p of L("projects")) if (p.due >= from && p.due <= to) out.push({ src: "exam", col: "projects", id: p.id, title: p.title, date: p.due, end: p.due, color: p.color, sub: "Entrega de trabajo", done: p.status === "listo", big: 1 });
  if (on("pay")) {
    for (let ym = from.slice(0, 7); ym <= to.slice(0, 7); ym = addM(ym, 1)) for (const b of L("bills")) { const d = billDue(b, ym); if (d >= from && d <= to && ym >= (b.from || "")) out.push({ src: "pay", col: "bills", id: b.id, title: b.name, date: d, end: d, color: "#b57f25", sub: "Pago · " + money(b.amount, b.cur), done: !!b.paid?.[ym] }); }
    for (const b of L("debts")) for (let k = b.paid || 0; k < b.n; k++) { const d = addMonths(b.first, k); if (d > to) break; if (d >= from) out.push({ src: "pay", col: "debts", id: b.id, title: `${b.name} (cuota ${k + 1}/${b.n})`, date: d, end: d, color: "#b57f25", sub: "Cuota · " + money(b.amount, b.cur) }); }
  }
  if (on("other")) {
    for (const g of L("goals")) if (g.date >= from && g.date <= to) out.push({ src: "other", col: "goals", id: g.id, title: g.title, date: g.date, end: g.date, color: "#d98583", sub: "Meta", done: g.done });
    for (const g of L("counts")) if (g.date >= from && g.date <= to) out.push({ src: "other", col: "counts", id: g.id, title: g.title, date: g.date, end: g.date, color: "#d98583", sub: "Fecha importante" });
    for (const g of L("docs")) if (g.due >= from && g.due <= to) out.push({ src: "other", col: "docs", id: g.id, title: g.title, date: g.due, end: g.due, color: "#d98583", sub: "Vence documento" });
  }
  return out.sort(by(x => x.date + (x.time || "00:00")));
}
const KIND = { parcial: "Parcial", final: "Final", tp: "Trabajo práctico", entrega: "Entrega", oral: "Oral", recu: "Recuperatorio" };
const money = (n, c) => (c === "USD" ? "US$ " : "$ ") + (+n || 0).toLocaleString("es-AR", { maximumFractionDigits: 2 });

/* ---------- archivos ---------- */
async function save(filename, data) {
  if (!inClaude) {
    const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([data], { type: filename.endsWith(".ics") ? "text/calendar" : "application/octet-stream" })); a.download = filename; document.body.append(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 20000); toast("Archivo descargado: " + filename); return;
  }
  if (!store.dl) { toast("La descarga no está disponible en esta vista previa."); return; }
  try { await store.dl.save({ filename, data }); toast("Archivo listo: " + filename); }
  catch (x) { if (x?.code !== "declined") toast("No se pudo guardar el archivo en esta vista previa."); }
}
const csv = rows => "\ufeff" + rows.map(r => r.map(v => { v = typeof v === "number" ? String(v).replace(".", ",") : String(v ?? ""); if (/^[=+@]|^-(?!\d)/.test(v)) v = "'" + v; return /[";\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; }).join(";")).join("\r\n");
/* Las fotos se achican antes de guardarse, para que entren en el dispositivo y en la nube */
async function upImg(file) {
  const bmp = await createImageBitmap(file), k = Math.min(1, (cloudOn() ? 800 : 1000) / Math.max(bmp.width, bmp.height)), c = document.createElement("canvas");
  c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k);
  const x = c.getContext("2d"); x.fillStyle = "#fff"; x.fillRect(0, 0, c.width, c.height); x.drawImage(bmp, 0, 0, c.width, c.height);
  if (store.assets) return (await store.assets.upload(await new Promise(r => c.toBlob(r, "image/jpeg", .85)))).id;
  let q = .8, u; do { u = c.toDataURL("image/jpeg", q); q -= .15; } while (u.length > (cloudOn() ? 2e5 : 4e5) && q > .2); return u;
}
const img = v => /^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(v || "") ? v : /^[\w.-]+$/.test(v || "") ? "/_blob/" + v : "";
