import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';
import ts from 'typescript';

const root = fileURLToPath(new URL('..', import.meta.url));
const v199Dir = path.join(root, 'src', '正文前端V1.99');
const nodeRequire = createRequire(path.join(root, 'package.json'));

function createTsLoader() {
  const cache = new Map();
  function resolveFile(baseDir, specifier) {
    const raw = path.resolve(baseDir, specifier);
    const candidates = [raw, `${raw}.ts`, `${raw}.js`, path.join(raw, 'index.ts')];
    for (const candidate of candidates) {
      if (fs.existsSync(candidate) && fs.statSync(candidate).isFile()) return candidate;
    }
    throw new Error(`Cannot resolve module "${specifier}" from ${baseDir}`);
  }
  function load(absPath) {
    if (cache.has(absPath)) return cache.get(absPath).exports;
    const mod = { exports: {} };
    cache.set(absPath, mod);
    const source = fs.readFileSync(absPath, 'utf8');
    const compiled = ts.transpileModule(source, {
      fileName: absPath,
      compilerOptions: {
        target: ts.ScriptTarget.ES2022,
        module: ts.ModuleKind.CommonJS,
        esModuleInterop: true,
      },
    }).outputText;
    const fn = vm.runInThisContext(`(function(exports, require, module, __filename, __dirname) {\n${compiled}\n})`, {
      filename: absPath,
    });
    fn(
      mod.exports,
      specifier => {
        if (!specifier.startsWith('.')) {
          return nodeRequire(specifier);
        }
        return load(resolveFile(path.dirname(absPath), specifier));
      },
      mod,
      absPath,
      path.dirname(absPath),
    );
    return mod.exports;
  }
  return relPath => load(path.resolve(v199Dir, relPath));
}

import { summarizeReplyOptionsCatalog } from './extract-momotalk-events.mjs';

const load = createTsLoader();
const hostCtx = load('state/host-context.ts');
const initialAffection = load('progression/initial-affection.ts');
const eventOverridesMod = load('phone/terminal/性斗学园脚本/momotalk/data/event-overrides.ts');
const eventCatalog = load('phone/terminal/性斗学园脚本/momotalk/data/eventCatalog.ts');
const momoStorage = load('phone/terminal/性斗学园脚本/momotalk/store/momoStorage.ts');
const invitationStore = load('phone/terminal/性斗学园脚本/momotalk/store/invitationStore.ts');
const invitationBridge = load('phone/terminal/性斗学园脚本/momotalk/services/invitationBridge.ts');
const pendingInvitation = load('fullscreen/pending-invitation.ts');

function createMockHost(initialChat = []) {
  const chat = initialChat;
  let chatMetadata = { variables: {} };
  let metadataSaves = 0;
  let chatSaves = 0;

  const context = {
    chat,
    get chatMetadata() {
      return chatMetadata;
    },
    getCurrentChatId: () => 'momotalk-test-chat',
    updateChatMetadata(values, reset) {
      chatMetadata = reset ? { ...values } : { ...chatMetadata, ...values };
    },
    async saveMetadata() {
      metadataSaves += 1;
    },
    async saveChat() {
      chatSaves += 1;
    },
  };

  hostCtx.setHostContextOverrideForTests({
    context,
    getVariables: () => chatMetadata.variables,
    insertOrAssignVariables: vars => Object.assign(chatMetadata.variables, vars),
  });

  return {
    chat,
    context,
    getChatMetadata: () => chatMetadata,
    getSaveCounts: () => ({ metadataSaves, chatSaves }),
    cleanup: () => hostCtx.setHostContextOverrideForTests(null),
  };
}

test('初始好感度：女性开局千夏与亚衣高好感、魔装影姬额外预置响木天音20、男性仅千夏高好感', () => {
  const fDefault = initialAffection.getIdentityStartingRelationships({ gender: 'female', archetypeId: 'f_normal' });
  assert.equal(fDefault['白川千夏'].好感度, 70);
  assert.equal(fDefault['上杉亚衣'].好感度, 70);
  assert.equal(fDefault['响木天音'], undefined);

  const fGyaru = initialAffection.getIdentityStartingRelationships({ gender: 'female', archetypeId: 'f_gyaru' });
  assert.equal(fGyaru['白川千夏'].好感度, 75);
  assert.equal(fGyaru['上杉亚衣'].好感度, 70);
  assert.equal(fGyaru['响木天音'], undefined);

  const fMagicGirl = initialAffection.getIdentityStartingRelationships({ gender: 'female', archetypeId: 'f_magic_girl' });
  assert.equal(fMagicGirl['白川千夏'].好感度, 75);
  assert.equal(fMagicGirl['上杉亚衣'].好感度, 65);
  assert.equal(fMagicGirl['响木天音'].好感度, 20);
  assert.equal(fMagicGirl['响木天音'].关系类型, '推荐入学的副会长');

  const mNormal = initialAffection.getIdentityStartingRelationships({ gender: 'male', archetypeId: 'm_normal' });
  assert.equal(mNormal['白川千夏'].好感度, 70);
  assert.equal(mNormal['白川千夏'].支配度, -25);
  assert.equal(mNormal['上杉亚衣'].好感度, 15);
  assert.equal(mNormal['上杉亚衣'].支配度, -5);
  assert.equal(mNormal['响木天音'], undefined);

  const otherStart = initialAffection.getIdentityStartingRelationships({ gender: 'other', archetypeId: 'o_mysterious' });
  assert.equal(otherStart['白川千夏'].好感度, 70);
  assert.equal(otherStart['上杉亚衣'].好感度, 65);
});

