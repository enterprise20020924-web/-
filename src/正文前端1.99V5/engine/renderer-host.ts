import type { App as VueApp, Reactive } from 'vue';
import type { DeviceMode } from '../device-mode';
import type { ContentRendererContext } from '../types/content-renderer';
import { createNarrativeSourceRange, getNarrativeSlot } from './content-slot';

export type RendererState = {
  app: VueApp;
  data: Reactive<ContentRendererContext>;
  host: HTMLIFrameElement;
  layoutMode: DeviceMode;
  mesText: HTMLElement;
  originalContentVisible: boolean;
  resizeObserver: ResizeObserver | null;
  resizeFrame: number | null;
  destroy: () => void;
};

export type RendererHostOverlaySnapshot = {
  height: string;
  margin: string;
};

const RENDERER_HOST_EXPANDED_HEIGHT = 'clamp(480px, 68vw, 1040px)';
const RENDERER_HOST_MIN_EXPANDED_HEIGHT_PX = 320;
const RENDERER_HOST_HEIGHT_PADDING_PX = 0;
const RENDERER_HOST_MINIMIZED_HEIGHT = 'clamp(220px, 20vw, 280px)';
const RENDERER_PHONE_HOST_INITIAL_HEIGHT_PX = 720;
const RENDERER_PHONE_HOST_MIN_EXPANDED_HEIGHT_PX = 320;
const RENDERER_PHONE_HOST_MIN_FALLBACK_HEIGHT_PX = 640;
const RENDERER_PHONE_HOST_MAX_FALLBACK_HEIGHT_PX = 960;
const RENDERER_PHONE_HOST_FALLBACK_ASPECT_RATIO = 16 / 9;
const RENDERER_PHONE_HOST_MINIMIZED_MIN_HEIGHT_PX = 218;
const RENDERER_PHONE_HOST_MINIMIZED_MAX_HEIGHT_PX = 286;
const RENDERER_HOST_EXPANDED_MARGIN = '0px';
const RENDERER_HOST_MINIMIZED_MARGIN = '0.35rem 0 0.65rem';
const internallyMutatingMessages = new WeakSet<HTMLElement>();
const LEAN_RENDERER_IFRAME_SRCDOC =
  '<!DOCTYPE html><html><head><meta charset="utf-8"><style>*,*::before,*::after{box-sizing:border-box;}html,body{margin:0!important;padding:0;overflow:hidden!important;max-width:100%!important;}</style></head><body></body></html>';

export function createLeanScriptIframe(): JQuery<HTMLIFrameElement> {
  return $('<iframe>').attr({
    script_id: getScriptId(),
    frameborder: 0,
    srcdoc: LEAN_RENDERER_IFRAME_SRCDOC,
  }) as JQuery<HTMLIFrameElement>;
}

export function createRendererHost(messageId: number, layoutMode: DeviceMode) {
  const $host = createLeanScriptIframe()
    .attr('id', getRendererHostId(messageId))
    .css({
      border: 0,
      display: 'block',
      width: '100%',
      'max-width': '100%',
      height: layoutMode === 'phone' ? `${RENDERER_PHONE_HOST_INITIAL_HEIGHT_PX}px` : RENDERER_HOST_EXPANDED_HEIGHT,
      margin: RENDERER_HOST_EXPANDED_MARGIN,
    });

  setRendererHostInitialHeight($host[0], layoutMode);
  return $host;
}

export function getRendererHostId(messageId: number) {
  return `baipo-content-renderer-${messageId}`;
}

export function removeRendererHosts($messageElement: JQuery<HTMLElement>, messageId: number) {
  runWithSuppressedMessageMutation($messageElement[0], () => {
    $messageElement.find(`iframe#${getRendererHostId(messageId)}`).remove();
  });
}

export function placeRendererHostInContentSlot(host: HTMLIFrameElement, mesText: HTMLElement) {
  return runWithSuppressedMessageMutation(mesText, () => {
    const slot = getNarrativeSlot(mesText);
    if (slot === null) return false;
    // Reparenting an existing iframe reloads its document. Leave an installed host in place.
    if (host.parentElement !== slot) slot.append(host);
    return true;
  });
}

export function restoreHiddenContent(messageId: number, root: HTMLElement) {
  runWithSuppressedMessageMutation(root, () => {
    root.querySelectorAll<HTMLElement>(getHiddenContentSelector(messageId)).forEach(wrapper => {
      wrapper.replaceWith(...Array.from(wrapper.childNodes));
    });
  });
}

