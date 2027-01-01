<template>
  <section class="coast" aria-label="天海学园入学档案">
    <CoastFilm :paused="reduced || reading" />
    <header class="coast-nav">
      <div class="coast-badge"><AmamiMark /><span>入学档案</span></div>
      <div class="coast-tools">
        <svg viewBox="0 0 250 52" preserveAspectRatio="none" aria-hidden="true">
          <path d="M19 6 250 1v45L2 51Z" fill="#041655"/>
          <path d="M15 2h235v38L0 44Z" fill="#fff"/>
          <path d="M15 2h9L9 44H0Z" fill="#5bfcff"/>
        </svg>
        <button type="button" aria-label="入学指南" @click="openGuide">
          <AdmissionIcon name="info" />
          入学指南
          <i v-if="environmentStatus === 'fail' || environmentStatus === 'warn'"></i>
        </button>
        <button type="button" :aria-label="reduced ? '开启动效' : '减少动效'" :title="reduced ? '开启动效' : '减少动效'" @click="$emit('motion')">
          <AdmissionIcon :name="reduced ? 'play' : 'pause'" />
        </button>
        <button type="button" aria-label="兑换码" title="兑换码" :aria-expanded="codeOpen" @click="$emit('code')">
          <svg viewBox="0 0 24 24" width="21" height="21" fill="none" stroke="currentColor" stroke-width="1.9" aria-hidden="true">
            <path d="M2 6h20v4a2 2 0 0 0 0 4v4H2v-4a2 2 0 0 0 0-4ZM15 6v3m0 2v2m0 2v3M6 12h6m-3-3v6"/>
          </svg>
        </button>
      </div>
    </header>
    <div class="coast-copy">
      <h1><AmamiTitle /></h1>
      <button type="button" class="coast-start" @click="$emit('begin')">
        <svg class="coast-pass" viewBox="0 0 330 78" aria-hidden="true" preserveAspectRatio="none">
          <path d="M32 12h298l-34 58L2 78Z" fill="#58fbff"/>
          <path d="M22 6 315 0l-28 61L0 70Z" fill="#05267b"/>
          <path d="M21 12h225L227 57 7 62Z" fill="#fff"/>
          <path d="M25 14h8L16 60H8ZM36 14h4L22 60h-4Z" fill="#1285ff"/>
          <g class="coast-go">
            <path d="m251 18 24 15-35 17 16-17Z" fill="#fff283"/>
            <path d="m273 18 20 15-32 16 18-16Z" fill="#fff"/>
          </g>
        </svg>
        <span>开始登记</span>
      </button>
    </div>
    <div class="coast-cache"><slot name="assistant" /></div>
    <dialog ref="guide" class="am-guide" aria-labelledby="am-welcome-title" @close="reading=false" @click.self="guide?.close()">
    <div class="am-welcome">
    <header class="am-guide-bar">
      <h2 id="am-welcome-title">入学指南</h2>
      <button type="button" aria-label="关闭入学指南" autofocus @click="guide?.close()"><AdmissionIcon name="x" :size="24"/></button>
    </header>
    <div class="am-welcome__status">
      <details class="am-env am-card am-card--marked" :data-status="environmentStatus">
        <summary>
          <span class="am-env__dot" aria-hidden="true"></span>
          <strong>{{ environmentStatusLabel }}</strong>
          <small>登记环境</small>
          <b class="am-num">{{ environmentPassedCount }} / {{ environmentChecks.length }}</b>
          <AdmissionIcon class="am-env__chevron" name="chevron-down" :size="15" />
        </summary>
        <div class="am-env__body">
          <div class="am-env__head">
            <p>酒馆助手、提示词模板与 MVU 变量的准备情况。</p>
            <button type="button" class="am-btn am-btn--sm am-btn--quiet" :disabled="isChecking" @click="runEnvironmentCheck">
              <AdmissionIcon name="rotate" :size="14" :class="{ 'am-spin': isChecking }" />
              <span>重新检测</span>
            </button>
          </div>
          <ul>
            <li v-for="item in environmentChecks" :key="item.id" :data-status="item.status">
              <span class="am-env__icon"><AdmissionIcon :name="statusIcon(item.status)" :size="15" /></span>
              <div>
                <strong>{{ item.label }}</strong>
                <small>{{ statusText(item.status) }}</small>
                <p>{{ item.detail }}</p>
              </div>
            </li>
          </ul>
          <p v-if="environmentSummary" class="am-note am-note--warn">{{ environmentSummary }}</p>
        </div>
      </details>

    </div>

    <ol class="am-flow am-stagger">
      <li v-for="item in WELCOME_FLOW" :key="item.index">
        <span class="am-flow__index am-num">{{ item.index }}</span>
        <AdmissionIcon :name="item.icon" :size="20" />
        <span class="am-flow__text">
          <strong>{{ item.title }}</strong>
          <small>{{ item.caption }}</small>
        </span>
      </li>
    </ol>

    <section class="am-library am-card am-card--marked" aria-label="填报资料室">
      <header class="am-card__head">
        <h2 class="am-card__title">填报资料室</h2>
      </header>

      <div class="am-library__tabs" role="tablist">
        <button
          v-for="entry in WELCOME_LIBRARY"
          :key="entry.id"
          type="button"
          role="tab"
          :aria-selected="active === entry.id"
          :class="{ 'is-active': active === entry.id }"
          @click="active = entry.id"
        >
          <AdmissionIcon :name="entry.icon" :size="17" />
          <span>
            <strong>{{ entry.title }}</strong>
            <small>{{ entry.caption }}</small>
          </span>
        </button>
      </div>

      <div class="am-library__panel" role="tabpanel">
        <template v-if="active === 'credits'">
          <p>{{ WELCOME_CREDITS.intro }}</p>
          <div class="am-library__links">
            <a v-for="link in WELCOME_CREDITS.links" :key="link.href" :href="link.href" target="_blank" rel="noreferrer">
              <AdmissionIcon name="link" :size="15" />
              <span>{{ link.label }}</span>
            </a>
          </div>
        </template>

        <ul v-else-if="active === 'models'" class="am-library__list">
          <li v-for="model in WELCOME_MODELS" :key="model">
            <AdmissionIcon name="sliders" :size="15" />
            <span>{{ model }}</span>
          </li>
        </ul>

        <ol v-else-if="active === 'prepare'" class="am-library__steps">
          <li v-for="(item, index) in WELCOME_PREPARATIONS" :key="index">
            <b class="am-num">{{ String(index + 1).padStart(2, '0') }}</b>
            <span>{{ item.text }}<em v-if="item.emphasis">{{ item.emphasis }}</em>{{ item.rest }}</span>
          </li>
        </ol>

        <dl v-else class="am-library__faq">
          <div v-for="item in WELCOME_FAQ" :key="item.q">
            <dt>{{ item.q }}</dt>
            <dd>{{ item.a }}</dd>
          </div>
          <p>如果你已经阅读完毕，欢迎进入下一页。</p>
        </dl>
      </div>
    </section>
    </div>
    </dialog>
  </section>
