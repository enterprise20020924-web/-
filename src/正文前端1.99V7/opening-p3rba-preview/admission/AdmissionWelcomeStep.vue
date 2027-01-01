<template>
  <section class="am-welcome am-enter" aria-labelledby="am-welcome-title">
    <!-- 主机标题屏级非对称海报舞台：3D 浑天仪星环偏轴穿插 + 真可交互纯 SVG 抗锯齿刀刃主菜单 -->
    <div class="am-poster">
      <div class="am-poster__astrolabe" aria-hidden="true">
        <AdmissionSealArt class="am-poster__seal" />
      </div>

      <div class="am-poster__tape" aria-hidden="true">
        <span class="am-amb"
          >AMAMI ACADEMY // NEWCOMER REGISTRY // STUDENT RECORD // VER 1.99 // AMAMI ACADEMY // NEWCOMER REGISTRY //&nbsp;</span
        >
      </div>

      <div class="am-poster__lead">
        <div class="am-poster__clearance">
          <span class="am-poster__stamp">
            <svg class="am-poster__stamp-bg" viewBox="0 0 156 26" preserveAspectRatio="none" aria-hidden="true">
              <polygon points="8,0 156,0 148,26 0,26" fill="#ffffff" />
              <polygon points="8,0 14,0 6,26 0,26" fill="#f43252" />
            </svg>
            <b>AMAMI // ENTRY</b>
          </span>
          <span class="am-poster__sub">天海学园 · 新生入学登记终端</span>
        </div>

        <h1 id="am-welcome-title" class="am-poster__title">
          <span class="am-poster__line">
            <span v-for="(char, index) in TITLE_LINE_1" :key="index" class="am-poster__char" :style="{ '--am-i': index }">{{
              char
            }}</span>
          </span>
          <em class="am-poster__accent-line">
            <svg class="am-poster__title-slash" viewBox="0 0 420 28" preserveAspectRatio="none" aria-hidden="true">
              <polygon points="12,6 420,0 406,26 0,28" fill="#071e76" fill-opacity=".86" />
              <polygon points="10,22 108,21 103,28 5,28" fill="#f43252" />
              <polygon points="112,21 206,19 201,27 107,28" fill="#ffffff" />
              <polygon points="210,19 412,15 406,26 205,27" fill="#1fe5f7" />
            </svg>
            <span
              v-for="(char, index) in TITLE_LINE_2"
              :key="index"
              class="am-poster__char"
              :style="{ '--am-i': index + TITLE_LINE_1.length }"
              >{{ char }}</span
            >
          </em>
        </h1>

        <p class="am-poster__lede">从一个名字，到独一无二的你。写下你的来历，开启属于你的学园生活。</p>

        <!-- 真·可交互主菜单指令刀刃列：纯 SVG 抗锯齿矢量尾翼与动态瞄准游标 -->
        <nav class="am-cmds am-stagger" aria-label="入学主菜单指令">
          <button
            v-for="(cmd, idx) in MENU_COMMANDS"
            :key="cmd.id"
            type="button"
            class="am-cmd"
            :class="{ 'is-hot': activeCmd === idx }"
            :style="{ '--cmd-i': idx }"
            @mouseenter="activeCmd = idx"
            @focus="activeCmd = idx"
            @click="triggerCommand(cmd.id)"
          >
            <span class="am-cmd__frame" aria-hidden="true">
              <svg class="am-cmd__cap-l" viewBox="0 0 26 52" preserveAspectRatio="none">
                <polygon class="am-cmd__body-poly" points="16,2 26,2 26,50 0,50" />
                <polygon class="am-cmd__lead-poly" points="16,2 23,2 7,50 0,50" />
                <path class="am-cmd__topline" d="M23 2.5H26" stroke-width="1.2" vector-effect="non-scaling-stroke" />
              </svg>
              <span class="am-cmd__mid"></span>
              <svg class="am-cmd__fins" viewBox="0 0 68 52" preserveAspectRatio="none">
                <polygon class="am-cmd__body-poly" points="0,2 20,2 4,50 0,50" />
                <path class="am-cmd__topline" d="M0 2.5H20" stroke-width="1.2" vector-effect="non-scaling-stroke" />
                <polygon class="am-cmd__fin-cyan" points="23,2 31,2 15,50 7,50" />
                <polygon class="am-cmd__fin-gap" points="33,2 39,2 23,50 17,50" />
                <polygon class="am-cmd__fin-red" points="41,2 66,2 50,50 25,50" />
              </svg>
            </span>

            <span class="am-cmd__cursor" aria-hidden="true">
              <svg viewBox="0 0 14 16" fill="none">
                <polygon points="0,1 14,8 0,15" fill="currentColor" />
              </svg>
            </span>

            <span class="am-cmd__num am-num">{{ cmd.num }}</span>

            <span class="am-cmd__content">
              <AdmissionIcon :name="cmd.icon" :size="17" />
              <strong>{{ cmd.title }}</strong>
              <span class="am-cmd__code">{{ cmd.code }}</span>
              <small>{{ cmd.caption }}</small>
            </span>
          </button>
        </nav>
      </div>
    </div>

    <!-- 等高双栏闭合矢量状态磁贴：环境就绪磁贴 + 资源预载磁贴 -->
    <div class="am-telemetry-strip">
      <div class="am-env" :data-status="environmentStatus">
        <button
          type="button"
          class="am-env__capsule"
          :aria-expanded="envOpen"
          @click="envOpen = !envOpen"
        >
          <AdmissionPlate kind="capsule" :tone="envTone" :default-width="460" :default-height="44" />
          <span class="am-env__led" aria-hidden="true"><i></i></span>
          <strong>{{ environmentStatusLabel }}</strong>
          <small>登记环境</small>
          <b class="am-env__count am-num">{{ environmentPassedCount }}/{{ environmentChecks.length }}</b>
          <AdmissionIcon class="am-env__chevron" :name="envOpen ? 'minus' : 'chevron-down'" :size="14" />
        </button>

        <div v-if="envOpen" class="am-env__drawer">
          <AdmissionPlate kind="well" tone="well" :default-width="460" :default-height="196" />
          <div class="am-env__head">
            <p>酒馆助手、提示词模板与 MVU 变量的准备情况。</p>
            <button type="button" class="am-btn am-btn--sm am-btn--quiet" :disabled="isChecking" @click="runEnvironmentCheck">
              <AdmissionIcon name="rotate" :size="14" :class="{ 'am-spin': isChecking }" />
              <span>重新检测</span>
            </button>
          </div>
          <ul>
            <li v-for="item in environmentChecks" :key="item.id" :data-status="item.status">
              <span class="am-env__icon"><AdmissionIcon :name="statusIcon(item.status)" :size="14" /></span>
              <div>
                <strong>{{ item.label }}</strong>
                <small>{{ statusText(item.status) }}</small>
                <p>{{ item.detail }}</p>
              </div>
            </li>
          </ul>
          <p v-if="environmentSummary" class="am-note am-note--warn">{{ environmentSummary }}</p>
        </div>
      </div>

      <slot name="assistant" />
    </div>

    <!-- 三层精密矢量「填报资料室」：闭合装甲外舱 + 立体双行键帽页签 + 内嵌下沉阅读深槽 -->
    <section class="am-folio" aria-labelledby="am-folio-title">
      <AdmissionPlate kind="folio" :default-width="940" :default-height="182" />

      <header class="am-folio__head">
        <span class="am-card__index">LIB</span>
        <h2 id="am-folio-title" class="am-folio__title">填报资料室</h2>
        <span class="am-folio__code am-num" aria-hidden="true">ARCHIVE // MANUAL</span>
        <i class="am-folio__rule" aria-hidden="true"></i>
        <span class="am-folio__meta">需要时，随手翻阅</span>
      </header>

      <div class="am-folio__tabs" role="tablist" aria-label="资料室分卷">
        <button
          v-for="(entry, idx) in WELCOME_LIBRARY"
          :key="entry.id"
          type="button"
          role="tab"
          class="am-folio__tab"
          :aria-selected="active === entry.id"
          :class="{ 'is-active': active === entry.id }"
          @click="active = entry.id"
        >
          <AdmissionPlate
            kind="tab"
            :tone="active === entry.id ? 'paper' : 'glass'"
            :default-width="216"
            :default-height="52"
          />
          <span class="am-folio__tab-icon" aria-hidden="true">
            <AdmissionIcon :name="entry.icon" :size="15" />
          </span>
          <span class="am-folio__tab-copy">
            <strong>{{ entry.title }}</strong>
            <small>{{ entry.caption }}</small>
          </span>
          <b class="am-folio__tab-idx am-num" aria-hidden="true">0{{ idx + 1 }}</b>
        </button>
      </div>

      <div class="am-folio__well" role="tabpanel">
        <AdmissionPlate kind="well" tone="well" :default-width="908" :default-height="72" />

        <template v-if="active === 'credits'">
          <div class="am-folio__credits">
            <div class="am-folio__credits-copy">
              <span class="am-folio__well-tag am-num" aria-hidden="true">CREDITS // AUTHOR &amp; RELEASE</span>
              <p>{{ WELCOME_CREDITS.intro }}</p>
            </div>
            <div class="am-folio__links">
              <a
                v-for="link in WELCOME_CREDITS.links"
                :key="link.href"
                class="am-btn am-btn--sm am-btn--primary"
                :href="link.href"
                target="_blank"
                rel="noreferrer"
              >
                <span class="am-btn__mark" aria-hidden="true"></span>
                <AdmissionIcon name="link" :size="14" />
                <span>{{ link.label }}</span>
              </a>
            </div>
          </div>
        </template>

        <ul v-else-if="active === 'models'" class="am-folio__models">
          <li v-for="model in WELCOME_MODELS" :key="model">
            <AdmissionIcon name="sliders" :size="14" />
            <span>{{ model }}</span>
          </li>
        </ul>

        <ol v-else-if="active === 'prepare'" class="am-folio__steps">
          <li v-for="(item, index) in WELCOME_PREPARATIONS" :key="index">
            <b class="am-num">{{ String(index + 1).padStart(2, '0') }}</b>
            <span>{{ item.text }}<em v-if="item.emphasis">{{ item.emphasis }}</em>{{ item.rest }}</span>
          </li>
        </ol>

        <dl v-else class="am-folio__faq">
          <div v-for="item in WELCOME_FAQ" :key="item.q">
            <dt>{{ item.q }}</dt>
            <dd>{{ item.a }}</dd>
          </div>
        </dl>
      </div>
    </section>
  </section>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue';
