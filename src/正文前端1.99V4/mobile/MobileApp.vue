<template>
  <div
    ref="rootElement"
    class="bpm-mobile-stack"
    :class="{ 'is-midnight-ui': isMidnightMode, 'is-midnight': isMidnightMode }"
  >
    <main
      ref="mapFrameElement"
      class="bpm-app-root"
      :class="{ 'is-chat-mode': narrativeViewMode === 'chat', 'is-talent-open': isTalentOpen, 'is-map-open': isCampusMapOpen }"
      tabindex="-1"
    >
      <MobileTacticalFrame variant="panel" />
      <header class="bpm-command" :inert="isOverlayOpen">
        <div v-if="inlineCombat" class="bpm-battle-key bp-schale-control">
          <SchaleKeycapPlate variant="crimson" /><ReturnToBattleButton @resume="resumeBattle" />
        </div>
        <div v-else class="bpm-academy">
          <AmamiMark v-phone-mark-name="true" /><strong>天海学园</strong>
          <small v-if="context.during_streaming" role="status"
            ><svg viewBox="0 0 12 12" aria-hidden="true">
              <path d="m6 0 1.6 4.4L12 6 7.6 7.6 6 12 4.4 7.6 0 6l4.4-1.6Z" /></svg
            >续写中</small
          >
        </div>
        <div class="bpm-command-keys">
          <button type="button" class="bpm-key bp-schale-control" aria-label="横屏全屏" @click="enterFullscreen()">
            <SchaleKeycapPlate variant="azure" /><svg viewBox="0 0 20 20" aria-hidden="true">
              <rect x="2" y="6" width="16" height="10" rx="1.5" />
              <path d="M4 4a6 6 0 0 1 6-2m-1-1 2 1-1 2M14 11h1" /></svg
            ><span>全屏</span>
          </button>
          <button
            type="button"
            class="bpm-key bp-schale-control"
            :aria-label="narrativeViewMode === 'gal' ? '切换到气泡聊天模式' : '切换到 GAL 模式'"
            :aria-pressed="narrativeViewMode === 'chat'"
            @click="toggleNarrativeViewMode"
          >
            <SchaleKeycapPlate variant="steel" shape="pill" :active="narrativeViewMode === 'chat'" /><span>{{
              narrativeViewMode === 'gal' ? 'GAL' : '气泡'
            }}</span>
          </button>
          <button
            type="button"
            class="bpm-key bpm-icon-key bp-schale-control"
            :aria-label="isMidnightMode ? '切换日间模式' : '切换午夜模式'"
            @click="toggleMidnightMode"
          >
            <SchaleKeycapPlate variant="steel" shape="pill" />
            <svg viewBox="0 0 20 20" aria-hidden="true">
              <g v-if="isMidnightMode">
                <circle cx="10" cy="10" r="3.5" />
                <path d="M10 1v3m0 12v3M1 10h3m12 0h3M3.6 3.6l2 2m8.8 8.8 2 2M16.4 3.6l-2 2m-8.8 8.8-2 2" />
              </g>
              <path v-else d="M16.8 12A7.2 7.2 0 0 1 8 3.2a6.8 6.8 0 1 0 8.8 8.8Z" />
            </svg>
          </button>
          <NarrativeTextSettings mobile />
        </div>
      </header>
      <div class="bpm-coordinates" :inert="isOverlayOpen">
        <button
          class="bpm-position bp-tb-plate"
          type="button"
          :title="stageLocationLabel + ' / ' + stageTimeLabel"
          @click="openCampusMap"
        >
          <TacticalSlantPlate variant="simple" /><svg viewBox="0 0 20 20" aria-hidden="true">
            <path d="M10 18S4 12 4 8a6 6 0 0 1 12 0c0 4-6 10-6 10Z" />
            <circle cx="10" cy="8" r="2" />
          </svg>
          <strong>{{ stageLocationLabel }}</strong
          ><i aria-hidden="true">/</i><span>{{ stageTimeLabel }}</span>
        </button>
        <button class="bpm-key bp-schale-control" type="button" @click="openThinkingPage">
          <SchaleKeycapPlate :variant="hasThinkingContent ? 'arona' : 'steel'" />
          <svg viewBox="0 0 20 20" aria-hidden="true">
            <path d="m10 2 2.1 5.9L18 10l-5.9 2.1L10 18l-2.1-5.9L2 10l5.9-2.1Z" />
            <circle v-if="hasThinkingContent" cx="17" cy="3" r="1.7" fill="#24e2f8" stroke="none" /></svg
          ><span>思维链</span>
        </button>
      </div>
      <nav class="bpm-facilities" aria-label="剧情功能" :inert="isOverlayOpen">
        <button type="button" class="bpm-key bp-schale-control" @click="openCampusMap">
          <SchaleKeycapPlate variant="steel" /><MapIcon name="map" /><span>校园地图</span>
        </button>
        <button type="button" class="bpm-key bp-schale-control" @click="openTalentStar">
          <SchaleKeycapPlate variant="steel" /><svg viewBox="0 0 20 20" aria-hidden="true">
            <ellipse cx="10" cy="10" rx="9" ry="3.5" transform="rotate(-32 10 10)" />
            <path d="m10 2 1.5 5.9 4.7 2.1-4.7 1.6L10 17l-1.5-5.4L4 10l4.5-2.1Z" /></svg
          ><span>天赋星盘</span>
        </button>
        <button type="button" class="bpm-key bp-schale-control" @click="openShittimDrawer">
          <SchaleKeycapPlate variant="sky-steel" /><svg viewBox="0 0 20 20" aria-hidden="true">
            <path d="m10 2 4 7-4 8-4-8Zm-4 7 4 2 4-2" />
            <ellipse cx="10" cy="10" rx="8" ry="3" transform="rotate(-26 10 10)" /></svg
          ><span>什亭之匣</span
          ><sup v-if="presentRelationshipContacts.length">{{ presentRelationshipContacts.length }}</sup>
        </button>
        <button type="button" class="bpm-key bp-schale-control" @click="extraPage = 'overview'">
          <SchaleKeycapPlate variant="arona" /><svg viewBox="0 0 20 20" aria-hidden="true">
            <path d="M2 5h16v11H2ZM11.5 8h4m-4 3h3" />
            <circle cx="7" cy="8.5" r="1.6" />
            <path d="M4.4 13.5a2.7 2.7 0 0 1 5.2 0" /></svg
          ><span>随身速览</span>
        </button>
      </nav>
      <div v-if="narrativeViewMode === 'gal'" class="bpm-reader" :inert="isOverlayOpen">
        <section
          class="bpm-viewfinder"
          aria-label="剧情立绘"
          @touchstart.passive="handleTouchStart"
          @touchend.passive="handleTouchEnd"
          @touchcancel="touchStart = null"
        >
          <img
            class="bpm-backdrop"
            :src="stageSceneBackgroundUrl"
            alt=""
            decoding="async"
            @error="handleStageSceneBackgroundError"
          />
          <CameoStandee
            v-if="cameoLayer"
            :key="cameoLayer.key"
            v-show="visiblePortrait?.cameo"
            @load.capture="cameoLayer.load"
            @error.capture="cameoLayer.error"
          />
          <button
            v-show="visiblePortrait && !visiblePortrait.cameo"
            type="button"
            class="bpm-subject"
            :aria-label="'鉴赏' + displayName + '立绘'"
            @click="openGallery"
          >
            <TransitionGroup leave-active-class="bpm-portrait-fade-leave-active" leave-to-class="bpm-portrait-fade-leave-to">
              <img
                v-for="layer in subjectLayers"
                :key="layer.key"
                class="bpm-portrait-fade-enter-active"
                :class="{ 'bpm-portrait-fade-enter-from': layer.src !== visiblePortrait?.src }"
                :alt="layer.src === visiblePortrait?.src ? displayName : ''"
                :aria-hidden="layer.src !== visiblePortrait?.src"
                decoding="async"
                :fetchpriority="layer.src === currentPortrait.src ? 'high' : 'low'"
                :src="layer.src"
                @load="layer.load"
                @error="layer.error"
              />
            </TransitionGroup>
          </button>
          <div v-if="!visiblePortrait" class="bpm-await-portrait">
            <svg viewBox="0 0 84 100" aria-hidden="true">
              <circle cx="42" cy="31" r="16" />
              <path d="M9 84c2-24 17-36 33-36s31 12 33 36Z" /></svg
            ><span>立绘待同步</span>
          </div>
          <svg class="bpm-finder-lines" width="100%" height="100%" aria-hidden="true">
            <defs>
              <linearGradient :id="shadeId" x1="0" x2="0" y1="0" y2="1">
                <stop stop-color="#071636" stop-opacity="0" />
                <stop offset="1" stop-color="#071636" stop-opacity=".66" />
              </linearGradient>
            </defs>
            <rect y="72%" width="100%" height="28%" :fill="`url(#${shadeId})`" />
            <rect
              x="1"
              y="1"
              :width="'calc(100% - 2px)'"
              :height="'calc(100% - 2px)'"
              fill="none"
              stroke="var(--bpm-thread)"
              vector-effect="non-scaling-stroke"
            />
            <path d="M5 23V5h27" fill="none" stroke="var(--bpm-cyan)" stroke-width="2" />
            <svg x="100%" y="0" overflow="visible">
              <path d="M-28 5h23v18" fill="none" stroke="#e6f8ff" stroke-width="1.5" />
            </svg>
            <svg x="0" y="100%" overflow="visible"><path d="M5-24v15h23" fill="none" stroke="#e6f8ff" /></svg>
            <svg x="100%" y="100%" overflow="visible">
              <path d="M-28-9h23v-15" fill="none" stroke="#24e2f8" stroke-width="1.5" />
            </svg>
            <svg x="50%" width="60" height="10" overflow="visible">
              <path d="M-30 3h60m-38 2h16" stroke="#d9fbff" opacity=".8" />
            </svg>
          </svg>
          <span class="bpm-subject-name bp-tb-plate"
            ><TacticalSlantPlate variant="simple" /><strong>{{ displayName }}</strong
            ><small v-if="displayAffiliation">{{ displayAffiliation }}</small></span
          >
        </section>
        <section class="bpm-dialogue" aria-label="当前剧情段落" aria-live="polite">
          <MobileDialogueFrame :speaker-kind="currentSegment?.kind" :progress="progressPercent" />
          <header class="bpm-dialogue-byline">
            <span class="bpm-nameplate"
              ><DialogueVectorPlate variant="speaker" /><strong>{{ activeSpeakerName }}</strong></span
            >
            <span v-if="activeSpeakerAffiliation" class="bpm-nameplate is-affiliation"
              ><DialogueVectorPlate variant="affiliation" /><span>{{ activeSpeakerAffiliation }}</span></span
            >
            <span class="bpm-nameplate is-counter"
              ><DialogueVectorPlate variant="counter" /><b>{{ paddedCurrentIndex }} / {{ paddedSegmentCount }}</b></span
            >
          </header>
          <div
            ref="passageElement"
            class="bpm-passage"
            @touchstart.passive="handleTouchStart"
            @touchend.passive="handleTouchEnd"
            @touchcancel="touchStart = null"
          >
            <NarrativeRgbText
              v-if="currentSegment"
              :text="currentSegment.text"
              :rgb-spans="currentSegment.rgbSpans"
              :dark="isMidnightMode"
            />
            <span v-else>等待正文段落</span>
          </div>
          <footer class="bpm-page-turn">
            <button
              v-for="item in previewSteps"
              :key="item.index"
              type="button"
              class="bpm-jump"
              :aria-label="'跳到第 ' + (item.index + 1) + ' 段'"
              @click="currentIndex = item.index"
            >
              <DialogueVectorPlate variant="chip" :active="currentIndex === item.index" /><span>{{ item.label }}</span>
            </button>
            <button class="bpm-previous" type="button" :disabled="currentIndex === 0" @click="retreatNarrative">
              <DialogueVectorPlate variant="prev" /><span>上一段</span>
            </button>
            <button type="button" :disabled="!segments.length" @click="advanceNarrative">
              <DialogueVectorPlate :variant="isAtEnd ? 'restart' : 'next'" /><span>{{
                isAtEnd ? '重开' : '下一段'
              }}</span>
            </button>
          </footer>
        </section>
      </div>
      <section v-else class="bpm-bubbles" :inert="isOverlayOpen">
        <NarrativeBubbleThread
          :rows="chatRows"
          :active-source-index="currentSegment?.sourceIndex ?? null"
          :is-streaming="context.during_streaming"
          :scene-background-url="stageSceneBackgroundUrl"
          layout="mobile"
          @scene-error="handleStageSceneBackgroundError"
        />
      </section>

      <div v-if="isShittimOpen" class="bpm-cover" role="dialog" aria-label="什亭之匣">
        <ShittimBattlePanel
          :present-contacts="presentRelationshipContacts"
          :contact-factions="contactFactions"
          :selected-contact="selectedRelationshipContact"
          :battle-pending="isStartingBattle"
          :battle-notice="battleLaunchNotice?.text ?? null"
          @close="closeShittimDrawer"
          @back="closeRelationshipContact"
          @select="openRelationshipContact"
          @start="startSelectedRelationshipBattle"
        />
      </div>
      <MobileQuickOverviewDrawer
        v-if="extraPage === 'overview'"
        :user-alias="userChatSpeakerName"
        :hero-avatar-url="getRelationshipAvatarUrl(userChatProfile) ?? userChatPortraitUrl"
        :stage-location-label="stageLocationLabel"
        :json-patch-panel="jsonPatchPanel"
        :json-patch-audit="jsonPatchAudit"
        @close="extraPage = null"
        @map="openCampusMap"
        @talent="openTalentStar"
        @bank="extraPage = 'bank'"
        @shop="extraPage = 'shop'"
        @shittim="openShittimDrawer"
        @contact="
          contact => {
            openShittimDrawer();
            openRelationshipContact(contact);
          }
        "
        @audit="handleJsonPatchAuditClick"
      />
      <section v-if="isThinkingPageOpen" class="bpm-cover bpm-record" role="dialog" aria-label="思维链记录">
        <MobileTacticalFrame variant="modal" />
        <header class="bpm-cover-heading">
          <strong>思维链记录</strong><small>共 {{ thinkingContent.length }} 字</small>
          <button type="button" class="bpm-key bp-schale-control" @click="closeThinkingPage">
            <SchaleKeycapPlate variant="steel" /><span>返回</span>
          </button>
        </header>
        <pre>{{ thinkingContent || '本层暂无思维链记录' }}</pre>
      </section>
      <div v-if="extraPage === 'bank' || extraPage === 'shop'" class="bpm-cover bpm-facility-page">
        <KisaragiBankPage v-if="extraPage === 'bank'" @back="extraPage = 'overview'" /><Gyaru24Page
          v-else
          @back="extraPage = 'overview'"
        />
      </div>
      <section
        v-if="gallery"
        class="bpm-cover bpm-gallery"
        role="dialog"
        aria-label="立绘鉴赏"
        @click.self="gallery = null"
      >
        <img :src="gallery.src" :alt="gallery.name" />
        <footer>
          <span class="bpm-nameplate"
            ><DialogueVectorPlate variant="speaker" /><strong>{{ gallery.name }}</strong></span
          >
          <button type="button" class="bpm-key bp-schale-control" @click="gallery = null">
            <SchaleKeycapPlate variant="crimson" /><span>关闭</span>
          </button>
        </footer>
      </section>
      <InlineBattleView
        v-if="floorBattle"
        :key="floorBattle.id"
        :session="floorBattle"
        :fullscreen="false"
        :stage-location-label="stageLocationLabel"
        :stage-time-label="stageTimeLabel"
        :midnight-mode="isMidnightMode"
      />
    </main>

    <section v-if="context.parallel_events?.length" class="bpm-logbook">
      <MobileTacticalFrame variant="card" accent="cyan" />
      <header class="bpm-section-heading">
        <strong class="bpm-caption bp-tb-plate"><TacticalSlantPlate variant="simple" />并行事件</strong
        ><small>{{ context.parallel_events.length }} 条</small>
        <button
          type="button"
          class="bpm-key bp-schale-control"
          :aria-expanded="eventsOpen"
          @click="eventsOpen = !eventsOpen"
        >
          <SchaleKeycapPlate variant="steel" shape="pill" /><span>{{ eventsOpen ? '收起' : '展开' }}</span>
        </button>
      </header>
      <article
        v-for="event in eventRows"
        :key="event.character + event.description"
        class="bpm-event"
      >
        <img v-if="event.avatarUrl" :src="event.avatarUrl" alt="" />
        <div>
          <strong>{{ event.character }}</strong>
          <small>{{ event.affiliation }}</small>
          <p>{{ event.description }}</p>
        </div>
      </article>
    </section>

    <StandaloneSupportPanel
      v-if="hasChoiceOptions || context.choice_analysis"
      kind="choices"
      :is-midnight-mode="isMidnightMode"
    >
      <section class="bpm-logbook bpm-routes" aria-label="行动路线">
        <MobileTacticalFrame variant="card" accent="cobalt" />
        <header class="bpm-section-heading">
          <span class="bpm-series bp-tb-plate"><TacticalSlantPlate variant="simple" />01</span><strong>行动路线</strong
          ><small>{{ allChoiceOptions.length }} 条</small>
          <button
            v-if="context.choice_analysis && !isChoicePanelCollapsed"
            type="button"
            class="bpm-key bp-schale-control"
            :aria-expanded="analysisOpen"
            @click="analysisOpen = !analysisOpen"
          >
            <SchaleKeycapPlate variant="arona" shape="pill" :active="analysisOpen" /><span>阿洛娜分析</span>
          </button>
          <button
            type="button"
            class="bpm-key bp-schale-control"
            :aria-expanded="!isChoicePanelCollapsed"
            @click="isChoicePanelCollapsed = !isChoicePanelCollapsed"
          >
            <SchaleKeycapPlate variant="steel" shape="pill" /><span>{{
              isChoicePanelCollapsed ? '展开' : '收起'
            }}</span>
          </button>
        </header>
        <button
          v-if="isChoicePanelCollapsed"
          class="bpm-summary bp-tb-plate"
          type="button"
          @click="isChoicePanelCollapsed = false"
        >
          <TacticalSlantPlate variant="simple" /><span>{{ selectedChoiceSummary }}</span>
        </button>
        <div v-else class="bpm-route-list">
          <AronaChoiceAnalysis v-if="analysisOpen && context.choice_analysis" :text="context.choice_analysis" />
          <button
            v-for="entry in choiceOptionPartition.regular"
            :key="entry.key"
            type="button"
            class="bpm-route"
            :aria-pressed="selectedChoiceOptionKey === entry.key"
            @click="handleChoiceOptionClick(entry)"
          >
            <span class="bp-fs-choice-frame-slices" aria-hidden="true">
              <span
                v-for="slice in ['left', 'mid', 'right']"
                :key="slice"
                class="bp-fs-choice-slice"
                :class="'is-' + slice"
                ><img :src="choiceFrameUrls[entry.displayIndex % 2]" alt="" decoding="async"
              /></span>
            </span>
            <span class="bpm-route-id bp-tb-plate"
              ><DialogueVectorPlate variant="chip" :active="selectedChoiceOptionKey === entry.key" /><b>{{
                entry.option.label
              }}</b></span
            >
            <strong>{{ entry.option.text }}</strong>
          </button>
          <button
            v-if="choiceOptionPartition.sexBattle"
            class="bpm-duel bp-schale-control"
            type="button"
            :disabled="isLaunchingChoiceBattle"
            @pointerenter="prewarmBattleEntrance"
            @focus="prewarmBattleEntrance"
            @click="handleSexBattleChoiceClick(choiceOptionPartition.sexBattle)"
          >
            <SchaleKeycapPlate
              variant="crimson"
              shape="dock"
              :active="selectedChoiceOptionKey === choiceOptionPartition.sexBattle.key"
            />
            <span
              ><strong>E · 发起性斗</strong
              ><small>{{
                isLaunchingChoiceBattle ? '正在发起性斗…' : choiceOptionPartition.sexBattle.option.text
              }}</small></span
            >
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path
                d="m3 2 4 2 12 13-2 2L4 6Zm18 0-4 2-5 6 2 2 6-6ZM9 14l2 2-5 4-2-2Zm-6 2 5 5m8-5 5 5M4 20l-2 2m18-2 2 2"
              />
            </svg>
          </button>
          <p v-if="choiceNotice" role="status">{{ choiceNotice.text }}</p>
        </div>
      </section>
    </StandaloneSupportPanel>

    <StandaloneSupportPanel v-if="jsonPatchPanel" kind="variables" :is-midnight-mode="isMidnightMode">
      <section class="bpm-logbook bpm-variables" aria-label="变量更新">
        <MobileTacticalFrame variant="card" accent="cyan" />
        <header class="bpm-section-heading">
          <strong>变量更新</strong><small>{{ jsonPatchPanel.operations.length }} 条</small>
          <button
            v-if="jsonPatchPanel.operations.length"
            class="bpm-key bp-schale-control"
            type="button"
            :disabled="jsonPatchAudit.status === 'checking'"
            @click="auditVariables"
          >
            <SchaleKeycapPlate variant="arona" shape="pill" /><span>{{
              jsonPatchAudit.status === 'checking' ? '校对中…' : '校对变量'
            }}</span>
          </button>
          <button
            type="button"
            class="bpm-key bp-schale-control"
            :aria-expanded="!isJsonPatchPanelCollapsed"
            @click="isJsonPatchPanelCollapsed = !isJsonPatchPanelCollapsed"
          >
            <SchaleKeycapPlate variant="steel" shape="pill" /><span>{{
              isJsonPatchPanelCollapsed ? '展开' : '收起'
            }}</span>
          </button>
        </header>
        <button
          v-if="isJsonPatchPanelCollapsed"
          type="button"
          class="bpm-summary bp-tb-plate"
          @click="isJsonPatchPanelCollapsed = false"
        >
          <TacticalSlantPlate variant="simple" /><span>{{ latestJsonPatchSummary }}</span>
        </button>
        <div v-else class="bpm-changes">
          <article v-for="op in jsonPatchPanel.operations" :key="op.index" class="bpm-change" :class="'is-' + op.tone">
            <svg width="6" height="100%" aria-hidden="true">
              <svg width="6" height="100%" viewBox="0 0 6 48" preserveAspectRatio="none">
                <path d="m1 5 4-4v41l-4 5Z" fill="currentColor" />
              </svg>
            </svg>
            <span class="bpm-op bp-tb-plate"><TacticalSlantPlate variant="simple" />{{ op.opLabel }}</span>
            <div>
              <small>{{ op.pathTrail }}</small
              ><strong>{{ op.title }}</strong
              ><span>{{ op.valuePrefix }} {{ op.valueText ?? op.emptyValueText }}</span>
            </div>
          </article>
          <p v-if="jsonPatchAudit.summary" role="status">{{ jsonPatchAudit.summary }}</p>
          <ul v-if="jsonPatchAudit.items.length">
            <li v-for="item in jsonPatchAudit.items" :key="item.index">
              <b>{{ item.label }}</b> {{ item.message }}
            </li>
          </ul>
          <details :open="!jsonPatchPanel.operations.length">
            <summary>查看原始补丁</summary>
            <pre>{{ context.json_patch_blocks.at(-1) }}</pre>
          </details>
        </div>
      </section>
    </StandaloneSupportPanel>
    <CampusMapDialog
      v-if="isCampusMapOpen"
      :frame-element="mapFrameElement"
      :location-label="stageLocationLabel"
      :time-label="stageTimeLabel"
      :launch-origin="campusMapOrigin"
      @close="closeCampusMap"
    />
    <TalentStarView v-if="isTalentOpen" :frame-element="mapFrameElement" @close="closeTalentStar" />
  </div>
