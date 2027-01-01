import { computed, onScopeDispose, shallowReactive, shallowRef, watch } from 'vue';
import { konataCameo } from '../modules/cameo-profile';
import { applyPortraitFraming } from '../modules/portrait-framing';
import type { DialogueSegment } from '../types/narrative';

export interface StagePortrait {
  src: string | null;
  label: string;
  affiliation?: string | null;
  fallbackUrl?: string;
  cameo?: boolean;
}

export const cameoPortrait: StagePortrait = {
  src: konataCameo.portraitUrl || konataCameo.avatarUrl,
  label: konataCameo.name,
  cameo: true,
};

export function updatePortraitOwners<T>(
  segments: DialogueSegment[],
  ownerOf: (segment: DialogueSegment, index: number) => T | null,
) {
  let owner: T | null = null;
  return segments.map((segment, index) => {
    owner = ownerOf(segment, index) ?? owner;
    return owner;
  });
}

function createLayer(portrait: StagePortrait, src: string) {
  let finish!: (url: string | null) => void;
  const ready = new Promise<string | null>(resolve => {
    finish = resolve;
  });
  let url = src;
  let unavailable = false;

  function failed(image: HTMLImageElement) {
    if (portrait.fallbackUrl && portrait.fallbackUrl !== url) {
      url = portrait.fallbackUrl;
      image.src = url;
    } else {
      unavailable = true;
      finish(null);
    }
  }

  return {
    key: Symbol(src), src, cameo: portrait.cameo, ready,
    get unavailable() { return unavailable; },
    load(event: Event) {
      const image = event.target as HTMLImageElement;
      if (!portrait.cameo) applyPortraitFraming(event);
      void image.decode().then(() => finish(url), () => failed(image));
    },
    error(event: Event) { failed(event.target as HTMLImageElement); },
  };
}

// 宿主可能异步替换缓存 URL，等舞台上的图片触发 load 后再解码该节点。
export function createPortraitSwitch(current: () => StagePortrait | null, upcoming: () => StagePortrait | null) {
  const byUrl = shallowReactive(new Map<string, ReturnType<typeof createLayer>>());
  const visible = shallowRef<(StagePortrait & { url: string }) | null>(null);
  const unavailable = shallowRef(false);
  const fading = new Map<string, ReturnType<typeof setTimeout>>();
  let selection = 0;

  function acquire(portrait: StagePortrait | null, retry = false) {
    if (!portrait?.src) return null;
    let layer = byUrl.get(portrait.src);
    if (!layer || (retry && layer.unavailable)) {
      layer = createLayer(portrait, portrait.src);
      byUrl.set(portrait.src, layer);
    }
    return layer;
  }

  function releaseUnused() {
    const target = current()?.src;
    const next = upcoming()?.src;
    for (const src of byUrl.keys()) {
      if (src !== target && src !== next && src !== visible.value?.src && !fading.has(src)) byUrl.delete(src);
    }
  }

  // 叠放的立绘没有列表位移。让旧图在原位完成 CSS 淡出，再释放不再使用的图层。
  function show(portrait: typeof visible.value) {
    const old = visible.value;
    if (old?.src && old.src !== portrait?.src && !old.cameo) {
      const src = old.src;
      clearTimeout(fading.get(src));
      fading.set(src, setTimeout(() => {
        fading.delete(src);
        releaseUnused();
      }, 550));
    }
    visible.value = portrait;
  }

  watch([current, upcoming], ([target, next], [previous]) => {
    const ticket = ++selection;
    const layer = acquire(target, target?.src !== previous?.src);
    acquire(next);
    unavailable.value = false;

    if (target && layer) {
      void layer.ready.then(url => {
        if (ticket !== selection) return;
        unavailable.value = url === null;
        show(url ? { ...target, url } : null);
        releaseUnused();
      });
    } else {
      show(null);
    }
    releaseUnused();
  }, { immediate: true });

  onScopeDispose(() => {
    selection++;
    fading.forEach(timer => clearTimeout(timer));
  });
  return { layers: computed(() => Array.from(byUrl.values())), visible, unavailable };
}