test('初见好感度上限：新结识默认封顶10、温柔王子15、魅力200豁免、既有角色不受限', () => {
  const before = {
    角色基础: { 性别: '女', 身份: '普通转学生' },
    基础属性: { _魅力: 30 },
    关系系统: {
      在场人物: ['白川千夏'],
      白川千夏: { 好感度: 70, 支配度: 0, 誓约: '无', 关系类型: '妹妹' },
    },
  };
  const after = {
    角色基础: { 性别: '女', 身份: '普通转学生' },
    基础属性: { _魅力: 30 },
    关系系统: {
      在场人物: ['白川千夏', '九条凛音', '神崎凛'],
      白川千夏: { 好感度: 85, 支配度: 0, 誓约: '无', 关系类型: '妹妹' },
      九条凛音: { 好感度: 50, 支配度: 0, 誓约: '无', 关系类型: '班长' },
      神崎凛: { 好感度: -12, 支配度: 0, 誓约: '无', 关系类型: '敌对' },
    },
  };

  const clamped = initialAffection.capFirstEntryRelationshipAffection(after, before);
  assert.equal(clamped.changed, true);
  assert.equal(clamped.logs.length, 1);
  assert.equal(after.关系系统['九条凛音'].好感度, 10);
  assert.equal(after.关系系统['白川千夏'].好感度, 85);
  assert.equal(after.关系系统['神崎凛'].好感度, -12);

  // 温柔王子放宽到 15
  const warmAfter = {
    角色基础: { 性别: '男', 身份: '温柔王子' },
    基础属性: { _魅力: 40 },
    关系系统: {
      星野光: { 好感度: 45, 支配度: 0, 誓约: '无', 关系类型: '同学' },
    },
  };
  const warmRes = initialAffection.capFirstEntryRelationshipAffection(warmAfter, { 关系系统: {} });
  assert.equal(warmRes.changed, true);
  assert.equal(warmAfter.关系系统['星野光'].好感度, 15);

  // 魅力 200 豁免
  const charmAfter = {
    角色基础: { 性别: '男', 身份: '普通转学生' },
    基础属性: { _魅力: 200 },
    关系系统: {
      星野光: { 好感度: 50, 支配度: 0, 誓约: '无', 关系类型: '同学' },
    },
  };
  const charmRes = initialAffection.capFirstEntryRelationshipAffection(charmAfter, { 关系系统: {} });
  assert.equal(charmRes.changed, false);
  assert.equal(charmRes.logs.length, 0);
  assert.equal(charmAfter.关系系统['星野光'].好感度, 50);
});

test('事件目录解压、手写覆盖合并与清洗质量校验', async () => {
  const catalog = await eventCatalog.loadMomoEventCatalog();
  assert.equal(catalog.length, 325);
  const chars = new Set(catalog.map(e => e.character));
  assert.equal(chars.size, 107);

  // 确认零旧货币残留
  for (const ev of catalog) {
    assert.equal(ev.promptBrief.includes('金币'), false, `${ev.id} promptBrief 残留金币`);
    for (const line of ev.openingMessages) {
      assert.equal(line.includes('金币'), false, `${ev.id} openingMessages 残留金币`);
    }
  }

  // 确认 event-overrides 仅保留节奏/条件/类型覆写，未残留旧临时 openingMessages
  for (const [overrideId, overrideVal] of Object.entries(eventOverridesMod.MOMOTALK_EVENT_OVERRIDES)) {
    assert.equal(
      overrideVal.openingMessages,
      undefined,
      `${overrideId} 不应残留旧临时 openingMessages 覆盖，以免遮蔽主库精修文案`,
    );
  }

  // 覆盖表合并生效（条件与类型覆写生效，主库 openingMessages 保留）
  const chinatsu1 = await eventCatalog.getMomoEventById('白川千夏::ev1');
  assert.equal(chinatsu1.kind, 'rumor');
  assert.equal(chinatsu1.conditions.minDay, 2);
  assert.ok(Array.isArray(chinatsu1.openingMessages) && chinatsu1.openingMessages.length >= 2);

  // 验证 applyMomoEventOverrides 完整保留并支持覆盖 replyOptions
  const sampleOpts = [
    {
      tag: '直球应约',
      text: '我现在就回房间看看怎么回事。',
      intent: 'accept',
      npcReaction: '哼，算你回来得及时。',
      actionText: '立刻动身返回自己的房间查看动静。',
      toneNote: '玩家干脆利落推门回房，直接撞上现场。',
    },
    {
      tag: '嘴硬反击',
      text: '谁翻谁东西还不一定呢，等我回来抓现行。',
      intent: 'accept',
      npcReaction: '你、你少血口喷人！有本事现在就回来！',
      actionText: '带着捉弄笑意快步赶回房间准备抓千夏现行。',
      toneNote: '玩家占嘴上便宜主动出击，千夏开场更为羞恼嘴硬。',
    },
    {
      tag: '假装不知',
      text: '今晚挺困的，我回去倒头就睡，应该没人打扰吧。',
      intent: 'accept',
      npcReaction: '……睡死最好，省得碍事。',
      actionText: '不动声色回到自己房间躺下装睡，暗中留意房门动静。',
      toneNote: '玩家装睡引蛇出洞，强化夜袭开场的试探张力。',
    },
    {
      tag: '借口开溜',
      text: '今晚去训练场加练，晚点再回宿舍。',
      intent: 'decline',
      npcReaction: '切，不回来拉倒，谁稀罕等你！',
    },
  ];
  const mergedKeep = eventCatalog.applyMomoEventOverrides(
    [{ ...chinatsu1, replyOptions: sampleOpts }],
    { '白川千夏::ev1': { conditions: { minDay: 3 } } },
  );
  assert.equal(mergedKeep[0].conditions.minDay, 3);
  assert.equal(mergedKeep[0].replyOptions?.length, 4);
  assert.equal(mergedKeep[0].replyOptions?.[0].tag, '直球应约');

  const customOverrideOpts = sampleOpts.map((o, idx) => (idx === 0 ? { ...o, tag: '热修标签' } : o));
  const mergedReplaced = eventCatalog.applyMomoEventOverrides(
    [{ ...chinatsu1, replyOptions: sampleOpts }],
    { '白川千夏::ev1': { replyOptions: customOverrideOpts } },
  );
  assert.equal(mergedReplaced[0].replyOptions?.[0].tag, '热修标签');

  // 艾琳海德分支与标题前置解析
  const eileen2 = await eventCatalog.getMomoEventById('艾琳海德::ev2');
  const eileen3 = await eventCatalog.getMomoEventById('艾琳海德::ev3');
  const eileen4 = await eventCatalog.getMomoEventById('艾琳海德::ev4');
  assert.deepEqual(
    eileen2.branches.map(b => b.key),
    ['A', 'B'],
  );
  assert.deepEqual(
    eileen3.branches.map(b => b.key),
    ['A', 'B'],
  );
  assert.equal(eileen2.conditions.prereq?.id, '艾琳海德::ev1');
  assert.equal(eileen4.conditions.prereq?.id, '艾琳海德::ev3');
  assert.equal(eileen4.conditions.prereq?.branch, 'A');

  // 菲奥娜与月下香特殊格式解析
  const fiona1 = await eventCatalog.getMomoEventById('菲奥娜::ev1');
  assert.equal(fiona1.conditions.softConditionNote.includes('-事件描述:'), false);
  assert.deepEqual(
    fiona1.branches.map(b => b.key),
    ['A', 'B'],
  );
  const yxx1 = await eventCatalog.getMomoEventById('月下香::ev1');
  const yxx2 = await eventCatalog.getMomoEventById('月下香::ev2');
  assert.equal(yxx1.conditions.gender, 'female');
  assert.equal(yxx2.conditions.gender, 'male');
});

