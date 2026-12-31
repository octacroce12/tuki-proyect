"use strict";
/* Importar y exportar .ics (RFC 5545): sirve para Google, Apple y Outlook */
const icsT = s => String(s || "").replace(/\\n/gi, "\n").replace(/\\([,;\\])/g, "$1");
const icsE = s => String(s || "").replace(/([\\;,])/g, "\\$1").replace(/\r?\n/g, "\\n");
const WD = ["SU", "MO", "TU", "WE", "TH", "FR", "SA"];
const WINTZ = { "Argentina Standard Time": "America/Argentina/Buenos_Aires", "E. South America Standard Time": "America/Sao_Paulo", "Romance Standard Time": "Europe/Madrid", "Eastern Standard Time": "America/New_York", "Pacific Standard Time": "America/Los_Angeles", "Central Standard Time": "America/Chicago", "GMT Standard Time": "Europe/London", "UTC": "UTC" };
function fromTZ(y, mo, d, h, mi, tz) {
  const u = Date.UTC(y, mo - 1, d, h, mi);
  const off = t => { const p = Object.fromEntries(new Intl.DateTimeFormat("en-US", { timeZone: tz, hourCycle: "h23", year: "numeric", month: "numeric", day: "numeric", hour: "numeric", minute: "numeric" }).formatToParts(t).map(x => [x.type, +x.value])); return Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute) - t; };
  let t = u - off(u); t = u - off(t); return new Date(t);
}
function icsDate(v, par = {}) {
  const m = /^(\d{4})(\d\d)(\d\d)(?:T(\d\d)(\d\d)\d*(Z)?)?/.exec(v || ""); if (!m) return null;
  if (!m[4]) return { date: `${m[1]}-${m[2]}-${m[3]}` };
  let d; const n = m.slice(1, 6).map(Number), tz = (par.TZID || "").replace(/"/g, "");
  if (m[6]) d = new Date(Date.UTC(n[0], n[1] - 1, n[2], n[3], n[4]));
  else { try { d = tz ? fromTZ(...n, WINTZ[tz] || tz) : null; } catch { d = null; } d ||= new Date(n[0], n[1] - 1, n[2], n[3], n[4]); }
  return { date: iso(d), time: hm(d) };
}
function parseICS(txt) {
  const lines = txt.replace(/\r\n?/g, "\n").replace(/\n[ \t]/g, "").split("\n"), out = []; let v = null, depth = 0, special = 0;
  for (const ln of lines) {
    const m = /^([\w-]+)((?:;[\w-]+=(?:"[^"]*"|[^;:"]*))*):(.*)$/.exec(ln); if (!m) continue;
    const k = m[1].toUpperCase(), par = Object.fromEntries((m[2].match(/;[\w-]+=(?:"[^"]*"|[^;]*)/g) || []).map(x => { const i = x.indexOf("="); return [x.slice(1, i).toUpperCase(), x.slice(i + 1)]; }));
    if (k === "BEGIN") { if (m[3].toUpperCase() === "VEVENT") { v = { ex: [] }; depth = 0; } else if (v) depth++; continue; }
    if (k === "END") { if (m[3].toUpperCase() === "VEVENT" && v) { out.push(v); v = null; } else if (v) depth--; continue; }
    if (!v) continue;
    if (depth) { if (k === "TRIGGER") { const t = /^-P(?:(\d+)D)?(?:T(?:(\d+)H)?(?:(\d+)M)?)?/.exec(m[3]); if (t && v.remind == null) v.remind = (+t[1] || 0) * 1440 + (+t[2] || 0) * 60 + (+t[3] || 0); } continue; }
    if (k === "DTSTART") v.s = icsDate(m[3], par); else if (k === "DTEND") v.e = icsDate(m[3], par);
    else if (k === "DURATION") v.dur = m[3]; else if (k === "SUMMARY") v.title = icsT(m[3]); else if (k === "LOCATION") v.place = icsT(m[3]);
    else if (k === "DESCRIPTION") v.notes = icsT(m[3]).slice(0, 4000); else if (k === "UID") v.uid = m[3]; else if (k === "STATUS") v.cancel = m[3].toUpperCase() === "CANCELLED";
    else if (k === "RRULE") v.rr = Object.fromEntries(m[3].split(";").map(x => x.split("="))); else if (k === "RECURRENCE-ID") v.rid = icsDate(m[3], par);
    else if (k === "EXDATE") m[3].split(",").forEach(x => { const d = icsDate(x, par); if (d) v.ex.push(d.date); });
  }
  const evs = []; for (const x of out) {
    if (!x.s) continue;
    const o = { title: x.title || "Sin título", date: x.s.date, time: x.s.time || "", to: "", place: x.place || "", notes: x.notes || "", uid: x.uid || "", cat: "eventos", ex: x.ex, cancel: x.cancel, rid: x.rid?.date || "" };
    if (x.remind != null) o.remind = x.remind;
    if (x.e) { if (x.s.time) { o.end = x.e.date; o.to = x.e.time || ""; } else o.end = x.e.date > x.s.date ? addD(x.e.date, -1) : x.s.date; }
    else if (x.dur && x.s.time) { const t = /P(?:(\d+)D)?(?:T(?:(\d+)H)?(?:(\d+)M)?)?/.exec(x.dur) || [], m = mins(x.s.time) + (+t[1] || 0) * 1440 + (+t[2] || 0) * 60 + (+t[3] || 0); o.end = addD(o.date, Math.floor(m / 1440)); o.to = tm(m); }
    if (x.rr) {
      const f = { DAILY: "D", WEEKLY: "W", MONTHLY: "M", YEARLY: "Y" }[x.rr.FREQ], bd = (x.rr.BYDAY || "").split(",").filter(Boolean);
      const odd = !f || bd.some(d => !WD.includes(d)) || (bd.length && f !== "W") || x.rr.BYSETPOS || (x.rr.BYMONTHDAY && +x.rr.BYMONTHDAY !== +o.date.slice(8)) || (x.rr.BYMONTH && (f !== "Y" || +x.rr.BYMONTH !== +o.date.slice(5, 7)));
      if (odd) { special++; o.special = true; } else {
        o.rep = { f, n: +x.rr.INTERVAL || 1 }; if (bd.length) o.rep.days = bd.map(d => WD.indexOf(d));
        if (x.rr.UNTIL) o.rep.until = icsDate(x.rr.UNTIL)?.date;
        else if (+x.rr.COUNT) { let c = +x.rr.COUNT, n = dn(o.date), last = n; const t = { ...o, ex: [] }; for (let g = 0; c > 0 && g < 40000; g++, n++) if (hits(t, n)) { c--; last = n; } o.rep.until = nd(last); }
      }
    }
    evs.push(o);
  }
  return { evs, special };
}
const evKey = v => norm(v.title) + "|" + v.date + "|" + (v.time || "");
function mergeICS(txt, catId) {
  const { evs, special } = parseICS(txt), byUid = new Map(), keys = new Map(), r = { add: 0, upd: 0, same: 0, gone: 0, special };
  for (const v of L("events")) { byUid.set((v.uid || v.id + "@tuki") + "|" + (v.rid || ""), v); keys.set(evKey(v), v); }
  const later = [];
  for (const o of evs) {
    /* clases, exámenes y pagos exportados por Tuki ya viven en sus secciones */
    if (/^(exams|projects|bills|debts|clase)-.*@tuki$/.test(o.uid)) { r.same++; continue; }
    const old = (o.uid && byUid.get(o.uid + "|" + o.rid)) || null, rid = o.rid;
    if (rid && o.uid) later.push([o.uid, rid]);
    if (o.cancel) { if (old) { drop("events", old.id, true); r.gone++; } continue; }
    delete o.cancel; delete o.special; if (!o.uid) delete o.uid; if (!o.ex.length) delete o.ex; if (!o.rid) delete o.rid;
    if (old) {
      const n = { ...old, ...o, cat: old.cat, color: old.color }; if (!o.rep) delete n.rep; const ex = [...new Set([...(old.ex || []), ...(o.ex || [])])]; if (ex.length) n.ex = ex;
      const sig = x => JSON.stringify([x.title, x.date, x.time || "", x.end || x.date, x.to || "", x.place || "", x.notes || "", x.rep || null, x.ex || []]);
      if (sig(n) === sig(old)) r.same++; else { put("events", n); r.upd++; } continue;
    }
    if (keys.has(evKey(o))) { r.same++; continue; }
    const n = put("events", { ...o, cat: catId || "eventos" }); if (!n) return r; r.add++; keys.set(evKey(n), n); byUid.set((n.uid || n.id + "@tuki") + "|" + (n.rid || ""), n);
  }
  for (const [u, d] of later) { const m = byUid.get(u + "|"); const cur = m && G("events", m.id); if (cur?.rep && !(cur.ex || []).includes(d)) patch("events", cur.id, { ex: [...(cur.ex || []), d] }); }
  return r;
}
function toICS(from) {
  const Z = new Date().toISOString().replace(/[-:]|\.\d+/g, ""), D = s => s.replace(/-/g, ""), T = (d, t) => D(d) + "T" + t.replace(":", "") + "00";
  const out = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Tuki Proyect//ES", "CALSCALE:GREGORIAN", "X-WR-CALNAME:Tuki Proyect"];
  const ev = (id, o) => {
    out.push("BEGIN:VEVENT", "UID:" + id, "DTSTAMP:" + Z);
    if (o.time) { let to = o.to, end = o.end || o.date; if (!to) { const m = mins(o.time) + 60; to = tm(m); end = addD(o.date, m >= 1440 ? 1 : 0); } else if (end === o.date && to <= o.time) end = addD(o.date, 1); out.push("DTSTART:" + T(o.date, o.time), "DTEND:" + T(end, to)); }
    else out.push("DTSTART;VALUE=DATE:" + D(o.date), "DTEND;VALUE=DATE:" + D(addD(o.end > o.date ? o.end : o.date, 1)));
    if (o.rep?.f) out.push("RRULE:FREQ=" + { D: "DAILY", W: "WEEKLY", M: "MONTHLY", Y: "YEARLY" }[o.rep.f] + (o.rep.n > 1 ? ";INTERVAL=" + o.rep.n : "") + (o.rep.days?.length ? ";BYDAY=" + o.rep.days.map(d => WD[d]).join(",") : "") + (o.rep.until ? ";UNTIL=" + D(o.rep.until) + (o.time ? "T235959" : "") : ""));
    for (const x of o.ex || []) out.push(o.time ? "EXDATE:" + T(x, o.time) : "EXDATE;VALUE=DATE:" + D(x));
    if (o.rid) out.push(o.time ? "RECURRENCE-ID:" + T(o.rid, o.ridTime || o.time) : "RECURRENCE-ID;VALUE=DATE:" + D(o.rid));
    out.push("SUMMARY:" + icsE(o.title)); if (o.place) out.push("LOCATION:" + icsE(o.place)); if (o.notes) out.push("DESCRIPTION:" + icsE(o.notes));
    if (o.remind != null && o.remind !== "") out.push("BEGIN:VALARM", "ACTION:DISPLAY", "DESCRIPTION:" + icsE(o.title), "TRIGGER:-PT" + (+o.remind) + "M", "END:VALARM"); out.push("END:VEVENT");
  };
  /* una ocurrencia movida se exporta como evento propio, porque la serie ya la excluye */
  for (const v of L("events")) ev(v.rid ? v.id + "@tuki" : v.uid || v.id + "@tuki", { ...v, rid: "" });
  for (const a of agenda(from || today(), addD(today(), 365), ["exam", "pay"])) if (!a.done) ev(`${a.col}-${a.id}-${a.date}@tuki`, { title: a.title, date: a.date, time: a.time, notes: a.sub, remind: 1440 });
  if (cfg().acad) for (const m of L("subjects")) if (m.status !== "aprobada") (m.slots || []).forEach((s, i) => { if (!s.from) return; const base = m.from || today(), d = occ({ date: base, rep: { f: "W", days: [+s.d] } }, base, addD(base, 6))[0]; ev(`clase-${m.id}-${i}@tuki`, { title: m.name, date: d, time: s.from, to: s.to, place: s.room, rep: { f: "W", until: m.to || addD(base, 150) } }); });
  out.push("END:VCALENDAR");
  const enc = new TextEncoder(), fold = l => { let r = "", n = 0; for (const c of l) { const b = enc.encode(c).length; if (n + b > 73) { r += "\r\n "; n = 1; } r += c; n += b; } return r; };
  return out.map(fold).join("\r\n") + "\r\n";
}
