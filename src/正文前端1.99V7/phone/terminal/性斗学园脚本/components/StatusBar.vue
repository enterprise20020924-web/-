<template>
  <Transition name="sk-phone">
    <div
      v-if="docked || isVisible"
      ref="phoneRoot"
      class="status-bar-overlay sda-ui sda-phone-ui skylink-phone"
      :class="{ 'is-docked': docked, 'is-handset': handheldUi }"
      :data-glass="docked ? phonePrefs.glassPreset : undefined"
      :data-motion="motionReduced ? 'reduced' : 'full'"
      :data-suspended="docked && dockedActive === false ? 'true' : undefined"
      @click.self="!docked && close()"
      @keydown.esc="onEscape"
    >
      <div ref="phoneContainerRef" class="status-bar-container" :style="phonePositionStyle" @click.stop>
        <div class="phone-device" :class="{ 'phone-dragging': isPhoneDragging, 'phone-lite-visuals': isLiteVisuals }">
          <div class="phone-frame" :class="phoneFrameClasses" :style="phoneStyle">
            <div
              v-if="!docked && !handheldUi"
              ref="phoneDragHandleRef"
              class="phone-drag-handle"
              :class="{ dragging: isPhoneDragging }"
              role="button"
              tabindex="0"
              title="拖动小手机"
              aria-label="拖动小手机"
              @pointerdown="handlePhonePointerDown"
              @keydown.space.prevent="resetPhonePosition"
              @keydown.enter.prevent="resetPhonePosition"
            >
              <span class="phone-drag-grip" aria-hidden="true"></span>
            </div>
            <div v-if="docked && currentPage !== 'home'" class="shittim-subpage-backdrop" aria-hidden="true">
              <img v-if="dockedSubpageBackdropSrc" class="shittim-subpage-backdrop-img" :src="dockedSubpageBackdropSrc" alt="" />
              <div class="shittim-subpage-backdrop-veil"></div>
            </div>
            <canvas
              v-if="docked && visitedSubpage"
              v-show="currentPage !== 'home' && !isLiteVisuals"
              ref="subpageThreeCanvasRef"
              class="shittim-subpage-three-canvas"
              aria-hidden="true"
            ></canvas>
            <div v-if="!docked" class="phone-wallpaper" :style="wallpaperLayerStyle">
              <img v-if="customWallpaperSrc" class="phone-wallpaper-image" :src="customWallpaperSrc" alt="" />
            </div>
            <div v-if="!docked" class="phone-tint"></div>
            <div v-if="!docked && !handheldUi" class="sk-phone-hardware">
              <span>{{ currentTime }}</span>
              <span class="sk-phone-camera" aria-hidden="true"><i></i></span>
              <span class="sk-phone-hardware-icons" aria-hidden="true"
                ><i class="fas fa-signal"></i><i class="fas fa-wifi"></i><i class="fas fa-battery-full"></i
              ></span>
            </div>
            <main class="phone-screen" :class="{ 'phone-screen-app': currentPage !== 'home' }" :inert="switcherOpen">
              <ShittimDockedScreen
                v-if="docked"
                v-show="currentPage === 'home'"
                :active="Boolean(isVisible && dockedActive !== false && currentPage === 'home')"
                :theme="phonePrefs.theme"
                :icon-style="phonePrefs.appIconStyle"
                :glass-preset="phonePrefs.glassPreset"
                :motion-reduced="motionReduced"
                :custom-wallpaper-src="customWallpaperSrc"
                :default-wallpaper="!customWallpaperSrc && !resolvingWallpaper"
                :assets="subscreenAssets"
                :personal-info="personalInfo"
                :personal-info-actions="personalInfoActions"
                :time-text="currentTime"
                :date-text="currentDate"
                :user-name="terminalUserName"
                :level="shittimMetrics.level"
                :rank="shittimMetrics.rank"
                :credits="shittimMetrics.credits"
                :identity-subtitle="shittimMetrics.identitySubtitle"
                :location-name="currentLocation"
                :coordinate="currentCoordinate"
                :stamina="shittimMetrics.stamina"
                :max-stamina="shittimMetrics.maxStamina"
                :pleasure="shittimMetrics.pleasure"
                :max-pleasure="shittimMetrics.maxPleasure"
                :corruption="shittimMetrics.corruption"
                :potential="shittimMetrics.potential"
                :charm="shittimMetrics.charm"
                :luck="shittimMetrics.luck"
                :base-attributes="shittimMetrics.derived"
                :experience="shittimMetrics.experience"
                :backstreet-preview="backstreetPreview"
                :has-script-update="hasScriptUpdate"
                @preview-visible="previewVisible = $event"
                @desktop-visible="desktopVisible = $event"
                @open-app="setPage"
              />
              <Transition name="sk-page" mode="out-in">
                <section v-if="handheldUi && !docked && currentPage === 'home'" class="orbit-launcher">
                  <div class="orbit-glimpse">
                    <img v-if="coastPoster && !customWallpaperSrc" :src="coastPoster" alt="" draggable="false"/>
                    <svg class="orbit-etch" viewBox="0 0 400 220" aria-hidden="true" fill="none" preserveAspectRatio="none">
                      <path d="M0 180Q203 258 410 53M0 176Q210 247 410 47M-6 44Q241 20 372 190" stroke="#ffe3a1" stroke-opacity=".65"/>
                      <path d="M192 16l3 9 9 3-9 3-3 9-3-9-9-3 9-3ZM313 97l3 12 12 3-12 3-3 12-3-12-12-3 12-3Z" fill="#fff0c7"/>
                      <path d="M0 210h242l5-3h157M28 215h105" stroke="#f8d296" stroke-width="2"/>
                    </svg>
                    <button type="button" class="orbit-dismiss" @click="close"><span>返回正文</span>
                      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 12h17m-7-7 7 7-7 7"/></svg>
                    </button>
                    <button type="button" class="orbit-light" @click="toggleMidnightMode">
                      <svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.6">
                        <path v-if="!isNarrativeMidnight" d="M21.5 14A10 10 0 0 1 10 2.4 10 10 0 1 0 21.5 14ZM17 2v7m-3.5-3.5h7" />
                        <g v-else><circle cx="12" cy="12" r="5"/><path d="M12 1v3m0 16v3M1 12h3m16 0h3M4 4l2.5 2.5m11 11L20 20M4 20l2.5-2.5m11-11L20 4" /></g>
                      </svg>{{ isNarrativeMidnight ? '日间' : '午夜' }}
                    </button>
                    <button type="button" class="orbit-clock" aria-label="查看学园状态" @click="setPage('dashboard')">
                      <strong>{{ currentTime }}</strong><span>{{ currentDate }}</span>
                    </button>
                    <button type="button" class="orbit-location" @click="setPage('map')">
                      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 10a8 8 0 0 1 16 0q0 4-8 12Q4 14 4 10Z"/><circle cx="12" cy="10" r="3"/></svg>
                      <span>{{ currentLocation }}</span><small>{{ currentCoordinate }}</small>
                    </button>
                  </div>
                  <div class="orbit-gauges">
                    <button type="button" @click="setPage('profile')">
                      <strong>{{ terminalUserName }}</strong><span>{{ shittimMetrics.level }} 级 · {{ shittimMetrics.rank }}</span>
                    </button>
                    <button type="button" @click="setPage('inventory')">
                      <strong>{{ Number(shittimMetrics.credits).toLocaleString() }}</strong><span>天海信用点</span>
                    </button>
                  </div>
                  <AirmailNotice :preview="backstreetPreview" @click="setPage('backstreet')" />
                  <div class="orbit-grid" data-panel-scroll @pointerdown="beginMousePan">
                    <button v-for="app in phoneApps" :key="app.page" type="button" :class="'orbit-' + app.page" @click="setPage(app.page)">
                      <span><img v-if="subscreenAssets" :src="subscreenAssets.icons[app.page]" alt="" draggable="false"/>
                        <i v-else :class="app.icon"></i><b v-if="app.page === 'settings' && hasScriptUpdate" class="orbit-dot"></b></span>
                      {{ app.label }}
                    </button>
                    <button type="button" :aria-pressed="!motionReduced" @click="toggleMotion">
                      <span><svg viewBox="0 0 38 38" aria-hidden="true">
                        <circle cx="19" cy="19" r="16" stroke-dasharray="20 4 1 4"/>
                        <path d="m16 9 2 6 7 2-7 2-2 7-2-7-6-2 6-2ZM26 22v8m-4-4h8"/>
                      </svg></span>{{ motionReduced ? '静态' : '动效' }}
                    </button>
                  </div>
                </section>
                <section v-else-if="!docked && currentPage === 'home'" class="home-screen">
                  <div class="coast-watch">
                    <img v-if="customWallpaperSrc || coastPoster" :src="customWallpaperSrc || coastPoster" class="coast-picture" :class="{ 'is-own': customWallpaperSrc }" alt="" draggable="false" />
                    <svg class="coast-trail" viewBox="0 0 400 210" preserveAspectRatio="none" aria-hidden="true">
                      <path d="M0 0H184L126 107 0 147Z" fill="#0527af" opacity=".2"/>
                      <path d="M0 184 400 163V210H0Z" fill="#0730bd" />
                      <path d="M0 177 222 178 174 210H0Z" fill="#062266" />
                      <path d="M35 166C184 170 379 140 422 47" fill="none" stroke="#cbffff" stroke-width=".9" />
                      <path d="M100 181 400 151V168Z" fill="#38f8ff" />
                      <path d="M242 166 400 157V163Z" fill="white"/>
                    </svg>
                    <button class="sk-power" type="button" title="关闭小手机" aria-label="关闭小手机" @click="close">
                      <svg width="18" height="18" viewBox="0 0 20 20" fill="none" aria-hidden="true">
                        <path d="M10 2V9M5.7 4.5a7.4 7.4 0 1 0 8.6 0" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" />
                      </svg>
                    </button>
                    <button class="sk-clock" type="button" aria-label="查看学园状态" @pointerenter="schedulePhonePagePrewarm('dashboard')" @pointerleave="cancelPhonePagePrewarm()" @pointerdown="preparePhonePage('dashboard')" @click="setPage('dashboard')">
                      <FlightClock :value="currentTime" />
                      <small>{{ currentDate }}</small>
                    </button>
                    <button class="sk-location-strip" type="button" @pointerenter="schedulePhonePagePrewarm('map')" @pointerleave="cancelPhonePagePrewarm()" @pointerdown="preparePhonePage('map')" @click="setPage('map')">
                      <svg width="18" height="18" viewBox="0 0 20 20" aria-hidden="true">
                        <path d="M17 8a7 7 0 1 0-14 0q0 4 7 11 7-7 7-11ZM7 8a3 3 0 1 1 6 0 3 3 0 0 1-6 0" fill="#50f5ff" fill-rule="evenodd"/>
                      </svg>
                      <span>{{ currentLocation }}</span><small>{{ currentCoordinate }}</small>
                      <svg width="19" height="15" viewBox="0 0 20 16" fill="none" aria-hidden="true">
                        <path d="M2 14 17 2M8 2H17V11" stroke="currentColor" stroke-width="2" />
                      </svg>
                    </button>
                  </div>
                  <div class="sk-home-metrics">
                    <button type="button" @pointerenter="schedulePhonePagePrewarm('profile')" @pointerleave="cancelPhonePagePrewarm()" @pointerdown="preparePhonePage('profile')" @click="setPage('profile')">
                      <small>{{ terminalUserName }}</small>
                      <strong>Lv.{{ shittimMetrics.level }} <em>{{ shittimMetrics.rank }}</em></strong>
                    </button>
                    <button type="button" @pointerenter="schedulePhonePagePrewarm('inventory')" @pointerleave="cancelPhonePagePrewarm()" @pointerdown="preparePhonePage('inventory')" @click="setPage('inventory')">
                      <small>天海信用点</small>
                      <strong>{{ Number(shittimMetrics.credits).toLocaleString() }} <em>CP</em></strong>
                    </button>
                  </div>
                  <div class="sk-home-apps">
                    <div class="sk-app-grid">
                      <button
                        v-for="(app, index) in homeApps"
                        :key="app.page"
                        class="phone-app"
                        :class="`phone-app-${app.page}`"
                        :style="{ '--sk-order': index }"
                        type="button"
                        @pointerenter="schedulePhonePagePrewarm(app.page)"
                        @pointerleave="cancelPhonePagePrewarm()"
                        @pointerdown="preparePhonePage(app.page)"
                        @click="setPage(app.page)"
                      >
                        <span class="app-icon" :class="app.colorClass">
                          <img v-if="subscreenAssets" :src="subscreenAssets.icons[app.page]" alt="" draggable="false" />
                          <i v-else :class="app.icon"></i>
                          <span
                            v-if="app.page === 'settings' && hasScriptUpdate"
                            class="script-update-dot"
                            aria-hidden="true"
                          ></span>
                        </span>
                        <span class="app-label">{{ app.label }}</span>
                      </button>
                      <button
                        class="phone-app sk-motion-app"
                        type="button"
                        :style="{ '--sk-order': 7 }"
                        :aria-pressed="!motionReduced"
                        @click="toggleMotion"
                      >
                        <span class="app-icon">
                          <svg width="34" height="34" viewBox="0 0 36 36" fill="none" aria-hidden="true">
                            <circle cx="18" cy="18" r="16" fill="#133dca" />
                            <path v-if="motionReduced" d="M13 9 27 18 13 27Z" fill="white" />
                            <path v-else d="M5 18H10L14 9 18 28 22 13 26 18H31" stroke="#6ffbff" stroke-width="2.8" stroke-linejoin="round" />
                          </svg>
                        </span>
                        <span class="app-label">{{ motionReduced ? '静态' : '动效' }}</span>
                      </button>
                    </div>
                  </div>
                  <AirmailNotice
                    :preview="backstreetPreview"
                    @pointerenter="schedulePhonePagePrewarm('backstreet')"
                    @pointerleave="cancelPhonePagePrewarm()"
                    @pointerdown="preparePhonePage('backstreet')"
                    @click="setPage('backstreet')"
                  />
                  <div class="dock-shell">
                    <div class="dock">
                      <button
                        v-for="app in dockApps"
                        :key="app.page"
                        class="dock-app"
                        type="button"
                        @pointerenter="schedulePhonePagePrewarm(app.page)"
                        @pointerleave="cancelPhonePagePrewarm()"
                        @pointerdown="preparePhonePage(app.page)"
                        @click="setPage(app.page)"
                      >
                        <span class="app-icon" :class="app.colorClass">
                          <img v-if="subscreenAssets" :src="subscreenAssets.icons[app.page]" alt="" draggable="false" />
                          <i v-else :class="app.icon"></i>
                          <span
                            v-if="app.page === 'settings' && hasScriptUpdate"
                            class="script-update-dot"
                            aria-hidden="true"
                          ></span>
                        </span>
                        <span class="app-label">{{ app.label }}</span>
                      </button>
                    </div>
                  </div>
                </section>

                <section
                  v-else-if="currentPage !== 'home'"
                  :key="currentPage"
                  class="app-page-shell"
                  :class="[`app-page-${currentPage}`, { 'app-page-shell-flush': currentPage === 'backstreet' }]"
                >
                  <Teleport v-if="handsetBar && currentPage !== 'backstreet'" :to="handsetBar">
                    <strong class="terminal-caption">
                      <img v-if="currentSubscreenIconUrl" :src="currentSubscreenIconUrl" alt="" draggable="false" />
                      {{ currentPageTitle }}
                      <small v-if="currentPage === 'settings' && hasScriptUpdate">有更新</small>
                    </strong>
                    <button type="button" @click="setPage('home')">
                      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m3 12 9-9 9 9v9h-6v-7H9v7H3Z"/></svg>桌面
                    </button>
                    <button type="button" :aria-expanded="switcherOpen" @click="switcherOpen = !switcherOpen">
                      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 3h7v7H3ZM14 3h7v7h-7ZM3 14h7v7H3ZM14 14h7v7h-7Z"/></svg>应用
                    </button>
                  </Teleport>
                  <header v-else-if="currentPage !== 'backstreet'" class="app-page-header">
                    <button class="back-button" type="button" title="返回桌面" aria-label="返回桌面" @click="setPage('home')">
                      <template v-if="docked || handheldUi">
                        <svg class="shittim-nav-svg" viewBox="0 0 20 20" fill="none" aria-hidden="true">
                          <path d="M12.4 4.8 7.2 10l5.2 5.2" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" />
                        </svg>
                        <span class="shittim-back-label">桌面</span>
                      </template>
                      <i v-else class="fas fa-chevron-left"></i>
                    </button>
                    <div class="app-page-title">
                      <span v-if="currentSubscreenIconUrl" class="shittim-nav-app-icon" aria-hidden="true">
                        <img :src="currentSubscreenIconUrl" alt="" draggable="false" />
                        <span
                          v-if="currentPage === 'settings' && hasScriptUpdate"
                          class="script-update-dot"
                          aria-hidden="true"
                        ></span>
                      </span>
                      <span v-else class="page-icon" :class="currentApp?.colorClass">
                        <i :class="currentApp?.icon || 'fas fa-mobile-alt'"></i>
                        <span
                          v-if="currentPage === 'settings' && hasScriptUpdate"
                          class="script-update-dot"
                          aria-hidden="true"
                        ></span>
                      </span>
                      <span class="app-page-title-copy">
                        <span>{{ currentPageTitle }}</span>
                      </span>
                    </div>
                    <template v-if="handheldUi">
                      <button type="button" class="orbit-picker" @click="switcherOpen = true">
                        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 3h7v7H3ZM14 3h7v7h-7ZM3 14h7v7H3ZM14 14h7v7h-7Z"/></svg>应用
                      </button>
                      <button v-if="!docked" class="orbit-dismiss" type="button" @click="close">关闭</button>
                    </template>
                    <span v-else-if="docked" class="shittim-nav-clock" aria-hidden="true">
                      <i class="shittim-nav-dot"></i><b>{{ currentTime }}</b>
                    </span>
                    <button v-else class="sk-power" type="button" title="关闭小手机" aria-label="关闭小手机" @click="close">
                      <i class="fas fa-power-off"></i>
                    </button>
                  </header>

                  <div
                    class="status-content"
                    :data-panel-scroll="handheldUi && currentPage !== 'backstreet' ? '' : null"
                    @pointerdown.self="handheldUi && beginMousePan($event)"
                    :class="[`status-content-${currentPage}`, { 'status-content-flush': currentPage === 'backstreet' }]"
                  >
                    <DashboardPage v-if="currentPage === 'dashboard'" :character-data="characterData" />

                    <ProfilePage
                      v-if="currentPage === 'profile'"
                      :character-data="characterData"
                      :combat-data="characterData"
                    />

                    <InventoryPage v-if="currentPage === 'inventory'" :character-data="characterData" />

                    <QuestPage v-if="currentPage === 'quest'" :character-data="characterData" />

                    <RelationshipPage v-if="currentPage === 'relationship'" :character-data="characterData" />

                    <MomoTalkApp
                      v-if="currentPage === 'backstreet'"
                      :character-data="characterData"
                      @back-home="setPage('home')"
                      @close-phone="close"
                    />

                    <SkillPage v-if="currentPage === 'skills'" :character-data="characterData" />

                    <MapPage v-if="currentPage === 'map'" :character-data="characterData" />

                    <ShopPage v-if="currentPage === 'shop'" :character-data="characterData" :handheld="handheldUi" />

                    <CGPage v-if="currentPage === 'cg'" :character-data="characterData" />

                    <SettingsPage
                      v-if="currentPage === 'settings'"
                      :session="settingsSession"
                      :phone-prefs="phonePrefs"
                      :docked="docked"
                      :motion-reduced="motionReduced"
                      :wallpaper-layer-style="wallpaperLayerStyle"
                      :custom-wallpaper-src="customWallpaperSrc"
                      :current-time="currentTime"
                      :current-location="currentLocation"
                      :script-update-state="scriptUpdateState"
                      :refresh-phone-data="refreshPhoneData"
                      :apply-uploaded-wallpaper="applyUploadedWallpaper"
                      @toggle-motion="toggleMotion"
                    />
                  </div>
                </section>
              </Transition>
            </main>
            <div v-if="handheldUi && switcherOpen" class="orbit-scrim" @click.self="switcherOpen = false">
              <section class="orbit-switcher" role="dialog" aria-modal="true" aria-label="切换应用">
                <header><strong>切换应用</strong><button type="button" class="orbit-dismiss" @click="switcherOpen = false">收起</button></header>
                <div class="orbit-grid" data-panel-scroll @pointerdown="beginMousePan">
                  <button v-for="app in phoneApps" :key="app.page" type="button" :aria-pressed="currentPage === app.page" @click="setPage(app.page)">
                    <span><img v-if="subscreenAssets" :src="subscreenAssets.icons[app.page]" alt=""/><i v-else :class="app.icon"></i></span>
                    {{ app.label }}
                  </button>
                </div>
              </section>
            </div>
            <div v-if="handheldUi && launchStatus" class="orbit-progress" role="status">{{ launchStatus }}</div>
            <nav v-if="!docked && !handheldUi" class="sk-system-nav" aria-label="手机系统导航">
              <button type="button" title="返回桌面" aria-label="返回桌面" @click="setPage('home')">
                <i class="fas fa-angle-left"></i>
              </button>
              <button
                class="sk-home-gesture"
                type="button"
                title="返回桌面"
                aria-label="返回桌面"
                @click="setPage('home')"
              >
                <span></span>
              </button>
              <button type="button" title="关闭小手机" aria-label="关闭小手机" @click="close">
                <i class="fas fa-power-off"></i>
              </button>
            </nav>
          </div>
        </div>
      </div>
    </div>
  </Transition>
