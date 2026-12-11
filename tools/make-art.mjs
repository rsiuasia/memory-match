// Generates every original SVG illustration in art/.
// Run:  node tools/make-art.mjs
// All shapes are drawn from scratch here (no traced or downloaded artwork).
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const INK = '#3A3350';

// ---------- helpers ----------
let gid = 0;
const id = (p) => `${p}${++gid}`;
function seeded(seed) { let s = seed; return () => (s = (s * 16807) % 2147483647) / 2147483647; }

// radial "soft clay" gradient: light top-left, deeper bottom-right
function rg(c1, c2, cx = 0.35, cy = 0.3) {
  const i = id('r');
  return { id: i, def: `<radialGradient id="${i}" cx="${cx}" cy="${cy}" r="0.85"><stop offset="0" stop-color="${c1}"/><stop offset="1" stop-color="${c2}"/></radialGradient>` };
}
function lg(c1, c2, vertical = true) {
  const i = id('l');
  const xy = vertical ? 'x1="0" y1="0" x2="0" y2="1"' : 'x1="0" y1="0" x2="1" y2="0"';
  return { id: i, def: `<linearGradient id="${i}" ${xy}><stop offset="0" stop-color="${c1}"/><stop offset="1" stop-color="${c2}"/></linearGradient>` };
}
class Art {
  constructor() { this.defs = []; this.parts = []; }
  rg(a, b, cx, cy) { const g = rg(a, b, cx, cy); this.defs.push(g.def); return `url(#${g.id})`; }
  lg(a, b, v) { const g = lg(a, b, v); this.defs.push(g.def); return `url(#${g.id})`; }
  add(s) { this.parts.push(s); return this; }
  shadow(cx = 100, cy = 168, rx = 62, ry = 10) { return this.add(`<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="${INK}" opacity=".13"/>`); }
  shine(cx, cy, rx, ry, rot = -25, o = 0.5) { return this.add(`<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="#fff" opacity="${o}" transform="rotate(${rot} ${cx} ${cy})"/>`); }
  face(cx, cy, s = 1, opts = {}) {
    const e = 9 * s, b = 7 * s, eye = 4.6 * s;
    const blush = opts.blush ?? '#FF9BA8';
    this.add(`<g>
      <ellipse cx="${cx - e - 6 * s}" cy="${cy + 6 * s}" rx="${b}" ry="${b * 0.6}" fill="${blush}" opacity=".7"/>
      <ellipse cx="${cx + e + 6 * s}" cy="${cy + 6 * s}" rx="${b}" ry="${b * 0.6}" fill="${blush}" opacity=".7"/>
      <ellipse cx="${cx - e}" cy="${cy}" rx="${eye}" ry="${eye * 1.15}" fill="${INK}"/>
      <ellipse cx="${cx + e}" cy="${cy}" rx="${eye}" ry="${eye * 1.15}" fill="${INK}"/>
      <circle cx="${cx - e + 1.6 * s}" cy="${cy - 1.8 * s}" r="${1.6 * s}" fill="#fff"/>
      <circle cx="${cx + e + 1.6 * s}" cy="${cy - 1.8 * s}" r="${1.6 * s}" fill="#fff"/>
      <path d="M${cx - 5 * s} ${cy + 6 * s} Q${cx} ${cy + 11 * s} ${cx + 5 * s} ${cy + 6 * s}" stroke="${INK}" stroke-width="${2.4 * s}" fill="none" stroke-linecap="round"/>
    </g>`);
  }
  toString() {
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200"><defs>${this.defs.join('')}</defs>${this.parts.join('\n')}</svg>\n`;
  }
}
const art = (fn) => { const a = new Art(); fn(a); return a.toString(); };

// shared bits
function steamer(a, y = 150) {
  a.add(`<ellipse cx="100" cy="${y}" rx="78" ry="20" fill="${a.lg('#E7B970', '#C98F45')}"/>
    <ellipse cx="100" cy="${y - 6}" rx="72" ry="15" fill="#F3D9A4"/>
    <path d="M30 ${y} Q100 ${y + 26} 170 ${y}" stroke="#B57A36" stroke-width="2" fill="none" opacity=".6"/>
    ${[40, 60, 80, 100, 120, 140, 160].map((x) => `<line x1="${x}" y1="${y - 4}" x2="${x - 2}" y2="${y + 15}" stroke="#B57A36" stroke-width="1.4" opacity=".35"/>`).join('')}`);
}
function plate(a, y = 150, rx = 80) {
  a.add(`<ellipse cx="100" cy="${y + 3}" rx="${rx}" ry="22" fill="#C9D9F2"/><ellipse cx="100" cy="${y}" rx="${rx}" ry="21" fill="#fff"/>
    <ellipse cx="100" cy="${y}" rx="${rx - 10}" ry="15" fill="none" stroke="#9CC4F5" stroke-width="2.5"/>`);
}
function steam(a, x = 100, y = 40) {
  a.add(`<g stroke="#fff" stroke-width="5" fill="none" stroke-linecap="round" opacity=".85">
    <path d="M${x - 18} ${y + 14} q-8 -10 0 -20 q8 -10 0 -20"/><path d="M${x + 16} ${y + 10} q-8 -10 0 -20 q8 -10 0 -20"/></g>`);
}
function skyBadge(a, c1 = '#CFE4FB', c2 = '#9CC4F5') {
  a.add(`<circle cx="100" cy="100" r="84" fill="${a.rg(c1, c2, 0.5, 0.25)}"/>`);
}
function sun(a, x, y, r = 16) { a.add(`<circle cx="${x}" cy="${y}" r="${r + 6}" fill="#FFE59A" opacity=".6"/><circle cx="${x}" cy="${y}" r="${r}" fill="#FFC94A"/>`); }
function cloud(a, x, y, s = 1, o = 1) {
  a.add(`<g opacity="${o}" transform="translate(${x} ${y}) scale(${s})"><ellipse cx="0" cy="0" rx="18" ry="11" fill="#fff"/><circle cx="-9" cy="-5" r="9" fill="#fff"/><circle cx="6" cy="-8" r="11" fill="#fff"/></g>`);
}
function wheel(x, y, r = 14) {
  return `<circle cx="${x}" cy="${y}" r="${r}" fill="#4A4560"/><circle cx="${x}" cy="${y}" r="${r * 0.45}" fill="#D9D4E8"/><circle cx="${x - r * 0.3}" cy="${y - r * 0.3}" r="${r * 0.2}" fill="#fff" opacity=".5"/>`;
}
function windowRect(x, y, w, h, r = 6) {
  return `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="#CFE8FF"/><path d="M${x + 4} ${y + h - 4} L${x + w * 0.55} ${y + 4}" stroke="#fff" stroke-width="4" opacity=".7" stroke-linecap="round"/>`;
}
function ground(a, color = '#B9DE9A', y = 160) {
  a.add(`<path d="M18 ${y} Q100 ${y - 22} 182 ${y} Q182 184 100 184 Q18 184 18 ${y}Z" fill="${color}"/>`);
}

