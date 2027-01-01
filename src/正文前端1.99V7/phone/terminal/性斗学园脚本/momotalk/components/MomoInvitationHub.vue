<template>
  <div class="mt-hub" :class="{ 'is-wide-hub': wideSplit, 'is-reading': !!selectedThread }">
    <!-- 主列表列：按角色聚合为一条连续会话，以及专属的事件线记录页 -->
    <div v-if="handheld || wideSplit || !selectedThread" v-show="wideSplit || !selectedThread" class="mt-hub-master">
      <LetterCoast />
      <div class="mt-hub-top">
        <div class="mt-subtabs" role="tablist" aria-label="邀约分类">
          <button
            type="button"
            class="mt-subtab"
            :class="{ active: subTab === 'active' }"
            @click="switchSubTab('active')"
          >
            <MomoIcon name="invite" :size="13" />
            <span>可推进</span>
            <em v-if="actionableThreads.length">{{ actionableThreads.length }}</em>
          </button>
          <button
            type="button"
            class="mt-subtab"
            :class="{ active: subTab === 'locked' }"
            @click="switchSubTab('locked')"
          >
            <MomoIcon name="lock" :size="12" />
            <span>待解锁</span>
            <em>{{ lockedThreads.length }}</em>
          </button>
          <button
            type="button"
            class="mt-subtab"
            :class="{ active: subTab === 'records' }"
            @click="switchSubTab('records')"
          >
            <MomoIcon name="history" :size="13" />
            <span>事件记录</span>
            <em>{{ recordThreads.length }}</em>
          </button>
        </div>

        <div v-if="!handheld" class="mt-prefs-strip">
          <label class="mt-toggle">
            <input
              type="checkbox"
              :checked="prefs.autoSendInvitation"
              @change="emit('updatePrefs', 'autoSendInvitation', $event.target as HTMLInputElement)"
            />
            <span>接约后直接发送正文</span>
          </label>
          <label class="mt-toggle">
            <input
              type="checkbox"
              :checked="prefs.relaxTimeLocation"
              @change="emit('updatePrefs', 'relaxTimeLocation', $event.target as HTMLInputElement)"
            />
            <span>放宽时段与地点限制</span>
          </label>
        </div>
      </div>

      <!-- 专属事件线记录顶部总览、筛选与搜索条（仅在「事件记录」页签显示） -->
      <div v-if="subTab === 'records'" class="mt-records-bar">
        <div v-if="handheld" class="mt-log-tools">
          <select v-model="recordFilter" aria-label="记录筛选">
            <option value="all">全部</option>
            <option value="completed">已完结 {{ totalCompletedCount }}</option>
            <option value="rejected">已回绝 {{ totalRejectedCount }}</option>
          </select>
          <select v-model="recordViewMode" aria-label="记录视角">
            <option value="chains">按角色线</option>
            <option value="timeline">时间轴 {{ filteredHistory.length }}</option>
          </select>
          <small v-if="totalClosedCount > 0">已关线 {{ totalClosedCount }}</small>
        </div>
        <div v-else class="mt-records-row">
          <div class="mt-records-stats" role="group" aria-label="记录状态筛选">
            <button
              type="button"
              class="mt-stat-chip is-all"
              :class="{ active: recordFilter === 'all' }"
              @click="recordFilter = 'all'"
            >
              全部
            </button>
            <button
              type="button"
              class="mt-stat-chip is-done"
              :class="{ active: recordFilter === 'completed' }"
              @click="recordFilter = 'completed'"
            >
              已完结 {{ totalCompletedCount }}
            </button>
            <button
              type="button"
              class="mt-stat-chip is-rej"
              :class="{ active: recordFilter === 'rejected' }"
              @click="recordFilter = 'rejected'"
            >
              已回绝 {{ totalRejectedCount }}
            </button>
            <span v-if="totalClosedCount > 0" class="mt-stat-chip is-closed">
              已关线 {{ totalClosedCount }}
            </span>
          </div>
          <div class="mt-records-switch" role="tablist" aria-label="记录视角">
            <button
              type="button"
              class="mt-rec-mode"
              :class="{ active: recordViewMode === 'chains' }"
              @click="recordViewMode = 'chains'"
            >
              按角色线
            </button>
            <button
              type="button"
              class="mt-rec-mode"
              :class="{ active: recordViewMode === 'timeline' }"
              @click="recordViewMode = 'timeline'"
            >
              时间轴 {{ filteredHistory.length }}
            </button>
          </div>
        </div>
        <div class="mt-records-search">
          <MomoIcon name="search" :size="13" class="mt-records-search-ico" />
          <input
            v-model.trim="recordQuery"
            type="search"
            class="mt-records-search-input"
            placeholder="搜索角色或事件名..."
            aria-label="搜索事件记录"
          />
          <button
            v-if="recordQuery"
            type="button"
            class="mt-records-search-clear"
            aria-label="清空搜索"
            @click="recordQuery = ''"
          >
            <MomoIcon name="close" :size="12" />
          </button>
        </div>
      </div>

      <!-- 时间轴明细模式（专门的事件线操作留档） -->
      <div v-if="subTab === 'records' && recordViewMode === 'timeline'" ref="timelineViewport" class="mt-hub-list">
        <div v-if="filteredHistory.length" :style="timelineCanvas">
          <button
            v-for="{ item: entry, start } in timelineRows"
            :key="entry.id"
            v-measure-row
            :data-momo-key="entry.id"
            :style="rowStyle(start)"
            type="button"
            class="mt-log-card"
            :class="`is-act-${entry.action}`"
            @click="openCharacterByName(entry.character)"
          >
            <span class="mt-log-av">
              <img loading="lazy" decoding="async"
                v-if="getAvatarUrl(entry.character)"
                :src="getAvatarUrl(entry.character)"
                :class="{ 'is-chibi': isChibiAvatar(entry.character) }"
                :alt="entry.character"
                @error="markAvatarFailed(entry.character)"
              />
              <span v-else>{{ contactInitial(entry.character) }}</span>
            </span>
            <span class="mt-log-main">
              <span class="mt-log-row1">
                <strong>{{ entry.character }}</strong>
                <span class="mt-log-ep" v-if="entry.seq">EP.{{ entry.seq }}</span>
                <span class="mt-log-badge" :class="`is-${entry.action}`">{{ historyActionLabel(entry) }}</span>
                <time v-if="entry.timestamp">{{ formatLogTime(entry.timestamp) }}</time>
              </span>
              <span class="mt-log-title">{{ entry.title }}</span>
              <span v-if="entry.replyTag || entry.closedCount" class="mt-log-sub">
                <template v-if="entry.replyTag">[{{ entry.replyTag }}] {{ formatDisplayLine(entry.replyText || '') }}</template>
                <template v-if="entry.action === 'rejected' && entry.closedCount">
                  {{ entry.replyTag ? ' · ' : '' }}已关闭后续 {{ entry.closedCount }} 个事件
                </template>
              </span>
            </span>
            <MomoIcon name="chevron-right" :size="15" class="mt-inv-arrow" />
          </button>
        </div>

        <div v-if="filteredHistory.length === 0" class="mt-empty">
          <MomoIcon name="history" :size="26" />
          <strong>{{ recordFilter !== 'all' || recordQuery ? '没有匹配的事件记录' : '暂无事件线流转记录' }}</strong>
          <p>
            {{
              recordFilter !== 'all' || recordQuery
                ? '可以切换状态筛选或清空搜索关键词查看全部记录。'
                : '接约、单楼自动完结或直接回绝事件后，这里会按时间顺序记录每一步选择与关线状态，并随删楼自动回退。'
            }}
          </p>
        </div>
      </div>

      <!-- 角色连续会话列表（每角色仅一张卡，展示当前阶段进度与最新短讯） -->
      <div v-else class="mt-hub-list">
        <button
          v-for="thread in currentThreads"
          :key="thread.character"
          type="button"
          class="mt-inv-card"
          :class="[
            `is-${threadCardTone(thread)}`,
            {
              'is-unread': thread.hasUnread,
              'is-selected': selectedCharacter === thread.character,
            },
          ]"
          @click="openThread(thread)"
        >
          <svg class="mt-air-stamp" viewBox="0 0 360 120" preserveAspectRatio="none" aria-hidden="true">
            <path d="M0 0H94L32 120H0Z" fill="var(--mt-pink-soft)" />
            <path d="M0 0H12V120H0Z" fill="var(--mt-surface)"/>
            <path d="M0 10 12 0M0 50 12 40M0 90 12 80" stroke="#ef4781" stroke-width="11" />
            <path d="M0 30 12 20M0 70 12 60M0 110 12 100" stroke="#568def" stroke-width="11" />
            <path d="M103 6 103 114M337 6V114" stroke-dasharray="2.5 4" stroke="var(--mt-pink-line)" />
            <path d="M321 0H360V36Z" fill="var(--mt-pink-soft)" />
          </svg>
          <span class="mt-inv-av">
            <ContactPrint :name="thread.character" :src="getAvatarUrl(thread.character)" :chibi="isChibiAvatar(thread.character)" @error="markAvatarFailed" />
            <i v-if="thread.hasUnread" class="mt-unread-dot" aria-hidden="true"></i>
          </span>

          <span class="mt-inv-main">
            <span class="mt-inv-row1">
              <strong>{{ thread.character }}</strong>
              <span class="mt-inv-badge" :class="`is-${threadCardTone(thread)}`">
                {{ threadStatusLabel(thread) }}
              </span>
              <span v-if="thread.frontier?.event.kind === 'rumor'" class="mt-kind-pill">风闻</span>
              <span
                v-if="subTab === 'locked' && thread.nextLocked?.event.locationLabel && hasTimeLocationBlocker(thread.nextLocked)"
                class="mt-loc-pill"
              >
                <MomoIcon name="pin" :size="10" />
                {{ thread.nextLocked.event.locationLabel }}
              </span>
              <span class="mt-ep-progress">
                {{ threadProgressBadge(thread) }}
              </span>
            </span>
            <span class="mt-inv-title">{{ threadHeadlineTitle(thread) }}</span>
            <span class="mt-inv-sub">{{ threadPreviewText(thread) }}</span>
          </span>

          <MomoIcon name="chevron-right" :size="15" class="mt-inv-arrow" />
        </button>

        <div v-if="currentThreads.length === 0" class="mt-empty">
          <MomoIcon :name="subTab === 'records' ? 'history' : subTab === 'locked' ? 'lock' : 'invite'" :size="26" />
          <strong>{{ emptyTitle }}</strong>
          <p>{{ emptyDesc }}</p>
        </div>
      </div>
    </div>

    <!-- 单角色连续整体对话流（已完成旧节点 + 当前前沿节点 / 已回绝关线封档连成一整页） -->
    <div v-if="wideSplit || selectedThread" class="mt-hub-detail-pane">
      <div v-if="selectedThread" ref="detailScrollRef" class="mt-detail">
        <!-- 顶部返回与角色整线进度条 -->
        <div class="mt-detail-head">
          <button v-if="!wideSplit" type="button" class="mt-back-pill" @click="closeThread">
            <MomoIcon name="back" :size="14" />
            <span>返回列表</span>
          </button>
          <div class="mt-detail-peer">
            <strong>{{ selectedThread.character }}</strong>
            <span>{{ threadProgressSummary(selectedThread) }}</span>
          </div>
          <button v-if="handheld && canUseReplyOptions" type="button" class="mt-back-pill mt-to-replies" @click="jumpReplies">回复</button>
          <span v-else class="mt-detail-kind" :class="{ 'is-closed': Boolean(selectedThread.rejectedAt) }">
            {{
              selectedThread.rejectedAt
                ? '事件线已关闭'
                : selectedThread.frontier?.event.kind === 'rumor'
                  ? '学园风闻线'
                  : '连续邀约'
            }}
          </span>
        </div>

        <!-- 整条事件线节点步进条（EP.1 -> EP.2 -> ... 一眼看清整线状态） -->
        <div class="mt-ep-rail" role="navigation" aria-label="角色事件线进度">
          <button
            v-for="ep in selectedThread.episodes"
            :key="ep.event.id"
            type="button"
            class="mt-ep-pill"
            :class="`is-${ep.status}`"
            :title="`EP.${ep.event.seq} ${ep.event.title}（${episodeStatusText(ep)}）`"
            @click="scrollToEpisode(ep.event.id)"
          >
            <MomoIcon
              v-if="ep.status === 'completed'"
              name="check"
              :size="11"
            />
            <MomoIcon
              v-else-if="ep.status === 'rejected' || ep.status === 'closed'"
              name="ban"
              :size="11"
            />
            <MomoIcon
              v-else-if="ep.status === 'locked'"
              name="lock"
              :size="10"
            />
            <MomoIcon
              v-else
              name="sparkle"
              :size="11"
            />
            <span>EP.{{ ep.event.seq }}</span>
          </button>
        </div>

        <!-- 连续故事流：逐段渲染已触达的全部节点（completed / rejected / active / available） -->
        <div
          v-for="ep in selectedThread.streamEpisodes"
          :key="ep.event.id"
          :data-ep-id="ep.event.id"
          class="mt-ep-section"
          :class="`is-${ep.status}`"
        >
          <!-- 章节分隔条（已完成旧段支持点击折叠或展开，避免长线刷屏） -->
          <button
            v-if="ep.status === 'completed'"
            type="button"
            class="mt-ep-divider is-completed is-toggleable"
            :aria-expanded="!isEpisodeCollapsed(ep.event.id)"
            @click="toggleEpisodeCollapse(ep.event.id)"
          >
            <span class="mt-ep-divider-line" aria-hidden="true"></span>
            <span class="mt-ep-divider-pill">
              <b>EP.{{ ep.event.seq }}</b>
              <span>{{ ep.event.title }}</span>
              <em>{{ episodeStatusText(ep) }}</em>
              <i class="mt-ep-fold-hint">{{ isEpisodeCollapsed(ep.event.id) ? '展开' : '收起' }}</i>
            </span>
            <span class="mt-ep-divider-line" aria-hidden="true"></span>
          </button>
          <div
            v-else-if="selectedThread.streamEpisodes.length > 1 || ep.status === 'rejected'"
            class="mt-ep-divider"
            :class="`is-${ep.status}`"
          >
            <span class="mt-ep-divider-line" aria-hidden="true"></span>
            <span class="mt-ep-divider-pill">
              <b>EP.{{ ep.event.seq }}</b>
              <span>{{ ep.event.title }}</span>
              <em>{{ episodeStatusText(ep) }}</em>
            </span>
            <span class="mt-ep-divider-line" aria-hidden="true"></span>
          </div>

          <!-- 对话流主体：已完成被折叠时只保留紧凑结案印记 -->
          <div v-if="!(ep.status === 'completed' && isEpisodeCollapsed(ep.event.id))" class="mt-preview-chat">
            <div
              v-for="(line, idx) in ep.event.openingMessages"
              :key="`${ep.event.id}-open-${idx}`"
              class="mt-preview-row"
            >
              <span class="mt-mini-av">
                <img loading="lazy" decoding="async"
                  v-if="getAvatarUrl(ep.event.character)"
                  :src="getAvatarUrl(ep.event.character)"
                  :class="{ 'is-chibi': isChibiAvatar(ep.event.character) }"
                  :alt="ep.event.character"
                  @error="markAvatarFailed(ep.event.character)"
                />
                <span v-else>{{ contactInitial(ep.event.character) }}</span>
              </span>
              <div class="mt-preview-bubble">
                <svg class="mt-bubble-tail" viewBox="0 0 10 12" aria-hidden="true">
                  <path d="M10 0C6.5 2.4 3.5 3.4 0 3.2c1.4 3.2 4.8 6.4 10 7.8Z" fill="currentColor" />
                </svg>
                <div v-if="idx === 0" class="mt-preview-speaker">{{ ep.event.character }}</div>
                <p>{{ formatDisplayLine(line) }}</p>
              </div>
            </div>

            <!-- 玩家气泡：前沿节点显示当前点选；已完结/已回绝节点回放当年留档选择 -->
            <template v-if="isFrontierItem(ep)">
              <div v-if="pickedOption" class="mt-preview-row is-user">
                <div class="mt-preview-bubble is-user" :class="{ 'is-decline-msg': pickedOption.intent === 'decline' }">
                  <svg class="mt-bubble-tail is-user" viewBox="0 0 10 12" aria-hidden="true">
                    <path d="M10 0C6.5 2.4 3.5 3.4 0 3.2c1.4 3.2 4.8 6.4 10 7.8Z" fill="currentColor" />
                  </svg>
                  <div class="mt-user-reply-tag">[{{ pickedOption.tag }}]</div>
                  <p>{{ formatDisplayLine(pickedOption.text) }}</p>
                </div>
                <span class="mt-mini-av is-user">
                  <img loading="lazy" decoding="async"
                    v-if="playerAvatarUrl"
                    :src="playerAvatarUrl"
                    :class="{ 'is-chibi': isPlayerChibiAvatar }"
                    alt="我"
                    @error="markPlayerAvatarFailed?.()"
                  />
                  <span v-else>我</span>
                </span>
              </div>

              <div v-if="pickedOption && pickedOption.npcReaction" class="mt-preview-row is-reaction">
                <span class="mt-mini-av">
                  <img loading="lazy" decoding="async"
                    v-if="getAvatarUrl(ep.event.character)"
                    :src="getAvatarUrl(ep.event.character)"
                    :class="{ 'is-chibi': isChibiAvatar(ep.event.character) }"
                    :alt="ep.event.character"
                    @error="markAvatarFailed(ep.event.character)"
                  />
                  <span v-else>{{ contactInitial(ep.event.character) }}</span>
                </span>
                <div class="mt-preview-bubble is-reaction">
                  <svg class="mt-bubble-tail" viewBox="0 0 10 12" aria-hidden="true">
                    <path d="M10 0C6.5 2.4 3.5 3.4 0 3.2c1.4 3.2 4.8 6.4 10 7.8Z" fill="currentColor" />
                  </svg>
                  <div class="mt-preview-speaker">
                    {{ ep.event.kind === 'rumor' ? `${ep.event.character} · 现场动向` : ep.event.character }}
                  </div>
                  <p>{{ formatDisplayLine(pickedOption.npcReaction) }}</p>
                </div>
              </div>
            </template>

            <template v-else-if="ep.selectedReply">
              <div class="mt-preview-row is-user">
                <div class="mt-preview-bubble is-user" :class="{ 'is-decline-msg': ep.status === 'rejected' }">
                  <svg class="mt-bubble-tail is-user" viewBox="0 0 10 12" aria-hidden="true">
                    <path d="M10 0C6.5 2.4 3.5 3.4 0 3.2c1.4 3.2 4.8 6.4 10 7.8Z" fill="currentColor" />
                  </svg>
                  <div class="mt-user-reply-tag">[{{ ep.selectedReply.tag }}]</div>
                  <p>{{ formatDisplayLine(ep.selectedReply.text) }}</p>
                </div>
                <span class="mt-mini-av is-user">
                  <img loading="lazy" decoding="async"
                    v-if="playerAvatarUrl"
                    :src="playerAvatarUrl"
                    :class="{ 'is-chibi': isPlayerChibiAvatar }"
                    alt="我"
                    @error="markPlayerAvatarFailed?.()"
                  />
                  <span v-else>我</span>
                </span>
              </div>

              <div v-if="resolveArchivedReaction(ep)" class="mt-preview-row is-reaction">
                <span class="mt-mini-av">
                  <img loading="lazy" decoding="async"
                    v-if="getAvatarUrl(ep.event.character)"
                    :src="getAvatarUrl(ep.event.character)"
                    :class="{ 'is-chibi': isChibiAvatar(ep.event.character) }"
                    :alt="ep.event.character"
                    @error="markAvatarFailed(ep.event.character)"
                  />
                  <span v-else>{{ contactInitial(ep.event.character) }}</span>
                </span>
                <div class="mt-preview-bubble">
                  <svg class="mt-bubble-tail" viewBox="0 0 10 12" aria-hidden="true">
                    <path d="M10 0C6.5 2.4 3.5 3.4 0 3.2c1.4 3.2 4.8 6.4 10 7.8Z" fill="currentColor" />
                  </svg>
                  <div class="mt-preview-speaker">{{ ep.event.character }}</div>
                  <p>{{ formatDisplayLine(resolveArchivedReaction(ep)) }}</p>
                </div>
              </div>
            </template>
          </div>

          <!-- 归档状态 A：已完结节点的紧凑粉色结案印记 -->
          <div v-if="ep.status === 'completed'" class="mt-done-stamp">
            <svg class="mt-done-stamp-svg" viewBox="0 0 400 44" preserveAspectRatio="none" aria-hidden="true">
              <rect
                x="1"
                y="1"
                width="398"
                height="42"
                rx="11"
                fill="var(--mt-pink-tint)"
                stroke="var(--mt-pink-line)"
                stroke-width="1.1"
                vector-effect="non-scaling-stroke"
              />
            </svg>
            <div class="mt-done-stamp-inner">
              <span class="mt-done-check-pill">
                <MomoIcon name="check" :size="12" />
                <span>已完结</span>
              </span>
              <strong>EP.{{ ep.event.seq }} · {{ ep.event.title }}</strong>
              <span v-if="ep.completedRecord?.branch" class="mt-done-branch">
                分支 {{ ep.completedRecord.branch }}
              </span>
            </div>
          </div>

          <!-- 归档状态 B：直接回绝前置 → 整条事件线关闭封档卡片 -->
          <div v-else-if="ep.status === 'rejected'" class="mt-closed-seal">
            <svg class="mt-closed-seal-svg" viewBox="0 0 400 120" preserveAspectRatio="none" aria-hidden="true">
              <rect
                x="1"
                y="1"
                width="398"
                height="118"
                rx="14"
                fill="var(--mt-opt-decline-bg)"
                stroke="var(--mt-opt-decline-stroke-active)"
                stroke-width="1.4"
                stroke-dasharray="5 4"
                vector-effect="non-scaling-stroke"
              />
            </svg>
            <div class="mt-closed-seal-inner">
              <div class="mt-closed-seal-head">
                <MomoIcon name="ban" :size="15" />
                <strong>已直接回绝 EP.{{ ep.event.seq }} · 该角色后续事件线已关闭</strong>
              </div>
              <p class="mt-closed-seal-desc">
                <template v-if="selectedThread.closedCount > 0">
                  本次回绝已写入事件线档案，{{ selectedThread.character }}后续的 {{ selectedThread.closedCount }} 个事件全部关闭，不再触发。
                </template>
                <template v-else>
                  本次回绝已写入事件线档案，该角色的专属事件线已收束关闭。
                </template>
              </p>
              <div v-if="selectedThread.closedEpisodes.length > 0" class="mt-closed-list">
                <span
                  v-for="closedEp in selectedThread.closedEpisodes"
                  :key="closedEp.event.id"
                  class="mt-closed-chip"
                >
                  <MomoIcon name="ban" :size="11" />
                  EP.{{ closedEp.event.seq }} {{ closedEp.event.title }} · 已关闭
                </span>
              </div>
              <div class="mt-closed-seal-foot">
                <span>如需反悔，可在正文删楼或切换分支自动回退记录。</span>
                <button
                  type="button"
                  class="mt-ticket-chat is-compact"
                  @click="emit('openChat', selectedThread.character)"
                >
                  <MomoIcon name="chat" :size="12" />
                  <span>去日常消息聊聊</span>
                </button>
              </div>
            </div>
          </div>

          <!-- 活跃前沿节点：四选一回复甲板 + 粉色邀约票卡 -->
          <template v-else-if="isFrontierItem(ep)">
            <section v-if="canUseReplyOptions" ref="nvDeckRef" class="mt-nv-deck" aria-label="选择玩家回复态度">
              <div class="mt-nv-head">
                <svg class="mt-nv-head-svg" viewBox="0 0 400 32" preserveAspectRatio="none" aria-hidden="true">
                  <path
                    d="M7 1H393L399 7V25L393 31H7L1 25V7Z"
                    fill="var(--mt-surface-alt)"
                    stroke="var(--mt-pink-line)"
                    stroke-width="1"
                    vector-effect="non-scaling-stroke"
                  />
                  <path d="M1 7L7 1H14L6 9V23L14 31H7L1 25Z" fill="var(--mt-pink-deep)" />
                  <path
                    d="M350 1L336 31M366 1L352 31M382 1L368 31"
                    stroke="var(--mt-pink-line)"
                    stroke-width="1"
                    opacity="0.35"
                    vector-effect="non-scaling-stroke"
                  />
                </svg>
                <div class="mt-nv-head-inner">
                  <span class="mt-nv-head-title">
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                      <path
                        d="M4 6h10l3 3-3 3H4V6Zm6 9h10v6H10l-3-3 3-3Z"
                        stroke="currentColor"
                        stroke-width="1.9"
                        stroke-linejoin="round"
                      />
                    </svg>
                    <span>{{ pickedOption ? `已选回应 · [${pickedOption.tag}]` : '选择你的回应方式' }}</span>
                  </span>
                  <button
                    v-if="pickedOption"
                    type="button"
                    class="mt-nv-rechoose-mini"
                    @click="handleRechoose"
                  >
                    <MomoIcon name="reroll" :size="11" />
                    <span>换个说法重选</span>
                  </button>
                  <span v-else-if="handheld" class="mt-nv-count-tag">{{ prefs.autoSendInvitation ? '接约即发送' : '接约填入正文' }}</span>
                  <span v-else class="mt-nv-count-tag">{{ replyOptionsList.length }} 种态度可选</span>
                </div>
              </div>

              <div class="mt-nv-list" role="listbox" aria-label="四选一回复列表">
                <button
                  v-for="(opt, idx) in replyOptionsList"
                  :key="`${ep.event.id}-opt-${idx}`"
                  type="button"
                  role="option"
                  :aria-selected="pickedIndex === idx"
                  class="mt-nv-card"
                  :class="[
                    `is-${opt.intent}`,
                    {
                      'is-selected': pickedIndex === idx,
                      'is-muted': pickedIndex !== null && pickedIndex !== idx,
                    },
                  ]"
                  @click="handlePickOption(opt, idx)"
                >
                  <svg class="mt-nv-card-svg" viewBox="0 0 420 74" preserveAspectRatio="none" aria-hidden="true">
                    <defs>
                      <linearGradient :id="`${uidPrefix}-acc-${idx}`" x1="0" y1="0" x2="1" y2="1">
                        <stop
                          offset="0%"
                          :stop-color="opt.intent === 'accept' ? 'var(--mt-opt-accept-badge-a)' : 'var(--mt-opt-decline-badge-a)'"
                        />
                        <stop
                          offset="100%"
                          :stop-color="opt.intent === 'accept' ? 'var(--mt-opt-accept-badge-b)' : 'var(--mt-opt-decline-badge-b)'"
                        />
                      </linearGradient>
                    </defs>
                    <path
                      class="mt-nv-card-plate"
                      d="M10 1.5H411L418.5 9V64L410 72.5H9L1.5 65V10Z"
                      vector-effect="non-scaling-stroke"
                    />
                    <path
                      d="M1.5 10L10 1.5H16L6.5 11V63L16 72.5H9L1.5 65Z"
                      :fill="`url(#${uidPrefix}-acc-${idx})`"
                    />
                    <path
                      class="mt-nv-corner-reticle"
                      d="M398 6H413V20M22 68H9L5 64"
                      fill="none"
                      vector-effect="non-scaling-stroke"
                    />
                    <polygon
                      points="405,49 411,55 405,61 399,55"
                      :fill="`url(#${uidPrefix}-acc-${idx})`"
                      fill-opacity="0.16"
                    />
                  </svg>

                  <span class="mt-nv-card-body">
                    <span class="mt-nv-tag-col">
                      <span class="mt-nv-badge" :class="`is-${opt.intent}`">
                        <svg class="mt-nv-badge-svg" viewBox="0 0 116 26" preserveAspectRatio="none" aria-hidden="true">
                          <path
                            d="M5 1H111L115 5V21L111 25H5L1 21V5Z"
                            :fill="`url(#${uidPrefix}-acc-${idx})`"
                          />
                          <path
                            d="M6 3H110L113 6V10H3V6Z"
                            fill="#ffffff"
                            fill-opacity="0.16"
                          />
                        </svg>
                        <span class="mt-nv-badge-inner">
                          <svg
                            v-if="opt.intent === 'accept'"
                            width="11"
                            height="11"
                            viewBox="0 0 24 24"
                            fill="none"
                            aria-hidden="true"
                          >
                            <path
                              d="m12 2.5 2.3 6.2 6.2 2.3-6.2 2.3L12 19.5l-2.3-6.2-6.2-2.3 6.2-2.3L12 2.5Z"
                              fill="currentColor"
                            />
                          </svg>
                          <svg
                            v-else
                            width="11"
                            height="11"
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            stroke-width="2.2"
                            stroke-linecap="round"
                            stroke-linejoin="round"
                            aria-hidden="true"
                          >
                            <path d="M9 14 4 9l5-5" />
                            <path d="M20 20v-5a6 6 0 0 0-6-6H4" />
                          </svg>
                          <b>[{{ opt.tag }}]</b>
                        </span>
                      </span>

                      <span class="mt-nv-intent-sub">
                        <i class="mt-nv-intent-dot" aria-hidden="true"></i>
                        {{ opt.intent === 'accept' ? '应约切入' : '直接回绝' }}
                      </span>
                    </span>

                    <span class="mt-nv-text">{{ formatDisplayLine(opt.text) }}</span>

                    <span class="mt-nv-check" aria-hidden="true">
                      <svg v-if="pickedIndex === idx" width="16" height="16" viewBox="0 0 24 24" fill="none">
                        <polygon points="12,2 22,12 12,22 2,12" fill="currentColor" fill-opacity="0.18" stroke="currentColor" stroke-width="1.8" />
                        <path d="m8.2 12.2 2.6 2.6 5.2-5.4" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" />
                      </svg>
                      <svg v-else width="14" height="14" viewBox="0 0 24 24" fill="none">
                        <path d="m9 6 6 6-6 6" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" />
                      </svg>
                    </span>
                  </span>
                </button>
              </div>

              <!-- 直接回绝前置的明确二次确认条 -->
              <div v-if="pickedOption && pickedOption.intent === 'decline'" class="mt-decline-confirm">
                <svg class="mt-decline-svg" viewBox="0 0 380 68" preserveAspectRatio="none" aria-hidden="true">
                  <rect
                    x="1"
                    y="1"
                    width="378"
                    height="66"
                    rx="11"
                    fill="var(--mt-opt-decline-bg)"
                    stroke="var(--mt-opt-decline-stroke-active)"
                    stroke-width="1.3"
                    stroke-dasharray="4 3"
                    vector-effect="non-scaling-stroke"
                  />
                </svg>
                <div class="mt-decline-inner">
                  <span class="mt-decline-copy">
                    <template v-if="frontierDownstreamCount > 0">
                      确认直接回绝「{{ ep.event.title }}」？确认后会写入事件记录，并关闭{{ ep.event.character }}后续全部 {{ frontierDownstreamCount }} 个事件（删楼或切分支可回退）。
                    </template>
                    <template v-else>
                      确认直接回绝「{{ ep.event.title }}」？确认后会写入事件记录并关闭本条事件线。
                    </template>
                  </span>
                  <div class="mt-decline-btns">
                    <button
                      type="button"
                      class="mt-decline-ok"
                      @click="handleConfirmReject(ep.event, pickedOption)"
                    >
                      <MomoIcon name="ban" :size="12" />
                      <span>确认回绝并关闭事件线</span>
                    </button>
                    <button type="button" class="mt-decline-cancel" @click="handleRechoose">
                      <MomoIcon name="reroll" :size="12" />
                      <span>先不了，换个回应</span>
                    </button>
                  </div>
                </div>
              </div>
            </section>

            <!-- 标志性粉色 MomoTalk 邀约票卡 -->
            <div
              class="mt-ticket"
              :class="{
                'is-activated': isAcceptActivated,
              }"
            >
              <svg class="mt-ticket-banner" viewBox="0 0 320 44" preserveAspectRatio="none" aria-hidden="true">
                <defs>
                  <linearGradient :id="ticketGradId" x1="0" y1="0" x2="1" y2="1">
                    <stop offset="0%" stop-color="#fb769c" />
                    <stop offset="100%" stop-color="#f25784" />
                  </linearGradient>
                </defs>
                <rect width="320" height="44" :fill="`url(#${ticketGradId})`" />
                <path d="M0 32 Q 80 46 170 30 T 320 34 L 320 44 L 0 44 Z" fill="#ffffff" fill-opacity="0.16" />
                <circle cx="292" cy="14" r="18" fill="#ffffff" fill-opacity="0.14" />
                <path
                  v-if="isAcceptActivated"
                  d="m268 12 2.2 5.4 5.4 2.2-5.4 2.2-2.2 5.4-2.2-5.4-5.4-2.2 5.4-2.2Z"
                  fill="#ffffff"
                  fill-opacity="0.45"
                />
              </svg>

              <div class="mt-ticket-head">
                <MomoIcon :name="ep.event.kind === 'rumor' ? 'rumor' : 'heart'" :size="15" filled />
                <span>
                  {{
                    isAcceptActivated && activeAcceptTag
                      ? `下一楼自动触发 · [${activeAcceptTag}]`
                      : ep.event.kind === 'rumor'
                        ? '风闻线索 · 前往查看'
                        : '羁绊邀约 · 前往赴约'
                  }}
                </span>
                <strong class="mt-ticket-seq">EP.{{ ep.event.seq }} / {{ selectedThread.totalCount }}</strong>
              </div>

              <div class="mt-ticket-body">
                <h3>{{ ep.event.title }}</h3>
                <div class="mt-ticket-meta">
                  <span v-if="ep.event.locationLabel" class="mt-meta-chip">
                    <MomoIcon name="pin" :size="12" />
                    {{ ep.event.locationLabel }}
                  </span>
                  <span v-if="ep.event.branches.length > 0" class="mt-meta-chip">
                    <MomoIcon name="sparkle" :size="11" />
                    含 {{ ep.event.branches.length }} 条走向分支
                  </span>
                </div>
                <p class="mt-ticket-note">{{ ep.event.conditions.softConditionNote }}</p>

                <div v-if="isAcceptActivated" class="mt-action-preview">
                  <div class="mt-action-preview-head">
                    <MomoIcon name="sparkle" :size="12" />
                    <span>{{ statusToast || '已写入正文输入框并记录开场态度' }}</span>
                  </div>
                  <p>{{ formatDisplayLine(activeDispatchedActionText) }}</p>
                </div>

                <div v-if="canUseReplyOptions" class="mt-ticket-actions">
                  <template v-if="isAcceptActivated">
                    <button type="button" class="mt-ticket-accept" @click="handleRedispatchAccept">
                      <MomoIcon name="send" :size="13" />
                      <span>重新写入正文</span>
                    </button>
                    <button type="button" class="mt-ticket-rechoose" @click="handleRechoose">
                      <MomoIcon name="reroll" :size="13" />
                      <span>换个说法重选</span>
                    </button>
                    <button type="button" class="mt-ticket-go-main" @click="emit('closePhone')">
                      <span>收起手机赴约</span>
                    </button>
                  </template>
                  <template v-else>
                    <span class="mt-pick-guide">
                      <MomoIcon name="sparkle" :size="12" />
                      <span>点选上方「应约切入」即可填入正文，下一楼生成完毕后本事件自动完结并解锁后续</span>
                    </span>
                  </template>

                  <button
                    type="button"
                    class="mt-ticket-chat"
                    @click="emit('openChat', ep.event.character)"
                  >
                    <MomoIcon name="chat" :size="13" />
                    <span>去消息里先聊两句</span>
                  </button>
                </div>

                <div v-else class="mt-ticket-actions">
                  <button
                    type="button"
                    class="mt-ticket-accept"
                    @click="emit('accept', ep.event)"
                  >
                    <MomoIcon name="sparkle" :size="13" />
                    <span>{{ ep.status === 'active' ? '重新写入赴约行动' : '接受邀约 · 前往赴约' }}</span>
                  </button>
                  <button
                    type="button"
                    class="mt-ticket-chat"
                    @click="emit('openChat', ep.event.character)"
                  >
                    <MomoIcon name="chat" :size="13" />
                    <span>去消息里先聊两句</span>
                  </button>
                </div>
              </div>
            </div>
          </template>
        </div>

        <!-- 下一阶段待解锁预告（仅当无进行中/待赴约节点且未关线时，紧接在已完成流下方展示） -->
        <div
          v-if="!selectedThread.frontier && !selectedThread.rejectedAt && selectedThread.nextLocked"
          :data-ep-id="selectedThread.nextLocked.event.id"
          class="mt-next-locked-card"
        >
          <div class="mt-next-locked-head">
            <div class="mt-next-locked-tags">
              <span class="mt-next-locked-tag">
                <MomoIcon name="lock" :size="12" />
                <span>下一阶段待解锁 · EP.{{ selectedThread.nextLocked.event.seq }}</span>
              </span>
              <span v-if="selectedThread.nextLocked.event.locationLabel" class="mt-meta-chip">
                <MomoIcon name="pin" :size="11" />
                {{ selectedThread.nextLocked.event.locationLabel }}
              </span>
            </div>
            <strong>{{ selectedThread.nextLocked.event.title }}</strong>
          </div>
          <p class="mt-next-locked-note">{{ selectedThread.nextLocked.event.conditions.softConditionNote }}</p>
          <div class="mt-unmet-box">
            <strong>当前还差</strong>
            <div class="mt-unmet-pills">
              <span
                v-for="(reason, rIdx) in selectedThread.nextLocked.unmetReasons"
                :key="rIdx"
                class="mt-unmet-pill"
                :class="{ 'is-loc': isTimeLocationReason(reason) }"
              >
                <MomoIcon v-if="isTimeLocationReason(reason)" name="pin" :size="11" />
                <span>{{ reason }}</span>
              </span>
            </div>
          </div>
          <div class="mt-next-locked-foot">
            <button
              v-if="hasTimeLocationBlocker(selectedThread.nextLocked)"
              type="button"
              class="mt-relax-btn"
              @click="emit('updatePrefs', 'relaxTimeLocation', true)"
            >
              <MomoIcon name="sparkle" :size="12" />
              <span>放宽时段与地点限制</span>
            </button>
            <button
              type="button"
              class="mt-ticket-chat is-compact"
              @click="emit('openChat', selectedThread.character)"
            >
              <MomoIcon name="chat" :size="13" />
              <span>去消息里先聊两句</span>
            </button>
          </div>
        </div>

        <!-- 全线完结祝贺条 -->
        <div
          v-else-if="!selectedThread.frontier && !selectedThread.rejectedAt && !selectedThread.nextLocked && selectedThread.completedCount > 0"
          class="mt-all-done-card"
        >
          <MomoIcon name="sparkle" :size="15" />
          <div>
            <strong>{{ selectedThread.character }} · 全部 {{ selectedThread.totalCount }} 段专属事件已完结</strong>
            <p>上方完整留存了你在各阶段的回应记录，随时可回看或前往消息页继续日常互动。</p>
          </div>
        </div>
      </div>

      <div v-else class="mt-empty">
        <MomoIcon name="invite" :size="28" />
        <strong>选择一位角色查看连续事件线</strong>
        <p>每个角色的所有邀约与风闻会按顺序在同一条对话流里衔接推进，完成后才会触发下一阶段。</p>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { useHandset } from '../../components/handset';
