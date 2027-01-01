<template>
  <div class="dashboard-page">
    <SkylinkModuleHeader v-if="!handheld" title="今日概览">
      {{ characterData.角色基础?._姓名 || characterData.角色基础?.姓名 || '学园访客' }} · {{ characterData.角色基础?._段位 || '未定级' }}
    </SkylinkModuleHeader>

    <!-- 顶部信息栏 -->
    <div v-if="handheld" class="dispatch-deck">
      <div class="dispatch-day">
        <svg viewBox="0 0 140 100" aria-hidden="true" fill="none" stroke="currentColor">
          <circle cx="78" cy="49" r="45" opacity=".5"/><circle cx="78" cy="49" r="41" stroke-dasharray="1 5"/>
          <ellipse cx="78" cy="49" rx="68" ry="19" transform="rotate(-27 78 49)" opacity=".7"/>
          <path d="M78 17 82 43 101 49 82 54 78 80 74 54 56 49 74 43Z" fill="currentColor"/>
          <path d="m105 53 3 7 6 2-6 2-3 8-2-8-6-2 6-2z" />
          <circle cx="40" cy="49" r="3.2" fill="currentColor"/>
        </svg>
        <strong>{{ dateLabel }}</strong>
        <span>{{ dayLabel }}</span>
      </div>
      <button type="button" class="dispatch-where" @click="open('map')">
        <small>地图<svg width="18" height="18" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M4 10h12m-6-6 6 6-6 6"/></svg></small>
        <b>{{ locationData.地点名称 || '未知地点' }}</b>
        <span>{{ locationData.楼层 || 1 }}F {{ locationData.坐标 }}</span>
      </button>
      <ShittimCreditBanner v-if="isDocked" :amount="characterData.物品系统?._天海信用点 || 0" />
      <button v-else type="button" class="hs-key" @click="open('inventory')">天海信用点　{{ formatNumber(characterData.物品系统?._天海信用点 || 0) }}</button>
    </div>
    <div v-else class="top-row">
      <!-- 日期卡片 -->
      <div class="date-card">
        <svg v-if="isDocked" class="shittim-register" viewBox="0 0 28 24" aria-hidden="true">
          <path d="M2 4h16l6 6v11M17 4v3m-4-3v3m-4-3v3" fill="none" stroke="currentColor" stroke-width=".85" vector-effect="non-scaling-stroke" />
          <path d="M20 3h5v5Z" fill="currentColor" />
        </svg>
        <div class="card-icon">
          <i class="fas fa-calendar-day"></i>
        </div>
        <div class="card-content">
          <div class="card-label">日期</div>
          <div class="card-value">{{ dateLabel }}</div>
          <div class="card-sub">{{ dayLabel }}</div>
        </div>
      </div>

      <!-- 位置卡片 -->
      <div class="location-card">
        <svg v-if="isDocked" class="shittim-register" viewBox="0 0 28 24" aria-hidden="true">
          <path d="M2 4h16l6 6v11M17 4v3m-4-3v3m-4-3v3" fill="none" stroke="currentColor" stroke-width=".85" vector-effect="non-scaling-stroke" />
          <path d="M20 3h5v5Z" fill="currentColor" />
        </svg>
        <div class="card-icon">
          <i class="fas fa-map-marker-alt"></i>
        </div>
        <div class="card-content">
          <div class="card-label">位置</div>
          <div class="card-value">{{ locationData.地点名称 || '未知地点' }}</div>
          <div class="card-sub">{{ locationData.楼层 || 1 }}F {{ locationData.坐标 || '[?]' }}</div>
        </div>
      </div>

      <!-- 天海信用点卡片 -->
      <ShittimCreditBanner v-if="isDocked" :amount="characterData.物品系统?._天海信用点 || 0" />
      <div v-else class="coins-card">
        <div class="card-icon">
          <i class="fas fa-coins"></i>
        </div>
        <div class="card-content">
          <div class="card-label">天海信用点</div>
          <div class="card-value gold">{{ formatNumber(characterData.物品系统?._天海信用点 || 0) }}</div>
        </div>
      </div>
    </div>

    <!-- 角色状态卡片 -->
    <div class="character-card">
      <ShittimGlassPlate v-if="isDocked" variant="hero" show-halo />
      <div class="character-header">
        <div class="character-info">
          <strong v-if="handheld">{{ characterData.角色基础?._姓名 || characterData.角色基础?.姓名 || '学园访客' }}</strong>
          <div class="character-level">Lv.{{ characterData.角色基础?._等级 || 1 }}</div>
          <div v-if="!isDocked" class="character-rank">{{ characterData.角色基础?._段位 || '无段位' }}</div>
        </div>
        <div class="combat-stats">
          <ShittimRankEmblem v-if="isDocked" :rank="characterData.角色基础?._段位 || '无段位'" />
          <div class="stat-item">
            <i class="fas fa-fire"></i>
            <small v-if="handheld">性斗力</small>
            <span>{{ derivedStats.sexPower }}</span>
          </div>
          <div class="stat-item">
            <i class="fas fa-shield-halved"></i>
            <small v-if="handheld">忍耐力</small>
            <span>{{ derivedStats.endurance }}</span>
          </div>
        </div>
      </div>

      <!-- 状态条 -->
      <div class="status-bars">
        <div class="bar-item">
          <div class="bar-header">
            <i class="fas fa-bolt stamina-icon"></i>
            <span class="bar-label">耐力</span>
            <span v-if="isDocked" class="bar-value">{{ Math.round(characterData.核心状态?.$耐力 ?? 0) }} / {{ Math.round(characterData.核心状态?.$最大耐力 ?? 100) }}</span>
            <span v-else class="bar-value"
              >{{ characterData.核心状态?.$耐力 || 0 }}/{{ characterData.核心状态?.$最大耐力 || 100 }}</span
            >
          </div>
          <ShittimKineticGauge v-if="isDocked" :value="characterData.核心状态?.$耐力 ?? 0" :max="characterData.核心状态?.$最大耐力 ?? 100" tone="stamina" />
          <div v-else class="bar-track">
            <div
              class="bar-fill stamina"
              :style="{
                width: `${getPercentage(characterData.核心状态?.$耐力 || 0, characterData.核心状态?.$最大耐力 || 100)}%`,
              }"
            ></div>
          </div>
        </div>

        <div class="bar-item">
          <div class="bar-header">
            <i class="fas fa-heart-pulse lust-icon"></i>
            <span class="bar-label">快感</span>
            <span v-if="isDocked" class="bar-value">{{ Math.round(characterData.核心状态?.$快感 ?? 0) }} / {{ Math.round(characterData.核心状态?.$最大快感 ?? 100) }}</span>
            <span v-else class="bar-value"
              >{{ characterData.核心状态?.$快感 || 0 }}/{{ characterData.核心状态?.$最大快感 || 100 }}</span
            >
          </div>
          <ShittimKineticGauge v-if="isDocked" :value="characterData.核心状态?.$快感 ?? 0" :max="characterData.核心状态?.$最大快感 ?? 100" tone="pleasure" />
          <div v-else class="bar-track">
            <div
              class="bar-fill lust"
              :style="{
                width: `${getPercentage(characterData.核心状态?.$快感 || 0, characterData.核心状态?.$最大快感 || 100)}%`,
              }"
            ></div>
          </div>
        </div>
      </div>
    </div>

    <!-- 快捷属性 -->
    <div class="quick-stats">
      <div class="quick-stat">
        <i v-if="isDocked" class="qs-icon charm fas fa-heart" aria-hidden="true"></i>
        <span class="qs-label">魅力</span>
        <span class="qs-value charm">{{ derivedStats.charm }}</span>
      </div>
      <div class="quick-stat">
        <i v-if="isDocked" class="qs-icon luck fas fa-clover" aria-hidden="true"></i>
        <span class="qs-label">幸运</span>
        <span class="qs-value luck">{{ derivedStats.luck }}</span>
      </div>
      <div class="quick-stat">
        <i v-if="isDocked" class="qs-icon dodge fas fa-person-running" aria-hidden="true"></i>
        <span class="qs-label">闪避</span>
        <span class="qs-value dodge">{{ derivedStats.evasion }}%</span>
      </div>
      <div class="quick-stat">
        <i v-if="isDocked" class="qs-icon crit fas fa-crosshairs" aria-hidden="true"></i>
        <span class="qs-label">暴击</span>
        <span class="qs-value crit">{{ derivedStats.crit }}%</span>
      </div>
    </div>

    <nav v-if="handheld" class="dispatch-actions" aria-label="学园速达">
      <button type="button" @click="open('profile')">
        <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="7" r="4"/><path d="M4 21a8 8 0 0 1 16 0H4Z"/></svg>档案
      </button>
      <button type="button" @click="open('skills')">
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m12 2 3 7 7 3-7 3-3 7-3-7-7-3 7-3Z"/><circle cx="12" cy="12" r="2"/></svg>技能
      </button>
      <button type="button" @click="open('inventory')">
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 8 12 3 20 8v9l-8 5-8-5ZM4 8l8 5 8-5m-8 5v9M8 6l8 5v4"/></svg>背包
      </button>
      <button type="button" @click="open('quest')">
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 20V3h12v5h6l-4 4 4 4h-9v-5H3m9 0h3V8"/></svg>任务
      </button>
    </nav>
    <!-- 当前任务 -->
    <div class="quest-card" v-if="mainQuest && mainQuest.名称">
      <ShittimGlassPlate v-if="isDocked" variant="card" />
      <div class="quest-header">
        <i class="fas fa-scroll"></i>
        <span>当前任务</span>
      </div>
      <div class="quest-content">
        <div class="quest-title">{{ mainQuest.名称 }}</div>
        <div class="quest-desc">{{ mainQuest.描述 || '暂无描述' }}</div>
        <div class="quest-status" :class="mainQuest.状态 === '进行中' ? 'active' : 'done'">
          {{ mainQuest.状态 || '进行中' }}
        </div>
      </div>
    </div>

    <!-- 难度调节 -->
    <div class="difficulty-card">
      <ShittimGlassPlate v-if="isDocked" variant="card" />
      <div class="difficulty-header">
        <i class="fas fa-sliders"></i>
        <span>难度调节</span>
      </div>
      <div class="difficulty-content">
        <div class="difficulty-options">
          <button
            v-for="(diff, index) in difficultyOptions"
            :key="diff.value"
            class="difficulty-option"
            :class="{
              active: currentDifficulty === diff.value,
              disabled: isDifficultyLower(diff.value),
            }"
            :style="{ '--difficulty-color': diff.color }"
            @click="selectDifficulty(diff.value, index)"
          >
            <i :class="diff.icon"></i>
            <span>{{ diff.label }}</span>
          </button>
        </div>
        <div class="difficulty-hint">
          <i class="fas fa-info-circle"></i>
          <span>难度一旦提升将无法降低</span>
        </div>
      </div>
    </div>

    <footer v-if="isDocked" class="shittim-dashboard-footer">
      <ShittimGlassPlate variant="card" :show-slashes="false" />
      <div class="shittim-sync-label">
        <svg viewBox="0 0 40 40" fill="none" aria-hidden="true">
          <g stroke="currentColor" stroke-linecap="round">
            <ellipse cx="20" cy="22" rx="16" ry="5.3" transform="rotate(-14 20 22)" opacity=".48" />
            <path d="M7 17a14 14 0 0 1 22-8M32 23a13 13 0 0 1-20 8" stroke-width="1.4" />
            <path d="m20 10 2.6 6.6 6.5 2.5-6.5 2.6-2.6 6.5-2.5-6.5-6.6-2.6 6.6-2.5Z" fill="currentColor" fill-opacity=".14" stroke-width="1.4" />
          </g>
          <circle cx="31" cy="10" r="1.6" fill="currentColor" />
        </svg>
        <strong>什亭终端 · 实时同步</strong>
      </div>
      <dl class="shittim-sync-readings">
        <div><dt>堕落度</dt><dd>{{ syncReadings.corruption }}</dd></div>
        <div><dt>潜力</dt><dd>{{ syncReadings.potential }}</dd></div>
      </dl>
    </footer>

    <!-- 难度确认弹窗 -->
    <div v-if="showConfirmModal" class="confirm-modal-overlay" @click.self="cancelDifficultyChange">
      <div class="confirm-modal">
        <div class="confirm-modal-header">
          <i class="fas fa-exclamation-triangle"></i>
          <span>确认更改难度</span>
        </div>
        <div class="confirm-modal-body">
          <p>
            你确定要将难度从
            <span class="difficulty-text current">{{ getDifficultyLabel(currentDifficulty) }}</span>
            提升到
            <span class="difficulty-text target" :style="{ color: getTargetDifficultyColor() }">{{
              getDifficultyLabel(pendingDifficulty)
            }}</span>
            吗？
          </p>
          <p class="warning-text">
            <i class="fas fa-warning"></i>
            难度提升后将无法降低！
          </p>
        </div>
        <div class="confirm-modal-actions">
          <button class="cancel-btn" @click="cancelDifficultyChange">取消</button>
          <button class="confirm-btn" @click="confirmDifficultyChange">确认提升</button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { useHandset } from '../handset';