// ---------- 🥟 Dim Sum ----------
const dimsum = {
  hargow: (a) => {
    steamer(a); steam(a, 100, 40);
    a.add(`<path d="M36 140 Q44 62 100 56 Q156 62 164 140 Q100 158 36 140Z" fill="${a.rg('#FFFFFF', '#F2CFD6')}" opacity=".97"/>
      <path d="M62 112 Q100 84 140 110 Q120 124 100 118 Q80 124 62 112Z" fill="#FF9F8A" opacity=".35"/>
      ${[56, 72, 88, 104, 120, 136].map((x, i) => `<path d="M${x} ${78 - Math.sin((i + 0.5) / 6 * Math.PI) * 16} q8 8 10 16" stroke="#E7B7C0" stroke-width="3" fill="none" stroke-linecap="round"/>`).join('')}`);
    a.shine(70, 84, 14, 7); a.face(100, 124, 0.9);
  },
  siumai: (a) => {
    steamer(a);
    a.add(`<path d="M56 82 Q100 70 144 82 L138 140 Q100 156 62 140Z" fill="${a.lg('#FBE08A', '#E7B24A')}"/>
      <path d="M52 84 ${Array.from({ length: 10 }, (_, i) => `q4.6 -8 9.2 0`).join(' ')}" stroke="#F7D274" stroke-width="7" fill="none" stroke-linejoin="round"/>
      <ellipse cx="100" cy="82" rx="40" ry="11" fill="${a.rg('#F4B6A4', '#D9826F')}"/>
      <circle cx="100" cy="74" r="9" fill="${a.rg('#FFC27A', '#FF7A3C')}"/>`);
    a.shine(72, 100, 6, 14, 10); a.face(100, 114, 0.9);
  },
  charsiubao: (a) => {
    steamer(a);
    a.add(`<path d="M38 142 Q30 70 100 60 Q170 70 162 142 Q100 160 38 142Z" fill="${a.rg('#FFFFFF', '#F1DFC6')}"/>
      <path d="M78 70 Q90 58 100 66 Q110 56 124 70 Q112 80 100 74 Q88 82 78 70Z" fill="${a.rg('#E2735E', '#A8382A')}"/>
      <path d="M84 66 Q100 52 118 66" stroke="#fff" stroke-width="5" fill="none" stroke-linecap="round" opacity=".9"/>`);
    a.shine(64, 92, 14, 8); a.face(100, 116);
  },
  xiaolongbao: (a) => {
    steamer(a); steam(a, 100, 26);
    a.add(`<path d="M38 142 Q32 84 100 56 Q168 84 162 142 Q100 160 38 142Z" fill="${a.rg('#FFFCF4', '#EAD4B4')}"/>
      ${[-60, -36, -14, 8, 30, 54].map((dx) => `<path d="M100 58 Q${100 + dx * 0.5} 72 ${100 + dx} 92" stroke="#DCC29C" stroke-width="3" fill="none" stroke-linecap="round"/>`).join('')}
      <circle cx="100" cy="58" r="6" fill="#F4E4CA"/>`);
    a.shine(66, 104, 12, 7); a.face(100, 122);
  },
  eggtart: (a) => {
    a.shadow(100, 162, 64, 9);
    const n = 16; let scallops = '';
    for (let i = 0; i < n; i++) { const t = (i / n) * Math.PI * 2; scallops += `<circle cx="${100 + Math.cos(t) * 62}" cy="${100 + Math.sin(t) * 24}" r="9" fill="#F0B95E"/>`; }
    a.add(`<path d="M38 100 L54 146 Q100 162 146 146 L162 100Z" fill="${a.lg('#F2BC63', '#CF8A35')}"/>
      ${scallops}
      <ellipse cx="100" cy="99" rx="54" ry="18" fill="${a.rg('#FFF0A8', '#FFC53A', 0.4, 0.3)}"/>
      <ellipse cx="118" cy="96" rx="9" ry="4" fill="#E9A43A" opacity=".5"/>`);
    a.shine(80, 94, 14, 4, 0, 0.7); a.face(100, 126, 0.85);
  },
  cheungfun: (a) => {
    plate(a, 140);
    a.add(`<path d="M30 140 q20 8 40 2" stroke="#8A5A33" stroke-width="7" fill="none" stroke-linecap="round" opacity=".7"/>
      <rect x="40" y="104" width="120" height="34" rx="17" fill="${a.lg('#FFFFFF', '#EDE3D4')}"/>
      <rect x="44" y="76" width="112" height="34" rx="17" fill="${a.lg('#FFFFFF', '#F1E8DA')}"/>
      <path d="M58 84 q20 10 40 0 q20 -10 44 2" stroke="#9A6438" stroke-width="5" fill="none" stroke-linecap="round" opacity=".75"/>
      <circle cx="70" cy="96" r="3" fill="#7DBE6A"/><circle cx="118" cy="92" r="3" fill="#7DBE6A"/><circle cx="132" cy="100" r="2.5" fill="#7DBE6A"/>`);
    a.shine(70, 112, 14, 3, 0, 0.8); a.face(100, 122, 0.8);
  },
  turnipcake: (a) => {
    plate(a, 148);
    a.add(`<path d="M48 82 L150 74 L160 92 L58 102Z" fill="#E8B866"/>
      <path d="M58 102 L160 92 L160 140 L58 150Z" fill="${a.lg('#F6E7C8', '#E6CB98')}"/>
      <path d="M48 82 L58 102 L58 150 L48 130Z" fill="#D9A04E"/>
      <ellipse cx="82" cy="86" rx="8" ry="3" fill="#C98634" opacity=".6"/><ellipse cx="128" cy="82" rx="10" ry="3" fill="#C98634" opacity=".6"/>
      <circle cx="140" cy="132" r="2.5" fill="#D79A8A"/><circle cx="76" cy="138" r="2.5" fill="#D79A8A"/>`);
    a.face(108, 118, 0.9);
  },
  springroll: (a) => {
    plate(a, 148);
    const roll = (rot, y) => `<g transform="rotate(${rot} 100 ${y})"><rect x="34" y="${y - 17}" width="132" height="34" rx="17" fill="${a.lg('#FAD27A', '#D98A2B')}"/>
      ${[50, 66, 84, 102, 120, 138].map((x, i) => `<ellipse cx="${x}" cy="${y - 6 + (i % 2) * 8}" rx="4" ry="2.5" fill="#FFE7A8" opacity=".8"/>`).join('')}
      <ellipse cx="160" cy="${y}" rx="8" ry="15" fill="#F7C96A"/></g>`;
    a.add(roll(14, 112) + roll(-10, 104));
    a.shine(70, 96, 16, 3, -10, 0.6); a.face(100, 106, 0.8);
  },
  lomaigai: (a) => {
    plate(a, 150);
    a.add(`<path d="M100 48 Q156 74 160 108 Q150 146 100 154 Q50 146 40 108 Q44 74 100 48Z" fill="${a.rg('#94C77A', '#4E8442')}"/>
      <path d="M100 52 L100 152 M100 80 L58 92 M100 80 L142 92 M100 112 L52 118 M100 112 L148 118" stroke="#3F6E35" stroke-width="2.5" opacity=".45" fill="none"/>
      <path d="M44 104 Q100 120 156 104" stroke="#E9D3A6" stroke-width="6" fill="none"/>
      <path d="M90 112 q-14 -14 0 -16 q10 4 10 12 q0 -8 10 -12 q14 2 0 16" stroke="#E9D3A6" stroke-width="5" fill="none" stroke-linecap="round"/>`);
    a.shine(74, 80, 12, 6); a.face(100, 132, 0.8, { blush: '#FFB38A' });
  },
  custardbun: (a) => {
    steamer(a);
    a.add(`<path d="M40 142 Q32 72 100 62 Q168 72 160 142 Q100 160 40 142Z" fill="${a.rg('#FFFDF6', '#F3E2C2')}"/>
      <path d="M128 72 Q150 80 156 100 Q148 104 144 98 Q140 112 132 106 Q128 92 118 86 Q120 76 128 72Z" fill="${a.rg('#FFE27A', '#F5A623')}"/>
      <circle cx="146" cy="116" r="5" fill="#F7B733"/>`);
    a.shine(64, 92, 13, 7); a.face(96, 116);
  },
  malaigo: (a) => {
    plate(a, 150, 70);
    a.add(`<path d="M56 74 Q100 60 144 74 L146 146 Q100 158 54 146Z" fill="${a.lg('#F2BF73', '#C9803A')}"/>
      <ellipse cx="100" cy="72" rx="44" ry="12" fill="#F7D293"/>
      <path d="M54 128 L146 128 L146 146 Q100 158 54 146Z" fill="#FFF9EE" opacity=".9"/>
      ${[[70, 92], [128, 98], [86, 110], [118, 116], [74, 118], [134, 84]].map(([x, y]) => `<ellipse cx="${x}" cy="${y}" rx="3" ry="2" fill="#A9652A" opacity=".5"/>`).join('')}`);
    a.face(100, 100, 0.9);
  },
  sesameball: (a) => {
    plate(a, 150, 66);
    a.add(`<circle cx="100" cy="102" r="50" fill="${a.rg('#FFD98A', '#D98B33')}"/>`);
    const r = seeded(7); let seeds = '';
    for (let i = 0; i < 46; i++) {
      const t = r() * Math.PI * 2, d = Math.sqrt(r()) * 44;
      const x = 100 + Math.cos(t) * d, y = 102 + Math.sin(t) * d;
      if (Math.hypot(x - 100, y - 112) < 18) continue;
      seeds += `<ellipse cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" rx="2.6" ry="1.4" fill="#FFF6DC" transform="rotate(${Math.round(r() * 180)} ${x.toFixed(1)} ${y.toFixed(1)})"/>`;
    }
    a.add(seeds); a.shine(80, 80, 13, 7); a.face(100, 108);
  },
};

