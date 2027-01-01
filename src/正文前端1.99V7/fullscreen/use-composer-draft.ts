import { computed, ref, watchSyncEffect } from 'vue';

export function useComposerDraft(readDraft: () => string) {
  const input = ref<HTMLTextAreaElement | null>(null);
  const hasDraft = computed(() => readDraft().trim().length > 0);
  watchSyncEffect(() => {
    const field = input.value;
    if (!field) return;
    const value = readDraft();
    // 本地输入已写入原生控件，回写会打断组合输入和光标选区。
    if (field.value !== value) field.value = value;
  });
  return { input, hasDraft };
}