</template>

<script lang="ts">
import { shallowReactive } from 'vue';
import { getLatestMvuData } from '../../shared/mvuStore';

let pendingSnapshot: Promise<Record<string, any> | undefined> | undefined;
function readPhoneSnapshot() {
  // MomoTalk keys its facts by reactive snapshot identity, including when the host reuses stat_data.
  return pendingSnapshot ??= getLatestMvuData()
    .then(data => data?.stat_data && shallowReactive({ ...data.stat_data }))
    .finally(() => { pendingSnapshot = undefined; });
}
</script>

<script setup lang="ts">
import { computed, getCurrentScope, nextTick, onMounted, onUnmounted, provide, ref, shallowRef, watch } from 'vue';
import { SHITTIM_DOCKED_CONTEXT_KEY, type ShittimSubpageDomain } from './shittim-ui/shittimContext';
import type { ShittimSubpageThreeHandle } from './shittim-ui/ShittimSubpageThreeStage';
import { useNarrativeChatTheme } from '../../../../modules/narrative-chat-theme';
import { resolveHostDeviceMode } from '../../../../device-mode';
import { beginMousePan } from '../../../../mobile/reader-pan';
import { HANDSET_CONTEXT } from './handset';
import FlightClock from './FlightClock.vue';
import AirmailNotice from './AirmailNotice.vue';
import { useSkylinkMotion } from '../../shared/useSkylinkMotion';
import {
  getIndexedImageObjectUrl, isDataImageUrl, isIndexedImageRef, revokeIndexedImageObjectUrl, saveIndexedImageDataUrl,
} from '../../shared/indexedImageStore';
import { getScriptUpdateState, SCRIPT_UPDATE_EVENT, type ScriptUpdateState } from '../scriptUpdater';
import { getPlayerDerivedStats } from '../../shared/playerStatSelectors';
import {
  clampNumber, createPhoneSettingsWrites, getWallpaperPresetBackground, loadPhonePreferences, savePhonePreferences,
  PHONE_FONT_FAMILIES, PHONE_WALLPAPER_IMAGE_REF, type PhoneTheme, type PhoneVisualMode,
} from './phonePreferences';
import type { PhoneSettingsSession } from './phoneSettingsDraft';
import {
  CGPage, DashboardPage, InventoryPage, MapPage, MomoTalkApp, ProfilePage, QuestPage,
  RelationshipPage, SettingsPage, ShopPage, SkillPage, cancelPhonePagePrewarm, preparePhonePage, schedulePhonePagePrewarm,
} from './phonePages';
import { getExperienceProgress } from '../../shared/experience';
import { loadMomoEventIndex, getLoadedMomoEventCatalog } from '../momotalk/data/eventCatalog';
import { momoChatStore, MOMOTALK_STORE_UPDATED_EVENT } from '../momotalk/store/momoStorage';
import { MOMOTALK_INVITATIONS_UPDATED_EVENT, momoInvitationStore } from '../momotalk/store/invitationStore';
import type { ShittimAppIconKey, ShittimSubscreenAssets } from '../../../subscreen-assets';
import type { ShittimPersonalInfoActions, ShittimPersonalInfoSnapshot } from '../../../personal-info-bridge';
import ShittimDockedScreen, { type ShittimBackstreetPreview } from './ShittimDockedScreen.vue';