import AdmissionSealArt from './AdmissionSealArt.vue';
import { useAdmissionEnvironmentCheck } from '../../../性斗学园测试版/开局/useAdmissionEnvironmentCheck';
import type { AdmissionCheckStatus } from '../../../性斗学园测试版/开局/useAdmissionEnvironmentCheck';
import AdmissionIcon from './AdmissionIcon.vue';
import AdmissionPlate from './AdmissionPlate.vue';
import type { AdmissionPlateTone } from './admission-svg';
import type { AdmissionIconName } from './icon-paths';
import {
  WELCOME_CREDITS,
  WELCOME_FAQ,
  WELCOME_LIBRARY,
  WELCOME_MODELS,
  WELCOME_PREPARATIONS,
} from './welcome-library';

const emit = defineEmits<{
  (e: 'start-roster'): void;
  (e: 'start-custom'): void;
  (e: 'start-life-sim'): void;
}>();

const {
  environmentChecks,
  environmentSummary,
  environmentPassedCount,
  environmentStatus,
  environmentStatusLabel,
  isChecking,
  statusText,
  runEnvironmentCheck,
} = useAdmissionEnvironmentCheck();

const active = ref(WELCOME_LIBRARY[0].id);
const envOpen = ref(false);
const activeCmd = ref(0);

