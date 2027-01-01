<template>
  <section class="mo-today-root" :data-theme="theme" :data-glass="glassPreset" :data-section="handheld ? section : null" aria-label="今日个人速览">
    <svg class="mo-symbols" width="0" height="0" aria-hidden="true" focusable="false">
      <defs>
        <symbol :id="uid + '-star'" viewBox="0 0 24 24"><path d="m12 2 2.6 7.4L22 12l-7.4 2.6L12 22l-2.6-7.4L2 12l7.4-2.6Z" fill="currentColor" /></symbol>
        <symbol :id="uid + '-lock'" viewBox="0 0 24 24"><path d="M7.5 10V7a4.5 4.5 0 0 1 9 0v3" /><rect x="4.5" y="10" width="15" height="11" rx="3" /><path d="M12 14v3" /></symbol>
        <symbol :id="uid + '-next'" viewBox="0 0 24 24"><path d="m9 5 7 7-7 7" /></symbol>
        <symbol :id="uid + '-down'" viewBox="0 0 24 24"><path d="m5 9 7 7 7-7" /></symbol>
        <symbol :id="uid + '-pin'" viewBox="0 0 24 24"><path d="M19 9c0 5-7 12-7 12S5 14 5 9a7 7 0 1 1 14 0Z" /><circle cx="12" cy="9" r="2.4" /></symbol>
        <symbol :id="uid + '-coin'" viewBox="0 0 24 24"><path d="m12 2 9 10-9 10-9-10Z" fill="#F7C632" stroke="#99650A" /><path d="m12 6 5 6-5 6-5-6Z" fill="#FFF275" stroke="#C38916" /></symbol>
        <symbol :id="uid + '-map'" viewBox="0 0 24 24">
          <path d="m2 12 6-3 6 3-6 3Z" fill="currentColor" fill-opacity=".3" />
          <path d="m2 12 6 3 6-3v6l-6 3-6-3Zm6 3v6m6-3 4 2 4-2v-4l-4 2-4-2" />
          <path d="M21 6c0 3-4 7-4 7s-4-4-4-7a4 4 0 1 1 8 0Z" fill="var(--mo-tile-face)" />
          <circle cx="17" cy="6" r="1.3" fill="currentColor" stroke="none" />
        </symbol>
        <symbol :id="uid + '-shittim'" viewBox="0 0 24 24">
          <path d="M4 8h14l2 2-2 10H2Z" fill="currentColor" fill-opacity=".2" /><path d="M6 10h8m-5 8h3" />
          <g transform="rotate(-16 15 6)"><ellipse cx="15" cy="6" rx="7" ry="2.7" /><ellipse cx="15" cy="6" rx="4" ry="1.1" stroke-width=".85" /></g>
          <path d="m20 1 .8 2.1 2.1.8-2.1.8L20 7l-.8-2.3-2.1-.8 2.1-.8Z" fill="#75F2EA" stroke-width=".7" />
        </symbol>
        <symbol :id="uid + '-talent'" viewBox="0 0 24 24">
          <g transform="rotate(-34 12 12)"><ellipse cx="12" cy="12" rx="10" ry="4.8" /><ellipse cx="12" cy="12" rx="4.8" ry="10" /></g>
          <path d="m12 5 1.9 5.1L19 12l-5.1 1.9L12 19l-1.9-5.1L5 12l5.1-1.9Z" fill="currentColor" stroke="none" />
          <circle cx="20" cy="6.3" r="1.6" fill="#FFE042" stroke-width=".8" />
        </symbol>
        <symbol :id="uid + '-bank'" viewBox="0 0 24 24">
          <path d="m5 4 13-2 3 4-2 10-9 6-7-6Z" fill="#FFE88A" />
          <path d="m7 6 10-1 1.3 2-1.6 7.6-6.3 4.5-4.8-4.2Z" fill="currentColor" fill-opacity=".28" />
          <path d="m12.5 7.8 3.3 4-5.2 4.2-2.7-4Z" fill="currentColor" stroke-width="1" />
        </symbol>
        <symbol :id="uid + '-shop'" viewBox="0 0 24 24">
          <path d="M4 8h14l1.5 13H2.5Z" fill="currentColor" fill-opacity=".16" /><path d="M7 10V6a4 4 0 0 1 8 0v4" />
          <path d="M5.7 13q3.8-2.5 3.8.2c0 1-2.3 2.6-3.3 3.9h3.5m4.8-5.1-3.2 3.5h4.2m-.9-2.1v4.2" stroke-width="1.4" />
          <path d="m20 2 .9 2.7 2.6.9-2.6.9L20 9l-.9-2.5-2.5-.9 2.5-.9Z" fill="#FFB6CD" stroke-width=".8" />
        </symbol>
        <symbol :id="uid + '-hex'" viewBox="0 0 24 24"><path d="m12 2 8.7 5v10L12 22l-8.7-5V7Z" /><path d="m12 6 5.2 3-1.2 6-4 2-4.7-3L8 9Z" fill="currentColor" fill-opacity=".26" /></symbol>
        <symbol :id="uid + '-heart'" viewBox="0 0 24 24"><path d="M12 20.5C9.5 18.7 2 13.8 2 8.3A5.1 5.1 0 0 1 12 6a5.1 5.1 0 0 1 10 2.3c0 5.5-7.5 10.4-10 12.2Z" fill="currentColor" fill-opacity=".22" /></symbol>
        <symbol :id="uid + '-signal'" viewBox="0 0 24 24"><path d="m10 5 1.7 4.3L16 11l-4.3 1.7L10 17l-1.7-4.3L4 11l4.3-1.7Z" fill="currentColor" fill-opacity=".22" /><path d="M16 5a8 8 0 0 1 0 12m3-15a12 12 0 0 1 0 18" /></symbol>
        <symbol :id="uid + '-gear'" viewBox="0 0 24 24"><path d="m10 3 .5-1h3l.8 2.6 2 .9 2.4-1.2 2.2 2.3-1.2 2.3.9 2 2.2.7v3l-2.6.7-.9 1.8 1.1 2.4-2.2 2-2.2-1.1-2.1.9-.7 2h-3l-.7-2.3-2-.8-2.2 1.1-2-2.1 1.1-2.4-.9-2-2.2-.7v-3l2.5-.7.9-2-1.1-2.2 2.1-2.1L7 5.4l2-.8Z" transform="translate(1) scale(.91)" /><circle cx="12" cy="12" r="3" /></symbol>
        <symbol :id="uid + '-bag'" viewBox="0 0 24 24"><path d="M8 6V4l2-2h4l2 2v2M5 6h14l2 3v12H3V9Z" /><path d="M4 10h16l-3 5H7Z" fill="currentColor" fill-opacity=".22" /><path d="M10 14h4v3h-4Z" /></symbol>
        <symbol :id="uid + '-home'" viewBox="0 0 24 24"><path d="M3 3h7v7H3Zm11 0h7v7h-7ZM3 14h7v7H3Zm11 0h7v7h-7Z" /></symbol>
        <symbol :id="uid + '-check'" viewBox="0 0 24 24"><path d="m4 12 5.2 5.2L20 6.5" /></symbol>
        <symbol :id="uid + '-close'" viewBox="0 0 24 24"><path d="m6 6 12 12M18 6 6 18" /></symbol>
        <linearGradient :id="uid + '-tile'" x1="0" y1="0" x2=".64" y2="1">
          <stop stop-color="var(--mo-tile-face)" /><stop offset=".5" stop-color="var(--mo-tile-mid)" /><stop offset="1" stop-color="var(--mo-tile-foot)" />
        </linearGradient>
      </defs>
    </svg>

    <div ref="feedScroll" class="mo-feed-scroll" tabindex="0" role="region" aria-label="今日小组件">
      <header class="mo-today-head">
        <div class="mo-today-place">
          <time class="mo-clock">{{ dateText }}<svg v-if="dateText && base.timeText" width="6" height="6" viewBox="0 0 6 6" aria-hidden="true"><path d="m3 0 3 3-3 3-3-3Z" fill="currentColor" /></svg>{{ base.timeText }}</time>
          <button type="button" class="mo-location" :title="location" :disabled="!actions" @click="actions?.openMap($event)">
            <svg class="mo-icon" aria-hidden="true"><use :href="icon('pin')" /></svg><strong>{{ location }}</strong><small>{{ base.coordinate }}</small>
          </button>
        </div>
        <button type="button" class="mo-back" data-drag-handle="1" aria-label="返回锁屏" @click="emit('back-locked')">
          <svg class="mo-icon" aria-hidden="true"><use :href="icon('lock')" /></svg>锁屏<svg class="mo-chevron" aria-hidden="true"><use :href="icon('next')" /></svg>
        </button>
      </header>

      <section v-if="!handheld || section === '实况'" class="mo-widget mo-w-hero" aria-label="学员实况">
        <ShittimGlassPlate class="mo-plate" variant="hero" show-halftone show-slashes show-halo />
        <div class="mo-hero-row">
          <StudentBand />
          <ShittimProfileAvatar class="mo-hero-avatar" size="hero" :name="info.hero.name" :url="info.hero.avatarUrl" />
          <div class="mo-identity">
            <div class="mo-name-row">
              <h2 class="mo-ellipsis" :title="info.hero.name">{{ info.hero.name }}</h2>
              <span class="mo-cut mo-level"><ShittimSlantPlate tone="cobalt" />Lv.{{ info.hero.level }}</span>
            </div>
            <button type="button" class="mo-credit" title="打开如月银行" :disabled="!actions" @click="actions?.openBank()">
              <svg class="mo-icon" aria-hidden="true"><use :href="icon('coin')" /></svg>
              <b :title="formattedCredits + ' CP'">{{ formattedCredits }} CP</b><span class="mo-ellipsis" :title="info.hero.identityLabel">{{ info.hero.identityLabel }}</span>
              <svg class="mo-chevron" aria-hidden="true"><use :href="icon('next')" /></svg>
            </button>
          </div>
          <ShittimRankEmblem class="mo-rank" :rank="info.hero.rank" size="sm" style="width: 56px; height: 58px" />
        </div>
        <div class="mo-gauges">
          <div v-for="g in info.gauges" :key="g.kind" class="mo-gauge-row">
            <span class="mo-ellipsis" :title="g.name">{{ g.name }}</span>
            <ShittimKineticGauge class="mo-meter" :value="g.value" :max="g.max" :tone="resolveGaugeTone(g)" :segments="5" :aria-label="g.name" style="height: 10px" />
            <span class="mo-reading"><b>{{ g.primaryText }}</b><template v-if="g.secondaryText"> / {{ g.secondaryText }}</template></span>
          </div>
        </div>
        <div v-if="info.activeStatuses.length" class="mo-statuses" aria-label="生效状态">
          <span v-for="s in info.activeStatuses" :key="s.key" class="mo-status">
            <svg class="mo-icon" aria-hidden="true"><use :href="icon('star')" /></svg><span class="mo-ellipsis" :title="s.name">{{ s.name }}</span>
            <b v-if="s.turns !== null">{{ s.turns }}回合</b>
          </span>
        </div>
      </section>

      <nav v-if="!handheld || section === '实况'" class="mo-widget mo-w-shortcuts" aria-label="学园捷径">
        <ShittimGlassPlate class="mo-plate" variant="card" :show-halftone="false" :show-slashes="false" />
        <button v-for="f in facilities" :key="f.icon" type="button" class="mo-shortcut" :style="{ '--facility': f.color }"
          :title="f.title" :aria-label="f.title" :disabled="!actions" @click="f.open">
          <span class="mo-tile">
            <svg class="mo-tile-shell" viewBox="0 0 38 38" aria-hidden="true">
              <rect x=".5" y=".5" width="37" height="37" rx="12.5" :fill="'url(#' + uid + '-tile)'" stroke="var(--mo-line)" />
              <rect x="1" y="1" width="36" height="36" rx="12" fill="var(--facility)" fill-opacity=".18" />
              <path d="M2 14A12 12 0 0 1 14 2h10a12 12 0 0 1 11 7" fill="none" stroke="#fff" stroke-opacity=".88" />
              <path d="M6 32.5Q9 36 15 36h9q7 0 10-6" fill="none" stroke="var(--facility)" stroke-opacity=".38" />
            </svg>
            <svg class="mo-service-icon" aria-hidden="true"><use :href="icon(f.icon)" /></svg>
            <b v-if="f.icon === 'shittim' && info.presentContacts.length" class="mo-tile-count">{{ info.presentContacts.length }}</b>
            <b v-if="f.icon === 'talent' && info.hero.unspentPoints > 0" class="mo-tile-count mo-gold">+{{ info.hero.unspentPoints }}</b>
          </span>
          <span>{{ f.label }}</span>
        </button>
      </nav>

      <div v-if="!handheld || section === '实况'" class="mo-bento-pair">
        <section class="mo-widget mo-w-radar" aria-label="六维全息雷达">
          <ShittimGlassPlate class="mo-plate" variant="card" show-halftone :show-slashes="false" />
          <header class="mo-widget-head">
            <h3><svg class="mo-icon" aria-hidden="true"><use :href="icon('hex')" /></svg>能力六维</h3>
            <button v-if="info.hero.unspentPoints > 0" type="button" class="mo-cut mo-points" :disabled="!actions"
              :aria-label="'星盘，' + info.hero.unspentPoints + ' 点待分配'" @click="actions?.openTalent($event)">
              <ShittimSlantPlate tone="gold" />+{{ info.hero.unspentPoints }}
            </button>
            <button v-else type="button" class="mo-link" :disabled="!actions" @click="actions?.openTalent($event)">
              星盘<svg class="mo-chevron" aria-hidden="true"><use :href="icon('next')" /></svg>
            </button>
          </header>
          <ShittimRadarWidget :params="info.sixParams" :night="theme === 'night'" />
        </section>
        <section class="mo-widget mo-w-relations" aria-label="同场关系速览">
          <ShittimGlassPlate class="mo-plate" variant="sakura" :show-halftone="false" :show-slashes="false" />
          <header class="mo-widget-head">
            <h3><svg class="mo-icon" aria-hidden="true"><use :href="icon('heart')" /></svg>同场角色<b class="mo-count">{{ info.presentContacts.length }}</b></h3>
            <button type="button" class="mo-link" :disabled="!actions" @click="actions?.openShittim($event)">
              什亭<svg class="mo-chevron" aria-hidden="true"><use :href="icon('next')" /></svg>
            </button>
          </header>
          <div v-if="info.presentContacts.length" :class="singleContact ? 'mo-contact-focus' : 'mo-contact-list'" :tabindex="singleContact ? undefined : 0">
            <article v-for="c in info.presentContacts" :key="c.name" class="mo-contact">
              <ShittimProfileAvatar class="mo-contact-avatar" size="contact" :name="c.name" :url="c.avatarUrl" />
              <div class="mo-contact-bio">
                <strong class="mo-ellipsis" :title="c.name">{{ c.name }}</strong>
                <span class="mo-affection"><svg class="mo-icon" aria-hidden="true"><use :href="icon('heart')" /></svg>好感 {{ Math.round(c.affection) }}</span>
                <small v-if="singleContact" class="mo-ellipsis" :title="[c.faction, c.relationType].filter(Boolean).join(' · ')">{{ [c.faction, c.relationType].filter(Boolean).join(' · ') }}</small>
              </div>
              <button type="button" class="mo-cut mo-action" :aria-label="'查看' + c.name + '的情报'" :disabled="!actions" @click="actions?.openContactDossier(c.name, $event)">
                <ShittimSlantPlate tone="cobalt" />{{ singleContact ? '查看情报' : '情报' }}
              </button>
            </article>
          </div>
          <div v-else class="mo-alone">
            <svg width="67" height="59" viewBox="0 0 72 64" fill="none" aria-hidden="true">
              <g stroke="currentColor"><circle cx="36" cy="32" r="25" opacity=".35" /><circle cx="36" cy="32" r="18" stroke-dasharray="11 3 2 3" opacity=".52" />
                <circle cx="36" cy="32" r="9" opacity=".5" /><path d="M36 3v7m0 44v7M7 32h7m44 0h7" opacity=".56" />
                <path d="M36 32V7a25 25 0 0 1 19 9Z" fill="currentColor" fill-opacity=".12" stroke-width=".7" />
              </g>
              <path d="m36 27 1.3 3.7L41 32l-3.7 1.3L36 37l-1.3-3.7L31 32l3.7-1.3Z" fill="currentColor" />
            </svg>
            <span>当前地点暂无在场角色</span>
          </div>
        </section>
      </div>

      <section v-if="!handheld || section === '速报'" class="mo-widget mo-w-feed" :class="{ 'is-empty': !hasNews }" aria-label="本轮学园速报">
        <ShittimGlassPlate class="mo-plate" variant="card" show-halftone :show-slashes="false" />
        <template v-if="hasNews">
          <header class="mo-widget-head">
            <h3><svg class="mo-icon" aria-hidden="true"><use :href="icon('signal')" /></svg>本轮学园速报<b v-if="info.turnUpdateCount > 0" class="mo-count mo-alert">{{ info.turnUpdateCount }}</b></h3>
            <button v-if="info.jsonPatchOperations.length" type="button" class="mo-cut mo-action"
              :disabled="!actions || info.jsonPatchAudit.status === 'checking'" @click="actions?.auditJsonPatch()">
              <ShittimSlantPlate tone="cobalt" />{{ info.jsonPatchAudit.status === 'checking' ? '校对中' : '校对状态' }}
            </button>
          </header>
          <div v-if="info.parallelEvents.length" :id="uid + '-events'" class="mo-events">
            <article v-for="(e, i) in visibleEvents" :key="e.character + '-' + i" class="mo-event">
              <ShittimProfileAvatar class="mo-event-avatar" size="event" :name="e.character" :url="e.avatarUrl" />
              <div class="mo-event-copy"><div><strong>{{ e.character }}</strong><small>{{ e.affiliation }}</small></div><p>{{ e.description }}</p></div>
            </article>
          </div>
          <button v-if="info.parallelEvents.length > 2" type="button" class="mo-expand" :aria-expanded="eventsExpanded" :aria-controls="uid + '-events'" @click="eventsExpanded = !eventsExpanded">
            {{ eventsExpanded ? '收起速报' : '展开其余 ' + (info.parallelEvents.length - 2) + ' 条速报' }}<svg class="mo-chevron" aria-hidden="true"><use :href="icon('down')" /></svg>
          </button>
          <div v-if="info.hasJsonPatchPanel" class="mo-patch">
            <p v-if="info.jsonPatchAudit.status !== 'idle'" class="mo-audit" :data-status="info.jsonPatchAudit.status" role="status">{{ info.jsonPatchAudit.summary }}</p>
            <button type="button" class="mo-patch-toggle" :aria-expanded="patchExpanded" :aria-controls="uid + '-changes'" @click="patchExpanded = !patchExpanded">
              <svg class="mo-icon" aria-hidden="true"><use :href="icon('gear')" /></svg>本轮数值变动<span class="mo-count">{{ info.jsonPatchOperations.length }} 项</span>
              <svg class="mo-chevron" aria-hidden="true"><use :href="icon('down')" /></svg>
            </button>
            <div v-if="patchExpanded" :id="uid + '-changes'" class="mo-changes">
              <article v-for="op in info.jsonPatchOperations" :key="op.index" class="mo-change" :data-tone="op.tone">
                <span class="mo-cut mo-stamp"><ShittimSlantPlate />{{ op.opLabel }}</span>
                <div><small :title="op.path">{{ op.pathTrail || op.path }}</small><strong>{{ op.title }}</strong></div>
                <b>{{ op.valuePrefix }}{{ op.valueText ?? op.emptyValueText }}</b>
              </article>
              <p v-if="!info.jsonPatchOperations.length" class="mo-empty">本轮暂无数值变动</p>
            </div>
          </div>
        </template>
        <p v-else class="mo-empty"><svg class="mo-icon" aria-hidden="true"><use :href="icon('signal')" /></svg>本轮暂无额外学园并行事件或状态变更</p>
      </section>

      <section v-if="!handheld || section === '背包'" class="mo-widget mo-w-bag" aria-label="随身背包">
        <ShittimGlassPlate class="mo-plate" variant="card" :show-halftone="false" show-slashes />
        <header class="mo-widget-head">
          <h3><svg class="mo-icon" aria-hidden="true"><use :href="icon('bag')" /></svg>随身背包<b class="mo-count">{{ info.bagItems.length }}</b></h3>
          <button v-if="info.bagItems.length" type="button" class="mo-link" :disabled="!actions" @click="actions?.openShop()">辣妹24<svg class="mo-chevron" aria-hidden="true"><use :href="icon('next')" /></svg></button>
        </header>
        <div v-if="info.bagItems.length" :id="uid + '-items'" class="mo-items">
          <article v-for="item in visibleItems" :key="item.key" class="mo-item" :data-rarity="item.rarity">
            <div class="mo-item-row">
              <span class="mo-cut mo-stamp"><ShittimSlantPlate />{{ item.rarity || '物' }}</span>
              <strong :title="item.name">{{ item.name }}</strong><b class="mo-count mo-quantity">×{{ item.count }}</b>
              <button type="button" class="mo-cut mo-action" :disabled="!actions" @click="actions?.fillBagItemAction(item.name)">
                <ShittimSlantPlate tone="cobalt" />填入行动
              </button>
            </div>
            <p v-if="item.desc" :title="item.desc">{{ item.desc }}</p>
          </article>
        </div>
        <div v-else class="mo-empty">随身背包暂无道具<button type="button" class="mo-link" :disabled="!actions" @click="actions?.openShop()">去辣妹24<svg class="mo-chevron" aria-hidden="true"><use :href="icon('next')" /></svg></button></div>
        <button v-if="info.bagItems.length > 4" type="button" class="mo-expand" :aria-expanded="bagExpanded" :aria-controls="uid + '-items'" @click="bagExpanded = !bagExpanded">
          {{ bagExpanded ? '收起道具' : '展开全部 ' + info.bagItems.length + ' 件道具' }}<svg class="mo-chevron" aria-hidden="true"><use :href="icon('down')" /></svg>
        </button>
      </section>

      <section v-if="!handheld || section === '招式'" class="mo-widget mo-w-skills" aria-label="天赋与招式">
        <ShittimGlassPlate class="mo-plate" variant="hologram" show-halftone :show-slashes="false" />
        <header class="mo-widget-head">
          <h3><svg class="mo-icon" aria-hidden="true"><use :href="icon('star')" /></svg>天赋与招式<b class="mo-count">{{ info.equippedSkills.length }}</b></h3>
          <button type="button" class="mo-link" :disabled="!actions" @click="actions?.openTalent($event)">展开星盘<svg class="mo-chevron" aria-hidden="true"><use :href="icon('next')" /></svg></button>
        </header>
        <article v-for="t in info.talents" :key="t.id" class="mo-talent" :data-rarity="t.rarity" aria-label="已装备天赋">
          <ShittimSkillBadge type="被动" />
          <div><div class="mo-talent-name"><strong>{{ t.name }}</strong><span class="mo-cut mo-stamp"><ShittimSlantPlate />{{ t.rarity }}</span></div><p v-if="t.description">{{ t.description }}</p></div>
        </article>
        <div v-if="info.equippedSkills.length" class="mo-skill-grid" aria-label="主动招式">
          <button v-for="skill in info.equippedSkills" :key="skill.key" type="button" class="mo-skill" :data-rarity="skill.rarity"
            :disabled="!skill.description" :aria-expanded="skill.description ? detail?.key === skill.key : undefined"
            :aria-controls="detail?.key === skill.key ? uid + '-detail' : undefined" @click="toggleSkill(skill)">
            <ShittimSkillBadge :type="skill.glyphType" />
            <strong>{{ skill.name }}</strong>
            <span class="mo-cut mo-stamp"><ShittimSlantPlate />{{ skill.rarity }}</span>
            <span class="mo-skill-meta">Lv.{{ skill.level }}<span v-if="skill.cost !== null">{{ skill.cost }} 耐力</span></span>
          </button>
        </div>
        <p v-else class="mo-empty">当前尚未装配主动招式</p>
        <Transition name="mo-reveal">
          <aside v-if="detail" :id="uid + '-detail'" ref="detailPanel" class="mo-detail" :data-rarity="detail.rarity" :aria-label="detail.name + '详情'">
            <header><strong>{{ detail.name }}</strong><span class="mo-cut mo-stamp"><ShittimSlantPlate />{{ detail.rarity }}</span>
              <button type="button" class="mo-close" aria-label="关闭招式详情" @click="dismissSkillDetail"><svg class="mo-icon" aria-hidden="true"><use :href="icon('close')" /></svg></button>
            </header>
            <div class="mo-skill-meta">Lv.{{ detail.level }}<span v-if="detail.cost !== null">{{ detail.cost }} 耐力</span></div>
            <p>{{ detail.description }}</p>
          </aside>
        </Transition>
      </section>
    </div>

    <nav v-if="handheld" class="mo-tabs" aria-label="个人速览">
      <button v-for="tab in ['实况','速报','背包','招式']" :key="tab" type="button" :aria-pressed="tab === section" @click="selectSection(tab)">
        <svg v-if="tab === section" viewBox="0 0 16 20" aria-hidden="true"><path d="M8 0 15 10 8 20 1 10Z" fill="currentColor"/></svg>
        {{ tab }}
      </button>
      <button type="button" @click="emit('go-desktop')"><svg class="mo-icon" aria-hidden="true"><use :href="icon('home')" /></svg>桌面</button>
    </nav>
    <nav v-else class="mo-float-pager" aria-label="手机页面">
      <span aria-current="page" aria-label="负一屏"></span>
      <button type="button" title="返回锁屏" aria-label="返回锁屏" @click="emit('back-locked')"><svg class="mo-icon" aria-hidden="true"><use :href="icon('lock')" /></svg></button>
      <button type="button" title="完整桌面" aria-label="完整桌面" @click="emit('go-desktop')"><svg class="mo-icon" aria-hidden="true"><use :href="icon('home')" /></svg></button>
    </nav>
    <Transition name="mo-reveal">
      <div v-if="info.toastMessage" class="mo-toast" role="status"><svg class="mo-icon" aria-hidden="true"><use :href="icon('check')" /></svg>{{ info.toastMessage }}</div>
    </Transition>
  </section>
