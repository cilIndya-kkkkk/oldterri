# oldterri CODE NOTES（代码理解）

> 目的：给下一个对话共享本会话对游戏代码的理解，**尤其是不确定/待查的地方**，避免重复逆向。配合 `HANDOFF.md` 一起读。
> 这是"知识共享"，不是操作步骤（操作步骤在 HANDOFF 的待办交接）。

---

## 1. 架构总览

- oldterri = **原始 Territorial.io 游戏 + build.js 文本补丁**（不是 FX client）。输出单文件 `docs/latest.js`，iOS 12 可跑。
- **自动化** = 三件套：
  - `automation/full/engine.js`：引擎（goodclient `openingAutomation.js` 用 esbuild 打成 ES5，`?.`/`??` 已降级）。设置 `__fx.openingAutomation` + keybindFunctions（状态存储）+ settings stub。
  - `automation/full/injectionA.js`：游戏内原始方法绑定，注入到 `function dN`。
  - 注入B（tick 钩子）：注入到 `this.eq=function(){this.a4N.an9++}`，驱动 `onTick`/`onTickAutoAttack`。
- **控制 UI**（都是独立 IIFE 脚本，注入到游戏前）：`control.js`（Farm/Opening/Inf）、`openingControl.js`（Opening setup）、`hideToggle.js`（hakula 圆按钮）、`offsetControl.js`（per-attack offset）、`imagePicker.js`（hakula 自定义图）、`openingRecorder.js`（记录实际攻击，test-only）。
- **测试部署**：`OLDTERRI_TEST=1 node build.js` → `docs/test/`（`/oldterri/test/`）；稳定版 `docs/`（`/oldterri/`）。

---

## 2. 26 Nov 混淆名参考（token 对齐已验证）

| 语义 | 名 | 访问形式 |
| --- | --- | --- |
| sendAttack | `bB.iD.iK` | `bB.iD.iK(sliderValue, target)` |
| sendSupport | `bB.iD.s2` | 2 参 |
| cancelAttack | `bB.iD.sI` | 单参（攻击 index） |
| gameCommandSender | `bB.iD` | sender 对象 |
| supportAmount | `bD.h7.jQ` | 经 `support` 变量访问 |
| supportCalc | `bD.h7.sT` | 经 `support` 变量访问 |
| setUiHidden | `bF.a6M` | 经 `controller` 变量访问 |
| playerId | `aE.fV` | |
| playerData | `ah` | |
| playerBalances | `ah.hn` | `ah.hn[player]` |
| playerTerritories | `ah.hZ` | `ah.hZ[player]` |
| gIsReplay | `aE.hu` | |
| gameState | `aE.a48` | 0=菜单,1=大厅,2=对局中 |
| rawPlayerNames | `ah.a4x` | `ah.a4x[player]`（游戏名） |
| mapIsRendered | `bV.aME→aMz` | 注入A块未用，忽略 |
| tick 计数器 | `this.a4N.an9` | 每 tick `++` |

> **注意**：injectionA.js 里很多名经**变量**访问（`support.xxx`、`controller.xxx`、`__fxAd.xxx`），不是直接路径。改代码时注意访问形式。完整 hook 表在 `update/hooks.json`。

---

## 3. 游戏状态机（关键理解）

- `a48`（gameState）：**0=菜单，1=大厅，2=对局中**。
- 引擎的 gameState 门控**已改稳健判断**（玩家有领土/兵力即视为对局），不依赖 a48（因为每次更新 a48 会变）。**a48 门控（state===2）会卡住开场自动化，已废弃，别再用。**
- **选点阶段**（准备时选出生点）：游戏 UI 保持可见。`__fx.gameUi.isSpawnSelection()` 可检测（内部看 `c.ao === true`）。这是 D 功能（选点出生点 nametag）要在的阶段。

---

## 4. 引擎/自动化理解

- 引擎走 **sendAttack 直发**，不经过游戏攻击条。keybindFunctions 用**状态存储**（`setAbsolute` 存值，`getAttackPercentage` 读出），所以不需要接攻击条。
- **开局攻击**走 `__fx.openingAutomation.attack`（= `attackFreeLand`，target 512）。**⚠️ 这个假设是 openingRecorder 的基础，待真机验证。**
- 清野用 `findV20ReserveBotAttackTarget`/`findSimpleBestBotAttackTarget` 等（v20reserve/best/messiah 模式）。
- 无限扩张（inf）走 `onTickInfiniteExpansion`（cycle 5 起）。
- `normalizeStrategy` 已支持 per-attack `offset`：`tick = exactTickToInternalTick(cycle, exactTick) + (row.offset !== void 0 ? Number(row.offset) : tickOffset)`（**独立 offset，回退全局**）。

---

## 5. 选点出生点 nametag（待移植 —— 重点，D 功能）

这是下一个对话要做的。**已确认 goodclient 已有此功能**，移植即可。

