export type AdmissionPlateKind = 'folio' | 'panel' | 'capsule' | 'tab' | 'blade' | 'card' | 'well';
export type AdmissionPlateTone = 'glass' | 'raised' | 'paper' | 'well' | 'locked' | 'ok' | 'warn';

const DIAG_SHRINK = 2 - Math.SQRT2; // ~0.5858: keeps 45deg chamfer perpendicular distance equal to straight inset

function chamfer(base: number, inset: number): number {
  return base <= 0 ? 0 : Math.max(1.5, +(base - DIAG_SHRINK * inset).toFixed(2));
}

function fmt(n: number): string {
  return Number.isInteger(n) ? String(n) : n.toFixed(2).replace(/\.?0+$/, '');
}

export interface PlateGeometry {
  outerPath: string;
  innerPath: string;
  shadowPath: string;
  lipPath: string;
  sheenPath: string;
  spinePath: string;
  spineEchoPath: string;
  topCyanPath: string;
  topRedPath: string;
  reticlePath: string;
  ticksPath: string;
  shadowDx: number;
  shadowDy: number;
}

function buildChamferRect(
  sw: number,
  sh: number,
  pad: number,
  cTL: number,
  cTR: number,
  cBR: number,
  cBL: number,
  bottomReserve = 0,
): string {
  const l = pad;
  const t = pad;
  const r = sw - pad;
  const b = sh - pad - bottomReserve;
  const segs: string[] = [];

  segs.push(`M${fmt(l + cTL)} ${fmt(t)}`);
  segs.push(`H${fmt(r - cTR)}`);
  if (cTR > 0) segs.push(`L${fmt(r)} ${fmt(t + cTR)}`);
  segs.push(`V${fmt(b - cBR)}`);
  if (cBR > 0) segs.push(`L${fmt(r - cBR)} ${fmt(b)}`);
  segs.push(`H${fmt(l + cBL)}`);
  if (cBL > 0) segs.push(`L${fmt(l)} ${fmt(b - cBL)}`);
  segs.push(`V${fmt(t + cTL)}`);
  segs.push('Z');
  return segs.join('');
}

