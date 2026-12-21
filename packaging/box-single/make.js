// Single-meal box, 4 concepts on the real die-line: 20 x 12 x 9 cm, lid 20 x 12, tuck tab 20 x 3.
// Every face is drawn in millimetres (u = px per mm), so the same art feeds the 3D mockup,
// the flat face sheet and the true-size print PDF.
const fs = require('fs'), path = require('path'), QR = require('qrcode');
const { chromium } = require('playwright');
const DIR = __dirname, OUT = path.join(DIR, 'out2'); fs.mkdirSync(OUT, { recursive: true });
const FONTS = '/home/user/broasted-3ltareeq-/video/posts/node_modules/@fontsource';
const img = f => 'data:image/png;base64,' + fs.readFileSync(path.join(DIR, f)).toString('base64');
const LOGO = img('logo-hd.png'), MASCOT = img('mascot.png'), LOGO_R = 413 / 700, MASCOT_R = 1195 / 607;
const font = (fam, file, w) => `@font-face{font-family:'${fam}';src:url('data:font/woff2;base64,${fs.readFileSync(`${FONTS}/${file}`).toString('base64')}') format('woff2');font-weight:${w};}`;
const CSS_FONTS = font('Cairo', 'cairo/files/cairo-arabic-700-normal.woff2', 700) + font('Cairo', 'cairo/files/cairo-arabic-900-normal.woff2', 900)
  + font('Cairo', 'cairo/files/cairo-latin-700-normal.woff2', 700) + font('Cairo', 'cairo/files/cairo-latin-900-normal.woff2', 900)
  + font('Lalezar', 'lalezar/files/lalezar-arabic-400-normal.woff2', 400) + font('Lalezar', 'lalezar/files/lalezar-latin-400-normal.woff2', 400);

const C = { red: '#AE070E', redHi: '#C3171A', redLo: '#8E050B', deep: '#5c0a07', mustard: '#FAB64C', cream: '#FFF6E6', asph: '#3b1d16', ink: '#2a2528' };
const LINKS = [['اطلب أونلاين', 'https://order.broasted3ltareeq.com', 'web'], ['إنستغرام', 'https://www.instagram.com/broasted_3ltareeq', 'ig'], ['فيسبوك', 'https://www.facebook.com/brosted3ltareeq/', 'fb']];
const ICON = {
  web: '<path d="M12 2a10 10 0 100 20 10 10 0 000-20zm0 0c3 3 3 17 0 20m0-20c-3 3-3 17 0 20M2 12h20" fill="none" stroke="currentColor" stroke-width="2"/>',
  ig: '<rect x="3" y="3" width="18" height="18" rx="5" fill="none" stroke="currentColor" stroke-width="2.2"/><circle cx="12" cy="12" r="4.2" fill="none" stroke="currentColor" stroke-width="2.2"/><circle cx="17.3" cy="6.7" r="1.3" fill="currentColor"/>',
  fb: '<path d="M14 8h3V4h-3c-2.8 0-4 1.8-4 4.3V10H7v4h3v8h4v-8h3l1-4h-4V8.6c0-.4.3-.6.6-.6z" fill="currentColor"/>',
  pin: '<path d="M12 0C5.4 0 0 5.2 0 11.7 0 20.5 12 32 12 32s12-11.5 12-20.3C24 5.2 18.6 0 12 0z" fill="currentColor"/><circle cx="12" cy="11.5" r="5" fill="#fff" opacity=".9"/>',
  phone: '<path d="M6.6 10.8a15.1 15.1 0 006.6 6.6l2.2-2.2c.3-.3.7-.4 1-.2 1.1.4 2.3.6 3.6.6.6 0 1 .4 1 1V20c0 .6-.4 1-1 1A17 17 0 013 4c0-.6.4-1 1-1h3.5c.6 0 1 .4 1 1 0 1.3.2 2.5.6 3.6.1.3 0 .7-.2 1z" fill="currentColor"/>',
};
const BR = ['دوار العيادات', 'دوار الدرة', 'مجمع عمّان'];
const PHONE = '0792892666', HOURS = 'كل يوم من 12 الظهر لـ 3 الفجر', SITE = 'order.broasted3ltareeq.com';
const QRS = {};
async function loadQr() { for (const l of LINKS) QRS[l[2]] = await QR.toString(l[1], { type: 'svg', margin: 0, errorCorrectionLevel: 'M', color: { dark: '#000000', light: '#ffffff00' } }); }
const qr = (k, s, color) => QRS[k].replace('<svg', `<svg width="${s}" height="${s}" style="display:block;color:${color}"`).replace(/stroke="#000000"/g, `stroke="${color}"`).replace(/fill="#000000"/g, `fill="${color}"`);
const icon = (k, s, color) => `<svg width="${s}" height="${s}" viewBox="0 0 24 ${k === 'pin' ? 32 : 24}" style="color:${color};flex:none">${ICON[k]}</svg>`;

// ---------- shared pieces, all in mm ----------
const A = (u, x, y, w, h, st = '', inner = '') => `<div style="position:absolute;left:${x * u}px;top:${y * u}px;${w != null ? `width:${w * u}px;` : ''}${h != null ? `height:${h * u}px;` : ''}${st}">${inner}</div>`;
const T = (u, y, size, text, st = '', x = 0, w = null) => `<div style="position:absolute;left:${x * u}px;top:${y * u}px;${w != null ? `width:${w * u}px` : 'right:0;left:0'};text-align:center;font-size:${size * u}px;line-height:1.15;white-space:nowrap;${st}">${text}</div>`;
// road band: asphalt, yellow edges, white dashes. x0 lets the dashes line up around corners
const roadSvg = (u, w, h, { bg = C.asph, edge = C.mustard, dash = '#fff', x0 = 0 } = {}) =>
  `<svg width="${w * u}" height="${h * u}" viewBox="0 0 ${w} ${h}" preserveAspectRatio="none" style="display:block">
    <rect width="${w}" height="${h}" fill="${bg}"/><rect y="${h * .13}" width="${w}" height="${h * .045}" fill="${edge}"/><rect y="${h * .825}" width="${w}" height="${h * .045}" fill="${edge}"/>
    <line x1="${-x0}" x2="${w}" y1="${h / 2}" y2="${h / 2}" stroke="${dash}" stroke-width="${h * .075}" stroke-dasharray="12 9" stroke-dashoffset="${x0}"/></svg>`;

// the 3 QR codes for the back wall (200 x 90 mm), above a bottom band of `band` mm
const qrBack = (u, { band, title, card, fg, icon: ic }) => {
  const q = 23, cw = 40, gap = 9, x0 = (200 - (cw * 3 + gap * 2)) / 2, top = 14;
  return T(u, 4.5, 5.6, 'امسح واطلب، وتابعنا', `font-family:Cairo;font-weight:900;color:${title}`)
    + LINKS.map((l, i) => A(u, x0 + i * (cw + gap), top, cw, 35, `background:${card};border-radius:${3 * u}px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:${1.6 * u}px`,
      qr(l[2], q * u, fg) + `<div style="display:flex;align-items:center;gap:${1 * u}px;font:700 ${3.8 * u}px Cairo;color:${fg};direction:rtl">${icon(l[2], 3.8 * u, ic)}${l[0]}</div>`)).join('')
    + T(u, 52.5, 3.6, `${SITE}&nbsp;&nbsp;·&nbsp;&nbsp;${PHONE}`, `font-family:Cairo;font-weight:700;color:${title};direction:ltr`);
};
const branches = (u, y, { head, text, pin, pill, pillFg }) =>
  T(u, y, 5.4, 'فروعنا بإربد', `font-family:Cairo;font-weight:900;color:${head}`)
  + `<div style="position:absolute;left:0;right:0;top:${(y + 8.5) * u}px;display:flex;flex-direction:column;align-items:center;gap:${.6 * u}px;direction:rtl">${BR.map(b =>
    `<div style="display:flex;align-items:center;gap:${1.4 * u}px;font:700 ${4.6 * u}px Cairo;color:${text}">${icon('pin', 3.6 * u, pin)}${b}</div>`).join('')}</div>`
  + `<div style="position:absolute;left:0;right:0;top:${(y + 37) * u}px;display:flex;justify-content:center"><div style="display:flex;align-items:center;gap:${1.4 * u}px;background:${pill};color:${pillFg};border-radius:${9 * u}px;padding:${.6 * u}px ${4 * u}px ${1 * u}px;font:900 ${5.6 * u}px Cairo;direction:ltr">${icon('phone', 4.4 * u, pillFg)}${PHONE}</div></div>`;