test('零卡顿聊天存储：读写、编辑、删消息、建群与 JSON 备份全程不走网络', async () => {
  const host = createMockHost();
  const originalFetch = globalThis.fetch;
  globalThis.fetch = () => {
    throw new Error('momoChatStore 不应发起任何网络请求');
  };
  try {
    const store = momoStorage.momoChatStore;
    const saved = await store.appendMessages('白川千夏', [
      { id: 'm1', sender: 'user', senderName: '玩家', text: '晚上好', timestamp: 1000 },
      { id: 'm2', sender: 'npc', senderName: '白川千夏', text: '别忘了锁门', timestamp: 2000 },
    ]);
    assert.equal(saved.messages.length, 2);

    const edited = store.editMessageText('白川千夏', 'm1', '晚上好，千夏');
    assert.equal(edited.messages[0].text, '晚上好，千夏');
    assert.equal(store.getThreadSync('白川千夏').messages[0].text, '晚上好，千夏');

    const group = await store.createGroup('S班小队', ['白川千夏', '九条凛音']);
    assert.equal(group.type, 'group');
    assert.deepEqual(group.members, ['白川千夏', '九条凛音']);

    const snapshot = store.exportSnapshotJson();
    await store.deleteMessage('白川千夏', 'm2');
    assert.equal(store.getThreadSync('白川千夏').messages.length, 1);

    const imported = store.importSnapshotJson(snapshot);
    assert.equal(imported.messageCount, 2);
    assert.equal(store.getThreadSync('白川千夏').messages.length, 2);
    assert.ok(host.getChatMetadata()[momoStorage.MOMOTALK_CHAT_METADATA_KEY]);
  } finally {
    globalThis.fetch = originalFetch;
    host.cleanup();
  }
});