</template>

<script setup lang="ts">
import { computed, nextTick, ref, useId, watch } from 'vue';
import { useHandset } from './handset';
import type {
  ShittimPersonalInfoActions, ShittimPersonalInfoGauge, ShittimPersonalInfoSkill, ShittimPersonalInfoSnapshot,
} from '../../../personal-info-bridge';
import ShittimGlassPlate from './shittim-ui/ShittimGlassPlate.vue';
import StudentBand from './StudentBand.vue';
import ShittimKineticGauge from './shittim-ui/ShittimKineticGauge.vue';
import ShittimProfileAvatar from './shittim-ui/ShittimProfileAvatar.vue';
import ShittimRadarWidget from './shittim-ui/ShittimRadarWidget.vue';
import ShittimRankEmblem from './shittim-ui/ShittimRankEmblem.vue';
import ShittimSkillBadge from './shittim-ui/ShittimSkillBadge.vue';
import ShittimSlantPlate from './shittim-ui/ShittimSlantPlate.vue';

export interface ShittimPersonalInfoBase {
  timeText: string;
  userName: string;
  level: number;
  rank: string;
  credits: number;
  identitySubtitle: string;
  locationName: string;
  coordinate: string;
  stamina: number;
  maxStamina: number;
  pleasure: number;
  maxPleasure: number;
  charm: number;
  luck: number;
  baseAttributes?: { sexPower: number; endurance: number; evasion: number; crit: number };
  experience?: { current: number; required: number; isMaxLevel: boolean };
}