// ---------- 🌍 Around the World ----------
const world = {
  taipei101: (a) => {
    skyBadge(a); cloud(a, 52, 70, 1, 0.9); ground(a);
    let segs = '';
    for (let i = 0; i < 7; i++) { const y = 132 - i * 13; segs += `<path d="M84 ${y} L116 ${y} L120 ${y - 13} L80 ${y - 13}Z" fill="${i % 2 ? '#5FB0A2' : '#76C3B4'}" stroke="#3F8F84" stroke-width="1.5"/>`; }
    a.add(`<path d="M76 170 L124 170 L120 132 L80 132Z" fill="#4E9E91"/>${segs}
      <rect x="92" y="34" width="16" height="10" rx="3" fill="#76C3B4"/><rect x="98" y="16" width="4" height="20" rx="2" fill="#3F8F84"/>
      <circle cx="100" cy="16" r="4" fill="#FF7A6B"/>`);
  },
  fuji: (a) => {
    skyBadge(a); sun(a, 140, 62, 14); cloud(a, 54, 64, 1);
    a.add(`<path d="M22 162 L84 66 Q100 56 116 66 L178 162Z" fill="${a.lg('#7E8FE0', '#4F5FB8')}"/>
      <path d="M84 66 Q100 56 116 66 L132 92 Q124 86 118 96 Q110 86 102 98 Q94 86 86 96 Q78 86 70 92Z" fill="#fff"/>`);
    ground(a, '#B9DE9A', 168); cloud(a, 150, 128, 1.1, 0.95);
  },
  greatwall: (a) => {
    skyBadge(a); sun(a, 148, 58, 12);
    a.add(`<path d="M16 130 Q60 96 100 120 Q140 144 184 104 L184 184 L16 184Z" fill="#9FC7B8"/>
      <path d="M16 156 Q60 122 100 146 Q140 170 184 130 L184 184 L16 184Z" fill="#7DBE6A"/>
      <path d="M18 132 Q60 98 100 122 Q140 146 182 106" stroke="#D7B98A" stroke-width="16" fill="none"/>
      <path d="M18 124 Q60 90 100 114 Q140 138 182 98" stroke="#C9A36E" stroke-width="5" stroke-dasharray="6 5" fill="none"/>
      <rect x="44" y="90" width="22" height="26" rx="3" fill="#C9A36E"/><path d="M42 92 h26 v-6 h-6 v4 h-4 v-4 h-6 v4 h-4 v-4 h-6Z" fill="#B58E5A"/>
      <rect x="132" y="112" width="22" height="26" rx="3" fill="#C9A36E"/><path d="M130 114 h26 v-6 h-6 v4 h-4 v-4 h-6 v4 h-4 v-4 h-6Z" fill="#B58E5A"/>`);
  },
  pyramids: (a) => {
    skyBadge(a, '#FFE9C2', '#FFC98A'); sun(a, 146, 56, 15);
    a.add(`<path d="M16 150 Q100 136 184 150 L184 184 L16 184Z" fill="#F2D18E"/>
      <path d="M40 152 L92 70 L144 152Z" fill="#F2C46B"/><path d="M92 70 L144 152 L112 152Z" fill="#D99A3E"/>
      <path d="M118 154 L148 108 L178 154Z" fill="#F2C46B"/><path d="M148 108 L178 154 L160 154Z" fill="#D99A3E"/>
      <path d="M60 120 h46 M52 134 h66" stroke="#D99A3E" stroke-width="2" opacity=".5"/>`);
  },
  eiffel: (a) => {
    skyBadge(a); cloud(a, 48, 62, 1); cloud(a, 154, 92, 0.8, 0.9); ground(a);
    a.add(`<path d="M58 168 Q86 120 92 70 L96 30 L104 30 L108 70 Q114 120 142 168 L124 168 Q108 138 100 138 Q92 138 76 168Z" fill="${a.lg('#C98A5A', '#9C6338')}"/>
      <rect x="80" y="110" width="40" height="7" rx="3" fill="#8A5530"/><rect x="88" y="72" width="24" height="6" rx="3" fill="#8A5530"/>
      <path d="M84 118 L116 160 M116 118 L84 160 M93 78 L107 108 M107 78 L93 108" stroke="#8A5530" stroke-width="1.6" opacity=".6"/>
      <rect x="98" y="18" width="4" height="14" rx="2" fill="#8A5530"/>`);
  },
  liberty: (a) => {
    skyBadge(a); cloud(a, 150, 70, 1);
    a.add(`<rect x="70" y="140" width="60" height="32" rx="4" fill="#CDBFA4"/><rect x="64" y="136" width="72" height="8" rx="3" fill="#B9A98B"/>
      <path d="M76 140 Q74 98 92 80 L110 80 Q124 98 124 140Z" fill="${a.lg('#8BD6BD', '#4FA88C')}"/>
      <path d="M110 86 L120 46 L128 46 L120 90Z" fill="#6CC2A6"/>
      <rect x="117" y="38" width="12" height="9" rx="3" fill="#4FA88C"/><path d="M123 38 q-8 -10 0 -22 q8 12 0 22Z" fill="#FFC94A"/><path d="M123 34 q-3 -5 0 -10 q3 5 0 10Z" fill="#FF7A3C"/>
      <circle cx="100" cy="72" r="13" fill="#7FCDB3"/>
      ${[-60, -30, 0, 30, 60].map((d) => `<path d="M100 72 l${Math.sin(d * Math.PI / 180) * 24} ${-Math.cos(d * Math.PI / 180) * 24}" stroke="#6CC2A6" stroke-width="4" stroke-linecap="round"/>`).join('')}
      <circle cx="100" cy="72" r="13" fill="#7FCDB3"/>
      <rect x="78" y="100" width="14" height="22" rx="2" fill="#5FB59A" transform="rotate(-12 85 111)"/>
      <path d="M90 92 Q100 120 112 132" stroke="#4FA88C" stroke-width="2" fill="none" opacity=".6"/>`);
  },
  bigben: (a) => {
    skyBadge(a); cloud(a, 48, 92, 0.9); cloud(a, 154, 60, 1); ground(a);
    a.add(`<rect x="80" y="66" width="40" height="104" rx="3" fill="${a.lg('#E8C98E', '#C9A062')}"/>
      <path d="M78 66 L100 22 L122 66Z" fill="#6C7FD8"/><rect x="98" y="12" width="4" height="12" rx="2" fill="#4F5FB8"/>
      <rect x="76" y="60" width="48" height="8" rx="3" fill="#B58E5A"/>
      <circle cx="100" cy="88" r="15" fill="#FFF9EE" stroke="#B58E5A" stroke-width="3"/>
      <path d="M100 88 L100 78 M100 88 L108 92" stroke="${INK}" stroke-width="2.5" stroke-linecap="round"/>
      ${[118, 134, 150].map((y) => `<rect x="88" y="${y}" width="8" height="10" rx="3" fill="#9C7B48" opacity=".6"/><rect x="104" y="${y}" width="8" height="10" rx="3" fill="#9C7B48" opacity=".6"/>`).join('')}`);
  },
  operahouse: (a) => {
    skyBadge(a); sun(a, 150, 58, 12); cloud(a, 50, 60, 0.9);
    a.add(`<path d="M16 150 Q100 140 184 150 L184 184 L16 184Z" fill="#6FA8F0"/>
      <path d="M24 162 q12 -6 24 0 t24 0 t24 0 t24 0 t24 0 t24 0 t24 0" stroke="#fff" stroke-width="3" fill="none" opacity=".7"/>
      <rect x="34" y="136" width="132" height="14" rx="4" fill="#E9D8BE"/>
      <path d="M44 136 Q50 90 84 78 Q70 104 78 136Z" fill="#fff" stroke="#D5DDEA" stroke-width="2"/>
      <path d="M72 136 Q84 80 124 66 Q104 98 112 136Z" fill="#fff" stroke="#D5DDEA" stroke-width="2"/>
      <path d="M108 136 Q118 96 150 86 Q136 110 146 136Z" fill="#fff" stroke="#D5DDEA" stroke-width="2"/>
      <path d="M86 132 Q92 100 112 84 M122 132 Q126 108 142 96" stroke="#D5DDEA" stroke-width="2" fill="none"/>`);
  },
  pisa: (a) => {
    skyBadge(a); cloud(a, 150, 64, 1); ground(a);
    let bands = '';
    for (let i = 0; i < 6; i++) { const y = 150 - i * 17; bands += `<rect x="78" y="${y - 15}" width="44" height="15" rx="2" fill="#FFF9EE" stroke="#E2D6BE" stroke-width="1.5"/>${[84, 94, 104, 114].map((x) => `<path d="M${x} ${y - 2} v-6 a3 3 0 0 1 6 0 v6" fill="#D9CDB4"/>`).join('')}`; }
    a.add(`<g transform="rotate(9 100 166)">${bands}<rect x="84" y="34" width="32" height="18" rx="3" fill="#FFF9EE" stroke="#E2D6BE" stroke-width="1.5"/><rect x="74" y="150" width="52" height="16" rx="3" fill="#F3EAD8"/></g>`);
  },
  goldengate: (a) => {
    skyBadge(a); cloud(a, 60, 54, 1.1); cloud(a, 150, 72, 0.9, 0.9);
    a.add(`<path d="M16 136 Q100 128 184 136 L184 184 L16 184Z" fill="#6FA8F0"/>
      <path d="M24 158 q12 -6 24 0 t24 0 t24 0 t24 0 t24 0 t24 0 t24 0" stroke="#fff" stroke-width="3" fill="none" opacity=".7"/>
      <path d="M16 70 Q42 112 62 112 Q100 52 138 112 Q158 112 184 70" stroke="#E8553B" stroke-width="3.5" fill="none"/>
      ${[72, 84, 96, 104, 116, 128].map((x) => `<line x1="${x}" y1="${x < 100 ? 112 - (x - 62) * 0.9 : 112 - (138 - x) * 0.9}" x2="${x}" y2="118" stroke="#E8553B" stroke-width="1.5"/>`).join('')}
      <rect x="16" y="116" width="168" height="8" rx="3" fill="#D9472E"/>
      <rect x="56" y="58" width="12" height="96" rx="3" fill="#E8553B"/><rect x="132" y="58" width="12" height="96" rx="3" fill="#E8553B"/>
      <rect x="54" y="76" width="16" height="5" fill="#C93E27"/><rect x="130" y="76" width="16" height="5" fill="#C93E27"/>`);
    cloud(a, 40, 140, 1.2, 0.85);
  },
};

