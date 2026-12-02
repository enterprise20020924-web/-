<template>
  <div
    v-if="isNarrativeMinimized"
    class="bp-narrative-minimized-stage"
    :inert="backgroundInert"
    :aria-hidden="backgroundInert ? 'true' : undefined"
  >
    <div class="bp-narrative-minidock">
      <button class="bp-narrative-minidock-restore" type="button" aria-label="恢复剧情舞台" @click="emit('restore')">
        <AronaAssistant class="bp-narrative-minidock-arona" />
        <span class="bp-narrative-minidock-kicker">SCENE</span>
        <span class="bp-narrative-minidock-location">{{ stageLocationLabel }}</span>
        <span class="bp-narrative-minidock-meta">{{ activeSpeakerName ?? '剧情待机' }}</span>
      </button>
      <button
        class="bp-narrative-minidock-battle"
        type="button"
        :aria-label="hasBattle ? '返回战斗' : '打开手动性斗'"
        @click="hasBattle ? emit('resume-battle') : emit('open-manual-battle', $event)"
      >
        <span class="bp-narrative-minidock-battle-mark" aria-hidden="true"></span>
        <span class="bp-narrative-minidock-battle-copy">
          <small>QUICK ACCESS</small>
          <strong>{{ hasBattle ? '返回战斗' : '手动性斗' }}</strong>
        </span>
      </button>
    </div>
  </div>

  <div
    v-if="fullscreen"
    class="bp-fs-stage-hud"
    :class="{ 'is-midnight': isMidnightMode }"
    :inert="backgroundInert"
    :aria-hidden="backgroundInert ? 'true' : undefined"
  >
    <div class="bp-fs-hud-left">
      <span v-if="hasBattle" class="bp-fs-hud-return bp-schale-control">
        <SchaleKeycapPlate :variant="workspace?.isCompactLandscape ? 'crimson' : 'azure'" shape="keycap" />
        <ReturnToBattleButton class="bp-fs-hud-plate bp-fs-hud-battle" @resume="emit('resume-battle')" />
      </span>
      <button
        type="button"
        class="bp-fs-hud-plate is-location bp-schale-control"
        :title="workspace?.isCompactLandscape ? stageLocationLabel + ' / ' + stageTimeLabel : '打开校园地图'"
        @click="emit('open-map', $event)"
      >
        <SchaleKeycapPlate variant="steel" shape="keycap" />
        <svg class="bp-fs-hud-icon" viewBox="0 0 20 20" fill="none" aria-hidden="true">
          <path d="M15.5 8.4c0 4.2-5.5 8.8-5.5 8.8S4.5 12.6 4.5 8.4a5.5 5.5 0 1 1 11 0Z" />
          <circle cx="10" cy="8.4" r="2" />
        </svg>
        <span class="bp-fs-hud-time">{{ workspace?.isCompactLandscape ? (stageTimeLabel.match(/\d{1,2}[:：]\d{2}/)?.[0] ?? stageTimeLabel) : stageTimeLabel }}</span>
        <span class="bp-fs-hud-sep" aria-hidden="true"></span>
        <strong class="bp-fs-hud-loc">{{ stageLocationLabel }}</strong>
      </button>

      <button
        type="button"
        class="bp-fs-hud-plate is-action bp-schale-control"
        aria-label="打开什亭之匣"
        @click="emit('open-function', $event)"
      >
        <SchaleKeycapPlate variant="azure" shape="keycap" />
        <svg class="bp-fs-hud-box-icon" viewBox="0 0 20 20" fill="none" aria-hidden="true">
          <path d="m10 2.5 4.1 6.8L10 17l-4.1-7.7Z" fill="currentColor" fill-opacity=".2" stroke="currentColor" stroke-width="1.3" stroke-linejoin="round" />
          <path d="m6 9.4 4 1.4 4-1.4M10 11v5" stroke="currentColor" stroke-width="1" />
          <ellipse cx="10" cy="10" rx="8.4" ry="2.8" transform="rotate(-22 10 10)" stroke="currentColor" stroke-width="1.15" />
        </svg>
        <span>什亭之匣</span>
      </button>

      <button
        v-if="hasThinkingContent"
        type="button"
        class="bp-fs-hud-plate is-action is-cot bp-schale-control"
        aria-label="打开思维链"
        @click="emit('open-thinking', $event)"
      >
        <SchaleKeycapPlate variant="arona" shape="keycap" />
        <svg class="bp-fs-cot-dot" viewBox="0 0 10 10" aria-hidden="true"><path d="M5 0 10 5 5 10 0 5Z" fill="currentColor" /></svg>
        <span>思维链</span>
      </button>
    </div>

    <div
      class="bp-stage-controls is-floating-fullscreen bp-schale-control"
      :class="{ 'is-chat-mode': narrativeViewMode === 'chat' }"
      role="group"
      aria-label="舞台显示控制"
    >
      <SchaleKeycapPlate variant="steel" shape="dock" />
      <button
        type="button"
        class="bp-stage-view-toggle bp-schale-control"
        :class="{ 'is-chat': narrativeViewMode === 'chat' }"
        :aria-pressed="narrativeViewMode === 'chat'"
        :aria-label="narrativeViewMode === 'chat' ? '切换到 GAL 模式' : '切换到气泡聊天模式'"
        @click="emit('toggle-view-mode')"
      >
        <SchaleKeycapPlate variant="azure" shape="pill" :active="narrativeViewMode === 'chat'" />
        <span class="bp-stage-ctrl-inner">
          <span class="bp-stage-view-toggle-icon" aria-hidden="true">
            <svg viewBox="0 0 24 24" focusable="false">
              <path d="M5 5.5h14v9.5h-7.2L7.2 18.5V15H5z" />
              <path d="M8.8 9.2h6.4M8.8 12h4.2" />
            </svg>
          </span>
          <span class="bp-stage-view-toggle-copy">
            <strong>{{ narrativeViewMode === 'chat' ? '气泡' : 'GAL' }}</strong>
          </span>
        </span>
      </button>
      <button v-if="workspace?.isCompactLandscape" type="button" class="bp-fs-mini-key bp-schale-control"
        :aria-label="isMidnightMode ? '切换日间模式' : '切换午夜模式'" @click="toggleMidnightMode">
        <SchaleKeycapPlate variant="steel" shape="pill" />
        <svg viewBox="0 0 20 20" fill="none" aria-hidden="true">
          <g v-if="isMidnightMode"><circle cx="10" cy="10" r="3.5"/><path d="M10 1v3m0 12v3M1 10h3m12 0h3M3.6 3.6l2 2m8.8 8.8 2 2M16.4 3.6l-2 2m-8.8 8.8-2 2"/></g>
          <path v-else d="M16.8 12A7.2 7.2 0 0 1 8 3.2a6.8 6.8 0 1 0 8.8 8.8Z"/>
        </svg>
      </button>
      <div class="bp-fs-settings-key bp-schale-control">
        <SchaleKeycapPlate variant="arona" shape="pill" />
        <NarrativeTextSettings />
      </div>
      <button v-if="workspace?.isCompactLandscape && workspace.orientationMode !== 'native'" type="button"
        class="bp-fs-mini-key bp-schale-control" aria-label="翻转方向" @click="workspace.flipVirtualLandscape()">
        <SchaleKeycapPlate variant="steel" shape="pill" />
        <svg viewBox="0 0 20 20" fill="none" aria-hidden="true"><path d="M3 12a7 7 0 0 1 14-1m-3-2 3 3 2-4M6 16h8"/></svg>
        <span class="bp-fs-flip-label">翻转</span>
      </button>
      <button v-if="workspace?.isCompactLandscape" type="button" class="bp-fs-mini-key bp-schale-control"
        aria-label="打开个人信息" @click="emit('open-overview')">
        <SchaleKeycapPlate variant="sky-steel" shape="pill" />
        <svg viewBox="0 0 20 20" fill="none" aria-hidden="true"><circle cx="10" cy="6" r="3.2"/><path d="M3.8 17c.5-3.7 2.7-5.4 6.2-5.4s5.7 1.7 6.2 5.4M7.5 12.2 10 15l2.5-2.8"/></svg>
        <span>信息</span><b v-if="turnUpdateCount && turnUpdateCount > 0" class="bp-fs-mini-count">
          <svg viewBox="0 0 20 16" preserveAspectRatio="none" aria-hidden="true"><path d="M4 1h15l-2 14H1Z" fill="#c82350" stroke="#ff91b2" vector-effect="non-scaling-stroke"/></svg>
          <span>{{ turnUpdateCount }}</span>
        </b>
      </button>
      <button v-if="workspace?.isCompactLandscape" type="button" class="bp-fs-mini-key bp-schale-control"
        aria-label="打开学园手机" @click="emit('open-phone')">
        <SchaleKeycapPlate variant="arona" shape="pill" />
        <svg viewBox="0 0 20 20" fill="none" aria-hidden="true"><rect x="5" y="2" width="10" height="16" rx="2"/><path d="M8.5 4h3M8 15.2h4"/></svg>
        <span>手机</span>
      </button>
      <button
        class="bp-stage-collapse-trigger bp-schale-control"
        type="button"
        aria-label="退出全屏模式"
        title="退出全屏模式"
        @click="emit('exit-fullscreen')"
      >
        <SchaleKeycapPlate variant="crimson" shape="pill" />
        <span class="bp-stage-ctrl-inner">
          <svg class="bp-stage-collapse-trigger-mark" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <path d="M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5" />
          </svg>
          <span class="bp-stage-view-toggle-copy">
            <strong class="bp-stage-collapse-trigger-label">退出</strong>
          </span>
        </span>
      </button>
    </div>
  </div>

  <div
    v-else
    class="bp-stage-frame"
    :class="{ 'has-battle': hasBattle }"
    :inert="backgroundInert"
    :aria-hidden="backgroundInert ? 'true' : undefined"
  >
    <VectorArt class="bp-stage-frame-image" />
    <ReturnToBattleButton v-if="hasBattle" class="bp-stage-battle-return" @resume="emit('resume-battle')" />
    <div class="bp-stage-utility-bay is-chest">
      <button
        class="bp-stage-function-ui-slot"
        type="button"
        aria-label="打开什亭之匣"
        @click="emit('open-function', $event)"
      >
        <span class="bp-stage-function-ui-shell" aria-hidden="true">
          <VectorArt kind="dock" class="bp-stage-function-ui" />
          <VectorArt kind="dialogue" class="bpv-compact-control-art" />
          <span class="bp-stage-function-ui-label">什亭之匣</span>
        </span>
      </button>
    </div>
    <div class="bp-stage-utility-bay is-trace">
      <button
        :class="['bp-stage-thinking-button', { 'is-empty': !hasThinkingContent }]"
        type="button"
        aria-label="打开思维链"
        @click="emit('open-thinking', $event)"
      >
        <VectorArt kind="trace" class="bp-stage-trace-ui" />
        <VectorArt kind="dialogue" class="bpv-compact-control-art" />
        <span class="bp-stage-thinking-copy" aria-hidden="true">
          <span class="bp-stage-thinking-dot"></span>
          <span class="bp-stage-thinking-button-mark">COT</span>
          <span class="bp-stage-thinking-button-text">思维链</span>
        </span>
      </button>
    </div>
    <div
      class="bp-stage-controls"
      :class="{ 'is-chat-mode': narrativeViewMode === 'chat' }"
      role="group"
      aria-label="舞台显示控制"
    >
      <StageControlPlate />
      <button
        type="button"
        class="bp-stage-view-toggle"
        :class="{ 'is-chat': narrativeViewMode === 'chat' }"
        :aria-pressed="narrativeViewMode === 'chat'"
        :aria-label="narrativeViewMode === 'chat' ? '切换到 GAL 模式' : '切换到气泡聊天模式'"
        @click="emit('toggle-view-mode')"
      >
        <span class="bp-stage-ctrl-inner">
          <span class="bp-stage-view-toggle-icon" aria-hidden="true">
            <svg viewBox="0 0 24 24" focusable="false">
              <path d="M5 5.5h14v9.5h-7.2L7.2 18.5V15H5z" />
              <path d="M8.8 9.2h6.4M8.8 12h4.2" />
            </svg>
          </span>
          <span class="bp-stage-view-toggle-copy">
            <strong>{{ narrativeViewMode === 'chat' ? '气泡' : 'GAL' }}</strong>
          </span>
        </span>
      </button>
      <button
        v-if="narrativeViewMode === 'chat' || fullscreen"
        type="button"
        class="bp-stage-theme-toggle"
        :class="{ 'is-midnight': isMidnightMode }"
        :aria-pressed="isMidnightMode"
        :title="isMidnightMode ? '切换日间模式' : '切换午夜模式'"
        :aria-label="isMidnightMode ? '切换日间模式' : '切换午夜模式'"
        @click="toggleMidnightMode"
      >
        <span class="bp-stage-ctrl-inner bp-stage-theme-inner">
          <svg v-if="isMidnightMode" class="bp-stage-theme-icon" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <circle cx="12" cy="12" r="4.2" />
            <path d="M12 2.8v2.4M12 18.8v2.4M2.8 12h2.4M18.8 12h2.4M5.5 5.5l1.7 1.7M16.8 16.8l1.7 1.7M18.5 5.5l-1.7 1.7M7.2 16.8l-1.7 1.7" />
          </svg>
          <svg v-else class="bp-stage-theme-icon" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <path d="M20.2 14.8A8.2 8.2 0 1 1 9.2 3.8a6.8 6.8 0 0 0 11 11Z" />
          </svg>
        </span>
      </button>
      <NarrativeTextSettings />
      <button
        v-if="!fullscreen"
        class="bp-stage-fullscreen-trigger"
        type="button"
        aria-label="进入三分全屏模式"
        title="进入三分全屏模式"
        @click="emit('enter-fullscreen')"
      >
        <span class="bp-stage-ctrl-inner">
          <svg class="bp-stage-collapse-trigger-mark" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5" />
          </svg>
          <span class="bp-stage-view-toggle-copy">
            <strong class="bp-stage-collapse-trigger-label">全屏</strong>
          </span>
        </span>
      </button>
      <button
        v-if="!fullscreen"
        class="bp-stage-collapse-trigger"
        type="button"
        aria-label="缩小剧情舞台"
        aria-controls="bp-narrative-panel"
        @click="emit('minimize')"
      >
        <span class="bp-stage-ctrl-inner">
          <svg class="bp-stage-collapse-trigger-mark" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <path d="M6.5 6.5h11.5M4 12h16M10 17.5h10" />
          </svg>
          <span class="bp-stage-view-toggle-copy">
            <strong class="bp-stage-collapse-trigger-label">最小化</strong>
          </span>
        </span>
      </button>
      <button
        v-else
        class="bp-stage-collapse-trigger"
        type="button"
        aria-label="退出全屏模式"
        title="退出全屏模式"
        @click="emit('exit-fullscreen')"
      >
        <span class="bp-stage-ctrl-inner">
          <svg class="bp-stage-collapse-trigger-mark" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <path d="M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5" />
          </svg>
          <span class="bp-stage-view-toggle-copy">
            <strong class="bp-stage-collapse-trigger-label">退出</strong>
          </span>
        </span>
      </button>
    </div>
    <div class="bp-stage-frame-info bp-stage-frame-info--time">{{ stageTimeLabel }}</div>
    <div class="bp-stage-frame-info bp-stage-frame-info--location">{{ stageLocationLabel }}</div>
    <StageMapButton
      v-if="!isNarrativeMinimized"
      @open="emit('open-map', $event)"
      @open-talent="emit('open-talent', $event)"
    />
  </div>

  <div
    v-if="narrativeViewMode === 'gal'"
    class="bp-galgame-screen"
    :class="{ 'is-cameo-turn': currentSegment?.presentation === 'cameo' }"
    :inert="backgroundInert"
    :aria-hidden="backgroundInert ? 'true' : undefined"
  >
    <div class="bp-galgame-scene-bg" aria-hidden="true">
      <img
        class="bp-scene-background-image"
        :src="stageSceneBackgroundUrl"
        alt=""
        decoding="async"
        @error="emit('scene-error')"
      />
      <div class="bp-scene-overlay"></div>
    </div>

    <div v-show="!cameoOnStage" class="bp-galgame-sprites">
      <div
        v-for="slot in portraitSlots"
        :id="`bp-galgame-${slot.side}-sprite`"
        :key="slot.side"
        :class="['bp-actor-sprite', `is-${slot.side}`, { 'is-active': slot.active, 'is-muted': slot.muted }]"
        role="button"
        tabindex="0"
        :aria-label="`查看${slot.visible?.label ?? slot.label}立绘`"
        @click="preview(slot.visible, $event)"
        @keydown.enter="preview(slot.visible, $event)"
        @keydown.space.prevent="preview(slot.visible, $event)"
      >
        <TransitionGroup @before-leave="el => el.classList.remove('is-visible')">
          <img
            v-for="layer in slot.layers"
            :key="layer.key"
            class="bp-actor-portrait"
            :class="{ 'is-visible': layer.src === slot.visible?.src }"
            :alt="layer.src === slot.visible?.src ? `${slot.visible.label} 立绘占位` : ''"
            :aria-hidden="layer.src === slot.visible?.src ? undefined : 'true'"
            decoding="async"
            :fetchpriority="layer.src === slot.target ? 'high' : 'low'"
            :src="layer.src"
            @load="layer.load"
            @error="layer.error"
          />
        </TransitionGroup>
      </div>
    </div>

    <CameoStandee
      v-if="cameoLayer"
      :key="cameoLayer.key"
      v-show="cameoOnStage"
      @load.capture="cameoLayer.load"
      @error.capture="cameoLayer.error"
    />
    <div
      class="bp-galgame-dialog-area"
      :class="{
        'is-user-turn': isCurrentUserSpeaking,
        'is-npc-turn': isCurrentNpcSpeaking,
      }"
      role="region"
      aria-live="polite"
      aria-label="当前剧情段落"
    >
      <div v-if="currentSegment !== null && activeSpeakerName !== null" class="bp-speaker-tag">
        <span class="bp-speaker-name">
          <DialogueVectorPlate variant="speaker" />
          <span class="bp-speaker-name-text">{{ activeSpeakerName }}</span>
        </span>
        <span v-if="activeSpeakerAffiliation !== null" class="bp-speaker-affiliation">
          <DialogueVectorPlate variant="affiliation" />
          <span class="bp-speaker-affiliation-text">{{ activeSpeakerAffiliation }}</span>
        </span>
      </div>

      <template v-if="currentSegment !== null">
        <div
          :class="[
            'bp-dialogue-panel',
            {
              'is-user-turn': isCurrentUserSpeaking,
              'is-npc-turn': isCurrentNpcSpeaking,
            },
          ]"
          :style="{
            '--bp-dialogue-progress': `${segmentCount > 0 ? Math.min(100, Math.max(0, ((currentIndex + 1) / segmentCount) * 100)) : 0}%`,
          }"
        >
          <div class="bp-dialogue-copy">
            <p class="bp-dialogue-text">
              <NarrativeRgbText :text="currentSegment.text" :rgb-spans="currentSegment.rgbSpans" dark />
            </p>

            <div class="bp-dialogue-rail">
              <div class="bp-dialogue-meta-strip">
                <div class="bp-dialogue-preview-row" aria-label="段落切换">
                  <button
                    v-for="(segment, idx) in (workspace?.isCompactLandscape ? previewSegments.slice(0, 2) : previewSegments)"
                    :id="`bp-dialogue-preview-${segment.id}`"
                    :key="segment.id"
                    type="button"
                    :class="['bp-dialogue-preview-chip', { 'is-active': segment.id === currentSegment.id }]"
                    :aria-current="segment.id === currentSegment.id ? 'step' : undefined"
                    :aria-label="`跳到第 ${idx + 1} 段（${segmentSpeakerLabel(segment)}）`"
                    :title="segmentSpeakerLabel(segment)"
                    @click="emit('jump-segment', segment.id)"
                  >
                    <DialogueVectorPlate variant="chip" :active="segment.id === currentSegment.id" />
                    <span class="bp-dialogue-preview-chip-label">{{ segmentSpeakerLabel(segment) }}</span>
                  </button>
                </div>
              </div>

              <div class="bp-dialogue-actions">
                <button
                  id="bp-dialogue-prev-button"
                  type="button"
                  class="bp-button bp-dialogue-next-button is-previous"
                  :disabled="currentIndex <= 0"
                  @click="emit('previous')"
                >
                  <DialogueVectorPlate variant="prev" />
                  <span class="bp-dialogue-btn-inner">
                    <svg class="bp-dialogue-btn-arrow" viewBox="0 0 16 16" fill="none" aria-hidden="true">
                      <path d="M10.5 3.2 5.6 8l4.9 4.8" />
                      <path d="M6.8 5.2 4 8l2.8 2.8" opacity=".48" />
                    </svg>
                    <span>上一段</span>
                  </span>
                </button>

                <span class="bp-dialogue-counter">
                  <DialogueVectorPlate variant="counter" />
                  <span class="bp-dialogue-counter-inner">
                    <span class="bp-dialogue-counter-cur">{{ String(currentIndex + 1).padStart(2, '0') }}</span>
                    <span class="bp-dialogue-counter-sep" aria-hidden="true">/</span>
                    <span class="bp-dialogue-counter-total">{{ String(segmentCount).padStart(2, '0') }}</span>
                  </span>
                </span>

                <button
                  v-if="!isAtEnd"
                  id="bp-dialogue-next-button"
                  type="button"
                  class="bp-button bp-dialogue-next-button"
                  @click="emit('next')"
                >
                  <DialogueVectorPlate variant="next" />
                  <span class="bp-dialogue-btn-inner">
                    <span>下一段</span>
                    <svg class="bp-dialogue-btn-arrow" viewBox="0 0 16 16" fill="none" aria-hidden="true">
                      <path d="M5.5 3.2 10.4 8l-4.9 4.8" />
                      <path d="M9.2 5.2 12 8l-2.8 2.8" opacity=".48" />
                    </svg>
                  </span>
                </button>

                <button
                  v-else
                  id="bp-dialogue-reverse-button"
                  type="button"
                  class="bp-button bp-dialogue-next-button is-restart"
                  @click="emit('reverse')"
                >
                  <DialogueVectorPlate variant="restart" />
                  <span class="bp-dialogue-btn-inner">
                    <span>重开</span>
                    <svg class="bp-dialogue-btn-arrow is-loop" viewBox="0 0 16 16" fill="none" aria-hidden="true">
                      <path d="M12.5 7.8a4.6 4.6 0 1 1-1.3-3.2" />
                      <path d="M11.6 2.5v2.6H9" />
                    </svg>
                  </span>
                </button>
              </div>
            </div>
          </div>
        </div>
      </template>

      <div v-else class="bp-empty-state">没有可显示的正文段落</div>
    </div>
  </div>

  <div v-else class="bp-chat-screen" :inert="backgroundInert" :aria-hidden="backgroundInert ? 'true' : undefined">
    <NarrativeBubbleThread
      :rows="chatRows"
      :active-source-index="currentSegment?.sourceIndex ?? null"
      :is-streaming="isStreaming"
      :scene-background-url="stageSceneBackgroundUrl"
      layout="desktop"
      @scene-error="emit('scene-error')"
    />
  </div>
