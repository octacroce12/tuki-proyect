"use strict";
/* Inicio, tareas, calendario y conexión de calendarios */
const V = {}; /* vistas: devuelven HTML */
const ui = { cal: { m: "mes", d: today() }, task: { m: "hoy", cat: "", prio: "", q: "" }, mini: today().slice(0, 7), src: null, exam: "", week: today(), hab: "semana", fin: today().slice(0, 7), cur: null, goal: "", term: "", rep: { m: "mes", d: today() }, paper: "", person: "", calc: {} };
const head = (t, p, btns = "") => `<div class="head"><div><h1>${t}</h1>${p ? `<p>${p}</p>` : ""}</div>${btns}</div>`;
const add = (type, label, pre, cls = "p") => `<button class="b ${cls}" data-a="new" data-t="${type}" ${pre ? `data-p='${e(JSON.stringify(pre))}'` : ""}>${ic("plus", 18)}${label}</button>`;
const iBtn = (a, icon, label, v = "") => `<button class="i" data-a="${a}" data-v="${e(v)}" aria-label="${label}">${ic(icon)}</button>`;
const edit = (c, id) => `data-a="edit" data-t="${c}" data-id="${e(id)}"`;
const chips = (key, opts, cur) => `<div class="chips" role="group">${opts.map(([v, l]) => `<button class="chip" aria-pressed="${String(v) === String(cur)}" data-a="ui" data-k="${key}" data-v="${e(v)}">${l}</button>`).join("")}</div>`;
const bar = (p, c) => `<div class="bar" style="${c ? `--c:${color(c)}` : ""}" role="img" aria-label="${Math.round(p)} por ciento"><i style="width:${clamp(p, 0, 100)}%"></i></div>`;
const hol = (d, t) => e(d) + (t ? " · " + e(t) : "");

function taskRow(t, showDate = true) {
  const c = cat(t.cat), late = t.date && !t.done && !t.rep?.f && t.date < today(), p = t.project && G("projects", t.project);
  return `<li class="${t.done ? "done" : ""}"><button class="ck" role="checkbox" aria-checked="${!!t.done}" aria-label="Completar ${e(t.title)}" style="--c:${color(c.color)}" data-a="tick" data-id="${e(t.id)}" data-v="${e(t.date || "")}"><i>${ic("check", 18)}</i></button>
  <button class="t" ${edit("tasks", t.id)}><b>${e(t.title)}</b><span>${[t.time && e(t.time), showDate && t.date && cap(rel(t.date)) + (Math.abs(dn(t.date) - dn(today())) > 1 ? ", " + fDate(t.date) : ""), e(c.name), p && e(p.title), t.rep?.f && "Se repite"].filter(Boolean).join(" · ")}</span></button>
  ${late ? `<span class="pill bad">Atrasada</span>` : +t.prio === 3 && !t.done ? `<span class="pill">Alta</span>` : ""}</li>`;
}
const quick = (d = today(), extra = "") => `<form class="quick" data-sub="quick"><input type="text" id="q-title" aria-label="Nueva tarea" placeholder="Anotá una tarea" autocomplete="off"><input type="date" id="q-date" aria-label="Fecha" value="${d}">${extra}<button class="b p">Agregar</button></form>`;
const agItem = a => `<li><span class="sw" style="--c:${color(a.color)}"></span><button class="t" ${edit(a.col, a.id)} data-d="${a.date}"><b>${e(a.title)}</b><span>${[a.time ? e(a.time) + (a.to ? " a " + e(a.to) : "") : "", e(a.sub)].filter(Boolean).join(" · ")}</span></button><small>${cap(rel(a.date))}</small></li>`;