</template>

<script setup lang="ts">
import '../fullscreen/fullscreen-workspace.css';
import { prewarmBattleEntrance } from '../map/shared-three-loader';
import '../styles/mobile-embed.css';
import StandaloneSupportPanel from '../modules/StandaloneSupportPanel.vue';
import NarrativeRgbText from '../modules/NarrativeRgbText.vue';
import { computed, inject, onBeforeUnmount, onMounted, nextTick, ref, shallowRef, useId, watch } from 'vue';
import MobileTacticalFrame from './MobileTacticalFrame.vue';
import MobileDialogueFrame from './MobileDialogueFrame.vue';
import SchaleKeycapPlate from '../fullscreen/SchaleKeycapPlate.vue';
import TacticalSlantPlate from '../fullscreen/TacticalSlantPlate.vue';
import DialogueVectorPlate from '../vector/DialogueVectorPlate.vue';
import AronaChoiceAnalysis from '../modules/AronaChoiceAnalysis.vue';
import { useNarrativeChatTheme } from '../modules/narrative-chat-theme';
import { useNarrativeFullscreenMode } from '../fullscreen/fullscreen-mode';
import { setFloatingPhoneSuppressed } from '../phone/runtime';
import AmamiMark from '../vector/AmamiMark.vue';
import { vPhoneMarkName } from '../fullscreen/fullscreen-controller';
import MapIcon from '../map/MapIcon.vue';
import ReturnToBattleButton from '../battle/ReturnToBattleButton.vue';
import { hideInlineCombat, showInlineCombat, useInlineCombat } from '../battle/inline-session';
import { restoreFocus } from '../desktop/overlay-focus';
import { runWithSuppressedMessageMutation } from '../engine/renderer-host';
import { defineSyncedAsyncComponent } from '../engine/style-sync';
import { buildNarrativeChatRows } from '../engine/narrative-chat';
import type { NarrativeChatAvatarCandidate } from '../engine/narrative-chat';

