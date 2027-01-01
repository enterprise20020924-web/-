<template>
  <aside :class="fullpageLandscape ? 'bp-fs-overview-page' : ['bp-fs-sidebar-shell', { 'is-collapsed': collapsed }]"
    :role="fullpageLandscape ? 'dialog' : undefined" :aria-modal="fullpageLandscape || undefined"
    :aria-label="fullpageLandscape ? '个人信息' : undefined">
    <button
      v-if="hasDesktopSidebar"
      type="button"
      class="bp-fs-sidebar-clasp"
      :aria-label="collapsed ? '展开右侧终端栏' : '收起右侧终端栏'"
      :aria-expanded="!collapsed"
      :title="collapsed ? '展开右侧终端栏' : '收起右侧终端栏'"
      @click="collapsed = !collapsed"
    >
      <svg class="bp-fs-clasp-plate" viewBox="0 0 22 64" preserveAspectRatio="none" aria-hidden="true" focusable="false">
        <defs>
          <linearGradient :id="`${panelId}-clasp-face`" x1="0%" y1="20%" x2="100%" y2="75%">
            <stop stop-color="var(--clasp-light)" />
            <stop offset=".53" stop-color="var(--clasp-face)" />
            <stop offset="1" stop-color="var(--clasp-edge)" />
          </linearGradient>
        </defs>
        <path d="M22 1H13Q11 1 9.5 3L3 11Q1 13 1 16V48Q1 51 3 53L9 60Q10.5 62 13 62H22Z" fill="var(--clasp-depth)" transform="translate(0 1.5)" />
        <path
          d="M22 1H13Q11 1 9.5 3L3 11Q1 13 1 16V48Q1 51 3 53L9 60Q10.5 62 13 62H22Z"
          :fill="`url(#${panelId}-clasp-face)`" stroke="var(--clasp-rim)" vector-effect="non-scaling-stroke"
        />
        <path d="M3 21v-5q0-2 2-4l6-7q1-2 3-2h7M12 59h9" fill="none" stroke="var(--clasp-light)" vector-effect="non-scaling-stroke" />
        <path d="M18.5 5v53" fill="none" stroke="var(--clasp-depth)" stroke-opacity=".5" vector-effect="non-scaling-stroke" />
        <path class="bp-fs-clasp-grip" d="M5 21v22" fill="none" stroke="var(--clasp-grip)" stroke-width="2.2" stroke-linecap="round" vector-effect="non-scaling-stroke" />
        <path d="m10 10 2-2m1 2 2-2m-5 47 2 2m1-2 2 2" fill="none" stroke="var(--clasp-rim)" stroke-width=".8" vector-effect="non-scaling-stroke" />
      </svg>
      <svg class="bp-fs-clasp-arrow" viewBox="0 0 16 16" fill="none" aria-hidden="true" focusable="false">
        <path d="m6 3.5 4.5 4.5L6 12.5" />
      </svg>
    </button>

    <div :class="fullpageLandscape ? 'bp-fs-overview-surface' : ['bp-fs-sidebar', { 'is-phone-mode': sidebarMode === 'phone' }]">
      <MobileWorkspaceBar v-if="fullpageLandscape" :update-count="turnUpdateCount"
        @switch="emit('open-phone')" @close="emit('close')" />
      <header v-if="hasDesktopSidebar" class="bp-fs-sidebar-header">
        <svg class="bp-connection" viewBox="0 0 500 50" fill="none" preserveAspectRatio="none" aria-hidden="true">
          <path d="M0 0H500V50H0Z" fill="var(--bay-head)"/>
          <path d="M-12 50Q112 37 171 0H0Z" fill="#125bfc"/>
          <path d="M64 51Q339 47 505 4L510 55Z" fill="#41dfff" fill-opacity=".17"/>
          <path d="M0 49Q74 36 92-9M294 55Q407 52 500 41" stroke="#47ffff" stroke-width="1.4"/>
        </svg>
        <div class="bp-fs-brand-mark">
          <svg class="bp-fs-hdr-svg" viewBox="0 0 40 30" preserveAspectRatio="none" aria-hidden="true">
            <path class="bp-fs-hdr-shadow" d="M9.2 3H41L34.8 31H3Z" />
            <path class="bp-fs-hdr-face" d="M7.2 1H39L32.8 29H1Z" />
            <path class="bp-fs-hdr-blade" d="M7.2 1H10.6L4.4 29H1Z" />
            <path class="bp-fs-hdr-rim" d="M7.2 1H39L32.8 29H1Z" />
          </svg>
          <AmamiMark class="bp-fs-amami-emblem" aria-hidden="true" />
        </div>

        <div
          ref="modeSwitch"
          class="bp-fs-mode-switch"
          :class="{ 'has-slider': modeSliderStyle }"
          role="tablist"
          aria-label="右侧副屏模式切换"
        >
          <svg class="bp-fs-switch-plate" viewBox="0 0 240 38" preserveAspectRatio="none" aria-hidden="true">
            <path class="bp-fs-switch-shadow" d="M10.8 3H241L233.2 39H3Z" />
            <path class="bp-fs-switch-track" d="M8.8 1H239L231.2 37H1Z" />
            <path class="bp-fs-switch-rim" d="M8.8 1H239L231.2 37H1Z" />
          </svg>
          <span class="bp-fs-mode-slider" :style="modeSliderStyle" aria-hidden="true">
            <svg class="bp-fs-slider-plate" viewBox="0 0 120 32" preserveAspectRatio="none" aria-hidden="true">
              <path class="bp-fs-slider-shadow" d="M9.4 3H121L114.6 33H3Z" />
              <path class="bp-fs-slider-face" d="M7.4 1H119L112.6 31H1Z" />
              <path class="bp-fs-slider-accent" d="M7.4 1H34L32.4 3.4H6.9Z" />
              <path class="bp-fs-slider-bottom" d="M3 29.4H111" />
              <path class="bp-fs-slider-rim" d="M7.4 1H119L112.6 31H1Z" />
            </svg>
          </span>
          <button
            type="button"
            role="tab"
            class="bp-fs-mode-tab"
            ref="phoneTab"
            :class="{ 'is-active': sidebarMode === 'phone' }"
            :aria-selected="sidebarMode === 'phone'"
            :aria-pressed="sidebarMode === 'phone'"
            @click="sidebarMode = 'phone'"
          >
            <svg class="bp-fs-mode-icon" viewBox="0 0 20 20" fill="none" aria-hidden="true">
              <rect x="5.5" y="2.5" width="9" height="15" rx="1.6" />
              <path d="M9 14.8h2" />
            </svg>
            <span>手机副屏</span>
          </button>

          <button
            type="button"
            role="tab"
            class="bp-fs-mode-tab"
            ref="tacticalTab"
            :class="{ 'is-active': sidebarMode === 'tactical' }"
            :aria-selected="sidebarMode === 'tactical'"
            :aria-pressed="sidebarMode === 'tactical'"
            @click="sidebarMode = 'tactical'"
          >
            <svg class="bp-fs-mode-icon" viewBox="0 0 20 20" fill="none" aria-hidden="true">
              <circle cx="10" cy="6.8" r="3.1" />
              <path d="M4.2 16.4c.7-2.8 2.9-4.4 5.8-4.4s5.1 1.6 5.8 4.4" />
            </svg>
            <span>个人信息</span>
            <b v-if="turnUpdateCount > 0" class="bp-fs-tab-badge">
              <svg class="bp-fs-badge-plate" viewBox="0 0 22 18" preserveAspectRatio="none" aria-hidden="true">
                <path d="M4.4 0.8H21.2L17.6 17.2H0.8Z" />
              </svg>
              <span>{{ turnUpdateCount }}</span>
            </b>
          </button>
        </div>

        <button
          type="button"
          class="bp-fs-theme-chip"
          :aria-label="isMidnightMode ? '切换日间模式' : '切换午夜模式'"
          :aria-pressed="isMidnightMode"
          :title="isMidnightMode ? '切换到日间晴空主题' : '切换到午夜深蓝主题'"
          @click="toggleMidnightMode"
        >
          <svg class="bp-fs-hdr-svg" viewBox="0 0 108 34" preserveAspectRatio="none" aria-hidden="true">
            <path class="bp-fs-hdr-shadow" d="M9.6 3H109L102.4 35H3Z" />
            <path class="bp-fs-hdr-face" d="M7.6 1H107L100.4 33H1Z" />
            <path class="bp-fs-hdr-blade" d="M7.6 1H11L4.4 33H1Z" />
            <path class="bp-fs-hdr-rim" d="M7.6 1H107L100.4 33H1Z" />
          </svg>
          <svg v-if="isMidnightMode" class="bp-fs-theme-icon" viewBox="0 0 20 20" fill="none" aria-hidden="true">
            <circle cx="10" cy="10" r="3.6" />
            <path
              d="M10 2.4v2M10 15.6v2M2.4 10h2M15.6 10h2M4.6 4.6l1.4 1.4M14 14l1.4 1.4M15.4 4.6 14 6M6 14l-1.4 1.4"
            />
          </svg>
          <svg v-else class="bp-fs-theme-icon" viewBox="0 0 20 20" fill="none" aria-hidden="true">
            <path d="M16.5 12.4A6.8 6.8 0 1 1 7.6 3.5a5.6 5.6 0 0 0 8.9 8.9Z" />
          </svg>
          <span>{{ isMidnightMode ? '切至日间' : '切至午夜' }}</span>
        </button>
      </header>

      <div v-if="hasDesktopSidebar && phoneVisited" v-show="sidebarMode === 'phone'" class="bp-fs-phone-pane">
        <DockedSkylinkSubscreen :personal-info="personalInfoSnapshot" :personal-info-actions="personalInfoActions"
          :active="phoneVisible"
          :suspended="Boolean(stageOverlayActive)"
          @switch-overview="sidebarMode = 'tactical'"
        />
      </div>

      <!-- 模式 B：B1 瓷白晴空全息刃（午夜自动切换深海曜石卡 + 3D 星环） -->
      <div
        v-if="tacticalVisited"
        v-show="sidebarMode === 'tactical'"
        :class="['bp-fs-tactical-pane', { 'is-stage-overlay-active': Boolean(stageOverlayActive) || collapsed }]"
        :style="fullpageLandscape ? {
        '--bp-avatar-cut': `url(#${panelId}-avatar-cut)`, '--bp-art-cut': `url(#${panelId}-art-cut)`,
      } : undefined">
        <TacticalHologramBackdrop :midnight="isMidnightMode" :active="tacticalVisible && !stageOverlayActive" />
        <svg v-if="fullpageLandscape" width="0" height="0" class="bp-fs-overview-defs" aria-hidden="true">
          <defs>
            <clipPath :id="`${panelId}-avatar-cut`" clipPathUnits="objectBoundingBox">
              <path d="M.14 0H.86L1 .14V.86L.86 1H.14L0 .86V.14Z" />
            </clipPath>
            <clipPath :id="`${panelId}-art-cut`" clipPathUnits="objectBoundingBox">
              <path d="M.17 0H.995L.942 .845H.885L.818 1H0Z" />
            </clipPath>
          </defs>
        </svg>

        <TacticalOverviewLayout :fullpage-landscape="fullpageLandscape">
        <template #profile>
        <CachedSection>
        <section class="bp-tb-plate bp-tb-profile bay-id" aria-label="主角实时状态">
          <svg class="bp-tb-paper" viewBox="0 0 450 176" preserveAspectRatio="none" aria-hidden="true" fill="none">
            <path d="M11 8 450 2 440 170 2 175Z" fill="#176cdd" />
            <path d="M8 5 444 0 437 167 0 170Z" fill="var(--bp-tb-face)" />
            <path d="M8 5 150 3Q79 15 0 159Z" fill="#1762fd" opacity=".22" />
            <path d="M445 1 440 142Q409 84 254 3Z" fill="#1192fc" opacity=".12" />
            <path d="M0 151Q63 102 197 94T450 53" stroke="#58c8ff" stroke-opacity=".21" stroke-width="2" />
            <path d="M2 100 6 61 24 6 12 83ZM172 171Q322 154 438 110L436 167Z" fill="#3fe9fd" opacity=".28" />
            <path d="M8 4 175 3 14 11 2 86Z" fill="#38efff" />
            <path d="m370 164 67-9-2 12-119 1Z" fill="#51ebff" />
          </svg>

          <div class="bp-tb-profile-line">
            <div class="bp-tb-avatar">
              <svg class="bp-tb-paper" viewBox="0 0 62 62" aria-hidden="true">
                <path
                  :d="TACTICAL_AVATAR_OCTAGON"
                  fill="var(--bp-tb-minor)"
                  stroke="var(--bp-tb-rim)"
                  stroke-width="1.5"
                  vector-effect="non-scaling-stroke"
                />
                <path :d="TACTICAL_AVATAR_CORNERS" class="bp-tb-hair" vector-effect="non-scaling-stroke" />
              </svg>
              <span v-if="!avatarSource(heroAvatarUrl)" class="bp-tb-avatar-fallback">{{ heroStats.name.slice(-2) }}</span>
              <span v-else class="bp-tb-avatar-window">
                <img :src="avatarSource(heroAvatarUrl)" :alt="heroStats.name" decoding="async" @error="onAvatarError" />
              </span>
              <svg class="bp-tb-avatar-orbit" viewBox="0 0 70 70" aria-hidden="true">
                <g class="bp-tb-spin" fill="none" stroke="var(--bp-tb-edge)">
                  <circle cx="35" cy="35" r="33" stroke-dasharray="34 8 3 6" stroke-width="1" />
                  <circle cx="35" cy="35" r="30" stroke-dasharray="2 45" stroke-width="0.9" />
                </g>
              </svg>
            </div>

            <div class="bp-tb-identity">
              <div class="bp-tb-name-row">
                <h2>{{ heroStats.name }}</h2>
                <span class="bp-tb-plate bp-tb-badge bp-tb-lv-badge">
                  <TacticalSlantPlate variant="simple" />
                  {{ fullpageLandscape ? heroStats.level + ' 级' : 'Lv.' + heroStats.level }}
                </span>
              </div>

              <p class="bp-tb-location">
                <svg viewBox="0 0 20 20" aria-hidden="true">
                  <path
                    d="M10 18s6-6.8 6-10a6 6 0 0 0-12 0c0 3.2 6 10 6 10Z"
                    fill="none"
                    stroke="currentColor"
                    stroke-width="1.6"
                  />
                  <circle cx="10" cy="8" r="2" fill="currentColor" />
                </svg>
                <span>{{ stageLocationLabel }}</span>
              </p>

              <button
                type="button"
                class="bp-tb-plate bp-tb-ledger"
                title="打开如月银行查看信用点"
                @click="emit('open-bank')"
              >
                <TacticalSlantPlate variant="simple" />
                <span>天海信用点</span>
                <b>{{ formatInteger(heroStats.credits) }}{{ fullpageLandscape ? '' : ' CP' }}</b>
                <i aria-hidden="true"></i>
                <span class="bp-tb-ledger-id">{{ heroStats.identityLabel }}</span>
              </button>
            </div>

            <TacticalRankCrest :rank="heroStats.rank" />
          </div>

          <div class="bp-tb-core">
            <div v-for="gauge in gauges" :key="gauge.kind" class="bp-tb-core-row">
              <span class="bp-tb-core-name">{{ gauge.name }}</span>
              <TacticalGaugeTrack :value="gauge.value" :max="gauge.max" :tone="gauge.tone" core />
              <span class="bp-tb-reading">
                <strong>{{ gauge.primaryText }}</strong>
                <template v-if="gauge.secondaryText"> / {{ gauge.secondaryText }}</template>
              </span>
            </div>
            <div v-if="!hasDesktopSidebar" class="bp-tb-core-row">
              <span class="bp-tb-core-name">堕落度</span>
              <TacticalGaugeTrack :value="heroStats.corruption" :max="100" tone="pink" core />
              <span class="bp-tb-reading"><strong>{{ formatInteger(heroStats.corruption) }}</strong> / 100</span>
            </div>
          </div>
        </section>

        </CachedSection>
        </template>
        <template #default>
        <CachedSection>
        <!-- 中部四页签随身抽屉 -->
        <section class="bp-fs-drawer-shell">
          <CachedSection>
          <div class="bp-tb-tab-strip" role="tablist" aria-label="随身情报页签">
            <button
              v-for="tab in drawerTabs"
              :key="tab.id"
              type="button"
              role="tab"
              class="bp-tb-plate bp-tb-btn bp-tb-tab"
              :aria-selected="activeTab === tab.id"
              :aria-pressed="activeTab === tab.id"
              @click="selectTab(tab.id)"
            >
              <TacticalSlantPlate variant="tab" :use-active-gradient="!isMidnightMode && activeTab === tab.id" />
              <span>{{ tab.label }}</span>
              <b v-if="tab.badge > 0" class="bp-tb-tab-count">{{ tab.badge }}</b>
            </button>
          </div>
          </CachedSection>

          <div ref="drawerViewport" class="bp-fs-drawer-viewport">
            <div ref="drawerBody" class="bp-fs-drawer-body" @scroll="positionSkillDetail">
              <CachedSection v-for="tab in visitedTabs" v-show="tab === activeTab" :key="tab" :tab="tab">
              <template #stats>
              <div class="bp-tb-tab-panel">
                <section class="bp-tb-plate bp-tb-instrument" aria-label="主角基础六维">
                  <TacticalArmorPlate :width="419" :height="184" kind="instrument" />
                  <h3 class="bp-tb-plate bp-tb-inst-head">
                    <svg class="bp-tb-paper" viewBox="0 0 405 32" preserveAspectRatio="none" aria-hidden="true">
                      <path
                        d="M9 1h394l-7 30H1Z"
                        fill="var(--bp-tb-head)"
                        stroke="var(--bp-tb-shell-edge)"
                        vector-effect="non-scaling-stroke"
                      />
                      <path d="M268 2h25l-15 28h-25Zm36 0h12l-15 28h-12Z" fill="#7bcdea" opacity="0.22" />
                      <path d="M10 2h236l-2 2H8Z" class="bp-tb-lip" />
                      <path d="M10 2h38l-2 2H8Z" class="bp-tb-scarlet" />
                    </svg>
                    <span>能力分布</span>
                    <button
                      v-if="heroStats.unspentPoints > 0"
                      type="button"
                      class="bp-tb-unspent-btn"
                      @pointerenter="talentWarm.arm"
                      @pointerleave="talentWarm.cancel"
                      @focus="talentWarm.arm"
                      @blur="talentWarm.cancel"
                      @click="emit('open-talent', $event)"
                    >
                      +{{ heroStats.unspentPoints }} 待分配
                    </button>
                    <svg class="bp-tb-slashes" viewBox="0 0 31 12" aria-hidden="true">
                      <path d="M6 1h6L5 11H0Zm9 0h6l-7 10H8Z" fill="currentColor" />
                      <path d="M25 1h6l-7 10h-6Z" class="bp-tb-scarlet" />
                    </svg>
                  </h3>

                  <AttributeCompass :items="sixParams" />
                </section>

                <!-- 独立天赋卡（仅装备天赋时渲染） -->
                <template v-if="talents.length > 0">
                  <div class="bp-tb-sec-head">
                    <svg class="bp-tb-sec-icon" viewBox="0 0 20 20" aria-hidden="true">
                      <path d="m10 0 2.2 7.7L20 10l-7.8 2.2L10 20l-2.2-7.8L0 10l7.8-2.3Z" fill="currentColor" />
                    </svg>
                    <span>已装备天赋</span>
                    <i class="bp-tb-sec-line" aria-hidden="true"></i>
                  </div>
                  <article
                    v-for="talent in talents"
                    :key="talent.id"
                    class="bp-tb-plate bp-tb-talent-card"
                    :data-rarity="talent.rarity"
                  >
                    <TacticalArmorPlate :width="416" :height="72" kind="item" accent="#9f83de" />
                    <ShittimSkillGlyph class="bp-tb-glyph" type="被动" />
                    <div class="bp-tb-talent-copy">
                      <div class="bp-tb-talent-title">
                        <strong>{{ talent.name }}</strong>
                        <span class="bp-tb-plate bp-tb-badge">
                          <TacticalSlantPlate variant="simple" />
                          {{ talent.rarity }}
                        </span>
                      </div>
                      <p v-if="talent.description">{{ talent.description }}</p>
                    </div>
                  </article>
                </template>

                <!-- 主动招式网格 -->
                <div class="bp-tb-sec-head">
                  <svg class="bp-tb-sec-icon" viewBox="0 0 20 20" aria-hidden="true">
                    <path d="m10 0 2.2 7.7L20 10l-7.8 2.2L10 20l-2.2-7.8L0 10l7.8-2.3Z" fill="currentColor" />
                  </svg>
                  <span>主动招式</span>
                  <span v-if="equippedSkills.length > 0" class="bp-tb-sec-count">{{ equippedSkills.length }}</span>
                  <i class="bp-tb-sec-line" aria-hidden="true"></i>
                  <button
                    type="button"
                    class="bp-tb-inline-link"
                    @pointerenter="talentWarm.arm"
                    @pointerleave="talentWarm.cancel"
                    @focus="talentWarm.arm"
                    @blur="talentWarm.cancel"
                    @click="emit('open-talent', $event)"
                  >
                    展开星盘 ›
                  </button>
                </div>

                <div v-if="equippedSkills.length > 0" class="bp-tb-skills">
                  <div
                    v-for="(skill, index) in equippedSkills"
                    :key="skill.key"
                    class="bp-tb-skill-entry"
                    @mouseenter="hoveredEntry = { element: $event.currentTarget as HTMLElement, index }"
                    @mouseleave="hoveredEntry = null"
                    @focusin="focusSkill($event, index)"
                    @focusout="leaveSkillFocus"
                    @keydown.esc="dismissSkillDetail"
                  >
                    <button
                      type="button"
                      class="bp-tb-plate bp-tb-skill"
                      :data-rarity="skill.rarity"
                      :aria-describedby="skill.description ? panelId + '-detail-' + index : undefined"
                      @click="toggleSkillEntry($event, index)"
                    >
                      <TacticalArmorPlate
                        :width="207"
                        :height="58"
                        kind="skill"
                        :accent="skillAccentColor(skill.rarity)"
                      />
                      <ShittimSkillGlyph class="bp-tb-glyph" :type="skill.glyphType" />
                      <span class="bp-tb-skill-body">
                        <span class="bp-tb-skill-top">
                          <strong>{{ skill.name }}</strong>
                          <span class="bp-tb-plate bp-tb-badge">
                            <TacticalSlantPlate variant="simple" />
                            {{ skill.rarity }}
                          </span>
                        </span>
                        <span class="bp-tb-skill-bottom">
                          <em>{{ fullpageLandscape ? skill.level + ' 级' : 'Lv.' + skill.level }}</em>
                          <span v-if="skill.cost !== null" class="bp-tb-plate bp-tb-badge is-cost">
                            <TacticalSlantPlate variant="simple" />
                            {{ skill.cost }} 耐力
                          </span>
                        </span>
                      </span>
                    </button>
                  </div>
                </div>
                <div v-else class="bp-tb-plate bp-tb-empty-card">
                  <TacticalArmorPlate :width="415" :height="52" kind="card" />
                  <span>当前尚未装配主动招式，可在天赋星盘中配置。</span>
                </div>

                <!-- 生效状态（有状态时渲染，常驻不拼「永久」） -->
                <template v-if="activeStatuses.length > 0">
                  <div class="bp-tb-sec-head">
                    <svg class="bp-tb-sec-icon" viewBox="0 0 20 20" aria-hidden="true">
                      <path d="m10 0 2.2 7.7L20 10l-7.8 2.2L10 20l-2.2-7.8L0 10l7.8-2.3Z" fill="currentColor" />
                    </svg>
                    <span>生效状态</span>
                    <i class="bp-tb-sec-line" aria-hidden="true"></i>
                  </div>
                  <div class="bp-tb-state-list">
                    <span
                      v-for="status in activeStatuses"
                      :key="status.key"
                      class="bp-tb-plate bp-tb-state-chip"
                      :class="{ 'is-timed': status.turns !== null }"
                    >
                      <TacticalSlantPlate variant="simple" />
                      <svg class="bp-tb-paper" viewBox="0 0 100 24" preserveAspectRatio="none" aria-hidden="true">
                        <path d="M9 2h3L5 22H2Z" class="bp-tb-lip" />
                      </svg>
                      <svg class="bp-tb-state-gem" viewBox="0 0 20 20" aria-hidden="true">
                        <path d="m10 0 2.2 7.7L20 10l-7.8 2.2L10 20l-2.2-7.8L0 10l7.8-2.3Z" fill="currentColor" />
                      </svg>
                      <span>{{ status.name }}</span>
                      <span v-if="status.turns !== null" class="bp-tb-plate bp-tb-badge is-turns">
                        <TacticalSlantPlate variant="simple" />
                        {{ status.turns }}回合
                      </span>
                    </span>
                  </div>
                </template>
              </div>

              </template>
              <template #bag>
              <div class="bp-tb-tab-panel">
                <div class="bp-tb-sec-head">
                  <svg class="bp-tb-sec-icon" viewBox="0 0 20 20" aria-hidden="true">
                    <path d="m10 0 2.2 7.7L20 10l-7.8 2.2L10 20l-2.2-7.8L0 10l7.8-2.3Z" fill="currentColor" />
                  </svg>
                  <span>随身背包</span>
                  <span v-if="bagItems.length > 0" class="bp-tb-sec-count">{{ bagItems.length }}</span>
                  <i class="bp-tb-sec-line" aria-hidden="true"></i>
                  <button type="button" class="bp-tb-inline-link" @click="emit('open-shop')">前往辣妹24 ›</button>
                </div>

                <div v-if="bagItems.length > 0" class="bp-tb-card-stack">
                  <article v-for="item in bagItems" :key="item.key" class="bp-tb-plate bp-tb-item-card">
                    <TacticalArmorPlate
                      :width="415"
                      :height="100"
                      kind="item"
                      :accent="skillAccentColor(item.rarity || 'B')"
                    />
                    <div class="bp-tb-item-head">
                      <span class="bp-tb-plate bp-tb-stamp" :data-rarity="item.rarity || 'C'">
                        <TacticalSlantPlate variant="simple" />
                        {{ item.rarity || '物' }}
                      </span>
                      <strong>{{ item.name }}</strong>
                      <span class="bp-tb-plate bp-tb-badge">
                        <TacticalSlantPlate variant="simple" />
                        ×{{ item.count }}
                      </span>
                      <button
                        type="button"
                        class="bp-tb-plate bp-tb-btn bp-tb-action"
                        @click="fillBagItemAction(item.name)"
                      >
                        <TacticalSlantPlate variant="action" />
                        填入行动
                      </button>
                    </div>
                    <p v-if="item.desc" class="bp-tb-body-copy">{{ item.desc }}</p>
                  </article>
                </div>

                <div v-else class="bp-tb-plate bp-tb-empty-card">
                  <TacticalArmorPlate :width="415" :height="56" kind="card" />
                  <span>随身背包暂无道具。</span>
                </div>
              </div>

              </template>
              <template #intel>
              <div class="bp-tb-tab-panel">
                <template v-if="parallelEvents.length > 0">
                  <div class="bp-tb-sec-head">
                    <svg class="bp-tb-sec-icon" viewBox="0 0 20 20" aria-hidden="true">
                      <path d="m10 0 2.2 7.7L20 10l-7.8 2.2L10 20l-2.2-7.8L0 10l7.8-2.3Z" fill="currentColor" />
                    </svg>
                    <span>学园并行事件</span>
                    <span class="bp-tb-sec-count">{{ parallelEvents.length }}</span>
                    <i class="bp-tb-sec-line" aria-hidden="true"></i>
                  </div>

                  <div class="bp-tb-card-stack">
                    <article
                      v-for="(event, index) in parallelEvents"
                      :key="`${event.character}-${index}`"
                      class="bp-tb-plate bp-tb-feed-card"
                    >
                      <TacticalArmorPlate :width="415" :height="92" kind="card" />
                      <header class="bp-tb-feed-head">
                        <div class="bp-tb-avatar is-sm">
                          <svg class="bp-tb-paper" viewBox="0 0 62 62" aria-hidden="true">
                            <path
                              :d="TACTICAL_AVATAR_OCTAGON"
                              fill="var(--bp-tb-minor)"
                              stroke="var(--bp-tb-rim)"
                              stroke-width="1.5"
                              vector-effect="non-scaling-stroke"
                            />
                            <path :d="TACTICAL_AVATAR_CORNERS" class="bp-tb-hair" vector-effect="non-scaling-stroke" />
                          </svg>
                          <span
                            v-if="avatarSource(resolveParallelEventAvatarUrl(event.character))"
                            class="bp-tb-avatar-window"
                          >
                            <img
                              :src="avatarSource(resolveParallelEventAvatarUrl(event.character))"
                              alt=""
                              decoding="async"
                              loading="lazy"
                              @error="onAvatarError"
                            />
                          </span>
                          <span v-else class="bp-tb-avatar-window"><CrowdPortrait /></span>
                        </div>
                        <div class="bp-tb-feed-meta">
                          <strong>{{ event.character }}</strong>
                          <small>{{ resolveParallelEventAffiliation(event.character) }}</small>
                        </div>
                      </header>
                      <p class="bp-tb-body-copy">{{ event.description }}</p>
                    </article>
                  </div>
                </template>

                <template v-if="jsonPatchPanel !== null">
                  <div class="bp-tb-sec-head">
                    <svg class="bp-tb-sec-icon" viewBox="0 0 20 20" aria-hidden="true">
                      <path d="m10 0 2.2 7.7L20 10l-7.8 2.2L10 20l-2.2-7.8L0 10l7.8-2.3Z" fill="currentColor" />
                    </svg>
                    <span>本轮状态变更</span>
                    <span v-if="jsonPatchPanel.operations.length > 0" class="bp-tb-sec-count">
                      {{ jsonPatchPanel.operations.length }}
                    </span>
                    <i class="bp-tb-sec-line" aria-hidden="true"></i>
                    <button
                      v-if="jsonPatchPanel.operations.length > 0"
                      type="button"
                      class="bp-tb-plate bp-tb-btn bp-tb-action is-compact"
                      :disabled="jsonPatchAudit.status === 'checking'"
                      @click="emit('audit-jsonpatch')"
                    >
                      <TacticalSlantPlate variant="action" />
                      {{ jsonPatchAudit.status === 'checking' ? '校对中' : '校对状态' }}
                    </button>
                  </div>

                  <div
                    v-if="jsonPatchAudit.status !== 'idle'"
                    :class="['bp-tb-plate', 'bp-tb-audit-banner', `is-${jsonPatchAudit.status}`]"
                  >
                    <TacticalArmorPlate :width="415" :height="46" kind="card" />
                    <span>{{ jsonPatchAudit.summary }}</span>
                  </div>

                  <div v-if="jsonPatchPanel.operations.length > 0" class="bp-tb-card-stack">
                    <article
                      v-for="operation in jsonPatchPanel.operations"
                      :key="`${operation.index}-${operation.op}-${operation.path}`"
                      :class="['bp-tb-plate', 'bp-tb-change-card', `is-${operation.tone}`]"
                    >
                      <TacticalArmorPlate :width="415" :height="54" kind="card" />
                      <span class="bp-tb-plate bp-tb-badge bp-tb-op-badge">
                        <TacticalSlantPlate variant="simple" />
                        {{ operation.opLabel }}
                      </span>
                      <div class="bp-tb-change-body">
                        <small>{{ operation.pathTrail }}</small>
                        <strong>{{ operation.title }}</strong>
                      </div>
                      <b class="bp-tb-change-val">
                        {{ operation.valuePrefix }}{{ operation.valueText ?? operation.emptyValueText }}
                      </b>
                    </article>
                  </div>
                </template>

                <div v-if="parallelEvents.length === 0 && jsonPatchPanel === null" class="bp-tb-plate bp-tb-empty-card">
                  <TacticalArmorPlate :width="415" :height="56" kind="card" />
                  <span>本轮暂无额外并行事件或状态变更记录。</span>
                </div>
              </div>

              </template>
              <template #rel>
              <div class="bp-tb-tab-panel">
                <div class="bp-tb-sec-head">
                  <svg class="bp-tb-sec-icon" viewBox="0 0 20 20" aria-hidden="true">
                    <path d="m10 0 2.2 7.7L20 10l-7.8 2.2L10 20l-2.2-7.8L0 10l7.8-2.3Z" fill="currentColor" />
                  </svg>
                  <span>本处同场角色</span>
                  <span class="bp-tb-sec-count">{{ presentContacts.length }}</span>
                  <i class="bp-tb-sec-line" aria-hidden="true"></i>
                  <button type="button" class="bp-tb-inline-link" @click="emit('open-shittim', $event)">
                    展开什亭之匣 ›
                  </button>
                </div>

                <div v-if="presentContacts.length > 0" class="bp-tb-card-stack">
                  <article v-for="contact in presentContacts" :key="contact.name" class="bp-tb-plate bp-tb-rel-card">
                    <TacticalArmorPlate :width="415" :height="75" kind="card" />
                    <div class="bp-tb-avatar is-sm">
                      <svg class="bp-tb-paper" viewBox="0 0 62 62" aria-hidden="true">
                        <path
                          :d="TACTICAL_AVATAR_OCTAGON"
                          fill="var(--bp-tb-minor)"
                          stroke="var(--bp-tb-rim)"
                          stroke-width="1.5"
                          vector-effect="non-scaling-stroke"
                        />
                        <path :d="TACTICAL_AVATAR_CORNERS" class="bp-tb-hair" vector-effect="non-scaling-stroke" />
                      </svg>
                      <span v-if="avatarSource(contact.avatarUrl)" class="bp-tb-avatar-window">
                        <img :src="avatarSource(contact.avatarUrl)" :alt="contact.name" decoding="async" @error="onAvatarError" />
                      </span>
                      <span v-else class="bp-tb-avatar-window"><CrowdPortrait /></span>
                    </div>

                    <div class="bp-tb-rel-copy">
                      <div class="bp-tb-rel-name">
                        <strong>{{ contact.name }}</strong>
                        <span class="bp-tb-plate bp-tb-badge">
                          <TacticalSlantPlate variant="simple" />
                          好感 {{ Math.round(contact.affection) }}
                        </span>
                      </div>
                      <p>{{ contact.faction }} · {{ contact.relationType }}</p>
                    </div>

                    <button
                      type="button"
                      class="bp-tb-plate bp-tb-btn bp-tb-action"
                      @click="emit('open-contact-dossier', contact, $event)"
                    >
                      <TacticalSlantPlate variant="action" />
                      情报
                    </button>
                  </article>
                </div>

                <div v-else class="bp-tb-plate bp-tb-empty-card">
                  <TacticalArmorPlate :width="415" :height="56" kind="card" />
                  <span>当前地点暂无登记在场角色。</span>
                </div>
              </div>
              </template>
              </CachedSection>
            </div>

            <!-- 招式悬停/聚焦闭合矢量详情浮层 -->
            <aside
              v-if="activeSkillDetail"
              :id="detailId"
              class="bp-tb-plate bp-tb-detail"
              role="tooltip"
              :style="detailPosition"
            >
              <TacticalArmorPlate
                :width="395"
                :height="92"
                kind="item"
                :accent="skillAccentColor(activeSkillDetail.rarity)"
              />
              <header class="bp-tb-detail-head">
                <strong>{{ activeSkillDetail.name }}</strong>
                <span class="bp-tb-plate bp-tb-badge">
                  <TacticalSlantPlate variant="simple" />
                  {{ activeSkillDetail.rarity }}
                </span>
                <span class="bp-tb-detail-lv">{{ fullpageLandscape ? activeSkillDetail.level + ' 级' : 'Lv.' + activeSkillDetail.level }}</span>
                <span v-if="activeSkillDetail.cost !== null" class="bp-tb-plate bp-tb-badge is-cost">
                  <TacticalSlantPlate variant="simple" />
                  {{ activeSkillDetail.cost }} 耐力
                </span>
              </header>
              <p>{{ activeSkillDetail.description }}</p>
            </aside>

            <!-- 填入行动轻量提示 -->
            <div v-if="toastMessage" class="bp-tb-plate bp-tb-toast" role="status">
              <TacticalSlantPlate variant="simple" />
              <span>{{ toastMessage }}</span>
            </div>
          </div>
        </section>
        </CachedSection>
        </template>
        <template #facilities>
        <CachedSection>
        <!-- 学园设施入口 -->
        <section class="bp-fs-banners-panel" aria-label="学园功能集">
          <div class="bp-tb-sec-head is-banners">
            <svg class="bp-tb-sec-icon" viewBox="0 0 20 20" aria-hidden="true">
              <path d="m10 0 2.2 7.7L20 10l-7.8 2.2L10 20l-2.2-7.8L0 10l7.8-2.3Z" fill="currentColor" />
            </svg>
            <span>快速前往</span>
            <i class="bp-tb-sec-line" aria-hidden="true"></i>
          </div>

          <div class="bp-tb-launchers">
            <!-- 1. 校园地图（纯矢量 3D 等轴测建筑沙盘 + 真圆扫描雷达） -->
            <button
              type="button"
              class="bp-tb-plate bp-tb-banner"
              style="--bp-tb-tone: #4cc9ff"
              @click="emit('open-map', $event)"
            >
              <TacticalArmorPlate :width="205" :height="64" kind="banner" />
              <span class="bp-tb-art-bay is-vector" aria-hidden="true">
                <TacticalBannerArt variant="map" />
              </span>
              <svg class="bp-tb-banner-frame" viewBox="0 0 205 64" preserveAspectRatio="none" aria-hidden="true">
                <defs>
                  <clipPath :id="`${panelId}-banner-cut`">
                    <path :d="TACTICAL_BANNER_OUTER" />
                  </clipPath>
                </defs>
                <g :clip-path="`url(#${panelId}-banner-cut)`">
                  <path d="M118 3h2.2l-17 58h-2.2Z" fill="#4cc9ff" />
                  <path d="M121 3h.95l-17 58h-.95Z" fill="#ffffff" opacity="0.92" />
                  <path d="M145 59h22m4 0h10" stroke="#ffffff" stroke-opacity="0.9" stroke-width="1.25" />
                  <path d="M70 0h16l-20 64H50Z" class="bp-tb-sweep" fill="#ffffff" />
                </g>
                <path :d="TACTICAL_BANNER_OUTER" class="bp-tb-rim" stroke-width="1.3" vector-effect="non-scaling-stroke" />
              </svg>
              <span class="bp-tb-banner-copy">
                <strong>校园地图</strong>
                <small>{{ stageLocationLabel }}</small>
              </span>
            </button>

            <!-- 2. 什亭之匣（纯矢量悬浮银蓝秘匣平板 + 呼吸双环光环） -->
            <button
              v-if="hasDesktopSidebar"
              type="button"
              class="bp-tb-plate bp-tb-banner"
              style="--bp-tb-tone: #25e2ea"
              @click="emit('open-shittim', $event)"
            >
              <TacticalArmorPlate :width="205" :height="64" kind="banner" />
              <span class="bp-tb-art-bay is-vector" aria-hidden="true">
                <TacticalBannerArt variant="shittim" />
              </span>
              <svg class="bp-tb-banner-frame" viewBox="0 0 205 64" preserveAspectRatio="none" aria-hidden="true">
                <g :clip-path="`url(#${panelId}-banner-cut)`">
                  <path d="M118 3h2.2l-17 58h-2.2Z" fill="#25e2ea" />
                  <path d="M121 3h.95l-17 58h-.95Z" fill="#ffffff" opacity="0.92" />
                  <path d="M145 59h22m4 0h10" stroke="#ffffff" stroke-opacity="0.9" stroke-width="1.25" />
                  <path d="M70 0h16l-20 64H50Z" class="bp-tb-sweep" fill="#ffffff" />
                </g>
                <path :d="TACTICAL_BANNER_OUTER" class="bp-tb-rim" stroke-width="1.3" vector-effect="non-scaling-stroke" />
              </svg>
              <span class="bp-tb-banner-copy">
                <strong>什亭之匣</strong>
                <small>在场 {{ presentCount }} 人</small>
              </span>
            </button>

            <!-- 3. 天赋星盘（纯矢量深靛星穹真圆多层立体浑天星轨仪） -->
            <button
              type="button"
              class="bp-tb-plate bp-tb-banner"
              style="--bp-tb-tone: #ad8bff"
              @pointerenter="talentWarm.arm"
              @pointerleave="talentWarm.cancel"
              @focus="talentWarm.arm"
              @blur="talentWarm.cancel"
              @click="emit('open-talent', $event)"
            >
              <TacticalArmorPlate :width="205" :height="64" kind="banner" />
              <span class="bp-tb-art-bay is-vector" aria-hidden="true">
                <TacticalBannerArt variant="talent" />
              </span>
              <svg class="bp-tb-banner-frame" viewBox="0 0 205 64" preserveAspectRatio="none" aria-hidden="true">
                <g :clip-path="`url(#${panelId}-banner-cut)`">
                  <path d="M118 3h2.2l-17 58h-2.2Z" fill="#ad8bff" />
                  <path d="M121 3h.95l-17 58h-.95Z" fill="#ffffff" opacity="0.92" />
                  <path d="M145 59h22m4 0h10" stroke="#ffffff" stroke-opacity="0.9" stroke-width="1.25" />
                  <path d="M70 0h16l-20 64H50Z" class="bp-tb-sweep" fill="#ffffff" />
                </g>
                <path :d="TACTICAL_BANNER_OUTER" class="bp-tb-rim" stroke-width="1.3" vector-effect="non-scaling-stroke" />
              </svg>
              <span class="bp-tb-banner-copy">
                <strong>天赋星盘</strong>
                <small>{{ heroStats.unspentPoints > 0 ? `+${heroStats.unspentPoints} 待分配` : '潜能星轨' }}</small>
              </span>
            </button>

            <!-- 4. 如月银行（如月诗乃原版面部特写聚焦） -->
            <button
              type="button"
              class="bp-tb-plate bp-tb-banner is-art-focus"
              style="--bp-tb-tone: #f2bc67"
              @click="emit('open-bank')"
            >
              <TacticalArmorPlate :width="205" :height="64" kind="banner" />
              <span class="bp-tb-art-bay is-portrait is-bank" aria-hidden="true">
                <img :src="fullscreenBankArtworkUrl" alt="" decoding="async" draggable="false" />
              </span>
              <svg class="bp-tb-banner-frame" viewBox="0 0 205 64" preserveAspectRatio="none" aria-hidden="true">
                <g :clip-path="`url(#${panelId}-banner-cut)`">
                  <path d="M118 3h2.2l-17 58h-2.2Z" fill="#f2bc67" />
                  <path d="M121 3h.95l-17 58h-.95Z" fill="#ffffff" opacity="0.92" />
                  <path d="M145 59h22m4 0h10" stroke="#ffffff" stroke-opacity="0.88" stroke-width="1.25" />
                  <path d="M70 0h16l-20 64H50Z" class="bp-tb-sweep" fill="#ffffff" />
                </g>
                <path :d="TACTICAL_BANNER_OUTER" class="bp-tb-rim" stroke-width="1.3" vector-effect="non-scaling-stroke" />
              </svg>
              <span class="bp-tb-banner-copy">
                <strong>如月银行</strong>
                <small>{{ formatInteger(heroStats.credits) }}{{ fullpageLandscape ? ' 信用点' : ' CP' }}</small>
              </span>
            </button>

            <!-- 5. 辣妹 24（店员墨镜笑脸原版面部特写聚焦） -->
            <button
              type="button"
              class="bp-tb-plate bp-tb-banner is-art-focus"
              style="--bp-tb-tone: #ff7ab5"
              @click="emit('open-shop')"
            >
              <TacticalArmorPlate :width="205" :height="64" kind="banner" />
              <span class="bp-tb-art-bay is-portrait is-shop" aria-hidden="true">
                <img :src="fullscreenGyaru24ArtworkUrl" alt="" decoding="async" draggable="false" />
              </span>
              <svg class="bp-tb-banner-frame" viewBox="0 0 205 64" preserveAspectRatio="none" aria-hidden="true">
                <g :clip-path="`url(#${panelId}-banner-cut)`">
                  <path d="M118 3h2.2l-17 58h-2.2Z" fill="#ff7ab5" />
                  <path d="M121 3h.95l-17 58h-.95Z" fill="#ffffff" opacity="0.92" />
                  <path d="M145 59h22m4 0h10" stroke="#ffffff" stroke-opacity="0.88" stroke-width="1.25" />
                  <path d="M70 0h16l-20 64H50Z" class="bp-tb-sweep" fill="#ffffff" />
                </g>
                <path :d="TACTICAL_BANNER_OUTER" class="bp-tb-rim" stroke-width="1.3" vector-effect="non-scaling-stroke" />
              </svg>
              <span class="bp-tb-banner-copy">
                <strong>{{ hasDesktopSidebar ? '辣妹 24' : '辣妹24' }}</strong>
                <small>便利店补给</small>
              </span>
            </button>

            <!-- 6. 便携小手机（普拉娜上沿轻破框） -->
            <button
              v-if="hasDesktopSidebar"
              type="button"
              class="bp-tb-plate bp-tb-banner"
              style="--bp-tb-tone: #fe6885"
              @click="sidebarMode = 'phone'"
            >
              <TacticalArmorPlate :width="205" :height="64" kind="banner">
                <defs>
                  <clipPath :id="`${panelId}-bay-5`">
                    <path :d="TACTICAL_BANNER_PANE" />
                  </clipPath>
                </defs>
                <g :clip-path="`url(#${panelId}-bay-5)`">
                  <path :d="TACTICAL_BANNER_PANE" fill="var(--bp-tb-port)" />
                  <g fill="none" stroke="#fe6885">
                    <ellipse cx="161" cy="53" rx="30" ry="7" />
                    <ellipse cx="161" cy="53" rx="23" ry="4" opacity="0.7" />
                  </g>
                </g>
                <path d="M118 3h2l-17 58h-2Z" fill="#fe6885" />
                <path d="M121 3h.9l-17 58h-.9Z" fill="#ffffff" opacity="0.9" />
                <path d="M145 59h22m4 0h10" stroke="#ffffff" stroke-width="1.25" />
                <path d="M70 0h16l-20 64H50Z" class="bp-tb-sweep" fill="#ffffff" />
              </TacticalArmorPlate>
              <img class="bp-tb-pop" :src="planaLauncherUrl" alt="" decoding="async" />
              <span class="bp-tb-banner-copy">
                <strong>随身终端</strong>
                <small>切至手机副屏</small>
              </span>
            </button>
          </div>
        </section>
        </CachedSection>
        </template>
        </TacticalOverviewLayout>
      </div>
    </div>
  </aside>
