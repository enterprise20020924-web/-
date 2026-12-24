import { ref, readonly } from 'vue';

// One battle has its own document and one timebase. Hidden time never becomes a turn delay.
type Entry = { callback: () => void; left: number; began: number; timer: number };
export function createArenaClock() {
  const tasks = new Map<number, Entry>();
  const paused = ref(false);
  let next = 0,
    pauseAt = 0,
    elapsedPause = 0;
  const now = () => (paused.value ? pauseAt : performance.now()) - elapsedPause;
  function arm(id: number, task: Entry) {
    task.began = performance.now();
    task.timer = window.setTimeout(() => {
      tasks.delete(id);
      task.callback();
    }, task.left);
  }
  function later(callback: () => void, ms = 0) {
    const id = ++next;
    const task = { callback, left: ms, began: 0, timer: 0 };
    tasks.set(id, task);
    if (!paused.value) arm(id, task);
    return id;
  }
  function cancel(id: number) {
    const task = tasks.get(id);
    if (!task) return;
    window.clearTimeout(task.timer);
    tasks.delete(id);
  }
  function pause() {
    if (paused.value) return;
    pauseAt = performance.now();
    paused.value = true;
    tasks.forEach(task => {
      window.clearTimeout(task.timer);
      task.left = Math.max(0, task.left - (pauseAt - task.began));
    });
  }
  function resume() {
    if (!paused.value) return;
    elapsedPause += performance.now() - pauseAt;
    paused.value = false;
    tasks.forEach((task, id) => arm(id, task));
  }
  const wait = (delay: number) => new Promise<void>(resolve => later(resolve, delay));
  const awake = () => (paused.value ? wait(0) : Promise.resolve());
  function dispose() {
    tasks.forEach(t => window.clearTimeout(t.timer));
    tasks.clear();
  }
  return { paused: readonly(paused), now, later, cancel, pause, resume, wait, awake, dispose };
}
export const arenaClock = createArenaClock();
