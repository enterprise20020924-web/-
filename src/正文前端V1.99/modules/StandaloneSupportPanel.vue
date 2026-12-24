<template>
  <Teleport v-if="target" :to="target">
    <div
      class="bp-standalone-panel-content"
      :class="[
        context.layout_mode === 'desktop' ? 'ContentChatRenderer bp-vector-ui' : 'bpm-mobile-stack',
        { 'is-midnight-ui': midnight, 'is-midnight': midnight },
      ]"
      :style="[desktopAssetCssVariables, textSizeStyle]"
    >
      <AronaChoiceAnalysis v-if="context.layout_mode === 'desktop' && kind === 'choices' && context.choice_analysis" :text="context.choice_analysis" />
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
import { isPresetPanelSource } from '../engine/preset-panels';
import type { ContentRendererContext } from '../types/content-renderer';
import { useNarrativeTextSize } from './narrative-text-size';
import { useNarrativeChatTheme } from './narrative-chat-theme';
import AronaChoiceAnalysis from './AronaChoiceAnalysis.vue';

const props = withDefaults(defineProps<{ kind: 'choices' | 'variables'; isMidnightMode?: boolean }>(), { isMidnightMode: undefined });
const theme = useNarrativeChatTheme();
const midnight = computed(() => props.isMidnightMode ?? theme.isMidnightMode.value);
let styleObserver: MutationObserver | undefined;
const context = inject<ContentRendererContext>('content_renderer_context')!;
const instance = getCurrentInstance()!;
const { textSizeStyle } = useNarrativeTextSize();
const target = shallowRef<ShadowRoot | null>(null);
let host: HTMLElement | undefined;
const hiddenElements: Array<{ element: HTMLElement; display: string; priority: string }> = [];

function findRawElements(root: HTMLElement) {
  const selector =
    props.kind === 'choices'
      ? 'choice, option, w2p, option_analysis, choice_analysis, w2p_analysis'
      : 'updatevariable, jsonpatch';
  const outsideNarrative = (element: HTMLElement) => {
    if (element.closest('[data-baipo-content-renderer-hidden], .TH-render')) return false;
    const pre = element.closest('pre');
    return !(pre && isPresetPanelSource(pre)) && !Array.from(element.querySelectorAll('pre')).some(isPresetPanelSource);
  };
  const tagged = [...root.querySelectorAll<HTMLElement>(selector)].filter(outsideNarrative);
  // Some message formatters unwrap custom tags; locate their remaining text blocks.
  const normalize = (text: string) => text.replace(/\s+/g, '');
  const needles =
    props.kind === 'choices'
      ? [
          ...context.choice_options.map(option => normalize(option.text)),
          ...(context.choice_analysis ?? '')
            .split('\n')
            .map(line => normalize(line.replace(/^\s*[-*+]\s+/, '')))
            .filter(Boolean),
        ]
      : context.json_patch_blocks.map(normalize);
  const matches = [...root.querySelectorAll<HTMLElement>('p, pre, code, li, ul, ol')].filter(element => {
    if (!outsideNarrative(element) || element.querySelector('iframe')) return false;
    const text = normalize(element.textContent ?? '');
    return needles.some(needle => needle.length > 0 && text.includes(needle));
  });
  const originals = new Set([...tagged, ...matches]);
  return [...originals].filter(element => {
    for (let parent = element.parentElement; parent && parent !== root; parent = parent.parentElement) {
      if (originals.has(parent)) return false;
    }
    return true;
  });
}

function destroyPanel() {
  styleObserver?.disconnect();
  target.value = null;
  hiddenElements.splice(0).forEach(({ element, display, priority }) => {
    element.style.setProperty('display', display, priority);
  });
  if (host) {
    const previous = host;
    runWithSuppressedMessageMutation(previous, () => previous.remove());
    host = undefined;
  }
}

function hideOriginalElement(element: HTMLElement) {
  hiddenElements.push({
    element,
    display: element.style.getPropertyValue('display'),
    priority: element.style.getPropertyPriority('display'),
  });
  element.style.setProperty('display', 'none', 'important');
}

onMounted(() => {
  try {
    const sourceDocument = (instance.vnode.el as Node).ownerDocument!;
    const narrativeFrame = sourceDocument.defaultView?.frameElement as HTMLElement | null;
    const root = narrativeFrame?.closest<HTMLElement>('.mes_text');
    if (!root) return;
    const originals = findRawElements(root);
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
      .ContentChatRenderer.bp-standalone-panel-content,
      .bpm-mobile-stack.bp-standalone-panel-content{padding:0;gap:0}
      .ContentChatRenderer.bp-standalone-panel-content > section,
      .bpm-mobile-stack.bp-standalone-panel-content > section{margin-block:0}
    `;
    copyStyles([...sourceDocument.head.querySelectorAll('style'), layout]);
    if (context.layout_mode === 'phone') {
      styleObserver = new MutationObserver(mutations => {
        const added: HTMLStyleElement[] = [];
        for (const mutation of mutations) {
          for (const node of mutation.addedNodes) {
            if (node.nodeType !== 1) continue;
            const element = node as HTMLElement;
            if (element.localName === 'style') added.push(element as HTMLStyleElement);
            else if (element.childElementCount) added.push(...element.getElementsByTagName('style'));
          }
        }
        if (!added.length) return;
        copyStyles(added);
      });
      styleObserver.observe(sourceDocument.head, { childList: true, subtree: true });
    }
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
      originals.forEach(hideOriginalElement);
      for (const paragraph of root.querySelectorAll<HTMLElement>(':scope > p')) {
        if (
          root.ownerDocument.defaultView!.getComputedStyle(paragraph).display !== 'none' &&
          !paragraph.querySelector(
            'iframe, [data-bp-detached-panel], img, svg, video, audio, button, input, textarea',
          ) &&
          !paragraph.innerText.trim()
        ) {
          hideOriginalElement(paragraph);
        }
      }
    });
    target.value = shadow;
  } catch (error) {
    destroyPanel();
    console.error('[standalone-support-panel] mount failed', error);
  }
});
onBeforeUnmount(destroyPanel);
</script>