const { handheld } = useHandset();
import { computed, nextTick, ref, useId, watch } from 'vue';
import type {
  MomoEventLogEntry,
  MomoEventReplyOption,
  MomoInvitationEvent,
  MomoInvitationRuntimeItem,
  MomoTalkPreferences,
} from '../types';
import { contactInitial } from '../composables/useMomoAvatars';
import MomoIcon from './MomoIcon.vue';
import LetterCoast from './LetterCoast.vue';
import ContactPrint from './ContactPrint.vue';

import type { MomoCatalogView, MomoCharacterThread } from '../store/invitationStore';
import { useMomoListWindow } from './MomoContactList.vue';

const props = withDefaults(
  defineProps<{
    evaluation: MomoCatalogView;
    history?: MomoEventLogEntry[];
    prefs: MomoTalkPreferences;
    playerName: string;
    playerAvatarUrl?: string;
    isPlayerChibiAvatar?: boolean;
    markPlayerAvatarFailed?: () => void;
    wideSplit?: boolean;
    externalSelectedId?: string;
    getAvatarUrl: (name: string) => string;
    isChibiAvatar: (name: string) => boolean;
    markAvatarFailed: (name: string) => void;
  }>(),
  {
    history: () => [],
    playerAvatarUrl: '',
    isPlayerChibiAvatar: true,
    wideSplit: false,
    externalSelectedId: '',
  },
);

