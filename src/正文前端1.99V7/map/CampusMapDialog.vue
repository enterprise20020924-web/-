<template>
  <span hidden></span>
  <Teleport v-if="portalTarget" :to="portalTarget">
    <component :is="'style'" v-if="phonePresentation">{{ handheldMapStyles }}</component>
    <section
      ref="dialog"
      class="fmap-shell"
      :style="bankOpen || shopOpen || jobsOpen || trainingOpen ? { display: 'none' } : undefined"
      :inert="bankOpen || shopOpen || jobsOpen || trainingOpen ? true : undefined"
      :class="{
        'pocket-atlas hh-page': phonePresentation,
        'is-closing': closing,
        'is-opening': entranceVisible,
        'is-map-covered': mapCovered,
      }"
      :aria-busy="!mapReady"
      aria-modal="true"
      role="dialog"
      :aria-labelledby="titleId"
      @pointerdown.capture="handleDialogPointerDown"
      @click.capture="handleMapInteraction"
      @contextmenu="handleBuildContextMenu"
      @keydown.stop="handleKeydown"
    >
      <!-- Semantic Inline SVG Sprite (Zero Emoji) -->
      <svg class="svg-sprite" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
        <defs>
          <symbol id="ic-map" viewBox="0 0 24 24">
            <path d="m3 5.5 6-2.5 6 2.5 6-2.5v15.5l-6 2.5-6-2.5-6 2.5Z" />
            <path d="M9 3v15.5M15 5.5V21" />
          </symbol>
          <symbol id="ic-pin" viewBox="0 0 24 24">
            <path d="M19 10.2C19 15.4 12 21 12 21s-7-5.6-7-10.8a7 7 0 1 1 14 0Z" />
            <circle cx="12" cy="10.2" r="2.5" />
          </symbol>
          <symbol id="ic-target" viewBox="0 0 24 24">
            <circle cx="12" cy="12" r="6.8" />
            <circle cx="12" cy="12" r="2.1" fill="currentColor" stroke="none" />
            <path d="M12 2v3.2M12 18.8V22M2 12h3.2M18.8 12H22" />
          </symbol>
          <symbol id="ic-sun" viewBox="0 0 24 24">
            <circle cx="12" cy="12" r="4" />
            <path d="M12 2.2v2.6M12 19.2v2.6M2.2 12h2.6M19.2 12h2.6M5.1 5.1l1.8 1.8M17.1 17.1l1.8 1.8M18.9 5.1l-1.8 1.8M6.9 17.1l-1.8 1.8" />
          </symbol>
          <symbol id="ic-sunset" viewBox="0 0 24 24">
            <path d="M17 16a5 5 0 0 0-10 0" />
            <path d="M12 4v5M5.6 9.6l1.8 1.8M18.4 9.6l-1.8 1.8M2 16h20M5 20h14" />
          </symbol>
          <symbol id="ic-moon" viewBox="0 0 24 24">
            <path d="M20.2 14.7A8.2 8.2 0 1 1 9.3 3.8a6.6 6.6 0 0 0 10.9 10.9Z" />
          </symbol>
          <symbol id="ic-build-grid" viewBox="0 0 24 24">
            <path d="M2 20 6 6h12l4 14ZM4 13h16M10 6 8 20m6-14 2 14" />
            <path d="m11 5 4-2 4 2-4 2Zm0 0v4l4 2 4-2V5m-4 2v4" fill="#10354b" />
          </symbol>
          <symbol id="ic-radar" viewBox="0 0 24 24">
            <circle cx="12" cy="12" r="9" />
            <circle cx="12" cy="12" r="5" opacity=".6" />
            <path d="M12 12 18.4 5.6" />
            <circle cx="15.5" cy="8.5" r="1.7" fill="currentColor" stroke="none" />
          </symbol>
          <symbol id="ic-search" viewBox="0 0 24 24">
            <circle cx="10.8" cy="10.8" r="6.8" />
            <path d="m16 16 4.8 4.8" />
          </symbol>
          <symbol id="ic-heart" viewBox="0 0 24 24">
            <path d="M12 20.4 4.9 13.6a4.8 4.8 0 0 1 6.8-6.8L12 7.2l.3-.4a4.8 4.8 0 0 1 6.8 6.8Z" />
          </symbol>
          <symbol id="ic-heart-solid" viewBox="0 0 24 24">
            <path d="M12 20.4 4.9 13.6a4.8 4.8 0 0 1 6.8-6.8L12 7.2l.3-.4a4.8 4.8 0 0 1 6.8 6.8Z" fill="currentColor" />
          </symbol>
          <symbol id="ic-bookmark" viewBox="0 0 24 24">
            <path d="M6 3.5h12v17l-6-4-6 4Z" />
          </symbol>
          <symbol id="ic-bookmark-solid" viewBox="0 0 24 24">
            <path d="M6 3.5h12v17l-6-4-6 4Z" fill="currentColor" />
          </symbol>
          <symbol id="ic-bank" viewBox="0 0 24 24">
            <path d="m3 9.5 9-5.5 9 5.5Z" />
            <path d="M4 20h16M6 12v5.5M10 12v5.5M14 12v5.5M18 12v5.5" />
          </symbol>
          <symbol id="ic-shop" viewBox="0 0 24 24">
            <path d="M3.5 9.5 5.5 4h13l2 5.5" />
            <path d="M5 10v10h14V10M3.5 9.5c.8 1.8 2.8 1.8 4 0 1.2 1.8 3.2 1.8 4.5 0 1.3 1.8 3.3 1.8 4.5 0 1.2 1.8 3.2 1.8 4 0" />
            <path d="M10 20v-5h4v5" />
          </symbol>
          <symbol id="ic-jobs" viewBox="0 0 24 24">
            <rect x="3" y="7" width="18" height="13" rx="1.5" />
            <path d="M8.5 7V4.5h7V7M3 12.2h18M12 11v3" />
          </symbol>
          <symbol id="ic-combat" viewBox="0 0 24 24">
            <path d="m14.5 4 5.5 5.5-9.5 9.5H5v-5.5ZM4 20l4.5-4.5M12.5 6l5.5 5.5" />
            <path d="M4.5 4.5 9 9" />
          </symbol>
          <symbol id="ic-send" viewBox="0 0 24 24">
            <path d="m21 3-9.2 18-2.6-7.2L2 11.2ZM21 3l-11.8 10.8" />
          </symbol>
          <symbol id="ic-back" viewBox="0 0 24 24">
            <path d="M19 12H5m6-6-6 6 6 6" />
          </symbol>
          <symbol id="ic-close" viewBox="0 0 24 24">
            <path d="M6 6l12 12M18 6 6 18" />
          </symbol>
          <symbol id="ic-chevron-d" viewBox="0 0 24 24">
            <path d="m5 9 7 7 7-7" />
          </symbol>
          <symbol id="ic-plus" viewBox="0 0 24 24">
            <path d="M12 5v14M5 12h14" />
          </symbol>
          <symbol id="ic-minus" viewBox="0 0 24 24">
            <path d="M5 12h14" />
          </symbol>
          <symbol id="ic-fit" viewBox="0 0 24 24">
            <path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5" />
          </symbol>
          <symbol id="ic-dock" viewBox="0 0 24 24">
            <rect x="3" y="4" width="18" height="16" rx="1.5" />
            <path d="M15 4v16" />
          </symbol>
        </defs>
      </svg>

      <div
        ref="mapRoot"
        class="fmap-root"
        :style="phonePresentation && chartPlan ? { '--chart-plan': 'url(' + chartPlan + ')' } : undefined"
        :inert="!!postcards"
        :class="{
          'is-build-mode': buildMode,
          'is-diorama': !needsSurvey,
          'has-cabin': cabinOpen && !buildMode,
          'is-browsing': cabinOpen && !buildMode && (selectedRegion || cabinTab === 'people'),
          'is-chart-expanded': chartExpanded && !buildMode,
          'is-scenic': scenic && !buildMode && (!phonePresentation || !cabinOpen),
        }"
        :data-period="buildMode ? buildPeriod : displayPeriod"
      >
        <header v-if="phonePresentation" class="chart-bar" :inert="facilitiesOpen || (!mapRevealed && entranceVisible)">
          <svg viewBox="0 0 440 56" fill="none" preserveAspectRatio="none" class="chart-etching" aria-hidden="true">
            <path d="M0 0H440V53H0Z" fill="#152841"/>
            <path d="M0 0H153L79 54H0ZM197 54 257 0H366L285 54Z" fill="#4a779d" opacity=".21"/>
            <path d="M0 18Q135 100 313-8M213-1Q331 61 444 18M31 1Q64 40 191 50" stroke="#98ceee" stroke-opacity=".27"/>
            <path d="M0 52H95L101 55H162L170 52H440M85 5H163M287 45H384" stroke="#e6c38a"/>
          </svg>
          <button type="button" class="chart-anchor" :disabled="buildMode || !currentMapAnchor"
            :aria-label="buildMode ? '建造模式' : '定位当前位置：' + currentLocName" @click="locateCurrent">
            <PocketChartMark kind="rose"/>
            <span>
              <small :id="titleId">{{ buildMode ? '建造模式' : '校园地图' }}</small>
              <strong v-if="!buildMode">{{ currentLocName }}</strong>
            </span>
            <svg v-if="!buildMode && currentMapAnchor" class="fmap-icon chart-home-target" aria-hidden="true"><use href="#ic-target"/></svg>
          </button>
          <button v-if="!buildMode" class="chart-period" type="button" :aria-expanded="clockOpen"
            :class="{ preview: previewPeriod !== null }" @click="clockOpen = !clockOpen">
            <svg class="fmap-icon" aria-hidden="true"><use :href="'#' + periodMeta[displayPeriod].icon"/></svg>
            {{ previewPeriod ? periodMeta[displayPeriod].label + '预览' : headerTimeLabel }}
            <svg class="fmap-icon" aria-hidden="true"><use href="#ic-chevron-d"/></svg>
          </button>
          <button class="chart-return" type="button" @click="backInMap">
            <svg class="fmap-icon" aria-hidden="true"><use href="#ic-back"/></svg>
            {{ buildMode ? '结束建造' : '返回' }}
          </button>
          <div v-if="clockOpen && !buildMode" class="chart-time-menu" role="group" aria-label="查看时段">
            <button v-for="(meta, period) in periodMeta" :key="period" type="button" :aria-pressed="period === displayPeriod"
              :data-period="period"
              @click="previewPeriod = period === actualPeriod ? null : period; clockOpen = false">
              <svg class="fmap-icon" aria-hidden="true"><use :href="'#' + meta.icon"/></svg>
              <span>{{ meta.label }}</span><small v-if="period === actualPeriod">当前</small>
            </button>
            <button type="button" :aria-pressed="diorama" @click="diorama = !diorama; clockOpen = false">
              <svg class="fmap-icon" aria-hidden="true"><use href="#ic-build-grid"/></svg>
              <span>{{ diorama ? '切回原图' : '像素校园' }}</span>
            </button>
          </div>
        </header>
        <header
          v-else
          class="fmap-header"
          :inert="!mapRevealed && entranceVisible ? true : undefined"
          :aria-hidden="!mapRevealed && entranceVisible ? true : undefined"
        >
          <div class="fmap-brand-plate">
            <svg class="atlas-sky" viewBox="0 0 240 66" preserveAspectRatio="none" aria-hidden="true">
              <path d="M0 0H240L197 59 0 65Z" fill="#00eeff"/>
              <path d="M0 0H232L186 50 0 63Z" fill="#1246f6"/>
              <path d="M0 0H139L0 59ZM176 58 224 34 160 54Z" fill="#146bff"/>
              <path d="M0 61 184 49 0 65Z" fill="#fff"/>
              <path d="M0 14 78 0H129L0 29ZM206 0 188 19 219 0Z" fill="#69ecff"/>
              <path d="M136 56 191 57 150 61Z" fill="#fd466d"/>
            </svg>
            <svg class="atlas-wing" viewBox="-34 -34 68 68" aria-hidden="true">
              <g fill="none" stroke="currentColor">
                <circle r="25" stroke-width="1.4" />
                <circle r="22" stroke-width="2.8" stroke-dasharray="1 4.76"/>
                <path d="M-33 0H-18M33 0H18M0-33V-18M0 33V18" stroke-width="1.7"/>
              </g>
              <g class="atlas-needle">
                <path d="M-23 23 -8-7 23-23 6 6Z" fill="#fff"/>
                <path d="M-8-7 23-23 6 6Z" fill="#ff456b"/>
                <path d="M23-23 0 0 6 6Z" fill="#ffc6c6"/>
                <path d="M-23 23 0 0-8-7Z" fill="#63e8fe"/>
                <circle r="4" fill="#061a5c" stroke="white" stroke-width="1.2"/>
              </g>
            </svg>
            <strong :id="titleId">{{ buildMode ? '建造模式' : '校园地图' }}</strong>
          </div>

          <button
            type="button"
            class="fmap-here-pill"
            v-if="!buildMode"
            :disabled="!currentMapAnchor"
            :title="currentMapAnchor ? `定位并聚焦主角当前位置 · ${timeLabel}` : `当前位置未同步到地图 · ${timeLabel}`"
            @click="locateCurrent"
          >
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M12 23 4 13a9 9 0 1 1 16 0Z" fill="currentColor"/><circle cx="12" cy="9" r="4" fill="#0a2972"/>
            </svg>
            <strong>{{ currentLocName }}</strong>
            <span>{{ headerTimeLabel }}</span>
          </button>

          <div class="fmap-controls">
            <div v-if="!buildMode" class="fmap-period-dial" role="group" aria-label="三时段光影与动向">
              <button
                v-for="(meta, period) in periodMeta"
                :key="period"
                type="button"
                class="fmap-period-opt"
                :class="{ 'is-active': displayPeriod === period, 'is-actual': actualPeriod === period }"
                :data-p="period"
                :aria-pressed="displayPeriod === period"
                @click="previewPeriod = period === actualPeriod ? null : period"
              >
                <svg class="fmap-icon"><use :href="`#${meta.icon}`" /></svg>
                <span>{{ meta.label }}</span>
              </button>
            </div>

            <button
              type="button"
              class="fmap-armor-btn"
              :class="{ 'is-active': buildMode }"
              :aria-pressed="buildMode"
              aria-label="建造模式"
              :title="buildMode ? '退出建造模式，返回校园探索' : '进入建造模式，检视地基与规划空地'"
              @click="toggleBuildMode"
            >
              <svg class="fmap-icon" aria-hidden="true"><use href="#ic-build-grid" /></svg>
              <span>{{ buildMode ? '结束建造' : '建造' }}</span>
            </button>

            <button
              type="button"
              class="fmap-armor-btn"
              v-if="!buildMode"
              :class="{ 'is-active': cabinOpen && cabinTab === 'people' }"
              title="搜索全校角色实时动向"
              @click="openPeopleRadar"
            >
              <svg class="fmap-icon"><use href="#ic-radar" /></svg>
              <span>寻人</span>
              <b v-if="followedNames.length">{{ followedNames.length }}</b>
            </button>

            <button
              type="button"
              class="fmap-armor-btn"
              v-if="!buildMode"
              :class="{ 'is-active': showFollowPods }"
              :aria-pressed="showFollowPods"
              title="显示或隐藏地图关注人物气泡"
              @click="showFollowPods = !showFollowPods"
            >
              <svg class="fmap-icon"><use href="#ic-heart-solid" /></svg>
              <span>关注</span>
            </button>

            <button
              type="button"
              class="fmap-armor-btn"
              v-if="!buildMode"
              :class="{ 'is-active': cabinOpen }"
              :aria-expanded="cabinOpen"
              :aria-controls="cabinId"
              title="展开或收起右侧什亭导览舱"
              @click="toggleCabin"
            >
              <svg class="fmap-icon"><use href="#ic-dock" /></svg>
              <span>导览</span>
            </button>

            <button type="button" class="fmap-return-plate" aria-label="关闭地图" @click="requestClose">
              <svg class="fmap-icon"><use href="#ic-back" /></svg>
              <span>返回正文</span>
            </button>
          </div>
        </header>

        <p v-if="!buildMode" class="fmap-sr-only" role="status">{{ selectionAnnouncement }}</p>
        <p class="fmap-sr-only" role="status">{{ quickPlaceAnnouncement }}</p>

        <div v-if="!phonePresentation && !buildMode && previewPeriod !== null" class="fmap-preview-ribbon">
          <span>{{ periodMeta[displayPeriod].label }}预览</span>
          <button type="button" @click="previewPeriod = null">回到{{ periodMeta[actualPeriod].label }} · {{ headerTimeLabel }}</button>
        </div>

        <!-- Main Symbiotic Workspace -->
        <div
          class="fmap-workspace"
          :inert="(!mapRevealed && entranceVisible) || (phonePresentation && facilitiesOpen) ? true : undefined"
          :aria-hidden="!mapRevealed && entranceVisible ? true : undefined"
        >
          <!-- Left Full-Island Living Sandbox -->
          <nav v-if="phonePresentation" v-show="!buildMode && !cabinOpen" ref="film" class="chart-film" aria-label="校园区域速达">
            <button v-for="region in campusRegions" :key="region.id" type="button"
              :aria-current="currentPlace?.region.id === region.id ? 'location' : undefined"
              :style="{ '--gem': chartSigns[region.id].style['--gem'] }"
              @click="selectRegion(region, true)">
              <svg class="chart-poster-mark" viewBox="0 0 24 24" fill="currentColor" fill-rule="evenodd" aria-hidden="true">
                <path :d="chartSigns[region.id].path"/>
              </svg>
              <img v-if="regionPicture(region.id)" :src="regionPicture(region.id)?.url" :data-scene-id="campusRegionScenes[region.id]"
                alt="" decoding="async" draggable="false" loading="lazy" @error="onSceneImageError"/>
              <small>{{ regionNumber(region) }}</small>
              <span v-if="currentPlace?.region.id === region.id" class="chart-here">在此</span>
              <strong>{{ region.name }}</strong>
            </button>
          </nav>
          <div
            ref="viewport"
            class="fmap-canvas"
            :class="{
              'is-dragging': dragging,
              'is-emphasizing': !buildMode && !!activeEmphasisRegion,
              'has-selection': !buildMode && isSelectionLocked,
            }"
            tabindex="0"
            :aria-label="buildMode ? '建造占格画布，轻点检视或放置，拖动平移，滚轮缩放' : '校园地图画布，可拖动、滚轮缩放，方向键平移，加减键缩放，0 恢复全图'"
            @wheel.prevent="handleWheel"
            @pointerdown="pointerDown"
            @pointermove="pointerMove"
            @pointerleave="handleCanvasPointerLeave"
            @pointerup="pointerUp"
            @pointercancel="pointerUp"
            @lostpointercapture="pointerUp"
            @click="clearSelectionFromCanvas"
          >
            <PocketSeascape v-if="phonePresentation && !buildLayer?.relief"/>
            <svg v-else-if="!buildLayer?.relief" class="fmap-sea-sandbox" viewBox="0 0 1280 820" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
              <g class="sea-grid-lines" fill="none">
                <path d="M-120 640 Q540 90 1400 180 M-90 685 Q600 135 1390 225" opacity="0.55" />
                <path d="M230 -80 Q590 360 380 900 M990 -80 Q730 390 1080 900" opacity="0.45" />
                <path d="M0 410h1280 M640 0v820" stroke-dasharray="4 7" opacity="0.32" />
              </g>
              <g class="sea-depth-pulse" fill="none">
                <ellipse cx="640" cy="422" rx="465" ry="272" stroke-width="1.2" stroke-dasharray="14 8 3 8" />
                <ellipse cx="640" cy="422" rx="535" ry="318" stroke-width="0.9" opacity="0.55" />
              </g>
              <g class="sea-compass-spin" fill="none">
                <circle cx="640" cy="410" r="336" stroke-width="1.1" opacity="0.68" />
                <circle cx="640" cy="410" r="326" stroke-width="2.4" stroke-dasharray="38 6 2 6 2 28" opacity="0.55" />
                <line
                  v-for="(tick, i) in compassTicks"
                  :key="i"
                  x1="640"
                  y1="74"
                  x2="640"
                  :y2="74 + tick.len"
                  :transform="`rotate(${i * 5} 640 410)`"
                  :stroke-width="tick.sw"
                  :opacity="tick.op"
                />
              </g>
              <g class="sea-compass-counter" fill="none">
                <circle cx="640" cy="410" r="264" stroke-width="1" stroke-dasharray="6 10" opacity="0.5" />
              </g>
            </svg>

            <div class="fmap-canvas-reticles" aria-hidden="true"><i></i><i></i><i></i><i></i></div>
            <div class="fmap-ambient-shade" aria-hidden="true"></div>
            <button v-if="phonePresentation && !buildMode && !cabinOpen" class="chart-scenic" type="button"
              :aria-pressed="scenic" aria-label="纯景模式" @pointerdown.stop @click.stop="scenic = !scenic">
              <PocketChartMark :kind="scenic ? 'hidden' : 'visible'"/>
              {{ scenic ? '显示地标' : '隐藏地标' }}
            </button>

            <div v-if="!mapReady && !entranceVisible" class="fmap-loading-overlay" role="status">
              <template v-if="!loadError">
                <span class="fmap-loader-ring" aria-hidden="true"></span>
                <span>正在展开校园地图…</span>
              </template>
              <template v-else>
                <strong>地图暂时未能展开</strong>
                <button type="button" @click="loadArtwork">重试</button>
              </template>
            </div>

            <CampusMapBoard
              :camera="camera"
              :visible="mapReady"
              :cabin-open="cabinOpen"
              :selected-region="buildMode ? null : selectedRegion"
              :locator-image="buildMode ? null : diorama ? landscape?.locator : blueprint"
              :anchor="currentMapAnchor"
              :target="destinationAnchor"
              :route="flightPath"
              @zoom="zoomAt"
              @reset="resetView"
            >
              <template #default>
                <PocketCoast v-if="phonePresentation && needsSurvey" :uid="uid" />
                <CampusDiorama v-if="!needsSurvey && landscape" :scene="landscape" :phase="buildMode ? buildPeriod : displayPeriod"
                  :resolution="buildLayer?.relief ? (phonePresentation ? 1280 : 1600) : pixelWidth"
                  :overlays="buildLayer?.overlays"
                  :still="!!buildLayer?.relief || reducedMotion || entranceVisible || chartExpanded || !!postcards"
                  @paint="captureMapCanvas" />
                <div
                  class="fmap-paint-layer"
                  :style="phonePresentation && needsSurvey ? { clipPath: `url(#${uid}-coast)` }
                    : oceanMask ? { maskImage: `url(${oceanMask})`, WebkitMaskImage: `url(${oceanMask})` } : undefined"
                >
                  <img
                    v-if="needsSurvey || surveyReady"
                    :key="artworkAttempt"
                    v-show="needsSurvey"
                    ref="artworkImage"
                    class="fmap-island-img"
                    crossorigin="anonymous"
                    fetchpriority="high"
                    :src="campusImageUrl"
                    width="1672"
                    height="941"
                    alt="天海学园校园全景"
                    draggable="false"
                  />
                  <img
                    v-if="!buildMode && !diorama"
                    class="fmap-night-ink"
                    :src="blueprint"
                    width="1672"
                    height="941"
                    alt=""
                    draggable="false"
                  />
                  <template v-if="!buildMode && !diorama">
                    <div class="atlas-evening" aria-hidden="true"></div>
                    <div class="atlas-indigo" aria-hidden="true"></div>
                    <img class="atlas-lights" :src="campusLights" alt="" width="1672" height="941" draggable="false"/>
                  </template>
                  <svg v-if="!buildMode && !diorama" class="fmap-emphasis-svg" viewBox="0 0 1672 941" aria-hidden="true">
                    <defs>
                      <mask :id="`${uid}-emphasis-mask`" maskUnits="userSpaceOnUse" x="0" y="0" width="1672" height="941">
                        <rect width="1672" height="941" fill="white" />
                        <path
                          v-for="(outline, idx) in activeEmphasisRegion?.outlines ?? []"
                          :key="idx"
                          :d="outline"
                          fill="black"
                          fill-rule="nonzero"
                        />
                      </mask>
                    </defs>
                    <rect
                      class="fmap-emphasis-shade"
                      width="1672"
                      height="941"
                      :mask="activeEmphasisRegion ? `url(#${uid}-emphasis-mask)` : undefined"
                    />
                  </svg>
                </div>

                <CampusBuildGridLayer v-if="buildMode" ref="buildLayer" :hud-host="buildHudHost" :session="buildSession" :campus-art="mapCanvas"
                  :viewport="viewport" :reduce="reducedMotion" :phase="buildPeriod" :camera="camera" @session="buildSession = $event" @phase="buildPeriod = $event" />
                <svg v-else class="fmap-vector-svg" :viewBox="'0 0 ' + artwork.width + ' ' + artwork.height" aria-label="校园区域与建筑">
                  <defs>
                    <filter v-if="!phonePresentation" :id="`${uid}-sel-glow`" x="-12%" y="-12%" width="124%" height="124%">
                      <feGaussianBlur in="SourceGraphic" stdDeviation="2.6" result="blur" />
                      <feMerge>
                        <feMergeNode in="blur" />
                        <feMergeNode in="SourceGraphic" />
                      </feMerge>
                    </filter>
                    <filter v-if="!phonePresentation" :id="`${uid}-hover-glow`" x="-10%" y="-10%" width="120%" height="120%">
                      <feGaussianBlur in="SourceGraphic" stdDeviation="1.6" result="blur" />
                      <feMerge>
                        <feMergeNode in="blur" />
                        <feMergeNode in="SourceGraphic" />
                      </feMerge>
                    </filter>
                  </defs>


                  <g>
                    <g
                      v-for="reg in interactiveRegions"
                      :key="reg.id"
                      v-memo="[diorama, selectedMapRegion?.id === reg.id, activeSpotlightId === reg.id]"
                      class="fmap-hit-group"
                      :data-hit-region="reg.id"
                      :class="{
                        'is-selected': selectedMapRegion?.id === reg.id,
                        'is-spotlight': activeSpotlightId === reg.id,
                      }"
                      role="button"
                      tabindex="0"
                      :aria-label="`${reg.name}，${reg.destinations.length}个地点`"
                      :aria-pressed="selectedMapRegion?.id === reg.id"
                      @click.stop="pickBuilding(reg, $event)"
                      @keydown.enter.prevent="selectRegion(reg)"
                      @keydown.space.prevent="selectRegion(reg)"
                      @pointerenter="handleRegionHover(reg.id, $event)"
                      @pointerleave="hoveredId = null"
                      @focus="handleRegionFocus(reg.id, $event)"
                      @blur="focusedRegionId = null"
                    >
                      <path v-for="(d, idx) in outlinesFor(reg)" :key="idx" class="fmap-hit-path" :d="d" fill-rule="nonzero" />
                    </g>
                  </g>

                  <!-- Multi-Layer SVG Selection & Hover Guidance -->
                  <g v-if="activeEmphasisRegion" class="fmap-svg-selection" aria-hidden="true">
                    <g
                      :key="`${activeEmphasisRegion.id}-${isSelectionLocked ? 'lock' : 'hover'}`"
                      class="fmap-svg-selection-inner"
                      :class="isSelectionLocked ? 'is-selected-lock' : 'is-hover-only'"
                    >
                      <template v-for="(d, idx) in emphasisOutlines" :key="idx">
                        <path
                          v-if="!phonePresentation"
                          class="fmap-sel-glow"
                          :d="d"
                          :filter="`url(#${uid}-${isSelectionLocked ? 'sel-glow' : 'hover-glow'})`"
                        />
                        <path class="fmap-sel-rim" :d="d" />
                        <path v-if="isSelectionLocked" class="fmap-sel-dash" :d="d" />
                      </template>

                      <template v-if="selectedMapRegion && selectionBracketGeom">
                        <g :key="`frame-${selectedMapRegion.id}-${selectionPulse}`" class="fmap-sel-frame">
                          <path class="fmap-sel-bracket-shadow" :d="selectionBracketGeom.bracketPath" />
                          <path class="fmap-sel-bracket" :d="selectionBracketGeom.bracketPath" />
                          <path class="fmap-sel-bracket-accent" :d="selectionBracketGeom.accentPath" />
                          <rect
                            class="fmap-sel-ruby"
                            :x="selectionBracketGeom.rubyX"
                            :y="selectionBracketGeom.rubyY"
                            width="6"
                            height="6"
                          />
                          <g v-if="!phonePresentation" class="fmap-sel-tag" :transform="`translate(${selectionBracketGeom.tagX} ${selectionBracketGeom.tagY})`">
                            <polygon class="fmap-sel-tag-bg" points="0,4 4,0 56,0 52,14 0,14" />
                            <text class="fmap-sel-tag-text" x="7" y="10.5">SEC-{{ regionNumber(selectedMapRegion) }}</text>
                          </g>
                        </g>
                        <g
                          :key="`lock-${selectedMapRegion.id}-${selectionPulse}`"
                          class="fmap-sel-lock"
                          :transform="'translate(' + ((phonePresentation || diorama) && destinationAnchor ? destinationAnchor : selectedMapRegion.anchor).join(' ') + ')scale(' + mapUnit + ')'"
                        >
                          <circle class="fmap-sel-lock-pulse" r="24" />
                          <circle class="fmap-sel-lock-ring" r="24" />
                          <path class="fmap-sel-lock-cross" d="M0 -13v5 M0 8v5 M-13 0h5 M8 0h5" />
                          <path class="fmap-sel-lock-core" d="M0 -5 L5 0 L0 5 L-5 0 Z" />
                        </g>
                      </template>
                    </g>
                  </g>

                  <g v-if="flightPath" :key="flightPath + selectionPulse" class="island-course" aria-hidden="true" fill="none">
                    <path :d="flightPath" stroke="#082a87" :stroke-width="7*mapUnit" opacity=".8"/>
                    <path :d="flightPath" stroke="#fff9c8" :stroke-dasharray="(12*mapUnit)+' '+(7*mapUnit)" :stroke-width="3*mapUnit"/>
                    <g v-if="!reducedMotion" class="island-glider">
                      <path d="M22 0-18-14-8 0-18 14Z" stroke="#0a2478" stroke-width="2" fill="#fff" />
                      <path d="M22 0-8 0-18 14Z" fill="#59eaff"/>
                      <animateMotion :path="flightPath" dur=".82s" rotate="auto" fill="freeze" />
                    </g>
                    <circle v-if="destinationAnchor" :cx="destinationAnchor[0]" :cy="destinationAnchor[1]" :r="9*mapUnit" fill="#ffe445" stroke="#081b68" :stroke-width="3*mapUnit"/>
                  </g>
                  <g
                    v-if="currentMapAnchor"
                    class="fmap-here-beacon"
                    :transform="`translate(${currentMapAnchor[0]} ${currentMapAnchor[1]}) scale(${mapUnit})`"
                    aria-hidden="true"
                  >
                    <circle class="fmap-here-wave" r="22" />
                    <circle class="fmap-here-wave is-two" r="22" />
                    <circle class="fmap-here-core" r="7.5" />
                  </g>
                </svg>

                <!-- Holographic Floating Glass Signposts -->
                <div v-if="!buildMode || buildLayer?.districts" class="fmap-pins-layer">
                  <button
                    v-for="reg in campusRegions"
                    :key="reg.id"
                    v-memo="[
                      currentPlace?.region.id === reg.id, showFollowPods && followedRegionIds.has(reg.id),
                      phonePresentation, diorama, buildMode, chartPins[reg.id], pinEdges[reg.id],
                      selectedMapRegion?.id === reg.id, activeSpotlightId === reg.id, regionCountMap[reg.id],
                    ]"
                    type="button"
                    class="fmap-pin"
                    :aria-label="reg.name + '，' + (regionCountMap[reg.id] ?? 0) + '人'"
                    :aria-current="currentPlace?.region.id === reg.id ? 'location' : undefined"
                    :class="{
                      'is-current': currentPlace?.region.id === reg.id,
                      'has-follow-pod': !buildMode && showFollowPods && followedRegionIds.has(reg.id) && reg.anchor[1] >= 130,
                      'is-selected': !buildMode && selectedMapRegion?.id === reg.id,
                      'is-spotlight': !buildMode && activeSpotlightId === reg.id,
                    }"
                    :style="[phonePresentation ? chartPins[reg.id].style : anchorStyle(reg), pinEdges[reg.id]]"
                    @pointerenter="!buildMode && handleRegionHover(reg.id, $event)"
                    @pointerleave="hoveredId = null"
                    @click.stop="buildMode ? buildLayer?.focusRegion(reg.id) : selectRegion(reg, $event.detail !== 0)"
                  >
                    <i v-if="phonePresentation" class="chart-lead" aria-hidden="true"></i>
                    <span class="fmap-pin-inner">
                      <span v-if="phonePresentation" class="chart-station">
                        <svg viewBox="0 0 24 24" fill="currentColor" fill-rule="evenodd" aria-hidden="true">
                          <path :d="chartSigns[reg.id].path"/>
                        </svg>
                        <b>{{ chartSigns[reg.id].label }}</b>
                      </span>
                      <span class="fmap-pin-code">{{ regionNumber(reg) }}</span>
                      <span class="fmap-pin-label">{{ reg.name }}</span>
                      <span v-if="regionCountMap[reg.id] > 0" class="fmap-pin-count">{{ regionCountMap[reg.id] }}人</span>
                    </span>
                    <i v-if="!phonePresentation" class="fmap-pin-diamond" aria-hidden="true"></i>
                  </button>
                </div>

                <!-- Dedicated Individual Followed-Person Floating Pods -->
                <div v-if="phonePresentation && !buildMode && showFollowPods && !cabinOpen" class="fmap-follow-markers-layer" aria-label="关注人物的活动区域">
                  <button v-for="group in followedGroups" :key="group.region.id" type="button" class="chart-person-pin"
                    :style="[chartPins[group.region.id].style,pinEdges[group.region.id]]"
                    :aria-label="group.region.name + '，关注 ' + group.people.length + ' 人'"
                    @pointerdown.stop @click.stop="group.people.length === 1 ? locatePerson(group.people[0].person.name) : openFollowGroup(group.region.id)">
                    <CampusPersonAvatar :person="group.people[0].person"/>
                    <b v-if="group.people.length > 1">{{ group.people.length }}</b>
                  </button>
                </div>
                <div v-else-if="!phonePresentation && !buildMode && showFollowPods" class="fmap-follow-markers-layer" aria-label="关注人物的活动区域">
                  <div
                    v-for="group in followedGroups"
                    :key="group.region.id"
                    role="group"
                    class="fmap-follow-pod"
                    :class="{
                      'is-below': group.region.anchor[1] < 130,
                      'is-spotlight': activeSpotlightId === group.region.id,
                    }"
                    :style="anchorStyle(group.region)"
                    :aria-label="`${group.region.name}关注的${group.people.length}人`"
                    @pointerenter="handleRegionHover(group.region.id, $event)"
                    @pointerleave="hoveredId = null"
                    @pointerdown.stop
                    @click.stop
                  >
                    <div class="fmap-follow-pod-body">
                      <button
                        v-for="entry in group.people.slice(0, followPodVisibleLimit)"
                        :key="entry.person.name"
                        type="button"
                        class="fmap-follow-pod-person"
                        :class="{ 'is-spotlight-person': spotlightPersonName === entry.person.name }"
                        :title="`${entry.person.name} · ${entry.placeName}`"
                        :aria-label="`定位关注人物：${entry.person.name}`"
                        @click="locatePerson(entry.person.name)"
                      >
                        <CampusPersonAvatar :person="entry.person" />
                      </button>
                    </div>
                    <button
                      v-if="group.people.length > 1"
                      type="button"
                      class="fmap-follow-pod-badge"
                      :title="`在右侧舱查看${group.region.name}的 ${group.people.length} 位关注人物`"
                      @click="openFollowGroup(group.region.id)"
                    >
                      {{
                        group.people.length > followPodVisibleLimit
                          ? `+${group.people.length - followPodVisibleLimit}`
                          : group.people.length
                      }}
                    </button>
                    <span v-else class="fmap-follow-pod-badge" aria-hidden="true">
                      <svg class="fmap-icon"><use href="#ic-heart-solid" /></svg>
                    </span>
                  </div>
                </div>
              </template>
              <template #facilities>

                <div
                  v-if="!buildMode && !phonePresentation"
                  class="fmap-fac-dock"
                  :class="{ 'is-collapsed': !facilitiesOpen }"
                  @pointerdown.stop
                  @click.stop
                >
                  <button
                    type="button"
                    class="fmap-fac-toggle"
                    aria-label="学园设施快捷坞"
                    :aria-expanded="facilitiesOpen"
                    @click="facilitiesOpen = !facilitiesOpen"
                  >
                    <i aria-hidden="true"></i>
                    <span>学园设施</span>
                    <svg class="fmap-icon"><use href="#ic-chevron-d" /></svg>
                  </button>
                  <div class="fmap-fac-row">
                    <div
                      v-for="fac in facilityItems"
                      :key="fac.id"
                      class="fmap-fac-item"
                      :data-fac="fac.id"
                      :style="{ '--fac-accent': fac.accent }"
                    >
                      <button type="button" class="fmap-fac-main" @click="fac.open()">
                        <svg class="atlas-stub" viewBox="0 0 174 64" preserveAspectRatio="none" aria-hidden="true">
                          <path d="M5 6 174 1 164 62 0 64Z" fill="#061657"/>
                          <path d="M7 3 174 0 164 55 1 60Z" fill="var(--fac-accent)"/>
                          <path d="M9 7 126 2 89 55 0 60Z" fill="var(--counter)"/>
                          <path d="M1 59 78 53 24 63Z" fill="#fff"/>
                        </svg>
                        <span class="fmap-fac-art" aria-hidden="true">
                          <img :src="fac.artwork" alt="" draggable="false" />
                        </span>
                        <span class="fmap-fac-copy">
                          <span class="fmap-fac-kicker">
                            <svg class="fmap-icon"><use :href="`#${fac.icon}`" /></svg>
                          </span>
                          <strong>{{ fac.name }}</strong>
                        </span>
                      </button>
                      <button
                        type="button"
                        class="fmap-fac-locate"
                        :title="`在地图上定位${fac.name}所在建筑`"
                        :aria-label="`在地图上定位${fac.name}`"
                        @click="locateFacilityBuilding(fac.locationId)"
                      >
                        <svg class="fmap-icon"><use href="#ic-target" /></svg>
                      </button>
                    </div>
                  </div>
                </div>
              </template>
              <template #popover="{ placement }">
                <!-- Astrolabe-Craft Frosted Glass Popover (Active when Right Cabin is Collapsed) -->
                <div
                  v-if="!phonePresentation && !buildMode && !cabinOpen && selectedRegion"
                  class="fmap-glass-popover"
                  :style="placement"
                  @pointerdown.stop
                  @wheel.stop
                  @click.stop
                >
                  <div class="fmap-glass-surface">
                    <div class="fmap-glass-hero">
                      <img
                        v-if="selectedPicture"
                        :src="selectedPicture.url"
                        :data-scene-id="selectedPicture.id"
                        alt=""
                        @error="onSceneImageError"
                      />
                      <button type="button" class="fmap-glass-close" aria-label="关闭速览" @click="clearSelection">
                        <svg class="fmap-icon"><use href="#ic-close" /></svg>
                      </button>
                      <div class="fmap-glass-head">
                        <small>{{ regionNumber(selectedRegion) }} · {{ selectedRegion.name }}</small>
                        <h3>{{ activeDetailTitle }}</h3>
                      </div>
                    </div>
                    <div class="fmap-glass-body">
                      <div class="fmap-glass-rooms">
                        <button
                          v-for="room in regionLocations"
                          :key="room.id"
                          type="button"
                          class="fmap-glass-room"
                          :class="{ 'is-active': selectedId === room.id && !selectedUnmappedPlace }"
                          @click="pickRoom(room.id)"
                        >
                          {{ room.name }}
                        </button>
                        <button
                          v-for="uGroup in regionUnmappedGroups"
                          :key="uGroup.place"
                          type="button"
                          class="fmap-glass-room"
                          :class="{ 'is-active': selectedUnmappedPlace === uGroup.place }"
                          @click="pickUnmappedRoom(uGroup.place)"
                        >
                          {{ uGroup.place }}
                        </button>
                      </div>
                      <p class="fmap-glass-desc">{{ activeDetailPurpose }}</p>
                      <div class="fmap-glass-people">
                        <button
                          v-for="item in popoverPeople"
                          :key="item.person.name"
                          type="button"
                          class="fmap-glass-person"
                          :class="{ 'is-picked': pickedPersonName === item.person.name }"
                          @click="togglePickPerson(item.person.name)"
                        >
                          <span><CampusPersonAvatar :person="item.person" /></span>
                          {{ item.person.name }}
                        </button>
                      </div>
                    </div>
                    <div class="fmap-glass-foot">
                      <button type="button" class="fmap-glass-expand" @click="expandToCabin">详细档案</button>
                      <button
                        type="button"
                        class="fmap-depart-btn"
                        style="height: 36px; font-size: 12px"
                        :disabled="!canDepart"
                        @click="confirmDepart()"
                      >
                        <svg class="fmap-icon"><use href="#ic-send" /></svg>
                        <span>立即前往</span>
                      </button>
                    </div>
                  </div>
                </div>
              </template>
            </CampusMapBoard>
            <div v-if="!phonePresentation && !buildMode" class="fmap-scenery-tools" @pointerdown.stop @click.stop>
              <button class="fmap-scenery-switch" type="button" :aria-pressed="scenic" @click="scenic = !scenic">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
                  <path d="M2 12Q12 -3 22 12Q12 27 2 12Z"/><circle cx="12" cy="12" r="3"/>
                  <path v-if="scenic" d="M2 2 22 22" />
                </svg>
                {{ scenic ? '显示地标' : '隐藏地标' }}
              </button>
              <button v-if="!cabinOpen" class="fmap-scenery-switch" type="button"
                @click="diorama = !diorama">{{ diorama ? '切回原图' : '像素校园' }}</button>
            </div>
          </div>

          <!-- Right Shittim Precision Chamfered Cabin -->
          <CampusMapCabin
            v-show="!buildMode"
            :id="cabinId"
            ref="cabin"
            :open="cabinOpen"
            :contents="cabinContents && (mapCovered || !entranceVisible)"
            :tab="cabinTab"
            :people-count="peopleCount"
            :handheld="phonePresentation"
            :expanded="chartExpanded"
            @expand="chartExpanded = !chartExpanded"
            @toggle="toggleCabin"
            @tab="switchTab"
            @leave="clearCardSpotlight"
          >
            <template v-if="phonePresentation && cabinTab === 'places' && selectedRegion" #detail>
              <div class="fmap-detail-bar">
                <button type="button" class="fmap-back-chip" @click="returnToList">
                  <svg class="fmap-icon"><use href="#ic-back"/></svg>{{ regionBackLabel }}
                </button>
                <button v-if="activeLocation && !selectedUnmappedPlace" type="button" class="fmap-save-btn"
                  :class="{ 'is-saved': selectedIsQuickPlace }" :aria-pressed="selectedIsQuickPlace" @click="toggleSelectedQuickPlace">
                  <svg class="fmap-icon"><use :href="selectedIsQuickPlace ? '#ic-bookmark-solid' : '#ic-bookmark'"/></svg>
                  {{ selectedIsQuickPlace ? '已收藏' : '收藏地点' }}
                </button>
              </div>
            </template>
            <template #filters>
              <!-- Filter Deck (Hidden in Region Detail View) -->
              <div v-if="!(cabinTab === 'places' && selectedRegion)" class="fmap-filter-deck">
                <div class="fmap-search-shell">
                  <div class="fmap-search-inner">
                    <svg class="fmap-icon"><use href="#ic-search" /></svg>
                    <input
                      v-model="query"
                      type="search"
                      :placeholder="
                        cabinTab === 'places'
                          ? (placeFilter === '特别关注' ? '查找关注的人或地点' : '查找区域、教室或设施')
                          : '查找姓名、归属或所在地点'
                      "
                      :aria-label="cabinTab === 'places' ? '查找地点' : '查找人物'"
                    />
                    <button v-if="query" type="button" class="fmap-search-clear" aria-label="清空搜索" @click="query = ''">
                      <svg class="fmap-icon"><use href="#ic-close" /></svg>
                    </button>
                  </div>
                </div>

                <div v-if="cabinTab === 'places'" class="fmap-chips-row">
                  <button
                    type="button"
                    class="fmap-chip"
                    :class="{ 'is-active': placeFilter === '全部' }"
                    @click="setPlaceFilter('全部')"
                  >
                    全部
                  </button>
                  <button
                    type="button"
                    class="fmap-chip is-special"
                    :class="{ 'is-active': placeFilter === '特别关注' }"
                    @click="setPlaceFilter('特别关注')"
                  >
                    <svg class="fmap-icon"><use href="#ic-heart-solid" /></svg>
                    关注 {{ followedPeople.length }}
                  </button>
                  <button
                    type="button"
                    class="fmap-chip is-special"
                    :class="{ 'is-active': placeFilter === '常用收藏' }"
                    @click="setPlaceFilter('常用收藏')"
                  >
                    <svg class="fmap-icon"><use href="#ic-bookmark-solid" /></svg>
                    收藏 {{ quickLocations.length }}
                  </button>
                  <button
                    v-for="cat in campusCategories"
                    :key="cat"
                    type="button"
                    class="fmap-chip"
                    :class="{ 'is-active': placeFilter === cat }"
                    @click="setPlaceFilter(cat)"
                  >
                    {{ cat }}
                  </button>
                </div>

                <div v-else class="fmap-chips-row">
                  <button
                    type="button"
                    class="fmap-chip"
                    :class="{ 'is-active': peopleFilter === 'all' }"
                    @click="peopleFilter = 'all'"
                  >
                    全校 {{ campusCharacterHabits.length }}
                  </button>
                  <button
                    type="button"
                    class="fmap-chip is-special"
                    :class="{ 'is-active': peopleFilter === 'followed' }"
                    @click="peopleFilter = 'followed'"
                  >
                    <svg class="fmap-icon"><use href="#ic-heart-solid" /></svg>
                    关注 {{ followedNames.length }}
                  </button>
                  <button
                    type="button"
                    class="fmap-chip"
                    :class="{ 'is-active': peopleFilter === 'resident' }"
                    @click="peopleFilter = 'resident'"
                  >
                    常驻人物
                  </button>
                </div>
              </div>
            </template>
            <template #default>
              <!-- 1. Region & Room Detail View -->
              <template v-if="cabinTab === 'places' && selectedRegion">
                <div v-if="!phonePresentation" class="fmap-detail-bar">
                  <button type="button" class="fmap-back-chip" @click="returnToList">
                    <svg class="fmap-icon"><use href="#ic-back" /></svg>
                    <span>{{ regionBackLabel }}</span>
                  </button>
                  <button
                    v-if="activeLocation && !selectedUnmappedPlace"
                    type="button"
                    class="fmap-save-btn"
                    :class="{ 'is-saved': selectedIsQuickPlace }"
                    @click="toggleSelectedQuickPlace"
                  >
                    <svg class="fmap-icon"><use :href="selectedIsQuickPlace ? '#ic-bookmark-solid' : '#ic-bookmark'" /></svg>
                    <span>{{ selectedIsQuickPlace ? '已收藏' : '收藏地点' }}</span>
                  </button>
                </div>

                <div class="fmap-detail-hero">
                  <div class="fmap-detail-hero-inner">
                    <img
                      v-if="selectedPicture"
                      :key="selectedPicture.id"
                      :src="selectedPicture.url"
                      :data-scene-id="selectedPicture.id"
                      :alt="selectedPicture.caption"
                      @error="onSceneImageError"
                    />
                    <div class="fmap-detail-title">
                      <span class="fmap-detail-code">{{ regionNumber(selectedRegion) }}</span>
                      <div>
                        <small>{{ activeDetailTitle === selectedRegion.name ? selectedRegion.category : selectedRegion.name }}</small>
                        <h3>{{ activeDetailTitle }}</h3>
                      </div>
                    </div>
                  </div>
                  <button v-if="selectedPicture" ref="albumTrigger" type="button" class="atlas-enlarge"
                    :aria-label="'查看' + selectedPicture.caption + '实景'" @click="openPostcards">
                    <span v-if="phonePresentation">实景</span>
                    <svg viewBox="0 0 24 24" class="fmap-icon" aria-hidden="true">
                      <path d="M3 9V3H9M15 3H21V9M21 15V21H15M9 21H3V15"/>
                    </svg>
                  </button>
                </div>

                <div class="fmap-sec-title">
                  地点与设施
                  <span>共 {{ regionLocations.length + regionUnmappedGroups.length }} 处</span>
                </div>
                <div class="fmap-room-pills">
                  <button
                    v-for="room in regionLocations"
                    :key="room.id"
                    type="button"
                    class="fmap-room-pill"
                    :class="{ 'is-active': activeLocation?.id === room.id && !selectedUnmappedPlace }"
                    :aria-pressed="activeLocation?.id === room.id && !selectedUnmappedPlace"
                    @click="pickRoom(room.id)"
                  >
                    <b>{{ String(room.id).padStart(2, '0') }}</b
                    >{{ room.name }}
                  </button>
                  <button
                    v-for="uGroup in regionUnmappedGroups"
                    :key="uGroup.place"
                    type="button"
                    class="fmap-room-pill"
                    :class="{ 'is-active': selectedUnmappedPlace === uGroup.place }"
                    :aria-pressed="selectedUnmappedPlace === uGroup.place"
                    @click="pickUnmappedRoom(uGroup.place)"
                  >
                    <b>室</b>{{ uGroup.place }}
                  </button>
                </div>

                <details v-if="phonePresentation && activeDetailAppearance" class="chart-lore">
                  <summary>
                    <svg class="fmap-icon"><use href="#ic-map"/></svg>地点介绍
                    <svg class="fmap-icon"><use href="#ic-chevron-d"/></svg>
                  </summary>
                  <p>{{ activeDetailAppearance }}</p>
                </details>
                <div v-else-if="!phonePresentation" class="fmap-lore-plate">{{ activeDetailAppearance }}</div>

                <div class="fmap-sec-title">
                  在场人物 ({{ exactHereRoster.length }})
                  <span>{{ periodMeta[displayPeriod].label }}时段</span>
                </div>
                <div class="fmap-roster">
                  <template v-if="exactHereRoster.length">
                    <div
                      v-for="(entry, idx) in exactHereRoster"
                      :key="entry.person.name"
                      class="fmap-char-card"
                      :class="{ 'is-picked': pickedPersonName === entry.person.name }"
                      :style="{ '--idx': Math.min(idx, 8) }"
                    >
                      <span class="fmap-char-av"><CampusPersonAvatar :person="entry.person" /></span>
                      <div class="fmap-char-copy">
                        <strong>
                          {{ entry.person.name }}
                        </strong>
                        <small>{{ entry.person.affiliation }} · {{ entry.visit.note || entry.visit.place }}</small>
                      </div>
                      <button
                        type="button"
                        class="fmap-follow-btn"
                        :class="{ 'is-followed': isFollowing(entry.person.name) }"
                        :title="isFollowing(entry.person.name) ? '取消特别关注' : '设为特别关注'"
                        @click="toggleFollowPerson(entry.person.name)"
                      >
                        <svg class="fmap-icon">
                          <use :href="isFollowing(entry.person.name) ? '#ic-heart-solid' : '#ic-heart'" />
                        </svg>
                      </button>
                      <button type="button" class="fmap-act-chip" @click="togglePickPerson(entry.person.name)">
                        {{ pickedPersonName === entry.person.name ? '已约见' : '约见' }}
                      </button>
                    </div>
                  </template>
                  <p v-else style="margin: 2px 0 6px; font-size: 12px; color: var(--sub)">
                    这个时段可以自由探索。
                  </p>
                </div>

                <template v-if="nearbyRegionRoster.length">
                  <div class="fmap-sec-title">
                    附近人物 ({{ nearbyRegionRoster.length }})
                    <span>{{ selectedRegion.name }}其他房间</span>
                  </div>
                  <div class="fmap-roster">
                    <div
                      v-for="(entry, idx) in nearbyRegionRoster.slice(0, nearbyLimit)"
                      :key="entry.person.name"
                      class="fmap-char-card"
                      :class="{ 'is-picked': pickedPersonName === entry.person.name }"
                      :style="{ '--idx': Math.min(idx, 8) }"
                    >
                      <span class="fmap-char-av"><CampusPersonAvatar :person="entry.person" /></span>
                      <div class="fmap-char-copy">
                        <strong>
                          {{ entry.person.name }}
                          <i class="fmap-char-tag">{{ entry.visit.place }}</i>
                        </strong>
                        <small>{{ entry.person.affiliation }} · {{ entry.visit.note || entry.visit.place }}</small>
                      </div>
                      <button
                        type="button"
                        class="fmap-follow-btn"
                        :class="{ 'is-followed': isFollowing(entry.person.name) }"
                        :title="isFollowing(entry.person.name) ? '取消特别关注' : '设为特别关注'"
                        @click="toggleFollowPerson(entry.person.name)"
                      >
                        <svg class="fmap-icon">
                          <use :href="isFollowing(entry.person.name) ? '#ic-heart-solid' : '#ic-heart'" />
                        </svg>
                      </button>
                      <button type="button" class="fmap-act-chip" @click="togglePickPerson(entry.person.name)">
                        {{ pickedPersonName === entry.person.name ? '已约见' : '约见' }}
                      </button>
                    </div>
                    <button v-if="nearbyRegionRoster.length > nearbyLimit" type="button" class="atlas-more"
                      @click="nearbyLimit += 10">更多附近人物 · {{ nearbyLimit }} / {{ nearbyRegionRoster.length }}</button>
                  </div>
                </template>
              </template>
              <template v-else-if="cabinTab === 'people'">
                <div v-if="filteredPeopleList.length" class="fmap-roster">
                  <div
                    v-for="(item, idx) in filteredPeopleList.slice(0, rosterLimit)"
                    :key="item.person.name"
                    class="fmap-char-card"
                    :style="{ '--idx': Math.min(idx, 10) }"
                  >
                    <span class="fmap-char-av"><CampusPersonAvatar :person="item.person" /></span>
                    <div class="fmap-char-copy">
                      <strong>
                        {{ item.person.name }}
                        <i class="fmap-char-tag is-here">{{ item.visit.place }}</i>
                      </strong>
                      <small>{{ item.person.affiliation }} · {{ item.visit.note || '日常活动' }}</small>
                    </div>
                    <button
                      type="button"
                      class="fmap-follow-btn"
                      :class="{ 'is-followed': isFollowing(item.person.name) }"
                      :title="isFollowing(item.person.name) ? '取消特别关注' : '设为特别关注'"
                      @click="toggleFollowPerson(item.person.name)"
                    >
                      <svg class="fmap-icon">
                        <use :href="isFollowing(item.person.name) ? '#ic-heart-solid' : '#ic-heart'" />
                      </svg>
                    </button>
                    <button type="button" class="fmap-act-chip" :aria-label="'定位' + item.person.name" @click="locatePerson(item.person.name)">定位</button>
                  </div>
                  <button v-if="filteredPeopleList.length > rosterLimit" type="button" class="atlas-more" @click="rosterLimit += 24">
                    更多人物 · {{ rosterLimit }} / {{ filteredPeopleList.length }}
                  </button>
                </div>
                <div v-else-if="phonePresentation" class="chart-blank">
                  <PocketChartMark kind="people"/>
                  <strong>{{ peopleFilter === 'followed' && !followedNames.length ? '还没有关注人物' : '未找到匹配的人物' }}</strong>
                  <button type="button" @click="peopleFilter = 'all'; query = ''">查看全校</button>
                </div>
                <p v-else style="padding: 24px 8px; text-align: center; font-size: 12.5px; color: var(--sub)">
                  没有匹配的角色记录，试试切换筛选条件。
                </p>
              </template>

              <!-- 3. Person-First Followed Presence Cards -->
              <template v-else-if="placeFilter === '特别关注'">
                <div v-if="phonePresentation" class="chart-tracking">
                  <button type="button" :aria-pressed="showFollowPods" @click="showFollowPods = !showFollowPods">
                    <span class="chart-switch" aria-hidden="true"></span>地图标记
                  </button>
                  <button v-if="followFilterRegion" type="button" @click="followFilterRegion = null">查看全部关注</button>
                  <button v-else type="button" @click="peopleFilter = 'all'; queries.people = ''; openPeopleRadar()">管理关注</button>
                </div>
                <div v-else class="fmap-mode-banner">
                  <span v-if="followFilterRegionName">
                    {{ followFilterRegionName }} · 关注在场 {{ filteredFollowedCards.length }} 人
                  </span>
                  <span v-else>
                    {{ periodMeta[displayPeriod].label }}时段 · 特别关注在场 {{ filteredFollowedCards.length }} 人
                  </span>
                  <button v-if="followFilterRegion" type="button" @click="followFilterRegion = null">查看全部关注</button>
                  <button v-else type="button" @click="openPeopleRadar">管理关注人物</button>
                </div>

                <div v-if="filteredFollowedCards.length" class="fmap-follow-grid">
                  <div
                    v-for="(entry, idx) in filteredFollowedCards"
                    :key="entry.person.name"
                    class="fmap-follow-card"
                    :style="{ '--idx': idx }"
                    @pointerenter="setCardSpotlight(entry.region.id, entry.person.name)"
                  >
                    <div class="fmap-follow-surface">
                      <div v-if="followedCardPicture(entry)" class="fmap-follow-scene-bg">
                        <img
                          :src="followedCardPicture(entry)?.url"
                          :data-scene-id="followedCardPicture(entry)?.id"
                          alt=""
                          loading="lazy"
                          decoding="async"
                          @error="onSceneImageError"
                        />
                      </div>
                      <button type="button" class="fmap-follow-main" @click="locatePerson(entry.person.name)">
                        <div class="fmap-follow-portrait-wrap">
                          <div class="fmap-follow-portrait">
                            <CampusPersonAvatar :person="entry.person" />
                          </div>
                          <span class="fmap-follow-heart-dot" aria-hidden="true">
                            <svg class="fmap-icon"><use href="#ic-heart-solid" /></svg>
                          </span>
                        </div>
                        <div class="fmap-follow-info">
                          <div class="fmap-follow-name-row">
                            <strong>{{ entry.person.name }}</strong>
                            <span class="fmap-follow-affil">{{ entry.person.affiliation }}</span>
                          </div>
                          <span class="fmap-follow-place-pill">
                            <svg class="fmap-icon"><use href="#ic-pin" /></svg>
                            <span>
                              {{
                                entry.region.name !== entry.placeName
                                  ? `${entry.region.name} · ${entry.placeName}`
                                  : entry.placeName
                              }}
                            </span>
                          </span>
                          <span class="fmap-follow-note">{{ entry.visit.note || '正在此处活动' }}</span>
                        </div>
                      </button>
                      <div class="fmap-follow-side">
                        <button
                          type="button"
                          class="fmap-unfollow-mini"
                          title="取消特别关注" :aria-label="'取消关注' + entry.person.name"
                          @click="unfollowPerson(entry.person.name)"
                        >
                          <svg class="fmap-icon"><use href="#ic-heart-solid" /></svg>
                        </button>
                        <button type="button" class="fmap-meet-btn" @click="locatePerson(entry.person.name)">
                          <svg class="fmap-icon"><use href="#ic-target" /></svg>
                          <span>去见她</span>
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
                <div v-else-if="phonePresentation" class="chart-blank">
                  <PocketChartMark kind="follow"/>
                  <strong>{{ followedNames.length ? '此处暂无关注人物' : '还没有关注人物' }}</strong>
                  <button type="button" @click="peopleFilter = 'all'; queries.people = ''; openPeopleRadar()">去寻人</button>
                </div>
                <p v-else style="padding: 24px 8px; text-align: center; font-size: 12.5px; color: var(--sub)">
                  当前没有符合条件的特别关注人物，可在「全校寻人」或地点详情中点击爱心添加关注。
                </p>
              </template>

              <!-- 4. Saved Places Scene Bookmark Cards -->
              <template v-else-if="placeFilter === '常用收藏'">
                <div v-if="!phonePresentation" class="fmap-mode-banner is-bookmark">
                  <span>常用收藏 · 共 {{ filteredSavedLocations.length }} 处快捷地点</span>
                  <button type="button" @click="resetToAllPlaces">返回12区总览</button>
                </div>

                <div v-if="filteredSavedLocations.length" class="fmap-saved-grid">
                  <div
                    v-for="({ loc, meta, picture }, idx) in filteredSavedLocations"
                    :key="loc.id"
                    class="fmap-saved-card"
                    :style="{ '--idx': idx }"
                    @pointerenter="setCardSpotlight(loc.region.id, null)"
                  >
                    <div class="fmap-saved-surface">
                      <button type="button" class="fmap-saved-main" @click="openSavedLocation(loc)">
                        <div class="fmap-saved-thumb">
                          <img
                            v-if="picture"
                            :src="picture.url"
                            :data-scene-id="picture.id"
                            :alt="loc.name"
                            loading="lazy"
                            decoding="async"
                            @error="onSceneImageError"
                          />
                          <span class="fmap-saved-code">{{ String(loc.id).padStart(2, '0') }}</span>
                        </div>
                        <div class="fmap-saved-copy">
                          <span class="fmap-saved-kicker">{{ loc.region.name }} · {{ loc.landmark.category }}</span>
                          <strong>{{ loc.name }}</strong>
                          <div class="fmap-saved-presence">
                            <span v-if="meta.avatars.length" class="fmap-saved-avs">
                              <span v-for="entry in meta.avatars" :key="entry.person.name" class="fmap-saved-av">
                                <CampusPersonAvatar :person="entry.person" />
                              </span>
                            </span>
                            <small>{{ meta.copy }}</small>
                          </div>
                        </div>
                      </button>
                      <div class="fmap-saved-actions">
                        <button
                          type="button"
                          class="fmap-saved-remove"
                          title="取消收藏该地点"
                          @click="removeQuickPlace(loc.id)"
                        >
                          <svg class="fmap-icon"><use href="#ic-bookmark-solid" /></svg>
                        </button>
                        <button type="button" class="fmap-meet-btn" @click="departToLocation(loc.id)">
                          <svg class="fmap-icon"><use href="#ic-send" /></svg>
                          <span>前往</span>
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
                <div v-else-if="phonePresentation" class="chart-blank">
                  <PocketChartMark kind="places"/>
                  <strong>{{ quickLocations.length ? '没有匹配的收藏' : '还没有收藏地点' }}</strong>
                  <button type="button" @click="resetToAllPlaces">浏览区域</button>
                </div>
                <p v-else style="padding: 24px 8px; text-align: center; font-size: 12.5px; color: var(--sub)">
                  尚未收藏常用地点，可在任意地点详情右上角点击「收藏快捷地点」。
                </p>
              </template>

              <!-- 5. Default 2-Column Full-Bleed Poster Cards -->
              <div v-else-if="filteredRegions.length" class="fmap-poster-grid">
                <button
                  v-for="(reg, idx) in filteredRegions"
                  :key="reg.id"
                  type="button"
                  class="fmap-poster-card"
                  :class="{ 'is-current': currentPlace?.region.id === reg.id }"
                  :style="{ '--idx': idx, '--gem': chartSigns[reg.id].style['--gem'] }"
                  @pointerenter="setCardSpotlight(reg.id, null)"
                  @click="selectRegion(reg, phonePresentation)"
                >
                  <div class="fmap-poster-surface">
                    <svg v-if="phonePresentation" class="chart-poster-mark" viewBox="0 0 24 24" fill="currentColor" fill-rule="evenodd" aria-hidden="true">
                      <path :d="chartSigns[reg.id].path"/>
                    </svg>
                    <img
                      v-if="regionPicture(reg.id)"
                      :src="regionPicture(reg.id)?.url"
                      :data-scene-id="campusRegionScenes[reg.id]"
                      :alt="reg.name"
                      loading="lazy"
                      decoding="async"
                      @error="onSceneImageError"
                    />
                    <svg v-if="!phonePresentation" class="atlas-edge" viewBox="0 0 178 112" preserveAspectRatio="none" aria-hidden="true">
                      <path d="M0 79 178 69V112H0Z" fill="#09194f" opacity=".96"/>
                      <path d="M0 77 128 69 0 83ZM94 111 178 100V112Z" fill="#0d4ed7"/>
                      <path d="M0 0H47L26 31 0 35Z" fill="var(--poster)"/>
                      <path d="M0 38 46 29 27 35ZM168 78 178 69V86L159 101Z" fill="#60f5ff"/>
                    </svg>
                    <span class="fmap-poster-num">{{ regionNumber(reg) }}</span>
                    <span v-if="currentPlace?.region.id === reg.id" class="fmap-poster-here">在此</span>
                    <div class="fmap-poster-foot">
                      <div class="fmap-poster-copy">
                        <small>{{ reg.category }} · {{ regionCountMap[reg.id] ?? 0 }}人</small>
                        <strong>{{ reg.name }}</strong>
                      </div>
                      <span v-if="posterAvatars[reg.id]?.length" class="fmap-poster-avatars">
                        <span
                          v-for="entry in posterAvatars[reg.id]"
                          :key="entry.person.name"
                          class="fmap-poster-av"
                          :class="{ 'is-followed': isFollowing(entry.person.name) }"
                        >
                          <CampusPersonAvatar :person="entry.person" />
                        </span>
                      </span>
                    </div>
                  </div>
                </button>
              </div>
              <div v-else class="fmap-empty" role="status">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.2" aria-hidden="true"><use href="#ic-search"/></svg>
                <span>没有符合条件的地点</span>
                <button type="button" @click="resetToAllPlaces">显示全部区域</button>
              </div>
            </template>
            <template #departure>
              <!-- Cabin Sticky Departure Bar -->
              <div v-if="cabinTab === 'places' && selectedRegion && canDepart" class="fmap-depart-bar">
                <p v-if="departError" class="fmap-depart-error" role="status">{{ departError }}</p>
                <div class="fmap-depart-meta">
                  <span>{{ currentLocName }}</span>
                  <svg viewBox="0 0 56 16" aria-hidden="true">
                    <path d="M1 8H41" stroke="currentColor" stroke-width="2" stroke-dasharray="3 3" />
                    <path d="M28 3 55 8 28 14 34 9Z" fill="currentColor"/>
                  </svg>
                  <strong>{{ activeDetailTitle }}</strong>
                </div>
                <button type="button" class="fmap-depart-btn" @click="confirmDepart()">
                  <svg class="fmap-icon"><use href="#ic-send" /></svg>
                  <span>{{ pickedPersonName ? `约见 ${pickedPersonName}` : '前往此处' }}<template v-if="!phonePresentation"> · 填入行动</template></span>
                  <small v-if="phonePresentation">填入行动</small>
                </button>
              </div>
            </template>
          </CampusMapCabin>
        </div>
        <div v-if="buildMode" ref="buildHudHost" class="fmap-build-console"></div>
        <nav v-if="phonePresentation && !buildMode && !cabinOpen" class="chart-dock" aria-label="地图快捷操作"
          :inert="facilitiesOpen || (!mapRevealed && entranceVisible)">
          <button type="button" @click="openRegionBook">
            <PocketChartMark kind="places"/><span>导览</span>
          </button>
          <button type="button" @click="openPeopleRadar">
            <PocketChartMark kind="people"/><span>寻人</span>
          </button>
          <button type="button" class="chart-services" :aria-expanded="facilitiesOpen" @click="facilitiesOpen = !facilitiesOpen">
            <PocketChartMark kind="services"/><span>设施</span>
          </button>
          <button type="button" @click="openFollowing">
            <PocketChartMark kind="follow"/><span>关注</span>
            <b v-if="followedNames.length">{{ followedNames.length }}</b>
          </button>
          <button type="button" aria-label="建造模式" @click="toggleBuildMode">
            <PocketChartMark kind="build"/><span>建造</span>
          </button>
        </nav>
        <div v-if="phonePresentation && facilitiesOpen" class="chart-veil" @click.self="facilitiesOpen = false">
          <section class="chart-facilities" role="dialog" aria-modal="true" data-panel-scroll @pointerdown="beginMousePan" aria-label="学园设施">
            <header><PocketChartMark kind="services"/><strong>学园设施</strong>
              <button type="button" class="hh-key" aria-label="收起学园设施" @click="facilitiesOpen = false">
                <svg class="fmap-icon" aria-hidden="true"><use href="#ic-close"/></svg>
              </button>
            </header>
            <div v-for="fac in facilityItems" :key="fac.id" :data-fac="fac.id" class="chart-facility" :style="{ '--stripe': fac.accent }">
              <button class="chart-open" type="button" @click="fac.open()">
                <PocketServiceSeal :kind="fac.id"/>
                <img :src="fac.artwork" draggable="false" alt="" decoding="async" @load="developService"/>
                <svg class="fmap-icon chart-emblem" aria-hidden="true"><use :href="'#' + fac.icon"/></svg>
                <span>{{ fac.name }}</span>
                <svg class="fmap-icon chart-enter" viewBox="0 0 20 20" aria-hidden="true"><path d="M3 10h14m-6-6 6 6-6 6"/></svg>
              </button>
              <button type="button" :aria-label="'在地图上定位' + fac.name" @click="locateFacilityBuilding(fac.locationId)">
                <svg class="fmap-icon" aria-hidden="true"><use href="#ic-target"/></svg>
                <span>{{ campusLocationById.get(fac.locationId)?.name }}</span><b>定位</b>
              </button>
            </div>
          </section>
        </div>

        <CampusMapEntrance
          v-if="entranceVisible"
          :handheld="phonePresentation"
          :failed="!!loadError"
          :reduced-motion="reducedMotion"
          :artwork="entranceCanvas"
          :watch-target-layout="watchTargetLayout"
          :origin="launchOrigin"
          :anchor-px="entranceAnchorPx"
          :place-name="entrancePlaceName"
          :period="displayPeriod"
          :people-groups="entrancePeopleGroups"
          :landmarks-px="entranceLandmarksPx"
          :get-target-rect="getEntranceTargetRect"
          @cover="mapCovered = true"
          @tear="mapRevealed = true"
          @complete="completeMapEntrance"
          @retry="loadArtwork"
          @return="requestClose"
        />
      </div>
      <CampusPostcards v-if="postcards" v-bind="postcards" :handheld="phonePresentation" @close="closePostcards" @pick="choosePostcard" />
    </section>

    <KisaragiBankPage v-if="bankOpen" @back="closeBank" />
    <Gyaru24Page v-if="shopOpen" @back="closeShop" />
    <RecruitmentPage v-if="jobsOpen || jobPreview" v-show="jobsOpen" :error="jobError" @back="closeJobs" @locate="locateJob" @consult="consultJob" />
    <TrainingPage v-if="trainingOpen" @back="closeTraining" @battle="emit('battle')" />
  </Teleport>
