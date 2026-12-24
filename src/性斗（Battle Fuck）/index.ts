// @no-production-source-map
// @tavern-regex-safe
import { initializeEmbeddedCombatContext, releaseCombatImageCache } from './integration/embedded-context';

const context = await initializeEmbeddedCombatContext();
try {
  const { mountCombatPage } = await import('./combat-page');
  mountCombatPage(context?.ready);
} catch (error) {
  releaseCombatImageCache();
  context?.failed?.(error);
  throw error;
}
