<template>
  <section
    ref="stageEl"
    class="battle-stage"
    :class="{ 'is-invert-hit': invertHit, 'is-escape-shake': escapeFailureShaking }"
    :style="{ '--hud-scale': computedHudScale.toFixed(3) }"
    :data-stage-mode="displayMode"
    :data-theme="activeTheme"
    :data-phase="stagePhase"
    :data-input="inputMode"
    :data-motion="motionReduced ? 'reduced' : 'full'"
    aria-label="39号综合竞技场 · 3D 战斗舞台"
  >
    <!-- 3D Three.js Circular Coliseum Canvas -->
    <canvas ref="webglCanvas" class="battle-webgl-canvas"></canvas>

    <!-- Graceful 2D Fallback if WebGL or Three.js CDN is unavailable -->
    <div v-if="webglFallback" class="battle-fallback-2d" aria-hidden="true">
      <BattleField />
      <img v-if="playerPortraitUrl" class="fallback-standee is-player" :src="playerPortraitUrl" :alt="player.name" />
      <img v-if="enemyPortraitUrl" class="fallback-standee is-enemy" :src="enemyPortraitUrl" :alt="enemy.name" />
    </div>

    <!-- Subtle Broadcast Frame Corners -->
    <div class="broadcast-corners" aria-hidden="true">
      <svg viewBox="0 0 1336 812" preserveAspectRatio="none">
        <path d="M2 24 V2 H26" fill="none" stroke="rgba(15,50,84,0.32)" stroke-width="2" />
        <path d="M1334 24 V2 H1310" fill="none" stroke="rgba(15,50,84,0.32)" stroke-width="2" />
        <path d="M2 788 V810 H26" fill="none" stroke="rgba(15,50,84,0.32)" stroke-width="2" />
        <path d="M1334 788 V810 H1310" fill="none" stroke="rgba(15,50,84,0.32)" stroke-width="2" />
      </svg>
    </div>

    <!-- 1. TOP-LEFT: Broadcast Bug + Return + Scale/Theme/Motion + Round Timeline -->
    <aside class="arena-top-left" aria-label="赛事回合与行动序">
      <div class="broadcast-head">
        <div class="round-bug">
          <b class="venue-number">39</b>
          <strong class="venue-title">{{ venueShortTitle }}</strong>
          <span v-if="isBossFight" class="boss-crown-tag">BOSS</span>
          <span class="phase-label-chip">{{ phaseText }}</span>
        </div>

        <div class="sk-top-controls">
          <button v-if="showReturnButton" class="sk-back-btn" type="button" @click="emit('return-to-story')">
            <span v-html="staticIcons.back"></span>
            <span>返回正文</span>
          </button>

          <button
            class="sk-util-btn"
            type="button"
            :class="{ 'is-active': uiScale === 1.2 }"
            :title="uiScale === 1.2 ? '切换回默认界面大小' : '放大界面显示（1.2×）'"
            @click="emit('set-ui-scale', uiScale === 1.2 ? 1 : 1.2)"
          >
            <span>{{ uiScale === 1.2 ? '1.2×' : '1×' }}</span>
          </button>

          <button
            class="sk-util-btn"
            type="button"
            :title="`切换赛场天光（当前：${themeLabel}）`"
            @click="cycleTheme"
          >
            <span>{{ themeLabel }}</span>
          </button>

          <button
            class="sk-util-btn"
            type="button"
            :class="{ 'is-active': motionReduced }"
            :aria-label="motionReduced ? '开启动效' : '减少动效'"
            :title="motionReduced ? '开启动效' : '减少动效'"
            @click="emit('toggle-motion')"
          >
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path v-if="motionReduced" d="m8 5 11 7-11 7Z" />
              <path v-else d="M7 5v14M17 5v14" />
            </svg>
          </button>
        </div>
      </div>

      <div class="arena-tl-bar">
        <span class="round-count">
          ROUND<strong>{{ String(turnState.currentTurn).padStart(2, '0') }}</strong>
        </span>
        <div class="turn-strip" aria-label="行动顺序">
          <svg class="queue-rail" viewBox="0 0 300 12" preserveAspectRatio="none" aria-hidden="true">
            <path d="M0 5h292" stroke="#082b4d" stroke-width="5" />
            <path d="M0 4h295" stroke="#36dfff" />
            <path d="M1 7h287" stroke="#6fe8ff" stroke-width="3" stroke-dasharray="1 4" />
            <path d="m290 0 10 5-10 6z" fill="#08c8ef" />
          </svg>
          <div
            v-for="(slot, idx) in timelineSlots"
            :key="idx"
            class="turn-chip"
            :class="{ 'is-enemy': slot.side === 'enemy', 'is-active': slot.active }"
            :title="slot.name"
          >
            <span class="turn-chip-ava">
              <i
                :style="{
                  '--img': slot.img ? `url('${slot.img}')` : 'none',
                  '--pos': slot.facePos,
                  '--sz': slot.faceSz,
                }"
              ></i>
              <svg viewBox="0 0 48 48" aria-hidden="true">
                <path d="m24 1 23 23-23 23L1 24z" fill="none" stroke="#092b4b" stroke-width="2" />
                <path d="m24 3 21 21-21 21L3 24z" fill="none" stroke="#fff" stroke-width="1.6" />
                <path d="m6 24 18-18m18 18L24 42" fill="none" stroke="#0ccfff" stroke-width="1.6" />
              </svg>
            </span>
            <span v-if="slot.active" class="tq-name">
              <em>NOW</em><strong>{{ slot.name }}</strong>
            </span>
          </div>
        </div>
      </div>
    </aside>

    <!-- 2. TOP-RIGHT: Opponent Status Wing -->
    <section
      class="status-wing is-enemy"
      :class="{ 'is-pleasure-high': enemyPleasurePct >= 70 }"
      aria-label="对手状态"
    >
      <div class="wing-assembly">
        <div class="wing-card">
          <div class="wing-sash">
            <span class="wing-lv">LV.<b>{{ enemy.stats.level }}</b></span>
            <strong class="wing-name" :title="enemy.name">{{ enemy.name }}</strong>
            <span class="wing-climax">
              <small>高潮</small>
              <i class="sk-climax-pip" :class="{ 'is-lit': enemy.stats.climaxCount > 0 }"></i>
              <span class="sk-climax-num">{{ enemy.stats.climaxCount }} / {{ enemy.stats.maxClimaxCount }}</span>
            </span>
          </div>

          <div class="sk-gauge-row is-sta">
            <svg class="sk-gauge-svg" viewBox="0 0 306 27" role="img" :aria-label="`体力 ${enemy.stats.currentEndurance} / ${enemy.stats.maxEndurance}`">
              <defs>
                <clipPath :id="`${uid}-ge-sta-cells`">
                  <path v-for="i in 8" :key="i" :d="`M${7 + 21 * (i - 1)} 2h18.8l-5.4 13H${1.6 + 21 * (i - 1)}z`" />
                </clipPath>
                <linearGradient :id="`${uid}-ge-sta-col`" x2="0" y2="1">
                  <stop stop-color="#e0fcff" />
                  <stop offset=".32" stop-color="#18d8ff" />
                  <stop offset="1" stop-color="#0b7ae0" />
                </linearGradient>
              </defs>
              <text class="g-label" x="2" y="19">体力</text>
              <path d="M40 5H214L207 22H33Z" fill="#071e36" stroke="#25c8f5" stroke-width="1.15" />
              <svg x="35" y="5" width="177" height="17" viewBox="0 0 177 17">
                <g :clip-path="`url(#${uid}-ge-sta-cells)`">
                  <rect width="100%" height="17" fill="#0d2e50" />
                  <rect class="lag" height="17" :style="{ '--v': `${enemyStaminaPct}%` }" />
                  <rect class="fill" y="2" height="13" :fill="`url(#${uid}-ge-sta-col)`" :style="{ '--v': `${enemyStaminaPct}%` }" />
                  <rect y="2" width="100%" height="1.5" fill="#fff" opacity=".46" />
                </g>
              </svg>
              <text class="g-number" x="218" y="21">
                <tspan class="g-cur">{{ formatNum(enemy.stats.currentEndurance) }}</tspan>
                <tspan class="g-max" dx="2">/{{ formatNum(enemy.stats.maxEndurance) }}</tspan>
              </text>
            </svg>
          </div>

          <div class="sk-gauge-row is-ple" :class="{ 'is-critical': enemyPleasurePct >= 70 }">
            <svg class="sk-gauge-svg" viewBox="0 0 306 27" role="img" :aria-label="`快感 ${enemy.stats.currentPleasure} / ${enemy.stats.maxPleasure}`">
              <defs>
                <clipPath :id="`${uid}-ge-ple-cells`">
                  <path v-for="i in 8" :key="i" :d="`M${7 + 21 * (i - 1)} 2h18.8l-5.4 13H${1.6 + 21 * (i - 1)}z`" />
                </clipPath>
                <linearGradient :id="`${uid}-ge-ple-col`" x2="0" y2="1">
                  <stop stop-color="#ffe3f1" />
                  <stop offset=".32" stop-color="#f73b8b" />
                  <stop offset="1" stop-color="#c7125d" />
                </linearGradient>
              </defs>
              <text class="g-label" x="2" y="19">快感</text>
              <path d="M40 5H214L207 22H33Z" fill="#071e36" stroke="#f25596" stroke-width="1.15" />
              <svg x="35" y="5" width="177" height="17" viewBox="0 0 177 17">
                <g :clip-path="`url(#${uid}-ge-ple-cells)`">
                  <rect width="100%" height="17" fill="#0d2e50" />
                  <rect class="lag" height="17" :style="{ '--v': `${enemyPleasurePct}%` }" />
                  <rect class="fill" y="2" height="13" :fill="`url(#${uid}-ge-ple-col)`" :style="{ '--v': `${enemyPleasurePct}%` }" />
                  <rect
                    class="preview"
                    :class="{ 'is-visible': targetPreview.addPct > 0 }"
                    height="17"
                    :style="{ '--p-start': `${targetPreview.startPct}%`, '--p-len': `${targetPreview.addPct}%` }"
                  />
                  <rect y="2" width="100%" height="1.5" fill="#fff" opacity=".46" />
                </g>
              </svg>
              <text class="g-number" x="218" y="21">
                <tspan class="g-cur">{{ formatNum(enemy.stats.currentPleasure) }}</tspan>
                <tspan class="g-max" dx="2">/{{ formatNum(enemy.stats.maxPleasure) }}</tspan>
              </text>
            </svg>
          </div>
        </div>

        <button
          class="portrait-slice"
          type="button"
          :aria-expanded="openStats === 'enemy'"
          aria-label="查看对手属性"
          @click="toggleStats('enemy')"
        >
          <span class="ps-frame">
            <span class="reticle-face">
              <i
                v-if="enemyPortraitUrl"
                :style="{
                  '--ava': `url('${enemyPortraitUrl}')`,
                  '--ava-pos': enemyFraming.facePos,
                  '--ava-sz': enemyFraming.faceSz,
                }"
              ></i>
              <span v-else class="reticle-fallback-char">{{ enemy.name.slice(0, 1) }}</span>
            </span>
            <span v-html="reticleSvg"></span>
          </span>
          <span class="ps-cap"><span v-html="staticIcons.radar"></span>属性</span>
        </button>
      </div>

      <div class="enemy-sub-strip">
        <span v-if="targetPreview.willBreak" class="break-alert-pill">预计高潮击破</span>
        <span v-if="enemyBoundTurns > 0" class="sk-tag is-bound">束缚中 {{ enemyBoundTurns }}T</span>
        <span v-for="trait in enemyTraits.slice(0, 2)" :key="trait.id" class="sk-tag" :title="trait.description">
          {{ trait.name }}
        </span>
        <span
          v-for="eff in enemyVisibleEffects"
          :key="eff.id"
          class="sk-tag"
          :class="eff.type === 'debuff' ? 'is-debuff' : 'is-buff'"
          :title="`${eff.name} (${eff.duration}回合)`"
        >
          {{ eff.name }} {{ eff.duration }}T
        </span>
        <div
          v-if="turnState.enemyIntention && turnState.phase !== 'victory' && turnState.phase !== 'defeat'"
          class="intent-strip"
          :class="{ 'is-alert': intentAlert }"
        >
          <span v-html="staticIcons.alert"></span>
          <small>敌方预告</small>
          <strong>{{ turnState.enemyIntention.name }}</strong>
        </div>
      </div>

      <div class="stats-popover is-enemy" :class="{ 'is-open': openStats === 'enemy' }" :aria-hidden="openStats !== 'enemy'">
        <div class="stats-pop-head">
          <span>{{ enemy.name }} · 战斗属性</span>
          <button class="inspect-pill" type="button" @click="openStats = null">收起</button>
        </div>
        <div class="stats-pop-grid">
          <div><span>性斗力</span><b>{{ enemy.stats.sexPower }}</b></div>
          <div><span>忍耐力</span><b>{{ enemy.stats.baseEndurance }}</b></div>
          <div><span>闪避率</span><b>{{ enemy.stats.evasion }}%</b></div>
          <div><span>暴击率</span><b>{{ enemy.stats.crit }}%</b></div>
          <div><span>魅力</span><b>{{ enemy.stats.charm }}</b></div>
          <div><span>幸运</span><b>{{ enemy.stats.luck }}</b></div>
        </div>
        <div v-if="enemy.statusEffects.length > 0" class="stats-pop-effects">
          <span
            v-for="eff in enemy.statusEffects"
            :key="eff.id"
            class="stats-effect-chip"
            :class="{ 'is-debuff': eff.type === 'debuff' }"
          >
            {{ eff.name }}<small>{{ eff.duration }}T</small>
          </span>
        </div>
      </div>
    </section>

    <!-- 3. BOTTOM-LEFT: Player Status Wing -->
    <section
      class="status-wing is-player"
      :class="{ 'is-pleasure-high': playerPleasurePct >= 70 }"
      aria-label="我方状态"
    >
      <div class="stats-popover is-player" :class="{ 'is-open': openStats === 'player' }" :aria-hidden="openStats !== 'player'">
        <div class="stats-pop-head">
          <span>{{ player.name }} · 战斗属性</span>
          <button class="inspect-pill" type="button" @click="openStats = null">收起</button>
        </div>
        <div class="stats-pop-grid">
          <div><span>性斗力</span><b>{{ player.stats.sexPower }}</b></div>
          <div><span>忍耐力</span><b>{{ player.stats.baseEndurance }}</b></div>
          <div><span>闪避率</span><b>{{ player.stats.evasion }}%</b></div>
          <div><span>暴击率</span><b>{{ player.stats.crit }}%</b></div>
          <div><span>魅力</span><b>{{ player.stats.charm }}</b></div>
          <div><span>幸运</span><b>{{ player.stats.luck }}</b></div>
        </div>
        <div v-if="player.statusEffects.length > 0" class="stats-pop-effects">
          <span
            v-for="eff in player.statusEffects"
            :key="eff.id"
            class="stats-effect-chip"
            :class="{ 'is-debuff': eff.type === 'debuff' }"
          >
            {{ eff.name }}<small>{{ eff.duration }}T</small>
          </span>
        </div>
      </div>

      <div class="wing-assembly">
        <button
          class="portrait-slice"
          type="button"
          :aria-expanded="openStats === 'player'"
          aria-label="查看我方属性"
          @click="toggleStats('player')"
        >
          <span class="ps-frame">
            <span class="reticle-face">
              <i
                v-if="playerPortraitUrl"
                :style="{
                  '--ava': `url('${playerPortraitUrl}')`,
                  '--ava-pos': playerFraming.facePos,
                  '--ava-sz': playerFraming.faceSz,
                }"
              ></i>
              <span v-else class="reticle-fallback-char">{{ player.name.slice(0, 1) }}</span>
            </span>
            <span v-html="reticleSvg"></span>
          </span>
          <span class="ps-cap"><span v-html="staticIcons.radar"></span>属性</span>
        </button>

        <div class="wing-card">
          <div class="player-buff-row">
            <span v-if="playerBoundTurns > 0" class="sk-tag is-bound">束缚中 {{ playerBoundTurns }}T</span>
            <span
              v-for="eff in playerVisibleEffects"
              :key="eff.id"
              class="sk-tag"
              :class="eff.type === 'debuff' ? 'is-debuff' : 'is-buff'"
              :title="`${eff.name} (${eff.duration}回合)`"
            >
              {{ eff.name }} {{ eff.duration }}T
            </span>
          </div>

          <div class="wing-sash">
            <span class="wing-lv">LV.<b>{{ player.stats.level }}</b></span>
            <strong class="wing-name" :title="player.name">{{ player.name }}</strong>
            <span class="wing-climax">
              <small>高潮</small>
              <i class="sk-climax-pip" :class="{ 'is-lit': player.stats.climaxCount > 0 }"></i>
              <span class="sk-climax-num">{{ player.stats.climaxCount }} / {{ player.stats.maxClimaxCount }}</span>
            </span>
          </div>

          <div class="sk-gauge-row is-sta">
            <svg class="sk-gauge-svg" viewBox="0 0 306 27" role="img" :aria-label="`体力 ${player.stats.currentEndurance} / ${player.stats.maxEndurance}`">
              <defs>
                <clipPath :id="`${uid}-gp-sta-cells`">
                  <path v-for="i in 8" :key="i" :d="`M${7 + 21 * (i - 1)} 2h18.8l-5.4 13H${1.6 + 21 * (i - 1)}z`" />
                </clipPath>
                <linearGradient :id="`${uid}-gp-sta-col`" x2="0" y2="1">
                  <stop stop-color="#e0fcff" />
                  <stop offset=".32" stop-color="#18d8ff" />
                  <stop offset="1" stop-color="#0b7ae0" />
                </linearGradient>
              </defs>
              <text class="g-label" x="2" y="19">体力</text>
              <path d="M40 5H214L207 22H33Z" fill="#071e36" stroke="#25c8f5" stroke-width="1.15" />
              <svg x="35" y="5" width="177" height="17" viewBox="0 0 177 17">
                <g :clip-path="`url(#${uid}-gp-sta-cells)`">
                  <rect width="100%" height="17" fill="#0d2e50" />
                  <rect class="lag" height="17" :style="{ '--v': `${playerStaminaPct}%` }" />
                  <rect class="fill" y="2" height="13" :fill="`url(#${uid}-gp-sta-col)`" :style="{ '--v': `${playerStaminaPct}%` }" />
                  <rect y="2" width="100%" height="1.5" fill="#fff" opacity=".46" />
                </g>
              </svg>
              <text class="g-number" x="218" y="21">
                <tspan class="g-cur">{{ formatNum(player.stats.currentEndurance) }}</tspan>
                <tspan class="g-max" dx="2">/{{ formatNum(player.stats.maxEndurance) }}</tspan>
              </text>
            </svg>
          </div>

          <div class="sk-gauge-row is-ple" :class="{ 'is-critical': playerPleasurePct >= 70 }">
            <svg class="sk-gauge-svg" viewBox="0 0 306 27" role="img" :aria-label="`快感 ${player.stats.currentPleasure} / ${player.stats.maxPleasure}`">
              <defs>
                <clipPath :id="`${uid}-gp-ple-cells`">
                  <path v-for="i in 8" :key="i" :d="`M${7 + 21 * (i - 1)} 2h18.8l-5.4 13H${1.6 + 21 * (i - 1)}z`" />
                </clipPath>
                <linearGradient :id="`${uid}-gp-ple-col`" x2="0" y2="1">
                  <stop stop-color="#ffe3f1" />
                  <stop offset=".32" stop-color="#f73b8b" />
                  <stop offset="1" stop-color="#c7125d" />
                </linearGradient>
              </defs>
              <text class="g-label" x="2" y="19">快感</text>
              <path d="M40 5H214L207 22H33Z" fill="#071e36" stroke="#f25596" stroke-width="1.15" />
              <svg x="35" y="5" width="177" height="17" viewBox="0 0 177 17">
                <g :clip-path="`url(#${uid}-gp-ple-cells)`">
                  <rect width="100%" height="17" fill="#0d2e50" />
                  <rect class="lag" height="17" :style="{ '--v': `${playerPleasurePct}%` }" />
                  <rect class="fill" y="2" height="13" :fill="`url(#${uid}-gp-ple-col)`" :style="{ '--v': `${playerPleasurePct}%` }" />
                  <rect y="2" width="100%" height="1.5" fill="#fff" opacity=".46" />
                </g>
              </svg>
              <text class="g-number" x="218" y="21">
                <tspan class="g-cur">{{ formatNum(player.stats.currentPleasure) }}</tspan>
                <tspan class="g-max" dx="2">/{{ formatNum(player.stats.maxPleasure) }}</tspan>
              </text>
            </svg>
          </div>
        </div>
      </div>
    </section>

    <!-- Boss Mechanics Slot (Eden sleep / Heisaki debt / Agnes calories) -->
    <slot name="boss-widgets"></slot>

    <!-- 4. COMMAND ARC + OPEN-AIR FLOATING P3R SLASH DRAWER -->
    <nav class="tactical-hub" :class="{ 'is-open': drawerOpen && canAct }" aria-label="战斗战术指令">
      <div
        ref="cmdOrbitEl"
        class="cmd-orbit"
        :class="{ 'is-tilting': orbitTilting }"
        @pointermove="onOrbitPointerMove"
        @pointerleave="onOrbitPointerLeave"
        @pointercancel="onOrbitPointerLeave"
      >
        <div ref="orbitRigEl" class="cmd-orbit-rig">
          <div ref="orbitArcHost" class="orbit-arc-mount" v-html="arcSvg"></div>
          <span ref="orbitGlossEl" class="orbit-gloss-arc" aria-hidden="true"></span>

          <button
            class="orbit-blade"
            :class="{ 'is-active': drawerOpen ? drawerTab === 'skills' : true }"
            type="button"
            style="--wide-x: -34px; --compact-x: -50px; --advance: 22px; --fan-r: -6deg"
            :disabled="!canAct"
            @pointerenter="hoverOrbit('skills')"
            @focus="hoverOrbit('skills')"
            @click="toggleDeck('skills')"
          >
            <kbd><span v-html="KEY_FACET_SVG"></span>1</kbd>
            <span class="ob-tab">
              <span class="ob-ico-slot" v-html="playerBoundTurns > 0 ? staticIcons.lockOpen : staticIcons.wand"></span>
              <strong class="ob-label">{{ playerBoundTurns > 0 ? '挣脱' : '技能' }}</strong>
              <svg class="ob-chev" viewBox="0 0 9 14" aria-hidden="true">
                <path d="M1.5 1.5 7 7l-5.5 5.5" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" />
              </svg>
            </span>
          </button>

          <button
            class="orbit-blade menu-card"
            :class="{ 'is-active': drawerOpen && drawerTab === 'items' }"
            type="button"
            style="--wide-x: 10px; --compact-x: 3px; --advance: 11px; --fan-r: -2deg"
            :disabled="!canAct || isItemsDisabled"
            :title="isItemsDisabled ? itemsDisabledReason : '打开随身背包'"
            @pointerenter="hoverOrbit('items')"
            @focus="hoverOrbit('items')"
            @click="toggleDeck('items')"
          >
            <kbd><span v-html="KEY_FACET_SVG"></span>2</kbd>
            <span class="ob-tab">
              <svg data-icon="package" width="0" height="0" style="position:absolute" aria-hidden="true"></svg>
              <span class="ob-ico-slot" v-html="staticIcons.backpack"></span>
              <strong class="ob-label">背包</strong>
              <svg class="ob-chev" viewBox="0 0 9 14" aria-hidden="true">
                <path d="M1.5 1.5 7 7l-5.5 5.5" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" />
              </svg>
            </span>
          </button>

          <button
            class="orbit-blade"
            :class="{ 'is-active': drawerOpen && drawerTab === 'standby' }"
            type="button"
            style="--wide-x: 22px; --compact-x: 18px; --advance: 10px; --fan-r: 2deg"
            :disabled="!canAct"
            @pointerenter="hoverOrbit('standby')"
            @focus="hoverOrbit('standby')"
            @click="toggleDeck('standby')"
          >
            <kbd><span v-html="KEY_FACET_SVG"></span>3</kbd>
            <span class="ob-tab">
              <span class="ob-ico-slot" v-html="staticIcons.hourglass"></span>
              <strong class="ob-label">待机</strong>
              <svg class="ob-chev" viewBox="0 0 9 14" aria-hidden="true">
                <path d="M1.5 1.5 7 7l-5.5 5.5" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" />
              </svg>
            </span>
          </button>

          <button
            class="orbit-blade is-danger"
            :class="{ 'is-active': drawerOpen && drawerTab === 'surrender' }"
            type="button"
            data-action="surrender-menu"
            style="--wide-x: 14px; --compact-x: 9px; --advance: 11px; --fan-r: 6deg"
            :disabled="!canAct || isSurrenderDisabled"
            :title="isSurrenderDisabled ? surrenderDisabledReason : '投降与特殊分支'"
            @pointerenter="hoverOrbit('surrender')"
            @focus="hoverOrbit('surrender')"
            @click="toggleDeck('surrender')"
          >
            <kbd><span v-html="KEY_FACET_SVG"></span>4</kbd>
            <span class="ob-tab">
              <span class="ob-ico-slot" v-html="staticIcons.flag"></span>
              <strong class="ob-label">投降</strong>
              <svg class="ob-chev" viewBox="0 0 9 14" aria-hidden="true">
                <path d="M1.5 1.5 7 7l-5.5 5.5" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" />
              </svg>
            </span>
          </button>

          <button
            v-if="hasEquipmentSkills && playerBoundTurns <= 0"
            class="free-gear-btn"
            :class="{ 'is-active': drawerOpen && drawerTab === 'equipment' }"
            type="button"
            style="--wide-x: -26px; --compact-x: -44px; --advance: 20px; --fan-r: 9deg"
            :disabled="!canAct"
            title="不耗回合的自由装备技（快捷键 Q）"
            @pointerenter="hoverOrbit('equipment')"
            @focus="hoverOrbit('equipment')"
            @click="toggleDeck('equipment')"
          >
            <kbd><span v-html="KEY_FACET_SVG"></span>Q</kbd>
            <span class="ob-tab">
              <span class="ob-ico-slot" v-html="staticIcons.medal"></span>
              <strong>装备技</strong>
              <small>{{ totalEquipUsesLabel }}</small>
            </span>
          </button>
        </div>
      </div>

      <!-- Open-Air Floating Skill / Item / Standby / Surrender / Equipment Drawer -->
      <div class="skill-drawer">
        <svg class="drawer-arc-svg" viewBox="0 0 44 300" preserveAspectRatio="none" aria-hidden="true" v-html="drawerRailsSvg"></svg>
        <div class="drawer-inner">
          <div class="drawer-head">
            <div class="drawer-title">
              <span v-html="deckHeader.iconHtml"></span>
              <strong>{{ deckHeader.title }}</strong>
            </div>
            <div class="drawer-controls">
              <div v-if="(drawerTab === 'skills' || drawerTab === 'equipment') && hasEquipmentSkills && playerBoundTurns <= 0" class="seg-tabs">
                <button
                  class="seg-tab"
                  :class="{ 'is-active': drawerTab === 'skills' }"
                  type="button"
                  @click="selectDeckTab('skills')"
                >
                  招式
                </button>
                <button
                  class="seg-tab"
                  :class="{ 'is-active': drawerTab === 'equipment' }"
                  type="button"
                  @click="selectDeckTab('equipment')"
                >
                  装备技
                </button>
              </div>
              <button class="d-close" type="button" @click="closeDeck"><em>ESC</em><span>收起</span></button>
            </div>
          </div>

          <div ref="drawerListEl" class="drawer-list" @mouseleave="clearPreview">
            <!-- Bound Escape Actions -->
            <template v-if="drawerTab === 'skills' && playerBoundTurns > 0">
              <button
                v-for="(action, idx) in escapeActions"
                :key="action.id"
                type="button"
                class="sk-skill-card"
                :class="{ 'is-focused': focusedIdx === idx, 'is-gold-card': action.id === 'force' }"
                :style="cardVars(action.id === 'force' ? '#c47a08' : '#067eb0', action.id === 'force' ? '#ffd666' : '#6ce8ff')"
                :disabled="isEscapeActionDisabled(action)"
                @mouseenter="onHoverEscape(action, idx, $event)"
                @mouseleave="emit('hide-tooltip', action.tooltipId)"
                @click="onClickEscape(action)"
              >
                <span class="sc-ptr" aria-hidden="true"></span>
                <span class="sc-emblem" v-html="renderCardIcon(action.id === 'force' ? 'lock-open' : 'lock', 'escape:' + action.id)"></span>
                <span class="sc-body">
                  <span class="sc-top">
                    <strong>{{ action.name }}</strong>
                    <span class="sc-rank" :class="{ 'is-gold': action.id === 'force' }">{{ action.id === 'force' ? '强解' : '卸力' }}</span>
                  </span>
                  <span class="sc-desc">{{ action.description }}</span>
                </span>
                <span class="sc-meta">
                  <span class="sc-cost">
                    <template v-if="action.staminaCost > 0"><b>{{ action.staminaCost }}</b><small>体力</small></template>
                    <template v-else>不耗体力</template>
                  </span>
                  <span class="sc-sub">成功率 {{ formatChance(action.chance) }}%</span>
                </span>
              </button>
            </template>

            <!-- Normal Combat Skills -->
            <template v-else-if="drawerTab === 'skills'">
              <button
                v-for="(skill, idx) in player.skills"
                :key="skill.id"
                type="button"
                class="sk-skill-card"
                :class="{
                  'is-focused': focusedIdx === idx && !isSkillDisabled(skill),
                  'is-gold-card': isHighRarity(skill.data?.rarity),
                  'is-unusable-shake': unusableSkillFeedbackId === skill.id,
                }"
                :style="skillStyleVars(skill)"
                :disabled="isSkillDisabled(skill)"
                @mouseenter="onHoverSkill(skill, idx, $event)"
                @mouseleave="emit('hide-tooltip', skill.id)"
                @click="onClickSkill(skill)"
              >
                <span class="sc-ptr" aria-hidden="true"></span>
                <span class="sc-emblem" v-html="renderCardIcon(skillIconName(skill), 'skill:' + skill.id)"></span>
                <span class="sc-body">
                  <span class="sc-top">
                    <strong>{{ skill.name }}</strong>
                    <span class="sc-rank" :class="{ 'is-gold': isHighRarity(skill.data?.rarity) }">{{ skill.data?.rarity || 'C' }}</span>
                    <span v-if="skill.data?.level" class="sc-lv">Lv.{{ skill.data.level }}</span>
                    <span v-if="estimateSkillWillBreak(skill)" class="sc-callout">预计击破</span>
                  </span>
                  <span class="sc-desc">{{ skill.data?.damageDescription || skill.description || `造成${skill.data?.powerCoeff || 100}%性斗力伤害` }}</span>
                </span>
                <span class="sc-meta">
                  <span class="sc-cost" :class="{ 'is-danger-cost': player.stats.currentEndurance < getDisplaySkillCost(skill) }">
                    <b>{{ getDisplaySkillCost(skill) }}</b><small>体力</small>
                  </span>
                  <span class="sc-sub">
                    {{ skill.currentCooldown > 0 ? `冷却 ${skill.currentCooldown}T` : `命中 ${skill.data?.accuracyModifier || 100}%` }}
                  </span>
                </span>
              </button>
              <div v-if="player.skills.length === 0" class="drawer-empty"><span>暂无可用战斗技能</span></div>
            </template>

            <!-- Equipment Skills -->
            <template v-else-if="drawerTab === 'equipment'">
              <button
                v-for="(eq, idx) in equippedEquipmentSkills"
                :key="eq.id"
                type="button"
                class="sk-skill-card is-gold-card"
                :class="{ 'is-focused': focusedIdx === idx && !isEquipmentSkillDisabled(eq) }"
                :style="cardVars('#c47a08', '#ffd666')"
                :disabled="isEquipmentSkillDisabled(eq)"
                @mouseenter="onHoverEquipment(eq, idx)"
                @click="onClickEquipment(eq)"
              >
                <span class="sc-ptr" aria-hidden="true"></span>
                <span class="sc-emblem" v-html="renderCardIcon('award', 'equipment:' + eq.id)"></span>
                <span class="sc-body">
                  <span class="sc-top">
                    <strong>{{ eq.name }}</strong>
                    <span class="sc-rank is-gold">{{ eq.grade }}</span>
                    <span class="sc-lv">{{ eq.equipmentName }}</span>
                  </span>
                  <span class="sc-desc">{{ eq.description }}</span>
                </span>
                <span class="sc-meta">
                  <span class="sc-cost">自由行动</span>
                  <span class="sc-sub">
                    {{ getEquipmentSkillCooldown(eq) > 0 ? `冷却 ${getEquipmentSkillCooldown(eq)}T` : `剩余 ${getEquipmentSkillRemainingUses(eq)}/${eq.usesPerBattle}` }}
                  </span>
                </span>
              </button>
              <div v-if="equippedEquipmentSkills.length === 0" class="drawer-empty"><span>当前没有已装备的装备技</span></div>
            </template>

            <!-- Items -->
            <template v-else-if="drawerTab === 'items'">
              <button
                v-for="(item, idx) in usableItems"
                :key="item.id"
                type="button"
                class="sk-skill-card"
                :class="{ 'is-focused': focusedIdx === idx && !hasReachedItemBattleLimit(item.id) }"
                :style="cardVars(item.pleasureReduce ? '#0d8a7b' : '#067eb0', item.pleasureReduce ? '#6cf2de' : '#6ce8ff')"
                :disabled="hasReachedItemBattleLimit(item.id)"
                @mouseenter="onHoverItem(item, idx, $event)"
                @mouseleave="emit('hide-tooltip', `item_${item.id}`)"
                @click="onClickItem(item)"
              >
                <span class="sc-ptr" aria-hidden="true"></span>
                <span class="sc-emblem" v-html="renderCardIcon(item.pleasureReduce && !item.staminaRestore ? 'leaf' : 'cup-soda', 'item:' + item.id)"></span>
                <span class="sc-body">
                  <span class="sc-top">
                    <strong>{{ item.name }}</strong>
                    <span class="sc-lv">×{{ item.quantity }}</span>
                  </span>
                  <span class="sc-desc">{{ item.description }}</span>
                </span>
                <span class="sc-meta">
                  <span class="sc-cost">
                    <template v-if="item.staminaRestore"><b>+{{ item.staminaRestore }}</b><small>体力</small></template>
                    <template v-else-if="item.pleasureReduce"><b>-{{ item.pleasureReduce }}</b><small>快感</small></template>
                    <template v-else>消耗品</template>
                  </span>
                  <span class="sc-sub">本场 {{ getItemBattleUseCount(item.id) }}/{{ maxItemUsesPerBattle }}</span>
                </span>
              </button>
              <div v-if="usableItems.length === 0" class="drawer-empty"><span>背包中没有可用的战斗用品</span></div>
            </template>

            <!-- Standby -->
            <template v-else-if="drawerTab === 'standby'">
              <button
                type="button"
                class="sk-skill-card is-focused"
                :style="cardVars('#067eb0', '#6ce8ff')"
                :disabled="!canAct"
                @mouseenter="drawerBrief = '<b>确认跳过回合</b>稳住呼吸平复节奏，恢复少量体力并结束当前行动。'"
                @click="onClickSkip"
              >
                <span class="sc-ptr" aria-hidden="true"></span>
                <span class="sc-emblem" v-html="renderCardIcon('hourglass')"></span>
                <span class="sc-body">
                  <span class="sc-top"><strong>确认跳过回合</strong></span>
                  <span class="sc-desc">恢复少量体力，并结束当前行动移交回合。</span>
                </span>
                <span class="sc-meta">
                  <span class="sc-cost">待机调息</span>
                </span>
              </button>
            </template>

            <!-- Surrender & Special Shame Branches -->
            <template v-else-if="drawerTab === 'surrender'">
              <button
                type="button"
                class="sk-skill-card is-surrender-card"
                :class="{ 'is-focused': focusedIdx === 0 && !allowSurrender && !isSurrenderDisabled }"
                :data-holding="holdingSurrender ? 'true' : 'false'"
                :style="cardVars('#c41858', '#ff9ec4')"
                :disabled="allowSurrender || isSurrenderDisabled"
                @pointerdown="startHoldSurrender"
                @pointerup="cancelHoldSurrender"
                @pointerleave="cancelHoldSurrender"
                @pointercancel="cancelHoldSurrender"
                @click="onTapSurrenderHint"
                @mouseenter="focusedIdx = 0; drawerBrief = allowSurrender ? '<b>不可投降</b>当前赛事规则禁止认输。' : '<b>确认投降</b>按住按钮 0.85 秒确认认输，直接结束本次战斗。'"
              >
                <span class="sc-ptr" aria-hidden="true"></span>
                <span class="hold-fill" aria-hidden="true"></span>
                <span class="sc-emblem" v-html="renderCardIcon('flag')"></span>
                <span class="sc-body">
                  <span class="sc-top"><strong>{{ allowSurrender ? '不可投降' : '确认投降' }}</strong></span>
                  <span class="sc-desc">{{ allowSurrender ? '当前对局锁定，无法直接投降。' : '按住 0.85 秒确认认输，结束本次战斗。' }}</span>
                </span>
                <span class="sc-meta">
                  <span class="sc-cost">{{ allowSurrender ? '已锁定' : '按住认输' }}</span>
                </span>
              </button>

              <button
                type="button"
                class="sk-skill-card is-surrender-card"
                :class="{ 'is-focused': focusedIdx === 1 }"
                :style="cardVars('#c41858', '#ff9ec4')"
                :disabled="isSurrenderDisabled"
                @mouseenter="focusedIdx = 1; drawerBrief = '<b>自慰</b>主动放弃防线，自我刺激并大幅提升快感。'"
                @click="onClickShame('self')"
              >
                <span class="sc-ptr" aria-hidden="true"></span>
                <span class="sc-emblem" v-html="renderCardIcon('heart-pulse')"></span>
                <span class="sc-body">
                  <span class="sc-top"><strong>自慰</strong></span>
                  <span class="sc-desc">主动放弃防线，自我刺激并大幅提升快感。</span>
                </span>
                <span class="sc-meta"><span class="sc-cost">特殊分支</span></span>
              </button>

              <button
                type="button"
                class="sk-skill-card is-surrender-card"
                :class="{ 'is-focused': focusedIdx === 2 }"
                :style="cardVars('#6d3df0', '#c4b0ff')"
                :disabled="isSurrenderDisabled"
                @mouseenter="focusedIdx = 2; drawerBrief = '<b>被诱惑</b>顺从对手攻势，触发特殊互动状态。'"
                @click="onClickShame('tempted')"
              >
                <span class="sc-ptr" aria-hidden="true"></span>
                <span class="sc-emblem" v-html="renderCardIcon('sparkles')"></span>
                <span class="sc-body">
                  <span class="sc-top"><strong>被诱惑</strong></span>
                  <span class="sc-desc">顺从对手攻势，触发特殊互动状态。</span>
                </span>
                <span class="sc-meta"><span class="sc-cost">特殊分支</span></span>
              </button>

              <button
                type="button"
                class="sk-skill-card is-surrender-card"
                :class="{ 'is-focused': focusedIdx === 3 }"
                :style="cardVars('#c47a08', '#ffd666')"
                :disabled="isSurrenderDisabled"
                @mouseenter="focusedIdx = 3; drawerBrief = '<b>上贡</b>支付学园资源请求对手暂缓攻势。'"
                @click="onClickShame('tribute')"
              >
                <span class="sc-ptr" aria-hidden="true"></span>
                <span class="sc-emblem" v-html="renderCardIcon('gift')"></span>
                <span class="sc-body">
                  <span class="sc-top"><strong>上贡</strong></span>
                  <span class="sc-desc">支付学园资源请求对手暂缓攻势。</span>
                </span>
                <span class="sc-meta"><span class="sc-cost">特殊分支</span></span>
              </button>
            </template>
          </div>

          <div class="drawer-foot">
            <div class="drawer-foot-note" v-html="drawerBrief"></div>
          </div>
        </div>
      </div>
    </nav>

    <!-- 5. VFX, IMPACT SLASHES, FLOATING POPUPS & PRISM CUT-IN OVERLAY -->
    <div ref="vfxOverlayEl" class="vfx-overlay" aria-hidden="true">
      <div
        v-if="playerCombatReaction"
        :key="`pr-${playerCombatReaction.key}`"
        class="unit-reaction-pill"
        :style="playerReactionPos"
      >
        {{ playerCombatReaction.label }}
      </div>
      <div
        v-if="enemyCombatReaction"
        :key="`er-${enemyCombatReaction.key}`"
        class="unit-reaction-pill is-enemy"
        :style="enemyReactionPos"
      >
        {{ enemyCombatReaction.label }}
      </div>
    </div>

    <!-- 6. HIGH-IMPACT JIKIMAO HALF-BODY PIP CALLOUT -->
    <aside class="jikimao-pip" :class="[pipToneClass, { 'is-visible': pipVisible }]" aria-live="polite">
      <div class="pip-bubble">
        <div class="pip-head">
          <i class="onair-dot"></i>
          <b>ON AIR</b>
          <span>极其猫实况插播</span>
          <span class="desk-eq" aria-hidden="true"><i></i><i></i><i></i><i></i></span>
        </div>
        <div class="pip-text">{{ pipText }}</div>
      </div>
      <div class="pip-figure">
        <img
          v-if="jikimaoPortraitSrc"
          :src="jikimaoPortraitSrc"
          alt="极其猫实况立绘"
          @error="advanceJikimaoPortrait"
        />
      </div>
    </aside>

    <!-- 7. BOTTOM LIVE BROADCAST DESK (极其猫实况转播台 FM 39.0) -->
    <footer class="log-bar" :class="{ 'is-speaking': deskSpeaking }">
      <button class="desk-host" type="button" title="点击让极其猫现场插嘴一句" @click="pokeJikimao">
        <span class="desk-host-plate" aria-hidden="true"></span>
        <span class="desk-host-ava-crop" aria-hidden="true">
          <img
            v-if="jikimaoChibiSrc"
            class="desk-host-ava"
            :src="jikimaoChibiSrc"
            alt="极其猫头像"
            @error="advanceJikimaoChibi"
          />
        </span>
      </button>

      <div class="desk-station">
        <div class="onair-plate">
          <span class="onair-top">
            <i class="onair-dot" aria-hidden="true"></i>
            <b class="onair-live">ON AIR</b>
            <span class="desk-eq" aria-hidden="true"><i></i><i></i><i></i><i></i></span>
          </span>
          <strong class="onair-name">极其猫实况台<small>FM 39.0</small></strong>
        </div>

        <button class="log-btn" type="button" :aria-expanded="logOpen" @click="logOpen = !logOpen">
          <span v-html="staticIcons.bookOpen"></span>
          <span>赛况记录</span>
          <em>{{ String(logs.length).padStart(2, '0') }}</em>
        </button>
      </div>

      <div class="log-stage">
        <span class="log-round-tag">R{{ String(turnState.currentTurn).padStart(2, '0') }}</span>
        <div class="log-line" v-html="latestTickerHtml"></div>
      </div>

      <div class="desk-telemetry">
        <span class="arena-id">{{ cameraLabel }}</span>
        <span class="venue-sub-tag">
          <svg viewBox="0 0 16 16" fill="none" aria-hidden="true">
            <circle cx="8" cy="8" r="2.2" fill="currentColor" />
            <path
              d="M4.2 4.6a5.2 5.2 0 0 0 0 6.8M11.8 4.6a5.2 5.2 0 0 1 0 6.8M2 2.4a8.2 8.2 0 0 0 0 11.2M14 2.4a8.2 8.2 0 0 1 0 11.2"
              stroke="currentColor"
              stroke-width="1.5"
              stroke-linecap="round"
            />
          </svg>
          <span>{{ venueSubtitle }}</span>
        </span>
      </div>

      <div class="log-history" :class="{ 'is-open': logOpen }" :aria-hidden="!logOpen">
        <div class="log-history-head">
          <span>极其猫实况导播台 · 全场播报回放</span>
          <button class="log-history-close" type="button" @click="logOpen = false">收起</button>
        </div>
        <div ref="logHistoryBodyEl" class="log-history-body">
          <p v-if="logs.length === 0">战斗即将开始…</p>
          <p v-for="entry in historyEntries" :key="entry.id" :class="`is-${entry.type}`">
            <em>R{{ String(entry.turn).padStart(2, '0') }}</em>{{ entry.message }}
          </p>
        </div>
      </div>
    </footer>
  </section>