test('邀约条件引擎与楼层回退：性别、天数、段位传唤、分支前置、删楼与切 swipe 回退、结案标记检测', async () => {
  const chat = [
    { is_user: false, mes: '开局楼层', swipe_id: 0, swipes: ['开局楼层'], extra: { amami_nid: 'nid_1' } },
  ];
  const host = createMockHost(chat);
  try {
    const catalog = await eventCatalog.loadMomoEventCatalog();
    const store = invitationStore.momoInvitationStore;

    // 1. 第 1 天女性玩家：白川千夏好感 75，因 minDay: 2 仍锁定；男性线事件不可见
    const day1Female = {
      角色基础: { 性别: '女', _段位: 'B' },
      时间系统: { 日期: '2025-03-17', 时段: '晚上', 星期: '星期一' },
      位置系统: { 当前区域: '自己的房间', 当前地点: '自己的房间' },
      关系系统: {
        在场人物: ['白川千夏', '上杉亚衣'],
        白川千夏: { 好感度: 75, 关系类型: '妹妹' },
        上杉亚衣: { 好感度: 70, 关系类型: '青梅竹马' },
      },
    };
    const res1 = store.evaluateCatalog(catalog, day1Female, {
      autoSendInvitation: false,
      relaxTimeLocation: false,
      staggerReplyDisplay: true,
    });
    const chinatsu1Day1 = res1.find(i => i.event.id === '白川千夏::ev1');
    assert.equal(chinatsu1Day1.status, 'locked');
    assert.equal(
      res1.some(i => i.event.id === '上杉亚衣::ev1'),
      false,
      '女性玩家不应看到男性专属事件',
    );
    assert.equal(
      res1.find(i => i.event.id === '艾琳海德::ev1').status,
      'locked',
      'B 段尚未达到艾琳海德 A 段传唤条件',
    );

    // 2. 第 2 天 + A 段：白川千夏::ev1 与未结识的艾琳海德::ev1 均解锁
    const day2RankA = {
      ...day1Female,
      角色基础: { 性别: '女', _段位: 'A' },
      时间系统: { 日期: '2025-03-18', 时段: '晚上', 星期: '星期二' },
    };
    const res2 = store.evaluateCatalog(catalog, day2RankA, {
      autoSendInvitation: false,
      relaxTimeLocation: false,
      staggerReplyDisplay: true,
    });
    assert.equal(res2.find(i => i.event.id === '白川千夏::ev1').status, 'available');
    assert.equal(res2.find(i => i.event.id === '艾琳海德::ev1').status, 'available');

    // 3. 在第 1 楼接受艾琳海德::ev1
    store.startInvitation('艾琳海德::ev1');
    assert.equal(store.getActiveInvitation()?.eventId, '艾琳海德::ev1');

    // 4. 新推进第 2 楼并带有结案标记
    chat.push({
      is_user: false,
      mes: `艾琳海德颔首示意评估结束。\n${invitationStore.MOMOTALK_EVENT_DONE_MARKER}`,
      swipe_id: 0,
      swipes: [
        `艾琳海德颔首示意评估结束。\n${invitationStore.MOMOTALK_EVENT_DONE_MARKER}`,
        '另一条尚未收尾的分支草稿。',
      ],
      extra: { amami_nid: 'nid_2' },
    });
    assert.equal(store.scanLatestAssistantMessageForDoneMarker(), true);
    assert.equal(store.isDoneMarkerDetected(), true);

    // 在第 2 楼完结事件
    store.completeInvitation('艾琳海德::ev1');
    assert.equal(store.getActiveInvitation(), null);
    assert.ok(store.readActiveSnapshot().completed['艾琳海德::ev1']);

    // 5. 切到第 2 楼的 swipe 1：进度自动回退到第 1 楼（重新变回进行中，且未检测到结案标记）
    chat[1].swipe_id = 1;
    assert.equal(store.scanLatestAssistantMessageForDoneMarker(), false);
    assert.equal(store.getActiveInvitation()?.eventId, '艾琳海德::ev1');
    assert.equal(store.readActiveSnapshot().completed['艾琳海德::ev1'], undefined);

    // 6. 切回 swipe 0 又恢复完结，删掉第 2 楼后再次回退到第 1 楼状态
    chat[1].swipe_id = 0;
    assert.ok(store.readActiveSnapshot().completed['艾琳海德::ev1']);
    chat.pop();
    assert.equal(store.getActiveInvitation()?.eventId, '艾琳海德::ev1');
    assert.equal(store.readActiveSnapshot().completed['艾琳海德::ev1'], undefined);

    // 7. 分支前置校验：完成 艾琳海德::ev3 分支 B 不解锁 ev4；分支 A + 好感 90 + S 段解锁 ev4
    const sRankState = {
      ...day2RankA,
      角色基础: { 性别: '女', _段位: 'S' },
      关系系统: {
        ...day2RankA.关系系统,
        艾琳海德: { 好感度: 95, 关系类型: '秩序的协力者' },
      },
    };
    store.completeInvitation('艾琳海德::ev3', 'B');
    const resBranchB = store.evaluateCatalog(catalog, sRankState);
    assert.equal(resBranchB.find(i => i.event.id === '艾琳海德::ev4').status, 'locked');

    store.completeInvitation('艾琳海德::ev3', 'A');
    const resBranchA = store.evaluateCatalog(catalog, sRankState);
    assert.equal(resBranchA.find(i => i.event.id === '艾琳海德::ev4').status, 'available');
  } finally {
    host.cleanup();
  }
});

test('四选一回复桥接与楼层回退：定制 actionText 写入、selectedReply 随删楼/切 swipe 回退及正文开场姿态注入', async () => {
  const chat = [
    { is_user: false, mes: '第1楼剧情', swipe_id: 0, swipes: ['第1楼剧情'], extra: { amami_nid: 'nid_r1' } },
  ];
  const host = createMockHost(chat);
  const originalWindow = globalThis.window;
  let fakeInputValue = '';
  let inputDispatchedCount = 0;
  const fakeTextarea = {
    get value() {
      return fakeInputValue;
    },
    set value(v) {
      fakeInputValue = v;
    },
    dispatchEvent() {
      inputDispatchedCount += 1;
      return true;
    },
    focus() {},
  };
  globalThis.window = {
    document: {
      querySelector(sel) {
        if (sel.includes('send_textarea')) return fakeTextarea;
        return null;
      },
    },
    dispatchEvent() {
      return true;
    },
  };

  try {
    await eventCatalog.loadMomoEventCatalog();
    const eileen1 = await eventCatalog.getMomoEventById('艾琳海德::ev1');
    const store = invitationStore.momoInvitationStore;

    // 1. 第 1 楼选择「锋芒直面」态度赴约：写入定制 actionText，记录 selectedReply，拼接开场姿态提示
    const optFloor1 = {
      tag: '锋芒直面',
      text: '既然会长点名要见，我现在就上权力之塔顶层领教。',
      intent: 'accept',
      npcReaction: '很好，准时推门进来，别让茶凉了。',
      actionText: '在手机上不卑不亢地应下传唤，独自乘电梯登上权力之塔顶层推开会长室大门。',
      toneNote: '玩家带着不服输的锐气登门，艾琳开场以高位审视试探其成色。',
    };

    const dispatchRes = invitationBridge.acceptInvitationAndDispatch(eileen1, {
      autoSend: false,
      replyOption: optFloor1,
    });
    assert.equal(dispatchRes.dispatched, true);
    assert.equal(dispatchRes.autoSent, false);
    assert.equal(fakeInputValue, optFloor1.actionText);
    assert.ok(inputDispatchedCount >= 1);

    assert.deepEqual(store.getActiveInvitation()?.selectedReply, {
      tag: optFloor1.tag,
      text: optFloor1.text,
      toneNote: optFloor1.toneNote,
      npcReaction: optFloor1.npcReaction,
    });

    const injection1 = await invitationBridge.buildActiveInvitationPromptInjection();
    const coreBrief = eileen1.promptBrief.split('事件真正收尾后')[0].trim();
    assert.ok(injection1.includes(coreBrief));
    assert.equal(injection1.includes('MOMOTALK_EVENT_DONE'), false, '单楼注入应剥离旧结案标记指令');
    assert.ok(injection1.includes('【单楼展开节奏】'));
    assert.ok(injection1.includes('【玩家赴约回应与开场姿态】'));
    assert.ok(injection1.includes('[锋芒直面]'));
    assert.ok(injection1.includes(optFloor1.text));
    assert.ok(injection1.includes(optFloor1.toneNote));
    assert.equal(injection1.includes('——'), false, '注入提示词不得包含破折号');

    // 2. 推进到第 2 楼 swipe 0，换选另一套态度（模拟在中途楼层改选或重开）
    chat.push({
      is_user: false,
      mes: '第2楼分支0',
      swipe_id: 0,
      swipes: ['第2楼分支0', '第2楼分支1'],
      extra: { amami_nid: 'nid_r2' },
    });
    const optFloor2 = {
      tag: '恭敬试探',
      text: '收到通知了，学生会长，我整理好着装马上过去汇报。',
      intent: 'accept',
      npcReaction: '嗯，进门前记得先敲三下。',
      actionText: '整理好制服领口，按规矩敲响权力之塔顶层会长办公室的门。',
      toneNote: '玩家表面守礼克制，开场突出仪式感与上下级张力。',
    };
    invitationBridge.acceptInvitationAndDispatch(eileen1, { autoSend: false, replyOption: optFloor2 });
    assert.equal(store.getActiveInvitation()?.selectedReply?.tag, '恭敬试探');

    // 3. 切换到第 2 楼 swipe 1：自动回退到第 1 楼的「锋芒直面」态度
    chat[1].swipe_id = 1;
    assert.equal(store.getActiveInvitation()?.selectedReply?.tag, '锋芒直面');
    const injectionSwipe1 = await invitationBridge.buildActiveInvitationPromptInjection();
    assert.ok(injectionSwipe1.includes('[锋芒直面]'));
    assert.equal(injectionSwipe1.includes('[恭敬试探]'), false);

    // 4. 切回 swipe 0 恢复「恭敬试探」，随后删掉第 2 楼再次精准回退到「锋芒直面」
    chat[1].swipe_id = 0;
    assert.equal(store.getActiveInvitation()?.selectedReply?.tag, '恭敬试探');
    chat.pop();
    assert.equal(store.getActiveInvitation()?.selectedReply?.tag, '锋芒直面');
  } finally {
    globalThis.window = originalWindow;
    host.cleanup();
  }
});