function miniCal() {
  const ym = ui.mini, a = monday(ym + "-01"), its = agenda(a, addD(a, 41)), t = today();
  const cells = Array.from({ length: 42 }, (_, i) => { const d = addD(a, i), l = its.filter(x => x.date <= d && x.end >= d && x.src !== "clase"); return `<button class="${d.slice(0, 7) !== ym ? "o" : ""} ${d === t ? "hoy" : ""}" data-a="day" data-v="${d}" aria-label="${fDate(d, 1)}${l.length ? ", " + plural(l.length, "cosa", "cosas") : ""}">${+d.slice(8)}<u>${l.slice(0, 3).map(x => `<i style="--c:${color(x.color)}"></i>`).join("")}</u></button>`; });
  return `<section class="card"><header><h2>${cap(fMonth(ym))}</h2>${iBtn("mini", "left", "Mes anterior", -1)}${iBtn("mini", "right", "Mes siguiente", 1)}</header><div class="mc">${["L", "M", "M", "J", "V", "S", "D"].map(d => `<span>${d}</span>`).join("")}${cells.join("")}</div></section>`;
}
const ring = p => `<svg class="ring" viewBox="0 0 120 120" role="img" aria-label="${p} por ciento de las tareas de hoy completas"><path d="M60 106C34 88 14 70 14 44a23 23 0 0 1 46-8 23 23 0 0 1 46 8c0 26-20 44-46 62z" fill="var(--pk3)"/><clipPath id="hc"><rect y="${106 - .93 * p}" width="120" height="120"/></clipPath><path clip-path="url(#hc)" d="M60 106C34 88 14 70 14 44a23 23 0 0 1 46-8 23 23 0 0 1 46 8c0 26-20 44-46 62z" fill="var(--pk2)"/><path d="M60 106C34 88 14 70 14 44a23 23 0 0 1 46-8 23 23 0 0 1 46 8c0 26-20 44-46 62z" fill="none" stroke="var(--pk)" stroke-width="3"/><path d="M60 98C38 82 22 66 22 45a15 15 0 0 1 32-6" fill="none" stroke="#fff" stroke-width="2" stroke-dasharray="4 4" stroke-linecap="round"/>${ART.bow(60, 27, .42)}<text x="60" y="76" text-anchor="middle" fill="var(--ink)">${p}%</text></svg>`;
function weekBars() {
  const m = monday(today()), v = Array.from({ length: 7 }, (_, i) => doneOn(addD(m, i))), mx = Math.max(3, ...v);
  return `<div class="wbars" role="img" aria-label="Tareas completadas esta semana: ${v.join(", ")}">${v.map((n, i) => { const d = addD(m, i); return `<div class="${d > today() ? "off" : ""} ${d === today() ? "now" : ""}">${n || ""}<i style="height:${n / mx * 72}%"></i>${"LMMJVSD"[i]}</div>`; }).join("")}</div>`;
}
const greet = () => { const h = new Date().getHours(); return h >= 6 && h < 13 ? "¡Buen día" : h >= 13 && h < 20 ? "¡Buenas tardes" : "¡Buenas noches"; };