const props = defineProps<{
  active: boolean;
  theme: 'day' | 'night';
  glassPreset: 'clear' | 'balanced' | 'readable';
  dateText: string;
  base: ShittimPersonalInfoBase;
  personalInfo?: ShittimPersonalInfoSnapshot;
  personalInfoActions?: ShittimPersonalInfoActions;
}>();
const emit = defineEmits<{ 'back-locked': []; 'go-desktop': [] }>();
const uid = 'mo-today-' + useId();
const { handheld } = useHandset();
const section = ref('实况');
function selectSection(tab: string) {
  dismissSkillDetail();
  section.value = tab;
  if (feedScroll.value) feedScroll.value.scrollTop = 0;
}
const icon = (name: string) => '#' + uid + '-' + name;
const integer = (value: number) => Math.round(value).toLocaleString('zh-CN');

function baseGauge(kind: string, name: string, value: number, max: number, tone: ShittimPersonalInfoGauge['tone']) {
  return { kind, name, value, max, tone, primaryText: integer(value), secondaryText: integer(max) };
}
function baseParam(label: string, value: number | undefined, max: number, unit = '') {
  return { label, value: value ?? 0, max, display: value === undefined ? '—' : integer(value) + unit };
}

const info = computed<ShittimPersonalInfoSnapshot>(() => {
  if (props.personalInfo) return props.personalInfo;
  const b = props.base;
  const exp = b.experience;
  const expGauge = baseGauge('experience', '经验', exp?.current ?? 0, exp?.required || 1, 'electric');
  if (!exp || exp.isMaxLevel) {
    expGauge.value = exp ? expGauge.max : 0;
    expGauge.primaryText = exp ? 'Lv.100' : '—';
    expGauge.secondaryText = '';
  }
  return {
    hero: { name: b.userName, level: b.level, rank: b.rank, credits: b.credits, identityLabel: b.identitySubtitle,
      avatarUrl: null, unspentPoints: 0, locationLabel: b.locationName },
    gauges: [baseGauge('stamina', '耐力', b.stamina, b.maxStamina, 'gold'),
      baseGauge('pleasure', '快感', b.pleasure, b.maxPleasure, 'pink'), expGauge],
    sixParams: [baseParam('性斗力', b.baseAttributes?.sexPower, 1000), baseParam('忍耐力', b.baseAttributes?.endurance, 1000),
      baseParam('魅力', b.charm, 1000), baseParam('幸运', b.luck, 1000),
      baseParam('闪避率', b.baseAttributes?.evasion, 70, '%'), baseParam('暴击率', b.baseAttributes?.crit, 100, '%')],
    talents: [], equippedSkills: [], activeStatuses: [], bagItems: [], parallelEvents: [], jsonPatchOperations: [],
    hasJsonPatchPanel: false, jsonPatchAudit: { status: 'idle', summary: '' }, presentContacts: [], turnUpdateCount: 0, toastMessage: '',
  };
});
const location = computed(() => info.value.hero.locationLabel || props.base.locationName);
const formattedCredits = computed(() => integer(info.value.hero.credits));
const actions = computed(() => props.personalInfoActions);
const facilities = [
  { icon: 'map', label: '地图', title: '校园地图', color: '#0A8EE8', open: (e: MouseEvent) => actions.value?.openMap(e) },
  { icon: 'shittim', label: '什亭', title: '什亭之匣', color: '#08ACC4', open: (e: MouseEvent) => actions.value?.openShittim(e) },
  { icon: 'talent', label: '星盘', title: '天赋星盘', color: '#7A52E8', open: (e: MouseEvent) => actions.value?.openTalent(e) },
  { icon: 'bank', label: '银行', title: '如月银行', color: '#D98806', open: () => actions.value?.openBank() },
  { icon: 'shop', label: '辣妹24', title: '辣妹24', color: '#E2367E', open: () => actions.value?.openShop() },
];
function resolveGaugeTone(g: ShittimPersonalInfoGauge) {
  if (g.kind === 'experience') return 'exp';
  if (g.kind === 'bond') return 'bond';
  if (g.kind === 'mechanism') return 'mechanism';
  return g.tone === 'pink' ? 'pleasure' : 'stamina';
}