</template>

<script setup lang="ts">
import { CrowdPortrait } from '../vector/crowd-portrait';
import { computed, defineComponent, Fragment, h, nextTick, onBeforeUnmount, ref, shallowRef, useId, watch, type PropType, type VNode } from 'vue';
import { useResizeObserver } from '@vueuse/core';
import { canonicalImageSource } from '../assets/persistent-image-cache';
import { formatInteger } from './tactical-overview-data';
import MobileWorkspaceBar from './MobileWorkspaceBar.vue';
import TacticalOverviewLayout from './TacticalOverviewLayout.vue';
import { useWorkspacePersonalInfo, type WorkspaceOverviewProps, type WorkspaceOverviewEvents } from './use-workspace-personal-info';
import ShittimSkillGlyph from '../vector/ShittimSkillGlyph.vue';
import { fullscreenBankArtworkUrl } from '../bank/loan';
import { useNarrativeChatTheme } from '../modules/narrative-chat-theme';
import { PHONE_LAUNCHER_PORTRAITS } from '../phone/terminal/shared/launcher-portraits';
import { fullscreenGyaru24ArtworkUrl } from '../shop/artwork';
import AmamiMark from '../vector/AmamiMark.vue';
import DockedSkylinkSubscreen from './DockedSkylinkSubscreen.vue';
import TacticalArmorPlate from './TacticalArmorPlate.vue';
import AttributeCompass from './AttributeCompass.vue';
import TacticalBannerArt from './TacticalBannerArt.vue';
import TacticalGaugeTrack from './TacticalGaugeTrack.vue';
import { createHoverPrewarmer, prewarmTalentStar } from '../engine/prewarm';
const talentWarm = createHoverPrewarmer(prewarmTalentStar);
import TacticalHologramBackdrop from './TacticalHologramBackdrop.vue';
import TacticalRankCrest from './TacticalRankCrest.vue';
import TacticalSlantPlate from './TacticalSlantPlate.vue';
import {
  TACTICAL_AVATAR_CORNERS,
  TACTICAL_AVATAR_OCTAGON,
  TACTICAL_BANNER_OUTER,
  TACTICAL_BANNER_PANE,
} from './tactical-svg';