test('连续事件线顺序解锁、结案留档与直接回绝前置整线关闭及楼层回退', async () => {
  const chat = [
    { is_user: false, mes: '开局楼层', swipe_id: 0, swipes: ['开局楼层'], extra: { amami_nid: 'nid_seq1' } },
  ];
  const host = createMockHost(chat);
  try {
    const catalog = await eventCatalog.loadMomoEventCatalog();
    const store = invitationStore.momoInvitationStore;

    const richState = {
      角色基础: { 性别: '女', _段位: 'S' },
      时间系统: { 日期: '2025-03-25', 时间: '22:30', 星期: '星期日' },
      位置系统: { 地点名称: '副会长室' },
      关系系统: {
        在场人物: ['响木天音', '艾琳海德'],
        响木天音: { 好感度: 95, 关系类型: '前辈' },
        艾琳海德: { 好感度: 95, 关系类型: '秩序的协力者' },
      },
    };
    const prefs = { autoSendInvitation: false, relaxTimeLocation: true, staggerReplyDisplay: true };

    // 1. 顺序解锁：响木天音即使好感 95，在完成 ev1 之前也只会解锁 ev1，ev2/ev3/ev4 均锁定
    const step1 = store.evaluateCatalog(catalog, richState, prefs);
    assert.equal(step1.find(i => i.event.id === '响木天音::ev1')?.status, 'available');
    assert.equal(step1.find(i => i.event.id === '响木天音::ev2')?.status, 'locked');
    assert.equal(step1.find(i => i.event.id === '响木天音::ev3')?.status, 'locked');
    assert.equal(step1.find(i => i.event.id === '响木天音::ev4')?.status, 'locked');
    assert.ok(
      step1.find(i => i.event.id === '响木天音::ev2')?.unmetReasons.some(r => r.includes('需先完成上一事件')),
    );

    // 2. 接约并结案 ev1：selectedReply（含 npcReaction）自动留档，随后自动触发 ev2，ev3 仍锁定
    const tianyin1 = catalog.find(e => e.id === '响木天音::ev1');
    const acceptOpt = tianyin1.replyOptions.find(o => o.intent === 'accept');
    store.startInvitation(
      tianyin1.id,
      { tag: acceptOpt.tag, text: acceptOpt.text, npcReaction: acceptOpt.npcReaction },
      { character: tianyin1.character, seq: tianyin1.seq, title: tianyin1.title },
    );
    store.completeInvitation(tianyin1.id, undefined, {
      character: tianyin1.character,
      seq: tianyin1.seq,
      title: tianyin1.title,
    });

    const step2 = store.evaluateCatalog(catalog, richState, prefs);
    const doneEv1 = step2.find(i => i.event.id === '响木天音::ev1');
    assert.equal(doneEv1?.status, 'completed');
    assert.equal(doneEv1?.selectedReply?.tag, acceptOpt.tag);
    assert.equal(doneEv1?.selectedReply?.npcReaction, acceptOpt.npcReaction);
    assert.equal(step2.find(i => i.event.id === '响木天音::ev2')?.status, 'available');
    assert.equal(step2.find(i => i.event.id === '响木天音::ev3')?.status, 'locked');

    // 3. 在第 2 楼直接回绝艾琳海德::ev1：ev1 标记 rejected，ev2/ev3/ev4 整线永久 closed，日志同步留档
    chat.push({
      is_user: false,
      mes: '第2楼剧情',
      swipe_id: 0,
      swipes: ['第2楼剧情', '第2楼分支'],
      extra: { amami_nid: 'nid_seq2' },
    });
    const eileen1 = catalog.find(e => e.id === '艾琳海德::ev1');
    const declineOpt = eileen1.replyOptions.find(o => o.intent === 'decline');
    invitationBridge.rejectInvitationAndCloseChain(eileen1, declineOpt, 3);

    const step3 = store.evaluateCatalog(catalog, richState, prefs);
    assert.equal(step3.find(i => i.event.id === '艾琳海德::ev1')?.status, 'rejected');
    assert.equal(step3.find(i => i.event.id === '艾琳海德::ev1')?.selectedReply?.tag, declineOpt.tag);
    assert.equal(step3.find(i => i.event.id === '艾琳海德::ev2')?.status, 'closed');
    assert.equal(step3.find(i => i.event.id === '艾琳海德::ev3')?.status, 'closed');
    assert.equal(step3.find(i => i.event.id === '艾琳海德::ev4')?.status, 'closed');
    assert.equal(step3.find(i => i.event.id === '艾琳海德::ev2')?.closedBy?.eventId, '艾琳海德::ev1');

    const hist = store.getEventHistory();
    assert.ok(hist.some(h => h.action === 'completed' && h.eventId === '响木天音::ev1'));
    const rejLog = hist.find(h => h.action === 'rejected' && h.eventId === '艾琳海德::ev1');
    assert.ok(rejLog);
    assert.equal(rejLog.closedCount, 3);

    // 4. 删楼回退到第 1 楼：艾琳海德的回绝记录自动撤回，ev1 恢复待赴约，后续解除关闭
    chat.pop();
    const step4 = store.evaluateCatalog(catalog, richState, prefs);
    assert.equal(step4.find(i => i.event.id === '艾琳海德::ev1')?.status, 'available');
    assert.equal(step4.find(i => i.event.id === '艾琳海德::ev2')?.status, 'locked');
    assert.equal(store.getEventHistory().some(h => h.action === 'rejected' && h.eventId === '艾琳海德::ev1'), false);
  } finally {
    host.cleanup();
  }
});

