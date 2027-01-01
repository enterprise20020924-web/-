<template>
  <section ref="root" class="kisaragi-bank" aria-label="如月银行"
    :class="{ 'shows-note': noteOpen, 'moon-desk hh-page': phonePresentation, 'is-night': phonePresentation && isMidnightMode }"
    @keydown.esc.stop.prevent="leaveBank">
    <component :is="'style'">{{ phonePresentation ? phoneStyles : bankStyles }}</component>
    <template v-if="!phonePresentation">
    <img
      class="kisaragi-bank-background"
      :src="artworkUrl"
      alt="如月银行柜员手持借贷合同，在明亮的蓝白柜台后接待"
      draggable="false"
    />
    <svg class="kisaragi-curtain" viewBox="0 0 1300 800" preserveAspectRatio="none" fill="none" aria-hidden="true">
      <path d="M0 0H626L542 800H0Z" fill="var(--bank-paper)" />
      <path d="M0 0H620L0 663Z" fill="var(--bank-edge)" opacity=".34" />
      <path d="M550 800 637 0H612L523 800Z" fill="#081b58" />
      <path d="M544 800 630 0H624L534 800Z" fill="#ffd05e" />
      <path d="M0 792 531 780 520 800H0ZM601 248 622 70 601 104Z" fill="#b41447" />
      <path d="M0 756 141 800H0ZM1300 800H666L1300 630Z" fill="#18236c" />
      <path d="M1300 800H889L1300 735Z" fill="#d1264e"/>
      <path d="M1300 701 1073 777 1300 746Z" fill="#ffcc67"/>
    </svg>
    </template>
    <header class="kisaragi-bank-header" :inert="noteOpen || mobileConfirm">
      <svg v-if="phonePresentation" class="moon-sky" viewBox="0 0 410 68" preserveAspectRatio="none" fill="none" aria-hidden="true">
        <path d="M0 0H410V63H0Z" fill="#172644"/>
        <path d="M0 0H211L152 63H0Z" fill="#7c183b"/>
        <path d="M0 0H130L37 63H0Z" fill="#a22847"/>
        <path d="M0 61H410M46 8Q157 100 294-8M-16 6Q93 87 186-4M162 63l33-35M225 9H365" stroke="#f7da97" stroke-opacity=".64"/>
        <path d="M126 55H172M79 4H189" stroke="#ffe5af" stroke-dasharray="1 4"/>
        <path d="M0 64H166L171 67 180 64H410M212 5l2 5 5 1-5 2-2 5-1-5-5-2 5-1Z" fill="#f7e1a4"/>
      </svg>
      <svg v-else class="kisaragi-crown" viewBox="0 0 1160 65" preserveAspectRatio="none" fill="none" aria-hidden="true">
        <path d="M0 0H1160V48L0 61Z" fill="#091651"/>
        <path d="M0 0H361L224 57 0 64Z" fill="#ad103e"/>
        <path d="M60 0H349L165 37 0 53V25Z" fill="#df2653"/>
        <path d="M0 63 298 49 186 63ZM382 0 295 31 342 0ZM737 40 1160 44V52Z" fill="#ffdb72"/>
        <path d="M1077 0 917 26 1160 0M493 0 313 31 281 45Z" fill="#5657b6"/>
        <path d="M621 0 1160 41" stroke="#ffcf71" opacity=".64"/>
      </svg>
      <button type="button" class="kisaragi-back" :aria-label="phonePresentation ? '返回' : '返回校园地图'" @click="$emit('back')">
        <MapIcon name="back" /><span v-if="phonePresentation">返回</span>
      </button>
      <div class="kisaragi-bank-brand"><strong>如月银行</strong></div>
      <div class="kisaragi-wallet">
        <MoonCoin/><small>持有</small><strong>{{ format(wallet) }}</strong> CP
      </div>
    </header>

    <div class="kisaragi-bank-layout" :class="{ 'shows-account': bankPage === 'account' }" :inert="noteOpen || mobileConfirm">
      <div class="kisaragi-page-switch" role="group" aria-label="银行业务">
        <button
          type="button"
          :aria-pressed="bankPage === 'apply'"
          aria-controls="kisaragi-apply"
          @click="changePage('apply')"
        >
          <MapIcon name="bank" />借款办理
        </button>
        <button
          type="button"
          :aria-pressed="bankPage === 'account'"
          aria-controls="kisaragi-account"
          @click="changePage('account')"
        >
          <MapIcon name="bookmark" />我的借款 <b v-if="openCount">{{ openCount }}</b>
        </button>
      </div>
      <section id="kisaragi-apply" class="kisaragi-panel kisaragi-application" aria-label="借款办理">
        <div class="kisaragi-panel-content" :data-panel-scroll="phonePresentation ? '' : null" @pointerdown="panContent">
          <div class="kisaragi-rate">
            <img v-if="phonePresentation" class="moon-clerk" :src="artworkUrl" alt="" draggable="false"/>
            <div>
              <small>年利率</small><strong>2.8<span>%</span></strong>
            </div>
            <p>{{ terms === 1 || repaymentMode === 'maturity' ? '到期还清' : '等额本金' }}<span>随借随还 · 按剩余本金计息</span></p>
            <button ref="noteButton" class="kisaragi-open-note" type="button" @click="openNote">
              试算明细 <MapIcon name="chevron"/>
            </button>
          </div>
          <div class="kisaragi-fields">
          <div>
          <label class="kisaragi-field-label" for="kisaragi-amount">借款金额 <small>天海信用点</small></label>
          <div class="kisaragi-amount-input">
            <MoonCoin/>
            <input
              id="kisaragi-amount"
              v-model.number="amount"
              type="number"
              min="1"
              step="100"
              inputmode="numeric"
              @input="confirming = false"
              @keydown.enter="finishInput"
            />
          </div>
          <div class="kisaragi-presets">
            <button
              v-for="value in [1000, 5000, 10000]"
              :key="value"
              type="button"
              :class="{ active: amount === value }"
              :aria-pressed="amount === value"
              @click="
                amount = value;
                confirming = false;
              "
            >
              {{ format(value, 0) }}
            </button>
          </div>
          </div>
          <div>
          <div class="kisaragi-field-label">还款期限 <small>30 个正文楼层 / 期</small></div>
          <div class="kisaragi-term-control">
            <button
              type="button"
              aria-label="减少期数"
              :disabled="terms <= 1"
              @click="
                terms--;
                confirming = false;
              "
            >
              <MapIcon name="minus" />
            </button>
            <div>
              <strong>{{ terms }}</strong
              ><span>期</span>
            </div>
            <button
              type="button"
              aria-label="增加期数"
              :disabled="terms >= 12"
              @click="
                terms++;
                confirming = false;
              "
            >
              <MapIcon name="plus" />
            </button>
          </div>
          <div class="kisaragi-term-presets">
            <button
              v-for="term in [1, 3, 6, 12]"
              :key="term"
              type="button"
              :class="{ active: terms === term }"
              :aria-pressed="terms === term"
              @click="
                terms = term;
                confirming = false;
              "
            >
              {{ term }} 期
            </button>
          </div>
          </div>
          </div>
          <div v-if="maturityAvailable && terms > 1" class="kisaragi-mode-choice" aria-label="还款方式">
            <button
              type="button"
              :class="{ active: repaymentMode === 'instalments' }"
              :aria-pressed="repaymentMode === 'instalments'"
              @click="
                repaymentMode = 'instalments';
                confirming = false;
              "
            >
              分期还款
            </button>
            <button
              type="button"
              :class="{ active: repaymentMode === 'maturity' }"
              :aria-pressed="repaymentMode === 'maturity'"
              @click="
                repaymentMode = 'maturity';
                confirming = false;
              "
            >
              到期还清
            </button>
          </div>
          <p class="kisaragi-rule">
            {{ repaymentMode === 'maturity' ? '在最后一期一次归还本金及利息。' : '每期自动归还等额本金及利息。' }}
            提前结清，利息只算实际经过的正文楼层。
          </p>
        </div>
        <div class="kisaragi-application-action">
          <div v-if="!confirming || phonePresentation" class="kisaragi-quote">
            <div>
              <span>{{ terms === 1 || repaymentMode === 'maturity' ? '到期应还' : '首期应还' }}</span
              ><strong>{{ format(quote.rows[0]?.total ?? 0) }}<small> CP</small></strong>
            </div>
            <div>
              <span>预计总利息</span><b>{{ format(quote.interest) }} CP</b>
            </div>
          </div>
          <p v-if="confirming && !phonePresentation" class="kisaragi-confirm-quote">
            借款 {{ format(safeAmount, 0) }} CP · {{ terms }} 期 · 本息合计 {{ format(quote.total) }} CP
          </p>
          <button
            type="button"
            class="kisaragi-primary"
            :disabled="busy || !validAmount || !ready"
            @click="requestLoan"
          >
            <MapIcon :name="confirming && !phonePresentation ? 'check' : 'bank'" />{{ confirming && !phonePresentation ? '确认签约并领取天海信用点' : '申请借款'
            }}<MapIcon name="chevron" /></button
          ><button v-if="confirming && !phonePresentation" type="button" class="kisaragi-cancel" @click="confirming = false">返回修改</button>
        </div>
      </section>

      <section id="kisaragi-account" class="kisaragi-panel kisaragi-account" aria-label="我的借款">
        <div class="kisaragi-panel-content" :data-panel-scroll="phonePresentation ? '' : null" @pointerdown="panContent">
          <template v-if="loan">
            <div class="kisaragi-contract-heading">
              <span class="kisaragi-status" :class="{ settled: !isLoanOpen(loan) }">{{
                isLoanOpen(loan) ? '还款中' : '已结清'
              }}</span
              ><select v-if="loans.length > 1" v-model="selectedId" aria-label="选择借款合同">
                <option v-for="(item, index) in loans" :key="item.id" :value="item.id">
                  借款 {{ index + 1 }} · {{ format(item.principal, 0) }} CP
                </option></select
              ><small v-else>贷款合同</small>
            </div>
            <div class="kisaragi-account-total">
              <span>借款总额</span><strong>{{ format(loan.principal, 0) }}<small> CP</small></strong>
            </div>
            <dl class="kisaragi-account-rows">
              <div>
                <dt>已还本金</dt>
                <dd>{{ format(loan.principal - loan.balance) }} CP</dd>
              </div>
              <div>
                <dt>剩余本金</dt>
                <dd>{{ format(loan.balance) }} CP</dd>
              </div>
              <div>
                <dt>已付利息</dt>
                <dd>{{ format(loan.interestPaid) }} CP</dd>
              </div>
              <div>
                <dt>当前利息</dt>
                <dd>{{ format(loan.interestDue) }} CP</dd>
              </div>
            </dl>
            <div v-if="loan.terms > 1 && loan.mode !== 'maturity'" class="kisaragi-progress">
              <div>
                <span>还款进度</span
                ><strong
                  >{{ paidPeriods(loan) }}<small> / {{ loan.terms }} 期</small></strong
                >
              </div>
              <div class="kisaragi-progress-track">
                <i :style="{ width: `${(1 - loan.balance / loan.principal) * 100}%` }"></i>
              </div>
            </div>
            <div v-if="isLoanOpen(loan)" class="kisaragi-next-payment">
              <span
                >{{ loan.terms === 1 || loan.mode === 'maturity' ? '到期应还' : '下期应还'
                }}<small>{{
                  nextPayment.remainingFloors > 0 ? `剩余 ${nextPayment.remainingFloors} 个正文楼层` : '已到还款时间'
                }}</small></span
              ><strong>{{ format(nextPayment.total) }}<small> CP</small></strong>
            </div>
            <div v-else class="kisaragi-repaid"><MapIcon name="check" /><strong>这笔借款已全部还清</strong></div>
            <div v-if="isLoanOpen(loan)" class="kisaragi-repayment-actions" role="group" aria-label="还款操作">
              <button type="button" class="kisaragi-primary" :disabled="busy" @click="askRepay(false)">
                {{ loan.terms === 1 || loan.mode === 'maturity' ? '偿还借款' : '偿还一期' }}</button
              ><button
                v-if="loan.terms > 1 && loan.mode !== 'maturity'"
                type="button"
                class="kisaragi-secondary"
                :disabled="busy"
                @click="askRepay(true)"
              >
                提前结清 <strong>{{ format(loan.balance + loan.interestDue) }} CP</strong>
              </button>
            </div>
          </template>
          <template v-else>
            <div class="kisaragi-empty">
              <MoonCoin/>
              <h3>当前没有借款</h3>
              <button class="kisaragi-secondary" type="button" @click="changePage('apply')">调整试算方案</button>
            </div>
            <div class="kisaragi-plan-preview">
              <span>当前方案预览</span>
              <dl class="kisaragi-account-rows">
                <div>
                  <dt>借款金额</dt>
                  <dd>{{ format(safeAmount, 0) }} CP</dd>
                </div>
                <div>
                  <dt>预计利息</dt>
                  <dd>{{ format(quote.interest) }} CP</dd>
                </div>
                <div>
                  <dt>本息合计</dt>
                  <dd>{{ format(quote.total) }} CP</dd>
                </div>
              </dl>
            </div>
          </template>
          <details v-if="!loan || isLoanOpen(loan)" class="kisaragi-schedule">
            <summary>查看{{ loan ? '原定' : '预计' }}还款计划<MapIcon name="chevron" /></summary>
            <div class="kisaragi-schedule-list">
              <div v-for="row in displaySchedule" :key="row.period">
                <span>{{ row.period }} 期</span
                ><span
                  >本金 {{ format(row.principal) }}<small>利息 {{ format(row.interest) }}</small></span
                ><strong>{{ format(row.total) }} CP</strong>
              </div>
            </div>
          </details>
          <p class="kisaragi-account-footnote">年利率 2.8%<span>12 期 = 360 个正文楼层</span></p>
        </div>
      </section>
    </div>
    <div v-if="mobileConfirm" class="moon-veil" role="dialog" aria-modal="true" :aria-label="confirming ? '核对借款' : '核对还款'" @click.self="leaveBank">
      <section class="moon-sign" data-panel-scroll @pointerdown="beginMousePan">
        <header><MoonCoin/><strong>{{ confirming ? '借款确认' : pendingRepay ? '提前结清' : '还款确认' }}</strong></header>
        <dl v-if="confirming">
          <div><dt>借款金额</dt><dd>{{ format(safeAmount) }} CP</dd></div>
          <div><dt>还款期限</dt><dd>{{ terms }} 期 · {{ terms === 1 || repaymentMode === 'maturity' ? '到期还清' : '等额本金' }}</dd></div>
          <div><dt>总利息</dt><dd>{{ format(quote.interest) }} CP</dd></div>
          <div><dt>本息合计</dt><dd>{{ format(quote.total) }} CP</dd></div>
        </dl>
        <dl v-else-if="payment">
          <div><dt>当前持有</dt><dd>{{ format(wallet) }} CP</dd></div>
          <div><dt>偿还本金</dt><dd>{{ format(payment.capital) }} CP</dd></div>
          <div><dt>当前利息</dt><dd>{{ format(payment.interest) }} CP</dd></div>
          <div><dt>本次扣除</dt><dd>{{ format(payment.total) }} CP</dd></div>
        </dl>
        <footer>
          <button type="button" class="kisaragi-secondary" :disabled="busy" @click="leaveBank">{{ confirming ? '返回修改' : '取消' }}</button>
          <button type="button" class="kisaragi-primary" :disabled="busy || (!confirming && !payment)" @click="sign">
            {{ busy ? '办理中' : confirming ? '签约并领取' : '确认还款' }}
          </button>
        </footer>
      </section>
    </div>
    <div v-if="!phonePresentation || noteOpen" class="kisaragi-bill" :role="noteOpen ? 'dialog' : undefined" :aria-modal="noteOpen || undefined" aria-label="还款试算明细">
      <button v-if="noteOpen" type="button" class="kisaragi-veil" aria-label="关闭试算明细" @click="closeNote" />
      <PaymentNote
        :rows="plan.rows" :total="plan.total" :terms="contract?.terms ?? terms"
        :mode="contract?.mode ?? repaymentMode" :contract="!!contract" :format="format"
        @close="closeNote"
      />
    </div>
    <div v-if="notice" class="kisaragi-notice" role="status">{{ notice }}</div>
  </section>