const props = defineProps<{
  isVisible: boolean;
  docked?: boolean;
  handheld?: boolean;
  handsetBar?: HTMLElement;
  dockedActive?: boolean;
  subscreenAssets?: ShittimSubscreenAssets;
  personalInfo?: ShittimPersonalInfoSnapshot;
  personalInfoActions?: ShittimPersonalInfoActions;
}>();

const emit = defineEmits<{
  close: [];
  'theme-change': [theme: PhoneTheme];
}>();

const characterData = shallowRef<Record<string, any>>({});
const settingsSession: PhoneSettingsSession = { scope: getCurrentScope()!, writes: createPhoneSettingsWrites() };
const phoneRoot = ref<HTMLElement | null>(null);
const { motionReduced, toggleMotion } = useSkylinkMotion();
const terminalUserName = computed(
  () => characterData.value.角色基础?._姓名 || characterData.value.角色基础?.姓名 || '学园访客',
);
const currentTime = ref('12:00');
const currentDate = ref('2025年1月1日');
const currentLocation = ref('初始点');
const currentCoordinate = ref('[1-1]');

type PageKey = 'home' | ShittimAppIconKey;

interface PhoneApp {
  page: Exclude<PageKey, 'home'>;
  label: string;
  icon: string;
  colorClass: string;
  dock?: boolean;
}

const PHONE_POSITION_STORAGE_KEY = 'fatria-status-phone-position-v1';
const PHONE_VIEWPORT_PADDING = 8;

type PhonePosition = {
  x: number;
  y: number;
};

type PhoneDragState = {
  startX: number;
  startY: number;
  originX: number;
  originY: number;
  pointerId: number;
} | null;

const phoneApps: PhoneApp[] = [
  { page: 'dashboard', label: '状态', icon: 'fas fa-home', colorClass: 'fatria-phone-app-cyan' },
  { page: 'profile', label: '档案', icon: 'fas fa-id-card', colorClass: 'fatria-phone-app-blue', dock: true },
  { page: 'skills', label: '技能', icon: 'fas fa-magic', colorClass: 'fatria-phone-app-violet', dock: true },
  { page: 'inventory', label: '背包', icon: 'fas fa-briefcase', colorClass: 'fatria-phone-app-amber', dock: true },
  { page: 'quest', label: '任务', icon: 'fas fa-tasks', colorClass: 'fatria-phone-app-green' },
  { page: 'relationship', label: '关系', icon: 'fas fa-heart', colorClass: 'fatria-phone-app-pink' },
  { page: 'backstreet', label: 'MomoTalk', icon: 'fas fa-comments', colorClass: 'fatria-phone-app-backstreet' },
  { page: 'map', label: '地图', icon: 'fas fa-map-marker-alt', colorClass: 'fatria-phone-app-teal' },
  { page: 'shop', label: '商店', icon: 'fas fa-store', colorClass: 'fatria-phone-app-orange' },
  { page: 'cg', label: '相册', icon: 'fas fa-images', colorClass: 'fatria-phone-app-rose' },
  { page: 'settings', label: '设置', icon: 'fas fa-cog', colorClass: 'fatria-phone-app-slate', dock: true },
];

const currentPage = ref<PageKey>('home');
const phoneContainerRef = ref<HTMLElement | null>(null);
const phoneDragHandleRef = ref<HTMLElement | null>(null);
const phonePosition = ref<PhonePosition>(loadPhonePosition());
const isPhoneDragging = ref(false);
const phonePrefs = shallowReactive(loadPhonePreferences());
const { isMidnightMode: isNarrativeMidnight, toggleMidnightMode } = useNarrativeChatTheme();
function usesPhoneTheme() {
  return phoneContainerRef.value?.ownerDocument.documentElement.dataset.bpFsCompact === '1' || resolveHostDeviceMode() === 'phone';
}
const resolvedWallpaperUrl = ref('');
const resolvingWallpaper = ref(false);
const scriptUpdateState = shallowRef(getScriptUpdateState());
let wallpaperSourceRequestId = 0;
let phoneDragState: PhoneDragState = null;

const homeApps = phoneApps.filter(app => !app.dock);
const dockApps = phoneApps.filter(app => app.dock);
const currentApp = computed(() => phoneApps.find(app => app.page === currentPage.value));
const currentPageTitle = computed(() => currentApp.value?.label || '性斗学园');
const customWallpaperSrc = resolvedWallpaperUrl;
const coastPoster = computed(() => phonePrefs.theme === 'midnight'
  ? props.subscreenAssets?.nightBandUrl : props.subscreenAssets?.coastPosterUrl);
const dockedSubpageBackdropSrc = computed(() => customWallpaperSrc.value || coastPoster.value);
const currentSubscreenIconUrl = computed(() => {
  if (currentPage.value === 'home') return '';
  return props.subscreenAssets?.icons?.[currentPage.value] || '';
});
const phoneFrameClasses = computed(() => [
  `theme-${phonePrefs.theme}`,
  `icon-style-${phonePrefs.appIconStyle}`,
  `is-page-${currentPage.value}`,
]);
const isLiteVisuals = computed(() => shouldUseLiteVisuals(phonePrefs.visualMode));
const pageDomains: Record<Exclude<PageKey, 'home'>, ShittimSubpageDomain> = {
  dashboard: 'shittim', quest: 'shittim', settings: 'shittim',
  backstreet: 'momotalk', relationship: 'momotalk', profile: 'pass',
  inventory: 'vault', shop: 'vault', skills: 'recruit', map: 'radar', cg: 'radar',
};
const subpageDomain = computed(() => currentPage.value === 'home' ? 'shittim' : pageDomains[currentPage.value]);
const isDocked = computed(() => !!props.docked);
const handheldUi = computed(() => props.docked ? !!props.handheld : usesPhoneTheme());
const switcherOpen = ref(false);
const launchStatus = ref('');
let launchTimer: ReturnType<typeof setTimeout> | undefined;
provide(HANDSET_CONTEXT, { handheld: handheldUi, open: setPage });
function onEscape(event: KeyboardEvent) {
  if (event.defaultPrevented) return;
  if (handheldUi.value && switcherOpen.value) switcherOpen.value = false;
  else if (handheldUi.value && currentPage.value !== 'home') void setPage('home');
  else if (!props.docked) close();
  else return;
  event.stopPropagation();
}
const subpageTheme = computed(() => phonePrefs.theme);
const subpageOpen = computed(() => isDocked.value && currentPage.value !== 'home');
const subpageActive = computed(() => subpageOpen.value && props.isVisible && props.dockedActive !== false
  && !isLiteVisuals.value && !motionReduced.value);