const props = defineProps<WorkspaceOverviewProps & {
  overviewOnly?: boolean;
  fullpageLandscape?: boolean;
  stageOverlayActive?: boolean;
}>();

const emit = defineEmits<WorkspaceOverviewEvents & { 'open-phone': []; close: [] }>();

const { isMidnightMode, toggleMidnightMode } = useNarrativeChatTheme();
const hasDesktopSidebar = computed(() => !props.fullpageLandscape && !props.overviewOnly);
const collapsed = defineModel<boolean>('collapsed', { default: false });
const sidebarMode = ref<'phone' | 'tactical'>(hasDesktopSidebar.value ? 'phone' : 'tactical');
const phoneVisible = computed(() => hasDesktopSidebar.value && !collapsed.value && sidebarMode.value === 'phone');
const tacticalVisible = computed(() => !collapsed.value && sidebarMode.value === 'tactical');
const phoneVisited = ref(sidebarMode.value === 'phone');
const tacticalVisited = ref(sidebarMode.value === 'tactical');
watch(sidebarMode, mode => {
  if (mode === 'phone') phoneVisited.value = true;
  else tacticalVisited.value = true;
});

type OverviewTab = 'stats' | 'bag' | 'intel' | 'rel';
const activeTab = ref<OverviewTab>('stats');
const visitedTabs = shallowRef<OverviewTab[]>(['stats']);
const CachedSection = defineComponent({
  props: { tab: String as PropType<OverviewTab> },
  setup(section, { slots }) {
    const content = computed(() => {
      const children = slots[section.tab ?? 'default']?.() ?? [];
      return children.length === 1 ? children[0] : h(Fragment, null, children);
    });
    const visibleContent = computed<VNode | undefined>(last => {
      if (!tacticalVisible.value || (section.tab && activeTab.value !== section.tab)) return last;
      return content.value;
    });
    return () => visibleContent.value;
  },
});
const drawerBody = ref<HTMLElement>();
const tabScroll = new Map<OverviewTab, number>();
function selectTab(tab: OverviewTab) {
  if (tab === activeTab.value) return;
  if (props.fullpageLandscape && drawerBody.value) tabScroll.set(activeTab.value, drawerBody.value.scrollTop);
  if (!visitedTabs.value.includes(tab)) visitedTabs.value = [...visitedTabs.value, tab];
  activeTab.value = tab;
  if (props.fullpageLandscape) void nextTick(() => {
    if (drawerBody.value && activeTab.value === tab) drawerBody.value.scrollTop = tabScroll.get(tab) ?? 0;
  });
}
const panelId = `bp-fs-b1-${useId().replace(/[^a-zA-Z0-9_-]/g, '')}`;
const drawerViewport = ref<HTMLElement>();
type SkillAnchor = { element: HTMLElement; index: number };
const hoveredEntry = shallowRef<SkillAnchor | null>(null);
const focusedEntry = shallowRef<SkillAnchor | null>(null);
const detailAnchor = computed(() => hoveredEntry.value ?? focusedEntry.value);
const positionedSkill = ref<number | null>(null);
const detailId = computed(() => `${panelId}-detail-${positionedSkill.value}`);
const detailPosition = ref<{ top?: string; bottom?: string; maxHeight?: string }>({});
const failedAvatarUrls = ref(new Set<string>());