// ---------- 🚒 Rescue Team (generic vehicles and tools, no characters) ----------
const rescue = {
  firetruck: (a) => {
    a.shadow(100, 160, 78, 8);
    a.add(`<rect x="24" y="84" width="112" height="58" rx="12" fill="${a.lg('#FF6B5E', '#D93A2E')}"/>
      <path d="M134 96 L160 96 Q176 98 178 118 L178 142 L134 142Z" fill="${a.lg('#FF6B5E', '#D93A2E')}"/>
      ${windowRect(140, 102, 30, 22)}
      <rect x="24" y="120" width="154" height="8" fill="#fff" opacity=".9"/>
      <rect x="28" y="66" width="100" height="8" rx="3" fill="#C9C4D8"/><rect x="28" y="78" width="100" height="6" rx="3" fill="#C9C4D8"/>
      ${[36, 50, 64, 78, 92, 106, 120].map((x) => `<rect x="${x}" y="68" width="4" height="14" fill="#B1ABC4"/>`).join('')}
      <rect x="150" y="84" width="16" height="10" rx="4" fill="#FFC94A"/>
      ${[36, 56, 76].map((x) => `<rect x="${x}" y="92" width="14" height="20" rx="4" fill="#C93228" opacity=".55"/>`).join('')}
      ${wheel(52, 144)}${wheel(150, 144)}`);
    a.shine(50, 90, 18, 4, 0, 0.45);
  },
  policecar: (a) => {
    a.shadow(100, 156, 76, 8);
    a.add(`<path d="M24 136 L24 112 Q26 100 40 98 L60 96 L76 72 Q80 66 90 66 L128 66 Q136 66 142 74 L156 96 Q176 98 178 114 L178 136Z" fill="#fff" stroke="#E2E8F5" stroke-width="2"/>
      <path d="M24 114 L178 114 L178 136 L24 136Z" fill="${a.lg('#4A86E8', '#2F5FD0')}"/>
      <path d="M82 74 Q84 70 90 70 L104 70 L104 96 L68 96Z" fill="#CFE8FF"/><path d="M110 70 L128 70 Q134 70 138 76 L150 96 L110 96Z" fill="#CFE8FF"/>
      <rect x="86" y="54" width="34" height="12" rx="5" fill="#fff"/><rect x="86" y="54" width="17" height="12" rx="5" fill="#FF7A6B"/><rect x="103" y="54" width="17" height="12" rx="5" fill="#4A86E8"/>
      <circle cx="172" cy="108" r="5" fill="#FFC94A"/>
      ${wheel(58, 138)}${wheel(146, 138)}`);
  },
  ambulance: (a) => {
    a.shadow(100, 158, 78, 8);
    a.add(`<rect x="22" y="70" width="112" height="72" rx="12" fill="#fff" stroke="#E2E8F5" stroke-width="2"/>
      <path d="M132 88 L156 88 Q174 92 178 116 L178 142 L132 142Z" fill="#fff" stroke="#E2E8F5" stroke-width="2"/>
      ${windowRect(140, 96, 28, 20)}
      <rect x="22" y="118" width="156" height="9" fill="#FF7A6B"/><rect x="22" y="127" width="156" height="5" fill="#7FD9C4"/>
      <path d="M78 104 C64 94 58 82 68 76 C74 72 78 76 78 80 C78 76 82 72 88 76 C98 82 92 94 78 104Z" fill="#FF7A6B"/>
      <path d="M48 92 h12 l4 -8 l6 16 l4 -8 h12" stroke="#fff" stroke-width="2.5" fill="none" stroke-linejoin="round" transform="translate(4 0)"/>
      <rect x="58" y="58" width="36" height="12" rx="5" fill="#FF7A6B"/><rect x="76" y="58" width="18" height="12" rx="5" fill="#4A86E8"/>
      ${wheel(52, 144)}${wheel(152, 144)}`);
  },
  helicopter: (a) => {
    skyBadge(a); cloud(a, 46, 140, 1.1); cloud(a, 160, 150, 0.9);
    a.add(`<rect x="44" y="40" width="112" height="7" rx="3.5" fill="#6B6580"/><rect x="96" y="44" width="8" height="18" fill="#6B6580"/>
      <path d="M118 104 L172 92 L176 102 L122 118Z" fill="#FF8A3C"/><circle cx="174" cy="94" r="10" fill="none" stroke="#6B6580" stroke-width="3"/>
      <ellipse cx="96" cy="100" rx="46" ry="38" fill="${a.rg('#FFB06B', '#F2672F')}"/>
      <path d="M58 96 Q60 70 92 66 L92 100Z" fill="#CFE8FF"/><path d="M62 92 L80 72" stroke="#fff" stroke-width="4" opacity=".7" stroke-linecap="round"/>
      <rect x="70" y="112" width="50" height="7" fill="#fff" opacity=".9"/>
      <path d="M62 140 L134 140 M76 134 L72 140 M118 134 L122 140" stroke="#6B6580" stroke-width="5" stroke-linecap="round"/>`);
  },
  lifeboat: (a) => {
    skyBadge(a); cloud(a, 54, 60, 1);
    a.add(`<rect x="76" y="66" width="56" height="40" rx="8" fill="#fff"/>${windowRect(84, 74, 18, 14, 4)}${windowRect(108, 74, 18, 14, 4)}
      <rect x="100" y="48" width="5" height="20" fill="#6B6580"/><path d="M105 50 L124 56 L105 62Z" fill="#FF7A6B"/>
      <path d="M30 104 L170 104 Q164 136 136 142 L60 142 Q36 136 30 104Z" fill="${a.lg('#FFA24F', '#F26B1D')}"/>
      <rect x="40" y="110" width="124" height="7" fill="#fff" opacity=".9"/>
      <path d="M16 140 Q40 130 64 140 T112 140 T160 140 T208 140 L184 184 L16 184Z" fill="#4A86E8"/>
      <path d="M16 152 q12 -6 24 0 t24 0 t24 0 t24 0 t24 0 t24 0 t24 0" stroke="#fff" stroke-width="3" fill="none" opacity=".7"/>`);
  },
  digger: (a) => {
    a.shadow(100, 164, 80, 8);
    a.add(`<rect x="28" y="132" width="96" height="26" rx="13" fill="#5A546E"/>${[40, 60, 80, 100, 112].map((x) => `<circle cx="${x}" cy="145" r="7" fill="#8C86A0"/>`).join('')}
      <rect x="34" y="100" width="84" height="34" rx="8" fill="${a.lg('#FFD866', '#F2A92B')}"/>
      <rect x="40" y="62" width="44" height="42" rx="8" fill="${a.lg('#FFD866', '#F2A92B')}"/>${windowRect(48, 70, 28, 24)}
      <path d="M110 108 L146 62 L176 92" stroke="#F2A92B" stroke-width="14" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
      <path d="M164 92 L186 92 L180 122 Q170 128 160 118Z" fill="#8C86A0"/><path d="M162 118 l4 8 M170 122 l3 8 M178 122 l2 8" stroke="#6B6580" stroke-width="3" stroke-linecap="round"/>`);
  },
  recyclingtruck: (a) => {
    a.shadow(100, 158, 78, 8);
    a.add(`<rect x="22" y="70" width="108" height="72" rx="12" fill="${a.lg('#7ED39A', '#43A563')}"/>
      <path d="M128 92 L154 92 Q174 96 178 118 L178 142 L128 142Z" fill="${a.lg('#FFFFFF', '#E6EEF6')}"/>${windowRect(136, 100, 30, 20)}
      <g transform="translate(76 106)" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" stroke-linejoin="round">
        <path d="M-6 -20 L6 -20 L14 -6"/><path d="M10 -12 L14 -6 L20 -10"/>
        <path d="M20 4 L14 14 L-2 14"/><path d="M4 9 L-2 14 L4 19"/>
        <path d="M-16 8 L-22 -2 L-14 -16"/><path d="M-20 -12 L-14 -16 L-10 -10"/></g>
      ${wheel(50, 144)}${wheel(152, 144)}`);
  },
  towtruck: (a) => {
    a.shadow(100, 158, 80, 8);
    a.add(`<path d="M30 70 L110 70" stroke="#8C86A0" stroke-width="7" stroke-linecap="round"/><path d="M30 70 L30 96" stroke="#6B6580" stroke-width="3"/>
      <path d="M30 96 q-10 0 -10 10 q0 8 8 8" stroke="#6B6580" stroke-width="4" fill="none" stroke-linecap="round"/>
      <path d="M110 70 L96 112" stroke="#8C86A0" stroke-width="9" stroke-linecap="round"/>
      <rect x="40" y="110" width="80" height="30" rx="8" fill="${a.lg('#FFB86B', '#F28A2B')}"/>
      <path d="M116 88 L150 88 Q172 92 178 116 L178 142 L116 142Z" fill="${a.lg('#FFB86B', '#F28A2B')}"/>${windowRect(124, 96, 34, 20)}
      <rect x="136" y="78" width="22" height="10" rx="4" fill="#FFC94A"/>
      ${wheel(66, 144)}${wheel(152, 144)}`);
  },
  streetsweeper: (a) => {
    a.shadow(100, 158, 76, 8);
    a.add(`<path d="M44 140 L44 92 Q46 76 64 74 L120 74 Q140 76 146 96 L158 140Z" fill="${a.lg('#8FE3D0', '#3FB79C')}"/>
      ${windowRect(96, 82, 40, 30)}<rect x="56" y="88" width="30" height="20" rx="5" fill="#fff" opacity=".6"/>
      <rect x="44" y="118" width="114" height="6" fill="#fff" opacity=".9"/>
      <rect x="100" y="60" width="16" height="12" rx="5" fill="#FFC94A"/>
      <circle cx="162" cy="148" r="14" fill="#FFC94A"/>${Array.from({ length: 10 }, (_, i) => { const t = i / 10 * Math.PI * 2; return `<line x1="162" y1="148" x2="${162 + Math.cos(t) * 18}" y2="${148 + Math.sin(t) * 18}" stroke="#E2A12B" stroke-width="2.5" stroke-linecap="round"/>`; }).join('')}
      ${wheel(70, 144, 13)}${wheel(128, 144, 13)}`);
  },
  firehose: (a) => {
    a.shadow(96, 164, 64, 9);
    a.add(`<ellipse cx="92" cy="110" rx="58" ry="50" fill="none" stroke="${a.lg('#FF6B5E', '#C93228')}" stroke-width="16"/>
      <ellipse cx="92" cy="110" rx="36" ry="30" fill="none" stroke="#E8483B" stroke-width="14"/>
      <ellipse cx="92" cy="110" rx="14" ry="11" fill="#D93A2E"/>
      <path d="M140 136 Q160 150 170 132" stroke="#E8483B" stroke-width="14" fill="none" stroke-linecap="round"/>
      <path d="M164 122 L184 96 L192 104 L174 130Z" fill="${a.lg('#FFE08A', '#D9A02B')}"/>
      <path d="M186 92 q8 -8 4 -16 M192 98 q10 -4 10 -14" stroke="#9CC4F5" stroke-width="4" fill="none" stroke-linecap="round"/>`);
    a.shine(70, 72, 14, 5, -20, 0.5);
  },
  cone: (a) => {
    a.shadow(100, 166, 64, 9);
    a.add(`<rect x="40" y="148" width="120" height="16" rx="6" fill="#F26B1D"/>
      <path d="M90 34 Q100 26 110 34 L146 150 L54 150Z" fill="${a.lg('#FFA24F', '#F26B1D', false)}"/>
      <path d="M78 76 L122 76 L130 100 L70 100Z" fill="#fff"/><path d="M64 118 L136 118 L141 134 L59 134Z" fill="#fff"/>`);
    a.shine(84, 70, 5, 22, 18, 0.45);
  },
};

