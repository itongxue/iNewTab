# iNewTab 开发与验证记录（归档）

> 本文件由 v1.8.0 之前的 README 完整归档而来，保留历次版本的详细改动、验证数据与已知限制；面向使用者的简介与使用说明请阅读 [README.md](README.md)。

---

## v1.10.20

- 修复「结束」按钮文字居中：按钮内部改为三列对称网格 `.timer-alert-dismiss-label`（`grid-template-columns: 1fr auto 1fr`，左列是与右侧倒计时等宽的空白占位，「结束」位于中间列），使「结束」文字严格落在按钮水平 / 垂直正中（不再因右侧倒计时把文字挤偏），倒计时 `#timerAlertSoundEnd` 紧邻其右；倒计时隐藏（声音关闭 / 静默 / 3 轮结束）时按钮内只剩居中的「结束」。按钮 `min-width: clamp(220px, 24vw, 260px)`、`padding: 0 28px`、`line-height: 1`、`align-items: center`、`justify-content: center`。
- 同步更新 README 说明与版本号至 1.10.20。
- 验证：无头 Chromium 实测通过——1280×900 与 800×600 下「结束」文字包围盒中心与按钮中心偏差 ≤1px（水平与垂直），倒计时位于「结束」右侧，左右 padding 相等；声音关闭 / 倒计时隐藏时「结束」仍严格居中；点击「结束」正常关闭，0 JS 异常；截图确认显示为居中的「结束 + 01:00」。

## v1.10.19

- 「结束」按钮文字居中修正：`.timer-alert-dismiss` 由 `align-items: baseline` 改为 `align-items: center`、`justify-content: center`、`line-height: 1`、`text-align: center`，去掉按钮字的 `letter-spacing` 以避免视觉偏移；「结束」与本轮倒计时作为一个整体在按钮内水平与垂直居中（`#timerAlertSoundEnd` 保留 `0.02em` 字距）。
- 同步更新 README 说明与版本号至 1.10.19。
- 验证：无头 Chromium 实测通过——按钮内「结束 + 倒计时」整体包围盒中心与按钮几何中心偏差 ≤ 1px（水平与垂直），不同视口尺寸下均居中；按钮功能、倒计时与声音不受影响，0 JS 异常。

## v1.10.18

- 「结束」按钮右侧显示内容改为**声音停止播放的倒计时**（`#timerAlertSoundEnd`，格式 `MM:SS`，等宽数字）：提示音播放期间按 `ceil(剩余毫秒 / 1000)` 从 `01:00` 递减至 `00:01`（每 250ms 刷新），每轮播完即隐藏；轮间 5 分钟静默期、选择「关闭」声音、3 次提醒全部结束后均不显示；点击「结束」清空。
- 同步更新 README 说明与版本号至 1.10.18。
- 验证：无头 Chromium 实测通过——播放中时间为 `MM:SS` 且等于剩余秒数（约 01:00→00:59 递减），位于「结束」右侧同一行；模拟进入静默期 / 第 2、3 轮重启 / 全部结束 / 声音关闭时隐藏与重新显示正确；点击「结束」关闭并清空；0 JS 异常；截图确认视觉。

## v1.10.17

- 倒计时结束提醒的红色「结束」按钮内部、文字「结束」右侧新增声音结束时刻 `#timerAlertSoundEnd`（`HH:MM:SS`，如 `14:18:03`，等宽数字、字号 0.62em、基线对齐）：当前处于某轮播放时显示本轮提示音结束时刻，轮间静默期显示下一轮提示音结束时刻（第 1 轮 0–60 秒、第 2 轮 6–7 分钟、第 3 轮 12–13 分钟），每 250ms 随提醒检查刷新；选择「关闭」声音或 3 次提醒全部结束（提示音不再播放）后隐藏；关闭窗口时清空。
- 同步更新 README 说明与版本号至 1.10.17。
- 验证：无头 Chromium 实测通过——倒计时结束后按钮文本为「结束 + HH:MM:SS」，时间等于结束时刻 + 60 秒（+1 秒内），与后台时间格式一致；模拟时间进入静默期显示下一轮结束时刻、超过 13 分钟或声音设为关闭时时间隐藏；点击「结束」关闭窗口并清空；0 JS 异常。

## v1.10.16

- 倒计时结束时新增全屏提醒窗口 `#timerAlert`（无论处于首页、全屏时钟 / 日历、设置中心抽屉或其它标签页均会弹出）：`position: fixed` 全屏遮罩 `rgba(0,0,0,0.5)`（`z-index: 20000`），中间为巨大闹钟图标（深灰圆环与两个铃铛 + 绿色指针，白色圆角底卡），下方为红色「结束」按钮（`#timerAlertDismiss`）；遮罩拦截所有键盘与页面操作（`Esc` / `Enter` / `空格` 均不关闭），只能点击「结束」停止提示音并关闭。
- 提示音循环与多轮提醒：把所选结束声音（`clockPrefs.timerSound`，关闭时不发声）节奏用 PCM 合成为循环音频缓冲，按绝对时间轴一次性调度 3 轮（`startTimerAlertSoundTimeline`）：第 1 轮 0–60 秒连续播放，间隔 5 分钟后第 2 轮 6–7 分钟、第 3 轮 12–13 分钟；3 次结束后不再播放声音，仅停留提醒窗口直到点击「结束」。点击「结束」立即淡出停止并记录 `chrome.storage.local` 的 `timerAlertDismissed`（含本轮 `runId`），跨标签页同步关闭且不会再次弹出；新标签页恢复已结束倒计时时按剩余时间轴续播，结束超过 13 分钟才打开的页面不再弹出。
- 计时器状态新增 `runId`（开始计时生成、暂停 / 继续沿用、重置 / 切换模式 / 改时长清空）用于标识同一轮倒计时；多标签页通过 `localStorage` 租约 `inewtab.timerAlertClaim.v1:<id>` 保证同一时间只有一个标签页播放提示音，提示音标签页关闭时释放租约由其它标签页接管；`initTimerUi()` 在恢复计时前读取已结束记录。
- 同步更新 README 说明与版本号至 1.10.16。
- 验证：无头 Chromium 实测 49/49 通过——全屏时钟计时器界面与首页设置中心抽屉打开时均弹出提醒，遮罩 `rgba(0, 0, 0, 0.5)`、`z-index: 20000`、图标 ≥ 200px、红色按钮 `rgb(229, 57, 53)` 文本「结束」；点击遮罩与 `Esc / Enter / 空格` 均不关闭不停止；音频调度 3 个循环缓冲源起始约 0 / 360 / 720 秒、结束约 60 / 420 / 780 秒（crisp 单轮循环缓冲 2.06 秒）；点击「结束」后隐藏窗口、停止全部声源、持久化 `timerAlertDismissed.id = down:<runId>` 并释放租约；第二标签页同步显示提醒且不重复播放，在第二标签页点击「结束」后原标签页窗口关闭且声音停止；已结束的倒计时在新标签页不重复弹出；结束超过 13 分钟的旧状态不弹出；结束 1.5 秒后打开的新标签页恢复提醒并按剩余时间续播 3 轮；0 JS 异常。

## v1.10.15

- 设置中心「页面工具 → 时钟」新增「倒计时结束声音」下拉框 `#timerSoundSelect`，提供 5 种可选：关闭 / 清脆叮咚（默认）/ 经典闹铃 / 钟声回响 / 电子提示，保存到 `clockPrefs.timerSound`（`localStorage['inewtab.clockPrefs.v1']`）；切换后即时试听（选择关闭不播放）并 Toast 提示，非法值回退默认。声音由 Web Audio 实时合成（`TIMER_SOUND_NOTES` 音符表：crisp 5 音 / alarm 7 音 / bell 6 音 / beep 4 音），无需外部音频文件；首次用户交互时解锁 AudioContext，保证后台标签页也能出声。
- 倒计时结束（`tickTimerState` 检测到剩余时间归零）时在非计时页面（返回首页、设置中心、其它标签页）同样调用 `playTimerFinishSoundOnce()` 播放所选声音；用 `localStorage['inewtab.timerSoundClaim.v1']` 记录本轮唯一键（`down:startedAt:durationSec:elapsedMs`）实现多标签页去重；同时新增 250ms 兜底检测定时器（隐藏标签页 rAF 被暂停时仍能按时响铃）；旧定时器/初始恢复若发现已到点也会标记完成并在 60 秒内补放。
- 计时器跨标签页持久化：新增 `chrome.storage.local` 键 `timerRuntime`（无扩展存储时回退 `localStorage['inewtab.timerRuntime.v1']`），保存 mode / status / elapsedMs / startedAt / durationSec / finishedAt / laps / lapBaseMs / origin / updatedAt；在开始 / 暂停 / 继续 / 重置 / 模式切换 / 修改时长 / 选择预设 / 分段 / 结束分段 / 备注编辑（延迟）时持久化。`initTimerUi()` 改为异步并在初始化时 `restoreTimerState()` 恢复状态：**新建标签页不会重置已有计时，仍在计时则按原 startedAt 继续递减 / 递增**；其它标签页通过 `chrome.storage.onChanged`（及 `storage` 事件）实时同步开始 / 暂停 / 继续 / 重置 / 结束与分段，避免多页状态不一致。
- 同步更新 README 说明与版本号至 1.10.15。
- 验证：无头 Chromium 双标签页实测 31/31 通过——设置项位于时钟卡片、5 个选项（含关闭）、默认清脆叮咚；各声音试听音符数正确（crisp 5 / alarm 7 / bell 6 / beep 4 / off 0）且持久化；选择关闭后结束不发声；返回首页（不在计时页面）后倒计时继续并在到点时播放 4 音 beep、写入去重键、首页红点消失；6 秒倒计时启动后持久化 running / down / 6 秒，新建标签页自动恢复「倒计时 · 计时中」与首页红点、startedAt 不变、剩余时间 4→3 秒继续递减，到点后两标签页状态同步为「倒计时 · 时间到」且合计只播放一次 crisp（5 音）；新标签页开始 / 暂停正计时时原标签页同步为「正计时 · 计时中 / 已暂停」，暂停状态持久化；两个标签页均 0 JS 异常 / console.error。

## v1.10.14

- 设置中心 → 搜索引擎新增「搜索按钮关闭特效」下拉框 `#searchHideEffectSelect`（位于「搜索按钮隐藏」下方），选项 `关闭` / `黑洞（默认）` / `飞升`，保存到 `uiSettings.searchHideEffect`（`off` / `blackhole` / `ascend`，默认 `blackhole`，旧配置或非法值回退为黑洞）；切换后持久化并 Toast 提示。
- 隐藏行为按所选特效分派（`setSearchButtonHidden(true)`）：`关闭` 不播放动画直接加 `is-submit-hidden`；`黑洞` 保持原有 `is-swallowing` + `.search-swallow-vortex` 1 秒旋转回收特效；新增 `飞升` 特效：`#searchShell` 加 `is-ascending`，`.search-box` 背景 / 边框透明且 `overflow: visible` 不裁剪，按钮播放 `searchSubmitAscend`（1 秒内 `translateY(0 → -112vh)`、`scale(1 → 1.06)`，`cubic-bezier(0.68, 0, 0.9, 0.24)` 先慢后快），`::after` 绘制橙黄渐变尾焰并带 `searchRocketFlame` 抖动；1 秒后添加 `is-submit-hidden` 并保留 `is-ascending`，恢复时统一移除 `is-swallowing` / `is-ascending` / `is-submit-hidden` 并清计时器；`prefers-reduced-motion` 下动画缩短为瞬间完成。
- 同步更新 README 说明与版本号至 1.10.14。
- 验证：无头 Chromium 实测 27/27 通过——下拉三项与默认黑洞、切换持久化与刷新保持；选「关闭」时直接隐藏（无特效类 / 无旋涡 / 无动画）；选「飞升」时 `is-ascending` 且无旋涡、`searchSubmitAscend` 动画、外框背景与边框变透明且 `overflow: visible`、位移采样 -18px(262ms) → -70px(482ms) → -202px(702ms) → -773px(941ms)（后段速度约为前段 10 倍，先慢后快）、约 984ms 后真正隐藏（位移 -872px 移出屏幕）；飞升中途按键可取消且旧计时器不隐藏；恢复后按钮复位、背景恢复白色；黑洞默认特效仍正常；0 JS 异常 / console.error；逐帧截图确认按钮带尾焰向上飞升。

## v1.10.13

- 黑洞旋转回收特效期间，搜索框 `.search-box` 的背景色与边框色均改为黑色（`.search-shell.is-collapsed.is-swallowing .search-box { background: #000; border-color: #000; box-shadow: 0 0 18px rgba(0, 0, 0, 0.55); }`），配合原有白色 → 黑色 0.14s 过渡，使按钮旋转缩小被纯黑黑洞吞噬时不再出现白色底与绿色描边。
- 恢复 / 取消特效后 `.search-box` 自动回到白色背景与绿色边框（基础 `.search-box` 过渡补充 `background-color 0.14s ease`）。
- 同步更新 README 说明与版本号至 1.10.13。
- 验证：无头 Chromium 实测 7/7 通过——平时背景 rgb(255, 255, 255) / 边框 rgb(54, 201, 123)；特效播放中背景与边框均为 rgb(0, 0, 0)；按任意键恢复后回到白色 / 绿色，0 JS 异常；逐帧截图确认黑洞为纯黑圆盘、按钮在其中旋转缩小并被吞噬。

## v1.10.12

- 搜索按钮隐藏前新增 1 秒「黑洞旋转回收」特效（`SEARCH_SWALLOW_MS = 1000`）：`setSearchButtonHidden(true)` 先为 `#searchShell` 添加 `is-swallowing` 并插入 `.search-swallow-vortex` 旋涡层，搜索按钮播放 `searchSubmitSwallow`（1 秒内旋转近 3 圈、从 1 缩到 0.02 并变暗淡出），旋涡层播放 `searchVortexSwallow`（由外向内旋转收敛至消失）；1 秒后特效结束才添加 `is-submit-hidden` 真正隐藏（保留 `is-swallowing` 使按钮维持吸入后的透明状态，并移除旋涡节点）。
- 新增强制规范：特效开始时即设置按钮 `aria-hidden="true"`、移出 Tab 顺序与失焦；特效播放中按任意键可立即中断（清除计时器、移除 `is-swallowing` 与旋涡节点、恢复按钮可访问性），随后按既有「先显示再展开」恢复搜索框且不聚焦不输入；折叠 / 重新隐藏时统一清理计时器与临时类；`prefers-reduced-motion` 下动画缩短为瞬间完成。
- 同步更新 README 说明与版本号至 1.10.12。
- 验证：无头 Chromium 实测 23/23 通过——折叠后约 1 秒开始 `is-swallowing`（旋涡层与按钮动画名分别为 `searchVortexSwallow` / `searchSubmitSwallow`，尚未 `is-submit-hidden`，按钮已 `aria-hidden`）；特效约 1.03 秒后真正隐藏（保留 `is-swallowing`、移除旋涡、宽度 0、opacity 0、按钮 opacity 0）；隐藏后按任意键立即取消特效并恢复可访问性，随后展开至 620px 且不聚焦不输入；特效播放 300ms 中途按键可取消且旧计时器不再触发隐藏；可重复完整播放；0 JS 异常 / console.error；逐帧（0 / 100 / 220 / 350 / 500 / 700 / 880ms）截图确认按钮旋转缩小进入黑色旋涡并被吞噬的视觉效果。

## v1.10.11

- 搜索按钮隐藏后按任意键恢复的行为调整：只重新显示按钮并展开搜索框，**不再聚焦输入框、不再把按键字符写入搜索框**；纯修饰键与 Ctrl / Cmd / Alt 组合快捷键不触发恢复。
- 恢复过程改为「先显示再展开」：新增 `.search-shell.is-collapsed.is-showing` 快速淡入（0.16s，宽度 0 → 56px），160ms 后再移除折叠态展开为完整搜索框（0.42s）；`setSearchButtonHidden(false)` 在仍处于折叠态时重置折叠计时，避免恢复后立刻再次隐藏；相关计时器与 `is-showing` 类在折叠 / 展开 / 重新隐藏时统一清理。
- 设置说明同步为「按任意键可重新显示按钮并展开搜索框（不聚焦、不输入内容）」，README 与版本号更新至 1.10.11。
- 验证：无头 Chromium 实测 19/19 通过——按 `a` 后约 90ms 处于 `is-collapsed is-showing`（宽约 33px，未展开、未聚焦、值为空），160ms 后开始展开、之后展开至 620px 且焦点仍在 body、输入框为空；按空格同样只恢复不聚焦不输入不滚动；恢复展开后再按 `/` 可正常聚焦搜索框；恢复后再次折叠 1 秒仍会重新隐藏；0 JS 异常 / console.error。

## v1.10.10

- 「搜索按钮隐藏」改为档位下拉框：移除原圆角滑块开关、时间数字输入框与时间设置框，新增 `#searchButtonHideSelect`（选项 `关闭` / `1 秒` / `5 秒` / `10 秒（默认）` / `30 秒` / `60 秒`），位于「搜索引擎」卡片「搜索框自动折叠」下方，样式复用 `.select`。
- 默认自动隐藏时间由 60 秒改为 **10 秒**（`SEARCH_BUTTON_HIDE_DEFAULT_SECONDS = 10`），且默认开启（全新配置即折叠 10 秒后隐藏）；`uiSettings.searchButtonHide` 表示是否开启、「关闭」即 `false`，`uiSettings.searchButtonHideSeconds` 仅取可选档位（`SEARCH_BUTTON_HIDE_OPTIONS = [1, 5, 10, 30, 60]`）；读取旧配置时秒数按档位就近归一（如 3 → 5、60 → 60，非法值回退 10），旧版本显式保存的关闭状态继续保持关闭；选择「关闭」后折叠不再隐藏且已隐藏按钮立即恢复显示。
- 同步更新 README 说明与版本号至 1.10.10。
- 验证：无头 Chromium 实测 18/18 通过——下拉选项与顺序（关闭 / 1 秒 / 5 秒 / 10 秒（默认）/ 30 秒 / 60 秒）、默认选中 10 秒、默认开启；全新配置下点击空搜索按钮折叠后约 9.4 秒自动隐藏，按字符键重新显示展开并写入字符；选择 1 秒约 1.3 秒后隐藏、刷新持久化；选择「关闭」后折叠 2.5 秒不隐藏、设置中回显「关闭」；0 JS 异常 / console.error；截图确认下拉框与「搜索结果打开方式」对齐、行布局正常。

## v1.10.9

- 设置中心 → 搜索引擎新增「搜索按钮隐藏」功能：`uiSettings.searchButtonHide`（默认关闭）与 `uiSettings.searchButtonHideSeconds`（默认 60 秒，最低 3 秒、最高 86400 秒）；设置卡片内新增圆角滑块开关 `#searchButtonHideToggle` 与时间输入框 `#searchButtonHideSecondsInput`（仅开启时显示，关闭开关时隐藏），切换 / 修改后持久化并 Toast 提示；关闭该功能时，若搜索按钮正处于隐藏状态则立即恢复显示。
- 隐藏逻辑：搜索框折叠（点击空搜索按钮手动折叠，或开启「搜索框自动折叠」后自动折叠）即开始计时，达到设定秒数后搜索框添加 `is-submit-hidden`（`width: 0; opacity: 0; visibility: hidden; pointer-events: none; overflow: hidden`，折叠状态仍保留 `is-collapsed`），搜索按钮同步 `aria-hidden="true"` 并移出 Tab 顺序；每秒 tick 与自动折叠共用定时器，页面不可见、设置中心打开、编辑模式、搜索聚焦、引擎菜单打开或输入框有内容时不隐藏。
- 恢复逻辑：隐藏状态下按任意键（`Shift / Ctrl / Alt / Meta / CapsLock / NumLock / ScrollLock / Fn / FnLock / OS / AltGraph / Dead` 等纯修饰键除外）重新显示按钮并展开搜索框，焦点落入搜索框；可打印字符直接写入搜索框并触发联想，空格仅展开并聚焦；右键菜单打开时 `Esc` 先关闭菜单；搜索框 `visibility` 恢复不延迟以确保同帧聚焦生效（隐藏时延迟 0.28s 再置为 hidden 保留淡出）。
- 同步更新 README 说明与版本号至 1.10.9。
- 验证：无头 Chromium 实测 23/23 通过——设置行位于搜索引擎卡片、默认关闭且时间框隐藏、开启后显示「折叠 60 秒后隐藏」、低于 3 秒夹取为 3、刷新持久化、关闭隐藏时间框；点击空搜索按钮折叠为宽 56px、未满 3 秒不隐藏、满 3 秒后 `is-submit-hidden`（宽 0 / opacity 0 / visibility hidden / pointer-events none / aria-hidden / tabindex -1）；仅按 Shift 不恢复；按 `a` 恢复可见并展开至 620px，焦点在搜索框且值为 `a`；按空格恢复展开且不写入内容；与自动折叠联动（闲置 3 秒折叠，再 3 秒隐藏）；关闭开关后已隐藏按钮立即恢复可见；0 JS 异常 / console.error；截图确认设置行布局与其它设置项一致。

## v1.10.8

- 自定义壁纸弹窗（`#customWallModal`）移除底部 `.editor-actions` 容器与其中的「关闭」按钮（`#customWallCancelBtn`），同步移除对应 JS 引用 / 事件绑定与 `.custom-wall-modal .editor-actions` 样式；弹窗仍可通过右上角关闭按钮、`Esc` 与点击遮罩关闭。
- 同步更新 README 说明与版本号至 1.10.8。
- 验证：无头 Chromium 实测 6/6 通过——弹窗内无 `.editor-actions` 与 `#customWallCancelBtn`、右上角关闭按钮保留、点击右上角 / `Esc` / 遮罩均可关闭，0 JS 异常；截图确认弹窗高度收紧、布局正常。

## v1.10.7

- 外观设置移除 `.custom-wall-row`（`#customWallRow`）容器：壁纸缩略图下方不再内联显示「已添加本地壁纸 / 更换 / 删除」行。
- 自定义壁纸弹窗（`#customWallModal`）集成该功能：新增 `.custom-wall-current`（`#customWallCurrent`，有自定义壁纸时显示），展示当前壁纸信息（「已添加本地壁纸」或「已添加链接壁纸（host）」）以及「更换」「删除」按钮——本地壁纸点击「更换」重新触发本地图片选择，链接壁纸点击「更换」聚焦并选中链接输入框（仍回填当前链接），点击「删除」调用 `removeCustomWallpaper()` 并同步刷新弹窗状态（保持弹窗打开、状态回到「未设置」、当前行隐藏，壁纸回落到每日壁纸）；同时修复 `removeCustomWallpaper()` 未刷新弹窗 UI 的问题，并按壁纸类型提示「已移除本地壁纸 / 已移除链接壁纸」。
- 自定义壁纸缩略图交互：自定义壁纸已保存时缩略图为「我的壁纸」，未选中时首次点击仍直接应用；已选中时再次点击打开自定义壁纸弹窗以便查看当前壁纸、更换或删除（此前已选中时点击无反应，移除内联行后将无法再进入弹窗删除）；自定义壁纸缩略图补充 title 提示。
- 同步更新 README 说明与版本号至 1.10.7。
- 验证：无头 Chromium 实测 29/29 通过——外观设置无 `.custom-wall-row`、无内联按钮；点击「自定义壁纸」弹窗打开且无自定义壁纸时当前行隐藏、状态「未设置」；本地自定义壁纸时再次点击缩略图弹窗显示「已添加本地壁纸 / 当前：本地图片 / 更换 / 删除」，点击「更换」触发文件选择，点击「删除」清空壁纸、回落每日壁纸、弹窗保持打开并刷新为「未设置」；链接壁纸显示「已添加链接壁纸（example.com） / 当前：图片链接」，点击「更换」聚焦并全选链接输入框；自定义壁纸未选中时首次点击直接应用、再次点击打开弹窗；0 JS 异常 / console.error；截图确认弹窗布局正常。

## v1.10.6

- 默认背景壁纸改为「每日壁纸」：`DEFAULT_UI.wallpaperId` 由 `'lake'` 改为 `BING_WALLPAPER_ID`，首次安装 / 恢复默认外观只使用默认配置时首页背景为每日必应壁纸；`removeCustomWallpaper()` 删除自定义壁纸后的回退壁纸也改为每日壁纸。
- `wallpaper-block` 壁纸缩略图悬浮效果：`.wallpaper-tile:hover` 由 `translateY(-2px)` 改为从中心放大 `scale(1.05)`（`transform-origin: center center`，`z-index: 2`），不再上移；`.wallpaper-grid` 改为 `overflow: visible` 避免放大被裁剪。
- 图库选中态与当前壁纸联动：新增 `bingGalleryActiveUrl()`，仅当 `ui.wallpaperId === BING_WALLPAPER_ID` 时返回当前每日壁纸地址作为选中依据；当前为内置预设或自定义壁纸时图库不选中任何图片（无 `is-active` / 勾选标记 / `aria-pressed=true` / 「自动更换」），全部卡片均可点击切换；设置页切换壁纸时若图库打开同步重绘。
- 图库非当前壁纸悬浮提示：非选中卡片新增 `.bing-card-switch`「切换」标签，默认 `opacity: 0`，鼠标悬浮或键盘聚焦时居中显示（白色 700 字重、`clamp(17px, 1.9vw, 21px)`、字间距 0.16em、多层文字阴影，与「自动更换」风格协调）；选中项不生成该标签。
- 同步更新 README 说明与版本号至 1.10.6。
- 验证：无头 Chromium 实测 29/29 通过——全新配置默认选中「每日壁纸」且首页背景为每日壁纸源；缩略图悬浮 `matrix(1.05, 0, 0, 1.05, 0, 0)` 无平移、中心点不变、宽约放大 5%；图库当前为每日壁纸时仅第 1 张选中、其余 15 张带「切换」且悬浮居中显示（偏差 < 0.01px、700 字重 / 21px / 白色）；切换到「山湖碧水」后图库 0 选中 / 0 勾选 / 0「自动更换」、16 张均可悬浮显示「切换」；点击图库历史壁纸后持久化 `bingPick` 并恢复仅该张选中；0 JS 异常 / console.error；截图确认缩略图居中放大与「切换」视觉居中清晰。

## v1.10.5

- 日历页面新增提醒事件：点击 `calendar-grid` 内任意日期格子弹出「添加提醒」窗口，可填写提醒内容、修改日期与时间、开关「闹钟提醒」（默认开启）、选择重复方式（不重复 / 每天 / 每月 / 每年 / 自定义，自定义支持每隔 N 天 / 周 / 月 / 年），并实时预览提醒时间、重复方式与下次发生时间；保存后在日期格子右上角显示红色圆点，格子 `aria-label` 与悬浮提示包含提醒内容，再次点击该日期可查看当日提醒列表（点击条目进入编辑，可保存修改或删除，列表右侧亦有删除按钮），`Esc` / 点击遮罩关闭弹窗、`Enter` 保存。
- 提醒支持真正到点通知：新增 `notifications` 权限；保存到 `chrome.storage.local` 的 `calendarReminders`。后台 `background.js` 新增每分钟 `inewtab-reminder-check` 定时器扫描到期提醒（页面未打开也会检查），窗口内到期且开启闹钟提醒时发送 `chrome.notifications` 系统通知并写入 `calendarReminderFired`；页面每 5 秒轮询并监听 storage 变化，页面可见时弹出提醒卡片并播放提示音，点击「知道了」关闭；同一提醒同一发生时间点以 `lastNotifiedKey` 去重只提醒一次；关闭闹钟提醒的事件仅在日历中显示、不触发通知；点击系统通知打开新标签页并带 `?open=calendar` 直接进入全屏日历（`js/newtab-focus-boot.js` 保留该参数不被地址栏空白恢复流程丢弃）。重复规则在前台与后台保持一致，每月 31 日遇到小月自动落到当月最后一天。
- 计时页面：暂停状态下隐藏 `.timer-mode-switch` 正计时 / 倒计时切换容器（`#timerClock` 增加 `is-paused` 类，仅 `visibility: hidden; opacity: 0; pointer-events: none` 视觉隐藏并保留占位，不移动 / 不移除 DOM）；重置或结束计时后恢复显示。
- 分段详情导出 Excel 文件命名改为 `正计时详情-月日时分.xlsx`（如 `正计时详情-01011136.xlsx`，`MMDDHHmm`）。
- 同步更新 README 说明与版本号至 1.10.5。
- 验证：无头 Chromium（真实鼠标 / 键盘 / CDP + 扩展后台 service worker）实测 64/64 + 后台 13/13 通过——点击格子弹窗、默认日期 / 闹钟 / 重复、自定义 / 每天 / 每月（31 日→2 月 28 日）/ 每年重复的日期标记与跨月跨年命中、编辑回填与修改保存、删除与标记消失、`Esc` 只关闭弹窗不退出日历、到点弹出页面内提醒并写入 fired / lastNotifiedKey 且不重复触发、关闭闹钟提醒不触发、后台独立扫描与通知路径可用、重复扫描不重复；计时暂停时 `.timer-mode-switch` 仍在 DOM 且 `visibility: hidden` / `opacity: 0` / `pointer-events: none` / 保留宽高，继续与结束后的显隐正确；导出文件名匹配 `正计时详情-\d{8}.xlsx` 且月日时分与当前时间一致；`?open=calendar` 自动进入日历；页面与后台均 0 JS 异常 / console.error。

## v1.10.4

- 首页「一言」显示超过 40 字时截断并显示省略号：新增 `QUOTE_DISPLAY_MAX_CHARS = 40` 与 `quoteDisplayText()`（按字符 `Array.from` 计数，超过 40 字取前 40 字并追加 `…`）；`applyQuoteDisplayText()` 将首页与设置中心预览的 `.quote-text` 渲染为截断文本，`quoteState.text`、复制内容与 `aria-label` 仍保留完整原文；正好 40 字及以内的名言原样显示。
- 同步更新 README 说明与版本号至 1.10.4。
- 验证：无头 Chromium 实测 8/8 通过——43 字模拟 API 名言截断为前 40 字 + `…`（41 字符）、预览同步截断、无障碍标签保留完整原文；正好 40 字无省略号；41 字截断；内置短名言不受影响；0 JS 异常 / console.error；截图确认右上角显示省略号。
- 仅打包 `dist/iNewTab-1.10.4.zip` 并删除 1.10.3 旧包。

## v1.10.3

- 日历页面中「切换月份 / 跳转 / 今天」按钮到台历的距离由 50px 缩短为 **10px**：`--cal-nav-gap` 从 `3.125rem` 改为 `0.625rem`（≤980px 媒体查询中同步改为 `0.625rem`），切月按钮左右偏移、右侧「今天 / 跳转」按钮定位及台历纸页宽度预留 `--cal-nav-reserve` 一并随之调整；同步修正 HTML/CSS 注释中的 50px 描述。
- 同步更新 README 说明与版本号至 1.10.3。
- 验证：无头 Chromium 实测 7/7 通过——1280×900 下上月按钮右缘距台历左缘 10px、下月按钮左缘距台历右缘 10px、「跳转」按钮距台历右缘 10px；切到上月显示「今天」按钮后四类按钮均距台历 10px；900px 窄屏下同样为 10px；0 JS 异常；截图确认按钮紧贴台历两侧且不重叠。
- 仅打包 `dist/iNewTab-1.10.3.zip` 并删除 1.10.2 旧包。

## v1.10.2

- 搜索框自动折叠的闲置时间最低限制由 10 秒改为 **3 秒**：`SEARCH_AUTO_COLLAPSE_MIN_SECONDS = 3`，时间输入框 `min="3"`、说明文案改为「默认 10 秒，最低 3 秒」，低于 3 秒（如 0 / 2）自动纠正为 3；默认值仍为 10 秒。
- 同步更新 README 与版本号至 1.10.2。
- 验证：无头 Chromium 实测 11/11 通过——默认关闭时时间框隐藏、输入框默认 10 / `min=3`、说明含「默认 10 秒、最低 3 秒」；输入 2 与 0 均纠正为 3 并保存、输入 3 与 5 合法保存；最低 3 秒生效（模拟闲置约 4 秒自动折叠为 56px 图标）；关闭开关后时间框仍隐藏；0 JS 异常。
- 仅打包 `dist/iNewTab-1.10.2.zip` 并删除 1.10.1 旧包。

## v1.10.1

- 搜索框自动折叠的默认闲置时间由 30 秒改为 **10 秒**，并支持用户自定义：新增 `uiSettings.searchAutoCollapseSeconds`（默认 `10`，范围 10–86400 秒，低于 10 自动纠正为 10，非法输入保持原值）；`SEARCH_AUTO_COLLAPSE_DEFAULT_SECONDS / MIN_SECONDS / MAX_SECONDS` 常量与 `autoCollapseSeconds()` 统一夹取，`tickSearchAutoCollapse()` 按 `autoCollapseSeconds() * 1000` 判断。
- 「搜索框自动折叠」开关右侧新增时间设置框（`#searchAutoCollapseTimeBox`：`闲置 [输入框] 秒后折叠`，`#searchAutoCollapseSecondsInput` 为 `type=number`、`min=10`、`step=1`）：**开关关闭时隐藏**（`hidden`），开启时显示；修改后 `change / blur / Enter` 提交，夹取并保存到 `uiSettings.searchAutoCollapseSeconds`，重置闲置计时并 Toast「自动折叠闲置时间已设为 N 秒」；刷新后回显。
- 同步更新说明文案、README 与版本号至 1.10.1。
- 验证：无头 Chromium 实测 21/21 通过——默认关闭时时间框隐藏、默认值 10 / min=10；开启后显示且 Toast 提示 10 秒；模拟闲置 11 秒自动折叠、不足 10 秒不折叠；自定义 20 秒后 12 秒不折叠、累计 22 秒折叠；输入 3 / 0 纠正为 10、非法值保持原值、45 秒保存并刷新回显；关闭开关后时间框隐藏且刷新仍隐藏（保留已设 45 秒），再次开启恢复显示；0 JS 异常 / console.error；截图确认布局。
- 仅打包 `dist/iNewTab-1.10.1.zip` 并删除 1.10.0 旧包。

## v1.10.0

- 「搜索引擎」设置新增**搜索框自动折叠**开关（`#searchAutoCollapseRow` / `#searchAutoCollapseToggle`，复用项目统一的圆角滑块 `.switch` + `.switch-track` 胶囊轨道与圆形滑块样式，默认关闭）：开启后搜索框为空且页面闲置 30 秒时自动折叠为搜索图标；保存到 `uiSettings.searchAutoCollapse`，切换有 Toast 提示。新增 `SEARCH_AUTO_COLLAPSE_IDLE_MS = 30000`、`noteSearchActivity()`、`tickSearchAutoCollapse()`（每秒检查，页面隐藏 / 设置中心打开 / 编辑模式 / 搜索聚焦 / 下拉菜单打开 / 输入框有内容或聚焦时不折叠），`pointerdown / keydown / wheel / touchstart / scroll` 与 `visibilitychange` 均重置闲置计时。
- 「搜索结果打开方式」由分段按钮改为**下拉框**（`#searchOpenModeSelect`，`.select.search-open-select`，选项「新标签页（默认）」/「当前页面」），`syncSearchOpenMode()` 改为同步 `select.value`，`change` 事件保存并 Toast；移除原 `#searchOpenModeGroup` 分段按钮与点击事件及相关 `.cat-seg` 复用样式。
- 同步更新 README 说明与版本号至 1.10.0。
- 验证：无头 Chromium 实测 19/19 通过——下拉框结构 / 默认值 / 切换保存与提示；滑块为 38×22 胶囊轨道 + 16px 圆形滑块（关闭灰、开启变蓝且滑块右移）、默认关闭、开关持久化与刷新保持；开启时空搜索框闲置 30 秒后自动折叠为 56px 居中图标、点击图标可展开并聚焦、有内容时不折叠、清空后再闲置自动折叠、关闭后不再折叠；0 JS 异常 / console.error；截图确认滑块与下拉框样式。
- 仅打包 `dist/iNewTab-1.10.0.zip` 并删除 1.9.99 旧包。

## v1.9.99

- 首页搜索按钮由文字「搜索」改为 SVG 图标：按钮 HTML 内嵌默认放大镜图标（`viewBox="0 0 1024 1024"`，两条路径 `fill="currentColor"` 跟随按钮白色文字），按钮改为 42×42 圆形图标按钮（`.search-submit-icon` 21×21），补齐 `aria-label` / `title`「搜索」；新增常量 `DEFAULT_SEARCH_SUBMIT_ICON` 与 `renderSearchSubmitIcon()` 统一渲染。
- 「设置中心 → 外观设置 → 搜索引擎」卡片底部新增「搜索按钮图标」SVG 图标框（`#searchButtonIconRow` / `#searchButtonIconInput` / `#searchButtonIconHint`）：仅支持完整 `<svg>…</svg>` 代码，输入 260ms 去抖后即时预览并保存到 `uiSettings.searchButtonIcon`；非 SVG 或解析失败时输入框标红并提示「仅支持 SVG 格式…未保存」，图标保持上一个有效值；内容为空时自动恢复默认搜索图标并 Toast「已恢复默认搜索图标」；默认图标不写入图标框（初始为空）。新增 `parseSearchButtonIcon()` / `normalizeSearchButtonIcon()`（经 `createSanitizedSvgNode` 清洗后插入 DOM）。
- 搜索框折叠：输入框为空时点击搜索按钮，`#searchShell` 添加 `.is-collapsed`，宽度从 620px 以 `0.42s cubic-bezier(0.4,0,0.2,1)` 过渡到 56px（`.hero` 居中使左右两端同时向中间收缩），引擎按钮 / 输入框 / 清空按钮隐藏，仅居中保留 42×42 搜索图标按钮；折叠后按钮 `aria-label` / `title` 变为「展开搜索框」，再次点击图标、按空格 / `/` 展开并聚焦输入框；输入框有内容时点击照常提交不折叠；搜索按钮 `pointerdown` 阻止默认以不抢占焦点（避免折叠瞬间闪出搜索聚焦黑幕）。
- 同步更新 README 说明与版本号至 1.9.99。
- 验证：无头 Chromium 实测 28/28 通过——默认按钮为白色 21×21 放大镜 SVG（无文字、42×42）、图标框位于搜索引擎卡片内且默认值为空；粘贴自定义 SVG 即时替换并持久化、刷新后保持并回显；非法内容标红提示且不覆盖；清空后恢复默认（1024 放大镜 / 2 路径）并 Toast 提示；空内容点击折叠（中途两侧同时内收、最终 56px 居中仅剩图标、无搜索聚焦黑幕）、再次点击展开并聚焦、空格键展开、有内容时照常新标签页搜索；0 JS 异常 / console.error；截图确认折叠按钮与设置行布局。
- 仅打包 `dist/iNewTab-1.9.99.zip` 并删除 1.9.98 旧包。

## v1.9.98

- 首页搜索框提交的所有内容默认改为在**新标签页**打开：新增 `openSearchTarget(url)`，默认执行 `window.open(url, '_blank', 'noopener,noreferrer')`（首页保持不动），`submitSearch()` 与 `activateSuggestion()` 中的引擎搜索、直接输入网址、点击联想项（站点 / 网址 / 搜索建议）全部统一走该函数；此前这些路径均用 `window.location.assign()` 在当前页跳转。
- 「设置中心 → 外观设置 → 搜索引擎」卡片底部新增「搜索结果打开方式」设置行（`#searchOpenModeRow` / `#searchOpenModeGroup`），提供 `新标签页（默认）` 与 `当前页面` 两个分段按钮，复用 `.cat-seg` 样式；选择保存到 `uiSettings.searchOpenMode`（`'newtab'` 默认 / `'current'`），切换即 Toast 提示；联想项右侧徽标随设置显示「新标签页」或「当前页面」。
- 新增 `syncSearchOpenMode()` 同步按钮选中态与 `aria-checked`，`renderAppearanceControls()` 调用；`normalizeUi()` 归一化 `searchOpenMode`（非 `'current'` 一律回退 `'newtab'`）；新增 `.search-open-row / .search-open-text / .search-open-seg` 样式。
- 同步更新 README 说明与版本号至 1.9.98。
- 验证：无头 Chromium 实测 11/11 通过——默认搜索（`https://cn.bing.com/search?q=hello%20world`）与直接输入网址均走 `window.open(_blank, noopener,noreferrer)` 且当前首页保持不跳转；设置行位于 `#engineCard` 内、默认选中「新标签页（默认）」；切换「当前页面」后选中态 / `aria-checked` 更新、持久化到 `chrome.storage.local`、Toast 提示、刷新后保持，当前页面模式提交搜索后当前标签页跳转到搜索页；0 JS 异常 / console.error；截图确认设置行布局正常。
- 仅打包 `dist/iNewTab-1.9.98.zip` 并删除 1.9.97 旧包。

## v1.9.97

- 在必应壁纸图库弹窗中，当当前生效的壁纸就是最新一日必应壁纸（即跟随每日自动更换）时，在该图片中央显示「自动更换」四个大字标注：`buildBingGalleryCard()` 新增 `dailyUrl` 参数，`renderBingGalleryModal()` 传入当日最新壁纸（`items[0].url`），卡片同时满足「当前选中（`is-active`）」且 URL 与最新一日一致时追加 `.bing-card-auto` 文本并加上 `.is-auto-daily` 类；选中历史壁纸后标注消失，重新点选最新壁纸后恢复。
- 新增 `.bing-card-auto` 样式：绝对定位居中（`left/top: 50%` + `translate(-50%, -50%)`）、白色 800 加粗、`font-size: clamp(18px, 2.2vw, 28px)`、字距 `0.08em`，叠加三层 `text-shadow`（`0 2px 8px` / `0 0 20px` / `0 1px 2px` 黑色阴影）保证浅色图片上也清晰可读；`pointer-events: none` 不拦截点击与悬浮下载按钮，`z-index: 2` 位于图片之上、下载按钮之下；移动端（≤760px）字号缩至 14px、字距 0.04em。
- 同步更新 README 说明与版本号至 1.9.97。
- 验证：无头 Chromium 真实网络实测 9/9 通过——默认选中最新壁纸时仅第 1 张中央出现「自动更换」（偏移 0px、28px/800/白色/三层阴影、不拦截点击）、选择第 2 张历史壁纸后标注消失、重新点选第 1 张后恢复、700px 窄屏字号 14px 不溢出卡片、0 JS 异常 / console.error；截图确认文字清晰。
- 仅打包 `dist/iNewTab-1.9.97.zip` 并删除 1.9.96 旧包。

## v1.9.96

- 移除图库弹窗的批量下载功能：删除 `.bing-gallery-head-actions` 中的「批量下载」按钮、`#bingGallerySelectBar` 选择栏、卡片多选勾选与全选/下载所选逻辑（`bingGallerySelectMode` / `bingGallerySelected` / `bingGalleryDownloading` / `syncBingGallerySelectUi()` / `toggleBingGallerySelectMode()` / `toggleBingGallerySelected()` / `toggleBingGallerySelectAll()` / `downloadSelectedBingGallery()` 等及相关 CSS/事件绑定），同时移除鼠标右键图片的「下载原图」自定义菜单（`#bingGalleryContextMenu`、`showBingGalleryContextMenu()`、`onBingGalleryContextMenu()` 等）。
- 改为悬浮下载原图：卡片结构由 `<button>` 改为 `div[role=button]`（保留点击设为壁纸与键盘 Enter / 空格操作，点击下载按钮阻止冒泡不触发应用壁纸）；每张卡片右下角新增 `.bing-card-download` 按钮（下载图标 + 「下载」），默认隐藏，鼠标悬浮/键盘聚焦时淡入显示，点击后请求 `_UHD.jpg` 原图并按图片标题命名下载（下载中显示「下载中…」并禁用按钮，完成后恢复，Toast 提示已开始下载），基础样式与移动端尺寸同步适配。
- 图库图片数量由 15 张改为 **16 张**：`BING_GALLERY_SIZE = 16`，4×4 网格铺满；第二页改为 `idx=8`（`BING_GALLERY_SECOND_PAGE_IDX = 8`）；`bingGalleryCacheIsFresh()` 要求缓存至少 16 张（旧 15 张缓存会自动重新抓取补齐）。由于必应官方 `HPImageArchive` 最多仅返回 15 天，不足 16 张时新增 `fetchBingGallerySupplement()` 请求历史归档接口 `api.bimg.cc` 补齐更早日期（统一改写为当前可用必应主机与 UHD 地址，失败则回退为当前可用天数，不影响官方数据展示）。
- 更新弹窗提示文案、HTML/JS 注释与 README（16 天、4×4、悬浮下载，移除批量下载与右键菜单描述），版本号升至 1.9.96。
- 验证：无头 Chromium 真实网络 17/17 通过——16 张日期连续不重复、4×4 布局且弹窗无滚动、头部仅剩「重新抓取」与关闭按钮、无选择栏/右键菜单 DOM、悬浮显示下载按钮且位于右下角、点击下载得到 `再见，2026！.jpg`（3,769,460 字节实际文件）、下载不关闭弹窗/不触发卡片切换、移开鼠标按钮隐藏、点击卡片其他区域仍可切换壁纸、旧 15 张缓存自动补齐为 16 张、右键不弹出自定义菜单、0 JS 异常 / console.error；截图确认悬浮下载按钮与 4×4 布局。
- 仅打包 `dist/iNewTab-1.9.96.zip` 并删除 1.9.95 旧包。

## v1.9.95

- 必应壁纸图库弹窗改为**每行 4 张**：`.bing-gallery-grid` `grid-template-columns` 由 `repeat(5, …)` 改为 `repeat(4, minmax(0, 1fr))`，15 张壁纸排成 4 行（4/4/4/3），卡片使用 `aspect-ratio: 16 / 10` + `height: auto`，`grid-auto-rows: auto`，不再依赖固定弹窗高度拉伸行高。
- 弹窗尺寸更协调：`.link-editor.bing-gallery-modal` 宽由 `clamp(680px, 90vw, 1200px)` 调整为 `clamp(720px, 58vw, 960px)`，高度由固定 `50vh / min-height: 500px` 改为 `height: auto`（随 4 行内容自适应，`max-height: calc(100vh - 36px)`）；`.bing-gallery-body` 改为 `overflow-y: auto`，矮屏下内容可滚动不裁切；批量选择栏出现时弹窗高度自动适配。
- 同步更新弹窗提示文案、HTML/JS 注释（每行 4 张）与 README 说明，版本号升至 1.9.95。
- 验证：无头 Chromium 实测 12/12 通过——1280×900（弹窗 742×580，4/4/4/3 行，卡片比例 1.60，无滚动）、批量选择模式（弹窗 742×636 仍无裁切）、1440×900（弹窗 835×638）、1920×1080（弹窗 960×716，最大宽度上限生效），全部居中且在视口内，0 JS 异常；截图确认每行 4 张布局协调。
- 仅打包 `dist/iNewTab-1.9.95.zip` 并删除 1.9.94 旧包。

## v1.9.94

- 全屏时钟与日历页面左上角新增圆形返回按钮（`#clockBackBtn` / `#calendarBackBtn`，`.icon-glass.immersion-back-btn`）：与右上角设置按钮（`.immersion-settings-btn`）对称定位（`top` 相同、`left` 与 `right` 使用相同 `clamp` 值）、同尺寸 40px、同色半透明玻璃背景与边框；图标为新 SVG `#i-back`（左箭头，`stroke-width="2"`），hover 时箭头左移不旋转，点击直接返回首页（调用 `closeImmersionView()`，保留原有退出动画与焦点归位）。
- 新增 `.immersion-back-btn` 定位与 hover/active 图标样式；`bindImmersionEvents()` 为两个返回按钮绑定点击事件。
- 同步更新 README 说明与版本号至 1.9.94。
- 验证：无头 Chromium 实测 17/17 通过——时钟/日历返回按钮可见、图标 `#i-back`、40×40、与设置按钮同一水平线且左右边距一致、颜色/背景/边框/圆角/毛玻璃完全一致、hover 左移不旋转、点击关闭沉浸界面回到首页且不打开设置中心、设置按钮仍可打开页面工具设置、0 JS 异常 / console.error；截图确认两页左上角按钮样式与右上角对称。
- 仅打包 `dist/iNewTab-1.9.94.zip` 并删除 1.9.93 旧包。

## v1.9.93

- 修复首页「每日壁纸」无法正常加载：
  1. **接口串行回退过慢**：原 `fetchBingGalleryPage()` 依次尝试 `www.bing.com` → `cn.bing.com` → `global.bing.com`，每个端点超时 8 秒；当 `www.bing.com` 不可达时首页要等待 8 秒才切换下一主机，且第二页会再次等待 8 秒（共约 16 秒）。现改为先请求当前可用主机（默认 `cn.bing.com`），350ms 内无结果则其余主机并行竞速，最快成功者胜出并中止其余请求；记住可用主机到 `localStorage['inewtab.bingHost.v1']`，后续请求与第二页优先使用该主机；`BING_HPIMAGE_HOSTS` 顺序调整为 `cn.bing.com`、`global.bing.com`、`www.bing.com`。
  2. **图片地址硬编码到不可达主机**：接口返回相对 `urlbase` 原来统一拼成 `https://www.bing.com/th?...`，当 `www.bing.com` 不可达时壁纸与图库缩略图全部加载失败。现新增 `bingHostUrl()`，接口解析（`parseBingGalleryPayload`）、`bingAbsoluteHostPath()`、`bingUhdUrl()`、`bingGalleryThumbUrl()` 全部按当前可用主机生成地址；`loadBingWallpaperCache()`、`normalizeBingGalleryItems()`、`normalizeBingPick()` 会把旧缓存里的 `www.bing.com` 地址自动改写到当前可用主机；两页竞速若切换主机也会统一改写后去重。
- 同步更新 README 说明与版本号至 1.9.93。
- 验证：无头 Chromium 真实网络实测 14/14 通过（当前环境 `www.bing.com` 挂起、`cn.bing.com` 可用：初始化抓取从约 16s 降至约 0.5s，15 张图库与缩略图 / UHD 原图全部指向 `cn.bing.com` 并实际加载成功 3840×2160，点击卡片切换首页背景正常，旧缓存 `www.bing.com` 地址自动迁移为 `cn.bing.com`，0 JS 异常）；屏蔽 `cn.bing.com` 的降级测试 3/3 通过（自动回退到 `global.bing.com` 且图片可加载）。
- 仅打包 `dist/iNewTab-1.9.93.zip` 并删除 1.9.92 旧包。

## v1.9.92

- 首页右键菜单「背景设置」图标由 `i-refresh` 更换为新增的 SVG 衣服图标 `#i-shirt`（T 恤轮廓，`stroke-width="1.8"`，与其他菜单图标风格一致）。
- 同步更新 README 说明与版本号至 1.9.92。
- 验证：无头 Chromium 加载扩展实测右键菜单「背景设置」使用 `#i-shirt`、图标可见且尺寸/颜色正常，点击仍直达外观设置 → 背景设置，0 JS 异常。
- 仅打包 `dist/iNewTab-1.9.92.zip` 并删除 1.9.91 旧包。

## v1.9.91

- 检查更新发现新版本时，结果区改为**同时显示**「国外下载（GitHub）」与「国内下载（蓝奏云）」两张下载卡片，不再只列出与最高版本一致的来源。
- 无法连接 GitHub 时，「国外下载」标题后追加红色文字「（无法连接）」（`.update-download-offline`，`#e03e3e`），卡片置灰为不可点击状态（`div.is-offline`，无 `href` / `download` / 下载箭头，`aria-disabled="true"`），第二行提示「暂时无法连接，请检查网络后重试」；蓝奏云无法连接时同样以红色「（无法连接）」标注，保持双源入口同时可见。
- 某个更新源尚未返回时先展示为 `is-pending` 占位卡片（第二行「正在检测下载源…」），待结果返回后自动更新为可点击卡片或红色「无法连接」态；两源均正常时两张卡片均为可点击直链/跳转。
- 新增 `.update-download-offline`、`.update-download-card.is-offline` / `.is-pending` 样式；新增 `updateDownloadSources(state)` 同时构建两个来源条目。
- 同步更新 README 说明与版本号至 1.9.91。
- 验证：无头 Chromium 加载扩展实测 26/26 通过，0 JS 异常 / console.error——GitHub 慢速失败 + 蓝奏云成功（先 pending 双卡 → 最终「国外下载（无法连接）」红色 `rgb(224, 62, 62)`、置灰不可点击、meta 提示正确，国内卡片完整可跳转且密码复制区存在）、GitHub 成功 + 蓝奏云失败（国内显示红色「（无法连接）」）、双源均成功（无 offline 备注、顺序与大小/密码信息正确）、已是最新版本（无卡片）、双源失败（错误提示）；截图确认置灰卡片与红色备注布局。
- 仅打包 `dist/iNewTab-1.9.91.zip` 并删除 1.9.90 旧包。

## v1.9.90

- 重做检查更新下载界面为参考图样式：`.update-download-card` 卡片（浅色圆角背景 + 左侧蓝色圆形地球图标 `#i-globe` + 中间两行文字 + 竖向分割线 + 右侧下载图标 `#i-download`，悬停高亮、图标微动）。第一行分别显示「国外下载」「国内下载」；第二行显示当前文件名、版本号与大小（GitHub 使用 Release 资源 `size` 格式化为 MB；蓝奏云使用文件列表返回的 `size` 如 `3.2 M` 归一化为 `3.2 MB`；未知时显示「大小未知」）。蓝奏云卡片第二行额外显示可点击的「密码 94ws」，点击复制到剪切板并 Toast 提示「复制完成」，不会触发卡片跳转。
- GitHub 保留直链直接下载：卡片 `href` 指向解析出的 Release ZIP 或 `main` 源码包直链，带 `download` 属性，点击由浏览器直接下载。
- 蓝奏云移除全部直链相关代码：删除 `resolveLanZouDownloadLink()` / `resolveLanZouDirectWithRetry()` / `openLanZouDownloadTab()` / `startLanZouDirectDownload()`、`LANZOU_DIRECT_URL_TTL_MS`、`directUrl` / `directUrlAt` / `lanZouFile` 字段与 `.update-download-direct` 按钮；`background.js` 删除 `OPEN_LANZOU_DOWNLOAD` 消息处理与 `normalizeLanZouDownloadUrl()` / `LANZOU_DOWNLOAD_TAB_CLOSE_MS`；`manifest.json` 移除 `lanzou_update` 规则并删除 `dnr-lanzou.json`，同步清理 `scripts/package-crx.sh`、`.vscode/tasks.json`、README 引用。蓝奏云检查仅保留文件夹页面解析与文件列表（含大小）读取，获取版本/大小后用于卡片展示，点击卡片跳转 `https://jjian.lanzouq.com/b0kpntfve`。
- 同步更新 README 说明与版本号至 1.9.90。
- 验证：无头 Chromium 真实蓝奏云 + mock GitHub 端到端 15/15 通过——两张卡片顺序与文案（`国外下载` / `国内下载`）、GitHub 第二行 `iNewTab-1.9.81.zip · v1.9.81 · 3.2 MB`、蓝奏云第二行 `iNewTab-1.9.81.zip · v1.9.81 · 3.2 MB · 密码 94ws`、图标/分割线/下载图标、卡片高度 82px、无云盘直链 DOM 及 `/fn` / `ajaxfiles.php` 请求、点击密码剪切板为 `94ws` 且 Toast「复制完成」不跳转、点击蓝奏云卡片新标签跳转文件夹页面、点击 GitHub 卡片实际下载 ZIP（15,651,166 字节）、0 JS 异常 / console.error；截图确认布局与参考图一致。
- 仅打包 `dist/iNewTab-1.9.90.zip` 并删除 1.9.89 旧包。

## v1.9.89

- 蓝奏云下载卡片的 `.update-download-main` 右侧新增密码显示区 `div.update-download-pwd`（仅国内下载卡片显示，GitHub 卡片不显示），展示「密码 94ws」（读取 `LANZOU_FOLDER_PWD`）；点击或键盘 Enter / 空格即可复制 `94ws` 到剪切板并弹出「已复制密码：94ws」Toast，复制后短暂显示绿色复制态（1.2 秒恢复）；点击密码区域会阻止事件冒泡与默认跳转，不会打开蓝奏云页面或新标签。
- `.update-download-main` 改为两列网格（左侧名称/文件名，右侧密码块垂直居中），新增 `.update-download-pwd` 等样式；新增 `copyTextToClipboard()`（Clipboard API + `execCommand` 回退）、`copyLanZouPassword()`、`buildUpdatePasswordBox()`。
- 同步更新 README 说明与版本号至 1.9.89。
- 验证：无头 Chromium 真实蓝奏云 + mock GitHub 实测 10/10 通过——密码 div 位于 `.update-download-main` 内右侧（仅蓝奏云 1 个）、元素坐标在文件名右侧且垂直居中、点击后剪切板实际内容为 `94ws`、Toast 与复制态样式生效且 1.2 秒后恢复、点击不打开新标签、直链下载按钮仍正常下载 `iNewTab-1.9.81.zip`；0 JS 异常 / console.error；截图确认布局。
- 仅打包 `dist/iNewTab-1.9.89.zip` 并删除 1.9.88 旧包。

## v1.9.88

- 排查并修复蓝奏云「直链下载」偶发失败：
  1. **直链缓存过期**：此前点击「直链下载」直接使用检查更新时缓存的直链，蓝奏云直链有时效，等待一段时间后打开的是失效地址；现记录直链解析时间 `directUrlAt`，超过 `LANZOU_DIRECT_URL_TTL_MS = 45000`（45 秒）或后台打开失败时自动重新解析直链并更新按钮 `data-direct-url` / `title` 后再触发下载。
  2. **CDN 域名白名单过窄**：蓝奏云直链域名会轮换，`background.js` 原先仅允许 `lanrar.com / lanzouc.com / lanzouq.com`，遇到 `lanzoux.com / lanzoui.com / lanzous.com / lanzouw.com / lanzouy.com / lanzouj.com / lanzou.com / ilanzou.com / woozooo.com` 等会被拒绝并显示「直链获取失败」；现统一放行全部蓝奏云系域名（仍拒绝其他域名）。
  3. **瞬时失败不重试**：新增 `resolveLanZouDirectWithRetry()`，直链解析失败自动重试 1 次（间隔 400ms），检查更新阶段失败也不再阻塞版本展示与页面入口；点击时仍会重新尝试；失败时通过 `console.warn` 输出具体原因。
  4. `extractQuotedJsVars()` 兼容单/双引号变量；后台下载标签页自动关闭时间由 12 秒放宽到 20 秒（`LANZOU_DOWNLOAD_TAB_CLOSE_MS = 20000`），避免慢网络下下载尚未触发就被关闭。
- 同步更新 README 说明与版本号至 1.9.88。
- 验证：无头 Chromium 真实蓝奏云 + mock GitHub 实测 10/10 通过——新增 CDN 域名 `developer4.lanzoux.com` / `x.lanzoui.com` 放行且拒绝非蓝奏云域名；检查成功提取 614 字符直链；首次点击下载 `iNewTab-1.9.81.zip`（3,387,323 字节）；把页面时间前移 60 秒模拟缓存过期后点击会重新请求 `/fn` 与 `ajaxfiles.php` 并重新解析直链、再次成功下载；后台标签页 20 秒后自动关闭；0 JS 异常 / console.error。
- 仅打包 `dist/iNewTab-1.9.88.zip` 并删除 1.9.87 旧包。

## v1.9.87

- 恢复蓝奏云直链提取并保留文件夹页面跳转：`fetchLanZouUpdateSource()` 读取文件夹列表（密码 `94ws`）获取最新版本后，调用 `resolveLanZouDownloadLink()` 经文件页 `/fn` → `ajaxfiles.php` downprocess 解析出直链并存入来源状态（失败不阻塞版本展示，仍保留云盘页面入口）。
- 国内下载卡片右侧新增「直链下载」按钮（`.update-download-direct`）：点击后使用已提取直链（缺失或失效时自动重新解析）通过后台 `OPEN_LANZOU_DOWNLOAD` 在后台标签页触发浏览器下载，Toast 提示「已开始下载 <文件名>」，后台标签页 12 秒后自动关闭；原卡片点击仍在新标签页跳转 `https://jjian.lanzouq.com/b0kpntfve`。
- 「直链下载」按钮 `data-direct-url` 与 `title` 保存/展示解析出的蓝奏云直链地址；检查更新时 LanZou 请求链恢复为 文件夹页 → `ajaxfolder.php` → 文件页 → `/fn` → `ajaxfiles.php`；样式新增 `.update-download-item` / `.update-download-direct`。
- 同步更新 README 说明与版本号至 1.9.87。
- 验证：无头 Chromium 真实蓝奏云 + mock GitHub 端到端 10/10 通过——检查后成功提取直链（约 614 字符 `lanrar.com` 直链并写入按钮）、主卡片仍跳转文件夹页面、点击「直链下载」实际下载 `iNewTab-1.9.81.zip`（3,387,323 字节）并 Toast 提示、后台下载标签页自动关闭、0 JS 异常。
- 仅打包 `dist/iNewTab-1.9.87.zip` 并删除 1.9.86 旧包。

## v1.9.86

- 「国内下载」链接改为直接跳转到蓝奏云文件夹页面 `https://jjian.lanzouq.com/b0kpntfve`：蓝奏云更新源 `fetchLanZouUpdateSource()` 仅读取文件夹文件列表用于版本比较（不再解析文件页 `/fn` 与 `ajaxfiles.php` downprocess 直链），`buildUpdateDownloadLink()` 中蓝奏云卡片 `href` 固定为文件夹页面、`target="_blank"`、`rel="noopener noreferrer"`，移除点击拦截与后台 `OPEN_LANZOU_DOWNLOAD` 下载流程；卡片尾部文案改为「前往下载」，保留文件名与「国内下载」标签。
- GitHub「国外下载」链接行为保持不变；移除不再使用的 `openLanZouDownloadTab` / `startLanZouUpdateDownload`，检查中蓝奏云状态文案改为「正在检查蓝奏云更新源…」。
- 同步更新 README 说明与版本号至 1.9.86。
- 验证：无头 Chromium 真实蓝奏云 + mock GitHub 实测 8/8 通过——双源展示、国内下载 `href` 为 `https://jjian.lanzouq.com/b0kpntfve` 且无 `download` 属性/文案「前往下载」、未再请求蓝奏云文件页 `/fn`/`ajaxfiles.php`、真实鼠标点击在新标签页跳转到该页面、不触发后台下载 Toast、GitHub 链接不变、0 JS 异常。
- 仅打包 `dist/iNewTab-1.9.86.zip` 并删除 1.9.85 旧包。

## v1.9.85

- GitHub 更新检查改用 `https://github.com/itongxue/iNewTab/releases/latest`：`fetchGitHubUpdateVersion()` 在 5 秒超时内跟随跳转读取页面，`parseGitHubReleaseVersion()` 优先从最终跳转地址 `/releases/tag/vX.Y.Z` 解析版本号，若 `response.url` 不可用则从页面 HTML 的 `/releases/tag/` 链接或标题 `Release vX.Y.Z` 中解析；不再请求 `raw.githubusercontent.com/.../manifest.json`。请求 404、无有效版本号、超时或网络失败时视为 GitHub 无响应，仅展示蓝奏云结果（原并行与 5 秒超时逻辑保持不变）。
- GitHub 下载地址解析 `resolveGitHubDownloadLink()`：新增 `normalizeGitHubZipAsset()` 校验 HTTPS 与 `.zip` 后缀；优先匹配文件名版本与最新 Release 版本一致的 ZIP 资源，若 Release 标签版本与资源文件名版本存在偏移（如 tag v1.9.17 对应 `iNewTab-1.9.18.zip`）则取该 Release 的首个 ZIP 资源；Releases 接口不可用或无 ZIP 时仍回退 `iNewTab-main.zip`。
- 同步更新 README 说明与版本号至 1.9.85。
- 验证：无头 Chromium 受控 mock 测试 11/11 通过（跳转地址解析、HTML 链接解析、标题解析、tag/资源版本偏移取 ZIP、GitHub 挂起时蓝奏云约 0.2s 先行展示且约 5.1s 收尾、无有效版本回退蓝奏云、两源失败、已是最新、确认不再请求 raw manifest、0 JS 异常）；真实网络实测浏览器请求 `releases/latest` 约 1.07s 返回并跳转 `releases/tag/v1.9.17`，模拟本地 v1.9.16 时正确显示「发现新版本 v1.9.17」并列出 `iNewTab-1.9.18.zip` 下载地址。
- 仅打包 `dist/iNewTab-1.9.85.zip` 并删除 1.9.84 旧包。

## v1.9.84

- 设置中心「检查更新」页脚：将「意见反馈」按钮改为 `Github主页` 链接（`#linkGithub`，`target="_blank"`，跳转 `https://github.com/itongxue/iNewTab`），点击在新标签页打开仓库页面；移除复制反馈邮箱的旧逻辑（`FEEDBACK_EMAIL`、`handleFeedbackCopy`、`copyTextToClipboard`）。
- 同步更新 README 说明，版本号升至 1.9.84。
- 验证：无头 Chromium 实测页脚链接文案为「Github主页」、`href` 与 `target/rel` 正确，点击后新标签页打开 GitHub 仓库地址，无 JS 异常。
- 仅打包 `dist/iNewTab-1.9.84.zip` 并删除 1.9.83 旧包。

## v1.9.83

- 检查更新改为双源并列展示：点击「检查更新」后并行检查 GitHub（国外下载）与蓝奏云（国内下载）两个更新源；发现比本地更高的版本时，结果区显示「发现新版本 vX，点击下方地址直接下载：」并列出可点击的下载地址卡片，不再自动下载或仅给出仓库链接。每个地址卡片包含来源标签（「国外下载」GitHub / 「国内下载」蓝奏云）、文件名与「点击下载」按钮，鼠标悬停高亮，展示完整直链在 `title`。
- GitHub 源：保留 5 秒超时读取 `main` 分支 `manifest.json` 版本号；新增 `resolveGitHubDownloadLink()` 解析 GitHub Releases（`api.github.com/repos/itongxue/iNewTab/releases`，4 秒超时）中与最新版本匹配的 `iNewTab-<版本>.zip` 资源地址，未匹配或接口不可用时回退到 `https://github.com/itongxue/iNewTab/archive/refs/heads/main.zip`（`iNewTab-main.zip`）；点击 GitHub 链接由浏览器直接下载。GitHub 无响应时蓝奏云结果可先行展示，5 秒超时后检查结束。
- 蓝奏云源：保持文件夹（密码 `94ws`）动态参数解析、取版本号最大文件并解析 `/fn` → `ajaxfiles.php` downprocess 直链；新增 `fetchLanZouUpdateSource()`，解析完成后立即列出「国内下载」地址；点击不直接页面跳转，而是经后台 `OPEN_LANZOU_DOWNLOAD` 在后台标签页执行直链反爬验证并触发下载（12 秒后自动关闭该后台标签页），Toast 提示「已开始下载 <文件名>」。
- 版本比较按两源中最高版本为准，仅列出与该最高版本一致的下载来源；两源均无新版本显示「当前已是最新版本（vX）」；两源均失败显示「检查更新失败，请检查网络后重试」；检查期间按钮禁用并显示检查状态，完成后恢复并 Toast 反馈。
- UI：`#updateResult` 由 `<p>` 改为 `<div>`，新增 `.update-result-head`、`.update-download-list`、`.update-download-link`、`.update-download-tag.is-github/.is-lanzou`、`.update-download-action` 等样式；README / CHANGELOG / 版本号同步更新到 1.9.83。
- 验证：无头 Chromium 真实网络 + 受控 mock 端到端 21/21 通过——双源同版本显示国外/国内两个地址、GitHub Release 资源匹配与源码包回退、蓝奏云真实直链解析并点击实际下载 `iNewTab-1.9.81.zip`（3,387,323 字节）、点击 GitHub 实际下载源码包（15,651,166 字节）、后台下载标签页自动关闭、GitHub 挂起 5 秒期间蓝奏云约 194ms 先行展示且总耗时约 5.1 秒、两源失败错误提示、无新版本提示、版本不一致仅列最高版本来源；0 JS 异常 / console.error；截图确认列表样式。
- 仅打包 `dist/iNewTab-1.9.83.zip` 并删除 1.9.82 旧包。

## v1.9.82

- 检查更新：GitHub 清单请求超时改为 5 秒（`GITHUB_UPDATE_TIMEOUT_MS = 5000`）；5 秒内无响应、请求失败或返回无效版本时自动改用蓝奏云备用更新源 `https://jjian.lanzouq.com/b0kpntfve`（密码 `94ws`），检查期间显示「GitHub 无响应，正在检查备用更新源…」。
- 蓝奏云备用源解析：新增 `parseLanZouFolderRequest()` / `fetchLanZouFolderEntries()` / `fetchLanZouLatestPackage()` / `resolveLanZouDownloadLink()`，抓取文件夹页解析动态 `fid/uid/puid/t/k` 参数并 POST 文件夹接口（支持分页，最多 10 页），从 `name_all` 中按 `iNewTab-<版本>`（兼容 `.zip`）取版本号最大文件；与本地版本比较，较新时解析文件页 `/fn` → `ajaxfiles.php` downprocess 接口得到直链（`dom + /file/ + url + downtool`），较旧或相同提示「当前已是最新版本」。
- 直接下载：新增 `dnr-lanzou.json` 静态 DNR 规则（针对 `jjian.lanzouq.com/ajaxfiles.php` 设置 `Origin: https://jjian.lanzouq.com` 与 `Referer: https://jjian.lanzouq.com/`，否则蓝奏云返回的直链会报 `Error : Time Out`）；`background.js` 新增 `OPEN_LANZOU_DOWNLOAD` 消息，校验 HTTPS 及蓝奏云域名（`lanrar.com` / `lanzouc.com` / `lanzouq.com`）后在后台标签页打开直链让浏览器执行反爬验证并触发下载，12 秒后自动关闭该标签页（`LANZOU_DOWNLOAD_TAB_CLOSE_MS = 12000`）；结果区显示「发现新版本 vX，已开始下载 iNewTab-X.zip」并 Toast 提示，解析或打开失败显示下载失败提示；GitHub 正常命中新版本时仍保持原有 GitHub 链接文案。
- 打包/校验：`scripts/package-crx.sh`、`.vscode/tasks.json`、`README.md` 同步纳入并校验 `dnr-lanzou.json`。
- 验证：无头 Chromium 真实网络端到端 11/11 通过——GitHub 失败立即回退蓝奏云并判断最新；GitHub 挂起 4.3s 仍在等待、约 5.6s 回退（5 秒超时生效）；模拟本地 1.9.80 发现 v1.9.81 并实际下载 `iNewTab-1.9.81.zip`（3,387,323 字节）到本地，后台下载标签页出现后自动关闭且无残留；两处源均失败报错；GitHub 正常返回 v1.9.99 保持原链接文案；0 JS 异常 / console.error。
- 仅打包 `dist/iNewTab-1.9.82.zip` 并删除 1.9.81 旧包。

## v1.9.81

- 正计时结束后开始按钮文字由「重新开始」改为「开始」（`renderTimerControls` 中 `finished` 标签改为「开始」，title 为「点击重新开始计时」），点击或按开始快捷键仍会清空分段并重新计时。
- 新增计时器快捷键自定义：「页面工具 → 时钟」新增「计时器快捷键」设置区（开始 / 分段 / 结束三行 + 「恢复默认」按钮 `#timerKeyResetBtn`）；点击绑定按钮（`#timerKeyStartBtn/#timerKeyLapBtn/#timerKeyEndBtn`）进入捕获态（「请按新按键…」），按下新按键即可绑定（`Esc` 或点击外部取消，输入框/修饰键组合忽略）；默认值 `start: Space`、`lap: Enter`、`end: Delete`（显示 Space / Enter / Del）；如新按键已被其他动作占用则自动与对方互换并 Toast 提示「已绑定 …（与「…」互换）」；绑定保存到 `localStorage['inewtab.clockPrefs.v1'].timerKeys`，刷新后保持。
- 全局键盘逻辑改为按绑定匹配：开始快捷键（默认 Space）开始 / 暂停 / 继续 / 结束后重新开始；分段快捷键（默认 Enter，新增）仅在正计时计时中记录分段（暂停时无操作）；结束快捷键（默认 Del / Delete，兼容 Backspace）长按 1 秒触发倒计时重置或正计时结束，松开对应按键结束长按；输入框聚焦时不触发；T / F / Esc 等全局快捷键保留。按钮 title / aria-label、页面底部快捷键提示（`clockShortcutHint`）随绑定实时更新。
- 验证：无头 Chromium 实测 38/38 通过（默认显示 Space/Enter/Del、捕获/ Esc 取消/外部点击取消、绑定 K 存盘与 Toast、冲突互换开始↔分段、恢复默认、绑定 K/J/L 刷新后持久化、自定义快捷键开始/暂停/分段/长按结束/重新开始、旧默认键 Space/Enter/Delete 改绑后失效、默认 Space 开始 / Enter 分段 / 长按 Delete 结束、结束后按钮文字「开始」、提示同步、0 JS 异常）；截图确认设置界面布局。
- 仅打包 `dist/iNewTab-1.9.81.zip` 并删除 1.9.80 旧包。

## v1.9.80

- 分段按钮：`#timerLapBtn` 仅在正计时「计时中」（`status === 'running'`）可用，暂停时禁用（`disabled`，透明度降低、`cursor: not-allowed`），提示改为「计时已暂停，继续计时后才可记录分段」；`recordTimerLap()` 同步收紧为仅 `running` 可记录，避免暂停状态误记录分段。
- 结束按钮长按 1 秒：正计时「结束」（`#timerResetBtn`）与倒计时「重置」统一复用 `timerResetHold`（1000ms 红色进度圈）：单击 / 普通 Enter / 空格不再生效，必须鼠标（指针）按住满 1 秒（或长按 `Delete` / `Backspace` 键 1 秒）才触发；`onComplete` 按模式分支：倒计时 `resetTimer()`，正计时 `finishStopwatchSession()`（停止计时并把最后一段计入分段）；正计时仅在计时中 / 已暂停时可开始长按，结束 / 待开始状态按钮禁用；提前松手进度圈逆时针退回。
- 移除全屏状态下隐藏 `.timer-reset-btn.is-end-btn .timer-reset-ring` 的 CSS 规则，正计时结束按钮在全屏时同样显示长按进度圈；按钮 title / aria-label 与帮助文案、`README` 使用说明同步更新为「长按 1 秒结束（或长按 Delete 键）」及「暂停时分段禁用」。
- 验证：无头 Chromium 实测（鼠标与键盘真实事件）计时中分段可用、暂停后分段按钮 disabled 且点击无效；单击「结束」不生效；鼠标按住 0.45s 显示 `is-holding` 且未结束、约 1.2s 后 finished 且最后一段入列；重新开始后短按 Delete 0.35s 不结束、长按约 1 秒结束并记录最后一段；全屏样式下进度圈 display 非 none；倒计时单击重置无效、长按 1 秒重置成功；0 JS 异常 / console.error；24/24 通过。
- 仅打包 `dist/iNewTab-1.9.80.zip` 并删除 1.9.79 旧包。

## v1.9.79

- 必应壁纸图库弹窗（`#bingGalleryModal`）新增批量下载：标题栏新增「批量下载」按钮（`#bingGallerySelectBtn`，再次点击「退出选择」）；进入多选模式后卡片右上角显示圆形勾选框（隐藏当前壁纸勾选角标），点击卡片改为勾选/取消（不切换壁纸），工具条 `#bingGallerySelectBar` 实时显示「已选 N 张」，支持「全选 / 取消全选」与「下载所选（N）」（下载中显示 `下载中 x/N…` 并禁用相关按钮）。批量下载逐张 `fetch` 对应 UHD 原图（`item.url`，`_UHD.jpg`）为 Blob 后经临时 `<a download>` 保存，文件名使用图片标题：清理 `\ / : * ? " < > |` 与控制字符、合并空白、去除末尾点/空格、超 80 字符截断；同一批重名自动追加 ` (2)`、` (3)`…；标题为空回退 `必应壁纸-日期`；按 MIME 决定 `.jpg/.png/.webp/.avif` 扩展名；完成后 Toast 反馈成功/部分失败数量。
- 图片右键下载：在图库任意卡片上右键弹出自定义菜单 `#bingGalleryContextMenu`（显示图片标题 + 「下载原图」菜单项），点击后同样下载该张 UHD 原图并以图片标题命名；菜单自动避开视口边缘，Esc 仅关闭菜单不关闭弹窗，点击外部 / 滚动 / 窗口失焦或缩放时关闭；图库空白处右键不弹出菜单，也不会误触发首页右键菜单或长按进入编辑模式；选择模式下右键同样可下载单张。
- 关闭弹窗 / 应用壁纸时重置选择模式、清空已选并隐藏右键菜单；更新弹窗提示文案说明批量下载与右键下载用法。
- 验证：无头 Chromium 实测进入选择模式、勾选/全选/取消全选、选择模式下点击不应用壁纸、批量下载 2 张（同标题自动重命名 ` (2)`、内容对应原图、请求地址为 `_UHD.jpg`、完成 Toast）、退出选择清空状态；右键显示自定义菜单（标题正确、位于视口内、不弹出首页菜单）、Esc 仅关菜单、点击「下载原图」得到 `第二张壁纸.jpg` 且内容为原图、无标题回退 `必应壁纸-2026-12-25.jpg`、空白处右键无菜单；0 JS 异常 / console.error；截图确认选择模式与右键菜单样式。
- 仅打包 `dist/iNewTab-1.9.79.zip` 并删除 1.9.78 旧包。

## v1.9.78

- 首页分页指示条（`.pager` 内 `.pager-dot::before`）高度由 `7px` 调整为 `4px`（宽度保持普通 7px / 激活 22px，圆角胶囊形），`.pager` 容器高度 24px 与间距不变。
- 验证：无头 Chromium 实测 `.pager-dot::before` 计算高度为 4px（普通与 `.is-active` 状态一致），`.pager` 高度仍为 24px，0 JS 异常。
- 仅打包 `dist/iNewTab-1.9.78.zip` 并删除 1.9.77 旧包。

## v1.9.77

- 首页右上角设置按钮（`#openDrawer` / `.icon-glass`）悬浮效果调整：移除 `translateY(-2px)` 上移，改为齿轮图标 `.ico` 旋转（`transition: transform 0.5s cubic-bezier(0.22, 1, 0.36, 1)`，`:hover .ico { transform: rotate(90deg) }`），背景由 `rgba(11, 20, 34, 0.28)` 加深为 `rgba(11, 20, 34, 0.48)`，图标颜色由 `#fff` 略变暗为 `#d7e0ee`；`:active` 改为 `scale(0.95)`。
- 全屏时钟页面右上角新增齿轮设置按钮 `#clockSettingsBtn`（`.icon-glass.immersion-settings-btn`，复用同款悬浮旋转 / 变暗样式，固定定位 `top: clamp(14px, 2.6vh, 28px); right: clamp(16px, 2vw, 28px); z-index: 8`）；点击关闭全屏时钟并调用 `openDrawer('siteTools', { scrollTo: 'clock' })` 直达设置中心「页面工具 → 时钟」，浏览器全屏状态下按钮同样显示且点击后自动退出全屏打开设置。
- 台历日历页面右上角同样新增齿轮设置按钮 `#calendarSettingsBtn`（同款样式与位置）；点击关闭日历并直达「页面工具 → 时钟」。
- 「页面工具」面板在 `scrollTo: 'clock'` 时保持在内容顶部（时钟卡片为面板首项，完整可见）；设置访问密码锁定时仍先显示解锁界面，解锁后按 `pendingDrawerTab` / `pendingDrawerScrollTo` 直达。
- 验证：无头 Chromium 实测首页齿轮悬浮后按钮 rect 不变（top=20 不动）、背景 alpha 0.28→0.48、图标颜色变为 `rgb(215, 224, 238)`、齿轮 transform 为 90° 旋转矩阵且 transition 0.5s；时钟页面右上角按钮位于 (top≈20.8, right≈1254.4)，悬浮旋转 90°、按钮不上移，点击后抽屉在「页面工具」tab、`#panelSiteTools` 激活、`#homeClockCard` 完整可见（顶部 84px > 内容区顶部 62px）且时钟已关闭；日历页面右上角按钮同样位于右上角、悬浮旋转，点击后同样直达「页面工具」且时钟卡片可见、日历关闭；在浏览器全屏（`document.fullscreenElement === #clockView`）中点击该按钮仍可退出全屏并打开设置；0 JS 异常；截图确认时钟 / 日历右上角齿轮与抽屉页面。
- 仅打包 `dist/iNewTab-1.9.77.zip` 并删除 1.9.76 旧包。

## v1.9.76

- 分段面板布局：`.timer-lap-panel` 由文档流改为绝对定位悬挂在 `.timer-clock` 下方（`.timer-clock { position: relative }`、面板 `position: absolute; top: calc(100% + clamp(8px, 1.6vh, 14px)); left: 50%; transform: translateX(-50%); z-index: 4; overflow: hidden`），新增分段只向下增长高度，`.clock-style.timer-clock` 与数字表盘 / 控制按钮的位置和高度完全不变；新增 `syncTimerLapPanelFit()` 按面板 top 与视口底部实时设置 `max-height`（`.timer-lap-list` 允许收缩并内部滚动），并在 `renderTimerLapList()` 与窗口 `resize` 时调用，避免面板超出屏幕。
- 全屏下查看分段详情：浏览器全屏时仅渲染全屏元素内部节点，新增 `mountTimerLapModalInFullscreen()` / `restoreTimerLapModalFromFullscreen()`，`openTimerLapModal()` 在 `isClockFullscreen()` 时把 `#timerLapBackdrop` 与 `#timerLapModal` 临时挂载进 `#clockView`（以注释节点记录原位置），关闭弹窗 / 退出全屏流程（`resetImmersionDom()`、`closeImmersionView()`）时还原回 `body`；全屏中点击「更多」可正常显示详情弹窗，关闭按钮、遮罩、Esc 行为保持正常。
- 最短 / 最长段落配色：新增 `timerLapExtremes()` 与 `timerLapTone()`（至少 2 段且时长不完全相同才区分，最短在所有段中取最小值、最长取最大值，并列同时着色；全部相等不着色）。紧凑列表 `.timer-lap-row` 与详情弹窗 `.timer-lap-detail-row` 添加 `is-fastest`（整行绿色：紧凑面板 `#3ddc84`，白底弹窗 `#188038`，含段号、用时、备注文字 / 备注输入框文字与占位符）与 `is-slowest`（整行红色：紧凑面板 `#ff6b6b`，白底弹窗 `#d93025`）。
- Excel 导出保留字体颜色：`buildTimerLapSheetXml()` 为最短段行所有单元格加 `s="1"`、最长段行加 `s="2"`；新增 `timerLapStylesXml()` 生成 `xl/styles.xml`（3 个字体：普通、绿色 `FF188038`、红色 `FFD93025`；cellXfs 0/1/2 分别对应普通 / 绿色 / 红色并 `applyFont="1"`），并写入 `[Content_Types].xml` 的 styles override 与 `xl/_rels/workbook.xml.rels` 的 styles 关系（rId2）。
- 验证：无头 Chromium 实测 1280×800 下开始正计时并连续记录 5 段：`.timer-clock` 高度始终 310.40px、数字表盘 top/高度不变，分段面板 top 恒为 559.99px、高度由 96.30px 逐段增长到 224.30px（bottom 656.29→784.29），未超出视口且不遮挡控制按钮；紧凑列表与详情弹窗均按实际最短（第 5 段 00:00.116 绿色）与最长（第 4 段 00:00.383 红色）着色，其余保持默认；导出的 `.xlsx` 通过 ZIP/XML 校验并经 openpyxl 读取确认第 4 段整行字体 `FFD93025`、第 5 段整行字体 `FF188038`（含备注列）；真实进入浏览器全屏（`document.fullscreenElement === #clockView`）后点击「更多」，弹窗与遮罩挂载到 `#clockView` 内居中可见（顶部 164px、底部 640px 均在视口内、中心命中弹窗）、5 行齐全且配色正确，全屏中关闭按钮可关闭并还原 DOM 至 `body` 且保持全屏，再次打开后全屏 Esc 退出全屏、再按 Esc 关闭弹窗并还原；0 JS 异常；截图确认紧凑列表、全屏弹窗与配色。
- 仅打包 `dist/iNewTab-1.9.76.zip` 并删除 1.9.75 旧包。

## v1.9.75

- 页面工具 → 时钟新增「默认打开页面」下拉框（`#homeClockDefaultViewSelect`）：可选「翻页时钟」（`time`，默认）/「计时器」（`timer`），偏好保存在 `localStorage` 的 `inewtab.clockPrefs.v1` 的 `defaultView` 字段；点击首页左上角时间打开全屏时钟时按该设置进入对应页面，全屏内临时切换（`T` 键 / 右下角切换按钮）不会修改默认值。
- 计时中首页时间右上角红点指示：新增 `#clockTimerDot`（`.clock-timer-dot`，位于 `#clockTime` 右上角，红色 `#ff3b30` 带脉冲动画，`aria-hidden`、`pointer-events: none`）；仅在计时器状态为「计时中」（`timerState.status === 'running'`，正计时与倒计时均适用）时显示，开始计时立即出现，暂停 / 结束 / 重置 / 切换模式 / 倒计时归零后隐藏；由 `syncHomeTimerIndicator()` 在 `renderTimerControls()` 中同步，同时更新 `#clockTime` 的 `aria-label` 与标题提示（计时中显示「计时进行中，点击进入计时器」）。
- 计时进行中点击首页时间（包括关闭过渡中经 `handleClosingImmersionClick` 重新打开）直接进入计时器页面，不受默认打开页面设置影响；暂停 / 未计时时仍按默认打开页面。
- 验证：无头 Chromium 实测设置中下拉框存在且默认「翻页时钟」；切到「计时器」后 localStorage 保存 `{"style":"flip","defaultView":"timer"}`，点击首页时间进入计时器（`is-timer-mode`、计时器可见、快捷按钮显示「时间」），全屏内切回时间后关闭重开仍按默认进入计时器；切回「翻页时钟」后进入翻页时钟；启动正计时后首页时间右上角出现红点（`rgb(255, 59, 48)`、约 8.8px、覆盖右上角）且标题/aria 提示计时中，此时默认是翻页时钟仍直接进入计时器并保持计时中；暂停后红点隐藏、点击按默认进入翻页时钟；倒计时计时中同样显示红点；切换模式回到未开始后红点隐藏；0 JS 异常；截图确认设置项与红点位置。
- 仅打包 `dist/iNewTab-1.9.75.zip` 并删除 1.9.74 旧包。

## v1.9.74

- 正计时新增「分段」功能（位于「开始」与「重置」之间）：
  - 计时中点击「分段」（`.timer-lap-btn` / `#timerLapBtn`）记录当前段用时（毫秒精度），下方自动出现分段列表容器 `#timerLapPanel`（默认隐藏、有记录后显示），顶部显示「总用时」与「平均每段」，列表按最新在前默认只展示最新 5 条，每条显示段号、该段用时与备注（如有）；
  - 列表右上角「更多」打开详情弹窗 `#timerLapModal`（白色模态框，遮罩/关闭按钮/Esc/点击遮罩均可关闭，Esc 优先只关闭弹窗不影响全屏时钟）：顶部显示总用时、平均每段、分段数；列出全部段落，每段可填写备注（`input.timer-lap-note-input`），备注同步回紧凑列表；「导出 Excel」按钮生成并下载真实 `.xlsx`（自实现无压缩 ZIP + Office Open XML，包含总用时、平均每段、分段数以及每段序号 / 分段用时 / 累计用时 / 备注，含 XML 转义）；
  - 正计时下「重置」按钮文字改为「结束」（`#timerResetLabel`），单击立即结束计时并把当前最后一段计入分段（状态变为「正计时 · 已结束」，开始按钮变「重新开始」，列表保留供查看/备注/导出）；再次点击「重新开始」会清空分段重新计时；切换倒计时会清空分段并恢复「重置」长按 1 秒与倒计时输入；分段按钮仅在正计时可见，倒计时隐藏。
- 修复 CSS：删除误插入的 `.timer-mode-switch { visibility: hidden; ... }` 规则，保证暂停后正计时 / 倒计时切换按钮可见可点击。
- 验证：无头 Chromium 实测开始后「分段」可用、连续记录 6 段（下方仅显示第 6~2 段）再点「结束」自动追加第 7 段（列表显示第 7~3 段、状态正计时已结束、按钮变重新开始）；「更多」弹窗显示全部 7 段且总用时/平均每段一致；修改备注（含 `<&>` 特殊字符）同步到紧凑列表；导出 `.xlsx` 并通过 ZIP/XML 校验（5 个部件均合法 XML，含总用时、平均每段、第 1~7 段与特殊字符转义备注）；Esc 只关闭弹窗；重新开始清空分段并显示第 1 段；切换倒计时后分段按钮与面板隐藏、重置恢复长按；0 JS 异常；截图确认紧凑列表与详情弹窗布局。

## v1.9.73

- 计时器「开始 / 暂停」按钮彻底去除长按控件残留：`#timerStartBtn` 不再带 `.timer-hold-btn` 类（仅保留重置按钮的长按进度圈），按钮默认 `title` 改为「点击开始计时」；运行中单次点击立即暂停（`pauseTimer()`），暂停后再点击继续；README 中关于计时器暂停需长按 1 秒的旧说明同步改为点击 / 空格立即暂停。
- 验证：源码与 `dist/iNewTab-1.9.73.zip` 中 `timerStartBtn` 仅绑定 `click`，运行态点击立即暂停并冻结毫秒，再点击继续；`timerPauseHold` / 暂停进度圈无残留；0 JS 异常。

## v1.9.72

- 计时器暂停改为单击即生效：移除暂停长按逻辑（`timerPauseHold`、`TIMER_PAUSE_HOLD_MS`、暂停进度圈 `#timerPauseRingPath` 及相关样式与绑定）；「开始 / 暂停」按钮点击时运行中直接调用 `pauseTimer()`，其余状态调用 `handleTimerStart()`；空格键在计时中单按立即暂停、再按继续；重置按钮仍保持长按 1 秒生效。按钮 `title` 与底部快捷键文案同步改为「点击暂停（或按空格）」「空格 开始 / 暂停」。
- 计时器内所有按钮、下拉框、输入框完全移除 outline：新增 `.timer-clock button/select/input` 及其 `:focus` / `:focus-visible` 的 `outline: none; outline-offset: 0`；删除原 `.timer-mode-btn/.timer-action-btn/.timer-select/.timer-input` 的 `:focus-visible` 外框与输入框聚焦边框/蓝色光晕规则，其余页面样式不受影响。
- 验证：无头 Chromium 实测启动后单击暂停按钮 44ms 内进入「正计时 · 已暂停」且数字冻结，再点击继续；空格单按立即暂停/继续；快速点击重置不会误重置；8 个计时器按钮/下拉/输入框（含 `:focus-visible`）计算样式 `outline-style: none`、`outline-width: 0px`；0 JS 异常。

## v1.9.71

- 全屏计时器表盘改为「数字」样式（参考截图）：移除计时器内的翻页卡片结构，改为纯数字 `HH:MM:SS` 排列；数字与毫秒均为纯白色（`#fff`），粗圆体字（`ui-rounded` / SF Pro Rounded / Arial Rounded MT Bold 等回退），圆点冒号为灰蓝色（`#90a7be`），整体字号响应式 `clamp(54px, min(15.5vw, 25vh), 248px)`。
- 秒的右下角新增毫秒显示 `.000`（`#timerMsNum`，字号为数字的 0.22em、底部对齐、等宽数字，附 `.` 前缀），同时适配正计时与倒计时；倒计时初始显示 `00:05:00.000`。计时器完成时的脉冲动画改为数字光晕。
- 计时器引擎由 200ms 定时器改为 `requestAnimationFrame` 逐帧刷新（`startTimerLoop` / `stopTimerLoop` / `tickTimerState`），按 `elapsedMs()` 拆分为时/分/秒/毫秒；`renderTimerDigits()` 仅写入发生变化的文本节点，移除旧的 `flipCards.timer` 与 `currentTimerSeconds()`。
- 验证：无头 Chromium 实测数字与毫秒均为 `rgb(255,255,255)`、字号 198.4px、无翻页卡片；毫秒位于秒组右下侧（底部差 3.9px）；正计时初始 `00:00:00.000`，启动 1.3s 后为 `00:00:01.281` 且 150ms 后毫秒继续变化；倒计时初始 `00:05:00.000`；390×844 窄屏无横向溢出；0 JS 异常；截图确认桌面与移动端布局。

## v1.9.70

- 面板关闭自动清除分类高亮：`hideNavBody()` 调用新增 `clearCategorySelection()`，将 `currentCategory` 置回 `-1`、`currentPage` 置 0，并移除所有 `.cat-tab` 的 `is-active` / `aria-selected="true"`；下次下滑鼠标滚轮重新从第一个分类第一页打开。
- 向上切换分类落在上一分类最后一页：`selectCategory()` 新增 `lastPage` 选项（按目标分类链接数与当前每页数量计算最后一页）；`wheelNavigate` 重构为通用 `navigateDirection(direction)`：向前到下一页/下一分类第一页，向后到上一页，位于第 1 页再向后则切到上一分类最后一页；从无选中状态向后则选最后一个分类并落在最后一页。
- 键盘左右方向键统一：`onGlobalKeydown` 与 `onCategoryTabKeydown` 的 `ArrowLeft` / `ArrowRight` 均调用 `navigateDirection()`，与滚轮一样支持分类内翻页、跨分类切页与上一分类末页；忽略按键自动重复 `event.repeat`；焦点在分类标签上时切换后焦点跟随当前高亮标签；`Home` / `End` 保持跳到首/末分类。
- 验证：无头 Chromium 实测关闭面板后高亮全部清除且下次滚轮打开第 1 分类第 1 页；从第 4 分类滚轮上滑到多页的第 3 分类最后一页（第 2/2 页），继续上滑逐页退回再切到第 2 分类；键盘 → 从未选中打开第 1 分类，→→ 翻页/切分类，多页分类 → 翻到第 2 页、再 → 切下一分类第 1 页，← 回上一分类最后一页；标签聚焦时方向键切换且焦点跟随；0 JS 异常。仅打包 `dist/iNewTab-1.9.70.zip` 并删除 1.9.69 旧包。

## v1.9.69

- 分类栏默认不高亮任何分类：`currentCategory` 初始值改为 `-1`，`buildCategoryTabs()` 仅在已选中（`>= 0`）时给对应 `.cat-tab` 添加 `is-active` / `aria-selected="true"`；未选中时首个标签仅保留 `tabIndex=0` 供键盘聚焦，移除 init 中自动预选密码分类与自动弹出解锁框的逻辑。
  - 首次向下滚动滚轮高亮第一个分类并展开面板（向上滚动高亮最后一个分类）；点击某个分类高亮该分类；键盘方向键从无选中状态同样可开始选择；`stepCategory()` 与 `onTilePointerDown()` 补齐 `-1` 兜底。
- 滚轮切换严格单次节流：移除 90ms 步进冷却与 110ms 手势间隔常量，改为 `WHEEL_IDLE_RESET_MS = 100` 的锁定/空闲解锁机制。每次滚轮事件都通过 `armWheelIdleReset()` 重置 100ms 计时器；一次连续滚动（无论一格/多格、鼠标滚轮或触摸板惯性）只触发一次翻页或分类切换，必须停止滚动满 100ms 后才允许下一次切换。
- 验证：无头 Chromium 实测初始无 `.cat-tab.is-active` 且 `aria-selected` 全为 false；首次滚轮向下高亮第 1 个分类并展开面板；连续 8 次 20ms 间隔滚轮事件仅切换 1 次；滚动期间 30ms 间隔追加事件全部被忽略，停止 150ms 后可再次切换；触摸板小增量累计仅触发 1 次；单次超大 delta 只前进一步；点击分类只高亮被点击项；重载后恢复无高亮；滚轮向上从未选中状态高亮最后一个分类；0 JS 异常。已仅打包 `dist/iNewTab-1.9.69.zip` 并删除 1.9.68 旧包。

## v1.9.68

- 「每日必应壁纸」图库弹窗的「重新抓取」按钮（`#bingGalleryRefreshBtn` / `.bing-gallery-refresh`）及错误态「重新抓取」按钮点击后，通过顶部 Toast 简洁反馈结果：
  - 成功：顶部居中绿色正常态提示「已更新 15 张必应壁纸」（按实际返回张数）；
  - 失败：顶部居中错误态提示「抓取失败，请检查网络后重试」；
  - 抓取中按钮仍保持禁用 + 「抓取中…」+ 图标旋转，完成后恢复；旧壁纸列表与弹窗内错误区块逻辑不变。
- 验证：无头 Chromium + fetch 模拟实测点击后按钮进入加载态，300ms 后顶部 Toast 文案/样式/位置正确（`left+width/2 = 视口中心`，`top≈10px`）；模拟网络失败时显示红色错误 Toast 并保留 15 张卡片；0 JS 异常；截图确认。

- 打包流程调整：按用户要求，此后仅生成 ZIP，不再打包 CRX；`scripts/package-crx.sh` 已移除签名/CRX 生成步骤（仅保留语法校验与 ZIP 打包），`dist/iNewTab-1.9.68.crx` 已删除，README 安装与打包说明同步更新。

## v1.9.67

- 首页展开的磁贴面板 `.nav-body.is-open` 改为底部对齐：下边框始终位于 `.category-tabs` 上边框上方 **40px**（`NAV_BODY_TABS_GAP = 40`），不再与搜索框下边框保持固定 90px 间距。
  - 新增 `navSpaceMetrics()` 计算面板可用纵向空间：上界为 `.search-shell` 下边框（面板上边框不得越过），下界为分类栏上边框上方 40px。
  - 新增 `syncNavBodyPosition()`：按面板实际高度动态写入 `margin-top`，余量留在搜索框与面板之间；内容过高时 `margin-top` 归零使上边框贴住搜索框下边框。`estimateAutoRows()` / `layoutGrid()` 的行数与磁贴尺寸也改为按该可用空间计算，移除 CSS 固定 `margin-top: 90px`。
  - `layoutGrid()`、空分类渲染、`revealNavBody()`、窗口 resize 及分类栏 `ResizeObserver`（换行导致高度变化时）都会重新布局并同步面板位置。
- 验证：无头 Chromium 实测 1280×800 / 1280×720 / 1440×900 / 1024×640 / 1280×1080 下 `tabs.top - navBody.bottom` 均为 40px，`navBody.top >= searchShell.bottom`（最小间距 15.75px @1024×640，无重叠），网格底边与面板底边一致；0 JS 异常；截图确认分页点位于 40px 间距带内。

## v1.9.66

- 首页搜索框 `.search-shell` 默认距离视口顶部固定为 **120px**：`.stage` 内边距改为 `padding: 120px 28px 96px`（原 `clamp(102px, 12.6vh, 140px)` 随视口高度浮动），并移除 `max-height: 800px / 720px` 媒体查询里对 `.stage` 的 `padding-top: 84px / 80px` 覆盖，保证各窗口高度下默认顶部距离一致；编辑模式 `--search-offset` 仍在此基础上叠加，默认值 0 不变。
- 验证：无头 Chromium 实测默认 `.search-shell` 的 `getBoundingClientRect().top === 120`（1280×800 / 1280×720 / 1440×900 均一致）；编辑模式拖动偏移后刷新保持、复位回 120；0 JS 异常。

## v1.9.65

- 背景设置中「遮罩浓度」「聚焦后遮罩浓度」「聚焦后背景模糊」合并到**同一行** `.bg-overlay-settings`，三项统一改为数字输入框：新增 `#overlayInput`（0–100%，整数，默认 0，替代原 `#overlayRange` 滑块与 `#overlayValue`）；`#focusOverlayInput`（0–100%，默认 10）、`#focusBlurInput`（0–20px，默认 2）保持不变并同行排列。
- 逻辑统一：`normalizeUi` 对 `overlay` 改为 0–100 整数限幅（旧滑块档位值 0–90 原样沿用）；`setBackgroundFocusValue()` 改为通用 `BACKGROUND_VALUE_FIELDS` 配置处理三项（输入中非法标红 `is-invalid` / `aria-invalid`，失焦或提交恢复原值，`overlay` 与 `focusOverlay` 取整、`focusBlur` 保留 1 位小数）；`syncBackgroundFocusControls()` 同步三个输入框；移除旧档位滑块代码（`OVERLAY_STEPS`、`STEPPED_RANGES`、`syncSteppedRange`、`ensureRangeSteps`、`nearestStep*`、`updateSliderFill` 及滑块 DOM / 绑定）；设置中心提示文案同步说明三项默认值与聚焦放大效果。
- 验证：无头 Chromium 实测三项均为 `type=number` 且桌面端同一行（输入框 top 一致）；输入 35 / 45 / 6.5 后 `--overlay=0.35`、`--focus-overlay=0.45`、`--focus-blur=6.5px` 并持久化，刷新后保持；真实点击聚焦输入非法值 101 后按 Tab 失焦自动恢复原值并清除标红；恢复默认外观回到 0 / 10 / 2；0 JS 异常；截图确认布局。

## v1.9.64

- 「每日必应壁纸」图库弹窗标题行新增「重新抓取」按钮（`#bingGalleryRefreshBtn`，位于关闭按钮左侧 `.bing-gallery-head-actions` 内，带刷新图标）：点击调用 `loadBingGalleryModal({ force: true })`；加载中按钮禁用、文案变为「抓取中…」、图标旋转（`.is-loading`），完成后恢复并刷新 15 天列表与缓存。
- 图库壁纸统一使用必应 **UHD 高清原图**：新增 `bingUrlbaseFromUrl()` / `bingUhdUrl()` / `bingGalleryThumbUrl()`，`parseBingGalleryPayload()` 解析出 `item.url = urlbase + '_UHD.jpg'`、`item.thumbUrl = urlbase + '_640x360.jpg'`（缩略图仅用于弹窗卡片预览）；`normalizeBingGalleryItems()` 与 `normalizeBingPick()` 将旧缓存 / 已选中的 `1920x1080` 地址自动升级为 `_UHD.jpg`；选择图库壁纸时直接引用远程 UHD 原图，不经过本地压缩，**不受「压缩背景图片」开关影响**。
- 弹窗提示文案更新为「均为高清原图，不受『压缩背景图片』开关影响」。
- 验证：无头 Chromium 实测缓存 15 条 `url` 全部 `_UHD.jpg`、缩略图均为 `_640x360.jpg`；标题行按钮可见且位于关闭按钮左侧；点击后请求发出时按钮禁用 / 文案「抓取中…」/ `aria-busy=true`，完成后恢复为「重新抓取」并保持 15 张；开启「压缩背景图片」后从图库选择历史日期，首页背景与预览均为 `https://www.bing.com/th?id=…_UHD.jpg`（非 `data:image`）、`ui.bingPick.url` 为 UHD 地址、`customWallpaper` 未变；模拟旧缓存 1920×1080 地址刷新后自动恢复为 UHD 展示与背景；0 JS 异常；截图确认。

## v1.9.63

- 首页编辑模式支持调整搜索框 `.search-shell` 垂直位置：
  - 编辑模式下 `.search-shell` 显示蓝色虚线框与「↕ 上下拖动调整位置 · 双击复位」提示、`ns-resize` 光标；按住上下拖动实时通过 CSS 变量 `--search-offset`（`.search-shell { margin-top: var(--search-offset) }`）移动，进入文档流后磁贴面板 `.nav-body` 仍自动保持距搜索框下边框 90px。
  - 新增 `uiSettings.searchOffset`（默认 0，`normalizeUi` 限幅 `SEARCH_OFFSET_MIN=-80` ~ `SEARCH_OFFSET_MAX=300`）；`clampSearchOffset()` 按舞台顶边内边距、分类栏顶部与搜索框高度动态限制（上不压顶栏、下不挡分类栏并保留至少一行磁贴空间）；拖动结束 / 双击复位 / 恢复默认外观时持久化，`applySearchOffset()` 在 `applyUiState`、窗口 resize 与分类栏尺寸变化时重新应用；`refreshHomeLayoutForSearchOffset()` 在位置变化后重新计算网格行数。
  - 交互：`bindSearchOffsetEvents()` 绑定 pointerdown/move/up/cancel、编辑模式下捕获阶段拦截搜索框 click（不聚焦输入框 / 不触发搜索聚焦 / 不跳转引擎菜单）、双击（两次未移动点击 ≤320ms）复位、拖动中按 `Esc` 取消并还原、窗口失焦取消；退出编辑模式自动结束拖动；编辑横幅文案补充搜索框拖动说明。
- 验证：无头 Chromium 实测进入编辑模式显示虚线框与提示；拖动 +120px 后 `.search-shell` 上移 120px、`--search-offset:120px`、磁贴面板间距保持 90px、输入框未聚焦且未进入搜索聚焦、toast 与 `uiSettings.searchOffset=120` 正确；向上拖动限幅到 -49px（搜索框顶部 64px 不压顶栏）；双击复位为 0；拖动 +90px 退出并刷新后保持；拖动中按 Esc 取消还原到 90px 且仍处编辑模式；恢复默认外观回到 0；0 JS 异常；截图确认。

## v1.9.62

- 背景设置新增「压缩背景图片」滑动开关（`#compressWallpaperToggle`，复用 `.switch` 样式，默认关闭）：对应 `uiSettings.compressWallpaper`（`DEFAULT_UI.compressWallpaper = false`，`normalizeUi` 仅 `true` 时开启，恢复默认外观回到关闭）。
  - 关闭时（默认）：本地上传壁纸经 `readUncompressedWallpaper()` 校验可解码后按原图 data URL 保存，不再压缩；自定义壁纸弹窗提示同步为按原图保存。
  - 开启时：沿用 `compressWallpaper()` 等比压缩为最大边 2560px 的 JPEG 再保存；提示文案与开关切换 toast 同步更新（`updateCustomWallRow()` / `syncCompressWallpaperToggle()`）。
- 验证：无头 Chromium 实测默认开关关闭且可见、提示为按原图保存；上传 1.6MB PNG 后存储为 `data:image/png;base64,…` 且长度与原文件 base64 完全一致（2161566）；开启开关后上传同一图片存储为 `data:image/jpeg;base64,…`（533587，明显压缩）；开关状态与提示刷新后保持；0 JS 异常；截图确认布局。

## v1.9.61

- 「每日必应壁纸」图库弹窗尺寸放大并居中：`.link-editor.bing-gallery-modal` 宽 `clamp(680px, 50vw, 980px)`、高 `50vh`（约屏幕一半，flex 布局使 5 列 × 3 行卡片铺满弹窗，小屏 ≤760px 回退为 `calc(100vw - 24px)` 自适应高度）；卡片改为自适应行高保持 16:10 左右比例。
- 必应图库改为**增量抓取 + 过期清理**：
  - `fetchBingGalleryToday()` 新的一天只请求缺失的新壁纸：第一页请求条数按缓存最新日期到今天的差值计算（通常 `idx=0&n=1` 仅 1 次请求，本地已有前 14 天不重复抓取），仅当按最新日期统计的连续 15 天窗口覆盖不足（首次使用或多日未打开）时才补抓 `idx=7&n=8` 第二页；合并去重后按日期从新到旧只保留最近 15 天，超过窗口的旧壁纸自动删除。
  - 若用户当前正选中（`ui.bingPick`）的壁纸被移出 15 天窗口，则保留并写入缓存 `pinned` 列表、标记 `pinned: true`；弹窗顶部新增「已固定的历史壁纸」条（`#bingGalleryPinned`）显示该卡片与「已固定」角标及当前选中勾选；`releaseUnusedBingPinned()` 在用户换掉壁纸（切换其他壁纸 / 选中其他历史日期 / 恢复默认等调用 `persistUiNow()` 的时机）与初始化时自动删除该固定记录。
  - 当天已成功抓取的缓存继续直接复用不请求接口；抓取失败仍不写缓存、下次继续抓取，弹窗保留「重新抓取」。
- 验证：无头 Chromium 实测 1440×900 弹窗 720×450 居中（宽高恰为视口一半）、15 张 5 列、小屏 390px 宽无横向溢出；模拟新的一天（缓存 15 天为昨日及之前、选中最早一张）刷新后仅 1 次接口请求（`idx=0&n=1`）、新缓存为今日起连续 15 天、旧选中图移入 `pinned` 且 `pinned: true`、首页背景保持该图、弹窗显示 15 张 + 顶部「已固定的历史壁纸」带「已固定」及选中勾选；选择其他历史日期后 `pinned` 清空，切到其他壁纸后同样清空；同日刷新 0 次请求；0 JS 异常。

## v1.9.60

- 点击「每日必应」缩略图不再直接切换壁纸，改为打开「每日必应壁纸」图库弹窗（`#bingGalleryModal` / `#bingGalleryBackdrop`）：
  - 展示最近 **15 天**必应壁纸，按日期从新到旧排序（`enddate` 作为日期标签，`dateKey` 降序），CSS Grid **每行 5 张**（`.bing-gallery-grid`）；每张卡片左下角显示图上标题与简介（`.bing-card-title` / `.bing-card-desc`），左上角日期角标、当前选中项右上角勾选；点击卡片调用 `applyBingGallerySelection()` 设为背景壁纸并关闭弹窗，选中当日最新图时 `ui.bingPick = null`（继续跟随每日更新），选中历史日期则保存 `ui.bingPick`（`normalizeBingPick` 校验并写入 `uiSettings`）；主磁贴缩略图、首页背景与背景预览均使用当前选中图。
  - 抓取：`fetchBingGalleryPage(idx, count)` 依次尝试 `www.bing.com` / `cn.bing.com` / `global.bing.com` 的 `HPImageArchive.aspx`（8 秒超时），`fetchBingGalleryToday()` 依次抓取 `idx=0&n=8` 与 `idx=7&n=8` 两页（必应单次最多 8 张，重叠 1 张合并去重后刚好 15 天），`parseBingGalleryPayload()` 解析全尺寸 `_1920x1080` 与缩略图 `_640x360`（`urlbase`）；成功结果连同当天日期写入 `localStorage['inewtab.bingGallery.v1']`，当天内直接使用缓存不再调用接口；失败或不足 15 张不写缓存，下次打开继续抓取；弹窗内显示加载骨架 / 错误提示与「重新抓取」按钮；成功后同步更新当日壁纸 `inewtab.bingWallpaper.v1` 并在需要时刷新首页背景与预览。
  - 初始化 `loadBingGalleryCache()` 读取缓存并在无当日缓存时触发一次后台抓取；Esc / 遮罩 / 关闭按钮 / 关闭设置中心均可关闭弹窗。
- 验证：无头 Chromium 实测真实接口抓取 15 天（2026-12-28 → 2026-12-14，降序、5 列、缩略图加载成功、标题简介位于左下角）、点击磁贴仅弹窗不换壁纸且不重复请求、选择历史日期后首页背景 / 预览 / 磁贴缩略图同步并持久化 `bingPick`、重新打开高亮选中项、选择当日最新恢复 `bingPick=null`、同日再次打开 0 次接口请求、模拟断网时展示错误且不写缓存、恢复后点击「重新抓取」成功加载并缓存，0 JS 异常；截图确认图库样式。

## v1.9.59

- 编辑模式提示条 `.edit-banner` 定位：新增 `syncEditBannerBottom()`，按 `categoryTabs.getBoundingClientRect().top` 计算 `bottom = innerHeight - rect.top + 4`，使提示条下边框始终位于 `.category-tabs` 上边框上方 **4px**；进入编辑模式、窗口 resize 及 `ResizeObserver(categoryTabs)` 时同步更新（适配分类栏换行与移动端底部间距）；CSS 默认 `bottom` 由 22px 改为 64px 作为兜底。
- 验证：无头 Chromium 实测 1440×900 与 390×844 下进入编辑模式后 `.category-tabs` 上边框与 `.edit-banner` 下边框间距均为 4px，0 JS 异常。

## v1.9.58

- 首页右键菜单「更换壁纸」改为「背景设置」，点击后 `openDrawer('appearance', { scrollTo: 'background' })` 直达「外观设置 → 背景设置」（`switchDrawerTab` 扩展 `scrollTo === 'background'`，额外支持锁屏解锁后按 `pendingDrawerScrollTo` 跳转）；不再触发 `cycleWallpaper()`。
- 设置中心「外观设置」面板标题「背景显示」统一更名为「背景设置」（`#backgroundSection` 卡片标题、帮助弹窗文案、README）。
- 验证：无头 Chromium 实测右键菜单第一项文案为「背景设置」、无「更换壁纸」，点击后设置中心打开并切到外观设置，`#backgroundSection` 滚动到 `.admin-content` 顶部且当前壁纸未被切换，0 JS 异常。

## v1.9.57

- 搜索引擎拖动改为「悬停让位、松手落位」：拖动期间不再实时改动 DOM 顺序，`engineDragState` 记录原始 `rows/rowIndex/origRects/step/dropIndex`；`updateEngineDropPreview()` 按指针越过其他行垂直中线计算落点，并用 `translateY` 预览——向下拖动时被经过的下方行整体上移一档（`-step`）、向上拖动时经过的上方行整体下移一档（`+step`），原行半透明占位同步平移到目标空位，行带 `transform 0.2s cubic-bezier(0.2, 0.8, 0.2, 1)` 过渡与 `.is-shifting` 高亮；`finishEngineDrag()` 松手后才按 `dropIndex` 重排 DOM 并保存，`Esc`/取消或关闭时 `clearEngineDropPreview()` 清除位移与样式；落位特效 `engineDropLand` 保留。
- 验证：无头 Chromium 实测拖动首行越过第二行时 DOM 顺序不变、第二行上移约 63.7px、原行占位下移对应距离；越过第三行时两行同时上移、占位下移两档；松手后顺序变为 `google → baidu → bing` 并播放落位特效；向上拖动时上方行下移让位，按 Esc 取消后顺序与 transform 全部还原；0 JS 异常；截图确认让位效果。

## v1.9.56

- 搜索引擎列表拖动跟随鼠标：`engineDragState` 记录 `startX/startY/ghost`，新增 `createEngineDragGhost()` 克隆当前 `.engine-manage-row` 为 `.engine-drag-ghost`（固定定位、同宽高、`pointer-events: none`、`aria-hidden`、z-index 9999），拖动中按指针位移更新 `transform: translate(dx, dy) scale(1.02)`，原行保留为半透明占位（`.is-dragging`）并继续按位置换位；松手 / 取消 / Esc 时移除副本；新增 `.engine-manage-row.engine-drag-ghost` 白色背景、蓝色描边与悬浮阴影样式。
- 验证：无头 Chromium 实测拖动中副本存在且坐标随鼠标位移（5,12 → 20,30）、原行占位、跨行后顺序换位且有 FLIP 动画、松手副本移除并播放落位特效、Esc 取消移除副本，0 JS 异常；截图确认悬浮行样式。

## v1.9.55

- 背景显示壁纸区调整：`WALLPAPERS` 移除「雪山银河」（`galaxy`），替换为「每日必应」（`bing`）并排在最后、紧邻「自定义壁纸」左侧；旧版 `uiSettings.wallpaperId === 'galaxy'` 自动迁移为 `bing`（`normalizeUi`）。
- 每日必应壁纸：`BING_WALLPAPER_ENDPOINTS` 依次请求 `https://www.bing.com` / `https://cn.bing.com` / `https://global.bing.com` 的 `HPImageArchive.aspx?format=js&idx=0&n=1&mkt=…`，`parseBingWallpaperPayload()` 解析 `images[0].url / urlbase` 并统一 HTTPS；`localDateStamp()` 按本地日期缓存到 `localStorage['inewtab.bingWallpaper.v1']`，`fetchBingWallpaperToday()` 当天已缓存不发请求、失败保留旧缓存 / `assets/wallpapers/galaxy.jpg` 兜底，`refreshBingWallpaper()` 刷新缩略图并在选中每日必应时同步首页背景与 `#bgPreviewImage` 预览；初始化与点击每日必应时触发；壁纸块新增「每日更新」角标（`.wallpaper-tile.is-daily`）。
- 自定义壁纸改为弹窗：原内联 `.custom-wall-panel` 从背景显示卡片移出，迁入 `#customWallModal`（复用 `.link-editor.cat-mini-modal` 弹窗样式，含 `#customWallBackdrop`、`#customWallClose`、`#customWallCancelBtn`）；点击「自定义壁纸」磁贴或 `customWallRow` 的「更换」调用 `openCustomWallModal()`；上传本地图片或应用图片链接成功后自动关闭弹窗；支持 Esc（`handleAppModalEscape`）、点击遮罩、关闭按钮关闭；关闭设置中心时一并收起。
- 验证：无头 Chromium 实测必应接口返回与缓存一致（当日 `OHR.GwaliorTemple…`）、磁贴顺序与缩略图正确、选中每日必应后 `#bgPreviewImage` 与激活背景层均为当日壁纸、自定义壁纸弹窗开关 / 非法链接标红 / 链接应用 / 加载本地文件 / 更换按钮 / 遮罩关闭均正常、旧 `galaxy` 迁移到每日必应、0 JS 异常。

## v1.9.54

- 所有拖动排序场景（首页磁贴编辑模式拖动、设置中心网站管理列表行拖动、外观设置搜索引擎列表拖动）加入换位与落位特效：
  - 换位：`cancelSortFlips()/snapshotSortRects()/animateSortFlip()` 在每次插入导致顺序变化时用 FLIP（`translate` 旧位置 → 0，260ms `cubic-bezier(0.2, 0.8, 0.2, 1)`，WAAPI id `sortFlip`）让被挤动 / 换位元素平滑滑到新位置；磁贴换位时图标弹跳高亮（`.is-swapping` / `tileSwapBump`）、原槽位脉冲（`tileSlotPulse`）；搜索引擎行换位时蓝色光环脉冲（`.is-swapping` / `engineSwapPulse`）；网站管理表格行换位时整行蓝色波纹（`flashNavRow()` WAAPI `rowFlash`）。
  - 落位：松手后目标元素播放落位特效——磁贴 `.is-dropped` / `tileDropLand`（放大回弹 + 蓝色光环）；搜索引擎行 `.is-dropped` / `engineDropLand`（缩放回弹 + 边框/背景高亮）；网站管理行 `flashNavRow(..., 'drop')`（更强蓝色波纹 + 轻微上浮回弹 `rowDropBounce`）。提交排序并重渲染后通过 `pulseTileLanding()` / `pulseEngineRowDrop()` / `pulseNavRowDrop()` 在新节点上补播；未改变顺序时原地播放；`prefers-reduced-motion` 下跳过。

## v1.9.53

- 首页 `.grid-area` 所在磁贴面板（`.nav-body`）展开 / 收起动画默认总时长由 0.8 秒改为 **0.5 秒**（先快后慢 `cubic-bezier(0.25, 0.46, 0.45, 0.94)`，分页点 `.pager` 同步改用 CSS 变量 `--nav-anim`，默认 0.5s）。
- 外观设置卡片顺序调整：搜索引擎卡片移至页面布局之上（顺序为 网站 Logo → 搜索引擎 → 页面布局 → 背景显示），标题「搜索引擎设置」改为「搜索引擎」。
- 外观设置 → 页面布局新增「展开 / 收起动画时长」数字输入框（`#navAnimInput`，单位秒，范围 0.1–3，步进 0.1，默认 0.5），对应 `uiSettings.navAnimSec`（`normalizeUi` 限幅并保留 1 位小数）；`navAnimMs()` 供 `revealNavBody()` / `hideNavBody()` 的 WAAPI 使用，`applyNavAnimDuration()` 同步 `--nav-anim`；输入非法数值时标红，失焦 / 变更时恢复原值；「恢复默认外观」回到 0.5 秒。

## v1.9.52

- 所有页面禁止双击 / 多击鼠标选中元素：`body` 全局 `user-select: none`（输入框与可编辑区保留 `text`），并在 `document` 捕获阶段拦截 `mousedown`（`event.button === 0 && event.detail > 1`）时 `preventDefault()`，覆盖首页、设置中心、弹窗、锁屏与沉浸时钟；输入框内双击同样不再选中文字，但可正常输入与拖选。

## v1.9.51

- 设置中心小标题（`.admin-content .panel-heading h3`、`.admin-content .section-head h3`，如「网站 Logo」「页面布局」「时钟」等）前添加伪元素蓝色竖条（`::before`，宽 2px、高 1em 与字体高度一致、`#2f78ff`），标题文字同步改为蓝色 `#2f78ff`；`.admin-top` 顶栏文字样式不变。

## v1.9.50

- 设置中心「网站管理」工具栏移除「编辑导航」按钮（含其 DOM、`els.navEditModeBtn` 引用与点击事件）；进入编辑模式仍可通过页面右键菜单「编辑导航」、右击磁贴或空白处长按右键约 0.6 秒。

## v1.9.49（2026-12-28）

**移除背景模糊与聚焦透明度调节；聚焦后遮罩浓度 / 模糊改为同一行数字输入框；搜索框聚焦时背景放大 1.2 倍。**

### 变更
- `newtab.html`：背景显示移除「聚焦背景透明度」（`#focusRange` / `#focusValue`）与「背景模糊」（`#blurRange` / `#blurValue`）滑块，保留「遮罩浓度」10 档滑块；新增 `.bg-focus-settings` 同一行两个数字输入框：`#focusOverlayInput`（聚焦后遮罩浓度，0–100%，默认 10）与 `#focusBlurInput`（聚焦后背景模糊，0–20px，默认 2），附说明文案。
- `css/newtab.css`：
  - 根变量改为 `--focus-overlay: 0.1` 与 `--focus-blur: 2px`（移除 `--bg-blur` / `--focus-alpha`）。
  - `.bg-layer` 普通状态固定 `filter: blur(0px) saturate(1.05)`、`transform: scale(1.02)`；`body.search-focus .bg-layer` 为 `filter: blur(var(--focus-blur, 2px)) saturate(1.05)`、`transform: scale(1.2)`，并给 `filter` / `transform` 增加平滑过渡。
  - `.focus-veil` 聚焦态透明度改用 `var(--focus-overlay, 0.1)`；背景预览同步模拟聚焦态（图片放大 1.2 倍、模糊 `--focus-blur`、聚焦遮罩 `--focus-overlay`）。
  - 新增 `.bg-focus-settings` / `.bg-focus-field` / `.bg-focus-input` 等一行两列数字输入框样式。
- `js/newtab.js`：
  - `DEFAULT_UI` 移除 `blur`、`focusTransparency`，新增 `focusOverlay: 10`、`focusBlur: 2`；`normalizeUi()` 忽略旧字段并对新字段做 0–100 / 0–20 范围校验与默认值回退。
  - `STEPPED_RANGES` 仅保留 `overlayRange`；`applyOverlayAndBlur()` 写入 `--overlay`、`--focus-overlay`、`--focus-blur`；新增 `syncBackgroundFocusControls()` 与 `setBackgroundFocusValue()`（输入时即时生效并防抖保存，非法值标红并在失焦 / 变更提交时恢复原值）；`renderAppearanceControls()` 与 `bindAppearanceEvents()` 接入两个新输入框。
- 同步更新 README 与版本号至 `1.9.49`。

### 验证
- 无头 Chromium 14 项断言全过：旧模糊 / 聚焦透明度控件已移除且保留遮罩滑块；两个数字输入框默认 10 / 2、同一行对齐且无溢出；普通背景 `blur(0px)`、缩放 1.02、聚焦遮罩隐藏；预览模拟聚焦态（1.2 倍、2px、0.1）；点击聚焦搜索框后首页背景缩放 1.2、模糊 2px、遮罩 0.1；失焦后恢复 1.02 / 0px / 隐藏；改为 35% 与 5.5px 后预览与聚焦态同步生效；非法值 150 标红不生效并在失焦后恢复 35；刷新后 35 / 5.5 持久化；旧存储 `blur:18 / focusTransparency:0` 被忽略并回退默认 10% / 2px、原遮罩浓度 30% 保留；0 JS 异常；截图确认设置卡片与聚焦 / 失焦效果。README/CHANGELOG 更新，打包 dist/iNewTab-1.9.49.crx/.zip（旧 1.9.48 已删，1.9.18_副本.zip 未动），清理临时文件与进程。

---

## v1.9.48（2026-12-28）

**自定义壁纸支持本地上传（含推荐尺寸提示）与图片链接；名言警句支持内容字数档位与包裹符号（默认「」）。**

### 变更
- 外观设置 → 背景显示：
  - `newtab.html`：壁纸区新增 `.custom-wall-panel`（`#customWallPanel`）：`#uploadWallBtn` 上传本地图片按钮 + 推荐尺寸提示「推荐尺寸：1920×1080 及以上（16:9 横图效果最佳）」；`#wallpaperUrlInput` 图片链接输入框 + `#wallpaperUrlApplyBtn`「应用链接」按钮；自定义行增加 `#customWallLabel`、`#customWallStatus` 显示来源（本地图片 / 图片链接 / 未设置）。
  - `css/newtab.css`：新增 `.custom-wall-*` 面板、上传行、尺寸提示、URL 输入行与出错高亮样式。
  - `js/newtab.js`：新增 `normalizeWallpaperUrl()` / `isWallpaperUrl()`，`normalizeUi()` 允许 `customWallpaper` 为 `data:image/…` 或 `http(s)` 链接（非法回退 `null`）；新增 `verifyWallpaperImageUrl()`（8 秒超时、加载校验）与 `handleWallpaperUrlApply()`（校验链接、显示「应用中…」、失败标红 toast 并保留原壁纸、成功后保存并应用，支持回车）；`updateCustomWallRow()` 同步来源标签 / 状态与链接输入框；本地图片上传逻辑与压缩保持不变，`#uploadWallBtn` 与 `#replaceWallBtn` 均可触发文件选择。
- 页面工具 → 名言警句：
  - `newtab.html`：新增 `#homeQuoteLengthSelect`（20 / 25 / 30 / 35 / 40 字，默认 20）与 `#homeQuoteWrapSelect`（`「」` 默认 / `“”` / `『』` / 自定义）；自定义时显示 `#quoteWrapCustomRow` 及左右符号输入框 `#homeQuoteWrapOpenInput` / `#homeQuoteWrapCloseInput`（各最多 2 个字符）；首页与预览包裹符号默认改为「」并增加 ID；内容提示与占位文案改为动态。
  - `css/newtab.css`：新增 `.quote-wrap-custom-control`、`.quote-wrap-symbol-input`、`.quote-wrap-sep` 样式。
  - `js/newtab.js`：`quote` 偏好新增 `maxLength`（默认 20，校验为 20/25/30/35/40）、`wrapStyle`（默认 `corner`）、`wrapOpen` / `wrapClose`（默认 「 / 」）；`sanitizeQuoteList()` 按存储上限 40 字保留，`getQuoteList()` 按当前字数档位过滤自定义名言（无可用项回退内置）并缓存列表引用；`parseQuoteLines(raw, maxLength)` 按当前档位校验并提示字数；`renderQuoteCount()` 提示超出当前档位未显示的自定义句数；`renderQuoteLengthUi()` 同步选择框、占位与提示；`resolveQuoteWrap()` / `applyQuoteWrapMarks()` / `syncQuoteWrapControls()` 实现预设与自定义包裹符号并同步首页与预览；切换字数或包裹符号即时保存并在刷新后恢复。
- 同步更新 README 与版本号至 `1.9.48`。

### 验证
- 无头 Chromium + 本地 HTTP 图片服务 24 项断言全过：自定义壁纸面板控件与推荐尺寸提示存在；非法链接 / 404 链接被拒绝并标红且不改状态；有效图片链接应用成功、状态为「当前：图片链接」、首页背景图层与预览同步、刷新后保持；本地上传后状态为「当前：本地图片」、链接输入框清空、数据以 data:image 保存；名言字数选项与默认 20、包裹符号选项与默认「」；默认首页与预览均显示「」；切换 “”、『』、自定义《》三处（首页 / 预览 / 设置）同步；25 字名言在 25 档保存成功，切到 20 档后回退内置并提示「超过 20 字未显示」、保存被拒绝并提示行号，切到 30 档恢复显示；30 字名言在 30 档保存成功；刷新后字数 / 包裹符号 / 自定义名言全部恢复；非法偏好回退默认 20 与「」；0 JS 异常。README/CHANGELOG 更新，打包 dist/iNewTab-1.9.48.crx/.zip（旧 1.9.47 已删，1.9.18_副本.zip 未动），清理临时文件与进程。

---

## v1.9.47（2026-12-27）

**名言复制 tooltip 改为悬停立即显示，并移除「点击换一句」提示。**

### 变更
- `js/newtab.js`：
  - 删除 `QUOTE_COPY_TIP_DELAY_MS`、`showTimer` 及未使用的 `clearQuoteCopyTipTimers()`；`bindQuoteCopyTipEvents()` 的 `pointerenter` 直接调用 `showQuoteCopyTip()`，悬停即刻显示「复制」tooltip（移出后 260ms 宽限隐藏、名言与 tooltip 间移动不中断、点击复制变「已复制」等逻辑保持不变）。
  - `applyQuoteDisplayText()` 不再设置 `title = '点击换一句'`，改为移除 `title` 属性，无障碍标签精简为「名言警句：…」/「名言警句预览：…」。
- `newtab.html`：`#quoteWidget`、`#quoteWidgetPreview` 移除 `title="点击换一句"` 属性，悬停不再弹出浏览器原生提示。
- `css/newtab.css`：`.quote-copy-tip` 淡入淡出时长由 0.2s 缩短为 0.16s，出现更干脆。
- 同步更新 README 与版本号至 `1.9.47`。

### 验证
- 无头 Chromium：悬停 60ms 内 tooltip 即带 `is-visible` 且 `visibility: visible`、约 0.25 秒后完全不透明；`#quoteWidget` / `#quoteWidgetPreview` 均无 `title` 属性，页面无「点击换一句」提示；tooltip 位于名言正下方 8px 且水平居中；点击复制后 `navigator.clipboard.readText()` 等于当前名言、文案变「已复制」、约 1.8 秒后恢复「复制」；移出后延迟隐藏；点击名言仍切换下一句；0 JS 异常。README/CHANGELOG 更新，打包 dist/iNewTab-1.9.47.crx/.zip（旧 1.9.46 已删，1.9.18_副本.zip 未动），清理临时文件与进程。

---

## v1.9.46（2026-12-27）

**首页名言警句新增悬停 1 秒复制 tooltip。**

### 变更
- `newtab.html`：右上角名言容器外包一层 `.quote-anchor`（`#quoteAnchor`），名言按钮下方新增 `<span class="quote-copy-tip" id="quoteCopyTip">复制</span>`（绝对定位于名言正下方，不影响与设置按钮的 50px 间距）。
- `css/newtab.css`：新增 `.quote-anchor` 定位锚点与 `.quote-copy-tip` 样式（深色圆角胶囊 + 顶部小箭头，默认透明隐藏；`.is-visible` 淡入，`.is-copied` 绿色文字「已复制」）。
- `js/newtab.js`：
  - 新增 `QUOTE_COPY_TIP_DELAY_MS = 1000`、`QUOTE_COPY_TIP_HIDE_DELAY_MS = 260`、`QUOTE_COPY_TIP_COPIED_MS = 1800` 与 `quoteCopyTipState`。
  - `bindQuoteCopyTipEvents()`：悬停判定绑定在 `#quoteAnchor` 上（名言与 tooltip 视为同一区域），`pointerenter` 1 秒后显示 tooltip，提前移出或从名言移到 tooltip 的间隙内有 260ms 宽限；`pointerleave` 后延迟隐藏。
  - 点击 tooltip 调用 `copyQuoteTextToClipboard()`（优先 `navigator.clipboard.writeText()`，失败回退 `textarea + execCommand('copy')`）复制当前名言（含 API 返回的句子），成功后文字立即变为「已复制」并停留约 1.8 秒后恢复「复制」；复制失败时 toast 提示且不切换名言；点击 tooltip 不影响名言「点击换一句」。
  - 名言文字切换时重置「已复制」文案；设置中心关闭名言显示时立即隐藏 tooltip 并清理定时器。
- 同步更新 README 与版本号至 `1.9.46`。

### 验证
- 无头 Chromium 17 项断言全过：初始隐藏且文字「复制」、与设置按钮 50px 间距不变；悬停 500ms 未显示、约 1.3 秒后显示；tooltip 顶边距名言底边 8px 且水平居中；鼠标移到 tooltip 上保持显示；点击后文字变「已复制」且 `navigator.clipboard.readText()` 返回当前名言；点击 tooltip 不切换名言、点击名言仍切换下一句；移出后在「已复制」停留期仍可见、约 1.8 秒后隐藏并恢复「复制」；悬停 450ms 移出不显示；390×844 下 tooltip 完整位于视口内且无横向溢出；0 JS 异常；截图确认桌面「复制 / 已复制」与窄屏效果。README/CHANGELOG 更新，打包 dist/iNewTab-1.9.46.crx/.zip（旧 1.9.45 已删，1.9.18_副本.zip 未动），清理临时文件与进程。

---

## v1.9.45（2026-12-27）

**名言警句支持填入 API 接口；计时器重置按钮新增悬浮红色背景与长按 Delete 键重置。**

### 变更
- 名言 API 接口：
  - `newtab.html`：`#homeQuoteCard` 新增 `.quote-api-block`：启用开关 `#homeQuoteApiToggle`、接口地址 `#homeQuoteApiInput`、`#homeQuoteApiTestBtn`（保存并测试）、状态提示 `#homeQuoteApiStatus`、来源标记 `#quoteApiSourceText` 与说明文案。
  - `css/newtab.css`：新增 `.quote-api-*` 样式（输入行、状态加载 / 成功 / 失败配色、代码片段提示等）。
  - `js/newtab.js`：`quote` 偏好新增 `apiEnabled`（默认 `false`）、`apiUrl`（默认 `''`，仅接受 `http://` / `https://`，非法回退空），`sanitizeQuotePrefs()` 兼容旧数据；新增 `fetchQuoteFromApi()`（8 秒超时、`cache: no-store`、HTTP 错误与网络错误提示）、`quoteTextFromApiPayload()`（支持纯文本与 JSON，按 `hitokoto/quote/content/text/sentence/q/joke/data/result/results/items` 等字段递归查找，兼容嵌套与数组）、`requestQuoteFromApi()` / `ensureQuoteApiLoaded()` / `handleQuoteApiCommit()`；启用后点击首页名言、预览或「预览下一句」请求接口取新句并同步两处，失败自动回退内置 / 自定义名言并保留错误状态；切换关闭 / 清空地址 / 更换地址都会重置 API 状态并恢复本地名言。
- 计时器：
  - `css/newtab.css`：`.timer-action-btn.timer-reset-btn:hover:not(:disabled)` 与 `.timer-reset-btn.is-holding` 背景变为红色 `#e5484d`、白色文字、红色边框与阴影。
  - `js/newtab.js`：全屏计时器界面内长按 `Delete` / `Backspace` 键（忽略输入框聚焦与组合键 / 自动重复）复用 `timerResetHold` 实现 1 秒长按重置，松键提前结束按逆时针退回；切换时间 / 计时器与关闭沉浸视图时取消长按控件；重置按钮提示补充 Delete 键说明。
- 同步更新 README（名言 API、计时器重置键与快捷键表）与版本号至 `1.9.45`。

### 验证
- 无头 Chromium + 本地 HTTP 测试服务器：29 项断言全过。
  - 名言 API：默认关闭且控件齐全；`/seq` 保存测试成功取第 1 句并同步首页 / 预览 / 持久化；点击预览取第 2 句、预览下一句取第 3 句（请求计数递增）；嵌套 JSON `data.content`、纯文本、数组 `q` 字段解析成功；HTTP 500 显示错误并回退本地且双处一致；非法 URL 拒绝且偏好不变；关闭开关恢复本地、再开启重新取句；清空地址关闭 API；刷新后启用自动取句、失败端点刷新回退本地；空 JSON 给出「未找到名言文本字段」错误。
  - 计时器：重置按钮默认非红色，悬浮后背景 `rgb(229, 72, 77)`，移开恢复；Delete 按住 430ms 进度圈进行中且按钮变红（holding），短按 <1s 不重置且进度圈退回；按住 1s 重置为未开始 / 00:00:00；重复键不打断；Backspace 同样可重置；输入框聚焦时 Delete 不重置；鼠标长按重置仍可用。
  - 0 JS 异常；截图确认 API 设置界面（默认 / 启用成功）与重置按钮悬浮红色状态。README/CHANGELOG 更新，打包 dist/iNewTab-1.9.45.crx/.zip（旧 1.9.44 已删，1.9.18_副本.zip 未动），清理临时文件与进程。

---

## v1.9.44（2026-12-27）

**设置中心「页面工具 → 名言警句」新增 `.quote-widget` 效果预览，支持自定义背景颜色、边框与文字阴影。**

### 变更
- `newtab.html`：
  - `#homeQuoteCard` 顶部新增 `.quote-preview` 预览区（`#quotePreviewStage`），内部仅放置一个复用 `.quote-widget` 样式的预览按钮 `#quoteWidgetPreview`（引号 `.quote-mark` + `#quotePreviewText`），点击预览可切换下一句。
  - 样式设置新增：背景颜色行（开关 `#homeQuoteBgToggle`、取色器 `#homeQuoteBgInput`、色值 `#homeQuoteBgValue`）、边框行（开关 `#homeQuoteBorderToggle`、颜色 `#homeQuoteBorderInput` 与取值显示、粗细选择 `#homeQuoteBorderWidthSelect` 1–4px）、文字阴影行（`#homeQuoteShadowSelect`：无 / 轻微（默认）/ 中等 / 明显）。
- `css/newtab.css`：
  - `.quote-widget` 默认外观改为**无背景颜色、无边框、无毛玻璃与盒阴影**，仅保留轻微文字阴影（`--quote-text-shadow` 默认 `0 1px 8px rgba(0,0,0,0.32)`）；通过 CSS 变量 `--quote-bg`、`--quote-border-width`、`--quote-border-color`、`--quote-text-shadow` 应用自定义样式。
  - 新增 `.quote-preview-*` 预览舞台样式（深色渐变背景便于预览白色文字，预览内 `.quote-widget` 不受首页窄屏媒体查询压缩），以及 `.quote-style-*`、`.quote-border-width` 设置行样式（关闭时颜色输入与宽度选择禁用并降低透明度）。
- `js/newtab.js`：
  - `quote` 偏好新增 `bgEnabled`（默认 `false`）、`bgColor`（默认 `#0b1422`）、`borderEnabled`（默认 `false`）、`borderColor`（默认 `#ffffff`）、`borderWidth`（默认 `1`，限定 1–4）、`textShadow`（默认 `soft`，可选 `none/soft/medium/strong`）；`sanitizeQuotePrefs()` 校验并回退非法值，向后兼容旧配置。
  - 新增 `applyQuoteWidgetStyle()` 同时作用于首页 `#quoteWidget` 与预览 `#quoteWidgetPreview`；`updateQuoteText()` 同步更新两处文字、单 / 双行标记与无障碍标签；`applyQuotePrefs()` 隐藏首页时不影响预览；新增 `syncQuoteStyleControls()` 同步开关 / 颜色 / 粗细控件状态；新增各控件事件即时保存并预览。
- 同步更新 README 与版本号至 `1.9.44`。

### 验证
- 无头 Chromium 24 项断言全过：默认无背景（`rgba(0,0,0,0)`）、无边框（`0px`）、轻阴影 `rgba(0,0,0,0.32) 0 1px 8px`、无毛玻璃 / 盒阴影；设置卡片默认控件关闭且颜色 / 粗细禁用、阴影为轻微；预览区仅含 1 个 `.quote-widget`、与首页同文同款且完整位于预览舞台内；开启背景并改为 `#ff3366`、开启边框并改为 `#00e0a0` + 3px、阴影 none/strong/medium 均同步到首页与预览；双行同步；刷新后持久恢复；点击预览与「预览下一句」两处同步切换；隐藏首页名言不影响预览；非法存储值回退默认；390×844 设置抽屉无横向溢出；0 JS 异常；截图确认默认 / 自定义设置界面。README/CHANGELOG 更新，打包 dist/iNewTab-1.9.44.crx/.zip（旧 1.9.43 已删，1.9.18_副本.zip 未动），清理临时文件与进程。

---

## v1.9.43（2026-12-27）

**调整首页右上角名言警句容器与设置按钮的间距为 50px。**

### 变更
- `css/newtab.css`：`.topbar-right` 的 `gap` 由 `12px` 改为 `50px`；移除 `@media (max-width: 720px)` 中 `.topbar-right { gap: 8px; }` 覆盖，窄屏同样保持 50px 间距。
- 同步更新 README 与版本号至 `1.9.43`。

### 验证
- 无头 Chromium：1440×900、1024×768、390×844 下实测 `#quoteWidget` 右边缘到 `#openDrawer` 左边缘的水平间距均为 50px；设置按钮保持右上角原位置、名言容器在其左侧；0 JS 异常。

---

## v1.9.42（2026-12-27）

**消除磁贴面板显示 / 隐藏动画期间页面右侧出现的滚动条。**

### 变更
- `css/newtab.css`：`.stage` 新增 `overflow: clip`，裁剪 `.nav-body` 通过 `translateY` 移出视口底部时产生的可滚动溢出；面板滑动与淡入淡出动画保持不变，固定定位的 `.category-tabs` 与分页点不受影响，弹窗仍完整显示。
- 同步更新 README 与版本号至 `1.9.42`。

### 验证
- 修复前实测 1440×900 弹出动画中 `documentElement.scrollHeight` 由 900 增至 1005、收起时增至 1278，`clientWidth` 由 1440 变为 1425（出现 15px 右侧滚动条）。
- 修复后无头 Chromium 22 项断言全过：1440×900 / 1024×768 / 1366×650 / 390×844 四档视口下，初始、弹出中段、弹出完成、收起中段、收起完成时 `innerWidth === clientWidth`、`scrollHeight === clientHeight`、无横向溢出，分类栏始终可见；右键「添加网站」弹窗完整显示且面板保持展开；0 JS 异常；截图确认动画中段与窄屏效果。

---

## v1.9.41（2026-12-27）

**移除首页分类栏下方滑块，并修复面板展开时右键菜单操作导致面板收起 / 重播动画的问题。**

### 变更
- `js/newtab.js` / `css/newtab.css`：
  - 移除分类切换滑块：删除 `CATEGORY_INDICATOR_*` 常量、`positionCategoryIndicator()`、`#categoryIndicator`（`.cat-tab-indicator`）的创建与所有调用（分类选中、`resize` 重新定位等），以及对应 CSS 样式；分类激活态仅保留文字高亮。
  - `showContextMenu()` 为右键菜单「编辑导航 / 退出编辑模式」「添加网站」按钮添加 `data-keep-nav-open` 属性；`onDocumentClickHideNavBody()` 在面板已展开时忽略这些菜单按钮上的点击，使 `enterEditMode()` 中 `revealNavBody()` 因 `navBodyOpen === true` 直接返回，不收起也不重播 0.8 秒展开动画；非编辑状态下打开添加网站弹窗后，弹窗及其遮罩内的点击同样不收起面板。
- 同步更新 README（移除滑块描述、补充右键菜单保持面板展开说明）与版本号至 `1.9.41`。

### 验证
- 无头 Chromium：确认 DOM 中无 `#categoryIndicator` / `.cat-tab-indicator`，切换分类无滑块；面板展开时右键菜单点击「编辑导航」直接进入编辑模式（`is-editing`、编辑横幅可见、`is-open` 保持、无新增动画且无收起类）；点击「添加网站」打开弹窗期间 `#navBody` 保持 `is-open`、opacity 1、无动画，点击弹窗输入框不收起，保存后仍保持展开；点击分类栏以外空白处仍按 0.8 秒动画收起；0 JS 异常。

---

## v1.9.40（2026-12-27）

**新增首页「名言警句」容器（设置按钮左侧），支持页面工具开关、自定义内容、txt 导入、字体大小、颜色、单/双行显示与更多实用功能。**

### 变更
- `newtab.html`：
  - 顶栏右侧新增 `.topbar-right` 包裹 `#quoteWidget.quote-widget`（`button`，含 `.quote-mark` 引号装饰 + `#quoteText` 文字 + `.quote-mark-end`）与原有 `#openDrawer.icon-glass.open-drawer`，名言容器位于设置按钮左侧。
  - 「页面工具」面板新增 `#homeQuoteCard` 卡片：显示开关 `#homeQuoteVisibleToggle`、字体大小 `#homeQuoteSizeInput`（0.6–1.6 rem，默认 0.95）、文字颜色 `#homeQuoteColorInput` + `#homeQuoteColorValue`、显示行数 `#homeQuoteLinesSelect`（单行 / 双行）、轮换方式 `#homeQuoteModeSelect`（每日一句 / 每次打开随机）、自定义内容 `#quoteCustomInput` 文本域与计数 `#quoteCountText`、错误提示 `#quoteManageError`、保存 `#quoteSaveBtn`、导入 `#quoteImportBtn`/`#quoteImportFile`、恢复默认 `#quoteResetBtn`、预览下一句 `#quoteNextBtn` 及字段说明。
- `css/newtab.css`：
  - 新增 `.topbar-right`、`.quote-widget`（毛玻璃胶囊、与齿轮按钮同高 40px、默认 0.95rem、最大宽 `min(42vw, 26em)`）、`.quote-mark`（Georgia 引号装饰）、`.quote-text`（单行 `nowrap + ellipsis`；`[data-lines="2"]` 为 `-webkit-line-clamp: 2`、`text-wrap: balance`、`max-width: 12em`）与换句淡入动画 `quoteTextIn`；宽度 ≤720px 时收紧间距、隐藏引号装饰，避免溢出。
  - 新增页面工具「名言警句内容管理」样式（`.quote-manage-block/head/title/count/textarea/error/actions`），沿用既有表单与按钮风格。
- `js/newtab.js`：
  - 内置 `QUOTE_BUILTIN` 50 条名言（每条 8–20 字，含标点均 ≤20）；新增 `QUOTE_FONT_MIN/MAX/DEFAULT`、`QUOTE_MAX_LENGTH=20`、`QUOTE_MAX_COUNT=500`、`QUOTE_IMPORT_MAX_BYTES=512KB`、`QUOTE_DEFAULTS`（开启、0.95rem、`#ffffff`、单行、每日一句、空自定义）。
  - `homeDisplayPrefs` 新增 `quote` 字段：`sanitizeQuoteColor/List/Prefs` 校验；`loadHomeDisplayPrefs()` 读取 `raw.quote`、`saveHomeDisplayPrefs()` 一并持久化。
  - 展示逻辑：`getQuoteList()`（自定义非空用自定义，否则内置 50）、`quoteDayKey/getQuoteList/updateQuoteText()`（`mode:'next'` 切换下一句；`daily` 按日期 `hashString(dayKey) % len` 固定、跨天 `tickClock()` 自动更新；`random` 每次加载/切换模式随机且避免连续重复；`aria-label`/`title` 同步）、`applyQuotePrefs()`（应用显示开关、`fontSize`、`color`、`data-lines`）、`renderQuoteCount()`（当前内置 50 / 自定义 N 句）；`applyHomeDisplayPrefs()` 同步调用。
  - 内容管理：`parseQuoteLines()` 统一处理 BOM/CRLF/空行/重复行/空白折叠，按 Unicode 字符计数超过 20 字报错并给出第几行与字数，最多 500 句；`handleQuoteSave()`（空内容保存 = 清空自定义回内置）、`handleQuoteImportFile()`（仅 .txt / text/plain，≤512KB，UTF-8 FileReader，成功替换自定义并回填文本域，失败保留原内容并提示）、`handleQuoteReset()`、`setQuoteFontSize()`（越界提示与失焦回填，复用时钟大小输入风格）；`bindSiteToolsEvents()` 绑定开关、字号、取色器实时应用、行数、轮换方式、保存/导入/恢复默认/预览下一句与首页名言容器点击切换；`renderHomeDisplayControls()` 同步控件与计数。
- `README.md`：新增右上角名言警句说明、页面工具表格行、本地存储说明，版本号同步 v1.9.40。
- 验证（无头 Chromium v130，40 项断言全过，0 JS 异常）：初始名言显示在设置按钮左侧 12px（同排垂直居中 40px 高）、宽度 179px 位于视口内且不与搜索框重叠；默认 0.95rem/白色/单行/每日一句；刷新同句、点击切换下一句并带 `is-switching` 动画、aria-label 同步；设置中心页面工具名言卡片存在且默认值一致；开关关闭立即隐藏并刷新保持、再开启恢复；字号 1.25rem→20px、非法值报错且提交时回填当前值；颜色 `#ffd166`→`rgb(255,209,102)` 与色值标签同步；双行模式 `data-lines="2"`、`white-space: normal`、`line-clamp: 2`（20 字长句实测两行高 47.5px = 2×23.76px）；轮换方式 random 持久化；自定义文本域保存去重 2 句并持久化、点击名言 / 预览下一句循环切换；超 20 字（21 字）保存报第 1 行错误且原内容不变；恰好 20 字可保存；txt 导入（BOM / CRLF / 空行 / 重复行）成功 2 句并回填文本域、首页显示新句；txt 第 2 行 21 字整份拒绝并保留原自定义；非 .txt / 空文件 / 501 行超限分别拒绝；空文本域保存与恢复默认按钮均恢复内置 50 句；刷新后字号 / 颜色 / 双行 / 自定义内容保留；1024×768 与 390×844 名言容器在视口内无横向溢出、设置卡片无横向溢出；截图确认首页默认样式、自定义金色双行长句、设置卡片与窄屏效果。
- 打包 `dist/iNewTab-1.9.40.crx` / `.zip`，删除旧 1.9.39 安装包（`1.9.18_副本.zip` 未动）。

## v1.9.39（2026-12-27）

**分页 `.pager` 固定在 `.category-tabs` 上方 40px；磁贴面板弹出 / 收起动画统一为 0.8 秒先快后慢，首页非编辑状态点击分类栏外收起面板；收起时向下滑动并淡出。**

### 变更
- `newtab.html`：`#pager` 移入 `#categoryTabs` 内部（`<nav class="category-tabs">` 的直接子元素），`.nav-body` 仅保留 `.grid-area`（`#siteGrid`）。
- `css/newtab.css`：`.pager` 改为相对固定分类栏的绝对定位：`position:absolute; left:50%; bottom:calc(100% + 41px); transform:translateX(-50%); height:24px; margin:0`（实测分页点底边距分类栏顶边 40px）；默认 `opacity:0; visibility:hidden; pointer-events:none`，`.pager.is-visible` 显示并带 0.8 秒同缓动淡入淡出；`body.search-focus` 隐藏列表加入 `.pager`；`.nav-body.is-closing { pointer-events:none }`；移除矮屏中旧 `.pager` 上下边距规则。
- `js/newtab.js`：
  - 新增 `NAV_BODY_ANIM_MS = 800`、`NAV_BODY_EASE = 'cubic-bezier(0.25, 0.46, 0.45, 0.94)'`（先快后慢，约 0.4 秒时进度 0.75）；`revealNavBody()` 弹出改 0.8 秒并给 `.pager` 加 `is-visible`；新增 `hideNavBody()` 向下滑向可视底部 + 透明度 1→0（0.8 秒同缓动，`fill:'forwards'` 防止结束到下一帧间闪回，结束移除 `is-open/is-closing` 后 `cancel()` 清理），立即移除 `.pager.is-visible` 与 `aria-hidden="true"`。
  - 新增 `onDocumentClickHideNavBody(event)` 并在 `init()` 以捕获阶段绑定 `document.addEventListener('click', ..., true)`：`editMode` 或面板未展开时忽略；`event.target.closest('.category-tabs')`（含其中分页点）不收起；其余点击调用 `hideNavBody()`。
  - `buildCategoryTabs()` 用 `replaceChildren(frag, els.pager)` 保留分页容器；`renderEmptyHomeCategories()` 用 `replaceChildren(els.pager)` 保留分页容器。
  - `categoryTabsBottomReserve()` 改为「分类栏高度 + bottom + 40px + 分页点高度 24px + 12px 留白」，`estimateAutoRows()` / `layoutGrid()` 移除原 `pagerBlock` 重复扣减并直接按该预留计算，确保磁贴底边不压住分页点。
- `README.md`：导航说明同步 0.8 秒先快后慢弹出 / 收起、点击分类栏外收起（编辑模式除外）、分页点固定在分类栏上方 40px，版本号 v1.9.39。
- 验证（无头 Chromium v130，40 项断言全过，0 JS 异常）：`.pager` 为 `#categoryTabs` 子节点（不在 `.nav-body` 内）、`position:absolute`，分页点底边与分类栏顶边差恒为 40px、水平居中、高 24px（1440×900、1024×768、1366×650、390×844 均 40.0）；初始 `.pager` 隐藏，展开后 `is-visible` 淡入；弹出动画单条 800ms `cubic-bezier(0.25, 0.46, 0.45, 0.94)`，约 0.4 秒时 `progress≈0.75`（先快后慢），结束落位顶部差 90px、`opacity=1/transform=none`；首页点击分类栏外（`body`、搜索框）触发 800ms 下移淡出（约 0.4 秒时 `progress≈0.79`、opacity≈0.21；结束时 `is-open/is-closing` 清除、`visibility:hidden/opacity:0`），分页点同时淡出并在 0.8 秒后隐藏；点击分类标签与分页点（含多页分类点切换第 2 页）不收起且分页点位置不变；编辑模式下点击分类栏外不收起，退出编辑模式后点击恢复收起；搜索聚焦隐藏分页点与面板、失焦保持隐藏；`prefers-reduced-motion` 下即时显示 / 隐藏无动画；四档视口下网格底边不高于分页点顶边、无横向溢出。
- 打包 `dist/iNewTab-1.9.39.crx` / `.zip`，删除旧 1.9.38 安装包（`1.9.18_副本.zip` 未动）。

## v1.9.38（2026-12-27）

**首页外观调整：`.nav-body` 默认隐藏，仅 `.category-tabs` 固定在浏览器可视页面最底部；点击分类后 `.nav-body` 从底部弹出（1 秒动画），最终顶部距 `.search-shell` 下边框 90px；移除首页两侧翻面按钮。**

### 变更
- `newtab.html`：`.category-tabs` 移出 `.nav-body`，成为 `.hero` 的兄弟节点、位于 `main.stage` 内；`#navBody`（`class="nav-body"`）改为仅包裹 `.grid-area`（`#siteGrid`）与分页 `#pager`，新增 `id="navBody"` 与 `aria-hidden="true"`；删除两侧 `#prevCategory` / `#nextCategory`（`.page-arrow prev/next`）按钮。
- `css/newtab.css`：
  - `.nav-body` 默认 `opacity:0; visibility:hidden; pointer-events:none; margin-top:90px`（顶部距搜索框下边框 90px），`.nav-body.is-open` 恢复可见可点；`grid-area` 去 `margin-top`，网格顶端与 `.nav-body` 顶端对齐。
  - `.category-tabs` 改为 `position:fixed; left:50%; bottom:24px; transform:translateX(-50%); width:max-content; max-width:calc(100vw - 32px)` 固定在最底部（≤720px 矮屏 `bottom:16px`）；`body.search-focus` 隐藏对象改为 `.category-tabs / .nav-body / .edit-banner`；新增 `body.is-loading .category-tabs { opacity:0 }`；移除 `.nav-body` 的 base opacity 过渡避免与 1 秒弹出动画冲突；删除全部 `.page-arrow` 样式与响应式 `.category-tabs` / `.grid-area` 旧边距。
- `js/newtab.js`：
  - 新增 `NAV_BODY_REVEAL_MS = 1000`、`navBodyOpen`、`navBodyAnimation`、`els.navBody`；新增 `revealNavBody()`：首次调用加 `.is-open`、`aria-hidden="false"`，以 `element.animate` 从可视底部（`translateY(innerHeight - rect.top + 16)`、`opacity:0`）上移到落位并用 1 秒 `cubic-bezier(0.25, 0.46, 0.45, 0.94)` 缓动，结束清除动画引用；`prefers-reduced-motion` 直接显示。
  - `selectCategory(..., { reveal })`：点击分类标签、分类键盘方向键（`onCategoryTabKeydown`）、`stepCategory`（首页 `←`/`→` 与滚轮 / 触摸板）以及密码分类解锁成功均带 `reveal:true`；`enterEditMode()` 与 `afterNavMutation()`（抽屉未打开时）自动展开；已展开后切换分类不重播动画；`init()` 初始保持隐藏。
  - 新增 `categoryTabsBottomReserve()`（分类栏高度 + `bottom` + 16px 留白），`estimateAutoRows()` / `layoutGrid()` 的底部预留取 `max(stagePadBottom, reserve)`，避免分页点与固定分类栏重叠（390px 窄屏分类栏换行同样不遮挡）。
  - 移除两侧翻面按钮全部相关代码：`els.prevCategory/nextCategory`、`updateArrowsVisibility()`、`bindNavigationEvents()` 中按钮点击 / 鼠标靠近边缘显隐 / `mouseenter` / `mouseleave` 监听、`openDrawer()` 与 `renderEmptyHomeCategories()` 中的调用、`onDocumentClickExitEdit` 选择器中的 `.page-arrow`。
- `README.md`：导航与分类说明更新默认隐藏 / 底部分类栏 / 1 秒弹出 / 90px 落位与翻面按钮移除，版本号同步 v1.9.38。
- 验证（无头 Chromium v130，41 项断言全过，0 JS 异常）：初始 `.nav-body` `visibility:hidden/opacity:0`、`aria-hidden=true`，`.category-tabs` 固定可视底部 24px（≤720px 为 16px）水平居中且无溢出，`nav-body` 顶端与 `.search-shell` 下边框差恒为 90px（1440×900、1024×768、1366×650、390×844 实测 90.0）；`grid`/`pager` 位于 `nav-body` 内；`.page-arrow`、`#prevCategory`、`#nextCategory` 数量为 0；点击分类后仅 1 个 1000ms 动画，30ms 时面板仍在视口底部以下、约 490ms 时位于起点与终点之间（top≈377.5、opacity≈0.74）、约 1 秒后落位 opacity=1/transform=none、动画清空，顶部差 90px；已展开后切换分类不重播；搜索聚焦隐藏 / 失焦恢复展开态；三档桌面视口与 390×844 下分页点均在分类栏上方、无横向溢出；刷新后重新隐藏；滚轮 / 键盘 `→` / 右键菜单进入编辑模式均触发 1 秒弹出并落位 90px；截图确认初始（仅底部分类栏）、动画中、落位后与窄屏形态。
- 打包 `dist/iNewTab-1.9.38.crx` / `.zip`，删除旧 1.9.37 安装包（`1.9.18_副本.zip` 未动）。

## v1.9.37（2026-12-27）

**计时器「重置」长按时间由 2 秒改为 1 秒。**

### 变更
- `js/newtab.js`：`TIMER_RESET_HOLD_MS` 由 `2000` 改为 `1000`（暂停长按保持 1 秒不变）；相关注释同步为「长按 1 秒生效」。
- `newtab.html`：`#timerResetBtn` 的 `title` / `aria-label` 改为「长按 1 秒重置计时器」，设置中心快捷键说明改为「重置需长按 1 秒（红色进度圈）」。
- `css/newtab.css`：长按按钮注释改为「重置 1 秒 / 暂停 1 秒」；进度圈仍由 JS 按按钮时长驱动，无需改动画。
- `README.md`：计时器说明、设置中心说明与版本号同步为 1 秒 / v1.9.37。
- 验证（无头 Chromium v130，15 项断言全过，0 JS 异常）：重置按钮文案为 1 秒；开始计时后长按 400ms 松手不重置且继续计时；长按 1150ms（约 1 秒）即归零回到「未开始」、数字 `00:00:00`、长按态清除；800ms 不足 1 秒不重置且按住期间进度圈可见（进度约 0.75）；1080ms 触发重置；暂停长按仍为 1 秒，暂停后长按重置回 idle。
- 打包 `dist/iNewTab-1.9.37.crx` / `.zip`，删除旧 1.9.36 安装包（`1.9.18_副本.zip` 未动）。

## v1.9.36（2026-12-26）

**优化站点图标链接显示：编辑站点时不再把图标地址回显为 `data:image/svg+xml;base64,…` 长串。**

### 变更
- `js/newtab.js`：
  - 新增 `EDITOR_ICON_URL_PLACEHOLDER` / `EDITOR_ICON_LOCAL_PLACEHOLDER`、`svgDataUrlToCode()`（`data:image/svg+xml`（base64 或 URL 编码，支持中文 UTF-8）解码回 SVG 代码，仅 `<svg` 结构有效时才回显，换行折叠为空格）、`editorIconSourceText()`（https 地址原样回显；本地 SVG 图标回显 SVG 代码；本地位图返回空串）、`syncEditorIconSourcePlaceholder()`（本地位图不回显时输入框 placeholder 改为「当前为本地图标，可上传新图标、填入 https:// 地址或粘贴 SVG 代码替换」，其余恢复默认）。
  - `openLinkEditor()` 图标地址输入框由直接写入 `found.link.icon`（含 `data:` 长串）改为 `editorIconSourceText()`；`setEditorIcon()` 同步 placeholder；`handleEditorIconUrlApply()` 应用成功后输入框统一回显 `editorIconSourceText(value)`（粘贴 SVG 代码或 `data:image/svg+xml;base64,…` 均显示为可读 SVG 代码，粘贴本地位图 data URL 则清空并显示本地图标提示），校验错误文案改为「仅支持 https:// 图片地址或 SVG 代码」；仍兼容粘贴 `data:` 地址作为输入，只是不再回显 base64。
- `newtab.html`：`#linkIconUrlInput` placeholder 去掉 `data:image/…`，字段提示同步为「支持上传 SVG、PNG、ICO、JPG、JPEG、WebP、GIF；也可填入 https:// 图标地址或粘贴 &lt;svg&gt;…&lt;/svg&gt; 代码；本地图标保存在本机，不回显 base64 长串」。
- 验证（无头 Chromium v130，25 项断言全过，0 JS 异常）：本地 SVG 图标回显单行 SVG 代码（含中文「测」）且无 `data:image`/`base64`、预览仍为原 data URL；本地位图输入框为空 + 本地图标占位提示；远程 https 地址原样回显；粘贴 SVG 代码应用后输入框显示清洗后的 SVG 代码（`onclick` 被移除）、保存后存储仍为 `data:image/svg+xml;base64` 且重新打开回显代码；粘贴 `data:image/svg+xml;base64` 地址应用后回显 SVG 代码；上传 PNG 后输入框清空并切本地占位、预览为 `data:image/png;base64`；清除图标后恢复默认占位；无效地址错误文案更新；编辑弹窗内不再出现 `data:image` 文案；刷新后自定义站点渲染正常；截图确认 SVG 代码与本地图标占位两种形态。
- 打包 `dist/iNewTab-1.9.36.crx` / `.zip`，删除旧 1.9.35 安装包（`1.9.18_副本.zip` 未动）。

## v1.9.35（2026-12-25）

**首页编辑模式删除网站免确认窗口由 10 分钟调整为 5 分钟。**

### 变更
- `js/newtab.js`：`NAV_DELETE_CONFIRM_WINDOW_MS` 由 `10 * 60 * 1000` 改为 `5 * 60 * 1000`；相关注释同步。
- `newtab.html` / `README.md`：编辑模式横幅、删除确认弹窗说明与 README 文案统一改为「确认删除后 5 分钟内再次删除网站将不再弹出确认提示」。
- 验证（无头 Chromium v130，18 项断言全过）：4 分 59 秒内再次删除免确认直接生效；5 分 01 秒后重新弹出确认并更新时间戳；首次确认、取消 / `Esc` / 遮罩、编辑弹窗删除、设置中心直删等回归均通过；0 JS 异常。
- 打包 `dist/iNewTab-1.9.35.crx` / `.zip`，删除旧 1.9.34 安装包（`1.9.18_副本.zip` 未动）。

## v1.9.34（2026-12-25）

**首页编辑模式删除网站新增确认提示；确认后 10 分钟内再次删除免确认。**

### 变更
- `newtab.html` / `css/newtab.css`：新增删除确认弹窗 `#navDeleteConfirmBackdrop` + `#navDeleteConfirm`（`.link-editor.nav-delete-confirm`，`role="alertdialog"`）：标题「确认删除网站」、警示文案 `#navDeleteConfirmText`（展示被删站点名称）、说明「确认删除后 10 分钟内再次删除网站将不再弹出确认提示」、取消 `#navDeleteCancelBtn` / 确认删除 `#navDeleteConfirmBtn` / 关闭与遮罩点击取消；弹窗打开时保持首页编辑模式与横幅，聚焦取消按钮；编辑模式横幅文案同步说明该规则。
- `js/newtab.js`：
  - 新增 `NAV_DELETE_CONFIRM_KEY = 'inewtab.navDeleteConfirmAt.v1'`、`NAV_DELETE_CONFIRM_WINDOW_MS = 10 * 60 * 1000`，`readNavDeleteConfirmAt()` / `writeNavDeleteConfirmAt()` / `hasRecentNavDeleteConfirm(now)` 读写上次确认删除时间（localStorage，失败时退回内存）；`Date.now() - confirmedAt < 10 分钟` 视为免确认窗口。
  - `deleteLinkById(id, { skipConfirm })`：仅 `editMode` 下且不在免确认窗口内时 `await openNavDeleteConfirm(found.link)`；取消 / `Esc` / 遮罩 / 关闭均不删除，确认后执行原删除逻辑并在保存成功后记录确认时间（免确认删除不刷新时间戳）。
  - 弹窗打开时 `onGlobalKeydown` 拦截全部按键（`Esc` 取消）并屏蔽首页快捷键；`handleAppModalEscape` / `exitEditMode` / `closeDrawer` 清理弹窗；`onDocumentClickExitEdit` 将 `#navDeleteConfirm` 视为交互区域，点击弹窗内部不退出编辑模式。
  - 首页磁贴 ❌ 与编辑弹窗「删除该站点」入口（编辑模式下）均走确认；设置中心网站管理表格删除（非编辑模式）保持直接删除。
- 验证（无头 Chromium v130，18 项断言全过）：首次删除弹窗展示站点名且未删除、焦点在取消；弹窗内点击不退出编辑；取消 / `Esc` / 遮罩均保留站点且不写时间戳、不退出编辑模式；确认后删除、Toast、写时间戳；10 分钟内再次删除直接生效且时间戳不变；9 分 59 秒仍免确认；10 分 01 秒后重新弹出确认且再次确认更新时间戳；编辑弹窗内删除同样确认、取消保留；设置中心表格删除仍直接执行不写时间戳；0 JS 异常；截图确认弹窗样式。
- 打包 `dist/iNewTab-1.9.34.crx` / `.zip`，删除旧 1.9.33 安装包（`1.9.18_副本.zip` 未动）。

## v1.9.33（2026-12-25）

**移除倒计时文字下划线，保留事件名 / 剩余天数的蓝色高亮与剩 3 天内变红。**

### 变更
- `css/newtab.css`：删除 `.calendar-countdown-main .calendar-countdown-seg, .calendar-countdown-sub` 的 `text-decoration-line / thickness / offset / skip-ink` 规则，主副文案不再绘制下划线；保留 `.calendar-countdown-hl { color: #2d6eff }` 与 `.calendar-countdown.is-urgent .calendar-countdown-hl { color: #cf1f2e }`，分段结构、配色与其余文字黑色不变。
- 验证（无头 Chromium v130）：主文案各分段与副文案 `text-decoration-line: none`，事件名 / 数字仍为蓝 `rgb(45,110,255)`、剩 3 天及以内变红 `rgb(207,31,46)`、其余保持黑 `rgb(31,31,31)`，布局不溢出；0 JS 异常；截图确认无下划线。
- 打包 `dist/iNewTab-1.9.33.crx` / `.zip`，删除旧 1.9.32 安装包（`1.9.18_副本.zip` 未动）。

## v1.9.32（2026-12-25）

**倒计时内容增加与字体粗细相称的连续下划线；事件名与剩余天数默认蓝色，剩 3 天及以内时这两处变红。**

### 变更
- `js/newtab.js`：新增 `countdownHeadlineParts(active, isEn)` 将主文案拆为带 `hl` 标记的分段（保留原有词间空格），`countdownHeadline()` 仍拼接纯文本用于 `title` / `aria-label`；新增 `renderCountdownHeadline(parts)` 用 `<span class="calendar-countdown-seg">`（高亮段附 `.calendar-countdown-hl`）渲染主文案，`renderCalendarCountdown()` 与「暂无节日」状态均改走分段渲染：
  - 中文未来：`距离 `/`元旦`(高亮)/` 还有 `/`7`(高亮)/` 天`；今天：`今天是 `/`事件名`(高亮)。
  - 英文未来：`7`(高亮)/` days until `/`事件名`(高亮)；今天：`Today is `/`事件名`(高亮)。
  - `is-urgent`（剩余 ≤ 3 天含今天）仅作用于高亮分段，不再把整条主 / 副文案改红。
- `css/newtab.css`：
  - `.calendar-countdown-main .calendar-countdown-seg` 与 `.calendar-countdown-sub` 统一 `text-decoration-line: underline; text-decoration-thickness: 0.1em; text-underline-offset: 0.16em; text-decoration-skip-ink: none`；`0.1em` 随字号变化（主文案 32px → 3.2px，副文案 13.68px → 1.368px），`skip-ink: none` 保证空格与字母之间的下划线连续不断。
  - `.calendar-countdown-hl { color: #2d6eff }`（事件名与剩余天数蓝色，下划线随文字同色），`.calendar-countdown.is-urgent .calendar-countdown-hl { color: #cf1f2e }`（仅这两处变红）；非高亮文字与副文案始终 `#1f1f1f`。
- 验证（无头 Chromium v130，16 项断言全过）：默认节日「距离 元旦 还有 7 天」分段为 `距离 |元旦| 还有 |7| 天`，事件名与 7 为蓝 `rgb(45,110,255)`、其余黑 `rgb(31,31,31)`，各分段矩形首尾相接无断点、下划线 3.2px / offset 5.12px / skip-ink none 且高亮段下划线同文字色；副文案下划线 1.368px 黑色；自定义事件 +4 天蓝色、+3 天与 +2 天事件名与数字变红且其余保持黑色、副文案保持黑色；今天（0 天）只高亮事件名变红；英文 `10 days until …` / `2 days until …` 蓝红切换正确；标题 / 无障碍文案仍为纯文本、1440×900 与 1024×768 均不溢出；截图确认连续粗下划线（含「元旦」前后空格）与蓝 / 红两态。
- 打包 `dist/iNewTab-1.9.32.crx` / `.zip`，删除旧 1.9.31 安装包（`1.9.18_副本.zip` 未动）。

## v1.9.31（2026-12-25）

**切月翻页动画覆盖整张 `.calendar-paper` 纸页容器（含顶部装订区）。**

### 变更
- `css/newtab.css`：
  - `.calendar-turn` 由原先只覆盖纸页内容区（`top: 3rem`）改为 `inset: 0`、`border-radius: 3px`，完全贴合 `.calendar-paper` 容器尺寸，翻页折线从整张纸页的四个角起止；`.calendar-rings`（`z-index: 3`）仍位于遮罩（`z-index: 2`）上方，金属线圈不会被翻页纸层压住。
  - `.calendar-turn-clone` 由 `inset: 0` 改为 `top: 3rem; left: 0; right: 0; bottom: 0`，克隆的 `.calendar-sheet` 内容与 DOM 中真实纸页保持相同偏移、宽度、高度与内边距（实测与真实 `.calendar-sheet` 矩形完全一致）。
  - `.calendar-turn-old::before` / `.calendar-turn-under::before` 补齐纸页顶部 14px 装订边条渐变与阴影，随折线裁剪 / 覆盖，避免动画起止时顶边闪烁。
- 验证（无头 Chromium v130）：遮罩矩形与 `#calendarPaper` 位置尺寸逐像素一致（720×579，含顶部 48px 装订区），克隆内容与真实 `.calendar-sheet` 矩形一致；`prev` / `next` 两方向均验证，圆角 3px、层级 2 < 线圈 3、顶边条存在；方向、递增 / 递减折线、快速连点单遮罩、切语言 / 关界面清理回归通过，0 JS 异常；受控逐帧截图确认翻页覆盖整张纸页（含装订区）且线圈保持在最上方。
- 打包 `dist/iNewTab-1.9.31.crx` / `.zip`，删除旧 1.9.30 安装包（`1.9.18_副本.zip` 未动）。

## v1.9.30（2026-12-25）

**全屏日历切月翻页动画按方向区分：返回上一个月时由左上角纸张向右下角覆盖。**

### 变更
- `js/newtab.js`：
  - 拆分出 `cloneCalendarSheet({ keepTodayVisible })` 复用纸页克隆（剥离 id、`inert`、按钮 `tabindex`、可选保留「今天」按钮显隐）；`captureCalendarPageSnapshot()` 改为调用它。
  - `startCalendarPageTurn(snapshot, direction = 'next')`：
    - `next`（下个月）：沿用旧页从右下角揭起，折线 `x+y=T` 由 `W+H` 递减到 `0`，T 为 `S0 * (1 - p)`。
    - `prev`（上个月）：覆盖层改为**重绘后的新页克隆**（覆盖区 `x+y<=T`，保留「今天」按钮状态避免闪烁），并在其下方增加 `.calendar-turn-under` 承载重绘前的当前页快照（未覆盖区 `x+y>=T`），折线由 `0` 递增到 `W+H`，T 为 `S0 * p`；折起纸背 `.calendar-turn-flap` 与投影沿用同一几何，动画结束移除遮罩后与 DOM 新页无缝衔接；遮罩带 `data-direction="prev|next"` 与 `.is-prev` 类。
  - 方向判定：`shiftCalendarMonth(delta)` 按 `delta < 0 ? 'prev' : 'next'`（上月按钮、`↑` / `←` 均为 `prev`）；`goToCalendarToday()` 比较目标月与当前浏览月，从未来月回今天为 `prev`、从过去月回今天为 `next`；`confirmCalendarJump()` 按跳转目标月早晚选择 `prev` / `next`。
- `css/newtab.css`：新增 `.calendar-turn-under`（纸页纹理、默认 `display:none`，仅 `.calendar-turn.is-prev` 下显示并参与裁剪）；`.is-prev` 层叠顺序调整为 under(2) < shadow(3) < old/覆盖页(4) < flap(6)，保证投影落在被覆盖页上、覆盖页压在其上。
- 验证（无头 Chromium v130）：76 项断言全过——上月按钮 / 左方向键 / 从未来月点「今天」/ 跳转到更早月份均为 `prev`，折线从左上（fold≈0）单调递增到右下（>850）；下月按钮 / 下方向键 / 从过去月点「今天」/ 跳转到更晚月份均为 `next`，折线反向递减；`prev` 覆盖层文本为新月份、底层文本为被覆盖月份、层级正确（2<3<4<6）；快速连点仅保留一层遮罩、切换语言 / 关闭日历 / 重新打开无残留、中英文均正确、0 JS 异常。受控逐帧截图确认左上角起卷 → 斜向覆盖 → 落定新页的过程。
- 打包 `dist/iNewTab-1.9.30.crx` / `.zip`，删除旧 1.9.29 安装包（`1.9.18_副本.zip` 未动）。

## v1.9.29（2026-12-25）

**首页搜索框改为绿色主题、切换引擎显示网站图标；重做搜索引擎设置（添加 / 修改弹窗、图标支持、拖动排序同步首页）。**

### 变更
- **首页搜索框绿色主题（`css/newtab.css`）**：`.search-box` 边框 `#36c97b`、聚焦 `#169a52` + 绿色光晕、输入光标 `#1fae60`、清除按钮绿色系、切换按钮悬停与焦点绿色、引擎菜单 / 搜索建议悬停淡绿、预览搜索条绿色边框；`.search-submit` 改为 `background-color: #1fae60` + `linear-gradient(180deg,#35c978,#1ea85c)`，`:hover` 变暗为 `#178f4e` + `linear-gradient(180deg,#2ab96c,#16894a)`（实测默认 `rgb(31,174,96)` → 悬停 `rgb(23,143,78)`）。
- **搜索切换按钮显示图标（`assets/icons/engines/bing.svg|google.svg|baidu.svg`、`js/newtab.js`）**：内置引擎新增 `icon` 资源路径；`setEngineGlyphContent()` 统一渲染图标：图片地址用 `<img>`、SVG 代码用内联 `<svg>`（`createSanitizedSvgNode()` 移除 script / 事件属性），无图标回退首字标识；覆盖首页切换按钮、`#bgPreviewGlyph`、下拉选项、设置列表、搜索建议图标。`.engine-glyph.has-icon` 等样式将圆形徽标改白底并居中显示图标。
- **搜索引擎设置重做（`newtab.html` / `css/newtab.css` / `js/newtab.js`）**：
  - 移除原 `engineSelect` 的 `.setting-line` 容器、内联添加表单与 `engineAdd*` 元素；搜索卡片新增右上角「添加」按钮、列表带左侧拖拽手柄，行内保留「设为默认 / 删除」。点击整行（或键盘 Enter / 空格）打开修改弹窗。
  - 新增 `#engineEditModal`：添加 / 修改共用，字段名称（≤16）、网址（http(s)，`%s` 可省略自动末尾拼接）、图标（`<textarea>` + 实时圆形预览）。图标允许 `.ico/.png/.jpg/.jpeg/.svg` 图片地址（`http(s)` 或扩展内相对路径）或完整 `<svg>…</svg>` 代码；拒绝 `data:` 与其它格式；**原样保存并直接按地址显示，不转换为 data URL**。内置图标路径可直接修改 / 清空恢复默认。
  - 数据模型：`ui.engineOverrides`（内置引擎名称 / 图标 / 网址覆盖，`normalizeEngineOverride`）、`ui.engineOrder`（顺序）；`engineListFrom(custom, removed, overrides, order)` 统一合并；新增/修改/删除、`normalizeUi`、`resetAppearance` 均保持；`Esc` / 遮罩 / 关闭按钮关闭弹窗并阻止拖拽中 Esc 误触。
  - **拖动排序**：`.engine-drag-handle` 按下后真实指针拖动（`onEngineDragPointerDown/Move/Up/Cancel`、`reorderEngineRowAtPoint`），拖动中 `.is-dragging` + `body.is-engine-dragging`，松手写入 `ui.engineOrder`、`buildEngineMenu()` 重建首页下拉、`persistUiNow()` 持久化并 Toast；拖动结束抑制误触编辑弹窗；页面刷新、恢复默认外观均保持顺序。
  - 网址规范化放宽 `%s` 非必需（内置引擎即为末尾拼接形式），修复修改内置引擎原名/网址无法保存的问题；自定义引擎继续支持 20 个上限、同名拦截、至少保留 1 个。
- **验证（无头 Chromium v130）**：主题 / 弹窗 / 校验 26 项、真实鼠标拖拽 / 持久化 / 恢复默认 13 项、当前默认引擎修改联动 2 项，共 41 项断言全过；1024×768 与 600×700 下卡片与弹窗无横向溢出；截图确认绿色搜索框、引擎网站图标、设置列表、添加 / 修改弹窗与拖拽排序；0 JS 异常。
- 打包 `dist/iNewTab-1.9.29.crx` / `.zip`，删除旧 1.9.28 安装包（`1.9.18_副本.zip` 未动）。

## v1.9.28（2026-12-25）

**移除倒计时加号圆标；倒计时文字默认黑色，展示事件剩余 3 天及以内自动变红。**

### 变更
- `newtab.html`：删除 `.calendar-countdown-add`（含内部加号 SVG）整个节点，顶部 `.calendar-countdown` 内仅剩 `.calendar-countdown-body`（主文案 / 副文案）。
- `css/newtab.css`：删除 `.calendar-countdown-add` / `.calendar-countdown-add svg` 规则；`.calendar-countdown` 去掉 `gap` 并改为左右对称 `padding: 0.625rem 1.5rem`；`.calendar-countdown-main` 与 `.calendar-countdown-sub` 默认 `#1f1f1f`（实测 `rgb(31, 31, 31)`），新增 `.calendar-countdown.is-urgent .calendar-countdown-main, .calendar-countdown.is-urgent .calendar-countdown-sub { color: #cf1f2e }`（实测 `rgb(207, 31, 46)`），无颜色过渡保证切换即时。
- `js/newtab.js`：新增 `CALENDAR_COUNTDOWN_URGENT_DAYS = 3`；`renderCalendarCountdown()` 对当前展示事件（自定义事件或回落节日）按 `active.days <= 3`（含 0 天今天）切换 `.calendar-countdown.is-urgent`，无事件时同时移除 `is-urgent`；跨天 tick、手动选择、增删改、恢复默认、切换语言都会经该函数即时更新颜色。
- 验证（无头 Chromium v130，11 项断言全过）：无标签 / 无加号 / 无 SVG 且仅 1 个子元素；左右内边距对称 24px、内容不截断；今天 0 天、剩 2 天、剩 3 天红色（主副均 `rgb(207,31,46)`）；剩 4 天、剩 10 天黑色（主副均 `rgb(31,31,31)`）；取消手动选择回默认按当前事件重新判定；中英文切换后颜色与布局正常；截图确认黑色 / 红色两态。
- 打包 `dist/iNewTab-1.9.28.crx` / `.zip`，删除旧 1.9.27 安装包（`1.9.18_副本.zip` 未动）。

## v1.9.27（2026-12-25）

**顶部倒计时移除「倒计时」标签，倒计时内容整体改为红色。**

### 变更
- `newtab.html`：移除顶部倒计时条内的 `<span class="calendar-countdown-tag" id="calendarCountdownTag">倒计时</span>`，`.calendar-countdown` 仅保留 `.calendar-countdown-body`（主 / 副文案）与 `.calendar-countdown-add` 加号圆标。
- `css/newtab.css`：删除 `.calendar-countdown-tag` 及其英文模式规则；`.calendar-countdown` 改为 `justify-content: center`、`gap: 0.75rem`、`padding: 0.625rem 1rem 0.625rem 1.5rem`（无标签后左右视觉平衡）；`.calendar-countdown-main` 颜色 `#cf1f2e`（实测 `rgb(207, 31, 46)`），`.calendar-countdown-sub` 颜色 `#d23b46`（实测 `rgb(210, 59, 70)`）。
- `js/newtab.js`：移除 `els.calendarCountdownTag` 引用与 DOM 写入；`aria-label` 仍以「倒计时 / Countdown」开头保持无障碍语义，标题 / 提示逻辑不变。
- 验证（无头 Chromium v130）：标签节点不存在、可见文案仅主副内容、中英文主副颜色正确、无标签后左侧内边距 24px（含 1px 边框实测 body 左缩进 25px）、内容不截断、加号与弹窗交互正常（自定义事件主副均为红色）；8 项断言全过，截图确认中英文效果。
- 打包 `dist/iNewTab-1.9.27.crx` / `.zip`，删除旧 1.9.26 安装包（`1.9.18_副本.zip` 未动）。

## v1.9.26（2026-12-25）

**倒计时支持手动选择顶部展示事件（默认展示时间最近的一条）；过期条目置灰，满 7 天自动删除。**

### 变更
- **展示选择（`js/newtab.js` / `newtab.html` / `css/newtab.css`）**：
  - 新增 `SELECTED_KEY = 'inewtab.calendarCountdownSelected.v1'`（localStorage 保存手动选中的倒计时 id；空 / 缺失表示自动模式）；`resolveDisplayedCountdown(today)`：手动选中且未过期优先，否则默认按日期最近（同日按 `createdAt`、`id`）选出未过期事件；`getActiveCountdown()` 改用该结果，无未过期自定义事件时仍回落到最近的中国节日。
  - 弹窗列表每条未过期倒计时新增「展示 / 展示中」按钮（英文 `Show / Showing`，`aria-pressed`），当前展示条目整行淡红高亮 + 实心红按钮 `.is-displayed`；`selectCustomCountdown(id)` 切换手动选择，再次点击已手动选中的条目取消；列表标题右侧新增 `#countdownResetBtn`「恢复默认 / Use default」，仅在手动选择时显示，`restoreDefaultCountdownDisplay()` 清除选择并回到最近事件；选择 / 取消均有 Toast 提示并即时刷新顶部倒计时与持久化。
  - 选中的事件被删除（`deleteCustomCountdown`）或过期（`resolveDisplayedCountdown`）时自动清除选择并回落默认；新增更近事件不抢占已手动选中的展示；中英文文案由 `syncCountdownModalLang()` 同步。
- **过期置灰与自动清理**：
  - `CALENDAR_COUNTDOWN_RETENTION_DAYS = 7`，新增 `pruneExpiredCountdowns(now)`：`calendarDayDiff(today, date) <= -7` 的条目自动从列表 / localStorage 删除（保存失败则回滚），并清理指向它们的手动选择；在模块启动、`renderCalendarCountdown()`（含跨天 tick）、`renderCountdownList()`、`openCountdownModal()`、`confirmCountdownAdd()` 中调用；弹窗打开期间跨天清理会同步刷新列表与编辑态。
  - 过期未满 7 天的条目整行置灰（`.is-past` 名称与说明文字 `#9c9c9c`、浅灰底，保留编辑 / 删除，不提供「展示」按钮，仍参与 3 条列表高度与滚动条计数）。
  - 编辑校验与自动清理边界对齐：新增仍限今天及之后；编辑已有倒计时允许保留 / 改为今天或最近 6 天内历史日期（预览显示「已过去 N 天」），过期满 7 天（`days <= -7`）在预览中标红并在保存时拒绝；`confirmCountdownAdd()` 与 `updateCountdownPreview()` 使用同一阈值 `-CALENDAR_COUNTDOWN_RETENTION_DAYS + 1`。
- **验证（无头 Chromium v130）**：新增选择 / 恢复默认 / 持久化 / 删除清除 / 过期清理 / 边界校验 / 中英文 / 布局无溢出 29 项断言全过；v1.9.25 倒计时编辑与滚动条回归（历史日期用例改为昨天）21/21 通过；截图确认置灰、展示中高亮、恢复默认按钮与 4 条滚动条；0 JS 错误。
- 打包 `dist/iNewTab-1.9.26.crx` / `.zip`，删除旧 1.9.25 安装包（`1.9.18_副本.zip` 未动）。

## v1.9.25（2026-12-25）

**日历切月新增右下角翻页动画；已添加倒计时支持点击编辑内容与日期，超过 3 条显示滚动条。**

### 变更
- **切月翻页动画（`js/newtab.js` / `css/newtab.css`）**：新增 `captureCalendarPageSnapshot()` / `startCalendarPageTurn()` / `cancelCalendarPageTurn()`，`shiftCalendarMonth()`、`goToCalendarToday()`、`confirmCalendarJump()` 在重绘前克隆旧纸页（剥离 id、`inert`、禁用交互），以 `.calendar-turn` 遮罩层播放 560ms 翻页：
  - 几何：折线 `x+y=T`（`T` 从 `W+H` 缓动到 0，easeInOutCubic）从右下角扫向左上角；旧页被折线裁剪，被揭起的右下角区域沿折线镜像为纸背 `.calendar-turn-flap`（135° 渐变随 `--fold-pos` 同步折痕高光与暗边），折线处投影 `.calendar-turn-shadow` 落在已露出的新页上，旧页折痕侧 `.calendar-turn-shade` 补卷曲暗部；纸背滑出左上角时自然收尽并整体移除遮罩。
  - 流畅与鲁棒：每帧仅更新 `clip-path`、`--fold-pos` 与投影透明度，rAF 驱动、首帧对齐时间戳；`renderCalendarView()` / `closeImmersionView()` / `resetImmersionDom()` 取消旧动画，快速连点切月仅保留一层遮罩；`prefers-reduced-motion` 下跳过动画；克隆层不产生重复 id、不影响 `#calendarGrid` 与按钮可访问性。
- **倒计时编辑（`newtab.html` / `js/newtab.js` / `css/newtab.css`）**：
  - 列表条目主体改为 `<button class="calendar-countdown-item-edit">`，整行可点击进入编辑态（`.is-editing` 高亮当前条目）；`startCountdownEdit()` 回填名称与日期、标题变「编辑倒计时 / Edit countdown」、主按钮变「保存 / Save」、显示「取消编辑 / Cancel edit」（`#countdownEditCancel`，恢复新增模式并清空表单）。
  - `confirmCountdownAdd()` 同时处理新增与编辑：编辑保存时原地更新 `customCountdowns` 并持久化、保留原 `createdAt`、重新校验重复；新增仍限今天及之后，编辑允许保留 / 改为任意 1900–2100 有效日期（历史日期预览标注「已过去 N 天」且列表带 `is-past`）；保存失败回滚。删除正在编辑的条目自动恢复新增模式；`openCountdownModal()` / `closeCountdownModal()` 重置编辑态；中英文案随 `syncCountdownModalLang()` 同步。
  - 列表滚动条：条目固定高 47px、间距 6px，`.calendar-countdown-list` `max-height: calc(47px * 3 + 6px * 2)`，恰好完整显示 3 条；超过 3 条溢出滚动，`::-webkit-scrollbar` / `scrollbar-width: thin` 细滚动条常显（轨道与滑块圆角灰阶样式），`overscroll-behavior: contain`。

### 验证
- 无头 Chromium v130：翻页回归 23 项、倒计时编辑/滚动条回归 21 项全过；1024×768 与 1366×650 下弹窗无溢出、翻页遮罩与纸页内容区尺寸完全一致（720×476 / 720×381，顶边 48px）；放慢 3 倍逐帧截图确认右下角揭页、纸背镜像、折痕阴影与收尽过程，0 JS 错误。
- 打包 dist/iNewTab-1.9.25.crx / .zip，删除旧 1.9.24 安装包（dist 中用户自留 1.9.18_副本.zip 未动）。

## v1.9.24（2026-12-25）

**顶部倒计时高度增加一倍并同步放大字体（改用 rem），台历纸页与表格相应缩小。**

### 变更（`css/newtab.css`）
- **倒计时高度翻倍**：新增 `--cal-countdown-h: clamp(5.75rem, 7.2vw, 7rem)`（与 `--cal-topbar-size: clamp(2.875rem, 3.6vw, 3.5rem)` 完全对应 2 倍：1440 宽 103.68px、1024 宽 92px、1366 宽 98.35px）；`.calendar-countdown` 的 `min-height` 改用该变量，宽度上限改为 `min(36rem, calc(100vw - 2rem))`，内边距与圆角胶囊保持。
- **字体放大并改用 rem**：标签 `clamp(0.75rem, 0.9vw, 0.875rem)`（原 `10.5–11.5px`）、主文案 `clamp(1.0625rem, 1.55vw, 1.375rem)`（原 `12–15px`，1440 宽为 22px = 1.375rem）、副文案 `clamp(0.75rem, 0.95vw, 0.875rem)`（原 `10–11.5px`）；加号圆标 2rem、图标 0.875rem；`--cal-topbar-top` / `--cal-nav-gap` / `--cal-nav-reserve` 等同步改为 rem。
- **台历缩小**：新增 `--cal-paper-w: 45rem`（720px，原 760px）；`--cal-row-h: clamp(3.625rem, 8vh, 4.3125rem)`（58–69px，原上限 84px；矮屏媒体查询覆盖为 `clamp(2.8125rem, 7vh, 3.75rem)`）；`--cal-month-size: clamp(2.25rem, 5.3vw, 3.625rem)`（原上限 66px）；月份标签 `clamp(0.9375rem, 2.1vw, 1.375rem)`、星期 `clamp(0.6875rem, 1.25vw, 0.875rem)`、阳历 `--cal-solar-fs: clamp(0.9375rem, 1.75vw, 1.3125rem)`、农历 `--cal-lunar-fs: clamp(0.5rem, 0.85vw, 0.6875rem)`（英文 0.75vw / 0.625rem 上限）；纸页顶部内边距 3rem、单元格内边距与月份行下间距同步收紧。矮屏（`max-height:700px` 且 `min-width:721px`）太阳历 1.125rem / 农历 0.625rem、阳历数字高度 1.3em，避免任何日期格文字被裁切。
- **场景预留**：`.calendar-scene` 顶部内边距由 `top + --cal-topbar-size` 改为 `top + --cal-countdown-h + 1.875rem`（矮屏 +2.5rem），保证翻倍后的倒计时与台历挂环/纸页不重叠；按钮 50px 间距、末两行对齐沿用变量自动适配新行高。

### 验证（无头 Chromium，22 项断言全过，0 JS / 控制台错误）
- 1440×900：倒计时 103.68×360.46px、`min-height` = 2×按钮 51.84px；主/副/标签字号 22 / 13.68 / 12.96px；纸页 720×578.99px（旧 760×634.55）；月份 58px、行高 69px、星期 14px、阳历 21px；倒计时到挂环间距 62.76px、纸页到提示 71.36px；所有日期格无裁切。
- 多分辨率：1024×768（92px 高，间距 35.7px）、1366×650（98.35px，16px）、1280×720（92.16px，22.13px）、1280×700（16.01px）、900×800、800×700、600×700 均满足高度=2×按钮、倒计时居中不截断、上下不重叠、无滚动条、格内不裁切，按钮仍对齐表格末两行并保持 50 / 16 / 12px 间距。
- 回归：添加自定义倒计时「旅行出发」后主副文案完整、弹窗与持久化正常、焦点归还；英文模式 1440 / 1024 下 `10 days until 旅行出发` 不截断；按一次 Esc 待确认无滚动条、连按两次关闭焦点回日期无白框；截图确认中文 / 英文视觉比例。

---

## v1.9.23（2026-12-25）

**调整台历「今天 / 跳转」按钮位置：`#calendarTodayBtn` 对齐表格最后一行、`#calendarJumpBtn` 对齐倒数第二行，均位于台历右侧外侧 50px，与右上角「下个月」按钮同一列。**

### 变更
- **DOM 位置**：`#calendarTodayBtn`、`#calendarJumpBtn` 从 `#calendarView`（视口绝对定位）移入 `.calendar-sheet` 末尾，`.calendar-sheet` 改为 `position: relative` 作为定位容器；弹窗、倒计时、切月与焦点逻辑不变。
- **水平 50px、同列**：`.calendar-sheet > .calendar-today-btn { left:auto; right: calc(0px - var(--cal-nav-gap) - var(--cal-topbar-size)); }`，按钮左边缘位于台历（`calendar-sheet`）右缘外侧 `--cal-nav-gap` 处；常规宽度 50px，与 `.calendar-next-btn` 左边缘完全同列；`≤980px` 时随 `--cal-nav-gap` 同比缩小（16 / 12px）保证不出视口。
- **行对齐**：新增 `--cal-sheet-pad-b`（sheet 底部内边距）与 `--cal-row-h`（表格行高，`clamp(50px, 8.4vh, 84px)`；`max-height:700px` 且 `min-width:721px` 时 `clamp(44px, 7.8vh, 62px)`，由 `.calendar-view` 覆盖供 `.calendar-grid` 与按钮共用）。「今天」顶边 `calc(100% - padB - (rowH + btnSize) / 2)` 使其中心对齐第 6 行中心；「跳转」顶边再减一个 `rowH`，中心对齐第 5 行中心。移除 `.calendar-jump-btn` 原先 `bottom` 偏移规则。
- **可见性保持**：「今天」仍在非当前月份时显示（`.is-visible` 淡入），当前月份隐藏；「跳转」始终显示；英文 `Today / Go` 不变。

### 验证（无头 Chromium，25 项断言全过，0 JS / 控制台错误）
- 1440×900：切到上个月后，`today.cy - 最后一行 cy = -0.01px`、`jump.cy - 倒数第二行 cy = -0.02px`；`today.left = jump.left = next.left = 1150`，距台历右缘 50.00px；按钮间距等于行高（75.59px）不重叠；按钮均在纸页外且在视口内；场景无滚动条。
- 1024×768 / 1366×650 / 1280×700：间距均 50.00px、对齐误差 ≤0.02px、同列在视口内、无滚动条；900×800 / 800×700 / 600×700：间距自动变为 16 / 16 / 12px，仍对齐末两行并留 12px 视口边距。
- 回归：当前月「今天」隐藏；点击「今天」回到 2026-12 并自动隐藏；点击「跳转」打开弹窗、Esc 仅关弹窗并归还焦点无描边；倒计时弹窗正常；按一次 Esc 待确认无滚动条、连按两次关闭后焦点归还日期；英文模式文案与位置正确；截图确认 1440 / 1024 / 900 视觉。

---

## v1.9.22（2026-12-25）

**调整切月按钮位置：与月份放在同一行，左右按钮分别距 `calendar-sheet` 容器 50px。**

### 变更
- **DOM 结构**：`#calendarPrevBtn` / `#calendarNextBtn` 从 `.calendar-topbar` 移入 `.calendar-sheet` 内新增的 `.calendar-head-row`（`按钮 + .calendar-head + 按钮`），`.calendar-topbar` 仅保留居中倒计时。
- **同一行对齐**：`.calendar-head-row` 使用横向 flex（`align-items:center; gap:var(--cal-nav-gap)`），按钮使用 `position:static; flex:none`，不再相对视口定位；垂直中心与月份行完全一致（与月份数字中心误差约 1px）。
- **距 sheet 容器 50px**：`.calendar-sheet` 增加 `--cal-sheet-pad-x`；`.calendar-head-row` 左右负外边距 `calc(0px - var(--cal-sheet-pad-x) - var(--cal-nav-gap) - var(--cal-topbar-size))` 向两侧展开，按钮外缘正好落在 `calendar-sheet` 外侧 `--cal-nav-gap`（默认 `50px`）处，同时 `.calendar-head` 的左右内边距补回 `sheet 内边距 + 原标题内边距`，月份 / 年月文字位置保持不变；原 `.calendar-head` 底部间距移至 `.calendar-head-row` 的 `margin-bottom`。
- **窄屏适配**：`.calendar-paper` 宽度改为 `min(760px, 93vw, calc(100vw - 2 × reserve))`（以两个 `calc(100vw - var(--cal-nav-reserve))` 相减书写，兼容不支持乘法的 calc）；`@media (max-width: 980px)` 下 `--cal-nav-gap: clamp(8px, 2vw, 16px)`，按钮始终完整显示在视口内。

### 验证（无头 Chromium，25 项断言全过，0 JS / 控制台错误）
- 1440×900：`sheet.left - prev.right = 50.00`、`next.left - sheet.right = 50.00`；两按钮与月份数字垂直中心误差 1px；按钮为圆形、不进入纸页内容；顶部仅倒计时且中心 720，不遮挡台历；无滚动条。
- 1024×768、1366×650、1280×700：左右间距均精确 50px，与月份同行，按钮在视口内，无滚动条（含 Esc 待确认）；1024×768 按一次 Esc 无滚动条，连按两次 Esc 关闭并归还焦点无白框。
- 900×800 / 800×700 / 600×700：间距自动收窄为 16 / 16 / 12px，按钮距视口左右各 12px，无横向溢出，无滚动条。
- 回归：左右按钮切月（2026-12 → 2026-11 → 2026-12）、倒计时点击弹窗与添加自定义事件持久化、T 中英切换后按钮 `title` 与倒计时文案均正常；截图确认 1440 / 1024 / 900 视觉。

---

## v1.9.21（2026-12-25）

**全屏日历新增顶部工具条：左上「上个月」/ 右上「下个月」圆形按钮，顶部居中「倒计时」（默认最近的中国节日，点击可添加 / 删除自定义日期倒计时）。**

### 变更
- **顶部工具条**：`#calendarView` 内新增 `.calendar-topbar`（绝对定位顶部，三列网格：左 / 居中 / 右）。左右按钮 `#calendarPrevBtn` / `#calendarNextBtn` 复用「今天」按钮的圆形纸感样式（`.calendar-today-btn.calendar-nav-btn.is-visible` + 内联 SVG 箭头），点击分别调用 `shiftCalendarMonth(-1)` / `shiftCalendarMonth(1)`，中英文 `title` / `aria-label` 由 `syncCalendarTopbarLang()` 同步（`上个月 / 下个月` ↔ `Previous month / Next month`）。
- **倒计时展示**：`#calendarCountdown`（`role=button`、`tabindex=0`）居中显示「倒计时」红色标签 + 主文案 + 副文案 + 加号圆标；默认通过 `findNearestChineseFestival()` 从今天（含当天）起逐日扫描 `getCalendarInfo()`，取最近的中国节日（元旦 / 劳动节 / 国庆节 / 清明 / 除夕 / 全部农历节日），主文案 `距离 X 还有 N 天`（当天 `今天是 X`），副文案为阳历日期，农历节日追加 `农历X月Y日`；英文模式标签 `Countdown`、节日名用 `CAL_FESTIVAL_EN`、文案 `N days until X` / `Today is X`、日期 `Jan 1, 2027`。
- **自定义倒计时**：点击倒计时 div（或聚焦后按 `Enter` / `空格`）打开 `#countdownModal`（复用 `.calendar-jump-modal` 纸感卡片样式）：事件名称（`maxlength=24`，首尾与连续空白折叠）+ 目标日期（`min` 为今天、`max=2100-12-31`）+ 实时预览（`距离 YYYY年M月D日 还有 N 天` / `就是今天` / 过去日期红字提示）+ 已添加列表（按日期升序，显示剩余天数，过去项标注 `已过去 N 天`，每项带「删除」）。确认时校验空名称、非法 / 过去日期、重复名称+日期、上限 50 个；保存到 `localStorage['inewtab.calendarCountdowns.v1']`（`[{ id, name, date, createdAt }]`），成功 / 删除均 toast 并即时刷新顶部。
- **展示优先级**：`getActiveCountdown()` 优先取最近一个未过去的自定义倒计时（副文案带 `· 自定义` / `· Custom`），全部过期或删除后自动回落到最近的中国节日。
- **弹窗与键盘**：`countdownModalOpen` 在 `onGlobalKeydown()` 最前拦截——`Esc` 仅关闭弹窗，其余按键完全交给表单（输入框内 `T` / 方向键不切换语言或月份、不触发 Esc 待确认）；`Enter` 在输入框内由表单 `submit` 提交；取消 / 点击遮罩关闭；关闭后焦点归还倒计时 div 且不显示焦点描边（`.is-return-focus`）；与日期跳转弹窗互斥，关闭沉浸界面时同步关闭。`tickClock()` 跨天时自动刷新倒计时；`setCalendarLanguage()` 同步弹窗文案。
- **布局**：`.calendar-view` 新增 `--cal-topbar-top` / `--cal-topbar-size`，`.calendar-scene` 顶部预留 `calc(top + size + 42px)`（矮屏媒体查询同步），保证顶部工具条不遮挡台历挂环且常规分辨率不产生滚动条。

### 验证（无头 Chromium，52 项断言全过，0 JS / 控制台错误）
- 1440×900：左右按钮同尺寸圆形、位于顶部两角且与倒计时顶线对齐；倒计时精确居中（中心 720）、默认 `距离 元旦 还有 7 天 / 2027年1月1日`；三元素不重叠、不遮挡台历，场景无滚动条。
- 切月：点击左按钮 2026-12 → 2026-11（「今天」按钮出现），右按钮切回、再切跨年到 2027-01；点击「今天」回到当前月，方向键切月回归正常。
- 弹窗与自定义：空名称、过去日期被拦截；当天事件保存为 `今天是 今天 开始`（空白折叠）；添加 +10 天 / +40 天事件按日期升序列出，顶部保持更近的 +10 天事件，重复添加被拦截；删除 +10 天后顶部自动切到 +40 天，删除全部回落到元旦；`localStorage` 持久化，刷新页面后仍显示。
- 弹窗交互：`Esc` 只关弹窗不进入 Esc 待确认、点击遮罩关闭、`Enter` 打开；关闭后焦点归还倒计时且 `outline` 为 none，失焦后 `.is-return-focus` 移除。
- 1024×768 与 1366×650 / 1280×700 / 1280×720 / 1440×900 布局探测：顶部三元素不重叠、居中、不遮挡台历、无滚动条（含 Esc 待确认状态）；连按两次 `Esc` 关闭后焦点回日期无白框、重新打开保留自定义事件。
- 英文模式（`T`）：按钮 `aria`、`Countdown` 标签、`7 days until New Year's Day`、弹窗与列表标签（`Event name / Target date / Saved countdowns / Delete`）、添加 `Trip 2027` 后的 `15 days until Trip 2027 / Jan 9, 2027 · Custom` 均正确；弹窗内输入框按 `T` / 方向键不切语言或月份。截图确认中文 / 英文界面与弹窗视觉。

---

## v1.9.20（2026-12-24）

**站点 ID 统一改为数字表示（内置站点 1–138，新增站点从当前最大数字 ID 递增）。**

### 变更
- `js/nav-data.js`：138 个内置站点 `id` 由 `common-1`、`ai-1` 等改为数字字符串 `"1"`–`"138"`（分类 ID 保持不变）；追加导出 `LEGACY_LINK_ID_MAP`（旧 ID → 新数字 ID）供历史数据迁移。
- `normalizeNavStore()`：加载 `navCustom` 时自动迁移历史数据——`removed`、`overrides` 键、`order` 列表与 `custom[].id` 中的旧内置 ID 走 `LEGACY_LINK_ID_MAP` 映射，旧自定义 ID（`custom-*` 等非数字 ID）按当前最大数字 ID 顺序分配互不冲突的新数字 ID；重复数据仍去重。
- 新增 `nextNumericLinkId()`：新建站点时取内置站点、自定义站点、覆盖 / 排序 / 删除记录中的最大数字 ID + 1，不再生成 `custom-xxxx-xxxx` 形式的站点 ID（自定义搜索引擎的 ID 不受影响）。
- 设置中心「网站管理」ID 列、首页磁贴 `data-link-id`、站点编辑 / 删除 / 覆盖 / 排序 / 图标定位等全部沿用数字 ID，逻辑不变。

### 验证（无头 Chromium）
- 全新环境：网站管理表格全部 138 个站点 ID 为纯数字 `1`–`138`；新增站点保存后 ID 为 `139`，首页新磁贴 `data-link-id="139"`，刷新与重新打开设置中心保持一致；再新增第二个站点 ID 为 `140`。
- 迁移：写入旧格式 `navCustom`（`common-13` 删除、`common-1` 改名、`order.common` 以 `common-3` 开头、`custom` 含 `custom-abc-123`），刷新后仍生效且所有站点 ID 为数字（旧自定义站点分配为 `139`）；执行一次排序保存后存储中 `removed` / `overrides` / `order` / `custom` 全部为数字 ID，再次刷新顺序与改名保持；第二次加载不会重复分配 ID。
- 拖拽排序回归：编辑模式拖动磁贴与网站管理拖动手柄均正常保存数字 ID 顺序；0 JS / 控制台错误。

---

## v1.9.19（2026-12-24）

**新增：首页编辑模式与设置中心「网站管理」支持拖动图标 / 行排序；添加网站弹窗提供「自动抓取」按钮。**

### 变更
- **自定义排序数据模型**：`navStore` 新增 `order: { [categoryId]: [linkId, ...] }`，`normalizeNavStore()` 校验去重，`buildNavCategories()` 合并内置 + 自定义站点后按 `order` 稳定排序（未列出的站点保持原相对顺序追加在后）；`hasNavCustomizations()` 纳入排序，恢复默认导航时一并清除。
- **通用排序映射**：`buildReorderedCategoryIds(categoryId, oldVisibleIds, newVisibleIds)` 把「当前可见项的新顺序」映射回分类完整顺序（分页 / 筛选 / 搜索结果之外的站点位置不变）；`commitCategoryOrder()` 写入 `navStore.order`、持久化 `navCustom` 并调用 `afterNavMutation()` 刷新首页与设置中心。
- **首页编辑模式拖拽**：`buildTile` 禁用磁贴原生拖拽；`bindSortableEvents()` 绑定指针事件（鼠标 / 触摸统一）。按住磁贴移动超过 6px 开始拖拽：生成 `.tile-drag-ghost` 悬浮副本跟随指针并放大 1.05，原磁贴 `.is-dragging` 半透明占位；`reorderTileAtPoint()` 按最近行 + 行内水平中线实时插入；松手计算新顺序并保存，拖拽后的 `click` 通过 `suppressGridClick` 拦截避免误开编辑弹窗；拖拽中按 `Esc`、窗口失焦 / 缩放 / `pointercancel` 取消并还原顺序且不退出编辑模式。编辑模式提示条文案补充「拖动图标可调整顺序」。
- **设置中心 · 网站管理拖拽**：表格新增首列「排序」（表头 + 每行 `.nav-drag-handle` 六点手柄图标），`onTablePointerDown` / `reorderTableRowAtPoint()` 支持按住手柄上下拖动行（仅在同分类行之间交换位置），松手保存并 toast「已调整站点顺序」；空状态列 `colSpan` 改为 9。
- **添加网站自动抓取**：`openLinkEditor()` 添加模式不再隐藏 `#linkAutoFetchBtn`（原先仅编辑已有站点显示），首页右键「添加网站」与设置中心「添加网站」均可一键抓取图标 / 名称 / 描述，抓取逻辑与提示不变。
- 样式：`.tile-drag-ghost`、`.tile.is-dragging`、`body.is-tile-dragging`、`.nav-table .cell-sort`、`.nav-drag-handle`、`tr.is-dragging` 等。

### 验证（无头 Chromium，1440×900；本地 HTTP 测试站点）
- 首页：非编辑模式拖动不生效；右键进入编辑模式后提示条含拖动说明；拖拽第 1 个磁贴到第 3 个位置出现跟随副本 / 占位样式，松手顺序变为 `common-2, common-3, common-1…`，未误开编辑弹窗、无残留节点；`chrome.storage.local.navCustom.order.common` 已保存，刷新后顺序保持；拖拽中按 Esc 取消还原且仍处编辑模式。
- 网站管理：表头首列为「排序」、每行有手柄；拖动同分类第一行到第二行下方后顺序互换并持久化，刷新后保持且首页同步。
- 添加网站：首页右键「添加网站」弹窗显示「自动抓取」按钮；填入本地测试网址点击后成功抓取 `<title>` 名称、meta 描述与 SVG 图标（转为 `data:image/svg+xml;base64,…`），提示保存后生效；保存后首页出现新磁贴并带抓取图标；编辑已有站点时按钮同样可用。
- 23 项断言全部通过，0 JS / 控制台错误；截图确认编辑模式提示、网站管理排序列与添加网站弹窗。

---

## v1.9.18（2026-12-21）

**日期跳转支持阳历 / 农历两种格式：弹窗内切换，农历可选年 / 月 / 日（含闰月与大小月），实时预览对应日期。**

### 变更
- 新增 `lunarToSolar(year, month, day, isLeap)`：基于 `LUNAR_INFO` 从 1900 年正月初一（1900-01-31）累加农历年 / 月天数反推阳历日期；校验年份 1900–2100、闰月仅在该年确有闰月时有效、日期不超过当月 29/30 天、结果不超出 2100 年。
- 弹窗 `#calendarJumpModal` 新增 `阳历 / 农历` 切换标签 `#calendarJumpTabSolar / #calendarJumpTabLunar`、阳历面板 `#calendarJumpSolarPane`（原日期输入框）、农历面板 `#calendarJumpLunarPane`（`#calendarJumpLunarYear` 1900–2100、`#calendarJumpLunarMonth` 正月…腊月并按当年闰月插入「闰X月」、`#calendarJumpLunarDay` 初一…三十按大小月 29/30 天联动）、预览行 `#calendarJumpPreview`。
- `setCalendarJumpMode(mode, { sync })`：阳历 → 农历时用当前阳历日期反推并填充农历下拉；农历 → 阳历（切换或取消后再打开）时把当前农历选择换算为阳历回填输入框；切换时聚焦对应首个控件。`syncLunarSelectsFromDate()` 在打开弹窗时按默认阳历日期初始化农历下拉；农历年 / 月变化时重建月 / 日选项并夹紧超范围日期（如闰月消失时回退到同月常规月）。
- 预览：阳历模式显示「对应农历：2026年正月初一」样式，农历模式显示「对应阳历：2026年2月17日」样式；英文模式为 `Solar: Feb 17, 2026` / `Lunar: 2026, month 1, day 1`，日期非法时红字提示。
- `confirmCalendarJump()` 按当前格式解析：农历选择经 `lunarToSolar` 换算为阳历日期后跳到对应月份并高亮该阳历日期格（`calendarSelectedKey = YYYY-MM-DD`）；非法农历提示 toast 不关闭弹窗。`calendarJumpMode` 在同一次日历会话内保持上次选择。
- 英文适配：标签 `Solar / Lunar`，年份 `2026`、月份 `Month 1 / Leap 2`、日期 `Day 15`，弹窗静态文案同步。

### 验证（无头 Chromium）
- 换算正确性：`lunarToSolar(solarToLunar(d)) === d` 抽样覆盖 1900–2100 多个日期；已知日期：农历 2026 正月初一 → 2026-02-17（春节）、2025 正月初一 → 2025-01-29、2025 闰六月初一 → 2025-07-25；非法输入（2026 闰正月、小月三十、年份越界）返回 null。
- 农历跳转：打开弹窗切「农历」→ 下拉默认对应当前日期（2026-12-21 → 农历 2026 年冬月十三）→ 选 2026 年 正月 初一 → 预览「对应阳历：2026年2月17日」→ 确认后日历切到 2026年2月并高亮 17 日；闰月年（2025）月份下拉含「闰六月」，2026 不含闰月；小月（29 天）日期下拉仅 29 项，切换大月为 30 项。
- 格式互转：农历选 2025 年 闰六月 初一 → 切回阳历输入框为 2025-07-25、预览「对应农历：2025年闰六月初一」；阳历选 2026-02-17 → 切农历显示 2026 年 正月 初一。
- 取消 / 重新打开后保持上次格式且农历值同步；英文模式标签与预览文案正确；0 JS / 控制台异常，截图确认。

---

## v1.9.17（2026-12-21）

**全屏日历右侧新增圆形「跳转」按钮：点击弹出日期选择框，跳转到指定日期所在月份并高亮该日期。**

### 变更
- `#calendarView` 内新增 `#calendarJumpBtn`（复用 `.calendar-today-btn` 圆形纸感样式并加 `.calendar-jump-btn`，默认 `.is-visible` 始终显示），绝对定位在「今天」按钮上方 30px：`bottom: calc(clamp(10px,2.2vh,22px) + 60px + clamp(46px,3.6vw,56px))`；中英文案 `跳转` / `Go`（`title` / `aria-label`：`跳转到指定日期` / `Jump to a date`）。
- 新增日期跳转弹窗 `#calendarJumpModal`（`role=dialog`、纸感卡片 + 原生 `<input type="date" min="1900-01-01" max="2100-12-31">`、取消 / 跳转按钮）：`openCalendarJumpModal()` 默认填入当前查看月的 1 日（当前月则为今天）或上次跳转日期并聚焦输入框；`confirmCalendarJump()` 校验合法日期且年份 1900–2100（非法时 toast 提示），设置 `calendarViewYear / calendarViewMonth`、记录 `calendarSelectedKey = YYYY-MM-DD` 并重渲染；`closeCalendarJumpModal()` 支持取消按钮、点击遮罩、Esc；焦点归还「跳转」按钮时加 `.is-return-focus`（`blur` 移除）并隐藏焦点描边，避免关闭弹窗后按钮出现金色焦点框。
- 选中态：`renderCalendarView()` 为目标日期格添加 `.is-selected`（`box-shadow: inset 0 0 0 2px #2d6eff; background: rgba(45,110,255,.1)`），aria 增加「已选中 / selected」；方向键切月、回今天、重新打开日历时清空选中。目标月若非当前月，「今天」按钮照常出现，两者可同时使用。
- 键盘：`onGlobalKeydown()` 顶部优先处理弹窗——Esc 只关闭弹窗（不进入 Esc 待确认）、Enter 确认跳转，其余按键交给日期输入框原生处理（方向键改日期、Tab 切换焦点），不会触发日历切月 / T 切语言；关闭沉浸界面时同步关闭弹窗。

### 验证（无头 Chromium，1440×900 / 1024×768）
- 跳转按钮与「今天」按钮同宽高、同为 50% 圆角、右对齐，垂直间距精确 30px（`today.top - jump.bottom = 30`），且与底部快捷键提示不重叠。
- 点击「跳转」弹出弹窗并聚焦日期输入框；输入 `2025-10-01` 点「跳转」→ 日历切到 2025年10月，1 日格带 `.is-selected` 蓝色内描边，「今天」按钮出现；切月后选中态清除；点击「今天」回到当前月并清除选中。
- 弹窗 Esc 关闭不触发日历 Esc 待确认；Enter 确认有效；非法 / 越界日期被拦截并 toast；点击遮罩关闭；英文模式按钮与弹窗文案为 `Go` / `Jump to date` / `Cancel`。
- 0 JS / 控制台异常，截图确认视觉。

---

## v1.9.16（2026-12-21）

**修复：全屏日历按一次 Esc 进入待确认状态后，页面底部出现横向滚动条。**

### 原因
`.immersion-hint.is-armed` 对整行绝对定位（`left:0; right:0`）的底部提示应用 `transform: scale(1.04)`，放大后宽度 1440 → 1497.6px，撑大 `.calendar-scene` 的 `scrollWidth`（1440 → 1469）；由于 `overflow-y:auto` 使 `overflow-x` 计算为 `auto`，底部出现横向滚动条并挤占 15px 高度。

### 变更
- `.immersion-hint.is-armed` 移除 `transform: scale(1.04)`，改为 `text-shadow: 0 0 12px rgba(255, 209, 102, 0.35)` 保持强调效果；颜色与字重不变。
- `.calendar-scene` 显式设置 `overflow-x: hidden; overflow-y: auto`，杜绝横向滚动条；矮屏纵向滚动保留。

### 验证（无头 Chromium，1440×900 / 1024×768）
- 全屏日历按 1 次 Esc：待确认文案出现、`is-armed` 生效，`.calendar-scene` 的 `scrollWidth === clientWidth`、无横向滚动条（`clientHeight === offsetHeight`），提示宽度不再超出视口；再按 Esc 正常关闭。
- 全屏时钟按 1 次 Esc 同样无滚动条；退出待确认（超时 / 二次 Esc）恢复正常。

---

## v1.9.15（2026-12-21）

**修复：连续按两次 Esc 关闭全屏时钟 / 日历后，首页被点击的时间或日期出现白色焦点边框。**

### 原因
`closeImmersionView()` 收尾时程序化调用 `immersionReturnFocus.focus({ preventScroll: true })`，Chrome 会按 `:focus-visible` 启发式判定为键盘焦点并绘制 2px 白色描边。

### 变更
- 焦点归位前给目标（`#clockTime` / `#clockDate`）加上 `.is-return-focus` 标记，并监听一次性 `blur` 在焦点离开时移除。
- CSS 增加 `.clock-time.is-return-focus:focus / :focus-visible`、`.clock-date.is-return-focus:focus / :focus-visible` 的 `outline: none`（放在原 `:focus-visible` 规则之后、优先级更高）；保留焦点归位本身，后续用 Tab 等方式重新聚焦仍正常显示焦点框。

### 验证（无头 Chromium）
- 进入全屏时钟 / 日历后连按两次 Esc：焦点回到被点击元素，`outline-style: none`，无边框；重新进入并直接连按 Esc 再次验证。
- 焦点移走后 `.is-return-focus` 被移除；通过 Tab 重新聚焦时间 / 日期时正常显示焦点框（不影响键盘可达性）。

---

## v1.9.14（2026-12-21）

**全屏日历：不在当前月份时，右下角显示圆形「今天」按钮，点击快速回到当天。**

### 变更
- `#calendarView` 内新增 `#calendarTodayBtn.calendar-today-btn`，绝对定位在日历视图右下角，圆形纸感按钮（直径 `clamp(46px, 3.6vw, 56px)`，红字），带淡入 / 上浮过渡；默认 `opacity:0; visibility:hidden; pointer-events:none`，仅 `.is-visible` 时显示。
- `renderCalendarView()` 根据 `isCurrentMonth` 切换 `.is-visible`；中英文文案随 `calendarLang` 切换（`今天` / `Today`，`title` 与 `aria-label` 同步为 `回到今天` / `Back to today`）。
- 新增 `goToCalendarToday()`：把 `calendarViewYear / calendarViewMonth` 重置为当前真实年月并重新渲染（今日红圈恢复、按钮自动隐藏）；在 `bindImmersionEvents()` 中绑定点击。

### 验证（无头 Chromium，1440×900 / 1024×768）
- 打开日历（当前月）：按钮不可见；按 ← / ↑ 切到上个月后按钮淡入可见，尺寸为正方形（宽高相等、`border-radius:50%`），位于视口右下角且不遮挡底部快捷键提示。
- 点击「今天」：回到当前年月（2026年12月）、今日（21 日）红圈恢复、按钮自动隐藏；再切到下个月（跨年到 2027年1月）→ 按钮再次出现 → 点击回到当前月。
- 英文模式（T 键）：非当前月按钮文字变为 `Today`，`aria-label` / `title` 为 `Back to today`，字号缩小不溢出圆形；切回中文恢复「今天」。
- 全屏状态下同样可点击回到今天；0 JS / 控制台异常，截图确认视觉。

---

## v1.9.13（2026-12-21）

**浏览器全屏状态下禁止切换时间 / 计时器（T 键与切换按钮均无效）。**

### 变更
- 新增 `isClockFullscreen()`（`#clockView.is-fullscreen` 或 `document.fullscreenElement === #clockView`）。
- `setClockViewMode()` 入口统一拦截：全屏状态下直接返回，`T` 键与 `#clockStyleQuickBtn` 点击均无法在时间与计时器之间切换；退出全屏后恢复。
- `syncClockFullscreenUi()` 同步刷新底部快捷键提示：全屏时时钟提示不再显示「T 切换时间 / 计时器」，改为「F 退出全屏」（待确认 Esc 文案同步）；退出全屏恢复。

### 验证（无头 Chromium，全屏 API 桩）
- 时间模式下按 F 进入全屏后按 T：仍为时间模式；退出全屏按 T：切到计时器；计时器模式下进入全屏按 T：仍为计时器；全屏时程序化点击 `#clockStyleQuickBtn` 不切换；退出全屏点击切换按钮恢复可用。
- 全屏时底部提示不含「T 切换」，含「F 退出全屏」；退出全屏提示恢复含 T。

---

## v1.9.12（2026-12-21）

**计时器暂停改为长按 1 秒（按钮或空格均可）、暂停后橙色「继续」按钮；浏览器全屏自动隐藏翻页/表盘与正计时/倒计时切换按钮。**

### 变更
- **长按控件通用化**：将重置按钮的长按进度圈逻辑抽成 `createTimerHold({ durationMs, ringPath, button, onComplete })`（按住顺时针走满时长触发回调，提前松手逆时针退回直至进度圈消失），重置仍为 2 秒（红色圈），暂停为 1 秒（橙色圈 `#timerPauseRingPath` / `.timer-pause-ring-progress`）。
- **暂停按钮**：计时中点击「暂停」不再直接暂停；按住 `#timerStartBtn` 满 1 秒或长按空格满 1 秒才触发 `pauseTimer()`，期间 `#timerPauseRingPath` 以 `strokeDashoffset = 1 - progress` 顺时针填充；提前松手（`pointerup/pointercancel/pointerleave/blur` 或空格 `keyup`）逆时针退回。长按完成后松手产生的 `click` 通过 `timerPauseHold.justCompleted` 吞掉，避免立刻恢复计时。其他状态（未开始 / 暂停 / 时间到）点击按钮或按空格仍是即时开始 / 继续 / 重新开始。
- **暂停后橙色「继续」**：按钮文字改由 `#timerStartLabel` 承载（不再覆盖内嵌 SVG 进度圈）；`renderTimerControls()` 为暂停态添加 `.is-paused`（橙色渐变背景、橙色描边与阴影），点击一下即继续计时；重置 / 切换正倒计时 / 预设 / 倒计时结束时取消未完成的暂停长按。
- **全屏自动隐藏**：`.clock-view.is-fullscreen / :fullscreen` 下 `.clock-style-tabs`（翻页 / 表盘）`display:none`；`.timer-clock .timer-mode-switch`（正计时 / 倒计时）沿用视觉隐藏（`visibility:hidden; opacity:0; pointer-events:none`）保留占位，计时器卡片与操作区不上移；与已有的右下角切换按钮隐藏规则一致，退出全屏恢复。

### 验证（无头 Chromium，1440×900，全屏 API 桩）
- 暂停长按：按下暂停按钮 0.5 秒松手 → 仍在计时、无暂停、进度圈逆时针归零后消失；按住 1 秒 → 暂停、显示「继续」、背景为橙色（`is-paused`）、进度圈消失；松手产生的 click 不触发继续；点击橙色继续按钮 → 恢复计时、恢复蓝色「暂停」。
- 空格：计时中轻点空格（<1 秒）不暂停，长按 1 秒暂停；暂停后单按空格或点击按钮立即继续；空闲时按空格立即开始。
- 重置回归：长按 2 秒归零，提前松手退回；暂停后重置可回到 idle。
- 全屏：进入全屏后 `.clock-style-tabs` 与 `.timer-mode-switch` 不可见（时间模式与计时器模式各自验证），计时器卡片与操作区位置不偏移；退出全屏恢复显示；右下角切换按钮仍隐藏。

---

## v1.9.11（2026-12-21）

**全屏日历：方向键切换月份、表格内容居中对齐并放大星期字号、中文 / 英文双语（默认中文并跟随系统语言，T 键切换）。**

### 变更
- **月份切换**：新增 `calendarViewYear / calendarViewMonth` 状态，`openCalendarView()` 重置到当前月，`shiftCalendarMonth(delta)` 处理跨年；全屏日历打开时 `onGlobalKeydown` 将 `↑ / ←` 映射为上个月、`↓ / →` 映射为下个月（阻止默认滚动、组合键不触发）；「今天」红圈仅在当前真实年月显示。
- **居中与字号**：`.calendar-weekdays span` 去掉左内边距改 `text-align: center`，星期字号由 `clamp(8.5px,1.1vw,11px)` 放大为 `clamp(11.5px,1.45vw,17px)` 并加粗至 600；`.cal-cell` 改为 `align-items: center; text-align: center`，`.cal-lunar` 居中；日历底部快捷键提示绝对定位固定在页面底部（`↑ / ← 上个月 · ↓ / → 下个月 · T 中 / 英切换 · 连续按两次 Esc 返回首页`），随 Esc 待确认与语言切换同步。
- **中文 / 英文双语**：新增 `calendarLang`（`localStorage` 键 `inewtab.calendarPrefs.v1`）。首次按 `navigator.languages` 首选语言判断：`zh*` → 中文、`en*` → 英文、其它 / 无法识别 → 默认中文；`T` 键在中文 / 英文间切换并持久化。中文：表头 `周日…周六`、月份 `2026年12月`、农历 / 节日中文、aria 中文；英文：表头 `SUN…SAT`、月份 `Dec 2026`、农历 `Lunar 月/日`（闰月 `Lunar Leap 月/日`）、节日英文对照（New Year's Day / Spring Festival / Mid-Autumn Festival 等）、完整 aria（如 `December 21, 2026 Monday, Lunar month 11 day 13, today`）；英文模式 `.cal-lunar` 字号略缩小避免溢出。帮助弹窗补充日历快捷键说明。

### 验证（无头 Chromium，1440×900 / 1024×768）
- 默认系统 zh-CN → 中文：2026年12月表头周日…周六、31 天 + 11 空格共 42 格、今天 21 日红圈；箭头切月：← / ↑ → 2026年11月 / 10月（30 / 31 天、无今天），→ / ↓ 回 12 月（今天恢复），→ → 2027年1月（31 天、today 0、空格 11），← 回 2026年12月；按键不滚动页面。
- 星期字号 17px / 600（1024 下 14.85px）；7 个星期文字水平居中误差 0px；抽查 10 个日期格内数字与农历文字居中、`align-items:center`、`text-align:center`，偏移均 ≤2px。
- `T` 切英文：表头 SUN…SAT、`Dec 2026`、全部单元格无中文字符、`Lunar 11/13`、aria 英文；英文下箭头仍可切到 `Jan 2027`；`T` 切回中文保留当前月份；语言持久化并在刷新后恢复（中 / 英均验证）；移除偏好并模拟 `navigator.languages=['en-US']` 自动英文，清除覆盖后恢复默认中文；Esc 待确认与关闭在英文下正常。
- 1440×900 / 1024×768 中英文四组：纸张完整在视口内、无横向溢出、星期单行、底部提示位于视口底部（bottom 880 / 900、751 / 768）；41 项断言全过，0 个 JS / 控制台异常；中英文截图确认视觉效果。

## v1.9.10（2026-12-21）

**计时开始后：模式切换与倒计时输入行仅视觉隐藏，保留占位，卡片与操作按钮位置不再跳动。**

### 变更
- `.clock-view.is-timer-mode.is-timer-running .timer-mode-switch` 与 `.timer-clock.is-running .timer-countdown-row` 由 `display: none` 改为 `visibility: hidden; opacity: 0; pointer-events: none`：元素从交互与无障碍树中移除、视觉消失，但盒子尺寸与位置保留，因此下方 `.timer-controls`（开始 / 暂停、重置、状态）不会上移，上方翻页卡片也不会下移。
- 仅在倒计时模式（`is-down-mode`）下 `.timer-countdown-row` 参与布局；运行中同样仅视觉隐藏，暂停、重置、倒计时结束后恢复可见与可输入。
- 底部 Esc 提示继续沿用 `display: none`（绝对定位固定在视口底部，不占布局空间，隐藏不影响任何控件位置）。

### 验证（无头 Chromium，1440×900 / 1024×768）
- 正计时：开始前 / 运行中 / 暂停 / 继续，模式切换盒均为 `flex`、top 416.9、高 42px；运行中 `visibility: hidden`、`opacity: 0`、`pointer-events: none`；卡片 top 191.5、`timer-controls` top 473.5 及开始 / 重置 / 状态三者 top 全程不变。
- 倒计时：开始前 / 运行中 / 暂停 / 倒计时结束，模式切换 top 392.6、倒计时输入行 top 449.2（高 34px）、卡片 top 167.3、`timer-controls` top 497.7 全程不变；运行中输入行同样 `flex + visibility: hidden + opacity: 0`，暂停与结束后恢复可见。
- 1440×900 与 1024×768 运行中无横向溢出；20 项断言全过，0 个 JS / 控制台异常；截图对比暂停前后控件位置一致。

## v1.9.9（2026-12-21）

**首页顶部：移除 `.clock` 左边框，网站区与时钟之间改用与 `.clock-divider` 同款的独立分隔线。**

### 变更
- 删除 `.clock` 的 `border-left: 2px solid rgba(255,255,255,.62)`、`margin-left: 8px`、`padding-left: 16px` 与边框辉光；网站区与时钟之间新增 `<span class="clock-divider brand-divider" aria-hidden="true"></span>`，样式与时间 / 日期之间的 `.clock-divider` 完全一致（`3px × 26px`、`border-radius: 2px`、`rgba(255,255,255,.42)`、`box-shadow: 0 1px 6px rgba(0,0,0,.28)`），由 `.brand-group` 的 `gap: 12px` 控制两侧间距。
- 隐藏规则细化为：仅隐藏时间或日期时只隐藏 `.clock` 内部的 `.clock-divider`（网站分隔线保留，与原「时钟仍显示时网站竖线保留」一致）；两者都隐藏时同时隐藏 `.clock` 与 `.brand-divider`，并收起 `.brand-group` 间距。

### 验证（无头 Chromium）
- `.clock` 计算样式 `border-left: 0px none`；网站分隔线存在且与内部 `.clock-divider` 的宽 / 高 / 圆角 / 背景色 / 阴影完全一致；位于网站与时钟之间无重叠（brand right 145 ≤ divider 157–160 ≤ clock 172）。
- 仅隐藏时间：网站分隔线保留、内部竖线隐藏、日期可见；仅隐藏日期：网站分隔线保留、内部竖线隐藏、时间可见；全部隐藏：时钟与网站分隔线均为 `display:none`、间距 0px；恢复后全部显示。
- 1440×900 与 1024×768 顶栏无横向溢出、时钟不与右上角按钮重叠；11 项断言全过，0 个 JS / 控制台异常；截图确认新分隔线视觉效果。

## v1.9.8（2026-12-21）

**全屏时钟与计时器的时 / 分 / 秒之间加冒号；新增 T 键切换时间 / 计时器；快捷键说明统一固定在页面底部。**

### 变更
- **冒号分隔**：翻页时钟与计时器的三张 `flip-card` 之间各插入 1 个 `.flip-colon`（共 2 个），顺序为 `时 : 分 : 秒`；冒号高度与卡片一致、字号为卡片高度的 52%，与卡片同一字体 / 文字颜色 / 辉光；`.flip-cards` 使用与 `.flip-card` 相同的 `--flip-w / --flip-h` 变量，卡片间距收窄为 `clamp(5px, 1.2vw, 18px)`；冒号不可选中、不拦截点击。
- **T 键切换**：全屏时钟内按 `T`（不区分大小写）在时间显示与计时器之间切换，等价点击右下角按钮；输入框 / 下拉框 / 可编辑元素聚焦、组合键、长按重复、长按重置中不触发；计时器运行中切回时间再切回，计时继续在后台进行。
- **快捷键说明统一在页面底部**：`.clock-view .immersion-hint` 改为绝对定位固定在页面底部居中（底部留白 `clamp(10px, 2.2vh, 22px)`，`.clock-view-inner` 底部预留 `clamp(40px, 5.6vh, 58px)`），文案统一为「空格 开始 / 暂停 · T 切换时间 / 计时器 · F 全屏 · 连续按两次 Esc 返回首页」；Esc 待确认状态显示「再按一次 Esc 返回首页 · 空格 开始 / 暂停 · T 切换时间 / 计时器 · F 全屏」，超时后恢复完整说明；计时器运行中仍按 v1.9.7 隐藏提示；日历底部提示保持「连续按两次 Esc 返回首页」；帮助弹窗补充全屏时钟 / 计时器快捷键说明。

### 验证（无头 Chromium）
- 时钟与计时器各 2 个冒号，DOM 顺序为 时 / : / 分 / : / 秒，可见、字号约 110px（1440×900）、位于卡片之间且无重叠；1440×900 与 1024×768 两种模式下内容均在视口内、无横向溢出。
- `T` 键双向切换正常；输入框聚焦、Ctrl+T、长按 repeat 均不触发；正计时运行中 `T` 切到时间界面，1.1 秒后再按 `T` 返回仍为「计时中」且读数为 `00:00:01`。
- 底部提示位于视口底部（bottom 711 / vh 727），包含 空格 / T / F / Esc 全部说明；暂停显示、运行隐藏；Esc 待确认状态文案完整且仍在底部，2 秒后恢复完整说明；日历提示不变；29 项断言全过，0 个 JS / 控制台异常。

## v1.9.7（2026-12-21）

**计时器：开始计时后隐藏模式切换与 Esc 提示；重置改为长按 2 秒并带红圈进度；空格键开始 / 暂停；全屏时钟全屏隐藏切换按钮沿用 v1.9.6。**

### 变更
- **开始计时后隐藏控件**：计时器运行中（`running`）给 `#clockView` 加 `is-timer-running`，CSS 隐藏 `.timer-mode-switch` 与 `.immersion-hint`（「连续按两次 Esc 返回首页 · F 键切换全屏」）；暂停 / 重置 / 倒计时结束后自动恢复显示。
- **重置长按 2 秒**：`#timerResetBtn` 移除普通 click 触发，改为 `pointerdown` 开始计时、`pointerup / pointercancel / pointerleave / blur` 提前松开；按住满 2 秒（`TIMER_RESET_HOLD_MS = 2000`）才执行 `resetTimer()`。按钮内嵌 SVG `<path id="timerResetRingPath" pathLength="1">`，路径从顶部中点出发顺时针绕按钮一周，`stroke-dashoffset = 1 - progress` 用 `requestAnimationFrame` 按真实时间驱动；提前松手时进度以相同速度反向递减（红圈逆时针原路退回），归零后淡出隐藏；中途再次按下从当前进度继续；窗口失焦也视为松开。重置按钮新增 `title / aria-label`「长按 2 秒重置计时器」，Enter / 空格不触发普通点击。
- **空格键开始 / 暂停**：计时器界面内按空格（`key === ' ' / code === 'Space'`）调用 `handleTimerStart()`，实现开始 / 暂停 / 继续 / 重新开始；输入框、下拉框、可编辑元素聚焦时不触发，长按重复、组合键、长按重置进行中不触发；阻止页面滚动与按钮默认空格行为。

### 验证（无头 Chromium）
- 开始后 `.timer-mode-switch` 与 `.immersion-hint` 计算样式为 `display:none`；暂停后两者恢复；继续后再次隐藏；空格暂停 / 继续生效；输入框聚焦时空格被忽略。
- 红圈路径方向从顶部中点出发，25% 位于右侧、50% 底部、75% 左侧（顺时针）；按住 1 秒 `strokeDashoffset ≈ 0.48–0.53`、持续递减，未满 2 秒不重置；1 秒松手后 offset 反向递增并在约 1 秒后回到 1 且隐藏，计时保持运行；长按 2 秒后重置为 `00:00:00` / 「未开始」，红圈清空、模式切换与 Esc 提示恢复；普通点击不重置；倒计时 3 秒归零显示「时间到」并恢复控件；双击 Esc 仍可关闭（运行中提示隐藏）；1440×900 与 1024×768 无横向溢出；34 项断言全过，0 个 JS / 控制台异常。

## v1.9.6（2026-12-21）

**全屏时钟进入浏览器全屏后隐藏右下角的「计时器 / 时间」切换按钮。**

### 变更
- 新增 `syncClockFullscreenUi()`：根据 `document.fullscreenElement === clockView` 给 `#clockView` 切换 `is-fullscreen` 类；在 `toggleClockFullscreen()` 执行后、`fullscreenchange` 事件以及 `resetImmersionDom()` 中同步。
- 新增 CSS `.clock-view.is-fullscreen .clock-mode-fab` 与 `.clock-view:fullscreen .clock-mode-fab { display: none; }`，浏览器全屏时隐藏按钮，退出全屏（按 `F` 或浏览器 Esc 退出）后恢复显示；全屏下切换计时器 / 时间模式同样保持隐藏。

### 验证（无头 Chromium，全屏 API 使用桩）
- 进入全屏前按钮可见；按 `F` 进入全屏后 `is-fullscreen` 生效、按钮 `display:none`；全屏下切到计时器仍隐藏；按 `F` 退出后按钮恢复显示；再次进入全屏又隐藏；外部 `fullscreenchange` 退出全屏时按钮恢复且 Esc 守卫正常触发；非全屏下按钮切换计时器正常。
- 13 项断言全过，0 个 JS / 控制台异常。

## v1.9.5（2026-12-21）

**全屏时钟移除整页背景翻页特效，仅保留时 / 分 / 秒翻页卡片自身的上下翻页动画（含卡片背景翻转）。**

### 变更
- **移除整页背景翻页**：删除 `#clockFlipBg` 背景层及其 CSS（`.clock-flip-bg`、`clockBgFlipTop / clockBgFlipBottom`）与 JS（`triggerClockFlipBackground` / `stopClockFlipBackground` / 相关调用与重置）；表盘、计时器切换不再涉及背景动画。
- **卡片自身背景翻页**：翻页卡片的四层（上半静态、下半静态、上翻叶片、下翻叶片）各自携带整张卡片的渐变底色（按整卡高度定位，上半从顶部对齐、下半偏移 -50%），因此数值变化时翻转的是**整块卡片表面与数字**，而不只是数字；卡片高光与中线中缝提升到各层之上，翻页过程中保持可见。时、分、秒三张卡片各自在数值变化时独立触发翻转；计时器卡片同样生效；`prefers-reduced-motion` 下仍直接切值。

### 验证（无头 Chromium）
- DOM 中已无 `#clockFlipBg` / `.clock-flip-bg`；时 / 分 / 秒及计时器卡片均为四层且每层带卡片渐变背景、整卡高度的背景尺寸与正确的上下偏移（0 / -50%）。
- 秒卡片翻转 `flipLeafTop` / `flipLeafBottom` 动画名、叶片高度等于卡片一半、冻结 70 / 190 / 300ms 中间帧截图确认为卡片上下翻页；结束后四层数字同步复位。
- 计时器模式与表盘模式回归正常，1024×768 无横向溢出；14 项断言全过，0 个 JS / 控制台异常。

## v1.9.4（2026-12-21）

**全屏时钟：时间翻页时背景同步翻页、计时器 / 时间按钮移至右下角、删除 24 小时 / 日期 / 秒数控制、F 键切换全屏；首页网站：Logo 点击刷新、标题颜色取色器、Logo 背景色与透明度、增强分隔竖线。**

### 变更
- **全屏时钟背景翻页**：新增 `#clockFlipBg` 背景层（位于时钟内容下层），时间模式下秒卡片翻页（0.42s）时同步触发整页上下半屏 3D 翻转（上半蓝光面板 `rotateX(0 → -90deg)` 落下、下半面板 `rotateX(90 → 0deg)` 落位，带中线亮边）；表盘模式、计时器模式不触发；切换表盘或进入计时器时立即停止未结束的背景动画。
- **计时器 / 时间按钮移至右下角**：`#clockStyleQuickBtn` 改为 `.clock-mode-fab` 固定悬浮在页面右下角（玻璃胶囊样式，计时器模式下高亮）；删除中间工具栏与 24 小时、显示日期、秒数、全屏四个按钮；24 小时制、日期与秒数固定显示；全屏时钟偏好仅保留「翻页 / 表盘」样式。
- **F 键切换全屏**：全屏时钟打开时按 `F`（不区分大小写）切换浏览器全屏 / 非全屏；输入框聚焦、组合键与长按重复不触发；Esc 提示文字补充「F 键切换全屏」；退出全屏不会误触发 Esc 双按守卫。
- **首页 Logo 点击刷新**：点击 `#brandLogoBtn` 改为刷新当前页面（`location.reload()`），不再打开设置中心外观面板；按钮提示更新为「点击刷新页面」。
- **网站区竖线增强**：网站区与时钟之间的竖线由 1px / 24% 白色改为 2px / 62% 白色并带轻微辉光。
- **网站标题颜色**：外观设置「网站 Logo」卡片新增两个取色器（`input[type=color]`）与十六进制值显示，分别设置上方标题「iNewTab」与下方标题「小艾导航」颜色（默认 `#ffffff` / `#c9d1dc`）；即时生效并持久化。
- **Logo 背景色与透明度**：新增 Logo 背景色取色器（默认 `#000000`）与透明度滑块（0–100%，默认 100% 完全透明；0% 为完全不透明，对应 `rgba(r,g,b,1)`）；同步应用到首页 Logo 按钮与设置中心 Logo 预览；`uiSettings` 新增 `brandTitleColor / brandSubtitleColor / brandBgColor / brandBgTransparency`，非法值归一化回默认；「恢复默认外观」同步重置。

### 验证（无头 Chromium）
- 背景翻页与秒卡片同步（窗口内翻转样本一致、上下半屏 3D 旋转与透明度、翻页结束后透明度归零 / 动画复位）；表盘与计时器模式不触发；冻结 130ms 中间帧截图确认背景翻页。
- 旧控件与工具栏已删除；右下角按钮在时间 / 计时器模式均位于视口右下角、1440×900 与 1024×768 不与提示 / 表盘标签 / 内容重叠且无溢出；F 键进入 / 退出全屏、输入框聚焦与长按重复忽略、Esc 守卫不受影响。
- 网站默认样式与增强后的 2px 分隔线、标题上下颜色独立应用、Logo 背景色与透明度（25% → rgba 0.75、0% 不透明、100% 完全透明）、预览同步、刷新持久化与面板回显、恢复默认、点击 Logo 刷新且不打开设置中心；面板 1440 / 1024 无横向溢出。
- 回归：时钟 / 日期独立开关与带秒格式冒号特效仅作用于分秒冒号保持正常；74 项断言全过，0 个 JS / 控制台异常。

## v1.9.3（2026-12-21）

**首页左上角时钟与日期改为独立开关；带秒格式的冒号特效只作用于分与秒之间的冒号。**

### 变更
- **独立显示开关**：移除页面工具面板原来的「左上角时钟与日期」总开关卡片（`#clockSection` / `#clockToggle`），改为「时钟」「日期」卡片顶部各自的开关 `#homeClockVisibleToggle` / `#homeDateVisibleToggle`（默认均开启）。任一项关闭只隐藏对应内容与中间竖线，另一项保持显示；两项都关闭时整个左上角时钟区域隐藏并收起网站区间距。`uiSettings` 新增 `showDate` 布尔值（默认 `true`），与原有 `showClock` 分别保存；旧版本只有 `showClock` 时，`showClock: false` 迁移为时间与日期均隐藏、`showClock: true` 迁移为均显示。「恢复默认外观」同步恢复两项为显示。
- **冒号特效作用范围**：仅对首页时钟生效的「冒号闪烁 / 冒号呼吸」通过 `.clock-colon.is-colon-active` 选取目标冒号——无秒格式（24 小时制、12 小时制、中文时段及其不补零变体）作用于「时:分」的冒号；带秒格式（24 小时制带秒、12 小时制带秒、中文时段带秒）只作用于「分:秒」之间的冒号，时与分之间的冒号保持静止（透明度恒为 1、无动画）。切换样式或特效时即时更新；其它特效（辉光、霓虹、彩虹、扫光、心跳）或日期特效不影响冒号。

### 验证（无头 Chromium）
- 面板已无旧总开关、两张卡片各有独立开关且默认开启；仅关时钟（时间与分隔线隐藏、日期显示）、仅关日期（日期与分隔线隐藏、时钟显示）、两者都关（整个区域 `display:none`、网站区间距为 0）、重新开启恢复完整显示；刷新后开关状态与 `uiSettings.showClock/showDate` 持久化一致；旧数据迁移两种分支正确。
- 4 种无秒样式启用了冒号动画的是 colon1，3 种带秒样式启用了冒号动画的只有 colon2；`colon-blink` / `colon-fade` 的 `animationName` 只在目标冒号上出现，带秒样式下 colon1 无动画且 opacity 恒为 1，colon2 在 1 / 0 之间切换；切回无秒样式后动画回到 colon1；`glow` 等非冒号特效不触发冒号动画。
- 68 项断言全过，0 个 JS / 控制台异常；1440×900 与 1024×768 面板无横向溢出；全屏时钟打开、计时器切换与双击 Esc 返回回归正常。

## v1.9.2（2026-12-21）

**全屏时钟新增计时器与真实翻页动画；原「表盘：翻页」按钮改为时间 / 计时器切换。**

### 新增功能
- **工具栏按钮替换**：`#clockStyleQuickBtn` 由切换表盘样式改为「计时器 / 时间」模式切换（时间模式显示「计时器」，计时器模式显示「时间」并高亮，`aria-pressed` 同步）；原「表盘：翻页」按钮功能移除，底部「翻页 / 表盘」标签、24/12 小时制、日期开关、秒数开关与全屏按钮保持不变。计时器模式下自动隐藏表盘标签与仅适用于时钟的按钮，仅保留「时间」切换与全屏。
- **计时器界面**：全屏时钟内新增计时器（复用翻页卡片显示 `时:分:秒`），支持正计时（默认）与倒计时；倒计时可选择预设（1 / 3 / 5 / 10 / 15 / 25 / 30 分钟、1 小时）或直接输入时、分、秒（时 0–99、分 / 秒 0–59，精确到秒，越界输入自动归一化）；提供开始 / 暂停 / 继续 / 重新开始与重置按钮，运行中禁用时长输入；倒计时归零显示「时间到」并伴随卡片提示动画；0 秒时禁止开始；正计时 / 倒计时切换与重置恢复初始状态；离开全屏时钟或切回时间显示时计时器继续在后台按真实时间计时。
- **真实翻页动画**：翻页卡片改为四层结构（上半静态层、下半静态层、上翻叶片、下翻叶片）。数字切换时：上半静态层先显示新数字，旧数字上半叶片以底边为轴 `rotateX(0 → -90deg)` 向前翻下，新数字下半叶片以顶边为轴 `rotateX(90 → 0deg)` 落入下半区覆盖旧数字，动画结束四层统一为新值（时长 0.42s，带 3D 透视）；`flip-card.seconds` 每秒变化触发一次，`prefers-reduced-motion` 下直接切值不播放动画。计时器翻页卡片同样应用该动画。

### 验证（无头 Chromium，1440×900 与 1024×768）
- 秒卡片翻页：触发时旧上半叶片 / 新下半叶片与静态层取值正确、`animationName` 为 `flipLeafTop` / `flipLeafBottom`、实测 3D matrix 变换、铰链位于卡片中线、动画结束后四层一致并复位隐藏；关键帧结束角度 -90° / 起始 90° 校验通过；冻结动画中间帧截图确认上半叶片向下翻落。
- 计时器切换：模式类、按钮文案与 `aria-pressed`、时钟元素隐藏、底部标签与时钟专属按钮隐藏、全屏按钮保留。
- 正计时：默认 `00:00:00`、开始累计、暂停冻结、继续累加、重置归零；计时器秒卡片翻页动画触发。
- 倒计时：默认 5 分钟并回显预设、预设 1 分钟 / 30 分钟切换、手动输入 3 秒、运行中禁用输入、暂停 / 继续、归零显示「时间到」并可重新开始 / 重置；0 秒禁用开始并提示；越界输入（75 分 / 120 时 / 61 秒）归一化为 59 / 99 / 59。
- 后台运行：切回时间显示与关闭全屏时钟再打开，计时器状态与剩余秒数保持并继续计时；隐藏时钟秒数不影响计时器秒卡片显示。
- 134 项断言全过，0 个 JS / 控制台异常；计时器界面在 1440×900、1024×768 均无溢出。

## v1.9.1（2026-12-21）

**设置中心「页面工具」拆分首页左上角时钟与日期的独立设置：字体大小、样式与特效。**

### 新增功能
- **时钟、日期设置分开**：`panelSiteTools` 保留「显示左上角时钟与日期」总开关，新增「时钟」「日期」两张独立设置卡片；时钟与日期各自拥有：字体大小、样式（下拉框）、特效（下拉框）。
- **字体大小**：数字输入框 + `rem` 单位，允许 0.2–3（步进 0.05）；输入越界或留空即时红字提示且不生效，失焦 / 确认时回填为当前生效值；合法值按两位小数规整并立即应用、保存。
- **时钟样式（7 种）**：24 小时制（09:05）、24 小时制不补零（9:05）、12 小时制（9:05 AM）、24 小时制带秒（09:05:30）、12 小时制带秒（9:05:30 AM）、中文时段（上午 9:05）、中文时段带秒（上午 9:05:30）。
- **时钟特效（8 种）**：无、冒号闪烁（每秒消失 / 显示，整秒对齐重启动画）、冒号呼吸、呼吸辉光、霓虹闪烁、彩虹流转、金属扫光、秒跳心跳。
- **日期样式（10 种）**：默认（12月21日 周一）、完整日期与星期（2026年12月21日 周一）、完整日期（2026年12月21日）、仅月日（12月21日）、数字月日（12-21 周一）、点分日期（2026.12.21 周一）、斜杠日期（2026/12/21）、短横线日期（2026-12-21）、仅星期（周一）、英文日期（Mon, Dec 21）。
- **日期特效（7 种）**：无、呼吸明暗、柔光呼吸、彩虹流转、扫光掠过、霓虹闪烁、轻盈浮动。
- 首页时钟 DOM 拆分为时 / 冒号 / 分 / 秒 / 时段节点，冒号可单独参与闪烁与呼吸动画；点击时钟（含冒号）仍进入全屏时钟，点击日期仍打开日历。
- 偏好保存到 `localStorage` 的 `inewtab.homeClockDatePrefs.v1`，与全屏时钟偏好 `inewtab.clockPrefs.v1` 相互独立；刷新后恢复，损坏或越界数据自动回退默认值（时钟 2rem / 24 小时制 / 无特效，日期 1.5rem / 默认格式 / 无特效）。

### 验证（无头 Chromium，1440×900 与 1024×768）
- 面板结构、下拉选项数量（7 / 8 / 10 / 7）、默认值；时钟与日期字体大小边界（0.2 / 3 通过，0.1 / 3.5 / 9 / 空值拒绝并提示，失焦回退，1.250 规整为 1.25）。
- 7 种时钟样式文本 / 秒与时段显隐、10 种日期样式格式正则全部匹配。
- 全部时钟 / 日期特效 `animationName` 与 `data-*` 校验通过，冒号闪烁实测在 1 / 0 之间切换；点击冒号可打开全屏时钟，双击 Esc 返回，点击日期打开日历。
- 偏好持久化与刷新恢复、面板回显、损坏存储回退默认、1440 / 1024 面板无横向溢出；144 项断言全过，0 个 JS / 控制台异常。

## v1.9.0（2026-12-21）

**设置中心新增「分类管理」「检查更新」，并优化首页滚轮翻页与分类滑块动画。**

### 新增功能
- **分类管理一级菜单**（位于「导航管理」下方，同时「导航管理」更名为「网站管理」）：
  - 表格列：复选框、ID、图标、可见类型、子分类、分类名称、创建时间、包含网址、状态、操作；底部总记录数、恢复默认分类、分页与每页条数（20 / 50 / 100 条）。
  - 工具栏：创建分类、按分类名称搜索、按状态筛选（全部 / 启用 / 禁用）、刷新、批量归类、编辑排序、启用、禁用、移除。
  - 编辑分类弹窗（点击「查看详情」打开）：半透明黑色遮罩 `rgba(0,0,0,0.45)`；字段含上级分类（最多两级）、分类名称、显示图标（不显示图标 / 使用字体图标 / 使用图片）、登录展示、查看方式（直接查看 / 密码查看）、权重（默认 10，越大越靠前）、状态；「添加子分类」预设上级并缩进展示，父分类「子分类」列列出子分类名称。
  - 分类配置保存在 `navCustom` 新增的 `categories` 字段（`removed / overrides / custom`）；内置分类支持改名、图标、子级、登录展示标记、查看方式、权重、启停；新增分类递增数字 ID（内置分类沿用参考编号）。
  - 权重排序（同权重保持内置顺序）与首页分类标签联动：标签支持字体图标与图片图标、禁用分类及子分类隐藏；「密码查看」在开启访问密码后点击弹出密码验证框（会话内免重复输入）；分类管理操作不会改变首页当前选中的分类。
  - 批量归类将勾选分类下全部站点移动到目标分类并保留原分类；批量移除父分类会连同子分类；恢复默认分类清除分类自定义但保留站点数据；「网站管理 → 恢复默认导航」同步重置分类。
- **检查更新一级菜单**（侧栏末尾）：版本信息（读取运行时 manifest 版本）、检查更新（手动请求 GitHub `main` 分支 `manifest.json` 比较版本，提示已最新 / 新版本链接 / 失败）、使用帮助弹窗、页脚 `B站主页`（`https://space.bilibili.com/525075043`）、`MIT 协议`（弹窗全文）、`意见反馈`（复制 `jianphp@163.com` 并 Toast 提示）、版权「小艾同学 版权所有 / Copyright © 2026 小艾同学. All Rights Reserved.」；原「上传日志」移除，改为隐藏彩蛋（3 秒内连续点击版权文字 5 次触发兔子弹窗）。
- **首页滚轮 / 触摸板翻页**：当前分类有多页时，一次手势只翻一页（下滑下一页 / 上滑上一页），到首末页边界再切相邻分类；单页分类保持一次手势切换一个分类（含首尾循环）；鼠标滚轮每格只处理一次，触摸板同一手势（含惯性）只处理一次。
- **分类滑块动画**：用独立 `.cat-tab-indicator` 取代各标签伪元素下划线；相邻分类切换 0.5s，距离越远按比例延长（上限 1.4s）；最右→最左、最左→最右循环切换时横条沿水平方向平滑跨过；窗口尺寸变化与分类重建时自动重新对齐。

### 验证（无头 Chromium 130，1440×900 及 1024×560 / 430 / 768 视口）
- 分类管理增删改查、弹窗默认值与遮罩、字体/图片图标、两级子分类、排序与权重、搜索筛选、批量启停/归类/移除、恢复默认、刷新持久化：25 + 36 项断言全过。
- 检查更新（新版本 / 已最新 / 网络失败）、帮助弹窗、MIT 协议、复制反馈邮箱与剪贴板校验、隐藏彩蛋、Esc 关闭弹窗：27 项断言全过。
- 滚轮/触摸板一次手势只翻一页、大 delta 不跳页、手势锁定、边界切换分类、单页分类循环、密码查看拦截 / 错误提示 / 正确解锁 / 会话免重输 / 刷新重置：26 项断言全过。
- 滑块动画实测：相邻切换时长 0.5s，首尾循环时长大于 0.5s 且中间帧位置位于起点与目标之间；无 JS 异常。


外观参考 **Infinity 新标签页** 的经典布局，内置 **小艾导航（nav.ifree6.cn）** 的 10 个分类、138 个站点，并提供**本地书签定时自动备份**、**可视化导航管理**与**访问密码**。全部脚本、图标、壁纸随扩展打包，离线可用，不联网、不上传任何数据。

![主界面](preview/screenshot-main.png)

| 搜索框聚焦：背景全黑，仅保留搜索框 |
| --- |
| ![聚焦搜索](preview/screenshot-focus.png) |

| 全屏时钟（翻页 · 纯黑背景） | 台历日历（农历 + 中国节假日 + 今日红圈） |
| --- | --- |
| ![全屏时钟](preview/screenshot-clock.png) | ![日历](preview/screenshot-calendar.png) |

| 搜索引擎设置 |
| --- |
| ![搜索引擎设置](preview/screenshot-engine-manage.png) |

| 页面右键菜单 | 编辑模式（摇摆动效 + 红色 ❌） |
| --- | --- |
| ![右键菜单](preview/screenshot-context-menu.png) | ![编辑模式](preview/screenshot-edit.png) |

| 站点编辑 / 添加弹窗 | 设置中心 · 导航管理 |
| --- | --- |
| ![站点编辑](preview/screenshot-editor.png) | ![导航管理](preview/screenshot-admin-nav.png) |

| 设置中心 · 外观设置 | 设置中心 · 访问密码 |
| --- | --- |
| ![外观设置](preview/screenshot-admin-appearance.png) | ![访问密码](preview/screenshot-admin-security.png) |

| 设置中心 · 书签备份 | 设置中心 · 密码锁屏 |
| --- | --- |
| ![书签备份](preview/screenshot-admin-backup.png) | ![密码锁屏](preview/screenshot-admin-lock.png) |


功能清单

### 1. 外观（Infinity 风格）
- 全屏自然风光壁纸、居中白底橙边胶囊搜索框（占位“空格聚焦，回车搜索…”，右侧橙色“搜索”按钮）、圆形磁贴、**分类导航（`category-tabs`）与磁贴网格（`grid-area`）包在同一个 `.nav-body` 容器中、位于搜索框下方 200px 处**、仅指示当前分类网址翻页的底部分页圆点、右上角齿轮设置入口（已移除旧版左下备份胶囊与右下风车换壁纸按钮）。
- **搜索框聚焦专注模式**：聚焦搜索框时整页转为黑色背景，顶部栏、分类导航、磁贴、分页与左右箭头淡出隐藏，仅保留搜索框（以及搜索引擎菜单 / 搜索建议下拉）；黑色背景透明度可在「设置中心 → 外观设置 → 背景显示 → 聚焦背景透明度」调整（固定 10 档：0%–90%，每档 10%，默认 60%；0% 为纯黑，数值越大越透出壁纸）；点击黑色空白、按 `Esc` 或焦点移出搜索框即恢复。
- **单色矢量图标**：右上角齿轮及设置中心、右键菜单、编辑模式中的图标统一为阿里矢量图风格的单色 SVG（`currentColor` 跟随文字颜色）。
- **分类导航固定位置**：导航栏始终固定在搜索框下方同一位置（顶部对齐 + 吸顶），切换分类、列表行数变化或滚动页面时不会上下跳动。
- **左上角网站 Logo 可自定义**：点击左上角 Logo 直达「设置中心 → 外观设置 → 网站 Logo」；支持上传本地图片（SVG / PNG / ICO / JPG / JPEG / WebP / GIF）或填写图片地址（`https://…` / `data:image/…`）。位图自动等比压缩到 256px 内保存为 data URL，SVG / ICO 原样保存并校验可加载；**一次设置，首页左上角、设置中心侧边栏、外观设置预览图与页面图标（favicon）同步更新**，刷新后保留；首页 Logo 按钮无默认内边距与边框，图片以 `object-fit: cover` 铺满 38×38 圆角方形区域。**默认 Logo 文件为 `assets/icons/logo.png`**（红色兔子，256×256 RGBA），扩展清单图标（16/32/48/128）也由该文件缩放生成（`assets/icons/logo16/32/48/128.png`）。
- 5 张内置壁纸（山湖碧水 / 云岭日落 / 海岸晨曦 / 雪山银河 / 绿野山谷），支持上传本地图片作为壁纸（自动等比压缩到最大边 2560px 的 JPEG 并保存到本机）。壁纸选择器固定**单行显示**（缩略图等宽铺满一行），超过 6 张时自动折叠其余项并提供「展开全部（+N）/ 收起」切换；自定义壁纸行仅在已上传本地壁纸时显示。
- **背景显示**（设置中心 → 外观设置 → 背景显示）：壁纸选择与三项滑块集成在同一张卡片中，顶部带**背景效果预览**（选中壁纸 + 与首页一致的图片模糊 / 遮罩浓度 / 暗角 / 聚焦黑色蒙层与搜索框示意），更改壁纸、遮罩浓度、聚焦背景透明度或背景模糊时预览实时同步变化。三项滑块均为**固定 10 个档位**（滑轨下方带 10 个档位圆点，键盘 ←/→/Home/End 逐档移动）：遮罩浓度 0%–90%（每档 10%，默认 0%）、聚焦背景透明度 0%–90%（每档 10%，默认 60%）、背景模糊 0–18px（每档 2px，默认 0px）；恢复默认外观后为 0% / 60% / 0px。旧版保存的非档位数值载入时自动吸附到最近档位。
- **搜索引擎设置**（外观设置，与「页面布局」为同级独立卡片）：内置必应（默认，大写 `B`）/ Google / 百度（DuckDuckGo 已移除）；卡片内含默认搜索引擎下拉、引擎列表（图标、名称、默认 / 自定义标签、搜索地址、设为默认、删除）与添加自定义引擎表单；删除到只剩 1 个时删除按钮禁用并提示「至少保留一个搜索引擎」。
- **当前分类内分页**：站点按当前「页面布局」分页展示（每页数量 = 列数 × 行数），底部圆点（`#pager`）只表示当前分类的页数与当前页，点击圆点翻页；切换分类自动回到第 1 页；空分类不显示圆点。
- **页面布局（外观设置 → 页面布局，下拉选择）**：选择后即时生效、刷新保留，旧版 `2x5` / `3x5` 自动迁移为「每行5个」：
  - `自适应`（默认）：按窗口宽度自动决定每行个数（约每 210px 一列，限制 5–8 列）并按窗口高度自动决定行数；
  - `每行5个` / `每行6个` / `每行7个` / `每行8个`：固定每行对应个数，行数仍按窗口高度自适应；
  - 网格宽度按每列 108px 基准计算，窗口较窄或列数较多时列宽与磁贴等比收缩（磁贴尺寸同时受行高与列宽限制，范围 40–88px），保证每页站点在一屏内完整显示且不横向溢出。
- **磁贴图标**：`.tile-app` 内图片与外容器零间距（`width/height:100%`、`object-fit:cover`、无圆角/内边距），铺满白色圆角图标底；没有图标或图片加载失败时统一显示**默认地球图片**（`assets/icons/globe.svg`），不再使用首字母占位；站点编辑弹窗预览同样回退地球图。

### 1.1 首页时钟与沉浸式全屏时钟 / 日历

- **首页顶部时钟**：时间（`#clockTime`）与日期（`#clockDate`）拆成两个可点击按钮，中间新增 **2px 竖线分隔**（比左侧原有的 1px 分隔线略粗）。点击时间进入**全屏时钟界面**，点击日期进入**台历日历界面**。
- **自然过渡**：打开时由对应时间/日期控件的位置以 FLIP 方式放大展开（背景淡入 + 内容自控件位置缩放位移 460ms）；关闭时反向缩回原控件并淡出（320ms），支持 `prefers-reduced-motion` 降级为即时切换。
- **全屏时钟界面**（背景固定纯黑，不提供配色/造型切换）：
  - 仅保留 **「翻页 / 表盘」两种样式**：翻页为三张大卡片显示时 / 分 / 秒（深蓝渐变、发光数字、中线分割、秒数变化翻转微动效）；表盘为 SVG 指针钟（60 刻度 + 时分秒针）；
  - **表盘模式尺寸**：表盘直径占页面高度的 **2/3**（`width: min(66.6667vh, 88vw)`，正方形；极矮屏时为底部控件留出空间自动略缩），下方显示日期；
  - 底部样式页签仅 **翻页 / 表盘** 两项；工具栏：`表盘：当前样式`（点击在翻页/表盘间切换）、`24小时 / 12小时`（12 小时制显示 上午/下午）、`隐藏日期 / 显示日期`、`秒数` 开关、`全屏`（浏览器 Fullscreen API，按钮同步切换 退出全屏）；
  - 已移除「造型组合（自由组合/极简/紧凑）」与「颜色切换（深海极光/紫夜星河/极夜森绿/落日渐变）」按钮及数字 / 数码 / 海报三种样式；旧版保存过数字 / 数码 / 海报样式或配色 / 造型的偏好，载入时统一回退为「翻页」并忽略配色、造型字段；
  - 选项保存在 `localStorage`（`inewtab.clockPrefs.v1`），刷新后保留。
- **日历界面**（台历纸页风格，对照参考图）：
  - 背景固定纯黑（与全屏时钟一致，不可更换）；顶部 19 环金属线圈装订、纸页质感、左上大号月份数字、右上英文月份缩写 + 年份（如 `Dec.2026`）、`SUN…SAT` 星期栏（周日/周六红色）、6 行 × 7 列网格；周六/周日日期红色，其余深灰；
  - **今天默认用红色圆圈圈住**（`2.5px` 红色圆环 + 红色加粗数字），格内同时显示**农历**（初一显示月份名如 冬月/闰六月，其余显示 初二…三十）与**中国节假日**（红色加粗）：春节、除夕、元宵节、龙抬头、清明节（按年份公式计算 4 月 4/5 日）、劳动节、端午节、七夕节、中元节、中秋节、重阳节、国庆节、腊八节、小年；节日重合时合并显示（如 2020-10-01 `国庆节·中秋节`）；农历数据覆盖 1900–2100 年；
  - 每个日期格带 `aria-label`（公历 + 星期 + 农历 + 节日 + 今天）与悬停 title。
- **连续按 2 次 Esc 返回首页（时钟与日历通用）**：第一次按 Esc 仅提示“再按一次 Esc 返回首页”（黄色高亮，1.8 秒内有效）；在有效期内第二次按 Esc 才播放缩回动画回到首页并聚焦原时间/日期控件；单次 Esc、超时后的 Esc 都不会退出。浏览器全屏状态下按 Esc 退出全屏会自动记为第一次，再按一次即返回首页；通过「全屏」按钮退出全屏则不会误触发。

### 2. 接管新标签页与主页
- **新标签页**：通过 `chrome_url_overrides.newtab` 接管，新建标签页、地址栏回车新开标签页均打开本扩展页面。
- **主页按钮**：通过 `chrome_settings_overrides.homepage` 自动接管主页。因为 Chrome 只接受 `http(s)` 主页地址、不允许直接写 `chrome-extension://`，扩展把主页设为保留的占位地址 `http://inewtab.invalid/`，再由内置的 `declarativeNetRequest` 规则（`dnr-homepage.json`）在**本地**把主框架跳转重定向到 `newtab.html`，不会发起任何网络请求。安装后**无需任何手动设置**，点击浏览器主页按钮即回到 iNewTab 新标签页。
- **主页按钮未显示时**：到「设置中心 → 外观设置 → 浏览器接管 → 去设置」打开 `chrome://settings/appearance`，开启「显示主页按钮」即可；若浏览器提示“是否保留主页设置”，选择保留。
- 启动时打开本页：浏览器启动后若尚无本页则自动打开一个（约延迟 2 秒探测，可在外观设置中关闭）；若 Chrome 已按“打开新标签页”启动并由扩展接管则自动跳过。
- 点击工具栏的扩展图标也会打开本页。

### 3. 导航（与小艾导航一致，可自由增删改）
- 10 个分类、138 个站点，与 `https://nav.ifree6.cn/`（2026-12-20 收录）一致：
  `常用导航(13) / 人工智能(14) / 文献科研(23) / 学习网站(21) / 编程开发(18) / 学校工作(11) / 办公设计(10) / 云盘传输(10) / 招聘信息(9) / 影音娱乐(9)`。
- 点击磁贴在**新标签页**打开（`target="_blank" rel="noopener noreferrer"`）。
- 138 个站点图标全部为本地 64×64 PNG（`assets/favicons/`，131 个文件按域名复用），离线可用；个别缺失或加载失败时显示默认地球图片。
- **切换分类（同步刷新下属网站列表与分页圆点）**：
  - 点击分类标签、左右箭头，或键盘 `←` / `→`；
  - **鼠标滚轮**向上/向下滚动：滚轮每格立即切换（仅 90ms 防连跳冷却），连续滚动逐个流畅切换；
  - **触摸板**双指上下滑动或左右滑动（并已阻止横向滑动触发浏览器前进/后退手势）：同一滑动手势（含惯性滚动）只切换一个分类，手势停顿约 0.1s 后立刻可再次切换；
  - 循环切换；在设置中心、弹窗、右键菜单、搜索建议面板、搜索聚焦遮罩上滚动不会误触。
- **分类内翻页**：底部圆点（`#pager`）按当前分类的站点数显示（13 个站点 → 2 个圆点，23 个站点 → 3 个圆点），点击圆点切换当前页并带滑动淡入动画；分类导航本身不再用底部圆点表示。
- **自定义导航**（保存在 `chrome.storage.local` 的 `navCustom`，与内置数据分离，随时可「恢复默认导航」还原）：
  - 修改内置站点：改名 / 描述 / 网址 / 分类 / 自定义图标；删除内置站点；新增自定义站点；
  - 内置站点的名称、分类、图标等被修改后，即使调整分类也会跟随移动；删除后从分类中消失。

### 4. 右键菜单与编辑模式
- **禁用页面默认右键菜单**，替换为实用菜单：`设置中心 / 更换壁纸 / 编辑导航（或退出编辑模式）/ 添加网站`（标签页首页不再显示「壁纸与外观」与「刷新页面」）；在输入框内右键仍保留系统菜单，方便复制粘贴。
- **进入编辑模式的四种方式**：
  1. 在页面空白处长按鼠标右键约 0.6 秒；
  2. 在任一网站磁贴上右击；
  3. 在页面右键菜单中点击「编辑导航」；
  4. 设置中心 → 导航管理 → 点击「编辑导航」（自动关闭设置中心并进入编辑模式）。
- **编辑模式**：
  - 所有站点图标持续**左右摇摆**（错峰动画），磁贴右上角出现**红色 ❌**（单色矢量图标）；
  - 点击红色 ❌ **直接删除**该站点（含其自定义名称、图标等本地覆盖数据），立即生效并保存；
  - 直接点击磁贴（图标）→ 打开站点编辑弹窗，可编辑**名称 / 图标 / 描述 / 网址 / 分类**：图标支持本地上传（SVG / PNG / ICO / JPG / JPEG / WebP / GIF）、填入图片地址（`https://…` / `data:image/…`），或**直接粘贴 SVG 代码**（如 `<svg ...>...</svg>`，自动校验并转换为本地 `data:image/svg+xml;base64` 保存；会剥离 `script` / `foreignObject` / `iframe` / `on*` 事件属性与 `javascript:` 链接），也可「恢复默认图标」；
  - 编辑模式下再次右击磁贴，可直接打开该站点的编辑弹窗；
  - **编辑站点弹窗「自动抓取」**：进入编辑模式点击站点后，弹窗底部「删除该站点」右侧提供 `自动抓取` 按钮。点击后按当前网址抓取网页并自动填入：**图标**（`<link rel="icon">` / `apple-touch-icon`，失败时回退 `/favicon.ico`，下载后转为本地 `data:image` 保存）、**名称**（`og:site_name` → `application-name` → `<title>` → 域名，最多 30 字）、**描述**（`meta description` → `og:description` → `twitter:description`，最多 80 字）；抓取期间按钮显示「抓取中…」并禁用，完成后提示结果（部分成功会说明未获取到的项），保存后生效；未填写网址、网址格式无效或抓取失败（超时/HTTP 错误/无有效内容）时在顶部 Toast 给出简短红色提示；抓取中关闭/取消弹窗会中止请求且不再弹出提示。添加网站弹窗同样显示该按钮（v1.9.19 起添加与编辑时均可使用）；
  - 底部提示条「完成」按钮、`Esc`、点击页面空白处均可退出编辑模式（点击分页圆点、分类标签等控件不会误退）；进入编辑模式不再在顶部弹 Toast 提示，仅保留底部提示条；
  - 编辑模式下按 `空格` / `/` 进入搜索聚焦模式时会自动退出编辑模式；删除后磁贴仍保持编辑模式，方便连续整理。
- **添加网站**：右键菜单「添加网站」或设置中心导航管理「添加网站」，填写名称、网址（自动补全 `https://`）、描述、分类、图标。
- 遮挡/限位：设置中心或编辑弹窗打开时不会触发右键菜单与长按编辑；输入框、右键菜单、弹窗内不会误触编辑。

### 5. 搜索
- 搜索引擎：内置 **必应（默认，图标字母为大写 `B`）/ Google / 百度**（已移除 DuckDuckGo），可在搜索框左侧图标或外观设置中切换；**外观设置 → 搜索引擎设置**支持添加自定义搜索引擎（名称、1–2 位图标字母、须以 `http(s)://` 开头且含 `%s` 关键词占位的搜索地址，最多 20 个）与删除任意引擎（至少保留 1 个，删除当前默认引擎时自动切换到剩余第一个），列表可一键「设为默认」，配置保存在 `uiSettings.customEngines` / `uiSettings.removedEngines`，刷新后保留。
- 输入即出站内建议（按名称、完整名、域名匹配当前导航中的全部站点，包括新增与修改后的名称、图标），上下方向键选择，回车打开。
- 直接输入网址（`https://…`、`example.com/path`、`localhost:3000`、IP）→ 建议「打开网址」，回车在当前标签页直达；其余内容回车用当前搜索引擎搜索。
- 快捷键：`/` 或空格聚焦搜索框；`Esc` 关闭菜单 / 建议 / 弹窗 / 退出编辑模式；**设置中心内已禁用 Esc 退出**（需点击遮罩或顶栏「回到首页」关闭）；全屏时钟/日历需连续按 2 次 Esc 才返回首页。

### 6. 本地书签定时自动备份
- 后台每 **30 分钟**（可改为 5/15/30/60 分钟、3/12 小时、每天）把整棵书签树拍平成 `folders[] + bookmarks[]`（保留名称、URL、层级路径与顺序）存入 `chrome.storage.local`。
- **最多保留 12 份**历史快照；自动备份发现内容与上一份相同时不新增快照，只刷新保存时间；新书签改动后设置中心书签备份面板会提示并显示待备份状态，下次定时或点击「立即保存」收录。
- 书签变动由 `chrome.bookmarks` 事件即时感知；浏览器未运行时定时器不触发，重新打开后若检测到未备份的改动会自动补做一次保存。
- 「导出书签」支持 **HTML** 与 **JSON** 两种格式，下拉默认选中 **HTML**（`inewtab-bookmarks-YYYYMMDD-HHMMSS.html`，标准 Netscape Bookmark 文件，可被 Chrome / Edge / Firefox 书签管理器直接导入），可切换为 JSON（`inewtab-bookmarks-YYYYMMDD-HHMMSS.json`，iNewTab 完整备份，保留原 ID / 顺序 / 统计信息）；历史备份条目的导出按钮同样按当前所选格式导出。
- 「覆盖导入」支持 **HTML（.html / .htm）** 与 **JSON（.json）** 文件，采用**覆盖模式**：先删除浏览器中现有的全部书签与书签文件夹（保留 Chrome 固定的书签栏 / 其他书签 / 移动设备书签根文件夹本身），再写入文件中的新书签；`书签栏` / `其他书签` / `移动设备书签` 顶层分组自动对应回浏览器对应根目录，其它顶层文件夹与顶层散落书签写入“其他书签”/“书签栏”，嵌套层级与顺序完整保留。
- **导入前红色警告 + 5 秒倒计时**：选择文件后先弹出确认弹窗，用红色加粗字体提示“导入前会先删除浏览器中现有的全部书签和书签文件夹，再导入新书签；删除后无法恢复”，并显示文件名、格式、书签数、文件夹数；确认按钮初始禁用并显示 `确认覆盖导入（5s）`，逐秒倒数到 0 后才变为可点击的「确认覆盖导入」，防止误触；取消 / 关闭 / 点击遮罩 / `Esc` 均可放弃导入。
- **历史备份的「恢复」仍只新增、不覆盖**：在“其他书签”下新建 `iNewTab 恢复 YYYY-MM-DD HH:MM:SS` 文件夹，按原层级（`书签栏/…`、`其他书签/…`）还原，不修改或删除任何现有书签。
- 导入会校验 JSON 格式标识（`format: "infinity-newtab-bookmarks"`、版本、≤30000 条、≤30MB）与 HTML 结构，过滤 `chrome://` 等无效地址、外部文件里的 `javascript:` 书签及 HTML 非法条目；HTML 实体（如 `&amp;`）自动解码。
- 删除历史备份、恢复、导入前均有确认提示；所有写操作在后台串行执行，避免定时保存与手动保存互相覆盖。

### 7. 设置中心（后台管理风格）
- 入口：右上角齿轮按钮、左上角 Logo（直达外观设置）、右键菜单「设置中心 / 壁纸与外观」。
- 布局：左侧深色侧边栏（网站 Logo、导航管理 / 书签备份 / 外观设置 / 页面工具 / 访问密码、版本信息）+ 右侧顶栏（面包屑 `首页 / 当前模块`、锁定、回到首页；**不再提供右上角关闭按钮**）+ 浅灰蓝背景上的白色卡片；所有 Toast 提示统一显示在距浏览器窗口顶部 **10px** 处（`z-index: 10000`，始终位于页面最顶层，高于设置中心、编辑弹窗、导入确认框等所有层）且只显示 **1 秒**，密码错误/密保错误提示统一为醒目红色。
- **导航管理**：
  - 工具栏：`添加网站`、搜索框（按名称、描述、网址、分类实时筛选，回车或点击搜索）、分类筛选、刷新列表、`编辑导航`、`恢复默认导航`（需确认，清空全部自定义并恢复 10 分类 138 站点）；
  - 表格列：`ID / 图标 / 分类 / 站点名称 / 描述 / 网址 / 状态 / 操作`，自定义新增站点带「新增」标签；
  - 每页 **20 条**，底部分页显示总数（筛选时同时显示全部数量）与 `第 x / y 页`，支持上一页 / 下一页；无结果时给出空状态提示；
  - 每行可直接 `编辑`（打开站点编辑弹窗）或 `删除`。
- **书签备份**：状态卡（书签数 / 文件夹数 / 最新备份大小 / 上次与下次保存时间）、待备份提醒、立即保存 / 导出书签（HTML 默认 / JSON 可选下拉）/ 覆盖导入、自动保存频率、历史备份列表（恢复 / 按当前格式导出 / 删除）。
- **外观设置**：网站 Logo、页面布局（下拉：自适应 / 每行5个 / 每行6个 / 每行7个 / 每行8个）、搜索引擎设置（与页面布局同为独立卡片，含默认引擎、增删引擎 / 设为默认 / 参数校验）、背景显示（效果预览、单行壁纸选择、遮罩浓度 / 聚焦背景透明度 / 背景模糊）、浏览器接管（新标签页、启动时打开、主页按钮）；「恢复默认外观」会保留已添加/删除的搜索引擎配置。
- **页面工具**（一级菜单，与外观设置并列）：左上角时钟开关（控制首页左上角时间与日期显示，24 小时制），关闭后首页隐藏时钟并持久化。
- **仅面向桌面端**：已移除全部移动端适配代码——9 段 `max-width` 媒体查询、触屏左右滑动切换分类逻辑、`MOBILE_BREAKPOINT` 分支、`viewport` meta 与 `inputmode` / `enterkeyhint` 移动端输入提示；仅保留桌面端高度适配与 `prefers-reduced-motion` 降级。
- **访问密码**：见下节。
- 顶栏 `回到首页` 或点击遮罩关闭设置中心（回到首页后**不会自动聚焦搜索框**）（右上角关闭按钮已移除，**且已禁用 Esc 退出到首页**，锁屏状态下按 Esc 同样不会关闭）；关闭后若开启了访问密码，解锁状态立即失效，下次进入需重新验证。

### 8. 访问密码（默认关闭）
- 开启：进入「设置中心 → 访问密码」，打开开关，输入并确认新密码（4–64 位字符）→ 点击「启用密码保护」。
- 保护方式：每次进入设置中心都会显示锁屏，需要输入正确密码才能解锁；解锁后仅当前这次会话有效，关闭设置中心或点击顶栏「锁定」后立即重新上锁。
- 修改：在访问密码面板输入当前密码 + 新密码 + 确认新密码 → 「修改密码」。
- 关闭：点击「关闭密码保护」（或关闭开关），输入当前密码后「验证并关闭」。
- **密码可见性**：访问密码面板的当前/新/确认密码输入框、锁屏密码框、密保答案框以及找回流程中的新密码框内部右侧均有小眼睛图标（单色矢量 `i-eye / i-eye-off`），点击切换明文/密文，失焦重置时自动恢复隐藏。
- **错误提示**：密码错误、当前密码不正确、密保答案错误、两次密码不一致、未设置密保等提示均以红色加粗文字显示（`#e03e3e`），锁屏卡片同步抖动。
- **密保找回（忘记密码）**：访问密码面板新增「密保找回」卡片，可自定义密保问题（≤80 字）与答案（≤100 字），答案同样使用 PBKDF2-SHA256 加盐哈希存储；只改问题不填答案时沿用原答案哈希，支持「清除密保」。锁屏卡片底部显示「忘记密码」链接：
  1. 点击后若未设置密保，红色提示“尚未设置密保问题，无法通过密保找回密码”；
  2. 已设置则切换到密保问答卡片并显示问题，答对后进入重置密码卡片（新密码 + 确认）；
  3. 重置成功即写入新密码哈希并直接解锁设置中心，原密码失效，密保问题继续保留；每一步都有「返回登录 / 返回上一步」。
- 存储：使用 Web Crypto **PBKDF2-SHA256**（120,000 次迭代、16 字节随机盐）派生 256 位哈希，仅把 `{ enabled, salt, hash, iterations, recovery }` 保存在本机 `chrome.storage.local` 的 `uiSettings.security` 中（`recovery = { question, salt, hash, iterations }`，未设置时为 `null`），不保存明文密码/答案、不上传网络。
- 注意：这是**设置中心入口的本地隐私锁**，不是数据加密；本地存储的导航、备份、设置仍以明文存于扩展存储中。忘记密码时优先通过密保找回重置；未设置密保则只能在 `chrome://extensions` 移除并重新加载扩展（或清除扩展数据）来重置，这会同时清除本地书签备份、自定义导航、自定义 Logo 与外观设置。密码开启时不会锁定已有数据，仅拦截设置中心入口。

安装（Chrome / Edge / Chromium，版本 ≥ 116）

1. 打开 `chrome://extensions`（Edge 为 `edge://extensions`），开启右上角 **开发者模式**。
2. 点击 **加载已解压的扩展程序**，选择本目录：`/Users/zhangjian/Documents/Code/iNewTab`。
3. 扩展 ID 固定为 `cohbeoajmpclpifckffeimapelkcnima`（`manifest.json` 内置 `key`），首次安装会立即生成第一份书签备份、创建 30 分钟定时器，并接管新标签页与主页按钮。
4. 新建标签页即可看到 iNewTab 页面。若主页按钮没有显示，点击右上角齿轮 → 设置中心 → 外观设置 → 浏览器接管 → **去设置**，开启「显示主页按钮」。

> 日常打开 Chrome 无需任何命令行参数。首次加载后若修改了源码，请在 `chrome://extensions` 点击本扩展的刷新按钮重新加载。
> 从旧版本升级（如 v1.1.x）：在 `chrome://extensions` 点击本扩展的刷新按钮重新加载即可，已有书签备份与设置保留；若之前在 Chrome 里加载的是旧路径，请先移除旧条目再加载新目录（扩展 ID 与数据存储键保持不变）。

### 安装打包好的 CRX（可选）
- 已生成的安装包：`dist/iNewTab-1.8.0.crx`（另有同版本 `.zip` 可用于商店上传）。
- 打开 `chrome://extensions` 并开启右上角**开发者模式**，把 `dist/iNewTab-1.8.0.crx` 直接拖进页面确认安装（Chromium / Chrome for Testing 可直接安装；正式版 Chrome 可能限制非商店来源的 CRX，此时请改用上面的「加载已解压的扩展程序」，或用 `dist/iNewTab-1.8.0.zip` 上传到 Chrome Web Store / Edge 加载项）。
- **CRX 的扩展 ID 为 `ganogoocebhehefmicmbegbecndllfoa`**（由签名私钥决定），与以源码目录加载的未打包扩展 ID（`cohbeoajmpclpifckffeimapelkcnima`）不同，二者的本地设置 / 备份数据互不相通。若更希望未打包调试版也与 CRX 使用同一 ID，可把 `manifest.json` 的 `key` 替换为 `keys/inewtab-signing-key.pem` 对应的公钥（但旧 ID 下已保存的设置不会自动迁移）。

在 VS Code 中开发与调试

项目已内置 `.vscode/` 配置，直接打开本目录即可使用（`open -a "Visual Studio Code" /Users/zhangjian/Documents/Code/iNewTab`）：

- **F5 一键调试**：`调试 iNewTab（Chromium）` 会用项目内的独立配置目录 `.chrome-dev-profile` 启动 Chromium，自动加载当前扩展并打开 iNewTab 新标签页；可在 `js/newtab.js`、`background.js` 中打断点调试。默认使用本机的 `/Applications/Chromium.app`（命令行 `--load-extension` 在 Chromium / Chrome for Testing 上稳定可用）；如果要用 Chrome，把 `.vscode/launch.json` 的 `runtimeExecutable` 改成 `/Applications/Google Chrome.app/Contents/MacOS/Google Chrome` 即可，若新版 Chrome 忽略该参数，请改用「在 Chrome 里加载已解压扩展 + 附加调试」。
- **⇧⌘B 语法检查**：默认构建任务「检查：全部语法与 JSON」会依次校验 `background.js`、`js/newtab.js`、`js/nav-data.js` 和两个 JSON 文件，结果显示在终端。
- **代码片段**：编辑 `js/nav-data.js` 时输入 `navlink` + Tab 快速插入一个站点，输入 `navcat` + Tab 插入一个分类。
- **目录整洁**：`_metadata/`（Chrome 生成的规则缓存）与 `.chrome-dev-profile/`（调试用浏览器配置）已在文件树和搜索中隐藏，并写入 `.gitignore`。
- 调试实例使用独立浏览器配置，其书签与备份数据和你日常 Chrome 完全隔离，不会动到真实书签。
- 这些配置只作用于本项目，想撤销直接删除 `.vscode/` 与 `.gitignore` 即可。

使用说明

- **右上角齿轮**：打开设置中心（默认「导航管理」）；**左上角 Logo**：直达外观设置中的网站 Logo 区域。
- **切换分类**：点击分类标签、左右箭头、键盘左右键，或在页面上用鼠标滚轮 / 触摸板双指滑动 / 触屏左右滑动；**翻页**：点击底部圆点（仅当前分类的网址分页）。
- **整理导航**：在页面上右键 →「编辑导航」，或在空白处长按右键约 0.6 秒，或直接在磁贴上右击进入编辑模式；点击图标编辑，点击右上角红色 ❌ 删除；底部「完成」、`Esc` 或点击空白处退出；按空格聚焦搜索框时也会自动退出编辑模式。
- **添加站点**：右键页面 →「添加网站」，或在设置中心导航管理点击「添加网站」；保存后立即出现在对应分类中。
- **设置中心顶栏**：`锁定`（仅开启访问密码后显示）立即锁屏；`回到首页` 关闭设置中心并回到新标签页；点击遮罩关闭（右上角关闭按钮已移除，**Esc 不再退出设置中心**）。
- **书签备份**：进入「书签备份」可查看书签数、文件夹数、最新备份大小、上次 / 下次保存时间，并执行立即保存、导出书签（默认 HTML，可切 JSON）、覆盖导入（HTML / JSON，红色警告 + 5 秒倒计时确认）、修改频率、恢复或删除历史备份。

数据与隐私

- 权限：`bookmarks`（读写书签树）、`alarms`（定时备份）、`storage` / `unlimitedStorage`（保存快照、外观设置、导航自定义与密码哈希）、`declarativeNetRequest`（仅用于把占位主页地址重定向到本扩展页面）。
- 主机权限：`http://inewtab.invalid/*` 与 `https://inewtab.invalid/*`（保留的无效占位域名，用于主页重定向，永不解析、不联网）；以及 `http://*/*` 与 `https://*/*`（**仅用于“自动抓取”功能**：点击编辑站点弹窗中的「自动抓取」时，由你输入的网址读取该网页 HTML 与网站图标；平时不会自动访问任何网站，也不会上传数据）。
- 所有备份、设置、自定义导航与密码哈希只存在本机 `chrome.storage.local` 中（键：`bookmarkBackups` / `backupSettings` / `backupMeta` / `backupDirty`、`uiSettings`、`navCustom`）；扩展不发起任何网络请求，不使用远程字体、图标或分析脚本。外观设置里的远程 Logo / 图标地址仅在渲染时由浏览器直接加载该图片。
- 卸载扩展会一并清除其本地数据并恢复原有主页设置；需要长期保留请先「导出书签」（HTML 或 JSON）。

打包发布（CRX / ZIP）

```bash
cd /Users/zhangjian/Documents/Code/iNewTab
bash scripts/package-crx.sh
```

- 脚本会自动读取 `manifest.json` 的版本号，仅复制运行时文件（`manifest.json`、`background.js`、`newtab.html`、`dnr-homepage.json`、`js/`、`css/`、`assets/`）到临时目录，排除 `preview/`、`README.md`、`.vscode/`、`_metadata/`、`keys/` 与 `scripts/`。
- 打包前用 `node --check` 检查全部脚本，并校验打包用 `manifest.json`；打包用清单会**去掉 `key` 字段**（源码清单里的 `key` 只有公钥、没有对应私钥，若保留会与 CRX 签名公钥不一致）。
- 调用本机 Chromium / Chrome 的 `--pack-extension` 生成 **CRX3**（头部含签名公钥与 RSA-SHA256 签名），同时用 Python `zipfile` 生成压缩包根目录即 `manifest.json` 的 ZIP（用于 Chrome Web Store / Edge 加载项上传）。
- 产物输出到 `dist/iNewTab-<版本>.crx` 与 `dist/iNewTab-<版本>.zip`（v1.8.0 约 3.1MB，CRX 内含 162 个文件）。
- 签名私钥位于 `keys/inewtab-signing-key.pem`（首次运行脚本时若不存在会自动生成，权限 600）；`keys/` 与 `dist/` 已加入 `.gitignore`。**后续每个版本必须继续使用同一把私钥打包，才能保持扩展 ID（`ganogoocebhehefmicmbegbecndllfoa`）不变并覆盖升级；私钥丢失后无法再为同一 ID 发布更新，请自行离线备份，切勿上传或提交。**
- 校验记录（v1.8.0）：CRX 头部版本 3、公钥与签名私钥匹配、`crx_id` 与公钥推导 ID 一致、RSA-SHA256 签名 `Verified OK`、ZIP 162 项通过 CRC 校验且不含预览图 / 文档 / 私钥，运行时引用的 141 个本地资源全部存在；解压后的包在无头 Chromium 中可正常加载（页面就绪、布局下拉 5 项、页面工具 / 背景预览存在、占位主页 `http://inewtab.invalid/` 正确重定向到 `chrome://newtab/`，无 JS 异常）。

目录结构

```
iNewTab/
├── .vscode/               # VS Code 调试（launch.json）、任务（tasks.json）、设置与代码片段
├── .gitignore             # 忽略 _metadata/、调试用浏览器配置目录、keys/ 与 dist/
├── scripts/package-crx.sh # 一键打包 CRX3 与 ZIP（去 key、校验脚本、生成产物到 dist/）
├── keys/                  # CRX 签名私钥（不打包、不提交；请离线备份 inewtab-signing-key.pem）
├── dist/                  # 打包产物：iNewTab-<版本>.crx / .zip
├── manifest.json          # MV3 清单：新标签页/主页接管、固定 key、权限（v1.8.0）
├── dnr-homepage.json      # 本地重定向规则：占位主页地址 → newtab.html
├── background.js          # Service Worker：定时/手动/启动备份、导出导入、恢复、启动打开主页
├── newtab.html            # 新标签页、右键菜单、设置中心（5 个面板 + 锁屏）、站点编辑弹窗与 SVG 图标库
├── css/newtab.css         # 全部样式：主页、编辑模式动效、后台风格设置中心、背景预览、弹窗、右键菜单、锁屏（仅桌面端）
├── js/newtab-focus-boot.js # 新标签页焦点引导：自导航重载把焦点从地址栏交回页面，再以 chrome://newtab/ 重新载入恢复地址栏空白
├── js/newtab.js           # 页面逻辑：导航渲染与布局/滚轮手势切换/搜索/备份中心/外观与 Logo/背景预览/导航管理与编辑/右键菜单/密码
├── js/nav-data.js         # 内置导航分类/站点数据（名称、完整名、URL、本地图标路径）
├── assets/
│   ├── icons/             # 网站 Logo（logo.png 及 logo16/32/48/128 PNG，扩展图标）、默认站点地球图 globe.svg 等
│   ├── favicons/          # 131 个本地站点图标（64×64 PNG，按域名命名）
│   └── wallpapers/        # 5 张内置壁纸（1920px 宽 JPEG）
└── preview/               # 界面截图（仅文档展示，不进入安装包）
```

更新导航数据

导航数据在 `js/nav-data.js`：`NAV_CATEGORIES` 每项为 `{ id, name, links: [{ id, name, fullName, url, icon }] }`，`name` 是磁贴短标签、`fullName` 是源站完整显示名并用作悬停提示。新增站点时把图标放到 `assets/favicons/<域名>.png` 并填写 `icon: 'assets/favicons/<域名>.png'`；不填 `icon` 或图片加载失败时会显示默认地球图片。修改后刷新扩展并重新打开新标签页即可。

也可以不改代码：直接在页面上右键 →「添加网站」/「编辑导航」，或在设置中心「导航管理」里增删改站点，数据保存在本机 `chrome.storage.local` 的 `navCustom` 中。

已验证内容

在隔离配置的无头 Chromium 130 中实际加载扩展并运行自动化检查（真实鼠标 / 键盘事件 + 页面脚本）：

- **v1.8.0 设置中心改版 / 桌面端精简**：
  - **页面布局改为下拉选择**：`#layoutSelect` 提供「自适应 / 每行5个 / 每行6个 / 每行7个 / 每行8个」；自适应按窗口可用宽度（约每 210px 一列，限制 5–8 列）与高度自动决定行列，固定每行 N 个时行数仍按高度自适应，每页数量 = 列数 × 行数；网格宽度按每列 108px 基准计算并在窄窗口等比收缩，磁贴尺寸同时受行高与列宽约束（40–88px）；旧版 `2x5` / `3x5` 自动迁移为「每行5个」；同步移除旧版布局按钮及 `renderLayoutOptions` 按钮态逻辑。
  - **移除全部移动端适配**：删除 CSS 中 9 段 `max-width` 媒体查询（980 / 820 / 720 / 640 / 380 等），保留桌面高度媒体查询（`max-height` + `min-width: 721px`）与 `prefers-reduced-motion`；JS 移除 `MOBILE_BREAKPOINT`、移动端 4 列分支、触屏左右滑动（`touchstart/touchend/touchcancel`）代码；HTML 移除 `viewport` meta 与 `inputmode` / `enterkeyhint`，并清理 `-webkit-tap-highlight-color`。
  - **壁纸单行显示与折叠**：`.wallpaper-grid` 改为不换行 flex 单行（6 张缩略图等宽同排），超过 6 张时只显示前 6 张并在标题栏出现「展开全部（+N）」，点击展开为多行、按钮变为「收起」；选中项、切换动画与自定义壁纸上传/删除逻辑保持。
  - **设置中心结构调整**：新增一级菜单「页面工具」（与外观设置并列），内置「左上角时钟」卡片（`#clockToggle` 从外观设置迁出）；「背景与显示」更名为「背景显示」，集成壁纸选择、三档滑块与**实时预览**（200px 高；图片层 `blur(var(--bg-blur)) saturate(1.05)`、遮罩层 `rgba(5,11,21,var(--overlay))`、暗角层与首页一致、聚焦蒙层 `opacity: var(--focus-alpha)` + 搜索框示意）；预览壁纸随当前壁纸切换/上传/删除同步更新，搜索图标随默认搜索引擎同步；「搜索引擎设置」从旧背景卡片中抽出为独立 `.panel-card`，与「页面布局」卡片同级并列（默认引擎、引擎列表与添加表单合一）；「恢复默认外观」保留并仍重置壁纸/滑块/布局/Logo/时钟。
  - **验证**（无头 Chromium 1440×900 最终 36 项断言全过 + 1024×768 补充实测）：布局下拉 5 个选项与默认「自适应」；1440 宽自适应 6 列、1024 宽自适应 5 列；每行 5/6/7/8 个切换后 `--cols`、网格列数、首行磁贴数、持久化值一致且无横向/纵向溢出，旧 `2x5` 迁移为 `5`；侧边栏 5 项、外观设置直接子卡片为 Logo / 页面布局 / 搜索引擎设置 / 背景显示 / 浏览器接管 / 恢复默认，时钟开关仅位于页面工具面板并可隐藏/恢复首页时钟且持久化；壁纸 6 张单行等宽（宽 177–178px、顶部坐标一致）；切换壁纸（云岭日落）后预览与首页背景同步，遮罩 30% → 预览 tint `rgba(5, 11, 21, 0.3)`、模糊 4px → 预览与首页滤镜均 `blur(4px) saturate(1.05)`、聚焦透明度 90% / 0% → 预览蒙层 `0.1` / `1`；默认引擎切换 Google 后预览图标同步为 `G`；样式中无 `max-width` 媒体查询、无 viewport meta 与 inputmode/enterkeyhint；临时副本追加 2 张壁纸验证 8 张时折叠为 6 张 +「展开全部（+2）」、展开后 8 张分两行、收起恢复；运行期间无 JS 异常。
- **v1.7.4 修复新标签页地址栏显示扩展地址**：
  - 现象：v1.7.3 的 `?inewtab-focus=1` 自导航重载后，焦点虽已离开地址栏，但当前历史条目地址变成 `chrome-extension://<id>/newtab.html`，地址栏会显示扩展名称与完整扩展地址。
  - 实现（全部收敛在 `js/newtab-focus-boot.js`，`js/newtab.js` 不再需要清理参数）：带 `inewtab-focus=1` 加载的中间文档不渲染界面，立即写入 `sessionStorage` 完成标记（异常时退回 `window.name`）、用 `history.replaceState` 去掉查询参数，并调用 `chrome.tabs.getCurrent()` + `chrome.tabs.update(tabId, { url: 'chrome://newtab/' })` 将当前标签页重新载入为 `chrome://newtab/`。重载后仍由新标签页覆盖机制加载本页面，但历史条目恢复为 `chrome://newtab/` 虚拟地址，地址栏保持空白；该导航由浏览器 API 发起，不会把焦点从页面内容抢回地址栏。最后一次加载检测到完成标记后跳过引导，正常渲染界面（须保留标记避免 `chrome://newtab/` → 引导 → `chrome://newtab/` 循环）。
  - 验证：无头 Chromium 实测（1）新开 NTP 与直接打开扩展 `newtab.html` 两条入口最终标签页地址均为 `chrome://newtab/`、`history.length=1`、页面 `is-ready` 且搜索框存在、`sessionStorage['inewtab.focusBootDone']='1'`，等待后保持稳定不循环；（2）在最终 NTP 中执行 `Page.reload` 仅发生 1 次导航，不会再次触发引导；（3）独立探针扩展验证 `chrome.tabs.update(tabId, { url: 'chrome://newtab/' })` 无需 `tabs` 权限即可执行、会真正重新加载文档且替换当前历史条目（`history.length=1`）；（4）有界面 Chromium 实测在页面已聚焦时执行该 `tabs.update` 重新载入为 `chrome://newtab/` 后 `document.hasFocus() === true`、活动元素仍为 `BODY`，焦点未被地址栏夺走。
- **v1.7.3 打开新标签页时不再聚焦浏览器地址栏**：
  - 根因：Chrome 打开新标签页时会固定先把键盘焦点放到地址栏（omnibox），扩展页面首次加载时直接调用 `focus()` / 使用 `autofocus` 都会被浏览器忽略（Chromium 有意行为，crbug 243102）。
  - 实现：新增经典同步脚本 `js/newtab-focus-boot.js` 并在 `newtab.html` 的 `<head>` 中、样式表与主逻辑之前加载。首次加载（地址无 `inewtab-focus` 参数）时给地址补上 `?inewtab-focus=1` 并用 `location.replace()` 重载一次；按 Chromium `FocusTabAfterNavigationHelper` 的逻辑，新标签页页面自身发起的导航提交时会把焦点交给页面内容，地址栏随之失焦，`document.activeElement` 落在页面 `BODY`（不聚焦搜索框，空格仍可聚焦搜索框、方向键切换分类均按原有全局键盘逻辑生效）。
  - 防重复与无感：带 `inewtab-focus=1` 再次加载时引导脚本直接返回，不会循环重载；`js/newtab.js` 在 `init()` 开始时调用 `clearFocusBootParam()` 用 `history.replaceState` 清掉该参数（不触发导航），保持文档 URL 与 `background.js` 中 `runtime.getContexts({ documentUrls: [NEWTAB_URL] })` 匹配。参数清理失败或脚本异常时不处理，页面按原有方式正常加载。
  - 验证：按要求已停止浏览器自动化测试，本次仅完成 `node --check` 语法检查与清单 JSON 校验（全部通过）；实际打开新标签页后地址栏是否失焦请重新加载扩展后人工确认。
- **v1.7.2 修复多次 Esc 返回后反复点击时间 / 日期偶发无法打开**：
  - 根因与修复：
    1. 关闭过渡（320ms）期间界面移除 `is-open`（`pointer-events: none`）并播放缩回动画；但快速再次点击左上角时间/日期时，点击可能仍命中正在淡出的界面（浏览器命中测试/提交帧延迟），事件被界面吞掉，表现为“点了没反应/无法显示”。新增 `handleClosingImmersionClick`：关闭过渡中捕获落在界面上的点击，按点击坐标判断是否位于 `#clockTime` / `#clockDate`，是则直接重新打开对应界面，其余点击忽略；正常穿透到按钮的点击仍走原监听。
    2. 原先双按 Esc 要求第二次间隔 `>25ms`，极快连按可能不触发返回；移除 25ms 限制，仅用 `event.repeat` 过滤按住连发，有效期内任意两次 Esc 均可返回。
    3. 关闭收尾原先只依赖关闭动画的 `onfinish` 与 `setTimeout(390)`；若动画/回调被延迟或旧状态残留，会出现 `is-open` 已移除但界面未隐藏、body 仍 `immersion-open`、再次点击失效。现 `openImmersionView` 每次先 `resetImmersionDom()` 强制清理两个界面的 class / hidden / 动画 / 全屏 / body 状态并递增会话号，任何残留关闭状态都能被下一次点击彻底重置；关闭新增 440ms 独立兜底定时器；`visibilitychange` 回到前台时若仍在关闭中立即补做收尾；`finish` 中取消残留动画并校验 `immersionClosing`，过期回调直接丢弃。
    4. 修复 `.clock-date` 的 `color` 声明语法错误（原 `rgba(255, 255, 255)#fff` 无效）。
  - 验证：无头 Chromium 真实鼠标 + 真实键盘事件压测 168 项断言全过：反复打开时钟/日历 → 双 Esc 返回 → 在关闭后 0/30/80/130/180/240/300/350/420/600/900ms 立即再次点击均正常打开对应界面；连按 2–9 次 Esc、首页多余 Esc、极快双 Esc（间隔 2–5ms）、入场动画中 Esc、连续三击都状态一致；关闭过渡中点击落在界面而非按钮（直接向关闭中的 `#clockView` / `#calendarView` 派发点击）分别正确打开日历/时钟，其他位置点击被忽略且正常关闭；模拟标签页隐藏时节流后再恢复可见，`visibilitychange` 立即完成收尾；恢复后重新点击正常；日志无任何 JS 异常。
- **v1.7.1 设置中心「回到首页」不再自动聚焦搜索框**：
  - `adminHomeBtn` 点击处理移除 `els.searchInput.focus()`；关闭设置中心恢复原焦点后若焦点落在搜索框（例如打开设置中心前焦点就在搜索框），主动 `blur()`，回到首页不进入搜索聚焦模式、不弹出搜索建议；
  - 验证：无头 Chromium 实测从首页点击齿轮打开设置中心 → 点击「回到首页」后 `document.activeElement` 不是 `#searchInput`、无 `search-focus` 类、建议面板保持隐藏；模拟打开前焦点位于搜索框再打开设置中心并点击「回到首页」同样失焦；设置中心仍可通过遮罩正常关闭（同样不聚焦搜索框）。
- **v1.7.0 Toast 顶层显示 / 编辑图标支持 SVG 代码 / 搜索引擎大写 B 与增删管理**：
  - Toast：`.toast` 的 `z-index` 由 90 调整为 **10000**（源码注释），高于设置中心（70）、编辑弹窗（110）、导入确认框（120）、全屏时钟/日历（65）与顶栏（100）等所有层，仍保持距顶部 10px、显示 1 秒。
  - SVG 代码图标：编辑站点弹窗的图标输入框支持直接粘贴 `<svg ...>...</svg>` 代码（含 iconfont 风格 `t` / `p-id` 属性、`fill` 多路径彩色图标），通过 `svgCodeToDataUrl` 校验 XML 并用 `XMLSerializer` 重新序列化为 `data:image/svg+xml;base64,…`（UTF-8 安全 base64，最大 40 万字符），应用后预览、保存后的磁贴与 `navCustom.overrides` 均保存该 data URL，刷新后仍可加载；非法 SVG 给出「SVG 代码无效：…」红色错误且不改动当前图标；安全检查会移除 `script` / `foreignObject` / `iframe` / `embed` / `object` 节点与 `on*` 事件属性、`javascript:` 链接；无 `viewBox` 时按 `width` / `height` 自动补全；提示文案同步为“也支持粘贴 SVG 代码”。
  - 搜索引擎：必应图标字母改为大写 `B`；移除 DuckDuckGo（`ENGINES` / `ENGINE_ORDER` / CSS 规则全部删除）；新增 `customEngines` / `removedEngines` 存储与 `engineListFrom` / `getEngineList` / `getEngineById` / `buildEngineSearchUrl` 动态引擎逻辑；外观设置新增「搜索引擎管理」卡片（列表 + 添加表单：名称 ≤16 字、图标字母 1–2 位可省略默认名称首字、搜索地址须为 `http(s)://` 且含 `%s`，重名/非法/缺少占位均有行内错误提示），支持设为默认、删除自定义或内置引擎（至少保留 1 个，删除当前默认自动切换），搜索菜单、设置下拉、搜索建议与回车跳转全部使用动态列表，`%s` 替换为 `encodeURIComponent` 关键词；「恢复默认外观」保留引擎增删配置。
  - 验证（无头 Chromium 9248 + 本地 9338 测试服务，24 项断言全过）：Toast 计算 `z-index: 10000`（其余元素最高 120）、距顶部 10px、打开设置中心仍显示 1 秒后自动隐藏；初始菜单/下拉/管理列表仅 必应(B)/Google/百度 三项，页面不含 DuckDuckGo；添加「测试搜索 / 测 / `http://127.0.0.1:9338/index.html?q=%s`」写入 `uiSettings.customEngines` 并同步到菜单/下拉/列表；空名称、重名、`ftp://`、缺 `%s` 校验错误与输入清错均正确；设为默认后搜索框图标显示「测」，回车跳转实际 URL 为 `…?q=hello%20%E4%B8%96%E7%95%8C`；删除自定义引擎回退必应、删除 Google 持久化、删到仅剩必应时删除按钮禁用并提示“至少保留一个搜索引擎”，刷新后保持；粘贴题目示例 SVG 代码应用后预览为 `data:image/svg+xml;base64,…`（解码含 4 个 `<path>` 与 `#FFE000`），保存写入 `navCustom.overrides` 且刷新后磁贴图片 `complete && naturalWidth>0`；不完整 SVG 报错不改图；含 `script`/`foreignObject`/`onload`/`onclick` 的 SVG 清洗后仅剩 `<rect fill="#123456">`；390×844 移动端管理卡片、三输入框与按钮无横向溢出。
- **v1.6.0 编辑站点「自动抓取」+ Toast 改为顶部 10px / 1 秒**：
  - 编辑站点弹窗底部在「删除该站点」右侧新增 `自动抓取` 按钮（仅编辑已有站点时显示，添加网站弹窗隐藏）；抓取中按钮禁用、刷新图标旋转并显示「抓取中…」，12000ms 超时与弹窗关闭/取消时通过 `AbortController` 中止且不再弹出过期提示；
  - 抓取实现：`parseSiteMetadata` 用 `DOMParser` 解析 HTML，按 `og:site_name → application-name → <title> → 域名` 取名称（≤30 字）、`description → og:description → twitter:description` 取描述（≤80 字，HTML 实体自动解码），收集 `<link rel="icon">`（普通 icon 优先于 apple-touch-icon）并以 `/favicon.ico` 兜底（最多尝试 4 个）；`fetchIconAsDataUrl` 下载图标（支持 PNG / JPEG / WebP / GIF / SVG / ICO 及 data:image，限制 2MB）并复用 `processImageUpload` 压缩为 128px 内 `data:image` 保存，保证离线可用；相对图标地址按重定向后的最终 URL 解析；
  - 提示：未填网址→「请先填写网址，再点击自动抓取」（并聚焦网址框）；网址格式无效→「网址格式无效，无法自动抓取」；全部失败→红色「自动抓取失败，请检查网址或稍后重试」；部分成功→「已抓取名称、描述，未获取到图标，保存后生效」等；成功后填入名称、描述、图标预览（并更新 `linkIconUrlInput` / 恢复图标按钮状态）；
  - Toast：`.toast` CSS `top` 由 20px 改为 10px（带源码注释），`toast()` 显示时长统一改为 1000ms（成功/错误均为 1 秒，带源码注释）；
  - 清单：`host_permissions` 新增 `http://*/*`、`https://*/*` 供自动抓取跨域读取网页 HTML 与图标（仅点击抓取时发起请求）。
  - 验证（无头 Chromium 9247 + 本地 9337 测试站点）：编辑模式弹窗按钮位于删除按钮右侧同一行（delRight=553 → btnLeft=561）；空网址 toast 红色「请先填写网址，再点击自动抓取」且聚焦网址框；toast computed top=10px、滑入后 rectTop=10、1004ms 后自动隐藏；无效网址红色提示；慢速页面抓取中 disabled + 「抓取中…」+ loading 旋转，2.5s 后填回名称/描述并恢复按钮；完整页面抓取写入名称「示例站点 - 抓取测试」、实体解码描述「…中文与 & 特殊字符。」、PNG 图标转 data:image 预览，保存后 `navCustom.overrides` 与磁贴刷新保持；仅标题 + og 描述页面抓取名称/描述并提示「未获取到图标」；HTTP 500 页面抓取失败红色 toast 且字段保持不变；302 重定向页面正确解析元数据与相对图标；抓取中取消弹窗静默中止无残留 toast；添加网站弹窗隐藏两个按钮；390×844 移动端操作栏 4 按钮同排不溢出、按钮在视口内。
- **v1.5.0 全屏时钟精简为翻页 / 表盘，背景固定纯黑**：
  - 时钟样式仅保留 `flip`（翻页）与 `analog`（表盘）：移除 `digital / segment / poster` 的 HTML、JS 数据与 CSS 规则，页签只剩「翻页 / 表盘」两个；
  - 移除工具栏「造型」「颜色」按钮与 `CLOCK_SHAPES / CLOCK_THEMES` 逻辑、各配色与造型 CSS，`loadClockPrefs` 仅保留 `style / hour24 / showDate / showSeconds`，旧版保存的 digital/segment/poster、theme、shape 载入时回退为翻页并忽略；
  - 表盘尺寸：`.analog-wrap` 由 `clamp(210px, 36vh, 356px)` 改为 `min(66.6667vh, 88vw)`（直径 = 页面高度 2/3，窄屏受宽度约束），并在 `max-height: 760px` 时用 `min(66.6667vh, 88vw, calc(100vh - 230px))` 为底部控件留出空间；
  - 背景：`.clock-view` 去除渐变与四套主题变量改为 `background: #000`；`.calendar-view` 去除灰色渐变与暗角伪元素改为 `background: #000`，均不可更换；
  - 验证：无头 Chromium 实测页签 2 个（翻页 / 表盘）、工具栏只剩 表盘 / 24小时 / 隐藏日期 / 秒数 / 全屏 5 个按钮、DOM 中无 shape/theme 按钮与 digital/segment/poster 元素；`#clockView` 与 `#calendarView` 计算背景均为 `rgb(0, 0, 0)`；1440×900 下表盘 `.analog-wrap` 为 600×600（900 的 2/3），1280×720 为 480×480（2/3）；390×844 移动端受 88vw 约束 343×343 且控件无溢出；1280×650 矮屏表盘 420×420 且页签/工具栏/提示均在视口内；翻页与表盘切换、12/24 小时、隐藏日期、秒数、全屏、刷新保持、旧偏好回退（digital/violet/minimal → flip，保存对象不再含 theme/shape）均通过；日历仍正常显示农历/节假日/今日红圈。
- **v1.4.2 背景与显示滑块固定 10 档与默认值调整**：
  - 遮罩浓度（`OVERLAY_STEPS` 0/10/…/90%，默认 **0%**）、聚焦背景透明度（`FOCUS_STEPS` 0/10/…/90%，默认 **60%**）、背景模糊（`BLUR_STEPS` 0/2/4/…/18px，默认 **0px**）；滑块 `min=0 max=9 step=1`，下标映射档位值，拖动/键盘逐档吸附，标签与 `aria-valuetext` 显示真实数值；滑轨下方生成 10 个档位圆点（已过档位淡蓝、当前档位主题色放大），`renderAppearanceControls` 由 `syncSteppedRange` 统一同步；`normalizeUi` 对旧数据按最近档位吸附；「恢复默认外观」回到 0% / 60% / 0px。
  - 验证：无头 Chromium 实测三滑块 `min=0 max=9 step=1`、各 10 个圆点、默认值 0% / 60% / 0px 且圆点激活下标 0/6/0；逐档点击/键盘 ArrowRight 只让数值按档位变化（0→10%→…→90%，60%→70%→…，0→2→…→18px），CSS 变量 `--overlay` / `--focus-alpha` / `--bg-blur` 同步更新；刷新后保持所选档位；旧数据 `overlay:28, focusTransparency:35, blur:1` 吸附为 30% / 40% / 0px；恢复默认外观回到 0%/60%/0px；移动端设置中心无横向溢出。
- **v1.4.1 全屏时钟 / 日历反复打开关闭后失效修复**：
  - 根因：关闭过渡（320ms）期间 `clockViewOpen` / `calendarViewOpen` 仍为 true 且可被再次触发；连按多次 Esc 会启动多个关闭动画与多个 `finish` 回调，且每个回调都会无条件隐藏自己捕获的界面并把两个打开标记清零。若旧回调在新界面打开后才执行（例如在第一个关闭回调结束后、第二个关闭回调结束前点击日历），新打开的日历会被清掉内部状态：界面仍可见但 `calendarViewOpen=false`、`body` 丢失 `immersion-open`，此时 Esc 不再进入沉浸式分支、点击又被遮罩挡住，页面卡死；同时关闭过渡期间的点击也会被直接丢弃。
  - 修复：引入单调递增的会话号 `immersionSession`，`finish` 仅在会话号仍匹配时生效（过期回调完全丢弃）；新增 `immersionClosing` 标记，关闭过渡进行中忽略重复的关闭触发，并在关闭/打开前统一 `cancelImmersionAnimations()` 清理残留 WAAPI 动画（含 `fill: forwards`）；允许在关闭过渡中直接重新打开或切换时钟/日历（立即作废旧关闭、隐藏另一个界面并重新播放进入动画）；`openImmersionView` 每次打开重置双 Esc 守卫与焦点定时器；切换/关闭全屏界面时安全退出浏览器全屏；沉浸式界面打开时屏蔽滚轮/触摸板切换分类、触屏滑动、右键菜单与长按进入编辑模式（避免在日历里滚动时后台切换分类）。
  - 验证：复现脚本（时钟打开 → 连续两轮 Esc Esc → 第一个关闭结束后点击日历 → 等待第二个关闭回调）修复前稳定出现“日历可见但标记全为 false、Esc Esc 无效、elementFromPoint 被 calendarScene 拦截”，修复后 `calendarViewOpen=true`、`body` 保留 `immersion-open`、双 Esc 正常关闭且首页按钮恢复可点；20 轮随机 2–9 次连续 Esc 穿插点击时间/日历压力测试状态始终一致；关闭过渡中点击时间立即重新打开、点击日期直接切换；进入动画期间狂按 Esc、时钟/日历反复切换、滚轮在日历上滚动不再切换后台分类均通过；原有功能回归（全屏时钟 5 样式、日历 42 格/今日红圈/农历节假日等）通过。
- **v1.4.0 设置中心 Esc 禁用 / 默认 Logo 统一 / 时间日期分隔线 / 全屏时钟 / 日历（农历 + 节假日）**：
  - 设置中心禁用 Esc：`onDrawerKeydown` 与全局 Esc 分支不再调用 `closeDrawer()`，实测焦点在设置中心按钮时按 Esc、在文档上按 Esc 设置中心均保持打开；点击遮罩仍可关闭，锁屏/弹窗内 Esc 行为不受影响；
  - 默认 Logo 与全站同步：复制用户提供 `logo.png` 为 `assets/icons/logo.png`（256×256 RGBA），首页 Logo、设置中心侧栏、外观预览、favicon 全部默认引用该文件，扩展图标由它缩放生成；实际上传新 Logo（data URL）后首页、侧栏、预览、favicon 四处 `src` 立即完全一致，刷新后保持，点击「恢复默认」四处同时还原为 `assets/icons/logo.png`；
  - 首页时间/日期：`#clockTime` / `#clockDate` 改为可点击按钮，中间新增 2px 竖线（左侧原有网站分隔线为 1px），实测位于时间与日期之间且宽 2px、高 18px；390×844 移动端四项元素无溢出；
  - 全屏时钟：默认翻页样式（三张 312×232 卡片、发光数字、中线、日期行 `2026年12月20日 星期日`）与参考图一致；打开/关闭均检测到 FLIP 过渡动画；5 个样式页签（数字/数码/翻页/海报/表盘，60 刻度指针钟）均可切换；12/24 小时、隐藏/显示日期、秒数、主题（深海极光→紫夜星河→…）、造型（自由组合→极简→…）均生效且刷新保留；浏览器全屏按钮实测进入/退出全屏且不误触发 Esc 计数；
  - 双按 Esc：第一次仅提示“再按一次 Esc 返回首页”并高亮，1.8 秒超时后复位；超时后单按不退出；有效期内第二次按 Esc 播放缩回动画、隐藏界面、恢复焦点到首页时间/日期控件；
  - 日历：19 环装订、`Dec.2026`、42 格（2026-12 填充 31 天）、周六周日红色、今日 20 日带 2.5px 红色圆环（`rgb(224,31,45)`、50% 圆角）与农历“十二”；逐日校验 2024–2028 关键日期（除夕/春节/元宵/清明/端午/中秋/国庆/小年/闰六月/国庆中秋重合），2026 全年 365 天农历转换无异常；模拟日期切换显示 `Feb.2026`（10 小年、16 除夕、17 春节）、`Apr.2026`（5 清明节）、`Jun.2026`（19 端午节）、`Sep.2026`（25 中秋节）、`Oct.2026`（1 国庆节）、`Jul.2025`（25 闰六月）、`Oct.2020`（1 国庆节·中秋节）；双按 Esc 返回并聚焦日期按钮；
  - 移动端 390×844：翻页卡片 103×81、数字完整落在卡片内，页签/工具栏/提示均在视口内；日历纸页 371×547 完整展示，31 天农历/节日文字无截断；桌面/移动端均无横向溢出；预览更新 `screenshot-main/clock/calendar/admin-nav/admin-backup/admin-appearance/mobile/mobile-clock/mobile-calendar`。
- **v1.3.1 覆盖导入删除可靠性修复**：
  - 后台清空逻辑重写：遍历整棵书签树列出所有需清理节点（含书签栏 / 其他书签 / 移动设备书签下全部子项及异常挂在根下的节点），`removeTree` 失败时自底向上逐项回退删除，并在清空后重新读取书签树校验；若仍有残留会重试一次，依然残留则**中止导入并红色报错**（列出残留数量与名称），绝不带着旧书签继续写入；导入完成后再校验最终书签/文件夹数量与导入数量一致（`verified`），不一致时提示异常；
  - 前后端版本握手：`GET_STATE` 返回扩展版本号，前端备份面板在后台 Service Worker 仍是旧版本（无版本号或版本不一致）时显示红色提示条，并在确认导入时再次校验版本与 `restored.mode === 'overwrite'`，阻止旧后台按“只新增不覆盖”的旧逻辑执行导致旧书签残留；
  - 验证：无头 Chromium 实测 GET_STATE 返回 `version: 1.3.1`；在书签栏/其他书签构造含多层嵌套与旧 `iNewTab 恢复 …` 文件夹的 8 个书签 + 4 个文件夹，导入前记录全部旧节点 ID，覆盖导入（HTML 与 JSON 各一次）后旧 ID 全部消失、残留为 0、`removed` 统计准确（9 个旧书签含临时书签）、`verified === true`；空书签状态导入同样正常；
  - 旧后台兼容拦截实测：用“新页面 + 无 version 且沿用旧非破坏性导入的 background.js”模拟未重新加载扩展的场景，备份面板显示红色提示条，倒计时后点击确认被拦截并在弹窗内红字提示“扩展后台仍是旧版本代码，请重新加载”，不会发送导入请求，原有书签保持不变、不产生重复；同版本正常场景 `backendStaleAlert` 隐藏。
- **v1.3.0 书签 HTML / JSON 导出与覆盖导入**：
  - 「导出书签」默认 HTML（Netscape Bookmark 标准格式，含嵌套 `<DL><DT><H3>` 与 `HREF` 书签），下拉可切换 JSON；实测点击导出默认下载 `inewtab-bookmarks-….html`，切换后下载 `.json`，toast 与文件名、内容均正确（HTML 含 2 个书签 / 3 个文件夹与 `example.com` 链接，JSON 通过 `format: infinity-newtab-bookmarks` 校验）；
  - 「覆盖导入」支持 HTML 与 JSON：选择文件后弹出确认弹窗，红色加粗警告（实测 `color: rgb(217, 48, 37)`、`font-weight: 700`），显示文件名 / 格式 / 书签数 / 文件夹数；确认按钮禁用并从 `确认覆盖导入（5s）` 逐秒倒数（实测 1.75s 为 `4s`、4.35s 为 `1s`、5.25s 变为可点击的「确认覆盖导入」），倒计时期间点击无效且书签不受影响；
  - 覆盖行为：导入前先清空书签栏 / 其他书签 / 移动设备书签下全部现有书签与文件夹（测试中导出后新增的临时书签被清除），再按原层级写回；`书签栏`、`其他书签` 顶层分组映射回浏览器根目录，嵌套文件夹、末尾为深层书签、HTML 实体解码（`&amp;`）及中文标题全部正确；外部 HTML 的顶层散落书签进入书签栏、自定义顶层文件夹进入其他书签；
  - JSON 导入同样覆盖并保留嵌套层级；非法扩展名（如 `.txt`）被拒绝且不弹确认框；历史备份「恢复」保持只新增不覆盖（在“其他书签”下新建 `iNewTab 恢复 …` 并追加书签）；每次导入后自动保存一份新快照，toast 显示清空与导入数量；移动端与桌面弹窗无横向溢出。
- **v1.2.0 导航编辑与后台管理改版**：
  - 右上角为齿轮矢量图标；搜索框位于分类导航上方，分类导航吸顶固定在搜索框下方；旧底栏（备份胶囊、风车换壁纸按钮）已移除；9 个功能图标全部为单色 `currentColor` SVG；
  - 右键菜单：页面右键默认菜单被禁用并弹出实用菜单（现为 4 项：设置中心 / 更换壁纸 / 编辑导航或退出编辑模式 / 添加网站）；输入框右键保留系统菜单；设置中心 / 弹窗内右键不弹菜单；
  - 编辑模式：真实右键磁贴 / 长按右键 0.8 秒 / 右键菜单「编辑导航」/ 设置中心「编辑导航」四种方式进入；磁贴播放 `tileWiggle` 摇摆动画并显示红色 ❌；Esc 与「完成」退出；短按右键只弹菜单不进入编辑；
  - 站点编辑：点击磁贴打开弹窗，修改名称 / 描述 / 分类 / 网址 / 图标并保存，分类迁移、刷新后持久化均生效；表格内编辑与删除、`添加网站` 校验（空网址、无效地址）、删除自定义站点、`恢复默认导航`（还原 10 分类 138 站点）均通过；
  - 导航管理：每页 20 条共 7 页分页、搜索（含空状态）、分类筛选、总数统计、新增标签、刷新均正常；
  - 网站 Logo：SVG 本地上传 → 压缩为 data URL 并同步到主页、侧边栏、预览，刷新后保持；图片地址应用、非法地址报错提示、恢复默认均通过；
  - 站点图标：弹窗内上传 SVG / 恢复默认图标 / 保存 → 磁贴与搜索建议均加载自定义图标，刷新后保持；
  - 访问密码：默认关闭；开启后存储为 32 位 hex 盐 + 64 位 hex 哈希（PBKDF2-SHA256，120000 次迭代），无明文；关闭设置中心重开出现锁屏并自动聚焦密码框；错误密码红色提示并抖动（`lockShake`）、正确密码解锁并跳转到待打开面板（含「壁纸与外观」/ 网站 Logo 直达定位）；顶栏「锁定」立即重新上锁；修改密码后旧密码失效、新密码生效；关闭密码保护需验证当前密码，关闭后重开不再加锁；
  - 回归：滚轮上/下切换分类；设置中心打开时滚轮与右键不误触；搜索建议、自定义图标、直接输入网址、Google 搜索提交、书签立即保存、`回到首页` / 遮罩 / Esc 关闭设置中心、390×844 移动端主页 / 设置中心 / 编辑模式 / 编辑弹窗无横向溢出。
- **细节优化：Toast 位置 / 顶栏 / 密码可见性 / 密保找回**：
  - Toast 提示改为距视口顶部 20px（实测 `.toast` top = 20px，移动端不再覆盖为 72px），覆盖「已退出编辑模式」「已解锁设置中心」等全部提示；
  - 移除设置中心 `.admin-top` 右上角关闭按钮 `#closeDrawer`，顶栏仅保留 锁定 / 回到首页；打开设置中心时焦点落在「回到首页」，点击遮罩 / Esc 仍可关闭；
  - 锁屏与访问密码面板错误提示修正为红色加粗（原 `.lock-card p` 优先级覆盖了 `.lock-error` 颜色）：实测密码错误 / 当前密码错误 / 密保答案错误 / 两次不一致 / 未设置密保均为 `rgb(224, 62, 62)`；
  - 密码框内置眼睛按钮（`i-eye` / `i-eye-off`）：访问密码面板 3 个输入框 + 密保答案 + 锁屏密码 + 密保问答 + 重置新密码/确认密码共 8 处，点击切换 `password/text`、图标与 `aria-pressed`，重置/清空时自动恢复隐藏；
  - 密保找回：可保存/仅改问题/清除密保问题；锁屏底部「忘记密码」→ 未设置时红色提示；已设置则问题展示 → 错误答案红色提示并抖动 → 正确答案进入重置 → 校验长度/一致性 → 生成新盐与哈希并直接解锁、原密码失效、密保保留；刷新后 `uiSettings.security.recovery` 正常归一化保留，停用访问密码时密保配置一并保留；移动端 390×844 无横向溢出。
- **首页布局与磁贴图标更新**：
  - 搜索框与分类导航 `category-tabs` 间距改为 200px（实测 `tabs.top - search.bottom = 200`）；`category-tabs` 与 `grid-area` 包进同一个 `div.nav-body`（`tabs.parentElement === gridArea.parentElement`）；
  - 外观设置新增「页面布局」卡片：自适应 / 2行5列 / 3行5列，实测 1440×900 自适应 2 行（10 个/页）、1440×1080 自适应 3 行（13 个单页），`2x5` 每页 10 个、`3x5` 每页 15 个（常用导航 13 个单页），选择写入 `uiSettings.layout` 刷新保留，恢复默认外观回到自适应；移动端三种布局均无横向溢出（390×844），`2x5/3x5` 固定 5 列、自适应 4 列；
  - 磁贴图标：`.tile-app` 与内部 `img` 实测尺寸完全一致（53×53 / 34×34），`object-fit: cover`、`border-radius: 0`、无 padding/margin；新增无图标站点与模拟图片加载失败均回退到 `assets/icons/globe.svg`（默认蓝色底地球图标），编辑弹窗无图标时也显示地球。
- **分类翻页 & 交互修复**：
  - 当前分类分页：每页最多 10 个站点（5 列 × 2 行），底部 `#pager` 仅显示当前分类的页数圆点（常用导航 13 条 → 2 个、文献科研 23 条 → 3 个），点击翻页并带方向动画，切分类自动回第 1 页，末页磁贴尺寸与首页一致；删除/新增/改分类后页码自动收敛重建；
  - 滚轮切换分类重写：去掉 420ms 硬锁，改为鼠标滚轮逐格切换（90ms 防连跳冷却）+ 触摸板按手势锁定（停顿 110ms 解锁）；实测 5 连格 60ms 间隔连续切换 5 个分类，触摸板一段滑动仅切 1 个分类，搜索聚焦遮罩上滚动不再误切；
  - 编辑模式：进入时不再弹顶部 Toast（仅底部提示条）；按空格聚焦搜索框自动退出编辑并进入聚焦模式；点击空白处退出编辑，点击分页圆点 / 分类标签 / 搜索框等交互控件保持编辑；点击分页圆点重建按钮导致目标脱离文档的场景已排除；
  - 右键菜单移除「壁纸与外观」「刷新页面」，保留 4 项；编辑提示条文案补充“点击空白处退出”。
- **搜索框聚焦 & Logo 铺满（体验优化）**：
  - 聚焦搜索框：`body.search-focus` 激活全屏黑色遮罩（`--focus-alpha`，默认 1 即纯黑），顶部栏 / 分类导航 / 磁贴 / 分页 / 左右箭头淡出并移出可点击区域；搜索建议与搜索引擎菜单仍显示在遮罩之上；点击遮罩空白、按 `Esc`、失焦或打开设置中心即退出；移动端 390×844 同样生效且无横向溢出；
  - 聚焦背景透明度：外观设置新增滑块（0–100%，默认 0%），拖动实时更新 `--focus-alpha` 并写入 `uiSettings.focusTransparency`，刷新后保持；默认搜索引擎下拉同在该面板，切换即时生效并持久化；
  - Logo 铺满：`.brand-logo-btn` 去除浏览器默认内边距 / 边框并设为 38×38 圆角容器，图片宽高 100% + `object-fit: cover`，实测按钮与图片均为 38×38、padding 0。
- **v1.1.1 网站更名**：扩展名称、界面、恢复文件夹名、导出文件名与主页占位域名统一为 `iNewTab` / `inewtab.invalid`；备份数据存储键与导入格式标识 `infinity-newtab-bookmarks` 保持不变，兼容此前导出的备份文件。
- **v1.1.0 主页接管与导航**：
  - 访问被接管的主页地址 `http://inewtab.invalid/...` → 由本地规则重定向回扩展 `newtab.html`，扩展设置中已登记主页覆盖；`chrome://newtab/` 仍由扩展接管；
  - 10 个分类在多种桌面分辨率下分类导航坐标一致（不跳动），页面无纵向/横向溢出，磁贴按行数自适应，移动端 4 列且分类栏吸顶；
  - 鼠标滚轮 / 触摸板（含惯性只切换一次）/ 触屏滑动切换分类与防误触；抽屉打开与搜索建议面板上滚轮不切换（26/26 通过）；
  - 回归：点磁贴新标签页打开、换壁纸/恢复默认、启动开关、立即保存、输入网址直达（10/10 通过）。
- **v1.0.0 书签备份与界面**（共 107 项通过，另 1 项为测试脚本对百度验证码中转页的正则误判，页面实际已跳转）：
  - 首次安装自动备份、`chrome.alarms` 30 分钟定时器、修改频率重排定时器、立即保存、导出 JSON；
  - 恢复（取消/确认不覆盖现有书签）、导入合法/非法/其他格式、危险 URL 过滤、删除、12 份上限淘汰、定时器自动保存、内容未变不新增快照；
  - 10 分类 138 站点全部本地图标加载、搜索建议与方向键、搜索引擎切换、壁纸/遮罩/模糊/时钟持久化、自定义壁纸上传压缩与删除。

已知限制

- Chrome 弹出“扩展程序已更改您的主页设置”提示时，请选择**保留更改**；若手动点了恢复，可在扩展管理页关闭再启用本扩展以重新应用。
- 若 Chrome 被企业策略锁定主页/新标签页（`HomepageLocation`、`RestoreOnStartup` 等），扩展的主页覆盖可能不生效；此时可在 `chrome://settings/appearance` 手动将主页按钮设为“打开新标签页”。
- 浏览器启动自动打开主页依赖 `chrome.runtime.onStartup`；无头测试环境未触发该事件（后台函数单独调用验证通过），真实 Chrome 中如未生效可忽略（主页/新标签页接管已独立生效）或在设置中心关闭该开关。
- 备份依赖浏览器运行：关闭期间不会定时备份，重新打开后会自动补做一次。
- 历史备份的「恢复」会把原 `书签栏/`、`其他书签/` 分组一起还原到 `iNewTab 恢复 …` 文件夹内（保持原结构，便于区分来源），不会写回原位置；「覆盖导入」则按覆盖模式先清空现有书签再写回原根目录，无法撤销，请先导出备份。
- 更新本地扩展文件后，请在 `chrome://extensions` 点击本扩展的「重新加载」：Chrome 对新标签页页面与后台 Service Worker 的缓存刷新时机不同，若后台仍是旧代码，备份面板会显示红色版本提示并在确认导入时拦截，重新加载扩展后即可正常覆盖导入。
- 覆盖导入会先校验旧书签是否已全部清除：若浏览器同步或企业策略导致仍有书签残留，会中止导入并提示残留数量与名称，不会在新旧混杂的状态下写入。
- 访问密码只保护设置中心的进入入口；忘记密码可在锁屏底部通过「忘记密码」答对密保后重置，未设置密保或忘记密保答案时只能清除扩展数据重置（会一并清除本地备份、自定义导航与设置）。
- 长按右键阈值约 0.62 秒，按下后移动超过 10px 会取消长按；触屏设备没有右键，可通过设置中心「导航管理」管理站点。
- 站点数据为 2026-12-20 从 `nav.ifree6.cn` 收录的内置快照，源站后续调整可在页面或设置中心手动增删改，或按「更新导航数据」同步代码。