</template>

<script lang="ts">
import { campusRegions } from './campus-map-data';
import { makeChartStation } from './pocket-stations';

const campusStyleSheets = new WeakMap<Document, CSSStyleSheet>();
const regionNumbers = new Map(campusRegions.map((region, i) => [region.id, String(i + 1).padStart(2, '0')]));
const chartSigns = Object.fromEntries(campusRegions.map(reg => [reg.id, makeChartStation(reg)]));
const interactiveRegions = [...campusRegions].sort(
  (left, right) => Number(['mountain', 'beach'].includes(right.id)) - Number(['mountain', 'beach'].includes(left.id)),
);
</script>

<script setup lang="ts">
import { computed, defineAsyncComponent, nextTick, onBeforeUnmount, onMounted, ref, shallowRef, useId, watch } from 'vue';
import { useWorkspaceArtwork, usePhonePresentation } from '../fullscreen/fullscreen-controller';
import { useNarrativeChatTheme } from '../modules/narrative-chat-theme';
import CampusMapBoard from './CampusMapBoard.vue';
import CampusDiorama from './hd2d/CampusDiorama.vue';
import { createCampusScene, type CampusScene, type CampusOverlay } from './hd2d/campus';
import { buildingAt, campusGrounds, campusSigns, entrances, frames, grounds, regionCenters, streetAddress, survey } from './hd2d/grounds';
import type { CampusPlan } from './campus-build-grid';
import CampusMapCabin from './CampusMapCabin.vue';
import CampusPostcards from './CampusPostcards.vue';
import CampusMapEntrance from './CampusMapEntrance.vue';
import PocketChartMark from './PocketChartMark.vue';
import PocketServiceSeal from './PocketServiceSeal.vue';
import PocketSeascape from './PocketSeascape.vue';
import PocketCoast from './PocketCoast.vue';
import CampusPersonAvatar from './CampusPersonAvatar.vue';
import { fullscreenGyaru24ArtworkUrl, gyaru24ArtworkUrl } from '../shop/artwork';
import { recruitmentArtworkUrl, jobInquiryText, type CampusJob } from '../jobs/catalog';
import { trainingDisplayCharacter } from '../training/catalog';
import { bankArtworkUrl, fullscreenBankArtworkUrl } from '../bank/loan';
import {
  createCampusTravelDraft,
  getCampusInteriorDestination,
  getCampusTravelDestination,
} from './campus-travel';
import { writeTextToTavernInput, showTavernNotice } from '../mobile/relationship-runtime';
import { useFollowedPeople } from './use-followed-people';
import { getCampusSchedulePeriod, type CampusSchedulePeriod } from './campus-character-schedule';
import {
  campusCharacterHabits,
  getCampusCharacterAvatarUrls,
  getCampusCharacterCurrentVisit,
  getCampusScheduledPeople,
  getCampusCharacterEncounters,
  getCampusUnmappedPlaceGroups,
  type CampusCharacterHabit,
  type CampusCharacterVisit,
} from './campus-character-encounters';
import type { MapIntroPeopleGroup, MapIntroTargetRect } from './map-intro-3d';
import {
  getCampusFollowedPeople,
  groupCampusFollowedPeople,
  resolveCampusFollowedPerson,
} from './campus-following';
import { useQuickPlaces } from './use-quick-places';
import { campusCategories, campusLocationById, campusRegionDirectory, resolveCampusLocation } from './campus-map-data';
import type { CampusRegion, CampusLocation } from './campus-map-data';
import { campusBlueprintDataUrl } from './campus-map-blueprint';
import { campusImageUrl, createCampusImage, useCampusOverlay } from './campus-map-artwork';
import oceanMaskUrl from './generated/campus-ocean-mask.png?asset-url';
import campusLights from './amami-lights.svg?asset-url';
import { campusSceneAssets, campusRegionScenes, campusLocationScenes } from './campus-map-scenes';
import { useMapCamera } from './use-map-camera';
import campusFlagshipStyles from './campus-map-flagship.css?raw';
import campusEntranceStyles from './campus-map-entrance.css?raw';
import './atlas-display.css';
import pocketMapStyles from './pocket-map.css?raw';
import compassStyles from './pocket-compass.css?raw';
import islandStyles from './pocket-island.css?raw';
import contactStyles from './pocket-contacts.css?raw';
import albumStyles from './pocket-album.css?raw';
import fieldStyles from '../mobile/field.css?raw';
import { beginMousePan } from '../mobile/reader-pan';
const handheldMapStyles = [fieldStyles, compassStyles, islandStyles, pocketMapStyles, contactStyles, albumStyles].join('\n');