</template>

<script setup lang="ts">
import { computed, defineAsyncComponent, nextTick, onBeforeUnmount, onMounted, ref, useId, watch } from 'vue';
import type { Character, CombatLogEntry, Item, Skill, TurnState } from '../types';
import type { EnemyTraitDefinition } from '../traitSystem';
import type { EquippedEquipmentSkill, EquipmentSkillDefinition } from '../../shared/legendaryEquipment';
import { resolveFullbodyPortraitProfile } from '../portrait-registry';

import { bindKubaiMotions, renderKubaiIcon, secondaryTone } from '../icons/kubaiBattleIcons';
import {
  JIKIMAO_CHIBI_URLS,
  JIKIMAO_PORTRAIT_URLS,
  JIKIMAO_SCENES,
  inferThemeFromTime,
  pickJikimaoBark,
  pickJikimaoLine,
  pickJikimaoPopup,
  resolveBroadcastSceneKey,
  type AnnouncerGender,
  type ArenaTheme,
} from '../announcer/jikimaoAnnouncer';
import {
  KEY_FACET_SVG,
  ORBIT_ANGLES,
  renderDrawerRails,
  renderImpactSlashSvg,
  renderModernArcSvg,
  renderModernReticleSvg,
  resolveClimaxCutInUrls,
  resolveFaceFraming,
} from '../stage/p3rVectors';
import { createArena3DEngine, type Arena3DHandle, type StageDisplayMode } from '../stage/arena3dEngine';

