"use strict";
/* Armado general: menú, navegación, acciones, avisos y arranque */
const NAV = [["inicio", "Inicio", "home"], ["Agenda", "cal", [["tareas", "Tareas", "check"], ["calendario", "Calendario", "cal"], ["conectar", "Conectar calendarios", "link"]]],
  ["Facultad", "book", [["materias", "Materias", "book"], ["examenes", "Exámenes y entregas", "exam"], ["apuntes", "Apuntes", "note"], ["progreso", "Progreso", "chart"]], "facu"],
  ["Trabajos", "folder", [["proyectos", "Trabajos prácticos", "folder"], ["contactos", "Contactos", "users"], ["mails", "Mails a seguir", "mail"], ["documentos", "Documentos", "doc"], ["checklists", "Checklists", "list"], ["calculadoras", "Calculadoras", "calc"], ["reportes", "Reportes", "report"]], "trab"],
  ["Personal", "heart", [["habitos", "Hábitos", "star", "habitos"], ["finanzas", "Finanzas", "coin", "finanzas"], ["metas", "Metas y vision board", "heart", "metas"]]], ["ajustes", "Ajustes", "gear"]];
const ls = { get(k) { try { return localStorage.getItem("tuki-" + k); } catch { return null; } }, set(k, v) { try { localStorage.setItem("tuki-" + k, v); } catch { } } };
let view = "inicio", queued = 0, dirty = false, folds = (ls.get("folds") || "").split(",");
if (ls.get("mini")) document.body.classList.add("mini");
const phone = () => matchMedia("(max-width:820px)").matches;

function nav() {
  const h = cfg().hide, b = ([id, n, i]) => `<button data-go="${id}" class="${view === id ? "on" : ""}" ${view === id ? 'aria-current="page"' : ""} title="${n}">${ic(i)}<span class="lb">${n}</span></button>`;
  $("#side").innerHTML = `<div class="brand">${tuki("happy", 52)}<span class="lb">${e(cfg().app)}</span><button data-a="menu" aria-label="${phone() ? "Cerrar menú" : "Achicar o agrandar el menú"}">${ic(phone() ? "x" : "menu")}</button></div><nav>${NAV.map(g => {
    if (typeof g[2] === "string") return b(g); if (h[g[3]]) return ""; const it = g[2].filter(x => !h[x[3]]); if (!it.length) return ""; const shut = folds.includes(g[0]);
    return `<button class="grp" aria-expanded="${!shut}" data-a="fold" data-v="${g[0]}">${ic(g[1])}<span class="lb">${g[0]}</span>${ic("down", 16)}</button><div class="sub" ${shut ? "hidden" : ""}>${it.map(b).join("")}</div>`;
  }).join("")}</nav>`;
  $("#tabs").innerHTML = [["inicio", "Inicio", "home"], ["tareas", "Tareas", "check"]].map(tab).join("") + `<button class="add" data-a="addmenu">${ic("plus", 22)}Agregar</button>` + tab(["calendario", "Calendario", "cal"]) + `<button data-a="menu">${ic("menu", 22)}Menú</button>`;
}
const tab = ([id, n, i]) => `<button data-go="${id}" class="${view === id ? "on" : ""}">${ic(i, 22)}${n}</button>`;
function top_() { $("#top").innerHTML = `<div class="find">${ic("search")}<input type="text" id="find" data-in="find" aria-label="Buscar en toda la agenda" placeholder="Buscar en todo" autocomplete="off"></div><div class="r"><button class="b p new" data-a="addmenu" aria-label="Agregar">${ic("plus", 18)}<span class="lb">Agregar</span></button><button class="i" data-a="bell" aria-label="Notificaciones" id="bell"></button></div>`; }