### 已确认的（来自 goodclient `patches/highlightSpawnpoints.js`）
- 它有两个 `replaceCode` 块：**游戏开始**时 + **选点阶段**。选点阶段的块（第二个）会渲染出生点名字。
- 选点阶段渲染涉及的游戏内变量/函数：
  - `playerData.minX[i]` / `playerData.maxX[i]`（出生点范围 → 中心）
  - `f.w` / `f.h`（视口宽高）
  - `gE` / `li` / `lj` / `ex`（镜头/地图边界，用于世界→屏幕投影）
  - `j7`（瓦片/图标尺寸）
  - `mainCanvas`（主画布）、`bg`（缩放）
  - `vL[...]`（出生点图标），`game.gIsTeamGame`、`TeamManager.ids`（队）
  - `playerData.rawPlayerNames[i]`（玩家游戏名）
- **名字渲染代码**（goodclient 注入的）：
  ```js
  mainCanvas.save();
  mainCanvas.setTransform(1,0,0,1,0,0);
  mainCanvas.font = size + "px Trebuchet MS, Arial, sans-serif";
  mainCanvas.textAlign = "center";
  mainCanvas.textBaseline = "top";
  mainCanvas.lineWidth = 3;
  mainCanvas.strokeStyle = "rgba(0,0,0,0.9)";
  mainCanvas.fillStyle = "#ffffff";
  mainCanvas.strokeText(spawnLabel, x + j7/2, y + j7 + 2);
  mainCanvas.fillText(spawnLabel, x + j7/2, y + j7 + 2);
  mainCanvas.restore();
  ```

### ⚠️ 不确定 / 待查（重要，别踩坑）
1. **goodclient 的 `replaceCode` 匹配的是 UglifyJS 压缩后的代码**（缩进/结构归一化）。oldterri 是**对原始游戏文本替换**（不重新压缩），所以那个代码模式在 `oldterri/game/latest.js` 里**格式不同**，必须**在原始 26 Nov 游戏里重新定位注入点**（不能直接抄 goodclient 的匹配串）。
2. 需确认 `playerData.minX/maxX/rawPlayerNames` 在**选点阶段**是否可读（应该可读，但没验证）。
3. goodclient 注入代码引用 FX 的 `__fx.settings.showSpawnPointNames` / `__fx.selectedSpawnPlayer` / `__fx.getTeamTag`。oldterri 没有 FX settings UI。**先简化为"选点阶段总是显示每个玩家名字"**（去掉 selected 高亮/队标分支）。

### 移植思路（下一步对话参考）
1. 在 `oldterri/game/latest.js` 里搜选点阶段渲染出生点的代码段。找 `drawImage(vL` 或 `setTransform(bg` 这类 API 调用（API 名不混淆），注意原始格式（可能是单行、无缩进）。
2. 用 build.js 文本替换，在出生点绘制后注入名字渲染代码。
3. 简化为总是显示名字。放在 `/test` 里，设备实测。

---

## 6. 注入点速查（build.js）

- **游戏前注入**：`verifyLog + consoleMirror + engineBundle + controlBundle + openingControlBundle + hideToggleBundle + extraFeaturesBundle + testOnlyBundle + strategiesData`。
  - `extraFeaturesBundle`（总是）：`defaultStrategyData + offsetControlBundle + imagePickerBundle`（已上正式版）。
  - `testOnlyBundle`（仅 isTest）：`openingRecorderBundle`（记录实际攻击，待验证）。
- **注入A**：`function dN(){var hq=0;var hr=0;` 之后。
- **注入B（tick）**：`this.eq=function(){this.a4N.an9++;`（还注入了 `window.__fxTick=this.a4N.an9;` 暴露当前 tick）。
- **window.aE / window.ah getter**（Object.defineProperty，供引擎 getVar 读游戏对象）。
- **验证补丁**：`appearance:"execute"`、`ei()` 返回 0（强制 16 框）、`dv()` 恒真（禁用 Turnstile）。
- **默认策略（Gbv5）** 嵌入为 `window.__fxDefaultStrategy`。
- **hakula.png** 复制到 docs。

---

## 7. 我确实不懂 / 没把握的地方（诚实）

- **选点阶段出生点渲染代码的确切位置**（原始游戏里）——这是 D 功能的关键，需要逆向，我还没做。
- 引擎开局攻击**是否真的走 `__fx.openingAutomation.attack`**——openingRecorder 基于这个假设，待真机验证；如果录不到，得换 hook 点。
- 游戏内部很多结构（镜头投影、UI 布局、TeamManager 等）我没完全逆向。
- 各混淆名在**选点阶段**是否都可用（可能有些只在对局中才赋值）。

---

## 8. 关键约定 / 坑

- **iOS 12 不支持 WebP**，图片一律转 PNG（`static/hakula.png`）。
- iOS 12 无 Pointer Events，拖动用 touch 事件。
- 游戏会删 body 的 DIV/INPUT/BUTTON 子节点，UI 用 setInterval 重挂。
- 引擎 `engine.js` 别手改，改 stub 后重打包（esbuild 脚本在 `/usr/tmp/opencode/autobuild/`，可能被清）。
- 每次部署要**同时构建并提交稳定版和 /test**。
