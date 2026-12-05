import { MathVisual, MathVisualBarItem } from '../types';

const W = 520;
const H = 250;

function esc(value: unknown): string {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function labelBadge(
  x: number,
  y: number,
  text: string,
  options?: { fill?: string; textFill?: string; fontSize?: number; anchor?: 'middle' | 'start' | 'end' }
): string {
  const clean = text.trim();
  if (!clean) return '';
  const fontSize = options?.fontSize ?? 13;
  const fill = options?.fill ?? '#FFFFFF';
  const textFill = options?.textFill ?? '#0F172A';
  const anchor = options?.anchor ?? 'middle';
  const padX = 8;
  const estWidth = Math.max(32, clean.length * (fontSize * 0.58) + padX * 2);
  const boxH = fontSize + 10;
  const boxX =
    anchor === 'middle' ? x - estWidth / 2 : anchor === 'end' ? x - estWidth : x;
  const boxY = y - boxH / 2;

  return `<g>
    <rect x="${boxX.toFixed(1)}" y="${boxY.toFixed(1)}" width="${estWidth.toFixed(1)}" height="${boxH}" rx="6" fill="${fill}" stroke="#CBD5E1" stroke-width="1"/>
    <text x="${x}" y="${y + fontSize * 0.34}" text-anchor="${anchor}" font-family="Plus Jakarta Sans, Inter, system-ui, sans-serif" font-size="${fontSize}" font-weight="700" fill="${textFill}">${esc(clean)}</text>
  </g>`;
}

function wrapSvg(inner: string, subtitle?: string): string {
  const captionText = subtitle?.trim()
    ? `<text x="20" y="24" font-family="Plus Jakarta Sans, Inter, system-ui, sans-serif" font-size="11.5" font-weight="700" fill="#475569" letter-spacing="0.02em">${esc(subtitle.trim())}</text>`
    : '';

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">
  <defs>
    <pattern id="mathGrid" width="20" height="20" patternUnits="userSpaceOnUse">
      <path d="M 20 0 L 0 0 0 20" fill="none" stroke="#E2E8F0" stroke-width="0.6" opacity="0.55"/>
    </pattern>
  </defs>
  <rect x="0" y="0" width="${W}" height="${H}" rx="12" fill="#F8FAFC"/>
  <rect x="0" y="0" width="${W}" height="${H}" rx="12" fill="url(#mathGrid)"/>
  <rect x="0.75" y="0.75" width="${W - 1.5}" height="${H - 1.5}" rx="11.5" fill="none" stroke="#CBD5E1" stroke-width="1.5"/>
  ${captionText}
  ${inner}
</svg>`;
}

function renderPersegi(v: MathVisual): string | null {
  if (!v.sisi && !v.caption) return null;
  const size = 128;
  const x = (W - size) / 2;
  const y = (H - size) / 2 + 6;
  const tickLen = 6;
  const mx = x + size / 2;
  const my = y + size / 2;

  const body = `
    <rect x="${x}" y="${y}" width="${size}" height="${size}" fill="#E0F2FE" fill-opacity="0.7" stroke="#0284C7" stroke-width="2.6"/>
    <polyline points="${x},${y + 14} ${x + 14},${y + 14} ${x + 14},${y}" fill="none" stroke="#0F172A" stroke-width="1.5"/>
    <polyline points="${x + size - 14},${y + size} ${x + size - 14},${y + size - 14} ${x + size},${y + size - 14}" fill="none" stroke="#0F172A" stroke-width="1.5"/>
    <line x1="${mx}" y1="${y - tickLen}" x2="${mx}" y2="${y + tickLen}" stroke="#0284C7" stroke-width="2"/>
    <line x1="${mx}" y1="${y + size - tickLen}" x2="${mx}" y2="${y + size + tickLen}" stroke="#0284C7" stroke-width="2"/>
    <line x1="${x - tickLen}" y1="${my}" x2="${x + tickLen}" y2="${my}" stroke="#0284C7" stroke-width="2"/>
    <line x1="${x + size - tickLen}" y1="${my}" x2="${x + size + tickLen}" y2="${my}" stroke="#0284C7" stroke-width="2"/>
    ${v.sisi ? labelBadge(mx, y + size + 24, `s = ${v.sisi}`) : ''}
    ${v.sisi ? labelBadge(x + size + 52, my, v.sisi) : ''}
  `;
  return wrapSvg(body, v.caption || 'Bangun Datar: Persegi');
}

function renderPersegiPanjang(v: MathVisual): string | null {
  if (!v.panjang && !v.lebar) return null;
  const rw = 230;
  const rh = 118;
  const x = (W - rw) / 2 - 12;
  const y = (H - rh) / 2 + 4;

  const body = `
    <rect x="${x}" y="${y}" width="${rw}" height="${rh}" fill="#E0F2FE" fill-opacity="0.7" stroke="#0284C7" stroke-width="2.6"/>
    <polyline points="${x},${y + 14} ${x + 14},${y + 14} ${x + 14},${y}" fill="none" stroke="#0F172A" stroke-width="1.5"/>
    <polyline points="${x + rw - 14},${y + rh} ${x + rw - 14},${y + rh - 14} ${x + rw},${y + rh - 14}" fill="none" stroke="#0F172A" stroke-width="1.5"/>
    ${v.panjang ? labelBadge(x + rw / 2, y + rh + 24, `p = ${v.panjang}`) : ''}
    ${v.lebar ? labelBadge(x + rw + 54, y + rh / 2, `l = ${v.lebar}`) : ''}
  `;
  return wrapSvg(body, v.caption || 'Bangun Datar: Persegi Panjang');
}

function renderSegitiga(v: MathVisual): string | null {
  const hasAngles = Boolean(v.sudutA || v.sudutB || v.sudutC);
  const hasSides = Boolean(v.alas || v.tinggi);
  if (!hasAngles && !hasSides) return null;

  if (v.rightAngle && !hasAngles) {
    const x0 = 165;
    const y0 = 195;
    const x1 = 355;
    const y1 = 195;
    const x2 = 165;
    const y2 = 65;

    const body = `
      <polygon points="${x0},${y0} ${x1},${y1} ${x2},${y2}" fill="#E0F2FE" fill-opacity="0.7" stroke="#0284C7" stroke-width="2.6" stroke-linejoin="round"/>
      <polyline points="${x0},${y0 - 16} ${x0 + 16},${y0 - 16} ${x0 + 16},${y0}" fill="none" stroke="#0F172A" stroke-width="1.6"/>
      ${v.alas ? labelBadge((x0 + x1) / 2, y0 + 22, `alas = ${v.alas}`) : ''}
      ${v.tinggi ? labelBadge(x0 - 58, (y0 + y2) / 2, `tinggi = ${v.tinggi}`) : ''}
      ${v.sisiMiringKanan ? labelBadge((x1 + x2) / 2 + 34, (y1 + y2) / 2 - 8, v.sisiMiringKanan) : ''}
    `;
    return wrapSvg(body, v.caption || 'Bangun Datar: Segitiga Siku-Siku');
  }

  const ax = 140;
  const ay = 195;
  const bx = 380;
  const by = 195;
  const cx = hasAngles ? 245 : 275;
  const cy = 62;

  const body = `
    <polygon points="${ax},${ay} ${bx},${by} ${cx},${cy}" fill="#E0F2FE" fill-opacity="0.7" stroke="#0284C7" stroke-width="2.6" stroke-linejoin="round"/>
    ${
      v.tinggi
        ? `<line x1="${cx}" y1="${cy}" x2="${cx}" y2="${ay}" stroke="#475569" stroke-width="1.8" stroke-dasharray="5 4"/>
           <polyline points="${cx},${ay - 12} ${cx + 12},${ay - 12} ${cx + 12},${ay}" fill="none" stroke="#475569" stroke-width="1.4"/>
           ${labelBadge(cx + 48, (cy + ay) / 2, `t = ${v.tinggi}`)}`
        : ''
    }
    ${v.alas ? labelBadge((ax + bx) / 2, ay + 24, `alas = ${v.alas}`) : ''}
    ${v.sisiMiringKiri ? labelBadge((ax + cx) / 2 - 36, (ay + cy) / 2, v.sisiMiringKiri) : ''}
    ${v.sisiMiringKanan ? labelBadge((bx + cx) / 2 + 38, (by + cy) / 2, v.sisiMiringKanan) : ''}
    ${v.sudutA ? labelBadge(ax + 34, ay - 20, v.sudutA, { fill: '#FEF3C7', textFill: '#92400E', fontSize: 12 }) : ''}
    ${v.sudutB ? labelBadge(bx - 36, by - 20, v.sudutB, { fill: '#FEF3C7', textFill: '#92400E', fontSize: 12 }) : ''}
    ${v.sudutC ? labelBadge(cx, cy + 32, v.sudutC, { fill: '#DBEAFE', textFill: '#1E40AF', fontSize: 12 }) : ''}
  `;
  return wrapSvg(body, v.caption || 'Bangun Datar: Segitiga');
}

function renderJajarGenjang(v: MathVisual): string | null {
  if (!v.alas && !v.tinggi) return null;
  const x0 = 135;
  const y0 = 192;
  const baseW = 200;
  const skew = 55;
  const topY = 74;

  const body = `
    <polygon points="${x0},${y0} ${x0 + baseW},${y0} ${x0 + baseW + skew},${topY} ${x0 + skew},${topY}" fill="#E0F2FE" fill-opacity="0.7" stroke="#0284C7" stroke-width="2.6" stroke-linejoin="round"/>
    <line x1="${x0 + skew}" y1="${topY}" x2="${x0 + skew}" y2="${y0}" stroke="#475569" stroke-width="1.8" stroke-dasharray="5 4"/>
    <polyline points="${x0 + skew},${y0 - 12} ${x0 + skew + 12},${y0 - 12} ${x0 + skew + 12},${y0}" fill="none" stroke="#475569" stroke-width="1.4"/>
    ${v.alas ? labelBadge(x0 + baseW / 2, y0 + 23, `alas = ${v.alas}`) : ''}
    ${v.tinggi ? labelBadge(x0 + skew + 44, (topY + y0) / 2, `t = ${v.tinggi}`) : ''}
    ${v.sisiMiringKanan ? labelBadge(x0 + baseW + skew / 2 + 40, (topY + y0) / 2, v.sisiMiringKanan) : ''}
  `;
  return wrapSvg(body, v.caption || 'Bangun Datar: Jajar Genjang');
}

function renderTrapesium(v: MathVisual): string | null {
  if (!v.alasAtas && !v.alasBawah && !v.tinggi) return null;
  const bottomW = 240;
  const topW = 148;
  const bx0 = (W - bottomW) / 2;
  const bx1 = bx0 + bottomW;
  const tx0 = (W - topW) / 2;
  const tx1 = tx0 + topW;
  const bottomY = 194;
  const topY = 78;

  const body = `
    <polygon points="${bx0},${bottomY} ${bx1},${bottomY} ${tx1},${topY} ${tx0},${topY}" fill="#E0F2FE" fill-opacity="0.7" stroke="#0284C7" stroke-width="2.6" stroke-linejoin="round"/>
    ${
      v.tinggi
        ? `<line x1="${tx0}" y1="${topY}" x2="${tx0}" y2="${bottomY}" stroke="#475569" stroke-width="1.8" stroke-dasharray="5 4"/>
           <polyline points="${tx0},${bottomY - 12} ${tx0 + 12},${bottomY - 12} ${tx0 + 12},${bottomY}" fill="none" stroke="#475569" stroke-width="1.4"/>
           ${labelBadge(tx0 + 40, (topY + bottomY) / 2, `t = ${v.tinggi}`)}`
        : ''
    }
    ${v.alasAtas ? labelBadge(W / 2, topY - 18, v.alasAtas) : ''}
    ${v.alasBawah ? labelBadge(W / 2, bottomY + 23, v.alasBawah) : ''}
    ${v.sisiMiringKiri ? labelBadge((bx0 + tx0) / 2 - 34, (topY + bottomY) / 2, v.sisiMiringKiri) : ''}
    ${v.sisiMiringKanan ? labelBadge((bx1 + tx1) / 2 + 34, (topY + bottomY) / 2, v.sisiMiringKanan) : ''}
  `;
  return wrapSvg(body, v.caption || 'Bangun Datar: Trapesium');
}

function renderKiteOrRhombus(v: MathVisual, isRhombus: boolean): string | null {
  if (!v.diagonal1 && !v.diagonal2 && !v.sisi) return null;
  const cx = W / 2;
  const topY = 48;
  const midY = isRhombus ? 132 : 108;
  const botY = 216;
  const halfW = 104;

  const body = `
    <polygon points="${cx},${topY} ${cx + halfW},${midY} ${cx},${botY} ${cx - halfW},${midY}" fill="#E0F2FE" fill-opacity="0.7" stroke="#0284C7" stroke-width="2.6" stroke-linejoin="round"/>
    <line x1="${cx}" y1="${topY}" x2="${cx}" y2="${botY}" stroke="#475569" stroke-width="1.6" stroke-dasharray="5 4"/>
    <line x1="${cx - halfW}" y1="${midY}" x2="${cx + halfW}" y2="${midY}" stroke="#475569" stroke-width="1.6" stroke-dasharray="5 4"/>
    <polyline points="${cx},${midY - 11} ${cx + 11},${midY - 11} ${cx + 11},${midY}" fill="none" stroke="#475569" stroke-width="1.3"/>
    ${v.diagonal1 ? labelBadge(cx + 58, topY + 28, `d1 = ${v.diagonal1}`) : ''}
    ${v.diagonal2 ? labelBadge(cx - halfW - 52, midY, `d2 = ${v.diagonal2}`) : ''}
    ${v.sisi ? labelBadge(cx + halfW / 2 + 36, (midY + botY) / 2 + 8, `s = ${v.sisi}`) : ''}
  `;
  return wrapSvg(
    body,
    v.caption || (isRhombus ? 'Bangun Datar: Belah Ketupat' : 'Bangun Datar: Layang-Layang')
  );
}

function renderKubus(v: MathVisual): string | null {
  const s = 104;
  const dx = 40;
  const dy = -32;
  const x = (W - s - dx) / 2;
  const y = 92;

  const body = `
    <!-- Hidden edges -->
    <line x1="${x}" y1="${y + s}" x2="${x + dx}" y2="${y + s + dy}" stroke="#64748B" stroke-width="1.6" stroke-dasharray="5 4"/>
    <line x1="${x + dx}" y1="${y + s + dy}" x2="${x + dx}" y2="${y + dy}" stroke="#64748B" stroke-width="1.6" stroke-dasharray="5 4"/>
    <line x1="${x + dx}" y1="${y + s + dy}" x2="${x + s + dx}" y2="${y + s + dy}" stroke="#64748B" stroke-width="1.6" stroke-dasharray="5 4"/>
    <!-- Visible faces -->
    <polygon points="${x},${y} ${x + s},${y} ${x + s + dx},${y + dy} ${x + dx},${y + dy}" fill="#BAE6FD" fill-opacity="0.55" stroke="#0284C7" stroke-width="2.4" stroke-linejoin="round"/>
    <polygon points="${x + s},${y} ${x + s + dx},${y + dy} ${x + s + dx},${y + s + dy} ${x + s},${y + s}" fill="#7DD3FC" fill-opacity="0.45" stroke="#0284C7" stroke-width="2.4" stroke-linejoin="round"/>
    <rect x="${x}" y="${y}" width="${s}" height="${s}" fill="#E0F2FE" fill-opacity="0.65" stroke="#0284C7" stroke-width="2.5"/>
    ${v.sisi ? labelBadge(x + s / 2, y + s + 24, `s = ${v.sisi}`) : ''}
  `;
  return wrapSvg(body, v.caption || 'Bangun Ruang: Kubus');
}

function renderBalok(v: MathVisual): string | null {
  if (!v.panjang && !v.lebar && !v.tinggi) return null;
  const bw = 170;
  const bh = 95;
  const dx = 46;
  const dy = -34;
  const x = (W - bw - dx) / 2 - 10;
  const y = 96;

  const body = `
    <line x1="${x}" y1="${y + bh}" x2="${x + dx}" y2="${y + bh + dy}" stroke="#64748B" stroke-width="1.6" stroke-dasharray="5 4"/>
    <line x1="${x + dx}" y1="${y + bh + dy}" x2="${x + dx}" y2="${y + dy}" stroke="#64748B" stroke-width="1.6" stroke-dasharray="5 4"/>
    <line x1="${x + dx}" y1="${y + bh + dy}" x2="${x + bw + dx}" y2="${y + bh + dy}" stroke="#64748B" stroke-width="1.6" stroke-dasharray="5 4"/>
    <polygon points="${x},${y} ${x + bw},${y} ${x + bw + dx},${y + dy} ${x + dx},${y + dy}" fill="#BAE6FD" fill-opacity="0.55" stroke="#0284C7" stroke-width="2.4" stroke-linejoin="round"/>
    <polygon points="${x + bw},${y} ${x + bw + dx},${y + dy} ${x + bw + dx},${y + bh + dy} ${x + bw},${y + bh}" fill="#7DD3FC" fill-opacity="0.45" stroke="#0284C7" stroke-width="2.4" stroke-linejoin="round"/>
    <rect x="${x}" y="${y}" width="${bw}" height="${bh}" fill="#E0F2FE" fill-opacity="0.65" stroke="#0284C7" stroke-width="2.5"/>
    ${v.panjang ? labelBadge(x + bw / 2, y + bh + 23, `p = ${v.panjang}`) : ''}
    ${v.lebar ? labelBadge(x + bw + dx / 2 + 44, y + bh + dy / 2 + 12, `l = ${v.lebar}`) : ''}
    ${v.tinggi ? labelBadge(x - 48, y + bh / 2, `t = ${v.tinggi}`) : ''}
  `;
  return wrapSvg(body, v.caption || 'Bangun Ruang: Balok');
}

function renderJaringKubus(v: MathVisual): string {
  const cell = 42;
  const startX = (W - cell * 4) / 2;
  const startY = 58;
  const coords = [
    [1, 0],
    [0, 1],
    [1, 1],
    [2, 1],
    [3, 1],
    [1, 2],
  ];
  const cells = coords
    .map(
      ([cx, cy]) =>
        `<rect x="${startX + cx * cell}" y="${startY + cy * cell}" width="${cell}" height="${cell}" fill="#E0F2FE" stroke="#0284C7" stroke-width="2.2"/>`
    )
    .join('');

  return wrapSvg(cells, v.caption || 'Jaring-Jaring Kubus');
}

function renderPecahan(v: MathVisual): string | null {
  const den = Math.round(Number(v.denominator) || 0);
  const num = Math.round(Number(v.numerator) ?? 0);
  if (den < 2 || den > 16 || num < 0 || num > den) return null;

  if (v.fractionStyle === 'batang' || den > 12) {
    const barW = Math.min(380, den * 38);
    const barH = 64;
    const x0 = (W - barW) / 2;
    const y0 = (H - barH) / 2 + 8;
    const segW = barW / den;

    const rects = Array.from({ length: den }, (_, i) => {
      const filled = i < num;
      return `<rect x="${(x0 + i * segW).toFixed(2)}" y="${y0}" width="${segW.toFixed(2)}" height="${barH}" fill="${filled ? '#0284C7' : '#FFFFFF'}" fill-opacity="${filled ? '0.85' : '1'}" stroke="#0F172A" stroke-width="2"/>`;
    }).join('');

    return wrapSvg(rects, v.caption || 'Model Pecahan (Bagian Diarsir)');
  }

  const cx = W / 2;
  const cy = H / 2 + 10;
  const r = 78;
  const slices = Array.from({ length: den }, (_, i) => {
    const startAngle = -Math.PI / 2 + (i * 2 * Math.PI) / den;
    const endAngle = -Math.PI / 2 + ((i + 1) * 2 * Math.PI) / den;
    const x1 = cx + r * Math.cos(startAngle);
    const y1 = cy + r * Math.sin(startAngle);
    const x2 = cx + r * Math.cos(endAngle);
    const y2 = cy + r * Math.sin(endAngle);
    const largeArc = endAngle - startAngle > Math.PI ? 1 : 0;
    const filled = i < num;

    return `<path d="M ${cx} ${cy} L ${x1.toFixed(2)} ${y1.toFixed(2)} A ${r} ${r} 0 ${largeArc} 1 ${x2.toFixed(2)} ${y2.toFixed(2)} Z" fill="${filled ? '#0284C7' : '#FFFFFF'}" fill-opacity="${filled ? '0.82' : '1'}" stroke="#0F172A" stroke-width="2" stroke-linejoin="round"/>`;
  }).join('');

  return wrapSvg(slices, v.caption || 'Model Pecahan (Bagian Diarsir)');
}

function drawClockFace(cx: number, cy: number, r: number, hour: number, minute: number, bottomLabel?: string): string {
  const ticks = Array.from({ length: 12 }, (_, i) => {
    const num = i + 1;
    const ang = -Math.PI / 2 + (num * Math.PI) / 6;
    const tx = cx + (r - 17) * Math.cos(ang);
    const ty = cy + (r - 17) * Math.sin(ang) + 4;
    const x1 = cx + (r - 6) * Math.cos(ang);
    const y1 = cy + (r - 6) * Math.sin(ang);
    const x2 = cx + (r - 1) * Math.cos(ang);
    const y2 = cy + (r - 1) * Math.sin(ang);
    return `
      <line x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}" stroke="#64748B" stroke-width="1.5"/>
      <text x="${tx.toFixed(1)}" y="${ty.toFixed(1)}" text-anchor="middle" font-family="Plus Jakarta Sans, system-ui, sans-serif" font-size="11" font-weight="700" fill="#334155">${num}</text>
    `;
  }).join('');

  const hAngle = -Math.PI / 2 + (((hour % 12) + minute / 60) * Math.PI) / 6;
  const mAngle = -Math.PI / 2 + (minute * Math.PI) / 30;
  const hx = cx + r * 0.48 * Math.cos(hAngle);
  const hy = cy + r * 0.48 * Math.sin(hAngle);
  const mx = cx + r * 0.72 * Math.cos(mAngle);
  const my = cy + r * 0.72 * Math.sin(mAngle);

  return `<g>
    <circle cx="${cx}" cy="${cy}" r="${r}" fill="#FFFFFF" stroke="#0F172A" stroke-width="2.6"/>
    ${ticks}
    <line x1="${cx}" y1="${cy}" x2="${hx.toFixed(1)}" y2="${hy.toFixed(1)}" stroke="#0F172A" stroke-width="4" stroke-linecap="round"/>
    <line x1="${cx}" y1="${cy}" x2="${mx.toFixed(1)}" y2="${my.toFixed(1)}" stroke="#0284C7" stroke-width="2.6" stroke-linecap="round"/>
    <circle cx="${cx}" cy="${cy}" r="4.5" fill="#0F172A"/>
    ${bottomLabel ? labelBadge(cx, cy + r + 20, bottomLabel, { fontSize: 12 }) : ''}
  </g>`;
}

function renderJam(v: MathVisual): string | null {
  if (typeof v.hour !== 'number' || !Number.isFinite(v.hour)) return null;
  const h1 = Math.max(1, Math.min(12, Math.round(v.hour)));
  const m1 = Math.max(0, Math.min(59, Math.round(Number(v.minute) || 0)));

  const hasSecondClock = typeof v.endHour === 'number' && Number.isFinite(v.endHour);
  if (hasSecondClock) {
    const h2 = Math.max(1, Math.min(12, Math.round(v.endHour!)));
    const m2 = Math.max(0, Math.min(59, Math.round(Number(v.endMinute) || 0)));
    const body = `
      ${drawClockFace(155, 125, 74, h1, m1, 'Mulai')}
      <path d="M 244 125 L 274 125 M 266 118 L 275 125 L 266 132" fill="none" stroke="#0284C7" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>
      ${drawClockFace(365, 125, 74, h2, m2, 'Selesai')}
    `;
    return wrapSvg(body, v.caption || 'Perbandingan Waktu pada Jam');
  }

  const body = drawClockFace(W / 2, H / 2 + 8, 84, h1, m1);
  return wrapSvg(body, v.caption || 'Posisi Jarum Jam');
}

function renderDiagramBatang(v: MathVisual): string | null {
  const items: MathVisualBarItem[] = Array.isArray(v.bars)
    ? v.bars.filter(
        (b) => b && typeof b.label === 'string' && typeof b.value === 'number' && Number.isFinite(b.value) && b.value >= 0
      )
    : [];
  if (items.length < 2) return null;

  const trimmed = items.slice(0, 7);
  const maxVal = Math.max(1, ...trimmed.map((b) => b.value));
  const chartLeft = 56;
  const chartRight = W - 36;
  const chartTop = 52;
  const chartBottom = 204;
  const chartW = chartRight - chartLeft;
  const chartH = chartBottom - chartTop;
  const slotW = chartW / trimmed.length;
  const barW = Math.min(48, slotW * 0.56);

  const gridLines = [0.25, 0.5, 0.75, 1]
    .map((frac) => {
      const gy = chartBottom - chartH * frac;
      return `<line x1="${chartLeft}" y1="${gy.toFixed(1)}" x2="${chartRight}" y2="${gy.toFixed(1)}" stroke="#CBD5E1" stroke-width="1" stroke-dasharray="3 3"/>`;
    })
    .join('');

  const barsSvg = trimmed
    .map((item, idx) => {
      const bh = Math.max(6, (item.value / maxVal) * (chartH - 12));
      const bx = chartLeft + idx * slotW + (slotW - barW) / 2;
      const by = chartBottom - bh;
      const shortLabel = item.label.trim().slice(0, 14);
      return `<g>
        <rect x="${bx.toFixed(1)}" y="${by.toFixed(1)}" width="${barW.toFixed(1)}" height="${bh.toFixed(1)}" rx="5" fill="#0284C7" fill-opacity="0.88"/>
        <text x="${(bx + barW / 2).toFixed(1)}" y="${(by - 6).toFixed(1)}" text-anchor="middle" font-family="Plus Jakarta Sans, system-ui, sans-serif" font-size="12" font-weight="700" fill="#0F172A">${esc(item.value)}</text>
        <text x="${(bx + barW / 2).toFixed(1)}" y="${chartBottom + 18}" text-anchor="middle" font-family="Plus Jakarta Sans, system-ui, sans-serif" font-size="11.5" font-weight="600" fill="#334155">${esc(shortLabel)}</text>
      </g>`;
    })
    .join('');

  const body = `
    ${gridLines}
    <line x1="${chartLeft}" y1="${chartTop}" x2="${chartLeft}" y2="${chartBottom}" stroke="#64748B" stroke-width="1.8"/>
    <line x1="${chartLeft}" y1="${chartBottom}" x2="${chartRight}" y2="${chartBottom}" stroke="#0F172A" stroke-width="2"/>
    ${barsSvg}
    ${v.unit ? `<text x="${chartLeft - 8}" y="${chartTop - 8}" text-anchor="end" font-family="Plus Jakarta Sans, system-ui, sans-serif" font-size="10.5" font-weight="600" fill="#64748B">${esc(v.unit)}</text>` : ''}
  `;
  return wrapSvg(body, v.caption || 'Diagram Data');
}

function renderRuteJarak(v: MathVisual): string | null {
  if (!v.distanceLabel && !v.subLabel) return null;
  const x1 = 105;
  const x2 = 415;
  const y = 128;
  const origin = v.originLabel?.trim() || 'Titik A';
  const dest = v.destLabel?.trim() || 'Titik B';

  const body = `
    <line x1="${x1}" y1="${y}" x2="${x2}" y2="${y}" stroke="#0284C7" stroke-width="3.5" stroke-dasharray="8 6"/>
    <circle cx="${x1}" cy="${y}" r="11" fill="#0284C7" stroke="#FFFFFF" stroke-width="3"/>
    <circle cx="${x2}" cy="${y}" r="11" fill="#059669" stroke="#FFFFFF" stroke-width="3"/>
    ${labelBadge(x1, y + 32, origin, { fontSize: 12 })}
    ${labelBadge(x2, y + 32, dest, { fontSize: 12 })}
    ${v.distanceLabel ? labelBadge(W / 2, y - 30, v.distanceLabel, { fill: '#E0F2FE', textFill: '#0369A1', fontSize: 13.5 }) : ''}
    ${v.subLabel ? labelBadge(W / 2, y + 66, v.subLabel, { fill: '#FFFFFF', textFill: '#334155', fontSize: 12.5 }) : ''}
  `;
  return wrapSvg(body, v.caption || 'Ilustrasi Jarak & Rute');
}

function renderDebitTabung(v: MathVisual): string | null {
  if (!v.volumeLabel && !v.timeLabel) return null;
  const tx = 185;
  const ty = 64;
  const tw = 90;
  const th = 135;

  const body = `
    <!-- Container -->
    <rect x="${tx}" y="${ty}" width="${tw}" height="${th}" rx="8" fill="#FFFFFF" stroke="#0F172A" stroke-width="2.4"/>
    <!-- Water Fill -->
    <rect x="${tx + 3}" y="${ty + 45}" width="${tw - 6}" height="${th - 48}" rx="5" fill="#38BDF8" fill-opacity="0.55"/>
    <line x1="${tx + 3}" y1="${ty + 45}" x2="${tx + tw - 3}" y2="${ty + 45}" stroke="#0284C7" stroke-width="2.4"/>
    <!-- Graduation marks -->
    <line x1="${tx + tw - 16}" y1="${ty + 30}" x2="${tx + tw}" y2="${ty + 30}" stroke="#64748B" stroke-width="1.4"/>
    <line x1="${tx + tw - 22}" y1="${ty + 65}" x2="${tx + tw}" y2="${ty + 65}" stroke="#64748B" stroke-width="1.4"/>
    <line x1="${tx + tw - 16}" y1="${ty + 100}" x2="${tx + tw}" y2="${ty + 100}" stroke="#64748B" stroke-width="1.4"/>
    ${v.volumeLabel ? labelBadge(tx + tw + 74, ty + 68, `Volume: ${v.volumeLabel}`, { fill: '#E0F2FE', textFill: '#0369A1' }) : ''}
    ${v.timeLabel ? labelBadge(tx + tw + 74, ty + 112, `Waktu: ${v.timeLabel}`) : ''}
  `;
  return wrapSvg(body, v.caption || 'Ilustrasi Volume & Debit');
}

export function renderMathVisualToSvg(visual?: MathVisual | null): string | null {
  if (!visual || !visual.type) return null;

  switch (visual.type) {
    case 'persegi':
      return renderPersegi(visual);
    case 'persegi_panjang':
      return renderPersegiPanjang(visual);
    case 'segitiga':
      return renderSegitiga(visual);
    case 'jajar_genjang':
      return renderJajarGenjang(visual);
    case 'trapesium':
      return renderTrapesium(visual);
    case 'layang_layang':
      return renderKiteOrRhombus(visual, false);
    case 'belah_ketupat':
      return renderKiteOrRhombus(visual, true);
    case 'kubus':
      return renderKubus(visual);
    case 'balok':
      return renderBalok(visual);
    case 'jaring_kubus':
      return renderJaringKubus(visual);
    case 'pecahan':
      return renderPecahan(visual);
    case 'jam':
      return renderJam(visual);
    case 'diagram_batang':
      return renderDiagramBatang(visual);
    case 'rute_jarak':
      return renderRuteJarak(visual);
    case 'debit_tabung':
      return renderDebitTabung(visual);
    default:
      return null;
  }
}

export function mathVisualToDataUrl(visual?: MathVisual | null): string | null {
  const svg = renderMathVisualToSvg(visual);
  if (!svg) return null;
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}