const { handheld, open } = useHandset();
import { useShittimDockedContext } from '../shittim-ui/shittimContext';
import ShittimCreditBanner from '../shittim-ui/ShittimCreditBanner.vue';
import ShittimGlassPlate from '../shittim-ui/ShittimGlassPlate.vue';
import ShittimKineticGauge from '../shittim-ui/ShittimKineticGauge.vue';
import ShittimRankEmblem from '../shittim-ui/ShittimRankEmblem.vue';
import { unwrapMvuValue } from '../../../../../engine/tavern-variable-runtime';
import { collectMoneyTasks } from '../../../../../money/tasks';
import SkylinkModuleHeader from '../../../shared/SkylinkModuleHeader.vue';
import { computed, ref } from 'vue';
import { getLatestMvuData, replaceLatestMvuData, runLatestMvuTransaction } from '../../../shared/mvuStore';
import { getPlayerDerivedStats } from '../../../shared/playerStatSelectors';

const { isDocked } = useShittimDockedContext();
const props = defineProps<{
  characterData: any;
}>();

const locationData = computed(() => {
  return props.characterData.位置系统 || {};
});

const timeData = computed(() => {
  return props.characterData.时间系统 || {};
});
const dateLabel = computed(() => String(timeData.value.日期 || '').replace(/\s*(?:星期|周)[一二三四五六日天]$/, ''));
const dayLabel = computed(() =>
  String(timeData.value.日期 || '').match(/(?:星期|周)[一二三四五六日天]$/)?.[0] || weekdayText(timeData.value.星期),
);