</template>

<script setup lang="ts">
import CameoStandee from '../../modules/CameoStandee.vue';
import { computed, inject } from 'vue';
import { FULLSCREEN_WORKSPACE_KEY } from '../../fullscreen/fullscreen-controller';
import SchaleKeycapPlate from '../../fullscreen/SchaleKeycapPlate.vue';
import type { NarrativeChatRow } from '../../engine/narrative-chat';
import StageMapButton from './StageMapButton.vue';
import StageControlPlate from '../../vector/StageControlPlate.vue';
import DialogueVectorPlate from '../../vector/DialogueVectorPlate.vue';
import VectorArt from '../../vector/VectorArt.vue';
import AronaAssistant from '../../modules/AronaAssistant.vue';
import { defineSyncedAsyncComponent } from '../../engine/style-sync';
import NarrativeRgbText from '../../modules/NarrativeRgbText.vue';
import NarrativeTextSettings from '../../modules/NarrativeTextSettings.vue';
const NarrativeBubbleThread = defineSyncedAsyncComponent(
  () => import(/* webpackChunkName: "bubble-chat" */ '../../modules/NarrativeBubbleThread.vue'),
);
import { useNarrativeChatTheme } from '../../modules/narrative-chat-theme';
import { createPortraitSwitch, type StagePortrait } from '../../engine/portrait-switch';
import ReturnToBattleButton from '../../battle/ReturnToBattleButton.vue';
import type { DialogueSegment, NarrativeViewMode } from '../../types/narrative';
import type { PortraitPreview } from '../types';

