import { inject, type ComputedRef, type InjectionKey } from 'vue';
import type { ShittimAppIconKey } from '../../../subscreen-assets';

export const HANDSET_CONTEXT: InjectionKey<{
  handheld: ComputedRef<boolean>;
  open: (page: ShittimAppIconKey) => Promise<void>;
}> = Symbol('skylink-handset');

export const useHandset = () => inject(HANDSET_CONTEXT)!;
