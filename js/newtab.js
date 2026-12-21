/**
 * iNewTab · 新标签页主逻辑
 * - 小艾导航分类与站点渲染（新标签页打开）
 * - 搜索 / 站内建议 / 直接输入网址
 * - 书签自动备份中心（与 background.js 通信）
 * - 外观设置（壁纸、遮罩、模糊、时钟、搜索引擎）
 */

import { NAV_CATEGORIES } from './nav-data.js';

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
const FEEDBACK_EMAIL = 'jianphp@163.com';
const UPDATE_MANIFEST_URL = 'https://raw.githubusercontent.com/itongxue/iNewTab/main/manifest.json';
const UPDATE_REPO_URL = 'https://github.com/itongxue/iNewTab';
const PAGE_VERSION_FALLBACK = '1.9.18';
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
    searchUrl: 'https://cn.bing.com/search?q=',
  },
  google: {
    name: 'Google',
    glyph: 'G',
    searchUrl: 'https://www.google.com/search?q=',
  },
  baidu: {
    name: '百度',
    glyph: '百',
    searchUrl: 'https://www.baidu.com/s?wd=',
  },
};

const ENGINE_ORDER = ['bing', 'google', 'baidu'];
const MAX_CUSTOM_ENGINES = 20;

const WALLPAPERS = [
  { id: 'lake', name: '山湖碧水', file: 'assets/wallpapers/lake.jpg' },
  { id: 'highlands', name: '云岭日落', file: 'assets/wallpapers/highlands.jpg' },
  { id: 'coast', name: '海岸晨曦', file: 'assets/wallpapers/coast.jpg' },
  { id: 'galaxy', name: '雪山银河', file: 'assets/wallpapers/galaxy.jpg' },
  { id: 'valley', name: '绿野山谷', file: 'assets/wallpapers/valley.jpg' },
];

// 背景与显示：三组滑块固定 10 个档位（滑块 min=0 / max=9，下标对应下列档位值）
const OVERLAY_STEPS = [0, 10, 20, 30, 40, 50, 60, 70, 80, 90]; // 遮罩浓度（%）
const FOCUS_STEPS = [0, 10, 20, 30, 40, 50, 60, 70, 80, 90]; // 聚焦背景透明度（%）
const BLUR_STEPS = [0, 2, 4, 6, 8, 10, 12, 14, 16, 18]; // 背景模糊（px）