const logo = (u, x, y, w, st = '') => `<img src="${LOGO}" style="position:absolute;left:${x * u}px;top:${y * u}px;width:${w * u}px;${st}">`;
const logoC = (u, y, w, cx = null, st = '') => logo(u, (cx ?? 0) - w / 2 + (cx == null ? 0 : 0), y, w, st);


// ---------- motion pieces ----------
let GID = 0;
// speed streaks trailing to the right of x (things move left, the way Arabic reads)
const speed = (u, x, y, len, n, color, gap = 3.2, op = .85, w = 1.3) => {
  const id = 'sp' + (++GID), L = [1, .62, .86, .5, .78, .58, .92, .66];
  return `<svg style="position:absolute;left:${x * u}px;top:${y * u}px;overflow:visible" width="${len * u}" height="${n * gap * u}" viewBox="0 0 ${len} ${n * gap}">
    <defs><linearGradient id="${id}" gradientUnits="userSpaceOnUse" x1="0" x2="${len}" y1="0" y2="0"><stop offset="0" stop-color="${color}" stop-opacity="${op}"/><stop offset="1" stop-color="${color}" stop-opacity="0"/></linearGradient></defs>
    ${Array.from({ length: n }, (_, i) => `<line x1="${i % 2 ? 3 : 0}" x2="${len * L[i % 8]}" y1="${i * gap + gap / 2}" y2="${i * gap + gap / 2}" stroke="url(#${id})" stroke-width="${w}" stroke-linecap="round"/>`).join('')}</svg>`;
};
// delivery scooter facing left with the mascot riding it; (x, y) = top-left, w = width (mm)
const scooter = (u, x, y, w, { body = C.cream, box = C.mustard, stripe = C.red, dark = '#1d1210', rot = 0, logoBox = true } = {}) => {
  const s = w / 120;
  return `<div style="position:absolute;left:${x * u}px;top:${y * u}px;width:${w * u}px;height:${80 * s * u}px;transform:rotate(${rot}deg);transform-origin:50% 100%">
   <svg style="position:absolute;left:0;top:0" width="${w * u}" height="${80 * s * u}" viewBox="0 0 120 80">
    <g stroke="${dark}" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round">
     <rect x="80" y="8" width="34" height="32" rx="3" fill="${box}"/><rect x="80" y="30" width="34" height="5" fill="${stripe}" stroke="none"/>
     <path d="M24 64 L37 22" fill="none" stroke-width="3.6"/><path d="M30 21 L45 18" fill="none" stroke-width="3.6"/>
     <path d="M30 60 Q32 40 45 37 L58 52 L96 52 Q111 52 111 62 L107 66 L40 66 Z" fill="${body}"/>
     <rect x="64" y="45" width="32" height="8" rx="3.5" fill="${dark}"/>
     <circle cx="22" cy="66" r="12.5" fill="${dark}"/><circle cx="96" cy="66" r="12.5" fill="${dark}"/>
    </g>
    <circle cx="22" cy="66" r="5" fill="#d9d2cc"/><circle cx="96" cy="66" r="5" fill="#d9d2cc"/><circle cx="39" cy="35" r="3.4" fill="#FFE7AE"/>
   </svg>
   ${logoBox ? `<img src="${LOGO}" style="position:absolute;left:${82 * s * u}px;top:${11 * s * u}px;width:${30 * s * u}px">` : ''}
   <img src="${MASCOT}" style="position:absolute;left:${58 * s * u}px;top:${2 * s * u}px;height:${48 * s * u}px;transform:rotate(-14deg);filter:drop-shadow(0 ${.5 * u}px ${.4 * u}px rgba(0,0,0,.3))">
  </div>`;
};
// road sign on a pole; dir: 'l' | 'r' | 'u'
const roadSign = (u, cx, top, w, h, t, dir, pole) => {
  const pt = 6, shape = dir === 'l' ? `polygon(${pt * u}px 0,100% 0,100% 100%,${pt * u}px 100%,0 50%)` : dir === 'r' ? `polygon(0 0,calc(100% - ${pt * u}px) 0,100% 50%,calc(100% - ${pt * u}px) 100%,0 100%)` : 'none';
  const arrow = dir === 'l' ? '&#8592;' : dir === 'r' ? '&#8594;' : '&#8593;';
  return A(u, cx - .9, top + h - 1, 1.8, pole, 'background:linear-gradient(90deg,#d8d8d8,#fff,#bbb)')
    + `<div style="position:absolute;left:${(cx - w / 2) * u}px;top:${(top + 1.2) * u}px;width:${w * u}px;height:${h * u}px;background:rgba(0,0,0,.35);clip-path:${shape}"></div>`
    + `<div style="position:absolute;left:${(cx - w / 2) * u}px;top:${top * u}px;width:${w * u}px;height:${h * u}px;background:${C.mustard};clip-path:${shape};display:flex;align-items:center;justify-content:center;gap:${1.4 * u}px;direction:rtl;
       box-shadow:inset 0 0 0 ${.9 * u}px ${C.red}">
       ${dir === 'r' ? `<span style="font:900 ${6 * u}px Cairo;color:${C.red}">${arrow}</span>` : ''}<span style="font:900 ${4.8 * u}px Cairo;color:${C.red};white-space:nowrap">${t}</span>${dir !== 'r' ? `<span style="font:900 ${6 * u}px Cairo;color:${C.red}">${arrow}</span>` : ''}</div>`;
};

// ---------- decor pieces ----------
// sunburst rays centred at (cx, cy), clipped to the face by its overflow
const sunburst = (u, cx, cy, r, n, color, op) => `<svg style="position:absolute;left:${(cx - r) * u}px;top:${(cy - r) * u}px" width="${2 * r * u}" height="${2 * r * u}" viewBox="${-r} ${-r} ${2 * r} ${2 * r}">
  <defs><radialGradient id="sb${++GID}"><stop offset=".15" stop-color="${color}" stop-opacity="${op}"/><stop offset="1" stop-color="${color}" stop-opacity="0"/></radialGradient></defs>
  <g fill="url(#sb${GID})">${Array.from({ length: n }, (_, i) => { const a = i * 2 * Math.PI / n, b = a + Math.PI / n; return `<path d="M0 0 L${(r * Math.cos(a)).toFixed(2)} ${(r * Math.sin(a)).toFixed(2)} L${(r * Math.cos(b)).toFixed(2)} ${(r * Math.sin(b)).toFixed(2)} Z"/>`; }).join('')}</g></svg>`;
