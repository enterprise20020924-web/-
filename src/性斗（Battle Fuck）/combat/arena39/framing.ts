import positions from './anchors.json';
import { abyss, crane } from './cameras';
import { getEmbeddedCombatContext } from '../../integration/embedded-context';
import { resolveFullbodyPortraitProfile } from '../portrait-registry';
import type { Character } from '../types';
import type { CSSProperties } from 'vue';

export type PortraitGrade = 'A' | 'B' | 'C';
export type CameraCut = 'field' | 'front' | 'face' | 'eyes' | 'bust' | 'full' | 'emblem' | 'profile';
export interface Subject {
  key: string;
  illustration?: boolean;
  gaze?: [number, number, number, number];
  facing?: 'left';
  url: string;
  name: string;
  grade: PortraitGrade;
  x: number;
  y: number;
  height: number;
  width: number;
  sourceWidth: number;
  sourceHeight: number;
  left: number;
  right: number;
  top: number;
  bottom: number;
}
const measured: Record<string, (number | string)[]> = positions;
// Source pixel coordinates of the two irises. Only calibrated keys receive a horizon correction.
const eyeLines: Record<string, [number, number, number, number]> = {
  '白川千夏4K.png': [915, 539, 1118, 488],
  '小夜月静夜4K.png': [1014, 448, 1191, 504],
  '伊甸芙宁4K.png': [953, 709, 1187, 636],
};
export type Cast = { player: Subject; enemy: Subject };
export function subject(char: Character, override?: string): Subject {
  const own = char.avatarUrl;
  const custom = own?.startsWith('data:') || own?.startsWith('blob:');
  const native = resolveFullbodyPortraitProfile(['茉莉(?)', '꧁༺茉莉༻꧂'].includes(char.name) ? '沐芯兰' : char.name);
  const supplied = override || (custom ? own : undefined);
  const bundled = !supplied && char.name.startsWith('庄方宜');
  const original =
    supplied || (bundled ? abyss : native?.portraitUrl) || (own?.includes('picsum.photos') ? '' : own) || '';
  const key =
    original && !/^(data:|blob:)/.test(original) ? decodeURIComponent(original.split('/').pop()!.split('?')[0]) : '';
  const localCrane = key === '青鸢.png' || key === 'crane.webp';
  const src = localCrane ? crane : original;
  const file = bundled ? 'abyss.webp' : localCrane ? '青鸢.png' : key;
  const entry = measured[file];
  const url = bundled || localCrane ? src : getEmbeddedCombatContext()?.peekCachedImage?.(src) || src;
  if (!entry)
    return {
      key: src,
      url,
      name: char.name,
      x: 0.5,
      y: 0.5,
      height: 1,
      width: 1,
      grade: 'C',
      sourceWidth: 0,
      sourceHeight: 0,
      left: 0,
      right: 1,
      top: 0,
      bottom: 1,
    };
  const [grade, x, y, w, h, left, top, right, bottom, width, height] = entry as [
    PortraitGrade,
    number,
    number,
    number,
    number,
    number,
    number,
    number,
    number,
    number,
    number,
  ];
  return {
    key: src,
    url,
    name: char.name,
    x,
    y,
    height: h,
    width: w,
    grade,
    sourceWidth: width,
    sourceHeight: height,
    left,
    right,
    top,
    bottom,
    gaze: eyeLines[file],
    facing: file === '白川千夏4K.png' || file === '白川千夏.png' ? 'left' : undefined,
  };
}
export function layout(subject: Subject, cut: CameraCut) {
  if (subject.illustration) {
    const faceHeight = cut === 'profile' ? 0.392 : 0.665;
    return { height: faceHeight / subject.height, x: subject.x, y: subject.y };
  }
  const isFull = cut === 'full' || subject.grade === 'C';
  const high = subject.grade === 'A';
  const height = isFull
    ? 0.91 / (subject.bottom - subject.top)
    : {
        field: high ? 0.238 : 0.156,
        front: high ? 0.312 : 0.196,
        face: high ? 0.59 : 0.245,
        eyes: high ? 1.72 : 0.41,
        bust: high ? 0.265 : 0.19,
        emblem: high ? 0.65 : 0.345,
        profile: high ? 0.44 : 0.26,
      }[cut] / subject.height;
  const x = isFull ? 0.5 : subject.x;
  const y = isFull ? (subject.top + subject.bottom) / 2 : subject.y;
  return { height, x, y };
}
export function framingStyles(actor: Subject, cut: CameraCut): CSSProperties {
  const l = layout(actor, cut);
  const style: CSSProperties = {
    height: l.height * 100 + '%',
    transform: 'translate(' + -100 * l.x + '%,' + -100 * l.y + '%)',
  };
  if (actor.illustration) {
    const edge = 100 * (cut === 'profile' ? actor.bottom : actor.y + actor.height * 0.535);
    style.clipPath = 'inset(0 0 ' + (100 - edge) + '%)';
    style.maskImage = 'linear-gradient(black ' + (edge - 15 * actor.height) + '%, transparent ' + edge + '%)';
    if (cut === 'profile') {
      style.maskImage += ',linear-gradient(90deg,transparent,black 5% 95%,transparent)';
      style.maskComposite = 'intersect';
    }
  }
  return style;
}
// The glint plane is a square with the same height and origin as the portrait stage.
export function irisPoint(actor: Subject, leftSide: boolean): CSSProperties | undefined {
  if (!actor.gaze || !actor.sourceHeight) return;
  const frame = layout(actor, 'profile');
  const index = leftSide ? 2 : 0;
  const unit = (100 * frame.height) / actor.sourceHeight;
  return {
    left: (actor.gaze[index] - frame.x * actor.sourceWidth) * unit + '%',
    top: (actor.gaze[index + 1] - frame.y * actor.sourceHeight) * unit + '%',
  };
}
export function avatarStyle(actor: Subject): CSSProperties {
  if (actor.illustration) return { ...framingStyles(actor, 'face'), height: 100 / actor.height + '%' };
  const h = actor.grade === 'C' ? 1.08 : 0.54 / actor.height;
  const x = actor.grade === 'C' ? 0.5 : actor.x;
  const y = actor.grade === 'C' ? 0.5 : actor.y - actor.height * 0.09;
  return { height: h * 100 + '%', transform: 'translate(' + -100 * x + '%,' + -100 * y + '%)' };
}
export function glance(actor: Subject, close: boolean): CSSProperties {
  if (!close) return framingStyles(actor, 'bust');
  const { sourceWidth: w, sourceHeight: h, gaze } = actor;
  let x = actor.x,
    y = actor.y - actor.height * 0.07,
    angle = 0,
    span = 0.5 * actor.width * w;
  if (gaze) {
    const [a, b, c, d] = gaze;
    x = ((a + c) * 0.5) / w;
    y = ((b + d) * 0.5) / h;
    angle = -Math.atan2(d - b, c - a);
    span = Math.hypot(c - a, d - b);
  }
  return {
    height: 'min(' + (26 * h) / span + 'cqw,' + 83 / actor.height + 'cqh)',
    transform: 'rotate(' + angle + 'rad) translate(' + -100 * x + '%,' + -100 * y + '%)',
  };
}