V.inicio = () => {
  const c = cfg(), t = today(), st = dayStat(), hoy = agenda(t, t).filter(x => x.src !== "task" && !x.done), late = overdue(), tk = [...late, ...taskIn(t, t)].sort(tsort), prox = agenda(addD(t, 1), addD(t, 30), ["event", "exam", "pay", "other"]).filter(x => !x.done && x.date > t).slice(0, 7);
  const parts = [st.left && plural(st.left, "tarea pendiente", "tareas pendientes"), hoy.length && plural(hoy.length, "compromiso", "compromisos")].filter(Boolean), h = new Date().getHours(), tt = h >= 6 && h < 12 ? 0 : h < 19 && h >= 12 ? 1 : 2;
  const cds = L("counts").filter(x => x.date >= t).sort(by(x => x.date)), week = agenda(t, addD(t, 7), ["exam"]).filter(x => !x.done);
  return `<section class="hero t${tt}">${scene()}<div class="tx"><h1>${greet()}${c.name ? ", " + e(c.name) : ""}!</h1><div class="clock" id="clock">${hm(new Date())}</div><div class="day">${cap(fDate(t, 1))}</div>
  <div class="bub">${parts.length ? `Hoy tenés ${parts.join(" y ")}.` : st.all ? "Terminaste todo lo de hoy." : "Hoy está libre."}${week.length ? ` En los próximos 7 días: ${plural(week.length, "examen o entrega", "exámenes o entregas")}.` : ""}</div>${c.phrase ? `<p class="phr">${e(c.phrase)}</p>` : ""}</div></section>
  <div class="home"><div class="col">
  <section class="card"><header><h2>Tareas de hoy</h2><button class="b s" data-go="tareas">Ver todas</button></header>${quick()}${tk.length ? `<ul class="rows">${tk.slice(0, 9).map(x => taskRow(x, x.date !== t)).join("")}</ul>${tk.length > 9 ? `<small>Y ${tk.length - 9} más en Tareas.</small>` : ""}` : empty("Nada pendiente por hoy", "Escribí arriba lo primero que tengas que hacer.")}</section>
  <section class="card"><header><h2>Tu avance</h2><small>${plural(st.done, "tarea lista", "tareas listas")} hoy</small></header><div class="prod">${ring(st.pct)}${weekBars()}</div></section>
  <section class="card"><header><h2>Notas rápidas</h2>${add("notes", "Nota", null, "s")}</header>${L("notes").length ? `<div class="post">${L("notes").sort((a, b) => b.at - a.at).map(n => `<button style="--c:${color(n.color)};--k:${inkOn(n.color)}" ${edit("notes", n.id)}>${e(n.text)}</button>`).join("")}</div>` : empty("Tu tablero está vacío", "Dejá recordatorios cortos, listas o ideas sueltas.")}</section>
  <section class="card"><header><h2>Cuenta regresiva</h2>${add("counts", "Fecha", null, "s")}</header>${cds.length ? `<div class="cd">${cds.map(x => { const n = dn(x.date) - dn(t); return `<button ${edit("counts", x.id)}><b>${n || "¡Hoy!"}</b>${n ? (n === 1 ? "día" : "días") + "<br>" : ""}${e(x.title)}</button>`; }).join("")}</div>` : `<p class="mut">Sumá un cumpleaños, un viaje o el último final.</p>`}</section>
  <section class="card"><header><h2>Mis accesos</h2><button class="b s" data-go="ajustes">Editar</button></header><div class="apps">${links().map(x => `<a href="${e(link(x.url))}" target="_blank" rel="noopener"><i>${e(x.name.slice(0, 1).toUpperCase())}</i>${e(x.name)}</a>`).join("")}</div></section>
  </div><div class="col">
  ${hoy.length ? `<section class="card"><header><h2>Agenda de hoy</h2></header><ul class="rows">${hoy.map(agItem).join("")}</ul></section>` : ""}
  ${miniCal()}
  <section class="card"><header><h2>Lo que viene</h2>${add("events", "Evento", null, "s")}</header>${prox.length ? `<ul class="rows">${prox.map(agItem).join("")}</ul>` : `<p class="mut">No hay eventos ni vencimientos en los próximos 30 días.</p>`}</section>
  </div></div>`;
};