function notifyAsyncModuleLoadFailed(label: string) {
  showTavernNotice(`${label}暂时无法打开，如果刚刚更新过界面，请刷新酒馆页面后再试。`, `${label}加载失败`, 'error');
}

const CampusMapDialog = defineSyncedAsyncComponent(
  () => import(/* webpackChunkName: "campus-map" */ '../map/CampusMapDialog.vue'),
  {
    label: '校园地图',
    fallbackClass: 'amami-campus-map-portal',
    onError: () => {
      isCampusMapOpen.value = false;
      notifyAsyncModuleLoadFailed('校园地图');
    },
  },
);
const TalentStarView = defineSyncedAsyncComponent(
  () => import(/* webpackChunkName: "talent-star" */ '../talent/TalentStarView.vue'),
  {
    label: '天赋星盘',
    fallbackClass: 'amami-talent-portal',
    onError: () => {
      isTalentOpen.value = false;
      notifyAsyncModuleLoadFailed('天赋星盘');
    },
  },
);
const InlineBattleView = defineSyncedAsyncComponent(
  () => import(/* webpackChunkName: "inline-battle" */ '../battle/InlineBattleView.vue'),
  {
    label: '性斗界面',
    fallbackClass: 'bp-inline-battle',
    onError: () => {
      hideInlineCombat(context.message_id);
      if (inlineCombat.value) inlineCombat.value.opened = false;
      notifyAsyncModuleLoadFailed('性斗界面');
    },
  },
);
const ShittimBattlePanel = defineSyncedAsyncComponent(
  () => import(/* webpackChunkName: "shittim-panel" */ '../modules/ShittimBattlePanel.vue'),
  {
    label: '什亭之匣',
    fallbackClass: 'bpm-cover',
    onError: () => {
      isShittimOpen.value = false;
      notifyAsyncModuleLoadFailed('什亭之匣');
    },
  },
);
const MobileQuickOverviewDrawer = defineSyncedAsyncComponent(() => import('./MobileQuickOverviewDrawer.vue'));
const KisaragiBankPage = defineSyncedAsyncComponent(
  () => import(/* webpackChunkName: "kisaragi-bank" */ '../bank/KisaragiBankPage.vue'),
  { label: '如月银行' },
);
const Gyaru24Page = defineSyncedAsyncComponent(
  () => import(/* webpackChunkName: "gyaru24-shop" */ '../shop/Gyaru24Page.vue'),
  { label: '辣妹24' },
);