test('单楼自动完结、swipe 重 roll 续注、防重复标头与前序事件摘要注入及时间线备份恢复', async () => {
  const chat = [
    { is_user: false, mes: '开局第1楼', swipe_id: 0, swipes: ['开局第1楼'], extra: { amami_nid: 'nid_one1' } },
  ];
  const host = createMockHost(chat);
  try {
    const catalog = await eventCatalog.loadMomoEventCatalog();
    const store = invitationStore.momoInvitationStore;
    const eileen1 = catalog.find(e => e.id === '艾琳海德::ev1');
    const eileen2 = catalog.find(e => e.id === '艾琳海德::ev2');
    const opt1 = eileen1.replyOptions.find(o => o.intent === 'accept');

    // 1. 第 1 楼挂载待发邀约：尚未发新楼时不会提前完结，注入块带标准去重标头
    store.startInvitation(
      eileen1.id,
      { tag: opt1.tag, text: opt1.text, npcReaction: opt1.npcReaction },
      { character: eileen1.character, seq: eileen1.seq, title: eileen1.title },
    );
    assert.equal(invitationBridge.settleActiveInvitationAfterFloorRender().completed, false);
    const inj1 = await invitationBridge.buildActiveInvitationPromptInjection();
    assert.ok(inj1.startsWith(invitationBridge.MOMOTALK_INVITATION_INJECTION_HEADER));

    // 2. 玩家发送第 2 楼、AI 生成第 3 楼（不含任何隐藏标记）：单楼自动完结，下一楼注入即刻清零
    chat.push({ is_user: true, mes: opt1.actionText, extra: { amami_nid: 'nid_one2' } });
    chat.push({
      is_user: false,
      mes: '艾琳海德在办公室看完了你的档案。',
      swipe_id: 0,
      swipes: ['艾琳海德在办公室看完了你的档案。', `另一条分支收束。\n<!--MOMOTALK_EVENT_DONE:A-->`],
      extra: { amami_nid: 'nid_one3' },
    });
    const settle0 = invitationBridge.settleActiveInvitationAfterFloorRender();
    assert.equal(settle0.completed, true);
    assert.equal(settle0.eventId, eileen1.id);
    assert.equal(store.getActiveInvitation(), null);
    assert.equal(await invitationBridge.buildActiveInvitationPromptInjection(), '');
    assert.equal(store.readActiveSnapshot().completed[eileen1.id]?.selectedReply?.tag, opt1.tag);

    // 3. 对第 3 楼切 swipe 1 重 roll：自动回退到待发态继续为新 swipe 注入，渲染完后自动记下分支 A
    chat[2].swipe_id = 1;
    assert.equal(store.getActiveInvitation()?.eventId, eileen1.id);
    const injSwipe1 = await invitationBridge.buildActiveInvitationPromptInjection();
    assert.ok(injSwipe1.startsWith(invitationBridge.MOMOTALK_INVITATION_INJECTION_HEADER));
    const settle1 = invitationBridge.settleActiveInvitationAfterFloorRender();
    assert.equal(settle1.completed, true);
    assert.equal(settle1.branch, 'A');
    assert.equal(store.readActiveSnapshot().completed[eileen1.id]?.branch, 'A');

    // 4. 开启 EP.2 时，提示词自动携带 EP.1 的前序已完成摘要
    const opt2 = eileen2.replyOptions.find(o => o.intent === 'accept');
    store.startInvitation(
      eileen2.id,
      { tag: opt2.tag, text: opt2.text },
      { character: eileen2.character, seq: eileen2.seq, title: eileen2.title },
    );
    const inj2 = await invitationBridge.buildActiveInvitationPromptInjection();
    assert.ok(inj2.includes('【该角色前序事件记录】'));
    assert.ok(inj2.includes('EP.1「会长的传唤」已完成'));

    // 5. 导出并恢复时间线备份
    const exported = store.exportTimeline();
    store.cancelActiveInvitation();
    assert.equal(store.getActiveInvitation(), null);
    store.importTimeline(exported);
    assert.equal(store.getActiveInvitation()?.eventId, eileen2.id);
  } finally {
    host.cleanup();
  }
});

