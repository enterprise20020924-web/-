// Stub exports used only by tools/build-narrative-maintenance.mjs so the fork maintenance
// script omits the legacy phone UI and duplicate prompt/updater code managed by V1.99.
export default {};
export function installBackstreetMainPromptInjector() {
  return () => {};
}
export function registerScriptUpdateGlobals() {}
export function scheduleScriptUpdateCheck() {}