const visitedSubpage = ref(false);
const subpageThreeCanvasRef = ref<HTMLCanvasElement | null>(null);
let subpageThreeStage: ShittimSubpageThreeHandle | null = null;
provide(SHITTIM_DOCKED_CONTEXT_KEY, {
  isDocked, theme: subpageTheme, currentPage,
  triggerPulse: tone => subpageThreeStage?.triggerPulse(tone),
});
watch(subpageOpen, open => { if (open) visitedSubpage.value = true; }, { immediate: true, flush: 'sync' });

// Keep the canvas across desktop visits. Asset delivery and Vue transitions can finish in either order.
watch(subpageThreeCanvasRef, (canvas, _, onCleanup) => {
  const frame = canvas?.parentElement;
  if (!canvas || !frame) return;
  const doc = canvas.ownerDocument;
  let requested = false;
  let disposed = false;
  const syncStage = () => {
    const active = subpageActive.value && !doc.hidden;
    const url = props.subscreenAssets?.threeRuntimeUrl;
    if (subpageThreeStage) {
      if (active) {
        subpageThreeStage.setDomain(subpageDomain.value);
        subpageThreeStage.setTheme(subpageTheme.value === 'midnight');
      }
      subpageThreeStage.setActive(active);
    } else if (active && !requested && url) {
      requested = true;
      void import(/* webpackChunkName: "phone-subpage-stage" */ './shittim-ui/ShittimSubpageThreeStage')
        .then(async ({ createShittimSubpageThreeStage }) => {
          if (!subpageActive.value || doc.hidden || disposed) {
            requested = false;
            return;
          }
          const stage = await createShittimSubpageThreeStage(canvas, frame, url);
          if (disposed) { stage?.destroy(); return; }
          subpageThreeStage = stage;
          if (stage) syncStage();
        });
    }
  };
  const stop = watch([subpageActive, subpageDomain, subpageTheme, () => props.subscreenAssets?.threeRuntimeUrl],
    syncStage, { immediate: true, flush: 'sync' });
  doc.addEventListener('visibilitychange', syncStage);
  onCleanup(() => {
    disposed = true;
    stop();
    doc.removeEventListener('visibilitychange', syncStage);
    subpageThreeStage?.destroy();
    subpageThreeStage = null;
  });
}, { flush: 'post' });
const wallpaperLayerStyle = computed(() => ({
  backgroundImage: getWallpaperPresetBackground(phonePrefs.wallpaperPreset),
}));
const phoneStyle = computed(() => {
  return {
    '--campus-print': coastPoster.value ? `url("${coastPoster.value}")` : 'none',
    '--phone-wallpaper-opacity': `${clampNumber(phonePrefs.wallpaperOpacity, 20, 100) / 100}`,
    '--phone-wallpaper-blur': `${clampNumber(phonePrefs.wallpaperBlur, 0, 16)}px`,
    '--phone-tint-opacity': `${clampNumber(phonePrefs.tintStrength, 0, 70) / 100}`,
    '--phone-font-family': PHONE_FONT_FAMILIES[phonePrefs.fontFamily] ?? PHONE_FONT_FAMILIES.system,
  };
});
const phonePositionStyle = computed(() =>
  props.docked || handheldUi.value ? {} : { transform: `translate3d(${phonePosition.value.x}px, ${phonePosition.value.y}px, 0)` },
);

function unwrapMvuValue(input: unknown): unknown {
  if (
    Array.isArray(input) &&
    input.length === 2 &&
    (typeof input[0] === 'string' || typeof input[0] === 'number' || typeof input[0] === 'boolean') &&
    typeof input[1] === 'string'
  ) {
    return input[0];
  }
  return input;
}

function readMvuNum(input: unknown, fallback = 0): number {
  const value = unwrapMvuValue(input);
  if (value === undefined || value === null || value === '') return fallback;
  const numeric = Number(value);
  return Number.isFinite(numeric) ? numeric : fallback;
}

function readMvuStr(input: unknown, fallback = ''): string {
  const value = unwrapMvuValue(input);
  return typeof value === 'string' && value.trim().length > 0 ? value.trim() : fallback;
}

const dockedStatData = computed<Record<string, any>>(previous =>
  previous && !homeVisible.value ? previous : characterData.value,
);
const derivedStats = computed<ReturnType<typeof getPlayerDerivedStats>>(previous => {
  const next = getPlayerDerivedStats(dockedStatData.value);
  return previous && next.sexPower === previous.sexPower && next.endurance === previous.endurance &&
    next.charm === previous.charm && next.luck === previous.luck && next.crit === previous.crit &&
    next.evasion === previous.evasion ? previous : next;
});
const earnedExperience = computed(() => {
  const base = dockedStatData.value.角色基础;
  return readMvuNum(base?.经验值 ?? base?.累计经验);
});
const experience = computed(() => getExperienceProgress(earnedExperience.value));
const shittimMetrics = computed(() => {
  const stat = dockedStatData.value;
  const base = stat.角色基础 ?? {};
  const core = stat.核心状态 ?? {};
  const combat = stat.性斗系统 ?? {};
  const items = stat.物品系统 ?? {};
  const derived = derivedStats.value;
  const identityName = readMvuStr(base.身份 ?? base._身份, '');
  const titleName = readMvuStr(base.称号 ?? base._称号, '');
  let identitySubtitle = '天海学园 · 什亭终端';
  if (identityName && titleName && titleName !== identityName) {
    identitySubtitle = `${identityName} · ${titleName}`;
  } else if (identityName) {
    identitySubtitle = `${identityName} · 天海学园`;
  } else if (titleName) {
    identitySubtitle = `${titleName} · 天海学园`;
  }
  return {
    level: Math.round(readMvuNum(base._等级 ?? base.等级, 1)),
    rank: readMvuStr(base._段位 ?? base.段位, '未定级'),
    credits: Math.round(readMvuNum(items._天海信用点 ?? items.天海信用点, 0)),
    identitySubtitle,
    stamina: readMvuNum(core.$耐力 ?? core._耐力 ?? core.耐力 ?? combat.耐力, 100),
    maxStamina: Math.max(1, readMvuNum(core.$最大耐力 ?? core._最大耐力 ?? core.最大耐力 ?? combat.最大耐力, 100)),
    pleasure: readMvuNum(core.$快感 ?? core._快感 ?? core.快感 ?? combat.快感, 0),
    maxPleasure: Math.max(1, readMvuNum(core.$最大快感 ?? core._最大快感 ?? core.最大快感 ?? combat.最大快感, 100)),
    corruption: readMvuNum(core.堕落度 ?? core.$堕落度 ?? core._堕落度, 0),
    potential: readMvuNum(core._潜力 ?? core.潜力, 5),
    charm: derived.charm,
    luck: derived.luck,
    derived,
    experience: experience.value,
  };
});

const DEFAULT_BACKSTREET_PREVIEW: ShittimBackstreetPreview = {
  sender: 'MomoTalk',
  avatarChar: 'M',
  text: '连接你的学园通讯与角色邀约',
  time: '',
  count: 0,
};
const backstreetPreview = shallowRef(DEFAULT_BACKSTREET_PREVIEW);
const previewVisible = ref(false);
const desktopVisible = ref(false);
const previewRevision = ref(0);
const documentVisible = ref(false);
const phoneVisible = computed(() => props.isVisible && (!props.docked || props.dockedActive !== false) && documentVisible.value);
const homeVisible = computed(() => phoneVisible.value && currentPage.value === 'home');

function publishPreview(next: ShittimBackstreetPreview) {
  const prev = backstreetPreview.value;
  if (prev.sender !== next.sender || prev.text !== next.text || prev.time !== next.time || prev.count !== next.count) {
    backstreetPreview.value = next;
  }
}

let loadingPreview = false;
async function refreshBackstreetPreview() {
  if (!previewVisible.value || loadingPreview) return;
  loadingPreview = true;
  try {
    const loaded = getLoadedMomoEventCatalog();
    const catalog = loaded.length ? loaded : await loadMomoEventIndex().catch(() => []);
    if (!previewVisible.value) return;
    const evaluated = momoInvitationStore.evaluateCatalogView(catalog, characterData.value);
    if (evaluated.actionableCount > 0) {
      const topInv = evaluated.items.find(item => item.status === 'available' || item.status === 'active')!;
      publishPreview({
        sender: topInv.event.character,
        avatarChar: topInv.event.character.slice(0, 1) || 'M',
        text: `${topInv.status === 'active' ? '进行中邀约' : '新邀约'}：${topInv.event.title}`,
        time: '',
        count: evaluated.actionableCount,
      });
      return;
    }

    const contacts = momoChatStore.listContactsSync(characterData.value);
    if (!Array.isArray(contacts) || contacts.length === 0) {
      publishPreview(DEFAULT_BACKSTREET_PREVIEW);
      return;
    }
    const hasActive = contacts.some(item => !item.dissolved);
    let top = contacts.find(item => !hasActive || !item.dissolved)!;
    let count = 0;
    for (const contact of contacts) {
      if ((hasActive && contact.dissolved) || !contact.lastMessage?.trim()) continue;
      if (count === 0) top = contact;
      count++;
    }
    const sender = (top?.name || 'MomoTalk').trim();
    const text = (top?.lastMessage || '点击进入 MomoTalk 查看会话与邀约').trim();
    const time = (top?.lastTime || '').trim();
    publishPreview({
      sender,
      avatarChar: sender.slice(0, 1) || 'M',
      text,
      time,
      count,
    });
  } catch {
    publishPreview(DEFAULT_BACKSTREET_PREVIEW);
  } finally {
    loadingPreview = false;
  }
}
if (!props.docked) watch(homeVisible, open => { previewVisible.value = open; });
watch([previewVisible, previewRevision, characterData], refreshBackstreetPreview);

const hasScriptUpdate = computed(() => scriptUpdateState.value.hasUpdate);

watch(phonePrefs, settingsSession.writes.bind(phonePrefs, loadPhonePreferences, savePhonePreferences));
watch(() => phoneVisible.value && currentPage.value === 'settings', (active, _, cleanup) => {
  if (!active) return;
  const root = phoneRoot.value!;
  const { onInput, flush } = settingsSession.writes;
  root.addEventListener('input', onInput, true);
  root.addEventListener('change', flush);
  root.addEventListener('focusout', flush);
  window.addEventListener('pagehide', flush);
  cleanup(() => {
    root.removeEventListener('input', onInput, true);
    root.removeEventListener('change', flush);
    root.removeEventListener('focusout', flush);
    window.removeEventListener('pagehide', flush);
    flush();
  });
});

watch(
  () => phonePrefs.theme,
  (theme, previous) => {
    emit('theme-change', theme);
    if (previous !== undefined && usesPhoneTheme() && (theme === 'midnight') !== isNarrativeMidnight.value) toggleMidnightMode();
  },
  { immediate: true },
);

