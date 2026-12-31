"use strict";
/* ---------- utilidades ---------- */
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const e = v => String(v ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
const pad = n => String(n).padStart(2, "0");
const clamp = (n, a, b) => Math.min(b, Math.max(a, n));
const color = c => /^#[0-9a-f]{6}$/i.test(c || "") ? c : "#d81b7f";
const inkOn = c => { const n = parseInt(color(c).slice(1), 16); return ((n >> 16) * .299 + (n >> 8 & 255) * .587 + (n & 255) * .114) > 165 ? "#17101a" : "#fff"; };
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
   cloud: Firebase, si config.js está completo y hay sesión iniciada. Sincroniza entre dispositivos.
   claude: base privada de la cuenta, cuando la app se abre como vista previa dentro de Claude. */
const COLS = ["tasks", "events", "cats", "notes", "counts", "links", "projects", "contacts", "docs", "mails", "checks", "subjects", "exams", "papers", "habits", "hlog", "tx", "budgets", "bills", "debts", "savings", "goals", "focus", "settings"];
const S = Object.fromEntries(COLS.map(c => [c, new Map()]));
const inClaude = !!window.claude?.use;
const store = { mode: "wait", kind: "local", stale: false, db: null, root: "", assets: null, dl: null, user: null, auth: null, loaded: new Set(), chain: {}, off: [], localCount: 0 };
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
const ERR = { quota_exceeded: "Se llenó el espacio de tu agenda. Borrá registros viejos o fotos.", revoked: "Se cortó la conexión con tus datos. Recargá la página.", resource_exhausted: "Demasiados cambios seguidos. Esperá unos segundos.", invalid_argument: "Ese dato no se pudo guardar.", "permission-denied": "La nube rechazó el cambio. Revisá las reglas de Firestore.", QuotaExceededError: "Este dispositivo se quedó sin espacio. Borrá fotos o registros viejos." };
const fail = x => { toast(ERR[x?.code] || ERR[x?.name] || "No se pudo guardar el último cambio. Probá de nuevo."); console.warn("guardar", x?.code || x?.name, x?.message); };
function write(c, id, op) {
  if (store.mode === "local") return idb[op.del ? "del" : "set"](c + "/" + id, op.full).then(() => chan?.postMessage(1)).catch(fail);
  if (store.kind === "firebase") { const r = ref(c, id); return (op.del ? r.delete() : op.part ? r.set(op.part, { merge: true }) : r.set(op.full)).catch(fail); }
  const k = c + "/" + id, r = ref(c, id), go = async () => {
    if (op.del) return r.delete(); if (!op.part) return r.set(op.full);
    try { await r.update(op.part); } catch (x) { if (x?.code !== "invalid_argument" || (await r.get()).exists) throw x; await r.set(op.full); }
  };
  return store.chain[k] = (store.chain[k] || Promise.resolve()).then(() => go().catch(async x => { if (x?.code !== "unavailable") throw x; await new Promise(q => setTimeout(q, 600 + Math.random() * 900)); await go(); })).catch(fail);
}
const ready = () => store.mode !== "wait" || (toast("La agenda todavía se está abriendo. Probá en un segundo."), false);
function put(c, o) {
  if (!ready()) return null;
  o = plain({ ...o, id: o.id || uid(), at: o.at || Date.now() }); S[c].set(o.id, o); write(c, o.id, { full: o }); paint(); return o;
}
function patch(c, id, p) {
  if (!ready()) return;
  p = plain(p); const full = merge(S[c].get(id) || { id, at: Date.now() }, p); S[c].set(id, full);
  write(c, id, { part: { id, ...p }, full }); paint();
}
function drop(c, id, quiet) {
  const old = S[c].get(id); if (!old || !ready()) return; S[c].delete(id); write(c, id, { del: 1 });
  paint(); if (!quiet) toast("Eliminado", { label: "Deshacer", fn: () => put(c, old) });
}
async function loadLocal() {
  let rows = []; try { rows = await idb.all(); } catch (x) { toast("Este navegador no deja guardar datos (¿modo privado?). Lo que cargues se pierde al cerrar."); }
  for (const c of COLS) S[c] = new Map();
  for (const [k, v] of rows) { const i = k.indexOf("/"), c = k.slice(0, i); if (S[c]) S[c].set(k.slice(i + 1), v); }
  store.mode = "local"; store.kind = "local"; status(); paint();
}
function subscribe(kind, db, root) {
  store.off.forEach(f => f()); store.off = []; store.loaded.clear(); Object.assign(store, { mode: "wait", kind, db, root, stale: false, dead: false });
  for (const c of COLS) S[c] = new Map();
  const seen = new Set(), timer = setTimeout(() => { store.stale = true; status(); }, 10000);
  for (const c of COLS) store.off.push(db.collection(root + c).onSnapshot(q => {
    S[c] = new Map(q.docs.map(d => [d.id, { ...d.data(), id: d.id }])); seen.add(c); if (!q.metadata.fromCache) store.loaded.add(c);
    /* Firebase guarda en cola sin internet, así que alcanza con la copia local; en Claude se espera la respuesta real */
    if ((kind === "firebase" ? seen : store.loaded).size === COLS.length) store.mode = "cloud";
    if (store.loaded.size === COLS.length) { clearTimeout(timer); store.stale = false; }
    status(); paint();
  }, x => { clearTimeout(timer); store.dead = true; console.warn("leer", c, x?.code); status(); }));
  store.off.push(() => clearTimeout(timer)); status(); paint();
}
const script = src => new Promise((ok, no) => { const s = document.createElement("script"); s.src = src; s.onload = ok; s.onerror = no; document.head.append(s); });
async function connect() {
  if (inClaude) {
    const use = n => window.claude.use(n).catch(() => null);
    use("downloads").then(d => { store.dl = d; }); use("assets").then(a => { store.assets = a; });
    const [db, user] = await Promise.all([use("db"), use("user")]), id = db && user ? await user.id() : null;
    return id ? subscribe("claude", db, `data/users/${id}/lists/`) : loadLocal();
  }
  await loadLocal();
  const cf = window.TUKI_FIREBASE; if (!cf?.apiKey) return;
  try {
    await script("lib/firebase-app-compat.js"); await Promise.all([script("lib/firebase-auth-compat.js"), script("lib/firebase-firestore-compat.js")]);
    firebase.initializeApp(cf); const db = firebase.firestore(); store.auth = firebase.auth(); store.auth.languageCode = "es";
    if (window.TUKI_EMULATOR) { db.useEmulator("127.0.0.1", 8080); store.auth.useEmulator("http://127.0.0.1:9099"); }
    await db.enablePersistence({ synchronizeTabs: true }).catch(() => {});
    store.auth.onAuthStateChanged(async u => {
      store.user = u; if (!u) { store.off.forEach(f => f()); store.off = []; return loadLocal(); }
      store.localCount = (await idb.all().catch(() => [])).length; subscribe("firebase", db, `users/${u.uid}/`);
    });
  } catch (x) { console.warn("firebase", x?.message); toast("No se pudo conectar con la nube. Seguís trabajando en este dispositivo."); }
}
/* pasa a la cuenta lo que se cargó antes de iniciar sesión; no pisa lo que ya está en la nube */
async function uploadLocal() {
  const rows = await idb.all(); let n = 0;
  for (const [k, v] of rows) { const i = k.indexOf("/"), c = k.slice(0, i); if (S[c] && !S[c].has(k.slice(i + 1))) { put(c, v); n++; } }
  await idb.clear(); store.localCount = 0; toast(plural(n, "elemento pasado", "elementos pasados") + " a tu cuenta"); status(); paint();
}
const THEMES = { rosa: ["Rosa Tuki", "#d81b7f", "#ff8cc3", "#ffe6f2", "#a80f5f"], violeta: ["Violeta embrujado", "#7b3fc4", "#c79bf2", "#f1e7fc", "#58269a"], vampiro: ["Rojo vampiro", "#c2203f", "#ff93a5", "#ffe8ec", "#8f1029"], laguna: ["Laguna negra", "#0b7f7a", "#6fd3cb", "#e0f6f3", "#075853"] };
const PAPERS = { puntos: "Punteado", cuadros: "Cuadriculado", liso: "Liso", textura: "Texturizado" };
const SECT = { facu: "Facultad", trab: "Trabajos y contactos", habitos: "Hábitos", finanzas: "Finanzas", metas: "Metas y vision board" };
const DEF = { name: "", app: "Tuki Proyect", phrase: "", theme: "rosa", paper: "puntos", hide: {}, cur: "ARS", total: 0, pass: 4, promo: 7, remind: 15 };
const cfg = () => { const c = { ...DEF, ...(G("settings", "main") || {}) }; c.hide ||= {}; c.acad = !c.hide.facu; return c; };
const setCfg = p => patch("settings", "main", p);

/* categorías y accesos: los de fábrica se pueden pisar u ocultar */
const PAL = ["#d81b7f", "#17101a", "#ff8cc3", "#7b52c4", "#0f8f88", "#c27a00", "#c2293f", "#2f6fd0", "#5d8a1f", "#8a7a86"];
const CATS0 = [["facu", "Facultad", "#d81b7f"], ["estudio", "Estudio", "#7b52c4"], ["citas", "Citas y turnos", "#0f8f88"], ["eventos", "Eventos", "#ff8cc3"], ["personal", "Personal", "#17101a"]].map(([id, name, color]) => ({ id, name, color }));
const LINKS0 = [["gmail", "Gmail", "https://mail.google.com"], ["gcal", "Google Calendar", "https://calendar.google.com"], ["drive", "Drive", "https://drive.google.com"], ["wa", "WhatsApp", "https://web.whatsapp.com"], ["spoti", "Spotify", "https://open.spotify.com"], ["yt", "YouTube", "https://www.youtube.com"]].map(([id, name, url]) => ({ id, name, url }));
const over = (c, d) => [...d.map(x => G(c, x.id) || x), ...L(c).filter(x => !d.some(y => y.id === x.id))].filter(x => !x.hidden);
const cats = () => over("cats", CATS0), links = () => over("links", LINKS0);
const cat = id => G("cats", id) || CATS0.find(x => x.id === id) || { name: "Sin categoría", color: "#8a7a86" };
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
  if (ac && on("exam")) for (const x of L("exams")) if (x.date >= from && x.date <= to) out.push({ src: "exam", col: "exams", id: x.id, title: x.title, date: x.date, end: x.date, time: x.time, color: subj(x.subject)?.color || "#d81b7f", sub: [KIND[x.kind], subj(x.subject)?.name].filter(Boolean).join(" · "), done: x.done, remind: 1440, big: 1 });
  if (on("exam")) for (const p of L("projects")) if (p.due >= from && p.due <= to) out.push({ src: "exam", col: "projects", id: p.id, title: p.title, date: p.due, end: p.due, color: p.color, sub: "Entrega de trabajo", done: p.status === "listo", big: 1 });
  if (on("pay")) {
    for (let ym = from.slice(0, 7); ym <= to.slice(0, 7); ym = addM(ym, 1)) for (const b of L("bills")) { const d = billDue(b, ym); if (d >= from && d <= to && ym >= (b.from || "")) out.push({ src: "pay", col: "bills", id: b.id, title: b.name, date: d, end: d, color: "#c27a00", sub: "Pago · " + money(b.amount, b.cur), done: !!b.paid?.[ym] }); }
    for (const b of L("debts")) for (let k = b.paid || 0; k < b.n; k++) { const d = addMonths(b.first, k); if (d > to) break; if (d >= from) out.push({ src: "pay", col: "debts", id: b.id, title: `${b.name} (cuota ${k + 1}/${b.n})`, date: d, end: d, color: "#c27a00", sub: "Cuota · " + money(b.amount, b.cur) }); }
  }
  if (on("other")) {
    for (const g of L("goals")) if (g.date >= from && g.date <= to) out.push({ src: "other", col: "goals", id: g.id, title: g.title, date: g.date, end: g.date, color: "#ff8cc3", sub: "Meta", done: g.done });
    for (const g of L("counts")) if (g.date >= from && g.date <= to) out.push({ src: "other", col: "counts", id: g.id, title: g.title, date: g.date, end: g.date, color: "#ff8cc3", sub: "Fecha importante" });
    for (const g of L("docs")) if (g.due >= from && g.due <= to) out.push({ src: "other", col: "docs", id: g.id, title: g.title, date: g.due, end: g.due, color: "#ff8cc3", sub: "Vence documento" });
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
  const bmp = await createImageBitmap(file), k = Math.min(1, 1000 / Math.max(bmp.width, bmp.height)), c = document.createElement("canvas");
  c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k);
  const x = c.getContext("2d"); x.fillStyle = "#fff"; x.fillRect(0, 0, c.width, c.height); x.drawImage(bmp, 0, 0, c.width, c.height);
  if (store.assets) return (await store.assets.upload(await new Promise(r => c.toBlob(r, "image/jpeg", .85)))).id;
  let q = .8, u; do { u = c.toDataURL("image/jpeg", q); q -= .15; } while (u.length > 4e5 && q > .2); return u;
}
const img = v => /^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(v || "") ? v : /^[\w.-]+$/.test(v || "") ? "/_blob/" + v : "";