function avatarSource(url: string | null) {
  if (!url) return undefined;
  if (!props.fullpageLandscape || !failedAvatarUrls.value.has(url)) return url;
  const original = canonicalImageSource(url);
  return failedAvatarUrls.value.has(original) ? undefined : original;
}

function onAvatarError(event: Event) {
  if (props.fullpageLandscape) failedAvatarUrls.value.add((event.currentTarget as HTMLImageElement).src);
}

let layoutFrame = 0;
function positionSkillDetail() {
  if (layoutFrame || !detailAnchor.value) return;
  layoutFrame = requestAnimationFrame(() => {
    layoutFrame = 0;
    const viewport = drawerViewport.value;
    const anchor = detailAnchor.value;
    const height = viewport?.clientHeight;
    positionedSkill.value = null;
    if (!viewport || !anchor || !height || !viewport.contains(anchor.element)) return;
    const bounds = viewport.getBoundingClientRect();
    const card = anchor.element.getBoundingClientRect();
    if (card.bottom <= bounds.top || card.top >= bounds.bottom) return;
    const scale = bounds.height / height;
    const above = (card.top - bounds.top) / scale;
    const below = (bounds.bottom - card.bottom) / scale;
    detailPosition.value = below >= above
      ? { top: `${height - below + 4}px`, maxHeight: `${Math.max(72, below - 8)}px` }
      : { bottom: `${height - above + 4}px`, maxHeight: `${Math.max(72, above - 8)}px` };
    positionedSkill.value = anchor.index;
  });
}