watch(
  isNarrativeMidnight,
  (midnight, previous) => {
    if (usesPhoneTheme() || midnight || previous !== undefined) {
      phonePrefs.theme = midnight ? 'midnight' : 'aqua';
    }
  },
  { immediate: true },
);
onMounted(() => {
  if (usesPhoneTheme()) phonePrefs.theme = isNarrativeMidnight.value ? 'midnight' : 'aqua';
});

watch(
  () => phonePrefs.wallpaperUrl,
  wallpaperUrl => {
    void syncWallpaperSource(wallpaperUrl);
  },
  { immediate: true },
);

watch(
  () => props.isVisible,
  isVisible => {
    if (!isVisible) { requestedPage = currentPage.value; return; }
    if (!props.docked) getPhoneHostWindow().requestAnimationFrame(() => applyPhonePosition(phonePosition.value));
    measurePhoneOpenFirstFrame();
  },
  { flush: 'post' },
);

let requestedPage: PageKey = 'home';
async function setPage(page: PageKey) {
  switcherOpen.value = false;
  clearTimeout(launchTimer);
  launchStatus.value = '';
  requestedPage = page;
  if (page === currentPage.value) return;
  if (page !== 'home') {
    if (handheldUi.value) {
      const label = phoneApps.find(app => app.page === page)?.label ?? '';
      launchTimer = setTimeout(() => { launchStatus.value = '正在打开' + label; }, 240);
      try {
        await preparePhonePage(page);
      } catch (error) {
        console.error('[学园手机] 打开应用失败', page, error);
        if (requestedPage !== page) return;
        clearTimeout(launchTimer);
        launchStatus.value = label + '未能打开';
        launchTimer = setTimeout(() => { launchStatus.value = ''; }, 2600);
        return;
      }
      if (requestedPage === page) {
        clearTimeout(launchTimer);
        launchStatus.value = '';
      }
    } else await preparePhonePage(page);
    if (requestedPage !== page || !props.isVisible) return;
  }
  currentPage.value = page;
  void nextTick(() => {
    const root = phoneRoot.value;
    const frame = root?.querySelector<HTMLElement>('.phone-frame');
    const content = root?.querySelector<HTMLElement>('.status-content');
    if (frame) frame.scrollTop = 0;
    if (content) content.scrollTop = 0;
  });
}

function loadPhonePosition(): PhonePosition {
  try {
    const raw = window.localStorage?.getItem(PHONE_POSITION_STORAGE_KEY);
    if (!raw) return { x: 0, y: 0 };

    const parsed = JSON.parse(raw);
    return {
      x: Number.isFinite(Number(parsed?.x)) ? Number(parsed.x) : 0,
      y: Number.isFinite(Number(parsed?.y)) ? Number(parsed.y) : 0,
    };
  } catch {
    return { x: 0, y: 0 };
  }
}

function savePhonePosition(position: PhonePosition) {
  try {
    window.localStorage?.setItem(PHONE_POSITION_STORAGE_KEY, JSON.stringify(position));
  } catch {
    // Keep the current position for this page when storage is unavailable.
  }
}

function getPhoneViewportSize() {
  const ownerDocument = phoneContainerRef.value?.ownerDocument ?? document;
  const ownerWindow = ownerDocument.defaultView ?? window;
  const visualViewport = ownerWindow.visualViewport;

  return {
    width: Math.max(
      Number(visualViewport?.width) || 0,
      Number(ownerWindow.innerWidth) || 0,
      Number(ownerDocument.documentElement?.clientWidth) || 0,
    ),
    height: Math.max(
      Number(visualViewport?.height) || 0,
      Number(ownerWindow.innerHeight) || 0,
      Number(ownerDocument.documentElement?.clientHeight) || 0,
    ),
  };
}

function clampPhonePosition(position: PhonePosition): PhonePosition {
  const viewport = getPhoneViewportSize();
  const rect = phoneContainerRef.value?.getBoundingClientRect();
  const width = rect?.width ?? Math.min(404, Math.max(0, viewport.width - 24));
  const height = rect?.height ?? Math.min(762, Math.max(0, viewport.height - 24));
  const centeredX = (viewport.width - width) / 2;
  const centeredY = (viewport.height - height) / 2;
  const minX = PHONE_VIEWPORT_PADDING - centeredX;
  const maxX = viewport.width - PHONE_VIEWPORT_PADDING - width - centeredX;
  const minY = PHONE_VIEWPORT_PADDING - centeredY;
  const maxY = viewport.height - PHONE_VIEWPORT_PADDING - height - centeredY;

  return {
    x: clampNumber(position.x, Math.min(minX, maxX), Math.max(minX, maxX)),
    y: clampNumber(position.y, Math.min(minY, maxY), Math.max(minY, maxY)),
  };
}

function applyPhonePosition(position: PhonePosition, shouldSave = false) {
  const nextPosition = clampPhonePosition(position);
  if (nextPosition.x === phonePosition.value.x && nextPosition.y === phonePosition.value.y) return;
  phonePosition.value = nextPosition;
  if (shouldSave) savePhonePosition(nextPosition);
}

function resetPhonePosition() {
  applyPhonePosition({ x: 0, y: 0 }, true);
}

function getPhoneHostWindow(): Window {
  return phoneContainerRef.value?.ownerDocument.defaultView ?? window;
}

function handlePhonePointerDown(event: PointerEvent) {
  if (event.button !== 0) return;

  event.preventDefault();
  event.stopPropagation();
  phoneDragState = {
    startX: event.clientX,
    startY: event.clientY,
    originX: phonePosition.value.x,
    originY: phonePosition.value.y,
    pointerId: event.pointerId,
  };
  isPhoneDragging.value = true;

  const hostWindow = getPhoneHostWindow();
  hostWindow.addEventListener('pointermove', handlePhonePointerMove, true);
  hostWindow.addEventListener('pointerup', handlePhonePointerUp, true);
  hostWindow.addEventListener('pointercancel', handlePhonePointerCancel, true);

  try {
    phoneDragHandleRef.value?.setPointerCapture(event.pointerId);
  } catch {
    // The window listeners keep dragging functional in webviews without pointer capture.
  }
}

function handlePhonePointerMove(event: PointerEvent) {
  if (!phoneDragState || event.pointerId !== phoneDragState.pointerId) return;

  event.preventDefault();
  event.stopPropagation();
  applyPhonePosition({
    x: phoneDragState.originX + event.clientX - phoneDragState.startX,
    y: phoneDragState.originY + event.clientY - phoneDragState.startY,
  });
}

function finishPhoneDrag(event: PointerEvent, shouldSave: boolean) {
  if (!phoneDragState || event.pointerId !== phoneDragState.pointerId) return;

  event.preventDefault();
  event.stopPropagation();
  try {
    if (phoneDragHandleRef.value?.hasPointerCapture(event.pointerId)) {
      phoneDragHandleRef.value.releasePointerCapture(event.pointerId);
    }
  } catch {
    // Ignore incomplete pointer capture implementations.
  }

  removePhonePointerListeners();
  phoneDragState = null;
  isPhoneDragging.value = false;
  if (shouldSave) savePhonePosition(phonePosition.value);
}

function handlePhonePointerUp(event: PointerEvent) {
  finishPhoneDrag(event, true);
}

function handlePhonePointerCancel(event: PointerEvent) {
  finishPhoneDrag(event, false);
}

function removePhonePointerListeners() {
  const hostWindow = getPhoneHostWindow();
  hostWindow.removeEventListener('pointermove', handlePhonePointerMove, true);
  hostWindow.removeEventListener('pointerup', handlePhonePointerUp, true);
  hostWindow.removeEventListener('pointercancel', handlePhonePointerCancel, true);
}

function handlePhoneViewportResize() {
  if (!props.isVisible || handheldUi.value || !phoneContainerRef.value) return;
  if (phonePosition.value.x === 0 && phonePosition.value.y === 0) return;
  applyPhonePosition(phonePosition.value, true);
}

function shouldUseLiteVisuals(mode: PhoneVisualMode): boolean {
  if (mode === 'lite') return true;
  if (mode === 'full') return false;

  const hostWindow = getPhoneHostWindow();
  const navigatorWithMemory = hostWindow.navigator as Navigator & { deviceMemory?: number };
  const prefersReducedMotion = hostWindow.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
  const coarsePointer = hostWindow.matchMedia?.('(pointer: coarse)').matches ?? false;
  const lowMemory = typeof navigatorWithMemory.deviceMemory === 'number' && navigatorWithMemory.deviceMemory <= 4;
  const lowConcurrency =
    typeof navigatorWithMemory.hardwareConcurrency === 'number' && navigatorWithMemory.hardwareConcurrency <= 4;

  return prefersReducedMotion || coarsePointer || lowMemory || lowConcurrency;
}

function setResolvedWallpaperUrl(url: string) {
  if (resolvedWallpaperUrl.value !== url) {
    revokeIndexedImageObjectUrl(resolvedWallpaperUrl.value);
  }
  resolvedWallpaperUrl.value = url;
}

async function syncWallpaperSource(sourceValue: string) {
  const requestId = ++wallpaperSourceRequestId;
  const source = sourceValue.trim();
  resolvingWallpaper.value = Boolean(source);

  if (!source) {
    setResolvedWallpaperUrl('');
    return;
  }

  try {
    if (isDataImageUrl(source)) {
      await saveIndexedImageDataUrl(PHONE_WALLPAPER_IMAGE_REF, source);
      if (requestId !== wallpaperSourceRequestId) return;
      phonePrefs.wallpaperUrl = PHONE_WALLPAPER_IMAGE_REF;
      return;
    }

    if (isIndexedImageRef(source)) {
      const objectUrl = await getIndexedImageObjectUrl(source);
      if (requestId !== wallpaperSourceRequestId) {
        revokeIndexedImageObjectUrl(objectUrl);
        return;
      }
      setResolvedWallpaperUrl(objectUrl ?? '');
      return;
    }

    setResolvedWallpaperUrl(source);
  } catch (error) {
    console.error('[状态栏] 壁纸加载失败:', error);
    setResolvedWallpaperUrl(isIndexedImageRef(source) ? '' : source);
  } finally {
    if (requestId === wallpaperSourceRequestId) resolvingWallpaper.value = false;
  }
}

async function applyUploadedWallpaper() {
  if (phonePrefs.wallpaperUrl === PHONE_WALLPAPER_IMAGE_REF) {
    await syncWallpaperSource(PHONE_WALLPAPER_IMAGE_REF);
    savePhonePreferences(phonePrefs);
  } else {
    phonePrefs.wallpaperUrl = PHONE_WALLPAPER_IMAGE_REF;
  }
}

