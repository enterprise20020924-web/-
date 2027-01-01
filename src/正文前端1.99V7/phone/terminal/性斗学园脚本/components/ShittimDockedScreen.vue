<template>
  <div
    ref="paneRef"
    class="shittim-pane"
    :data-theme="theme === 'midnight' ? 'night' : 'day'"
    :data-glass="glassPreset"
    :data-icon-style="iconStyle"
    :data-surface="surface"
    :data-active="String(homeActive)"
    :data-clean="String(cleanMode)"
    :data-countdown="String(countdownActive)"
    @pointerenter="handlePanePointerEnter"
    @pointerleave="handlePanePointerLeave"
  >
    <div ref="backgroundRef" class="live-bg-layer">
      <img v-if="customWallpaperSrc" class="live-video" :src="customWallpaperSrc" alt="" />
      <video
        v-else-if="defaultWallpaper && wallpaperMovie"
        :key="wallpaperMovie"
        ref="videoRef"
        class="live-video"
        :poster="wallpaperPoster"
        preload="none"
        muted
        loop
        playsinline
      ></video>
      <img v-else-if="wallpaperPoster" class="live-video" :src="wallpaperPoster" alt="" />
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
        <div class="lock-skyrail" aria-hidden="true">
          <ShittimLockPrism variant="skyrail" />
        </div>

        <header ref="lockHudTopRef" class="hud-top">
          <div class="hud-row-primary">
            <button type="button" class="hud-clock" title="查看学园状态" @pointerenter="schedulePhonePagePrewarm('dashboard')" @pointerleave="cancelPhonePagePrewarm()" @pointerdown="preparePhonePage('dashboard')" @click="openApp('dashboard')">
              <FlightClock :value="timeParts.join(':')" />
            </button>

            <div class="hud-primary-right">
              <div class="hud-id-line">
                <ShittimLockPrism variant="hud-chip" />
                <span class="hud-date">{{ dateText }}</span>
                <i class="hud-dot" aria-hidden="true"></i>
                <strong class="hud-name">{{ userName }}</strong>
              </div>

              <div class="hud-plate-row">
                <div class="hud-readout">
                  <ShittimLockPrism variant="hud-chip" />
                  <button type="button" class="readout-seg" title="查看档案" @pointerenter="schedulePhonePagePrewarm('profile')" @pointerleave="cancelPhonePagePrewarm()" @pointerdown="preparePhonePage('profile')" @click="openApp('profile')">
                    <small>LV</small><strong>{{ level }}</strong
                    ><span class="rank-diamond">
                      <svg class="rank-prism-svg" viewBox="0 0 26 20" preserveAspectRatio="none" aria-hidden="true">
                        <path class="rank-prism-back" d="M5.8 2.4H25.2L21.8 19.2H2.4Z" />
                        <path class="rank-prism-face" d="M4.4 0.8H23.8L20.4 17.6H1Z" vector-effect="non-scaling-stroke" />
                        <path class="rank-prism-blade" d="M4.4 0.8H8L4.6 17.6H1Z" />
                      </svg>
                      <span>{{ shortRank }}</span>
                    </span>
                  </button>
                  <i class="readout-slash" aria-hidden="true"></i>
                  <button type="button" class="readout-seg" title="查看天海信用点" @pointerenter="schedulePhonePagePrewarm('inventory')" @pointerleave="cancelPhonePagePrewarm()" @pointerdown="preparePhonePage('inventory')" @click="openApp('inventory')">
                    <strong>{{ formattedCredits }}</strong
                    ><small>CP</small>
                  </button>
                </div>

                <div class="hud-tool-pill">
                  <ShittimLockPrism variant="hud-chip" />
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
                      <rect x="5.6" y="4.4" width="3.1" height="11.2" rx="0.6" fill="currentColor" stroke="none" />
                      <rect x="11.3" y="4.4" width="3.1" height="11.2" rx="0.6" fill="currentColor" stroke="none" />
                    </svg>
                  </button>
                </div>
              </div>
            </div>
          </div>

          <div class="hud-row-secondary">
            <button type="button" class="hud-loc-card" @pointerenter="schedulePhonePagePrewarm('map')" @pointerleave="cancelPhonePagePrewarm()" @pointerdown="preparePhonePage('map')" @click="openApp('map')">
              <span class="hud-card-glass" aria-hidden="true"></span>
              <ShittimLockPrism variant="crystal-card" accent="cyan" />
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
              @pointerenter="schedulePhonePagePrewarm('dashboard')"
              @pointerleave="cancelPhonePagePrewarm()"
              @pointerdown="preparePhonePage('dashboard')"
              @click="openApp('dashboard')"
            >
              <span class="hud-card-glass" aria-hidden="true"></span>
              <ShittimLockPrism variant="crystal-card" accent="dual" />
              <span class="vital-row">
                <em>耐力</em>
                <span class="vital-gauge-wrap">
                  <ShittimKineticGauge
                    :value="formattedStamina"
                    :max="formattedMaxStamina"
                    tone="stamina"
                    :segments="5"
                    aria-hidden="true"
                  />
                </span>
                <b>{{ formattedStamina }}/{{ formattedMaxStamina }}</b>
              </span>
              <span class="vital-row">
                <em>快感</em>
                <span class="vital-gauge-wrap">
                  <ShittimKineticGauge
                    :value="formattedPleasure"
                    :max="formattedMaxPleasure"
                    tone="pleasure"
                    :segments="5"
                    aria-hidden="true"
                  />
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
            <ShittimLockPrism variant="octa-chip" dock="left" />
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
            <ShittimLockPrism variant="octa-chip" dock="right" />
            <span class="edge-cue-bar" aria-hidden="true"></span>
            <svg class="ic" viewBox="0 0 20 20">
              <path d="M10.4 5.2 5.6 10l4.8 4.8M15.4 5.2 10.6 10l4.8 4.8" />
            </svg>
          </button>
        </div>

        <div ref="lockDockWrapRef" class="lock-dock-wrap" aria-label="锁屏快捷栏与页面切换">
          <div class="lock-bar">
            <span class="lock-bar-glass" aria-hidden="true"></span>
            <ShittimLockPrism variant="dock-chassis" />

            <AirmailNotice :preview="backstreetPreview" @pointerenter="schedulePhonePagePrewarm('backstreet')" @pointerleave="cancelPhonePagePrewarm()" @pointerdown="preparePhonePage('backstreet')" @click="openApp('backstreet')" />

            <div class="lock-quick-row">
              <button
                v-for="item in lockQuickItems"
                :key="item.key"
                type="button"
                class="app-tile is-compact"
                :class="item.tone"
                @pointerenter="schedulePhonePagePrewarm(item.key)"
                @pointerleave="cancelPhonePagePrewarm()"
                @pointerdown="preparePhonePage(item.key)"
                @click="openApp(item.key)"
              >
                <span class="app-tile-box">
                  <ShittimLockPrism variant="tile-pedestal" :icon-style="iconStyle" />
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
              <ShittimLockPrism variant="swipe-rail" />
              <button type="button" data-drag-handle="1" title="右滑进入个人档案" @pointerdown="loadInfo()" @click="swipeTo('info')">
                <svg class="ic" viewBox="0 0 20 20" aria-hidden="true"><path d="m4.6 5.2 4.8 4.8-4.8 4.8m5-9.6 4.8 4.8-4.8 4.8" /></svg>
                <span>个人档案</span>
                <b v-if="personalInfo?.turnUpdateCount" class="lock-rail-count">
                  <svg class="lock-rail-badge-svg" viewBox="0 0 22 16" preserveAspectRatio="none" aria-hidden="true">
                    <path d="M4.2 0.8H21.2L17.8 15.2H0.8Z" vector-effect="non-scaling-stroke" />
                  </svg>
                  <span>{{ personalInfo.turnUpdateCount }}</span>
                </b>
              </button>
              <svg class="lock-rail-pager" width="46" height="8" viewBox="0 0 46 8" role="img" aria-label="第 2 页，锁屏">
                <g transform="skewX(-10)">
                  <rect class="rail-seg-side" x="2.4" y="2" width="6.6" height="4" rx="2" />
                  <rect class="rail-seg-active" x="12.2" y="1.3" width="21.6" height="5.4" rx="2.7" />
                  <rect class="rail-seg-side" x="37" y="2" width="6.6" height="4" rx="2" />
                </g>
              </svg>
              <button type="button" data-drag-handle="1" title="左滑进入完整桌面" @click="swipeTo('unlocked')">
                <span>完整桌面</span>
                <svg class="ic" viewBox="0 0 20 20" aria-hidden="true"><path d="M10.4 5.2 5.6 10l4.8 4.8M15.4 5.2 10.6 10l4.8 4.8" /></svg>
              </button>
            </nav>
          </div>
        </div>
      </section>

      <section ref="layerDesktopRef" class="stage-layer layer-desktop" :inert="surface !== 'unlocked'" aria-label="手机主屏幕">
        <header ref="deskTopRef" class="desk-top">
          <div class="desk-top-left">
            <button type="button" class="desk-time-btn" title="查看学园状态" @pointerenter="schedulePhonePagePrewarm('dashboard')" @pointerleave="cancelPhonePagePrewarm()" @pointerdown="preparePhonePage('dashboard')" @click="openApp('dashboard')">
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
                <g transform="skewX(-8)">
                  <rect x="1.6" y="9" width="2.2" height="3.8" rx="0.9" fill="currentColor" opacity="0.72" />
                  <rect x="5.2" y="6.8" width="2.2" height="6" rx="0.9" fill="currentColor" opacity="0.82" />
                  <rect x="8.8" y="4.4" width="2.2" height="8.4" rx="0.9" fill="currentColor" opacity="0.92" />
                  <rect x="12.4" y="2" width="2.2" height="10.8" rx="0.9" fill="currentColor" />
                </g>
                <rect
                  x="18.2"
                  y="2.3"
                  width="16.2"
                  height="9.4"
                  rx="2.8"
                  fill="none"
                  stroke="currentColor"
                  stroke-width="1.2"
                  opacity="0.9"
                />
                <rect x="20" y="4.1" width="11.4" height="5.8" rx="1.4" fill="#24e2f8" />
                <rect x="35.3" y="4.9" width="1.6" height="4.2" rx="0.8" fill="currentColor" opacity="0.8" />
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
                <rect x="4.5" y="9" width="11" height="8" rx="2.2" fill="currentColor" fill-opacity="0.14" />
                <path d="M7 9V6.6a3 3 0 1 1 6 0V9" />
              </svg>
            </button>
          </div>
        </header>

        <div ref="homeBodyRef" class="phone-home-body">
          <div class="home-bento-grid">
            <!-- 4×2 液态水晶学员状态大组件 -->
            <section ref="deskHeroCardRef" class="desk-hero-card" aria-label="学员状态小组件">
              <ShittimLockPrism variant="bento-card" />
              <svg class="pass-band" viewBox="0 0 400 64" preserveAspectRatio="none" aria-hidden="true">
                <path d="M0 0H400V64H0Z" fill="#062590" />
                <path d="M0 0H268L203 58 0 63Z" fill="#0c47df" />
                <path d="M210 0H362L150 60Z" fill="#4489ff" opacity=".56"/>
                <path d="M351 11 400 0 375 24 369 17Z" fill="#fff"/>
                <path d="M365 16 400 0 369 17 365 26Z" fill="#36f6ff"/>
                <path d="M70 64Q382 59 365 18" fill="none" stroke="#a1ecff" stroke-opacity=".38"/>
                <path d="M0 63 282 60 175 64H0Z" fill="#4af7ff" />
              </svg>
              <div class="dh-top">
                <button type="button" class="dh-profile-btn" @pointerenter="schedulePhonePagePrewarm('profile')" @pointerleave="cancelPhonePagePrewarm()" @pointerdown="preparePhonePage('profile')" @click="openApp('profile')">
                  <span class="dh-rank-crest">
                    <svg class="dh-rank-prism" viewBox="0 0 42 36" preserveAspectRatio="none" aria-hidden="true">
                      <path class="dh-rank-back" d="M8.6 4.4H40.2L34.6 34.2H3Z" />
                      <path class="dh-rank-face" d="M6.6 1.8H38.2L32.6 31.6H1Z" vector-effect="non-scaling-stroke" />
                      <path class="dh-rank-blade" d="M6.6 1.8H13.2L7.6 31.6H1Z" />
                      <path class="dh-rank-glint" d="M8.2 3.2H36.2" fill="none" stroke-linecap="round" vector-effect="non-scaling-stroke" />
                    </svg>
                    <b>{{ shortRank }}</b>
                  </span>
                  <span class="dh-profile-copy">
                    <span class="dh-name-line">
                      <strong>{{ userName }}</strong>
                      <em class="dh-lv">Lv.{{ level }}</em>
                    </span>
                    <small>{{ identitySubtitle }}</small>
                  </span>
                </button>
                <button type="button" class="dh-cp-box" title="查看天海信用点与背包" @pointerenter="schedulePhonePagePrewarm('inventory')" @pointerleave="cancelPhonePagePrewarm()" @pointerdown="preparePhonePage('inventory')" @click="openApp('inventory')">
                  <small>信用点</small>
                  <strong>{{ formattedCredits }}<em>CP</em></strong>
                </button>
              </div>

              <button type="button" class="dh-gauges" title="点击进入详细状态" @pointerenter="schedulePhonePagePrewarm('dashboard')" @pointerleave="cancelPhonePagePrewarm()" @pointerdown="preparePhonePage('dashboard')" @click="openApp('dashboard')">
                <div class="dh-gauge-row">
                  <span class="dh-g-label">耐力</span>
                  <span class="dh-g-meter">
                    <ShittimKineticGauge
                      :value="formattedStamina"
                      :max="formattedMaxStamina"
                      tone="stamina"
                      :segments="5"
                      aria-hidden="true"
                    />
                  </span>
                  <span class="dh-g-val">
                    <b>{{ formattedStamina }}</b> / {{ formattedMaxStamina }}
                  </span>
                </div>
                <div class="dh-gauge-row">
                  <span class="dh-g-label">快感</span>
                  <span class="dh-g-meter">
                    <ShittimKineticGauge
                      :value="formattedPleasure"
                      :max="formattedMaxPleasure"
                      tone="pleasure"
                      :segments="5"
                      aria-hidden="true"
                    />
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

            <!-- 2×2 透光蓝宝石液态水晶后街方卡 -->
            <div ref="deskSquareWidgetRef" class="bento-square-widget">
              <ShittimLockPrism variant="bento-card" />
              <svg class="postmark" viewBox="0 0 158 112" preserveAspectRatio="xMaxYMax meet" fill="none" aria-hidden="true">
                <g transform="rotate(-17 107 62)" stroke="currentColor">
                  <circle cx="107" cy="62" r="45" stroke-width="3"/>
                  <circle cx="107" cy="62" r="37" stroke-width=".8"/>
                  <circle cx="107" cy="62" r="41" stroke-dasharray="1 6" stroke-width="2"/>
                  <path d="M79 53 132 48 112 81 104 64Z" fill="currentColor"/>
                  <path d="M99 63 132 48 104 65 100 76Z" fill="white"/>
                  <path d="M0 45C27 30 43 75 76 58M0 55C27 40 43 85 76 68M0 65C27 50 43 95 76 78" stroke-width="2"/>
                </g>
              </svg>
              <button type="button" class="bsw-main" @pointerenter="schedulePhonePagePrewarm('backstreet')" @pointerleave="cancelPhonePagePrewarm()" @pointerdown="preparePhonePage('backstreet')" @click="openApp('backstreet')">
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
                  <b v-if="backstreetPreview.count > 0" class="mw-badge"><span>{{ backstreetPreview.count }}</span></b>
                </span>
                <span class="bsw-sender">
                  <i class="bsw-avatar" aria-hidden="true">{{ backstreetPreview.avatarChar }}</i>
                  <strong>{{ backstreetPreview.sender }}</strong>
                  <small>{{ backstreetPreview.time }}</small>
                </span>
                <span class="bsw-msg">{{ backstreetPreview.text }}</span>
              </button>

              <button type="button" class="bsw-loc-foot" @pointerenter="schedulePhonePagePrewarm('map')" @pointerleave="cancelPhonePagePrewarm()" @pointerdown="preparePhonePage('map')" @click="openApp('map')">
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
                @pointerenter="schedulePhonePagePrewarm(item.key)"
                @pointerleave="cancelPhonePagePrewarm()"
                @pointerdown="preparePhonePage(item.key)"
                @click="openApp(item.key)"
              >
                <span class="app-tile-box">
                  <ShittimLockPrism variant="tile-pedestal" :icon-style="iconStyle" />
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
                @pointerenter="schedulePhonePagePrewarm(item.key)"
                @pointerleave="cancelPhonePagePrewarm()"
                @pointerdown="preparePhonePage(item.key)"
                @click="openApp(item.key)"
              >
                <span class="app-tile-box">
                  <ShittimLockPrism variant="tile-pedestal" :icon-style="iconStyle" />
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

        <!-- 底部轻透水晶三段指示条 + 4 图标液态水晶浮坞 + 冷青折射回锁条 -->
        <footer ref="deskFloatDockWrapRef" class="phone-bottom-chrome">
          <div class="phone-page-dots" aria-label="页面切换指示">
            <button type="button" class="page-dot-lock" title="个人档案" aria-label="个人档案" @pointerdown="loadInfo()" @click="swipeTo('info')">
              <svg class="ic" viewBox="0 0 20 20" aria-hidden="true">
                <path d="M3 3h13l1 2v12H3Z" /><circle cx="8" cy="8" r="1.7" />
                <path d="M5.2 13a3 3 0 0 1 5.6 0m1.8-5h2m-2 3h2" />
              </svg>
              <span v-if="handheld">档案</span>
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
              <span v-if="handheld">锁屏</span>
            </button>
            <span class="page-dot-active" aria-current="page" aria-label="完整桌面"></span>
          </div>

          <nav class="phone-float-dock" aria-label="底部常驻应用坞">
            <span class="phone-float-dock-glass" aria-hidden="true"></span>
            <ShittimLockPrism variant="dock-chassis" />
            <button
              v-for="item in homeDockItems"
              :key="item.key"
              type="button"
              class="app-tile is-dock"
              :class="item.tone"
              @pointerenter="schedulePhonePagePrewarm(item.key)"
              @pointerleave="cancelPhonePagePrewarm()"
              @pointerdown="preparePhonePage(item.key)"
              @click="openApp(item.key)"
            >
              <span class="app-tile-box">
                <ShittimLockPrism variant="tile-pedestal" :icon-style="iconStyle" />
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
      <ShittimLockPrism variant="octa-chip" dock="float" />
      <svg class="ic" viewBox="0 0 20 20">
        <path
          d="M3 3l14 14M8.4 8.5a2.3 2.3 0 0 0 3.1 3.1M5.6 5.8C3.5 7.2 2.2 10 2.2 10s3 5.2 7.8 5.2c1.4 0 2.7-.4 3.8-1M9.2 4.9c.3 0 .5-.1.8-.1 4.8 0 7.8 5.2 7.8 5.2a13 13 0 0 1-2.2 2.7"
        />
      </svg>
      <span>显示锁屏界面</span>
    </button>
  </div>