test('API 报错防误结算、分支跳过不死锁、日常私聊记忆联动与正文待触发提示条撤回', async () => {
  const chat = [
    { is_user: false, mes: '开局第1楼', swipe_id: 0, swipes: ['开局第1楼'], extra: { amami_nid: 'nid_guard1' } },
  ];
  const host = createMockHost(chat);
  let clearedExtensionPrompt = false;
  host.context.extensionPrompts = {
    fatria_backstreet_main_bridge: { value: '【当前 MomoTalk 邀约剧本】\n临时内容' },
  };
  host.context.setExtensionPrompt = (key, content) => {
    if (key === 'fatria_backstreet_main_bridge' && content === '') clearedExtensionPrompt = true;
  };
  try {
    const catalog = await eventCatalog.loadMomoEventCatalog();
    const store = invitationStore.momoInvitationStore;
    const eileen1 = catalog.find(e => e.id === '艾琳海德::ev1');
    const opt1 = eileen1.replyOptions.find(o => o.intent === 'accept');

    // 1. 挂载待发邀约后，验证 pending-invitation 零依赖读取器拿到完整角色/阶段/标题/态度
    store.startInvitation(
      eileen1.id,
      { tag: opt1.tag, text: opt1.text },
      { character: eileen1.character, seq: eileen1.seq, title: eileen1.title },
    );
    const chipSummary = pendingInvitation.readPendingInvitationFromHost();
    assert.deepEqual(chipSummary, {
      eventId: eileen1.id,
      character: eileen1.character,
      seq: eileen1.seq,
      title: eileen1.title,
      replyTag: opt1.tag,
    });

    // 2. 遇到 429 API 报错或空回复时，绝对不能误结算吃掉待发邀约
    chat.push({ is_user: true, mes: opt1.actionText, extra: { amami_nid: 'nid_guard2' } });
    chat.push({
      is_user: false,
      mes: '[API 错误] Custom OpenAI endpoint failed with status 429: rate limit exceeded',
      swipe_id: 0,
      swipes: [
        '[API 错误] Custom OpenAI endpoint failed with status 429: rate limit exceeded',
        '   ',
        '艾琳海德合上文件夹，抬眼审视推门而入的你。',
      ],
      extra: { amami_nid: 'nid_guard3' },
    });
    assert.equal(invitationBridge.settleActiveInvitationAfterFloorRender().completed, false);
    assert.equal(store.getActiveInvitation()?.eventId, eileen1.id);

    // 切到空回复 swipe 1，依然不误结算
    chat[2].swipe_id = 1;
    assert.equal(invitationBridge.settleActiveInvitationAfterFloorRender().completed, false);
    assert.equal(store.getActiveInvitation()?.eventId, eileen1.id);

    // 切到正常正文 swipe 2，正常单楼完结，并可被日常私聊记忆函数读取
    chat[2].swipe_id = 2;
    const settled = invitationBridge.settleActiveInvitationAfterFloorRender();
    assert.equal(settled.completed, true);
    assert.equal(pendingInvitation.readPendingInvitationFromHost(), null);
    const eileenMem = await invitationBridge.buildPrivateChatEventMemoryBlock('艾琳海德');
    assert.ok(eileenMem.includes('EP.1「会长的传唤」已完成'));
    assert.ok(eileenMem.includes(`[${opt1.tag}]`));

    // 3. 分支跳过不死锁：风::ev1 选分支 B 后，ev2/ev3（依赖 A 分支链）保持锁定，无依赖的 ev4 正常解锁
    const feng1 = catalog.find(e => e.id === '风::ev1');
    store.completeInvitation(feng1.id, 'B', { character: feng1.character, seq: feng1.seq, title: feng1.title });
    const ling1 = catalog.find(e => e.id === '橘美玲::ev1');
    store.completeInvitation(ling1.id, 'B', { character: ling1.character, seq: ling1.seq, title: ling1.title });
    const ayi1 = catalog.find(e => e.id === '上杉亚衣::ev1');
    store.completeInvitation(ayi1.id, 'A', { character: ayi1.character, seq: ayi1.seq, title: ayi1.title });

    const branchState = {
      角色基础: { 性别: '女', _段位: 'S' },
      时间系统: { 日期: '2025-03-25', 时间: '16:00', 星期: '星期日' },
      位置系统: { 地点名称: '林荫道' },
      关系系统: {
        在场人物: ['风', '橘美玲', '上杉亚衣'],
        风: { 好感度: 80, 关系类型: '学妹' },
        橘美玲: { 好感度: 80, 关系类型: '朋友' },
        上杉亚衣: { 好感度: 80, 关系类型: '同学' },
      },
    };
    const prefs = { autoSendInvitation: false, relaxTimeLocation: true, staggerReplyDisplay: true };
    const evaluated = store.evaluateCatalog(catalog, branchState, prefs);
    assert.equal(evaluated.find(i => i.event.id === '风::ev2')?.status, 'locked');
    assert.equal(evaluated.find(i => i.event.id === '风::ev3')?.status, 'locked');
    assert.equal(evaluated.find(i => i.event.id === '风::ev4')?.status, 'available');
    assert.equal(evaluated.find(i => i.event.id === '橘美玲::ev2')?.status, 'locked');
    assert.equal(evaluated.find(i => i.event.id === '橘美玲::ev3')?.status, 'locked');
    assert.equal(evaluated.find(i => i.event.id === '橘美玲::ev4')?.status, 'available');
    // 上杉亚衣 ev1/ev2 为男性线，女性开局自动过滤掉男性线并直接解锁 ev3
    assert.equal(evaluated.find(i => i.event.id === '上杉亚衣::ev2'), undefined);
    assert.equal(evaluated.find(i => i.event.id === '上杉亚衣::ev3')?.status, 'available');

    // 全量 325 条事件经过单楼节奏格式化后，均剥离旧隐藏标记指令并追加【单楼展开节奏】
    for (const ev of catalog) {
      const formatted = invitationBridge.formatPromptBriefWithSelectedReply(ev.promptBrief);
      assert.equal(formatted.includes('MOMOTALK_EVENT_DONE'), false, `${ev.id} 仍残留 MOMOTALK_EVENT_DONE`);
      assert.equal(formatted.includes('附上一行隐藏标记'), false, `${ev.id} 仍残留旧隐藏标记指令`);
      assert.ok(formatted.includes('【单楼展开节奏】'), `${ev.id} 缺少单楼展开节奏说明`);
    }

    // 4. 直接回绝记录也能同步给日常私聊记忆
    const ayi3 = catalog.find(e => e.id === '上杉亚衣::ev3');
    const ayiDecline = ayi3.replyOptions.find(o => o.intent === 'decline');
    invitationBridge.rejectInvitationAndCloseChain(ayi3, ayiDecline, 1);
    const ayiMem = await invitationBridge.buildPrivateChatEventMemoryBlock('上杉亚衣');
    assert.ok(ayiMem.includes('EP.3「更衣室的秘密」已被玩家直接回绝'));
    assert.ok(ayiMem.includes('后续专属邀约线已关闭'));

    // 5. 正文输入框提示条一键撤回：清除 active、写入 cancelled 日志并清理残留扩展提示词
    const eileen2 = catalog.find(e => e.id === '艾琳海德::ev2');
    store.startInvitation(eileen2.id, undefined, {
      character: eileen2.character,
      seq: eileen2.seq,
      title: eileen2.title,
    });
    assert.equal(pendingInvitation.readPendingInvitationFromHost()?.eventId, eileen2.id);
    assert.equal(pendingInvitation.cancelPendingInvitationFromHost(), true);
    assert.equal(pendingInvitation.readPendingInvitationFromHost(), null);
    assert.equal(store.getActiveInvitation(), null);
    assert.equal(clearedExtensionPrompt, true);
    assert.ok(store.getEventHistory().some(h => h.action === 'cancelled' && h.eventId === eileen2.id));
  } finally {
    host.cleanup();
  }
});

