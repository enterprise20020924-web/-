<template>
  <div class="settings-page">
    <HandsetSplit>
    <template #tools>
    <SkylinkModuleHeader title="设置中心">
      {{ currentThemeLabel }} · {{ motionReduced ? '已减少动效' : '已开启动效' }}
    </SkylinkModuleHeader>
    <HandsetTabs v-if="handheld" v-model="settingArea" label="设置分区" :options="areas" />
    <nav v-else ref="settingsIndex" class="settings-index" aria-label="设置分区">
      <button type="button" title="回到顶部" aria-label="回到顶部" @click="jumpTo()">
        <svg width="16" height="16" viewBox="0 0 18 18" fill="none" aria-hidden="true">
          <path d="M2 2H16M3 11 9 5 15 11M9 5V17" stroke="currentColor" stroke-width="2.3"/>
        </svg>
      </button>
      <button v-for="area in areas" :key="area" type="button" @click="jumpTo(area)">{{ area }}</button>
    </nav>

    <div v-if="!handheld" class="settings-quick-grid" aria-label="当前设置摘要">
      <div class="settings-quick-stat">
        <span class="settings-quick-icon quick-icon-combat"
          ><i class="fas fa-shield-halved"></i
        ></span>
        <span
          ><strong>{{ enemyTraitsEnabled ? '词条开启' : '词条关闭' }}</strong
          ><small>敌人规则</small></span
        >
      </div>
      <div class="settings-quick-stat">
        <span class="settings-quick-icon quick-icon-pools"><i class="fas fa-layer-group"></i></span>
        <span
          ><strong>{{ npcSkillPools.length }} 个技能池</strong><small>NPC 抽取范围</small></span
        >
      </div>
      <div class="settings-quick-stat">
        <span class="settings-quick-icon quick-icon-theme"><i class="fas fa-palette"></i></span>
        <span
          ><strong>{{ currentThemeLabel }}</strong
          ><small>当前主题</small></span
        >
      </div>
    </div>

    <div v-if="handheld && subareas[settingArea]" class="hs-controls settings-filter">
      <label>{{ settingArea }}选项
        <select v-model="subarea[settingArea]" @change="resetSectionScroll">
          <option v-for="name in subareas[settingArea]" :key="name">{{ name }}</option>
        </select>
      </label>
    </div>
    </template>
    <details v-if="!handheld || settingArea === '战斗'" class="settings-category-panel combat-settings-panel" data-area="战斗" open>
      <summary class="settings-category-heading">
        <span class="settings-category-title"><i class="fas fa-crosshairs"></i>战斗设置</span>
        <small class="settings-category-badge">词条 · NPC</small>
        <svg class="index-caret" viewBox="0 0 16 16" width="16" height="16" fill="none" aria-hidden="true">
          <path d="M2 5 8 11 14 5" stroke="currentColor" stroke-width="2" />
        </svg>
      </summary>

      <section class="settings-section settings-section-compact combat-feature-card">
        <div class="combat-feature-copy">
          <span class="combat-feature-icon trait-icon"><i class="fas fa-tags"></i></span>
          <span class="combat-feature-text">
            <strong>敌人词条</strong>
            <small>关闭后会清除当前聊天中已有的敌人词条</small>
          </span>
          <label class="combat-switch" title="切换敌人词条">
            <input type="checkbox" :checked="enemyTraitsEnabled" @change="toggleEnemyTraitsSetting" />
            <span class="combat-switch-track"><span class="combat-switch-thumb"></span></span>
          </label>
        </div>
      </section>

      <section class="settings-section settings-section-compact combat-feature-card">
        <div class="combat-feature-copy">
          <span class="combat-feature-icon duel-note-icon" aria-hidden="true">
            <svg viewBox="0 0 20 20" fill="none" width="18" height="18">
              <path
                d="M3.5 4.8h13a1.5 1.5 0 0 1 1.5 1.5v7a1.5 1.5 0 0 1-1.5 1.5H9.2L5.5 17.5v-2.7H3.5A1.5 1.5 0 0 1 2 13.3v-7a1.5 1.5 0 0 1 1.5-1.5Z"
                stroke="currentColor"
                stroke-width="1.6"
                stroke-linejoin="round"
              />
              <path d="M6.2 8.7h7.6M6.2 11.5h4.8" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" />
            </svg>
          </span>
          <span class="combat-feature-text">
            <strong>手动性斗战前提示</strong>
            <small>手动开打前询问垃圾话或开战起因；选过“以后都不需要”可在此重新开启</small>
          </span>
          <label class="combat-switch" title="切换手动性斗战前提示">
            <input
              type="checkbox"
              :checked="manualDuelNotePromptEnabled"
              @change="toggleManualDuelNotePromptSetting"
            />
            <span class="combat-switch-track"><span class="combat-switch-thumb"></span></span>
          </label>
        </div>
      </section>

      <section class="settings-section settings-section-compact combat-pool-card">
        <div class="settings-section-title">
          <span><i class="fas fa-layer-group"></i>NPC 技能池</span>
          <small>限制非角色库 NPC 的技能系</small>
        </div>
        <div class="npc-skill-pool-grid">
          <label
            v-for="family in npcSkillFamilyOptions"
            :key="family"
            class="npc-skill-pool-option"
            :class="[`pool-${family}`, { selected: npcSkillPools.includes(family) }]"
          >
            <input
              class="skill-pool-checkbox"
              type="checkbox"
              :checked="npcSkillPools.includes(family)"
              @change="toggleNpcSkillPool(family, $event)"
            />
            <span class="npc-skill-pool-mark"><i :class="SKILL_FAMILY_ICONS[family]"></i></span>
            <span class="npc-skill-pool-name">{{ SKILL_FAMILY_NAMES[family] }}</span>
            <span class="npc-skill-pool-check"><i class="fas fa-check"></i></span>
          </label>
        </div>
        <p class="settings-help-text"><i class="fas fa-circle-info"></i> 至少保留一个技能池</p>
      </section>
    </details>

    <details v-if="!handheld || settingArea === '界面'" class="settings-category-panel" data-area="界面" open>
      <summary class="settings-category-heading">
        <span>界面显示</span>
        <small>外观与入口</small>
        <svg class="index-caret" viewBox="0 0 16 16" width="16" height="16" fill="none" aria-hidden="true">
          <path d="M2 5 8 11 14 5" stroke="currentColor" stroke-width="2" />
        </svg>
      </summary>
      <label v-if="!handheld || subarea.界面 === '显示与动效'" class="settings-row sk-motion-setting">
        <span class="settings-row-icon"><i class="fas fa-wave-square"></i></span>
        <span class="settings-row-label">界面动效</span>
        <button type="button" :aria-pressed="!motionReduced" @click="emit('toggle-motion')">
          {{ motionReduced ? '已减少' : '已开启' }}
        </button>
      </label>

      <section v-if="!handheld || subarea.界面 === '壁纸'" class="settings-section">
        <div class="settings-section-title">
          <span>手机屏幕背景</span>
          <small>桌面与应用底图</small>
        </div>

        <div class="wallpaper-preview-card" :style="wallpaperLayerStyle">
          <img
            v-if="customWallpaperSrc"
            class="wallpaper-preview-image"
            :src="customWallpaperSrc"
            alt=""
          />
          <div class="wallpaper-preview-status">
            <span>{{ currentTime }}</span>
            <span>{{ currentLocation }}</span>
          </div>
          <button
            class="wallpaper-camera-button"
            type="button"
            title="上传背景图"
            aria-label="上传背景图"
            @click="openWallpaperFilePicker"
          >
            <i class="fas fa-camera"></i>
          </button>
        </div>

        <div class="wallpaper-preset-grid">
          <button
            v-for="preset in WALLPAPER_PRESETS"
            :key="preset.value"
            class="wallpaper-preset-button"
            :class="{
              active: phonePrefs.wallpaperPreset === preset.value && !phonePrefs.wallpaperUrl,
            }"
            type="button"
            @click="selectWallpaperPreset(preset.value)"
          >
            <span
              class="wallpaper-preset-swatch"
              :style="{ backgroundImage: preset.background }"
            ></span>
            <span>{{ preset.label }}</span>
          </button>
        </div>

        <label class="settings-text-field">
          <span>图片地址</span>
          <input v-model="phonePrefs.wallpaperUrl" type="text" placeholder="https://..." />
        </label>

        <div class="settings-actions">
          <button class="settings-action-primary" type="button" @click="openWallpaperFilePicker">
            <i class="fas fa-image"></i>
            上传图片
          </button>
          <button type="button" @click="clearWallpaper">
            <i class="fas fa-rotate-left"></i>
            恢复默认
          </button>
        </div>

        <input
          ref="wallpaperInputRef"
          class="wallpaper-file-input"
          type="file"
          accept="image/*"
          @change="handleWallpaperFileSelected"
        />
      </section>

      <section v-if="!handheld || subarea.界面 === '显示与动效'" class="settings-section">
        <div class="settings-section-title">
          <span>界面显示</span>
          <small>字体与主题</small>
        </div>

        <label class="settings-row">
          <span class="settings-row-icon"><i class="fas fa-font"></i></span>
          <span class="settings-row-label">界面字体</span>
          <select v-model="phonePrefs.fontFamily">
            <option v-for="font in PHONE_FONT_OPTIONS" :key="font.value" :value="font.value">
              {{ font.label }}
            </option>
          </select>
        </label>

        <label class="settings-row">
          <span class="settings-row-icon"><i class="fas fa-palette"></i></span>
          <span class="settings-row-label">主题色</span>
          <select v-model="phonePrefs.theme">
            <option v-for="theme in PHONE_THEME_OPTIONS" :key="theme.value" :value="theme.value">
              {{ theme.label }}
            </option>
          </select>
        </label>

        <label v-if="docked" class="settings-row">
          <span class="settings-row-icon"><i class="fas fa-droplet"></i></span>
          <span class="settings-row-label">玻璃通透度</span>
          <select v-model="phonePrefs.glassPreset">
            <option v-for="preset in GLASS_PRESET_OPTIONS" :key="preset.value" :value="preset.value">
              {{ preset.label }}
            </option>
          </select>
        </label>
      </section>

      <section v-if="!handheld || subarea.界面 === '图标'" class="settings-section">
        <div class="settings-section-title">
          <span>图标美化</span>
          <small>桌面与入口</small>
        </div>

        <div class="icon-style-group">
          <div class="icon-style-label">桌面 App</div>
          <div class="icon-style-grid">
            <button
              v-for="style in APP_ICON_STYLE_OPTIONS"
              :key="style.value"
              class="icon-style-button"
              :class="{ active: phonePrefs.appIconStyle === style.value }"
              type="button"
              @click="phonePrefs.appIconStyle = style.value"
            >
              <span class="icon-style-preview" :class="`preview-app-${style.value}`">
                <i class="fas fa-id-card"></i>
              </span>
              <span>{{ style.label }}</span>
            </button>
          </div>
        </div>

        <div class="icon-style-group">
          <div class="icon-style-label">悬浮入口</div>
          <div class="settings-helper">
            入口角色随湖蓝、午夜配色切换，拖动角色可移动入口。
          </div>
        </div>
      </section>

      <section v-if="!handheld || subarea.界面 === '背景细节'" class="settings-section settings-section-compact">
        <div class="settings-section-title">
          <span>背景细节</span>
          <small>透明度与质感</small>
        </div>

        <label class="settings-slider-row">
          <span>
            <span>壁纸强度</span>
            <strong>{{ phonePrefs.wallpaperOpacity }}%</strong>
          </span>
          <input
            v-model.number="phonePrefs.wallpaperOpacity"
            type="range"
            min="20"
            max="100"
            step="5"
          />
        </label>

        <label class="settings-slider-row">
          <span>
            <span>背景模糊</span>
            <strong>{{ phonePrefs.wallpaperBlur }}px</strong>
          </span>
          <input v-model.number="phonePrefs.wallpaperBlur" type="range" min="0" max="16" step="1" />
        </label>

        <label class="settings-slider-row">
          <span>
            <span>遮罩深度</span>
            <strong>{{ phonePrefs.tintStrength }}%</strong>
          </span>
          <input v-model.number="phonePrefs.tintStrength" type="range" min="0" max="70" step="5" />
        </label>

        <label class="settings-row">
          <span class="settings-row-icon"><i class="fas fa-gauge-high"></i></span>
          <span class="settings-row-label">视觉效果</span>
          <select v-model="phonePrefs.visualMode">
            <option v-for="mode in PHONE_VISUAL_MODE_OPTIONS" :key="mode.value" :value="mode.value">
              {{ mode.label }}
            </option>
          </select>
        </label>
      </section>
    </details>

    <section v-if="!handheld || settingArea === '兑换'" class="settings-section cheat-code-section" data-area="兑换">
      <div class="settings-section-title">
        <span>兑换码</span>
      </div>

      <form class="cheat-code-form" @submit.prevent="redeemPhoneCheatCode">
        <label class="settings-text-field">
          <span>输入兑换码</span>
          <input
            v-model="cheatCodeInput"
            type="text"
            autocomplete="off"
            autocapitalize="characters"
            spellcheck="false"
            placeholder="输入代码"
            :disabled="isRedeemingCheatCode"
          />
        </label>
        <button
          class="settings-action-primary"
          type="submit"
          :disabled="isRedeemingCheatCode || !cheatCodeInput.trim()"
        >
          <i class="fas fa-ticket"></i>
          {{ isRedeemingCheatCode ? '兑换中' : '兑换' }}
        </button>
      </form>

      <div v-if="cheatCodeStatus" class="cheat-code-status" :class="{ success: cheatCodeStatusOk }">
        {{ cheatCodeStatus }}
      </div>
    </section>

    <details v-if="!handheld || settingArea === '后街'" class="settings-category-panel" data-area="后街" open>
      <summary class="settings-category-heading">
        <span>后街设置</span>
        <small>聊天与模型</small>
        <svg class="index-caret" viewBox="0 0 16 16" width="16" height="16" fill="none" aria-hidden="true">
          <path d="M2 5 8 11 14 5" stroke="currentColor" stroke-width="2" />
        </svg>
      </summary>

      <section v-if="!handheld || subarea.后街 === '第二 API'" class="settings-section">
        <div class="settings-section-title">
          <span>后街第二 API</span>
          <small>OpenAI Compatible</small>
        </div>

        <label class="settings-row">
          <span class="settings-row-icon"><i class="fas fa-plug-circle-bolt"></i></span>
          <span class="settings-row-label">启用第二 API</span>
          <input
            v-model="secondaryPhoneApi.enabled"
            class="settings-toggle"
            type="checkbox"
          />
        </label>

        <label class="settings-text-field">
          <span>API URL</span>
          <input
            v-model.trim="secondaryPhoneApi.baseUrl"
            type="text"
            placeholder="https://api.example.com/v1"
          />
        </label>

        <label class="settings-text-field">
          <span>API Key</span>
          <input v-model.trim="secondaryPhoneApi.apiKey" type="password" placeholder="sk-..." />
        </label>

        <label class="settings-text-field">
          <span>调用模型</span>
          <select
            v-model="secondaryPhoneApi.model"
            :disabled="secondaryApiModelOptions.length === 0"
          >
            <option value="">请先读取模型后选择</option>
            <option v-for="model in secondaryApiModelOptions" :key="model" :value="model">
              {{ model }}
            </option>
          </select>
        </label>

        <div class="settings-actions">
          <button
            class="settings-action-primary"
            type="button"
            :disabled="isSecondaryApiTesting"
            @click="refreshSecondaryApiModels"
          >
            <i class="fas fa-cloud-arrow-down"></i>
            {{ isSecondaryApiTesting ? '读取中' : '读取模型' }}
          </button>
          <button type="button" @click="clearSecondaryApiModel">
            <i class="fas fa-rotate-left"></i>
            清除模型
          </button>
        </div>

        <div class="settings-helper" :class="{ ready: secondaryApiReady }">
          {{ secondaryApiStatusText }}
          <span v-if="secondaryApiModelOptions.length === 0">
            请先点击“读取模型”，再从列表中选择调用模型。
          </span>
        </div>
      </section>

      <section v-if="!handheld || subarea.后街 !== '第二 API'" class="settings-section settings-section-compact">
        <template v-if="!handheld || subarea.后街 === '聊天与头像'">
        <div class="settings-section-title">
          <span>后街聊天</span>
          <small>显示、生成与正文注入</small>
        </div>

        <label class="settings-slider-row">
          <span>
            <span>窗口显示消息数</span>
            <strong>{{ phonePrefs.backstreetVisibleMessageCount }} 层</strong>
          </span>
          <input
            v-model.number="phonePrefs.backstreetVisibleMessageCount"
            type="range"
            min="5"
            max="100"
            step="1"
          />
        </label>

        <div class="settings-helper">只影响后街窗口首次显示数量；聊天顶部可继续加载更早消息。</div>

        <label class="settings-text-field">
          <span>联系人头像</span>
          <select v-model="phonePrefs.backstreetAvatarMode">
            <option value="chibi">默认 Q 版头像</option>
            <option value="normal">默认正常头像</option>
          </select>
        </label>

        <div class="settings-helper">
          没有 Q 版头像的联系人会自动使用正常头像；在后街联系人页点击头像可单独切换并记住该联系人。
        </div>

        </template>
        <details v-if="!handheld || subarea.后街 !== '聊天与头像'" class="settings-advanced-panel" :open="handheld">
          <summary v-show="!handheld">
            <span>高级参数</span>
            <small>生成上下文、注入与模板</small>
            <svg class="index-caret" viewBox="0 0 16 16" width="16" height="16" fill="none" aria-hidden="true">
              <path d="M2 5 8 11 14 5" stroke="currentColor" stroke-width="2" />
            </svg>
          </summary>

          <template v-if="!handheld || subarea.后街 === '上下文与记忆'">
          <label class="settings-slider-row">
            <span>
              <span>生成读取正文楼层</span>
              <strong>{{ backstreetGeneration.mainRecentChatCount }} 层</strong>
            </span>
            <input
              v-model.number="backstreetGeneration.mainRecentChatCount"
              type="range"
              min="0"
              max="64"
              step="1"
            />
          </label>
          <p class="settings-param-help">
            从酒馆正文最近楼层中提取主线片段给后街参考。设为 0 时只保留时间、地点等主线快照。
          </p>

          <label class="settings-slider-row">
            <span>
              <span>生成读取私聊历史</span>
              <strong>{{ backstreetGeneration.privateHistoryCount }} 条</strong>
            </span>
            <input
              v-model.number="backstreetGeneration.privateHistoryCount"
              type="range"
              min="0"
              max="120"
              step="1"
            />
          </label>
          <p class="settings-param-help">
            私聊回复时带入当前联系人最近多少条后街消息。数值越高越记得上下文，但请求会更长。
          </p>

          <label class="settings-slider-row">
            <span>
              <span>生成读取群聊历史</span>
              <strong>{{ backstreetGeneration.groupHistoryCount }} 条</strong>
            </span>
            <input
              v-model.number="backstreetGeneration.groupHistoryCount"
              type="range"
              min="0"
              max="120"
              step="1"
            />
          </label>
          <p class="settings-param-help">
            群聊回复时带入当前群最近多少条消息。群聊成员多时可适当降低。
          </p>

          <label class="settings-slider-row">
            <span>
              <span>群聊成员上限</span>
              <strong>{{ backstreetGeneration.groupMemberLimit }} 人</strong>
            </span>
            <input
              v-model.number="backstreetGeneration.groupMemberLimit"
              type="range"
              min="1"
              max="80"
              step="1"
            />
          </label>
          <p class="settings-param-help">
            限制一次群聊生成最多识别多少名成员。超大群可降低以避免提示词过长。
          </p>

          <label class="settings-slider-row">
            <span>
              <span>群成员资料读取</span>
              <strong>{{ backstreetGeneration.groupLoreMemberCount }} 人</strong>
            </span>
            <input
              v-model.number="backstreetGeneration.groupLoreMemberCount"
              type="range"
              min="0"
              max="40"
              step="1"
            />
          </label>
          <p class="settings-param-help">
            为群聊前若干名成员读取白名单世界书资料。设为 0 时不额外读取成员资料。
          </p>

          <label class="settings-slider-row">
            <span>
              <span>群成员私聊参考</span>
              <strong>{{ backstreetGeneration.groupMemberPrivateHistoryCount }} 条/人</strong>
            </span>
            <input
              v-model.number="backstreetGeneration.groupMemberPrivateHistoryCount"
              type="range"
              min="0"
              max="80"
              step="1"
            />
          </label>
          <p class="settings-param-help">
            群聊生成时参考群成员和玩家的近期私聊记录。用于保持私下关系，但默认不代表群内公开。
          </p>

          <label class="settings-slider-row">
            <span>
              <span>私聊对象群聊参考</span>
              <strong>{{ backstreetGeneration.privateContactGroupHistoryCount }} 条/群</strong>
            </span>
            <input
              v-model.number="backstreetGeneration.privateContactGroupHistoryCount"
              type="range"
              min="0"
              max="80"
              step="1"
            />
          </label>
          <p class="settings-param-help">
            私聊生成时参考该联系人参与过的群聊内容。适合承接群里刚发生过的事。
          </p>

          <label class="settings-slider-row">
            <span>
              <span>私聊参考群数量</span>
              <strong>{{ backstreetGeneration.privateContactGroupThreadCount }} 个</strong>
            </span>
            <input
              v-model.number="backstreetGeneration.privateContactGroupThreadCount"
              type="range"
              min="0"
              max="30"
              step="1"
            />
          </label>
          <p class="settings-param-help">
            限制私聊生成最多参考多少个相关群聊。数值越高，跨群记忆越多。
          </p>

          <label class="settings-slider-row">
            <span>
              <span>私聊记忆检索</span>
              <strong>{{ backstreetGeneration.privateArchiveMemoryCount }} 条</strong>
            </span>
            <input
              v-model.number="backstreetGeneration.privateArchiveMemoryCount"
              type="range"
              min="0"
              max="30"
              step="1"
            />
          </label>
          <p class="settings-param-help">
            从归档后街记忆中检索私聊相关记录。用于找回较早的承诺、暗号或关系进展。
          </p>

          <label class="settings-slider-row">
            <span>
              <span>群聊记忆检索</span>
              <strong>{{ backstreetGeneration.groupArchiveMemoryCount }} 条</strong>
            </span>
            <input
              v-model.number="backstreetGeneration.groupArchiveMemoryCount"
              type="range"
              min="0"
              max="30"
              step="1"
            />
          </label>
          <p class="settings-param-help">
            从归档后街记忆中检索群聊相关记录。用于让群聊接上更早的话题。
          </p>

          </template>
          <template v-if="!handheld || subarea.后街 === '图片与输出'">
          <label class="settings-slider-row">
            <span>
              <span>单次发送图片上限</span>
              <strong>{{ backstreetGeneration.maxUserImagesPerSend }} 张</strong>
            </span>
            <input
              v-model.number="backstreetGeneration.maxUserImagesPerSend"
              type="range"
              min="0"
              max="8"
              step="1"
            />
          </label>
          <p class="settings-param-help">限制玩家一次能发送几张图片。设为 0 时禁止发送图片。</p>

          <label class="settings-slider-row">
            <span>
              <span>请求携带用户图片</span>
              <strong>{{ backstreetGeneration.maxUserImagesInPrompt }} 张</strong>
            </span>
            <input
              v-model.number="backstreetGeneration.maxUserImagesInPrompt"
              type="range"
              min="0"
              max="8"
              step="1"
            />
          </label>
          <p class="settings-param-help">
            生成回复时实际随请求发送的最近用户图片数量。模型或接口不支持视觉时建议设为 0。
          </p>

          <label class="settings-slider-row">
            <span>
              <span>后街输出上限</span>
              <strong>{{ backstreetGeneration.maxOutputTokens }} tokens</strong>
            </span>
            <input
              v-model.number="backstreetGeneration.maxOutputTokens"
              type="range"
              min="256"
              max="8192"
              step="128"
            />
          </label>
          <p class="settings-param-help">
            限制后街生成回复的最大输出长度。太低可能截断格式，太高会增加等待时间。
          </p>

          </template>
          <template v-if="!handheld || subarea.后街 === '对话模板'">
          <label class="settings-textarea-field">
            <span>私聊系统提示词模板</span>
            <textarea v-model="backstreetGeneration.privateSystemPromptTemplate" rows="9"></textarea>
          </label>
          <p class="settings-param-help">
            控制私聊角色如何说话、遵守什么格式。保留变量占位符可让系统自动插入规则和输出格式。
          </p>

          <label class="settings-textarea-field">
            <span>群聊系统提示词模板</span>
            <textarea v-model="backstreetGeneration.groupSystemPromptTemplate" rows="9"></textarea>
          </label>
          <p class="settings-param-help">
            控制群聊成员发言、speaker 规则和群聊语气。修改后会影响所有群聊生成。
          </p>

          <div class="settings-actions">
            <button type="button" @click="resetBackstreetGenerationTemplates">
              <i class="fas fa-rotate-left"></i>
              恢复后街模板
            </button>
          </div>

          <div class="settings-helper" v-pre>
            可用变量：{{ contact }}、{{ group_name }}、{{ members }}、{{ player_name }}、{{
              adult_rules
            }}、{{ illustration_instruction }}、{{ output_schema }}。
          </div>

          </template>
          <template v-if="!handheld || subarea.后街 === '正文注入'">
          <label class="settings-slider-row">
            <span>
              <span>在场私聊注入</span>
              <strong>{{ phonePrefs.backstreetPresentPrivateMessageCount }} 条/人</strong>
            </span>
            <input
              v-model.number="phonePrefs.backstreetPresentPrivateMessageCount"
              type="range"
              min="0"
              max="30"
              step="1"
            />
          </label>
          <p class="settings-param-help">
            正文生成时，把当前在场人物相关私聊注入给主线参考。它不影响后街聊天窗口显示。
          </p>

          <label class="settings-slider-row">
            <span>
              <span>在场群聊注入</span>
              <strong>{{ phonePrefs.backstreetPresentGroupMessageCount }} 条/群</strong>
            </span>
            <input
              v-model.number="phonePrefs.backstreetPresentGroupMessageCount"
              type="range"
              min="0"
              max="30"
              step="1"
            />
          </label>
          <p class="settings-param-help">
            正文生成时，把包含在场人物的群聊记录注入给主线参考。适合让正文记住群聊承诺和公开信息。
          </p>

          <label class="settings-slider-row">
            <span>
              <span>全局最近注入</span>
              <strong>{{ phonePrefs.backstreetGlobalRecentMessageCount }} 条</strong>
            </span>
            <input
              v-model.number="phonePrefs.backstreetGlobalRecentMessageCount"
              type="range"
              min="0"
              max="50"
              step="1"
            />
          </label>
          <p class="settings-param-help">
            正文生成时额外注入最近后街记录，不要求相关角色在场。数值过高会增加正文提示词长度。
          </p>

          <div class="settings-helper">
            在场私聊：当前在场角色各自的最近私聊；在场群聊：群成员包含在场角色的群聊；全局最近：不要求角色在场。
          </div>
          </template>
        </details>
      </section>
    </details>

    <details v-if="!handheld || settingArea === '生图'" class="settings-category-panel" data-area="生图" open>
      <summary class="settings-category-heading">
        <span>生图设置</span>
        <small>NovelAI 插图</small>
        <svg class="index-caret" viewBox="0 0 16 16" width="16" height="16" fill="none" aria-hidden="true">
          <path d="M2 5 8 11 14 5" stroke="currentColor" stroke-width="2" />
        </svg>
      </summary>

      <section class="settings-section">
        <div class="settings-section-title">
          <span>NovelAI 生图</span>
          <small>后街插图</small>
        </div>

        <label class="settings-row">
          <span class="settings-row-icon"><i class="fas fa-wand-magic-sparkles"></i></span>
          <span class="settings-row-label">启用 NovelAI 生图</span>
          <input v-model="novelAiImage.enabled" class="settings-toggle" type="checkbox" />
        </label>

        <label class="settings-text-field">
          <span>接口地址</span>
          <input
            v-model.trim="novelAiImage.apiBaseUrl"
            type="text"
            placeholder="https://image.novelai.net"
          />
        </label>

        <label class="settings-text-field">
          <span>API Key</span>
          <input
            v-model.trim="novelAiImage.apiKey"
            type="password"
            placeholder="NovelAI Persistent API token"
          />
        </label>

        <label class="settings-row">
          <span class="settings-row-icon"><i class="fas fa-microchip"></i></span>
          <span class="settings-row-label">模型</span>
          <select :value="novelAiImage.model" @change="handleNovelAiImageModelChange">
            <option v-for="model in NOVELAI_IMAGE_MODEL_OPTIONS" :key="model" :value="model">
              {{ model }}
            </option>
          </select>
        </label>

        <label class="settings-row">
          <span class="settings-row-icon"><i class="fas fa-crop-simple"></i></span>
          <span class="settings-row-label">图片尺寸</span>
          <select v-model="novelAiImage.sizePreset">
            <option v-for="size in NOVELAI_IMAGE_SIZE_OPTIONS" :key="size.value" :value="size.value">
              {{ size.label }}
            </option>
          </select>
        </label>

        <label class="settings-slider-row">
          <span>
            <span>生成步数</span>
            <strong>{{ novelAiImage.steps }}</strong>
          </span>
          <input v-model.number="novelAiImage.steps" type="range" min="1" max="28" step="1" />
        </label>

        <label class="settings-slider-row">
          <span>
            <span>提示词引导强度</span>
            <strong>{{ novelAiImage.scale }}</strong>
          </span>
          <input
            v-model.number="novelAiImage.scale"
            type="range"
            min="1"
            :max="NOVELAI_IMAGE_SCALE_MAX"
            step="0.5"
          />
        </label>

        <label class="settings-textarea-field">
          <span>正面提示词前缀</span>
          <textarea v-model="novelAiImage.positivePromptPrefix" rows="3"></textarea>
        </label>

        <label class="settings-textarea-field">
          <span>负向提示词</span>
          <textarea v-model="novelAiImage.negativePrompt" rows="4"></textarea>
        </label>

        <label class="settings-textarea-field">
          <span>插图提示词模板</span>
          <textarea v-model="novelAiImage.promptTemplate" rows="9"></textarea>
        </label>

        <div class="settings-actions">
          <button
            class="settings-action-primary"
            type="button"
            :disabled="isNovelAiImageTesting"
            @click="handleTestNovelAiImage"
          >
            <i class="fas fa-plug-circle-check"></i>
            {{ isNovelAiImageTesting ? '测试中' : '测试连接' }}
          </button>
          <button type="button" @click="resetNovelAiImageTemplate">
            <i class="fas fa-rotate-left"></i>
            恢复模板
          </button>
        </div>

        <div class="settings-helper" :class="{ ready: novelAiImageReady }">
          {{ novelAiImageStatusText }}
        </div>
      </section>
    </details>

    <template v-if="!handheld || settingArea === '存档'">
    <div v-if="!handheld" class="settings-category-heading" data-area="存档">
      <span>存档与版本</span>
      <small>占用、快照与恢复</small>
    </div>

    <ChatStorageUsage v-if="!handheld || subarea.存档 === '档案快照'" />

    <section v-if="!handheld || subarea.存档 === '档案快照'" class="settings-section archive-snapshot-section">
      <div class="settings-section-title archive-snapshot-header">
        <span class="archive-snapshot-title-group">
          <svg class="archive-snapshot-badge-icon" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <path
              d="M12 3.2 19 6v5.4c0 4.4-2.9 7.9-7 9.4-4.1-1.5-7-5-7-9.4V6l7-2.8Z"
              stroke="currentColor"
              stroke-width="1.8"
              stroke-linejoin="round"
            />
            <path
              d="m9.2 12.1 1.9 1.9 3.8-4.1"
              stroke="currentColor"
              stroke-width="1.9"
              stroke-linecap="round"
              stroke-linejoin="round"
            />
          </svg>
          <span>本地档案快照</span>
        </span>
        <small class="archive-snapshot-state-pill" :class="{ synced: archiveSnapshotRevision > 0 }">
          {{ archiveSnapshotBadgeText }}
        </small>
      </div>

      <svg class="archive-snapshot-divider" viewBox="0 0 320 10" preserveAspectRatio="none" aria-hidden="true">
        <line x1="0" y1="5" x2="320" y2="5" stroke="currentColor" stroke-opacity="0.18" stroke-width="1" />
        <rect x="0" y="3.5" width="46" height="3" rx="1.5" fill="currentColor" fill-opacity="0.52" />
        <rect x="52" y="4" width="10" height="2" rx="1" fill="currentColor" fill-opacity="0.34" />
        <circle cx="315" cy="5" r="2" fill="currentColor" fill-opacity="0.45" />
      </svg>

      <div class="archive-snapshot-metrics" aria-label="本地档案快照内容摘要">
        <div class="archive-snapshot-metric">
          <span>CG 解锁</span>
          <strong>{{ archiveSummary.cgCount }} 项</strong>
          <small>{{ archiveSummary.cgCharacterCount }} 位角色</small>
        </div>
        <div class="archive-snapshot-metric">
          <span>头像差分</span>
          <strong>{{ archiveSummary.avatarUnlockCount }} 项</strong>
          <small>{{ archiveSummary.avatarCharacterCount }} 位角色</small>
        </div>
        <div class="archive-snapshot-metric">
          <span>开局预设</span>
          <strong>{{ archiveSummary.presetCount }} 份</strong>
          <small>{{ archiveSummary.hasTextAppearance ? '含文字外观' : '自动护航' }}</small>
        </div>
        <div class="archive-snapshot-metric">
          <span>界面偏好</span>
          <strong>{{ archiveSummary.preferenceCount }} 项</strong>
          <small>{{ archiveSnapshotSizeLabel }}</small>
        </div>
      </div>

      <div class="archive-snapshot-meta-bar">
        <span>最近自动同步：{{ archiveSnapshotUpdatedLabel }}</span>
        <span v-if="archiveSnapshotChecksumShort">校验 {{ archiveSnapshotChecksumShort }}</span>
      </div>

      <div class="archive-snapshot-mode-bar" role="radiogroup" aria-label="快照导入方式">
        <label class="archive-mode-option" :class="{ active: archiveImportMode === 'merge' }">
          <input v-model="archiveImportMode" type="radio" value="merge" />
          <span>合并导入</span>
          <small>保留本机进度并合入新增</small>
        </label>
        <label class="archive-mode-option" :class="{ active: archiveImportMode === 'replace' }">
          <input v-model="archiveImportMode" type="radio" value="replace" />
          <span>覆盖导入</span>
          <small>以快照文件整体替换本机</small>
        </label>
      </div>

      <div class="archive-snapshot-actions">
        <button class="settings-action-primary" type="button" @click="handleSyncArchiveSnapshot">
          <svg class="archive-btn-icon" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <path
              d="M20 11a8 8 0 0 0-14.3-4.9M4 4v4.5h4.5M4 13a8 8 0 0 0 14.3 4.9M20 20v-4.5h-4.5"
              stroke="currentColor"
              stroke-width="1.9"
              stroke-linecap="round"
              stroke-linejoin="round"
            />
          </svg>
          立即同步
        </button>
        <button type="button" @click="handleExportArchiveSnapshot">
          <svg class="archive-btn-icon" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <path
              d="M12 4v11m0 0-4-4m4 4 4-4M5 18.5h14"
              stroke="currentColor"
              stroke-width="1.9"
              stroke-linecap="round"
              stroke-linejoin="round"
            />
          </svg>
          导出快照
        </button>
        <button type="button" :disabled="isImportingArchive" @click="openArchiveImportPicker">
          <svg class="archive-btn-icon" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <path
              d="M12 15V4m0 0-4 4m4-4 4 4M5 18.5h14"
              stroke="currentColor"
              stroke-width="1.9"
              stroke-linecap="round"
              stroke-linejoin="round"
            />
          </svg>
          {{ isImportingArchive ? '导入中' : '导入快照' }}
        </button>
      </div>

      <input
        ref="archiveImportInputRef"
        class="wallpaper-file-input"
        type="file"
        accept=".json,application/json"
        @change="handleArchiveImportFileSelected"
      />

      <div
        class="settings-helper"
        :class="{
          ready: archiveSnapshotStatusOk && Boolean(archiveSnapshotStatusText),
          'archive-helper-error': !archiveSnapshotStatusOk && Boolean(archiveSnapshotStatusText),
        }"
      >
        {{
          archiveSnapshotStatusText ||
          '自动镜像保存多周目档案与界面偏好，删旧角色卡重导新卡或清理浏览器缓存后自动恢复；不含 API 密钥、自定义大图与单局聊天记录。'
        }}
      </div>
    </section>

    <section v-if="!handheld || subarea.存档 === '恢复默认'" class="settings-section">
      <div class="settings-section-title">
        <span>恢复默认设置</span>
        <small>可多选</small>
      </div>

      <div class="settings-reset-grid">
        <label>
          <input v-model="resetSettingTargets.display" type="checkbox" />
          <span>界面显示</span>
        </label>
        <label>
          <input v-model="resetSettingTargets.backstreet" type="checkbox" />
          <span>后街设置</span>
        </label>
        <label>
          <input v-model="resetSettingTargets.image" type="checkbox" />
          <span>生图设置</span>
        </label>
      </div>

      <div class="settings-actions">
        <button
          class="settings-action-primary"
          type="button"
          :disabled="!canResetSelectedSettings"
          @click="resetSelectedSettings"
        >
          <i class="fas fa-rotate-left"></i>
          恢复所选默认
        </button>
      </div>

      <div class="settings-helper">
        只会恢复勾选类别；未勾选的设置会保持当前值。恢复后会立即写入本地浏览器设置。
      </div>
    </section>

    <section v-if="!handheld || subarea.存档 === '版本信息'" class="settings-section">
      <div class="settings-section-title">
        <span>版本信息</span>
        <small>SKYLINK</small>
      </div>

      <div class="settings-version-grid">
        <div>
          <span>当前版本</span>
          <strong>v{{ scriptUpdateState.currentVersion }}</strong>
        </div>
        <div>
          <span>更新方式</span>
          <strong>随正文更新</strong>
        </div>
      </div>

      <div class="settings-helper" :class="{ ready: scriptUpdateHelperReady }">
        {{ scriptUpdateStatusText }}
      </div>

      <details class="settings-changelog">
        <summary class="settings-changelog-heading">
          <span><i class="fas fa-clock-rotate-left"></i> 更新日志</span>
          <small v-if="scriptChangelogEntries.length"
            >{{ scriptChangelogEntries.length }} 个版本</small
          >
          <svg class="index-caret" viewBox="0 0 16 16" width="16" height="16" fill="none" aria-hidden="true">
            <path d="M2 5 8 11 14 5" stroke="currentColor" stroke-width="2" />
          </svg>
        </summary>
        <div v-if="scriptChangelogEntries.length > 0" class="settings-changelog-list">
          <article
            v-for="release in scriptChangelogEntries"
            :key="release.version"
            class="settings-changelog-release"
          >
            <div class="settings-changelog-release-heading">
              <strong>v{{ release.version }}</strong>
              <span v-if="release.version === scriptUpdateState.currentVersion">当前版本</span>
            </div>
            <ul v-if="release.changelog.length > 0">
              <li v-for="(item, index) in release.changelog" :key="`${release.version}-${index}`">
                {{ item }}
              </li>
            </ul>
            <p v-else>暂无更新说明</p>
          </article>
        </div>
        <div v-else class="settings-changelog-empty">点击“检查更新”后加载版本更新日志。</div>
      </details>
    </section>
    </template>
    </HandsetSplit>
  </div>