</template>

<script lang="ts">
import { computed as prismComputed, defineComponent, h, ref as prismRef, useId as prismUseId, type PropType, type VNodeArrayChildren } from 'vue';
import { observeSvgSize, useSharedSvgDefinition } from '../../../../vector/svg-size-observer';

export type ShittimGlassPreset = 'clear' | 'balanced' | 'readable';

export interface ShittimBackstreetPreview {
  sender: string;
  avatarChar: string;
  text: string;
  time: string;
  count: number;
}

export type ShittimLockPrismVariant =
  | 'skyrail'
  | 'hud-chip'
  | 'crystal-card'
  | 'bento-card'
  | 'dock-chassis'
  | 'tile-pedestal'
  | 'swipe-rail'
  | 'octa-chip';

const prismSheenDef = {
  id: 'sh-lp-sheen',
  markup:
    '<linearGradient x1="0" y1="0" x2="0.88" y2="1"><stop offset="0%" stop-color="#ffffff" stop-opacity=".38"/><stop offset="42%" stop-color="#e4fbff" stop-opacity=".12"/><stop offset="76%" stop-color="#24e2f8" stop-opacity=".04"/><stop offset="100%" stop-color="#ffffff" stop-opacity="0"/></linearGradient>',
};


const prismRimDef = {
  id: 'sh-lp-rim',
  markup:
    '<linearGradient x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#ffffff" stop-opacity=".95"/><stop offset="44%" stop-color="#e2fbff" stop-opacity=".58"/><stop offset="78%" stop-color="#24e2f8" stop-opacity=".5"/><stop offset="100%" stop-color="#ffffff" stop-opacity=".78"/></linearGradient>',
};

const PRISM_INIT_DIMS = {
  skyrail: { width: 420, height: 4 },
  'hud-chip': { width: 156, height: 32 },
  'crystal-card': { width: 204, height: 54 },
  'bento-card': { width: 396, height: 168 },
  'dock-chassis': { width: 416, height: 146 },
  'tile-pedestal': { width: 48, height: 48 },
  'swipe-rail': { width: 396, height: 26 },
  'octa-chip': { width: 128, height: 32 },
} as const;

const PRISM_MIN_DIMS = {
  skyrail: { w: 120, h: 4 },
  'hud-chip': { w: 46, h: 20 },
  'crystal-card': { w: 108, h: 42 },
  'bento-card': { w: 140, h: 96 },
  'dock-chassis': { w: 250, h: 112 },
  'tile-pedestal': { w: 48, h: 48 },
  'swipe-rail': { w: 190, h: 20 },
  'octa-chip': { w: 14, h: 24 },
} as const;

const p1 = (n: number) => +Math.max(0, n).toFixed(1);

function buildRoundedRect(l: number, t: number, r: number, b: number, radius: number): string {
  const x0 = p1(l);
  const y0 = p1(t);
  const x1 = p1(Math.max(x0 + 4, r));
  const y1 = p1(Math.max(y0 + 4, b));
  const cr = p1(Math.max(0, Math.min(radius, (x1 - x0) * 0.5, (y1 - y0) * 0.5)));
  if (cr <= 0.2) {
    return `M${x0} ${y0}H${x1}V${y1}H${x0}Z`;
  }
  return `M${p1(x0 + cr)} ${y0}H${p1(x1 - cr)}A${cr} ${cr} 0 0 1 ${x1} ${p1(y0 + cr)}V${p1(y1 - cr)}A${cr} ${cr} 0 0 1 ${p1(x1 - cr)} ${y1}H${p1(x0 + cr)}A${cr} ${cr} 0 0 1 ${x0} ${p1(y1 - cr)}V${p1(y0 + cr)}A${cr} ${cr} 0 0 1 ${p1(x0 + cr)} ${y0}Z`;
}

function buildTopHighlightArc(l: number, t: number, r: number, b: number, radius: number): string {
  const x0 = p1(l);
  const y0 = p1(t);
  const x1 = p1(Math.max(x0 + 6, r));
  const y1 = p1(Math.max(y0 + 4, b));
  const cr = p1(Math.max(1, Math.min(radius, (x1 - x0) * 0.46, (y1 - y0) * 0.46)));
  const yEnd = p1(y0 + cr * 0.68);
  return `M${p1(x0 + cr * 0.3)} ${yEnd}A${cr} ${cr} 0 0 1 ${p1(x0 + cr)} ${y0}H${p1(x1 - cr)}A${cr} ${cr} 0 0 1 ${p1(x1 - cr * 0.3)} ${yEnd}`;
}

