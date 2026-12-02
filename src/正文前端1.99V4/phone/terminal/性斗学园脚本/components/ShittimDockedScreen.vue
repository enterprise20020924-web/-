<template>
  <div
    ref="paneRef"
    class="shittim-pane"
    :data-theme="theme === 'midnight' ? 'night' : 'day'"
    :data-glass="glassPreset"
    :data-icon-style="iconStyle"
    :data-surface="surface"
    :data-active="homeActive"
    :data-clean="String(cleanMode)"
    :data-countdown="String(countdownActive)"
    @pointerenter="handlePanePointerEnter"
    @pointerleave="handlePanePointerLeave"
  >
    <!-- 底层全幅阿洛娜动态视频（自定义壁纸时自动切换） -->
    <div ref="backgroundRef" class="live-bg-layer">
      <img v-if="customWallpaperSrc" class="live-video" :src="customWallpaperSrc" alt="" />
      <video
        v-else-if="defaultWallpaper && assets?.videoUrl"
        ref="videoRef"
        class="live-video"
        :poster="assets.posterUrl"
        preload="none"
        muted
        loop
        playsinline
      ></video>
      <img v-else-if="assets?.posterUrl" class="live-video" :src="assets.posterUrl" alt="" />
      <div ref="infoVeilRef" class="live-info-veil" aria-hidden="true"></div>
      <div class="live-top-scrim" aria-hidden="true"></div>
      <div class="live-bottom-scrim" aria-hidden="true"></div>
    </div>

    <!-- Three.js WebGL 三维透明画布层 -->
    <canvas v-show="defaultWallpaper" ref="threeCanvasRef" class="three-stage" aria-hidden="true"></canvas>

    <!-- 三维左右滑动主舞台 -->
    <div ref="swipeStageRef" class="swipe-stage" aria-label="什亭终端左右滑动主舞台">
      <section ref="layerInfoRef" class="stage-layer layer-info" :inert="surface !== 'info'" aria-label="个人档案页">
        <ShittimPersonalInfoScreen
          v-if="infoReady"
          v-show="infoOnStage"
          ref="infoScreenRef"
          :active="active && surface === 'info'"
          :theme="infoSnapshot.theme === 'midnight' ? 'night' : 'day'"
          :glass-preset="infoSnapshot.glassPreset"
          :date-text="infoSnapshot.dateText"
          :base="infoSnapshot"
          :personal-info="infoSnapshot.personalInfo"
          :personal-info-actions="infoSnapshot.personalInfoActions"
          @back-locked="swipeTo('locked')"
          @go-desktop="swipeTo('unlocked')"
        />
      </section>
      <!-- ========== 界面 1：锁屏待机页 ========== -->
      <section ref="layerLockedRef" class="stage-layer layer-locked" :inert="surface !== 'locked'" aria-label="锁屏待机页">
        <header ref="lockHudTopRef" class="hud-top">
          <div class="hud-row-primary">
            <button type="button" class="hud-clock" title="查看学园状态" @pointerdown="preparePhonePage('dashboard')" @click="openApp('dashboard')">
              <svg class="hud-clock-halo" viewBox="0 0 168 82" fill="none" aria-hidden="true">
                <g transform="rotate(-12 84 41)" stroke="currentColor" stroke-linecap="round">
                  <path d="M5 43C5 24 41 10 84 10c31 0 58 7.2 71 18M161 42c0 16.5-32 30-71 31" stroke-width="1.1" opacity=".78" />
                  <path d="M11 44c0-15.5 33-28 73-28m70 29c-4.5 12-30 22-62 23" stroke-width=".8" opacity=".56" />
                  <path d="m12 29-3-2m11-5-2.7-3m12-2.5-2.2-3.4m13-1.3-1.7-3.6m13.5-.3-1.1-3.6m14 .6-.7-3.7" stroke-width="1.4" />
                </g>
                <path class="hud-clock-star" :class="{ 'is-breathing': !motionReduced }" d="M147 7.5c.8 3.6 1.9 4.7 5.5 5.5-3.6.8-4.7 1.9-5.5 5.5-.8-3.6-1.9-4.7-5.5-5.5 3.6-.8 4.7-1.9 5.5-5.5Z" fill="currentColor" />
              </svg>
              <span class="hud-time">
                {{ timeParts[0] }}<em class="clock-colon">:</em>{{ timeParts[1] }}
              </span>
            </button>

            <div class="hud-primary-right">
              <div class="hud-id-line">
                <span class="hud-date">{{ dateText }}</span>
                <i class="hud-dot" aria-hidden="true"></i>
                <strong class="hud-name">{{ userName }}</strong>
              </div>

              <div class="hud-plate-row">
                <div class="hud-readout">
                  <button type="button" class="readout-seg" title="查看档案" @pointerdown="preparePhonePage('profile')" @click="openApp('profile')">
                    <small>LV</small><strong>{{ level }}</strong
                    ><span class="rank-diamond">{{ shortRank }}</span>
                  </button>
                  <i class="readout-slash" aria-hidden="true"></i>
                  <button type="button" class="readout-seg" title="查看天海信用点" @pointerdown="preparePhonePage('inventory')" @click="openApp('inventory')">
                    <strong>{{ formattedCredits }}</strong
                    ><small>CP</small>
                  </button>
                </div>

                <div class="hud-tool-pill">
                  <button
                    type="button"
                    class="hud-tool-btn"
                    title="纯净观赏"
                    aria-label="纯净观赏"
                    @click="toggleCleanMode"
                  >
                    <svg class="ic" viewBox="0 0 20 20">
                      <path d="M2.2 10s3-5.2 7.8-5.2S17.8 10 17.8 10s-3 5.2-7.8 5.2S2.2 10 2.2 10Z" />
                      <circle cx="10" cy="10" r="2.3" />
                    </svg>
                  </button>
                  <i class="hud-tool-sep" aria-hidden="true"></i>
                  <button
                    type="button"
                    class="hud-tool-btn"
                    :title="userPaused ? '继续动态桌面' : '暂停动态桌面'"
                    :aria-label="userPaused ? '继续动态桌面' : '暂停动态桌面'"
                    @click="toggleUserVideoPause"
                  >
                    <svg v-if="userPaused" class="ic" viewBox="0 0 20 20">
                      <path d="M6.4 4.5 15.6 10l-9.2 5.5Z" fill="currentColor" stroke="none" />
                    </svg>
                    <svg v-else class="ic" viewBox="0 0 20 20">
                      <rect x="5.6" y="4.4" width="3.1" height="11.2" rx="1" fill="currentColor" stroke="none" />
                      <rect x="11.3" y="4.4" width="3.1" height="11.2" rx="1" fill="currentColor" stroke="none" />
                    </svg>
                  </button>
                </div>
              </div>
            </div>
          </div>

          <div class="hud-row-secondary">
            <button type="button" class="hud-loc-card" @pointerdown="preparePhonePage('map')" @click="openApp('map')">
              <span class="hud-loc-meta">
                <svg class="ic" viewBox="0 0 20 20">
                  <path d="M10 17.2s5.4-5.9 5.4-9.2a5.4 5.4 0 1 0-10.8 0c0 3.3 5.4 9.2 5.4 9.2Z" />
                  <circle cx="10" cy="8" r="1.9" />
                </svg>
                <span>当前位置</span>
                <small>{{ coordinate }}</small>
              </span>
              <strong class="hud-loc-name">{{ locationName }}</strong>
            </button>

            <button
              type="button"
              class="hud-vitals-card"
              :title="`耐力 ${formattedStamina}/${formattedMaxStamina} · 快感 ${formattedPleasure}/${formattedMaxPleasure}`"
              @pointerdown="preparePhonePage('dashboard')"
              @click="openApp('dashboard')"
            >
              <span class="vital-row">
                <em>耐力</em>
                <span class="vital-track">
                  <i
                    class="vital-fill is-stamina"
                    :class="{ 'is-zero': staminaPct <= 0 }"
                    :style="{ width: `${staminaPct}%` }"
                  ></i>
                </span>
                <b>{{ formattedStamina }}/{{ formattedMaxStamina }}</b>
              </span>
              <span class="vital-row">
                <em>快感</em>
                <span class="vital-track">
                  <i
                    class="vital-fill is-pleasure"
                    :class="{ 'is-zero': pleasurePct <= 0 }"
                    :style="{ width: `${pleasurePct}%` }"
                  ></i>
                </span>
                <b>{{ formattedPleasure }}/{{ formattedMaxPleasure }}</b>
              </span>
            </button>
          </div>
        </header>

        <!-- 中央水面互动区 -->
        <div class="water-touch-stage" @click="handleWaterTap">
          <button
            ref="leftEdgeCueRef"
            type="button"
            class="edge-swipe-cue is-left"
            data-drag-handle="1"
            title="向右滑动或轻点展开个人档案"
            aria-label="向右滑动展开个人档案"
            @pointerdown="loadInfo()" @click.stop="swipeTo('info')"
          >
            <svg class="ic" viewBox="0 0 20 20" aria-hidden="true">
              <path d="m4.6 5.2 4.8 4.8-4.8 4.8m5-9.6 4.8 4.8-4.8 4.8" />
            </svg>
            <span class="edge-cue-bar" aria-hidden="true"></span>
            <i v-if="hasInfoAlert" class="edge-cue-alert" aria-hidden="true"></i>
          </button>
          <button
            ref="edgeSwipeCueRef"
            type="button"
            class="edge-swipe-cue"
            data-drag-handle="1"
            title="向左滑动或轻点展开完整桌面"
            aria-label="向左滑动展开完整桌面"
            @click.stop="swipeTo('unlocked')"
          >
            <span class="edge-cue-bar" aria-hidden="true"></span>
            <svg class="ic" viewBox="0 0 20 20">
              <path d="M10.4 5.2 5.6 10l4.8 4.8M15.4 5.2 10.6 10l4.8 4.8" />
            </svg>
          </button>
        </div>

        <!-- 底部液态玻璃快捷坞（保留 6 枚高频入口） -->
        <div ref="lockDockWrapRef" class="lock-dock-wrap" aria-label="锁屏快捷栏与页面切换">
          <div class="lock-bar">
            <button type="button" class="bs-glass-bar" @pointerdown="preparePhonePage('backstreet')" @click="openApp('backstreet')">
              <i class="bs-mini-avatar" aria-hidden="true">{{ backstreetPreview.avatarChar }}</i>
              <strong>MomoTalk</strong>
              <span class="bs-sub">{{ backstreetLine }}</span>
              <span v-if="backstreetPreview.count > 0" class="bs-count">{{ backstreetPreview.count }}</span>
              <svg class="ic bs-arrow" viewBox="0 0 20 20" aria-hidden="true">
                <path d="M4.2 10h11.2M11 5.6 15.6 10 11 14.4" />
              </svg>
            </button>

            <div class="lock-quick-row">
              <button
                v-for="item in lockQuickItems"
                :key="item.key"
                type="button"
                class="app-tile is-compact"
                :class="item.tone"
                @pointerdown="preparePhonePage(item.key)"
                @click="openApp(item.key)"
              >
                <span class="app-tile-box">
                  <img
                    v-if="iconUrl(item.key)"
                    class="app-tile-art"
                    :src="iconUrl(item.key)"
                    alt=""
                    draggable="false"
                  />
                </span>
                <span class="app-tile-label">{{ item.label }}</span>
              </button>
            </div>

            <nav class="lock-swipe-rail" aria-label="手机页面">
              <button type="button" data-drag-handle="1" title="右滑进入个人档案" @pointerdown="loadInfo()" @click="swipeTo('info')">
                <svg class="ic" viewBox="0 0 20 20" aria-hidden="true"><path d="m4.6 5.2 4.8 4.8-4.8 4.8m5-9.6 4.8 4.8-4.8 4.8" /></svg>
                个人档案<b v-if="personalInfo?.turnUpdateCount" class="lock-rail-count">{{ personalInfo.turnUpdateCount }}</b>
              </button>
              <svg width="34" height="8" viewBox="0 0 34 8" role="img" aria-label="第 2 页，锁屏">
                <circle cx="3" cy="4" r="2" fill="currentColor" opacity=".52" />
                <rect x="10" y="1.5" width="14" height="5" rx="2.5" fill="currentColor" />
                <circle cx="31" cy="4" r="2" fill="currentColor" opacity=".52" />
              </svg>
              <button type="button" data-drag-handle="1" title="左滑进入完整桌面" @click="swipeTo('unlocked')">
                完整桌面<svg class="ic" viewBox="0 0 20 20" aria-hidden="true"><path d="M10.4 5.2 5.6 10l4.8 4.8M15.4 5.2 10.6 10l4.8 4.8" /></svg>
              </button>
            </nav>
          </div>
        </div>
      </section>

      <!-- ========== 界面 2：苹果 iOS 液态玻璃原生主屏幕 ========== -->
      <section ref="layerDesktopRef" class="stage-layer layer-desktop" :inert="surface !== 'unlocked'" aria-label="手机主屏幕">
        <header ref="deskTopRef" class="desk-top">
          <div class="desk-top-left">
            <button type="button" class="desk-time-btn" title="查看学园状态" @pointerdown="preparePhonePage('dashboard')" @click="openApp('dashboard')">
              <strong>{{ timeText }}</strong>
            </button>
          </div>

          <button
            type="button"
            class="dynamic-island"
            :class="{ 'is-on': autoStandby }"
            :aria-pressed="autoStandby"
            title="轻点切换自动待机或固定主屏"
            @click="toggleAutoStandby"
          >
            <span :key="countdownKey" class="auto-progress-bar" aria-hidden="true"></span>
            <i class="island-dot" aria-hidden="true"></i>
            <span>{{ autoStandby ? '自动待机' : '已固定' }}</span>
          </button>

          <div class="desk-top-right">
            <span class="phone-sys-icons" aria-hidden="true">
              <svg viewBox="0 0 38 14" width="38" height="14">
                <rect x="0.5" y="9" width="2.4" height="4" rx="0.8" fill="currentColor" opacity="0.92" />
                <rect x="4.2" y="6.8" width="2.4" height="6.2" rx="0.8" fill="currentColor" opacity="0.95" />
                <rect x="7.9" y="4.2" width="2.4" height="8.8" rx="0.8" fill="currentColor" />
                <rect x="11.6" y="1.8" width="2.4" height="11.2" rx="0.8" fill="currentColor" />
                <rect
                  x="18"
                  y="2.2"
                  width="16.5"
                  height="9.6"
                  rx="2.6"
                  fill="none"
                  stroke="currentColor"
                  stroke-width="1.35"
                  opacity="0.92"
                />
                <rect x="19.9" y="4" width="11.6" height="6" rx="1.2" fill="#32f0ff" />
                <rect x="35.4" y="4.8" width="1.7" height="4.4" rx="0.8" fill="currentColor" opacity="0.85" />
              </svg>
            </span>
            <button
              type="button"
              class="desk-lock-icon-btn"
              title="返回锁屏（向右滑或按 Esc）"
              aria-label="返回锁屏"
              @click="handleLockTap"
            >
              <svg class="ic" viewBox="0 0 20 20">
                <rect x="4.5" y="9" width="11" height="8" rx="2" fill="currentColor" fill-opacity="0.16" />
                <path d="M7 9V6.6a3 3 0 1 1 6 0V9" />
              </svg>
            </button>
          </div>
        </header>

        <div ref="homeBodyRef" class="phone-home-body">
          <div class="home-bento-grid">
            <!-- 4×2 液态玻璃学员状态大组件 -->
            <section ref="deskHeroCardRef" class="desk-hero-card" aria-label="学员状态小组件">
              <div class="dh-top">
                <button type="button" class="dh-profile-btn" @pointerdown="preparePhonePage('profile')" @click="openApp('profile')">
                  <span class="dh-rank-crest">{{ shortRank }}</span>
                  <span class="dh-profile-copy">
                    <span class="dh-name-line">
                      <strong>{{ userName }}</strong>
                      <em class="dh-lv">Lv.{{ level }}</em>
                    </span>
                    <small>{{ identitySubtitle }}</small>
                  </span>
                </button>
                <button type="button" class="dh-cp-box" title="查看天海信用点与背包" @pointerdown="preparePhonePage('inventory')" @click="openApp('inventory')">
                  <small>信用点</small>
                  <strong>{{ formattedCredits }}<em>CP</em></strong>
                </button>
              </div>

              <button type="button" class="dh-gauges" title="点击进入详细状态" @pointerdown="preparePhonePage('dashboard')" @click="openApp('dashboard')">
                <div class="dh-gauge-row">
                  <span class="dh-g-label">耐力</span>
                  <span class="dh-g-track">
                    <i
                      class="dh-g-fill is-stamina"
                      :class="{ 'is-zero': staminaPct <= 0 }"
                      :style="{ width: `${staminaPct}%` }"
                    ></i>
                  </span>
                  <span class="dh-g-val">
                    <b>{{ formattedStamina }}</b> / {{ formattedMaxStamina }}
                  </span>
                </div>
                <div class="dh-gauge-row">
                  <span class="dh-g-label">快感</span>
                  <span class="dh-g-track">
                    <i
                      class="dh-g-fill is-pleasure"
                      :class="{ 'is-zero': pleasurePct <= 0 }"
                      :style="{ width: `${pleasurePct}%` }"
                    ></i>
                  </span>
                  <span class="dh-g-val">
                    <b>{{ formattedPleasure }}</b> / {{ formattedMaxPleasure }}
                  </span>
                </div>
              </button>

              <div class="dh-micro-stats">
                <span>
                  <small>堕落度</small><b>{{ corruption }}</b>
                </span>
                <span>
                  <small>潜力</small><b>{{ formattedPotential }}</b>
                </span>
                <span>
                  <small>魅力</small><b>{{ formattedCharm }}</b>
                </span>
                <span>
                  <small>幸运</small><b>{{ formattedLuck }}</b>
                </span>
              </div>
            </section>

            <!-- 2×2 透光蓝宝石液态玻璃后街方卡 -->
            <div ref="deskSquareWidgetRef" class="bento-square-widget">
              <button type="button" class="bsw-main" @pointerdown="preparePhonePage('backstreet')" @click="openApp('backstreet')">
                <span class="bsw-head">
                  <span class="bsw-app-pill">
                    <svg class="ic" viewBox="0 0 24 24">
                      <path
                        d="M4.5 6.2A2.2 2.2 0 0 1 6.7 4h10.6a2.2 2.2 0 0 1 2.2 2.2v7.6a2.2 2.2 0 0 1-2.2 2.2H11l-4.5 3.6V16H6.7a2.2 2.2 0 0 1-2.2-2.2Z"
                        fill="currentColor"
                        fill-opacity="0.2"
                      />
                      <circle cx="9.2" cy="10" r="1.15" fill="currentColor" stroke="none" />
                      <circle cx="12.2" cy="10" r="1.15" fill="currentColor" stroke="none" />
                      <circle cx="15.2" cy="10" r="1.15" fill="currentColor" stroke="none" />
                    </svg>
                    <span>MomoTalk</span>
                  </span>
                  <b v-if="backstreetPreview.count > 0" class="mw-badge">{{ backstreetPreview.count }}</b>
                </span>
                <span class="bsw-sender">
                  <i class="bsw-avatar" aria-hidden="true">{{ backstreetPreview.avatarChar }}</i>
                  <strong>{{ backstreetPreview.sender }}</strong>
                  <small>{{ backstreetPreview.time }}</small>
                </span>
                <span class="bsw-msg">{{ backstreetPreview.text }}</span>
              </button>

              <button type="button" class="bsw-loc-foot" @pointerdown="preparePhonePage('map')" @click="openApp('map')">
                <svg class="ic" viewBox="0 0 20 20">
                  <path d="M10 17.2s5.4-5.9 5.4-9.2a5.4 5.4 0 1 0-10.8 0c0 3.3 5.4 9.2 5.4 9.2Z" />
                  <circle cx="10" cy="8" r="1.9" />
                </svg>
                <span>{{ locationName }}</span>
                <small>{{ coordinate }}</small>
              </button>
            </div>

            <!-- 右侧 2×2 四枚大图标 + 下行 3 枚大图标（共享精确四列网格） -->
            <div class="bento-icon-quad">
              <button
                v-for="(item, idx) in homeQuadItems"
                :key="item.key"
                :ref="el => setTileRef(idx, el)"
                type="button"
                class="app-tile is-home"
                :class="item.tone"
                @pointerdown="preparePhonePage(item.key)"
                @click="openApp(item.key)"
              >
                <span class="app-tile-box">
                  <img
                    v-if="iconUrl(item.key)"
                    class="app-tile-art"
                    :src="iconUrl(item.key)"
                    alt=""
                    draggable="false"
                  />
                </span>
                <span class="app-tile-label">{{ item.label }}</span>
              </button>
            </div>

            <div class="phone-app-row">
              <button
                v-for="(item, idx) in homeRowItems"
                :key="item.key"
                :ref="el => setTileRef(4 + idx, el)"
                type="button"
                class="app-tile is-home"
                :class="item.tone"
                @pointerdown="preparePhonePage(item.key)"
                @click="openApp(item.key)"
              >
                <span class="app-tile-box">
                  <img
                    v-if="iconUrl(item.key)"
                    class="app-tile-art"
                    :src="iconUrl(item.key)"
                    alt=""
                    draggable="false"
                  />
                  <span v-if="item.key === 'settings' && hasScriptUpdate" class="update-dot" aria-hidden="true"></span>
                </span>
                <span class="app-tile-label">{{ item.label }}</span>
              </button>
            </div>
          </div>

          <div class="desk-home-spacer" aria-hidden="true"></div>
        </div>

        <!-- 底部液态玻璃页码胶囊 + 4 图标悬浮 Dock + 手势条 -->
        <footer ref="deskFloatDockWrapRef" class="phone-bottom-chrome">
          <div class="phone-page-dots" aria-label="页面切换指示">
            <button type="button" class="page-dot-lock" title="个人档案" aria-label="个人档案" @pointerdown="loadInfo()" @click="swipeTo('info')">
              <svg class="ic" viewBox="0 0 20 20" aria-hidden="true">
                <path d="M3 3h13l1 2v12H3Z" /><circle cx="8" cy="8" r="1.7" />
                <path d="M5.2 13a3 3 0 0 1 5.6 0m1.8-5h2m-2 3h2" />
              </svg>
            </button>
            <button
              type="button"
              class="page-dot-lock"
              title="返回锁屏页"
              aria-label="返回锁屏页"
              @click="handleLockTap"
            >
              <svg class="ic" viewBox="0 0 20 20">
                <rect x="4.5" y="9" width="11" height="8" rx="2" fill="currentColor" fill-opacity="0.16" />
                <path d="M7 9V6.6a3 3 0 1 1 6 0V9" />
              </svg>
            </button>
            <span class="page-dot-active" aria-current="page" aria-label="完整桌面"></span>
          </div>

          <nav class="phone-float-dock" aria-label="底部常驻应用坞">
            <button
              v-for="item in homeDockItems"
              :key="item.key"
              type="button"
              class="app-tile is-dock"
              :class="item.tone"
              @pointerdown="preparePhonePage(item.key)"
              @click="openApp(item.key)"
            >
              <span class="app-tile-box">
                <img
                  v-if="iconUrl(item.key)"
                  class="app-tile-art"
                  :src="iconUrl(item.key)"
                  alt=""
                  draggable="false"
                />
              </span>
              <span class="app-tile-label">{{ item.label }}</span>
            </button>
          </nav>

          <button
            type="button"
            class="phone-home-bar"
            data-drag-handle="1"
            title="向右滑动或轻点返回锁屏"
            aria-label="返回锁屏"
            @click="handleLockTap"
          >
            <span></span>
          </button>
        </footer>
      </section>
    </div>

    <!-- 纯净观赏恢复按钮 -->
    <button type="button" class="clean-restore-btn" @click="toggleCleanMode">
      <svg class="ic" viewBox="0 0 20 20">
        <path
          d="M3 3l14 14M8.4 8.5a2.3 2.3 0 0 0 3.1 3.1M5.6 5.8C3.5 7.2 2.2 10 2.2 10s3 5.2 7.8 5.2c1.4 0 2.7-.4 3.8-1M9.2 4.9c.3 0 .5-.1.8-.1 4.8 0 7.8 5.2 7.8 5.2a13 13 0 0 1-2.2 2.7"
        />
      </svg>
      <span>显示锁屏界面</span>
    </button>
  </div>