</template>

<script setup lang="ts">
import { computed, onScopeDispose, ref, shallowRef } from 'vue';
import ChatStorageUsage from './ChatStorageUsage.vue';
import { formatStorageSize } from '../../../../../state/chat-usage';
import { useHandset } from '../handset';
import HandsetSplit from '../HandsetSplit.vue';
import HandsetTabs from '../HandsetTabs.vue';
import SkylinkModuleHeader from '../../../shared/SkylinkModuleHeader.vue';
import { deleteIndexedImage, isIndexedImageRef, saveIndexedImageBlob } from '../../../shared/indexedImageStore';
import { redeemCheatCode } from '../../../shared/cheatCodes';
import {
  ALL_NPC_SKILL_FAMILIES,
  getNpcSkillPools,
  isEnemyTraitsEnabled,
  setEnemyTraitsEnabled,
  setNpcSkillPools,
  subscribeEnemyTraitsSetting,
  subscribeNpcSkillPoolsSetting,
} from '../../../shared/combatSettings';
import { clearEnemyTraitProfiles } from '../../../战斗界面/traitPersistence';
import { SKILL_FAMILY_NAMES, type SkillFamily } from '../../../战斗界面/npcSkillPools';
import { DEFAULT_SECONDARY_PHONE_API_SETTINGS, fetchSecondaryPhoneApiModels } from '../../phone/phoneApiSettings';
import { DEFAULT_BACKSTREET_GENERATION_SETTINGS, resetBackstreetGenerationPromptTemplates } from '../../phone/backstreetGenerationSettings';
import {
  DEFAULT_NOVELAI_IMAGE_SETTINGS, getNovelAiImageStatus, NOVELAI_IMAGE_MODEL_OPTIONS,
  NOVELAI_IMAGE_SCALE_MAX, NOVELAI_IMAGE_SIZE_OPTIONS,
} from '../../phone/novelAiImageSettings';
import { getScriptUpdateReleases, type ScriptUpdateState } from '../../scriptUpdater';
import {
  APP_ICON_STYLE_OPTIONS, DEFAULT_PHONE_PREFS, GLASS_PRESET_OPTIONS, loadPhonePreferences, PHONE_FONT_OPTIONS, PHONE_THEME_OPTIONS,
  PHONE_VISUAL_MODE_OPTIONS, PHONE_WALLPAPER_IMAGE_REF, WALLPAPER_PRESETS, type PhonePreferences, type WallpaperPreset,
} from '../phonePreferences';
import {
  ARCHIVE_SNAPSHOT_UPDATED_EVENT,
  collectLiveArchivePayload,
  exportLocalArchiveSnapshotJson,
  importLocalArchiveSnapshot,
  parseLocalArchiveSnapshotJson,
  readGlobalArchiveSnapshot,
  summarizeArchiveSnapshot,
  syncLocalArchiveSnapshot,
  type ArchiveSnapshotSummary,
  type LocalArchiveSnapshotV1,
} from '../../../../../state/local-archive-snapshot';
import {
  isManualDuelNotePromptEnabled,
  setManualDuelNotePromptEnabled,
  subscribeManualDuelNotePromptSetting,
} from '../../../../../battle/manual-duel-preferences';
import { usePhoneSettingsDraft, type PhoneSettingsSession } from '../phoneSettingsDraft';