const mainQuest = computed(() => {
  const tasks = collectMoneyTasks(props.characterData);
  const current = tasks.find(task => task.value.状态 === '进行中') ?? tasks[0];
  return current ? { ...current.value, 名称: current.name } : {};
});

const derivedStats = computed(() => getPlayerDerivedStats(props.characterData || {}));
const syncReadings = computed(() => {
  const core = props.characterData.核心状态;
  return {
    corruption: unwrapMvuValue(core?.堕落度 ?? core?.$堕落度 ?? core?._堕落度) ?? 0,
    potential: unwrapMvuValue(core?._潜力 ?? core?.潜力) ?? 5,
  };
});

// 难度选项定义
const difficultyOptions = [
  { value: '简单', label: '简单', icon: 'fas fa-feather', color: 'var(--sk-success)' },
  { value: '普通', label: '普通', icon: 'fas fa-balance-scale', color: 'var(--sk-blue)' },
  { value: '困难', label: '困难', icon: 'fas fa-fire', color: 'var(--sk-warning)' },
  { value: '抖M', label: '抖M', icon: 'fas fa-skull', color: 'var(--sk-danger)' },
];

// 难度等级映射（用于比较）
const difficultyLevels: Record<string, number> = {
  简单: 0,
  普通: 1,
  困难: 2,
  抖M: 3,
  // 作弊是隐藏难度，但仍必须参与内部的不可降级比较。
  作弊: 4,
};