const CampusBuildGridLayer = defineAsyncComponent(
  () => import(/* webpackChunkName: "campus-build-grid" */ './CampusBuildGridLayer.vue'),
);

const KisaragiBankPage = defineAsyncComponent(
  () => import(/* webpackChunkName: "kisaragi-bank" */ '../bank/KisaragiBankPage.vue'),
);
const Gyaru24Page = defineAsyncComponent(
  () => import(/* webpackChunkName: "gyaru24-shop" */ '../shop/Gyaru24Page.vue'),
);
const RecruitmentPage = defineAsyncComponent(
  () => import(/* webpackChunkName: "campus-jobs" */ '../jobs/RecruitmentPage.vue'),
);
const TrainingPage = defineAsyncComponent(
  () => import(/* webpackChunkName: "campus-training" */ '../training/TrainingPage.vue'),
);

const phonePresentation = usePhonePresentation();
const { isMidnightMode } = useNarrativeChatTheme();

const props = defineProps<{
  locationLabel: string;
  timeLabel: string;
  frameElement?: HTMLElement | null;
  launchOrigin?: readonly [number, number] | null;
}>();
const emit = defineEmits<{ close: [focusInput?: boolean]; battle: [] }>();

const compactMapWidth = 700;
function usesMobileCabin(frame: HTMLElement) {
  return frame.clientWidth <= 580 || (frame.clientWidth >= 581 && frame.clientHeight <= 500);
}
const followPodVisibleLimit = 3;

