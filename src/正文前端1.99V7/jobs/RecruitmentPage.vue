<template>
  <section class="amami-jobs" :class="{ 'hh-page notice-desk': handheld }" aria-label="招工启事" @keydown.esc.stop.prevent="goBack">
    <component :is="'style'">{{ handheld ? mobileStyles : recruitmentStyles }}</component>
    <img
      v-if="!handheld"
      class="amami-jobs-background"
      :src="recruitmentArtworkUrl"
      alt="如月诗乃在信息服务中心指向招工公告板"
      draggable="false"
    />
    <div class="amami-jobs-board">
      <svg v-if="!handheld" viewBox="0 0 800 900" preserveAspectRatio="none" aria-hidden="true" class="amami-jobs-cork">
        <defs>
          <pattern :id="paperId" width="31" height="31" patternUnits="userSpaceOnUse">
            <path d="M0 31V0h31" fill="none" stroke="#befff1" stroke-opacity=".24" stroke-width="1.2" />
            <circle cx="1" cy="1" r="1.7" fill="#e7ffe1" opacity=".31" />
          </pattern>
        </defs>
        <path d="M0 0H800L773 900H0Z" fill="#182341" />
        <path d="M0 0H793L766 900H0Z" fill="#ffcc54" />
        <path d="M0 0H779L752 900H0Z" fill="var(--jobs-board)" />
        <path d="m0 393 765 385-3 87L0 470Zm0 106 762 379-2 25-760-380Z" fill="#0f193e" opacity=".14" />
        <path d="M0 0H779L752 900H0Z" :fill="'url(#' + paperId + ')'" />
        <path d="m754 896 12-402 2 147 20-263-11 241-13 281Z" fill="#f79148" />
        <path d="m0 891 708 9H0Z" fill="#ffe8aa" />
      </svg>

      <header class="amami-jobs-header">
        <button
          ref="backButton"
          class="amami-jobs-back"
          type="button"
          :aria-label="selectedJob ? '返回岗位列表' : '返回校园地图'"
          @click="goBack"
        >
          <MapIcon name="back" /><span v-if="handheld">{{ selectedJob ? '列表' : '返回' }}</span>
        </button>
        <svg
          class="amami-jobs-horn"
          viewBox="0 0 105 84"
          aria-hidden="true"
          stroke="#102846"
          stroke-width="3.2"
          stroke-linejoin="round"
          stroke-linecap="round"
        >
          <g transform="rotate(-19 48 40)">
            <path d="M13 44h18l6 26-5 6H21Z" fill="#ffcb43" />
            <path d="m30 52 8 4 1 8-6 1" fill="#ff805a" />
            <path d="M8 31h20v23H8Q-2 42 8 31Z" fill="#fd6846" />
            <path d="M17 29h16l38-16v59L33 55H17Z" fill="#fffae0" />
            <path d="M17 43h16l38 8v21L33 55H17Z" fill="#91dada" stroke="none" />
            <path d="M17 29h16l38-16v59L33 55H17zM32 29v25" fill="none" />
            <path d="M69 10q-18 29-1 61c17 23 22-69 1-61Z" fill="#ff6846" />
            <ellipse cx="73" cy="41" rx="8" ry="27" fill="#bb342e" />
            <path fill="#ffdf74" d="M67 31c12 0 13 20 0 20q-4-10 0-20Z" />
            <path d="m22 35 5-1m12 2 17-6" stroke="white" />
          </g>
          <path d="m86 10 7-8m-2 18 12-5m-10 15 8 2" stroke="#fff196" stroke-width="4.5" />
        </svg>
        <h1>招工启事</h1>
        <span class="amami-jobs-count"
          ><b>{{ visibleJobs.length }}</b> 个岗位</span
        >
      </header>

      <nav v-show="!selectedJob" class="amami-jobs-filters" aria-label="岗位类别">
        <button
          v-for="value in categories"
          :key="value"
          type="button"
          :aria-pressed="category === value"
          @click="filterTo(value)"
        >
          {{ value }}
        </button>
      </nav>
      <div v-show="!selectedJob" ref="postings" class="amami-jobs-postings" :data-panel-scroll="handheld ? '' : null" @pointerdown="handheld && beginMousePan($event)">
        <aside v-if="handheld" class="notice-host">
          <img :src="recruitmentArtworkUrl" draggable="false" alt=""/>
          <strong>如月诗乃</strong><span>选好感兴趣的工作，就过来和我聊聊吧。</span>
        </aside>
        <button
          v-for="(job, index) in visibleJobs"
          :key="job.id"
          type="button"
          class="amami-job-posting"
          :data-job-id="job.id"
          :data-icon="job.icon"
          :style="{ '--order': index }"
          @click="selectJob(job, $event)"
        >
          <WorkplacePrint :scene="job.icon" />
          <svg class="amami-job-pin" viewBox="0 0 48 43" aria-hidden="true">
            <ellipse cx="28" cy="32" rx="17" ry="8" fill="#171f3d" opacity=".32" />
            <path d="m17 38 8-19" stroke="#2d3954" stroke-width="4" />
            <path d="m16 37 8-19" stroke="#fffddc" stroke-width="1.6" />
            <ellipse cx="23" cy="22" rx="14" ry="11" fill="#8a261c" stroke="#591c10" stroke-width="1.6" />
            <path d="M12 19 14 7l22 2-1 13c0 8-23 6-23-3Z" fill="#ec5536" stroke="#76271a" stroke-width="1.8" />
            <ellipse cx="25" cy="10" rx="13" ry="8" fill="#ff9469" stroke="#892219" stroke-width="1.8" />
            <ellipse cx="21" cy="9" rx="5" ry="2.7" fill="#ffe9bb" />
          </svg>
          <b class="amami-job-number">{{ jobNumber(job) }}</b>
          <div class="amami-job-strip">
            <span class="amami-job-seal"><JobGlyph :name="job.icon" /></span>
            <span
              ><strong>{{ job.title }}</strong
              ><small>{{ job.workplace }}</small></span
            >
            <MapIcon name="chevron" />
          </div>
        </button>
      </div>

      <section
        v-if="selectedJob"
        ref="detail"
        class="amami-job-detail"
        :data-icon="selectedJob.icon"
        aria-label="岗位详情"
        tabindex="-1"
      >
        <header class="amami-job-detail-nav">
          <button v-if="!handheld" type="button" class="amami-job-detail-back" @click="clearSelection">
            <MapIcon name="grid" />返回列表
          </button>
          <div class="amami-job-turn">
            <button type="button" aria-label="上一份启事" @click="step(-1)"><MapIcon name="chevron" /><span v-if="handheld">上一份</span></button>
            <strong>{{ selectionIndex + 1 }} / {{ visibleJobs.length }}</strong>
            <button type="button" aria-label="下一份启事" @click="step(1)"><span v-if="handheld">下一份</span><MapIcon name="chevron" /></button>
          </div>
        </header>
        <div :key="selectedJob.id" class="amami-job-sheet" aria-live="polite"
          :data-panel-scroll="handheld ? '' : null" @pointerdown="handheld && beginMousePan($event)">
          <WorkplacePrint :scene="selectedJob.icon" />
          <div class="amami-job-description">
            <div class="amami-job-name">
              <span class="amami-job-seal"><JobGlyph :name="selectedJob.icon" /></span>
              <div>
                <small>{{ selectedJob.workplace }}</small>
                <h2>{{ selectedJob.title }}</h2>
              </div>
              <strong>{{ selectedJob.tags.join(' · ') }}</strong>
            </div>
            <div class="amami-job-location"><MapIcon name="pin" />{{ selectedJob.area }}</div>
            <p class="amami-job-summary">{{ selectedJob.summary }}</p>
            <ul>
              <li v-for="duty in selectedJob.duties" :key="duty"><MapIcon name="check" />{{ duty }}</li>
            </ul>
            <p v-if="error" role="alert" class="amami-job-error">{{ error }}</p>
          </div>
        </div>
        <footer class="amami-job-actions">
          <button type="button" class="amami-job-locate" @click="emit('locate', selectedJob.locationId)">
            <MapIcon name="map" />在地图查看
          </button>
          <button type="button" class="amami-job-consult" @click="emit('consult', selectedJob)">
            向诗乃咨询<MapIcon name="chevron" />
          </button>
        </footer>
      </section>
    </div>
    <aside v-if="!handheld" class="amami-jobs-service" aria-label="信息服务中心">
      <svg viewBox="0 0 540 224" preserveAspectRatio="none" aria-hidden="true">
        <path d="M11 51 376 39l61-31-18 30 90-3 26 15-7 156-20 16-479-6-21-12Z" fill="#071e36" />
        <path
          d="M2 38 373 32l62-31-19 30 96-3 17 16-6 154-19 17-489-6-15-13Z"
          fill="var(--jobs-sheet)"
          stroke="#071e36"
          stroke-width="4"
        />
        <path d="M0 167 18 199 504 207l14-13-1 9-15 10-488-6L0 195Z" fill="#fbb437" />
        <path d="m23 78 461-5m-457 112 461 6" fill="none" stroke="var(--jobs-rule)" stroke-dasharray="4 4" />
      </svg>
      <strong class="amami-jobs-attendant">如月诗乃</strong>
      <p v-if="selectedJob" :key="selectedJob.id">{{ selectedJob.summary }}</p>
      <p v-else>选好感兴趣的工作，<br />就过来和我聊聊吧。</p>
    </aside>
  </section>
