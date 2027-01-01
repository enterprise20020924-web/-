import { defineSyncedAsyncComponent } from '../engine/style-sync';

export const CrowdPortrait = defineSyncedAsyncComponent(
  () => import(/* webpackChunkName: "crowd-ink" */ './CrowdPortrait.vue'),
);