function updatePhoneState(statData: Record<string, any>) {
  characterData.value = statData;

  const timeData = statData.时间系统;
  const locationData = statData.位置系统;

  const gameTime = timeData?.时间;
  if (typeof gameTime === 'string' && gameTime.trim()) {
    currentTime.value = gameTime.trim();
  } else if (typeof gameTime === 'number') {
    const hours = Math.floor(gameTime / 60);
    const minutes = gameTime % 60;
    currentTime.value = `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}`;
  } else {
    currentTime.value = '00:00';
  }

  currentDate.value = typeof timeData?.日期 === 'string' && timeData.日期 ? timeData.日期 : '2025年1月1日';
  currentLocation.value =
    typeof locationData?.地点名称 === 'string' && locationData.地点名称
      ? locationData.地点名称
      : typeof locationData?.坐标 === 'string' && locationData.坐标
        ? locationData.坐标
        : '初始点';
  currentCoordinate.value =
    typeof locationData?.坐标 === 'string' && locationData.坐标
      ? locationData.坐标
      : `F${Number(locationData?.楼层 || 1)}`;
}

const PHONE_REFRESH_FALLBACK_MS = 15_000;
const PHONE_EVENT_REFRESH_DEBOUNCE_MS = 120;
const PHONE_SLOW_OPERATION_MS = 80;
let phoneDataRefreshTimer: number | null = null;
let phoneDataRefreshPromise: Promise<void> | null = null;
let phoneDataRefreshQueued = false;
let mvuUpdateListener: EventOnReturn | null = null;

function reportSlowPhoneOperation(name: string, startedAt: number) {
  const elapsed = Math.round(performance.now() - startedAt);
  if (elapsed >= PHONE_SLOW_OPERATION_MS) {
    console.info(`[状态栏] ${name}耗时 ${elapsed}ms`);
  }
}

async function refreshPhoneData(reason: string): Promise<void> {
  if (!phoneVisible.value) return;

  if (phoneDataRefreshPromise) {
    phoneDataRefreshQueued = true;
    return phoneDataRefreshPromise;
  }

  if (phoneDataRefreshTimer !== null) {
    window.clearTimeout(phoneDataRefreshTimer);
    phoneDataRefreshTimer = null;
  }
  const startedAt = performance.now();
  phoneDataRefreshPromise = (async () => {
    try {
      const statData = await readPhoneSnapshot();
      if (!phoneVisible.value) return;
      if (!statData) {
        console.warn(`[状态栏] MVU 数据为空，跳过手机刷新（${reason}）`);
        return;
      }

      updatePhoneState(statData);
    } catch (error) {
      console.error(`[状态栏] 刷新手机数据失败（${reason}）:`, error);
    } finally {
      reportSlowPhoneOperation(`手机数据刷新（${reason}）`, startedAt);
    }
  })();

  try {
    await phoneDataRefreshPromise;
  } finally {
    phoneDataRefreshPromise = null;
    if (phoneDataRefreshQueued) {
      phoneDataRefreshQueued = false;
      schedulePhoneDataRefresh('合并的变量更新');
    }
  }
}

function schedulePhoneDataRefresh(reason: string, delay = PHONE_EVENT_REFRESH_DEBOUNCE_MS) {
  if (!phoneVisible.value || phoneDataRefreshTimer !== null) return;

  phoneDataRefreshTimer = window.setTimeout(() => {
    phoneDataRefreshTimer = null;
    void refreshPhoneData(reason);
  }, delay);
}

function measurePhoneOpenFirstFrame() {
  const hostWindow = getPhoneHostWindow();
  const performanceApi = hostWindow.performance;
  const markPrefix = `fatria-phone-open-${Date.now()}`;

  try {
    performanceApi.mark(`${markPrefix}-start`);
    hostWindow.requestAnimationFrame(() => {
      hostWindow.requestAnimationFrame(() => {
        const endMark = `${markPrefix}-first-frame`;
        performanceApi.mark(endMark);
        performanceApi.measure(markPrefix, `${markPrefix}-start`, endMark);
        const entries = performanceApi.getEntriesByName(markPrefix);
        const duration = entries.length > 0 ? entries[entries.length - 1].duration : undefined;
        if (duration !== undefined) {
          console.info(`[状态栏] 小手机打开首帧 ${Math.round(duration)}ms`);
        }
        performanceApi.clearMeasures(markPrefix);
        performanceApi.clearMarks(`${markPrefix}-start`);
        performanceApi.clearMarks(endMark);
      });
    });
  } catch (error) {
    console.debug('[状态栏] 性能标记不可用:', error);
  }
}

// 关闭状态栏
function close() {
  switcherOpen.value = false;
  emit('close');
}

function handleScriptUpdateStatus(event: Event) {
  const detail = (event as CustomEvent<ScriptUpdateState>).detail;
  if (detail) {
    scriptUpdateState.value = detail;
  }
}

watch(phoneRoot, (root, _, cleanup) => {
  if (!root) { documentVisible.value = false; return; }
  const doc = root.ownerDocument;
  const sync = () => { documentVisible.value = !doc.hidden; };
  sync();
  doc.addEventListener('visibilitychange', sync);
  cleanup(() => doc.removeEventListener('visibilitychange', sync));
}, { flush: 'post' });

watch(() => homeVisible.value && (!props.docked || desktopVisible.value), (active, _, onCleanup) => {
  if (!active) return;
  if (props.docked) schedulePhoneDataRefresh('解锁手机');
  const interval = window.setInterval(() => void refreshPhoneData('主页定时刷新'), PHONE_REFRESH_FALLBACK_MS);
  onCleanup(() => window.clearInterval(interval));
}, { flush: 'post' });

watch([phoneVisible, homeVisible], ([visible, home], [wasVisible, wasHome]) => {
  if (visible && (!wasVisible || (home && !wasHome))) void refreshPhoneData('显示手机');
  if (!visible && phoneDataRefreshTimer !== null) {
    window.clearTimeout(phoneDataRefreshTimer);
    phoneDataRefreshTimer = null;
  }
}, { flush: 'post' });

const dataUpdateHandler = () => schedulePhoneDataRefresh('自定义数据更新');
const momoPreviewHandler = () => { if (previewVisible.value) previewRevision.value++; };

let mvuInitListener: { stop: () => void } | null = null;
let statusBarDisposed = false;

function bindStatusBarMvuListeners(globalAny: any) {
  if (statusBarDisposed || !globalAny.eventOn || !globalAny.Mvu?.events) return;
  if (!mvuUpdateListener && globalAny.Mvu.events.VARIABLE_UPDATE_ENDED) {
    mvuUpdateListener = globalAny.eventOn(globalAny.Mvu.events.VARIABLE_UPDATE_ENDED, () => {
      schedulePhoneDataRefresh('MVU 变量更新');
    });
  }
  if (!mvuInitListener && globalAny.Mvu.events.VARIABLE_INITIALIZED) {
    mvuInitListener = globalAny.eventOn(globalAny.Mvu.events.VARIABLE_INITIALIZED, () => {
      schedulePhoneDataRefresh('MVU 变量初始化');
    });
  }
}

onMounted(() => {
  statusBarDisposed = false;
  if (!props.docked) {
    getPhoneHostWindow().requestAnimationFrame(() => applyPhonePosition(phonePosition.value));
    getPhoneHostWindow().addEventListener('resize', handlePhoneViewportResize);
  }

  // 监听 MVU 变量初始化与更新事件（若挂载时 Mvu 尚未就绪，等待就绪后自动补绑并刷新一次）
  const globalAny = window as any;
  if (globalAny.eventOn && globalAny.Mvu) {
    bindStatusBarMvuListeners(globalAny);
  } else if (typeof globalAny.waitGlobalInitialized === 'function') {
    void globalAny
      .waitGlobalInitialized('Mvu')
      .then(() => {
        if (statusBarDisposed) return;
        bindStatusBarMvuListeners(globalAny);
        schedulePhoneDataRefresh('MVU 就绪同步');
      })
      .catch(() => undefined);
  }

  // 监听自定义数据更新事件（用于背包界面等）
  window.addEventListener('mvu-data-updated', dataUpdateHandler);
  if (props.docked) {
    window.addEventListener(MOMOTALK_STORE_UPDATED_EVENT, momoPreviewHandler);
    window.addEventListener(MOMOTALK_INVITATIONS_UPDATED_EVENT, momoPreviewHandler);
  }
  window.addEventListener(SCRIPT_UPDATE_EVENT, handleScriptUpdateStatus);
});

onUnmounted(() => {
  clearTimeout(launchTimer);
  statusBarDisposed = true;
  cancelPhonePagePrewarm();
  revokeIndexedImageObjectUrl(resolvedWallpaperUrl.value);
  getPhoneHostWindow().removeEventListener('resize', handlePhoneViewportResize);
  removePhonePointerListeners();
  phoneDragState = null;
  isPhoneDragging.value = false;
  if (phoneDataRefreshTimer !== null) {
    clearTimeout(phoneDataRefreshTimer);
  }
  mvuUpdateListener?.stop();
  mvuUpdateListener = null;
  mvuInitListener?.stop();
  mvuInitListener = null;
  window.removeEventListener('mvu-data-updated', dataUpdateHandler);
  window.removeEventListener(MOMOTALK_STORE_UPDATED_EVENT, momoPreviewHandler);
  window.removeEventListener(MOMOTALK_INVITATIONS_UPDATED_EVENT, momoPreviewHandler);
  window.removeEventListener(SCRIPT_UPDATE_EVENT, handleScriptUpdateStatus);
});
</script>

<style scoped lang="scss">
// Keep a first rule before the overlay; the live style loader can prepend a BOM to its first selector.
.status-bar-style-anchor {
  display: block;
}

.status-bar-overlay {
  position: fixed !important;
  inset: 0 !important;
  width: 100vw !important;
  width: 100dvw !important;
  height: 100vh !important;
  height: 100dvh !important;
  background: transparent !important;
  z-index: 99999 !important;
  display: flex !important;
  align-items: center !important;
  justify-content: center !important;
  padding: max(12px, env(safe-area-inset-top)) max(12px, env(safe-area-inset-right))
    max(12px, env(safe-area-inset-bottom)) max(12px, env(safe-area-inset-left));
  pointer-events: none !important;
  overflow: hidden;
  box-sizing: border-box;
}

.status-bar-container {
  position: relative;
  width: min(404px, calc(100vw - 24px));
  width: min(404px, calc(100dvw - 24px));
  height: min(762px, calc(100vh - 24px));
  height: min(762px, calc(100dvh - 24px));
  min-width: 0;
  pointer-events: auto;
}

