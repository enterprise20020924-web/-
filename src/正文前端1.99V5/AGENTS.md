# 正文前端 V1.99 目录开发指令

在本目录及关联内嵌子系统（`src/性斗（Battle Fuck）`、`src/性斗学园测试版/开局`、`天赋星盘预览`、`性斗学园/性斗学园脚本`）进行开发前，先查阅完整规范 [V1.99后续开发与性能规范.md](./docs/V1.99后续开发与性能规范.md) 与 [存储架构与维护说明.md](./docs/存储架构与维护说明.md)。

## 强制红线

1. **首屏零阻塞**：禁止在首屏可达模块中使用顶层 `await`；禁止把 `compact-data.ts`、`installExperienceMaintenance()`、大型子 App、敌方完整技能库或开局后续表单重新拉回首屏同步路径；桌面与移动首屏 JS 必须守住 `tools/narrative-v199-guard.test.mjs` 的字节预算。
2. **拒绝冗余防御代码**：热路径禁止滥用 `JSON.parse(JSON.stringify(...))`、`klona`、整表深拷贝和多余兼容封装；只读大表用 `Object.freeze` / `markRaw` / `shallowRef`，高频查找用 `Map` / `Set`。
3. **零空转与共享观察器**：隐藏界面（切走停靠副屏、锁屏、切回正文、关闭地图）必须停掉 rAF、视频与轮询；同类尺寸监听复用 `vector/svg-size-observer.ts`；切立绘统一走 `engine/portrait-switch.ts` 预解码。
4. **UI 零 Emoji 与纯 SVG 美化**：四个前端源码目录（不含 `docs/` 离线工具）及维护脚本产物禁止出现用户可见字面 Emoji；界面装饰统一用 SVG；跨祖先主题选择器必须写成 `:global(.theme-midnight .target)` 完整形式并置于日间规则之后。
5. **固定业务与资源契约**：`小夜月静夜` 保持旧版 `llm1/Q版/小夜月静夜.png`；Three.js 统一共用 `r170` 核心；MVU 写盘走串行事务；MomoTalk 维持单楼完结、四选一回复与按角色分片懒载；修改路径前先核对 `tools/build-narrative-*.mjs` 与 `tools/build-cross-distance.mjs` 的插件匹配规则。
6. **不随意杀在线预览**：若 `5500` / `6621` 实时预览服务在线，保持其运行；多路并发改代码时不得同时执行 `node tools/build-narrative-v199.mjs`。

## 交付前必跑门禁

```powershell
$env:STRICT_MOMOTALK_4OPTIONS='1'
node --test tools/momotalk-v199.test.mjs tools/narrative-v199-storage.test.mjs tools/narrative-v199-guard.test.mjs
node --test "天赋星盘预览/model.test.mjs" "天赋星盘预览/career-model.test.mjs"
node --test tools/academy-opening-preview/admission-selection.test.mjs
```

新增架构不变量或性能红线时，同步补充断言到 `tools/narrative-v199-guard.test.mjs`。