const { isMidnightMode, toggleMidnightMode } = useNarrativeChatTheme();
const workspace = inject(FULLSCREEN_WORKSPACE_KEY, undefined);

const props = defineProps<{
  backgroundInert: boolean;
  hasBattle?: boolean;
  isNarrativeMinimized: boolean;
  stageLocationLabel: string;
  activeSpeakerName: string | null;
  hasThinkingContent: boolean;
  stageTimeLabel: string;
  stageSceneBackgroundUrl: string;
  userPortrait: StagePortrait;
  npcPortrait: StagePortrait | null;
  nextNpcPortrait: StagePortrait | null;
  isCurrentUserSpeaking: boolean;
  isCurrentNpcSpeaking: boolean;
  currentSegment: DialogueSegment | null;
  activeSpeakerAffiliation: string | null;
  previewSegments: DialogueSegment[];
  currentIndex: number;
  isAtEnd: boolean;
  segmentCount: number;
  segmentSpeakerLabel: (segment: DialogueSegment) => string;
  narrativeViewMode: NarrativeViewMode;
  chatRows: NarrativeChatRow[];
  isStreaming: boolean;
  fullscreen?: boolean;
  turnUpdateCount?: number;
}>();

const emit = defineEmits<{
  restore: [];
  minimize: [];
  'enter-fullscreen': [];
  'open-overview': [];
  'open-phone': [];
  'exit-fullscreen': [];
  'open-manual-battle': [event: MouseEvent];
  'open-function': [event: MouseEvent];
  'open-thinking': [event: MouseEvent];
  'open-map': [event: MouseEvent];
  'open-talent': [event: MouseEvent];
  'scene-error': [];
  'preview-portrait': [portrait: PortraitPreview, event: Event];
  'jump-segment': [segmentId: string];
  previous: [];
  next: [];
  reverse: [];
  'toggle-view-mode': [];
  'resume-battle': [];
}>();