import { stripDialogueMapBlocks } from '../engine/dialogue-map';
import { cleanTextKeepingTucao } from '../engine/tucao-cameo';
import { konataCameo, resolveCameoAvatarCandidates } from '../modules/cameo-profile';
import CameoStandee from '../modules/CameoStandee.vue';
import { splitDialogueSource } from '../engine/dialogue-splitter';
import { matchesUserIdentityName } from '../engine/user-identity';
import { getRelationshipAvatarUrl } from '../assets/relationship-avatar';
import { readPlayerIdentityId } from '../identity/selection';
import { resolveIdentityPortraitProfile } from '../identity/presentation';
import { deriveKnownCharactersForContent } from '../engine/known-characters';
import { readUserPortraitGender, readUserRoleName } from '../engine/tavern-variable-runtime';
import { startConfiguredSexBattle, startManualSexBattle } from '../engine/sex-battle-runtime';
import NarrativeTextSettings from '../modules/NarrativeTextSettings.vue';
const NarrativeBubbleThread = defineSyncedAsyncComponent(
  () => import(/* webpackChunkName: "bubble-chat" */ '../modules/NarrativeBubbleThread.vue'),
);
import { cameoPortrait, createPortraitSwitch, updatePortraitOwners, type StagePortrait } from '../engine/portrait-switch';
import { useNarrativeViewMode } from '../modules/narrative-view-mode';
import {
  getFullbodyPortraitUrl,
  resolveFullbodyAssetUrl,
  resolveFullbodyPortraitDisplayName,
  resolveFullbodyPortraitProfile,
  resolveUserPortraitProfile,
} from '../portrait-registry';
import type { FullbodyPortraitProfile } from '../portrait-registry';
import type { ContentRendererContext } from '../types/content-renderer';
import type { DialogueSegment, DialogueSource } from '../types/narrative';
import {
  createChoiceOptionKey,
  parseJsonPatchPanel,
  partitionChoiceOptions,
  partitionRelationshipContacts,
  type ChoiceOptionEntry,
} from '../desktop/panel-runtime';
import { useJsonPatchAudit } from '../desktop/use-jsonpatch-audit';
import {
  createRelationshipContact,
  groupContactsByFaction,
  readRelationshipSystemView,
  resolveRelationshipAvatarUrl,
  resolveRelationshipProfile,
  showTavernNotice,
  writeTextToTavernInput,
  focusTavernInput,
} from './relationship-runtime';
import type { RelationshipContact } from './relationship-runtime';
import { readMobileStageSceneView } from './scene-runtime';
import { useStageBackground } from '../modules/use-stage-background';