// ribbon banner with notched tails, centred on cx
const ribbon = (u, cx, y, w, h, text, bg, fg, size, rot = 0) => {
  const t = 7;
  return `<div style="position:absolute;left:${(cx - w / 2 - t) * u}px;top:${y * u}px;width:${(w + 2 * t) * u}px;height:${(h + 2) * u}px;transform:rotate(${rot}deg)">
   <svg style="position:absolute;left:0;top:0" width="${(w + 2 * t) * u}" height="${(h + 2) * u}" viewBox="0 0 ${w + 2 * t} ${h + 2}">
    <path d="M0 2 H${t + 2} V${h + 2} H0 L${t * .55} ${h / 2 + 2} Z" fill="${C.deep}"/><path d="M${w + 2 * t} 2 H${w + t - 2} V${h + 2} H${w + 2 * t} L${w + 2 * t - t * .55} ${h / 2 + 2} Z" fill="${C.deep}"/>
    <rect x="${t}" y="0" width="${w}" height="${h}" rx="1" fill="${bg}"/><rect x="${t + 1.4}" y="1.2" width="${w - 2.8}" height="${h - 2.4}" rx=".6" fill="none" stroke="${fg}" stroke-width=".35" stroke-dasharray="1.4 1"/></svg>
   <div style="position:absolute;left:${t * u}px;top:0;width:${w * u}px;height:${h * u}px;display:flex;align-items:center;justify-content:center;font:400 ${size * u}px Lalezar;color:${fg};white-space:nowrap;padding-top:${.6 * u}px">${text}</div></div>`;
};
// four-point sparkle
const sparkle = (u, x, y, s, color) => `<svg style="position:absolute;left:${(x - s / 2) * u}px;top:${(y - s / 2) * u}px" width="${s * u}" height="${s * u}" viewBox="-10 -10 20 20"><path d="M0 -10 Q1.6 -1.6 10 0 Q1.6 1.6 0 10 Q-1.6 1.6 -10 0 Q-1.6 -1.6 0 -10Z" fill="${color}"/></svg>`;
// round stamp badge
const badge = (u, cx, cy, r, top, mid, rot = -10) => `<div style="position:absolute;left:${(cx - r) * u}px;top:${(cy - r) * u}px;width:${2 * r * u}px;height:${2 * r * u}px;border-radius:50%;background:${C.mustard};box-shadow:0 0 0 ${.9 * u}px ${C.mustard},0 0 0 ${1.8 * u}px ${C.deep},0 ${1.4 * u}px 0 ${1.8 * u}px rgba(0,0,0,.3);transform:rotate(${rot}deg);display:flex;flex-direction:column;align-items:center;justify-content:center;line-height:1;outline:${.4 * u}px dashed ${C.red};outline-offset:${-1.6 * u}px">
  <div style="font:900 ${3.4 * u}px Cairo;color:${C.red}">${top}</div><div style="font:400 ${7 * u}px Lalezar;color:${C.red};margin-top:${.4 * u}px">${mid}</div></div>`;

// tone-on-tone drumstick pattern (mm), x0 keeps it continuous around the walls
const drumPattern = (tone, op = 1, cell = 15) => (u, W, H, x0 = 0) => `<svg style="position:absolute;left:0;top:0;opacity:${op}" width="${W * u}" height="${H * u}" viewBox="0 0 ${W} ${H}">
  <defs><pattern id="dp${++GID}" width="${cell}" height="${cell}" patternUnits="userSpaceOnUse" x="${-x0}">
   ${[[cell * .27, cell * .3, -35], [cell * .77, cell * .8, 145]].map(([x, y, r]) => `<g transform="translate(${x} ${y}) rotate(${r}) scale(${cell / 26})" fill="${tone}">
     <ellipse cx="0" cy="-2.6" rx="3.1" ry="3.8"/><rect x="-.75" y="0" width="1.5" height="4.6"/><circle cx="-.85" cy="4.9" r="1"/><circle cx=".85" cy="4.9" r="1"/></g>`).join('')}
   <rect x="${cell * .62}" y="${cell * .22}" width="${cell * .16}" height="${cell * .045}" rx=".3" fill="${tone}"/><rect x="${cell * .12}" y="${cell * .74}" width="${cell * .16}" height="${cell * .045}" rx=".3" fill="${tone}"/>
  </pattern></defs><rect width="${W}" height="${H}" fill="url(#dp${GID})"/></svg>`;
// title between two thin rules with diamonds
const ruled = (u, y, size, text, color, rule, w = 150, cx = 100, font = 'Cairo', weight = 900) =>
  `<div style="position:absolute;left:${(cx - w / 2) * u}px;top:${y * u}px;width:${w * u}px;display:flex;align-items:center;gap:${3 * u}px;direction:rtl">
    <div style="flex:1;height:${.5 * u}px;background:linear-gradient(270deg,${rule},transparent)"></div><div style="width:${1.6 * u}px;height:${1.6 * u}px;background:${rule};transform:rotate(45deg)"></div>
    <div style="font:${weight} ${size * u}px ${font};color:${color};white-space:nowrap;line-height:1.2">${text}</div>
    <div style="width:${1.6 * u}px;height:${1.6 * u}px;background:${rule};transform:rotate(45deg)"></div><div style="flex:1;height:${.5 * u}px;background:linear-gradient(90deg,${rule},transparent)"></div></div>`;

// ---------- the four concepts ----------
// each face(u) returns inner HTML for its own W x H box (mm). `bg` fills the face plus its bleed.
const D = [];

// 1 — السطل: the bucket's flat red, big logo, maroon road band with yellow lines
const K = { red: '#D91E1E', road: '#6E1A22', line: '#F7C340', cream: '#FFF4E2' };
// chevron strip like the sign panel on the bucket's side
const chevrons = (u, x, y, w, h, fg, bg, step = 9) => `<svg style="position:absolute;left:${x * u}px;top:${y * u}px" width="${w * u}" height="${h * u}" viewBox="0 0 ${w} ${h}"><rect width="${w}" height="${h}" fill="${bg}"/>
  ${Array.from({ length: Math.ceil(w / step) + 2 }, (_, i) => { const x = (i - 1) * step, t = step * .42, k = h * .34; return `<path d="M${x} 0 H${x + t} L${x + t + k} ${h / 2} L${x + t} ${h} H${x} L${x + k} ${h / 2} Z" fill="${fg}"/>`; }).join('')}</svg>`;
const tag = (u, cx, y, text, bg, fg, size) => `<div style="position:absolute;left:0;right:0;top:${y * u}px;display:flex;justify-content:center"><div style="background:${bg};color:${fg};border-radius:${2 * u}px;padding:${.3 * u}px ${5 * u}px ${1 * u}px;font:400 ${size * u}px Lalezar;white-space:nowrap;box-shadow:0 ${.9 * u}px 0 ${K.road}">${text}</div></div>`;
D.push({
  name: 'السطل', note: '',
  bg: K.red, flood: K.red,
  band: 24, wallBand: (u, w, x0) => A(u, 0, 66, w, 24, '', roadSvg(u, w, 24, { bg: K.road, edge: K.line, dash: '#fff', x0 })),
  lid: u => `<svg style="position:absolute;left:0;top:0" width="${200 * u}" height="${120 * u}" viewBox="0 0 200 120">
      <path id="lr" d="M -10 96 C 50 104, 70 70, 120 76 S 180 92, 210 70" fill="none" stroke="${K.line}" stroke-width="24"/>
      <path d="M -10 96 C 50 104, 70 70, 120 76 S 180 92, 210 70" fill="none" stroke="${K.road}" stroke-width="20.6"/>
      <path d="M -10 96 C 50 104, 70 70, 120 76 S 180 92, 210 70" fill="none" stroke="#fff" stroke-width="1.5" stroke-dasharray="8 6"/></svg>`
    + logo(u, 40, 3, 120, `filter:drop-shadow(0 ${1 * u}px 0 ${K.road})`)
    + tag(u, 100, 104, 'معلش.. جاجنا فريش', K.line, K.red, 7.4),
  tuck: u => chevrons(u, 0, 0, 200, 30, K.road, K.line, 14) + tag(u, 100, 8.5, 'بالهنا والعافية', K.red, K.cream, 8),
  front: u => logo(u, 122, 7, 72)
    + `<div style="position:absolute;left:${52 * u}px;top:${11 * u}px;width:${66 * u}px;text-align:center;direction:rtl;line-height:1.05;font-family:Lalezar">
        <div style="font-size:${10 * u}px;color:${K.cream}">معلش..</div><div style="font-size:${13.5 * u}px;color:${K.line}">جاجنا فريش</div>
        <div style="font:700 ${3.8 * u}px Cairo;color:${K.cream};margin-top:${2 * u}px">سخن&nbsp;·&nbsp;مقرمش&nbsp;·&nbsp;فريش</div></div>`
    + A(u, 8, 7, 40, 52, `background:${K.cream};border-radius:${3.4 * u}px;box-shadow:0 ${1 * u}px 0 ${K.road};display:flex;flex-direction:column;align-items:center;justify-content:center;gap:${1.4 * u}px`,
      qr('web', 30 * u, K.road) + `<div style="font:900 ${4 * u}px Cairo;color:${K.red};white-space:nowrap">امسح واطلب</div>`),
  back: u => qrBack(u, { band: 24, title: K.cream, card: K.cream, fg: K.road, icon: K.red }),
  right: u => chevrons(u, 0, 0, 120, 7, K.road, K.line, 7) + branches(u, 11, { head: K.line, text: K.cream, pin: K.line, pill: K.cream, pillFg: K.red }),
  left: u => chevrons(u, 0, 0, 120, 7, K.road, K.line, 7)
    + logo(u, 15, 11, 90),
  base: u => logo(u, 70, 40, 60),
});

