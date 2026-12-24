import { onBeforeUnmount, ref, watch } from 'vue';

/**
 * 让数字平滑滚到新值。根节点是 reduced 动效时直接跳值，不做补间。
 */
export function useTween(source: () => number, duration = 360) {
  const value = ref(source());
  let frame = 0;

  const reduced = () => document.querySelector('.am-root')?.getAttribute('data-motion') === 'reduced';

  watch(source, (target, from) => {
    cancelAnimationFrame(frame);
    if (duration <= 0 || reduced()) {
      value.value = target;
      return;
    }
    const started = performance.now();
    const tick = (now: number) => {
      const progress = Math.min(1, (now - started) / duration);
      value.value = from + (target - from) * (1 - Math.pow(1 - progress, 3));
      if (progress < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
  });

  onBeforeUnmount(() => cancelAnimationFrame(frame));
  return value;
}
