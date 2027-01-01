/**
 * iNewTab · 新标签页主逻辑
 * - 小艾导航分类与站点渲染（新标签页打开）
 * - 搜索 / 站内建议 / 直接输入网址
 * - 书签自动备份中心（与 background.js 通信）
 * - 外观设置（壁纸、遮罩、模糊、时钟、搜索引擎）
 */

import { NAV_CATEGORIES, LEGACY_LINK_ID_MAP } from './nav-data.js';

/* ------------------------------ 常量与默认值 ------------------------------ */

const UI_STORAGE_KEY = 'uiSettings';
const NAV_CUSTOM_KEY = 'navCustom';
const DEFAULT_LOGO = 'assets/icons/logo.png';
const DEFAULT_SITE_ICON = 'assets/icons/globe.svg';
const DEFAULT_SECURITY = { enabled: false, salt: '', hash: '', iterations: 120000, recovery: null };
const NAV_PAGE_SIZE = 20;
const CATEGORY_DEFAULT_WEIGHT = 10;
const CATEGORY_ICON_MODES = { none: '不显示图标', font: '使用字体图标', image: '使用图片' };
const CATEGORY_VIEW_MODES = { direct: '直接查看', password: '密码查看' };
// 内置分类的展示编号（与分类管理列表 ID 列一致）与创建日期
const DEFAULT_CATEGORY_META = {
  common: { code: 1, createdAt: '2025-12-25' },
  ai: { code: 10, createdAt: '2026-07-03' },
  research: { code: 2, createdAt: '2025-12-25' },
  learning: { code: 3, createdAt: '2025-12-25' },
  coding: { code: 6, createdAt: '2025-12-25' },
  campus: { code: 4, createdAt: '2025-12-25' },
  design: { code: 5, createdAt: '2025-12-25' },
  cloud: { code: 7, createdAt: '2025-12-25' },
  jobs: { code: 9, createdAt: '2026-04-17' },
  media: { code: 8, createdAt: '2025-12-25' },
};
const UPDATE_REPO_URL = 'https://github.com/itongxue/iNewTab';
const GITHUB_RELEASES_LATEST_URL = `${UPDATE_REPO_URL}/releases/latest`;
const GITHUB_UPDATE_TIMEOUT_MS = 5000;
const GITHUB_RELEASES_TIMEOUT_MS = 4000;
const GITHUB_RELEASES_API_URL = 'https://api.github.com/repos/itongxue/iNewTab/releases?per_page=20';
const GITHUB_ARCHIVE_URL = `${UPDATE_REPO_URL}/archive/refs/heads/main.zip`;
const LANZOU_FOLDER_URL = 'https://jjian.lanzouq.com/b0kpntfve';
const LANZOU_FOLDER_PWD = '94ws';
const LANZOU_REQUEST_TIMEOUT_MS = 12000;
const PAGE_VERSION_FALLBACK = '1.10.20';
const LAYOUT_MODES = {
  auto: '自适应',
  5: '每行5个',
  6: '每行6个',
  7: '每行7个',
  8: '每行8个',
};
// 旧版布局值迁移：2行5列 / 3行5列 统一归入“每行5个”
const LEGACY_LAYOUT_MODES = { '2x5': '5', '3x5': '5' };
const MIN_GRID_COLS = 5;
const MAX_GRID_COLS = 8;
const AUTO_COL_FOOTPRINT = 210; // 自适应布局下每列约需的水平空间（px）
const WALLPAPER_COLLAPSED_LIMIT = 6; // 壁纸一行最多显示数量，超出折叠
const IMAGE_DATA_URL_RE = /^data:image\/(png|jpe?g|webp|gif|svg\+xml|x-icon|vnd\.microsoft\.icon);base64,/i;

// 内置搜索引擎（必应图标字母使用大写 B；DuckDuckGo 已移除）
const ENGINES = {
  bing: {
    name: '必应',
    glyph: 'B',
    icon: 'assets/icons/engines/bing.svg',
    searchUrl: 'https://cn.bing.com/search?q=',
  },
  google: {
    name: 'Google',
    glyph: 'G',
    icon: 'assets/icons/engines/google.svg',
    searchUrl: 'https://www.google.com/search?q=',
  },
  baidu: {
    name: '百度',
    glyph: '百',
    icon: 'assets/icons/engines/baidu.svg',
    searchUrl: 'https://www.baidu.com/s?wd=',
  },
};

const ENGINE_ORDER = ['bing', 'google', 'baidu'];
const MAX_CUSTOM_ENGINES = 20;

// 壁纸预设：「每日必应」固定在最后，紧邻其右侧的「自定义壁纸」项
const BING_WALLPAPER_ID = 'bing';
const BING_WALLPAPER_FALLBACK_FILE = 'assets/wallpapers/galaxy.jpg';
const BING_WALLPAPER_CACHE_KEY = 'inewtab.bingWallpaper.v1';
const BING_GALLERY_CACHE_KEY = 'inewtab.bingGallery.v1';
const BING_GALLERY_SIZE = 16; // 最近 16 天壁纸（每行 4 张，共 4 行）
const BING_GALLERY_FIRST_PAGE = 8; // 必应 HPImageArchive 单次最多返回 8 张
const BING_GALLERY_SECOND_PAGE_IDX = 8; // 第二页从 idx=8 起（与第一页刚好衔接为 16 天，无重叠）
const BING_GALLERY_MKT = 'zh-CN';
// 必应官方 HPImageArchive 接口与图片主机（并行竞速，优先国内 cn.bing.com）
const BING_HPIMAGE_HOSTS = ['https://cn.bing.com', 'https://global.bing.com', 'https://www.bing.com'];
const BING_HOST_CACHE_KEY = 'inewtab.bingHost.v1';
const BING_GALLERY_SUPPLEMENT_URL = 'https://api.bimg.cc/all?page=1&order=desc&limit=20&mkt=zh-CN';
const WALLPAPERS = [
  { id: 'lake', name: '山湖碧水', file: 'assets/wallpapers/lake.jpg' },
  { id: 'highlands', name: '云岭日落', file: 'assets/wallpapers/highlands.jpg' },
  { id: 'coast', name: '海岸晨曦', file: 'assets/wallpapers/coast.jpg' },
  { id: 'valley', name: '绿野山谷', file: 'assets/wallpapers/valley.jpg' },
  { id: BING_WALLPAPER_ID, name: '每日壁纸', file: '' },
];

// 背景与显示：遮罩浓度 / 聚焦后遮罩浓度 / 聚焦后背景模糊（均以数字输入框设置）
const OVERLAY_MAX = 100; // 遮罩浓度上限（%）
const FOCUS_OVERLAY_DEFAULT = 10; // 搜索框聚焦后黑色遮罩浓度（%）
const FOCUS_OVERLAY_MAX = 100;
const FOCUS_BLUR_DEFAULT = 2; // 搜索框聚焦后背景模糊（px）
const FOCUS_BLUR_MAX = 20;
const NAV_ANIM_MIN = 0.1; // 首页导航面板（.grid-area 所在 .nav-body）展开 / 收起动画时长范围（秒）
const NAV_ANIM_MAX = 3;
const NAV_ANIM_DEFAULT = 0.5;
const SEARCH_OFFSET_MIN = -80; // 首页搜索框垂直偏移范围（px，负值上移、正值下移）
const SEARCH_OFFSET_MAX = 300;
const SEARCH_AUTO_COLLAPSE_DEFAULT_SECONDS = 10; // 搜索框为空且页面闲置默认 10 秒后自动折叠
const SEARCH_AUTO_COLLAPSE_MIN_SECONDS = 3; // 最低可设 3 秒
const SEARCH_AUTO_COLLAPSE_MAX_SECONDS = 86400;
const SEARCH_BUTTON_HIDE_DEFAULT_SECONDS = 10; // 搜索框折叠且无内容默认 10 秒后自动隐藏搜索按钮
const SEARCH_BUTTON_HIDE_OPTIONS = [1, 5, 10, 30, 60]; // 可选自动隐藏时间（秒）；关闭由 ui.searchButtonHide 表示
const SEARCH_REVEAL_EXPAND_MS = 160; // 隐藏后按键恢复：先显示搜索按钮，再延迟展开搜索框
const SEARCH_SWALLOW_MS = 1000; // 隐藏搜索按钮前播放的 1 秒关闭特效时长（黑洞 / 飞升）
const SEARCH_HIDE_EFFECT_VALUES = ['off', 'blackhole', 'ascend']; // 搜索按钮关闭特效：关闭 / 黑洞 / 飞升
const SEARCH_HIDE_EFFECT_DEFAULT = 'blackhole';

const DEFAULT_UI = {
  // 默认背景图片：每日壁纸（跟随必应当日壁纸，可在图库中固定某一天）
  wallpaperId: BING_WALLPAPER_ID,
  customWallpaper: null,
  compressWallpaper: false, // 是否压缩上传的本地背景图片；默认关闭（按原图保存）
  searchOffset: 0, // 首页搜索框垂直偏移（px），编辑模式下上下拖动调整
  overlay: 0,
  focusOverlay: FOCUS_OVERLAY_DEFAULT,
  focusBlur: FOCUS_BLUR_DEFAULT,
  layout: 'auto',
  navAnimSec: NAV_ANIM_DEFAULT,
  bingPick: null, // 用户从「每日壁纸」16 天图库中选择的壁纸；null 表示跟随当日最新壁纸
  showClock: true,
  showDate: true,
  engine: 'bing',
  customEngines: [], // 用户添加的搜索引擎 [{ id, name, glyph, icon, searchUrl }]
  removedEngines: [], // 用户删除的内置搜索引擎 id
  engineOverrides: {}, // 内置搜索引擎的修改覆盖 { [id]: { name, icon, searchUrl } }
  engineOrder: [], // 搜索引擎展示 / 首页切换顺序（id 列表，空数组表示默认顺序）
  searchOpenMode: 'newtab', // 搜索框内容打开方式：'newtab' 新标签页（默认）/ 'current' 当前页面
  searchAutoCollapse: false, // 搜索框为空且页面闲置达到设定秒数时是否自动折叠
  searchAutoCollapseSeconds: SEARCH_AUTO_COLLAPSE_DEFAULT_SECONDS, // 自动折叠闲置时间（秒，最低 3 秒）
  searchButtonHide: true, // 搜索框折叠且长时间无内容时是否自动隐藏搜索按钮（默认开启；关闭即选择「关闭」）
  searchButtonHideSeconds: SEARCH_BUTTON_HIDE_DEFAULT_SECONDS, // 折叠后自动隐藏搜索按钮的秒数（默认 10 秒；可选 1 / 5 / 10 / 30 / 60）
  searchHideEffect: SEARCH_HIDE_EFFECT_DEFAULT, // 搜索按钮关闭特效：off 关闭 / blackhole 黑洞（默认）/ ascend 飞升
  searchButtonIcon: '', // 首页搜索按钮自定义 SVG 图标代码；空字符串表示使用默认搜索图标
  customLogo: null,
  // 网站文字颜色（上：iNewTab；下：小艾导航）、Logo 背景色与透明度（100% 为完全透明）
  brandTitleColor: '#ffffff',
  brandSubtitleColor: '#c9d1dc',
  brandBgColor: '#000000',
  brandBgTransparency: 100,
  security: { ...DEFAULT_SECURITY },
};

const TILE_PALETTES = [
  'linear-gradient(145deg, #5c9bff, #2563eb)',
  'linear-gradient(145deg, #3fd8c6, #0b9f96)',
  'linear-gradient(145deg, #ff8a7a, #ef4b5f)',
  'linear-gradient(145deg, #ffbd4a, #f38a12)',
  'linear-gradient(145deg, #a685ff, #6d4be8)',
  'linear-gradient(145deg, #4fc3f7, #1976d2)',
  'linear-gradient(145deg, #68d391, #22945f)',
  'linear-gradient(145deg, #ff93c8, #de469c)',
  'linear-gradient(145deg, #f6c453, #e39b16)',
  'linear-gradient(145deg, #7c8ba3, #3d4a60)',
  'linear-gradient(145deg, #ff9f68, #ee6a3c)',
  'linear-gradient(145deg, #58c4dd, #2a7fb8)',
];

const TRIGGER_LABELS = {
  auto: '自动',
  manual: '手动',
  install: '首次',
  import: '导入',
  startup: '启动',
};

const TRIGGER_ICONS = {
  auto: 'i-clock',
  manual: 'i-save',
  install: 'i-shield',
  import: 'i-upload',
  startup: 'i-clock',
};

const INTERVAL_LABELS = {
  5: '每 5 分钟',
  15: '每 15 分钟',
  30: '每 30 分钟',
  60: '每 1 小时',
  180: '每 3 小时',
  720: '每 12 小时',
  1440: '每天',
};

const SVG_NS = 'http://www.w3.org/2000/svg';

// 首页搜索按钮默认图标（放大镜；用户未自定义时使用，颜色跟随按钮文字 currentColor）
const DEFAULT_SEARCH_SUBMIT_ICON =
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1024 1024"><path fill="currentColor" d="M263.552 263.552a317.056 317.056 0 0 1 478.165333 414.08l98.346667 98.389333a45.312 45.312 0 0 1-64.042667 64.042667l-98.389333-98.346667A317.141333 317.141333 0 0 1 263.552 263.552z m64.042667 64.042667a226.474667 226.474667 0 1 0 320.298666 320.298666 226.474667 226.474667 0 0 0-320.298666-320.298666z"/><path fill="currentColor" d="M359.637333 359.637333A45.312 45.312 0 0 1 423.68 423.68c-35.413333 35.413333-35.413333 92.757333 0 128.128a45.312 45.312 0 0 1-64.042667 64.042667 181.205333 181.205333 0 0 1 0-256.213334z"/></svg>';

/* -------------------------------- 运行时状态 ------------------------------- */

let ui = { ...DEFAULT_UI, security: { ...DEFAULT_SECURITY } };
let currentCategory = -1; // -1 表示尚未选择分类：默认不高亮任何分类，首次滚轮向下/点击后才高亮
let currentPage = 0;
let navBodyOpen = false;
let navBodyAnimation = null;
const NAV_BODY_EASE = 'cubic-bezier(0.25, 0.46, 0.45, 0.94)'; // 先快后慢
/** 磁贴面板弹出 / 收起动画时长（毫秒），由外观设置-页面布局的动画时长控制，默认 0.5 秒 */
function navAnimMs() {
  return Math.round(clamp(Number(ui.navAnimSec) || NAV_ANIM_DEFAULT, NAV_ANIM_MIN, NAV_ANIM_MAX) * 1000);
}
let appliedLayoutKey = '';
let shownWallpaperLayer = '';
let wallpapersExpanded = false;
let bingActiveHost = BING_HPIMAGE_HOSTS[0]; // 当前可用的必应主机（接口与图片共用）
let bingWallpaperState = null; // { date, url, title, copyright }
let bingGalleryCache = null; // { date: 'YYYYMMDD', items: [...] }
let bingGalleryFetchPromise = null;
let bingGalleryLoading = false;
let bingGalleryError = '';
let bingGalleryRequestSeq = 0;
let bingGalleryReturnFocus = null;
let customWallReturnFocus = null;
let clockTimer = null;
let persistUiTimer = null;
let toastTimer = null;
let searchFocusActive = false;
let searchCollapsed = false; // 搜索框是否已折叠为仅显示搜索图标
let searchCollapsedAt = 0; // 搜索框最近一次折叠的时间戳（用于计算折叠后多久隐藏搜索按钮）
let searchButtonHidden = false; // 搜索按钮是否已在折叠后被自动隐藏（按任意键恢复）
let searchRevealExpandTimer = 0; // 恢复时「先显示按钮、再展开搜索框」的延迟计时
let searchSwallowTimer = 0; // 黑洞旋转回收特效计时（1 秒后真正隐藏搜索按钮）
let searchIconCommitTimer = 0;
let lastSearchActivityAt = Date.now(); // 最近一次页面交互时间（用于 30 秒闲置自动折叠）
let searchAutoCollapseTimer = 0;
let lockView = 'login';

// 导航自定义数据（删除内置站点、修改或新增站点）与运行态
let navStore = { version: 1, removed: [], overrides: {}, custom: [], order: {}, categories: { removed: [], overrides: {}, custom: [] } };
let categoryList = []; // 全部分类（含禁用），供分类管理 / 网站管理 / 站点编辑使用
let navCategories = []; // 首页可见分类（启用且父分类启用）
let navAdminQuery = '';
let navAdminCategory = 'all';
let navAdminPage = 1;
let editMode = false;
let tileDragState = null;
let tableDragState = null;
let suppressGridClick = false;
let editorLinkId = null;
let editorIcon = '';
let editorFetchSeq = 0;
let editorFetchAbort = null;
let editorDefaultIcon = '';
let editorSaving = false;
let settingsUnlocked = false;
let pendingDrawerTab = 'nav';
let pendingDrawerScrollTo = '';
let pwdUiMode = 'disabled';
let rightHoldTimer = 0;
let rightHoldStart = null;
let rightHoldFired = false;

// 分类管理 / 检查更新 / 弹窗运行态
let catAdminQuery = '';
let catAdminStatus = 'all';
let catAdminPage = 1;
let catAdminPageSize = 20;
let catSelected = new Set();
let catEditorId = null;
let catEditorIconMode = 'none';
let catEditorViewMode = 'direct';
let catEditorReturnFocus = null;
let catEditorSaving = false;
let catSortOrder = [];
let catMoveSourceIds = [];
let catUnlockPending = null;
let catUnlockedIds = new Set();
let updateChecking = false;
let easterClicks = [];

let suggestions = [];
let activeSuggestIndex = -1;
let engineMenuOpen = false;
let engineEditorId = '';
let engineEditorReturnFocus = null;
let engineDragState = null;
let engineDragSuppressClick = false;

let drawerOpen = false;
let activeDrawerTab = 'nav';
let focusBeforeDrawer = null;

let backupState = null;
let backupConnectionError = null;
let backupLocked = false;
let importConfirmTimer = null;
let pendingImport = null;
let importConfirmReturnFocus = null;
// 首页编辑模式删除网站确认：首次需确认，确认后 5 分钟内再次删除无需确认
let navDeleteConfirmOpen = false;
let pendingNavDelete = null;
let navDeleteConfirmFallbackAt = 0;
let refreshInFlight = null;
let backupRefreshTimer = null;
let serverOffset = 0;
let countdownTimer = null;

/* --------------------------------- DOM 引用 -------------------------------- */

const $ = (id) => document.getElementById(id);

const els = {
  body: document.body,
  bgLayerA: $('bgLayerA'),
  bgLayerB: $('bgLayerB'),
  clockWidget: $('clockWidget'),
  clockTime: $('clockTime'),
  clockDate: $('clockDate'),
  clockPeriodPre: $('clockPeriodPre'),
  clockHour: $('clockHour'),
  clockColon1: $('clockColon1'),
  clockMinute: $('clockMinute'),
  clockColon2: $('clockColon2'),
  clockSecond: $('clockSecond'),
  clockPeriodPost: $('clockPeriodPost'),
  clockTimerDot: $('clockTimerDot'),
  faviconLink: $('faviconLink'),
  clockView: $('clockView'),
  clockViewInner: $('clockViewInner'),
  clockBackBtn: $('clockBackBtn'),
  calendarBackBtn: $('calendarBackBtn'),
  clockSettingsBtn: $('clockSettingsBtn'),
  calendarSettingsBtn: $('calendarSettingsBtn'),
  clockStage: $('clockStage'),
  timerClock: $('timerClock'),
  timerDigital: $('timerDigital'),
  timerHoursNum: $('timerHoursNum'),
  timerMinutesNum: $('timerMinutesNum'),
  timerSecondsNum: $('timerSecondsNum'),
  timerMsNum: $('timerMsNum'),
  timerUpBtn: $('timerUpBtn'),
  timerDownBtn: $('timerDownBtn'),
  timerPresetSelect: $('timerPresetSelect'),
  timerHoursInput: $('timerHoursInput'),
  timerMinutesInput: $('timerMinutesInput'),
  timerSecondsInput: $('timerSecondsInput'),
  timerStartBtn: $('timerStartBtn'),
  timerStartLabel: $('timerStartLabel'),
  timerLapBtn: $('timerLapBtn'),
  timerResetBtn: $('timerResetBtn'),
  timerResetLabel: $('timerResetLabel'),
  timerResetRingPath: $('timerResetRingPath'),
  timerStatus: $('timerStatus'),
  timerLapPanel: $('timerLapPanel'),
  timerLapTotal: $('timerLapTotal'),
  timerLapAvg: $('timerLapAvg'),
  timerLapList: $('timerLapList'),
  timerLapMoreBtn: $('timerLapMoreBtn'),
  timerLapModal: $('timerLapModal'),
  timerLapBackdrop: $('timerLapBackdrop'),
  timerLapModalClose: $('timerLapModalClose'),
  timerLapExportBtn: $('timerLapExportBtn'),
  timerLapModalTotal: $('timerLapModalTotal'),
  timerLapModalAvg: $('timerLapModalAvg'),
  timerLapModalCount: $('timerLapModalCount'),
  timerLapModalList: $('timerLapModalList'),
  analogHourHand: $('analogHourHand'),
  analogMinuteHand: $('analogMinuteHand'),
  analogSecondHand: $('analogSecondHand'),
  analogTicks: $('analogTicks'),
  clockViewDate: $('clockViewDate'),
  clockStyleTabs: Array.from(document.querySelectorAll('.clock-style-tab')),
  clockStyleQuickBtn: $('clockStyleQuickBtn'),
  calendarView: $('calendarView'),
  calendarScene: $('calendarScene'),
  calendarPaper: $('calendarPaper'),
  calendarRings: $('calendarRings'),
  calendarMonthBig: $('calendarMonthBig'),
  calendarMonthLabel: $('calendarMonthLabel'),
  calendarWeekdays: $('calendarWeekdays'),
  calendarGrid: $('calendarGrid'),
  calendarTodayBtn: $('calendarTodayBtn'),
  calendarPrevBtn: $('calendarPrevBtn'),
  calendarNextBtn: $('calendarNextBtn'),
  calendarCountdown: $('calendarCountdown'),
  calendarCountdownMain: $('calendarCountdownMain'),
  calendarCountdownSub: $('calendarCountdownSub'),
  countdownModal: $('countdownModal'),
  countdownModalTitle: $('countdownModalTitle'),
  countdownForm: $('countdownForm'),
  countdownNameLabel: $('countdownNameLabel'),
  countdownNameInput: $('countdownNameInput'),
  countdownDateLabel: $('countdownDateLabel'),
  countdownDateInput: $('countdownDateInput'),
  countdownPreview: $('countdownPreview'),
  countdownListWrap: $('countdownListWrap'),
  countdownListTitle: $('countdownListTitle'),
  countdownResetBtn: $('countdownResetBtn'),
  countdownList: $('countdownList'),
  countdownEditCancel: $('countdownEditCancel'),
  countdownCancel: $('countdownCancel'),
  countdownConfirm: $('countdownConfirm'),
  reminderModal: $('reminderModal'),
  reminderModalTitle: $('reminderModalTitle'),
  reminderForm: $('reminderForm'),
  reminderTitleLabel: $('reminderTitleLabel'),
  reminderTitleInput: $('reminderTitleInput'),
  reminderDateLabel: $('reminderDateLabel'),
  reminderDateInput: $('reminderDateInput'),
  reminderTimeLabel: $('reminderTimeLabel'),
  reminderTimeInput: $('reminderTimeInput'),
  reminderAlarmLabel: $('reminderAlarmLabel'),
  reminderAlarmToggle: $('reminderAlarmToggle'),
  reminderRepeatLabel: $('reminderRepeatLabel'),
  reminderRepeatSelect: $('reminderRepeatSelect'),
  reminderCustomRow: $('reminderCustomRow'),
  reminderCustomLabel: $('reminderCustomLabel'),
  reminderCustomEveryPrefix: $('reminderCustomEveryPrefix'),
  reminderCustomEvery: $('reminderCustomEvery'),
  reminderCustomEverySuffix: $('reminderCustomEverySuffix'),
  reminderCustomUnit: $('reminderCustomUnit'),
  reminderPreview: $('reminderPreview'),
  reminderListWrap: $('reminderListWrap'),
  reminderListTitle: $('reminderListTitle'),
  reminderList: $('reminderList'),
  reminderEditCancel: $('reminderEditCancel'),
  reminderDelete: $('reminderDelete'),
  reminderCancel: $('reminderCancel'),
  reminderSave: $('reminderSave'),
  reminderAlert: $('reminderAlert'),
  reminderAlertKicker: $('reminderAlertKicker'),
  reminderAlertTitle: $('reminderAlertTitle'),
  reminderAlertTime: $('reminderAlertTime'),
  reminderAlertDismiss: $('reminderAlertDismiss'),
  timerAlert: $('timerAlert'),
  timerAlertDismiss: $('timerAlertDismiss'),
  timerAlertSoundEnd: $('timerAlertSoundEnd'),
  calendarJumpBtn: $('calendarJumpBtn'),
  calendarJumpModal: $('calendarJumpModal'),
  calendarJumpTitle: $('calendarJumpTitle'),
  calendarJumpTabSolar: $('calendarJumpTabSolar'),
  calendarJumpTabLunar: $('calendarJumpTabLunar'),
  calendarJumpSolarPane: $('calendarJumpSolarPane'),
  calendarJumpLunarPane: $('calendarJumpLunarPane'),
  calendarJumpInput: $('calendarJumpInput'),
  calendarJumpLunarYear: $('calendarJumpLunarYear'),
  calendarJumpLunarMonth: $('calendarJumpLunarMonth'),
  calendarJumpLunarDay: $('calendarJumpLunarDay'),
  calendarJumpPreview: $('calendarJumpPreview'),
  calendarJumpCancel: $('calendarJumpCancel'),
  calendarJumpConfirm: $('calendarJumpConfirm'),
  openDrawer: $('openDrawer'),
  brandLogoBtn: $('brandLogoBtn'),
  brandLogo: $('brandLogo'),
  brandTextTitle: document.querySelector('.brand-text strong'),
  brandTextSubtitle: document.querySelector('.brand-text span'),
  drawer: $('drawer'),
  drawerBackdrop: $('drawerBackdrop'),
  drawerBody: $('drawerBody'),
  drawerTabs: Array.from(document.querySelectorAll('.admin-nav-item')),
  panelNav: $('panelNav'),
  panelCategories: $('panelCategories'),
  panelUpdate: $('panelUpdate'),
  panelBackup: $('panelBackup'),
  panelAppearance: $('panelAppearance'),
  panelSiteTools: $('panelSiteTools'),
  stage: $('stage'),
  navBody: $('navBody'),
  categoryTabs: $('categoryTabs'),
  pager: $('pager'),
  searchShell: $('searchShell'),
  focusVeil: $('focusVeil'),
  searchForm: $('searchForm'),
  searchInput: $('searchInput'),
  searchClear: $('searchClear'),
  searchSubmit: $('searchSubmit'),
  engineBtn: $('engineBtn'),
  engineGlyph: $('engineGlyph'),
  engineMenu: $('engineMenu'),
  suggestPanel: $('suggestPanel'),
  siteGrid: $('siteGrid'),
  toast: $('toast'),
  editBanner: $('editBanner'),
  editDoneBtn: $('editDoneBtn'),
  contextMenu: $('contextMenu'),
  // 备份面板
  backupHero: $('backupHero'),
  backupStatusTitle: $('backupStatusTitle'),
  backendStaleAlert: $('backendStaleAlert'),
  backupAlert: $('backupAlert'),
  backupAlertText: $('backupAlertText'),
  statBookmarks: $('statBookmarks'),
  statFolders: $('statFolders'),
  statSize: $('statSize'),
  lastSavedText: $('lastSavedText'),
  nextSavedText: $('nextSavedText'),
  saveNowBtn: $('saveNowBtn'),
  exportBtn: $('exportBtn'),
  importBtn: $('importBtn'),
  intervalSelect: $('intervalSelect'),
  historyCount: $('historyCount'),
  historyList: $('historyList'),
  exportFormat: $('exportFormat'),
  importFile: $('importFile'),
  importConfirmBackdrop: $('importConfirmBackdrop'),
  importConfirm: $('importConfirm'),
  importConfirmClose: $('importConfirmClose'),
  importCancelBtn: $('importCancelBtn'),
  importConfirmBtn: $('importConfirmBtn'),
  importFileName: $('importFileName'),
  importFileFormat: $('importFileFormat'),
  importBookmarkCount: $('importBookmarkCount'),
  importFolderCount: $('importFolderCount'),
  importConfirmError: $('importConfirmError'),
  navDeleteConfirmBackdrop: $('navDeleteConfirmBackdrop'),
  navDeleteConfirm: $('navDeleteConfirm'),
  navDeleteConfirmClose: $('navDeleteConfirmClose'),
  navDeleteConfirmText: $('navDeleteConfirmText'),
  navDeleteCancelBtn: $('navDeleteCancelBtn'),
  navDeleteConfirmBtn: $('navDeleteConfirmBtn'),
  // 外观面板
  wallpaperGrid: $('wallpaperGrid'),
  wallpaperToggleBtn: $('wallpaperToggleBtn'),
  customWallCurrent: $('customWallCurrent'),
  customWallLabel: $('customWallLabel'),
  customWallStatus: $('customWallStatus'),
  uploadWallBtn: $('uploadWallBtn'),
  wallpaperUrlInput: $('wallpaperUrlInput'),
  wallpaperUrlApplyBtn: $('wallpaperUrlApplyBtn'),
  customWallBackdrop: $('customWallBackdrop'),
  customWallModal: $('customWallModal'),
  customWallClose: $('customWallClose'),
  compressWallpaperToggle: $('compressWallpaperToggle'),
  customWallHint: $('customWallHint'),
  bingGalleryBackdrop: $('bingGalleryBackdrop'),
  bingGalleryModal: $('bingGalleryModal'),
  bingGalleryClose: $('bingGalleryClose'),
  bingGalleryRefreshBtn: $('bingGalleryRefreshBtn'),
  bingGalleryStatus: $('bingGalleryStatus'),
  bingGalleryGrid: $('bingGalleryGrid'),
  bingGalleryPinned: $('bingGalleryPinned'),
  bingGalleryPinnedCard: $('bingGalleryPinnedCard'),
  bingGalleryError: $('bingGalleryError'),
  bingGalleryErrorText: $('bingGalleryErrorText'),
  bingGalleryRetryBtn: $('bingGalleryRetryBtn'),
  replaceWallBtn: $('replaceWallBtn'),
  removeWallBtn: $('removeWallBtn'),
  wallpaperFile: $('wallpaperFile'),
  overlayInput: $('overlayInput'),
  focusOverlayInput: $('focusOverlayInput'),
  focusBlurInput: $('focusBlurInput'),
  layoutSelect: $('layoutSelect'),
  navAnimInput: $('navAnimInput'),
  bgPreview: $('bgPreview'),
  bgPreviewImage: $('bgPreviewImage'),
  bgPreviewGlyph: $('bgPreviewGlyph'),
  homeClockVisibleToggle: $('homeClockVisibleToggle'),
  homeClockCard: $('homeClockCard'),
  homeDateVisibleToggle: $('homeDateVisibleToggle'),
  homeClockSizeInput: $('homeClockSizeInput'),
  homeClockSizeError: $('homeClockSizeError'),
  homeClockStyleSelect: $('homeClockStyleSelect'),
  homeClockEffectSelect: $('homeClockEffectSelect'),
  homeClockDefaultViewSelect: $('homeClockDefaultViewSelect'),
  timerSoundSelect: $('timerSoundSelect'),
  timerKeyStartBtn: $('timerKeyStartBtn'),
  timerKeyLapBtn: $('timerKeyLapBtn'),
  timerKeyEndBtn: $('timerKeyEndBtn'),
  timerKeyResetBtn: $('timerKeyResetBtn'),
  homeDateSizeInput: $('homeDateSizeInput'),
  homeDateSizeError: $('homeDateSizeError'),
  homeDateStyleSelect: $('homeDateStyleSelect'),
  homeDateEffectSelect: $('homeDateEffectSelect'),
  homeQuoteVisibleToggle: $('homeQuoteVisibleToggle'),
  homeQuoteSizeInput: $('homeQuoteSizeInput'),
  homeQuoteSizeError: $('homeQuoteSizeError'),
  homeQuoteColorInput: $('homeQuoteColorInput'),
  homeQuoteColorValue: $('homeQuoteColorValue'),
  homeQuoteBgToggle: $('homeQuoteBgToggle'),
  homeQuoteBgInput: $('homeQuoteBgInput'),
  homeQuoteBgValue: $('homeQuoteBgValue'),
  homeQuoteBgField: $('homeQuoteBgField'),
  homeQuoteBorderToggle: $('homeQuoteBorderToggle'),
  homeQuoteBorderInput: $('homeQuoteBorderInput'),
  homeQuoteBorderValue: $('homeQuoteBorderValue'),
  homeQuoteBorderField: $('homeQuoteBorderField'),
  homeQuoteBorderWidthSelect: $('homeQuoteBorderWidthSelect'),
  homeQuoteShadowSelect: $('homeQuoteShadowSelect'),
  homeQuoteApiToggle: $('homeQuoteApiToggle'),
  homeQuoteApiInput: $('homeQuoteApiInput'),
  homeQuoteApiTestBtn: $('homeQuoteApiTestBtn'),
  homeQuoteApiStatus: $('homeQuoteApiStatus'),
  quoteApiSourceText: $('quoteApiSourceText'),
  homeQuoteLinesSelect: $('homeQuoteLinesSelect'),
  homeQuoteLengthSelect: $('homeQuoteLengthSelect'),
  homeQuoteWrapSelect: $('homeQuoteWrapSelect'),
  quoteWrapCustomRow: $('quoteWrapCustomRow'),
  homeQuoteWrapOpenInput: $('homeQuoteWrapOpenInput'),
  homeQuoteWrapCloseInput: $('homeQuoteWrapCloseInput'),
  homeQuoteModeSelect: $('homeQuoteModeSelect'),
  quoteCustomInput: $('quoteCustomInput'),
  quoteContentHint: $('quoteContentHint'),
  quoteCountText: $('quoteCountText'),
  quoteManageError: $('quoteManageError'),
  quoteSaveBtn: $('quoteSaveBtn'),
  quoteImportBtn: $('quoteImportBtn'),
  quoteImportFile: $('quoteImportFile'),
  quoteResetBtn: $('quoteResetBtn'),
  quoteNextBtn: $('quoteNextBtn'),
  quoteAnchor: $('quoteAnchor'),
  quoteWidget: $('quoteWidget'),
  quoteText: $('quoteText'),
  quoteOpenMark: $('quoteOpenMark'),
  quoteCloseMark: $('quoteCloseMark'),
  quoteCopyTip: $('quoteCopyTip'),
  quoteWidgetPreview: $('quoteWidgetPreview'),
  quotePreviewText: $('quotePreviewText'),
  quotePreviewOpenMark: $('quotePreviewOpenMark'),
  quotePreviewCloseMark: $('quotePreviewCloseMark'),
  engineManageList: $('engineManageList'),
  searchOpenModeSelect: $('searchOpenModeSelect'),
  searchAutoCollapseToggle: $('searchAutoCollapseToggle'),
  searchAutoCollapseTimeBox: $('searchAutoCollapseTimeBox'),
  searchAutoCollapseSecondsInput: $('searchAutoCollapseSecondsInput'),
  searchButtonHideSelect: $('searchButtonHideSelect'),
  searchHideEffectSelect: $('searchHideEffectSelect'),
  searchButtonIconInput: $('searchButtonIconInput'),
  searchButtonIconHint: $('searchButtonIconHint'),
  engineAddBtn: $('engineAddBtn'),
  engineEditBackdrop: $('engineEditBackdrop'),
  engineEditModal: $('engineEditModal'),
  engineEditTitle: $('engineEditTitle'),
  engineEditClose: $('engineEditClose'),
  engineEditForm: $('engineEditForm'),
  engineEditName: $('engineEditName'),
  engineEditUrl: $('engineEditUrl'),
  engineEditIcon: $('engineEditIcon'),
  engineEditPreview: $('engineEditPreview'),
  engineEditError: $('engineEditError'),
  engineEditCancel: $('engineEditCancel'),
  engineEditSubmit: $('engineEditSubmit'),
  resetAppearanceBtn: $('resetAppearanceBtn'),
  startupToggle: $('startupToggle'),
  openHomeSettingsBtn: $('openHomeSettingsBtn'),
  panelSecurity: $('panelSecurity'),
  logoSection: $('logoSection'),
  backgroundSection: $('backgroundSection'),
  logoPreview: $('logoPreview'),
  logoUploadBtn: $('logoUploadBtn'),
  logoFile: $('logoFile'),
  logoResetBtn: $('logoResetBtn'),
  logoUrlInput: $('logoUrlInput'),
  logoUrlApplyBtn: $('logoUrlApplyBtn'),
  brandTitleColorInput: $('brandTitleColorInput'),
  brandTitleColorValue: $('brandTitleColorValue'),
  brandSubtitleColorInput: $('brandSubtitleColorInput'),
  brandSubtitleColorValue: $('brandSubtitleColorValue'),
  brandBgColorInput: $('brandBgColorInput'),
  brandBgColorValue: $('brandBgColorValue'),
  brandBgTransparencyRange: $('brandBgTransparencyRange'),
  brandBgTransparencyValue: $('brandBgTransparencyValue'),
  adminBrandLogo: $('adminBrandLogo'),
  adminCrumbTitle: $('adminCrumbTitle'),
  adminHomeBtn: $('adminHomeBtn'),
  adminLock: $('adminLock'),
  lockForm: $('lockForm'),
  lockPassword: $('lockPassword'),
  lockError: $('lockError'),
  lockCancelBtn: $('lockCancelBtn'),
  lockSubmitBtn: $('lockSubmitBtn'),
  lockForgotBtn: $('lockForgotBtn'),
  recoveryAnswerForm: $('recoveryAnswerForm'),
  recoveryQuestionText: $('recoveryQuestionText'),
  recoveryAnswerLockInput: $('recoveryAnswerLockInput'),
  recoveryAnswerError: $('recoveryAnswerError'),
  recoveryAnswerBackBtn: $('recoveryAnswerBackBtn'),
  recoveryAnswerSubmitBtn: $('recoveryAnswerSubmitBtn'),
  recoveryResetForm: $('recoveryResetForm'),
  recoveryNewPwd: $('recoveryNewPwd'),
  recoveryConfirmPwd: $('recoveryConfirmPwd'),
  recoveryResetError: $('recoveryResetError'),
  recoveryResetBackBtn: $('recoveryResetBackBtn'),
  recoveryResetSubmitBtn: $('recoveryResetSubmitBtn'),
  lockNowBtn: $('lockNowBtn'),
  navAddBtn: $('navAddBtn'),
  navSearchInput: $('navSearchInput'),
  navSearchBtn: $('navSearchBtn'),
  navCategoryFilter: $('navCategoryFilter'),
  navRefreshBtn: $('navRefreshBtn'),
  navResetBtn: $('navResetBtn'),
  navTableBody: $('navTableBody'),
  navTotalText: $('navTotalText'),
  navDeletedNote: $('navDeletedNote'),
  navPrevPage: $('navPrevPage'),
  navNextPage: $('navNextPage'),
  navPageInfo: $('navPageInfo'),
  pwdToggle: $('pwdToggle'),
  pwdStatusDesc: $('pwdStatusDesc'),
  pwdForm: $('pwdForm'),
  pwdCurrentRow: $('pwdCurrentRow'),
  pwdCurrentInput: $('pwdCurrentInput'),
  pwdNewRow: $('pwdNewRow'),
  pwdNewInput: $('pwdNewInput'),
  pwdConfirmRow: $('pwdConfirmRow'),
  pwdConfirmInput: $('pwdConfirmInput'),
  pwdError: $('pwdError'),
  recoveryQuestionInput: $('recoveryQuestionInput'),
  recoveryAnswerInput: $('recoveryAnswerInput'),
  recoveryError: $('recoveryError'),
  recoverySaveBtn: $('recoverySaveBtn'),
  recoveryClearBtn: $('recoveryClearBtn'),
  recoveryStatus: $('recoveryStatus'),
  pwdSaveBtn: $('pwdSaveBtn'),
  pwdCancelBtn: $('pwdCancelBtn'),
  pwdDisableBtn: $('pwdDisableBtn'),
  linkEditor: $('linkEditor'),
  linkEditorBackdrop: $('linkEditorBackdrop'),
  linkEditorForm: $('linkEditorForm'),
  linkEditorTitle: $('linkEditorTitle'),
  linkEditorClose: $('linkEditorClose'),
  linkEditorError: $('linkEditorError'),
  linkIconPreview: $('linkIconPreview'),
  linkIconFallback: $('linkIconFallback'),
  linkIconUploadBtn: $('linkIconUploadBtn'),
  linkIconFile: $('linkIconFile'),
  linkIconResetBtn: $('linkIconResetBtn'),
  linkIconUrlInput: $('linkIconUrlInput'),
  linkIconUrlApplyBtn: $('linkIconUrlApplyBtn'),
  linkNameInput: $('linkNameInput'),
  linkCategorySelect: $('linkCategorySelect'),
  linkUrlInput: $('linkUrlInput'),
  linkDescInput: $('linkDescInput'),
  linkDeleteBtn: $('linkDeleteBtn'),
  linkAutoFetchBtn: $('linkAutoFetchBtn'),
  linkAutoFetchLabel: $('linkAutoFetchLabel'),
  linkCancelBtn: $('linkCancelBtn'),
  linkSaveBtn: $('linkSaveBtn'),
  // 分类管理
  catCreateBtn: $('catCreateBtn'),
  catSearchInput: $('catSearchInput'),
  catSearchBtn: $('catSearchBtn'),
  catStatusFilter: $('catStatusFilter'),
  catRefreshBtn: $('catRefreshBtn'),
  catBatchMoveBtn: $('catBatchMoveBtn'),
  catSortBtn: $('catSortBtn'),
  catBatchEnableBtn: $('catBatchEnableBtn'),
  catBatchDisableBtn: $('catBatchDisableBtn'),
  catBatchRemoveBtn: $('catBatchRemoveBtn'),
  catCheckAll: $('catCheckAll'),
  catTableBody: $('catTableBody'),
  catTotalText: $('catTotalText'),
  catSelectedNote: $('catSelectedNote'),
  catResetBtn: $('catResetBtn'),
  catPrevPage: $('catPrevPage'),
  catNextPage: $('catNextPage'),
  catPageNums: $('catPageNums'),
  catPageSize: $('catPageSize'),
  catEditor: $('catEditor'),
  catEditorBackdrop: $('catEditorBackdrop'),
  catEditorForm: $('catEditorForm'),
  catEditorTitle: $('catEditorTitle'),
  catEditorClose: $('catEditorClose'),
  catEditorError: $('catEditorError'),
  catParentSelect: $('catParentSelect'),
  catNameInput: $('catNameInput'),
  catIconModeGroup: $('catIconModeGroup'),
  catIconFontRow: $('catIconFontRow'),
  catIconFontInput: $('catIconFontInput'),
  catIconImageRow: $('catIconImageRow'),
  catIconImageInput: $('catIconImageInput'),
  catLoginVisibleToggle: $('catLoginVisibleToggle'),
  catViewModeGroup: $('catViewModeGroup'),
  catViewModeHint: $('catViewModeHint'),
  catWeightInput: $('catWeightInput'),
  catEnabledToggle: $('catEnabledToggle'),
  catSaveBtn: $('catSaveBtn'),
  catSortModal: $('catSortModal'),
  catSortBackdrop: $('catSortBackdrop'),
  catSortList: $('catSortList'),
  catSortClose: $('catSortClose'),
  catSortCancelBtn: $('catSortCancelBtn'),
  catSortSaveBtn: $('catSortSaveBtn'),
  catMoveModal: $('catMoveModal'),
  catMoveBackdrop: $('catMoveBackdrop'),
  catMoveForm: $('catMoveForm'),
  catMoveSummary: $('catMoveSummary'),
  catMoveTarget: $('catMoveTarget'),
  catMoveClose: $('catMoveClose'),
  catMoveCancelBtn: $('catMoveCancelBtn'),
  catMoveConfirmBtn: $('catMoveConfirmBtn'),
  catUnlockModal: $('catUnlockModal'),
  catUnlockBackdrop: $('catUnlockBackdrop'),
  catUnlockForm: $('catUnlockForm'),
  catUnlockTitle: $('catUnlockTitle'),
  catUnlockDesc: $('catUnlockDesc'),
  catUnlockInput: $('catUnlockInput'),
  catUnlockError: $('catUnlockError'),
  catUnlockClose: $('catUnlockClose'),
  catUnlockCancelBtn: $('catUnlockCancelBtn'),
  catUnlockSubmitBtn: $('catUnlockSubmitBtn'),
  // 检查更新 / 帮助 / 协议 / 彩蛋
  updateVersionText: $('updateVersionText'),
  updateResult: $('updateResult'),
  checkUpdateBtn: $('checkUpdateBtn'),
  updateCheckLabel: $('updateCheckLabel'),
  viewHelpBtn: $('viewHelpBtn'),
  linkBilibili: $('linkBilibili'),
  linkGithub: $('linkGithub'),
  linkMit: $('linkMit'),
  updateCopyright: $('updateCopyright'),
  helpModal: $('helpModal'),
  helpBackdrop: $('helpBackdrop'),
  helpCloseBtn: $('helpCloseBtn'),
  helpDoneBtn: $('helpDoneBtn'),
  mitModal: $('mitModal'),
  mitBackdrop: $('mitBackdrop'),
  mitCloseBtn: $('mitCloseBtn'),
  mitDoneBtn: $('mitDoneBtn'),
  easterEgg: $('easterEgg'),
  easterCloseBtn: $('easterCloseBtn'),
};

/* --------------------------------- 工具函数 -------------------------------- */

function pad2(value) {
  return String(value).padStart(2, '0');
}

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

function makeEl(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined && text !== null) node.textContent = text;
  return node;
}

function svgIcon(id, className = 'ico') {
  const svg = document.createElementNS(SVG_NS, 'svg');
  svg.setAttribute('class', className);
  svg.setAttribute('aria-hidden', 'true');
  const use = document.createElementNS(SVG_NS, 'use');
  use.setAttribute('href', `#${id}`);
  svg.appendChild(use);
  return svg;
}

function hashString(text) {
  let hash = 0x811c9dc5;
  for (let i = 0; i < text.length; i += 1) {
    hash ^= text.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return hash >>> 0;
}

function paletteFor(key) {
  return TILE_PALETTES[hashString(key) % TILE_PALETTES.length];
}

function initialFor(name) {
  const chars = Array.from(String(name || '').trim());
  return chars.length ? chars[0].toUpperCase() : '·';
}

function safeDomain(url) {
  try {
    return new URL(url).hostname.replace(/^www\./i, '');
  } catch (_) {
    return url;
  }
}

function assetUrl(relativePath) {
  if (!relativePath) return '';
  // 自定义上传（data:）或远程（https?:）图标/Logo 直接使用原始地址
  if (/^(data:|https?:|blob:)/i.test(relativePath)) return relativePath;
  if (globalThis.chrome && chrome.runtime && typeof chrome.runtime.getURL === 'function') {
    return chrome.runtime.getURL(relativePath);
  }
  return relativePath;
}

function reducedMotion() {
  return window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

function formatClockTime(timestamp) {
  const date = new Date(timestamp);
  return `${pad2(date.getHours())}:${pad2(date.getMinutes())}`;
}

function formatFull(timestamp) {
  const date = new Date(timestamp);
  return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())} ${pad2(date.getHours())}:${pad2(date.getMinutes())}:${pad2(date.getSeconds())}`;
}

function dayStart(date) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime();
}

/** 把时间格式化为“今天 14:05 / 昨天 09:30 / 12月18日 20:10”。 */
function formatRelative(timestamp, now = Date.now()) {
  if (!timestamp) return '—';
  const date = new Date(timestamp);
  const current = new Date(now);
  const diffDays = Math.round((dayStart(current) - dayStart(date)) / 86400000);
  const hm = formatClockTime(timestamp);
  if (diffDays === 0) return `今天 ${hm}`;
  if (diffDays === 1) return `昨天 ${hm}`;
  if (date.getFullYear() === current.getFullYear()) return `${date.getMonth() + 1}月${date.getDate()}日 ${hm}`;
  return `${date.getFullYear()}年${date.getMonth() + 1}月${date.getDate()}日 ${hm}`;
}

function formatCountdown(target, now) {
  const delta = target - now;
  if (delta <= 0) return '即将保存';
  const totalSeconds = Math.ceil(delta / 1000);
  if (totalSeconds < 60) return `${totalSeconds} 秒后`;
  const totalMinutes = Math.floor(totalSeconds / 60);
  if (totalMinutes < 60) {
    const seconds = totalSeconds % 60;
    return `${totalMinutes} 分 ${pad2(seconds)} 秒后`;
  }
  const totalHours = Math.floor(totalMinutes / 60);
  if (totalHours < 24) {
    const minutes = totalMinutes % 60;
    return `${totalHours} 小时 ${pad2(minutes)} 分后`;
  }
  const days = Math.floor(totalHours / 24);
  return `${days} 天 ${totalHours % 24} 小时后`;
}

function formatBytes(bytes) {
  const value = Number(bytes) || 0;
  if (value < 1024) return `${value} B`;
  if (value < 1024 * 1024) {
    const kb = value / 1024;
    return `${kb >= 100 ? Math.round(kb) : kb.toFixed(1)} KB`;
  }
  return `${(value / (1024 * 1024)).toFixed(2)} MB`;
}

function currentServerNow() {
  return Date.now() + serverOffset;
}

/** 判断输入是否为可直接访问的网址；是则返回规范化 URL，否则返回 null。 */
function normalizeUrlInput(raw) {
  const text = String(raw || '').trim();
  if (!text || /\s/.test(text)) return null;

  if (/^(https?|ftp):\/\//i.test(text)) {
    try {
      const parsed = new URL(text);
      return parsed.href;
    } catch (_) {
      return null;
    }
  }

  if (/^localhost(:\d{1,5})?(\/.*)?$/i.test(text)) {
    try {
      return new URL(`http://${text}`).href;
    } catch (_) {
      return null;
    }
  }

  if (/^(\d{1,3}\.){3}\d{1,3}(:\d{1,5})?(\/.*)?$/.test(text)) {
    try {
      return new URL(`http://${text}`).href;
    } catch (_) {
      return null;
    }
  }

  // 形如 example.com、docs.example.com/path?q=1 的域名
  const hostPart = text.split(/[/?#]/)[0].split(':')[0];
  if (/^[a-z0-9\u00a1-\uffff-]+(\.[a-z0-9\u00a1-\uffff-]+)+(:\d{1,5})?$/i.test(hostPart)) {
    const tld = hostPart.split('.').pop();
    if (/^[a-z\u00a1-\uffff]{2,}$/i.test(tld)) {
      try {
        return new URL(`https://${text}`).href;
      } catch (_) {
        return null;
      }
    }
  }
  return null;
}

/* ---------------------------------- Toast --------------------------------- */

function toast(message, isError = false) {
  if (!els.toast) return;
  window.clearTimeout(toastTimer);
  els.toast.textContent = message;
  els.toast.classList.toggle('is-error', Boolean(isError));
  els.toast.classList.add('is-visible');
  toastTimer = window.setTimeout(() => {
    els.toast.classList.remove('is-visible');
  }, 1000); // 所有 Toast 提示统一只显示 1 秒
}

/* ------------------------------ 外观设置：存储与渲染 ----------------------------- */

function normalizeImageUrl(raw) {
  if (typeof raw !== 'string') return null;
  const value = raw.trim();
  if (!value) return null;
  if (IMAGE_DATA_URL_RE.test(value) || /^https?:\/\/[^\s]+$/i.test(value)) return value;
  return null;
}

/** 校验自定义壁纸图片链接：仅接受 http(s) 地址，返回规范化后的 href，非法返回空字符串。 */
function normalizeWallpaperUrl(raw) {
  const value = typeof raw === 'string' ? raw.trim() : '';
  if (!value || value.length > 2048) return '';
  try {
    const url = new URL(value);
    if (url.protocol !== 'http:' && url.protocol !== 'https:') return '';
    return url.href;
  } catch (_) {
    return '';
  }
}

function isWallpaperUrl(value) {
  return typeof value === 'string' && /^https?:\/\//i.test(value);
}

/** 把 UTF-8 字符串编码为 base64（支持 SVG 代码里的中文与特殊符号）。 */
function utf8ToBase64(text) {
  const bytes = new TextEncoder().encode(String(text));
  let binary = '';
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    binary += String.fromCharCode.apply(null, bytes.subarray(i, i + chunkSize));
  }
  return btoa(binary);
}

/**
 * 把用户粘贴的 SVG 代码（如 <svg ...>...</svg>）转换为可保存在本机的 data:image/svg+xml;base64 URL。
 * 会校验 XML 结构、移除 script / foreignObject / iframe 等危险节点及 on* 事件属性、javascript: 链接。
 */
function svgCodeToDataUrl(raw) {
  const source = String(raw || '');
  const match = source.match(/<svg\b[\s\S]*?<\/svg\s*>/i);
  if (!match) throw new Error('未找到完整的 <svg>…</svg> 代码');
  const svgText = match[0].trim();
  if (svgText.length > 400000) throw new Error('SVG 代码过长（最多 40 万字符）');
  const doc = new DOMParser().parseFromString(svgText, 'image/svg+xml');
  const root = doc && doc.documentElement;
  if (!root || String(root.nodeName).toLowerCase() !== 'svg' || doc.querySelector('parsererror')) {
    throw new Error('SVG 代码无法解析，请检查标签是否完整');
  }
  root.querySelectorAll('script, foreignObject, iframe, embed, object').forEach((node) => node.remove());
  [root, ...Array.from(root.querySelectorAll('*'))].forEach((node) => {
    Array.from(node.attributes || []).forEach((attr) => {
      const name = attr.name.toLowerCase();
      if (name.startsWith('on')) node.removeAttribute(attr.name);
      else if ((name === 'href' || name === 'xlink:href') && /^\s*javascript:/i.test(attr.value)) node.removeAttribute(attr.name);
    });
  });
  if (!root.getAttribute('xmlns')) root.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
  if (!root.getAttribute('viewBox')) {
    const width = parseFloat(root.getAttribute('width') || '');
    const height = parseFloat(root.getAttribute('height') || '');
    if (Number.isFinite(width) && width > 0 && Number.isFinite(height) && height > 0) {
      root.setAttribute('viewBox', `0 0 ${width} ${height}`);
    }
  }
  const xml = new XMLSerializer().serializeToString(root);
  return `data:image/svg+xml;base64,${utf8ToBase64(xml)}`;
}

function normalizeRecovery(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const question = typeof raw.question === 'string' ? raw.question.trim().slice(0, 80) : '';
  const salt = typeof raw.salt === 'string' && /^[a-f0-9]{16,}$/i.test(raw.salt) ? raw.salt : '';
  const hash = typeof raw.hash === 'string' && /^[a-f0-9]{64}$/i.test(raw.hash) ? raw.hash : '';
  const iterations = Number.isFinite(Number(raw.iterations))
    ? clamp(Math.round(Number(raw.iterations)), 10000, 600000)
    : DEFAULT_SECURITY.iterations;
  if (!question || !salt || !hash) return null;
  return { question, salt, hash, iterations };
}

function cleanEngineText(value, maxLength) {
  return typeof value === 'string' ? value.replace(/\s+/g, ' ').trim().slice(0, maxLength) : '';
}

/**
 * 归一化搜索引擎图标：允许 ico / png / jpg / jpeg / svg 图片地址（http(s) 或扩展内相对路径）
 * 或完整 <svg>…</svg> 代码；按原内容保存并直接使用，绝不转换为 data URL。
 * 返回 '' 表示未设置；返回 null 表示非法输入。
 */
function normalizeEngineIcon(raw) {
  if (typeof raw !== 'string') return null;
  const value = raw.trim();
  if (!value) return '';
  if (value.length > 120000) return null;
  if (/<svg[\s>]/i.test(value)) {
    const match = value.match(/<svg\b[\s\S]*?<\/svg\s*>/i);
    if (!match) return null;
    const svgText = match[0].trim();
    if (svgText.length > 120000) return null;
    try {
      const doc = new DOMParser().parseFromString(svgText, 'image/svg+xml');
      const root = doc && doc.documentElement;
      if (!root || String(root.nodeName).toLowerCase() !== 'svg' || doc.querySelector('parsererror')) return null;
    } catch (_) {
      return null;
    }
    return svgText;
  }
  if (/[\s"'<>]/.test(value) || /^data:/i.test(value)) return null;
  if (/^https?:\/\//i.test(value)) {
    try {
      const parsed = new URL(value);
      if (!parsed.hostname) return null;
    } catch (_) {
      return null;
    }
  } else if (!/^(assets\/|\.{0,2}\/)/i.test(value)) {
    return null;
  }
  const pathPart = value.split(/[?#]/)[0];
  if (!/\.(ico|png|jpe?g|svg)$/i.test(pathPart)) return null;
  return value;
}

/** 把 SVG 代码解析为安全的 DOM 节点（移除脚本 / 事件属性），保留原始矢量而非 data URL。 */
function createSanitizedSvgNode(svgText) {
  try {
    const doc = new DOMParser().parseFromString(String(svgText), 'image/svg+xml');
    const root = doc && doc.documentElement;
    if (!root || String(root.nodeName).toLowerCase() !== 'svg' || doc.querySelector('parsererror')) return null;
    root.querySelectorAll('script, foreignObject, iframe, embed, object').forEach((node) => node.remove());
    [root, ...Array.from(root.querySelectorAll('*'))].forEach((node) => {
      Array.from(node.attributes).forEach((attr) => {
        const name = attr.name.toLowerCase();
        const val = String(attr.value || '');
        if (name.startsWith('on')) {
          node.removeAttribute(attr.name);
        } else if ((name === 'href' || name === 'xlink:href') && /^\s*(javascript|data:text\/html)/i.test(val)) {
          node.removeAttribute(attr.name);
        }
      });
    });
    return document.importNode(root, true);
  } catch (_) {
    return null;
  }
}

/** 渲染搜索引擎图标：有 icon 时显示图片 / 内联 SVG，否则回退为字母徽标。 */
function setEngineGlyphContent(node, engine, { fallbackGlyph = '' } = {}) {
  if (!node) return;
  const safeEngine = engine && typeof engine === 'object' ? engine : {};
  if (safeEngine.id) node.dataset.engine = safeEngine.id;
  const glyph = String(safeEngine.glyph || fallbackGlyph || '?');
  const icon = typeof safeEngine.icon === 'string' ? safeEngine.icon.trim() : '';
  const renderFallback = () => {
    node.classList.remove('has-icon');
    node.replaceChildren(document.createTextNode(glyph));
  };
  if (!icon) {
    renderFallback();
    return;
  }
  node.replaceChildren();
  if (/^<svg[\s>]/i.test(icon)) {
    const svg = createSanitizedSvgNode(icon);
    if (!svg) {
      renderFallback();
      return;
    }
    svg.setAttribute('class', 'engine-icon-svg');
    svg.setAttribute('aria-hidden', 'true');
    svg.setAttribute('focusable', 'false');
    node.classList.add('has-icon');
    node.appendChild(svg);
    return;
  }
  const img = document.createElement('img');
  img.className = 'engine-icon-img';
  img.alt = '';
  img.draggable = false;
  img.decoding = 'async';
  img.addEventListener('error', () => {
    if (!img.parentNode) return;
    node.classList.remove('has-icon');
    node.replaceChildren(document.createTextNode(glyph));
  }, { once: true });
  img.src = /^https?:\/\//i.test(icon) ? icon : assetUrl(icon);
  node.classList.add('has-icon');
  node.appendChild(img);
}

/** 归一化单个自定义搜索引擎：名称、图标地址 / SVG 代码（可选）、含 %s 的 http(s) 搜索地址。 */
function normalizeCustomEngine(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const id = typeof raw.id === 'string' && /^custom-[a-z0-9-]{1,40}$/i.test(raw.id) ? raw.id : '';
  if (!id) return null;
  const name = cleanEngineText(raw.name, 16);
  const searchUrl = typeof raw.searchUrl === 'string' ? raw.searchUrl.trim() : '';
  if (!name || !/^https?:\/\/[^\s]+$/i.test(searchUrl) || searchUrl.length > 500) return null;
  const glyphSource = cleanEngineText(raw.glyph, 2) || Array.from(name)[0] || '?';
  const glyph = Array.from(glyphSource).slice(0, 2).join('').toUpperCase();
  const iconResult = normalizeEngineIcon(raw.icon);
  const icon = typeof iconResult === 'string' ? iconResult : '';
  return { id, name, glyph, icon, searchUrl };
}

/** 归一化内置搜索引擎的编辑覆盖（名称 / 图标 / 搜索地址）。 */
function normalizeEngineOverride(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const name = cleanEngineText(raw.name, 16);
  const searchUrl = typeof raw.searchUrl === 'string' ? raw.searchUrl.trim() : '';
  if (!name || !/^https?:\/\/[^\s]+$/i.test(searchUrl) || searchUrl.length > 500) return null;
  const iconResult = normalizeEngineIcon(raw.icon);
  if (iconResult === null) return null;
  return { name, searchUrl, icon: iconResult };
}

/** 合并内置引擎（支持编辑覆盖）与自定义引擎，过滤已删除内置引擎，按 engineOrder 排列。 */
function engineListFrom(customEngines, removedEngines, overrides, order) {
  const removed = new Set(Array.isArray(removedEngines) ? removedEngines : []);
  const maps = overrides && typeof overrides === 'object' ? overrides : {};
  const map = new Map();
  ENGINE_ORDER.forEach((id) => {
    if (removed.has(id)) return;
    const base = ENGINES[id];
    const ov = maps[id] && typeof maps[id] === 'object' ? maps[id] : null;
    map.set(id, {
      ...base,
      name: ov && ov.name ? ov.name : base.name,
      searchUrl: ov && ov.searchUrl ? ov.searchUrl : base.searchUrl,
      icon: ov && ov.icon ? ov.icon : base.icon || '',
      id,
      builtin: true,
    });
  });
  (Array.isArray(customEngines) ? customEngines : []).forEach((engine) => {
    if (engine && engine.id) map.set(engine.id, { ...engine, icon: engine.icon || '', builtin: false });
  });
  const list = [];
  const seen = new Set();
  (Array.isArray(order) ? order : []).forEach((id) => {
    const item = map.get(id);
    if (item && !seen.has(id)) {
      list.push(item);
      seen.add(id);
    }
  });
  map.forEach((item, id) => {
    if (!seen.has(id)) list.push(item);
  });
  return list;
}

function getEngineList() {
  return engineListFrom(ui.customEngines, ui.removedEngines, ui.engineOverrides, ui.engineOrder);
}

function getEngineById(id) {
  return getEngineList().find((engine) => engine.id === id) || null;
}

/** 按引擎模板拼接搜索地址：把 %s 替换为编码后的关键词。 */
function buildEngineSearchUrl(engine, query) {
  const encoded = encodeURIComponent(String(query || ''));
  const fallback = ENGINES[ui.engine] || ENGINES.bing;
  const target = engine || fallback;
  if (!target.searchUrl) return '';
  return target.searchUrl.includes('%s') ? target.searchUrl.replace(/%s/g, encoded) : `${target.searchUrl}${encoded}`;
}

function normalizeUi(raw) {
  const source = raw && typeof raw === 'object' ? raw : {};
  const next = { ...DEFAULT_UI, security: { ...DEFAULT_SECURITY } };
  const validIds = new Set(WALLPAPERS.map((item) => item.id));
  const rawCustomWallpaper = typeof source.customWallpaper === 'string' ? source.customWallpaper.trim() : '';
  const custom = rawCustomWallpaper.startsWith('data:image/')
    ? rawCustomWallpaper
    : normalizeWallpaperUrl(rawCustomWallpaper) || null;

  // 旧版「雪山银河」壁纸已替换为「每日壁纸」，旧设置自动迁移
  const wantedWallpaperId = source.wallpaperId === 'galaxy' ? BING_WALLPAPER_ID : source.wallpaperId;
  if (wantedWallpaperId === 'custom' && custom) {
    next.wallpaperId = 'custom';
  } else if (validIds.has(wantedWallpaperId)) {
    next.wallpaperId = wantedWallpaperId;
  }
  next.customWallpaper = custom;
  next.customLogo = normalizeImageUrl(source.customLogo);
  next.brandTitleColor = normalizeHexColor(source.brandTitleColor, DEFAULT_UI.brandTitleColor);
  next.brandSubtitleColor = normalizeHexColor(source.brandSubtitleColor, DEFAULT_UI.brandSubtitleColor);
  next.brandBgColor = normalizeHexColor(source.brandBgColor, DEFAULT_UI.brandBgColor);
  const rawTransparency = Number(source.brandBgTransparency);
  next.brandBgTransparency = Number.isFinite(rawTransparency)
    ? clamp(Math.round(rawTransparency), 0, 100)
    : DEFAULT_UI.brandBgTransparency;
  // 旧版滑块档位值（0–90）直接沿用为百分比；背景模糊与聚焦透明度旧字段已废弃（聚焦固定使用新字段）
  const rawOverlay = Number(source.overlay);
  next.overlay = Number.isFinite(rawOverlay)
    ? clamp(Math.round(rawOverlay), 0, OVERLAY_MAX)
    : DEFAULT_UI.overlay;
  const rawFocusOverlay = Number(source.focusOverlay);
  next.focusOverlay = Number.isFinite(rawFocusOverlay)
    ? clamp(Math.round(rawFocusOverlay), 0, FOCUS_OVERLAY_MAX)
    : DEFAULT_UI.focusOverlay;
  const rawFocusBlur = Number(source.focusBlur);
  next.focusBlur = Number.isFinite(rawFocusBlur)
    ? Math.round(clamp(rawFocusBlur, 0, FOCUS_BLUR_MAX) * 10) / 10
    : DEFAULT_UI.focusBlur;
  next.compressWallpaper = source.compressWallpaper === true;
  const rawSearchOffset = Number(source.searchOffset);
  next.searchOffset = Number.isFinite(rawSearchOffset)
    ? Math.round(clamp(rawSearchOffset, SEARCH_OFFSET_MIN, SEARCH_OFFSET_MAX))
    : DEFAULT_UI.searchOffset;
  const rawLayout = typeof source.layout === 'string' || typeof source.layout === 'number' ? String(source.layout) : '';
  const mappedLayout = Object.prototype.hasOwnProperty.call(LEGACY_LAYOUT_MODES, rawLayout) ? LEGACY_LAYOUT_MODES[rawLayout] : rawLayout;
  next.layout = Object.prototype.hasOwnProperty.call(LAYOUT_MODES, mappedLayout) ? mappedLayout : DEFAULT_UI.layout;
  const rawNavAnim = Number(source.navAnimSec);
  next.navAnimSec = Number.isFinite(rawNavAnim)
    ? Math.round(clamp(rawNavAnim, NAV_ANIM_MIN, NAV_ANIM_MAX) * 10) / 10
    : DEFAULT_UI.navAnimSec;
  next.bingPick = normalizeBingPick(source.bingPick);
  next.showClock = typeof source.showClock === 'boolean' ? source.showClock : DEFAULT_UI.showClock;
  // 旧版只有单一“显示左上角时钟”开关：关闭时时间与日期一起隐藏，升级后同步关闭日期显示
  next.showDate =
    typeof source.showDate === 'boolean'
      ? source.showDate
      : source.showClock === false
        ? false
        : DEFAULT_UI.showDate;

  // 搜索引擎：归一化自定义引擎与已删除的内置引擎，保证始终至少保留 1 个可用引擎
  const customEngines = [];
  const customSeen = new Set();
  (Array.isArray(source.customEngines) ? source.customEngines : []).forEach((item) => {
    const engine = normalizeCustomEngine(item);
    if (!engine || customSeen.has(engine.id) || customEngines.length >= MAX_CUSTOM_ENGINES) return;
    customSeen.add(engine.id);
    customEngines.push(engine);
  });
  next.customEngines = customEngines;
  const engineOverrides = {};
  const rawOverrides = source.engineOverrides && typeof source.engineOverrides === 'object' ? source.engineOverrides : {};
  ENGINE_ORDER.forEach((id) => {
    const override = normalizeEngineOverride(rawOverrides[id]);
    if (override) engineOverrides[id] = override;
  });
  next.engineOverrides = engineOverrides;
  next.removedEngines = Array.from(
    new Set((Array.isArray(source.removedEngines) ? source.removedEngines : []).filter((id) => ENGINE_ORDER.includes(id))),
  );
  if (!engineListFrom(next.customEngines, next.removedEngines, next.engineOverrides, []).length) next.removedEngines = [];
  const baseEngines = engineListFrom(next.customEngines, next.removedEngines, next.engineOverrides, []);
  const engineIds = new Set(baseEngines.map((item) => item.id));
  const engineOrder = [];
  (Array.isArray(source.engineOrder) ? source.engineOrder : []).forEach((id) => {
    if (typeof id === 'string' && engineIds.has(id) && !engineOrder.includes(id)) engineOrder.push(id);
  });
  baseEngines.forEach((item) => {
    if (!engineOrder.includes(item.id)) engineOrder.push(item.id);
  });
  next.engineOrder = engineOrder;
  next.searchOpenMode = source.searchOpenMode === 'current' ? 'current' : 'newtab';
  next.searchAutoCollapse = source.searchAutoCollapse === true;
  const rawAutoSeconds = Number(source.searchAutoCollapseSeconds);
  next.searchAutoCollapseSeconds = Number.isFinite(rawAutoSeconds)
    ? clamp(Math.round(rawAutoSeconds), SEARCH_AUTO_COLLAPSE_MIN_SECONDS, SEARCH_AUTO_COLLAPSE_MAX_SECONDS)
    : SEARCH_AUTO_COLLAPSE_DEFAULT_SECONDS;
  // 默认开启（折叠 10 秒后隐藏）；旧版本显式保存的关闭状态（false）继续保留为关闭
  next.searchButtonHide = source.searchButtonHide !== false;
  next.searchButtonHideSeconds = normalizeSearchButtonHideSeconds(source.searchButtonHideSeconds);
  next.searchHideEffect = normalizeSearchHideEffect(source.searchHideEffect);
  const searchIconParsed = parseSearchButtonIcon(source.searchButtonIcon);
  next.searchButtonIcon = searchIconParsed.ok ? searchIconParsed.svg : '';
  const availableEngines = engineListFrom(next.customEngines, next.removedEngines, next.engineOverrides, next.engineOrder);
  const wantedEngine = availableEngines.find((item) => item.id === source.engine);
  next.engine = wantedEngine
    ? wantedEngine.id
    : availableEngines.some((item) => item.id === DEFAULT_UI.engine)
      ? DEFAULT_UI.engine
      : availableEngines[0].id;

  const sec = source.security && typeof source.security === 'object' ? source.security : {};
  const iterations = Number.isFinite(Number(sec.iterations)) ? clamp(Math.round(Number(sec.iterations)), 10000, 600000) : DEFAULT_SECURITY.iterations;
  const enabled = sec.enabled === true && typeof sec.salt === 'string' && /^[a-f0-9]{16,}$/i.test(sec.salt) && typeof sec.hash === 'string' && /^[a-f0-9]{64}$/i.test(sec.hash);
  const recovery = normalizeRecovery(sec.recovery);
  next.security = enabled
    ? { enabled: true, salt: sec.salt, hash: sec.hash, iterations, recovery }
    : { ...DEFAULT_SECURITY, recovery };
  return next;
}

/* --------------------------- 导航自定义数据：存储 --------------------------- */

function cleanText(value, max = 120) {
  return typeof value === 'string' ? value.trim().slice(0, max) : '';
}

function defaultCategoryStore() {
  return { removed: [], overrides: {}, custom: [] };
}

function todayIsoDate() {
  const now = new Date();
  return `${now.getFullYear()}-${pad2(now.getMonth() + 1)}-${pad2(now.getDate())}`;
}

/** 归一化分类自定义（内置分类覆盖 / 自定义分类 / 移除的内置分类）。 */
function normalizeCategoryStore(raw) {
  const source = raw && typeof raw === 'object' ? raw : {};
  const removed = Array.from(
    new Set((Array.isArray(source.removed) ? source.removed : []).filter((id) => typeof id === 'string' && DEFAULT_CATEGORY_META[id])),
  );

  const overrides = {};
  if (source.overrides && typeof source.overrides === 'object') {
    Object.entries(source.overrides).forEach(([id, value]) => {
      if (!DEFAULT_CATEGORY_META[id] || !value || typeof value !== 'object') return;
      const entry = {};
      const name = cleanText(value.name, 20);
      if (name) entry.name = name;
      if (typeof value.parentId === 'string') entry.parentId = cleanText(value.parentId, 60);
      if (Object.prototype.hasOwnProperty.call(CATEGORY_ICON_MODES, value.iconMode)) entry.iconMode = value.iconMode;
      const iconFont = cleanText(value.iconFont, 4);
      if (iconFont) entry.iconFont = iconFont;
      if (typeof value.iconImage === 'string') entry.iconImage = value.iconImage ? normalizeImageUrl(value.iconImage) || '' : '';
      if (typeof value.loginVisible === 'boolean') entry.loginVisible = value.loginVisible;
      if (Object.prototype.hasOwnProperty.call(CATEGORY_VIEW_MODES, value.viewMode)) entry.viewMode = value.viewMode;
      if (Number.isFinite(Number(value.weight))) entry.weight = clamp(Math.round(Number(value.weight)), 0, 9999);
      if (typeof value.enabled === 'boolean') entry.enabled = value.enabled;
      if (Object.keys(entry).length) overrides[id] = entry;
    });
  }

  const custom = [];
  const seen = new Set();
  (Array.isArray(source.custom) ? source.custom : []).forEach((item) => {
    if (!item || typeof item !== 'object') return;
    const id = cleanText(item.id, 60);
    const name = cleanText(item.name, 20);
    if (!/^cat-[a-z0-9-]{4,}$/i.test(id) || !name || seen.has(id)) return;
    seen.add(id);
    const iconMode = Object.prototype.hasOwnProperty.call(CATEGORY_ICON_MODES, item.iconMode) ? item.iconMode : 'none';
    const iconFont = iconMode === 'font' ? cleanText(item.iconFont, 4) : '';
    const iconImage = iconMode === 'image' && typeof item.iconImage === 'string' ? normalizeImageUrl(item.iconImage) || '' : '';
    const viewMode = Object.prototype.hasOwnProperty.call(CATEGORY_VIEW_MODES, item.viewMode) ? item.viewMode : 'direct';
    custom.push({
      id,
      name,
      parentId: cleanText(item.parentId, 60),
      iconMode: (iconMode === 'font' && !iconFont) || (iconMode === 'image' && !iconImage) ? 'none' : iconMode,
      iconFont,
      iconImage,
      loginVisible: item.loginVisible === true,
      viewMode,
      weight: Number.isFinite(Number(item.weight)) ? clamp(Math.round(Number(item.weight)), 0, 9999) : CATEGORY_DEFAULT_WEIGHT,
      enabled: item.enabled !== false,
      code: Number.isFinite(Number(item.code)) ? clamp(Math.round(Number(item.code)), 1, 9999) : null,
      createdAt: /^\d{4}-\d{2}-\d{2}$/.test(item.createdAt || '') ? item.createdAt : todayIsoDate(),
    });
  });

  return { removed, overrides, custom };
}

function normalizeNavStore(raw) {
  const source = raw && typeof raw === 'object' ? raw : {};

  // 站点 ID 统一为数字字符串：旧版内置 ID（common-1 等）按映射表转换，旧自定义 ID（custom-* 等）顺序分配新数字 ID
  const usedNumeric = new Set();
  let maxNumeric = 0;
  const registerNumeric = (value) => {
    const text = typeof value === 'number' ? String(value) : typeof value === 'string' ? value.trim() : '';
    if (!/^\d+$/.test(text)) return;
    usedNumeric.add(text);
    const num = Number(text);
    if (Number.isFinite(num) && num > maxNumeric) maxNumeric = num;
  };
  NAV_CATEGORIES.forEach((category) => category.links.forEach((link) => registerNumeric(link.id)));
  const prescanIds = [];
  if (Array.isArray(source.custom)) {
    source.custom.forEach((item) => {
      if (item && typeof item === 'object') prescanIds.push(item.id);
    });
  }
  if (Array.isArray(source.removed)) prescanIds.push(...source.removed);
  if (source.overrides && typeof source.overrides === 'object') prescanIds.push(...Object.keys(source.overrides));
  if (source.order && typeof source.order === 'object' && !Array.isArray(source.order)) {
    Object.values(source.order).forEach((list) => {
      if (Array.isArray(list)) prescanIds.push(...list);
    });
  }
  prescanIds.forEach(registerNumeric);

  const migratedIds = new Map();
  const migrateLinkId = (value) => {
    const rawId = typeof value === 'number' ? String(value) : typeof value === 'string' ? value.trim() : '';
    if (!rawId) return '';
    if (Object.prototype.hasOwnProperty.call(LEGACY_LINK_ID_MAP, rawId)) return LEGACY_LINK_ID_MAP[rawId];
    if (/^\d+$/.test(rawId)) return rawId;
    if (!migratedIds.has(rawId)) {
      maxNumeric += 1;
      while (usedNumeric.has(String(maxNumeric))) maxNumeric += 1;
      const allocated = String(maxNumeric);
      usedNumeric.add(allocated);
      migratedIds.set(rawId, allocated);
    }
    return migratedIds.get(rawId);
  };

  const removed = Array.from(
    new Set((Array.isArray(source.removed) ? source.removed : []).map((id) => migrateLinkId(id)).filter(Boolean)),
  );

  const overrides = {};
  if (source.overrides && typeof source.overrides === 'object') {
    Object.entries(source.overrides).forEach(([oldId, value]) => {
      if (!value || typeof value !== 'object') return;
      const id = migrateLinkId(oldId);
      if (!id) return;
      const entry = {};
      const name = cleanText(value.name, 30);
      const fullName = cleanText(value.fullName, 80);
      const url = cleanText(value.url, 500);
      const categoryId = cleanText(value.categoryId, 40);
      if (name) entry.name = name;
      if (fullName) entry.fullName = fullName;
      if (url && normalizeUrlInput(url)) entry.url = normalizeUrlInput(url);
      if (categoryId) entry.categoryId = categoryId;
      if (typeof value.icon === 'string') entry.icon = value.icon === '' ? '' : normalizeImageUrl(value.icon) || undefined;
      if (Object.keys(entry).length) overrides[id] = entry;
    });
  }

  const custom = [];
  const seen = new Set();
  (Array.isArray(source.custom) ? source.custom : []).forEach((item) => {
    if (!item || typeof item !== 'object') return;
    const id = migrateLinkId(cleanText(item.id, 60));
    const name = cleanText(item.name, 30);
    const url = normalizeUrlInput(cleanText(item.url, 500));
    const categoryId = cleanText(item.categoryId, 40);
    if (!id || seen.has(id) || !name || !url || !categoryId) return;
    seen.add(id);
    const icon = typeof item.icon === 'string' && item.icon ? normalizeImageUrl(item.icon) || '' : '';
    custom.push({
      id,
      categoryId,
      name,
      fullName: cleanText(item.fullName, 80) || name,
      url,
      icon,
    });
  });

  // 分类内站点自定义排序：{ [categoryId]: [linkId, ...] }
  const order = {};
  if (source.order && typeof source.order === 'object' && !Array.isArray(source.order)) {
    Object.entries(source.order).forEach(([catId, ids]) => {
      const key = cleanText(catId, 40);
      if (!key || !Array.isArray(ids)) return;
      const list = Array.from(new Set(ids.map((id) => migrateLinkId(id)).filter(Boolean)));
      if (list.length) order[key] = list;
    });
  }

  return { version: 1, removed, overrides, custom, order, categories: normalizeCategoryStore(source.categories) };
}

async function loadNavStore() {
  try {
    if (globalThis.chrome && chrome.storage && chrome.storage.local) {
      const stored = await chrome.storage.local.get(NAV_CUSTOM_KEY);
      return normalizeNavStore(stored[NAV_CUSTOM_KEY]);
    }
    const raw = window.localStorage.getItem(NAV_CUSTOM_KEY);
    return normalizeNavStore(raw ? JSON.parse(raw) : null);
  } catch (_) {
    return normalizeNavStore(null);
  }
}

async function persistNavStore() {
  try {
    if (globalThis.chrome && chrome.storage && chrome.storage.local) {
      await chrome.storage.local.set({ [NAV_CUSTOM_KEY]: navStore });
    } else {
      window.localStorage.setItem(NAV_CUSTOM_KEY, JSON.stringify(navStore));
    }
    return true;
  } catch (error) {
    toast(`导航设置保存失败：${error && error.message ? error.message : '存储空间不足'}`, true);
    return false;
  }
}

/** 构建全部已存在分类的展示配置（含禁用分类，按权重降序、子分类紧随上级分类排序）。 */
function buildCategoryList(store = navStore) {
  const builtinIds = new Set(NAV_CATEGORIES.map((cat) => cat.id));
  const catStore = store.categories || defaultCategoryStore();
  const removed = new Set((catStore.removed || []).filter((id) => builtinIds.has(id)));
  const records = [];

  NAV_CATEGORIES.forEach((base, index) => {
    if (removed.has(base.id)) return;
    const ov = (catStore.overrides && catStore.overrides[base.id]) || {};
    const meta = DEFAULT_CATEGORY_META[base.id] || { code: index + 1, createdAt: '2026-12-20' };
    const iconMode = Object.prototype.hasOwnProperty.call(CATEGORY_ICON_MODES, ov.iconMode) ? ov.iconMode : 'none';
    const iconFont = cleanText(ov.iconFont, 4);
    const iconImage = typeof ov.iconImage === 'string' ? normalizeImageUrl(ov.iconImage) || '' : '';
    records.push({
      id: base.id,
      builtin: true,
      name: ov.name || base.name,
      parentId: cleanText(ov.parentId, 60),
      iconMode: (iconMode === 'font' && !iconFont) || (iconMode === 'image' && !iconImage) ? 'none' : iconMode,
      iconFont,
      iconImage,
      loginVisible: ov.loginVisible === true,
      viewMode: ov.viewMode === 'password' ? 'password' : 'direct',
      weight: Number.isFinite(Number(ov.weight)) ? clamp(Math.round(Number(ov.weight)), 0, 9999) : CATEGORY_DEFAULT_WEIGHT,
      enabled: ov.enabled !== false,
      code: meta.code,
      createdAt: meta.createdAt,
      order: index,
    });
  });

  (catStore.custom || []).forEach((item, index) => {
    records.push({
      id: item.id,
      builtin: false,
      name: item.name,
      parentId: cleanText(item.parentId, 60),
      iconMode: item.iconMode,
      iconFont: item.iconFont || '',
      iconImage: item.iconImage || '',
      loginVisible: item.loginVisible === true,
      viewMode: item.viewMode === 'password' ? 'password' : 'direct',
      weight: Number.isFinite(Number(item.weight)) ? clamp(Math.round(Number(item.weight)), 0, 9999) : CATEGORY_DEFAULT_WEIGHT,
      enabled: item.enabled !== false,
      code: Number.isFinite(Number(item.code)) ? Number(item.code) : null,
      createdAt: /^\d{4}-\d{2}-\d{2}$/.test(item.createdAt || '') ? item.createdAt : '2026-12-20',
      order: NAV_CATEGORIES.length + index,
    });
  });

  // 仅允许两级分类：上级必须是存在且自身为顶级的其他分类
  const byId = new Map(records.map((record) => [record.id, record]));
  records.forEach((record) => {
    if (!record.parentId) return;
    const parent = byId.get(record.parentId);
    if (!parent || parent.id === record.id || parent.parentId) record.parentId = '';
  });

  // 自定义分类补齐递增展示编号
  let maxCode = Math.max(0, ...NAV_CATEGORIES.map((cat) => (DEFAULT_CATEGORY_META[cat.id] ? DEFAULT_CATEGORY_META[cat.id].code : 0)));
  records.forEach((record) => {
    if (Number.isFinite(record.code)) maxCode = Math.max(maxCode, record.code);
  });
  records.forEach((record) => {
    if (!record.builtin && !Number.isFinite(record.code)) {
      maxCode += 1;
      record.code = maxCode;
    }
  });

  const byOrder = (a, b) => b.weight - a.weight || a.order - b.order;
  const ordered = [];
  records
    .filter((record) => !record.parentId)
    .sort(byOrder)
    .forEach((top) => {
      ordered.push(top);
      records
        .filter((record) => record.parentId === top.id)
        .sort(byOrder)
        .forEach((child) => ordered.push(child));
    });

  ordered.forEach((record) => {
    record.parentName = record.parentId && byId.get(record.parentId) ? byId.get(record.parentId).name : '';
  });
  return ordered;
}

/** 合并内置导航、分类配置与用户自定义（删除 / 修改 / 移动 / 新增），生成当前可渲染的导航树。 */
function buildNavCategories(store = navStore) {
  const records = buildCategoryList(store);
  const defaultIds = new Set();
  const defaults = new Map();
  const targetByCategory = new Map(records.map((cat) => [cat.id, []]));

  NAV_CATEGORIES.forEach((category) => {
    category.links.forEach((link) => {
      defaultIds.add(link.id);
      defaults.set(link.id, { link, categoryId: category.id });
    });
  });

  const removedSet = new Set(store.removed.filter((id) => defaultIds.has(id)));
  const overrides = store.overrides || {};

  defaults.forEach(({ link, categoryId }, id) => {
    if (removedSet.has(id)) return;
    const ov = overrides[id] || {};
    const hasOverrideTarget = Boolean(ov.categoryId && targetByCategory.has(ov.categoryId));
    const originAvailable = targetByCategory.has(categoryId);
    const targetCategory = hasOverrideTarget ? ov.categoryId : originAvailable ? categoryId : null;
    if (!targetCategory) return;
    targetByCategory.get(targetCategory).push({
      id,
      name: ov.name || link.name,
      fullName: ov.fullName || link.fullName || link.name,
      url: ov.url || link.url,
      icon: Object.prototype.hasOwnProperty.call(ov, 'icon') && ov.icon !== undefined ? ov.icon : link.icon,
      builtin: true,
      defaultIcon: link.icon,
      originCategoryId: categoryId,
    });
  });

  const fallbackCategoryId = records[0] ? records[0].id : null;
  (store.custom || []).forEach((item) => {
    if (removedSet.has(item.id)) return;
    const targetCategory = targetByCategory.has(item.categoryId) ? item.categoryId : fallbackCategoryId;
    if (!targetCategory) return;
    targetByCategory.get(targetCategory).push({
      id: item.id,
      name: item.name,
      fullName: item.fullName || item.name,
      url: item.url,
      icon: item.icon || '',
      builtin: false,
      defaultIcon: '',
      originCategoryId: targetCategory,
    });
  });

  const orderMap = store.order && typeof store.order === 'object' ? store.order : {};
  return records.map((category) => {
    const links = targetByCategory.get(category.id) || [];
    const orderIds = Array.isArray(orderMap[category.id]) ? orderMap[category.id] : null;
    if (orderIds && orderIds.length) {
      const rank = new Map(orderIds.map((id, index) => [id, index]));
      links.sort((a, b) => {
        const ra = rank.has(a.id) ? rank.get(a.id) : Number.MAX_SAFE_INTEGER;
        const rb = rank.has(b.id) ? rank.get(b.id) : Number.MAX_SAFE_INTEGER;
        return ra - rb;
      });
    }
    return { ...category, links };
  });
}

function rebuildNavCategories(store = navStore) {
  categoryList = buildNavCategories(store);
  const byId = new Map(categoryList.map((category) => [category.id, category]));
  navCategories = categoryList.filter((category) => {
    if (!category.enabled) return false;
    if (!category.parentId) return true;
    const parent = byId.get(category.parentId);
    return Boolean(parent && parent.enabled);
  });
}

async function loadUi() {
  try {
    if (globalThis.chrome && chrome.storage && chrome.storage.local) {
      const stored = await chrome.storage.local.get(UI_STORAGE_KEY);
      return normalizeUi(stored[UI_STORAGE_KEY]);
    }
    const raw = window.localStorage.getItem(UI_STORAGE_KEY);
    return normalizeUi(raw ? JSON.parse(raw) : null);
  } catch (_) {
    return normalizeUi(null);
  }
}

async function persistUiNow() {
  releaseUnusedBingPinned();
  try {
    if (globalThis.chrome && chrome.storage && chrome.storage.local) {
      await chrome.storage.local.set({ [UI_STORAGE_KEY]: ui });
    } else {
      window.localStorage.setItem(UI_STORAGE_KEY, JSON.stringify(ui));
    }
  } catch (error) {
    toast(`外观设置保存失败：${error && error.message ? error.message : '存储空间不足'}`, true);
  }
}

function persistUiSoon() {
  window.clearTimeout(persistUiTimer);
  persistUiTimer = window.setTimeout(() => {
    persistUiTimer = null;
    persistUiNow();
  }, 180);
}

/* ---------- 每日必应壁纸：必应官方 HPImageArchive 接口 + 本地缓存 + 多端点回退 ---------- */

/** 读取上次成功连接的必应主机（接口与图片共用）。 */
function loadBingActiveHost() {
  try {
    const stored = window.localStorage.getItem(BING_HOST_CACHE_KEY);
    if (stored && BING_HPIMAGE_HOSTS.includes(stored)) bingActiveHost = stored;
  } catch (_) {
    /* 本地缓存不可用时使用默认主机 */
  }
}

/** 记录当前可用的必应主机，后续接口请求与图片地址都优先使用它。 */
function setBingActiveHost(host) {
  if (!BING_HPIMAGE_HOSTS.includes(host)) return;
  bingActiveHost = host;
  try {
    window.localStorage.setItem(BING_HOST_CACHE_KEY, host);
  } catch (_) {
    /* 忽略存储失败 */
  }
}

/** 把必应系 URL 的主机替换为指定可用主机（路径与参数保持不变；非必应地址原样返回）。 */
function bingHostUrl(rawUrl, host = bingActiveHost) {
  const text = String(rawUrl || '').trim();
  if (!text) return '';
  try {
    const url = new URL(text);
    if (/^(?:www\.|cn\.|global\.)?bing\.com$/i.test(url.hostname)) {
      return `${host}${url.pathname}${url.search}${url.hash}`;
    }
  } catch (_) {
    /* 非法 URL 原样返回 */
  }
  return text;
}

function localDateStamp(date = new Date()) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}${month}${day}`;
}

function loadBingWallpaperCache() {
  try {
    const raw = window.localStorage.getItem(BING_WALLPAPER_CACHE_KEY);
    const parsed = raw ? JSON.parse(raw) : null;
    if (parsed && typeof parsed.url === 'string' && /^https?:\/\//i.test(parsed.url)) {
      bingWallpaperState = {
        date: typeof parsed.date === 'string' ? parsed.date : '',
        url: bingUhdUrl(parsed.url),
        title: typeof parsed.title === 'string' ? parsed.title : '',
        copyright: typeof parsed.copyright === 'string' ? parsed.copyright : '',
      };
    }
  } catch (_) {
    bingWallpaperState = null;
  }
}

function saveBingWallpaperCache(state) {
  try {
    window.localStorage.setItem(BING_WALLPAPER_CACHE_KEY, JSON.stringify(state));
  } catch (_) {
    /* 本地缓存不可用时仅在本次页面会话内生效 */
  }
}

function normalizeBingPick(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const url = typeof raw.url === 'string' ? raw.url.trim() : '';
  if (!/^https?:\/\//i.test(url)) return null;
  return {
    date: typeof raw.date === 'string' ? raw.date.trim().slice(0, 10) : '',
    url: bingUhdUrl(url),
    title: typeof raw.title === 'string' ? raw.title.trim().slice(0, 120) : '',
    copyright: typeof raw.copyright === 'string' ? raw.copyright.trim().slice(0, 300) : '',
  };
}

/** 从必应每日壁纸地址中提取不带尺寸后缀的 urlbase（如 https://cn.bing.com/th?id=OHR.xxx）。 */
function bingUrlbaseFromUrl(rawUrl, host = bingActiveHost) {
  const url = bingHostUrl(rawUrl, host);
  if (!url) return '';
  const match = url.match(
    /^(https?:\/\/(?:www\.|cn\.|global\.)?bing\.com\/th\?id=[A-Za-z0-9._-]+?)_(?:640x360|1920x1080|UHD)\.jpg(?:[?&#].*)?$/i,
  );
  return match ? match[1] : '';
}

/** 必应图库统一使用 UHD 高清原图地址（不做本地压缩；非必应地址原样返回）。 */
function bingUhdUrl(rawUrl, host = bingActiveHost) {
  const url = bingHostUrl(rawUrl, host);
  if (!url) return '';
  const base = bingUrlbaseFromUrl(url, host);
  if (base) return `${base}_UHD.jpg`;
  return /^https?:\/\//i.test(url) ? url.replace(/^http:\/\//i, 'https://') : url;
}

/** 必应图库缩略图地址（仅用于弹窗预览卡片，点击应用时使用 item.url 的 UHD 原图）。 */
function bingGalleryThumbUrl(rawUrl, host = bingActiveHost) {
  const url = bingHostUrl(rawUrl, host);
  const base = bingUrlbaseFromUrl(url, host);
  if (base) return `${base}_640x360.jpg`;
  return bingUhdUrl(url, host);
}

function bingDateLabel(dateKey) {
  const raw = String(dateKey || '').trim();
  if (!/^\d{8}$/.test(raw)) return '';
  return `${raw.slice(0, 4)}-${raw.slice(4, 6)}-${raw.slice(6, 8)}`;
}

/** 把必应返回的相对路径 / 协议相对路径统一成当前可用主机的 HTTPS 绝对地址。 */
function bingAbsoluteHostPath(raw, host = bingActiveHost) {
  let text = String(raw || '').trim();
  if (!text) return '';
  if (text.startsWith('//')) text = `https:${text}`;
  else if (text.startsWith('/')) return `${host}${text}`;
  if (/^http:\/\//i.test(text)) text = text.replace(/^http:\/\//i, 'https://');
  if (!/^https?:\/\//i.test(text)) return '';
  return bingHostUrl(text, host);
}

/** 解析必应 HPImageArchive 返回数据为图库条目（按日期从新到旧排序）。 */
function parseBingGalleryPayload(payload, host = bingActiveHost) {
  const images = payload && Array.isArray(payload.images) ? payload.images : [];
  const seen = new Set();
  const items = [];
  images.forEach((image) => {
    if (!image || typeof image !== 'object') return;
    let urlbase = typeof image.urlbase === 'string' ? bingAbsoluteHostPath(image.urlbase, host) : '';
    const rawUrl = bingAbsoluteHostPath(image.url, host);
    if (!urlbase && rawUrl) urlbase = bingUrlbaseFromUrl(rawUrl, host);
    let url = '';
    if (urlbase) url = `${urlbase}_UHD.jpg`;
    else if (rawUrl) url = bingUhdUrl(rawUrl, host);
    if (!url) return;
    const dateKeyRaw = String(image.enddate || image.startdate || '').trim();
    const dateKey = /^\d{8}$/.test(dateKeyRaw) ? dateKeyRaw : '';
    const thumbUrl = urlbase ? `${urlbase}_640x360.jpg` : bingGalleryThumbUrl(url, host);
    if (seen.has(url)) return;
    seen.add(url);
    items.push({
      dateKey,
      date: bingDateLabel(dateKey),
      url,
      thumbUrl,
      title: typeof image.title === 'string' ? image.title.trim() : '',
      copyright: typeof image.copyright === 'string' ? image.copyright.trim() : '',
    });
  });
  items.sort((a, b) => (b.dateKey || '').localeCompare(a.dateKey || ''));
  return items;
}

/** 规范化本地缓存中的图库条目。 */
function normalizeBingGalleryItems(rawItems) {
  if (!Array.isArray(rawItems)) return [];
  const seen = new Set();
  const items = [];
  rawItems.forEach((raw) => {
    if (!raw || typeof raw !== 'object') return;
    const rawUrl = typeof raw.url === 'string' ? raw.url.trim() : '';
    const rawThumb = typeof raw.thumbUrl === 'string' ? raw.thumbUrl.trim() : '';
    // 兼容旧缓存：把 1920x1080 地址升级为 UHD 高清原图
    const urlbase = bingUrlbaseFromUrl(rawUrl) || bingUrlbaseFromUrl(rawThumb);
    const url = urlbase ? `${urlbase}_UHD.jpg` : bingUhdUrl(rawUrl);
    if (!/^https:\/\//i.test(url) || seen.has(url)) return;
    seen.add(url);
    const thumbUrl = urlbase ? `${urlbase}_640x360.jpg` : bingGalleryThumbUrl(rawThumb || url);
    const dateKey = typeof raw.dateKey === 'string' && /^\d{8}$/.test(raw.dateKey) ? raw.dateKey : '';
    const date = typeof raw.date === 'string' ? raw.date.trim().slice(0, 10) : bingDateLabel(dateKey);
    items.push({
      dateKey: dateKey || date.replace(/-/g, ''),
      date,
      url,
      thumbUrl: /^https:\/\//i.test(thumbUrl) ? thumbUrl : url,
      title: typeof raw.title === 'string' ? raw.title.trim() : '',
      copyright: typeof raw.copyright === 'string' ? raw.copyright.trim() : '',
    });
  });
  items.sort((a, b) => (b.dateKey || '').localeCompare(a.dateKey || ''));
  return items;
}

function loadBingGalleryCache() {
  try {
    const raw = window.localStorage.getItem(BING_GALLERY_CACHE_KEY);
    const parsed = raw ? JSON.parse(raw) : null;
    if (!parsed || typeof parsed !== 'object' || typeof parsed.date !== 'string') return;
    const items = normalizeBingGalleryItems(parsed.items);
    // 被用户选中、已超出 16 天窗口但保留的历史壁纸（带 pinned 标记，换掉后自动清理）
    const pinned = normalizeBingGalleryItems(parsed.pinned).map((item) => ({ ...item, pinned: true }));
    if (items.length || pinned.length) bingGalleryCache = { date: parsed.date, items, pinned };
  } catch (_) {
    bingGalleryCache = null;
  }
}

function saveBingGalleryCache(cache) {
  try {
    window.localStorage.setItem(
      BING_GALLERY_CACHE_KEY,
      JSON.stringify({ date: cache.date, items: cache.items || [], pinned: cache.pinned || [] }),
    );
  } catch (_) {
    /* 本地缓存不可用时仅在本次页面会话内生效 */
  }
}

/** 用户换掉（或不再使用）被固定的历史壁纸后，立即把该标记记录从本地缓存删除。 */
function releaseUnusedBingPinned() {
  if (!bingGalleryCache || !Array.isArray(bingGalleryCache.pinned) || !bingGalleryCache.pinned.length) return false;
  const pick = normalizeBingPick(ui && ui.bingPick);
  const inUse = Boolean(ui && ui.wallpaperId === BING_WALLPAPER_ID && pick && pick.url);
  const kept = bingGalleryCache.pinned.filter((item) => inUse && item.url === pick.url);
  if (kept.length === bingGalleryCache.pinned.length) return false;
  bingGalleryCache.pinned = kept;
  saveBingGalleryCache(bingGalleryCache);
  return true;
}

function bingGalleryCacheIsFresh() {
  return Boolean(
    bingGalleryCache &&
    bingGalleryCache.date === localDateStamp() &&
    Array.isArray(bingGalleryCache.items) &&
    bingGalleryCache.items.length >= BING_GALLERY_SIZE,
  );
}

function bingWallpaperUrl() {
  return bingWallpaperState && bingWallpaperState.url
    ? bingWallpaperState.url
    : assetUrl(BING_WALLPAPER_FALLBACK_FILE);
}

function bingWallpaperTitle() {
  return bingWallpaperState && bingWallpaperState.title ? bingWallpaperState.title : '';
}

/** 当前生效的必应壁纸：优先图库中选中的日期，否则跟随当日最新壁纸。 */
function bingSelectedWallpaperUrl() {
  const pick = normalizeBingPick(ui.bingPick);
  return pick ? pick.url : bingWallpaperUrl();
}

function bingSelectedWallpaperTitle() {
  const pick = normalizeBingPick(ui.bingPick);
  if (pick && pick.title) return pick.title;
  return bingWallpaperTitle();
}

/** 抓取必应 HPImageArchive 指定区间的一页图库：优先当前可用主机，350ms 内无结果则其余主机并行竞速。 */
async function fetchBingGalleryPage(idx, count) {
  const hosts = [bingActiveHost, ...BING_HPIMAGE_HOSTS.filter((host) => host !== bingActiveHost)];
  return new Promise((resolve) => {
    const controllers = [];
    let remaining = hosts.length;
    let settled = false;
    let fallbackStarted = false;
    let hedgeTimer = 0;
    const finish = (items, host) => {
      if (settled) return;
      settled = true;
      window.clearTimeout(hedgeTimer);
      if (host) setBingActiveHost(host);
      controllers.forEach((controller) => {
        try {
          controller.abort();
        } catch (_) {
          /* 忽略已结束请求 */
        }
      });
      resolve(items);
    };
    const launch = (host) => {
      const controller = new AbortController();
      controllers.push(controller);
      const timer = window.setTimeout(() => controller.abort(), 8000);
      const endpoint = `${host}/HPImageArchive.aspx?format=js&idx=${idx}&n=${count}&mkt=${BING_GALLERY_MKT}`;
      fetch(endpoint, {
        cache: 'no-store',
        credentials: 'omit',
        signal: controller.signal,
      })
        .then((response) => {
          if (!response.ok) throw new Error(`HTTP ${response.status}`);
          return response.json();
        })
        .then((payload) => {
          const items = parseBingGalleryPayload(payload, host);
          if (!items.length) throw new Error('empty payload');
          window.clearTimeout(timer);
          finish(items, host);
        })
        .catch(() => {
          window.clearTimeout(timer);
          remaining -= 1;
          if (host === hosts[0]) startFallbacks();
          if (remaining === 0) finish([], '');
        });
    };
    const startFallbacks = () => {
      if (fallbackStarted || settled) return;
      fallbackStarted = true;
      window.clearTimeout(hedgeTimer);
      hosts.slice(1).forEach(launch);
    };
    launch(hosts[0]);
    hedgeTimer = window.setTimeout(startFallbacks, 350);
  });
}

/**
 * 必应官方 HPImageArchive 最多只能取到最近 15 天（idx 最大 7、n 最大 8），
 * 不足 16 天时用历史归档接口补齐更早的日期；失败时返回空数组，不影响官方数据展示。
 */
async function fetchBingGallerySupplement(existingItems) {
  const seenDates = new Set(
    (existingItems || []).map((item) => item && item.dateKey).filter((key) => /^\d{8}$/.test(String(key || ''))),
  );
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), 6000);
  try {
    const response = await fetch(BING_GALLERY_SUPPLEMENT_URL, {
      cache: 'no-store',
      credentials: 'omit',
      signal: controller.signal,
    });
    if (!response.ok) return [];
    const payload = await response.json();
    const list = payload && Array.isArray(payload.data) ? payload.data : [];
    const items = [];
    list.forEach((entry) => {
      if (!entry || typeof entry !== 'object') return;
      const datetime = String(entry.datetime || '').trim();
      const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(datetime);
      if (!match) return;
      const dateKey = `${match[1]}${match[2]}${match[3]}`;
      if (seenDates.has(dateKey)) return;
      const url = bingUhdUrl(entry.url);
      if (!/^https:\/\//i.test(url)) return;
      seenDates.add(dateKey);
      items.push({
        dateKey,
        date: datetime,
        url,
        thumbUrl: bingGalleryThumbUrl(url),
        title: stripUpdateHtml(entry.title || ''),
        copyright: stripUpdateHtml(entry.copyright || ''),
      });
    });
    return items;
  } catch (_) {
    return [];
  } finally {
    window.clearTimeout(timer);
  }
}

/** 把 YYYYMMDD 日期键转成 UTC 毫秒时间戳。 */
function bingDateKeyToEpoch(key) {
  const raw = String(key || '').trim();
  if (!/^\d{8}$/.test(raw)) return NaN;
  return Date.UTC(Number(raw.slice(0, 4)), Number(raw.slice(4, 6)) - 1, Number(raw.slice(6, 8)));
}

/** 两个日期键相差的天数（to - from）。 */
function bingDaysBetweenKeys(fromKey, toKey) {
  const from = bingDateKeyToEpoch(fromKey);
  const to = bingDateKeyToEpoch(toKey);
  if (!Number.isFinite(from) || !Number.isFinite(to)) return NaN;
  return Math.round((to - from) / 86400000);
}

/** 统计图库条目在以最新日期为终点的连续 16 天窗口里覆盖了多少天（用于判断是否需要补抓第二页）。 */
function bingGalleryCoverage(items) {
  const keys = (items || [])
    .map((item) => item && item.dateKey)
    .filter((key) => /^\d{8}$/.test(String(key || '')))
    .sort()
    .reverse();
  if (!keys.length) return 0;
  const newest = bingDateKeyToEpoch(keys[0]);
  const today = bingDateKeyToEpoch(localDateStamp());
  const anchor = Number.isFinite(today) && today > newest ? today : newest;
  const start = anchor - (BING_GALLERY_SIZE - 1) * 86400000;
  const covered = new Set();
  keys.forEach((key) => {
    const stamp = bingDateKeyToEpoch(key);
    if (Number.isFinite(stamp) && stamp >= start && stamp <= anchor) covered.add(key);
  });
  return covered.size;
}

/**
 * 获取最近 16 天必应壁纸（增量抓取 + 每天只抓取一次）：
 * - 当天已成功抓取过则直接返回缓存，不再请求接口；
 * - 新的一天只抓取缺失的新壁纸（第一页请求条数按“缓存最新日期到今天”的天数计算，不重复抓取本地已有的前 14 天），
 *   只有覆盖不足 16 天（如首次使用 / 多日未打开）时才补抓第二页；
 * - 合并后按日期从新到旧只保留最近 16 天，更早的自动删除；若用户当前正选中其中某张（ui.bingPick），
 *   则不删除并标记 pinned 暂存在缓存 pinned 列表，等用户换掉该壁纸后立即清理；
 * - 抓取失败不写缓存，下次打开继续抓取；成功后以最新一张作为当日壁纸。
 */
async function fetchBingGalleryToday({ force = false } = {}) {
  const today = localDateStamp();
  if (!force && bingGalleryCacheIsFresh()) return bingGalleryCache.items;
  if (bingGalleryFetchPromise) return bingGalleryFetchPromise;
  bingGalleryFetchPromise = (async () => {
    const cachedItems = bingGalleryCache && Array.isArray(bingGalleryCache.items) ? bingGalleryCache.items : [];
    const newestCachedKey = cachedItems.reduce((max, item) => (item.dateKey > max ? item.dateKey : max), '');
    // 只请求缺失的新天数：今天已缓存则至少补 1 天，未缓存过则按整页抓取
    let requestCount = BING_GALLERY_FIRST_PAGE;
    if (newestCachedKey) {
      const gap = bingDaysBetweenKeys(newestCachedKey, today);
      requestCount = Number.isFinite(gap) ? clamp(gap, 1, BING_GALLERY_FIRST_PAGE) : 1;
    }
    const first = await fetchBingGalleryPage(0, requestCount);
    if (!first.length) return null;
    // 竞速成功后可用主机已确定，旧缓存地址统一改写到当前主机，避免与本次结果产生重复条目
    const existing = normalizeBingGalleryItems(cachedItems);
    const merge = (extra) => {
      const map = new Map();
      existing.forEach((item) => {
        if (item && item.url) map.set(item.url, item);
      });
      [...first, ...extra].forEach((item) => {
        if (item && item.url) map.set(item.url, item);
      });
      return Array.from(map.values()).sort((a, b) => (b.dateKey || '').localeCompare(a.dateKey || ''));
    };
    let merged = merge([]);
    if (bingGalleryCoverage(merged) < BING_GALLERY_SIZE) {
      const second = await fetchBingGalleryPage(BING_GALLERY_SECOND_PAGE_IDX, BING_GALLERY_FIRST_PAGE);
      if (!second.length) return null;
      merged = merge(second);
    }
    // 两页请求各自竞速后若切换了主机，统一改写为当前可用主机并按 URL 去重
    merged = normalizeBingGalleryItems(merged);
    if (merged.length < BING_GALLERY_SIZE) {
      const supplement = await fetchBingGallerySupplement(merged);
      if (supplement.length) merged = normalizeBingGalleryItems(merged.concat(supplement));
    }
    if (merged.length < BING_GALLERY_SIZE) return null;
    const recent = merged.slice(0, BING_GALLERY_SIZE);
    const removed = merged.slice(BING_GALLERY_SIZE);
    const recentUrls = new Set(recent.map((item) => item.url));
    const pick = normalizeBingPick(ui.bingPick);
    const pickInUse = Boolean(pick && pick.url && ui.wallpaperId === BING_WALLPAPER_ID);
    // 保留仍在使用的固定壁纸；超出 16 天窗口但正被选中的壁纸改为 pinned 标记保留
    const pinnedMap = new Map();
    const prevPinned = Array.isArray(bingGalleryCache && bingGalleryCache.pinned) ? bingGalleryCache.pinned : [];
    prevPinned.forEach((item) => {
      if (pickInUse && item.url === pick.url && !recentUrls.has(item.url)) {
        pinnedMap.set(item.url, { ...item, pinned: true });
      }
    });
    removed.forEach((item) => {
      if (pickInUse && item.url === pick.url) pinnedMap.set(item.url, { ...item, pinned: true });
    });
    if (pickInUse && !recentUrls.has(pick.url) && !pinnedMap.has(pick.url)) {
      pinnedMap.set(pick.url, {
        dateKey: String(pick.date || '').replace(/-/g, ''),
        date: pick.date || '',
        url: pick.url,
        thumbUrl: pick.url,
        title: pick.title || '',
        copyright: pick.copyright || '',
        pinned: true,
      });
    }
    bingGalleryCache = { date: today, items: recent, pinned: Array.from(pinnedMap.values()) };
    saveBingGalleryCache(bingGalleryCache);
    const newest = recent[0];
    bingWallpaperState = {
      date: today,
      url: newest.url,
      title: newest.title,
      copyright: newest.copyright,
    };
    saveBingWallpaperCache(bingWallpaperState);
    return recent;
  })().finally(() => {
    bingGalleryFetchPromise = null;
  });
  return bingGalleryFetchPromise;
}

/** 拉取 / 读取当日必应图库；若当日壁纸或选中项变化则刷新缩略图、首页背景与背景预览。 */
async function ensureBingGalleryLoaded({ force = false } = {}) {
  const beforeUrl = bingSelectedWallpaperUrl();
  const beforeTitle = bingSelectedWallpaperTitle();
  const items = await fetchBingGalleryToday({ force });
  if (items && items.length) {
    if (bingSelectedWallpaperUrl() !== beforeUrl || bingSelectedWallpaperTitle() !== beforeTitle) {
      renderWallpaperGrid();
      if (ui.wallpaperId === BING_WALLPAPER_ID) applyWallpaper(true);
    }
  }
  return items;
}

/** 初始化时检查当日必应壁纸（兼容旧版的每日壁纸缓存）。 */
async function refreshBingWallpaper() {
  return ensureBingGalleryLoaded();
}

function wallpaperUrl(id) {
  if (id === 'custom' && ui.customWallpaper) return ui.customWallpaper;
  if (id === BING_WALLPAPER_ID) return bingSelectedWallpaperUrl();
  const preset = WALLPAPERS.find((item) => item.id === id) || WALLPAPERS[0];
  return assetUrl(preset.file);
}

function wallpaperName(id) {
  if (id === 'custom') return '我的壁纸';
  const preset = WALLPAPERS.find((item) => item.id === id);
  return preset ? preset.name : WALLPAPERS[0].name;
}

function applyWallpaper(animate = true) {
  const url = wallpaperUrl(ui.wallpaperId);
  const layerA = els.bgLayerA;
  const layerB = els.bgLayerB;
  const cssUrl = `url("${url.replace(/"/g, '%22')}")`;
  // 设置中心“背景设置”中的预览同步当前壁纸（遮罩 / 模糊 / 聚焦透明度由根节点 CSS 变量实时驱动）
  if (els.bgPreviewImage) els.bgPreviewImage.style.backgroundImage = cssUrl;

  if (!shownWallpaperLayer) {
    layerA.style.backgroundImage = cssUrl;
    layerA.dataset.url = url;
    layerA.classList.add('is-active');
    layerB.classList.remove('is-active');
    shownWallpaperLayer = 'A';
    return;
  }

  const current = shownWallpaperLayer === 'A' ? layerA : layerB;
  if (current.dataset.url === url) return;

  const nextId = shownWallpaperLayer === 'A' ? 'B' : 'A';
  const next = nextId === 'A' ? layerA : layerB;
  next.style.backgroundImage = cssUrl;
  next.dataset.url = url;

  // 页面在后台时 requestAnimationFrame 会被暂停，直接切换避免背景停在旧图层。
  if (!animate || reducedMotion() || document.hidden) {
    next.classList.add('is-active');
    current.classList.remove('is-active');
    shownWallpaperLayer = nextId;
    return;
  }

  // 下一帧再切换透明度，确保浏览器完成新背景图的首帧绘制。
  window.requestAnimationFrame(() => {
    next.classList.add('is-active');
    current.classList.remove('is-active');
    shownWallpaperLayer = nextId;
  });
}

function applyOverlayAndBlur() {
  // 普通状态遮罩浓度；搜索框聚焦后的遮罩浓度与模糊（首页背景与设置预览共用）
  document.documentElement.style.setProperty('--overlay', String(ui.overlay / 100));
  document.documentElement.style.setProperty('--focus-overlay', String(ui.focusOverlay / 100));
  document.documentElement.style.setProperty('--focus-blur', `${ui.focusBlur}px`);
}

/** 把动画时长写入 CSS 变量，供分页点等随面板同步淡入淡出的元素复用 */
function applyNavAnimDuration() {
  document.documentElement.style.setProperty('--nav-anim', `${ui.navAnimSec}s`);
}

/** 同步「遮罩浓度 / 聚焦后遮罩浓度 / 聚焦后背景模糊」三个数字输入框。 */
function syncBackgroundFocusControls() {
  const pairs = [
    [els.overlayInput, ui.overlay],
    [els.focusOverlayInput, ui.focusOverlay],
    [els.focusBlurInput, ui.focusBlur],
  ];
  pairs.forEach(([input, value]) => {
    if (!input) return;
    input.value = String(value);
    input.classList.remove('is-invalid');
    input.removeAttribute('aria-invalid');
  });
}

/** 同步「展开 / 收起动画时长」输入框。 */
function syncNavAnimControl() {
  if (!els.navAnimInput) return;
  els.navAnimInput.value = String(ui.navAnimSec);
  els.navAnimInput.classList.remove('is-invalid');
  els.navAnimInput.removeAttribute('aria-invalid');
}

/** 设置首页导航面板展开 / 收起动画时长（0.1–3 秒，步进 0.1）；非法输入在输入中标记，失焦时恢复原值。 */
function setNavAnimValue(rawValue, { commit = false } = {}) {
  const input = els.navAnimInput;
  if (!input) return;
  const text = String(rawValue == null ? '' : rawValue).trim();
  const num = Number(text);
  const valid = text !== '' && Number.isFinite(num) && num >= NAV_ANIM_MIN && num <= NAV_ANIM_MAX;
  if (!valid) {
    if (!commit) {
      input.classList.add('is-invalid');
      input.setAttribute('aria-invalid', 'true');
      return;
    }
    input.value = String(ui.navAnimSec);
    input.classList.remove('is-invalid');
    input.removeAttribute('aria-invalid');
    return;
  }
  input.classList.remove('is-invalid');
  input.removeAttribute('aria-invalid');
  const normalized = Math.round(num * 10) / 10;
  if (commit) input.value = String(normalized);
  if (ui.navAnimSec === normalized) return;
  ui.navAnimSec = normalized;
  applyNavAnimDuration();
  persistUiSoon();
}

const BACKGROUND_VALUE_FIELDS = {
  overlay: { input: 'overlayInput', key: 'overlay', max: OVERLAY_MAX, integer: true },
  focusOverlay: { input: 'focusOverlayInput', key: 'focusOverlay', max: FOCUS_OVERLAY_MAX, integer: true },
  focusBlur: { input: 'focusBlurInput', key: 'focusBlur', max: FOCUS_BLUR_MAX, integer: false },
};

/**
 * 设置遮罩浓度（0–100% 整数）、聚焦后遮罩浓度（0–100% 整数）或聚焦后背景模糊（0–20px，步进 0.1）；
 * 非法输入在输入中标记，失焦 / 提交时恢复原值。
 */
function setBackgroundFocusValue(kind, rawValue, { commit = false } = {}) {
  const config = BACKGROUND_VALUE_FIELDS[kind];
  if (!config) return;
  const input = els[config.input];
  if (!input) return;
  const text = String(rawValue == null ? '' : rawValue).trim();
  const num = Number(text);
  const valid = text !== '' && Number.isFinite(num) && num >= 0 && num <= config.max;
  if (!valid) {
    if (!commit) {
      input.classList.add('is-invalid');
      input.setAttribute('aria-invalid', 'true');
      return;
    }
    input.value = String(ui[config.key]);
    input.classList.remove('is-invalid');
    input.removeAttribute('aria-invalid');
    return;
  }
  input.classList.remove('is-invalid');
  input.removeAttribute('aria-invalid');
  const normalized = config.integer ? Math.round(num) : Math.round(num * 10) / 10;
  if (commit) input.value = String(normalized);
  if (ui[config.key] === normalized) return;
  ui[config.key] = normalized;
  applyOverlayAndBlur();
  persistUiSoon();
}

function syncCompressWallpaperToggle() {
  if (!els.compressWallpaperToggle) return;
  els.compressWallpaperToggle.checked = Boolean(ui.compressWallpaper);
}

/** 解析搜索按钮自定义图标：仅接受完整 <svg>…</svg> 代码；空字符串表示使用默认图标。 */
function parseSearchButtonIcon(raw) {
  if (typeof raw !== 'string') return { ok: false, svg: '' };
  const value = raw.trim();
  if (!value) return { ok: true, svg: '' };
  if (value.length > 120000 || !/<svg[\s>]/i.test(value)) return { ok: false, svg: '' };
  const match = value.match(/<svg\b[\s\S]*?<\/svg\s*>/i);
  if (!match) return { ok: false, svg: '' };
  const svgText = match[0].trim();
  if (svgText.length > 120000) return { ok: false, svg: '' };
  try {
    const doc = new DOMParser().parseFromString(svgText, 'image/svg+xml');
    const root = doc && doc.documentElement;
    if (!root || String(root.nodeName).toLowerCase() !== 'svg' || doc.querySelector('parsererror')) {
      return { ok: false, svg: '' };
    }
  } catch (_) {
    return { ok: false, svg: '' };
  }
  return { ok: true, svg: svgText };
}

function normalizeSearchButtonIcon(raw) {
  const parsed = parseSearchButtonIcon(raw);
  return parsed.ok ? parsed.svg : '';
}

/** 渲染首页搜索按钮图标：有自定义 SVG 用自定义，否则使用内置默认放大镜图标。 */
function renderSearchSubmitIcon() {
  if (!els.searchSubmit) return;
  const custom = normalizeSearchButtonIcon(ui.searchButtonIcon);
  const svg = createSanitizedSvgNode(custom || DEFAULT_SEARCH_SUBMIT_ICON);
  els.searchSubmit.replaceChildren();
  if (!svg) return;
  svg.setAttribute('class', 'search-submit-icon');
  svg.setAttribute('aria-hidden', 'true');
  svg.setAttribute('focusable', 'false');
  els.searchSubmit.appendChild(svg);
}

function renderAppearanceControls() {
  syncBackgroundFocusControls();
  syncCompressWallpaperToggle();
  syncNavAnimControl();
  renderLayoutOptions();
  renderEngineManageList();
  syncSearchOpenMode();
  syncSearchAutoCollapseToggle();
  syncSearchButtonHideToggle();
  syncSearchHideEffect();
  syncSearchButtonIconInput();
}

/** 同步「搜索结果打开方式」下拉框的选中项。 */
function syncSearchOpenMode() {
  if (!els.searchOpenModeSelect) return;
  els.searchOpenModeSelect.value = ui.searchOpenMode === 'current' ? 'current' : 'newtab';
}

/** 同步「搜索框自动折叠」开关及闲置秒数输入框（关闭时不显示时间设置框）。 */
function syncSearchAutoCollapseToggle() {
  if (els.searchAutoCollapseToggle) els.searchAutoCollapseToggle.checked = Boolean(ui.searchAutoCollapse);
  const seconds = autoCollapseSeconds();
  if (els.searchAutoCollapseTimeBox) els.searchAutoCollapseTimeBox.hidden = !ui.searchAutoCollapse;
  if (els.searchAutoCollapseSecondsInput && document.activeElement !== els.searchAutoCollapseSecondsInput) {
    els.searchAutoCollapseSecondsInput.value = String(seconds);
  }
}

/** 当前生效的自动折叠闲置秒数（统一夹取到 3–86400 秒）。 */
function autoCollapseSeconds() {
  const raw = Number(ui.searchAutoCollapseSeconds);
  if (!Number.isFinite(raw)) return SEARCH_AUTO_COLLAPSE_DEFAULT_SECONDS;
  return clamp(Math.round(raw), SEARCH_AUTO_COLLAPSE_MIN_SECONDS, SEARCH_AUTO_COLLAPSE_MAX_SECONDS);
}

/** 把任意秒数归一到可选档位（1 / 5 / 10 / 30 / 60），非法值回退为默认 10 秒。 */
function normalizeSearchButtonHideSeconds(raw) {
  const num = Number(raw);
  if (!Number.isFinite(num) || num <= 0) return SEARCH_BUTTON_HIDE_DEFAULT_SECONDS;
  if (SEARCH_BUTTON_HIDE_OPTIONS.includes(Math.round(num))) return Math.round(num);
  if (num <= 1) return 1;
  if (num <= 5) return 5;
  if (num <= 10) return 10;
  if (num <= 30) return 30;
  return 60;
}

/** 同步「搜索按钮隐藏」下拉框：开启时显示对应秒数，关闭时显示「关闭」。 */
function syncSearchButtonHideToggle() {
  if (els.searchButtonHideSelect) {
    els.searchButtonHideSelect.value = ui.searchButtonHide ? String(searchButtonHideSeconds()) : 'off';
  }
  // 关闭该功能时，若搜索按钮正被隐藏则立即恢复显示
  if (!ui.searchButtonHide && typeof setSearchButtonHidden === 'function') setSearchButtonHidden(false);
}

/** 当前生效的搜索按钮自动隐藏时间（秒，取可选档位，默认 10 秒）。 */
function searchButtonHideSeconds() {
  return normalizeSearchButtonHideSeconds(ui.searchButtonHideSeconds);
}

/** 归一搜索按钮关闭特效：仅接受 off / blackhole / ascend，其余回退默认黑洞。 */
function normalizeSearchHideEffect(raw) {
  return SEARCH_HIDE_EFFECT_VALUES.includes(raw) ? raw : SEARCH_HIDE_EFFECT_DEFAULT;
}

/** 同步「搜索按钮关闭特效」下拉框。 */
function syncSearchHideEffect() {
  if (!els.searchHideEffectSelect) return;
  els.searchHideEffectSelect.value = normalizeSearchHideEffect(ui.searchHideEffect);
}

/** 同步「搜索按钮图标」输入框内容（默认图标不写入输入框，留空即默认）。 */
function syncSearchButtonIconInput() {
  if (!els.searchButtonIconInput) return;
  const value = normalizeSearchButtonIcon(ui.searchButtonIcon);
  if (document.activeElement !== els.searchButtonIconInput) els.searchButtonIconInput.value = value;
  els.searchButtonIconInput.classList.remove('is-invalid');
  els.searchButtonIconInput.removeAttribute('aria-invalid');
  if (els.searchButtonIconHint) {
    els.searchButtonIconHint.hidden = true;
    els.searchButtonIconHint.textContent = '';
  }
}

/** 搜索结果打开方式已改为下拉框同步。 */

function renderLayoutOptions() {
  const mode = Object.prototype.hasOwnProperty.call(LAYOUT_MODES, ui.layout) ? ui.layout : 'auto';
  if (els.layoutSelect) els.layoutSelect.value = String(mode);
}

/* ---------- 每日必应壁纸图库弹窗（最近 16 天，每行 4 张） ---------- */

function isBingGalleryOpen() {
  return Boolean(els.bingGalleryModal && !els.bingGalleryModal.hidden);
}

/** 用图片标题作为下载文件名：移除文件系统非法字符并限制长度。 */
function sanitizeBingGalleryFilename(title) {
  let name = String(title || '')
    .replace(/[\\/:*?"<>|\u0000-\u001f\u007f]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/[. ]+$/g, '');
  if (name.length > 80) name = name.slice(0, 80).replace(/[. ]+$/g, '').trim();
  return name;
}

function bingGalleryFilenameFor(item, mime) {
  const base =
    sanitizeBingGalleryFilename(item && item.title) ||
    `必应壁纸${item && item.date ? `-${item.date}` : ''}`;
  const type = String(mime || '').toLowerCase();
  let ext = '.jpg';
  if (type.includes('png')) ext = '.png';
  else if (type.includes('webp')) ext = '.webp';
  else if (type.includes('avif')) ext = '.avif';
  return `${base}${ext}`;
}

async function fetchBingGalleryOriginalBlob(item) {
  if (!item || !item.url) throw new Error('缺少原图地址');
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), 45000);
  try {
    const response = await fetch(item.url, {
      cache: 'force-cache',
      credentials: 'omit',
      signal: controller.signal,
    });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const blob = await response.blob();
    if (!blob || !blob.size) throw new Error('原图为空');
    return blob;
  } finally {
    window.clearTimeout(timer);
  }
}

function triggerBingGalleryBlobDownload(blob, filename) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.rel = 'noopener';
  link.style.display = 'none';
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 60000);
}

/** 下载单张壁纸原图：始终请求 UHD 原图，文件名使用图片标题。 */
async function downloadBingGalleryItem(item, button) {
  if (!item || !item.url || (button && button.disabled)) return;
  const label = button ? button.querySelector('.bing-card-download-label') : null;
  if (button) {
    button.disabled = true;
    button.classList.add('is-loading');
    if (label) label.textContent = '下载中…';
  }
  try {
    const blob = await fetchBingGalleryOriginalBlob(item);
    const filename = bingGalleryFilenameFor(item, blob.type);
    triggerBingGalleryBlobDownload(blob, filename);
    toast(`已开始下载：${item.title || filename}`);
  } catch (_) {
    toast('下载失败，请检查网络后重试', true);
  } finally {
    if (button) {
      button.disabled = false;
      button.classList.remove('is-loading');
      if (label) label.textContent = '下载';
    }
  }
}

function buildBingGalleryCard(item, index, activeUrl, dailyUrl) {
  const card = document.createElement('div');
  card.className = 'bing-card';
  card.dataset.index = String(index);
  card.dataset.url = item.url;
  card.setAttribute('role', 'button');
  card.tabIndex = 0;
  const active = Boolean(activeUrl && item.url === activeUrl);
  if (active) card.classList.add('is-active');
  card.setAttribute('aria-pressed', String(active));
  card.setAttribute('aria-label', `${item.date ? `${item.date} ` : ''}${item.title || '必应壁纸'}`);

  const img = document.createElement('img');
  img.className = 'bing-card-image';
  img.src = item.thumbUrl || item.url;
  img.alt = item.title || '必应壁纸';
  img.loading = 'lazy';
  img.decoding = 'async';
  img.draggable = false;
  if (item.date) card.appendChild(makeEl('span', 'bing-card-date', item.date));
  const info = makeEl('span', 'bing-card-info');
  info.appendChild(makeEl('strong', 'bing-card-title', item.title || '必应壁纸'));
  if (item.copyright) info.appendChild(makeEl('span', 'bing-card-desc', item.copyright));
  card.append(img, info);
  if (item.pinned) {
    card.classList.add('is-pinned');
    card.appendChild(makeEl('span', 'bing-card-pin', '已固定'));
  }
  if (active) {
    const check = makeEl('span', 'bing-card-check');
    check.appendChild(svgIcon('i-check'));
    card.appendChild(check);
  }
  // 当前壁纸即最新一日必应壁纸（跟随每日自动更换）时，在图片中央显示「自动更换」
  if (active && dailyUrl && item.url === dailyUrl) {
    card.classList.add('is-auto-daily');
    card.appendChild(makeEl('span', 'bing-card-auto', '自动更换'));
  }
  // 非当前壁纸：鼠标悬浮（或键盘聚焦）时在图片中央显示「切换」
  if (!active) {
    const switchLabel = makeEl('span', 'bing-card-switch', '切换');
    switchLabel.setAttribute('aria-hidden', 'true');
    card.appendChild(switchLabel);
  }

  const downloadBtn = document.createElement('button');
  downloadBtn.type = 'button';
  downloadBtn.className = 'bing-card-download';
  downloadBtn.title = '下载原图';
  downloadBtn.setAttribute('aria-label', `下载原图：${item.title || '必应壁纸'}`);
  downloadBtn.appendChild(svgIcon('i-download'));
  downloadBtn.appendChild(makeEl('span', 'bing-card-download-label', '下载'));
  downloadBtn.addEventListener('click', (event) => {
    event.preventDefault();
    event.stopPropagation();
    void downloadBingGalleryItem(item, downloadBtn);
  });
  card.appendChild(downloadBtn);

  card.addEventListener('click', () => applyBingGallerySelection(item));
  card.addEventListener('keydown', (event) => {
    if (event.target !== card) return;
    if (event.key !== 'Enter' && event.key !== ' ') return;
    event.preventDefault();
    event.stopPropagation();
    applyBingGallerySelection(item);
  });
  return card;
}

function renderBingGalleryModal() {
  if (!els.bingGalleryGrid) return;
  if (els.bingGalleryRefreshBtn) {
    els.bingGalleryRefreshBtn.disabled = bingGalleryLoading;
    els.bingGalleryRefreshBtn.classList.toggle('is-loading', bingGalleryLoading);
    els.bingGalleryRefreshBtn.setAttribute('aria-busy', String(bingGalleryLoading));
    const label = els.bingGalleryRefreshBtn.querySelector('span');
    if (label) label.textContent = bingGalleryLoading ? '抓取中…' : '重新抓取';
  }
  const fresh = bingGalleryCacheIsFresh();
  const items = fresh ? bingGalleryCache.items.slice() : [];
  const have = new Set(items.map((item) => item.url));
  const pinnedItems =
    fresh && Array.isArray(bingGalleryCache.pinned)
      ? bingGalleryCache.pinned.filter((item) => item && item.url && !have.has(item.url))
      : [];
  const dailyUrl = fresh && items.length ? items[0].url : '';
  if (els.bingGalleryPinned && els.bingGalleryPinnedCard) {
    if (pinnedItems.length) {
      const activeUrl = bingGalleryActiveUrl();
      const pinnedFrag = document.createDocumentFragment();
      pinnedItems.forEach((item) =>
        pinnedFrag.appendChild(buildBingGalleryCard(item, -1, activeUrl, dailyUrl)),
      );
      els.bingGalleryPinnedCard.replaceChildren(pinnedFrag);
      els.bingGalleryPinned.hidden = false;
    } else {
      els.bingGalleryPinnedCard.replaceChildren();
      els.bingGalleryPinned.hidden = true;
    }
  }
  const errorText = els.bingGalleryErrorText;
  if (els.bingGalleryError) els.bingGalleryError.hidden = true;
  if (els.bingGalleryStatus) {
    els.bingGalleryStatus.hidden = true;
    els.bingGalleryStatus.textContent = '';
  }
  if (bingGalleryLoading && !items.length) {
    if (els.bingGalleryStatus) {
      els.bingGalleryStatus.hidden = false;
      els.bingGalleryStatus.textContent = '正在抓取最近 16 天的必应壁纸…';
    }
    const frag = document.createDocumentFragment();
    for (let i = 0; i < BING_GALLERY_SIZE; i += 1) {
      frag.appendChild(makeEl('div', 'bing-card bing-card-skeleton'));
    }
    els.bingGalleryGrid.replaceChildren(frag);
    return;
  }
  if (!items.length) {
    els.bingGalleryGrid.replaceChildren();
    if (bingGalleryError) {
      if (errorText) errorText.textContent = bingGalleryError;
      if (els.bingGalleryError) els.bingGalleryError.hidden = false;
    } else if (!bingGalleryLoading) {
      if (els.bingGalleryStatus) {
        els.bingGalleryStatus.hidden = false;
        els.bingGalleryStatus.textContent = '暂无壁纸数据，请点击重新抓取。';
      }
    }
    return;
  }
  const activeUrl = bingGalleryActiveUrl();
  const frag = document.createDocumentFragment();
  items.forEach((item, index) => frag.appendChild(buildBingGalleryCard(item, index, activeUrl, dailyUrl)));
  els.bingGalleryGrid.replaceChildren(frag);
}

async function loadBingGalleryModal({ force = false, notify = false } = {}) {
  if (bingGalleryLoading) return;
  bingGalleryLoading = true;
  bingGalleryError = '';
  const seq = ++bingGalleryRequestSeq;
  renderBingGalleryModal();
  let items = null;
  try {
    items = await ensureBingGalleryLoaded({ force });
  } catch (_) {
    items = null;
  }
  if (seq !== bingGalleryRequestSeq) return;
  bingGalleryLoading = false;
  const ok = Boolean(items && items.length);
  if (!ok) {
    bingGalleryError = '抓取最新必应壁纸失败，请检查网络后重试。';
  }
  if (isBingGalleryOpen()) renderBingGalleryModal();
  // 手动点击「重新抓取」：顶部轻提示简洁反馈抓取结果
  if (notify) {
    if (ok) toast(`已更新 ${items.length} 张必应壁纸`);
    else toast('抓取失败，请检查网络后重试', true);
  }
}

/** 打开「每日壁纸」16 天壁纸选择弹窗：当天已成功抓取则直接用本地缓存，否则抓取并缓存。 */
function openBingGalleryModal() {
  if (!els.bingGalleryModal) return;
  bingGalleryReturnFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
  if (els.bingGalleryBackdrop) els.bingGalleryBackdrop.hidden = false;
  els.bingGalleryModal.hidden = false;
  if (bingGalleryCacheIsFresh()) {
    renderBingGalleryModal();
    window.setTimeout(() => {
      if (isBingGalleryOpen() && els.bingGalleryClose) els.bingGalleryClose.focus({ preventScroll: true });
    }, 40);
    return;
  }
  bingGalleryError = '';
  void loadBingGalleryModal();
  window.setTimeout(() => {
    if (isBingGalleryOpen() && els.bingGalleryClose) els.bingGalleryClose.focus({ preventScroll: true });
  }, 40);
}

function closeBingGalleryModal({ restoreFocus = true } = {}) {
  if (!isBingGalleryOpen()) return;
  els.bingGalleryModal.hidden = true;
  if (els.bingGalleryBackdrop) els.bingGalleryBackdrop.hidden = true;
  const target = bingGalleryReturnFocus;
  bingGalleryReturnFocus = null;
  if (restoreFocus && target && document.contains(target) && typeof target.focus === 'function') {
    target.focus({ preventScroll: true });
  }
}

/** 图库当前选中状态：仅当前壁纸为「每日壁纸」时才选中对应图片；其它壁纸（预设 / 自定义）时全部取消选中。 */
function bingGalleryActiveUrl() {
  if (ui.wallpaperId !== BING_WALLPAPER_ID) return '';
  return bingSelectedWallpaperUrl();
}

/** 从 16 天图库中选择壁纸：选中当日最新图时恢复「跟随每日壁纸」，选中历史日期则固定为该图。 */
function applyBingGallerySelection(item) {
  if (!item) return;
  const pick = normalizeBingPick({
    date: item.date,
    url: item.url,
    title: item.title,
    copyright: item.copyright,
  });
  if (!pick) return;
  const dailyUrl = bingWallpaperState && bingWallpaperState.url ? bingWallpaperState.url : '';
  ui.bingPick = dailyUrl && item.url === dailyUrl ? null : pick;
  ui.wallpaperId = BING_WALLPAPER_ID;
  applyWallpaper(true);
  persistUiNow();
  renderWallpaperGrid();
  closeBingGalleryModal({ restoreFocus: false });
  toast(`壁纸已切换：${item.title || '每日壁纸'}`);
}

/** 打开「自定义壁纸」弹窗：选择本地图片或填入在线链接。 */
function openCustomWallModal() {
  if (!els.customWallModal) return;
  customWallReturnFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
  updateCustomWallRow();
  if (els.wallpaperUrlInput) {
    els.wallpaperUrlInput.classList.remove('is-invalid');
    els.wallpaperUrlInput.removeAttribute('aria-invalid');
  }
  if (els.customWallBackdrop) els.customWallBackdrop.hidden = false;
  els.customWallModal.hidden = false;
  window.setTimeout(() => {
    if (!els.customWallModal.hidden && els.wallpaperUrlInput) {
      els.wallpaperUrlInput.focus({ preventScroll: true });
      if (isWallpaperUrl(ui.customWallpaper || '')) els.wallpaperUrlInput.select();
    }
  }, 40);
}

function closeCustomWallModal({ restoreFocus = true } = {}) {
  if (!els.customWallModal || els.customWallModal.hidden) return;
  els.customWallModal.hidden = true;
  if (els.customWallBackdrop) els.customWallBackdrop.hidden = true;
  if (els.wallpaperUrlInput) {
    els.wallpaperUrlInput.classList.remove('is-invalid');
    els.wallpaperUrlInput.removeAttribute('aria-invalid');
  }
  const target = customWallReturnFocus;
  customWallReturnFocus = null;
  if (restoreFocus && target && document.contains(target) && typeof target.focus === 'function') {
    target.focus({ preventScroll: true });
  }
}

function updateCustomWallRow() {
  const custom = ui.customWallpaper;
  if (els.customWallCurrent) els.customWallCurrent.hidden = !custom;
  if (els.customWallLabel) {
    if (!custom) {
      els.customWallLabel.textContent = '';
    } else if (isWallpaperUrl(custom)) {
      let host = '';
      try {
        host = new URL(custom).hostname;
      } catch (_) {
        host = '';
      }
      els.customWallLabel.textContent = host ? `已添加链接壁纸（${host}）` : '已添加链接壁纸';
    } else {
      els.customWallLabel.textContent = '已添加本地壁纸';
    }
  }
  if (els.customWallStatus) {
    els.customWallStatus.textContent = !custom ? '未设置' : isWallpaperUrl(custom) ? '当前：图片链接' : '当前：本地图片';
  }
  if (els.customWallHint) {
    els.customWallHint.textContent = ui.compressWallpaper
      ? '本地图片会先等比压缩为 JPEG（最大边 2560px）再保存到本机，不会上传网络；图片链接直接作为壁纸（无需下载），填好后点击「应用链接」或按回车。支持 JPG / PNG / WebP / AVIF / GIF。'
      : '本地图片按原图保存到本机（可在「背景设置 → 压缩背景图片」中开启压缩），不会上传网络；图片链接直接作为壁纸（无需下载），填好后点击「应用链接」或按回车。支持 JPG / PNG / WebP / AVIF / GIF。';
  }
  if (els.wallpaperUrlInput && document.activeElement !== els.wallpaperUrlInput) {
    els.wallpaperUrlInput.value = isWallpaperUrl(custom) ? custom : '';
    els.wallpaperUrlInput.classList.remove('is-invalid');
    els.wallpaperUrlInput.removeAttribute('aria-invalid');
  }
}

/** 校验图片链接是否真能加载出图片（不依赖 CORS，仅用于应用前提示错误）。 */
function verifyWallpaperImageUrl(url) {
  return new Promise((resolve, reject) => {
    const image = new Image();
    let settled = false;
    const finish = (ok, message) => {
      if (settled) return;
      settled = true;
      window.clearTimeout(timer);
      image.onload = null;
      image.onerror = null;
      if (ok) resolve();
      else reject(new Error(message));
    };
    const timer = window.setTimeout(() => finish(false, '加载超时，请检查链接或网络'), 8000);
    image.onload = () => finish(image.naturalWidth > 0 && image.naturalHeight > 0, '无法解析该图片');
    image.onerror = () => finish(false, '无法加载图片，请检查链接是否可直接访问');
    image.src = url;
  });
}

async function handleWallpaperUrlApply() {
  const input = els.wallpaperUrlInput;
  if (!input) return;
  const raw = input.value.trim();
  const url = normalizeWallpaperUrl(raw);
  const markInvalid = (message) => {
    input.classList.add('is-invalid');
    input.setAttribute('aria-invalid', 'true');
    toast(message, true);
  };
  if (!raw) {
    markInvalid('请先填写图片链接');
    input.focus();
    return;
  }
  if (!url) {
    markInvalid('图片链接无效：请输入以 http:// 或 https:// 开头的地址');
    input.focus();
    return;
  }
  const button = els.wallpaperUrlApplyBtn;
  if (button) {
    if (button.disabled) return;
    button.disabled = true;
    button.textContent = '应用中…';
  }
  try {
    await verifyWallpaperImageUrl(url);
    input.value = url;
    input.classList.remove('is-invalid');
    input.removeAttribute('aria-invalid');
    ui.customWallpaper = url;
    ui.wallpaperId = 'custom';
    applyWallpaper(true);
    await persistUiNow();
    renderWallpaperGrid();
    closeCustomWallModal({ restoreFocus: false });
    toast('已应用链接壁纸');
  } catch (error) {
    markInvalid(`图片链接不可用：${error && error.message ? error.message : '加载失败'}`);
  } finally {
    if (button) {
      button.disabled = false;
      button.textContent = '应用链接';
    }
  }
}

function renderWallpaperGrid() {
  const tiles = [];

  const addTile = (id, name, backgroundImage, upload = false) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'wallpaper-tile';
    const active = ui.wallpaperId === id;
    if (active) button.classList.add('is-active');
    button.setAttribute('aria-pressed', String(active));
    button.setAttribute('aria-label', `使用壁纸：${name}`);
    button.title = name;

    if (upload) {
      button.classList.add('is-upload');
      button.appendChild(svgIcon('i-upload'));
      const label = makeEl('span', 'wallpaper-name', '自定义壁纸');
      button.appendChild(label);
    } else {
      if (id === BING_WALLPAPER_ID) {
        button.classList.add('is-daily');
        const currentBingTitle = bingSelectedWallpaperTitle();
        const pick = normalizeBingPick(ui.bingPick);
        button.title = pick && pick.date
          ? `${name} · ${pick.date}${currentBingTitle ? ` · ${currentBingTitle}` : ''}`
          : currentBingTitle
            ? `${name} · ${currentBingTitle}`
            : name;
      }
      button.style.backgroundImage = `url("${backgroundImage.replace(/"/g, '%22')}")`;
      const nameNode = makeEl('span', 'wallpaper-name', name);
      const check = makeEl('span', 'wallpaper-check');
      check.appendChild(svgIcon('i-check'));
      button.append(nameNode, check);
    }

    if (upload) {
      button.title = '自定义壁纸（点击添加本地图片或图片链接）';
    } else if (id === 'custom' && active) {
      button.title = '我的壁纸（点击管理：更换 / 删除自定义壁纸）';
    }

    button.addEventListener('click', () => {
      if (upload) {
        openCustomWallModal();
        return;
      }
      if (id === BING_WALLPAPER_ID) {
        openBingGalleryModal();
        return;
      }
      selectWallpaper(id);
    });
    tiles.push(button);
  };

  WALLPAPERS.forEach((item) => {
    const backgroundImage = item.id === BING_WALLPAPER_ID ? bingSelectedWallpaperUrl() : assetUrl(item.file);
    addTile(item.id, item.name, backgroundImage);
  });
  if (ui.customWallpaper) {
    addTile('custom', '我的壁纸', ui.customWallpaper);
  } else {
    addTile('upload', '自定义壁纸', '', true);
  }

  // 壁纸选择固定单行显示；数量超过上限时折叠其余壁纸，可通过“展开全部 / 收起”切换
  const total = tiles.length;
  const canFold = total > WALLPAPER_COLLAPSED_LIMIT;
  const visible = !wallpapersExpanded && canFold ? tiles.slice(0, WALLPAPER_COLLAPSED_LIMIT) : tiles;
  els.wallpaperGrid.classList.toggle('is-expanded', wallpapersExpanded);
  els.wallpaperGrid.classList.toggle('is-collapsed', !wallpapersExpanded && canFold);
  els.wallpaperGrid.replaceChildren(...visible);

  if (els.wallpaperToggleBtn) {
    els.wallpaperToggleBtn.hidden = !canFold;
    els.wallpaperToggleBtn.textContent = wallpapersExpanded ? '收起' : `展开全部（+${total - WALLPAPER_COLLAPSED_LIMIT}）`;
    els.wallpaperToggleBtn.setAttribute('aria-expanded', String(wallpapersExpanded));
  }
  updateCustomWallRow();
}

function selectWallpaper(id) {
  if (id === 'custom' && !ui.customWallpaper) {
    openCustomWallModal();
    return;
  }
  if (ui.wallpaperId === id) {
    if (id === BING_WALLPAPER_ID) void refreshBingWallpaper();
    // 已选中的自定义壁纸缩略图：再次点击打开自定义壁纸弹窗（内含当前壁纸信息、更换与删除）
    if (id === 'custom') openCustomWallModal();
    return;
  }
  ui.wallpaperId = id;
  applyWallpaper(true);
  persistUiNow();
  renderWallpaperGrid();
  if (isBingGalleryOpen()) renderBingGalleryModal();
  toast(`壁纸已切换：${wallpaperName(id)}`);
  if (id === BING_WALLPAPER_ID) void refreshBingWallpaper();
}

function cycleWallpaper() {
  const ids = WALLPAPERS.map((item) => item.id);
  if (ui.customWallpaper) ids.push('custom');
  const index = ids.indexOf(ui.wallpaperId);
  const nextId = ids[(index + 1 + ids.length) % ids.length];
  ui.wallpaperId = nextId;
  applyWallpaper(true);
  persistUiNow();
  renderWallpaperGrid();
  if (isBingGalleryOpen()) renderBingGalleryModal();
  toast(`壁纸已切换：${wallpaperName(nextId)}`);
}

/* ------------------------------ 网站 Logo ------------------------------ */

function normalizeHexColor(value, fallback = '#000000') {
  if (typeof value !== 'string') return fallback;
  const raw = value.trim().toLowerCase();
  if (/^#[0-9a-f]{6}$/.test(raw)) return raw;
  if (/^#[0-9a-f]{3}$/.test(raw)) return `#${raw[1]}${raw[1]}${raw[2]}${raw[2]}${raw[3]}${raw[3]}`;
  return fallback;
}

function hexToRgba(hex, alpha) {
  const color = normalizeHexColor(hex, '#000000');
  const r = parseInt(color.slice(1, 3), 16);
  const g = parseInt(color.slice(3, 5), 16);
  const b = parseInt(color.slice(5, 7), 16);
  const a = clamp(Number(alpha) || 0, 0, 1);
  return `rgba(${r}, ${g}, ${b}, ${Math.round(a * 1000) / 1000})`;
}

function applyBrandStyles() {
  const title = els.brandTextTitle;
  const subtitle = els.brandTextSubtitle;
  const titleColor = normalizeHexColor(ui.brandTitleColor, DEFAULT_UI.brandTitleColor);
  const subtitleColor = normalizeHexColor(ui.brandSubtitleColor, DEFAULT_UI.brandSubtitleColor);
  if (title) title.style.color = titleColor;
  if (subtitle) subtitle.style.color = subtitleColor;
  const bgColor = normalizeHexColor(ui.brandBgColor, DEFAULT_UI.brandBgColor);
  const transparency = clamp(Math.round(Number(ui.brandBgTransparency)), 0, 100);
  const bg = hexToRgba(bgColor, (100 - transparency) / 100);
  if (els.brandLogoBtn) els.brandLogoBtn.style.backgroundColor = bg;
  // 设置中心的 Logo 预览同步显示背景色与透明度
  if (els.logoPreview) els.logoPreview.style.backgroundColor = bg;
}

function renderBrandStyleUi() {
  applyBrandStyles();
  const setColorUi = (input, valueEl, value, fallback) => {
    const color = normalizeHexColor(value, fallback);
    if (input) input.value = color;
    if (valueEl) valueEl.textContent = color;
  };
  setColorUi(els.brandTitleColorInput, els.brandTitleColorValue, ui.brandTitleColor, DEFAULT_UI.brandTitleColor);
  setColorUi(els.brandSubtitleColorInput, els.brandSubtitleColorValue, ui.brandSubtitleColor, DEFAULT_UI.brandSubtitleColor);
  setColorUi(els.brandBgColorInput, els.brandBgColorValue, ui.brandBgColor, DEFAULT_UI.brandBgColor);
  const transparency = clamp(Math.round(Number(ui.brandBgTransparency)), 0, 100);
  if (els.brandBgTransparencyRange) {
    els.brandBgTransparencyRange.value = String(transparency);
    els.brandBgTransparencyRange.style.setProperty('--pct', `${transparency}%`);
    els.brandBgTransparencyRange.setAttribute('aria-valuetext', `${transparency}%`);
  }
  if (els.brandBgTransparencyValue) els.brandBgTransparencyValue.textContent = `${transparency}%`;
}

function currentLogoSrc() {
  return ui.customLogo || assetUrl(DEFAULT_LOGO);
}

function applyLogo() {
  const src = currentLogoSrc();
  if (els.brandLogo.getAttribute('src') !== src) els.brandLogo.src = src;
  if (els.adminBrandLogo && els.adminBrandLogo.getAttribute('src') !== src) els.adminBrandLogo.src = src;
  if (els.logoPreview && els.logoPreview.getAttribute('src') !== src) els.logoPreview.src = src;
  if (els.faviconLink && els.faviconLink.getAttribute('href') !== src) els.faviconLink.setAttribute('href', src);
}

function renderLogoUi() {
  applyLogo();
  if (els.logoResetBtn) els.logoResetBtn.disabled = !ui.customLogo;
  if (els.logoUrlInput) {
    const value = ui.customLogo && /^https?:/i.test(ui.customLogo) ? ui.customLogo : '';
    if (document.activeElement !== els.logoUrlInput) els.logoUrlInput.value = value;
  }
}

function setCustomLogo(value) {
  ui.customLogo = normalizeImageUrl(value);
  applyLogo();
  renderLogoUi();
  return persistUiNow();
}

function resetLogo() {
  if (!ui.customLogo) return;
  ui.customLogo = null;
  applyLogo();
  renderLogoUi();
  persistUiNow();
  toast('已恢复默认 Logo');
}

function applyClockVisibility() {
  const showClock = ui.showClock !== false;
  const showDate = ui.showDate !== false;
  els.body.classList.toggle('hide-clock-time', !showClock);
  els.body.classList.toggle('hide-clock-date', !showDate);
  els.body.classList.toggle('hide-clock', !showClock && !showDate);
}

function applyUiState({ animateWallpaper = false } = {}) {
  applyClockVisibility();
  applyOverlayAndBlur();
  applyNavAnimDuration();
  applySearchOffset();
  applyWallpaper(animateWallpaper);
  applyLogo();
  renderBrandStyleUi();
  renderSearchSubmitIcon();
  renderAppearanceControls();
  renderLayoutOptions();
  renderLogoUi();
  renderWallpaperGrid();
  renderEngineUi();
}

/* ---------------------------------- 时钟 ---------------------------------- */

const WEEKDAYS = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'];
const EN_WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const EN_MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/* ---------- 首页左上角时钟与日期：字体大小 / 样式 / 特效（与全屏时钟偏好分开保存） ---------- */

const HOME_DISPLAY_PREF_KEY = 'inewtab.homeClockDatePrefs.v1';
const HOME_FONT_MIN = 0.2;
const HOME_FONT_MAX = 3;
const HOME_FONT_DEFAULT_CLOCK = 2;
const HOME_FONT_DEFAULT_DATE = 1.5;

// 时钟样式：显示格式（下拉选择）
const HOME_CLOCK_STYLES = [
  { id: 'h24', label: '24 小时制（09:05）' },
  { id: 'h24-np', label: '24 小时制不补零（9:05）' },
  { id: 'h12', label: '12 小时制（9:05 AM）' },
  { id: 'h24s', label: '24 小时制带秒（09:05:30）' },
  { id: 'h12s', label: '12 小时制带秒（9:05:30 AM）' },
  { id: 'cn', label: '中文时段（上午 9:05）' },
  { id: 'cn-s', label: '中文时段带秒（上午 9:05:30）' },
];

// 时钟特效：冒号闪烁 / 呼吸 / 辉光 / 霓虹 / 彩虹 / 扫光 / 心跳（下拉选择）
const HOME_CLOCK_EFFECTS = [
  { id: 'none', label: '无' },
  { id: 'colon-blink', label: '冒号闪烁（每秒消失 / 显示）' },
  { id: 'colon-fade', label: '冒号呼吸（缓缓淡入淡出）' },
  { id: 'glow', label: '呼吸辉光' },
  { id: 'neon', label: '霓虹闪烁' },
  { id: 'rainbow', label: '彩虹流转' },
  { id: 'shine', label: '金属扫光' },
  { id: 'pulse', label: '秒跳心跳' },
];

// 日期样式：常见日期格式（下拉选择）
const HOME_DATE_STYLES = [
  { id: 'md-week', label: '默认（12月21日 周一）' },
  { id: 'ymd-week', label: '完整日期与星期（2026年12月21日 周一）' },
  { id: 'ymd', label: '完整日期（2026年12月21日）' },
  { id: 'md', label: '仅月日（12月21日）' },
  { id: 'md-dash', label: '数字月日（12-21 周一）' },
  { id: 'dot-week', label: '点分日期（2026.12.21 周一）' },
  { id: 'slash', label: '斜杠日期（2026/12/21）' },
  { id: 'dash', label: '短横线日期（2026-12-21）' },
  { id: 'week', label: '仅星期（周一）' },
  { id: 'en', label: '英文日期（Mon, Dec 21）' },
];

// 日期特效：呼吸 / 柔光 / 彩虹 / 扫光 / 霓虹 / 浮动（下拉选择）
const HOME_DATE_EFFECTS = [
  { id: 'none', label: '无' },
  { id: 'breathe', label: '呼吸明暗' },
  { id: 'glow', label: '柔光呼吸' },
  { id: 'rainbow', label: '彩虹流转' },
  { id: 'shine', label: '扫光掠过' },
  { id: 'neon', label: '霓虹闪烁' },
  { id: 'float', label: '轻盈浮动' },
];

/* ---------- 首页右上角名言警句（页面工具）：内置 50 句 / 自定义 / txt 导入 / 样式 ---------- */

const QUOTE_FONT_MIN = 0.6;
const QUOTE_FONT_MAX = 1.6;
const QUOTE_FONT_DEFAULT = 0.95;
const QUOTE_COLOR_DEFAULT = '#ffffff';
const QUOTE_BG_DEFAULT_COLOR = '#0b1422';
const QUOTE_BORDER_DEFAULT_COLOR = '#ffffff';
const QUOTE_BORDER_WIDTHS = [1, 2, 3, 4];
const QUOTE_API_TIMEOUT_MS = 8000;
const QUOTE_API_MAX_URL_LENGTH = 2048;
const QUOTE_API_KEYS = ['hitokoto', 'quote', 'content', 'text', 'sentence', 'saying', 'q', 'joke', 'word', 'message', 'data', 'result', 'results', 'items'];
const QUOTE_TEXT_SHADOW_DEFAULT = 'soft';
const QUOTE_TEXT_SHADOW_VALUES = {
  none: 'none',
  soft: '0 1px 8px rgba(0, 0, 0, 0.32)',
  medium: '0 2px 10px rgba(0, 0, 0, 0.55)',
  strong: '0 2px 14px rgba(0, 0, 0, 0.75), 0 1px 3px rgba(0, 0, 0, 0.6)',
};
// 名言内容字数上限可选档位；自定义内容按当前档位校验，存储最多保留 40 字（切换档位不丢失已保存内容）
const QUOTE_LENGTH_OPTIONS = [20, 25, 30, 35, 40];
const QUOTE_LENGTH_DEFAULT = 20;
const QUOTE_STORED_MAX_LENGTH = 40;
const QUOTE_DISPLAY_MAX_CHARS = 40; // 首页「一言」显示超过 40 字时截断并追加省略号
const QUOTE_WRAP_PRESETS = {
  corner: { open: '「', close: '」' },
  curly: { open: '“', close: '”' },
  double: { open: '『', close: '』' },
};
const QUOTE_WRAP_STYLES = ['corner', 'curly', 'double', 'custom'];
const QUOTE_WRAP_SYMBOL_MAX = 2;
const QUOTE_MAX_COUNT = 500;
const QUOTE_IMPORT_MAX_BYTES = 512 * 1024;
const QUOTE_COPY_TIP_HIDE_DELAY_MS = 260; // 移出后短暂延迟隐藏，便于从名言移到 tooltip 上
const QUOTE_COPY_TIP_COPIED_MS = 1800; // 「已复制」提示停留时间

// 内置 50 句名言警句（每句均不超过 20 个字，含标点）
const QUOTE_BUILTIN = [
  '千里之行，始于足下。',
  '学而不思则罔，思而不学则殆。',
  '己所不欲，勿施于人。',
  '天行健，君子以自强不息。',
  '地势坤，君子以厚德载物。',
  '海内存知己，天涯若比邻。',
  '长风破浪会有时，直挂云帆济沧海。',
  '山重水复疑无路，柳暗花明又一村。',
  '纸上得来终觉浅，绝知此事要躬行。',
  '问渠那得清如许？为有源头活水来。',
  '路漫漫其修远兮，吾将上下而求索。',
  '有志者事竟成，苦心人天不负。',
  '少壮不努力，老大徒伤悲。',
  '黑发不知勤学早，白首方悔读书迟。',
  '读书破万卷，下笔如有神。',
  '业精于勤，荒于嬉；行成于思，毁于随。',
  '不积跬步，无以至千里。',
  '不积小流，无以成江海。',
  '锲而不舍，金石可镂。',
  '精诚所至，金石为开。',
  '宝剑锋从磨砺出，梅花香自苦寒来。',
  '不经一番寒彻骨，怎得梅花扑鼻香。',
  '天生我材必有用，千金散尽还复来。',
  '会当凌绝顶，一览众山小。',
  '欲穷千里目，更上一层楼。',
  '沉舟侧畔千帆过，病树前头万木春。',
  '不畏浮云遮望眼，只缘身在最高层。',
  '千磨万击还坚劲，任尔东西南北风。',
  '粉骨碎身浑不怕，要留清白在人间。',
  '落红不是无情物，化作春泥更护花。',
  '春蚕到死丝方尽，蜡炬成灰泪始干。',
  '衣带渐宽终不悔，为伊消得人憔悴。',
  '海阔凭鱼跃，天高任鸟飞。',
  '一寸光阴一寸金，寸金难买寸光阴。',
  '莫等闲，白了少年头，空悲切。',
  '少年易老学难成，一寸光阴不可轻。',
  '盛年不重来，一日难再晨。',
  '及时当勉励，岁月不待人。',
  '勿以恶小而为之，勿以善小而不为。',
  '静以修身，俭以养德。',
  '淡泊以明志，宁静以致远。',
  '言必信，行必果。',
  '三人行，必有我师焉。',
  '温故而知新，可以为师矣。',
  '知之为知之，不知为不知，是知也。',
  '敏而好学，不耻下问。',
  '学如逆水行舟，不进则退。',
  '书山有路勤为径，学海无涯苦作舟。',
  '日日行，不怕千万里；常常做，不怕千万事。',
  '天下兴亡，匹夫有责。',
];

const QUOTE_DEFAULTS = {
  enabled: true,
  fontSize: QUOTE_FONT_DEFAULT,
  color: QUOTE_COLOR_DEFAULT,
  bgEnabled: false,
  bgColor: QUOTE_BG_DEFAULT_COLOR,
  borderEnabled: false,
  borderColor: QUOTE_BORDER_DEFAULT_COLOR,
  borderWidth: 1,
  textShadow: QUOTE_TEXT_SHADOW_DEFAULT,
  apiEnabled: false,
  apiUrl: '',
  maxLength: QUOTE_LENGTH_DEFAULT,
  wrapStyle: 'corner',
  wrapOpen: '「',
  wrapClose: '」',
  lines: 1,
  rotation: 'daily',
  customQuotes: [],
};

/** 清理自定义包裹符号：去掉换行 / 首尾空白，最多保留 2 个字符；为空时回退默认符号。 */
function sanitizeQuoteWrapSymbol(raw, fallback) {
  const value = typeof raw === 'string' ? raw.replace(/[\r\n\t]+/g, ' ').trim() : '';
  if (!value) return fallback;
  const chars = Array.from(value);
  return chars.slice(0, QUOTE_WRAP_SYMBOL_MAX).join('');
}

/** 解析当前生效的包裹符号（预设或自定义）。 */
function resolveQuoteWrap(q = homeDisplayPrefs.quote) {
  if (q.wrapStyle === 'custom') {
    return {
      open: sanitizeQuoteWrapSymbol(q.wrapOpen, QUOTE_WRAP_PRESETS.corner.open),
      close: sanitizeQuoteWrapSymbol(q.wrapClose, QUOTE_WRAP_PRESETS.corner.close),
    };
  }
  return QUOTE_WRAP_PRESETS[q.wrapStyle] || QUOTE_WRAP_PRESETS.corner;
}

function sanitizeQuoteApiUrl(raw) {
  const value = typeof raw === 'string' ? raw.trim() : '';
  if (!value || value.length > QUOTE_API_MAX_URL_LENGTH) return '';
  try {
    const url = new URL(value);
    if (url.protocol !== 'http:' && url.protocol !== 'https:') return '';
    return url.href;
  } catch (_) {
    return '';
  }
}

function sanitizeQuoteColor(raw, fallback = QUOTE_COLOR_DEFAULT) {
  const value = typeof raw === 'string' ? raw.trim().toLowerCase() : '';
  return /^#[0-9a-f]{6}$/.test(value) ? value : fallback;
}

function sanitizeQuoteList(raw) {
  if (!Array.isArray(raw)) return [];
  const seen = new Set();
  const list = [];
  raw.forEach((item) => {
    if (typeof item !== 'string') return;
    const text = item.replace(/\s+/g, ' ').trim();
    if (!text || Array.from(text).length > QUOTE_STORED_MAX_LENGTH || seen.has(text)) return;
    seen.add(text);
    list.push(text);
  });
  return list.slice(0, QUOTE_MAX_COUNT);
}

function sanitizeQuotePrefs(raw) {
  const src = raw && typeof raw === 'object' ? raw : {};
  const fontSize = Number(src.fontSize);
  const apiUrl = sanitizeQuoteApiUrl(src.apiUrl);
  const borderWidth = Number(src.borderWidth);
  const rawMaxLength = Number(src.maxLength);
  const maxLength = QUOTE_LENGTH_OPTIONS.includes(rawMaxLength) ? rawMaxLength : QUOTE_LENGTH_DEFAULT;
  const wrapStyle = QUOTE_WRAP_STYLES.includes(src.wrapStyle) ? src.wrapStyle : QUOTE_DEFAULTS.wrapStyle;
  const textShadow =
    typeof src.textShadow === 'string' && Object.prototype.hasOwnProperty.call(QUOTE_TEXT_SHADOW_VALUES, src.textShadow)
      ? src.textShadow
      : QUOTE_TEXT_SHADOW_DEFAULT;
  return {
    enabled: src.enabled !== false,
    fontSize:
      Number.isFinite(fontSize) && fontSize >= QUOTE_FONT_MIN && fontSize <= QUOTE_FONT_MAX
        ? Math.round(fontSize * 100) / 100
        : QUOTE_DEFAULTS.fontSize,
    color: sanitizeQuoteColor(src.color),
    bgEnabled: src.bgEnabled === true,
    bgColor: sanitizeQuoteColor(src.bgColor, QUOTE_BG_DEFAULT_COLOR),
    borderEnabled: src.borderEnabled === true,
    borderColor: sanitizeQuoteColor(src.borderColor, QUOTE_BORDER_DEFAULT_COLOR),
    borderWidth: QUOTE_BORDER_WIDTHS.includes(borderWidth) ? borderWidth : QUOTE_BORDER_WIDTHS[0],
    textShadow,
    apiEnabled: src.apiEnabled === true && Boolean(apiUrl),
    apiUrl,
    maxLength,
    wrapStyle,
    wrapOpen: sanitizeQuoteWrapSymbol(src.wrapOpen, QUOTE_DEFAULTS.wrapOpen),
    wrapClose: sanitizeQuoteWrapSymbol(src.wrapClose, QUOTE_DEFAULTS.wrapClose),
    lines: Number(src.lines) === 2 ? 2 : 1,
    rotation: src.rotation === 'random' ? 'random' : 'daily',
    customQuotes: sanitizeQuoteList(src.customQuotes),
  };
}

// 运行时展示状态（不持久化，换日 / 换列表 / 点击换一句时更新）
const quoteState = {
  listRef: null,
  index: -1,
  text: '',
  dayKey: '',
  apiText: '',
  apiUrl: '',
  apiLoading: false,
  apiError: '',
  apiRequestId: 0,
};

// 名言悬停复制 tooltip 的运行时状态（不持久化）
const quoteCopyTipState = {
  hovered: false,
  copied: false,
  hideTimer: 0,
  resetTimer: 0,
};

const HOME_DISPLAY_DEFAULTS = {
  clock: { fontSize: HOME_FONT_DEFAULT_CLOCK, style: 'h24', effect: 'none' },
  date: { fontSize: HOME_FONT_DEFAULT_DATE, style: 'md-week', effect: 'none' },
};

function sanitizeHomeDisplayPart(raw, defaults, styles, effects) {
  const src = raw && typeof raw === 'object' ? raw : {};
  const fontSize = Number(src.fontSize);
  return {
    fontSize:
      Number.isFinite(fontSize) && fontSize >= HOME_FONT_MIN && fontSize <= HOME_FONT_MAX
        ? Math.round(fontSize * 100) / 100
        : defaults.fontSize,
    style: styles.some((item) => item.id === src.style) ? src.style : defaults.style,
    effect: effects.some((item) => item.id === src.effect) ? src.effect : defaults.effect,
  };
}

function loadHomeDisplayPrefs() {
  let raw = null;
  try {
    raw = JSON.parse(localStorage.getItem(HOME_DISPLAY_PREF_KEY) || 'null');
  } catch (_) {
    raw = null;
  }
  return {
    clock: sanitizeHomeDisplayPart(raw && raw.clock, HOME_DISPLAY_DEFAULTS.clock, HOME_CLOCK_STYLES, HOME_CLOCK_EFFECTS),
    date: sanitizeHomeDisplayPart(raw && raw.date, HOME_DISPLAY_DEFAULTS.date, HOME_DATE_STYLES, HOME_DATE_EFFECTS),
    quote: sanitizeQuotePrefs(raw && raw.quote),
  };
}

let homeDisplayPrefs = loadHomeDisplayPrefs();

function saveHomeDisplayPrefs() {
  try {
    localStorage.setItem(HOME_DISPLAY_PREF_KEY, JSON.stringify(homeDisplayPrefs));
  } catch (_) {
    /* 本地存储不可用时仅本次生效 */
  }
}

function homeClockStyleHasSeconds(styleId) {
  return styleId === 'h24s' || styleId === 'h12s' || styleId === 'cn-s';
}

// 拆解首页时钟文本：小时 / 分钟 / 秒 / 上午下午（中文） / AM·PM（英文 12 小时制）
function homeClockParts(now, styleId) {
  const h24 = now.getHours();
  const h12 = h24 % 12 || 12;
  const is12 = styleId === 'h12' || styleId === 'h12s';
  const isCn = styleId === 'cn' || styleId === 'cn-s';
  const hasSeconds = homeClockStyleHasSeconds(styleId);
  const noPadHour = styleId === 'h24-np' || is12 || isCn;
  const hour = noPadHour ? String(is12 || isCn ? h12 : h24) : pad2(h24);
  return {
    hour,
    minute: pad2(now.getMinutes()),
    second: pad2(now.getSeconds()),
    periodPre: isCn ? (h24 < 12 ? '上午' : '下午') : '',
    periodPost: is12 ? (h24 < 12 ? 'AM' : 'PM') : '',
    hasSeconds,
  };
}

function formatHomeDate(now, styleId) {
  const y = now.getFullYear();
  const m = now.getMonth() + 1;
  const d = now.getDate();
  const w = WEEKDAYS[now.getDay()];
  switch (styleId) {
    case 'ymd-week':
      return `${y}年${m}月${d}日 ${w}`;
    case 'ymd':
      return `${y}年${m}月${d}日`;
    case 'md':
      return `${m}月${d}日`;
    case 'md-dash':
      return `${pad2(m)}-${pad2(d)} ${w}`;
    case 'dot-week':
      return `${y}.${pad2(m)}.${pad2(d)} ${w}`;
    case 'slash':
      return `${y}/${pad2(m)}/${pad2(d)}`;
    case 'dash':
      return `${y}-${pad2(m)}-${pad2(d)}`;
    case 'week':
      return w;
    case 'en':
      return `${EN_WEEKDAYS[now.getDay()]}, ${EN_MONTHS[now.getMonth()]} ${d}`;
    case 'md-week':
    default:
      return `${m}月${d}日 ${w}`;
  }
}

// 重启一次性/整秒对齐的 CSS 动画（先移除类并强制重排，再加回类）
function restartClockAnimation(node, className) {
  if (!node) return;
  node.classList.remove(className);
  void node.offsetWidth;
  node.classList.add(className);
}

function applyHomeDisplayPrefs() {
  const c = homeDisplayPrefs.clock;
  const d = homeDisplayPrefs.date;
  if (els.clockTime) {
    els.clockTime.style.fontSize = `${c.fontSize}rem`;
    els.clockTime.dataset.clockStyle = c.style;
    els.clockTime.dataset.clockEffect = c.effect;
    if (c.effect !== 'colon-blink') els.clockTime.classList.remove('is-colon-tick');
    if (c.effect !== 'pulse') els.clockTime.classList.remove('is-tick-step');
    // 带秒格式（时:分:秒）的冒号动画只作用于分与秒之间的冒号，时与分之间的冒号保持静止
    const hasSeconds = homeClockStyleHasSeconds(c.style);
    if (els.clockColon1) els.clockColon1.classList.toggle('is-colon-active', !hasSeconds);
    if (els.clockColon2) els.clockColon2.classList.toggle('is-colon-active', hasSeconds);
  }
  if (els.clockDate) {
    els.clockDate.style.fontSize = `${d.fontSize}rem`;
    els.clockDate.dataset.dateStyle = d.style;
    els.clockDate.dataset.dateEffect = d.effect;
  }
  applyQuotePrefs();
  tickClock();
}

/* ---------- 名言警句：展示与自定义内容管理 ---------- */

const quoteListCache = { source: null, maxLength: 0, list: QUOTE_BUILTIN };

function getQuoteList() {
  const q = homeDisplayPrefs.quote;
  if (quoteListCache.source === q.customQuotes && quoteListCache.maxLength === q.maxLength) {
    return quoteListCache.list;
  }
  const usable = q.customQuotes.filter((text) => Array.from(text).length <= q.maxLength);
  // 内置 50 句均不超过 20 字，任意字数档位下都可用
  const list = usable.length ? usable : QUOTE_BUILTIN;
  quoteListCache.source = q.customQuotes;
  quoteListCache.maxLength = q.maxLength;
  quoteListCache.list = list;
  return list;
}

/** 把当前包裹符号（预设 / 自定义）同步到首页名言与设置中心预览。 */
function applyQuoteWrapMarks() {
  const wrap = resolveQuoteWrap(homeDisplayPrefs.quote);
  if (els.quoteOpenMark) els.quoteOpenMark.textContent = wrap.open;
  if (els.quoteCloseMark) els.quoteCloseMark.textContent = wrap.close;
  if (els.quotePreviewOpenMark) els.quotePreviewOpenMark.textContent = wrap.open;
  if (els.quotePreviewCloseMark) els.quotePreviewCloseMark.textContent = wrap.close;
}

function quoteDayKey(now = new Date()) {
  return `${now.getFullYear()}-${pad2(now.getMonth() + 1)}-${pad2(now.getDate())}`;
}

function quoteDisplayNodes() {
  return [els.quoteText, els.quotePreviewText].filter(Boolean);
}

/** 首页 / 预览显示用文本：超过 40 字时保留前 40 字并追加省略号（复制仍使用完整原文）。 */
function quoteDisplayText(text) {
  const chars = Array.from(String(text || ''));
  if (chars.length <= QUOTE_DISPLAY_MAX_CHARS) return chars.join('');
  return `${chars.slice(0, QUOTE_DISPLAY_MAX_CHARS).join('')}…`;
}

/** 把名言文本同步到首页右上角容器与设置中心预览，并更新无障碍标签。 */
function applyQuoteDisplayText(text, { animate = false } = {}) {
  const nodes = quoteDisplayNodes();
  if (!nodes.length) return;
  const value = typeof text === 'string' ? text : '';
  const display = quoteDisplayText(value);
  const changed = quoteState.text !== value;
  quoteState.text = value;
  if (changed) resetQuoteCopyTipCopied();
  nodes.forEach((node) => {
    if (node.textContent !== display) node.textContent = display;
    if (animate) {
      node.classList.remove('is-switching');
      void node.offsetWidth;
      node.classList.add('is-switching');
    }
  });
  if (els.quoteWidget) {
    els.quoteWidget.removeAttribute('title');
    els.quoteWidget.setAttribute('aria-label', value ? `名言警句：${value}` : '名言警句');
  }
  if (els.quoteWidgetPreview) {
    els.quoteWidgetPreview.removeAttribute('title');
    els.quoteWidgetPreview.setAttribute('aria-label', value ? `名言警句预览：${value}` : '名言警句预览');
  }
}

/** 更新首页与设置中心预览的名言文字；mode='next' 切换到下一句（API 模式下则请求接口取新句），列表 / 轮换方式变化时重新挑选。 */
function updateQuoteText({ mode = 'init', force = false } = {}) {
  const nodes = quoteDisplayNodes();
  if (!nodes.length) return;
  const q = homeDisplayPrefs.quote;
  const apiActive = q.apiEnabled && Boolean(sanitizeQuoteApiUrl(q.apiUrl));
  if (apiActive) {
    if (mode === 'next') {
      // API 模式：点击名言 / 预览下一句时向接口再取一句，期间保持当前文本
      requestQuoteFromApi({ announceError: true });
      return;
    }
    if (quoteState.apiText && quoteState.apiUrl === q.apiUrl) {
      applyQuoteDisplayText(quoteState.apiText);
      return;
    }
    // 接口尚未返回或请求失败：先用本地名言占位 / 回退
  }
  const list = getQuoteList();
  const listChanged = quoteState.listRef !== list;
  if (listChanged) {
    quoteState.listRef = list;
    quoteState.index = -1;
  }
  if (!list.length) {
    quoteState.index = -1;
    applyQuoteDisplayText('');
    return;
  }
  const dayKey = quoteDayKey();
  let index = quoteState.index;
  if (mode === 'next') {
    const base = index >= 0 && index < list.length ? index : 0;
    index = list.length > 1 ? (base + 1) % list.length : 0;
  } else if (listChanged || force || index < 0 || index >= list.length) {
    if (q.rotation === 'random') {
      let picked = Math.floor(Math.random() * list.length);
      if (list.length > 1 && picked === quoteState.index) picked = (picked + 1) % list.length;
      index = picked;
    } else {
      index = hashString(dayKey) % list.length;
    }
  } else if (q.rotation === 'daily' && quoteState.dayKey !== dayKey) {
    index = hashString(dayKey) % list.length;
  }
  quoteState.index = index;
  quoteState.dayKey = dayKey;
  applyQuoteDisplayText(list[index], { animate: mode === 'next' });
}

/** 把字体、颜色、背景、边框、文字阴影同步到首页名言容器或设置中心预览中的 .quote-widget。 */
function applyQuoteWidgetStyle(node, q) {
  if (!node) return;
  node.style.fontSize = `${q.fontSize}rem`;
  node.style.color = q.color;
  node.style.setProperty('--quote-bg', q.bgEnabled ? q.bgColor : 'transparent');
  node.style.setProperty('--quote-border-width', q.borderEnabled ? `${q.borderWidth}px` : '0px');
  node.style.setProperty('--quote-border-color', q.borderEnabled ? q.borderColor : 'transparent');
  node.style.setProperty('--quote-text-shadow', QUOTE_TEXT_SHADOW_VALUES[q.textShadow] || QUOTE_TEXT_SHADOW_VALUES.soft);
}

/* ---------- 名言悬停复制 tooltip：悬停立即显示，点击复制并变为「已复制」 ---------- */

function setQuoteCopyTipCopied(copied) {
  quoteCopyTipState.copied = Boolean(copied);
  if (els.quoteCopyTip) {
    els.quoteCopyTip.textContent = copied ? '已复制' : '复制';
    els.quoteCopyTip.classList.toggle('is-copied', Boolean(copied));
  }
}

function showQuoteCopyTip() {
  if (!els.quoteCopyTip || !els.quoteWidget || els.quoteWidget.hidden) return;
  const text = quoteState.text || (els.quoteText ? els.quoteText.textContent : '');
  if (!text) return;
  if (quoteCopyTipState.hideTimer) {
    window.clearTimeout(quoteCopyTipState.hideTimer);
    quoteCopyTipState.hideTimer = 0;
  }
  els.quoteCopyTip.classList.add('is-visible');
}

function hideQuoteCopyTip({ immediate = false } = {}) {
  if (!els.quoteCopyTip) return;
  if (quoteCopyTipState.hideTimer) {
    window.clearTimeout(quoteCopyTipState.hideTimer);
    quoteCopyTipState.hideTimer = 0;
  }
  if (!immediate && els.quoteCopyTip.classList.contains('is-visible')) {
    quoteCopyTipState.hideTimer = window.setTimeout(() => {
      quoteCopyTipState.hideTimer = 0;
      if (quoteCopyTipState.hovered) return;
      hideQuoteCopyTip({ immediate: true });
    }, QUOTE_COPY_TIP_HIDE_DELAY_MS);
    return;
  }
  if (quoteCopyTipState.resetTimer) {
    window.clearTimeout(quoteCopyTipState.resetTimer);
    quoteCopyTipState.resetTimer = 0;
  }
  els.quoteCopyTip.classList.remove('is-visible');
  setQuoteCopyTipCopied(false);
}

/** 复制名言文本到剪贴板：优先 Clipboard API（扩展页 / 安全上下文 + 用户手势），失败时回退 execCommand。 */
async function copyQuoteTextToClipboard(text) {
  const value = String(text == null ? '' : text);
  if (!value) return false;
  try {
    if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
      await navigator.clipboard.writeText(value);
      return true;
    }
  } catch (_) {
    // 继续尝试回退方案
  }
  try {
    const area = document.createElement('textarea');
    area.value = value;
    area.setAttribute('readonly', '');
    area.style.cssText = 'position:fixed;left:-9999px;top:0;width:1px;height:1px;opacity:0;pointer-events:none;';
    document.body.appendChild(area);
    const selection = document.getSelection();
    const previousRange = selection && selection.rangeCount > 0 ? selection.getRangeAt(0) : null;
    area.select();
    area.setSelectionRange(0, value.length);
    const ok = document.execCommand('copy');
    area.remove();
    if (previousRange && selection) {
      selection.removeAllRanges();
      selection.addRange(previousRange);
    }
    return ok;
  } catch (_) {
    return false;
  }
}

async function handleQuoteCopyTipClick() {
  if (!els.quoteCopyTip) return;
  const text = quoteState.text || (els.quoteText ? els.quoteText.textContent : '');
  if (!text) return;
  if (quoteCopyTipState.hideTimer) {
    window.clearTimeout(quoteCopyTipState.hideTimer);
    quoteCopyTipState.hideTimer = 0;
  }
  els.quoteCopyTip.classList.add('is-visible');
  const ok = await copyQuoteTextToClipboard(text);
  if (!ok) {
    setQuoteCopyTipCopied(false);
    if (!quoteCopyTipState.hovered) hideQuoteCopyTip();
    toast('复制失败，请手动复制名言', true);
    return;
  }
  if (quoteCopyTipState.resetTimer) {
    window.clearTimeout(quoteCopyTipState.resetTimer);
    quoteCopyTipState.resetTimer = 0;
  }
  setQuoteCopyTipCopied(true);
  els.quoteCopyTip.classList.add('is-visible');
  quoteCopyTipState.resetTimer = window.setTimeout(() => {
    quoteCopyTipState.resetTimer = 0;
    setQuoteCopyTipCopied(false);
    if (!quoteCopyTipState.hovered) {
      els.quoteCopyTip.classList.remove('is-visible');
    }
  }, QUOTE_COPY_TIP_COPIED_MS);
}

/** 名言文字变化时重置 tooltip 文案（避免「已复制」对应到新的一句）。 */
function resetQuoteCopyTipCopied() {
  if (!quoteCopyTipState.copied && !quoteCopyTipState.resetTimer) return;
  if (quoteCopyTipState.resetTimer) {
    window.clearTimeout(quoteCopyTipState.resetTimer);
    quoteCopyTipState.resetTimer = 0;
  }
  setQuoteCopyTipCopied(false);
  if (!quoteCopyTipState.hovered && els.quoteCopyTip) {
    hideQuoteCopyTip();
  }
}

function bindQuoteCopyTipEvents() {
  if (!els.quoteWidget || !els.quoteCopyTip) return;
  // 悬停判定绑定在包裹名言与 tooltip 的锚点上：鼠标从名言移到 tooltip 上时仍视为停留在名言区域
  const hoverTarget = els.quoteAnchor || els.quoteWidget;
  hoverTarget.addEventListener('pointerenter', () => {
    quoteCopyTipState.hovered = true;
    if (quoteCopyTipState.hideTimer) {
      window.clearTimeout(quoteCopyTipState.hideTimer);
      quoteCopyTipState.hideTimer = 0;
    }
    showQuoteCopyTip();
  });
  hoverTarget.addEventListener('pointerleave', () => {
    quoteCopyTipState.hovered = false;
    if (!els.quoteCopyTip.classList.contains('is-visible')) return;
    // 「已复制」提示由重置定时器负责延时隐藏，避免刚点击就消失
    if (quoteCopyTipState.copied || quoteCopyTipState.resetTimer) return;
    hideQuoteCopyTip();
  });
  els.quoteCopyTip.addEventListener('click', (event) => {
    event.preventDefault();
    event.stopPropagation();
    void handleQuoteCopyTipClick();
  });
  els.quoteCopyTip.addEventListener('pointerdown', (event) => {
    event.stopPropagation();
  });
}

/* ---------- 名言 API 接口：请求、解析、状态与回退 ---------- */

function truncateQuoteForStatus(text, maxChars = 28) {
  const chars = Array.from(String(text || ''));
  return chars.length > maxChars ? `${chars.slice(0, maxChars).join('')}…` : chars.join('');
}

function normalizeQuoteApiText(raw) {
  const text = String(raw == null ? '' : raw).replace(/\s+/g, ' ').trim();
  if (!text) throw new Error('接口返回内容为空');
  const chars = Array.from(text);
  return chars.length > 200 ? chars.slice(0, 200).join('') : text;
}

/** 从接口响应解析名言：支持纯文本，以及常见 JSON 字段（hitokoto / quote / content / text / data 等）。 */
function quoteTextFromApiPayload(rawText) {
  const source = String(rawText == null ? '' : rawText).replace(/^\uFEFF/, '').trim();
  if (!source) throw new Error('接口返回内容为空');
  let parsed;
  try {
    parsed = JSON.parse(source);
  } catch (_) {
    return normalizeQuoteApiText(source);
  }
  const findText = (value, depth) => {
    if (value == null || depth > 5) return '';
    if (typeof value === 'string') return value;
    if (Array.isArray(value)) {
      for (const item of value) {
        const found = findText(item, depth + 1);
        if (found && found.trim()) return found;
      }
      return '';
    }
    if (typeof value === 'object') {
      for (const key of QUOTE_API_KEYS) {
        if (Object.prototype.hasOwnProperty.call(value, key)) {
          const found = findText(value[key], depth + 1);
          if (found && found.trim()) return found;
        }
      }
      for (const key of Object.keys(value)) {
        if (QUOTE_API_KEYS.includes(key)) continue;
        const child = value[key];
        if (child && typeof child === 'object') {
          const found = findText(child, depth + 1);
          if (found && found.trim()) return found;
        }
      }
    }
    return '';
  };
  const found = findText(parsed, 0);
  if (!found) throw new Error('接口返回中未找到名言文本字段');
  return normalizeQuoteApiText(found);
}

async function fetchQuoteFromApi(url) {
  const controller = new AbortController();
  const timeout = window.setTimeout(() => controller.abort(), QUOTE_API_TIMEOUT_MS);
  try {
    let response;
    try {
      response = await fetch(url, {
        method: 'GET',
        cache: 'no-store',
        headers: { Accept: 'application/json, text/plain, */*' },
        signal: controller.signal,
      });
    } catch (err) {
      throw new Error(err && err.name === 'AbortError' ? '请求超时' : '网络请求失败');
    }
    if (!response.ok) throw new Error(`接口返回 HTTP ${response.status}`);
    let body;
    try {
      body = await response.text();
    } catch (err) {
      throw new Error(err && err.name === 'AbortError' ? '请求超时' : '读取接口响应失败');
    }
    return quoteTextFromApiPayload(body);
  } finally {
    window.clearTimeout(timeout);
  }
}

function setQuoteApiStatus(message, state = '') {
  if (els.homeQuoteApiStatus) {
    els.homeQuoteApiStatus.textContent = message || '';
    els.homeQuoteApiStatus.dataset.state = state;
    els.homeQuoteApiStatus.classList.toggle('is-loading', state === 'loading');
    els.homeQuoteApiStatus.classList.toggle('is-ok', state === 'ok');
    els.homeQuoteApiStatus.classList.toggle('is-error', state === 'error');
  }
}

function renderQuoteApiStatus() {
  const q = homeDisplayPrefs.quote;
  if (els.quoteApiSourceText) els.quoteApiSourceText.textContent = q.apiEnabled ? '已启用 API' : '未启用';
  if (!q.apiEnabled || !sanitizeQuoteApiUrl(q.apiUrl)) {
    setQuoteApiStatus('未启用 API，使用内置 / 自定义名言');
  } else if (quoteState.apiLoading) {
    setQuoteApiStatus('正在请求接口…', 'loading');
  } else if (quoteState.apiError) {
    setQuoteApiStatus(`接口请求失败：${quoteState.apiError}`, 'error');
  } else if (quoteState.apiText && quoteState.apiUrl === q.apiUrl) {
    setQuoteApiStatus(`接口已返回：${truncateQuoteForStatus(quoteState.apiText)}`, 'ok');
  } else {
    setQuoteApiStatus('已启用 API，等待接口返回…', 'loading');
  }
}

function resetQuoteApiState() {
  quoteState.apiRequestId += 1;
  quoteState.apiText = '';
  quoteState.apiUrl = '';
  quoteState.apiLoading = false;
  quoteState.apiError = '';
}

/** 发起一次 API 请求取名言；请求成功更新首页与预览，失败保留当前文本并可按需提示。 */
async function requestQuoteFromApi({ announceError = false } = {}) {
  const q = homeDisplayPrefs.quote;
  const url = sanitizeQuoteApiUrl(q.apiUrl);
  if (!q.apiEnabled || !url || quoteState.apiLoading) return null;
  const requestId = ++quoteState.apiRequestId;
  quoteState.apiLoading = true;
  quoteState.apiError = '';
  quoteState.apiUrl = q.apiUrl;
  renderQuoteApiStatus();
  try {
    const text = await fetchQuoteFromApi(url);
    if (requestId !== quoteState.apiRequestId) return null;
    quoteState.apiLoading = false;
    quoteState.apiUrl = q.apiUrl;
    quoteState.apiText = text;
    quoteState.apiError = '';
    if (q.apiEnabled && sanitizeQuoteApiUrl(q.apiUrl) === url) {
      applyQuoteDisplayText(text, { animate: true });
    }
    renderQuoteApiStatus();
    return text;
  } catch (err) {
    if (requestId !== quoteState.apiRequestId) return null;
    quoteState.apiLoading = false;
    quoteState.apiError = err && err.message ? err.message : '请求失败';
    if (!quoteState.apiText) updateQuoteText({ mode: 'init' });
    renderQuoteApiStatus();
    if (announceError) toast(`名言接口请求失败：${quoteState.apiError}`, true);
    return null;
  }
}

function ensureQuoteApiLoaded() {
  const q = homeDisplayPrefs.quote;
  if (!q.apiEnabled || !sanitizeQuoteApiUrl(q.apiUrl)) return;
  if (quoteState.apiLoading) return;
  if (quoteState.apiText && quoteState.apiUrl === q.apiUrl) return;
  if (quoteState.apiError && quoteState.apiUrl === q.apiUrl) return;
  requestQuoteFromApi();
}

async function handleQuoteApiCommit() {
  const input = els.homeQuoteApiInput;
  if (!input) return;
  const raw = input.value.trim();
  const url = sanitizeQuoteApiUrl(raw);
  if (!raw) {
    input.value = '';
    input.classList.remove('is-invalid');
    input.removeAttribute('aria-invalid');
    homeDisplayPrefs.quote.apiUrl = '';
    homeDisplayPrefs.quote.apiEnabled = false;
    saveHomeDisplayPrefs();
    resetQuoteApiState();
    syncQuoteStyleControls();
    updateQuoteText({ mode: 'init' });
    renderQuoteApiStatus();
    return;
  }
  if (!url) {
    input.classList.add('is-invalid');
    input.setAttribute('aria-invalid', 'true');
    setQuoteApiStatus('接口地址无效：请输入以 http:// 或 https:// 开头的地址', 'error');
    return;
  }
  input.classList.remove('is-invalid');
  input.removeAttribute('aria-invalid');
  input.value = url;
  const changed = homeDisplayPrefs.quote.apiUrl !== url;
  const wasEnabled = homeDisplayPrefs.quote.apiEnabled;
  homeDisplayPrefs.quote.apiUrl = url;
  homeDisplayPrefs.quote.apiEnabled = true;
  if (changed) resetQuoteApiState();
  saveHomeDisplayPrefs();
  syncQuoteStyleControls();
  if (changed || !wasEnabled) updateQuoteText({ mode: 'init' });
  const text = await requestQuoteFromApi({ announceError: true });
  if (text) toast('名言 API 接口连接成功');
}

function applyQuotePrefs() {
  const q = homeDisplayPrefs.quote;
  applyQuoteWrapMarks();
  updateQuoteText();
  if (els.quoteAnchor) els.quoteAnchor.hidden = !q.enabled;
  if (els.quoteWidget) {
    els.quoteWidget.hidden = !q.enabled;
    applyQuoteWidgetStyle(els.quoteWidget, q);
  }
  if (!q.enabled) hideQuoteCopyTip({ immediate: true });
  applyQuoteWidgetStyle(els.quoteWidgetPreview, q);
  if (els.quoteText) els.quoteText.dataset.lines = String(q.lines);
  if (els.quotePreviewText) els.quotePreviewText.dataset.lines = String(q.lines);
  renderQuoteApiStatus();
  ensureQuoteApiLoaded();
}

/** 同步背景 / 边框开关对应的颜色输入、宽度选择可用状态。 */
function syncQuoteStyleControls(q = homeDisplayPrefs.quote) {
  if (els.homeQuoteBgToggle) els.homeQuoteBgToggle.checked = q.bgEnabled;
  if (els.homeQuoteBgInput) {
    els.homeQuoteBgInput.value = q.bgColor;
    els.homeQuoteBgInput.disabled = !q.bgEnabled;
  }
  if (els.homeQuoteBgValue) els.homeQuoteBgValue.textContent = q.bgColor;
  if (els.homeQuoteBgField) els.homeQuoteBgField.classList.toggle('is-off', !q.bgEnabled);
  if (els.homeQuoteBorderToggle) els.homeQuoteBorderToggle.checked = q.borderEnabled;
  if (els.homeQuoteBorderInput) {
    els.homeQuoteBorderInput.value = q.borderColor;
    els.homeQuoteBorderInput.disabled = !q.borderEnabled;
  }
  if (els.homeQuoteBorderValue) els.homeQuoteBorderValue.textContent = q.borderColor;
  if (els.homeQuoteBorderField) els.homeQuoteBorderField.classList.toggle('is-off', !q.borderEnabled);
  if (els.homeQuoteBorderWidthSelect) {
    els.homeQuoteBorderWidthSelect.value = String(q.borderWidth);
    els.homeQuoteBorderWidthSelect.disabled = !q.borderEnabled;
  }
  if (els.homeQuoteShadowSelect) els.homeQuoteShadowSelect.value = q.textShadow;
  if (els.homeQuoteApiToggle) els.homeQuoteApiToggle.checked = q.apiEnabled;
  if (els.homeQuoteApiInput && document.activeElement !== els.homeQuoteApiInput) {
    els.homeQuoteApiInput.value = q.apiUrl;
    els.homeQuoteApiInput.classList.remove('is-invalid');
    els.homeQuoteApiInput.removeAttribute('aria-invalid');
  }
}

function renderQuoteCount() {
  if (!els.quoteCountText) return;
  const q = homeDisplayPrefs.quote;
  const total = q.customQuotes.length;
  if (!total) {
    els.quoteCountText.textContent = `当前使用内置 ${QUOTE_BUILTIN.length} 句`;
    return;
  }
  const usable = q.customQuotes.filter((text) => Array.from(text).length <= q.maxLength).length;
  if (!usable) {
    els.quoteCountText.textContent = `当前使用内置 ${QUOTE_BUILTIN.length} 句（自定义 ${total} 句超过 ${q.maxLength} 字未显示）`;
  } else if (usable < total) {
    els.quoteCountText.textContent = `当前使用自定义 ${usable} 句（${total - usable} 句超过 ${q.maxLength} 字未显示）`;
  } else {
    els.quoteCountText.textContent = `当前使用自定义 ${total} 句`;
  }
}

/** 同步「内容字数」选择框、自定义内容输入框占位与说明文案中的字数上限。 */
function renderQuoteLengthUi() {
  const q = homeDisplayPrefs.quote;
  if (els.homeQuoteLengthSelect) els.homeQuoteLengthSelect.value = String(q.maxLength);
  if (els.quoteCustomInput) {
    els.quoteCustomInput.placeholder = `每行一句，每句不超过 ${q.maxLength} 个字；留空保存则恢复使用内置 ${QUOTE_BUILTIN.length} 句`;
  }
  if (els.quoteContentHint) {
    els.quoteContentHint.textContent = `txt 每行一句（UTF-8 文本），自动忽略空行；每句最多 ${q.maxLength} 个字，出现超长行或超过 500 句时整份文件不会导入。保存或导入后立即生效并保存在本机；点击首页名言容器或上方预览可随时切换到下一句。默认使用「」包裹、无背景颜色与边框，仅保留轻微文字阴影。`;
  }
}

/** 同步包裹符号选择框、自定义符号输入框与自定义行显隐。 */
function syncQuoteWrapControls() {
  const q = homeDisplayPrefs.quote;
  if (els.homeQuoteWrapSelect) els.homeQuoteWrapSelect.value = q.wrapStyle;
  if (els.homeQuoteWrapOpenInput && document.activeElement !== els.homeQuoteWrapOpenInput) {
    els.homeQuoteWrapOpenInput.value = q.wrapOpen;
  }
  if (els.homeQuoteWrapCloseInput && document.activeElement !== els.homeQuoteWrapCloseInput) {
    els.homeQuoteWrapCloseInput.value = q.wrapClose;
  }
  if (els.quoteWrapCustomRow) els.quoteWrapCustomRow.hidden = q.wrapStyle !== 'custom';
}

function setQuoteManageError(message) {
  const text = message || '';
  if (els.quoteManageError) els.quoteManageError.textContent = text;
  if (!els.quoteCustomInput) return;
  els.quoteCustomInput.classList.toggle('is-invalid', Boolean(text));
  if (text) els.quoteCustomInput.setAttribute('aria-invalid', 'true');
  else els.quoteCustomInput.removeAttribute('aria-invalid');
}

/**
 * 解析名言文本：每行一句，忽略空行与重复行；单句（按 Unicode 字符计，含标点）不超过当前选择的字数上限
 * （20 / 25 / 30 / 35 / 40 字，默认 20）；最多 500 句。返回 { quotes } 或 { error }。
 */
function parseQuoteLines(rawText, maxLength = homeDisplayPrefs.quote.maxLength) {
  const limit = QUOTE_LENGTH_OPTIONS.includes(Number(maxLength)) ? Number(maxLength) : QUOTE_LENGTH_DEFAULT;
  const source = String(rawText == null ? '' : rawText)
    .replace(/^\uFEFF/, '')
    .replace(/\r\n?/g, '\n');
  const lines = source.split('\n');
  const quotes = [];
  const seen = new Set();
  for (let index = 0; index < lines.length; index += 1) {
    const line = lines[index].replace(/\s+/g, ' ').trim();
    if (!line) continue;
    const chars = Array.from(line);
    if (chars.length > limit) {
      return {
        error: `第 ${index + 1} 行超过 ${limit} 个字（${chars.length} 字）：${chars.slice(0, 16).join('')}${chars.length > 16 ? '…' : ''}`,
      };
    }
    if (seen.has(line)) continue;
    seen.add(line);
    quotes.push(line);
    if (quotes.length > QUOTE_MAX_COUNT) {
      return { error: `最多支持 ${QUOTE_MAX_COUNT} 句名言（当前已超过上限）` };
    }
  }
  if (!quotes.length) return { error: '没有可用内容：请至少填写一句名言（每行一句）' };
  return { quotes };
}

function applyQuoteContent(quotes, message) {
  homeDisplayPrefs.quote.customQuotes = quotes;
  saveHomeDisplayPrefs();
  quoteState.listRef = null;
  quoteState.index = -1;
  quoteState.text = '';
  updateQuoteText({ force: true });
  renderHomeDisplayControls();
  if (message) toast(message);
}

function handleQuoteSave() {
  if (!els.quoteCustomInput) return;
  const raw = els.quoteCustomInput.value;
  if (!raw.trim()) {
    setQuoteManageError('');
    applyQuoteContent([], `已清空自定义名言，恢复使用内置 ${QUOTE_BUILTIN.length} 句`);
    return;
  }
  const result = parseQuoteLines(raw);
  if (result.error) {
    setQuoteManageError(result.error);
    toast(`保存失败：${result.error}`, true);
    return;
  }
  setQuoteManageError('');
  applyQuoteContent(result.quotes, `已保存 ${result.quotes.length} 句自定义名言`);
}

function handleQuoteImportFile(file) {
  if (!file) return;
  setQuoteManageError('');
  if (!/\.txt$/i.test(file.name || '') && file.type !== 'text/plain') {
    const message = '仅支持导入 .txt 文本文件';
    setQuoteManageError(message);
    toast(`导入失败：${message}`, true);
    return;
  }
  if (file.size > QUOTE_IMPORT_MAX_BYTES) {
    const message = '文件过大（最大 512KB）';
    setQuoteManageError(message);
    toast(`导入失败：${message}`, true);
    return;
  }
  const reader = new FileReader();
  reader.onload = () => {
    const result = parseQuoteLines(reader.result);
    if (result.error) {
      setQuoteManageError(`导入失败：${result.error}`);
      toast(`导入失败：${result.error}`, true);
      return;
    }
    setQuoteManageError('');
    applyQuoteContent(result.quotes, `已导入 ${result.quotes.length} 句名言`);
  };
  reader.onerror = () => {
    setQuoteManageError('读取文件失败，请重试');
    toast('读取文件失败，请重试', true);
  };
  reader.readAsText(file, 'UTF-8');
}

function handleQuoteReset() {
  setQuoteManageError('');
  applyQuoteContent([], `已恢复内置 ${QUOTE_BUILTIN.length} 句名言`);
}

function setQuoteFontSize(rawValue, { commit = false } = {}) {
  const input = els.homeQuoteSizeInput;
  const errorEl = els.homeQuoteSizeError;
  if (!input) return;
  const value = Number(String(rawValue).trim());
  const valid = Number.isFinite(value) && value >= QUOTE_FONT_MIN && value <= QUOTE_FONT_MAX;
  if (!valid) {
    if (!commit) {
      if (errorEl) errorEl.textContent = `请输入 ${QUOTE_FONT_MIN}–${QUOTE_FONT_MAX} 之间的数字（单位 rem）`;
      input.classList.add('is-invalid');
      input.setAttribute('aria-invalid', 'true');
      return;
    }
    input.value = String(homeDisplayPrefs.quote.fontSize);
  }
  if (errorEl) errorEl.textContent = '';
  input.classList.remove('is-invalid');
  input.removeAttribute('aria-invalid');
  if (!valid) return;
  const normalized = Math.round(value * 100) / 100;
  if (commit) input.value = String(normalized);
  if (homeDisplayPrefs.quote.fontSize === normalized) return;
  homeDisplayPrefs.quote.fontSize = normalized;
  saveHomeDisplayPrefs();
  applyQuotePrefs();
}

function fillHomeDisplaySelects() {
  [
    [els.homeClockStyleSelect, HOME_CLOCK_STYLES],
    [els.homeClockEffectSelect, HOME_CLOCK_EFFECTS],
    [els.homeDateStyleSelect, HOME_DATE_STYLES],
    [els.homeDateEffectSelect, HOME_DATE_EFFECTS],
  ].forEach(([select, list]) => {
    if (!select || select.options.length) return;
    const frag = document.createDocumentFragment();
    list.forEach((item) => {
      const option = document.createElement('option');
      option.value = item.id;
      option.textContent = item.label;
      frag.appendChild(option);
    });
    select.replaceChildren(frag);
  });
}

function renderHomeDisplayControls() {
  fillHomeDisplaySelects();
  const c = homeDisplayPrefs.clock;
  const d = homeDisplayPrefs.date;
  if (els.homeClockSizeInput) els.homeClockSizeInput.value = String(c.fontSize);
  if (els.homeClockStyleSelect) els.homeClockStyleSelect.value = c.style;
  if (els.homeClockEffectSelect) els.homeClockEffectSelect.value = c.effect;
  if (els.homeClockDefaultViewSelect) els.homeClockDefaultViewSelect.value = clockPrefs.defaultView;
  renderClockTimerSoundUi();
  renderClockTimerKeyUi();
  if (els.homeClockSizeError) els.homeClockSizeError.textContent = '';
  if (els.homeClockSizeInput) els.homeClockSizeInput.classList.remove('is-invalid');
  if (els.homeDateSizeInput) els.homeDateSizeInput.value = String(d.fontSize);
  if (els.homeDateStyleSelect) els.homeDateStyleSelect.value = d.style;
  if (els.homeDateEffectSelect) els.homeDateEffectSelect.value = d.effect;
  if (els.homeDateSizeError) els.homeDateSizeError.textContent = '';
  if (els.homeDateSizeInput) els.homeDateSizeInput.classList.remove('is-invalid');
  if (els.homeClockVisibleToggle) els.homeClockVisibleToggle.checked = ui.showClock !== false;
  if (els.homeDateVisibleToggle) els.homeDateVisibleToggle.checked = ui.showDate !== false;

  const q = homeDisplayPrefs.quote;
  if (els.homeQuoteVisibleToggle) els.homeQuoteVisibleToggle.checked = q.enabled;
  if (els.homeQuoteSizeInput) els.homeQuoteSizeInput.value = String(q.fontSize);
  if (els.homeQuoteSizeError) els.homeQuoteSizeError.textContent = '';
  if (els.homeQuoteSizeInput) els.homeQuoteSizeInput.classList.remove('is-invalid');
  if (els.homeQuoteColorInput) els.homeQuoteColorInput.value = q.color;
  if (els.homeQuoteColorValue) els.homeQuoteColorValue.textContent = q.color;
  syncQuoteStyleControls(q);
  renderQuoteLengthUi();
  syncQuoteWrapControls();
  if (els.homeQuoteLinesSelect) els.homeQuoteLinesSelect.value = String(q.lines);
  if (els.homeQuoteModeSelect) els.homeQuoteModeSelect.value = q.rotation;
  if (els.quoteCustomInput) els.quoteCustomInput.value = q.customQuotes.join('\n');
  if (els.quoteManageError) els.quoteManageError.textContent = '';
  if (els.quoteCustomInput) {
    els.quoteCustomInput.classList.remove('is-invalid');
    els.quoteCustomInput.removeAttribute('aria-invalid');
  }
  renderQuoteCount();
  renderQuoteApiStatus();
}

function setHomeFontSize(kind, rawValue, { commit = false } = {}) {
  const isClock = kind === 'clock';
  const input = isClock ? els.homeClockSizeInput : els.homeDateSizeInput;
  const errorEl = isClock ? els.homeClockSizeError : els.homeDateSizeError;
  if (!input) return;
  const value = Number(String(rawValue).trim());
  const valid = Number.isFinite(value) && value >= HOME_FONT_MIN && value <= HOME_FONT_MAX;
  if (!valid) {
    if (!commit) {
      if (errorEl) errorEl.textContent = `请输入 ${HOME_FONT_MIN}–${HOME_FONT_MAX} 之间的数字（单位 rem）`;
      input.classList.add('is-invalid');
      input.setAttribute('aria-invalid', 'true');
      return;
    }
    // 失焦 / 确认时仍不合法：恢复为当前生效值
    input.value = String(homeDisplayPrefs[kind].fontSize);
  }
  if (errorEl) errorEl.textContent = '';
  input.classList.remove('is-invalid');
  input.removeAttribute('aria-invalid');
  if (!valid) return;
  const normalized = Math.round(value * 100) / 100;
  if (commit) input.value = String(normalized);
  if (homeDisplayPrefs[kind].fontSize === normalized) return;
  homeDisplayPrefs[kind].fontSize = normalized;
  saveHomeDisplayPrefs();
  applyHomeDisplayPrefs();
}

function setHomeDisplayOption(kind, key, value, list) {
  if (!list.some((item) => item.id === value)) return;
  if (homeDisplayPrefs[kind][key] === value) return;
  homeDisplayPrefs[kind][key] = value;
  saveHomeDisplayPrefs();
  applyHomeDisplayPrefs();
}

function bindSiteToolsEvents() {
  const bindVisibility = (input, key) => {
    if (!input) return;
    input.addEventListener('change', () => {
      ui[key] = input.checked;
      applyClockVisibility();
      persistUiNow();
      // 取消隐藏后立即刷新一次时钟文本，避免显示旧内容
      if (ui.showClock !== false || ui.showDate !== false) tickClock();
    });
  };
  bindVisibility(els.homeClockVisibleToggle, 'showClock');
  bindVisibility(els.homeDateVisibleToggle, 'showDate');

  const bindFontSize = (kind, input, errorEl) => {
    if (!input) return;
    input.addEventListener('input', () => setHomeFontSize(kind, input.value));
    input.addEventListener('change', () => {
      setHomeFontSize(kind, input.value, { commit: true });
      // 空值 / 明显越界输入在失焦时直接回填，不在按钮之间残留非法文本
      if (errorEl) errorEl.textContent = '';
    });
  };
  bindFontSize('clock', els.homeClockSizeInput, els.homeClockSizeError);
  bindFontSize('date', els.homeDateSizeInput, els.homeDateSizeError);

  if (els.homeClockStyleSelect) {
    els.homeClockStyleSelect.addEventListener('change', () => {
      setHomeDisplayOption('clock', 'style', els.homeClockStyleSelect.value, HOME_CLOCK_STYLES);
    });
  }
  if (els.homeClockEffectSelect) {
    els.homeClockEffectSelect.addEventListener('change', () => {
      setHomeDisplayOption('clock', 'effect', els.homeClockEffectSelect.value, HOME_CLOCK_EFFECTS);
    });
  }
  if (els.timerSoundSelect) {
    els.timerSoundSelect.addEventListener('change', () => {
      setClockTimerSound(els.timerSoundSelect.value);
    });
  }
  if (els.homeClockDefaultViewSelect) {
    els.homeClockDefaultViewSelect.addEventListener('change', () => {
      setClockDefaultView(els.homeClockDefaultViewSelect.value);
    });
  }
  TIMER_KEY_ACTIONS.forEach((action) => {
    const btn = timerKeyButtonFor(action);
    if (!btn) return;
    btn.addEventListener('click', () => beginClockTimerKeyCapture(action));
    btn.addEventListener('keydown', (event) => {
      if (timerKeyCaptureAction !== action) return;
      event.preventDefault();
      event.stopPropagation();
      if (event.repeat) return;
      if (event.key === 'Escape') {
        stopClockTimerKeyCapture();
        return;
      }
      const binding = timerBindingFromEvent(event);
      if (!binding) return;
      timerKeyCaptureAction = '';
      setClockTimerKey(action, binding);
    });
  });
  if (els.timerKeyResetBtn) els.timerKeyResetBtn.addEventListener('click', resetClockTimerKeys);
  document.addEventListener(
    'pointerdown',
    (event) => {
      if (!timerKeyCaptureAction) return;
      const btn = timerKeyButtonFor(timerKeyCaptureAction);
      if (btn && event.target instanceof Node && btn.contains(event.target)) return;
      stopClockTimerKeyCapture();
    },
    true,
  );
  window.addEventListener('blur', stopClockTimerKeyCapture);
  if (els.homeDateStyleSelect) {
    els.homeDateStyleSelect.addEventListener('change', () => {
      setHomeDisplayOption('date', 'style', els.homeDateStyleSelect.value, HOME_DATE_STYLES);
    });
  }
  if (els.homeDateEffectSelect) {
    els.homeDateEffectSelect.addEventListener('change', () => {
      setHomeDisplayOption('date', 'effect', els.homeDateEffectSelect.value, HOME_DATE_EFFECTS);
    });
  }

  // 名言警句设置
  if (els.homeQuoteVisibleToggle) {
    els.homeQuoteVisibleToggle.addEventListener('change', () => {
      homeDisplayPrefs.quote.enabled = els.homeQuoteVisibleToggle.checked;
      saveHomeDisplayPrefs();
      applyQuotePrefs();
    });
  }
  if (els.homeQuoteSizeInput) {
    const input = els.homeQuoteSizeInput;
    input.addEventListener('input', () => setQuoteFontSize(input.value));
    input.addEventListener('change', () => {
      setQuoteFontSize(input.value, { commit: true });
      if (els.homeQuoteSizeError) els.homeQuoteSizeError.textContent = '';
    });
  }
  if (els.homeQuoteColorInput) {
    els.homeQuoteColorInput.addEventListener('input', () => {
      const color = sanitizeQuoteColor(els.homeQuoteColorInput.value);
      homeDisplayPrefs.quote.color = color;
      if (els.homeQuoteColorValue) els.homeQuoteColorValue.textContent = color;
      saveHomeDisplayPrefs();
      applyQuotePrefs();
    });
  }
  if (els.homeQuoteBgToggle) {
    els.homeQuoteBgToggle.addEventListener('change', () => {
      homeDisplayPrefs.quote.bgEnabled = els.homeQuoteBgToggle.checked;
      saveHomeDisplayPrefs();
      syncQuoteStyleControls();
      applyQuotePrefs();
    });
  }
  if (els.homeQuoteBgInput) {
    els.homeQuoteBgInput.addEventListener('input', () => {
      const color = sanitizeQuoteColor(els.homeQuoteBgInput.value, QUOTE_BG_DEFAULT_COLOR);
      homeDisplayPrefs.quote.bgColor = color;
      if (els.homeQuoteBgValue) els.homeQuoteBgValue.textContent = color;
      saveHomeDisplayPrefs();
      applyQuotePrefs();
    });
  }
  if (els.homeQuoteBorderToggle) {
    els.homeQuoteBorderToggle.addEventListener('change', () => {
      homeDisplayPrefs.quote.borderEnabled = els.homeQuoteBorderToggle.checked;
      saveHomeDisplayPrefs();
      syncQuoteStyleControls();
      applyQuotePrefs();
    });
  }
  if (els.homeQuoteBorderInput) {
    els.homeQuoteBorderInput.addEventListener('input', () => {
      const color = sanitizeQuoteColor(els.homeQuoteBorderInput.value, QUOTE_BORDER_DEFAULT_COLOR);
      homeDisplayPrefs.quote.borderColor = color;
      if (els.homeQuoteBorderValue) els.homeQuoteBorderValue.textContent = color;
      saveHomeDisplayPrefs();
      applyQuotePrefs();
    });
  }
  if (els.homeQuoteBorderWidthSelect) {
    els.homeQuoteBorderWidthSelect.addEventListener('change', () => {
      const width = Number(els.homeQuoteBorderWidthSelect.value);
      if (!QUOTE_BORDER_WIDTHS.includes(width) || homeDisplayPrefs.quote.borderWidth === width) return;
      homeDisplayPrefs.quote.borderWidth = width;
      saveHomeDisplayPrefs();
      applyQuotePrefs();
    });
  }
  if (els.homeQuoteShadowSelect) {
    els.homeQuoteShadowSelect.addEventListener('change', () => {
      const shadow = els.homeQuoteShadowSelect.value;
      if (!Object.prototype.hasOwnProperty.call(QUOTE_TEXT_SHADOW_VALUES, shadow)) return;
      if (homeDisplayPrefs.quote.textShadow === shadow) return;
      homeDisplayPrefs.quote.textShadow = shadow;
      saveHomeDisplayPrefs();
      applyQuotePrefs();
    });
  }
  if (els.homeQuoteApiToggle) {
    els.homeQuoteApiToggle.addEventListener('change', async () => {
      const input = els.homeQuoteApiInput;
      const want = els.homeQuoteApiToggle.checked;
      const typedUrl = sanitizeQuoteApiUrl(input ? input.value : '');
      const savedUrl = sanitizeQuoteApiUrl(homeDisplayPrefs.quote.apiUrl);
      const url = typedUrl || savedUrl;
      if (want && !url) {
        els.homeQuoteApiToggle.checked = false;
        if (input) {
          input.classList.add('is-invalid');
          input.setAttribute('aria-invalid', 'true');
          input.focus();
        }
        setQuoteApiStatus('请先填写有效的 http:// 或 https:// API 接口地址', 'error');
        return;
      }
      homeDisplayPrefs.quote.apiEnabled = want;
      if (want) homeDisplayPrefs.quote.apiUrl = url;
      saveHomeDisplayPrefs();
      syncQuoteStyleControls();
      if (!want) {
        resetQuoteApiState();
        updateQuoteText({ mode: 'init' });
        renderQuoteApiStatus();
        return;
      }
      if (quoteState.apiUrl !== url || !quoteState.apiText) resetQuoteApiState();
      updateQuoteText({ mode: 'init' });
      const text = await requestQuoteFromApi({ announceError: true });
      if (text) toast('名言 API 接口连接成功');
    });
  }
  if (els.homeQuoteApiInput) {
    els.homeQuoteApiInput.addEventListener('input', () => {
      els.homeQuoteApiInput.classList.remove('is-invalid');
      els.homeQuoteApiInput.removeAttribute('aria-invalid');
    });
    els.homeQuoteApiInput.addEventListener('change', () => {
      void handleQuoteApiCommit();
    });
    els.homeQuoteApiInput.addEventListener('keydown', (event) => {
      if (event.key !== 'Enter') return;
      event.preventDefault();
      void handleQuoteApiCommit();
    });
  }
  if (els.homeQuoteApiTestBtn) {
    els.homeQuoteApiTestBtn.addEventListener('click', () => {
      void handleQuoteApiCommit();
    });
  }
  if (els.homeQuoteLengthSelect) {
    els.homeQuoteLengthSelect.addEventListener('change', () => {
      const max = Number(els.homeQuoteLengthSelect.value);
      if (!QUOTE_LENGTH_OPTIONS.includes(max) || homeDisplayPrefs.quote.maxLength === max) return;
      homeDisplayPrefs.quote.maxLength = max;
      saveHomeDisplayPrefs();
      setQuoteManageError('');
      renderQuoteLengthUi();
      renderQuoteCount();
      applyQuotePrefs();
    });
  }
  if (els.homeQuoteWrapSelect) {
    els.homeQuoteWrapSelect.addEventListener('change', () => {
      const style = els.homeQuoteWrapSelect.value;
      if (!QUOTE_WRAP_STYLES.includes(style) || homeDisplayPrefs.quote.wrapStyle === style) return;
      homeDisplayPrefs.quote.wrapStyle = style;
      saveHomeDisplayPrefs();
      syncQuoteWrapControls();
      applyQuoteWrapMarks();
    });
  }
  [els.homeQuoteWrapOpenInput, els.homeQuoteWrapCloseInput].forEach((input) => {
    if (!input) return;
    input.addEventListener('input', () => {
      const q = homeDisplayPrefs.quote;
      const open = sanitizeQuoteWrapSymbol(
        els.homeQuoteWrapOpenInput ? els.homeQuoteWrapOpenInput.value : q.wrapOpen,
        QUOTE_WRAP_PRESETS.corner.open,
      );
      const close = sanitizeQuoteWrapSymbol(
        els.homeQuoteWrapCloseInput ? els.homeQuoteWrapCloseInput.value : q.wrapClose,
        QUOTE_WRAP_PRESETS.corner.close,
      );
      if (q.wrapOpen === open && q.wrapClose === close) return;
      q.wrapOpen = open;
      q.wrapClose = close;
      saveHomeDisplayPrefs();
      applyQuoteWrapMarks();
    });
    input.addEventListener('blur', () => {
      const q = homeDisplayPrefs.quote;
      input.value = input === els.homeQuoteWrapOpenInput ? q.wrapOpen : q.wrapClose;
    });
  });
  if (els.homeQuoteLinesSelect) {
    els.homeQuoteLinesSelect.addEventListener('change', () => {
      const lines = els.homeQuoteLinesSelect.value === '2' ? 2 : 1;
      if (homeDisplayPrefs.quote.lines === lines) return;
      homeDisplayPrefs.quote.lines = lines;
      saveHomeDisplayPrefs();
      applyQuotePrefs();
    });
  }
  if (els.homeQuoteModeSelect) {
    els.homeQuoteModeSelect.addEventListener('change', () => {
      const rotation = els.homeQuoteModeSelect.value === 'random' ? 'random' : 'daily';
      if (homeDisplayPrefs.quote.rotation === rotation) return;
      homeDisplayPrefs.quote.rotation = rotation;
      saveHomeDisplayPrefs();
      applyQuotePrefs();
      updateQuoteText({ force: true });
    });
  }
  if (els.quoteSaveBtn) els.quoteSaveBtn.addEventListener('click', handleQuoteSave);
  if (els.quoteResetBtn) els.quoteResetBtn.addEventListener('click', handleQuoteReset);
  if (els.quoteImportBtn && els.quoteImportFile) {
    els.quoteImportBtn.addEventListener('click', () => {
      els.quoteImportFile.value = '';
      els.quoteImportFile.click();
    });
    els.quoteImportFile.addEventListener('change', () => {
      const file = els.quoteImportFile.files && els.quoteImportFile.files[0];
      if (file) handleQuoteImportFile(file);
      els.quoteImportFile.value = '';
    });
  }
  if (els.quoteNextBtn) els.quoteNextBtn.addEventListener('click', () => updateQuoteText({ mode: 'next' }));
  if (els.quoteWidget) els.quoteWidget.addEventListener('click', () => updateQuoteText({ mode: 'next' }));
  if (els.quoteWidgetPreview) els.quoteWidgetPreview.addEventListener('click', () => updateQuoteText({ mode: 'next' }));
  bindQuoteCopyTipEvents();
}

function tickClock() {
  const now = new Date();
  const clockCfg = homeDisplayPrefs.clock;
  const dateCfg = homeDisplayPrefs.date;
  const parts = homeClockParts(now, clockCfg.style);
  const setText = (node, value) => {
    if (node && node.textContent !== value) node.textContent = value;
  };
  if (els.clockHour) setText(els.clockHour, parts.hour);
  if (els.clockMinute) setText(els.clockMinute, parts.minute);
  if (els.clockSecond) setText(els.clockSecond, parts.second);
  if (els.clockPeriodPre) setText(els.clockPeriodPre, parts.periodPre);
  if (els.clockPeriodPost) setText(els.clockPeriodPost, parts.periodPost);
  if (els.clockPeriodPre) els.clockPeriodPre.hidden = !parts.periodPre;
  if (els.clockPeriodPost) els.clockPeriodPost.hidden = !parts.periodPost;
  if (els.clockColon2) els.clockColon2.hidden = !parts.hasSeconds;
  if (els.clockSecond) els.clockSecond.hidden = !parts.hasSeconds;
  els.clockTime.title = `${formatFull(now.getTime())} · ${
    timerState.status === 'running' ? '计时进行中，点击进入计时器' : '点击进入全屏时钟'
  }`;
  els.clockDate.textContent = formatHomeDate(now, dateCfg.style);
  els.clockDate.title = `${now.getFullYear()}年${now.getMonth() + 1}月${now.getDate()}日 · 点击打开日历`;

  // 名言警句：每日一句模式下跨天自动切换（API 模式下由接口提供，不随日期覆盖）
  if (
    !homeDisplayPrefs.quote.apiEnabled &&
    homeDisplayPrefs.quote.rotation === 'daily' &&
    quoteState.text &&
    quoteState.dayKey !== quoteDayKey(now)
  ) {
    updateQuoteText();
  }

  // 与整秒对齐的动效：每秒重新触发（冒号闪烁 / 秒跳心跳）
  if (clockCfg.effect === 'colon-blink') restartClockAnimation(els.clockTime, 'is-colon-tick');
  if (clockCfg.effect === 'pulse') restartClockAnimation(els.clockTime, 'is-tick-step');

  if (clockViewOpen) updateClockOverlay(now);
  if (calendarViewOpen && els.calendarCountdown) {
    // 跨天（含午夜）时自动刷新最近节日 / 自定义倒计时天数
    const todayKey = calendarDateKey(now.getFullYear(), now.getMonth(), now.getDate());
    if (todayKey !== lastCalendarCountdownDay) renderCalendarCountdown(now);
  }
}

/* ------------------------------ 导航：分类与磁贴 ----------------------------- */

function categoryTabNodes() {
  return Array.from(els.categoryTabs.children).filter((node) => node.classList && node.classList.contains('cat-tab'));
}

function buildCategoryTabs() {
  const frag = document.createDocumentFragment();
  navCategories.forEach((category, index) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'cat-tab';
    button.id = `cat-tab-${category.id}`;
    button.dataset.index = String(index);
    button.setAttribute('role', 'tab');
    button.setAttribute('aria-controls', 'siteGrid');
    const activeTab = currentCategory >= 0 && index === currentCategory;
    button.setAttribute('aria-selected', String(activeTab));
    button.tabIndex = activeTab || (currentCategory < 0 && index === 0) ? 0 : -1;
    button.replaceChildren();
    if (category.iconMode === 'font' && category.iconFont) {
      button.appendChild(makeEl('span', 'cat-tab-icon', category.iconFont));
    } else if (category.iconMode === 'image' && category.iconImage) {
      const iconImg = document.createElement('img');
      iconImg.className = 'cat-tab-img';
      iconImg.src = category.iconImage;
      iconImg.alt = '';
      iconImg.width = 15;
      iconImg.height = 15;
      button.appendChild(iconImg);
    }
    button.appendChild(document.createTextNode(category.name));
    const pathName = category.parentName ? `${category.parentName} / ${category.name}` : category.name;
    button.title = `${pathName} · ${category.links.length} 个站点${category.loginVisible ? ' · 登录可见' : ''}${category.viewMode === 'password' ? ' · 密码查看' : ''}`;
    button.setAttribute('aria-label', `${pathName}，${category.links.length} 个站点`);
    if (activeTab) button.classList.add('is-active');
    button.addEventListener('click', () => selectCategory(index, { reveal: true }));
    button.addEventListener('keydown', onCategoryTabKeydown);
    frag.appendChild(button);
  });
  // 保留固定在分类栏上方 40px 处的分页点容器
  els.categoryTabs.replaceChildren(frag, els.pager);
}

function focusActiveCategoryTab() {
  if (currentCategory < 0) return;
  const tab = categoryTabNodes()[currentCategory];
  if (tab && typeof tab.focus === 'function') {
    tab.focus({ preventScroll: true });
    keepTabVisible(tab);
  }
}

function onCategoryTabKeydown(event) {
  if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight' && event.key !== 'Home' && event.key !== 'End') return;
  event.preventDefault();
  const total = navCategories.length;
  if (!total) return;
  if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
    if (event.repeat) return;
    navigateDirection(event.key === 'ArrowLeft' ? -1 : 1);
    focusActiveCategoryTab();
    return;
  }
  const nextIndex = event.key === 'Home' ? 0 : total - 1;
  selectCategory(nextIndex, { reveal: true });
  const nextTab = els.categoryTabs.querySelector(`[data-index="${nextIndex}"]`);
  if (nextTab) {
    nextTab.focus();
    keepTabVisible(nextTab);
  }
}

const NAV_BODY_TABS_GAP = 40; // 展开的磁贴面板下边框距分类栏上边框的距离（px）

/**
 * 首页底部固定区域占用的高度：分类栏（含 bottom 间距）+ 分类栏上方 40px 处的分页点（高 24px）
 * + 12px 留白，布局时预留底部空间，避免磁贴 / 分页点与分类栏互相遮挡。
 */
function categoryTabsBottomReserve() {
  if (!els.categoryTabs) return 0;
  const rect = els.categoryTabs.getBoundingClientRect();
  if (!rect.height) return 0;
  const bottomOffset = parseFloat(window.getComputedStyle(els.categoryTabs).bottom) || 0;
  const pagerHeight = els.pager ? els.pager.offsetHeight || 0 : 0;
  return rect.height + bottomOffset + 40 + pagerHeight + 12;
}

/** 编辑模式提示条：下边框始终位于底部分类栏上边框上方 4px（随分类栏高度 / 换行与窗口大小动态计算）。 */
function syncEditBannerBottom() {
  if (!els.editBanner || !els.categoryTabs) return;
  const rect = els.categoryTabs.getBoundingClientRect();
  if (!rect.height) return;
  els.editBanner.style.bottom = `${window.innerHeight - rect.top + 4}px`;
}

/**
 * 磁贴面板可用的纵向空间：上边界为搜索框下边框（面板上边框不得越过），
 * 下边界为分类栏上边框上方 40px（面板下边框对齐）。
 */
function navSpaceMetrics() {
  if (!els.searchShell || !els.categoryTabs) return null;
  const searchRect = els.searchShell.getBoundingClientRect();
  const tabsRect = els.categoryTabs.getBoundingClientRect();
  if (!searchRect.height || !tabsRect.height) return null;
  const topLimit = searchRect.bottom;
  const bottomLimit = tabsRect.top - NAV_BODY_TABS_GAP;
  return { topLimit, bottomLimit, available: Math.max(0, bottomLimit - topLimit) };
}

/**
 * 让磁贴面板 .nav-body 的下边框始终落在分类栏上边框上方 40px 处：
 * 面板高度不足时通过 margin-top 把多余空间留在搜索框与面板之间（不固定该间距）；
 * 面板高度超过可用空间时 margin-top 为 0，上边框贴住搜索框下边框而不越过。
 */
function syncNavBodyPosition() {
  if (!els.navBody || !els.searchShell || !els.categoryTabs) return;
  const searchRect = els.searchShell.getBoundingClientRect();
  const tabsRect = els.categoryTabs.getBoundingClientRect();
  if (!tabsRect.height) return;
  const bottomLimit = tabsRect.top - NAV_BODY_TABS_GAP;
  const height = els.navBody.getBoundingClientRect().height;
  const marginTop = Math.max(0, bottomLimit - searchRect.bottom - height);
  els.navBody.style.marginTop = `${marginTop}px`;
}

function estimateTileLabelBlock() {
  const probe = els.siteGrid.querySelector('.tile-label');
  if (probe) return probe.offsetHeight + (parseFloat(window.getComputedStyle(probe).marginTop) || 0);
  const compact = window.innerHeight <= 800;
  return (compact ? 13 : 13.5) * 1.32 + (compact ? 6 : 9);
}

/**
 * 自适应行数：按当前视口高度与理想磁贴尺寸（clamp(64px, 9.1vh, 88px)）估算每页可容纳的行数。
 * 200px 间距、分类栏高度与上方 40px 的分页点占位都会计入底部预留高度。
 */
function estimateAutoRows() {
  let available;
  const space = navSpaceMetrics();
  if (space) {
    available = space.available;
  } else {
    const gridTop = documentTop(els.siteGrid);
    const stageStyle = window.getComputedStyle(els.stage);
    const stagePadBottom = Math.max(parseFloat(stageStyle.paddingBottom) || 0, categoryTabsBottomReserve());
    available = window.innerHeight - gridTop - stagePadBottom;
  }
  const rowGap = parseFloat(window.getComputedStyle(els.siteGrid).rowGap) || 0;
  const idealTile = clamp(window.innerHeight * 0.091, 64, 88);
  const rowBlock = idealTile + estimateTileLabelBlock() + rowGap;
  return clamp(Math.floor((available + rowGap) / rowBlock), 1, 5);
}

/** 自适应列数：按窗口可用宽度估算（约每 210px 一列），限制在 5~8 列 */
function computeAutoCols() {
  const stageStyle = window.getComputedStyle(els.stage);
  const paddingX = (parseFloat(stageStyle.paddingLeft) || 0) + (parseFloat(stageStyle.paddingRight) || 0);
  const available = Math.max(0, window.innerWidth - paddingX);
  return clamp(Math.floor(available / AUTO_COL_FOOTPRINT), MIN_GRID_COLS, MAX_GRID_COLS);
}

/** 当前页面布局：{ mode, cols, rows, pageSize } */
function computeNavLayout() {
  const mode = Object.prototype.hasOwnProperty.call(LAYOUT_MODES, ui.layout) ? ui.layout : 'auto';
  const cols = mode === 'auto' ? computeAutoCols() : clamp(Number(mode) || MIN_GRID_COLS, MIN_GRID_COLS, MAX_GRID_COLS);
  const rows = estimateAutoRows();
  return { mode, cols, rows, pageSize: cols * rows };
}

function layoutSignature(layout) {
  return `${layout.mode}:${layout.cols}x${layout.rows}`;
}

function buildPager() {
  const category = navCategories[currentCategory] || navCategories[0];
  const layout = computeNavLayout();
  const total = category ? category.links.length : 0;
  const pageCount = Math.ceil(total / layout.pageSize);
  currentPage = pageCount > 0 ? clamp(currentPage, 0, pageCount - 1) : 0;

  const frag = document.createDocumentFragment();
  for (let page = 0; page < pageCount; page += 1) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'pager-dot';
    button.dataset.page = String(page);
    const active = page === currentPage;
    if (active) {
      button.classList.add('is-active');
      button.setAttribute('aria-current', 'true');
    }
    button.setAttribute('aria-label', `第 ${page + 1} 页${pageCount > 1 ? `，共 ${pageCount} 页` : ''}`);
    button.title = pageCount > 1 ? `切换到第 ${page + 1} 页` : '第 1 页';
    button.addEventListener('click', () => selectPage(page));
    frag.appendChild(button);
  }
  els.pager.replaceChildren(frag);
}

function selectPage(page, { direction } = {}) {
  const category = navCategories[currentCategory] || navCategories[0];
  if (!category) return;
  const pageCount = Math.ceil(category.links.length / computeNavLayout().pageSize);
  if (pageCount <= 1) return;
  const nextPage = ((page % pageCount) + pageCount) % pageCount;
  if (nextPage === currentPage) return;
  const slideDirection =
    typeof direction === 'number' && direction !== 0 ? Math.sign(direction) : nextPage > currentPage ? 1 : -1;
  currentPage = nextPage;
  buildPager();
  closeSuggestions();
  renderGrid(true, slideDirection);
}

function keepTabVisible(tab) {
  if (els.categoryTabs.scrollWidth <= els.categoryTabs.clientWidth + 2) return;
  tab.scrollIntoView({ behavior: reducedMotion() ? 'auto' : 'smooth', block: 'nearest', inline: 'center' });
}

function selectCategory(index, { focusTab = false, direction, force = false, skipGuard = false, reveal = false, lastPage = false } = {}) {
  const total = navCategories.length;
  if (!total) return;
  const nextIndex = ((index % total) + total) % total;
  const guardedCategory = navCategories[nextIndex];
  if (
    !skipGuard &&
    guardedCategory &&
    guardedCategory.viewMode === 'password' &&
    ui.security &&
    ui.security.enabled &&
    !catUnlockedIds.has(guardedCategory.id)
  ) {
    openCategoryUnlock(nextIndex, guardedCategory);
    return;
  }
  if (reveal) revealNavBody();
  const changed = nextIndex !== currentCategory;
  const previousIndex = currentCategory;
  currentCategory = nextIndex;
  if (lastPage) {
    // 向前翻到上一个分类时落在它的最后一页
    const pageSize = computeNavLayout().pageSize;
    const totalLinks = guardedCategory && Array.isArray(guardedCategory.links) ? guardedCategory.links.length : 0;
    currentPage = Math.max(0, Math.ceil(totalLinks / pageSize) - 1);
  } else if (changed) {
    currentPage = 0;
  }
  const category = navCategories[currentCategory] || navCategories[0];

  const tabNodes = categoryTabNodes();
  tabNodes.forEach((tab, tabIndex) => {
    const active = tabIndex === currentCategory;
    tab.classList.toggle('is-active', active);
    tab.setAttribute('aria-selected', String(active));
    tab.tabIndex = active ? 0 : -1;
  });
  buildPager();

  if (focusTab) {
    const activeTab = tabNodes[currentCategory];
    if (activeTab) {
      activeTab.focus();
      keepTabVisible(activeTab);
    }
  } else if (changed) {
    const activeTab = tabNodes[currentCategory];
    if (activeTab) keepTabVisible(activeTab);
  }

  closeSuggestions();
  if (changed || force || !els.siteGrid.childElementCount) {
    const delta = nextIndex - previousIndex;
    const slideDirection =
      typeof direction === 'number' && direction !== 0
        ? Math.sign(direction)
        : delta === 0
          ? 0
          : delta > 0
            ? 1
            : -1;
    renderGrid(changed, slideDirection);
  }
  els.siteGrid.setAttribute('aria-labelledby', `cat-tab-${category.id}`);
}

function buildTile(link, category, index = 0) {
  const anchor = document.createElement('a');
  anchor.className = 'tile';
  anchor.href = link.url;
  anchor.target = '_blank';
  anchor.rel = 'noopener noreferrer';
  anchor.draggable = false;
  anchor.title = link.fullName;
  anchor.dataset.url = link.url;
  anchor.dataset.linkId = link.id;
  anchor.setAttribute('aria-label', `${link.fullName}，${category.name}，在新标签页打开`);
  anchor.style.setProperty('--tile-bg', paletteFor(`${link.url}|${link.name}`));
  anchor.style.setProperty('--wiggle-delay', `${-0.06 * (index % 9)}s`);

  const icon = makeEl('span', 'tile-icon');
  icon.setAttribute('aria-hidden', 'true');

  const app = makeEl('span', 'tile-app');
  const img = document.createElement('img');
  img.alt = '';
  img.width = 40;
  img.height = 40;
  img.decoding = 'async';
  img.draggable = false;
  // 优先使用随扩展打包的本地图标（离线可用）；没有图标或加载失败时显示默认地球图片。
  const fallbackSrc = assetUrl(DEFAULT_SITE_ICON);
  let usingFallback = false;
  img.addEventListener('error', () => {
    if (usingFallback) return;
    usingFallback = true;
    anchor.classList.add('is-default-icon');
    img.src = fallbackSrc;
  });
  if (link.icon) {
    img.src = assetUrl(link.icon);
  } else {
    usingFallback = true;
    anchor.classList.add('is-default-icon');
    img.src = fallbackSrc;
  }
  app.appendChild(img);

  const label = makeEl('span', 'tile-label', link.name);
  icon.appendChild(app);
  anchor.append(icon, label);

  // 编辑模式右上角的红色 ❌ 删除按钮（单色矢量图标）
  const removeBtn = makeEl('span', 'tile-delete');
  removeBtn.setAttribute('role', 'button');
  removeBtn.setAttribute('aria-label', `删除 ${link.name}`);
  removeBtn.title = '删除该站点';
  removeBtn.appendChild(svgIcon('i-remove'));
  anchor.appendChild(removeBtn);
  return anchor;
}

/** 计算元素在文档中的纵向位置（基于 offsetTop，不受 transform / 动画影响）。 */
function documentTop(node) {
  let top = 0;
  let current = node;
  while (current) {
    top += current.offsetTop || 0;
    current = current.offsetParent;
  }
  return top;
}

/**
 * 按当前布局的行数、列数与视口尺寸计算网格宽度与磁贴尺寸：
 * - 网格按每列 108px 基准宽排布，窗口较窄或 6/7/8 列时按可用宽度等比收缩；
 * - 磁贴尺寸同时受行高与列宽限制，保证每页站点在一屏内完整显示。
 */
function layoutGrid(layout = computeNavLayout()) {
  const category = navCategories[currentCategory] || navCategories[0];
  if (!category) return;
  const { rows, cols } = layout;
  els.siteGrid.dataset.rows = String(rows);
  els.siteGrid.style.setProperty('--cols', String(cols));

  const stageStyle = window.getComputedStyle(els.stage);
  const stagePadX = (parseFloat(stageStyle.paddingLeft) || 0) + (parseFloat(stageStyle.paddingRight) || 0);
  const availableWidth = Math.max(0, window.innerWidth - stagePadX);
  const gridStyle = window.getComputedStyle(els.siteGrid);
  const columnGap = parseFloat(gridStyle.columnGap) || 0;
  const idealWidth = cols * 108 + columnGap * (cols - 1);
  const gridWidth = Math.min(availableWidth, idealWidth);
  els.siteGrid.style.width = `${Math.round(gridWidth)}px`;
  const cellWidth = Math.max(0, (gridWidth - columnGap * (cols - 1)) / cols);

  const firstLabel = els.siteGrid.querySelector('.tile-label');
  if (!firstLabel) {
    els.siteGrid.style.removeProperty('--tile-size');
    syncNavBodyPosition();
    return;
  }

  const rowGap = parseFloat(gridStyle.rowGap) || 0;
  const labelStyle = window.getComputedStyle(firstLabel);
  const labelBlock = firstLabel.offsetHeight + (parseFloat(labelStyle.marginTop) || 0);
  let available;
  const space = navSpaceMetrics();
  if (space) {
    available = space.available;
  } else {
    const gridTop = documentTop(els.siteGrid);
    const stagePadBottom = Math.max(parseFloat(stageStyle.paddingBottom) || 0, categoryTabsBottomReserve());
    available = window.innerHeight - gridTop - stagePadBottom;
  }
  const roomPerRow = (available - rowGap * (rows - 1)) / rows;
  const tileSize = clamp(Math.floor(Math.min(roomPerRow - labelBlock, cellWidth)), 40, 88);
  els.siteGrid.style.setProperty('--tile-size', `${tileSize}px`);
  syncNavBodyPosition();
}

function renderEmptyHomeCategories() {
  els.categoryTabs.replaceChildren(els.pager);
  els.pager.replaceChildren();
  const empty = makeEl('div', 'grid-empty');
  empty.append(makeEl('strong', '', '暂无可用分类'), makeEl('span', '', '可在「设置中心 → 分类管理」中创建或启用分类'));
  els.siteGrid.replaceChildren(empty);
  els.siteGrid.removeAttribute('aria-labelledby');
  els.siteGrid.setAttribute('aria-label', '暂无可用分类');
  els.siteGrid.style.removeProperty('--cols');
  els.siteGrid.style.removeProperty('--tile-size');
  syncNavBodyPosition();
}

function renderGrid(animate = true, direction = 0) {
  const category = navCategories[currentCategory] || navCategories[0];
  if (!category) {
    renderEmptyHomeCategories();
    return;
  }
  const layout = computeNavLayout();
  const total = category.links.length;
  const pageCount = Math.max(1, Math.ceil(total / layout.pageSize));
  currentPage = clamp(currentPage, 0, pageCount - 1);
  const pageStart = currentPage * layout.pageSize;
  const pageLinks = category.links.slice(pageStart, pageStart + layout.pageSize);

  els.siteGrid.style.setProperty('--cols', String(layout.cols));
  els.siteGrid.dataset.layout = layout.mode;
  appliedLayoutKey = layoutSignature(layout);
  const pageInfo = total > layout.pageSize ? `，第 ${currentPage + 1} / ${pageCount} 页` : '';
  els.siteGrid.setAttribute('aria-label', `${category.name}${pageInfo}，${total} 个站点`);
  els.siteGrid.setAttribute('aria-labelledby', `cat-tab-${category.id}`);

  const frag = document.createDocumentFragment();
  if (!total) {
    const empty = makeEl('div', 'grid-empty');
    empty.append(makeEl('strong', '', '这个分类还没有站点'), makeEl('span', '', '右键页面选择“添加网站”，或长按右键进入编辑模式'));
    frag.appendChild(empty);
  } else {
    pageLinks.forEach((link, index) => frag.appendChild(buildTile(link, category, pageStart + index)));
  }
  els.siteGrid.replaceChildren(frag);

  // 先按当前布局与视口高度调整磁贴尺寸，再播放入场动画
  layoutGrid(layout);

  if (animate && !reducedMotion() && typeof els.siteGrid.animate === 'function') {
    const offsetX = direction === 0 ? 0 : direction * 28;
    const offsetY = direction === 0 ? 10 : 0;
    els.siteGrid.animate(
      [
        { opacity: 0, transform: `translate(${offsetX}px, ${offsetY}px) scale(0.988)` },
        { opacity: 1, transform: 'translate(0, 0) scale(1)' },
      ],
      { duration: 280, easing: 'cubic-bezier(0.2, 0.8, 0.2, 1)' },
    );
  }
}

function stepCategory(direction, { lastPage = false } = {}) {
  if (currentCategory < 0) {
    selectCategory(direction >= 0 ? 0 : navCategories.length - 1, { direction, reveal: true, lastPage });
    return;
  }
  selectCategory(currentCategory + direction, { direction, reveal: true, lastPage });
}

const DEFAULT_BACKUP_INTERVAL = 30;

/**
 * 让磁贴面板从浏览器可视页面底部缓慢弹出（先快后慢）：
 * 由视口底部上移到最终位置（下边框距分类栏上边框 40px，上边框不越过搜索框下边框），
 * 动画结束后完全交给 CSS 定位。
 */
function revealNavBody() {
  if (!els.navBody || navBodyOpen) return;
  if (navBodyAnimation) {
    navBodyAnimation.cancel();
    navBodyAnimation = null;
  }
  syncNavBodyPosition();
  navBodyOpen = true;
  els.navBody.classList.remove('is-closing');
  els.navBody.classList.add('is-open');
  els.navBody.setAttribute('aria-hidden', 'false');
  els.pager.classList.add('is-visible');
  if (reducedMotion() || typeof els.navBody.animate !== 'function') return;
  const rect = els.navBody.getBoundingClientRect();
  const startOffset = Math.max(0, window.innerHeight - rect.top) + 16;
  navBodyAnimation = els.navBody.animate(
    [
      { transform: `translateY(${startOffset}px)`, opacity: 0 },
      { transform: 'translateY(0)', opacity: 1 },
    ],
    { duration: navAnimMs(), easing: NAV_BODY_EASE },
  );
  const animation = navBodyAnimation;
  const clear = () => {
    if (navBodyAnimation === animation) navBodyAnimation = null;
  };
  animation.addEventListener('finish', clear);
  animation.addEventListener('cancel', clear);
}

/** 面板关闭后清除分类高亮与选中状态：下次向下滚动滚轮仍从第一个分类开始打开。 */
function clearCategorySelection() {
  currentCategory = -1;
  currentPage = 0;
  categoryTabNodes().forEach((tab, index) => {
    tab.classList.remove('is-active');
    tab.setAttribute('aria-selected', 'false');
    tab.tabIndex = index === 0 ? 0 : -1;
  });
}

/**
 * 收起磁贴面板：滑向浏览器可视底部并慢慢淡出（0.8 秒、先快后慢），结束后恢复 CSS 默认隐藏。
 */
function hideNavBody() {
  if (!els.navBody || !navBodyOpen) return;
  if (navBodyAnimation) {
    navBodyAnimation.cancel();
    navBodyAnimation = null;
  }
  navBodyOpen = false;
  clearCategorySelection();
  els.pager.classList.remove('is-visible');
  els.navBody.setAttribute('aria-hidden', 'true');
  const settleImmediate = () => {
    els.navBody.classList.remove('is-open', 'is-closing');
  };
  if (reducedMotion() || typeof els.navBody.animate !== 'function') {
    settleImmediate();
    return;
  }
  els.navBody.classList.add('is-closing');
  const rect = els.navBody.getBoundingClientRect();
  const downOffset = Math.max(0, window.innerHeight - rect.top) + 16;
  const animation = els.navBody.animate(
    [
      { transform: 'translateY(0)', opacity: 1 },
      { transform: `translateY(${downOffset}px)`, opacity: 0 },
    ],
    // fill: 'forwards' 让动画结束到下一帧回调前保持在「已滑下并透明」状态，避免闪回可见
    { duration: navAnimMs(), easing: NAV_BODY_EASE, fill: 'forwards' },
  );
  navBodyAnimation = animation;
  const settle = () => {
    if (navBodyAnimation !== animation) return;
    navBodyAnimation = null;
    if (!navBodyOpen) {
      settleImmediate();
      animation.cancel();
    }
  };
  animation.addEventListener('finish', settle);
  animation.addEventListener('cancel', settle);
}

/**
 * 首页非编辑状态下，点击分类栏（含其上方的分页点）之外的区域时收起磁贴面板。
 * 面板已展开时，右键菜单的「编辑导航 / 添加网站」及随后打开的站点编辑弹窗属于同一操作流程：
 * 既不收起面板，也不重新播放展开动画。
 */
function onDocumentClickHideNavBody(event) {
  if (editMode || !navBodyOpen) return;
  const target = event.target instanceof Element ? event.target : null;
  if (!target) {
    hideNavBody();
    return;
  }
  if (target.closest('.category-tabs')) return;
  if (target.closest('[data-keep-nav-open]')) return;
  if (isLinkEditorOpen() && target.closest('#linkEditor, #linkEditorBackdrop, .modal-backdrop')) return;
  hideNavBody();
}

/* ------------------------------ 搜索与搜索建议 ------------------------------ */

function renderEngineUi() {
  const engine = getEngineById(ui.engine) || getEngineList()[0];
  if (!engine) return;
  if (ui.engine !== engine.id) ui.engine = engine.id;
  setEngineGlyphContent(els.engineGlyph, engine);
  if (els.bgPreviewGlyph) setEngineGlyphContent(els.bgPreviewGlyph, engine);
  Array.from(els.engineMenu.children).forEach((option) => {
    const active = option.dataset.engine === engine.id;
    option.classList.toggle('is-active', active);
    option.setAttribute('aria-selected', String(active));
  });
  renderEngineManageList();
}

function buildEngineMenu() {
  const engines = getEngineList();
  const frag = document.createDocumentFragment();
  engines.forEach((engine) => {
    const option = document.createElement('button');
    option.type = 'button';
    option.className = 'engine-option';
    option.dataset.engine = engine.id;
    option.setAttribute('role', 'option');
    option.setAttribute('aria-selected', 'false');

    const glyph = makeEl('span', 'engine-glyph');
    setEngineGlyphContent(glyph, engine);
    glyph.setAttribute('aria-hidden', 'true');
    const name = makeEl('span', 'engine-name', engine.name);
    const check = svgIcon('i-check', 'engine-check');

    option.append(glyph, name, check);
    option.addEventListener('click', () => setEngine(engine.id, { focusSearch: true }));
    frag.appendChild(option);
  });
  els.engineMenu.replaceChildren(frag);
}

function setEngine(key, { focusSearch = false, quiet = false } = {}) {
  const engine = getEngineById(key);
  if (!engine) return;
  ui.engine = engine.id;
  persistUiNow();
  renderEngineUi();
  closeEngineMenu();
  if (els.searchInput.value.trim()) updateSuggestions();
  if (focusSearch) els.searchInput.focus();
  if (!quiet) toast(`已切换搜索引擎：${engine.name}`);
}

/* --------------------------- 设置中心：搜索引擎管理 --------------------------- */

/** 刷新编辑弹窗内的图标预览（实时显示图片地址 / SVG 代码；非法输入回退为首字）。 */
function updateEngineEditPreview() {
  const node = els.engineEditPreview;
  if (!node) return;
  const name = els.engineEditName ? els.engineEditName.value.trim() : '';
  const rawIcon = els.engineEditIcon ? els.engineEditIcon.value : '';
  const result = normalizeEngineIcon(rawIcon);
  const icon = typeof result === 'string' ? result : '';
  setEngineGlyphContent(node, {
    glyph: (Array.from(name)[0] || '?').toUpperCase(),
    icon,
  });
}

function openEngineEditor(id = '') {
  if (!els.engineEditModal) return;
  const engine = id ? getEngineById(id) : null;
  if (id && !engine) return;
  closeEngineMenu();
  engineEditorReturnFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
  engineEditorId = engine ? engine.id : '';
  if (els.engineEditTitle) els.engineEditTitle.textContent = engine ? '修改搜索引擎' : '添加搜索引擎';
  if (els.engineEditSubmit) els.engineEditSubmit.textContent = engine ? '保存' : '添加';
  if (els.engineEditName) els.engineEditName.value = engine ? engine.name : '';
  if (els.engineEditUrl) els.engineEditUrl.value = engine ? engine.searchUrl : '';
  if (els.engineEditIcon) els.engineEditIcon.value = engine ? engine.icon || '' : '';
  if (els.engineEditError) els.engineEditError.textContent = '';
  updateEngineEditPreview();
  if (els.engineEditBackdrop) els.engineEditBackdrop.hidden = false;
  els.engineEditModal.hidden = false;
  document.body.classList.add('editor-open');
  window.setTimeout(() => {
    if (els.engineEditModal && !els.engineEditModal.hidden && els.engineEditName) {
      els.engineEditName.focus();
      els.engineEditName.select();
    }
  }, 40);
}

function closeEngineEditor({ restoreFocus = true } = {}) {
  if (!els.engineEditModal || els.engineEditModal.hidden) return;
  els.engineEditModal.hidden = true;
  if (els.engineEditBackdrop) els.engineEditBackdrop.hidden = true;
  document.body.classList.remove('editor-open');
  engineEditorId = '';
  if (els.engineEditError) els.engineEditError.textContent = '';
  const target = engineEditorReturnFocus;
  engineEditorReturnFocus = null;
  if (restoreFocus && target && document.contains(target) && typeof target.focus === 'function') {
    target.focus({ preventScroll: true });
  }
}

function renderEngineManageList() {
  if (!els.engineManageList) return;
  const engines = getEngineList();
  const frag = document.createDocumentFragment();
  engines.forEach((engine) => {
    const row = makeEl('div', `engine-manage-row${engine.id === ui.engine ? ' is-default' : ''}`);
    row.dataset.engineId = engine.id;
    row.tabIndex = 0;
    row.setAttribute('role', 'button');
    row.title = '点击修改搜索引擎';
    row.setAttribute('aria-label', `修改搜索引擎 ${engine.name}`);

    const dragHandle = makeEl('span', 'engine-drag-handle');
    dragHandle.title = '拖动调整顺序（同步到首页切换列表）';
    dragHandle.setAttribute('aria-label', `拖动调整 ${engine.name} 的顺序`);
    dragHandle.innerHTML =
      '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true" fill="currentColor"><circle cx="9" cy="6" r="1.7"></circle><circle cx="15" cy="6" r="1.7"></circle><circle cx="9" cy="12" r="1.7"></circle><circle cx="15" cy="12" r="1.7"></circle><circle cx="9" cy="18" r="1.7"></circle><circle cx="15" cy="18" r="1.7"></circle></svg>';

    const glyph = makeEl('span', 'engine-glyph');
    setEngineGlyphContent(glyph, engine);
    glyph.setAttribute('aria-hidden', 'true');

    const info = makeEl('div', 'engine-manage-info');
    const nameRow = makeEl('div', 'engine-manage-name');
    nameRow.appendChild(makeEl('span', '', engine.name));
    if (engine.id === ui.engine) nameRow.appendChild(makeEl('span', 'engine-manage-badge', '默认'));
    if (!engine.builtin) nameRow.appendChild(makeEl('span', 'engine-manage-badge is-custom', '自定义'));
    const url = makeEl('div', 'engine-manage-url', engine.searchUrl);
    url.title = engine.searchUrl;
    info.append(nameRow, url);

    const actions = makeEl('div', 'engine-manage-actions');
    if (engine.id !== ui.engine) {
      const useBtn = makeEl('button', 'link-btn', '设为默认');
      useBtn.type = 'button';
      useBtn.addEventListener('click', () => setEngine(engine.id));
      actions.appendChild(useBtn);
    }
    const delBtn = makeEl('button', 'link-btn danger', '删除');
    delBtn.type = 'button';
    delBtn.disabled = engines.length <= 1;
    delBtn.title = engines.length <= 1 ? '至少保留一个搜索引擎' : `删除 ${engine.name}`;
    delBtn.addEventListener('click', () => deleteEngine(engine.id));
    actions.appendChild(delBtn);

    row.addEventListener('click', (event) => {
      const target = event.target instanceof Element ? event.target : null;
      if (!target) return;
      if (target.closest('.engine-drag-handle') || target.closest('.engine-manage-actions')) return;
      openEngineEditor(engine.id);
    });
    row.addEventListener('keydown', (event) => {
      if (event.target !== row) return;
      if (event.key !== 'Enter' && event.key !== ' ') return;
      event.preventDefault();
      openEngineEditor(engine.id);
    });

    row.append(dragHandle, glyph, info, actions);
    frag.appendChild(row);
  });
  els.engineManageList.replaceChildren(frag);
}

async function handleEngineEditorSubmit(event) {
  event.preventDefault();
  if (!els.engineEditModal || els.engineEditModal.hidden) return;
  const errorEl = els.engineEditError;
  if (errorEl) errorEl.textContent = '';
  const editing = engineEditorId ? getEngineById(engineEditorId) : null;
  if (engineEditorId && !editing) {
    closeEngineEditor({ restoreFocus: false });
    return;
  }
  const showError = (message, field) => {
    if (errorEl) errorEl.textContent = message;
    if (field && typeof field.focus === 'function') field.focus();
  };
  const name = cleanEngineText(els.engineEditName ? els.engineEditName.value : '', 16);
  const searchUrl = els.engineEditUrl ? els.engineEditUrl.value.trim() : '';
  const rawIcon = els.engineEditIcon ? els.engineEditIcon.value : '';
  if (!name) {
    showError('请填写搜索引擎名称', els.engineEditName);
    return;
  }
  const engines = getEngineList();
  if (engines.some((engine) => engine.id !== engineEditorId && engine.name.toLowerCase() === name.toLowerCase())) {
    showError('已存在同名搜索引擎', els.engineEditName);
    return;
  }
  if (!searchUrl) {
    showError('请填写搜索网址', els.engineEditUrl);
    return;
  }
  if (!/^https?:\/\/[^\s]+$/i.test(searchUrl)) {
    showError('搜索网址须以 http:// 或 https:// 开头', els.engineEditUrl);
    return;
  }
  if (searchUrl.length > 500) {
    showError('搜索网址过长（最多 500 个字符）', els.engineEditUrl);
    return;
  }
  const iconResult = normalizeEngineIcon(rawIcon);
  if (iconResult === null) {
    showError('图标仅支持 ico / png / jpg / svg 图片地址或完整 <svg>…</svg> 代码（图片按原地址显示，不转换为 data）', els.engineEditIcon);
    return;
  }
  const icon = iconResult;
  if (editing) {
    if (editing.builtin) {
      ui.engineOverrides = { ...(ui.engineOverrides || {}), [editing.id]: { name, icon, searchUrl } };
    } else {
      const glyph = (Array.from(name)[0] || '?').toUpperCase();
      ui.customEngines = (ui.customEngines || []).map((item) =>
        item.id === editing.id ? { ...item, name, glyph, icon, searchUrl } : item,
      );
    }
    await persistUiNow();
    buildEngineMenu();
    renderEngineUi();
    if (els.searchInput.value.trim()) updateSuggestions();
    closeEngineEditor({ restoreFocus: false });
    toast(`已保存搜索引擎：${name}`);
    return;
  }
  if ((ui.customEngines || []).length >= MAX_CUSTOM_ENGINES) {
    showError(`最多添加 ${MAX_CUSTOM_ENGINES} 个自定义搜索引擎`, els.engineEditName);
    return;
  }
  const id = `custom-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
  const glyph = (Array.from(name)[0] || '?').toUpperCase();
  const existingIds = getEngineList().map((engine) => engine.id);
  const baseOrder = [];
  (Array.isArray(ui.engineOrder) ? ui.engineOrder : []).forEach((engineId) => {
    if (existingIds.includes(engineId) && !baseOrder.includes(engineId)) baseOrder.push(engineId);
  });
  existingIds.forEach((engineId) => {
    if (!baseOrder.includes(engineId)) baseOrder.push(engineId);
  });
  ui.customEngines = [...(ui.customEngines || []), { id, name, glyph, icon, searchUrl }];
  ui.engineOrder = [...baseOrder, id];
  await persistUiNow();
  buildEngineMenu();
  renderEngineUi();
  if (els.searchInput.value.trim()) updateSuggestions();
  closeEngineEditor({ restoreFocus: false });
  toast(`已添加搜索引擎：${name}`);
}

async function deleteEngine(id) {
  const engines = getEngineList();
  const target = engines.find((engine) => engine.id === id);
  if (!target) return;
  if (engines.length <= 1) {
    toast('至少需要保留一个搜索引擎', true);
    return;
  }
  if (target.builtin) {
    if (!ui.removedEngines.includes(id)) ui.removedEngines.push(id);
    if (ui.engineOverrides && Object.prototype.hasOwnProperty.call(ui.engineOverrides, id)) {
      const nextOverrides = { ...ui.engineOverrides };
      delete nextOverrides[id];
      ui.engineOverrides = nextOverrides;
    }
  } else {
    ui.customEngines = (ui.customEngines || []).filter((engine) => engine.id !== id);
  }
  if (Array.isArray(ui.engineOrder)) ui.engineOrder = ui.engineOrder.filter((engineId) => engineId !== id);
  if (ui.engine === id) {
    const remaining = getEngineList();
    ui.engine = remaining[0] ? remaining[0].id : DEFAULT_UI.engine;
  }
  await persistUiNow();
  buildEngineMenu();
  renderEngineUi();
  closeEngineMenu();
  if (els.searchInput.value.trim()) updateSuggestions();
  toast(`已删除搜索引擎：${target.name}`);
}

/* ---------- 设置中心 · 搜索引擎列表：拖动排序（同步首页切换列表顺序） ---------- */

function onEngineDragPointerDown(event) {
  if (engineDragState) return;
  if (event.pointerType === 'mouse' && event.button !== 0) return;
  const handle = event.target instanceof Element ? event.target.closest('.engine-drag-handle') : null;
  if (!handle || !els.engineManageList) return;
  const row = handle.closest('.engine-manage-row');
  if (!row || !els.engineManageList.contains(row)) return;
  const rows = Array.from(els.engineManageList.querySelectorAll('.engine-manage-row'));
  if (rows.length < 2) return;
  event.preventDefault();
  const origRects = rows.map((item) => item.getBoundingClientRect());
  const rowIndex = rows.indexOf(row);
  let step = origRects[0].height + 8;
  if (rows.length > 1 && origRects.length) {
    const avg = (origRects[origRects.length - 1].top - origRects[0].top) / (rows.length - 1);
    if (avg > 0) step = avg;
  }
  engineDragState = {
    pointerId: event.pointerId,
    row,
    rowIndex,
    rows,
    origRects,
    step,
    dropIndex: rowIndex,
    startX: event.clientX,
    startY: event.clientY,
    dragging: false,
    ghost: null,
    oldIds: rows.map((item) => item.dataset.engineId || ''),
  };
}

/** 创建跟随指针的拖动副本（与原行同尺寸、同内容，固定在视口坐标上）。 */
function createEngineDragGhost(state, event) {
  const row = state.row;
  const rect = row.getBoundingClientRect();
  const ghost = row.cloneNode(true);
  ghost.classList.remove('is-dragging', 'is-swapping', 'is-dropped');
  ghost.classList.add('engine-drag-ghost');
  ghost.removeAttribute('tabindex');
  ghost.setAttribute('aria-hidden', 'true');
  ghost.style.left = `${rect.left}px`;
  ghost.style.top = `${rect.top}px`;
  ghost.style.width = `${rect.width}px`;
  ghost.style.height = `${rect.height}px`;
  ghost.style.transform = `translate(${event.clientX - state.startX}px, ${event.clientY - state.startY}px) scale(1.02)`;
  document.body.appendChild(ghost);
  state.ghost = ghost;
}

/**
 * 计算被拖行当前的落点序号（0..n-1）：按指针越过其他行垂直中线的数量决定。
 * 拖拽期间不改动 DOM 顺序，只通过 translateY 预览：下方（或上方）受影响的行平滑让出空位，
 * 松手后才真正把行插入目标位置。
 */
function updateEngineDropPreview(state, py) {
  const { rows, rowIndex, origRects } = state;
  let dropIndex = 0;
  rows.forEach((item, index) => {
    if (index === rowIndex) return;
    const rect = origRects[index];
    if (py > rect.top + rect.height / 2) dropIndex += 1;
  });
  dropIndex = Math.max(0, Math.min(rows.length - 1, dropIndex));
  if (dropIndex === state.dropIndex) return;
  state.dropIndex = dropIndex;
  const { step, row } = state;
  rows.forEach((item, index) => {
    let offset = 0;
    if (item === row) {
      offset = (dropIndex - rowIndex) * step;
    } else if (dropIndex > rowIndex && index > rowIndex && index <= dropIndex) {
      // 向下拖动：经过的下方行整体垂直上移，空出目标位置
      offset = -step;
    } else if (dropIndex < rowIndex && index >= dropIndex && index < rowIndex) {
      // 向上拖动：经过的上方行整体垂直下移，空出目标位置
      offset = step;
    }
    item.style.transform = offset ? `translateY(${offset}px)` : '';
    item.classList.toggle('is-shifting', offset !== 0);
  });
}

function clearEngineDropPreview(state) {
  if (!state) return;
  (state.rows || []).forEach((item) => {
    item.style.transform = '';
    item.classList.remove('is-shifting');
  });
}

function onEngineDragPointerMove(event) {
  const state = engineDragState;
  if (!state || event.pointerId !== state.pointerId) return;
  if (!state.dragging) {
    if (Math.abs(event.clientY - state.startY) < 4) return;
    if (!state.row.isConnected) {
      engineDragState = null;
      return;
    }
    state.dragging = true;
    createEngineDragGhost(state, event);
    state.row.classList.add('is-dragging');
    document.body.classList.add('is-engine-dragging');
  }
  event.preventDefault();
  if (state.ghost) {
    state.ghost.style.transform = `translate(${event.clientX - state.startX}px, ${event.clientY - state.startY}px) scale(1.02)`;
  }
  updateEngineDropPreview(state, event.clientY);
}

function finishEngineDrag(cancelled) {
  const state = engineDragState;
  engineDragState = null;
  if (!state || !state.dragging) return;
  const engineId = state.row.dataset.engineId || '';
  if (state.ghost) {
    state.ghost.remove();
    state.ghost = null;
  }
  state.row.classList.remove('is-dragging');
  document.body.classList.remove('is-engine-dragging');
  engineDragSuppressClick = true;
  window.setTimeout(() => {
    engineDragSuppressClick = false;
  }, 0);
  clearEngineDropPreview(state);
  if (cancelled || !els.engineManageList) {
    renderEngineManageList();
    return;
  }
  // 松手后才按预览落点真正重排 DOM
  if (state.dropIndex !== state.rowIndex && Array.isArray(state.rows)) {
    const nextRows = state.rows.filter((item) => item !== state.row);
    nextRows.splice(state.dropIndex, 0, state.row);
    nextRows.forEach((item) => els.engineManageList.appendChild(item));
  }
  const newIds = Array.from(els.engineManageList.querySelectorAll('.engine-manage-row')).map(
    (item) => item.dataset.engineId || '',
  );
  if (!newIds.length || state.oldIds.join('|') === newIds.join('|')) {
    pulseEngineRowDrop(engineId);
    return;
  }
  ui.engineOrder = newIds;
  buildEngineMenu();
  renderEngineUi();
  persistUiNow();
  pulseEngineRowDrop(engineId);
  toast('已调整搜索引擎顺序，首页切换列表已同步');
}

function onEngineDragPointerUp(event) {
  if (engineDragState && event.pointerId === engineDragState.pointerId) finishEngineDrag(false);
}

function onEngineDragPointerCancel(event) {
  if (engineDragState && event.pointerId === engineDragState.pointerId) finishEngineDrag(true);
}

function cancelEngineDrag() {
  if (engineDragState) finishEngineDrag(true);
}

function openEngineMenu() {
  engineMenuOpen = true;
  els.engineMenu.hidden = false;
  els.engineBtn.setAttribute('aria-expanded', 'true');
  closeSuggestions();
}

function closeEngineMenu() {
  engineMenuOpen = false;
  els.engineMenu.hidden = true;
  els.engineBtn.setAttribute('aria-expanded', 'false');
}

function toggleEngineMenu() {
  if (engineMenuOpen) closeEngineMenu();
  else openEngineMenu();
}

function scoreLink(link, query) {
  const name = link.name.toLowerCase();
  const full = link.fullName.toLowerCase();
  const domain = safeDomain(link.url).toLowerCase();
  if (name === query || domain === query) return { score: 100, strong: true };
  if (name.startsWith(query) || domain.startsWith(query)) return { score: 85, strong: true };
  const hasCjk = /[\u3400-\u9fff]/.test(query);
  if (name.includes(query) && (hasCjk || query.length >= 3)) return { score: 65, strong: true };
  if (full.includes(query) || domain.includes(query)) return { score: 45, strong: false };
  return null;
}

function updateSuggestions() {
  const raw = els.searchInput.value.trim();
  els.searchClear.hidden = raw.length === 0;
  if (!raw) {
    closeSuggestions();
    return;
  }

  const query = raw.toLowerCase();
  const matches = [];
  navCategories.forEach((category, categoryIndex) => {
    category.links.forEach((link, linkIndex) => {
      const scored = scoreLink(link, query);
      if (!scored) return;
      matches.push({
        type: 'site',
        link,
        category,
        score: scored.score,
        strong: scored.strong,
        order: categoryIndex * 100 + linkIndex,
      });
    });
  });
  matches.sort((a, b) => b.score - a.score || a.order - b.order);
  const topMatches = matches.slice(0, 6);

  suggestions = topMatches.map((item) => ({
    type: 'site',
    link: item.link,
    category: item.category,
  }));

  const directUrl = normalizeUrlInput(raw);
  if (directUrl) {
    suggestions.push({ type: 'direct', url: directUrl, query: raw });
  } else {
    suggestions.push({ type: 'search', query: raw });
  }

  const hasStrongMatch = topMatches.some((item) => item.strong) && !/\s/.test(raw);
  activeSuggestIndex = hasStrongMatch ? 0 : suggestions.length - 1;
  renderSuggestions();
}

function renderSuggestions() {
  if (!suggestions.length) {
    closeSuggestions();
    return;
  }

  const frag = document.createDocumentFragment();
  suggestions.forEach((item, index) => {
    const option = document.createElement('button');
    option.type = 'button';
    option.className = 'suggest-item';
    option.id = `suggest-option-${index}`;
    option.dataset.index = String(index);
    option.setAttribute('role', 'option');
    option.setAttribute('aria-selected', String(index === activeSuggestIndex));
    if (index === activeSuggestIndex) option.classList.add('is-active');

    let icon;
    let name;
    let meta;
    let badge = '';

    if (item.type === 'site') {
      const { link, category } = item;
      icon = makeEl('span', 'suggest-icon');
      icon.style.background = paletteFor(`${link.url}|${link.name}`);
      const letter = makeEl('span', '', initialFor(link.name));
      icon.appendChild(letter);
      const src = link.icon ? assetUrl(link.icon) : '';
      if (src) {
        const img = document.createElement('img');
        img.alt = '';
        img.addEventListener('load', () => {
          letter.style.display = 'none';
          if (!img.parentNode) icon.appendChild(img);
        });
        img.addEventListener('error', () => img.remove());
        img.src = src;
      }
      name = link.fullName;
      meta = `${category.name} · ${safeDomain(link.url)}`;
      badge = ui.searchOpenMode === 'current' ? '当前页面' : '新标签页';
    } else if (item.type === 'direct') {
      icon = makeEl('span', 'suggest-icon');
      icon.style.background = paletteFor(item.url);
      const glyph = makeEl('span', 'engine-glyph', '↗');
      glyph.dataset.engine = 'direct';
      icon.appendChild(glyph);
      name = `打开网址 ${item.query}`;
      meta = item.url;
      badge = ui.searchOpenMode === 'current' ? '当前页面' : '新标签页';
    } else {
      const engine = getEngineById(ui.engine) || getEngineList()[0];
      icon = makeEl('span', 'suggest-icon');
      icon.style.background = '#eef3fa';
      const glyph = makeEl('span', 'engine-glyph');
      setEngineGlyphContent(glyph, engine);
      icon.appendChild(glyph);
      name = `在 ${engine.name} 搜索 “${item.query}”`;
      meta = '搜索网页';
    }

    const main = makeEl('span', 'suggest-main');
    main.append(makeEl('span', 'suggest-name', name), makeEl('span', 'suggest-meta', meta));

    option.append(icon, main);
    if (badge) option.appendChild(makeEl('span', 'suggest-badge', badge));

    option.addEventListener('pointerdown', (event) => event.preventDefault());
    option.addEventListener('mouseenter', () => setActiveSuggestion(index, false));
    option.addEventListener('click', () => activateSuggestion(index));
    frag.appendChild(option);
  });

  els.suggestPanel.replaceChildren(frag);
  els.suggestPanel.hidden = false;
  els.searchInput.setAttribute('aria-expanded', 'true');
  updateActiveSuggestionAttr();
}

function updateActiveSuggestionAttr() {
  if (els.suggestPanel.hidden || activeSuggestIndex < 0 || !suggestions[activeSuggestIndex]) {
    els.searchInput.removeAttribute('aria-activedescendant');
    return;
  }
  els.searchInput.setAttribute('aria-activedescendant', `suggest-option-${activeSuggestIndex}`);
}

function setActiveSuggestion(index, scroll = true) {
  if (!suggestions.length) return;
  const total = suggestions.length;
  activeSuggestIndex = ((index % total) + total) % total;
  Array.from(els.suggestPanel.children).forEach((item, itemIndex) => {
    const active = itemIndex === activeSuggestIndex;
    item.classList.toggle('is-active', active);
    item.setAttribute('aria-selected', String(active));
    if (active && scroll) item.scrollIntoView({ block: 'nearest' });
  });
  updateActiveSuggestionAttr();
}

function closeSuggestions() {
  if (!els.suggestPanel) return;
  els.suggestPanel.hidden = true;
  els.suggestPanel.replaceChildren();
  suggestions = [];
  activeSuggestIndex = -1;
  els.searchInput.setAttribute('aria-expanded', 'false');
  els.searchInput.removeAttribute('aria-activedescendant');
}

function activateSuggestion(index) {
  const item = suggestions[index];
  if (!item) return;
  if (item.type === 'site') {
    closeSuggestions();
    openSearchTarget(item.link.url);
    els.searchInput.blur();
    return;
  }
  if (item.type === 'direct') {
    openSearchTarget(item.url);
    return;
  }
  const query = item.query.trim();
  if (!query) return;
  const directUrl = normalizeUrlInput(query);
  if (directUrl) {
    openSearchTarget(directUrl);
    return;
  }
  openSearchTarget(buildEngineSearchUrl(getEngineById(ui.engine), query));
}

/** 按用户设置打开搜索框内容：默认新标签页，可选当前页面。 */
function openSearchTarget(url) {
  if (!url) return;
  if (ui.searchOpenMode === 'current') {
    window.location.assign(url);
    return;
  }
  window.open(url, '_blank', 'noopener,noreferrer');
}

/** 记录页面交互，重置「闲置 30 秒自动折叠」计时。 */
function noteSearchActivity() {
  lastSearchActivityAt = Date.now();
}

/** 每秒检查一次：自动折叠搜索框；开启「搜索按钮隐藏」时，折叠且无内容达到设定秒数后隐藏搜索按钮。 */
function tickSearchAutoCollapse() {
  // 折叠后长时间无内容：自动隐藏搜索按钮（折叠起计时，默认 60 秒）
  if (ui.searchButtonHide && searchCollapsed && !searchButtonHidden) {
    if (searchCollapsedAt && Date.now() - searchCollapsedAt >= searchButtonHideSeconds() * 1000) {
      if (!document.hidden && !drawerOpen && !editMode && !searchFocusActive && !engineMenuOpen
        && !(els.searchInput && els.searchInput.value.trim())) {
        setSearchButtonHidden(true);
      }
    }
    return;
  }
  if (!ui.searchAutoCollapse || searchCollapsed) return;
  if (Date.now() - lastSearchActivityAt < autoCollapseSeconds() * 1000) return;
  if (document.hidden || drawerOpen || editMode || searchFocusActive || engineMenuOpen) return;
  if (!els.searchInput || els.searchInput.value.trim()) return;
  if (els.searchShell && els.searchShell.contains(document.activeElement)) return;
  setSearchCollapsed(true);
}

/** 显示 / 隐藏折叠后的搜索按钮：隐藏前先播放 1 秒黑洞旋转回收特效，把按钮旋转吸入中心后再隐藏。 */
function setSearchButtonHidden(hidden) {
  if (searchButtonHidden === hidden) return;
  searchButtonHidden = hidden;
  if (!els.searchShell || !els.searchSubmit) return;
  window.clearTimeout(searchSwallowTimer);
  searchSwallowTimer = 0;
  if (hidden) {
    els.searchShell.classList.remove('is-showing');
    els.searchSubmit.setAttribute('aria-hidden', 'true');
    els.searchSubmit.tabIndex = -1;
    els.searchSubmit.blur();
    updateSearchFocusMode();
    const effect = normalizeSearchHideEffect(ui.searchHideEffect);
    // 特效选为「关闭」：不播放动画，直接隐藏
    if (effect === 'off') {
      els.searchShell.classList.add('is-submit-hidden');
      return;
    }
    if (effect === 'ascend') {
      // 飞升：按钮像火箭一样先慢后快地向上飞出屏幕（1 秒）
      els.searchShell.classList.add('is-ascending');
    } else {
      // 黑洞：旋涡层 + 按钮旋转缩小被吸入（1 秒）
      els.searchShell.classList.add('is-swallowing');
      let vortex = els.searchShell.querySelector('.search-swallow-vortex');
      if (!vortex) {
        vortex = document.createElement('span');
        vortex.className = 'search-swallow-vortex';
        vortex.setAttribute('aria-hidden', 'true');
        els.searchShell.appendChild(vortex);
      }
    }
    searchSwallowTimer = window.setTimeout(() => {
      searchSwallowTimer = 0;
      if (!searchButtonHidden || !els.searchShell) return;
      // 特效结束后才真正隐藏（保留特效类让按钮保持消失后的状态）
      els.searchShell.classList.add('is-submit-hidden');
      const layer = els.searchShell.querySelector('.search-swallow-vortex');
      if (layer) layer.remove();
    }, SEARCH_SWALLOW_MS);
  } else {
    els.searchShell.classList.remove('is-swallowing', 'is-ascending', 'is-submit-hidden');
    els.searchShell.querySelectorAll('.search-swallow-vortex').forEach((node) => node.remove());
    els.searchSubmit.removeAttribute('aria-hidden');
    els.searchSubmit.removeAttribute('tabindex');
    // 重新显示后从当前时刻重新计时，避免仍处于折叠态时被立刻再次隐藏
    if (searchCollapsed) searchCollapsedAt = Date.now();
  }
}

/** 搜索按钮隐藏状态下按任意键：先重新显示按钮，再展开搜索框（不聚焦、不输入按键内容）。 */
function revealSearchFromHidden() {
  if (els.searchShell) els.searchShell.classList.add('is-showing');
  setSearchButtonHidden(false);
  window.clearTimeout(searchRevealExpandTimer);
  searchRevealExpandTimer = window.setTimeout(() => {
    searchRevealExpandTimer = 0;
    if (els.searchShell) els.searchShell.classList.remove('is-showing');
    setSearchCollapsed(false);
  }, SEARCH_REVEAL_EXPAND_MS);
}

/** 折叠 / 展开搜索框：折叠后搜索框从两侧向中间缩短为仅剩一个搜索图标按钮。 */
function setSearchCollapsed(collapsed) {
  if (!els.searchShell || !els.searchSubmit) return;
  window.clearTimeout(searchRevealExpandTimer);
  searchRevealExpandTimer = 0;
  if (collapsed) els.searchShell.classList.remove('is-showing');
  if (!collapsed) {
    searchCollapsedAt = 0;
    setSearchButtonHidden(false);
  }
  if (searchCollapsed === collapsed) return;
  searchCollapsed = collapsed;
  els.searchShell.classList.toggle('is-collapsed', collapsed);
  els.searchSubmit.setAttribute('aria-label', collapsed ? '展开搜索框' : '搜索');
  els.searchSubmit.title = collapsed ? '展开搜索框' : '搜索';
  if (collapsed) {
    searchCollapsedAt = Date.now();
    setSearchButtonHidden(false);
    closeEngineMenu();
    closeSuggestions();
    els.searchSubmit.blur();
    updateSearchFocusMode();
  }
}

function submitSearch({ clickedButton = false } = {}) {
  const raw = els.searchInput.value.trim();
  if (!raw) {
    if (searchCollapsed) {
      setSearchCollapsed(false);
      els.searchInput.focus();
      return;
    }
    // 点击搜索按钮且输入框为空：折叠搜索框，仅保留搜索图标；点击图标可再次展开
    if (clickedButton) {
      setSearchCollapsed(true);
      return;
    }
    els.searchInput.focus();
    return;
  }
  const directUrl = normalizeUrlInput(raw);
  if (directUrl) {
    openSearchTarget(directUrl);
    return;
  }
  if (!els.suggestPanel.hidden && activeSuggestIndex >= 0 && suggestions[activeSuggestIndex]) {
    activateSuggestion(activeSuggestIndex);
    return;
  }
  openSearchTarget(buildEngineSearchUrl(getEngineById(ui.engine), raw));
}

function onSearchKeydown(event) {
  if (event.isComposing || event.keyCode === 229) return;

  if (event.key === 'ArrowDown') {
    event.preventDefault();
    if (els.suggestPanel.hidden) {
      updateSuggestions();
      if (!els.suggestPanel.hidden) setActiveSuggestion(activeSuggestIndex >= 0 ? activeSuggestIndex : 0);
    } else {
      setActiveSuggestion(activeSuggestIndex + 1);
    }
    return;
  }
  if (event.key === 'ArrowUp') {
    if (els.suggestPanel.hidden) return;
    event.preventDefault();
    setActiveSuggestion(activeSuggestIndex - 1);
    return;
  }
  if (event.key === 'Escape') {
    if (!els.engineMenu.hidden) {
      event.preventDefault();
      closeEngineMenu();
      return;
    }
    if (!els.suggestPanel.hidden) {
      event.preventDefault();
      closeSuggestions();
      return;
    }
    els.searchInput.blur();
    return;
  }
  if (event.key === 'Enter') {
    if (!els.suggestPanel.hidden && activeSuggestIndex >= 0 && suggestions[activeSuggestIndex]) {
      event.preventDefault();
      activateSuggestion(activeSuggestIndex);
    }
    // 其余情况交给表单 submit 事件处理
  }
}

/* ------------------------------- 备份中心 UI 逻辑 ------------------------------ */

async function sendBackgroundMessage(message) {
  if (!globalThis.chrome || !chrome.runtime || typeof chrome.runtime.sendMessage !== 'function') {
    throw new Error('未连接到扩展后台，请在 Chrome 中加载本扩展后使用');
  }
  let response;
  try {
    response = await chrome.runtime.sendMessage(message);
  } catch (error) {
    throw new Error(error && error.message ? error.message : '扩展后台服务未响应');
  }
  if (response === undefined) throw new Error('扩展后台服务未响应，请在扩展管理页重新加载扩展');
  if (response && response.ok === false) throw new Error(response.error || '操作失败');
  return response;
}

function applyBackupState(state) {
  if (!state || !Array.isArray(state.history)) return;
  backupState = state;
  backupConnectionError = null;
  serverOffset = Number(state.serverNow) ? Number(state.serverNow) - Date.now() : 0;
  if (state.general && typeof state.general.openOnStartup === 'boolean' && !els.startupToggle.disabled) {
    els.startupToggle.checked = state.general.openOnStartup;
  }
}

function getExtensionVersion() {
  try {
    if (globalThis.chrome && chrome.runtime && typeof chrome.runtime.getManifest === 'function') {
      return String(chrome.runtime.getManifest().version || '');
    }
  } catch (_) {
    /* 忽略读取失败 */
  }
  return '';
}

/** 后台 Service Worker 若仍是旧版本（无版本号或版本不一致），覆盖导入会退化为旧逻辑，必须拦截。 */
function isBackgroundStale() {
  if (!backupState) return false;
  const pageVersion = getExtensionVersion();
  const bgVersion = backupState.version ? String(backupState.version) : '';
  if (!bgVersion) return true;
  return Boolean(pageVersion) && bgVersion !== pageVersion;
}

async function ensureBackgroundReadyForOverwrite() {
  const pageVersion = getExtensionVersion();
  let bgVersion = backupState && backupState.version ? String(backupState.version) : '';
  if (!bgVersion) {
    try {
      const fresh = await sendBackgroundMessage({ type: 'GET_STATE' });
      if (fresh && fresh.version && Array.isArray(fresh.history)) {
        applyBackupState(fresh);
        bgVersion = String(fresh.version);
      }
    } catch (_) {
      /* 读取失败按未就绪处理 */
    }
  }
  if (!bgVersion) return false;
  return !pageVersion || bgVersion === pageVersion;
}

async function refreshBackupState({ silent = true } = {}) {
  if (refreshInFlight) return refreshInFlight;
  refreshInFlight = (async () => {
    try {
      const state = await sendBackgroundMessage({ type: 'GET_STATE' });
      applyBackupState(state);
    } catch (error) {
      backupConnectionError = error && error.message ? error.message : '无法连接书签备份服务';
      if (!silent) toast(backupConnectionError, true);
    } finally {
      refreshInFlight = null;
      updateCountdown();
      renderBackupPanel();
    }
  })();
  return refreshInFlight;
}

function scheduleBackupRefresh() {
  window.clearTimeout(backupRefreshTimer);
  backupRefreshTimer = window.setTimeout(() => {
    backupRefreshTimer = null;
    refreshBackupState({ silent: true });
  }, 220);
}

function updateCountdown() {
  if (!backupState) {
    els.nextSavedText.textContent = '—';
    els.nextSavedText.removeAttribute('title');
    return;
  }
  const nextAt = Number(backupState.nextSaveAt);
  if (!nextAt) {
    els.nextSavedText.textContent = '未调度';
    els.nextSavedText.removeAttribute('title');
    return;
  }
  els.nextSavedText.textContent = formatCountdown(nextAt, currentServerNow());
  els.nextSavedText.title = `预计 ${formatFull(nextAt)} 保存`;
}

function updateBackupControls() {
  const locked = backupLocked || Boolean(backupConnectionError);
  els.saveNowBtn.disabled = locked;
  els.exportBtn.disabled = locked;
  els.importBtn.disabled = locked;
  els.intervalSelect.disabled = locked;
  els.historyList.classList.toggle('is-locked', locked);
}

function renderBackupPanel() {
  const state = backupState;
  const hero = els.backupHero;
  if (els.backendStaleAlert) els.backendStaleAlert.hidden = !isBackgroundStale();
  hero.classList.remove('is-loading', 'is-dirty', 'is-error');

  // 连接异常
  if (backupConnectionError) {
    hero.classList.add('is-error');
    els.backupStatusTitle.textContent = '无法连接备份服务';
    els.backupAlert.hidden = false;
    els.backupAlert.classList.add('is-error');
    els.backupAlertText.textContent = `${backupConnectionError}。请到 chrome://extensions 重新加载扩展后再试。`;
    if (!state) {
      els.statBookmarks.textContent = '—';
      els.statFolders.textContent = '—';
      els.statSize.textContent = '—';
      els.lastSavedText.textContent = '—';
      els.historyCount.textContent = '共 0 份';
      renderEmptyHistory('暂时无法读取备份，请检查扩展是否已正确加载。');
    }
    updateBackupControls();
    updateCountdown();
    return;
  }

  if (!state) {
    hero.classList.add('is-loading');
    els.backupStatusTitle.textContent = '正在读取本地备份…';
    els.backupAlert.hidden = true;
    updateBackupControls();
    return;
  }

  const { meta, settings, history } = state;
  const hasBackup = history.length > 0;
  const dirty = Boolean(state.dirtyAt);
  const hasError = Boolean(meta.lastError);

  if (meta.lastStats && hasBackup) {
    els.statBookmarks.textContent = String(meta.lastStats.bookmarks ?? 0);
    els.statFolders.textContent = String(meta.lastStats.folders ?? 0);
    els.statSize.textContent = formatBytes(meta.lastStats.sizeBytes ?? 0);
  } else {
    els.statBookmarks.textContent = '—';
    els.statFolders.textContent = '—';
    els.statSize.textContent = '—';
  }
  els.lastSavedText.textContent = meta.lastSavedAt ? formatRelative(meta.lastSavedAt, currentServerNow()) : '尚未保存';
  els.lastSavedText.title = meta.lastSavedAt ? formatFull(meta.lastSavedAt) : '';

  if (hasError) {
    hero.classList.add('is-error');
    els.backupStatusTitle.textContent = '备份出现异常';
    els.backupAlert.hidden = false;
    els.backupAlert.classList.add('is-error');
    els.backupAlertText.textContent = `上次保存失败：${meta.lastError}。将在下个周期重试，也可以点击「立即保存」重试。`;
  } else if (!hasBackup) {
    hero.classList.add(dirty ? 'is-dirty' : 'is-loading');
    els.backupStatusTitle.textContent = dirty ? '检测到书签变动' : '已就绪，等待首次备份';
    els.backupAlert.hidden = !dirty;
    els.backupAlert.classList.remove('is-error');
    els.backupAlertText.textContent = '书签有改动，点击「立即保存」创建第一份本地备份。';
  } else if (dirty) {
    hero.classList.add('is-dirty');
    els.backupStatusTitle.textContent = '检测到书签变动';
    els.backupAlert.hidden = false;
    els.backupAlert.classList.remove('is-error');
    els.backupAlertText.textContent = '书签有新的改动，将在下次自动备份时收录；也可以点击「立即保存」立刻备份。';
  } else {
    els.backupStatusTitle.textContent = '自动备份运行中';
    els.backupAlert.hidden = true;
    els.backupAlert.classList.remove('is-error');
  }

  if (els.intervalSelect.value !== String(settings.intervalMinutes)) {
    els.intervalSelect.value = String(settings.intervalMinutes);
  }

  const maxBackups = state.limits && state.limits.maxBackups ? state.limits.maxBackups : 12;
  els.historyCount.textContent = hasBackup ? `共 ${history.length} 份${history.length >= maxBackups ? ' · 已达上限' : ''}` : '暂无备份';

  renderHistoryList(history);
  updateBackupControls();
  updateCountdown();
}

function renderEmptyHistory(message) {
  els.historyList.replaceChildren(makeEl('div', 'history-empty', message));
}

function renderHistoryList(history) {
  if (!history.length) {
    renderEmptyHistory('还没有历史备份。点击上方「立即保存」，或等待自动备份首次运行。');
    return;
  }

  const frag = document.createDocumentFragment();
  history.forEach((item) => {
    const stats = item.stats || { bookmarks: 0, folders: 0, sizeBytes: 0 };
    const trigger = TRIGGER_LABELS[item.trigger] ? item.trigger : 'auto';
    const row = makeEl('div', 'history-item');
    row.dataset.id = item.id;

    const icon = makeEl('span', `history-icon is-${trigger}`);
    icon.appendChild(svgIcon(TRIGGER_ICONS[trigger] || 'i-clock'));

    const main = makeEl('div', 'history-main');
    const title = makeEl('div', 'history-title');
    title.append(makeEl('span', '', formatRelative(item.createdAt)), makeEl('span', `history-tag is-${trigger}`, TRIGGER_LABELS[trigger]));
    title.title = formatFull(item.createdAt);
    const sub = makeEl('div', 'history-sub', `${stats.bookmarks} 个书签 · ${formatBytes(stats.sizeBytes)}`);
    main.append(title, sub);

    const actions = makeEl('div', 'history-actions');

    const restoreBtn = makeEl('button', 'history-btn restore');
    restoreBtn.type = 'button';
    restoreBtn.title = '恢复到“其他书签”下的新文件夹（不覆盖现有书签）';
    restoreBtn.setAttribute('aria-label', `恢复 ${formatRelative(item.createdAt)} 的备份`);
    restoreBtn.append(svgIcon('i-restore'), makeEl('span', '', '恢复'));
    restoreBtn.addEventListener('click', () => handleRestoreBackup(item));

    const exportBtn = document.createElement('button');
    exportBtn.type = 'button';
    exportBtn.className = 'history-btn';
    exportBtn.title = '按当前导出格式（HTML / JSON）导出这份备份';
    exportBtn.setAttribute('aria-label', `导出 ${formatRelative(item.createdAt)} 的备份`);
    exportBtn.appendChild(svgIcon('i-download'));
    exportBtn.addEventListener('click', () => handleExportBackup(item.id));

    const deleteBtn = document.createElement('button');
    deleteBtn.type = 'button';
    deleteBtn.className = 'history-btn danger';
    deleteBtn.title = '删除这份备份';
    deleteBtn.setAttribute('aria-label', `删除 ${formatRelative(item.createdAt)} 的备份`);
    deleteBtn.appendChild(svgIcon('i-trash'));
    deleteBtn.addEventListener('click', () => handleDeleteBackup(item));

    actions.append(restoreBtn, exportBtn, deleteBtn);
    row.append(icon, main, actions);
    frag.appendChild(row);
  });
  els.historyList.replaceChildren(frag);
}

function setBackupLock(locked) {
  backupLocked = locked;
  elementsBusyState();
  updateBackupControls();
}

function elementsBusyState() {
  els.saveNowBtn.classList.toggle('is-busy', backupLocked);
}

function downloadText(filename, content, mime = 'text/plain;charset=utf-8') {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.style.display = 'none';
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 5000);
}

async function handleSaveNow() {
  if (backupLocked) return;
  setBackupLock(true);
  try {
    const response = await sendBackgroundMessage({ type: 'SAVE_NOW' });
    if (response && Array.isArray(response.history)) {
      applyBackupState(response);
      renderBackupPanel();
      const count = response.result && response.result.stats ? response.result.stats.bookmarks : 0;
      const changed = response.result && response.result.created;
      toast(changed ? `已保存本地备份 · ${count} 个书签` : '备份已是最新，已刷新保存时间');
    }
  } catch (error) {
    toast(`保存失败：${error.message}`, true);
    await refreshBackupState({ silent: true });
  } finally {
    setBackupLock(false);
  }
}

async function handleExportBackup(id) {
  if (backupLocked) return;
  setBackupLock(true);
  try {
    const format = els.exportFormat && els.exportFormat.value === 'json' ? 'json' : 'html';
    const response = await sendBackgroundMessage({ type: 'EXPORT_BACKUP', id: id || null, format });
    const resolvedFormat = response.format === 'json' ? 'json' : 'html';
    const mime = response.mime || (resolvedFormat === 'json' ? 'application/json;charset=utf-8' : 'text/html;charset=utf-8');
    let content = response.content;
    if (typeof content !== 'string') {
      const fallback = response.payload !== undefined ? response.payload : response;
      content = resolvedFormat === 'json' ? JSON.stringify(fallback, null, 2) : String(fallback || '');
    }
    downloadText(response.filename, content, mime);
    toast(`已导出 ${resolvedFormat === 'html' ? 'HTML' : 'JSON'} 书签：${response.filename}`);
  } catch (error) {
    toast(`导出失败：${error.message}`, true);
  } finally {
    setBackupLock(false);
  }
}

async function handleRestoreBackup(item) {
  if (backupLocked) return;
  const stats = item.stats || { bookmarks: 0, folders: 0 };
  const confirmed = window.confirm(
    `确定恢复「${formatRelative(item.createdAt)}」的备份吗？\n\n` +
    `将在“其他书签”中新建一个「iNewTab 恢复 …」文件夹，并在其中还原 ${stats.bookmarks} 个书签、${stats.folders} 个文件夹。\n` +
    '不会修改或删除你现有的书签。',
  );
  if (!confirmed) return;

  setBackupLock(true);
  try {
    const response = await sendBackgroundMessage({ type: 'RESTORE_BACKUP', id: item.id });
    if (response && Array.isArray(response.history)) {
      applyBackupState(response);
      renderBackupPanel();
      const restored = response.restored || {};
      toast(`已恢复 ${restored.createdBookmarks || 0} 个书签到「${restored.folderName || 'iNewTab 恢复'}」`);
    }
  } catch (error) {
    toast(`恢复失败：${error.message}`, true);
    await refreshBackupState({ silent: true });
  } finally {
    setBackupLock(false);
  }
}

async function handleDeleteBackup(item) {
  if (backupLocked) return;
  const confirmed = window.confirm(
    `确定删除「${formatRelative(item.createdAt)}」这份历史备份吗？\n\n删除后无法找回，但不会影响浏览器中的书签。`,
  );
  if (!confirmed) return;

  setBackupLock(true);
  try {
    const response = await sendBackgroundMessage({ type: 'DELETE_BACKUP', id: item.id });
    if (response && Array.isArray(response.history)) {
      applyBackupState(response);
      renderBackupPanel();
      toast('已删除该历史备份');
    }
  } catch (error) {
    toast(`删除失败：${error.message}`, true);
  } finally {
    setBackupLock(false);
  }
}

function decodeHtmlEntities(value) {
  const textarea = document.createElement('textarea');
  textarea.innerHTML = String(value == null ? '' : value);
  return textarea.value;
}

function readHtmlAttr(tag, name) {
  const re = new RegExp(`\\b${name}\\s*=\\s*(?:"([^"]*)"|'([^']*)'|([^\\s>]+))`, 'i');
  const match = String(tag).match(re);
  if (!match) return '';
  if (match[1] !== undefined) return match[1];
  if (match[2] !== undefined) return match[2];
  return match[3] || '';
}

function parseAddDate(raw) {
  const value = Number(raw);
  if (!Number.isFinite(value) || value <= 0) return null;
  return value > 1e11 ? Math.round(value) : Math.round(value * 1000);
}

/**
 * 解析 Netscape Bookmark HTML（Chrome / Edge / Firefox 导出的书签文件），
 * 转为与 JSON 快照一致的扁平 { folders, bookmarks } 结构（带 path）。
 */
function parseNetscapeBookmarksHtml(text) {
  const source = String(text || '');
  if (!source.trim()) throw new Error('HTML 文件内容为空');
  if (!/<(?:dl|dt|a)\b/i.test(source)) throw new Error('HTML 文件不是有效的书签文件');
  const folders = [];
  const bookmarks = [];
  const root = { id: '', path: [] };
  const stack = [root];
  const current = () => stack[stack.length - 1];
  let pendingFolder = null;
  let outerSeen = false;
  let folderSeq = 0;
  let bookmarkSeq = 0;
  const tokenRe = /<dl\b[^>]*>|<\/dl\s*>|<h3\b[^>]*>[\s\S]*?<\/h3\s*>|<a\b[^>]*>[\s\S]*?<\/a\s*>/gi;
  let match;
  while ((match = tokenRe.exec(source))) {
    const token = match[0];
    if (/^<dl\b/i.test(token)) {
      if (pendingFolder) {
        stack.push(pendingFolder);
        pendingFolder = null;
        outerSeen = true;
      } else if (!outerSeen) {
        outerSeen = true;
      } else {
        stack.push(current());
      }
      continue;
    }
    if (/^<\/dl/i.test(token)) {
      if (stack.length > 1) stack.pop();
      continue;
    }
    if (/^<h3\b/i.test(token)) {
      const openEnd = token.indexOf('>');
      const openTag = token.slice(0, openEnd + 1);
      const inner = token.slice(openEnd + 1).replace(/<\/h3\s*>$/i, '');
      const title = decodeHtmlEntities(inner.replace(/<[^>]*>/g, '')).trim() || '未命名文件夹';
      const parent = current();
      const folder = {
        id: `hf${(folderSeq += 1)}`,
        parentId: parent.id || '',
        title,
        dateAdded: parseAddDate(readHtmlAttr(openTag, 'add_date')),
        path: [...parent.path, title],
      };
      folders.push(folder);
      pendingFolder = folder;
      continue;
    }
    if (/^<a\b/i.test(token)) {
      const openEnd = token.indexOf('>');
      const openTag = token.slice(0, openEnd + 1);
      const inner = token.slice(openEnd + 1).replace(/<\/a\s*>$/i, '');
      const url = decodeHtmlEntities(readHtmlAttr(openTag, 'href')).trim();
      if (!url) continue;
      const parent = current();
      bookmarks.push({
        id: `hb${(bookmarkSeq += 1)}`,
        parentId: parent.id || '',
        title: decodeHtmlEntities(inner.replace(/<[^>]*>/g, '')).trim() || url,
        url,
        dateAdded: parseAddDate(readHtmlAttr(openTag, 'add_date')),
        path: [...parent.path],
      });
    }
  }
  if (!folders.length && !bookmarks.length) throw new Error('HTML 文件中没有找到任何书签');
  return { folders, bookmarks };
}

function detectImportFormat(file, text) {
  const name = (file && file.name ? file.name : '').toLowerCase();
  const trimmed = text.trim();
  if (/\.(html?|htm)$/.test(name)) return 'html';
  if (/\.json$/.test(name)) return 'json';
  if (trimmed.startsWith('<')) return 'html';
  if (trimmed.startsWith('{') || trimmed.startsWith('[')) return 'json';
  throw new Error('只支持导入 HTML（.html / .htm）或 JSON（.json）书签文件');
}

function isImportConfirmOpen() {
  return Boolean(els.importConfirm) && !els.importConfirm.hidden;
}

function stopImportCountdown() {
  if (importConfirmTimer) {
    window.clearInterval(importConfirmTimer);
    importConfirmTimer = null;
  }
}

function startImportCountdown() {
  stopImportCountdown();
  let remaining = 5;
  els.importConfirmBtn.disabled = true;
  els.importConfirmBtn.textContent = `确认覆盖导入（${remaining}s）`;
  importConfirmTimer = window.setInterval(() => {
    remaining -= 1;
    if (remaining <= 0) {
      stopImportCountdown();
      els.importConfirmBtn.disabled = false;
      els.importConfirmBtn.textContent = '确认覆盖导入';
      return;
    }
    els.importConfirmBtn.textContent = `确认覆盖导入（${remaining}s）`;
  }, 1000);
}

function openImportConfirm(context) {
  els.importFileName.textContent = context.file.name || '未命名文件';
  els.importFileFormat.textContent = context.format === 'html' ? 'HTML 书签文件' : 'JSON 备份文件';
  els.importBookmarkCount.textContent = String(context.bookmarkCount);
  els.importFolderCount.textContent = String(context.folderCount);
  els.importConfirmError.textContent = '';
  importConfirmReturnFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
  els.importConfirmBackdrop.hidden = false;
  els.importConfirm.hidden = false;
  document.body.classList.add('editor-open');
  startImportCountdown();
  window.setTimeout(() => {
    if (isImportConfirmOpen()) els.importCancelBtn.focus();
  }, 40);
}

function closeImportConfirm({ restoreFocus = true } = {}) {
  if (!isImportConfirmOpen()) return;
  stopImportCountdown();
  els.importConfirm.hidden = true;
  els.importConfirmBackdrop.hidden = true;
  pendingImport = null;
  els.importConfirmError.textContent = '';
  els.importConfirmBtn.disabled = true;
  els.importConfirmBtn.textContent = '确认覆盖导入（5s）';
  if (!isLinkEditorOpen()) document.body.classList.remove('editor-open');
  if (restoreFocus && importConfirmReturnFocus && document.contains(importConfirmReturnFocus)) {
    importConfirmReturnFocus.focus({ preventScroll: true });
  }
  importConfirmReturnFocus = null;
}

async function handleImportConfirm() {
  if (backupLocked || els.importConfirmBtn.disabled) return;
  const context = pendingImport;
  if (!context) return;
  const ready = await ensureBackgroundReadyForOverwrite();
  if (!ready) {
    els.importConfirmError.textContent =
      '扩展后台仍是旧版本代码，无法执行覆盖导入。请打开 chrome://extensions 点击本扩展的「重新加载」，再重新打开设置中心导入。';
    return;
  }
  // 等待校验期间弹窗可能已被关闭或取消
  if (!pendingImport || pendingImport !== context) return;
  closeImportConfirm({ restoreFocus: false });
  setBackupLock(true);
  try {
    const response = await sendBackgroundMessage({ type: 'IMPORT_BACKUP', payload: context.payload, format: context.format });
    if (response && Array.isArray(response.history)) {
      applyBackupState(response);
      renderBackupPanel();
      const restored = response.restored || {};
      const removed = restored.removed || {};
      const created = restored.created || {};
      const skipped = Number(restored.skipped) || 0;
      if (restored.mode !== 'overwrite') {
        toast('导入失败：扩展后台未执行覆盖导入（可能仍是旧版本），请在 chrome://extensions 重新加载扩展后重试', true);
        return;
      }
      if (restored.verified === false) {
        const finalCounts = restored.finalCounts || {};
        toast(
          `导入后校验异常：当前书签 ${Number(finalCounts.bookmarks) || 0} 个、文件夹 ${Number(finalCounts.folders) || 0} 个，` +
          `与导入数量不一致，请打开书签管理器检查`,
          true,
        );
        return;
      }
      toast(
        `覆盖导入完成：已清空 ${Number(removed.bookmarks) || 0} 个旧书签，` +
        `导入 ${Number(created.bookmarks) || 0} 个书签、${Number(created.folders) || 0} 个文件夹` +
        (skipped ? `（${skipped} 项失败）` : ''),
      );
    }
  } catch (error) {
    toast(`导入失败：${error.message}`, true);
    await refreshBackupState({ silent: true });
  } finally {
    els.importFile.value = '';
    setBackupLock(false);
  }
}

async function handleImportFile(file) {
  if (!file || backupLocked) return;
  setBackupLock(true);
  try {
    if (file.size > 30 * 1024 * 1024) throw new Error('文件超过 30MB，已拒绝导入');
    const text = await file.text();
    const format = detectImportFormat(file, text);
    let payload;
    let bookmarkCount = 0;
    let folderCount = 0;
    if (format === 'html') {
      payload = parseNetscapeBookmarksHtml(text);
      bookmarkCount = payload.bookmarks.length;
      folderCount = payload.folders.length;
    } else {
      try {
        payload = JSON.parse(text);
      } catch (_) {
        throw new Error('文件不是有效的 JSON');
      }
      const data = payload && payload.data && typeof payload.data === 'object' ? payload.data : payload;
      if (!data || !Array.isArray(data.bookmarks) || !Array.isArray(data.folders)) {
        throw new Error('JSON 备份文件缺少书签数据');
      }
      bookmarkCount = data.bookmarks.length;
      folderCount = data.folders.length;
    }
    pendingImport = { file, format, payload, bookmarkCount, folderCount };
    openImportConfirm(pendingImport);
  } catch (error) {
    toast(`导入失败：${error.message}`, true);
    els.importFile.value = '';
  } finally {
    setBackupLock(false);
  }
}

async function handleIntervalChange() {
  if (backupLocked) return;
  const interval = Number(els.intervalSelect.value);
  const previous = backupState && backupState.settings ? backupState.settings.intervalMinutes : DEFAULT_BACKUP_INTERVAL;
  setBackupLock(true);
  try {
    const response = await sendBackgroundMessage({ type: 'SET_INTERVAL', intervalMinutes: interval });
    if (response && Array.isArray(response.history)) {
      applyBackupState(response);
      renderBackupPanel();
      toast(`自动备份频率已设为${INTERVAL_LABELS[interval] || `${interval} 分钟`}`);
    }
  } catch (error) {
    els.intervalSelect.value = String(previous);
    toast(`设置失败：${error.message}`, true);
  } finally {
    setBackupLock(false);
  }
}

/* ------------------------------- 图片上传处理 ------------------------------- */

function loadImageFromFile(file) {
  return new Promise((resolve, reject) => {
    const objectUrl = URL.createObjectURL(file);
    const image = new Image();
    image.onload = () => {
      URL.revokeObjectURL(objectUrl);
      resolve(image);
    };
    image.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error('无法解码该图片，请换一张 JPG / PNG / WebP 图片'));
    };
    image.src = objectUrl;
  });
}

async function compressWallpaper(file) {
  const image = await loadImageFromFile(file);
  const width = image.naturalWidth || image.width;
  const height = image.naturalHeight || image.height;
  if (!width || !height) throw new Error('图片尺寸无效');

  const attempts = [
    { maxDim: 2560, quality: 0.86, limit: 4_200_000 },
    { maxDim: 2048, quality: 0.78, limit: 3_400_000 },
    { maxDim: 1600, quality: 0.72, limit: 2_600_000 },
  ];

  let lastUrl = '';
  for (const attempt of attempts) {
    const scale = Math.min(1, attempt.maxDim / Math.max(width, height));
    const targetWidth = Math.max(1, Math.round(width * scale));
    const targetHeight = Math.max(1, Math.round(height * scale));
    const canvas = document.createElement('canvas');
    canvas.width = targetWidth;
    canvas.height = targetHeight;
    const context = canvas.getContext('2d');
    if (!context) throw new Error('浏览器不支持图片处理');
    context.imageSmoothingEnabled = true;
    context.imageSmoothingQuality = 'high';
    // 透明 PNG 转 JPEG 时使用深色底，避免出现黑块或白块。
    context.fillStyle = '#0d1c2e';
    context.fillRect(0, 0, targetWidth, targetHeight);
    context.drawImage(image, 0, 0, targetWidth, targetHeight);
    lastUrl = canvas.toDataURL('image/jpeg', attempt.quality);
    if (lastUrl.length <= attempt.limit) return lastUrl;
  }
  if (lastUrl) return lastUrl;
  throw new Error('图片压缩失败');
}

/** 不压缩保存本地壁纸：先校验图片可正常解码，再按原始文件内容转成 data URL 保存。 */
async function readUncompressedWallpaper(file) {
  await loadImageFromFile(file);
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = typeof reader.result === 'string' ? reader.result : '';
      if (result.startsWith('data:image/')) resolve(result);
      else reject(new Error('读取图片失败'));
    };
    reader.onerror = () => reject(new Error('读取图片失败'));
    reader.readAsDataURL(file);
  });
}

async function handleWallpaperUpload(file) {
  if (!file) return;
  if (!file.type || !file.type.startsWith('image/')) {
    toast('请选择图片文件（JPG / PNG / WebP / AVIF）', true);
    return;
  }
  if (file.size > 25 * 1024 * 1024) {
    toast('图片过大，请选择 25MB 以内的图片', true);
    return;
  }
  try {
    const dataUrl = ui.compressWallpaper
      ? await compressWallpaper(file)
      : await readUncompressedWallpaper(file);
    ui.customWallpaper = dataUrl;
    ui.wallpaperId = 'custom';
    applyWallpaper(true);
    await persistUiNow();
    renderWallpaperGrid();
    closeCustomWallModal({ restoreFocus: false });
    toast('已应用本地壁纸');
  } catch (error) {
    toast(`壁纸处理失败：${error.message || '请更换图片重试'}`, true);
  } finally {
    els.wallpaperFile.value = '';
  }
}

function removeCustomWallpaper() {
  if (!ui.customWallpaper) return;
  const wasLink = isWallpaperUrl(ui.customWallpaper);
  ui.customWallpaper = null;
  if (ui.wallpaperId === 'custom') ui.wallpaperId = BING_WALLPAPER_ID;
  applyWallpaper(true);
  persistUiNow();
  renderWallpaperGrid();
  updateCustomWallRow();
  toast(wasLink ? '已移除链接壁纸' : '已移除本地壁纸');
}

function resetAppearance() {
  window.clearTimeout(persistUiTimer);
  wallpapersExpanded = false;
  const security = ui.security;
  // 恢复默认外观时保留用户添加/删除/修改过的搜索引擎配置与排序，仅将默认引擎重置为可用项（优先必应）
  const customEngines = ui.customEngines;
  const removedEngines = ui.removedEngines;
  const engineOverrides = ui.engineOverrides && typeof ui.engineOverrides === 'object' ? { ...ui.engineOverrides } : {};
  const engineOrder = Array.isArray(ui.engineOrder) ? [...ui.engineOrder] : [];
  ui = {
    ...DEFAULT_UI,
    customEngines: Array.isArray(customEngines) ? [...customEngines] : [],
    removedEngines: Array.isArray(removedEngines) ? [...removedEngines] : [],
    engineOverrides,
    engineOrder,
    security: security || { ...DEFAULT_SECURITY },
  };
  const available = getEngineList();
  if (!available.some((engine) => engine.id === ui.engine)) ui.engine = available[0] ? available[0].id : DEFAULT_UI.engine;
  closeEngineMenu();
  buildEngineMenu();
  applyUiState({ animateWallpaper: true });
  currentPage = 0;
  buildPager();
  renderGrid(false);
  persistUiNow();
  toast('已恢复默认外观');
}

/* ------------------------- 设置中心（后台风格）与访问密码 ------------------------- */

const PANEL_FOR_TAB = {
  nav: 'panelNav',
  categories: 'panelCategories',
  backup: 'panelBackup',
  appearance: 'panelAppearance',
  siteTools: 'panelSiteTools',
  security: 'panelSecurity',
  update: 'panelUpdate',
};

const PANEL_TITLES = {
  nav: '网站管理',
  categories: '分类管理',
  backup: '书签备份',
  appearance: '外观设置',
  siteTools: '页面工具',
  security: '访问密码',
  update: '检查更新',
};

function bytesToHex(bytes) {
  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('');
}

function randomSaltHex() {
  const bytes = new Uint8Array(16);
  crypto.getRandomValues(bytes);
  return bytesToHex(bytes);
}

async function derivePasswordHash(password, saltHex, iterations) {
  if (!globalThis.crypto || !crypto.subtle) throw new Error('当前环境不支持密码加密存储');
  const encoder = new TextEncoder();
  const key = await crypto.subtle.importKey('raw', encoder.encode(password), 'PBKDF2', false, ['deriveBits']);
  const salt = new Uint8Array((saltHex.match(/.{2}/g) || []).map((pair) => parseInt(pair, 16)));
  const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', salt, iterations, hash: 'SHA-256' }, key, 256);
  return bytesToHex(new Uint8Array(bits));
}

async function verifyPasswordValue(password) {
  if (!ui.security.enabled) return true;
  const candidate = await derivePasswordHash(password, ui.security.salt, ui.security.iterations);
  return candidate === ui.security.hash;
}

function isSettingsLocked() {
  return Boolean(ui.security && ui.security.enabled && !settingsUnlocked);
}

function setPasswordVisible(input, visible) {
  if (!input) return;
  input.type = visible ? 'text' : 'password';
  const eye = document.querySelector(`.pwd-eye[data-target="${input.id}"]`);
  if (!eye) return;
  const showLabel = eye.dataset.labelShow || eye.getAttribute('aria-label') || '显示密码';
  if (!eye.dataset.labelShow) eye.dataset.labelShow = showLabel;
  const hideLabel = showLabel.replace('显示', '隐藏');
  eye.classList.toggle('is-visible', visible);
  eye.setAttribute('aria-pressed', String(visible));
  eye.setAttribute('aria-label', visible ? hideLabel : showLabel);
  eye.title = visible ? hideLabel : showLabel;
  const use = eye.querySelector('use');
  if (use) use.setAttribute('href', visible ? '#i-eye-off' : '#i-eye');
}

function resetPasswordVisibility(ids) {
  ids.forEach((id) => {
    const input = document.getElementById(id);
    if (input) setPasswordVisible(input, false);
  });
}

function bindPasswordEyes() {
  document.querySelectorAll('.pwd-eye').forEach((eye) => {
    if (eye.dataset.bound === '1') return;
    eye.dataset.bound = '1';
    const input = document.getElementById(eye.dataset.target);
    setPasswordVisible(input, Boolean(input && input.type === 'text'));
    eye.addEventListener('click', () => {
      const target = document.getElementById(eye.dataset.target);
      if (!target) return;
      setPasswordVisible(target, target.type === 'password');
      target.focus({ preventScroll: true });
    });
  });
}

function renderRecoveryPanel() {
  if (!els.recoveryQuestionInput || !els.recoveryStatus) return;
  const recovery = ui.security.recovery;
  if (document.activeElement !== els.recoveryQuestionInput) {
    els.recoveryQuestionInput.value = recovery ? recovery.question : '';
  }
  els.recoveryClearBtn.hidden = !recovery;
  els.recoveryStatus.textContent = recovery
    ? `已设置密保问题：${recovery.question}${ui.security.enabled ? '' : '（开启访问密码后生效）'}`
    : '尚未设置密保问题（建议先开启访问密码）';
}

function setLockView(view) {
  lockView = view;
  const isLogin = view === 'login';
  const isAnswer = view === 'recovery-answer';
  els.lockForm.hidden = !isLogin;
  els.recoveryAnswerForm.hidden = !isAnswer;
  els.recoveryResetForm.hidden = view !== 'recovery-reset';
  if (isLogin) {
    els.lockPassword.value = '';
    els.lockError.textContent = '';
    resetPasswordVisibility(['lockPassword']);
  } else if (isAnswer) {
    els.recoveryAnswerLockInput.value = '';
    els.recoveryAnswerError.textContent = '';
    resetPasswordVisibility(['recoveryAnswerLockInput']);
  } else {
    els.recoveryNewPwd.value = '';
    els.recoveryConfirmPwd.value = '';
    els.recoveryResetError.textContent = '';
    resetPasswordVisibility(['recoveryNewPwd', 'recoveryConfirmPwd']);
  }
}

function showAdminLock(show) {
  els.adminLock.hidden = !show;
  els.drawer.classList.toggle('is-locked', Boolean(show));
  if (show) setLockView('login');
}

function updateAdminLockUi() {
  const enabled = Boolean(ui.security && ui.security.enabled);
  if (els.lockNowBtn) els.lockNowBtn.hidden = !enabled;
  if (els.pwdStatusDesc) els.pwdStatusDesc.textContent = `当前状态：${enabled ? '已开启' : '未开启'}`;
  renderRecoveryPanel();
}

function clearPasswordInputs() {
  [els.pwdCurrentInput, els.pwdNewInput, els.pwdConfirmInput].forEach((input) => {
    if (input) input.value = '';
  });
  resetPasswordVisibility(['pwdCurrentInput', 'pwdNewInput', 'pwdConfirmInput']);
  if (els.pwdError) els.pwdError.textContent = '';
}

function setPwdMode(mode, { keepInputs = false } = {}) {
  pwdUiMode = mode;
  const enabled = Boolean(ui.security && ui.security.enabled);
  if (!keepInputs) clearPasswordInputs();
  const showForm = mode !== 'disabled';
  const needCurrent = mode === 'manage' || mode === 'disable';
  const needNew = mode === 'enable' || mode === 'manage';
  els.pwdToggle.checked = mode === 'enable' || mode === 'manage';
  els.pwdForm.hidden = !showForm;
  els.pwdCurrentRow.hidden = !needCurrent;
  els.pwdNewRow.hidden = !needNew;
  els.pwdConfirmRow.hidden = !needNew;
  els.pwdSaveBtn.textContent = mode === 'manage' ? '修改密码' : mode === 'disable' ? '验证并关闭' : '启用密码保护';
  els.pwdCancelBtn.hidden = mode === 'disabled' || mode === 'manage';
  els.pwdDisableBtn.hidden = mode !== 'manage';
  els.pwdStatusDesc.textContent = `当前状态：${enabled ? '已开启' : '未开启'}`;
  updateAdminLockUi();
}

function renderSecurityPanel({ reset = false } = {}) {
  if (reset) clearPasswordInputs();
  setPwdMode(ui.security.enabled ? 'manage' : 'disabled', { keepInputs: true });
}

function focusPasswordField() {
  window.setTimeout(() => {
    if (!isSettingsLocked() || !drawerOpen) return;
    const target =
      lockView === 'recovery-answer'
        ? els.recoveryAnswerLockInput
        : lockView === 'recovery-reset'
          ? els.recoveryNewPwd
          : els.lockPassword;
    if (target) target.focus({ preventScroll: true });
  }, 60);
}

async function handlePwdToggle() {
  const wantEnable = els.pwdToggle.checked;
  if (wantEnable) {
    if (ui.security.enabled) setPwdMode('manage');
    else {
      setPwdMode('enable');
      els.pwdNewInput.focus();
    }
  } else if (ui.security.enabled) {
    setPwdMode('disable');
    els.pwdCurrentInput.focus();
    toast('请输入当前密码后点击「验证并关闭」');
  } else {
    setPwdMode('disabled');
  }
}

async function handlePwdSave() {
  const mode = pwdUiMode;
  const current = els.pwdCurrentInput.value;
  const next = els.pwdNewInput.value;
  const confirm = els.pwdConfirmInput.value;
  els.pwdError.textContent = '';

  if (mode === 'disabled') return;
  if (mode !== 'enable') {
    if (!current) {
      els.pwdError.textContent = '请输入当前密码';
      els.pwdCurrentInput.focus();
      return;
    }
    const ok = await verifyPasswordValue(current).catch(() => false);
    if (!ok) {
      els.pwdError.textContent = '当前密码不正确';
      els.pwdCurrentInput.focus();
      els.pwdCurrentInput.select();
      return;
    }
    if (mode === 'disable') {
      ui.security = { ...DEFAULT_SECURITY, recovery: ui.security.recovery || null };
      settingsUnlocked = false;
      setPwdMode('disabled');
      clearPasswordInputs();
      await persistUiNow();
      updateAdminLockUi();
      toast('已关闭密码保护，进入设置中心不再需要密码');
      return;
    }
  }

  if (next.length < 4) {
    els.pwdError.textContent = '新密码至少需要 4 位字符';
    els.pwdNewInput.focus();
    return;
  }
  if (next.length > 64) {
    els.pwdError.textContent = '新密码不能超过 64 位字符';
    els.pwdNewInput.focus();
    return;
  }
  if (next !== confirm) {
    els.pwdError.textContent = '两次输入的新密码不一致';
    els.pwdConfirmInput.focus();
    return;
  }

  els.pwdSaveBtn.disabled = true;
  try {
    const salt = randomSaltHex();
    const iterations = DEFAULT_SECURITY.iterations;
    const hash = await derivePasswordHash(next, salt, iterations);
    ui.security = { enabled: true, salt, hash, iterations, recovery: ui.security.recovery || null };
    settingsUnlocked = true;
    await persistUiNow();
    updateAdminLockUi();
    setPwdMode('manage');
    clearPasswordInputs();
    toast(mode === 'enable' ? '已开启密码保护：下次进入设置中心需要验证密码' : '访问密码已更新');
  } catch (error) {
    els.pwdError.textContent = `保存失败：${error.message || '无法加密密码'}`;
  } finally {
    els.pwdSaveBtn.disabled = false;
  }
}

function handlePwdDisableClick() {
  setPwdMode('disable');
  els.pwdCurrentInput.focus();
}

function handlePwdCancel() {
  clearPasswordInputs();
  setPwdMode(ui.security.enabled ? 'manage' : 'disabled');
}

async function handleUnlockSubmit(event) {
  event.preventDefault();
  if (!isSettingsLocked()) return;
  const password = els.lockPassword.value;
  els.lockError.textContent = '';
  if (!password) {
    els.lockError.textContent = '请输入访问密码';
    els.lockPassword.focus();
    return;
  }
  els.lockSubmitBtn.disabled = true;
  try {
    const ok = await verifyPasswordValue(password).catch(() => false);
    if (!ok) {
      els.lockError.textContent = '密码不正确，请重试';
      shakeLockCard();
      els.lockPassword.focus();
      els.lockPassword.select();
      return;
    }
    settingsUnlocked = true;
    showAdminLock(false);
    if (pendingDrawerTab && PANEL_FOR_TAB[pendingDrawerTab]) {
      switchDrawerTab(pendingDrawerTab, { scrollTo: pendingDrawerScrollTo });
    }
    refreshBackupState({ silent: true });
    toast('已解锁设置中心');
  } finally {
    els.lockSubmitBtn.disabled = false;
  }
}

function shakeLockCard() {
  const cards = els.adminLock ? Array.from(els.adminLock.querySelectorAll('.lock-card')) : [];
  const card = cards.find((item) => !item.hidden) || cards[0];
  if (!card) return;
  card.classList.remove('is-shaking');
  // 触发重排以便连续错误时重新播放抖动动画
  void card.offsetWidth;
  card.classList.add('is-shaking');
  window.setTimeout(() => card.classList.remove('is-shaking'), 520);
}

/* ------------------------------ 密保问题管理 ------------------------------ */

async function handleRecoverySave() {
  const question = els.recoveryQuestionInput.value.trim();
  const answer = els.recoveryAnswerInput.value.trim();
  els.recoveryError.textContent = '';
  if (!question) {
    els.recoveryError.textContent = '请输入密保问题';
    els.recoveryQuestionInput.focus();
    return;
  }
  const existing = ui.security.recovery;
  if (!answer && !existing) {
    els.recoveryError.textContent = '请输入密保答案';
    els.recoveryAnswerInput.focus();
    return;
  }
  els.recoverySaveBtn.disabled = true;
  try {
    let recovery;
    if (answer) {
      const salt = randomSaltHex();
      const iterations = DEFAULT_SECURITY.iterations;
      const hash = await derivePasswordHash(answer, salt, iterations);
      recovery = { question, salt, hash, iterations };
    } else {
      // 只修改问题文本时沿用原有答案哈希
      recovery = { ...existing, question };
    }
    ui.security = { ...ui.security, recovery };
    await persistUiNow();
    els.recoveryAnswerInput.value = '';
    resetPasswordVisibility(['recoveryAnswerInput']);
    renderRecoveryPanel();
    toast(existing ? '密保问题已更新' : '密保问题已保存');
  } catch (error) {
    els.recoveryError.textContent = `保存失败：${error.message || '无法加密密保答案'}`;
  } finally {
    els.recoverySaveBtn.disabled = false;
  }
}

async function handleRecoveryClear() {
  if (!ui.security.recovery) return;
  els.recoveryError.textContent = '';
  ui.security = { ...ui.security, recovery: null };
  await persistUiNow();
  els.recoveryAnswerInput.value = '';
  resetPasswordVisibility(['recoveryAnswerInput']);
  renderRecoveryPanel();
  toast('已清除密保问题');
}

/* ------------------------------ 忘记密码找回流程 ----------------------------- */

function handleLockForgot() {
  if (!isSettingsLocked()) return;
  els.lockError.textContent = '';
  const recovery = ui.security.recovery;
  if (!recovery) {
    els.lockError.textContent = '尚未设置密保问题，无法通过密保找回密码';
    shakeLockCard();
    return;
  }
  els.recoveryQuestionText.textContent = `密保问题：${recovery.question}`;
  setLockView('recovery-answer');
  window.setTimeout(() => {
    if (lockView === 'recovery-answer') els.recoveryAnswerLockInput.focus({ preventScroll: true });
  }, 30);
}

function backToLockLogin() {
  setLockView('login');
  window.setTimeout(() => {
    if (lockView === 'login' && isSettingsLocked()) els.lockPassword.focus({ preventScroll: true });
  }, 30);
}

function handleRecoveryBackToAnswer() {
  setLockView('recovery-answer');
  window.setTimeout(() => {
    if (lockView === 'recovery-answer') els.recoveryAnswerLockInput.focus({ preventScroll: true });
  }, 30);
}

async function handleRecoveryAnswerSubmit(event) {
  event.preventDefault();
  if (!isSettingsLocked() || lockView !== 'recovery-answer') return;
  const recovery = ui.security.recovery;
  if (!recovery) {
    backToLockLogin();
    return;
  }
  const answer = els.recoveryAnswerLockInput.value.trim();
  els.recoveryAnswerError.textContent = '';
  if (!answer) {
    els.recoveryAnswerError.textContent = '请输入密保答案';
    els.recoveryAnswerLockInput.focus();
    return;
  }
  els.recoveryAnswerSubmitBtn.disabled = true;
  try {
    const candidate = await derivePasswordHash(answer, recovery.salt, recovery.iterations);
    if (candidate !== recovery.hash) {
      els.recoveryAnswerError.textContent = '密保答案不正确，请重试';
      shakeLockCard();
      els.recoveryAnswerLockInput.focus();
      els.recoveryAnswerLockInput.select();
      return;
    }
    setLockView('recovery-reset');
    window.setTimeout(() => {
      if (lockView === 'recovery-reset') els.recoveryNewPwd.focus({ preventScroll: true });
    }, 30);
  } catch (error) {
    els.recoveryAnswerError.textContent = `验证失败：${error.message || '当前环境不支持'}`;
  } finally {
    els.recoveryAnswerSubmitBtn.disabled = false;
  }
}

async function handleRecoveryResetSubmit(event) {
  event.preventDefault();
  if (!isSettingsLocked() || lockView !== 'recovery-reset') return;
  const next = els.recoveryNewPwd.value;
  const confirm = els.recoveryConfirmPwd.value;
  els.recoveryResetError.textContent = '';
  if (next.length < 4) {
    els.recoveryResetError.textContent = '新密码至少需要 4 位字符';
    els.recoveryNewPwd.focus();
    return;
  }
  if (next.length > 64) {
    els.recoveryResetError.textContent = '新密码不能超过 64 位字符';
    els.recoveryNewPwd.focus();
    return;
  }
  if (next !== confirm) {
    els.recoveryResetError.textContent = '两次输入的新密码不一致';
    els.recoveryConfirmPwd.focus();
    return;
  }
  els.recoveryResetSubmitBtn.disabled = true;
  try {
    const salt = randomSaltHex();
    const iterations = DEFAULT_SECURITY.iterations;
    const hash = await derivePasswordHash(next, salt, iterations);
    ui.security = { ...ui.security, enabled: true, salt, hash, iterations };
    settingsUnlocked = true;
    await persistUiNow();
    updateAdminLockUi();
    showAdminLock(false);
    setLockView('login');
    if (pendingDrawerTab && PANEL_FOR_TAB[pendingDrawerTab]) {
      switchDrawerTab(pendingDrawerTab, { scrollTo: pendingDrawerScrollTo });
    }
    renderSecurityPanel();
    refreshBackupState({ silent: true });
    toast('访问密码已重置，已解锁设置中心');
  } catch (error) {
    settingsUnlocked = false;
    els.recoveryResetError.textContent = `重置失败：${error.message || '无法加密新密码'}`;
  } finally {
    els.recoveryResetSubmitBtn.disabled = false;
  }
}

function lockSettingsNow() {
  if (!ui.security.enabled) return;
  closeLinkEditor();
  settingsUnlocked = false;
  showAdminLock(true);
  focusPasswordField();
}

function switchDrawerTab(name, { focus = false, scrollTo = '' } = {}) {
  if (!PANEL_FOR_TAB[name]) return;
  stopClockTimerKeyCapture();
  if (isSettingsLocked()) {
    pendingDrawerTab = name;
    pendingDrawerScrollTo = scrollTo;
    showAdminLock(true);
    focusPasswordField();
    return;
  }
  activeDrawerTab = name;
  els.drawerTabs.forEach((tab) => {
    const active = tab.dataset.panel === name;
    tab.classList.toggle('is-active', active);
    tab.setAttribute('aria-current', active ? 'page' : 'false');
    if (active && focus) tab.focus();
  });
  Object.entries(PANEL_FOR_TAB).forEach(([key, panelId]) => {
    const panel = $(panelId);
    const active = key === name;
    panel.hidden = !active;
    panel.classList.toggle('is-active', active);
  });
  if (els.adminCrumbTitle) els.adminCrumbTitle.textContent = PANEL_TITLES[name] || '';
  els.drawerBody.scrollTop = 0;

  if (name === 'nav') {
    renderNavAdminPanel();
  } else if (name === 'categories') {
    renderCategoriesPanel();
  } else if (name === 'backup') {
    renderBackupPanel();
  } else if (name === 'appearance') {
    renderAppearanceControls();
    renderWallpaperGrid();
    renderLogoUi();
    renderBrandStyleUi();
    if (scrollTo === 'logo' || scrollTo === 'background') {
      const target = scrollTo === 'background' ? els.backgroundSection : els.logoSection;
      window.setTimeout(() => {
        if (target) target.scrollIntoView({ block: 'start', behavior: reducedMotion() ? 'auto' : 'smooth' });
      }, 120);
    }
  } else if (name === 'siteTools') {
    renderHomeDisplayControls();
    // 时钟卡片位于「页面工具」首位：直达时保持在设置内容顶部，完整显示时钟卡片
    if (scrollTo === 'clock') els.drawerBody.scrollTop = 0;
  } else if (name === 'security') {
    renderSecurityPanel({ reset: true });
  } else if (name === 'update') {
    fillUpdatePanel();
  }
}

function openDrawer(tab = 'nav', { scrollTo = '' } = {}) {
  if (clockViewOpen || calendarViewOpen) closeImmersionView({ immediate: true });
  closeEngineMenu();
  closeSuggestions();
  closeContextMenu();
  exitEditMode({ silent: true });
  const target = PANEL_FOR_TAB[tab] ? tab : 'nav';
  if (drawerOpen) {
    if (!isSettingsLocked()) switchDrawerTab(target, { scrollTo });
    return;
  }
  focusBeforeDrawer = document.activeElement instanceof HTMLElement ? document.activeElement : null;
  drawerOpen = true;
  pendingDrawerTab = target;
  pendingDrawerScrollTo = scrollTo;
  els.drawer.classList.add('is-open');
  els.drawer.setAttribute('aria-hidden', 'false');
  els.drawerBackdrop.classList.add('is-open');
  els.body.classList.add('drawer-open');
  updateAdminLockUi();
  if (isSettingsLocked()) {
    showAdminLock(true);
    focusPasswordField();
  } else {
    showAdminLock(false);
    switchDrawerTab(target, { scrollTo });
    els.adminHomeBtn.focus({ preventScroll: true });
  }
  refreshBackupState({ silent: true });
}

function closeDrawer() {
  if (!drawerOpen) return;
  stopClockTimerKeyCapture();
  cancelEngineDrag();
  closeEngineEditor({ restoreFocus: false });
  closeNavDeleteConfirm(false, { restoreFocus: false });
  closeImportConfirm({ restoreFocus: false });
  closeLinkEditor();
  closeCategoryEditor();
  closeCustomWallModal({ restoreFocus: false });
  closeBingGalleryModal({ restoreFocus: false });
  closeCategorySortModal();
  closeCategoryMoveModal();
  closeCategoryUnlock({ restoreFocus: false });
  closeHelpModal();
  closeMitModal();
  closeContextMenu();
  drawerOpen = false;
  const hadPassword = Boolean(ui.security && ui.security.enabled);
  if (hadPassword) settingsUnlocked = false;
  showAdminLock(false);
  clearPasswordInputs();
  els.drawer.classList.remove('is-open');
  els.drawer.setAttribute('aria-hidden', 'true');
  els.drawerBackdrop.classList.remove('is-open');
  els.body.classList.remove('drawer-open');
  if (focusBeforeDrawer && typeof focusBeforeDrawer.focus === 'function') {
    focusBeforeDrawer.focus({ preventScroll: true });
  }
  focusBeforeDrawer = null;
}

function getDrawerFocusable() {
  const selector = 'button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), a[href], [tabindex]:not([tabindex="-1"])';
  const root = !els.adminLock.hidden ? els.adminLock : els.drawer;
  return Array.from(root.querySelectorAll(selector)).filter((node) => !node.hidden && node.offsetParent !== null);
}

function onDrawerKeydown(event) {
  if (event.key === 'Escape') {
    // 设置中心禁用 Esc 退出到首页（仅关闭内部下拉；关闭需点击遮罩或「回到首页」）
    event.preventDefault();
    if (els.engineMenu && !els.engineMenu.hidden) closeEngineMenu();
    return;
  }
  if (event.key !== 'Tab') return;
  const focusable = getDrawerFocusable();
  if (!focusable.length) {
    event.preventDefault();
    return;
  }
  const first = focusable[0];
  const last = focusable[focusable.length - 1];
  if (event.shiftKey && (document.activeElement === first || !els.drawer.contains(document.activeElement))) {
    event.preventDefault();
    last.focus();
  } else if (!event.shiftKey && document.activeElement === last) {
    event.preventDefault();
    first.focus();
  }
}

function onGlobalKeydown(event) {
  if (els.timerAlert && !els.timerAlert.hidden) {
    // 倒计时结束提醒遮罩：只能点击「结束」按钮关闭，拦截其余所有按键（含 Esc / Enter / 快捷键）
    event.preventDefault();
    event.stopPropagation();
    return;
  }
  if (els.reminderAlert && !els.reminderAlert.hidden) {
    // 页面内闹钟提醒弹窗位于最上层：Esc / Enter 关闭，其余按键先拦截
    if (event.key === 'Escape' || event.key === 'Enter') {
      event.preventDefault();
      event.stopPropagation();
      if (!event.repeat) hideReminderAlert();
    }
    return;
  }
  if (reminderModalOpen) {
    // 日历提醒弹窗打开时：Esc 仅关闭弹窗，其余按键交给弹窗内表单控件
    if (event.key === 'Escape') {
      event.preventDefault();
      event.stopPropagation();
      if (!event.repeat) closeReminderModal();
    }
    return;
  }
  if (countdownModalOpen) {
    // 自定义倒计时弹窗打开时：Esc 仅关闭弹窗（不进入 Esc 待确认），其余按键完全交给弹窗内控件 / 表单，不触发日历快捷键
    if (event.key === 'Escape') {
      event.preventDefault();
      event.stopPropagation();
      if (!event.repeat) closeCountdownModal();
    }
    return;
  }
  if (calendarJumpOpen) {
    // 日期跳转弹窗打开时：Esc 关闭弹窗（不进入 Esc 待确认），Enter 确认跳转；其余按键交给弹窗内控件
    if (event.key === 'Escape') {
      event.preventDefault();
      event.stopPropagation();
      if (!event.repeat) closeCalendarJumpModal();
      return;
    }
    if (event.key === 'Enter') {
      event.preventDefault();
      event.stopPropagation();
      if (!event.repeat) confirmCalendarJump();
      return;
    }
    return;
  }
  if (clockViewOpen || calendarViewOpen) {
    // 分段详情弹窗打开时：Esc 仅关闭弹窗，其余按键交给弹窗内控件（备注输入等）
    if (isTimerLapModalOpen()) {
      if (event.key === 'Escape') {
        event.preventDefault();
        event.stopPropagation();
        if (!event.repeat) closeTimerLapModal();
      }
      return;
    }
    // 全屏日历：上 / 左方向键切换到上个月，下 / 右方向键切换到下个月；T 键切换中 / 英文
    if (calendarViewOpen) {
      if (event.key === 'ArrowUp' || event.key === 'ArrowLeft' || event.key === 'ArrowDown' || event.key === 'ArrowRight') {
        event.preventDefault();
        event.stopPropagation();
        if (event.metaKey || event.ctrlKey || event.altKey) return;
        const delta = event.key === 'ArrowUp' || event.key === 'ArrowLeft' ? -1 : 1;
        shiftCalendarMonth(delta);
        return;
      }
      if (event.key === 't' || event.key === 'T') {
        event.preventDefault();
        event.stopPropagation();
        if (event.repeat || event.metaKey || event.ctrlKey || event.altKey) return;
        toggleCalendarLanguage();
        return;
      }
    }
    // 全屏时钟计时器内：开始 / 分段 / 结束快捷键（可在「页面工具-时钟」自定义；输入框聚焦时不触发）
    if (clockViewOpen && clockViewMode === 'timer') {
      const target = event.target;
      const isField =
        target instanceof HTMLInputElement ||
        target instanceof HTMLTextAreaElement ||
        target instanceof HTMLSelectElement ||
        (target instanceof HTMLElement && target.isContentEditable);
      if (!isField) {
        const binding = timerBindingFromEvent(event);
        const keys = clockPrefs.timerKeys;
        if (binding && binding === keys.start) {
          event.preventDefault();
          event.stopPropagation();
          if (event.repeat || event.metaKey || event.ctrlKey || event.altKey || timerResetHold.holding) return;
          if (timerState.status === 'running') {
            // 计时中：按一下开始快捷键立即暂停（与点击暂停按钮一致）
            pauseTimer();
            return;
          }
          handleTimerStart();
          return;
        }
        if (binding && binding === keys.lap) {
          event.preventDefault();
          event.stopPropagation();
          if (event.repeat || event.metaKey || event.ctrlKey || event.altKey) return;
          recordTimerLap();
          return;
        }
        if (binding && binding === keys.end) {
          event.preventDefault();
          event.stopPropagation();
          if (event.repeat || event.metaKey || event.ctrlKey || event.altKey || event.shiftKey || timerResetHold.holding) return;
          // 正计时仅在计时中 / 已暂停时可长按结束；倒计时任意状态可长按重置
          if (timerState.mode === 'up' && timerState.status !== 'running' && timerState.status !== 'paused') return;
          timerResetHold.begin(null);
          return;
        }
      }
    }
    // 全屏时钟内按 T 在时间与计时器之间快速切换（输入框等聚焦 / 长按重置中不触发）
    if (clockViewOpen && (event.key === 't' || event.key === 'T')) {
      const target = event.target;
      const isField =
        target instanceof HTMLInputElement ||
        target instanceof HTMLTextAreaElement ||
        target instanceof HTMLSelectElement ||
        (target instanceof HTMLElement && target.isContentEditable);
      if (isField) return;
      event.preventDefault();
      event.stopPropagation();
      if (event.repeat || event.metaKey || event.ctrlKey || event.altKey || timerResetHold.holding) return;
      setClockViewMode(clockViewMode === 'timer' ? 'time' : 'timer');
      return;
    }
    // 全屏时钟内按 F 快速切换浏览器全屏（计时器输入框中不触发）
    if (clockViewOpen && (event.key === 'f' || event.key === 'F')) {
      const target = event.target;
      const isField =
        target instanceof HTMLInputElement || target instanceof HTMLTextAreaElement || target instanceof HTMLSelectElement;
      if (isField) return;
      event.preventDefault();
      event.stopPropagation();
      if (event.repeat || event.metaKey || event.ctrlKey || event.altKey) return;
      toggleClockFullscreen();
      return;
    }
    if (event.key === 'Escape') {
      event.preventDefault();
      event.stopPropagation();
      if (event.repeat || immersionClosing) return;
      // 第一次 Esc 仅进入待确认状态；有效期内再按一次（不限制最小间隔）即返回首页
      if (escArmed) closeImmersionView();
      else armEscGuard();
    }
    return;
  }
  if (isImportConfirmOpen()) {
    if (event.key === 'Escape') {
      event.preventDefault();
      closeImportConfirm();
    }
    return;
  }
  if (navDeleteConfirmOpen) {
    // 删除网站确认弹窗打开时：Esc 取消，其余按键交给弹窗按钮，不触发首页快捷键 / 退出编辑模式
    if (event.key === 'Escape') {
      event.preventDefault();
      closeNavDeleteConfirm(false);
    }
    return;
  }
  if (isLinkEditorOpen()) {
    if (event.key === 'Escape') {
      event.preventDefault();
      closeLinkEditor();
    }
    return;
  }
  if (event.key === 'Escape' && handleAppModalEscape()) {
    event.preventDefault();
    return;
  }
  // 自定义弹窗打开时屏蔽首页快捷键（分类管理弹窗 / 解锁分类 / 帮助 / 协议）
  if (
    isTimerLapModalOpen() ||
    !els.catUnlockModal.hidden ||
    !els.catEditor.hidden ||
    !els.catSortModal.hidden ||
    !els.catMoveModal.hidden ||
    !els.helpModal.hidden ||
    !els.mitModal.hidden
  ) {
    return;
  }
  if (drawerOpen) {
    if (event.key === 'Escape') {
      // 设置中心禁用 Esc 退出到首页
      event.preventDefault();
      if (els.engineMenu && !els.engineMenu.hidden) closeEngineMenu();
    }
    return;
  }
  // 搜索按钮已被自动隐藏：按任意键（纯修饰键 / 组合快捷键除外）重新显示按钮并展开搜索框（不聚焦、不输入内容）；
  // 右键菜单打开时先让 Esc 关闭菜单
  if (searchButtonHidden && !editMode && (!els.contextMenu || els.contextMenu.hidden)) {
    const modifierOnly = ['Shift', 'Control', 'Alt', 'Meta', 'CapsLock', 'NumLock', 'ScrollLock', 'Fn', 'FnLock', 'OS', 'AltGraph', 'Dead'].includes(event.key);
    if (modifierOnly || event.ctrlKey || event.metaKey || event.altKey) return;
    event.preventDefault();
    if (!event.repeat) revealSearchFromHidden();
    return;
  }
  if (searchFocusActive && event.key === 'Escape' && !event.defaultPrevented) {
    event.preventDefault();
    if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
    closeEngineMenu();
    closeSuggestions();
    updateSearchFocusMode();
    return;
  }
  if (event.defaultPrevented || event.metaKey || event.ctrlKey || event.altKey) return;
  if (event.isComposing || event.keyCode === 229) return;

  if (event.key === 'Escape' && !els.contextMenu.hidden) {
    event.preventDefault();
    closeContextMenu();
    return;
  }

  const target = event.target;
  const isTyping =
    target instanceof HTMLInputElement ||
    target instanceof HTMLTextAreaElement ||
    target instanceof HTMLSelectElement ||
    (target instanceof HTMLElement && target.isContentEditable);

  if (event.key === 'Escape' && editMode && !isTyping) {
    event.preventDefault();
    exitEditMode();
    return;
  }
  if (isTyping) return;

  if (searchCollapsed) setSearchCollapsed(false);
  if (event.key === '/' || event.key === ' ') {
    event.preventDefault();
    closeContextMenu();
    closeEngineMenu();
    els.searchInput.focus();
    els.searchInput.select();
    return;
  }
  if (searchFocusActive) return;
  if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
    event.preventDefault();
    if (event.repeat) return;
    navigateDirection(event.key === 'ArrowLeft' ? -1 : 1);
    return;
  }
  if (event.key === 'Escape') {
    closeEngineMenu();
    closeSuggestions();
  }
}

/* --------------------------------- 事件绑定 -------------------------------- */

function updateSearchFocusMode() {
  const active = !searchCollapsed && (els.searchShell.contains(document.activeElement) || engineMenuOpen);
  if (active && editMode) exitEditMode({ silent: true });
  if (active === searchFocusActive) return;
  searchFocusActive = active;
  els.body.classList.toggle('search-focus', active);
  if (!active) {
    closeEngineMenu();
    closeSuggestions();
  }
}

function bindSearchEvents() {
  els.searchForm.addEventListener('submit', (event) => {
    event.preventDefault();
    submitSearch({ clickedButton: event.submitter === els.searchSubmit });
  });

  // 鼠标点击搜索按钮时不抢占焦点，避免空内容点击折叠时闪出搜索聚焦黑幕
  els.searchSubmit.addEventListener('pointerdown', (event) => event.preventDefault());
  els.searchShell.addEventListener('focusin', updateSearchFocusMode);
  els.searchShell.addEventListener('focusout', () => window.setTimeout(updateSearchFocusMode, 0));
  els.focusVeil.addEventListener('click', () => {
    const active = document.activeElement;
    if (active instanceof HTMLElement) active.blur();
    closeEngineMenu();
    closeSuggestions();
    updateSearchFocusMode();
  });

  els.searchInput.addEventListener('input', updateSuggestions);
  els.searchInput.addEventListener('keydown', onSearchKeydown);
  els.searchInput.addEventListener('focus', () => {
    els.searchShell.classList.add('is-focused');
    if (els.searchInput.value.trim() && els.suggestPanel.hidden) updateSuggestions();
  });
  els.searchInput.addEventListener('blur', () => {
    els.searchShell.classList.remove('is-focused');
  });

  els.searchClear.addEventListener('click', () => {
    els.searchInput.value = '';
    els.searchClear.hidden = true;
    closeSuggestions();
    els.searchInput.focus();
  });

  els.engineBtn.addEventListener('click', (event) => {
    event.stopPropagation();
    toggleEngineMenu();
  });

  els.engineMenu.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') {
      event.preventDefault();
      closeEngineMenu();
      els.engineBtn.focus();
    }
  });

  document.addEventListener('pointerdown', (event) => {
    if (engineMenuOpen && !els.engineMenu.contains(event.target) && !els.engineBtn.contains(event.target)) {
      closeEngineMenu();
    }
    if (!els.suggestPanel.hidden && !els.searchShell.contains(event.target)) {
      closeSuggestions();
    }
  });

  // 闲置自动折叠：任意交互都会重置 30 秒计时
  ['pointerdown', 'keydown', 'wheel', 'touchstart', 'scroll'].forEach((type) => {
    window.addEventListener(type, noteSearchActivity, { passive: true, capture: true });
  });
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) noteSearchActivity();
  });
  window.clearInterval(searchAutoCollapseTimer);
  searchAutoCollapseTimer = window.setInterval(tickSearchAutoCollapse, 1000);
}

/* ------------------------- 手势切换：鼠标滚轮 / 触摸板 ------------------------- */

const WHEEL_SWITCH_THRESHOLD = 30;
const WHEEL_IDLE_RESET_MS = 100; // 滚轮停止 100ms 后才允许下一次切换
const WHEEL_DISCRETE_DELTA = 40;

let wheelAccum = 0;
let wheelAxis = '';
let wheelLocked = false;
let wheelIdleTimer = 0;

function resetWheelGesture() {
  wheelLocked = false;
  wheelAccum = 0;
  wheelAxis = '';
  wheelIdleTimer = 0;
}

/** 每次滚轮事件都重新计时：连续滚动期间保持锁定，停止 100ms 后才解锁下一次切换。 */
function armWheelIdleReset() {
  if (wheelIdleTimer) window.clearTimeout(wheelIdleTimer);
  wheelIdleTimer = window.setTimeout(resetWheelGesture, WHEEL_IDLE_RESET_MS);
}

/**
 * 滚轮 / 触摸板 / 键盘左右方向键统一切换逻辑：
 * - 尚未选择分类：向前高亮第一个分类，向后高亮最后一个分类；
 * - 当前分类有多页且相邻页存在时先翻页；
 * - 向后（上滑 / ←）翻到上一个分类时落在其最后一页，向前翻到下一个分类时落在第一页。
 */
function navigateDirection(direction) {
  if (!navCategories.length) return;
  if (currentCategory < 0) {
    stepCategory(direction, { lastPage: direction < 0 });
    return;
  }
  const category = navCategories[currentCategory] || navCategories[0];
  if (!category) return;
  const pageSize = computeNavLayout().pageSize;
  const pageCount = Math.max(1, Math.ceil(category.links.length / pageSize));
  if (pageCount > 1) {
    const nextPage = currentPage + direction;
    if (nextPage >= 0 && nextPage < pageCount) {
      selectPage(nextPage, { direction });
      return;
    }
  }
  stepCategory(direction, { lastPage: direction < 0 });
}

function wheelGestureBlocked(target) {
  if (drawerOpen) return true;
  if (clockViewOpen || calendarViewOpen) return true;
  if (document.body.classList.contains('search-focus')) return true;
  if (!(target instanceof Element)) return false;
  return Boolean(
    target.closest('.focus-veil, .admin, .drawer-backdrop, .modal-backdrop, .link-editor, .context-menu, .suggest-panel, .engine-menu'),
  );
}

/**
 * 鼠标滚轮上下滚动、触摸板双指上下/左右滑动：切换分类 / 分类内翻页并刷新站点列表。
 * - 当前分类有多页时，一次手势只翻一页（到首/末页边界后再切换相邻分类）；
 * - 鼠标滚轮：每格只处理一次，仅保留很短的防连跳冷却；
 * - 触摸板 / 高精度滚轮：同一滑动手势（含惯性滚动）只处理一次，手势停歇后立刻恢复响应。
 */
function onWheelSwitch(event) {
  if (event.ctrlKey || event.defaultPrevented) return;
  if (wheelGestureBlocked(event.target)) return;
  const unit = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? window.innerHeight : 1;
  const dx = event.deltaX * unit;
  const dy = event.deltaY * unit;
  if (!dx && !dy) return;

  // 接管主体区域的滚动，避免页面上下晃动
  event.preventDefault();

  // 每次滚轮事件都会推迟解锁时间：一次连续滚动无论多远只切换一次，停止 100ms 后才可再次切换
  armWheelIdleReset();
  if (wheelLocked) return;

  const horizontal = Math.abs(dx) > Math.abs(dy);
  const delta = horizontal ? dx : dy;

  if (Math.abs(delta) >= WHEEL_DISCRETE_DELTA) {
    wheelAccum = 0;
    wheelLocked = true;
    navigateDirection(delta > 0 ? 1 : -1);
    return;
  }

  const axis = horizontal ? 'x' : 'y';
  if (axis !== wheelAxis) {
    wheelAxis = axis;
    wheelAccum = 0;
  }
  if (wheelAccum !== 0 && Math.sign(delta) !== Math.sign(wheelAccum)) wheelAccum = 0;
  wheelAccum += delta;
  if (Math.abs(wheelAccum) < WHEEL_SWITCH_THRESHOLD) return;

  wheelAccum = 0;
  wheelLocked = true;
  navigateDirection(delta > 0 ? 1 : -1);
}

function bindNavigationEvents() {
  // 滚轮 / 触摸板滑动切换分类（non-passive 以便拦截页面滚动）
  window.addEventListener('wheel', onWheelSwitch, { passive: false });

  let resizeRaf = 0;
  window.addEventListener('resize', () => {
    if (resizeRaf) return;
    resizeRaf = window.requestAnimationFrame(() => {
      resizeRaf = 0;
      applySearchOffset();
      const layout = computeNavLayout();
      if (layoutSignature(layout) !== appliedLayoutKey) {
        buildPager();
        renderGrid(false);
      } else {
        layoutGrid(layout);
      }
      syncEditBannerBottom();
      syncTimerLapPanelFit();
    });
  });
  if (typeof ResizeObserver === 'function' && els.categoryTabs) {
    const bannerObserver = new ResizeObserver(() => {
      applySearchOffset();
      const layout = computeNavLayout();
      if (layoutSignature(layout) !== appliedLayoutKey) {
        buildPager();
        renderGrid(false);
      } else {
        layoutGrid(layout);
      }
      syncEditBannerBottom();
    });
    bannerObserver.observe(els.categoryTabs);
  }
}

function bindDrawerEvents() {
  els.openDrawer.addEventListener('click', () => openDrawer('nav'));
  els.drawerBackdrop.addEventListener('click', closeDrawer);
  els.drawer.addEventListener('keydown', onDrawerKeydown);

  els.adminHomeBtn.addEventListener('click', () => {
    closeDrawer();
    // 点击「回到首页」后默认不聚焦搜索框：若关闭设置中心时焦点被恢复/落回搜索框，主动失焦
    if (document.activeElement === els.searchInput) els.searchInput.blur();
  });
  els.lockNowBtn.addEventListener('click', lockSettingsNow);
  els.lockCancelBtn.addEventListener('click', closeDrawer);
  els.lockForm.addEventListener('submit', handleUnlockSubmit);
  els.lockPassword.addEventListener('input', () => {
    if (els.lockError.textContent) els.lockError.textContent = '';
  });
  els.lockForgotBtn.addEventListener('click', handleLockForgot);
  els.recoveryAnswerForm.addEventListener('submit', handleRecoveryAnswerSubmit);
  els.recoveryAnswerBackBtn.addEventListener('click', backToLockLogin);
  els.recoveryAnswerLockInput.addEventListener('input', () => {
    if (els.recoveryAnswerError.textContent) els.recoveryAnswerError.textContent = '';
  });
  els.recoveryResetForm.addEventListener('submit', handleRecoveryResetSubmit);
  els.recoveryResetBackBtn.addEventListener('click', handleRecoveryBackToAnswer);
  [els.recoveryNewPwd, els.recoveryConfirmPwd].forEach((input) => {
    input.addEventListener('input', () => {
      if (els.recoveryResetError.textContent) els.recoveryResetError.textContent = '';
    });
  });

  els.drawerTabs.forEach((tab, index) => {
    tab.addEventListener('click', () => switchDrawerTab(tab.dataset.panel));
    tab.addEventListener('keydown', (event) => {
      if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight' && event.key !== 'ArrowUp' && event.key !== 'ArrowDown') return;
      event.preventDefault();
      const delta = event.key === 'ArrowRight' || event.key === 'ArrowDown' ? 1 : -1;
      const nextIndex = (index + delta + els.drawerTabs.length) % els.drawerTabs.length;
      switchDrawerTab(els.drawerTabs[nextIndex].dataset.panel, { focus: true });
    });
  });
}

function bindSecurityEvents() {
  els.pwdToggle.addEventListener('change', handlePwdToggle);
  els.pwdSaveBtn.addEventListener('click', handlePwdSave);
  els.pwdCancelBtn.addEventListener('click', handlePwdCancel);
  els.pwdDisableBtn.addEventListener('click', handlePwdDisableClick);
  [els.pwdCurrentInput, els.pwdNewInput, els.pwdConfirmInput].forEach((input) => {
    input.addEventListener('input', () => {
      if (els.pwdError.textContent) els.pwdError.textContent = '';
    });
    input.addEventListener('keydown', (event) => {
      if (event.key !== 'Enter') return;
      event.preventDefault();
      handlePwdSave();
    });
  });

  els.recoverySaveBtn.addEventListener('click', handleRecoverySave);
  els.recoveryClearBtn.addEventListener('click', handleRecoveryClear);
  [els.recoveryQuestionInput, els.recoveryAnswerInput].forEach((input) => {
    input.addEventListener('input', () => {
      if (els.recoveryError.textContent) els.recoveryError.textContent = '';
    });
  });
  els.recoveryQuestionInput.addEventListener('keydown', (event) => {
    if (event.key !== 'Enter') return;
    event.preventDefault();
    els.recoveryAnswerInput.focus();
  });
  els.recoveryAnswerInput.addEventListener('keydown', (event) => {
    if (event.key !== 'Enter') return;
    event.preventDefault();
    handleRecoverySave();
  });
}

function bindLogoEvents() {
  // 点击首页左上角 Logo：刷新当前页面（不再跳转到设置中心的外观设置）
  els.brandLogoBtn.addEventListener('click', () => {
    window.location.reload();
  });

  const bindBrandColor = (input, valueEl, key) => {
    if (!input) return;
    input.addEventListener('input', () => {
      const color = normalizeHexColor(input.value, DEFAULT_UI[key]);
      ui[key] = color;
      if (valueEl) valueEl.textContent = color;
      applyBrandStyles();
      persistUiSoon();
    });
    input.addEventListener('change', () => {
      persistUiNow();
    });
  };
  bindBrandColor(els.brandTitleColorInput, els.brandTitleColorValue, 'brandTitleColor');
  bindBrandColor(els.brandSubtitleColorInput, els.brandSubtitleColorValue, 'brandSubtitleColor');
  bindBrandColor(els.brandBgColorInput, els.brandBgColorValue, 'brandBgColor');

  if (els.brandBgTransparencyRange) {
    els.brandBgTransparencyRange.addEventListener('input', () => {
      const value = clamp(Math.round(Number(els.brandBgTransparencyRange.value) || 0), 0, 100);
      ui.brandBgTransparency = value;
      els.brandBgTransparencyRange.style.setProperty('--pct', `${value}%`);
      els.brandBgTransparencyRange.setAttribute('aria-valuetext', `${value}%`);
      if (els.brandBgTransparencyValue) els.brandBgTransparencyValue.textContent = `${value}%`;
      applyBrandStyles();
      persistUiSoon();
    });
    els.brandBgTransparencyRange.addEventListener('change', () => {
      persistUiNow();
    });
  }
  els.logoUploadBtn.addEventListener('click', () => {
    els.logoFile.value = '';
    els.logoFile.click();
  });
  els.logoFile.addEventListener('change', () => {
    const file = els.logoFile.files && els.logoFile.files[0];
    if (file) handleLogoFile(file);
  });
  els.logoResetBtn.addEventListener('click', resetLogo);
  els.logoUrlApplyBtn.addEventListener('click', handleLogoUrlApply);
  els.logoUrlInput.addEventListener('keydown', (event) => {
    if (event.key !== 'Enter') return;
    event.preventDefault();
    handleLogoUrlApply();
  });
  els.logoUrlInput.addEventListener('input', () => {
    els.logoUrlInput.classList.remove('is-invalid');
  });
}

function bindNavAdminEvents() {
  let searchTimer = 0;
  els.navAddBtn.addEventListener('click', () => openLinkEditor(null));
  els.navSearchInput.addEventListener('input', () => {
    navAdminQuery = els.navSearchInput.value;
    navAdminPage = 1;
    window.clearTimeout(searchTimer);
    searchTimer = window.setTimeout(() => {
      if (activeDrawerTab === 'nav' && !isSettingsLocked()) renderNavAdminPanel();
    }, 120);
  });
  els.navSearchInput.addEventListener('keydown', (event) => {
    if (event.key !== 'Enter') return;
    event.preventDefault();
    navAdminQuery = els.navSearchInput.value;
    navAdminPage = 1;
    renderNavAdminPanel();
  });
  els.navSearchBtn.addEventListener('click', () => {
    navAdminQuery = els.navSearchInput.value;
    navAdminPage = 1;
    renderNavAdminPanel();
  });
  els.navCategoryFilter.addEventListener('change', () => {
    navAdminCategory = els.navCategoryFilter.value;
    navAdminPage = 1;
    renderNavAdminPanel();
  });
  els.navRefreshBtn.addEventListener('click', () => {
    renderNavAdminPanel();
    toast('站点列表已刷新');
  });
  els.navResetBtn.addEventListener('click', handleNavReset);
  els.navPrevPage.addEventListener('click', () => {
    navAdminPage = Math.max(1, navAdminPage - 1);
    renderNavAdminPanel();
  });
  els.navNextPage.addEventListener('click', () => {
    navAdminPage += 1;
    renderNavAdminPanel();
  });
}

function bindLinkEditorEvents() {
  els.linkEditorClose.addEventListener('click', closeLinkEditor);
  els.linkCancelBtn.addEventListener('click', closeLinkEditor);
  els.linkEditorBackdrop.addEventListener('click', closeLinkEditor);
  els.linkEditorForm.addEventListener('submit', handleSaveLinkEditor);
  els.linkDeleteBtn.addEventListener('click', handleEditorDelete);
  if (els.linkAutoFetchBtn) els.linkAutoFetchBtn.addEventListener('click', handleEditorAutoFetch);
  els.linkIconUploadBtn.addEventListener('click', () => {
    els.linkIconFile.value = '';
    els.linkIconFile.click();
  });
  els.linkIconFile.addEventListener('change', () => {
    const file = els.linkIconFile.files && els.linkIconFile.files[0];
    if (file) handleEditorIconFile(file);
  });
  els.linkIconUrlApplyBtn.addEventListener('click', handleEditorIconUrlApply);
  els.linkIconResetBtn.addEventListener('click', handleEditorIconReset);
  els.linkNameInput.addEventListener('input', refreshEditorIconPreview);
  [els.linkNameInput, els.linkUrlInput, els.linkDescInput].forEach((input) => {
    input.addEventListener('input', () => {
      if (els.linkEditorError.textContent) els.linkEditorError.textContent = '';
    });
  });
  els.linkIconUrlInput.addEventListener('keydown', (event) => {
    if (event.key !== 'Enter') return;
    event.preventDefault();
    handleEditorIconUrlApply();
  });
}

function bindContextMenuEvents() {
  document.addEventListener('contextmenu', handleContextMenu);
  document.addEventListener('mousedown', onRightHoldStart);
  document.addEventListener('mousemove', onRightHoldMove);
  document.addEventListener('mouseup', onRightHoldEnd);
  document.addEventListener('pointerdown', (event) => {
    if (!els.contextMenu.hidden && !els.contextMenu.contains(event.target)) closeContextMenu();
  }, true);
  window.addEventListener('blur', () => {
    cancelRightHold();
    closeContextMenu();
  });
  window.addEventListener('resize', closeContextMenu);
  els.editDoneBtn.addEventListener('click', () => exitEditMode());
  if (els.navDeleteConfirmClose) els.navDeleteConfirmClose.addEventListener('click', () => closeNavDeleteConfirm(false));
  if (els.navDeleteCancelBtn) els.navDeleteCancelBtn.addEventListener('click', () => closeNavDeleteConfirm(false));
  if (els.navDeleteConfirmBackdrop) els.navDeleteConfirmBackdrop.addEventListener('click', () => closeNavDeleteConfirm(false));
  if (els.navDeleteConfirmBtn) els.navDeleteConfirmBtn.addEventListener('click', () => closeNavDeleteConfirm(true));
  document.addEventListener('click', onDocumentClickExitEdit);
  // 捕获阶段拦截：编辑模式下点击磁贴打开编辑弹窗，点击红色 ❌ 直接删除
  els.siteGrid.addEventListener('click', onGridClick, true);
}

function bindBackupEvents() {
  els.saveNowBtn.addEventListener('click', handleSaveNow);
  els.exportBtn.addEventListener('click', () => handleExportBackup(null));
  els.intervalSelect.addEventListener('change', handleIntervalChange);
  els.importBtn.addEventListener('click', () => {
    if (backupLocked) return;
    els.importFile.value = '';
    els.importFile.click();
  });
  els.importFile.addEventListener('change', () => {
    const file = els.importFile.files && els.importFile.files[0];
    if (file) handleImportFile(file);
  });
  els.importConfirmClose.addEventListener('click', () => closeImportConfirm());
  els.importCancelBtn.addEventListener('click', () => closeImportConfirm());
  els.importConfirmBackdrop.addEventListener('click', () => closeImportConfirm());
  els.importConfirmBtn.addEventListener('click', handleImportConfirm);
  if (els.exportFormat) {
    els.exportFormat.addEventListener('change', () => {
      const label = els.exportFormat.value === 'json' ? 'JSON' : 'HTML（默认）';
      toast(`导出格式已切换为 ${label}`);
    });
  }

  if (globalThis.chrome && chrome.storage && chrome.storage.onChanged) {
    chrome.storage.onChanged.addListener((changes, areaName) => {
      if (areaName !== 'local') return;
      if (changes.bookmarkBackups || changes.backupMeta || changes.backupDirty || changes.backupSettings) {
        scheduleBackupRefresh();
      }
    });
  }
}

async function handleStartupToggle() {
  const desired = els.startupToggle.checked;
  els.startupToggle.disabled = true;
  try {
    const response = await sendBackgroundMessage({ type: 'SET_STARTUP_OPEN', openOnStartup: desired });
    applyBackupState(response);
    toast(desired ? '已开启：浏览器启动时自动打开 iNewTab 主页' : '已关闭：浏览器启动时不再自动打开本页');
  } catch (error) {
    els.startupToggle.checked = !desired;
    toast(`设置失败：${error.message}`, true);
  } finally {
    els.startupToggle.disabled = false;
    if (backupState && backupState.general) els.startupToggle.checked = backupState.general.openOnStartup !== false;
  }
}

async function openChromeSettings(url) {
  try {
    if (globalThis.chrome && chrome.tabs && typeof chrome.tabs.create === 'function') {
      await chrome.tabs.create({ url });
      return;
    }
  } catch (_) {
    /* 回退到提示 */
  }
  toast(`请手动在地址栏打开 ${url}`, true);
}

function bindAppearanceEvents() {
  els.wallpaperFile.addEventListener('change', () => {
    const file = els.wallpaperFile.files && els.wallpaperFile.files[0];
    if (file) handleWallpaperUpload(file);
  });
  if (els.uploadWallBtn) {
    els.uploadWallBtn.addEventListener('click', () => {
      els.wallpaperFile.value = '';
      els.wallpaperFile.click();
    });
  }
  // 「更换」：本地壁纸 → 重新选择本地图片；链接壁纸 → 聚焦并选中链接输入框
  if (els.replaceWallBtn) {
    els.replaceWallBtn.addEventListener('click', () => {
      const custom = ui.customWallpaper || '';
      if (isWallpaperUrl(custom)) {
        if (els.wallpaperUrlInput) {
          els.wallpaperUrlInput.focus({ preventScroll: true });
          els.wallpaperUrlInput.select();
        }
        return;
      }
      els.wallpaperFile.value = '';
      els.wallpaperFile.click();
    });
  }
  if (els.removeWallBtn) els.removeWallBtn.addEventListener('click', removeCustomWallpaper);
  if (els.customWallBackdrop) els.customWallBackdrop.addEventListener('click', () => closeCustomWallModal());
  if (els.customWallClose) els.customWallClose.addEventListener('click', () => closeCustomWallModal());
  if (els.searchButtonIconInput) {
    const commitSearchButtonIcon = (showToast) => {
      const parsed = parseSearchButtonIcon(els.searchButtonIconInput.value);
      if (!parsed.ok) {
        els.searchButtonIconInput.classList.add('is-invalid');
        els.searchButtonIconInput.setAttribute('aria-invalid', 'true');
        if (els.searchButtonIconHint) {
          els.searchButtonIconHint.hidden = false;
          els.searchButtonIconHint.textContent = '图标仅支持 SVG 格式：请粘贴完整的 <svg>…</svg> 代码（当前内容无效，未保存）';
        }
        return;
      }
      els.searchButtonIconInput.classList.remove('is-invalid');
      els.searchButtonIconInput.removeAttribute('aria-invalid');
      if (els.searchButtonIconHint) {
        els.searchButtonIconHint.hidden = true;
        els.searchButtonIconHint.textContent = '';
      }
      const next = parsed.svg;
      if (ui.searchButtonIcon === next) return;
      ui.searchButtonIcon = next;
      renderSearchSubmitIcon();
      persistUiNow();
      if (showToast) toast(next ? '已更新搜索按钮图标' : '已恢复默认搜索图标');
    };
    els.searchButtonIconInput.addEventListener('input', () => {
      window.clearTimeout(searchIconCommitTimer);
      searchIconCommitTimer = window.setTimeout(() => {
        const parsed = parseSearchButtonIcon(els.searchButtonIconInput.value);
        commitSearchButtonIcon(Boolean(parsed.ok && !parsed.svg));
      }, 260);
    });
    els.searchButtonIconInput.addEventListener('blur', () => {
      window.clearTimeout(searchIconCommitTimer);
      commitSearchButtonIcon(true);
    });
  }
  if (els.searchOpenModeSelect) {
    els.searchOpenModeSelect.addEventListener('change', () => {
      const mode = els.searchOpenModeSelect.value === 'current' ? 'current' : 'newtab';
      if (ui.searchOpenMode === mode) return;
      ui.searchOpenMode = mode;
      persistUiNow();
      syncSearchOpenMode();
      toast(mode === 'current' ? '搜索结果将在当前页面打开' : '搜索结果将在新标签页打开');
    });
  }
  if (els.searchAutoCollapseToggle) {
    els.searchAutoCollapseToggle.addEventListener('change', () => {
      ui.searchAutoCollapse = els.searchAutoCollapseToggle.checked;
      persistUiNow();
      syncSearchAutoCollapseToggle();
      noteSearchActivity();
      toast(
        ui.searchAutoCollapse
          ? `已开启搜索框自动折叠（空且闲置 ${autoCollapseSeconds()} 秒后折叠）`
          : '已关闭搜索框自动折叠'
      );
    });
  }
  if (els.searchAutoCollapseSecondsInput) {
    const commitAutoCollapseSeconds = () => {
      const parsed = Number(els.searchAutoCollapseSecondsInput.value);
      const next = Number.isFinite(parsed) && String(els.searchAutoCollapseSecondsInput.value).trim() !== ''
        ? clamp(Math.round(parsed), SEARCH_AUTO_COLLAPSE_MIN_SECONDS, SEARCH_AUTO_COLLAPSE_MAX_SECONDS)
        : autoCollapseSeconds();
      els.searchAutoCollapseSecondsInput.value = String(next);
      els.searchAutoCollapseSecondsInput.classList.remove('is-invalid');
      els.searchAutoCollapseSecondsInput.removeAttribute('aria-invalid');
      if (ui.searchAutoCollapseSeconds === next) return;
      ui.searchAutoCollapseSeconds = next;
      persistUiNow();
      noteSearchActivity();
      toast(`自动折叠闲置时间已设为 ${next} 秒`);
    };
    els.searchAutoCollapseSecondsInput.addEventListener('change', commitAutoCollapseSeconds);
    els.searchAutoCollapseSecondsInput.addEventListener('blur', commitAutoCollapseSeconds);
    els.searchAutoCollapseSecondsInput.addEventListener('keydown', (event) => {
      if (event.key === 'Enter') {
        event.preventDefault();
        commitAutoCollapseSeconds();
        els.searchAutoCollapseSecondsInput.blur();
      }
    });
  }
  if (els.searchButtonHideSelect) {
    els.searchButtonHideSelect.addEventListener('change', () => {
      const raw = els.searchButtonHideSelect.value;
      if (raw === 'off') {
        ui.searchButtonHide = false;
        persistUiNow();
        syncSearchButtonHideToggle();
        if (searchCollapsed) searchCollapsedAt = Date.now();
        toast('已关闭搜索按钮隐藏');
        return;
      }
      const seconds = normalizeSearchButtonHideSeconds(raw);
      ui.searchButtonHide = true;
      ui.searchButtonHideSeconds = seconds;
      persistUiNow();
      syncSearchButtonHideToggle();
      if (searchCollapsed) searchCollapsedAt = Date.now();
      toast(`搜索按钮将在搜索框折叠 ${seconds} 秒后自动隐藏`);
    });
  }
  if (els.searchHideEffectSelect) {
    els.searchHideEffectSelect.addEventListener('change', () => {
      const next = normalizeSearchHideEffect(els.searchHideEffectSelect.value);
      if (ui.searchHideEffect === next) return;
      ui.searchHideEffect = next;
      persistUiNow();
      syncSearchHideEffect();
      toast(
        next === 'off'
          ? '已关闭搜索按钮关闭特效'
          : `搜索按钮关闭特效已设为「${next === 'ascend' ? '飞升' : '黑洞'}」`
      );
    });
  }
  if (els.compressWallpaperToggle) {
    els.compressWallpaperToggle.addEventListener('change', () => {
      ui.compressWallpaper = els.compressWallpaperToggle.checked;
      persistUiNow();
      updateCustomWallRow();
      toast(ui.compressWallpaper ? '已开启压缩背景图片' : '已关闭压缩背景图片（按原图保存）');
    });
  }
  if (els.bingGalleryBackdrop) els.bingGalleryBackdrop.addEventListener('click', () => closeBingGalleryModal());
  if (els.bingGalleryClose) els.bingGalleryClose.addEventListener('click', () => closeBingGalleryModal());
  if (els.bingGalleryRetryBtn) {
    els.bingGalleryRetryBtn.addEventListener('click', () => void loadBingGalleryModal({ force: true, notify: true }));
  }
  if (els.bingGalleryRefreshBtn) {
    els.bingGalleryRefreshBtn.addEventListener('click', () => void loadBingGalleryModal({ force: true, notify: true }));
  }
  if (els.wallpaperUrlInput) {
    els.wallpaperUrlInput.addEventListener('input', () => {
      els.wallpaperUrlInput.classList.remove('is-invalid');
      els.wallpaperUrlInput.removeAttribute('aria-invalid');
    });
    els.wallpaperUrlInput.addEventListener('keydown', (event) => {
      if (event.key !== 'Enter') return;
      event.preventDefault();
      void handleWallpaperUrlApply();
    });
  }
  if (els.wallpaperUrlApplyBtn) {
    els.wallpaperUrlApplyBtn.addEventListener('click', () => {
      void handleWallpaperUrlApply();
    });
  }
  if (els.wallpaperToggleBtn) {
    els.wallpaperToggleBtn.addEventListener('click', () => {
      wallpapersExpanded = !wallpapersExpanded;
      renderWallpaperGrid();
    });
  }

  const bindFocusInput = (input, kind) => {
    if (!input) return;
    input.addEventListener('input', () => setBackgroundFocusValue(kind, input.value));
    input.addEventListener('change', () => setBackgroundFocusValue(kind, input.value, { commit: true }));
    input.addEventListener('blur', () => setBackgroundFocusValue(kind, input.value, { commit: true }));
  };
  bindFocusInput(els.overlayInput, 'overlay');
  bindFocusInput(els.focusOverlayInput, 'focusOverlay');
  bindFocusInput(els.focusBlurInput, 'focusBlur');

  // 搜索引擎：添加 / 修改弹窗
  if (els.engineAddBtn) els.engineAddBtn.addEventListener('click', () => openEngineEditor(''));
  if (els.engineEditClose) els.engineEditClose.addEventListener('click', () => closeEngineEditor());
  if (els.engineEditCancel) els.engineEditCancel.addEventListener('click', () => closeEngineEditor());
  if (els.engineEditBackdrop) els.engineEditBackdrop.addEventListener('click', () => closeEngineEditor());
  if (els.engineEditForm) els.engineEditForm.addEventListener('submit', handleEngineEditorSubmit);
  [els.engineEditName, els.engineEditUrl, els.engineEditIcon].forEach((input) => {
    if (!input) return;
    input.addEventListener('input', () => {
      updateEngineEditPreview();
      if (els.engineEditError && els.engineEditError.textContent) els.engineEditError.textContent = '';
    });
  });

  // 搜索引擎列表：点击整行修改（行内处理），拖动左侧手柄排序并同步首页切换列表
  if (els.engineManageList) {
    els.engineManageList.addEventListener('pointerdown', onEngineDragPointerDown);
    els.engineManageList.addEventListener(
      'click',
      (event) => {
        if (!engineDragSuppressClick) return;
        engineDragSuppressClick = false;
        event.preventDefault();
        event.stopPropagation();
      },
      true,
    );
  }
  window.addEventListener('pointermove', onEngineDragPointerMove, { passive: false });
  window.addEventListener('pointerup', onEngineDragPointerUp);
  window.addEventListener('pointercancel', onEngineDragPointerCancel);
  window.addEventListener('blur', cancelEngineDrag);
  window.addEventListener('resize', cancelEngineDrag);
  document.addEventListener(
    'keydown',
    (event) => {
      if (event.key === 'Escape' && engineDragState) {
        event.preventDefault();
        event.stopPropagation();
        finishEngineDrag(true);
      }
    },
    true,
  );

  if (els.layoutSelect) {
    els.layoutSelect.addEventListener('change', () => {
      const mode = els.layoutSelect.value;
      if (!Object.prototype.hasOwnProperty.call(LAYOUT_MODES, mode) || ui.layout === mode) return;
      ui.layout = mode;
      currentPage = 0;
      renderLayoutOptions();
      buildPager();
      renderGrid(false);
      persistUiNow();
    });
  }

  if (els.navAnimInput) {
    els.navAnimInput.addEventListener('input', () => setNavAnimValue(els.navAnimInput.value));
    els.navAnimInput.addEventListener('change', () => setNavAnimValue(els.navAnimInput.value, { commit: true }));
    els.navAnimInput.addEventListener('blur', () => setNavAnimValue(els.navAnimInput.value, { commit: true }));
  }

  els.resetAppearanceBtn.addEventListener('click', resetAppearance);
  els.startupToggle.addEventListener('change', handleStartupToggle);
  els.openHomeSettingsBtn.addEventListener('click', () => openChromeSettings('chrome://settings/appearance'));
}

/* ----------------------------- 图片处理（Logo / 图标） ----------------------------- */

function readFileAsDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('读取文件失败'));
    reader.readAsDataURL(file);
  });
}

function testImageSource(src, timeout = 6500) {
  return new Promise((resolve, reject) => {
    const image = new Image();
    let settled = false;
    const finish = (ok) => {
      if (settled) return;
      settled = true;
      window.clearTimeout(timer);
      image.onload = null;
      image.onerror = null;
      if (ok) resolve(image);
      else reject(new Error('图片无法加载或格式不受支持'));
    };
    const timer = window.setTimeout(() => finish(false), timeout);
    image.onload = () => finish(true);
    image.onerror = () => finish(false);
    image.src = src;
  });
}

function imageMimeForFile(file) {
  const ext = (String(file.name || '').split('.').pop() || '').toLowerCase();
  const byExt = {
    svg: 'image/svg+xml',
    png: 'image/png',
    ico: 'image/x-icon',
    jpg: 'image/jpeg',
    jpeg: 'image/jpeg',
    webp: 'image/webp',
    gif: 'image/gif',
  };
  if (byExt[ext]) return byExt[ext];
  const type = String(file.type || '').toLowerCase();
  if (type === 'image/vnd.microsoft.icon') return 'image/x-icon';
  if (type && /^image\/(png|jpeg|webp|gif|svg\+xml|x-icon)$/.test(type)) return type;
  return '';
}

async function processImageUpload(file, { maxDim = 256, maxBytes = 1_500_000 } = {}) {
  if (!file) throw new Error('未选择图片文件');
  const mime = imageMimeForFile(file);
  if (!mime) throw new Error('仅支持 SVG、PNG、ICO、JPG、JPEG、WebP、GIF 图片');
  if (file.size > 4 * 1024 * 1024) throw new Error('图片过大，请选择 4MB 以内的图片');

  if (mime === 'image/svg+xml' || mime === 'image/x-icon') {
    if (file.size > 1024 * 1024) throw new Error('SVG / ICO 图片请控制在 1MB 以内');
    const raw = await readFileAsDataUrl(file);
    const dataUrl = raw.replace(/^data:[^;]*;/i, `data:${mime};`);
    if (!IMAGE_DATA_URL_RE.test(dataUrl)) throw new Error('无法识别该图片文件');
    await testImageSource(dataUrl);
    return dataUrl;
  }

  const image = await loadImageFromFile(file);
  const width = image.naturalWidth || image.width;
  const height = image.naturalHeight || image.height;
  if (!width || !height) throw new Error('图片尺寸无效');
  const scale = Math.min(1, maxDim / Math.max(width, height));
  const targetWidth = Math.max(1, Math.round(width * scale));
  const targetHeight = Math.max(1, Math.round(height * scale));
  const canvas = document.createElement('canvas');
  canvas.width = targetWidth;
  canvas.height = targetHeight;
  const context = canvas.getContext('2d');
  if (!context) throw new Error('浏览器不支持图片处理');
  context.imageSmoothingEnabled = true;
  context.imageSmoothingQuality = 'high';
  context.drawImage(image, 0, 0, targetWidth, targetHeight);

  const jpeg = mime === 'image/jpeg';
  let dataUrl = canvas.toDataURL(jpeg ? 'image/jpeg' : 'image/png', 0.9);
  if (dataUrl.length > maxBytes) {
    dataUrl = canvas.toDataURL(jpeg ? 'image/jpeg' : 'image/webp', 0.8);
  }
  if (!IMAGE_DATA_URL_RE.test(dataUrl)) throw new Error('图片压缩失败');
  return dataUrl;
}

async function handleLogoFile(file) {
  if (!file) return;
  try {
    const dataUrl = await processImageUpload(file, { maxDim: 256, maxBytes: 1_200_000 });
    ui.customLogo = dataUrl;
    applyLogo();
    renderLogoUi();
    await persistUiNow();
    toast('网站 Logo 已更新');
  } catch (error) {
    toast(`Logo 处理失败：${error.message || '请更换图片重试'}`, true);
  } finally {
    els.logoFile.value = '';
  }
}

async function handleLogoUrlApply() {
  const raw = els.logoUrlInput.value.trim();
  if (!raw) {
    toast('请填写图片地址', true);
    els.logoUrlInput.focus();
    return;
  }
  const value = normalizeImageUrl(raw);
  if (!value || !(/^https?:\/\//i.test(value) || IMAGE_DATA_URL_RE.test(value))) {
    toast('仅支持 https:// 图片地址或 data:image 图片数据', true);
    return;
  }
  els.logoUrlApplyBtn.disabled = true;
  try {
    await testImageSource(value);
    ui.customLogo = value;
    applyLogo();
    renderLogoUi();
    await persistUiNow();
    toast('Logo 图片地址已应用');
  } catch (error) {
    toast('Logo 图片加载失败，请检查地址或格式', true);
  } finally {
    els.logoUrlApplyBtn.disabled = false;
  }
}

/* --------------------------- 导航编辑：数据变更与弹窗 --------------------------- */

let editorReturnFocus = null;

function resolveIconSrc(icon) {
  if (!icon) return '';
  if (/^(data:|https?:)/i.test(icon)) return icon;
  return assetUrl(icon);
}

function findLinkById(id) {
  for (let categoryIndex = 0; categoryIndex < categoryList.length; categoryIndex += 1) {
    const category = categoryList[categoryIndex];
    const link = category.links.find((item) => item.id === id);
    if (link) {
      const homeIndex = navCategories.findIndex((item) => item.id === category.id);
      return { link, category, categoryIndex, homeIndex };
    }
  }
  return null;
}

function getDefaultLinkInfo(id) {
  for (const category of NAV_CATEGORIES) {
    const link = category.links.find((item) => item.id === id);
    if (link) return { link, categoryId: category.id };
  }
  return null;
}

function getCustomLink(id) {
  return navStore.custom.find((item) => item.id === id) || null;
}

function hasCategoryCustomizations() {
  const store = navStore.categories || defaultCategoryStore();
  return Boolean(store.removed.length || store.custom.length || Object.keys(store.overrides).length);
}

function hasNavCustomizations() {
  return Boolean(
    navStore.removed.length ||
    navStore.custom.length ||
    Object.keys(navStore.overrides).length ||
    Object.keys(navStore.order || {}).length ||
    hasCategoryCustomizations(),
  );
}

function fillCategorySelect(select, selectedId, { includeAll = false } = {}) {
  const frag = document.createDocumentFragment();
  if (includeAll) {
    const all = document.createElement('option');
    all.value = 'all';
    all.textContent = '全部分类';
    frag.appendChild(all);
  }
  categoryList.forEach((category) => {
    const option = document.createElement('option');
    option.value = category.id;
    const baseLabel = includeAll
      ? `${category.name}（${category.links.length}）`
      : `${category.parentName ? `${category.parentName} / ` : ''}${category.name}`;
    option.textContent = category.enabled ? baseLabel : `${baseLabel}（已禁用）`;
    frag.appendChild(option);
  });
  select.replaceChildren(frag);
  const valid = Array.from(select.options).some((option) => option.value === selectedId);
  select.value = valid ? selectedId : select.options[0] ? select.options[0].value : '';
}

function afterNavMutation({ categoryId } = {}) {
  rebuildNavCategories();
  const wantedId = categoryId || (navCategories[currentCategory] ? navCategories[currentCategory].id : '');
  let targetIndex = wantedId ? navCategories.findIndex((category) => category.id === wantedId) : currentCategory;
  if (targetIndex < 0) targetIndex = 0;
  currentCategory = targetIndex;
  buildCategoryTabs();
  if (navCategories.length) {
    selectCategory(targetIndex, { force: true, skipGuard: true });
  } else {
    renderEmptyHomeCategories();
  }
  // 首页上的新增 / 编辑 / 删除 / 排序后自动展开磁贴面板；设置中心内的修改等关闭抽屉后再由用户点击分类
  if (!drawerOpen && navCategories.length) revealNavBody();
  if (editMode) {
    els.body.classList.add('is-editing');
    els.editBanner.hidden = false;
  }
  if (drawerOpen && !isSettingsLocked()) {
    if (activeDrawerTab === 'nav') renderNavAdminPanel();
    else if (activeDrawerTab === 'categories') renderCategoriesPanel();
  }
}

/** 将可见项的新顺序映射回分类完整顺序（页内 / 筛选结果之外的站点位置保持不变）。 */
function buildReorderedCategoryIds(categoryId, oldVisibleIds, newVisibleIds) {
  const category = categoryList.find((item) => item.id === categoryId);
  if (!category) return null;
  const full = category.links.map((link) => link.id);
  const slots = [];
  oldVisibleIds.forEach((id) => {
    const index = full.indexOf(id);
    if (index >= 0) slots.push(index);
  });
  slots.sort((a, b) => a - b);
  if (slots.length !== newVisibleIds.length || !slots.length) return null;
  const next = full.slice();
  slots.forEach((slot, index) => {
    next[slot] = newVisibleIds[index];
  });
  return next;
}

/** 保存分类内站点新顺序并刷新首页与设置中心列表。 */
async function commitCategoryOrder(categoryId, orderedIds) {
  if (!categoryId || !Array.isArray(orderedIds) || !orderedIds.length) return false;
  if (!navStore.order || typeof navStore.order !== 'object') navStore.order = {};
  navStore.order[categoryId] = orderedIds.slice();
  const saved = await persistNavStore();
  if (!saved) {
    afterNavMutation({ categoryId });
    return false;
  }
  afterNavMutation({ categoryId });
  return true;
}

const NAV_DELETE_CONFIRM_KEY = 'inewtab.navDeleteConfirmAt.v1';
const NAV_DELETE_CONFIRM_WINDOW_MS = 5 * 60 * 1000;

function readNavDeleteConfirmAt() {
  try {
    const raw = localStorage.getItem(NAV_DELETE_CONFIRM_KEY);
    const num = raw ? Number(raw) : 0;
    return Number.isFinite(num) && num > 0 ? num : 0;
  } catch (_) {
    return navDeleteConfirmFallbackAt;
  }
}

function writeNavDeleteConfirmAt(timestamp = Date.now()) {
  navDeleteConfirmFallbackAt = timestamp;
  try {
    localStorage.setItem(NAV_DELETE_CONFIRM_KEY, String(timestamp));
  } catch (_) {
    /* 本地存储不可用时本次页面会话内仍按内存时间生效 */
  }
}

/** 是否处于上次确认删除后的 5 分钟免确认窗口内。 */
function hasRecentNavDeleteConfirm(now = Date.now()) {
  const confirmedAt = readNavDeleteConfirmAt();
  return confirmedAt > 0 && now >= confirmedAt && now - confirmedAt < NAV_DELETE_CONFIRM_WINDOW_MS;
}

function openNavDeleteConfirm(link) {
  if (navDeleteConfirmOpen) return Promise.resolve(false);
  if (!els.navDeleteConfirm || !els.navDeleteConfirmBackdrop) return Promise.resolve(true);
  return new Promise((resolve) => {
    navDeleteConfirmOpen = true;
    pendingNavDelete = {
      id: link.id,
      name: link.name,
      resolve,
      returnFocus: document.activeElement instanceof HTMLElement ? document.activeElement : null,
    };
    if (els.navDeleteConfirmText) {
      els.navDeleteConfirmText.textContent = `确定要删除网站「${link.name}」吗？`;
    }
    els.navDeleteConfirmBackdrop.hidden = false;
    els.navDeleteConfirm.hidden = false;
    document.body.classList.add('editor-open');
    window.setTimeout(() => {
      if (navDeleteConfirmOpen && els.navDeleteCancelBtn) els.navDeleteCancelBtn.focus({ preventScroll: true });
    }, 40);
  });
}

function closeNavDeleteConfirm(confirmed = false, { restoreFocus = true } = {}) {
  if (!navDeleteConfirmOpen) return;
  navDeleteConfirmOpen = false;
  const pending = pendingNavDelete;
  pendingNavDelete = null;
  if (els.navDeleteConfirm) els.navDeleteConfirm.hidden = true;
  if (els.navDeleteConfirmBackdrop) els.navDeleteConfirmBackdrop.hidden = true;
  if (!isLinkEditorOpen() && !isImportConfirmOpen()) document.body.classList.remove('editor-open');
  const target = pending ? pending.returnFocus : null;
  if (restoreFocus && target && document.contains(target) && typeof target.focus === 'function') {
    target.focus({ preventScroll: true });
  }
  if (pending && typeof pending.resolve === 'function') pending.resolve(!!confirmed);
}

async function deleteLinkById(id, { skipConfirm = false } = {}) {
  const found = findLinkById(id);
  if (!found) return;
  let confirmedNow = false;
  // 仅首页编辑模式需要确认；确认删除后 5 分钟内再次删除直接执行
  if (!skipConfirm && editMode && !hasRecentNavDeleteConfirm()) {
    const confirmed = await openNavDeleteConfirm(found.link);
    if (!confirmed) return;
    if (!findLinkById(id)) return;
    confirmedNow = true;
  }
  const customIndex = navStore.custom.findIndex((item) => item.id === id);
  if (customIndex >= 0) {
    navStore.custom.splice(customIndex, 1);
  } else {
    if (!navStore.removed.includes(id)) navStore.removed.push(id);
    // 同时删除该站点保存过的自定义图标、名称等覆盖数据
    delete navStore.overrides[id];
  }
  const saved = await persistNavStore();
  if (!saved) return;
  if (confirmedNow) writeNavDeleteConfirmAt();
  closeContextMenu();
  afterNavMutation({ categoryId: found.category.id });
  toast(`已删除「${found.link.name}」`);
}

/* ----------------------------- 站点编辑 / 添加弹窗 ----------------------------- */

function isLinkEditorOpen() {
  return !els.linkEditor.hidden;
}

const EDITOR_ICON_URL_PLACEHOLDER = '图标地址（https://…）或粘贴 SVG 代码';
const EDITOR_ICON_LOCAL_PLACEHOLDER = '当前为本地图标，可上传新图标、填入 https:// 地址或粘贴 SVG 代码替换';

/** 把 data:image/svg+xml 图标解码回 SVG 代码，避免在图标地址输入框中展示 base64 长串。 */
function svgDataUrlToCode(dataUrl) {
  const value = String(dataUrl || '').trim();
  const match = /^data:image\/svg\+xml((?:;[^,]*)?),(.*)$/is.exec(value);
  if (!match) return '';
  let text = '';
  try {
    if (/;base64/i.test(match[1])) {
      const binary = atob(match[2].replace(/\s+/g, ''));
      const bytes = new Uint8Array(binary.length);
      for (let i = 0; i < binary.length; i += 1) bytes[i] = binary.charCodeAt(i);
      text = new TextDecoder('utf-8').decode(bytes);
    } else {
      text = decodeURIComponent(match[2]);
    }
  } catch (_) {
    return '';
  }
  return /<svg[\s>]/i.test(text) ? text.replace(/\s*\r?\n\s*/g, ' ').trim() : '';
}

/** 图标地址输入框的展示值：远程地址原样回显；本地 SVG 图标回显 SVG 代码；本地位图不回显 data: 长串。 */
function editorIconSourceText(icon) {
  const value = String(icon || '').trim();
  if (!value) return '';
  if (/^https?:\/\//i.test(value)) return value;
  if (/^data:image\/svg\+xml/i.test(value)) return svgDataUrlToCode(value);
  return '';
}

/** 本地图标不回显 base64 时，用占位文案说明当前仍在使用本地图标。 */
function syncEditorIconSourcePlaceholder() {
  if (!els.linkIconUrlInput) return;
  const isLocalDataIcon = /^data:image\//i.test(editorIcon) && !editorIconSourceText(editorIcon);
  els.linkIconUrlInput.placeholder = isLocalDataIcon ? EDITOR_ICON_LOCAL_PLACEHOLDER : EDITOR_ICON_URL_PLACEHOLDER;
}

function refreshEditorIconPreview() {
  // 没有图标时同样展示默认地球图片
  const src = resolveIconSrc(editorIcon) || assetUrl(DEFAULT_SITE_ICON);
  els.linkIconPreview.src = src;
  els.linkIconPreview.hidden = false;
  els.linkIconFallback.hidden = true;
}

function setEditorIcon(icon) {
  editorIcon = typeof icon === 'string' ? icon : '';
  refreshEditorIconPreview();
  syncEditorIconSourcePlaceholder();
}

function updateEditorIconResetButton() {
  const isBuiltinEdit = Boolean(editorLinkId && getDefaultLinkInfo(editorLinkId));
  const canReset = isBuiltinEdit ? Boolean(editorDefaultIcon) : Boolean(editorIcon);
  els.linkIconResetBtn.hidden = !canReset;
  els.linkIconResetBtn.textContent = isBuiltinEdit ? '恢复默认图标' : '清除图标';
}

/* --------------------------- 自动抓取站点图标 / 名称 / 描述 --------------------------- */

function resetEditorAutoFetchButton() {
  if (!els.linkAutoFetchBtn) return;
  els.linkAutoFetchBtn.disabled = false;
  els.linkAutoFetchBtn.classList.remove('is-loading');
  if (els.linkAutoFetchLabel) els.linkAutoFetchLabel.textContent = '自动抓取';
}

/** 中止正在进行的自动抓取（关闭弹窗、重新打开编辑器或再次点击抓取时调用）。 */
function cancelEditorAutoFetch() {
  editorFetchSeq += 1;
  if (editorFetchAbort) {
    try {
      editorFetchAbort.abort();
    } catch (_) {
      /* 忽略中止异常 */
    }
    editorFetchAbort = null;
  }
}

function cleanFetchedText(value, maxLength) {
  return String(value || '').replace(/\s+/g, ' ').trim().slice(0, maxLength);
}

/** 解析页面 HTML：标题 / 站点名、描述、候选图标地址（<link rel="icon">、apple-touch-icon、/favicon.ico）。 */
function parseSiteMetadata(html, finalUrl) {
  const doc = new DOMParser().parseFromString(String(html || ''), 'text/html');
  const meta = {};
  doc.querySelectorAll('meta').forEach((node) => {
    const key = String(node.getAttribute('property') || node.getAttribute('name') || '').trim().toLowerCase();
    const content = cleanFetchedText(node.getAttribute('content') || '', 200);
    if (key && content && !meta[key]) meta[key] = content;
  });
  let name = meta['og:site_name'] || meta['application-name'] || cleanFetchedText(doc.title || '', 300);
  if (!name) {
    try {
      name = new URL(finalUrl).hostname.replace(/^www\./i, '');
    } catch (_) {
      name = '';
    }
  }
  const description = meta['description'] || meta['og:description'] || meta['twitter:description'] || '';
  const linkIcons = [];
  doc.querySelectorAll('link[rel]').forEach((link) => {
    const rel = String(link.getAttribute('rel') || '').toLowerCase();
    if (!/icon/.test(rel)) return;
    const href = String(link.getAttribute('href') || '').trim();
    if (!href) return;
    try {
      const resolved = new URL(href, finalUrl).href;
      if (/^(https?:|data:image\/)/i.test(resolved)) linkIcons.push(resolved);
    } catch (_) {
      /* 忽略无效图标地址 */
    }
  });
  // 普通 icon 优先，其次 apple-touch-icon，最后补默认 /favicon.ico
  const standardIcons = linkIcons.filter((href) => !/apple-touch-icon/i.test(href));
  const touchIcons = linkIcons.filter((href) => /apple-touch-icon/i.test(href));
  const candidates = Array.from(new Set([...standardIcons, ...touchIcons]));
  try {
    candidates.push(new URL('/favicon.ico', finalUrl).href);
  } catch (_) {
    /* 忽略 */
  }
  return {
    name: cleanFetchedText(name, 30),
    description: cleanFetchedText(description, 80),
    iconCandidates: candidates.slice(0, 4),
  };
}

/** 下载图标并转为可保存的 data:image URL（复用上传图标的压缩 / 校验逻辑）。 */
async function fetchIconAsDataUrl(iconUrl, signal) {
  const href = String(iconUrl || '').trim();
  if (!href) return '';
  if (IMAGE_DATA_URL_RE.test(href)) {
    await testImageSource(href, 4000);
    return href;
  }
  if (!/^https?:\/\//i.test(href)) return '';
  const response = await fetch(href, { signal, credentials: 'omit', redirect: 'follow', referrerPolicy: 'no-referrer' });
  if (!response.ok) throw new Error(`图标请求失败（${response.status}）`);
  const blob = await response.blob();
  if (!blob || !blob.size) throw new Error('图标为空');
  if (blob.size > 2 * 1024 * 1024) throw new Error('图标文件过大');
  const headerType = String(blob.type || '').toLowerCase();
  let mime = '';
  if (headerType === 'image/x-icon' || headerType === 'image/vnd.microsoft.icon' || headerType === 'image/ico' || headerType === 'image/icon') mime = 'image/x-icon';
  else if (/^image\/(png|jpeg|webp|gif|svg\+xml)$/.test(headerType)) mime = headerType;
  if (!mime) {
    let path = href;
    try {
      path = new URL(href).pathname;
    } catch (_) {
      /* 保持原字符串 */
    }
    const ext = (path.split('/').pop() || '').split('.').pop().toLowerCase();
    const extMap = { svg: 'image/svg+xml', png: 'image/png', ico: 'image/x-icon', jpg: 'image/jpeg', jpeg: 'image/jpeg', webp: 'image/webp', gif: 'image/gif' };
    mime = extMap[ext] || 'image/png';
  }
  const ext = mime === 'image/svg+xml' ? 'svg' : mime === 'image/x-icon' ? 'ico' : mime === 'image/jpeg' ? 'jpg' : mime.split('/')[1] || 'png';
  const file = new File([blob], `favicon.${ext}`, { type: mime });
  return processImageUpload(file, { maxDim: 128, maxBytes: 900_000 });
}

async function handleEditorAutoFetch() {
  if (!els.linkAutoFetchBtn || els.linkAutoFetchBtn.disabled) return;
  const rawUrl = els.linkUrlInput.value.trim();
  if (!rawUrl) {
    toast('请先填写网址，再点击自动抓取', true);
    els.linkUrlInput.focus();
    return;
  }
  const normalized = normalizeUrlInput(rawUrl);
  if (!normalized || !/^https?:\/\//i.test(normalized)) {
    toast('网址格式无效，无法自动抓取', true);
    els.linkUrlInput.focus();
    return;
  }

  cancelEditorAutoFetch();
  const seq = editorFetchSeq;
  const controller = new AbortController();
  editorFetchAbort = controller;
  const timeoutTimer = window.setTimeout(() => {
    try {
      controller.abort();
    } catch (_) {
      /* 忽略中止异常 */
    }
  }, 12000);

  els.linkAutoFetchBtn.disabled = true;
  els.linkAutoFetchBtn.classList.add('is-loading');
  if (els.linkAutoFetchLabel) els.linkAutoFetchLabel.textContent = '抓取中…';

  try {
    let html = '';
    let finalUrl = normalized;
    try {
      const response = await fetch(normalized, {
        signal: controller.signal,
        credentials: 'omit',
        redirect: 'follow',
        cache: 'no-store',
        headers: { Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8' },
      });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const contentType = String(response.headers.get('content-type') || '').toLowerCase();
      if (contentType && !/html|xml|text\/plain/.test(contentType)) throw new Error('不是网页内容');
      finalUrl = response.url || normalized;
      const text = await response.text();
      html = text.length > 600000 ? text.slice(0, 600000) : text;
    } catch (error) {
      // 弹窗关闭或超时：交给外层统一处理；普通网络错误则继续尝试抓取默认 favicon.ico
      if (controller.signal.aborted || seq !== editorFetchSeq) throw error;
    }

    const meta = html ? parseSiteMetadata(html, finalUrl) : { name: '', description: '', iconCandidates: [] };
    if (!meta.iconCandidates.length) {
      try {
        meta.iconCandidates = [new URL('/favicon.ico', normalized).href];
      } catch (_) {
        meta.iconCandidates = [];
      }
    }

    let iconDataUrl = '';
    for (const iconUrl of meta.iconCandidates) {
      try {
        const dataUrl = await fetchIconAsDataUrl(iconUrl, controller.signal);
        if (dataUrl) {
          iconDataUrl = dataUrl;
          break;
        }
      } catch (error) {
        if (controller.signal.aborted || seq !== editorFetchSeq) throw error;
      }
    }
    if (seq !== editorFetchSeq || !isLinkEditorOpen()) return;

    const applied = [];
    const missing = [];
    if (meta.name) {
      els.linkNameInput.value = meta.name;
      applied.push('名称');
    } else {
      missing.push('名称');
    }
    if (meta.description) {
      els.linkDescInput.value = meta.description;
      applied.push('描述');
    } else {
      missing.push('描述');
    }
    if (iconDataUrl) {
      setEditorIcon(iconDataUrl);
      els.linkIconUrlInput.value = '';
      updateEditorIconResetButton();
      applied.push('图标');
    } else {
      missing.push('图标');
    }
    refreshEditorIconPreview();
    if (!applied.length) {
      toast('自动抓取失败，请检查网址或稍后重试', true);
      return;
    }
    toast(
      missing.length
        ? `已抓取${applied.join('、')}，未获取到${missing.join('、')}，保存后生效`
        : '已自动抓取图标、名称和描述，保存后生效',
    );
  } catch (error) {
    if (seq !== editorFetchSeq) return; // 弹窗已关闭或开始新一轮抓取：静默忽略
    if (els.linkEditorError.textContent) els.linkEditorError.textContent = '';
    const aborted = Boolean(error && error.name === 'AbortError');
    toast(aborted ? '自动抓取超时，请检查网址或稍后重试' : '自动抓取失败，请检查网址或稍后重试', true);
  } finally {
    window.clearTimeout(timeoutTimer);
    if (editorFetchAbort === controller) editorFetchAbort = null;
    if (seq === editorFetchSeq) resetEditorAutoFetchButton();
  }
}

/** 为新建站点分配下一个数字 ID（在内置与自定义站点的最大数字 ID 基础上 +1）。 */
function nextNumericLinkId() {
  let max = 0;
  const consider = (value) => {
    const text = typeof value === 'number' ? String(value) : typeof value === 'string' ? value.trim() : '';
    if (!/^\d+$/.test(text)) return;
    const num = Number(text);
    if (Number.isFinite(num) && num > max) max = num;
  };
  NAV_CATEGORIES.forEach((category) => category.links.forEach((link) => consider(link.id)));
  (navStore.custom || []).forEach((item) => consider(item.id));
  Object.keys(navStore.overrides || {}).forEach(consider);
  Object.values(navStore.order || {}).forEach((list) => {
    if (Array.isArray(list)) list.forEach(consider);
  });
  (navStore.removed || []).forEach(consider);
  return String(max + 1);
}

function openLinkEditor(linkId = null, { categoryId } = {}) {
  closeContextMenu();
  closeEngineMenu();
  closeSuggestions();
  const found = linkId ? findLinkById(linkId) : null;
  if (linkId && !found) {
    toast('未找到该站点', true);
    return;
  }
  cancelEditorAutoFetch();
  resetEditorAutoFetchButton();
  editorReturnFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
  editorLinkId = found ? found.link.id : null;
  editorSaving = false;
  els.linkEditorError.textContent = '';
  els.linkEditorForm.reset();
  const fallbackCategoryId = navCategories[currentCategory]
    ? navCategories[currentCategory].id
    : categoryList[0]
      ? categoryList[0].id
      : '';
  fillCategorySelect(els.linkCategorySelect, found ? found.category.id : categoryId || fallbackCategoryId);

  if (found) {
    const defaultInfo = getDefaultLinkInfo(found.link.id);
    editorDefaultIcon = defaultInfo ? defaultInfo.link.icon || '' : '';
    els.linkEditorTitle.textContent = '编辑站点';
    els.linkNameInput.value = found.link.name;
    els.linkDescInput.value = found.link.fullName !== found.link.name ? found.link.fullName : '';
    els.linkUrlInput.value = found.link.url;
    els.linkIconUrlInput.value = editorIconSourceText(found.link.icon || '');
    els.linkDeleteBtn.hidden = false;
    els.linkAutoFetchBtn.hidden = false;
    setEditorIcon(found.link.icon || '');
  } else {
    editorDefaultIcon = '';
    els.linkEditorTitle.textContent = '添加网站';
    els.linkIconUrlInput.value = '';
    els.linkDeleteBtn.hidden = true;
    els.linkAutoFetchBtn.hidden = false;
    setEditorIcon('');
  }
  updateEditorIconResetButton();
  els.linkEditorBackdrop.hidden = false;
  els.linkEditor.hidden = false;
  document.body.classList.add('editor-open');
  window.setTimeout(() => {
    els.linkNameInput.focus();
    els.linkNameInput.select();
  }, 40);
}

function closeLinkEditor() {
  if (isLinkEditorOpen() === false && els.linkEditorBackdrop.hidden) return;
  cancelEditorAutoFetch();
  els.linkEditor.hidden = true;
  els.linkEditorBackdrop.hidden = true;
  document.body.classList.remove('editor-open');
  editorLinkId = null;
  editorSaving = false;
  els.linkEditorError.textContent = '';
  if (editorReturnFocus && document.contains(editorReturnFocus) && typeof editorReturnFocus.focus === 'function') {
    editorReturnFocus.focus({ preventScroll: true });
  }
  editorReturnFocus = null;
}

async function handleSaveLinkEditor(event) {
  event.preventDefault();
  if (editorSaving) return;
  els.linkEditorError.textContent = '';

  const name = els.linkNameInput.value.trim();
  const description = els.linkDescInput.value.trim();
  const rawUrl = els.linkUrlInput.value.trim();
  const categoryId = els.linkCategorySelect.value;

  if (!name) {
    els.linkEditorError.textContent = '请填写站点名称';
    els.linkNameInput.focus();
    return;
  }
  if (name.length > 30) {
    els.linkEditorError.textContent = '站点名称不能超过 30 个字符';
    els.linkNameInput.focus();
    return;
  }
  if (!rawUrl) {
    els.linkEditorError.textContent = '请填写站点网址';
    els.linkUrlInput.focus();
    return;
  }
  const url = normalizeUrlInput(rawUrl);
  if (!url) {
    els.linkEditorError.textContent = '网址格式无效，请输入完整地址，如 https://example.com/';
    els.linkUrlInput.focus();
    return;
  }
  if (!categoryList.some((category) => category.id === categoryId)) {
    els.linkEditorError.textContent = '请选择有效的分类';
    return;
  }

  const fullName = description || name;
  editorSaving = true;
  els.linkSaveBtn.disabled = true;
  try {
    if (editorLinkId) {
      const custom = getCustomLink(editorLinkId);
      if (custom) {
        custom.name = name;
        custom.fullName = fullName;
        custom.url = url;
        custom.icon = editorIcon;
        custom.categoryId = categoryId;
      } else {
        navStore.overrides[editorLinkId] = { name, fullName, url, icon: editorIcon, categoryId };
      }
    } else {
      const id = nextNumericLinkId();
      navStore.custom.push({ id, categoryId, name, fullName, url, icon: editorIcon });
    }
    const saved = await persistNavStore();
    if (!saved) return;
    const wasEditing = Boolean(editorLinkId);
    closeLinkEditor();
    afterNavMutation({ categoryId });
    const targetCategory = categoryList.find((c) => c.id === categoryId);
    toast(wasEditing ? `已保存站点「${name}」` : `已添加站点「${name}」到「${targetCategory ? targetCategory.name : '分类'}」`);
  } finally {
    editorSaving = false;
    els.linkSaveBtn.disabled = false;
  }
}

async function handleEditorDelete() {
  if (!editorLinkId) return;
  const id = editorLinkId;
  closeLinkEditor();
  await deleteLinkById(id);
}

function handleEditorIconFile(file) {
  if (!file) return;
  els.linkEditorError.textContent = '';
  els.linkIconUploadBtn.disabled = true;
  processImageUpload(file, { maxDim: 128, maxBytes: 900_000 })
    .then((dataUrl) => {
      setEditorIcon(dataUrl);
      els.linkIconUrlInput.value = '';
      updateEditorIconResetButton();
      toast('图标已更新，保存后生效');
    })
    .catch((error) => {
      els.linkEditorError.textContent = `图标处理失败：${error.message || '请更换图片重试'}`;
    })
    .finally(() => {
      els.linkIconUploadBtn.disabled = false;
      els.linkIconFile.value = '';
    });
}

async function handleEditorIconUrlApply() {
  els.linkEditorError.textContent = '';
  const raw = els.linkIconUrlInput.value.trim();
  if (!raw) {
    els.linkEditorError.textContent = '请填写图标地址或粘贴 SVG 代码';
    els.linkIconUrlInput.focus();
    return;
  }
  let value = '';
  // 支持直接粘贴 SVG 代码（<svg ...>...</svg>），转换为本地 data:image/svg+xml 保存
  if (/<svg[\s>]/i.test(raw)) {
    try {
      value = svgCodeToDataUrl(raw);
    } catch (error) {
      els.linkEditorError.textContent = `SVG 代码无效：${error.message || '请检查代码是否完整'}`;
      els.linkIconUrlInput.focus();
      return;
    }
  } else {
    value = normalizeImageUrl(raw);
    if (!value || !(/^https?:\/\//i.test(value) || IMAGE_DATA_URL_RE.test(value))) {
      els.linkEditorError.textContent = '仅支持 https:// 图片地址或 SVG 代码';
      return;
    }
  }
  els.linkIconUrlApplyBtn.disabled = true;
  try {
    await testImageSource(value);
    setEditorIcon(value);
    // 粘贴 SVG 代码或 data: 地址后统一回显为可读形式（SVG 代码 / 远程地址），不展示 data:...base64 长串
    els.linkIconUrlInput.value = editorIconSourceText(value);
    updateEditorIconResetButton();
    toast(/^data:image\/svg\+xml/i.test(value) && /<svg[\s>]/i.test(raw) ? 'SVG 图标已应用，保存后生效' : '图标已应用，保存后生效');
  } catch (error) {
    els.linkEditorError.textContent = '图标加载失败，请检查地址或格式';
  } finally {
    els.linkIconUrlApplyBtn.disabled = false;
  }
}

function handleEditorIconReset() {
  const isBuiltinEdit = Boolean(editorLinkId && getDefaultLinkInfo(editorLinkId));
  setEditorIcon(isBuiltinEdit ? editorDefaultIcon : '');
  els.linkIconUrlInput.value = '';
  els.linkEditorError.textContent = '';
  updateEditorIconResetButton();
}

/* ------------------------------- 导航管理后台表格 ------------------------------ */

function buildTinyLinkIcon(link) {
  const span = makeEl('span', 'nav-icon');
  const letter = makeEl('span', 'nav-icon-letter', initialFor(link.name));
  span.appendChild(letter);
  const src = resolveIconSrc(link.icon);
  if (src) {
    const img = document.createElement('img');
    img.alt = '';
    img.width = 26;
    img.height = 26;
    img.hidden = true;
    img.addEventListener('load', () => {
      img.hidden = false;
      letter.hidden = true;
    }, { once: true });
    img.addEventListener('error', () => {
      img.remove();
      letter.hidden = false;
    }, { once: true });
    img.src = src;
    span.appendChild(img);
  }
  return span;
}

function renderNavAdminPanel() {
  if (!els.navTableBody) return;
  const categorySig = categoryList.map((category) => `${category.id}:${category.name}:${category.links.length}:${category.enabled ? 1 : 0}`).join('|');
  if (!els.navCategoryFilter.options.length || els.navCategoryFilter.dataset.sig !== categorySig) {
    fillCategorySelect(els.navCategoryFilter, navAdminCategory, { includeAll: true });
    els.navCategoryFilter.dataset.sig = categorySig;
  }
  if (Array.from(els.navCategoryFilter.options).some((option) => option.value === navAdminCategory)) {
    els.navCategoryFilter.value = navAdminCategory;
  } else {
    navAdminCategory = 'all';
    els.navCategoryFilter.value = 'all';
  }
  if (document.activeElement !== els.navSearchInput) els.navSearchInput.value = navAdminQuery;

  const customIdSet = new Set(navStore.custom.map((item) => item.id));
  const allRows = [];
  categoryList.forEach((category, categoryIndex) => {
    category.links.forEach((link, linkIndex) => {
      allRows.push({ link, category, order: categoryIndex * 1000 + linkIndex });
    });
  });

  let filtered = allRows;
  if (navAdminCategory !== 'all') filtered = filtered.filter((row) => row.category.id === navAdminCategory);
  const query = navAdminQuery.trim().toLowerCase();
  if (query) {
    filtered = filtered.filter(({ link, category }) =>
      `${link.name} ${link.fullName} ${link.url} ${category.name} ${link.id}`.toLowerCase().includes(query),
    );
  }

  const total = filtered.length;
  const pages = Math.max(1, Math.ceil(total / NAV_PAGE_SIZE));
  navAdminPage = clamp(navAdminPage, 1, pages);
  const startIndex = (navAdminPage - 1) * NAV_PAGE_SIZE;
  const pageRows = filtered.slice(startIndex, startIndex + NAV_PAGE_SIZE);

  const frag = document.createDocumentFragment();
  if (!pageRows.length) {
    const emptyRow = document.createElement('tr');
    const cell = document.createElement('td');
    cell.colSpan = 9;
    cell.className = 'table-empty';
    cell.textContent = allRows.length ? '没有匹配的站点记录，试试更换关键词或分类' : '还没有站点，点击左上角「添加网站」创建';
    emptyRow.appendChild(cell);
    frag.appendChild(emptyRow);
  } else {
    pageRows.forEach(({ link, category }, index) => {
      const row = document.createElement('tr');
      row.dataset.linkId = link.id;
      row.dataset.categoryId = category.id;

      const sortCell = document.createElement('td');
      sortCell.className = 'cell-sort';
      const dragHandle = makeEl('span', 'nav-drag-handle');
      dragHandle.title = '拖动调整顺序';
      dragHandle.setAttribute('aria-label', `拖动调整 ${link.name} 的顺序`);
      dragHandle.innerHTML =
        '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true" fill="currentColor"><circle cx="9" cy="6" r="1.7"></circle><circle cx="15" cy="6" r="1.7"></circle><circle cx="9" cy="12" r="1.7"></circle><circle cx="15" cy="12" r="1.7"></circle><circle cx="9" cy="18" r="1.7"></circle><circle cx="15" cy="18" r="1.7"></circle></svg>';
      sortCell.appendChild(dragHandle);

      const idCell = makeEl('td', 'cell-id', link.id);
      idCell.title = link.id;

      const iconCell = document.createElement('td');
      iconCell.className = 'cell-icon';
      iconCell.appendChild(buildTinyLinkIcon(link));

      const categoryCell = makeEl('td', 'cell-category', category.name);
      categoryCell.title = category.name;

      const nameWrap = makeEl('div', 'cell-name', link.name);
      if (customIdSet.has(link.id)) nameWrap.appendChild(makeEl('span', 'mini-tag', '新增'));
      const nameCell = makeEl('td', '');
      nameCell.appendChild(nameWrap);
      nameCell.title = link.name;

      const descCell = makeEl('td', 'cell-desc', link.fullName || '—');
      descCell.title = link.fullName || '';

      const urlCell = document.createElement('td');
      urlCell.className = 'cell-url';
      const linkAnchor = makeEl('a', '', link.url);
      linkAnchor.href = link.url;
      linkAnchor.target = '_blank';
      linkAnchor.rel = 'noopener noreferrer';
      linkAnchor.title = link.url;
      urlCell.appendChild(linkAnchor);

      const statusCell = document.createElement('td');
      statusCell.className = 'cell-status';
      const chip = makeEl('span', 'status-chip is-on');
      chip.append(svgIcon('i-check'), makeEl('span', '', '启用'));
      statusCell.appendChild(chip);

      const actionCell = document.createElement('td');
      actionCell.className = 'cell-actions';
      const editBtn = makeEl('button', 'table-action edit', '编辑');
      editBtn.type = 'button';
      editBtn.addEventListener('click', () => openLinkEditor(link.id));
      const deleteBtn = makeEl('button', 'table-action danger', '删除');
      deleteBtn.type = 'button';
      deleteBtn.addEventListener('click', () => deleteLinkById(link.id));
      actionCell.append(editBtn, deleteBtn);

      row.append(sortCell, idCell, iconCell, categoryCell, nameCell, descCell, urlCell, statusCell, actionCell);
      row.style.setProperty('--row-delay', `${Math.min(index, 12) * 18}ms`);
      frag.appendChild(row);
    });
  }
  els.navTableBody.replaceChildren(frag);

  els.navTotalText.textContent = `总共 ${total} 条记录${query || navAdminCategory !== 'all' ? `（全部 ${allRows.length} 条）` : ''}`;
  els.navPageInfo.textContent = `第 ${navAdminPage} / ${pages} 页`;
  els.navPrevPage.disabled = navAdminPage <= 1;
  els.navNextPage.disabled = navAdminPage >= pages;

  const removedCount = navStore.removed.length;
  const customCount = navStore.custom.length;
  const overrideCount = Object.keys(navStore.overrides).length;
  const parts = [];
  if (removedCount) parts.push(`已删除 ${removedCount} 个内置站点`);
  if (customCount) parts.push(`自定义新增 ${customCount} 个`);
  if (overrideCount) parts.push(`已修改 ${overrideCount} 个`);
  els.navDeletedNote.hidden = parts.length === 0;
  els.navDeletedNote.textContent = parts.join(' · ');
}

async function handleNavReset() {
  if (!hasNavCustomizations()) {
    toast('当前已经是默认导航');
    return;
  }
  const confirmed = window.confirm('确定恢复默认导航吗？\n\n将清除所有新增、删除、改名、图标、站点排序以及分类管理的全部调整，恢复内置的 10 个分类 138 个站点。');
  if (!confirmed) return;
  const preserveCategoryId = currentHomeCategoryId();
  navStore = normalizeNavStore(null);
  catSelected.clear();
  const saved = await persistNavStore();
  if (!saved) return;
  afterNavMutation({ categoryId: preserveCategoryId || 'common' });
  renderNavAdminPanel();
  toast('已恢复默认导航');
}

/* ------------------------------- 分类管理 ------------------------------ */

function ensureCategoryStore() {
  if (!navStore.categories || typeof navStore.categories !== 'object') navStore.categories = defaultCategoryStore();
  const store = navStore.categories;
  if (!Array.isArray(store.removed)) store.removed = [];
  if (!store.overrides || typeof store.overrides !== 'object') store.overrides = {};
  if (!Array.isArray(store.custom)) store.custom = [];
  return store;
}

function categoryByIdAny(id) {
  return categoryList.find((category) => category.id === id) || null;
}

function categoryChildren(id) {
  return categoryList.filter((category) => category.parentId === id);
}

function nextCategoryCode() {
  const store = ensureCategoryStore();
  let max = 0;
  NAV_CATEGORIES.forEach((category) => {
    const code = DEFAULT_CATEGORY_META[category.id] ? DEFAULT_CATEGORY_META[category.id].code : 0;
    if (code > max) max = code;
  });
  store.custom.forEach((item) => {
    const code = Number(item.code) || 0;
    if (code > max) max = code;
  });
  return max + 1;
}

function updateCategoryRecord(id, patch) {
  const store = ensureCategoryStore();
  if (DEFAULT_CATEGORY_META[id]) {
    store.overrides[id] = { ...(store.overrides[id] || {}), ...patch };
    return;
  }
  const item = store.custom.find((category) => category.id === id);
  if (item) Object.assign(item, patch);
}

function formatCategoryDate(value) {
  return typeof value === 'string' && value ? value.replace(/-/g, '.') : '—';
}

function categoryVisibleTypeText(category) {
  const parts = [];
  if (category.loginVisible) parts.push('登录可见');
  if (category.viewMode === 'password') parts.push('密码查看');
  return parts.length ? parts.join(' · ') : '-';
}

function currentHomeCategoryId() {
  return navCategories[currentCategory] ? navCategories[currentCategory].id : '';
}

function selectedCategoryIds() {
  return Array.from(catSelected).filter((id) => categoryList.some((category) => category.id === id));
}

function syncCatSelectionUi() {
  if (!els.catTableBody || !els.catCheckAll) return;
  const boxes = Array.from(els.catTableBody.querySelectorAll('.cat-row-check'));
  let checkedOnPage = 0;
  boxes.forEach((box) => {
    const active = catSelected.has(box.dataset.id);
    box.checked = active;
    const row = box.closest('tr');
    if (row) row.classList.toggle('is-selected', active);
    if (active) checkedOnPage += 1;
  });
  els.catCheckAll.checked = boxes.length > 0 && checkedOnPage === boxes.length;
  els.catCheckAll.indeterminate = checkedOnPage > 0 && checkedOnPage < boxes.length;
  if (els.catSelectedNote) {
    els.catSelectedNote.hidden = catSelected.size === 0;
    els.catSelectedNote.textContent = `已选 ${catSelected.size} 个`;
  }
}

function renderCategoriesPanel() {
  if (!els.catTableBody) return;
  for (const id of Array.from(catSelected)) {
    if (!categoryList.some((category) => category.id === id)) catSelected.delete(id);
  }
  if (els.catSearchInput && document.activeElement !== els.catSearchInput) els.catSearchInput.value = catAdminQuery;
  if (els.catStatusFilter) els.catStatusFilter.value = catAdminStatus;
  if (els.catPageSize) els.catPageSize.value = String(catAdminPageSize);

  const query = catAdminQuery.trim().toLowerCase();
  let filtered = categoryList.filter((category) => {
    if (catAdminStatus === 'enabled' && !category.enabled) return false;
    if (catAdminStatus === 'disabled' && category.enabled) return false;
    if (!query) return true;
    const text = `${category.name} ${category.parentName || ''} ${category.id}`.toLowerCase();
    return text.includes(query);
  });

  const total = filtered.length;
  const pages = Math.max(1, Math.ceil(total / catAdminPageSize));
  catAdminPage = clamp(catAdminPage, 1, pages);
  const startIndex = (catAdminPage - 1) * catAdminPageSize;
  const pageRows = filtered.slice(startIndex, startIndex + catAdminPageSize);

  const frag = document.createDocumentFragment();
  if (!pageRows.length) {
    const row = document.createElement('tr');
    const cell = makeEl('td', 'table-empty', categoryList.length ? '没有匹配的分类记录，试试更换关键词或状态筛选' : '还没有分类，点击左上角「创建分类」创建');
    cell.colSpan = 10;
    row.appendChild(cell);
    frag.appendChild(row);
  } else {
    pageRows.forEach((category, index) => {
      const row = document.createElement('tr');
      row.dataset.categoryId = category.id;
      if (catSelected.has(category.id)) row.classList.add('is-selected');

      const checkCell = makeEl('td', 'cat-col-check');
      const checkbox = document.createElement('input');
      checkbox.type = 'checkbox';
      checkbox.className = 'cat-row-check';
      checkbox.dataset.id = category.id;
      checkbox.checked = catSelected.has(category.id);
      checkbox.setAttribute('aria-label', `选择分类「${category.name}」`);
      checkbox.addEventListener('change', () => {
        if (checkbox.checked) catSelected.add(category.id);
        else catSelected.delete(category.id);
        syncCatSelectionUi();
      });
      checkCell.appendChild(checkbox);

      const idCell = makeEl('td', 'cat-cell-id', String(category.code));

      const iconCell = document.createElement('td');
      iconCell.className = 'cat-cell-icon';
      if (category.iconMode === 'font' && category.iconFont) {
        iconCell.appendChild(makeEl('span', 'cat-icon-badge', category.iconFont));
      } else if (category.iconMode === 'image' && category.iconImage) {
        const img = document.createElement('img');
        img.className = 'cat-icon-thumb';
        img.src = category.iconImage;
        img.alt = '';
        img.width = 26;
        img.height = 26;
        iconCell.appendChild(img);
      } else {
        iconCell.appendChild(makeEl('span', 'cat-cell-dash', '-'));
      }

      const visibleCell = makeEl('td', categoryVisibleTypeText(category) === '-' ? 'cat-cell-dash' : 'cat-cell-visible', categoryVisibleTypeText(category));

      const childList = categoryChildren(category.id);
      const childText = childList.length ? childList.map((child) => child.name).join('、') : '-';
      const childCell = makeEl('td', childList.length ? 'cat-cell-child' : 'cat-cell-dash', childText);
      if (childList.length) childCell.title = childList.map((child) => child.name).join('、');

      const nameCell = document.createElement('td');
      const nameWrap = makeEl('div', 'cat-cell-name');
      if (category.parentId) nameWrap.appendChild(makeEl('span', 'cat-child-arrow', '↳'));
      nameWrap.appendChild(document.createTextNode(category.name));
      nameWrap.title = category.parentName ? `${category.parentName} / ${category.name}` : category.name;
      nameCell.appendChild(nameWrap);

      const createdCell = makeEl('td', 'cat-cell-created', formatCategoryDate(category.createdAt));

      const countCell = makeEl('td', 'cat-cell-count', String(category.links.length));

      const statusCell = document.createElement('td');
      const chip = makeEl('span', `status-chip${category.enabled ? ' is-on' : ' is-off'}`);
      chip.append(category.enabled ? svgIcon('i-check') : svgIcon('i-close'), makeEl('span', '', category.enabled ? '启用' : '禁用'));
      statusCell.appendChild(chip);

      const actionCell = makeEl('td', 'cat-action-cell');
      const addChildBtn = makeEl('button', 'table-action cat-add-child', '添加子分类');
      addChildBtn.type = 'button';
      addChildBtn.addEventListener('click', () => {
        if (category.parentId) {
          toast('仅支持两级分类，子分类下不能再添加子分类', true);
          return;
        }
        openCategoryEditor(null, { parentId: category.id });
      });
      const detailBtn = makeEl('button', 'table-action cat-view-detail', '查看详情');
      detailBtn.type = 'button';
      detailBtn.addEventListener('click', () => openCategoryEditor(category.id));
      const removeBtn = makeEl('button', 'table-action danger cat-remove-row', '移除');
      removeBtn.type = 'button';
      removeBtn.addEventListener('click', () => handleCategoryRemove([category.id]));
      actionCell.append(addChildBtn, detailBtn, removeBtn);

      row.append(checkCell, idCell, iconCell, visibleCell, childCell, nameCell, createdCell, countCell, statusCell, actionCell);
      row.style.setProperty('--row-delay', `${Math.min(index, 12) * 18}ms`);
      frag.appendChild(row);
    });
  }
  els.catTableBody.replaceChildren(frag);

  els.catTotalText.textContent = `总共 ${total} 条记录${query || catAdminStatus !== 'all' ? `（全部 ${categoryList.length} 条）` : ''}`;
  const singlePage = pages <= 1;
  els.catPrevPage.hidden = singlePage;
  els.catNextPage.hidden = singlePage;
  els.catPrevPage.disabled = catAdminPage <= 1;
  els.catNextPage.disabled = catAdminPage >= pages;
  const pageFrag = document.createDocumentFragment();
  for (let page = 1; page <= pages; page += 1) {
    const btn = makeEl('button', `cat-page-btn${page === catAdminPage ? ' is-active' : ''}`, String(page));
    btn.type = 'button';
    btn.dataset.page = String(page);
    btn.setAttribute('aria-label', `第 ${page} 页`);
    if (page === catAdminPage) btn.setAttribute('aria-current', 'page');
    btn.addEventListener('click', () => {
      catAdminPage = page;
      renderCategoriesPanel();
    });
    pageFrag.appendChild(btn);
  }
  els.catPageNums.replaceChildren(pageFrag);
  syncCatSelectionUi();
}

/* --------------------------- 编辑 / 创建分类弹窗 --------------------------- */

function setCatSegValue(group, value) {
  if (!group) return;
  Array.from(group.querySelectorAll('.cat-seg-btn')).forEach((button) => {
    const active = button.dataset.value === value;
    button.classList.toggle('is-active', active);
    button.setAttribute('aria-checked', String(active));
  });
}

function syncCategoryEditorConditional() {
  if (els.catIconFontRow) els.catIconFontRow.hidden = catEditorIconMode !== 'font';
  if (els.catIconImageRow) els.catIconImageRow.hidden = catEditorIconMode !== 'image';
  if (els.catViewModeHint) els.catViewModeHint.hidden = catEditorViewMode !== 'password';
}

function setCategoryEditorIconMode(mode) {
  if (!Object.prototype.hasOwnProperty.call(CATEGORY_ICON_MODES, mode)) return;
  catEditorIconMode = mode;
  setCatSegValue(els.catIconModeGroup, mode);
  syncCategoryEditorConditional();
}

function setCategoryEditorViewMode(mode) {
  if (!Object.prototype.hasOwnProperty.call(CATEGORY_VIEW_MODES, mode)) return;
  catEditorViewMode = mode;
  setCatSegValue(els.catViewModeGroup, mode);
  syncCategoryEditorConditional();
}

function openCategoryEditor(categoryId = null, { parentId = '' } = {}) {
  const found = categoryId ? categoryByIdAny(categoryId) : null;
  if (categoryId && !found) {
    toast('未找到该分类', true);
    return;
  }
  catEditorId = found ? found.id : null;
  catEditorSaving = false;
  catEditorReturnFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
  els.catEditorError.textContent = '';
  els.catEditorTitle.textContent = found ? '编辑分类' : '创建分类';

  // 上级分类下拉：仅支持两级，已包含子分类的分类只能为顶级
  const topLevel = categoryList.filter((category) => !category.parentId && category.id !== catEditorId);
  const childCount = found ? categoryChildren(found.id).length : 0;
  const parentFrag = document.createDocumentFragment();
  const topOption = document.createElement('option');
  topOption.value = '';
  topOption.textContent = '顶级分类';
  parentFrag.appendChild(topOption);
  topLevel.forEach((category) => {
    const option = document.createElement('option');
    option.value = category.id;
    option.textContent = category.name;
    parentFrag.appendChild(option);
  });
  els.catParentSelect.replaceChildren(parentFrag);
  els.catParentSelect.disabled = childCount > 0;
  els.catParentSelect.title = childCount > 0 ? '该分类包含子分类，只能作为顶级分类' : '';
  const wantedParent = found ? found.parentId : parentId;
  if (!els.catParentSelect.disabled && topLevel.some((category) => category.id === wantedParent)) {
    els.catParentSelect.value = wantedParent;
  } else {
    els.catParentSelect.value = '';
  }

  els.catNameInput.value = found ? found.name : '';
  els.catIconFontInput.value = found ? found.iconFont || '' : '';
  els.catIconImageInput.value = found ? found.iconImage || '' : '';
  els.catLoginVisibleToggle.checked = found ? found.loginVisible === true : false;
  els.catWeightInput.value = String(found ? found.weight : CATEGORY_DEFAULT_WEIGHT);
  els.catEnabledToggle.checked = found ? found.enabled !== false : true;
  setCategoryEditorIconMode(found ? found.iconMode || 'none' : 'none');
  setCategoryEditorViewMode(found ? found.viewMode || 'direct' : 'direct');

  els.catEditorBackdrop.hidden = false;
  els.catEditor.hidden = false;
  document.body.classList.add('editor-open');
  window.setTimeout(() => {
    els.catNameInput.focus();
    els.catNameInput.select();
  }, 40);
}

function closeCategoryEditor() {
  if (els.catEditor.hidden && els.catEditorBackdrop.hidden) return;
  els.catEditor.hidden = true;
  els.catEditorBackdrop.hidden = true;
  document.body.classList.remove('editor-open');
  els.catEditorError.textContent = '';
  catEditorId = null;
  catEditorSaving = false;
  const target = catEditorReturnFocus;
  catEditorReturnFocus = null;
  if (target && document.contains(target) && typeof target.focus === 'function') target.focus({ preventScroll: true });
}

async function handleSaveCategoryEditor(event) {
  event.preventDefault();
  if (catEditorSaving) return;
  els.catEditorError.textContent = '';

  const name = els.catNameInput.value.trim();
  if (!name) {
    els.catEditorError.textContent = '请填写分类名称';
    els.catNameInput.focus();
    return;
  }
  if (name.length > 20) {
    els.catEditorError.textContent = '分类名称不能超过 20 个字符';
    els.catNameInput.focus();
    return;
  }

  const editing = catEditorId ? categoryByIdAny(catEditorId) : null;
  const childCount = editing ? categoryChildren(editing.id).length : 0;
  const parentId = childCount > 0 || els.catParentSelect.disabled ? '' : els.catParentSelect.value || '';
  if (parentId) {
    const parent = categoryByIdAny(parentId);
    if (!parent || parent.parentId || parent.id === catEditorId) {
      els.catEditorError.textContent = '上级分类无效，请重新选择';
      return;
    }
  }

  const iconMode = catEditorIconMode;
  let iconFont = '';
  let iconImage = '';
  if (iconMode === 'font') {
    iconFont = els.catIconFontInput.value.trim();
    if (!iconFont) {
      els.catEditorError.textContent = '请填写字体图标（1–2 个字符）';
      els.catIconFontInput.focus();
      return;
    }
    if (Array.from(iconFont).length > 2) {
      els.catEditorError.textContent = '字体图标最多 2 个字符';
      els.catIconFontInput.focus();
      return;
    }
  } else if (iconMode === 'image') {
    const rawImage = els.catIconImageInput.value.trim();
    if (!rawImage) {
      els.catEditorError.textContent = '请填写图标图片地址';
      els.catIconImageInput.focus();
      return;
    }
    const normalized = normalizeImageUrl(rawImage);
    if (!normalized) {
      els.catEditorError.textContent = '图标图片地址无效，请填写 https://… 或 data:image/…';
      els.catIconImageInput.focus();
      return;
    }
    iconImage = normalized;
  }

  const weightRaw = els.catWeightInput.value.trim();
  const weightNumber = Number(weightRaw);
  if (weightRaw === '' || !Number.isFinite(weightNumber)) {
    els.catEditorError.textContent = '请填写有效的权重数字';
    els.catWeightInput.focus();
    return;
  }
  const weight = clamp(Math.round(weightNumber), 0, 9999);

  const patch = {
    name,
    parentId,
    iconMode,
    iconFont: iconMode === 'font' ? iconFont : '',
    iconImage: iconMode === 'image' ? iconImage : '',
    loginVisible: els.catLoginVisibleToggle.checked === true,
    viewMode: catEditorViewMode,
    weight,
    enabled: els.catEnabledToggle.checked === true,
  };

  catEditorSaving = true;
  els.catSaveBtn.disabled = true;
  try {
    const store = ensureCategoryStore();
    let savedId = catEditorId;
    if (catEditorId) {
      if (DEFAULT_CATEGORY_META[catEditorId]) {
        store.overrides[catEditorId] = { ...(store.overrides[catEditorId] || {}), ...patch };
      } else {
        const item = store.custom.find((category) => category.id === catEditorId);
        if (!item) {
          els.catEditorError.textContent = '分类已不存在，请刷新后重试';
          return;
        }
        Object.assign(item, patch);
      }
    } else {
      savedId = `cat-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
      store.custom.push({
        id: savedId,
        ...patch,
        code: nextCategoryCode(),
        createdAt: todayIsoDate(),
      });
    }
    const saved = await persistNavStore();
    if (!saved) {
      els.catEditorError.textContent = '保存失败，请重试';
      return;
    }
    const wasEditing = Boolean(catEditorId);
    const preserveCategoryId = currentHomeCategoryId();
    closeCategoryEditor();
    afterNavMutation({ categoryId: preserveCategoryId || savedId });
    toast(wasEditing ? `已保存分类「${name}」` : `已创建分类「${name}」`);
  } finally {
    catEditorSaving = false;
    els.catSaveBtn.disabled = false;
  }
}

function openCategoryUnlock(index, category) {
  catUnlockPending = { index, id: category.id };
  els.catUnlockTitle.textContent = `查看「${category.name}」`;
  els.catUnlockDesc.textContent = '该分类已开启密码查看，请输入访问密码';
  els.catUnlockInput.value = '';
  els.catUnlockError.textContent = '';
  els.catUnlockBackdrop.hidden = false;
  els.catUnlockModal.hidden = false;
  window.setTimeout(() => els.catUnlockInput.focus(), 40);
}

function closeCategoryUnlock({ restoreFocus = true } = {}) {
  if (els.catUnlockModal.hidden && els.catUnlockBackdrop.hidden) return;
  els.catUnlockModal.hidden = true;
  els.catUnlockBackdrop.hidden = true;
  els.catUnlockInput.value = '';
  els.catUnlockError.textContent = '';
  catUnlockPending = null;
  if (restoreFocus && currentCategory >= 0) {
    const tab = categoryTabNodes()[currentCategory];
    if (tab && typeof tab.focus === 'function') tab.focus({ preventScroll: true });
  }
}

async function handleCategoryUnlockSubmit(event) {
  event.preventDefault();
  if (!catUnlockPending) return;
  const password = els.catUnlockInput.value;
  if (!password) {
    els.catUnlockError.textContent = '请输入访问密码';
    els.catUnlockInput.focus();
    return;
  }
  els.catUnlockSubmitBtn.disabled = true;
  try {
    const ok = await verifyPasswordValue(password);
    if (!ok) {
      els.catUnlockError.textContent = '密码错误，请重试';
      els.catUnlockInput.select();
      return;
    }
    const { index, id } = catUnlockPending;
    catUnlockedIds.add(id);
    closeCategoryUnlock({ restoreFocus: false });
    selectCategory(index, { skipGuard: true, reveal: true });
  } finally {
    els.catUnlockSubmitBtn.disabled = false;
  }
}

/* ------------------------- 批量启用 / 禁用 / 移除 / 归类 ------------------------- */

async function handleCategoryBatchEnable(enabled) {
  const ids = selectedCategoryIds();
  if (!ids.length) {
    toast('请先勾选要操作的分类', true);
    return;
  }
  const preserveCategoryId = currentHomeCategoryId();
  ids.forEach((id) => updateCategoryRecord(id, { enabled }));
  const saved = await persistNavStore();
  if (!saved) return;
  afterNavMutation({ categoryId: preserveCategoryId });
  toast(`已${enabled ? '启用' : '禁用'} ${ids.length} 个分类`);
}

async function handleCategoryRemove(ids, { skipConfirm = false } = {}) {
  const direct = Array.from(new Set(ids || [])).map((id) => categoryByIdAny(id)).filter(Boolean);
  if (!direct.length) {
    toast('请先勾选要移除的分类', true);
    return;
  }
  // 移除父分类时一并移除其子分类
  const expanded = new Set(direct.map((category) => category.id));
  direct.forEach((category) => categoryChildren(category.id).forEach((child) => expanded.add(child.id)));
  const total = expanded.size;
  if (!skipConfirm) {
    const ok = window.confirm(
      `确定移除选中的 ${total} 个分类吗？\n\n分类及其中的站点将不再显示在首页（站点数据保留）；若移除的是父分类，其子分类会一并移除。内置分类可通过“恢复默认分类”找回。`,
    );
    if (!ok) return;
  }
  const previousId = currentHomeCategoryId();
  const store = ensureCategoryStore();
  expanded.forEach((id) => {
    if (DEFAULT_CATEGORY_META[id]) {
      if (!store.removed.includes(id)) store.removed.push(id);
      delete store.overrides[id];
    } else {
      const index = store.custom.findIndex((item) => item.id === id);
      if (index >= 0) store.custom.splice(index, 1);
    }
    catSelected.delete(id);
  });
  const saved = await persistNavStore();
  if (!saved) return;
  afterNavMutation({ categoryId: previousId });
  toast(`已移除 ${total} 个分类`);
}

async function handleCategoryReset() {
  if (!hasCategoryCustomizations()) {
    toast('当前已经是默认分类');
    return;
  }
  const ok = window.confirm('确定恢复默认分类吗？\n\n将清除新增、改名、排序、图标与启用/禁用等分类调整，恢复内置 10 个分类；站点与自定义网站数据不受影响。');
  if (!ok) return;
  const preserveCategoryId = currentHomeCategoryId();
  navStore.categories = defaultCategoryStore();
  catSelected.clear();
  const saved = await persistNavStore();
  if (!saved) return;
  afterNavMutation({ categoryId: preserveCategoryId || 'common' });
  toast('已恢复默认分类');
}

function openCategoryMoveModal() {
  const ids = selectedCategoryIds();
  if (!ids.length) {
    toast('请先勾选要归类的分类', true);
    return;
  }
  const sources = ids.map((id) => categoryByIdAny(id)).filter(Boolean);
  const linkCount = sources.reduce((sum, category) => sum + category.links.length, 0);
  if (!linkCount) {
    toast('所选分类中没有可归类的站点', true);
    return;
  }
  const targets = categoryList.filter((category) => !ids.includes(category.id));
  if (!targets.length) {
    toast('请至少保留一个未选中的目标分类', true);
    return;
  }
  catMoveSourceIds = ids;
  const frag = document.createDocumentFragment();
  targets.forEach((category) => {
    const option = document.createElement('option');
    option.value = category.id;
    option.textContent = `${category.parentName ? `${category.parentName} / ` : ''}${category.name}（${category.links.length}）${category.enabled ? '' : '（已禁用）'}`;
    frag.appendChild(option);
  });
  els.catMoveTarget.replaceChildren(frag);
  els.catMoveSummary.textContent = `将已勾选的 ${sources.length} 个分类中的 ${linkCount} 个站点移动到目标分类：`;
  els.catMoveBackdrop.hidden = false;
  els.catMoveModal.hidden = false;
  window.setTimeout(() => els.catMoveTarget.focus(), 40);
}

function closeCategoryMoveModal() {
  if (els.catMoveModal.hidden && els.catMoveBackdrop.hidden) return;
  els.catMoveModal.hidden = true;
  els.catMoveBackdrop.hidden = true;
  catMoveSourceIds = [];
}

async function handleCategoryMoveSubmit(event) {
  event.preventDefault();
  if (!catMoveSourceIds.length) return;
  const targetId = els.catMoveTarget.value;
  const target = categoryByIdAny(targetId);
  if (!target || catMoveSourceIds.includes(targetId)) {
    toast('请选择有效的目标分类', true);
    return;
  }
  els.catMoveConfirmBtn.disabled = true;
  try {
    let moved = 0;
    catMoveSourceIds.forEach((sourceId) => {
      const source = categoryByIdAny(sourceId);
      if (!source) return;
      source.links.forEach((link) => {
        const custom = navStore.custom.find((item) => item.id === link.id);
        if (custom) {
          custom.categoryId = targetId;
          moved += 1;
        } else {
          navStore.overrides[link.id] = { ...(navStore.overrides[link.id] || {}), categoryId: targetId };
          moved += 1;
        }
      });
    });
    if (!moved) {
      toast('所选分类中没有可归类的站点', true);
      return;
    }
    const saved = await persistNavStore();
    if (!saved) return;
    const preserveCategoryId = currentHomeCategoryId();
    closeCategoryMoveModal();
    catSelected.clear();
    afterNavMutation({ categoryId: preserveCategoryId || targetId });
    toast(`已将 ${moved} 个站点归类到「${target.name}」`);
  } finally {
    els.catMoveConfirmBtn.disabled = false;
  }
}

/* ------------------------------ 编辑排序弹窗 ------------------------------ */

function renderCategorySortList() {
  const frag = document.createDocumentFragment();
  catSortOrder.forEach((id, index) => {
    const category = categoryByIdAny(id);
    if (!category) return;
    const row = makeEl('div', 'cat-sort-row');
    row.dataset.categoryId = id;
    row.appendChild(makeEl('span', 'cat-sort-index', String(index + 1)));
    row.appendChild(makeEl('span', 'cat-sort-name', category.name));
    const upBtn = makeEl('button', 'cat-sort-btn cat-sort-up', '上移');
    upBtn.type = 'button';
    upBtn.disabled = index === 0;
    upBtn.setAttribute('aria-label', `上移 ${category.name}`);
    upBtn.addEventListener('click', () => {
      if (index <= 0) return;
      [catSortOrder[index - 1], catSortOrder[index]] = [catSortOrder[index], catSortOrder[index - 1]];
      renderCategorySortList();
    });
    const downBtn = makeEl('button', 'cat-sort-btn cat-sort-down', '下移');
    downBtn.type = 'button';
    downBtn.disabled = index === catSortOrder.length - 1;
    downBtn.setAttribute('aria-label', `下移 ${category.name}`);
    downBtn.addEventListener('click', () => {
      if (index >= catSortOrder.length - 1) return;
      [catSortOrder[index + 1], catSortOrder[index]] = [catSortOrder[index], catSortOrder[index + 1]];
      renderCategorySortList();
    });
    row.append(upBtn, downBtn);
    frag.appendChild(row);
  });
  els.catSortList.replaceChildren(frag);
}

function openCategorySortModal() {
  const tops = categoryList.filter((category) => !category.parentId);
  if (tops.length <= 1) {
    toast('分类不足两个，无需排序', true);
    return;
  }
  catSortOrder = tops.map((category) => category.id);
  renderCategorySortList();
  els.catSortBackdrop.hidden = false;
  els.catSortModal.hidden = false;
}

function closeCategorySortModal() {
  if (els.catSortModal.hidden && els.catSortBackdrop.hidden) return;
  els.catSortModal.hidden = true;
  els.catSortBackdrop.hidden = true;
  catSortOrder = [];
}

async function handleCategorySortSave() {
  if (!catSortOrder.length) return;
  const topCount = catSortOrder.length;
  const preserveCategoryId = currentHomeCategoryId();
  catSortOrder.forEach((id, index) => {
    updateCategoryRecord(id, { weight: (topCount - index) * 10 });
  });
  const saved = await persistNavStore();
  if (!saved) return;
  closeCategorySortModal();
  catSelected.clear();
  afterNavMutation({ categoryId: preserveCategoryId });
  toast('分类排序已更新');
}

/* ------------------------- 检查更新 / 帮助 / MIT / 彩蛋 ------------------------- */

function currentAppVersion() {
  try {
    if (globalThis.chrome && chrome.runtime && typeof chrome.runtime.getManifest === 'function') {
      const version = chrome.runtime.getManifest().version;
      if (version) return version;
    }
  } catch (_) {
    /* 忽略并回退 */
  }
  return PAGE_VERSION_FALLBACK;
}

function compareVersions(a, b) {
  const parse = (value) =>
    String(value || '')
      .replace(/^v/i, '')
      .split(/[.\-+]/)
      .map((part) => {
        const num = parseInt(part, 10);
        return Number.isFinite(num) ? num : 0;
      });
  const left = parse(a);
  const right = parse(b);
  const length = Math.max(left.length, right.length);
  for (let i = 0; i < length; i += 1) {
    const l = left[i] || 0;
    const r = right[i] || 0;
    if (l > r) return 1;
    if (l < r) return -1;
  }
  return 0;
}

function fillUpdatePanel() {
  if (els.updateVersionText) els.updateVersionText.textContent = `v${currentAppVersion()}`;
}

/** 从 GitHub releases/latest 的最终跳转地址或页面 HTML 中解析最新 Release 版本号。 */
function parseGitHubReleaseVersion(response, html) {
  const sources = [response && response.url, html];
  for (const source of sources) {
    if (!source) continue;
    const match = /\/releases\/tag\/v?(\d+(?:\.\d+){1,3})(?=[^0-9]|$)/i.exec(String(source));
    if (match) return match[1];
  }
  const titleMatch = /Release\s+v?(\d+(?:\.\d+){1,3})/i.exec(String(html || ''));
  return titleMatch ? titleMatch[1] : '';
}

/** 请求 GitHub releases/latest 获取最新版本号；5 秒内无响应（超时 / 网络失败 / 无效响应）均抛出异常。 */
async function fetchGitHubUpdateVersion() {
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), GITHUB_UPDATE_TIMEOUT_MS);
  try {
    const response = await fetch(GITHUB_RELEASES_LATEST_URL, {
      cache: 'no-store',
      credentials: 'omit',
      redirect: 'follow',
      signal: controller.signal,
      headers: { Accept: 'text/html,application/xhtml+xml' },
    });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const html = await response.text();
    const remoteVersion = parseGitHubReleaseVersion(response, html);
    if (!/^\d+(\.\d+){1,3}$/.test(remoteVersion)) throw new Error('无效版本号');
    return remoteVersion;
  } finally {
    window.clearTimeout(timer);
  }
}

/* ---------- 更新源解析：GitHub（国外下载） / 蓝奏云（国内下载） ---------- */

function fetchUpdateTextWithTimeout(url, options = {}, timeoutMs = LANZOU_REQUEST_TIMEOUT_MS) {
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), timeoutMs);
  return fetch(url, {
    cache: 'no-store',
    credentials: 'omit',
    ...options,
    signal: controller.signal,
  })
    .then((response) => {
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      return response.text();
    })
    .finally(() => window.clearTimeout(timer));
}

/** 校验并规范化 GitHub Release 的 ZIP 资源（仅接受 HTTPS）。 */
function normalizeGitHubZipAsset(asset) {
  if (!asset || !asset.name || !asset.browser_download_url) return null;
  const name = String(asset.name).trim();
  if (!/\.zip$/i.test(name)) return null;
  let url;
  try {
    url = new URL(asset.browser_download_url);
  } catch (_) {
    return null;
  }
  if (url.protocol !== 'https:') return null;
  const bytes = Number(asset.size);
  return { url: url.href, fileName: name, size: Number.isFinite(bytes) && bytes > 0 ? bytes : 0 };
}

/** 从 GitHub Releases 资源中匹配最新版本的 ZIP 下载地址；未匹配时回退到 main 分支源码包。 */
async function resolveGitHubDownloadLink(version) {
  const fallback = { url: GITHUB_ARCHIVE_URL, fileName: 'iNewTab-main.zip', size: 0 };
  try {
    const text = await fetchUpdateTextWithTimeout(
      `${GITHUB_RELEASES_API_URL}&t=${Date.now()}`,
      { headers: { Accept: 'application/vnd.github+json' } },
      GITHUB_RELEASES_TIMEOUT_MS,
    );
    const releases = JSON.parse(text);
    if (Array.isArray(releases)) {
      let tagMatchedZip = null;
      for (const release of releases) {
        if (!release || release.draft || !Array.isArray(release.assets)) continue;
        const tagMatch = /^v?(\d+(?:\.\d+){1,3})$/i.exec(String(release.tag_name || '').trim());
        const tagIsTarget = Boolean(tagMatch && compareVersions(tagMatch[1], version) === 0);
        for (const asset of release.assets) {
          const normalized = normalizeGitHubZipAsset(asset);
          if (!normalized) continue;
          const nameMatch = /^iNewTab[-_]v?(\d+(?:\.\d+){1,3})\.zip$/i.exec(normalized.fileName);
          if (nameMatch && compareVersions(nameMatch[1], version) === 0) return normalized;
          if (tagIsTarget && !tagMatchedZip) tagMatchedZip = normalized;
        }
      }
      if (tagMatchedZip) return tagMatchedZip;
    }
  } catch (_) {
    /* Releases 接口不可用时使用 main 分支源码包 */
  }
  return fallback;
}

/** 检查 GitHub 更新：5 秒内读取 releases/latest 的版本号，并解析对应下载地址。 */
async function fetchGitHubUpdateSource() {
  const version = await fetchGitHubUpdateVersion();
  const download = await resolveGitHubDownloadLink(version);
  return { version, url: download.url, fileName: download.fileName, size: download.size || 0 };
}

/** 检查蓝奏云更新：从文件夹（密码 94ws）取最新版本及文件大小。 */
async function fetchLanZouUpdateSource() {
  const file = await fetchLanZouLatestPackage();
  return {
    version: file.version,
    url: LANZOU_FOLDER_URL,
    fileName: file.name || `iNewTab-${file.version}.zip`,
    size: file.size || '',
  };
}

function extractQuotedJsVars(script) {
  const vars = {};
  const text = String(script || '');
  const re = /var\s+([A-Za-z_$][\w$]*)\s*=\s*(['"])([\s\S]*?)\2/g;
  let match;
  while ((match = re.exec(text))) {
    if (!Object.prototype.hasOwnProperty.call(vars, match[1])) vars[match[1]] = match[3];
  }
  return vars;
}

function stripUpdateHtml(value) {
  return String(value || '')
    .replace(/<[^>]*>/g, '')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&#0*39;|&apos;/gi, "'")
    .replace(/\s+/g, ' ')
    .trim();
}

/** 解析蓝奏云文件夹页中的 ajax 请求地址与校验参数（t / k / puid 等每次加载都会变化）。 */
function parseLanZouFolderRequest(html) {
  const vars = extractQuotedJsVars(html);
  const urlMatch = /url\s*:\s*['"]([^'"]*ajaxfolder\.php[^'"]*)['"]/.exec(html);
  if (!urlMatch) throw new Error('备用更新源页面解析失败');
  const block = html.slice(urlMatch.index, urlMatch.index + 1600);
  const readField = (key) => {
    const re = new RegExp(`(?:^|[\\s{,])['"]?${key}['"]?\\s*:\\s*(?:'([^']*)'|"([^"]*)"|(-?\\d+)|([A-Za-z_$][\\w$]*))`);
    const match = re.exec(block);
    if (!match) return '';
    if (match[1] !== undefined) return match[1];
    if (match[2] !== undefined) return match[2];
    if (match[3] !== undefined) return match[3];
    if (match[4] !== undefined) {
      return Object.prototype.hasOwnProperty.call(vars, match[4]) ? vars[match[4]] : '';
    }
    return '';
  };
  const endpoint = new URL(urlMatch[1].replace(/&amp;/g, '&'), 'https://jjian.lanzouq.com/').href;
  const params = {
    lx: readField('lx') || '2',
    fid: readField('fid'),
    uid: readField('uid'),
    puid: readField('puid'),
    rep: readField('rep') || '0',
    t: readField('t'),
    k: readField('k'),
    up: readField('up') || '1',
    ls: readField('ls') || '1',
  };
  if (!params.fid || !params.uid || !params.puid || !params.t || !params.k) {
    throw new Error('备用更新源页面解析失败');
  }
  return { endpoint, params };
}

/** 从蓝奏云文件夹（密码 94ws）抓取全部文件条目。 */
async function fetchLanZouFolderEntries() {
  const pageHtml = await fetchUpdateTextWithTimeout(`${LANZOU_FOLDER_URL}?t=${Date.now()}`, {
    headers: { Accept: 'text/html,application/xhtml+xml' },
  });
  const { endpoint, params } = parseLanZouFolderRequest(pageHtml);
  const entries = [];
  let page = 1;
  while (page <= 10) {
    const body = new URLSearchParams({ ...params, pg: String(page), pwd: LANZOU_FOLDER_PWD });
    const text = await fetchUpdateTextWithTimeout(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded; charset=UTF-8',
        Accept: 'application/json',
      },
      body: body.toString(),
    });
    let data;
    try {
      data = JSON.parse(text);
    } catch (_) {
      throw new Error('备用更新源返回异常');
    }
    const zt = Number(data && data.zt);
    if (zt === 3) throw new Error('备用更新源密码失效');
    if (zt === 2) break;
    if (zt !== 1) throw new Error((data && data.info) || '备用更新源获取文件列表失败');
    const list = Array.isArray(data.text) ? data.text : [];
    list.forEach((entry) => {
      if (entry && typeof entry === 'object') entries.push(entry);
    });
    if (list.length < 50) break;
    page += 1;
  }
  return entries;
}

/** 从文件夹条目中找出文件名形如 iNewTab-1.9.81(.zip) 且版本号最大的安装包。 */
async function fetchLanZouLatestPackage() {
  const entries = await fetchLanZouFolderEntries();
  let best = null;
  entries.forEach((entry) => {
    const id = String(entry.id == null ? '' : entry.id).trim();
    if (!id || id === '-1' || Number(entry.t) === 1) return;
    const name = stripUpdateHtml(entry.name_all || entry.name || '');
    const match = /(?:^|[^a-z0-9])iNewTab[-_]v?(\d+(?:\.\d+){1,3})(?=[^0-9]|$)/i.exec(name);
    if (!match) return;
    const version = match[1];
    if (!best || compareVersions(version, best.version) > 0) {
      best = { id, name, version, size: stripUpdateHtml(entry.size || '') };
    }
  });
  if (!best) throw new Error('备用更新源未找到可用安装包');
  return best;
}

/** 复制文本到剪切板（优先 Clipboard API，失败时回退 execCommand）。 */
async function copyTextToClipboard(text) {
  try {
    if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch (_) {
    /* 回退到 execCommand */
  }
  try {
    const area = document.createElement('textarea');
    area.value = text;
    area.setAttribute('readonly', '');
    area.style.position = 'fixed';
    area.style.opacity = '0';
    document.body.appendChild(area);
    area.select();
    const ok = document.execCommand('copy');
    area.remove();
    return ok;
  } catch (_) {
    return false;
  }
}

/** 点击密码区域：复制蓝奏云分享密码并给出提示。 */
async function copyLanZouPassword(el) {
  const password = LANZOU_FOLDER_PWD;
  const copied = await copyTextToClipboard(password);
  if (!copied) {
    toast(`复制失败，请手动复制密码：${password}`, true);
    return;
  }
  toast('复制完成');
  if (el) {
    el.classList.add('is-copied');
    window.setTimeout(() => el.classList.remove('is-copied'), 1200);
  }
}

/** 构建蓝奏云密码显示区：点击复制密码，不触发卡片跳转。 */
function buildUpdatePasswordBox() {
  const pwd = makeEl('span', 'update-download-pwd');
  pwd.setAttribute('role', 'button');
  pwd.tabIndex = 0;
  pwd.title = `点击复制密码 ${LANZOU_FOLDER_PWD}`;
  pwd.setAttribute('aria-label', `复制密码 ${LANZOU_FOLDER_PWD}`);
  pwd.append(document.createTextNode('密码 '), makeEl('strong', '', LANZOU_FOLDER_PWD));
  const copy = (event) => {
    event.preventDefault();
    event.stopPropagation();
    void copyLanZouPassword(pwd);
  };
  pwd.addEventListener('click', copy);
  pwd.addEventListener('keydown', (event) => {
    if (event.key === 'Enter' || event.key === ' ') copy(event);
  });
  return pwd;
}

/** 格式化下载文件大小（字节数或蓝奏云返回的 "3.2 M" 文本）。 */
function formatUpdateSize(size) {
  if (typeof size === 'string') {
    const text = size.trim().replace(/\s+/g, ' ');
    if (!text) return '';
    const match = /^(\d+(?:\.\d+)?)\s*([KMGT]?)B?$/i.exec(text);
    if (match) {
      const unit = (match[2] || '').toUpperCase();
      return unit ? `${match[1]} ${unit}B` : `${match[1]} B`;
    }
    return text;
  }
  const bytes = Number(size);
  if (!Number.isFinite(bytes) || bytes <= 0) return '';
  if (bytes >= 1024 * 1024 * 1024) return `${(bytes / 1024 / 1024 / 1024).toFixed(2)} GB`;
  if (bytes >= 1024 * 1024) return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
  if (bytes >= 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${bytes} B`;
}

function buildUpdateDownloadLink(source) {
  const isLanZou = source.key === 'lanzou';
  const pending = source.status === 'pending';
  const unavailable = source.status === 'error';
  const disabled = pending || unavailable;
  const href = isLanZou ? LANZOU_FOLDER_URL : source.url;
  const card = document.createElement(disabled ? 'div' : 'a');
  card.className = `update-download-card is-${source.key}${unavailable ? ' is-offline' : ''}${pending ? ' is-pending' : ''}`;
  card.dataset.updateSource = source.key;
  if (disabled) {
    card.setAttribute('aria-disabled', 'true');
    card.title = unavailable ? `${source.region}暂时无法连接，请检查网络后重试` : `正在检测${source.region}下载源`;
  } else {
    card.href = href;
    card.target = '_blank';
    card.rel = 'noopener noreferrer';
    card.title = isLanZou ? `打开蓝奏云文件夹页面：${href}` : `点击直接下载：${source.fileName || href}`;
    if (!isLanZou) card.setAttribute('download', source.fileName || '');
  }

  const logo = makeEl('span', 'update-download-logo');
  logo.appendChild(svgIcon('i-globe'));

  const info = makeEl('span', 'update-download-info');
  const title = makeEl('strong', 'update-download-title', source.region);
  if (unavailable) title.appendChild(makeEl('span', 'update-download-offline', '（无法连接）'));
  info.appendChild(title);

  const meta = makeEl('span', 'update-download-meta');
  if (pending || unavailable) {
    meta.appendChild(
      makeEl(
        'span',
        'update-download-meta-item',
        pending ? '正在检测下载源…' : '暂时无法连接，请检查网络后重试',
      ),
    );
  } else {
    const appendMeta = (text) => {
      if (!text) return;
      if (meta.childElementCount) meta.appendChild(makeEl('span', 'update-download-dot', '·'));
      meta.appendChild(makeEl('span', 'update-download-meta-item', text));
    };
    appendMeta(source.fileName || '');
    appendMeta(`v${source.version}`);
    appendMeta(formatUpdateSize(source.size) || '大小未知');
    if (isLanZou) {
      meta.appendChild(makeEl('span', 'update-download-dot', '·'));
      meta.appendChild(buildUpdatePasswordBox());
    }
  }
  info.appendChild(meta);

  card.append(logo, info);
  if (!disabled) {
    const divider = makeEl('span', 'update-download-divider');
    const go = makeEl('span', 'update-download-go');
    go.appendChild(svgIcon('i-download'));
    card.append(divider, go);
  }
  return card;
}

/** 构建国外（GitHub）与国内（蓝奏云）两个下载源条目，无论是否可用都同时展示。 */
function updateDownloadSources(state) {
  return [
    { key: 'github', label: 'GitHub', region: '国外下载', ...state.github },
    { key: 'lanzou', label: '蓝奏云', region: '国内下载', ...state.lanzou },
  ];
}

function updateResolvedSources(state) {
  const list = [];
  if (state.github.status === 'ok') {
    list.push({ key: 'github', label: 'GitHub', region: '国外下载', ...state.github });
  }
  if (state.lanzou.status === 'ok') {
    list.push({ key: 'lanzou', label: '蓝奏云', region: '国内下载', ...state.lanzou });
  }
  return list;
}

function updateNewerTargets(state) {
  const ok = updateResolvedSources(state);
  const newer = ok.filter((source) => compareVersions(source.version, state.local) > 0);
  if (!newer.length) return { ok, targets: [], version: '' };
  const version = newer.reduce(
    (max, source) => (compareVersions(source.version, max) > 0 ? source.version : max),
    newer[0].version,
  );
  const targets = newer.filter((source) => compareVersions(source.version, version) === 0);
  return { ok, targets, version };
}

function renderUpdateResult(state) {
  const host = els.updateResult;
  if (!host) return;
  host.replaceChildren();
  host.className = 'update-result';
  const { ok, targets, version } = updateNewerTargets(state);
  if (targets.length) {
    host.classList.add('is-new');
    host.appendChild(makeEl('div', 'update-result-head', `发现新版本 v${version}，点击下方地址直接下载：`));
    const list = makeEl('div', 'update-download-list');
    updateDownloadSources(state).forEach((source) => list.appendChild(buildUpdateDownloadLink(source)));
    host.appendChild(list);
    return;
  }
  if (!state.done) {
    host.classList.add('is-checking');
    if (state.github.status === 'error' && state.lanzou.status === 'pending') {
      host.textContent = 'GitHub 无响应，正在检查蓝奏云更新源…';
    } else if (state.github.status === 'ok' && state.lanzou.status === 'pending') {
      host.textContent = '正在检查蓝奏云更新源…';
    } else if (state.github.status === 'pending' && state.lanzou.status === 'error') {
      host.textContent = '正在检查 GitHub 更新源…';
    } else if (state.github.status === 'pending' && state.lanzou.status === 'ok') {
      host.textContent = '正在检查 GitHub 更新源…';
    } else {
      host.textContent = '正在检查 GitHub（国外）与蓝奏云（国内）更新源…';
    }
    return;
  }
  if (ok.length) {
    host.classList.add('is-latest');
    host.textContent = `当前已是最新版本（v${state.local}）`;
  } else {
    host.classList.add('is-error');
    host.textContent = '检查更新失败，请检查网络后重试';
  }
}

async function handleCheckUpdate() {
  if (updateChecking) return;
  updateChecking = true;
  const btn = els.checkUpdateBtn;
  if (btn) btn.disabled = true;
  if (els.updateCheckLabel) els.updateCheckLabel.textContent = '检查中…';
  const state = {
    local: currentAppVersion(),
    github: { status: 'pending', version: '', url: '', fileName: '', size: 0 },
    lanzou: { status: 'pending', version: '', url: '', fileName: '', size: '' },
    done: false,
  };
  renderUpdateResult(state);
  const runGitHub = (async () => {
    try {
      const source = await fetchGitHubUpdateSource();
      state.github = { status: 'ok', ...source };
    } catch (_) {
      state.github = { status: 'error', version: '', url: '', fileName: '', size: 0 };
    }
    renderUpdateResult(state);
  })();
  const runLanZou = (async () => {
    try {
      const source = await fetchLanZouUpdateSource();
      state.lanzou = { status: 'ok', ...source };
    } catch (_) {
      state.lanzou = { status: 'error', version: '', url: '', fileName: '', size: '' };
    }
    renderUpdateResult(state);
  })();
  try {
    await Promise.all([runGitHub, runLanZou]);
    state.done = true;
    renderUpdateResult(state);
    const { ok, targets, version } = updateNewerTargets(state);
    if (targets.length) toast(`发现新版本 v${version}`);
    else if (ok.length) toast('当前已是最新版本');
    else toast('检查更新失败，请稍后重试', true);
  } catch (_) {
    state.done = true;
    state.github = { status: 'error', version: '', url: '', fileName: '', size: 0 };
    state.lanzou = { status: 'error', version: '', url: '', fileName: '', size: '' };
    renderUpdateResult(state);
    toast('检查更新失败，请稍后重试', true);
  } finally {
    updateChecking = false;
    if (btn) btn.disabled = false;
    if (els.updateCheckLabel) els.updateCheckLabel.textContent = '检查更新';
  }
}

function openHelpModal() {
  els.helpBackdrop.hidden = false;
  els.helpModal.hidden = false;
  document.body.classList.add('editor-open');
  window.setTimeout(() => els.helpCloseBtn.focus(), 40);
}

function closeHelpModal() {
  if (els.helpModal.hidden && els.helpBackdrop.hidden) return;
  els.helpModal.hidden = true;
  els.helpBackdrop.hidden = true;
  document.body.classList.remove('editor-open');
  if (els.viewHelpBtn && document.contains(els.viewHelpBtn)) els.viewHelpBtn.focus({ preventScroll: true });
}

function openMitModal() {
  els.mitBackdrop.hidden = false;
  els.mitModal.hidden = false;
  document.body.classList.add('editor-open');
  window.setTimeout(() => els.mitCloseBtn.focus(), 40);
}

function closeMitModal() {
  if (els.mitModal.hidden && els.mitBackdrop.hidden) return;
  els.mitModal.hidden = true;
  els.mitBackdrop.hidden = true;
  document.body.classList.remove('editor-open');
  if (els.linkMit && document.contains(els.linkMit)) els.linkMit.focus({ preventScroll: true });
}

function openEasterEgg() {
  if (!els.easterEgg || !els.easterEgg.hidden) return;
  els.easterEgg.hidden = false;
  window.setTimeout(() => els.easterCloseBtn.focus(), 40);
}

function closeEasterEgg() {
  if (!els.easterEgg || els.easterEgg.hidden) return;
  els.easterEgg.hidden = true;
  if (els.updateCopyright && document.contains(els.updateCopyright)) els.updateCopyright.focus({ preventScroll: true });
}

// 隐藏彩蛋触发：3 秒内连续点击版权文字 5 次
function handleCopyrightEasterClick() {
  const now = Date.now();
  easterClicks = easterClicks.filter((time) => now - time < 3000);
  easterClicks.push(now);
  if (easterClicks.length >= 5) {
    easterClicks = [];
    openEasterEgg();
  }
}

// Esc 依次关闭最上层自定义弹窗；返回 true 表示已处理
function handleAppModalEscape() {
  if (isTimerLapModalOpen()) {
    closeTimerLapModal();
    return true;
  }
  if (els.bingGalleryModal && !els.bingGalleryModal.hidden) {
    closeBingGalleryModal();
    return true;
  }
  if (els.customWallModal && !els.customWallModal.hidden) {
    closeCustomWallModal();
    return true;
  }
  if (navDeleteConfirmOpen) {
    closeNavDeleteConfirm(false);
    return true;
  }
  if (els.engineEditModal && !els.engineEditModal.hidden) {
    closeEngineEditor();
    return true;
  }
  if (!els.catUnlockModal.hidden) {
    closeCategoryUnlock();
    return true;
  }
  if (!els.catEditor.hidden) {
    closeCategoryEditor();
    return true;
  }
  if (!els.catSortModal.hidden) {
    closeCategorySortModal();
    return true;
  }
  if (!els.catMoveModal.hidden) {
    closeCategoryMoveModal();
    return true;
  }
  if (!els.helpModal.hidden) {
    closeHelpModal();
    return true;
  }
  if (!els.mitModal.hidden) {
    closeMitModal();
    return true;
  }
  if (els.easterEgg && !els.easterEgg.hidden) {
    closeEasterEgg();
    return true;
  }
  return false;
}

function bindCategoryAdminEvents() {
  if (!els.catTableBody) return;
  let searchTimer = 0;
  els.catCreateBtn.addEventListener('click', () => openCategoryEditor(null));
  els.catSearchInput.addEventListener('input', () => {
    catAdminQuery = els.catSearchInput.value;
    catAdminPage = 1;
    window.clearTimeout(searchTimer);
    searchTimer = window.setTimeout(() => {
      if (activeDrawerTab === 'categories' && !isSettingsLocked()) renderCategoriesPanel();
    }, 120);
  });
  els.catSearchInput.addEventListener('keydown', (event) => {
    if (event.key !== 'Enter') return;
    event.preventDefault();
    catAdminQuery = els.catSearchInput.value;
    catAdminPage = 1;
    renderCategoriesPanel();
  });
  els.catSearchBtn.addEventListener('click', () => {
    catAdminQuery = els.catSearchInput.value;
    catAdminPage = 1;
    renderCategoriesPanel();
  });
  els.catStatusFilter.addEventListener('change', () => {
    catAdminStatus = els.catStatusFilter.value;
    catAdminPage = 1;
    renderCategoriesPanel();
  });
  els.catRefreshBtn.addEventListener('click', () => {
    renderCategoriesPanel();
    toast('分类列表已刷新');
  });
  els.catBatchMoveBtn.addEventListener('click', openCategoryMoveModal);
  els.catSortBtn.addEventListener('click', openCategorySortModal);
  els.catBatchEnableBtn.addEventListener('click', () => handleCategoryBatchEnable(true));
  els.catBatchDisableBtn.addEventListener('click', () => handleCategoryBatchEnable(false));
  els.catBatchRemoveBtn.addEventListener('click', () => handleCategoryRemove(selectedCategoryIds()));
  els.catResetBtn.addEventListener('click', handleCategoryReset);
  els.catCheckAll.addEventListener('change', () => {
    const boxes = Array.from(els.catTableBody.querySelectorAll('.cat-row-check'));
    boxes.forEach((box) => {
      if (els.catCheckAll.checked) catSelected.add(box.dataset.id);
      else catSelected.delete(box.dataset.id);
    });
    syncCatSelectionUi();
  });
  els.catPageSize.addEventListener('change', () => {
    catAdminPageSize = [20, 50, 100].includes(Number(els.catPageSize.value)) ? Number(els.catPageSize.value) : 20;
    catAdminPage = 1;
    renderCategoriesPanel();
  });
  els.catPrevPage.addEventListener('click', () => {
    catAdminPage = Math.max(1, catAdminPage - 1);
    renderCategoriesPanel();
  });
  els.catNextPage.addEventListener('click', () => {
    catAdminPage += 1;
    renderCategoriesPanel();
  });

  // 编辑分类弹窗
  els.catEditorClose.addEventListener('click', closeCategoryEditor);
  els.catEditorBackdrop.addEventListener('click', closeCategoryEditor);
  els.catEditorForm.addEventListener('submit', handleSaveCategoryEditor);
  [els.catNameInput, els.catWeightInput, els.catIconFontInput, els.catIconImageInput].forEach((input) => {
    input.addEventListener('input', () => {
      if (els.catEditorError.textContent) els.catEditorError.textContent = '';
    });
  });
  els.catIconModeGroup.addEventListener('click', (event) => {
    const button = event.target instanceof Element ? event.target.closest('.cat-seg-btn') : null;
    if (!button) return;
    setCategoryEditorIconMode(button.dataset.value);
  });
  els.catViewModeGroup.addEventListener('click', (event) => {
    const button = event.target instanceof Element ? event.target.closest('.cat-seg-btn') : null;
    if (!button) return;
    setCategoryEditorViewMode(button.dataset.value);
  });

  // 编辑排序弹窗
  els.catSortClose.addEventListener('click', closeCategorySortModal);
  els.catSortCancelBtn.addEventListener('click', closeCategorySortModal);
  els.catSortBackdrop.addEventListener('click', closeCategorySortModal);
  els.catSortSaveBtn.addEventListener('click', handleCategorySortSave);

  // 批量归类弹窗
  els.catMoveClose.addEventListener('click', closeCategoryMoveModal);
  els.catMoveCancelBtn.addEventListener('click', closeCategoryMoveModal);
  els.catMoveBackdrop.addEventListener('click', closeCategoryMoveModal);
  els.catMoveForm.addEventListener('submit', handleCategoryMoveSubmit);

  // 密码查看分类弹窗
  els.catUnlockClose.addEventListener('click', () => closeCategoryUnlock());
  els.catUnlockCancelBtn.addEventListener('click', () => closeCategoryUnlock());
  els.catUnlockBackdrop.addEventListener('click', () => closeCategoryUnlock());
  els.catUnlockForm.addEventListener('submit', handleCategoryUnlockSubmit);
  els.catUnlockInput.addEventListener('input', () => {
    if (els.catUnlockError.textContent) els.catUnlockError.textContent = '';
  });
}

function bindUpdateEvents() {
  if (!els.checkUpdateBtn) return;
  els.checkUpdateBtn.addEventListener('click', handleCheckUpdate);
  els.viewHelpBtn.addEventListener('click', openHelpModal);
  els.helpCloseBtn.addEventListener('click', closeHelpModal);
  els.helpDoneBtn.addEventListener('click', closeHelpModal);
  els.helpBackdrop.addEventListener('click', closeHelpModal);
  els.linkMit.addEventListener('click', openMitModal);
  els.mitCloseBtn.addEventListener('click', closeMitModal);
  els.mitDoneBtn.addEventListener('click', closeMitModal);
  els.mitBackdrop.addEventListener('click', closeMitModal);
  els.updateCopyright.addEventListener('click', handleCopyrightEasterClick);
  els.easterCloseBtn.addEventListener('click', closeEasterEgg);
  els.easterEgg.addEventListener('click', (event) => {
    if (event.target === els.easterEgg) closeEasterEgg();
  });
  fillUpdatePanel();
}

/* ------------------------- 鼠标右键菜单 / 编辑模式 / 长按 ------------------------- */

function isEditableTarget(target) {
  return target instanceof Element && Boolean(target.closest('input, textarea, select, [contenteditable="true"]'));
}

function closeContextMenu() {
  if (!els.contextMenu || els.contextMenu.hidden) return;
  els.contextMenu.hidden = true;
}

function showContextMenu(x, y) {
  closeContextMenu();
  const items = [
    { label: '设置中心', icon: 'i-gear', action: () => openDrawer('nav') },
    { label: '背景设置', icon: 'i-shirt', action: () => openDrawer('appearance', { scrollTo: 'background' }) },
    { separator: true },
    { label: editMode ? '退出编辑模式' : '编辑导航', icon: 'i-edit', keepNavOpen: true, action: () => (editMode ? exitEditMode() : enterEditMode()) },
    { label: '添加网站', icon: 'i-plus', keepNavOpen: true, action: () => openLinkEditor(null) },
  ];
  const frag = document.createDocumentFragment();
  items.forEach((item) => {
    if (item.separator) {
      frag.appendChild(makeEl('div', 'context-sep'));
      return;
    }
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'context-item';
    button.setAttribute('role', 'menuitem');
    if (item.keepNavOpen) button.dataset.keepNavOpen = 'true';
    button.append(svgIcon(item.icon, 'ico context-ico'), makeEl('span', '', item.label));
    button.addEventListener('click', () => {
      closeContextMenu();
      item.action();
    });
    frag.appendChild(button);
  });
  els.contextMenu.replaceChildren(frag);
  els.contextMenu.hidden = false;
  const rect = els.contextMenu.getBoundingClientRect();
  const left = Math.max(8, Math.min(x, window.innerWidth - rect.width - 8));
  const top = Math.max(8, Math.min(y, window.innerHeight - rect.height - 8));
  els.contextMenu.style.left = `${left}px`;
  els.contextMenu.style.top = `${top}px`;
}

function cancelRightHold() {
  if (rightHoldTimer) {
    window.clearTimeout(rightHoldTimer);
    rightHoldTimer = 0;
  }
  rightHoldStart = null;
}

function handleContextMenu(event) {
  if (isEditableTarget(event.target)) return; // 输入框保留系统菜单，方便复制粘贴
  event.preventDefault();
  if (isBingGalleryOpen() || drawerOpen || isLinkEditorOpen() || clockViewOpen || calendarViewOpen) return;
  if (rightHoldFired) {
    rightHoldFired = false;
    cancelRightHold();
    return;
  }
  // 注意：macOS / Linux 的 contextmenu 在鼠标按下瞬间就会触发，
  // 此时绝不能取消长按计时器，否则“长按右键进入编辑模式”会失效。
  // 由于已排除了右键子菜单区域的默认行为，短按抬起后菜单会自然关闭。
  const tile = event.target instanceof Element ? event.target.closest('#siteGrid .tile') : null;
  if (tile) {
    closeContextMenu();
    if (editMode) openLinkEditor(tile.dataset.linkId);
    else enterEditMode();
    return;
  }
  closeEngineMenu();
  closeSuggestions();
  showContextMenu(event.clientX, event.clientY);
}

function onRightHoldStart(event) {
  if (!els.contextMenu.hidden && !els.contextMenu.contains(event.target)) closeContextMenu();
  if (event.button !== 2 || isBingGalleryOpen() || drawerOpen || isLinkEditorOpen() || clockViewOpen || calendarViewOpen || isEditableTarget(event.target)) return;
  cancelRightHold();
  rightHoldFired = false;
  rightHoldStart = { x: event.clientX, y: event.clientY };
  rightHoldTimer = window.setTimeout(() => {
    rightHoldTimer = 0;
    if (!rightHoldStart) return;
    rightHoldStart = null;
    rightHoldFired = true;
    closeContextMenu();
    if (!drawerOpen && !isLinkEditorOpen() && !clockViewOpen && !calendarViewOpen) enterEditMode();
  }, 620);
}

function onRightHoldMove(event) {
  if (!rightHoldStart) return;
  if (Math.hypot(event.clientX - rightHoldStart.x, event.clientY - rightHoldStart.y) > 10) cancelRightHold();
}

function onRightHoldEnd(event) {
  if (event.button !== 2) return;
  if (rightHoldTimer) {
    window.clearTimeout(rightHoldTimer);
    rightHoldTimer = 0;
  }
  rightHoldStart = null;
  if (rightHoldFired) {
    window.setTimeout(() => {
      rightHoldFired = false;
    }, 420);
  }
}

/* ------------------------- 首页搜索框垂直位置（编辑模式拖动） ------------------------- */

let searchDragState = null;
let searchLastTapAt = 0;

/** 限制搜索框垂直偏移：上不压顶栏、下不挡分类栏并保持至少一行磁贴空间。 */
function clampSearchOffset(value) {
  let num = Number(value);
  if (!Number.isFinite(num)) num = 0;
  let lo = SEARCH_OFFSET_MIN;
  let hi = SEARCH_OFFSET_MAX;
  if (els.stage && els.searchShell) {
    const stageTop = parseFloat(window.getComputedStyle(els.stage).paddingTop) || 0;
    lo = Math.max(SEARCH_OFFSET_MIN, Math.min(0, 64 - stageTop));
    const tabs = els.categoryTabs ? els.categoryTabs.getBoundingClientRect() : null;
    if (tabs && tabs.height) {
      const shellH = els.searchShell.offsetHeight || 56;
      const limit = tabs.top - shellH - stageTop - 90 - 140;
      hi = Math.max(0, Math.min(SEARCH_OFFSET_MAX, Math.floor(limit)));
    }
  }
  return Math.round(clamp(num, lo, Math.max(lo, hi)));
}

/** 把搜索框垂直偏移写入 CSS 变量（通过 margin-top 进入文档流，磁贴面板顶部仍距搜索框 90px）。 */
function applySearchOffset({ persist = true } = {}) {
  const value = clampSearchOffset(ui.searchOffset);
  if (value !== ui.searchOffset) {
    ui.searchOffset = value;
    if (persist) persistUiSoon();
  }
  document.documentElement.style.setProperty('--search-offset', `${value}px`);
}

/** 搜索框位置变化后刷新磁贴网格布局（可用高度变化会改变自动行数）。 */
function refreshHomeLayoutForSearchOffset() {
  const layout = computeNavLayout();
  if (layoutSignature(layout) !== appliedLayoutKey) {
    buildPager();
    renderGrid(false);
  } else {
    layoutGrid(layout);
  }
  syncEditBannerBottom();
}

function onSearchShellPointerDown(event) {
  if (!editMode || event.button !== 0) return;
  if (event.target instanceof Element && event.target.closest('.engine-menu, .suggest-panel')) return;
  if (searchDragState) cancelSearchDrag({ restore: true });
  searchDragState = {
    pointerId: event.pointerId,
    startY: event.clientY,
    startOffset: ui.searchOffset,
    moved: false,
  };
  els.searchShell.classList.add('is-dragging');
  els.body.classList.add('is-search-dragging');
  closeEngineMenu();
  closeSuggestions();
  try {
    els.searchShell.setPointerCapture(event.pointerId);
  } catch (_) {
    /* 忽略不支持指针捕获的环境 */
  }
  event.preventDefault();
}

function onSearchShellPointerMove(event) {
  const state = searchDragState;
  if (!state || event.pointerId !== state.pointerId) return;
  const delta = event.clientY - state.startY;
  if (!state.moved && Math.abs(delta) < 3) return;
  state.moved = true;
  event.preventDefault();
  ui.searchOffset = clampSearchOffset(state.startOffset + delta);
  applySearchOffset({ persist: false });
}

function resetSearchOffset() {
  if (!ui.searchOffset) return;
  ui.searchOffset = 0;
  applySearchOffset({ persist: false });
  persistUiNow();
  refreshHomeLayoutForSearchOffset();
  toast('搜索框位置已复位');
}

function onSearchShellPointerUp(event) {
  const state = searchDragState;
  if (!state || event.pointerId !== state.pointerId) return;
  searchDragState = null;
  els.searchShell.classList.remove('is-dragging');
  els.body.classList.remove('is-search-dragging');
  try {
    els.searchShell.releasePointerCapture(event.pointerId);
  } catch (_) {
    /* 指针捕获可能已自动释放 */
  }
  if (!state.moved) {
    // 未拖动视为点击：300ms 内连续两次点击复位搜索框位置
    const now = window.performance && typeof performance.now === 'function' ? performance.now() : Date.now();
    if (now - searchLastTapAt <= 320) {
      searchLastTapAt = 0;
      resetSearchOffset();
    } else {
      searchLastTapAt = now;
    }
    return;
  }
  searchLastTapAt = 0;
  ui.searchOffset = clampSearchOffset(ui.searchOffset);
  applySearchOffset({ persist: false });
  persistUiNow();
  refreshHomeLayoutForSearchOffset();
  toast(`搜索框位置已调整（${ui.searchOffset >= 0 ? '+' : ''}${ui.searchOffset}px）`);
}

function onSearchShellPointerCancel(event) {
  const state = searchDragState;
  if (!state || event.pointerId !== state.pointerId) return;
  cancelSearchDrag({ restore: true });
}

/** 取消进行中的搜索框拖动（Esc 等场景可恢复到拖动前位置）。 */
function cancelSearchDrag({ restore = true } = {}) {
  const state = searchDragState;
  if (!state) return;
  searchDragState = null;
  if (els.searchShell) els.searchShell.classList.remove('is-dragging');
  if (els.body) els.body.classList.remove('is-search-dragging');
  if (restore) {
    ui.searchOffset = state.startOffset;
    applySearchOffset({ persist: false });
  }
}

function bindSearchOffsetEvents() {
  if (!els.searchShell) return;
  els.searchShell.addEventListener('pointerdown', onSearchShellPointerDown);
  els.searchShell.addEventListener('pointermove', onSearchShellPointerMove);
  els.searchShell.addEventListener('pointerup', onSearchShellPointerUp);
  els.searchShell.addEventListener('pointercancel', onSearchShellPointerCancel);
  // 编辑模式下搜索框仅作为拖动区域，不触发输入框聚焦 / 引擎按钮点击
  els.searchShell.addEventListener(
    'click',
    (event) => {
      if (!editMode) return;
      event.preventDefault();
      event.stopPropagation();
    },
    true,
  );
  document.addEventListener(
    'keydown',
    (event) => {
      if (event.key !== 'Escape' || !searchDragState) return;
      event.preventDefault();
      event.stopPropagation();
      cancelSearchDrag({ restore: true });
    },
    true,
  );
  window.addEventListener('blur', () => cancelSearchDrag({ restore: false }));
}

/* --------------------------- 拖拽排序（首页磁贴 + 网站管理列表） --------------------------- */

function bindSortableEvents() {
  if (els.siteGrid) {
    els.siteGrid.addEventListener('pointerdown', onTilePointerDown);
    els.siteGrid.addEventListener('dragstart', (event) => {
      if (editMode || tileDragState) event.preventDefault();
    });
  }
  window.addEventListener('pointermove', onSortPointerMove, { passive: false });
  window.addEventListener('pointerup', onSortPointerUp);
  window.addEventListener('pointercancel', onSortPointerCancel);
  window.addEventListener('blur', cancelActiveSorts);
  window.addEventListener('resize', cancelActiveSorts);
  // 捕获阶段：拖拽中按 Esc 只取消拖拽，不退出编辑模式
  document.addEventListener(
    'keydown',
    (event) => {
      if (event.key !== 'Escape') return;
      if (tileDragState && tileDragState.dragging) {
        event.preventDefault();
        event.stopPropagation();
        finishTileDrag(true);
      } else if (tableDragState && tableDragState.dragging) {
        event.preventDefault();
        event.stopPropagation();
        finishTableDrag(true);
      }
    },
    true,
  );
  if (els.navTableBody) els.navTableBody.addEventListener('pointerdown', onTablePointerDown);
}

/* ---------- 首页磁贴：编辑模式下拖动排序 ---------- */

function onTilePointerDown(event) {
  suppressGridClick = false;
  if (!editMode || tileDragState || tableDragState) return;
  if (event.pointerType === 'mouse' && event.button !== 0) return;
  if (event.target instanceof Element && event.target.closest('.tile-delete')) return;
  const tile = event.target instanceof Element ? event.target.closest('#siteGrid .tile') : null;
  if (!tile) return;
  const category = navCategories[currentCategory] || navCategories[0];
  if (!category) return;
  const tiles = Array.from(els.siteGrid.querySelectorAll('.tile'));
  if (tiles.length < 2) return;
  tileDragState = {
    pointerId: event.pointerId,
    tile,
    startX: event.clientX,
    startY: event.clientY,
    dragging: false,
    ghost: null,
    categoryId: category.id,
    oldIds: tiles.map((node) => node.dataset.linkId),
  };
}

function beginTileDrag(state, event) {
  const tile = state.tile;
  const rect = tile.getBoundingClientRect();
  state.dragging = true;
  const ghost = tile.cloneNode(true);
  ghost.classList.remove('is-dragging');
  ghost.classList.add('tile-drag-ghost');
  ghost.removeAttribute('href');
  ghost.setAttribute('aria-hidden', 'true');
  ghost.style.left = `${rect.left}px`;
  ghost.style.top = `${rect.top}px`;
  ghost.style.width = `${rect.width}px`;
  ghost.style.height = `${rect.height}px`;
  const tileSize = window.getComputedStyle(tile).getPropertyValue('--tile-size');
  if (tileSize) ghost.style.setProperty('--tile-size', tileSize.trim());
  ghost.style.transform = `translate(${event.clientX - state.startX}px, ${event.clientY - state.startY}px) scale(1.05)`;
  document.body.appendChild(ghost);
  state.ghost = ghost;
  tile.classList.add('is-dragging');
  document.body.classList.add('is-tile-dragging');
  if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
}

const SORT_FLIP_ID = 'sortFlip';
const sortPulseTimers = new WeakMap();

/** 取消尚未结束的换位 FLIP 动画，保证下一次测量基于最终布局位置。 */
function cancelSortFlips(nodes) {
  nodes.forEach((node) => {
    if (typeof node.getAnimations !== 'function') return;
    node.getAnimations().forEach((animation) => {
      if (animation.id === SORT_FLIP_ID) animation.cancel();
    });
  });
}

function snapshotSortRects(nodes) {
  const map = new Map();
  nodes.forEach((node) => map.set(node, node.getBoundingClientRect()));
  return map;
}

/** 换位 FLIP：按拖拽前的快照与插入后的位置差，让所有被挤动 / 换位的元素平滑滑到新位置。 */
function animateSortFlip(nodes, beforeRects, onMoved) {
  if (reducedMotion()) return;
  nodes.forEach((node) => {
    const before = beforeRects.get(node);
    if (!before) return;
    const after = node.getBoundingClientRect();
    const dx = before.left - after.left;
    const dy = before.top - after.top;
    if (Math.abs(dx) < 0.5 && Math.abs(dy) < 0.5) return;
    if (typeof node.animate === 'function') {
      node.animate(
        [{ transform: `translate(${dx}px, ${dy}px)` }, { transform: 'translate(0px, 0px)' }],
        { duration: 260, easing: 'cubic-bezier(0.2, 0.8, 0.2, 1)', id: SORT_FLIP_ID },
      );
    }
    if (typeof onMoved === 'function') onMoved(node);
  });
}

/** 给换位 / 落位元素临时加动画类，到时自动移除。 */
function pulseSwapClass(node, className = 'is-swapping', duration = 400) {
  if (!node || reducedMotion()) return;
  node.classList.remove(className);
  void node.offsetWidth; // 让重复触发的 CSS 动画从头播放
  node.classList.add(className);
  const prev = sortPulseTimers.get(node);
  if (prev) window.clearTimeout(prev);
  sortPulseTimers.set(
    node,
    window.setTimeout(() => {
      node.classList.remove(className);
      sortPulseTimers.delete(node);
    }, duration),
  );
}

/** 网站管理列表行换位 / 落位时的高亮波纹与轻微弹跳（WAAPI，避开 tr 自带的入场动画）。 */
function flashNavRow(node, kind = 'swap') {
  if (!node || reducedMotion() || typeof node.animate !== 'function') return;
  node.getAnimations().forEach((animation) => {
    if (animation.id === 'rowFlash' || animation.id === 'rowDropBounce') animation.cancel();
  });
  const drop = kind === 'drop';
  node.animate(
    [
      { backgroundColor: `rgba(58, 134, 255, ${drop ? 0.34 : 0.2})` },
      { backgroundColor: 'rgba(58, 134, 255, 0.09)', offset: 0.55 },
      { backgroundColor: 'rgba(58, 134, 255, 0)' },
    ],
    { duration: drop ? 520 : 380, easing: 'ease-out', id: 'rowFlash' },
  );
  if (drop) {
    node.animate(
      [
        { transform: 'translateY(0px) scale(1)' },
        { transform: 'translateY(-3px) scale(1.006)', offset: 0.35 },
        { transform: 'translateY(0px) scale(1)' },
      ],
      { duration: 420, easing: 'cubic-bezier(0.2, 0.8, 0.2, 1)', id: 'rowDropBounce' },
    );
  }
}

function pulseTileLanding(linkId) {
  if (!els.siteGrid || !linkId) return;
  const tile = Array.from(els.siteGrid.querySelectorAll('.tile')).find((node) => node.dataset.linkId === linkId);
  if (tile) pulseSwapClass(tile, 'is-dropped', 560);
}

function pulseEngineRowDrop(engineId) {
  if (!els.engineManageList || !engineId) return;
  const row = Array.from(els.engineManageList.querySelectorAll('.engine-manage-row')).find(
    (node) => node.dataset.engineId === engineId,
  );
  if (row) pulseSwapClass(row, 'is-dropped', 560);
}

function pulseNavRowDrop(linkId) {
  if (!els.navTableBody || !linkId) return;
  const row = Array.from(els.navTableBody.querySelectorAll('tr[data-link-id]')).find(
    (node) => node.dataset.linkId === linkId,
  );
  if (row) flashNavRow(row, 'drop');
}

/** 根据指针位置把被拖磁贴插入网格中的对应行 / 列（按最近行 + 行内水平中线确定插入点）。 */
function reorderTileAtPoint(state, px, py) {
  const tile = state.tile;
  const allTiles = Array.from(els.siteGrid.querySelectorAll('.tile'));
  const items = allTiles.filter((node) => node !== tile);
  if (!items.length) return;
  cancelSortFlips(allTiles);
  const beforeRects = snapshotSortRects(allTiles);
  const rows = [];
  items.forEach((node) => {
    const rect = node.getBoundingClientRect();
    let row = rows.find((item) => Math.abs(item.top - rect.top) < 8);
    if (!row) {
      row = { top: rect.top, items: [] };
      rows.push(row);
    }
    row.items.push({ node, rect });
  });
  rows.sort((a, b) => a.top - b.top);
  rows.forEach((row) => row.items.sort((a, b) => a.rect.left - b.rect.left));
  let bestRow = rows[0];
  let bestDist = Infinity;
  rows.forEach((row) => {
    const sample = row.items[0].rect;
    const dist = Math.abs(py - (sample.top + sample.height / 2));
    if (dist < bestDist) {
      bestDist = dist;
      bestRow = row;
    }
  });
  let beforeNode = null;
  for (const item of bestRow.items) {
    const cx = item.rect.left + item.rect.width / 2;
    if (px < cx) {
      beforeNode = item.node;
      break;
    }
  }
  let changed = false;
  if (beforeNode) {
    if (tile.nextElementSibling !== beforeNode) {
      els.siteGrid.insertBefore(tile, beforeNode);
      changed = true;
    }
  } else {
    const last = bestRow.items[bestRow.items.length - 1].node;
    if (last.nextElementSibling !== tile) {
      els.siteGrid.insertBefore(tile, last.nextElementSibling);
      changed = true;
    }
  }
  if (!changed) return;
  animateSortFlip(allTiles, beforeRects, (node) => pulseSwapClass(node, 'is-swapping', 400));
  pulseSwapClass(tile, 'is-swapping', 400);
}

function finishTileDrag(cancelled) {
  const state = tileDragState;
  tileDragState = null;
  if (!state || !state.dragging) return;
  const linkId = state.tile.dataset.linkId || '';
  if (state.ghost) state.ghost.remove();
  state.tile.classList.remove('is-dragging');
  document.body.classList.remove('is-tile-dragging');
  suppressGridClick = true;
  window.setTimeout(() => {
    suppressGridClick = false;
  }, 350);
  if (cancelled) {
    renderGrid(false);
    return;
  }
  const newIds = Array.from(els.siteGrid.querySelectorAll('.tile')).map((node) => node.dataset.linkId);
  if (state.oldIds.join('|') === newIds.join('|')) {
    pulseTileLanding(linkId);
    return;
  }
  const ordered = buildReorderedCategoryIds(state.categoryId, state.oldIds, newIds);
  if (!ordered) {
    renderGrid(false);
    return;
  }
  commitCategoryOrder(state.categoryId, ordered).then((saved) => {
    if (saved) pulseTileLanding(linkId);
  });
}

/* ---------- 设置中心 · 网站管理：拖动行首手柄调整顺序 ---------- */

function onTablePointerDown(event) {
  if (tableDragState || tileDragState) return;
  if (event.pointerType === 'mouse' && event.button !== 0) return;
  const handle = event.target instanceof Element ? event.target.closest('.nav-drag-handle') : null;
  if (!handle || !els.navTableBody) return;
  const row = handle.closest('tr[data-link-id]');
  if (!row || !els.navTableBody.contains(row)) return;
  const categoryId = row.dataset.categoryId || '';
  const rows = Array.from(els.navTableBody.querySelectorAll('tr[data-link-id]')).filter(
    (item) => (item.dataset.categoryId || '') === categoryId,
  );
  if (rows.length < 2) return;
  event.preventDefault();
  tableDragState = {
    pointerId: event.pointerId,
    row,
    startY: event.clientY,
    dragging: false,
    categoryId,
    oldIds: rows.map((item) => item.dataset.linkId),
  };
}

function reorderTableRowAtPoint(state, py) {
  const allRows = Array.from(els.navTableBody.querySelectorAll('tr[data-link-id]'));
  const rows = allRows.filter(
    (item) => item !== state.row && item.dataset.categoryId === state.categoryId,
  );
  if (!rows.length) return;
  cancelSortFlips(allRows);
  const beforeRects = snapshotSortRects(allRows);
  let target = null;
  let best = Infinity;
  rows.forEach((item) => {
    const rect = item.getBoundingClientRect();
    const dist = Math.abs(py - (rect.top + rect.height / 2));
    if (dist < best) {
      best = dist;
      target = item;
    }
  });
  if (!target) return;
  const rect = target.getBoundingClientRect();
  const after = py > rect.top + rect.height / 2;
  let changed = false;
  if (after) {
    if (state.row.previousElementSibling !== target) {
      target.after(state.row);
      changed = true;
    }
  } else if (target.previousElementSibling !== state.row) {
    target.before(state.row);
    changed = true;
  }
  if (!changed) return;
  animateSortFlip(allRows, beforeRects, (node) => flashNavRow(node, 'swap'));
  flashNavRow(state.row, 'swap');
}

function finishTableDrag(cancelled) {
  const state = tableDragState;
  tableDragState = null;
  if (!state || !state.dragging) return;
  const linkId = state.row.dataset.linkId || '';
  state.row.classList.remove('is-dragging');
  document.body.classList.remove('is-row-dragging');
  if (cancelled) {
    renderNavAdminPanel();
    return;
  }
  const newIds = Array.from(els.navTableBody.querySelectorAll('tr[data-link-id]'))
    .filter((item) => item.dataset.categoryId === state.categoryId)
    .map((item) => item.dataset.linkId);
  if (state.oldIds.join('|') === newIds.join('|')) {
    flashNavRow(state.row, 'drop');
    return;
  }
  const ordered = buildReorderedCategoryIds(state.categoryId, state.oldIds, newIds);
  if (!ordered) {
    renderNavAdminPanel();
    return;
  }
  commitCategoryOrder(state.categoryId, ordered).then((saved) => {
    if (saved) pulseNavRowDrop(linkId);
  });
  toast('已调整站点顺序');
}

/* ---------- 通用指针事件分发 ---------- */

function onSortPointerMove(event) {
  if (tileDragState && event.pointerId === tileDragState.pointerId) {
    const state = tileDragState;
    const dx = event.clientX - state.startX;
    const dy = event.clientY - state.startY;
    if (!state.dragging) {
      if (Math.hypot(dx, dy) < 6) return;
      if (!editMode || !state.tile.isConnected) {
        tileDragState = null;
        return;
      }
      beginTileDrag(state, event);
    }
    event.preventDefault();
    if (state.ghost) state.ghost.style.transform = `translate(${dx}px, ${dy}px) scale(1.05)`;
    reorderTileAtPoint(state, event.clientX, event.clientY);
    return;
  }
  if (tableDragState && event.pointerId === tableDragState.pointerId) {
    const state = tableDragState;
    if (!state.dragging) {
      if (Math.abs(event.clientY - state.startY) < 4) return;
      if (!state.row.isConnected) {
        tableDragState = null;
        return;
      }
      state.dragging = true;
      state.row.classList.add('is-dragging');
      document.body.classList.add('is-row-dragging');
    }
    event.preventDefault();
    reorderTableRowAtPoint(state, event.clientY);
  }
}

function onSortPointerUp(event) {
  if (tileDragState && event.pointerId === tileDragState.pointerId) finishTileDrag(false);
  if (tableDragState && event.pointerId === tableDragState.pointerId) finishTableDrag(false);
}

function onSortPointerCancel(event) {
  if (tileDragState && event.pointerId === tileDragState.pointerId) finishTileDrag(true);
  if (tableDragState && event.pointerId === tableDragState.pointerId) finishTableDrag(true);
}

function cancelActiveSorts() {
  if (tileDragState) {
    if (tileDragState.dragging) finishTileDrag(true);
    else tileDragState = null;
  }
  if (tableDragState) {
    if (tableDragState.dragging) finishTableDrag(true);
    else tableDragState = null;
  }
}

function enterEditMode() {
  if (drawerOpen) return;
  if (editMode) return;
  closeContextMenu();
  closeEngineMenu();
  closeSuggestions();
  editMode = true;
  syncEditBannerBottom();
  els.body.classList.add('is-editing');
  els.editBanner.hidden = false;
  revealNavBody();
}

function exitEditMode({ silent = false } = {}) {
  if (!editMode) return;
  cancelSearchDrag({ restore: false });
  closeNavDeleteConfirm(false, { restoreFocus: false });
  editMode = false;
  els.body.classList.remove('is-editing');
  els.editBanner.hidden = true;
  if (!silent) toast('已退出编辑模式');
}

function onGridClick(event) {
  if (suppressGridClick) {
    event.preventDefault();
    event.stopPropagation();
    return;
  }
  const tile = event.target instanceof Element ? event.target.closest('#siteGrid .tile') : null;
  if (!tile) return;
  const linkId = tile.dataset.linkId;
  if (event.target.closest('.tile-delete')) {
    event.preventDefault();
    event.stopPropagation();
    deleteLinkById(linkId);
    return;
  }
  if (editMode) {
    event.preventDefault();
    event.stopPropagation();
    openLinkEditor(linkId);
  }
}

/**
 * 编辑模式下点击空白处退出编辑模式。
 * 磁贴、底部提示条、右键菜单、分页/分类导航、搜索框、弹窗与设置中心属于交互区域，不在此退出。
 */
function onDocumentClickExitEdit(event) {
  if (!editMode) return;
  const target = event.target instanceof Element ? event.target : null;
  if (!target) return;
  // 分页圆点点击后会重建分页按钮，原目标从文档移除，此时不应视为“点击空白处”
  if (!target.isConnected) return;
  const interactive = target.closest(
    '#siteGrid .tile, #editBanner, #contextMenu, .pager, .category-tabs, #searchShell, .admin, .drawer-backdrop, #linkEditor, #navDeleteConfirm, .modal-backdrop, .toast',
  );
  if (interactive) return;
  exitEditMode();
}

/* ------------------------ 全屏时钟与日历（沉浸式界面） ------------------------ */

const CLOCK_PREF_KEY = 'inewtab.clockPrefs.v1';
// 倒计时结束声音（5 种可选，包含关闭）：关闭 / 清脆叮咚（默认）/ 经典闹铃 / 钟声回响 / 电子提示
const TIMER_SOUND_OPTIONS = [
  { id: 'off', label: '关闭' },
  { id: 'crisp', label: '清脆叮咚' },
  { id: 'alarm', label: '经典闹铃' },
  { id: 'bell', label: '钟声回响' },
  { id: 'beep', label: '电子提示' },
];
const TIMER_SOUND_IDS = TIMER_SOUND_OPTIONS.map((item) => item.id);
const TIMER_SOUND_DEFAULT = 'crisp';
// 每种声音的音符表：[频率(Hz), 起始偏移(秒), 持续时长(秒), 波形, 峰值音量]
const TIMER_SOUND_NOTES = {
  crisp: [
    [880, 0, 0.55, 'sine', 0.22],
    [1318.5, 0.16, 0.7, 'sine', 0.18],
    [1760, 0.32, 0.55, 'sine', 0.09],
    [880, 0.9, 0.55, 'sine', 0.18],
    [1318.5, 1.06, 0.75, 'sine', 0.15],
  ],
  alarm: [
    [880, 0, 0.14, 'square', 0.11], [660, 0.16, 0.14, 'square', 0.11],
    [880, 0.32, 0.14, 'square', 0.11], [660, 0.48, 0.14, 'square', 0.11],
    [880, 0.64, 0.14, 'square', 0.11], [660, 0.8, 0.14, 'square', 0.11],
    [880, 0.96, 0.2, 'square', 0.11],
  ],
  bell: [
    [220, 0, 1.6, 'sine', 0.24], [440, 0, 1.35, 'sine', 0.11], [660, 0, 1.0, 'sine', 0.05],
    [220, 1.15, 1.8, 'sine', 0.2], [440, 1.15, 1.5, 'sine', 0.09], [660, 1.15, 1.1, 'sine', 0.04],
  ],
  beep: [
    [1000, 0, 0.12, 'square', 0.11],
    [1000, 0.2, 0.12, 'square', 0.11],
    [1000, 0.4, 0.12, 'square', 0.11],
    [1000, 0.6, 0.2, 'square', 0.12],
  ],
};
function normalizeTimerSound(raw) {
  return TIMER_SOUND_IDS.includes(raw) ? raw : TIMER_SOUND_DEFAULT;
}
let timerSoundCtx = null;

function getTimerSoundContext() {
  try {
    const Ctor = window.AudioContext || window.webkitAudioContext;
    if (!Ctor) return null;
    if (!timerSoundCtx) timerSoundCtx = new Ctor();
    if (timerSoundCtx.state === 'suspended') {
      const resumed = timerSoundCtx.resume();
      if (resumed && typeof resumed.catch === 'function') resumed.catch(() => {});
    }
    return timerSoundCtx;
  } catch (_) {
    return null;
  }
}

/** 播放倒计时结束声音；soundId 为 off 或未知时不播放并返回 false。 */
function playTimerFinishSound(soundId = clockPrefs.timerSound) {
  const id = normalizeTimerSound(soundId);
  if (id === 'off') return false;
  const notes = TIMER_SOUND_NOTES[id];
  if (!notes) return false;
  const ctx = getTimerSoundContext();
  if (!ctx) return false;
  try {
    const base = (Number(ctx.currentTime) || 0) + 0.03;
    notes.forEach(([freq, offset, duration, type, volume]) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      const startAt = base + offset;
      const endAt = startAt + duration;
      osc.frequency.setValueAtTime(freq, startAt);
      gain.gain.setValueAtTime(0.0001, startAt);
      gain.gain.exponentialRampToValueAtTime(volume, startAt + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, endAt);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(startAt);
      osc.stop(endAt + 0.03);
    });
  } catch (_) {
    return false;
  }
  return true;
}

// ---------- 倒计时结束循环提示音：把单个提示音节奏渲染为循环缓冲，按 3 轮时间轴调度 ----------
const TIMER_SOUND_PATTERN_GAP_SEC = 0.25;
const timerAlertPatternCache = new Map(); // `${soundId}@${sampleRate}` -> { buffer, patternSec }

/** 单个提示音节奏的时长（秒）：最后一音符结束 + 间隔。 */
function timerSoundPatternSeconds(id) {
  const notes = TIMER_SOUND_NOTES[id] || [];
  let end = 0;
  notes.forEach(([, offset, duration]) => {
    end = Math.max(end, offset + duration);
  });
  return end + TIMER_SOUND_PATTERN_GAP_SEC;
}

/** 用 PCM 合成单个节奏的循环缓冲（等效于 playTimerFinishSound 的波形与包络）。 */
function buildTimerAlertPatternBuffer(ctx, id) {
  const notes = TIMER_SOUND_NOTES[id];
  if (!notes) return null;
  const rate = ctx.sampleRate || 44100;
  const cacheKey = `${id}@${rate}`;
  if (timerAlertPatternCache.has(cacheKey)) return timerAlertPatternCache.get(cacheKey);
  const patternSec = timerSoundPatternSeconds(id);
  const length = Math.max(1, Math.ceil(patternSec * rate));
  let buffer;
  try {
    buffer = ctx.createBuffer(1, length, rate);
  } catch (_) {
    return null;
  }
  const data = buffer.getChannelData(0);
  notes.forEach(([freq, offset, duration, type, volume]) => {
    const start = Math.floor(offset * rate);
    const count = Math.min(length - start, Math.floor(duration * rate));
    if (count <= 0) return;
    const attack = Math.max(1, Math.floor(0.02 * rate));
    const twoPiF = (Math.PI * 2 * freq) / rate;
    for (let i = 0; i < count; i += 1) {
      let env;
      if (i < attack) {
        env = 0.0001 + (volume - 0.0001) * (i / attack);
      } else {
        const decayPos = (i - attack) / Math.max(1, count - attack);
        env = volume * Math.pow(0.0001 / volume, decayPos);
      }
      const wave = Math.sin(twoPiF * i);
      const sample = type === 'square' ? (wave >= 0 ? 1 : -1) : wave;
      data[start + i] += sample * env;
    }
  });
  const entry = { buffer, patternSec };
  timerAlertPatternCache.set(cacheKey, entry);
  return entry;
}

/** 按 3 轮提醒时间轴（每轮连续播放 1 分钟、间隔 5 分钟）调度提示音；返回可随时停止的句柄。 */
function startTimerAlertSoundTimeline(soundId, finishedAt, now = Date.now()) {
  const id = normalizeTimerSound(soundId);
  if (id === 'off') return null;
  const ctx = getTimerSoundContext();
  if (!ctx) return null;
  const pattern = buildTimerAlertPatternBuffer(ctx, id);
  if (!pattern) return null;
  try {
    const baseCtxTime = (Number(ctx.currentTime) || 0) + 0.03;
    const master = ctx.createGain();
    master.gain.setValueAtTime(1, ctx.currentTime);
    master.connect(ctx.destination);
    const sources = [];
    const patternMs = pattern.patternSec * 1000;
    for (let round = 0; round < TIMER_ALERT_ROUND_COUNT; round += 1) {
      const roundStart = finishedAt + round * TIMER_ALERT_ROUND_MS;
      const roundEnd = roundStart + TIMER_ALERT_PLAY_MS;
      if (roundEnd <= now) continue;
      const beginAt = Math.max(roundStart, now);
      const startCtx = baseCtxTime + (beginAt - now) / 1000;
      const endCtx = baseCtxTime + (roundEnd - now) / 1000;
      const source = ctx.createBufferSource();
      source.buffer = pattern.buffer;
      source.loop = true;
      source.connect(master);
      // 若本轮已播放了一部分（新标签页接管 / 恢复），从对应节奏位置继续
      const offsetSec = ((beginAt - roundStart) % patternMs) / 1000;
      source.start(startCtx, offsetSec);
      source.stop(endCtx);
      sources.push(source);
    }
    if (!sources.length) {
      try {
        master.disconnect();
      } catch (_) {
        /* 忽略 */
      }
      return null;
    }
    let stopped = false;
    return {
      stop() {
        if (stopped) return;
        stopped = true;
        try {
          const t = ctx.currentTime;
          master.gain.cancelScheduledValues(t);
          if (typeof master.gain.cancelAndHoldAtTime === 'function') {
            master.gain.cancelAndHoldAtTime(t);
          } else {
            master.gain.setValueAtTime(master.gain.value || 0, t);
          }
          master.gain.linearRampToValueAtTime(0, t + 0.04);
          sources.forEach((source) => {
            try {
              source.stop(t + 0.06);
            } catch (_) {
              /* 已停止时忽略 */
            }
          });
          window.setTimeout(() => {
            try {
              sources.forEach((source) => source.disconnect());
              master.disconnect();
            } catch (_) {
              /* 忽略 */
            }
          }, 140);
        } catch (_) {
          /* 忽略 */
        }
      },
    };
  } catch (_) {
    return null;
  }
}

/** 同步「倒计时结束声音」下拉框。 */
function renderClockTimerSoundUi() {
  if (!els.timerSoundSelect) return;
  els.timerSoundSelect.value = normalizeTimerSound(clockPrefs.timerSound);
}

/** 设置倒计时结束声音：保存并即时试听（选择关闭时不播放）。 */
function setClockTimerSound(raw) {
  const next = normalizeTimerSound(raw);
  if (clockPrefs.timerSound === next) {
    renderClockTimerSoundUi();
    return;
  }
  clockPrefs.timerSound = next;
  saveClockPrefs();
  renderClockTimerSoundUi();
  if (next !== 'off') playTimerFinishSound(next);
  const item = TIMER_SOUND_OPTIONS.find((entry) => entry.id === next);
  toast(next === 'off' ? '已关闭倒计时结束声音' : `倒计时结束声音已设为「${item ? item.label : next}」`);
}
const WEEKDAY_FULL = ['星期日', '星期一', '星期二', '星期三', '星期四', '星期五', '星期六'];

// 计时器快捷键：开始（默认 Space）/ 分段（默认 Enter）/ 结束（默认 Del）
const TIMER_KEY_ACTIONS = ['start', 'lap', 'end'];
const TIMER_KEY_DEFAULTS = Object.freeze({ start: 'Space', lap: 'Enter', end: 'Delete' });
const TIMER_KEY_ACTION_LABELS = { start: '开始', lap: '分段', end: '结束' };
const TIMER_KEY_IGNORED = new Set([
  'Escape', 'Esc', 'Shift', 'Control', 'Alt', 'Meta', 'CapsLock', 'Tab', 'OS', 'AltGraph', 'Dead', 'Process', 'Unidentified',
]);

/** 把保存的按键值规范化为内部标识（Space / Enter / Delete / KeyA / Digit1…）。 */
function normalizeClockTimerBinding(raw) {
  const value = String(raw == null ? '' : raw).trim();
  if (!value) return '';
  if (value === ' ' || value === 'Space' || value === 'Spacebar') return 'Space';
  if (value === 'Enter' || value === 'NumpadEnter') return 'Enter';
  if (value === 'Delete' || value === 'Del' || value === 'Backspace') return 'Delete';
  if (TIMER_KEY_IGNORED.has(value)) return '';
  return value.slice(0, 32);
}

function normalizeClockTimerKeys(raw) {
  const source = raw && typeof raw === 'object' ? raw : {};
  const keys = {};
  const used = new Set();
  TIMER_KEY_ACTIONS.forEach((action) => {
    const value = normalizeClockTimerBinding(source[action]);
    if (value && !used.has(value)) {
      keys[action] = value;
      used.add(value);
    }
  });
  TIMER_KEY_ACTIONS.forEach((action) => {
    if (keys[action]) return;
    let fallback = TIMER_KEY_DEFAULTS[action];
    if (used.has(fallback)) {
      fallback = TIMER_KEY_ACTIONS.map((a) => TIMER_KEY_DEFAULTS[a]).find((v) => !used.has(v)) || fallback;
    }
    keys[action] = fallback;
    used.add(fallback);
  });
  return keys;
}

/** 从键盘事件提取可绑定标识；修饰键组合 / Esc / Tab 等返回空字符串。 */
function timerBindingFromEvent(event) {
  if (!event) return '';
  const key = typeof event.key === 'string' ? event.key : '';
  const code = typeof event.code === 'string' ? event.code : '';
  if (event.ctrlKey || event.metaKey || event.altKey) return '';
  if (code === 'Space' || key === ' ' || key === 'Spacebar') return 'Space';
  if (code === 'Enter' || code === 'NumpadEnter' || key === 'Enter') return 'Enter';
  if (code === 'Delete' || code === 'Backspace' || key === 'Delete' || key === 'Backspace') return 'Delete';
  if (!key && !code) return '';
  if (TIMER_KEY_IGNORED.has(key)) return '';
  if (code) return code;
  if (key.length === 1) {
    if (/[a-z]/i.test(key)) return `Key${key.toUpperCase()}`;
    if (/[0-9]/.test(key)) return `Digit${key}`;
  }
  return '';
}

function formatTimerKeyLabel(binding) {
  const value = String(binding || '');
  if (value === 'Space') return 'Space';
  if (value === 'Enter') return 'Enter';
  if (value === 'Delete') return 'Del';
  const arrows = { ArrowUp: '↑', ArrowDown: '↓', ArrowLeft: '←', ArrowRight: '→' };
  if (arrows[value]) return arrows[value];
  let match = /^Key([A-Z])$/.exec(value);
  if (match) return match[1];
  match = /^Digit(\d)$/.exec(value);
  if (match) return match[1];
  match = /^Numpad(.+)$/.exec(value);
  if (match) return `Num ${match[1]}`;
  return value || '—';
}
// 表盘仅保留“翻页 / 表盘”两种；背景固定黑色，不含配色、造型选项
const CLOCK_STYLES = [
  { id: 'flip', label: '翻页' },
  { id: 'analog', label: '表盘' },
];

let clockViewOpen = false;
let calendarViewOpen = false;
let calendarViewYear = new Date().getFullYear();
let calendarViewMonth = new Date().getMonth();
// 通过「跳转」指定的日期（YYYY-MM-DD），仅用于高亮该日期格；切月 / 回今天 / 重开日历时清空
let calendarSelectedKey = '';
let calendarJumpOpen = false;
let calendarJumpMode = 'solar'; // 'solar' 阳历 | 'lunar' 农历
// 切月翻页动画运行状态（同一时间仅保留一层翻页遮罩）
let calendarTurnState = null;
let immersionClosing = false;
let immersionSession = 0;
let immersionOpenTimer = 0;
let pendingImmersionFinish = null; // 关闭过渡的收尾函数（供重新打开/页面重新可见时取消或立即收尾）
let immersionReturnFocus = null;
let escArmed = false;
let escArmedAt = 0;
let escArmTimer = null;
let clockFullscreenIgnoreExit = false;
let clockViewMode = 'time'; // 'time' 时间显示 | 'timer' 计时器（仅页面会话内保持）

function loadClockPrefs() {
  const defaults = { style: 'flip', defaultView: 'time', timerKeys: normalizeClockTimerKeys(null), timerSound: TIMER_SOUND_DEFAULT };
  try {
    const raw = JSON.parse(localStorage.getItem(CLOCK_PREF_KEY) || 'null');
    if (!raw || typeof raw !== 'object') return defaults;
    return {
      // 旧版曾保存数字 / 数码 / 海报等样式，加载时统一回退到「翻页」
      style: CLOCK_STYLES.some((item) => item.id === raw.style) ? raw.style : defaults.style,
      // 点击首页时间后默认打开的全屏页面：'time' 翻页时钟 | 'timer' 计时器
      defaultView: raw.defaultView === 'timer' ? 'timer' : 'time',
      // 计时器快捷键：开始 / 分段 / 结束
      timerKeys: normalizeClockTimerKeys(raw.timerKeys),
      // 倒计时结束声音：关闭 / 清脆叮咚（默认）/ 经典闹铃 / 钟声回响 / 电子提示
      timerSound: normalizeTimerSound(raw.timerSound),
    };
  } catch (_) {
    return defaults;
  }
}

let clockPrefs = loadClockPrefs();

function saveClockPrefs() {
  try {
    localStorage.setItem(CLOCK_PREF_KEY, JSON.stringify(clockPrefs));
  } catch (_) {
    /* 本地存储不可用时仅本次生效 */
  }
}

/** 设置「页面工具 - 时钟」的默认打开页面：翻页时钟 / 计时器。 */
function setClockDefaultView(raw) {
  const next = raw === 'timer' ? 'timer' : 'time';
  if (clockPrefs.defaultView === next) return;
  clockPrefs.defaultView = next;
  saveClockPrefs();
}

let timerKeyCaptureAction = '';

function timerKeyButtonFor(action) {
  if (action === 'start') return els.timerKeyStartBtn;
  if (action === 'lap') return els.timerKeyLapBtn;
  if (action === 'end') return els.timerKeyEndBtn;
  return null;
}

function renderClockTimerKeyUi() {
  TIMER_KEY_ACTIONS.forEach((action) => {
    const btn = timerKeyButtonFor(action);
    if (!btn) return;
    const capturing = timerKeyCaptureAction === action;
    const binding = clockPrefs.timerKeys[action];
    const label = formatTimerKeyLabel(binding);
    const actionLabel = TIMER_KEY_ACTION_LABELS[action];
    btn.textContent = capturing ? '请按新按键…' : label;
    btn.classList.toggle('is-capturing', capturing);
    btn.setAttribute('aria-pressed', String(capturing));
    btn.title = capturing
      ? '按下新按键完成绑定，按 Esc 取消'
      : `当前按键：${label}，点击后按下新按键重新绑定`;
    btn.setAttribute('aria-label', capturing
      ? `${actionLabel}快捷键，正在等待按下新按键，按 Esc 取消`
      : `${actionLabel}快捷键，当前 ${label}，点击后按下新按键重新绑定`);
  });
}

function stopClockTimerKeyCapture() {
  if (!timerKeyCaptureAction) return;
  timerKeyCaptureAction = '';
  renderClockTimerKeyUi();
}

function beginClockTimerKeyCapture(action) {
  if (!TIMER_KEY_ACTIONS.includes(action)) return;
  timerKeyCaptureAction = timerKeyCaptureAction === action ? '' : action;
  renderClockTimerKeyUi();
  if (timerKeyCaptureAction) {
    const btn = timerKeyButtonFor(action);
    if (btn) btn.focus({ preventScroll: true });
  }
}

function setClockTimerKey(action, rawBinding) {
  if (!Object.prototype.hasOwnProperty.call(TIMER_KEY_DEFAULTS, action)) return;
  const binding = normalizeClockTimerBinding(rawBinding);
  if (!binding) {
    renderClockTimerKeyUi();
    return;
  }
  const keys = clockPrefs.timerKeys;
  const previous = keys[action];
  if (previous === binding) {
    renderClockTimerKeyUi();
    return;
  }
  const conflict = TIMER_KEY_ACTIONS.find((other) => other !== action && keys[other] === binding);
  if (conflict) keys[conflict] = previous;
  keys[action] = binding;
  saveClockPrefs();
  renderClockTimerKeyUi();
  if (clockViewOpen) setEscHints(escArmed);
  const label = formatTimerKeyLabel(binding);
  toast(conflict
    ? `已绑定 ${TIMER_KEY_ACTION_LABELS[action]}：${label}（与「${TIMER_KEY_ACTION_LABELS[conflict]}」互换）`
    : `已绑定 ${TIMER_KEY_ACTION_LABELS[action]}：${label}`);
}

function resetClockTimerKeys() {
  timerKeyCaptureAction = '';
  clockPrefs.timerKeys = normalizeClockTimerKeys(null);
  saveClockPrefs();
  renderClockTimerKeyUi();
  if (clockViewOpen) setEscHints(escArmed);
  toast('已恢复默认计时器快捷键');
}

function applyClockPrefs({ force = false } = {}) {
  if (!els.clockStage) return;
  const style = CLOCK_STYLES.find((item) => item.id === clockPrefs.style) || CLOCK_STYLES[0];
  clockPrefs.style = style.id;
  els.clockStage.dataset.style = style.id;
  els.clockStyleTabs.forEach((tab) => {
    const active = tab.dataset.clockStyle === style.id;
    tab.classList.toggle('is-active', active);
    tab.setAttribute('aria-selected', String(active));
    tab.tabIndex = active ? 0 : -1;
  });
  updateClockModeUi();
  updateClockOverlay(new Date(), force);
}

/* ---------- 翻页卡片：真实翻页（上半叶片向下翻开，下半叶片落下） ---------- */

const FLIP_DURATION_MS = 430; // 略大于 CSS 动画 0.42s，用于动画结束后的收尾
const flipCardStates = new WeakMap();
const flipCards = { clock: {} };
let flipCardsReady = false;

function prepareFlipCard(card) {
  if (!card) return null;
  const existing = flipCardStates.get(card);
  if (existing) return existing;
  const seed = card.querySelector('.flip-num');
  const initial = seed && seed.textContent.trim() ? seed.textContent.trim() : '00';
  const makeLayer = (className) => {
    const layer = document.createElement('div');
    layer.className = `flip-layer ${className}`;
    const digit = document.createElement('span');
    digit.className = 'flip-digit';
    digit.textContent = initial;
    layer.appendChild(digit);
    return { layer, digit };
  };
  const topStatic = makeLayer('flip-half top');
  const bottomStatic = makeLayer('flip-half bottom');
  const topFlap = makeLayer('flip-flap top');
  const bottomFlap = makeLayer('flip-flap bottom');
  card.replaceChildren(topStatic.layer, bottomStatic.layer, topFlap.layer, bottomFlap.layer);
  card.setAttribute('aria-hidden', 'true');
  const state = {
    card,
    topStatic: topStatic.digit,
    bottomStatic: bottomStatic.digit,
    topFlap: topFlap.digit,
    bottomFlap: bottomFlap.digit,
    value: initial,
    finishTimer: 0,
  };
  flipCardStates.set(card, state);
  return state;
}

function prepareFlipCards() {
  if (flipCardsReady) return;
  flipCardsReady = true;
  ['hours', 'minutes', 'seconds'].forEach((unit) => {
    flipCards.clock[unit] = els.clockView ? els.clockView.querySelector(`.flip-clock .flip-card[data-unit="${unit}"]`) : null;
    prepareFlipCard(flipCards.clock[unit]);
  });
}

function syncFlipCardLayers(state, value) {
  state.topStatic.textContent = value;
  state.bottomStatic.textContent = value;
  state.topFlap.textContent = value;
  state.bottomFlap.textContent = value;
}

/**
 * 设置翻页卡片数字。切换时：
 * - 上半静态层立即换成新数字（被旧数字上半叶片遮住，叶片翻开后露出）；
 * - 下半静态层保留旧数字，直到新数字下半叶片旋转落下覆盖；
 * - 翻转结束后四层统一为新数字，卡片回到静止状态。
 */
function setFlipCardValue(card, value, { animate = true } = {}) {
  const state = prepareFlipCard(card);
  if (!state) return;
  const next = String(value);
  if (state.value === next) return;
  const prev = state.value;
  state.value = next;
  if (state.finishTimer) {
    window.clearTimeout(state.finishTimer);
    state.finishTimer = 0;
    state.card.classList.remove('is-flipping');
  }
  const canAnimate = animate && !reducedMotion() && state.card.offsetParent !== null;
  if (!canAnimate) {
    syncFlipCardLayers(state, next);
    return false;
  }
  state.topStatic.textContent = next;
  state.bottomStatic.textContent = prev;
  state.topFlap.textContent = prev;
  state.bottomFlap.textContent = next;
  state.card.classList.remove('is-flipping');
  void state.card.offsetWidth;
  state.card.classList.add('is-flipping');
  state.finishTimer = window.setTimeout(() => {
    state.finishTimer = 0;
    state.card.classList.remove('is-flipping');
    state.topFlap.textContent = next;
    state.bottomFlap.textContent = next;
    state.bottomStatic.textContent = next;
  }, FLIP_DURATION_MS);
  return true;
}

function updateClockOverlay(now = new Date(), force = false) {
  if (!els.clockStage) return;
  prepareFlipCards();
  const h24 = now.getHours();
  const minutes = now.getMinutes();
  const seconds = now.getSeconds();
  const hh = pad2(h24);
  const mm = pad2(minutes);
  const ss = pad2(seconds);
  const setText = (node, value) => {
    if (node && node.textContent !== value) node.textContent = value;
  };
  const animate = !force;
  setFlipCardValue(flipCards.clock.hours, hh, { animate });
  setFlipCardValue(flipCards.clock.minutes, mm, { animate });
  setFlipCardValue(flipCards.clock.seconds, ss, { animate });
  setText(els.clockViewDate, `${now.getFullYear()}年${now.getMonth() + 1}月${now.getDate()}日 ${WEEKDAY_FULL[now.getDay()]}`);

  const hourDeg = ((h24 % 12) + minutes / 60 + seconds / 3600) * 30;
  const minuteDeg = (minutes + seconds / 60) * 6;
  const secondDeg = seconds * 6;
  if (els.analogHourHand) els.analogHourHand.setAttribute('transform', `rotate(${hourDeg.toFixed(2)} 150 150)`);
  if (els.analogMinuteHand) els.analogMinuteHand.setAttribute('transform', `rotate(${minuteDeg.toFixed(2)} 150 150)`);
  if (els.analogSecondHand) els.analogSecondHand.setAttribute('transform', `rotate(${secondDeg.toFixed(2)} 150 150)`);
}

/* ---------- 全屏时钟模式切换：时间 / 计时器 ---------- */

function updateClockModeUi() {
  const timerMode = clockViewMode === 'timer';
  if (els.clockView) els.clockView.classList.toggle('is-timer-mode', timerMode);
  if (els.clockStyleQuickBtn) {
    els.clockStyleQuickBtn.textContent = timerMode ? '时间' : '计时器';
    els.clockStyleQuickBtn.title = timerMode ? '切换回时间显示' : '切换到计时器';
    els.clockStyleQuickBtn.classList.toggle('is-active', timerMode);
    els.clockStyleQuickBtn.setAttribute('aria-pressed', String(timerMode));
  }
}

/** 全屏时钟是否处于浏览器全屏状态（全屏时禁止切换时间 / 计时器）。 */
function isClockFullscreen() {
  if (!els.clockView) return false;
  return els.clockView.classList.contains('is-fullscreen') || document.fullscreenElement === els.clockView;
}

function setClockViewMode(mode) {
  // 浏览器全屏状态下不允许在时间与计时器之间切换（包括 T 键与切换按钮）
  if (isClockFullscreen()) return;
  const next = mode === 'timer' ? 'timer' : 'time';
  if (clockViewMode === next) return;
  timerResetHold.cancel();
  clockViewMode = next;
  updateClockModeUi();
  if (next === 'timer') {
    renderTimerDigits();
    renderTimerControls();
  } else {
    // 切回时间显示：直接对齐当前时间，不触发翻页动画
    updateClockOverlay(new Date(), true);
  }
}

/* ---------- 计时器：正计时（默认）/ 倒计时（预设或输入，精确到秒） ---------- */

const TIMER_DEFAULT_DOWN_SEC = 300; // 默认倒计时 5 分钟
const TIMER_MAX_SEC = 99 * 3600 + 59 * 60 + 59;
const timerState = {
  mode: 'up', // 'up' 正计时 | 'down' 倒计时
  status: 'idle', // 'idle' 未开始 | 'running' 计时中 | 'paused' 已暂停 | 'finished' 时间到
  elapsedMs: 0,
  startedAt: 0,
  durationSec: TIMER_DEFAULT_DOWN_SEC,
  finishedAt: 0, // 最近一次倒计时结束时间戳（用于多标签页同步 / 恢复）
  runId: '', // 当前这一轮计时（开始 → 暂停 → 继续 → 结束）的唯一标识，跨标签页一致
};
const TIMER_STORE_KEY = 'timerRuntime'; // chrome.storage.local：跨标签页共享计时器状态
const TIMER_STORE_LOCAL_KEY = 'inewtab.timerRuntime.v1';
// 倒计时结束全屏提醒：连续播放 1 分钟 → 停止 5 分钟后再提醒，共提醒 3 次；之后仅保留提醒窗口
const TIMER_ALERT_PLAY_MS = 60 * 1000;
const TIMER_ALERT_GAP_MS = 5 * 60 * 1000;
const TIMER_ALERT_ROUND_MS = TIMER_ALERT_PLAY_MS + TIMER_ALERT_GAP_MS; // 每轮提醒周期（1 分钟响铃 + 5 分钟间隔）
const TIMER_ALERT_ROUND_COUNT = 3;
const TIMER_ALERT_TOTAL_MS = TIMER_ALERT_ROUND_MS * (TIMER_ALERT_ROUND_COUNT - 1) + TIMER_ALERT_PLAY_MS;
const TIMER_ALERT_DISMISSED_KEY = 'timerAlertDismissed'; // chrome.storage.local：记录已点击「结束」的轮次
const TIMER_ALERT_DISMISSED_LOCAL_KEY = 'inewtab.timerAlertDismissed.v1';
const TIMER_ALERT_CLAIM_PREFIX = 'inewtab.timerAlertClaim.v1:'; // localStorage：多标签页提示音负责人租约
const TIMER_ALERT_CLAIM_TTL_MS = 90 * 1000;
const TIMER_TAB_ID = `tab-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
let timerLoop = null;
let timerFinishWatcher = 0;
let timerPersistTimer = 0;
let timerAlertDismissed = { id: '', dismissedAt: 0 };
let timerAlertActiveId = '';
let timerAlertFinishedAt = 0;
let timerAlertTicker = 0;
let timerAlertSoundOwnerId = '';
let timerAlertSoundHandle = null;
const timerLaps = []; // 正计时分段：[{ durationMs, note }]
let timerLapBaseMs = 0; // 上一次分段（或开始）时的计时值
let timerLapModalReturnFocus = null;
let timerLapModalAnchor = null; // 全屏时把分段弹窗临时移入 #clockView，记录原位置注释锚点

function readTimerInputs({ normalize = false } = {}) {
  const specs = [
    [els.timerHoursInput, 99],
    [els.timerMinutesInput, 59],
    [els.timerSecondsInput, 59],
  ];
  return specs.map(([input, max]) => {
    if (!input) return 0;
    let value = Number(input.value);
    if (!Number.isFinite(value) || value < 0) value = 0;
    value = Math.min(max, Math.floor(value));
    if (normalize) input.value = String(value);
    return value;
  });
}

function writeTimerInputs(totalSec) {
  const safe = clamp(Math.floor(totalSec), 0, TIMER_MAX_SEC);
  if (els.timerHoursInput) els.timerHoursInput.value = String(Math.floor(safe / 3600));
  if (els.timerMinutesInput) els.timerMinutesInput.value = String(Math.floor((safe % 3600) / 60));
  if (els.timerSecondsInput) els.timerSecondsInput.value = String(safe % 60);
}

function syncTimerPresetSelect(totalSec) {
  if (!els.timerPresetSelect) return;
  const matched = Array.from(els.timerPresetSelect.options).some((opt) => opt.value !== '' && Number(opt.value) === totalSec);
  els.timerPresetSelect.value = matched ? String(totalSec) : '';
}

function elapsedTimerMs(now = Date.now()) {
  if (timerState.status === 'running') return timerState.elapsedMs + Math.max(0, now - timerState.startedAt);
  return timerState.elapsedMs;
}

const timerDigitCache = { hh: '', mm: '', ss: '', ms: '' };

/** 计时器数字按毫秒精度拆分：正计时取已过时间，倒计时取剩余时间。 */
function timerDisplayParts() {
  const elapsed = elapsedTimerMs();
  const isDown = timerState.mode === 'down';
  let totalMs;
  if (isDown) {
    totalMs = Math.max(0, timerState.durationSec * 1000 - elapsed);
  } else {
    const maxMs = TIMER_MAX_SEC * 1000 + 999;
    totalMs = Math.max(0, Math.min(maxMs, elapsed));
  }
  let totalSec = Math.floor(totalMs / 1000);
  if (!isDown) totalSec = Math.min(TIMER_MAX_SEC, totalSec);
  const ms = Math.max(0, Math.min(999, Math.floor(totalMs % 1000)));
  return {
    hh: pad2(Math.min(99, Math.floor(totalSec / 3600))),
    mm: pad2(Math.floor((totalSec % 3600) / 60)),
    ss: pad2(totalSec % 60),
    ms: String(ms).padStart(3, '0'),
  };
}

function setTimerDigit(node, key, value) {
  if (!node || timerDigitCache[key] === value) return;
  timerDigitCache[key] = value;
  node.textContent = value;
}

/** 更新全屏计时器数字（时:分:秒 + 秒右下角毫秒），仅按需写入变化的文本节点。 */
function renderTimerDigits() {
  if (!els.timerDigital) return;
  const { hh, mm, ss, ms } = timerDisplayParts();
  setTimerDigit(els.timerHoursNum, 'hh', hh);
  setTimerDigit(els.timerMinutesNum, 'mm', mm);
  setTimerDigit(els.timerSecondsNum, 'ss', ss);
  setTimerDigit(els.timerMsNum, 'ms', ms);
}

function timerStatusText() {
  const isDown = timerState.mode === 'down';
  switch (timerState.status) {
    case 'running':
      return isDown ? '倒计时 · 计时中' : '正计时 · 计时中';
    case 'paused':
      return isDown ? '倒计时 · 已暂停' : '正计时 · 已暂停';
    case 'finished':
      return isDown ? '倒计时 · 时间到' : '正计时 · 已结束';
    default:
      return isDown ? '倒计时 · 待开始' : '正计时 · 未开始';
  }
}

/** 首页左上角时间右上角的红色小圆点：仅计时进行中显示。 */
function syncHomeTimerIndicator() {
  const active = timerState.status === 'running';
  if (els.clockTime) {
    els.clockTime.classList.toggle('is-timer-running', active);
    const label = active ? '计时进行中，点击进入计时器' : '打开全屏时钟';
    if (els.clockTime.getAttribute('aria-label') !== label) els.clockTime.setAttribute('aria-label', label);
  }
  if (els.clockTimerDot) els.clockTimerDot.hidden = !active;
}

function renderTimerControls() {
  syncHomeTimerIndicator();
  if (!els.timerClock) return;
  const isDown = timerState.mode === 'down';
  const running = timerState.status === 'running';
  els.timerClock.classList.toggle('is-down-mode', isDown);
  els.timerClock.classList.toggle('is-running', running);
  // 暂停时同样隐藏正计时 / 倒计时切换容器（仅视觉隐藏，不移除 DOM）
  els.timerClock.classList.toggle('is-paused', timerState.status === 'paused');
  els.timerClock.classList.toggle('is-finished', timerState.status === 'finished');
  if (els.timerUpBtn) {
    els.timerUpBtn.classList.toggle('is-active', !isDown);
    els.timerUpBtn.setAttribute('aria-selected', String(!isDown));
  }
  if (els.timerDownBtn) {
    els.timerDownBtn.classList.toggle('is-active', isDown);
    els.timerDownBtn.setAttribute('aria-selected', String(isDown));
  }
  const timerKeys = clockPrefs.timerKeys;
  const startKeyLabel = formatTimerKeyLabel(timerKeys.start);
  const lapKeyLabel = formatTimerKeyLabel(timerKeys.lap);
  const endKeyLabel = formatTimerKeyLabel(timerKeys.end);
  if (els.timerStartBtn) {
    const labels = { idle: '开始', running: '暂停', paused: '继续', finished: '开始' };
    const label = labels[timerState.status] || '开始';
    if (els.timerStartLabel) els.timerStartLabel.textContent = label;
    const paused = timerState.status === 'paused';
    const blocked = isDown && timerState.status === 'idle' && timerState.durationSec <= 0;
    els.timerStartBtn.disabled = blocked;
    els.timerStartBtn.classList.toggle('is-primary', !running && !paused);
    els.timerStartBtn.classList.toggle('is-paused', paused);
    const titles = {
      idle: blocked ? '请先选择或输入大于 0 秒的倒计时时长' : `点击开始计时（或按 ${startKeyLabel}）`,
      running: `点击暂停（或按 ${startKeyLabel}）`,
      paused: `点击继续计时（或按 ${startKeyLabel}）`,
      finished: `点击重新开始计时（或按 ${startKeyLabel}）`,
    };
    const title = titles[timerState.status] || '';
    els.timerStartBtn.title = title;
    els.timerStartBtn.setAttribute('aria-label', title || label);
  }
  if (els.timerLapBtn) {
    els.timerLapBtn.hidden = isDown;
    const canLap = !isDown && timerState.status === 'running';
    els.timerLapBtn.disabled = !canLap;
    els.timerLapBtn.title = canLap
      ? `记录当前分段用时（或按 ${lapKeyLabel}）`
      : timerState.status === 'paused'
        ? '计时已暂停，继续计时后才可记录分段'
        : '开始计时后可记录分段';
  }
  if (els.timerResetLabel) els.timerResetLabel.textContent = isDown ? '重置' : '结束';
  if (els.timerResetBtn) {
    const resetHint = `长按 1 秒重置计时器（或长按 ${endKeyLabel} 键）`;
    if (isDown) {
      els.timerResetBtn.disabled = false;
      els.timerResetBtn.classList.remove('is-end-btn');
      els.timerResetBtn.title = resetHint;
      els.timerResetBtn.setAttribute('aria-label', resetHint);
    } else {
      const canEnd = timerState.status === 'running' || timerState.status === 'paused';
      const endHint = `长按 1 秒结束计时并记录最后一段（或长按 ${endKeyLabel} 键）`;
      els.timerResetBtn.disabled = !canEnd;
      els.timerResetBtn.classList.add('is-end-btn');
      els.timerResetBtn.title = canEnd ? endHint : '结束计时';
      els.timerResetBtn.setAttribute('aria-label', canEnd ? endHint : '结束计时');
    }
  }
  [els.timerPresetSelect, els.timerHoursInput, els.timerMinutesInput, els.timerSecondsInput].forEach((node) => {
    if (node) node.disabled = running;
  });
  if (els.timerStatus) els.timerStatus.textContent = timerStatusText();
  // 开始计时后隐藏模式切换按钮与 Esc 提示（暂停 / 重置后恢复）
  if (els.clockView) els.clockView.classList.toggle('is-timer-running', running);
}

function stopTimerLoop() {
  if (timerLoop) {
    window.cancelAnimationFrame(timerLoop);
    timerLoop = 0;
  }
}

function startTimerLoop() {
  stopTimerLoop();
  const frame = () => {
    timerLoop = 0;
    if (timerState.status !== 'running') return;
    tickTimerState();
    if (timerState.status === 'running') timerLoop = window.requestAnimationFrame(frame);
  };
  timerLoop = window.requestAnimationFrame(frame);
}

function tickTimerState() {
  if (timerState.status !== 'running') {
    stopTimerLoop();
    return;
  }
  if (timerState.mode === 'down' && elapsedTimerMs() >= timerState.durationSec * 1000) {
    timerState.elapsedMs = timerState.durationSec * 1000;
    timerState.startedAt = 0;
    timerState.status = 'finished';
    timerState.finishedAt = Date.now();
    stopTimerLoop();
    renderTimerDigits();
    renderTimerControls();
    // 倒计时结束：弹出全屏提醒并循环提示音（persistTimerState 内触发 syncTimerAlert）
    persistTimerState();
    return;
  }
  renderTimerDigits();
}

function pauseTimer() {
  if (timerState.status !== 'running') return;
  timerState.elapsedMs = elapsedTimerMs();
  timerState.startedAt = 0;
  timerState.status = 'paused';
  stopTimerLoop();
  renderTimerDigits();
  renderTimerControls();
  persistTimerState();
}

function handleTimerStart() {
  if (timerState.status === 'running') return;
  if (timerState.status === 'finished') {
    timerState.elapsedMs = 0;
    timerState.startedAt = 0;
    timerState.status = 'idle';
    timerState.finishedAt = 0;
    timerState.runId = '';
    if (timerState.mode === 'up') clearTimerLaps();
  }
  if (timerState.mode === 'down') {
    if (timerState.durationSec <= 0) return;
    if (timerState.elapsedMs >= timerState.durationSec * 1000) timerState.elapsedMs = 0;
  }
  timerState.finishedAt = 0;
  if (!timerState.runId) timerState.runId = newTimerRunId();
  timerState.startedAt = Date.now();
  timerState.status = 'running';
  startTimerLoop();
  renderTimerControls();
  persistTimerState();
}

function resetTimer() {
  stopTimerLoop();
  timerState.elapsedMs = 0;
  timerState.startedAt = 0;
  timerState.status = 'idle';
  timerState.finishedAt = 0;
  timerState.runId = '';
  clearTimerLaps();
  renderTimerDigits();
  renderTimerControls();
  persistTimerState();
}

/* ---------- 计时器跨标签页持久化：新建标签页不重置，仍在计时继续；倒计时结束声音全局生效 ---------- */

function normalizeStoredTimer(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const mode = raw.mode === 'down' ? 'down' : 'up';
  let status = ['idle', 'running', 'paused', 'finished'].includes(raw.status) ? raw.status : 'idle';
  const durationSec = clamp(Math.round(Number(raw.durationSec) || 0), 0, TIMER_MAX_SEC);
  let elapsedMs = Math.max(0, Math.round(Number(raw.elapsedMs) || 0));
  let startedAt = Math.round(Number(raw.startedAt) || 0);
  if (status === 'running') {
    if (!Number.isFinite(startedAt) || startedAt <= 0 || startedAt > Date.now() + 60000) {
      status = elapsedMs > 0 ? 'paused' : 'idle';
      startedAt = 0;
    }
  } else {
    startedAt = 0;
  }
  if (mode === 'up' && elapsedMs > TIMER_MAX_SEC * 1000 + 999) elapsedMs = TIMER_MAX_SEC * 1000 + 999;
  if (mode === 'down' && status === 'finished') elapsedMs = Math.max(elapsedMs, durationSec * 1000);
  const laps = [];
  if (mode === 'up' && Array.isArray(raw.laps)) {
    raw.laps.forEach((item) => {
      if (!item || typeof item !== 'object') return;
      laps.push({
        durationMs: Math.max(0, Math.round(Number(item.durationMs) || 0)),
        note: String(item.note || '').slice(0, 120),
      });
    });
  }
  return {
    origin: typeof raw.origin === 'string' ? raw.origin : '',
    updatedAt: Math.max(0, Math.round(Number(raw.updatedAt) || 0)),
    mode,
    status,
    elapsedMs,
    startedAt,
    durationSec,
    finishedAt: Math.max(0, Math.round(Number(raw.finishedAt) || 0)),
    runId:
      typeof raw.runId === 'string' && raw.runId
        ? raw.runId.slice(0, 80)
        : startedAt > 0
          ? `run-${startedAt}`
          : '',
    laps,
    lapBaseMs: mode === 'up' ? Math.max(0, Math.round(Number(raw.lapBaseMs) || 0)) : 0,
  };
}

function serializeTimerState() {
  return {
    version: 1,
    origin: TIMER_TAB_ID,
    updatedAt: Date.now(),
    mode: timerState.mode === 'down' ? 'down' : 'up',
    status: ['idle', 'running', 'paused', 'finished'].includes(timerState.status) ? timerState.status : 'idle',
    // 计时中保存基准已用时长 + 开始时间戳（跨标签页由 startedAt 推算真实进度）
    elapsedMs: Math.max(0, Math.round(timerState.status === 'running' ? timerState.elapsedMs : elapsedTimerMs())),
    startedAt: timerState.status === 'running' ? Math.round(timerState.startedAt) : 0,
    durationSec: clamp(Math.round(Number(timerState.durationSec) || 0), 0, TIMER_MAX_SEC),
    finishedAt: Math.max(0, Math.round(Number(timerState.finishedAt) || 0)),
    runId: typeof timerState.runId === 'string' ? timerState.runId : '',
    laps: timerLaps.map((lap) => ({
      durationMs: Math.max(0, Math.round(Number(lap.durationMs) || 0)),
      note: String(lap.note || '').slice(0, 120),
    })),
    lapBaseMs: Math.max(0, Math.round(Number(timerLapBaseMs) || 0)),
  };
}

async function readTimerStore() {
  try {
    if (globalThis.chrome && chrome.storage && chrome.storage.local) {
      const stored = await chrome.storage.local.get(TIMER_STORE_KEY);
      return normalizeStoredTimer(stored[TIMER_STORE_KEY]);
    }
  } catch (_) {
    return null;
  }
  try {
    return normalizeStoredTimer(JSON.parse(localStorage.getItem(TIMER_STORE_LOCAL_KEY) || 'null'));
  } catch (_) {
    return null;
  }
}

function writeTimerStore(snapshot) {
  try {
    if (globalThis.chrome && chrome.storage && chrome.storage.local) {
      const pending = chrome.storage.local.set({ [TIMER_STORE_KEY]: snapshot });
      if (pending && typeof pending.catch === 'function') pending.catch(() => {});
      return;
    }
  } catch (_) {
    /* 回退到 localStorage */
  }
  try {
    localStorage.setItem(TIMER_STORE_LOCAL_KEY, JSON.stringify(snapshot));
  } catch (_) {
    /* 忽略存储失败 */
  }
}

/** 立即持久化当前计时器状态（开始 / 暂停 / 重置 / 切换 / 分段 / 结束等状态变化）。 */
function persistTimerState() {
  window.clearTimeout(timerPersistTimer);
  timerPersistTimer = 0;
  writeTimerStore(serializeTimerState());
  // 倒计时结束 / 重新开始 / 重置等状态变化时，同步全屏提醒窗口与提示音
  syncTimerAlert();
}

/** 延迟持久化（用于备注输入等高频编辑）。 */
function persistTimerStateSoon() {
  window.clearTimeout(timerPersistTimer);
  timerPersistTimer = window.setTimeout(() => {
    timerPersistTimer = 0;
    writeTimerStore(serializeTimerState());
  }, 200);
}

/** 把快照应用到当前页面状态并刷新界面 / 计时循环。 */
function applyTimerStateFromSnapshot(snap) {
  if (!snap) return;
  timerState.mode = snap.mode;
  timerState.status = snap.status;
  timerState.elapsedMs = snap.elapsedMs;
  timerState.startedAt = snap.startedAt;
  timerState.durationSec = snap.durationSec;
  timerState.finishedAt = snap.finishedAt;
  timerState.runId = snap.runId || '';
  timerLaps.length = 0;
  snap.laps.forEach((lap) => timerLaps.push({ durationMs: lap.durationMs, note: lap.note || '' }));
  timerLapBaseMs = snap.lapBaseMs;
  if (timerState.mode === 'down') {
    writeTimerInputs(timerState.durationSec);
    syncTimerPresetSelect(timerState.durationSec);
  }
  if (timerState.status === 'running') {
    if (!timerLoop) startTimerLoop();
  } else {
    stopTimerLoop();
  }
  renderTimerDigits();
  renderTimerControls();
  renderTimerLapUi();
  syncTimerAlert();
}

/** 其他标签页更新了计时器状态：同步到本页（不重复写回、不重复播放完成声音）。 */
function applyRemoteTimerState(raw) {
  if (!raw || typeof raw !== 'object') return;
  if (raw.origin === TIMER_TAB_ID) return;
  const snap = normalizeStoredTimer(raw);
  if (!snap) return;
  applyTimerStateFromSnapshot(snap);
}

/* ---------- 倒计时结束全屏提醒：0.5 遮罩 + 巨大闹钟图标 + 红色「结束」按钮 ---------- */

/** 生成新的一轮计时唯一标识（开始计时时调用；暂停 / 继续沿用同一轮次）。 */
function newTimerRunId() {
  return `run-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

/** 当前倒计时结束提醒的唯一键：同一轮倒计时在所有标签页一致。 */
function timerAlertCurrentId() {
  if (timerState.mode !== 'down' || timerState.status !== 'finished' || !timerState.finishedAt) return '';
  return `down:${timerState.runId || `fin-${Math.round(timerState.finishedAt)}`}`;
}

function timerAlertClaimKey(id) {
  return `${TIMER_ALERT_CLAIM_PREFIX}${id}`;
}

function readTimerAlertClaim(id) {
  try {
    const raw = localStorage.getItem(timerAlertClaimKey(id));
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : null;
  } catch (_) {
    return null;
  }
}

function writeTimerAlertClaim(id, round, ts) {
  try {
    localStorage.setItem(timerAlertClaimKey(id), JSON.stringify({ owner: TIMER_TAB_ID, round, ts }));
  } catch (_) {
    /* 忽略存储失败 */
  }
}

function releaseTimerAlertClaim(id) {
  if (!id) return;
  try {
    const claim = readTimerAlertClaim(id);
    if (!claim || claim.owner === TIMER_TAB_ID) localStorage.removeItem(timerAlertClaimKey(id));
  } catch (_) {
    /* 忽略存储失败 */
  }
}

function normalizeTimerAlertDismissed(raw) {
  if (!raw || typeof raw !== 'object' || typeof raw.id !== 'string' || !raw.id) return null;
  return { id: raw.id, dismissedAt: Math.max(0, Math.round(Number(raw.dismissedAt) || 0)) };
}

/** 初始化时读取「已点击结束」记录：新开标签页不会再次弹出已结束的提醒。 */
async function loadTimerAlertDismissed() {
  let raw = null;
  try {
    if (globalThis.chrome && chrome.storage && chrome.storage.local) {
      const stored = await chrome.storage.local.get(TIMER_ALERT_DISMISSED_KEY);
      raw = stored[TIMER_ALERT_DISMISSED_KEY] || null;
    }
  } catch (_) {
    raw = null;
  }
  if (!raw) {
    try {
      raw = JSON.parse(localStorage.getItem(TIMER_ALERT_DISMISSED_LOCAL_KEY) || 'null');
    } catch (_) {
      raw = null;
    }
  }
  const record = normalizeTimerAlertDismissed(raw);
  if (record && record.dismissedAt >= timerAlertDismissed.dismissedAt) timerAlertDismissed = record;
}

function writeTimerAlertDismissed(record) {
  try {
    if (globalThis.chrome && chrome.storage && chrome.storage.local) {
      const pending = chrome.storage.local.set({ [TIMER_ALERT_DISMISSED_KEY]: record });
      if (pending && typeof pending.catch === 'function') pending.catch(() => {});
    }
  } catch (_) {
    /* 回退到 localStorage */
  }
  try {
    localStorage.setItem(TIMER_ALERT_DISMISSED_LOCAL_KEY, JSON.stringify(record));
  } catch (_) {
    /* 忽略存储失败 */
  }
}

function stopTimerAlertTicker() {
  if (timerAlertTicker) {
    window.clearInterval(timerAlertTicker);
    timerAlertTicker = 0;
  }
}

function startTimerAlertTicker() {
  stopTimerAlertTicker();
  timerAlertTicker = window.setInterval(tickTimerAlert, 250);
}

/** 停止本页正在播放的提示音，并释放多标签页提示音负责人租约。 */
function stopTimerAlertSoundAndRelease() {
  if (timerAlertSoundHandle) {
    try {
      timerAlertSoundHandle.stop();
    } catch (_) {
      /* 忽略 */
    }
    timerAlertSoundHandle = null;
  }
  if (timerAlertSoundOwnerId) {
    releaseTimerAlertClaim(timerAlertSoundOwnerId);
    timerAlertSoundOwnerId = '';
  }
}

function teardownTimerAlert() {
  stopTimerAlertTicker();
  stopTimerAlertSoundAndRelease();
  timerAlertActiveId = '';
  timerAlertFinishedAt = 0;
  if (els.timerAlert) els.timerAlert.hidden = true;
  if (els.timerAlertSoundEnd) els.timerAlertSoundEnd.textContent = '';
}

function showTimerAlertModal() {
  if (!els.timerAlert) return;
  els.timerAlert.hidden = false;
  if (els.timerAlertDismiss && typeof els.timerAlertDismiss.focus === 'function') {
    els.timerAlertDismiss.focus({ preventScroll: true });
  }
}

/** 点击红色「结束」按钮：停止提示音并关闭提醒窗口（跨标签页同步关闭）。 */
function dismissTimerAlert() {
  const id = timerAlertActiveId || timerAlertCurrentId();
  if (!id) return;
  const record = { id, dismissedAt: Date.now() };
  if (record.dismissedAt >= timerAlertDismissed.dismissedAt) timerAlertDismissed = record;
  writeTimerAlertDismissed(record);
  syncTimerAlert();
}

/** 更新「结束」按钮右侧显示的提示音停止倒计时（MM:SS；未在播放 / 声音关闭 / 3 轮结束后隐藏）。 */
function renderTimerAlertSoundEnd(elapsed) {
  if (!els.timerAlertSoundEnd) return;
  let text = '';
  if (normalizeTimerSound(clockPrefs.timerSound) !== 'off') {
    const roundIndex = Math.floor(elapsed / TIMER_ALERT_ROUND_MS);
    if (roundIndex < TIMER_ALERT_ROUND_COUNT) {
      const within = elapsed - roundIndex * TIMER_ALERT_ROUND_MS;
      if (within < TIMER_ALERT_PLAY_MS) {
        const remainSec = Math.max(1, Math.ceil((TIMER_ALERT_PLAY_MS - within) / 1000));
        text = `${pad2(Math.floor(remainSec / 60))}:${pad2(remainSec % 60)}`;
      }
    }
  }
  if (els.timerAlertSoundEnd.textContent !== text) els.timerAlertSoundEnd.textContent = text;
}

/** 每 250ms 检查当前处于第几轮提醒，并确保只有一个标签页负责播放提示音。 */
function tickTimerAlert() {
  if (!timerAlertActiveId) return;
  const id = timerAlertActiveId;
  const now = Date.now();
  const elapsed = Math.max(0, now - timerAlertFinishedAt);
  renderTimerAlertSoundEnd(elapsed);
  const roundIndex = Math.floor(elapsed / TIMER_ALERT_ROUND_MS);
  let playingRound = 0;
  if (roundIndex < TIMER_ALERT_ROUND_COUNT) {
    const within = elapsed - roundIndex * TIMER_ALERT_ROUND_MS;
    if (within < TIMER_ALERT_PLAY_MS) playingRound = roundIndex + 1;
  }
  const own = timerAlertSoundOwnerId === id;
  if (own) {
    // 音频上下文不可用（如尚未解锁）时在后续检查中重试调度
    if (!timerAlertSoundHandle && playingRound && normalizeTimerSound(clockPrefs.timerSound) !== 'off') {
      timerAlertSoundHandle = startTimerAlertSoundTimeline(clockPrefs.timerSound, timerAlertFinishedAt, now);
    }
    // 心跳：声明本页仍在负责提示音，避免其它标签页重复播放
    if (playingRound || timerAlertSoundHandle) writeTimerAlertClaim(id, playingRound, now);
    if (!playingRound && elapsed >= TIMER_ALERT_TOTAL_MS) {
      // 3 次提醒全部结束：不再播放声音，仅保留提醒窗口
      stopTimerAlertSoundAndRelease();
      stopTimerAlertTicker();
    }
    return;
  }
  if (!playingRound) {
    if (elapsed >= TIMER_ALERT_TOTAL_MS) stopTimerAlertTicker();
    return;
  }
  if (normalizeTimerSound(clockPrefs.timerSound) === 'off') return;
  const claim = readTimerAlertClaim(id);
  const claimedByOther =
    claim &&
    typeof claim.owner === 'string' &&
    claim.owner !== TIMER_TAB_ID &&
    now - (Number(claim.ts) || 0) < TIMER_ALERT_CLAIM_TTL_MS;
  if (claimedByOther) return;
  // 本页接管提示音：一次性调度剩余轮次（本轮剩余播放时间 + 后续轮次）
  writeTimerAlertClaim(id, playingRound, now);
  timerAlertSoundOwnerId = id;
  timerAlertSoundHandle = startTimerAlertSoundTimeline(clockPrefs.timerSound, timerAlertFinishedAt, now);
}

/** 依据当前计时器状态同步倒计时结束提醒（弹出 / 保持 / 关闭）。 */
function syncTimerAlert() {
  if (!els.timerAlert) return;
  const id = timerAlertCurrentId();
  if (!id) {
    if (timerAlertActiveId) teardownTimerAlert();
    return;
  }
  if (timerAlertDismissed.id === id) {
    if (timerAlertActiveId) teardownTimerAlert();
    return;
  }
  if (timerAlertActiveId && timerAlertActiveId !== id) teardownTimerAlert();
  const finishedAt = timerState.finishedAt;
  if (!timerAlertActiveId) {
    // 结束太久（3 次提醒时间窗已过）才打开的页面不再弹出提醒窗口
    if (Date.now() - finishedAt > TIMER_ALERT_TOTAL_MS) return;
    timerAlertActiveId = id;
    timerAlertFinishedAt = finishedAt;
    timerAlertSoundOwnerId = '';
    timerAlertSoundHandle = null;
    showTimerAlertModal();
    startTimerAlertTicker();
  } else if (finishedAt && finishedAt < timerAlertFinishedAt) {
    // 多标签页各自记录的结束时间略有差异时，以最早的结束时间为准
    timerAlertFinishedAt = finishedAt;
  }
  tickTimerAlert();
}

/** 初始化时从共享存储恢复计时器：新建标签页不重置，仍在计时则继续（已到点则结束并弹出提醒）。 */
async function restoreTimerState() {
  const snap = await readTimerStore();
  if (!snap) return;
  applyTimerStateFromSnapshot(snap);
  if (timerState.status === 'running' && timerState.mode === 'down') {
    const elapsed = elapsedTimerMs();
    if (elapsed >= timerState.durationSec * 1000) {
      const overshoot = elapsed - timerState.durationSec * 1000;
      timerState.elapsedMs = timerState.durationSec * 1000;
      timerState.startedAt = 0;
      timerState.status = 'finished';
      timerState.finishedAt = Date.now() - Math.max(0, overshoot);
      stopTimerLoop();
      renderTimerDigits();
      renderTimerControls();
      persistTimerState();
    }
  }
}

/** 监听共享存储变化（多标签页同步）并启动后台补检定时器（页面不在计时页时也能按时响铃）。 */
function startTimerStateSync() {
  if (globalThis.chrome && chrome.storage && chrome.storage.onChanged) {
    chrome.storage.onChanged.addListener((changes, area) => {
      if (area !== 'local') return;
      const dismissedChange = changes[TIMER_ALERT_DISMISSED_KEY];
      if (dismissedChange && dismissedChange.newValue) {
        const next = normalizeTimerAlertDismissed(dismissedChange.newValue);
        if (next && next.dismissedAt >= timerAlertDismissed.dismissedAt) {
          timerAlertDismissed = next;
          syncTimerAlert();
        }
      }
      const change = changes[TIMER_STORE_KEY];
      if (!change || !change.newValue) return;
      applyRemoteTimerState(change.newValue);
    });
  }
  window.addEventListener('storage', (event) => {
    if (event.key === TIMER_ALERT_DISMISSED_LOCAL_KEY && event.newValue) {
      try {
        const next = normalizeTimerAlertDismissed(JSON.parse(event.newValue));
        if (next && next.dismissedAt >= timerAlertDismissed.dismissedAt) {
          timerAlertDismissed = next;
          syncTimerAlert();
        }
      } catch (_) {
        /* 忽略非法数据 */
      }
      return;
    }
    if (event.key !== TIMER_STORE_LOCAL_KEY || !event.newValue) return;
    try {
      applyRemoteTimerState(JSON.parse(event.newValue));
    } catch (_) {
      /* 忽略非法数据 */
    }
  });
  window.addEventListener('pagehide', () => {
    // 负责提示音的标签页关闭时立即释放租约，其它标签页可在下次检查时接管
    if (timerAlertSoundOwnerId) releaseTimerAlertClaim(timerAlertSoundOwnerId);
  });
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden && timerAlertActiveId) tickTimerAlert();
  });
  window.clearInterval(timerFinishWatcher);
  // 页面不可见（切到其它标签页 / 设置中心）时 rAF 可能被暂停，用定时器兜底检测倒计时结束并响铃
  timerFinishWatcher = window.setInterval(() => {
    if (timerState.status === 'running') tickTimerState();
  }, 250);
  // 首次用户交互时解锁音频上下文，保证之后在后台标签页也能按时播放结束声音
  const unlockTimerAudio = () => {
    if (normalizeTimerSound(clockPrefs.timerSound) !== 'off') getTimerSoundContext();
  };
  ['pointerdown', 'keydown'].forEach((type) => {
    window.addEventListener(type, unlockTimerAudio, { once: true, passive: true });
  });
}

/* ---------- 正计时：分段记录、备注、详情弹窗与 Excel 导出 ---------- */

/** 格式化分段时间：不足 1 小时为 MM:SS.mmm，达到 1 小时为 HH:MM:SS.mmm。 */
function formatTimerDuration(ms) {
  const safe = Math.max(0, Math.floor(Number(ms) || 0));
  const totalSec = Math.floor(safe / 1000);
  const hours = Math.floor(totalSec / 3600);
  const minutes = Math.floor((totalSec % 3600) / 60);
  const seconds = totalSec % 60;
  const millis = String(safe % 1000).padStart(3, '0');
  return hours > 0
    ? `${pad2(hours)}:${pad2(minutes)}:${pad2(seconds)}.${millis}`
    : `${pad2(minutes)}:${pad2(seconds)}.${millis}`;
}

/** 分段汇总：总用时 = 各段用时之和，平均每段 = 总用时 / 分段数。 */
function timerLapTotals() {
  const totalMs = timerLaps.reduce((sum, lap) => sum + (Number(lap.durationMs) || 0), 0);
  return {
    totalMs,
    avgMs: timerLaps.length ? totalMs / timerLaps.length : 0,
    count: timerLaps.length,
  };
}

function setTimerLapText(node, value) {
  if (node && node.textContent !== value) node.textContent = value;
}

function updateTimerLapTotals() {
  const { totalMs, avgMs, count } = timerLapTotals();
  const totalText = formatTimerDuration(totalMs);
  const avgText = formatTimerDuration(avgMs);
  setTimerLapText(els.timerLapTotal, totalText);
  setTimerLapText(els.timerLapAvg, avgText);
  setTimerLapText(els.timerLapModalTotal, totalText);
  setTimerLapText(els.timerLapModalAvg, avgText);
  setTimerLapText(els.timerLapModalCount, String(count));
}

/** 计算全部段落中的最短 / 最长用时（至少 2 段且时长不完全相同才区分）。 */
function timerLapExtremes() {
  if (timerLaps.length < 2) return { minMs: null, maxMs: null };
  let minMs = Infinity;
  let maxMs = -Infinity;
  timerLaps.forEach((lap) => {
    const ms = Number(lap.durationMs) || 0;
    if (ms < minMs) minMs = ms;
    if (ms > maxMs) maxMs = ms;
  });
  if (!(maxMs > minMs)) return { minMs: null, maxMs: null };
  return { minMs, maxMs };
}

/** 段落色调：'fastest' 最短（绿色）| 'slowest' 最长（红色）| '' 普通。 */
function timerLapTone(durationMs, extremes) {
  if (!extremes || extremes.minMs === null) return '';
  const ms = Number(durationMs) || 0;
  if (ms === extremes.minMs) return 'fastest';
  if (ms === extremes.maxMs) return 'slowest';
  return '';
}

/** 让绝对定位的分段面板限制在当前视口内（空间不足时列表内部滚动，面板不超出屏幕）。 */
function syncTimerLapPanelFit() {
  if (!els.timerLapPanel) return;
  if (els.timerLapPanel.hidden) {
    els.timerLapPanel.style.removeProperty('max-height');
    return;
  }
  const rect = els.timerLapPanel.getBoundingClientRect();
  if (!rect.width && !rect.height) return;
  const margin = 12;
  const available = Math.max(72, Math.floor(window.innerHeight - rect.top - margin));
  els.timerLapPanel.style.maxHeight = `${available}px`;
}

function buildCompactTimerLapRow(lap, index, extremes) {
  const row = makeEl('li', 'timer-lap-row');
  const tone = timerLapTone(lap.durationMs, extremes);
  if (tone) row.classList.add(`is-${tone}`);
  row.dataset.lapIndex = String(index);
  row.appendChild(makeEl('span', 'timer-lap-index', `第 ${index + 1} 段`));
  row.appendChild(makeEl('strong', 'timer-lap-time', formatTimerDuration(lap.durationMs)));
  const note = String(lap.note || '').trim();
  if (note) row.appendChild(makeEl('span', 'timer-lap-note-text', note));
  return row;
}

/** 刷新下方紧凑列表：只显示最新 5 条（最新在最上方）。 */
function renderTimerLapList() {
  if (!els.timerLapPanel || !els.timerLapList) return;
  const hasLaps = timerLaps.length > 0 && timerState.mode === 'up';
  els.timerLapPanel.hidden = !hasLaps;
  const extremes = timerLapExtremes();
  const frag = document.createDocumentFragment();
  const start = Math.max(0, timerLaps.length - 5);
  for (let i = timerLaps.length - 1; i >= start; i -= 1) {
    frag.appendChild(buildCompactTimerLapRow(timerLaps[i], i, extremes));
  }
  els.timerLapList.replaceChildren(frag);
  updateTimerLapTotals();
  syncTimerLapPanelFit();
}

function buildTimerLapDetailRow(lap, index, extremes) {
  const row = makeEl('div', 'timer-lap-detail-row');
  const tone = timerLapTone(lap.durationMs, extremes);
  if (tone) row.classList.add(`is-${tone}`);
  row.dataset.lapIndex = String(index);
  row.appendChild(makeEl('span', 'timer-lap-index', `第 ${index + 1} 段`));
  row.appendChild(makeEl('strong', 'timer-lap-time', formatTimerDuration(lap.durationMs)));
  const input = document.createElement('input');
  input.type = 'text';
  input.className = 'timer-lap-note-input';
  input.maxLength = 120;
  input.placeholder = '添加备注';
  input.value = String(lap.note || '');
  input.setAttribute('aria-label', `第 ${index + 1} 段备注`);
  input.addEventListener('input', () => {
    lap.note = input.value;
    renderTimerLapList();
    persistTimerStateSoon();
  });
  row.appendChild(input);
  return row;
}

function isTimerLapModalOpen() {
  return Boolean(els.timerLapModal && !els.timerLapModal.hidden);
}

function renderTimerLapModal() {
  if (!els.timerLapModalList) return;
  const extremes = timerLapExtremes();
  const frag = document.createDocumentFragment();
  for (let i = timerLaps.length - 1; i >= 0; i -= 1) {
    frag.appendChild(buildTimerLapDetailRow(timerLaps[i], i, extremes));
  }
  els.timerLapModalList.replaceChildren(frag);
  if (els.timerLapExportBtn) els.timerLapExportBtn.disabled = timerLaps.length === 0;
  updateTimerLapTotals();
}

function renderTimerLapUi() {
  renderTimerLapList();
  if (isTimerLapModalOpen()) renderTimerLapModal();
}

/**
 * 浏览器全屏时仅渲染全屏元素内部节点：全屏状态下把分段弹窗与遮罩临时挂载到 #clockView 内，
 * 关闭弹窗时再放回原位置（以注释节点记录原位置）。
 */
function mountTimerLapModalInFullscreen() {
  if (!els.timerLapModal || timerLapModalAnchor) return;
  if (!isClockFullscreen() || !els.clockView) return;
  const first = els.timerLapBackdrop || els.timerLapModal;
  if (!first.parentNode || first.parentNode === els.clockView) return;
  const anchor = document.createComment('timer-lap-modal-anchor');
  first.parentNode.insertBefore(anchor, first);
  timerLapModalAnchor = anchor;
  if (els.timerLapBackdrop) els.clockView.appendChild(els.timerLapBackdrop);
  els.clockView.appendChild(els.timerLapModal);
}

function restoreTimerLapModalFromFullscreen() {
  if (!timerLapModalAnchor) return;
  const anchor = timerLapModalAnchor;
  timerLapModalAnchor = null;
  const parent = anchor.parentNode && anchor.parentNode.isConnected ? anchor.parentNode : document.body;
  const before = anchor.parentNode === parent ? anchor : null;
  if (els.timerLapBackdrop) parent.insertBefore(els.timerLapBackdrop, before);
  if (els.timerLapModal) parent.insertBefore(els.timerLapModal, before);
  if (anchor.parentNode) anchor.remove();
}

function openTimerLapModal() {
  if (!els.timerLapModal) return;
  timerLapModalReturnFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
  renderTimerLapModal();
  mountTimerLapModalInFullscreen();
  if (els.timerLapBackdrop) els.timerLapBackdrop.hidden = false;
  els.timerLapModal.hidden = false;
  window.setTimeout(() => {
    if (isTimerLapModalOpen() && els.timerLapModalClose) els.timerLapModalClose.focus({ preventScroll: true });
  }, 30);
}

function closeTimerLapModal({ restoreFocus = true } = {}) {
  if (!isTimerLapModalOpen()) return;
  els.timerLapModal.hidden = true;
  if (els.timerLapBackdrop) els.timerLapBackdrop.hidden = true;
  restoreTimerLapModalFromFullscreen();
  const target = timerLapModalReturnFocus;
  timerLapModalReturnFocus = null;
  if (restoreFocus && target && document.contains(target) && typeof target.focus === 'function') {
    target.focus({ preventScroll: true });
  }
}

/** 清空分段记录（切换模式 / 重新开始 / 倒计时重置时调用）。 */
function clearTimerLaps() {
  timerLaps.length = 0;
  timerLapBaseMs = 0;
  if (isTimerLapModalOpen()) closeTimerLapModal({ restoreFocus: false });
  renderTimerLapUi();
}

/** 点击「分段」：记录从上一段（或开始）到当前的用时。 */
function recordTimerLap() {
  if (timerState.mode !== 'up') return;
  if (timerState.status !== 'running') return;
  const nowMs = elapsedTimerMs();
  const durationMs = Math.max(0, nowMs - timerLapBaseMs);
  timerLaps.push({ durationMs, note: '' });
  timerLapBaseMs = nowMs;
  renderTimerLapUi();
  persistTimerState();
}

/** 点击「结束」：停止计时，并把最后一段（当前段）也计入分段列表。 */
function finishStopwatchSession() {
  if (timerState.mode !== 'up') return;
  if (timerState.status !== 'running' && timerState.status !== 'paused') return;
  const nowMs = elapsedTimerMs();
  timerState.elapsedMs = nowMs;
  timerState.startedAt = 0;
  stopTimerLoop();
  const durationMs = Math.max(0, nowMs - timerLapBaseMs);
  timerLaps.push({ durationMs, note: '' });
  timerLapBaseMs = nowMs;
  timerState.status = 'finished';
  timerState.finishedAt = Date.now();
  renderTimerDigits();
  renderTimerControls();
  renderTimerLapUi();
  persistTimerState();
}

/* ---------- Excel (.xlsx) 导出：最小可用的无压缩 ZIP + Office Open XML ---------- */

function timerLapXmlEscape(value) {
  return String(value == null ? '' : value)
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, ' ')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function timerLapColName(index) {
  let n = index + 1;
  let name = '';
  while (n > 0) {
    const rem = (n - 1) % 26;
    name = String.fromCharCode(65 + rem) + name;
    n = Math.floor((n - 1) / 26);
  }
  return name;
}

function buildTimerLapSheetXml() {
  const rows = [];
  let rowNo = 0;
  const addRow = (values, styleId = 0) => {
    rowNo += 1;
    const styleAttr = styleId ? ` s="${styleId}"` : '';
    const cells = values
      .map((value, index) => {
        if (value === null || value === undefined) return '';
        const ref = `${timerLapColName(index)}${rowNo}`;
        return `<c r="${ref}"${styleAttr} t="inlineStr"><is><t xml:space="preserve">${timerLapXmlEscape(value)}</t></is></c>`;
      })
      .join('');
    rows.push(`<row r="${rowNo}">${cells}</row>`);
  };
  const totals = timerLapTotals();
  addRow(['iNewTab 正计时分段记录']);
  addRow(['总用时', formatTimerDuration(totals.totalMs)]);
  addRow(['平均每段', formatTimerDuration(totals.avgMs)]);
  addRow(['分段数', String(totals.count)]);
  addRow([]);
  addRow(['序号', '分段用时', '累计用时', '备注']);
  const extremes = timerLapExtremes();
  let cumulative = 0;
  timerLaps.forEach((lap, index) => {
    cumulative += Number(lap.durationMs) || 0;
    const tone = timerLapTone(lap.durationMs, extremes);
    const styleId = tone === 'fastest' ? 1 : tone === 'slowest' ? 2 : 0;
    addRow([`第 ${index + 1} 段`, formatTimerDuration(lap.durationMs), formatTimerDuration(cumulative), lap.note || ''], styleId);
  });
  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><cols><col min="1" max="1" width="12" customWidth="1"/><col min="2" max="3" width="18" customWidth="1"/><col min="4" max="4" width="40" customWidth="1"/></cols><sheetData>${rows.join('')}</sheetData></worksheet>`;
}

/** styles.xml：0 普通、1 绿色字体（最短段）、2 红色字体（最长段）。 */
function timerLapStylesXml() {
  const font = (rgb) => `<font><sz val="11"/><color rgb="${rgb}"/><name val="Calibri"/><family val="2"/></font>`;
  return (
    '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
    '<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">' +
    `<fonts count="3"><font><sz val="11"/><color theme="1"/><name val="Calibri"/><family val="2"/></font>${font('FF188038')}${font('FFD93025')}</fonts>` +
    '<fills count="2"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill></fills>' +
    '<borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders>' +
    '<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>' +
    '<cellXfs count="3"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>' +
    '<xf numFmtId="0" fontId="1" fillId="0" borderId="0" xfId="0" applyFont="1"/>' +
    '<xf numFmtId="0" fontId="2" fillId="0" borderId="0" xfId="0" applyFont="1"/></cellXfs>' +
    '<cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles>' +
    '</styleSheet>'
  );
}

function timerLapCrc32(bytes) {
  let table = timerLapCrc32.table;
  if (!table) {
    table = new Uint32Array(256);
    for (let n = 0; n < 256; n += 1) {
      let c = n;
      for (let k = 0; k < 8; k += 1) {
        c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
      }
      table[n] = c >>> 0;
    }
    timerLapCrc32.table = table;
  }
  let crc = 0xffffffff;
  for (let i = 0; i < bytes.length; i += 1) {
    crc = table[(crc ^ bytes[i]) & 0xff] ^ (crc >>> 8);
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function buildTimerLapZip(files) {
  const encoder = new TextEncoder();
  const now = new Date();
  const dosTime = ((now.getHours() & 31) << 11) | ((now.getMinutes() & 63) << 5) | ((now.getSeconds() >> 1) & 31);
  const dosDate = (((now.getFullYear() - 1980) & 127) << 9) | (((now.getMonth() + 1) & 15) << 5) | (now.getDate() & 31);
  const localParts = [];
  const centralParts = [];
  let offset = 0;
  files.forEach(({ name, content }) => {
    const nameBytes = encoder.encode(name);
    const data = typeof content === 'string' ? encoder.encode(content) : content;
    const crc = timerLapCrc32(data);
    const local = new Uint8Array(30 + nameBytes.length);
    const lv = new DataView(local.buffer);
    lv.setUint32(0, 0x04034b50, true);
    lv.setUint16(4, 20, true);
    lv.setUint16(6, 0x0800, true);
    lv.setUint16(8, 0, true);
    lv.setUint16(10, dosTime, true);
    lv.setUint16(12, dosDate, true);
    lv.setUint32(14, crc, true);
    lv.setUint32(18, data.length, true);
    lv.setUint32(22, data.length, true);
    lv.setUint16(26, nameBytes.length, true);
    lv.setUint16(28, 0, true);
    local.set(nameBytes, 30);
    const central = new Uint8Array(46 + nameBytes.length);
    const cv = new DataView(central.buffer);
    cv.setUint32(0, 0x02014b50, true);
    cv.setUint16(4, 20, true);
    cv.setUint16(6, 20, true);
    cv.setUint16(8, 0x0800, true);
    cv.setUint16(10, 0, true);
    cv.setUint16(12, dosTime, true);
    cv.setUint16(14, dosDate, true);
    cv.setUint32(16, crc, true);
    cv.setUint32(20, data.length, true);
    cv.setUint32(24, data.length, true);
    cv.setUint16(28, nameBytes.length, true);
    cv.setUint16(30, 0, true);
    cv.setUint16(32, 0, true);
    cv.setUint16(34, 0, true);
    cv.setUint16(36, 0, true);
    cv.setUint32(38, 0, true);
    cv.setUint32(42, offset, true);
    central.set(nameBytes, 46);
    localParts.push(local, data);
    centralParts.push(central);
    offset += local.length + data.length;
  });
  const centralSize = centralParts.reduce((sum, part) => sum + part.length, 0);
  const eocd = new Uint8Array(22);
  const ev = new DataView(eocd.buffer);
  ev.setUint32(0, 0x06054b50, true);
  ev.setUint16(4, 0, true);
  ev.setUint16(6, 0, true);
  ev.setUint16(8, files.length, true);
  ev.setUint16(10, files.length, true);
  ev.setUint32(12, centralSize, true);
  ev.setUint32(16, offset, true);
  ev.setUint16(20, 0, true);
  return new Blob([...localParts, ...centralParts, eocd], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  });
}

function buildTimerLapXlsxBlob() {
  const contentTypes =
    '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/></Types>';
  const rootRels =
    '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>';
  const workbook =
    '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets><sheet name="分段记录" sheetId="1" r:id="rId1"/></sheets></workbook>';
  const workbookRels =
    '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>';
  return buildTimerLapZip([
    { name: '[Content_Types].xml', content: contentTypes },
    { name: '_rels/.rels', content: rootRels },
    { name: 'xl/workbook.xml', content: workbook },
    { name: 'xl/_rels/workbook.xml.rels', content: workbookRels },
    { name: 'xl/styles.xml', content: timerLapStylesXml() },
    { name: 'xl/worksheets/sheet1.xml', content: buildTimerLapSheetXml() },
  ]);
}

function exportTimerLapsXlsx() {
  if (!timerLaps.length) return;
  const blob = buildTimerLapXlsxBlob();
  const url = URL.createObjectURL(blob);
  const now = new Date();
  // 文件名格式：正计时详情-月日时分（MMDDHHmm）
  const stamp = `${pad2(now.getMonth() + 1)}${pad2(now.getDate())}${pad2(now.getHours())}${pad2(now.getMinutes())}`;
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = `正计时详情-${stamp}.xlsx`;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1500);
  toast('已导出 Excel 分段记录');
}

/* ---------- 长按控件：重置按钮（长按 1 秒生效）的进度圈逻辑 ----------
 * 按住时边框线顺时针走满时长后触发 onComplete；提前松手则逆时针退回至消失。
 */

function createTimerHold({ durationMs, ringPath, button, onComplete }) {
  const state = { progress: 0, holding: false, dir: 0, raf: 0, lastTs: 0, justCompleted: false };

  function paint() {
    if (ringPath) ringPath.style.strokeDashoffset = String(1 - state.progress);
    if (button) button.classList.toggle('is-holding', state.progress > 0.002);
  }

  function tick(ts) {
    state.raf = 0;
    if (!state.dir) return;
    if (!state.lastTs) {
      // 首帧仅记录起始时间，避免 dt = 0 被误判为“进度回到 0”而终止
      state.lastTs = ts;
      state.raf = requestAnimationFrame(tick);
      return;
    }
    const dt = Math.max(0, ts - state.lastTs);
    state.lastTs = ts;
    state.progress += (state.dir * dt) / durationMs;
    if (state.progress >= 1) {
      // 长按满时长：触发回调并收起进度圈
      state.progress = 0;
      state.holding = false;
      state.dir = 0;
      state.lastTs = 0;
      state.justCompleted = true;
      try {
        onComplete();
      } finally {
        paint();
      }
      return;
    }
    if (state.progress <= 0 && state.dir < 0) {
      // 逆时针退回起点：进度圈淡出
      state.progress = 0;
      state.dir = 0;
      state.lastTs = 0;
      paint();
      return;
    }
    state.progress = Math.max(0, state.progress);
    paint();
    state.raf = requestAnimationFrame(tick);
  }

  function begin(event) {
    if (event && typeof event.button === 'number' && event.button !== 0) return;
    if (event) event.preventDefault();
    if (state.holding || state.dir > 0) return;
    state.justCompleted = false;
    state.holding = true;
    state.dir = 1;
    state.lastTs = 0;
    if (!state.raf) state.raf = requestAnimationFrame(tick);
  }

  function end() {
    if (!state.holding) return;
    state.holding = false;
    if (state.progress > 0) {
      state.dir = -1;
      state.lastTs = 0;
      if (!state.raf) state.raf = requestAnimationFrame(tick);
    } else {
      state.dir = 0;
      paint();
    }
  }

  function cancel() {
    state.progress = 0;
    state.holding = false;
    state.dir = 0;
    state.lastTs = 0;
    state.justCompleted = false;
    paint();
  }

  return {
    begin,
    end,
    cancel,
    paint,
    get holding() {
      return state.holding;
    },
    get progress() {
      return state.progress;
    },
    get justCompleted() {
      return state.justCompleted;
    },
    set justCompleted(value) {
      state.justCompleted = Boolean(value);
    },
  };
}

const TIMER_RESET_HOLD_MS = 1000;

// 重置 / 结束按钮：长按 1 秒生效（倒计时重置，正计时结束并记录最后一段）
const timerResetHold = createTimerHold({
  durationMs: TIMER_RESET_HOLD_MS,
  ringPath: els.timerResetRingPath,
  button: els.timerResetBtn,
  onComplete: () => {
    if (timerState.mode === 'down') resetTimer();
    else finishStopwatchSession();
  },
});

function setTimerMode(mode) {
  const next = mode === 'down' ? 'down' : 'up';
  if (timerState.mode === next) return;
  stopTimerLoop();
  timerState.mode = next;
  timerState.elapsedMs = 0;
  timerState.startedAt = 0;
  timerState.status = 'idle';
  timerState.finishedAt = 0;
  timerState.runId = '';
  clearTimerLaps();
  renderTimerDigits();
  renderTimerControls();
  persistTimerState();
}

function syncCountdownFromInputs({ normalize = false } = {}) {
  if (timerState.status === 'running') return;
  const [h, m, s] = readTimerInputs({ normalize });
  const totalSec = h * 3600 + m * 60 + s;
  syncTimerPresetSelect(totalSec);
  if (timerState.durationSec !== totalSec) {
    timerState.durationSec = totalSec;
    timerState.elapsedMs = 0;
    timerState.startedAt = 0;
    timerState.runId = '';
    if (timerState.status !== 'idle') timerState.status = 'idle';
  }
  if (timerState.mode === 'down') renderTimerDigits();
  renderTimerControls();
  persistTimerState();
}

function applyTimerPreset() {
  if (!els.timerPresetSelect || timerState.status === 'running') return;
  const value = els.timerPresetSelect.value;
  if (!value) return;
  const totalSec = Number(value);
  if (!Number.isFinite(totalSec) || totalSec <= 0) return;
  stopTimerLoop();
  writeTimerInputs(totalSec);
  timerState.durationSec = Math.min(TIMER_MAX_SEC, Math.floor(totalSec));
  timerState.elapsedMs = 0;
  timerState.startedAt = 0;
  timerState.status = 'idle';
  timerState.finishedAt = 0;
  timerState.runId = '';
  if (timerState.mode === 'down') renderTimerDigits();
  renderTimerControls();
  persistTimerState();
}

async function initTimerUi() {
  prepareFlipCards();
  await loadTimerAlertDismissed();
  await restoreTimerState();
  syncTimerPresetSelect(timerState.durationSec);
  renderTimerDigits();
  renderTimerControls();
  renderTimerLapUi();
}

function bindTimerEvents() {
  if (els.timerAlertDismiss) els.timerAlertDismiss.addEventListener('click', dismissTimerAlert);
  if (els.timerUpBtn) els.timerUpBtn.addEventListener('click', () => setTimerMode('up'));
  if (els.timerDownBtn) els.timerDownBtn.addEventListener('click', () => setTimerMode('down'));
  if (els.timerStartBtn) {
    const startBtn = els.timerStartBtn;
    // 开始 / 暂停 / 继续 / 重新开始：点击立即生效，无需长按
    startBtn.addEventListener('click', () => {
      if (timerState.status === 'running') pauseTimer();
      else handleTimerStart();
    });
  }
  if (els.timerLapBtn) {
    els.timerLapBtn.addEventListener('click', recordTimerLap);
  }
  if (els.timerLapMoreBtn) {
    els.timerLapMoreBtn.addEventListener('click', openTimerLapModal);
  }
  if (els.timerLapModalClose) {
    els.timerLapModalClose.addEventListener('click', () => closeTimerLapModal());
  }
  if (els.timerLapBackdrop) {
    els.timerLapBackdrop.addEventListener('click', () => closeTimerLapModal());
  }
  if (els.timerLapExportBtn) {
    els.timerLapExportBtn.addEventListener('click', exportTimerLapsXlsx);
  }
  if (els.timerResetBtn) {
    const resetBtn = els.timerResetBtn;
    // 倒计时「重置」与正计时「结束」均需长按 1 秒生效（正计时还需处于计时中或已暂停）
    resetBtn.addEventListener('pointerdown', (event) => {
      if (timerState.mode === 'up' && timerState.status !== 'running' && timerState.status !== 'paused') return;
      timerResetHold.begin(event);
    });
    resetBtn.addEventListener('pointerup', () => timerResetHold.end());
    resetBtn.addEventListener('pointercancel', () => timerResetHold.end());
    resetBtn.addEventListener('pointerleave', () => timerResetHold.end());
    resetBtn.addEventListener('blur', () => timerResetHold.end());
    resetBtn.addEventListener('click', () => {
      // 单击 / 普通 Enter / 空格不触发重置或结束，仅清理长按完成标记
      if (timerResetHold.justCompleted) timerResetHold.justCompleted = false;
    });
    // 重置 / 结束仅支持长按：键盘 Enter / 空格不触发普通 click
    resetBtn.addEventListener('keydown', (event) => {
      if (event.key === 'Enter' || event.key === ' ') event.preventDefault();
    });
  }
  // 全局松手 / 失焦：重置长按进度圈按“提前松手”处理（逆时针退回）
  window.addEventListener('pointerup', () => {
    timerResetHold.end();
  });
  window.addEventListener('pointercancel', () => {
    timerResetHold.end();
  });
  window.addEventListener('blur', () => {
    timerResetHold.end();
  });
  // 长按结束 / 重置快捷键：松开当前绑定的按键按提前松手处理
  window.addEventListener('keyup', (event) => {
    const binding = timerBindingFromEvent(event);
    if (binding && binding === clockPrefs.timerKeys.end) timerResetHold.end();
  });
  [els.timerHoursInput, els.timerMinutesInput, els.timerSecondsInput].forEach((input) => {
    if (!input) return;
    input.addEventListener('input', () => syncCountdownFromInputs());
    input.addEventListener('change', () => syncCountdownFromInputs({ normalize: true }));
  });
  if (els.timerPresetSelect) els.timerPresetSelect.addEventListener('change', applyTimerPreset);
}

function buildAnalogTicks() {
  if (!els.analogTicks || els.analogTicks.childElementCount) return;
  const ns = 'http://www.w3.org/2000/svg';
  for (let i = 0; i < 60; i += 1) {
    const major = i % 5 === 0;
    const angle = (i * 6 * Math.PI) / 180;
    const rOuter = 132;
    const rInner = major ? 118 : 124;
    const line = document.createElementNS(ns, 'line');
    line.setAttribute('x1', (150 + Math.sin(angle) * rInner).toFixed(2));
    line.setAttribute('y1', (150 - Math.cos(angle) * rInner).toFixed(2));
    line.setAttribute('x2', (150 + Math.sin(angle) * rOuter).toFixed(2));
    line.setAttribute('y2', (150 - Math.cos(angle) * rOuter).toFixed(2));
    line.setAttribute('class', `analog-tick${major ? ' is-major' : ''}`);
    els.analogTicks.appendChild(line);
  }
}

function buildCalendarRings() {
  if (!els.calendarRings) return;
  const frag = document.createDocumentFragment();
  for (let i = 0; i < 19; i += 1) {
    const ring = document.createElement('span');
    ring.className = 'calendar-ring';
    frag.appendChild(ring);
  }
  els.calendarRings.replaceChildren(frag);
}

/* ------------------------------ 沉浸式过渡与 Esc 双按返回 ------------------------------ */

// 全屏时钟底部统一快捷键说明（所有快捷键集中在页面底部展示；计时器按键跟随用户绑定）
function clockShortcutHint(armed, fullscreen) {
  const keys = clockPrefs.timerKeys;
  const timerKeys = `${formatTimerKeyLabel(keys.start)} 开始 / 暂停 · ${formatTimerKeyLabel(keys.lap)} 分段 · 长按 ${formatTimerKeyLabel(keys.end)} 结束`;
  if (fullscreen) {
    return armed
      ? `再按一次 Esc 返回首页 · ${timerKeys} · F 退出全屏`
      : `${timerKeys} · F 退出全屏 · 连续按两次 Esc 返回首页`;
  }
  return armed
    ? `再按一次 Esc 返回首页 · ${timerKeys} · T 切换时间 / 计时器 · F 全屏`
    : `${timerKeys} · T 切换时间 / 计时器 · F 全屏 · 连续按两次 Esc 返回首页`;
}

const CALENDAR_HINT_ZH = '↑ / ← 上个月 · ↓ / → 下个月 · T 中 / 英切换 · 连续按两次 Esc 返回首页';
const CALENDAR_HINT_ZH_ARMED = '再按一次 Esc 返回首页 · ↑ / ← 上个月 · ↓ / → 下个月 · T 中 / 英切换';
const CALENDAR_HINT_EN = '↑ / ← Previous month · ↓ / → Next month · T 中文 / English · Double-press Esc to return home';
const CALENDAR_HINT_EN_ARMED = 'Press Esc again to return home · ↑ / ← Previous month · ↓ / → Next month · T 中文 / English';

function setEscHints(armed) {
  document.querySelectorAll('[data-esc-hint]').forEach((node) => {
    node.classList.toggle('is-armed', armed);
    if (node.dataset.escHint === 'clock') {
      node.textContent = clockShortcutHint(armed, isClockFullscreen());
      return;
    }
    if (node.dataset.escHint === 'calendar') {
      const isEn = calendarLang === 'en';
      node.textContent = isEn
        ? armed
          ? CALENDAR_HINT_EN_ARMED
          : CALENDAR_HINT_EN
        : armed
          ? CALENDAR_HINT_ZH_ARMED
          : CALENDAR_HINT_ZH;
      return;
    }
    node.textContent = armed ? '再按一次 Esc 返回首页' : '连续按两次 Esc 返回首页';
  });
}

function resetEscGuard() {
  escArmed = false;
  escArmedAt = 0;
  if (escArmTimer) {
    window.clearTimeout(escArmTimer);
    escArmTimer = null;
  }
  setEscHints(false);
}

function armEscGuard() {
  escArmed = true;
  escArmedAt = performance.now();
  if (escArmTimer) window.clearTimeout(escArmTimer);
  escArmTimer = window.setTimeout(() => {
    escArmed = false;
    escArmedAt = 0;
    escArmTimer = null;
    setEscHints(false);
  }, 1800);
  setEscHints(true);
}

function immersionOriginPoint(originEl) {
  if (!originEl) return null;
  const rect = originEl.getBoundingClientRect();
  return { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2, width: rect.width };
}

function playImmersionEnter(inner, originEl) {
  if (!inner || reducedMotion()) return;
  const origin = immersionOriginPoint(originEl);
  const rect = inner.getBoundingClientRect();
  if (!origin || !rect.width || !rect.height) return;
  const dx = origin.x - (rect.left + rect.width / 2);
  const dy = origin.y - (rect.top + rect.height / 2);
  const scale = Math.max(0.16, Math.min(0.36, (origin.width / rect.width) * 2.2));
  inner.animate(
    [
      { transform: `translate(${dx.toFixed(1)}px, ${dy.toFixed(1)}px) scale(${scale.toFixed(3)})`, opacity: 0.15, filter: 'blur(6px)' },
      { transform: 'translate(0, 0) scale(1)', opacity: 1, filter: 'blur(0)' },
    ],
    { duration: 460, easing: 'cubic-bezier(0.2, 0.8, 0.2, 1)' },
  );
}

function playImmersionLeave(inner, originEl, onDone) {
  if (!inner || reducedMotion() || typeof inner.animate !== 'function') {
    onDone();
    return;
  }
  const origin = immersionOriginPoint(originEl);
  const rect = inner.getBoundingClientRect();
  if (!origin || !rect.width || !rect.height) {
    onDone();
    return;
  }
  const dx = origin.x - (rect.left + rect.width / 2);
  const dy = origin.y - (rect.top + rect.height / 2);
  const scale = Math.max(0.16, Math.min(0.36, (origin.width / rect.width) * 2.2));
  const animation = inner.animate(
    [
      { transform: 'translate(0, 0) scale(1)', opacity: 1, filter: 'blur(0)' },
      { transform: `translate(${dx.toFixed(1)}px, ${dy.toFixed(1)}px) scale(${scale.toFixed(3)})`, opacity: 0.12, filter: 'blur(5px)' },
    ],
    { duration: 320, easing: 'cubic-bezier(0.4, 0, 0.2, 1)', fill: 'forwards' },
  );
  let finished = false;
  const finishOnce = () => {
    if (finished) return;
    finished = true;
    try {
      animation.cancel();
    } catch (_) {
      /* 忽略取消动画异常 */
    }
    onDone();
  };
  animation.onfinish = finishOnce;
  window.setTimeout(finishOnce, 390);
}

/** 取消沉浸式界面内容上仍在运行的过渡动画（含 fill: forwards 的关闭动画），避免动画叠加或残留。 */
function cancelImmersionAnimations() {
  [els.clockViewInner, els.calendarScene].forEach((inner) => {
    if (!inner || typeof inner.getAnimations !== 'function') return;
    inner.getAnimations().forEach((animation) => {
      try {
        animation.cancel();
      } catch (_) {
        /* 忽略取消动画异常 */
      }
    });
  });
}

/** 清理打开/关闭相关的待执行定时器（避免旧定时器在新一轮打开后误改状态）。 */
function clearImmersionTimers() {
  if (immersionOpenTimer) {
    window.clearTimeout(immersionOpenTimer);
    immersionOpenTimer = 0;
  }
}

/** 强制把两个沉浸式界面都恢复为完全关闭的 DOM 状态（不依赖过渡动画是否按时完成）。 */
function resetImmersionDom() {
  if (isTimerLapModalOpen()) closeTimerLapModal({ restoreFocus: false });
  cancelImmersionAnimations();
  cancelCalendarPageTurn();
  [els.clockView, els.calendarView].forEach((view) => {
    if (!view) return;
    view.classList.remove('is-open');
    view.hidden = true;
  });
  els.body.classList.remove('immersion-open');
  if (els.clockView) els.clockView.classList.remove('is-fullscreen');
  if (document.fullscreenElement === els.clockView || document.fullscreenElement === els.calendarView) {
    exitImmersionFullscreen(document.fullscreenElement);
  }
}

/** 退出沉浸式界面占用的浏览器全屏（仅当全屏元素正是该界面时）。 */
function exitImmersionFullscreen(view) {
  if (!view || document.fullscreenElement !== view || typeof document.exitFullscreen !== 'function') return;
  clockFullscreenIgnoreExit = true;
  try {
    const result = document.exitFullscreen();
    if (result && typeof result.catch === 'function') {
      result.catch(() => {
        clockFullscreenIgnoreExit = false;
      });
    }
  } catch (_) {
    clockFullscreenIgnoreExit = false;
  }
}

/**
 * 关闭过渡期间（320ms 缩回动画）界面已移除 is-open（pointer-events: none），
 * 但浏览器命中测试可能还会在下一帧前把点击落到正在淡出的界面上，导致用户快速再次点击左上角时间/日期时“点了没反应”。
 * 这里在关闭过渡中捕获界面上的点击：按点击坐标对应到左上角的时间/日期按钮，直接重新打开对应界面；其余点击忽略。
 */
function handleClosingImmersionClick(event) {
  if (!immersionClosing) return;
  event.preventDefault();
  event.stopPropagation();
  if (event.type !== 'click') return;
  const x = event.clientX;
  const y = event.clientY;
  const hitButton = (button) => {
    if (!button) return false;
    const rect = button.getBoundingClientRect();
    return rect.width > 0 && rect.height > 0 && x >= rect.left && x <= rect.right && y >= rect.top && y <= rect.bottom;
  };
  if (hitButton(els.clockTime)) openClockView();
  else if (hitButton(els.clockDate)) openCalendarView();
}

/**
 * 打开全屏时钟或日历界面。
 * - 每次打开都会递增 immersionSession，使仍在等待执行的旧关闭回调全部失效；
 * - 允许在关闭过渡期间直接重新打开或切换到另一个界面（会立即取消旧过渡并隐藏另一个界面）；
 * - 每次打开前清理残留动画与双 Esc 守卫，避免多次点击后状态错乱。
 */
function openImmersionView(kind) {
  if (drawerOpen) return;
  // 每次打开都开启新会话：任何仍在等待的旧关闭回调都会因会话号不匹配而失效
  immersionSession += 1;
  const session = immersionSession;
  immersionClosing = false;
  pendingImmersionFinish = null;
  clearImmersionTimers();

  closeContextMenu();
  closeEngineMenu();
  closeSuggestions();
  if (editMode) exitEditMode({ silent: true });
  if (document.activeElement instanceof HTMLElement) document.activeElement.blur();

  const isClock = kind === 'clock';
  const view = isClock ? els.clockView : els.calendarView;
  const inner = isClock ? els.clockViewInner : els.calendarScene;
  const originEl = isClock ? els.clockTime : els.clockDate;

  // 无论上一轮是“已关闭 / 正在关闭 / 状态残留”，先强制清理两个界面的 DOM，确保本次点击必定能正常显示
  resetImmersionDom();

  clockViewOpen = isClock;
  calendarViewOpen = !isClock;
  immersionReturnFocus = originEl;
  resetEscGuard();

  if (isClock) {
    // 正在计时：点击首页时间直接进入计时器页面；否则按「页面工具 - 时钟」设置的默认打开页面
    clockViewMode = timerState.status === 'running' || clockPrefs.defaultView === 'timer' ? 'timer' : 'time';
    applyClockPrefs({ force: true });
    updateClockModeUi();
    renderTimerDigits();
    renderTimerControls();
  } else {
    renderCalendarView();
  }

  view.hidden = false;
  void view.offsetWidth;
  view.classList.add('is-open');
  els.body.classList.add('immersion-open');
  playImmersionEnter(inner, originEl);
  immersionOpenTimer = window.setTimeout(() => {
    immersionOpenTimer = 0;
    if (session !== immersionSession) return;
    if (!clockViewOpen && !calendarViewOpen) return;
    if (view.hidden) return;
    view.focus({ preventScroll: true });
  }, 30);
}

function openClockView() {
  openImmersionView('clock');
}

/** 全屏时钟 / 日历右上角设置按钮：关闭沉浸界面并直达设置中心「页面工具 - 时钟」。 */
function openClockToolsSettings() {
  openDrawer('siteTools', { scrollTo: 'clock' });
}

function openCalendarView() {
  const now = new Date();
  calendarViewYear = now.getFullYear();
  calendarViewMonth = now.getMonth();
  calendarSelectedKey = '';
  closeCalendarJumpModal({ restoreFocus: false });
  closeCountdownModal({ restoreFocus: false });
  closeReminderModal({ restoreFocus: false });
  openImmersionView('calendar');
}

function closeImmersionView({ immediate = false } = {}) {
  if (!clockViewOpen && !calendarViewOpen) return;
  // 关闭过渡已在进行时忽略重复触发（例如连按多次 Esc），避免生成多个关闭回调互相覆盖
  if (immersionClosing && !immediate) return;
  if (isTimerLapModalOpen()) closeTimerLapModal({ restoreFocus: false });
  cancelCalendarPageTurn();
  timerResetHold.cancel();

  const isClock = clockViewOpen;
  const view = isClock ? els.clockView : els.calendarView;
  const inner = isClock ? els.clockViewInner : els.calendarScene;
  const originEl = isClock ? els.clockTime : els.clockDate;

  immersionSession += 1;
  const session = immersionSession;
  immersionClosing = true;
  clearImmersionTimers();
  cancelImmersionAnimations();
  resetEscGuard();

  const finish = () => {
    // 已被重新打开或新的关闭流程取代：丢弃这次过期回调，绝不隐藏新界面或重置状态
    if (session !== immersionSession || !immersionClosing) return;
    pendingImmersionFinish = null;
    cancelImmersionAnimations();
    immersionClosing = false;
    view.classList.remove('is-open');
    view.hidden = true;
    clockViewOpen = false;
    calendarViewOpen = false;
    closeCalendarJumpModal({ restoreFocus: false });
    closeCountdownModal({ restoreFocus: false });
    closeReminderModal({ restoreFocus: false });
    els.body.classList.remove('immersion-open');
    resetEscGuard();
    if (document.fullscreenElement) exitImmersionFullscreen(document.fullscreenElement);
    if (immersionReturnFocus && document.contains(immersionReturnFocus)) {
      // 焦点归位后不显示浏览器默认焦点框（避免关闭沉浸界面后首页时间 / 日期出现白色边框）；
      // 一旦焦点移走即移除标记，之后通过 Tab 等方式重新聚焦仍正常显示焦点框
      const target = immersionReturnFocus;
      target.classList.add('is-return-focus');
      target.addEventListener(
        'blur',
        () => {
          target.classList.remove('is-return-focus');
        },
        { once: true }
      );
      target.focus({ preventScroll: true });
    }
    immersionReturnFocus = null;
  };
  pendingImmersionFinish = finish;

  if (immediate || reducedMotion()) {
    finish();
    return;
  }
  view.classList.remove('is-open');
  playImmersionLeave(inner, originEl, finish);
  // 双重保险：即便动画完成事件/定时器被浏览器节流延迟，也由独立兜底定时器完成收尾
  window.setTimeout(() => {
    if (session === immersionSession && immersionClosing) finish();
  }, 440);
}

/** 浏览器全屏时隐藏全屏时钟的「计时器 / 时间」「翻页 / 表盘」「正计时 / 倒计时」切换按钮（退出全屏后恢复）。 */
function syncClockFullscreenUi() {
  if (!els.clockView) return;
  els.clockView.classList.toggle('is-fullscreen', document.fullscreenElement === els.clockView);
  setEscHints(escArmed);
}

async function toggleClockFullscreen() {
  try {
    if (document.fullscreenElement) {
      clockFullscreenIgnoreExit = true;
      await document.exitFullscreen();
    } else if (els.clockView && typeof els.clockView.requestFullscreen === 'function') {
      await els.clockView.requestFullscreen();
    } else {
      throw new Error('unsupported');
    }
    syncClockFullscreenUi();
  } catch (_) {
    clockFullscreenIgnoreExit = false;
    syncClockFullscreenUi();
    toast('当前环境不支持浏览器全屏', true);
  }
}

/* ------------------------------ 农历与中国节假日数据 ------------------------------ */

/** 1900–2100 年农历数据（每年 1 个 16 进制数：闰月、大小月、闰月大小） */
const LUNAR_INFO = [
  0x04bd8, 0x04ae0, 0x0a570, 0x054d5, 0x0d260, 0x0d950, 0x16554, 0x056a0, 0x09ad0, 0x055d2,
  0x04ae0, 0x0a5b6, 0x0a4d0, 0x0d250, 0x1d255, 0x0b540, 0x0d6a0, 0x0ada2, 0x095b0, 0x14977,
  0x04970, 0x0a4b0, 0x0b4b5, 0x06a50, 0x06d40, 0x1ab54, 0x02b60, 0x09570, 0x052f2, 0x04970,
  0x06566, 0x0d4a0, 0x0ea50, 0x06e95, 0x05ad0, 0x02b60, 0x186e3, 0x092e0, 0x1c8d7, 0x0c950,
  0x0d4a0, 0x1d8a6, 0x0b550, 0x056a0, 0x1a5b4, 0x025d0, 0x092d0, 0x0d2b2, 0x0a950, 0x0b557,
  0x06ca0, 0x0b550, 0x15355, 0x04da0, 0x0a5b0, 0x14573, 0x052b0, 0x0a9a8, 0x0e950, 0x06aa0,
  0x0aea6, 0x0ab50, 0x04b60, 0x0aae4, 0x0a570, 0x05260, 0x0f263, 0x0d950, 0x05b57, 0x056a0,
  0x096d0, 0x04dd5, 0x04ad0, 0x0a4d0, 0x0d4d4, 0x0d250, 0x0d558, 0x0b540, 0x0b6a0, 0x195a6,
  0x095b0, 0x049b0, 0x0a974, 0x0a4b0, 0x0b27a, 0x06a50, 0x06d40, 0x0af46, 0x0ab60, 0x09570,
  0x04af5, 0x04970, 0x064b0, 0x074a3, 0x0ea50, 0x06b58, 0x055c0, 0x0ab60, 0x096d5, 0x092e0,
  0x0c960, 0x0d954, 0x0d4a0, 0x0da50, 0x07552, 0x056a0, 0x0abb7, 0x025d0, 0x092d0, 0x0cab5,
  0x0a950, 0x0b4a0, 0x0baa4, 0x0ad50, 0x055d9, 0x04ba0, 0x0a5b0, 0x15176, 0x052b0, 0x0a930,
  0x07954, 0x06aa0, 0x0ad50, 0x05b52, 0x04b60, 0x0a6e6, 0x0a4e0, 0x0d260, 0x0ea65, 0x0d530,
  0x05aa0, 0x076a3, 0x096d0, 0x04afb, 0x04ad0, 0x0a4d0, 0x1d0b6, 0x0d250, 0x0d520, 0x0dd45,
  0x0b5a0, 0x056d0, 0x055b2, 0x049b0, 0x0a577, 0x0a4b0, 0x0aa50, 0x1b255, 0x06d20, 0x0ada0,
  0x14b63, 0x09370, 0x049f8, 0x04970, 0x064b0, 0x168a6, 0x0ea50, 0x06b20, 0x1a6c4, 0x0aae0,
  0x0a2e0, 0x0d2e3, 0x0c960, 0x0d557, 0x0d4a0, 0x0da50, 0x05d55, 0x056a0, 0x0a6d0, 0x055d4,
  0x052d0, 0x0a9b8, 0x0a950, 0x0b4a0, 0x0b6a6, 0x0ad50, 0x055a0, 0x0aba4, 0x0a5b0, 0x052b0,
  0x0b273, 0x06930, 0x07337, 0x06aa0, 0x0ad50, 0x14b55, 0x04b60, 0x0a570, 0x054e4, 0x0d160,
  0x0e968, 0x0d520, 0x0daa0, 0x16aa6, 0x056d0, 0x04ae0, 0x0a9d4, 0x0a2d0, 0x0d150, 0x0f252,
  0x0d520,
];

const LUNAR_MONTH_NAMES = ['正', '二', '三', '四', '五', '六', '七', '八', '九', '十', '冬', '腊'];
const LUNAR_DAY_NAMES = [
  '初一', '初二', '初三', '初四', '初五', '初六', '初七', '初八', '初九', '初十',
  '十一', '十二', '十三', '十四', '十五', '十六', '十七', '十八', '十九', '二十',
  '廿一', '廿二', '廿三', '廿四', '廿五', '廿六', '廿七', '廿八', '廿九', '三十',
];
const SOLAR_FESTIVALS = {
  '1-1': '元旦',
  '5-1': '劳动节',
  '10-1': '国庆节',
};
const LUNAR_FESTIVALS = {
  '1-1': '春节',
  '1-15': '元宵节',
  '2-2': '龙抬头',
  '5-5': '端午节',
  '7-7': '七夕节',
  '7-15': '中元节',
  '8-15': '中秋节',
  '9-9': '重阳节',
  '12-8': '腊八节',
  '12-23': '小年',
};

function lunarYearDays(year) {
  let sum = 348;
  for (let mask = 0x8000; mask > 0x8; mask >>= 1) {
    sum += LUNAR_INFO[year - 1900] & mask ? 1 : 0;
  }
  return sum + lunarLeapDays(year);
}

function lunarLeapMonth(year) {
  return LUNAR_INFO[year - 1900] & 0xf;
}

function lunarLeapDays(year) {
  if (!lunarLeapMonth(year)) return 0;
  return LUNAR_INFO[year - 1900] & 0x10000 ? 30 : 29;
}

function lunarMonthDays(year, month) {
  return LUNAR_INFO[year - 1900] & (0x10000 >> month) ? 30 : 29;
}

function solarToLunar(date) {
  const target = Date.UTC(date.getFullYear(), date.getMonth(), date.getDate());
  const base = Date.UTC(1900, 0, 31);
  let offset = Math.floor((target - base) / 86400000);
  if (!Number.isFinite(offset) || offset < 0) return null;
  let i;
  let temp = 0;
  for (i = 1900; i < 2101 && offset > 0; i += 1) {
    temp = lunarYearDays(i);
    offset -= temp;
  }
  if (offset < 0) {
    offset += temp;
    i -= 1;
  }
  if (i > 2100) return null;
  const year = i;
  const leap = lunarLeapMonth(year);
  let isLeap = false;
  for (i = 1; i < 13 && offset > 0; i += 1) {
    if (leap > 0 && i === leap + 1 && !isLeap) {
      i -= 1;
      isLeap = true;
      temp = lunarLeapDays(year);
    } else {
      temp = lunarMonthDays(year, i);
    }
    if (isLeap && i === leap + 1) isLeap = false;
    offset -= temp;
  }
  if (offset === 0 && leap > 0 && i === leap + 1) {
    if (isLeap) {
      isLeap = false;
    } else {
      isLeap = true;
      i -= 1;
    }
  }
  if (offset < 0) {
    offset += temp;
    i -= 1;
  }
  return { year, month: i, day: offset + 1, isLeap };
}

/** 农历 → 阳历：返回本地日期对象；年份 / 月份 / 日期非法（含不存在的闰月、超过当月天数）返回 null。 */
function lunarToSolar(year, month, day, isLeap = false) {
  if (!Number.isInteger(year) || year < 1900 || year > 2100) return null;
  if (!Number.isInteger(month) || month < 1 || month > 12) return null;
  const leap = lunarLeapMonth(year);
  if (isLeap && leap !== month) return null;
  const days = isLeap ? lunarLeapDays(year) : lunarMonthDays(year, month);
  if (!Number.isInteger(day) || day < 1 || day > days) return null;
  let offset = 0;
  for (let y = 1900; y < year; y += 1) offset += lunarYearDays(y);
  for (let m = 1; m < month; m += 1) {
    offset += lunarMonthDays(year, m);
    if (leap === m) offset += lunarLeapDays(year);
  }
  if (isLeap) offset += lunarMonthDays(year, month);
  offset += day - 1;
  const d = new Date(Date.UTC(1900, 0, 31) + offset * 86400000);
  const result = new Date(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate());
  if (result.getFullYear() < 1900 || result.getFullYear() > 2100) return null;
  return result;
}

function qingmingDay(year) {
  if (year >= 2000 && year <= 2099) {
    const y = year % 100;
    return Math.floor(y * 0.2422 + 4.81) - Math.floor(y / 4);
  }
  if (year >= 1900 && year < 2000) {
    const y = year % 100;
    return Math.floor(y * 0.2422 + 5.59) - Math.floor(y / 4);
  }
  return 4;
}

function getCalendarInfo(date) {
  const year = date.getFullYear();
  const month = date.getMonth() + 1;
  const day = date.getDate();
  const lunar = solarToLunar(date);
  const festivals = [];
  const solarKey = `${month}-${day}`;
  if (SOLAR_FESTIVALS[solarKey]) festivals.push(SOLAR_FESTIVALS[solarKey]);
  if (month === 4 && day === qingmingDay(year)) festivals.push('清明节');
  if (lunar) {
    // 除夕：农历腊月最后一天（非闰月）
    if (!lunar.isLeap && lunar.month === 12 && lunar.day === lunarMonthDays(lunar.year, 12)) {
      festivals.push('除夕');
    }
    if (!lunar.isLeap) {
      const lunarKey = `${lunar.month}-${lunar.day}`;
      if (LUNAR_FESTIVALS[lunarKey]) festivals.push(LUNAR_FESTIVALS[lunarKey]);
    }
  }
  let label = '';
  if (festivals.length) {
    label = festivals.join('·');
  } else if (lunar) {
    label =
      lunar.day === 1
        ? `${lunar.isLeap ? '闰' : ''}${LUNAR_MONTH_NAMES[lunar.month - 1]}月`
        : LUNAR_DAY_NAMES[lunar.day - 1];
  }
  const lunarFull = lunar
    ? `农历${lunar.isLeap ? '闰' : ''}${LUNAR_MONTH_NAMES[lunar.month - 1]}月${LUNAR_DAY_NAMES[lunar.day - 1]}`
    : '';
  return { lunar, label, isFestival: festivals.length > 0, festivals, lunarFull };
}

/* ---------- 日历语言（中文 / English）：默认跟随系统语言，可用 T 键切换 ---------- */

const CALENDAR_PREF_KEY = 'inewtab.calendarPrefs.v1';
const CAL_MONTHS_FULL_EN = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];
const CAL_MONTHS_SHORT_EN = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const CAL_WEEKDAYS_ZH = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'];
const CAL_WEEKDAYS_EN = ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'];
const CAL_WEEKDAYS_FULL_EN = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
// 节日英文对照（英文模式下替换中文节日名）
const CAL_FESTIVAL_EN = {
  '元旦': "New Year's Day",
  '劳动节': 'Labor Day',
  '国庆节': 'National Day',
  '清明节': 'Qingming Festival',
  '除夕': "New Year's Eve",
  '春节': 'Spring Festival',
  '元宵节': 'Lantern Festival',
  '龙抬头': 'Longtaitou Festival',
  '端午节': 'Dragon Boat Festival',
  '七夕节': 'Qixi Festival',
  '中元节': 'Ghost Festival',
  '中秋节': 'Mid-Autumn Festival',
  '重阳节': 'Double Ninth Festival',
  '腊八节': 'Laba Festival',
  '小年': 'Little New Year',
};

/** 根据系统首选语言决定日历语言：中文系统 → 中文，英文系统 → 英文，其余 / 无法识别默认中文。 */
function detectCalendarLang() {
  try {
    const list = navigator.languages && navigator.languages.length ? navigator.languages : [navigator.language || ''];
    const primary = String(list[0] || '').toLowerCase();
    if (primary.startsWith('zh')) return 'zh';
    if (primary.startsWith('en')) return 'en';
  } catch (_) {
    /* 忽略：回退默认中文 */
  }
  return 'zh';
}

function loadCalendarLang() {
  try {
    const raw = JSON.parse(localStorage.getItem(CALENDAR_PREF_KEY) || 'null');
    if (raw && (raw.lang === 'zh' || raw.lang === 'en')) return raw.lang;
  } catch (_) {
    /* 存储损坏时按系统语言探测 */
  }
  return detectCalendarLang();
}

function saveCalendarLang() {
  try {
    localStorage.setItem(CALENDAR_PREF_KEY, JSON.stringify({ lang: calendarLang }));
  } catch (_) {
    /* 本地存储不可用时仅本次生效 */
  }
}

let calendarLang = loadCalendarLang();

function setCalendarLanguage(lang, { persist = true } = {}) {
  const next = lang === 'en' ? 'en' : 'zh';
  if (calendarLang !== next) {
    calendarLang = next;
    if (persist) saveCalendarLang();
  }
  if (calendarViewOpen) renderCalendarView();
  if (countdownModalOpen) {
    syncCountdownModalLang();
    renderCountdownList();
    updateCountdownPreview();
  }
  if (reminderModalOpen) {
    syncReminderModalLang();
    syncReminderModalMode();
    renderReminderList();
    updateReminderPreview();
  }
  // 底部快捷键说明随语言同步
  setEscHints(escArmed);
}

function toggleCalendarLanguage() {
  setCalendarLanguage(calendarLang === 'zh' ? 'en' : 'zh');
}

/* ---------- 切月翻页动画：旧页从右下角沿对角线揭起，折向纸背后滑出左上角 ---------- */

const CALENDAR_TURN_MS = 560;

/** 结束并移除正在进行的翻页遮罩（不改变日历数据）。 */
function cancelCalendarPageTurn() {
  const state = calendarTurnState;
  if (!state) return;
  calendarTurnState = null;
  if (state.raf) cancelAnimationFrame(state.raf);
  if (state.overlay && state.overlay.parentNode) state.overlay.parentNode.removeChild(state.overlay);
}

/** 克隆当前纸页内容用于翻页动画（去掉 id 并禁用交互，避免重复节点）。 */
function cloneCalendarSheet({ keepTodayVisible = false } = {}) {
  if (!els.calendarPaper) return null;
  const sheet = els.calendarPaper.querySelector('.calendar-sheet');
  if (!sheet) return null;
  const clone = sheet.cloneNode(true);
  clone.removeAttribute('id');
  clone.querySelectorAll('[id]').forEach((node) => node.removeAttribute('id'));
  clone.querySelectorAll('.calendar-today-btn').forEach((btn) => {
    if (!keepTodayVisible) btn.classList.remove('is-visible');
    btn.setAttribute('tabindex', '-1');
  });
  clone.querySelectorAll('button').forEach((btn) => btn.setAttribute('tabindex', '-1'));
  clone.classList.add('calendar-turn-clone');
  clone.setAttribute('inert', '');
  clone.setAttribute('aria-hidden', 'true');
  return clone;
}

/** 在重绘前克隆当前纸页内容，作为翻页动画的“旧页”。 */
function captureCalendarPageSnapshot() {
  return cloneCalendarSheet();
}

/**
 * 在纸页上播放翻页动画，折线 x+y=T 为折起 / 覆盖的分界线：
 * - direction = 'next'（下个月）：旧页从右下角揭起，T 从 W+H 递减到 0，折线外露出新页；
 * - direction = 'prev'（上个月）：上一月纸张从左上角向右下角覆盖，T 从 0 递增到 W+H；
 *   覆盖层为刚渲染的新页克隆（x+y<=T），下方保留当前页快照（x+y>=T），覆盖完成后移除遮罩。
 */
function startCalendarPageTurn(snapshot, direction = 'next') {
  if (!els.calendarPaper || !calendarViewOpen) return;
  const isPrev = direction === 'prev';
  // 返回上个月时覆盖层是“新页”（重绘后已在 DOM 中的上一月页），底层是被覆盖的旧页快照；
  // 下个月时被揭起的是重绘前的旧页快照，无需底层
  const coveringSnapshot = isPrev ? cloneCalendarSheet({ keepTodayVisible: true }) : snapshot;
  if (!coveringSnapshot) return;
  if (typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  cancelCalendarPageTurn();
  const overlay = document.createElement('div');
  overlay.className = `calendar-turn${isPrev ? ' is-prev' : ''}`;
  overlay.dataset.direction = isPrev ? 'prev' : 'next';
  overlay.setAttribute('aria-hidden', 'true');
  const shadow = document.createElement('div');
  shadow.className = 'calendar-turn-shadow';
  const underLayer = document.createElement('div');
  underLayer.className = 'calendar-turn-under';
  if (isPrev && snapshot) underLayer.append(snapshot);
  const oldLayer = document.createElement('div');
  oldLayer.className = 'calendar-turn-old';
  const shade = document.createElement('div');
  shade.className = 'calendar-turn-shade';
  oldLayer.append(coveringSnapshot, shade);
  const flap = document.createElement('div');
  flap.className = 'calendar-turn-flap';
  overlay.append(shadow, underLayer, oldLayer, flap);
  els.calendarPaper.appendChild(overlay);

  const W = overlay.clientWidth;
  const H = overlay.clientHeight;
  if (!W || !H) {
    overlay.remove();
    return;
  }
  const S0 = W + H;
  const RECT = [[0, 0], [W, 0], [W, H], [0, H]];
  const HIDDEN = 'polygon(0 0, 0 0, 0 0)';

  /** Sutherland–Hodgman：保留 fn(x, y) >= 0 的半平面。 */
  const clipHalf = (poly, fn) => {
    const out = [];
    const n = poly.length;
    for (let i = 0; i < n; i += 1) {
      const a = poly[i];
      const b = poly[(i + 1) % n];
      const fa = fn(a[0], a[1]);
      const fb = fn(b[0], b[1]);
      if (fa >= 0) out.push(a);
      if ((fa >= 0) !== (fb >= 0)) {
        const denom = fa - fb;
        if (denom !== 0) {
          const u = fa / denom;
          out.push([a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u]);
        }
      }
    }
    return out;
  };

  const toPolygon = (poly) => {
    if (poly.length < 3) return HIDDEN;
    let area = 0;
    for (let i = 0; i < poly.length; i += 1) {
      const a = poly[i];
      const b = poly[(i + 1) % poly.length];
      area += a[0] * b[1] - b[0] * a[1];
    }
    if (Math.abs(area) < 0.5) return HIDDEN;
    return `polygon(${poly.map(([x, y]) => `${Math.round(x * 10) / 10}px ${Math.round(y * 10) / 10}px`).join(',')})`;
  };

  const renderAt = (p) => {
    // next：折线从右下角扫向左上角（T 递减）；prev：从左上角扫向右下角覆盖（T 递增）
    const T = S0 * (isPrev ? p : 1 - p);
    const oldPoly = clipHalf(RECT, (x, y) => T - x - y);
    oldLayer.style.clipPath = toPolygon(oldPoly);
    if (isPrev) {
      // 未被覆盖的右下区域保留当前页快照
      underLayer.style.clipPath = toPolygon(clipHalf(RECT, (x, y) => x + y - T));
    }
    // 折线另一侧区域 → 沿折线 x+y=T 镜像成纸背
    const peeled = clipHalf(RECT, (x, y) => x + y - T);
    let flapPoly = peeled.map(([x, y]) => [T - y, T - x]);
    flapPoly = clipHalf(flapPoly, (x) => x);
    flapPoly = clipHalf(flapPoly, (x) => W - x);
    flapPoly = clipHalf(flapPoly, (x, y) => y);
    flapPoly = clipHalf(flapPoly, (x, y) => H - y);
    flap.style.clipPath = toPolygon(flapPoly);
    overlay.style.setProperty('--fold-pos', `${(Math.max(0, T) / Math.SQRT2).toFixed(2)}px`);
    shadow.style.opacity = Math.sin(Math.PI * Math.min(1, p * 1.06)).toFixed(3);
  };

  const token = {};
  let startAt = 0;
  const frame = (now) => {
    if (!calendarTurnState || calendarTurnState.token !== token) return;
    if (!startAt) startAt = now;
    const t = Math.max(0, Math.min(1, (now - startAt) / CALENDAR_TURN_MS));
    const eased = t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
    renderAt(eased);
    if (t >= 1) {
      calendarTurnState = null;
      overlay.remove();
      return;
    }
    calendarTurnState.raf = requestAnimationFrame(frame);
  };
  renderAt(0);
  calendarTurnState = { token, overlay, raf: requestAnimationFrame(frame) };
}

/** 切换月份：delta 为 -1 上个月（左上角覆盖）/ +1 下个月（右下角揭页），跨年自动处理。 */
function shiftCalendarMonth(delta) {
  if (!calendarViewOpen) return;
  const snapshot = captureCalendarPageSnapshot();
  const target = new Date(calendarViewYear, calendarViewMonth + delta, 1);
  calendarViewYear = target.getFullYear();
  calendarViewMonth = target.getMonth();
  calendarSelectedKey = '';
  renderCalendarView();
  startCalendarPageTurn(snapshot, delta < 0 ? 'prev' : 'next');
}

/** 快速回到今天（当前真实年月）；仅在非当前月份时由右下角「今天」按钮触发。 */
function goToCalendarToday() {
  if (!calendarViewOpen) return;
  const snapshot = captureCalendarPageSnapshot();
  const now = new Date();
  const direction =
    now.getFullYear() * 12 + now.getMonth() < calendarViewYear * 12 + calendarViewMonth ? 'prev' : 'next';
  calendarViewYear = now.getFullYear();
  calendarViewMonth = now.getMonth();
  calendarSelectedKey = '';
  renderCalendarView();
  startCalendarPageTurn(snapshot, direction);
}

/* ---------- 指定日期跳转：右侧圆形「跳转」按钮 + 日期选择弹窗（支持阳历 / 农历） ---------- */

function calendarDateKey(year, monthIndex, day) {
  return `${year}-${pad2(monthIndex + 1)}-${pad2(day)}`;
}

/** 解析并校验 YYYY-MM-DD（1900–2100 年有效阳历日期），失败返回 null。 */
function parseSolarDateKey(raw) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(raw || '');
  if (!m) return null;
  const year = Number(m[1]);
  const monthIndex = Number(m[2]) - 1;
  const day = Number(m[3]);
  const date = new Date(year, monthIndex, day);
  if (year < 1900 || year > 2100 || date.getFullYear() !== year || date.getMonth() !== monthIndex || date.getDate() !== day) return null;
  return date;
}

function lunarMonthOptionLabel(month, isLeap, isEn) {
  if (isEn) return isLeap ? `Leap ${month}` : `Month ${month}`;
  return `${isLeap ? '闰' : ''}${LUNAR_MONTH_NAMES[month - 1]}月`;
}

function lunarDayOptionLabel(day, isEn) {
  return isEn ? `Day ${day}` : LUNAR_DAY_NAMES[day - 1];
}

function populateLunarYearOptions(selectedYear) {
  const sel = els.calendarJumpLunarYear;
  if (!sel) return;
  const isEn = calendarLang === 'en';
  const target = clamp(Math.floor(Number(selectedYear) || Number(sel.value) || new Date().getFullYear()), 1900, 2100);
  const frag = document.createDocumentFragment();
  for (let y = 1900; y <= 2100; y += 1) {
    const opt = document.createElement('option');
    opt.value = String(y);
    opt.textContent = isEn ? String(y) : `${y}年`;
    frag.appendChild(opt);
  }
  sel.replaceChildren(frag);
  sel.value = String(target);
}

function populateLunarMonthOptions(year, selectedValue) {
  const sel = els.calendarJumpLunarMonth;
  if (!sel) return;
  const isEn = calendarLang === 'en';
  const leap = lunarLeapMonth(year);
  const values = [];
  const frag = document.createDocumentFragment();
  for (let m = 1; m <= 12; m += 1) {
    const regular = document.createElement('option');
    regular.value = String(m);
    regular.textContent = lunarMonthOptionLabel(m, false, isEn);
    frag.appendChild(regular);
    values.push(String(m));
    if (leap === m) {
      const leapOpt = document.createElement('option');
      leapOpt.value = `L${m}`;
      leapOpt.textContent = lunarMonthOptionLabel(m, true, isEn);
      frag.appendChild(leapOpt);
      values.push(`L${m}`);
    }
  }
  sel.replaceChildren(frag);
  let target = String(selectedValue == null ? '' : selectedValue);
  if (!values.includes(target)) {
    const stripped = String(Number(target.replace(/^L/, '')) || 1);
    target = values.includes(stripped) ? stripped : '1';
  }
  sel.value = target;
}

function lunarSelectionDays(year, monthValue) {
  const isLeap = String(monthValue || '').startsWith('L');
  const month = Number(isLeap ? String(monthValue).slice(1) : monthValue) || 1;
  const days = isLeap ? lunarLeapDays(year) : lunarMonthDays(year, month);
  return days || 29;
}

function populateLunarDayOptions(year, monthValue, selectedDay) {
  const sel = els.calendarJumpLunarDay;
  if (!sel) return;
  const isEn = calendarLang === 'en';
  const max = lunarSelectionDays(year, monthValue);
  const target = clamp(Math.floor(Number(selectedDay) || Number(sel.value) || 1), 1, max);
  const frag = document.createDocumentFragment();
  for (let d = 1; d <= max; d += 1) {
    const opt = document.createElement('option');
    opt.value = String(d);
    opt.textContent = lunarDayOptionLabel(d, isEn);
    frag.appendChild(opt);
  }
  sel.replaceChildren(frag);
  sel.value = String(target);
}

/** 用阳历日期初始化农历年 / 月 / 日下拉框。 */
function syncLunarSelectsFromDate(date) {
  if (!els.calendarJumpLunarYear) return false;
  const lunar = date ? solarToLunar(date) : null;
  if (!lunar) {
    populateLunarYearOptions(date ? date.getFullYear() : new Date().getFullYear());
    populateLunarMonthOptions(Number(els.calendarJumpLunarYear.value), '1');
    populateLunarDayOptions(Number(els.calendarJumpLunarYear.value), els.calendarJumpLunarMonth.value, 1);
    return false;
  }
  populateLunarYearOptions(lunar.year);
  populateLunarMonthOptions(lunar.year, lunar.isLeap ? `L${lunar.month}` : String(lunar.month));
  populateLunarDayOptions(lunar.year, els.calendarJumpLunarMonth.value, lunar.day);
  return true;
}

function readLunarSelection() {
  const year = Number(els.calendarJumpLunarYear && els.calendarJumpLunarYear.value) || 0;
  const rawMonth = String((els.calendarJumpLunarMonth && els.calendarJumpLunarMonth.value) || '1');
  const isLeap = rawMonth.startsWith('L');
  const month = Number(isLeap ? rawMonth.slice(1) : rawMonth) || 0;
  const day = Number(els.calendarJumpLunarDay && els.calendarJumpLunarDay.value) || 0;
  return { year, month, day, isLeap };
}

function updateCalendarJumpPreview() {
  const node = els.calendarJumpPreview;
  if (!node) return;
  const isEn = calendarLang === 'en';
  node.classList.remove('is-invalid');
  if (calendarJumpMode === 'lunar') {
    const sel = readLunarSelection();
    const solar = lunarToSolar(sel.year, sel.month, sel.day, sel.isLeap);
    if (!solar) {
      node.textContent = isEn ? 'Invalid lunar date' : '无效的农历日期';
      node.classList.add('is-invalid');
      return;
    }
    node.textContent = isEn
      ? `Solar: ${CAL_MONTHS_SHORT_EN[solar.getMonth()]} ${solar.getDate()}, ${solar.getFullYear()}`
      : `对应阳历：${solar.getFullYear()}年${solar.getMonth() + 1}月${solar.getDate()}日`;
    return;
  }
  const date = parseSolarDateKey(els.calendarJumpInput && els.calendarJumpInput.value);
  if (!date) {
    node.textContent = isEn ? 'Please choose a valid date (1900–2100)' : '请选择 1900–2100 年之间的有效日期';
    node.classList.add('is-invalid');
    return;
  }
  const lunar = solarToLunar(date);
  if (!lunar) {
    node.textContent = '';
    return;
  }
  node.textContent = isEn
    ? `Lunar: ${lunar.year}, ${lunar.isLeap ? 'leap ' : ''}month ${lunar.month}, day ${lunar.day}`
    : `对应农历：${lunar.year}年${lunar.isLeap ? '闰' : ''}${LUNAR_MONTH_NAMES[lunar.month - 1]}月${LUNAR_DAY_NAMES[lunar.day - 1]}`;
}

function setCalendarJumpMode(mode, { sync = true } = {}) {
  const next = mode === 'lunar' ? 'lunar' : 'solar';
  if (sync && next !== calendarJumpMode) {
    if (next === 'lunar') {
      // 阳历 → 农历：用当前输入的阳历日期反推农历下拉选项
      const date = parseSolarDateKey(els.calendarJumpInput && els.calendarJumpInput.value);
      syncLunarSelectsFromDate(date);
    } else {
      // 农历 → 阳历：把当前农历选择换算成阳历回填输入框
      const sel = readLunarSelection();
      const solar = lunarToSolar(sel.year, sel.month, sel.day, sel.isLeap);
      if (solar && els.calendarJumpInput) els.calendarJumpInput.value = calendarDateKey(solar.getFullYear(), solar.getMonth(), solar.getDate());
    }
  }
  calendarJumpMode = next;
  const lunarMode = next === 'lunar';
  if (els.calendarJumpTabSolar) {
    els.calendarJumpTabSolar.classList.toggle('is-active', !lunarMode);
    els.calendarJumpTabSolar.setAttribute('aria-selected', String(!lunarMode));
  }
  if (els.calendarJumpTabLunar) {
    els.calendarJumpTabLunar.classList.toggle('is-active', lunarMode);
    els.calendarJumpTabLunar.setAttribute('aria-selected', String(lunarMode));
  }
  if (els.calendarJumpSolarPane) els.calendarJumpSolarPane.hidden = lunarMode;
  if (els.calendarJumpLunarPane) els.calendarJumpLunarPane.hidden = !lunarMode;
  syncCalendarJumpLang();
}

function syncCalendarJumpLang() {
  const isEn = calendarLang === 'en';
  if (els.calendarJumpBtn) {
    const label = isEn ? 'Go' : '跳转';
    const title = isEn ? 'Jump to a date' : '跳转到指定日期';
    els.calendarJumpBtn.textContent = label;
    els.calendarJumpBtn.title = title;
    els.calendarJumpBtn.setAttribute('aria-label', title);
  }
  if (els.calendarJumpTitle) els.calendarJumpTitle.textContent = isEn ? 'Jump to date' : '跳转到指定日期';
  if (els.calendarJumpTabSolar) els.calendarJumpTabSolar.textContent = isEn ? 'Solar' : '阳历';
  if (els.calendarJumpTabLunar) els.calendarJumpTabLunar.textContent = isEn ? 'Lunar' : '农历';
  const tabs = document.querySelector('.calendar-jump-tabs');
  if (tabs) tabs.setAttribute('aria-label', isEn ? 'Date format' : '日期格式');
  if (els.calendarJumpInput) els.calendarJumpInput.setAttribute('aria-label', isEn ? 'Choose a solar date to jump to' : '选择要跳转的阳历日期');
  if (els.calendarJumpLunarYear) els.calendarJumpLunarYear.setAttribute('aria-label', isEn ? 'Lunar year' : '农历年份');
  if (els.calendarJumpLunarMonth) els.calendarJumpLunarMonth.setAttribute('aria-label', isEn ? 'Lunar month' : '农历月份');
  if (els.calendarJumpLunarDay) els.calendarJumpLunarDay.setAttribute('aria-label', isEn ? 'Lunar day' : '农历日期');
  if (els.calendarJumpCancel) els.calendarJumpCancel.textContent = isEn ? 'Cancel' : '取消';
  if (els.calendarJumpConfirm) els.calendarJumpConfirm.textContent = isEn ? 'Go' : '跳转';
  updateCalendarJumpPreview();
}

function openCalendarJumpModal() {
  if (!calendarViewOpen || calendarJumpOpen || !els.calendarJumpModal) return;
  if (countdownModalOpen) closeCountdownModal({ restoreFocus: false });
  if (reminderModalOpen) closeReminderModal({ restoreFocus: false });
  const now = new Date();
  const isCurrentMonth = calendarViewYear === now.getFullYear() && calendarViewMonth === now.getMonth();
  const fallback = isCurrentMonth
    ? calendarDateKey(now.getFullYear(), now.getMonth(), now.getDate())
    : calendarDateKey(calendarViewYear, calendarViewMonth, 1);
  calendarJumpOpen = true;
  if (els.calendarJumpInput) els.calendarJumpInput.value = calendarSelectedKey || fallback;
  syncCalendarJumpLang();
  const initialDate = parseSolarDateKey(els.calendarJumpInput && els.calendarJumpInput.value) || now;
  syncLunarSelectsFromDate(initialDate);
  setCalendarJumpMode(calendarJumpMode, { sync: false });
  els.calendarJumpModal.hidden = false;
  void els.calendarJumpModal.offsetWidth;
  els.calendarJumpModal.classList.add('is-open');
  const focusTarget = calendarJumpMode === 'lunar' ? els.calendarJumpLunarYear || els.calendarJumpInput : els.calendarJumpInput;
  window.setTimeout(() => {
    if (calendarJumpOpen && focusTarget && typeof focusTarget.focus === 'function') focusTarget.focus({ preventScroll: true });
  }, 30);
}

function closeCalendarJumpModal({ restoreFocus = true } = {}) {
  if (!calendarJumpOpen) return;
  calendarJumpOpen = false;
  if (els.calendarJumpModal) {
    els.calendarJumpModal.classList.remove('is-open');
    els.calendarJumpModal.hidden = true;
  }
  if (restoreFocus && els.calendarJumpBtn && document.contains(els.calendarJumpBtn)) {
    // 焦点归还按钮时不显示焦点描边，焦点移走即恢复（之后用 Tab 聚焦仍正常显示）
    const target = els.calendarJumpBtn;
    target.classList.add('is-return-focus');
    target.addEventListener(
      'blur',
      () => {
        target.classList.remove('is-return-focus');
      },
      { once: true }
    );
    target.focus({ preventScroll: true });
  }
}

function confirmCalendarJump() {
  if (!calendarJumpOpen) return;
  const isEn = calendarLang === 'en';
  let date = null;
  if (calendarJumpMode === 'lunar') {
    const sel = readLunarSelection();
    date = lunarToSolar(sel.year, sel.month, sel.day, sel.isLeap);
    if (!date) {
      toast(isEn ? 'Invalid lunar date, please choose again' : '无效的农历日期，请重新选择', true);
      return;
    }
  } else {
    const raw = els.calendarJumpInput ? els.calendarJumpInput.value : '';
    date = parseSolarDateKey(raw);
    if (!date) {
      toast(isEn ? 'Please choose a valid date between 1900 and 2100' : '请选择 1900–2100 年之间的有效日期', true);
      return;
    }
  }
  const snapshot = captureCalendarPageSnapshot();
  const direction =
    date.getFullYear() * 12 + date.getMonth() < calendarViewYear * 12 + calendarViewMonth ? 'prev' : 'next';
  calendarViewYear = date.getFullYear();
  calendarViewMonth = date.getMonth();
  calendarSelectedKey = calendarDateKey(date.getFullYear(), date.getMonth(), date.getDate());
  closeCalendarJumpModal();
  renderCalendarView();
  startCalendarPageTurn(snapshot, direction);
}

/* ---------- 全屏日历顶部：切月按钮 + 倒计时（默认最近的中国节日，可添加 / 删除自定义倒计时） ---------- */

const CALENDAR_COUNTDOWN_KEY = 'inewtab.calendarCountdowns.v1';
const CALENDAR_COUNTDOWN_SELECTED_KEY = 'inewtab.calendarCountdownSelected.v1';
const CALENDAR_COUNTDOWN_MAX = 50;
const CALENDAR_COUNTDOWN_NAME_MAX = 24;
// 过期（目标日期已过）满 7 天的倒计时自动删除；未满 7 天保留并置灰
const CALENDAR_COUNTDOWN_RETENTION_DAYS = 7;
// 展示中的倒计时事件剩余天数 <= 3（含当天）时文字自动变红
const CALENDAR_COUNTDOWN_URGENT_DAYS = 3;
let customCountdowns = loadCustomCountdowns();
let countdownModalOpen = false;
// 正在编辑的倒计时 id（空字符串表示新增模式）
let editingCountdownId = '';
// 手动选择在顶部展示的倒计时 id；空字符串表示默认展示时间最近（未过期）的一条
let selectedCountdownId = loadSelectedCountdownId();
// 最近一次渲染倒计时时的本地日期（YYYY-MM-DD），用于跨天自动刷新
let lastCalendarCountdownDay = '';
// 启动时清理已过期满 7 天的倒计时（含失效的手动选择）
pruneExpiredCountdowns();

function normalizeCountdownName(raw) {
  return typeof raw === 'string' ? raw.replace(/\s+/g, ' ').trim().slice(0, CALENDAR_COUNTDOWN_NAME_MAX) : '';
}

function createCountdownId() {
  return `cd-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

function calendarDayDiff(from, to) {
  const a = Date.UTC(from.getFullYear(), from.getMonth(), from.getDate());
  const b = Date.UTC(to.getFullYear(), to.getMonth(), to.getDate());
  return Math.round((b - a) / 86400000);
}

function startOfLocalDay(date) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

function sortCountdowns(list) {
  return list.slice().sort((a, b) => {
    if (a.date !== b.date) return a.date < b.date ? -1 : 1;
    const ca = Number(a.createdAt) || 0;
    const cb = Number(b.createdAt) || 0;
    if (ca !== cb) return ca - cb;
    return String(a.id).localeCompare(String(b.id));
  });
}

function loadCustomCountdowns() {
  try {
    const raw = JSON.parse(localStorage.getItem(CALENDAR_COUNTDOWN_KEY) || 'null');
    if (!Array.isArray(raw)) return [];
    const list = [];
    const seen = new Set();
    raw.forEach((item) => {
      if (!item || typeof item !== 'object') return;
      const name = normalizeCountdownName(item.name);
      const date = parseSolarDateKey(typeof item.date === 'string' ? item.date.trim() : '');
      if (!name || !date) return;
      const id = typeof item.id === 'string' && item.id.trim() ? item.id.trim().slice(0, 60) : createCountdownId();
      if (seen.has(id)) return;
      seen.add(id);
      if (list.length >= CALENDAR_COUNTDOWN_MAX) return;
      list.push({
        id,
        name,
        date: calendarDateKey(date.getFullYear(), date.getMonth(), date.getDate()),
        createdAt: Number(item.createdAt) || 0,
      });
    });
    return list;
  } catch (_) {
    return [];
  }
}

function saveCustomCountdowns() {
  try {
    localStorage.setItem(CALENDAR_COUNTDOWN_KEY, JSON.stringify(customCountdowns));
    return true;
  } catch (_) {
    return false;
  }
}

function formatCountdownDate(date, isEn) {
  return isEn
    ? `${CAL_MONTHS_SHORT_EN[date.getMonth()]} ${date.getDate()}, ${date.getFullYear()}`
    : `${date.getFullYear()}年${date.getMonth() + 1}月${date.getDate()}日`;
}

/** 从今天（含当天）向后查找最近的中国节日：遍历 getCalendarInfo 的节日（元旦 / 劳动节 / 国庆节 / 清明 / 除夕 / 农历节日）。 */
function findNearestChineseFestival(now) {
  const base = startOfLocalDay(now);
  for (let offset = 0; offset <= 800; offset += 1) {
    const date = new Date(base.getFullYear(), base.getMonth(), base.getDate() + offset);
    if (date.getFullYear() > 2100) break;
    const info = getCalendarInfo(date);
    if (info.festivals && info.festivals.length) {
      return { name: info.festivals[0], date, lunar: info.lunar };
    }
  }
  return null;
}

function loadSelectedCountdownId() {
  try {
    const raw = localStorage.getItem(CALENDAR_COUNTDOWN_SELECTED_KEY);
    return typeof raw === 'string' ? raw.trim().slice(0, 60) : '';
  } catch (_) {
    return '';
  }
}

function saveSelectedCountdownId() {
  try {
    if (selectedCountdownId) localStorage.setItem(CALENDAR_COUNTDOWN_SELECTED_KEY, selectedCountdownId);
    else localStorage.removeItem(CALENDAR_COUNTDOWN_SELECTED_KEY);
    return true;
  } catch (_) {
    return false;
  }
}

/** 清除手动选择，回到默认展示（时间最近的未过期事件）。 */
function clearSelectedCountdown({ persist = true } = {}) {
  if (!selectedCountdownId) return;
  selectedCountdownId = '';
  if (persist) saveSelectedCountdownId();
}

/**
 * 自动删除已过期满 7 天的倒计时（calendarDayDiff(today, date) <= -7）。
 * 删除成功时同步清理指向被删条目的手动选择；返回删除条数。
 */
function pruneExpiredCountdowns(now = new Date()) {
  const today = startOfLocalDay(now);
  const kept = [];
  let removedSelected = false;
  let removedCount = 0;
  customCountdowns.forEach((item) => {
    const date = parseSolarDateKey(item.date);
    if (date && calendarDayDiff(today, date) <= -CALENDAR_COUNTDOWN_RETENTION_DAYS) {
      removedCount += 1;
      if (item.id === selectedCountdownId) removedSelected = true;
      return;
    }
    kept.push(item);
  });
  if (!removedCount) return 0;
  const prev = customCountdowns.slice();
  customCountdowns = kept;
  if (!saveCustomCountdowns()) {
    customCountdowns = prev;
    return 0;
  }
  if (removedSelected) clearSelectedCountdown();
  return removedCount;
}

/**
 * 解析当前应展示的自定义倒计时：
 * 1. 手动选择的事件存在且未过期 → 展示它；
 * 2. 否则（未选择 / 所选已删除或过期）→ 默认展示时间最近的一条未过期事件。
 */
function resolveDisplayedCountdown(today) {
  const entries = customCountdowns
    .map((item) => ({ item, dateObj: parseSolarDateKey(item.date) }))
    .filter((entry) => entry.dateObj)
    .map((entry) => ({ ...entry, days: calendarDayDiff(today, entry.dateObj) }));
  if (selectedCountdownId) {
    const chosen = entries.find((entry) => entry.item.id === selectedCountdownId);
    if (chosen && chosen.days >= 0) return chosen;
    clearSelectedCountdown();
  }
  const upcoming = entries.filter((entry) => entry.days >= 0);
  if (!upcoming.length) return null;
  upcoming.sort((a, b) => {
    if (a.days !== b.days) return a.days - b.days;
    const ca = Number(a.item.createdAt) || 0;
    const cb = Number(b.item.createdAt) || 0;
    if (ca !== cb) return ca - cb;
    return String(a.item.id).localeCompare(String(b.item.id));
  });
  return upcoming[0];
}

/** 倒计时当前展示的事件：手动选择优先；否则默认最近一条未过期自定义倒计时；再无则回退到最近的中国节日。 */
function getActiveCountdown(now) {
  const today = startOfLocalDay(now);
  const displayed = resolveDisplayedCountdown(today);
  if (displayed) {
    return {
      kind: 'custom',
      name: displayed.item.name,
      date: displayed.dateObj,
      days: displayed.days,
    };
  }
  const festival = findNearestChineseFestival(today);
  if (!festival) return null;
  return {
    kind: 'festival',
    name: festival.name,
    date: festival.date,
    lunar: festival.lunar,
    days: calendarDayDiff(today, festival.date),
  };
}

/**
 * 倒计时主文案的分段：事件名与剩余天数高亮（默认蓝色、紧急红色），
 * 其余文字保持默认黑色；分段仍保留原有空格，使整行（含空格）都有连续下划线。
 */
function countdownHeadlineParts(active, isEn) {
  const name = active.kind === 'festival' && isEn ? CAL_FESTIVAL_EN[active.name] || active.name : active.name;
  if (active.days <= 0) {
    return isEn
      ? [{ text: 'Today is ' }, { text: name, hl: true }]
      : [{ text: '今天是 ' }, { text: name, hl: true }];
  }
  if (isEn) {
    return [
      { text: String(active.days), hl: true },
      { text: ` ${active.days === 1 ? 'day' : 'days'} until ` },
      { text: name, hl: true },
    ];
  }
  return [
    { text: '距离 ' },
    { text: name, hl: true },
    { text: ' 还有 ' },
    { text: String(active.days), hl: true },
    { text: ' 天' },
  ];
}

function countdownHeadline(active, isEn) {
  return countdownHeadlineParts(active, isEn)
    .map((part) => part.text)
    .join('');
}

/** 渲染倒计时主文案分段（事件名 / 剩余天数带 .calendar-countdown-hl 高亮）。 */
function renderCountdownHeadline(parts) {
  const main = els.calendarCountdownMain;
  if (!main) return;
  const frag = document.createDocumentFragment();
  parts.forEach((part) => {
    const span = document.createElement('span');
    span.className = `calendar-countdown-seg${part.hl ? ' calendar-countdown-hl' : ''}`;
    span.textContent = part.text;
    frag.appendChild(span);
  });
  main.replaceChildren(frag);
}

function countdownSubline(active, isEn) {
  const date = active.date;
  const dateText = formatCountdownDate(date, isEn);
  if (active.kind === 'custom') return `${dateText} · ${isEn ? 'Custom' : '自定义'}`;
  const lunar = active.lunar;
  if (!lunar) return dateText;
  // 阳历节日（元旦 / 劳动节 / 国庆节 / 清明）只显示阳历日期；农历节日补充农历日期
  const key = `${date.getMonth() + 1}-${date.getDate()}`;
  if (Object.prototype.hasOwnProperty.call(SOLAR_FESTIVALS, key) || active.name === '清明节') return dateText;
  const lunarText = isEn
    ? `Lunar ${lunar.isLeap ? 'Leap ' : ''}${lunar.month}/${lunar.day}`
    : `农历${lunar.isLeap ? '闰' : ''}${LUNAR_MONTH_NAMES[lunar.month - 1]}月${LUNAR_DAY_NAMES[lunar.day - 1]}`;
  return `${dateText} · ${lunarText}`;
}

function renderCalendarCountdown(now = new Date()) {
  const box = els.calendarCountdown;
  if (!box) return;
  const removed = pruneExpiredCountdowns(now);
  if (removed && countdownModalOpen) {
    // 弹窗打开期间跨天自动清理：同步刷新列表与编辑状态
    if (editingCountdownId && !customCountdowns.some((item) => item.id === editingCountdownId)) {
      resetCountdownFormToAdd();
    }
    syncCountdownModalLang();
    renderCountdownList();
    updateCountdownPreview();
  }
  const isEn = calendarLang === 'en';
  lastCalendarCountdownDay = calendarDateKey(now.getFullYear(), now.getMonth(), now.getDate());
  // 顶部倒计时不再显示「倒计时」标签（标签节点已移除），仅保留无障碍名称
  const tag = isEn ? 'Countdown' : '倒计时';
  const active = getActiveCountdown(now);
  const hint = isEn ? 'Click to add a custom countdown' : '点击添加自定义倒计时';
  if (!active) {
    renderCountdownHeadline([{ text: isEn ? 'No upcoming festival' : '暂无节日' }]);
    if (els.calendarCountdownSub) els.calendarCountdownSub.textContent = '';
    box.title = hint;
    box.setAttribute('aria-label', isEn ? `${tag}. ${hint}` : `${tag}。${hint}`);
    box.classList.remove('is-custom', 'is-urgent');
    return;
  }
  const parts = countdownHeadlineParts(active, isEn);
  const main = countdownHeadline(active, isEn);
  const sub = countdownSubline(active, isEn);
  renderCountdownHeadline(parts);
  if (els.calendarCountdownSub) els.calendarCountdownSub.textContent = sub;
  box.title = `${main} · ${hint}`;
  box.setAttribute('aria-label', isEn ? `${tag}: ${main}. ${hint}` : `${tag}：${main}。${hint}`);
  box.classList.toggle('is-custom', active.kind === 'custom');
  // 仅剩 3 天及以内（含今天）自动标红；其余默认黑色
  box.classList.toggle('is-urgent', active.days <= CALENDAR_COUNTDOWN_URGENT_DAYS);
}

function syncCalendarTopbarLang() {
  const isEn = calendarLang === 'en';
  const prevTitle = isEn ? 'Previous month' : '上个月';
  const nextTitle = isEn ? 'Next month' : '下个月';
  if (els.calendarPrevBtn) {
    els.calendarPrevBtn.title = prevTitle;
    els.calendarPrevBtn.setAttribute('aria-label', prevTitle);
  }
  if (els.calendarNextBtn) {
    els.calendarNextBtn.title = nextTitle;
    els.calendarNextBtn.setAttribute('aria-label', nextTitle);
  }
}

function syncCountdownModalLang() {
  const isEn = calendarLang === 'en';
  const editing = !!editingCountdownId;
  if (els.countdownModalTitle) {
    els.countdownModalTitle.textContent = editing
      ? isEn ? 'Edit countdown' : '编辑倒计时'
      : isEn ? 'Add countdown' : '添加倒计时';
  }
  if (els.countdownNameLabel) els.countdownNameLabel.textContent = isEn ? 'Event name' : '事件名称';
  if (els.countdownDateLabel) els.countdownDateLabel.textContent = isEn ? 'Target date' : '目标日期';
  if (els.countdownNameInput) {
    els.countdownNameInput.placeholder = isEn ? 'e.g. Birthday, anniversary, trip' : '例如：生日、纪念日、旅行';
    els.countdownNameInput.setAttribute('aria-label', isEn ? 'Countdown event name' : '倒计时事件名称');
  }
  if (els.countdownDateInput) els.countdownDateInput.setAttribute('aria-label', isEn ? 'Countdown target date' : '倒计时目标日期');
  if (els.countdownListTitle) els.countdownListTitle.textContent = isEn ? 'Saved countdowns' : '已添加的倒计时';
  if (els.countdownCancel) els.countdownCancel.textContent = isEn ? 'Cancel' : '取消';
  if (els.countdownConfirm) els.countdownConfirm.textContent = editing ? (isEn ? 'Save' : '保存') : isEn ? 'Add' : '添加';
  if (els.countdownEditCancel) {
    els.countdownEditCancel.hidden = !editing;
    els.countdownEditCancel.textContent = isEn ? 'Cancel edit' : '取消编辑';
    els.countdownEditCancel.setAttribute('aria-label', isEn ? 'Cancel editing countdown' : '取消编辑倒计时');
  }
  if (els.countdownResetBtn) {
    els.countdownResetBtn.hidden = !selectedCountdownId;
    els.countdownResetBtn.textContent = isEn ? 'Use default' : '恢复默认';
    els.countdownResetBtn.title = isEn
      ? 'Restore default: show the nearest upcoming countdown'
      : '恢复默认展示：时间最近的倒计时';
    els.countdownResetBtn.setAttribute(
      'aria-label',
      isEn ? 'Restore default countdown display' : '恢复默认倒计时展示'
    );
  }
}

function countdownTodayKey() {
  const now = new Date();
  return calendarDateKey(now.getFullYear(), now.getMonth(), now.getDate());
}

/** 把弹窗表单恢复为新增模式（清空名称、日期重置为今天、标题/按钮还原）。 */
function resetCountdownFormToAdd({ clearInputs = true } = {}) {
  editingCountdownId = '';
  if (clearInputs) {
    const todayKey = countdownTodayKey();
    if (els.countdownNameInput) els.countdownNameInput.value = '';
    if (els.countdownDateInput) {
      els.countdownDateInput.min = todayKey;
      els.countdownDateInput.max = '2100-12-31';
      els.countdownDateInput.value = todayKey;
    }
  }
  syncCountdownModalLang();
}

/** 点击已添加的倒计时条目：载入名称 / 日期进入编辑模式。 */
function startCountdownEdit(id) {
  if (!countdownModalOpen) return;
  const item = customCountdowns.find((entry) => entry.id === id);
  if (!item) return;
  editingCountdownId = item.id;
  if (els.countdownNameInput) els.countdownNameInput.value = item.name;
  if (els.countdownDateInput) {
    els.countdownDateInput.min = '1900-01-01';
    els.countdownDateInput.max = '2100-12-31';
    els.countdownDateInput.value = item.date;
  }
  syncCountdownModalLang();
  renderCountdownList();
  updateCountdownPreview();
  if (els.countdownNameInput && typeof els.countdownNameInput.focus === 'function') {
    els.countdownNameInput.focus({ preventScroll: true });
  }
}

function updateCountdownPreview() {
  const node = els.countdownPreview;
  if (!node) return;
  const isEn = calendarLang === 'en';
  node.classList.remove('is-invalid');
  const raw = els.countdownDateInput ? els.countdownDateInput.value : '';
  if (!raw) {
    node.textContent = isEn ? 'Please choose a target date' : '请选择目标日期';
    node.classList.add('is-invalid');
    return;
  }
  const date = parseSolarDateKey(raw);
  if (!date) {
    node.textContent = isEn ? 'Please choose a valid date (1900–2100)' : '请选择 1900–2100 年之间的有效日期';
    node.classList.add('is-invalid');
    return;
  }
  const today = startOfLocalDay(new Date());
  const days = calendarDayDiff(today, date);
  const dateText = formatCountdownDate(date, isEn);
  if (days < 0) {
    // 编辑已有倒计时允许保留 / 修改为最近 7 天内的历史日期（标注已过去天数）；新增仍要求今天或之后
    if (editingCountdownId) {
      if (days <= -CALENDAR_COUNTDOWN_RETENTION_DAYS) {
        node.textContent = isEn
          ? `Dates ${CALENDAR_COUNTDOWN_RETENTION_DAYS} or more days past are auto-removed`
          : `过期满 ${CALENDAR_COUNTDOWN_RETENTION_DAYS} 天的日期会被自动删除，请选择更近的日期`;
        node.classList.add('is-invalid');
        return;
      }
      const past = Math.abs(days);
      node.textContent = isEn ? `${dateText} · ${past} ${past === 1 ? 'day' : 'days'} ago` : `${dateText} · 已过去 ${past} 天`;
      return;
    }
    node.textContent = isEn ? 'Please choose today or a future date' : '请选择今天或之后的日期';
    node.classList.add('is-invalid');
    return;
  }
  if (days === 0) {
    node.textContent = isEn ? `${dateText} · Today` : `${dateText} · 就是今天`;
    return;
  }
  node.textContent = isEn
    ? `${days} ${days === 1 ? 'day' : 'days'} from ${dateText}`
    : `距离 ${dateText} 还有 ${days} 天`;
}

function renderCountdownList() {
  const wrap = els.countdownListWrap;
  const list = els.countdownList;
  if (!wrap || !list) return;
  pruneExpiredCountdowns();
  const isEn = calendarLang === 'en';
  const today = startOfLocalDay(new Date());
  const hadManualSelection = !!selectedCountdownId;
  const displayed = resolveDisplayedCountdown(today);
  // 手动选中的事件已过期：resolve 会自动清除选择，这里同步「恢复默认」按钮显隐
  if (hadManualSelection && !selectedCountdownId) syncCountdownModalLang();
  const displayedId = displayed ? displayed.item.id : '';
  const sorted = sortCountdowns(customCountdowns);
  wrap.hidden = sorted.length === 0;
  if (!sorted.length) {
    list.replaceChildren();
    return;
  }
  const frag = document.createDocumentFragment();
  sorted.forEach((item) => {
    const date = parseSolarDateKey(item.date);
    if (!date) return;
    const days = calendarDayDiff(today, date);
    const isPast = days < 0;
    const editing = editingCountdownId === item.id;
    const isDisplayed = !isPast && item.id === displayedId;
    const row = makeEl(
      'li',
      `calendar-countdown-item${isPast ? ' is-past' : ''}${isDisplayed ? ' is-displayed' : ''}${editing ? ' is-editing' : ''}`
    );
    row.dataset.countdownId = item.id;
    const editBtn = makeEl('button', 'calendar-countdown-item-info calendar-countdown-item-edit');
    editBtn.type = 'button';
    editBtn.dataset.countdownEdit = item.id;
    editBtn.title = isEn ? 'Click to edit name and date' : '点击修改名称和日期';
    editBtn.setAttribute('aria-label', isEn ? `Edit countdown ${item.name}` : `编辑倒计时 ${item.name}`);
    editBtn.setAttribute('aria-pressed', editing ? 'true' : 'false');
    const nameEl = makeEl('span', 'calendar-countdown-item-name', item.name);
    let rel = '';
    if (days < 0) {
      const past = Math.abs(days);
      rel = isEn ? `${past} ${past === 1 ? 'day' : 'days'} ago` : `已过去 ${past} 天`;
    } else if (days === 0) {
      rel = isEn ? 'Today' : '今天';
    } else {
      rel = isEn ? `${days} ${days === 1 ? 'day' : 'days'} left` : `还有 ${days} 天`;
    }
    const meta = makeEl('span', 'calendar-countdown-item-meta', `${formatCountdownDate(date, isEn)} · ${rel}`);
    editBtn.append(nameEl, meta);
    row.append(editBtn);
    // 过期条目置灰且不可选择展示；未过期条目提供「展示 / 展示中」按钮手动切换顶部展示事件
    if (!isPast) {
      const selectBtn = makeEl(
        'button',
        'calendar-countdown-item-select',
        isDisplayed ? (isEn ? 'Showing' : '展示中') : isEn ? 'Show' : '展示'
      );
      selectBtn.type = 'button';
      selectBtn.dataset.countdownSelect = item.id;
      selectBtn.setAttribute('aria-pressed', isDisplayed ? 'true' : 'false');
      selectBtn.title = isDisplayed
        ? isEn
          ? 'Currently displayed in the top countdown'
          : '当前在顶部倒计时展示'
        : isEn
          ? 'Show this countdown in the top countdown'
          : '在顶部倒计时展示此事件';
      selectBtn.setAttribute(
        'aria-label',
        isDisplayed
          ? isEn
            ? `Showing countdown ${item.name}`
            : `正在展示倒计时 ${item.name}`
          : isEn
            ? `Show countdown ${item.name}`
            : `展示倒计时 ${item.name}`
      );
      row.append(selectBtn);
    }
    const del = makeEl('button', 'calendar-countdown-item-delete', isEn ? 'Delete' : '删除');
    del.type = 'button';
    del.dataset.countdownDelete = item.id;
    del.setAttribute('aria-label', isEn ? `Delete countdown ${item.name}` : `删除倒计时 ${item.name}`);
    row.append(del);
    frag.appendChild(row);
  });
  list.replaceChildren(frag);
}

/** 手动选择 / 取消选择要展示的倒计时（再次点击已手动选中的条目恢复默认）。 */
function selectCustomCountdown(id) {
  if (!countdownModalOpen) return;
  const item = customCountdowns.find((entry) => entry.id === id);
  if (!item) return;
  const isEn = calendarLang === 'en';
  const date = parseSolarDateKey(item.date);
  if (!date) return;
  if (calendarDayDiff(startOfLocalDay(new Date()), date) < 0) {
    toast(isEn ? 'Expired countdowns cannot be displayed' : '已过期的倒计时不能展示', true);
    return;
  }
  if (selectedCountdownId === id) {
    selectedCountdownId = '';
    saveSelectedCountdownId();
    syncCountdownModalLang();
    renderCountdownList();
    renderCalendarCountdown();
    toast(isEn ? 'Restored default countdown display' : '已恢复默认展示');
    return;
  }
  selectedCountdownId = id;
  saveSelectedCountdownId();
  syncCountdownModalLang();
  renderCountdownList();
  renderCalendarCountdown();
  toast(isEn ? `Displaying countdown: ${item.name}` : `已展示倒计时：${item.name}`);
}

/** 「恢复默认」：清除手动选择，顶部改为展示时间最近的一条未过期事件。 */
function restoreDefaultCountdownDisplay() {
  if (!selectedCountdownId) return;
  const isEn = calendarLang === 'en';
  selectedCountdownId = '';
  saveSelectedCountdownId();
  syncCountdownModalLang();
  renderCountdownList();
  renderCalendarCountdown();
  toast(isEn ? 'Restored default countdown display' : '已恢复默认展示');
}

function openCountdownModal() {
  if (!calendarViewOpen || countdownModalOpen || !els.countdownModal) return;
  if (calendarJumpOpen) closeCalendarJumpModal({ restoreFocus: false });
  if (reminderModalOpen) closeReminderModal({ restoreFocus: false });
  countdownModalOpen = true;
  pruneExpiredCountdowns();
  resetCountdownFormToAdd();
  renderCountdownList();
  updateCountdownPreview();
  els.countdownModal.hidden = false;
  void els.countdownModal.offsetWidth;
  els.countdownModal.classList.add('is-open');
  window.setTimeout(() => {
    if (countdownModalOpen && els.countdownNameInput && typeof els.countdownNameInput.focus === 'function') {
      els.countdownNameInput.focus({ preventScroll: true });
    }
  }, 30);
}

function closeCountdownModal({ restoreFocus = true } = {}) {
  if (!countdownModalOpen) return;
  countdownModalOpen = false;
  editingCountdownId = '';
  if (els.countdownModal) {
    els.countdownModal.classList.remove('is-open');
    els.countdownModal.hidden = true;
  }
  if (restoreFocus && els.calendarCountdown && document.contains(els.calendarCountdown)) {
    // 焦点归还倒计时 div 时不显示焦点描边，焦点移走即恢复（之后用 Tab 仍正常显示）
    const target = els.calendarCountdown;
    target.classList.add('is-return-focus');
    target.addEventListener(
      'blur',
      () => {
        target.classList.remove('is-return-focus');
      },
      { once: true },
    );
    target.focus({ preventScroll: true });
  }
}

function confirmCountdownAdd() {
  if (!countdownModalOpen) return;
  pruneExpiredCountdowns();
  if (editingCountdownId && !customCountdowns.some((item) => item.id === editingCountdownId)) {
    resetCountdownFormToAdd();
  }
  const isEn = calendarLang === 'en';
  const editing = editingCountdownId ? customCountdowns.find((item) => item.id === editingCountdownId) : null;
  const isEditing = !!editing;
  const name = normalizeCountdownName(els.countdownNameInput ? els.countdownNameInput.value : '');
  if (!name) {
    toast(isEn ? 'Please enter an event name' : '请输入倒计时名称', true);
    if (els.countdownNameInput) els.countdownNameInput.focus({ preventScroll: true });
    return;
  }
  const date = parseSolarDateKey(els.countdownDateInput ? els.countdownDateInput.value : '');
  if (!date) {
    toast(isEn ? 'Please choose a valid date' : '请选择有效日期', true);
    if (els.countdownDateInput) els.countdownDateInput.focus({ preventScroll: true });
    return;
  }
  const today = startOfLocalDay(new Date());
  // 新增：必须为今天或之后；编辑已有倒计时：允许今天或最近 7 天内的历史日期（过期满 7 天会被自动清理，不允许保存）
  const days = calendarDayDiff(today, date);
  if (isEditing) {
    if (days <= -CALENDAR_COUNTDOWN_RETENTION_DAYS) {
      toast(
        isEn
          ? `Dates ${CALENDAR_COUNTDOWN_RETENTION_DAYS} or more days past are auto-removed, please choose a more recent date`
          : `过期满 ${CALENDAR_COUNTDOWN_RETENTION_DAYS} 天的日期会被自动删除，请选择更近的日期`,
        true
      );
      if (els.countdownDateInput) els.countdownDateInput.focus({ preventScroll: true });
      return;
    }
  } else if (days < 0) {
    toast(isEn ? 'Please choose today or a future date' : '请选择今天或之后的日期', true);
    if (els.countdownDateInput) els.countdownDateInput.focus({ preventScroll: true });
    return;
  }
  const dateKey = calendarDateKey(date.getFullYear(), date.getMonth(), date.getDate());
  if (customCountdowns.some((item) => item.id !== editingCountdownId && item.name === name && item.date === dateKey)) {
    toast(isEn ? 'This countdown already exists' : '已存在相同的倒计时', true);
    return;
  }
  if (isEditing) {
    const prevName = editing.name;
    const prevDate = editing.date;
    editing.name = name;
    editing.date = dateKey;
    if (!saveCustomCountdowns()) {
      editing.name = prevName;
      editing.date = prevDate;
      toast(isEn ? 'Failed to save countdown' : '保存倒计时失败', true);
      return;
    }
    closeCountdownModal();
    renderCalendarCountdown();
    toast(isEn ? `Countdown updated: ${name}` : `已更新倒计时：${name}`);
    return;
  }
  if (customCountdowns.length >= CALENDAR_COUNTDOWN_MAX) {
    toast(isEn ? `You can add up to ${CALENDAR_COUNTDOWN_MAX} countdowns` : `最多添加 ${CALENDAR_COUNTDOWN_MAX} 个倒计时`, true);
    return;
  }
  const item = { id: createCountdownId(), name, date: dateKey, createdAt: Date.now() };
  customCountdowns.push(item);
  if (!saveCustomCountdowns()) {
    customCountdowns.pop();
    toast(isEn ? 'Failed to save countdown' : '保存倒计时失败', true);
    return;
  }
  closeCountdownModal();
  renderCalendarCountdown();
  toast(isEn ? `Countdown added: ${name}` : `已添加倒计时：${name}`);
}

function deleteCustomCountdown(id) {
  const index = customCountdowns.findIndex((item) => item.id === id);
  if (index < 0) return;
  const isEn = calendarLang === 'en';
  const removed = customCountdowns[index];
  const wasEditing = editingCountdownId === id;
  const wasSelected = selectedCountdownId === id;
  customCountdowns.splice(index, 1);
  if (!saveCustomCountdowns()) {
    customCountdowns.splice(index, 0, removed);
    toast(isEn ? 'Failed to delete countdown' : '删除倒计时失败', true);
    return;
  }
  if (wasSelected) clearSelectedCountdown();
  if (wasEditing) resetCountdownFormToAdd();
  syncCountdownModalLang();
  renderCountdownList();
  if (wasEditing) updateCountdownPreview();
  renderCalendarCountdown();
  toast(isEn ? `Deleted countdown: ${removed.name}` : `已删除倒计时：${removed.name}`);
}

/* ---------- 日历提醒事件：点击日期格子添加 / 编辑 / 删除，支持重复规则与闹钟提醒 ---------- */

const CALENDAR_REMINDERS_KEY = 'calendarReminders';
const CALENDAR_REMINDER_FIRED_KEY = 'calendarReminderFired';
const CALENDAR_REMINDER_LOCAL_KEY = 'inewtab.calendarReminders.v1';
const CALENDAR_REMINDER_TITLE_MAX = 60;
const CALENDAR_REMINDER_POLL_MS = 5000;
const CALENDAR_REMINDER_DUE_WINDOW_MS = 120000;
const CALENDAR_REMINDER_REPEAT_VALUES = ['none', 'daily', 'monthly', 'yearly', 'custom'];
const CALENDAR_REMINDER_UNIT_VALUES = ['day', 'week', 'month', 'year'];
const CALENDAR_REMINDER_REPEAT_LABELS = { none: '不重复', daily: '每天', monthly: '每月', yearly: '每年', custom: '自定义' };
const CALENDAR_REMINDER_REPEAT_LABELS_EN = { none: 'Does not repeat', daily: 'Daily', monthly: 'Monthly', yearly: 'Yearly', custom: 'Custom' };
const CALENDAR_REMINDER_UNIT_LABELS = { day: '天', week: '周', month: '月', year: '年' };
const CALENDAR_REMINDER_UNIT_LABELS_EN = { day: 'day(s)', week: 'week(s)', month: 'month(s)', year: 'year(s)' };
let calendarReminders = [];
let reminderModalOpen = false;
let editingReminderId = '';
let reminderModalDateKey = '';
let reminderReturnFocus = null;
let reminderPollTimer = 0;
let reminderChecking = false;
let handledReminderFiredAt = 0;
let reminderAudioCtx = null;

function createReminderId() {
  return `rm-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

function normalizeReminderTitle(raw) {
  return typeof raw === 'string' ? raw.replace(/\s+/g, ' ').trim().slice(0, CALENDAR_REMINDER_TITLE_MAX) : '';
}

function normalizeReminderTime(raw) {
  const match = /^(\d{1,2}):(\d{2})$/.exec(typeof raw === 'string' ? raw.trim() : '');
  if (!match) return '';
  const hour = Number(match[1]);
  const minute = Number(match[2]);
  if (!Number.isInteger(hour) || !Number.isInteger(minute) || hour < 0 || hour > 23 || minute < 0 || minute > 59) return '';
  return `${pad2(hour)}:${pad2(minute)}`;
}

function normalizeReminder(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const title = normalizeReminderTitle(raw.title);
  const date = parseSolarDateKey(typeof raw.date === 'string' ? raw.date.trim() : '');
  const time = normalizeReminderTime(raw.time);
  if (!title || !date || !time) return null;
  const repeat = CALENDAR_REMINDER_REPEAT_VALUES.includes(raw.repeat) ? raw.repeat : 'none';
  const everyValue = Math.round(Number(raw.customEvery));
  const customEvery = Number.isFinite(everyValue) ? clamp(everyValue, 1, 365) : 1;
  const customUnit = CALENDAR_REMINDER_UNIT_VALUES.includes(raw.customUnit) ? raw.customUnit : 'day';
  return {
    id: typeof raw.id === 'string' && raw.id.trim() ? raw.id.trim().slice(0, 60) : createReminderId(),
    title,
    date: calendarDateKey(date.getFullYear(), date.getMonth(), date.getDate()),
    time,
    alarm: raw.alarm !== false,
    repeat,
    customEvery,
    customUnit,
    createdAt: Number(raw.createdAt) || 0,
    updatedAt: Number(raw.updatedAt) || 0,
    lastNotifiedKey: typeof raw.lastNotifiedKey === 'string' ? raw.lastNotifiedKey.slice(0, 40) : '',
  };
}

function normalizeReminderList(raw) {
  if (!Array.isArray(raw)) return [];
  const list = [];
  const seen = new Set();
  raw.forEach((item) => {
    const normalized = normalizeReminder(item);
    if (!normalized || seen.has(normalized.id)) return;
    seen.add(normalized.id);
    list.push(normalized);
  });
  return list;
}

async function readCalendarRemindersFromStorage() {
  try {
    if (globalThis.chrome && chrome.storage && chrome.storage.local) {
      const stored = await chrome.storage.local.get(CALENDAR_REMINDERS_KEY);
      return normalizeReminderList(stored[CALENDAR_REMINDERS_KEY]);
    }
    const raw = JSON.parse(window.localStorage.getItem(CALENDAR_REMINDER_LOCAL_KEY) || '[]');
    return normalizeReminderList(raw);
  } catch (_) {
    return null;
  }
}

async function persistCalendarReminders() {
  const data = calendarReminders.map((item) => ({ ...item }));
  try {
    if (globalThis.chrome && chrome.storage && chrome.storage.local) {
      await chrome.storage.local.set({ [CALENDAR_REMINDERS_KEY]: data });
      return true;
    }
    window.localStorage.setItem(CALENDAR_REMINDER_LOCAL_KEY, JSON.stringify(data));
    return true;
  } catch (error) {
    toast(`提醒保存失败：${error && error.message ? error.message : '存储空间不足'}`, true);
    return false;
  }
}

async function loadCalendarReminders() {
  const stored = await readCalendarRemindersFromStorage();
  if (stored) calendarReminders = stored;
  if (reminderModalOpen) {
    renderReminderList();
    updateReminderPreview();
  }
  if (calendarViewOpen) renderCalendarView();
}

/** 提醒开始日期（忽略时间）：原始日期 YYYY-MM-DD 转为本地 Date。 */
function reminderStartDay(reminder) {
  return parseSolarDateKey(reminder.date);
}

/** 判断提醒是否在指定日期（只看年月日）发生。 */
function reminderOccursOnDate(reminder, date) {
  const start = reminderStartDay(reminder);
  if (!start || !date) return false;
  const sy = start.getFullYear();
  const sm = start.getMonth();
  const sd = start.getDate();
  const y = date.getFullYear();
  const m = date.getMonth();
  const d = date.getDate();
  const startUtc = Date.UTC(sy, sm, sd);
  const curUtc = Date.UTC(y, m, d);
  if (curUtc < startUtc) return false;
  const dayDiff = Math.round((curUtc - startUtc) / 86400000);
  const monthDiff = (y - sy) * 12 + (m - sm);
  const lastDay = new Date(y, m + 1, 0).getDate();
  const clampedDay = Math.min(sd, lastDay);
  switch (reminder.repeat) {
    case 'daily':
      return true;
    case 'monthly':
      return d === clampedDay;
    case 'yearly':
      return monthDiff >= 0 && monthDiff % 12 === 0 && m === sm && d === clampedDay;
    case 'custom': {
      const every = clamp(Math.round(Number(reminder.customEvery)) || 1, 1, 365);
      switch (reminder.customUnit) {
        case 'week':
          return dayDiff % (every * 7) === 0;
        case 'month':
          return monthDiff % every === 0 && d === clampedDay;
        case 'year':
          return monthDiff % (every * 12) === 0 && m === sm && d === clampedDay;
        case 'day':
        default:
          return dayDiff % every === 0;
      }
    }
    case 'none':
    default:
      return dayDiff === 0;
  }
}

function remindersForDate(date) {
  return calendarReminders
    .filter((reminder) => reminderOccursOnDate(reminder, date))
    .sort((a, b) => {
      if (a.time !== b.time) return a.time < b.time ? -1 : 1;
      return (a.createdAt || 0) - (b.createdAt || 0);
    });
}

/** 重复规则步长：天（按天累加）或月（按月累加）。 */
function reminderRepeatStep(reminder) {
  const every = clamp(Math.round(Number(reminder.customEvery)) || 1, 1, 365);
  switch (reminder.repeat) {
    case 'daily':
      return { unit: 'day', amount: 1 };
    case 'monthly':
      return { unit: 'month', amount: 1 };
    case 'yearly':
      return { unit: 'month', amount: 12 };
    case 'custom':
      if (reminder.customUnit === 'week') return { unit: 'day', amount: every * 7 };
      if (reminder.customUnit === 'month') return { unit: 'month', amount: every };
      if (reminder.customUnit === 'year') return { unit: 'month', amount: every * 12 };
      return { unit: 'day', amount: every };
    default:
      return { unit: 'day', amount: 1 };
  }
}

/** 计算 from 之后（含 from 之后）的下一次发生时间；不重复且已过返回 null。 */
function reminderNextOccurrence(reminder, from = new Date()) {
  const start = reminderStartDay(reminder);
  const time = normalizeReminderTime(reminder.time);
  if (!start || !time) return null;
  const [hh, mm] = time.split(':').map(Number);
  const sy = start.getFullYear();
  const sm = start.getMonth();
  const sd = start.getDate();
  const base = new Date(sy, sm, sd, hh, mm, 0, 0);
  if (reminder.repeat === 'none') return base.getTime() > from.getTime() ? base : null;
  const step = reminderRepeatStep(reminder);
  if (step.unit === 'day') {
    const fromDayUtc = Date.UTC(from.getFullYear(), from.getMonth(), from.getDate());
    const startUtc = Date.UTC(sy, sm, sd);
    const diffDays = Math.round((fromDayUtc - startUtc) / 86400000);
    let k = diffDays <= 0 ? 0 : Math.ceil(diffDays / step.amount);
    let candidate = new Date(sy, sm, sd + k * step.amount, hh, mm, 0, 0);
    if (candidate.getTime() <= from.getTime()) {
      k += 1;
      candidate = new Date(sy, sm, sd + k * step.amount, hh, mm, 0, 0);
    }
    return candidate;
  }
  const monthDiff = (from.getFullYear() - sy) * 12 + (from.getMonth() - sm);
  let k = monthDiff <= 0 ? 0 : Math.ceil(monthDiff / step.amount);
  const build = (stepCount) => {
    const total = sm + stepCount * step.amount;
    const year = sy + Math.floor(total / 12);
    const month = ((total % 12) + 12) % 12;
    const day = Math.min(sd, new Date(year, month + 1, 0).getDate());
    return new Date(year, month, day, hh, mm, 0, 0);
  };
  let candidate = build(k);
  if (candidate.getTime() <= from.getTime()) {
    k += 1;
    candidate = build(k);
  }
  return candidate;
}

function reminderRepeatText(reminder, isEn = calendarLang === 'en') {
  if (reminder.repeat === 'custom') {
    const every = clamp(Math.round(Number(reminder.customEvery)) || 1, 1, 365);
    const unitLabels = isEn ? CALENDAR_REMINDER_UNIT_LABELS_EN : CALENDAR_REMINDER_UNIT_LABELS;
    const unit = unitLabels[reminder.customUnit] || unitLabels.day;
    return isEn ? `Every ${every} ${unit}` : `每隔 ${every} ${unit}`;
  }
  const labels = isEn ? CALENDAR_REMINDER_REPEAT_LABELS_EN : CALENDAR_REMINDER_REPEAT_LABELS;
  return labels[reminder.repeat] || labels.none;
}

function reminderMetaText(reminder, isEn = calendarLang === 'en') {
  const parts = [reminderRepeatText(reminder, isEn)];
  parts.push(reminder.alarm === false ? (isEn ? 'No alarm' : '不提醒') : (isEn ? 'Alarm' : '闹钟'));
  return parts.join(' · ');
}

function reminderDefaultTime(dateKey) {
  const now = new Date();
  const todayKey = calendarDateKey(now.getFullYear(), now.getMonth(), now.getDate());
  if (dateKey !== todayKey) return '09:00';
  const next = new Date(now.getTime() + 5 * 60000);
  next.setSeconds(0, 0);
  const nextKey = calendarDateKey(next.getFullYear(), next.getMonth(), next.getDate());
  if (nextKey !== todayKey) return '23:59';
  return `${pad2(next.getHours())}:${pad2(next.getMinutes())}`;
}

function syncReminderCustomRow() {
  if (!els.reminderCustomRow || !els.reminderRepeatSelect) return;
  els.reminderCustomRow.hidden = els.reminderRepeatSelect.value !== 'custom';
}

function syncReminderModalMode() {
  const isEn = calendarLang === 'en';
  const editing = Boolean(editingReminderId);
  if (els.reminderModalTitle) {
    els.reminderModalTitle.textContent = editing
      ? (isEn ? 'Edit reminder' : '编辑提醒')
      : (isEn ? 'Add reminder' : '添加提醒');
  }
  if (els.reminderSave) els.reminderSave.textContent = editing ? (isEn ? 'Save changes' : '保存修改') : (isEn ? 'Save' : '保存');
  if (els.reminderDelete) els.reminderDelete.hidden = !editing;
  if (els.reminderEditCancel) els.reminderEditCancel.hidden = !editing;
}

function syncReminderModalLang() {
  const isEn = calendarLang === 'en';
  if (els.reminderTitleLabel) els.reminderTitleLabel.textContent = isEn ? 'Reminder' : '提醒内容';
  if (els.reminderDateLabel) els.reminderDateLabel.textContent = isEn ? 'Date' : '日期';
  if (els.reminderTimeLabel) els.reminderTimeLabel.textContent = isEn ? 'Time' : '时间';
  if (els.reminderAlarmLabel) els.reminderAlarmLabel.textContent = isEn ? 'Alarm' : '闹钟提醒';
  if (els.reminderRepeatLabel) els.reminderRepeatLabel.textContent = isEn ? 'Repeat' : '重复';
  if (els.reminderCustomLabel) els.reminderCustomLabel.textContent = isEn ? 'Custom repeat' : '自定义重复';
  if (els.reminderCustomEveryPrefix) els.reminderCustomEveryPrefix.textContent = isEn ? 'Every' : '每隔';
  if (els.reminderCustomEverySuffix) els.reminderCustomEverySuffix.textContent = isEn ? '' : '重复';
  if (els.reminderTitleInput) els.reminderTitleInput.placeholder = isEn ? 'e.g. Meeting, medicine, anniversary' : '例如：开会、吃药、纪念日';
  if (els.reminderCancel) els.reminderCancel.textContent = isEn ? 'Cancel' : '取消';
  if (els.reminderEditCancel) els.reminderEditCancel.textContent = isEn ? 'Cancel edit' : '取消编辑';
  if (els.reminderDelete) els.reminderDelete.textContent = isEn ? 'Delete' : '删除';
  const repeatLabels = isEn ? CALENDAR_REMINDER_REPEAT_LABELS_EN : CALENDAR_REMINDER_REPEAT_LABELS;
  if (els.reminderRepeatSelect) {
    Array.from(els.reminderRepeatSelect.options).forEach((option) => {
      option.textContent = repeatLabels[option.value] || option.value;
    });
  }
  const unitLabels = isEn ? CALENDAR_REMINDER_UNIT_LABELS_EN : CALENDAR_REMINDER_UNIT_LABELS;
  if (els.reminderCustomUnit) {
    Array.from(els.reminderCustomUnit.options).forEach((option) => {
      option.textContent = unitLabels[option.value] || option.value;
    });
  }
  syncReminderModalMode();
}

function readReminderFormDraft() {
  const dateObj = parseSolarDateKey(els.reminderDateInput ? els.reminderDateInput.value : '');
  const dateKey = dateObj ? calendarDateKey(dateObj.getFullYear(), dateObj.getMonth(), dateObj.getDate()) : '';
  const time = normalizeReminderTime(els.reminderTimeInput ? els.reminderTimeInput.value : '');
  const repeatRaw = els.reminderRepeatSelect ? els.reminderRepeatSelect.value : 'none';
  const repeat = CALENDAR_REMINDER_REPEAT_VALUES.includes(repeatRaw) ? repeatRaw : 'none';
  const everyRaw = Math.round(Number(els.reminderCustomEvery ? els.reminderCustomEvery.value : 1));
  const customEvery = Number.isFinite(everyRaw) ? clamp(everyRaw, 1, 365) : 1;
  const unitRaw = els.reminderCustomUnit ? els.reminderCustomUnit.value : 'day';
  const customUnit = CALENDAR_REMINDER_UNIT_VALUES.includes(unitRaw) ? unitRaw : 'day';
  return {
    id: editingReminderId,
    title: normalizeReminderTitle(els.reminderTitleInput ? els.reminderTitleInput.value : ''),
    date: dateKey,
    time,
    alarm: els.reminderAlarmToggle ? Boolean(els.reminderAlarmToggle.checked) : true,
    repeat,
    customEvery,
    customUnit,
    createdAt: 0,
  };
}

function updateReminderPreview() {
  if (!els.reminderPreview) return;
  const isEn = calendarLang === 'en';
  const draft = readReminderFormDraft();
  const dateObj = parseSolarDateKey(draft.date);
  if (!dateObj || !draft.time) {
    els.reminderPreview.textContent = isEn ? 'Please enter a valid date and time' : '请填写有效的日期和时间';
    els.reminderPreview.classList.add('is-invalid');
    return;
  }
  els.reminderPreview.classList.remove('is-invalid');
  const parts = [
    `${isEn ? 'Reminder time: ' : '提醒时间：'}${formatCountdownDate(dateObj, isEn)} ${draft.time}`,
  ];
  parts.push(`${isEn ? 'Repeat: ' : '重复：'}${reminderRepeatText(draft, isEn)}`);
  parts.push(draft.alarm ? (isEn ? 'Alarm on' : '闹钟开') : (isEn ? 'Alarm off' : '闹钟关'));
  if (draft.repeat !== 'none') {
    const next = reminderNextOccurrence(draft, new Date());
    if (next) {
      parts.push(`${isEn ? 'Next: ' : '下次：'}${formatCountdownDate(next, isEn)} ${pad2(next.getHours())}:${pad2(next.getMinutes())}`);
    }
  }
  els.reminderPreview.textContent = parts.join(isEn ? ' · ' : '；');
}

function renderReminderList() {
  if (!els.reminderList || !els.reminderListWrap) return;
  const isEn = calendarLang === 'en';
  const inputDate = els.reminderDateInput ? parseSolarDateKey(els.reminderDateInput.value) : null;
  const dateObj = inputDate || parseSolarDateKey(reminderModalDateKey);
  const list = dateObj ? remindersForDate(dateObj) : [];
  els.reminderListWrap.hidden = list.length === 0;
  if (els.reminderListTitle) {
    els.reminderListTitle.textContent = isEn ? `Reminders on this day (${list.length})` : `当日提醒（${list.length}）`;
  }
  const frag = document.createDocumentFragment();
  list.forEach((item) => {
    const row = makeEl('li', 'calendar-reminder-item');
    row.dataset.reminderId = item.id;
    if (item.id === editingReminderId) row.classList.add('is-editing');
    const mainBtn = makeEl('button', 'calendar-reminder-item-main');
    mainBtn.type = 'button';
    mainBtn.dataset.reminderEdit = item.id;
    mainBtn.title = isEn ? 'Click to edit' : '点击编辑';
    mainBtn.appendChild(makeEl('span', 'calendar-reminder-item-time', item.time));
    mainBtn.appendChild(makeEl('span', 'calendar-reminder-item-title', item.title));
    mainBtn.appendChild(makeEl('span', 'calendar-reminder-item-meta', reminderMetaText(item, isEn)));
    const delBtn = makeEl('button', 'calendar-reminder-item-delete');
    delBtn.type = 'button';
    delBtn.dataset.reminderDelete = item.id;
    delBtn.title = isEn ? 'Delete' : '删除';
    delBtn.setAttribute('aria-label', isEn ? `Delete reminder ${item.title}` : `删除提醒 ${item.title}`);
    delBtn.appendChild(svgIcon('i-close'));
    row.append(mainBtn, delBtn);
    frag.appendChild(row);
  });
  els.reminderList.replaceChildren(frag);
}

function resetReminderFormToAdd(dateKey) {
  editingReminderId = '';
  const dateObj = parseSolarDateKey(dateKey) || new Date();
  const key = calendarDateKey(dateObj.getFullYear(), dateObj.getMonth(), dateObj.getDate());
  reminderModalDateKey = key;
  if (els.reminderTitleInput) els.reminderTitleInput.value = '';
  if (els.reminderDateInput) els.reminderDateInput.value = key;
  if (els.reminderTimeInput) els.reminderTimeInput.value = reminderDefaultTime(key);
  if (els.reminderAlarmToggle) els.reminderAlarmToggle.checked = true;
  if (els.reminderRepeatSelect) els.reminderRepeatSelect.value = 'none';
  if (els.reminderCustomEvery) els.reminderCustomEvery.value = '1';
  if (els.reminderCustomUnit) els.reminderCustomUnit.value = 'day';
  syncReminderCustomRow();
  renderReminderList();
  updateReminderPreview();
}

function startReminderEdit(id) {
  const item = calendarReminders.find((entry) => entry.id === id);
  if (!item) return;
  editingReminderId = item.id;
  if (els.reminderTitleInput) els.reminderTitleInput.value = item.title;
  if (els.reminderDateInput) els.reminderDateInput.value = item.date;
  if (els.reminderTimeInput) els.reminderTimeInput.value = item.time;
  if (els.reminderAlarmToggle) els.reminderAlarmToggle.checked = item.alarm !== false;
  if (els.reminderRepeatSelect) els.reminderRepeatSelect.value = CALENDAR_REMINDER_REPEAT_VALUES.includes(item.repeat) ? item.repeat : 'none';
  if (els.reminderCustomEvery) els.reminderCustomEvery.value = String(clamp(Math.round(Number(item.customEvery)) || 1, 1, 365));
  if (els.reminderCustomUnit) els.reminderCustomUnit.value = CALENDAR_REMINDER_UNIT_VALUES.includes(item.customUnit) ? item.customUnit : 'day';
  syncReminderCustomRow();
  syncReminderModalMode();
  renderReminderList();
  updateReminderPreview();
}

function openReminderModal(dateKey, { reminderId = '', trigger = null } = {}) {
  if (!calendarViewOpen || reminderModalOpen || !els.reminderModal) return;
  const dateObj = parseSolarDateKey(dateKey);
  if (!dateObj) return;
  if (countdownModalOpen) closeCountdownModal({ restoreFocus: false });
  if (calendarJumpOpen) closeCalendarJumpModal({ restoreFocus: false });
  reminderModalOpen = true;
  reminderReturnFocus = trigger instanceof HTMLElement ? trigger : null;
  resetReminderFormToAdd(calendarDateKey(dateObj.getFullYear(), dateObj.getMonth(), dateObj.getDate()));
  syncReminderModalLang();
  syncReminderModalMode();
  els.reminderModal.hidden = false;
  void els.reminderModal.offsetWidth;
  els.reminderModal.classList.add('is-open');
  if (reminderId) startReminderEdit(reminderId);
  window.setTimeout(() => {
    if (reminderModalOpen && els.reminderTitleInput && typeof els.reminderTitleInput.focus === 'function') {
      els.reminderTitleInput.focus({ preventScroll: true });
    }
  }, 30);
}

function closeReminderModal({ restoreFocus = true } = {}) {
  if (!reminderModalOpen) return;
  reminderModalOpen = false;
  editingReminderId = '';
  if (els.reminderModal) {
    els.reminderModal.classList.remove('is-open');
    els.reminderModal.hidden = true;
  }
  const target = reminderReturnFocus;
  reminderReturnFocus = null;
  if (restoreFocus && target && document.contains(target) && typeof target.focus === 'function') {
    target.focus({ preventScroll: true });
  }
}

async function confirmReminderSave() {
  if (!reminderModalOpen) return;
  const isEn = calendarLang === 'en';
  const title = normalizeReminderTitle(els.reminderTitleInput ? els.reminderTitleInput.value : '');
  if (!title) {
    toast(isEn ? 'Please enter the reminder' : '请输入提醒内容', true);
    if (els.reminderTitleInput) els.reminderTitleInput.focus({ preventScroll: true });
    return;
  }
  const dateObj = parseSolarDateKey(els.reminderDateInput ? els.reminderDateInput.value : '');
  if (!dateObj) {
    toast(isEn ? 'Please choose a valid date' : '请选择有效日期', true);
    if (els.reminderDateInput) els.reminderDateInput.focus({ preventScroll: true });
    return;
  }
  const time = normalizeReminderTime(els.reminderTimeInput ? els.reminderTimeInput.value : '');
  if (!time) {
    toast(isEn ? 'Please enter a valid time' : '请填写有效时间（时:分）', true);
    if (els.reminderTimeInput) els.reminderTimeInput.focus({ preventScroll: true });
    return;
  }
  const draft = readReminderFormDraft();
  const dateKey = calendarDateKey(dateObj.getFullYear(), dateObj.getMonth(), dateObj.getDate());
  const every = draft.repeat === 'custom' ? draft.customEvery : 1;
  const unit = draft.repeat === 'custom' ? draft.customUnit : 'day';
  if (els.reminderCustomEvery && draft.repeat === 'custom') els.reminderCustomEvery.value = String(every);
  const existingIndex = editingReminderId ? calendarReminders.findIndex((entry) => entry.id === editingReminderId) : -1;
  const existing = existingIndex >= 0 ? calendarReminders[existingIndex] : null;
  const scheduleChanged = !existing ||
    existing.date !== dateKey ||
    existing.time !== time ||
    existing.repeat !== draft.repeat ||
    (draft.repeat === 'custom' && (existing.customEvery !== every || existing.customUnit !== unit));
  const reminder = {
    id: existing ? existing.id : createReminderId(),
    title,
    date: dateKey,
    time,
    alarm: draft.alarm,
    repeat: draft.repeat,
    customEvery: every,
    customUnit: unit,
    createdAt: existing ? existing.createdAt || Date.now() : Date.now(),
    updatedAt: Date.now(),
    lastNotifiedKey: existing && !scheduleChanged ? existing.lastNotifiedKey || '' : '',
  };
  const previous = calendarReminders.slice();
  if (existingIndex >= 0) calendarReminders[existingIndex] = reminder;
  else calendarReminders.push(reminder);
  const saved = await persistCalendarReminders();
  if (!saved) {
    calendarReminders = previous;
    return;
  }
  calendarViewYear = dateObj.getFullYear();
  calendarViewMonth = dateObj.getMonth();
  calendarSelectedKey = dateKey;
  closeReminderModal({ restoreFocus: false });
  renderCalendarView();
  toast(
    existing
      ? (isEn ? 'Reminder updated' : '已保存修改')
      : (isEn ? 'Reminder added' : '已添加提醒')
  );
}

async function deleteReminderById(id) {
  const index = calendarReminders.findIndex((entry) => entry.id === id);
  if (index < 0) return;
  const isEn = calendarLang === 'en';
  const previous = calendarReminders.slice();
  calendarReminders.splice(index, 1);
  const saved = await persistCalendarReminders();
  if (!saved) {
    calendarReminders = previous;
    return;
  }
  if (editingReminderId === id) {
    const fallbackDate = els.reminderDateInput && parseSolarDateKey(els.reminderDateInput.value)
      ? els.reminderDateInput.value
      : reminderModalDateKey;
    resetReminderFormToAdd(fallbackDate);
    syncReminderModalLang();
    syncReminderModalMode();
  } else if (reminderModalOpen) {
    renderReminderList();
  }
  if (calendarViewOpen) renderCalendarView();
  toast(isEn ? 'Reminder deleted' : '已删除提醒');
}

/** 找出当前时间窗口内到期且尚未触发过的提醒（同一 occurrenceKey 只触发一次）。 */
function collectDueReminders(list, now = new Date()) {
  const due = [];
  const dateKey = calendarDateKey(now.getFullYear(), now.getMonth(), now.getDate());
  const nowMs = now.getTime();
  (Array.isArray(list) ? list : []).forEach((reminder) => {
    if (!reminder || reminder.alarm === false) return;
    const time = normalizeReminderTime(reminder.time);
    if (!time || !reminderOccursOnDate(reminder, now)) return;
    const [hh, mm] = time.split(':').map(Number);
    const occurrenceMs = new Date(now.getFullYear(), now.getMonth(), now.getDate(), hh, mm, 0, 0).getTime();
    const diff = nowMs - occurrenceMs;
    if (diff < 0 || diff > CALENDAR_REMINDER_DUE_WINDOW_MS) return;
    const key = `${dateKey}T${time}`;
    if (reminder.lastNotifiedKey === key) return;
    due.push({ reminder, key, occurrenceMs });
  });
  return due;
}

function handleReminderFiredLocally(fired) {
  const firedAt = Number(fired && fired.firedAt) || 0;
  if (!firedAt || firedAt === handledReminderFiredAt) return;
  handledReminderFiredAt = firedAt;
  if (document.hidden) return;
  showReminderAlert(fired);
}

function playReminderChime() {
  try {
    const AudioCtor = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtor) return;
    if (!reminderAudioCtx) reminderAudioCtx = new AudioCtor();
    const ctx = reminderAudioCtx;
    if (ctx.state === 'suspended') {
      const resumed = ctx.resume();
      if (resumed && typeof resumed.catch === 'function') resumed.catch(() => {});
    }
    const startAt = ctx.currentTime + 0.02;
    [0, 0.28, 0.56].forEach((offset, index) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(index % 2 ? 988 : 784, startAt + offset);
      gain.gain.setValueAtTime(0.0001, startAt + offset);
      gain.gain.exponentialRampToValueAtTime(0.22, startAt + offset + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, startAt + offset + 0.24);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(startAt + offset);
      osc.stop(startAt + offset + 0.26);
    });
  } catch (_) {
    /* 浏览器未授权自动播放时静默失败，仍显示弹窗 */
  }
}

function showReminderAlert(fired) {
  if (!els.reminderAlert) return;
  const isEn = calendarLang === 'en';
  const title = normalizeReminderTitle(fired && fired.title) || (isEn ? 'Reminder' : '提醒');
  const dateObj = parseSolarDateKey(fired && fired.dateKey ? fired.dateKey : '');
  const dateText = dateObj ? formatCountdownDate(dateObj, isEn) : (fired && fired.dateKey ? String(fired.dateKey) : '');
  if (els.reminderAlertKicker) els.reminderAlertKicker.textContent = isEn ? 'ALARM' : '闹钟提醒';
  if (els.reminderAlertTitle) els.reminderAlertTitle.textContent = title;
  if (els.reminderAlertTime) els.reminderAlertTime.textContent = [dateText, fired && fired.time ? String(fired.time) : ''].filter(Boolean).join(' ');
  if (els.reminderAlertDismiss) els.reminderAlertDismiss.textContent = isEn ? 'OK' : '知道了';
  els.reminderAlert.hidden = false;
  if (!document.hidden) playReminderChime();
  window.setTimeout(() => {
    if (els.reminderAlert && !els.reminderAlert.hidden && els.reminderAlertDismiss) {
      els.reminderAlertDismiss.focus({ preventScroll: true });
    }
  }, 30);
}

function hideReminderAlert() {
  if (!els.reminderAlert) return;
  els.reminderAlert.hidden = true;
}

async function checkDueRemindersInPage() {
  if (document.hidden || reminderChecking) return;
  if (!globalThis.chrome || !chrome.storage || !chrome.storage.local) return;
  const now = new Date();
  if (!collectDueReminders(calendarReminders, now).length) return;
  reminderChecking = true;
  try {
    const latest = await readCalendarRemindersFromStorage();
    if (!latest) return;
    const latestDue = collectDueReminders(latest, new Date());
    calendarReminders = latest;
    if (!latestDue.length) return;
    const baseTime = Date.now();
    const firedList = latestDue.map((entry, index) => {
      entry.reminder.lastNotifiedKey = entry.key;
      return {
        id: entry.reminder.id,
        title: entry.reminder.title,
        dateKey: entry.key.slice(0, 10),
        time: entry.reminder.time,
        occurrenceKey: entry.key,
        firedAt: baseTime + index,
      };
    });
    await chrome.storage.local.set({
      [CALENDAR_REMINDERS_KEY]: latest,
      [CALENDAR_REMINDER_FIRED_KEY]: firedList[firedList.length - 1],
    });
    firedList.forEach((fired) => {
      handleReminderFiredLocally(fired);
      try {
        const pending = chrome.runtime.sendMessage({ type: 'REMINDER_FIRED', fired });
        if (pending && typeof pending.catch === 'function') pending.catch(() => {});
      } catch (_) {
        /* 后台不可用时忽略 */
      }
    });
  } catch (_) {
    /* 存储异常时忽略，下次轮询继续 */
  } finally {
    reminderChecking = false;
  }
}

function onCalendarReminderStorageChanged(changes, area) {
  if (area !== 'local') return;
  if (changes[CALENDAR_REMINDERS_KEY]) {
    calendarReminders = normalizeReminderList(changes[CALENDAR_REMINDERS_KEY].newValue);
    if (reminderModalOpen) {
      renderReminderList();
      updateReminderPreview();
    }
    if (calendarViewOpen) renderCalendarView();
  }
  const firedChange = changes[CALENDAR_REMINDER_FIRED_KEY];
  if (firedChange && firedChange.newValue) handleReminderFiredLocally(firedChange.newValue);
}

function startCalendarReminderRuntime() {
  if (globalThis.chrome && chrome.storage && chrome.storage.onChanged) {
    chrome.storage.onChanged.addListener(onCalendarReminderStorageChanged);
  }
  loadCalendarReminders().catch(() => {});
  window.clearInterval(reminderPollTimer);
  reminderPollTimer = window.setInterval(() => {
    checkDueRemindersInPage().catch(() => {});
  }, CALENDAR_REMINDER_POLL_MS);
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) checkDueRemindersInPage().catch(() => {});
  });
}

function renderCalendarView() {
  if (!els.calendarGrid) return;
  cancelCalendarPageTurn();
  const now = new Date();
  const year = calendarViewYear;
  const monthIndex = calendarViewMonth;
  const isEn = calendarLang === 'en';
  const isCurrentMonth = year === now.getFullYear() && monthIndex === now.getMonth();
  const today = now.getDate();
  if (els.calendarView) els.calendarView.dataset.calendarLang = calendarLang;
  els.calendarMonthBig.textContent = String(monthIndex + 1);
  els.calendarMonthLabel.textContent = isEn
    ? `${CAL_MONTHS_SHORT_EN[monthIndex]} ${year}`
    : `${year}年${monthIndex + 1}月`;
  if (els.calendarWeekdays) {
    const labels = isEn ? CAL_WEEKDAYS_EN : CAL_WEEKDAYS_ZH;
    [...els.calendarWeekdays.children].forEach((span, index) => {
      span.textContent = labels[index] || '';
    });
    els.calendarWeekdays.setAttribute('aria-label', isEn ? 'Weekdays' : '星期');
  }
  const firstWeekday = new Date(year, monthIndex, 1).getDay();
  const daysInMonth = new Date(year, monthIndex + 1, 0).getDate();
  const weekdayNames = '日一二三四五六';
  const frag = document.createDocumentFragment();
  for (let i = 0; i < 42; i += 1) {
    const day = i - firstWeekday + 1;
    if (day < 1 || day > daysInMonth) {
      const empty = makeEl('div', 'cal-cell is-empty');
      empty.setAttribute('aria-hidden', 'true');
      frag.appendChild(empty);
      continue;
    }
    const date = new Date(year, monthIndex, day);
    const dateKey = calendarDateKey(year, monthIndex, day);
    const weekday = date.getDay();
    const info = getCalendarInfo(date);
    const isToday = isCurrentMonth && day === today;
    const isSelected = calendarSelectedKey === dateKey;
    const dayReminders = remindersForDate(date);
    const classes = ['cal-cell'];
    if (weekday === 0 || weekday === 6) classes.push('is-weekend');
    if (isToday) classes.push('is-today');
    if (isSelected) classes.push('is-selected');
    if (dayReminders.length) classes.push('has-reminder');
    const cell = makeEl('div', classes.join(' '));
    cell.setAttribute('role', 'gridcell');
    cell.dataset.date = dateKey;
    if (dayReminders.length) cell.setAttribute('aria-haspopup', 'dialog');
    // 英文模式：节日、农历日期改为英文表述
    const festivals = info.festivals.map((name) => (isEn ? CAL_FESTIVAL_EN[name] || name : name));
    const lunar = info.lunar;
    let lunarLabel = info.label;
    if (isEn && lunar) {
      if (festivals.length) {
        lunarLabel = festivals.join(' · ');
      } else {
        lunarLabel = `Lunar ${lunar.isLeap ? 'Leap ' : ''}${lunar.month}/${lunar.day}`;
      }
    } else if (isEn && !lunar && !festivals.length) {
      lunarLabel = '';
    }
    const lunarFull = lunar
      ? isEn
        ? `Lunar ${lunar.isLeap ? 'leap ' : ''}month ${lunar.month} day ${lunar.day}`
        : `农历${lunar.isLeap ? '闰' : ''}${LUNAR_MONTH_NAMES[lunar.month - 1]}月${LUNAR_DAY_NAMES[lunar.day - 1]}`
      : '';
    const reminderSummary = dayReminders
      .map((item) => `${item.time} ${item.title}${item.alarm === false ? (isEn ? ' (no alarm)' : '（不提醒）') : ''}`)
      .join(isEn ? '; ' : '；');
    const baseAria = isEn
      ? `${CAL_MONTHS_FULL_EN[monthIndex]} ${day}, ${year} ${CAL_WEEKDAYS_FULL_EN[weekday]}${lunarFull ? `, ${lunarFull}` : ''}${festivals.length ? `, ${festivals.join(', ')}` : ''
      }${isToday ? ', today' : ''}${isSelected ? ', selected' : ''}`
      : `${year}年${monthIndex + 1}月${day}日 星期${weekdayNames[weekday]}${lunarFull ? ` ${lunarFull}` : ''}${festivals.length ? ` ${festivals.join('、')}` : ''
      }${isToday ? ' 今天' : ''}${isSelected ? ' 已选中' : ''}`;
    const aria = reminderSummary
      ? `${baseAria}${isEn ? `, reminders: ${reminderSummary}` : `，提醒：${reminderSummary}`}`
      : baseAria;
    cell.setAttribute('aria-label', aria);
    cell.title = `${aria}\n${isEn ? 'Click to add or edit reminders' : '点击添加 / 编辑提醒'}`;
    const solar = makeEl('span', 'cal-solar', String(day));
    const lunarEl = makeEl('span', `cal-lunar${info.isFestival ? ' is-festival' : ''}`, lunarLabel);
    cell.append(solar, lunarEl);
    if (dayReminders.length) {
      const dot = makeEl('span', 'cal-reminder-dot');
      dot.setAttribute('aria-hidden', 'true');
      cell.appendChild(dot);
    }
    frag.appendChild(cell);
  }
  els.calendarGrid.replaceChildren(frag);
  els.calendarGrid.setAttribute('aria-label', isEn ? `${CAL_MONTHS_FULL_EN[monthIndex]} ${year} calendar` : `${year}年${monthIndex + 1}月日历`);
  els.calendarPaper.setAttribute('aria-label', isEn ? 'Monthly calendar' : '月历');
  // 不在当前月份时，右下角显示圆形「今天」按钮，点击快速回到当天
  if (els.calendarTodayBtn) {
    const label = isEn ? 'Today' : '今天';
    const title = isEn ? 'Back to today' : '回到今天';
    els.calendarTodayBtn.textContent = label;
    els.calendarTodayBtn.title = title;
    els.calendarTodayBtn.setAttribute('aria-label', title);
    els.calendarTodayBtn.classList.toggle('is-visible', !isCurrentMonth);
  }
  syncCalendarTopbarLang();
  syncCalendarJumpLang();
  renderCalendarCountdown(now);
}

function bindImmersionEvents() {
  buildAnalogTicks();
  buildCalendarRings();
  applyClockPrefs({ force: true });
  if (els.clockTime) els.clockTime.addEventListener('click', openClockView);
  if (els.clockDate) els.clockDate.addEventListener('click', openCalendarView);
  [els.clockSettingsBtn, els.calendarSettingsBtn].forEach((btn) => {
    if (!btn) return;
    btn.addEventListener('click', (event) => {
      event.stopPropagation();
      openClockToolsSettings();
    });
  });
  [els.clockBackBtn, els.calendarBackBtn].forEach((btn) => {
    if (!btn) return;
    btn.addEventListener('click', (event) => {
      event.stopPropagation();
      closeImmersionView();
    });
  });
  if (els.calendarTodayBtn) els.calendarTodayBtn.addEventListener('click', goToCalendarToday);
  // 顶部左侧上个月 / 右侧下个月
  if (els.calendarPrevBtn) els.calendarPrevBtn.addEventListener('click', () => shiftCalendarMonth(-1));
  if (els.calendarNextBtn) els.calendarNextBtn.addEventListener('click', () => shiftCalendarMonth(1));
  // 顶部居中倒计时：点击（或键盘 Enter / 空格）打开自定义倒计时弹窗
  if (els.calendarCountdown) {
    els.calendarCountdown.addEventListener('click', openCountdownModal);
    els.calendarCountdown.addEventListener('keydown', (event) => {
      if (event.key !== 'Enter' && event.key !== ' ') return;
      event.preventDefault();
      event.stopPropagation();
      if (event.repeat) return;
      openCountdownModal();
    });
  }
  if (els.countdownForm) {
    els.countdownForm.addEventListener('submit', (event) => {
      event.preventDefault();
      confirmCountdownAdd();
    });
  }
  if (els.countdownCancel) els.countdownCancel.addEventListener('click', () => closeCountdownModal());
  if (els.countdownEditCancel) {
    els.countdownEditCancel.addEventListener('click', () => {
      resetCountdownFormToAdd();
      renderCountdownList();
      updateCountdownPreview();
      if (els.countdownNameInput) els.countdownNameInput.focus({ preventScroll: true });
    });
  }
  if (els.countdownDateInput) {
    els.countdownDateInput.addEventListener('input', updateCountdownPreview);
    els.countdownDateInput.addEventListener('change', updateCountdownPreview);
  }
  if (els.countdownResetBtn) {
    els.countdownResetBtn.addEventListener('click', () => restoreDefaultCountdownDisplay());
  }
  if (els.countdownList) {
    els.countdownList.addEventListener('click', (event) => {
      const target = event.target instanceof Element ? event.target : null;
      if (!target) return;
      const delBtn = target.closest('[data-countdown-delete]');
      if (delBtn) {
        deleteCustomCountdown(delBtn.dataset.countdownDelete || '');
        return;
      }
      const selectBtn = target.closest('[data-countdown-select]');
      if (selectBtn) {
        selectCustomCountdown(selectBtn.dataset.countdownSelect || '');
        return;
      }
      const row = target.closest('.calendar-countdown-item');
      if (row && row.dataset.countdownId) startCountdownEdit(row.dataset.countdownId);
    });
  }
  if (els.countdownModal) {
    // 点击遮罩空白处关闭；点击卡片内部不关闭
    els.countdownModal.addEventListener('click', (event) => {
      if (event.target === els.countdownModal) closeCountdownModal();
    });
  }
  // 日历提醒：点击日期格子弹出提醒编辑窗口
  if (els.calendarGrid) {
    els.calendarGrid.addEventListener('click', (event) => {
      const cell = event.target instanceof Element ? event.target.closest('.cal-cell') : null;
      if (!cell || cell.classList.contains('is-empty') || !cell.dataset.date) return;
      openReminderModal(cell.dataset.date, { trigger: cell });
    });
  }
  if (els.reminderForm) {
    els.reminderForm.addEventListener('submit', (event) => {
      event.preventDefault();
      confirmReminderSave().catch(() => {});
    });
  }
  if (els.reminderCancel) els.reminderCancel.addEventListener('click', () => closeReminderModal());
  if (els.reminderEditCancel) {
    els.reminderEditCancel.addEventListener('click', () => {
      resetReminderFormToAdd(reminderModalDateKey);
      syncReminderModalLang();
      syncReminderModalMode();
      if (els.reminderTitleInput) els.reminderTitleInput.focus({ preventScroll: true });
    });
  }
  if (els.reminderDelete) {
    els.reminderDelete.addEventListener('click', () => {
      if (editingReminderId) deleteReminderById(editingReminderId).catch(() => {});
    });
  }
  if (els.reminderDateInput) {
    const onDateChange = () => {
      updateReminderPreview();
      renderReminderList();
    };
    els.reminderDateInput.addEventListener('input', onDateChange);
    els.reminderDateInput.addEventListener('change', onDateChange);
  }
  if (els.reminderTimeInput) {
    els.reminderTimeInput.addEventListener('input', updateReminderPreview);
    els.reminderTimeInput.addEventListener('change', updateReminderPreview);
  }
  if (els.reminderRepeatSelect) {
    els.reminderRepeatSelect.addEventListener('change', () => {
      syncReminderCustomRow();
      updateReminderPreview();
    });
  }
  if (els.reminderCustomEvery) {
    els.reminderCustomEvery.addEventListener('input', updateReminderPreview);
    els.reminderCustomEvery.addEventListener('change', updateReminderPreview);
  }
  if (els.reminderCustomUnit) els.reminderCustomUnit.addEventListener('change', updateReminderPreview);
  if (els.reminderAlarmToggle) els.reminderAlarmToggle.addEventListener('change', updateReminderPreview);
  if (els.reminderList) {
    els.reminderList.addEventListener('click', (event) => {
      const target = event.target instanceof Element ? event.target : null;
      if (!target) return;
      const deleteBtn = target.closest('[data-reminder-delete]');
      if (deleteBtn) {
        deleteReminderById(deleteBtn.dataset.reminderDelete || '').catch(() => {});
        return;
      }
      const editBtn = target.closest('[data-reminder-edit]');
      if (editBtn) {
        startReminderEdit(editBtn.dataset.reminderEdit || '');
        return;
      }
      const row = target.closest('.calendar-reminder-item');
      if (row && row.dataset.reminderId) startReminderEdit(row.dataset.reminderId);
    });
  }
  if (els.reminderModal) {
    els.reminderModal.addEventListener('click', (event) => {
      if (event.target === els.reminderModal) closeReminderModal();
    });
  }
  if (els.reminderAlert) {
    els.reminderAlert.addEventListener('click', (event) => {
      if (event.target === els.reminderAlert) hideReminderAlert();
    });
  }
  if (els.reminderAlertDismiss) els.reminderAlertDismiss.addEventListener('click', hideReminderAlert);
  if (els.calendarJumpBtn) els.calendarJumpBtn.addEventListener('click', openCalendarJumpModal);
  if (els.calendarJumpCancel) els.calendarJumpCancel.addEventListener('click', () => closeCalendarJumpModal());
  if (els.calendarJumpConfirm) els.calendarJumpConfirm.addEventListener('click', confirmCalendarJump);
  if (els.calendarJumpModal) {
    // 点击遮罩空白处关闭弹窗；点击卡片内部不关闭
    els.calendarJumpModal.addEventListener('click', (event) => {
      if (event.target === els.calendarJumpModal) closeCalendarJumpModal();
    });
  }
  // 阳历 / 农历格式切换
  const jumpTabs = [[els.calendarJumpTabSolar, 'solar'], [els.calendarJumpTabLunar, 'lunar']];
  jumpTabs.forEach(([tab, mode]) => {
    if (!tab) return;
    tab.addEventListener('click', () => {
      setCalendarJumpMode(mode);
      const focusTarget = mode === 'lunar' ? els.calendarJumpLunarYear : els.calendarJumpInput;
      if (focusTarget && typeof focusTarget.focus === 'function') focusTarget.focus({ preventScroll: true });
    });
  });
  if (els.calendarJumpInput) {
    els.calendarJumpInput.addEventListener('input', updateCalendarJumpPreview);
    els.calendarJumpInput.addEventListener('change', updateCalendarJumpPreview);
  }
  if (els.calendarJumpLunarYear) {
    els.calendarJumpLunarYear.addEventListener('change', () => {
      const year = Number(els.calendarJumpLunarYear.value) || 1900;
      populateLunarMonthOptions(year, els.calendarJumpLunarMonth ? els.calendarJumpLunarMonth.value : '1');
      populateLunarDayOptions(year, els.calendarJumpLunarMonth ? els.calendarJumpLunarMonth.value : '1', els.calendarJumpLunarDay ? els.calendarJumpLunarDay.value : 1);
      updateCalendarJumpPreview();
    });
  }
  if (els.calendarJumpLunarMonth) {
    els.calendarJumpLunarMonth.addEventListener('change', () => {
      const year = Number(els.calendarJumpLunarYear && els.calendarJumpLunarYear.value) || 1900;
      populateLunarDayOptions(year, els.calendarJumpLunarMonth.value, els.calendarJumpLunarDay ? els.calendarJumpLunarDay.value : 1);
      updateCalendarJumpPreview();
    });
  }
  if (els.calendarJumpLunarDay) els.calendarJumpLunarDay.addEventListener('change', updateCalendarJumpPreview);
  // 关闭过渡中若点击仍命中正在淡出的界面，转发为重新打开对应界面（见 handleClosingImmersionClick）
  [els.clockView, els.calendarView].forEach((view) => {
    if (view) view.addEventListener('click', handleClosingImmersionClick, true);
  });
  if (els.clockStyleTabs.length) {
    els.clockStyleTabs.forEach((tab) => {
      tab.addEventListener('click', () => {
        clockPrefs.style = tab.dataset.clockStyle;
        saveClockPrefs();
        applyClockPrefs();
      });
    });
  }
  // 原“表盘：翻页”按钮改为“计时器 / 时间”切换：在全屏时钟内切换时间显示与计时器
  if (els.clockStyleQuickBtn) {
    els.clockStyleQuickBtn.addEventListener('click', () => {
      setClockViewMode(clockViewMode === 'timer' ? 'time' : 'timer');
    });
  }
  document.addEventListener('fullscreenchange', () => {
    syncClockFullscreenUi();
    if (clockFullscreenIgnoreExit) {
      clockFullscreenIgnoreExit = false;
      return;
    }
    if (!document.fullscreenElement && (clockViewOpen || calendarViewOpen)) {
      // 浏览器全屏下按 Esc 会先退出全屏而不一定派发 keydown，这里自动记为第一次 Esc
      if (!escArmed) armEscGuard();
    }
  });
  // 标签页从后台切回前台时，若关闭过渡的收尾被浏览器节流延迟，立即补做收尾
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) return;
    if (immersionClosing && pendingImmersionFinish) pendingImmersionFinish();
  });
}

/* ---------------------------------- 初始化 --------------------------------- */

async function init() {
  loadBingActiveHost();
  ui = await loadUi();
  loadBingWallpaperCache();
  loadBingGalleryCache();
  releaseUnusedBingPinned();
  if (bingGalleryCacheIsFresh()) {
    const newest = bingGalleryCache.items[0];
    if (
      newest &&
      newest.url &&
      (!bingWallpaperState ||
        bingWallpaperState.date !== localDateStamp() ||
        bingWallpaperState.url !== newest.url)
    ) {
      bingWallpaperState = {
        date: localDateStamp(),
        url: newest.url,
        title: newest.title,
        copyright: newest.copyright,
      };
      saveBingWallpaperCache(bingWallpaperState);
    }
  }
  navStore = await loadNavStore();
  rebuildNavCategories();
  buildCategoryTabs();
  buildPager();
  buildEngineMenu();
  applyUiState({ animateWallpaper: false });
  updateAdminLockUi();
  renderHomeDisplayControls();
  applyHomeDisplayPrefs();
  await initTimerUi();
  tickClock();
  clockTimer = window.setInterval(tickClock, 1000);

  bindSearchEvents();
  bindNavigationEvents();
  bindDrawerEvents();
  bindPasswordEyes();
  bindSecurityEvents();
  bindLogoEvents();
  bindNavAdminEvents();
  bindLinkEditorEvents();
  bindContextMenuEvents();
  bindSortableEvents();
  bindSearchOffsetEvents();
  bindBackupEvents();
  bindAppearanceEvents();
  bindSiteToolsEvents();
  bindCategoryAdminEvents();
  bindUpdateEvents();
  bindImmersionEvents();
  bindTimerEvents();
  startTimerStateSync();
  startCalendarReminderRuntime();
  document.addEventListener('keydown', onGlobalKeydown);
  document.addEventListener('click', onDocumentClickHideNavBody, true);
  // 阻止双击（含三击）在任意页面元素及输入框内选中文字
  document.addEventListener(
    'mousedown',
    (event) => {
      if (event.button === 0 && event.detail > 1) event.preventDefault();
    },
    true
  );

  // 初始渲染：默认展示第一个分类“常用导航”
  renderGrid(false);

  els.body.classList.remove('is-loading');
  els.body.classList.add('is-ready');

  refreshBackupState({ silent: true });
  window.setInterval(() => {
    if (!document.hidden) refreshBackupState({ silent: true });
  }, 20000);
  countdownTimer = window.setInterval(updateCountdown, 1000);

  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) refreshBackupState({ silent: true });
  });
  // 每日必应壁纸：初始化后拉取当日图片（当天已缓存时不发请求）
  void refreshBingWallpaper();
  // 点击系统闹钟通知后打开：newtab.html?open=calendar 直接进入全屏日历
  try {
    const openTarget = new URLSearchParams(window.location.search).get('open');
    if (openTarget === 'calendar') {
      window.history.replaceState(null, '', window.location.pathname + window.location.hash);
      openCalendarView();
    }
  } catch (error) {
    console.error('[iNewTab] open calendar from query failed:', error);
  }
}

init().catch((error) => {
  // 即使初始化异常，也让页面可见，便于排查。
  els.body.classList.remove('is-loading');
  console.error('[iNewTab] init failed:', error);
});