const envTone = computed<AdmissionPlateTone>(() => {
  if (environmentStatus.value === 'pass') return 'ok';
  if (environmentStatus.value === 'fail') return 'warn';
  return 'glass';
});

interface MenuCommandItem {
  id: 'roster' | 'custom' | 'lifesim';
  num: string;
  title: string;
  code: string;
  caption: string;
  icon: AdmissionIconName;
}

const MENU_COMMANDS: MenuCommandItem[] = [
  {
    id: 'roster',
    num: '01',
    title: '选择角色入学',
    code: 'PRESET CAST',
    caption: '进入全屏角色名册，选定预设人物或校园身份',
    icon: 'id-card',
  },
  {
    id: 'custom',
    num: '02',
    title: '创建空白档案',
    code: 'BLANK DOSSIER',
    caption: '跳过预设选角，从零自由定制姓名、卷宗与配点',
    icon: 'file',
  },
  {
    id: 'lifesim',
    num: '03',
    title: '生活模拟模式',
    code: 'LIFE SIM',
    caption: '扮演学园既有角色，开启纯日常模拟路线',
    icon: 'users',
  },
];

function triggerCommand(id: MenuCommandItem['id']) {
  if (id === 'roster') emit('start-roster');
  else if (id === 'custom') emit('start-custom');
  else emit('start-life-sim');
}

const TITLE_LINE_1 = [...'你的故事，'];
const TITLE_LINE_2 = [...'从这里入档。'];

const statusIcon = (status: AdmissionCheckStatus) =>
  status === 'pass' ? 'check' : status === 'fail' ? 'x' : status === 'warn' ? 'alert' : 'rotate';
</script>

<style scoped lang="scss">
.am-welcome {
  display: grid;
  gap: 11px;
  padding-bottom: 8px;
}

