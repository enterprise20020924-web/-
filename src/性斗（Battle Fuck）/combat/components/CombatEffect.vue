<template>
  <Teleport to="body">
    <Transition name="effect-fade">
      <div v-if="show" class="combat-effect" :class="type">
        <div class="effect-content">
          <svg
            class="effect-icon"
            width="1em"
            height="1em"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="1.75"
            stroke-linecap="round"
            stroke-linejoin="round"
            aria-hidden="true"
          >
            <path :d="paths[type]" />
          </svg>
          <div class="effect-text">{{ textMap[type] }}</div>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>

<script setup lang="ts">
defineProps<{
  type: 'critical' | 'partial-dodge' | 'dodge' | 'climax' | 'victory' | 'defeat' | 'escape-success' | 'escape-failure';
  show: boolean;
}>();

const paths = {
  critical: 'M13 2 9 9 3 7l3 6-4 5 8-1 4 5 1-7 7-2-6-4 2-5-5 3Z',
  'partial-dodge': 'M3 7h12a3 3 0 1 0-3-3M2 12h17a3 3 0 0 1 0 6M4 17h7a2 2 0 1 1-2 2',
  dodge: 'm9 4 2.2 6.5L18 13l-6.8 2.4L9 22l-2.2-6.6L1 13l5.8-2.5ZM19 2l1 3 3 1-3 1-1 3-1-3-3-1 3-1Z',
  climax:
    'M13 3c5 0 9 4 9 8 0 5-5 9-11 9-5 0-9-2-9-6 0-3 4-6 8-6m3 0 1.2 3.4L18 13l-3.8 1.4L13 18l-1.2-3.6L8 13l3.8-1.6Z',
  victory: 'M7 3h10v5a5 5 0 0 1-10 0ZM7 5H3v2a4 4 0 0 0 5 4m9-6h4v2a4 4 0 0 1-5 4m-4 2v6m-5 2h10m-8-2h6',
  defeat: 'M12 21 3.5 13C-1 7 6 1 11 6l1 1 2-2c5-4 11 3 6 8Zm1-15-3 5 4 1-3 5',
  'escape-success': 'M9 14l-2 2a3 3 0 0 1-4-4l3-3a3 3 0 0 1 4 0m5 1 2-2a3 3 0 0 0-4-4l-3 3m1 6 3-2m1 5 2 3m0-6 4 1',
  'escape-failure': 'm9 15 6-6m-4 7-3 3a4 4 0 0 1-6-6l4-4a4 4 0 0 1 6 0m1-1 3-3a4 4 0 1 1 6 6l-4 4a4 4 0 0 1-6 0',
};

const textMap = {
  critical: '暴击！',
  'partial-dodge': '闪避！',
  dodge: '完全闪避！',
  climax: '高潮！',
  victory: '胜利！',
  defeat: '败北...',
  'escape-success': '挣脱成功！',
  'escape-failure': '挣脱失败！',
};
</script>

<style scoped lang="scss">
.combat-effect {
  position: fixed;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
  z-index: 9999;
  pointer-events: none;
  user-select: none;
}

.effect-content {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 1rem;
}

.effect-icon {
  font-size: 8rem;
  line-height: 1;
  animation: effect-pulse 0.6s ease-out;
  filter: drop-shadow(0 0 20px currentColor);
}

.effect-text {
  font-size: 3rem;
  font-weight: 900;
  letter-spacing: 0.1em;
  text-transform: uppercase;
  animation: effect-slide-up 0.6s ease-out;
  text-shadow:
    0 0 20px currentColor,
    0 0 40px currentColor;
}

// 特效类型样式
.critical {
  .effect-icon,
  .effect-text {
    color: #fbbf24;
    text-shadow:
      0 0 20px #fbbf24,
      0 0 40px #fbbf24,
      0 0 60px #f59e0b;
  }
}