.phone-device {
  position: relative;
  width: 100%;
  height: 100%;
  filter: drop-shadow(0 26px 42px rgba(0, 0, 0, 0.42));
  animation: phone-enter 0.22s cubic-bezier(0.2, 0.9, 0.2, 1);
}

.phone-device.phone-dragging {
  user-select: none;
}

.phone-drag-handle {
  position: absolute;
  top: 2px;
  left: 50%;
  z-index: 9;
  width: 112px;
  height: 30px;
  display: grid;
  place-items: center;
  border-radius: 0 0 16px 16px;
  cursor: grab;
  touch-action: none;
  user-select: none;
  outline: none;
  transform: translateX(-50%);

  &:hover,
  &:focus-visible,
  &.dragging {
    background: rgba(14, 30, 38, 0.18);
  }

  &.dragging {
    cursor: grabbing;
  }
}

.phone-drag-grip {
  width: 44px;
  height: 4px;
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.68);
  box-shadow: 0 1px 5px rgba(15, 23, 42, 0.24);
  opacity: 0.8;
}

.phone-frame {
  --screen-base: #75d7d8;
  --screen-accent: #5aa7a8;
  --screen-accent-strong: #3d7e82;
  --glass-bg: rgba(68, 122, 125, 0.56);
  --glass-border: rgba(255, 255, 255, 0.22);
  --phone-wallpaper-opacity: 0;
  --phone-wallpaper-blur: 0px;
  --phone-tint-opacity: 0.15;
  --phone-font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', 'Microsoft YaHei', sans-serif;

  position: relative;
  width: 100%;
  height: 100%;
  border: 10px solid #202126;
  border-radius: 46px;
  overflow: hidden;
  background:
    radial-gradient(circle at 50% 38%, rgba(255, 255, 255, 0.22), transparent 30%),
    linear-gradient(180deg, var(--screen-base), #77d7d3 64%, #82ddd7);
  box-shadow:
    inset 0 0 0 1px rgba(255, 255, 255, 0.08),
    inset 0 0 0 2px rgba(0, 0, 0, 0.18);
  font-family: var(--phone-font-family);
}

.theme-midnight {
  --screen-base: #202741;
  --screen-accent: #5d6ac6;
  --screen-accent-strong: #24305d;
  --glass-bg: rgba(20, 27, 50, 0.64);
}

.phone-wallpaper {
  position: absolute;
  inset: 0;
  background-size: cover;
  background-position: center;
  opacity: var(--phone-wallpaper-opacity);
  filter: blur(var(--phone-wallpaper-blur));
  transform: scale(1.04);
  z-index: 0;
}

.phone-wallpaper-image {
  width: 100%;
  height: 100%;
  display: block;
  object-fit: cover;
  object-position: center;
}

.phone-tint {
  position: absolute;
  inset: 0;
  background: rgba(7, 18, 28, var(--phone-tint-opacity));
  pointer-events: none;
  z-index: 1;
}

.phone-screen {
  position: relative;
  z-index: 3;
  height: 100%;
  min-height: 0;
  padding: 32px 28px 42px;
  box-sizing: border-box;
}

.phone-screen-app {
  padding: 0;
}

.phone-exit-button {
  position: absolute;
  top: 18px;
  right: 20px;
  z-index: 8;
  width: 38px;
  height: 38px;
  border: 1px solid rgba(255, 255, 255, 0.22);
  border-radius: 13px;
  display: grid;
  place-items: center;
  color: rgba(255, 255, 255, 0.92);
  background: rgba(14, 30, 38, 0.28);
  box-shadow:
    0 10px 22px rgba(15, 23, 42, 0.16),
    inset 0 1px 0 rgba(255, 255, 255, 0.18);
  cursor: pointer;
  backdrop-filter: blur(12px);
  transition:
    transform 0.16s ease,
    background 0.16s ease;

  &:hover {
    transform: translateY(-1px);
    background: rgba(14, 30, 38, 0.42);
  }
}

.home-screen,
.app-page-shell {
  height: 100%;
  min-height: 0;
}

.home-screen {
  display: flex;
  flex-direction: column;
}

.home-widgets {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 18px;
  margin: 38px 0 38px;
}

.home-widget {
  min-width: 0;
  height: 90px;
  border: 1px solid var(--glass-border);
  border-radius: 22px;
  padding: 14px 12px;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  color: #fff;
  background: var(--glass-bg);
  box-shadow:
    0 12px 18px rgba(30, 64, 72, 0.18),
    inset 0 1px 0 rgba(255, 255, 255, 0.18);
  cursor: pointer;
  backdrop-filter: blur(10px);
  transition:
    transform 0.18s ease,
    background 0.18s ease;

  &:hover {
    transform: translateY(-2px);
    background: rgba(255, 255, 255, 0.18);
  }
}

.widget-main {
  max-width: 100%;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-size: 28px;
  line-height: 1.1;
  font-weight: 700;
}

.location-widget .widget-main {
  font-size: 22px;
}

.widget-sub {
  max-width: 100%;
  margin-top: 8px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-size: 14px;
  color: rgba(255, 255, 255, 0.78);
}

.fatria-phone-app-grid {
  display: grid;
  grid-template-columns: repeat(3, 76px);
  row-gap: 26px;
  column-gap: 20px;
  justify-content: space-between;
  justify-items: center;
  align-content: start;
}

.fatria-phone-app,
.fatria-phone-dock-app {
  width: 76px;
  min-width: 0;
  min-height: 88px;
  border: 0;
  padding: 0;
  display: flex;
  flex: 0 0 auto;
  flex-direction: column;
  align-items: center;
  justify-content: flex-start;
  gap: 8px;
  color: #fff;
  background: transparent;
  appearance: none;
  -webkit-appearance: none;
  cursor: pointer;
  text-shadow: 0 2px 8px rgba(0, 0, 0, 0.28);
  transition: transform 0.16s ease;

  &:hover {
    transform: translateY(-2px);
  }

  &:active {
    transform: scale(0.96);
  }
}

.fatria-phone-app-icon {
  position: relative;
  width: 58px;
  height: 58px;
  min-width: 58px;
  max-width: 58px;
  min-height: 58px;
  max-height: 58px;
  flex: 0 0 58px;
  aspect-ratio: 1 / 1;
  box-sizing: border-box;
  border: 1px solid rgba(255, 255, 255, 0.16);
  border-radius: 16px;
  overflow: hidden;
  display: grid;
  place-items: center;
  color: rgba(255, 255, 255, 0.94);
  background: rgba(80, 133, 136, 0.78);
  box-shadow:
    0 10px 18px rgba(28, 64, 74, 0.24),
    inset 0 1px 0 rgba(255, 255, 255, 0.2);
  transition:
    border-radius 0.18s ease,
    clip-path 0.18s ease,
    filter 0.18s ease,
    box-shadow 0.18s ease,
    transform 0.18s ease;

  &::before {
    content: '';
    position: absolute;
    inset: 0;
    pointer-events: none;
  }

  &::after {
    content: '';
    position: absolute;
    inset: 0;
    background: linear-gradient(145deg, rgba(255, 255, 255, 0.32), transparent 42%, rgba(0, 0, 0, 0.14));
    pointer-events: none;
  }

  i {
    position: relative;
    z-index: 1;
    font-size: 25px;
    line-height: 1;
  }
}

.script-update-dot {
  position: absolute;
  top: 5px;
  right: 5px;
  z-index: 4;
  width: 10px;
  height: 10px;
  border: 2px solid rgba(255, 255, 255, 0.92);
  border-radius: 999px;
  background: #ff3b30;
  box-shadow:
    0 0 0 1px rgba(125, 18, 18, 0.22),
    0 0 10px rgba(255, 59, 48, 0.72);
  pointer-events: none;
  box-sizing: border-box;
}

.fatria-phone-app-label {
  width: 76px;
  min-height: 17px;
  overflow: hidden;
  text-align: center;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-size: 13px;
  font-weight: 700;
  letter-spacing: 0;
}

.fatria-phone-app-cyan {
  background: linear-gradient(145deg, #31b8c9, #287c8e);
}

.fatria-phone-app-blue {
  background: linear-gradient(145deg, #4f8fd7, #315d9d);
}

.fatria-phone-app-violet {
  background: linear-gradient(145deg, #8b6de8, #5b45ad);
}

.fatria-phone-app-amber {
  background: linear-gradient(145deg, #d99535, #a35f1e);
}

.fatria-phone-app-green {
  background: linear-gradient(145deg, #4fac78, #2f7651);
}

.fatria-phone-app-pink {
  background: linear-gradient(145deg, #e6679a, #ad3d6c);
}

.fatria-phone-app-teal {
  background: linear-gradient(145deg, #48a99f, #2f716c);
}

.fatria-phone-app-orange {
  background: linear-gradient(145deg, #e17a42, #a84c28);
}

.fatria-phone-app-rose {
  background: linear-gradient(145deg, #c35f7d, #8b3a58);
}

.fatria-phone-app-backstreet {
  background: linear-gradient(145deg, #35a687, #2c6778);
}

.fatria-phone-app-slate {
  background: linear-gradient(145deg, #91a3ad, #566a74);
}

.icon-style-glass-tile .fatria-phone-app-icon {
  border-radius: 18px;
  box-shadow:
    0 12px 22px rgba(28, 64, 74, 0.28),
    inset 0 1px 0 rgba(255, 255, 255, 0.3),
    inset 0 -10px 18px rgba(0, 0, 0, 0.1);

  &::after {
    background:
      radial-gradient(circle at 28% 22%, rgba(255, 255, 255, 0.5), transparent 24%),
      linear-gradient(145deg, rgba(255, 255, 255, 0.24), transparent 46%, rgba(0, 0, 0, 0.12));
  }
}

.icon-style-academy-badge .fatria-phone-app-icon {
  border-width: 2px;
  border-color: rgba(255, 255, 255, 0.42);
  border-radius: 999px;
  box-shadow:
    0 12px 20px rgba(20, 48, 58, 0.26),
    0 0 0 5px rgba(255, 255, 255, 0.1) inset,
    inset 0 1px 0 rgba(255, 255, 255, 0.34);

  &::before {
    inset: 8px;
    border: 1px solid rgba(255, 255, 255, 0.34);
    border-radius: 999px;
  }

  &::after {
    inset: auto 9px 9px;
    height: 8px;
    border-radius: 999px;
    background: rgba(255, 255, 255, 0.24);
  }
}

.icon-style-prism-card .fatria-phone-app-icon {
  border-color: rgba(255, 255, 255, 0.24);
  border-radius: 9px 20px 9px 20px;
  transform: rotate(-5deg);
  box-shadow:
    0 14px 22px rgba(15, 23, 42, 0.24),
    -5px 5px 0 rgba(255, 255, 255, 0.14),
    inset 0 1px 0 rgba(255, 255, 255, 0.22);

  &::before {
    right: auto;
    width: 10px;
    background: rgba(255, 255, 255, 0.22);
  }

  &::after {
    background:
      linear-gradient(135deg, rgba(255, 255, 255, 0.38), transparent 32%),
      linear-gradient(315deg, rgba(255, 255, 255, 0.18), transparent 42%);
  }

  i {
    transform: rotate(5deg);
  }
}

.icon-style-corner-chip .fatria-phone-app-icon {
  border-color: rgba(255, 255, 255, 0.3);
  border-radius: 13px;
  clip-path: polygon(14% 0, 100% 0, 100% 76%, 76% 100%, 0 100%, 0 14%);
  filter: saturate(1.1) contrast(1.04);
  box-shadow:
    0 12px 20px rgba(15, 23, 42, 0.25),
    inset 0 0 0 2px rgba(255, 255, 255, 0.18);

  &::before {
    inset: 7px;
    border: 1px dashed rgba(255, 255, 255, 0.22);
    clip-path: polygon(14% 0, 100% 0, 100% 76%, 76% 100%, 0 100%, 0 14%);
  }

  &::after {
    background:
      linear-gradient(145deg, rgba(255, 255, 255, 0.26), transparent 38%),
      repeating-linear-gradient(90deg, rgba(255, 255, 255, 0.08) 0 1px, transparent 1px 8px);
  }
}

.icon-style-paper-sticker .fatria-phone-app-icon {
  border: 3px solid rgba(255, 255, 255, 0.88);
  border-radius: 18px 25px 16px 24px;
  transform: rotate(4deg);
  filter: saturate(1.08) brightness(1.04);
  box-shadow:
    0 13px 18px rgba(15, 23, 42, 0.2),
    0 0 0 1px rgba(44, 62, 74, 0.1);

  &::before {
    top: 7px;
    right: 7px;
    bottom: auto;
    left: auto;
    width: 12px;
    height: 12px;
    border-radius: 0 7px 0 10px;
    background: rgba(255, 255, 255, 0.66);
    box-shadow: -2px 2px 4px rgba(15, 23, 42, 0.14);
  }

  &::after {
    background: linear-gradient(145deg, rgba(255, 255, 255, 0.18), transparent 44%);
  }

  i {
    transform: rotate(-4deg);
  }
}

.fatria-phone-dock {
  margin-top: auto;
  min-height: 94px;
  padding: 12px 10px 10px;
  border: 1px solid rgba(255, 255, 255, 0.18);
  border-radius: 26px;
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  justify-items: center;
  align-items: center;
  background: rgba(58, 109, 112, 0.56);
  box-shadow:
    inset 0 1px 0 rgba(255, 255, 255, 0.18),
    0 14px 24px rgba(32, 74, 79, 0.18);
  backdrop-filter: blur(14px);
}

.fatria-phone-dock-app {
  width: 64px;
  gap: 5px;

  .fatria-phone-app-icon {
    width: 50px;
    height: 50px;
    min-width: 50px;
    max-width: 50px;
    min-height: 50px;
    max-height: 50px;
    flex-basis: 50px;
    border-radius: 14px;

    i {
      font-size: 22px;
    }
  }

  .fatria-phone-app-label {
    width: 64px;
    font-size: 11px;
  }
}

.app-page-shell {
  display: flex;
  flex-direction: column;
  background: transparent;
  overflow: hidden;
}

.app-page-shell-flush {
  background: transparent;
}

.app-page-header {
  position: relative;
  z-index: 30;
  flex: 0 0 76px;
  height: 76px;
  padding: 18px 22px 10px;
  display: grid;
  grid-template-columns: 42px minmax(0, 1fr) 42px;
  align-items: center;
  gap: 8px;
  color: #fff;
  background: linear-gradient(180deg, rgba(18, 33, 45, 0.28), rgba(18, 33, 45, 0.08));
  border-bottom: 1px solid rgba(255, 255, 255, 0.12);
  backdrop-filter: blur(12px);
  box-sizing: border-box;
}

.app-page-header::after {
  content: '';
}

.back-button {
  position: relative;
  z-index: 2;
  width: 40px;
  height: 40px;
  border: 1px solid rgba(255, 255, 255, 0.16);
  border-radius: 14px;
  display: grid;
  place-items: center;
  color: rgba(255, 255, 255, 0.9);
  background: rgba(255, 255, 255, 0.1);
  cursor: pointer;
  transition:
    transform 0.16s ease,
    background 0.16s ease;

  &:hover {
    transform: translateY(-1px);
    background: rgba(255, 255, 255, 0.18);
  }
}

.app-page-title {
  min-width: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 9px;
  font-size: 15px;
  font-weight: 800;

  > span:last-child {
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
}

.page-icon {
  position: relative;
  width: 28px;
  height: 28px;
  overflow: hidden;
  border-radius: 9px;
  display: grid;
  place-items: center;
  flex: 0 0 auto;
  box-shadow:
    0 6px 12px rgba(15, 23, 42, 0.16),
    inset 0 1px 0 rgba(255, 255, 255, 0.2);

  &::after {
    content: '';
    position: absolute;
    inset: 0;
    background: linear-gradient(145deg, rgba(255, 255, 255, 0.24), transparent 48%);
    pointer-events: none;
  }

  i {
    position: relative;
    z-index: 1;
    font-size: 13px;
  }

  .script-update-dot {
    top: 2px;
    right: 2px;
    width: 8px;
    height: 8px;
    border-width: 1px;
  }
}

.icon-style-academy-badge .page-icon {
  border-radius: 999px;
}

.icon-style-prism-card .page-icon {
  border-radius: 6px 12px 6px 12px;
  transform: rotate(-5deg);

  i {
    transform: rotate(5deg);
  }
}

.icon-style-corner-chip .page-icon {
  border-radius: 7px;
  clip-path: polygon(14% 0, 100% 0, 100% 76%, 76% 100%, 0 100%, 0 14%);
}

.icon-style-paper-sticker .page-icon {
  border: 2px solid rgba(255, 255, 255, 0.84);
  border-radius: 10px 14px 9px 13px;
  transform: rotate(4deg);

  i {
    transform: rotate(-4deg);
  }
}

.status-content {
  position: relative;
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  z-index: 2;
  padding-bottom: 28px;
  box-sizing: border-box;
  -webkit-overflow-scrolling: touch;

  &::-webkit-scrollbar {
    width: 4px;
  }

  &::-webkit-scrollbar-track {
    background: transparent;
  }

  &::-webkit-scrollbar-thumb {
    background: rgba(255, 255, 255, 0.22);
    border-radius: 2px;
  }
}

.status-content-flush {
  overflow: hidden;
  padding-bottom: 0;
}

.home-indicator {
  position: absolute;
  bottom: 12px;
  left: 50%;
  width: 126px;
  height: 5px;
  transform: translateX(-50%);
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.42);
  z-index: 8;
  pointer-events: none;
}

@media (max-width: 640px) {
  .status-bar-container {
    width: calc(100vw - 16px);
    width: calc(100dvw - 16px);
    height: calc(100vh - 16px);
    height: calc(100dvh - 16px);
  }

  .phone-frame {
    border-width: 6px;
    border-radius: 36px;
  }

  .phone-screen {
    padding: 26px 18px 38px;
  }

  .phone-screen-app {
    padding: 0;
  }

  .app-page-header {
    flex-basis: 68px;
    height: 68px;
    padding: 14px 16px 8px;
  }

  .phone-exit-button {
    top: 14px;
    right: 16px;
    width: 36px;
    height: 36px;
  }

  .home-widgets {
    gap: 12px;
    margin: 34px 0 28px;
  }

  .home-widget {
    height: 78px;
    border-radius: 18px;
  }

  .widget-main {
    font-size: 24px;
  }

  .location-widget .widget-main {
    font-size: 18px;
  }

  .fatria-phone-app-grid {
    grid-template-columns: repeat(3, 68px);
    column-gap: 10px;
    row-gap: 20px;
  }

  .fatria-phone-app {
    width: 68px;
    min-height: 82px;
  }

  .fatria-phone-app-icon {
    width: 52px;
    height: 52px;
    min-width: 52px;
    max-width: 52px;
    min-height: 52px;
    max-height: 52px;
    flex-basis: 52px;
  }

  .fatria-phone-app-label {
    width: 68px;
    font-size: 12px;
  }
}

@media (max-height: 690px) {
  .home-widgets {
    margin: 28px 0 18px;
  }

  .home-widget {
    height: 68px;
  }

  .fatria-phone-app-grid {
    row-gap: 16px;
  }

  .fatria-phone-app-icon {
    width: 50px;
    height: 50px;
    min-width: 50px;
    max-width: 50px;
    min-height: 50px;
    max-height: 50px;
    flex-basis: 50px;
  }

  .dock {
    min-height: 80px;
    padding-top: 9px;
  }
}

@keyframes phone-enter {
  from {
    opacity: 0;
    transform: translateY(10px) scale(0.98);
  }

  to {
    opacity: 1;
    transform: translateY(0) scale(1);
  }
}

// 移动端或用户选择简化效果时，避免整屏模糊和多层合成导致 WebView 掉帧或被系统回收。
.phone-device.phone-lite-visuals {
  filter: none;
  animation: none;

  .phone-wallpaper {
    filter: none;
    transform: none;
  }

  :deep(*) {
    backdrop-filter: none !important;
  }
}

.status-bar-overlay.is-docked {
  position: relative !important;
  inset: auto !important;
  width: 100% !important;
  height: 100% !important;
  z-index: 1 !important;
  padding: 0 !important;
  pointer-events: auto !important;
  overflow: hidden !important;

  .status-bar-container {
    width: 100% !important;
    height: 100% !important;
    margin: 0 !important;
  }

  .phone-device {
    filter: none !important;
    animation: none !important;

    &::before,
    &::after {
      display: none !important;
      content: none !important;
    }
  }

  .phone-frame {
    padding: 0 !important;
    border: 0 !important;
    border-radius: 0 !important;
    box-shadow: none !important;
  }

  .phone-wallpaper,
  .phone-tint,
  .app-page-shell,
  .app-page-shell-flush {
    border-radius: 0 !important;
  }

  .phone-screen {
    padding: 0 !important;
    height: 100% !important;
  }
}
</style>

<style>
.mt-loading-role .mt-hub-detail-pane, .mt-loading-role .mt-inline-invite-strip { visibility: hidden; }
</style>
