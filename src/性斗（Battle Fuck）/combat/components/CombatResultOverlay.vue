<template>
  <Teleport to="body">
    <div class="result-overlay">
      <div class="result-content">
        <h2 class="result-title" :class="phase">
          {{ yamadaHanakoEscapeDraw ? '平局' : phase === 'victory' ? '完全胜利' : '彻底败北' }}
        </h2>
        <p class="result-subtitle">{{ yamadaHanakoEscapeDraw ? '山田花子逃离了战场' : '战斗结束' }}</p>

        <!-- CG图片显示 -->
        <div v-if="cgImageUrl" class="cg-container">
          <img :src="cgImageUrl" :alt="cgDescription" class="cg-image" @error="$emit('imageError')" />
        </div>

        <button class="btn btn-process" @click="$emit('sendLog')">
          <svg
            xmlns="http://www.w3.org/2000/svg"
            width="20"
            height="20"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="2"
          >
            <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
          </svg>
          发送日志输出过程
        </button>
      </div>
    </div>
  </Teleport>
</template>

<script setup lang="ts">
defineProps<{
  phase: 'victory' | 'defeat';
  yamadaHanakoEscapeDraw: boolean;
  cgImageUrl: string | null;
  cgDescription: string;
}>();

defineEmits<{ imageError: []; sendLog: [] }>();
</script>

<style scoped lang="scss">
.btn {
  width: 100%;
  padding: 1rem;
  font-weight: 700;
  border-radius: 0.75rem;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 0.5rem;
  border: none;
  cursor: pointer;
  transition: all 0.3s;
  position: relative;
  overflow: hidden;
}

.btn-process {
  background: linear-gradient(135deg, #db2777, #ec4899);
  color: white;
  box-shadow:
    0 8px 24px rgba(219, 39, 119, 0.5),
    0 0 0 1px rgba(255, 255, 255, 0.1) inset;
  font-size: 1rem;
  font-weight: 700;
  letter-spacing: 0.05em;

  &:hover {
    background: linear-gradient(135deg, #ec4899, #f472b6);
    transform: translateY(-2px);
    box-shadow:
      0 12px 32px rgba(219, 39, 119, 0.6),
      0 0 0 1px rgba(255, 255, 255, 0.2) inset;
  }

  &:active {
    transform: translateY(0);
  }
}

.result-overlay {
  position: fixed;
  inset: 0;
  z-index: 50;
  background: rgba(0, 0, 0, 0.8);
  backdrop-filter: blur(20px);
  display: flex;
  align-items: flex-start;
  justify-content: center;
  padding: max(20px, env(safe-area-inset-top, 0px)) 20px calc(20px + env(safe-area-inset-bottom, 0px)) 20px;
  overflow-y: auto;
  -webkit-overflow-scrolling: touch;
  animation: fadeIn 0.3s ease;
}

.result-content {
  text-align: center;
  padding: 2.4rem 1.6rem;
  background: linear-gradient(135deg, rgba(15, 23, 42, 0.95), rgba(9, 9, 11, 0.98));
  border-radius: 1.2rem;
  border: 1px solid rgba(255, 255, 255, 0.1);
  box-shadow:
    0 20px 60px rgba(0, 0, 0, 0.8),
    0 0 0 1px rgba(255, 255, 255, 0.05) inset;
  backdrop-filter: blur(30px);
  max-width: 400px;
  width: 72%;
  position: relative;
  overflow: hidden;
  margin-top: 20px;
  margin-bottom: 20px;

  @media (min-height: 600px) {
    margin-top: max(40px, 10vh);
  }

  &::before {
    content: '';
    position: absolute;
    inset: 0;
    background: radial-gradient(circle at 50% 0%, rgba(255, 255, 255, 0.05), transparent 70%);
    pointer-events: none;
  }
}

.result-title {
  font-size: 4.5rem;
  font-weight: 900;
  margin-bottom: 1rem;
  letter-spacing: -0.05em;
  text-shadow: 0 0 40px currentColor;
  position: relative;
  z-index: 1;

  &.victory {
    background: linear-gradient(135deg, #fde047, #f59e0b, #f97316);
    -webkit-background-clip: text;
    -webkit-text-fill-color: transparent;
    background-clip: text;
    filter: drop-shadow(0 0 20px rgba(253, 224, 71, 0.5));
  }

  &.defeat {
    background: linear-gradient(135deg, #94a3b8, #64748b, #475569);
    -webkit-background-clip: text;
    -webkit-text-fill-color: transparent;
    background-clip: text;
    filter: drop-shadow(0 0 20px rgba(148, 163, 184, 0.3));
  }
}

.result-subtitle {
  font-size: 1.5rem;
  color: #cbd5e1;
  font-weight: 400;
  letter-spacing: 0.15em;
  margin-bottom: 2rem;
  text-transform: uppercase;
  position: relative;
  z-index: 1;
  opacity: 0.8;
}

.cg-container {
  width: 100%;
  max-width: 600px;
  margin: 0 auto 2rem;
  border-radius: 1rem;
  overflow: hidden;
  border: 2px solid rgba(255, 255, 255, 0.15);
  box-shadow: 0 8px 32px rgba(0, 0, 0, 0.5);
  position: relative;
  z-index: 1;

  @media (max-width: 640px) {
    max-width: 100%;
    margin-bottom: 1.5rem;
  }
}

.cg-image {
  width: 100%;
  height: auto;
  display: block;
  object-fit: contain;
  background: rgba(0, 0, 0, 0.3);
}

@keyframes fadeIn {
  from {
    opacity: 0;
  }
  to {
    opacity: 1;
  }
}
</style>