export interface EscapeActionView {
  id: 'finesse' | 'force';
  tooltipId: string;
  name: string;
  description: string;
  chance: number;
  staminaCost: number;
}

export interface ResourcePopupView {
  id: number;
  resource: 'stamina' | 'pleasure';
  delta: number;
  delay: number;
  offset: number;
}

export interface CombatReactionView {
  key: number;
  type: 'item-use' | 'item-hit' | 'status-block' | 'status-self-hit';
  label: string;
}

type DeckTab = 'skills' | 'equipment' | 'items' | 'standby' | 'surrender';

const props = defineProps<{
  player: Character;
  enemy: Character;
  turnState: TurnState;
  activeMenu: 'main' | 'skills' | 'items' | 'equipment';
  logs: CombatLogEntry[];
  playerBoundTurns: number;
  enemyBoundTurns: number;
  escapeActions: EscapeActionView[];
  equippedEquipmentSkills: EquippedEquipmentSkill[];
  hasEquipmentSkills: boolean;
  enemyTraits: Pick<EnemyTraitDefinition, 'id' | 'name' | 'rarity' | 'description'>[];
  playerResourcePopups: ResourcePopupView[];
  enemyResourcePopups: ResourcePopupView[];
  playerCombatReaction: CombatReactionView | null;
  enemyCombatReaction: CombatReactionView | null;
  isBossFight: boolean;
  allowSurrender: boolean;
  isItemsDisabled: boolean;
  itemsDisabledReason: string;
  isSurrenderDisabled: boolean;
  surrenderDisabledReason: string;
  maxItemUsesPerBattle: number;
  unusableSkillFeedbackId: string | null;
  escapeFailureShaking: boolean;
  motionReduced: boolean;
  displayMode: StageDisplayMode;
  uiScale: 1 | 1.2;
  showReturnButton: boolean;
  stageLocationLabel?: string;
  stageTimeLabel?: string;
  midnightMode?: boolean;
  playerGender: AnnouncerGender;
  phaseText: string;
  getDisplaySkillCost: (skill: Skill) => number;
  isSkillDisabled: (skill: Skill) => boolean;
  isEscapeActionDisabled: (action: EscapeActionView) => boolean;
  isEquipmentSkillDisabled: (skill: EquipmentSkillDefinition) => boolean;
  getEquipmentSkillCooldown: (skill: EquipmentSkillDefinition) => number;
  getEquipmentSkillRemainingUses: (skill: EquipmentSkillDefinition) => number;
  hasReachedItemBattleLimit: (itemId: string) => boolean;
  getItemBattleUseCount: (itemId: string) => number;
}>();