export const ShittimLockPrism = defineComponent({
  name: 'ShittimLockPrism',
  props: {
    variant: {
      type: String as PropType<ShittimLockPrismVariant>,
      required: true,
    },
    accent: {
      type: String as PropType<'cyan' | 'dual' | 'cobalt'>,
      default: 'cyan',
    },
    iconStyle: {
      type: String as PropType<'glass-tile' | 'academy-badge' | 'prism-card' | 'corner-chip' | 'paper-sticker'>,
      default: 'glass-tile',
    },
    dock: {
      type: String as PropType<'float' | 'left' | 'right'>,
      default: 'float',
    },
  },
  setup(prismProps) {
    const clipId = `sh-lp-clip-${prismUseId().replace(/[^a-zA-Z0-9_-]/g, '')}`;
    const surface = prismRef<SVGSVGElement | null>(null);
    const observedSurface = prismComputed(() => (prismProps.variant === 'tile-pedestal' ? null : surface.value));
    const { width, height } = observeSvgSize(observedSurface, PRISM_INIT_DIMS[prismProps.variant]);

    useSharedSvgDefinition(surface, () => prismSheenDef);
    useSharedSvgDefinition(surface, () => prismRimDef);

    const viewW = prismComputed(() => {
      if (prismProps.variant === 'tile-pedestal') return 48;
      const min = PRISM_MIN_DIMS[prismProps.variant].w;
      const init = PRISM_INIT_DIMS[prismProps.variant].width;
      return Math.max(min, Math.round(width.value || init));
    });

    const viewH = prismComputed(() => {
      if (prismProps.variant === 'tile-pedestal') return 48;
      const min = PRISM_MIN_DIMS[prismProps.variant].h;
      const init = PRISM_INIT_DIMS[prismProps.variant].height;
      return Math.max(min, Math.round(height.value || init));
    });

    const nsStroke = { fill: 'none', 'vector-effect': 'non-scaling-stroke' } as const;

    return () => {
      const v = prismProps.variant;
      const w = viewW.value;
      const hVal = viewH.value;
      const children: VNodeArrayChildren = [];

      if (v === 'skyrail') {
        const x0 = p1(w * 0.04);
        const x1 = p1(w * 0.96);
        children.push(
          h('rect', { class: 'lp-skyrail-band', x: 0, y: 0, width: w, height: p1(Math.min(hVal, 2.2)) }),
          h('path', { ...nsStroke, class: 'lp-skyrail-glint', d: `M0 0.7H${w}` }),
          h('path', { ...nsStroke, class: 'lp-skyrail-edge', d: `M${x0} 1.6H${x1}`, 'stroke-linecap': 'round' }),
        );
      } else if (v === 'hud-chip') {
        const r = p1(w - 0.8);
        const b = p1(hVal - 0.8);
        const rad = 11.5;
        const hull = buildRoundedRect(0.8, 0.8, r, b, rad);
        const topArc = buildTopHighlightArc(1.6, 1.4, p1(r - 0.8), p1(b - 0.6), rad - 0.8);
        const fy = p1(Math.max(5, hVal * 0.25));
        const fh = p1(Math.max(6, hVal - fy * 2));
        children.push(
          h('defs', [h('clipPath', { id: clipId }, [h('path', { d: hull })])]),
          h('path', { class: 'lp-chip-face', d: hull }),
          h('g', { 'clip-path': `url(#${clipId})` }, [
            h('rect', { x: 0.8, y: 0.8, width: p1(w - 1.6), height: p1(hVal - 1.6), fill: `url(#${prismSheenDef.id})` }),
            h('rect', { class: 'lp-left-filament', x: 1.2, y: fy, width: 1.8, height: fh, rx: 0.9 }),
            h('path', { ...nsStroke, class: 'lp-top-arc', d: topArc, 'stroke-linecap': 'round' }),
          ]),
          h('path', { ...nsStroke, class: 'lp-rim', d: hull }),
        );
      } else if (v === 'crystal-card') {
        const r = p1(w - 0.8);
        const b = p1(hVal - 0.8);
        const rad = 13.5;
        const hull = buildRoundedRect(0.8, 0.8, r, b, rad);
        const topArc = buildTopHighlightArc(1.8, 1.5, p1(r - 1), p1(b - 0.8), rad - 1);
        const fy = p1(Math.max(8, hVal * 0.24));
        const fh = p1(Math.max(12, hVal - fy * 2));
        children.push(
          h('defs', [h('clipPath', { id: clipId }, [h('path', { d: hull })])]),
          h('path', { class: 'lp-card-face', d: hull }),
          h('g', { 'clip-path': `url(#${clipId})` }, [
            h('rect', { x: 0.8, y: 0.8, width: p1(w - 1.6), height: p1(hVal - 1.6), fill: `url(#${prismSheenDef.id})` }),
            h('rect', { class: 'lp-left-filament', x: 1.2, y: fy, width: 2, height: fh, rx: 1 }),
            h('path', { ...nsStroke, class: 'lp-top-arc', d: topArc, 'stroke-linecap': 'round' }),
          ]),
          h('path', { ...nsStroke, class: 'lp-card-rim', d: hull }),
        );
      } else if (v === 'dock-chassis') {
        const r = p1(w - 0.8);
        const b = p1(hVal - 0.8);
        const rad = 20;
        const hull = buildRoundedRect(0.8, 0.8, r, b, rad);
        const topArc = buildTopHighlightArc(2, 1.6, p1(r - 1.2), p1(b - 1), rad - 1.2);
        const glowL = p1(Math.max(24, w * 0.2));
        const glowR = p1(Math.min(w - 24, w * 0.8));
        children.push(
          h('defs', [h('clipPath', { id: clipId }, [h('path', { d: hull })])]),
          h('path', { class: 'lp-dock-face', d: hull }),
          h('g', { 'clip-path': `url(#${clipId})` }, [
            h('rect', { x: 0.8, y: 0.8, width: p1(w - 1.6), height: p1(hVal - 1.6), fill: `url(#${prismSheenDef.id})` }),
            h('path', { ...nsStroke, class: 'lp-top-arc', d: topArc, 'stroke-linecap': 'round' }),
            h('path', { ...nsStroke, class: 'lp-dock-bot-glow', d: `M${glowL} ${p1(b - 0.8)}H${glowR}`, 'stroke-linecap': 'round' }),
          ]),
          h('path', { ...nsStroke, class: 'lp-dock-rim', d: hull }),
        );
      } else if (v === 'tile-pedestal') {
        const pedRadius =
          prismProps.iconStyle === 'academy-badge'
            ? 19
            : prismProps.iconStyle === 'prism-card'
              ? 12
              : prismProps.iconStyle === 'corner-chip'
                ? 11.5
                : prismProps.iconStyle === 'paper-sticker'
                  ? 14
                  : 13.5;
        const pedHull = buildRoundedRect(2, 2, 46, 46, pedRadius);
        const pedShadow = buildRoundedRect(2.4, 3.2, 45.6, 46.8, pedRadius);
        const pedArc = buildTopHighlightArc(3.1, 3, 44.9, 44.9, Math.max(4, pedRadius - 1.1));
        const innerNodes: VNodeArrayChildren = [
          h('path', { class: 'lp-ped-sheen', d: 'M2 2H35C24.5 13.5 14 23 2 31.5Z', fill: `url(#${prismSheenDef.id})` }),
        ];
        if (prismProps.iconStyle === 'prism-card') {
          innerNodes.push(h('path', { class: 'lp-ped-prism-cut', d: 'M31 2H46V24L25 46H18Z' }));
        }
        if (prismProps.iconStyle === 'academy-badge') {
          innerNodes.push(h('circle', { cx: 24, cy: 24, r: 17.5, class: 'lp-ped-crest-ring', fill: 'none' }));
        }
        innerNodes.push(
          h('ellipse', { cx: 24, cy: 44.6, rx: 13, ry: 3.1, class: 'lp-ped-tone-haze' }),
          h('path', { class: 'lp-ped-tone-line', d: 'M14.2 44.7Q24 45.4 33.8 44.7', fill: 'none', 'stroke-linecap': 'round' }),
          h('path', { class: 'lp-ped-arc', d: pedArc, fill: 'none', 'stroke-linecap': 'round' }),
        );
        children.push(h('defs', [h('clipPath', { id: clipId }, [h('path', { d: pedHull })])]));
        if (prismProps.iconStyle === 'paper-sticker') {
          children.push(h('path', { class: 'lp-ped-sticker-shadow', d: buildRoundedRect(3.4, 3.8, 46.6, 47, pedRadius) }));
        }
        children.push(
          h('path', { class: 'lp-ped-shadow', d: pedShadow }),
          h('path', { class: 'lp-ped-face', d: pedHull }),
          h('g', { 'clip-path': `url(#${clipId})` }, innerNodes),
          h('path', { class: 'lp-ped-rim', d: pedHull, fill: 'none' }),
        );
      } else if (v === 'swipe-rail') {
        const lineL = p1(Math.max(8, w * 0.04));
        const lineR = p1(Math.min(w - 8, w * 0.96));
        children.push(
          h('path', { ...nsStroke, class: 'lp-rail-divider', d: `M${lineL} 0.8H${lineR}`, 'stroke-linecap': 'round' }),
        );
      } else if (v === 'octa-chip') {
        const r = p1(w - 0.8);
        const b = p1(hVal - 0.8);
        let hull = '';
        let topArc = '';
        if (prismProps.dock === 'left') {
          const cr = p1(Math.max(4, Math.min(11, (r - 0.5) * 0.72, (b - 0.8) * 0.46)));
          hull = `M0 0.8H${p1(r - cr)}A${cr} ${cr} 0 0 1 ${r} ${p1(0.8 + cr)}V${p1(b - cr)}A${cr} ${cr} 0 0 1 ${p1(r - cr)} ${b}H0Z`;
          topArc = `M0.8 1.6H${p1(r - cr)}A${p1(Math.max(2, cr - 0.8))} ${p1(Math.max(2, cr - 0.8))} 0 0 1 ${p1(r - 1.2)} ${p1(1.6 + cr * 0.6)}`;
        } else if (prismProps.dock === 'right') {
          const cr = p1(Math.max(4, Math.min(11, (w - 1.3) * 0.72, (b - 0.8) * 0.46)));
          hull = `M${w} 0.8H${p1(0.8 + cr)}A${cr} ${cr} 0 0 0 0.8 ${p1(0.8 + cr)}V${p1(b - cr)}A${cr} ${cr} 0 0 0 ${p1(0.8 + cr)} ${b}H${w}Z`;
          topArc = `M${p1(w - 0.8)} 1.6H${p1(0.8 + cr)}A${p1(Math.max(2, cr - 0.8))} ${p1(Math.max(2, cr - 0.8))} 0 0 0 2 ${p1(1.6 + cr * 0.6)}`;
        } else {
          const cr = p1(Math.max(6, Math.min(16, (r - 0.8) * 0.5, (b - 0.8) * 0.5)));
          hull = buildRoundedRect(0.8, 0.8, r, b, cr);
          topArc = buildTopHighlightArc(1.8, 1.5, p1(r - 1), p1(b - 0.8), Math.max(4, cr - 1));
        }
        children.push(
          h('defs', [h('clipPath', { id: clipId }, [h('path', { d: hull })])]),
          h('path', { class: 'lp-octa-face', d: hull }),
          h('g', { 'clip-path': `url(#${clipId})` }, [
            h('rect', { x: 0, y: 0.8, width: w, height: p1(hVal - 1.6), fill: `url(#${prismSheenDef.id})` }),
            h('path', { ...nsStroke, class: 'lp-top-arc', d: topArc, 'stroke-linecap': 'round' }),
          ]),
          h('path', { ...nsStroke, class: 'lp-octa-rim', d: hull }),
        );
      } else if (v === 'bento-card') {
        const r = p1(w - 0.8);
        const b = p1(hVal - 0.8);
        const rad = 19;
        const hull = buildRoundedRect(0.8, 0.8, r, b, rad);
        const topArc = buildTopHighlightArc(2, 1.5, p1(r - 1.2), p1(b - 1), rad - 1.2);
        const fy = p1(Math.max(18, hVal * 0.22));
        const fh = p1(Math.max(20, hVal - fy * 2));
        children.push(
          h('defs', [h('clipPath', { id: clipId }, [h('path', { d: hull })])]),
          h('g', { 'clip-path': `url(#${clipId})` }, [
            h('rect', { class: 'lp-bento-sheen', x: 0.8, y: 0.8, width: p1(w - 1.6), height: p1(hVal - 1.6), fill: `url(#${prismSheenDef.id})` }),
            h('rect', { class: 'lp-left-filament', x: 1.2, y: fy, width: 2, height: fh, rx: 1 }),
            h('path', { ...nsStroke, class: 'lp-top-arc', d: topArc, 'stroke-linecap': 'round' }),
          ]),
          h('path', { ...nsStroke, class: 'lp-card-rim', d: hull }),
        );
      }

      return h(
        'svg',
        {
          ref: surface,
          class: [
            'shittim-lock-prism',
            `is-${v}`,
            `is-accent-${prismProps.accent}`,
            `is-skin-${prismProps.iconStyle}`,
            `is-dock-${prismProps.dock}`,
          ],
          viewBox: `0 0 ${w} ${hVal}`,
          preserveAspectRatio: v === 'tile-pedestal' ? 'xMidYMid meet' : 'none',
          'aria-hidden': 'true',
          focusable: 'false',
        },
        children,
      );
    };
  },
});
</script>

