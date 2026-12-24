import { inject, ref, type InjectionKey, type Ref } from 'vue';

export type ShittimSubpageDomain = 'shittim' | 'momotalk' | 'pass' | 'vault' | 'recruit' | 'radar';
export type ShittimPulseTone = 'cyan' | 'gold' | 'pink' | 'rainbow';

export interface ShittimDockedContext {
  isDocked: Ref<boolean>;
  theme: Ref<'aqua' | 'midnight'>;
  currentPage: Ref<string>;
  triggerPulse: (tone?: ShittimPulseTone) => void;
}

export const SHITTIM_DOCKED_CONTEXT_KEY: InjectionKey<ShittimDockedContext> = Symbol('shittim-docked-context');

export function useShittimDockedContext(): ShittimDockedContext {
  return inject(
    SHITTIM_DOCKED_CONTEXT_KEY,
    () => ({
      isDocked: ref(false),
      theme: ref<'aqua' | 'midnight'>('aqua'),
      currentPage: ref('home'),
      triggerPulse: () => {},
    }),
    true,
  );
}