// 2 — الطريق المتعرّج: mustard lid with a winding road and the mascot, asphalt walls
const stripe = (u, w, y, h) => A(u, 0, y, w, h, `background:repeating-linear-gradient(90deg,${C.mustard} 0 ${6 * u}px,${C.asph} ${6 * u}px ${12 * u}px)`);
D.push({
  name: 'الطريق المتعرّج', note: 'غطا خردلي عليه شارع بيلفّ والجاجة ماشية عليه. الجوانب لون الشارع، وخط أبيض متقطّع لافف العلبة كلها.',
  bg: C.asph, flood: C.asph, band: 18,
  wallBand: (u, w, x0) => stripe(u, w, 85, 5) + `<svg style="position:absolute;left:0;top:${76 * u}px" width="${w * u}" height="${2 * u}" viewBox="0 0 ${w} 2"><line x1="0" x2="${w}" y1="1" y2="1" stroke="#fff" stroke-width="1.1" stroke-dasharray="9 6" stroke-dashoffset="${x0}"/></svg>`,
  lid: u => {
    const p = 'M -10 102 C 40 102, 36 34, 92 38 S 160 92, 212 30';
    return A(u, 0, 0, 200, 120, `background:${C.mustard}`) + `<svg style="position:absolute;inset:0" width="${200 * u}" height="${120 * u}" viewBox="0 0 200 120">
      <path d="${p}" fill="none" stroke="${C.asph}" stroke-width="26" stroke-linecap="round"/><path d="${p}" fill="none" stroke="#fff" stroke-width="1.6" stroke-dasharray="7 5"/>
      ${[[16, 14], [186, 108], [128, 12], [24, 62], [150, 112]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="1.8" fill="${C.red}" opacity=".5"/>`).join('')}</svg>`
      + `<img src="${MASCOT}" style="position:absolute;left:${84 * u}px;top:${2 * u}px;height:${38 * u}px;transform:rotate(-8deg);filter:drop-shadow(0 1mm 1mm rgba(0,0,0,.3))">`
      + A(u, 118, 74, 74, null, `background:#fff;border-radius:${6 * u}px;padding:${3 * u}px ${4 * u}px;box-shadow:0 ${1.6 * u}px 0 ${C.red}`, `<img src="${LOGO}" style="width:100%;display:block">`)
      + `<div style="position:absolute;left:${8 * u}px;top:${8 * u}px;font:400 ${13 * u}px Lalezar;color:${C.red};line-height:1;text-align:right;direction:rtl">معلش..<br>جاجنا فريش</div>`;
  },
  tuck: u => stripe(u, 200, 0, 30),
  front: u => stripe(u, 200, 0, 4)
    // halftone dots fading out from behind the mascot
    + A(u, 0, 4, 120, 68, `background:radial-gradient(circle,${C.mustard} 0 ${.75 * u}px,transparent ${.85 * u}px) 0 0/${3.6 * u}px ${3.6 * u}px;-webkit-mask-image:radial-gradient(ellipse ${46 * u}px ${36 * u}px at ${44 * u}px ${34 * u}px,rgba(0,0,0,.55),transparent);opacity:.9`)
    // mustard disc with a road ring, the mascot steps out of it
    + `<svg style="position:absolute;left:${16 * u}px;top:${10 * u}px" width="${56 * u}" height="${56 * u}" viewBox="-28 -28 56 56">
        <circle r="27" fill="${C.asph}" stroke="${C.mustard}" stroke-width="1"/><circle r="24.2" fill="none" stroke="#fff" stroke-width=".9" stroke-dasharray="3 2.4"/><circle r="21" fill="${C.red}"/></svg>`
    + `<img src="${MASCOT}" style="position:absolute;left:${29 * u}px;top:${5 * u}px;height:${62 * u}px;filter:drop-shadow(${1.4 * u}px ${1.4 * u}px 0 rgba(0,0,0,.45))">`
    + `<div style="position:absolute;right:${8 * u}px;top:${7 * u}px;text-align:right;direction:rtl;line-height:1;font-family:Lalezar;text-shadow:0 ${1 * u}px 0 #000">
        <div style="font-size:${15 * u}px;color:#fff">الوجبة الصح</div><div style="font-size:${17 * u}px;color:${C.mustard}">ع الطريق الصح</div></div>`
    + `<div style="position:absolute;right:${8 * u}px;top:${49 * u}px;display:flex;align-items:center;gap:${2 * u}px;direction:rtl;font:900 ${4.6 * u}px Cairo;color:#fff;white-space:nowrap">
        <span style="background:${C.mustard};color:${C.asph};border-radius:${1.4 * u}px;padding:${.2 * u}px ${2.6 * u}px ${.7 * u}px">معلش.. جاجنا فريش</span></div>`,
  back: u => qrBack(u, { band: 18, title: C.mustard, card: C.mustard, fg: C.asph, icon: C.red }),
  right: u => branches(u, 5, { head: C.mustard, text: '#fff', pin: C.mustard, pill: C.mustard, pillFg: C.asph }),
  left: u => `<img src="${MASCOT}" style="position:absolute;left:${10 * u}px;top:${8 * u}px;height:${56 * u}px;transform:rotate(-6deg)">`
    + A(u, 40, 14, 72, null, `background:#fff;border-radius:${5 * u}px;padding:${2.5 * u}px ${3 * u}px;box-shadow:0 ${1.4 * u}px 0 ${C.mustard}`, `<img src="${LOGO}" style="width:100%;display:block">`)
    + T(u, 60, 3.8, HOURS, `font-family:Cairo;font-weight:700;color:${C.mustard}`, 36, 80),
  base: u => logo(u, 70, 40, 60, 'opacity:.9'),
});

// 3 — الدوّار: crossroads from above with the logo on the roundabout, branch signs
const sign = (u, t, cx, cy, s = 1) => `<div style="position:absolute;left:${cx * u}px;top:${cy * u}px;transform:translate(-50%,-50%);background:${C.mustard};color:${C.red};border:${.8 * u * s}px solid ${C.red};border-radius:${2 * u}px;padding:${.3 * u}px ${2.6 * u * s}px ${1 * u}px;font:900 ${4.6 * u * s}px Cairo;white-space:nowrap;box-shadow:0 ${.8 * u}px 0 rgba(0,0,0,.4)">${t}</div>`;
const roundabout = (u, cx, cy, r, lw) => `<svg style="position:absolute;left:${(cx - r) * u}px;top:${(cy - r) * u}px" width="${2 * r * u}" height="${2 * r * u}" viewBox="${-r} ${-r} ${2 * r} ${2 * r}">
  <circle r="${r}" fill="${C.asph}"/><circle r="${r - .6}" fill="none" stroke="${C.mustard}" stroke-width="1.2"/><circle r="${r * .79}" fill="${C.cream}"/>
  ${Array.from({ length: 10 }, (_, k) => { const a = k * 36, rm = r * .895, c = r * .045; return `<path transform="rotate(${a}) translate(${rm} 0)" d="M ${-c * 1.4} ${-c} L 0 ${c * .6} L ${c * 1.4} ${-c}" fill="none" stroke="#fff" stroke-width="${c * .9}" stroke-linecap="round" stroke-linejoin="round"/>`; }).join('')}</svg>` + logo(u, cx - lw / 2, cy - lw * LOGO_R / 2, lw);