.am-welcome,
.am-poster__lead,
.am-folio,
.am-telemetry-strip > * {
  min-width: 0;
}

/* ── 主机标题屏级偏轴海报舞台 ── */
.am-poster {
  position: relative;
  min-height: 360px;
  padding: 8px 12px 12px 4px;
  overflow: hidden;
}

.am-poster__astrolabe {
  position: absolute;
  top: -12px;
  right: -6px;
  z-index: 0;
  width: min(50%, 422px);
  aspect-ratio: 460 / 370;
  pointer-events: none;
  filter: drop-shadow(0 18px 36px rgba(4, 20, 92, 0.44));
}

.am-poster__seal {
  width: 100%;
  height: 100%;
}

.am-poster__tape {
  position: absolute;
  right: -8%;
  bottom: 30px;
  left: -4%;
  z-index: 0;
  overflow: hidden;
  padding: 4px 0;
  background: rgba(182, 248, 255, 0.11);
  box-shadow:
    inset 0 1px 0 rgba(224, 254, 255, 0.28),
    inset 0 -1px 0 rgba(224, 254, 255, 0.2);
  color: rgba(214, 252, 255, 0.4);
  font-family: var(--am-font-num);
  font-size: var(--am-fs-11);
  font-style: italic;
  font-weight: 800;
  letter-spacing: 0.28em;
  white-space: nowrap;
  transform: rotate(-4deg);
  pointer-events: none;

  span {
    display: inline-block;
    animation: am-tape-scroll 26s linear infinite;
  }
}

@keyframes am-tape-scroll {
  from {
    transform: translateX(0);
  }
  to {
    transform: translateX(-45%);
  }
}

.am-poster__lead {
  position: relative;
  z-index: 1;
  display: grid;
  justify-items: start;
  gap: 10px;
  max-width: 660px;
}

.am-poster__clearance {
  display: inline-flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 10px;
}

.am-poster__stamp {
  position: relative;
  isolation: isolate;
  display: inline-flex;
  align-items: center;
  height: 26px;
  padding: 0 16px 0 18px;
  color: var(--am-ink);
  font-family: var(--am-font-num);
  font-size: var(--am-fs-11);
  font-style: italic;
  font-weight: 900;
  letter-spacing: 0.22em;
  filter: drop-shadow(3px 3px 0 rgba(5, 22, 94, 0.44));
}

.am-poster__stamp-bg {
  position: absolute;
  inset: 0;
  z-index: -1;
  width: 100%;
  height: 100%;
}

.am-poster__sub {
  padding: 3px 12px;
  background: rgba(5, 22, 92, 0.74);
  box-shadow: inset 0 0 0 1px rgba(176, 250, 255, 0.48);
  color: #ffffff;
  font-family: var(--am-font-display);
  font-size: var(--am-fs-12);
  font-weight: 900;
  letter-spacing: 0.16em;
  text-shadow: var(--am-text-halo-sm);
  clip-path: polygon(6px 0, 100% 0, calc(100% - 6px) 100%, 0 100%);
}

.am-poster__title {
  display: grid;
  gap: 4px;
  margin: 0;
  color: #ffffff;
  font-family: var(--am-font-display);
  font-size: var(--am-fs-64);
  font-style: italic;
  font-weight: 900;
  line-height: 1.04;
  letter-spacing: 0.01em;
  text-shadow:
    3px 3px 0 var(--am-red),
    7px 8px 0 rgba(3, 14, 68, 0.88);
}

.am-poster__accent-line {
  position: relative;
  isolation: isolate;
  display: inline-block;
  justify-self: start;
  padding: 0 22px 6px 8px;
  color: #e8feff;
  font-style: italic;
  text-shadow:
    3px 3px 0 #072282,
    6px 7px 0 rgba(3, 14, 68, 0.92);
}

.am-poster__title-slash {
  position: absolute;
  right: -6px;
  bottom: 0;
  left: -4px;
  z-index: -1;
  width: calc(100% + 10px);
  height: 38px;
  pointer-events: none;
}

.am-poster__char {
  display: inline-block;
}

:global(.am-root[data-motion='full']) .am-poster__char {
  animation: am-char-drop 260ms var(--am-ease-out) backwards;
  animation-delay: calc(var(--am-i, 0) * 26ms + 60ms);
}

@keyframes am-char-drop {
  from {
    opacity: 0;
    transform: translateY(18px) skewX(-12deg) scale(0.94);
  }
  to {
    opacity: 1;
    transform: none;
  }
}