const emit = defineEmits<{
  'update:activeMenu': [value: 'main' | 'skills' | 'items' | 'equipment'];
  'select-skill': [skill: Skill];
  'select-escape': [action: EscapeActionView];
  'select-item': [item: Item];
  'select-equipment': [skill: EquippedEquipmentSkill];
  'skip-turn': [];
  surrender: [];
  'self-pleasure': [];
  tempted: [];
  tribute: [];
  'return-to-story': [];
  'toggle-motion': [];
  'set-ui-scale': [scale: 1 | 1.2];
  'show-skill-tooltip': [skill: Skill, event: MouseEvent];
  'show-escape-tooltip': [action: EscapeActionView, event: MouseEvent];
  'show-item-tooltip': [item: Item, event: MouseEvent];
  'hide-tooltip': [id: string];
}>();

const uid = useId();
const BattleField = defineAsyncComponent(() =>
  import(/* webpackChunkName: "battle-stage-fallback" */ './BattleField.vue'),
);

const stageEl = ref<HTMLElement | null>(null);
const webglCanvas = ref<HTMLCanvasElement | null>(null);
const cmdOrbitEl = ref<HTMLElement | null>(null);
const orbitRigEl = ref<HTMLElement | null>(null);
const orbitArcHost = ref<HTMLElement | null>(null);
const orbitGlossEl = ref<HTMLElement | null>(null);
const drawerListEl = ref<HTMLElement | null>(null);
const vfxOverlayEl = ref<HTMLElement | null>(null);
const logHistoryBodyEl = ref<HTMLElement | null>(null);