</template>

<script setup lang="ts">
import { computed, defineAsyncComponent, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import type { ShittimAppIconKey, ShittimSubscreenAssets } from '../../../subscreen-assets';
import type { ShittimPersonalInfoActions, ShittimPersonalInfoSnapshot } from '../../../personal-info-bridge';
import type { ShittimPersonalInfoBase } from './ShittimPersonalInfoScreen.vue';
import { loadOnce, preparePhonePage } from './phonePages';
import { createShittimThreeStage, type ShittimThreeStageHandle } from './ShittimThreeStage';

const loadInfo = loadOnce(() => import(/* webpackChunkName: "phone-page-personal-info" */ './ShittimPersonalInfoScreen.vue'));
const ShittimPersonalInfoScreen = defineAsyncComponent(loadInfo);

export type ShittimGlassPreset = 'clear' | 'balanced' | 'readable';

export interface ShittimBackstreetPreview {
  sender: string;
  avatarChar: string;
  text: string;
  time: string;
  count: number;
}

interface DockedScreenProps extends ShittimPersonalInfoBase {
  active: boolean;
  theme: 'aqua' | 'midnight';
  iconStyle: 'glass-tile' | 'academy-badge' | 'prism-card' | 'corner-chip' | 'paper-sticker';
  glassPreset: ShittimGlassPreset;
  motionReduced: boolean;
  customWallpaperSrc?: string;
  defaultWallpaper: boolean;
  assets?: ShittimSubscreenAssets;
  personalInfo?: ShittimPersonalInfoSnapshot;
  personalInfoActions?: ShittimPersonalInfoActions;
  dateText: string;
  corruption: number;
  potential: number;
  backstreetPreview: ShittimBackstreetPreview;
  hasScriptUpdate?: boolean;
}
const props = defineProps<DockedScreenProps>();

const emit = defineEmits<{
  'open-app': [page: ShittimAppIconKey];
  'preview-visible': [visible: boolean];
}>();

interface TileMeta {
  key: ShittimAppIconKey;
  label: string;
  tone: string;
}

const APP_META: Record<ShittimAppIconKey, TileMeta> = {
  dashboard: { key: 'dashboard', label: '状态', tone: 'tone-cyan' },
  quest: { key: 'quest', label: '任务', tone: 'tone-green' },
  relationship: { key: 'relationship', label: '关系', tone: 'tone-pink' },
  backstreet: { key: 'backstreet', label: 'MomoTalk', tone: 'tone-blue' },
  map: { key: 'map', label: '地图', tone: 'tone-teal' },
  shop: { key: 'shop', label: '商店', tone: 'tone-orange' },
  cg: { key: 'cg', label: '相册', tone: 'tone-rose' },
  profile: { key: 'profile', label: '档案', tone: 'tone-blue' },
  skills: { key: 'skills', label: '技能', tone: 'tone-violet' },
  inventory: { key: 'inventory', label: '背包', tone: 'tone-amber' },
  settings: { key: 'settings', label: '设置', tone: 'tone-slate' },
};

const lockQuickItems = (['dashboard', 'quest', 'relationship', 'map', 'profile', 'inventory'] as const).map(
  k => APP_META[k],
);
const homeQuadItems = (['relationship', 'profile', 'skills', 'inventory'] as const).map(k => APP_META[k]);
const homeRowItems = (['shop', 'cg', 'settings'] as const).map(k => APP_META[k]);
const homeDockItems = (['dashboard', 'quest', 'backstreet', 'map'] as const).map(k => APP_META[k]);

const AUTO_STANDBY_STORAGE_KEY = 'fatria-shittim-auto-standby-v1';
const AUTO_STANDBY_DELAY_MS = 2500;

function readAutoStandbyPref(): boolean {
  try {
    const raw = window.localStorage?.getItem(AUTO_STANDBY_STORAGE_KEY);
    if (raw === '0') return false;
  } catch {
    // Ignore storage read failures.
  }
  return true;
}

const paneRef = ref<HTMLElement | null>(null);
const backgroundRef = ref<HTMLElement | null>(null);
const videoRef = ref<HTMLVideoElement | null>(null);
const infoVeilRef = ref<HTMLElement | null>(null);
const infoScreenRef = ref<InstanceType<typeof ShittimPersonalInfoScreen>>();
const threeCanvasRef = ref<HTMLCanvasElement | null>(null);
const swipeStageRef = ref<HTMLElement | null>(null);
const layerInfoRef = ref<HTMLElement | null>(null);
const layerLockedRef = ref<HTMLElement | null>(null);
const layerDesktopRef = ref<HTMLElement | null>(null);
const lockHudTopRef = ref<HTMLElement | null>(null);
const lockDockWrapRef = ref<HTMLElement | null>(null);
const edgeSwipeCueRef = ref<HTMLElement | null>(null);
const leftEdgeCueRef = ref<HTMLElement | null>(null);
const homeBodyRef = ref<HTMLElement | null>(null);
const deskTopRef = ref<HTMLElement | null>(null);
const deskHeroCardRef = ref<HTMLElement | null>(null);
const deskSquareWidgetRef = ref<HTMLElement | null>(null);
const deskFloatDockWrapRef = ref<HTMLElement | null>(null);
const deskTileNodes: Array<HTMLElement | null> = Array.from({ length: 7 }, () => null);

function setTileRef(index: number, el: unknown) {
  deskTileNodes[index] = el instanceof HTMLElement ? el : null;
}

type Surface = 'info' | 'locked' | 'unlocked';
const surface = ref<Surface>('locked');
const infoReady = ref(false);
const infoOnStage = ref(false);
const homeActive = ref(false);
type InfoSnapshot = ShittimPersonalInfoBase &
  Pick<DockedScreenProps, 'theme' | 'dateText' | 'glassPreset' | 'personalInfo' | 'personalInfoActions'>;
const infoSnapshot = computed<InfoSnapshot>(previous => {
  if (previous && !(homeActive.value && (infoOnStage.value || surface.value === 'info'))) return previous;
  const { timeText, userName, level, rank, credits, identitySubtitle, locationName, coordinate, stamina,
    maxStamina, pleasure, maxPleasure, charm, luck, baseAttributes, experience,
    theme, dateText, glassPreset, personalInfo, personalInfoActions } = props;
  return { timeText, userName, level, rank, credits, identitySubtitle, locationName, coordinate, stamina,
    maxStamina, pleasure, maxPleasure, charm, luck, baseAttributes, experience,
    theme, dateText, glassPreset, personalInfo, personalInfoActions };
});
watch(() => homeActive.value && surface.value !== 'info', visible => emit('preview-visible', visible));
let infoLoad: Promise<void> | undefined;
let requestedSurface: Surface = 'locked';

function prepareInfo() {
  if (infoReady.value) return;
  return infoLoad ??= loadInfo().then(() => {
    infoReady.value = true;
    stageDirty = true;
    wakeFrame();
  }).finally(() => { infoLoad = undefined; });
}

const pagePosition = { info: -1, locked: 0, unlocked: 1 } as const;
const hasInfoAlert = computed(() => (props.personalInfo?.turnUpdateCount ?? 0) > 0 || (props.personalInfo?.hero.unspentPoints ?? 0) > 0);
const cleanMode = ref(false);
const userPaused = ref(false);
const autoStandby = ref(readAutoStandbyPref());
const countdownActive = ref(false);
const countdownKey = ref(0);

const timeParts = computed<[string, string]>(() => {
  const parts = String(props.timeText || '09:05').split(':');
  return [parts[0]?.padStart(2, '0') || '09', (parts[1] || '05').slice(0, 2).padStart(2, '0')];
});

const shortRank = computed(() => {
  const raw = String(props.rank || '').trim();
  const match = raw.match(/(SS|EX|SIN|[SABCD])/i);
  if (match) return match[1].toUpperCase();
  return raw ? raw.slice(0, 1) : '-';
});

const formattedCredits = computed(() => Math.round(Number(props.credits) || 0).toLocaleString('zh-CN'));
const formattedStamina = computed(() => Math.round(Number(props.stamina) || 0));
const formattedMaxStamina = computed(() => Math.max(1, Math.round(Number(props.maxStamina) || 1)));
const formattedPleasure = computed(() => Math.round(Number(props.pleasure) || 0));
const formattedMaxPleasure = computed(() => Math.max(1, Math.round(Number(props.maxPleasure) || 1)));
const staminaPct = computed(() => {
  const max = Math.max(1, Number(props.maxStamina) || 1);
  return Math.max(0, Math.min(100, (Math.max(0, Number(props.stamina) || 0) / max) * 100));
});
const pleasurePct = computed(() => {
  const max = Math.max(1, Number(props.maxPleasure) || 1);
  return Math.max(0, Math.min(100, (Math.max(0, Number(props.pleasure) || 0) / max) * 100));
});

function formatCompactNum(val: number): string {
  const n = Number(val);
  if (!Number.isFinite(n)) return '0';
  return Number.isInteger(n) ? String(n) : n.toFixed(1).replace(/\.0$/, '');
}

const formattedPotential = computed(() => formatCompactNum(props.potential));
const formattedCharm = computed(() => formatCompactNum(props.charm));
const formattedLuck = computed(() => formatCompactNum(props.luck));

const backstreetLine = computed(() => {
  const { sender, text } = props.backstreetPreview;
  return sender ? `${sender}：${text}` : text;
});

function iconUrl(key: ShittimAppIconKey): string {
  return props.assets?.icons?.[key] || '';
}

const spring = {
  p: 0,
  target: 0,
  vel: 0,
  dragging: false,
  stiffness: 275,
  damping: 28,
  burstFired: false,
};

let pointerInside = false;
let standbyTimer: number | null = null;
let suppressClickUntil = 0;
let rafId: number | null = null;
let lastFrameTime = performance.now();
let threeStage: ShittimThreeStageHandle | null = null;
let paneResizeObserver: ResizeObserver | null = null;
let destroyed = false;
let inViewport = false;
let paneWidth = 480;
let stageDirty = true;
let lastStagePosition = NaN;
let visibilityObserver: IntersectionObserver | null = null;
let threeRequested = false;

let targetGlintDeg = 138;
let currentGlintDeg = 138;
let targetSpotX = 24;
let currentSpotX = 24;
let targetSpotY = 18;
let currentSpotY = 18;
let targetTiltX = 0;
let targetTiltY = 0;
let currentTiltX = 0;
let currentTiltY = 0;

function clamp(v: number, lo: number, hi: number): number {
  return Math.max(lo, Math.min(hi, v));
}

function remap(v: number, a: number, b: number): number {
  return clamp((v - a) / (b - a), 0, 1);
}

function easeOutCubic(t: number): number {
  return 1 - Math.pow(1 - t, 3);
}

function getOwnerWin(): Window {
  return paneRef.value?.ownerDocument?.defaultView ?? window;
}

function homeVisible(): boolean {
  return !destroyed && inViewport && props.active && !paneRef.value?.ownerDocument.hidden;
}

function isEnginePaused(): boolean {
  return !homeVisible() || userPaused.value;
}

function syncMediaPlayback() {
  const video = videoRef.value;
  if (!video) return;
  const src = props.defaultWallpaper && props.assets?.videoUrl;
  if (!src || isEnginePaused()) {
    if (!video.paused) video.pause();
  } else {
    if (video.getAttribute('src') !== src) video.src = src;
    const playPromise = video.play();
    if (playPromise && typeof playPromise.catch === 'function') playPromise.catch(() => {});
  }
}

function syncWallpaper() {
  syncMediaPlayback();
  const url = props.assets?.threeRuntimeUrl;
  if (!threeRequested && props.defaultWallpaper && !isEnginePaused() && url && threeCanvasRef.value && paneRef.value) {
    threeRequested = true;
    void createShittimThreeStage(threeCanvasRef.value, paneRef.value, url).then(stage => {
      if (destroyed) { stage?.destroy(); return; }
      threeStage = stage;
      stage?.setTheme(props.theme === 'midnight');
      if (stage) wakeFrame();
    });
  }
}

function wakeFrame() {
  if (rafId !== null || !homeVisible()) return;
  const win = getOwnerWin();
  lastFrameTime = win.performance.now();
  rafId = win.requestAnimationFrame(tick);
}

function syncActivity() {
  const wasActive = homeActive.value;
  homeActive.value = homeVisible();
  if (!homeActive.value) {
    requestedSurface = surface.value;
    if (rafId !== null) getOwnerWin().cancelAnimationFrame(rafId);
    rafId = null;
    syncMediaPlayback();
    clearStandbyCountdown();
    return;
  }

  syncWallpaper();
  if (!wasActive) {
    threeStage?.resize();
    if (surface.value === 'unlocked' && !pointerInside) scheduleStandbyCountdown();
  }
  wakeFrame();
}

function clearStandbyCountdown() {
  if (standbyTimer !== null) {
    getOwnerWin().clearTimeout(standbyTimer);
    standbyTimer = null;
  }
  countdownActive.value = false;
}

function scheduleStandbyCountdown() {
  clearStandbyCountdown();
  if (!autoStandby.value || !homeActive.value || surface.value !== 'unlocked' || pointerInside) return;
  countdownKey.value += 1;
  countdownActive.value = true;
  standbyTimer = getOwnerWin().setTimeout(() => {
    standbyTimer = null;
    countdownActive.value = false;
    if (autoStandby.value && props.active && surface.value === 'unlocked' && !pointerInside) {
      swipeTo('locked', -0.9);
    }
  }, AUTO_STANDBY_DELAY_MS);
}

async function swipeTo(target: Surface, impulse?: number) {
  requestedSurface = target;
  if (target === 'info' && !infoReady.value) {
    await prepareInfo();
    if (requestedSurface !== target || !homeVisible()) return;
  }
  clearStandbyCountdown();
  stageDirty = true;
  wakeFrame();
  surface.value = target;
  spring.target = pagePosition[target];
  spring.burstFired = false;
  if (target !== 'locked') cleanMode.value = false;

  if (impulse !== undefined) spring.vel += impulse;
  else if (target === 'info' && spring.p > -0.25) spring.vel = Math.min(spring.vel, -1.45);
  else if (target === 'unlocked' && spring.p < 0.25) spring.vel = Math.max(spring.vel, 1.45);
  else if (target === 'locked' && Math.abs(spring.p) > 0.75) {
    spring.vel = spring.p > 0 ? Math.min(spring.vel, -1.35) : Math.max(spring.vel, 1.35);
  }
  if (target === 'unlocked' && !pointerInside) scheduleStandbyCountdown();
}

function approach(value: number, target: number, rate: number) {
  return Math.abs(target - value) < 0.001 ? target : value + (target - value) * rate;
}

function applyGlassOptics(p: number, vel: number) {
  const swipeTilt = (p - 0.5) * 16 + clamp(vel * 4.5, -18, 18);
  const desiredDeg = clamp(targetGlintDeg + swipeTilt, 96, 178);
  const glint = approach(currentGlintDeg, desiredDeg, 0.16);
  const spotX = approach(currentSpotX, targetSpotX, 0.14);
  const spotY = approach(currentSpotY, targetSpotY, 0.14);
  const pane = paneRef.value!;
  if (glint.toFixed(1) !== currentGlintDeg.toFixed(1)) pane.style.setProperty('--glint-deg', glint.toFixed(1) + 'deg');
  if (spotX.toFixed(1) !== currentSpotX.toFixed(1)) pane.style.setProperty('--spot-x', spotX.toFixed(1) + '%');
  if (spotY.toFixed(1) !== currentSpotY.toFixed(1)) pane.style.setProperty('--spot-y', spotY.toFixed(1) + '%');
  currentGlintDeg = glint;
  currentSpotX = spotX;
  currentSpotY = spotY;
  currentTiltX = approach(currentTiltX, targetTiltX, 0.14);
  currentTiltY = approach(currentTiltY, targetTiltY, 0.14);
  return glint !== desiredDeg || spotX !== targetSpotX || spotY !== targetSpotY ||
    currentTiltX !== targetTiltX || currentTiltY !== targetTiltY;
}

function applyStageTransforms(p: number, tiltOnly = false) {
  const pane = paneRef.value;
  const stage = swipeStageRef.value;
  const layerInfo = layerInfoRef.value;
  const veil = infoVeilRef.value;
  const layerLocked = layerLockedRef.value;
  const layerDesktop = layerDesktopRef.value;
  const lockHudTop = lockHudTopRef.value;
  const lockDockWrap = lockDockWrapRef.value;
  const edgeSwipeCue = edgeSwipeCueRef.value;
  const leftEdgeCue = leftEdgeCueRef.value;
  const deskTop = deskTopRef.value;
  const deskHeroCard = deskHeroCardRef.value;
  const deskSquareWidget = deskSquareWidgetRef.value;
  const deskFloatDockWrap = deskFloatDockWrapRef.value;
  if (
    !pane ||
    !stage ||
    !layerInfo ||
    !veil ||
    !layerLocked ||
    !layerDesktop ||
    !lockHudTop ||
    !lockDockWrap ||
    !edgeSwipeCue ||
    !leftEdgeCue ||
    !deskTop ||
    !deskHeroCard ||
    !deskSquareWidget ||
    !deskFloatDockWrap
  ) {
    return;
  }

  const cp = clamp(p, -1.14, 1.14);
  const w = paneWidth;
  const settledInfo = !spring.dragging && Math.abs(cp + 1) < 0.0008;
  const settledLocked = !spring.dragging && Math.abs(cp) < 0.0008;
  const settledUnlocked = !spring.dragging && Math.abs(cp - 1) < 0.0008;
  const isAnimating = !settledInfo && !settledLocked && !settledUnlocked;
  const tiltWeight =
    p > 0.98 && !spring.dragging && surface.value === 'unlocked' && !props.motionReduced ? remap(p, 0.98, 1) : 0;
  const tiltX = currentTiltX * tiltWeight;
  const tiltY = currentTiltY * tiltWeight;
  const tilt =
    Math.max(Math.abs(tiltX), Math.abs(tiltY)) >= 0.005
      ? `perspective(900px) rotateX(${tiltX.toFixed(2)}deg) rotateY(${tiltY.toFixed(2)}deg)`
      : '';

  if (tiltOnly) {
    deskHeroCard.style.transform = deskSquareWidget.style.transform = tilt;
    return;
  }

  infoOnStage.value = cp < -0.03;
  stage.classList.toggle('is-animating', isAnimating);

  const videoShift = clamp(-cp, -1, 1) * 12;
  backgroundRef.value?.style.setProperty('--video-shift', videoShift.toFixed(2) + 'px');
  const infoT = easeOutCubic(clamp(-cp, 0, 1));
  veil.style.opacity = String(infoT);
  veil.style.visibility = infoT > 0 ? 'visible' : 'hidden';
  layerInfo.style.visibility = cp < -0.03 ? 'visible' : 'hidden';
  if (settledInfo) {
    layerInfo.style.opacity = '';
    layerInfo.style.transform = '';
  } else {
    const infoIn = easeOutCubic(remap(-cp, 0.08, 0.88));
    const overLeft = cp < -1 ? (-cp - 1) * 32 : 0;
    layerInfo.style.opacity = String(infoIn);
    layerInfo.style.transform = `translate3d(${(-(1 - infoIn) * w * 0.88 + overLeft).toFixed(1)}px, 0, ${(-(1 - infoIn) * 38).toFixed(1)}px) rotateY(${((1 - infoIn) * 12).toFixed(2)}deg)`;
  }

  const absP = Math.abs(cp);
  if (settledLocked) {
    if (!cleanMode.value) {
      lockHudTop.style.opacity = '';
      lockHudTop.style.transform = '';
      lockDockWrap.style.opacity = '';
      lockDockWrap.style.transform = '';
      edgeSwipeCue.style.opacity = '';
      edgeSwipeCue.style.transform = '';
      leftEdgeCue.style.opacity = '';
      leftEdgeCue.style.transform = '';
    }
  } else {
    const dir = cp >= 0 ? -1 : 1;
    const lockTopT = easeOutCubic(remap(absP, 0, 0.56));
    const lockDockT = easeOutCubic(remap(absP, 0, 0.66));

    if (!cleanMode.value) {
      lockHudTop.style.opacity = String(clamp(1 - lockTopT * 1.15, 0, 1));
      lockHudTop.style.transform = `translate3d(${(dir * lockTopT * 78).toFixed(1)}px, ${(-lockTopT * 10).toFixed(1)}px, ${(-lockTopT * 26).toFixed(1)}px) rotateY(${(-dir * lockTopT * 7).toFixed(2)}deg)`;

      lockDockWrap.style.opacity = String(clamp(1 - lockDockT * 1.12, 0, 1));
      lockDockWrap.style.transform = `translate3d(${(dir * lockDockT * w * 0.92).toFixed(1)}px, 0, ${(-lockDockT * 42).toFixed(1)}px) rotateY(${(-dir * lockDockT * 15).toFixed(2)}deg)`;

      const cueOp = String(1 - remap(absP, 0, 0.24));
      const cueTransform = `translate3d(${(-cp * 48).toFixed(1)}px, -50%, 0)`;
      edgeSwipeCue.style.opacity = leftEdgeCue.style.opacity = cueOp;
      edgeSwipeCue.style.transform = leftEdgeCue.style.transform = cueTransform;
    }
  }

  layerLocked.style.visibility = absP > 0.96 ? 'hidden' : 'visible';
  layerLocked.classList.toggle('is-offstage', absP > 0.96);

  if (settledUnlocked) {
    deskTop.style.opacity = '';
    deskTop.style.transform = '';
    deskHeroCard.style.opacity = '';
    deskHeroCard.style.transform = tilt;
    deskSquareWidget.style.opacity = '';
    deskSquareWidget.style.transform = tilt;
    deskFloatDockWrap.style.opacity = '';
    deskFloatDockWrap.style.transform = '';
    for (let i = 0; i < deskTileNodes.length; i++) {
      const node = deskTileNodes[i];
      if (node && (node.style.transform || node.style.opacity)) {
        node.style.opacity = '';
        node.style.transform = '';
      }
    }
  } else {
    const overRight = cp > 1 ? -(cp - 1) * 34 : 0;
    const topIn = easeOutCubic(remap(cp, 0.16, 0.84));
    const heroIn = easeOutCubic(remap(cp, 0.08, 0.8));
    const bentoIn = easeOutCubic(remap(cp, 0.14, 0.86));
    const dockIn = easeOutCubic(remap(cp, 0.14, 0.88));

    deskTop.style.opacity = String(topIn);
    deskTop.style.transform = `translate3d(${((1 - topIn) * 60 + overRight * 0.25).toFixed(1)}px, 0, 0)`;

    deskHeroCard.style.opacity = String(heroIn);
    deskHeroCard.style.transform = `translate3d(${((1 - heroIn) * w * 0.86 + overRight * 0.5).toFixed(1)}px, 0, ${(-(1 - heroIn) * 44).toFixed(1)}px) rotateY(${(-(1 - heroIn) * 14).toFixed(2)}deg) ${tilt}`;

    deskSquareWidget.style.opacity = String(bentoIn);
    deskSquareWidget.style.transform = `translate3d(${((1 - bentoIn) * w * 0.92 + overRight * 0.62).toFixed(1)}px, 0, ${(-(1 - bentoIn) * 36).toFixed(1)}px) rotateY(${(-(1 - bentoIn) * 12).toFixed(2)}deg) ${tilt}`;

    deskFloatDockWrap.style.opacity = String(dockIn);
    deskFloatDockWrap.style.transform = `translate3d(${((1 - dockIn) * w * 0.8 + overRight).toFixed(1)}px, ${((1 - dockIn) * 14).toFixed(1)}px, ${(-(1 - dockIn) * 28).toFixed(1)}px) rotateY(${(-(1 - dockIn) * 9).toFixed(2)}deg)`;

    for (let i = 0; i < deskTileNodes.length; i++) {
      const node = deskTileNodes[i];
      if (!node) continue;
      const col = i < 4 ? (i % 2) + 2 : i - 4;
      const row = i < 4 ? Math.floor(i / 2) : 2;
      const start = 0.18 + col * 0.05 + row * 0.055;
      const t = easeOutCubic(remap(cp, start, Math.min(1, start + 0.42)));
      node.style.opacity = String(t);
      node.style.transform = `translate3d(${((1 - t) * 76 + overRight * 0.6).toFixed(1)}px, ${((1 - t) * 10).toFixed(1)}px, ${(-(1 - t) * 24).toFixed(1)}px) scale(${(0.84 + t * 0.16).toFixed(3)})`;
    }
  }

  layerDesktop.style.visibility = cp < 0.03 ? 'hidden' : 'visible';
  layerDesktop.classList.toggle('is-offstage', cp < 0.03);
  layerDesktop.setAttribute('aria-hidden', String(cp < 0.5));
}

function tick(now: number) {
  rafId = null;
  if (!homeVisible()) return;
  const realDt = Math.min(0.25, Math.max(0.001, (now - lastFrameTime) / 1000));
  lastFrameTime = now;

  if (!spring.dragging) {
    const steps = Math.max(1, Math.ceil(realDt / 0.012));
    const stepDt = realDt / steps;
    for (let s = 0; s < steps; s++) {
      const dist = spring.target - spring.p;
      if (Math.abs(dist) > 0.0006 || Math.abs(spring.vel) > 0.0008) {
        const accel = dist * spring.stiffness - spring.vel * spring.damping;
        spring.vel += accel * stepDt;
        spring.p += spring.vel * stepDt;
        if (!spring.burstFired && ((spring.target === 1 && spring.p >= 0.62) || (spring.target === -1 && spring.p <= -0.62))) {
          spring.burstFired = true;
          threeStage?.triggerUnlockBurst();
        }
      } else {
        spring.p = spring.target;
        spring.vel = 0;
        break;
      }
    }
  }

  const p = infoReady.value ? spring.p : Math.max(0, spring.p);
  const previousTiltX = currentTiltX;
  const previousTiltY = currentTiltY;
  const opticsMoving = applyGlassOptics(clamp(p, -1, 1), spring.vel);
  if (stageDirty || lastStagePosition !== p) {
    applyStageTransforms(p);
    lastStagePosition = p;
    stageDirty = false;
  } else if (p === 1 && !spring.dragging && !props.motionReduced &&
    (previousTiltX !== currentTiltX || previousTiltY !== currentTiltY)) {
    applyStageTransforms(p, true);
  }

  const animateWallpaper = threeStage && props.defaultWallpaper && !userPaused.value;
  if (animateWallpaper) threeStage!.update(Math.min(0.05, realDt), clamp(p, -1, 1), spring.vel);
  if (animateWallpaper || opticsMoving || (!spring.dragging && (spring.p !== spring.target || spring.vel !== 0))) {
    rafId = getOwnerWin().requestAnimationFrame(tick);
  }
}

function openApp(page: ShittimAppIconKey) {
  if (performance.now() < suppressClickUntil) return;
  clearStandbyCountdown();
  emit('open-app', page);
}

function handleLockTap() {
  if (performance.now() < suppressClickUntil) return;
  swipeTo('locked');
}

function toggleCleanMode() {
  if (surface.value !== 'locked') return;
  cleanMode.value = !cleanMode.value;
  stageDirty = true;
  wakeFrame();
}

function toggleUserVideoPause() {
  userPaused.value = !userPaused.value;
  syncActivity();
}

function toggleAutoStandby() {
  autoStandby.value = !autoStandby.value;
  try {
    window.localStorage?.setItem(AUTO_STANDBY_STORAGE_KEY, autoStandby.value ? '1' : '0');
  } catch {
    // Ignore storage write errors.
  }
  if (!autoStandby.value) clearStandbyCountdown();
  else if (!pointerInside) scheduleStandbyCountdown();
}

function handleWaterTap(event: MouseEvent) {
  if (performance.now() < suppressClickUntil) return;
  const target = event.target as HTMLElement | null;
  if (target?.closest('button')) return;
  if (surface.value !== 'locked' || !paneRef.value) return;
  const rect = paneRef.value.getBoundingClientRect();
  const nx = clamp((event.clientX - rect.left) / Math.max(1, rect.width), 0.05, 0.95);
  const ny = clamp((event.clientY - rect.top) / Math.max(1, rect.height), 0.1, 0.9);
  threeStage?.spawnRipple(nx, ny);
}

function handlePanePointerEnter() {
  pointerInside = true;
  clearStandbyCountdown();
}

function handlePanePointerLeave() {
  pointerInside = false;
  targetGlintDeg = 138;
  targetSpotX = 24;
  targetSpotY = 18;
  targetTiltX = 0;
  targetTiltY = 0;
  threeStage?.setPointer(0, 0, false);
  wakeFrame();
  if (props.active && surface.value === 'unlocked') {
    scheduleStandbyCountdown();
  }
}

let cleanupGestures: (() => void) | null = null;

function bindGestures() {
  const stage = swipeStageRef.value;
  const pane = paneRef.value;
  if (!stage || !pane) return;
  const ownerWin = getOwnerWin();
  const ownerDoc = pane.ownerDocument;

  let dragActive = false;
  let lockedAxis: 'x' | 'y' | null = null;
  let pointerId: number | null = null;
  let startX = 0;
  let startY = 0;
  let startP = 0;
  let lastX = 0;
  let lastT = 0;
  let dragVel = 0;
  let wheelLockUntil = 0;

  const onPointerDown = (e: PointerEvent) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    if (!props.active || cleanMode.value || dragActive) return;
    suppressClickUntil = 0;
    const interactive = (e.target as HTMLElement | null)?.closest('button, a, input');
    if (surface.value !== 'info' && interactive && !interactive.hasAttribute('data-drag-handle')) return;

    dragActive = true;
    lockedAxis = null;
    pointerId = e.pointerId;
    startX = e.clientX;
    startY = e.clientY;
    lastX = e.clientX;
    lastT = performance.now();
    startP = spring.p;
    dragVel = 0;
  };

  const onPointerMove = (e: PointerEvent) => {
    if ((e.pointerType === 'mouse' || e.pointerType === 'pen') && pointerInside && props.active) {
      const rect = pane.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        const pointerX = (e.clientX - rect.left) / rect.width;
        const pointerY = (e.clientY - rect.top) / rect.height;
        threeStage?.setPointer(pointerX, pointerY, true);
        const nx = clamp(pointerX, 0, 1);
        const ny = clamp(pointerY, 0, 1);
        targetGlintDeg = 114 + nx * 44 + (ny - 0.5) * 14;
        targetSpotX = 12 + nx * 76;
        targetSpotY = 8 + ny * 62;
        targetTiltX = (1 - ny * 2) * 2.2;
        targetTiltY = (nx * 2 - 1) * 2.2;
        wakeFrame();
      }
    }
    if (!dragActive || e.pointerId !== pointerId) return;

    const dx = e.clientX - startX;
    const dy = e.clientY - startY;

    if (!lockedAxis) {
      const fromInfo = startP < -0.5 || surface.value === 'info';
      if (Math.hypot(dx, dy) < (fromInfo ? 10 : 8)) return;
      if (Math.abs(dx) >= Math.abs(dy) * (fromInfo ? 1.05 : 0.85)) {
        lockedAxis = 'x';
        spring.dragging = true;
        stageDirty = true;
        spring.burstFired = false;
        stage.classList.add('is-dragging');
        clearStandbyCountdown();
      } else {
        lockedAxis = 'y';
        dragActive = false;
        return;
      }
    }

    const now = performance.now();
    const dt = Math.max(1, now - lastT) / 1000;
    const swipeSpan = Math.max(240, paneWidth * 0.7);
    const rawP = startP - dx / swipeSpan;

    const low = startP > 0.5 ? 0 : -1;
    const high = startP < -0.5 ? 0 : 1;
    const bounded = clamp(rawP, low, high);
    const nextP = bounded + clamp((rawP - bounded) * 0.24, -0.14, 0.14);

    const instVel = -(e.clientX - lastX) / swipeSpan / dt;
    dragVel = dragVel * 0.55 + instVel * 0.45;
    if (nextP < 0 && !infoReady.value) void prepareInfo();
    spring.p = nextP;
    wakeFrame();
    spring.vel = clamp(dragVel, -7, 7);

    lastX = e.clientX;
    lastT = now;
  };

  const endDrag = (e?: PointerEvent) => {
    if (!dragActive || (e && e.pointerId !== pointerId)) return;
    dragActive = false;
    pointerId = null;
    if (lockedAxis !== 'x') return;
    lockedAxis = null;
    spring.dragging = false;
    stage.classList.remove('is-dragging');
    suppressClickUntil = performance.now() + 260;

    let target: Surface = 'locked';
    if (startP < -0.5) {
      target = spring.p >= -0.78 || dragVel >= 0.85 ? 'locked' : 'info';
    } else if (startP > 0.5) {
      target = spring.p <= 0.78 || dragVel <= -0.85 ? 'locked' : 'unlocked';
    } else if (spring.p <= -0.22 || dragVel <= -0.85) {
      target = 'info';
    } else if (spring.p >= 0.22 || dragVel >= 0.85) {
      target = 'unlocked';
    }

    swipeTo(target, clamp(dragVel * 0.32, -2.6, 2.6));
  };

  const onWheel = (e: WheelEvent) => {
    if (!props.active || cleanMode.value) return;
    const x = Math.abs(e.deltaX);
    const y = Math.abs(e.deltaY);
    const dominant = x > y ? e.deltaX : e.deltaY;
    let target: Surface;
    let impulse: number;
    if (surface.value === 'info') {
      if (x <= y * 1.15) {
        e.stopPropagation();
        if (y) infoScreenRef.value?.scrollFeedFromWheel(e);
        return;
      }
      if (e.deltaX <= 16) return;
      target = 'locked';
      impulse = 1.55;
    } else if (surface.value === 'locked') {
      if (Math.abs(dominant) <= 14 || (x > y && x <= y * 1.15)) return;
      target = dominant < 0 ? 'info' : 'unlocked';
      impulse = dominant < 0 ? -1.55 : 1.55;
    } else {
      if (dominant >= -14 || (homeBodyRef.value?.scrollTop ?? 0) > 2) return;
      target = 'locked';
      impulse = -1.45;
    }

    const now = performance.now();
    e.preventDefault();
    if (now < wheelLockUntil) return;
    wheelLockUntil = now + 520;
    swipeTo(target, impulse);
  };

  const onKeyDown = (e: KeyboardEvent) => {
    if (!props.active || e.defaultPrevented || e.repeat) return;
    const path = e.composedPath();
    const infoLayer = layerInfoRef.value;
    if (!pointerInside && !(surface.value === 'info' && infoLayer && path.includes(infoLayer))) return;
    const tag = (path[0] as HTMLElement | undefined)?.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
    if (e.key === 'Escape' && surface.value === 'info' && infoScreenRef.value?.dismissSkillDetail()) {
      e.preventDefault();
      e.stopPropagation();
      return;
    }
    let target: Surface;
    if (e.key === 'Escape' && surface.value !== 'locked') target = 'locked';
    else if (e.key === 'ArrowRight' && surface.value !== 'info') target = surface.value === 'locked' ? 'info' : 'locked';
    else if (e.key === 'ArrowLeft' && surface.value !== 'unlocked') target = surface.value === 'locked' ? 'unlocked' : 'locked';
    else return;
    e.preventDefault();
    swipeTo(target);
  };

  // A swipe can start on a widget action and release over a navigation button.
  const suppressDragClick = (event: MouseEvent) => {
    if (event.detail && performance.now() < suppressClickUntil) {
      event.preventDefault();
      event.stopPropagation();
    }
  };
  const onVisibilityChange = syncActivity;

  stage.addEventListener('pointerdown', onPointerDown);
  stage.addEventListener('click', suppressDragClick, true);
  stage.addEventListener('wheel', onWheel, { passive: false });
  ownerWin.addEventListener('pointermove', onPointerMove);
  ownerWin.addEventListener('pointerup', endDrag);
  ownerWin.addEventListener('pointercancel', endDrag);
  ownerWin.addEventListener('keydown', onKeyDown);
  ownerDoc.addEventListener('visibilitychange', onVisibilityChange);

  cleanupGestures = () => {
    stage.removeEventListener('pointerdown', onPointerDown);
    stage.removeEventListener('click', suppressDragClick, true);
    stage.removeEventListener('wheel', onWheel);
    ownerWin.removeEventListener('pointermove', onPointerMove);
    ownerWin.removeEventListener('pointerup', endDrag);
    ownerWin.removeEventListener('pointercancel', endDrag);
    ownerWin.removeEventListener('keydown', onKeyDown);
    ownerDoc.removeEventListener('visibilitychange', onVisibilityChange);
  };
}

