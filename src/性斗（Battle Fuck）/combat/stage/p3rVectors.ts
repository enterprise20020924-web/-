const CDN_TESTINGCF = 'https://testingcf.jsdelivr.net/gh/enterprise20020924-web/-@main/llm1/';
const CDN_JSDELIVR = 'https://cdn.jsdelivr.net/gh/enterprise20020924-web/-@main/llm1/';
const CDN_RAW = 'https://raw.githubusercontent.com/enterprise20020924-web/-/main/llm1/';

export const AVATAR_PATHS = {
  dBase:
    'M120.5 14.0L89.6 44.7 75.8 45.2 33.4 87.4 33.0 88.9 32.9 107.6 19.0 121.2 39.0 141.6 39.0 148.6 39.5 149.1 54.7 164.7 63.9 165.0 64.3 166.5 87.8 190.3 88.2 196.0 115.8 224.2 140.6 200.1 147.2 199.6 209.5 137.7 214.9 132.2 207.2 131.7 219.7 119.1 205.5 104.7 205.2 91.7 194.9 81.8 188.5 81.6 183.5 76.6 206.6 53.7 196.4 54.9 179.2 71.5 178.6 71.6 176.9 69.8 203.2 43.8 192.5 45.2 172.3 65.1 167.1 65.3 167.0 60.7ZM161.0 62.1L144.5 45.9 138.0 45.4 119.8 27.5 102.3 44.8 94.8 44.8 120.5 19.5 160.8 59.6ZM120.0 36.4L202.8 119.8 120.0 202.2 118.6 203.1 101.8 186.8 35.4 120.2 119.1 36.7ZM205.5 110.4L213.9 119.1 187.7 145.4 180.5 145.5 205.8 120.0 205.4 118.6ZM28.4 120.3L38.9 130.6 38.9 136.3 25.9 123.0Z',
  dNavy:
    'M119.8 27.5L102.3 44.8 94.7 44.9 94.3 45.2 83.8 55.8 83.8 63.5 62.1 85.0 60.0 85.0 59.9 84.6 81.9 62.8 81.9 52.5 88.7 45.7 89.1 44.9 75.9 45.1 34.1 86.7 33.1 88.1 33.2 107.1 38.7 101.8 46.6 101.8 46.8 102.2 28.7 120.0 39.0 130.6 39.3 131.5 39.0 136.4 57.2 155.0 64.5 155.0 73.2 164.1 71.0 164.2 65.4 158.6 55.8 158.6 39.1 141.7 39.0 148.6 54.7 164.7 67.7 164.7 91.2 188.8 91.5 189.6 91.5 196.4 115.8 221.4 141.1 195.8 151.1 195.6 214.9 132.2 207.2 131.9 191.5 147.5 178.4 147.3 123.2 202.3 130.7 202.5 125.6 207.5 110.2 207.5 105.4 202.7 105.5 202.4 114.3 202.3 32.2 120.0 119.8 32.9 150.8 64.5 205.2 118.6 205.4 110.4 205.1 109.8 189.3 94.0 189.4 93.6 194.5 93.6 205.1 104.4 205.4 98.4 205.4 92.1 205.1 91.5 194.9 81.8 188.5 81.6 183.5 76.8 180.5 79.6 171.3 79.6 171.2 79.2 178.7 72.0 177.1 70.1 174.1 72.5 164.8 72.5 171.8 65.3 161.3 65.5 160.9 62.3 144.4 45.8 138.3 45.8ZM178.0 85.3L194.1 85.2 199.8 90.7 183.5 90.8Z',
  dWhite:
    'M60.2 84.7L62.1 84.7 83.8 63.3 83.8 55.5 120.2 19.3 123.1 21.7 161.1 59.8 161.3 65.3 166.9 65.2 167.0 60.9 120.5 14.0 82.2 52.3 82.2 62.8ZM110.2 207.3L125.6 207.3 130.4 202.7 122.8 202.6 118.7 206.5 205.9 119.8 155.2 69.0 120.0 33.2 87.7 64.8 32.5 120.0 118.5 206.3 114.6 202.6 105.7 202.6ZM120.0 36.2L203.1 119.8 118.6 203.6 35.3 120.0 118.8 36.9ZM178.8 147.3L191.5 147.3 219.5 119.3 194.5 93.9 189.5 94.0 214.1 119.1 187.5 145.7 180.2 145.7ZM38.7 102.1L19.1 121.4 55.8 158.3 65.4 158.3 71.3 164.2 72.9 164.2 64.5 155.3 57.2 155.3 25.7 123.0 46.5 102.2ZM64.1 165.0L64.1 166.2 88.0 190.3 88.0 195.5 88.6 196.3 115.8 224.1 141.1 199.6 147.0 199.8 150.5 196.2 150.5 195.8 141.3 195.8 115.5 221.4 91.3 196.4 91.3 189.1 67.7 164.9Z',
  dCyan:
    'M78.3 58.0L40.2 95.6 40.3 98.8 78.4 61.2ZM147.0 190.4L187.2 150.7 187.0 149.2 186.3 149.2 183.6 151.6 146.8 188.0ZM107.7 210.2L115.8 218.3 124.1 210.2 122.3 210.1 115.8 216.4 109.5 210.1Z',
  dFins:
    'M164.9 72.4L174.1 72.5 203.2 43.8 192.4 45.3ZM171.4 79.2L180.7 79.3 206.6 53.7 196.2 55.0Z',
  dAmber: 'M178.2 85.5L183.8 90.8 199.6 90.7 194.1 85.4Z',
} as const;