/* ---------- tareas ---------- */
V.tareas = () => {
  const u = ui.task, t = today(), ok = x => (!u.cat || x.cat === u.cat) && (!u.prio || +x.prio === +u.prio) && (!u.q || norm(x.title + " " + (x.notes || "")).includes(norm(u.q)));
  const tabs = [["hoy", "Hoy"], ["semana", "Semana"], ["mes", "Mes"], ["todas", "Todas"], ["historial", "Historial"], ["progreso", "Progreso"]];
  const group = l => { const g = {}; l.forEach(x => (g[x.date || ""] ||= []).push(x)); return Object.entries(g).sort((a, b) => (a[0] || "9").localeCompare(b[0] || "9")).map(([d, l]) => `<section class="card"><header><h3>${d ? cap(fDate(d, 1)) : "Sin fecha"}</h3><small>${l.filter(x => x.done).length} de ${l.length}</small></header><ul class="rows">${l.sort(tsort).map(x => taskRow(x, false)).join("")}</ul></section>`).join(""); };
  let body;
  if (u.m === "progreso") body = taskStats();
  else if (u.m === "historial") {
    const h = []; for (const x of L("tasks").filter(ok)) { if (x.rep?.f) (x.dones || []).forEach(d => h.push([d, x])); else if (x.done) h.push([x.doneAt || x.date || iso(new Date(x.at)), x]); }
    h.sort((a, b) => b[0].localeCompare(a[0])); let last = "";
    body = h.length ? `<section class="card"><p class="mut">${plural(h.length, "tarea completada", "tareas completadas")} en total</p><ul class="rows">${h.slice(0, 200).map(([d, x]) => { const m = d.slice(0, 7), s = m !== last ? `<li><h3>${cap(fMonth(m))}</h3></li>` : ""; last = m; return s + `<li><span class="sw" style="--c:${color(cat(x.cat).color)}"></span><button class="t" ${edit("tasks", x.id)}><b>${e(x.title)}</b><span>${e(cat(x.cat).name)}</span></button><small>${fDate(d)}</small></li>`; }).join("")}</ul>${h.length > 200 ? `<small>Se muestran las 200 más recientes.</small>` : ""}</section>` : empty("Todavía no completaste tareas", "Cada tarea que tildes va a quedar guardada acá.");
  } else {
    let l, from = t, to = t;
    if (u.m === "semana") { from = monday(t); to = addD(from, 6); } if (u.m === "mes") { from = t.slice(0, 7) + "-01"; to = t.slice(0, 7) + "-" + mlen(t.slice(0, 7)); }
    if (u.m === "todas") l = [...L("tasks").filter(x => !x.rep?.f && !x.done), ...L("tasks").filter(x => x.rep?.f).map(x => { const n = occ(x, t, addD(t, 366)).find(d => !taskDone(x, d)); return n && { ...x, date: n, done: false }; }).filter(Boolean)];
    else { l = taskIn(from, to); const ids = new Set(l.map(x => x.id)); l = [...overdue().filter(x => !ids.has(x.id)), ...l]; }
    l = l.filter(ok); const left = l.filter(x => !x.done).length;
    body = l.length ? `<p class="mut" style="margin-bottom:12px">${plural(left, "pendiente", "pendientes")} de ${l.length}</p>${bar((l.length - left) / l.length * 100)}<div class="col" style="margin-top:18px">${group(l)}</div>` : empty("No hay tareas acá", u.cat || u.prio || u.q ? "Probá con otros filtros." : "Agregá una arriba, o tocá Nueva para sumarle hora, prioridad o repetición.");
  }
  return head("Tareas", "", add("tasks", "Nueva tarea")) + `<div class="col">${chips("task.m", tabs, u.m)}${["historial", "progreso"].includes(u.m) ? "" : quick(t, `<select id="q-cat" aria-label="Categoría">${cats().map(c => `<option value="${e(c.id)}" ${c.id === (u.cat || "facu") ? "selected" : ""}>${e(c.name)}</option>`).join("")}</select>`)}
  ${u.m === "progreso" ? "" : `<div class="quick"><input type="text" id="t-q" data-in="task.q" aria-label="Buscar tareas" placeholder="Buscar en tus tareas" value="${e(u.q)}"><select data-ch="ui" data-k="task.cat" id="t-cat" aria-label="Filtrar por categoría"><option value="">Todas las categorías</option>${cats().map(c => `<option value="${e(c.id)}" ${c.id === u.cat ? "selected" : ""}>${e(c.name)}</option>`).join("")}</select><select data-ch="ui" data-k="task.prio" id="t-prio" aria-label="Filtrar por prioridad"><option value="">Toda prioridad</option>${[3, 2, 1].map(p => `<option value="${p}" ${+u.prio === p ? "selected" : ""}>${PR[p]}</option>`).join("")}</select></div>`}<div>${body}</div></div>`;
};
function taskStats() {
  const t = today(), wk = Array.from({ length: 8 }, (_, i) => { const m = addD(monday(t), -7 * (7 - i)); return { l: `${+m.slice(8)}/${+m.slice(5, 7)}`, v: sum(Array.from({ length: 7 }, (_, k) => addD(m, k)), doneOn) }; });
  const byC = cats().map(c => ({ n: c.name, c: c.color, v: L("tasks").filter(x => x.cat === c.id).reduce((n, x) => n + (x.rep?.f ? (x.dones || []).length : x.done ? 1 : 0), 0) })).filter(x => x.v).sort((a, b) => b.v - a.v);
  let streak = 0; for (let d = doneOn(t) ? t : addD(t, -1); doneOn(d) && streak < 999; d = addD(d, -1)) streak++;
  const dated = L("tasks").filter(x => x.done && x.doneAt && x.date), onT = dated.filter(x => x.doneAt <= x.date).length;
  return `<div class="col"><div class="kpi"><div class="hot"><small>Días seguidos con algo hecho</small><b>${streak}</b></div><div><small>Completadas esta semana</small><b>${wk[7].v}</b></div><div><small>Terminadas a tiempo</small><b>${dated.length ? Math.round(onT / dated.length * 100) + "%" : "Sin datos"}</b></div><div><small>Atrasadas</small><b>${overdue().length}</b></div></div>
  <section class="card"><header><h2>Tareas completadas por semana</h2></header>${cols(wk.map(x => ({ l: x.l, v: [x.v] })), ["Completadas"])}</section>
  <section class="card"><header><h2>Dónde va tu energía</h2></header>${byC.length ? hbars(byC) : `<p class="mut">Cuando completes tareas vas a ver el reparto por categoría.</p>`}</section></div>`;
}
/* gráficos: columnas (una o dos series) y barras horizontales */
const SER = ["var(--pk)", "#b57f25"];
function cols(data, names, f = v => v.toLocaleString("es-AR"), max) {
  const W = 640, H = 220, mx = max || Math.max(1, ...data.flatMap(d => d.v)), p10 = 10 ** Math.floor(Math.log10(mx)), top = [1, 2, 4, 5, 10].map(k => k * p10).find(x => x >= mx), int = top < 5 ? top : [5, 10].includes(top / p10) || top / p10 === 1 ? 5 : 4, bw = 580 / data.length, k = names.length, w = Math.min(24, bw / k - 6);
  const sh = v => v >= 1e6 ? (v / 1e6).toLocaleString("es-AR", { maximumFractionDigits: 1 }) + " M" : v >= 1e4 ? Math.round(v / 1e3) + " mil" : v.toLocaleString("es-AR");
  const y = v => 180 - v / top * 160;
  return `${k > 1 ? `<div class="chips" style="margin-bottom:8px">${names.map((n, i) => `<span class="tag" style="--c:${SER[i]}">${n}</span>`).join("")}</div>` : ""}<div class="scroll"><svg class="chart" style="min-width:${Math.min(480, data.length * 62)}px" viewBox="0 0 ${W} ${H}" role="img" aria-label="${names.join(" y ")}: ${data.map(d => d.l + " " + d.v.map(f).join(" y ")).join("; ")}">${Array.from({ length: int + 1 }, (_, i) => { const v = top / int * i; return `<path d="M56 ${y(v)}H640" stroke="#ecdcc6"/><text x="50" y="${y(v) + 4}" text-anchor="end">${sh(v)}</text>`; }).join("")}${data.map((d, i) => { const cx = 58 + bw * i + bw / 2; return d.v.map((v, j) => { const x = cx - (k * w + (k - 1) * 2) / 2 + j * (w + 2), h = 180 - y(v), r = Math.min(4, h); return `<g><title>${d.l}: ${names[j]} ${f(v)}</title><rect x="${x - 3}" y="15" width="${w + 6}" height="165" fill="transparent"/>${v ? `<path d="M${x} 180v${-(h - r)}q0-${r} ${r}-${r}h${w - 2 * r}q${r} 0 ${r} ${r}v${h - r}z" style="fill:${SER[j]}"/>` : ""}</g>`; }).join("") + `<text x="${cx}" y="204" text-anchor="middle">${d.l}</text>`; }).join("")}</svg></div>`;
}
const hbars = (l, f = v => v.toLocaleString("es-AR")) => { const mx = Math.max(...l.map(x => x.v)); return `<div class="hb">${l.map(x => `<span>${e(x.n)}</span><div class="bar" style="--c:${color(x.c)};background:none"><i style="width:${x.v / mx * 100}%"></i></div><b class="num">${f(x.v)}</b>`).join("")}</div>`; };