const emit = defineEmits<{
  (
    event: 'accept',
    target: MomoInvitationEvent,
    replyOption?: MomoEventReplyOption,
    options?: { stayOpen?: boolean },
  ): void;
  (event: 'reject', target: MomoInvitationEvent, replyOption: MomoEventReplyOption, downstreamCount: number): void;
  (event: 'seen', eventIds: string[]): void;
  (event: 'openChat', character: string): void;
  (event: 'closePhone'): void;
  (event: 'selectId', target: string): void;
  (event: 'updatePrefs', key: keyof MomoTalkPreferences, value: boolean | HTMLInputElement): void;
}>();

const cleanUid = useId().replace(/[^a-zA-Z0-9_-]/g, '');
const ticketGradId = `mt-tkt-${cleanUid}`;
const uidPrefix = `mt-nv-${cleanUid}`;

const subTab = ref<'active' | 'locked' | 'records'>('active');
const recordViewMode = ref<'chains' | 'timeline'>('chains');
const recordFilter = ref<'all' | 'completed' | 'rejected'>('all');
const recordQuery = ref('');
const selectedCharacter = ref('');
const pickedIndex = ref<number | null>(null);
const statusToast = ref('');
const manualFoldState = ref<Record<string, boolean>>({});
const nvDeckRef = ref<HTMLElement | null>(null);
const detailScrollRef = ref<HTMLElement | null>(null);