export function hasHiddenContentForRenderer(messageId: number, mesText: HTMLElement) {
  return mesText.querySelector(getHiddenContentSelector(messageId)) !== null;
}

export function setHiddenContentVisibleForRenderer(messageId: number, mesText: HTMLElement, visible: boolean) {
  runWithSuppressedMessageMutation(mesText, () => {
    mesText.querySelectorAll<HTMLElement>(getHiddenContentSelector(messageId)).forEach(wrapper => {
      wrapper.style.display = visible ? 'contents' : 'none';
    });
  });
}

export function setRendererHostMinimized(state: RendererState, minimized: boolean) {
  const { host, layoutMode } = state;
  host.style.margin = minimized ? RENDERER_HOST_MINIMIZED_MARGIN : RENDERER_HOST_EXPANDED_MARGIN;
  if (minimized) {
    host.style.height =
      layoutMode === 'phone' ? `${getRendererPhoneMinimizedHeight(host)}px` : RENDERER_HOST_MINIMIZED_HEIGHT;
    return;
  }

  syncRendererHostExpandedHeight(host, layoutMode);
}

export function expandRendererHostForOverlay(host: HTMLIFrameElement): RendererHostOverlaySnapshot {
  const snapshot = {
    height: host.style.height,
    margin: host.style.margin,
  };
  host.style.height = RENDERER_HOST_EXPANDED_HEIGHT;
  host.style.margin = RENDERER_HOST_EXPANDED_MARGIN;
  return snapshot;
}

export function restoreRendererHostAfterOverlay(host: HTMLIFrameElement, snapshot: RendererHostOverlaySnapshot) {
  host.style.height = snapshot.height;
  host.style.margin = snapshot.margin;
}

export function scheduleRendererHostHeightSync(state: RendererState) {
  if (state.originalContentVisible || state.resizeFrame !== null) {
    return;
  }

  state.resizeFrame = window.requestAnimationFrame(() => {
    state.resizeFrame = null;
    if (!state.originalContentVisible && isNodeConnectedToItsDocument(state.host)) {
      syncRendererHostExpandedHeight(state.host, state.layoutMode);
    }
  });
}

export function installRendererHostAutoResize(state: RendererState) {
  state.resizeObserver?.disconnect();
  state.resizeObserver = null;

  const documentElement = state.host.contentDocument?.documentElement;
  const body = state.host.contentDocument?.body;
  const ResizeObserverCtor = state.host.contentWindow?.ResizeObserver ?? window.ResizeObserver;
  if (documentElement == null || body == null || ResizeObserverCtor === undefined) {
    syncRendererHostExpandedHeight(state.host, state.layoutMode);
    return;
  }

  const observer = new ResizeObserverCtor(() => scheduleRendererHostHeightSync(state));
  observer.observe(documentElement);
  observer.observe(body);
  state.resizeObserver = observer;
  syncRendererHostExpandedHeight(state.host, state.layoutMode);
  window.setTimeout(() => scheduleRendererHostHeightSync(state), 120);
  window.setTimeout(() => scheduleRendererHostHeightSync(state), 480);
}

export function hideDisplayedContentForRenderer(messageId: number, mesText: HTMLElement) {
  return runWithSuppressedMessageMutation(mesText, () => {
    if (hasHiddenContentForRenderer(messageId, mesText)) return true;

    const range = createNarrativeSourceRange(mesText);
    if (range === null) {
      return false;
    }

    const hiddenWrapper = mesText.ownerDocument.createElement('span');
    hiddenWrapper.dataset.baipoContentRendererHidden = String(messageId);
    hiddenWrapper.style.display = 'none';
    hiddenWrapper.append(range.extractContents());
    range.insertNode(hiddenWrapper);

    return true;
  });
}

export function isNodeConnectedToItsDocument(node: Node) {
  return node.ownerDocument.contains(node);
}

export function getMessageElementFromNode(node: Node): HTMLElement | null {
  return getElementFromNode(node)?.closest<HTMLElement>('.mes') ?? null;
}

export function getMessageIdFromElement(messageElement: Element | null) {
  return Number(messageElement?.getAttribute('mesid') ?? 'NaN');
}

