"use strict";
/* Ilustraciones originales de Tuki Proyect e iconos */
const I = {
  home: "M4 11 12 4l8 7v9h-5v-6H9v6H4z", check: "M4 12.5 9.5 18 20 6.5", cal: "M4 6h16v14H4zM4 10h16M8 3v5M16 3v5", link: "M10 14a4 4 0 0 0 6 .4l3-3a4 4 0 0 0-6-6l-1 1M14 10a4 4 0 0 0-6-.4l-3 3a4 4 0 0 0 6 6l1-1",
  book: "M12 6C9 4 6 4 3 5v14c3-1 6-1 9 1 3-2 6-2 9-1V5c-3-1-6-1-9 1zM12 6v14", exam: "M6 3h9l4 4v14H6zM14 3v5h5M9 13h7M9 17h5", note: "M5 4h14v11l-5 5H5zM14 20v-5h5M9 9h6M9 13h3", chart: "M4 20h16M7 20v-7M12 20V6M17 20v-10",
  folder: "M3 6h7l2 3h9v10H3z", users: "M9 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM2.500 20c0-4 3-6 6.500-6s6.500 2 6.500 6M16 4.500a3.500 3.500 0 0 1 0 6.500M18 14.500c2.500.8 3.500 2.800 3.500 5.500", mail: "M3 6h18v13H3zM3 7l9 7 9-7", doc: "M6 3h12v18H6zM9 8h6M9 12h6M9 16h4", list: "M4 6l1.500 1.500L8 5M4 13l1.500 1.500L8 12M4 19.500h4M12 6.500h8M12 13.500h8M12 19.500h8",
  calc: "M5 3h14v18H5zM8 7h8M8 12h.01M12 12h.01M16 12h.01M8 16h.01M12 16h.01M16 16h.01", report: "M4 4h16v12H4zM8 21l4-5 4 5M8 12l3-3 2 2 3-4", star: "M12 3.500l2.600 5.600 6.100.7-4.500 4.200 1.200 6L12 17l-5.400 3 1.200-6-4.500-4.200 6.100-.7z", coin: "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM15 9c-.5-1-1.600-1.500-3-1.500-1.800 0-3 .9-3 2.200 0 3 6 1.500 6 4.500 0 1.400-1.200 2.300-3 2.300-1.500 0-2.700-.6-3.200-1.700M12 5.800v12.400", heart: "M12 20S4 15 4 9a4 4 0 0 1 8-1.500A4 4 0 0 1 20 9c0 6-8 11-8 11z",
  gear: "M12 15.500a3.500 3.500 0 1 0 0-7 3.500 3.500 0 0 0 0 7zM12 2.500v3M12 18.500v3M2.500 12h3M18.500 12h3M5.300 5.300l2.100 2.100M16.600 16.600l2.100 2.100M5.300 18.700l2.100-2.100M16.600 7.400l2.100-2.100", brush: "M14 4l6 6-8 8H6v-6zM11 7l6 6M6 18l-3 3", search: "M10.500 17a6.500 6.500 0 1 0 0-13 6.500 6.500 0 0 0 0 13zM15.500 15.500 21 21", bell: "M6 17V11a6 6 0 0 1 12 0v6l2 2H4zM10 21.500h4", plus: "M12 5v14M5 12h14", menu: "M4 7h16M4 12h16M4 17h16", x: "M6 6l12 12M18 6 6 18", left: "M15 5l-7 7 7 7", right: "M9 5l7 7-7 7", down: "M5 9l7 7 7-7", edit: "M4 20h4L19 9l-4-4L4 16z", trash: "M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13", loop: "M4 12a8 8 0 0 1 14-5l2 2M20 4v5h-5M20 12a8 8 0 0 1-14 5l-2-2M4 20v-5h5", flag: "M6 21V4h12l-3 4 3 4H6", up: "M12 16V4M7 9l5-5 5 5M4 20h16", dl: "M12 4v12M7 11l5 5 5-5M4 20h16", play: "M7 4l13 8-13 8z", pause: "M8 5v14M16 5v14", ext: "M14 4h6v6M20 4l-9 9M18 14v6H4V6h6"
};
const ic = (n, s = 20) => `<svg class="ic" width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${I[n] || I.star}"/></svg>`;