const singleContact = computed(() => info.value.presentContacts.length === 1);
const eventsExpanded = ref(false);
const patchExpanded = ref(false);
const bagExpanded = ref(false);
const visibleEvents = computed(() => eventsExpanded.value ? info.value.parallelEvents : info.value.parallelEvents.slice(0, 2));
const visibleItems = computed(() => bagExpanded.value ? info.value.bagItems : info.value.bagItems.slice(0, 4));
const hasNews = computed(() => info.value.parallelEvents.length > 0 || info.value.jsonPatchOperations.length > 0
  || (info.value.hasJsonPatchPanel && info.value.jsonPatchAudit.status !== 'idle'));

const feedScroll = ref<HTMLElement>();
const detailPanel = ref<HTMLElement>();
const detailKey = ref<string | null>(null);
const detail = computed(() => info.value.equippedSkills.find(skill => skill.key === detailKey.value && skill.description));

function dismissSkillDetail() {
  if (!detail.value) return false;
  if (detailPanel.value?.matches(':focus-within')) {
    feedScroll.value?.querySelector<HTMLButtonElement>('.mo-skill[aria-expanded="true"]')?.focus({ preventScroll: true });
  }
  detailKey.value = null;
  return true;
}
async function toggleSkill(skill: ShittimPersonalInfoSkill) {
  if (detailKey.value === skill.key) {
    dismissSkillDetail();
    return;
  }
  detailKey.value = skill.key;
  await nextTick();
  const feed = feedScroll.value;
  const panel = detailPanel.value;
  if (!feed || !panel) return;
  // Reveal the panel inside the phone, even when the surrounding narrative is scaled.
  const frame = feed.getBoundingClientRect();
  const card = panel.getBoundingClientRect();
  const scale = frame.height / feed.clientHeight;
  const delta = Math.min((card.top - frame.top) / scale - 10, (card.bottom - frame.bottom) / scale + 44);
  if (delta > 0) feed.scrollBy({ top: delta, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' });
}
watch(() => props.active, active => { if (!active) detailKey.value = null; });
watch(detail, skill => { if (!skill) detailKey.value = null; });

// Native wheel scrolling covers the feed. The floating pager and nested contacts share that same wheel target.
function scrollFeedFromWheel(event: WheelEvent) {
  const feed = feedScroll.value;
  if (!feed || event.ctrlKey) return;
  const target = event.composedPath()[0] as Element | undefined;
  if (target?.closest?.('.mo-feed-scroll, .mo-contact-list') === feed) return;
  event.preventDefault();
  const unit = event.deltaMode === 1 ? parseFloat(getComputedStyle(feed).lineHeight) : event.deltaMode === 2 ? feed.clientHeight : 1;
  feed.scrollTop += event.deltaY * unit;
}
defineExpose({ dismissSkillDetail, scrollFeedFromWheel });
</script>

<style scoped>
.mo-today-root {
  --mo-ink: #082454;
  --mo-ink-sub: #184785;
  --mo-ink-muted: #355f96;
  --mo-accent: #0a5ac8;
  --mo-sakura-ink: #9f1e4e;
  --sh-top: .88;
  --sh-mid: .80;
  --sh-foot: .84;
  --mo-card-bg: linear-gradient(156deg, rgba(250,253,255,var(--sh-top)) 0%, rgba(235,248,255,var(--sh-mid)) 56%, rgba(220,242,255,var(--sh-foot)) 100%);
  --mo-well-bg: rgba(218,240,255,.62);
  --mo-rim: rgba(255,255,255,.92);
  --mo-line: rgba(48,128,214,.22);
  --mo-cobalt-top: #1c7eeb;
  --mo-cobalt-mid: #0e5bcb;
  --mo-cobalt-foot: #0944a6;
  --mo-gold-top: #fff275;
  --mo-gold-mid: #ffe03b;
  --mo-gold-foot: #f2c012;
  --mo-slant-glass: #e6f3ff;
  --mo-slant-shadow: #27649b40;
  --mo-detail-bg: #f5faff;
  --mo-depth: rgba(10,48,114,.14);
  --mo-tile-face: #f8fdff;
  --mo-tile-mid: #e7f4ff;
  --mo-tile-foot: #bedcf0;
  --mo-date-face: rgba(246,252,255,.74);
  --mo-date-ink: #0a3c88;
  --mo-place-ink: #07204c;
  --mo-place-glow: 0 1px 10px rgba(255,255,255,.82);
  --mo-back-face: rgba(248,253,255,.78);
  --mo-back-ink: #08204e;
  --mo-nav-refract: rgba(36,212,248,.36);
  --mo-pink-well: #ffebf3;
  --mo-violet: #8860c9;
  --mo-rarity: #779daa;
  --mo-avatar-light: #f6fdff;
  --mo-avatar-mid: #bfe8ff;
  --mo-avatar-deep: #96b6d6;
  --plate-light: #fafdff;
  --plate-middle: #ebf8ff;
  --plate-deep: #dcf2ff;
  --plate-accent: #388bbf;
  --plate-last: #ffc83f;
  --plate-reflection: #fff;
  --plate-thread: rgba(255,255,255,.9);
  --plate-alpha-top: var(--sh-top);
  --plate-alpha-mid: var(--sh-mid);
  --plate-alpha-foot: var(--sh-foot);
  --plate-rim: var(--mo-rim);
  --sh-gauge-well: rgba(12,42,102,.18);
  --sh-gauge-rim: rgba(74,146,214,.68);
  --sh-gauge-tick: rgba(255,255,255,.68);
  position: relative;
  display: flex;
  flex-direction: column;
  box-sizing: border-box;
  width: 100%;
  height: 100%;
  min-width: 0;
  min-height: 0;
  overflow: hidden;
  container-type: inline-size;
  color: var(--mo-ink);
  font: 600 13px/1.5 var(--sk-body, 'Microsoft YaHei UI', sans-serif);
  font-variant-numeric: tabular-nums;
  text-shadow: none;
}
.mo-today-root[data-theme='night'] {
  --mo-ink: #f2f9ff;
  --mo-ink-sub: #bdd9f6;
  --mo-ink-muted: #8eb6dc;
  --mo-accent: #6ce6ff;
  --mo-sakura-ink: #ffb8d4;
  --sh-top: .86;
  --sh-mid: .88;
  --sh-foot: .90;
  --mo-card-bg: linear-gradient(156deg, rgba(20,44,86,var(--sh-top)) 0%, rgba(12,28,60,var(--sh-mid)) 56%, rgba(9,23,52,var(--sh-foot)) 100%);
  --mo-well-bg: rgba(8,22,52,.68);
  --mo-rim: rgba(138,208,255,.34);
  --mo-line: rgba(116,194,255,.24);
  --mo-cobalt-top: #2086f0;
  --mo-cobalt-mid: #1260d2;
  --mo-cobalt-foot: #0b47a8;
  --mo-gold-top: #ffe962;
  --mo-gold-mid: #f7ce2b;
  --mo-gold-foot: #dfac0f;
  --mo-slant-glass: #243c64;
  --mo-slant-shadow: #020e2c99;
  --mo-detail-bg: #0d2044;
  --mo-depth: rgba(2,10,36,.4);
  --mo-tile-face: #344d70;
  --mo-tile-mid: #223b5b;
  --mo-tile-foot: #142644;
  --mo-date-face: rgba(10,25,68,.72);
  --mo-date-ink: #aeeeff;
  --mo-place-ink: #f2f9ff;
  --mo-place-glow: 0 1px 8px #071832;
  --mo-back-face: rgba(11,26,72,.76);
  --mo-back-ink: #eef8ff;
  --mo-nav-refract: rgba(68,228,255,.44);
  --mo-pink-well: #4a2948;
  --mo-violet: #c49bf3;
  --mo-avatar-light: #365578;
  --mo-avatar-mid: #213e67;
  --mo-avatar-deep: #0c294e;
  --plate-light: #142c56;
  --plate-middle: #0c1c3c;
  --plate-deep: #091734;
  --plate-accent: #84ccff;
  --plate-last: #ffdf66;
  --plate-reflection: #9cdbff40;
  --plate-thread: #b5e6ff85;
  --sh-gauge-well: rgba(5,16,40,.72);
  --sh-gauge-rim: rgba(92,160,222,.66);
  --sh-gauge-tick: rgba(176,218,248,.48);
}
.mo-today-root[data-glass='clear'] { --sh-top: .64; --sh-mid: .49; --sh-foot: .56; }
.mo-today-root[data-theme='night'][data-glass='clear'] { --sh-top: .72; --sh-mid: .63; --sh-foot: .70; }
.mo-today-root[data-glass='readable'] { --sh-top: .97; --sh-mid: .93; --sh-foot: .95; }
.mo-today-root[data-theme='night'][data-glass='readable'] { --sh-top: .96; --sh-mid: .95; --sh-foot: .98; }

.mo-today-root *, .mo-today-root *::before, .mo-today-root *::after { box-sizing: border-box; }
.mo-today-root :where(h2, h3, p) { margin: 0; }
.mo-today-root :where(button) {
  appearance: none;
  padding: 0;
  border: 0;
  background: transparent;
  color: inherit;
  font: inherit;
  text-shadow: none;
  cursor: pointer;
}
.mo-today-root :where(button, [tabindex]):focus-visible { outline: 2px solid var(--mo-accent); outline-offset: -2px; }
.mo-today-root button:disabled { cursor: default; }
.mo-symbols { position: absolute; overflow: hidden; pointer-events: none; }
.mo-icon, .mo-chevron, .mo-service-icon {
  display: block; flex: none; width: 14px; height: 14px;
  fill: none; stroke: currentColor; stroke-width: 1.8; stroke-linecap: round; stroke-linejoin: round;
}
.mo-chevron { width: 11px; height: 11px; stroke-width: 2; }
.mo-ellipsis { display: block; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }

.mo-feed-scroll {
  flex: 1 1 auto;
  display: flex;
  flex-direction: column;
  gap: 11px;
  min-height: 0;
  overflow-x: hidden;
  overflow-y: auto;
  overscroll-behavior-y: contain;
  touch-action: pan-y;
  padding: 10px 13px 44px;
}
.mo-feed-scroll > * { flex: none; min-width: 0; }
.mo-feed-scroll::-webkit-scrollbar, .mo-contact-list::-webkit-scrollbar { width: 4px; }
.mo-feed-scroll::-webkit-scrollbar-thumb, .mo-contact-list::-webkit-scrollbar-thumb {
  border-radius: 4px; background: color-mix(in srgb, var(--mo-accent) 43%, transparent);
}

.mo-widget {
  position: relative;
  isolation: isolate;
  min-width: 0;
  padding: 11px 13px 13px;
  overflow: hidden;
  border-radius: 5px 16px 5px 16px;
  backdrop-filter: blur(14px) saturate(160%);
  box-shadow: inset 0 1px 1px var(--mo-rim), inset 0 -2px 5px #459bd521, 0 5px 13px var(--mo-depth);
}
.mo-widget::after {
  content: '';
  position: absolute;
  z-index: 1;
  inset: 0;
  border-radius: inherit;
  padding: 1px;
  background: linear-gradient(var(--glint-deg, 138deg), var(--mo-rim), var(--mo-line) 24%, transparent 52%, #67d8ff75 79%, var(--mo-rim));
  mask: linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0);
  mask-composite: exclude;
  pointer-events: none;
}
/* The terminal also styles these plates on its app pages. Use the widget's own glass palette here. */
.mo-today-root[data-theme][data-glass] .mo-widget > .mo-plate.shittim-plate {
  --plate-light: inherit; --plate-middle: inherit; --plate-deep: inherit;
  --plate-accent: inherit; --plate-last: inherit; --plate-reflection: inherit;
  --plate-alpha-top: var(--sh-top); --plate-alpha-mid: var(--sh-mid); --plate-alpha-foot: var(--sh-foot);
  position: absolute; inset: 0; z-index: -1; display: block; width: 100%; height: 100%;
  overflow: hidden; border-radius: inherit; pointer-events: none;
}
.mo-plate :deep(.plate-shell) { display: block; width: 100%; height: 100%; }
.mo-plate :deep(.plate-corner) { position: absolute; top: 0; right: 0; width: 140px; height: 140px; }
.mo-plate :deep(.plate-slashes) { position: absolute; right: 11px; bottom: 4px; width: 31px; height: 8px; opacity: .65; }
.mo-w-hero { --plate-middle: #e7f7ff; --plate-deep: #c4e8ff; --plate-accent: #168cc3; }
.mo-w-relations { --plate-light: #fff7fa; --plate-middle: #fff0f6; --plate-deep: #ffd6e6; --plate-accent: #de739d; }
.mo-w-skills { --plate-light: #fffcea; --plate-middle: #eaf9ff; --plate-deep: #e4d8fa; }
[data-theme='night'] .mo-w-hero { --plate-middle: #102c50; --plate-deep: #14436b; --plate-accent: #82d9ff; }
[data-theme='night'] .mo-w-relations { --plate-light: #49334e; --plate-middle: #302643; --plate-deep: #362849; --plate-accent: #ffa2c3; }
[data-theme='night'] .mo-w-skills { --plate-light: #254458; --plate-middle: #162748; --plate-deep: #39325b; }

.mo-today-head { display: flex; align-items: center; justify-content: space-between; gap: 10px; padding: 2px 2px 0; }
.mo-today-place { display: grid; justify-items: start; min-width: 0; gap: 4px; }
.mo-clock, .mo-back, .mo-float-pager {
  display: inline-flex; align-items: center; border: 1px solid var(--mo-rim); border-radius: 999px;
  backdrop-filter: blur(14px) saturate(165%);
  box-shadow: inset 0 1px 0 var(--plate-thread), 0 0 0 .5px var(--mo-nav-refract), 0 4px 12px var(--mo-depth);
}
.mo-clock {
  max-width: 100%; gap: 6px; padding: 3px 9px; background: var(--mo-date-face); color: var(--mo-date-ink);
  font: 800 12.5px/1.15 var(--sk-mono, monospace);
}
.mo-clock svg { flex: none; color: var(--mo-accent); }
.mo-location {
  display: flex; align-items: center; gap: 5px; min-width: 0; max-width: 100%;
  color: var(--mo-place-ink); text-shadow: var(--mo-place-glow);
}
.mo-location strong { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-size: 15.5px; font-weight: 900; }
.mo-location small { flex: none; font: 800 12px/1.2 var(--sk-mono, monospace); }
.mo-back {
  flex: none; gap: 5px; height: 30px; padding: 0 12px; background: var(--mo-back-face); color: var(--mo-back-ink);
  font-size: 12.5px; font-weight: 850; transition: border-color .18s, color .18s, transform .18s;
}
.mo-back:hover { border-color: #24e2f8; color: var(--mo-accent); transform: translateY(-1px); }

.mo-w-hero { display: grid; gap: 9px; padding: 11px 15px 13px; }
.mo-hero-row {
  position: relative;
  isolation: isolate;
  display: flex;
  align-items: center;
  gap: 12px;
  min-width: 0;
  margin: -11px -15px 2px;
  padding: 15px 14px 22px;
  color: white;
}
.mo-hero-row .mo-hero-avatar { width: 65px; height: 65px; flex: none; }
.mo-hero-row .mo-rank { filter: drop-shadow(0 3px 3px #05175388); }
.mo-hero-row .mo-name-row h2 {
  color: white;
  transform: skewX(-8deg);
  font-size: clamp(18px, 5cqi, 25px);
  text-shadow: 1px 2px #06205c;
  padding-inline: .05em;
}
.mo-identity .mo-credit {
  color: white;
  border-radius: 3px;
  border-color: #77e6ff85;
  background: #051853c4;
  min-height: 27px;
}
.mo-identity .mo-credit span { color: #c1fdff; border-color: #68defe85; }
.mo-identity .mo-credit .mo-icon { color: #fed843; }
.mo-w-hero .mo-gauges { gap: 7px; }
.mo-identity { display: grid; flex: 1; min-width: 0; justify-items: start; gap: 6px; }
.mo-name-row, .mo-credit { display: flex; align-items: center; gap: 6px; max-width: 100%; min-width: 0; }
.mo-name-row h2 { font-size: 18.5px; font-weight: 900; line-height: 1.15; }
.mo-cut {
  --cut-height: 26px;
  --cut-inset: calc(var(--cut-height) * .1051);
  position: relative; isolation: isolate; display: inline-flex; flex: none; align-items: center; justify-content: center;
  height: var(--cut-height); padding: 0 9px; overflow: clip; white-space: nowrap; line-height: 1;
  clip-path: polygon(var(--cut-inset) 0, 100% 0, calc(100% - var(--cut-inset)) 100%, 0 100%);
}
.mo-cut > .shittim-slant { inset-inline: -8%; width: 116%; }
.mo-cut:focus-visible { box-shadow: inset 0 0 0 2px var(--mo-accent); }
.mo-level { --cut-height: 20px; color: #f5faff; font: 850 12px/1 var(--sk-mono, monospace); }
.mo-credit { gap: 5px; min-height: 23px; padding: 2px 6px; border: 1px solid var(--mo-line); border-radius: 8px; background: var(--mo-well-bg); }
.mo-credit b { flex: none; max-width: calc(100% - 3em); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font: 900 13.5px/1.2 var(--sk-mono, monospace); }
.mo-credit span { border-left: 1px solid var(--mo-line); padding-left: 5px; color: var(--mo-ink-sub); font-size: 12.5px; font-weight: 750; }
.mo-rank { flex: none; }
.mo-rank :deep(> path:nth-last-child(2)) { transform-origin: 38px 69px; transform: scale(1.15, 1.48); }
.mo-rank :deep(> text:last-child), .mo-rank :deep(text[font-size='13']) { font-size: 16.5px; letter-spacing: 0; }
.mo-gauges { display: grid; gap: 5px; }
.mo-gauge-row { display: grid; grid-template-columns: 44px minmax(0, 1fr) 78px; align-items: center; gap: 7px; color: var(--mo-ink-sub); font-size: 12px; font-weight: 800; }
.mo-meter { display: block; width: 100%; }
.mo-reading { text-align: right; overflow-wrap: anywhere; font: 700 12px/1.15 var(--sk-mono, monospace); }
.mo-reading b { color: var(--mo-ink); font-size: 12.5px; font-weight: 850; }
.mo-statuses { display: flex; flex-wrap: wrap; gap: 6px; border-top: 1px solid var(--mo-line); padding-top: 8px; }
.mo-status {
  display: inline-flex; align-items: center; gap: 4px; max-width: 100%; height: 24px; padding: 0 8px;
  border: 1px solid var(--mo-line); border-radius: 8px 3px 8px 3px; background: var(--mo-well-bg); color: var(--mo-ink-sub); font-size: 12px; font-weight: 800;
}
.mo-status .mo-icon { width: 11px; height: 11px; color: var(--mo-accent); }
.mo-status b { padding: 1px 4px; border-radius: 5px; background: var(--mo-pink-well); color: var(--mo-sakura-ink); font-size: 12px; font-weight: 850; white-space: nowrap; }

.mo-w-shortcuts { display: grid; grid-template-columns: repeat(5, minmax(0, 1fr)); gap: 6px; padding: 9px 8px 8px; border-radius: 6px 16px; }
.mo-shortcut { display: grid; justify-items: center; gap: 5px; min-width: 0; font-size: 12px; font-weight: 850; line-height: 1.15; }
.mo-tile {
  position: relative; isolation: isolate; display: grid; place-items: center; width: 38px; height: 38px; border-radius: 13px;
  box-shadow: 0 2px 5px var(--mo-depth); transition: transform .18s ease, box-shadow .18s ease;
}
.mo-tile-shell { position: absolute; inset: 0; z-index: -1; width: 100%; height: 100%; }
.mo-service-icon { width: 21px; height: 21px; color: var(--facility); stroke-width: 1.65; }
[data-theme='night'] .mo-service-icon { color: color-mix(in srgb, var(--facility) 64%, #fff); }
.mo-shortcut:hover:not(:disabled) .mo-tile { transform: translateY(-2px); box-shadow: 0 3px 9px color-mix(in srgb, var(--facility) 48%, transparent); }
.mo-tile-count, .mo-count {
  border-radius: 999px; padding: 2px 5px; color: var(--mo-ink-sub); background: var(--mo-well-bg);
  font: 850 12px/1.1 var(--sk-mono, monospace); white-space: nowrap;
}
.mo-tile-count { position: absolute; right: -8px; top: -3px; min-width: 17px; border: 1px solid #7fb8de; background: #cef3ff; color: #103563; }
.mo-gold { border-color: #d7ac27; background: linear-gradient(180deg, var(--mo-gold-top), var(--mo-gold-mid) 56%, var(--mo-gold-foot)); color: #0b224c; }

.mo-widget-head, .mo-widget-head h3, .mo-link { display: flex; align-items: center; }
.mo-widget-head { justify-content: space-between; gap: 7px; min-width: 0; min-height: 23px; }
.mo-widget-head h3 { gap: 6px; color: var(--mo-ink); font-size: 14px; font-weight: 900; line-height: 1.25; transform: skewX(-6deg); }
.mo-widget-head h3 > .mo-icon { color: var(--mo-accent); }
.mo-link { flex: none; gap: 2px; min-height: 24px; color: var(--mo-accent); font-size: 12px; font-weight: 850; white-space: nowrap; }
.mo-action { color: #f5faff; font-size: 12.5px; font-weight: 850; }
.mo-action:hover:not(:disabled), .mo-points:hover:not(:disabled) { filter: brightness(1.09); }
.mo-action:disabled { filter: saturate(.65); }
.mo-link:hover:not(:disabled), .mo-location:hover:not(:disabled) { text-decoration: underline; text-underline-offset: 3px; }
.mo-bento-pair { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px; align-items: stretch; }
.mo-bento-pair .mo-widget { display: flex; flex-direction: column; gap: 5px; padding: 9px 0; }
.mo-bento-pair .mo-widget-head { flex-wrap: wrap; gap: 2px 4px; padding: 0 10px; }
.mo-bento-pair h3 { gap: 4px; font-size: 13px; }
.mo-bento-pair .mo-count { padding: 2px 4px; }
.mo-points { --cut-height: 21px; color: #0b224c; font: 900 12px/1 var(--sk-mono, monospace); }
.mo-w-radar .mo-radar-chart { width: calc(100% - 4px); }
.mo-w-relations h3 > .mo-icon { color: var(--mo-sakura-ink); }
.mo-contact-focus, .mo-contact-list, .mo-alone { margin: 0 9px; }
.mo-contact-focus { flex: 1; display: grid; align-content: center; padding: 2px 0; }
.mo-contact { min-width: 0; }
.mo-contact-focus .mo-contact { display: grid; justify-items: center; gap: 4px; }
.mo-contact-bio { display: grid; min-width: 0; max-width: 100%; gap: 3px; }
.mo-contact-focus .mo-contact-bio { justify-items: center; }
.mo-contact-bio strong { max-width: 100%; font-size: 13.5px; font-weight: 850; line-height: 1.2; }
.mo-contact-focus strong { font-size: 15.5px; font-weight: 900; }
.mo-contact-bio small { max-width: 100%; color: var(--mo-ink-sub); font-size: 12px; font-weight: 700; }
.mo-contact-focus .mo-contact-avatar { width: 46px; height: 46px; }
.mo-contact-focus .mo-action { --cut-height: 30px; width: 100%; margin-top: 2px; }
.mo-affection {
  display: inline-flex; align-items: center; gap: 3px; width: fit-content; padding: 2px 5px;
  border-radius: 999px; background: var(--mo-pink-well); color: var(--mo-sakura-ink); font-size: 12px; font-weight: 850; line-height: 1.2;
}
.mo-affection .mo-icon { width: 12px; height: 12px; }
.mo-contact-list { display: flex; flex-direction: column; gap: 7px; max-height: 176px; overflow-y: auto; touch-action: pan-y; }
.mo-contact-list .mo-contact {
  flex: none; display: grid; grid-template-columns: 34px minmax(0, 1fr) auto; align-items: center; gap: 4px;
  padding: 5px 3px; border: 1px solid var(--mo-line); border-radius: 11px; background: color-mix(in srgb, var(--mo-pink-well) 65%, transparent);
}
.mo-contact-list .mo-contact-avatar, .mo-event .mo-event-avatar { width: 34px; height: 34px; }
.mo-contact-list .mo-action { --cut-height: 24px; padding: 0 5px; font-size: 12px; }
.mo-contact-list .mo-affection { display: block; padding: 0; background: transparent; }
.mo-contact-list .mo-affection svg { display: none; }
.mo-alone { flex: 1; display: grid; place-content: center; justify-items: center; gap: 9px; color: var(--mo-ink-muted); text-align: center; font-size: 12.5px; font-weight: 700; }
.mo-alone svg { color: var(--mo-sakura-ink); }

.mo-w-feed, .mo-w-bag, .mo-w-skills, .mo-events, .mo-items, .mo-patch, .mo-changes { display: grid; gap: 7px; }
.mo-event, .mo-item, .mo-change, .mo-talent, .mo-skill {
  min-width: 0; border: 1px solid var(--mo-line); border-radius: 11px; background: var(--mo-well-bg);
  box-shadow: inset 0 1px 0 color-mix(in srgb, var(--mo-rim) 60%, transparent);
}
.mo-alert { background: #dc2b5e; color: #fff; }
.mo-event, .mo-talent { display: grid; grid-template-columns: auto minmax(0, 1fr); align-items: start; gap: 8px; padding: 7px 8px; }
.mo-event-copy > div, .mo-talent-name { display: flex; flex-wrap: wrap; align-items: baseline; gap: 2px 7px; }
.mo-event strong, .mo-talent strong { font-size: 13.5px; font-weight: 850; overflow-wrap: anywhere; }
.mo-event small { color: var(--mo-ink-muted); font-size: 12px; font-weight: 700; }
.mo-event p, .mo-item p, .mo-talent p, .mo-detail p { color: var(--mo-ink-sub); font-size: 13px; font-weight: 600; line-height: 1.54; white-space: pre-line; overflow-wrap: anywhere; }
.mo-expand, .mo-patch-toggle {
  display: flex; align-items: center; gap: 6px; min-height: 28px; padding: 3px 8px;
  border-radius: 8px; color: var(--mo-accent); font-size: 12.5px; font-weight: 800;
}
.mo-expand { justify-self: center; }
.mo-patch-toggle { border: 1px solid var(--mo-line); background: var(--mo-well-bg); color: var(--mo-ink-sub); }
.mo-patch-toggle > .mo-chevron { margin-left: auto; }
.mo-patch-toggle .mo-icon { color: var(--mo-accent); }
.mo-expand .mo-chevron, .mo-patch-toggle .mo-chevron { transition: transform .18s ease; }
[aria-expanded='true'] > .mo-chevron { transform: rotate(180deg); }
.mo-audit {
  --marker: var(--mo-accent);
  padding: 5px 8px; border-inline-start: 3px solid var(--marker); border-radius: 4px 8px 8px 4px;
  background: color-mix(in srgb, var(--marker) 12%, var(--mo-well-bg)); color: var(--mo-ink); font-size: 12.5px; font-weight: 800; overflow-wrap: anywhere;
}
.mo-audit[data-status='done'] { --marker: #17ad93; }
.mo-audit[data-status='error'] { --marker: #e44870; }
.mo-change { --mo-rarity: #479deb; display: grid; grid-template-columns: auto minmax(0, 1fr) minmax(0, auto); align-items: start; gap: 7px; padding: 6px 8px; }
.mo-change[data-tone='insert'] { --mo-rarity: #17ad93; }
.mo-change[data-tone='replace'] { --mo-rarity: #9674e4; }
.mo-change[data-tone='remove'] { --mo-rarity: #e44870; }
.mo-change small, .mo-change strong { display: block; overflow-wrap: anywhere; }
.mo-change small { color: var(--mo-ink-muted); font-size: 12px; }
.mo-change strong { font-size: 13px; font-weight: 850; }
.mo-change > b { max-width: 10em; color: var(--mo-ink); text-align: right; font: 850 12.5px/1.45 var(--sk-mono, monospace); white-space: pre-wrap; overflow-wrap: anywhere; }
.mo-empty { display: flex; align-items: center; gap: 6px; color: var(--mo-ink-muted); font-size: 12.5px; font-weight: 700; }
.mo-empty .mo-link { margin-left: auto; }
.mo-w-feed.is-empty { padding-block: 9px; }

[data-rarity='B'] { --mo-rarity: #43afda; }
[data-rarity='A'] { --mo-rarity: #a878f0; }
[data-rarity='S'] { --mo-rarity: #f2b84b; }
:is([data-rarity='SS'], [data-rarity='EX'], [data-rarity='SIN']) { --mo-rarity: #f45175; }
.mo-stamp {
  --cut-height: 18px; --mo-slant-glass: color-mix(in srgb, var(--mo-rarity) 30%, var(--mo-tile-face));
  padding-inline: 6px; color: var(--mo-ink); font: 850 12px/1 var(--sk-display, sans-serif);
}
.mo-item { padding: 6px 8px; border-left: 3px solid var(--mo-rarity); }
.mo-item-row { display: flex; align-items: center; gap: 5px; min-width: 0; }
.mo-item-row > strong { min-width: 0; font-size: 14px; font-weight: 850; line-height: 1.3; overflow-wrap: anywhere; }
.mo-quantity { flex: none; border: 1px solid var(--mo-line); color: var(--mo-ink); }
.mo-item-row .mo-action { margin-left: auto; }
.mo-item p { display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; margin-top: 3px; font-size: 12.5px; }

.mo-talent {
  border-inline-start: 3px solid var(--mo-violet); background: color-mix(in srgb, var(--mo-violet) 13%, var(--mo-well-bg));
  box-shadow: inset 1px 0 5px color-mix(in srgb, var(--mo-violet) 20%, transparent);
}
.mo-talent p { margin-top: 2px; font-size: 12.5px; }
.mo-skill-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 8px; }
.mo-skill { display: grid; grid-template-columns: auto minmax(0, 1fr) auto; align-items: center; align-content: center; gap: 3px 5px; padding: 7px; text-align: left; }
.mo-skill > svg { width: 23px; height: 17px; }
.mo-skill strong { font-size: 13px; font-weight: 850; line-height: 1.28; overflow-wrap: anywhere; }
.mo-skill-meta { display: flex; flex-wrap: wrap; align-items: center; gap: 3px 7px; color: var(--mo-ink-sub); font: 750 12px/1.35 var(--sk-mono, monospace); }
.mo-skill > .mo-skill-meta { grid-column: 2 / -1; }
.mo-skill-meta > span { border-left: 1px solid var(--mo-line); padding-left: 7px; }
.mo-skill[aria-expanded='true'] { border-color: #24d9f0; box-shadow: inset 0 0 0 1px #24d9f0, 0 0 7px #24d9f030; }
.mo-skill:hover:not(:disabled) { border-color: var(--mo-accent); }
.mo-detail {
  padding: 8px 11px 10px; border: 1px solid var(--mo-line); border-top: 2px solid var(--mo-rarity); border-radius: 10px;
  background: var(--mo-detail-bg); box-shadow: inset 0 1px 0 var(--mo-rim), 0 3px 9px var(--mo-depth);
}
.mo-detail header { display: flex; align-items: center; gap: 6px; }
.mo-detail strong { min-width: 0; font-size: 14px; font-weight: 850; overflow-wrap: anywhere; }
.mo-close { display: grid; flex: none; place-items: center; width: 25px; height: 25px; margin-left: auto; border-radius: 50%; background: var(--mo-well-bg); }
.mo-detail p { margin-top: 5px; color: var(--mo-ink); line-height: 1.55; }

.mo-float-pager, .mo-toast { position: absolute; left: 50%; transform: translateX(-50%); }
.mo-float-pager { bottom: 8px; z-index: 6; gap: 5px; height: 22px; padding: 0 10px; background: var(--mo-back-face); }
.mo-float-pager > span {
  width: 18px; height: 4.5px; border-radius: 999px; transform: skewX(-10deg);
  background: linear-gradient(90deg, #1638e8, #24e2f8); box-shadow: 0 0 8px rgba(36,212,248,.52);
}
[data-theme='night'] .mo-float-pager > span { background: #24e2f8; box-shadow: 0 0 9px rgba(36,226,248,.72); }
.mo-float-pager button { display: grid; place-items: center; width: 20px; height: 19px; color: var(--mo-ink-sub); transition: color .16s, transform .16s; }
.mo-float-pager button:hover { color: var(--mo-accent); transform: translateY(-1px); }
.mo-float-pager .mo-icon { width: 12px; height: 12px; }
.mo-toast {
  bottom: 36px; z-index: 8; display: flex; align-items: center; gap: 6px; max-width: calc(100% - 26px); width: max-content; padding: 5px 13px;
  border: 1px solid #8bd2ff99; border-radius: 999px; background: linear-gradient(155deg, #1743a3f5, #102e72ee);
  backdrop-filter: blur(12px); box-shadow: inset 0 1px 0 #c1e9ff66, 0 4px 10px var(--mo-depth); color: #f5faff;
  font-size: 13px; font-weight: 850; line-height: 1.35; overflow-wrap: anywhere; pointer-events: none;
}
.mo-reveal-enter-active, .mo-reveal-leave-active { transition: opacity .16s ease, translate .16s ease; }
.mo-reveal-enter-from, .mo-reveal-leave-to { opacity: 0; translate: 0 3px; }
@container (max-width: 370px) {
  .mo-w-hero { padding-inline: 11px; }
  .mo-hero-row { margin-inline: -11px; padding-inline: 9px; gap: 5px; }
  .mo-hero-row .mo-hero-avatar { width: 50px; height: 50px; }
  .mo-credit { gap: 2px; padding-inline: 3px; }
  .mo-credit .mo-icon { width: 12px; height: 12px; }
  .mo-credit .mo-chevron { width: 9px; height: 9px; }
  .mo-credit span { padding-left: 2px; }
  .mo-bento-pair .mo-widget-head { gap: 2px; padding-inline: 7px; }
  .mo-bento-pair h3, .mo-bento-pair .mo-link { gap: 2px; }
  .mo-contact-list { margin-inline: 5px; }
  .mo-contact-list .mo-contact { gap: 2px; padding-inline: 2px; }
  .mo-skill { gap: 3px; padding-inline: 5px; }
}
@media (prefers-reduced-motion: reduce) {
  .mo-tile, .mo-expand .mo-chevron, .mo-patch-toggle .mo-chevron, .mo-reveal-enter-active, .mo-reveal-leave-active { transition: none; }
}
</style>
<style scoped>
.mo-today-root[data-section] .mo-feed-scroll {
  padding: 8px 10px 14px; gap: 9px; touch-action: pan-y; overscroll-behavior-y: contain;
}
.mo-today-root[data-section] :is(.mo-location,.mo-back,.mo-credit,.mo-link,.mo-points,.mo-expand,.mo-patch-toggle) { min-height: 40px; font-size: 13px; }
.mo-today-root[data-section] .mo-today-head { padding: 5px 9px; background: var(--mo-date-face); border-radius: 5px 16px 5px 5px; }
.mo-today-root[data-section] .mo-clock { background: none; padding: 0; }
.mo-today-root[data-section] .mo-credit { max-width: 100%; }
.mo-today-root[data-section] .mo-shortcut { font-size: 13px; line-height: 1.35; }
.mo-today-root[data-section] .mo-contact-list { max-height: none; overscroll-behavior-y: auto; touch-action: pan-y; }
.mo-today-root[data-section] :is(.mo-event,.mo-item,.mo-talent,.mo-detail) p { font-weight: 500; font-size: 14px; line-height: 1.65; }
.mo-today-root[data-section] :is(.mo-event,.mo-item,.mo-talent,.mo-detail) strong { font-size: 15px; }
.mo-tabs {
  z-index: 3; display: grid; grid-template-columns: repeat(5,minmax(0,1fr)); gap: 3px; flex: none;
  padding: 5px 8px 7px; background: linear-gradient(113deg,#193457,#13213c); border-top: 1px solid var(--hs-foil);
}
.mo-today-root .mo-tabs button {
  display: flex; align-items: center; justify-content: center; gap: 4px; padding: 4px; border-radius: 5px 11px 5px 5px;
  color: #eff5ff; min-height: 44px; font: 650 14px/1.4 var(--hs-ui); white-space: nowrap;
}
.mo-tabs button svg { width: 10px; height: 13px; color: var(--mo-accent); }
.mo-tabs button:last-child { color: var(--hs-gold); border: 1px solid #ebce8e82; }
.mo-tabs button:last-child svg { width: 15px; height: 15px; color: inherit; }
.mo-tabs button[aria-pressed=true] { background: var(--mo-tile-face); color: var(--mo-ink); box-shadow: inset 0 -3px var(--hs-foil); }
@container handset (orientation: landscape) and (min-width: 580px) {
  .mo-today-root[data-section] { flex-direction: row; }
  .mo-tabs { order: -1; width: 84px; grid-template-columns: 1fr; grid-template-rows: repeat(5,minmax(44px,1fr)); padding: 6px; border-top: 0; border-right: 1px solid var(--hs-foil); overflow-y: auto; }
  .mo-today-root[data-section] .mo-today-head { display: flex; gap: 8px; }
  .mo-today-root[data-section] .mo-today-place { display: flex; align-items: center; gap: 14px; }
  .mo-today-root[data-section] .mo-clock { white-space: nowrap; }
  .mo-today-root[data-section='实况'] .mo-feed-scroll {
    display: grid; align-content: start; align-items: start; grid-template-columns: minmax(0,1fr) minmax(0,1.08fr);
  }
  .mo-today-root[data-section='实况'] .mo-today-head { grid-column: 1/-1; }
  .mo-today-root[data-section='实况'] .mo-bento-pair { grid-area: 2/2/4/3; }
  .mo-today-root[data-section='实况'] .mo-w-shortcuts { grid-column: 1; }
  .mo-today-root[data-section] .mo-items { grid-template-columns: repeat(2,minmax(0,1fr)); }
}
@container handset (orientation: landscape) and (max-width: 723px) {
  .mo-today-root[data-section='实况'] .mo-feed-scroll { display: flex; }
  .mo-today-root[data-section] .mo-today-place { gap: 8px; flex-wrap: wrap; }
}
</style>
