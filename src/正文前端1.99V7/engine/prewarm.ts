const DEFAULT_HOVER_DELAY_MS = 130;

let campusMapWarmup: Promise<unknown> | undefined;
let talentStarWarmup: Promise<unknown> | undefined;
let compactDataScheduled = false;

export function createHoverPrewarmer(trigger: () => void, delayMs = DEFAULT_HOVER_DELAY_MS) {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const cancel = () => {
    if (timer !== undefined) {
      clearTimeout(timer);
      timer = undefined;
    }
  };
  const arm = () => {
    if (timer !== undefined) return;
    timer = setTimeout(() => {
      timer = undefined;
      trigger();
    }, delayMs);
  };
  return { arm, cancel };
}

export function prewarmCampusMap() {
  campusMapWarmup ??= import(/* webpackChunkName: "campus-map" */ '../map/CampusMapDialog.vue').catch(() => {
    campusMapWarmup = undefined;
  });
  return campusMapWarmup;
}

export function prewarmTalentStar() {
  talentStarWarmup ??= import(/* webpackChunkName: "talent-star" */ '../talent/TalentStarView.vue')
    .then(mod => {
      mod.prewarmAstrolabeAssets?.();
    })
    .catch(() => {
      talentStarWarmup = undefined;
    });
  return talentStarWarmup;
}

export function scheduleIdleCompactDataPrewarm() {
  if (compactDataScheduled) return;
  compactDataScheduled = true;
  const run = () => {
    void import('../compact-data')
      .then(mod => Promise.allSettled([mod.loadCharacterStats(), mod.loadCharacterSkills()]))
      .catch(() => {
        compactDataScheduled = false;
      });
  };
  const idle = (
    globalThis as typeof globalThis & {
      requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
    }
  ).requestIdleCallback;
  if (typeof idle === 'function') idle(run, { timeout: 2500 });
  else setTimeout(run, 1200);
}