/* avisos calculados a partir de los datos */
function alerts() {
  if (store.mode === "wait") return []; const t = today(), o = [], c = cfg(), push = (id, title, sub, col, i, urg) => o.push({ id, title, sub, col, i, urg });
  overdue().forEach(x => push(`t${x.id}${x.date}`, x.title, "Tarea atrasada, era para " + rel(x.date), "tasks", x.id, 1));
  agenda(t, t).filter(x => x.src !== "task" && x.src !== "clase" && !x.done).forEach(x => push(x.col + x.id + x.date, x.title, "Hoy" + (x.time ? " a las " + x.time : "") + ". " + x.sub, x.col, x.id, x.src === "exam"));
  agenda(addD(t, 1), addD(t, 7), ["exam"]).filter(x => !x.done).forEach(x => push(x.col + x.id + x.date, x.title, `${cap(rel(x.date))}. ${x.sub}`, x.col, x.id));
  if (!c.hide.finanzas) { agenda(addD(t, 1), addD(t, 4), ["pay"]).filter(x => !x.done).forEach(x => push(x.col + x.id + x.date, x.title, `Vence ${rel(x.date)}. ${x.sub}`, x.col, x.id)); const ym = t.slice(0, 7); L("bills").forEach(b => { const d = billDue(b, ym); if (d < t && !b.paid?.[ym] && ym >= (b.from || "")) push("bills" + b.id + d, b.name, "Pago vencido " + rel(d), "bills", b.id, 1); }); L("debts").forEach(b => { const d = b.paid < b.n && addMonths(b.first, b.paid); if (d && d < t) push("debts" + b.id + d, b.name, "Cuota vencida " + rel(d), "debts", b.id, 1); }); }
  if (!c.hide.trab) { L("mails").filter(m => m.status !== "listo" && m.due && m.due <= t).forEach(m => push("m" + m.id + m.due, m.title, "Mail para revisar", "mails", m.id)); L("docs").filter(x => x.due && x.due <= addD(t, 15)).forEach(x => push("d" + x.id + x.due, x.title, x.due < t ? "Documento vencido" : "Vence " + rel(x.due), "docs", x.id, x.due < t)); L("projects").filter(p => p.status !== "listo" && p.due && p.due < t).forEach(p => push("p" + p.id + p.due, p.title, "Entrega vencida " + rel(p.due), "projects", p.id, 1)); }
  const seen = G("settings", "seen")?.ids || {}; return o.filter((x, i) => o.findIndex(y => y.id === x.id) === i).map(x => ({ ...x, id: x.id.replace(/[^\w-]/g, "") })).filter(x => !seen[x.id]).sort((a, b) => !!b.urg - !!a.urg);
}
let popK = "";
function popup(k, html, left) { popK = k; const p = $("#pop"); p.className = left ? "l" : ""; p.innerHTML = html; }
const closePop = () => { popK = ""; $("#pop").innerHTML = ""; };
function drawBell() {
  const a = alerts(); $("#bell").innerHTML = ic("bell", 22) + (a.length ? `<span class="dot">${a.length > 99 ? "99+" : a.length}</span>` : ""); $("#bell").setAttribute("aria-label", `Notificaciones, ${a.length} sin leer`);
  if (popK === "bell") popup("bell", `<div class="sec"><h2>Avisos</h2>${a.length ? `<button class="b s" data-a="seenall">Marcar todo leído</button>` : ""}</div>${a.length ? `<ul class="rows">${a.map(x => `<li><button class="t" ${edit(x.col, x.i)}><b>${e(x.title)}</b><span>${e(x.sub)}</span></button>${x.urg ? `<span class="pill bad">Urgente</span>` : ""}${iBtn("seen", "x", "Marcar como leído", x.id)}</li>`).join("")}</ul>` : empty("Todo al día", "Acá aparecen vencimientos, exámenes y pagos.", "", "party")}`);
}
const FIND = { tasks: ["Tarea", "title notes"], events: ["Evento", "title place notes"], exams: ["Examen o entrega", "title topics", "facu"], subjects: ["Materia", "name prof", "facu"], papers: ["Apunte", "title body", "facu"], projects: ["Trabajo", "title notes team", "trab"], contacts: ["Contacto", "name kind mail notes", "trab"], mails: ["Mail", "title who notes", "trab"], docs: ["Documento", "title notes kind", "trab"], checks: ["Checklist", "title", "trab"], notes: ["Nota", "text"], habits: ["Hábito", "name", "habitos"], tx: ["Movimiento", "note cat", "finanzas"], bills: ["Pago", "name", "finanzas"], debts: ["Deuda", "name", "finanzas"], savings: ["Ahorro", "name", "finanzas"], goals: ["Meta", "title notes", "metas"], counts: ["Fecha", "title"] };
function find(q) {
  const w = norm(q).split(/\s+/).filter(Boolean); if (!w.length) return closePop(); const h = cfg().hide, r = [];
  for (const [c, [n, f, s]] of Object.entries(FIND)) if (!h[s]) for (const x of L(c)) { const s = norm(f.split(" ").map(k => x[k] || "").join(" ") + " " + n); if (w.every(k => s.includes(k))) r.push([c, n, x]); }
  const go = NAV.flatMap(g => typeof g[2] === "string" ? [g] : h[g[3]] ? [] : g[2].filter(x => !h[x[3]])).filter(x => w.every(k => norm(x[1]).includes(k)));
  popup("find", `<ul class="rows">${go.map(x => `<li><button class="t" data-go="${x[0]}"><b>${x[1]}</b><span>Ir a la sección</span></button></li>`).join("")}${r.slice(0, 40).map(([c, n, x]) => `<li><button class="t" ${c === "papers" ? `data-a="read" data-v="${e(x.id)}"` : edit(c, x.id)}><b>${e((x.title || x.name || x.text || x.note || x.cat || "").slice(0, 90))}</b><span>${n}${x.date || x.due ? " · " + fDate(x.date || x.due) : ""}</span></button></li>`).join("")}</ul>${!r.length && !go.length ? `<p>No encontré «${e(q)}».</p>` : r.length > 40 ? `<small>Hay ${r.length - 40} resultados más. Probá con otra palabra.</small>` : ""}`, 1);
}