test('全量 325 条事件四选一 replyOptions 与红线质检（合入分片或开启 STRICT_MOMOTALK_4OPTIONS=1 时强制全量校验）', async t => {
  const catalog = await eventCatalog.loadMomoEventCatalog();
  assert.equal(catalog.length, 325);

  const summary = summarizeReplyOptionsCatalog(catalog);
  // 任何已配置 replyOptions 的事件都必须立即满足 4 选 1（>=1 accept, >=1 decline）与红线约束
  assert.equal(
    summary.invalidEvents.length,
    0,
    `存在不符合四选一契约（4 选项且 >=1 accept + >=1 decline）的事件：${JSON.stringify(summary.invalidEvents.slice(0, 5))}`,
  );
  for (const ev of catalog) {
    if (!Array.isArray(ev.replyOptions)) continue;
    for (const opt of ev.replyOptions) {
      for (const seg of [opt.tag, opt.text, opt.npcReaction || '', opt.actionText || '', opt.toneNote || '']) {
        assert.equal(seg.includes('——'), false, `${ev.id} replyOptions 残留禁用破折号: ${seg.slice(0, 40)}`);
        assert.equal(seg.includes('金币'), false, `${ev.id} replyOptions 残留旧货币金币: ${seg.slice(0, 40)}`);
        assert.equal(/不是.{1,30}而是|并非.{1,30}而是/.test(seg), false, `${ev.id} replyOptions 残留禁用句式: ${seg.slice(0, 40)}`);
      }
    }
  }

  const enforceFull325 = process.env.STRICT_MOMOTALK_4OPTIONS === '1' || summary.withReplyOptionsCount >= 50;

  if (!enforceFull325) {
    t.diagnostic(
      `当前已配置 replyOptions 事件数=${summary.withReplyOptionsCount}/325；合入全量分片或设置 STRICT_MOMOTALK_4OPTIONS=1 后强制校验全部 325 条。`,
    );
    return;
  }

  assert.equal(
    summary.withReplyOptionsCount,
    325,
    `应有全部 325 条事件具备 replyOptions，当前仅 ${summary.withReplyOptionsCount} 条`,
  );
  assert.equal(
    summary.invalidEvents.length,
    0,
    `存在不符合四选一契约（4 选项且 >=1 accept + >=1 decline）的事件：${JSON.stringify(summary.invalidEvents.slice(0, 5))}`,
  );

  for (const ev of catalog) {
    assert.equal(ev.replyOptions?.length, 4, `${ev.id} 必须恰好有 4 条 replyOptions`);
    const acceptCount = ev.replyOptions.filter(o => o.intent === 'accept').length;
    const declineCount = ev.replyOptions.filter(o => o.intent === 'decline').length;
    assert.ok(acceptCount >= 1, `${ev.id} 至少需要 1 条 accept 选项`);
    assert.ok(declineCount >= 1, `${ev.id} 至少需要 1 条 decline 选项`);

    assert.ok(
      ev.promptBrief.includes(invitationStore.MOMOTALK_EVENT_DONE_MARKER),
      `${ev.id} promptBrief 缺少隐藏结案标记`,
    );

    const textBuckets = [
      ev.title,
      ev.actionText,
      ev.promptBrief,
      ...ev.openingMessages,
      ...ev.branches.flatMap(b => [b.label, b.summary]),
      ...ev.replyOptions.flatMap(o => [o.tag, o.text, o.npcReaction || '', o.actionText || '', o.toneNote || '']),
    ];
    for (const seg of textBuckets) {
      assert.equal(seg.includes('——'), false, `${ev.id} 残留禁用破折号: ${seg.slice(0, 40)}`);
      assert.equal(seg.includes('金币'), false, `${ev.id} 残留旧货币金币: ${seg.slice(0, 40)}`);
      assert.equal(/不是.{1,30}而是|并非.{1,30}而是/.test(seg), false, `${ev.id} 残留禁用句式: ${seg.slice(0, 40)}`);
    }
  }
});