const characterThreads = computed(() => Array.from(props.evaluation.byCharacter.values()));

const actionableThreads = computed(() =>
  characterThreads.value
    .filter(t => Boolean(t.frontier))
    .sort((a, b) => {
      const aAct = a.frontier?.status === 'active' ? 1 : 0;
      const bAct = b.frontier?.status === 'active' ? 1 : 0;
      if (bAct !== aAct) return bAct - aAct;
      if (Number(b.hasUnread) !== Number(a.hasUnread)) return Number(b.hasUnread) - Number(a.hasUnread);
      if (b.completedCount !== a.completedCount) return b.completedCount - a.completedCount;
      return a.character.localeCompare(b.character, 'zh-Hans-CN');
    }),
);

const lockedThreads = computed(() =>
  characterThreads.value
    .filter(t => !t.frontier && !t.rejectedAt && Boolean(t.nextLocked) && t.isKnown)
    .sort((a, b) => {
      if (b.completedCount !== a.completedCount) return b.completedCount - a.completedCount;
      return a.character.localeCompare(b.character, 'zh-Hans-CN');
    })
    .slice(0, 60),
);

const recordThreads = computed(() =>
  characterThreads.value
    .filter(t => t.completedCount > 0 || Boolean(t.rejectedAt))
    .sort((a, b) => {
      if (b.lastRecordAt !== a.lastRecordAt) return b.lastRecordAt - a.lastRecordAt;
      return a.character.localeCompare(b.character, 'zh-Hans-CN');
    }),
);

const filteredRecordThreads = computed(() => {
  const q = recordQuery.value.toLowerCase();
  return recordThreads.value.filter(thread => {
    if (recordFilter.value === 'completed' && thread.completedCount <= 0) return false;
    if (recordFilter.value === 'rejected' && !thread.rejectedAt) return false;
    if (!q) return true;
    return thread.searchFields.some(field => field.includes(q));
  });
});

const currentThreads = computed(() => {
  if (subTab.value === 'active') return actionableThreads.value;
  if (subTab.value === 'locked') return lockedThreads.value;
  return filteredRecordThreads.value;
});

const reversedHistory = computed(() => [...props.history].reverse().map(entry => ({
  entry, fields: [entry.character, entry.title, entry.replyTag || '', entry.replyText || ''].map(text => text.toLowerCase()),
})));
const filteredHistory = computed(() => {
  const q = recordQuery.value.toLowerCase();
  return reversedHistory.value.filter(({ entry, fields }) => {
    if (recordFilter.value === 'completed' && entry.action !== 'completed') return false;
    if (recordFilter.value === 'rejected' && entry.action !== 'rejected') return false;
    if (!q) return true;
    return fields.some(field => field.includes(q));
  }).map(row => row.entry);
});
const { viewport: timelineViewport, rows: timelineRows, canvas: timelineCanvas, measure: vMeasureRow, rowStyle } =
  useMomoListWindow(filteredHistory, entry => entry.id, 72, 10);
const totalCompletedCount = computed(() => props.evaluation.completedCount);
const totalRejectedCount = computed(() => props.evaluation.rejectedCount);
const totalClosedCount = computed(() => props.evaluation.closedCount);

const selectedThread = computed<MomoCharacterThread | null>(
  () => props.evaluation.byCharacter.get(selectedCharacter.value) || null,
);

const frontierItem = computed<MomoInvitationRuntimeItem | null>(() => selectedThread.value?.frontier || null);

const frontierDownstreamCount = computed(() => {
  if (!selectedThread.value || !frontierItem.value) return 0;
  return selectedThread.value.episodes.filter(e => e.event.seq > frontierItem.value!.event.seq).length;
});

const replyOptionsList = computed<MomoEventReplyOption[]>(() => frontierItem.value?.event.replyOptions ?? []);

const canUseReplyOptions = computed(() =>
  Boolean(frontierItem.value && replyOptionsList.value.length > 0),
);

const pickedOption = computed<MomoEventReplyOption | null>(() => {
  if (!canUseReplyOptions.value || pickedIndex.value === null) return null;
  return replyOptionsList.value[pickedIndex.value] ?? null;
});

const isAcceptActivated = computed(() => {
  if (!frontierItem.value) return false;
  if (pickedOption.value) return pickedOption.value.intent === 'accept';
  return frontierItem.value.status === 'active' && Boolean(frontierItem.value.selectedReply);
});

const activeAcceptTag = computed(() => {
  if (pickedOption.value?.intent === 'accept') return pickedOption.value.tag;
  return frontierItem.value?.selectedReply?.tag || '';
});

const activeDispatchedActionText = computed(() => {
  if (!frontierItem.value) return '';
  if (pickedOption.value?.intent === 'accept' && pickedOption.value.actionText) {
    return pickedOption.value.actionText;
  }
  if (frontierItem.value.selectedReply) {
    const matched = replyOptionsList.value.find(
      opt =>
        opt.intent === 'accept' &&
        opt.tag === frontierItem.value?.selectedReply?.tag &&
        opt.text === frontierItem.value?.selectedReply?.text,
    );
    if (matched?.actionText) return matched.actionText;
  }
  return frontierItem.value.event.actionText;
});

const emptyTitle = computed(() => {
  if (subTab.value === 'active') return '暂无可推进的角色邀约';
  if (subTab.value === 'locked') return '已结识角色暂无更多待解锁阶段';
  if (recordFilter.value !== 'all' || recordQuery.value) return '没有匹配的事件记录';
  return '还没有已留档的事件线记录';
});

const emptyDesc = computed(() => {
  if (subTab.value === 'active') return '完成上一阶段或推进好感度与天数后，角色的新一阶段短讯会在同一条对话流里送达。';
  if (subTab.value === 'locked') return '在正文中结识更多同学与前辈后，她们的后续解锁路线会展示在这里。';
  if (recordFilter.value !== 'all' || recordQuery.value) return '可以切换上方状态筛选或清空关键词，查看全部角色的事件线留档。';
  return '发送正文触发单楼自动完结或直接回绝前置后，完整的角色事件线档案会沉淀于此。';
});