// ---------- 🌳 Forest Friends ----------
const forest = {
  hedgehog: (a) => {
    a.shadow();
    let spikes = 'M36 132 ';
    for (let i = 0; i <= 12; i++) { const t = Math.PI + (i / 12) * Math.PI; const r = i % 2 ? 76 : 60; spikes += `L${100 + Math.cos(t) * r} ${140 + Math.sin(t) * r} `; }
    a.add(`<path d="${spikes}Z" fill="${a.rg('#B88A63', '#7A5232')}"/>
      <ellipse cx="100" cy="128" rx="58" ry="38" fill="${a.rg('#9B6E48', '#6E4A2C')}"/>
      <ellipse cx="112" cy="128" rx="40" ry="32" fill="${a.rg('#FFF0DC', '#F2D2AE')}"/>
      <circle cx="150" cy="132" r="6" fill="${INK}"/><circle cx="82" cy="160" r="9" fill="#F2D2AE"/><circle cx="130" cy="162" r="9" fill="#F2D2AE"/>
      <circle cx="58" cy="152" r="12" fill="#FF6B5E"/><path d="M58 140 q2 -6 6 -6" stroke="#7DBE6A" stroke-width="3" fill="none"/>`);
    a.face(112, 124, 0.9);
  },
  owl: (a) => {
    a.shadow();
    a.add(`<path d="M52 60 L66 82 M148 60 L134 82" stroke="#8C6CC9" stroke-width="14" stroke-linecap="round"/>
      <ellipse cx="100" cy="108" rx="56" ry="60" fill="${a.rg('#C8B2F5', '#8C6CC9')}"/>
      <ellipse cx="100" cy="128" rx="34" ry="34" fill="#F4ECFF"/>
      ${[[88, 120], [100, 130], [112, 120], [94, 142], [106, 142]].map(([x, y]) => `<path d="M${x - 5} ${y} q5 6 10 0" stroke="#C8B2F5" stroke-width="2.5" fill="none"/>`).join('')}
      <circle cx="78" cy="88" r="20" fill="#fff"/><circle cx="122" cy="88" r="20" fill="#fff"/>
      <circle cx="80" cy="90" r="10" fill="${INK}"/><circle cx="120" cy="90" r="10" fill="${INK}"/><circle cx="83" cy="86" r="3.5" fill="#fff"/><circle cx="123" cy="86" r="3.5" fill="#fff"/>
      <path d="M94 102 L106 102 L100 112Z" fill="#FFB347"/>
      <ellipse cx="58" cy="110" rx="9" ry="6" fill="#FF9BA8" opacity=".7"/><ellipse cx="142" cy="110" rx="9" ry="6" fill="#FF9BA8" opacity=".7"/>
      <path d="M44 110 Q38 140 62 156 M156 110 Q162 140 138 156" stroke="#8C6CC9" stroke-width="10" fill="none" stroke-linecap="round"/>
      <path d="M86 166 v6 M94 166 v6 M106 166 v6 M114 166 v6" stroke="#FFB347" stroke-width="4" stroke-linecap="round"/>`);
  },
  fox: (a) => {
    a.shadow();
    a.add(`<path d="M44 92 L52 36 L86 70Z" fill="#F2802F"/><path d="M156 92 L148 36 L114 70Z" fill="#F2802F"/>
      <path d="M54 80 L58 50 L78 70Z" fill="#5A3A2A" opacity=".6"/><path d="M146 80 L142 50 L122 70Z" fill="#5A3A2A" opacity=".6"/>
      <path d="M36 98 Q40 60 100 58 Q160 60 164 98 Q160 140 100 162 Q40 140 36 98Z" fill="${a.rg('#FFAE5E', '#E8692A')}"/>
      <path d="M40 104 Q70 108 100 162 Q130 108 160 104 Q150 140 100 166 Q50 140 40 104Z" fill="#FFF6EA"/>
      <ellipse cx="100" cy="146" rx="8" ry="6" fill="${INK}"/>`);
    a.face(100, 108, 1);
  },
  rabbit: (a) => {
    a.shadow();
    a.add(`<ellipse cx="78" cy="58" rx="16" ry="44" fill="${a.rg('#FFFFFF', '#E5E0F0')}" transform="rotate(-10 78 58)"/><ellipse cx="122" cy="58" rx="16" ry="44" fill="${a.rg('#FFFFFF', '#E5E0F0')}" transform="rotate(10 122 58)"/>
      <ellipse cx="78" cy="60" rx="7" ry="32" fill="#FFB7C5" transform="rotate(-10 78 60)"/><ellipse cx="122" cy="60" rx="7" ry="32" fill="#FFB7C5" transform="rotate(10 122 60)"/>
      <ellipse cx="100" cy="122" rx="58" ry="48" fill="${a.rg('#FFFFFF', '#E2DCEE')}"/>
      <ellipse cx="100" cy="134" rx="5" ry="4" fill="#FF9BA8"/>`);
    a.face(100, 120, 1);
  },
  squirrel: (a) => {
    a.shadow();
    a.add(`<path d="M120 150 Q178 150 172 90 Q168 44 132 46 Q112 50 122 70 Q150 66 150 96 Q150 124 120 130Z" fill="${a.rg('#E9A066', '#B2642E')}"/>
      <path d="M140 62 Q160 70 158 96" stroke="#F7C795" stroke-width="5" fill="none" stroke-linecap="round" opacity=".7"/>
      <ellipse cx="92" cy="136" rx="36" ry="32" fill="${a.rg('#E0985C', '#B2642E')}"/>
      <ellipse cx="92" cy="144" rx="20" ry="20" fill="#FBE2C4"/>
      <path d="M58 64 L64 40 L78 60Z M112 60 L120 38 L128 62Z" fill="#B2642E"/>
      <circle cx="92" cy="90" r="36" fill="${a.rg('#E9A066', '#B8692F')}"/>
      <ellipse cx="92" cy="104" rx="22" ry="16" fill="#FBE2C4"/>
      <ellipse cx="92" cy="152" rx="10" ry="12" fill="#A86A3A"/><path d="M84 142 h16" stroke="#7A4A26" stroke-width="5" stroke-linecap="round"/>`);
    a.face(92, 92, 0.9);
  },
  deer: (a) => {
    a.shadow();
    a.add(`<path d="M70 62 L60 30 M62 42 L48 34 M66 50 L54 52 M130 62 L140 30 M138 42 L152 34 M134 50 L146 52" stroke="#9C6B45" stroke-width="7" stroke-linecap="round"/>
      <ellipse cx="52" cy="84" rx="20" ry="11" fill="#C98A55" transform="rotate(-25 52 84)"/><ellipse cx="148" cy="84" rx="20" ry="11" fill="#C98A55" transform="rotate(25 148 84)"/>
      <path d="M58 96 Q60 58 100 56 Q140 58 142 96 Q140 138 100 162 Q60 138 58 96Z" fill="${a.rg('#E6AE78', '#B97A45')}"/>
      <ellipse cx="100" cy="138" rx="24" ry="20" fill="#FFF1DF"/><ellipse cx="100" cy="130" rx="7" ry="5" fill="${INK}"/>
      <circle cx="78" cy="74" r="4" fill="#FFF1DF"/><circle cx="122" cy="70" r="3" fill="#FFF1DF"/><circle cx="112" cy="62" r="3.5" fill="#FFF1DF"/>`);
    a.face(100, 100, 0.9);
  },
  frog: (a) => {
    a.shadow();
    a.add(`<ellipse cx="100" cy="122" rx="66" ry="46" fill="${a.rg('#A8E07E', '#4FA545')}"/>
      <circle cx="70" cy="78" r="22" fill="${a.rg('#A8E07E', '#5DB253')}"/><circle cx="130" cy="78" r="22" fill="${a.rg('#A8E07E', '#5DB253')}"/>
      <circle cx="70" cy="78" r="13" fill="#fff"/><circle cx="130" cy="78" r="13" fill="#fff"/>
      <circle cx="72" cy="80" r="7.5" fill="${INK}"/><circle cx="128" cy="80" r="7.5" fill="${INK}"/><circle cx="74" cy="77" r="2.5" fill="#fff"/><circle cx="130" cy="77" r="2.5" fill="#fff"/>
      <path d="M70 120 Q100 142 130 120" stroke="${INK}" stroke-width="3.5" fill="none" stroke-linecap="round"/>
      <ellipse cx="58" cy="118" rx="10" ry="6" fill="#FF9BA8" opacity=".7"/><ellipse cx="142" cy="118" rx="10" ry="6" fill="#FF9BA8" opacity=".7"/>
      <ellipse cx="100" cy="150" rx="34" ry="12" fill="#D8F2BE"/>`);
  },
  ladybug: (a) => {
    a.shadow();
    a.add(`<path d="M76 62 Q66 36 54 34 M124 62 Q134 36 146 34" stroke="${INK}" stroke-width="3.5" fill="none" stroke-linecap="round"/><circle cx="54" cy="34" r="5" fill="${INK}"/><circle cx="146" cy="34" r="5" fill="${INK}"/>
      <circle cx="100" cy="78" r="30" fill="#4A4560"/>
      <ellipse cx="100" cy="120" rx="62" ry="50" fill="${a.rg('#FF8B7A', '#E0352A')}"/>
      <path d="M100 74 L100 168" stroke="#4A4560" stroke-width="3"/>
      ${[[72, 102, 9], [128, 102, 9], [66, 134, 8], [134, 134, 8], [86, 154, 6], [114, 154, 6]].map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#4A4560"/>`).join('')}`);
    a.shine(74, 92, 10, 5, -30, 0.5);
    a.face(100, 76, 0.75, { blush: '#FF9BA8' });
  },
  butterfly: (a) => {
    a.add(`<path d="M98 96 Q60 30 34 54 Q20 86 92 104Z" fill="${a.rg('#C9B5FF', '#8C6CC9')}"/><path d="M102 96 Q140 30 166 54 Q180 86 108 104Z" fill="${a.rg('#C9B5FF', '#8C6CC9')}"/>
      <path d="M94 108 Q46 112 54 148 Q74 166 98 116Z" fill="${a.rg('#FFC7E0', '#E86AA6')}"/><path d="M106 108 Q154 112 146 148 Q126 166 102 116Z" fill="${a.rg('#FFC7E0', '#E86AA6')}"/>
      <circle cx="62" cy="66" r="8" fill="#FFE59A"/><circle cx="138" cy="66" r="8" fill="#FFE59A"/><circle cx="70" cy="136" r="6" fill="#FFF9EE"/><circle cx="130" cy="136" r="6" fill="#FFF9EE"/>
      <ellipse cx="100" cy="112" rx="10" ry="34" fill="#5A4E7A"/>
      <path d="M96 80 Q88 60 80 56 M104 80 Q112 60 120 56" stroke="#5A4E7A" stroke-width="3" fill="none" stroke-linecap="round"/>`);
    a.face(100, 92, 0.55);
  },
  acorn: (a) => {
    a.shadow(100, 170, 44, 8);
    a.add(`<path d="M56 92 Q56 158 100 166 Q144 158 144 92Z" fill="${a.rg('#E8B070', '#B9773A')}"/>
      <path d="M44 92 Q46 52 100 50 Q154 52 156 92 Q100 104 44 92Z" fill="${a.rg('#A8794C', '#6E4A2C')}"/>
      ${[[70, 70], [90, 62], [110, 62], [130, 70], [62, 84], [82, 80], [102, 78], [122, 80], [140, 84]].map(([x, y]) => `<path d="M${x - 6} ${y} q6 6 12 0" stroke="#5A3A20" stroke-width="2" fill="none" opacity=".6"/>`).join('')}
      <path d="M100 50 Q100 36 110 30" stroke="#6E4A2C" stroke-width="6" fill="none" stroke-linecap="round"/>`);
    a.shine(72, 112, 6, 16, 10); a.face(100, 124, 0.95);
  },
  mushroom: (a) => {
    a.shadow();
    a.add(`<path d="M74 104 Q70 160 80 164 L120 164 Q130 160 126 104Z" fill="${a.lg('#FFFBF2', '#EAD9BE')}"/>
      <path d="M26 110 Q30 38 100 36 Q170 38 174 110 Q100 124 26 110Z" fill="${a.rg('#FF8B7A', '#D9392E')}"/>
      <circle cx="70" cy="70" r="10" fill="#FFF9EE"/><circle cx="118" cy="56" r="8" fill="#FFF9EE"/><circle cx="146" cy="88" r="9" fill="#FFF9EE"/><circle cx="96" cy="94" r="6" fill="#FFF9EE"/><circle cx="48" cy="98" r="5" fill="#FFF9EE"/>`);
    a.face(100, 134, 0.85);
  },
  pinecone: (a) => {
    a.shadow(100, 172, 40, 7);
    let sc = '';
    const rows = [[100, 50, 1], [88, 66, 2], [80, 84, 3], [76, 102, 3], [80, 120, 3], [88, 138, 2], [100, 154, 1]];
    for (const [x0, y, n] of rows) for (let i = 0; i < n; i++) { const x = 100 - (n - 1) * 12 + i * 24 + (x0 - x0); sc += `<path d="M${x - 14} ${y} Q${x} ${y + 22} ${x + 14} ${y} Q${x} ${y + 8} ${x - 14} ${y}Z" fill="${a.rg('#C98A55', '#8A5530', 0.5, 0.2)}"/>`; }
    a.add(`<ellipse cx="100" cy="104" rx="38" ry="58" fill="#8A5530"/>${sc}<path d="M100 46 Q102 32 112 28" stroke="#6E4A2C" stroke-width="5" fill="none" stroke-linecap="round"/>`);
    a.face(100, 108, 0.8);
  },
};

// ---------- 👑 Fairy Tales (public-domain stories, original drawings) ----------
function pigHead(a, cx, cy, s) {
  return `<g transform="translate(${cx} ${cy}) scale(${s})">
    <path d="M-30 -22 L-36 -44 L-14 -32Z M30 -22 L36 -44 L14 -32Z" fill="#F59AB0"/>
    <circle cx="0" cy="0" r="34" fill="${a.rg('#FFD2DD', '#F59AB0')}"/>
    <ellipse cx="0" cy="10" rx="14" ry="10" fill="#F7A6BA"/><ellipse cx="-5" cy="10" rx="2.5" ry="3.5" fill="#C9657F"/><ellipse cx="5" cy="10" rx="2.5" ry="3.5" fill="#C9657F"/>
    <circle cx="-11" cy="-8" r="4" fill="${INK}"/><circle cx="11" cy="-8" r="4" fill="${INK}"/><circle cx="-9.5" cy="-9.5" r="1.4" fill="#fff"/><circle cx="12.5" cy="-9.5" r="1.4" fill="#fff"/>
    <ellipse cx="-22" cy="4" rx="6" ry="4" fill="#FF8AA0" opacity=".7"/><ellipse cx="22" cy="4" rx="6" ry="4" fill="#FF8AA0" opacity=".7"/></g>`;
}
function bearHead(a, cx, cy, s, c1 = '#C98A55', c2 = '#8A5530') {
  return `<g transform="translate(${cx} ${cy}) scale(${s})">
    <circle cx="-26" cy="-26" r="12" fill="${c2}"/><circle cx="26" cy="-26" r="12" fill="${c2}"/><circle cx="-26" cy="-26" r="6" fill="#F2C9A0"/><circle cx="26" cy="-26" r="6" fill="#F2C9A0"/>
    <circle cx="0" cy="0" r="34" fill="${a.rg(c1, c2)}"/>
    <ellipse cx="0" cy="12" rx="15" ry="11" fill="#F7DDBE"/><ellipse cx="0" cy="6" rx="6" ry="4.5" fill="${INK}"/>
    <path d="M-5 15 q5 5 10 0" stroke="${INK}" stroke-width="2" fill="none" stroke-linecap="round"/>
    <circle cx="-12" cy="-8" r="4" fill="${INK}"/><circle cx="12" cy="-8" r="4" fill="${INK}"/><circle cx="-10.5" cy="-9.5" r="1.4" fill="#fff"/><circle cx="13.5" cy="-9.5" r="1.4" fill="#fff"/>
    <ellipse cx="-22" cy="6" rx="6" ry="4" fill="#FF9BA8" opacity=".6"/><ellipse cx="22" cy="6" rx="6" ry="4" fill="#FF9BA8" opacity=".6"/></g>`;
}
const fairytales = {
  threepigs: (a) => { a.shadow(100, 170, 80, 8); a.add(pigHead(a, 46, 126, 0.75) + pigHead(a, 154, 126, 0.75) + pigHead(a, 100, 104, 1)); },
  wolf: (a) => {
    a.shadow();
    a.add(`<path d="M50 80 L50 30 L86 62Z M150 80 L150 30 L114 62Z" fill="#7C7896"/><path d="M58 70 L58 44 L76 62Z M142 70 L142 44 L124 62Z" fill="#FFB7C5"/>
      <path d="M38 100 Q38 56 100 54 Q162 56 162 100 Q160 132 130 144 L100 160 L70 144 Q40 132 38 100Z" fill="${a.rg('#B9B5CF', '#7C7896')}"/>
      <path d="M70 116 Q100 104 130 116 Q128 150 100 160 Q72 150 70 116Z" fill="#EEEAF6"/>
      <ellipse cx="100" cy="118" rx="10" ry="7" fill="${INK}"/>
      <path d="M88 132 Q100 142 112 132" stroke="${INK}" stroke-width="3" fill="none" stroke-linecap="round"/>
      <path d="M50 108 l-10 6 M52 116 l-10 10 M150 108 l10 6 M148 116 l10 10" stroke="#7C7896" stroke-width="4" stroke-linecap="round"/>`);
    a.face(100, 92, 1);
  },
  redhood: (a) => {
    a.shadow();
    a.add(`<path d="M40 166 Q40 90 100 40 Q160 90 160 166Z" fill="${a.rg('#FF8B7A', '#D9392E')}"/>
      <circle cx="100" cy="104" r="40" fill="${a.rg('#FFE7D6', '#F7C9A8')}"/>
      <path d="M60 96 Q66 60 100 58 Q134 60 140 96 Q120 78 100 80 Q80 78 60 96Z" fill="#8A5530"/>
      <path d="M84 144 L116 144 L104 154 L96 154Z" fill="#D9392E"/>
      <path d="M112 150 h44 l-6 22 h-32Z" fill="#E1A75C"/><path d="M116 150 Q134 126 152 150" stroke="#C98A3E" stroke-width="4" fill="none"/>
      <circle cx="126" cy="150" r="6" fill="#FF6B5E"/><circle cx="140" cy="148" r="6" fill="#FF8B7A"/>`);
    a.face(100, 108, 0.95);
  },
  goldilocks: (a) => {
    a.shadow();
    const curls = [[54, 92], [50, 116], [56, 140], [146, 92], [150, 116], [144, 140], [70, 66], [100, 56], [130, 66]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="19" fill="${a.rg('#FFE38A', '#F2B530')}"/>`).join('');
    a.add(`${curls}<circle cx="100" cy="106" r="40" fill="${a.rg('#FFE7D6', '#F7C9A8')}"/>
      <path d="M64 92 Q74 70 100 72 Q126 70 136 92 Q118 82 100 88 Q82 82 64 92Z" fill="#F7C445"/>
      <path d="M62 160 Q100 176 138 160 L132 148 L68 148Z" fill="#9CC4F5"/><ellipse cx="100" cy="148" rx="34" ry="6" fill="#FFF3D6"/>
      <path d="M118 150 L132 128" stroke="#C9A36E" stroke-width="4" stroke-linecap="round"/>`);
    a.face(100, 110, 0.95);
  },
  threebears: (a) => { a.shadow(100, 170, 82, 8); a.add(bearHead(a, 150, 132, 0.62, '#D9A06B', '#A86A3A') + bearHead(a, 54, 124, 0.8) + bearHead(a, 104, 94, 1.05, '#B9804C', '#7A4A26')); },
  gingerbread: (a) => {
    a.shadow();
    a.add(`<path d="M100 30 a28 28 0 1 1 -0.1 0Z M84 80 L116 80 L156 96 Q166 104 156 114 L124 108 L126 130 L148 158 Q150 172 134 168 L100 140 L66 168 Q50 172 52 158 L74 130 L76 108 L44 114 Q34 104 44 96Z" fill="${a.rg('#E2A060', '#A9652A')}"/>
      <path d="M50 102 q4 -4 8 0 q4 4 8 0 M134 102 q4 -4 8 0 q4 4 8 0 M64 156 q4 -4 8 0 M128 156 q4 -4 8 0" stroke="#fff" stroke-width="3" fill="none" stroke-linecap="round"/>
      <circle cx="100" cy="98" r="5" fill="#FF7A6B"/><circle cx="100" cy="116" r="5" fill="#7FD9C4"/>`);
    a.face(100, 56, 0.85);
  },
  frogprince: (a) => {
    a.shadow();
    a.add(`<ellipse cx="100" cy="130" rx="62" ry="40" fill="${a.rg('#A8E07E', '#4FA545')}"/>
      <circle cx="72" cy="94" r="20" fill="${a.rg('#A8E07E', '#5DB253')}"/><circle cx="128" cy="94" r="20" fill="${a.rg('#A8E07E', '#5DB253')}"/>
      <circle cx="72" cy="94" r="12" fill="#fff"/><circle cx="128" cy="94" r="12" fill="#fff"/><circle cx="74" cy="96" r="7" fill="${INK}"/><circle cx="126" cy="96" r="7" fill="${INK}"/>
      <circle cx="76" cy="93" r="2.4" fill="#fff"/><circle cx="128" cy="93" r="2.4" fill="#fff"/>
      <path d="M72 128 Q100 146 128 128" stroke="${INK}" stroke-width="3.5" fill="none" stroke-linecap="round"/>
      <ellipse cx="60" cy="126" rx="9" ry="5" fill="#FF9BA8" opacity=".7"/><ellipse cx="140" cy="126" rx="9" ry="5" fill="#FF9BA8" opacity=".7"/>
      <path d="M76 70 L76 44 L88 58 L100 38 L112 58 L124 44 L124 70Z" fill="${a.lg('#FFE08A', '#F2A92B')}"/>
      <circle cx="100" cy="60" r="5" fill="#E86AA6"/><circle cx="84" cy="64" r="3.5" fill="#7FD9C4"/><circle cx="116" cy="64" r="3.5" fill="#7FD9C4"/>`);
  },
  glassslipper: (a) => {
    a.shadow(100, 156, 70, 8);
    a.add(`<path d="M30 140 Q34 110 66 104 Q100 100 122 74 Q130 64 142 70 L160 120 L150 122 L146 108 Q120 110 110 140Z" fill="${a.lg('#E6F4FF', '#9CC4F5')}" opacity=".95" stroke="#fff" stroke-width="3"/>
      <path d="M148 110 L156 148" stroke="#9CC4F5" stroke-width="7" stroke-linecap="round"/>
      <path d="M44 128 Q70 112 104 110" stroke="#fff" stroke-width="4" fill="none" stroke-linecap="round" opacity=".9"/>
      <path d="M118 84 l4 -10 l4 10 l10 4 l-10 4 l-4 10 l-4 -10 l-10 -4Z" fill="#FFE59A"/>
      <path d="M50 72 l3 -7 l3 7 l7 3 l-7 3 l-3 7 l-3 -7 l-7 -3Z" fill="#fff"/><path d="M160 54 l3 -7 l3 7 l7 3 l-7 3 l-3 7 l-3 -7 l-7 -3Z" fill="#fff"/>`);
  },
  pumpkincoach: (a) => {
    a.shadow(100, 170, 80, 8);
    a.add(`<path d="M100 50 Q104 34 118 30" stroke="#5DB253" stroke-width="6" fill="none" stroke-linecap="round"/>
      <path d="M118 36 q16 -8 20 6 q-12 6 -20 -6Z" fill="#7DBE6A"/>
      <ellipse cx="100" cy="104" rx="70" ry="56" fill="${a.rg('#FFC27A', '#F2802F')}"/>
      <path d="M70 52 Q52 104 70 158 M130 52 Q148 104 130 158 M100 48 L100 160" stroke="#E36A1F" stroke-width="3" fill="none" opacity=".55"/>
      <path d="M80 118 L80 92 Q80 76 100 76 Q120 76 120 92 L120 118Z" fill="#FFE59A"/><path d="M100 76 L100 118 M80 98 L120 98" stroke="#F2A92B" stroke-width="3"/>
      <path d="M36 104 q-16 -6 -14 -22 M164 104 q16 -6 14 -22" stroke="#7DBE6A" stroke-width="4" fill="none" stroke-linecap="round"/>
      ${wheel(54, 158, 15)}${wheel(146, 158, 15)}`);
  },
  magiclamp: (a) => {
    a.shadow(100, 160, 66, 8);
    a.add(`<path d="M60 52 q-8 -14 6 -20 q4 -14 20 -8 q12 -10 22 2 q14 -2 12 14" fill="#E6DFF7" opacity=".9"/>
      <path d="M66 58 l3 -7 l3 7 l7 3 l-7 3 l-3 7 l-3 -7 l-7 -3Z" fill="#FFE59A"/>
      <path d="M60 108 Q52 80 82 72 Q86 70 82 66" stroke="#E2A12B" stroke-width="6" fill="none" stroke-linecap="round"/>
      <path d="M44 120 Q60 98 100 98 Q140 98 156 120 Q150 146 100 148 Q50 146 44 120Z" fill="${a.lg('#FFE08A', '#D9902B')}"/>
      <path d="M150 118 Q172 106 186 88 L190 96 Q176 120 152 132Z" fill="#E6A93A"/>
      <path d="M86 98 Q86 82 100 80 Q114 82 114 98Z" fill="#F2B940"/><circle cx="100" cy="76" r="6" fill="#F7C95A"/>
      <path d="M74 156 L126 156 L118 146 L82 146Z" fill="#D9902B"/>`);
    a.shine(76, 112, 16, 5, -10, 0.6);
  },
};

