<template>
  <Teleport v-if="portalTarget" :to="portalTarget">
    <section class="amami-talent-view" :class="{ 'is-resting': resting, 'pocket-skies': handheld }" aria-label="天赋星盘">
      <video
        ref="film"
        class="pelagic-film"
        :poster="still"
        muted
        loop
        playsinline
        disablepictureinpicture
        preload="none"
        aria-hidden="true"
      ></video>
      <div ref="mountEl" class="amami-talent-mount" :aria-busy="phase === 'loading'"></div>
      <div v-if="phase !== 'ready'" class="amami-talent-loading" :class="{ 'is-error': phase === 'error' }">
        <svg class="amami-talent-loading-star" viewBox="0 0 80 80" fill="none" aria-hidden="true">
          <circle cx="40" cy="40" r="31" stroke="currentColor" stroke-width=".7" stroke-dasharray="2 5" />
          <path d="M40 10 46 33 70 40 46 46 40 70 34 46 10 40 34 33Z" stroke="currentColor" stroke-width="1.3" />
          <path d="m40 27 13 13-13 13-13-13Z" stroke="currentColor" stroke-width=".7" />
        </svg>
        <p :role="phase === 'error' ? 'alert' : 'status'">
          {{ phase === 'error' ? '星盘暂时未能展开' : '正在展开星轨' }}
        </p>
        <div class="amami-talent-loading-actions">
          <button v-if="phase === 'error'" type="button" class="is-primary" @click="retry">重新展开</button>
          <button type="button" @click="requestClose">{{ handheld ? '返回' : '返回正文' }}</button>
        </div>
      </div>
    </section>
  </Teleport>
</template>

<script lang="ts">
import { loadStylesheets } from '../engine/style-sync';
import { getAmamiVectorGzip, loadAmamiVector } from '../vector/amami-vector';
import viewStyles from './talent-view.css?asset-url';
import tideStyles from './pelagic.css?asset-url';
import pocketStyles from './stellar-phone.css?asset-url';
import background from './pelagic.webm?asset-url';
import still from './pelagic.webp?asset-url';

type MountAstrolabe = (
  container: HTMLElement,
  options: {
    identity: string;
    onClose: () => void;
    loadVector: typeof loadAmamiVector;
    vectorGzip: string;
    pelagic: boolean;
    handheld: boolean;
  },
) => { unmount(): void };
declare const __ASTROLABE_PAGE__: { entry: string; css: string[] };
const page = __ASTROLABE_PAGE__;
const moduleUrl = __webpack_public_path__ + page.entry;
const styleUrls = page.css.map(file => __webpack_public_path__ + file);
let astrolabeModulePromise: Promise<{ mountAstrolabe: MountAstrolabe }> | undefined;
let prewarmedAstrolabe = false;

function loadAstrolabeModule(): Promise<{ mountAstrolabe: MountAstrolabe }> {
  return (astrolabeModulePromise ??= import(/* webpackIgnore: true */ moduleUrl).catch(error => {
    astrolabeModulePromise = undefined;
    throw error;
  }));
}

export function prewarmAstrolabeAssets() {
  if (prewarmedAstrolabe || typeof document === 'undefined' || !document.head) return;
  prewarmedAstrolabe = true;
  const appendHint = (rel: string, href: string, as?: string) => {
    const link = document.createElement('link');
    link.rel = rel;
    if (as) link.as = as;
    link.href = href;
    document.head.append(link);
  };
  appendHint('modulepreload', moduleUrl);
  for (const href of [viewStyles, ...styleUrls, tideStyles]) appendHint('prefetch', href, 'style');
}
</script>

