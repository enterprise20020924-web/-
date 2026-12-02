<template>
  <div class="stats-panel" :class="{ 'stats-compact': compact }">
    <div class="stat-item">
      <div class="stat-info text-pink-400">
        <svg
          xmlns="http://www.w3.org/2000/svg"
          width="14"
          height="14"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          stroke-width="2"
        >
          <polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2" />
        </svg>
        <span class="stat-label">性斗力</span>
      </div>
      <span class="stat-value">{{ stats.sexPower }}</span>
    </div>
    <div class="stat-item">
      <div class="stat-info text-green-400">
        <svg
          xmlns="http://www.w3.org/2000/svg"
          width="14"
          height="14"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          stroke-width="2"
        >
          <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
        </svg>
        <span class="stat-label">忍耐力</span>
      </div>
      <span class="stat-value">{{ stats.baseEndurance }}</span>
    </div>
    <div class="stat-item">
      <div class="stat-info text-cyan-400">
        <svg
          xmlns="http://www.w3.org/2000/svg"
          width="14"
          height="14"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          stroke-width="2"
        >
          <path d="M17.7 7.7a2.5 2.5 0 1 1 1.8 4.3H2" />
          <path d="M9.6 4.6A2 2 0 1 1 11 8H2" />
          <path d="M12.6 19.4A2 2 0 1 0 14 16H2" />
        </svg>
        <span class="stat-label">闪避率</span>
      </div>
      <span class="stat-value">{{ stats.evasion }}%</span>
    </div>
    <div class="stat-item">
      <div class="stat-info text-orange-400">
        <svg
          xmlns="http://www.w3.org/2000/svg"
          width="14"
          height="14"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          stroke-width="2"
        >
          <circle cx="12" cy="12" r="10" />
          <line x1="22" y1="12" x2="18" y2="12" />
          <line x1="6" y1="12" x2="2" y2="12" />
          <line x1="12" y1="6" x2="12" y2="2" />
          <line x1="12" y1="22" x2="12" y2="18" />
        </svg>
        <span class="stat-label">暴击率</span>
      </div>
      <span class="stat-value">{{ stats.crit }}%</span>
    </div>
    <div class="stat-item">
      <div class="stat-info text-rose-400">
        <svg
          xmlns="http://www.w3.org/2000/svg"
          width="14"
          height="14"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          stroke-width="2"
        >
          <path
            d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z"
          />
        </svg>
        <span class="stat-label">魅力</span>
      </div>
      <span class="stat-value">{{ stats.charm }}</span>
    </div>
    <div class="stat-item">
      <div class="stat-info text-yellow-400">
        <svg
          xmlns="http://www.w3.org/2000/svg"
          width="14"
          height="14"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          stroke-width="2"
        >
          <path
            d="m12 3-1.912 5.813a2 2 0 0 1-1.275 1.275L3 12l5.813 1.912a2 2 0 0 1 1.275 1.275L12 21l1.912-5.813a2 2 0 0 1 1.275-1.275L21 12l-5.813-1.912a2 2 0 0 1-1.275-1.275L12 3Z"
          />
        </svg>
        <span class="stat-label">幸运</span>
      </div>
      <span class="stat-value">{{ stats.luck }}</span>
    </div>

    <!-- 状态效果显示 -->
    <div v-if="statusEffects && statusEffects.length > 0" class="status-section">
      <div class="status-divider"></div>
      <div class="status-list">
        <div
          v-for="effect in statusEffects"
          :key="effect.id"
          class="status-item"
          :class="effect.type === 'buff' ? 'status-buff' : 'status-debuff'"
          :title="effect.name + ' (' + effect.duration + '回合)'"
        >
          <svg class="status-icon" width="1em" height="1em" viewBox="0 0 24 24" fill="none" stroke="currentColor"
            stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <path :d="statusPaths[effect.icon] ?? statusPaths[effect.type === 'buff' ? '增益' : '减益']" />
          </svg>
          <span class="status-name">{{ effect.name }}</span>
          <span class="status-duration">{{ effect.duration }}回合</span>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import type { CombatStats, StatusEffect } from '../types';