// 当前难度
const currentDifficulty = computed(() => {
  return props.characterData.角色基础?.难度 || '普通';
});

// 弹窗状态
const showConfirmModal = ref(false);
const pendingDifficulty = ref<string | null>(null);

// 判断某难度是否比当前难度低（无法选择）
function isDifficultyLower(difficulty: string): boolean {
  const currentLevel = difficultyLevels[currentDifficulty.value] ?? 1;
  const targetLevel = difficultyLevels[difficulty] ?? 1;
  return targetLevel < currentLevel;
}

// 选择难度
function selectDifficulty(difficulty: string, _index: number) {
  // 如果点击的是当前难度，不做任何操作
  if (difficulty === currentDifficulty.value) return;

  // 如果点击的难度比当前低，不做任何操作
  if (isDifficultyLower(difficulty)) return;

  // 显示确认弹窗
  pendingDifficulty.value = difficulty;
  showConfirmModal.value = true;
}

// 确认更改难度
async function confirmDifficultyChange() {
  if (!pendingDifficulty.value) return;
  const difficulty = pendingDifficulty.value;

  try {
    await runLatestMvuTransaction('调整游戏难度', async () => {
      const mvuData = await getLatestMvuData();
      if (!mvuData || !mvuData.stat_data) {
        toastr.error('无法获取角色数据');
        return;
      }

      // 更新难度
      if (!mvuData.stat_data.角色基础) {
        mvuData.stat_data.角色基础 = {};
      }
      mvuData.stat_data.角色基础.难度 = difficulty;

      await replaceLatestMvuData(mvuData);

      toastr.success(`难度已提升至 ${difficulty}`, '难度调整');
    });
  } catch (error) {
    console.error('[DashboardPage] 更改难度失败:', error);
    toastr.error('更改难度失败，请重试');
  } finally {
    showConfirmModal.value = false;
    pendingDifficulty.value = null;
  }
}