const webglFallback = ref(false);
const inputMode = ref<'pointer' | 'kbd'>('pointer');
const invertHit = ref(false);
const intentAlert = ref(false);
const openStats = ref<'player' | 'enemy' | null>(null);
const logOpen = ref(false);
const historyEntries = computed<CombatLogEntry[]>(previous => logOpen.value ? props.logs.slice() : previous ?? []);
const drawerOpen = ref(false);
const drawerTab = ref<DeckTab>('skills');
const focusedIdx = ref(0);
const drawerBrief = ref('悬停招式可触发赛场追光与快感预告，点击直接出招。');
const cameraLabel = ref('ARENA 39 // RING BROADCAST');
const manualTheme = ref<ArenaTheme | null>(null);
const orbitTilting = ref(false);
const deskSpeaking = ref(false);
const jikimaoLiveHtml = ref('');
const pipVisible = ref(false);
const pipText = ref('');
const pipToneClass = ref('');

const stageSize = ref({ w: 1200, h: 760 });
const targetPreview = ref({ startPct: 0, addPct: 0, willBreak: false });

const holdingSurrender = ref(false);
let holdTimer: ReturnType<typeof setTimeout> | null = null;
let holdCompleted = false;
let speakTimer: ReturnType<typeof setTimeout> | null = null;
let pipTimer: ReturnType<typeof setTimeout> | null = null;
let engine: Arena3DHandle | null = null;
let stageResizeObserver: ResizeObserver | null = null;

/* Multi-host CDN fallback for Jikimao art */
const jikimaoPortraitIdx = ref(0);
const jikimaoChibiIdx = ref(0);
const jikimaoPortraitSrc = computed(() => JIKIMAO_PORTRAIT_URLS[jikimaoPortraitIdx.value] ?? '');
const jikimaoChibiSrc = computed(() => JIKIMAO_CHIBI_URLS[jikimaoChibiIdx.value] ?? '');
function advanceJikimaoPortrait() {
  if (jikimaoPortraitIdx.value + 1 < JIKIMAO_PORTRAIT_URLS.length) jikimaoPortraitIdx.value += 1;
}
function advanceJikimaoChibi() {
  if (jikimaoChibiIdx.value + 1 < JIKIMAO_CHIBI_URLS.length) jikimaoChibiIdx.value += 1;
}

/* Pre-rendered static SVGs */
const arcSvg = renderModernArcSvg(uid);
const reticleSvg = renderModernReticleSvg();
const drawerRailsSvg = renderDrawerRails();
const staticIcons = {
  back: renderKubaiIcon('square-arrow-left', { size: 14 }),
  radar: renderKubaiIcon('chart-radar', { size: 13 }),
  alert: renderKubaiIcon('triangle-alert', { size: 15 }),
  wand: renderKubaiIcon('wand', { size: 18 }),
  lockOpen: renderKubaiIcon('lock-open', { size: 18 }),
  backpack: renderKubaiIcon('backpack', { size: 18 }),
  hourglass: renderKubaiIcon('hourglass', { size: 18 }),
  flag: renderKubaiIcon('flag', { size: 18 }),
  medal: renderKubaiIcon('medal', { size: 15 }),
  bookOpen: renderKubaiIcon('book-open', { size: 14 }),
};

/* Mode & Environment */
const activeTheme = computed<ArenaTheme>(
  () => manualTheme.value ?? inferThemeFromTime(props.stageTimeLabel, props.midnightMode),
);
const broadcastSceneKey = computed(() => resolveBroadcastSceneKey(activeTheme.value));
const themeLabel = computed(() => ({ daylight: '日间', dusk: '黄昏', night: '夜场' })[activeTheme.value]);
const venueShortTitle = '39号综合竞技场';
const venueSubtitle = computed(() => {
  const base = JIKIMAO_SCENES[broadcastSceneKey.value] || '39号综合竞技场';
  return props.playerGender === 'male' ? `${base} · 男选手线` : base;
});

function cycleTheme() {
  const order: ArenaTheme[] = ['daylight', 'dusk', 'night'];
  const next = order[(order.indexOf(activeTheme.value) + 1) % order.length];
  manualTheme.value = next;
}

/* Distinct Fullscreen vs Normal Mode HUD Scale */
const computedHudScale = computed(() => {
  const { w, h } = stageSize.value;
  if (w < 720) return 1;
  const userMult = props.uiScale === 1.2 ? 1.12 : 1.0;
  if (props.displayMode === 'inline') {
    const base = Math.min(w / 960, h / 600);
    const clamped = Math.max(0.76, Math.min(1.06, base));
    return Math.min(1.16, clamped * userMult);
  }
  const base = Math.min(w / 1320, h / 790);
  const clamped = Math.max(0.8, Math.min(1.16, base));
  return Math.min(1.24, clamped * userMult);
});

/* Portraits */
function resolveUnitPortraitUrl(char: Character): string {
  const fullbody = resolveFullbodyPortraitProfile(char.name)?.portraitUrl;
  if (fullbody) return fullbody;
  return char.avatarUrl || '';
}
const playerPortraitUrl = computed(() => resolveUnitPortraitUrl(props.player));
const enemyPortraitUrl = computed(() => resolveUnitPortraitUrl(props.enemy));
const playerFraming = computed(() => resolveFaceFraming(props.player.name, 'player'));
const enemyFraming = computed(() => resolveFaceFraming(props.enemy.name, 'enemy'));

/* Gauges */
function pctOf(val: number, max: number) {
  if (!max || max <= 0) return 0;
  return Math.max(0, Math.min(100, (val / max) * 100));
}
const playerStaminaPct = computed(() => pctOf(props.player.stats.currentEndurance, props.player.stats.maxEndurance));
const playerPleasurePct = computed(() => pctOf(props.player.stats.currentPleasure, props.player.stats.maxPleasure));
const enemyStaminaPct = computed(() => pctOf(props.enemy.stats.currentEndurance, props.enemy.stats.maxEndurance));
const enemyPleasurePct = computed(() => pctOf(props.enemy.stats.currentPleasure, props.enemy.stats.maxPleasure));

function formatNum(v: number) {
  return Math.round(Number(v) || 0).toLocaleString('en-US');
}
function formatChance(v: number) {
  return Number.isInteger(v) ? String(v) : v.toFixed(1);
}

const canAct = computed(() => props.turnState.phase === 'playerInput');
const stagePhase = computed<'player' | 'enemy' | 'busy'>(() => {
  if (props.turnState.phase === 'playerInput') return 'player';
  if (props.turnState.phase === 'enemyAction') return 'enemy';
  return 'busy';
});

const playerVisibleEffects = computed(() => props.player.statusEffects.slice(0, 3));
const enemyVisibleEffects = computed(() => props.enemy.statusEffects.slice(0, 2));
const usableItems = computed(() => props.player.items.filter(i => i.quantity > 0));
const totalEquipUsesLabel = computed(() => {
  const rem = props.equippedEquipmentSkills.reduce((acc, s) => acc + props.getEquipmentSkillRemainingUses(s), 0);
  const max = props.equippedEquipmentSkills.reduce((acc, s) => acc + s.usesPerBattle, 0);
  return `${rem}/${max}`;
});

const timelineSlots = computed(() => {
  const p = {
    side: 'player' as const,
    name: props.player.name,
    img: playerPortraitUrl.value,
    facePos: playerFraming.value.facePos,
    faceSz: playerFraming.value.faceSz,
  };
  const e = {
    side: 'enemy' as const,
    name: props.enemy.name,
    img: enemyPortraitUrl.value,
    facePos: enemyFraming.value.facePos,
    faceSz: enemyFraming.value.faceSz,
  };
  if (stagePhase.value === 'enemy') {
    return [
      { ...e, active: true },
      { ...p, active: false },
      { ...e, active: false },
      { ...p, active: false },
    ];
  }
  return [
    { ...p, active: true },
    { ...e, active: false },
    { ...p, active: false },
    { ...e, active: false },
  ];
});

const deckHeader = computed(() => {
  const map: Record<DeckTab, { icon: string; title: string }> = {
    skills: { icon: props.playerBoundTurns > 0 ? 'lock-open' : 'wand', title: props.playerBoundTurns > 0 ? '挣脱束缚' : '战斗技能' },
    equipment: { icon: 'medal', title: '装备技' },
    items: { icon: 'backpack', title: '随身补给' },
    standby: { icon: 'hourglass', title: '待机调息' },
    surrender: { icon: 'flag', title: '投降与特殊回应' },
  };
  const info = map[drawerTab.value];
  return {
    title: info.title,
    iconHtml: renderKubaiIcon(info.icon, { size: 18 }),
  };
});

