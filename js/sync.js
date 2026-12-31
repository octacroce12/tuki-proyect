"use strict";
/* Guardado en la nube: cada colección es un archivo JSON en un repositorio privado de GitHub.
   Se trabaja siempre sobre la copia del navegador (IndexedDB) y de fondo se combina con GitHub:
   gana la versión más nueva de cada elemento (_u) y los borrados dejan marca, así dos dispositivos no se pisan. */
const cloud = {
  cfg: window.TUKI_GITHUB?.repo ? window.TUKI_GITHUB : null, state: "", at: 0, timer: 0, busy: false, again: false,
  get key() { try { return localStorage.getItem("tuki-key") || ""; } catch { return ""; } },
  set key(v) { try { v ? localStorage.setItem("tuki-key", v) : localStorage.removeItem("tuki-key"); } catch { } },
  json(k) { try { return JSON.parse(localStorage.getItem("tuki-" + k) || "{}"); } catch { return {}; } },
  keep(k, v) { try { localStorage.setItem("tuki-" + k, JSON.stringify(v)); } catch { } }
};
const cloudOn = () => !inClaude && !!cloud.cfg;
const pending = () => Object.keys(cloud.json("dirty")).length;
async function gh(path, opt = {}, key = cloud.key) {
  const r = await fetch(`https://api.github.com/repos/${cloud.cfg.owner}/${cloud.cfg.repo}${path}`, { cache: "no-store", ...opt, headers: { Accept: "application/vnd.github+json", "X-GitHub-Api-Version": "2022-11-28", ...opt.headers, Authorization: "Bearer " + key } });
  if (!r.ok) { const x = new Error("GitHub " + r.status); x.status = r.status; x.limit = r.headers.get("x-ratelimit-remaining") === "0" || !!r.headers.get("retry-after"); throw x; } return r;
}
const b64 = s => { const u = new TextEncoder().encode(s); let o = ""; for (let i = 0; i < u.length; i += 32768) o += String.fromCharCode(...u.subarray(i, i + 32768)); return btoa(o); };
/* un elemento por línea: el historial de GitHub queda liviano y legible */
const dump = f => { const part = o => Object.keys(o).sort().map(k => JSON.stringify(k) + ":" + JSON.stringify(o[k])).join(",\n"); return `{"v":1,"items":{\n${part(f.items)}\n},"del":{\n${part(f.del)}\n}}\n`; };
const DEEP = new Set(["hlog", "settings", "bills"]);
/* combina dos versiones {items, del}; es simétrica, así que todos los dispositivos llegan al mismo resultado */
function mergeCol(c, a, b) {
  const items = {}, del = {}, ids = new Set([...Object.keys(a.items), ...Object.keys(b.items), ...Object.keys(a.del), ...Object.keys(b.del)]);
  for (const id of ids) {
    const x = a.items[id], y = b.items[id], d = Math.max(a.del[id] || 0, b.del[id] || 0), ux = x?._u || 0, uy = y?._u || 0; let w = x || y;
    if (x && y) { const xNew = ux !== uy ? ux > uy : JSON.stringify(x) > JSON.stringify(y), [o, n] = xNew ? [y, x] : [x, y]; w = DEEP.has(c) ? merge(o, n) : n; }
    if (w && d <= (w._u || 0) && !(d && !w._u)) items[id] = w; else if (d) del[id] = d;
  }
  return { items, del };
}
const range = c => IDBKeyRange.bound(c + "/", c + "/\uffff");
async function txCol(c, fn) { /* lee y escribe una colección en una sola transacción */
  const d = await idb.open(); return new Promise((ok, no) => {
    const t = d.transaction("docs", "readwrite"), s = t.objectStore("docs"), f = { items: {}, del: {} }; let out;
    const scan = (p, o, next) => { const r = s.openCursor(range(p)); r.onsuccess = () => { const k = r.result; if (k) { o[k.key.slice(p.length + 1)] = k.value; k.continue(); } else next(); }; };
    scan(c, f.items, () => scan("_del/" + c, f.del, () => {
      out = fn(f); if (!out) return; for (const [p, o, n] of [[c, f.items, out.items], ["_del/" + c, f.del, out.del]]) { for (const id in n) if (JSON.stringify(n[id]) !== JSON.stringify(o[id])) { s.put(n[id], p + "/" + id); out.changed = true; } for (const id in o) if (!(id in n)) { s.delete(p + "/" + id); out.changed = true; } }
    }));
    t.oncomplete = () => ok(out); t.onerror = t.onabort = () => no(t.error);
  });
}
async function treeOf(key) { try { const t = await (await gh("/git/trees/HEAD?recursive=1", {}, key)).json(); return Object.fromEntries(t.tree.filter(x => x.type === "blob").map(x => [x.path, x.sha])); } catch (x) { if (x.status === 409) return {}; if (x.status === 404) { await gh("", {}, key); return {}; } throw x; } }
function markDirty(c) { if (!cloudOn()) return; const d = cloud.json("dirty"); d[c] = Date.now(); cloud.keep("dirty", d); if (cloud.key) { cloud.state = "saving"; sayCloud(); clearTimeout(cloud.timer); cloud.timer = setTimeout(sync, 2500); } }
async function sync() {
  if (!cloudOn() || !cloud.key || store.mode === "wait") return; if (cloud.busy) { cloud.again = true; return; }
  cloud.busy = true; clearTimeout(cloud.timer); let changed = false;
  const run = async () => {
    const tree = await treeOf(), shas = cloud.json("shas"), dirty = cloud.json("dirty");
    for (const c of COLS) {
      const path = `datos/${c}.json`; if (!dirty[c] && (tree[path] || "") === (shas[c] || "")) continue;
      for (let n = 0; ; n++) {
        const now = cloud.json("dirty"), mark = now[c]; delete now[c]; cloud.keep("dirty", now);
        try {
          const old = tree[path] ? await (await gh("/git/blobs/" + tree[path], { headers: { Accept: "application/vnd.github.raw+json" } })).text() : "", far = old ? JSON.parse(old) : { items: {}, del: {} };
          const m = await txCol(c, near => mergeCol(c, near, { items: far.items || {}, del: far.del || {} })), txt = dump(m); changed ||= !!m.changed; let sha = tree[path];
          if (txt !== old && (old || Object.keys(m.items).length || Object.keys(m.del).length)) sha = (await (await gh("/contents/" + path, { method: "PUT", body: JSON.stringify({ message: "Agenda: " + c, content: b64(txt), ...(sha ? { sha } : {}) }) })).json()).content.sha;
          const k = cloud.json("shas"); k[c] = sha || ""; cloud.keep("shas", k); break;
        } catch (x) {
          if (mark || x.status === 409 || x.status === 422) { const d = cloud.json("dirty"); d[c] ||= mark || 1; cloud.keep("dirty", d); }
          if ((x.status === 409 || x.status === 422) && n < 4) { await new Promise(r => setTimeout(r, 400 + Math.random() * 900 * (n + 1))); Object.assign(tree, { [path]: undefined }, await treeOf()); continue; } throw x;
        }
      }
    }
  };
  try { await (navigator.locks ? navigator.locks.request("tuki-sync", run) : run()); cloud.at = Date.now(); cloud.state = pending() ? "saving" : "ok"; }
  catch (x) { console.warn("sync", x?.status || x?.name, x?.message); cloud.state = x.status === 401 ? "key" : x.limit ? "wait" : x.status === 403 || x.status === 404 ? "denied" : x.status ? "error" : "offline"; }
  cloud.busy = false; if (changed) { await loadLocal(); chan?.postMessage(1); } sayCloud(); status();
  if (cloud.again || (cloud.state === "saving" && pending())) { cloud.again = false; clearTimeout(cloud.timer); cloud.timer = setTimeout(sync, 1500); }
}
const SAY = { saving: "Guardando…", ok: "Guardado", offline: "Sin conexión", key: "Clave vencida", denied: "Sin permiso", wait: "En espera", error: "Sin guardar en la nube" };
function sayCloud() { const x = $("#save"); if (x) { x.textContent = cloudOn() && cloud.key ? SAY[cloud.state] || "" : ""; x.dataset.s = cloud.state; } }
async function unlock(key) {
  key = key.trim(); if (!key) return "Pegá la clave."; if (!/^[\w-]{20,300}$/.test(key)) return "Eso no parece una clave. Copiala entera, sin espacios.";
  let tree; try { tree = await treeOf(key); } catch (x) { return x.status === 401 ? "La clave no es correcta o venció." : x.status === 403 || x.status === 404 ? "Esa clave no tiene permiso para esta agenda." : "No hay conexión. Probá de nuevo."; }
  /* si la agenda ya existe, sus ajustes le ganan a los de este dispositivo */
  if (tree["datos/settings.json"]) await txCol("settings", f => ({ items: Object.fromEntries(Object.entries(f.items).map(([k, v]) => [k, { ...v, _u: 1 }])), del: f.del }));
  cloud.keep("shas", {}); cloud.keep("dirty", Object.fromEntries(COLS.map(c => [c, 1]))); cloud.key = key; cloud.state = "saving"; store.mode = "wait"; await loadLocal(); await sync(); render(true); return "";
}
/* cerrar en este dispositivo: primero sube lo pendiente y después borra la copia local */
async function lock() { await sync(); if (pending()) return false; cloud.key = ""; cloud.keep("shas", {}); cloud.keep("dirty", {}); await idb.clear(); chan?.postMessage(1); await loadLocal(); return true; }
const gate = () => `<section class="gate">${tuki("happy", 170)}<h1>Esta agenda tiene dueña</h1><p>Pegá tu clave para abrirla y editarla. Queda guardada en este dispositivo.</p><form class="quick" data-sub="unlock"><input type="password" id="g-key" aria-label="Clave" autocomplete="current-password" spellcheck="false"><button class="b p">Abrir</button></form><p id="g-err" role="alert"></p></section>`;
if (cloudOn()) { setInterval(() => { if (!document.hidden) sync(); }, 60000); addEventListener("online", sync); addEventListener("visibilitychange", () => { if (!document.hidden || pending()) sync(); }); }