export function buildAdmissionPlateGeometry(w: number, h: number, kind: AdmissionPlateKind): PlateGeometry {
  const sw = Math.max(36, Math.round(w || 0));
  const sh = Math.max(24, Math.round(h || 0));

  if (kind === 'blade') {
    const pad = 1.2;
    const hOut = Math.max(12, sh - pad * 2);
    const slant = Math.min(16, Math.max(10, Math.round(sh * 0.25)));
    const l = pad;
    const t = pad;
    const r = sw - pad;
    const b = sh - pad;
    const outerPath = `M${fmt(l + slant)} ${fmt(t)}H${fmt(r)}L${fmt(r - slant)} ${fmt(b)}H${fmt(l)}Z`;

    const ins = 3.2;
    const li = pad + ins;
    const ti = pad + ins;
    const ri = sw - pad - ins;
    const bi = sh - pad - ins;
    const slantIn = +((slant * Math.max(6, bi - ti)) / hOut).toFixed(2);
    const innerPath = `M${fmt(li + slantIn)} ${fmt(ti)}H${fmt(ri)}L${fmt(ri - slantIn)} ${fmt(bi)}H${fmt(li)}Z`;

    const spineW = 5.5;
    const spinePath = `M${fmt(l + slant)} ${fmt(t)}H${fmt(l + slant + spineW)}L${fmt(l + spineW)} ${fmt(b)}H${fmt(l)}Z`;
    const spineEchoPath = `M${fmt(l + slant + spineW + 2)} ${fmt(t)}H${fmt(l + slant + spineW + 3.5)}L${fmt(l + spineW + 3.5)} ${fmt(b)}H${fmt(l + spineW + 2)}Z`;

    const dx = Math.round(sh * 0.45);
    const sheenX = Math.max(48, Math.round(sw * 0.68));
    const sheenPath = `M${sheenX} 0h34l-${dx} ${sh}h-34Zm44 0h10l-${dx} ${sh}h-10Z`;

    const tickBase = Math.max(l + 24, r - slant - 52);
    const ticks: string[] = [];
    for (let i = 0; i < 6; i++) {
      const tx = tickBase + i * 6;
      if (tx < r - slant - 8) ticks.push(`M${fmt(tx)} ${fmt(b - 6.5)}v3.5`);
    }

    return {
      outerPath,
      innerPath,
      shadowPath: outerPath,
      lipPath: '',
      sheenPath,
      spinePath,
      spineEchoPath,
      topCyanPath: `M${fmt(l + slant + spineW)} ${fmt(t + 0.6)}H${fmt(Math.min(r - 12, l + slant + 132))}l-1.2 1.8H${fmt(l + slant + spineW - 1.2)}Z`,
      topRedPath: '',
      reticlePath: `M${fmt(r - 22)} ${fmt(t + 5)}h13l-2.4 8`,
      ticksPath: ticks.join(''),
      shadowDx: 4,
      shadowDy: 4,
    };
  }

  if (kind === 'tab') {
    const pad = 1;
    const lipH = 2.5;
    const cTL = 7;
    const cTR = 11;
    const outerPath = buildChamferRect(sw, sh, pad, cTL, cTR, 0, 0, lipH);
    const l = pad;
    const r = sw - pad;
    const faceB = sh - pad - lipH;
    const lipB = sh - pad;
    const lipPath = `M${fmt(l)} ${fmt(faceB)}H${fmt(r)}V${fmt(lipB)}H${fmt(l)}Z`;
    const spinePath = `M${fmt(l + cTL)} ${fmt(pad)}H${fmt(l + cTL + 4.5)}L${fmt(l + 4.5)} ${fmt(pad + cTL)}V${fmt(faceB)}H${fmt(l)}V${fmt(pad + cTL)}Z`;
    const dx = Math.round(sh * 0.46);
    const sheenX = Math.max(32, Math.round(sw * 0.66));
    const sheenPath = `M${sheenX} 0h18l-${dx} ${sh}h-18Zm24 0h5l-${dx} ${sh}h-5Z`;
    const notchEnd = Math.min(r - cTR - 10, l + cTL + 38);

    return {
      outerPath,
      innerPath: '',
      shadowPath: `M${fmt(l + cTL)} ${fmt(pad)}H${fmt(r - cTR)}L${fmt(r)} ${fmt(pad + cTR)}V${fmt(lipB)}H${fmt(l)}V${fmt(pad + cTL)}Z`,
      lipPath,
      sheenPath,
      spinePath,
      spineEchoPath: '',
      topCyanPath: notchEnd > l + cTL + 10 ? `M${fmt(l + cTL + 5)} ${fmt(pad)}H${fmt(notchEnd)}v2H${fmt(l + cTL + 5)}Z` : '',
      topRedPath: '',
      reticlePath: `M${fmt(r - 11.5)} ${fmt(faceB - 3.5)}h7.5v-6`,
      ticksPath: '',
      shadowDx: 3,
      shadowDy: 3,
    };
  }

  const cfg =
    kind === 'folio'
      ? { cTL: 0, cTR: 18, cBR: 0, cBL: 12, ins: 3.8, cyanW: 118, redW: 32, ticks: 11, sdx: 5, sdy: 5, spine: 0 }
      : kind === 'panel'
        ? { cTL: 0, cTR: 15, cBR: 0, cBL: 10, ins: 3.4, cyanW: 88, redW: 24, ticks: 8, sdx: 4.5, sdy: 4.5, spine: 0 }
        : kind === 'capsule'
          ? { cTL: 0, cTR: 11, cBR: 0, cBL: 8, ins: 0, cyanW: 52, redW: 16, ticks: 0, sdx: 3.5, sdy: 3.5, spine: 3.5 }
          : kind === 'card'
            ? { cTL: 0, cTR: 14, cBR: 0, cBL: 10, ins: 3.0, cyanW: 68, redW: 0, ticks: 6, sdx: 3.5, sdy: 4, spine: 4 }
            : { cTL: 0, cTR: 10, cBR: 0, cBL: 8, ins: 0, cyanW: 48, redW: 0, ticks: 5, sdx: 0, sdy: 0, spine: 2.5 };

  const pad = 1.15;
  const outerPath = buildChamferRect(sw, sh, pad, cfg.cTL, cfg.cTR, cfg.cBR, cfg.cBL);
  const innerPath =
    cfg.ins > 0
      ? buildChamferRect(
          sw,
          sh,
          pad + cfg.ins,
          chamfer(cfg.cTL, cfg.ins),
          chamfer(cfg.cTR, cfg.ins),
          chamfer(cfg.cBR, cfg.ins),
          chamfer(cfg.cBL, cfg.ins),
        )
      : '';

  const l = pad;
  const t = pad;
  const r = sw - pad;
  const b = sh - pad;

  const spinePath =
    cfg.spine > 0
      ? `M${fmt(l)} ${fmt(t)}H${fmt(l + cfg.spine)}V${fmt(b - Math.max(0, cfg.cBL - cfg.spine))}L${fmt(l)} ${fmt(b - cfg.cBL)}Z`
      : '';

  const cyanEnd = Math.min(r - cfg.cTR - 16, l + cfg.cyanW);
  const redEnd = Math.min(r - cfg.cTR - 4, cyanEnd + cfg.redW);
  const barH = kind === 'folio' || kind === 'panel' ? 3 : 2.2;
  const topCyanPath = cyanEnd > l + 8 ? `M${fmt(l)} ${fmt(t)}H${fmt(cyanEnd)}v${barH}H${fmt(l)}Z` : '';
  const topRedPath =
    cfg.redW > 0 && redEnd > cyanEnd + 4 ? `M${fmt(cyanEnd + 2)} ${fmt(t)}H${fmt(redEnd)}v${barH}H${fmt(cyanEnd + 2)}Z` : '';

  // Corner L-brackets: top-left & bottom-right precision reticles
  const arm = kind === 'capsule' ? 7 : kind === 'well' ? 10 : kind === 'card' ? 13 : 18;
  const off = kind === 'capsule' ? +(pad + cfg.ins + 2.2).toFixed(1) : cfg.ins > 0 ? +(pad + cfg.ins + 3.2).toFixed(1) : +(pad + 5).toFixed(1);
  const reticleSegs: string[] = [];
  if (sh >= 34 && sw >= 80) {
    if (kind !== 'capsule' && kind !== 'card') {
      reticleSegs.push(`M${fmt(off)} ${fmt(off + arm)}V${fmt(off)}H${fmt(off + arm)}`);
      if (sw > 160) reticleSegs.push(`M${fmt(off + arm + 5)} ${fmt(off)}h4`);
    }
    const brX = +(sw - off).toFixed(1);
    const brY = +(sh - off).toFixed(1);
    reticleSegs.push(`M${fmt(brX - arm)} ${fmt(brY)}H${fmt(brX)}V${fmt(brY - arm)}`);
  }

  // Micro-scale calibration ticks along bottom-right (skip on compact single-row capsules to keep chevron airy)
  const ticks: string[] = [];
  if (cfg.ticks > 0 && kind !== 'capsule' && sw >= 140) {
    const startRight = +(sw - off - arm - 8).toFixed(1);
    for (let i = 0; i < cfg.ticks; i++) {
      const tx = startRight - i * 5.5;
      if (tx <= l + cfg.cBL + 16) break;
      const th = i % 4 === 0 ? 4.5 : 2.8;
      ticks.push(`M${fmt(tx)} ${fmt(sh - off)}v-${th}`);
    }
  }

  const dx = Math.round(sh * 0.46);
  const sheenX = Math.max(54, Math.round(sw * 0.66));
  const sheenPath =
    kind === 'well'
      ? `M${sheenX} 0h28l-${dx} ${sh}h-28Z`
      : `M${sheenX} 0h38l-${dx} ${sh}h-38Zm48 0h11l-${dx} ${sh}h-11Z`;

  return {
    outerPath,
    innerPath,
    shadowPath: cfg.sdx > 0 ? outerPath : '',
    lipPath: '',
    sheenPath,
    spinePath,
    spineEchoPath: '',
    topCyanPath,
    topRedPath,
    reticlePath: reticleSegs.join(''),
    ticksPath: ticks.join(''),
    shadowDx: cfg.sdx,
    shadowDy: cfg.sdy,
  };
}