const compassTicks = Array.from({ length: 72 }, (_, i) => ({
  len: i % 6 === 0 ? 11 : i % 3 === 0 ? 6 : 3,
  sw: i % 6 === 0 ? 1.4 : 0.8,
  op: i % 6 === 0 ? 0.85 : 0.45,
}));

const periodMeta: Record<CampusSchedulePeriod, { label: string; icon: string }> = {
  daytime: { label: '日间', icon: 'ic-sun' },
  afterSchool: { label: '放学', icon: 'ic-sunset' },
  home: { label: '夜间', icon: 'ic-moon' },
};

const uid = `fmap-${useId()}`;
const titleId = `${uid}-title`;
const cabinId = `${uid}-cabin`;

const portalTarget = ref<HTMLElement | null>(null);
watch(
  [portalTarget, isMidnightMode],
  ([el, midnight]) => {
    if (!el) return;
    el.classList.toggle('is-midnight-ui', midnight);
    el.classList.toggle('theme-midnight', midnight);
  },
  { immediate: true },
);
const dialog = ref<HTMLElement | null>(null);
const viewport = ref<HTMLElement | null>(null);
const cabin = ref<InstanceType<typeof CampusMapCabin> | null>(null);
const mapRoot = ref<HTMLElement | null>(null);
const artworkImage = shallowRef<HTMLImageElement | null>(null);
const landscape = shallowRef<CampusScene>();
let painting: ReturnType<typeof createCampusScene> | undefined;