</template>

<script lang="ts">
const wholeCP = new Intl.NumberFormat('zh-CN', { maximumFractionDigits: 0 });
const fractionalCP = new Intl.NumberFormat('zh-CN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const format = (value: number, decimals = 2) => (decimals === 0 ? wholeCP : fractionalCP).format(value);
</script>

<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref } from 'vue';
import { useWorkspaceArtwork, usePhonePresentation } from '../fullscreen/fullscreen-controller';
import { useNarrativeChatTheme } from '../modules/narrative-chat-theme';
import { beginMousePan } from '../mobile/reader-pan';
import bankStyles from './bank.css?raw';
import phoneStyles from './bank-phone.css?raw';
import MapIcon from '../map/MapIcon.vue';
import MoonCoin from './MoonCoin.vue';
import PaymentNote from './PaymentNote.vue';
import {
  bankArtworkUrl,
  borrowFromBank,
  canRepayAtMaturity,
  fullscreenBankArtworkUrl,
  getBankState,
  getBankWallet,
  isLoanOpen,
  money,
  nextLoanPayment,
  paidPeriods,
  quoteLoan,
  repayBankLoan,
} from './loan';
import type { BankState, BankRepaymentMode } from './loan';
import { updateBank } from './runtime';

const emit = defineEmits<{ back: [] }>();
const { isMidnightMode } = useNarrativeChatTheme();
const artworkUrl = useWorkspaceArtwork(bankArtworkUrl, fullscreenBankArtworkUrl);
const phonePresentation = usePhonePresentation();