/* Latest broadcast ticker */
const latestTickerHtml = computed(() => {
  if (jikimaoLiveHtml.value) return jikimaoLiveHtml.value;
  const last = props.logs[props.logs.length - 1];
  return last ? last.message : '比赛即将开始，极其猫实况台已就位。';
});

/* Orbit 3D tilt + carriage orientation */
const orbitTiltTarget = { x: 0, y: 0, gx: 0, gy: 0, hoverMode: null as string | null };
const orbitTiltPose = { x: 0, y: 0, gx: 0, gy: 0 };

function orientOrbitArc(mode: string | null) {
  const key = mode || (drawerOpen.value ? drawerTab.value : 'skills');
  const deg = ORBIT_ANGLES[key] ?? -33;
  const root = orbitArcHost.value;
  if (!root) return;
  const carriage = root.querySelector<SVGGElement>('[data-arc-carriage]');
  const wings = root.querySelector<SVGGElement>('[data-arc-wings]');
  const ranging = root.querySelector<SVGGElement>('[data-arc-ranging]');
  if (carriage) {
    carriage.style.transform = `rotate(${deg}deg)`;
    carriage.dataset.tone = key === 'surrender' ? 'danger' : key === 'equipment' ? 'gold' : 'cyan';
  }
  if (wings) wings.style.transform = `rotate(${((deg + 9) * -0.18).toFixed(2)}deg)`;
  if (ranging) ranging.style.transform = `rotate(${((deg + 9) * 0.22).toFixed(2)}deg)`;
}

function hoverOrbit(mode: DeckTab) {
  orbitTiltTarget.hoverMode = mode;
  orientOrbitArc(mode);
}

let orbitPointerFrame = 0;
let orbitPointer: PointerEvent | null = null;

function onOrbitPointerMove(e: PointerEvent) {
  if (e.pointerType !== 'mouse' || !canAct.value || props.motionReduced) return;
  orbitPointer = e;
  if (!orbitPointerFrame) orbitPointerFrame = requestAnimationFrame(updateOrbitPointer);
}

function updateOrbitPointer() {
  orbitPointerFrame = 0;
  const e = orbitPointer;
  if (!e) return;
  if (e.pointerType !== 'mouse' || !canAct.value || props.motionReduced || !cmdOrbitEl.value) return;
  const rect = cmdOrbitEl.value.getBoundingClientRect();
  if (!rect.width || !rect.height) return;
  const nx = Math.max(-1, Math.min(1, (e.clientX - rect.left - rect.width * 0.65) / (rect.width * 0.85)));
  const ny = Math.max(-1, Math.min(1, (e.clientY - rect.top - rect.height * 0.5) / (rect.height * 0.58)));
  orbitTiltTarget.x = -ny * 9.5;
  orbitTiltTarget.y = nx * 12.5;
  orbitTiltTarget.gx = nx * 28;
  orbitTiltTarget.gy = ny * 36;
  orbitTilting.value = true;
}

function onOrbitPointerLeave() {
  orbitPointer = null;
  orbitTiltTarget.x = 0;
  orbitTiltTarget.y = 0;
  orbitTiltTarget.gx = 0;
  orbitTiltTarget.gy = 0;
  orbitTiltTarget.hoverMode = null;
  orbitTilting.value = false;
  orientOrbitArc(null);
}

function applyOrbitRigPose(pose: { springX: number; springY: number; elapsed: number; rawDt: number }) {
  const rig = orbitRigEl.value;
  if (!rig) return;
  if (props.motionReduced || !canAct.value) {
    if (rig.style.transform !== 'none') rig.style.transform = 'none';
    return;
  }
  const oStep = 1 - Math.exp(-Math.min(pose.rawDt * 1000, 50) / 65);
  orbitTiltPose.x += (orbitTiltTarget.x - orbitTiltPose.x) * oStep;
  orbitTiltPose.y += (orbitTiltTarget.y - orbitTiltPose.y) * oStep;
  orbitTiltPose.gx += (orbitTiltTarget.gx - orbitTiltPose.gx) * oStep;
  orbitTiltPose.gy += (orbitTiltTarget.gy - orbitTiltPose.gy) * oStep;

  const followX = -pose.springX * 8.5 + orbitTiltPose.y * 0.36;
  const followY = -pose.springY * 4.5 + Math.sin(pose.elapsed * 1.85 - 0.42) * 2.8 - orbitTiltPose.x * 0.3;
  const rotX = orbitTiltPose.x - pose.springY * 2.2;
  const rotY = orbitTiltPose.y - pose.springX * 3.4;
  const rotZ = Math.sin(pose.elapsed * 1.15) * 0.42;
  rig.style.transform = `translate3d(${followX.toFixed(2)}px, ${followY.toFixed(2)}px, 0) rotateX(${rotX.toFixed(2)}deg) rotateY(${rotY.toFixed(2)}deg) rotateZ(${rotZ.toFixed(2)}deg)`;
  if (orbitGlossEl.value) {
    orbitGlossEl.value.style.transform = `translate3d(${orbitTiltPose.gx.toFixed(1)}px, ${orbitTiltPose.gy.toFixed(1)}px, 16px)`;
  }
}

/* Deck Controls (with Toggle-to-Close) */
function syncDefaultBrief(tab: DeckTab) {
  if (tab === 'skills') {
    drawerBrief.value =
      props.playerBoundTurns > 0
        ? '<b>束缚解除</b>选择卸力或强行挣断，成功或失败都会结束本回合。'
        : '悬停招式可触发赛场追光与快感预告，点击直接出招。';
  } else if (tab === 'equipment') {
    drawerBrief.value = '<b>自由行动</b>使用装备技不消耗当前回合，可接续出招。';
  } else if (tab === 'items') {
    drawerBrief.value = '<b>随身补给</b>每场战斗每种消耗品有使用次数上限。';
  } else if (tab === 'standby') {
    drawerBrief.value = '<b>待机调息</b>恢复少量体力并结束本回合行动。';
  } else {
    drawerBrief.value = '<b>高风险分支</b>投降需按住确认按钮 0.85 秒以防误触。';
  }
}

function toggleDeck(tab: DeckTab, viaKbd = false) {
  if (!canAct.value) return;
  if (tab === 'items' && props.isItemsDisabled) return;
  if (tab === 'surrender' && props.isSurrenderDisabled) return;
  if (tab === 'equipment' && (!props.hasEquipmentSkills || props.playerBoundTurns > 0)) return;
  if (viaKbd) triggerKbdInputMode();

  if (drawerOpen.value && drawerTab.value === tab) {
    closeDeck();
    return;
  }
  selectDeckTab(tab);
}

function selectDeckTab(tab: DeckTab) {
  drawerTab.value = tab;
  drawerOpen.value = true;
  focusedIdx.value = 0;
  clearPreview();
  syncDefaultBrief(tab);
  orientOrbitArc(tab);
  if (tab === 'skills' || tab === 'items' || tab === 'equipment') {
    emit('update:activeMenu', tab);
  } else {
    emit('update:activeMenu', 'main');
  }
  void nextTick(() => bindKubaiMotions(drawerListEl.value));
}

function closeDeck() {
  cancelHoldSurrender();
  drawerOpen.value = false;
  clearPreview();
  orientOrbitArc(null);
  emit('update:activeMenu', 'main');
}

function toggleStats(side: 'player' | 'enemy') {
  openStats.value = openStats.value === side ? null : side;
}

function triggerKbdInputMode() {
  inputMode.value = 'kbd';
  requestAnimationFrame(() => {
    requestAnimationFrame(() => {
      inputMode.value = 'pointer';
    });
  });
}

/* Skill & Card Visual Styling */
function cardVars(col: string, hoverA: string) {
  return {
    '--kb-idle-col': col,
    '--kb-idle-b': secondaryTone(col, 0.4),
    '--kb-hover-a': hoverA,
  };
}

function isHighRarity(rarity?: string) {
  return rarity === 'S' || rarity === 'SS';
}

function skillIconName(skill: Skill): string {
  const rarity = skill.data?.rarity;
  if (rarity === 'S' || rarity === 'SS') return 'heart-pulse';
  if (rarity === 'A') return 'heart';
  if (skill.data?.damageFormula && skill.data.damageFormula.length === 0) return 'eye';
  return 'sparkles';
}

function skillStyleVars(skill: Skill) {
  const r = skill.data?.rarity || 'C';
  if (r === 'S' || r === 'SS') return cardVars('#c47a08', '#ffd666');
  if (r === 'A') return cardVars('#c41858', '#ff94be');
  if (r === 'B') return cardVars('#067eb0', '#6ce8ff');
  return cardVars('#0d8a7b', '#6cf2de');
}

const cardIcons = new Map<string, { name: string; svg: string }>();
function renderCardIcon(name: string, slot = name) {
  const cached = cardIcons.get(slot);
  if (cached?.name === name) return cached.svg;
  // SVG 蒙版 ID 随卡片保留，重渲染时沿用已经绑定悬停动画的节点。
  const svg = renderKubaiIcon(name, { size: 20 });
  cardIcons.set(slot, { name, svg });
  return svg;
}

/* Approximate skill pleasure preview (purely visual spotlight/gauge forecast) */
function estimateSkillDamage(skill: Skill): number {
  const formula = skill.data?.damageFormula;
  if (!formula || formula.length === 0) return 0;
  let est = 0;
  for (const part of formula) {
    const base =
      part.source === 'charm'
        ? props.player.stats.charm
        : part.source === 'luck'
          ? props.player.stats.luck
          : part.source === 'fixed'
            ? 0
            : props.player.stats.sexPower;
    est += base * (part.coefficient || 0) + (part.baseValue || 0);
  }
  const hits = Math.max(1, Number(skill.data?.hitCount ?? 1));
  const defScale = Math.max(0.35, 100 / (100 + props.enemy.stats.baseEndurance * 0.32));
  return Math.max(0, Math.round(est * hits * defScale));
}

function estimateSkillWillBreak(skill: Skill): boolean {
  const dmg = estimateSkillDamage(skill);
  return dmg > 0 && props.enemy.stats.currentPleasure + dmg >= props.enemy.stats.maxPleasure;
}

function clearPreview() {
  targetPreview.value = { startPct: 0, addPct: 0, willBreak: false };
  engine?.setSpotlight(false);
  if (stagePhase.value === 'player') engine?.setCameraMode('idle');
}

function onHoverSkill(skill: Skill, idx: number, event: MouseEvent) {
  focusedIdx.value = idx;
  drawerBrief.value = `<b>${skill.name}</b>${skill.data?.effectDescription || skill.data?.damageDescription || skill.description || ''}`;
  emit('show-skill-tooltip', skill, event);
  if (!canAct.value || props.isSkillDisabled(skill)) {
    clearPreview();
    return;
  }
  const dmg = estimateSkillDamage(skill);
  if (dmg > 0) {
    const maxP = Math.max(1, props.enemy.stats.maxPleasure);
    const startPct = Math.min(100, (props.enemy.stats.currentPleasure / maxP) * 100);
    const addPct = Math.min(100 - startPct, (dmg / maxP) * 100);
    const willBreak = props.enemy.stats.currentPleasure + dmg >= maxP;
    targetPreview.value = { startPct, addPct, willBreak };
    engine?.setSpotlight(true, willBreak ? '#ff5ea8' : isHighRarity(skill.data?.rarity) ? '#f5b82e' : '#3be0ff');
    engine?.setCameraMode('focus');
  } else {
    clearPreview();
  }
}