const DEFAULT_UI = {
  wallpaperId: 'lake',
  customWallpaper: null,
  overlay: 0,
  blur: 0,
  focusTransparency: 60,
  layout: 'auto',
  showClock: true,
  showDate: true,
  engine: 'bing',
  customEngines: [], // 用户添加的搜索引擎 [{ id, name, glyph, searchUrl }]
  removedEngines: [], // 用户删除的内置搜索引擎 id
  customLogo: null,
  // 品牌文字颜色（上：iNewTab；下：小艾导航）、Logo 背景色与透明度（100% 为完全透明）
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

/* -------------------------------- 运行时状态 ------------------------------- */

let ui = { ...DEFAULT_UI, security: { ...DEFAULT_SECURITY } };
let currentCategory = 0;
let currentPage = 0;
let appliedLayoutKey = '';
let shownWallpaperLayer = '';
let wallpapersExpanded = false;
let clockTimer = null;
let persistUiTimer = null;
let toastTimer = null;
let searchFocusActive = false;
let lockView = 'login';

// 导航自定义数据（删除内置站点、修改或新增站点）与运行态
let navStore = { version: 1, removed: [], overrides: {}, custom: [], categories: { removed: [], overrides: {}, custom: [] } };
let categoryList = []; // 全部分类（含禁用），供分类管理 / 网站管理 / 站点编辑使用
let navCategories = []; // 首页可见分类（启用且父分类启用）
let navAdminQuery = '';
let navAdminCategory = 'all';
let navAdminPage = 1;
let editMode = false;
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

let drawerOpen = false;
let activeDrawerTab = 'nav';
let focusBeforeDrawer = null;

let backupState = null;
let backupConnectionError = null;
let backupLocked = false;
let importConfirmTimer = null;
let pendingImport = null;
let importConfirmReturnFocus = null;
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
  faviconLink: $('faviconLink'),
  clockView: $('clockView'),
  clockViewInner: $('clockViewInner'),
  clockStage: $('clockStage'),
  timerClock: $('timerClock'),
  timerUpBtn: $('timerUpBtn'),
  timerDownBtn: $('timerDownBtn'),
  timerPresetSelect: $('timerPresetSelect'),
  timerHoursInput: $('timerHoursInput'),
  timerMinutesInput: $('timerMinutesInput'),
  timerSecondsInput: $('timerSecondsInput'),
  timerStartBtn: $('timerStartBtn'),
  timerStartLabel: $('timerStartLabel'),
  timerPauseRingPath: $('timerPauseRingPath'),
  timerResetBtn: $('timerResetBtn'),
  timerResetRingPath: $('timerResetRingPath'),
  timerStatus: $('timerStatus'),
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
  categoryTabs: $('categoryTabs'),
  pager: $('pager'),
  searchShell: $('searchShell'),
  focusVeil: $('focusVeil'),
  searchForm: $('searchForm'),
  searchInput: $('searchInput'),
  searchClear: $('searchClear'),
  engineBtn: $('engineBtn'),
  engineGlyph: $('engineGlyph'),
  engineMenu: $('engineMenu'),
  suggestPanel: $('suggestPanel'),
  siteGrid: $('siteGrid'),
  prevCategory: $('prevCategory'),
  nextCategory: $('nextCategory'),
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
  // 外观面板
  wallpaperGrid: $('wallpaperGrid'),
  wallpaperToggleBtn: $('wallpaperToggleBtn'),
  customWallRow: $('customWallRow'),
  replaceWallBtn: $('replaceWallBtn'),
  removeWallBtn: $('removeWallBtn'),
  wallpaperFile: $('wallpaperFile'),
  overlayRange: $('overlayRange'),
  overlayValue: $('overlayValue'),
  focusRange: $('focusRange'),
  focusValue: $('focusValue'),
  layoutSelect: $('layoutSelect'),
  blurRange: $('blurRange'),
  blurValue: $('blurValue'),
  bgPreview: $('bgPreview'),
  bgPreviewImage: $('bgPreviewImage'),
  bgPreviewGlyph: $('bgPreviewGlyph'),
  homeClockVisibleToggle: $('homeClockVisibleToggle'),
  homeDateVisibleToggle: $('homeDateVisibleToggle'),
  homeClockSizeInput: $('homeClockSizeInput'),
  homeClockSizeError: $('homeClockSizeError'),
  homeClockStyleSelect: $('homeClockStyleSelect'),
  homeClockEffectSelect: $('homeClockEffectSelect'),
  homeDateSizeInput: $('homeDateSizeInput'),
  homeDateSizeError: $('homeDateSizeError'),
  homeDateStyleSelect: $('homeDateStyleSelect'),
  homeDateEffectSelect: $('homeDateEffectSelect'),
  engineSelect: $('engineSelect'),
  engineManageList: $('engineManageList'),
  engineAddForm: $('engineAddForm'),
  engineAddName: $('engineAddName'),
  engineAddGlyph: $('engineAddGlyph'),
  engineAddUrl: $('engineAddUrl'),
  engineAddBtn: $('engineAddBtn'),
  engineAddError: $('engineAddError'),
  resetAppearanceBtn: $('resetAppearanceBtn'),
  startupToggle: $('startupToggle'),
  openHomeSettingsBtn: $('openHomeSettingsBtn'),
  panelSecurity: $('panelSecurity'),
  logoSection: $('logoSection'),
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
  navEditModeBtn: $('navEditModeBtn'),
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
  linkMit: $('linkMit'),
  linkFeedback: $('linkFeedback'),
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

/** 归一化单个自定义搜索引擎：名称、图标字母（1–2 字符）、含 %s 的 http(s) 搜索地址。 */
function normalizeCustomEngine(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const id = typeof raw.id === 'string' && /^custom-[a-z0-9-]{1,40}$/i.test(raw.id) ? raw.id : '';
  if (!id) return null;
  const name = cleanEngineText(raw.name, 16);
  const searchUrl = typeof raw.searchUrl === 'string' ? raw.searchUrl.trim() : '';
  if (!name || !/^https?:\/\/[^\s]+$/i.test(searchUrl) || !/%s/.test(searchUrl) || searchUrl.length > 500) return null;
  const glyphSource = cleanEngineText(raw.glyph, 2) || Array.from(name)[0] || '?';
  const glyph = Array.from(glyphSource).slice(0, 2).join('').toUpperCase();
  return { id, name, glyph, searchUrl };
}

/** 合并内置引擎与自定义引擎，过滤已删除的内置引擎，返回按顺序排列的可用引擎列表。 */
function engineListFrom(customEngines, removedEngines) {
  const removed = new Set(Array.isArray(removedEngines) ? removedEngines : []);
  const list = [];
  ENGINE_ORDER.forEach((id) => {
    if (removed.has(id)) return;
    list.push({ ...ENGINES[id], id, builtin: true });
  });
  (Array.isArray(customEngines) ? customEngines : []).forEach((engine) => {
    if (engine && engine.id) list.push({ ...engine, builtin: false });
  });
  return list;
}

function getEngineList() {
  return engineListFrom(ui.customEngines, ui.removedEngines);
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
  const custom = typeof source.customWallpaper === 'string' && source.customWallpaper.startsWith('data:image/') ? source.customWallpaper : null;

  if (source.wallpaperId === 'custom' && custom) {
    next.wallpaperId = 'custom';
  } else if (validIds.has(source.wallpaperId)) {
    next.wallpaperId = source.wallpaperId;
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
  // 旧数据可能不是档位值，统一吸附到最近的档位
  next.overlay = nearestStepValue(OVERLAY_STEPS, source.overlay !== undefined ? source.overlay : DEFAULT_UI.overlay);
  next.blur = nearestStepValue(BLUR_STEPS, source.blur !== undefined ? source.blur : DEFAULT_UI.blur);
  next.focusTransparency = nearestStepValue(
    FOCUS_STEPS,
    source.focusTransparency !== undefined ? source.focusTransparency : DEFAULT_UI.focusTransparency,
  );
  const rawLayout = typeof source.layout === 'string' || typeof source.layout === 'number' ? String(source.layout) : '';
  const mappedLayout = Object.prototype.hasOwnProperty.call(LEGACY_LAYOUT_MODES, rawLayout) ? LEGACY_LAYOUT_MODES[rawLayout] : rawLayout;
  next.layout = Object.prototype.hasOwnProperty.call(LAYOUT_MODES, mappedLayout) ? mappedLayout : DEFAULT_UI.layout;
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
  next.removedEngines = Array.from(
    new Set((Array.isArray(source.removedEngines) ? source.removedEngines : []).filter((id) => ENGINE_ORDER.includes(id))),
  );
  if (!engineListFrom(next.customEngines, next.removedEngines).length) next.removedEngines = [];
  const availableEngines = engineListFrom(next.customEngines, next.removedEngines);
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
  const removed = Array.from(new Set((Array.isArray(source.removed) ? source.removed : []).filter((id) => typeof id === 'string' && id)));

  const overrides = {};
  if (source.overrides && typeof source.overrides === 'object') {
    Object.entries(source.overrides).forEach(([id, value]) => {
      if (!value || typeof value !== 'object') return;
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
    const id = cleanText(item.id, 60);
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

  return { version: 1, removed, overrides, custom, categories: normalizeCategoryStore(source.categories) };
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

  return records.map((category) => ({
    ...category,
    links: targetByCategory.get(category.id) || [],
  }));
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

function wallpaperUrl(id) {
  if (id === 'custom' && ui.customWallpaper) return ui.customWallpaper;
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
  // 设置中心“背景显示”中的预览同步当前壁纸（遮罩 / 模糊 / 聚焦透明度由根节点 CSS 变量实时驱动）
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

function updateSliderFill(range, value) {
  const min = Number(range.min);
  const max = Number(range.max);
  const pct = max > min ? ((value - min) / (max - min)) * 100 : 0;
  range.style.setProperty('--pct', `${pct}%`);
}

const STEPPED_RANGES = {
  overlayRange: { uiKey: 'overlay', valueKey: 'overlayValue', steps: OVERLAY_STEPS, format: (value) => `${value}%` },
  focusRange: { uiKey: 'focusTransparency', valueKey: 'focusValue', steps: FOCUS_STEPS, format: (value) => `${value}%` },
  blurRange: { uiKey: 'blur', valueKey: 'blurValue', steps: BLUR_STEPS, format: (value) => `${value} px` },
};

/** 在固定档位中找与给定数值最接近的下标（非数字回退到 fallback）。 */
function nearestStepIndex(steps, value, fallback = 0) {
  const num = Number(value);
  if (!Number.isFinite(num)) return fallback;
  let bestIndex = fallback;
  let bestDiff = Infinity;
  steps.forEach((step, index) => {
    const diff = Math.abs(step - num);
    if (diff < bestDiff) {
      bestDiff = diff;
      bestIndex = index;
    }
  });
  return bestIndex;
}

function nearestStepValue(steps, value) {
  return steps[nearestStepIndex(steps, value)];
}

/** 懒创建滑轨下方的 10 个档位圆点，便于直观看出固定档位。 */
function ensureRangeSteps(range, steps) {
  if (!range) return [];
  let wrap = range.nextElementSibling;
  if (!wrap || !wrap.classList || !wrap.classList.contains('range-steps')) {
    wrap = document.createElement('div');
    wrap.className = 'range-steps';
    wrap.setAttribute('aria-hidden', 'true');
    range.insertAdjacentElement('afterend', wrap);
  }
  if (wrap.childElementCount !== steps.length) {
    const frag = document.createDocumentFragment();
    steps.forEach(() => {
      const dot = document.createElement('span');
      dot.className = 'range-step-dot';
      frag.appendChild(dot);
    });
    wrap.replaceChildren(frag);
  }
  return Array.from(wrap.children);
}

/** 按 ui 当前值同步档位滑块：下标、数值标签、滑轨填充、档位圆点。 */
function syncSteppedRange(name) {
  const config = STEPPED_RANGES[name];
  const range = els[name];
  if (!config || !range) return;
  const index = clamp(nearestStepIndex(config.steps, ui[config.uiKey]), 0, config.steps.length - 1);
  const value = config.steps[index];
  const label = config.format(value);
  range.value = String(index);
  range.setAttribute('aria-valuetext', label);
  const valueEl = els[config.valueKey];
  if (valueEl) valueEl.textContent = label;
  updateSliderFill(range, index);
  const dots = ensureRangeSteps(range, config.steps);
  dots.forEach((dot, dotIndex) => {
    dot.classList.toggle('is-passed', dotIndex <= index);
    dot.classList.toggle('is-active', dotIndex === index);
  });
}

function applyOverlayAndBlur() {
  document.documentElement.style.setProperty('--overlay', String(ui.overlay / 100));
  document.documentElement.style.setProperty('--bg-blur', `${ui.blur}px`);
  // 搜索框聚焦时黑色背景遮罩的透明度：0% 为纯黑，100% 为完全透明
  document.documentElement.style.setProperty('--focus-alpha', String((100 - ui.focusTransparency) / 100));
}

function renderAppearanceControls() {
  syncSteppedRange('overlayRange');
  syncSteppedRange('focusRange');
  syncSteppedRange('blurRange');
  els.engineSelect.value = ui.engine;
  renderLayoutOptions();
  renderEngineManageList();
}

function renderLayoutOptions() {
  const mode = Object.prototype.hasOwnProperty.call(LAYOUT_MODES, ui.layout) ? ui.layout : 'auto';
  if (els.layoutSelect) els.layoutSelect.value = String(mode);
}

function updateCustomWallRow() {
  els.customWallRow.hidden = !ui.customWallpaper;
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
      button.style.backgroundImage = `url("${backgroundImage.replace(/"/g, '%22')}")`;
      const nameNode = makeEl('span', 'wallpaper-name', name);
      const check = makeEl('span', 'wallpaper-check');
      check.appendChild(svgIcon('i-check'));
      button.append(nameNode, check);
    }

    button.addEventListener('click', () => {
      if (upload) {
        if (ui.customWallpaper) selectWallpaper('custom');
        else els.wallpaperFile.click();
        return;
      }
      selectWallpaper(id);
    });
    tiles.push(button);
  };

  WALLPAPERS.forEach((item) => addTile(item.id, item.name, assetUrl(item.file)));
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
    els.wallpaperFile.click();
    return;
  }
  if (ui.wallpaperId === id) return;
  ui.wallpaperId = id;
  applyWallpaper(true);
  persistUiNow();
  renderWallpaperGrid();
  toast(`壁纸已切换：${wallpaperName(id)}`);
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
  toast(`壁纸已切换：${wallpaperName(nextId)}`);
}

/* ------------------------------ 品牌 Logo ------------------------------ */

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
  applyWallpaper(animateWallpaper);
  applyLogo();
  renderBrandStyleUi();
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
  tickClock();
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
  if (els.homeClockSizeError) els.homeClockSizeError.textContent = '';
  if (els.homeClockSizeInput) els.homeClockSizeInput.classList.remove('is-invalid');
  if (els.homeDateSizeInput) els.homeDateSizeInput.value = String(d.fontSize);
  if (els.homeDateStyleSelect) els.homeDateStyleSelect.value = d.style;
  if (els.homeDateEffectSelect) els.homeDateEffectSelect.value = d.effect;
  if (els.homeDateSizeError) els.homeDateSizeError.textContent = '';
  if (els.homeDateSizeInput) els.homeDateSizeInput.classList.remove('is-invalid');
  if (els.homeClockVisibleToggle) els.homeClockVisibleToggle.checked = ui.showClock !== false;
  if (els.homeDateVisibleToggle) els.homeDateVisibleToggle.checked = ui.showDate !== false;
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
  els.clockTime.title = `${formatFull(now.getTime())} · 点击进入全屏时钟`;
  els.clockDate.textContent = formatHomeDate(now, dateCfg.style);
  els.clockDate.title = `${now.getFullYear()}年${now.getMonth() + 1}月${now.getDate()}日 · 点击打开日历`;

  // 与整秒对齐的动效：每秒重新触发（冒号闪烁 / 秒跳心跳）
  if (clockCfg.effect === 'colon-blink') restartClockAnimation(els.clockTime, 'is-colon-tick');
  if (clockCfg.effect === 'pulse') restartClockAnimation(els.clockTime, 'is-tick-step');

  if (clockViewOpen) updateClockOverlay(now);
}

/* ------------------------------ 导航：分类与磁贴 ----------------------------- */

const CATEGORY_INDICATOR_WIDTH = 50;
const CATEGORY_INDICATOR_BASE_DURATION = 0.5; // 相邻分类切换固定 0.5s
const CATEGORY_INDICATOR_EXTRA_PER_PX = 0.0011; // 距离越远按比例延长
const CATEGORY_INDICATOR_MAX_EXTRA = 0.9;

function categoryTabNodes() {
  return Array.from(els.categoryTabs.children).filter((node) => node.classList && node.classList.contains('cat-tab'));
}

/** 把分类下方横条移动到当前分类中心；animate=true 时按距离平滑过渡（含首尾循环跨越）。 */
function positionCategoryIndicator(animate = false) {
  const indicator = els.categoryTabs.querySelector(':scope > .cat-tab-indicator');
  const active = categoryTabNodes()[currentCategory];
  if (!indicator || !active) return;
  const containerRect = els.categoryTabs.getBoundingClientRect();
  const tabRect = active.getBoundingClientRect();
  const width = CATEGORY_INDICATOR_WIDTH;
  const x = tabRect.left - containerRect.left - els.categoryTabs.clientLeft + els.categoryTabs.scrollLeft + tabRect.width / 2 - width / 2;
  const y = tabRect.bottom - containerRect.top - els.categoryTabs.clientTop - 5;
  indicator.style.width = `${width}px`;
  const previousX = Number(indicator.dataset.x);
  const previousY = Number(indicator.dataset.y);
  const hasPrevious = Number.isFinite(previousX) && Number.isFinite(previousY);
  if (!animate || !hasPrevious || reducedMotion()) {
    indicator.style.transition = 'none';
    indicator.style.transform = `translate(${x}px, ${y}px)`;
    indicator.dataset.x = String(x);
    indicator.dataset.y = String(y);
    indicator.classList.add('is-ready');
    void indicator.offsetWidth;
    return;
  }
  const distance = Math.hypot(x - previousX, y - previousY);
  if (distance < 0.5) {
    indicator.style.transition = 'none';
    indicator.style.transform = `translate(${x}px, ${y}px)`;
    indicator.dataset.x = String(x);
    indicator.dataset.y = String(y);
    return;
  }
  const extra = Math.min(CATEGORY_INDICATOR_MAX_EXTRA, Math.max(0, distance - 120) * CATEGORY_INDICATOR_EXTRA_PER_PX);
  const duration = CATEGORY_INDICATOR_BASE_DURATION + extra;
  indicator.style.transition = `transform ${duration.toFixed(3)}s cubic-bezier(0.22, 0.8, 0.22, 1)`;
  indicator.style.transform = `translate(${x}px, ${y}px)`;
  indicator.dataset.x = String(x);
  indicator.dataset.y = String(y);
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
    const activeTab = index === currentCategory;
    button.setAttribute('aria-selected', String(activeTab));
    button.tabIndex = activeTab ? 0 : -1;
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
    button.addEventListener('click', () => selectCategory(index));
    button.addEventListener('keydown', onCategoryTabKeydown);
    frag.appendChild(button);
  });
  els.categoryTabs.replaceChildren(frag);
  const indicator = document.createElement('span');
  indicator.className = 'cat-tab-indicator';
  indicator.id = 'categoryIndicator';
  indicator.setAttribute('aria-hidden', 'true');
  els.categoryTabs.appendChild(indicator);
  positionCategoryIndicator(false);
  window.requestAnimationFrame(() => positionCategoryIndicator(false));
}

function onCategoryTabKeydown(event) {
  if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight' && event.key !== 'Home' && event.key !== 'End') return;
  event.preventDefault();
  const total = navCategories.length;
  if (!total) return;
  let nextIndex = currentCategory;
  if (event.key === 'ArrowLeft') nextIndex = (currentCategory - 1 + total) % total;
  if (event.key === 'ArrowRight') nextIndex = (currentCategory + 1) % total;
  if (event.key === 'Home') nextIndex = 0;
  if (event.key === 'End') nextIndex = total - 1;
  selectCategory(nextIndex);
  const nextTab = els.categoryTabs.querySelector(`[data-index="${nextIndex}"]`);
  if (nextTab) {
    nextTab.focus();
    keepTabVisible(nextTab);
  }
}

function estimateTileLabelBlock() {
  const probe = els.siteGrid.querySelector('.tile-label');
  if (probe) return probe.offsetHeight + (parseFloat(window.getComputedStyle(probe).marginTop) || 0);
  const compact = window.innerHeight <= 800;
  return (compact ? 13 : 13.5) * 1.32 + (compact ? 6 : 9);
}

/**
 * 自适应行数：按当前视口高度与理想磁贴尺寸（clamp(64px, 9.1vh, 88px)）估算每页可容纳的行数。
 * 200px 间距、分类栏高度与分页条占位都会计入可用高度。
 */
function estimateAutoRows() {
  const gridTop = documentTop(els.siteGrid);
  const stageStyle = window.getComputedStyle(els.stage);
  const stagePadBottom = parseFloat(stageStyle.paddingBottom) || 0;
  const pagerStyle = window.getComputedStyle(els.pager);
  const pagerBlock = els.pager.offsetHeight + (parseFloat(pagerStyle.marginTop) || 0);
  const available = window.innerHeight - gridTop - pagerBlock - stagePadBottom;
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

function selectCategory(index, { focusTab = false, direction, force = false, skipGuard = false } = {}) {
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
  const changed = nextIndex !== currentCategory;
  const previousIndex = currentCategory;
  currentCategory = nextIndex;
  if (changed) currentPage = 0;
  const category = navCategories[currentCategory] || navCategories[0];

  const tabNodes = categoryTabNodes();
  tabNodes.forEach((tab, tabIndex) => {
    const active = tabIndex === currentCategory;
    tab.classList.toggle('is-active', active);
    tab.setAttribute('aria-selected', String(active));
    tab.tabIndex = active ? 0 : -1;
  });
  positionCategoryIndicator(changed);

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
    return;
  }

  const rowGap = parseFloat(gridStyle.rowGap) || 0;
  const labelStyle = window.getComputedStyle(firstLabel);
  const labelBlock = firstLabel.offsetHeight + (parseFloat(labelStyle.marginTop) || 0);
  const gridTop = documentTop(els.siteGrid);
  const stagePadBottom = parseFloat(stageStyle.paddingBottom) || 0;
  const pagerStyle = window.getComputedStyle(els.pager);
  const pagerBlock = els.pager.offsetHeight + (parseFloat(pagerStyle.marginTop) || 0);
  const available = window.innerHeight - gridTop - pagerBlock - stagePadBottom;
  const roomPerRow = (available - rowGap * (rows - 1)) / rows;
  const tileSize = clamp(Math.floor(Math.min(roomPerRow - labelBlock, cellWidth)), 40, 88);
  els.siteGrid.style.setProperty('--tile-size', `${tileSize}px`);
}

function renderEmptyHomeCategories() {
  els.categoryTabs.replaceChildren();
  els.pager.replaceChildren();
  const empty = makeEl('div', 'grid-empty');
  empty.append(makeEl('strong', '', '暂无可用分类'), makeEl('span', '', '可在「设置中心 → 分类管理」中创建或启用分类'));
  els.siteGrid.replaceChildren(empty);
  els.siteGrid.removeAttribute('aria-labelledby');
  els.siteGrid.setAttribute('aria-label', '暂无可用分类');
  els.siteGrid.style.removeProperty('--cols');
  els.siteGrid.style.removeProperty('--tile-size');
  updateArrowsVisibility({ prev: false, next: false });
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

function stepCategory(direction) {
  selectCategory(currentCategory + direction, { direction });
}

const DEFAULT_BACKUP_INTERVAL = 30;

function updateArrowsVisibility({ prev = false, next = false } = {}) {
  const enabled = !drawerOpen;
  els.prevCategory.classList.toggle('is-visible', Boolean(prev) && enabled);
  els.nextCategory.classList.toggle('is-visible', Boolean(next) && enabled);
}

/* ------------------------------ 搜索与搜索建议 ------------------------------ */

function renderEngineUi() {
  const engine = getEngineById(ui.engine) || getEngineList()[0];
  if (!engine) return;
  if (ui.engine !== engine.id) ui.engine = engine.id;
  els.engineGlyph.textContent = engine.glyph;
  els.engineGlyph.dataset.engine = engine.id;
  if (els.bgPreviewGlyph) {
    els.bgPreviewGlyph.textContent = engine.glyph;
    els.bgPreviewGlyph.dataset.engine = engine.id;
  }
  els.engineSelect.value = engine.id;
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

    const glyph = makeEl('span', 'engine-glyph', engine.glyph);
    glyph.dataset.engine = engine.id;
    glyph.setAttribute('aria-hidden', 'true');
    const name = makeEl('span', 'engine-name', engine.name);
    const check = svgIcon('i-check', 'engine-check');

    option.append(glyph, name, check);
    option.addEventListener('click', () => setEngine(engine.id, { focusSearch: true }));
    frag.appendChild(option);
  });
  els.engineMenu.replaceChildren(frag);

  // 外观设置面板中的“默认搜索引擎”下拉选项
  const selectFrag = document.createDocumentFragment();
  engines.forEach((engine) => {
    const option = document.createElement('option');
    option.value = engine.id;
    option.textContent = engine.name;
    selectFrag.appendChild(option);
  });
  els.engineSelect.replaceChildren(selectFrag);
  els.engineSelect.value = ui.engine;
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

function renderEngineManageList() {
  if (!els.engineManageList) return;
  const engines = getEngineList();
  const frag = document.createDocumentFragment();
  engines.forEach((engine) => {
    const row = makeEl('div', 'engine-manage-row');
    const glyph = makeEl('span', 'engine-glyph', engine.glyph);
    glyph.dataset.engine = engine.id;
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

    row.append(glyph, info, actions);
    frag.appendChild(row);
  });
  els.engineManageList.replaceChildren(frag);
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
  } else {
    ui.customEngines = ui.customEngines.filter((engine) => engine.id !== id);
  }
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

async function handleEngineAddSubmit(event) {
  event.preventDefault();
  if (!els.engineAddForm) return;
  const errorEl = els.engineAddError;
  if (errorEl) errorEl.textContent = '';
  const name = cleanEngineText(els.engineAddName.value, 16);
  const searchUrl = els.engineAddUrl.value.trim();
  const glyphRaw = els.engineAddGlyph.value.trim();
  if (!name) {
    if (errorEl) errorEl.textContent = '请填写搜索引擎名称';
    els.engineAddName.focus();
    return;
  }
  const engines = getEngineList();
  if (engines.some((engine) => engine.name.toLowerCase() === name.toLowerCase())) {
    if (errorEl) errorEl.textContent = '已存在同名搜索引擎';
    els.engineAddName.focus();
    return;
  }
  if (!searchUrl) {
    if (errorEl) errorEl.textContent = '请填写搜索地址';
    els.engineAddUrl.focus();
    return;
  }
  if (!/^https?:\/\/[^\s]+$/i.test(searchUrl)) {
    if (errorEl) errorEl.textContent = '搜索地址须以 http:// 或 https:// 开头';
    els.engineAddUrl.focus();
    return;
  }
  if (!/%s/.test(searchUrl)) {
    if (errorEl) errorEl.textContent = '搜索地址需包含 %s 作为关键词占位，如 https://example.com/search?q=%s';
    els.engineAddUrl.focus();
    return;
  }
  if (searchUrl.length > 500) {
    if (errorEl) errorEl.textContent = '搜索地址过长（最多 500 个字符）';
    els.engineAddUrl.focus();
    return;
  }
  if ((ui.customEngines || []).length >= MAX_CUSTOM_ENGINES) {
    if (errorEl) errorEl.textContent = `最多添加 ${MAX_CUSTOM_ENGINES} 个自定义搜索引擎`;
    return;
  }
  const id = `custom-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
  const glyphSource = glyphRaw || Array.from(name)[0] || '?';
  const glyph = Array.from(glyphSource).slice(0, 2).join('').toUpperCase();
  ui.customEngines = [...(ui.customEngines || []), { id, name, glyph, searchUrl }];
  await persistUiNow();
  buildEngineMenu();
  renderEngineUi();
  els.engineAddName.value = '';
  els.engineAddGlyph.value = '';
  els.engineAddUrl.value = '';
  if (els.searchInput.value.trim()) updateSuggestions();
  toast(`已添加搜索引擎：${name}`);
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
      badge = '新标签页';
    } else if (item.type === 'direct') {
      icon = makeEl('span', 'suggest-icon');
      icon.style.background = paletteFor(item.url);
      const glyph = makeEl('span', 'engine-glyph', '↗');
      glyph.dataset.engine = 'direct';
      icon.appendChild(glyph);
      name = `打开网址 ${item.query}`;
      meta = item.url;
      badge = '当前标签页';
    } else {
      const engine = getEngineById(ui.engine) || getEngineList()[0];
      icon = makeEl('span', 'suggest-icon');
      icon.style.background = '#eef3fa';
      const glyph = makeEl('span', 'engine-glyph', engine.glyph);
      glyph.dataset.engine = ui.engine;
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
    window.open(item.link.url, '_blank', 'noopener,noreferrer');
    els.searchInput.blur();
    return;
  }
  if (item.type === 'direct') {
    window.location.assign(item.url);
    return;
  }
  const query = item.query.trim();
  if (!query) return;
  const directUrl = normalizeUrlInput(query);
  if (directUrl) {
    window.location.assign(directUrl);
    return;
  }
  window.location.assign(buildEngineSearchUrl(getEngineById(ui.engine), query));
}

function submitSearch() {
  const raw = els.searchInput.value.trim();
  if (!raw) {
    els.searchInput.focus();
    return;
  }
  const directUrl = normalizeUrlInput(raw);
  if (directUrl) {
    window.location.assign(directUrl);
    return;
  }
  if (!els.suggestPanel.hidden && activeSuggestIndex >= 0 && suggestions[activeSuggestIndex]) {
    activateSuggestion(activeSuggestIndex);
    return;
  }
  window.location.assign(buildEngineSearchUrl(getEngineById(ui.engine), raw));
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
    const dataUrl = await compressWallpaper(file);
    ui.customWallpaper = dataUrl;
    ui.wallpaperId = 'custom';
    applyWallpaper(true);
    await persistUiNow();
    renderWallpaperGrid();
    toast('已应用本地壁纸');
  } catch (error) {
    toast(`壁纸处理失败：${error.message || '请更换图片重试'}`, true);
  } finally {
    els.wallpaperFile.value = '';
  }
}

function removeCustomWallpaper() {
  if (!ui.customWallpaper) return;
  ui.customWallpaper = null;
  if (ui.wallpaperId === 'custom') ui.wallpaperId = 'lake';
  applyWallpaper(true);
  persistUiNow();
  renderWallpaperGrid();
  toast('已移除本地壁纸');
}

function resetAppearance() {
  window.clearTimeout(persistUiTimer);
  wallpapersExpanded = false;
  const security = ui.security;
  // 恢复默认外观时保留用户添加/删除的搜索引擎配置，仅将默认引擎重置为可用项（优先必应）
  const customEngines = ui.customEngines;
  const removedEngines = ui.removedEngines;
  ui = {
    ...DEFAULT_UI,
    customEngines: Array.isArray(customEngines) ? [...customEngines] : [],
    removedEngines: Array.isArray(removedEngines) ? [...removedEngines] : [],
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
  siteTools: '网站工具',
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
    if (scrollTo === 'logo') {
      window.setTimeout(() => {
        if (els.logoSection) els.logoSection.scrollIntoView({ block: 'start', behavior: reducedMotion() ? 'auto' : 'smooth' });
      }, 120);
    }
  } else if (name === 'siteTools') {
    renderHomeDisplayControls();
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
  updateArrowsVisibility({ prev: false, next: false });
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
  closeImportConfirm({ restoreFocus: false });
  closeLinkEditor();
  closeCategoryEditor();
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
    // 全屏时钟计时器内：空格键开始 / 暂停 / 继续（输入框聚焦或长按重置中不触发）
    if (
      clockViewOpen &&
      clockViewMode === 'timer' &&
      (event.key === ' ' || event.code === 'Space')
    ) {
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
      if (timerState.status === 'running') {
        // 计时中：长按空格满 1 秒暂停（与长按暂停按钮一致）
        timerPauseHold.begin(null);
        return;
      }
      handleTimerStart();
      return;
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

  if (event.key === '/' || event.key === ' ') {
    event.preventDefault();
    closeContextMenu();
    closeEngineMenu();
    els.searchInput.focus();
    els.searchInput.select();
    return;
  }
  if (searchFocusActive) return;
  if (event.key === 'ArrowLeft') {
    event.preventDefault();
    stepCategory(-1);
    return;
  }
  if (event.key === 'ArrowRight') {
    event.preventDefault();
    stepCategory(1);
    return;
  }
  if (event.key === 'Escape') {
    closeEngineMenu();
    closeSuggestions();
  }
}

/* --------------------------------- 事件绑定 -------------------------------- */

function updateSearchFocusMode() {
  const active = els.searchShell.contains(document.activeElement) || engineMenuOpen;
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
    submitSearch();
  });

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
}

/* ------------------------- 手势切换：鼠标滚轮 / 触摸板 ------------------------- */

const WHEEL_SWITCH_THRESHOLD = 30;
const WHEEL_GESTURE_GAP = 110;
const WHEEL_STEP_COOLDOWN = 90;
const WHEEL_DISCRETE_DELTA = 40;

let wheelAccum = 0;
let wheelAxis = '';
let wheelTrackpadLocked = false;
let wheelLastEventAt = 0;
let wheelLastStepAt = 0;

/** 滚轮 / 触摸板一次手势：当前分类有多页时先翻一页；单页或翻到边界时再切换分类。 */
function wheelNavigate(direction) {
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
  stepCategory(direction);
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

  const now = performance.now();
  if (now - wheelLastEventAt > WHEEL_GESTURE_GAP) {
    wheelAccum = 0;
    wheelAxis = '';
    wheelTrackpadLocked = false;
  }
  wheelLastEventAt = now;

  const horizontal = Math.abs(dx) > Math.abs(dy);
  const delta = horizontal ? dx : dy;

  if (Math.abs(delta) >= WHEEL_DISCRETE_DELTA) {
    wheelAccum = 0;
    if (now - wheelLastStepAt < WHEEL_STEP_COOLDOWN) return;
    wheelLastStepAt = now;
    wheelTrackpadLocked = true;
    wheelNavigate(delta > 0 ? 1 : -1);
    return;
  }

  if (wheelTrackpadLocked) return;

  const axis = horizontal ? 'x' : 'y';
  if (axis !== wheelAxis) {
    wheelAxis = axis;
    wheelAccum = 0;
  }
  if (wheelAccum !== 0 && Math.sign(delta) !== Math.sign(wheelAccum)) wheelAccum = 0;
  wheelAccum += delta;
  if (Math.abs(wheelAccum) < WHEEL_SWITCH_THRESHOLD) return;

  wheelAccum = 0;
  wheelTrackpadLocked = true;
  wheelLastStepAt = now;
  wheelNavigate(delta > 0 ? 1 : -1);
}

function bindNavigationEvents() {
  els.prevCategory.addEventListener('click', () => stepCategory(-1));
  els.nextCategory.addEventListener('click', () => stepCategory(1));

  // 滚轮 / 触摸板滑动切换分类（non-passive 以便拦截页面滚动）
  window.addEventListener('wheel', onWheelSwitch, { passive: false });

  let resizeRaf = 0;
  window.addEventListener('resize', () => {
    if (resizeRaf) return;
    resizeRaf = window.requestAnimationFrame(() => {
      resizeRaf = 0;
      const layout = computeNavLayout();
      if (layoutSignature(layout) !== appliedLayoutKey) {
        buildPager();
        renderGrid(false);
      } else {
        layoutGrid(layout);
      }
      positionCategoryIndicator(false);
    });
  });

  let arrowRaf = 0;
  let lastPointerX = -1;
  document.addEventListener('mousemove', (event) => {
    lastPointerX = event.clientX;
    if (arrowRaf) return;
    arrowRaf = window.requestAnimationFrame(() => {
      arrowRaf = 0;
      const nearLeft = lastPointerX <= 110;
      const nearRight = lastPointerX >= window.innerWidth - 110;
      updateArrowsVisibility({ prev: nearLeft, next: nearRight });
    });
  });
  document.documentElement.addEventListener('mouseleave', () => updateArrowsVisibility({ prev: false, next: false }));

  els.prevCategory.addEventListener('mouseenter', () => updateArrowsVisibility({ prev: true }));
  els.nextCategory.addEventListener('mouseenter', () => updateArrowsVisibility({ next: true }));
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
  els.navEditModeBtn.addEventListener('click', () => {
    closeDrawer();
    enterEditMode();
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
  els.replaceWallBtn.addEventListener('click', () => {
    els.wallpaperFile.value = '';
    els.wallpaperFile.click();
  });
  els.removeWallBtn.addEventListener('click', removeCustomWallpaper);
  if (els.wallpaperToggleBtn) {
    els.wallpaperToggleBtn.addEventListener('click', () => {
      wallpapersExpanded = !wallpapersExpanded;
      renderWallpaperGrid();
    });
  }

  Object.keys(STEPPED_RANGES).forEach((name) => {
    const config = STEPPED_RANGES[name];
    const range = els[name];
    if (!range) return;
    range.addEventListener('input', () => {
      const index = clamp(Math.round(Number(range.value) || 0), 0, config.steps.length - 1);
      ui[config.uiKey] = config.steps[index];
      syncSteppedRange(name);
      applyOverlayAndBlur();
      persistUiSoon();
    });
  });

  els.engineSelect.addEventListener('change', () => {
    setEngine(els.engineSelect.value, { quiet: true });
    if (document.activeElement === els.engineSelect) els.engineSelect.blur();
  });

  if (els.engineAddForm) {
    els.engineAddForm.addEventListener('submit', handleEngineAddSubmit);
    [els.engineAddName, els.engineAddGlyph, els.engineAddUrl].forEach((input) => {
      if (!input) return;
      input.addEventListener('input', () => {
        if (els.engineAddError && els.engineAddError.textContent) els.engineAddError.textContent = '';
      });
    });
  }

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
    toast('品牌 Logo 已更新');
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
    navStore.removed.length || navStore.custom.length || Object.keys(navStore.overrides).length || hasCategoryCustomizations(),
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
  if (editMode) {
    els.body.classList.add('is-editing');
    els.editBanner.hidden = false;
  }
  if (drawerOpen && !isSettingsLocked()) {
    if (activeDrawerTab === 'nav') renderNavAdminPanel();
    else if (activeDrawerTab === 'categories') renderCategoriesPanel();
  }
}

async function deleteLinkById(id) {
  const found = findLinkById(id);
  if (!found) return;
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
  closeContextMenu();
  afterNavMutation({ categoryId: found.category.id });
  toast(`已删除「${found.link.name}」`);
}

/* ----------------------------- 站点编辑 / 添加弹窗 ----------------------------- */

function isLinkEditorOpen() {
  return !els.linkEditor.hidden;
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
    els.linkIconUrlInput.value = /^(data:|https?:)/i.test(found.link.icon || '') ? found.link.icon : '';
    els.linkDeleteBtn.hidden = false;
    els.linkAutoFetchBtn.hidden = false;
    setEditorIcon(found.link.icon || '');
  } else {
    editorDefaultIcon = '';
    els.linkEditorTitle.textContent = '添加网站';
    els.linkIconUrlInput.value = '';
    els.linkDeleteBtn.hidden = true;
    els.linkAutoFetchBtn.hidden = true;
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
      const id = `custom-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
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
      els.linkEditorError.textContent = '仅支持 https:// 图片地址、data:image 图片数据或 SVG 代码';
      return;
    }
  }
  els.linkIconUrlApplyBtn.disabled = true;
  try {
    await testImageSource(value);
    setEditorIcon(value);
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
    cell.colSpan = 8;
    cell.className = 'table-empty';
    cell.textContent = allRows.length ? '没有匹配的站点记录，试试更换关键词或分类' : '还没有站点，点击左上角「添加网站」创建';
    emptyRow.appendChild(cell);
    frag.appendChild(emptyRow);
  } else {
    pageRows.forEach(({ link, category }, index) => {
      const row = document.createElement('tr');
      row.dataset.linkId = link.id;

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

      row.append(idCell, iconCell, categoryCell, nameCell, descCell, urlCell, statusCell, actionCell);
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
  const confirmed = window.confirm('确定恢复默认导航吗？\n\n将清除所有新增、删除、改名、自定义图标以及分类管理的全部调整，恢复内置的 10 个分类 138 个站点。');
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
  if (restoreFocus) {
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
    selectCategory(index, { skipGuard: true });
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

async function handleCheckUpdate() {
  if (updateChecking) return;
  updateChecking = true;
  const btn = els.checkUpdateBtn;
  if (btn) btn.disabled = true;
  if (els.updateCheckLabel) els.updateCheckLabel.textContent = '检查中…';
  if (els.updateResult) {
    els.updateResult.className = 'update-result';
    els.updateResult.textContent = '';
  }
  try {
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), 10000);
    let response;
    try {
      response = await fetch(`${UPDATE_MANIFEST_URL}?t=${Date.now()}`, {
        cache: 'no-store',
        signal: controller.signal,
        headers: { Accept: 'application/json' },
      });
    } finally {
      window.clearTimeout(timer);
    }
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const remote = await response.json();
    const remoteVersion = String((remote && remote.version) || '').trim();
    if (!/^\d+(\.\d+){1,3}$/.test(remoteVersion)) throw new Error('无效版本号');
    const local = currentAppVersion();
    const cmp = compareVersions(remoteVersion, local);
    if (cmp > 0) {
      els.updateResult.className = 'update-result is-new';
      els.updateResult.replaceChildren(document.createTextNode(`发现新版本 v${remoteVersion}，`));
      const link = makeEl('a', 'update-result-link', '前往 GitHub 查看');
      link.href = UPDATE_REPO_URL;
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
      els.updateResult.appendChild(link);
      toast(`发现新版本 v${remoteVersion}`);
    } else {
      els.updateResult.className = 'update-result is-latest';
      els.updateResult.textContent = `当前已是最新版本（v${local}）`;
      toast('当前已是最新版本');
    }
  } catch (_) {
    els.updateResult.className = 'update-result is-error';
    els.updateResult.textContent = '检查更新失败，请检查网络后重试';
    toast('检查更新失败，请稍后重试', true);
  } finally {
    updateChecking = false;
    if (btn) btn.disabled = false;
    if (els.updateCheckLabel) els.updateCheckLabel.textContent = '检查更新';
  }
}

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

async function handleFeedbackCopy() {
  const copied = await copyTextToClipboard(FEEDBACK_EMAIL);
  if (copied) toast(`已复制反馈邮箱：${FEEDBACK_EMAIL}`);
  else toast(`复制失败，请手动发送至 ${FEEDBACK_EMAIL}`, true);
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
  els.linkFeedback.addEventListener('click', handleFeedbackCopy);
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
    { label: '更换壁纸', icon: 'i-refresh', action: () => cycleWallpaper() },
    { separator: true },
    { label: editMode ? '退出编辑模式' : '编辑导航', icon: 'i-edit', action: () => (editMode ? exitEditMode() : enterEditMode()) },
    { label: '添加网站', icon: 'i-plus', action: () => openLinkEditor(null) },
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
  if (drawerOpen || isLinkEditorOpen() || clockViewOpen || calendarViewOpen) return;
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
  if (event.button !== 2 || drawerOpen || isLinkEditorOpen() || clockViewOpen || calendarViewOpen || isEditableTarget(event.target)) return;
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

function enterEditMode() {
  if (drawerOpen) return;
  if (editMode) return;
  closeContextMenu();
  closeEngineMenu();
  closeSuggestions();
  editMode = true;
  els.body.classList.add('is-editing');
  els.editBanner.hidden = false;
}

function exitEditMode({ silent = false } = {}) {
  if (!editMode) return;
  editMode = false;
  els.body.classList.remove('is-editing');
  els.editBanner.hidden = true;
  if (!silent) toast('已退出编辑模式');
}

function onGridClick(event) {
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
    '#siteGrid .tile, #editBanner, #contextMenu, .pager, .category-tabs, .page-arrow, #searchShell, .admin, .drawer-backdrop, #linkEditor, .modal-backdrop, .toast',
  );
  if (interactive) return;
  exitEditMode();
}

/* ------------------------ 全屏时钟与日历（沉浸式界面） ------------------------ */

const CLOCK_PREF_KEY = 'inewtab.clockPrefs.v1';
const WEEKDAY_FULL = ['星期日', '星期一', '星期二', '星期三', '星期四', '星期五', '星期六'];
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
  const defaults = { style: 'flip' };
  try {
    const raw = JSON.parse(localStorage.getItem(CLOCK_PREF_KEY) || 'null');
    if (!raw || typeof raw !== 'object') return defaults;
    return {
      // 旧版曾保存数字 / 数码 / 海报等样式，加载时统一回退到「翻页」
      style: CLOCK_STYLES.some((item) => item.id === raw.style) ? raw.style : defaults.style,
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
const flipCards = { clock: {}, timer: {} };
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
    flipCards.timer[unit] = els.timerClock ? els.timerClock.querySelector(`.flip-card[data-unit="timer-${unit}"]`) : null;
    prepareFlipCard(flipCards.clock[unit]);
    prepareFlipCard(flipCards.timer[unit]);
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
  clockViewMode = next;
  updateClockModeUi();
  if (next === 'timer') {
    renderTimerDigits({ animate: false });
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
};
let timerLoop = null;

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

function currentTimerSeconds() {
  const elapsed = elapsedTimerMs();
  if (timerState.mode === 'up') return Math.min(TIMER_MAX_SEC, Math.floor(elapsed / 1000));
  return Math.ceil(Math.max(0, timerState.durationSec * 1000 - elapsed) / 1000);
}

function renderTimerDigits({ animate = true } = {}) {
  prepareFlipCards();
  const total = currentTimerSeconds();
  const hh = pad2(Math.min(99, Math.floor(total / 3600)));
  const mm = pad2(Math.floor((total % 3600) / 60));
  const ss = pad2(total % 60);
  const visible = clockViewOpen && clockViewMode === 'timer';
  const opts = { animate: animate && visible };
  setFlipCardValue(flipCards.timer.hours, hh, opts);
  setFlipCardValue(flipCards.timer.minutes, mm, opts);
  setFlipCardValue(flipCards.timer.seconds, ss, opts);
}

function timerStatusText() {
  const isDown = timerState.mode === 'down';
  switch (timerState.status) {
    case 'running':
      return isDown ? '倒计时 · 计时中' : '正计时 · 计时中';
    case 'paused':
      return isDown ? '倒计时 · 已暂停' : '正计时 · 已暂停';
    case 'finished':
      return '倒计时 · 时间到';
    default:
      return isDown ? '倒计时 · 待开始' : '正计时 · 未开始';
  }
}

function renderTimerControls() {
  if (!els.timerClock) return;
  const isDown = timerState.mode === 'down';
  const running = timerState.status === 'running';
  els.timerClock.classList.toggle('is-down-mode', isDown);
  els.timerClock.classList.toggle('is-running', running);
  els.timerClock.classList.toggle('is-finished', timerState.status === 'finished');
  if (els.timerUpBtn) {
    els.timerUpBtn.classList.toggle('is-active', !isDown);
    els.timerUpBtn.setAttribute('aria-selected', String(!isDown));
  }
  if (els.timerDownBtn) {
    els.timerDownBtn.classList.toggle('is-active', isDown);
    els.timerDownBtn.setAttribute('aria-selected', String(isDown));
  }
  if (els.timerStartBtn) {
    const labels = { idle: '开始', running: '暂停', paused: '继续', finished: '重新开始' };
    const label = labels[timerState.status] || '开始';
    if (els.timerStartLabel) els.timerStartLabel.textContent = label;
    const paused = timerState.status === 'paused';
    const blocked = isDown && timerState.status === 'idle' && timerState.durationSec <= 0;
    els.timerStartBtn.disabled = blocked;
    els.timerStartBtn.classList.toggle('is-primary', !running && !paused);
    els.timerStartBtn.classList.toggle('is-paused', paused);
    const titles = {
      idle: blocked ? '请先选择或输入大于 0 秒的倒计时时长' : '点击开始计时',
      running: '长按 1 秒暂停（或长按空格）',
      paused: '点击一下继续计时',
      finished: '点击重新开始',
    };
    const title = titles[timerState.status] || '';
    els.timerStartBtn.title = title;
    els.timerStartBtn.setAttribute('aria-label', title || label);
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
    window.clearInterval(timerLoop);
    timerLoop = null;
  }
}

function startTimerLoop() {
  stopTimerLoop();
  timerLoop = window.setInterval(tickTimerState, 200);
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
    stopTimerLoop();
    timerPauseHold.cancel();
    renderTimerDigits({ animate: true });
    renderTimerControls();
    return;
  }
  renderTimerDigits({ animate: true });
}

function pauseTimer() {
  if (timerState.status !== 'running') return;
  timerState.elapsedMs = elapsedTimerMs();
  timerState.startedAt = 0;
  timerState.status = 'paused';
  stopTimerLoop();
  renderTimerDigits({ animate: false });
  renderTimerControls();
}

function handleTimerStart() {
  // 计时中：暂停只能通过长按暂停按钮 / 长按空格 1 秒触发，普通点击无效
  if (timerState.status === 'running') return;
  if (timerState.status === 'finished') {
    timerState.elapsedMs = 0;
    timerState.startedAt = 0;
    timerState.status = 'idle';
  }
  if (timerState.mode === 'down') {
    if (timerState.durationSec <= 0) return;
    if (timerState.elapsedMs >= timerState.durationSec * 1000) timerState.elapsedMs = 0;
  }
  timerState.startedAt = Date.now();
  timerState.status = 'running';
  startTimerLoop();
  renderTimerControls();
}

function resetTimer() {
  stopTimerLoop();
  timerPauseHold.cancel();
  timerState.elapsedMs = 0;
  timerState.startedAt = 0;
  timerState.status = 'idle';
  renderTimerDigits({ animate: false });
  renderTimerControls();
}

/* ---------- 长按控件：重置（2 秒）与暂停（1 秒）共用同一套进度圈逻辑 ----------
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

const TIMER_RESET_HOLD_MS = 2000;
const TIMER_PAUSE_HOLD_MS = 1000;

// 重置按钮：长按 2 秒生效
const timerResetHold = createTimerHold({
  durationMs: TIMER_RESET_HOLD_MS,
  ringPath: els.timerResetRingPath,
  button: els.timerResetBtn,
  onComplete: () => resetTimer(),
});

// 暂停按钮：计时中长按 1 秒生效（长按空格等效）
const timerPauseHold = createTimerHold({
  durationMs: TIMER_PAUSE_HOLD_MS,
  ringPath: els.timerPauseRingPath,
  button: els.timerStartBtn,
  onComplete: () => pauseTimer(),
});

function setTimerMode(mode) {
  const next = mode === 'down' ? 'down' : 'up';
  if (timerState.mode === next) return;
  stopTimerLoop();
  timerPauseHold.cancel();
  timerState.mode = next;
  timerState.elapsedMs = 0;
  timerState.startedAt = 0;
  timerState.status = 'idle';
  renderTimerDigits({ animate: false });
  renderTimerControls();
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
    if (timerState.status !== 'idle') timerState.status = 'idle';
  }
  if (timerState.mode === 'down') renderTimerDigits({ animate: false });
  renderTimerControls();
}

function applyTimerPreset() {
  if (!els.timerPresetSelect || timerState.status === 'running') return;
  const value = els.timerPresetSelect.value;
  if (!value) return;
  const totalSec = Number(value);
  if (!Number.isFinite(totalSec) || totalSec <= 0) return;
  stopTimerLoop();
  timerPauseHold.cancel();
  writeTimerInputs(totalSec);
  timerState.durationSec = Math.min(TIMER_MAX_SEC, Math.floor(totalSec));
  timerState.elapsedMs = 0;
  timerState.startedAt = 0;
  timerState.status = 'idle';
  if (timerState.mode === 'down') renderTimerDigits({ animate: false });
  renderTimerControls();
}

function initTimerUi() {
  prepareFlipCards();
  syncTimerPresetSelect(timerState.durationSec);
  renderTimerDigits({ animate: false });
  renderTimerControls();
}

function bindTimerEvents() {
  if (els.timerUpBtn) els.timerUpBtn.addEventListener('click', () => setTimerMode('up'));
  if (els.timerDownBtn) els.timerDownBtn.addEventListener('click', () => setTimerMode('down'));
  if (els.timerStartBtn) {
    const startBtn = els.timerStartBtn;
    // 计时中：按住暂停按钮（或长按空格）满 1 秒才暂停；其余状态点击即开始 / 继续 / 重新开始
    startBtn.addEventListener('pointerdown', (event) => {
      timerPauseHold.justCompleted = false;
      if (timerState.status === 'running') timerPauseHold.begin(event);
    });
    startBtn.addEventListener('click', () => {
      // 长按暂停完成后松手产生的 click 不再当作“继续”处理
      if (timerPauseHold.justCompleted) {
        timerPauseHold.justCompleted = false;
        return;
      }
      handleTimerStart();
    });
    startBtn.addEventListener('pointerup', () => timerPauseHold.end());
    startBtn.addEventListener('pointercancel', () => timerPauseHold.end());
    startBtn.addEventListener('pointerleave', () => timerPauseHold.end());
    startBtn.addEventListener('blur', () => timerPauseHold.end());
  }
  if (els.timerResetBtn) {
    const resetBtn = els.timerResetBtn;
    resetBtn.addEventListener('pointerdown', (event) => timerResetHold.begin(event));
    resetBtn.addEventListener('pointerup', () => timerResetHold.end());
    resetBtn.addEventListener('pointercancel', () => timerResetHold.end());
    resetBtn.addEventListener('pointerleave', () => timerResetHold.end());
    resetBtn.addEventListener('blur', () => timerResetHold.end());
    // 键盘 Enter / 空格不触发普通 click（重置仅支持长按 2 秒）
    resetBtn.addEventListener('keydown', (event) => {
      if (event.key === 'Enter' || event.key === ' ') event.preventDefault();
    });
  }
  // 全局松手 / 失焦：两个长按控件的进度圈都按“提前松手”处理（逆时针退回）
  window.addEventListener('pointerup', () => {
    timerResetHold.end();
    timerPauseHold.end();
  });
  window.addEventListener('pointercancel', () => {
    timerResetHold.end();
    timerPauseHold.end();
  });
  window.addEventListener('blur', () => {
    timerResetHold.end();
    timerPauseHold.end();
  });
  // 长按空格暂停：松键按提前松手处理
  window.addEventListener('keyup', (event) => {
    if (event.key === ' ' || event.code === 'Space') timerPauseHold.end();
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

// 全屏时钟底部统一快捷键说明（所有快捷键集中在页面底部展示）
const CLOCK_SHORTCUT_HINT = '空格 开始 / 长按 1 秒暂停 · T 切换时间 / 计时器 · F 全屏 · 连续按两次 Esc 返回首页';
const CLOCK_SHORTCUT_ARMED_HINT = '再按一次 Esc 返回首页 · 空格 开始 / 长按 1 秒暂停 · T 切换时间 / 计时器 · F 全屏';
// 全屏状态下禁止切换时间 / 计时器，提示中不再展示 T 键
const CLOCK_SHORTCUT_FULLSCREEN_HINT = '空格 开始 / 长按 1 秒暂停 · F 退出全屏 · 连续按两次 Esc 返回首页';
const CLOCK_SHORTCUT_FULLSCREEN_ARMED_HINT = '再按一次 Esc 返回首页 · 空格 开始 / 长按 1 秒暂停 · F 退出全屏';

const CALENDAR_HINT_ZH = '↑ / ← 上个月 · ↓ / → 下个月 · T 中 / 英切换 · 连续按两次 Esc 返回首页';
const CALENDAR_HINT_ZH_ARMED = '再按一次 Esc 返回首页 · ↑ / ← 上个月 · ↓ / → 下个月 · T 中 / 英切换';
const CALENDAR_HINT_EN = '↑ / ← Previous month · ↓ / → Next month · T 中文 / English · Double-press Esc to return home';
const CALENDAR_HINT_EN_ARMED = 'Press Esc again to return home · ↑ / ← Previous month · ↓ / → Next month · T 中文 / English';

function setEscHints(armed) {
  document.querySelectorAll('[data-esc-hint]').forEach((node) => {
    node.classList.toggle('is-armed', armed);
    if (node.dataset.escHint === 'clock') {
      const fullscreen = isClockFullscreen();
      node.textContent = fullscreen
        ? armed
          ? CLOCK_SHORTCUT_FULLSCREEN_ARMED_HINT
          : CLOCK_SHORTCUT_FULLSCREEN_HINT
        : armed
          ? CLOCK_SHORTCUT_ARMED_HINT
          : CLOCK_SHORTCUT_HINT;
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
  cancelImmersionAnimations();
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
    applyClockPrefs({ force: true });
    updateClockModeUi();
    renderTimerDigits({ animate: false });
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

function openCalendarView() {
  const now = new Date();
  calendarViewYear = now.getFullYear();
  calendarViewMonth = now.getMonth();
  calendarSelectedKey = '';
  closeCalendarJumpModal({ restoreFocus: false });
  openImmersionView('calendar');
}

function closeImmersionView({ immediate = false } = {}) {
  if (!clockViewOpen && !calendarViewOpen) return;
  // 关闭过渡已在进行时忽略重复触发（例如连按多次 Esc），避免生成多个关闭回调互相覆盖
  if (immersionClosing && !immediate) return;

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
  // 底部快捷键说明随语言同步
  setEscHints(escArmed);
}

function toggleCalendarLanguage() {
  setCalendarLanguage(calendarLang === 'zh' ? 'en' : 'zh');
}

/** 切换月份：delta 为 -1 上个月 / +1 下个月（跨年自动处理）。 */
function shiftCalendarMonth(delta) {
  if (!calendarViewOpen) return;
  const target = new Date(calendarViewYear, calendarViewMonth + delta, 1);
  calendarViewYear = target.getFullYear();
  calendarViewMonth = target.getMonth();
  calendarSelectedKey = '';
  renderCalendarView();
}

/** 快速回到今天（当前真实年月）；仅在非当前月份时由右下角「今天」按钮触发。 */
function goToCalendarToday() {
  if (!calendarViewOpen) return;
  const now = new Date();
  calendarViewYear = now.getFullYear();
  calendarViewMonth = now.getMonth();
  calendarSelectedKey = '';
  renderCalendarView();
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
  calendarViewYear = date.getFullYear();
  calendarViewMonth = date.getMonth();
  calendarSelectedKey = calendarDateKey(date.getFullYear(), date.getMonth(), date.getDate());
  closeCalendarJumpModal();
  renderCalendarView();
}

function renderCalendarView() {
  if (!els.calendarGrid) return;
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
    const weekday = date.getDay();
    const info = getCalendarInfo(date);
    const isToday = isCurrentMonth && day === today;
    const isSelected = calendarSelectedKey === calendarDateKey(year, monthIndex, day);
    const classes = ['cal-cell'];
    if (weekday === 0 || weekday === 6) classes.push('is-weekend');
    if (isToday) classes.push('is-today');
    if (isSelected) classes.push('is-selected');
    const cell = makeEl('div', classes.join(' '));
    cell.setAttribute('role', 'gridcell');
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
    const aria = isEn
      ? `${CAL_MONTHS_FULL_EN[monthIndex]} ${day}, ${year} ${CAL_WEEKDAYS_FULL_EN[weekday]}${lunarFull ? `, ${lunarFull}` : ''}${
          festivals.length ? `, ${festivals.join(', ')}` : ''
        }${isToday ? ', today' : ''}${isSelected ? ', selected' : ''}`
      : `${year}年${monthIndex + 1}月${day}日 星期${weekdayNames[weekday]}${lunarFull ? ` ${lunarFull}` : ''}${
          festivals.length ? ` ${festivals.join('、')}` : ''
        }${isToday ? ' 今天' : ''}${isSelected ? ' 已选中' : ''}`;
    cell.setAttribute('aria-label', aria);
    cell.title = aria;
    const solar = makeEl('span', 'cal-solar', String(day));
    const lunarEl = makeEl('span', `cal-lunar${info.isFestival ? ' is-festival' : ''}`, lunarLabel);
    cell.append(solar, lunarEl);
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
  syncCalendarJumpLang();
}

function bindImmersionEvents() {
  buildAnalogTicks();
  buildCalendarRings();
  applyClockPrefs({ force: true });
  if (els.clockTime) els.clockTime.addEventListener('click', openClockView);
  if (els.clockDate) els.clockDate.addEventListener('click', openCalendarView);
  if (els.calendarTodayBtn) els.calendarTodayBtn.addEventListener('click', goToCalendarToday);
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
  ui = await loadUi();
  navStore = await loadNavStore();
  rebuildNavCategories();
  if (
    ui.security &&
    ui.security.enabled &&
    navCategories.length &&
    navCategories[0].viewMode === 'password' &&
    navCategories[0].enabled
  ) {
    const fallbackIndex = navCategories.findIndex((category) => category.viewMode !== 'password');
    currentCategory = fallbackIndex >= 0 ? fallbackIndex : 0;
  }
  buildCategoryTabs();
  buildPager();
  buildEngineMenu();
  applyUiState({ animateWallpaper: false });
  updateAdminLockUi();
  renderHomeDisplayControls();
  applyHomeDisplayPrefs();
  initTimerUi();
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
  bindBackupEvents();
  bindAppearanceEvents();
  bindSiteToolsEvents();
  bindCategoryAdminEvents();
  bindUpdateEvents();
  bindImmersionEvents();
  bindTimerEvents();
  document.addEventListener('keydown', onGlobalKeydown);

  // 初始渲染：默认展示第一个分类“常用导航”
  renderGrid(false);
  if (
    navCategories.length &&
    navCategories[currentCategory] &&
    navCategories[currentCategory].viewMode === 'password' &&
    ui.security &&
    ui.security.enabled &&
    !catUnlockedIds.has(navCategories[currentCategory].id)
  ) {
    openCategoryUnlock(currentCategory, navCategories[currentCategory]);
  }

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
}

init().catch((error) => {
  // 即使初始化异常，也让页面可见，便于排查。
  els.body.classList.remove('is-loading');
  console.error('[iNewTab] init failed:', error);
});
