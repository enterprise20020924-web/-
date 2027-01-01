# 学园状态与 V2 账本存储

完整协作手册与开发红线见 [存储架构与维护说明](../docs/存储架构与维护说明.md)。

## 存储布局（V2）

1.99 的防篡改账本已从每楼重复保存的 `message.variables._amamiState` 迁出，改为集中在聊天 JSONL 第 0 行的私有元数据 **`SillyTavern.chatMetadata.amami_ledger_v2`**：

```text
chatMetadata.amami_ledger_v2
├─ version: 2
├─ checkpoints   按 `${amami_nid}:${swipeId}` 存 0 楼及每 20 步的完整紧凑快照
├─ entries       按 `${amami_nid}:${swipeId}` 存稀疏差量（无变动楼层 0 字节）
├─ paid          本局已领奖任务键表，长记录在各分支间共用
└─ shittim       第 2 楼助手回复完成后写入 true（同步写入聊天变量 `什亭之匣`）
```

任务键表按首次写入顺序追加。普通进度的 `m.p: 10` 表示前 10 个键；`m.p: [0,8,9,10]` 表示前 8 个键和第 10 个键。删分支时回收无引用项并重排端点。裁掉开头多楼时，第一条保留消息的各候选继承裁切前选中路径的余额、奖励与经验。短记录和旧 V2 的字符串数组仍可直接读取。

银行 `b` 按原顺序保留全部合同。新合同的元组为 `[ID,本金,余额,期数,还款模式,年利率,每期楼数,每年楼数,起始楼,结算楼,应付利息,已付利息]`，还款模式 0 为分期，1 为到期。旧对象、缺条款和带扩展字段的合同按对象读取。

## 模块职责

- `host-context.ts`：获取宿主 `SillyTavern.getContext()`，合并一次同步操作中的聊天和元数据保存。旧写晚于新写完成时，只对仍在使用的聊天补交当前版本。
- `compact.ts`：运行时 `AmamiState` 与存储态 `CompactLedgerPayload` 的双向编解码，以及数组安全的对象差量算法。
- `paid-tasks.ts`：任务键索引、连续区间、旧版已领列表合并和删分支回收。
- `invitation-timeline.ts`：`amami_momotalk_events_v1` 的版本 2 时间线。各楼保留当前邀约，按区间引用完成、回绝、日志和事件 ID 表；手机与正文共用。私聊与群聊仍存 `amami_momotalk_v1`。
- `chat-usage.ts`：手机「设置 → 存档 → 本局占用」按需统计。总量为聊天元数据和逐条消息的 UTF-8 JSON 字节之和，节省量按已领奖任务与邀约记录展开到原结构的差值计算。
- `ledger-store.ts`：时间线解析、稀疏提交、`message.extra.amami_nid` 节点锚点管理、删楼孤儿清理、老存档一次性迁移，以及旧世界书 `什亭之匣` 兼容检测。
- `model.ts`：运行时 `AmamiState` 结构定义与旧根字段迁移。
- `persistence.ts`：正文、手机、战斗、开局和维护脚本的读写接口。手机和初始信用点对齐通过 `captureLatestTarget()` 固定目标，等楼层替换成功并复核回复后再记账。
- `runtime.ts`：通过 `eventMakeFirst` 在 MVU 更新前注入内存账本，通过 `eventMakeLast('mag_before_message_update')` 在银行、资金与经验全部结算完后直接提交稀疏差量到 `chatMetadata.amami_ledger_v2`，不再维护渲染后补写队列。

## 兼容说明

- **上一版 V1.99**：读取旧 V2 账本和邀约 V1 时保留原文。首次实际提交长领奖记录或变更邀约进度时分别收拢数据。带字典、合同元组或邀约版本 2 的新存档需配套本版正文、手机及维护包。
- **老存档**：首次打开带有旧 `message.variables._amamiState`（含旧差量或 `_amamiExperience/_amamiBank/_amamiEconomyDelta`）的聊天时，自动无损迁入 `chatMetadata.amami_ledger_v2` 并清理楼层变量里的重型字段。
- **身份 ID**：统一保存在聊天变量 `性斗学园当前聊天身份` 与 `stat_data.角色基础.身份`，不再写入楼层账本；旧档中的 `_amamiState.identity` 会在迁移时自动补入聊天变量。
- **什亭之匣**：主世界书 uid `0` 仍引用 `getMessageVar('_amamiState.什亭之匣', ...)` 时，只在第 2 楼和最新 2 楼保留 21 字节的 `{ 什亭之匣: true }` 兼容键；世界书改为读取聊天变量 `getvar('什亭之匣')` 后自动彻底清零。

## 复测

仓库根目录执行 `node tools/narrative-v199-bench.mjs --storage`。使用合成聊天，分别输出 JSON 字节数、宿主保存调用数、序列化与查询中位耗时，以及编辑单楼时的变量读取次数。追加 `--long` 复测万次领奖与占用面板的节省量。