export const ORBIT_ANGLES: Record<string, number> = {
  skills: -33,
  items: -13,
  standby: 6,
  surrender: 24,
  equipment: 43,
};

function guidePoint(radius: number, degree: number): string {
  const radians = (degree * Math.PI) / 180;
  return [radius * Math.cos(radians), radius * Math.sin(radians)].map(n => n.toFixed(2)).join(' ');
}

function guideArc(radius: number, start: number, end: number): string {
  return `M${guidePoint(radius, start)} A${radius} ${radius} 0 0 1 ${guidePoint(radius, end)}`;
}

function guideTicks(inner: number, outer: number, span: number, count: number): string {
  return Array.from({ length: count + 1 }, (_, i) => {
    const major = i % 5 === 0;
    const degree = -span + (i * 2 * span) / count;
    const foot = major ? inner : inner + (outer - inner) * 0.54;
    return `<path d="M${guidePoint(foot, degree)}L${guidePoint(outer, degree)}" stroke="${major ? '#abebff' : '#e9faff'}" stroke-width="${major ? 1.5 : 0.95}"/>`;
  }).join('');
}

function guideMarker(degree: number, radius: number, gold: boolean, scale = 1): string {
  return `<g transform="rotate(${degree}) translate(${radius} 0) scale(${scale})">
    <path d="m-6 0 11-5v10z" fill="#061c34" stroke="${gold ? '#ffd452' : '#5ce8ff'}" stroke-width="1.6"/>
    <path d="m0 0 3-1.4v2.8z" fill="none" stroke="#d6f6ff" stroke-width=".65"/>
    <circle cx="-5.2" r="1.5" fill="white"/>
  </g>`;
}

function crystalArcWing(rIn: number, rOut: number, aStart: number, aEnd: number, tipLead = 4.5): string {
  return `M${guidePoint(rIn, aStart)} L${guidePoint(rOut, aStart + tipLead)} A${rOut} ${rOut} 0 0 1 ${guidePoint(rOut, aEnd)} L${guidePoint(rIn, aEnd - tipLead)} A${rIn} ${rIn} 0 0 0 ${guidePoint(rIn, aStart)}Z`;
}