/* dibujo: agrupa cambios y no pisa un campo mientras se escribe */
function paint() { if (!queued) queued = requestAnimationFrame(() => { queued = 0; render(); }); }
function render(force) {
  if (store.mode === "wait") { if (store.stale || store.dead) $("#main").innerHTML = `<section class="card" style="margin-top:28px">${empty("No pude abrir tus datos", store.dead ? "Recargá la página para volver a intentar." : "Sigo intentando. Revisá tu conexión.", "", "worry")}</section>`; return; }
  const a = document.activeElement, typing = $("#main").contains(a) && /^(INPUT|TEXTAREA)$/.test(a.tagName) && /text|date/.test(a.type) || M;
  if (typing && !force) { dirty = true; drawBell(); return; } dirty = false;
  const c = cfg(), g = NAV.find(g => Array.isArray(g[2]) && g[2].some(x => x[0] === view)), it = g?.[2].find(x => x[0] === view); if (c.hide[g?.[3]] || c.hide[it?.[3]]) view = "inicio";
  const th = THEMES[c.theme] || THEMES.rosa, r = document.documentElement.style; ["--pk", "--pk2", "--pk3", "--dk"].forEach((k, i) => r.setProperty(k, th[i + 1]));
  Object.keys(PAPERS).forEach(p => document.body.classList.toggle(p, p === c.paper)); if (!inClaude) document.title = c.app;
  const wk = $("#wk"), sc = wk?.scrollTop, sx = wk?.scrollLeft, fid = a?.id && $("#main").contains(a) ? a.id : ""; let hint = "";
  if (!fid && $("#main").contains(a) && a.dataset?.a) hint = Object.entries(a.dataset).map(([k, v]) => `[data-${k}="${CSS.escape(v)}"]`).join("");
  $("#main").innerHTML = V[view](); nav(); drawBell();
  const w2 = $("#wk"); if (w2) { w2.scrollTop = sc ?? 7 * 48; w2.scrollLeft = sx ?? (phone() && ui.cal.m === "semana" ? ((wd(ui.cal.d) + 6) % 7) * 92 : 0); }
  if (fid) $("#" + CSS.escape(fid))?.focus({ preventScroll: true }); else if (hint) $("#main").querySelector(hint)?.focus({ preventScroll: true });
  if (!c.welcomed && !L("settings").length && !M && store.mode !== "wait" && store.kind !== "claude" && !ls.get("skip")) { ls.set("skip", "1"); persona(true); }
}
function go(v, keep) { if (!V[v]) v = "inicio"; const same = v === view; view = v; closePop(); document.body.classList.remove("menu"); if (!keep && location.hash !== "#" + v) location.hash = v; render(true); if (!same) { scrollTo(0, 0); $("#main").focus({ preventScroll: true }); } }
function status() {
  const s = store.dead ? "Se cortó la conexión con tus datos. Recargá la página." : store.stale && store.mode === "cloud" ? "Sin conexión. Los cambios se guardan acá y se suben cuando vuelva internet." : store.user && store.localCount && store.mode === "cloud" ? `<span>Hay ${plural(store.localCount, "elemento guardado", "elementos guardados")} solo en este dispositivo.</span><button class="b s" data-a="upload">Pasarlos a mi cuenta</button>` : "";
  if ($("#status").innerHTML !== s) $("#status").innerHTML = s;
}
function toast(msg, act) { const d = document.createElement("div"); d.className = "toast"; d.innerHTML = "<span></span>"; d.firstChild.textContent = msg; if (act) { const b = document.createElement("button"); b.textContent = act.label; b.onclick = () => { act.fn(); d.remove(); }; d.append(b); } $("#toasts").append(d); while ($("#toasts").children.length > 3) $("#toasts").firstChild.remove(); setTimeout(() => d.remove(), act ? 8000 : 4500); }