const props = defineProps<{
  session: PhoneSettingsSession;
  phonePrefs: PhonePreferences;
  docked?: boolean;
  motionReduced: boolean;
  wallpaperLayerStyle: { backgroundImage: string };
  customWallpaperSrc: string;
  currentTime: string;
  currentLocation: string;
  scriptUpdateState: ScriptUpdateState;
  refreshPhoneData: (reason: string) => Promise<void>;
  applyUploadedWallpaper: () => Promise<void>;
}>();
const emit = defineEmits<{ 'toggle-motion': [] }>();
const wallpaperInputRef = ref<HTMLInputElement | null>(null);
const {
  secondaryPhoneApi, secondaryApiModelOptions, secondaryApiStatus, isSecondaryApiTesting,
  backstreetGeneration, novelAiImage, novelAiImageStatus, isNovelAiImageTesting, resetSettingTargets,
  cheatCodeInput, cheatCodeStatus, cheatCodeStatusOk, isRedeemingCheatCode,
} = usePhoneSettingsDraft(props.session);
const enemyTraitsEnabled = ref(isEnemyTraitsEnabled());
const manualDuelNotePromptEnabled = ref(isManualDuelNotePromptEnabled());
const npcSkillPools = shallowRef<SkillFamily[]>(getNpcSkillPools());
const npcSkillFamilyOptions = ALL_NPC_SKILL_FAMILIES;
const SKILL_FAMILY_ICONS: Record<SkillFamily, string> = {
  hand: 'fas fa-hand',
  oral: 'fas fa-comment-dots',
  foot: 'fas fa-shoe-prints',
  chest: 'fas fa-heart',
  ride: 'fas fa-horse',
  tool: 'fas fa-wand-magic-sparkles',
  mental: 'fas fa-brain',
};
onScopeDispose(subscribeEnemyTraitsSetting(enabled => { enemyTraitsEnabled.value = enabled; }));
onScopeDispose(subscribeManualDuelNotePromptSetting(enabled => { manualDuelNotePromptEnabled.value = enabled; }));
onScopeDispose(subscribeNpcSkillPoolsSetting(families => { npcSkillPools.value = families; }));