const { layers: userLayers, visible: visibleUser } = createPortraitSwitch(
  () => props.narrativeViewMode === 'gal' ? props.userPortrait : null,
  () => null,
);
const { layers: npcLayers, visible: visibleNpc, unavailable: npcUnavailable } = createPortraitSwitch(
  () => props.narrativeViewMode === 'gal' ? props.npcPortrait : null,
  () => props.narrativeViewMode === 'gal' ? props.nextNpcPortrait : null,
);
const cameoLayer = computed(() => npcLayers.value.find(layer => layer.cameo));
const cameoOnStage = computed(() => visibleNpc.value?.cameo || (props.npcPortrait?.cameo && npcUnavailable.value));
const portraitSlots = computed(() => [
  { side: 'user', visible: visibleUser.value, label: props.userPortrait.label, layers: userLayers.value,
    target: props.userPortrait.src, active: props.isCurrentUserSpeaking, muted: props.isCurrentNpcSpeaking },
  { side: 'npc', visible: visibleNpc.value, label: props.npcPortrait?.label ?? '角色',
    layers: npcLayers.value.filter(layer => !layer.cameo), target: props.npcPortrait?.src,
    active: props.isCurrentNpcSpeaking, muted: props.isCurrentUserSpeaking },
]);

function preview(portrait: { url: string; label: string } | null, event: Event) {
  if (portrait) emit('preview-portrait', { src: portrait.url, label: portrait.label }, event);
}
</script>