<script setup lang="ts">
import { nextTick, onBeforeUnmount, onMounted, ref, shallowRef } from 'vue';
import { bindStageSafeArea } from '../fullscreen/stage-safe-area';
import { usePhonePresentation } from '../fullscreen/fullscreen-controller';
import { resolveAdmissionIdentity } from '../../性斗学园测试版/shared/admissionIdentity';
const props = defineProps<{ frameElement: HTMLElement | null }>();
const emit = defineEmits<{ close: [] }>();
const handheld = usePhonePresentation();
const portalTarget = shallowRef<ShadowRoot | null>(null);
const mountEl = ref<HTMLElement | null>(null);
const film = ref<HTMLVideoElement | null>(null);
const resting = ref(true);
let stopPlayback: (() => void) | undefined;
function watchFilm(clip: HTMLVideoElement) {
  const doc = clip.ownerDocument;
  const win = doc.defaultView!;
  const quiet = win.matchMedia('(prefers-reduced-motion: reduce)');
  let visible = false;
  function sync() {
    resting.value = doc.hidden || !visible || quiet.matches;
    if (resting.value) {
      clip.pause();
      return;
    }
    if (!clip.getAttribute('src')) clip.src = background;
    clip.play().catch(error => {
      if (['NotAllowedError', 'AbortError', 'NotSupportedError'].includes(error.name)) return;
      console.error('[天赋星盘] 星海播放失败', error);
    });
  }
  const observer = new win.IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    sync();
  });
  observer.observe(clip);
  doc.addEventListener('visibilitychange', sync);
  quiet.addEventListener('change', sync);
  return () => {
    observer.disconnect();
    doc.removeEventListener('visibilitychange', sync);
    quiet.removeEventListener('change', sync);
    clip.pause();
    clip.removeAttribute('src');
    clip.load();
  };
}
const phase = ref<'loading' | 'ready' | 'error'>('loading');
let mountedAstrolabe: ReturnType<MountAstrolabe> | undefined;
let stopSafeArea: (() => void) | undefined;
let portalHost: HTMLElement | null = null;
let styleRoot: ShadowRoot;
let loadAttempt = 0;
let loadTimer: number | undefined;
let disposed = false;
let closeRequested = false;

function requestClose() {
  if (disposed || closeRequested) return;
  closeRequested = true;
  emit('close');
}
async function openAstrolabe() {
  const attempt = ++loadAttempt;
  const win = portalHost!.ownerDocument.defaultView ?? window;
  win.clearTimeout(loadTimer);
  loadTimer = win.setTimeout(() => {
    phase.value = 'error';
  }, 12000);
  try {
    const [bundle] = await Promise.all([
      loadAstrolabeModule(),
      loadStylesheets(styleRoot, [viewStyles, ...styleUrls, tideStyles, ...(handheld.value ? [pocketStyles] : [])]),
    ]);
    if (disposed || attempt !== loadAttempt || !mountEl.value) return;
    mountedAstrolabe = bundle.mountAstrolabe(mountEl.value, {
      identity: resolveAdmissionIdentity(getVariables({ type: 'chat' })),
      pelagic: true,
      handheld: handheld.value,
      onClose: requestClose,
      loadVector: loadAmamiVector,
      vectorGzip: getAmamiVectorGzip(),
    });
    phase.value = 'ready';
  } catch (error) {
    if (!disposed && attempt === loadAttempt) {
      console.error('[talent-star]', error);
      phase.value = 'error';
    }
  } finally {
    if (attempt === loadAttempt) win.clearTimeout(loadTimer);
  }
}
function retry() {
  if (phase.value !== 'error') return;
  phase.value = 'loading';
  void openAstrolabe();
}
function closeDuringLoad(event: KeyboardEvent) {
  if (phase.value !== 'ready' && event.key === 'Escape' && !event.defaultPrevented) {
    event.preventDefault();
    requestClose();
  }
}
onMounted(async () => {
  const frame = props.frameElement;
  if (!frame) return;
  const targetDocument = frame.ownerDocument;
  portalHost = targetDocument.createElement('div');
  portalHost.className = 'amami-talent-portal';
  const shadow = portalHost.attachShadow({ mode: 'open' });
  styleRoot = shadow;
  portalHost.style.visibility = 'hidden';
  frame.append(portalHost);
  portalTarget.value = shadow;
  targetDocument.addEventListener('keydown', closeDuringLoad);
  await nextTick();
  if (disposed) return;
  stopSafeArea = bindStageSafeArea(portalHost, () => mountEl.value);
  const viewStyleJob = loadStylesheets(shadow, [viewStyles, tideStyles]);
  const chart = openAstrolabe();
  try {
    await viewStyleJob;
  } catch (error) {
    console.error('[talent-star]', error);
    phase.value = 'error';
    return;
  } finally {
    if (!disposed) portalHost.style.visibility = '';
  }
  if (!disposed && film.value) stopPlayback = watchFilm(film.value);
  await chart;
});
onBeforeUnmount(() => {
  disposed = true;
  portalHost?.ownerDocument.defaultView?.clearTimeout(loadTimer);
  portalHost?.ownerDocument.removeEventListener('keydown', closeDuringLoad);
  mountedAstrolabe?.unmount();
  stopPlayback?.();
  stopSafeArea?.();
  portalHost?.remove();
});
</script>