const artworkAttempt = ref(0);
const { source: oceanMask, load: loadOceanMask } = useCampusOverlay(oceanMaskUrl);
const { source: blueprint, load: loadBlueprint } = useCampusOverlay(campusBlueprintDataUrl);
const failedSceneIds = ref<string[]>([]);
const loadError = ref('');

const entranceVisible = ref(true);
const entranceCanvas = shallowRef<HTMLCanvasElement | null>(null);
const mapCanvas = shallowRef<HTMLCanvasElement>();
const entranceLandmarksPx = Object.values(entrances);
function captureMapCanvas(canvas: HTMLCanvasElement) {
  mapCanvas.value = canvas;
  if (entranceVisible.value) entranceCanvas.value = canvas;
}
const mapCovered = ref(false);
const mapRevealed = ref(false);
const reducedMotion = ref(false);
const closing = ref(false);
const dragging = ref(false);

const cabinOpen = ref(false);
const cabinContents = ref(false);
const facilitiesOpen = ref(!phonePresentation.value);
const clockOpen = ref(false);
const scenic = ref(false);
const diorama = ref(true);
const artwork = computed(() => needsSurvey.value ? survey : grounds);
const mapUnit = computed(() => artwork.value.width / survey.width);
const wideSigns = Object.fromEntries(campusRegions.map(reg => [reg.id, makeChartStation(reg,regionCenters[reg.id],true)]));
function outlinesFor(region: CampusRegion) {
  return diorama.value ? campusGrounds[region.id] ?? region.outlines : region.outlines;
}
const film = ref<HTMLElement | null>(null);
const chartExpanded = ref(false);
const chartOrigin = ref<'places' | 'people' | 'facilities' | null>(null);
let chartScroll = 0;
let chartRows = 24;
const buildMode = ref(false);
const surveyReady = ref(false);
const buildPeriod = ref<CampusSchedulePeriod>('daytime');
const needsSurvey = computed(() => !buildMode.value && !diorama.value);
const mapReady = computed(() => needsSurvey.value ? surveyReady.value : !!landscape.value);
const chartPlan = computed(() => needsSurvey.value ? blueprint.value : landscape.value?.locator);
watch(needsSurvey, needed => {
  loadError.value = '';
  if (needed) mapCanvas.value = undefined;
  if (needed && !surveyReady.value) void loadArtwork();
});
const buildHudHost = shallowRef<HTMLElement | null>(null);
const buildSession = shallowRef<CampusPlan>();
const buildLayer = shallowRef<{
  tap(event: PointerEvent): void; inspect(): boolean; leave(): void;
  focusRegion(id: string): void; districts: boolean; relief: boolean; overlays: readonly CampusOverlay[];
} | null>(null);
const showFollowPods = ref(true);

const cabinTab = ref<'places' | 'people'>('places');
const placeFilter = ref<string>('全部');
const followFilterRegion = ref<string | null>(null);
const peopleFilter = ref<'all' | 'followed' | 'resident'>('all');
const queries = ref({ places: '', people: '' });
const query = computed({
  get: () => queries.value[cabinTab.value],
  set: (value: string) => { queries.value[cabinTab.value] = value; },
});
const rosterLimit = ref(24);
const nearbyLimit = ref(10);

const selectedRegionId = ref<string | null>(null);
const selectedId = ref<number | null>(null);
const selectedUnmappedPlace = ref<string | null>(null);
const pickedPersonName = ref<string | null>(null);
const departError = ref('');

const hoveredId = ref<string | null>(null);
const focusedRegionId = ref<string | null>(null);
const spotlightRegionId = ref<string | null>(null);
const spotlightPersonName = ref<string | null>(null);
const selectionPulse = ref(0);
const selectionRawBox = ref<{ x: number; y: number; width: number; height: number } | null>(null);

const bankOpen = ref(false);
const shopOpen = ref(false);
const jobsOpen = ref(false);
const jobPreview = ref(false);
const trainingOpen = ref(false);
const jobError = ref('');
const quickPlaceAnnouncement = ref('');

let closeTimer: ReturnType<typeof setTimeout> | undefined;
let disposed = false;
let moved = false;
let portalHost: HTMLElement | null = null;
let cabinTimer: ReturnType<typeof setTimeout> | undefined;
let observer: ResizeObserver | null = null;
let motionPreference: MediaQueryList | null = null;
const pointers = new Map<number, { x: number; y: number; startX: number; startY: number }>();

const { names: followedNames, toggle: toggleFollowPerson, remove: unfollowPerson } = useFollowedPeople();
const { ids: quickPlaceIds, toggle: toggleQuickPlace, remove: forgetQuickPlace } = useQuickPlaces();

const camera = useMapCamera({
  viewport,
  reducedMotion,
  fullIsland: computed(() => buildMode.value || phonePresentation.value || diorama.value),
  artwork,
  getSafeInsets: () => ({ left: 0, right: 0 }),
});
const { zoom, viewportSize, boardMetrics } = camera;
const pixelWidth=computed(()=>{
  const width=boardMetrics.value.width;
  if(width<818)return 640;
  if(width<1110)return 800;
  if(width<1500)return 960;
  if(width<2130)return 1280;
  if(width<2690)return 1600;
  return width<3390?2048:2560;
});
watch(diorama, () => {
  if (selectedMapRegion.value) frameRegion(selectedMapRegion.value, false);
  else openingView(false);
});
let explorationView: ReturnType<typeof camera.captureView> | null = null;