/* ---------- calendario ---------- */
const evB = (a, st = "") => `<button class="ev ${a.done ? "done" : ""}" style="--c:${color(a.color)};--k:${inkOn(a.color)};${st}" ${edit(a.col, a.id)} data-d="${a.date}" title="${e((a.time ? a.time + " " : "") + a.title)}">${a.time ? e(a.time) + " " : ""}${e(a.title)}</button>`;
V.calendario = () => {
  const { m, d } = ui.cal, srcs = ui.src || Object.keys(SRC), t = today(); let body, title;
  if (m === "mes") {
    const ym = d.slice(0, 7), a = monday(ym + "-01"), n = addD(a, 35).slice(0, 7) === ym ? 42 : 35, its = agenda(a, addD(a, n - 1), srcs); title = cap(fMonth(ym));
    const day = its.filter(x => x.date <= d && x.end >= d);
    body = `<div class="cm">${["Lun", "Mar", "Mié", "Jue", "Vie", "Sáb", "Dom"].map(x => `<span>${x}</span>`).join("")}${Array.from({ length: n }, (_, i) => { const c = addD(a, i), l = its.filter(x => x.date <= c && x.end >= c); return `<div class="${c.slice(0, 7) !== ym ? "o" : ""} ${c === t ? "hoy" : ""} ${c === d ? "sel" : ""}" data-a="calday" data-v="${c}"><button class="d" data-a="calday" data-v="${c}" aria-label="${fDate(c, 1)}">${+c.slice(8)}</button>${l.slice(0, 4).map(x => evB(x)).join("")}${l.length > 4 ? `<small>+${l.length - 4} más</small>` : ""}</div>`; }).join("")}</div>
    <section class="card" style="margin-top:20px"><header><h2>${cap(fDate(d, 1))}</h2>${add("events", "Evento", { date: d, end: d }, "s")}${add("tasks", "Tarea", { date: d }, "s")}</header>${day.length ? `<ul class="rows">${day.map(agItem).join("")}</ul>` : `<p class="mut">No hay nada anotado este día.</p>`}</section>`;
  } else {
    const n = m === "semana" ? 7 : 1, a = n === 7 ? monday(d) : d, its = agenda(a, addD(a, n - 1), srcs), days = Array.from({ length: n }, (_, i) => addD(a, i)), PX = 48;
    title = n === 1 ? cap(fDate(d, 1)) : cap(`${fDate(a)} al ${fDate(addD(a, 6))}`);
    const colDay = c => {
      const l = its.filter(x => x.time && x.date <= c && x.end >= c).map(x => { const s = x.date === c ? mins(x.time) : 0, f = x.end > c ? 1440 : x.to ? mins(x.to) : s + (x.src === "task" ? 30 : 60); return { x, s, f: Math.max(f, s + 30) }; }).filter(o => o.s < o.f).sort((p, q) => p.s - q.s);
      let grp = [], end = -1; const out = [], flush = () => { const k = Math.max(0, ...grp.map(o => o.c + 1)); grp.forEach(o => o.k = k); grp = []; };
      for (const o of l) { if (o.s >= end) { flush(); end = -1; } const used = grp.filter(q => q.f > o.s).map(q => q.c); o.c = 0; while (used.includes(o.c)) o.c++; grp.push(o); out.push(o); end = Math.max(end, o.f); } flush();
      const nw = new Date(); return `<div class="dy" data-a="slot" data-v="${c}" style="height:${24 * PX}px">${c === t ? `<div class="nw" style="top:${(nw.getHours() * 60 + nw.getMinutes()) / 60 * PX}px"></div>` : ""}${out.map(o => evB(o.x, `top:${o.s / 60 * PX}px;height:${(o.f - o.s) / 60 * PX - 1}px;left:${o.c / o.k * 100}%;width:${100 / o.k}%`)).join("")}</div>`;
    };
    body = `<div class="wk" id="wk" tabindex="0" aria-label="Horario"><div class="in" style="--n:${n};--w:${n === 7 ? 92 : 200}px"><div class="hd" style="left:0;z-index:4"></div>${days.map(c => `<button class="hd ${c === t ? "hoy" : ""}" data-a="today" data-v="${c}">${cap(DIA3[wd(c)])} ${+c.slice(8)}</button>`).join("")}<div class="hr" style="border-bottom:1px solid var(--edge)"></div>${days.map(c => `<div class="al">${its.filter(x => !x.time && x.date <= c && x.end >= c).map(x => evB(x)).join("")}</div>`).join("")}<div class="hr">${Array.from({ length: 23 }, (_, i) => `<span style="top:${(i + 1) * PX}px">${pad(i + 1)}</span>`).join("")}</div>${days.map(colDay).join("")}</div></div><p class="mut" style="margin-top:8px">Tocá un horario libre para crear un evento.</p>`;
  }
  return head(title, "", add("events", "Nuevo evento")) + `<div class="quick" style="align-items:center">${chips("cal.m", [["mes", "Mes"], ["semana", "Semana"], ["dia", "Día"]], m)}<div style="margin-left:auto;display:flex;align-items:center">${iBtn("calgo", "left", "Anterior", -1)}<button class="b s" data-a="calgo" data-v="0">Hoy</button>${iBtn("calgo", "right", "Siguiente", 1)}</div></div>${body}
  <section style="margin-top:22px"><div class="sec"><h3>Qué se ve</h3><button class="b s" data-go="conectar">${ic("link", 16)}Conectar o importar</button></div><div class="chips">${Object.entries(SRC).filter(([k]) => k !== "clase" || cfg().acad).map(([k, n]) => `<button class="chip" aria-pressed="${srcs.includes(k)}" data-a="src" data-v="${k}">${n}</button>`).join("")}</div></section>`;
};
V.conectar = () => head("Conectar calendarios", "Pasá eventos entre Tuki y tu calendario de siempre con archivos .ics. Si volvés a importar el mismo archivo, se actualiza lo que cambió y no se duplica nada.") + `<div class="two"><div class="col">
  <section class="card"><header><h2>Traer eventos</h2></header><div class="f"><label for="ics-cat">Guardarlos en la categoría</label><select id="ics-cat">${cats().map(c => `<option value="${e(c.id)}" ${c.id === "eventos" ? "selected" : ""}>${e(c.name)}</option>`).join("")}</select><label for="ics-file" style="margin-top:8px">Archivo .ics</label><input type="file" id="ics-file" accept=".ics,text/calendar" data-ch="ics"></div><div id="ics-out" class="mut" role="status" style="margin-top:10px">${ui.icsMsg || ""}</div></section>
  <section class="card"><header><h2>Llevar eventos</h2></header><p>Se exportan tus eventos, clases, exámenes, entregas y pagos del próximo año, con sus recordatorios. Importalo en el calendario del celular para que te avise aunque Tuki esté cerrada.</p><p style="margin-top:14px"><button class="b p" data-a="icsout">${ic("dl", 18)}Exportar .ics</button></p></section></div>
  <div class="col">${[["Google Calendar", "En la computadora, abrí Google Calendar y andá a Configuración, Importar y exportar, Exportar. Descarga un .zip: descomprimilo y elegí el .ics que quieras traer.", "En esa misma pantalla, elegí Importar y seleccioná el archivo de Tuki."], ["Apple Calendar / iCloud", "En la Mac, elegí el calendario y usá Archivo, Exportar, Exportar.", "En la Mac, abrí el archivo y elegí el calendario. En el iPhone, mandátelo por mail y tocá el adjunto para agregar los eventos."], ["Microsoft Outlook", "En Outlook web, andá a Configuración, Calendario, Calendarios compartidos. Publicá el calendario y descargá el enlace ICS.", "En Outlook web, elegí Agregar calendario y después Cargar desde archivo."]].map(([n, a, b]) => `<section class="card"><header><h3>${n}</h3></header><p><b>Para traer:</b> ${a}</p><p style="margin-top:8px"><b>Para llevar:</b> ${b}</p></section>`).join("")}<p class="mut">La sincronización automática con estos servicios no está activada: cada uno pide registrar la app con una cuenta de desarrollador.</p></div></div>`;