.dodge {
  .effect-icon,
  .effect-text {
    color: #60a5fa;
    text-shadow:
      0 0 20px #60a5fa,
      0 0 40px #3b82f6,
      0 0 60px #2563eb;
    animation: effect-full-dodge 0.7s ease-out;
  }
}

.partial-dodge {
  .effect-icon,
  .effect-text {
    color: #5eead4;
    text-shadow:
      0 0 16px #5eead4,
      0 0 32px #14b8a6,
      0 0 48px #0f766e;
  }

  .effect-icon {
    animation: effect-partial-dodge 0.6s ease-out;
  }
}

.climax {
  .effect-icon,
  .effect-text {
    color: #f472b6;
    text-shadow:
      0 0 20px #f472b6,
      0 0 40px #ec4899,
      0 0 60px #db2777;
    animation: effect-climax 1s ease-out;
  }
}

.victory {
  .effect-icon,
  .effect-text {
    color: #4ade80;
    text-shadow:
      0 0 20px #4ade80,
      0 0 40px #22c55e,
      0 0 60px #16a34a;
  }
}

.defeat {
  .effect-icon,
  .effect-text {
    color: #94a3b8;
    text-shadow:
      0 0 20px #94a3b8,
      0 0 40px #64748b,
      0 0 60px #475569;
  }
}

.escape-success {
  .effect-icon,
  .effect-text {
    color: #67e8f9;
    text-shadow:
      0 0 20px #67e8f9,
      0 0 40px #22d3ee,
      0 0 60px #0891b2;
  }

  .effect-icon {
    animation: effect-chain-break 0.7s ease-out;
  }
}

.escape-failure {
  .effect-icon,
  .effect-text {
    color: #f87171;
    text-shadow:
      0 0 20px #f87171,
      0 0 40px #ef4444,
      0 0 60px #b91c1c;
  }

  .effect-content {
    animation: effect-failure-rattle 0.42s linear;
  }
}

// 动画
@keyframes effect-pulse {
  0% {
    transform: scale(0) rotate(0deg);
    opacity: 0;
  }
  50% {
    transform: scale(1.2) rotate(180deg);
    opacity: 1;
  }
  100% {
    transform: scale(1) rotate(360deg);
    opacity: 1;
  }
}

@keyframes effect-slide-up {
  0% {
    transform: translateY(50px);
    opacity: 0;
  }
  100% {
    transform: translateY(0);
    opacity: 1;
  }
}

@keyframes effect-partial-dodge {
  0% {
    transform: translateX(70px) scale(0.75);
    opacity: 0;
  }
  55% {
    transform: translateX(-12px) scale(1.05);
    opacity: 1;
  }
  100% {
    transform: translateX(0) scale(1);
    opacity: 1;
  }
}

@keyframes effect-full-dodge {
  0% {
    transform: scale(0.35) rotate(-18deg);
    opacity: 0;
  }
  45% {
    transform: scale(1.3) rotate(8deg);
    opacity: 1;
  }
  100% {
    transform: scale(1) rotate(0deg);
    opacity: 1;
  }
}

@keyframes effect-climax {
  0%,
  100% {
    transform: scale(1);
  }
  25% {
    transform: scale(1.1) rotate(5deg);
  }
  75% {
    transform: scale(1.1) rotate(-5deg);
  }
}

@keyframes effect-chain-break {
  0% {
    transform: scale(0.45) rotate(-24deg);
    opacity: 0;
  }
  55% {
    transform: scale(1.3) rotate(12deg);
    opacity: 1;
  }
  100% {
    transform: scale(1) rotate(0);
    opacity: 1;
  }
}

@keyframes effect-failure-rattle {
  0%,
  100% {
    transform: translateX(0);
  }
  25%,
  75% {
    transform: translateX(-12px);
  }
  50% {
    transform: translateX(12px);
  }
}

.effect-fade-enter-active,
.effect-fade-leave-active {
  transition: opacity 0.3s ease;
}

.effect-fade-enter-from,
.effect-fade-leave-to {
  opacity: 0;
}
</style>
