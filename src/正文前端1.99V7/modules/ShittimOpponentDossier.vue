<template>
  <section :class="phonePresentation ? 'hh-page pocket-report' : ['shittim-dossier', `is-${detailTab}`, { 'show-art': detailTab === 'stats' && !parametersExpanded }]" :aria-labelledby="titleId">
    <div v-if="phonePresentation" class="report-surface" :style="pocketBadge(affiliation)" :inert="challengeModalOpen || gallery" @keydown.esc.stop.prevent="backFromReport">
      <header class="report-head">
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="m12 2 9 5v10l-9 5-9-5V7Zm0 20V12l9-5M3 7l9 5M8 4.3l9 5V14"/>
        </svg>
        <h3 :id="titleId">{{ detailTab === 'stats' ? '对手情报' : contact.name }}</h3>
        <span class="report-presence" :class="{ present: isPresent }">{{ presenceText }}</span>
        <button class="field-back" type="button" @click="backFromReport">
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M10 5 3 12l7 7M3 12h17"/></svg>返回
        </button>
      </header>
      <PocketDossierStage v-show="detailTab === 'stats'" :key="contact.name" :contact="contact"
        :affiliation="affiliation" :stats="stats" :can-view="!!profile?.portraitUrl && !unavailable" @view="gallery = true">
        <img v-for="layer in layers" :key="layer.key" :src="layer.src" :class="{ visible: layer.src === portrait?.src }"
          alt="" decoding="async" draggable="false" @load="layer.load" @error="layer.error" />
        <CrowdPortrait v-if="unavailable || !profile?.portraitUrl" />
      </PocketDossierStage>
      <div v-if="detailTab === 'stats' && opponentExperience" class="report-reward">
        <svg viewBox="0 0 22 22" fill="currentColor" aria-hidden="true">
          <path v-if="opponentFirstWinCleared" d="M1 11 4 8l5 5 9-10 3 3L9 19Z"/>
          <path v-else d="M11 0l3 7 8 1-6 6 2 8-7-5-7 5 2-8-6-6 8-1Z"/>
        </svg>
        {{ opponentFirstWinCleared ? '已首胜' : '胜场经验' }}
        <b>首胜 +{{ formatNumber(opponentExperience.firstWinXp) }}</b>
        <b>复战 +{{ formatNumber(opponentExperience.repeatXp) }}</b>
      </div>
      <div v-if="detailTab === 'skills'" class="report-catalog" :class="{ reading: readingSkill }">
        <div ref="skillStrip" class="report-index" data-panel-scroll @pointerdown="beginMousePan">
          <button v-for="(skill, index) in skills" :key="index" type="button" :aria-pressed="selectedSkillIndex === index" @click="openSkill(index)">
            <ShittimSkillGlyph :type="skill.type"/>
            <span><strong>{{ skill.name }}</strong><small>{{ skill.type }} · 消耗 {{ skill.cost }}</small></span>
            <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="m7 3 7 7-7 7"/></svg>
          </button>
          <p v-if="!skills.length">暂无技能情报</p>
        </div>
        <div v-if="activeSkill" :key="selectedSkillIndex" class="report-brief" data-panel-scroll @pointerdown="beginMousePan">
          <div class="report-pager">
            <button class="hh-key" type="button" :disabled="!selectedSkillIndex" @click="openSkill(selectedSkillIndex - 1)">上一项</button>
            <b>{{ selectedSkillIndex + 1 }} / {{ skills.length }}</b>
            <button class="hh-key" type="button" :disabled="selectedSkillIndex >= skills.length - 1" @click="openSkill(selectedSkillIndex + 1)">下一项</button>
          </div>
          <article>
            <h4>{{ activeSkill.name }}</h4>
            <p>{{ activeSkill.effect }}</p>
            <dl>
              <div v-for="item in activeSkillMetrics" :key="item.label"><dt>{{ item.label }}</dt><dd>{{ item.value }}</dd></div>
            </dl>
            <p v-if="activeSkill.damageFormula !== '无'"><b>伤害公式</b>{{ activeSkill.damageFormula }}</p>
            <p v-if="activeSkill.buffs !== '无'"><b>附加效果</b>{{ activeSkill.buffs }}</p>
          </article>
        </div>
      </div>
      <footer class="report-footer">
        <p v-if="battleNotice" role="status">{{ battleNotice }}</p>
        <button type="button" :aria-pressed="detailTab === 'stats'" @click="detailTab = 'stats'">
          <PocketFileGlyph kind="stats"/>属性
        </button>
        <button type="button" :aria-pressed="detailTab === 'skills'" @click="detailTab = 'skills'; readingSkill = false">
          <PocketFileGlyph kind="skills"/>技能 <b>{{ skills.length }}</b>
        </button>
        <button class="hh-main" type="button" :class="{ 'is-locked': contact.duelLock }" :disabled="launchDisabled" @click="handleLaunchClick">
          <DuelLock v-if="contact.duelLock" />
          <svg v-else viewBox="0 0 24 24" stroke="currentColor" fill="none" stroke-width="1.8" aria-hidden="true">
            <path d="M3 3l4 1 11 12-2 2L4 7ZM21 3l-4 1-5 6m8-3-6 6M3 21l7-7m-7 0 7 7m4 0 7-7m-4 3 4 4"/>
          </svg>
          {{ launchText }}
        </button>
      </footer>
    </div>
    <template v-else>
    <header class="shittim-topline">
      <h3 :id="titleId" class="shittim-brand">
        <AmamiMark v-phone-mark-name="phonePresentation" aria-hidden="true" /><span class="shittim-brand-root">什亭之匣</span
        ><i class="shittim-brand-sep" aria-hidden="true">/</i><strong class="shittim-brand-page">对手情报</strong>
      </h3>
      <button type="button" class="shittim-close" @click="emit('close')">
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M10.5 6.5 5 12l5.5 5.5M5.5 12H19" /></svg
        ><span>返回正文</span>
      </button>
    </header>

    <div class="shittim-dossier-stage">
      <div
        class="shittim-portrait"
        :class="{ 'is-unavailable': unavailable || !profile?.portraitUrl }"
        aria-hidden="true"
      >
        <svg class="portrait-disc" viewBox="0 0 600 600" fill="none" aria-hidden="true">
          <circle cx="300" cy="300" r="271" fill="#81ffff" opacity=".14"/>
          <circle cx="300" cy="300" r="223" stroke="#77faff" stroke-dasharray="188 514" stroke-width="13" opacity=".56"/>
          <circle cx="300" cy="300" r="274" stroke="white" stroke-dasharray="106 12 4 8" stroke-width="2" opacity=".6"/>
          <path d="M25 245 115 55 136 56ZM523 544 581 351 599 337Z" fill="#73faff" />
        </svg>
        <img
          v-for="layer in layers"
          :key="layer.key"
          :src="layer.src"
          :class="{ 'is-visible': layer.src === portrait?.src }"
          alt=""
          decoding="async"
          @load="layer.load"
          @error="layer.error"
        />
        <CrowdPortrait v-if="unavailable || !profile?.portraitUrl" class="shittim-portrait-fallback" />
      </div>

      <div class="shittim-identity-ribbon">
        <svg class="shittim-ribbon-shape" viewBox="0 0 820 172" preserveAspectRatio="none" aria-hidden="true">
          <path d="M0 23 817 4 634 147 0 172Z" fill="#0058ed"/>
          <path d="M0 17 784 1 648 143 0 165Z" fill="var(--sheet)" />
          <path d="M0 0 423 8 0 27Z" fill="#44ffff"/>
          <path d="M0 10 293 10 0 16Z" fill="#ff1f65"/>
          <path d="M415 11 520 7 279 153 239 156ZM578 6H693L468 150 444 151Z" fill="#2ab9ff" opacity=".13"/>
          <path d="M100 161 676 117 543 154 656 139 805 5 753 91 644 156Z" fill="#47f4ff" />
          <path d="M726 1 603 138 628 120ZM828 44 686 150 737 101Z" fill="#09cbff"/>
          <path d="M151 164Q546 153 743 52" fill="none" stroke="#489af9" stroke-width="1.5"/>
          <path d="M608 110H663L648 114Z" fill="#ff5874"/>
        </svg>
        <div class="shittim-identity-copy">
          <p class="shittim-affiliation">{{ affiliation }}</p>
          <h4 :class="{ 'is-long': contact.name.length > 7 }">{{ contact.name }}</h4>
          <div class="shittim-identity-values">
            <span class="shittim-level"
              ><small>Lv</small><strong>{{ formatNumber(stats?.level ?? contact.level) }}</strong></span
            >
            <div class="shittim-capacity">
              <span>耐力上限</span><b>{{ formatNumber(stats?.endurance) }}</b
              ><i></i>
            </div>
            <div class="shittim-capacity is-pleasure">
              <span>快感上限</span><b>{{ formatNumber(stats?.pleasure) }}</b
              ><i></i>
            </div>
          </div>
        </div>
      </div>

      <div class="shittim-intelligence">
        <nav class="shittim-detail-tabs" aria-label="对手情报内容">
          <button
            type="button"
            :class="{ 'is-active': detailTab === 'stats' }"
            :aria-pressed="detailTab === 'stats'"
            @click="detailTab = 'stats'"
          >
            <svg viewBox="0 0 240 48" preserveAspectRatio="none" aria-hidden="true">
              <path class="tab-paper" d="M13 0H240L227 48H0Z" />
              <path class="tab-edge" d="M13 2H238L226 46" />
            </svg>
            <small>01</small><span>属性情报</span><b aria-hidden="true">›</b>
          </button>
          <button
            type="button"
            :class="{ 'is-active': detailTab === 'skills' }"
            :aria-pressed="detailTab === 'skills'"
            @click="detailTab = 'skills'"
          >
            <svg viewBox="0 0 240 48" preserveAspectRatio="none" aria-hidden="true">
              <path class="tab-paper" d="M13 0H240L227 48H0Z" />
              <path class="tab-edge" d="M13 2H238L226 46" />
            </svg>
            <small>02</small><span>技能档案</span><b>{{ skills.length }}</b>
          </button>
        </nav>

        <div v-if="detailTab === 'stats'" class="shittim-stats-layout shittim-page-enter">
          <div class="shittim-profile-record">
            <div class="shittim-relation-line">
              <span>关系</span><strong>{{ contact.relationType }}</strong
              ><b
                >好感 <em>{{ contact.affection }}</em></b
              >
            </div>
            <div v-if="opponentExperience" class="shittim-xp-bounty" :class="{ 'is-cleared': opponentFirstWinCleared }">
              <svg class="shittim-xp-paper" viewBox="0 0 600 44" preserveAspectRatio="none" aria-hidden="true">
                <defs>
                  <linearGradient :id="`${titleId}-xp-bg`" x1="0" y1="0" x2="1" y2="0">
                    <stop offset="0%" stop-color="#061466" stop-opacity=".9" />
                    <stop offset="76%" stop-color="#0b2896" stop-opacity=".52" />
                    <stop offset="100%" stop-color="#0b2896" stop-opacity="0" />
                  </linearGradient>
                </defs>
                <path d="M8 0H600L591 44H0Z" :fill="`url(#${titleId}-xp-bg)`" />
                <path d="M8 0H12L4 44H0Z" :fill="opponentFirstWinCleared ? '#42f3ee' : '#f5fa88'" />
                <path d="M5 43H588" stroke="#54f4f4" stroke-opacity=".24" stroke-width="1" />
              </svg>
              <span class="shittim-xp-badge">
                <svg viewBox="0 0 20 20" aria-hidden="true">
                  <path
                    v-if="opponentFirstWinCleared"
                    d="M4.5 10.5 8.2 14.2 15.8 6.2"
                    fill="none"
                    stroke="currentColor"
                    stroke-width="2.4"
                    stroke-linecap="round"
                    stroke-linejoin="round"
                  />
                  <path
                    v-else
                    d="M10 2.2 12.1 7.6 17.8 8.1 13.4 11.8 14.8 17.4 10 14.3 5.2 17.4 6.6 11.8 2.2 8.1 7.9 7.6Z"
                    fill="currentColor"
                  />
                </svg>
                <span>{{ opponentFirstWinCleared ? '已首胜' : '胜场经验' }}</span>
              </span>
              <span class="shittim-xp-values">
                <strong v-if="!opponentFirstWinCleared">首胜 +{{ formatNumber(opponentExperience.firstWinXp) }}</strong>
                <strong v-else>复战 +{{ formatNumber(opponentExperience.repeatXp) }}</strong>
                <em>{{
                  opponentFirstWinCleared
                    ? `首胜 ${formatNumber(opponentExperience.firstWinXp)}`
                    : `复战 +${formatNumber(opponentExperience.repeatXp)}`
                }}</em>
              </span>
            </div>
            <p v-if="stats?.note || contact.skillFamily">{{ stats?.note || `擅长技能系：${contact.skillFamily}` }}</p>
          </div>

          <section class="shittim-skill-overview" aria-label="技能概览">
            <svg class="shittim-overview-paper" viewBox="0 0 600 320" preserveAspectRatio="none" aria-hidden="true">
              <defs>
                <linearGradient :id="`${titleId}-overview-bg`" x1="0" y1="0" x2="0.15" y2="1">
                  <stop offset="0%" stop-color="#081678" stop-opacity=".95" />
                  <stop offset="100%" stop-color="#030741" stop-opacity=".94" />
                </linearGradient>
              </defs>
              <path
                d="M16 0H600V300L578 320H0V18Z"
                :fill="`url(#${titleId}-overview-bg)`"
                stroke="#4ce8f8"
                stroke-opacity=".3"
                stroke-width="1.5"
              />
              <path d="M16 0H600V4H12Z" fill="#2dece9" />
              <path d="M16 0H58L54 4H12Z" fill="#ff354f" />
            </svg>
            <header>
              <h5>技能概览</h5>
              <span>{{ skills.length }} 项</span>
            </header>
            <div v-if="skills.length" class="shittim-skill-slots">
              <button
                v-for="(skill, index) in overviewSkills"
                :key="`${skill.name}-${index}`"
                type="button"
                @click="openSkill(index)"
              >
                <ShittimSkillGlyph :type="skill.type" /><span>{{ skill.name }}</span
                ><b aria-hidden="true">›</b>
              </button>
            </div>
            <p v-else class="shittim-quiet-empty">暂无技能情报</p>
            <button v-if="skills.length" class="shittim-all-skills" type="button" @click="detailTab = 'skills'">
              查看完整技能档案
              <span aria-hidden="true">
                <svg display="block" width="1em" height="1em" viewBox="0 0 16 16" fill="none" stroke="currentColor">
                  <path d="M3.5 12.5l9-9m-6 0h6v6" />
                </svg>
              </span>
            </button>
          </section>

          <div class="shittim-parameters">
            <ShittimParameterBars
              :stats="stats"
              :expanded="parametersExpanded"
              @toggle="parametersExpanded = !parametersExpanded"
            />
          </div>
        </div>

        <div v-else-if="skills.length" class="shittim-skills-layout shittim-page-enter">
          <section class="shittim-skill-catalog" aria-label="技能列表">
            <header>
              <h5>技能目录</h5>
              <span class="shittim-catalog-cost-label">消耗</span>
              <span class="shittim-catalog-swipe-label">左右滑动选择</span>
            </header>
            <div ref="skillStrip" class="shittim-skill-list">
              <button
                v-for="(skill, index) in skills"
                :key="`${skill.name}-${index}`"
                type="button"
                :class="{ 'is-active': selectedSkillIndex === index }"
                :aria-pressed="selectedSkillIndex === index"
                @click="openSkill(index)"
              >
                <svg class="shittim-skill-selection" viewBox="0 0 600 64" preserveAspectRatio="none" aria-hidden="true">
                  <path class="selection-paper" d="M12 1H598L584 63H0Z" />
                  <path class="selection-edge" d="M12 2H597L584 62" />
                </svg>
                <span class="shittim-skill-order">{{ String(index + 1).padStart(2, '0') }}</span>
                <ShittimSkillGlyph class="shittim-skill-glyph" :type="skill.type" />
                <span class="shittim-skill-name"
                  ><strong>{{ skill.name }}</strong
                  ><small>{{ skill.type }}</small></span
                >
                <span class="shittim-skill-cost">{{ skill.cost }}</span>
              </button>
            </div>
          </section>

          <section
            v-if="activeSkill"
            :key="selectedSkillIndex"
            class="shittim-skill-analysis"
            aria-label="技能详情"
            aria-live="polite"
          >
            <svg class="shittim-analysis-paper" viewBox="0 0 600 640" preserveAspectRatio="none" aria-hidden="true">
              <defs>
                <linearGradient :id="`${titleId}-analysis-bg`" x1="0" y1="0" x2="0.12" y2="1">
                  <stop offset="0%" stop-color="#081578" stop-opacity=".96" />
                  <stop offset="100%" stop-color="#030744" stop-opacity=".95" />
                </linearGradient>
              </defs>
              <path
                d="M20 0H600V614L566 640H0V26Z"
                :fill="`url(#${titleId}-analysis-bg)`"
                stroke="#4ce8f8"
                stroke-opacity=".32"
                stroke-width="1.5"
              />
              <path d="M20 0H600V5H15Z" fill="#2dece9" />
              <path d="M20 0H76L71 5H15Z" fill="#ff354f" />
            </svg>
            <header>
              <span
                >{{ activeSkill.type }} <i>/ {{ String(selectedSkillIndex + 1).padStart(2, '0') }}</i></span
              ><ShittimSkillGlyph :type="activeSkill.type" />
              <h5>{{ activeSkill.name }}</h5>
            </header>
            <div class="shittim-skill-analysis-scroll">
              <p class="shittim-skill-effect">{{ activeSkill.effect }}</p>
              <dl class="shittim-skill-metrics">
                <div v-for="item in activeSkillMetrics" :key="item.label">
                  <dt>{{ item.label }}</dt>
                  <dd>{{ item.value }}</dd>
                </div>
              </dl>
              <div v-if="activeSkill.damageFormula !== '无'" class="shittim-skill-formula">
                <span>伤害公式</span>
                <p>{{ activeSkill.damageFormula }}</p>
              </div>
              <div v-if="activeSkill.buffs !== '无'" class="shittim-skill-formula">
                <span>附加效果</span>
                <p>{{ activeSkill.buffs }}</p>
              </div>
            </div>
          </section>
        </div>
        <div v-else class="shittim-empty shittim-page-enter">
          <strong>暂无技能情报</strong>
          <p v-if="contact.skillFamily">擅长 {{ contact.skillFamily }}</p>
        </div>
      </div>
    </div>

    <footer class="shittim-dossier-footer">
      <button class="shittim-back" type="button" @click="emit('back')">
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M10.5 6.5 5 12l5.5 5.5M5.5 12H19" /></svg
        ><span>人物列表</span>
      </button>
      <p v-if="battleNotice" class="shittim-launch-notice" role="status">{{ battleNotice }}</p>
      <p v-else class="shittim-guide">{{ presenceText }}</p>
      <button
        class="shittim-launch"
        type="button"
        :class="{ 'is-locked': contact.duelLock }"
        :disabled="launchDisabled"
        @pointerenter="!launchDisabled && prewarmBattleEntrance()"
        @focus="prewarmBattleEntrance"
        @click="handleLaunchClick"
      >
        <svg viewBox="0 0 310 70" preserveAspectRatio="none" aria-hidden="true">
          <path class="launch-paper" d="M20 0H310L290 70H0Z" fill="currentColor" />
          <path class="launch-sheen" d="M188 0H228L208 70H168Z" fill="#ffffff" opacity=".24" />
          <path class="launch-slash" d="M20 0H28L8 70H0Z" fill="#ff354f" />
          <DuelLock v-if="contact.duelLock" x="233" y="15" width="40" height="40" color="#041251" />
          <g v-else>
            <path class="launch-arrow" d="m247 17 27 17-27 18 9-18Z" fill="#041251" />
            <path class="launch-arrow-echo" d="m233 22 16 12-16 12 6-12Z" fill="#041251" opacity=".45" />
          </g>
        </svg>
        <span><strong>{{ launchText }}</strong></span>
      </button>
    </footer>

    </template>
    <div v-if="phonePresentation && gallery && profile?.portraitUrl" class="report-gallery" role="dialog" aria-modal="true" aria-label="立绘鉴赏">
      <PortraitGallery :src="profile.portraitUrl" :name="contact.name" @close="gallery = false"/>
    </div>
    <div
      v-if="challengeModalOpen && !contact.duelLock"
      class="shittim-note-backdrop"
      role="dialog"
      aria-modal="true"
      :aria-labelledby="`${titleId}-note-title`"
      @click.self="closeChallengeModal"
      @keydown.esc.stop.prevent="closeChallengeModal"
    >
      <section class="shittim-note-dialog" :data-panel-scroll="phonePresentation ? '' : null">
        <header class="shittim-note-header">
          <div class="shittim-note-heading">
            <span class="shittim-note-status" :class="{ 'is-present': Boolean(isPresent) }">
              <svg viewBox="0 0 16 16" fill="none" aria-hidden="true">
                <circle cx="8" cy="8" r="3.4" fill="currentColor" />
                <circle cx="8" cy="8" r="6.4" stroke="currentColor" stroke-width="1.3" stroke-opacity=".45" />
              </svg>
              <span>{{ isPresent ? '同场在侧 · 当面挑战' : '不在当前场景 · 线上约战' }}</span>
            </span>
            <h4 :id="`${titleId}-note-title`">开打前要对「{{ contact.name }}」说点什么吗？</h4>
          </div>
          <button
            type="button"
            class="shittim-note-close"
            aria-label="取消发起"
            @click="closeChallengeModal"
          >
            <svg viewBox="0 0 20 20" fill="none" aria-hidden="true">
              <path d="m5 5 10 10M15 5 5 15" stroke="currentColor" stroke-width="2" stroke-linecap="round" />
            </svg>
          </button>
        </header>

        <p v-if="!phonePresentation" class="shittim-note-hint">
          可以放一句垃圾话、挑衅台词，或自己写个开战起因与地点；留空也会由剧情自然接上。
        </p>

        <div class="shittim-note-field">
          <textarea
            ref="challengeNoteInputRef"
            aria-label="战前留言"
            v-model="challengeNoteDraft"
            rows="3"
            maxlength="160"
            placeholder="例如：借旧校舍天台讨教两招，输了下午替我买冰咖啡……"
            @keydown.ctrl.enter.prevent="submitChallengeWithNote"
            @keydown.meta.enter.prevent="submitChallengeWithNote"
          ></textarea>
          <span class="shittim-note-count">{{ challengeNoteDraft.length }} / 160</span>
        </div>

        <footer class="shittim-note-actions">
          <button
            type="button"
            class="shittim-note-btn is-primary"
            :disabled="battlePending"
            @click="submitChallengeWithNote"
          >
            <svg viewBox="0 0 20 20" fill="none" aria-hidden="true">
              <path d="M4 10h11m-4.5-4.5L15 10l-4.5 4.5" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" />
            </svg>
            <span>{{ challengeNoteDraft.trim() ? '带着这话开打' : '直接开打' }}</span>
          </button>
          <div class="shittim-note-secondary-row">
            <button
              v-if="!phonePresentation || challengeNoteDraft.trim()"
              type="button"
              class="shittim-note-btn is-secondary"
              :disabled="battlePending"
              @click="launchWithoutNote"
            >
              不需要，直接开始
            </button>
            <button
              type="button"
              class="shittim-note-btn is-muted"
              :disabled="battlePending"
              @click="disableNotePromptAndLaunch"
            >
              以后都不需要
            </button>
          </div>
        </footer>
      </section>
    </div>
  </section>