<script setup lang="ts">
import { computed, defineAsyncComponent, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import { useHandset } from './handset';
import type { ShittimAppIconKey, ShittimSubscreenAssets } from '../../../subscreen-assets';
import type { ShittimPersonalInfoActions, ShittimPersonalInfoSnapshot } from '../../../personal-info-bridge';
import type { ShittimPersonalInfoBase } from './ShittimPersonalInfoScreen.vue';
import { cancelPhonePagePrewarm, loadOnce, preparePhonePage, schedulePhonePagePrewarm } from './phonePages';
import { createShittimThreeStage, type ShittimThreeStageHandle } from './ShittimThreeStage';
import ShittimKineticGauge from './shittim-ui/ShittimKineticGauge.vue';
import FlightClock from './FlightClock.vue';
import AirmailNotice from './AirmailNotice.vue';

const loadInfo = loadOnce(() => import(/* webpackChunkName: "phone-page-personal-info" */ './ShittimPersonalInfoScreen.vue'));
const ShittimPersonalInfoScreen = defineAsyncComponent(loadInfo);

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
const { handheld } = useHandset();

const emit = defineEmits<{
  'open-app': [page: ShittimAppIconKey];
  'preview-visible': [visible: boolean];
  'desktop-visible': [visible: boolean];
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
const wallpaperMovie = computed(() => props.theme === 'midnight' ? props.assets?.nightVideoUrl : props.assets?.videoUrl);
const wallpaperPoster = computed(() => props.theme === 'midnight' ? props.assets?.nightPosterUrl : props.assets?.posterUrl);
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
watch(() => homeActive.value && surface.value === 'unlocked', visible => emit('desktop-visible', visible));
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
const userPaused = ref(props.motionReduced);
watch(() => props.motionReduced, reduced => { userPaused.value = reduced; });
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

function formatCompactNum(val: number): string {
  const n = Number(val);
  if (!Number.isFinite(n)) return '0';
  return Number.isInteger(n) ? String(n) : n.toFixed(1).replace(/\.0$/, '');
}

const formattedPotential = computed(() => formatCompactNum(props.potential));
const formattedCharm = computed(() => formatCompactNum(props.charm));
const formattedLuck = computed(() => formatCompactNum(props.luck));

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
let lockMotionTimer: number | null = null;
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
let currentGlintDeg = 130;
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
  return !homeActive.value || userPaused.value || surface.value === 'info' ||
    (surface.value === 'locked' && !cleanMode.value && lockMotionTimer === null);
}

function stopLockMotion() {
  if (lockMotionTimer === null) return;
  getOwnerWin().clearTimeout(lockMotionTimer);
  lockMotionTimer = null;
  syncMediaPlayback();
}

function wakeLockMotion() {
  if (surface.value !== 'locked' || !homeActive.value || userPaused.value || cleanMode.value || !props.defaultWallpaper) return;
  const win = getOwnerWin();
  const idle = lockMotionTimer === null;
  if (lockMotionTimer !== null) win.clearTimeout(lockMotionTimer);
  lockMotionTimer = win.setTimeout(stopLockMotion, AUTO_STANDBY_DELAY_MS);
  if (idle) {
    syncWallpaper();
    wakeFrame();
  }
}

function syncMediaPlayback() {
  const video = videoRef.value;
  if (!video) return;
  const src = props.defaultWallpaper && wallpaperMovie.value;
  if (!src || isEnginePaused()) {
    if (!video.paused) video.pause();
  } else {
    if (video.getAttribute('src') !== src) video.src = src;
    if (!video.paused) return;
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
    stopLockMotion();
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
  }, handheld.value ? 18000 : AUTO_STANDBY_DELAY_MS);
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
  stopLockMotion();
  syncWallpaper();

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

  const animateWallpaper = threeStage && props.defaultWallpaper && !isEnginePaused();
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
  stopLockMotion();
  syncWallpaper();
  stageDirty = true;
  wakeFrame();
}

function toggleUserVideoPause() {
  userPaused.value = !userPaused.value;
  if (userPaused.value) stopLockMotion();
  else wakeLockMotion();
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
  wakeLockMotion();
}

function handlePanePointerLeave() {
  pointerInside = false;
  stopLockMotion();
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
    wakeLockMotion();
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
      wakeLockMotion();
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
  () => [props.active, props.defaultWallpaper, wallpaperMovie.value, props.assets?.threeRuntimeUrl, videoRef.value, props.motionReduced],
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
  homeActive.value = false;
  stopLockMotion();
  syncMediaPlayback();
  cancelPhonePagePrewarm();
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
  container: handset / size;
  --sk-blue: #087dff;
  --sk-cobalt: #1436a8;
  --sk-cyan: #24e2f8;
  --sk-red: #f03659;
  --sk-ease: cubic-bezier(0.16, 1, 0.3, 1);
  --sk-display: 'Bahnschrift', 'DIN Alternate', 'HarmonyOS Sans SC', 'Microsoft YaHei UI', sans-serif;
  --sk-body: 'MiSans', 'HarmonyOS Sans SC', 'Microsoft YaHei UI', sans-serif;
  --sk-sans: var(--sk-body);
  --sk-mono: 'Cascadia Code', 'Consolas', monospace;
  --pane-w: 480px;
  --video-pos-y: 46%;
  --auto-delay: 2500ms;

  --glint-deg: 130deg;
  --spot-x: 24%;
  --spot-y: 18%;
  --lg-card-top: rgba(255, 255, 255, 0.22);
  --lg-card-mid: rgba(236, 248, 255, 0.1);
  --lg-card-bot: rgba(214, 240, 255, 0.16);
  --lg-card-blur: 8px;
  --lg-card-sat: 146%;
  --lg-tray-bg: rgba(255, 255, 255, 0.28);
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

  /* 锁屏一期：苹果液态毛玻璃与轻什亭折射版日夜色板 */
  --lp-skyrail-fill: rgba(232, 249, 255, 0.34);
  --lp-skyrail-glint: rgba(255, 255, 255, 0.86);
  --lp-skyrail-edge: rgba(36, 226, 248, 0.42);
  --lp-chip-fill: rgba(246, 251, 255, 0.72);
  --lp-top-arc: rgba(255, 255, 255, 0.92);
  --lp-filament: rgba(36, 198, 248, 0.56);
  --lp-rim: rgba(255, 255, 255, 0.88);
  --lp-card-fill: rgba(246, 251, 255, 0.52);
  --lp-card-hover-fill: rgba(250, 253, 255, 0.64);
  --lp-dock-fill: rgba(246, 251, 255, 0.38);
  --lp-dock-bot-glow: rgba(36, 226, 248, 0.28);
  --lp-ped-fill: rgba(248, 252, 255, 0.34);
  --lp-ped-hover-fill: rgba(252, 254, 255, 0.46);
  --lp-ped-shadow: rgba(8, 24, 68, 0.1);
  --lp-ped-rim: rgba(255, 255, 255, 0.82);
  --lp-ped-arc: rgba(255, 255, 255, 0.86);
  --lp-rail-divider: rgba(255, 255, 255, 0.54);
  --lp-octa-fill: rgba(246, 251, 255, 0.66);
  --lp-octa-rim: rgba(36, 212, 248, 0.58);
  --sh-gauge-well: rgba(8, 20, 74, 0.15);
  --sh-gauge-rim: rgba(22, 56, 232, 0.36);
  --sh-gauge-tick: rgba(255, 255, 255, 0.8);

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
  --lp-dock-fill: rgba(246, 251, 255, 0.28);
  --lp-card-fill: rgba(246, 251, 255, 0.44);
  --lp-card-hover-fill: rgba(250, 253, 255, 0.54);
  --lp-chip-fill: rgba(246, 251, 255, 0.62);
  --lp-ped-fill: rgba(248, 252, 255, 0.26);
}

.shittim-pane[data-glass='readable'] {
  --lg-card-top: rgba(255, 255, 255, 0.56);
  --lg-card-mid: rgba(240, 250, 255, 0.44);
  --lg-card-bot: rgba(226, 244, 255, 0.5);
  --lg-card-blur: 14px;
  --lg-card-sat: 165%;
  --lg-tray-bg: rgba(255, 255, 255, 0.44);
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
  --lp-dock-fill: rgba(248, 252, 255, 0.5);
  --lp-card-fill: rgba(248, 252, 255, 0.66);
  --lp-card-hover-fill: rgba(252, 254, 255, 0.74);
  --lp-chip-fill: rgba(248, 252, 255, 0.82);
  --lp-ped-fill: rgba(248, 252, 255, 0.44);
}

.shittim-pane[data-theme='night'] {
  --lp-skyrail-fill: rgba(8, 22, 64, 0.42);
  --lp-skyrail-glint: rgba(164, 244, 255, 0.56);
  --lp-skyrail-edge: rgba(36, 226, 248, 0.44);
  --lp-chip-fill: rgba(9, 22, 64, 0.68);
  --lp-top-arc: rgba(186, 246, 255, 0.48);
  --lp-filament: rgba(36, 226, 248, 0.64);
  --lp-rim: rgba(92, 232, 255, 0.44);
  --lp-card-fill: rgba(9, 22, 64, 0.58);
  --lp-card-hover-fill: rgba(13, 30, 84, 0.68);
  --lp-dock-fill: rgba(8, 19, 54, 0.56);
  --lp-dock-bot-glow: rgba(36, 226, 248, 0.34);
  --lp-ped-fill: rgba(11, 26, 74, 0.46);
  --lp-ped-hover-fill: rgba(15, 36, 94, 0.58);
  --lp-ped-shadow: rgba(2, 8, 26, 0.34);
  --lp-ped-rim: rgba(116, 236, 255, 0.42);
  --lp-ped-arc: rgba(196, 248, 255, 0.52);
  --lp-rail-divider: rgba(132, 232, 255, 0.22);
  --lp-octa-fill: rgba(9, 22, 64, 0.68);
  --lp-octa-rim: rgba(36, 226, 248, 0.66);
  --sh-gauge-well: rgba(5, 14, 48, 0.64);
  --sh-gauge-rim: rgba(36, 226, 248, 0.48);
  --sh-gauge-tick: rgba(164, 232, 255, 0.54);
}
.shittim-pane[data-theme='night'][data-glass='clear'] {
  --lp-dock-fill: rgba(8, 19, 54, 0.46);
  --lp-card-fill: rgba(9, 22, 64, 0.5);
  --lp-card-hover-fill: rgba(12, 28, 78, 0.6);
}
.shittim-pane[data-theme='night'][data-glass='readable'] {
  --lp-dock-fill: rgba(9, 22, 64, 0.66);
  --lp-card-fill: rgba(11, 26, 74, 0.68);
  --lp-card-hover-fill: rgba(15, 34, 90, 0.76);
}