async function toggleBuildMode() {
  interruptEntranceCamera();
  const wholeIsland = !phonePresentation.value && !selectedMapRegion.value && atOpeningView();
  if (phonePresentation.value) {
    facilitiesOpen.value = false;
    clockOpen.value = false;
  }
  if (!buildMode.value) {
    explorationView = camera.captureView();
    buildPeriod.value = displayPeriod.value;
    clearTimeout(cabinTimer);
    cabinContents.value = cabinOpen.value;
    hoveredId.value = null;
    focusedRegionId.value = null;
    clearCardSpotlight();
  }
  buildMode.value = !buildMode.value;
  await nextTick();
  camera.resize();
  if (buildMode.value && (!diorama.value || wholeIsland)) camera.resetView(false);
  else if (explorationView) camera.restoreView(explorationView, false);
}

const actualPeriod = computed(() => getCampusSchedulePeriod(props.timeLabel));
const headerTimeLabel = computed(() => {
  const trimmed = props.timeLabel.trim();
  const match = /\b(\d{1,2}:\d{2})\b/.exec(trimmed);
  return match ? match[1] : trimmed;
});
const previewPeriod = ref<CampusSchedulePeriod | null>(null);
const displayPeriod = computed<CampusSchedulePeriod>(() => previewPeriod.value ?? actualPeriod.value);

watch(actualPeriod, () => {
  previewPeriod.value = null;
});

const currentPlace = computed(() => resolveCampusLocation(props.locationLabel));
const currentLocName = computed(
  () => currentPlace.value?.location?.name ?? currentPlace.value?.region.name ?? (props.locationLabel || '位置未同步'),
);
const currentMapAnchor = computed(() => {
  const current = currentPlace.value;
  if (current && diorama.value) return current.landmark ? streetAddress(current.landmark.id,current.location?.id) ?? null : regionCenters[current.region.id];
  return current ? (current.landmark ? current.landmark.anchor : current.region.anchor) : null;
});
const entranceAnchorPx = computed(() => currentMapAnchor.value ?? entrances.plaza);
const entrancePlaceName = computed(() => (currentMapAnchor.value ? currentLocName.value : '中心广场'));
const selectedRegion = computed(() => campusRegionDirectory.get(selectedRegionId.value ?? '')?.region ?? null);
const regionBackLabel = computed(() => {
  if (jobPreview.value) return '返回招工';
  if (chartOrigin.value === 'facilities') return '返回设施';
  if (chartOrigin.value === 'people') return '返回寻人';
  if (chartOrigin.value === 'places' && placeFilter.value === '特别关注') return '返回关注';
  if (chartOrigin.value === 'places' && placeFilter.value === '常用收藏') return '返回收藏';
  return '全部区域';
});
const selectedLocation = computed(() => campusLocationById.get(selectedId.value!) ?? null);
const selectedMapRegion = computed(() =>
  selectedLocation.value?.landmark.anchor === null ? null : selectedRegion.value,
);

const regionLocations = computed(() =>
  campusRegionDirectory.get(selectedRegionId.value ?? '')?.locations ?? [],
);
const regionUnmappedGroups = computed(() =>
  selectedRegion.value ? getCampusUnmappedPlaceGroups(selectedRegion.value.id, displayPeriod.value) : [],
);

const activeLocation = computed(() => selectedLocation.value ?? regionLocations.value[0] ?? null);
const destinationAnchor = computed(() => {
  if (!selectedMapRegion.value) return null;
  if (diorama.value) {
    const id=activeLocation.value?.landmark.id;
    if (id && !selectedUnmappedPlace.value && entrances[id]) return streetAddress(id,activeLocation.value?.id);
    return regionCenters[selectedMapRegion.value.id];
  }
  if (selectedUnmappedPlace.value) return selectedMapRegion.value.anchor;
  return activeLocation.value?.landmark.anchor ?? selectedMapRegion.value.anchor;
});
const chartPins = computed(() => {
  if(buildMode.value)return wideSigns;
  const region = selectedMapRegion.value ?? currentPlace.value?.region;
  const point = selectedMapRegion.value ? destinationAnchor.value : currentMapAnchor.value;
  if (diorama.value) {
    if (!phonePresentation.value || !region || !point || point === regionCenters[region.id]) return wideSigns;
    return { ...wideSigns, [region.id]: makeChartStation(region,point,true) };
  }
  if (!phonePresentation.value || !region || !point || point === region.anchor) return chartSigns;
  return { ...chartSigns, [region.id]: makeChartStation(region, point) };
});
const pinEdges = computed(() => {
  const result:Record<string, Record<string,string|number>>={};
  if (needsSurvey.value || (buildMode.value && !buildLayer.value?.districts)) return result;
  const m=boardMetrics.value;
  const {width,height}=viewportSize.value;
  const step=Math.min(m.width/400,1.64);
  for(const {id,name} of campusRegions){
    const st=chartPins.value[id].style;
    const [ax,ay]=campusSigns[id];
    const x=m.left + m.width * (phonePresentation.value?parseFloat(st.left)/100:ax/grounds.width);
    const y=m.top + m.height * (phonePresentation.value?parseFloat(st.top)/100:ay/grounds.height);
    if(x<0 || x>width || y<0 || y>height){
      result[id]={visibility:'hidden'};
      continue;
    }
    if(phonePresentation.value){
      const margin=m.width<685?32:18+name.length*8+(m.width>=965?18:0);
      const dx=Math.min(width-margin-x,Math.max(margin-x,st['--sx']*step));
      const bottom = !buildMode.value && cabinOpen.value ? 22 : 76;
      const top = buildMode.value && x<212 ? 74 : 22;
      const dy = Math.min(height - bottom - y, Math.max(top - y, st['--sy'] * step));
      if(dx!==st['--sx']*step || dy!==st['--sy']*step)
        result[id]={'--sx':dx/step,'--sy':dy/step,'--lead':Math.hypot(dx,dy)/step,'--bearing':Math.atan2(-dy,-dx)+'rad'};
    } else {
      const margin=31+name.length*6.5+(m.width>840&&regionCountMap.value[id]?16:0);
      const dx=Math.min(width-margin-x,Math.max(margin-x,0));
      const clearSwitch=buildMode.value ? (x-margin<320?108:51) : x-margin<130?100:53;
      const overDock = x + dx - margin < 144;
      const bottom = !buildMode.value && facilitiesOpen.value ? (overDock ? 107 : 74) : (overDock || x + dx + margin > width - 214 ? 56 : 6);
      const dy = Math.min(height - bottom - y, Math.max(clearSwitch - y, 0));
      if(dx || dy)result[id]={'--inset-x':dx+'px','--inset-y':dy+'px'};
    }
  }
  return result;
});
const flightPath = computed(() => {
  const origin = currentMapAnchor.value;
  const destination = destinationAnchor.value;
  if (!origin || !destination) return '';
  const [x, y] = origin;
  const [tx, ty] = destination;
  const distance = Math.hypot(tx - x, ty - y);
  if (distance < 28) return '';
  const bend = Math.min(143 * mapUnit.value, distance * .32);
  const mx = (x + tx) / 2 + (ty - y) * bend / distance * (tx < x ? -1 : 1);
  const my = Math.max(28, (y + ty) / 2 - Math.abs(tx - x) * bend / distance);
  return `M${x} ${y}Q${mx} ${my} ${tx} ${ty}`;
});
const activeDetailTitle = computed(
  () => selectedUnmappedPlace.value ?? activeLocation.value?.name ?? selectedRegion.value?.name ?? '',
);
const activeDetailPurpose = computed(
  () =>
    (selectedUnmappedPlace.value ? '同区室内活动地点' : activeLocation.value?.purpose) ??
    selectedRegion.value?.description ??
    '',
);
const activeDetailAppearance = computed(() => {
  if (selectedUnmappedPlace.value) return selectedRegion.value?.description ?? '';
  const location=activeLocation.value;
  if (location?.id===15) return '权力之塔上层的瞭望台，可俯瞰中心广场与跨海大桥。';
  if (diorama.value) {
    if(location?.id===39) return '天海巨蛋设有主赛场、报名大厅、后台和观摩训练场。';
    if(location?.id===37) return '拱形玻璃天顶下，三层环廊围着中庭喷泉展开。两侧的扶梯与观光电梯直通楼上，连桥横跨中庭。';
    if(location?.id===43) return '学校医院位于综合服务楼三至十二层，设有诊疗区、住院部和药房。';
    if(location?.id===16) return '学生会总部位于权力之塔十一至三十层，设主会议厅、主席办公室和档案室。';
  }
  return location?.appearance ?? selectedRegion.value?.description ?? '';
});

const canDepart = computed(() => Boolean(selectedUnmappedPlace.value || activeLocation.value));
const selectedIsQuickPlace = computed(
  () => activeLocation.value !== null && quickPlaceIds.value.includes(activeLocation.value.id),
);

const selectionAnnouncement = computed(() =>
  selectedRegion.value
    ? `已选择${activeDetailTitle.value}，所在区域有${selectedRegion.value.destinations.length}个地点`
    : '校园地图，可选择区域探索',
);

const followedSet = computed(() => new Set(followedNames.value));
const isFollowing = (name: string) => followedSet.value.has(name);

const followedPeople = computed(() => getCampusFollowedPeople(followedNames.value, displayPeriod.value));
const followedGroups = computed(() => groupCampusFollowedPeople(followedPeople.value));
const followedRegionIds = computed(() => new Set(followedGroups.value.map(group => group.region.id)));

watch(followedGroups, groups => {
  if (followFilterRegion.value && !groups.some(group => group.region.id === followFilterRegion.value)) {
    followFilterRegion.value = null;
  }
});

interface ScheduledPersonEntry {
  person: CampusCharacterHabit;
  visit: CampusCharacterVisit;
}

const allPeopleScheduled = computed(() => getCampusScheduledPeople(buildMode.value ? buildPeriod.value : displayPeriod.value));

const regionRosterMap = computed<Record<string, ScheduledPersonEntry[]>>(() => {
  const map: Record<string, ScheduledPersonEntry[]> = Object.fromEntries(campusRegions.map(r => [r.id, []]));
  for (const item of allPeopleScheduled.value) {
    if (map[item.visit.region]) map[item.visit.region].push(item);
  }
  const score = (entry: ScheduledPersonEntry) =>
    (followedSet.value.has(entry.person.name) ? 8 : 0) +
    (entry.visit.kind === 'resident' ? 4 : 0) +
    (entry.person.avatarFile ? 2 : 0);
  for (const list of Object.values(map)) {
    list.sort((a, b) => score(b) - score(a));
  }
  return map;
});

const regionCountMap = computed<Record<string, number>>(() =>
  Object.fromEntries(Object.entries(regionRosterMap.value).map(([id, list]) => [id, list.length])),
);

const entrancePeopleGroups = computed<MapIntroPeopleGroup[]>(() =>
  campusRegions.flatMap(reg => {
    const roster = regionRosterMap.value[reg.id] ?? [];
    const list = phonePresentation.value
      ? roster.filter(entry => followedSet.value.has(entry.person.name))
      : roster;
    if (!list.length) return [];
    return [
      {
        anchorPx: regionCenters[reg.id],
        members: list.map(entry => ({
          name: entry.person.name,
          avatarUrls: getCampusCharacterAvatarUrls(entry.person),
          followed: followedSet.value.has(entry.person.name),
        })),
      },
    ];
  }),
);

function watchTargetLayout(invalidate: () => void) {
  return watch([boardMetrics, cabinOpen, mapCovered], invalidate, { flush: 'post' });
}

function getEntranceTargetRect(): MapIntroTargetRect | null {
  const root = mapRoot.value;
  const vp = viewport.value;
  if (!root || !vp) return null;
  const rootRect = root.getBoundingClientRect();
  const vpRect = vp.getBoundingClientRect();
  const metrics = boardMetrics.value;
  if (rootRect.width <= 0 || rootRect.height <= 0 || metrics.width <= 0 || metrics.height <= 0) return null;
  const scaleX = root.clientWidth > 0 ? rootRect.width / root.clientWidth : 1;
  const scaleY = root.clientHeight > 0 ? rootRect.height / root.clientHeight : 1;
  return {
    left: (vpRect.left - rootRect.left) / (scaleX || 1) + metrics.left,
    top: (vpRect.top - rootRect.top) / (scaleY || 1) + metrics.top,
    width: metrics.width,
    height: metrics.height,
  };
}

const exactHereRoster = computed<ScheduledPersonEntry[]>(() => {
  const reg = selectedRegion.value;
  if (!reg) return [];
  const all = regionRosterMap.value[reg.id] ?? [];
  if (selectedUnmappedPlace.value) {
    return all.filter(entry => entry.visit.ids.length === 0 && entry.visit.place === selectedUnmappedPlace.value);
  }
  const loc = activeLocation.value;
  if (!loc) return all;
  return all.filter(entry => entry.visit.ids.includes(loc.id));
});

const nearbyRegionRoster = computed<ScheduledPersonEntry[]>(() => {
  const reg = selectedRegion.value;
  if (!reg) return [];
  const hereSet = new Set(exactHereRoster.value.map(entry => entry.person.name));
  return (regionRosterMap.value[reg.id] ?? []).filter(entry => !hereSet.has(entry.person.name));
});

const popoverPeople = computed(() => [...exactHereRoster.value, ...nearbyRegionRoster.value].slice(0, 7));

const normalizedQuery = computed(() => query.value.normalize('NFKC').trim().toLowerCase());
const peopleQuery = computed(() => queries.value.people.normalize('NFKC').trim().toLowerCase());

watch([normalizedQuery, peopleFilter, placeFilter, cabinTab, displayPeriod], () => {
  rosterLimit.value = 24;
  cabin.value?.scrollToTop();
});
watch([activeDetailTitle, displayPeriod], () => { nearbyLimit.value = 10; });

const filteredRegions = computed(() => campusRegions.filter(region => {
  const { categories, searchText } = campusRegionDirectory.get(region.id)!;
  return (placeFilter.value === '全部' || categories.has(placeFilter.value)) && searchText.includes(normalizedQuery.value);
}));

const filteredFollowedCards = computed(() => {
  const q = normalizedQuery.value;
  return followedPeople.value.filter(entry => {
    if (followFilterRegion.value && entry.region.id !== followFilterRegion.value) return false;
    if (!q) return true;
    return `${entry.person.name}${entry.person.affiliation}${entry.region.name}${entry.placeName}${entry.visit.note}`
      .toLowerCase()
      .includes(q);
  });
});

const followFilterRegionName = computed(
  () => campusRegions.find(r => r.id === followFilterRegion.value)?.name ?? '',
);

const quickLocations = computed(() =>
  quickPlaceIds.value.flatMap(id => campusLocationById.get(id) ?? []),
);

const filteredSavedLocations = computed(() => {
  const q = normalizedQuery.value;
  return quickLocations.value.filter(
    loc => !q || `${loc.name}${loc.region.name}${loc.landmark.category}${loc.purpose}`.toLowerCase().includes(q),
  ).map(loc => ({ loc, meta: savedCardMeta(loc), picture: locationOrRegionPicture(loc) }));
});

function matchesPerson(item: (typeof allPeopleScheduled.value)[number]) {
  if (peopleFilter.value === 'followed' && !isFollowing(item.person.name)) return false;
  if (peopleFilter.value === 'resident' && item.visit.kind !== 'resident') return false;
  return item.searchText.includes(peopleQuery.value);
}
const filteredPeopleList = computed(() => allPeopleScheduled.value.filter(matchesPerson));
const peopleCount = computed(() => {
  if (!peopleQuery.value && peopleFilter.value === 'all') return campusCharacterHabits.length;
  if (cabinContents.value && cabinTab.value === 'people') return filteredPeopleList.value.length;
  return allPeopleScheduled.value.reduce((count, person) => count + Number(matchesPerson(person)), 0);
});

const activeSpotlightId = computed(() => spotlightRegionId.value ?? hoveredId.value ?? focusedRegionId.value);

const activeEmphasisRegion = computed(() => {
  if (spotlightRegionId.value) {
    return campusRegions.find(reg => reg.id === spotlightRegionId.value) ?? null;
  }
  return (
    selectedMapRegion.value ??
    campusRegions.find(reg => reg.id === (hoveredId.value ?? focusedRegionId.value)) ??
    null
  );
});