</template>

<script lang="ts">
import { onBeforeUnmount, onMounted, shallowRef, watch } from 'vue';
import { resolveLedgerStateAt } from '../state/ledger-store';

export function useOpponentFirstWins(battlePending: () => boolean) {
  const names = shallowRef<Set<string>>();
  const invalidate = () => { names.value = undefined; };
  watch(battlePending, invalidate, { flush: 'sync' });
  const listeners: { stop(): void }[] = [];
  onMounted(() => {
    window.addEventListener('mvu-data-updated', invalidate);
    if (typeof eventOn === 'function') {
      for (const event of [tavern_events.CHAT_CHANGED, 'chatLoaded', tavern_events.MESSAGE_SWIPED,
        tavern_events.MESSAGE_SWIPE_DELETED, tavern_events.MESSAGE_DELETED, tavern_events.MESSAGE_UPDATED,
        tavern_events.MESSAGE_RECEIVED, 'mag_before_message_update']) listeners.push(eventOn(event, invalidate));
    }
  });
  onBeforeUnmount(() => {
    window.removeEventListener('mvu-data-updated', invalidate);
    listeners.forEach(listener => listener.stop());
  });
  return (name: string) => {
    if (!names.value) {
      try {
        names.value = new Set(resolveLedgerStateAt('latest')?.experience?.firstWinOpponents);
      } catch {
        return false;
      }
    }
    return names.value.has(name);
  };
}
</script>