// ---------- avatars ----------
const SKIN = ['#FFE3CC', '#F7CFAE', '#E8B48C', '#C98E66'];
function avatar({ skin = SKIN[0], hair = '#5A3A2A', style = 'short', top = '#4A86E8', hat = null, hatColor = '#FF7A6B', adult = false }) {
  return art((a) => {
    const headR = adult ? 40 : 50, headY = adult ? 88 : 92;
    // body
    a.add(`<path d="M${adult ? 46 : 40} 200 Q${adult ? 46 : 40} 146 100 142 Q${adult ? 154 : 160} 146 ${adult ? 154 : 160} 200Z" fill="${a.rg(top, shade(top, -30), 0.4, 0.2)}"/>
      <path d="M80 146 Q100 162 120 146" stroke="${shade(top, -40)}" stroke-width="5" fill="none" stroke-linecap="round"/>`);
    if (!adult && !hat) a.add(`<path d="M66 150 Q60 172 72 186 M134 150 Q140 172 128 186" stroke="${shade(top, -25)}" stroke-width="4" fill="none" opacity=".6"/>`);
    // back hair
    if (style === 'bob' || style === 'pigtails' || style === 'long') a.add(`<path d="M${100 - headR - 6} ${headY + 4} Q${100 - headR - 8} ${headY + headR + 14} ${100 - headR + 16} ${headY + headR + 8} L${100 + headR - 16} ${headY + headR + 8} Q${100 + headR + 8} ${headY + headR + 14} ${100 + headR + 6} ${headY + 4}Z" fill="${hair}"/>`);
    if (style === 'pigtails') a.add(`<circle cx="${100 - headR - 8}" cy="${headY + 12}" r="17" fill="${hair}"/><circle cx="${100 + headR + 8}" cy="${headY + 12}" r="17" fill="${hair}"/><circle cx="${100 - headR + 2}" cy="${headY - 2}" r="6" fill="#FF7A6B"/><circle cx="${100 + headR - 2}" cy="${headY - 2}" r="6" fill="#FF7A6B"/>`);
    if (style === 'bun') a.add(`<circle cx="100" cy="${headY - headR - 6}" r="16" fill="${hair}"/>`);
    // ears + head
    a.add(`<circle cx="${100 - headR + 2}" cy="${headY + 6}" r="9" fill="${shade(skin, -12)}"/><circle cx="${100 + headR - 2}" cy="${headY + 6}" r="9" fill="${shade(skin, -12)}"/>
      <circle cx="100" cy="${headY}" r="${headR}" fill="${a.rg(skin, shade(skin, -18), 0.4, 0.3)}"/>`);
    // front hair
    const hy = headY - headR;
    const fronts = {
      short: `<path d="M${100 - headR} ${headY} Q${100 - headR} ${hy - 4} 100 ${hy - 6} Q${100 + headR} ${hy - 4} ${100 + headR} ${headY} Q${100 + 20} ${hy + 18} 104 ${hy + 14} Q90 ${hy + 26} ${100 - headR} ${headY}Z" fill="${hair}"/>`,
      spiky: `<path d="M${100 - headR} ${headY - 2} L${100 - headR + 4} ${hy + 4} L${82} ${hy - 12} L92 ${hy + 2} L104 ${hy - 16} L110 ${hy + 2} L126 ${hy - 10} L${100 + headR - 8} ${hy + 10} L${100 + headR} ${headY - 2} Q100 ${hy + 22} ${100 - headR} ${headY - 2}Z" fill="${hair}"/>`,
      bob: `<path d="M${100 - headR - 2} ${headY + 10} Q${100 - headR} ${hy - 6} 100 ${hy - 6} Q${100 + headR} ${hy - 6} ${100 + headR + 2} ${headY + 10} L${100 + headR - 10} ${headY - 8} Q100 ${hy + 26} ${100 - headR + 10} ${headY - 8}Z" fill="${hair}"/>`,
      pigtails: `<path d="M${100 - headR} ${headY} Q${100 - headR} ${hy - 4} 100 ${hy - 6} Q${100 + headR} ${hy - 4} ${100 + headR} ${headY} Q120 ${hy + 16} 100 ${hy + 20} Q80 ${hy + 16} ${100 - headR} ${headY}Z" fill="${hair}"/>`,
      curly: [...Array(7)].map((_, i) => { const t = Math.PI + (i / 6) * Math.PI; return `<circle cx="${100 + Math.cos(t) * (headR - 4)}" cy="${headY - 6 + Math.sin(t) * (headR - 2)}" r="16" fill="${hair}"/>`; }).join('') + `<circle cx="100" cy="${hy + 8}" r="18" fill="${hair}"/>`,
      bun: `<path d="M${100 - headR} ${headY} Q${100 - headR} ${hy - 4} 100 ${hy - 4} Q${100 + headR} ${hy - 4} ${100 + headR} ${headY} Q${100 + 26} ${hy + 14} 100 ${hy + 12} Q${100 - 26} ${hy + 14} ${100 - headR} ${headY}Z" fill="${hair}"/>`,
    };
    a.add(fronts[style] || fronts.short);
    if (hat === 'beanie') a.add(`<path d="M${100 - headR - 4} ${headY - 8} Q${100 - headR} ${hy - 20} 100 ${hy - 22} Q${100 + headR} ${hy - 20} ${100 + headR + 4} ${headY - 8}Z" fill="${a.rg(hatColor, shade(hatColor, -30))}"/><rect x="${100 - headR - 6}" y="${headY - 16}" width="${headR * 2 + 12}" height="16" rx="8" fill="${shade(hatColor, -20)}"/><circle cx="100" cy="${hy - 24}" r="11" fill="#FFF9EE"/>`);
    if (hat === 'cap') a.add(`<path d="M${100 - headR + 2} ${headY - 12} Q${100 - headR + 4} ${hy - 10} 100 ${hy - 12} Q${100 + headR - 4} ${hy - 10} ${100 + headR - 2} ${headY - 12}Z" fill="${a.rg(hatColor, shade(hatColor, -30))}"/><path d="M${100 + 6} ${headY - 14} Q${100 + headR + 30} ${headY - 18} ${100 + headR + 30} ${headY - 6} Q${100 + headR} ${headY - 2} ${100 + 6} ${headY - 8}Z" fill="${shade(hatColor, -20)}"/><circle cx="100" cy="${hy - 10}" r="5" fill="${shade(hatColor, -30)}"/>`);
    if (hat === 'ears') a.add(`<circle cx="${100 - headR + 10}" cy="${hy + 2}" r="14" fill="${hatColor}"/><circle cx="${100 + headR - 10}" cy="${hy + 2}" r="14" fill="${hatColor}"/><circle cx="${100 - headR + 10}" cy="${hy + 2}" r="7" fill="#FFB7C5"/><circle cx="${100 + headR - 10}" cy="${hy + 2}" r="7" fill="#FFB7C5"/>`);
    // face
    const fy = headY + (adult ? 4 : 8), s = adult ? 0.95 : 1.25;
    a.add(`<ellipse cx="${100 - 16 * s - 8}" cy="${fy + 10 * s}" rx="${8 * s}" ry="${5 * s}" fill="#FF8FA0" opacity=".6"/><ellipse cx="${100 + 16 * s + 8}" cy="${fy + 10 * s}" rx="${8 * s}" ry="${5 * s}" fill="#FF8FA0" opacity=".6"/>
      <ellipse cx="${100 - 14 * s}" cy="${fy}" rx="${6 * s}" ry="${7.5 * s}" fill="${INK}"/><ellipse cx="${100 + 14 * s}" cy="${fy}" rx="${6 * s}" ry="${7.5 * s}" fill="${INK}"/>
      <circle cx="${100 - 12 * s}" cy="${fy - 3 * s}" r="${2.6 * s}" fill="#fff"/><circle cx="${100 + 16 * s}" cy="${fy - 3 * s}" r="${2.6 * s}" fill="#fff"/>
      <circle cx="${100 - 16 * s}" cy="${fy + 3 * s}" r="${1.2 * s}" fill="#fff" opacity=".8"/><circle cx="${100 + 12 * s}" cy="${fy + 3 * s}" r="${1.2 * s}" fill="#fff" opacity=".8"/>
      <path d="M${100 - 7 * s} ${fy + 12 * s} Q100 ${fy + 19 * s} ${100 + 7 * s} ${fy + 12 * s}" stroke="${INK}" stroke-width="${2.6 * s}" fill="none" stroke-linecap="round"/>`);
    if (adult) a.add(`<g fill="none" stroke="${INK}" stroke-width="3"><circle cx="${100 - 14 * s}" cy="${fy}" r="12"/><circle cx="${100 + 14 * s}" cy="${fy}" r="12"/><path d="M${100 - 3} ${fy} h6"/></g>`);
  });
}
function shade(hex, amt) {
  const n = parseInt(hex.slice(1), 16);
  const c = (v) => Math.max(0, Math.min(255, v + amt));
  return '#' + [c(n >> 16), c((n >> 8) & 255), c(n & 255)].map((v) => v.toString(16).padStart(2, '0')).join('');
}
const avatars = {
  sunny: avatar({ skin: SKIN[0], hair: '#5A3A2A', style: 'spiky', top: '#4A86E8' }),
  berry: avatar({ skin: SKIN[1], hair: '#3A2E3F', style: 'pigtails', top: '#E86AA6' }),
  mint: avatar({ skin: SKIN[0], hair: '#2E2A3A', style: 'short', top: '#7FD9C4', hat: 'cap', hatColor: '#FF9A3C' }),
  cocoa: avatar({ skin: SKIN[2], hair: '#2E2A3A', style: 'curly', top: '#FFC94A' }),
  plum: avatar({ skin: SKIN[1], hair: '#6E4A2C', style: 'bob', top: '#B79CF2', hat: 'ears', hatColor: '#FFF9EE' }),
  peach: avatar({ skin: SKIN[3], hair: '#2E2A3A', style: 'short', top: '#FF7A6B', hat: 'beanie', hatColor: '#7DBE6A' }),
  grownup: avatar({ skin: SKIN[1], hair: '#5A3A2A', style: 'bun', top: '#9FC7B8', adult: true }),
};