watch(
  () => [props.active, props.defaultWallpaper, props.assets?.videoUrl, props.assets?.threeRuntimeUrl, videoRef.value, props.motionReduced],
  () => {
    if (!props.active) handlePanePointerLeave();
    stageDirty = true;
    syncActivity();
  },
  { flush: 'post' },
);

watch(
  () => props.theme,
  theme => {
    threeStage?.setTheme(theme === 'midnight');
  },
);

onMounted(() => {
  const pane = paneRef.value;
  if (pane) {
    const syncWidth = () => {
      paneWidth = pane.clientWidth || 480;
      pane.style.setProperty('--pane-w', `${Math.max(320, Math.round(paneWidth))}px`);
      stageDirty = true;
      wakeFrame();
    };
    syncWidth();
    paneResizeObserver = new ResizeObserver(syncWidth);
    paneResizeObserver.observe(pane);
    visibilityObserver = new IntersectionObserver(([entry]) => {
      inViewport = entry.isIntersecting && entry.intersectionRatio > 0;
      syncActivity();
    });
    visibilityObserver.observe(pane);
  }

  bindGestures();
  applyStageTransforms(spring.p);
});

onBeforeUnmount(() => {
  destroyed = true;
  visibilityObserver?.disconnect();
  clearStandbyCountdown();
  if (rafId !== null) {
    getOwnerWin().cancelAnimationFrame(rafId);
    rafId = null;
  }
  cleanupGestures?.();
  cleanupGestures = null;
  paneResizeObserver?.disconnect();
  paneResizeObserver = null;
  threeStage?.destroy();
  threeStage = null;
});
</script>