export function renderModernArcSvg(uid: string): string {
  const pointers = [-33, -9, 18, 43];
  const track = guideArc(177.5, -67, 65) + ` L${guidePoint(168.5, 67)} A168.5 168.5 0 0 0 ${guidePoint(168.5, -65)}Z`;
  const ranging = [
    [-67, -26],
    [-21, 26],
    [31, 67],
  ]
    .map(([a, b]) => guideArc(186.5, a, b))
    .join(' ');
  const wings = [
    crystalArcWing(181.5, 194, -56, -29, 5),
    crystalArcWing(181.5, 193, -15, 10, 4),
    crystalArcWing(181.5, 194, 24, 54, 5),
  ]
    .map(d => `<path d="${d}" fill="url(#${uid}-crystalWing)" stroke="rgba(255,255,255,0.82)" stroke-width="0.95"/>`)
    .join('');
  const tips = `
    <path d="M${guidePoint(175, -68)} L${guidePoint(180, -73)} L${guidePoint(167, -70)}Z" fill="#2ee4ff"/>
    <path d="M${guidePoint(175, 68)} L${guidePoint(180, 73)} L${guidePoint(167, 70)}Z" fill="#2ee4ff"/>
    <path d="M${guidePoint(185, -72)} L${guidePoint(190, -76)} L${guidePoint(181, -76)}Z" fill="#9cf3ff" opacity=".85"/>
    <path d="M${guidePoint(185, 72)} L${guidePoint(190, 76)} L${guidePoint(181, 76)}Z" fill="#9cf3ff" opacity=".85"/>
  `;
  const carriageArc = crystalArcWing(180.2, 196.8, -8.5, 8.5, 3.2);
  return `<svg class="orbit-svg" viewBox="0 0 320 480" aria-hidden="true">
    <defs>
      <linearGradient id="${uid}-railSteel" x1=".1" y1="0" x2=".32" y2="1">
        <stop stop-color="#05182e"/><stop offset=".35" stop-color="#0e3a66"/>
        <stop offset=".7" stop-color="#13487a"/><stop offset="1" stop-color="#061b33"/>
      </linearGradient>
      <linearGradient id="${uid}-crystalWing" x1="0" y1="0" x2="1" y2=".8">
        <stop stop-color="#ffffff" stop-opacity=".68"/>
        <stop offset=".45" stop-color="#bcefff" stop-opacity=".36"/>
        <stop offset="1" stop-color="#33c8ff" stop-opacity=".16"/>
      </linearGradient>
    </defs>
    <g transform="translate(92 238.8)">
      <g class="arc-wings-layer" data-arc-wings>
        ${wings}
        ${tips}
      </g>
      <path d="${track}" fill="url(#${uid}-railSteel)" stroke="#8ce8ff" stroke-width="1"/>
      ${guideTicks(169.6, 176.2, 63, 55)}
      <g class="arc-ranging-layer" data-arc-ranging>
        <path d="${ranging}" fill="none" stroke="#3be0ff" stroke-width="1.45"/>
        ${[-23.5, 28.5]
          .map(
            d =>
              `<g transform="rotate(${d}) translate(186.5 0)"><path d="M-3 0h6m-3-3v6" stroke="#0d355e" stroke-width="1.2"/><circle r="1.1" fill="#ffffff"/></g>`,
          )
          .join('')}
        ${pointers.map((d, i) => guideMarker(d, 196, i % 2 === 0)).join('')}
      </g>
      <g class="arc-carriage-layer" data-arc-carriage style="transform: rotate(-33deg)">
        <path d="${carriageArc}" fill="var(--lock-glow)" stroke="var(--lock-c)" stroke-width="1.4"/>
        <path d="${guideArc(173, -9.5, 9.5)}" fill="none" stroke="#ffffff" stroke-width="2.4" stroke-linecap="round"/>
        <g transform="translate(201 0) scale(1.22)">
          <path d="m-7 0 12-5.5v11z" fill="#061c34" stroke="var(--lock-c)" stroke-width="1.8"/>
          <circle cx="-5" r="1.8" fill="#ffd452"/>
        </g>
      </g>
    </g>
  </svg>`;
}

export function renderModernReticleSvg(): string {
  return `<svg class="reticle-svg" viewBox="0 0 240 240" aria-hidden="true">
    <path class="ret-base" fill="#ffffff" stroke="#bdd6ea" stroke-width="0.85" fill-rule="evenodd" d="${AVATAR_PATHS.dBase}"/>
    <path class="ret-navy" fill="var(--armor,#07223b)" fill-rule="evenodd" d="${AVATAR_PATHS.dNavy}"/>
    <path class="ret-white" fill="#ffffff" fill-rule="evenodd" d="${AVATAR_PATHS.dWhite}"/>
    <path class="ret-cyan" fill="var(--edge,#08c8ff)" d="${AVATAR_PATHS.dCyan}"/>
    <path class="ret-fins" fill="var(--reticle-fin,#00aeff)" d="${AVATAR_PATHS.dFins}"/>
    <path class="ret-amber" fill="var(--signal,#f7b718)" d="${AVATAR_PATHS.dAmber}"/>
  </svg>`;
}

export function renderDrawerRails(): string {
  const laser = [
    [-13.5, -10.8],
    [-9.2, 9.2],
    [10.8, 13.5],
  ]
    .map(([a, b]) => guideArc(586, a, b))
    .join(' ');
  return `<g transform="translate(600 150) rotate(180)" fill="none">
    <path d="${guideArc(580, -13.5, 13.5)}" stroke="#103658" stroke-width="2.2"/>
    <path d="${laser}" stroke="#3be0ff" stroke-width="1.35"/>
    ${guideTicks(580.8, 583.6, 13.2, 28)}
    ${guideMarker(-10, 588, true, 0.72)}${guideMarker(10, 588, false, 0.72)}
  </g>`;
}

