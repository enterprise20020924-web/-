# 正文前端 V1.99

适用于 `src/正文前端V1.99/` 和本版调用的战斗、开局、天赋星盘、学园维护脚本。改共享模块先核对受影响的入口。

## 按改动查阅

下表的章节号分别对应本版[性能规范](docs/V1.99后续开发与性能规范.md)和[存储手册](docs/存储架构与维护说明.md)。只读命中的章节。纯样式改动查性能 §4 和验收，涉及数据读写再查存储。

| 改动 | 查阅与约束 |
| --- | --- |
| 路径、组件名、导出 | 性能 §1，先核对 `tools/build-narrative-*.mjs` 与 `tools/build-cross-distance.mjs` 的入口和替换规则 |
| 首屏、分包 | 性能 §2。首屏禁顶层 `await`、静态引入 `compact-data.ts` 和同步等待 `installExperienceMaintenance()`。子应用、敌方技能库、后续开局表单按需加载。Three.js 共用 r170 |
| 渲染、交互、立绘 | 性能 §3。热路径禁止整表深拷贝，静态表浅响应，高频检索用 Map 或 Set。隐藏时停动画、媒体和轮询。复用 `vector/svg-size-observer.ts` 与 `engine/portrait-switch.ts` |
| 样式、图标、文案 | 性能 §4。玩家界面和维护脚本产物禁用 Emoji，装饰用 SVG。夜间覆盖写在日间规则后，完整选择器用 `:global(.theme-midnight .target)`。小夜月静夜沿用 `llm1/Q版/小夜月静夜.png` |
| 数据、结算、邀约 | 性能 §5。MVU 写盘走串行事务，按字段合并。MomoTalk 单楼完结、四选一、按角色懒加载。存储 §4 查对应行，再按需查 §3.1 分槽、§5.1 至 §5.4 示例、§6 常见错误、§7 诊断、§8 旧存档 |

## 构建与验收

功能开发或重构交付前，按性能 §6.1 查[预览状态](../../.cursor/rules/mcp.mdc)。保留 `5500`、`6621`，等当前构建完成后再从仓库根目录用 Bash 运行以下命令。

```bash
node tools/build-narrative-v199.mjs
```

确认 `dist/正文前端V1.99/index.js` 对应本次源码。产物目录缺失会跳过产物检查。
桌面和移动首屏各 3 个 JS，按 `tools/narrative-v199-guard.test.mjs` 统计本版原始字节，合计分别不超过 510,000 和 465,000。

### 自动化测试

依次执行三组回归。

```bash
STRICT_MOMOTALK_4OPTIONS=1 node --test tools/momotalk-v199.test.mjs \
  tools/narrative-v199-storage.test.mjs tools/narrative-v199-guard.test.mjs
node --test "天赋星盘预览/model.test.mjs" "天赋星盘预览/career-model.test.mjs"
node --test tools/academy-opening-preview/admission-selection.test.mjs
```

各组要求零失败、零跳过，按实际结果报告。增加架构约束或性能预算时，补充 `tools/narrative-v199-guard.test.mjs` 断言。界面、分包和交互变动还须按性能 §6.3 实测本版。