const areas = ['战斗', '界面', '兑换', '后街', '生图', '存档'];
const { handheld } = useHandset();
const settingArea = ref('界面');
const subareas: Record<string, string[]> = {
  界面: ['显示与动效', '壁纸', '图标', '背景细节'],
  后街: ['聊天与头像', '第二 API', '上下文与记忆', '图片与输出', '对话模板', '正文注入'],
  存档: ['档案快照', '版本信息', '恢复默认'],
};
const subarea = ref<Record<string, string>>({ 界面: '显示与动效', 后街: '聊天与头像', 存档: '档案快照' });
function resetSectionScroll(e: Event) {
  const sheet = (e.target as HTMLElement).closest('.hs-spine')?.nextElementSibling;
  if (sheet) sheet.scrollTop = 0;
}
const settingsIndex = ref<HTMLElement>();

function jumpTo(area?: string) {
  const index = settingsIndex.value!;
  const list = index.closest<HTMLElement>('.status-content')!;
  let top = 0;
  if (area) {
    const section = list.querySelector<HTMLElement>(`[data-area="${area}"]`)!;
    if (section.tagName === 'DETAILS') (section as HTMLDetailsElement).open = true;
    const inset = parseFloat(list.ownerDocument.defaultView!.getComputedStyle(list).paddingTop);
    top = list.scrollTop + section.getBoundingClientRect().top - list.getBoundingClientRect().top - inset - index.offsetHeight - 7;
  }
  list.scrollTo({ top, behavior: props.motionReduced ? 'instant' : 'smooth' });
}

const currentThemeLabel = computed(
  () => PHONE_THEME_OPTIONS.find(theme => theme.value === props.phonePrefs.theme)?.label || '湖蓝',
);
const secondaryApiReady = computed(() =>
  Boolean(
    secondaryPhoneApi.enabled &&
    secondaryPhoneApi.baseUrl.trim() &&
    secondaryPhoneApi.model.trim() &&
    secondaryApiModelOptions.value.includes(secondaryPhoneApi.model),
  ),
);
const secondaryApiStatusText = computed(() => {
  if (secondaryApiStatus.value) return secondaryApiStatus.value;
  if (secondaryApiReady.value) return `后街聊天将使用第二 API：${secondaryPhoneApi.model}`;
  if (secondaryPhoneApi.enabled) return '已启用，请读取模型列表后选择调用模型。';
  return '关闭时后街聊天继续使用酒馆原 API。';
});
const imageStatus = computed(() => getNovelAiImageStatus(novelAiImage));
const novelAiImageReady = computed(() => imageStatus.value.ready);
const novelAiImageStatusText = computed(() => {
  if (novelAiImageStatus.value) return novelAiImageStatus.value;
  const status = imageStatus.value;
  if (status.ready) return `NovelAI 将偶尔为后街聊天生成插图：${status.settings.model} @ ${status.settings.apiBaseUrl}`;
  if (status.settings.enabled) return status.reason;
  return '关闭时后街只显示文字消息；接口地址与 API Key 会保存在本地浏览器。';
});
const scriptUpdateHelperReady = computed(() => props.scriptUpdateState.status === 'latest');
const scriptUpdateStatusText = computed(() => props.scriptUpdateState.message);
const scriptChangelogEntries = computed(() => getScriptUpdateReleases(props.scriptUpdateState.manifest));
const archiveImportInputRef = ref<HTMLInputElement | null>(null);
const archiveImportMode = ref<'merge' | 'replace'>('merge');
const isImportingArchive = ref(false);
const archiveSnapshotStatusText = ref('');
const archiveSnapshotStatusOk = ref(true);
const archiveGlobalSnapshot = shallowRef<LocalArchiveSnapshotV1 | null>(readGlobalArchiveSnapshot());
const archiveSummary = shallowRef<ArchiveSnapshotSummary>(
  summarizeArchiveSnapshot(collectLiveArchivePayload()),
);