D.push({
  name: 'الدوّار', note: 'الغطا تقاطع شوارع من فوق واللوغو بنص الدوّار، وحواليه يافطات فروعنا. الجوانب حمرا والشارع لافف حواليها، ولسان الطيّة ممر مشاة.',
  bg: C.red, flood: C.red, band: 22,
  wallBand: (u, w, x0) => A(u, 0, 68, w, 22, '', roadSvg(u, w, 22, { x0 })),
  lid: u => {
    const cx = 100, cy = 60;
    const zebra = (x, y, horiz) => [0, 1, 2, 3, 4].map(i => horiz ? `<rect x="${x}" y="${y + i * 4.6}" width="7" height="2.6" fill="#fff" opacity=".85"/>` : `<rect x="${x + i * 4.6}" y="${y}" width="2.6" height="7" fill="#fff" opacity=".85"/>`).join('');
    return `<svg style="position:absolute;inset:0" width="${200 * u}" height="${120 * u}" viewBox="0 0 200 120">
      <rect x="0" y="${cy - 12}" width="200" height="24" fill="${C.asph}"/><rect x="${cx - 12}" y="0" width="24" height="120" fill="${C.asph}"/>
      <line x1="0" x2="200" y1="${cy}" y2="${cy}" stroke="#fff" stroke-width="1" stroke-dasharray="5 4"/><line x1="${cx}" x2="${cx}" y1="0" y2="120" stroke="#fff" stroke-width="1" stroke-dasharray="5 4"/>
      ${zebra(cx - 11, 4, false)}${zebra(cx - 11, 109, false)}${zebra(8, cy - 11, true)}${zebra(185, cy - 11, true)}</svg>`
      + roundabout(u, cx, cy, 44, 62)
      + sign(u, BR[0], 30, 18) + sign(u, BR[1], 170, 18) + sign(u, BR[2], 30, 102)
      + `<div style="position:absolute;left:${170 * u}px;top:${102 * u}px;transform:translate(-50%,-50%);font:400 ${8 * u}px Lalezar;color:${C.mustard};text-align:center;line-height:1;white-space:nowrap">معلش..<br>جاجنا فريش</div>`;
  },
  tuck: u => `<div style="position:absolute;inset:0;background:repeating-linear-gradient(90deg,#fff 0 ${4 * u}px,${C.asph} ${4 * u}px ${8 * u}px)"></div>`,
  front: u => T(u, 3, 9, 'معلش.. جاجنا فريش', `font-family:Lalezar;color:${C.mustard};text-shadow:0 ${.8 * u}px 0 ${C.deep}`)
    + roadSign(u, 160, 24, 58, 15, BR[0], 'r', 44) + roadSign(u, 100, 30, 50, 15, BR[1], 'u', 38) + roadSign(u, 40, 24, 58, 15, BR[2], 'l', 44),
  back: u => qrBack(u, { band: 22, title: '#fff', card: C.cream, fg: C.red, icon: C.red }),
  right: u => A(u, 18, 6, 84, 52, `background:${C.mustard};border:${1.2 * u}px solid #fff;border-radius:${4 * u}px;box-shadow:0 ${1.2 * u}px 0 ${C.deep}`,
      T(u, 4, 5, 'اطلب على', `font-family:Cairo;font-weight:900;color:${C.red}`) + T(u, 13, 9.4, PHONE, `font-family:Cairo;font-weight:900;color:${C.red};direction:ltr`)
      + T(u, 30, 4.2, HOURS, `font-family:Cairo;font-weight:700;color:${C.ink}`) + T(u, 38, 3.6, SITE, `font-family:Cairo;font-weight:700;color:${C.red};direction:ltr`)),
  left: u => roundabout(u, 60, 33, 29, 41),
  base: u => logo(u, 70, 40, 60, 'opacity:.9'),
});

// 4 — خريطة إربد: cream street map with pins at the branches, red walls
const mapLines = (w, h, seed) => {
  let s = '';
  for (let i = 0; i < 9; i++) s += `<path d="M ${-8 + i * 26 + seed} -4 L ${18 + i * 24 + seed} ${h + 4}" stroke="${C.red}" stroke-width="${i % 3 ? .7 : 1.8}" opacity="${i % 3 ? .25 : .42}"/>`;
  for (let i = 0; i < 6; i++) s += `<path d="M -4 ${8 + i * 24} Q ${w / 2} ${i * 24 - 4} ${w + 4} ${16 + i * 23}" fill="none" stroke="${C.red}" stroke-width="${i % 2 ? .7 : 1.5}" opacity="${i % 2 ? .25 : .4}"/>`;
  return s;
};
const pinL = (u, x, y, t, color = C.red, bg = C.cream) => `<svg width="${9 * u}" height="${12 * u}" viewBox="0 0 24 32" style="position:absolute;left:${(x - 4.5) * u}px;top:${(y - 12) * u}px;color:${color}">${ICON.pin}</svg>`
  + `<div style="position:absolute;left:${x * u}px;top:${(y + .5) * u}px;transform:translateX(-50%);font:900 ${4 * u}px Cairo;color:${color};background:${bg};padding:0 ${1.6 * u}px;border-radius:${1.6 * u}px;white-space:nowrap">${t}</div>`;
D.push({
  name: 'خريطة إربد', note: 'غطا كريمي عليه خريطة شوارع ودبابيس مكان فروعنا، والشارع الأحمر بيقطع الغطا وبكمّل على الجوانب. نظيف وراقي.',
  bg: C.red, flood: C.red, band: 20,
  wallBand: (u, w, x0) => A(u, 0, 70, w, 20, '', roadSvg(u, w, 20, { bg: C.deep, edge: C.redHi, dash: C.mustard, x0 })),
  lid: u => A(u, 0, 0, 200, 120, `background:${C.cream}`) + `<svg style="position:absolute;inset:0" width="${200 * u}" height="${120 * u}" viewBox="0 0 200 120">${mapLines(200, 120, 0)}
      <path d="M -6 94 L 206 40" stroke="${C.red}" stroke-width="20"/><path d="M -6 94 L 206 40" stroke="${C.mustard}" stroke-width="1.4" stroke-dasharray="7 5"/></svg>`
    + `<svg style="position:absolute;inset:0" width="${200 * u}" height="${120 * u}" viewBox="0 0 200 120"><path d="M 30 30 Q 44 48 60 56 M 170 24 Q 160 40 146 48 M 34 104 Q 48 96 62 90" fill="none" stroke="${C.red}" stroke-width="1.3" stroke-dasharray="1 2.6" stroke-linecap="round"/></svg>`
    + pinL(u, 30, 26, BR[0]) + pinL(u, 170, 20, BR[1]) + pinL(u, 34, 108, BR[2])
    + A(u, 52, 40, 96, null, `background:#fff;border-radius:${7 * u}px;padding:${3 * u}px ${5 * u}px;box-shadow:0 ${2 * u}px ${5 * u}px rgba(90,0,4,.25);border:${1.2 * u}px solid ${C.red}`, `<img src="${LOGO}" style="width:100%;display:block">`),
  tuck: u => `<svg style="position:absolute;inset:0" width="${200 * u}" height="${30 * u}" viewBox="0 0 200 30"><rect width="200" height="30" fill="${C.cream}"/>${mapLines(200, 30, 6)}</svg>`,
  front: u => T(u, 3, 14, 'معلش.. جاجنا فريش', `font-family:Lalezar;color:#fff;text-shadow:0 ${1 * u}px 0 ${C.deep}`)
    + `<svg style="position:absolute;left:0;top:0" width="${200 * u}" height="${70 * u}" viewBox="0 0 200 70"><path d="M 2 44 C 30 30, 60 52, 100 42 S 168 30, 198 44" fill="none" stroke="${C.mustard}" stroke-width="1.6" stroke-dasharray="1 3" stroke-linecap="round"/></svg>`
    + pinL(u, 44, 42, BR[2], C.mustard, C.deep) + pinL(u, 100, 44, BR[1], C.mustard, C.deep) + pinL(u, 156, 38, BR[0], C.mustard, C.deep)
    + T(u, 57, 4.4, HOURS, `font-family:Cairo;font-weight:700;color:${C.mustard}`),
  back: u => qrBack(u, { band: 20, title: '#fff', card: C.cream, fg: C.red, icon: C.red }),
  right: u => branches(u, 6, { head: C.mustard, text: '#fff', pin: C.mustard, pill: C.cream, pillFg: C.red }),
  left: u => A(u, 24, 6, 72, null, `background:#fff;border-radius:${6 * u}px;padding:${3 * u}px ${5 * u}px;border:${1.2 * u}px solid ${C.mustard}`, `<img src="${LOGO}" style="width:100%;display:block">`)
    + T(u, 61, 4, HOURS, 'font-family:Cairo;font-weight:700;color:#fff'),
  base: u => logo(u, 70, 40, 60, 'opacity:.9'),
});