.am-poster__lede {
  max-width: 500px;
  margin: 0;
  padding: 4px 14px 4px 12px;
  border-left: 3.5px solid var(--am-cyan);
  background: linear-gradient(90deg, rgba(5, 22, 92, 0.56) 0%, rgba(5, 22, 92, 0) 94%);
  color: #ffffff;
  font-size: var(--am-fs-14);
  font-weight: 700;
  text-shadow: var(--am-text-halo);
}

/* ── 真·可交互纯 SVG 矢量主菜单指令刀刃列 ── */
.am-cmds {
  display: grid;
  gap: 8px;
  width: min(100%, 568px);
  margin-top: 3px;
}

.am-cmd {
  position: relative;
  isolation: isolate;
  display: flex;
  align-items: center;
  gap: 10px;
  width: calc(100% - var(--cmd-i, 0) * 22px);
  min-height: 49px;
  margin-left: calc(var(--cmd-i, 0) * 22px);
  padding: 6px 64px 6px 22px;
  border: 0;
  background: none;
  color: #ffffff;
  text-align: left;
  filter: drop-shadow(4px 5px 0 rgba(4, 18, 84, 0.46));
  transition:
    transform 170ms var(--am-ease-out),
    filter 170ms var(--am-ease-out),
    color 150ms var(--am-ease-out);

  &:active {
    transform: translateX(6px) scale(0.985);
  }
}

.am-cmd__frame {
  position: absolute;
  inset: 0;
  z-index: -1;
  pointer-events: none;
}

.am-cmd__cap-l {
  position: absolute;
  top: 0;
  bottom: 0;
  left: 0;
  width: 26px;
  height: 100%;
}

.am-cmd__mid {
  position: absolute;
  top: 3.85%;
  right: 67.5px;
  bottom: 3.85%;
  left: 25.5px;
  background: #0b2ea8;
  box-shadow: inset 0 1.2px 0 rgba(210, 252, 255, 0.52);
  transition:
    background 160ms var(--am-ease-out),
    box-shadow 160ms var(--am-ease-out);
}

.am-cmd__body-poly {
  fill: #0b2ea8;
  transition: fill 160ms var(--am-ease-out);
}

.am-cmd__lead-poly {
  fill: var(--am-cyan);
  transition: fill 160ms var(--am-ease-out);
}

.am-cmd__topline {
  stroke: rgba(210, 252, 255, 0.52);
  transition: stroke 160ms var(--am-ease-out);
}

.am-cmd__fins {
  position: absolute;
  top: 0;
  right: 0;
  bottom: 0;
  width: 68px;
  height: 100%;
}

.am-cmd__fin-cyan {
  fill: var(--am-cyan);
}

.am-cmd__fin-gap {
  fill: #071e76;
}

.am-cmd__fin-red {
  fill: var(--am-red);
}

.am-cmd__cursor {
  display: grid;
  place-items: center;
  flex: 0 0 auto;
  width: 13px;
  height: 15px;
  color: var(--am-cyan-2);
  opacity: 0.42;
  transform: translateX(-3px);
  transition:
    opacity 160ms var(--am-ease-out),
    transform 160ms var(--am-ease-out),
    color 160ms var(--am-ease-out);

  svg {
    display: block;
    width: 100%;
    height: 100%;
  }
}

.am-cmd__num {
  flex: 0 0 auto;
  color: var(--am-cyan-2);
  font-size: var(--am-fs-30);
  line-height: 1;
  letter-spacing: -0.03em;
  transition: color 150ms var(--am-ease-out);
}

.am-cmd__content {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  gap: 3px 9px;
  min-width: 0;

  :deep(.am-icon) {
    align-self: center;
    color: var(--am-cyan-2);
    transition: color 150ms var(--am-ease-out);
  }

  strong {
    font-family: var(--am-font-display);
    font-size: var(--am-fs-17);
    font-weight: 900;
    letter-spacing: 0.03em;
    text-shadow: var(--am-text-halo-sm);
  }

  small {
    flex-basis: 100%;
    color: var(--am-text-2);
    font-size: var(--am-fs-11);
    font-weight: 700;
    line-height: 1.25;
    text-shadow: var(--am-text-halo-sm);
    transition: color 150ms var(--am-ease-out);
  }
}

.am-cmd__code {
  padding: 1px 7px;
  background: rgba(182, 248, 255, 0.16);
  color: var(--am-cyan-2);
  font-family: var(--am-font-num);
  font-size: var(--am-fs-10);
  font-style: italic;
  font-weight: 800;
  letter-spacing: 0.18em;
  clip-path: polygon(5px 0, 100% 0, calc(100% - 5px) 100%, 0 100%);
  transition:
    background 150ms var(--am-ease-out),
    color 150ms var(--am-ease-out);
}