// 取消更改难度
function cancelDifficultyChange() {
  showConfirmModal.value = false;
  pendingDifficulty.value = null;
}

// 获取难度标签
function getDifficultyLabel(difficulty: string | null): string {
  if (!difficulty) return '';
  const option = difficultyOptions.find(opt => opt.value === difficulty);
  return option?.label || difficulty;
}

// 获取目标难度颜色
function getTargetDifficultyColor(): string {
  if (!pendingDifficulty.value) return 'var(--sk-ink)';
  const option = difficultyOptions.find(opt => opt.value === pendingDifficulty.value);
  return option?.color || 'var(--sk-ink)';
}

function weekdayText(day: number): string {
  const map = ['周一', '周二', '周三', '周四', '周五', '周六', '周日'];
  const idx = Math.min(7, Math.max(1, Number(day || 1))) - 1;
  return map[idx];
}

function getPercentage(current: number, max: number): number {
  if (max === 0) return 0;
  return Math.min(100, Math.max(0, (current / max) * 100));
}

function formatNumber(num: number): string {
  return num.toLocaleString('zh-CN');
}
</script>

<style scoped lang="scss">
.dashboard-page {
  padding: 16px 20px;
  display: flex;
  flex-direction: column;
  gap: 14px;
  overflow-y: auto;
  flex: 1;
}

.trait-settings-content {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
}

.difficulty-hint-text {
  color: rgba(226, 232, 240, 0.72);
  font-size: 0.75rem;
}

.trait-toggle {
  border: 1px solid rgba(148, 163, 184, 0.35);
  border-radius: 0.35rem;
  padding: 0.45rem 0.7rem;
  color: var(--sk-muted);
  background: rgba(15, 23, 42, 0.65);
  cursor: pointer;
}

.trait-toggle.active {
  border-color: rgba(74, 222, 128, 0.6);
  color: var(--sk-success);
  background: rgba(22, 101, 52, 0.45);
}