function refreshArchiveSnapshotView() {
  archiveGlobalSnapshot.value = readGlobalArchiveSnapshot();
  archiveSummary.value = summarizeArchiveSnapshot(collectLiveArchivePayload());
}

const archiveSnapshotRevision = computed(() => archiveGlobalSnapshot.value?.revision ?? 0);
const archiveSnapshotBadgeText = computed(() =>
  archiveSnapshotRevision.value > 0 ? `自动护航 · R${archiveSnapshotRevision.value}` : '待建立镜像',
);
const archiveSnapshotSizeLabel = computed(() => formatStorageSize(archiveSummary.value.byteLength));
const archiveSnapshotChecksumShort = computed(() => {
  const raw = archiveGlobalSnapshot.value?.checksum || '';
  return raw ? raw.slice(-8).toUpperCase() : '';
});
const archiveSnapshotUpdatedLabel = computed(() => {
  const raw = archiveGlobalSnapshot.value?.updatedAt;
  if (!raw) return '尚未同步';
  const parsed = new Date(raw);
  if (Number.isNaN(parsed.getTime())) return raw;
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${parsed.getFullYear()}-${pad(parsed.getMonth() + 1)}-${pad(parsed.getDate())} ${pad(parsed.getHours())}:${pad(parsed.getMinutes())}`;
});

const onArchiveSnapshotUpdated = () => {
  refreshArchiveSnapshotView();
};
window.addEventListener(ARCHIVE_SNAPSHOT_UPDATED_EVENT, onArchiveSnapshotUpdated);
onScopeDispose(() => {
  window.removeEventListener(ARCHIVE_SNAPSHOT_UPDATED_EVENT, onArchiveSnapshotUpdated);
});

function handleSyncArchiveSnapshot() {
  try {
    const snapshot = syncLocalArchiveSnapshot({ forceReplace: true, reason: 'manual-sync' });
    refreshArchiveSnapshotView();
    archiveSnapshotStatusOk.value = true;
    archiveSnapshotStatusText.value = `本地档案快照已同步至 R${snapshot.revision}。`;
  } catch (error) {
    archiveSnapshotStatusOk.value = false;
    archiveSnapshotStatusText.value = error instanceof Error ? error.message : '档案同步失败，请重试';
  }
}

function handleExportArchiveSnapshot() {
  try {
    const { filename, json, summary } = exportLocalArchiveSnapshotJson();
    refreshArchiveSnapshotView();
    const blob = new Blob([json], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    archiveSnapshotStatusOk.value = true;
    archiveSnapshotStatusText.value = `已导出 ${filename}（${summary.cgCount} 项 CG、${summary.avatarUnlockCount} 项差分、${summary.presetCount} 份预设、${summary.preferenceCount} 项偏好）。`;
    if (typeof toastr !== 'undefined') {
      toastr.success('档案快照文件已导出', '天海档案快照');
    }
  } catch (error) {
    const message = error instanceof Error ? error.message : '导出快照失败';
    archiveSnapshotStatusOk.value = false;
    archiveSnapshotStatusText.value = message;
    if (typeof toastr !== 'undefined') {
      toastr.error(message, '天海档案快照');
    }
  }
}

function openArchiveImportPicker() {
  archiveImportInputRef.value?.click();
}

async function handleArchiveImportFileSelected(event: Event) {
  const input = event.target as HTMLInputElement;
  const file = input.files?.[0];
  if (!file || isImportingArchive.value) return;

  isImportingArchive.value = true;
  try {
    const rawText = await file.text();
    const parsed = parseLocalArchiveSnapshotJson(rawText);
    if (!parsed.ok || !parsed.summary) {
      archiveSnapshotStatusOk.value = false;
      archiveSnapshotStatusText.value = parsed.error || '快照文件校验失败。';
      if (typeof toastr !== 'undefined') {
        toastr.error(archiveSnapshotStatusText.value, '天海档案快照');
      }
      return;
    }

    const mode = archiveImportMode.value;
    if (mode === 'replace') {
      const confirmed = window.confirm(
        `确认以该快照覆盖本机多周目档案与界面偏好？\n\n快照内容：${parsed.summary.cgCount} 项 CG、${parsed.summary.avatarUnlockCount} 项头像差分、${parsed.summary.presetCount} 份开局预设、${parsed.summary.preferenceCount} 项偏好设置。`,
      );
      if (!confirmed) return;
    }

    const result = importLocalArchiveSnapshot(rawText, mode);
    if (!result.ok || !result.summary) {
      archiveSnapshotStatusOk.value = false;
      archiveSnapshotStatusText.value = result.error || '导入快照失败。';
      if (typeof toastr !== 'undefined') {
        toastr.error(archiveSnapshotStatusText.value, '天海档案快照');
      }
      return;
    }

    Object.assign(props.phonePrefs, loadPhonePreferences());
    await props.refreshPhoneData('archive-snapshot-import');
    refreshArchiveSnapshotView();

    const modeLabel = mode === 'replace' ? '覆盖导入' : '合并导入';
    archiveSnapshotStatusOk.value = true;
    archiveSnapshotStatusText.value = `${modeLabel}完成：现有 ${result.summary.cgCount} 项 CG、${result.summary.avatarUnlockCount} 项头像差分、${result.summary.presetCount} 份开局预设与 ${result.summary.preferenceCount} 项偏好。`;
    if (typeof toastr !== 'undefined') {
      toastr.success(`${modeLabel}完成并已同步全局镜像`, '天海档案快照');
    }
  } catch (error) {
    const message = error instanceof Error ? error.message : '读取快照文件失败';
    archiveSnapshotStatusOk.value = false;
    archiveSnapshotStatusText.value = message;
    if (typeof toastr !== 'undefined') {
      toastr.error(message, '天海档案快照');
    }
  } finally {
    isImportingArchive.value = false;
    input.value = '';
  }
}

const canResetSelectedSettings = computed(
  () => resetSettingTargets.display || resetSettingTargets.backstreet || resetSettingTargets.image,
);

function toggleEnemyTraitsSetting(event?: Event) {
  const checkbox = event?.target as HTMLInputElement | undefined;
  if (checkbox) checkbox.checked = enemyTraitsEnabled.value;
  const next = !enemyTraitsEnabled.value;
  if (!setEnemyTraitsEnabled(next)) {
    toastr.error('词条设置保存失败');
    return;
  }
  enemyTraitsEnabled.value = next;
  if (!next) {
    clearEnemyTraitProfiles();
  }
  toastr.info(next ? '敌人词条已启用' : '敌人词条已关闭，已有词条已清除');
}

function toggleManualDuelNotePromptSetting(event?: Event) {
  const checkbox = event?.target as HTMLInputElement | undefined;
  if (checkbox) checkbox.checked = manualDuelNotePromptEnabled.value;
  const next = !manualDuelNotePromptEnabled.value;
  if (!setManualDuelNotePromptEnabled(next)) {
    toastr.error('战前提示设置保存失败');
    return;
  }
  manualDuelNotePromptEnabled.value = next;
  toastr.info(next ? '已重新开启手动性斗战前垃圾话/起因提示' : '已关闭手动性斗战前提示，之后将直接开打');
}

function toggleNpcSkillPool(family: SkillFamily, event?: Event) {
  const checkbox = event?.target as HTMLInputElement | undefined;
  if (checkbox) checkbox.checked = npcSkillPools.value.includes(family);
  const next = npcSkillPools.value.includes(family)
    ? npcSkillPools.value.filter(item => item !== family)
    : [...npcSkillPools.value, family];
  if (next.length === 0) {
    toastr.warning('至少保留一个 NPC 技能池');
    return;
  }
  if (!setNpcSkillPools(next)) {
    toastr.error('NPC 技能池设置保存失败');
    return;
  }
  npcSkillPools.value = next;
}

async function redeemPhoneCheatCode() {
  if (isRedeemingCheatCode.value || !cheatCodeInput.value.trim()) return;

  isRedeemingCheatCode.value = true;
  cheatCodeStatus.value = '';
  cheatCodeStatusOk.value = false;
  try {
    const result = await redeemCheatCode(cheatCodeInput.value);
    cheatCodeStatus.value = result.message;
    cheatCodeStatusOk.value = result.ok;
    if (result.ok) {
      cheatCodeInput.value = '';
      await props.refreshPhoneData('兑换码');
      if (typeof toastr !== 'undefined') toastr.success(result.message || '兑换成功', result.title);
    } else if (typeof toastr !== 'undefined') {
      toastr.warning(result.message, result.title);
    }
  } catch (error) {
    console.error('[性斗学园手机] 兑换码执行失败:', error);
    cheatCodeStatus.value = '兑换失败，请检查 MVU 变量';
    if (typeof toastr !== 'undefined') toastr.error(cheatCodeStatus.value, '错误');
  } finally {
    isRedeemingCheatCode.value = false;
  }
}

async function refreshSecondaryApiModels() {
  if (isSecondaryApiTesting.value) return;
  isSecondaryApiTesting.value = true;
  secondaryApiStatus.value = '正在连接第二 API...';

  try {
    const models = await fetchSecondaryPhoneApiModels(secondaryPhoneApi);

    secondaryPhoneApi.models = models;
    secondaryPhoneApi.enabled = true;
    if (!models.includes(secondaryPhoneApi.model)) {
      secondaryPhoneApi.model = models[0] || '';
    }

    secondaryApiStatus.value = `已读取 ${models.length} 个模型，当前：${secondaryPhoneApi.model || '未选择'}`;
    if (typeof toastr !== 'undefined') {
      toastr.success('模型列表读取成功', '后街第二 API');
    }
  } catch (error) {
    const message = error instanceof Error ? error.message : '读取模型失败';
    secondaryApiStatus.value = message;
    if (typeof toastr !== 'undefined') {
      toastr.error(message, '后街第二 API');
    }
  } finally {
    isSecondaryApiTesting.value = false;
  }
}

function clearSecondaryApiModel() {
  secondaryPhoneApi.model = '';
  secondaryPhoneApi.models = [];

  secondaryApiStatus.value = '已清除模型选择，关闭开关时会使用酒馆原 API。';
}

function resetBackstreetGenerationTemplates() {
  Object.assign(backstreetGeneration, resetBackstreetGenerationPromptTemplates(backstreetGeneration));
}

function resetDisplaySettings() {
  const previousWallpaperUrl = props.phonePrefs.wallpaperUrl;
  Object.assign(props.phonePrefs, {
    wallpaperUrl: DEFAULT_PHONE_PREFS.wallpaperUrl,
    wallpaperPreset: DEFAULT_PHONE_PREFS.wallpaperPreset,
    theme: DEFAULT_PHONE_PREFS.theme,
    fontFamily: DEFAULT_PHONE_PREFS.fontFamily,
    appIconStyle: DEFAULT_PHONE_PREFS.appIconStyle,
    glassPreset: DEFAULT_PHONE_PREFS.glassPreset,
    wallpaperOpacity: DEFAULT_PHONE_PREFS.wallpaperOpacity,
    wallpaperBlur: DEFAULT_PHONE_PREFS.wallpaperBlur,
    tintStrength: DEFAULT_PHONE_PREFS.tintStrength,
    visualMode: DEFAULT_PHONE_PREFS.visualMode,
  });
  if (isIndexedImageRef(previousWallpaperUrl)) {
    void deleteIndexedImage(previousWallpaperUrl);
  }
}

function resetBackstreetSettings() {
  Object.assign(props.phonePrefs, {
    backstreetVisibleMessageCount: DEFAULT_PHONE_PREFS.backstreetVisibleMessageCount,
    backstreetAvatarMode: DEFAULT_PHONE_PREFS.backstreetAvatarMode,
    backstreetPresentPrivateMessageCount: DEFAULT_PHONE_PREFS.backstreetPresentPrivateMessageCount,
    backstreetPresentGroupMessageCount: DEFAULT_PHONE_PREFS.backstreetPresentGroupMessageCount,
    backstreetGlobalRecentMessageCount: DEFAULT_PHONE_PREFS.backstreetGlobalRecentMessageCount,
  });
  Object.assign(secondaryPhoneApi, DEFAULT_SECONDARY_PHONE_API_SETTINGS);

  secondaryApiStatus.value = '';
  Object.assign(backstreetGeneration, DEFAULT_BACKSTREET_GENERATION_SETTINGS);
}

function resetImageSettings() {
  Object.assign(novelAiImage, DEFAULT_NOVELAI_IMAGE_SETTINGS);
  novelAiImageStatus.value = '已恢复默认生图设置。';
}

function isNovelAiV5Model(model: string): boolean {
  return /^nai-diffusion-5-(?:curated|full)$/i.test(model.trim());
}

function handleNovelAiImageModelChange(event: Event) {
  const select = event.target;
  if (!(select instanceof HTMLSelectElement)) return;

  const nextModel = select.value;
  const previousModel = novelAiImage.model;
  if (nextModel === previousModel) return;

  if (
    isNovelAiV5Model(nextModel) &&
    !window.confirm(
      `NovelAI V5 Full 和 V5 Curated 不是无限制生图模型。\n\n请确保你了解 V5 的标准再使用。\n\n仍要选择 ${nextModel} 吗？`,
    )
  ) {
    select.value = previousModel;
    return;
  }

  novelAiImage.model = nextModel;
}

function resetSelectedSettings() {
  if (!canResetSelectedSettings.value) return;
  if (resetSettingTargets.display) resetDisplaySettings();
  if (resetSettingTargets.backstreet) resetBackstreetSettings();
  if (resetSettingTargets.image) resetImageSettings();
  if (typeof toastr !== 'undefined') {
    toastr.success('已恢复所选默认设置', '小手机设置');
  }
}

async function handleTestNovelAiImage() {
  if (isNovelAiImageTesting.value) return;
  isNovelAiImageTesting.value = true;
  novelAiImageStatus.value = '正在测试 NovelAI 连接...';

  try {
    const { testNovelAiImageConnection } = await import('../../phone/novelAiImageClient');
    const message = await testNovelAiImageConnection(novelAiImage);
    novelAiImage.enabled = true;

    novelAiImageStatus.value = message;
    if (typeof toastr !== 'undefined') {
      toastr.success(message, 'NovelAI 生图');
    }
  } catch (error) {
    const message = error instanceof Error ? error.message : 'NovelAI 连接测试失败';
    novelAiImageStatus.value = message;
    if (typeof toastr !== 'undefined') {
      toastr.error(message, 'NovelAI 生图');
    }
  } finally {
    isNovelAiImageTesting.value = false;
  }
}

function resetNovelAiImageTemplate() {
  novelAiImage.promptTemplate = DEFAULT_NOVELAI_IMAGE_SETTINGS.promptTemplate;
  novelAiImageStatus.value = '已恢复默认插图提示词模板。';
}

function openWallpaperFilePicker() {
  wallpaperInputRef.value?.click();
}

function selectWallpaperPreset(preset: WallpaperPreset) {
  const previousWallpaperUrl = props.phonePrefs.wallpaperUrl;
  props.phonePrefs.wallpaperPreset = preset;
  props.phonePrefs.wallpaperUrl = '';
  if (isIndexedImageRef(previousWallpaperUrl)) {
    void deleteIndexedImage(previousWallpaperUrl);
  }
}

function clearWallpaper() {
  const previousWallpaperUrl = props.phonePrefs.wallpaperUrl;
  props.phonePrefs.wallpaperUrl = '';
  if (isIndexedImageRef(previousWallpaperUrl)) {
    void deleteIndexedImage(previousWallpaperUrl);
  }
}

function handleWallpaperFileSelected(event: Event) {
  const input = event.target as HTMLInputElement;
  const file = input.files?.[0];
  if (!file) return;

  prepareWallpaperBlob(file)
    .then(async blob => {
      await saveIndexedImageBlob(PHONE_WALLPAPER_IMAGE_REF, blob);
      await props.applyUploadedWallpaper();
    })
    .catch(error => {
      console.error('[状态栏] 背景图加载失败:', error);
      if (typeof toastr !== 'undefined') {
        toastr.error('背景图加载失败，请换一张图片试试。', '状态栏');
      }
    })
    .finally(() => {
      input.value = '';
    });
}

function loadImageFromUrl(url: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error('图片解码失败'));
    image.src = url;
  });
}

function canvasToBlob(canvas: HTMLCanvasElement, type: string, quality: number): Promise<Blob | null> {
  return new Promise(resolve => {
    canvas.toBlob(blob => resolve(blob), type, quality);
  });
}

async function prepareWallpaperBlob(file: File): Promise<Blob> {
  const fileType = file.type.toLowerCase();
  if (!fileType.startsWith('image/')) {
    throw new Error('请选择图片文件');
  }

  if (fileType === 'image/gif' || fileType === 'image/svg+xml') {
    return file;
  }

  const objectUrl = URL.createObjectURL(file);
  try {
    const image = await loadImageFromUrl(objectUrl);
    const maxSide = 1440;
    const scale = Math.min(1, maxSide / Math.max(image.naturalWidth, image.naturalHeight));
    const width = Math.max(1, Math.round(image.naturalWidth * scale));
    const height = Math.max(1, Math.round(image.naturalHeight * scale));
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;

    const context = canvas.getContext('2d');
    if (!context) {
      return file;
    }

    context.drawImage(image, 0, 0, width, height);
    return (await canvasToBlob(canvas, 'image/jpeg', 0.86)) ?? file;
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}
</script>

<style scoped lang="scss">
.settings-page {
  min-height: 100%;
  padding: 16px 14px 34px;
  display: flex;
  flex-direction: column;
  gap: 16px;
  color: #21313b;
  background: linear-gradient(
    145deg,
    rgba(247, 251, 255, 0.98) 0%,
    rgba(239, 245, 249, 0.94) 48%,
    rgba(229, 239, 243, 0.94) 100%
  );
  box-sizing: border-box;
}


.settings-page summary .index-caret {
  color: var(--sk-blue);
  flex: none;
  transition: transform .22s;
}
.settings-page details[open] > summary .index-caret { transform: rotate(180deg); }
.settings-index {
  position: sticky;
  top: 0;
  z-index: 6;
  display: grid;
  grid-template-columns: 32px repeat(6, minmax(0, 1fr));
  background: #0a2570;
  padding: 3px;
  box-shadow: 0 4px 9px #05195729;
  button {
    display: grid;
    place-items: center;
    color: #fff;
    border: 0;
    min-height: 34px;
    padding: 0;
    background: none;
    font: 800 13px/1 var(--sk-body);
    cursor: pointer;
    &:first-child { color: #60f5ff; }
    &:hover, &:focus-visible { background: #53ffff; color: #082368; }
    &:active { transform: translateY(2px); }
  }
}
.settings-quick-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 8px;
}

.settings-quick-stat {
  min-width: 0;
  border: 1px solid rgba(125, 151, 163, 0.2);
  border-radius: 17px;
  padding: 10px 9px;
  display: flex;
  align-items: center;
  gap: 8px;
  background: rgba(255, 255, 255, 0.74);
  box-shadow:
    0 9px 18px rgba(41, 78, 91, 0.08),
    inset 0 1px 0 rgba(255, 255, 255, 0.82);
  box-sizing: border-box;

  > span:last-child {
    min-width: 0;
    display: flex;
    flex-direction: column;
    gap: 2px;
  }

  strong {
    overflow: hidden;
    color: #263e4b;
    font-size: 11px;
    font-weight: 950;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  small {
    overflow: hidden;
    color: #748791;
    font-size: 9px;
    font-weight: 750;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
}

.settings-quick-icon {
  width: 28px;
  height: 28px;
  flex: 0 0 auto;
  border-radius: 10px;
  display: grid;
  place-items: center;
  color: #fff;
  box-shadow: 0 6px 12px rgba(35, 76, 93, 0.16);

  i {
    font-size: 12px;
  }
}

.quick-icon-combat {
  background: linear-gradient(145deg, #3eb5b0, #3476b4);
}
.quick-icon-pools {
  background: linear-gradient(145deg, #8874d8, #5763b5);
}
.quick-icon-theme {
  background: linear-gradient(145deg, #e18c68, #bc5a75);
}

.settings-category-heading {
  min-height: 38px;
  border: 1px solid rgba(125, 151, 163, 0.18);
  border-radius: 15px;
  padding: 0 11px;
  background: rgba(255, 255, 255, 0.58);
  box-shadow: 0 7px 14px rgba(43, 83, 96, 0.06);
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  box-sizing: border-box;
  transition:
    border-color 0.16s ease,
    background 0.16s ease,
    box-shadow 0.16s ease;

  span {
    min-width: 0;
    color: #21313b;
    font-size: 16px;
    font-weight: 950;
  }

  small {
    flex: 0 0 auto;
    color: #71838e;
    font-size: 11px;
    font-weight: 800;
  }

  &:hover {
    border-color: rgba(60, 137, 153, 0.34);
    background: rgba(255, 255, 255, 0.82);
    box-shadow: 0 9px 18px rgba(43, 83, 96, 0.09);
  }
}

.settings-category-panel {
  display: flex;
  flex-direction: column;
  gap: 14px;

  > summary.settings-category-heading {
    cursor: pointer;
    list-style: none;

    &::-webkit-details-marker {
      display: none;
    }

  }

  &:not([open]) {
    gap: 0;
  }

}

.settings-section {
  padding: 14px;
  border: 1px solid rgba(137, 160, 172, 0.2);
  border-radius: 20px;
  background: rgba(255, 255, 255, 0.88);
  box-shadow:
    0 16px 30px rgba(31, 73, 88, 0.12),
    inset 0 1px 0 rgba(255, 255, 255, 0.74);
  backdrop-filter: blur(12px);
  transition:
    border-color 0.16s ease,
    box-shadow 0.16s ease,
    transform 0.16s ease;

  &:focus-within {
    border-color: rgba(54, 141, 157, 0.36);
    box-shadow:
      0 18px 32px rgba(31, 73, 88, 0.14),
      0 0 0 3px rgba(74, 185, 190, 0.08),
      inset 0 1px 0 rgba(255, 255, 255, 0.74);
  }
}

.settings-section-compact {
  padding-bottom: 10px;
}

.settings-section-title {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 10px;
  margin-bottom: 12px;

  span {
    min-width: 0;
    color: #1f2e38;
    font-size: 15px;
    font-weight: 900;
  }

  small {
    flex: 0 0 auto;
    color: #7c8b95;
    font-size: 11px;
    font-weight: 700;
  }
}

.settings-advanced-panel {
  margin-top: 12px;
  border-top: 1px solid rgba(133, 154, 164, 0.14);
  padding-top: 10px;

  summary {
    min-height: 38px;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 10px;
    border: 1px solid rgba(124, 142, 153, 0.18);
    border-radius: 14px;
    padding: 0 12px;
    color: #2d4857;
    background: rgba(248, 251, 252, 0.94);
    cursor: pointer;
    list-style: none;

    &::-webkit-details-marker {
      display: none;
    }


    span {
      min-width: 0;
      font-size: 13px;
      font-weight: 900;
    }

    small {
      margin-left: auto;
      color: #71838e;
      font-size: 10px;
      font-weight: 800;
    }
  }

  &[open] summary {
    margin-bottom: 12px;

  }
}

.settings-param-help {
  margin: -2px 0 10px;
  color: #71838e;
  font-size: 11px;
  font-weight: 650;
  line-height: 1.45;
}

.settings-reset-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 8px;
  margin-bottom: 12px;

  label {
    min-width: 0;
    min-height: 38px;
    border: 1px solid rgba(124, 142, 153, 0.18);
    border-radius: 14px;
    padding: 0 10px;
    display: flex;
    align-items: center;
    gap: 7px;
    color: #344b58;
    background: rgba(248, 251, 252, 0.94);
    font-size: 12px;
    font-weight: 900;
  }

  input {
    flex: 0 0 auto;
    accent-color: #29a9bd;
  }

  span {
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
}

.icon-style-group {
  display: flex;
  flex-direction: column;
  gap: 8px;

  & + & {
    margin-top: 14px;
    padding-top: 12px;
    border-top: 1px solid rgba(133, 154, 164, 0.14);
  }
}

.icon-style-label {
  color: #526672;
  font-size: 12px;
  font-weight: 900;
}

.icon-style-grid {
  display: grid;
  grid-template-columns: repeat(5, minmax(0, 1fr));
  gap: 8px;
}

.icon-style-button {
  min-width: 0;
  border: 1px solid rgba(124, 142, 153, 0.18);
  border-radius: 14px;
  padding: 7px 4px 8px;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 6px;
  color: #4d5f69;
  background: rgba(248, 251, 252, 0.92);
  cursor: pointer;
  font-size: 11px;
  font-weight: 900;
  transition:
    transform 0.16s ease,
    border-color 0.16s ease,
    box-shadow 0.16s ease,
    background 0.16s ease;

  &.active {
    border-color: rgba(44, 139, 158, 0.72);
    box-shadow: 0 0 0 2px rgba(86, 188, 205, 0.18);
    color: #1d7180;
    background: #fff;
  }

  &:hover {
    transform: translateY(-1px);
  }

  > span:last-child {
    max-width: 100%;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
}

.icon-style-preview {
  position: relative;
  width: 34px;
  height: 34px;
  overflow: hidden;
  border-radius: 12px;
  display: grid;
  place-items: center;
  color: #fff;
  box-shadow:
    0 8px 14px rgba(31, 73, 88, 0.16),
    inset 0 1px 0 rgba(255, 255, 255, 0.28);

  i {
    position: relative;
    z-index: 1;
    font-size: 15px;
  }
}

.preview-app-glass-tile {
  background:
    linear-gradient(145deg, rgba(255, 255, 255, 0.28), transparent 42%), linear-gradient(145deg, #31b8c9, #315d9d);
}

.preview-app-academy-badge {
  border: 2px solid rgba(255, 255, 255, 0.68);
  border-radius: 999px;
  background: linear-gradient(145deg, #4f8fd7, #315d9d);
  box-shadow:
    0 0 0 4px rgba(255, 255, 255, 0.18) inset,
    0 8px 14px rgba(31, 73, 88, 0.16);
}

.preview-app-prism-card {
  border-radius: 7px 15px 7px 15px;
  transform: rotate(-5deg);
  background: linear-gradient(145deg, #8b6de8, #5b45ad);
  box-shadow:
    -3px 3px 0 rgba(84, 108, 140, 0.24),
    0 8px 14px rgba(31, 73, 88, 0.16),
    inset 0 1px 0 rgba(255, 255, 255, 0.3);

  i {
    transform: rotate(5deg);
  }
}

.preview-app-corner-chip {
  border-radius: 8px;
  clip-path: polygon(14% 0, 100% 0, 100% 76%, 76% 100%, 0 100%, 0 14%);
  background: linear-gradient(145deg, #48a99f, #2f716c);
}

.preview-app-paper-sticker {
  border: 3px solid rgba(255, 255, 255, 0.9);
  border-radius: 13px 17px 12px 16px;
  transform: rotate(4deg);
  background: linear-gradient(145deg, #e6679a, #ad3d6c);

  i {
    transform: rotate(-4deg);
  }
}

.wallpaper-preview-card {
  position: relative;
  height: 168px;
  border: 1px solid rgba(255, 255, 255, 0.56);
  border-radius: 24px;
  overflow: hidden;
  background-color: #8fd3d4;
  background-size: cover;
  background-position: center;
  box-shadow:
    0 18px 28px rgba(47, 96, 108, 0.18),
    inset 0 0 0 1px rgba(255, 255, 255, 0.28);
}

.wallpaper-preview-image {
  width: 100%;
  height: 100%;
  display: block;
  object-fit: cover;
  object-position: center;
}

.wallpaper-preview-card::after {
  content: '';
  position: absolute;
  inset: 0;
  background:
    linear-gradient(180deg, rgba(10, 31, 43, 0.3), transparent 38%),
    linear-gradient(0deg, rgba(10, 31, 43, 0.2), transparent 42%);
  pointer-events: none;
}

.wallpaper-preview-status {
  position: absolute;
  top: 14px;
  left: 16px;
  right: 16px;
  z-index: 1;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  color: #fff;
  font-size: 12px;
  font-weight: 800;
  text-shadow: 0 2px 8px rgba(9, 25, 34, 0.36);

  span {
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
}

.wallpaper-camera-button {
  position: absolute;
  right: 14px;
  bottom: 14px;
  z-index: 1;
  width: 42px;
  height: 42px;
  border: 0;
  border-radius: 50%;
  display: grid;
  place-items: center;
  color: #25333c;
  background: rgba(255, 255, 255, 0.9);
  box-shadow: 0 12px 20px rgba(14, 39, 51, 0.22);
  cursor: pointer;
  transition:
    transform 0.16s ease,
    background 0.16s ease;

  &:hover {
    transform: translateY(-1px);
    background: #fff;
  }
}

.wallpaper-preset-grid {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 8px;
  margin-top: 12px;
}

.wallpaper-preset-button {
  min-width: 0;
  border: 1px solid rgba(124, 142, 153, 0.18);
  border-radius: 14px;
  padding: 7px 5px 8px;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 6px;
  color: #4d5f69;
  background: rgba(248, 251, 252, 0.9);
  cursor: pointer;
  font-size: 11px;
  font-weight: 800;
  transition:
    transform 0.16s ease,
    border-color 0.16s ease,
    box-shadow 0.16s ease;

  &.active {
    border-color: rgba(44, 139, 158, 0.72);
    box-shadow: 0 0 0 2px rgba(86, 188, 205, 0.18);
    color: #1d7180;
  }

  &:hover {
    transform: translateY(-1px);
  }
}

.wallpaper-preset-swatch {
  width: 100%;
  aspect-ratio: 1.35;
  border-radius: 10px;
  background-size: cover;
  background-position: center;
  box-shadow: inset 0 0 0 1px rgba(255, 255, 255, 0.38);
}

.settings-text-field,
.settings-textarea-field {
  margin-top: 12px;
  display: flex;
  flex-direction: column;
  gap: 7px;
  color: #5c6f7b;
  font-size: 12px;
  font-weight: 800;

  input,
  select,
  textarea {
    width: 100%;
    min-width: 0;
    border: 1px solid rgba(124, 142, 153, 0.22) !important;
    border-radius: 13px;
    color: var(--sk-ink);
    background-color: var(--sk-soft);
    box-sizing: border-box;
    box-shadow: none !important;
    outline: none;

    &::placeholder {
      color: #8797a1;
      opacity: 1;
    }
  }

  input {
    height: 40px;
    padding: 0 12px;
  }

  select {
    height: 40px;
    padding: 0 12px;
    font-weight: 800;

    &:disabled {
      cursor: not-allowed;
      opacity: 0.68;
    }
  }

  textarea {
    min-height: 78px;
    padding: 10px 12px;
    resize: vertical;
    font: inherit;
    line-height: 1.45;
  }
}

.settings-actions {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 10px;
  margin-top: 12px;

  button {
    min-width: 0;
    height: 40px;
    border: 1px solid rgba(118, 139, 151, 0.2);
    border-radius: 13px;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 7px;
    color: #42525c;
    background: rgba(247, 250, 252, 0.96);
    cursor: pointer;
    font-size: 12px;
    font-weight: 900;
    white-space: nowrap;

    &:hover {
      background: #fff;
    }

    &:disabled {
      cursor: wait;
      opacity: 0.68;
    }
  }

  .settings-action-primary {
    border-color: rgba(45, 151, 169, 0.36);
    color: #fff;
    background: linear-gradient(145deg, #38aebc, #247b8c);

    &:hover {
      background: linear-gradient(145deg, #45bdca, #2d8799);
    }
  }
}

.cheat-code-form {
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto;
  align-items: end;
  gap: 10px;

  .settings-text-field {
    min-width: 0;
    margin-top: 0;
  }

  > button {
    min-width: 76px;
    height: 40px;
    border: 1px solid rgba(45, 151, 169, 0.36);
    border-radius: 13px;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 7px;
    color: #fff;
    background: linear-gradient(145deg, #38aebc, #247b8c);
    cursor: pointer;
    font-size: 12px;
    font-weight: 900;

    &:hover {
      background: linear-gradient(145deg, #45bdca, #2d8799);
    }

    &:disabled {
      cursor: wait;
      opacity: 0.68;
    }
  }
}

.cheat-code-status {
  margin-top: 10px;
  color: #a54e4e;
  font-size: 11px;
  font-weight: 800;
  line-height: 1.45;
  white-space: pre-line;

  &.success {
    color: #277d69;
  }
}

.settings-version-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 10px;

  > div {
    min-width: 0;
    border: 1px solid rgba(124, 142, 153, 0.16);
    border-radius: 14px;
    padding: 10px;
    display: flex;
    flex-direction: column;
    gap: 5px;
    background: rgba(247, 250, 252, 0.78);
  }

  span {
    color: #637684;
    font-size: 11px;
    font-weight: 900;
  }

  strong {
    min-width: 0;
    overflow: hidden;
    color: #1e7c8b;
    text-overflow: ellipsis;
    white-space: nowrap;
    font-size: 15px;
    font-weight: 950;
  }
}

.settings-row {
  min-height: 50px;
  border-bottom: 1px solid rgba(133, 154, 164, 0.16);
  display: grid;
  grid-template-columns: 34px minmax(0, 1fr) minmax(112px, 42%);
  align-items: center;
  gap: 10px;

  &:last-child {
    border-bottom: 0;
  }

  select {
    width: 100%;
    min-width: 0;
    height: 36px;
    border: 1px solid rgba(124, 142, 153, 0.22) !important;
    border-radius: 12px;
    padding: 0 9px;
    color: var(--sk-ink);
    background-color: var(--sk-soft);
    box-shadow: none !important;
    outline: none;
    font-weight: 800;

    &:disabled {
      cursor: not-allowed;
      opacity: 0.62;
    }
  }
}

.combat-setting-toggle-row {
  grid-template-columns: 34px minmax(0, 1fr) 46px;
}

.combat-settings-panel {
  gap: 12px;

  > summary.settings-category-heading {
    min-height: 42px;
    border: 1px solid rgba(57, 135, 162, 0.24);
    border-radius: 16px;
    padding: 0 12px;
    background: linear-gradient(125deg, rgba(224, 250, 252, 0.92), rgba(239, 235, 255, 0.88));
    box-shadow: 0 10px 20px rgba(43, 102, 126, 0.1);
  }
}

.settings-category-title {
  display: inline-flex;
  align-items: center;
  gap: 8px;

  i {
    color: #267f9b;
    font-size: 14px;
  }
}

.settings-category-badge {
  border: 1px solid rgba(112, 92, 183, 0.18);
  border-radius: 999px;
  padding: 4px 8px;
  color: var(--sk-violet);
  background: rgba(255, 255, 255, 0.6);
  font-size: 10px !important;
}

.combat-feature-card,
.combat-pool-card {
  border-color: rgba(92, 117, 191, 0.2);
  background: linear-gradient(145deg, rgba(255, 255, 255, 0.94), rgba(241, 248, 255, 0.9));
}

.combat-feature-copy {
  display: grid;
  grid-template-columns: 38px minmax(0, 1fr) auto;
  align-items: center;
  gap: 10px;
}

.combat-feature-icon {
  width: 38px;
  height: 38px;
  border-radius: 13px;
  display: grid;
  place-items: center;
  color: #fff;
  box-shadow: 0 8px 16px rgba(54, 122, 175, 0.2);
}

.trait-icon {
  background: linear-gradient(145deg, #38b4bb, #3d70bb);
}

.duel-note-icon {
  background: linear-gradient(145deg, #2ca9d8, #3d5cc2);
}

.combat-feature-text {
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 3px;

  strong {
    color: #253d54;
    font-size: 14px;
    font-weight: 950;
  }

  small {
    color: #758899;
    font-size: 10px;
    font-weight: 700;
    line-height: 1.35;
  }
}

.combat-switch {
  position: relative;
  display: inline-flex;
  flex: 0 0 auto;
  align-items: center;
  cursor: pointer;

  input {
    position: absolute;
    width: 1px;
    height: 1px;
    opacity: 0;
  }
}

.combat-switch-track {
  width: 48px;
  height: 27px;
  border: 1px solid rgba(110, 128, 145, 0.26);
  border-radius: 999px;
  padding: 3px;
  display: flex;
  align-items: center;
  background: #dbe3e9;
  box-sizing: border-box;
  transition:
    background 0.18s ease,
    border-color 0.18s ease;
}

.combat-switch-thumb {
  width: 19px;
  height: 19px;
  border-radius: 50%;
  background: #fff;
  box-shadow: 0 2px 5px rgba(39, 61, 77, 0.25);
  transition: transform 0.18s ease;
}

.combat-switch input:checked + .combat-switch-track {
  border-color: rgba(37, 142, 164, 0.64);
  background: linear-gradient(110deg, #40c2b7, #3f81c5);

  .combat-switch-thumb {
    transform: translateX(21px);
  }
}

.npc-skill-pool-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 8px;
}

.npc-skill-pool-option {
  --pool-rgb: 73, 140, 168;
  position: relative;
  min-width: 0;
  min-height: 52px;
  border: 1px solid rgba(124, 142, 153, 0.2);
  border-radius: 15px;
  padding: 8px 9px;
  display: flex;
  align-items: center;
  gap: 7px;
  color: #334856;
  background: rgba(255, 255, 255, 0.72);
  box-shadow: 0 5px 12px rgba(69, 93, 112, 0.06);
  cursor: pointer;
  font-size: 12px;
  font-weight: 850;
  box-sizing: border-box;
  transition:
    transform 0.16s ease,
    border-color 0.16s ease,
    background 0.16s ease,
    box-shadow 0.16s ease;

  &:hover {
    transform: translateY(-1px);
    border-color: rgba(var(--pool-rgb), 0.42);
  }

  &.selected {
    border-color: rgba(var(--pool-rgb), 0.62);
    background: rgba(var(--pool-rgb), 0.12);
    box-shadow: 0 8px 16px rgba(var(--pool-rgb), 0.12);
  }

  &.pool-hand {
    --pool-rgb: 38, 162, 181;
  }
  &.pool-oral {
    --pool-rgb: 214, 91, 142;
  }
  &.pool-foot {
    --pool-rgb: 220, 137, 56;
  }
  &.pool-chest {
    --pool-rgb: 194, 76, 126;
  }
  &.pool-ride {
    --pool-rgb: 126, 92, 188;
  }
  &.pool-tool {
    --pool-rgb: 188, 145, 55;
  }
  &.pool-mental {
    --pool-rgb: 72, 104, 184;
  }
}

.skill-pool-checkbox {
  position: absolute;
  width: 1px;
  height: 1px;
  opacity: 0;
}

.npc-skill-pool-mark {
  width: 29px;
  height: 29px;
  flex: 0 0 auto;
  border-radius: 10px;
  display: grid;
  place-items: center;
  color: rgba(var(--pool-rgb), 0.95);
  background: rgba(var(--pool-rgb), 0.13);
  font-size: 13px;
}

.npc-skill-pool-name {
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.npc-skill-pool-check {
  width: 18px;
  height: 18px;
  margin-left: auto;
  border: 1px solid rgba(var(--pool-rgb), 0.26);
  border-radius: 50%;
  display: grid;
  place-items: center;
  color: transparent;
  background: rgba(255, 255, 255, 0.62);
  font-size: 9px;
  transition:
    color 0.16s ease,
    background 0.16s ease;
}

.npc-skill-pool-option.selected .npc-skill-pool-check {
  border-color: rgba(var(--pool-rgb), 0.66);
  color: #fff;
  background: rgba(var(--pool-rgb), 0.9);
}

.settings-help-text {
  margin: 10px 0 0;
  color: #7c8b95;
  font-size: 10px;
  font-weight: 700;

  i {
    color: #6c86a1;
    margin-right: 2px;
  }
}

.settings-toggle {
  justify-self: end;
  width: 46px;
  height: 26px;
  margin: 0;
  accent-color: #2ca4b5;
  cursor: pointer;
}

.settings-helper {
  margin-top: 10px;
  border: 1px solid rgba(124, 142, 153, 0.16);
  border-radius: 12px;
  padding: 9px 10px;
  color: #637684;
  background: rgba(247, 250, 252, 0.74);
  font-size: 12px;
  font-weight: 800;
  line-height: 1.45;

  &.ready {
    border-color: rgba(45, 151, 169, 0.28);
    color: #237484;
    background: rgba(230, 250, 252, 0.72);
  }
}

.settings-changelog {
  margin-top: 14px;
  border-top: 1px solid rgba(133, 154, 164, 0.16);
  padding-top: 12px;

  > summary {
    cursor: pointer;
    list-style: none;

    &::-webkit-details-marker {
      display: none;
    }

  }

}

.settings-changelog-heading {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  margin-bottom: 9px;

  span {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    color: #2d4857;
    font-size: 13px;
    font-weight: 900;
  }

  i {
    color: #2ca4b5;
  }

  small {
    color: #7c8b95;
    font-size: 10px;
    font-weight: 800;
  }
}

.settings-changelog-list {
  max-height: 360px;
  overflow-y: auto;
  padding-right: 4px;

  &::-webkit-scrollbar {
    width: 4px;
  }

  &::-webkit-scrollbar-thumb {
    border-radius: 2px;
    background: rgba(73, 125, 138, 0.3);
  }
}

.settings-changelog-release {
  position: relative;
  margin-left: 5px;
  border-bottom: 1px solid rgba(44, 164, 181, 0.24);
  padding: 0 0 14px 14px;

  &:last-child {
    padding-bottom: 2px;
  }

  &::before {
    position: absolute;
    top: 2px;
    left: -5px;
    width: 8px;
    height: 8px;
    border: 2px solid #fff;
    border-radius: 50%;
    background: #2ca4b5;
    box-shadow: 0 0 0 1px rgba(44, 164, 181, 0.35);
    content: '';
  }
}

.settings-changelog-release-heading {
  display: flex;
  align-items: center;
  gap: 7px;
  margin-bottom: 5px;

  strong {
    color: #1e7c8b;
    font-size: 13px;
    font-weight: 950;
  }

  span {
    border-radius: 999px;
    padding: 2px 6px;
    color: #237484;
    background: rgba(230, 250, 252, 0.9);
    font-size: 10px;
    font-weight: 800;
  }
}

.settings-changelog-release ul {
  display: grid;
  gap: 4px;
  margin: 0;
  padding-left: 16px;
  color: #637684;
  font-size: 11px;
  font-weight: 650;
  line-height: 1.45;
}

.settings-changelog-release li::marker {
  color: #70aab4;
}

.settings-changelog-release p,
.settings-changelog-empty {
  margin: 0;
  color: #7c8b95;
  font-size: 11px;
  font-weight: 650;
  line-height: 1.45;
}

.settings-row-icon {
  width: 30px;
  height: 30px;
  border-radius: 10px;
  display: grid;
  place-items: center;
  color: #fff;
  background: linear-gradient(145deg, #5bb8c2, #397d91);
  box-shadow: 0 8px 16px rgba(43, 120, 140, 0.18);
}

.settings-row-label {
  min-width: 0;
  overflow: hidden;
  color: #263640;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-size: 13px;
  font-weight: 900;
}

.settings-slider-row {
  padding: 6px 0 12px;
  display: flex;
  flex-direction: column;
  gap: 8px;
  color: #42525c;
  font-size: 12px;
  font-weight: 900;

  > span {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 10px;
  }

  strong {
    color: #1e7c8b;
    font-size: 12px;
  }

  input[type='range'] {
    width: 100%;
    min-width: 0;
    height: 24px;
    padding: 0;
    accent-color: #2ca4b5;
  }
}

.wallpaper-file-input {
  display: none;
}

.archive-snapshot-header {
  align-items: center;
}

.archive-snapshot-title-group {
  display: inline-flex;
  align-items: center;
  gap: 7px;
}

.archive-snapshot-badge-icon {
  width: 17px;
  height: 17px;
  color: #248697;
  flex: none;
}

.archive-snapshot-state-pill {
  padding: 2px 8px;
  border-radius: 999px;
  background: rgba(118, 139, 151, 0.12);
  color: #556874;
  font-size: 11px;
  font-weight: 800;

  &.synced {
    background: rgba(44, 164, 181, 0.14);
    color: #1c7887;
  }
}

.archive-snapshot-divider {
  display: block;
  width: 100%;
  height: 10px;
  margin: 4px 0 10px;
  color: #2ca4b5;
}

.archive-snapshot-metrics {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 8px;
}

.archive-snapshot-metric {
  padding: 9px 10px;
  border: 1px solid rgba(118, 139, 151, 0.16);
  border-radius: 12px;
  background: rgba(247, 250, 252, 0.92);
  display: flex;
  flex-direction: column;
  gap: 2px;

  span {
    color: #6b7d88;
    font-size: 11px;
    font-weight: 700;
  }

  strong {
    color: #1e7c8b;
    font-size: 14px;
    font-weight: 900;
    line-height: 1.25;
  }

  small {
    color: #7c8d98;
    font-size: 10px;
    font-weight: 650;
  }
}

.archive-snapshot-meta-bar {
  margin-top: 8px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  flex-wrap: wrap;
  color: #6c7e89;
  font-size: 11px;
  font-weight: 700;
}

.archive-snapshot-mode-bar {
  margin-top: 10px;
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 8px;
}

.archive-mode-option {
  position: relative;
  padding: 8px 10px;
  border: 1px solid rgba(118, 139, 151, 0.2);
  border-radius: 12px;
  background: rgba(247, 250, 252, 0.9);
  display: flex;
  flex-direction: column;
  gap: 2px;
  cursor: pointer;

  input {
    position: absolute;
    opacity: 0;
    pointer-events: none;
  }

  span {
    color: #2c3e48;
    font-size: 12px;
    font-weight: 900;
  }

  small {
    color: #70828d;
    font-size: 10px;
    font-weight: 650;
    line-height: 1.35;
  }

  &.active {
    border-color: rgba(44, 164, 181, 0.52);
    background: rgba(44, 164, 181, 0.09);

    span {
      color: #166f7e;
    }
  }
}

.archive-snapshot-actions {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 8px;
  margin-top: 10px;

  button {
    min-width: 0;
    height: 38px;
    padding: 0 8px;
    border: 1px solid rgba(118, 139, 151, 0.2);
    border-radius: 12px;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 5px;
    color: #42525c;
    background: rgba(247, 250, 252, 0.96);
    cursor: pointer;
    font-size: 12px;
    font-weight: 900;
    white-space: nowrap;

    &:hover {
      background: #fff;
    }

    &:disabled {
      cursor: wait;
      opacity: 0.68;
    }
  }

  .settings-action-primary {
    border-color: rgba(45, 151, 169, 0.36);
    color: #fff;
    background: #278899;

    &:hover {
      background: #2e98ab;
    }
  }
}

.archive-btn-icon {
  width: 14px;
  height: 14px;
  flex: none;
}

.archive-helper-error {
  color: #b43c3c;
  background: rgba(196, 62, 62, 0.09);
}

:global(.theme-midnight .archive-snapshot-metric),
:global(.theme-midnight .archive-mode-option) {
  background: var(--sk-soft);
  border-color: var(--sk-line);
}

:global(.theme-midnight .archive-mode-option.active) {
  border-color: var(--sk-blue);
  background: rgba(77, 178, 255, 0.14);
}

:global(.theme-midnight .archive-snapshot-actions button:not(.settings-action-primary)) {
  background: var(--sk-soft);
  color: var(--sk-ink);
  border-color: var(--sk-line);
}

:global(.theme-midnight .archive-helper-error) {
  color: var(--sk-danger);
  background: rgba(255, 107, 129, 0.14);
}

@media (max-width: 640px) {
  .settings-page {
    padding: 12px 10px 28px;
    gap: 12px;
  }


  .settings-quick-grid {
    gap: 6px;
  }

  .settings-quick-stat {
    gap: 6px;
    padding: 8px 7px;
  }

  .settings-quick-icon {
    width: 25px;
    height: 25px;
  }

  .settings-quick-stat strong {
    font-size: 10px;
  }

  .settings-quick-stat small {
    font-size: 8px;
  }

  .settings-category-heading {
    min-height: 36px;
    padding: 0 9px;
  }

  .settings-section {
    border-radius: 17px;
    padding: 12px;
  }

  .archive-snapshot-actions {
    grid-template-columns: repeat(2, minmax(0, 1fr));

    button:first-child {
      grid-column: 1 / -1;
    }
  }
}
</style>