.am-cmd.is-hot {
  color: var(--am-ink);
  transform: translateX(10px);
  filter: drop-shadow(4px 4px 0 var(--am-cyan)) drop-shadow(5px 6px 0 rgba(4, 18, 84, 0.54));

  .am-cmd__mid {
    background: #ffffff;
    box-shadow: inset 0 1.2px 0 #ffffff;
  }

  .am-cmd__body-poly {
    fill: #ffffff;
  }

  .am-cmd__lead-poly {
    fill: var(--am-red);
  }

  .am-cmd__topline {
    stroke: #ffffff;
  }

  .am-cmd__cursor {
    opacity: 1;
    color: var(--am-red);
    transform: translateX(0);
  }

  .am-cmd__num {
    color: var(--am-red);
  }

  .am-cmd__content {
    :deep(.am-icon) {
      color: var(--am-cobalt);
    }

    strong {
      text-shadow: none;
    }

    small {
      color: var(--am-ink-2);
      text-shadow: none;
    }
  }

  .am-cmd__code {
    background: var(--am-cobalt);
    color: #ffffff;
  }
}

/* ── 等高闭合矢量状态磁贴带 ── */
.am-telemetry-strip {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  align-items: start;
  gap: 12px;
}

.am-env {
  min-width: 0;
}

.am-env__capsule {
  position: relative;
  isolation: isolate;
  display: flex;
  align-items: center;
  gap: 9px;
  width: 100%;
  min-height: 44px;
  padding: 6px 15px 6px 14px;
  border: 0;
  background: none;
  color: #ffffff;
  text-align: left;
  transition: transform 150ms var(--am-ease-out);

  strong {
    font-family: var(--am-font-display);
    font-size: var(--am-fs-13);
    font-weight: 900;
    text-shadow: var(--am-text-halo-sm);
  }

  small {
    color: var(--am-cyan-2);
    font-size: var(--am-fs-11);
    font-weight: 800;
    text-shadow: var(--am-text-halo-sm);
  }
}

@media (hover: hover) and (pointer: fine) {
  .am-env__capsule:hover {
    transform: translateY(-1px);
  }
}

.am-env__led {
  display: grid;
  place-items: center;
  flex: 0 0 auto;
  width: 20px;
  height: 20px;
  background: rgba(5, 22, 92, 0.62);
  box-shadow: inset 0 0 0 1px rgba(176, 250, 255, 0.5);
  clip-path: polygon(4px 0, 100% 0, calc(100% - 4px) 100%, 0 100%);

  i {
    width: 8px;
    height: 8px;
    background: var(--am-green);
    transform: rotate(45deg);
  }

  .am-env[data-status='warn'] & i {
    background: var(--am-gold);
  }

  .am-env[data-status='fail'] & i {
    background: var(--am-red);
  }
}

.am-env__count {
  margin-left: auto;
  padding: 2px 8px;
  background: rgba(5, 22, 92, 0.72);
  box-shadow: inset 0 0 0 1px rgba(158, 240, 255, 0.44);
  color: var(--am-cyan-2);
  font-size: var(--am-fs-12);
  line-height: 1.2;
  clip-path: polygon(4px 0, 100% 0, calc(100% - 4px) 100%, 0 100%);
}

.am-env__chevron {
  color: var(--am-cyan-2);
}

.am-env__drawer {
  position: relative;
  isolation: isolate;
  display: grid;
  gap: 10px;
  margin-top: 7px;
  padding: 12px 15px 14px;

  ul {
    display: grid;
    gap: 7px;
    margin: 0;
    padding: 0;
    list-style: none;
  }

  li {
    display: grid;
    grid-template-columns: 24px minmax(0, 1fr);
    gap: 9px;
    align-items: start;
    padding: 8px 10px;
    background: rgba(16, 68, 192, 0.34);
    box-shadow: inset 0 0 0 1px rgba(148, 232, 255, 0.28);
    font-size: var(--am-fs-12);

    strong {
      margin-right: 8px;
      color: #ffffff;
    }

    small {
      color: var(--am-cyan-2);
      font-weight: 700;
    }

    p {
      margin: 2px 0 0;
      color: var(--am-text-2);
    }
  }
}

.am-env__head {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding-bottom: 8px;
  border-bottom: 1px solid rgba(148, 232, 255, 0.28);

  p {
    margin: 0;
    color: var(--am-text-2);
    font-size: var(--am-fs-12);
  }
}