</template>

<script setup lang="ts">
import { ref } from 'vue';
import AmamiTitle from './AmamiTitle.vue';
import CoastFilm from './CoastFilm.vue';
import AmamiMark from '../../vector/AmamiMark.vue';
import './coast.scss';
import { useAdmissionEnvironmentCheck } from '../../../性斗学园测试版/开局/useAdmissionEnvironmentCheck';
import type { AdmissionCheckStatus } from '../../../性斗学园测试版/开局/useAdmissionEnvironmentCheck';
import AdmissionIcon from './AdmissionIcon.vue';
import {
  WELCOME_CREDITS,
  WELCOME_FAQ,
  WELCOME_FLOW,
  WELCOME_LIBRARY,
  WELCOME_MODELS,
  WELCOME_PREPARATIONS,
} from './welcome-library';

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

defineProps<{reduced:boolean;codeOpen:boolean}>();
defineEmits<{begin:[]; motion:[]; code:[]}>();
const active = ref(WELCOME_LIBRARY[0].id);
const guide = ref<HTMLDialogElement>();
const reading = ref(false);
function openGuide() {
  reading.value = true;
  guide.value!.showModal();
}


const statusIcon = (status: AdmissionCheckStatus) =>
  status === 'pass' ? 'check' : status === 'fail' ? 'x' : status === 'warn' ? 'alert' : 'rotate';
</script>

<style scoped lang="scss">
.am-welcome {
  display: grid;
  gap: 12px;
  padding-bottom: 12px;
}

/* ── 系统状态双栏条（环境检测 + 资源预载） ──────────────── */
.am-welcome__status {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  align-items: start;
  gap: 12px;
}

.am-env {
  --am-cut-size: 14px;
  --am-card-drop: drop-shadow(4px 4px 0 var(--am-deep));
  padding: 0;
}

.am-env summary {
  display: flex;
  align-items: center;
  gap: 10px;
  min-height: 46px;
  padding: 10px 16px;
  cursor: pointer;
  list-style: none;

  &::-webkit-details-marker {
    display: none;
  }

  strong {
    color: var(--am-text);
    font-size: var(--am-fs-13);
    font-weight: 800;
  }

  small {
    color: var(--am-text-3);
    font-size: var(--am-fs-12);
  }

  b {
    margin-left: auto;
    color: var(--am-cyan);
    font-size: var(--am-fs-14);
  }
}