function isTimeLocationReason(reason: string): boolean {
  return /^(?:地点|时段)：/.test(String(reason || ''));
}

function hasTimeLocationBlocker(item: MomoInvitationRuntimeItem | null): boolean {
  if (!item || props.prefs.relaxTimeLocation) return false;
  return item.unmetReasons.some(isTimeLocationReason);
}

function isEpisodeCollapsed(eventId: string): boolean {
  if (eventId in manualFoldState.value) return manualFoldState.value[eventId];
  const thread = selectedThread.value;
  if (!thread) return false;
  return thread.completedCount >= 2 && eventId !== thread.lastCompletedId;
}

function toggleEpisodeCollapse(eventId: string) {
  manualFoldState.value = {
    ...manualFoldState.value,
    [eventId]: !isEpisodeCollapsed(eventId),
  };
}

function isFrontierItem(ep: MomoInvitationRuntimeItem): boolean {
  return Boolean(frontierItem.value && frontierItem.value.event.id === ep.event.id);
}

function resolveArchivedReaction(ep: MomoInvitationRuntimeItem): string {
  if (ep.selectedReply?.npcReaction) return ep.selectedReply.npcReaction;
  if (ep.selectedReply && ep.event.replyOptions?.length) {
    const match = ep.event.replyOptions.find(
      o => o.tag === ep.selectedReply?.tag && o.text === ep.selectedReply?.text,
    );
    if (match?.npcReaction) return match.npcReaction;
  }
  return '';
}

function syncSubTabForThread(thread: MomoCharacterThread) {
  if (thread.frontier) {
    subTab.value = 'active';
  } else if (thread.rejectedAt || (thread.completedCount > 0 && !thread.nextLocked)) {
    subTab.value = 'records';
    recordViewMode.value = 'chains';
  } else {
    subTab.value = 'locked';
  }
}

function syncPickedFromFrontier(item: MomoInvitationRuntimeItem | null) {
  statusToast.value = '';
  if (!item || !item.event.replyOptions?.length) {
    pickedIndex.value = null;
    return;
  }
  const saved = item.selectedReply;
  if (item.status === 'active' && saved) {
    const exactIdx = item.event.replyOptions.findIndex(
      opt => opt.tag === saved.tag && opt.text === saved.text,
    );
    const tagIdx = exactIdx >= 0 ? exactIdx : item.event.replyOptions.findIndex(opt => opt.tag === saved.tag);
    pickedIndex.value = tagIdx >= 0 ? tagIdx : null;
    return;
  }
  pickedIndex.value = null;
}

async function scrollDetailToFrontier() {
  await nextTick();
  const container = detailScrollRef.value;
  if (!container) return;
  if (handheld.value && frontierItem.value) {
    const target = container.querySelector<HTMLElement>(`[data-ep-id="${CSS.escape(frontierItem.value.event.id)}"]`);
    if (target) {
      container.scrollTop = selectedThread.value?.streamEpisodes.length === 1 ? 0 : detailOffset(target);
      return;
    }
  }
  if (selectedThread.value && selectedThread.value.streamEpisodes.length > 1) {
    container.scrollTop = container.scrollHeight;
  } else {
    container.scrollTop = 0;
  }
}

function detailOffset(target: HTMLElement) {
  const container = detailScrollRef.value!;
  const head = container.querySelector<HTMLElement>('.mt-detail-head');
  return container.scrollTop + target.getBoundingClientRect().top - container.getBoundingClientRect().top - (head?.offsetHeight ?? 0) - 10;
}

function jumpReplies() {
  const deck = Array.isArray(nvDeckRef.value) ? nvDeckRef.value[0] : nvDeckRef.value;
  if (deck && detailScrollRef.value) detailScrollRef.value.scrollTop = detailOffset(deck);
}