function dismissSkillDetail() {
  hoveredEntry.value = null;
  focusedEntry.value = null;
}

function toggleSkillEntry(event: MouseEvent, index: number) {
  const element = (event.currentTarget as HTMLElement).parentElement!;
  focusedEntry.value = focusedEntry.value?.element === element ? null : { element, index };
}

function focusSkill(event: FocusEvent, index: number) {
  hoveredEntry.value = null;
  focusedEntry.value = { element: event.currentTarget as HTMLElement, index };
}

function leaveSkillFocus(event: FocusEvent) {
  if (!(event.currentTarget as HTMLElement).contains(event.relatedTarget as Node | null)) focusedEntry.value = null;
}

watch(detailAnchor, () => {
  positionedSkill.value = null;
  positionSkillDetail();
});
onBeforeUnmount(() => {
  cancelAnimationFrame(layoutFrame);
  talentWarm.cancel();
});
watch([activeTab, sidebarMode, collapsed], dismissSkillDetail);
useResizeObserver(drawerViewport, positionSkillDetail);

const planaLauncherUrl = PHONE_LAUNCHER_PORTRAITS.midnight.url;

const { overview, presentContacts, presentCount, turnUpdateCount, personalInfoSnapshot, personalInfoActions, fillBagItemAction, toastMessage } =
  useWorkspacePersonalInfo(props, emit, () => { if (props.fullpageLandscape) emit('close'); }, () => phoneVisible.value);
