import aronaLoopUrl from './subscreen-assets/arona-loop.mp4?asset-url';
import aronaPosterUrl from './subscreen-assets/arona-poster.jpg?asset-url';
import nightVideoUrl from './subscreen-assets/moonrise.webm?asset-url';
import nightPosterUrl from './subscreen-assets/moonrise.webp?asset-url';
import nightBandUrl from './subscreen-assets/coast-band.webp?asset-url';
import coastPosterUrl from '../opening/admission/amami-rail.webp?asset-url';
import threeRuntimeUrl from './subscreen-assets/shittim-three-runtime.js?asset-url';
import iconBackstreet from './subscreen-assets/icons/backstreet.png?asset-url';
import iconCg from './subscreen-assets/icons/cg.png?asset-url';
import iconDashboard from './subscreen-assets/icons/dashboard.png?asset-url';
import iconInventory from './subscreen-assets/icons/inventory.png?asset-url';
import iconMap from './subscreen-assets/icons/map.png?asset-url';
import iconProfile from './subscreen-assets/icons/profile.png?asset-url';
import iconQuest from './subscreen-assets/icons/quest.png?asset-url';
import iconRelationship from './subscreen-assets/icons/relationship.png?asset-url';
import iconSettings from './subscreen-assets/icons/settings.png?asset-url';
import iconShop from './subscreen-assets/icons/shop.png?asset-url';
import iconSkills from './subscreen-assets/icons/skills.png?asset-url';

export type ShittimAppIconKey =
  | 'dashboard'
  | 'quest'
  | 'relationship'
  | 'backstreet'
  | 'map'
  | 'shop'
  | 'cg'
  | 'profile'
  | 'skills'
  | 'inventory'
  | 'settings';

export interface ShittimSubscreenAssets {
  videoUrl: string;
  posterUrl: string;
  nightVideoUrl: string;
  nightPosterUrl: string;
  nightBandUrl: string;
  coastPosterUrl: string;
  threeRuntimeUrl: string;
  icons: Record<ShittimAppIconKey, string>;
}

export const SHITTIM_SUBSCREEN_ASSETS: ShittimSubscreenAssets = {
  videoUrl: aronaLoopUrl,
  posterUrl: aronaPosterUrl,
  nightVideoUrl,
  nightPosterUrl,
  nightBandUrl,
  coastPosterUrl,
  threeRuntimeUrl,
  icons: {
    dashboard: iconDashboard,
    quest: iconQuest,
    relationship: iconRelationship,
    backstreet: iconBackstreet,
    map: iconMap,
    shop: iconShop,
    cg: iconCg,
    profile: iconProfile,
    skills: iconSkills,
    inventory: iconInventory,
    settings: iconSettings,
  },
};