</template>
<script setup lang="ts">
import { computed, nextTick, onMounted, ref, useId } from 'vue';
import MapIcon from '../map/MapIcon.vue';
import JobGlyph from './JobGlyph.vue';
import WorkplacePrint from './WorkplacePrint.vue';
import { campusJobs, recruitmentArtworkUrl, type CampusJob } from './catalog';
import recruitmentStyles from './recruitment.css?raw';
import mobileStyles from './jobs-phone.css?raw';
import { usePhonePresentation } from '../fullscreen/fullscreen-controller';
import { beginMousePan } from '../mobile/reader-pan';

defineProps<{ error?: string }>();
const handheld = usePhonePresentation();
const emit = defineEmits<{ back: []; locate: [id: number]; consult: [job: CampusJob] }>();
const paperId = 'noticeboard-' + useId();
const backButton = ref<HTMLButtonElement | null>(null);
const postings = ref<HTMLElement | null>(null);
const detail = ref<HTMLElement | null>(null);
const categories = ['全部岗位', '商业服务', '校园服务'] as const;
const category = ref<(typeof categories)[number]>('全部岗位');
const selectedJob = ref<CampusJob | null>(null);
const visibleJobs = computed(() =>
  campusJobs.filter(job => category.value === '全部岗位' || job.category === category.value),
);
const selectionIndex = computed(() => visibleJobs.value.findIndex(job => job.id === selectedJob.value?.id));
const jobNumber = (job: CampusJob) => String(campusJobs.indexOf(job) + 1).padStart(2, '0');
let boardScrollTop = 0;
function filterTo(value: typeof category.value) {
  category.value = value;
  if (postings.value) postings.value.scrollTop = 0;
}
async function selectJob(job: CampusJob, event: MouseEvent) {
  const from = (event.currentTarget as HTMLElement).getBoundingClientRect();
  boardScrollTop = postings.value?.scrollTop ?? 0;
  selectedJob.value = job;
  await nextTick();
  const card = detail.value!;
  card.focus({ preventScroll: true });
  if (handheld.value || card.ownerDocument.defaultView!.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const to = card.getBoundingClientRect();
  card.animate(
    [
      {
        transformOrigin: '0 0',
        transform:
          'translate(' +
          (from.left - to.left) +
          'px,' +
          (from.top - to.top) +
          'px) scale(' +
          from.width / to.width +
          ',' +
          from.height / to.height +
          ') rotate(-4deg)',
        opacity: 0.52,
      },
      { transformOrigin: '0 0', transform: 'translate(0,0) scale(1,1) rotate(0)', opacity: 1 },
    ],
    { duration: 330, easing: 'cubic-bezier(.14,.78,.22,1.05)' },
  );
}
function step(dir: number) {
  const entries = visibleJobs.value;
  selectedJob.value = entries[(selectionIndex.value + dir + entries.length) % entries.length];
}
async function clearSelection() {
  const id = selectedJob.value!.id;
  selectedJob.value = null;
  await nextTick();
  const board = postings.value!;
  board.scrollTop = boardScrollTop;
  const button = board.querySelector<HTMLButtonElement>('[data-job-id="' + id + '"]')!;
  button.focus({ preventScroll: true });
  const bounds = board.getBoundingClientRect();
  const target = button.getBoundingClientRect();
  if (target.top < bounds.top || target.bottom > bounds.bottom) board.scrollTop += target.top - bounds.top - 12;
}
function goBack() {
  if (selectedJob.value) void clearSelection();
  else emit('back');
}
onMounted(() => backButton.value?.focus({ preventScroll: true }));
</script>
