# 开局前端 · 入学登记终端（深蓝锐角斜切视觉规范）

2026-12-10 更新。本目录的开局前端采用深蓝锐角斜切平面构成体系，旧的补丁式主题（`AdmissionTabletShell` / `AdmissionReload*` / `admission-*.scss`）已不再被 `opening-page.ts` 引用。

## 结构

- `AdmissionApp.vue`：壳层。挂 `useAdmissionFlow({ archiveTheme: () => true })`，负责顶栏、刻度遥测标尺、步骤舞台、右侧学籍卡、底部操作条、弹窗、首屏冷启动斜切装甲快门与视口锚定跨步斜切转场。
- `admission/tokens.scss`：设计令牌、切角面板硬投影、统一步骤章节头（`.am-stage-head`）与基础部件。
- `admission/AdmissionHeader.vue`：顶栏，按实际步骤 ID 激活的步骤导航与档案完整度刻度表盘。
- `admission/AdmissionWelcomeStep.vue`：第 1 步，填报须知与等高双栏系统状态磁贴。
- `admission/AdmissionSealArt.vue`：欢迎页主视觉「天海校徽斜切棱镜终端」（全零圆角多边形装甲板 + 刻度环 + 双层错位校徽）。
- `admission/AdmissionIdentityDeck.vue`：全屏身份选择舞台，支持预设角色 CG、纯校园身份/空白档案几何剪影海报与斜向刀光切入演出。
- `admission/AdmissionProfileStep.vue`：第 2 步，基础资料与人设填报。
- `admission/AdmissionBodyStep.vue`：第 3 步，校园身份与身体测量（含体型测绘速览条与结构化加成表）。
- `admission/AdmissionAttributeStep.vue`：第 4 步，点数分配（含锁定行斜纹封条与「先天基础 + 加点增量」双段计量槽）。
- `admission/AdmissionLoadoutStep.vue`：第 5 步，特长登记（直角切角战术卡 + 渐隐滚动遮罩 + 高反差卡带插槽）与人物预设。
- `admission/AdmissionRecordCard.vue`：右侧实时学籍卡（第 1 步深蓝线框蓝图待机态 → 第 2 步起白纸实体化、数据变更单次电青扫描脉冲、第 5 步提交机械钢印落章、窄屏锁宽等比条形码）。
- `admission/AdmissionActionBar.vue`、`AdmissionDialog.vue`、`AdmissionPreloadDock.vue`：视口吸附操作条、弹窗、单行折叠预载磁贴。
- `admission/AdmissionScene.vue`：安全区对齐的三层视差深海背景（远景几何光带、中景斜光带、近景四角星与测距环）、上浮光尘、周期扫描线与鼠标跟随冷光层。
- `admission/useTween.ts`：数值补间。

逻辑全部来自 `src/性斗学园测试版/开局/` 的共享 composable（`useAdmissionFlow`、`useProfileDraft`、`useBodyDraft`、`useAttributeAllocation`、`useSkillLoadout`、`useAdmissionEnvironmentCheck`），本目录不重复维护业务规则。

## 视觉规则