type BattleLaunchNotice = {
  kind: 'success' | 'warning' | 'error';
  text: string;
};

type ChoiceNotice = {
  kind: 'success' | 'warning' | 'error';
  text: string;
};

type TavernRuntime = typeof globalThis & {
  SillyTavern?: {
    name1?: string;
    name2?: string;
  };
  substitudeMacros?: (text: string) => string;
};

const injectedContext = inject<ContentRendererContext>('content_renderer_context');
if (injectedContext === undefined) {
  throw Error('[content-chat-renderer] missing content renderer context');
}
const context: ContentRendererContext = injectedContext;

const runtime = globalThis as TavernRuntime;
const inlineCombat = useInlineCombat(computed(() => context.message_id));
const USER_FULLBODY_PORTRAITS = {
  male: getFullbodyPortraitUrl('男主_黑西装校服_普通学生.png'),
  female: getFullbodyPortraitUrl('女主.png'),
};
const rootElement = ref<HTMLElement | null>(null);
const mapFrameElement = ref<HTMLElement | null>(null);
const currentIndex = ref(0);
const { narrativeViewMode, toggleNarrativeViewMode } = useNarrativeViewMode();
const passageElement = ref<HTMLElement | null>(null);
const { isMidnightMode, toggleMidnightMode } = useNarrativeChatTheme();
const { enterFullscreen, isFullscreenMode } = useNarrativeFullscreenMode();
// 全屏模式下由全屏工作台独占战斗实例，避免后台楼层卡片抢占开场演出并重复加载战斗页。
const floorBattle = computed<typeof inlineCombat.value>(() =>
  inlineCombat.value?.opened && !isFullscreenMode.value ? inlineCombat.value : undefined,
);
const shadeId = 'bpm-finder-' + useId();
const analysisOpen = ref(true);
const eventsOpen = ref(false);
const extraPage = ref<'overview' | 'bank' | 'shop' | null>(null);
const gallery = ref<{ src: string; name: string } | null>(null);
const choiceFrameUrls = ['阿洛娜选项.png', '普拉娜选项.png'].map(resolveFullbodyAssetUrl);
let swiped = false;
let touchStart: Touch | null = null;
const isShittimOpen = ref(false);
const isThinkingPageOpen = ref(false);
const isCampusMapOpen = ref(false);
const isTalentOpen = ref(false);
const campusMapReturnFocus = ref<HTMLElement | null>(null);
const campusMapOrigin = ref<[number, number] | null>(null);
const talentReturnFocus = ref<HTMLElement | null>(null);
const selectedRelationshipContact = shallowRef<RelationshipContact | null>(null);
const isStartingBattle = ref(false);
const battleLaunchNotice = ref<BattleLaunchNotice | null>(null);
const selectedChoiceOptionKey = ref<string | null>(null);
const choiceNotice = ref<ChoiceNotice | null>(null);
const isLaunchingChoiceBattle = ref(false);
const isChoicePanelCollapsed = ref(false);
let keyboardWindow: Window | null = null;
let restoreParallelSource: (() => void) | undefined;

const userAlias = computed(() =>
  firstResolvedName([safeSubstituteMacros('{{user}}'), runtime.SillyTavern?.name1, '你']),
);
const userRoleName = computed(() => readUserRoleName(context.message_id, context.variable_revision ?? 0));
const userPortraitGender = computed(() => readUserPortraitGender(context.message_id, context.variable_revision ?? 0));
const userChatSpeakerName = computed(() => userRoleName.value ?? userAlias.value);
const userChatProfile = computed(() => {
  const identity = readPlayerIdentityId(context.message_id, context.variable_revision ?? 0);
  return identity === null
    ? resolveUserPortraitProfile(userChatSpeakerName.value)
    : resolveIdentityPortraitProfile(identity);
});
const userChatPortraitUrl = computed(
  () => userChatProfile.value?.portraitUrl ?? USER_FULLBODY_PORTRAITS[userPortraitGender.value],
);
const fallbackNpcName = computed(() =>
  resolveFullbodyPortraitDisplayName(
    firstResolvedName([safeSubstituteMacros('{{char}}'), runtime.SillyTavern?.name2, '角色']),
  ),
);
const mobileStageScene = computed(() => readMobileStageSceneView(context.message_id, context.variable_revision ?? 0));
const stageTimeLabel = computed(() => mobileStageScene.value.timeLabel);
const stageLocationLabel = computed(() => mobileStageScene.value.locationLabel);
const { stageSceneBackgroundUrl, handleSceneBackgroundError: handleStageSceneBackgroundError } =
  useStageBackground(mobileStageScene);
const contentText = computed(() =>
  cleanTextKeepingTucao(safeSubstituteMacros(context.content ?? ''), stripHiddenBlocks),
);
const thinkingContent = computed(() => (context.thinking_content ?? '').trim());
const hasThinkingContent = computed(() => thinkingContent.value.length > 0);
const isOverlayOpen = computed(
  () =>
    isShittimOpen.value ||
    isThinkingPageOpen.value ||
    isCampusMapOpen.value ||
    isTalentOpen.value ||
    Boolean(extraPage.value || gallery.value || inlineCombat.value?.visible),
);
const overlayOwner = Symbol('mobile-overlay');
watch(isOverlayOpen, open => setFloatingPhoneSuppressed(open, overlayOwner), { immediate: true });
const allChoiceOptions = computed(() => context.choice_options ?? []);
const choiceOptionPartition = computed(() => partitionChoiceOptions(allChoiceOptions.value));
const hasChoiceOptions = computed(() => allChoiceOptions.value.length > 0);
const jsonPatchPanel = computed(() => parseJsonPatchPanel(context.json_patch_blocks?.at(-1)));
const { jsonPatchAudit, isJsonPatchPanelCollapsed, handleJsonPatchAuditClick } = useJsonPatchAudit(
  context,
  jsonPatchPanel,
);
const selectedChoiceSummary = computed(() => {
  const selectedKey = selectedChoiceOptionKey.value;
  if (selectedKey === null) {
    return `${allChoiceOptions.value.length} 条行动路线等待选择`;
  }

  const selectedOption = allChoiceOptions.value.find(
    (option, index) => createChoiceOptionKey(option, index) === selectedKey,
  );
  return selectedOption === undefined
    ? `${allChoiceOptions.value.length} 条行动路线等待选择`
    : `${selectedOption.label} · ${selectedOption.text}`;
});
const latestJsonPatchSummary = computed(() => {
  const latestOperation = jsonPatchPanel.value?.operations.at(-1);
  if (latestOperation === undefined) {
    return '原始变量片段已捕获';
  }

  const valueSummary = latestOperation.valueText ?? latestOperation.emptyValueText;
  return `${latestOperation.opLabel} · ${latestOperation.title} · ${valueSummary}`;
});