function onHoverEscape(action: EscapeActionView, idx: number, event: MouseEvent) {
  focusedIdx.value = idx;
  drawerBrief.value = `<b>${action.name}</b>${action.description}（成功率 ${formatChance(action.chance)}%）`;
  emit('show-escape-tooltip', action, event);
}

function onHoverEquipment(eq: EquippedEquipmentSkill, idx: number) {
  focusedIdx.value = idx;
  drawerBrief.value = `<b>${eq.name}</b>${eq.equipmentName} · ${eq.description}`;
}

function onHoverItem(item: Item, idx: number, event: MouseEvent) {
  focusedIdx.value = idx;
  drawerBrief.value = `<b>${item.name}</b>${item.description}`;
  emit('show-item-tooltip', item, event);
}

/* Action Dispatchers */
function onClickSkill(skill: Skill) {
  closeDeck();
  emit('select-skill', skill);
}
function onClickEscape(action: EscapeActionView) {
  closeDeck();
  emit('select-escape', action);
}
function onClickEquipment(eq: EquippedEquipmentSkill) {
  closeDeck();
  emit('select-equipment', eq);
}
function onClickItem(item: Item) {
  closeDeck();
  emit('select-item', item);
}
function onClickSkip() {
  closeDeck();
  emit('skip-turn');
}
function onClickShame(kind: 'self' | 'tempted' | 'tribute') {
  closeDeck();
  if (kind === 'self') emit('self-pleasure');
  else if (kind === 'tempted') emit('tempted');
  else emit('tribute');
}

/* 0.85s Hold-to-Confirm Surrender Guard */
function startHoldSurrender() {
  if (props.allowSurrender || props.isSurrenderDisabled || !canAct.value) return;
  cancelHoldSurrender();
  holdCompleted = false;
  holdingSurrender.value = true;
  holdTimer = setTimeout(() => {
    holdCompleted = true;
    holdingSurrender.value = false;
    closeDeck();
    announce('surrender_confirm');
    emit('surrender');
  }, 850);
}

function cancelHoldSurrender() {
  if (holdTimer) {
    clearTimeout(holdTimer);
    holdTimer = null;
  }
  holdingSurrender.value = false;
}

function onTapSurrenderHint() {
  if (holdCompleted || props.allowSurrender || props.isSurrenderDisabled) {
    holdCompleted = false;
    return;
  }
  announce('surrender_tap_guard');
  drawerBrief.value = '<b>防误触保护</b>请按住「确认投降」按钮 0.85 秒直到进度条填满。';
}

/* ============================================================================
   Jikimao Live Announcer & Imperative VFX Bridge (Called by app.vue)
   ============================================================================ */
function announcerOpts() {
  return { scene: broadcastSceneKey.value, playerGender: props.playerGender };
}

function announcerVars(extra: Record<string, string | number | undefined> = {}) {
  return {
    turn: String(props.turnState.currentTurn).padStart(2, '0'),
    player: props.player.name,
    enemy: props.enemy.name,
    intent: props.turnState.enemyIntention?.name ?? '',
    ...extra,
  };
}

function pulseDesk() {
  deskSpeaking.value = false;
  void nextTick(() => {
    deskSpeaking.value = true;
    if (speakTimer) clearTimeout(speakTimer);
    speakTimer = setTimeout(() => {
      deskSpeaking.value = false;
    }, 560);
  });
}

function announce(eventKey: string, extraVars: Record<string, string | number | undefined> = {}) {
  const line = pickJikimaoLine(eventKey, announcerVars(extraVars), announcerOpts());
  if (line) {
    jikimaoLiveHtml.value = line;
    pulseDesk();
  }
}

function showJikimaoPip(popupKey: string, extraVars: Record<string, string | number | undefined> = {}, toneCls = '') {
  const vars = announcerVars(extraVars);
  const opts = announcerOpts();
  const raw = pickJikimaoPopup(popupKey, vars, opts) || pickJikimaoLine(popupKey, vars, opts).replace(/<[^>]+>/g, '');
  if (!raw) return;
  pipText.value = raw;
  pipToneClass.value = toneCls;
  pipVisible.value = false;
  void nextTick(() => {
    pipVisible.value = true;
    pulseDesk();
  });
  if (pipTimer) clearTimeout(pipTimer);
  pipTimer = setTimeout(() => {
    pipVisible.value = false;
  }, 4200);
}

const pokeCycle = ['player_crit', 'overdrive', 'enemy_crit', 'dodge', 'bound', 'shame_branch', 'enemy_climax'];
let pokeIdx = 0;
function pokeJikimao() {
  const key = pokeCycle[pokeIdx % pokeCycle.length];
  pokeIdx += 1;
  showJikimaoPip(key, { skill: props.player.skills[0]?.name || '招牌招式', dmg: 120 });
}

const preloadedClimaxUrlMap = new Map<string, Promise<string | null>>();

function preloadClimaxArtUrl(characterName: string): Promise<string | null> {
  const key = String(characterName || '').trim();
  if (!key) return Promise.resolve(null);
  const cached = preloadedClimaxUrlMap.get(key);
  if (cached) return cached;

  const urls = resolveClimaxCutInUrls(key);
  if (urls.length === 0) return Promise.resolve(null);

  const task = (async () => {
    for (const url of urls) {
      const ok = await new Promise<boolean>(resolve => {
        const img = new Image();
        img.decoding = 'async';
        img.onload = () => {
          if (typeof img.decode === 'function') {
            img.decode().then(
              () => resolve(true),
              () => resolve(true),
            );
          } else {
            resolve(true);
          }
        };
        img.onerror = () => resolve(false);
        img.src = url;
      });
      if (ok) return url;
    }
    return null;
  })();

  preloadedClimaxUrlMap.set(key, task);
  return task;
}

watch(
  [() => props.player.name, () => props.enemy.name],
  ([playerName, enemyName]) => {
    void preloadClimaxArtUrl(playerName);
    void preloadClimaxArtUrl(enemyName);
  },
  { immediate: true },
);

function spawnOverlay(html: string, cls: string, style: Record<string, string> = {}) {
  const host = vfxOverlayEl.value;
  if (!host) return null;
  const el = document.createElement('div');
  el.className = cls;
  el.innerHTML = html;
  Object.assign(el.style, style);
  host.append(el);
  const cleanup = () => el.remove();
  el.addEventListener('animationend', e => {
    if (e.target === el) cleanup();
  });
  setTimeout(cleanup, 2200);
  return el;
}

function playPrismCI(opts: {
  side: 'player' | 'enemy';
  kind: 'crit' | 'climax' | 'equip';
  title: string;
  sub: string;
  barkKey?: string;
  resolvedClimaxUrl?: string | null;
}) {
  const host = vfxOverlayEl.value;
  if (host) {
    host.querySelectorAll('.ci-wrap').forEach(node => node.remove());
  }

  const actor = opts.side === 'enemy' ? props.enemy : props.player;
  const imgUrl = opts.side === 'enemy' ? enemyPortraitUrl.value : playerPortraitUrl.value;
  const framing = opts.side === 'enemy' ? enemyFraming.value : playerFraming.value;
  const fallbackClimaxUrls = opts.kind === 'climax' ? resolveClimaxCutInUrls(actor.name) : [];
  const climaxUrls = opts.resolvedClimaxUrl
    ? [opts.resolvedClimaxUrl, ...fallbackClimaxUrls.filter(url => url !== opts.resolvedClimaxUrl)]
    : fallbackClimaxUrls;
  const hasClimaxArt = climaxUrls.length > 0;

  const kindCls = [
    opts.kind === 'climax' ? 'is-climax' : opts.kind === 'equip' ? 'is-equip' : opts.side === 'enemy' ? 'is-enemy' : '',
    opts.side === 'enemy' && opts.kind === 'climax' ? 'is-enemy' : '',
    hasClimaxArt ? 'has-climax-art' : '',
  ]
    .filter(Boolean)
    .join(' ');
  const bark = opts.barkKey ? pickJikimaoBark(opts.barkKey, announcerOpts()) : '';
  const portraitHtml = hasClimaxArt
    ? `<div class="ci-climax-glow" aria-hidden="true"></div><img class="ci-climax-art" src="${climaxUrls[0]}" alt="${actor.name} 高潮特写" />`
    : `<div class="ci-portrait" style="--ci-img:url('${imgUrl}');--ci-pos:${framing.ciPos};--ci-sz:${framing.ciSz}"></div>`;

  const wrap = spawnOverlay(
    `<div class="ci-dim"></div>
     <div class="ci-ribbon-echo"></div>
     <div class="ci-main-strip">
       <svg class="ci-speed-svg" viewBox="0 0 800 160" preserveAspectRatio="none" aria-hidden="true">
         <path d="M-40 24 H320 M140 58 H680 M40 104 H540 M280 136 H820" stroke="#ffffff" stroke-width="3" opacity="0.55" />
         <path d="M80 38 H460 M360 82 H840 M-20 124 H310" stroke="#ffffff" stroke-width="1.5" opacity="0.35" />
       </svg>
       ${portraitHtml}
       <div class="ci-prism-glint"></div>
       <div class="ci-text"><strong>${opts.title}</strong><em>${opts.sub}</em>${bark ? `<span class="ci-bark">${bark}</span>` : ''}</div>
     </div>`,
    `ci-wrap ${kindCls}`,
  );
  if (wrap && hasClimaxArt && climaxUrls.length > 1) {
    const imgEl = wrap.querySelector<HTMLImageElement>('.ci-climax-art');
    if (imgEl) {
      let idx = 0;
      imgEl.addEventListener('error', () => {
        idx += 1;
        if (idx < climaxUrls.length) {
          imgEl.src = climaxUrls[idx];
        } else {
          imgEl.remove();
          wrap.classList.remove('has-climax-art');
        }
      });
    }
  }
}

function triggerHitInvert() {
  if (props.motionReduced) return;
  invertHit.value = true;
  setTimeout(() => {
    invertHit.value = false;
  }, 85);
}

function spawnProjectedSlash(
  pos: { left: string; top: string },
  opts: { color?: string; accent?: string; crit?: boolean; angle?: number },
) {
  const slashUid = `imp${Math.random().toString(36).slice(2, 7)}`;
  spawnOverlay(renderImpactSlashSvg(slashUid, opts), `impact-burst ${opts.crit ? 'is-crit' : ''}`, pos);
}

/* Reaction Pill Coordinates */
const playerReactionPos = computed(() => engine?.projectUnitPoint('player', 0.82) ?? { left: '26%', top: '34%' });
const enemyReactionPos = computed(() => engine?.projectUnitPoint('enemy', 0.82) ?? { left: '72%', top: '28%' });

/* Mirror real resource popups from app.vue into floating 3D-projected numbers */
const shownPopupIds = new Set<number>();
function flushPopups(side: 'player' | 'enemy', list: ResourcePopupView[]) {
  for (const popup of list) {
    if (shownPopupIds.has(popup.id)) continue;
    shownPopupIds.add(popup.id);
    if (shownPopupIds.size > 160) shownPopupIds.clear();
    const isPle = popup.resource === 'pleasure';
    const sign = popup.delta > 0 ? '+' : '';
    const cls = isPle
      ? popup.delta > 0
        ? 'dmg-pop is-ple'
        : 'dmg-pop is-heal'
      : popup.delta > 0
        ? 'dmg-pop is-heal'
        : 'dmg-pop is-sta';
    const label = isPle ? '快感' : '体力';
    const basePos =
      engine?.projectUnitPoint(side, isPle ? 0.72 : 0.56, side === 'enemy' ? 0.2 : -0.15) ??
      (side === 'enemy' ? { left: '72%', top: '36%' } : { left: '26%', top: '62%' });
    const leftNum = parseFloat(basePos.left) + (popup.offset || 0) * 0.12;
    setTimeout(() => {
      spawnOverlay(`${sign}${popup.delta}<small>${label}</small>`, cls, {
        left: `${leftNum.toFixed(2)}%`,
        top: basePos.top,
      });
    }, popup.delay || 0);
  }
}

