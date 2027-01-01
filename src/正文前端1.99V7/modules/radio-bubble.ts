import type { ObjectDirective } from 'vue';
import { subscribeSvgSize } from '../vector/svg-size-observer';

const stops = new WeakMap<SVGSVGElement, () => void>();

function bind(svg: SVGSVGElement, joined: boolean) {
  const [depth, face, trim] = svg.children;
  stops.set(svg, subscribeSvgSize(svg, rect => {
    const w = Math.round(rect.width), h = Math.round(rect.height);
    if (w < 32 || h < 28) return;
    const tail = joined ? 'V20Q0 14-8 9L0 9Q0 1 10 1' : 'V11Q0 1 10 1';
    const path = `M10 1H${w-14}Q${w-1} 1 ${w-1} 14V${h-14}Q${w-1} ${h-1} ${w-14} ${h-1}H12Q0 ${h-1} 0 ${h-13}${tail}Z`;
    svg.setAttribute('viewBox', `0 0 ${w} ${h}`);
    depth.setAttribute('d', path);
    face.setAttribute('d', path);
    trim.setAttribute('d', `M${w-27} ${h-3}h14q10 0 10-10v-4`);
  }));
}

// A plain resize writer avoids a Vue component and reactive effects per phone message.
export const vRadioBubble: ObjectDirective<SVGSVGElement, boolean> = {
  mounted(svg, { value }) { bind(svg, value); },
  updated(svg, { value, oldValue }) {
    if (value === oldValue) return;
    stops.get(svg)!();
    bind(svg, value);
  },
  beforeUnmount(svg) {
    stops.get(svg)!();
    stops.delete(svg);
  },
};