<style scoped>
.shittim-pane[data-active='false'] :deep(*),
.stage-layer.is-offstage :deep(*),
.shittim-pane[data-active='false'] :deep(*)::before,
.stage-layer.is-offstage :deep(*)::before,
.shittim-pane[data-active='false'] :deep(*)::after,
.stage-layer.is-offstage :deep(*)::after {
  animation-play-state: paused !important;
}

.shittim-pane {
  --sk-blue: #087dff;
  --sk-cobalt: #1436a8;
  --sk-cyan: #24e2f8;
  --sk-red: #f03659;
  --sk-ease: cubic-bezier(0.16, 1, 0.3, 1);
  --sk-display: 'Bahnschrift', 'DIN Alternate', 'HarmonyOS Sans SC', 'Microsoft YaHei UI', sans-serif;
  --sk-body: 'MiSans', 'HarmonyOS Sans SC', 'Microsoft YaHei UI', sans-serif;
  --sk-mono: 'Cascadia Code', 'Consolas', monospace;
  --pane-w: 480px;
  --video-pos-y: 46%;
  --auto-delay: 2500ms;

  --glint-deg: 138deg;
  --spot-x: 24%;
  --spot-y: 18%;
  --lg-card-top: rgba(255, 255, 255, 0.22);
  --lg-card-mid: rgba(236, 248, 255, 0.1);
  --lg-card-bot: rgba(214, 240, 255, 0.16);
  --lg-card-blur: 8px;
  --lg-card-sat: 146%;
  --lg-tray-bg: rgba(255, 255, 255, 0.28);
  --lg-bs-top: rgba(244, 251, 255, 0.78);
  --lg-bs-mid: rgba(220, 243, 255, 0.68);
  --lg-bs-bot: rgba(232, 246, 255, 0.74);
  --lg-bs-blur: 10px;
  --lg-tile-haze: 0.11;
  --lg-tile-tint: 13%;
  --lg-tile-depth: rgba(10, 44, 114, 0.1);
  --lg-tile-blur: 5px;
  --lg-dock-top: rgba(255, 255, 255, 0.24);
  --lg-dock-bot: rgba(218, 242, 255, 0.16);
  --lg-dock-blur: 8px;
  --lg-lock-hud-top: rgba(246, 252, 255, 0.74);
  --lg-lock-hud-bot: rgba(224, 244, 255, 0.64);
  --lg-lock-hud-blur: 11px;
  --lg-lock-dock-top: rgba(255, 255, 255, 0.24);
  --lg-lock-dock-bot: rgba(216, 240, 255, 0.16);
  --deck-bg-night: rgba(9, 22, 54, 0.84);
  --pill-bg-night: rgba(10, 25, 64, 0.84);

  position: relative;
  width: 100%;
  height: 100%;
  min-height: 0;
  overflow: hidden;
  isolation: isolate;
  font-family: var(--sk-body);
  -webkit-font-smoothing: antialiased;
}

.shittim-pane[data-glass='clear'] {
  --lg-card-top: rgba(255, 255, 255, 0.18);
  --lg-card-mid: rgba(236, 248, 255, 0.08);
  --lg-card-bot: rgba(214, 240, 255, 0.14);
  --lg-card-blur: 5px;
  --lg-card-sat: 132%;
  --lg-tray-bg: rgba(255, 255, 255, 0.18);
  --lg-bs-top: rgba(244, 251, 255, 0.56);
  --lg-bs-mid: rgba(220, 243, 255, 0.46);
  --lg-bs-bot: rgba(232, 246, 255, 0.52);
  --lg-bs-blur: 6px;
  --lg-tile-haze: 0.06;
  --lg-tile-tint: 10%;
  --lg-tile-depth: rgba(10, 44, 114, 0.08);
  --lg-tile-blur: 3px;
  --lg-dock-top: rgba(255, 255, 255, 0.14);
  --lg-dock-bot: rgba(218, 242, 255, 0.08);
  --lg-dock-blur: 5px;
  --lg-lock-hud-top: rgba(246, 252, 255, 0.58);
  --lg-lock-hud-bot: rgba(224, 244, 255, 0.48);
  --lg-lock-hud-blur: 6px;
  --lg-lock-dock-top: rgba(255, 255, 255, 0.14);
  --lg-lock-dock-bot: rgba(216, 240, 255, 0.09);
}