// ---------- face builder ----------
// w x h mm face; b = bleed mm drawn on sides listed in `bl` (t r b l)
const SIZE = { lid: [200, 120], tuck: [200, 30], front: [200, 90], back: [200, 90], right: [120, 90], left: [120, 90], base: [200, 120] };
// where each wall starts along the wrap (front → right → back → left), so road dashes meet at the corners
const WRAP = { front: 0, right: 200, back: 320, left: 520 };
function face(d, k, u, b = 0, bl = [0, 0, 0, 0]) {
  const [w, h] = SIZE[k], W = w + 2 * b, H = h + 2 * b;
  const isWall = k in WRAP;
  const band = isWall ? `<div style="position:absolute;left:0;top:${b * u}px;width:${W * u}px;height:${h * u}px">${d.wallBand(u, W, WRAP[k] - b)}</div>` : '';
  const clip = `inset(${bl.map(v => (v ? 0 : b * u) + 'px').join(' ')})`;
  return `<div style="position:relative;width:${W * u}px;height:${H * u}px;background:${k === 'tuck' && d.tuckBg ? d.tuckBg : k === 'tuck' || k === 'base' ? d.flood : d.bg};overflow:hidden;clip-path:${clip}">
    ${d.pattern ? d.pattern(u, W, H, isWall ? WRAP[k] - b : 0) : ''}${band}<div style="position:absolute;left:${b * u}px;top:${b * u}px;width:${w * u}px;height:${h * u}px;direction:rtl">${d[k](u)}</div></div>`;
}

// 5 — شوارع متداخلة: same bucket look, roads weave and cross over each other
// a road along an SVG path, built to match the wall band exactly (24 mm wide)
const roadPath = (dd, wd = 24) => [[K.road, wd], [K.line, wd * .74], [K.road, wd * .65]].map(([c, w]) => `<path d="${dd}" fill="none" stroke="${c}" stroke-width="${w}"/>`).join('')
  + `<path d="${dd}" fill="none" stroke="#fff" stroke-width="${wd * .075}" stroke-dasharray="12 9"/>`;
// same layers but merged: all edges, then all asphalt, then all dashes, so junctions read as real intersections
const roadsJ = (u, w, h, paths, wd) => `<svg style="position:absolute;left:0;top:0" width="${w * u}" height="${h * u}" viewBox="0 0 ${w} ${h}">`
  + [[K.road, wd], [K.line, wd * .74], [K.road, wd * .65]].map(([c, sw]) => paths.map(dd => `<path d="${dd}" fill="none" stroke="${c}" stroke-width="${sw}"/>`).join('')).join('')
  + paths.slice(1).map(dd => `<path d="${dd}" fill="none" stroke="#fff" stroke-width="${wd * .075}" stroke-dasharray="12 9"/>`).join('')
  // the main road (first path) wins the junction: repave it, then its own dashes
  + `<path d="${paths[0]}" fill="none" stroke="${K.road}" stroke-width="${wd * .65}"/><path d="${paths[0]}" fill="none" stroke="#fff" stroke-width="${wd * .075}" stroke-dasharray="12 9"/></svg>`;
const roads = (u, w, h, paths, wd) => `<svg style="position:absolute;left:0;top:0;overflow:visible" width="${w * u}" height="${h * u}" viewBox="0 0 ${w} ${h}">${paths.map(p => roadPath(p, wd)).join('')}</svg>`;
D.push({
  name: 'شوارع متداخلة', note: '',
  bg: K.red, flood: K.red,
  band: 24, wallBand: (u, w, x0) => A(u, 0, 66, w, 24, '', roadSvg(u, w, 24, { bg: K.road, edge: K.line, dash: '#fff', x0 })),
  lid: u => roadsJ(u, 200, 120, ['M -10 104 H 210', 'M 128 104 C 150 104, 168 60, 214 40', 'M 72 104 C 50 104, 32 60, -14 40'], 20)
    + logo(u, 50, 8, 100, `filter:drop-shadow(0 ${1.2 * u}px 0 ${K.road})`),
  tuck: u => roadsJ(u, 200, 30, ['M -10 15 H 210'], 20) + tag(u, 100, 9.5, 'بالهنا والعافية', K.red, K.cream, 7),
  front: u => roadsJ(u, 200, 90, ['M -10 78 H 210', 'M 64 78 C 36 78, 26 40, 12 -14'], 24)
    + logo(u, 130, 8, 64)
    + `<div style="position:absolute;left:${44 * u}px;top:${10 * u}px;width:${80 * u}px;text-align:center;direction:rtl;line-height:1.1;font-family:Lalezar;white-space:nowrap;text-shadow:0 ${.9 * u}px 0 ${K.road}">
        <div style="font-size:${13 * u}px;color:${K.cream}">الوجبة الصح</div><div style="font-size:${15 * u}px;color:${K.line}">ع الطريق الصح</div></div>`,
  back: u => qrBack(u, { band: 24, title: K.cream, card: K.cream, fg: K.road, icon: K.red }),
  right: u => branches(u, 6, { head: K.line, text: K.cream, pin: K.line, pill: K.cream, pillFg: K.red }),
  left: u => logo(u, 15, 11, 90),
  base: u => logo(u, 70, 40, 60),
});