1. 底色深蓝分三层（`--am-deep` / `--am-void` / `--am-night`），最深一档给硬投影与墨底，电青光带与半调网点塑造空间，禁用廉价霓虹柔光；根节点启用 `color-scheme: dark` 保证原生下拉框深底亮字。
2. 全站零圆角（`--am-radius: 0`）。
3. 静态内容面板使用切角多边形 `.am-card`：外层不裁切，`::before` 为切角本体（纵向玻璃渐变、2px 顶边高光、内侧受光边、角饰卡扣与底边刻度条），`::after` 为贴合切角的 8px 墨色硬投影，外层再叠柔和环境阴影。表面分四档：默认面板、`--raised` / `--cyan` 主面板（更亮的底、青色受光边与青色环境光）、`--paper` 白纸、`.am-well` 内嵌深槽（列表、阅读区与输入框下沉）。多行滚动列表卡片使用直角切角，避免多层 `skewX` 叠加畸变。
4. 单行短控件（按钮、页签、状态芯片、标题带）使用斜切平行四边形（`.am-btn` / `.am-plate` / `.am-chip` / `.am-tag`）。
5. 纯白纸张色（`--am-paper-2`）仅留给实体白纸学籍卡、顶栏当前激活页签与选角主姓名牌；学籍卡在首屏未填信息时处于深蓝蓝图待机态，进入填报步骤后实体化为白纸。
6. 电青主导，猩红用于斜杠、警示与终局印章，柠黄只做增量游标与星标点缀。
7. 动效分两类。交互瞬态：首屏标题点亮与读条后的斜切装甲快门、带步骤名的三色斜板视口转场、步骤内区块级联落位、章节头动势排版（巨型序号冲入、徽章弹出、标题斜切滑入、底线拉出并扫光）、选角刀光与速度线切入和姓名牌重排、学籍卡改数扫描、蓝图翻面实体化与提交钢印落章，结束即停表或卸载。氛围循环：背景三层视差（指针驱动）、斜光带平移、周期扫描线、上浮光尘、校徽棱镜悬浮与刻度环自转、主按钮与当前页签光泽扫掠、学籍卡全息斜光，一律只动 `transform` / `opacity` 并挂 `.am-amb`：减少动效或系统 `prefers-reduced-motion: reduce` 时移除，标签页隐藏（`data-idle`）或整块档案滚出宿主可见区（`data-offscreen`）时暂停。
8. 图标与主视觉全部内联 SVG（`AdmissionIcon` / `AdmissionSealArt`），零 Emoji，零外链字体与外链噪声贴图。背景首屏舞台层（`AdmissionScene` 的 `.am-scene__stage`）用巨型暗色斜切平面、顶光光锥、地面光池与四周暗角托起内容；欢迎页主视觉为多层错位装甲棱镜终端（侧翼装甲、发光核心、折射高光条、72 道刻度外环与数据标签、地面光晕），主标题逐字金属渐变填充（`background-clip: text`）配细描边，偏移投影由 `h1` 的 `filter: drop-shadow` 叠出，避免 `text-shadow` 弄脏裁切文字。
9. 各步骤专属材质与仪表：
   - 选角舞台：左侧名册采用深海斜纹舱底与带厚度的斜切档案磁贴（选中态电青装甲配左侧猩红竖条），右侧主舞台叠加战术取景角标，姓名白牌叠双层红墨硬投影，身份效果与属性加成拆分为独立切角遥测芯片；窄屏保持双列三行紧凑磁贴，首屏同步露出立绘与主姓名牌。
   - 基础资料与身体数据：表单项装入切角字段舱，人设四分区采用带字数遥测抬头与深槽终端编辑区的直角切角档案舱；身高与围度滑块升级为 20 格分段发光卡尺配柠黄准星立体滑块，罩杯与性别切换为带底边厚度的立体键帽，永久状态加成采用带比例迷你槽的切角正负模块。
   - 特长登记与能力评估：特长面板抬头带分段容量指示灯，卡带槽采用深槽插座与亮青立体卡带对照，滚动列表采用多层装甲质感直角切角战术卡与深底遥测胶囊；能力评估使用双段发光计量槽、立体加减键帽与环形剩余点数仪表；弹窗正文装入独立滚动深槽，保留外层切角与硬投影完整轮廓；学籍卡白纸态带扭索纹底纹、右侧镭射防伪箔条、双线内框、浮雕标题带、照片四角卡扣与印章油墨遮罩纹理，全部由 SVG 图案与 CSS 渐变绘制。
10. 所有字号一律通过 `var(--am-fs-*)` 引用，`line-height` 使用无单位比值，避开构建脚本对裸单位字号的 1.2 倍缩放。

## 预览

`node tools/build-narrative-opening.mjs` 只构建开局（约 5s，输出到 `.codex-artifacts/narrative-v199/opening`），再运行 `node tools/narrative-opening-preview/host.mjs` 打开 http://localhost:4191/ 即可在隔离环境里走完全部步骤；预览会拦截提交按钮，校徽矢量未接入预览，顶栏与主视觉中心的校徽在预览里为空。发布到 `dist` 仍走 `node tools/build-narrative-v199.mjs`。

## 已知待办

`opening/` 根目录下这些旧版文件已无活跃入口引用，可按需清理：

`AdmissionTabletShell.vue`、`AdmissionCharacterStage.vue`、`AdmissionReloadBrand.vue`、`AdmissionReloadDial.vue`、`AdmissionReloadScenery.vue`、`AdmissionReloadWelcome.vue`、`AdmissionImagePreload.vue`、`admission-archive.scss`、`admission-characters.scss`、`admission-select.scss`、`admission-reload.scss`、`admission-reload-forms.scss`、`admission-reload-select.scss`。

`unused-slot-stub.ts` 仍被 `tools/build-narrative-opening.mjs` 引用，保留不动。`admission-identity-art.ts`、`admission-character-profiles.ts`、`admission-identity-quotes.ts` 被选角舞台引用，保留不动。

## 恢复

旧主题备份位于：`F:/酒馆模板/backups/opening-before-p3r-20261028140305`。

```bash
node "F:/酒馆模板/backups/opening-before-p3r-20261028140305/restore.mjs"
```
