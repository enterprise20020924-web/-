# 学园状态与 V2 账本存储

完整协作手册与开发红线见 [存储架构与维护说明](../docs/存储架构与维护说明.md)。

## 存储布局（V2）

1.99 的防篡改账本已从每楼重复保存的 `message.variables._amamiState` 迁出，改为集中在聊天 JSONL 第 0 行的私有元数据 **`SillyTavern.chatMetadata.amami_ledger_v2`**：

```text
chatMetadata.amami_ledger_v2
├─ version: 2
├─ checkpoints   按 `${amami_nid}:${swipeId}` 存 0 楼及每 20 步的完整紧凑快照
├─ entries       按 `${amami_nid}:${swipeId}` 存稀疏差量（无变动楼层 0 字节）
└─ shittim       第 2 楼助手回复完成后写入 true（同步写入聊天变量 `什亭之匣`）
```

每个紧凑快照只保留必要数据，去掉未消费的 `attributeGrowth.baseline`、可现算的 `money.totalIncome/totalEarned/totalSpent`、以及已迁到聊天变量的 `identity`；已发奖任务收束为纯 key 列表，长中文属性路径改为短键（`sta/lus/cha/luk/eva/crt`）。

## 模块职责

- `host-context.ts`：跨 iframe 安全获取宿主 `SillyTavern.getContext()`、防抖保存 `chatMetadata` 与 `chat`，避免 TT 环境下 `window.chat_metadata` 不可用及跨窗口对象不一致。
- `compact.ts`：运行时 `AmamiState` 与存储态 `CompactLedgerPayload` 的双向编解码，以及数组安全的对象差量算法。
- `ledger-store.ts`：时间线解析、稀疏提交、`message.extra.amami_nid` 节点锚点管理、删楼孤儿清理、老存档一次性迁移，以及旧世界书 `什亭之匣` 兼容检测。
- `model.ts`：运行时 `AmamiState` 结构定义与旧根字段迁移。
- `persistence.ts`：对外兼容接口（`hydrateAmamiState`、`hydrateMessageAmamiState`、`inheritAmamiState`、`commitAmamiStateForMessage`），被正文、手机、战斗、开局和维护脚本共用。
- `runtime.ts`：通过 `eventMakeFirst` 在 MVU 更新前注入内存账本，通过 `eventMakeLast('mag_before_message_update')` 在银行、资金与经验全部结算完后直接提交稀疏差量到 `chatMetadata.amami_ledger_v2`，不再维护渲染后补写队列。

## 兼容说明

- **老存档**：首次打开带有旧 `message.variables._amamiState`（含旧差量或 `_amamiExperience/_amamiBank/_amamiEconomyDelta`）的聊天时，自动无损迁入 `chatMetadata.amami_ledger_v2` 并清理楼层变量里的重型字段。
- **身份 ID**：统一保存在聊天变量 `性斗学园当前聊天身份` 与 `stat_data.角色基础.身份`，不再写入楼层账本；旧档中的 `_amamiState.identity` 会在迁移时自动补入聊天变量。
- **什亭之匣**：主世界书 uid `0` 仍引用 `getMessageVar('_amamiState.什亭之匣', ...)` 时，只在第 2 楼和最新 2 楼保留 17 字节的 `{ 什亭之匣: true }` 兼容键；世界书改为读取聊天变量 `getvar('什亭之匣')` 后自动彻底清零。