// ---------- mascot 小栗 (original hedgehog with a red scarf) ----------
const mascot = art((a) => {
  let spikes = 'M24 140 ';
  for (let i = 0; i <= 18; i++) { const t = Math.PI * 0.88 + (i / 18) * Math.PI * 1.24; const r = i % 2 ? 84 : 66; spikes += `L${(100 + Math.cos(t) * r).toFixed(1)} ${(122 + Math.sin(t) * r).toFixed(1)} `; }
  a.add(`<path d="${spikes}Z" fill="${a.rg('#C99A6E', '#7A5232')}"/>
    <path d="M58 168 q-4 14 10 14 M142 168 q4 14 -10 14" stroke="#E7C29A" stroke-width="12" stroke-linecap="round" fill="none"/>
    <ellipse cx="100" cy="128" rx="46" ry="42" fill="${a.rg('#FFF3E2', '#F2D2AE', 0.45, 0.35)}"/>
    <ellipse cx="100" cy="136" rx="6" ry="4.5" fill="${INK}"/>
    <path d="M70 92 Q100 76 130 92 Q100 86 70 92Z" fill="#9B6E48"/>`);
  a.face(100, 124, 1.1);
  a.add(`<path d="M52 150 Q100 176 148 150 L150 162 Q100 190 50 162Z" fill="${a.lg('#FF6B5E', '#D93A2E')}"/>
    <path d="M124 164 L136 196 L150 190 L140 160Z" fill="#E8483B"/><path d="M128 178 h14 M131 186 h14" stroke="#fff" stroke-width="2" opacity=".6"/>
    <path d="M60 156 q10 6 20 6 M96 168 q12 0 22 -4" stroke="#fff" stroke-width="2.5" fill="none" opacity=".5" stroke-linecap="round"/>`);
});

