// @no-production-source-map
// @tavern-regex-safe
// @no-ci
import { initializeEmbeddedCombatContext } from './integration/embedded-context';

const context = await initializeEmbeddedCombatContext();
try {
  const { mountCombatPage } = await import('./combat-page');
  mountCombatPage(context?.ready);
} catch (error) {
  context?.failed?.(error);
  throw error;
}