.shittim-pane[data-glass='readable'] {
  --lg-card-top: rgba(255, 255, 255, 0.56);
  --lg-card-mid: rgba(240, 250, 255, 0.44);
  --lg-card-bot: rgba(226, 244, 255, 0.5);
  --lg-card-blur: 14px;
  --lg-card-sat: 165%;
  --lg-tray-bg: rgba(255, 255, 255, 0.44);
  --lg-bs-top: rgba(248, 253, 255, 0.88);
  --lg-bs-mid: rgba(232, 246, 255, 0.82);
  --lg-bs-bot: rgba(240, 250, 255, 0.86);
  --lg-bs-blur: 14px;
  --lg-tile-haze: 0.24;
  --lg-tile-tint: 18%;
  --lg-tile-depth: rgba(10, 44, 114, 0.14);
  --lg-tile-blur: 10px;
  --lg-dock-top: rgba(255, 255, 255, 0.44);
  --lg-dock-bot: rgba(228, 244, 255, 0.34);
  --lg-dock-blur: 14px;
  --lg-lock-hud-top: rgba(248, 253, 255, 0.88);
  --lg-lock-hud-bot: rgba(232, 246, 255, 0.82);
  --lg-lock-hud-blur: 12px;
  --lg-lock-dock-top: rgba(255, 255, 255, 0.46);
  --lg-lock-dock-bot: rgba(228, 244, 255, 0.36);
}

:where(.shittim-pane *, .shittim-pane *::before, .shittim-pane *::after) {
  box-sizing: border-box;
}

:where(.shittim-pane button) {
  font: inherit;
  color: inherit;
  cursor: pointer;
  border: 0;
  background: transparent;
  padding: 0;
}

:where(.shittim-pane button):focus-visible {
  outline: 2px solid var(--sk-cyan);
  outline-offset: 2px;
}

.ic {
  width: 16px;
  height: 16px;
  flex-shrink: 0;
  fill: none;
  stroke: currentColor;
  stroke-width: 1.9;
  stroke-linecap: round;
  stroke-linejoin: round;
}

/* 背景动态视频 */
.live-bg-layer {
  position: absolute;
  inset: 0;
  z-index: 0;
  overflow: hidden;
  background: linear-gradient(180deg, #54b9ff 0%, #8cd9ff 50%, #7ad8ec 100%);
}
.live-video {
  width: calc(100% + 24px);
  max-width: none;
  margin-left: -12px;
  height: 100%;
  display: block;
  object-fit: cover;
  object-position: 50% var(--video-pos-y);
  transform: translate3d(var(--video-shift, 0px), 0, 0) scale(1.032);
}
.live-info-veil {
  position: absolute;
  inset: 0;
  visibility: hidden;
  opacity: 0;
  pointer-events: none;
  background: linear-gradient(162deg, rgba(224,245,255,.42) 0%, rgba(190,230,255,.30) 52%, rgba(214,240,255,.40) 100%);
  backdrop-filter: blur(11px) saturate(142%);
}
.shittim-pane[data-theme='night'] .live-info-veil {
  background: linear-gradient(162deg, rgba(6,18,46,.62) 0%, rgba(8,22,54,.54) 55%, rgba(5,15,38,.66) 100%);
  backdrop-filter: blur(13px) saturate(128%);
}
.live-top-scrim {
  position: absolute;
  inset: 0 0 auto 0;
  height: clamp(144px, 16vh, 186px);
  pointer-events: none;
  background: linear-gradient(180deg, rgba(10, 56, 134, 0.24) 0%, rgba(16, 86, 180, 0.08) 54%, transparent 100%);
  transition: opacity 0.28s var(--sk-ease), height 0.38s var(--sk-ease);
}
.shittim-pane[data-surface='unlocked'] .live-top-scrim {
  height: 64px;
  background: linear-gradient(180deg, rgba(6, 24, 68, 0.34) 0%, rgba(9, 36, 88, 0.1) 64%, transparent 100%);
}
.live-bottom-scrim {
  position: absolute;
  inset: auto 0 0 0;
  height: 92px;
  pointer-events: none;
  background: linear-gradient(0deg, rgba(8, 32, 76, 0.16) 0%, rgba(8, 32, 76, 0.03) 64%, transparent 100%);
  transition: opacity 0.28s var(--sk-ease);
}
.shittim-pane[data-clean='true'] .live-top-scrim,
.shittim-pane[data-clean='true'] .live-bottom-scrim {
  opacity: 0;
}

.three-stage {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  z-index: 2;
  pointer-events: none;
  display: block;
}

.swipe-stage {
  position: absolute;
  inset: 0;
  z-index: 3;
  touch-action: pan-y;
  user-select: none;
  overflow: hidden;
}
.swipe-stage.is-animating {
  perspective: 1150px;
  perspective-origin: 50% 50%;
}
.swipe-stage.is-dragging {
  cursor: grabbing;
}
.layer-info { visibility: hidden; pointer-events: none; }
.shittim-pane[data-surface='info'] .layer-info { pointer-events: auto; }
.swipe-stage.is-animating .layer-info { will-change: transform, opacity; }
.swipe-stage.is-animating :is(.hud-top, .lock-dock-wrap, .edge-swipe-cue) { transition: none; }

.stage-layer {
  position: absolute;
  inset: 0;
  display: flex;
  flex-direction: column;
}
.swipe-stage.is-animating .stage-layer {
  transform-style: preserve-3d;
}
.swipe-stage.is-animating .hud-top,
.swipe-stage.is-animating .lock-dock-wrap,
.swipe-stage.is-animating .desk-top,
.swipe-stage.is-animating .desk-hero-card,
.swipe-stage.is-animating .bento-square-widget,
.swipe-stage.is-animating .phone-bottom-chrome {
  will-change: transform, opacity;
}

/* ==================== 锁屏待机页 ==================== */
.layer-locked {
  padding: clamp(12px, 1.5vh, 18px) 13px 9px;
}
.shittim-pane:not([data-surface='locked']) .layer-locked {
  pointer-events: none;
}

.hud-top {
  flex: none;
  display: flex;
  flex-direction: column;
  gap: clamp(9px, 1.1vh, 13px);
  transition: opacity 0.28s var(--sk-ease), transform 0.32s var(--sk-ease);
}
.hud-row-primary {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}
.hud-clock {
  position: relative;
  isolation: isolate;
  flex: none;
  display: inline-flex;
  align-items: center;
  transition: transform 0.2s var(--sk-ease);
}
.hud-clock:hover {
  transform: translateY(-1px);
}
.hud-clock-halo {
  position: absolute;
  inset: -9px -6px;
  width: calc(100% + 12px);
  height: calc(100% + 18px);
  color: #dcfaff;
  filter: drop-shadow(0 1px 3px rgba(16, 105, 179, 0.48));
  pointer-events: none;
}
.shittim-pane[data-theme='night'] .hud-clock-halo {
  color: #94e7ff;
}
.hud-clock-star {
  color: #f3ffff;
  transform-box: fill-box;
  transform-origin: center;
}
@media (prefers-reduced-motion: no-preference) {
  .hud-clock-star.is-breathing {
    animation: shittim-clock-glow 3.8s ease-in-out infinite alternate;
  }
}
@keyframes shittim-clock-glow {
  from { opacity: 0.5; transform: scale(0.82); }
  to { opacity: 1; transform: scale(1.06); }
}
.hud-time {
  position: relative;
  z-index: 1;
  font: 800 clamp(56px, 6.6vh, 76px) / 0.84 var(--sk-display);
  letter-spacing: -0.045em;
  font-variant-numeric: tabular-nums;
  color: #f7fcff;
  text-shadow: 0 3px 16px rgba(6, 36, 98, 0.56), 0 1px 4px rgba(6, 28, 82, 0.68), 0 0 1px rgba(6, 26, 74, 0.82);
}
.clock-colon {
  font-style: normal;
  animation: colon-pulse 2.4s ease-in-out infinite;
}
@keyframes colon-pulse {
  0%,
  100% {
    opacity: 1;
  }
  50% {
    opacity: 0.45;
  }
}

.hud-primary-right {
  flex: 1 1 auto;
  min-width: 0;
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  justify-content: space-between;
  gap: 8px;
}
.hud-id-line {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  max-width: 100%;
  padding: 4px 11px;
  border-radius: 999px;
  border: 1px solid rgba(255, 255, 255, 0.78);
  background: linear-gradient(150deg, rgba(246, 252, 255, 0.78), rgba(224, 244, 255, 0.68));
  backdrop-filter: blur(10px) saturate(150%);
  box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.9), 0 4px 12px rgba(8, 44, 110, 0.14);
  color: #082454;
  text-shadow: none;
  white-space: nowrap;
}
.shittim-pane[data-theme='night'] .hud-id-line {
  border-color: rgba(146, 212, 255, 0.36);
  background: rgba(12, 32, 76, 0.74);
  color: #f0f8ff;
  box-shadow: inset 0 1px 0 rgba(190, 232, 255, 0.22), 0 4px 14px rgba(2, 10, 34, 0.34);
}
.hud-date {
  font: 800 13px / 1 var(--sk-mono);
  letter-spacing: 0.03em;
  color: #134a94;
}
.shittim-pane[data-theme='night'] .hud-date {
  color: #9be7ff;
}
.hud-dot {
  width: 5px;
  height: 5px;
  border-radius: 1px;
  transform: rotate(45deg);
  background: #0d8cf5;
  flex: none;
}
.shittim-pane[data-theme='night'] .hud-dot {
  background: var(--sk-cyan);
}
.hud-name {
  font-size: 17.5px;
  font-weight: 850;
  line-height: 1.1;
  letter-spacing: 0.02em;
  overflow: hidden;
  text-overflow: ellipsis;
}

.hud-plate-row {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: 7px;
  max-width: 100%;
}

@container bp-mobile-phone (max-width: 430px) {
  .hud-row-primary { gap: 6px; }
  .hud-primary-right { gap: 5px; }
  .hud-id-line { flex-wrap: wrap; justify-content: flex-end; gap: 2px 5px; padding: 4px 9px; }
  .hud-id-line .hud-date { font-size: 12px; letter-spacing: 0; }
  .hud-id-line .hud-name { font-size: 15px; }
  .hud-plate-row .hud-readout { padding-inline: 8px; gap: 5px; }
  .bento-square-widget .bsw-loc-foot { gap: 3px; padding-inline: 5px; }
  .bento-square-widget .bsw-loc-foot span { font-size: 12px; }
}

.hud-readout,
.hud-tool-pill,
.hud-loc-card,
.hud-vitals-card {
  position: relative;
  background: linear-gradient(152deg, var(--lg-lock-hud-top) 0%, var(--lg-lock-hud-bot) 100%);
  backdrop-filter: blur(var(--lg-lock-hud-blur)) saturate(155%);
  color: #082454;
  text-shadow: none;
  box-shadow:
    inset 0 1px 1.5px rgba(255, 255, 255, 0.9),
    inset 0 -2px 5px rgba(102, 198, 255, 0.22),
    0 6px 16px rgba(10, 54, 118, 0.14);
  overflow: hidden;
}
.hud-readout::after,
.hud-tool-pill::after,
.hud-loc-card::after,
.hud-vitals-card::after {
  content: '';
  position: absolute;
  inset: 0;
  border-radius: inherit;
  padding: 1px;
  background: linear-gradient(
    var(--glint-deg),
    rgba(255, 255, 255, 0.92) 0%,
    rgba(164, 230, 255, 0.44) 28%,
    rgba(255, 255, 255, 0.14) 54%,
    rgba(116, 206, 255, 0.42) 82%,
    rgba(255, 255, 255, 0.86) 100%
  );
  -webkit-mask: linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0);
  -webkit-mask-composite: xor;
  mask: linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0);
  mask-composite: exclude;
  pointer-events: none;
}
.shittim-pane[data-theme='night'] .hud-readout,
.shittim-pane[data-theme='night'] .hud-tool-pill,
.shittim-pane[data-theme='night'] .hud-loc-card,
.shittim-pane[data-theme='night'] .hud-vitals-card {
  background: linear-gradient(155deg, rgba(25, 62, 112, 0.8), var(--pill-bg-night));
  color: #f2f9ff;
  text-shadow: 0 1px 4px rgba(4, 18, 52, 0.55);
  box-shadow: inset 0 1px 0 rgba(206, 237, 255, 0.32), inset 0 -1px 4px rgba(94, 203, 255, 0.18), 0 6px 16px rgba(2, 12, 38, 0.26);
}