const root = ref<HTMLElement | null>(null);
const amount = ref<number>(10000);
const terms = ref(1);
const repaymentMode = ref<BankRepaymentMode>('instalments');
const maturityAvailable = ref(false);
const wallet = ref(0);
const floor = ref(0);
const state = ref<BankState>({ version: 1, loans: [] });
const busy = ref(false);
const ready = ref(false);
const confirming = ref(false);
const bankPage = ref<'apply' | 'account'>('apply');
const noteOpen = ref(false);
const noteButton = ref<HTMLButtonElement>();
const pendingRepay = ref<boolean | null>(null);
const mobileConfirm = computed(() => phonePresentation.value && (confirming.value || pendingRepay.value !== null));
function leaveBank() {
  if (noteOpen.value) closeNote();
  else if (mobileConfirm.value) {
    if (busy.value) return;
    confirming.value = false;
    pendingRepay.value = null;
  } else emit('back');
}
function finishInput(event: KeyboardEvent) {
  if (phonePresentation.value) (event.currentTarget as HTMLInputElement).blur();
}
function panContent(event: PointerEvent) {
  if (phonePresentation.value) beginMousePan(event);
}
function openNote() {
  noteOpen.value = true;
  nextTick(() => root.value?.querySelector<HTMLButtonElement>('.kisaragi-note-close')?.focus({ preventScroll: true }));
}
function closeNote() {
  noteOpen.value = false;
  nextTick(() => noteButton.value?.focus({ preventScroll: true }));
}
function changePage(page: 'apply' | 'account') {
  bankPage.value = page;
  confirming.value = false;
}
const selectedId = ref('');
const notice = ref('');
const validAmount = computed(() => Number.isFinite(amount.value) && amount.value >= 1);
const safeAmount = computed(() => (validAmount.value ? amount.value : 0));
const quote = computed(() => quoteLoan(safeAmount.value, terms.value, repaymentMode.value));
const loans = computed(() => state.value.loans);
const openCount = computed(() => loans.value.filter(isLoanOpen).length);
const loan = computed(
  () =>
    loans.value.find(item => item.id === selectedId.value) ??
    loans.value.findLast(isLoanOpen) ??
    loans.value.at(-1),
);
const nextPayment = computed(() =>
  loan.value ? nextLoanPayment(loan.value, floor.value) : { total: 0, remainingFloors: 0 },
);
const contract = computed(() => bankPage.value === 'account' ? loan.value : null);
const plan = computed(() => {
  const current = contract.value;
  return current ? quoteLoan(current.principal, current.terms, current.mode, current) : quote.value;
});
const displaySchedule = computed(() => plan.value.rows);
const payment = computed(() => {
  const current = loan.value;
  if (!current || pendingRepay.value === null || !isLoanOpen(current)) return null;
  const capital = pendingRepay.value ? current.balance : nextLoanPayment(current, floor.value).capital;
  return { capital, interest: current.interestDue, total: money(capital + current.interestDue) };
});
function askRepay(fully: boolean) {
  if (phonePresentation.value) pendingRepay.value = fully;
  else void repay(fully);
}
async function sign() {
  if (busy.value) return;
  if (confirming.value) return requestLoan();
  if (!payment.value || pendingRepay.value === null) return;
  await repay(pendingRepay.value);
  pendingRepay.value = null;
}
let noticeTimer: ReturnType<typeof setTimeout> | undefined;
let refreshTimer: ReturnType<typeof setTimeout> | undefined;
let disposed = false;
const listeners: { stop: () => void }[] = [];

