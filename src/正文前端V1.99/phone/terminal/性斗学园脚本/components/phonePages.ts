import { defineAsyncComponent } from 'vue';
import type { ShittimAppIconKey } from '../../../subscreen-assets';
import { loadMomoEventIndex } from '../momotalk/data/eventCatalog';

// Each import also attaches its styles to the mounted phone roots.
export function loadOnce<T>(loader: () => Promise<T>) {
  let loaded: Promise<T> | undefined;
  return () => loaded ??= loader().catch(error => {
    loaded = undefined;
    throw error;
  });
}

const loadPageStyles = loadOnce(() => import(/* webpackChunkName: "phone-page-styles" */ './phonePageStyles'));
const loaders = {
  dashboard: loadOnce(() => import(/* webpackChunkName: "phone-page-dashboard" */ './pages/DashboardPage.vue')),
  profile: loadOnce(() => import(/* webpackChunkName: "phone-page-profile" */ './pages/ProfilePage.vue')),
  skills: loadOnce(() => import(/* webpackChunkName: "phone-page-skills" */ './pages/SkillPage.vue')),
  inventory: loadOnce(() => import(/* webpackChunkName: "phone-page-inventory" */ './pages/InventoryPage.vue')),
  quest: loadOnce(() => import(/* webpackChunkName: "phone-page-quest" */ './pages/QuestPage.vue')),
  relationship: loadOnce(() => import(/* webpackChunkName: "phone-page-relationship" */ './pages/RelationshipPage.vue')),
  backstreet: loadOnce(() => import(/* webpackChunkName: "phone-page-backstreet" */ '../momotalk/components/MomoTalkApp.vue')),
  map: loadOnce(() => import(/* webpackChunkName: "phone-page-map" */ './pages/MapPage.vue')),
  shop: loadOnce(() => import(/* webpackChunkName: "phone-page-shop" */ './pages/ShopPage.vue')),
  cg: loadOnce(() => import(/* webpackChunkName: "phone-page-cg" */ './pages/CGPage.vue')),
  settings: loadOnce(() => import(/* webpackChunkName: "phone-page-settings" */ './pages/SettingsPage.vue')),
} satisfies Record<ShittimAppIconKey, () => Promise<unknown>>;

export const DashboardPage = defineAsyncComponent(loaders.dashboard);
export const ProfilePage = defineAsyncComponent(loaders.profile);
export const SkillPage = defineAsyncComponent(loaders.skills);
export const InventoryPage = defineAsyncComponent(loaders.inventory);
export const QuestPage = defineAsyncComponent(loaders.quest);
export const RelationshipPage = defineAsyncComponent(loaders.relationship);
export const MomoTalkApp = defineAsyncComponent(loaders.backstreet);
export const MapPage = defineAsyncComponent(loaders.map);
export const ShopPage = defineAsyncComponent(loaders.shop);
export const CGPage = defineAsyncComponent(loaders.cg);
export const SettingsPage = defineAsyncComponent(loaders.settings);

let hoverPrewarmTimer: ReturnType<typeof setTimeout> | undefined;
let hoverPrewarmPage: ShittimAppIconKey | undefined;

export function cancelPhonePagePrewarm() {
  if (hoverPrewarmTimer !== undefined) {
    clearTimeout(hoverPrewarmTimer);
    hoverPrewarmTimer = undefined;
  }
  hoverPrewarmPage = undefined;
}

export function schedulePhonePagePrewarm(page: ShittimAppIconKey, delayMs = 130) {
  if (hoverPrewarmPage === page && hoverPrewarmTimer !== undefined) return;
  cancelPhonePagePrewarm();
  hoverPrewarmPage = page;
  hoverPrewarmTimer = setTimeout(() => {
    hoverPrewarmTimer = undefined;
    hoverPrewarmPage = undefined;
    void preparePhonePage(page).catch(() => {});
  }, delayMs);
}

export function preparePhonePage(page: ShittimAppIconKey) {
  cancelPhonePagePrewarm();
  if (page === 'backstreet') {
    void loadMomoEventIndex().catch(() => {});
  }
  return Promise.all([loadPageStyles(), loaders[page]()]);
}