function persona(first) {
  openForm("persona", "", { ...cfg() }, { title: first ? "Armá tu agenda" : "Tu agenda", ok: first ? "Empezar" : "Guardar", f: () => [{ k: "name", l: "Cómo te llamás", h: 1 }, { k: "app", l: "Nombre de la agenda", r: 1, h: 1 }, { k: "phrase", l: "Frase, firma o dedicatoria", hint: "Opcional. Aparece en el inicio" }, { k: "theme", l: "Color", t: "select", o: O(Object.fromEntries(Object.entries(THEMES).map(([k, t]) => [k, t[0]]))), h: 1 }, { k: "paper", l: "Papel de fondo", t: "select", o: O(PAPERS), h: 1 }, { k: "cur", l: "Moneda principal", t: "select", o: O(CUR), h: 1 }], extra: () => first ? `<p class="mut" style="grid-column:1/-1">Todo esto se cambia cuando quieras desde Ajustes.</p>` : "", save: o => { setCfg({ ...o, welcomed: true }); } });
}
function account() {
  openForm("cuenta", "", {}, { title: "Entrar o crear cuenta", ok: "Entrar", f: () => [{ k: "mail", l: "Mail", r: 1 }, { k: "pass", l: "Contraseña", t: "password", r: 1, hint: "Seis caracteres o más" }, { k: "isnew", l: "Es mi primera vez, crear la cuenta", t: "check" }], extra: () => `<p style="grid-column:1/-1"><button type="button" class="b s" data-a="forgot">Olvidé mi contraseña</button></p>`,
    save(o) { store.auth[o.isnew ? "createUserWithEmailAndPassword" : "signInWithEmailAndPassword"](o.mail, o.pass).then(() => { closeModal(); toast("Listo, tu agenda se sincroniza"); }).catch(authErr); return false; } });
}
const authErr = x => { const m = { "auth/invalid-credential": "El mail o la contraseña no coinciden.", "auth/wrong-password": "El mail o la contraseña no coinciden.", "auth/user-not-found": "No hay una cuenta con ese mail. Tildá «Es mi primera vez».", "auth/email-already-in-use": "Ese mail ya tiene cuenta. Destildá «Es mi primera vez».", "auth/weak-password": "La contraseña necesita seis caracteres o más.", "auth/invalid-email": "Revisá el mail.", "auth/network-request-failed": "No hay conexión.", "auth/unauthorized-domain": "Falta autorizar esta dirección en Firebase. Está en el README." }[x?.code]; if (x?.code !== "auth/popup-closed-by-user") toast(m || "No se pudo entrar. Probá de nuevo."); };