.am-env__icon {
  display: grid;
  place-items: center;
  width: 22px;
  height: 22px;
  background: rgba(24, 210, 126, 0.22);
  box-shadow: inset 0 0 0 1px rgba(114, 246, 188, 0.55);
  color: var(--am-green);
}

.am-spin {
  animation: am-spin 0.9s linear infinite;
}

@keyframes am-spin {
  to {
    transform: rotate(360deg);
  }
}

/* ── 三层精密矢量「填报资料室」主舱 ── */
.am-folio {
  position: relative;
  isolation: isolate;
  display: grid;
  gap: 9px;
  padding: 12px 16px 14px;
}

.am-folio__head {
  display: flex;
  align-items: center;
  gap: 10px;
  min-width: 0;
  padding: 2px 4px 7px;
  box-shadow: inset 0 -1px 0 rgba(164, 242, 255, 0.34);
}

.am-folio__title {
  margin: 0;
  color: #ffffff;
  font-family: var(--am-font-display);
  font-size: var(--am-fs-15);
  font-weight: 900;
  letter-spacing: 0.04em;
  text-shadow: var(--am-text-halo);
}

.am-folio__code {
  padding: 1px 7px;
  background: rgba(6, 24, 96, 0.62);
  box-shadow: inset 0 0 0 1px rgba(164, 242, 255, 0.38);
  color: var(--am-cyan-2);
  font-size: var(--am-fs-10);
  letter-spacing: 0.18em;
  clip-path: polygon(4px 0, 100% 0, calc(100% - 4px) 100%, 0 100%);
}

.am-folio__rule {
  flex: 1 1 24px;
  height: 1px;
  background: linear-gradient(90deg, rgba(164, 242, 255, 0.52), transparent);
}

.am-folio__meta {
  color: var(--am-text-2);
  font-size: var(--am-fs-11);
  font-weight: 700;
  letter-spacing: 0.1em;
  white-space: nowrap;
}

.am-folio__tabs {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 8px;
}

.am-folio__tab {
  position: relative;
  isolation: isolate;
  display: flex;
  align-items: center;
  gap: 9px;
  min-width: 0;
  min-height: 52px;
  padding: 7px 12px 10px 14px;
  border: 0;
  background: none;
  color: var(--am-text);
  text-align: left;
  transition:
    transform 150ms var(--am-ease-out),
    color 150ms var(--am-ease-out);

  &.is-active {
    color: var(--am-ink);
    transform: translateY(-2px);

    .am-folio__tab-icon {
      background: rgba(22, 68, 232, 0.12);
      box-shadow: inset 0 0 0 1px rgba(22, 68, 232, 0.32);
      color: var(--am-cobalt);
    }

    .am-folio__tab-copy strong {
      text-shadow: none;
    }

    .am-folio__tab-copy small {
      color: var(--am-ink-2);
      text-shadow: none;
    }

    .am-folio__tab-idx {
      color: var(--am-red);
      opacity: 0.95;
    }
  }
}

@media (hover: hover) and (pointer: fine) {
  .am-folio__tab:hover:not(.is-active) {
    color: #ffffff;
    transform: translateY(-1px);

    .am-folio__tab-icon {
      background: rgba(31, 229, 247, 0.28);
      color: #ffffff;
    }
  }
}

.am-folio__tab-icon {
  display: grid;
  place-items: center;
  flex: 0 0 auto;
  width: 28px;
  height: 28px;
  background: rgba(7, 28, 108, 0.62);
  box-shadow: inset 0 0 0 1px rgba(164, 242, 255, 0.42);
  color: var(--am-cyan-2);
  clip-path: polygon(5px 0, 100% 0, calc(100% - 5px) 100%, 0 100%);
  transition:
    background 150ms var(--am-ease-out),
    color 150ms var(--am-ease-out);
}

.am-folio__tab-copy {
  display: grid;
  gap: 2px;
  min-width: 0;
  line-height: 1.22;

  strong {
    overflow: hidden;
    font-family: var(--am-font-display);
    font-size: var(--am-fs-13);
    font-weight: 900;
    letter-spacing: 0.02em;
    text-overflow: ellipsis;
    text-shadow: var(--am-text-halo-sm);
    white-space: nowrap;
  }

  small {
    overflow: hidden;
    color: var(--am-text-2);
    font-size: var(--am-fs-11);
    font-weight: 700;
    text-overflow: ellipsis;
    text-shadow: var(--am-text-halo-sm);
    white-space: nowrap;
  }
}

.am-folio__tab-idx {
  align-self: flex-start;
  margin-left: auto;
  color: var(--am-cyan-2);
  font-size: var(--am-fs-10);
  line-height: 1;
  opacity: 0.66;
}