// ---------- 3D mockup ----------
function mock(d, u, ry, rx = -26) {
  const L = 200 * u, Dp = 120 * u, H = 90 * u, f = k => face(d, k, u);
  const sh = a => `<div style="position:absolute;inset:0;background:rgba(0,0,0,${a})"></div>`;
  return `<div style="perspective:${3200}px;width:${L}px;height:${H}px;position:relative">
   <div style="position:absolute;left:${-40 * u}px;top:${H + 26 * u}px;width:${L + 80 * u}px;height:${36 * u}px;border-radius:50%;background:radial-gradient(closest-side,rgba(60,20,10,.32),transparent)"></div>
   <div style="position:relative;width:${L}px;height:${H}px;transform-style:preserve-3d;transform:rotateX(${rx}deg) rotateY(${ry}deg)">
    <div style="position:absolute;top:${(H - Dp) / 2}px;transform:rotateX(90deg) translateZ(${H / 2}px);backface-visibility:hidden">${f('lid')}</div>
    <div style="position:absolute;transform:translateZ(${Dp / 2}px);backface-visibility:hidden">${f('front')}${sh(.04)}</div>
    <div style="position:absolute;transform:rotateY(180deg) translateZ(${Dp / 2}px);backface-visibility:hidden">${f('back')}${sh(.04)}</div>
    <div style="position:absolute;left:${(L - Dp) / 2}px;transform:rotateY(90deg) translateZ(${L / 2}px);backface-visibility:hidden">${f('right')}${sh(.17)}</div>
    <div style="position:absolute;left:${(L - Dp) / 2}px;transform:rotateY(-90deg) translateZ(${L / 2}px);backface-visibility:hidden">${f('left')}${sh(.17)}</div>
   </div></div>`;
}
// open box: lid raised to show the tuck flap and the fold
function mockOpen(d, u, ry = -30, rx = -24) {
  const L = 200 * u, Dp = 120 * u, H = 90 * u, f = k => face(d, k, u);
  const sh = a => `<div style="position:absolute;inset:0;background:rgba(0,0,0,${a})"></div>`;
  const inner = `<div style="position:absolute;inset:0;background:#fbf7ef"></div>`;
  return `<div style="perspective:3200px;width:${L}px;height:${H}px;position:relative">
   <div style="position:absolute;left:${-40 * u}px;top:${H + 26 * u}px;width:${L + 80 * u}px;height:${36 * u}px;border-radius:50%;background:radial-gradient(closest-side,rgba(60,20,10,.32),transparent)"></div>
   <div style="position:relative;width:${L}px;height:${H}px;transform-style:preserve-3d;transform:rotateX(${rx}deg) rotateY(${ry}deg)">
    <div style="position:absolute;top:${(H - Dp) / 2}px;width:${L}px;height:${Dp}px;transform:rotateX(90deg) translateZ(${-H / 2}px);background:#efe6d6"></div>
    <div style="position:absolute;transform:rotateY(180deg) translateZ(${Dp / 2}px);backface-visibility:hidden">${f('back')}</div>
    <div style="position:absolute;width:${L}px;height:${H}px;transform:translateZ(${-Dp / 2}px);background:#f6efe2"></div>
    <div style="position:absolute;left:${(L - Dp) / 2}px;transform:rotateY(-90deg) translateZ(${L / 2}px);backface-visibility:hidden">${f('left')}${sh(.17)}</div>
    <div style="position:absolute;left:${(L - Dp) / 2}px;width:${Dp}px;height:${H}px;transform:rotateY(-90deg) translateZ(${-L / 2}px);background:#f3eadb"></div>
    <div style="position:absolute;left:${(L - Dp) / 2}px;transform:rotateY(90deg) translateZ(${L / 2}px);backface-visibility:hidden">${f('right')}${sh(.17)}</div>
    <div style="position:absolute;left:${(L - Dp) / 2}px;width:${Dp}px;height:${H}px;transform:rotateY(90deg) translateZ(${-L / 2}px);background:#f3eadb"></div>
    <div style="position:absolute;transform:translateZ(${Dp / 2}px);backface-visibility:hidden">${f('front')}${sh(.04)}</div>
    <div style="position:absolute;width:${L}px;height:${H}px;transform:translateZ(${Dp / 2}px) rotateY(180deg);background:#f6efe2;backface-visibility:hidden"></div>
    <!-- lid hinged on the back top edge, opened to ~105deg; its outside faces the back, the tuck flap points up -->
    <div style="position:absolute;left:0;top:${-Dp - 30 * u}px;width:${L}px;height:${Dp + 30 * u}px;transform-origin:50% 100%;transform:translateZ(${-Dp / 2}px) rotateX(-15deg);transform-style:preserve-3d">
      <div style="position:absolute;inset:0;background:#fbf7ef;backface-visibility:hidden"></div>
      <div style="position:absolute;inset:0;transform:rotateY(180deg);backface-visibility:hidden">
        <div style="transform:rotate(180deg)"><div>${f('lid')}</div><div style="transform-origin:top">${f('tuck')}</div></div></div>
    </div>
   </div></div>`;
}

// ---------- true-size print net (mm) ----------
// layout from the die-line: x 0..380, y 0..450; tuck 0-30, lid 30-150, back 150-240, base 240-360, front 360-450
const OUTLINE = [[90, 0], [290, 0], [290, 30], [330, 30], [330, 130], [310, 150], [320, 150], [320, 220], [310, 240], [380, 240], [380, 360], [320, 360], [320, 430], [310, 450],
  [70, 450], [60, 430], [60, 360], [0, 360], [0, 240], [70, 240], [60, 220], [60, 150], [70, 150], [50, 130], [50, 30], [90, 30]];
const FOLDS = [[90, 30, 290, 30], [90, 150, 290, 150], [90, 240, 290, 240], [90, 360, 290, 360], [90, 240, 90, 360], [290, 240, 290, 360], [90, 30, 90, 150], [290, 30, 290, 150], [90, 150, 90, 240], [290, 150, 290, 240], [90, 360, 90, 450], [290, 360, 290, 450]];
function net(d, withDie) {
  const u = 96 / 25.4, B = 3, M = 12; // css px per mm, bleed, page margin
  const P = (x, y, k, rot, bl) => {
    const [w, h] = SIZE[k], W = w + 2 * B, H = h + 2 * B, sw = rot % 180 ? h : w, shh = rot % 180 ? w : h;
    const cx = M + x + sw / 2, cy = M + y + shh / 2;
    return `<div style="position:absolute;left:${(cx - W / 2) * u}px;top:${(cy - H / 2) * u}px;transform:rotate(${rot}deg)">${face(d, k, u, B, bl)}</div>`;
  };
  const flood = OUTLINE.map(([x, y]) => `${M + x},${M + y}`).join(' ');
  return `<div style="position:relative;width:${(380 + 2 * M) * u}px;height:${(450 + 2 * M) * u}px;background:#fff">
    <svg style="position:absolute;inset:0" width="${(380 + 2 * M) * u}" height="${(450 + 2 * M) * u}" viewBox="0 0 ${380 + 2 * M} ${450 + 2 * M}">
      <polygon points="${flood}" fill="${d.flood}" stroke="${d.flood}" stroke-width="${2 * B}" stroke-linejoin="miter"/></svg>
    ${P(90, 0, 'tuck', 180, [0, 1, 1, 1])}${P(90, 30, 'lid', 180, [0, 0, 0, 0])}${P(90, 150, 'back', 0, [0, 0, 0, 0])}${P(90, 240, 'base', 0, [0, 0, 0, 0])}${P(90, 360, 'front', 180, [1, 0, 0, 0])}
    ${P(0, 240, 'right', -90, [1, 1, 0, 1])}${P(290, 240, 'left', 90, [1, 1, 0, 1])}
    ${withDie ? `<svg style="position:absolute;inset:0" width="${(380 + 2 * M) * u}" height="${(450 + 2 * M) * u}" viewBox="0 0 ${380 + 2 * M} ${450 + 2 * M}">
      <polygon points="${flood}" fill="none" stroke="#00a2ff" stroke-width=".35"/>
      ${FOLDS.map(([a, b2, c, e]) => `<line x1="${M + a}" y1="${M + b2}" x2="${M + c}" y2="${M + e}" stroke="#ff00c8" stroke-width=".35" stroke-dasharray="3 2"/>`).join('')}
      <text x="${M}" y="${M - 4}" font-size="4" font-family="Cairo" fill="#555">${d.name} · 20×12×9 سم · قص: أزرق · طي: زهري متقطّع · نزيف 3 مم</text></svg>` : ''}
  </div>`;
}

// ---------- presentation sheet ----------
function sheet(d, n) {
  const fu = 2.35; // faces
  const lab = (t, s) => `<div style="font:700 17px Cairo;color:#8a7a72;margin-bottom:6px">${t} <span style="font-weight:700;color:#b3a59c">${s}</span></div>`;
  const card = (k, t, s) => `<div><div style="font:900 22px Cairo;color:#6a5a52;margin-bottom:8px">${t}</div><div style="box-shadow:0 8px 20px rgba(60,20,10,.22);border-radius:4px;overflow:hidden;width:max-content">${face(d, k, fu)}</div></div>`;
  return `<div style="position:relative;width:2000px;height:1250px;background:#f3ece2;font-family:Cairo;direction:rtl;overflow:hidden">
   <img src="${LOGO}" style="position:absolute;left:60px;top:40px;width:170px">
   <div style="position:absolute;left:150px;top:220px">${mock(d, 2.0, -32)}</div>
   <div style="position:absolute;left:150px;top:760px">${mock(d, 2.0, 148)}</div>
   <div style="position:absolute;right:60px;top:290px;display:grid;grid-template-columns:auto auto;gap:34px 30px;align-items:start">
     ${card('lid', 'الغطا', '')}<div style="display:flex;flex-direction:column;gap:26px">${card('front', 'الوجه (قدّام)', '')}${card('tuck', 'الطيّة', '')}</div>
     ${card('back', 'الظهر (ورا)', '')}
     <div style="display:flex;gap:24px">${card('right', 'الجنب اليمين', '')}${card('left', 'الجنب الشمال', '')}</div>
   </div>
  </div>`;
}