const small = (title, f, save, extra) => openForm("small", "", {}, { title, f: () => f, save, extra });
const A = {
  menu() { if (phone()) document.body.classList.toggle("menu"); else { const m = document.body.classList.toggle("mini"); ls.set("mini", m ? "1" : ""); } nav(); },
  skip(b, ev) { ev.preventDefault(); $("#main").focus(); },
  fold(b) { const v = b.dataset.v; folds = folds.includes(v) ? folds.filter(x => x !== v) : [...folds, v]; ls.set("folds", folds.join(",")); nav(); },
  new(b) { closePop(); openForm(b.dataset.t, "", b.dataset.p ? JSON.parse(b.dataset.p) : null); }, edit(b) { closePop(); openForm(b.dataset.t, b.dataset.id); }, editv(b) { const [c, id] = b.dataset.v.split("/"); openForm(c, id); },
  close() { closeModal(); }, delform() { const { type, id } = M, o = { cats: CATS0, links: LINKS0 }[type]?.find(x => x.id === id); if (o) put(type, { ...o, ...(G(type, id) || {}), hidden: true }); else drop(type, id); closeModal(); },
  addmenu() { if (popK === "add") return closePop(); const h = cfg().hide; popup("add", `<h2 style="margin-bottom:10px">Qué querés agregar</h2><div class="chips">${[["tasks", "Tarea"], ["events", "Evento"], ["exams", "Examen o entrega", "facu"], ["projects", "Trabajo", "trab"], ["papers", "Apunte", "facu"], ["notes", "Nota rápida"], ["tx", "Gasto o ingreso", "finanzas"], ["habits", "Hábito", "habitos"], ["goals", "Meta", "metas"], ["counts", "Cuenta regresiva"]].filter(x => !h[x[2]]).map(([t, n]) => `<button class="chip" data-a="new" data-t="${t}">${n}</button>`).join("")}</div>`); $("#pop button").focus(); },
  bell() { if (popK === "bell") return closePop(); popK = "bell"; drawBell(); }, seen(b) { patch("settings", "seen", { ids: { [b.dataset.v]: 1 } }); drawBell(); }, seenall() { patch("settings", "seen", { ids: Object.fromEntries(alerts().map(x => [x.id, 1])) }); closePop(); },
  ui(b) { setUi(b.dataset.k, b.dataset.v); }, tick(b) { toggleTask(b.dataset.id, b.dataset.v); const t = G("tasks", b.dataset.id); if (taskDone(t, b.dataset.v) && !dayStat().left && dayStat().all) toast("¡Terminaste todo lo de hoy!"); },
  mini(b) { ui.mini = addM(ui.mini, +b.dataset.v); render(true); }, day(b) { ui.cal = { m: "dia", d: b.dataset.v }; go("calendario"); }, today(b) { ui.cal = { m: "dia", d: b.dataset.v }; render(true); },
  calday(b) { ui.cal.d = b.dataset.v; render(true); }, calgo(b) { const n = +b.dataset.v, c = ui.cal; c.d = !n ? today() : c.m === "mes" ? addMonths(c.d.slice(0, 7) + "-01", n) : addD(c.d, n * (c.m === "semana" ? 7 : 1)); render(true); },
  slot(b, ev) { const m = clamp(Math.floor(ev.offsetY / 48 * 2) * 30, 0, 1410); openForm("events", "", { date: b.dataset.v, end: b.dataset.v, time: tm(m), to: m >= 1380 ? "23:59" : tm(m + 60) }); },
  src(b) { const a = ui.src || Object.keys(SRC), v = b.dataset.v; ui.src = a.includes(v) ? a.filter(x => x !== v) : [...a, v]; render(true); }, icsout() { save("tuki-" + today() + ".ics", toICS()); },
  pal(b) { const p = b.closest(".pals"); $$("button", p).forEach(x => x.classList.toggle("on", x === b)); $("input[type=color]", p).value = b.dataset.v; const n = $("[data-nocolor]", p); if (n) n.checked = false; },
  rowadd(b) { const f = M.d.f(M.val).find(x => x.k === b.dataset.v), el = $("#f-" + f.k); el.insertAdjacentHTML("beforeend", rowH(f.c, f.k === "slots" ? { d: 1 } : {})); $("select,input:not([type=checkbox])", el.lastChild).focus(); }, rowdel(b) { b.closest(".rw").remove(); }, imgdel() { $("#f-img-v").value = ""; $("#f-img-p").innerHTML = ""; $("#f-img").value = ""; },
  miss(b) { const s = subj(b.dataset.v); patch("subjects", s.id, { miss: (s.miss || 0) + 1 }); toast("Falta anotada", { label: "Deshacer", fn: () => patch("subjects", s.id, { miss: s.miss || 0 }) }); },
  grade(b) { const x = G("exams", b.dataset.v); small("Nota de " + e(x.title), [{ k: "g", l: "Nota", t: "number", min: 0, max: 10, hint: "Dejala vacía si solo querés marcarlo como hecho" }], o => patch("exams", x.id, { done: true, grade: o.g })); },
  plan(b) {
    const x = G("exams", b.dataset.v), left = dn(x.date) - dn(today());
    openForm("plan", "", { topics: x.topics || "", days: Math.min(7, left), time: "18:00", dur: 60 }, { title: "Plan de estudio", ok: "Crear sesiones", f: () => [{ k: "topics", l: "Temas, uno por línea", t: "textarea", r: 1, rows: 6 }, { k: "days", l: "Días de estudio", t: "number", r: 1, min: 1, max: left, h: 1 }, { k: "time", l: "Hora", t: "time", r: 1, h: 1 }, { k: "dur", l: "Minutos por día", t: "number", r: 1, min: 10, max: 300, h: 1 }], save(o) {
      const T = o.topics.split("\n").map(t => t.trim()).filter(Boolean), n = Math.round(o.days), days = Array.from({ length: n }, (_, i) => addD(x.date, i - n)), mm = mins(o.time) + o.dur; L("events").filter(v => v.plan === x.id && v.date >= today()).forEach(v => drop("events", v.id, 1));
      days.forEach((d, i) => { const a = T.length <= n ? [T[i]].filter(Boolean) : T.slice(Math.floor(i * T.length / n), Math.floor((i + 1) * T.length / n)); put("events", { title: a.length ? "Estudiar: " + a.join(", ") : "Repasar: " + x.title, date: d, end: addD(d, mm >= 1440 ? 1 : 0), time: o.time, to: tm(mm), cat: "estudio", place: x.title, remind: 30, plan: x.id }); });
      patch("exams", x.id, { topics: T.join("\n") }); toast(plural(n, "sesión agregada", "sesiones agregadas") + " al calendario");
    } });
  },
  read(b) { closePop(); const x = G("papers", b.dataset.v); info(e(x.title), `${sTag(x.subject)}<div class="note-b">${e(x.body) || "Este apunte todavía no tiene texto."}</div>`, out(x.link) + `<button class="b" ${edit("papers", x.id)}>Editar</button>`); },
  acad() { const c = cfg(); openForm("acad", "", c, { title: "Tu carrera", f: () => [{ k: "total", l: "Materias en total", t: "number", min: 0, h: 1 }, { k: "promo", l: "Nota para promocionar", t: "number", min: 1, max: 10, h: 1 }], save: o => { setCfg({ total: o.total || 0, promo: o.promo || 7 }); } }); },
  move(b) { const s = b.dataset.v, p = G("projects", b.dataset.id); patch("projects", p.id, { status: s }); if (s === "listo") toast("¡Entregado! Bien ahí"); }, maildone(b) { patch("mails", b.dataset.v, { status: "listo" }); },
  tpl(b) { put("checks", { title: b.dataset.v, items: TPL[b.dataset.v].map(text => ({ text, done: false })) }); toast("Checklist creada"); }, reset(b) { const c = G("checks", b.dataset.v); patch("checks", c.id, { items: c.items.map(x => ({ ...x, done: false })) }); },
  pomo() { if (pomo.run) { pomo.left = Math.max(0, (pomo.end - Date.now()) / 1000); pomo.run = false; } else { if (pomo.left <= 0) pomo.left = pomo.len * 60; pomo.end = Date.now() + pomo.left * 1000; pomo.run = true; } render(true); }, pomolen(b) { pomo.len = +b.dataset.v; pomo.left = pomo.len * 60; render(true); },
  print() { window.print(); }, repcsv() { const r = report(); save(`tuki-reporte-${r.a}.csv`, csv(r.R.flatMap(([t, h, x]) => [[t], h, ...x, []]))); }, repgo(b) { const r = ui.rep, n = +b.dataset.v; r.d = r.m === "semana" ? addD(r.d, 7 * n) : addMonths(r.d.slice(0, 7) + "-01", n); render(true); },
  hab(b) { const { id, v } = b.dataset, k = hKey(id, v); patch("hlog", k, { h: id, ym: v.slice(0, 7), d: { [v.slice(8)]: hOn(id, v) ? 0 : 1 } }); }, habgo(b) { const n = +b.dataset.v; ui.week = ui.hab === "mes" ? addMonths(ui.week.slice(0, 7) + "-01", n) : addD(ui.week, 7 * n); render(true); },
  fingo(b) { ui.fin = addM(ui.fin, +b.dataset.v); render(true); }, txcsv() { save(`tuki-finanzas-${today()}.csv`, csv([["Fecha", "Tipo", "Categoría", "Detalle", "Fijo", "Moneda", "Monto"], ...L("tx").sort(by(x => x.date)).map(x => [x.date, x.kind === "in" ? "Ingreso" : "Gasto", x.cat, x.note || "", x.fixed ? "Sí" : "No", x.cur, x.amount])])); },
  paybill(b) { const x = G("bills", b.dataset.id), ym = ui.fin, tid = `bill-${x.id}-${ym}`, on = !x.paid?.[ym]; patch("bills", x.id, { paid: { [ym]: on } }); if (on) put("tx", { id: tid, kind: "out", amount: x.amount, cur: x.cur, cat: x.cat, note: x.name, fixed: true, date: ym === today().slice(0, 7) ? today() : billDue(x, ym) }); else drop("tx", tid, 1); },
  paydebt(b) { const x = G("debts", b.dataset.v), n = x.paid + 1, tid = `debt-${x.id}-${n}`; patch("debts", x.id, { paid: n }); put("tx", { id: tid, kind: "out", amount: x.amount, cur: x.cur, cat: "Cuotas", note: `${x.name}, cuota ${n}`, fixed: true, date: today() }); toast(`Cuota ${n} pagada`, { label: "Deshacer", fn: () => { patch("debts", x.id, { paid: n - 1 }); drop("tx", tid, 1); } }); },
  save(b) { const x = G("savings", b.dataset.v); small("Sumar a " + e(x.name), [{ k: "m", l: "Monto", t: "number", r: 1, hint: "En negativo si sacaste plata" }], o => { patch("savings", x.id, { now: Math.max(0, (G("savings", x.id).now || 0) + o.m) }); }); },
  set(b) { setCfg({ [b.dataset.k]: b.dataset.v }); }, persona() { persona(); }, login() { account(); }, google() { store.auth.signInWithPopup(new firebase.auth.GoogleAuthProvider()).catch(authErr); }, logout() { store.auth.signOut(); }, upload() { uploadLocal(); },
  forgot() { const m = $("#f-mail").value.trim(); if (!m) return toast("Escribí tu mail primero."); store.auth.sendPasswordResetEmail(m).then(() => toast("Si ese mail tiene cuenta, te llega un enlace para cambiarla.")).catch(authErr); },
  notif() { Notification.requestPermission().then(() => render(true)); }, backup() { save(`tuki-copia-${today()}.json`, JSON.stringify({ tuki: 1, at: new Date().toISOString(), data: Object.fromEntries(COLS.map(c => [c, L(c)])) })); }
};
function setUi(k, v) { const p = k.split("."); if (p[1]) ui[p[0]][p[1]] = v; else ui[k] = v; render(true); }
const Q = {
  form() { submitForm(); },
  quick(f) { const i = $("#q-title"), title = i.value.trim(); if (!title) { i.focus(); return; } const o = put("tasks", { title, date: $("#q-date").value, time: "", prio: 2, cat: $("#q-cat")?.value || (cfg().acad ? "facu" : "personal"), done: false }); if (o) { render(true); const n = $("#q-title"); n.value = ""; n.focus(); } }
};
const C = {
  ui(x) { setUi(x.dataset.k, x.value); }, reform() { const f = M.d.f(M.val); M.val = { ...M.val, ...readForm(f).o, _re: 1 }; drawForm(); delete M.val._re; $("#f-amount")?.focus(); },
  async img(x) { const f = x.files[0]; if (!f) return; $("#f-img-p").textContent = "Preparando la imagen…"; try { const v = await upImg(f); if (!$("#f-img-v")) return; $("#f-img-v").value = v; $("#f-img-p").innerHTML = `<img src="${e(img(v))}" alt="Imagen elegida" style="max-width:160px;border-radius:10px;display:block">`; } catch (q) { console.warn(q); if ($("#f-img-p")) $("#f-img-p").textContent = "No se pudo usar esa imagen. Probá con un JPG o PNG."; } },
  async ics(x) { const f = x.files[0]; if (!f) return; if (/\.zip$/i.test(f.name)) { ui.icsMsg = "Ese archivo está comprimido. Descomprimilo y elegí el .ics."; return render(true); } const t = await f.text(); if (!/BEGIN:VCALENDAR/i.test(t)) ui.icsMsg = "Ese archivo no parece un calendario .ics."; else { const r = mergeICS(t, $("#ics-cat").value); ui.icsMsg = `${plural(r.add, "evento nuevo", "eventos nuevos")}, ${plural(r.upd, "actualizado", "actualizados")}, ${r.same} ya estaban${r.gone ? `, ${plural(r.gone, "cancelado", "cancelados")}` : ""}.${r.special ? ` ${plural(r.special, "evento tiene", "eventos tienen")} una repetición especial y solo se trajo la primera fecha.` : ""}`; } render(true); },
  step(x) { const { t, id, v } = x.dataset, o = G(t, id), k = t === "checks" ? "items" : "steps"; patch(t, id, { [k]: o[k].map((s, i) => i === +v ? { ...s, done: x.checked } : s) }); },
  sect(x) { setCfg({ hide: { [x.dataset.v]: !x.checked } }); },
  async restore(x) { try { const d = JSON.parse(await x.files[0].text()); if (!d.tuki || !isObj(d.data)) throw 0; let n = 0; for (const c of COLS) for (const o of Array.isArray(d.data[c]) ? d.data[c] : []) if (isObj(o) && /^[\w.@+-]{1,150}$/.test(o.id || "")) { put(c, o); n++; } x.blur(); toast(plural(n, "elemento recuperado", "elementos recuperados")); render(true); } catch { toast("Ese archivo no es una copia de Tuki."); } }
};
addEventListener("click", ev => {
  const b = ev.target.closest("[data-a],[data-go]"); if (!b) { if (popK && !ev.target.closest("#pop,#top")) closePop(); return; }
  if (b.dataset.go) return go(b.dataset.go); if (b.dataset.a === "slot" && ev.target !== b) return; A[b.dataset.a]?.(b, ev);
});
addEventListener("submit", ev => { ev.preventDefault(); Q[ev.target.dataset.sub]?.(ev.target); });
addEventListener("change", ev => { const k = ev.target.dataset?.ch; if (k) C[k](ev.target); if (ev.target.type === "color") { const n = $("[data-nocolor]", ev.target.closest(".pals")); if (n) n.checked = false; } });
let deb; addEventListener("input", ev => {
  const x = ev.target; if ("calc" in x.dataset) { ui.calc[x.id.slice(2)] = x.value; return calcs(); } const k = x.dataset.in; if (!k) return; clearTimeout(deb);
  deb = setTimeout(() => { if (k === "find") return find(x.value); const p = k.split("."); if (p[1]) ui[p[0]][p[1]] = x.value; else ui[k] = x.value; const s = x.selectionStart; render(true); const n = $("#" + x.id); n?.focus(); n?.setSelectionRange(s, s); }, 200);
});
addEventListener("focusout", () => setTimeout(() => { if (dirty && !M) paint(); }, 0));
addEventListener("keydown", ev => {
  if (ev.key === "Escape") { if (M) closeModal(); else if (popK) { closePop(); $("#find").value = ""; } else document.body.classList.remove("menu"); }
  if ((ev.ctrlKey || ev.metaKey) && ev.key.toLowerCase() === "k") { ev.preventDefault(); $("#find").focus(); }
  if (ev.key === "Tab" && M) { const f = $$("button,input:not([type=hidden]),select,textarea,a", $("#modal")).filter(x => x.offsetParent && !x.disabled), a = f[0], z = f.at(-1); if (ev.shiftKey && document.activeElement === a) { ev.preventDefault(); z.focus(); } else if (!ev.shiftKey && document.activeElement === z) { ev.preventDefault(); a.focus(); } }
});
addEventListener("hashchange", () => { const h = location.hash.slice(1); if (V[h] && h !== view) go(h, true); });