function scrollToEpisode(eventId: string) {
  const container = detailScrollRef.value;
  if (!container) return;
  const target = container.querySelector<HTMLElement>(`[data-ep-id="${CSS.escape(eventId)}"]`);
  if (target && handheld.value) container.scrollTop = detailOffset(target);
  else target?.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

function resolveCharacterFromExternal(target: string): string {
  const clean = String(target || '').trim();
  if (!clean) return '';
  if (props.evaluation.byCharacter.has(clean)) return clean;
  const byEvent = props.evaluation.getItem(clean);
  return byEvent?.event.character || '';
}

watch(
  () => props.externalSelectedId,
  nextTarget => {
    if (!nextTarget) return;
    const ch = resolveCharacterFromExternal(nextTarget);
    if (!ch) return;
    const thread = props.evaluation.byCharacter.get(ch);
    if (!thread) return;
    syncSubTabForThread(thread);
    selectedCharacter.value = thread.character;
    syncPickedFromFrontier(thread.frontier);
    if (thread.frontier?.isUnread) emit('seen', [thread.frontier.event.id]);
    void scrollDetailToFrontier();
  },
  { immediate: true },
);

watch(
  [() => props.wideSplit, () => characterThreads.value.length, subTab],
  () => {
    if (!props.wideSplit) return;
    const stillExists =
      selectedCharacter.value && props.evaluation.byCharacter.has(selectedCharacter.value);
    if (stillExists) return;
    const fallback =
      currentThreads.value[0] ||
      actionableThreads.value[0] ||
      lockedThreads.value[0] ||
      recordThreads.value[0];
    if (fallback) {
      syncSubTabForThread(fallback);
      selectedCharacter.value = fallback.character;
      syncPickedFromFrontier(fallback.frontier);
      if (fallback.frontier?.isUnread) emit('seen', [fallback.frontier.event.id]);
    }
  },
  { immediate: true },
);

watch(
  () =>
    frontierItem.value
      ? `${frontierItem.value.event.id}::${frontierItem.value.status}::${frontierItem.value.selectedReply?.tag || ''}`
      : '',
  (nextKey, prevKey) => {
    const nextEventId = nextKey.split('::')[0] || '';
    const prevEventId = (prevKey || '').split('::')[0] || '';
    if (nextEventId !== prevEventId) {
      syncPickedFromFrontier(frontierItem.value);
      if (nextEventId) void scrollDetailToFrontier();
      return;
    }
    if (frontierItem.value && frontierItem.value.status !== 'active' && pickedOption.value?.intent === 'accept') {
      syncPickedFromFrontier(frontierItem.value);
    } else if (frontierItem.value?.status === 'active' && frontierItem.value.selectedReply && pickedIndex.value === null) {
      syncPickedFromFrontier(frontierItem.value);
    }
  },
);

function formatDisplayLine(text: string): string {
  return String(text || '').replace(/<user>/gi, props.playerName || '你');
}

function formatLogTime(ts: number): string {
  if (!ts) return '';
  const d = new Date(ts);
  const hh = String(d.getHours()).padStart(2, '0');
  const mm = String(d.getMinutes()).padStart(2, '0');
  return `${hh}:${mm}`;
}

function historyActionLabel(entry: MomoEventLogEntry): string {
  if (entry.action === 'completed') return entry.branch ? `已完结·分支${entry.branch}` : '已完结';
  if (entry.action === 'rejected') return '直接回绝';
  if (entry.action === 'accepted') return '已赴约';
  return '已取消';
}

function episodeStatusText(ep: MomoInvitationRuntimeItem): string {
  if (ep.status === 'active') return '下一楼触发';
  if (ep.status === 'available') return ep.event.kind === 'rumor' ? '新风闻' : '待赴约';
  if (ep.status === 'completed') return ep.completedRecord?.branch ? `已完结·分支${ep.completedRecord.branch}` : '已完结';
  if (ep.status === 'rejected') return '已回绝';
  if (ep.status === 'closed') return '已关闭';
  return '待解锁';
}

function threadCardTone(thread: MomoCharacterThread): string {
  if (thread.frontier) return thread.frontier.status;
  if (thread.rejectedAt) return 'closed';
  if (thread.completedCount === thread.totalCount && thread.totalCount > 0) return 'completed';
  return 'locked';
}

function threadStatusLabel(thread: MomoCharacterThread): string {
  if (thread.frontier) {
    if (thread.frontier.status === 'active') return '待发邀约';
    return thread.frontier.event.kind === 'rumor' ? '新线索' : '待赴约';
  }
  if (thread.rejectedAt) return '已关闭';
  if (thread.completedCount === thread.totalCount && thread.totalCount > 0) return '全线完结';
  return '待解锁';
}

function threadProgressBadge(thread: MomoCharacterThread): string {
  if (thread.frontier) return `EP.${thread.frontier.event.seq}/${thread.totalCount}`;
  if (thread.rejectedAt) return `止步 EP.${thread.rejectedAt.event.seq}/${thread.totalCount}`;
  if (thread.completedCount > 0 && thread.nextLocked) return `下一段 EP.${thread.nextLocked.event.seq}/${thread.totalCount}`;
  return `${thread.completedCount}/${thread.totalCount}`;
}

function threadProgressSummary(thread: MomoCharacterThread): string {
  if (thread.rejectedAt) {
    return `已完成 ${thread.completedCount} · EP.${thread.rejectedAt.event.seq} 已回绝关线`;
  }
  return `进度 ${thread.completedCount}/${thread.totalCount}`;
}

function threadHeadlineTitle(thread: MomoCharacterThread): string {
  if (thread.frontier) return thread.frontier.event.title;
  if (thread.rejectedAt) return `已回绝「${thread.rejectedAt.event.title}」`;
  if (thread.nextLocked) return `EP.${thread.nextLocked.event.seq} · ${thread.nextLocked.event.title}`;
  return thread.headlineItem.event.title;
}

function threadPreviewText(thread: MomoCharacterThread): string {
  if (thread.frontier) {
    return formatDisplayLine(
      thread.frontier.event.openingMessages[0] || thread.frontier.event.conditions.softConditionNote,
    );
  }
  if (thread.rejectedAt) {
    return thread.closedCount > 0
      ? `已直接回绝前置，后续 ${thread.closedCount} 个事件已全部关闭`
      : '已直接回绝该事件，角色事件线已关闭';
  }
  if (thread.nextLocked) {
    return thread.nextLocked.unmetReasons.slice(0, 2).join(' · ');
  }
  const lastDone = thread.headlineItem;
  return lastDone.completedRecord?.branch
    ? `全部完结 · 终章选择分支 ${lastDone.completedRecord.branch}`
    : `全部 ${thread.totalCount} 段专属事件已完结`;
}

function switchSubTab(next: 'active' | 'locked' | 'records') {
  subTab.value = next;
  if (props.wideSplit) {
    const list =
      next === 'active'
        ? actionableThreads.value
        : next === 'locked'
          ? lockedThreads.value
          : recordThreads.value;
    if (list.length > 0 && !list.some(t => t.character === selectedCharacter.value)) {
      openThread(list[0]);
    }
  }
}

function openThread(thread: MomoCharacterThread) {
  selectedCharacter.value = thread.character;
  syncPickedFromFrontier(thread.frontier);
  emit('selectId', thread.frontier?.event.id || thread.character);
  if (thread.frontier?.isUnread) emit('seen', [thread.frontier.event.id]);
  void scrollDetailToFrontier();
}

function openCharacterByName(character: string) {
  const thread = props.evaluation.byCharacter.get(character);
  if (thread) openThread(thread);
}

function closeThread() {
  selectedCharacter.value = '';
  pickedIndex.value = null;
  statusToast.value = '';
  emit('selectId', '');
}

function handlePickOption(opt: MomoEventReplyOption, idx: number) {
  if (!frontierItem.value) return;
  pickedIndex.value = idx;
  if (opt.intent === 'accept') {
    emit('accept', frontierItem.value.event, opt, { stayOpen: true });
    statusToast.value = props.prefs.autoSendInvitation
      ? `已按「${opt.tag}」自动发送赴约行动至正文`
      : `已按「${opt.tag}」写入正文输入框，可随时微调或换说法`;
  } else {
    statusToast.value = '';
  }
}

function handleRedispatchAccept() {
  if (!frontierItem.value) return;
  const opt =
    pickedOption.value?.intent === 'accept'
      ? pickedOption.value
      : replyOptionsList.value.find(
          item =>
            item.intent === 'accept' &&
            item.tag === frontierItem.value?.selectedReply?.tag,
        );
  emit('accept', frontierItem.value.event, opt, { stayOpen: true });
  statusToast.value = props.prefs.autoSendInvitation
    ? `已重新发送赴约行动至正文`
    : `已重新写入赴约行动至正文输入框`;
}

function handleRechoose() {
  pickedIndex.value = null;
  statusToast.value = '';
  if (handheld.value) void nextTick(jumpReplies);
  else nvDeckRef.value?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
}

function handleConfirmReject(event: MomoInvitationEvent, opt: MomoEventReplyOption) {
  const downstream = frontierDownstreamCount.value;
  emit('reject', event, opt, downstream);
  pickedIndex.value = null;
  statusToast.value = '';
  void scrollDetailToFrontier();
}

</script>

<style scoped>
.mt-hub {
  display: flex;
  flex-direction: column;
  width: 100%;
  height: 100%;
  min-height: 0;
}
.mt-hub.is-wide-hub {
  flex-direction: row;
}
.mt-hub-master {
  position: relative;
  isolation: isolate;
  container: letters / inline-size;
  display: flex;
  flex-direction: column;
  flex: 1;
  min-width: 0;
  min-height: 0;
}
.mt-hub.is-wide-hub .mt-hub-master {
  flex: 0 0 304px;
  border-right: 1px solid var(--mt-line);
}
.mt-hub-detail-pane {
  display: flex;
  container: invitation / inline-size;
  flex-direction: column;
  flex: 1;
  min-width: 0;
  min-height: 0;
  background: var(--mt-bg);
}
.mt-hub-top {
  flex: none;
  padding: 10px 12px 8px;
  border-bottom: 1px solid var(--mt-line);
  background: var(--mt-surface-alt);
}
.mt-subtabs {
  display: flex;
  flex-wrap: nowrap;
  gap: 7px;
  overflow-x: auto;
  scrollbar-width: none;
}
.mt-subtabs::-webkit-scrollbar {
  display: none;
}
.mt-subtab {
  flex: 1;
  min-width: 0;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 5px;
  height: 34px;
  padding: 0 6px;
  border: 1px solid var(--mt-line);
  border-radius: 4px;
  background: var(--mt-surface);
  color: var(--mt-muted);
  font-size: 12.5px;
  font-weight: 700;
  cursor: pointer;
  white-space: nowrap;
}
.mt-subtab.active {
  border-color: var(--mt-pink-deep);
  background: var(--mt-pink-deep);
  color: #fff;
}
.mt-subtab em {
  font-style: normal;
  font-size: 11px;
  padding: 0 5px;
  border-radius: 999px;
  background: rgba(0, 0, 0, 0.08);
}
.mt-subtab.active em {
  background: rgba(255, 255, 255, 0.25);
  color: #fff;
}
.mt-prefs-strip {
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
  margin-top: 8px;
  font-size: 12px;
  color: var(--mt-muted);
}
.mt-toggle {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  cursor: pointer;
}
.mt-toggle input {
  accent-color: var(--mt-pink-deep);
}

/* 事件记录总览、筛选与搜索条 */
.mt-records-bar {
  flex: none;
  display: flex;
  flex-direction: column;
  gap: 8px;
  padding: 8px 12px;
  border-bottom: 1px solid var(--mt-line);
  background: var(--mt-surface);
}
.mt-records-row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}
.mt-records-stats {
  display: flex;
  flex-wrap: wrap;
  gap: 5px;
}
.mt-stat-chip {
  padding: 3px 9px;
  border-radius: 999px;
  border: 1px solid transparent;
  font-size: 11px;
  font-weight: 800;
  line-height: 1.3;
}
button.mt-stat-chip {
  cursor: pointer;
  transition: border-color 0.14s ease, background-color 0.14s ease, color 0.14s ease;
}
.mt-stat-chip.is-all {
  background: var(--mt-surface-alt);
  border-color: var(--mt-line);
  color: var(--mt-muted);
}
.mt-stat-chip.is-all.active {
  background: var(--mt-pink-deep);
  border-color: var(--mt-pink-deep);
  color: #fff;
}
.mt-stat-chip.is-done {
  background: var(--mt-ok-bg);
  border-color: var(--mt-ok-border);
  color: var(--mt-ok-ink);
}
.mt-stat-chip.is-done.active {
  background: var(--mt-ok-ink);
  border-color: var(--mt-ok-ink);
  color: #fff;
}
.mt-stat-chip.is-rej {
  background: var(--mt-opt-decline-bg);
  border-color: var(--mt-opt-decline-stroke);
  color: var(--mt-opt-decline-ink);
}
.mt-stat-chip.is-rej.active {
  background: var(--mt-opt-decline-badge-a);
  border-color: var(--mt-opt-decline-badge-a);
  color: #fff;
}
.mt-stat-chip.is-closed {
  background: var(--mt-surface-alt);
  color: var(--mt-muted);
}
.mt-records-search {
  display: flex;
  align-items: center;
  gap: 6px;
  height: 30px;
  padding: 0 9px;
  border-radius: 9px;
  border: 1px solid var(--mt-line);
  background: var(--mt-surface-alt);
  color: var(--mt-muted);
}
.mt-records-search:focus-within {
  border-color: var(--mt-pink-deep);
  background: var(--mt-surface);
}
.mt-records-search-ico {
  flex: none;
}
.mt-records-search-input {
  flex: 1;
  min-width: 0;
  border: 0;
  outline: none;
  background: transparent;
  color: var(--mt-ink);
  font-size: 12px;
}
.mt-records-search-clear {
  flex: none;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 20px;
  height: 20px;
  border: 0;
  border-radius: 999px;
  background: transparent;
  color: var(--mt-muted);
  cursor: pointer;
}
.mt-records-search-clear:hover {
  background: var(--mt-pink-soft);
  color: var(--mt-pink-ink);
}
.mt-loc-pill {
  display: inline-flex;
  align-items: center;
  gap: 3px;
  max-width: 112px;
  padding: 1px 6px;
  border-radius: 999px;
  background: var(--mt-pink-soft);
  color: var(--mt-pink-ink);
  font-size: 10.5px;
  font-weight: 700;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.mt-records-switch {
  display: inline-flex;
  gap: 4px;
  padding: 2px;
  border-radius: 999px;
  border: 1px solid var(--mt-line);
  background: var(--mt-surface-alt);
}
.mt-rec-mode {
  height: 24px;
  padding: 0 9px;
  border: 0;
  border-radius: 999px;
  background: transparent;
  color: var(--mt-muted);
  font-size: 11px;
  font-weight: 700;
  cursor: pointer;
}
.mt-rec-mode.active {
  background: var(--mt-pink-deep);
  color: #fff;
}

.mt-hub-list {
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  padding: 14px 12px 20px;
  display: flex;
  flex-direction: column;
  gap: 14px;
}
.mt-air-stamp {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  pointer-events: none;
  z-index: -1;
}
.mt-inv-card {
  position: relative;
  isolation: isolate;
  overflow: hidden;
  flex: none;
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 15px 9px 15px 5%;
  border: 1px solid var(--mt-line);
  border-radius: 5px 12px 5px 12px;
  box-shadow: 1px 4px var(--mt-line), 0 7px 14px #2c06300b;
  background: var(--mt-surface);
  color: var(--mt-ink);
  text-align: left;
  cursor: pointer;
  transition: transform .24s var(--sk-ease), border-color .14s ease, background-color .14s ease;
}
.mt-inv-card:hover {
  border-color: var(--mt-pink-deep);
  transform: translateY(-3px) rotate(-.65deg);
}
.mt-inv-card:active { transform: scale(.978); }
.mt-inv-card:focus-visible { outline: 2px solid var(--mt-pink-ink); }
.mt-inv-card.is-unread {
  border-color: var(--mt-pink-line);
  background: var(--mt-surface);
}
.mt-inv-card.is-selected {
  border-color: var(--mt-pink-deep);
  background: var(--mt-pink-tint);
  box-shadow:
    0 0 0 1.5px var(--mt-pink-deep),
    0 4px 12px rgba(236, 86, 133, 0.14);
}
.mt-inv-card.is-locked {
  border-color: var(--mt-line);
  background: var(--mt-surface-alt);
}
.mt-inv-card.is-closed {
  border-color: var(--mt-opt-decline-stroke);
  background: var(--mt-opt-decline-bg);
}
.mt-inv-av {
  position: relative;
  width: 20%;
  height: auto;
  aspect-ratio: 1 / 1.15;
  border-radius: 2px;
  transform: rotate(-4deg);
  outline: 3px solid var(--mt-surface);
  box-shadow: 0 0 0 4px var(--mt-pink-line), 2px 6px 5px #49173a29;
  overflow: hidden;
  flex: none;
  display: grid;
  place-items: center;
  background: var(--mt-pink-soft);
  color: var(--mt-pink-ink);
  font-weight: 800;
  font-size: 18px;
  border: 1.5px solid var(--mt-pink-line);
}
.mt-unread-dot {
  position: absolute;
  top: 3px;
  right: 3px;
  width: 10px;
  height: 10px;
  border-radius: 50%;
  background: #ff3e78;
  border: 2px solid var(--mt-surface);
}
.mt-inv-main {
  min-width: 0;
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 5px;
  padding-left: 2%;
}
.mt-inv-row1 {
  display: flex;
  align-items: center;
  gap: 6px;
  flex-wrap: wrap;
}
.mt-inv-row1 strong {
  font-size: 17px;
  font-weight: 900;
  color: var(--mt-ink);
}
.mt-inv-badge {
  font-size: 11px;
  font-weight: 700;
  padding: 2px 8px;
  border-radius: 999px;
  background: var(--mt-surface-alt);
  color: var(--mt-muted);
}
.mt-inv-badge.is-available {
  background: var(--mt-pink-soft);
  color: var(--mt-pink-ink);
}
.mt-inv-badge.is-active {
  background: var(--mt-pink-deep);
  color: #fff;
}
.mt-inv-badge.is-completed {
  background: var(--mt-ok-bg);
  color: var(--mt-ok-ink);
}
.mt-inv-badge.is-closed {
  background: var(--mt-opt-decline-badge-a);
  color: #fff;
}
.mt-kind-pill {
  font-size: 10.5px;
  font-weight: 700;
  padding: 1px 6px;
  border-radius: 6px;
  border: 1px solid var(--mt-pink-line);
  color: var(--mt-pink-ink);
  background: var(--mt-surface);
}
.mt-ep-progress {
  margin-left: auto;
  font-size: 11px;
  font-weight: 800;
  color: var(--mt-muted);
  font-variant-numeric: tabular-nums;
}
.mt-inv-title {
  font-size: 14px;
  font-weight: 700;
  color: var(--mt-pink-ink);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.mt-inv-sub {
  font-size: 12.5px;
  line-height: 1.45;
  color: var(--mt-muted);
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}
.mt-inv-arrow {
  color: var(--mt-pink-ink);
  flex: none;
}
@container letters (width <= 370px) {
  .mt-inv-card { gap: 8px; padding-right: 4px; }
  .mt-inv-row1 { gap: 4px; }
  .mt-inv-row1 strong { font-size: 15px; }
  .mt-inv-badge { padding-inline: 4px; }
  .mt-subtabs { gap: 3px; }
  .mt-subtab { font-size: 12px; gap: 3px; padding-inline: 2px; }
  .mt-subtab em { padding-inline: 3px; }
}

/* 时间轴日志卡片 */
.mt-log-card {
  flex: none;
  display: flex;
  align-items: center;
  gap: 11px;
  padding: 10px 12px;
  border-radius: 13px;
  border: 1px solid var(--mt-line);
  background: var(--mt-surface);
  color: var(--mt-ink);
  text-align: left;
  cursor: pointer;
}
.mt-log-card.is-act-rejected {
  border-color: var(--mt-opt-decline-stroke);
  background: var(--mt-opt-decline-bg);
}
.mt-log-av {
  width: 44px;
  height: 44px;
  border-radius: 12px;
  overflow: hidden;
  flex: none;
  display: grid;
  place-items: center;
  background: var(--mt-pink-soft);
  color: var(--mt-pink-ink);
  font-weight: 800;
  border: 1px solid var(--mt-pink-line);
}
.mt-log-av img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  object-position: top center;
}
.mt-log-av img.is-chibi {
  object-fit: cover;
  object-position: 50% 8%;
  transform: scale(1.52);
  transform-origin: 50% 7%;
}
.mt-log-main {
  min-width: 0;
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 3px;
}
.mt-log-row1 {
  display: flex;
  align-items: center;
  gap: 6px;
}
.mt-log-row1 strong {
  font-size: 13.5px;
}
.mt-log-ep {
  font-size: 10.5px;
  font-weight: 800;
  color: var(--mt-pink-ink);
}
.mt-log-badge {
  font-size: 10.5px;
  font-weight: 700;
  padding: 1px 6px;
  border-radius: 999px;
  background: var(--mt-surface-alt);
  color: var(--mt-muted);
}
.mt-log-badge.is-completed {
  background: var(--mt-ok-bg);
  color: var(--mt-ok-ink);
}
.mt-log-badge.is-accepted {
  background: var(--mt-pink-soft);
  color: var(--mt-pink-ink);
}
.mt-log-badge.is-rejected {
  background: var(--mt-opt-decline-badge-a);
  color: #fff;
}
.mt-log-row1 time {
  margin-left: auto;
  font-size: 10.5px;
  color: var(--mt-muted);
}
.mt-log-title {
  font-size: 13px;
  font-weight: 700;
  color: var(--mt-ink);
}
.mt-log-sub {
  font-size: 11.5px;
  color: var(--mt-muted);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

/* 连续单角色详情流 */
.mt-detail {
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  padding: 11px 14px 16px;
  display: flex;
  flex-direction: column;
  gap: 11px;
}
.mt-detail > * {
  flex: none;
}
.mt-detail-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}
.mt-back-pill {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  height: 32px;
  padding: 0 11px;
  border: 1px solid var(--mt-line);
  border-radius: 999px;
  background: var(--mt-surface);
  color: var(--mt-ink);
  font-size: 12.5px;
  font-weight: 700;
  cursor: pointer;
  flex: none;
}
.mt-detail-peer {
  min-width: 0;
  display: flex;
  align-items: baseline;
  gap: 7px;
  margin-right: auto;
}
.mt-detail-peer strong {
  font-size: 15px;
  color: var(--mt-ink);
  flex: none;
}
.mt-detail-peer span {
  font-size: 11.5px;
  color: var(--mt-muted);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.mt-detail-kind {
  flex: none;
  font-size: 12px;
  font-weight: 700;
  color: var(--mt-pink-ink);
}
.mt-detail-kind.is-closed {
  color: var(--mt-opt-decline-stroke-active);
}
@container invitation (max-width: 390px) {
  .mt-back-pill { flex: none; padding-inline: 7px; }
  .mt-detail-peer { flex-direction: column; gap: 1px; }
  .mt-detail-peer strong, .mt-detail-peer span {
    max-width: 100%;
    text-overflow: ellipsis;
    white-space: nowrap;
    overflow: hidden;
  }
}

/* 角色整线节点步进条 */
.mt-ep-rail {
  display: flex;
  flex-wrap: nowrap;
  align-items: center;
  gap: 6px;
  overflow-x: auto;
  scrollbar-width: none;
  padding-bottom: 2px;
}
.mt-ep-rail::-webkit-scrollbar {
  display: none;
}
.mt-ep-pill {
  flex: none;
  display: inline-flex;
  align-items: center;
  gap: 4px;
  height: 26px;
  padding: 0 9px;
  border-radius: 999px;
  border: 1px solid var(--mt-line);
  background: var(--mt-surface);
  color: var(--mt-muted);
  font-size: 11px;
  font-weight: 800;
  cursor: pointer;
}
.mt-ep-pill.is-completed {
  border-color: var(--mt-ok-border);
  background: var(--mt-ok-bg);
  color: var(--mt-ok-ink);
}
.mt-ep-pill.is-active,
.mt-ep-pill.is-available {
  border-color: var(--mt-pink-deep);
  background: var(--mt-pink-deep);
  color: #fff;
}
.mt-ep-pill.is-rejected {
  border-color: var(--mt-opt-decline-stroke-active);
  background: var(--mt-opt-decline-badge-a);
  color: #fff;
}
.mt-ep-pill.is-closed {
  border-style: dashed;
  border-color: var(--mt-opt-decline-stroke);
  background: var(--mt-opt-decline-bg);
  color: var(--mt-muted);
  text-decoration: line-through;
}

.mt-ep-section {
  display: flex;
  flex-direction: column;
  gap: 11px;
}
.mt-ep-divider {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-top: 2px;
  width: 100%;
  padding: 0;
  border: 0;
  background: transparent;
}
.mt-ep-divider.is-toggleable {
  cursor: pointer;
}
.mt-ep-fold-hint {
  font-style: normal;
  font-size: 10px;
  font-weight: 800;
  color: var(--mt-pink-ink);
  padding-left: 2px;
}
.mt-ep-divider-line {
  flex: 1;
  height: 1px;
  background: var(--mt-line);
}
.mt-ep-divider-pill {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 3px 10px;
  border-radius: 999px;
  border: 1px solid var(--mt-pink-line);
  background: var(--mt-surface);
  font-size: 11.5px;
  color: var(--mt-ink);
  max-width: 86%;
}
.mt-ep-divider-pill b {
  color: var(--mt-pink-ink);
  font-weight: 800;
}
.mt-ep-divider-pill span {
  font-weight: 700;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.mt-ep-divider-pill em {
  font-style: normal;
  font-size: 10.5px;
  color: var(--mt-muted);
  flex: none;
}
.mt-ep-divider.is-rejected .mt-ep-divider-pill {
  border-color: var(--mt-opt-decline-stroke-active);
  background: var(--mt-opt-decline-bg);
}

.mt-preview-chat {
  display: flex;
  flex-direction: column;
  gap: 9px;
}
.mt-preview-row {
  display: flex;
  align-items: flex-start;
  gap: 10px;
}
.mt-preview-row.is-user {
  justify-content: flex-end;
}
.mt-preview-row.is-user,
.mt-preview-row.is-reaction {
  animation: mt-pop-in 0.18s ease-out;
}
@keyframes mt-pop-in {
  from {
    opacity: 0;
    transform: translateY(4px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}
.mt-mini-av {
  width: 44px;
  height: 44px;
  border-radius: 50%;
  overflow: hidden;
  flex: none;
  display: grid;
  place-items: center;
  background: var(--mt-pink-soft);
  color: var(--mt-pink-ink);
  font-weight: 800;
  font-size: 15px;
  border: 1.5px solid var(--mt-pink-line);
}
.mt-mini-av img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  object-position: top center;
}
.mt-mini-av img.is-chibi {
  object-fit: cover;
  object-position: 50% 10%;
  transform: scale(1.44);
  transform-origin: 50% 10%;
}
.mt-preview-bubble {
  position: relative;
  max-width: 82%;
  padding: 9px 13px;
  border-radius: 5px 15px 15px 15px;
  background: var(--mt-bubble-other);
  color: var(--mt-bubble-other-ink);
  font-size: 13.8px;
  line-height: 1.52;
  word-break: break-word;
}
.mt-preview-bubble.is-user {
  border-radius: 15px 5px 15px 15px;
  background: var(--mt-bubble-user);
  color: #ffffff;
}
.mt-preview-bubble.is-user.is-decline-msg {
  background: linear-gradient(120deg, var(--mt-opt-decline-badge-a), var(--mt-opt-decline-badge-b));
}
.mt-preview-bubble.is-user.is-decline-msg .mt-bubble-tail.is-user {
  color: var(--mt-opt-decline-badge-b);
}
.mt-preview-bubble.is-reaction {
  box-shadow: 0 3px 12px rgba(242, 87, 132, 0.14);
}
.mt-preview-bubble p {
  margin: 0;
}
.mt-user-reply-tag {
  display: inline-block;
  margin-bottom: 3px;
  padding: 1px 7px;
  border-radius: 5px;
  background: rgba(255, 255, 255, 0.22);
  color: #ffffff;
  font-size: 11.5px;
  font-weight: 800;
}
.mt-preview-speaker {
  font-size: 11.5px;
  font-weight: 700;
  opacity: 0.88;
  margin-bottom: 3px;
}
.mt-bubble-tail {
  position: absolute;
  top: 4px;
  left: -8px;
  width: 9px;
  height: 11px;
  color: var(--mt-bubble-other);
  pointer-events: none;
}
.mt-bubble-tail.is-user {
  left: auto;
  right: -8px;
  transform: scaleX(-1);
  color: var(--mt-bubble-user-tail);
}

/* 已完结节点紧凑印记 */
.mt-done-stamp {
  position: relative;
  padding: 9px 13px;
}
.mt-done-stamp-svg {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  pointer-events: none;
}
.mt-done-stamp-inner {
  position: relative;
  z-index: 1;
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}
.mt-done-check-pill {
  display: inline-flex;
  align-items: center;
  gap: 3px;
  padding: 2px 8px;
  border-radius: 999px;
  background: var(--mt-ok-bg);
  color: var(--mt-ok-ink);
  font-size: 11px;
  font-weight: 800;
}
.mt-done-stamp-inner strong {
  font-size: 13px;
  color: var(--mt-ink);
}
.mt-done-branch {
  margin-left: auto;
  padding: 2px 8px;
  border-radius: 999px;
  background: var(--mt-pink-soft);
  color: var(--mt-pink-ink);
  font-size: 11px;
  font-weight: 800;
}

/* 回绝前置后的整线关闭封档卡 */
.mt-closed-seal {
  position: relative;
  padding: 13px 15px;
}
.mt-closed-seal-svg {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  pointer-events: none;
}
.mt-closed-seal-inner {
  position: relative;
  z-index: 1;
  display: flex;
  flex-direction: column;
  gap: 8px;
}
.mt-closed-seal-head {
  display: flex;
  align-items: center;
  gap: 6px;
  color: var(--mt-opt-decline-ink);
  font-size: 13.5px;
}
.mt-closed-seal-desc {
  margin: 0;
  font-size: 12.5px;
  line-height: 1.5;
  color: var(--mt-muted);
}
.mt-closed-list {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}
.mt-closed-chip {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 3px 9px;
  border-radius: 999px;
  border: 1px dashed var(--mt-opt-decline-stroke);
  background: var(--mt-surface);
  color: var(--mt-muted);
  font-size: 11.5px;
  font-weight: 700;
}
.mt-closed-seal-foot {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  font-size: 11.5px;
  color: var(--mt-muted);
}

/* 下一阶段待解锁预告卡片 */
.mt-next-locked-card {
  padding: 14px 15px;
  border-radius: 15px;
  border: 1px dashed var(--mt-pink-line);
  background: var(--mt-surface);
  display: flex;
  flex-direction: column;
  gap: 9px;
}
.mt-next-locked-head {
  display: flex;
  flex-direction: column;
  gap: 5px;
}
.mt-next-locked-tags {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px;
}
.mt-next-locked-tag {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  width: fit-content;
  padding: 2px 9px;
  border-radius: 999px;
  background: var(--mt-surface-alt);
  color: var(--mt-pink-ink);
  font-size: 11.5px;
  font-weight: 800;
}
.mt-next-locked-head strong {
  font-size: 15.5px;
  color: var(--mt-ink);
}
.mt-next-locked-note {
  margin: 0;
  font-size: 13px;
  line-height: 1.5;
  color: var(--mt-muted);
}
.mt-unmet-pills {
  display: flex;
  flex-wrap: wrap;
  gap: 5px;
  margin-top: 2px;
}
.mt-unmet-pill {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 2px 8px;
  border-radius: 8px;
  background: var(--mt-surface);
  border: 1px solid var(--mt-line);
  color: var(--mt-muted);
  font-size: 12px;
  font-weight: 700;
}
.mt-unmet-pill.is-loc {
  background: var(--mt-pink-tint);
  border-color: var(--mt-pink-line);
  color: var(--mt-pink-ink);
}
.mt-next-locked-foot {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: flex-end;
  gap: 8px;
}
.mt-relax-btn {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  height: 32px;
  padding: 0 11px;
  border-radius: 10px;
  border: 1px solid var(--mt-pink-deep);
  background: var(--mt-pink-soft);
  color: var(--mt-pink-ink);
  font-size: 12px;
  font-weight: 800;
  cursor: pointer;
}
.mt-relax-btn:hover {
  background: var(--mt-pink-deep);
  color: #fff;
}

.mt-all-done-card {
  display: flex;
  align-items: flex-start;
  gap: 10px;
  padding: 13px 15px;
  border-radius: 14px;
  border: 1px solid var(--mt-ok-border);
  background: var(--mt-ok-bg);
  color: var(--mt-ok-ink);
}
.mt-all-done-card strong {
  display: block;
  font-size: 13.5px;
  margin-bottom: 3px;
}
.mt-all-done-card p {
  margin: 0;
  font-size: 12px;
  line-height: 1.5;
  color: var(--mt-muted);
}

/* 新维加斯风格 4 选 1 选项甲板 */
.mt-nv-deck {
  display: flex;
  flex-direction: column;
  gap: 8px;
}
.mt-nv-head {
  position: relative;
  min-height: 34px;
  display: flex;
  align-items: center;
}
.mt-nv-head-svg {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  pointer-events: none;
}
.mt-nv-head-inner {
  position: relative;
  z-index: 1;
  width: 100%;
  padding: 4px 12px 4px 16px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
}
.mt-nv-head-title {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-size: 12.5px;
  font-weight: 800;
  color: var(--mt-pink-ink);
}
.mt-nv-count-tag {
  font-size: 11.5px;
  font-weight: 700;
  color: var(--mt-muted);
}
.mt-nv-rechoose-mini {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  height: 24px;
  padding: 0 9px;
  border: 1px solid var(--mt-pink-line);
  border-radius: 999px;
  background: var(--mt-surface);
  color: var(--mt-pink-ink);
  font-size: 11.5px;
  font-weight: 800;
  cursor: pointer;
}
.mt-nv-list {
  display: flex;
  flex-direction: column;
  gap: 7px;
}
.mt-nv-card {
  position: relative;
  width: 100%;
  padding: 0;
  border: 0;
  background: transparent;
  text-align: left;
  cursor: pointer;
  transition: transform 0.14s ease, opacity 0.14s ease;
}
.mt-nv-card:hover {
  transform: translateX(2px);
}
.mt-nv-card.is-muted {
  opacity: 0.74;
}
.mt-nv-card.is-muted:hover {
  opacity: 0.96;
}
.mt-nv-card-svg {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  pointer-events: none;
}
.mt-nv-card.is-accept .mt-nv-card-plate {
  fill: var(--mt-opt-accept-bg);
  stroke: var(--mt-opt-accept-stroke);
  stroke-width: 1.25;
}
.mt-nv-card.is-accept.is-selected .mt-nv-card-plate,
.mt-nv-card.is-accept:hover .mt-nv-card-plate {
  fill: var(--mt-opt-accept-bg-active);
  stroke: var(--mt-opt-accept-stroke-active);
  stroke-width: 1.85;
}
.mt-nv-card.is-decline .mt-nv-card-plate {
  fill: var(--mt-opt-decline-bg);
  stroke: var(--mt-opt-decline-stroke);
  stroke-width: 1.25;
}
.mt-nv-card.is-decline.is-selected .mt-nv-card-plate,
.mt-nv-card.is-decline:hover .mt-nv-card-plate {
  fill: var(--mt-opt-decline-bg-active);
  stroke: var(--mt-opt-decline-stroke-active);
  stroke-width: 1.85;
}
.mt-nv-card.is-accept .mt-nv-corner-reticle {
  stroke: var(--mt-opt-accept-stroke);
  stroke-width: 1.1;
  opacity: 0.65;
}
.mt-nv-card.is-decline .mt-nv-corner-reticle {
  stroke: var(--mt-opt-decline-stroke);
  stroke-width: 1.1;
  opacity: 0.65;
}
.mt-nv-card-body {
  position: relative;
  z-index: 1;
  display: flex;
  align-items: center;
  gap: 11px;
  min-height: 54px;
  padding: 9px 13px 9px 17px;
}
.mt-nv-tag-col {
  flex: 0 0 auto;
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 3px;
  min-width: 98px;
}
.mt-nv-badge {
  position: relative;
  display: inline-flex;
  align-items: center;
  min-height: 25px;
  padding: 2px 9px;
}
.mt-nv-badge-svg {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  pointer-events: none;
}
.mt-nv-badge-inner {
  position: relative;
  z-index: 1;
  display: inline-flex;
  align-items: center;
  gap: 4px;
  font-size: 12px;
  line-height: 1.2;
  white-space: nowrap;
}
.mt-nv-badge.is-accept .mt-nv-badge-inner {
  color: var(--mt-opt-accept-badge-ink);
}
.mt-nv-badge.is-decline .mt-nv-badge-inner {
  color: var(--mt-opt-decline-badge-ink);
}
.mt-nv-badge-inner b {
  font-weight: 800;
  letter-spacing: 0.01em;
}
.mt-nv-intent-sub {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding-left: 2px;
  font-size: 10.5px;
  font-weight: 700;
  color: var(--mt-muted);
}
.mt-nv-intent-dot {
  width: 5px;
  height: 5px;
  border-radius: 50%;
  background: currentColor;
}
.mt-nv-card.is-accept .mt-nv-intent-dot {
  background: var(--mt-pink-deep);
}
.mt-nv-text {
  flex: 1;
  min-width: 0;
  font-size: 13.5px;
  line-height: 1.46;
  font-weight: 600;
  word-break: break-word;
}
.mt-nv-card.is-accept .mt-nv-text {
  color: var(--mt-opt-accept-ink);
}
.mt-nv-card.is-decline .mt-nv-text {
  color: var(--mt-opt-decline-ink);
}
.mt-nv-check {
  flex: none;
  display: inline-flex;
  align-items: center;
  justify-content: center;
}
.mt-nv-card.is-accept .mt-nv-check {
  color: var(--mt-pink-deep);
}
.mt-nv-card.is-decline .mt-nv-check {
  color: var(--mt-opt-decline-stroke-active);
}

/* 回绝二次确认条 */
.mt-decline-confirm {
  position: relative;
  padding: 11px 14px;
}
.mt-decline-svg {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  pointer-events: none;
}
.mt-decline-inner {
  position: relative;
  z-index: 1;
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 9px;
}
.mt-decline-copy {
  flex: 1 1 220px;
  font-size: 12.5px;
  line-height: 1.48;
  font-weight: 600;
  color: var(--mt-opt-decline-ink);
}
.mt-decline-btns {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}
.mt-decline-ok {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  height: 33px;
  padding: 0 12px;
  border: 1px solid var(--mt-danger-border);
  border-radius: 9px;
  background: var(--mt-danger-bg);
  color: var(--mt-danger-ink);
  font-size: 12px;
  font-weight: 800;
  cursor: pointer;
}
.mt-decline-cancel {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  height: 33px;
  padding: 0 12px;
  border: 1px solid var(--mt-pink-deep);
  border-radius: 9px;
  background: var(--mt-pink-deep);
  color: #ffffff;
  font-size: 12px;
  font-weight: 800;
  cursor: pointer;
}

/* 粉色邀约票卡 */
.mt-ticket {
  border-radius: 15px;
  border: 1px solid var(--mt-pink-line);
  background: var(--mt-surface);
  overflow: hidden;
  box-shadow: 0 6px 18px rgba(242, 87, 132, 0.12);
  transition: border-color 0.18s ease, box-shadow 0.18s ease;
}
.mt-ticket.is-activated {
  border-color: var(--mt-opt-accept-stroke-active);
  box-shadow:
    0 0 0 2px var(--mt-pink-soft),
    0 8px 22px rgba(236, 86, 133, 0.22);
}
.mt-ticket-banner {
  display: block;
  width: 100%;
  height: 40px;
}
.mt-ticket-head {
  position: relative;
  margin-top: -40px;
  height: 40px;
  padding: 0 14px;
  display: flex;
  align-items: center;
  gap: 7px;
  color: #fff;
  font-size: 13.5px;
  font-weight: 800;
}
.mt-ticket-seq {
  margin-left: auto;
  font-size: 12px;
  opacity: 0.92;
}
.mt-ticket-body {
  padding: 12px 14px 13px;
  display: flex;
  flex-direction: column;
  gap: 8px;
}
.mt-ticket-body h3 {
  margin: 0;
  font-size: 16.5px;
  color: var(--mt-ink);
}
.mt-ticket-meta {
  display: flex;
  flex-wrap: wrap;
  gap: 7px;
}
.mt-meta-chip {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 3px 10px;
  border-radius: 999px;
  background: var(--mt-pink-soft);
  color: var(--mt-pink-ink);
  font-size: 12px;
  font-weight: 700;
}
.mt-ticket-note {
  margin: 0;
  font-size: 12.8px;
  line-height: 1.5;
  color: var(--mt-muted);
}
.mt-action-preview {
  padding: 9px 12px;
  border-radius: 11px;
  border: 1px solid var(--mt-pink-line);
  background: var(--mt-pink-tint);
  display: flex;
  flex-direction: column;
  gap: 4px;
}
.mt-action-preview-head {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-size: 12px;
  font-weight: 800;
  color: var(--mt-pink-ink);
}
.mt-action-preview p {
  margin: 0;
  font-size: 12.8px;
  line-height: 1.5;
  color: var(--mt-ink);
}
.mt-unmet-box {
  padding: 9px 12px;
  border-radius: 10px;
  background: var(--mt-surface-alt);
  border: 1px dashed var(--mt-line);
  display: flex;
  flex-direction: column;
  gap: 3px;
  font-size: 12.5px;
}
.mt-unmet-box strong {
  color: var(--mt-ink);
}
.mt-unmet-box span {
  color: var(--mt-muted);
}
.mt-ticket-actions {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
  margin-top: 2px;
}
.mt-pick-guide {
  flex: 1 1 100%;
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 8px 11px;
  border-radius: 10px;
  background: var(--mt-surface-alt);
  border: 1px dashed var(--mt-pink-line);
  color: var(--mt-pink-ink);
  font-size: 12.5px;
  font-weight: 700;
}
.mt-ticket-accept {
  flex: 1 1 46%;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  height: 38px;
  padding: 0 14px;
  border: 0;
  border-radius: 10px;
  background: linear-gradient(135deg, #fb769c, #ee5380);
  color: #fff;
  font-size: 13px;
  font-weight: 800;
  cursor: pointer;
}
.mt-ticket-rechoose {
  flex: 1 1 46%;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 5px;
  height: 38px;
  padding: 0 13px;
  border: 1px solid var(--mt-pink-line);
  border-radius: 10px;
  background: var(--mt-pink-soft);
  color: var(--mt-pink-ink);
  font-size: 13px;
  font-weight: 800;
  cursor: pointer;
}
.mt-ticket-go-main {
  flex: 1 1 46%;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  height: 38px;
  padding: 0 13px;
  border: 1px solid var(--mt-pink-deep);
  border-radius: 10px;
  background: var(--mt-surface);
  color: var(--mt-pink-ink);
  font-size: 13px;
  font-weight: 800;
  cursor: pointer;
}
.mt-ticket-chat {
  flex: 1 1 46%;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  height: 38px;
  padding: 0 13px;
  border: 1px solid var(--mt-pink-line);
  border-radius: 10px;
  background: var(--mt-surface-alt);
  color: var(--mt-pink-ink);
  font-size: 13px;
  font-weight: 700;
  cursor: pointer;
}
.mt-ticket-chat.is-compact {
  flex: 0 0 auto;
  height: 32px;
  padding: 0 11px;
  font-size: 12px;
}
.mt-empty {
  margin: auto;
  padding: 12px 18px;
  background: var(--mt-bg);
  border-radius: 12px;
  text-align: center;
  color: var(--mt-muted);
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 6px;
}
.mt-empty strong {
  font-size: 14px;
  color: var(--mt-ink);
}
.mt-empty p {
  margin: 0;
  font-size: 12px;
  line-height: 1.5;
  max-width: 260px;
}
.mt-hub-master:has(.mt-empty) .letter-coast { max-height: 24%; opacity: .27; }
</style>
