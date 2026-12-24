import { h, shallowRef, type FunctionalComponent } from 'vue';
import type { DialogueSegment } from '../types/narrative';
import type { FullbodyPortraitProfile } from '../portrait-registry';

const cast = shallowRef<typeof import('./mood/cast') | null>();
let loading: Promise<void> | undefined;
export function loadDialoguePortraits() {
  return loading ??= import(/* webpackChunkName: "dialogue-moods" */ './mood/cast').then(
    module => { cast.value = module; },
    error => {
      cast.value = null;
      loading = undefined;
      console.warn('表情图集索引加载失败，沿用原立绘', error);
    },
  );
}

export function dialoguePortraitUrl(profile: FullbodyPortraitProfile | null, name: string) {
  // Wait for the tiny local index before starting a possibly obsolete multi-MB download.
  if (cast.value === undefined) return null;
  return cast.value?.portraitUrl(name, profile) ?? profile?.portraitUrl;
}

export function chatExpressionFrame(line: DialogueSegment) {
  return cast.value?.chatFrame(line);
}

export const DialogueHead: FunctionalComponent<{ line: DialogueSegment | null }> = ({ line }) =>
  cast.value?.renderHead(line) ?? null;
DialogueHead.props = ['line'];

type Props = { src: string; line?: DialogueSegment | null };

export const DialoguePortrait: FunctionalComponent<Props> = ({ src, line }, { attrs }) =>
  cast.value?.renderPortrait(src, line, attrs) ?? h('img', { ...attrs, src });
DialoguePortrait.props = ['src', 'line'];
DialoguePortrait.inheritAttrs = false;