export function renderImpactSlashSvg(
  uid: string,
  opts: { color?: string; accent?: string; crit?: boolean; angle?: number } = {},
): string {
  const color = opts.color ?? '#3be0ff';
  const accent = opts.accent ?? '#ffd452';
  const crit = Boolean(opts.crit);
  const angle = opts.angle ?? -24;
  const crossAngle = angle + 46;
  return `<svg viewBox="-160 -160 320 320" aria-hidden="true">
    <defs>
      <linearGradient id="${uid}-a" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0%" stop-color="${color}" stop-opacity="0"/>
        <stop offset="22%" stop-color="${color}" stop-opacity="0.95"/>
        <stop offset="52%" stop-color="#ffffff" stop-opacity="1"/>
        <stop offset="80%" stop-color="${color}" stop-opacity="0.92"/>
        <stop offset="100%" stop-color="${color}" stop-opacity="0"/>
      </linearGradient>
      <linearGradient id="${uid}-b" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0%" stop-color="${accent}" stop-opacity="0"/>
        <stop offset="28%" stop-color="${accent}" stop-opacity="0.92"/>
        <stop offset="55%" stop-color="#ffffff" stop-opacity="1"/>
        <stop offset="82%" stop-color="${accent}" stop-opacity="0.88"/>
        <stop offset="100%" stop-color="${accent}" stop-opacity="0"/>
      </linearGradient>
    </defs>
    <g class="impact-diamond">
      <polygon points="0,-64 64,0 0,64 -64,0" fill="none" stroke="${color}" stroke-width="2.2" opacity="0.9"/>
      <polygon points="0,-48 48,0 0,48 -48,0" fill="none" stroke="#ffffff" stroke-width="1.2" opacity="0.85"/>
    </g>
    <g transform="rotate(${angle})">
      <g class="impact-slash-a">
        <path d="M-158 0 Q0 -16 158 0 Q0 16 -158 0 Z" fill="url(#${uid}-a)"/>
        <path d="M-136 0 Q0 -5 136 0 Q0 5 -136 0 Z" fill="#ffffff"/>
      </g>
    </g>
    <g transform="rotate(${crossAngle})">
      <g class="impact-slash-b">
        <path d="M-126 0 Q0 -11 126 0 Q0 11 -126 0 Z" fill="url(#${uid}-b)"/>
        <path d="M-104 0 Q0 -3.5 104 0 Q0 3.5 -104 0 Z" fill="#ffffff"/>
      </g>
    </g>
    <g class="impact-star">
      <path d="M0 -62 L9 -9 L62 0 L9 9 L0 62 L-9 9 L-62 0 L-9 -9 Z" fill="#ffffff"/>
      <path d="M0 -42 L5 -5 L42 0 L5 5 L0 42 L-5 5 L-42 0 L-5 -5 Z" fill="${crit ? accent : color}" opacity="0.55"/>
    </g>
  </svg>`;
}

export interface FaceFraming {
  facePos: string;
  faceSz: string;
  ciPos: string;
  ciSz: string;
}

const KNOWN_FACE_FRAMING: Array<{ match: RegExp; framing: FaceFraming }> = [
  { match: /小夜月|静夜/, framing: { facePos: '50.5% 2.2%', faceSz: '280%', ciPos: '73% 5.8%', ciSz: '56%' } },
  { match: /凰天羽/, framing: { facePos: '40% 15.6%', faceSz: '290%', ciPos: '24% 17.0%', ciSz: '54%' } },
  { match: /响木天音|天音/, framing: { facePos: '50% 0.5%', faceSz: '245%', ciPos: '74% 5.6%', ciSz: '54%' } },
  { match: /白石响子/, framing: { facePos: '53% 8.5%', faceSz: '280%', ciPos: '24% 8.7%', ciSz: '54%' } },
  { match: /男主/, framing: { facePos: '50% 6%', faceSz: '240%', ciPos: '74% 8%', ciSz: '52%' } },
];

export function resolveFaceFraming(name: string, side: 'player' | 'enemy'): FaceFraming {
  const hit = KNOWN_FACE_FRAMING.find(item => item.match.test(name));
  if (hit) {
    return {
      ...hit.framing,
      ciPos: side === 'enemy' ? hit.framing.ciPos.replace(/^7\d%/, '24%') : hit.framing.ciPos.replace(/^2\d%/, '74%'),
    };
  }
  return {
    facePos: '50% 6%',
    faceSz: '260%',
    ciPos: side === 'enemy' ? '24% 8%' : '74% 8%',
    ciSz: '54%',
  };
}

export function resolveClimaxCutInUrls(characterName: string): string[] {
  if (/小夜月|静夜/.test(characterName)) {
    const p = `${encodeURIComponent('全身立绘')}/${encodeURIComponent('小夜月高潮CI.png')}`;
    return [`${CDN_TESTINGCF}${p}`, `${CDN_JSDELIVR}${p}`, `${CDN_RAW}${p}`];
  }
  return [];
}

export const KEY_FACET_SVG =
  '<svg class="plate-art" viewBox="0 0 30 30" preserveAspectRatio="none" aria-hidden="true">' +
  '<path d="m15 1 14 13-14 15L1 16z" fill="#ffd452" stroke="#082443" stroke-width="1.7"/>' +
  '<path d="m4 16 11-12 6 6-6-3z" fill="#fff3ae"/>' +
  '<path d="m15 25 10-10-4 8-6 4z" fill="#bf790b"/></svg>';
