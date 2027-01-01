import { ref, shallowReactive, shallowRef, watch, type EffectScope } from 'vue';
import { loadBackstreetGenerationSettings, saveBackstreetGenerationSettings } from '../phone/backstreetGenerationSettings';
import { loadNovelAiImageSettings, saveNovelAiImageSettings } from '../phone/novelAiImageSettings';
import { loadSecondaryPhoneApiSettings, saveSecondaryPhoneApiSettings } from '../phone/phoneApiSettings';
import type { createPhoneSettingsWrites } from './phonePreferences';

export interface PhoneSettingsSession {
  scope: EffectScope;
  writes: ReturnType<typeof createPhoneSettingsWrites>;
  draft?: ReturnType<typeof createDraft>;
}

// A connection test or image request can finish after leaving Settings. Its edits belong to this phone.
export function usePhoneSettingsDraft(session: PhoneSettingsSession) {
  return session.draft ??= session.scope.run(() => createDraft(session.writes))!;
}

function createDraft(writes: PhoneSettingsSession['writes']) {
  const secondaryPhoneApi = shallowReactive(loadSecondaryPhoneApiSettings());
  const secondaryApiModelOptions = shallowRef(secondaryPhoneApi.models);
  const backstreetGeneration = shallowReactive(loadBackstreetGenerationSettings());
  const novelAiImage = shallowReactive(loadNovelAiImageSettings());
  watch(secondaryPhoneApi, saveSecondaryPhoneApiSettings);
  watch(backstreetGeneration, writes.bind(backstreetGeneration, loadBackstreetGenerationSettings, saveBackstreetGenerationSettings));
  watch(novelAiImage, writes.bind(novelAiImage, loadNovelAiImageSettings, saveNovelAiImageSettings));
  watch([() => secondaryPhoneApi.model, () => secondaryPhoneApi.models], ([model, models]) => {
    secondaryApiModelOptions.value = model ? Array.from(new Set([model, ...models])) : models;
  });

  return {
    secondaryPhoneApi, secondaryApiModelOptions, backstreetGeneration, novelAiImage,
    secondaryApiStatus: ref(''), isSecondaryApiTesting: ref(false),
    novelAiImageStatus: ref(''), isNovelAiImageTesting: ref(false),
    resetSettingTargets: shallowReactive({ display: true, backstreet: false, image: false }),
    cheatCodeInput: ref(''), cheatCodeStatus: ref(''), cheatCodeStatusOk: ref(false), isRedeemingCheatCode: ref(false),
  };
}