const dialogueSource = computed<DialogueSource>(() => ({
  id: `mobile-content-message-${context.message_id}`,
  messageId: String(context.message_id),
  content: contentText.value,
  knownCharacters: uniqueNonEmpty([
    ...deriveKnownCharactersForContent(
      contentText.value,
      fallbackNpcName.value,
      userRoleName.value ?? userAlias.value,
      runtime.SillyTavern?.name1,
    ),
    ...(context.dialogue_map ?? []).flatMap(entry => [entry.speaker, entry.focus]),
  ]),
  userAliases: uniqueNonEmpty([
    '{{user}}',
    userRoleName.value,
    userAlias.value,
    runtime.SillyTavern?.name1,
    '你',
    '我',
  ]),
  primaryUserName: userRoleName.value ?? userAlias.value,
  secondaryUserNames: [],
  dialogueMap: context.dialogue_map ?? [],
  speakerInferenceMode: context.during_streaming || context.dialogue_map.length === 0 ? 'conservative' : 'normal',
}));

const splitResult = computed(() => splitDialogueSource(dialogueSource.value));
const segments = computed(() => splitResult.value.segments);
const currentSegment = computed(() => segments.value[currentIndex.value] ?? null);
const isAtEnd = computed(() => segments.value.length > 0 && currentIndex.value >= segments.value.length - 1);
const chatRows = computed(() =>
  narrativeViewMode.value !== 'chat'
    ? []
    : buildNarrativeChatRows(splitResult.value.chatParagraphs, {
        resolveSpeakerName: resolveMobileChatSpeakerName,
        resolveAffiliation: resolveMobileChatAffiliation,
        resolveAvatarCandidates: resolveMobileChatAvatarCandidates,
      }),
);

const relationshipSystemView = computed(() =>
  readRelationshipSystemView(context.message_id, context.variable_revision ?? 0),
);
const relationshipContacts = computed(() => partitionRelationshipContacts(relationshipSystemView.value, createRelationshipContact));
const presentRelationshipContacts = computed(() => relationshipContacts.value.present);
const contactFactions = computed(() => groupContactsByFaction(relationshipContacts.value.known));
const eventRows = computed(() => eventsOpen.value ? context.parallel_events.map(event => {
  const profile = resolveRelationshipProfile(event.character);
  return {
    ...event,
    avatarUrl: resolveRelationshipAvatarUrl(event.character) || profile?.portraitUrl,
    affiliation: compactAffiliation(profile?.affiliation),
  };
}) : []);

function npcStagePortrait(name: string): StagePortrait {
  const profile = resolveCharacterProfile(name);
  return { src: profile?.portraitUrl ?? null, label: profile?.displayName ?? name,
    affiliation: compactAffiliation(profile?.affiliation) };
}

const portraitOwners = computed(() => {
  const portraits = new Map<string, StagePortrait>();
  return updatePortraitOwners(segments.value, segment => {
    const name = resolveNpcSpeakerFromSegment(segment);
    if (name === null) return null;
    let portrait = portraits.get(name);
    if (!portrait) {
      portrait = npcStagePortrait(name);
      portraits.set(name, portrait);
    }
    return portrait;
  });
});
const fallbackPortrait = computed(() => npcStagePortrait(fallbackNpcName.value));
const userPortrait = computed<StagePortrait>(() => ({
  src: userChatPortraitUrl.value, label: userChatSpeakerName.value,
  affiliation: compactAffiliation(userChatProfile.value?.affiliation),
}));

function portraitAt(index: number) {
  const segment = segments.value[index];
  if (segment?.presentation === 'cameo') return cameoPortrait;
  if (segment?.kind === 'user' && userPortrait.value.src) return userPortrait.value;
  return portraitOwners.value[index] ?? fallbackPortrait.value;
}

const currentPortrait = computed(() => portraitAt(currentIndex.value));
const { visible: visiblePortrait, layers } = createPortraitSwitch(
  () => narrativeViewMode.value === 'gal' ? currentPortrait.value : null,
  () => narrativeViewMode.value === 'gal' ? portraitAt(isAtEnd.value ? 0 : currentIndex.value + 1) : null,
);
const subjectLayers = computed(() => layers.value.filter(layer => !layer.cameo));
const cameoLayer = computed(() => layers.value.find(layer => layer.cameo));
const displayName = computed(() => (visiblePortrait.value ?? currentPortrait.value).label);
const displayAffiliation = computed(() => (visiblePortrait.value ?? currentPortrait.value).affiliation);

function openGallery(event: MouseEvent) {
  if (event.detail === 0) swiped = false;
  const portrait = visiblePortrait.value;
  if (portrait && !swiped) gallery.value = { src: portrait.url, name: portrait.label };
}

const activeSpeakerName = computed(() => {
  const segment = currentSegment.value;
  if (segment?.presentation === 'cameo') return konataCameo.name;
  if (segment === null || segment.kind === 'narration') {
    return '旁白';
  }

  if (segment.kind === 'user') {
    return userChatSpeakerName.value;
  }

  return resolveFullbodyPortraitDisplayName(normalizeVisibleSpeaker(segment.speaker) ?? currentPortrait.value.label);
});

const activeSpeakerAffiliation = computed(() => {
  const segment = currentSegment.value;
  if (segment?.presentation === 'cameo') return '';
  if (segment === null || segment.kind === 'narration') {
    return null;
  }

  if (segment.kind === 'user') {
    return compactAffiliation(userChatProfile.value?.affiliation);
  }

  return compactAffiliation(resolveCharacterProfile(activeSpeakerName.value)?.affiliation);
});

const previewSteps = computed(() => {
  const start = Math.max(0, Math.min(currentIndex.value, segments.value.length - 2));
  return segments.value.slice(start, start + 2).map((segment, offset) => ({
    index: start + offset,
    label: segment.kind === 'narration' ? '旁白' : resolveMobileChatSpeakerName(segment),
  }));
});
const paddedCurrentIndex = computed(() =>
  String(Math.min(currentIndex.value + 1, segments.value.length || 1)).padStart(2, '0'),
);
const paddedSegmentCount = computed(() => String(Math.max(segments.value.length, 1)).padStart(2, '0'));
const progressPercent = computed(() => {
  if (segments.value.length <= 1) {
    return segments.value.length === 0 ? 0 : 100;
  }

  return (currentIndex.value / (segments.value.length - 1)) * 100;
});

watch(
  () => splitResult.value.sourceContentHash,
  () => {
    currentIndex.value = Math.min(currentIndex.value, Math.max(segments.value.length - 1, 0));
  },
);

function resetPassageScroll() {
  if (passageElement.value) passageElement.value.scrollTop = 0;
}

