"use strict";
/* Formularios: cada tipo describe sus campos; el motor arma la ventana, valida y guarda */
const O = (o, none) => [...(none ? [["", none]] : []), ...(Array.isArray(o) ? o : Object.entries(o))];
const catO = () => cats().map(c => [c.id, c.name]);
const subO = none => O(L("subjects").sort(by(s => norm(s.name))).map(s => [s.id, s.name]), none || "Sin materia");
const proO = () => O(L("projects").map(s => [s.id, s.title]), "Ninguno");
const CUR = { ARS: "Pesos", USD: "Dólares" };
const TXCAT = ["Comida", "Transporte", "Facultad", "Casa", "Salidas", "Salud", "Ropa", "Suscripciones", "Regalos", "Cuotas", "Ahorro", "Otros"];
const INCAT = ["Sueldo", "Beca", "Mesada", "Ventas", "Regalo", "Otros"];
const REPS = [["", "No se repite"], ["D1", "Todos los días"], ["WD", "De lunes a viernes"], ["W1", "Todas las semanas"], ["W2", "Cada dos semanas"], ["M1", "Todos los meses"], ["Y1", "Todos los años"]];
const REM = [["", "Sin recordatorio"], ["0", "A la hora"], ["10", "10 minutos antes"], ["30", "30 minutos antes"], ["60", "1 hora antes"], ["1440", "1 día antes"], ["10080", "1 semana antes"]];
const PST = { idea: "Por empezar", curso: "En curso", listo: "Entregado" };
const SST = { cursando: "Cursando", regular: "Regular, falta el final", aprobada: "Aprobada" };
const repKey = r => !r?.f ? "" : r.f === "W" && String([...(r.days || [])].sort()) === "1,2,3,4,5" && (r.n || 1) === 1 ? "WD" : (!r.days?.length || r.days.length === 1) && REPS.some(x => x[0] === r.f + (r.n || 1)) ? r.f + (r.n || 1) : "X";
const repF = v => [{ k: "rep", l: "Repetición", t: "select", o: v.rep && repKey(v.rep) === "X" ? [...REPS, ["X", "Personalizada (la original)"]] : REPS, get: x => repKey(x.rep), h: 1 }, { k: "until", l: "Repetir hasta", t: "date", get: x => x.rep?.until, h: 1, hint: "Opcional" }];
function repOut(o, old) {
  const k = o.rep, u = o.until; delete o.until;
  if (!k) { o.rep = null; return; }
  o.rep = k === "X" ? { ...old.rep } : k === "WD" ? { f: "W", n: 1, days: [1, 2, 3, 4, 5] } : { f: k[0], n: +k[1] };
  delete o.rep.until; if (u) o.rep.until = u;
}
const F = {
  tasks: { n: "tarea", def: () => ({ prio: 2, cat: cfg().acad ? "facu" : "personal", date: today() }), f: v => [
    { k: "title", l: "Qué hay que hacer", r: 1 }, { k: "date", l: "Fecha", t: "date", h: 1 }, { k: "time", l: "Hora", t: "time", h: 1 },
    { k: "prio", l: "Prioridad", t: "select", o: [[3, "Alta"], [2, "Media"], [1, "Baja"]], num: 1, h: 1 }, { k: "cat", l: "Categoría", t: "select", o: catO(), h: 1 }, ...repF(v),
    { k: "project", l: "Trabajo o proyecto", t: "select", o: proO() }, { k: "notes", l: "Notas", t: "textarea" }],
    out(o, old) { repOut(o, old); if (o.rep && !o.date) return { date: "Una tarea que se repite necesita fecha de inicio." }; if (!o.rep) { o.dones = null; } else { o.done = false; o.doneAt = null; } } },
  events: { n: "evento", fem: 0, def: () => ({ date: today(), cat: "eventos", remind: 30 }), f: v => [
    { k: "title", l: "Evento", r: 1 }, { k: "date", l: "Empieza", t: "date", r: 1, h: 1 }, { k: "time", l: "Hora", t: "time", h: 1, hint: "Vacío: todo el día" }, { k: "end", l: "Termina", t: "date", h: 1 }, { k: "to", l: "Hora de fin", t: "time", h: 1 },
    { k: "cat", l: "Categoría", t: "select", o: catO(), h: 1 }, { k: "remind", l: "Recordatorio", t: "select", o: v.remind != null && !REM.some(r => r[0] === String(v.remind)) ? [...REM, [v.remind, v.remind + " minutos antes"]] : REM, num: 1, h: 1 }, ...repF(v), { k: "color", l: "Color", t: "color", none: "Usar el de la categoría" }, { k: "place", l: "Lugar o enlace" }, { k: "notes", l: "Notas", t: "textarea" }],
    out(o, old) { repOut(o, old); if (!o.end || !o.time && o.end < o.date) o.end = o.date; if (o.end < o.date) return { end: "Termina antes de empezar." }; if (o.time && o.to && o.end === o.date && o.to <= o.time) return { to: "La hora de fin es anterior al inicio." }; if (!o.time) o.to = ""; if (!o.time && +o.remind < 1440 && o.remind !== null) o.remind = 1440; } },
  notes: { n: "nota", fem: 1, def: () => ({ color: "#ffd1e6" }), f: () => [{ k: "text", l: "Nota", t: "textarea", r: 1, rows: 6 }, { k: "color", l: "Color del papel", t: "color", pal: ["#ffd1e6", "#ffffff", "#e8d9f7", "#d6f2ec", "#fff0b8", "#2b1a2c"] }] },
  counts: { n: "cuenta regresiva", fem: 1, f: () => [{ k: "title", l: "Qué esperás", r: 1 }, { k: "date", l: "Fecha", t: "date", r: 1 }] },
  links: { n: "acceso directo", f: () => [{ k: "name", l: "Nombre", r: 1 }, { k: "url", l: "Dirección web", t: "url", r: 1 }] },
  cats: { n: "categoría", fem: 1, def: () => ({ color: PAL[3] }), f: () => [{ k: "name", l: "Nombre", r: 1 }, { k: "color", l: "Color", t: "color" }] },
  subjects: { n: "materia", fem: 1, def: () => ({ color: PAL[L("subjects").length % PAL.length], status: "cursando", from: today() }), f: () => [
    { k: "name", l: "Materia", r: 1 }, { k: "prof", l: "Profesor o profesora", h: 1 }, { k: "mail", l: "Mail de la cátedra", h: 1 }, { k: "status", l: "Estado", t: "select", o: O(SST), h: 1 }, { k: "final", l: "Nota final", t: "number", h: 1, hint: "Si ya la aprobaste" },
    { k: "slots", l: "Horarios de clase", t: "rows", c: [["d", "select", O([1, 2, 3, 4, 5, 6, 0].map(d => [d, cap(DIAS[d])]))], ["from", "time", "Desde"], ["to", "time", "Hasta"], ["room", "text", "Aula"]] },
    { k: "from", l: "Empieza la cursada", t: "date", h: 1 }, { k: "to", l: "Termina la cursada", t: "date", h: 1 }, { k: "classes", l: "Clases en total", t: "number", h: 1, hint: "Para calcular la asistencia" }, { k: "miss", l: "Faltas", t: "number", h: 1 }, { k: "color", l: "Color", t: "color" }, { k: "link", l: "Campus o carpeta", t: "url" }] },
  exams: { n: "examen o entrega", f: () => [{ k: "title", l: "Título", r: 1 }, { k: "kind", l: "Tipo", t: "select", o: O(KIND), h: 1 }, { k: "subject", l: "Materia", t: "select", o: subO(), h: 1 }, { k: "date", l: "Fecha", t: "date", r: 1, h: 1 }, { k: "time", l: "Hora", t: "time", h: 1 }, { k: "grade", l: "Nota", t: "number", h: 1, min: 0, max: 10, hint: "De 0 a 10" }, { k: "weight", l: "Peso en el promedio", t: "number", h: 1, hint: "1 si todas valen igual" }, { k: "topics", l: "Temas", t: "textarea", hint: "Uno por línea, para armar el plan de estudio" }, { k: "done", l: "Ya lo rendí o entregué", t: "check" }], def: () => ({ kind: "parcial", weight: 1, date: "" }), out(o) { if (o.grade != null) o.done = true; } },
  papers: { n: "apunte", f: () => [{ k: "title", l: "Título", r: 1 }, { k: "subject", l: "Materia", t: "select", o: subO() }, { k: "body", l: "Apunte", t: "textarea", rows: 10 }, { k: "link", l: "Enlace al archivo", t: "url" }] },
  projects: { n: "trabajo", def: () => ({ status: "idea", color: PAL[0], kind: "tp" }), f: () => [{ k: "title", l: "Trabajo", r: 1 }, { k: "subject", l: "Materia", t: "select", o: subO(), h: 1 }, { k: "due", l: "Entrega", t: "date", h: 1 }, { k: "status", l: "Estado", t: "select", o: O(PST), h: 1 }, { k: "team", l: "Con quién", h: 1 }, { k: "steps", l: "Pasos", t: "rows", c: [["done", "checkbox"], ["text", "text", "Paso"]] }, { k: "color", l: "Color", t: "color" }, { k: "link", l: "Enlace al documento", t: "url" }, { k: "notes", l: "Consigna y notas", t: "textarea" }] },
  contacts: { n: "contacto", def: () => ({ kind: "Cátedra" }), f: () => [{ k: "name", l: "Nombre", r: 1 }, { k: "kind", l: "Tipo", t: "select", o: ["Cátedra", "Compañía de cursada", "Trámites", "Turnos y salud", "Trabajo", "Otro"].map(x => [x, x]), h: 1 }, { k: "subject", l: "Materia", t: "select", o: subO(), h: 1 }, { k: "mail", l: "Mail", h: 1 }, { k: "tel", l: "Teléfono", h: 1 }, { k: "notes", l: "Notas", t: "textarea" }] },
  mails: { n: "mail a seguir", def: () => ({ date: today(), status: "espero", due: addD(today(), 3) }), f: () => [{ k: "title", l: "Asunto", r: 1 }, { k: "who", l: "Persona", h: 1 }, { k: "status", l: "Estado", t: "select", o: O(MST), h: 1 }, { k: "date", l: "Fecha del mail", t: "date", h: 1 }, { k: "due", l: "Volver a mirar el", t: "date", h: 1 }, { k: "notes", l: "Notas", t: "textarea" }] },
  docs: { n: "documento", f: () => [{ k: "title", l: "Documento", r: 1 }, { k: "kind", l: "Tipo", t: "select", o: ["Certificado", "Constancia", "Inscripción", "Programa", "Bibliografía", "Personal", "Otro"].map(x => [x, x]), h: 1 }, { k: "due", l: "Vence", t: "date", h: 1 }, { k: "link", l: "Enlace al archivo", t: "url" }, { k: "notes", l: "Dónde está, número, notas", t: "textarea" }] },
  checks: { n: "checklist", fem: 1, f: () => [{ k: "title", l: "Nombre", r: 1 }, { k: "items", l: "Puntos", t: "rows", c: [["done", "checkbox"], ["text", "text", "Punto"]] }] },
  habits: { n: "hábito", def: () => ({ color: PAL[0], days: [0, 1, 2, 3, 4, 5, 6], from: today() }), f: () => [{ k: "name", l: "Hábito", r: 1 }, { k: "days", l: "Qué días", t: "days" }, { k: "color", l: "Color", t: "color" }, { k: "from", l: "Desde", t: "date", hint: "Los días anteriores no cuentan en los porcentajes" }], out(o) { if (!o.days.length) return { days: "Elegí al menos un día." }; o.from ||= today(); } },
  tx: { n: "movimiento", def: () => ({ kind: "out", date: today(), cat: "Comida", cur: cfg().cur }), f: v => [{ k: "kind", l: "Tipo", t: "select", o: [["out", "Gasto"], ["in", "Ingreso"]], h: 1, re: 1 }, { k: "amount", l: "Monto", t: "number", r: 1, h: 1, min: 0 }, { k: "cat", l: "Categoría", t: "select", o: [...new Set([...(v.kind === "in" ? INCAT : TXCAT), ...(v.cat && !v._re ? [v.cat] : [])])].map(x => [x, x]), h: 1 }, { k: "date", l: "Fecha", t: "date", r: 1, h: 1 }, { k: "cur", l: "Moneda", t: "select", o: O(CUR), h: 1 }, { k: "fixed", l: "Es un gasto fijo", t: "check", h: 1 }, { k: "note", l: "Detalle" }], out(o) { if (o.kind === "in") o.fixed = false; } },
  budgets: { n: "presupuesto", def: () => ({ cat: "Comida", cur: cfg().cur }), f: () => [{ k: "cat", l: "Categoría", t: "select", o: TXCAT.map(x => [x, x]), h: 1 }, { k: "amount", l: "Tope por mes", t: "number", r: 1, h: 1, min: 0 }, { k: "cur", l: "Moneda", t: "select", o: O(CUR) }], out(o, old) { if (L("budgets").some(b => b.id !== old.id && b.cat === o.cat && b.cur === o.cur)) return { cat: "Ya hay un presupuesto para esa categoría." }; } },
  bills: { n: "pago mensual", def: () => ({ day: 10, cat: "Suscripciones", cur: cfg().cur, from: today().slice(0, 7) }), f: () => [{ k: "name", l: "Pago", r: 1 }, { k: "amount", l: "Monto", t: "number", r: 1, h: 1, min: 0 }, { k: "day", l: "Día de vencimiento", t: "number", r: 1, h: 1, min: 1, max: 31 }, { k: "cat", l: "Categoría", t: "select", o: TXCAT.map(x => [x, x]), h: 1 }, { k: "cur", l: "Moneda", t: "select", o: O(CUR), h: 1 }] },
  debts: { n: "deuda o compra en cuotas", fem: 1, def: () => ({ n: 3, paid: 0, first: today(), cur: cfg().cur }), f: () => [{ k: "name", l: "Qué es", r: 1 }, { k: "amount", l: "Monto de cada cuota", t: "number", r: 1, h: 1, min: 0 }, { k: "n", l: "Cantidad de cuotas", t: "number", r: 1, h: 1, min: 1, max: 480 }, { k: "paid", l: "Cuotas ya pagadas", t: "number", h: 1, min: 0 }, { k: "first", l: "Vence la primera", t: "date", r: 1, h: 1 }, { k: "cur", l: "Moneda", t: "select", o: O(CUR) }], out(o) { o.n = Math.round(o.n); o.paid = clamp(Math.round(o.paid || 0), 0, o.n); } },
  savings: { n: "meta de ahorro", fem: 1, def: () => ({ now: 0, cur: cfg().cur }), f: () => [{ k: "name", l: "Para qué", r: 1 }, { k: "target", l: "Objetivo", t: "number", r: 1, h: 1, min: 1 }, { k: "now", l: "Ya tengo", t: "number", h: 1, min: 0 }, { k: "date", l: "Para cuándo", t: "date", h: 1 }, { k: "cur", l: "Moneda", t: "select", o: O(CUR), h: 1 }] },
  goals: { n: "meta", fem: 1, def: () => ({ kind: "meta", term: "corto", pct: 0 }), f: () => [{ k: "title", l: "Qué querés lograr", r: 1 }, { k: "kind", l: "Tipo", t: "select", o: O(GK), h: 1 }, { k: "term", l: "Plazo", t: "select", o: O(GT), h: 1 }, { k: "date", l: "Fecha objetivo", t: "date", h: 1 }, { k: "price", l: "Precio estimado", t: "number", h: 1, min: 0 }, { k: "img", l: "Imagen", t: "img" }, { k: "pct", l: "Avance (%)", t: "number", min: 0, max: 100, h: 1, hint: "Con pasos cargados se calcula solo" }, { k: "link", l: "Enlace", t: "url", h: 1 }, { k: "steps", l: "Pasos", t: "rows", c: [["done", "checkbox"], ["text", "text", "Paso"]] }, { k: "notes", l: "Por qué lo quiero", t: "textarea" }, { k: "done", l: "¡Cumplida!", t: "check" }], out(o, old) { o.doneAt = o.done ? old.doneAt || today() : null; } }
};
const MST = { espero: "Espero respuesta", debo: "Tengo que responder", listo: "Resuelto" };
const GK = { meta: "Meta personal", viaje: "Viaje", compra: "Compra deseada", proyecto: "Proyecto" };
const GT = { corto: "Corto plazo", mediano: "Mediano plazo", largo: "Largo plazo" };