/* ShittimLockPrism 共享纯 SVG 液态水晶组件样式 */
.shittim-pane :deep(.shittim-lock-prism) {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  display: block;
  overflow: visible;
  pointer-events: none;
  z-index: 0;
}
.shittim-pane :deep(.lp-skyrail-band) { fill: var(--lp-skyrail-fill); }
.shittim-pane :deep(.lp-skyrail-glint) { stroke: var(--lp-skyrail-glint); stroke-width: 0.9; }
.shittim-pane :deep(.lp-skyrail-edge) { stroke: var(--lp-skyrail-edge); stroke-width: 0.9; }
.shittim-pane :deep(.lp-chip-face) { fill: var(--lp-chip-fill); transition: fill 0.18s ease; }
.shittim-pane :deep(.lp-top-arc) { stroke: var(--lp-top-arc); stroke-width: 0.95; }
.shittim-pane :deep(.lp-left-filament) { fill: var(--lp-filament); }
.shittim-pane :deep(.lp-rim) { stroke: var(--lp-rim); stroke-width: 1; }
.shittim-pane :deep(.lp-card-face) { fill: var(--lp-card-fill); transition: fill 0.18s ease; }
.shittim-pane :deep(.lp-card-rim) { stroke: url(#sh-lp-rim); stroke-width: 1; }
.shittim-pane[data-theme='night'] :deep(.lp-card-rim) { stroke: var(--lp-rim); }
.shittim-pane :deep(.lp-dock-face) { fill: var(--lp-dock-fill); }
.shittim-pane :deep(.lp-dock-bot-glow) { stroke: var(--lp-dock-bot-glow); stroke-width: 1.1; }
.shittim-pane :deep(.lp-dock-rim) { stroke: url(#sh-lp-rim); stroke-width: 1; }
.shittim-pane[data-theme='night'] :deep(.lp-dock-rim) { stroke: rgba(56, 226, 248, 0.48); }
.shittim-pane :deep(.lp-ped-sticker-shadow) { fill: rgba(8, 20, 74, 0.18); }
.shittim-pane :deep(.lp-ped-shadow) { fill: var(--lp-ped-shadow); }
.shittim-pane :deep(.lp-ped-face) { fill: var(--lp-ped-fill); transition: fill 0.2s ease; }
.shittim-pane :deep(.lp-ped-sheen) { opacity: 0.72; transition: opacity 0.2s ease; }
.shittim-pane :deep(.lp-ped-prism-cut) { fill: var(--app-g2, #1638e8); opacity: 0.1; }
.shittim-pane :deep(.lp-ped-crest-ring) { stroke: var(--app-g1, #24e2f8); stroke-width: 0.9; opacity: 0.46; }
.shittim-pane :deep(.lp-ped-tone-haze) {
  fill: var(--app-g1, #24e2f8);
  opacity: 0.22;
  transition: opacity 0.22s ease;
}
.shittim-pane :deep(.lp-ped-tone-line) {
  stroke: var(--app-g1, #24e2f8);
  stroke-width: 1.35;
  opacity: 0.72;
  transition: opacity 0.22s ease, stroke-width 0.22s ease;
}
.shittim-pane :deep(.lp-ped-arc) {
  stroke: var(--lp-ped-arc);
  stroke-width: 0.95;
  vector-effect: non-scaling-stroke;
  transition: opacity 0.22s ease;
}
.shittim-pane :deep(.lp-ped-rim) {
  stroke: var(--lp-ped-rim);
  stroke-width: 1;
  vector-effect: non-scaling-stroke;
  transition: stroke 0.2s ease, opacity 0.2s ease;
}
.shittim-pane :deep(.lp-bento-sheen) { opacity: 0.66; }
.shittim-pane :deep(.shittim-lock-prism.is-skin-corner-chip .lp-ped-rim) {
  stroke: color-mix(in srgb, var(--app-g1, #24e2f8) 46%, #ffffff);
  stroke-width: 1.2;
}
.shittim-pane :deep(.shittim-lock-prism.is-skin-paper-sticker .lp-ped-rim) { stroke: #ffffff; stroke-width: 1.85; }
.shittim-pane :deep(.lp-rail-divider) { stroke: var(--lp-rail-divider); stroke-width: 0.85; }
.shittim-pane :deep(.lp-octa-face) { fill: var(--lp-octa-fill); transition: fill 0.2s ease; }
.shittim-pane :deep(.lp-octa-rim) { stroke: var(--lp-octa-rim); stroke-width: 1; }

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
.shittim-pane[data-theme='night'] .live-bg-layer {
  background: #031658;
}
.shittim-pane[data-theme='night'] video.live-video {
  object-position: 50% 40%;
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

/* ==================== 锁屏待机页（苹果液态玻璃与轻什亭折射版） ==================== */
.layer-locked {
  padding: clamp(11px, 1.35vh, 14px) 12px 8px;
}
.shittim-pane:not([data-surface='locked']) .layer-locked {
  pointer-events: none;
}

.lock-skyrail {
  position: absolute;
  inset: 0 0 auto 0;
  height: 4px;
  z-index: 4;
  pointer-events: none;
  transition: opacity 0.24s var(--sk-ease);
}

.hud-top {
  flex: none;
  display: flex;
  flex-direction: column;
  gap: clamp(7px, 0.9vh, 9px);
  max-height: 136px;
  container-type: inline-size;
  transition: opacity 0.28s var(--sk-ease), transform 0.32s var(--sk-ease);
}
.hud-row-primary {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: clamp(6px, 1.8cqi, 11px);
  min-width: 0;
}
.hud-clock {
  --clock-size: clamp(33px, min(10.8cqi, 5.8cqh), 55px);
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
.hud-primary-right {
  flex: 1 1 auto;
  min-width: 0;
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  justify-content: space-between;
  gap: 6px;
}
.hud-id-line {
  position: relative;
  isolation: isolate;
  display: inline-flex;
  flex-wrap: nowrap;
  justify-content: flex-end;
  align-items: center;
  gap: 3px 5px;
  max-width: 100%;
  min-height: 24px;
  padding: 3px 10px 3px 11px;
  color: #08144a;
  font-variant-numeric: tabular-nums;
}
.shittim-pane[data-theme='night'] .hud-id-line {
  color: #f4f9ff;
}
.hud-id-line > :not(.shittim-lock-prism),
.hud-readout > :not(.shittim-lock-prism),
.hud-tool-pill > :not(.shittim-lock-prism) {
  position: relative;
  z-index: 1;
}
.hud-date {
  font: 800 clamp(11px, 2.65cqi, 12.5px) / 1.1 var(--sk-mono);
  letter-spacing: 0;
  font-variant-numeric: tabular-nums;
  color: #1638e8;
  white-space: nowrap;
}
.shittim-pane[data-theme='night'] .hud-date {
  color: #8cefff;
}
.hud-dot {
  width: 4px;
  height: 4px;
  border-radius: 50%;
  background: rgba(22, 56, 232, 0.72);
  flex: none;
}
.shittim-pane[data-theme='night'] .hud-dot {
  background: rgba(36, 226, 248, 0.86);
}
.hud-name {
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  font-size: clamp(13px, 3.3cqi, 15.5px);
  font-weight: 850;
  line-height: 1.1;
  letter-spacing: 0.01em;
  white-space: nowrap;
}

.hud-plate-row {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: 6px;
  max-width: 100%;
  min-width: 0;
}

.hud-readout {
  position: relative;
  isolation: isolate;
  flex: none;
  display: inline-flex;
  align-items: center;
  height: 31px;
  padding: 0 9px 0 11px;
  gap: 6px;
  color: #08144a;
  white-space: nowrap;
  font-variant-numeric: tabular-nums;
}
.shittim-pane[data-theme='night'] .hud-readout {
  color: #f4f9ff;
}
.readout-seg {
  display: inline-flex;
  gap: 3.5px;
  height: 100%;
  align-items: center;
  white-space: nowrap;
  font-variant-numeric: tabular-nums;
  transition: color 0.16s;
}
.readout-seg:hover {
  color: #1638e8;
}
.shittim-pane[data-theme='night'] .readout-seg:hover {
  color: #24e2f8;
}
.readout-seg small {
  font: 800 11px / 1 var(--sk-mono);
  color: #1638e8;
  letter-spacing: 0.02em;
}
.shittim-pane[data-theme='night'] .readout-seg small {
  color: #8cefff;
}
.readout-seg strong {
  font: 800 clamp(14px, 3.6cqi, 17px) / 1 var(--sk-display);
  font-variant-numeric: tabular-nums;
}
.rank-diamond {
  position: relative;
  isolation: isolate;
  display: inline-grid;
  place-items: center;
  min-width: 23px;
  height: 19px;
  padding: 0 5px;
  color: #f4f9ff;
  font: 900 11.5px / 1 var(--sk-display);
}
.rank-diamond > span {
  position: relative;
  z-index: 1;
}
.rank-prism-svg {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  overflow: visible;
  pointer-events: none;
}
.rank-prism-back {
  fill: #24e2f8;
  opacity: 0.85;
}
.rank-prism-face {
  fill: #1638e8;
  stroke: #94f4ff;
  stroke-width: 0.8;
}
.rank-prism-blade {
  fill: #24e2f8;
}
.shittim-pane[data-theme='night'] .rank-diamond {
  color: #08144a;
}
.shittim-pane[data-theme='night'] .rank-prism-back {
  fill: #1638e8;
  opacity: 0.92;
}
.shittim-pane[data-theme='night'] .rank-prism-face {
  fill: #24e2f8;
  stroke: #f4f9ff;
}
.shittim-pane[data-theme='night'] .rank-prism-blade {
  fill: #f4f9ff;
}
.readout-slash {
  width: 1.5px;
  height: 14px;
  transform: skewX(-12deg);
  background: rgba(22, 56, 232, 0.34);
  flex: none;
}
.shittim-pane[data-theme='night'] .readout-slash {
  background: rgba(36, 226, 248, 0.46);
}

/* 斜切战术双拨片 */
.hud-tool-pill {
  position: relative;
  isolation: isolate;
  display: inline-flex;
  align-items: center;
  height: 31px;
  padding: 0 4px 0 6px;
  gap: 1px;
  color: #08144a;
  flex: none;
}
.shittim-pane[data-theme='night'] .hud-tool-pill {
  color: #f4f9ff;
}
.hud-tool-btn {
  width: 26px;
  height: 25px;
  display: grid;
  place-items: center;
  border-radius: 8px;
  transition: background 0.16s, color 0.16s, transform 0.16s;
}
.hud-tool-btn .ic {
  width: 15px;
  height: 15px;
}
.hud-tool-btn:hover {
  background: rgba(255, 255, 255, 0.56);
  color: #1638e8;
}
.shittim-pane[data-theme='night'] .hud-tool-btn:hover {
  background: rgba(36, 226, 248, 0.18);
  color: #24e2f8;
}
.hud-tool-sep {
  width: 1px;
  height: 13px;
  background: rgba(22, 56, 232, 0.2);
  flex: none;
}
.shittim-pane[data-theme='night'] .hud-tool-sep {
  background: rgba(132, 232, 255, 0.26);
}

@container (max-width: 430px) {
  .hud-row-primary { gap: 5px; }
  .hud-primary-right { gap: 4px; }
  .hud-id-line { padding: 3px 8px 3px 9px; gap: 2px 4px; }
  .hud-id-line .hud-date { font-size: 11px; }
  .hud-id-line .hud-name { font-size: 13.5px; }
  .hud-plate-row { gap: 4px; }
  .hud-plate-row .hud-readout { padding: 0 7px 0 9px; gap: 4px; height: 29px; }
  .hud-plate-row .readout-seg strong { font-size: 13.5px; }
  .hud-plate-row .hud-tool-pill { height: 29px; padding: 0 3px 0 5px; }
  .hud-plate-row .hud-tool-btn { width: 24px; height: 23px; }
}

@container bp-mobile-phone (max-width: 430px) {
  .hud-row-primary { gap: 5px; }
  .hud-primary-right { gap: 4px; }
  .hud-id-line { padding: 3px 8px 3px 9px; gap: 2px 4px; }
  .hud-id-line .hud-date { font-size: 11px; }
  .hud-id-line .hud-name { font-size: 13.5px; }
  .hud-plate-row { gap: 4px; }
  .hud-plate-row .hud-readout { padding: 0 7px 0 9px; gap: 4px; height: 29px; }
  .hud-plate-row .readout-seg strong { font-size: 13.5px; }
  .hud-plate-row .hud-tool-pill { height: 29px; padding: 0 3px 0 5px; }
  .hud-plate-row .hud-tool-btn { width: 24px; height: 23px; }
  .bento-square-widget .bsw-loc-foot { gap: 3px; padding-inline: 5px; }
  .bento-square-widget .bsw-loc-foot span { font-size: 12px; }
}

/* 双液态水晶卡（全屏顶部模糊主承载层） */
.hud-row-secondary {
  display: grid;
  grid-template-columns: minmax(0, 0.92fr) minmax(0, 1.08fr);
  gap: 8px;
  align-items: stretch;
}
.hud-loc-card,
.hud-vitals-card {
  position: relative;
  isolation: isolate;
  min-width: 0;
  height: clamp(48px, 5.1vh, 55px);
  border-radius: 13.5px;
  color: #08144a;
  box-shadow: 0 8px 22px rgba(8, 24, 68, 0.1), 0 1px 4px rgba(8, 24, 68, 0.06);
  overflow: visible;
  transition: transform 0.18s var(--sk-ease), box-shadow 0.18s var(--sk-ease);
}
.shittim-pane[data-theme='night'] .hud-loc-card,
.shittim-pane[data-theme='night'] .hud-vitals-card {
  color: #f4f9ff;
  box-shadow: 0 10px 24px rgba(2, 8, 28, 0.34);
}
.hud-card-glass {
  position: absolute;
  inset: 0.8px;
  z-index: 0;
  border-radius: 13.5px;
  backdrop-filter: blur(12px) saturate(160%);
  pointer-events: none;
}
.hud-loc-card > :not(.hud-card-glass):not(.shittim-lock-prism),
.hud-vitals-card > :not(.hud-card-glass):not(.shittim-lock-prism) {
  position: relative;
  z-index: 1;
}
.hud-loc-card:hover,
.hud-vitals-card:hover {
  --lp-card-fill: var(--lp-card-hover-fill);
  transform: translateY(-1px);
}

.hud-loc-card {
  display: flex;
  flex-direction: column;
  justify-content: center;
  gap: 3px;
  padding: 2px 12px 3px 12px;
  text-align: left;
}
.hud-loc-meta {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  font-size: 11.5px;
  font-weight: 800;
  color: #1638e8;
  line-height: 1;
}
.shittim-pane[data-theme='night'] .hud-loc-meta {
  color: #24e2f8;
}
.hud-loc-meta .ic {
  width: 12.5px;
  height: 12.5px;
}
.hud-loc-meta small {
  font: 800 11.5px / 1 var(--sk-mono);
  color: #08144a;
  font-variant-numeric: tabular-nums;
}
.shittim-pane[data-theme='night'] .hud-loc-meta small {
  color: #f4f9ff;
}
.hud-loc-name {
  font-size: 14.5px;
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
  gap: 5px;
  padding: 2px 14px 3px 12px;
}
.vital-row {
  display: grid;
  grid-template-columns: 28px minmax(0, 1fr) auto;
  align-items: center;
  gap: 6px;
  width: 100%;
}
.vital-row em {
  font-style: normal;
  font-size: 12px;
  font-weight: 850;
  line-height: 1;
  color: #1638e8;
  text-align: left;
}
.shittim-pane[data-theme='night'] .vital-row em {
  color: #9ef3ff;
}
.vital-row b {
  font: 800 11.5px / 1 var(--sk-mono);
  color: #08144a;
  font-variant-numeric: tabular-nums;
  text-align: right;
  white-space: nowrap;
}
.shittim-pane[data-theme='night'] .vital-row b {
  color: #f4f9ff;
}
.vital-gauge-wrap {
  display: block;
  min-width: 0;
  width: 100%;
}
.vital-gauge-wrap :deep(.shittim-gauge) {
  display: block;
  width: 100%;
  height: 10px;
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

/* 边缘滑块：圆润轻透液态玻璃胶囊配细电青镜面边 */
.edge-swipe-cue {
  position: absolute;
  right: 0;
  top: 56%;
  transform: translateY(-50%);
  isolation: isolate;
  display: inline-flex;
  align-items: center;
  gap: 3px;
  padding: 10px 4px 10px 7px;
  color: #08144a;
  opacity: 0.82;
  filter: drop-shadow(0 4px 10px rgba(8, 24, 68, 0.12));
  cursor: grab;
  transition: transform 0.24s var(--sk-ease), opacity 0.22s, padding 0.22s var(--sk-ease);
}
.shittim-pane[data-theme='night'] .edge-swipe-cue {
  color: #f4f9ff;
  filter: drop-shadow(0 4px 12px rgba(2, 8, 28, 0.36));
}
.edge-swipe-cue > :not(.shittim-lock-prism) {
  position: relative;
  z-index: 1;
}
.edge-swipe-cue:hover {
  opacity: 1;
  padding: 10px 6px 10px 9px;
  transform: translate(-2px, -50%);
}
.edge-cue-bar {
  width: 2.5px;
  height: 22px;
  border-radius: 999px;
  background: linear-gradient(180deg, rgba(22, 56, 232, 0.78), #24e2f8 52%, rgba(22, 56, 232, 0.78));
}
.shittim-pane[data-theme='night'] .edge-cue-bar {
  background: linear-gradient(180deg, rgba(36, 226, 248, 0.55), #f4f9ff 50%, #24e2f8);
}
.edge-swipe-cue.is-left {
  left: 0;
  right: auto;
  padding: 10px 7px 10px 4px;
}
.edge-swipe-cue.is-left:hover {
  padding: 10px 9px 10px 6px;
  transform: translate(2px, -50%);
}
.edge-swipe-cue.is-left:hover .ic {
  animation-name: nudge-right;
}
.edge-cue-alert {
  position: absolute;
  top: 3px;
  right: 2px;
  width: 7px;
  height: 7px;
  border-radius: 50%;
  border: 1px solid #f4f9ff;
  background: #f43252;
}
@keyframes nudge-right { 0%,100% { transform: translateX(-1px); } 50% { transform: translateX(2.5px); } }
.edge-swipe-cue .ic {
  width: 0;
  height: 13px;
  opacity: 0;
  color: #1638e8;
  transition: width 0.22s var(--sk-ease), opacity 0.2s;
}
.shittim-pane[data-theme='night'] .edge-swipe-cue .ic {
  color: #24e2f8;
}
.edge-swipe-cue:hover .ic {
  width: 13px;
  opacity: 1;
  animation: nudge-left 2s ease-in-out infinite;
}
@keyframes nudge-left {
  0%,
  100% {
    transform: translateX(1px);
    opacity: 0.78;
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

/* ==================== 区块 B + C + D：底部柔和圆角液态水晶浮坞 ==================== */
.lock-dock-wrap {
  flex: none;
  padding: 0 1px;
  container-type: inline-size;
  transition: opacity 0.28s var(--sk-ease), transform 0.34s var(--sk-ease);
}
.lock-bar {
  --airmail-height: clamp(46px, 6.4cqh, 58px);
  position: relative;
  isolation: isolate;
  display: flex;
  flex-direction: column;
  gap: 5.5px;
  max-height: none;
  padding: 7px 9px 5px;
  border-radius: 20px;
  box-shadow: 0 12px 30px rgba(8, 24, 68, 0.15), 0 2px 8px rgba(8, 24, 68, 0.07);
  overflow: visible;
}
.shittim-pane[data-theme='night'] .lock-bar {
  box-shadow: 0 14px 34px rgba(2, 8, 28, 0.46), 0 2px 10px rgba(4, 12, 36, 0.28);
}
.lock-bar-glass {
  position: absolute;
  inset: 0.8px;
  z-index: 0;
  border-radius: 20px;
  backdrop-filter: blur(16px) saturate(165%);
  pointer-events: none;
}
.lock-bar > :not(.lock-bar-glass):not(.shittim-lock-prism) {
  position: relative;
  z-index: 1;
}

/* 区块 C：6 枚快捷入口行 */
.lock-quick-row {
  display: grid;
  grid-template-columns: repeat(6, minmax(0, 1fr));
  gap: 5px;
  align-items: start;
}

/* 区块 D：轻透无盒感底端导航条 */
.lock-swipe-rail {
  position: relative;
  isolation: isolate;
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto minmax(0, 1fr);
  align-items: center;
  gap: 4px;
  padding: 1px 4px 0;
  width: 100%;
  height: 24px;
  color: rgba(8, 20, 74, 0.88);
}
.shittim-pane[data-theme='night'] .lock-swipe-rail {
  color: rgba(244, 249, 255, 0.9);
}
.lock-swipe-rail > :not(.shittim-lock-prism) {
  position: relative;
  z-index: 1;
}
.lock-swipe-rail button {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 4px;
  height: 21px;
  padding: 0 8px;
  border-radius: 999px;
  cursor: grab;
  color: inherit;
  font-size: 11.5px;
  font-weight: 750;
  white-space: nowrap;
  transition: background 0.16s, color 0.16s;
}
.lock-swipe-rail button:hover {
  background: rgba(255, 255, 255, 0.46);
  color: #1638e8;
}
.shittim-pane[data-theme='night'] .lock-swipe-rail button:hover {
  background: rgba(36, 226, 248, 0.15);
  color: #24e2f8;
}
.lock-swipe-rail .ic {
  width: 11.5px;
  height: 11.5px;
  opacity: 0.78;
}
.lock-rail-count {
  position: relative;
  isolation: isolate;
  display: inline-grid;
  place-items: center;
  min-width: 18px;
  height: 15px;
  padding: 0 5px;
  color: #ffffff;
  font: 850 10.5px / 1 var(--sk-mono);
  font-variant-numeric: tabular-nums;
}
.lock-rail-count > span {
  position: relative;
  z-index: 1;
}
.lock-rail-badge-svg {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  overflow: visible;
  pointer-events: none;
}
.lock-rail-badge-svg path {
  fill: #f43252;
  stroke: #ffb3c2;
  stroke-width: 0.8;
}
.lock-rail-pager {
  display: block;
  flex: none;
  filter: drop-shadow(0 0 4px rgba(36, 206, 248, 0.28));
}
.rail-seg-side {
  fill: rgba(22, 56, 232, 0.28);
}
.rail-seg-active {
  fill: #1638e8;
}
.shittim-pane[data-theme='night'] .rail-seg-side {
  fill: rgba(148, 228, 255, 0.34);
}
.shittim-pane[data-theme='night'] .rail-seg-active {
  fill: #24e2f8;
}

/* 清屏恢复按钮：圆润轻透液态玻璃胶囊配细电青镜面边 */
.clean-restore-btn {
  position: absolute;
  left: 50%;
  bottom: 18px;
  z-index: 6;
  isolation: isolate;
  transform: translate(-50%, 16px);
  opacity: 0;
  pointer-events: none;
  display: inline-flex;
  align-items: center;
  gap: 6px;
  height: 32px;
  padding: 0 15px;
  border-radius: 999px;
  box-shadow: 0 8px 22px rgba(8, 24, 68, 0.16);
  color: #08144a;
  font-size: 12px;
  font-weight: 800;
  transition: opacity 0.24s var(--sk-ease), transform 0.28s var(--sk-ease), color 0.18s;
}
.shittim-pane[data-theme='night'] .clean-restore-btn {
  color: #f4f9ff;
  box-shadow: 0 10px 24px rgba(2, 8, 28, 0.42);
}
.clean-restore-btn > :not(.shittim-lock-prism) {
  position: relative;
  z-index: 1;
}
.clean-restore-btn:hover {
  --lp-octa-fill: rgba(255, 255, 255, 0.86);
  --lp-octa-rim: rgba(36, 226, 248, 0.92);
  color: #1638e8;
}
.shittim-pane[data-theme='night'] .clean-restore-btn:hover {
  --lp-octa-fill: rgba(16, 42, 112, 0.88);
  --lp-octa-rim: rgba(116, 242, 255, 0.95);
  color: #24e2f8;
}
.clean-restore-btn .ic {
  width: 14px;
  height: 14px;
  color: #1638e8;
}
.clean-restore-btn:hover .ic,
.shittim-pane[data-theme='night'] .clean-restore-btn .ic {
  color: #24e2f8;
}
.shittim-pane[data-clean='true'] .lock-skyrail,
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

/* ==================== 界面 2：苹果液态玻璃与轻什亭折射主屏幕 ==================== */
.layer-desktop {
  --home-pad-x: clamp(16px, calc((var(--pane-w) - 384px) * 0.26), 26px);
  --icon-sz: clamp(46px, min(15.6cqw, 8.4cqh), 82px);
  --tile-label-h: 26px;
  --home-row-gap: clamp(9px, 1.85cqh, 24px);
  justify-content: space-between;
  pointer-events: none;
  font-family: var(--sk-sans);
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
  border: 1px solid rgba(255, 255, 255, 0.88);
  background: linear-gradient(160deg, rgba(248, 253, 255, 0.74) 0%, rgba(226, 245, 255, 0.58) 100%);
  backdrop-filter: blur(14px) saturate(165%);
  color: #08204e;
  font-size: 12px;
  font-weight: 800;
  letter-spacing: 0.02em;
  overflow: hidden;
  box-shadow:
    inset 0 1px 0 rgba(255, 255, 255, 0.94),
    0 0 0 0.5px rgba(36, 212, 248, 0.42),
    0 6px 18px rgba(8, 28, 76, 0.14);
  transition: padding 0.28s var(--sk-ease), border-color 0.2s, transform 0.2s var(--sk-ease), background 0.2s, box-shadow 0.24s;
}
.shittim-pane[data-theme='night'] .dynamic-island {
  border-color: rgba(76, 228, 255, 0.48);
  background: linear-gradient(160deg, rgba(12, 28, 74, 0.74) 0%, rgba(8, 19, 52, 0.66) 100%);
  color: #f0f9ff;
  box-shadow:
    inset 0 1px 0 rgba(196, 246, 255, 0.28),
    0 8px 20px rgba(2, 8, 28, 0.42);
}
.dynamic-island:hover {
  transform: translateY(-1px);
  border-color: #ffffff;
  background: linear-gradient(160deg, rgba(252, 254, 255, 0.84) 0%, rgba(232, 248, 255, 0.7) 100%);
}
.shittim-pane[data-theme='night'] .dynamic-island:hover {
  border-color: rgba(124, 240, 255, 0.78);
  background: linear-gradient(160deg, rgba(16, 36, 92, 0.82) 0%, rgba(10, 24, 64, 0.74) 100%);
}
.dynamic-island:active {
  transform: scale(0.96);
}
.island-dot {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: #6c92be;
  flex: none;
  transition: background 0.22s, box-shadow 0.22s;
}
.dynamic-island.is-on .island-dot {
  background: #14b8e8;
  box-shadow: 0 0 0 3px rgba(36, 212, 248, 0.22), 0 0 8px rgba(36, 226, 248, 0.64);
}
.shittim-pane[data-theme='night'] .dynamic-island.is-on .island-dot {
  background: #24e2f8;
  box-shadow: 0 0 0 3px rgba(36, 226, 248, 0.28), 0 0 9px rgba(36, 226, 248, 0.82);
}
.shittim-pane[data-countdown='true'] .dynamic-island {
  padding: 0 19px;
  border-color: rgba(36, 226, 248, 0.86);
  box-shadow:
    inset 0 1px 0 rgba(255, 255, 255, 0.92),
    0 0 16px rgba(36, 226, 248, 0.28),
    0 6px 18px rgba(8, 28, 76, 0.18);
}
.shittim-pane[data-theme='night'][data-countdown='true'] .dynamic-island {
  box-shadow:
    inset 0 1px 0 rgba(196, 246, 255, 0.34),
    0 0 18px rgba(36, 226, 248, 0.34),
    0 8px 20px rgba(2, 8, 28, 0.44);
}
.shittim-pane[data-countdown='true'] .island-dot {
  background: #24e2f8;
  box-shadow: 0 0 0 3px rgba(36, 226, 248, 0.32), 0 0 10px rgba(36, 226, 248, 0.9);
}

.auto-progress-bar {
  position: absolute;
  left: 9px;
  right: 9px;
  bottom: 1.5px;
  height: 2px;
  clip-path: polygon(2px 0, 100% 0, calc(100% - 2px) 100%, 0 100%);
  background: linear-gradient(90deg, #1638e8 0%, #24e2f8 66%, #ffffff 100%);
  box-shadow: 0 0 6px rgba(36, 226, 248, 0.6);
  transform-origin: left center;
  transform: scaleX(0);
  opacity: 0;
}
.shittim-pane[data-theme='night'] .auto-progress-bar {
  background: linear-gradient(90deg, #24e2f8 0%, #9ef7ff 72%, #ffffff 100%);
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
  color: #f4fbff;
  filter: drop-shadow(0 1px 4px rgba(6, 20, 58, 0.48));
}
.desk-lock-icon-btn {
  width: 26px;
  height: 26px;
  display: grid;
  place-items: center;
  border-radius: 9px;
  border: 1px solid rgba(255, 255, 255, 0.82);
  background: rgba(246, 251, 255, 0.56);
  color: #08204e;
  box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.9), 0 3px 10px rgba(8, 24, 68, 0.14);
  transition: background 0.18s, transform 0.16s, border-color 0.18s, color 0.18s;
}
.shittim-pane[data-theme='night'] .desk-lock-icon-btn {
  border-color: rgba(88, 228, 255, 0.46);
  background: rgba(10, 26, 72, 0.66);
  color: #f0f9ff;
  box-shadow: inset 0 1px 0 rgba(186, 244, 255, 0.24), 0 4px 12px rgba(2, 8, 28, 0.36);
}
.desk-lock-icon-btn .ic {
  width: 12.5px;
  height: 12.5px;
}
.desk-lock-icon-btn:hover {
  background: rgba(255, 255, 255, 0.88);
  border-color: #24e2f8;
  color: #1638e8;
  transform: translateY(-1px);
}
.shittim-pane[data-theme='night'] .desk-lock-icon-btn:hover {
  background: rgba(16, 42, 108, 0.84);
  border-color: #84f5ff;
  color: #24e2f8;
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

/* 4×2 苹果液态毛玻璃与轻什亭折射学员总览大组件 */
.desk-hero-card {
  grid-column: 1 / -1;
  grid-row: 1;
  margin-bottom: 4px;
  position: relative;
  isolation: isolate;
  display: flex;
  flex-direction: column;
  gap: 11px;
  padding: 14px 16px 13px;
  border-radius: 19px;
  background:
    radial-gradient(92% 76% at var(--spot-x) var(--spot-y), rgba(255, 255, 255, 0.28) 0%, transparent 56%),
    linear-gradient(158deg, rgba(246, 251, 255, 0.62) 0%, rgba(232, 246, 255, 0.48) 54%, rgba(220, 242, 255, 0.54) 100%);
  backdrop-filter: blur(14px) saturate(162%);
  box-shadow:
    0 14px 34px rgba(8, 32, 84, 0.14),
    0 2px 6px rgba(8, 32, 84, 0.06);
  color: #05163a;
  overflow: visible;
}
.shittim-pane[data-glass='clear'] .desk-hero-card {
  background:
    radial-gradient(92% 76% at var(--spot-x) var(--spot-y), rgba(255, 255, 255, 0.22) 0%, transparent 56%),
    linear-gradient(158deg, rgba(246, 251, 255, 0.46) 0%, rgba(232, 246, 255, 0.34) 54%, rgba(220, 242, 255, 0.4) 100%);
}
.shittim-pane[data-glass='readable'] .desk-hero-card {
  background:
    radial-gradient(92% 76% at var(--spot-x) var(--spot-y), rgba(255, 255, 255, 0.34) 0%, transparent 56%),
    linear-gradient(158deg, rgba(250, 253, 255, 0.78) 0%, rgba(236, 248, 255, 0.68) 54%, rgba(228, 244, 255, 0.74) 100%);
}
.desk-hero-card > :not(.shittim-lock-prism, .pass-band),
.bento-square-widget > :not(.shittim-lock-prism, .postmark) {
  position: relative;
  z-index: 1;
}

.shittim-pane[data-theme='night'] .desk-hero-card {
  background:
    radial-gradient(92% 76% at var(--spot-x) var(--spot-y), rgba(36, 226, 248, 0.08) 0%, transparent 56%),
    linear-gradient(155deg, rgba(11, 26, 72, 0.72) 0%, rgba(8, 19, 54, 0.66) 100%);
  color: #f0f8ff;
  box-shadow: 0 16px 38px rgba(2, 8, 28, 0.42);
}

.dh-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  min-height: 45px;
  padding-right: 8%;
}
.pass-band {
  pointer-events: none;
  position: absolute;
  inset: 0 0 auto;
  z-index: 0;
  border-radius: 18px 18px 0 0;
  width: 100%;
  height: 70px;
}
.desk-hero-card .dh-top :is(.dh-name-line strong, .dh-profile-copy small, .dh-cp-box small, .dh-cp-box em, .dh-cp-box strong) {
  color: #fff;
  text-shadow: none;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.desk-hero-card .dh-top .dh-cp-box strong { color: #67fbff; }
.desk-hero-card .dh-top .dh-profile-copy small { color: #c2efff; }
.desk-hero-card .dh-top .dh-lv {
  flex: none;
  color: #0a2872;
  background: #67fbff;
}
.desk-hero-card .dh-top .dh-rank-crest {
  filter: drop-shadow(0 0 1px #d8f7ff);
}
.desk-hero-card .dh-top .dh-rank-face { stroke: #aeeaff; }
.postmark {
  pointer-events: none;
  position: absolute;
  bottom: 6px;
  right: 3px;
  z-index: 0;
  color: #ed195a;
  width: 86%;
  height: 70%;
  opacity: .12;
}
.shittim-pane[data-theme='night'] .postmark { color: #ff91ce; opacity: .2; }
.dh-profile-btn {
  display: flex;
  align-items: center;
  gap: 10px;
  text-align: left;
  min-width: 0;
}
.dh-rank-crest {
  position: relative;
  isolation: isolate;
  width: 42px;
  height: 36px;
  flex: none;
  display: inline-grid;
  place-items: center;
  padding-right: 1px;
  color: #f4f9ff;
  font: 900 17px / 1 var(--sk-display);
}
.dh-rank-crest > b {
  position: relative;
  z-index: 1;
}
.dh-rank-prism {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  overflow: visible;
  pointer-events: none;
}
.dh-rank-back {
  fill: #24e2f8;
  opacity: 0.78;
}
.dh-rank-face {
  fill: #1638e8;
  stroke: #a8f6ff;
  stroke-width: 0.9;
}
.dh-rank-blade {
  fill: #24b6f8;
  opacity: 0.58;
}
.dh-rank-glint {
  stroke: #ffffff;
  stroke-width: 0.95;
  opacity: 0.85;
}
.shittim-pane[data-theme='night'] .dh-rank-crest {
  color: #08144a;
}
.shittim-pane[data-theme='night'] .dh-rank-back {
  fill: #1638e8;
  opacity: 0.9;
}
.shittim-pane[data-theme='night'] .dh-rank-face {
  fill: #24e2f8;
  stroke: #f4f9ff;
}
.shittim-pane[data-theme='night'] .dh-rank-blade {
  fill: #e8fcff;
  opacity: 0.72;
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
  padding: 1.5px 6.5px;
  border-radius: 6px;
  background: rgba(255, 255, 255, 0.44);
  border: 1px solid rgba(36, 198, 248, 0.42);
  color: #1242b8;
  font: 800 11.5px / 1.15 var(--sk-mono);
  font-style: normal;
}
.shittim-pane[data-theme='night'] .dh-lv {
  background: rgba(36, 226, 248, 0.14);
  border-color: rgba(88, 232, 255, 0.34);
  color: #7ef2ff;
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
  margin-top: 4px;
  display: flex;
  flex-direction: column;
  gap: 7px;
  width: 100%;
  text-align: left;
}
.dh-gauge-row {
  display: grid;
  grid-template-columns: 32px minmax(0, 1fr) 78px;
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
.dh-g-meter {
  display: block;
  min-width: 0;
  width: 100%;
}
.dh-g-meter :deep(.shittim-gauge) {
  display: block;
  width: 100%;
  height: 11px;
}
.dh-g-val {
  font: 800 12.5px / 1 var(--sk-mono);
  text-align: right;
  color: #123c78;
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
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
  padding: 7px 4px 6px;
  border-radius: 13px;
  background: rgba(255, 255, 255, 0.34);
  border: 1px solid rgba(255, 255, 255, 0.72);
  box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.78);
}
.shittim-pane[data-theme='night'] .dh-micro-stats {
  background: rgba(8, 22, 58, 0.52);
  border-color: rgba(116, 224, 255, 0.22);
  box-shadow: inset 0 1px 0 rgba(176, 238, 255, 0.12);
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

/* 2×2 晴空液态水晶后街方卡 */
.bento-square-widget {
  grid-column: 1 / 3;
  grid-row: 2 / 4;
  align-self: start;
  height: calc((var(--icon-sz) + var(--tile-label-h)) * 2 + var(--home-row-gap));
  position: relative;
  isolation: isolate;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  min-width: 0;
  padding: 13px 14px;
  border-radius: 19px;
  background:
    radial-gradient(95% 80% at var(--spot-x) var(--spot-y), rgba(255, 255, 255, 0.34) 0%, transparent 56%),
    linear-gradient(152deg, rgba(246, 252, 255, 0.74) 0%, rgba(226, 245, 255, 0.62) 54%, rgba(234, 248, 255, 0.68) 100%);
  backdrop-filter: blur(14px) saturate(162%);
  box-shadow:
    0 12px 28px rgba(8, 42, 118, 0.13),
    0 2px 6px rgba(8, 42, 118, 0.06);
  color: #082454;
  overflow: visible;
}
.shittim-pane[data-glass='clear'] .bento-square-widget {
  background:
    radial-gradient(95% 80% at var(--spot-x) var(--spot-y), rgba(255, 255, 255, 0.26) 0%, transparent 56%),
    linear-gradient(152deg, rgba(246, 252, 255, 0.56) 0%, rgba(226, 245, 255, 0.44) 54%, rgba(234, 248, 255, 0.5) 100%);
}
.shittim-pane[data-glass='readable'] .bento-square-widget {
  background:
    radial-gradient(95% 80% at var(--spot-x) var(--spot-y), rgba(255, 255, 255, 0.4) 0%, transparent 56%),
    linear-gradient(152deg, rgba(250, 253, 255, 0.86) 0%, rgba(234, 248, 255, 0.78) 54%, rgba(240, 250, 255, 0.84) 100%);
}
.shittim-pane[data-theme='night'] .bento-square-widget {
  background:
    radial-gradient(95% 80% at var(--spot-x) var(--spot-y), rgba(36, 226, 248, 0.1) 0%, transparent 56%),
    linear-gradient(155deg, rgba(13, 38, 106, 0.74) 0%, rgba(9, 23, 66, 0.7) 100%);
  color: #ffffff;
  box-shadow: 0 14px 32px rgba(2, 8, 28, 0.42);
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
  min-width: 22px;
  height: 18px;
  padding: 0 6px;
  border-radius: 4.5px;
  transform: skewX(-12deg);
  background: linear-gradient(145deg, #f43252 0%, #d41b3f 100%);
  border: 1px solid #ffb3c2;
  color: #ffffff;
  font: 850 11.5px / 1 var(--sk-display);
  font-variant-numeric: tabular-nums;
  box-shadow: 0 3px 8px rgba(212, 27, 63, 0.3);
}
.mw-badge > span {
  transform: skewX(12deg);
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

.bento-icon-quad {
  display: contents;
}
.phone-app-row {
  display: flex;
  align-items: center;
  justify-content: space-around;
  grid-column: 1 / -1;
}

.phone-bottom-chrome {
  flex: none;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 9px;
  padding: 0 14px 8px;
}
.phone-page-dots {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  height: 22px;
  padding: 0 10px;
  border-radius: 999px;
  border: 1px solid rgba(255, 255, 255, 0.84);
  background: rgba(246, 251, 255, 0.64);
  box-shadow:
    inset 0 1px 0 rgba(255, 255, 255, 0.92),
    0 0 0 0.5px rgba(36, 212, 248, 0.34),
    0 4px 12px rgba(8, 28, 76, 0.12);
  color: #08204e;
}
.shittim-pane[data-theme='night'] .phone-page-dots {
  border-color: rgba(88, 228, 255, 0.44);
  background: rgba(9, 22, 64, 0.66);
  box-shadow:
    inset 0 1px 0 rgba(196, 246, 255, 0.24),
    0 6px 14px rgba(2, 8, 28, 0.36);
  color: #e8f8ff;
}
.page-dot-lock {
  display: inline-grid;
  place-items: center;
  width: 15px;
  height: 15px;
  color: rgba(8, 32, 78, 0.72);
  transition: color 0.16s, transform 0.16s;
}
.shittim-pane[data-theme='night'] .page-dot-lock {
  color: rgba(224, 246, 255, 0.78);
}
.page-dot-lock:hover {
  color: #1638e8;
  transform: translateY(-1px);
}
.shittim-pane[data-theme='night'] .page-dot-lock:hover {
  color: var(--sk-cyan);
}
.page-dot-lock .ic {
  width: 11px;
  height: 11px;
}
.page-dot-active {
  width: 18px;
  height: 4.5px;
  border-radius: 999px;
  transform: skewX(-10deg);
  background: linear-gradient(90deg, #1638e8, #24e2f8);
  box-shadow: 0 0 8px rgba(36, 212, 248, 0.52);
}
.shittim-pane[data-theme='night'] .page-dot-active {
  background: #24e2f8;
  box-shadow: 0 0 9px rgba(36, 226, 248, 0.72);
}

.phone-float-dock {
  position: relative;
  isolation: isolate;
  width: 100%;
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 10px;
  padding: 10px 12px 9px;
  border-radius: 20px;
  box-shadow:
    0 12px 30px rgba(8, 24, 68, 0.15),
    0 2px 8px rgba(8, 24, 68, 0.07);
  overflow: visible;
}
.shittim-pane[data-theme='night'] .phone-float-dock {
  box-shadow:
    0 14px 34px rgba(2, 8, 28, 0.46),
    0 2px 10px rgba(4, 12, 36, 0.28);
}
.phone-float-dock-glass {
  position: absolute;
  inset: 0.8px;
  z-index: 0;
  border-radius: 20px;
  backdrop-filter: blur(16px) saturate(165%);
  pointer-events: none;
}
.phone-float-dock > :not(.phone-float-dock-glass):not(.shittim-lock-prism) {
  position: relative;
  z-index: 1;
}

.phone-home-bar {
  width: 168px;
  height: 12px;
  display: grid;
  place-items: center;
  cursor: grab;
}
.phone-home-bar span {
  width: 118px;
  height: 4px;
  border-radius: 999px;
  border: 0.5px solid rgba(255, 255, 255, 0.86);
  background: linear-gradient(
    90deg,
    rgba(255, 255, 255, 0.34) 0%,
    rgba(255, 255, 255, 0.9) 34%,
    rgba(36, 226, 248, 0.84) 68%,
    rgba(255, 255, 255, 0.34) 100%
  );
  box-shadow: 0 0 10px rgba(36, 226, 248, 0.38), 0 1px 4px rgba(8, 24, 68, 0.2);
  transition: width 0.2s var(--sk-ease), box-shadow 0.2s, filter 0.2s;
}
.shittim-pane[data-theme='night'] .phone-home-bar span {
  border-color: rgba(132, 240, 255, 0.52);
  background: linear-gradient(
    90deg,
    rgba(36, 226, 248, 0.2) 0%,
    rgba(164, 248, 255, 0.86) 50%,
    rgba(36, 226, 248, 0.2) 100%
  );
  box-shadow: 0 0 12px rgba(36, 226, 248, 0.48);
}
.phone-home-bar:hover span {
  width: 138px;
  filter: brightness(1.08);
  box-shadow: 0 0 14px rgba(36, 226, 248, 0.62), 0 1px 5px rgba(8, 24, 68, 0.24);
}

/* ==================== 柔润圆角玻璃晶座应用图标（桌面/底坞/锁屏同源） ==================== */
.app-tile {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 6px;
  min-width: 0;
  transition: transform 0.2s var(--sk-ease);
}
.app-tile:hover {
  transform: none;
}
.app-tile:active {
  transform: scale(0.94);
  transition-duration: 0.12s;
}

.app-tile-box {
  position: relative;
  width: 64px;
  height: 64px;
  display: grid;
  place-items: center;
  border-radius: 0;
  background: transparent;
  backdrop-filter: none;
  box-shadow: none;
  overflow: visible;
}
.app-tile-box::before {
  content: none;
}

.app-tile-art {
  position: relative;
  z-index: 1;
  width: 84%;
  height: 84%;
  display: block;
  object-fit: contain;
  pointer-events: none;
  filter: drop-shadow(0 3px 6px rgba(8, 24, 68, 0.2));
  transition: transform 0.24s cubic-bezier(0.16, 1, 0.3, 1), filter 0.22s ease;
}
.app-tile:hover .app-tile-art {
  transform: translateY(-2px);
  filter: drop-shadow(0 5px 9px rgba(8, 24, 68, 0.26));
}
.app-tile:hover :deep(.lp-ped-face) {
  fill: var(--lp-ped-hover-fill);
}
.app-tile:hover :deep(.lp-ped-rim) {
  stroke: #ffffff;
}
.shittim-pane[data-theme='night'] .app-tile:hover :deep(.lp-ped-rim) {
  stroke: rgba(148, 244, 255, 0.86);
}
.app-tile:hover :deep(.lp-ped-tone-haze) {
  opacity: 0.36;
}
.app-tile:hover :deep(.lp-ped-tone-line) {
  opacity: 0.96;
  stroke-width: 1.55;
}
.app-tile:hover :deep(.lp-ped-sheen) {
  opacity: 0.92;
}

.app-tile.is-home {
  gap: 5px;
  width: var(--icon-sz);
}
.app-tile.is-home .app-tile-box {
  width: var(--icon-sz);
  height: var(--icon-sz);
}
.app-tile.is-home .app-tile-label {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  height: 21px;
  padding: 0 9px;
  border-radius: 999px;
  background: rgba(248, 253, 255, 0.78);
  border: 1px solid rgba(255, 255, 255, 0.86);
  box-shadow: 0 2px 6px rgba(8, 32, 84, 0.1);
  font-size: 12px;
  font-weight: 800;
  letter-spacing: 0.015em;
  color: #08204e;
  text-shadow: none;
}
.shittim-pane[data-theme='night'] .app-tile.is-home .app-tile-label {
  background: rgba(9, 24, 66, 0.74);
  border-color: rgba(108, 224, 255, 0.34);
  color: #eef8ff;
  text-shadow: 0 1px 2px rgba(4, 18, 52, 0.5);
}

.app-tile.is-dock {
  gap: 3.5px;
}
.app-tile.is-dock .app-tile-box {
  width: 60px;
  height: 60px;
}
.app-tile.is-dock .app-tile-label {
  font-size: 12px;
  font-weight: 800;
  color: #061c46;
  text-shadow: 0 1px 8px rgba(255, 255, 255, 0.9), 0 0 2px rgba(255, 255, 255, 0.8);
}
.shittim-pane[data-theme='night'] .app-tile.is-dock .app-tile-label {
  color: #eaf6ff;
  text-shadow: 0 1px 4px rgba(2, 8, 28, 0.8);
}

/* 区块 C：6 枚快捷入口苹果风柔润圆角方玻璃晶座 */
.app-tile.is-compact {
  gap: 3px;
  transition: transform 0.2s var(--sk-ease);
}
.app-tile.is-compact:hover {
  transform: none;
}
.app-tile.is-compact:active {
  transform: scale(0.94);
}
.app-tile.is-compact .app-tile-box {
  width: clamp(40px, 11.2cqi, 48px);
  height: clamp(40px, 11.2cqi, 48px);
  border-radius: 0;
  backdrop-filter: none;
  background: transparent;
  box-shadow: none;
}
.app-tile.is-compact .app-tile-box::before {
  content: none;
}
.app-tile.is-compact .app-tile-art {
  width: 84%;
  height: 84%;
  filter: drop-shadow(0 2.5px 5px rgba(8, 24, 68, 0.18));
  transition: transform 0.24s cubic-bezier(0.16, 1, 0.3, 1), filter 0.22s ease;
}
.app-tile.is-compact:hover .app-tile-art {
  transform: translateY(-2px);
  filter: drop-shadow(0 5px 8px rgba(8, 24, 68, 0.24));
}
.app-tile.is-compact:hover :deep(.lp-ped-face) {
  fill: var(--lp-ped-hover-fill);
}
.app-tile.is-compact:hover :deep(.lp-ped-rim) {
  stroke: #ffffff;
}
.shittim-pane[data-theme='night'] .app-tile.is-compact:hover :deep(.lp-ped-rim) {
  stroke: rgba(148, 244, 255, 0.86);
}
.app-tile.is-compact:hover :deep(.lp-ped-tone-haze) {
  opacity: 0.36;
}
.app-tile.is-compact:hover :deep(.lp-ped-tone-line) {
  opacity: 0.96;
  stroke-width: 1.55;
}
.app-tile.is-compact:hover :deep(.lp-ped-sheen) {
  opacity: 0.92;
}
.app-tile.is-compact .app-tile-label {
  font-size: 11.5px;
  font-weight: 800;
  line-height: 1.12;
  color: #08144a;
  text-shadow: 0 1px 6px rgba(244, 249, 255, 0.92), 0 0 2px rgba(244, 249, 255, 0.85);
}
.shittim-pane[data-theme='night'] .app-tile.is-compact .app-tile-box {
  background: transparent;
}
.shittim-pane[data-theme='night'] .app-tile.is-compact .app-tile-label {
  color: #f4f9ff;
  text-shadow: 0 1px 4px rgba(4, 10, 34, 0.85);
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

/* 兼容 5 套图标皮肤（全场景统一由纯 SVG 液态玻璃晶座承载） */
.shittim-pane[data-icon-style='prism-card'] .app-tile .app-tile-box {
  transform: skewY(-2.5deg);
}
.shittim-pane[data-icon-style='prism-card'] .app-tile .app-tile-art {
  transform: skewY(2.5deg);
}
.shittim-pane[data-icon-style='prism-card'] .app-tile:hover .app-tile-art {
  transform: skewY(2.5deg) translateY(-2px);
}
.shittim-pane[data-icon-style='paper-sticker'] .app-tile:not(.is-compact) .app-tile-box {
  transform: rotate(-3deg);
}
.shittim-pane[data-icon-style='paper-sticker'] .app-tile:not(.is-compact):nth-child(even) .app-tile-box {
  transform: rotate(3deg);
}

/* 11 套流光微染色调色板 */
.tone-cyan {
  --app-g1: #24e2f8;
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
  --app-g2: #1638e8;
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
.tone-crimson {
  --app-g1: #f43252;
  --app-g2: #b81434;
}
@container handset (max-height: 775px) {
  .desk-top { padding-block: 6px 3px; }
  .desk-hero-card { gap: 7px; padding: 8px 13px 9px; margin-bottom: 0; }
  .pass-band { height: 60px; }
  .dh-top { min-height: 40px; }
  .dh-micro-stats { padding: 4px; }
  .dh-micro-stats span { gap: 1px; }
  .dh-gauges, .bsw-main { gap: 4px; }
  .phone-bottom-chrome { gap: 5px; padding-block-end: 4px; }
  .app-tile.is-dock .app-tile-box { width: 49px; height: 49px; }
  .phone-float-dock { padding-block: 6px 5px; }
  .bento-square-widget { padding: 10px; }
  .desk-home-spacer { min-height: 2px; }
}
@container handset (max-height: 680px) {
  .layer-desktop { --home-row-gap: 7px; --icon-sz: clamp(42px, 7.7cqh, 52px); }
  .dh-micro-stats span { flex-direction: row; gap: 4px; justify-content: center; }
  .dh-micro-stats b { font-size: 14px; }
  .dh-g-label, .dh-micro-stats small { font-size: 11px; }
  .desk-hero-card { gap: 5px; padding-block: 5px; }
  .pass-band { height: 56px; }
  .dh-top .dh-profile-copy small { font-size: 11px; }
  .dh-top .dh-cp-box strong { font-size: 20px; }
  .bsw-loc-foot { margin-top: 4px; }
  .bento-square-widget { padding: 8px; }
  .app-tile.is-dock .app-tile-box { width: 44px; height: 44px; }
  .phone-bottom-chrome { gap: 3px; }
  .phone-home-bar { height: 8px; }
}
@container handset (max-width: 389px) {
  .hud-clock { --clock-size: 32px; }
  .layer-locked { padding-inline: 8px; }
  .hud-readout .readout-seg { gap: 2px; }
  .hud-id-line .hud-name { font-size: 12px; }
  .hud-id-line .hud-date { font-size: 10px; }
  .desk-hero-card .dh-top { padding-right: 4%; gap: 4px; }
  .dh-top .dh-profile-btn { gap: 4px; }
  .dh-top .dh-cp-box strong { font-size: 18px; }
  .dh-name-line strong { font-size: 15px; }
  .dh-micro-stats small { font-size: 10px; }
  .bento-square-widget { padding-inline: 8px; }
  .bento-square-widget .bsw-loc-foot { padding-inline: 3px; gap: 2px; }
}
</style>