function showNotice(message: string) {
  notice.value = message;
  clearTimeout(noticeTimer);
  noticeTimer = setTimeout(() => {
    notice.value = '';
  }, 4000);
}
async function refresh(operation?: Parameters<typeof updateBank>[0]) {
  const snapshot = await updateBank(operation);
  if (disposed) return;
  state.value = getBankState(snapshot.data);
  wallet.value = getBankWallet(snapshot.data);
  floor.value = snapshot.floor;
  maturityAvailable.value = canRepayAtMaturity(snapshot.data);
  if (!ready.value && maturityAvailable.value) repaymentMode.value = 'maturity';
  if (!maturityAvailable.value) repaymentMode.value = 'instalments';
  ready.value = true;
}
async function requestLoan() {
  if (!confirming.value) {
    confirming.value = true;
    return;
  }
  busy.value = true;
  try {
    const id = crypto.randomUUID();
    await refresh((data, currentFloor) =>
      borrowFromBank(data, amount.value, terms.value, currentFloor, id, repaymentMode.value),
    );
    selectedId.value = id;
    changePage('account');
    showNotice(`${format(amount.value, 0)} 天海信用点已到账。`);
  } catch (error) {
    showNotice((error as Error).message);
  } finally {
    busy.value = false;
  }
}
async function repay(fully: boolean) {
  if (!loan.value) return;
  busy.value = true;
  const id = loan.value.id;
  try {
    await refresh((data, currentFloor) => repayBankLoan(data, id, currentFloor, fully));
    showNotice(fully || !isLoanOpen(loan.value) ? '借款已结清，感谢您的光临。' : '本次还款已完成。');
  } catch (error) {
    showNotice((error as Error).message);
  } finally {
    busy.value = false;
  }
}
onMounted(async () => {
  await nextTick();
  root.value?.querySelector<HTMLButtonElement>('.kisaragi-back')?.focus({ preventScroll: true });
  try {
    await refresh();
  } catch (error) {
    showNotice((error as Error).message);
  }
  if (disposed) return;
  const schedule = () => {
    clearTimeout(refreshTimer);
    refreshTimer = setTimeout(() => {
      void refresh().catch(error => showNotice(error.message));
    }, 100);
  };
  for (const event of [
    tavern_events.MESSAGE_RECEIVED,
    tavern_events.MESSAGE_DELETED,
    tavern_events.MESSAGE_SWIPED,
    'mag_before_message_update',
  ])
    listeners.push(eventOn(event, schedule));
});
onBeforeUnmount(() => {
  disposed = true;
  clearTimeout(noticeTimer);
  clearTimeout(refreshTimer);
  listeners.forEach(listener => listener.stop());
});
</script>
