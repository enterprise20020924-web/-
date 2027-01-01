<template>
  <Teleport v-if="target" :to="target">
    <div
      class="bp-standalone-panel-content ContentChatRenderer bp-vector-ui"
      :class="{ 'is-midnight-ui': midnight, 'is-midnight': midnight }"
      :style="[desktopAssetCssVariables, textSizeStyle]"
      @keydown.enter.space.stop
    >
      <slot />
    </div>
  </Teleport>
</template>

<script lang="ts">
const transformedStyles = new WeakMap<HTMLStyleElement, string>();
const sharedSheets = new WeakMap<Document, Map<string, CSSStyleSheet>>();
</script>
<script setup lang="ts">
import { computed, getCurrentInstance, inject, onBeforeUnmount, onMounted, shallowRef } from 'vue';
import { desktopAssetCssVariables } from '../desktop/asset-metadata';
import { runWithSuppressedMessageMutation } from '../engine/renderer-host';
import { findPanelSources, hidePanelSources } from './panel-sources';
import type { ContentRendererContext } from '../types/content-renderer';
import { useNarrativeTextSize } from './narrative-text-size';
import { useNarrativeChatTheme } from './narrative-chat-theme';

const props = withDefaults(defineProps<{ kind: 'choices' | 'variables'; isMidnightMode?: boolean }>(), { isMidnightMode: undefined });
const theme = useNarrativeChatTheme();
const midnight = computed(() => props.isMidnightMode ?? theme.isMidnightMode.value);
const context = inject<ContentRendererContext>('content_renderer_context')!;
const instance = getCurrentInstance()!;
const { textSizeStyle } = useNarrativeTextSize();
const target = shallowRef<ShadowRoot | null>(null);
let host: HTMLElement | undefined;
let restoreSources: (() => void) | undefined;

function destroyPanel() {
  target.value = null;
  restoreSources?.();
  restoreSources = undefined;
  if (host) {
    const previous = host;
    runWithSuppressedMessageMutation(previous, () => previous.remove());
    host = undefined;
  }
}

onMounted(() => {
  try {
    const sourceDocument = (instance.vnode.el as Node).ownerDocument!;
    const narrativeFrame = sourceDocument.defaultView?.frameElement as HTMLElement | null;
    const root = narrativeFrame?.closest<HTMLElement>('.mes_text');
    if (!root) return;
    const originals = findPanelSources(root, context, props.kind);
    host = root.ownerDocument.createElement('div');
    host.dataset.bpDetachedPanel = props.kind;
    host.dataset.bpLayout = context.layout_mode;
    host.setAttribute('script_id', getScriptId());
    host.style.cssText = 'display:block;width:100%;margin:0';
    const shadow = host.attachShadow({ mode: 'open' });
    const copied = new WeakSet<HTMLStyleElement>();
    const hostDoc = host.ownerDocument;
    const Sheet = hostDoc.defaultView?.CSSStyleSheet;
    let canAdopt = Sheet && typeof Sheet.prototype.replaceSync === 'function' && 'adoptedStyleSheets' in shadow;
    function copyStyles(styles: Iterable<HTMLStyleElement>) {
      const pending: [HTMLStyleElement, string][] = [];
      for (const style of styles) {
        if (copied.has(style)) continue;
        copied.add(style);
        let css = transformedStyles.get(style);
        if (css === undefined) {
          css = (style.textContent ?? '').replace(/:root\b/g, ':host');
          transformedStyles.set(style, css);
        }
        pending.push([style, css]);
      }
      if (canAdopt && Sheet && pending.length) {
        try {
          const additions: CSSStyleSheet[] = [];
          let sheets = sharedSheets.get(hostDoc);
          if (!sheets) sharedSheets.set(hostDoc, sheets = new Map());
          for (const [style, css] of pending) {
            const key = style.media ? style.media + '\0' + css : css;
            let sheet = sheets.get(key);
            if (!sheet) {
              sheet = new Sheet(style.media ? { media: style.media } : undefined);
              sheet.replaceSync(css);
              sheets.set(key, sheet);
            }
            additions.push(sheet);
          }
          shadow.adoptedStyleSheets = shadow.adoptedStyleSheets.concat(additions);
          return;
        } catch {
          canAdopt = false;
        }
      }
      for (const [style, css] of pending) {
        const copy = style.cloneNode(false) as HTMLStyleElement;
        copy.textContent = css;
        shadow.append(copy);
      }
    }
    const layout = root.ownerDocument.createElement('style');
    layout.textContent = `
      :host{display:block;container:bp-host / inline-size}
      .ContentChatRenderer.bp-standalone-panel-content{padding:0;gap:0}
      .ContentChatRenderer.bp-standalone-panel-content > section{margin-block:0}
    `;
    copyStyles([...sourceDocument.head.querySelectorAll('style'), layout]);
    runWithSuppressedMessageMutation(root, () => {
      if (originals[0]) {
        let anchor = originals[0];
        while (anchor.parentElement && anchor.parentElement !== root) anchor = anchor.parentElement;
        anchor.before(host!);
      } else {
        const choices = props.kind === 'variables' ? root.querySelector('[data-bp-detached-panel="choices"]') : null;
        const anchor =
          choices ?? root.querySelector('.custom-bp-narrative-end-v194, .bp-narrative-end-v194') ?? narrativeFrame!;
        anchor.after(host!);
      }
      restoreSources = hidePanelSources(root, originals);
    });
    target.value = shadow;
  } catch (error) {
    destroyPanel();
    console.error('[standalone-support-panel] mount failed', error);
  }
});
onBeforeUnmount(destroyPanel);
</script>