.am-env__dot {
  flex: 0 0 auto;
  width: 10px;
  height: 10px;
  background: var(--am-text-3);
  transform: rotate(45deg);
}

.am-env[data-status='pass'] .am-env__dot {
  background: var(--am-green);
}

.am-env[data-status='warn'] .am-env__dot {
  background: var(--am-gold);
}

.am-env[data-status='fail'] .am-env__dot {
  background: var(--am-red);
}

.am-env__chevron {
  color: var(--am-text-3);
  transition: transform 0.18s ease;
}

.am-env[open] .am-env__chevron {
  transform: rotate(180deg);
}

.am-env__body {
  display: grid;
  gap: 10px;
  padding: 0 16px 16px;

  ul {
    display: grid;
    gap: 8px;
    margin: 0;
    padding: 0;
    list-style: none;
  }

  li {
    display: flex;
    gap: 10px;
    padding: 10px 12px;
    background: #ffffff0f;
    box-shadow: inset 0 0 0 1px var(--am-line);
  }

  li div {
    display: grid;
    gap: 2px;
    min-width: 0;
  }

  li strong {
    color: var(--am-text);
    font-size: var(--am-fs-13);
  }

  li small {
    justify-self: start;
    color: var(--am-text-3);
    font-size: var(--am-fs-11);
    font-weight: 700;
  }

  li p {
    margin: 0;
    color: var(--am-text-2);
    font-size: var(--am-fs-12);
    line-height: 1.6;
  }

  li[data-status='pass'] small {
    color: var(--am-green);
  }

  li[data-status='fail'] small {
    color: var(--am-red);
  }
}

.am-env__head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding-top: 10px;
  border-top: 1px solid var(--am-line);

  p {
    margin: 0;
    color: var(--am-text-3);
    font-size: var(--am-fs-12);
  }
}

.am-env__icon {
  display: grid;
  place-items: center;
  flex: 0 0 auto;
  width: 26px;
  height: 26px;
  background: #ffffff14;
  color: var(--am-text-3);
  transform: rotate(45deg);

  :deep(.am-icon) {
    transform: rotate(-45deg);
  }
}

li[data-status='pass'] .am-env__icon {
  background: var(--am-green);
  color: var(--am-void);
}

li[data-status='fail'] .am-env__icon {
  background: var(--am-red);
  color: #fff;
}

li[data-status='warn'] .am-env__icon {
  background: var(--am-gold);
  color: var(--am-void);
}

.am-spin {
  animation: am-spin 0.9s linear infinite;
}

@keyframes am-spin {
  to {
    transform: rotate(360deg);
  }
}

