import {
  BATTLE_ICONS,
  secondaryTone as rawSecondaryTone,
  renderKubaiIcon as rawRenderKubaiIcon,
  bindKubaiMotions as rawBindKubaiMotions,
} from './kubaiBattleIconsCore.js';

export type KubaiIconName = keyof typeof BATTLE_ICONS | string;

export interface KubaiIconOptions {
  size?: number;
  a?: string;
  b?: string;
  cls?: string;
}

export function secondaryTone(primary: string, alpha = 0.4): string {
  return rawSecondaryTone(primary, alpha);
}

export function renderKubaiIcon(name: KubaiIconName, options?: KubaiIconOptions): string {
  return rawRenderKubaiIcon(name, options);
}

export function bindKubaiMotions(root?: ParentNode | Document | null): void {
  rawBindKubaiMotions(root ?? document);
}