const heroStats = computed(() => overview.value.heroStats);
const gauges = computed(() => overview.value.gauges);
const sixParams = computed(() => overview.value.sixParams);
const talents = computed(() => overview.value.talents);
const equippedSkills = computed(() => overview.value.equippedSkills);
const activeStatuses = computed(() => overview.value.activeStatuses);
const bagItems = computed(() => overview.value.bagItems);

function skillAccentColor(rarity: string) {
  if (rarity === 'C') return '#779daa';
  if (rarity === 'B') return '#43afda';
  if (rarity === 'A') return '#a878f0';
  if (rarity === 'S') return '#f2b84b';
  return '#f45175';
}

const activeSkillDetail = computed(() => {
  const index = positionedSkill.value;
  if (index === null) return null;
  const skill = equippedSkills.value[index];
  return skill && skill.description ? skill : null;
});

const modeSwitch = ref<HTMLElement>();
const phoneTab = ref<HTMLButtonElement>();
const tacticalTab = ref<HTMLButtonElement>();
const modeSliderStyle = shallowRef<{ width: string; transform: string }>();

function measureModeSlider() {
  const tab = sidebarMode.value === 'phone' ? phoneTab.value : tacticalTab.value;
  const width = tab?.offsetWidth;
  modeSliderStyle.value = tab && width ? { width: `${width}px`, transform: `translateX(${tab.offsetLeft}px)` } : undefined;
}

watch(sidebarMode, measureModeSlider, { flush: 'post' });
useResizeObserver([modeSwitch, phoneTab, tacticalTab], measureModeSlider, { box: 'border-box' });

const drawerTabs = computed<{ id: OverviewTab; label: string; badge: number }[]>(previous => !tacticalVisible.value ? previous ?? [] : [
  { id: 'stats' as const, label: '属性六维', badge: 0 },
  { id: 'bag' as const, label: '随身背包', badge: overview.value.bagCount ?? bagItems.value.length },
  { id: 'intel' as const, label: '本轮动态', badge: turnUpdateCount.value },
  { id: 'rel' as const, label: '在场关系', badge: presentCount.value },
]);

</script>