/* Tuki, la murciélaga: happy | party | sleepy | worry */
function tuki(mood = "happy", size = 120) {
  const eyes = { happy: `<ellipse cx="82" cy="92" rx="12" ry="14" fill="#fff"/><ellipse cx="118" cy="92" rx="12" ry="14" fill="#fff"/><ellipse cx="84" cy="94" rx="7" ry="9" fill="var(--pk)"/><ellipse cx="116" cy="94" rx="7" ry="9" fill="var(--pk)"/><circle cx="84" cy="95" r="4" fill="#17101a"/><circle cx="116" cy="95" r="4" fill="#17101a"/><circle cx="87" cy="90" r="2.500" fill="#fff"/><circle cx="119" cy="90" r="2.500" fill="#fff"/>`,
    party: `<path d="M71 95q11-15 22 0M107 95q11-15 22 0" fill="none" stroke="var(--pk2)" stroke-width="5" stroke-linecap="round"/>`,
    sleepy: `<path d="M71 92q11 10 22 0M107 92q11 10 22 0" fill="none" stroke="var(--pk2)" stroke-width="5" stroke-linecap="round"/><path d="M148 52h12l-12 14h12M166 34h8l-8 10h8" fill="none" stroke="var(--pk)" stroke-width="4" stroke-linejoin="round" stroke-linecap="round"/>` };
  eyes.worry = eyes.happy + `<path d="M70 76l18-7M130 76l-18-7" stroke="var(--pk2)" stroke-width="4" stroke-linecap="round"/>`;
  return `<svg class="tuki" width="${size}" height="${size * .85}" viewBox="0 0 200 170" aria-hidden="true">
  <g fill="#2b1a2c"><path d="M62 96C44 70 24 62 4 68c8 8 9 16 7 26 9-3 17 0 21 9 8-4 17-1 21 8z"/><path d="M138 96c18-26 38-34 58-28-8 8-9 16-7 26-9-3-17 0-21 9-8-4-17-1-21 8z"/></g>
  <path d="M4 68c20-6 40 2 58 28M196 68c-20-6-40 2-58 28" fill="none" stroke="var(--pk)" stroke-width="3"/>
  <path d="M58 66 56 24l30 24zM142 66l2-42-30 24z" fill="#17101a"/><path d="M65 56 63 37l15 13zM135 56l2-19-15 13z" fill="var(--pk2)"/>
  <ellipse cx="100" cy="98" rx="49" ry="51" fill="#17101a"/><path d="M61 128a49 51 0 0 0 78 0q-39 18-78 0z" fill="#2b1a2c"/>
  ${eyes[mood] || eyes.happy}
  ${mood === "party" || mood === "sleepy" ? "" : `<path d="M70 84l-8-5M72 79l-6-7M130 84l8-5M128 79l6-7" stroke="#17101a" stroke-width="3.500" stroke-linecap="round"/>`}
  <ellipse cx="68" cy="110" rx="8" ry="5" fill="var(--pk)" opacity=".75"/><ellipse cx="132" cy="110" rx="8" ry="5" fill="var(--pk)" opacity=".75"/>
  <path d="${mood === "worry" ? "M92 119q8-7 16 0" : "M89 112q11 11 22 0"}" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round"/>${mood === "worry" ? "" : `<path d="M94 115l3 8 4-6z" fill="#fff"/>`}
  <path d="M100 141c-8-6-11-10-7-14 3-3 6-1 7 1 1-2 4-4 7-1 4 4 1 8-7 14z" fill="var(--pk2)"/><path d="M95 131l10 4M104 129l-7 8" stroke="#17101a" stroke-width="1.500"/>
  <g transform="rotate(-14 66 46)"><path d="M66 46 44 34v24zM66 46l22-12v24z" fill="var(--pk)"/><path d="M44 34l12 11-12 13zM88 34 76 45l12 13z" fill="var(--dk)"/><circle cx="66" cy="46" r="7" fill="var(--pk2)"/></g></svg>`;
}
/* Escena del encabezado: la escuela gótica, con cielo según la hora */
function scene(h = new Date().getHours()) {
  const t = h >= 6 && h < 12 ? 0 : h >= 12 && h < 19 ? 1 : 2, [a, b, far, orb, dot] = [["var(--pk3)", "var(--pk2)", "color-mix(in srgb,var(--pk) 45%,var(--pk2))", "#fff", "#fff"], ["var(--pk2)", "var(--pk)", "var(--dk)", "var(--pk3)", "var(--pk3)"], ["color-mix(in srgb,var(--pk) 14%,#17101a)", "color-mix(in srgb,var(--pk) 62%,#17101a)", "color-mix(in srgb,var(--pk) 36%,#17101a)", "var(--pk3)", "var(--pk2)"]][t];
  const win = (x, y, w = 14, hh = 26) => `<path d="M${x} ${y + hh}v-${hh - w / 2}q0-${w / 2} ${w / 2}-${w * .9}q${w / 2} ${w * .4} ${w / 2} ${w * .9}v${hh - w / 2}z" fill="${t === 2 ? "var(--pk2)" : "var(--pk3)"}"/>`;
  const tower = (x, y, w, r) => `<path d="M${x} 340V${y}h${w}v${340 - y}zM${x - 7} ${y}l${w / 2 + 7}-${r} ${w / 2 + 7} ${r}z"/><path d="M${x + w / 2} ${y - r}v-16" stroke="#17101a" stroke-width="3"/>`;
  const bat = (x, y, s) => `<path transform="translate(${x} ${y}) scale(${s})" d="M0 0c-6-8-14-10-24-8 4 3 5 7 4 11 5-2 8 0 10 4 3-3 6-3 10 1 4-4 7-4 10-1 2-4 5-6 10-4-1-4 0-8 4-11C14-10 6-8 0 0zM-4-1l0-6 4 3 4-3v6z" fill="#17101a"/>`;
  const stars = Array.from({ length: 34 }, (_, i) => `<circle cx="${(i * 137) % 1190 + 5}" cy="${(i * 61) % 190 + 10}" r="${i % 3 ? 1.800 : 3}" fill="${dot}" opacity="${i % 3 ? .6 : .9}"/>`).join("");
  return `<svg class="scene t${t}" viewBox="0 0 1200 340" preserveAspectRatio="xMaxYMax slice" aria-hidden="true"><defs><linearGradient id="sky" x2="0" y2="1"><stop stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient></defs>
  <rect width="1200" height="340" fill="url(#sky)"/>${stars}
  <circle cx="905" cy="112" r="84" fill="${orb}"/><path d="M905 28a84 84 0 0 1 0 168 100 100 0 0 0 0-168z" fill="${b}" opacity=".22"/>
  <path d="M0 290q160-90 330-34t330-10 300 12 240-40v122H0z" fill="${far}"/>
  <g fill="#17101a">${tower(770, 176, 54, 78)}${tower(1040, 150, 60, 92)}${tower(905, 118, 48, 84)}<path d="M790 340V214h290v126zM812 214l45-46 45 46zM958 214l45-46 45 46z"/><path d="M640 340V268h150v72zM632 268l84-34 84 34z"/></g>
  ${win(788, 200)}${win(1062, 178)}${win(921, 142, 16, 30)}${win(850, 236)}${win(884, 236)}${win(962, 236)}${win(996, 236)}${win(1030, 236)}${win(664, 286)}${win(698, 286)}${win(732, 286)}
  <circle cx="929" cy="196" r="13" fill="var(--pk2)"/><path d="M929 188v8l6 4" stroke="#17101a" stroke-width="2.500" fill="none"/><path d="M908 340v-46q0-20 21-30 21 10 21 30v46z" fill="var(--pk)"/><path d="M929 264v76" stroke="#17101a" stroke-width="3"/>
  <path d="M0 318q300-34 620-8t580-6v36H0z" fill="#17101a"/>
  <g stroke="#17101a" stroke-width="4">${Array.from({ length: 17 }, (_, i) => `<path d="M${1090 + i * 0 + (i % 7) * 18} 322v-34"/>`).join("")}<path d="M1084 300h116"/></g>
  <path d="M590 322c4-40-4-62-26-88M588 286c14-14 22-20 40-24M580 262c-14-8-22-8-34-6M566 238c-4-14-2-22 4-32M610 268c4-10 10-14 18-16" stroke="#17101a" stroke-width="7" fill="none" stroke-linecap="round"/>
  ${bat(820, 70, 1.100)}${bat(1010, 60, .8)}${bat(700, 130, .7)}${bat(1130, 96, .9)}</svg>`;
}
const empty = (t, d, btn = "", mood = "sleepy") => `<div class="empty">${tuki(mood, 96)}<div><b>${t}</b><p>${d}</p>${btn}</div></div>`;