watch(() => props.playerResourcePopups, list => flushPopups('player', list));
watch(() => props.enemyResourcePopups, list => flushPopups('enemy', list));

/* Public Imperative VFX Methods Called Directly By app.vue Engine */
let pendingAttackCuePromise: Promise<void> | null = null;
let pendingAttackCueToken = 0;

function waitForAttackCue(): Promise<void> {
  return pendingAttackCuePromise ?? Promise.resolve();
}

function playAttackSequence(opts: {
  attacker: 'player' | 'enemy';
  skillName: string;
  damage: number;
  isCritical?: boolean;
  isDodged?: boolean;
  isPartialDodge?: boolean;
}) {
  const { attacker, skillName, damage, isCritical, isDodged } = opts;
  engine?.setCameraMode(attacker === 'player' ? 'playerCast' : 'enemyTurn');

  if (isDodged) {
    pendingAttackCueToken += 1;
    pendingAttackCuePromise = null;
    const defender = attacker === 'player' ? 'enemy' : 'player';
    engine?.playStrikeLunge({ attacker, crit: false });
    setTimeout(() => {
      const pos = engine?.playDodgeStep(defender) ?? { left: defender === 'player' ? '26%' : '72%', top: '46%' };
      spawnProjectedSlash(pos, {
        color: attacker === 'player' ? '#3be0ff' : '#ff4d94',
        accent: '#ffffff',
        angle: attacker === 'player' ? -24 : 24,
      });
      const bark = pickJikimaoBark('dodge', announcerOpts()) || '完全闪避';
      spawnOverlay(`<strong>EVADE</strong><span>${bark}</span>`, 'evade-flag');
      showJikimaoPip('dodge', { skill: skillName }, 'is-cyan');
      announce(defender === 'player' ? 'player_dodge' : 'enemy_dodge', { skill: skillName });
    }, 110);
    return;
  }

  const cueDuration = props.motionReduced ? (isCritical ? 240 : 120) : isCritical ? 940 : 340;
  const token = ++pendingAttackCueToken;
  pendingAttackCuePromise = new Promise<void>(resolve => {
    setTimeout(() => {
      if (pendingAttackCueToken === token) {
        pendingAttackCuePromise = null;
      }
      resolve();
    }, cueDuration);
  });

  const startDelay = isCritical ? 380 : 0;
  if (isCritical) {
    playPrismCI({
      side: attacker,
      kind: 'crit',
      title: 'CRITICAL',
      sub: `${attacker === 'player' ? props.player.name : props.enemy.name} · ${skillName}`,
      barkKey: attacker === 'player' ? 'player_crit' : 'enemy_crit',
    });
    showJikimaoPip(
      attacker === 'player' ? 'player_crit' : 'enemy_crit',
      { skill: skillName, dmg: damage },
      attacker === 'enemy' ? 'is-enemy' : '',
    );
  }

  setTimeout(() => {
    engine?.playStrikeLunge({ attacker, crit: isCritical });
    setTimeout(() => {
      const hitPos =
        engine?.playStrikeImpact({ attacker, crit: isCritical }) ??
        (attacker === 'player' ? { left: '72%', top: '42%' } : { left: '26%', top: '52%' });
      spawnProjectedSlash(hitPos, {
        color: isCritical ? '#ffd452' : attacker === 'player' ? '#3be0ff' : '#ff4d94',
        accent: attacker === 'player' ? '#3be0ff' : '#ffd452',
        crit: isCritical,
        angle: attacker === 'player' ? -26 : 22,
      });
      triggerHitInvert();
      announce(
        attacker === 'player'
          ? isCritical
            ? 'player_crit'
            : 'player_hit'
          : isCritical
            ? 'enemy_crit'
            : 'enemy_hit',
        { skill: skillName, dmg: damage },
      );
    }, 95);
  }, startDelay);
}

async function playClimaxCue(targetSide: 'player' | 'enemy'): Promise<void> {
  await waitForAttackCue();
  const actor = targetSide === 'enemy' ? props.enemy : props.player;
  let resolvedClimaxUrl: string | null = null;
  if (resolveClimaxCutInUrls(actor.name).length > 0) {
    resolvedClimaxUrl = await Promise.race([
      preloadClimaxArtUrl(actor.name),
      new Promise<null>(resolve => setTimeout(() => resolve(null), 350)),
    ]);
  }

  engine?.triggerClimaxMoment(targetSide, 1250);
  playPrismCI({
    side: targetSide,
    kind: 'climax',
    title: 'CLIMAX',
    sub: `${actor.name} · ${targetSide === 'enemy' ? '赛场防线崩盘' : '快感突破临界'}`,
    barkKey: targetSide === 'enemy' ? 'enemy_climax' : 'player_climax',
    resolvedClimaxUrl,
  });
  showJikimaoPip(targetSide === 'enemy' ? 'enemy_climax' : 'player_climax', {}, 'is-climax');
  announce(targetSide === 'enemy' ? 'enemy_climax' : 'player_climax');

  const climaxHoldMs = props.motionReduced ? 460 : 1720;
  await new Promise<void>(resolve => setTimeout(resolve, climaxHoldMs));
}

function playEquipmentCue(skillName: string, equipmentName: string) {
  engine?.playBuffPulse('player', '#f5b82e');
  playPrismCI({
    side: 'player',
    kind: 'equip',
    title: 'EQUIPMENT',
    sub: `${equipmentName} · ${skillName}`,
    barkKey: 'equip_skill',
  });
  showJikimaoPip('overdrive', { skill: skillName }, 'is-gold');
  announce('equip_skill', { skill: skillName });
}

function playItemCue(itemName: string) {
  engine?.playBuffPulse('player', '#3be0ff');
  announce('use_item', { item: itemName });
}

function playEscapeCue(escaped: boolean) {
  engine?.playBuffPulse('player', escaped ? '#3be0ff' : '#ff4d94');
  showJikimaoPip(escaped ? 'dodge' : 'bound', {}, escaped ? 'is-cyan' : 'is-enemy');
  announce(escaped ? 'escape_success' : 'escape_fail');
}

function playSkipCue() {
  engine?.playBuffPulse('player', '#52f2b4');
  announce('standby');
}

function playShameCue(kind: 'self' | 'tempted' | 'tribute') {
  const map = { self: 'special_self', tempted: 'special_tempted', tribute: 'special_tribute' } as const;
  showJikimaoPip('shame_branch', {}, 'is-climax');
  announce(map[kind]);
}

function playBattleStartCue() {
  announce('battle_start');
}

/* Watchers keeping 3D engine & UI in sync */
watch(activeTheme, t => engine?.setTheme(t));
watch(() => props.displayMode, m => engine?.setDisplayMode(m));
watch(() => props.motionReduced, r => engine?.setReducedMotion(r));
watch(playerPortraitUrl, url => {
  if (url) engine?.setUnitTexture('player', url);
});
watch(enemyPortraitUrl, url => {
  if (url) engine?.setUnitTexture('enemy', url);
});
watch(
  () => props.turnState.phase,
  phase => {
    openStats.value = null;
    if (phase === 'playerInput') {
      engine?.setCameraMode('idle');
    } else if (phase === 'enemyAction') {
      closeDeck();
      engine?.setCameraMode('enemyTurn');
      intentAlert.value = true;
      setTimeout(() => {
        intentAlert.value = false;
      }, 900);
    } else {
      closeDeck();
    }
  },
);
watch(
  () => props.activeMenu,
  menu => {
    if (menu === 'main') {
      if (drawerTab.value !== 'standby' && drawerTab.value !== 'surrender') {
        drawerOpen.value = false;
      }
    } else {
      drawerTab.value = menu;
      drawerOpen.value = true;
      orientOrbitArc(menu);
    }
  },
);
watch(
  () => props.logs.length,
  () => {
    if (!deskSpeaking.value) {
      const last = props.logs[props.logs.length - 1];
      if (last && last.source !== 'system') jikimaoLiveHtml.value = '';
    }
    if (logOpen.value) {
      void nextTick(() => {
        if (logHistoryBodyEl.value) logHistoryBodyEl.value.scrollTop = logHistoryBodyEl.value.scrollHeight;
      });
    }
  },
);

/* Keyboard Navigation (1/2/3/4/Q/Esc/ArrowUp/ArrowDown/Enter) */
function onKeyDown(e: KeyboardEvent) {
  if (e.key === 'Escape') {
    if (openStats.value) {
      openStats.value = null;
      return;
    }
    if (logOpen.value) {
      logOpen.value = false;
      return;
    }
    if (drawerOpen.value) {
      e.stopPropagation();
      closeDeck();
    }
    return;
  }
  if (!canAct.value) return;
  const tag = (e.target as HTMLElement | null)?.tagName;
  if (tag === 'INPUT' || tag === 'TEXTAREA') return;

  if (e.key === '1') toggleDeck('skills', true);
  else if (e.key === '2') toggleDeck('items', true);
  else if (e.key === '3') toggleDeck('standby', true);
  else if (e.key === '4') toggleDeck('surrender', true);
  else if (e.key.toLowerCase() === 'q') toggleDeck('equipment', true);
  else if (drawerOpen.value && (e.key === 'ArrowDown' || e.key === 'ArrowUp')) {
    e.preventDefault();
    const btns = drawerListEl.value?.querySelectorAll<HTMLButtonElement>('.sk-skill-card:not(:disabled)') ?? [];
    if (!btns.length) return;
    const dir = e.key === 'ArrowDown' ? 1 : -1;
    focusedIdx.value = (focusedIdx.value + dir + btns.length) % btns.length;
    btns[focusedIdx.value]?.focus();
  }
}

onMounted(async () => {
  window.addEventListener('keydown', onKeyDown);
  if (stageEl.value) {
    const updateSize = () => {
      if (!stageEl.value) return;
      stageSize.value = {
        w: stageEl.value.clientWidth || 1000,
        h: stageEl.value.clientHeight || 640,
      };
    };
    stageResizeObserver = new ResizeObserver(updateSize);
    stageResizeObserver.observe(stageEl.value);
    updateSize();
    bindKubaiMotions(stageEl.value);
  }
  orientOrbitArc('skills');

  if (webglCanvas.value && stageEl.value) {
    const created = await createArena3DEngine({
      canvas: webglCanvas.value,
      hostEl: stageEl.value,
      initialTheme: activeTheme.value,
      displayMode: props.displayMode,
      reducedMotion: props.motionReduced,
      onCameraLabel: label => {
        cameraLabel.value = label;
      },
      onOrbitPose: applyOrbitRigPose,
      onFallback: () => {
        webglFallback.value = true;
      },
    });
    if (!stageEl.value) {
      created?.dispose();
      return;
    }
    engine = created;
    if (engine) {
      if (playerPortraitUrl.value) engine.setUnitTexture('player', playerPortraitUrl.value);
      if (enemyPortraitUrl.value) engine.setUnitTexture('enemy', enemyPortraitUrl.value);
    } else {
      webglFallback.value = true;
    }
  }
});

onBeforeUnmount(() => {
  cancelAnimationFrame(orbitPointerFrame);
  window.removeEventListener('keydown', onKeyDown);
  cancelHoldSurrender();
  if (speakTimer) clearTimeout(speakTimer);
  if (pipTimer) clearTimeout(pipTimer);
  stageResizeObserver?.disconnect();
  engine?.dispose();
  engine = null;
});

defineExpose({
  playAttackSequence,
  waitForAttackCue,
  playClimaxCue,
  playEquipmentCue,
  playItemCue,
  playEscapeCue,
  playSkipCue,
  playShameCue,
  playBattleStartCue,
  announce,
  showJikimaoPip,
});
</script>