/* reloj, recordatorios y temporizador */
const fired = new Set((ls.get("fired") || "").split("|")); let day = today();
function notify(t, b) { toast(t + ". " + b); try { if ("Notification" in window && Notification.permission === "granted") { if (navigator.serviceWorker?.controller) navigator.serviceWorker.ready.then(r => r.showNotification(t, { body: b, icon: "icons/icon-192.png" })); else new Notification(t, { body: b, icon: "icons/icon-192.png" }); } } catch { } }
function remind() {
  if (store.mode === "wait") return; const now = new Date(), nowM = dn(today()) * 1440 + now.getHours() * 60 + now.getMinutes();
  for (const a of agenda(today(), addD(today(), 8), ["event", "task", "exam"])) { if (a.remind == null || a.remind === "" || a.done) continue; const at = dn(a.date) * 1440 + mins(a.time || "09:00"), w = at - a.remind, k = `${a.id}${a.date}${a.time || ""}`; if (nowM >= w && nowM < Math.max(w + 15, Math.min(at, w + 720)) && !fired.has(k)) { fired.add(k); ls.set("fired", [...fired].slice(-200).join("|")); notify(a.title, cap(rel(a.date)) + (a.time ? " a las " + a.time : "") + (a.sub ? ". " + a.sub : "")); } }
}
setInterval(() => {
  const c = $("#clock"), t = hm(new Date()); if (c && c.textContent !== t) c.textContent = t;
  if (day !== today()) { if (ui.cal.d === day) ui.cal.d = today(); day = today(); ui.mini = day.slice(0, 7); paint(); }
  if (pomo.run) { const p = $("#pomo"); if (p) p.textContent = pomoT(); if (Date.now() >= pomo.end) { pomo.run = false; pomo.left = pomo.len * 60; const d = today(); patch("focus", d, { m: (G("focus", d)?.m || 0) + pomo.len }); notify("Terminó el tiempo", `Sumaste ${pomo.len} minutos de estudio. Tomate un descanso`); } }
}, 1000);
setInterval(remind, 20000); addEventListener("visibilitychange", () => { if (!document.hidden) { remind(); paint(); } });

const h0 = location.hash.slice(1); if (V[h0]) view = h0; top_(); nav(); drawBell(); connect().then(remind);
if (!inClaude && "serviceWorker" in navigator && /^https?:/.test(location.protocol)) navigator.serviceWorker.register("sw.js").catch(() => { });