const isSelectionLocked = computed(
  () => Boolean(selectedMapRegion.value && activeEmphasisRegion.value?.id === selectedMapRegion.value.id),
);
const emphasisOutlines = computed(() => {
  if (!activeEmphasisRegion.value) return [];
  if (diorama.value && isSelectionLocked.value && selectedId.value === 43)
    return ['M1678 2986H2551V3339H1678Z'];
  return outlinesFor(activeEmphasisRegion.value);
});

watch([selectedMapRegion, mapReady, diorama, () => selectedId.value === 43], async () => {
  await nextTick();
  const sel = selectedMapRegion.value;
  if (!sel) {
    selectionRawBox.value = null;
    return;
  }
  const group = dialog.value?.querySelector<SVGGraphicsElement>(diorama.value && selectedId.value === 43 ? '.fmap-sel-rim' : `[data-hit-region="${sel.id}"]`);
  if (group) {
    try {
      const box = group.getBBox();
      if (box.width > 0 && box.height > 0) {
        selectionRawBox.value = { x: box.x, y: box.y, width: box.width, height: box.height };
        return;
      }
    } catch {
      // Fall back to anchor box when SVG is hidden
    }
  }
  selectionRawBox.value = {
    x: sel.anchor[0] - 70,
    y: sel.anchor[1] - 55,
    width: 140,
    height: 110,
  };
});

const selectionBracketGeom = computed(() => {
  const sel = selectedMapRegion.value;
  if (!sel) return null;
  const box = selectionRawBox.value ?? { x: sel.anchor[0] - 70, y: sel.anchor[1] - 55, width: 140, height: 110 };
  const pad = 12*mapUnit.value;
  const x1 = Math.max(8, box.x - pad);
  const y1 = Math.max(8, box.y - pad);
  const x2 = Math.min(artwork.value.width - 8, box.x + box.width + pad);
  const y2 = Math.min(artwork.value.height - 8, box.y + box.height + pad);
  const arm = Math.max(14*mapUnit.value, Math.min(24*mapUnit.value, Math.min(x2 - x1, y2 - y1) * 0.16));
  const cut = 5*mapUnit.value;
  const tl = `M${x1} ${y1 + arm} V${y1 + cut} L${x1 + cut} ${y1} H${x1 + arm}`;
  const tr = `M${x2 - arm} ${y1} H${x2 - cut} L${x2} ${y1 + cut} V${y1 + arm}`;
  const br = `M${x2} ${y2 - arm} V${y2 - cut} L${x2 - cut} ${y2} H${x2 - arm}`;
  const bl = `M${x1 + arm} ${y2} H${x1 + cut} L${x1} ${y2 - cut} V${y2 - arm}`;
  return {
    bracketPath: `${tl} ${tr} ${br} ${bl}`,
    accentPath: `M${x1 + cut} ${y1} H${x1 + arm * 0.55} M${x2 - arm * 0.55} ${y2} H${x2 - cut}`,
    rubyX: x2 - 5,
    rubyY: y2 - 5,
    tagX: x1,
    tagY: Math.max(8, y1 - 16),
  };
});

const facilityItems = [
  {
    id: 'bank',
    name: '如月银行',
    icon: 'ic-bank',
    accent: '#24e2f8',
    artwork: useWorkspaceArtwork(bankArtworkUrl, fullscreenBankArtworkUrl),
    locationId: 42,
    open: openBank,
  },
  {
    id: 'shop',
    name: '辣妹24',
    icon: 'ic-shop',
    accent: '#ff709a',
    artwork: useWorkspaceArtwork(gyaru24ArtworkUrl, fullscreenGyaru24ArtworkUrl),
    locationId: 37,
    open: openShop,
  },
  {
    id: 'jobs',
    name: '招工启事',
    icon: 'ic-jobs',
    accent: '#ffda55',
    artwork: recruitmentArtworkUrl,
    locationId: 42,
    open: openJobs,
  },
  {
    id: 'training',
    name: '特训与特殊战',
    icon: 'ic-combat',
    accent: '#f43252',
    artwork: trainingDisplayCharacter.fullbodyUrl,
    locationId: 8,
    open: openTraining,
  },
] as const;

const selectedPicture = computed(() =>
  pictureFor(
    activeLocation.value && !selectedUnmappedPlace.value
      ? campusLocationScenes[activeLocation.value.id]
      : selectedRegion.value
        ? campusRegionScenes[selectedRegion.value.id]
        : undefined,
  ),
);

function regionNumber(place: CampusRegion) {
  return regionNumbers.get(place.id);
}

type Postcard = NonNullable<ReturnType<typeof pictureFor>> & { room?: number; purpose: string };
const albumTrigger = ref<HTMLButtonElement>();
const postcards = shallowRef<{ region: string; first: string; items: Postcard[] } | null>(null);
function openPostcards() {
  const picture = selectedPicture.value!;
  const places = new Map<string, Postcard>();
  const cover = regionPicture(selectedRegion.value!.id);
  if (cover) places.set(cover.id, { ...cover, purpose: '' });
  for (const room of regionLocations.value) {
    const scene = pictureFor(campusLocationScenes[room.id]);
    if (scene) places.set(scene.id, { ...scene, room: room.id, purpose: room.purpose });
  }
  postcards.value = { region: selectedRegion.value!.name, first: picture.id, items: [...places.values()] };
}
function closePostcards() {
  postcards.value = null;
  nextTick(() => albumTrigger.value?.focus({ preventScroll: true }));
}
function choosePostcard(room: number) {
  pickRoom(room);
  closePostcards();
}

function anchorStyle(place: CampusRegion) {
  const [x, y] = !needsSurvey.value ? campusSigns[place.id] ?? place.anchor : place.anchor;
  return { left: `${(x / artwork.value.width) * 100}%`, top: `${(y / artwork.value.height) * 100}%` };
}

function pictureFor(id?: string) {
  if (!id || failedSceneIds.value.includes(id)) return null;
  const asset = campusSceneAssets[id];
  return asset && asset.url ? { id, ...asset } : null;
}

function regionPicture(id: string) {
  return pictureFor(campusRegionScenes[id]);
}

function locationOrRegionPicture(loc: CampusLocation) {
  return pictureFor(campusLocationScenes[loc.id]) ?? pictureFor(campusRegionScenes[loc.region.id]);
}

function followedCardPicture(entry: { region: CampusRegion; locationId?: number }) {
  return (
    (entry.locationId !== undefined ? pictureFor(campusLocationScenes[entry.locationId]) : null) ??
    pictureFor(campusRegionScenes[entry.region.id])
  );
}

const posterAvatars = computed(() => Object.fromEntries(
  Object.entries(regionRosterMap.value).map(([id, roster]) => [id, roster.filter(entry => entry.person.avatarFile).slice(0, 3)]),
));

function savedCardMeta(loc: CampusLocation) {
  const all = regionRosterMap.value[loc.region.id] ?? [];
  const exact = all.filter(entry => entry.visit.ids.includes(loc.id));
  const pool = exact.length ? exact : all;
  const avatars = pool.filter(entry => entry.person.avatarFile).slice(0, 3);
  const copy = exact.length
    ? `本处 ${exact.length} 人在场`
    : all.length > 0
      ? `同区 ${all.length} 人活跃`
      : loc.purpose;
  return { avatars, copy };
}

function onSceneImageError(event: Event) {
  const id = (event.currentTarget as HTMLImageElement).dataset.sceneId;
  if (id && !failedSceneIds.value.includes(id)) failedSceneIds.value.push(id);
}

function developService(event: Event) {
  (event.currentTarget as HTMLImageElement).classList.add('is-ready');
}

function setCardSpotlight(regionId: string, personName: string | null) {
  spotlightRegionId.value = regionId;
  spotlightPersonName.value = personName;
}

function clearCardSpotlight() {
  spotlightRegionId.value = null;
  spotlightPersonName.value = null;
}

function switchTab(tab: 'places' | 'people') {
  jobPreview.value = false;
  if (phonePresentation.value && tab === 'places' && selectedRegion.value) {
    chartOrigin.value = null;
    clearSelection();
  }
  cabinTab.value = tab;
  if (tab === 'people') {
    selectedRegionId.value = null;
    selectedId.value = null;
    selectedUnmappedPlace.value = null;
    pickedPersonName.value = null;
    departError.value = '';
  }
}

function setPlaceFilter(filter: string) {
  placeFilter.value = filter;
  if (filter !== '特别关注') followFilterRegion.value = null;
}

function resetToAllPlaces() {
  placeFilter.value = '全部';
  followFilterRegion.value = null;
  query.value = '';
}

function openingScale(){
  const {width,height}=viewportSize.value;
  const portrait=height>width;
  return portrait ? Math.min(2.5,Math.max(1.87,height/camera.baseSize.value.height*1.08))
    : Math.min(1.84,Math.max(1.4,width/camera.baseSize.value.width*1.08));
}
function atOpeningView() {
  if (zoom.value !== openingScale() || camera.pan.value.x || (currentMapAnchor.value && currentPlace.value?.landmark?.id !== 'plaza')) return false;
  const {height}=boardMetrics.value;
  const expected=Math.min(150*height/grounds.height, Math.max(0, (height-viewportSize.value.height)/2));
  return Math.abs(camera.pan.value.y-expected)<1;
}
function openingView(animated: boolean) {
  if (!diorama.value || buildMode.value) return camera.resetView(animated);
  const ratio=openingScale();
  const target=currentMapAnchor.value;
  camera.focusPoint(!target || currentPlace.value?.landmark?.id==='plaza' ? [3200,2050] : target,ratio,animated,690);
}

function frameRegion(region: CampusRegion, animated = true) {
  if (!diorama.value) return camera.focusPoint(region.anchor, cabinOpen.value ? 1.18 : 1.16, animated);
  const [x,y,r,b] = frames[region.id];
  const {width,height} = viewportSize.value;
  const unit = camera.baseSize.value.width / grounds.width;
  const ratio=Math.min(4.6,Math.max(1.52,Math.min(width/(r-x),height/(b-y))*.97/unit));
  const target=destinationAnchor.value;
  if(phonePresentation.value && cabinOpen.value && target && height<335){
    const id=activeLocation.value?.landmark.id;
    const span=id==='arena'?913:id==='power'?1015:id==='shops'?668:507;
    const ratio=Math.min(10,Math.max(3.1,Math.min(width/1250,height/span)/unit));
    return camera.focusPoint(id==='shops'?[target[0],target[1]-187]:target,ratio,animated);
  }
  if (target && selectedId.value && [42,43,44].includes(selectedId.value)) return camera.focusPoint(target,Math.max(2.9,ratio),animated);
  const center: [number,number]=[(x+r)/2,(y+b)/2];
  if(target){
    const dx=width*.29/(unit*ratio),dy=height*.27/(unit*ratio);
    center[0]=Math.min(target[0]+dx,Math.max(center[0],target[0]-dx));
    center[1]=Math.min(target[1]+dy,Math.max(center[1],target[1]-dy));
  }
  camera.focusPoint(center,ratio,animated);
}

function pickBuilding(region: CampusRegion,event:MouseEvent) {
  if (moved) return;
  if (!diorama.value || !event.detail) return selectRegion(region,true);
  const svg=(event.currentTarget as SVGGElement).ownerSVGElement!;
  const point=new DOMPoint(event.clientX,event.clientY).matrixTransform(svg.getScreenCTM()!.inverse());
  const parcel=landscape.value && buildingAt(landscape.value.plots,point.x,point.y);
  if(parcel) return selectLocation(campusLocationById.get(parcel)!);
  let nearest: number | undefined, distance=Infinity;
  for (const building of region.buildings) {
    if(building.id==='hospital'||!entrances[building.id]) continue;
    for(const room of building.destinations){
      const [x,y]=streetAddress(building.id,room);
      const d=Math.hypot(x-point.x,y-point.y);
      if(d<distance){distance=d;nearest=room===15?16:room;}
    }
  }
  selectRegion(region,true,nearest);
}

function selectRegion(region: CampusRegion, fromKeyboard = false, explicitLocId?: number | null) {
  interruptEntranceCamera();
  if (moved && !fromKeyboard) return;
  if (phonePresentation.value) {
    if (!selectedRegion.value) {
      chartOrigin.value = facilitiesOpen.value ? 'facilities' : cabinOpen.value ? cabinTab.value : null;
      chartScroll = cabin.value?.getScroll() ?? 0;
      chartRows = rosterLimit.value;
    }
    facilitiesOpen.value = false;
  }
  selectedRegionId.value = region.id;
  selectedUnmappedPlace.value = null;
  const locs = campusRegionDirectory.get(region.id)!.locations;
  const here = phonePresentation.value && currentPlace.value?.region.id === region.id ? currentPlace.value.location : null;
  const first=diorama.value ? region.buildings.find(item=>item.anchor)?.destinations[0] : undefined;
  selectedId.value = explicitLocId ?? here?.id ?? (first===15?16:first) ?? locs[0]?.id ?? null;
  pickedPersonName.value = null;
  departError.value = '';
  clearCardSpotlight();
  if (phonePresentation.value || (props.frameElement && usesMobileCabin(props.frameElement))) cabinOpen.value = true;
  if (cabinOpen.value) {
    cabinTab.value = 'places';
    cabin.value?.scrollToTop();
  }
  if (region.anchor) {
    frameRegion(region);
    selectionPulse.value += 1;
  }
}

function selectLocation(location: CampusLocation, focus = true) {
  selectRegion(location.region, true, location.id);
  if (!focus || diorama.value) return;
  camera.focusPoint(location.region.anchor, 1.18, true);
}

function pickRoom(id: number) {
  selectedId.value = id;
  selectedUnmappedPlace.value = null;
  pickedPersonName.value = null;
  departError.value = '';
  if (diorama.value && selectedMapRegion.value) frameRegion(selectedMapRegion.value);
}

function pickUnmappedRoom(place: string) {
  selectedUnmappedPlace.value = place;
  pickedPersonName.value = null;
  departError.value = '';
}

function togglePickPerson(name: string) {
  pickedPersonName.value = pickedPersonName.value === name ? null : name;
  departError.value = '';
}

function returnToList() {
  if (phonePresentation.value && (jobPreview.value || chartOrigin.value === 'facilities')) {
    const toJobs = jobPreview.value;
    toggleCabin();
    facilitiesOpen.value = true;
    if (toJobs) openJobs();
    return;
  }
  const origin = chartOrigin.value;
  clearSelection();
  if (!phonePresentation.value) return;
  if (!origin || origin === 'facilities') {
    resetToAllPlaces();
    return;
  }
  cabinTab.value = origin;
  void nextTick(() => {
    rosterLimit.value = chartRows;
    void nextTick(() => cabin.value?.scrollTo(chartScroll));
  });
}
function clearSelection() {
  chartOrigin.value = null;
  selectedRegionId.value = null;
  selectedId.value = null;
  selectedUnmappedPlace.value = null;
  pickedPersonName.value = null;
  departError.value = '';
  hoveredId.value = null;
  focusedRegionId.value = null;
  camera.resize();
  camera.resetView(true);
}

function clearSelectionFromCanvas(event: MouseEvent) {
  if (buildMode.value || moved || !selectedRegion.value) return;
  const target = event.target as Element | null;
  if (
    target === viewport.value ||
    target?.matches('.fmap-vector-svg, .fmap-board, .fmap-sky-day, .fmap-sky-sunset')
  ) {
    clearSelection();
  }
}

function locateCurrent() {
  interruptEntranceCamera();
  const current = currentPlace.value;
  if (!current || !currentMapAnchor.value) return;
  if (current.location) selectLocation(current.location, true);
  else selectRegion(current.region, true);
}

function locatePerson(name: string) {
  interruptEntranceCamera();
  const target = resolveCampusFollowedPerson(name, displayPeriod.value);
  if (target) {
    if (target.locationId !== undefined) {
      selectRegion(target.region, true, target.locationId);
    } else {
      selectRegion(target.region, true);
      if (target.unmappedPlace) selectedUnmappedPlace.value = target.unmappedPlace;
    }
    pickedPersonName.value = name;
    return;
  }
  const habit = campusCharacterHabits.find(c => c.name === name);
  if (!habit) return;
  const visit = getCampusCharacterCurrentVisit(habit, displayPeriod.value);
  const reg = campusRegions.find(r => r.id === visit.region);
  if (!reg) return;
  selectRegion(reg, true, visit.ids[0] ?? null);
  if (!visit.ids.length && visit.place) selectedUnmappedPlace.value = visit.place;
  pickedPersonName.value = name;
}

function openFollowGroup(regionId: string) {
  if (phonePresentation.value) queries.value.places = '';
  cabinOpen.value = true;
  cabinTab.value = 'places';
  placeFilter.value = '特别关注';
  followFilterRegion.value = regionId;
  selectedRegionId.value = null;
  selectedId.value = null;
  selectedUnmappedPlace.value = null;
  const reg = campusRegions.find(r => r.id === regionId);
  if (reg) nextTick(() => frameRegion(reg));
}

