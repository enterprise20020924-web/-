<template>
  <div class="bp-fs-phone-cradle">
    <div ref="mountHost" class="bp-fs-phone-mount"></div>
    <div v-if="phase !== 'ready'" class="bp-fs-phone-loading" role="status">
      <svg class="bp-fs-phone-spinner" viewBox="0 0 48 48" fill="none" aria-hidden="true">
        <circle cx="24" cy="24" r="19" stroke="currentColor" stroke-opacity=".22" stroke-width="2.5" />
        <path d="M24 5a19 19 0 0 1 19 19" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" />
      </svg>
      <span>{{ phase === 'error' ? '终端加载受阻，可切换至个人信息查看' : phonePresentation ? '正在连接学园终端' : '正在连接 SKYLINK 学园终端' }}</span>
      <button v-if="phase === 'error'" type="button" class="bp-fs-phone-retry" @click="mountPhoneSubscreen">
        重新连接
      </button>
    </div>
  </div>
</template>

<script setup lang="ts">
import { usePhonePresentation } from './fullscreen-controller';
import { onBeforeUnmount, onMounted, ref, watch } from 'vue';
import type { ShittimPersonalInfoActions, ShittimPersonalInfoSnapshot } from '../phone/personal-info-bridge';
import { mountDockedSkylinkPhone } from '../phone/runtime';
import { SHITTIM_SUBSCREEN_ASSETS } from '../phone/subscreen-assets';

const props = withDefaults(
  defineProps<{
    active?: boolean;
    suspended?: boolean;
    handsetBar?: HTMLElement;
    personalInfo?: ShittimPersonalInfoSnapshot;
    personalInfoActions?: ShittimPersonalInfoActions;
  }>(),
  {
    active: true,
    suspended: false,
  },
);

const emit = defineEmits<{
  'switch-overview': [];
}>();

const phonePresentation = usePhonePresentation();

const mountHost = ref<HTMLElement | null>(null);
const phase = ref<'loading' | 'ready' | 'error'>('loading');
let mountedHandle: Awaited<ReturnType<typeof mountDockedSkylinkPhone>>;
let unmounted = false;

async function mountPhoneSubscreen() {
  if (!mountHost.value) return;
  phase.value = 'loading';
  mountedHandle?.dispose();
  mountedHandle = undefined;
  try {
    const handle = await mountDockedSkylinkPhone(mountHost.value, {
      onClose: () => emit('switch-overview'),
      handheld: phonePresentation.value,
      handsetBar: props.handsetBar,
      active: props.active,
      suspended: props.suspended,
      assets: SHITTIM_SUBSCREEN_ASSETS,
      personalInfo: props.personalInfo,
      personalInfoActions: props.personalInfoActions,
    });
    if (unmounted) {
      handle?.dispose();
      return;
    }
    if (!handle) {
      phase.value = 'error';
      return;
    }
    mountedHandle = handle;
    mountedHandle.setActive?.(props.active);
    mountedHandle.setSuspended?.(props.suspended);
    mountedHandle.setPersonalInfo?.(props.personalInfo);
    phase.value = 'ready';
  } catch (error) {
    console.error('[正文前端] 挂载右侧副屏小手机失败:', error);
    if (!unmounted) phase.value = 'error';
  }
}

watch(
  () => props.active,
  active => {
    mountedHandle?.setActive?.(active);
  },
);

watch(
  () => props.suspended,
  suspended => {
    mountedHandle?.setSuspended?.(suspended);
  },
);

watch(() => props.personalInfo, next => mountedHandle?.setPersonalInfo?.(next));

onMounted(() => {
  void mountPhoneSubscreen();
});

onBeforeUnmount(() => {
  unmounted = true;
  mountedHandle?.dispose();
  mountedHandle = undefined;
});
</script>
