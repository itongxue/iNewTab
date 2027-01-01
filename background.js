/**
 * iNewTab · 后台服务
 * 负责：本地书签定时快照、备份导出/恢复、新标签页快捷入口。
 * 所有书签数据只保存到 chrome.storage.local，不会发送到任何服务器。
 */

const ALARM_NAME = 'infinity-bookmark-autosave';
const STORE = {
  BACKUPS: 'bookmarkBackups',
  SETTINGS: 'backupSettings',
  META: 'backupMeta',
  DIRTY: 'backupDirty',
  GENERAL: 'generalSettings',
};
const DEFAULT_GENERAL = { openOnStartup: true };
const NEWTAB_URL = chrome.runtime.getURL('newtab.html');
const STARTUP_PROBE_DELAY_MS = 1600;
const ALLOWED_INTERVALS = [5, 15, 30, 60, 180, 720, 1440];
const DEFAULT_INTERVAL = 30;
const MAX_BACKUPS = 12;
const EXPORT_FORMAT = 'infinity-newtab-bookmarks';
const EXPORT_VERSION = 1;
let APP_VERSION = '1.10.20';
try {
  APP_VERSION = chrome.runtime.getManifest().version || APP_VERSION;
} catch (_) {
  /* 使用兜底版本号 */
}
const GENERATOR = `iNewTab ${APP_VERSION}`;
const MAX_IMPORT_ITEMS = 30000;
/* 日历提醒：每分钟检查一次到期事件并发出系统通知 */
const REMINDER_ALARM_NAME = 'inewtab-reminder-check';
const REMINDER_STORAGE_KEY = 'calendarReminders';
const REMINDER_FIRED_KEY = 'calendarReminderFired';
const REMINDER_DUE_WINDOW_MS = 120000;
/* ------------------------------ 工具函数 ------------------------------ */

let taskQueue = Promise.resolve();

/** 串行执行书签快照相关任务，避免“定时保存”和“立即保存”互相覆盖。 */
function enqueue(task) {
  const run = taskQueue.then(task, task);
  taskQueue = run.catch(() => {});
  return run;
}

function pad2(value) {
  return String(value).padStart(2, '0');
}

function makeId() {
  const random = Math.random().toString(36).slice(2, 8);
  return `bk_${Date.now().toString(36)}_${random}`;
}

function formatFileStamp(date) {
  return [
    date.getFullYear(),
    pad2(date.getMonth() + 1),
    pad2(date.getDate()),
  ].join('') + '-' + [pad2(date.getHours()), pad2(date.getMinutes()), pad2(date.getSeconds())].join('');
}