watch(() => currentSegment.value?.id, resetPassageScroll, { flush: 'post' });

watch(
  stageLocationLabel,
  locationLabel => {
    context.set_variable_refresh_needed?.(locationLabel === '地点未同步');
  },
  { immediate: true },
);

watch(
  () => context.message_id,
  () => {
    isShittimOpen.value = false;
    isThinkingPageOpen.value = false;
    selectedRelationshipContact.value = null;
    battleLaunchNotice.value = null;
    selectedChoiceOptionKey.value = null;
    choiceNotice.value = null;
    isLaunchingChoiceBattle.value = false;
    isChoicePanelCollapsed.value = false;
    analysisOpen.value = true;
    eventsOpen.value = false;
    extraPage.value = null;
    gallery.value = null;
    isJsonPatchPanelCollapsed.value = false;
  },
);

watch(
  () => context.json_patch_blocks?.at(-1),
  () => {
    isJsonPatchPanelCollapsed.value = false;
  },
);

onMounted(() => {
  keyboardWindow = rootElement.value?.ownerDocument.defaultView ?? null;
  keyboardWindow?.addEventListener('keydown', handleKeydown);
  const message = keyboardWindow?.frameElement?.closest<HTMLElement>('.mes_text');
  if (message && context.parallel_events.length) {
    const tags = Array.from(message.querySelectorAll<HTMLElement>('parallel, parallel_events')).filter(
      tag => !tag.closest('[data-baipo-content-renderer-hidden], .TH-render'),
    );
    const originals = tags.map(tag => [tag, tag.hidden] as const);
    runWithSuppressedMessageMutation(message, () =>
      tags.forEach(tag => {
        tag.hidden = true;
      }),
    );
    restoreParallelSource = () =>
      originals.forEach(([tag, hidden]) => {
        tag.hidden = hidden;
      });
  }
});

onBeforeUnmount(() => {
  setFloatingPhoneSuppressed(false, overlayOwner);
  restoreParallelSource?.();
  keyboardWindow?.removeEventListener('keydown', handleKeydown);
  keyboardWindow = null;
});

function openShittimDrawer() {
  extraPage.value = null;
  if (isShittimOpen.value) {
    closeShittimDrawer();
    return;
  }

  isThinkingPageOpen.value = false;
  isShittimOpen.value = true;
  selectedRelationshipContact.value = null;
  battleLaunchNotice.value = null;
}

function resolveMapLaunchOrigin(event: MouseEvent | undefined, frame: HTMLElement | null): [number, number] {
  if (!frame) return [0.5, 0.5];
  const rect = frame.getBoundingClientRect();
  if (rect.width <= 0 || rect.height <= 0) return [0.5, 0.5];
  let cx = event?.clientX ?? 0;
  let cy = event?.clientY ?? 0;
  if (!event || (cx === 0 && cy === 0)) {
    const target = (event?.currentTarget ?? event?.target) as HTMLElement | null;
    const btnRect = target?.getBoundingClientRect?.();
    if (btnRect && (btnRect.width > 0 || btnRect.height > 0)) {
      cx = btnRect.left + btnRect.width / 2;
      cy = btnRect.top + btnRect.height / 2;
    } else {
      return [0.5, 0.5];
    }
  }
  return [
    Math.min(0.98, Math.max(0.02, (cx - rect.left) / rect.width)),
    Math.min(0.98, Math.max(0.02, (cy - rect.top) / rect.height)),
  ];
}

function openCampusMap(event: MouseEvent) {
  extraPage.value = null;
  campusMapReturnFocus.value = event.currentTarget as HTMLElement | null;
  campusMapOrigin.value = resolveMapLaunchOrigin(event, mapFrameElement.value);
  isCampusMapOpen.value = true;
}

function closeCampusMap(focusInput = false) {
  isCampusMapOpen.value = false;
  if (focusInput) nextTick(focusTavernInput);
  else restoreFocus(campusMapReturnFocus.value);
  campusMapReturnFocus.value = null;
}

function openTalentStar(event: MouseEvent) {
  extraPage.value = null;
  talentReturnFocus.value = event.currentTarget as HTMLElement | null;
  isTalentOpen.value = true;
}

function closeTalentStar() {
  isTalentOpen.value = false;
  restoreFocus(talentReturnFocus.value);
  talentReturnFocus.value = null;
}

function closeShittimDrawer() {
  isShittimOpen.value = false;
  selectedRelationshipContact.value = null;
  battleLaunchNotice.value = null;
}

function openThinkingPage() {
  closeShittimDrawer();
  isThinkingPageOpen.value = true;
}

function closeThinkingPage() {
  isThinkingPageOpen.value = false;
}

function openRelationshipContact(contact: RelationshipContact) {
  selectedRelationshipContact.value = contact;
  battleLaunchNotice.value = null;
}

function closeRelationshipContact() {
  selectedRelationshipContact.value = null;
  battleLaunchNotice.value = null;
}

async function startSelectedRelationshipBattle() {
  const contact = selectedRelationshipContact.value;
  if (contact === null || isStartingBattle.value) return;

  isStartingBattle.value = true;
  battleLaunchNotice.value = null;

  try {
    const enemyName = await startManualSexBattle(context.message_id, contact.name);
    showTavernNotice(`已向 ${enemyName} 发起性斗。`, '发起性斗', 'success');
    closeShittimDrawer();
    resumeBattle();
  } catch (error) {
    console.error('[正文前端·手机] 发起性斗失败:', error);
    const message = error instanceof Error ? error.message : '未能打开战斗页面。';
    battleLaunchNotice.value = { kind: 'error', text: message };
    showTavernNotice(message, '发起性斗失败', 'error');
  } finally {
    isStartingBattle.value = false;
  }
}

function resumeBattle() {
  extraPage.value = null;
  gallery.value = null;
  closeShittimDrawer();
  isThinkingPageOpen.value = false;
  isCampusMapOpen.value = false;
  isTalentOpen.value = false;
  showInlineCombat(context.message_id);
}

function auditVariables() {
  isJsonPatchPanelCollapsed.value = false;
  return handleJsonPatchAuditClick();
}

function handleChoiceOptionClick(entry: ChoiceOptionEntry) {
  const { option } = entry;
  const optionText = option.text.trim();
  if (optionText.length === 0) {
    return;
  }

  selectedChoiceOptionKey.value = entry.key;
  if (writeTextToTavernInput(optionText, 'append')) {
    choiceNotice.value = { kind: 'success', text: `已将选项 ${option.label} 追加到输入框。` };
    return;
  }

  choiceNotice.value = { kind: 'warning', text: '没有找到酒馆输入框，选项暂未填入。' };
  showTavernNotice('未找到酒馆输入框，无法填入选项。', '选项填入失败', 'warning');
}

async function handleSexBattleChoiceClick(entry: ChoiceOptionEntry) {
  if (isLaunchingChoiceBattle.value) {
    return;
  }

  selectedChoiceOptionKey.value = entry.key;
  choiceNotice.value = null;
  isLaunchingChoiceBattle.value = true;

  try {
    const enemyName = await startConfiguredSexBattle(context.message_id);
    resumeBattle();
    choiceNotice.value = { kind: 'success', text: `已向 ${enemyName} 发起性斗。` };
    showTavernNotice(`已向 ${enemyName} 发起性斗。`, '发起性斗', 'success');
  } catch (error) {
    console.error('[正文前端·手机] 启动已配置性斗失败:', error);
    const message = error instanceof Error ? error.message : '未能打开战斗页面。';
    choiceNotice.value = { kind: 'error', text: message };
    showTavernNotice(message, '发起性斗失败', 'error');
  } finally {
    isLaunchingChoiceBattle.value = false;
  }
}