.top-row {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.date-card,
.location-card,
.coins-card {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 14px;
  border-radius: 14px;
  backdrop-filter: blur(10px);
  border: 1px solid rgba(255, 255, 255, 0.1);
}

.date-card {
  background: linear-gradient(135deg, rgba(96, 165, 250, 0.3), rgba(96, 165, 250, 0.1));

  .card-icon {
    color: var(--sk-blue);
  }
}

.location-card {
  background: linear-gradient(135deg, rgba(99, 102, 241, 0.3), rgba(99, 102, 241, 0.1));

  .card-icon {
    color: var(--sk-violet);
  }
}

.coins-card {
  background: linear-gradient(135deg, rgba(251, 191, 36, 0.3), rgba(251, 191, 36, 0.1));

  .card-icon {
    color: var(--sk-warning);
  }

  .card-value.gold {
    color: var(--sk-warning);
  }
}

.card-icon {
  width: 36px;
  height: 36px;
  border-radius: 10px;
  background: var(--sk-soft);
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 16px;
}

.card-content {
  flex: 1;
  min-width: 0;
}

.card-label {
  font-size: 10px;
  color: var(--sk-muted);
  text-transform: uppercase;
  letter-spacing: 0.5px;
}

.card-value {
  font-size: 16px;
  font-weight: 700;
  color: var(--sk-ink);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.card-sub {
  font-size: 11px;
  color: var(--sk-muted);
  font-family: 'JetBrains Mono', monospace;
}

.character-card {
  background: linear-gradient(135deg, rgba(102, 126, 234, 0.2), rgba(118, 75, 162, 0.1));
  border-radius: 16px;
  padding: 16px;
  border: 1px solid rgba(255, 255, 255, 0.1);
}

.character-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 16px;
}

.character-info {
  display: flex;
  align-items: center;
  gap: 10px;
}

.character-level {
  font-size: 20px;
  font-weight: 700;
  color: var(--sk-ink);
}

.character-rank {
  padding: 4px 10px;
  background: rgba(251, 191, 36, 0.2);
  border-radius: 12px;
  font-size: 11px;
  font-weight: 600;
  color: var(--sk-warning);
}

.combat-stats {
  display: flex;
  gap: 12px;
}

.stat-item {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 6px 12px;
  background: var(--sk-soft);
  border-radius: 20px;

  i {
    font-size: 12px;

    &.fa-fire {
      color: var(--sk-danger);
    }

    &.fa-shield-halved {
      color: var(--sk-success);
    }
  }

  span {
    font-size: 14px;
    font-weight: 600;
    color: var(--sk-ink);
    font-family: 'JetBrains Mono', monospace;
  }
}

.status-bars {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.bar-item {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.bar-header {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 12px;

  i {
    font-size: 12px;
    width: 16px;
    text-align: center;
  }

  .stamina-icon {
    color: var(--sk-success);
  }
  .lust-icon {
    color: var(--sk-pink);
  }
  .bar-label {
    color: var(--sk-ink);
  }

  .bar-value {
    margin-left: auto;
    color: var(--sk-muted);
    font-family: 'JetBrains Mono', monospace;
    font-size: 11px;
  }
}

.bar-track {
  height: 6px;
  background: var(--sk-soft);
  border-radius: 3px;
  overflow: hidden;
}

.bar-fill {
  height: 100%;
  border-radius: 3px;
  transition: width 0.4s ease;

  &.stamina {
    background: linear-gradient(90deg, #34d399, #10b981);
  }

  &.lust {
    background: linear-gradient(90deg, #f472b6, #ec4899);
  }
}

.quick-stats {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 8px;
}

.quick-stat {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 10px 8px;
  background: var(--sk-soft);
  border-radius: 12px;
  border: 1px solid rgba(255, 255, 255, 0.05);

  .qs-label {
    font-size: 10px;
    color: var(--sk-muted);
    margin-bottom: 4px;
  }

  .qs-value {
    font-size: 16px;
    font-weight: 700;
    font-family: 'JetBrains Mono', monospace;

    &.charm {
      color: var(--sk-pink);
    }
    &.luck {
      color: var(--sk-warning);
    }
    &.dodge {
      color: var(--sk-blue);
    }
    &.crit {
      color: var(--sk-danger);
    }
  }
}

.quest-card {
  background: var(--sk-soft);
  border-radius: 14px;
  border: 1px solid rgba(255, 255, 255, 0.08);
  overflow: hidden;
}

.quest-header {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 12px 14px;
  background: var(--sk-soft);
  border-bottom: 1px solid rgba(255, 255, 255, 0.05);
  font-size: 12px;
  color: var(--sk-ink);

  i {
    color: var(--sk-violet);
  }
}

.quest-content {
  padding: 14px;
}

.quest-title {
  font-size: 14px;
  font-weight: 600;
  color: var(--sk-ink);
  margin-bottom: 6px;
}

.quest-desc {
  font-size: 12px;
  color: var(--sk-muted);
  line-height: 1.5;
  margin-bottom: 10px;
}

.quest-status {
  display: inline-block;
  padding: 4px 10px;
  border-radius: 12px;
  font-size: 11px;
  font-weight: 500;

  &.active {
    background: rgba(96, 165, 250, 0.2);
    color: var(--sk-blue);
  }

  &.done {
    background: rgba(52, 211, 153, 0.2);
    color: var(--sk-success);
  }
}

/* 难度调节卡片 */
.difficulty-card {
  background: var(--sk-soft);
  border-radius: 14px;
  border: 1px solid rgba(255, 255, 255, 0.08);
  overflow: hidden;
}

.difficulty-header {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 12px 14px;
  background: var(--sk-soft);
  border-bottom: 1px solid rgba(255, 255, 255, 0.05);
  font-size: 12px;
  color: var(--sk-ink);

  i {
    color: var(--sk-violet);
  }
}

.difficulty-content {
  padding: 14px;
}

.difficulty-options {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 8px;
}

.difficulty-option {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 6px;
  padding: 12px 8px;
  background: var(--sk-soft);
  border: 2px solid transparent;
  border-radius: 12px;
  cursor: pointer;
  transition: all 0.2s ease;

  i {
    font-size: 18px;
    color: var(--difficulty-color, rgba(255, 255, 255, 0.5));
    transition: all 0.2s ease;
  }

  span {
    font-size: 11px;
    color: var(--sk-ink);
    font-weight: 500;
  }

  &:hover:not(.disabled):not(.active) {
    background: var(--sk-soft);
    border-color: rgba(255, 255, 255, 0.2);

    i {
      transform: scale(1.1);
    }
  }

  &.active {
    background: var(--sk-soft);
    border-color: var(--difficulty-color, rgba(255, 255, 255, 0.5));
    box-shadow: 0 0 12px rgba(255, 255, 255, 0.15);

    i {
      color: var(--difficulty-color, white);
      filter: drop-shadow(0 0 6px var(--difficulty-color, white));
    }

    span {
      color: var(--sk-ink);
    }
  }

  &.disabled {
    opacity: 0.35;
    cursor: not-allowed;

    i {
      color: var(--sk-muted);
    }

    span {
      color: var(--sk-muted);
    }
  }
}

.difficulty-hint {
  display: flex;
  align-items: center;
  gap: 6px;
  margin-top: 12px;
  padding: 8px 12px;
  background: rgba(251, 191, 36, 0.1);
  border-radius: 8px;
  font-size: 11px;
  color: var(--sk-warning);

  i {
    font-size: 12px;
  }
}

/* 确认弹窗样式 */
.confirm-modal-overlay {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(0, 0, 0, 0.7);
  backdrop-filter: blur(4px);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 10000;
}

.confirm-modal {
  background: linear-gradient(135deg, rgba(30, 30, 45, 0.98), rgba(20, 20, 35, 0.98));
  border: 1px solid rgba(255, 255, 255, 0.15);
  border-radius: 16px;
  width: 90%;
  max-width: 340px;
  overflow: hidden;
  box-shadow: 0 20px 40px rgba(0, 0, 0, 0.5);
}

.confirm-modal-header {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 16px 20px;
  background: rgba(251, 191, 36, 0.1);
  border-bottom: 1px solid rgba(255, 255, 255, 0.1);

  i {
    font-size: 20px;
    color: var(--sk-warning);
  }

  span {
    font-size: 16px;
    font-weight: 600;
    color: var(--sk-ink);
  }
}

.confirm-modal-body {
  padding: 20px;

  p {
    font-size: 14px;
    color: var(--sk-ink);
    line-height: 1.6;
    margin: 0 0 12px;
  }

  .difficulty-text {
    font-weight: 600;
    padding: 2px 8px;
    border-radius: 4px;

    &.current {
      background: var(--sk-soft);
      color: var(--sk-ink);
    }

    &.target {
      background: rgba(248, 113, 113, 0.2);
    }
  }

  .warning-text {
    display: flex;
    align-items: center;
    gap: 8px;
    padding: 10px 12px;
    background: rgba(248, 113, 113, 0.15);
    border-radius: 8px;
    font-size: 13px;
    color: var(--sk-danger);
    margin-top: 16px;
    margin-bottom: 0;

    i {
      font-size: 14px;
    }
  }
}

.confirm-modal-actions {
  display: flex;
  gap: 12px;
  padding: 16px 20px;
  border-top: 1px solid rgba(255, 255, 255, 0.1);

  button {
    flex: 1;
    padding: 12px 16px;
    border-radius: 10px;
    font-size: 14px;
    font-weight: 600;
    cursor: pointer;
    transition: all 0.2s ease;
    border: none;
  }

  .cancel-btn {
    background: var(--sk-soft);
    color: var(--sk-ink);

    &:hover {
      background: var(--sk-soft);
    }
  }

  .confirm-btn {
    background: linear-gradient(135deg, #f87171, #dc2626);
    color: var(--sk-ink);
    box-shadow: 0 4px 12px rgba(248, 113, 113, 0.3);

    &:hover {
      transform: translateY(-1px);
      box-shadow: 0 6px 16px rgba(248, 113, 113, 0.4);
    }
  }
}

.time-card {
  display: flex;
  align-items: center;
  gap: 14px;
  padding: 14px;
  background: var(--sk-soft);
  border-radius: 14px;
  border: 1px solid rgba(255, 255, 255, 0.05);
}

.time-icon {
  width: 40px;
  height: 40px;
  border-radius: 12px;
  background: linear-gradient(135deg, rgba(96, 165, 250, 0.3), rgba(59, 130, 246, 0.1));
  display: flex;
  align-items: center;
  justify-content: center;

  i {
    font-size: 18px;
    color: var(--sk-blue);
  }
}

.time-info {
  flex: 1;
}

.game-time {
  font-size: 20px;
  font-weight: 700;
  color: var(--sk-ink);
  font-family: 'JetBrains Mono', monospace;
}

.game-date {
  font-size: 12px;
  color: var(--sk-muted);
}

.feed-section {
  background: var(--sk-soft);
  border-radius: 14px;
  border: 1px solid rgba(255, 255, 255, 0.05);
  padding: 14px;
}

.feed-header {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 12px;
  color: var(--sk-ink);
  margin-bottom: 12px;

  i {
    color: var(--sk-violet);
  }
}

.feed-list {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.feed-item {
  display: flex;
  gap: 10px;
  align-items: flex-start;
}

.feed-dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  margin-top: 5px;
  flex-shrink: 0;

  &.info {
    background: #60a5fa;
  }
  &.warning {
    background: #fbbf24;
  }
  &.success {
    background: #34d399;
  }
  &.error {
    background: #f87171;
  }
}

.feed-content {
  flex: 1;
}

.feed-text {
  font-size: 12px;
  color: var(--sk-ink);
  line-height: 1.4;
}

.feed-time {
  font-size: 10px;
  color: var(--sk-muted);
  margin-top: 4px;
}
</style>
<style lang="scss">
.status-bar-overlay.skylink-phone.sda-phone-ui.is-handset .phone-frame .status-content .dashboard-page {
  display: grid; grid-template-columns: minmax(0,1fr); align-items: start;
  .dispatch-deck {
    display: grid; grid-template-columns: 1fr 1.2fr; gap: 1px;
    background: #acb6c7; border-radius: 6px 19px 6px 6px; overflow: hidden; box-shadow: var(--hs-shadow);
    > :nth-child(3) { grid-column: 1/-1; min-height: 54px; margin: 0; border-radius: 0; }
  }
  .dispatch-day, .dispatch-where {
    display: flex; flex-direction: column; gap: 4px; justify-content: center; align-items: flex-start;
    position: relative; min-width: 0; padding: 12px; color: var(--hs-cream);
    isolation: isolate; font: 500 13px/1.35 var(--hs-ui); background: linear-gradient(110deg,#192943,#374e6b);
    strong, b { max-width: 100%; font-size: 17px; font-weight: 750; letter-spacing: .03em; }
  }
  .dispatch-day svg { position: absolute; z-index: -1; right: -22%; top: -10%; height: 122%; opacity: .29; color: var(--hs-gold); }
  .dispatch-where {
    text-align: start; background: var(--hs-paper); color: var(--hs-ink); border: 0;
    small { display: flex; align-items: center; width: 100%; justify-content: space-between; font: 650 13px/1.4 var(--hs-ui); color: var(--hs-key); }
    span { color: var(--hs-hint); }
  }
  .character-card, .quick-stats { padding: 12px; margin: 0; border-radius: 4px 14px 4px 4px; min-width: 0; }
  .character-header { flex-wrap: wrap; gap: 8px; }
  .character-info { display: flex; align-items: center; gap: 9px; min-width: 0; flex-wrap: wrap; }
  .character-info strong { font: 750 16px/1.4 var(--hs-ui); }
  .combat-stats { gap: 12px; flex-wrap: wrap; }
  .stat-item { font-size: 15px; small { font-size: 12px; } i { display: none; } }
  .status-bars { gap: 10px; }
  .bar-header :is(.bar-label,.bar-value), .qs-label { font-size: 13px; }
  .qs-value { font-size: 16px; }
  .quick-stats { grid-template-columns: repeat(4,minmax(0,1fr)); gap: 5px; }
  .quick-stat { min-width: 0; padding: 4px; }
  .dispatch-actions {
    display: grid; grid-template-columns: repeat(4,1fr); border-radius: 5px 14px 5px 5px; background: var(--hs-rail);
    border: 1px solid var(--hs-foil); padding: 3px;
    button {
      display: flex; align-items: center; justify-content: center; gap: 5px; color: var(--hs-cream);
      border: 0; background: transparent; font: 650 14px/1 var(--hs-ui); min-height: 44px; padding: 3px;
      & + button { border-left: 1px solid #fcd9904d; }
      &:active { background: #345076; }
    }
    svg { width: 19px; height: 19px; fill: none; stroke: var(--hs-gold); stroke-width: 1.8; stroke-linejoin: round; }
  }
  .quest-desc { line-height: 1.65; font-size: 14px; display: block; overflow: visible; }
  .difficulty-options { display: grid; grid-template-columns: repeat(auto-fit,minmax(60px,1fr)); gap: 6px; }
  .difficulty-option { min-width: 0; padding: 5px 1px; min-height: 53px; font-size: 13px; }
  .difficulty-hint { font-size: 13px; }
  @container skylink (orientation: landscape) and (min-width: 610px) {
    grid-template-columns: minmax(0,1fr) minmax(0,1fr);
    .character-card { grid-area: 1/2; align-self: stretch; }
    .dispatch-actions { grid-area: 2/1; align-self: stretch; }
    .quick-stats { grid-area: 2/2; padding: 6px; }
    .difficulty-card { grid-column: 2; }
    .shittim-dashboard-footer { grid-column: 1/-1; }
  }
}
</style>