function formatRestoreStamp(date) {
  return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())} ${pad2(date.getHours())}:${pad2(date.getMinutes())}:${pad2(date.getSeconds())}`;
}

function errorText(error) {
  if (!error) return '未知错误';
  return String(error.message || error);
}

function normalizeSettings(raw) {
  const interval = Number(raw && raw.intervalMinutes);
  return { intervalMinutes: ALLOWED_INTERVALS.includes(interval) ? interval : DEFAULT_INTERVAL };
}

function normalizeGeneral(raw) {
  return { openOnStartup: raw && typeof raw.openOnStartup === 'boolean' ? raw.openOnStartup : DEFAULT_GENERAL.openOnStartup };
}

function cleanTitle(value, fallback = '') {
  if (typeof value !== 'string') return fallback;
  // 去掉控制字符并限制长度，避免异常备份文件制造过长的书签名称。
  const cleaned = value.replace(/[\u0000-\u001f\u007f]/g, ' ').trim().slice(0, 300);
  return cleaned || fallback;
}

function isRestorableUrl(value) {
  if (typeof value !== 'string' || !value || value.length > 8192) return false;
  return /^(https?|ftp|file|javascript):/i.test(value.trim());
}

/** FNV-1a 32 位哈希，用于判断相邻两次自动备份内容是否发生变化。 */
function contentHash(text) {
  let hash = 0x811c9dc5;
  for (let i = 0; i < text.length; i += 1) {
    hash ^= text.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return `${(hash >>> 0).toString(16).padStart(8, '0')}:${text.length}`;
}

function byteLength(text) {
  return new TextEncoder().encode(text).length;
}

/* --------------------------- 书签采集与快照 --------------------------- */

/** 把 Chrome 书签树拍平成可移植、可恢复的文件夹 + 书签列表（保持原有顺序）。 */
async function collectBookmarkTree() {
  const roots = await chrome.bookmarks.getTree();
  const root = roots[0];
  const folders = [];
  const bookmarks = [];

  function walk(folder, trail) {
    const children = Array.isArray(folder.children) ? folder.children : [];
    children.forEach((child, index) => {
      if (child.url) {
        if (!isRestorableUrl(child.url)) return;
        bookmarks.push({
          id: String(child.id),
          parentId: String(folder.id),
          index,
          title: cleanTitle(child.title, child.url),
          url: child.url,
          dateAdded: child.dateAdded || null,
          path: trail,
        });
        return;
      }
      const title = cleanTitle(child.title, '未命名文件夹');
      const nextTrail = [...trail, title];
      folders.push({
        id: String(child.id),
        parentId: String(folder.id),
        index,
        title,
        dateAdded: child.dateAdded || null,
        path: nextTrail,
      });
      walk(child, nextTrail);
    });
  }

  walk(root, []);
  return { folders, bookmarks };
}

function statsFor(data, serialized) {
  return {
    bookmarks: data.bookmarks.length,
    folders: data.folders.length,
    urlCount: data.bookmarks.length,
    sizeBytes: serialized ? byteLength(serialized) : byteLength(JSON.stringify(data)),
  };
}

function normalizeBackups(raw) {
  if (!Array.isArray(raw)) return [];
  return raw
    .filter((item) => item && typeof item === 'object' && item.id && item.data)
    .filter((item) => Array.isArray(item.data.folders) && Array.isArray(item.data.bookmarks))
    .map((item) => ({
      id: String(item.id),
      createdAt: Number(item.createdAt) || 0,
      trigger: ['auto', 'manual', 'install', 'import', 'startup'].includes(item.trigger) ? item.trigger : 'auto',
      hash: typeof item.hash === 'string' ? item.hash : '',
      stats: {
        bookmarks: Number(item.stats && item.stats.bookmarks) || item.data.bookmarks.length,
        folders: Number(item.stats && item.stats.folders) || item.data.folders.length,
        sizeBytes: Number(item.stats && item.stats.sizeBytes) || byteLength(JSON.stringify(item.data)),
      },
      data: item.data,
    }))
    .sort((a, b) => b.createdAt - a.createdAt);
}

async function readState() {
  const [store, alarm] = await Promise.all([
    chrome.storage.local.get([STORE.BACKUPS, STORE.SETTINGS, STORE.META, STORE.DIRTY, STORE.GENERAL]),
    chrome.alarms.get(ALARM_NAME),
  ]);
  const backups = normalizeBackups(store[STORE.BACKUPS]);
  const settings = normalizeSettings(store[STORE.SETTINGS]);
  const general = normalizeGeneral(store[STORE.GENERAL]);
  const rawMeta = store[STORE.META] && typeof store[STORE.META] === 'object' ? store[STORE.META] : {};
  const latest = backups[0];
  const meta = {
    lastCheckedAt: rawMeta.lastCheckedAt || null,
    lastSavedAt: backups.length ? rawMeta.lastSavedAt || latest.createdAt : null,
    lastChangedAt: rawMeta.lastChangedAt || (backups.length ? latest.createdAt : null),
    lastTrigger: rawMeta.lastTrigger || (latest ? latest.trigger : null),
    lastStats: backups.length ? (rawMeta.lastStats || latest.stats) : null,
    lastError: rawMeta.lastError || null,
  };

  return {
    ok: true,
    version: APP_VERSION,
    meta,
    settings,
    general,
    nextSaveAt: alarm && alarm.scheduledTime ? alarm.scheduledTime : null,
    dirtyAt: store[STORE.DIRTY] && store[STORE.DIRTY].at ? Number(store[STORE.DIRTY].at) : null,
    serverNow: Date.now(),
    history: backups.map((item) => ({
      id: item.id,
      createdAt: item.createdAt,
      trigger: item.trigger,
      stats: item.stats,
    })),
    limits: {
      maxBackups: MAX_BACKUPS,
      allowedIntervals: ALLOWED_INTERVALS,
      defaultInterval: DEFAULT_INTERVAL,
    },
  };
}

async function ensureAlarm(restart = false) {
  const store = await chrome.storage.local.get([STORE.SETTINGS]);
  const settings = normalizeSettings(store[STORE.SETTINGS]);
  const existing = await chrome.alarms.get(ALARM_NAME);
  if (restart || !existing || existing.periodInMinutes !== settings.intervalMinutes) {
    await chrome.alarms.clear(ALARM_NAME);
    await chrome.alarms.create(ALARM_NAME, {
      delayInMinutes: settings.intervalMinutes,
      periodInMinutes: settings.intervalMinutes,
    });
  }
  return chrome.alarms.get(ALARM_NAME);
}

/* ------------------------------ 日历提醒 ------------------------------ */

function reminderDateKey(date) {
  return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}`;
}

function parseReminderDateKey(raw) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(typeof raw === 'string' ? raw.trim() : '');
  if (!match) return null;
  const year = Number(match[1]);
  const monthIndex = Number(match[2]) - 1;
  const day = Number(match[3]);
  const date = new Date(year, monthIndex, day);
  if (year < 1900 || year > 2100 || date.getFullYear() !== year || date.getMonth() !== monthIndex || date.getDate() !== day) return null;
  return date;
}

function normalizeReminderClock(raw) {
  const match = /^(\d{1,2}):(\d{2})$/.exec(typeof raw === 'string' ? raw.trim() : '');
  if (!match) return '';
  const hour = Number(match[1]);
  const minute = Number(match[2]);
  if (hour < 0 || hour > 23 || minute < 0 || minute > 59) return '';
  return `${pad2(hour)}:${pad2(minute)}`;
}