<script setup lang="ts">
import { CrowdPortrait } from '../vector/crowd-portrait';
import DuelLock from '../vector/DuelLock.vue';
import { usePhonePresentation, vPhoneMarkName } from '../fullscreen/fullscreen-controller';
import { prewarmBattleEntrance } from '../map/shared-three-loader';
import { defineSyncedAsyncComponent } from '../engine/style-sync';
import PocketDossierStage from './PocketDossierStage.vue';
import { beginMousePan } from '../mobile/reader-pan';
import { createPortraitSwitch } from '../engine/portrait-switch';
import { computed, nextTick, ref, useId } from 'vue';
import {
  isManualDuelNotePromptEnabled,
  setManualDuelNotePromptEnabled,
} from '../battle/manual-duel-preferences';
import AmamiMark from '../vector/AmamiMark.vue';
import ShittimParameterBars from '../vector/ShittimParameterBars.vue';
import ShittimSkillGlyph from '../vector/ShittimSkillGlyph.vue';
import PocketFileGlyph from './PocketFileGlyph.vue';
import { pocketBadge } from './pocket-badge';
import { resolveCharacterSkillEntries } from '../character-skills.compact';
import { resolveRelationshipBattleStats, resolveRelationshipProfile } from '../mobile/relationship-runtime';
import type { RelationshipContact } from '../mobile/relationship-runtime';
import { resolveOpponentExperienceEntry } from '../progression/opponent-experience';