.hud-readout {
  flex: none;
  display: inline-flex;
  align-items: center;
  height: 38px;
  padding: 0 13px;
  gap: 8px;
  border-radius: 13px;
}
.readout-seg {
  display: inline-flex;
  gap: 4px;
  height: 100%;
  align-items: center;
  transition: color 0.16s;
}
.readout-seg:hover {
  color: #0a68e2;
}
.shittim-pane[data-theme='night'] .readout-seg:hover {
  color: #8ff4ff;
}
.readout-seg small {
  font: 800 12px / 1 var(--sk-mono);
  color: #1654a4;
  letter-spacing: 0.02em;
}
.shittim-pane[data-theme='night'] .readout-seg small {
  color: rgba(176, 234, 255, 0.92);
}
.readout-seg strong {
  font: 800 18.5px / 1 var(--sk-display);
  font-variant-numeric: tabular-nums;
}
.rank-diamond {
  display: inline-grid;
  place-items: center;
  min-width: 21px;
  height: 21px;
  padding: 0 4px;
  border-radius: 6px;
  background: linear-gradient(145deg, #1676ec 0%, #094cc0 100%);
  color: #f4faff;
  font: 900 12.5px / 1 var(--sk-display);
  box-shadow: 0 2px 8px rgba(10, 86, 204, 0.34);
}
.shittim-pane[data-theme='night'] .rank-diamond {
  background: linear-gradient(145deg, #3df2ff 0%, #0a9bff 100%);
  color: #051c48;
}
.readout-slash {
  width: 1px;
  height: 16px;
  background: rgba(14, 72, 152, 0.24);
}
.shittim-pane[data-theme='night'] .readout-slash {
  background: rgba(182, 234, 255, 0.34);
}

.hud-tool-pill {
  display: inline-flex;
  align-items: center;
  height: 38px;
  padding: 0 4px;
  border-radius: 13px;
  flex: none;
}
.hud-tool-btn {
  width: 30px;
  height: 30px;
  display: grid;
  place-items: center;
  border-radius: 8px;
  transition: background 0.16s, color 0.16s;
}
.hud-tool-btn .ic {
  width: 16px;
  height: 16px;
}
.hud-tool-btn:hover {
  background: rgba(16, 122, 246, 0.14);
  color: #085ed4;
}
.shittim-pane[data-theme='night'] .hud-tool-btn:hover {
  background: rgba(66, 232, 255, 0.24);
  color: #a8f8ff;
}
.hud-tool-sep {
  width: 1px;
  height: 14px;
  background: rgba(14, 72, 152, 0.22);
}
.shittim-pane[data-theme='night'] .hud-tool-sep {
  background: rgba(182, 234, 255, 0.3);
}

.hud-row-secondary {
  display: grid;
  grid-template-columns: minmax(0, 0.92fr) minmax(0, 1.08fr);
  gap: 9px;
  align-items: stretch;
}
.hud-loc-card {
  display: flex;
  flex-direction: column;
  justify-content: center;
  gap: 4px;
  min-width: 0;
  height: clamp(52px, 5.4vh, 62px);
  padding: 0 13px;
  border-radius: 15px;
  text-align: left;
  transition: background 0.18s, transform 0.16s;
}
.hud-loc-card:hover {
  background: linear-gradient(152deg, rgba(252, 254, 255, 0.88), rgba(228, 246, 255, 0.8));
  transform: translateY(-1px);
}
.shittim-pane[data-theme='night'] .hud-loc-card:hover {
  background: linear-gradient(152deg, rgba(24, 88, 186, 0.72), rgba(14, 56, 138, 0.68));
}
.hud-loc-meta {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  font-size: 12px;
  font-weight: 800;
  color: #0f56b0;
  line-height: 1;
}
.shittim-pane[data-theme='night'] .hud-loc-meta {
  color: #9bf3ff;
}
.hud-loc-meta .ic {
  width: 13px;
  height: 13px;
}
.hud-loc-meta small {
  font: 750 12px / 1 var(--sk-mono);
  color: #163d78;
}
.shittim-pane[data-theme='night'] .hud-loc-meta small {
  color: #ffffff;
  opacity: 0.94;
}
.hud-loc-name {
  font-size: 15.5px;
  font-weight: 850;
  line-height: 1.15;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.hud-vitals-card {
  display: flex;
  flex-direction: column;
  justify-content: center;
  gap: 7px;
  min-width: 0;
  height: clamp(52px, 5.4vh, 62px);
  padding: 0 12px;
  border-radius: 15px;
  transition: background 0.16s, transform 0.16s;
}
.hud-vitals-card:hover {
  background: linear-gradient(152deg, rgba(252, 254, 255, 0.88), rgba(228, 246, 255, 0.8));
  transform: translateY(-1px);
}
.shittim-pane[data-theme='night'] .hud-vitals-card:hover {
  background: linear-gradient(152deg, rgba(24, 88, 186, 0.72), rgba(14, 56, 138, 0.68));
}
.vital-row {
  display: grid;
  grid-template-columns: 30px 1fr auto;
  align-items: center;
  gap: 7px;
  width: 100%;
}
.vital-row em {
  font-style: normal;
  font-size: 12.5px;
  font-weight: 800;
  line-height: 1;
  color: #124286;
  text-align: left;
}
.shittim-pane[data-theme='night'] .vital-row em {
  color: #d9f3ff;
}
.vital-row b {
  font: 800 12px / 1 var(--sk-mono);
  color: #082454;
  font-variant-numeric: tabular-nums;
  text-align: right;
}
.shittim-pane[data-theme='night'] .vital-row b {
  color: #ffffff;
}
.vital-track {
  position: relative;
  display: block;
  width: 100%;
  height: 8px;
  border-radius: 999px;
  background:
    repeating-linear-gradient(90deg, transparent 0 calc(25% - 1px), rgba(8, 38, 98, 0.14) calc(25% - 1px) 25%),
    rgba(8, 42, 104, 0.16);
  box-shadow: inset 0 1px 2px rgba(6, 28, 76, 0.22), 0 0.5px 0 rgba(255, 255, 255, 0.72);
  overflow: hidden;
}
.shittim-pane[data-theme='night'] .vital-track {
  background:
    repeating-linear-gradient(90deg, transparent 0 calc(25% - 1px), rgba(255, 255, 255, 0.2) calc(25% - 1px) 25%),
    rgba(6, 20, 56, 0.44);
  box-shadow: inset 0 1px 2px rgba(4, 14, 42, 0.45), 0 0.5px 0 rgba(255, 255, 255, 0.28);
}
.vital-fill {
  position: relative;
  display: block;
  height: 100%;
  border-radius: 999px;
  transition: width 0.35s var(--sk-ease);
}
.vital-fill.is-stamina {
  background: linear-gradient(90deg, #1aa6ff 0%, #3cf2ff 100%);
  box-shadow: 0 0 10px rgba(60, 242, 255, 0.78);
}
.vital-fill.is-stamina::after {
  content: '';
  position: absolute;
  right: 1px;
  top: 1px;
  bottom: 1px;
  width: 5px;
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.85);
}
.vital-fill.is-pleasure {
  background: linear-gradient(90deg, #ff709e, #ff3e74);
  box-shadow: 0 0 8px rgba(255, 62, 116, 0.56);
}
.vital-fill.is-zero {
  width: 0% !important;
  box-shadow: none;
}

.water-touch-stage {
  position: relative;
  flex: 1 1 auto;
  min-height: 0;
  width: 100%;
  cursor: grab;
}
.swipe-stage.is-dragging .water-touch-stage {
  cursor: grabbing;
}

.edge-swipe-cue {
  position: absolute;
  right: -2px;
  top: 56%;
  transform: translateY(-50%);
  display: inline-flex;
  align-items: center;
  gap: 2px;
  padding: 12px 3px 12px 5px;
  border-radius: 999px 0 0 999px;
  border: 1px solid rgba(255, 255, 255, 0.42);
  border-right: 0;
  background: linear-gradient(180deg, rgba(12, 62, 162, 0.24), rgba(8, 118, 232, 0.18));
  backdrop-filter: blur(8px);
  color: #ffffff;
  opacity: 0.74;
  box-shadow: -2px 0 12px rgba(8, 108, 232, 0.14);
  cursor: grab;
  transition: transform 0.24s var(--sk-ease), background 0.22s, opacity 0.22s, padding 0.22s var(--sk-ease);
}
.edge-swipe-cue:hover {
  opacity: 1;
  padding: 12px 6px 12px 8px;
  transform: translate(-3px, -50%);
  background: linear-gradient(180deg, rgba(14, 78, 198, 0.58), rgba(8, 134, 248, 0.48));
}
.edge-cue-bar {
  width: 2.5px;
  height: 28px;
  border-radius: 999px;
  background: linear-gradient(180deg, rgba(36, 226, 248, 0.5), #ffffff, rgba(36, 226, 248, 0.5));
  box-shadow: 0 0 8px rgba(36, 226, 248, 0.55);
}
.edge-swipe-cue.is-left {
  left: -2px;
  right: auto;
  border-left: 0;
  border-right: 1px solid rgba(255,255,255,.42);
  border-radius: 0 999px 999px 0;
  padding: 12px 5px 12px 3px;
  box-shadow: 2px 0 12px rgba(8,108,232,.14);
}
.edge-swipe-cue.is-left:hover { padding: 12px 8px 12px 6px; transform: translate(3px,-50%); }
.edge-swipe-cue.is-left:hover .ic { animation-name: nudge-right; }
.edge-cue-alert {
  position: absolute; top: 3px; right: 0; width: 7px; height: 7px; box-sizing: border-box;
  border: 1px solid #0b2558; border-radius: 50%; background: #ffe042; box-shadow: 0 0 7px #ffe042;
}
@keyframes nudge-right { 0%,100% { transform: translateX(-1px); } 50% { transform: translateX(2.5px); } }
.edge-swipe-cue .ic {
  width: 0;
  height: 13px;
  opacity: 0;
  color: #c2f9ff;
  transition: width 0.22s var(--sk-ease), opacity 0.2s;
}
.edge-swipe-cue:hover .ic {
  width: 13px;
  opacity: 1;
  animation: nudge-left 2s ease-in-out infinite;
}
.shittim-pane[data-theme='day'] .edge-swipe-cue .ic { color: #184785; }
@keyframes nudge-left {
  0%,
  100% {
    transform: translateX(1px);
    opacity: 0.76;
  }
  50% {
    transform: translateX(-2.5px);
    opacity: 1;
  }
}
.shittim-pane[data-clean='true'] .edge-swipe-cue {
  opacity: 0 !important;
  pointer-events: none !important;
}

.lock-dock-wrap {
  flex: none;
  padding: 0 2px;
  transition: opacity 0.28s var(--sk-ease), transform 0.34s var(--sk-ease);
}
.lock-bar {
  position: relative;
  display: flex;
  flex-direction: column;
  gap: 8px;
  padding: 9px 10px 7px;
  border-radius: 26px;
  background: linear-gradient(172deg, var(--lg-lock-dock-top) 0%, var(--lg-lock-dock-bot) 100%);
  backdrop-filter: blur(var(--lg-dock-blur)) saturate(148%) brightness(1.03);
  box-shadow:
    inset 0 1.5px 2px rgba(255, 255, 255, 0.88),
    inset 0 -2px 8px rgba(10, 64, 156, 0.1),
    inset 1.5px 0 6px rgba(255, 255, 255, 0.28),
    inset -1.5px 0 6px rgba(132, 224, 255, 0.22),
    0 14px 34px rgba(8, 38, 94, 0.18),
    0 2px 5px rgba(8, 38, 94, 0.08);
}
.lock-bar::before {
  content: '';
  position: absolute;
  inset: 0;
  border-radius: inherit;
  padding: 1.2px;
  background: linear-gradient(
    var(--glint-deg),
    rgba(255, 255, 255, 0.94) 0%,
    rgba(210, 244, 255, 0.42) 28%,
    rgba(255, 255, 255, 0.08) 54%,
    rgba(156, 232, 255, 0.34) 80%,
    rgba(255, 255, 255, 0.82) 100%
  );
  -webkit-mask: linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0);
  -webkit-mask-composite: xor;
  mask: linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0);
  mask-composite: exclude;
  pointer-events: none;
}
.shittim-pane[data-theme='night'] .lock-bar {
  background: var(--deck-bg-night);
  box-shadow: inset 0 1px 0 rgba(164, 224, 255, 0.2), 0 12px 30px rgba(2, 8, 28, 0.44);
}

.bs-glass-bar {
  position: relative;
  flex: 1 1 auto;
  min-width: 0;
  height: 38px;
  padding: 0 12px 0 6px;
  display: flex;
  align-items: center;
  gap: 7px;
  border-radius: 999px;
  border: 1px solid rgba(211, 243, 255, 0.88);
  background: linear-gradient(108deg, rgba(242, 251, 255, 0.9), rgba(214, 240, 255, 0.84) 62%, rgba(255, 232, 243, 0.86));
  color: #0c2c5c;
  backdrop-filter: blur(var(--lg-bs-blur)) saturate(150%);
  overflow: hidden;
  box-shadow:
    inset 0 1px 1px rgba(255, 255, 255, 0.9),
    inset -1px -1px 3px rgba(255, 167, 204, 0.38),
    0 4px 12px rgba(16, 86, 164, 0.14);
  transition: filter 0.18s, transform 0.18s var(--sk-ease), border-color 0.18s;
}
.bs-glass-bar:hover {
  filter: brightness(1.04);
  border-color: #7ee4ff;
  transform: translateY(-1px);
}
.shittim-pane[data-theme='night'] .bs-glass-bar {
  background: linear-gradient(108deg, rgba(27, 65, 112, 0.92), rgba(18, 46, 86, 0.9) 62%, rgba(70, 50, 85, 0.86));
  color: #edf8ff;
  border-color: rgba(146, 208, 255, 0.42);
  box-shadow: inset 0 1px 0 rgba(195, 232, 255, 0.26), inset -1px -1px 2px rgba(245, 165, 205, 0.21);
}
.bs-mini-avatar {
  display: grid;
  place-items: center;
  flex: none;
  width: 25px;
  height: 25px;
  border-radius: 50%;
  border: 1px solid rgba(255, 255, 255, 0.88);
  background: linear-gradient(145deg, #ffeff6 0%, #ffd6e7 62%, #dcddff 100%);
  color: #85426b;
  font: 800 12.5px/1 var(--sk-body);
  box-shadow: 0 1px 4px rgba(72, 78, 142, 0.2);
}
.shittim-pane[data-theme='night'] .bs-mini-avatar {
  border-color: #b69dbc;
  background: linear-gradient(145deg, #825878, #4c416c);
  color: #fff0f7;
}
.bs-glass-bar .ic {
  width: 15px;
  height: 15px;
}
.bs-glass-bar strong {
  font-size: 13px;
  font-weight: 850;
  flex: none;
}
.bs-sub {
  flex: 1;
  min-width: 0;
  font-size: 12.5px;
  font-weight: 600;
  opacity: 0.96;
  text-align: left;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.bs-count {
  display: inline-grid;
  place-items: center;
  min-width: 20px;
  height: 19px;
  padding: 0 6px;
  border-radius: 999px;
  background: linear-gradient(145deg, #e83566 0%, #c81948 100%);
  color: #ffffff;
  border: 1px solid rgba(255, 255, 255, 0.56);
  font: 800 12px / 1 var(--sk-display);
  box-shadow: 0 3px 8px rgba(200, 25, 72, 0.36);
  flex: none;
}
.bs-arrow {
  transition: transform 0.2s var(--sk-ease);
}
.bs-glass-bar:hover .bs-arrow {
  transform: translateX(3px);
}

.lock-quick-row {
  display: grid;
  grid-template-columns: repeat(6, minmax(0, 1fr));
  gap: 6px;
}

.lock-swipe-rail {
  position: relative;
  display: grid;
  grid-template-columns: 1fr auto 1fr;
  align-items: center;
  padding: 0 4px;
  width: 100%;
  height: 30px;
  border-radius: 999px;
  border: 1px solid rgba(255,255,255,.85);
  background: rgba(248,253,255,.78);
  color: #082454;
  box-shadow: inset 0 1px 1px rgba(255,255,255,.52), 0 2px 6px rgba(12,54,116,.12);
}
.shittim-pane[data-theme='night'] .lock-swipe-rail {
  background: rgba(22,48,88,.78);
  border-color: rgba(150, 210, 255, 0.38);
  color: #e6f4ff;
}
.lock-swipe-rail button {
  display: inline-flex; align-items: center; justify-content: center; gap: 5px;
  height: 100%; border-radius: 999px; cursor: grab; color: inherit; font-size: 12.5px; font-weight: 800;
}
.lock-swipe-rail button:hover { background: rgba(49,145,231,.14); }
.lock-swipe-rail .ic { width: 13px; height: 13px; }
.lock-rail-count { padding: 1px 5px; border-radius: 6px 2px; background: #cf2958; color: #fff; font: 850 12px/1.1 var(--sk-mono); }

.clean-restore-btn {
  position: absolute;
  left: 50%;
  bottom: 18px;
  z-index: 6;
  transform: translate(-50%, 16px);
  opacity: 0;
  pointer-events: none;
  display: inline-flex;
  align-items: center;
  gap: 6px;
  height: 32px;
  padding: 0 15px;
  border-radius: 999px;
  border: 1px solid rgba(154, 232, 255, 0.72);
  background: rgba(11, 44, 108, 0.74);
  backdrop-filter: blur(12px);
  color: #ffffff;
  font-size: 12px;
  font-weight: 700;
  box-shadow: 0 8px 22px rgba(6, 20, 56, 0.36);
  transition: opacity 0.24s var(--sk-ease), transform 0.28s var(--sk-ease), background 0.18s;
}
.clean-restore-btn:hover {
  background: rgba(8, 125, 255, 0.9);
}
.clean-restore-btn .ic {
  width: 14px;
  height: 14px;
  color: var(--sk-cyan);
}
.shittim-pane[data-clean='true'] .hud-top {
  opacity: 0 !important;
  transform: translateY(-16px) !important;
  pointer-events: none !important;
}
.shittim-pane[data-clean='true'] .lock-dock-wrap {
  opacity: 0 !important;
  transform: translateY(24px) !important;
  pointer-events: none !important;
}
.shittim-pane[data-clean='true'] .clean-restore-btn {
  opacity: 1;
  transform: translate(-50%, 0);
  pointer-events: auto;
}

/* ==================== 界面 2：苹果 iOS 液态玻璃原生主屏幕 ==================== */
.layer-desktop {
  --home-pad-x: clamp(16px, calc((var(--pane-w) - 384px) * 0.26), 26px);
  --icon-sz: clamp(64px, calc((var(--pane-w) - 166px) / 4), 80px);
  --tile-label-h: 28px;
  --home-row-gap: 14px;
  justify-content: space-between;
  pointer-events: none;
  font-family: -apple-system, BlinkMacSystemFont, 'SF Pro Display', var(--sk-body);
}
.shittim-pane[data-surface='unlocked'] .layer-desktop {
  pointer-events: auto;
}

.desk-top {
  flex: none;
  display: grid;
  grid-template-columns: 1fr auto 1fr;
  align-items: center;
  gap: 8px;
  padding: 11px var(--home-pad-x) 7px;
}
.desk-top-left {
  display: flex;
  align-items: center;
  justify-content: flex-start;
  min-width: 0;
}
.desk-time-btn {
  display: inline-flex;
  align-items: center;
  color: #ffffff;
  text-shadow: 0 2px 10px rgba(6, 22, 62, 0.56);
  flex: none;
}
.desk-time-btn strong {
  font: 800 17px / 1 var(--sk-display);
  font-variant-numeric: tabular-nums;
  letter-spacing: -0.02em;
}

.dynamic-island {
  position: relative;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  height: 28px;
  padding: 0 14px;
  border-radius: 999px;
  border: 1px solid rgba(255, 255, 255, 0.22);
  background: rgba(5, 11, 26, 0.86);
  backdrop-filter: blur(18px) saturate(160%);
  color: #f0f8ff;
  font-size: 12px;
  font-weight: 750;
  letter-spacing: 0.02em;
  overflow: hidden;
  box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.24), 0 6px 18px rgba(4, 10, 28, 0.32);
  transition: padding 0.28s var(--sk-ease), border-color 0.2s, transform 0.2s var(--sk-ease), background 0.2s, box-shadow 0.24s;
}
.dynamic-island:hover {
  transform: scale(1.03);
  border-color: rgba(108, 224, 255, 0.66);
  background: rgba(7, 17, 40, 0.92);
}
.dynamic-island:active {
  transform: scale(0.96);
}
.island-dot {
  width: 6.5px;
  height: 6.5px;
  border-radius: 50%;
  background: #8aa8cc;
  flex: none;
  transition: background 0.22s, box-shadow 0.22s;
}
.dynamic-island.is-on .island-dot {
  background: #2ef2be;
  box-shadow: 0 0 0 3px rgba(46, 242, 190, 0.24), 0 0 8px rgba(46, 242, 190, 0.72);
}
.shittim-pane[data-countdown='true'] .dynamic-island {
  padding: 0 20px;
  border-color: rgba(60, 236, 255, 0.86);
  box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.28), 0 0 18px rgba(36, 226, 248, 0.34), 0 6px 18px rgba(4, 10, 28, 0.38);
}
.shittim-pane[data-countdown='true'] .island-dot {
  background: #3cf0ff;
  box-shadow: 0 0 0 3px rgba(60, 240, 255, 0.32), 0 0 10px rgba(60, 240, 255, 0.9);
}

.auto-progress-bar {
  position: absolute;
  left: 0;
  right: 0;
  bottom: 0;
  height: 2.5px;
  background: linear-gradient(90deg, #24e2f8, #ffffff);
  transform-origin: left center;
  transform: scaleX(0);
  opacity: 0;
}
.shittim-pane[data-countdown='true'] .auto-progress-bar {
  opacity: 1;
  animation: auto-standby-fill var(--auto-delay) linear forwards;
}
@keyframes auto-standby-fill {
  from {
    transform: scaleX(0);
  }
  to {
    transform: scaleX(1);
  }
}

.desk-top-right {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: 7px;
}
.phone-sys-icons {
  display: inline-flex;
  align-items: center;
  color: #ffffff;
  filter: drop-shadow(0 1px 4px rgba(6, 20, 58, 0.52));
}
.desk-lock-icon-btn {
  width: 26px;
  height: 26px;
  display: grid;
  place-items: center;
  border-radius: 50%;
  border: 1px solid rgba(255, 255, 255, 0.44);
  background: rgba(10, 36, 92, 0.38);
  backdrop-filter: blur(12px);
  color: #ffffff;
  box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.42);
  transition: background 0.18s, transform 0.16s, border-color 0.18s;
}
.desk-lock-icon-btn .ic {
  width: 12.5px;
  height: 12.5px;
}
.desk-lock-icon-btn:hover {
  background: rgba(8, 125, 255, 0.78);
  border-color: #a6f8ff;
  transform: scale(1.06);
}

.phone-home-body {
  flex: 1 1 auto;
  min-height: 0;
  padding: 6px var(--home-pad-x) 6px;
  display: flex;
  flex-direction: column;
  overflow-y: auto;
  overflow-x: hidden;
  scrollbar-width: none;
}
.phone-home-body::-webkit-scrollbar {
  display: none;
}

.home-bento-grid {
  flex: none;
  display: grid;
  grid-template-columns: repeat(4, var(--icon-sz));
  justify-content: space-between;
  row-gap: var(--home-row-gap);
  align-items: start;
}

.desk-home-spacer {
  flex: 1 1 auto;
  min-height: 16px;
  cursor: grab;
}
.swipe-stage.is-dragging .desk-home-spacer {
  cursor: grabbing;
}

/* 4×2 光学液态玻璃学员总览大组件 */
.desk-hero-card {
  grid-column: 1 / -1;
  grid-row: 1;
  margin-bottom: 4px;
  position: relative;
  display: flex;
  flex-direction: column;
  gap: 11px;
  padding: 15px 17px 14px;
  border-radius: 28px;
  background:
    radial-gradient(92% 76% at var(--spot-x) var(--spot-y), rgba(255, 255, 255, 0.22) 0%, transparent 56%),
    linear-gradient(158deg, var(--lg-card-top) 0%, var(--lg-card-mid) 52%, var(--lg-card-bot) 100%);
  backdrop-filter: blur(var(--lg-card-blur)) saturate(var(--lg-card-sat)) brightness(1.03);
  box-shadow:
    inset 0 1.5px 2px rgba(255, 255, 255, 0.92),
    inset 0 -2px 8px rgba(10, 62, 152, 0.11),
    inset 2px 0 8px rgba(255, 255, 255, 0.32),
    inset -2px 0 8px rgba(132, 226, 255, 0.24),
    0 16px 38px rgba(8, 36, 92, 0.16),
    0 2px 6px rgba(8, 36, 92, 0.08);
  color: #05163a;
  overflow: hidden;
}
.desk-hero-card::before,
.bento-square-widget::before,
.phone-float-dock::before {
  content: '';
  position: absolute;
  inset: 0;
  border-radius: inherit;
  padding: 1.35px;
  background: linear-gradient(
    var(--glint-deg),
    rgba(255, 255, 255, 0.98) 0%,
    rgba(220, 248, 255, 0.52) 22%,
    rgba(255, 255, 255, 0.12) 50%,
    rgba(138, 230, 255, 0.42) 78%,
    rgba(255, 255, 255, 0.92) 100%
  );
  -webkit-mask: linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0);
  -webkit-mask-composite: xor;
  mask: linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0);
  mask-composite: exclude;
  pointer-events: none;
  z-index: 2;
}
.desk-hero-card::after,
.bento-square-widget::after,
.phone-float-dock::after {
  content: '';
  position: absolute;
  inset: 1.5px;
  border-radius: inherit;
  background: linear-gradient(
    180deg,
    rgba(255, 255, 255, 0.26) 0%,
    rgba(255, 255, 255, 0.03) 20%,
    transparent 42%,
    rgba(164, 236, 255, 0.08) 100%
  );
  pointer-events: none;
  z-index: 0;
}
.desk-hero-card > *,
.bento-square-widget > *,
.phone-float-dock > * {
  position: relative;
  z-index: 1;
}

.shittim-pane[data-theme='night'] .desk-hero-card {
  background: linear-gradient(155deg, rgba(16, 32, 72, 0.68) 0%, rgba(9, 20, 50, 0.64) 100%);
  color: #f0f8ff;
  box-shadow:
    inset 0 1.5px 0 rgba(206, 236, 255, 0.24),
    inset 0 -1px 0 rgba(100, 188, 255, 0.14),
    0 18px 42px rgba(2, 8, 28, 0.44);
}
.shittim-pane[data-theme='night'] .desk-hero-card::before,
.shittim-pane[data-theme='night'] .bento-square-widget::before,
.shittim-pane[data-theme='night'] .phone-float-dock::before {
  background: linear-gradient(
    var(--glint-deg),
    rgba(176, 234, 255, 0.52) 0%,
    rgba(104, 198, 255, 0.22) 28%,
    rgba(104, 198, 255, 0.06) 54%,
    rgba(130, 224, 255, 0.28) 82%,
    rgba(210, 242, 255, 0.46) 100%
  );
}

.dh-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
}
.dh-profile-btn {
  display: flex;
  align-items: center;
  gap: 11px;
  text-align: left;
  min-width: 0;
}
.dh-rank-crest {
  position: relative;
  width: 42px;
  height: 42px;
  flex: none;
  display: grid;
  place-items: center;
  border-radius: 14px;
  background: linear-gradient(148deg, #1b9bff 0%, #0568e8 52%, #1cd6ff 100%);
  border: 1px solid rgba(255, 255, 255, 0.62);
  color: #ffffff;
  font: 900 20px / 1 var(--sk-display);
  box-shadow:
    inset 0 1.5px 0 rgba(255, 255, 255, 0.65),
    inset 0 -2px 5px rgba(5, 42, 128, 0.34),
    0 8px 18px rgba(8, 114, 242, 0.32);
}
.dh-rank-crest::after {
  content: '';
  position: absolute;
  inset: 3px;
  border-radius: 10px;
  border: 1px solid rgba(255, 255, 255, 0.28);
  pointer-events: none;
}
.dh-profile-copy {
  display: flex;
  flex-direction: column;
  gap: 2.5px;
  min-width: 0;
}
.dh-name-line {
  display: flex;
  align-items: center;
  gap: 6px;
}
.dh-name-line strong {
  font-size: 17px;
  font-weight: 800;
  letter-spacing: -0.015em;
  color: #05163a;
  text-shadow: 0 1px 10px rgba(255, 255, 255, 0.72), 0 0 2px rgba(255, 255, 255, 0.5);
}
.shittim-pane[data-theme='night'] .dh-name-line strong {
  color: #f2f9ff;
  text-shadow: none;
}
.dh-lv {
  padding: 2.5px 8.5px;
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.56);
  border: 1px solid rgba(112, 190, 252, 0.58);
  color: #0644b4;
  font: 800 12px / 1.15 var(--sk-display);
  font-style: normal;
  box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.78);
}
.shittim-pane[data-theme='night'] .dh-lv {
  background: rgba(54, 232, 255, 0.18);
  border-color: rgba(54, 232, 255, 0.28);
  color: #6ef0ff;
  box-shadow: none;
}
.dh-profile-copy small {
  font-size: 12.5px;
  font-weight: 700;
  color: #133970;
  text-shadow: 0 1px 8px rgba(255, 255, 255, 0.72);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.shittim-pane[data-theme='night'] .dh-profile-copy small {
  color: rgba(186, 218, 248, 0.86);
  text-shadow: none;
}

.dh-cp-box {
  flex: none;
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: 2px;
  padding: 4px 6px;
  border-radius: 12px;
  transition: background 0.18s;
}
.dh-cp-box:hover {
  background: rgba(255, 255, 255, 0.26);
}
.dh-cp-box small {
  font-size: 12px;
  font-weight: 800;
  letter-spacing: 0.03em;
  color: #124286;
  text-shadow: 0 1px 8px rgba(255, 255, 255, 0.72);
}
.dh-cp-box strong {
  font: 800 23px / 1 var(--sk-display);
  color: #053ea8;
  font-variant-numeric: tabular-nums;
  letter-spacing: -0.02em;
  text-shadow: 0 1px 10px rgba(255, 255, 255, 0.78);
}
.dh-cp-box em {
  font: 800 12px / 1 var(--sk-mono);
  margin-left: 2.5px;
  font-style: normal;
  color: #0b5ec9;
}
.shittim-pane[data-theme='night'] .dh-cp-box small {
  color: #9bc4e8;
  text-shadow: none;
}
.shittim-pane[data-theme='night'] .dh-cp-box strong {
  color: #5ceeff;
  text-shadow: none;
}
.shittim-pane[data-theme='night'] .dh-cp-box em {
  color: #8adfff;
}

.dh-gauges {
  display: flex;
  flex-direction: column;
  gap: 8px;
  width: 100%;
  text-align: left;
}
.dh-gauge-row {
  display: grid;
  grid-template-columns: 32px 1fr 76px;
  align-items: center;
  gap: 9px;
}
.dh-g-label {
  font-size: 12.5px;
  font-weight: 800;
  color: #0c3068;
  text-shadow: 0 1px 8px rgba(255, 255, 255, 0.72);
}
.shittim-pane[data-theme='night'] .dh-g-label {
  color: #a8cbe8;
  text-shadow: none;
}
.dh-g-track {
  position: relative;
  height: 8.5px;
  border-radius: 999px;
  background:
    repeating-linear-gradient(90deg, transparent 0 calc(25% - 1px), rgba(8, 38, 98, 0.16) calc(25% - 1px) 25%),
    rgba(8, 38, 98, 0.14);
  box-shadow: inset 0 1px 2.5px rgba(6, 30, 82, 0.22), 0 1px 0 rgba(255, 255, 255, 0.72);
  overflow: hidden;
}
.shittim-pane[data-theme='night'] .dh-g-track {
  background:
    repeating-linear-gradient(90deg, transparent 0 calc(25% - 1px), rgba(180, 226, 255, 0.16) calc(25% - 1px) 25%),
    rgba(170, 220, 255, 0.14);
  box-shadow: inset 0 1px 2px rgba(2, 8, 28, 0.48);
}
.dh-g-fill {
  position: relative;
  display: block;
  height: 100%;
  border-radius: 999px;
  transition: width 0.35s var(--sk-ease);
}
.dh-g-fill.is-stamina {
  background: linear-gradient(90deg, #0678ff 0%, #2ae8ff 100%);
  box-shadow: 0 0 10px rgba(14, 184, 255, 0.56);
}
.dh-g-fill.is-stamina::after {
  content: '';
  position: absolute;
  right: 1.5px;
  top: 1.5px;
  bottom: 1.5px;
  width: 5px;
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.92);
}
.dh-g-fill.is-pleasure {
  background: linear-gradient(90deg, #ff6c9c, #ee2b62);
}
.dh-g-fill.is-zero {
  width: 0% !important;
  box-shadow: none;
}
.dh-g-val {
  font: 800 12.5px / 1 var(--sk-mono);
  text-align: right;
  color: #123c78;
  font-variant-numeric: tabular-nums;
  text-shadow: 0 1px 8px rgba(255, 255, 255, 0.72);
}
.shittim-pane[data-theme='night'] .dh-g-val {
  color: #a8cbe8;
  text-shadow: none;
}
.dh-g-val b {
  color: #05163a;
  font-weight: 800;
}
.shittim-pane[data-theme='night'] .dh-g-val b {
  color: #f2f9ff;
}

.dh-micro-stats {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  padding: 8px 4px 7px;
  border-radius: 15px;
  background: var(--lg-tray-bg);
  border: 1px solid rgba(255, 255, 255, 0.62);
  box-shadow: inset 0 1px 2px rgba(10, 44, 108, 0.08), inset 0 -1px 0 rgba(255, 255, 255, 0.42);
}
.shittim-pane[data-theme='night'] .dh-micro-stats {
  background: rgba(10, 26, 64, 0.56);
  border-color: rgba(140, 206, 255, 0.18);
}
.dh-micro-stats span {
  position: relative;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 3px;
}
.dh-micro-stats span + span::before {
  content: '';
  position: absolute;
  left: 0;
  top: 4px;
  bottom: 4px;
  width: 1px;
  background: rgba(12, 48, 112, 0.14);
}
.shittim-pane[data-theme='night'] .dh-micro-stats span + span::before {
  background: rgba(146, 212, 255, 0.16);
}
.dh-micro-stats small {
  font-size: 12px;
  font-weight: 800;
  color: #133e7a;
  text-shadow: 0 1px 8px rgba(255, 255, 255, 0.72);
}
.shittim-pane[data-theme='night'] .dh-micro-stats small {
  color: #96bce0;
  text-shadow: none;
}
.dh-micro-stats b {
  font: 800 18px / 1.1 var(--sk-display);
  color: #05163a;
  font-variant-numeric: tabular-nums;
  letter-spacing: -0.015em;
  text-shadow: 0 1px 10px rgba(255, 255, 255, 0.76);
}
.shittim-pane[data-theme='night'] .dh-micro-stats b {
  color: #f2f9ff;
  text-shadow: none;
}

/* 2×2 晴空珍珠玻璃后街方卡（日间深海蓝字抗眩光 / 午夜深蓝白字） */
.bento-square-widget {
  grid-column: 1 / 3;
  grid-row: 2 / 4;
  align-self: start;
  height: calc(var(--icon-sz) * 2 + var(--tile-label-h) + var(--home-row-gap));
  position: relative;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  min-width: 0;
  padding: 14px;
  border-radius: 26px;
  background:
    radial-gradient(95% 80% at var(--spot-x) var(--spot-y), rgba(255, 255, 255, 0.34) 0%, transparent 56%),
    linear-gradient(152deg, var(--lg-bs-top) 0%, var(--lg-bs-mid) 54%, var(--lg-bs-bot) 100%);
  backdrop-filter: blur(var(--lg-bs-blur)) saturate(160%) brightness(1.02);
  box-shadow:
    inset 0 1.5px 2px rgba(255, 255, 255, 0.92),
    inset 0 -2px 8px rgba(10, 62, 152, 0.12),
    inset 2px 0 6px rgba(255, 255, 255, 0.34),
    0 14px 32px rgba(8, 56, 156, 0.16),
    0 2px 6px rgba(8, 56, 156, 0.08);
  color: #082454;
  overflow: hidden;
}
.shittim-pane[data-theme='night'] .bento-square-widget {
  background: linear-gradient(155deg, rgba(16, 62, 168, 0.8) 0%, rgba(10, 32, 94, 0.78) 100%);
  color: #ffffff;
  box-shadow: inset 0 1.5px 0 rgba(182, 232, 255, 0.24), 0 16px 36px rgba(2, 8, 28, 0.44);
}
.bsw-main {
  flex: 1 1 auto;
  display: flex;
  flex-direction: column;
  gap: 8px;
  text-align: left;
  transition: opacity 0.16s;
}
.bsw-main:hover {
  opacity: 0.96;
}
.bsw-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
}
.bsw-app-pill {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  font-size: 13px;
  font-weight: 850;
  color: #0a4ea8;
  text-shadow: none;
}
.shittim-pane[data-theme='night'] .bsw-app-pill {
  color: rgba(244, 252, 255, 0.98);
  text-shadow: 0 1px 6px rgba(4, 24, 72, 0.55);
}
.bsw-app-pill .ic {
  width: 15px;
  height: 15px;
  color: #0b74e8;
}
.shittim-pane[data-theme='night'] .bsw-app-pill .ic {
  color: #84f5ff;
}
.mw-badge {
  display: inline-grid;
  place-items: center;
  min-width: 21px;
  height: 20px;
  padding: 0 6px;
  border-radius: 999px;
  background: linear-gradient(145deg, #e83566 0%, #c81948 100%);
  border: 1px solid rgba(255, 255, 255, 0.62);
  color: #ffffff;
  font: 800 12px / 1 var(--sk-display);
  box-shadow: 0 4px 10px rgba(200, 25, 72, 0.36);
}
.bsw-sender {
  display: flex;
  align-items: center;
  gap: 7px;
}
.bsw-avatar {
  width: 25px;
  height: 25px;
  border-radius: 50%;
  display: grid;
  place-items: center;
  font-style: normal;
  font-size: 12px;
  font-weight: 850;
  background: linear-gradient(145deg, #ffeff6 0%, #ffd6e7 62%, #d8e6ff 100%);
  border: 1px solid rgba(255, 255, 255, 0.86);
  color: #7c3862;
  flex: none;
}
.shittim-pane[data-theme='night'] .bsw-avatar {
  background: linear-gradient(145deg, rgba(255, 255, 255, 0.34), rgba(140, 232, 255, 0.22));
  border-color: rgba(255, 255, 255, 0.62);
  color: #ffffff;
}
.bsw-sender strong {
  font-size: 14.5px;
  font-weight: 850;
  color: #07204d;
  text-shadow: none;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.shittim-pane[data-theme='night'] .bsw-sender strong {
  color: #ffffff;
  text-shadow: 0 1px 6px rgba(4, 24, 72, 0.5);
}
.bsw-sender small {
  margin-left: auto;
  font-size: 12px;
  font-weight: 700;
  color: #295285;
  flex: none;
}
.shittim-pane[data-theme='night'] .bsw-sender small {
  color: #c8e6ff;
  text-shadow: 0 1px 4px rgba(4, 24, 72, 0.45);
}
.bsw-msg {
  font-size: 13px;
  font-weight: 650;
  line-height: 1.5;
  color: #163e72;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
  text-shadow: none;
}
.shittim-pane[data-theme='night'] .bsw-msg {
  color: #f0f8ff;
  text-shadow: 0 1px 6px rgba(4, 24, 72, 0.52);
}
.bsw-loc-foot {
  margin-top: 8px;
  display: flex;
  align-items: center;
  gap: 5px;
  height: 30px;
  padding: 0 10px;
  border-radius: 12px;
  border: 1px solid rgba(56, 148, 238, 0.26);
  background: rgba(16, 108, 224, 0.1);
  box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.65);
  color: #0b3470;
  font-size: 12.5px;
  font-weight: 800;
  text-shadow: none;
  transition: background 0.16s, transform 0.16s;
}
.bsw-loc-foot:hover {
  background: rgba(16, 118, 240, 0.16);
  transform: translateY(-1px);
}
.shittim-pane[data-theme='night'] .bsw-loc-foot {
  border-color: rgba(255, 255, 255, 0.34);
  background: rgba(8, 38, 108, 0.34);
  box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.26);
  color: #ffffff;
  text-shadow: 0 1px 4px rgba(4, 24, 72, 0.42);
}
.shittim-pane[data-theme='night'] .bsw-loc-foot:hover {
  background: rgba(255, 255, 255, 0.22);
}
.bsw-loc-foot .ic {
  width: 13px;
  height: 13px;
  color: #0c6ce0;
  flex: none;
}
.shittim-pane[data-theme='night'] .bsw-loc-foot .ic {
  color: #84f5ff;
}
.bsw-loc-foot span {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.bsw-loc-foot small {
  margin-left: auto;
  font: 800 12px / 1 var(--sk-mono);
  color: #164c94;
  flex: none;
}
.shittim-pane[data-theme='night'] .bsw-loc-foot small {
  color: #d0f0ff;
}

.bento-icon-quad,
.phone-app-row {
  display: contents;
}

.phone-bottom-chrome {
  flex: none;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 10px;
  padding: 0 14px 8px;
}
.phone-page-dots {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  height: 21px;
  padding: 0 10px;
  border-radius: 999px;
  border: 1px solid rgba(255, 255, 255, 0.42);
  background: rgba(10, 36, 92, 0.32);
  backdrop-filter: blur(12px) saturate(165%);
  box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.38);
  color: #ffffff;
}
.page-dot-lock {
  display: inline-grid;
  place-items: center;
  width: 14px;
  height: 14px;
  color: rgba(255, 255, 255, 0.78);
  transition: color 0.16s, transform 0.16s;
}
.page-dot-lock:hover {
  color: var(--sk-cyan);
  transform: scale(1.16);
}
.page-dot-lock .ic {
  width: 11px;
  height: 11px;
}
.page-dot-active {
  width: 16px;
  height: 4.5px;
  border-radius: 999px;
  background: #ffffff;
  box-shadow: 0 0 8px rgba(36, 226, 248, 0.72);
}

.phone-float-dock {
  position: relative;
  width: 100%;
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 10px;
  padding: 11px 14px 10px;
  border-radius: 30px;
  background:
    radial-gradient(100% 90% at var(--spot-x) 10%, rgba(255, 255, 255, 0.22) 0%, transparent 54%),
    linear-gradient(180deg, var(--lg-dock-top) 0%, var(--lg-dock-bot) 100%);
  backdrop-filter: blur(var(--lg-dock-blur)) saturate(148%) brightness(1.03);
  box-shadow:
    inset 0 1.5px 2px rgba(255, 255, 255, 0.9),
    inset 0 -2px 8px rgba(10, 62, 152, 0.1),
    inset 2px 0 6px rgba(255, 255, 255, 0.28),
    inset -2px 0 6px rgba(132, 224, 255, 0.22),
    0 16px 36px rgba(8, 36, 92, 0.18),
    0 2px 5px rgba(8, 36, 92, 0.08);
  overflow: hidden;
}
.shittim-pane[data-theme='night'] .phone-float-dock {
  background: linear-gradient(180deg, rgba(16, 32, 74, 0.66) 0%, rgba(8, 20, 52, 0.62) 100%);
  box-shadow: inset 0 1.5px 0 rgba(206, 236, 255, 0.22), 0 18px 42px rgba(2, 8, 28, 0.48);
}

.phone-home-bar {
  width: 168px;
  height: 12px;
  display: grid;
  place-items: center;
  cursor: grab;
}
.phone-home-bar span {
  width: 126px;
  height: 4.5px;
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.92);
  box-shadow: 0 1px 8px rgba(6, 24, 68, 0.44);
  transition: width 0.18s var(--sk-ease), background 0.18s;
}
.phone-home-bar:hover span {
  width: 144px;
  background: #ffffff;
}

/* ==================== 极清透微染色液态玻璃应用图标 ==================== */
.app-tile {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 6px;
  min-width: 0;
  transition: transform 0.28s cubic-bezier(0.34, 1.56, 0.64, 1);
}
.app-tile:hover {
  transform: translateY(-3px) scale(1.035);
}
.app-tile:active {
  transform: scale(0.92);
  transition-duration: 0.12s;
}

.app-tile-box {
  position: relative;
  width: 64px;
  height: 64px;
  display: grid;
  place-items: center;
  border-radius: 19px;
  background:
    radial-gradient(
      96% 86% at var(--spot-x) var(--spot-y),
      rgba(255, 255, 255, calc(var(--lg-tile-haze) + 0.14)) 0%,
      rgba(232, 246, 255, var(--lg-tile-haze)) 50%,
      var(--lg-tile-depth) 100%
    ),
    linear-gradient(
      155deg,
      color-mix(in srgb, var(--app-g1) var(--lg-tile-tint), transparent) 0%,
      color-mix(in srgb, var(--app-g2) calc(var(--lg-tile-tint) + 5%), rgba(8, 38, 104, 0.1)) 100%
    );
  backdrop-filter: blur(var(--lg-tile-blur)) saturate(148%) brightness(1.03);
  box-shadow:
    inset 0 1.5px 2px rgba(255, 255, 255, 0.88),
    inset 0 -2px 5px rgba(8, 42, 114, 0.14),
    inset 1.5px 0 4px rgba(255, 255, 255, 0.3),
    inset -1.5px 0 4px rgba(140, 230, 255, 0.22),
    0 12px 24px rgba(8, 36, 94, 0.18),
    0 2px 5px rgba(8, 36, 94, 0.08);
  transition: box-shadow 0.24s var(--sk-ease), transform 0.24s var(--sk-ease), background 0.2s;
  overflow: visible;
}
.app-tile-box::before {
  content: '';
  position: absolute;
  inset: 0;
  border-radius: inherit;
  padding: 1.25px;
  background: linear-gradient(
    var(--glint-deg),
    rgba(255, 255, 255, 0.96) 0%,
    rgba(206, 244, 255, 0.44) 26%,
    rgba(255, 255, 255, 0.08) 52%,
    color-mix(in srgb, var(--app-g1) 42%, rgba(164, 236, 255, 0.34)) 78%,
    rgba(255, 255, 255, 0.84) 100%
  );
  -webkit-mask: linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0);
  -webkit-mask-composite: xor;
  mask: linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0);
  mask-composite: exclude;
  pointer-events: none;
  z-index: 2;
}
.shittim-pane[data-theme='night'] .app-tile-box {
  background: linear-gradient(152deg, rgba(22, 44, 98, 0.72) 0%, rgba(10, 22, 56, 0.6) 100%);
  box-shadow:
    inset 0 1.5px 0 rgba(212, 238, 255, 0.28),
    inset 0 -1px 0 rgba(100, 188, 255, 0.14),
    0 10px 24px rgba(2, 8, 28, 0.44);
}
.shittim-pane[data-theme='night'] .app-tile-box::before {
  background: linear-gradient(
    var(--glint-deg),
    rgba(176, 234, 255, 0.56) 0%,
    rgba(104, 198, 255, 0.22) 28%,
    rgba(104, 198, 255, 0.06) 54%,
    rgba(130, 224, 255, 0.32) 82%,
    rgba(210, 242, 255, 0.5) 100%
  );
}

.app-tile-art {
  position: relative;
  z-index: 1;
  width: 103%;
  height: 103%;
  display: block;
  object-fit: contain;
  pointer-events: none;
  filter: drop-shadow(0 5px 8px rgba(6, 28, 78, 0.24)) drop-shadow(0 1px 2px rgba(6, 28, 78, 0.14));
  transition: transform 0.26s cubic-bezier(0.34, 1.56, 0.64, 1);
}
.app-tile:hover .app-tile-art {
  transform: scale(1.07);
}

.app-tile.is-home {
  gap: 6px;
  width: var(--icon-sz);
}
.app-tile.is-home .app-tile-box {
  width: var(--icon-sz);
  height: var(--icon-sz);
  border-radius: 21px;
}
.app-tile.is-home .app-tile-label {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  height: 22px;
  padding: 0 9px;
  border-radius: 999px;
  background: rgba(248, 253, 255, 0.86);
  backdrop-filter: blur(8px) saturate(160%);
  border: 1px solid rgba(112, 190, 252, 0.56);
  box-shadow: 0 2px 8px rgba(8, 42, 106, 0.14);
  font-size: 12.5px;
  font-weight: 800;
  letter-spacing: 0.02em;
  color: #082454;
  text-shadow: none;
}
.shittim-pane[data-theme='night'] .app-tile.is-home .app-tile-label {
  background: rgba(10, 30, 74, 0.72);
  border-color: rgba(120, 200, 255, 0.36);
  color: #eef8ff;
  text-shadow: 0 1px 2px rgba(4, 18, 52, 0.55);
}

.app-tile.is-dock {
  gap: 4px;
}
.app-tile.is-dock .app-tile-box {
  width: 62px;
  height: 62px;
  border-radius: 17px;
  backdrop-filter: none;
  background:
    radial-gradient(100% 90% at 24% 16%, rgba(255, 255, 255, 0.28) 0%, rgba(232, 246, 255, 0.1) 52%, rgba(12, 48, 120, 0.08) 100%),
    linear-gradient(
      155deg,
      color-mix(in srgb, var(--app-g1) 16%, transparent) 0%,
      color-mix(in srgb, var(--app-g2) 22%, rgba(8, 42, 114, 0.1)) 100%
    );
  box-shadow:
    inset 0 1.5px 2px rgba(255, 255, 255, 0.88),
    inset 0 -1.5px 4px rgba(8, 42, 114, 0.14),
    0 8px 16px rgba(8, 36, 94, 0.14);
}
.app-tile.is-dock .app-tile-art {
  width: 110%;
  height: 110%;
}
.app-tile.is-dock .app-tile-label {
  font-size: 12px;
  font-weight: 850;
  color: #061c46;
  text-shadow: 0 1px 8px rgba(255, 255, 255, 0.9), 0 0 2px rgba(255, 255, 255, 0.8);
}
.shittim-pane[data-theme='night'] .app-tile.is-dock .app-tile-box {
  background: linear-gradient(152deg, rgba(26, 52, 112, 0.78) 0%, rgba(12, 28, 68, 0.68) 100%);
}
.shittim-pane[data-theme='night'] .app-tile.is-dock .app-tile-label {
  color: #eaf6ff;
  text-shadow: 0 1px 4px rgba(2, 8, 28, 0.8);
}

.app-tile.is-compact {
  gap: 4px;
}
.app-tile.is-compact .app-tile-box {
  width: 46px;
  height: 46px;
  border-radius: 14px;
  backdrop-filter: none;
  background:
    radial-gradient(100% 90% at 24% 16%, rgba(255, 255, 255, 0.28) 0%, rgba(232, 246, 255, 0.1) 54%, rgba(12, 48, 120, 0.08) 100%),
    linear-gradient(
      155deg,
      color-mix(in srgb, var(--app-g1) 16%, transparent) 0%,
      color-mix(in srgb, var(--app-g2) 22%, rgba(8, 42, 114, 0.1)) 100%
    );
  box-shadow:
    inset 0 1.2px 1.8px rgba(255, 255, 255, 0.86),
    inset 0 -1.2px 3px rgba(8, 42, 114, 0.14),
    0 6px 12px rgba(10, 44, 102, 0.12);
}
.app-tile.is-compact .app-tile-art {
  width: 112%;
  height: 112%;
  filter: drop-shadow(0 3px 5px rgba(6, 26, 72, 0.22));
}
.app-tile.is-compact .app-tile-label {
  font-size: 12px;
  font-weight: 850;
  color: #061c46;
  text-shadow: 0 1px 8px rgba(255, 255, 255, 0.9), 0 0 2px rgba(255, 255, 255, 0.8);
}
.shittim-pane[data-theme='night'] .app-tile.is-compact .app-tile-box {
  background: linear-gradient(152deg, rgba(24, 48, 104, 0.78) 0%, rgba(12, 26, 62, 0.7) 100%);
}
.shittim-pane[data-theme='night'] .app-tile.is-compact .app-tile-label {
  color: #e5f3ff;
  text-shadow: none;
}

.update-dot {
  position: absolute;
  top: -3px;
  right: -3px;
  z-index: 3;
  width: 9px;
  height: 9px;
  border-radius: 50%;
  background: linear-gradient(145deg, #ff5d8f 0%, #ee2b62 100%);
  border: 1px solid rgba(255, 255, 255, 0.84);
  box-shadow: 0 2px 6px rgba(238, 43, 98, 0.42);
}
.app-tile-label {
  font-size: 12px;
  font-weight: 700;
  line-height: 1.15;
  white-space: nowrap;
}

/* 兼容原版 5 套图标皮肤 */
.shittim-pane[data-icon-style='academy-badge'] .app-tile-box {
  border-radius: 50%;
  box-shadow: inset 0 0 0 2px rgba(255, 255, 255, 0.56), 0 10px 20px rgba(14, 52, 108, 0.2);
}
.shittim-pane[data-icon-style='prism-card'] .app-tile-box {
  border-radius: 8px 20px 8px 20px;
  transform: skewY(-4deg);
}
.shittim-pane[data-icon-style='prism-card'] .app-tile-art {
  transform: skewY(4deg);
}
.shittim-pane[data-icon-style='corner-chip'] .app-tile-box {
  border-radius: 8px;
  outline: 1.5px solid rgba(114, 212, 255, 0.65);
  outline-offset: 2px;
}
.shittim-pane[data-icon-style='paper-sticker'] .app-tile-box {
  border: 2.5px solid #ffffff;
  border-radius: 15px;
  transform: rotate(-4deg);
  box-shadow: 2px 4px 0 rgba(10, 38, 92, 0.22);
}
.shittim-pane[data-icon-style='paper-sticker'] .app-tile:nth-child(even) .app-tile-box {
  transform: rotate(4deg);
}

/* 11 套流光微染色调色板 */
.tone-cyan {
  --app-g1: #28d0ff;
  --app-g2: #0072f5;
}
.tone-green {
  --app-g1: #32d98c;
  --app-g2: #0b9d68;
}
.tone-pink {
  --app-g1: #ff6b9d;
  --app-g2: #e62e6b;
}
.tone-teal {
  --app-g1: #26d4dc;
  --app-g2: #0a8ab0;
}
.tone-orange {
  --app-g1: #ff9442;
  --app-g2: #f05136;
}
.tone-rose {
  --app-g1: #ff628f;
  --app-g2: #9b51e0;
}
.tone-blue {
  --app-g1: #38b6ff;
  --app-g2: #0066ff;
}
.tone-violet {
  --app-g1: #9b7aff;
  --app-g2: #5842e3;
}
.tone-amber {
  --app-g1: #ffc242;
  --app-g2: #e38608;
}
.tone-slate {
  --app-g1: #8ca1bf;
  --app-g2: #4a5e7a;
}
</style>