const page = body => `<!doctype html><html><head><meta charset="utf-8"><style>${CSS_FONTS}*{margin:0;box-sizing:border-box}body{background:#f3ece2}</style></head><body>${body}</body></html>`;

// road-style options on top of design 5 (6..9)
{
  const b5 = D[4];
  const slogan = (u, x = 44) => `<div style="position:absolute;left:${x * u}px;top:${10 * u}px;width:${80 * u}px;text-align:center;direction:rtl;line-height:1.1;font-family:Lalezar;white-space:nowrap;text-shadow:0 ${.9 * u}px 0 ${K.road}">
        <div style="font-size:${13 * u}px;color:${K.cream}">الوجبة الصح</div><div style="font-size:${15 * u}px;color:${K.line}">ع الطريق الصح</div></div>`;
  const lg = (u, x, y, w) => logo(u, x, y, w, `filter:drop-shadow(0 ${1.2 * u}px ${1 * u}px rgba(0,0,0,.35))`);
  // tone-on-tone street map
  const map = (u, w, h, x0 = 0) => {
    let g = '';
    for (let i = -2; i < w / 22 + 3; i++) g += `<path d="M ${i * 22 - x0 % 22} -5 L ${i * 22 + 14 - x0 % 22} ${h + 5}" stroke="#000" stroke-opacity=".13" stroke-width="${i % 3 ? 1 : 2.6}"/>`;
    for (let j = 0; j < h / 18 + 1; j++) g += `<path d="M -5 ${j * 18 + 6} Q ${w / 2} ${j * 18 - 2} ${w + 5} ${j * 18 + 10}" fill="none" stroke="#000" stroke-opacity=".13" stroke-width="${j % 2 ? 1 : 2.6}"/>`;
    return `<svg style="position:absolute;left:0;top:0" width="${w * u}" height="${h * u}" viewBox="0 0 ${w} ${h}">${g}</svg>`;
  };
  D.push({ ...b5, name: 'أ: شريط قطري',
    lid: u => roadsJ(u, 200, 120, ['M -20 150 L 220 -30'], 30) + lg(u, 50, 28, 100),
    front: u => roadsJ(u, 200, 90, ['M -10 78 H 210', 'M 40 78 L 0 -10'], 24) + slogan(u, 46) + logo(u, 130, 8, 64) });
  D.push({ ...b5, name: 'ب: خريطة شوارع', pattern: (u, W, H, x0) => map(u, W, H, x0),
    lid: u => lg(u, 45, 16, 110) + tag(u, 100, 92, 'الوجبة الصح ع الطريق الصح', K.line, K.red, 7.4),
    front: u => slogan(u, 44) + logo(u, 130, 8, 64) });
  D.push({ ...b5, name: 'ج: شارع واحد بيلف',
    lid: u => roadsJ(u, 200, 120, ['M 22 130 C 22 60, 178 70, 178 -10'], 24) + lg(u, 50, 24, 100),
    front: u => roadsJ(u, 200, 90, ['M -10 78 H 210', 'M 64 78 C 30 78, 22 40, 22 -10'], 24) + slogan(u, 50) + logo(u, 130, 8, 64) });
  D.push({ ...b5, name: 'د: دوّار',
    lid: u => roadsJ(u, 200, 120, ['M -10 60 H 210', 'M 100 -10 V 130'], 22)
      + `<div style="position:absolute;left:${(100 - 40) * u}px;top:${(60 - 40) * u}px;width:${80 * u}px;height:${80 * u}px;border-radius:50%;background:${K.road};box-shadow:inset 0 0 0 ${3.6 * u}px ${K.road},inset 0 0 0 ${5.2 * u}px ${K.line}"></div>`
      + `<div style="position:absolute;left:${(100 - 30) * u}px;top:${(60 - 30) * u}px;width:${60 * u}px;height:${60 * u}px;border-radius:50%;background:${K.red};box-shadow:0 0 0 ${1.6 * u}px ${K.line}"></div>`
      + `<svg style="position:absolute;left:${60 * u}px;top:${20 * u}px" width="${80 * u}" height="${80 * u}" viewBox="-40 -40 80 80"><circle r="34.5" fill="none" stroke="#fff" stroke-width="1.6" stroke-dasharray="7 5.5"/></svg>`
      + logo(u, 72, 44, 56),
    front: u => slogan(u, 44) + logo(u, 130, 8, 64) });
}

(async () => {
  await loadQr();
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 2000, height: 1250 }, deviceScaleFactor: 2 });
  if (process.argv[2] === 'cmp') {
    const ids = [6, 7, 8, 9], fu = 2.0;
    const row = n => { const d = D[n - 1]; return `<div style="display:flex;align-items:center;gap:40px;direction:rtl">
      <div style="width:150px;font:900 30px Cairo;color:#6a5a52">${d.name.split(':')[0]}</div>
      <div style="box-shadow:0 8px 20px rgba(60,20,10,.22)">${face(d, 'lid', fu)}</div><div style="box-shadow:0 8px 20px rgba(60,20,10,.22)">${face(d, 'front', fu)}</div>
      <div style="width:520px;height:250px;position:relative"><div style="position:absolute;left:20px;top:-10px;transform:scale(.62);transform-origin:0 0">${mock(d, 2.0, -32)}</div></div></div>`; };
    await p.setViewportSize({ width: 2000, height: 1250 });
    await p.setContent(page(`<div style="padding:40px 60px;display:grid;grid-template-columns:1fr 1fr;gap:50px 40px;background:#f3ece2;width:2000px;height:1250px;direction:rtl">${ids.map(n => { const d = D[n - 1]; return `<div style="display:flex;flex-direction:column;gap:14px">
      <div style="font:900 30px Cairo;color:#6a5a52">${d.name}</div>
      <div style="display:flex;gap:20px;align-items:flex-start"><div style="box-shadow:0 8px 20px rgba(60,20,10,.22)">${face(d, 'lid', 2.1)}</div>
      <div style="width:440px;height:300px;position:relative;overflow:visible"><div style="position:absolute;left:-40px;top:-30px;transform:scale(.62);transform-origin:0 0">${mock(d, 2.0, -32)}</div></div></div>
      <div style="box-shadow:0 8px 20px rgba(60,20,10,.22);width:max-content">${face(d, 'front', 2.1)}</div></div>`; }).join('')}</div>`), { waitUntil: 'load' });
    await p.evaluate(() => document.fonts.ready); await p.screenshot({ path: path.join(OUT, 'cmp.png') });
    await b.close(); return;
  }
  const only = process.argv[2] ? [+process.argv[2]] : [1, 2, 3, 4];
  for (const n of only) {
    const d = D[n - 1];
    await p.setContent(page(sheet(d, n)), { waitUntil: 'load' }); await p.evaluate(() => document.fonts.ready);
    await p.screenshot({ path: path.join(OUT, `box-${n}.png`) });
    if (process.argv[3] === 'quick') continue;
    for (const die of [true, false]) {
      await p.setContent(page(net(d, die)), { waitUntil: 'load' }); await p.evaluate(() => document.fonts.ready);
      await p.pdf({ path: path.join(OUT, `print-${n}${die ? '-dieline' : ''}.pdf`), width: `${380 + 24}mm`, height: `${450 + 24}mm`, printBackground: true, pageRanges: '1' });
    }
  }
  await b.close();
})();