const statusPaths: Record<string, string> = {
  增益: 'm5 14 7-7 7 7m-7-7v13', 减益: 'm5 10 7 7 7-7m-7 7V4',
  敏感: 'M12 20 4 12C-1 5 7 1 12 7c5-6 13-2 8 5Z', 乏力: 'm13 2-8 12h6l-1 8 9-13h-7Z',
  迷离: 'M2 12s4-6 10-6 10 6 10 6-4 6-10 6S2 12 2 12Zm7 0a3 3 0 1 0 6 0 3 3 0 0 0-6 0',
  集中: 'M3 9V4h5m8 0h5v5m0 6v5h-5m-8 0H3v-5m7-3h4m-2-2v4', 反弹: 'm9 4-6 6 6 6m-5-6h10a6 6 0 0 1 6 6v3',
  吸取: 'M12 3v13m-5-5 5 5 5-5M4 20h16', 持续快感: 'M2 13h5l2-7 4 13 2-8 2 2h5',
  持续耐力: 'M12 4v16M4 12h16', 束缚: 'm8 16 8-8m-6 8-3 3a4 4 0 0 1-6-6l4-4m9-1 3-3a4 4 0 0 1 6 6l-4 4',
  无敌: 'm12 2 8 4v5c0 5-4 9-8 11-4-2-8-6-8-11V6Z', 必暴: 'm14 2-4 8-7-1 4 5-2 6 7-3 4 5 1-8 5-3-7-1Z',
  嘲讽: 'M3 4h18v12H9l-5 5v-5H3Zm9 3v3m0 2v1',
};

withDefaults(
  defineProps<{
    stats: CombatStats;
    statusEffects?: StatusEffect[];
    compact?: boolean;
  }>(),
  {
    compact: false,
    statusEffects: () => [],
  },
);
</script>

<style lang="scss" scoped>
.stats-panel {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 0.25em 0.5em;
  width: 100%;
  animation: fadeIn 0.3s ease;
  font-size: inherit; // 继承父级字体大小
}

.stats-compact {
  // 紧凑模式下缩小间距
  gap: 0.2em 0.3em;
}

.stat-item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0.4em;
  border-radius: 0.4em;
  background: rgba(255, 255, 255, 0.05);
  border: 1px solid rgba(255, 255, 255, 0.05);
  min-width: 0; // 允许flex子项收缩

  .stats-compact & {
    padding: 0.2em;
    background: transparent;
    border: none;
  }
}

.stat-full {
  grid-column: span 2;
}

.stat-info {
  display: flex;
  align-items: center;
  gap: 0.3em;
  min-width: 0; // 允许收缩

  svg {
    flex-shrink: 0;
    width: 1em;
    height: 1em;
  }
}

.stat-label {
  font-size: 0.85em;
  font-weight: 500;
  text-transform: uppercase;
  color: #94a3b8;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;

  .stats-compact & {
    font-size: 0.75em;
  }
}

.stat-value {
  font-size: 1em;
  font-weight: 700;
  font-family: ui-monospace, monospace;
  color: white;
  flex-shrink: 0;

  .stats-compact & {
    font-size: 0.9em;
  }
}

.text-pink-400 {
  color: #f472b6;
}
.text-green-400 {
  color: #4ade80;
}
.text-cyan-400 {
  color: #22d3ee;
}
.text-orange-400 {
  color: #fb923c;
}
.text-rose-400 {
  color: #fb7185;
}
.text-yellow-400 {
  color: #facc15;
}
.text-purple-400 {
  color: #c084fc;
}

/* 状态效果样式 */
.status-section {
  grid-column: span 2;
  margin-top: 0.5em;
  display: flex;
  flex-direction: column;
  gap: 0.5em;
}

.status-divider {
  height: 1px;
  background: rgba(255, 255, 255, 0.1);
  width: 100%;
}

.status-list {
  display: flex;
  flex-wrap: wrap;
  gap: 0.4em;
}

.status-item {
  display: flex;
  align-items: center;
  gap: 0.3em;
  padding: 0.2em 0.4em;
  border-radius: 0.3em;
  font-size: 0.8em;
  border: 1px solid transparent;

  &.status-buff {
    background: rgba(34, 197, 94, 0.1);
    color: #4ade80;
    border-color: rgba(34, 197, 94, 0.2);
  }

  &.status-debuff {
    background: rgba(244, 63, 94, 0.1);
    color: #fb7185;
    border-color: rgba(244, 63, 94, 0.2);
  }
}

.status-icon {
  font-weight: bold;
}

.status-duration {
  font-size: 0.9em;
  opacity: 0.8;
  margin-left: 0.2em;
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