// ---------- scenes on the hills ----------
const scenes = {
  dimsum: art((a) => {
    a.add(`<rect x="40" y="90" width="120" height="60" rx="10" fill="#E9A65C"/><path d="M30 92 L100 50 L170 92Z" fill="#FF7A6B"/>
      <path d="M30 92 q10 10 20 0 t20 0 t20 0 t20 0 t20 0 t20 0 t20 0" fill="#fff"/>
      <rect x="56" y="118" width="88" height="10" rx="5" fill="#C98A3E"/>`);
    for (const [x, y] of [[74, 104], [100, 96], [126, 104]]) a.add(`<ellipse cx="${x}" cy="${y + 10}" rx="16" ry="8" fill="#D9A25F"/><ellipse cx="${x}" cy="${y + 4}" rx="16" ry="7" fill="#F3D9A4"/>`);
    steam(a, 100, 44);
  }),
  world: art((a) => {
    a.add(`<path d="M40 110 L170 70 L110 130 L96 112Z" fill="#fff"/><path d="M96 112 L170 70 L104 104Z" fill="#DCE7F7"/>
      <path d="M40 110 Q20 140 40 160 Q70 180 90 150" stroke="#fff" stroke-width="3" stroke-dasharray="6 8" fill="none" opacity=".9"/>`);
  }),
  rescue: art((a) => {
    const houses = [[20, '#FFB38A'], [62, '#9CC4F5'], [104, '#FFE59A'], [146, '#B79CF2']];
    for (const [x, c] of houses) a.add(`<rect x="${x}" y="110" width="36" height="40" rx="4" fill="${c}"/><path d="M${x - 4} 112 L${x + 18} 88 L${x + 40} 112Z" fill="#FF7A6B"/><rect x="${x + 13}" y="128" width="10" height="22" rx="3" fill="#fff" opacity=".8"/>`);
  }),
  forest: art((a) => {
    a.add(`<rect x="88" y="100" width="24" height="70" rx="8" fill="#9C6B45"/>
      <circle cx="100" cy="76" r="50" fill="${a.rg('#A8D98A', '#5DA552')}"/><circle cx="66" cy="96" r="30" fill="#6FB862"/><circle cx="134" cy="96" r="30" fill="#6FB862"/>
      <circle cx="80" cy="66" r="5" fill="#FF7A6B"/><circle cx="118" cy="58" r="5" fill="#FF7A6B"/><circle cx="128" cy="92" r="5" fill="#FF7A6B"/>`);
  }),
  fairytales: art((a) => {
    a.add(`<path d="M100 196 Q80 170 110 160 Q140 150 104 136" stroke="#F3E3C0" stroke-width="12" fill="none" stroke-linecap="round"/>
      <rect x="64" y="96" width="76" height="46" rx="6" fill="#FFF3D6"/><path d="M56 100 Q102 50 148 100Z" fill="#B79CF2"/>
      <rect x="94" y="114" width="16" height="28" rx="8" fill="#C98A55"/><rect x="72" y="108" width="14" height="14" rx="3" fill="#9CC4F5"/><rect x="118" y="108" width="14" height="14" rx="3" fill="#9CC4F5"/>
      <rect x="120" y="62" width="10" height="22" fill="#C98A55"/>`);
    cloud(a, 140, 50, 0.6, 0.9);
  }),
};

// ---------- app icon ----------
const icon = art((a) => {
  a.add(`<rect width="200" height="200" fill="${a.lg('#2F5FD0', '#9CC4F5')}"/>
    <path d="M0 160 Q60 130 120 150 Q170 166 200 150 L200 200 L0 200Z" fill="#7DBE6A"/>`);
  cloud(a, 40, 40, 1.4); cloud(a, 168, 30, 1);
  a.add(`<g transform="rotate(-10 72 104)"><rect x="34" y="58" width="76" height="92" rx="16" fill="#FF7A6B"/><circle cx="72" cy="104" r="20" fill="#fff"/><path d="M72 92 l4 8 l9 1 l-7 6 l2 9 l-8 -5 l-8 5 l2 -9 l-7 -6 l9 -1Z" fill="#FFC94A"/></g>
    <g transform="rotate(10 130 104)"><rect x="92" y="58" width="76" height="92" rx="16" fill="#FFF9EE"/><circle cx="130" cy="104" r="20" fill="#FFC94A"/>
    <ellipse cx="122" cy="100" rx="3" ry="4" fill="${INK}"/><ellipse cx="138" cy="100" rx="3" ry="4" fill="${INK}"/><path d="M124 110 q6 5 12 0" stroke="${INK}" stroke-width="2.5" fill="none" stroke-linecap="round"/></g>`);
});

// ---------- write ----------
function out(rel, content) {
  const p = join(ROOT, rel);
  mkdirSync(dirname(p), { recursive: true });
  writeFileSync(p, content);
}
const packs = { dimsum, world, rescue, forest, fairytales };
let count = 0;
for (const [pack, items] of Object.entries(packs)) {
  for (const [name, fn] of Object.entries(items)) { out(`art/${pack}/${name}.svg`, art(fn)); count++; }
}
for (const [name, s] of Object.entries(avatars)) { out(`art/avatars/${name}.svg`, s); count++; }
out('art/mascot/xiaoli.svg', mascot);
for (const [name, s] of Object.entries(scenes)) { out(`art/scenes/${name}.svg`, s); count++; }
out('icons/icon.svg', icon);
console.log(`wrote ${count + 2} SVG files`);