/** 与页面一致的重复规则判定：none / daily / monthly / yearly / custom（天 / 周 / 月 / 年）。 */
function reminderOccursOnDate(reminder, date) {
  const start = parseReminderDateKey(reminder && reminder.date);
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
  const repeat = ['none', 'daily', 'monthly', 'yearly', 'custom'].includes(reminder.repeat) ? reminder.repeat : 'none';
  switch (repeat) {
    case 'daily':
      return true;
    case 'monthly':
      return d === clampedDay;
    case 'yearly':
      return monthDiff >= 0 && monthDiff % 12 === 0 && m === sm && d === clampedDay;
    case 'custom': {
      const everyRaw = Math.round(Number(reminder.customEvery));
      const every = Number.isFinite(everyRaw) ? Math.min(365, Math.max(1, everyRaw)) : 1;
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

function collectDueReminders(list, now = new Date()) {
  const due = [];
  const dateKey = reminderDateKey(now);
  const nowMs = now.getTime();
  (Array.isArray(list) ? list : []).forEach((reminder) => {
    if (!reminder || typeof reminder !== 'object' || reminder.alarm === false) return;
    if (typeof reminder.title !== 'string' || !reminder.title.trim()) return;
    const time = normalizeReminderClock(reminder.time);
    if (!time || !reminderOccursOnDate(reminder, now)) return;
    const [hour, minute] = time.split(':').map(Number);
    const occurrenceMs = new Date(now.getFullYear(), now.getMonth(), now.getDate(), hour, minute, 0, 0).getTime();
    const diff = nowMs - occurrenceMs;
    if (diff < 0 || diff > REMINDER_DUE_WINDOW_MS) return;
    const key = `${dateKey}T${time}`;
    if (reminder.lastNotifiedKey === key) return;
    due.push({ reminder, key, occurrenceMs });
  });
  return due;
}

function showReminderNotification(fired) {
  if (!fired || typeof fired !== 'object' || typeof fired.title !== 'string' || !fired.title.trim()) return;
  if (!chrome.notifications || typeof chrome.notifications.create !== 'function') return;
  const title = fired.title.trim().slice(0, 60);
  const time = normalizeReminderClock(fired.time);
  const dateKey = typeof fired.dateKey === 'string' ? fired.dateKey : '';
  const notificationId = `inewtab-reminder-${Number(fired.firedAt) || Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
  const options = {
    type: 'basic',
    iconUrl: chrome.runtime.getURL('assets/icons/logo128.png'),
    title: `日历提醒：${title}`,
    message: time ? `${dateKey} ${time}`.trim() : (dateKey || '到点提醒'),
    priority: 2,
  };
  try {
    chrome.notifications.create(notificationId, options, () => {
      // 部分系统禁用通知时读取 lastError，避免未检查错误提示
      void chrome.runtime.lastError;
    });
  } catch (_) {
    /* 不支持通知的环境静默跳过 */
  }
}

let reminderScanRunning = false;

/** 后台每分钟扫描到期提醒：写入 lastNotifiedKey 防重复，并发出系统通知。 */
async function scanDueReminders() {
  if (reminderScanRunning) return;
  reminderScanRunning = true;
  try {
    const first = await chrome.storage.local.get(REMINDER_STORAGE_KEY);
    const initial = Array.isArray(first[REMINDER_STORAGE_KEY]) ? first[REMINDER_STORAGE_KEY] : [];
    if (!initial.length || !collectDueReminders(initial, new Date()).length) return;
    // 触发前重新读取一次，避免覆盖页面刚刚保存的提醒编辑
    const latestStore = await chrome.storage.local.get(REMINDER_STORAGE_KEY);
    const latest = Array.isArray(latestStore[REMINDER_STORAGE_KEY]) ? latestStore[REMINDER_STORAGE_KEY] : [];
    const due = collectDueReminders(latest, new Date());
    if (!due.length) return;
    const base = Date.now();
    const firedList = [];
    due.forEach((entry, index) => {
      const target = latest.find((item) => item && item.id === entry.reminder.id);
      if (!target) return;
      target.lastNotifiedKey = entry.key;
      firedList.push({
        id: String(target.id || ''),
        title: String(target.title || ''),
        dateKey: entry.key.slice(0, 10),
        time: String(target.time || ''),
        occurrenceKey: entry.key,
        firedAt: base + index,
      });
    });
    if (!firedList.length) return;
    await chrome.storage.local.set({
      [REMINDER_STORAGE_KEY]: latest,
      [REMINDER_FIRED_KEY]: firedList[firedList.length - 1],
    });
    firedList.forEach((fired) => showReminderNotification(fired));
  } catch (_) {
    /* 忽略扫描异常 */
  } finally {
    reminderScanRunning = false;
  }
}

async function ensureReminderAlarm() {
  try {
    const existing = await chrome.alarms.get(REMINDER_ALARM_NAME);
    if (existing && existing.periodInMinutes === 1) return;
    await chrome.alarms.clear(REMINDER_ALARM_NAME);
    await chrome.alarms.create(REMINDER_ALARM_NAME, { delayInMinutes: 1, periodInMinutes: 1 });
  } catch (_) {
    /* 忽略创建失败 */
  }
}

async function recordFailure(error) {
  try {
    const store = await chrome.storage.local.get([STORE.META]);
    const meta = store[STORE.META] && typeof store[STORE.META] === 'object' ? store[STORE.META] : {};
    meta.lastError = errorText(error);
    await chrome.storage.local.set({ [STORE.META]: meta });
  } catch (_) {
    /* 忽略记录错误时的异常 */
  }
}

/**
 * 采集并保存一份快照。
 * @param {'auto'|'manual'|'install'|'startup'} trigger
 */
async function saveBookmarksInternal(trigger) {
  const capturedAt = Date.now();
  const data = await collectBookmarkTree();
  const serialized = JSON.stringify(data);
  const hash = contentHash(serialized);
  const stats = statsFor(data, serialized);

  const store = await chrome.storage.local.get([STORE.BACKUPS, STORE.META]);
  let backups = normalizeBackups(store[STORE.BACKUPS]);
  const previous = backups[0];

  // 自动备份在内容未变化时不重复占空间，只刷新“上次检查/保存”时间。
  const shouldCreate = trigger === 'manual' || !previous || previous.hash !== hash;
  if (shouldCreate) {
    backups.unshift({
      id: makeId(),
      createdAt: capturedAt,
      trigger,
      hash,
      stats,
      data,
    });
    backups = backups.slice(0, MAX_BACKUPS);
  }

  const oldMeta = store[STORE.META] && typeof store[STORE.META] === 'object' ? store[STORE.META] : {};
  const meta = {
    lastCheckedAt: capturedAt,
    lastSavedAt: capturedAt,
    lastChangedAt: shouldCreate ? capturedAt : (oldMeta.lastChangedAt || previous.createdAt),
    lastTrigger: trigger,
    lastStats: stats,
    lastError: null,
  };

  if (dirtyTimer) {
    clearTimeout(dirtyTimer);
    dirtyTimer = null;
  }

  await chrome.storage.local.set({
    [STORE.BACKUPS]: backups,
    [STORE.META]: meta,
    [STORE.DIRTY]: null,
  });

  // 如果采集期间又有新的书签变动事件，事件监听会重新写入 dirty 标记，留待下一轮收录。
  return { created: shouldCreate, backupId: backups[0] ? backups[0].id : null, stats, capturedAt };
}

async function runSave(trigger) {
  try {
    return await saveBookmarksInternal(trigger);
  } catch (error) {
    await recordFailure(error);
    throw error;
  }
}

/* ----------------------------- 导出与恢复 ----------------------------- */

function exportFileName(date = new Date(), ext = 'json') {
  return `inewtab-bookmarks-${formatFileStamp(date)}.${ext === 'html' ? 'html' : 'json'}`;
}

function buildExportDocument(record) {
  return {
    format: EXPORT_FORMAT,
    version: EXPORT_VERSION,
    exportedAt: new Date().toISOString(),
    generator: GENERATOR,
    stats: record.stats,
    data: record.data,
  };
}

function escapeHtml(value) {
  return String(value == null ? '' : value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function addDateAttr(value) {
  const ms = Number(value) || 0;
  return ms > 0 ? ` ADD_DATE="${Math.floor(ms / 1000)}"` : '';
}

/**
 * 将快照数据渲染为 Netscape Bookmark HTML（Chrome / Edge / Firefox 通用书签格式）。
 * 采用规范的嵌套 <DL><DT><H3>…</H3> 结构，可被浏览器书签管理器直接导入。
 */
function buildNetscapeHtml(data) {
  const pathKey = (parts) => parts.join('\u0001');
  const rootNode = { type: 'folder', title: '', dateAdded: null, children: [], _order: 0 };
  const byPath = new Map([['', rootNode]]);
  let orderSeq = 0;
  const nextOrder = (item) => {
    const index = Number(item && item.index);
    if (item && item.index !== undefined && item.index !== null && Number.isFinite(index)) return index;
    orderSeq += 1;
    return 1000000 + orderSeq;
  };
  const ensureNode = (path) => {
    const labels = (path || []).map((part) => cleanTitle(String(part), '未命名文件夹'));
    let parent = rootNode;
    let trail = [];
    for (const label of labels) {
      trail = [...trail, label];
      const key = pathKey(trail);
      let node = byPath.get(key);
      if (!node) {
        node = { type: 'folder', title: label, dateAdded: null, children: [], _order: 1000000 + (++orderSeq) };
        byPath.set(key, node);
        parent.children.push(node);
      }
      parent = node;
    }
    return { node: parent };
  };

  (Array.isArray(data.folders) ? data.folders : []).forEach((folder) => {
    if (!folder || typeof folder !== 'object') return;
    const title = cleanTitle(folder.title, '未命名文件夹');
    const rawPath = Array.isArray(folder.path) && folder.path.length ? folder.path : [title];
    const labels = rawPath.map((part) => cleanTitle(String(part), '未命名文件夹'));
    if (labels[labels.length - 1] !== title) labels[labels.length - 1] = title;
    const key = pathKey(labels);
    if (byPath.has(key)) return;
    const parentLabels = labels.slice(0, -1);
    const parent = ensureNode(parentLabels).node;
    const node = { type: 'folder', title, dateAdded: Number(folder.dateAdded) || null, children: [], _order: nextOrder(folder) };
    byPath.set(key, node);
    parent.children.push(node);
  });

  (Array.isArray(data.bookmarks) ? data.bookmarks : []).forEach((bookmark) => {
    if (!bookmark || typeof bookmark !== 'object') return;
    const url = typeof bookmark.url === 'string' ? bookmark.url.trim() : '';
    if (!isRestorableUrl(url)) return;
    const parentPath = Array.isArray(bookmark.path) ? bookmark.path : [];
    const parent = ensureNode(parentPath).node;
    parent.children.push({
      type: 'bookmark',
      title: cleanTitle(bookmark.title, url),
      url,
      dateAdded: Number(bookmark.dateAdded) || null,
      _order: nextOrder(bookmark),
    });
  });

  const sortChildren = (node) => {
    node.children.sort((a, b) => (a._order - b._order));
    node.children.forEach((child) => {
      if (child.type === 'folder') sortChildren(child);
    });
  };
  sortChildren(rootNode);

  const renderChildren = (node, depth) => {
    const pad = '    '.repeat(depth);
    let out = '';
    node.children.forEach((child) => {
      if (child.type === 'folder') {
        out += `${pad}<DT><H3${addDateAttr(child.dateAdded)}>${escapeHtml(child.title)}</H3>\n`;
        out += `${pad}<DL><p>\n`;
        out += renderChildren(child, depth + 1);
        out += `${pad}</DL><p>\n`;
      } else {
        out += `${pad}<DT><A HREF="${escapeHtml(child.url)}"${addDateAttr(child.dateAdded)}>${escapeHtml(child.title)}</A>\n`;
      }
    });
    return out;
  };

  return (
    '<!DOCTYPE NETSCAPE-Bookmark-file-1>\n' +
    '<!-- This is an automatically generated file.\n' +
    '     It will be read and overwritten.\n' +
    '     DO NOT EDIT! -->\n' +
    '<META HTTP-EQUIV="Content-Type" CONTENT="text/html; charset=UTF-8">\n' +
    '<TITLE>Bookmarks</TITLE>\n' +
    '<H1>Bookmarks</H1>\n' +
    '<DL><p>\n' +
    renderChildren(rootNode, 1) +
    '</DL><p>\n'
  );
}

/** 校验并清洗导入数据；只接受本插件格式或结构相同的 JSON。 */
function normalizeImportPayload(payload, { allowJavascript = false } = {}) {
  if (!payload || typeof payload !== 'object') throw new Error('备份文件内容不是有效的 JSON 对象');
  if (payload.format && payload.format !== EXPORT_FORMAT) throw new Error('这不是 iNewTab 的书签备份文件');
  if (payload.version && Number(payload.version) > EXPORT_VERSION) throw new Error('备份文件版本过新，请升级扩展后再导入');
  const data = payload.data && typeof payload.data === 'object' ? payload.data : payload;
  if (!Array.isArray(data.folders) || !Array.isArray(data.bookmarks)) throw new Error('备份文件缺少 folders 或 bookmarks 数据');
  if (data.folders.length + data.bookmarks.length > MAX_IMPORT_ITEMS) throw new Error('备份数据量过大，已拒绝导入');

  const folders = data.folders
    .filter((folder) => folder && typeof folder === 'object' && folder.id !== undefined)
    .map((folder) => ({
      id: String(folder.id),
      parentId: folder.parentId === undefined || folder.parentId === null ? '' : String(folder.parentId),
      title: cleanTitle(folder.title, '未命名文件夹'),
      dateAdded: Number(folder.dateAdded) || null,
      path: Array.isArray(folder.path) ? folder.path.map((part) => cleanTitle(String(part))).filter(Boolean) : [],
      index: Number.isFinite(Number(folder.index)) && folder.index !== null && folder.index !== undefined ? Number(folder.index) : null,
    }));

  // 外部导入的文件不还原 javascript: 书签，避免可疑的“伪书签脚本”被带入；恢复本机自己的快照时保留。
  const bookmarks = data.bookmarks
    .filter((bookmark) => bookmark && typeof bookmark === 'object' && isRestorableUrl(bookmark.url))
    .filter((bookmark) => allowJavascript || !/^\s*javascript:/i.test(bookmark.url))
    .map((bookmark) => ({
      id: bookmark.id === undefined ? '' : String(bookmark.id),
      parentId: bookmark.parentId === undefined || bookmark.parentId === null ? '' : String(bookmark.parentId),
      title: cleanTitle(bookmark.title, bookmark.url),
      url: bookmark.url.trim(),
      dateAdded: Number(bookmark.dateAdded) || null,
      path: Array.isArray(bookmark.path) ? bookmark.path.map((part) => cleanTitle(String(part))).filter(Boolean) : [],
      index: Number.isFinite(Number(bookmark.index)) && bookmark.index !== null && bookmark.index !== undefined ? Number(bookmark.index) : null,
    }));

  return { folders, bookmarks };
}

/**
 * 把扁平的 folders/bookmarks 列表还原成树（保留文件夹嵌套顺序）。
 * 优先按 parentId 建树，parentId 缺失或失效时回退到 path 匹配。
 */
function buildImportForest(clean) {
  const pathKey = (parts) => parts.join('\u0001');
  const entries = [];
  const byId = new Map();
  const byPath = new Map();

  clean.folders.forEach((folder, seq) => {
    const labels = folder.path.length ? folder.path : [folder.title];
    const node = {
      type: 'folder',
      title: folder.title,
      dateAdded: folder.dateAdded,
      children: [],
      order: folder.index === null ? 1000000 + seq : folder.index,
    };
    const entry = { folder, node, labels, parent: null, seq };
    entries.push(entry);
    if (!byId.has(folder.id)) byId.set(folder.id, entry);
    const key = pathKey(labels);
    if (!byPath.has(key)) byPath.set(key, entry);
  });

  entries.forEach((entry) => {
    let parent = entry.folder.parentId ? byId.get(entry.folder.parentId) : null;
    if (!parent && entry.labels.length > 1) {
      parent = byPath.get(pathKey(entry.labels.slice(0, -1))) || null;
    }
    if (parent === entry) parent = null;
    // 防止循环引用导致挂载死循环
    if (parent) {
      let cursor = parent;
      let guard = 0;
      while (cursor) {
        if (cursor === entry || guard > entries.length + 1) {
          parent = null;
          break;
        }
        cursor = cursor.parent;
        guard += 1;
      }
    }
    entry.parent = parent;
  });

  const forest = [];
  entries.forEach((entry) => {
    const parentNode = entry.parent ? entry.parent.node : null;
    if (parentNode) parentNode.children.push(entry.node);
    else forest.push(entry.node);
  });

  clean.bookmarks.forEach((bookmark, seq) => {
    const node = {
      type: 'bookmark',
      title: bookmark.title,
      url: bookmark.url,
      dateAdded: bookmark.dateAdded,
      order: bookmark.index === null ? 1000000 + seq : bookmark.index,
    };
    let parent = bookmark.parentId ? byId.get(bookmark.parentId) : null;
    if (!parent && bookmark.path.length) parent = byPath.get(pathKey(bookmark.path)) || null;
    if (parent) parent.node.children.push(node);
    else forest.push(node);
  });

  const sortNode = (node) => {
    if (!node.children || !node.children.length) return;
    node.children.sort((a, b) => a.order - b.order);
    node.children.forEach((child) => {
      if (child.type === 'folder') sortNode(child);
    });
  };
  forest.forEach((node) => {
    if (node.type === 'folder') sortNode(node);
  });
  return forest;
}

function findPermanentRoots(tree) {
  const root = Array.isArray(tree) && tree[0] ? tree[0] : {};
  const children = Array.isArray(root.children) ? root.children : [];
  const bar =
    children.find((node) => node.id === '1' || /书签栏|bookmarks\s*(bar|toolbar)|书签工具栏|favorites\s*bar/i.test(node.title || '')) ||
    children[0] ||
    null;
  const other =
    children.find((node) => node.id === '2' || /其他书签|other\s*bookmarks/i.test(node.title || '')) ||
    children.find((node) => node !== bar) ||
    bar;
  const mobile = children.find((node) => node.id === '3' || /移动设备书签|mobile\s*bookmarks/i.test(node.title || '')) || null;
  return { bar, other, mobile, roots: children };
}

function isBarFolderTitle(title) {
  return /^(书签栏|书签工具栏|bookmarks\s*bar|bookmarks\s*toolbar|favorites\s*bar)$/i.test(String(title || '').trim());
}
function isOtherFolderTitle(title) {
  return /^(其他书签|other\s*bookmarks)$/i.test(String(title || '').trim());
}
function isMobileFolderTitle(title) {
  return /^(移动设备书签|mobile\s*bookmarks)$/i.test(String(title || '').trim());
}

function countChromeBookmarkNode(node) {
  if (!node) return { bookmarks: 0, folders: 0 };
  if (node.url) return { bookmarks: 1, folders: 0 };
  const counts = { bookmarks: 0, folders: 1 };
  (node.children || []).forEach((child) => {
    const nested = countChromeBookmarkNode(child);
    counts.bookmarks += nested.bookmarks;
    counts.folders += nested.folders;
  });
  return counts;
}

/** 列出需要清空的书签节点：根文件夹（书签栏 / 其他书签 / 移动设备书签）本身保留，清空其下全部内容。 */
function listPurgeTargets(tree) {
  const root = Array.isArray(tree) && tree[0] ? tree[0] : null;
  const targets = [];
  if (!root) return targets;
  const children = Array.isArray(root.children) ? root.children : [];
  for (const child of children) {
    if (child.url) {
      // 极少数环境下可能直接挂在根节点下的书签
      targets.push(child);
      continue;
    }
    const nested = Array.isArray(child.children) ? child.children : [];
    nested.forEach((item) => targets.push(item));
  }
  return targets;
}

/** removeTree 失败时的回退：自底向上逐项删除（先删子项，再删文件夹本身）。 */
async function removeBookmarkNodeDeep(node) {
  if (!node || !node.id) return false;
  if (!node.url) {
    const children = Array.isArray(node.children) ? [...node.children] : [];
    for (const child of children) {
      const ok = await removeBookmarkNodeDeep(child);
      if (!ok) return false;
    }
  }
  try {
    await chrome.bookmarks.remove(String(node.id));
    return true;
  } catch (_) {
    return false;
  }
}

/**
 * 覆盖式导入：先清空浏览器现有全部书签（保留浏览器固定的根文件夹本身），
 * 再把新书签按“书签栏 / 其他书签 / 移动设备书签”对应写回。
 */
async function importOverwrite(payload) {
  const clean = normalizeImportPayload(payload);
  const forest = buildImportForest(clean);

  // 1) 彻底清空现有书签与文件夹（保留浏览器固定的根文件夹本身）
  const initialTree = await chrome.bookmarks.getTree();
  const initialRoots = findPermanentRoots(initialTree);
  if (!initialRoots.bar && !initialRoots.other) throw new Error('无法读取浏览器书签根目录');
  const removed = { bookmarks: 0, folders: 0 };
  listPurgeTargets(initialTree).forEach((node) => {
    const counts = countChromeBookmarkNode(node);
    removed.bookmarks += counts.bookmarks;
    removed.folders += counts.folders;
  });

  const runPurgePass = async () => {
    const currentTargets = listPurgeTargets(await chrome.bookmarks.getTree());
    for (const target of currentTargets) {
      try {
        await chrome.bookmarks.removeTree(target.id);
      } catch (_) {
        // removeTree 失败时回退为逐项删除，避免个别节点导致整批旧书签残留
        await removeBookmarkNodeDeep(target);
      }
    }
  };

  await runPurgePass();
  let remainingTargets = listPurgeTargets(await chrome.bookmarks.getTree());
  if (remainingTargets.length) {
    // 等待浏览器/同步处理完成后重试一次
    await new Promise((resolve) => setTimeout(resolve, 180));
    await runPurgePass();
    remainingTargets = listPurgeTargets(await chrome.bookmarks.getTree());
  }
  if (remainingTargets.length) {
    let leftBookmarks = 0;
    let leftFolders = 0;
    remainingTargets.forEach((node) => {
      const counts = countChromeBookmarkNode(node);
      leftBookmarks += counts.bookmarks;
      leftFolders += counts.folders;
    });
    const sample = remainingTargets
      .slice(0, 3)
      .map((node) => cleanTitle(node.title, node.url || String(node.id)))
      .join('、');
    throw new Error(
      `旧书签未能全部删除（仍残留 ${leftBookmarks} 个书签、${leftFolders} 个文件夹：${sample}${remainingTargets.length > 3 ? ' 等' : ''}），已中止导入以免新旧书签混杂。请检查浏览器同步或企业管理策略后重试`,
    );
  }

  // 重新获取根目录节点，等待删除生效后仍可写入
  const freshTree = await chrome.bookmarks.getTree();
  const freshRoots = findPermanentRoots(freshTree);
  const targetBar = freshRoots.bar || freshRoots.other;
  const targetOther = freshRoots.other || freshRoots.bar;
  const targetMobile = freshRoots.mobile || null;
  if (!targetBar || !targetOther) throw new Error('无法读取浏览器书签根目录');

  const created = { bookmarks: 0, folders: 0 };
  let skipped = 0;

  const createBookmarkNode = async (parentId, node) => {
    try {
      await chrome.bookmarks.create({ parentId, title: node.title || node.url, url: node.url });
      created.bookmarks += 1;
      return true;
    } catch (_) {
      skipped += 1;
      return false;
    }
  };

  const createFolderNode = async (parentId, node) => {
    let folderId;
    try {
      const folder = await chrome.bookmarks.create({ parentId, title: node.title || '未命名文件夹' });
      folderId = folder.id;
      created.folders += 1;
    } catch (_) {
      skipped += 1;
      return;
    }
    for (const child of node.children || []) {
      if (child.type === 'folder') await createFolderNode(folderId, child);
      else await createBookmarkNode(folderId, child);
    }
  };

  const createChild = async (parentId, node) => {
    if (node.type === 'folder') await createFolderNode(parentId, node);
    else await createBookmarkNode(parentId, node);
  };

  for (const node of forest) {
    if (node.type === 'bookmark') {
      await createBookmarkNode(targetBar.id, node);
      continue;
    }
    const title = node.title;
    if (isBarFolderTitle(title)) {
      for (const child of node.children || []) await createChild(targetBar.id, child);
    } else if (isMobileFolderTitle(title) && targetMobile) {
      for (const child of node.children || []) await createChild(targetMobile.id, child);
    } else if (isOtherFolderTitle(title)) {
      for (const child of node.children || []) await createChild(targetOther.id, child);
    } else {
      // 其它顶层文件夹与散落书签：文件夹放到“其他书签”下，保留原有层级
      await createFolderNode(targetOther.id, node);
    }
  }

  // 3) 校验导入结果：当前书签树中只应存在本次导入的书签与文件夹
  const finalTree = await chrome.bookmarks.getTree();
  const finalCounts = { bookmarks: 0, folders: 0 };
  listPurgeTargets(finalTree).forEach((node) => {
    const counts = countChromeBookmarkNode(node);
    finalCounts.bookmarks += counts.bookmarks;
    finalCounts.folders += counts.folders;
  });
  const verified = finalCounts.bookmarks === created.bookmarks && finalCounts.folders === created.folders;

  return {
    mode: 'overwrite',
    removed,
    created,
    skipped,
    verified,
    finalCounts,
    // 兼容旧字段
    createdFolders: created.folders,
    createdBookmarks: created.bookmarks,
  };
}

/**
 * 将快照恢复到“其他书签”下的新文件夹中。
 * 只新增内容，绝不修改或删除用户现有书签。
 */
async function restoreIntoNewFolder(data, options) {
  const clean = normalizeImportPayload({ data }, options);
  const tree = await chrome.bookmarks.getTree();
  const top = tree[0];
  const rootFolders = Array.isArray(top.children) ? top.children : [];
  const otherRoot =
    rootFolders.find((node) => /其他|other/i.test(node.title || '')) ||
    rootFolders[rootFolders.length - 1] ||
    top;

  const container = await chrome.bookmarks.create({
    parentId: otherRoot.id,
    title: `iNewTab 恢复 ${formatRestoreStamp(new Date())}`,
  });

  // 父文件夹必须先创建：按路径深度稳定排序（path 越短层级越浅）。
  const orderedFolders = clean.folders
    .map((folder, index) => ({ folder, index }))
    .sort((a, b) => (a.folder.path.length - b.folder.path.length) || (a.index - b.index))
    .map((entry) => entry.folder);
  const idMap = new Map();
  let createdFolders = 0;

  for (const folder of orderedFolders) {
    if (idMap.has(folder.id)) continue;
    const parentId = idMap.get(folder.parentId) || container.id;
    try {
      const created = await chrome.bookmarks.create({ parentId, title: folder.title });
      idMap.set(folder.id, created.id);
      createdFolders += 1;
    } catch (_) {
      /* 单个损坏的文件夹不阻断其余数据恢复 */
    }
  }

  let createdBookmarks = 0;
  let skipped = 0;
  for (const bookmark of clean.bookmarks) {
    const parentId = idMap.get(bookmark.parentId) || container.id;
    try {
      await chrome.bookmarks.create({ parentId, title: bookmark.title, url: bookmark.url });
      createdBookmarks += 1;
    } catch (_) {
      skipped += 1;
    }
  }

  return {
    folderName: container.title,
    createdFolders,
    createdBookmarks,
    skipped,
  };
}

/* ---------------------------- 消息处理入口 ---------------------------- */

async function handleMessage(message) {
  switch (message.type) {
    case 'GET_STATE':
      return readState();

    case 'SAVE_NOW': {
      const result = await enqueue(() => runSave('manual'));
      const state = await readState();
      return { ...state, result };
    }

    case 'SET_INTERVAL': {
      const interval = Number(message.intervalMinutes);
      if (!ALLOWED_INTERVALS.includes(interval)) throw new Error('不支持的备份周期');
      await chrome.storage.local.set({ [STORE.SETTINGS]: { intervalMinutes: interval } });
      await ensureAlarm(true);
      return readState();
    }

    case 'SET_STARTUP_OPEN': {
      const openOnStartup = Boolean(message.openOnStartup);
      await chrome.storage.local.set({ [STORE.GENERAL]: { openOnStartup } });
      return readState();
    }

    case 'REMINDER_FIRED': {
      const fired = message.fired && typeof message.fired === 'object' ? message.fired : null;
      if (fired) showReminderNotification(fired);
      return { ok: true };
    }

    case 'DELETE_BACKUP': {
      return enqueue(async () => {
        const store = await chrome.storage.local.get([STORE.BACKUPS, STORE.META]);
        const backups = normalizeBackups(store[STORE.BACKUPS]).filter((item) => item.id !== message.id);
        const updates = { [STORE.BACKUPS]: backups };
        if (!backups.length) {
          updates[STORE.META] = {};
          updates[STORE.DIRTY] = null;
        }
        await chrome.storage.local.set(updates);
        return readState();
      });
    }

    case 'EXPORT_BACKUP': {
      const store = await chrome.storage.local.get([STORE.BACKUPS]);
      const backups = normalizeBackups(store[STORE.BACKUPS]);
      const record = message.id ? backups.find((item) => item.id === message.id) : backups[0];
      if (!record) throw new Error('没有可导出的备份，请先保存一份');
      const format = message.format === 'json' ? 'json' : 'html';
      const date = new Date(record.createdAt || Date.now());
      if (format === 'json') {
        return {
          ok: true,
          format: 'json',
          filename: exportFileName(date, 'json'),
          mime: 'application/json;charset=utf-8',
          content: JSON.stringify(buildExportDocument(record), null, 2),
          payload: buildExportDocument(record),
        };
      }
      return {
        ok: true,
        format: 'html',
        filename: exportFileName(date, 'html'),
        mime: 'text/html;charset=utf-8',
        content: buildNetscapeHtml(record.data),
      };
    }

    case 'RESTORE_BACKUP': {
      return enqueue(async () => {
        const store = await chrome.storage.local.get([STORE.BACKUPS]);
        const backup = normalizeBackups(store[STORE.BACKUPS]).find((item) => item.id === message.id);
        if (!backup) throw new Error('找不到要恢复的备份，可能已被删除');
        const restored = await restoreIntoNewFolder(backup.data, { allowJavascript: true });
        await runSave('manual');
        return { ...(await readState()), restored };
      });
    }

    case 'IMPORT_BACKUP': {
      return enqueue(async () => {
        const restored = await importOverwrite(message.payload);
        await runSave('manual');
        return { ...(await readState()), restored };
      });
    }

    default:
      throw new Error('未知操作');
  }
}

/* ------------------------------ 事件监听 ------------------------------ */

chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  if (!message || typeof message !== 'object' || typeof message.type !== 'string') return false;
  const known = ['GET_STATE', 'SAVE_NOW', 'SET_INTERVAL', 'SET_STARTUP_OPEN', 'DELETE_BACKUP', 'EXPORT_BACKUP', 'RESTORE_BACKUP', 'IMPORT_BACKUP', 'REMINDER_FIRED'];
  if (!known.includes(message.type)) return false;
  handleMessage(message)
    .then((result) => sendResponse(result))
    .catch((error) => {
      recordFailure(error).finally(() => {
        sendResponse({ ok: false, error: errorText(error) });
      });
    });
  return true;
});

chrome.alarms.onAlarm.addListener((alarm) => {
  if (alarm.name === REMINDER_ALARM_NAME) {
    scanDueReminders().catch(() => {});
    return;
  }
  if (alarm.name !== ALARM_NAME) return;
  enqueue(() => runSave('auto')).catch(() => {});
});

let dirtyTimer = null;
function markDirty() {
  if (dirtyTimer) clearTimeout(dirtyTimer);
  dirtyTimer = setTimeout(() => {
    dirtyTimer = null;
    chrome.storage.local.set({ [STORE.DIRTY]: { at: Date.now() } }).catch(() => {});
  }, 180);
}

[
  chrome.bookmarks.onCreated,
  chrome.bookmarks.onRemoved,
  chrome.bookmarks.onChanged,
  chrome.bookmarks.onMoved,
  chrome.bookmarks.onChildrenReordered,
  chrome.bookmarks.onImportEnded,
].forEach((event) => {
  if (event && typeof event.addListener === 'function') event.addListener(markDirty);
});

chrome.runtime.onInstalled.addListener((details) => {
  enqueue(async () => {
    const store = await chrome.storage.local.get([STORE.BACKUPS, STORE.SETTINGS]);
    if (!store[STORE.SETTINGS]) {
      await chrome.storage.local.set({ [STORE.SETTINGS]: { intervalMinutes: DEFAULT_INTERVAL } });
    }
    const backups = normalizeBackups(store[STORE.BACKUPS]);
    if (!backups.length) {
      await runSave(details.reason === 'install' ? 'install' : 'manual');
    } else if (details.reason === 'update') {
      // 升级后保留原有备份，不额外生成重复快照。
      await runSave('auto');
    }
    await ensureAlarm(false);
    await ensureReminderAlarm();
  }).catch(() => {});
});

function delay(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/**
 * 浏览器启动时打开 iNewTab 主页（可在设置中心关闭）。
 * Chrome 不允许把 chrome-extension:// 地址写进“主页”设置，因此采用：
 * 1) 启动时若尚无本扩展页面，则主动打开一个；
 * 2) 若 Chrome 已按“打开新标签页”启动并由扩展接管，则跳过，避免重复标签。
 * 通过 runtime.getContexts 检测已加载的扩展页面，不需要额外的 tabs 权限。
 */
async function openHomeTabOnStartup() {
  const store = await chrome.storage.local.get([STORE.GENERAL]);
  const general = normalizeGeneral(store[STORE.GENERAL]);
  if (!general.openOnStartup) return;

  await delay(STARTUP_PROBE_DELAY_MS);
  try {
    const contexts = await chrome.runtime.getContexts({ contextTypes: ['TAB'], documentUrls: [NEWTAB_URL] });
    if (contexts.length > 0) return;
    // 再等一小段时间，防止 Chrome 自己的启动标签页仍在加载。
    await delay(650);
    const recheck = await chrome.runtime.getContexts({ contextTypes: ['TAB'], documentUrls: [NEWTAB_URL] });
    if (recheck.length > 0) return;
    await chrome.tabs.create({ url: NEWTAB_URL, active: true });
  } catch (_) {
    /* 无法检测或创建时静默跳过，不影响书签备份 */
  }
}

chrome.runtime.onStartup.addListener(() => {
  ensureReminderAlarm().catch(() => {});
  enqueue(async () => {
    await ensureAlarm(false);
    const store = await chrome.storage.local.get([STORE.BACKUPS, STORE.DIRTY]);
    const backups = normalizeBackups(store[STORE.BACKUPS]);
    if (!backups.length || store[STORE.DIRTY]) {
      await runSave('auto');
    }
  }).catch(() => {});
  openHomeTabOnStartup().catch(() => {});
});

if (chrome.action && chrome.action.onClicked) {
  chrome.action.onClicked.addListener(() => {
    chrome.tabs.create({ url: chrome.runtime.getURL('newtab.html') });
  });
}

// 点击日历提醒的系统通知：打开新标签页并直接进入全屏日历
if (chrome.notifications && chrome.notifications.onClicked) {
  chrome.notifications.onClicked.addListener((notificationId) => {
    if (!notificationId || !notificationId.startsWith('inewtab-reminder-')) return;
    chrome.notifications.clear(notificationId, () => {
      void chrome.runtime.lastError;
    });
    try {
      const pending = chrome.tabs.create({ url: `${NEWTAB_URL}?open=calendar`, active: true });
      if (pending && typeof pending.catch === 'function') pending.catch(() => {});
    } catch (_) {
      /* 忽略打开失败 */
    }
  });
}

// Service Worker 唤醒时确保提醒定时器存在
ensureReminderAlarm().catch(() => {});