const phonePresentation = usePhonePresentation();
const PortraitGallery = defineSyncedAsyncComponent(
  () => import(/* webpackChunkName: "portrait-gallery" */ '../stage/PortraitGallery.vue'),
);
const gallery = ref(false);
const readingSkill = ref(false);

const props = defineProps<{
  contact: RelationshipContact;
  isPresent?: boolean;
  hasFirstWin: (name: string) => boolean;
  battlePending: boolean;
  battleNotice: string | null;
}>();
const emit = defineEmits<{ close: []; back: []; start: [challengeNote?: string] }>();
const titleId = `shittim-dossier-${useId()}`;
const detailTab = ref<'stats' | 'skills'>('stats');
const selectedSkillIndex = ref(0);
const parametersExpanded = ref(true);
const skillStrip = ref<HTMLElement>();
const challengeModalOpen = ref(false);
const presenceText = computed(() => props.isPresent ? '当前在场' : props.contact.duelLock ? '不在场' : '线上约战');
const launchDisabled = computed(() => props.battlePending || !!props.contact.duelLock);
const launchText = computed(() => props.contact.duelLock || (props.battlePending ? '正在发起…' : '发起性斗'));
const challengeNoteDraft = ref('');
const challengeNoteInputRef = ref<HTMLTextAreaElement | null>(null);
const profile = computed(() => resolveRelationshipProfile(props.contact.name));
const { layers, visible: portrait, unavailable } = createPortraitSwitch(
  () => profile.value?.portraitUrl ? { src: profile.value.portraitUrl, label: props.contact.name } : null,
  () => null,
);
const stats = computed(() => resolveRelationshipBattleStats(props.contact.name, profile.value));
const affiliation = computed(
  () =>
    profile.value?.affiliation ||
    (props.contact.faction !== '未分组' ? props.contact.faction : '') ||
    stats.value?.faction ||
    '所属未登记',
);
const skills = computed(() =>
  resolveCharacterSkillEntries([props.contact.name, stats.value?.name ?? '', ...(profile.value?.names ?? [])]),
);
const opponentExperience = computed(() => {
  const candidates = [props.contact.name, stats.value?.name ?? '', ...(profile.value?.names ?? [])];
  for (const name of candidates) {
    const entry = resolveOpponentExperienceEntry(name);
    if (entry) return entry;
  }
  return null;
});
const opponentFirstWinCleared = computed(() => {
  const entry = opponentExperience.value;
  return !!entry && props.hasFirstWin(entry.name);
});
const overviewSkills = computed(() => skills.value.slice(0, 6));
const activeSkill = computed(() => skills.value[selectedSkillIndex.value] ?? null);
const activeSkillMetrics = computed(() =>
  activeSkill.value === null
    ? []
    : [
        { label: '类型', value: activeSkill.value.type },
        { label: '消耗', value: activeSkill.value.cost },
        { label: '冷却', value: activeSkill.value.cooldown },
        { label: '命中', value: activeSkill.value.accuracy },
        { label: '暴击修正', value: activeSkill.value.critical },
        { label: '连击', value: activeSkill.value.combo },
      ],
);
watch(
  () => props.contact.name,
  () => {
    detailTab.value = 'stats';
    gallery.value = readingSkill.value = false;
    selectedSkillIndex.value = 0;
    parametersExpanded.value = true;
    challengeModalOpen.value = false;
    challengeNoteDraft.value = '';
  },
);
function handleLaunchClick() {
  if (launchDisabled.value) return;
  if (!isManualDuelNotePromptEnabled()) {
    emit('start');
    return;
  }
  challengeNoteDraft.value = '';
  challengeModalOpen.value = true;
  if (phonePresentation.value) return;
  void nextTick(() => {
    challengeNoteInputRef.value?.focus();
  });
}
function closeChallengeModal() {
  challengeModalOpen.value = false;
}
function submitChallengeWithNote() {
  if (props.battlePending) return;
  const note = challengeNoteDraft.value.trim();
  challengeModalOpen.value = false;
  emit('start', note || undefined);
}
function launchWithoutNote() {
  if (props.battlePending) return;
  challengeModalOpen.value = false;
  emit('start');
}
function disableNotePromptAndLaunch() {
  if (props.battlePending) return;
  setManualDuelNotePromptEnabled(false);
  challengeModalOpen.value = false;
  try {
    if (typeof toastr !== 'undefined' && typeof toastr.info === 'function') {
      toastr.info('已关闭手动性斗战前提示，可在手机设置中重新开启。');
    }
  } catch {
    // Notice is best-effort.
  }
  emit('start');
}
function backFromReport() {
  if (detailTab.value === 'skills') {
    if (readingSkill.value && !skillStrip.value?.clientWidth) readingSkill.value = false;
    else detailTab.value = 'stats';
  } else emit('back');
}
function openSkill(index: number) {
  if (phonePresentation.value) readingSkill.value = true;
  selectedSkillIndex.value = index;
  detailTab.value = 'skills';
  void nextTick(() => {
    const strip = skillStrip.value;
    if (!strip?.clientWidth) return;
    const card = strip.children[index] as HTMLElement;
    if (strip.scrollWidth > strip.clientWidth) {
      strip.scrollLeft = card.offsetLeft - (strip.clientWidth - card.offsetWidth) / 2;
    } else if (strip.scrollHeight > strip.clientHeight) {
      strip.scrollTop = card.offsetTop - (strip.clientHeight - card.offsetHeight) / 2;
    }
  });
}
function formatNumber(value: number | undefined) {
  return value === undefined ? '-' : value.toLocaleString('zh-CN');
}
</script>

<style scoped src="./shittim-opponent-dossier.css"></style>
<style scoped src="./pocket-report.css"></style>