.am-folio__well {
  position: relative;
  isolation: isolate;
  padding: 11px 16px 12px;
}

.am-folio__well-tag {
  display: inline-block;
  margin-bottom: 3px;
  color: var(--am-cyan-2);
  font-size: var(--am-fs-10);
  letter-spacing: 0.18em;
  opacity: 0.85;
}

.am-folio__credits {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 10px 18px;
}

.am-folio__credits-copy {
  flex: 1 1 320px;
  min-width: 0;

  p {
    margin: 0;
    color: #ffffff;
    font-size: var(--am-fs-13);
    font-weight: 600;
    line-height: 1.55;
  }
}

.am-folio__links {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;

  a {
    text-decoration: none;
  }
}

.am-folio__models {
  display: flex;
  flex-wrap: wrap;
  gap: 8px 10px;
  margin: 0;
  padding: 0;
  list-style: none;

  li {
    position: relative;
    display: inline-flex;
    align-items: center;
    gap: 7px;
    padding: 5px 14px 5px 13px;
    border-left: 3px solid var(--am-cyan);
    background: rgba(18, 76, 208, 0.56);
    box-shadow:
      inset 0 1px 0 rgba(224, 254, 255, 0.38),
      inset 0 0 0 1px rgba(158, 240, 255, 0.44);
    color: #ffffff;
    font-size: var(--am-fs-12);
    font-weight: 700;

    :deep(.am-icon) {
      color: var(--am-cyan-2);
    }
  }
}

.am-folio__steps {
  display: grid;
  gap: 7px;
  margin: 0;
  padding: 0;
  list-style: none;

  li {
    display: flex;
    align-items: baseline;
    gap: 10px;
    padding-bottom: 5px;
    border-bottom: 1px solid rgba(148, 232, 255, 0.18);
    color: var(--am-text);
    font-size: var(--am-fs-13);

    &:last-child {
      padding-bottom: 0;
      border-bottom: 0;
    }

    b {
      padding: 1px 6px;
      background: rgba(31, 229, 247, 0.2);
      box-shadow: inset 0 0 0 1px rgba(164, 242, 255, 0.44);
      color: var(--am-cyan-2);
      font-size: var(--am-fs-11);
    }

    em {
      margin-inline: 2px;
      padding: 1px 6px;
      background: rgba(255, 255, 255, 0.2);
      color: #ffffff;
      font-style: normal;
      font-weight: 800;
    }
  }
}

.am-folio__faq {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 240px), 1fr));
  gap: 10px 16px;
  margin: 0;

  > div {
    padding: 6px 10px 6px 11px;
    border-left: 2.5px solid var(--am-cyan);
    background: rgba(16, 68, 192, 0.34);
    box-shadow: inset 0 0 0 1px rgba(148, 232, 255, 0.24);
  }

  dt {
    color: var(--am-cyan-2);
    font-size: var(--am-fs-13);
    font-weight: 800;
  }

  dd {
    margin: 3px 0 0;
    color: var(--am-text);
    font-size: var(--am-fs-12);
    line-height: 1.5;
  }
}

@media (max-width: 900px) {
  .am-folio__tabs {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .am-folio__code {
    display: none;
  }
}

@media (max-width: 820px) {
  .am-poster {
    min-height: 0;
  }

  .am-poster__astrolabe {
    top: 8px;
    right: -2%;
    width: 44%;
  }

  .am-poster__title {
    font-size: var(--am-fs-46);
  }

  .am-cmd {
    width: calc(100% - var(--cmd-i, 0) * 10px);
    margin-left: calc(var(--cmd-i, 0) * 10px);
  }

  .am-telemetry-strip {
    grid-template-columns: minmax(0, 1fr);
  }
}

@media (max-width: 600px) {
  .am-poster__astrolabe {
    top: 56px;
    right: -12%;
    width: 54%;
    opacity: 0.72;
  }

  .am-poster__title {
    font-size: var(--am-fs-40);
  }

  .am-poster__lede {
    max-width: 74%;
  }

  .am-cmd {
    width: 100%;
    margin-left: 0;
    padding-right: 54px;
    padding-left: 16px;
  }

  .am-cmd.is-hot {
    transform: translateX(3px);
  }

  .am-cmd__code,
  .am-folio__meta,
  .am-folio__tab-copy small {
    display: none;
  }

  .am-folio {
    padding: 10px 12px 12px;
  }

  .am-folio__tab {
    min-height: 40px;
    padding: 5px 10px 8px;
  }
}
</style>