/* ── 流程条（悬停锐利点亮，静置零循环） ──────────────── */
.am-flow {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 12px;
  margin: 0;
  padding: 0;
  list-style: none;

  li {
    position: relative;
    display: flex;
    align-items: center;
    gap: 12px;
    padding: 13px 20px;
    isolation: isolate;

    &::before {
      content: '';
      position: absolute;
      inset: 0;
      z-index: -1;
      background:
        linear-gradient(180deg, #ffffff1c 0, #ffffff05 40%, #ffffff00 41%),
        repeating-linear-gradient(90deg, #8af0ff59 0 1px, transparent 1px 6px) right 16px bottom 8px / 60px 5px no-repeat,
        linear-gradient(180deg, #22399a 0%, #132262 55%, #0b1545 100%);
      box-shadow:
        inset 0 2px 0 #8af0ffb3,
        inset 4px 0 0 var(--am-cyan),
        inset 0 0 0 1px #3d59cf,
        7px 7px 0 #01030d,
        0 26px 30px -18px #000000e6;
      transform: skewX(var(--am-skew));
      transition:
        background 0.16s ease,
        box-shadow 0.16s ease;
    }

    &:hover::before {
      box-shadow:
        inset 0 2px 0 #e9fdff,
        inset 5px 0 0 var(--am-red),
        inset 0 0 0 1px var(--am-cyan),
        7px 7px 0 #01030d,
        0 0 30px -6px #21dff399;
    }

    :deep(.am-icon) {
      color: var(--am-cyan-2);
    }
  }
}

.am-flow__index {
  color: var(--am-cyan);
  font-size: var(--am-fs-34);
  line-height: 1;
  text-shadow:
    2px 2px 0 #f43252a6,
    4px 4px 0 #01030d;
}

.am-flow__text {
  display: grid;
  line-height: 1.25;

  strong {
    color: var(--am-text);
    font-size: var(--am-fs-15);
    font-weight: 900;
    font-style: italic;
  }

  small {
    color: var(--am-text-3);
    font-size: var(--am-fs-12);
  }
}

/* ── 资料室 ───────────────────────────────────────────── */
.am-library {
  padding: 14px 18px 16px;

  .am-card__head {
    margin-bottom: 12px;
    padding-bottom: 8px;
  }
}

.am-library__tabs {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 8px;

  button {
    position: relative;
    display: flex;
    align-items: center;
    gap: 10px;
    padding: 10px 14px;
    border: 0;
    background: none;
    color: var(--am-text-2);
    text-align: left;
    isolation: isolate;
    transform: skewX(var(--am-skew-soft));
    transition: color 0.14s ease;

    &::before {
      content: '';
      position: absolute;
      inset: 0;
      z-index: -1;
      background: linear-gradient(180deg, #1a2b70 0%, #0d1748 100%);
      box-shadow:
        inset 0 1px 0 #ffffff26,
        inset 0 0 0 1px var(--am-line-2),
        0 4px 0 #01030d;
      transition:
        background 0.14s ease,
        box-shadow 0.14s ease,
        transform 0.14s ease;
    }

    &:hover {
      color: var(--am-cyan-2);

      &::before {
        box-shadow:
          inset 0 1px 0 #ffffff40,
          inset 0 0 0 1px var(--am-cyan),
          0 4px 0 #01030d;
      }
    }

    &.is-active {
      color: var(--am-void);

      &::before {
        background: linear-gradient(180deg, #a6f6ff 0%, #21dff3 46%, #11b6d6 100%);
        box-shadow:
          inset 0 2px 0 #ffffffcc,
          0 4px 0 #0a6f86,
          6px 8px 0 #01030d,
          0 0 26px -6px #21dff3b3;
        transform: translateY(-2px);
      }
    }
  }

  span {
    display: grid;
    line-height: 1.25;
  }

  strong {
    font-size: var(--am-fs-13);
    font-weight: 800;
  }

  small {
    font-size: var(--am-fs-11);
    opacity: 0.76;
  }
}

.am-library__panel {
  margin-top: 10px;
  max-height: 320px;
  overflow-y: auto;
  padding: 12px 15px;
  background: linear-gradient(180deg, #030820 0%, #071036 100%);
  box-shadow:
    inset 0 3px 12px #000000cc,
    inset 0 0 0 1px #2a3e9a,
    0 1px 0 #8af0ff1f;
  color: var(--am-text-2);
  font-size: var(--am-fs-13);
  line-height: 1.7;

  p {
    margin: 0;
  }
}

.am-library__links {
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
  margin-top: 10px;
  padding-bottom: 4px;

  a {
    display: inline-flex;
    align-items: center;
    gap: 7px;
    padding: 6px 16px;
    background: linear-gradient(180deg, #bcf9ff 0%, #21dff3 48%, #10b0d2 100%);
    box-shadow:
      inset 0 2px 0 #ffffffd9,
      0 3px 0 #0a6f86,
      4px 6px 0 #01030d;
    color: var(--am-void);
    font-size: var(--am-fs-12);
    font-weight: 800;
    text-decoration: none;
    transform: skewX(var(--am-skew-soft));
    transition:
      transform 0.14s ease,
      box-shadow 0.14s ease;

    &:hover {
      transform: skewX(var(--am-skew-soft)) translateY(-1px);
      box-shadow:
        inset 0 2px 0 #fff,
        0 4px 0 #0a6f86,
        5px 7px 0 #01030d,
        0 8px 18px -4px #21dff399;
    }

    &:active {
      transform: skewX(var(--am-skew-soft)) translateY(2px);
      box-shadow:
        inset 0 1px 4px #0000004d,
        0 1px 0 #0a6f86,
        2px 3px 0 #01030d;
    }
  }
}

.am-library__list,
.am-library__steps {
  display: grid;
  gap: 8px;
  margin: 0;
  padding: 0;
  list-style: none;
}

.am-library__list li {
  display: flex;
  align-items: center;
  gap: 8px;
  font-weight: 700;
}

.am-library__steps li {
  display: flex;
  gap: 12px;

  b {
    color: var(--am-cyan);
  }

  em {
    color: var(--am-red);
    font-style: normal;
    font-weight: 900;
  }
}

.am-library__faq {
  display: grid;
  gap: 12px;
  margin: 0;

  dt {
    color: var(--am-text);
    font-weight: 900;
  }

  dd {
    margin: 2px 0 0;
  }

  p {
    color: var(--am-text-3);
  }
}

@media (max-width: 900px) {
  .am-welcome__status {
    grid-template-columns: minmax(0, 1fr);
  }

  .am-flow {
    grid-template-columns: minmax(0, 1fr);
  }

  .am-library__tabs {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

@media (max-width: 600px) {
  .am-library__tabs {
    grid-template-columns: minmax(0, 1fr);
  }
}
</style>