let M = null; /* ventana abierta: {type,id,val} */
const palette = (k, v, pal, none) => `<div class="pals" data-k="${k}">${none ? `<label class="ckl"><input type="checkbox" data-nocolor ${v ? "" : "checked"}>${none}</label>` : ""}${pal.map(c => `<button type="button" style="--c:${c}" aria-label="Color ${c}" data-a="pal" data-v="${c}" class="${c === v ? "on" : ""}"></button>`).join("")}<input type="color" aria-label="Otro color" value="${color(v)}"></div>`;
const rowH = (c, r = {}) => `<div class="rw">${c.map(([k, t, o]) => t === "select" ? `<select data-c="${k}" aria-label="Día">${o.map(([a, b]) => `<option value="${a}" ${String(a) === String(r[k]) ? "selected" : ""}>${b}</option>`).join("")}</select>` : t === "checkbox" ? `<input type="checkbox" data-c="${k}" aria-label="Hecho" ${r[k] ? "checked" : ""}>` : `<input type="${t}" data-c="${k}" aria-label="${o}" placeholder="${o}" value="${e(r[k])}">`).join("")}<button type="button" class="i" data-a="rowdel" aria-label="Quitar">${ic("x")}</button></div>`;
function field(f, v) {
  const id = "f-" + f.k, val = f.get ? f.get(v) : v[f.k], lab = `<label for="${id}">${f.l}${f.r ? "" : ""}</label>`; let c;
  if (f.t === "textarea") c = `<textarea id="${id}" rows="${f.rows || 3}">${e(val)}</textarea>`;
  else if (f.t === "select") c = `<select id="${id}" ${f.re ? 'data-ch="reform"' : ""}>${f.o.map(([a, b]) => `<option value="${e(a)}" ${String(a) === String(val ?? "") ? "selected" : ""}>${e(b)}</option>`).join("")}</select>`;
  else if (f.t === "check") return `<div class="f ${f.h ? "h" : ""}"><label class="ckl"><input type="checkbox" id="${id}" ${val ? "checked" : ""}>${f.l}</label></div>`;
  else if (f.t === "days") return `<div class="f"><span class="lb">${f.l}</span><div class="cks" id="${id}">${[1, 2, 3, 4, 5, 6, 0].map(d => `<label><input type="checkbox" value="${d}" ${(val || []).includes(d) ? "checked" : ""}>${DIA3[d]}</label>`).join("")}</div></div>`;
  else if (f.t === "rows") return `<div class="f"><span class="lb">${f.l}</span><div class="rws" id="${id}">${(val || []).map(r => rowH(f.c, r)).join("")}</div><button type="button" class="b s" style="justify-self:start" data-a="rowadd" data-v="${f.k}">${ic("plus", 16)}Agregar</button></div>`;
  else if (f.t === "color") return `<div class="f" id="${id}"><span class="lb">${f.l}</span>${palette(f.k, val, f.pal || PAL, f.none)}</div>`;
  else if (f.t === "img") return `<div class="f"><label for="${id}">${f.l}</label><div class="rw"><input type="file" id="${id}" accept="image/*" data-ch="img"><input type="hidden" id="${id}-v" value="${e(val)}"></div><div id="${id}-p">${img(val) ? `<img src="${e(img(val))}" alt="Imagen elegida" style="max-width:160px;border-radius:10px;display:block"><button type="button" class="b s" data-a="imgdel" style="margin-top:6px">Quitar imagen</button>` : ""}</div></div>`;
  else c = `<input id="${id}" type="${f.t === "number" ? "text" : f.t === "url" ? "text" : f.t || "text"}" ${f.t === "number" ? 'inputmode="decimal"' : f.t === "url" ? 'inputmode="url" placeholder="https://"' : ""} value="${e(f.t === "number" && val != null ? String(val).replace(".", ",") : val)}" autocomplete="off">`;
  return `<div class="f ${f.h ? "h" : ""}">${lab}${c}${f.hint ? `<small>${f.hint}</small>` : ""}</div>`;
}
/* acepta 1.234,50 y 1234.5 */
const num = s => { s = String(s).trim().replace(/[$\s]/g, ""); if (!s) return null; if (s.includes(",")) s = s.replace(/\./g, "").replace(",", "."); else if (/^\d{1,3}(\.\d{3})+$/.test(s)) s = s.replace(/\./g, ""); return Number(s); };
function readForm(fs) {
  const o = {}, err = {};
  for (const f of fs) {
    const el = $("#f-" + f.k); if (!el) continue; let v;
    if (f.t === "check") v = el.checked;
    else if (f.t === "days") v = $$("input:checked", el).map(x => +x.value);
    else if (f.t === "rows") v = $$(".rw", el).map(r => Object.fromEntries($$("[data-c]", r).map(x => [x.dataset.c, x.type === "checkbox" ? x.checked : x.dataset.c === "d" ? +x.value : x.value.trim()]))).filter(r => r.text || r.from);
    else if (f.t === "color") v = $("[data-nocolor]", el)?.checked ? "" : $("input[type=color]", el).value;
    else if (f.t === "img") v = $("#f-" + f.k + "-v").value;
    else if (f.t === "number") { v = num(el.value); if (Number.isNaN(v)) err[f.k] = "Escribí un número."; else if (v != null && (f.min != null && v < f.min || f.max != null && v > f.max)) err[f.k] = f.max != null ? `Tiene que estar entre ${f.min ?? 0} y ${f.max}.` : `Tiene que ser ${f.min} o más.`; }
    else if (f.t === "url") { v = el.value.trim(); if (v && !link(v)) err[f.k] = "Usá una dirección que empiece con https://"; else if (v) v = link(v); }
    else { v = el.value.trim(); if (f.num) v = v === "" ? null : +v; }
    if (f.r && (v === "" || v == null)) err[f.k] ||= "Falta completar esto.";
    o[f.k] = v;
  }
  return { o, err };
}
function openForm(type, id, preset, custom) {
  const d = custom || F[type], over = { cats: CATS0, links: LINKS0 }[type], base = id ? G(type, id) || over?.find(x => x.id === id) : null; if (id && !base) return;
  const val = { ...(d.def && !id ? d.def() : {}), ...(base || {}), ...(preset || {}) }; M = { type, id: id || "", val, d, last: M?.last || document.activeElement };
  drawForm();
}
function drawForm() {
  const { d, val, id, type } = M, fem = d.fem ?? ["tasks"].includes(type);
  $("#modal").innerHTML = `<form class="dlg" role="dialog" aria-modal="true" aria-labelledby="dlg-t" data-sub="form" novalidate><header><h2 id="dlg-t">${d.title || (id ? "Editar " : fem ? "Nueva " : "Nuevo ") + d.n}</h2><button type="button" class="i" data-a="close" aria-label="Cerrar">${ic("x")}</button></header><div class="bd">${d.f(val).map(f => field(f, val)).join("")}${d.extra?.(val) || ""}</div><footer>${id && !d.save ? `<button type="button" class="b del" data-a="delform">${ic("trash", 18)}Eliminar</button>` : ""}<button type="button" class="b" data-a="close">Cancelar</button><button class="b p">${d.ok || "Guardar"}</button></footer></form>`;
  ($(".bd input:not([type=hidden]),.bd textarea")).focus();
}
function submitForm() {
  const { d, val, type, id } = M, { o, err } = readForm(d.f(val)), more = Object.keys(err).length ? null : d.out?.(o, val); Object.assign(err, more || {});
  $$(".dlg .err").forEach(x => x.remove());
  if (Object.keys(err).length) { for (const k in err) $("#f-" + k)?.closest(".f").insertAdjacentHTML("beforeend", `<span class="err" role="alert">${err[k]}</span>`); $("#f-" + Object.keys(err)[0])?.focus(); return; }
  if (d.save) { if (d.save(o, val) !== false) closeModal(); return; }
  const base = id ? { ...val } : { ...val }; if (put(type, { ...base, ...o })) { closeModal(); toast(id ? "Cambios guardados" : cap(d.n) + (d.fem ?? type === "tasks" ? " creada" : " creado")); }
}
function closeModal() { const l = M?.last; M = null; $("#modal").innerHTML = ""; if (l?.isConnected) l.focus(); paint(); }
function info(title, html, foot = "") { M = { info: 1, last: document.activeElement }; $("#modal").innerHTML = `<div class="dlg" role="dialog" aria-modal="true" aria-labelledby="dlg-t"><header><h2 id="dlg-t">${title}</h2><button class="i" data-a="close" aria-label="Cerrar">${ic("x")}</button></header><div class="bd" style="grid-template-columns:minmax(0,1fr)">${html}</div>${foot ? `<footer>${foot}</footer>` : ""}</div>`; $(".dlg .i").focus(); }