function advanceNarrative() {
  if (segments.value.length === 0) {
    return;
  }

  currentIndex.value = isAtEnd.value ? 0 : currentIndex.value + 1;
}

function retreatNarrative() {
  if (currentIndex.value > 0) {
    currentIndex.value -= 1;
  }
}

function handleKeydown(event: KeyboardEvent) {
  if (inlineCombat.value?.visible) return;
  if (event.key === 'Escape' && (gallery.value || extraPage.value)) {
    gallery.value = null;
    extraPage.value = null;
    event.preventDefault();
    return;
  }
  if (event.key === 'Escape' && isThinkingPageOpen.value) {
    event.preventDefault();
    closeThinkingPage();
    return;
  }

  if (event.key === 'Escape' && isShittimOpen.value) {
    event.preventDefault();
    if (selectedRelationshipContact.value !== null) {
      closeRelationshipContact();
    } else {
      closeShittimDrawer();
    }
    return;
  }

  const target = event.target as HTMLElement | null;
  if (target !== null && target.closest('button, input, textarea, select, a, [contenteditable="true"]') !== null) {
    return;
  }

  if (isOverlayOpen.value || isTalentOpen.value) {
    return;
  }

  if (narrativeViewMode.value !== 'gal') {
    return;
  }

  if (event.key === 'ArrowRight' || event.key === ' ') {
    event.preventDefault();
    advanceNarrative();
  } else if (event.key === 'ArrowLeft') {
    event.preventDefault();
    retreatNarrative();
  }
}

function handleTouchStart(event: TouchEvent) {
  swiped = false;
  touchStart = event.touches.length === 1 ? event.touches[0] : null;
}

function handleTouchEnd(event: TouchEvent) {
  const start = touchStart;
  const end = event.changedTouches[0];
  touchStart = null;
  if (!start || !end || end.identifier !== start.identifier || event.touches.length) return;
  const distance = end.clientX - start.clientX;
  if (Math.abs(distance) < 48 || Math.abs(distance) <= Math.abs(end.clientY - start.clientY) * 1.35) return;

  swiped = true;
  if (distance < 0) {
    advanceNarrative();
  } else {
    retreatNarrative();
  }
}

function resolveNpcSpeakerFromSegment(segment: DialogueSegment | null | undefined) {
  if (segment === null || segment === undefined || segment.presentation === 'cameo') {
    return null;
  }

  if (segment.focusSpeaker !== null && segment.focusSpeaker !== undefined && !isUserSpeaker(segment.focusSpeaker)) {
    return segment.focusSpeaker;
  }

  if (segment.kind === 'npc' && segment.speaker !== null && !isUserSpeaker(segment.speaker)) {
    return segment.speaker;
  }

  return null;
}

function isUserSpeaker(speaker: string) {
  return (
    ['{{user}}', '你', '我'].includes(speaker.trim()) || matchesUserIdentityName(speaker, userChatSpeakerName.value)
  );
}

function resolveMobileChatSpeakerName(segment: DialogueSegment) {
  if (segment.kind === 'user') {
    return userChatSpeakerName.value;
  }

  return resolveFullbodyPortraitDisplayName(
    normalizeVisibleSpeaker(segment.speaker) ?? resolveNpcSpeakerFromSegment(segment) ?? fallbackNpcName.value,
  );
}

function resolveMobileChatAffiliation(segment: DialogueSegment) {
  const profile =
    segment.kind === 'user' ? userChatProfile.value : resolveCharacterProfile(resolveMobileChatSpeakerName(segment));
  return compactAffiliation(profile?.affiliation);
}

function resolveMobileChatAvatarCandidates(segment: DialogueSegment): NarrativeChatAvatarCandidate[] {
  if (segment.presentation === 'cameo') return resolveCameoAvatarCandidates();
  const speakerName = resolveMobileChatSpeakerName(segment);
  const qAvatarUrl =
    segment.kind === 'user'
      ? getRelationshipAvatarUrl(userChatProfile.value)
      : resolveRelationshipAvatarUrl(speakerName);
  const portraitUrl =
    segment.kind === 'user' ? userChatPortraitUrl.value : (resolveCharacterProfile(speakerName)?.portraitUrl ?? null);

  return [
    ...(qAvatarUrl === null ? [] : [{ url: qAvatarUrl, kind: 'avatar' as const }]),
    ...(portraitUrl === null || portraitUrl.length === 0 ? [] : [{ url: portraitUrl, kind: 'portrait' as const }]),
  ];
}

function resolveCharacterProfile(speaker: string): FullbodyPortraitProfile | null {
  return resolveFullbodyPortraitProfile(speaker);
}

function safeSubstituteMacros(text: string) {
  try {
    return runtime.substitudeMacros?.(text) ?? text;
  } catch {
    return text;
  }
}

function firstResolvedName(values: Array<string | null | undefined>) {
  return uniqueNonEmpty(values).find(value => !value.includes('{{') && !value.includes('}}')) ?? '角色';
}

function uniqueNonEmpty(values: Array<string | null | undefined>) {
  return Array.from(new Set(values.map(value => value?.trim() ?? '').filter(value => value.length > 0)));
}

function normalizeVisibleSpeaker(value: string | null | undefined) {
  const normalized = value?.trim() ?? '';
  if (normalized.length === 0 || normalized === '{{user}}' || normalized === '我' || normalized === '你') {
    return null;
  }

  return normalized;
}

function compactAffiliation(value: string | null | undefined) {
  const normalized = value?.trim() ?? '';
  if (normalized.length === 0) {
    return null;
  }

  return normalized.split(/[→/]/)[0]?.trim() ?? normalized;
}

const HIDDEN_CONTENT_BLOCK_TAGS = new Set([
  'analysis',
  'draft',
  'generate_image',
  'image',
  'image_prompt',
  'img',
  'jsonpatch',
  'nai',
  'novelai',
  'option',
  'prompt',
  'prompts',
  'reasoning',
  'redacted_reasoning',
  'scratchpad',
  'sd',
  'stable_diffusion',
  'style',
  'sum',
  'think',
  'thinking',
  'updatevariable',
  'w2p',
]);

function stripKnownControlTagBlocks(text: string) {
  let result = text;
  let previous = '';
  const pairedTagPattern = /<([A-Za-z][\w:-]*)(?:\s+[^>]*)?>[\s\S]*?<\/\1>/gi;

  while (result !== previous) {
    previous = result;
    result = result.replace(pairedTagPattern, (match, tagName: string) =>
      HIDDEN_CONTENT_BLOCK_TAGS.has(tagName.toLowerCase()) ? '' : match,
    );
  }

  return result;
}

function stripHiddenBlocks(text: string) {
  const withoutKnownBlocks = stripKnownControlTagBlocks(
    stripDialogueMapBlocks(text)
      .replace(/<!--[\s\S]*?-->/g, '')
      .replace(/<br\s*\/?>/gi, '\n'),
  );

  return withoutKnownBlocks
    .replace(/<\?[\s\S]*?\?>/g, '')
    .replace(/<\/?[A-Za-z][\w:-]*(?:\s+[^<>]*)?\s*\/?>/g, tag => (/^<\/?RGB\s*>$/i.test(tag) ? tag : ''))
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}
</script>