function openPeopleRadar() {
  if (phonePresentation.value) facilitiesOpen.value = false;
  cabinOpen.value = true;
  cabinTab.value = 'people';
  selectedRegionId.value = null;
  selectedId.value = null;
  selectedUnmappedPlace.value = null;
  nextTick(() => {
    camera.resize();
  });
}

function openSavedLocation(loc: CampusLocation) {
  selectLocation(loc, true);
}

function toggleSelectedQuickPlace() {
  if (!activeLocation.value) return;
  const added = toggleQuickPlace(activeLocation.value.id);
  quickPlaceAnnouncement.value = `${activeLocation.value.name}${added ? '已加入快捷地点' : '已取消快捷收藏'}`;
}

function removeQuickPlace(id: number) {
  forgetQuickPlace(id);
  quickPlaceAnnouncement.value = `${campusLocationById.get(id)?.name ?? '地点'}已取消快捷收藏`;
}

function locateFacilityBuilding(locationId: number) {
  const loc = campusLocationById.get(locationId);
  if (loc) selectLocation(loc, true);
}

function departToLocation(locationId: number) {
  const destination = getCampusTravelDestination(locationId);
  if (!destination) return;
  submitTravelDestination(destination, null);
}

function confirmDepart() {
  const reg = selectedRegion.value;
  if (!reg) return;
  const destination = selectedUnmappedPlace.value
    ? getCampusInteriorDestination(reg.id, selectedUnmappedPlace.value)
    : activeLocation.value
      ? getCampusTravelDestination(activeLocation.value.id)
      : null;
  if (!destination) return;
  submitTravelDestination(destination, pickedPersonName.value);
}

function submitTravelDestination(
  destination: NonNullable<ReturnType<typeof getCampusTravelDestination>>,
  targetName: string | null,
) {
  departError.value = '';
  const resolvedPerson = targetName;
  let actualCandidates: ReturnType<typeof getCampusCharacterEncounters> | undefined;
  if (resolvedPerson !== null) {
    actualCandidates = getCampusCharacterEncounters(
      destination.regionId,
      destination.locationId,
      destination.unmappedPlace,
      actualPeriod.value,
    );
    if (!actualCandidates.some(entry => entry.person.name === resolvedPerson)) {
      departError.value = `「${resolvedPerson}」在当前故事时段（${periodMeta[actualPeriod.value].label}）不在此处，已保留目的地，请取消约见或回到当前时段。`;
      return;
    }
  }
  try {
    const draft = createCampusTravelDraft(destination, actualPeriod.value, resolvedPerson, undefined, actualCandidates);
    if (!writeTextToTavernInput(draft.text)) {
      departError.value = '未找到酒馆输入框，请回到酒馆后重试。';
      return;
    }
    showTavernNotice('前往行动已填入输入框。', '地图行动', 'success');
    emit('close', true);
  } catch (error) {
    departError.value = error instanceof Error ? error.message : '暂时无法填入行动，请重试。';
  }
}

function settleCabin(resetOverview: boolean) {
  clearTimeout(cabinTimer);
  cabinTimer = setTimeout(() => {
    cabinContents.value = cabinOpen.value;
    camera.resize();
    if (selectedMapRegion.value) frameRegion(selectedMapRegion.value);
    else if (resetOverview) camera.resetView(true);
  }, 270);
}

watch(cabinOpen, open => {
  clearTimeout(cabinTimer);
  if (open) cabinContents.value = true;
  else settleCabin(true);
}, { flush: 'sync' });

watch(phonePresentation, mobile => {
  facilitiesOpen.value = !mobile;
  clockOpen.value = false;
  chartExpanded.value = false;
});
function openRegionBook() {
  facilitiesOpen.value = false;
  cabinTab.value = 'places';
  if (placeFilter.value === '特别关注') resetToAllPlaces();
  toggleCabin();
}
function openFollowing() {
  facilitiesOpen.value = false;
  queries.value.places = '';
  followFilterRegion.value = null;
  placeFilter.value = '特别关注';
  cabinTab.value = 'places';
  cabinOpen.value = true;
}
function backInMap() {
  if (clockOpen.value) clockOpen.value = false;
  else if (facilitiesOpen.value) facilitiesOpen.value = false;
  else if (buildMode.value) void toggleBuildMode();
  else if (cabinOpen.value && (jobPreview.value || (selectedRegion.value && chartOrigin.value))) returnToList();
  else if (cabinOpen.value) toggleCabin();
  else requestClose();
}
function toggleCabin() {
  interruptEntranceCamera();
  if (phonePresentation.value && cabinOpen.value) {
    jobPreview.value = false;
    chartExpanded.value = false;
    if (selectedRegion.value) clearSelection();
  }
  cabinOpen.value = !cabinOpen.value;
  if (cabinOpen.value) settleCabin(true);
}

function expandToCabin() {
  cabinOpen.value = true;
  cabinTab.value = 'places';
  settleCabin(false);
}

function openBank() {
  camera.cancel();
  bankOpen.value = true;
}

function closeBank() {
  bankOpen.value = false;
  nextTick(() =>
    dialog.value
      ?.querySelector<HTMLButtonElement>('.fmap-fac-item[data-fac="bank"] .fmap-fac-main')
      ?.focus({ preventScroll: true }),
  );
}

function openShop() {
  camera.cancel();
  shopOpen.value = true;
}

function closeShop() {
  shopOpen.value = false;
  nextTick(() =>
    dialog.value
      ?.querySelector<HTMLButtonElement>('.fmap-fac-item[data-fac="shop"] .fmap-fac-main')
      ?.focus({ preventScroll: true }),
  );
}

function openJobs() {
  camera.cancel();
  jobError.value = '';
  jobsOpen.value = true;
}

function closeJobs() {
  jobsOpen.value = false;
  nextTick(() =>
    dialog.value
      ?.querySelector<HTMLButtonElement>('.fmap-fac-item[data-fac="jobs"] .fmap-fac-main')
      ?.focus({ preventScroll: true }),
  );
}

async function locateJob(id: number) {
  const place = campusLocationById.get(id);
  if (!place) return;
  jobPreview.value = phonePresentation.value;
  jobsOpen.value = false;
  await nextTick();
  if (!phonePresentation.value) cabinOpen.value = true;
  selectLocation(place, true);
}

function consultJob(job: CampusJob) {
  jobError.value = '';
  if (!writeTextToTavernInput(jobInquiryText(job))) {
    jobError.value = '未找到聊天输入框，请回到酒馆后重试。';
    return;
  }
  showTavernNotice('岗位咨询已填入输入框。', '招工启事', 'success');
  emit('close', true);
}

function openTraining() {
  camera.cancel();
  trainingOpen.value = true;
}

function closeTraining() {
  trainingOpen.value = false;
  nextTick(() =>
    dialog.value
      ?.querySelector<HTMLButtonElement>('.fmap-fac-item[data-fac="training"] .fmap-fac-main')
      ?.focus({ preventScroll: true }),
  );
}

function zoomAt(...args: Parameters<typeof camera.zoomAt>) {
  interruptEntranceCamera();
  camera.zoomAt(...args);
}

function resetView() {
  interruptEntranceCamera();
  camera.resetView();
}

function handleWheel(event: WheelEvent) {
  interruptEntranceCamera();
  camera.queueZoom(Math.exp(-Math.max(-100, Math.min(100, event.deltaY)) * 0.0025), event.clientX, event.clientY);
}

function handleRegionHover(regionId: string, event: PointerEvent) {
  if (dragging.value) return;
  focusedRegionId.value = null;
  hoveredId.value = event.pointerType === 'touch' ? null : regionId;
}

function handleRegionFocus(regionId: string, event: FocusEvent) {
  const keyboardFocus = (event.currentTarget as Element).matches(':focus-visible');
  focusedRegionId.value = keyboardFocus ? regionId : null;
  if (keyboardFocus) hoveredId.value = null;
}

function handleCanvasPointerLeave() {
  hoveredId.value = null;
}

function handleBuildContextMenu(event: MouseEvent) {
  if (buildMode.value) {
    event.preventDefault();
    buildLayer.value?.inspect();
  }
}

function pointerDown(event: PointerEvent) {
  interruptEntranceCamera();
  if (event.button !== 0 || !mapReady.value) return;
  camera.cancel();
  moved = pointers.size > 0;
  pointers.set(event.pointerId, { x: event.clientX, y: event.clientY, startX: event.clientX, startY: event.clientY });
}

function pointerMove(event: PointerEvent) {
  const previous = pointers.get(event.pointerId);
  if (!previous) return;
  if (previous.x === event.clientX && previous.y === event.clientY) return;
  const other = [...pointers.entries()].find(([id]) => id !== event.pointerId)?.[1];
  const dx = event.clientX - previous.x;
  const dy = event.clientY - previous.y;
  const threshold = phonePresentation.value && event.pointerType === 'touch' ? 8 : 2;
  if (Math.abs(event.clientX - previous.startX) + Math.abs(event.clientY - previous.startY) > threshold) moved = true;
  if (moved) {
    hoveredId.value = null;
    focusedRegionId.value = null;
    dragging.value = true;
    if (event.type === 'pointermove') viewport.value?.setPointerCapture(event.pointerId);
  }
  if (other) {
    const before = Math.hypot(previous.x - other.x, previous.y - other.y);
    const after = Math.hypot(event.clientX - other.x, event.clientY - other.y);
    if (before > 1) {
      camera.queueZoom(after / before, (other.x + event.clientX) / 2, (other.y + event.clientY) / 2);
    }
  } else if (moved) {
    camera.queuePan(dx, dy);
  }
  previous.x = event.clientX;
  previous.y = event.clientY;
}

function pointerUp(event: PointerEvent) {
  if (event.type === 'lostpointercapture' && event.target !== viewport.value && viewport.value?.hasPointerCapture(event.pointerId)) return;
  if (event.type === 'pointerup' && pointers.has(event.pointerId)) {
    pointerMove(event);
    if (buildMode.value && !moved && event.button === 0 && !(event.target as Element)?.closest('.fmap-pin')) buildLayer.value?.tap(event);
  }
  pointers.delete(event.pointerId);
  if (viewport.value?.hasPointerCapture(event.pointerId)) viewport.value.releasePointerCapture(event.pointerId);
  if (pointers.size === 0) dragging.value = false;
}

function handleKeydown(event: KeyboardEvent) {
  if (event.key === 'Escape') {
    event.preventDefault();
    if (buildMode.value) {
      if (!buildLayer.value?.inspect()) void toggleBuildMode();
    } else if (phonePresentation.value) backInMap();
    else requestClose();
    return;
  }
  if (!(event.target as Element | null)?.closest('.fmap-canvas')) return;
  const focusedRegion = (event.target as Element).closest<SVGGElement>('[data-hit-region]');
  if (focusedRegion) {
    hoveredId.value = null;
    focusedRegionId.value = focusedRegion.dataset.hitRegion ?? null;
  }
  if (event.key === '+' || event.key === '=') {
    event.preventDefault();
    zoomAt(zoom.value * 1.25);
  } else if (event.key === '-') {
    event.preventDefault();
    zoomAt(zoom.value / 1.25);
  } else if (event.key === '0') {
    event.preventDefault();
    resetView();
  } else if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(event.key)) {
    interruptEntranceCamera();
    event.preventDefault();
    camera.moveBy(
      event.key === 'ArrowLeft' ? 60 : event.key === 'ArrowRight' ? -60 : 0,
      event.key === 'ArrowUp' ? 60 : event.key === 'ArrowDown' ? -60 : 0,
    );
  }
}

function handleDialogPointerDown(event: PointerEvent) {
  if (clockOpen.value && !(event.target as Element).closest('.chart-period,.chart-time-menu,.chart-return')) clockOpen.value = false;
  focusedRegionId.value = null;
  handleMapInteraction(event);
}

function handleMapInteraction(event: MouseEvent) {
  if (!(event.target as Element).closest('.amami-map-entrance')) interruptEntranceCamera();
}

function interruptEntranceCamera() {
  if (entranceVisible.value && mapRevealed.value) completeMapEntrance();
}

function completeMapEntrance() {
  entranceVisible.value = false;
  entranceCanvas.value = null;
  nextTick(() => {
    const root = dialog.value;
    if (!root) return;
    const active = (root.getRootNode() as ShadowRoot).activeElement ?? root.ownerDocument.activeElement;
    if (!active || active === root.ownerDocument.body || active.closest('.amami-map-entrance')) {
      root.querySelector<HTMLElement>('.chart-return,.fmap-return-plate')?.focus({ preventScroll: true });
    }
  });
}

function syncMotionPreference() {
  reducedMotion.value = motionPreference?.matches ?? false;
}

function requestClose() {
  if (closing.value) return;
  camera.cancel();
  closing.value = true;
  if (reducedMotion.value) emit('close');
  else closeTimer = setTimeout(() => emit('close'), 180);
}

async function loadArtwork() {
  if (loadError.value) artworkAttempt.value++;
  loadError.value = '';
  const survey = needsSurvey.value;
  try {
    if (survey) {
      await Promise.all([
        nextTick(() => artworkImage.value?.decode()),
        loadOceanMask().then(url => createCampusImage(url).decode()),
        loadBlueprint(),
      ]);
      if (!disposed) surveyReady.value = true;
      return;
    }
    const scene = await (painting ??= createCampusScene(props.frameElement!.ownerDocument, () => disposed || closing.value)
      .finally(() => { painting = undefined; }));
    if (!disposed && scene) landscape.value = scene;
  } catch (error) {
    if (!disposed && survey === needsSurvey.value) loadError.value = error instanceof Error ? error.message : '请重试或重新打开地图。';
  }
}

onMounted(async () => {
  const frame = props.frameElement;
  if (!frame) return;
  const targetDocument: Document = frame.ownerDocument;
  cabinOpen.value = !phonePresentation.value && frame.clientWidth > compactMapWidth && !usesMobileCabin(frame);
  portalHost = targetDocument.createElement('div');
  portalHost.className = 'amami-campus-map-portal';
  const shadow = portalHost.attachShadow({ mode: 'open' });
  let sheet = campusStyleSheets.get(targetDocument);
  if (!sheet) {
    sheet = new (targetDocument.defaultView! as Window & typeof globalThis).CSSStyleSheet();
    sheet.replaceSync(campusFlagshipStyles + '\n' + campusEntranceStyles);
    campusStyleSheets.set(targetDocument, sheet);
  }
  shadow.adoptedStyleSheets = [sheet];
  const mount = targetDocument.createElement('div');
  mount.classList.toggle('is-midnight-ui', isMidnightMode.value);
  mount.classList.toggle('theme-midnight', isMidnightMode.value);
  shadow.append(mount);
  frame.append(portalHost);
  portalTarget.value = mount;
  void loadArtwork();
  if (phonePresentation.value) void nextTick(() => {
    const strip = film.value;
    const here = strip?.querySelector<HTMLElement>('[aria-current="location"]');
    if (strip && here) strip.scrollLeft = here.offsetLeft - (strip.clientWidth - here.offsetWidth) / 2;
  });
  motionPreference = targetDocument.defaultView?.matchMedia('(prefers-reduced-motion: reduce)') ?? null;
  syncMotionPreference();
  if (reducedMotion.value) {
    entranceVisible.value = false;
    mapCovered.value = true;
    mapRevealed.value = true;
  }
  motionPreference?.addEventListener('change', syncMotionPreference);
  await nextTick();
  if (disposed) return;

  dialog.value
    ?.querySelector<HTMLElement>(entranceVisible.value ? '.amami-map-entrance' : '.chart-return,.fmap-return-plate')
    ?.focus({ preventScroll: true });

  let initialized = false;
  const refreshSize = () => {
    const previous = initialized ? camera.captureView() : null;
    if (!camera.resize()) return;
    initialized = true;
    if (!previous || (entranceVisible.value && !mapRevealed.value)) {
      // The projector lands on this exact view. Do not run a second zoom after the handoff.
      openingView(false);
    } else if (buildMode.value) {
      camera.restoreView(previous, false);
    } else if (selectedMapRegion.value) {
      frameRegion(selectedMapRegion.value, false);
    } else if (viewportSize.value.width > compactMapWidth) {
      camera.resetView(false);
    } else if (previous.viewportSize.width <= compactMapWidth) {
      camera.restoreView(previous, false);
    } else {
      camera.resetView(false);
    }
  };
  observer = new ResizeObserver(refreshSize);
  if (viewport.value) observer.observe(viewport.value);
  refreshSize();
});

onBeforeUnmount(() => {
  disposed = true;
  clearTimeout(closeTimer);
  motionPreference?.removeEventListener('change', syncMotionPreference);
  camera.dispose();
  observer?.disconnect();
  clearTimeout(cabinTimer);
  artworkImage.value?.removeAttribute('src');
  pointers.clear();
  portalHost?.remove();
});
</script>
