/**
 * iNewTab · 新标签页焦点引导 + 地址栏空白恢复（经典同步脚本：直接放在 <head> 最前执行）
 *
 * 问题 1：Chrome 打开新标签页会先把键盘焦点放到浏览器地址栏（omnibox），页面首次加载直接调用
 *   focus() / autofocus 都会被忽略。做法：给地址补上 ?inewtab-focus=1 并用 location.replace 重载；
 *   这次由新标签页自身发起的导航提交前，Chromium 会把焦点从地址栏交给页面内容。
 * 问题 2：重载后的地址变成 chrome-extension://.../newtab.html?inewtab-focus=1，地址栏虽然不再聚焦，
 *   但会显示扩展地址。做法：带参数加载的中间文档不渲染界面，立即用 chrome.tabs.update 重新载入为
 *   chrome://newtab/（由新标签页覆盖机制加载，虚拟地址保持 chrome://newtab/，地址栏空白），
 *   这次浏览器发起的导航不会抢走页面焦点；最后一次加载凭 sessionStorage 标记跳过引导并正常渲染。
 *
 * 每个新标签页仅多两次极快的本地加载；任何一步不可用/失败时，页面仍按原有方式正常加载。
 */
(function () {
  var FOCUS_QUERY_KEY = 'inewtab-focus';
  var FOCUS_DONE_KEY = 'inewtab.focusBootDone';
  var FOCUS_DONE_NAME = 'inewtab-focus-boot-done';

  function readDone() {
    try {
      return window.sessionStorage.getItem(FOCUS_DONE_KEY) === '1';
    } catch (_) {
      return window.name === FOCUS_DONE_NAME;
    }
  }

  function writeDone() {
    try {
      window.sessionStorage.setItem(FOCUS_DONE_KEY, '1');
    } catch (_) {
      window.name = FOCUS_DONE_NAME;
    }
  }

  // 让当前标签页重新以 chrome://newtab/ 载入：既保留“新标签页”的虚拟地址（地址栏不显示内容），
  // 又不改变当前页面内容焦点；chrome.tabs 无需 tabs 权限即可用于当前页。
  function restoreBlankNewTabUrl() {
    try {
      if (!window.chrome || !chrome.tabs || typeof chrome.tabs.getCurrent !== 'function') return;
      chrome.tabs.getCurrent().then(function (tab) {
        if (!tab || typeof tab.id !== 'number') return;
        return chrome.tabs.update(tab.id, { url: 'chrome://newtab/' });
      }).catch(function () {});
    } catch (_) {
      /* 保持中间页可用 */
    }
  }

  try {
    var url = new URL(window.location.href);
    if (url.searchParams.get(FOCUS_QUERY_KEY) === '1') {
      // 中间页：标记引导已完成，清理查询参数；随即重新载入为新标签页条目（地址栏恢复空白）
      writeDone();
      url.searchParams.delete(FOCUS_QUERY_KEY);
      try {
        window.history.replaceState(null, '', `${url.pathname}${url.search}${url.hash}`);
      } catch (_) {}
      // 带 open=calendar（点击日历提醒通知）时保留当前地址，让页面读取参数后直接进入全屏日历
      if (url.searchParams.get('open') !== 'calendar') restoreBlankNewTabUrl();
      return;
    }
    if (readDone()) return;
    url.searchParams.set(FOCUS_QUERY_KEY, '1');
    window.location.replace(url.href);
  } catch (_) {
    /* 异常时不做处理，页面按默认方式加载 */
  }
})();