export function isRenderableMessageElement(messageElement: Element | null): messageElement is HTMLElement {
  return messageElement?.matches(".mes[is_user='false'][is_system='false']") ?? false;
}

export function runWithSuppressedMessageMutation<T>(node: Node | undefined, action: () => T): T {
  const messageElement = node === undefined ? null : getMessageElementFromNode(node);
  if (messageElement !== null) {
    internallyMutatingMessages.add(messageElement);
  }

  try {
    return action();
  } finally {
    if (messageElement !== null) {
      setTimeout(() => internallyMutatingMessages.delete(messageElement), 0);
    }
  }
}

export function isInternalRendererMutation(mutation: MutationRecord) {
  const messageElement = getMessageElementFromNode(mutation.target);
  return messageElement !== null && internallyMutatingMessages.has(messageElement);
}

export function mutationTouchesMessageList(mutation: MutationRecord) {
  return [...mutation.addedNodes, ...mutation.removedNodes].some(node => {
    const element = getElementFromNode(node);
    return element?.matches('.mes') === true || (element != null && element.querySelector('.mes') !== null);
  });
}

function getHiddenContentSelector(messageId: number) {
  return `[data-baipo-content-renderer-hidden="${messageId}"]`;
}

function clampNumber(value: number, minimum: number, maximum: number) {
  return Math.min(maximum, Math.max(minimum, value));
}

function getRendererPhoneFallbackHeight(host: HTMLIFrameElement) {
  const measuredWidth = host.getBoundingClientRect().width;
  const referenceWidth = measuredWidth > 0 ? measuredWidth : 390;
  return clampNumber(
    Math.ceil(referenceWidth * RENDERER_PHONE_HOST_FALLBACK_ASPECT_RATIO + RENDERER_HOST_HEIGHT_PADDING_PX),
    RENDERER_PHONE_HOST_MIN_FALLBACK_HEIGHT_PX,
    RENDERER_PHONE_HOST_MAX_FALLBACK_HEIGHT_PX,
  );
}

function getRendererPhoneMinimizedHeight(host: HTMLIFrameElement) {
  const measuredWidth = host.getBoundingClientRect().width;
  const referenceWidth = measuredWidth > 0 ? measuredWidth : 390;
  return clampNumber(
    Math.ceil(referenceWidth * 0.58),
    RENDERER_PHONE_HOST_MINIMIZED_MIN_HEIGHT_PX,
    RENDERER_PHONE_HOST_MINIMIZED_MAX_HEIGHT_PX,
  );
}

function setRendererHostInitialHeight(host: HTMLIFrameElement, layoutMode: DeviceMode) {
  host.style.height =
    layoutMode === 'phone' ? `${getRendererPhoneFallbackHeight(host)}px` : RENDERER_HOST_EXPANDED_HEIGHT;
}

function measureRendererHostContentHeight(host: HTMLIFrameElement) {
  const body = host.contentDocument?.body;
  if (body == null) {
    return null;
  }

  const bodyTop = body.getBoundingClientRect().top;
  const childBottoms = Array.from(body.children).map(child => child.getBoundingClientRect().bottom - bodyTop);
  const measuredHeight = Math.max(0, ...childBottoms);
  return measuredHeight > 0 ? Math.ceil(measuredHeight) : body.scrollHeight;
}

function syncRendererHostExpandedHeight(host: HTMLIFrameElement, layoutMode: DeviceMode) {
  const measuredHeight = measureRendererHostContentHeight(host);
  const minimumExpandedHeight =
    layoutMode === 'phone' ? RENDERER_PHONE_HOST_MIN_EXPANDED_HEIGHT_PX : RENDERER_HOST_MIN_EXPANDED_HEIGHT_PX;
  const nextHeight =
    measuredHeight === null
      ? layoutMode === 'phone'
        ? `${getRendererPhoneFallbackHeight(host)}px`
        : RENDERER_HOST_EXPANDED_HEIGHT
      : `${Math.max(minimumExpandedHeight, measuredHeight + RENDERER_HOST_HEIGHT_PADDING_PX)}px`;
  if (host.style.height !== nextHeight) host.style.height = nextHeight;
  if (host.style.margin !== RENDERER_HOST_EXPANDED_MARGIN) host.style.margin = RENDERER_HOST_EXPANDED_MARGIN;
}

function getElementFromNode(node: Node): Element | null {
  return node.nodeType === Node.ELEMENT_NODE ? (node as Element) : node.parentElement;
}
