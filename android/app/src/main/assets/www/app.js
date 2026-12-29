(function () {
  'use strict';

  var ICONS = {
    search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.2-3.2"/>',
    refresh: '<path d="M20 12a8 8 0 1 1-2.34-5.66"/><path d="M20 4v4h-4"/>',
    download: '<path d="M12 4v10"/><path d="m7 11 5 5 5-5"/><path d="M5 19h14"/>',
    check: '<path d="m5 12 5 5 9-10"/>',
    pause: '<rect x="7" y="5" width="3.5" height="14" rx="1" fill="currentColor" stroke="none"/><rect x="13.5" y="5" width="3.5" height="14" rx="1" fill="currentColor" stroke="none"/>',
    x: '<path d="M6 6l12 12M18 6 6 18"/>',
    back: '<path d="m14 6-6 6 6 6"/>',
    next: '<path d="m10 6 6 6-6 6"/>',
    more: '<circle cx="5" cy="12" r="1.4" fill="currentColor" stroke="none"/><circle cx="12" cy="12" r="1.4" fill="currentColor" stroke="none"/><circle cx="19" cy="12" r="1.4" fill="currentColor" stroke="none"/>',
    apps: '<rect x="4" y="4" width="7" height="7" rx="2"/><rect x="13" y="4" width="7" height="7" rx="2"/><rect x="4" y="13" width="7" height="7" rx="2"/><rect x="13" y="13" width="7" height="7" rx="2"/>',
    terminal: '<path d="m5 7 5 5-5 5"/><path d="M12 17h7"/>',
    settings: '<path d="M9.671 4.136a2.34 2.34 0 0 1 4.659 0 2.34 2.34 0 0 0 3.319 1.915 2.34 2.34 0 0 1 2.33 4.033 2.34 2.34 0 0 0 0 3.831 2.34 2.34 0 0 1-2.33 4.033 2.34 2.34 0 0 0-3.319 1.915 2.34 2.34 0 0 1-4.659 0 2.34 2.34 0 0 0-3.32-1.915 2.34 2.34 0 0 1-2.33-4.033 2.34 2.34 0 0 0 0-3.831A2.34 2.34 0 0 1 6.35 6.051a2.34 2.34 0 0 0 3.319-1.915"/><circle cx="12" cy="12" r="3"/>',
    folder: '<path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>',
    send: '<path d="M21 3 10 14"/><path d="M21 3 14 21l-4-7-7-4z"/>',
    code: '<path d="m8 8-4 4 4 4"/><path d="m16 8 4 4-4 4"/>',
    box: '<path d="m12 3 8 4.5v9L12 21l-8-4.5v-9z"/><path d="m4 7.5 8 4.5 8-4.5M12 12v9"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    star: '<path d="m12 3 2.7 5.6 6.1.9-4.4 4.3 1 6.1-5.4-2.9-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z"/>',
  history: '<path d="M4 12a8 8 0 1 0 2.3-5.6"/><path d="M4 5v4h4"/><path d="M12 8v4l3 2"/>',
  menu: '<path d="M4 7h16M4 12h16M4 17h16"/>',
  grip: '<circle cx="9" cy="6" r="1.2" fill="currentColor" stroke="none"/><circle cx="15" cy="6" r="1.2" fill="currentColor" stroke="none"/><circle cx="9" cy="12" r="1.2" fill="currentColor" stroke="none"/><circle cx="15" cy="12" r="1.2" fill="currentColor" stroke="none"/><circle cx="9" cy="18" r="1.2" fill="currentColor" stroke="none"/><circle cx="15" cy="18" r="1.2" fill="currentColor" stroke="none"/>',
    play: '<path d="M8 5.5v13l11-6.5z"/>',
    trash: '<path d="M4 7h16M10 7V5h4v2M6 7l1 12h10l1-12"/>',
    pin: '<path d="M9 4h6l-1 6 3 3H7l3-3z"/><path d="M12 13v7"/>',
    globe: '<circle cx="12" cy="12" r="8"/><path d="M4 12h16M12 4a12 12 0 0 1 0 16M12 4a12 12 0 0 0 0 16"/>',
    info: '<circle cx="12" cy="12" r="8"/><path d="M12 11v5M12 8h.01"/>',
    external: '<path d="M14 5h5v5"/><path d="M19 5l-8 8"/><path d="M11 6H6a2 2 0 0 0-2 2v10a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-5"/>',
    rocket: '<path d="M12 3c3 1.5 5 4.5 5 8l2 3-3-1c-.7 1.3-1.7 2.4-4 3-2.3-.6-3.3-1.7-4-3l-3 1 2-3c0-3.5 2-6.5 5-8z"/><circle cx="12" cy="10" r="1.5"/>'
  };

  function ic(name, size) {
    var s = size || 18;
    return '<svg width="' + s + '" height="' + s + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + (ICONS[name] || ICONS.box) + '</svg>';
  }

  function esc(value) {
    return String(value == null ? '' : value).replace(/[&<>"']/g, function (ch) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch];
    });
  }

  function fmtSize(n) {
    n = Number(n || 0);
    if (!isFinite(n) || n <= 0) return '—';
    var units = ['B', 'KB', 'MB', 'GB', 'TB'];
    var i = 0;
    while (n >= 1024 && i < units.length - 1) { n /= 1024; i++; }
    return (i >= 2 ? n.toFixed(1) : Math.round(n)) + ' ' + units[i];
  }

  function fmtSpeed(bytes) {
    return fmtSize(bytes) + '/s';
  }

  function validDate(value) {
    if (!value) return null;
    var s = String(value);
    if (s.indexOf('0001-01-01') === 0) return null;
    var d = new Date(s);
    if (isNaN(d.getTime())) return null;
    return d;
  }

  function pad2(n) { return n < 10 ? '0' + n : '' + n; }

  function fmtDate(value) {
    var d = validDate(value);
    if (!d) return '—';
    return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate());
  }

  function fmtClock(value) {
    var d = validDate(value);
    if (!d) return '';
    return pad2(d.getHours()) + ':' + pad2(d.getMinutes());
  }

  function fmtWhen(value) {
    var d = validDate(value);
    if (!d) return '—';
    var now = new Date();
    if (d.toDateString() === now.toDateString()) return fmtClock(value);
    return pad2(d.getMonth() + 1) + '-' + pad2(d.getDate()) + ' ' + fmtClock(value);
  }

  function marquee(text) {
    var value = String(text == null ? '' : text);
    if (value.length <= 12) return '<span class="rel-name">' + esc(value) + '</span>';
    return '<span class="marquee" aria-label="' + esc(value) + '"><span class="marquee-track"><span>' + esc(value) + '</span><span aria-hidden="true">' + esc(value) + '</span></span></span>';
  }

  function releaseBadge(release, latestTag, latestStableTag) {
    if (!release) return { cls: 'mut', label: t('未知版本', 'Unknown') };
    if (release.prerelease) return { cls: 'warn', label: t('预发布', 'Pre-release') };
    if (latestStableTag && release.tag === latestStableTag) return { cls: 'ok', label: t('最新稳定版', 'Latest stable') };
    if (latestTag && release.tag === latestTag) return { cls: 'ok', label: t('最新版本', 'Latest') };
    return { cls: 'mut', label: t('历史版本', 'Historical') };
  }

  function selectControl(key, title, options, value, triggerClass, selectAttr) {
    var selected = null;
    var opts = options.map(function (item) {
      var isSelected = String(item.value) === String(value);
      if (isSelected) selected = item;
      return '<option value="' + esc(item.value) + '"' + (isSelected ? ' selected' : '') + '>' + esc(item.label) + '</option>';
    }).join('');
    if (!selected) selected = options[0] || { value: '', label: '' };
    return '<div class="select-box"><select hidden ' + selectAttr + '>' + opts + '</select>' +
      '<button type="button" class="' + triggerClass + '" data-open-select="' + esc(key) + '" data-select-title="' + esc(title) + '"><span>' + esc(selected.label) + '</span>' + ic('next', 13) + '</button></div>';
  }

  function openSelectSheet(trigger) {
    if (!trigger) return;
    var select = trigger.parentElement ? trigger.parentElement.querySelector('select') : null;
    if (!select) return;
    var options = Array.prototype.slice.call(select.options).map(function (option) {
      return { value: option.value, label: option.textContent };
    });
    var current = select.value;
    var rows = options.map(function (option) {
      var on = String(option.value) === String(current);
      return '<button class="select-choice ' + (on ? 'on' : '') + '" data-select-choice="' + esc(trigger.dataset.openSelect) + '" data-select-value="' + esc(option.value) + '">' +
        '<span>' + esc(option.label) + '</span>' + (on ? ic('check', 16) : '') + '</button>';
    }).join('');
    var pop = document.getElementById('select-pop');
    if (!pop) {
      pop = document.createElement('div');
      pop.id = 'select-pop';
      pop.className = 'sheet-wrap select-pop';
      document.body.appendChild(pop);
    }
    pop.innerHTML = '<div class="sheet-overlay" data-select-close></div><div class="sheet-panel" role="dialog" aria-modal="true">' +
      '<h3 class="sheet-title">' + esc(trigger.dataset.selectTitle || t('选择', 'Choose')) + '</h3><div class="select-list">' + rows + '</div></div>';
    pop.hidden = false;
  }

  function closeSelectSheet() {
    var pop = document.getElementById('select-pop');
    if (pop) {
      pop.hidden = true;
      pop.innerHTML = '';
    }
  }

  function assetPlatform(name) {
    var l = String(name || '').toLowerCase();
    if (/\.apk$|\.aab$/.test(l) || /android/.test(l)) return 'Android';
    if (/\.ipa$/.test(l) || /ios|iphone|ipad/.test(l)) return 'iOS';
    if (/\.exe$|\.msi$/.test(l) || /windows|win64|win32/.test(l)) return 'Windows';
    if (/\.dmg$|\.pkg$/.test(l) || /macos|darwin|osx|apple/.test(l)) return 'macOS';
    if (/\.appimage$|\.deb$|\.rpm$/.test(l) || /linux/.test(l)) return 'Linux';
    return 'Unknown';
  }

  function friendlyError(error) {
    var raw = error && error.message ? String(error.message) : String(error || '');
    var lower = raw.toLowerCase();
    var msg;
    if (/canceled|cancelled|context canceled/.test(lower)) msg = '已取消';
    else if (/timeout|deadline/.test(lower)) msg = '请求超时，请稍后重试';
    else if (/rate limit|too many requests|budget|http 403|http 429/.test(lower)) msg = '触发 GitHub 限流，请稍后重试';
    else if (/paused by user/.test(lower)) msg = '已暂停';
    else if (/sha-?256 mismatch|verification|integrity/.test(lower)) msg = 'SHA-256 校验失败';
    else if (/disk space/.test(lower)) msg = '存储空间不足';
    else if (/no such host|connection|dial|network|eof|tls|certificate|refused|unreachable|httptrace|proxy/.test(lower)) msg = '网络连接失败';
    else if (/webdav_auth|webdav auth/.test(lower)) msg = 'WebDAV 认证失败';
    else if (/webdav_not_configured/.test(lower)) msg = '请先配置 WebDAV';
    else if (/webdav_backup_missing/.test(lower)) msg = 'WebDAV 上未找到备份文件';
    else if (/already in library|already added/.test(lower)) msg = '已在“我的应用”中';
    else if (/webdav/.test(lower)) msg = 'WebDAV 操作失败';
    else if (/backup_too_large/.test(lower)) msg = '备份文件不能超过 5 MB';
    else if (/invalid backup/.test(lower)) msg = '备份文件无效';
    else if (/invalid relay|custom relay|too many custom relays/.test(lower)) msg = '线路地址无效、重复或已达上限';
    else if (/backup/.test(lower)) msg = '备份操作失败';
    else if (/save_failed/.test(lower)) msg = '保存备份失败';
    else if (/read_failed/.test(lower)) msg = '读取备份失败';
    else if (/picker_unavailable/.test(lower)) msg = '无法打开文件选择器';
    else if (/keystore/.test(lower)) msg = '系统密钥库暂不可用';
    else if (/invalid|expected|unsupported|unknown/.test(lower)) msg = '输入无效或不受支持';
    else msg = raw || '操作失败';
    if (msg.length > 90) msg = msg.slice(0, 90) + '…';
    return msg;
  }

  var PENDING = new Map();

  function call(method, args) {
    return new Promise(function (resolve, reject) {
      if (!window.AndroidHost || typeof window.AndroidHost.call !== 'function') {
        reject(new Error('native bridge unavailable'));
        return;
      }
      var id;
      try {
        id = window.AndroidHost.call(method, JSON.stringify(args || {}));
      } catch (e) {
        reject(e);
        return;
      }
      PENDING.set(id, { resolve: resolve, reject: reject });
    });
  }

  window.__nativeResult = function (id, ok, payload) {
    var pending = PENDING.get(id);
    if (!pending) return;
    PENDING.delete(id);
    if (ok) {
      var data = null;
      if (payload) {
        try { data = JSON.parse(payload); } catch (e) { data = payload; }
      }
      pending.resolve(data);
    } else {
      pending.reject(new Error(payload || '操作失败'));
    }
  };

  var S = {
    ready: false,
    screen: 'apps',
    stack: [],
    settings: null,
    categories: [],
    cards: [],
    tasks: [],
    completion: null,
    notified: {},
    checks: [],
    diagAt: null,
    diagBusy: false,
    diagHostBusy: '',
    hosts: null,
    hostsError: '',
    hostsBusy: false,
    hostsProgress: null,
    relayBusy: '',
    relayBatchBusy: false,
    relayBatchDone: 0,
    relayBatchTotal: 0,
    recent: [],
    cat: 'all',
    search: '',
    appOrder: [],
    swipeOpenId: null,
    detailId: null,
    lang: 'all',
    plat: 'all',
    arch: 'all',
    storage: null,
    storageBusy: '',
    changelogOpen: false,
    backupBusy: '',
    webdav: null,
    pendingBackup: null,
    checked: new Set(),
    stars: null,
    starsMore: false,
    starsBusy: false,
    starsError: '',
    importUser: '',
    importCat: null,
    queryInput: '',
    queryResult: null,
    queryRepo: '',
    queryTag: '',
    queryReleases: null,
    queryError: '',
    queryBusy: false,
    querySeq: 0,
    queryCache: {},
    recentOpen: false,
    detailRelease: null,
    detailTag: '',
    detailReleases: null,
    detailReadme: null,
    readmeBusy: false,
    pendingDownload: null,
    checkBusy: false,
    checkProgress: null,
    update: null,
    updateBusy: false,
    updatePath: '',
    updateError: '',
    banner: '',
    account: { status: 'unconfigured' },
    oauth: { configured: false, client_id: '' },
    accountBusy: false,
    catalog: { sources: [] },
    sub: null,
    subBusy: false,
    maintenance: null
  };

  function t(zh, en) {
    return S.settings && S.settings.language === 'en' ? en : zh;
  }

  function applyTheme() {
    var theme = S.settings ? S.settings.theme : 'theme_system';
    var dark = theme === 'theme_dark';
    if (theme === 'theme_system' && window.matchMedia) {
      dark = window.matchMedia('(prefers-color-scheme: dark)').matches;
    }
    document.documentElement.setAttribute('data-theme', dark ? 'dark' : 'light');
  }

  // ---------- loaders ----------

  async function loadSettings() {
    var data = await call('settings.get');
    S.settings = data;
    S.recent = (data && data.recent) || [];
    if (S.importCat == null && S.categories.length) S.importCat = S.categories[0].id;
    applyTheme();
    await syncMaintenance();
  }

  async function syncMaintenance() {
    if (!S.settings) return;
    try {
      S.maintenance = await call('maintenance.configure', {
        auto: !!S.settings.auto,
        check_hours: Number(S.settings.check_hours) || 12,
        auto_app_update: !!S.settings.auto_app_update
      });
    } catch (e) {
    }
  }

  async function loadMaintenance() {
    try {
      S.maintenance = await call('maintenance.status');
    } catch (e) {
    }
  }

  async function loadCategories() {
    S.categories = (await call('categories.list')) || [];
    if (S.importCat == null && S.categories.length) S.importCat = S.categories[0].id;
  }

  async function loadCards() {
    var res = await Promise.all([
      call('library.cards'),
      call('library.order').catch(function () { return { ids: [] }; })
    ]);
    S.cards = res[0] || [];
    S.appOrder = (res[1] && res[1].ids) || [];
    if (S.detailId != null && !S.cards.some(function (c) { return c.id === S.detailId; })) S.detailId = null;
    if (S.ready) syncTabBadges();
  }

  async function loadStorage() {
    try {
      S.storage = await call('storage.usage');
    } catch (e) {
      S.storage = null;
    }
  }

  async function loadWebdav() {
    try {
      S.webdav = await call('backup.webdav_get');
    } catch (e) {
      S.webdav = null;
    }
  }

  async function loadTasks() {
    S.tasks = (await call('downloads.list')) || [];
  }

  async function loadChecks() {
    var data = await call('diagnostics.last');
    S.checks = (data && data.checks) || [];
    var latest = null;
    S.checks.forEach(function (c) { var d = validDate(c.at); if (d && (!latest || d > latest)) latest = d; });
    S.diagAt = latest ? latest.toISOString() : null;
  }

  async function loadHosts() {
    S.hosts = await call('hosts.status');
    S.hostsError = '';
  }

  async function loadCatalog() {
    try {
      S.catalog = (await call('catalog.view')) || { sources: [] };
    } catch (e) {
      S.catalog = { sources: [] };
    }
  }

  async function loadAccount() {
    try {
      var res = await Promise.all([call('account.status'), call('oauth.status')]);
      S.account = res[0] || { status: 'unconfigured' };
      S.oauth = res[1] || { configured: false, client_id: '' };
    } catch (e) {
      S.oauth = S.oauth || { configured: false, client_id: '' };
      S.account = S.account || { status: 'unconfigured' };
    }
  }

  // ---------- data helpers ----------

  var VERSION_META = {
    update_available: { zh: '可更新', en: 'Update', cls: 'up' },
    downloaded_latest: { zh: '已是最新', en: 'Up to date', cls: 'ok' },
    unknown_version: { zh: '版本未知', en: 'Unknown', cls: 'mut' },
    not_downloaded: { zh: '尚未下载', en: 'Not downloaded', cls: 'mut' },
    different_version: { zh: '版本不同', en: 'Different', cls: 'warn' },
    check_limited: { zh: '检查受限', en: 'Limited', cls: 'warn' },
    refresh_failed: { zh: '检查失败', en: 'Check failed', cls: 'warn' },
    tracking_paused: { zh: '跟踪已暂停', en: 'Tracking paused', cls: 'mut' },
    asset_changed: { zh: '附件变化', en: 'Asset changed', cls: 'warn' },
    identity_changed: { zh: '仓库已迁移', en: 'Moved', cls: 'warn' }
  };

  function versionMeta(key) {
    if (!key || key === 'unknown_version') return null;
    var meta = VERSION_META[key];
    if (meta) return { label: t(meta.zh, meta.en), cls: meta.cls };
    return { label: String(key).replace(/_/g, ' '), cls: 'mut' };
  }

  function isUpdate(card) {
    return card.version === 'update_available' || card.version === 'different_version';
  }

  var ICON_MAP = {
    'code-s-slash': 'code', router: 'box', 'checkbox-circle': 'check', 'settings-3': 'settings',
    play: 'play', 'focus-3': 'star', folder: 'folder', apps: 'apps', download: 'download', terminal: 'terminal'
  };

  function categoryOf(id) {
    for (var i = 0; i < S.categories.length; i++) if (S.categories[i].id === id) return S.categories[i];
    return null;
  }

  function tileClass(cat) {
    if (!cat) return 'dev';
    switch (cat.color) {
      case 'blue': return 'net';
      case 'teal': return 'net';
      case 'orange': return 'eff';
      case 'purple': return 'pur';
      case 'pink': return 'pink';
      default: return 'dev';
    }
  }

  function tileIcon(cat) {
    if (!cat) return 'box';
    return ICON_MAP[cat.icon] || 'box';
  }

  function cardTile(card) {
    var cat = categoryOf(card.category_id);
    return { cls: tileClass(cat), icon: tileIcon(cat), name: cat ? cat.name : '' };
  }

  function sortedCards() {
    var order = {};
    (S.appOrder || []).forEach(function (id, index) { order[id] = index; });
    return S.cards.slice().sort(function (a, b) {
      if (!!b.pinned !== !!a.pinned) return b.pinned ? 1 : -1;
      var ai = order[a.id], bi = order[b.id];
      if (ai != null || bi != null) {
        if (ai == null) return 1;
        if (bi == null) return -1;
        if (ai !== bi) return ai - bi;
      }
      if (isUpdate(a) !== isUpdate(b)) return isUpdate(a) ? -1 : 1;
      return String(a.repo || '').toLowerCase().localeCompare(String(b.repo || '').toLowerCase());
    });
  }

  function filteredCards() {
    var terms = S.search.trim().toLowerCase().split(/\s+/).filter(Boolean);
    return sortedCards().filter(function (card) {
      if (S.cat !== 'all' && card.category_id !== S.cat) return false;
      if (!terms.length) return true;
      var hay = (card.repo + ' ' + card.name).toLowerCase();
      return terms.every(function (term) { return hay.indexOf(term) >= 0; });
    });
  }

  function updatesCount() {
    return S.cards.filter(isUpdate).length;
  }

  function lastChecked() {
    var latest = null;
    S.cards.forEach(function (c) { var d = validDate(c.checked); if (d && (!latest || d > latest)) latest = d; });
    return latest ? fmtWhen(latest.toISOString()) : '—';
  }

  function activeTasks() {
    var active = ['Queued', 'Resolving', 'Downloading', 'Verifying', 'Finalizing'];
    return S.tasks.filter(function (task) { return active.indexOf(task.state) >= 0; });
  }

  function apiCheck() {
    for (var i = 0; i < S.checks.length; i++) if (S.checks[i].host === 'api.github.com') return S.checks[i];
    return null;
  }

  function checkOk(check) {
    return !!check && Number(check.status) > 0 && !check.error;
  }

  function dohName() {
    if (!S.settings || !S.settings.doh) return '—';
    var names = S.settings.doh.filter(function (item) { return item.enabled; }).map(function (item) { return item.name; });
    return names.length ? names.join(' / ') : t('未启用', 'Off');
  }

  function hostLabel(host) {
    switch (host) {
      case 'api.github.com': return [t('GitHub API', 'GitHub API'), t('官方 REST 接口', 'Official REST API')];
      case 'github.com': return [t('GitHub 主站', 'GitHub'), t('官方网页与重定向', 'Official pages and redirects')];
      case 'release-assets.githubusercontent.com': return [t('发行附件 CDN', 'Release CDN'), t('Release 附件下载', 'Release asset downloads')];
      case 'objects.githubusercontent.com': return [t('对象存储', 'Object storage'), t('附件实际数据域', 'Asset data host')];
      case 'raw.githubusercontent.com': return [t('图标 CDN', 'Icon CDN'), t('应用分类图标', 'Category icons')];
      default: return [host, 'HTTPS'];
    }
  }

  function routeText(route) {
    switch (route) {
      case 'preferred-ip': return 'IP 优选';
      case 'system-dns': return '系统 DNS';
      case 'third-party': return '备用通道';
      default: return route || '—';
    }
  }

  // ---------- assets ----------

  function isAuxAsset(name) {
    var lower = String(name || '').toLowerCase();
    if (/source code/.test(lower)) return true;
    return /\.(sig|asc|sha256|sha512|md5|txt|json|ya?ml|blockmap|sbom)$/.test(lower) || /(^|[._-])(checksums?|sha256sums?)([._-]|$)/.test(lower);
  }

  function assetScore(name) {
    var l = String(name || '').toLowerCase();
    var s = 0;
    if (/arm64|aarch64/.test(l)) s += 6; else if (/universal|all/.test(l)) s += 3; else if (/x86_64|amd64|x64|x86/.test(l)) s -= 1;
    if (/android/.test(l)) s += 5;
    if (/\.apk$/.test(l)) s += 4;
    else if (/\.(exe|msi|dmg|pkg|appimage|deb|rpm|zip|tgz|gz|xz)$/.test(l)) s += 1;
    if (/linux|windows|macos|darwin|freebsd/.test(l)) s -= 2;
    if (/headless|server|cli|debug|symbols|portable/.test(l)) s -= 2;
    return s;
  }

  function bestAsset(assets) {
    var best = null;
    var bestScore = -99;
    (assets || []).forEach(function (asset) {
      if (isAuxAsset(asset.name)) return;
      var score = assetScore(asset.name);
      if (score > bestScore) { bestScore = score; best = asset; }
    });
    return bestScore >= 4 ? best : null;
  }

  function sameAsset(a, b) {
    return !!(a && b && a.url === b.url && a.name === b.name);
  }

  function platformOf(name) {
    var p = assetPlatform(name);
    return p === 'Unknown' ? t('其他', 'Other') : p;
  }

  function assetArch(name) {
    var l = String(name || '').toLowerCase();
    if (/arm64|aarch64/.test(l)) return 'arm64';
    if (/x86_64|amd64|x64/.test(l)) return 'x64';
    if (/armeabi|armv[0-9]|(^|[^a-z0-9])arm([^a-z0-9]|$)/.test(l)) return 'arm';
    if (/(^|[^a-z0-9])(x86|i386|i686|ia32)([^a-z0-9]|$)/.test(l)) return 'x86';
    return '';
  }

  function assetMeta(asset) {
    var sha = asset.sha256 ? 'SHA-256 ' + t('可用', 'available') : 'SHA-256 ' + t('未提供', 'not provided');
    var arch = assetArch(asset.name);
    return fmtSize(asset.size) + ' · ' + platformOf(asset.name) + (arch ? ' · ' + arch : '') + ' · ' + sha;
  }

  function sortedAssets(assets) {
    return (assets || []).filter(function (a) { return !isAuxAsset(a.name); }).slice().sort(function (a, b) {
      return assetScore(b.name) - assetScore(a.name);
    });
  }

  function filterAssets(assets) {
    return sortedAssets(assets).filter(function (asset) {
      return (S.plat === 'all' || platformOf(asset.name) === S.plat) && (S.arch === 'all' || assetArch(asset.name) === S.arch);
    });
  }

  function assetFilterChips(assets) {
    var list = sortedAssets(assets);
    var plats = [];
    var arches = [];
    list.forEach(function (asset) {
      var p = platformOf(asset.name);
      if (plats.indexOf(p) < 0) plats.push(p);
      var a = assetArch(asset.name);
      if (a && arches.indexOf(a) < 0) arches.push(a);
    });
    var html = '<div class="platforms"><button class="chip ' + (S.plat === 'all' ? 'on' : '') + '" data-plat="all">' + t('全部', 'All') + '</button>' +
      plats.map(function (p) {
        return '<button class="chip ' + (S.plat === p ? 'on' : '') + '" data-plat="' + esc(p) + '">' + esc(p) + '</button>';
      }).join('') + '</div>';
    if (arches.length > 1) {
      html += '<div class="platforms archs" aria-label="' + t('架构筛选', 'Architecture filter') + '"><button class="chip ' + (S.arch === 'all' ? 'on' : '') + '" data-arch="all">' + t('全部架构', 'All arch') + '</button>' +
        arches.map(function (a) {
          return '<button class="chip ' + (S.arch === a ? 'on' : '') + '" data-arch="' + esc(a) + '">' + esc(a) + '</button>';
        }).join('') + '</div>';
    }
    return html;
  }

  function resetAssetFilters() {
    S.plat = 'all';
    S.arch = 'all';
  }

  function assetName(name) {
    var value = String(name == null ? '' : name);
    return '<span class="fname asset-name" aria-label="' + esc(value) + '"><span class="asset-track"><span>' + esc(value) + '</span><span aria-hidden="true">' + esc(value) + '</span></span></span>';
  }

  function assetRow(asset, recommended) {
    return '<div class="asset ' + (recommended ? 'rec' : '') + '">' +
      '<div class="asset-main">' + assetName(asset.name) + '<span class="meta">' + esc(assetMeta(asset)) + '</span></div>' +
      (recommended ? '<span class="badge">' + t('推荐', 'Best') + '</span>' : '') +
        '<button class="icon-btn dl" data-act="download-asset" data-name="' + esc(asset.name || '') + '" data-url="' + esc(asset.url) + '" data-sha="' + esc(asset.sha256 || '') + '" data-size="' + esc(asset.size || 0) + '" aria-label="' + t('下载', 'Download') + '">' + ic('download', 16) + '</button></div>';
  }

  // ---------- shell ----------

  var SCREENS = {
    apps: screenApps,
    detail: screenDetail,
    import: screenImport,
    query: screenQuery,
    downloads: screenDownloads,
    history: screenHistory,
    settings: screenSettings,
    maintenance: screenMaintenance,
    overview: screenOverview,
    diagnostics: screenDiagnostics,
    addresses: screenAddresses,
    routes: screenRoutes
  };

  function badgeText(n) { return n > 99 ? '99+' : String(n); }

  function tabBadge(kind, n) {
    if (!n) return '<span class="tab-badge" data-tab-badge="' + kind + '" style="display:none"></span>';
    return '<span class="tab-badge" data-tab-badge="' + kind + '">' + badgeText(n) + '</span>';
  }

  function setTabBadge(kind, n) {
    var el = document.querySelector('[data-tab-badge="' + kind + '"]');
    if (!el) return;
    el.style.display = n > 0 ? '' : 'none';
    el.textContent = n > 0 ? badgeText(n) : '';
  }

  function syncTabBadges() {
    var unfinished = S.tasks.filter(function (task) { return ['Completed', 'Failed', 'Canceled'].indexOf(task.state) < 0; }).length;
    setTabBadge('downloads', unfinished);
    setTabBadge('apps', updatesCount());
  }

  function tabs() {
    var items = [['apps', t('应用', 'Apps'), 'apps'], ['query', t('查询', 'Query'), 'search'], ['downloads', t('下载', 'Downloads'), 'download'], ['settings', t('设置', 'Settings'), 'settings']];
    var map = { overview: 'apps', detail: 'apps', import: 'apps', diagnostics: 'settings', addresses: 'settings', routes: 'settings', maintenance: 'settings', history: 'downloads' };
    var active = map[S.screen] || S.screen;
    var unfinished = S.tasks.filter(function (task) { return ['Completed', 'Failed', 'Canceled'].indexOf(task.state) < 0; }).length;
    var updates = updatesCount();
    return '<nav class="tabbar">' + items.map(function (item) {
      var badge = item[0] === 'downloads' ? tabBadge('downloads', unfinished) : (item[0] === 'apps' ? tabBadge('apps', updates) : '');
      return '<button class="tab ' + (active === item[0] ? 'on' : '') + '" data-tab="' + item[0] + '">' + ic(item[2], 19) + '<span>' + item[1] + '</span>' + badge + '</button>';
    }).join('') + '</nav>';
  }

  var dragState = null;
  var swipeState = null;
  var suppressCardClickUntil = 0;
  var queryAddPointer = null;

  function render(preserveScroll) {
    if (!S.ready) return;
    if (dragState && dragState.active) {
      dragState.needsRender = true;
      return;
    }
    var app = document.getElementById('app');
    var main = document.getElementById('main');
    var top = preserveScroll && main ? main.scrollTop : 0;
    var screen = SCREENS[S.screen] || screenApps;
    var content = '';
    try {
      content = screen();
    } catch (e) {
      content = '<div class="banner">' + esc(e && e.message ? e.message : String(e)) + '</div>';
    }
    var pageClass = S.screen === 'query' && S.queryResult ? 'page page-fixed' : 'page';
    app.innerHTML = '<main class="scroll" id="main"><div class="' + pageClass + '">' + content + '</div></main>' + tabs();
    S.swipeOpenId = null;
    var nextMain = document.getElementById('main');
    if (nextMain) nextMain.scrollTop = top;
    applyTheme();
    syncAssetMarquees();
    requestAnimationFrame(syncAssetMarquees);
  }

  function syncAssetMarquees() {
    var nodes = document.querySelectorAll('.asset-name');
    for (var i = 0; i < nodes.length; i++) {
      var el = nodes[i];
      var track = el.firstElementChild;
      var first = track && track.firstElementChild;
      if (!track || !first) continue;
      var box = el.getBoundingClientRect();
      var run = box.width > 0 && first.getBoundingClientRect().width > box.width + 1;
      el.classList.toggle('run', run);
    }
  }

  var renderTimer = null;
  function scheduleRender() {
    if (renderTimer) return;
    renderTimer = setTimeout(function () {
      renderTimer = null;
      render(true);
    }, 250);
  }

  function refreshSettingsData() {
    if (S.screen !== 'settings') return;
    Promise.all([loadStorage(), loadWebdav(), loadMaintenance()]).then(function () {
      if (S.screen === 'settings') render(true);
    }).catch(function () {});
  }

  function refreshMaintenanceData() {
    if (S.screen !== 'maintenance') return;
    loadMaintenance().then(function () {
      if (S.screen === 'maintenance') render(true);
    }).catch(function () {});
  }

  window.__onAppResume = function () {
    if (!S.ready) return;
    Promise.all([loadCards(), loadTasks()]).then(function () {
      syncTabBadges();
      if (S.screen === 'apps' || S.screen === 'overview' || S.screen === 'detail' || S.screen === 'downloads') render(true);
      startupCheck();
    }).catch(function () {});
  };

  window.__refreshMaintenance = function () {
    if (S.screen === 'maintenance') {
      refreshMaintenanceData();
    } else if (S.screen === 'settings') {
      loadMaintenance().then(function () {
        if (S.screen === 'settings') render(true);
      }).catch(function () {});
    }
  };

  function refreshRoutesData() {
    if (S.screen !== 'routes') return;
    loadSettings().then(function () {
      if (S.screen === 'routes') render(true);
    }).catch(function () {});
  }

  function refreshAddresses() {
    if (S.screen !== 'addresses') return;
    loadHosts().then(function () {
      if (S.screen === 'addresses') render(true);
    }).catch(function (e) {
      S.hostsError = friendlyError(e);
      if (S.screen === 'addresses') render(true);
    });
  }

  function resetQueryView() {
    S.querySeq++;
    S.queryInput = '';
    S.queryResult = null;
    S.queryRepo = '';
    S.queryTag = '';
    S.queryReleases = null;
    S.queryError = '';
    S.queryBusy = false;
    S.recentOpen = false;
    resetAssetFilters();
  }

  function leaveScreen(next) {
    if (S.screen === 'query' && next !== 'query') resetQueryView();
  }

  function go(screen) {
    leaveScreen(screen);
    if (S.screen !== screen) S.stack.push(S.screen);
    S.screen = screen;
    render(false);
    if (screen === 'settings') refreshSettingsData();
    if (screen === 'maintenance') refreshMaintenanceData();
    if (screen === 'routes') refreshRoutesData();
    if (screen === 'addresses') refreshAddresses();
  }

  function switchTab(screen) {
    leaveScreen(screen);
    S.stack = [];
    S.screen = screen;
    render(false);
    if (screen === 'settings') refreshSettingsData();
  }

  function back() {
    var next = S.stack.length ? S.stack.pop() : (S.screen !== 'apps' ? 'apps' : S.screen);
    leaveScreen(next);
    S.screen = next;
    render(false);
  }

  // ---------- screen: apps ----------

  function cardRows() {
    var list = filteredCards();
    if (!S.cards.length) {
      return '<div class="card empty">' +
        '<span class="tile net">' + ic('apps', 22) + '</span>' +
        '<b>' + t('还没有应用', 'No apps yet') + '</b>' +
        '<span>' + t('添加一个公开仓库开始跟踪版本，或从你的 GitHub 收藏导入。', 'Add a public repository to track releases, or import your GitHub stars.') + '</span>' +
        '<div class="task-actions" style="width:100%">' +
        '<button class="btn primary" data-act="add-app">' + ic('plus', 15) + t('添加应用', 'Add app') + '</button>' +
        '<button class="btn ghost" data-go="import">' + ic('star', 15) + t('收藏导入', 'Import stars') + '</button></div></div>';
    }
    if (!list.length) {
      return '<div class="card empty"><span>' + t('没有匹配的应用', 'No matching apps') + '</span></div>';
    }
    return list.map(function (card) {
      var tile = cardTile(card);
      var meta = versionMeta(card.version);
      var latestTag = card.latest && card.latest.tag ? card.latest.tag : '';
      var downloadedTag = card.downloaded && card.downloaded.tag ? card.downloaded.tag : '';
      var delta;
      if (isUpdate(card) && downloadedTag && latestTag && downloadedTag !== latestTag) {
        delta = '<span class="delta"><span>' + esc(downloadedTag) + '</span><span class="arrow">→</span><span class="to">' + esc(latestTag) + '</span></span>';
      } else {
        delta = '<span class="delta"><span>' + esc(latestTag || downloadedTag || '—') + '</span></span>';
      }
      return '<div class="app-swipe" data-card-id="' + card.id + '">' +
        '<div class="app-swipe-actions">' +
        '<button class="swipe-act move" data-act="app-move" data-id="' + card.id + '">' + ic('folder', 16) + '<span>' + t('切换标签', 'Move tag') + '</span></button>' +
        '<button class="swipe-act delete" data-act="app-remove" data-id="' + card.id + '">' + ic('trash', 16) + '<span>' + t('删除', 'Delete') + '</span></button>' +
        '</div>' +
        '<div class="app-swipe-card"><button class="app-row" data-go="detail" data-id="' + card.id + '">' +
        (isUpdate(card) ? '<span class="update-dot" aria-hidden="true"></span>' : '') +
        '<span class="tile ' + tile.cls + '">' + ic(tile.icon, 19) + '</span>' +
        '<span class="app-main"><b class="app-name">' + marquee(card.name || card.repo) + '</b><small>' + esc(card.repo) + '</small></span>' +
        '<span class="app-side">' + delta + (meta ? '<span class="pill ' + meta.cls + '">' + esc(meta.label) + '</span>' : '') + '</span>' +
        '</button></div></div>';
    }).join('');
  }

  function refreshCardList() {
    var list = document.getElementById('card-list');
    if (list) list.innerHTML = cardRows();
  }

  function swipeActionsWidth(swipe) {
    var actions = swipe ? swipe.querySelector('.app-swipe-actions') : null;
    return actions ? (actions.getBoundingClientRect().width || 152) : 152;
  }

  function setSwipeVisual(swipe, x) {
    var card = swipe ? swipe.querySelector('.app-swipe-card') : null;
    if (!card) return;
    var width = swipeActionsWidth(swipe);
    var progress = Math.max(0, Math.min(1, -x / width));
    swipe.style.setProperty('--swipe-p', String(progress));
    swipe.classList.toggle('open', progress > 0.5);
    card.style.transform = 'translate3d(' + x + 'px,0,0)';
  }

  function animateSwipe(swipe, open) {
    var card = swipe ? swipe.querySelector('.app-swipe-card') : null;
    if (!card) return;
    var width = swipeActionsWidth(swipe);
    swipe.classList.toggle('open', open);
    swipe.style.setProperty('--swipe-p', open ? '1' : '0');
    card.classList.remove('swiping');
    requestAnimationFrame(function () {
      card.style.transform = 'translate3d(' + (open ? -width : 0) + 'px,0,0)';
    });
    if (!open) {
      setTimeout(function () {
        if (!swipe.classList.contains('open') && !card.classList.contains('swiping')) card.style.transform = '';
      }, 460);
    }
  }

  function closeSwipes(except) {
    var nodes = document.querySelectorAll('.app-swipe.open');
    for (var i = 0; i < nodes.length; i++) {
      if (nodes[i] !== except) animateSwipe(nodes[i], false);
    }
    if (S.swipeOpenId != null) S.swipeOpenId = null;
  }

  function beginCardDrag(st) {
    if (!st || swipeState !== st || st.mode !== 'pending') return;
    st.timer = null;
    st.mode = 'drag';
    suppressCardClickUntil = Date.now() + 1800;
    var wrap = st.wrap;
    var list = document.getElementById('card-list');
    if (!list) return;
    var rect = wrap.getBoundingClientRect();
    var ghost = wrap.cloneNode(true);
    ghost.classList.add('drag-ghost');
    ghost.classList.remove('open', 'drag-source');
    ghost.style.position = 'fixed';
    ghost.style.left = rect.left + 'px';
    ghost.style.top = rect.top + 'px';
    ghost.style.width = rect.width + 'px';
    ghost.style.height = rect.height + 'px';
    ghost.style.margin = '0';
    ghost.style.pointerEvents = 'none';
    ghost.style.zIndex = '95';
    document.body.appendChild(ghost);
    wrap.classList.add('drag-source');
    if (st.row) st.row.style.touchAction = 'none';
    document.documentElement.classList.add('drag-reordering');
    dragState = {
      active: true,
      pointerId: st.pointerId,
      wrap: wrap,
      list: list,
      ghost: ghost,
      rect: rect,
      offsetY: st.startY - rect.top,
      lastY: st.startY
    };
    ghost.style.transform = 'translate3d(0,0,0)';
  }

  function moveCardDrag(event) {
    var d = dragState;
    if (!d || !d.active) return;
    d.lastY = event.clientY;
    var ghostTop = event.clientY - d.offsetY;
    d.ghost.style.transform = 'translate3d(0,' + (ghostTop - d.rect.top) + 'px,0)';
    var items = [];
    for (var i = 0; i < d.list.children.length; i++) {
      var child = d.list.children[i];
      if (child.classList && child.classList.contains('app-swipe') && child !== d.wrap) items.push(child);
    }
    var before = null;
    for (var j = 0; j < items.length; j++) {
      var r = items[j].getBoundingClientRect();
      if (event.clientY < r.top + r.height / 2) {
        before = items[j];
        break;
      }
    }
    var currentNext = d.wrap.nextElementSibling;
    if (before === currentNext) return;
    var previous = [];
    for (var k = 0; k < d.list.children.length; k++) {
      var el = d.list.children[k];
      if (el !== d.wrap && el.classList && el.classList.contains('app-swipe')) {
        previous.push({ el: el, top: el.getBoundingClientRect().top });
      }
    }
    if (before) d.list.insertBefore(d.wrap, before);
    else d.list.appendChild(d.wrap);
    for (var m = 0; m < previous.length; m++) {
      var item = previous[m];
      var delta = item.top - item.el.getBoundingClientRect().top;
      if (!delta) continue;
      item.el.style.transition = 'none';
      item.el.style.transform = 'translate3d(0,' + delta + 'px,0)';
    }
    requestAnimationFrame(function () {
      for (var m = 0; m < previous.length; m++) {
        var item = previous[m];
        if (!item.el.style.transform) continue;
        item.el.style.transition = 'transform .32s cubic-bezier(.22,.9,.28,1)';
        item.el.style.transform = '';
        setTimeout(function (node) {
          node.style.transition = '';
        }.bind(null, item.el), 340);
      }
    });
  }

  function finishCardDrag() {
    var d = dragState;
    if (!d || !d.active) return;
    d.active = false;
    dragState = null;
    if (d.ghost && d.ghost.parentNode) d.ghost.parentNode.removeChild(d.ghost);
    d.wrap.classList.remove('drag-source');
    var sourceRow = d.wrap.querySelector('.app-row');
    if (sourceRow) sourceRow.style.touchAction = '';
    document.documentElement.classList.remove('drag-reordering');
    var visibleIds = [];
    for (var i = 0; i < d.list.children.length; i++) {
      var el = d.list.children[i];
      if (el.classList && el.classList.contains('app-swipe')) visibleIds.push(Number(el.dataset.cardId));
    }
    var base = sortedCards().map(function (c) { return Number(c.id); });
    var slots = [];
    base.forEach(function (id, index) {
      if (visibleIds.indexOf(id) >= 0) slots.push(index);
    });
    visibleIds.forEach(function (id, index) {
      if (slots[index] != null) base[slots[index]] = id;
    });
    S.appOrder = base;
    swipeState = null;
    suppressCardClickUntil = Date.now() + 500;
    render(true);
    call('library.reorder', { ids: base }).catch(function (e) {
      toast(friendlyError(e));
      loadCards().then(function () { render(true); });
    });
  }

  function onCardPointerDown(event) {
    if (event.button != null && event.button !== 0) return;
    if (event.target.closest && event.target.closest('.app-swipe-actions')) return;
    if (dragState && dragState.active) return;
    var row = event.target.closest ? event.target.closest('.app-row') : null;
    if (!row) return;
    var wrap = row.closest('.app-swipe');
    if (!wrap || !wrap.closest('#card-list')) return;
    if (S.swipeOpenId != null) {
      var same = Number(wrap.dataset.cardId) === S.swipeOpenId;
      closeSwipes(same ? null : wrap);
      if (same) {
        suppressCardClickUntil = Date.now() + 450;
        return;
      }
    }
    var st = {
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      lastX: event.clientX,
      lastY: event.clientY,
      wrap: wrap,
      row: row,
      mode: 'pending',
      timer: null,
      startOffset: 0
    };
    swipeState = st;
    st.timer = setTimeout(function () { beginCardDrag(st); }, 430);
  }

  function onCardPointerMove(event) {
    if (dragState && dragState.active && event.pointerId === dragState.pointerId) {
      event.preventDefault();
      moveCardDrag(event);
      return;
    }
    var st = swipeState;
    if (!st || event.pointerId !== st.pointerId) return;
    if (st.mode === 'pending') {
      var dx = event.clientX - st.startX;
      var dy = event.clientY - st.startY;
      if (Math.abs(dx) < 8 && Math.abs(dy) < 8) return;
      if (st.timer) {
        clearTimeout(st.timer);
        st.timer = null;
      }
      if (Math.abs(dx) > Math.abs(dy) && Math.abs(dx) > 8) {
        st.mode = 'swipe';
        suppressCardClickUntil = Date.now() + 900;
      } else {
        st.mode = 'scroll';
        return;
      }
    }
    if (st.mode === 'swipe') {
      event.preventDefault();
      st.lastX = event.clientX;
      var width = swipeActionsWidth(st.wrap);
      var card = st.wrap.querySelector('.app-swipe-card');
      var raw = event.clientX - st.startX;
      if (raw > 0) raw = raw * 0.16;
      if (raw < -width) raw = -width + (raw + width) * 0.2;
      if (card) {
        card.classList.add('swiping');
        setSwipeVisual(st.wrap, raw);
      }
    }
  }

  function onCardPointerUp(event) {
    if (dragState && dragState.active && event.pointerId === dragState.pointerId) {
      finishCardDrag();
      return;
    }
    var st = swipeState;
    if (!st || event.pointerId !== st.pointerId) return;
    if (st.timer) {
      clearTimeout(st.timer);
      st.timer = null;
    }
    if (st.mode === 'swipe') {
      var card = st.wrap.querySelector('.app-swipe-card');
      var width = swipeActionsWidth(st.wrap);
      var dx = event.clientX - st.startX;
      var open = dx < -Math.max(36, width * 0.38);
      if (card) {
        card.classList.remove('swiping');
        if (open) {
          S.swipeOpenId = Number(st.wrap.dataset.cardId);
          animateSwipe(st.wrap, true);
        } else {
          S.swipeOpenId = null;
          animateSwipe(st.wrap, false);
        }
      }
      suppressCardClickUntil = Date.now() + 550;
    }
    swipeState = null;
  }

  function blockTouchScroll(event) {
    if ((dragState && dragState.active) || (swipeState && swipeState.mode === 'swipe')) {
      event.preventDefault();
    }
  }

  async function appRemove(id) {
    try {
      S.swipeOpenId = null;
      await call('library.change', { id: Number(id), action: 'remove_app' });
      toast(t('已从“我的应用”移除', 'Removed from My Apps'));
      await loadCards();
      render(true);
    } catch (e) {
      toast(friendlyError(e));
    }
  }

  function openMoveCategorySheet(id) {
    var card = S.cards.filter(function (c) { return c.id === Number(id); })[0];
    if (!card) return;
    var rows = S.categories.map(function (cat) {
      var selected = Number(card.category_id) === cat.id;
      return '<button class="sheet-item ' + (selected ? 'selected' : '') + '" data-sheet-action="app-move-pick" data-id="' + card.id + '" data-cat="' + cat.id + '">' +
        '<span class="tile ' + tileClass(cat) + '" style="width:28px;height:28px;border-radius:8px">' + ic(tileIcon(cat), 14) + '</span>' +
        '<span style="flex:1">' + esc(cat.name) + '</span>' + (selected ? ic('check', 16) : '') + '</button>';
    }).join('') || '<p class="hint">' + t('暂无标签', 'No tags yet') + '</p>';
    openSheet('<h3 class="sheet-title">' + t('切换标签', 'Move tag') + ' · ' + esc(card.name || card.repo) + '</h3>' +
      '<div class="sheet-body" style="gap:6px">' + rows + '</div>' +
      '<div class="sheet-actions"><button class="btn ghost" data-sheet-close>' + t('取消', 'Cancel') + '</button></div>');
  }

  function screenApps() {
    var api = apiCheck();
    var active = activeTasks();
    var updates = updatesCount();
    var terms = S.search;
    var catChips = '<button class="chip ' + (S.cat === 'all' ? 'on' : '') + '" data-cat="all">' + t('全部', 'All') + '<span class="mono">' + S.cards.length + '</span></button>' +
      S.categories.map(function (cat) {
        var count = S.cards.filter(function (c) { return c.category_id === cat.id; }).length;
        return '<button class="chip ' + (S.cat === cat.id ? 'on' : '') + '" data-cat="' + cat.id + '">' + esc(cat.name) + '<span class="mono">' + count + '</span></button>';
      }).join('');
    var sub = S.checkBusy
      ? (S.checkProgress ? t('正在检查更新 ', 'Checking ') + (S.checkProgress.done || 0) + '/' + (S.checkProgress.total || '…') : t('正在检查更新…', 'Checking for updates…'))
      : S.cards.length + ' ' + t('个项目', 'apps') + ' · ' + updates + ' ' + t('个可更新', 'updates') + ' · ' + t('最近检查 ', 'checked ') + lastChecked();
    var apiLabel = api ? (checkOk(api) ? t('连接正常', 'Connected') : t('连接异常', 'Connection issue')) : t('连接待检测', 'Not checked');
    var apiPart = api ? 'GitHub API ' + api.duration_ms + ' ms' : 'GitHub API —';
    var glance = '<button class="glance" data-go="overview" aria-label="' + t('打开连接概览', 'Open connection overview') + '">' +
      '<span class="gdot ' + (api ? (checkOk(api) ? '' : 'warn') : 'mut') + '"></span>' +
      '<span class="gmain"><b>' + esc(apiLabel) + ' · ' + esc(apiPart) + '</b><small>' +
      esc('IP ' + t('优选', 'mapping') + ' ' + (S.settings.mapping ? t('开启', 'on') : t('关闭', 'off')) + ' · DoH ' + dohName() + ' · ' + (active.length ? active.length + ' ' + t('个下载中', 'active downloads') : t('无下载任务', 'no active downloads'))) +
      '</small></span><span class="gside">' + (updates ? '<span class="pill up">' + updates + ' ' + t('可更新', 'updates') + '</span>' : '') + ic('next', 15) + '</span></button>';
    return '<div class="head-row"><div><h1>' + t('我的应用', 'My Apps') + '</h1><p class="sub">' + esc(sub) + '</p></div>' +
      '<div class="head-actions">' +
      '<button class="icon-btn" data-go="import" aria-label="' + t('收藏导入', 'Import stars') + '">' + ic('star', 17) + '</button>' +
      '<button class="icon-btn" data-act="add-app" aria-label="' + t('添加应用', 'Add app') + '">' + ic('plus', 18) + '</button>' +
      '<button class="icon-btn ' + (S.checkBusy ? 'spin' : '') + '" data-act="check" aria-label="' + t('检查更新', 'Check updates') + '">' + ic('refresh', 17) + '</button></div></div>' +
      glance +
      '<div class="chips-wrap"><div class="chips chips-scroll">' + catChips + '</div>' +
      '<button class="chip-menu" data-act="category-manage" aria-label="' + t('管理分类标签', 'Manage category tags') + '">' + ic('menu', 18) + '</button></div>' +
      '<label class="search">' + ic('search', 17) + '<input data-input="search" value="' + esc(terms) + '" placeholder="' + esc(t('搜索应用或 owner/repo', 'Search apps or owner/repo')) + '" aria-label="' + t('搜索', 'Search') + '"></label>' +
      '<div class="list" id="card-list">' + cardRows() + '</div>';
  }

  // ---------- screen: detail ----------

  function screenDetail() {
    var card = S.cards.filter(function (c) { return c.id === S.detailId; })[0];
    if (!card) {
      return '<div class="topbar"><button class="icon-btn" data-back aria-label="' + t('返回', 'Back') + '">' + ic('back') + '</button><span class="tb-title">' + t('项目详情', 'Details') + '</span></div>' +
        '<div class="card empty"><span>' + t('该应用已不在列表中', 'This app is no longer in the library') + '</span><button class="btn primary" data-tab="apps">' + t('返回应用', 'Back to apps') + '</button></div>';
    }
    var tile = cardTile(card);
    var latest = (S.detailRelease && S.detailRelease.entryId === card.id) ? S.detailRelease.release : (card.latest || { assets: [], tag: '', body: '' });
    var downloadedTag = card.downloaded && card.downloaded.tag ? card.downloaded.tag : '—';
    var latestTag = latest.tag ? 'v' + String(latest.tag).replace(/^v/i, '') : '—';
    var latestName = latest.name || latestTag;
    var downloadedShown = downloadedTag !== '—' ? 'v' + String(downloadedTag).replace(/^v/i, '') : '—';
    var totalAssets = sortedAssets(latest.assets).length;
    var filteredAssets = filterAssets(latest.assets);
    var best = bestAsset(filteredAssets);
    var lines = String(latest.body || '').split(/\r?\n/).map(function (line) {
      return line.replace(/^#{1,6}\s*/, '').replace(/^[-*+]\s+/, '').replace(/\*\*/g, '').replace(/`/g, '').trim();
    }).filter(function (line) { return line && !/^https?:\/\//.test(line); }).slice(0, 10);
    var changelog = lines.length
      ? '<ul class="changelog">' + lines.map(function (line) { return '<li>' + esc(line) + '</li>'; }).join('') + '</ul>'
      : '<p class="hint">' + t('该版本没有提供更新日志。', 'No release notes provided.') + '</p>';
    var assetRows = filteredAssets.map(function (asset) {
      return assetRow(asset, sameAsset(best, asset));
    }).join('') || '<p class="hint">' + t(totalAssets ? '没有匹配的附件' : '该版本没有可下载的附件。', totalAssets ? 'No matching assets' : 'This release has no assets.') + '</p>';
    var primary;
    if (best) {
      primary = '<button class="btn primary wide" data-act="download-asset" data-name="' + esc(best.name || '') + '" data-url="' + esc(best.url) + '" data-sha="' + esc(best.sha256 || '') + '" data-size="' + esc(best.size || 0) + '">' + ic('download', 17) + (S.detailRelease && S.detailRelease.entryId === card.id ? t('下载该版本', 'Download this release') : t('下载新版本', 'Download latest')) + '</button>';
    } else {
      primary = '<button class="btn ghost wide" disabled>' + ic('download', 17) + t('未找到 Android 附件', 'No Android asset found') + '</button>';
    }
    return '<div class="topbar"><button class="icon-btn" data-back aria-label="' + t('返回', 'Back') + '">' + ic('back') + '</button>' +
      '<span class="tb-title">' + t('项目详情', 'Details') + '</span>' +
      '<button class="icon-btn" data-act="card-menu" aria-label="' + t('更多', 'More') + '">' + ic('more') + '</button></div>' +
      '<div class="card hero-card">' +
      '<div class="hero-top"><span class="tile xl ' + tile.cls + '">' + ic(tile.icon, 26) + '</span>' +
      '<div style="min-width:0"><h2>' + esc(card.name || card.repo) + '</h2><p class="repo">' + esc(card.repo) + '</p></div>' +
      '<button class="icon-btn repo-link" data-act="open-repo" data-url="' + esc('https://github.com/' + card.repo) + '" style="margin-left:auto" aria-label="' + t('在 GitHub 打开仓库', 'Open repository on GitHub') + '">' + ic('external', 16) + '</button></div>' +
      '<p class="desc">' + t('当前版本 ', 'Release ') + '<span class="rel-name">' + esc(latestName) + '</span></p>' +
      '<p class="desc" style="margin-top:4px">' + t('发布于 ', 'published ') + fmtDate(latest.published_at) + (latest.prerelease ? ' · ' + t('预发布', 'Pre-release') : '') + '</p>' +
      '<div class="vers"><div class="vbox"><span class="lbl">' + t('最近下载', 'Downloaded') + '</span><span class="v">' + esc(downloadedShown) + '</span></div>' +
      '<span class="arrow">' + ic('next', 16) + '</span>' +
      '<div class="vbox"><span class="lbl">' + t('当前显示', 'Showing') + '</span><span class="v accent">' + esc(latestTag) + '</span></div></div>' +
      '<div class="acct-actions readme-actions" style="margin-top:10px"><button class="btn ghost sm" data-act="detail-readme" ' + (S.readmeBusy ? 'disabled' : '') + '>' + ic('code', 15) + t('README', 'README') + '</button>' +
      '<button class="btn ghost sm auto-dl ' + (card.subscribed ? 'on' : '') + '" data-act="subscription-config">' + t(card.subscribed ? '自动下载已开启' : '自动下载', card.subscribed ? 'Auto-download on' : 'Auto-download') + '</button>' +
      (card.subscribed ? '<button class="icon-btn" data-act="subscription-check" aria-label="' + t('立即检查更新', 'Check now') + '">' + ic('refresh', 15) + '</button>' : '') + '</div>' +
      primary + '</div>' +
      '<div class="card detail-changelog"><div class="card-head"><h3>' + t('更新日志', 'Changelog') + '</h3><span class="n" style="margin-left:4px;margin-right:auto">' + esc(latestTag) + '</span>' +
      '<button class="icon-btn fold-btn ' + (S.changelogOpen ? 'open' : '') + '" data-act="toggle-changelog" aria-label="' + t(S.changelogOpen ? '收起更新日志' : '展开更新日志', S.changelogOpen ? 'Collapse changelog' : 'Expand changelog') + '">' + ic('next', 15) + '</button></div>' +
      '<div class="changelog-body"' + (S.changelogOpen ? '' : ' hidden') + '>' + changelog + '</div></div>' +
      '<div class="card"><div class="card-head"><h3>' + t('发行附件', 'Assets') + '</h3><span class="n">' + filteredAssets.length + ' ' + t('个文件', 'files') + '</span></div>' +
      assetFilterChips(latest.assets) +
      '<div class="assets">' + assetRows + '</div></div>';
  }

  // ---------- screen: import ----------

  function screenImport() {
    var rows = S.stars ? S.stars.rows : [];
    var langs = [];
    rows.forEach(function (row) { if (row.language && langs.indexOf(row.language) < 0) langs.push(row.language); });
    langs.sort();
    var filtered = rows.filter(function (row) { return S.lang === 'all' || row.language === S.lang; });
    var langChips = '<button class="chip ' + (S.lang === 'all' ? 'on' : '') + '" data-lang="all">' + t('全部', 'All') + '</button>' +
      langs.map(function (lang) { return '<button class="chip ' + (S.lang === lang ? 'on' : '') + '" data-lang="' + esc(lang) + '">' + esc(lang) + '</button>'; }).join('');
    var list = filtered.map(function (row) {
      var checked = S.checked.has(row.id);
      var disabled = row.existing;
      var sub = row.existing ? t('已在应用库', 'Already in library') : (row.description || row.language || '');
      return '<div class="imp-row ' + (disabled ? 'dis' : '') + '" data-check="' + row.id + '">' +
        '<button class="check ' + (checked ? 'on' : '') + '" aria-label="' + t('选择', 'Select') + '">' + (checked ? ic('check', 13) : '') + '</button>' +
        '<span class="imp-main"><b>' + esc(row.name) + '</b><small>' + esc(sub) + '</small></span>' +
        '<span class="imp-side">' + (row.conflict ? '<span class="pill warn">' + t('冲突', 'Conflict') + '</span>' : (typeof row.stars === 'number' ? '★ ' + row.stars : '')) + '</span></div>';
    }).join('');
    var catOptions = S.categories.map(function (cat) {
      return '<option value="' + cat.id + '" ' + (S.importCat === cat.id ? 'selected' : '') + '>' + esc(cat.name) + '</option>';
    }).join('');
    var sticky = S.stars && rows.length
      ? '<div class="sticky-bar"><span class="n">' + t('已选 ', 'Selected ') + S.checked.size + ' ' + t('个', '') + '</span>' +
        (S.categories.length ? selectControl('import-cat', t('导入分类', 'Import category'), S.categories.map(function (cat) { return { value: cat.id, label: cat.name }; }), S.importCat, 'input select-trigger compact-select', 'data-select="import-cat"') : '') +
        '<button class="btn primary" data-act="stars-import" ' + (S.checked.size === 0 || S.starsBusy ? 'disabled' : '') + '>' + t('导入', 'Import') + '</button></div>'
      : '';
    return '<div class="topbar"><button class="icon-btn" data-back aria-label="' + t('返回', 'Back') + '">' + ic('back') + '</button>' +
      '<span class="tb-title">' + t('收藏导入', 'Import Stars') + '</span><span class="pill mut">' + t('预览', 'Preview') + '</span></div>' +
      '<div class="card"><div class="field"><label>' + t('GitHub 用户名或个人主页', 'GitHub username or profile URL') + '</label>' +
      '<input class="input mono" data-input="import-user" value="' + esc(S.importUser) + '" placeholder="lifei6671" autocomplete="off" aria-label="' + t('GitHub 用户名', 'GitHub username') + '"></div>' +
      '<div style="height:10px"></div><button class="btn primary wide" data-act="stars-preview" ' + (S.starsBusy ? 'disabled' : '') + '>' + ic('star', 16) + (S.starsBusy ? t('正在获取…', 'Loading…') : t('预览收藏', 'Preview stars')) + '</button>' +
      ((S.account && (S.account.status === 'connected' || S.account.status === 'session')) ? '<div style="height:8px"></div><button class="btn ghost wide" data-act="stars-mine" ' + (S.starsBusy ? 'disabled' : '') + '>' + ic('star', 16) + t('我的星标', 'My stars') + '</button>' : '') + '</div>' +
      (S.starsError ? '<div class="banner">' + esc(S.starsError) + '</div>' : '') +
      (S.stars ? (
        '<div class="chips">' + langChips + '</div>' +
        '<div class="card-head" style="margin:0"><h3>' + t('收藏 ', 'Stars ') + rows.length + ' ' + t('个', '') + '</h3><span class="n">' + t('按 Star 排序', 'Sorted by stars') + '</span></div>' +
        '<div class="import-list">' + (list || '<div class="card empty"><span>' + t('没有可预览的收藏', 'Nothing to preview') + '</span></div>') + '</div>' +
        (S.starsMore ? '<button class="btn ghost wide" data-act="stars-more" ' + (S.starsBusy ? 'disabled' : '') + '>' + t('加载更多', 'Load more') + '</button>' : '') +
        sticky
      ) : '') +
      '<p class="hint">' + t('只读取公开收藏；已在应用库中的仓库会自动跳过。', 'Only public stars are read; repositories already in the library are skipped.') + '</p>';
  }

  // ---------- screen: query ----------

  function screenQuery() {
    var result = S.queryResult;
    var body = '';
    if (S.queryError) body += '<div class="banner">' + esc(S.queryError) + '</div>';
    if (result) {
      var release = result.release || { assets: [] };
      var assets = filterAssets(release.assets);
      var best = bestAsset(assets);
      var tagOptions = '';
      if (S.queryReleases && S.queryReleases.length) {
        var versionOptions = S.queryReleases.map(function (item) {
          return { value: item.tag, label: item.tag + (item.prerelease ? ' (pre-release)' : '') };
        });
        tagOptions = '<div class="field" style="margin-bottom:10px"><label>' + t('选择版本', 'Version') + '</label>' +
          selectControl('query-tag', t('选择版本', 'Version'), versionOptions, S.queryTag || release.tag, 'input select-trigger', 'data-select="query-tag"') + '</div>';
      }
      var latestStable = null;
      (S.queryReleases || []).forEach(function (item) { if (!latestStable && !item.prerelease) latestStable = item.tag; });
      if (!latestStable && !release.prerelease) latestStable = release.tag;
      var releaseMeta = releaseBadge(release, latestStable, latestStable);
      var queryAdded = S.cards.some(function (c) { return repoKey(c.repo) === repoKey(result.repo); });
      var addButton = latestStable
        ? '<button class="btn ghost sm query-add' + (queryAdded ? ' added' : '') + '" data-act="query-add" ' + (S.queryBusy ? 'disabled' : '') + ' aria-label="' + t(queryAdded ? '已在我的应用中' : '添加到我的应用', queryAdded ? 'Already in My Apps' : 'Add to My Apps') + '">' +
          ic(queryAdded ? 'check' : 'plus', 14) + (queryAdded ? t('已添加', 'Added') : t('添加', 'Add')) + '</button>'
        : '';
      var lines = String(release.body || '').split(/\r?\n/).map(function (line) {
        return line.replace(/^#{1,6}\s*/, '').replace(/^[-*+]\s+/, '').replace(/\*\*/g, '').replace(/`/g, '').trim();
      }).filter(function (line) { return line && !/^https?:\/\//.test(line); }).slice(0, 10);
      var changelog = lines.length
        ? '<ul class="changelog">' + lines.map(function (line) { return '<li>' + esc(line) + '</li>'; }).join('') + '</ul>'
        : '<p class="hint">' + t('该版本没有提供更新日志。', 'No release notes provided.') + '</p>';
      body += '<div class="query-result"><div class="card result query-card"><div class="res-head"><div style="min-width:0;flex:1"><p class="repo-name">' + esc(result.repo) + '</p>' +
        '<div class="rel-name-row"><span class="rel-name">' + esc(release.name || release.tag || '—') + '</span></div>' +
        '<p class="rel-date">' + esc((release.tag || '—') + ' · ' + t('发布于 ', 'published ') + fmtDate(release.published_at)) + '</p></div>' +
        '<div class="res-side"><span class="pill ' + releaseMeta.cls + '">' + esc(releaseMeta.label) + '</span>' + addButton + '</div></div>' +
        '<div class="query-head-fixed">' + tagOptions + assetFilterChips(release.assets) + '</div>' +
        '<div class="query-scroll"><div class="assets">' + (assets.map(function (asset) { return assetRow(asset, sameAsset(best, asset)); }).join('') || '<p class="hint">' + t('没有匹配的附件', 'No matching assets') + '</p>') + '</div>' +
        '<div class="query-changelog"><div class="card-head"><h3>' + t('更新日志', 'Changelog') + '</h3><span class="n">' + esc(release.tag || '—') + '</span></div>' + changelog + '</div></div></div></div>';
    }
    var recent = '';
    if (!result && S.recent && S.recent.length) {
      var limit = S.recentOpen ? 30 : 10;
      var chips = S.recent.slice(0, limit).map(function (item) {
        return '<button class="chip" data-recent="' + esc(item) + '">' + esc(item) + '</button>';
      }).join('');
      if (!S.recentOpen && S.recent.length > 10) {
        chips += '<button class="chip recent-more" data-act="recent-more" aria-label="' + t('展开更多历史', 'Show more history') + '">…</button>';
      }
      recent = '<div class="recent' + (S.recentOpen ? ' expanded' : '') + '"><span class="lbl">' + t('最近', 'Recent') + '</span>' + chips + '</div>';
    }
    return '<div class="head-row"><div><h1>' + t('版本查询', 'Release Query') + '</h1><p class="sub">' + t('粘贴仓库地址或 owner/repo，自动匹配 Android 附件', 'Paste a repository URL or owner/repo to find the right asset') + '</p></div></div>' +
      '<div class="query-row"><label class="search">' + ic('search', 17) + '<input class="mono" data-input="query" value="' + esc(S.queryInput) + '" placeholder="localsend/localsend" autocomplete="off" aria-label="' + t('仓库', 'Repository') + '"></label>' +
      '<button class="btn primary" data-act="query" style="height:42px" ' + (S.queryBusy ? 'disabled' : '') + '>' + (S.queryBusy ? t('查询中…', 'Querying…') : t('查询', 'Query')) + '</button></div>' +
      recent +
      (body || '<div class="card empty"><span class="tile net">' + ic('search', 22) + '</span><b>' + t('查询公开仓库的最新版本', 'Look up the latest release') + '</b><span>' + t('结果来自 GitHub 官方发布接口，只展示公开附件。', 'Results come from official GitHub releases and only show public assets.') + '</span></div>');
  }

  // ---------- screen: downloads ----------

  function stateLabel(state) {
    switch (state) {
      case 'Queued': return t('排队中', 'Queued');
      case 'Resolving': return t('解析中', 'Resolving');
      case 'Downloading': return t('下载中', 'Downloading');
      case 'Verifying': return t('校验中', 'Verifying');
      case 'Finalizing': return t('收尾中', 'Finalizing');
      case 'Paused': return t('已暂停', 'Paused');
      case 'Completed': return t('已完成', 'Done');
      case 'Failed': return t('失败', 'Failed');
      case 'Canceled': return t('已取消', 'Canceled');
      default: return state || '—';
    }
  }

  function checksumFailed(task) {
    return !!(task && task.state === 'Failed' && /sha-?256|checksum|verification|integrity|digest/i.test(String(task.error || '')));
  }

  function verifyBadge(task) {
    if (!task) return { cls: 'mut', label: '' };
    if (task.state === 'Failed') {
      return checksumFailed(task) ? { cls: 'err', label: t('校验失败', 'Checksum failed') } : { cls: 'err', label: t('下载失败', 'Failed') };
    }
    if (task.state === 'Canceled') return { cls: 'mut', label: t('已取消', 'Canceled') };
    if (task.verified) return { cls: 'ok', label: t('校验通过', 'Verified') };
    return { cls: 'warn', label: t('未校验', 'Unverified') };
  }

  function completionCard(task) {
    var badge = verifyBadge(task);
    var ok = task.state === 'Completed';
    var detail = ok
      ? fmtSize(task.size || task.committed) + ' · ' + t('已保存到下载目录', 'Saved to Downloads')
      : (task.error ? friendlyError(new Error(task.error)) : stateLabel(task.state));
    return '<div class="done completion-card"><span class="' + (ok ? 'ok-ic' : 'x-ic') + '">' + ic(ok ? 'check' : 'x', 15) + '</span>' +
      '<span class="d-main"><span class="name">' + esc(task.name) + '</span><small>' + esc(detail) + '</small></span>' +
      '<span class="verify-badge ' + badge.cls + '">' + esc(badge.label) + '</span></div>';
  }

  function taskPercent(task) {
    if (!task.size || task.size <= 0) return null;
    var pct = Math.floor((task.committed || 0) * 100 / task.size);
    if (!isFinite(pct)) return null;
    return Math.max(0, Math.min(100, pct));
  }

  function taskCard(task) {
    var pct = taskPercent(task);
    var paused = task.state === 'Paused';
    var pctText = pct === null ? stateLabel(task.state) : pct + '%';
    var left = task.bytes_per_second > 0 ? fmtSpeed(task.bytes_per_second) : stateLabel(task.state);
    var right = task.size > 0
      ? t('已下载 ', '') + fmtSize(task.committed) + ' / ' + fmtSize(task.size)
      : (task.committed > 0 ? fmtSize(task.committed) : '');
    return '<div class="task ' + (paused ? 'paused' : '') + '">' +
      '<div class="task-top"><span class="name">' + esc(task.name) + '</span><span class="pct">' + esc(pctText) + '</span></div>' +
      '<div class="progress ' + (pct === null && !paused ? 'indet' : '') + '"><span class="fill" style="width:' + (pct === null ? 35 : pct) + '%"></span><span class="ticks"></span></div>' +
      '<div class="task-meta"><span>' + esc(left) + '</span><span>' + esc(right) + '</span></div>' +
      '<div class="task-actions">' +
      (paused
        ? '<button class="btn ghost" data-act="task-resume" data-id="' + esc(task.id) + '">' + ic('download', 15) + t('继续', 'Resume') + '</button>'
        : '<button class="btn ghost" data-act="task-pause" data-id="' + esc(task.id) + '">' + ic('pause', 15) + t('暂停', 'Pause') + '</button>') +
      '<button class="btn ghost danger" data-act="task-cancel" data-id="' + esc(task.id) + '">' + t('取消', 'Cancel') + '</button></div></div>';
  }

  function screenDownloads() {
    var active = S.tasks.filter(function (task) { return ['Queued', 'Resolving', 'Downloading', 'Verifying', 'Finalizing'].indexOf(task.state) >= 0; });
    var paused = S.tasks.filter(function (task) { return task.state === 'Paused'; });
    var completion = S.completion && S.completion.task ? S.completion.task : null;
    var historyCount = S.tasks.filter(function (task) { return task.state === 'Completed' || task.state === 'Failed' || task.state === 'Canceled'; }).length;
    active.sort(function (a, b) { return String(b.created_at || '').localeCompare(String(a.created_at || '')); });
    var html = '<div class="head-row"><div><h1>' + t('下载任务', 'Downloads') + '</h1><p class="sub">' +
      active.length + ' ' + t('个进行中', 'active') + ' · ' + paused.length + ' ' + t('个已暂停', 'paused') + '</p></div>' +
      '<button class="icon-btn" data-go="history" aria-label="' + t('下载历史', 'Download history') + '">' + ic('history', 18) + '</button></div>';
    if (!active.length && !paused.length && !completion) {
      html += '<div class="card empty"><span class="tile net">' + ic('download', 22) + '</span><b>' + t('暂无进行中的下载', 'No active downloads') + '</b><span>' +
        (historyCount ? t('已有 ' + historyCount + ' 条下载历史', historyCount + ' history items') : t('从版本查询或项目详情选择附件即可开始下载，完成后自动保存到系统下载目录。', 'Pick an asset from query or details to start. Finished files are saved to Downloads.')) +
        '</span>' + (historyCount ? '<button class="btn ghost" data-go="history">' + ic('history', 15) + t('查看下载历史', 'View history') + '</button>' : '<button class="btn primary" data-tab="query">' + ic('search', 15) + t('去查询版本', 'Find a release') + '</button>') + '</div>';
      return html;
    }
    if (completion) {
      html += '<div class="section-lbl">' + t('校验结果', 'Result') + '</div>' + completionCard(completion);
    }
    active.forEach(function (task) { html += taskCard(task); });
    if (paused.length) {
      html += '<div class="section-lbl">' + t('已暂停', 'Paused') + '</div>';
      paused.forEach(function (task) { html += taskCard(task); });
    }
    html += '<p class="hint">' + t('下载先写入应用私有目录，完成后自动复制到「下载/GitHub Downloader」；后台下载由系统前台服务承载。', 'Files are staged privately and copied to Download/GitHub Downloader when complete.') + '</p>';
    return html;
  }

  function screenHistory() {
    var holding = S.completion && S.completion.task ? S.completion.task.id : '';
    var completed = S.tasks.filter(function (task) { return task.state === 'Completed' && task.id !== holding; });
    var failed = S.tasks.filter(function (task) { return (task.state === 'Failed' || task.state === 'Canceled') && task.id !== holding; });
    completed.sort(function (a, b) { return String(b.created_at || '').localeCompare(String(a.created_at || '')); });
    failed.sort(function (a, b) { return String(b.created_at || '').localeCompare(String(a.created_at || '')); });
    var html = '<div class="topbar"><button class="icon-btn" data-back aria-label="' + t('返回', 'Back') + '">' + ic('back') + '</button>' +
      '<span class="tb-title">' + t('下载历史', 'Download history') + '</span>' +
      (completed.length ? '<button class="icon-btn" data-act="tasks-clear" aria-label="' + t('清除已完成', 'Clear completed') + '">' + ic('trash', 17) + '</button>' : '') + '</div>';
    if (!completed.length && !failed.length) {
      return html + '<div class="card empty"><span class="tile net">' + ic('history', 22) + '</span><b>' + t('暂无下载历史', 'No download history') + '</b><span>' + t('完成、失败或取消的任务会保留在这里。', 'Completed, failed and canceled tasks appear here.') + '</span></div>';
    }
    if (completed.length) {
      html += '<div class="section-lbl">' + t('已完成', 'Completed') + '</div>';
      completed.forEach(function (task) {
        var digest = task.final_sha256 || '';
        var badge = verifyBadge(task);
        var mark = task.verified ? t('SHA-256 已校验', 'SHA-256 verified') : t('未校验（已计算 SHA-256）', 'Unverified (SHA-256 computed)');
        var digestText = digest ? ' · ' + digest : '';
        html += '<div class="done"><span class="ok-ic">' + ic('check', 15) + '</span>' +
          '<span class="d-main"><span class="name">' + esc(task.name) + '</span><small>' + esc(fmtSize(task.size || task.committed) + ' · ' + mark + digestText) + '</small></span>' +
          '<span class="verify-badge ' + badge.cls + '">' + esc(badge.label) + '</span></div>';
      });
    }
    if (failed.length) {
      html += '<div class="section-lbl">' + t('失败与已取消', 'Failed & canceled') + '</div>';
      failed.forEach(function (task) {
        var badge = verifyBadge(task);
        html += '<div class="fail"><span class="x-ic">' + ic('x', 15) + '</span>' +
          '<span class="d-main"><span class="name">' + esc(task.name) + '</span><small>' + esc(task.error ? friendlyError(new Error(task.error)) : stateLabel(task.state)) + '</small></span>' +
          '<span class="verify-badge ' + badge.cls + '">' + esc(badge.label) + '</span>' +
          (task.state === 'Failed' ? '<button class="btn ghost sm" data-act="task-resume" data-id="' + esc(task.id) + '">' + t('重试', 'Retry') + '</button>' : '') + '</div>';
      });
    }
    return html;
  }

  // ---------- screen: settings ----------

  function switchRow(key, title, sub, on, attrs) {
    return '<button class="set-row" ' + (attrs ? attrs + ' ' : '') + 'data-switch="' + key + '"><span class="s-main"><b>' + esc(title) + '</b><small>' + esc(sub) + '</small></span>' +
      '<span class="switch ' + (on ? 'on' : '') + '"><i></i></span></button>';
  }

  function setRow(act, title, sub, val) {
    return '<button class="set-row" data-act="' + act + '"><span class="s-main"><b>' + esc(title) + '</b><small>' + esc(sub) + '</small></span>' +
      '<span class="val">' + esc(val) + '</span><span class="chev">' + ic('next', 15) + '</span></button>';
  }

  function staticRow(title, sub, val) {
    return '<div class="set-row static"><span class="s-main"><b>' + esc(title) + '</b>' + (sub ? '<small>' + esc(sub) + '</small>' : '') + '</span><span class="val">' + esc(val) + '</span></div>';
  }

  function maxActiveLabel(value) {
    return value === 0 ? t('不限', 'Unlimited') : value + ' ' + t('个', '');
  }

  function bandwidthLabel(value) {
    return !value ? t('不限', 'Unlimited') : (value / 1048576).toFixed(value % 1048576 === 0 ? 0 : 1) + ' MB/s';
  }

  function refreshLabel(value) {
    switch (value) {
      case 0: return t('手动', 'Manual');
      case 30: return t('30 分钟', '30 min');
      case 60: return t('每小时', 'Hourly');
      case 360: return t('6 小时', '6 hours');
      default: return value + ' min';
    }
  }

  function themeLabel(value) {
    switch (value) {
      case 'theme_light': return t('浅色', 'Light');
      case 'theme_dark': return t('深色', 'Dark');
      default: return t('跟随系统', 'System');
    }
  }

  function languageLabel(value) {
    return value === 'en' ? 'English' : '简体中文';
  }

  function segmentsLabel(value) {
    return Number(value) <= 1 ? t('单连接', 'Single') : value + ' ' + t('连接', 'connections');
  }

  function cacheHoursLabel(value) {
    var n = Number(value);
    if (n === 168) return t('7 天', '7 days');
    if (n === 24) return t('24 小时', '24 hours');
    return n + t(' 小时', ' hours');
  }

  function storageRow(label, key, sub) {
    var bytes = S.storage ? Number(S.storage[key] || 0) : 0;
    var busy = S.storageBusy === key;
    return '<div class="set-row static storage-row"><span class="s-main"><b>' + esc(label) + '</b><small>' + esc(sub) + '</small></span>' +
      '<span class="val">' + esc(S.storage ? fmtSize(bytes) : '…') + '</span>' +
      '<button class="btn ghost sm" data-act="storage-clear" data-group="' + key + '" ' + (S.storageBusy || !S.storage || !bytes ? 'disabled' : '') + '>' +
      (busy ? t('清理中…', 'Clearing…') : t('清理', 'Clear')) + '</button></div>';
  }

  function backupRow(act, title, sub, busyKey) {
    var busy = S.backupBusy === busyKey;
    return '<button class="set-row" data-act="' + act + '" ' + (S.backupBusy ? 'disabled' : '') + '><span class="s-main"><b>' + esc(title) + '</b><small>' + esc(sub) + '</small></span>' +
      (busy ? '<span class="val">' + t('处理中…', 'Working…') + '</span>' : '<span class="chev">' + ic('next', 15) + '</span>') + '</button>';
  }

  function backupGroup() {
    var wd = S.webdav || {};
    var configured = !!wd.url;
    var html = '<div class="group"><div class="group-h">' + t('备份与恢复', 'Backup & restore') + '</div>' +
      backupRow('backup-export', t('导出备份', 'Export backup'), t('将设置、分类、应用与订阅保存为 JSON 文件', 'Save settings, categories, apps and subscriptions as JSON'), 'export') +
      backupRow('backup-import', t('导入备份', 'Import backup'), t('从本地文件选择备份并预览', 'Choose a local backup file and preview it'), 'import') +
      '<button class="set-row" data-act="backup-webdav" ' + (S.backupBusy ? 'disabled' : '') + '><span class="s-main"><b>' + t('WebDAV 备份', 'WebDAV backup') + '</b><small>' + t('配置服务器与远端备份路径', 'Configure server and remote backup path') + '</small></span>' +
      '<span class="val">' + (configured ? t('已配置', 'Configured') : t('未配置', 'Not set')) + '</span><span class="chev">' + ic('next', 15) + '</span></button>';
    if (configured) {
      html += '<div class="acct-actions backup-actions">' +
        '<button class="btn ghost sm" data-act="backup-webdav-upload" ' + (S.backupBusy ? 'disabled' : '') + '>' + ic('download', 15) + (S.backupBusy === 'upload' ? t('上传中…', 'Uploading…') : t('上传到 WebDAV', 'Upload to WebDAV')) + '</button>' +
        '<button class="btn ghost sm" data-act="backup-webdav-download" ' + (S.backupBusy ? 'disabled' : '') + '>' + ic('refresh', 15) + (S.backupBusy === 'download' ? t('下载中…', 'Downloading…') : t('从 WebDAV 下载', 'Download from WebDAV')) + '</button></div>';
    }
    return html + '</div>';
  }

  function selectRow(key, title, sub, value, options) {
    return '<div class="set-row"><span class="s-main"><b>' + esc(title) + '</b><small>' + esc(sub) + '</small></span>' +
      selectControl('settings-' + key, title, options, value, 'set-select', 'data-select-setting="' + esc(key) + '"') + '</div>';
  }

  function updateBox() {
    if (!S.update && !S.updatePath && !S.updateError && !S.updateBusy) return '';
    var html = '<div class="update-box">';
    if (S.updateBusy) html += '<div class="u-line"><span>' + t('正在处理更新…', 'Working on update…') + '</span></div>';
    if (S.updateError) html += '<div class="banner">' + esc(S.updateError) + '</div>';
    if (S.update) {
      html += '<div class="u-line"><span>' + t('最新版本', 'Latest') + '</span><b class="mono">' + esc(S.update.tag || '—') + '</b></div>';
      if (S.update.has_update) {
        html += '<div class="u-line"><span>' + t('当前版本', 'Current') + '</span><span class="mono">' + esc(S.update.current) + '</span></div>';
      } else {
        html += '<div class="u-line"><span>' + t('状态', 'Status') + '</span><span>' + t('已是最新', 'Up to date') + '</span></div>';
      }
      if (S.update.has_asset) {
        html += '<div class="u-line"><span class="fname">' + esc(S.update.name) + '</span><span>' + esc(fmtSize(S.update.size)) + '</span></div>';
        html += '<button class="btn primary wide" data-act="update-download" ' + (S.updateBusy ? 'disabled' : '') + '>' + ic('download', 16) + (S.updatePath ? t('重新下载更新', 'Download again') : t('下载并安装更新', 'Download update')) + '</button>';
      } else {
        html += '<p class="hint">' + t('该版本没有提供 APK 附件，请到仓库发布页查看。', 'This release has no APK asset.') + '</p>';
      }
    }
    if (S.updatePath) {
      html += '<button class="btn ghost wide" data-act="update-install">' + ic('rocket', 16) + t('安装已下载的更新', 'Install downloaded update') + '</button>';
    }
    html += '</div>';
    return html;
  }

  function accountStatusText(status) {
    switch (status) {
      case 'unconfigured': return t('未登录', 'Not signed in');
      case 'disconnected': return t('未登录', 'Not signed in');
      case 'authorizing': case 'exchanging': return t('等待浏览器授权…', 'Waiting for browser authorization…');
      case 'connected': return t('已登录 GitHub', 'Signed in to GitHub');
      case 'refreshing': return t('正在刷新登录状态…', 'Refreshing session…');
      case 'session': return t('临时登录（仅本次运行有效）', 'Session sign-in (this run only)');
      case 'reauth': return t('登录已失效，需要重新登录', 'Session expired, sign in again');
      case 'storage': return t('凭证存储异常', 'Credential storage error');
      default: return status || t('未知状态', 'Unknown state');
    }
  }

  function accountGroup() {
    var acc = S.account || { status: 'unconfigured' };
    var oa = S.oauth || { configured: false };
    var connected = acc.status === 'connected' || acc.status === 'session';
    var html = '<div class="group"><div class="group-h">' + t('GitHub 账号', 'GitHub account') + '</div>';
    var sub = '';
    if (acc.status === 'storage') sub = t('系统凭证库暂时不可用，请重试或重新登录', 'Credential store unavailable; retry or sign in again');
    else if (acc.status === 'reauth') sub = t('上次登录凭据已失效，请重新登录', 'Saved credentials expired; sign in again');
    else if (S.accountBusy) sub = S.accountBusy === 'token' ? t('正在验证令牌…', 'Validating token…') : t('请在浏览器完成授权后返回应用', 'Finish authorization in the browser, then return');
    else if (acc.login) sub = '@' + acc.login + (acc.token ? ' · ' + t('PAT 令牌', 'PAT') : '');
    else if (!oa.configured) sub = t('OAuth 应用未配置；可使用 PAT 令牌登录', 'OAuth App not configured; a PAT works too');
    else sub = accountStatusText(acc.status);
    html += '<div class="set-row"><span class="s-main"><b>' + esc(accountStatusText(acc.status)) + '</b><small>' + esc(sub) + '</small></span></div>';
    if (acc.pending_login) {
      html += '<div class="set-row"><span class="s-main"><b>' + t('待确认切换账号', 'Pending account switch') + '</b><small>@' + esc(acc.pending_login) + t(' 与当前账号不同', ' differs from the current account') + '</small></span></div>' +
        '<div class="acct-actions"><button class="btn primary sm" data-act="account-accept">' + t('切换到该账号', 'Switch to this account') + '</button>' +
        '<button class="btn ghost sm" data-act="account-cancel">' + t('取消', 'Cancel') + '</button></div>';
    } else if (S.accountBusy) {
      html += '<div class="acct-actions"><button class="btn primary sm" disabled>' + (S.accountBusy === 'token' ? t('正在验证令牌…', 'Validating token…') : t('等待浏览器授权…', 'Waiting for browser…')) + '</button>' +
        '<button class="btn ghost sm" data-act="account-cancel">' + t('取消', 'Cancel') + '</button></div>';
    } else if (connected) {
      html += '<div class="acct-actions"><button class="btn ghost sm" data-act="account-manage">' + (acc.token ? t('管理令牌', 'Manage token') : t('管理授权', 'Manage access')) + '</button>' +
        (acc.token ? '<button class="btn ghost sm" data-act="account-token">' + t('更换令牌', 'Replace token') + '</button>' : '') +
        '<button class="btn ghost sm danger" data-act="account-disconnect">' + t('退出登录', 'Sign out') + '</button>' +
        '<button class="btn ghost sm" data-act="oauth-config">' + t('OAuth 应用', 'OAuth App') + '</button></div>';
    } else {
      html += '<div class="acct-actions">' +
        (oa.configured
          ? '<button class="btn primary sm" data-act="account-login">' + t(acc.status === 'reauth' ? '重新登录' : '登录 GitHub', acc.status === 'reauth' ? 'Sign in again' : 'Sign in with GitHub') + '</button>'
          : '<button class="btn ghost sm" data-act="oauth-config">' + t('配置 OAuth 应用', 'Configure OAuth App') + '</button>') +
        '<button class="btn ' + (oa.configured ? 'ghost' : 'primary') + ' sm" data-act="account-token">' + t('使用 PAT 令牌登录', 'Sign in with a PAT') + '</button></div>';
    }
    html += '</div>';
    return html;
  }

  function openTokenSheet() {
    openSheet('<h3 class="sheet-title">' + t('使用 PAT 令牌登录', 'Sign in with a PAT') + '</h3>' +
      '<div class="sheet-body"><div class="field"><label>' + t('Personal access token', 'Personal access token') + '</label>' +
      '<input class="input mono" id="pat-token" type="password" autocomplete="off" spellcheck="false" placeholder="ghp_…"></div>' +
      '<p class="hint">' + t('在 GitHub → Settings → Developer settings → Personal access tokens 创建。classic 令牌无需勾选任何权限；fine-grained 令牌只读公开仓库即可。令牌仅保存在本机 Android Keystore。', 'Create one under GitHub → Settings → Developer settings → Personal access tokens. A classic token needs no scopes; a fine-grained token only needs public read access. The token stays in the Android Keystore on this device.') + '</p></div>' +
      '<div class="sheet-actions"><button class="btn ghost" data-sheet-close>' + t('取消', 'Cancel') + '</button>' +
      '<button class="btn primary" data-sheet-action="token-save">' + t('保存并登录', 'Save & sign in') + '</button></div>');
  }

  function catalogGroup() {
    var sources = (S.catalog && S.catalog.sources) || [];
    var html = '<div class="group"><div class="group-h">' + t('软件目录', 'Software catalog') + '</div>' +
      '<button class="set-row" data-act="catalog-add"><span class="s-main"><b>' + t('添加软件目录', 'Add software catalog') + '</b><small>' + t('浏览并导入目录中的软件', 'Browse and import packages from a catalog') + '</small></span><span class="chev">' + ic('next', 15) + '</span></button>';
    sources.forEach(function (src) {
      html += '<div class="set-row static"><span class="s-main"><b>' + esc(src.name || ('#' + src.id)) + '</b><small>' + esc(src.reason || ((src.packages || []).length + t(' 个软件', ' packages'))) + '</small></span><span class="val">' + (src.local ? t('本地', 'Local') : 'r' + src.revision) + '</span></div>';
      (src.packages || []).slice(0, 30).forEach(function (pkg) {
        html += '<button class="set-row" data-act="catalog-add-app" data-source="' + pkg.source_id + '" data-package="' + esc(pkg.package_id) + '" data-hash="' + esc(pkg.hash) + '"><span class="s-main"><b>' + esc(pkg.name || pkg.package_id) + '</b><small>' + esc(pkg.repo + (pkg.release_tag ? ' · ' + pkg.release_tag : '')) + '</small></span><span class="val">' + t('添加', 'Add') + '</span></button>';
      });
    });
    return html + '</div>';
  }

  function maintenanceSummary(m) {
    if (!m || !m.enabled) {
      return t('已暂停 · 开启任一自动检查后恢复', 'Paused · enable either auto check');
    }
    var parts = [m.running ? t('运行中', 'Active') : t('启动中', 'Starting')];
    parts.push(t('上次 ', 'last ') + (m.last_at ? fmtWhen(m.last_at) : t('尚未检查', 'Never')));
    parts.push(t('下次 ', 'next ') + (m.next_at ? fmtWhen(m.next_at) : '—'));
    if (!m.notifications) parts.push(t('通知未授权', 'notifications off'));
    return parts.join(' · ');
  }

  function screenSettings() {
    var s = S.settings;
    var html = '<div class="head-row"><div><h1>' + t('设置', 'Settings') + '</h1><p class="sub">' + t('下载、网络与外观', 'Downloads, network and appearance') + '</p></div></div>';
    html += accountGroup();
    var opts = s.options || {};
    var m = S.maintenance || {};
    html += '<div class="group"><div class="group-h">' + t('后台', 'Background') + '</div>' +
      '<button class="set-row" data-go="maintenance"><span class="s-main"><b>' + t('后台检查服务', 'Background check service') + '</b><small>' + esc(maintenanceSummary(m)) + '</small></span><span class="val">' + (m.enabled ? t('查看/设置', 'Open') : t('已暂停', 'Paused')) + '</span><span class="chev">' + ic('next', 15) + '</span></button>' +
      '</div>';
    html += '<div class="group"><div class="group-h">' + t('下载与应用', 'Downloads & apps') + '</div>' +
      staticRow(t('保存位置', 'Save location'), t('系统下载目录', 'Public Downloads'), '下载/GitHub Downloader') +
      selectRow('max_active', t('同时下载', 'Parallel downloads'), t('最多并行任务数', 'Maximum active tasks'), s.max_active, (opts.max_active || [2, 3, 0]).map(function (v) { return { value: v, label: maxActiveLabel(v) }; })) +
      selectRow('max_bytes_per_second', t('下载限速', 'Bandwidth limit'), t('0 表示不限速', 'Unlimited when off'), s.max_bytes_per_second, [0, 1048576, 2097152, 5242880].map(function (v) { return { value: v, label: bandwidthLabel(v) }; })) +
      selectRow('segments', t('分片连接数', 'Range connections'), t('大文件多连接下载', 'Parallel ranges for large files'), s.segments || 4, (opts.segments || [1, 2, 4, 8]).map(function (v) { return { value: v, label: segmentsLabel(v) }; })) +
      switchRow('include', t('包含预发布版', 'Include pre-releases'), t('跟踪 beta 与 rc 版本', 'Track beta and rc releases'), s.include_prereleases) +
      '</div>';
    html += '<div class="group"><div class="group-h">' + t('网络', 'Network') + '</div>' +
      switchRow('mapping', t('官方 IP 优选', 'Official IP mapping'), t('HelloGitHub 映射 · 系统 DNS 兜底', 'HelloGitHub mapping with system DNS fallback'), s.mapping) +
      switchRow('fallback', t('下载线路兜底', 'Download route fallback'), t('直连与 IP 优选失败后尝试线路', 'Try download routes after direct and IP mapping fail'), s.fallback) +
      '<button class="set-row" data-go="addresses"><span class="s-main"><b>' + t('IP 地址库', 'IP address library') + '</b><small>' + t('手动 IP、本机自动优选与各域名当前候选', 'Manual IPs, local selection and active candidates per host') + '</small></span><span class="val">' + t('管理', 'Manage') + '</span><span class="chev">' + ic('next', 15) + '</span></button>' +
      '<button class="set-row" data-go="routes"><span class="s-main"><b>' + t('下载线路与资源顺序', 'Download routes & asset order') + '</b><small>' + t('中转开关、测速排序与附件获取顺序', 'Relay switches, probing, order and asset route sequence') + '</small></span><span class="val">' + (function () { var list = s.relays || []; var on = list.filter(function (r) { return r.enabled; }).length; return on + '/' + list.length; })() + '</span><span class="chev">' + ic('next', 15) + '</span></button>' +
      '<button class="set-row" data-act="custom-mirrors"><span class="s-main"><b>' + t('GitHub 镜像（查询/浏览）', 'GitHub mirrors (browse/query)') + '</b><small>' + t('直连失败时使用，不用于下载文件', 'Used when direct metadata fails; never for file downloads') + '</small></span><span class="val">' + ((s.custom_mirrors && s.custom_mirrors.length) ? (s.custom_mirrors.length + t(' 个', '')) : t('未设置', 'None')) + '</span><span class="chev">' + ic('next', 15) + '</span></button>' +
      (s.doh || []).map(function (d, i) { return switchRow('doh', 'DoH · ' + d.name, t('本机 IP 检测可独立开关', 'Independent switch for local IP checks'), d.enabled, 'data-index="' + i + '"'); }).join('') +
      selectRow('refresh_minutes', t('映射刷新频率', 'Mapping refresh'), t('官方 IP 映射的更新周期', 'How often the IP mapping refreshes'), s.refresh_minutes, (opts.refresh_minutes || [0, 30, 60, 360]).map(function (v) { return { value: v, label: refreshLabel(v) }; })) +
      '<button class="set-row" data-go="diagnostics"><span class="s-main"><b>' + t('网络诊断', 'Network diagnostics') + '</b><small>' + t('GitHub API、DoH、IP 优选与下载线路', 'GitHub API, DoH, IP mapping and download routes') + '</small></span><span class="chev">' + ic('next', 15) + '</span></button>' +
      '</div>';
    html += catalogGroup();
    html += '<div class="group"><div class="group-h">' + t('外观', 'Appearance') + '</div>' +
      selectRow('theme', t('主题', 'Theme'), t('浅色、深色或跟随系统', 'Light, dark or system'), s.theme, (opts.themes || ['theme_system', 'theme_light', 'theme_dark']).map(function (v) { return { value: v, label: themeLabel(v) }; })) +
      selectRow('language', t('语言', 'Language'), t('界面显示语言', 'Interface language'), s.language, (opts.languages || ['zh-Hans', 'en']).map(function (v) { return { value: v, label: languageLabel(v) }; })) +
      '</div>';
    html += '<div class="group"><div class="group-h">' + t('数据与日志', 'Data & logs') + '</div>' +
      selectRow('project_cache_hours', t('项目缓存时长', 'Project cache duration'), t('项目信息、README 与版本列表的本地缓存有效期', 'How long project info, README and release lists stay cached'), s.project_cache_hours || 12, (opts.project_cache_hours || [3, 6, 12, 24, 168]).map(function (v) { return { value: v, label: cacheHoursLabel(v) }; })) +
      storageRow(t('项目缓存', 'Project cache'), 'project', t('项目信息、README 与发行记录', 'Project info, README and release records')) +
      storageRow(t('网络缓存', 'Network cache'), 'network', t('Hosts、路由偏好与诊断结果', 'Hosts, route preferences and diagnostics')) +
      storageRow(t('图标缓存', 'Icon cache'), 'icons', t('应用分类图标', 'Category icons')) +
      storageRow(t('日志', 'Logs'), 'logs', t('应用运行日志', 'Application logs')) +
      '</div>';
    html += backupGroup();
    html += '<div class="group"><div class="group-h">' + t('关于', 'About') + '</div>' +
      staticRow(t('版本', 'Version'), 'arm64-v8a', 'v' + s.version + ' · arm64') +
      '<button class="set-row" data-act="update-check"><span class="s-main"><b>' + t('检查更新', 'Check for updates') + '</b><small>' + t('应用内下载并安装 APK', 'Download and install APK in app') + '</small></span>' +
      (S.updateBusy ? '<span class="val">' + t('检查中…', 'Checking…') + '</span>' : '<span class="chev">' + ic('next', 15) + '</span>') + '</button>' +
      updateBox() +
      staticRow(t('GitHub 仓库', 'GitHub repository'), s.repo || '', '') +
      '</div>';
    html += '<p class="hint">' + t('应用只优化自身对 GitHub 公开资源的请求，不修改系统 DNS、Hosts、代理或其他应用流量。', 'Only this app\'s GitHub requests are optimized; system DNS, hosts and proxy stay untouched.') + '</p>';
    return html;
  }

  // ---------- screen: background check service ----------

  function maintenanceNavRow(act, title, sub, val) {
    return '<button class="set-row" data-act="' + act + '"><span class="s-main"><b>' + esc(title) + '</b><small>' + esc(sub) + '</small></span><span class="val">' + esc(val) + '</span><span class="chev">' + ic('next', 15) + '</span></button>';
  }

  function screenMaintenance() {
    var m = S.maintenance || {};
    var s = S.settings;
    var opts = s.options || {};
    var html = '<div class="topbar"><button class="icon-btn" data-back aria-label="' + t('返回', 'Back') + '">' + ic('back') + '</button><span class="tb-title">' + t('后台检查服务', 'Background check service') + '</span></div>';
    html += '<div class="group"><div class="group-h">' + t('运行状态', 'Status') + '</div>' +
      staticRow(t('服务状态', 'Service'), m.running ? t('前台服务运行中', 'Foreground service running') : t('尚未启动', 'Not running'), m.enabled ? t('已启用', 'Enabled') : t('已暂停', 'Paused')) +
      staticRow(t('上次检查', 'Last check'), '', m.last_at ? fmtWhen(m.last_at) : t('尚未检查', 'Never')) +
      staticRow(t('下次检查', 'Next check'), '', m.next_at ? fmtWhen(m.next_at) : '—') +
      maintenanceNavRow('maintenance-recents', t('从最近任务隐藏', 'Hide from recents'), t('默认开启：多任务中看不到应用，也就无法划掉', 'On by default: hidden from recents, so it cannot be swiped away'), m.hide_recents ? t('已开启', 'On') : t('已关闭', 'Off')) +
      '</div>';
    html += '<div class="group"><div class="group-h">' + t('检查计划', 'Check schedule') + '</div>' +
      switchRow('auto', t('自动检查应用更新', 'Auto check app updates'), t('按计划在后台检查已添加项目', 'Check tracked apps in the background'), s.auto) +
      selectRow('check_hours', t('应用更新检查周期', 'App update check interval'), t('自动检查我的应用内应用新版本的间隔', 'How often tracked apps are checked for new versions'), s.check_hours || 12, (opts.check_hours || [6, 12, 24]).map(function (v) { return { value: v, label: cacheHoursLabel(v) }; })) +
      switchRow('app_update', t('自动检测应用自身更新', 'Auto detect app updates'), t('后台发现新版时提示，不自动安装', 'Notify when a new app version exists'), s.auto_app_update) +
      '</div>';
    html += '<div class="group"><div class="group-h">' + t('保活与权限', 'Keep-alive & permissions') + '</div>' +
      maintenanceNavRow('maintenance-notifications', t('通知权限', 'Notification permission'), t('显示常驻通知与更新提醒', 'Show the persistent service and update notifications'), m.notifications ? t('已开启', 'On') : t('去开启', 'Open')) +
      maintenanceNavRow('maintenance-battery', t('电池优化', 'Battery optimization'), t('避免系统在后台限制或冻结服务', 'Keep the system from restricting the service in background'), m.battery_ignored ? t('已忽略', 'Ignored') : t('去设置', 'Open')) +
      maintenanceNavRow('maintenance-autostart', t('自启动', 'Auto-start'), t('允许系统在后台自动启动和恢复应用', 'Allow the system to start and restore the app automatically'), t('去设置', 'Open')) +
      maintenanceNavRow('maintenance-background', t('后台运行', 'Background activity'), t('允许后台运行并关闭省电限制', 'Allow background activity and lift battery restrictions'), m.battery_ignored ? t('已允许', 'Allowed') : t('去设置', 'Open')) +
      maintenanceNavRow('maintenance-widget', t('桌面小部件（防冻结）', 'Home widget (anti-freeze)'), t('放到桌面后系统把应用视为重要，划掉任务也不冻结', 'Keeps the app important so it is not frozen after swiping the task away'), m.widget ? t('已添加', 'Added') : t('去添加', 'Add')) +
      '</div>';
    html += '<p class="hint">' + t('保活心跳与检查周期解耦：亮屏时每 30 秒刷新前台服务，每 15 分钟看门狗唤醒，每小时任务兜底；开机、解锁和插拔充电器会自动恢复。ColorOS 等系统请开启自启动、允许后台运行，并建议添加桌面小部件、保持“从最近任务隐藏”开启。', 'Keep-alive is independent of the check interval: while the screen is on the foreground service refreshes every 30s, a watchdog wakes it every 15min, and a job runs hourly. Boot, unlock and charger events restore it automatically. On ColorOS and similar systems, enable auto-start and background activity; adding the home widget and keeping “Hide from recents” on is also recommended.') + '</p>';
    return html;
  }

  // ---------- screen: IP address library ----------

  function localStateText(state) {
    switch (state) {
      case 'local_verified': return t('已优选', 'Verified');
      case 'local_limited': return t('候选中', 'Limited');
      case 'local_failed': return t('优选失败', 'Failed');
      case 'local_none': return t('无可用 IP', 'No IP');
      case 'local_pending': return t('测试中…', 'Pending');
      case 'local_uncached': return t('尚未测试', 'Uncached');
      default: return state || '—';
    }
  }

  function localReasonText(reason) {
    switch (reason) {
      case 'local_cooldown': return t('冷却中', 'Cooling down');
      case 'local_dns_failed': return t('DoH 解析失败', 'DoH lookup failed');
      case 'local_connect': return t('连接失败', 'Connection failed');
      case 'local_timeout': return t('超时', 'Timed out');
      case 'local_tls': return t('TLS 失败', 'TLS failed');
      case 'local_forbidden': return t('被拒绝（403）', 'Forbidden');
      case 'local_rate': return t('速率限制', 'Rate limited');
      case 'local_http': return t('HTTP 异常', 'HTTP error');
      case 'local_unavailable': return t('服务不可用', 'Unavailable');
      case 'local_untested': return t('未测试', 'Untested');
      default: return reason || '';
    }
  }

  function localChoiceSummary(choice) {
    if (!choice) return '';
    var parts = [];
    if (choice.median_ms != null) parts.push(Number(choice.median_ms).toFixed(1) + ' ms');
    if (choice.source) parts.push(choice.source);
    if (choice.until && validDate(choice.until)) parts.push(t('有效至 ', 'Until ') + fmtWhen(choice.until));
    return parts.join(' · ');
  }

  function addrIPList(list, cls) {
    if (!list || !list.length) return '';
    return '<div class="addr-ips">' + list.map(function (ip) {
      return '<span class="addr-ip ' + (cls || '') + '">' + esc(ip) + '</span>';
    }).join('') + '</div>';
  }

  function hostAddressCard(item) {
    var labels = hostLabel(item.host);
    var override = item.override || [];
    var snapshot = item.snapshot || [];
    var candidates = item.candidates || [];
    var host = esc(item.host);
    var html = '<div class="card addr-card"><div class="card-head"><div><h3>' + esc(labels[0]) + '</h3><span class="n">' + host + '</span></div></div>';
    html += '<div class="addr-block"><div class="addr-title">' + t('手动 IP', 'Manual IP') +
      '<span class="addr-btns">' +
      '<button class="btn ghost sm" data-act="hosts-edit" data-host="' + host + '">' + t(override.length ? '编辑' : '设置', override.length ? 'Edit' : 'Set') + '</button>' +
      (override.length ? '<button class="btn ghost sm" data-act="hosts-clear" data-host="' + host + '">' + t('清除', 'Clear') + '</button>' : '') +
      '</span></div>';
    if (override.length) {
      html += addrIPList(override, 'manual') + '<div class="addr-meta">' + t('优先使用，有效期至 ', 'Preferred until ') + esc(fmtWhen(item.override_until)) + '</div>';
    } else {
      html += '<div class="addr-meta">' + t('未设置手动 IP，将使用本地优选与映射结果。', 'No manual IP; local selection and mapping are used.') + '</div>';
    }
    html += '</div>';
    html += '<div class="addr-block"><div class="addr-title">' + t('本机自动优选', 'Local selection') + '</div>' +
      (item.local ? addrIPList([item.local.ip], 'local') + '<div class="addr-meta">' + esc(localChoiceSummary(item.local)) + '</div>' :
        '<div class="addr-meta">' + t('尚未生成，点击上方“自动优选”开始检测。', 'Not generated yet. Start local selection above.') + '</div>') + '</div>';
    html += '<div class="addr-block"><div class="addr-title">' + t('官方映射', 'Official mapping') +
      '<span class="addr-meta">' + (item.snapshot_fresh ? t('有效', 'Fresh') : t('已过期', 'Stale')) + '</span></div>' +
      (snapshot.length ? addrIPList(snapshot) : '<div class="addr-meta">' + t('暂无映射 IP。', 'No mapped IPs.') + '</div>') + '</div>';
    html += '<div class="addr-block"><div class="addr-title">' + t('当前生效顺序', 'Effective order') + '</div>' +
      (candidates.length ? '<div class="addr-ips">' + candidates.map(function (ip, index) {
        return '<span class="addr-ip">' + (index + 1) + '. ' + esc(ip) + '</span>';
      }).join('') + '</div>' : '<div class="addr-meta">' + t('暂无候选，将使用系统 DNS 直连。', 'No candidates; system DNS is used.') + '</div>') + '</div>';
    return html + '</div>';
  }

  function screenAddresses() {
    var h = S.hosts;
    var html = '<div class="topbar"><button class="icon-btn" data-back aria-label="' + t('返回', 'Back') + '">' + ic('back') + '</button>' +
      '<span class="tb-title">' + t('IP 地址库', 'IP Address Library') + '</span>' +
      '<button class="icon-btn" data-act="hosts-refresh" aria-label="' + t('刷新', 'Refresh') + '" ' + (S.hostsBusy ? 'disabled' : '') + '>' + ic('refresh', 16) + '</button></div>';
    if (S.hostsError) html += '<div class="banner">' + esc(S.hostsError) + '</div>';
    if (!h) return html + '<div class="card empty">' + t('正在加载 IP 地址库…', 'Loading IP address library…') + '</div>';
    var hosts = h.hosts || [];
    var localCount = hosts.filter(function (item) { return !!item.local; }).length;
    var overrideCount = hosts.filter(function (item) { return (item.override || []).length; }).length;
    var nextAt = validDate(h.next_selection_at);
    var cooldown = nextAt && nextAt.getTime() > Date.now() ? fmtWhen(h.next_selection_at) : '';
    html += '<div class="card">' +
      diagRow(t('官方 IP 映射', 'Official mapping'), h.hosts_confirmed_at ? fmtWhen(h.hosts_confirmed_at) : t('尚未同步', 'Never synced'), h.mapping ? t('开启', 'On') : t('关闭', 'Off'), h.mapping ? 'ok' : 'mut') +
      diagRow(t('本地自动优选', 'Local selection'), h.local_running ? t('正在检测，可随时取消', 'Running; cancel anytime') : (cooldown ? t('冷却至 ', 'Cooldown until ') + cooldown : t('可开始新一轮检测', 'Ready for a new round')), localCount + t(' 个结果', ' results'), h.local_running ? 'warn' : (localCount ? 'ok' : 'mut')) +
      diagRow(t('手动覆盖', 'Manual overrides'), t('按 Host 强制指定 IP，优先于自动优选', 'Force IPs per host; takes priority over automatic selection'), overrideCount + t(' 个', ''), overrideCount ? 'ok' : 'mut') +
      '</div>' +
      '<div class="acct-actions addr-actions">' +
      '<button class="btn primary sm" data-act="hosts-auto" ' + (S.hostsBusy || h.local_running || !h.mapping ? 'disabled' : '') + '>' + ic('refresh', 15) + (S.hostsBusy ? t('检测中…', 'Selecting…') : t('自动优选', 'Auto select')) + '</button>' +
      (h.local_running ? '<button class="btn ghost sm" data-act="hosts-cancel">' + t('取消检测', 'Cancel') + '</button>' : '') +
      (localCount ? '<button class="btn ghost sm" data-act="hosts-local-clear">' + t('清除本地优选', 'Clear local') + '</button>' : '') +
      '</div>';
    if (S.hostsProgress) {
      var r = S.hostsProgress;
      var label = hostLabel(r.host || '')[0];
      html += '<div class="card progress-card"><div class="card-head"><h3>' + t('正在优选', 'Selecting') + ' · ' + esc(label) + '</h3><span class="n">' + esc(localStateText(r.state)) + '</span></div>' +
        diagRow(t('状态', 'State'), localReasonText(r.reason) || t('正在检测候选 IP', 'Testing candidate IPs'), r.status ? 'HTTP ' + r.status : r.state, r.state === 'local_verified' ? 'ok' : 'warn') +
        (r.choice ? diagRow(t('当前结果', 'Current choice'), esc(r.choice.ip), esc(localChoiceSummary(r.choice)), 'ok') : '') +
        diagRow(t('已验证 / 解析', 'Verified / lookups'), (r.verified || []).length + t(' 个候选', ' candidates'), (r.lookups || []).length + t(' 次 DoH', ' DoH lookups'), 'mut') +
        '</div>';
    }
    html += '<div class="section-lbl">' + t('域名列表', 'Hosts') + '</div>' + hosts.map(hostAddressCard).join('');
    html += '<p class="dnote">' + t('手动 IP 优先于本地优选和官方映射；本地优选只在本次应用运行期间有效，网络切换后会自动清除。', 'Manual IPs take priority over local selection and official mapping. Local choices last for this app run and are cleared when the network changes.') + '</p>';
    return html;
  }

  function openHostOverrideSheet(host) {
    var item = S.hosts && (S.hosts.hosts || []).filter(function (x) { return x.host === host; })[0];
    if (!item) return;
    var labels = hostLabel(host);
    openSheet('<h3 class="sheet-title">' + esc(labels[0]) + ' · ' + esc(host) + '</h3>' +
      '<div class="sheet-body"><div class="field"><label>' + t('手动 IP（每行一个，留空并保存可清除）', 'Manual IPs (one per line; save empty to clear)') + '</label>' +
      '<textarea class="input multiline" id="host-override-input" rows="4" spellcheck="false" placeholder="140.82.112.4">' + esc((item.override || []).join('\n')) + '</textarea></div>' +
      '<p class="hint">' + t('仅影响当前应用内的该域名请求；最多 8 个候选。', 'Only affects this host inside this app; up to 8 candidates.') + '</p></div>' +
      '<div class="sheet-actions"><button class="btn ghost" data-sheet-close>' + t('取消', 'Cancel') + '</button>' +
      '<button class="btn primary" data-sheet-action="host-override-save" data-host="' + esc(host) + '">' + t('保存', 'Save') + '</button></div>');
  }

  // ---------- screen: routes & asset order ----------

  function relayStatusClass(r) {
    if (r.error) return 'err';
    if (!validDate(r.checked_at) || !r.status) return 'mut';
    return r.range_readable ? 'ok' : 'warn';
  }

  function relayStatusText(r) {
    if (r.error) return friendlyError(new Error(r.error));
    var checked = validDate(r.checked_at);
    if (!checked || !r.status) return t('未测速', 'Not probed');
    var cooling = validDate(r.cooling_until);
    if (cooling && cooling.getTime() > Date.now()) return t('冷却中', 'Cooling') + ' · HTTP ' + r.status;
    return 'HTTP ' + r.status + (r.range_readable ? ' · Range OK' : '') + ' · ' + fmtWhen(r.checked_at);
  }

  function routeDesc(route) {
    switch (route) {
      case 'preferred-ip': return t('优先使用优选 IP 直连', 'Direct via preferred IP');
      case 'system-dns': return t('使用系统 DNS 解析', 'Resolve with system DNS');
      case 'third-party': return t('通过备用中转通道获取', 'Fetch through fallback route');
      default: return '';
    }
  }

  function relayRow(r, index, count) {
    var html = '<div class="relay-row"><div class="s-main"><b>' + esc(r.name) + '</b>' +
      '<small>' + esc(r.host) + '</small><small class="relay-status ' + relayStatusClass(r) + '">' + esc(relayStatusText(r)) + '</small></div>' +
      '<div class="relay-btns">' +
      '<button class="btn ghost sm relay-order" data-act="relay-up" data-index="' + index + '" ' + (index === 0 ? 'disabled' : '') + ' aria-label="' + t('上移', 'Move up') + '">↑</button>' +
      '<button class="btn ghost sm relay-order" data-act="relay-down" data-index="' + index + '" ' + (index === count - 1 ? 'disabled' : '') + ' aria-label="' + t('下移', 'Move down') + '">↓</button>' +
      '<button class="btn ghost sm" data-act="relay-probe" data-id="' + esc(r.id) + '" ' + (S.relayBusy ? 'disabled' : '') + '>' + (S.relayBusy === r.id ? t('测速中…', 'Probing…') : t('测速', 'Probe')) + '</button>' +
      '<button class="switch-btn" data-switch="relay" data-relay-id="' + esc(r.id) + '" role="switch" aria-checked="' + (r.enabled ? 'true' : 'false') + '" aria-label="' + t('启用', 'Enable') + '"><span class="switch ' + (r.enabled ? 'on' : '') + '"><i></i></span></button>' +
      '<button class="btn ghost sm relay-order danger" data-act="relay-delete" data-id="' + esc(r.id) + '" aria-label="' + t('删除', 'Delete') + '">×</button>' +
      '</div></div>';
    return html;
  }

  function screenRoutes() {
    var s = S.settings;
    var relays = s.relays || [];
    var order = s.asset_order || ['preferred-ip', 'system-dns', 'third-party'];
    var html = '<div class="topbar"><button class="icon-btn" data-back aria-label="' + t('返回', 'Back') + '">' + ic('back') + '</button>' +
      '<span class="tb-title">' + t('下载线路与顺序', 'Download Routes & Order') + '</span>' +
      '<button class="icon-btn" data-act="routes-refresh" aria-label="' + t('刷新', 'Refresh') + '">' + ic('refresh', 16) + '</button></div>';
    html += '<div class="group"><div class="group-h">' + t('下载线路', 'Download routes') + '</div>' +
      (relays.length ? relays.map(function (r, i) { return relayRow(r, i, relays.length); }).join('') : '<div class="set-row static"><span class="s-main"><small>' + t('暂无下载线路', 'No download routes') + '</small></span></div>') +
      '</div>';
    html += '<div class="acct-actions"><button class="btn primary sm" data-act="relay-add">' + ic('plus', 15) + t('添加线路', 'Add route') + '</button>' +
      '<button class="btn ghost sm" data-act="relay-reset">' + t('恢复预置线路', 'Restore preset routes') + '</button>' +
      '<button class="btn primary sm" data-act="relay-probe-all" ' + ((S.relayBusy || S.relayBatchBusy) ? 'disabled' : '') + '>' +
      (S.relayBatchBusy ? t('测速中 ', 'Probing ') + S.relayBatchDone + '/' + S.relayBatchTotal : t('一键测速', 'Probe all')) + '</button></div>';
    html += '<div class="group"><div class="group-h">' + t('附件获取顺序（越靠前越先尝试）', 'Asset fetch order (top tries first)') + '</div>' +
      order.map(function (route, index) {
        return '<div class="relay-row"><div class="s-main"><b>' + esc(routeText(route)) + '</b><small>' + esc(routeDesc(route)) + '</small></div>' +
          '<div class="relay-btns">' +
          '<button class="btn ghost sm relay-order" data-act="route-up" data-index="' + index + '" ' + (index === 0 ? 'disabled' : '') + ' aria-label="' + t('上移', 'Move up') + '">↑</button>' +
          '<button class="btn ghost sm relay-order" data-act="route-down" data-index="' + index + '" ' + (index === order.length - 1 ? 'disabled' : '') + ' aria-label="' + t('下移', 'Move down') + '">↓</button>' +
          '</div></div>';
      }).join('') + '</div>';
    html += '<p class="dnote">' + t('线路开关与顺序仅影响本应用的下载；测速会向对应线路发送一次 HEAD 请求，不会上传本地文件。', 'Route switches and order only affect this app. Probing sends one HEAD request to the route and never uploads local files.') + '</p>';
    return html;
  }

  // ---------- screen: overview ----------

  function diagRow(label, sub, value, cls) {
    return '<div class="diag-row"><span class="dr-main"><b>' + esc(label) + '</b><small>' + esc(sub) + '</small></span><span class="val ' + (cls || '') + '">' + esc(value) + '</span></div>';
  }

  function screenOverview() {
    var api = apiCheck();
    var ok = checkOk(api);
    var active = activeTasks();
    var updates = updatesCount();
    var apiHosts = ['api.github.com', 'github.com', 'release-assets.githubusercontent.com', 'objects.githubusercontent.com'];
    var hostRows = apiHosts.map(function (host) {
      var check = S.checks.filter(function (c) { return c.host === host; })[0];
      var labels = hostLabel(host);
      if (!check) return diagRow(labels[0], labels[1], t('未检测', 'Not checked'), 'mut');
      if (checkOk(check)) return diagRow(labels[0], (check.ip || '—') + ' · ' + routeText(check.route), check.duration_ms + ' ms', 'ok');
      return diagRow(labels[0], check.error ? friendlyError(new Error(check.error)) : labels[1], t('失败', 'Failed'), 'err');
    }).join('');
    var firstActive = active[0];
    var dlValue = active.length ? (firstActive ? firstActive.name : active.length + ' ' + t('个', '')) : t('空闲', 'Idle');
    return '<div class="topbar"><button class="icon-btn" data-back aria-label="' + t('返回', 'Back') + '">' + ic('back') + '</button>' +
      '<span class="tb-title">' + t('连接概览', 'Connection Overview') + '</span>' +
      '<button class="icon-btn" data-act="overview-refresh" aria-label="' + t('刷新', 'Refresh') + '">' + ic('refresh', 16) + '</button></div>' +
      '<div class="card ov-hero">' +
      '<div class="ov-status"><span class="gdot big ' + (api ? (ok ? '' : 'warn') : 'mut') + '"></span>' + (api ? (ok ? t('GitHub API 可达', 'GitHub API reachable') : t('GitHub API 异常', 'GitHub API unavailable')) : t('尚未检测网络', 'No diagnostics yet')) +
      '<span class="pill ' + (api ? (ok ? 'ok' : 'err') : 'mut') + '">' + (api ? (ok ? t('正常', 'OK') : t('异常', 'Error')) : t('未检测', 'Idle')) + '</span></div>' +
      '<div class="ov-metric"><span class="num">' + (api && ok ? esc(api.duration_ms) : '—') + '</span><span class="unit">ms</span><span class="cap">' + t('当前延迟', 'Latency') + '<br>' + (api && checkOk(api) ? routeText(api.route) : t('官方直连', 'Official')) + '</span></div>' +
      '<div class="ov-grid">' +
      '<div class="kv"><small>GitHub API</small><b class="soft">' + (api ? (checkOk(api) ? 'HTTP ' + api.status : t('异常', 'Error')) : '—') + '</b></div>' +
      '<div class="kv"><small>IP ' + t('优选', 'mapping') + '</small><b class="soft">' + (S.settings.mapping ? t('开启', 'On') : t('关闭', 'Off')) + '</b></div>' +
      '<div class="kv"><small>DoH</small><b class="soft">' + esc(dohName()) + '</b></div>' +
      '</div></div>' +
      '<div class="card"><div class="card-head"><h3>' + t('连接', 'Connection') + '</h3><span class="n">' + esc(S.diagAt ? fmtWhen(S.diagAt) + ' ' + t('检测', 'checked') : t('尚未检测', 'Not checked')) + '</span></div>' + hostRows + '</div>' +
      '<div class="card"><div class="card-head"><h3>' + t('下载与更新', 'Downloads & updates') + '</h3><span class="n">' + t('本机', 'Device') + '</span></div>' +
      diagRow(t('当前下载', 'Active downloads'), active.length ? active.length + ' ' + t('个进行中', 'active') : t('没有进行中的任务', 'Nothing downloading'), dlValue, active.length ? 'ok' : 'mut') +
      diagRow(t('可更新项目', 'Updatable apps'), t('最近检查 ', 'Checked ') + lastChecked(), updates + ' ' + t('个', ''), updates ? 'ok' : 'mut') +
      diagRow(t('映射更新', 'Mapping refresh'), S.settings.hosts_confirmed_at ? fmtWhen(S.settings.hosts_confirmed_at) : t('尚未同步', 'Never synced'), S.settings.mapping ? t('自动', 'Auto') : t('手动', 'Manual'), S.settings.mapping ? 'ok' : 'mut') +
      '</div>' +
      '<div class="card" style="padding:2px 0"><button class="entry-row" data-go="diagnostics"><span class="er-main"><b>' + t('网络诊断', 'Network diagnostics') + '</b><small>' + t('逐项检测 GitHub API、DoH 与备用通道', 'Check GitHub API, DoH and fallback per item') + '</small></span><span class="chev">' + ic('next', 15) + '</span></button></div>';
  }

  // ---------- screen: diagnostics ----------

  function mergeCheck(check) {
    if (!check || !check.host) return;
    var found = false;
    S.checks = S.checks.map(function (item) { if (item.host === check.host) { found = true; return check; } return item; });
    if (!found) S.checks.push(check);
    if (validDate(check.at)) S.diagAt = check.at;
  }

  function msText(value) {
    var n = Number(value || 0);
    return (Math.round(n * 10) / 10) + ' ms';
  }

  function metricCell(label, value) {
    return '<div class="metric-cell"><span>' + esc(label) + '</span><b>' + esc(value) + '</b></div>';
  }

  function diagHostCard(host) {
    var check = S.checks.filter(function (c) { return c.host === host; })[0];
    var labels = hostLabel(host);
    var busy = S.diagHostBusy === host;
    var html = '<div class="card diag-host"><div class="card-head"><div><h3>' + esc(labels[0]) + '</h3><span class="n">' + esc(host) + '</span></div>' +
      '<button class="btn ghost sm" data-act="diag-host" data-host="' + esc(host) + '" ' + (busy || S.diagBusy ? 'disabled' : '') + '>' + (busy ? t('检测中…', 'Checking…') : t('重测', 'Probe')) + '</button></div>';
    if (!check) return html + '<p class="hint">' + t('尚未检测', 'Not checked') + '</p></div>';
    if (!checkOk(check)) {
      html += diagRow(t('结果', 'Result'), check.error ? friendlyError(new Error(check.error)) : t('检测失败', 'Failed'), t('失败', 'Failed'), 'err');
    } else {
      html += '<div class="metric-grid">' +
        metricCell(t('总耗时', 'Total'), msText(check.duration_ms)) +
        metricCell(check.synthetic_dns ? t('DNS（合成）', 'DNS (synthetic)') : 'DNS', msText(check.dns_ms)) +
        metricCell('TCP', msText(check.tcp_ms)) +
        metricCell('TLS', msText(check.tls_ms)) +
        metricCell(t('首字节', 'TTFB'), msText(check.ttfb_ms)) +
        '</div>';
      var sub = (check.ip || '—') + ' · ' + routeText(check.route) + (check.tls_version ? ' · ' + check.tls_version : '') + (check.reused ? ' · ' + t('连接复用', 'Reused') : '');
      html += diagRow('HTTP ' + check.status, sub, msText(check.duration_ms), 'ok');
      if (check.issuer) html += diagRow(t('证书签发者', 'Issuer'), check.issuer, check.tls_version || '', 'mut');
    }
    if (check.baseline) {
      var base = check.baseline;
      var delta = Number(check.duration_ms || 0) - Number(base.duration_ms || 0);
      var deltaLabel = (delta > 0 ? '+' : '') + (Math.round(delta * 10) / 10) + ' ms';
      html += '<div class="baseline-box"><div class="addr-title">' + t('基线对比', 'Baseline comparison') + '</div>' +
        diagRow(t('基线', 'Baseline'), (base.ip || '—') + ' · ' + routeText(base.route) + (validDate(base.at) ? ' · ' + fmtWhen(base.at) : ''), msText(base.duration_ms), checkOk(base) ? 'ok' : 'err') +
        diagRow(t('差值', 'Delta'), delta > 0 ? t('比基线慢', 'Slower than baseline') : t('不比基线慢', 'Not slower than baseline'), deltaLabel, delta > 0 ? 'warn' : 'ok') +
        '</div>';
    }
    return html + '</div>';
  }

  function screenDiagnostics() {
    var hosts = ['api.github.com', 'github.com', 'release-assets.githubusercontent.com', 'objects.githubusercontent.com'];
    var pass = 0;
    var fail = 0;
    hosts.forEach(function (host) {
      var check = S.checks.filter(function (c) { return c.host === host; })[0];
      if (!check) return;
      if (checkOk(check)) pass++; else fail++;
    });
    var anyOk = S.checks.some(checkOk);
    var networkRow = diagRow(t('本机网络', 'Local network'), t('系统网络保持原样，不接管代理', 'System network is left untouched'), S.checks.length ? (anyOk ? t('可用', 'Available') : t('不可用', 'Unavailable')) : t('未检测', 'Not checked'), S.checks.length ? (anyOk ? 'ok' : 'err') : 'mut');
    var dohCount = (S.settings.doh || []).filter(function (d) { return d.enabled; }).length;
    var dnsRow = diagRow('DNS over HTTPS', dohName(), dohCount + t(' 项启用', ' enabled'), dohCount ? 'ok' : 'mut');
    var mappingRow = diagRow(t('IP 优选', 'IP mapping'), 'HelloGitHub · ' + (S.settings.hosts_confirmed_at ? fmtWhen(S.settings.hosts_confirmed_at) : t('尚未同步', 'Never synced')), S.settings.mapping ? t('开启', 'On') : t('关闭', 'Off'), S.settings.mapping ? 'ok' : 'mut');
    var fallbackRow = diagRow(t('备用下载通道', 'Fallback channel'), t('仅用于可信 SHA-256 的公开附件', 'Only for trusted SHA-256 assets'), S.settings.fallback ? t('已启用', 'Enabled') : t('待命', 'Standby'), S.settings.fallback ? 'ok' : 'mut');
    var summary = S.diagBusy
      ? t('正在检测…', 'Running checks…')
      : (pass + fail ? pass + ' ' + t('项通过', 'passed') + (fail ? ' · ' + fail + ' ' + t('项失败', 'failed') : '') : t('尚未检测', 'Not checked yet'));
    return '<div class="topbar"><button class="icon-btn" data-back aria-label="' + t('返回', 'Back') + '">' + ic('back') + '</button>' +
      '<span class="tb-title">' + t('网络诊断', 'Network Diagnostics') + '</span></div>' +
      '<div class="card"><div class="diag-head"><b class="' + (fail ? 'warn' : '') + '">' + esc(summary) + '</b><span>' + esc(S.diagAt ? fmtWhen(S.diagAt) + ' ' + t('检测', 'checked') : t('尚未检测', 'Not checked')) + '</span></div>' +
      networkRow + dnsRow + mappingRow + fallbackRow + '</div>' +
      '<div class="section-lbl">' + t('逐项结果与基线', 'Per-host results & baseline') + '</div>' + hosts.map(diagHostCard).join('') +
      '<button class="btn primary wide" data-act="diag" ' + (S.diagBusy || S.diagHostBusy ? 'disabled' : '') + '>' + ic('refresh', 15) + (S.diagBusy ? t('正在检测…', 'Checking…') : t('重新检测全部', 'Run all diagnostics')) + '</button>' +
      '<p class="dnote">' + t('诊断会记录各阶段耗时，并在可用时与基线对比；不会修改系统网络、不接管代理。', 'Diagnostics record per-stage timings and compare with a baseline when available. They never change system networking or proxy settings.') + '</p>';
  }

  // ---------- sheet + toast ----------

  function openSheet(html) {
    var wrap = document.getElementById('sheet');
    wrap.innerHTML = '<div class="sheet-overlay" data-sheet-close></div><div class="sheet-panel" role="dialog" aria-modal="true">' + html + '</div>';
    wrap.hidden = false;
  }

  function closeSheet() {
    closeSelectSheet();
    var wrap = document.getElementById('sheet');
    wrap.hidden = true;
    wrap.innerHTML = '';
  }

  var toastTimer = null;
  function toast(message) {
    var el = document.getElementById('toast');
    if (!el) return;
    el.textContent = message;
    el.hidden = false;
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.hidden = true; }, 2400);
  }

  function openCategorySheet() {
    var rows = S.categories.map(function (cat) {
      return '<div class="cat-manage-item" data-cat-id="' + cat.id + '">' +
        '<span class="cat-drag" data-cat-drag="1" aria-label="' + t('拖动排序', 'Drag to sort') + '">' + ic('grip', 18) + '</span>' +
        '<span class="cat-manage-name">' + esc(cat.name) + '</span></div>';
    }).join('') || '<p class="hint">' + t('暂无标签', 'No tags yet') + '</p>';
    openSheet('<h3 class="sheet-title">' + t('分类标签', 'Category tags') + '</h3>' +
      '<div class="sheet-body"><div class="cat-manage-list" id="cat-manage-list">' + rows + '</div>' +
      '<div class="field"><label>' + t('新增标签', 'New tag') + '</label>' +
      '<div class="inline-add"><input class="input" id="cat-new-name" placeholder="' + t('标签名称', 'Tag name') + '" autocomplete="off">' +
      '<button class="btn primary sm" data-sheet-action="category-add">' + t('添加', 'Add') + '</button></div></div>' +
      '<p class="hint">' + t('按住左侧图标拖动调整顺序；首页标签行右侧按钮可随时打开此面板。', 'Drag the left handle to reorder. Reopen this panel from the button at the right of the home tags row.') + '</p></div>' +
      '<div class="sheet-actions"><button class="btn ghost" data-sheet-close>' + t('完成', 'Done') + '</button></div>');
    bindCategoryDrag();
  }

  function bindCategoryDrag() {
    var list = document.getElementById('cat-manage-list');
    if (!list) return;
    var dragging = null;
    var move = function (event) {
      if (!dragging) return;
      event.preventDefault();
      var siblings = Array.prototype.slice.call(list.querySelectorAll('.cat-manage-item')).filter(function (item) { return item !== dragging; });
      var y = event.clientY;
      var before = null;
      for (var i = 0; i < siblings.length; i++) {
        var rect = siblings[i].getBoundingClientRect();
        if (y < rect.top + rect.height / 2) { before = siblings[i]; break; }
      }
      if (before) list.insertBefore(dragging, before); else list.appendChild(dragging);
    };
    var up = function () {
      if (!dragging) return;
      dragging.classList.remove('dragging');
      dragging = null;
      document.removeEventListener('pointermove', move);
      document.removeEventListener('pointerup', up);
      document.removeEventListener('pointercancel', up);
      saveCategoryOrder();
    };
    list.querySelectorAll('[data-cat-drag]').forEach(function (handle) {
      handle.addEventListener('pointerdown', function (event) {
        event.preventDefault();
        dragging = handle.closest('.cat-manage-item');
        if (!dragging) return;
        dragging.classList.add('dragging');
        document.addEventListener('pointermove', move, { passive: false });
        document.addEventListener('pointerup', up);
        document.addEventListener('pointercancel', up);
      });
    });
  }

  async function saveCategoryOrder() {
    var list = document.getElementById('cat-manage-list');
    if (!list) return;
    var ids = Array.prototype.slice.call(list.querySelectorAll('.cat-manage-item')).map(function (item) { return Number(item.dataset.catId); });
    try {
      await call('categories.reorder', { ids: ids });
      await loadCategories();
      render(true);
    } catch (e) {
      toast(friendlyError(e));
    }
  }

  function openAddSheet() {
    var options = S.categories.map(function (cat) {
      return '<option value="' + cat.id + '" ' + (S.importCat === cat.id ? 'selected' : '') + '>' + esc(cat.name) + '</option>';
    }).join('');
    openSheet('<h3 class="sheet-title">' + t('添加应用', 'Add app') + '</h3>' +
      '<div class="sheet-body">' +
      '<div class="field"><label>' + t('仓库或链接', 'Repository or URL') + '</label><input class="input mono" id="add-input" placeholder="owner/repo" autocomplete="off"></div>' +
      (S.categories.length ? '<div class="field"><label>' + t('分类', 'Category') + '</label>' + selectControl('add-cat', t('分类', 'Category'), S.categories.map(function (cat) { return { value: cat.id, label: cat.name }; }), S.importCat, 'input select-trigger', 'id="add-cat"') + '</div>' : '') +
      '<p class="hint">' + t('仅支持公开仓库；添加后可手动检查版本更新。', 'Public repositories only. You can check for updates right after adding.') + '</p>' +
      '</div><div class="sheet-actions"><button class="btn ghost" data-sheet-close>' + t('取消', 'Cancel') + '</button>' +
      '<button class="btn primary" data-sheet-action="add-app-submit">' + t('添加', 'Add') + '</button></div>');
  }

  function openCatalogSheet() {
    openSheet('<h3 class="sheet-title">' + t('添加软件目录', 'Add software catalog') + '</h3>' +
      '<div class="sheet-body"><div class="field"><label>' + t('目录仓库或链接', 'Catalog repository or URL') + '</label>' +
      '<input class="input mono" id="catalog-input" placeholder="lifei6671/github-downloader-registry" autocomplete="off" value="lifei6671/github-downloader-registry"></div>' +
      '<p class="hint">' + t('目录为公开 GitHub 仓库中的目录清单，添加后可浏览并导入其中的软件。', 'A catalog is a public GitHub repository listing packages; add one to browse and import apps.') + '</p></div>' +
      '<div class="sheet-actions"><button class="btn ghost" data-sheet-close>' + t('取消', 'Cancel') + '</button>' +
      '<button class="btn primary" data-sheet-action="catalog-add-submit">' + t('添加', 'Add') + '</button></div>');
  }

  async function openSubscriptionConfig(entryId) {
    var card = S.cards.filter(function (c) { return c.id === entryId; })[0];
    if (!card || !card.repository_id) { toast(t('该应用缺少仓库信息', 'Repository info unavailable')); return; }
    try {
      var sub = await call('subscription.get', { entry_id: card.id, repository_id: card.repository_id });
      S.sub = { entryId: card.id, repoId: card.repository_id, name: card.name || card.repo };
      openSheet('<h3 class="sheet-title">' + t('自动下载 · ', 'Auto-download · ') + esc(card.name || card.repo) + '</h3>' +
        '<div class="sheet-body">' +
        '<div class="field"><label>' + t('状态', 'State') + '</label>' + selectControl('sub-enabled', t('状态', 'State'), [{ value: '1', label: t('开启', 'On') }, { value: '0', label: t('关闭', 'Off') }], sub.enabled ? '1' : '0', 'input select-trigger', 'id="sub-enabled"') + '</div>' +
        '<div class="field"><label>' + t('下载范围', 'Release range') + '</label>' + selectControl('sub-mode', t('下载范围', 'Release range'), [{ value: 'latest', label: t('仅最新版本', 'Latest release only') }, { value: 'all', label: t('所有新版本', 'All new releases') }], sub.mode === 'all' ? 'all' : 'latest', 'input select-trigger', 'id="sub-mode"') + '</div>' +
        '<div class="field"><label>' + t('附件后缀', 'Asset extension') + '</label><input class="input mono" id="sub-ext" placeholder="apk" autocomplete="off" value="' + esc(sub.extension || '') + '"></div>' +
        '<div class="field"><label>' + t('包含关键词', 'Include keywords') + '</label><input class="input" id="sub-include" placeholder="apk, arm64" autocomplete="off" value="' + esc((sub.include || []).join(', ')) + '"></div>' +
        '<div class="field"><label>' + t('排除关键词', 'Exclude keywords') + '</label><input class="input" id="sub-exclude" placeholder="debug" autocomplete="off" value="' + esc((sub.exclude || []).join(', ')) + '"></div>' +
        '<p class="hint">' + t('关键词用逗号分隔，留空匹配全部附件；只处理开启后发布的新版本。后台由系统任务约每 6 小时检查一次。', 'Comma-separated keywords; empty matches every asset. Only releases published after enabling are handled. System jobs check about every 6 hours.') + '</p></div>' +
        '<div class="sheet-actions"><button class="btn ghost" data-sheet-close>' + t('取消', 'Cancel') + '</button>' +
        '<button class="btn primary" data-sheet-action="subscription-save">' + t('保存', 'Save') + '</button></div>');
    } catch (e) {
      toast(friendlyError(e));
    }
  }

  async function checkSubscription(entryId) {
    var card = S.cards.filter(function (c) { return c.id === entryId; })[0];
    if (!card || !card.repository_id) { toast(t('该应用缺少仓库信息', 'Repository info unavailable')); return; }
    if (S.subBusy) return;
    S.subBusy = true;
    render(true);
    try {
      var res = await call('subscription.check', { entry_id: card.id, repository_id: card.repository_id });
      await loadTasks();
      await loadCards();
      if (res && res.error) toast(friendlyError(new Error(res.error)));
      else toast(t('订阅检查完成', 'Subscription check finished'));
    } catch (e) {
      toast(friendlyError(e));
    } finally {
      S.subBusy = false;
      render(true);
    }
  }

  async function addCatalogApp(btn) {
    if (!btn) return;
    try {
      await call('catalog.add_app', {
        source_id: Number(btn.dataset.source || 0),
        package_id: btn.dataset.package || '',
        hash: btn.dataset.hash || '',
        category: 0
      });
      await Promise.all([loadCatalog(), loadCards()]);
      toast(t('已添加到应用库', 'Added to library'));
      render(true);
    } catch (e) {
      toast(friendlyError(e));
    }
  }

  function openOAuthSheet() {
    var oa = S.oauth || {};
    var configured = !!oa.configured;
    openSheet('<h3 class="sheet-title">' + t('GitHub OAuth 应用', 'GitHub OAuth App') + '</h3>' +
      '<div class="sheet-body">' +
      '<p class="hint">' + t('在 GitHub → Settings → Developer settings → OAuth Apps 新建应用，Authorization callback URL 填 http://127.0.0.1/oauth/callback 。凭证只保存在本机 Android Keystore。', 'Create an app in GitHub → Settings → Developer settings → OAuth Apps and set Authorization callback URL to http://127.0.0.1/oauth/callback. Credentials stay in this device\'s Android Keystore.') + '</p>' +
      '<div class="field"><label>Client ID</label><input class="input mono" id="oauth-id" placeholder="Iv1…" autocomplete="off" value="' + esc(oa.client_id || '') + '"></div>' +
      '<div class="field"><label>Client Secret</label><input class="input mono" id="oauth-secret" type="password" placeholder="' + (configured ? t('重新输入以保存', 'Re-enter to save') : '') + '" autocomplete="off"></div>' +
      '</div><div class="sheet-actions">' +
      (configured ? '<button class="btn ghost danger" data-sheet-action="oauth-clear">' + t('清除', 'Clear') + '</button>' : '') +
      '<button class="btn ghost" data-sheet-close>' + t('取消', 'Cancel') + '</button>' +
      '<button class="btn primary" data-sheet-action="oauth-save">' + t('保存并重启', 'Save & restart') + '</button></div>');
  }

  function oauthError(e) {
    var m = (e && e.message) || String(e || '');
    if (m.indexOf('active_downloads') >= 0) return t('有正在下载的任务，完成后再保存', 'Finish active downloads before saving');
    if (m.indexOf('keystore_write_failed') >= 0) return t('系统密钥库写入失败', 'Keystore write failed');
    return t('Client ID 或 Client Secret 格式无效', 'Invalid Client ID or Client Secret');
  }

  async function accountConnect() {
    if (S.accountBusy) return;
    if (!S.oauth || !S.oauth.configured) { openOAuthSheet(); return; }
    S.accountBusy = true;
    render(true);
    try {
      S.account = await call('account.connect', { language: S.settings.language || 'zh-Hans' });
      await loadCards();
      toast(t('已登录 GitHub', 'Signed in to GitHub'));
    } catch (e) {
      await loadAccount();
      if (S.account && S.account.pending_login) toast(t('浏览器账号与当前账号不同，请确认切换', 'Different account; confirm the switch'));
      else toast(friendlyError(e));
    } finally {
      S.accountBusy = false;
      await loadAccount();
      render(true);
    }
  }

  function patError(e) {
    var m = (e && e.message ? String(e.message) : String(e || '')).toLowerCase();
    if (/invalid github identity|invalid oauth token|bad credentials|http 401/.test(m)) return t('令牌无效或已过期', 'Invalid or expired token');
    return friendlyError(e);
  }

  async function saveToken(token) {
    if (S.accountBusy) return;
    S.accountBusy = 'token';
    closeSheet();
    render(true);
    try {
      S.account = await call('account.token', { token: token });
      await loadCards();
      if (S.account && S.account.pending_login) toast(t('该令牌属于其他账号，请确认切换', 'This token belongs to another account; confirm the switch'));
      else toast(t('已用 PAT 登录 GitHub', 'Signed in with a PAT'));
    } catch (e) {
      await loadAccount();
      if (S.account && S.account.pending_login) toast(t('该令牌属于其他账号，请确认切换', 'This token belongs to another account; confirm the switch'));
      else toast(patError(e));
    } finally {
      S.accountBusy = false;
      await loadAccount();
      render(true);
    }
  }

  async function accountAccept() {
    try {
      await call('account.accept', { session: false });
      await loadAccount();
      await loadCards();
      toast(t('已切换 GitHub 账号', 'GitHub account switched'));
    } catch (e) {
      toast(friendlyError(e));
      await loadAccount();
    }
    render(true);
  }

  async function accountCancel() {
    try {
      await call('account.cancel');
    } catch (e) {
      toast(friendlyError(e));
    }
    await loadAccount();
    render(true);
  }

  async function accountDisconnect() {
    try {
      await call('account.disconnect');
      await loadAccount();
      await loadCards();
      toast(t('已退出 GitHub', 'Signed out of GitHub'));
    } catch (e) {
      toast(friendlyError(e));
      await loadAccount();
    }
    render(true);
  }

  async function accountManage() {
    try {
      await call('account.manage');
    } catch (e) {
      toast(friendlyError(e));
    }
  }

  function parseRelayOrigin(raw) {
    var text = String(raw || '').trim();
    if (!text) return null;
    try {
      var u = new URL(text);
      if (u.protocol !== 'https:' || !u.hostname || u.username || u.password || u.search || u.hash ||
        (u.pathname && u.pathname !== '/') || (u.port && u.port !== '443')) return null;
      return { raw: text, host: u.hostname.toLowerCase().replace(/^\[|\]$/g, '') };
    } catch (e) {
      return null;
    }
  }

  function openRelayAddSheet() {
    openSheet('<h3 class="sheet-title">' + t('添加下载线路', 'Add download route') + '</h3>' +
      '<div class="sheet-body"><div class="field"><label>' + t('线路源站', 'Route origin') + '</label>' +
      '<input class="input mono" id="relay-input" placeholder="https://mirror.example" autocomplete="off"></div>' +
      '<p class="hint">' + t('仅支持 https 源站；下载地址按“源站/原始 GitHub 链接”访问。优先直连与 IP 优选，失败后按顺序尝试线路。', 'https origins only; requests use "<origin>/<original GitHub URL>". Direct and IP mapping are tried first, then routes in order.') + '</p></div>' +
      '<div class="sheet-actions"><button class="btn ghost" data-sheet-close>' + t('取消', 'Cancel') + '</button>' +
      '<button class="btn primary" data-sheet-action="relay-add-save">' + t('添加', 'Add') + '</button></div>');
  }

  function openCustomMirrorsSheet() {
    var value = (S.settings.custom_mirrors || []).join('\n');
    openSheet('<h3 class="sheet-title">' + t('GitHub 镜像（查询/浏览）', 'GitHub mirrors (browse/query)') + '</h3>' +
      '<div class="sheet-body"><div class="field"><label>' + t('镜像源站（每行一个）', 'Mirror origins (one per line)') + '</label>' +
      '<textarea class="input mono" id="mirrors-input" rows="4" placeholder="https://mirror.example" autocomplete="off">' + esc(value) + '</textarea></div>' +
      '<p class="hint">' + t('仅支持 https 源站；按“源站/原始 GitHub URL”访问。只用于版本查询、历史版本和 README 等浏览请求，不用于下载文件，也不发送登录凭证。', 'https origins only; requests use "<origin>/<original GitHub URL>". Used only for query, history and README browsing, never for downloads or credentials.') + '</p></div>' +
      '<div class="sheet-actions"><button class="btn ghost" data-sheet-close>' + t('取消', 'Cancel') + '</button>' +
      '<button class="btn primary" data-sheet-action="custom-mirrors-save">' + t('保存', 'Save') + '</button></div>');
  }

  function renderMarkdown(md, baseRepo) {
    var repo = String(baseRepo || '').replace(/[^A-Za-z0-9_./-]/g, '').replace(/^\/+|\/+$/g, '');

    function htmlUnesc(value) {
      return String(value || '').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'");
    }

    function resolveUrl(raw, image) {
      var u = String(raw || '').trim();
      if (!u) return '';
      if (u.charAt(0) === '#' || u.charAt(0) === '?') return '';
      if (u.indexOf('//') === 0) u = 'https:' + u;
      if (/^https?:\/\//i.test(u)) return u;
      if (/^[a-z][a-z0-9+.-]*:/i.test(u)) return '';
      var suffix = '';
      var cut = u.search(/[?#]/);
      if (cut >= 0) { suffix = u.slice(cut); u = u.slice(0, cut); }
      var parts = u.replace(/^\/+/, '').split('/');
      var clean = [];
      for (var i = 0; i < parts.length; i++) {
        var part = parts[i];
        if (!part || part === '.') continue;
        if (part === '..') { clean.pop(); continue; }
        clean.push(part);
      }
      if (!clean.length || !repo) return '';
      var rel = clean.join('/');
      if (image) return 'https://raw.githubusercontent.com/' + repo + '/HEAD/' + rel;
      return 'https://github.com/' + repo + '/blob/HEAD/' + rel + suffix;
    }

    function inlineMarkdown(text) {
      var tokens = [];
      function stash(html) {
        tokens.push(html);
        return '\uE000' + (tokens.length - 1) + '\uE001';
      }
      function restore(value) {
        for (var round = 0; round < 4 && value.indexOf('\uE000') >= 0; round++) {
          value = value.replace(/\uE000(\d+)\uE001/g, function (m, index) { return tokens[Number(index)] || ''; });
        }
        return value;
      }
      var safe = esc(text);
      safe = safe.replace(/`([^`\n]+)`/g, function (m, code) { return stash('<code>' + code + '</code>'); });
      safe = safe.replace(/!\[([^\]]*)\]\(([^)\s]+)(?:\s+[^)]*)?\)/g, function (m, alt, url) {
        var resolved = resolveUrl(htmlUnesc(url), true);
        if (!resolved) return esc(htmlUnesc(alt));
        return stash('<img src="' + esc(resolved) + '" alt="' + esc(htmlUnesc(alt)) + '" loading="lazy" referrerpolicy="no-referrer">');
      });
      safe = safe.replace(/\[([^\]]+)\]\(([^)\s]+)(?:\s+[^)]*)?\)/g, function (m, label, url) {
        var resolved = resolveUrl(htmlUnesc(url), false);
        var htmlLabel = restore(label);
        if (!resolved) return htmlLabel;
        return stash('<a href="' + esc(resolved) + '" data-ext="1" rel="noopener noreferrer">' + htmlLabel + '</a>');
      });
      safe = safe.replace(/\*\*([^*\n]+)\*\*/g, '<strong>$1</strong>');
      safe = safe.replace(/__([^_\n]+)__/g, '<strong>$1</strong>');
      safe = safe.replace(/(^|[^\w*])\*([^*\n]+)\*/g, '$1<em>$2</em>');
      safe = safe.replace(/~~([^~\n]+)~~/g, '<del>$1</del>');
      return restore(safe);
    }

    function splitTableRow(line) {
      var s = line.trim();
      if (s.charAt(0) === '|') s = s.slice(1);
      if (s.charAt(s.length - 1) === '|') s = s.slice(0, -1);
      return s.split('|').map(function (cell) { return cell.trim(); });
    }

    function isTableSep(line) {
      return /^\s*\|?\s*:?-{3,}:?\s*(\|\s*:?-{3,}:?\s*)+\|?\s*$/.test(line);
    }

    function renderBlocks(srcLines) {
      var out = [];
      var state = { index: 0 };

      function listMatch(line) {
        return line.match(/^(\s*)([-*+]|\d+[.)])\s+(.*)$/);
      }

      function indentWidth(ws) {
        return String(ws || '').replace(/\t/g, '    ').length;
      }

      function isOrdered(marker) {
        return /^\d/.test(marker);
      }

      function parseListAt(indent, depth) {
        var first = listMatch(srcLines[state.index]);
        if (!first) return null;
        var ordered = isOrdered(first[2]);
        var node = { ordered: ordered, items: [] };
        while (state.index < srcLines.length) {
          var raw = srcLines[state.index];
          if (/^\s*$/.test(raw)) {
            var next = state.index + 1;
            while (next < srcLines.length && /^\s*$/.test(srcLines[next])) next++;
            var look = next < srcLines.length ? listMatch(srcLines[next]) : null;
            if (look && indentWidth(look[1]) >= indent) { state.index = next; continue; }
            break;
          }
          var m = listMatch(raw);
          if (!m) break;
          var ind = indentWidth(m[1]);
          if (ind < indent) break;
          if (ind > indent) {
            if (!node.items.length) break;
            if (depth < 8) {
              var child = parseListAt(ind, depth + 1);
              if (child) { node.items[node.items.length - 1].children.push(child); continue; }
            }
            node.items[node.items.length - 1].html += '<br>' + inlineMarkdown(m[3]);
            state.index++;
            continue;
          }
          if (isOrdered(m[2]) !== ordered) break;
          state.index++;
          var text = m[3];
          var extra = [];
          while (state.index < srcLines.length) {
            var line = srcLines[state.index];
            if (/^\s*$/.test(line) || listMatch(line)) break;
            var nextIndent = indentWidth((line.match(/^\s*/) || [''])[0]);
            if (nextIndent > ind) { extra.push(line.trim()); state.index++; } else break;
          }
          var task = text.match(/^\[([ xX])\]\s+(.*)$/);
          var itemHtml;
          if (task) {
            itemHtml = '<input type="checkbox" disabled' + (task[1].toLowerCase() === 'x' ? ' checked' : '') + '> ' + inlineMarkdown(task[2]);
          } else {
            itemHtml = inlineMarkdown(text);
          }
          if (extra.length) itemHtml += '<br>' + extra.map(inlineMarkdown).join('<br>');
          node.items.push({ html: itemHtml, children: [] });
        }
        return node;
      }

      function renderListNode(node) {
        var tag = node.ordered ? 'ol' : 'ul';
        return '<' + tag + '>' + node.items.map(function (item) {
          return '<li>' + item.html + item.children.map(renderListNode).join('') + '</li>';
        }).join('') + '</' + tag + '>';
      }

      while (state.index < srcLines.length) {
        var line = srcLines[state.index];
        if (/^\s*$/.test(line)) { state.index++; continue; }

        var fence = line.match(/^\s{0,3}(```+|~~~+)/);
        if (fence) {
          var marker = fence[1];
          var closer = new RegExp('^\\s{0,3}' + marker.charAt(0) + '{' + marker.length + ',}\\s*$');
          var code = [];
          state.index++;
          while (state.index < srcLines.length && !closer.test(srcLines[state.index])) { code.push(srcLines[state.index]); state.index++; }
          if (state.index < srcLines.length) state.index++;
          out.push('<pre><code>' + esc(code.join('\n')) + '</code></pre>');
          continue;
        }

        var heading = line.match(/^\s{0,3}(#{1,6})\s+(.*?)\s*#*\s*$/);
        if (heading) {
          var level = heading[1].length;
          out.push('<h' + level + '>' + inlineMarkdown(heading[2]) + '</h' + level + '>');
          state.index++;
          continue;
        }

        if (/^\s{0,3}([-*_])(?:\s*\1){2,}\s*$/.test(line)) {
          out.push('<hr>');
          state.index++;
          continue;
        }

        if (/^\s{0,3}>/.test(line)) {
          var quote = [];
          while (state.index < srcLines.length && /^\s{0,3}>/.test(srcLines[state.index])) {
            quote.push(srcLines[state.index].replace(/^\s{0,3}>\s?/, ''));
            state.index++;
          }
          out.push('<blockquote>' + renderBlocks(quote) + '</blockquote>');
          continue;
        }

        if (line.indexOf('|') >= 0 && state.index + 1 < srcLines.length && isTableSep(srcLines[state.index + 1])) {
          var header = splitTableRow(line);
          var aligns = splitTableRow(srcLines[state.index + 1]).map(function (cell) {
            var left = cell.charAt(0) === ':';
            var right = cell.charAt(cell.length - 1) === ':';
            return left && right ? 'center' : left ? 'left' : right ? 'right' : '';
          });
          function alignAttr(index) {
            return aligns[index] ? ' style="text-align:' + aligns[index] + '"' : '';
          }
          var table = '<table><thead><tr>' + header.map(function (cell, index) {
            return '<th' + alignAttr(index) + '>' + inlineMarkdown(cell) + '</th>';
          }).join('') + '</tr></thead><tbody>';
          state.index += 2;
          while (state.index < srcLines.length && !/^\s*$/.test(srcLines[state.index]) && srcLines[state.index].indexOf('|') >= 0) {
            var cells = splitTableRow(srcLines[state.index]);
            table += '<tr>' + cells.map(function (cell, index) {
              return '<td' + alignAttr(index) + '>' + inlineMarkdown(cell) + '</td>';
            }).join('') + '</tr>';
            state.index++;
          }
          out.push('<div class="table-wrap">' + table + '</tbody></table></div>');
          continue;
        }

        if (listMatch(line)) {
          var node = parseListAt(indentWidth((line.match(/^\s*/) || [''])[0]), 0);
          if (node && node.items.length) out.push(renderListNode(node));
          else state.index++;
          continue;
        }

        var para = [];
        while (state.index < srcLines.length) {
          var cur = srcLines[state.index];
          if (/^\s*$/.test(cur)) break;
          if (listMatch(cur) || /^\s{0,3}(#{1,6})\s+/.test(cur) || /^\s{0,3}(```+|~~~+)/.test(cur) || /^\s{0,3}>/.test(cur) || /^\s{0,3}([-*_])(?:\s*\1){2,}\s*$/.test(cur)) break;
          if (cur.indexOf('|') >= 0 && state.index + 1 < srcLines.length && isTableSep(srcLines[state.index + 1])) break;
          para.push(cur.trim());
          state.index++;
        }
        if (!para.length) { para.push(line.trim()); state.index++; }
        out.push('<p>' + inlineMarkdown(para.join(' ')) + '</p>');
      }
      return out.join('');
    }

    return renderBlocks(String(md || '').replace(/\r\n?/g, '\n').split('\n'));
  }

  async function openDetailVersions(card) {
    if (!card || !card.repo) return;
    var parts = String(card.repo).split('/');
    if (parts.length < 2) { toast(t('仓库信息无效', 'Invalid repository')); return; }
    openSheet('<h3 class="sheet-title">' + t('历史版本', 'Versions') + '</h3><div class="sheet-body"><p class="hint">' + t('正在加载版本列表…', 'Loading versions…') + '</p></div><div class="sheet-actions"><button class="btn ghost" data-sheet-close>' + t('关闭', 'Close') + '</button></div>');
    try {
      var res = await call('releases.list', { owner: parts[0], repo: parts[1], page: 1 });
      S.detailReleases = res;
      var items = (res && res.items) || [];
      var rows = items.map(function (item) {
        var current = S.detailRelease && S.detailRelease.entryId === card.id && S.detailRelease.release.tag === item.tag;
        return '<button class="sheet-item" data-sheet-action="detail-version" data-id="' + card.id + '" data-tag="' + esc(item.tag) + '">' + ic(current ? 'check' : 'box', 17) +
          '<span style="flex:1;min-width:0;text-align:left"><span class="rel-name">' + esc(item.name || item.tag) + '</span><small class="mono" style="display:block;color:var(--outline)">' + esc(item.tag + ' · ' + fmtDate(item.published_at)) + (item.prerelease ? ' · pre-release' : '') + '</small></span></button>';
      }).join('') || '<p class="hint">' + t('没有历史版本', 'No versions found') + '</p>';
      openSheet('<h3 class="sheet-title">' + t('历史版本 · ', 'Versions · ') + esc(card.name || card.repo) + '</h3>' +
        '<div class="sheet-body" style="gap:6px">' + rows + '</div><div class="sheet-actions"><button class="btn ghost" data-sheet-close>' + t('关闭', 'Close') + '</button></div>');
    } catch (e) {
      toast(friendlyError(e));
    }
  }

  async function loadDetailVersion(entryId, tag) {
    var card = S.cards.filter(function (c) { return c.id === Number(entryId); })[0];
    if (!card || !tag) return;
    closeSheet();
    try {
      var input = 'https://github.com/' + card.repo + '/releases/tag/' + encodeURIComponent(tag);
      var res = await call('query.release', { input: input, refresh: false });
      S.detailRelease = { entryId: card.id, release: res.release };
      S.detailTag = tag;
      S.readme = null;
      S.changelogOpen = false;
      resetAssetFilters();
      render(true);
      toast(t('已切换到 ', 'Showing ') + tag);
    } catch (e) {
      toast(friendlyError(e));
    }
  }

  async function openDetailReadme() {
    var card = S.cards.filter(function (c) { return c.id === S.detailId; })[0];
    if (!card || !card.repo) return;
    var parts = String(card.repo).split('/');
    if (parts.length < 2) { toast(t('仓库信息无效', 'Invalid repository')); return; }
    if (S.readmeBusy) return;
    S.readmeBusy = true;
    render(true);
    openSheet('<h3 class="sheet-title">README · ' + esc(card.repo) + '</h3><div class="sheet-body"><p class="hint">' + t('正在加载 README…', 'Loading README…') + '</p></div><div class="sheet-actions"><button class="btn ghost" data-sheet-close>' + t('关闭', 'Close') + '</button></div>');
    try {
      var language = S.settings && S.settings.language === 'en' ? 'en' : 'zh';
      var res = await call('readme.get', { owner: parts[0], repo: parts[1], language: language, refresh: false });
      S.detailReadme = res;
      openSheet('<h3 class="sheet-title">README · ' + esc(card.repo) + '</h3><div class="sheet-body"><div class="md-body">' + renderMarkdown(res && res.content, card.repo) + '</div></div><div class="sheet-actions"><button class="btn ghost" data-sheet-close>' + t('关闭', 'Close') + '</button></div>');
    } catch (e) {
      openSheet('<h3 class="sheet-title">README · ' + esc(card.repo) + '</h3><div class="sheet-body"><p class="hint">' + esc(friendlyError(e)) + '</p></div><div class="sheet-actions"><button class="btn ghost" data-sheet-close>' + t('关闭', 'Close') + '</button></div>');
    } finally {
      S.readmeBusy = false;
      render(true);
    }
  }

  function openCardMenu(card) {
    if (!card) return;
    openSheet('<h3 class="sheet-title">' + esc(card.name || card.repo) + '</h3>' +
      '<div class="sheet-body" style="gap:6px">' +
      '<button class="sheet-item" data-sheet-action="card-action" data-id="' + card.id + '" data-action="' + (card.pinned ? 'unpin_app' : 'pin_app') + '">' + ic('pin', 17) + (card.pinned ? t('取消置顶', 'Unpin') : t('置顶', 'Pin')) + '</button>' +
      '<button class="sheet-item" data-sheet-action="card-action" data-id="' + card.id + '" data-action="' + (card.tracking ? 'stop_tracking' : 'resume_tracking') + '">' + ic('refresh', 17) + (card.tracking ? t('暂停跟踪更新', 'Pause tracking') : t('恢复跟踪更新', 'Resume tracking')) + '</button>' +
      '<button class="sheet-item" data-sheet-action="card-action" data-id="' + card.id + '" data-action="check-one">' + ic('search', 17) + t('立即检查更新', 'Check now') + '</button>' +
      '<button class="sheet-item" data-sheet-action="subscription-open" data-id="' + card.id + '">' + ic('download', 17) + t('自动下载设置', 'Auto-download settings') + '</button>' +
      '<button class="sheet-item danger" data-sheet-action="card-action" data-id="' + card.id + '" data-action="remove_app">' + ic('trash', 17) + t('从应用库移除', 'Remove from library') + '</button>' +
      '</div><div class="sheet-actions"><button class="btn ghost" data-sheet-close>' + t('关闭', 'Close') + '</button></div>');
  }

  // ---------- actions ----------

  async function refreshAll() {
    await Promise.all([loadSettings(), loadCategories(), loadCards(), loadTasks(), loadChecks(), loadAccount(), loadCatalog(), loadStorage(), loadWebdav()]);
    S.recent = (S.settings && S.settings.recent) || S.recent;
  }

  async function runLibraryCheck(id) {
    if (S.checkBusy) return;
    S.checkBusy = true;
    S.checkProgress = null;
    render(true);
    try {
      await call('library.check', { id: id || 0, manual: true });
      markStartupCheck();
      await loadCards();
      toast(t('更新检查完成', 'Update check finished'));
    } catch (e) {
      toast(friendlyError(e));
    } finally {
      S.checkBusy = false;
      S.checkProgress = null;
      render(true);
    }
  }

  var STARTUP_CHECK_INTERVAL = 60 * 60 * 1000;
  var STARTUP_CHECK_KEY = 'startupCheckAt';

  function storedStartupCheckAt() {
    try {
      var value = Number(localStorage.getItem(STARTUP_CHECK_KEY) || 0);
      return value > 0 ? value : 0;
    } catch (e) {
      return 0;
    }
  }

  function markStartupCheck() {
    try {
      localStorage.setItem(STARTUP_CHECK_KEY, String(Date.now()));
    } catch (e) {}
  }

  function lastLibraryCheckAt() {
    var latest = storedStartupCheckAt();
    (S.cards || []).forEach(function (card) {
      var at = card && card.checked ? Date.parse(card.checked) : NaN;
      if (isFinite(at) && at > latest) latest = at;
    });
    return latest;
  }

  async function startupCheck() {
    if (S.checkBusy || !S.ready || !S.cards || !S.cards.length) return;
    var last = lastLibraryCheckAt();
    if (last && Date.now() - last < STARTUP_CHECK_INTERVAL) return;
    S.checkBusy = true;
    S.checkProgress = null;
    scheduleRender();
    try {
      await call('library.check', { id: 0, manual: true });
      markStartupCheck();
      await loadCards();
      var updates = updatesCount();
      toast(updates ? t('检查完成，' + updates + ' 个应用可更新', 'Check finished, ' + updates + ' updates available') : t('检查完成，暂无更新', 'Check finished, no updates'));
    } catch (e) {
      // Startup checks stay silent; the manual button still reports errors.
    } finally {
      S.checkBusy = false;
      S.checkProgress = null;
      if (S.ready) scheduleRender();
    }
  }

  function enqueueDownload(url, sha, size, localOnly) {
    call('downloads.add', { url: url, sha256: sha || '', size: Number(size || 0), local_only: !!localOnly }).then(function (task) {
      toast(t('已加入下载队列', 'Added to downloads'));
      S.stack = [];
      S.screen = 'downloads';
      S.tasks = S.tasks.filter(function (t) { return t.id !== task.id; });
      S.tasks.push(task);
      render(false);
      runTask(task.id);
    }).catch(function (e) {
      toast(friendlyError(e));
    });
  }

  async function clearStorageGroup(group) {
    if (!group || S.storageBusy) return;
    S.storageBusy = group;
    render(true);
    try {
      var res = await call('storage.clear', { groups: [group] });
      if (res) S.storage = res;
      await Promise.all([loadSettings(), loadCards(), loadStorage()]);
      toast(t('已清理', 'Cleared'));
    } catch (e) {
      toast(friendlyError(e));
    } finally {
      S.storageBusy = '';
      render(true);
    }
  }

  function inputValue(id) {
    var el = document.getElementById(id);
    return el ? el.value : '';
  }

  function webdavFormValues() {
    return {
      url: inputValue('webdav-url').trim(),
      username: inputValue('webdav-user').trim(),
      password: inputValue('webdav-pass'),
      path: inputValue('webdav-path').trim()
    };
  }

  function openWebdavSheet() {
    var wd = S.webdav || {};
    var pathValue = wd.path || '/github-downloader/backup.json';
    openSheet('<h3 class="sheet-title">' + t('WebDAV 备份', 'WebDAV backup') + '</h3>' +
      '<div class="sheet-body">' +
      '<div class="field"><label>' + t('服务器地址', 'Server URL') + '</label><input class="input mono" id="webdav-url" placeholder="https://example.com/dav" autocomplete="off" value="' + esc(wd.url || '') + '"></div>' +
      '<div class="field"><label>' + t('用户名', 'Username') + '</label><input class="input" id="webdav-user" autocomplete="off" value="' + esc(wd.username || '') + '"></div>' +
      '<div class="field"><label>' + t('密码', 'Password') + '</label><input class="input" id="webdav-pass" type="password" autocomplete="off" placeholder="' + esc(wd.password_set ? t('留空保持已保存密码', 'Leave blank to keep saved password') : '') + '"></div>' +
      '<div class="field"><label>' + t('备份路径', 'Backup path') + '</label><input class="input mono" id="webdav-path" autocomplete="off" value="' + esc(pathValue) + '"></div>' +
      '<p class="hint">' + t('仅支持 HTTPS；密码保存在系统密钥库中；上传和下载均使用此备份路径。', 'HTTPS only; the password stays in the system keystore; uploads and downloads use this backup path.') + '</p></div>' +
      '<div class="sheet-actions"><button class="btn ghost" data-sheet-close>' + t('取消', 'Cancel') + '</button>' +
      '<button class="btn ghost" data-sheet-action="webdav-test" ' + (S.backupBusy ? 'disabled' : '') + '>' + t('测试连接', 'Test connection') + '</button>' +
      '<button class="btn primary" data-sheet-action="webdav-save" ' + (S.backupBusy ? 'disabled' : '') + '>' + t('保存', 'Save') + '</button></div>');
  }

  function openBackupPreviewSheet(summary) {
    summary = summary || {};
    var exported = summary.exported_at ? fmtWhen(summary.exported_at) : '—';
    openSheet('<h3 class="sheet-title">' + t('导入备份', 'Import backup') + '</h3>' +
      '<div class="sheet-body"><div class="backup-summary">' +
      '<div class="u-line"><span>' + t('备份版本', 'Backup version') + '</span><b class="mono">' + esc(summary.version != null ? summary.version : '—') + '</b></div>' +
      '<div class="u-line"><span>' + t('导出时间', 'Exported') + '</span><span class="mono">' + esc(exported) + '</span></div>' +
      '<div class="u-line"><span>' + t('应用版本', 'App version') + '</span><span class="mono">' + esc(summary.app_version || '—') + '</span></div>' +
      '<div class="u-line"><span>' + t('分类', 'Categories') + '</span><b>' + esc(summary.categories || 0) + '</b></div>' +
      '<div class="u-line"><span>' + t('应用', 'Apps') + '</span><b>' + esc(summary.apps || 0) + '</b></div>' +
      '<div class="u-line"><span>' + t('自动下载订阅', 'Subscriptions') + '</span><b>' + esc(summary.subscriptions || 0) + '</b></div>' +
      '<div class="u-line"><span>' + t('包含设置', 'Includes settings') + '</span><b>' + (summary.has_settings ? t('是', 'Yes') : t('否', 'No')) + '</b></div>' +
      '</div><p class="hint">' + t('合并导入保留当前设置，只补充缺失的分类和应用；覆盖导入会用备份替换设置、分类和应用。此操作不会替换 OAuth 与 WebDAV 密码。', 'Merge keeps current settings and adds missing categories and apps; overwrite replaces settings, categories and apps. OAuth and WebDAV passwords are never replaced.') + '</p></div>' +
      '<div class="sheet-actions"><button class="btn ghost" data-sheet-close>' + t('取消', 'Cancel') + '</button>' +
      '<button class="btn ghost" data-sheet-action="backup-apply-merge">' + t('合并导入', 'Merge') + '</button>' +
      '<button class="btn ghost danger" data-sheet-action="backup-apply-overwrite">' + t('覆盖导入', 'Overwrite') + '</button></div>');
  }

  async function exportBackupLocal() {
    if (S.backupBusy) return;
    S.backupBusy = 'export';
    render(true);
    try {
      var res = await call('backup.export');
      if (!res || typeof res.content !== 'string' || !res.content) throw new Error('backup export failed');
      await call('backup.save_local', { name: res.filename || 'github-downloader-backup.json', content: res.content });
      toast(t('备份已保存到下载目录', 'Backup saved to Downloads'));
    } catch (e) {
      toast(friendlyError(e));
    } finally {
      S.backupBusy = '';
      render(true);
    }
  }

  async function previewBackupData(data) {
    var summary = await call('backup.preview', { data: data });
    S.pendingBackup = { data: data, summary: summary };
    openBackupPreviewSheet(summary);
  }

  async function importBackupLocal() {
    if (S.backupBusy) return;
    S.backupBusy = 'import';
    render(true);
    try {
      var picked = await call('backup.pick_local');
      if (!picked || typeof picked.content !== 'string') return;
      await previewBackupData(picked.content);
    } catch (e) {
      toast(friendlyError(e));
    } finally {
      S.backupBusy = '';
      render(true);
    }
  }

  async function uploadWebdavBackup() {
    if (S.backupBusy) return;
    S.backupBusy = 'upload';
    render(true);
    try {
      var res = await call('backup.webdav_upload');
      toast(t('已上传备份', 'Backup uploaded') + (res && res.path ? ' · ' + res.path : ''));
    } catch (e) {
      toast(friendlyError(e));
    } finally {
      S.backupBusy = '';
      render(true);
    }
  }

  async function downloadWebdavBackup() {
    if (S.backupBusy) return;
    S.backupBusy = 'download';
    render(true);
    try {
      var res = await call('backup.webdav_download');
      if (!res || typeof res.data !== 'string' || !res.data) throw new Error('webdav_backup_missing');
      await previewBackupData(res.data);
    } catch (e) {
      toast(friendlyError(e));
    } finally {
      S.backupBusy = '';
      render(true);
    }
  }

  async function saveWebdavForm() {
    if (S.backupBusy) return;
    S.backupBusy = 'webdav-save';
    try {
      var view = await call('backup.webdav_save', webdavFormValues());
      S.webdav = view;
      closeSheet();
      toast(t('WebDAV 已保存', 'WebDAV saved'));
    } catch (e) {
      toast(friendlyError(e));
    } finally {
      S.backupBusy = '';
      render(true);
    }
  }

  async function testWebdavForm() {
    if (S.backupBusy) return;
    S.backupBusy = 'webdav-test';
    try {
      await call('backup.webdav_test', webdavFormValues());
      toast(t('WebDAV 连接成功', 'WebDAV connection succeeded'));
    } catch (e) {
      toast(friendlyError(e));
    } finally {
      S.backupBusy = '';
      render(true);
    }
  }

  async function applyBackup(mode) {
    if (!S.pendingBackup || S.backupBusy) return;
    var data = S.pendingBackup.data;
    S.backupBusy = 'apply';
    try {
      var res = await call('backup.apply', { data: data, mode: mode });
      S.pendingBackup = null;
      closeSheet();
      await Promise.all([loadSettings(), loadCategories(), loadCards(), loadStorage()]);
      var msg = t('导入完成', 'Import finished') + ' · ' + t('新增 ', 'added ') + ((res && res.apps_added) || 0);
      if (res && res.apps_skipped) msg += ' · ' + t('跳过 ', 'skipped ') + res.apps_skipped;
      if (res && res.apps_failed) msg += ' · ' + t('失败 ', 'failed ') + res.apps_failed;
      if (res && res.subscriptions) msg += ' · ' + t('订阅 ', 'subscriptions ') + res.subscriptions;
      if (res && res.subscriptions_failed) msg += ' · ' + t('订阅失败 ', 'subscription failed ') + res.subscriptions_failed;
      toast(msg);
    } catch (e) {
      toast(friendlyError(e));
    } finally {
      S.backupBusy = '';
      render(true);
    }
  }

  function startDownloadFromButton(btn) {
    var url = btn.dataset.url;
    if (!url) return;
    var sha = btn.dataset.sha || '';
    var size = Number(btn.dataset.size || 0);
    var name = btn.dataset.name || '';
    var localOnly = S.screen === 'query';
    var platform = assetPlatform(name);
    if (platform !== 'Android' && platform !== 'Unknown') {
      S.pendingDownload = { url: url, sha: sha, size: size, name: name, platform: platform, localOnly: localOnly };
      openSheet('<h3 class="sheet-title">' + t('平台不匹配', 'Platform mismatch') + '</h3>' +
        '<div class="sheet-body"><p class="hint">' + t('该附件为 ', 'This asset is for ') + esc(platform) + t('，与当前 Android 系统不符。仍要下载吗？', ', not Android. Download anyway?') + '</p>' +
        '<p class="mono" style="word-break:break-all">' + esc(name) + '</p></div>' +
        '<div class="sheet-actions"><button class="btn ghost" data-sheet-close>' + t('取消', 'Cancel') + '</button>' +
        '<button class="btn primary" data-sheet-action="download-confirm">' + t('仍要下载', 'Download anyway') + '</button></div>');
      return;
    }
    enqueueDownload(url, sha, size, localOnly);
  }

  function runTask(id) {
    call('downloads.run', { id: id }).then(async function () {
      await loadTasks();
      await loadCards();
      if (S.screen === 'downloads' || S.screen === 'apps' || S.screen === 'overview') render(true);
    }).catch(async function (e) {
      await loadTasks();
      toast(friendlyError(e));
      if (S.screen === 'downloads') render(true);
    });
  }

  async function patchSettings(patch) {
    try {
      if ('project_cache_hours' in patch) patch.project_cache_hours = Number(patch.project_cache_hours);
      if ('check_hours' in patch) patch.check_hours = Number(patch.check_hours);
      S.settings = await call('settings.set', patch);
      S.recent = S.settings.recent || S.recent;
      await syncMaintenance();
      applyTheme();
      render(true);
    } catch (e) {
      toast(friendlyError(e));
    }
  }

  function cycleList(list, current) {
    var index = list.indexOf(current);
    return list[(index + 1) % list.length];
  }

  async function handleCycle(act) {
    var s = S.settings;
    var options = s.options || {};
    if (act === 'cycle-max') return patchSettings({ max_active: cycleList(options.max_active || [2, 3, 0], s.max_active) });
    if (act === 'cycle-bandwidth') return patchSettings({ max_bytes_per_second: cycleList([0, 1048576, 2097152, 5242880], s.max_bytes_per_second) });
    if (act === 'cycle-refresh') return patchSettings({ refresh_minutes: cycleList(options.refresh_minutes || [0, 30, 60, 360], s.refresh_minutes) });
    if (act === 'cycle-theme') return patchSettings({ theme: cycleList(options.themes || ['theme_system', 'theme_light', 'theme_dark'], s.theme) });
    if (act === 'cycle-lang') return patchSettings({ language: cycleList(options.languages || ['zh-Hans', 'en'], s.language) });
  }

  async function handleSwitch(key, btn) {
    var s = S.settings;
    var patch = {};
    switch (key) {
      case 'mapping': patch.mapping = !s.mapping; break;
      case 'fallback': patch.fallback = !s.fallback; break;
      case 'auto': patch.auto = !s.auto; break;
      case 'app_update': patch.auto_app_update = !s.auto_app_update; break;
      case 'include': patch.include_prereleases = !s.include_prereleases; break;
      case 'doh': {
        var index = Number(btn && btn.dataset.index);
        if (!Number.isFinite(index) || !s.doh || !s.doh[index]) return;
        var doh = s.doh.map(function (d) { return !!d.enabled; });
        doh[index] = !doh[index];
        patch.doh_enabled = doh;
        break;
      }
      case 'relay': {
        var id = btn && btn.dataset.relayId;
        var list = s.relays || [];
        var target = list.filter(function (r) { return r.id === id; })[0];
        if (!target) return;
        patch.relays = list.map(function (r) { return { id: r.id, enabled: r.id === id ? !r.enabled : !!r.enabled }; });
        break;
      }
      default: return;
    }
    await patchSettings(patch);
  }

  async function refreshHosts() {
    if (S.hostsBusy) return;
    S.hostsBusy = true;
    if (S.screen === 'addresses') render(true);
    try {
      await call('hosts.refresh');
      await Promise.all([loadHosts(), loadSettings()]);
      toast(t('官方映射已刷新', 'Official mapping refreshed'));
    } catch (e) {
      S.hostsError = friendlyError(e);
      toast(S.hostsError);
    } finally {
      S.hostsBusy = false;
      if (S.screen === 'addresses') render(true);
    }
  }

  async function startHostAuto() {
    if (S.hostsBusy || (S.hosts && S.hosts.local_running)) return;
    if (S.hosts && !S.hosts.mapping) { toast(t('请先开启官方 IP 优选', 'Enable official IP mapping first')); return; }
    S.hostsBusy = true;
    S.hostsProgress = null;
    if (S.screen === 'addresses') render(true);
    try {
      var res = await call('hosts.local.start');
      if (res) S.hosts = res;
      toast(t('本地自动优选完成', 'Local selection finished'));
    } catch (e) {
      var message = String(e && e.message ? e.message : e);
      if (/cancel/i.test(message)) toast(t('已取消自动优选', 'Selection canceled'));
      else toast(friendlyError(e));
    } finally {
      S.hostsBusy = false;
      S.hostsProgress = null;
      try {
        await loadHosts();
      } catch (ignore) {}
      if (S.screen === 'addresses') render(true);
    }
  }

  async function cancelHostAuto() {
    try {
      var res = await call('hosts.local.cancel');
      if (res && res.cancelled) toast(t('正在取消自动优选…', 'Canceling selection…'));
      else toast(t('当前没有进行中的优选', 'No selection is running'));
    } catch (e) {
      toast(friendlyError(e));
    }
  }

  async function clearLocalChoices() {
    if (S.hostsBusy) return;
    S.hostsBusy = true;
    if (S.screen === 'addresses') render(true);
    try {
      var res = await call('hosts.local.clear', { host: '' });
      if (res) S.hosts = res;
      toast(t('已清除本地优选', 'Local choices cleared'));
    } catch (e) {
      toast(friendlyError(e));
    } finally {
      S.hostsBusy = false;
      if (S.screen === 'addresses') render(true);
    }
  }

  async function clearHostOverride(host) {
    if (!host || S.hostsBusy) return;
    S.hostsBusy = true;
    if (S.screen === 'addresses') render(true);
    try {
      var res = await call('hosts.clear_override', { host: host });
      if (res) S.hosts = res;
      toast(t('已清除手动 IP', 'Manual IP cleared'));
    } catch (e) {
      toast(friendlyError(e));
    } finally {
      S.hostsBusy = false;
      if (S.screen === 'addresses') render(true);
    }
  }

  async function probeAllRelays() {
    if (S.relayBusy || S.relayBatchBusy) return;
    var relays = (S.settings.relays || []).slice();
    if (!relays.length) { toast(t('暂无下载线路', 'No download routes')); return; }
    S.relayBatchBusy = true;
    S.relayBatchDone = 0;
    S.relayBatchTotal = relays.length;
    if (S.screen === 'routes') render(true);
    try {
      for (var i = 0; i < relays.length; i++) {
        S.relayBusy = relays[i].id;
        S.relayBatchDone = i;
        if (S.screen === 'routes') render(true);
        try {
          await call('relays.probe', { id: relays[i].id });
        } catch (ignore) {}
        try { await loadSettings(); } catch (ignore) {}
        S.relayBusy = '';
        S.relayBatchDone = i + 1;
      }
      toast(t('全部线路测速完成', 'All route probes finished'));
    } finally {
      S.relayBusy = '';
      S.relayBatchBusy = false;
      S.relayBatchDone = 0;
      S.relayBatchTotal = 0;
      if (S.screen === 'routes') render(true);
    }
  }

  async function probeRelay(id) {
    if (!id || S.relayBusy || S.relayBatchBusy) return;
    S.relayBusy = id;
    if (S.screen === 'routes') render(true);
    try {
      await call('relays.probe', { id: id });
      await loadSettings();
      toast(t('线路测速完成', 'Route probe finished'));
    } catch (e) {
      toast(friendlyError(e));
    } finally {
      S.relayBusy = '';
      if (S.screen === 'routes') render(true);
    }
  }

  async function moveRelay(index, delta) {
    var s = S.settings;
    var list = (s.relays || []).slice();
    var target = index + delta;
    if (index < 0 || target < 0 || index >= list.length || target >= list.length) return;
    var moved = list[index];
    list[index] = list[target];
    list[target] = moved;
    await patchSettings({ relays: list.map(function (r) { return { id: r.id, enabled: !!r.enabled }; }) });
  }

  async function saveRelayPatch(patch, message) {
    try {
      S.settings = await call('settings.set', patch);
      S.recent = S.settings.recent || S.recent;
      applyTheme();
      toast(message);
      render(true);
    } catch (e) {
      toast(friendlyError(e));
    }
  }

  async function deleteRelay(id) {
    var s = S.settings || {};
    var target = (s.relays || []).filter(function (r) { return r.id === id; })[0];
    if (!target) return;
    var patch = { relays: (s.relays || []).filter(function (r) { return r.id !== id; }).map(function (r) { return { id: r.id, enabled: !!r.enabled }; }) };
    if (id.indexOf('custom:') === 0) {
      var targetHost = String(target.host || '').toLowerCase();
      patch.custom_relays = (s.custom_relays || []).filter(function (raw) {
        var p = parseRelayOrigin(raw);
        return !p || p.host !== targetHost;
      });
    }
    await saveRelayPatch(patch, t('已删除下载线路', 'Download route deleted'));
  }

  async function restorePresetRelays() {
    var s = S.settings || {};
    var presets = s.preset_relays || [];
    if (!presets.length) { toast(t('暂无预置线路', 'No preset routes')); return; }
    var presetIDs = {};
    var relays = presets.map(function (p) { presetIDs[p.id] = true; return { id: p.id, enabled: true }; });
    (s.relays || []).forEach(function (r) {
      if (!presetIDs[r.id]) relays.push({ id: r.id, enabled: !!r.enabled });
    });
    await saveRelayPatch({ relays: relays }, t('已恢复预置线路', 'Preset routes restored'));
  }

  async function moveAssetRoute(index, delta) {
    var list = (S.settings.asset_order || []).slice();
    var target = index + delta;
    if (index < 0 || target < 0 || index >= list.length || target >= list.length) return;
    var moved = list[index];
    list[index] = list[target];
    list[target] = moved;
    await patchSettings({ asset_order: list });
  }

  async function retestHost(host) {
    if (!host || S.diagHostBusy || S.diagBusy) return;
    S.diagHostBusy = host;
    if (S.screen === 'diagnostics' || S.screen === 'overview') render(true);
    try {
      var res = await call('diagnostics.check', { host: host });
      if (res && res.check) mergeCheck(res.check);
      toast(t('检测完成', 'Check finished'));
    } catch (e) {
      toast(friendlyError(e));
    } finally {
      S.diagHostBusy = '';
      if (S.screen === 'diagnostics' || S.screen === 'overview') render(true);
    }
  }

  var QUERY_CACHE_TTL = 15 * 60 * 1000;
  var QUERY_CACHE_LIMIT = 30;
  var QUERY_HISTORY_LIMIT = 30;

  function queryCacheKey(value) {
    return String(value || '').trim().toLowerCase();
  }

  function queryRepoFromInput(value) {
    var raw = String(value || '').trim();
    if (/\/releases\/tag\//i.test(raw)) return '';
    var match = raw.match(/github\.com\/([^\/\s]+)\/([^\/\s#?]+)/i);
    if (match) return (match[1] + '/' + match[2]).replace(/\.git$/i, '').toLowerCase();
    var trimmed = raw.replace(/^\/+|\/+$/g, '').toLowerCase();
    return trimmed.indexOf('/') > 0 && trimmed.indexOf(' ') < 0 ? trimmed : '';
  }

  function queryCacheGet(key) {
    var entry = S.queryCache[key];
    if (!entry) return null;
    if (Date.now() - entry.at > QUERY_CACHE_TTL) {
      delete S.queryCache[key];
      return null;
    }
    return entry.value;
  }

  function queryCacheLookup(input) {
    var keys = [queryCacheKey(input)];
    var repo = queryRepoFromInput(input);
    if (repo && keys.indexOf(repo) < 0) keys.push(repo);
    for (var i = 0; i < keys.length; i++) {
      var value = queryCacheGet(keys[i]);
      if (value) return value;
    }
    return null;
  }

  function queryCacheSet(key, value) {
    if (!key) return;
    var keys = Object.keys(S.queryCache);
    if (!S.queryCache[key] && keys.length >= QUERY_CACHE_LIMIT) {
      var oldestKey = keys[0], oldestAt = S.queryCache[oldestKey] ? S.queryCache[oldestKey].at : 0;
      keys.forEach(function (k) {
        if (S.queryCache[k] && S.queryCache[k].at < oldestAt) { oldestAt = S.queryCache[k].at; oldestKey = k; }
      });
      delete S.queryCache[oldestKey];
    }
    S.queryCache[key] = { at: Date.now(), value: value };
  }

  function promoteRecent(repo) {
    if (!repo) return;
    var path = String(repo).trim();
    var list = (S.recent || []).filter(function (item) { return repoKey(item) !== repoKey(path); });
    list.unshift(path);
    S.recent = list.slice(0, QUERY_HISTORY_LIMIT);
  }

  function showCachedQuery(entry) {
    S.queryError = '';
    S.queryResult = entry.result || null;
    S.queryRepo = entry.repo || (entry.result && entry.result.repo) || '';
    S.queryTag = entry.tag || (entry.result && entry.result.release && entry.result.release.tag) || '';
    S.queryReleases = entry.releases || null;
    S.recentOpen = false;
    promoteRecent(S.queryRepo);
    resetAssetFilters();
    render(true);
  }

  async function runQuery() {
    var input = S.queryInput.trim();
    if (!input) { toast(t('请输入仓库地址或 owner/repo', 'Enter a repository or owner/repo')); return; }
    if (S.queryBusy) return;
    var cached = queryCacheLookup(input);
    if (cached) {
      showCachedQuery(cached);
      return;
    }
    var seq = ++S.querySeq;
    S.queryBusy = true;
    S.queryError = '';
    render(true);
    try {
      var res = await call('query.release', { input: input, refresh: false });
      if (seq !== S.querySeq) return;
      S.queryResult = res;
      S.queryRepo = (res && res.repo) || '';
      S.queryTag = (res && res.release && res.release.tag) || '';
      S.queryReleases = null;
      S.recent = (res && res.recent) || [];
      S.recentOpen = false;
      resetAssetFilters();
      var parts = S.queryRepo.split('/');
      if (parts.length >= 2) {
        try {
          var list = await call('releases.list', { owner: parts[0], repo: parts[1], page: 1 });
          if (seq === S.querySeq && S.queryRepo === res.repo) S.queryReleases = (list && list.items) || [];
        } catch (ignore) {}
      }
      if (seq !== S.querySeq) return;
      var entry = { result: res, repo: S.queryRepo, tag: S.queryTag, releases: S.queryReleases };
      queryCacheSet(queryCacheKey(input), entry);
      if (S.queryRepo && queryRepoFromInput(input)) queryCacheSet(queryCacheKey(S.queryRepo), entry);
      if (S.queryRepo && S.queryTag) {
        queryCacheSet('tag:' + repoKey(S.queryRepo) + '@' + String(S.queryTag).toLowerCase(), { result: res, repo: S.queryRepo, tag: S.queryTag });
      }
    } catch (e) {
      if (seq !== S.querySeq) return;
      S.queryError = friendlyError(e);
      S.queryResult = null;
    } finally {
      if (seq === S.querySeq) {
        S.queryBusy = false;
        render(true);
      }
    }
  }

  async function loadQueryTag(tag) {
    if (!tag || !S.queryRepo || S.queryBusy) return;
    var repo = S.queryRepo;
    var key = 'tag:' + repoKey(repo) + '@' + String(tag).toLowerCase();
    var cached = queryCacheGet(key);
    if (cached) {
      S.queryError = '';
      S.queryResult = cached.result;
      S.queryRepo = cached.repo || repo;
      S.queryTag = tag;
      resetAssetFilters();
      render(true);
      return;
    }
    var seq = ++S.querySeq;
    S.queryBusy = true;
    S.queryError = '';
    render(true);
    try {
      var res = await call('query.release', { input: 'https://github.com/' + repo + '/releases/tag/' + encodeURIComponent(tag), refresh: false });
      if (seq !== S.querySeq) return;
      S.queryResult = res;
      S.queryRepo = (res && res.repo) || repo;
      S.queryTag = tag;
      resetAssetFilters();
      queryCacheSet(key, { result: res, repo: S.queryRepo, tag: tag });
    } catch (e) {
      if (seq !== S.querySeq) return;
      S.queryError = friendlyError(e);
    } finally {
      if (seq === S.querySeq) {
        S.queryBusy = false;
        render(true);
      }
    }
  }

  function repoKey(value) {
    return String(value || '').trim().toLowerCase();
  }

  async function queryAdd() {
    var repo = S.queryRepo || (S.queryResult && S.queryResult.repo) || '';
    if (!repo || S.queryBusy) return;
    if (S.cards.some(function (c) { return repoKey(c.repo) === repoKey(repo); })) {
      toast(t('已在“我的应用”中，无需重复添加', 'Already in My Apps'));
      return;
    }
    S.queryBusy = true;
    render(true);
    try {
      var category = S.categories.length ? S.categories[0].id : 0;
      await call('library.add', { input: repo, category: category });
      await Promise.all([loadCards(), loadCategories()]);
      if (S.importCat == null && S.categories.length) S.importCat = S.categories[0].id;
      toast(t('已添加到“我的应用”', 'Added to My Apps'));
    } catch (e) {
      if (/already in library|already added|已在/.test(String(e && e.message ? e.message : e))) {
        await loadCards().catch(function () {});
        toast(t('已在“我的应用”中，无需重复添加', 'Already in My Apps'));
      } else {
        toast(friendlyError(e));
      }
    } finally {
      S.queryBusy = false;
      render(true);
    }
  }

  async function starsPreview(mine) {
    var user = S.importUser.trim();
    if (!mine && !user) { toast(t('请输入 GitHub 用户名', 'Enter a GitHub username')); return; }
    if (S.starsBusy) return;
    S.starsBusy = true;
    S.starsError = '';
    render(true);
    try {
      var res = await call('stars.start', { user: mine ? '' : user, mine: !!mine });
      S.stars = { rows: (res && res.rows) || [] };
      S.starsMore = !!(res && res.more);
      S.checked = new Set();
      S.lang = 'all';
    } catch (e) {
      S.starsError = friendlyError(e);
      S.stars = null;
    } finally {
      S.starsBusy = false;
      render(true);
    }
  }

  async function starsMore() {
    if (S.starsBusy || !S.stars) return;
    S.starsBusy = true;
    render(true);
    try {
      var res = await call('stars.more');
      var seen = new Set(S.stars.rows.map(function (r) { return r.id; }));
      ((res && res.rows) || []).forEach(function (row) { if (!seen.has(row.id)) { S.stars.rows.push(row); seen.add(row.id); } });
      S.starsMore = !!(res && res.more);
    } catch (e) {
      S.starsError = friendlyError(e);
    } finally {
      S.starsBusy = false;
      render(true);
    }
  }

  async function starsImport() {
    if (!S.stars || !S.checked.size || S.starsBusy) return;
    S.starsBusy = true;
    S.starsError = '';
    render(true);
    try {
      var result = await call('stars.import', { ids: Array.from(S.checked), category: Number(S.importCat || 0) });
      toast(t('已导入 ', 'Imported ') + (result.added || 0) + t(' 个', '') + ((result.skipped || 0) ? ' · ' + t('跳过 ', 'skipped ') + result.skipped : ''));
      S.checked = new Set();
      S.stars = null;
      await loadCards();
    } catch (e) {
      S.starsError = friendlyError(e);
    } finally {
      S.starsBusy = false;
      render(true);
    }
  }

  async function runDiagnostics(silent) {
    if (S.diagBusy) return;
    S.diagBusy = true;
    render(true);
    try {
      var res = await call('diagnostics.run');
      if (res && res.checks) S.checks = res.checks;
      if (res && res.at) S.diagAt = res.at;
      await loadSettings();
      if (!silent) toast(t('诊断完成', 'Diagnostics finished'));
    } catch (e) {
      if (!silent) toast(friendlyError(e));
    } finally {
      S.diagBusy = false;
      render(true);
    }
  }

  async function refreshOverview() {
    try {
      await call('hosts.refresh');
      await Promise.all([loadSettings(), loadChecks(), loadCards(), loadTasks()]);
      toast(t('已刷新连接概览', 'Overview refreshed'));
    } catch (e) {
      toast(friendlyError(e));
    }
    render(true);
  }

  async function checkUpdate() {
    if (S.updateBusy) return;
    S.updateBusy = true;
    S.updateError = '';
    render(true);
    try {
      S.update = await call('update.check');
    } catch (e) {
      S.updateError = friendlyError(e);
    } finally {
      S.updateBusy = false;
      render(true);
    }
  }

  async function downloadUpdate() {
    if (!S.update || !S.update.url || S.updateBusy) return;
    S.updateBusy = true;
    S.updateError = '';
    render(true);
    try {
      var ready = await call('update.download', { url: S.update.url, sha256: S.update.sha256 || '', size: S.update.size || 0 });
      S.updatePath = (ready && ready.path) || '';
      S.updateBusy = false;
      render(true);
      if (S.updatePath) await installUpdate();
    } catch (e) {
      S.updateError = friendlyError(e);
    } finally {
      S.updateBusy = false;
      render(true);
    }
  }

  async function installUpdate() {
    if (!S.updatePath) { toast(t('请先下载更新', 'Download the update first')); return; }
    try {
      await call('update.install', { path: S.updatePath });
    } catch (e) {
      var message = String(e && e.message ? e.message : e);
      if (/permission/i.test(message)) toast(t('已打开设置：请允许安装未知应用，返回后再点安装', 'Allow installing unknown apps, then return and install again'));
      else toast(friendlyError(e));
    }
  }

  async function taskAction(act, id) {
    if (!id) return;
    try {
      if (act === 'task-pause') {
        var list = await call('downloads.pause', { id: id });
        if (Array.isArray(list)) S.tasks = list;
        toast(t('已暂停', 'Paused'));
        scheduleRender();
      } else if (act === 'task-cancel') {
        var next = await call('downloads.cancel', { id: id });
        if (Array.isArray(next)) S.tasks = next;
        toast(t('已取消', 'Canceled'));
        scheduleRender();
      } else if (act === 'task-resume') {
        toast(t('继续下载', 'Resuming'));
        runTask(id);
      } else if (act === 'tasks-clear') {
        var left = await call('downloads.clear');
        if (Array.isArray(left)) S.tasks = left;
        await loadTasks();
        render(true);
      }
    } catch (e) {
      toast(friendlyError(e));
      await loadTasks().catch(function () {});
      scheduleRender();
    }
  }

  var SHEET_ACTIONS = {
    'host-override-save': async function (btn) {
      var host = btn.dataset.host || '';
      var raw = inputValue('host-override-input');
      var ips = String(raw || '').split(/[\s,;]+/).map(function (item) { return item.trim(); }).filter(function (item) { return !!item; });
      try {
        var res = ips.length ? await call('hosts.override', { host: host, ips: ips }) : await call('hosts.clear_override', { host: host });
        if (res) S.hosts = res;
        closeSheet();
        toast(t('已保存手动 IP', 'Manual IP saved'));
        if (S.screen === 'addresses') render(true);
      } catch (e) {
        toast(friendlyError(e));
      }
    },
    'category-add': async function () {
      var input = document.getElementById('cat-new-name');
      var name = input ? input.value.trim() : '';
      if (!name) { toast(t('请输入标签名称', 'Enter a tag name')); return; }
      try {
        await call('categories.save', { id: 0, name: name, icon: '', color: '', sort_order: S.categories.length });
        await loadCategories();
        openCategorySheet();
        render(true);
      } catch (e) {
        toast(friendlyError(e));
      }
    },
    'app-move-pick': async function (btn) {
      try {
        await call('library.category', { id: Number(btn.dataset.id), category: Number(btn.dataset.cat) });
        closeSheet();
        S.swipeOpenId = null;
        toast(t('已切换标签', 'Tag changed'));
        await loadCards();
        render(true);
      } catch (e) {
        toast(friendlyError(e));
      }
    },
    'add-app-submit': async function () {
      var input = document.getElementById('add-input');
      var cat = document.getElementById('add-cat');
      var value = input ? input.value.trim() : '';
      if (!value) { toast(t('请输入 owner/repo 或 GitHub 链接', 'Enter owner/repo or a GitHub URL')); return; }
      var category = cat ? Number(cat.value) : 0;
      try {
        await call('library.add', { input: value, category: category });
        closeSheet();
        toast(t('已添加应用', 'App added'));
        await loadCards();
        render(true);
      } catch (e) {
        toast(friendlyError(e));
      }
    },
    'token-save': async function () {
      var el = document.getElementById('pat-token');
      var token = el ? el.value.trim() : '';
      if (token.length < 20) {
        toast(t('请输入有效的 PAT 令牌', 'Enter a valid PAT'));
        return;
      }
      await saveToken(token);
    },
    'oauth-save': async function () {
      var idEl = document.getElementById('oauth-id');
      var secEl = document.getElementById('oauth-secret');
      var clientId = idEl ? idEl.value.trim() : '';
      var clientSecret = secEl ? secEl.value.trim() : '';
      if (!clientId || !clientSecret) {
        toast(t('请填写 Client ID 和 Client Secret', 'Enter both Client ID and Client Secret'));
        return;
      }
      try {
        await call('oauth.save', { client_id: clientId, client_secret: clientSecret });
        closeSheet();
        toast(t('已保存，正在重新打开应用…', 'Saved, reopening app…'));
      } catch (e) {
        toast(oauthError(e));
      }
    },
    'oauth-clear': async function () {
      try {
        await call('oauth.save', { clear: true });
        closeSheet();
        toast(t('已清除，正在重新打开应用…', 'Cleared, reopening app…'));
      } catch (e) {
        toast(oauthError(e));
      }
    },
    'subscription-open': async function (btn) {
      var id = Number(btn.dataset.id || S.detailId || 0);
      closeSheet();
      if (id) openSubscriptionConfig(id);
    },
    'subscription-save': async function () {
      var sub = S.sub;
      if (!sub) return;
      var enabled = document.getElementById('sub-enabled').value === '1';
      var mode = document.getElementById('sub-mode').value;
      var extension = document.getElementById('sub-ext').value.trim();
      var include = document.getElementById('sub-include').value;
      var exclude = document.getElementById('sub-exclude').value;
      try {
        await call('subscription.set', {
          entry_id: sub.entryId, repository_id: sub.repoId, enabled: enabled, mode: mode,
          extension: extension, include: include, exclude: exclude
        });
        closeSheet();
        await loadCards();
        toast(enabled ? t('已开启自动下载', 'Auto-download enabled') : t('已关闭自动下载', 'Auto-download disabled'));
        render(true);
      } catch (e) {
        toast(friendlyError(e));
      }
    },
    'catalog-add-submit': async function () {
      var input = document.getElementById('catalog-input');
      var value = input ? input.value.trim() : '';
      try {
        S.catalog = (await call('catalog.add', { input: value })) || { sources: [] };
        closeSheet();
        toast(t('软件目录已添加', 'Catalog added'));
        render(true);
      } catch (e) {
        toast(friendlyError(e));
      }
    },
    'relay-add-save': async function () {
      var input = document.getElementById('relay-input');
      var parsed = parseRelayOrigin(input ? input.value : '');
      if (!parsed) { toast(t('请输入有效的 https 源站，如 https://mirror.example', 'Enter a valid https origin, e.g. https://mirror.example')); return; }
      var s = S.settings || {};
      var customs = (s.custom_relays || []).slice();
      var exists = customs.some(function (raw) { var p = parseRelayOrigin(raw); return p && p.host === parsed.host; }) ||
        (s.relays || []).some(function (r) { return r.id === 'custom:' + parsed.host; });
      if (exists) { toast(t('该线路已存在', 'Route already exists')); return; }
      if (customs.length >= 8) { toast(t('最多添加 8 条自定义线路', 'Up to 8 custom routes')); return; }
      customs.push(parsed.raw);
      var relays = (s.relays || []).map(function (r) { return { id: r.id, enabled: !!r.enabled }; });
      relays.push({ id: 'custom:' + parsed.host, enabled: true });
      try {
        S.settings = await call('settings.set', { custom_relays: customs, relays: relays, fallback: true });
        S.recent = S.settings.recent || S.recent;
        applyTheme();
        closeSheet();
        toast(t('已添加下载线路', 'Download route added'));
        render(true);
      } catch (e) {
        toast(friendlyError(e));
      }
    },
    'custom-mirrors-save': async function () {
      var input = document.getElementById('mirrors-input');
      var lines = (input ? input.value : '').split(/\r?\n/).map(function (x) { return x.trim(); }).filter(function (x) { return x; });
      try {
        S.settings = await call('settings.set', { custom_mirrors: lines });
        await loadSettings();
        closeSheet();
        toast(t('已保存 GitHub 镜像', 'GitHub mirrors saved'));
        render(true);
      } catch (e) {
        toast(friendlyError(e));
      }
    },
    'detail-version': async function (btn) {
      await loadDetailVersion(btn.dataset.id, btn.dataset.tag || '');
    },
    'webdav-save': async function () { await saveWebdavForm(); },
    'webdav-test': async function () { await testWebdavForm(); },
    'backup-apply-merge': async function () { await applyBackup('merge'); },
    'backup-apply-overwrite': async function () { await applyBackup('overwrite'); },
    'download-confirm': async function () {
      var pending = S.pendingDownload;
      S.pendingDownload = null;
      closeSheet();
      if (pending) enqueueDownload(pending.url, pending.sha, pending.size, pending.localOnly);
    },
    'card-action': async function (btn) {
      var id = Number(btn.dataset.id || 0);
      var action = btn.dataset.action || '';
      closeSheet();
      if (!id || !action) return;
      if (action === 'check-one') { runLibraryCheck(id); return; }
      try {
        await call('library.change', { id: id, action: action });
        if (action === 'remove_app') toast(t('已从应用库移除', 'Removed from library'));
        else if (action === 'pin_app') toast(t('已置顶', 'Pinned'));
        else if (action === 'unpin_app') toast(t('已取消置顶', 'Unpinned'));
        else if (action === 'stop_tracking') toast(t('已暂停跟踪', 'Tracking paused'));
        else if (action === 'resume_tracking') toast(t('已恢复跟踪', 'Tracking resumed'));
        await loadCards();
        if (action === 'remove_app' && S.screen === 'detail') { S.detailId = null; back(); return; }
        render(true);
      } catch (e) {
        toast(friendlyError(e));
      }
    }
  };

  async function handleAction(act, btn) {
    switch (act) {
      case 'check': runLibraryCheck(0); break;
      case 'add-app': openAddSheet(); break;
      case 'relay-add': openRelayAddSheet(); break;
      case 'relay-reset': restorePresetRelays(); break;
      case 'relay-delete': deleteRelay(btn.dataset.id || ''); break;
      case 'custom-mirrors': openCustomMirrorsSheet(); break;
      case 'detail-versions': {
        var detailCard = S.cards.filter(function (c) { return c.id === S.detailId; })[0];
        openDetailVersions(detailCard);
        break;
      }
      case 'detail-readme': openDetailReadme(); break;
      case 'toggle-changelog': S.changelogOpen = !S.changelogOpen; render(true); break;
      case 'open-repo': if (btn.dataset.url) call('browser.open', { url: btn.dataset.url }).catch(function (e) { toast(friendlyError(e)); }); break;
      case 'oauth-config': openOAuthSheet(); break;
      case 'account-token': openTokenSheet(); break;
      case 'account-login': accountConnect(); break;
      case 'account-manage': accountManage(); break;
      case 'account-disconnect': accountDisconnect(); break;
      case 'account-accept': accountAccept(); break;
      case 'account-cancel': accountCancel(); break;
      case 'card-menu': {
        var card = S.cards.filter(function (c) { return c.id === S.detailId; })[0];
        openCardMenu(card);
        break;
      }
      case 'download-asset': startDownloadFromButton(btn); break;
      case 'task-pause': case 'task-cancel': case 'task-resume': case 'tasks-clear':
        taskAction(act, btn.dataset.id); break;
      case 'query': runQuery(); break;
      case 'query-add': queryAdd(); break;
      case 'recent-more': S.recentOpen = true; render(true); break;
      case 'app-remove': appRemove(btn.dataset.id || ''); break;
      case 'app-move': openMoveCategorySheet(btn.dataset.id || ''); break;
      case 'stars-preview': starsPreview(); break;
      case 'stars-mine': starsPreview(true); break;
      case 'subscription-config': openSubscriptionConfig(S.detailId); break;
      case 'subscription-check': checkSubscription(S.detailId); break;
      case 'catalog-add': openCatalogSheet(); break;
      case 'category-manage': openCategorySheet(); break;
      case 'catalog-add-app': addCatalogApp(btn); break;
      case 'stars-more': starsMore(); break;
      case 'stars-import': starsImport(); break;
      case 'diag': runDiagnostics(); break;
      case 'diag-host': retestHost(btn.dataset.host || ''); break;
      case 'overview-refresh': refreshOverview(); break;
      case 'hosts-refresh': refreshHosts(); break;
      case 'hosts-auto': startHostAuto(); break;
      case 'hosts-cancel': cancelHostAuto(); break;
      case 'hosts-local-clear': clearLocalChoices(); break;
      case 'hosts-edit': openHostOverrideSheet(btn.dataset.host || ''); break;
      case 'hosts-clear': clearHostOverride(btn.dataset.host || ''); break;
      case 'routes-refresh': refreshRoutesData(); break;
      case 'relay-probe': probeRelay(btn.dataset.id || ''); break;
      case 'relay-probe-all': probeAllRelays(); break;
      case 'relay-up': moveRelay(Number(btn.dataset.index), -1); break;
      case 'relay-down': moveRelay(Number(btn.dataset.index), 1); break;
      case 'route-up': moveAssetRoute(Number(btn.dataset.index), -1); break;
      case 'route-down': moveAssetRoute(Number(btn.dataset.index), 1); break;
      case 'cycle-max': case 'cycle-bandwidth': case 'cycle-refresh': case 'cycle-theme': case 'cycle-lang':
        handleCycle(act); break;
      case 'update-check': checkUpdate(); break;
      case 'update-download': downloadUpdate(); break;
      case 'update-install': installUpdate(); break;
      case 'maintenance-battery':
        call('maintenance.battery').catch(function (e) { toast(friendlyError(e)); });
        break;
      case 'maintenance-notifications':
        call('maintenance.notifications').catch(function (e) { toast(friendlyError(e)); });
        break;
      case 'maintenance-app-info':
        call('maintenance.app_info').catch(function (e) { toast(friendlyError(e)); });
        break;
      case 'maintenance-autostart':
        call('maintenance.autostart').catch(function (e) { toast(friendlyError(e)); });
        break;
      case 'maintenance-background':
        call('maintenance.background').catch(function (e) { toast(friendlyError(e)); });
        break;
      case 'maintenance-widget':
        call('maintenance.widget').then(function () { return loadMaintenance(); }).then(function () {
          if (S.screen === 'maintenance') render(true);
        }).catch(function (e) { toast(friendlyError(e)); });
        break;
      case 'maintenance-recents':
        call('maintenance.recents').then(function (st) {
          S.maintenance = st;
          if (S.screen === 'maintenance') render(true);
        }).catch(function (e) { toast(friendlyError(e)); });
        break;
      case 'storage-clear': clearStorageGroup(btn.dataset.group || ''); break;
      case 'backup-export': exportBackupLocal(); break;
      case 'backup-import': importBackupLocal(); break;
      case 'backup-webdav': openWebdavSheet(); break;
      case 'backup-webdav-upload': uploadWebdavBackup(); break;
      case 'backup-webdav-download': downloadWebdavBackup(); break;
      default: break;
    }
  }

  // ---------- events ----------

  document.addEventListener('pointerdown', onCardPointerDown, { passive: true });
  document.addEventListener('pointermove', onCardPointerMove, { passive: false });
  document.addEventListener('pointerup', onCardPointerUp);
  document.addEventListener('pointercancel', onCardPointerUp);
  document.addEventListener('touchmove', blockTouchScroll, { passive: false });
  document.addEventListener('contextmenu', function (event) {
    if (event.target && event.target.closest && event.target.closest('.app-row')) event.preventDefault();
  });

  document.addEventListener('click', function (event) {
    var target = event.target;
    if (!target || !target.closest) return;
    if (Date.now() < suppressCardClickUntil && target.closest('.app-swipe') && !target.closest('.app-swipe-actions')) {
      event.preventDefault();
      event.stopPropagation();
      return;
    }
    var extLink = target.closest('a[data-ext]');
    if (extLink) {
      event.preventDefault();
      call('browser.open', { url: extLink.getAttribute('href') }).catch(function (e) { toast(friendlyError(e)); });
      return;
    }
    var selectClose = target.closest('[data-select-close]');
    if (selectClose) { closeSelectSheet(); return; }
    var selectChoice = target.closest('[data-select-choice]');
    if (selectChoice) {
      var selectKey = selectChoice.dataset.selectChoice;
      var selectTrigger = document.querySelector('[data-open-select="' + selectKey + '"]');
      if (selectTrigger) {
        var hiddenSelect = selectTrigger.parentElement ? selectTrigger.parentElement.querySelector('select') : null;
        if (hiddenSelect) {
          hiddenSelect.value = selectChoice.dataset.selectValue;
          var labelSpan = selectTrigger.querySelector('span');
          if (labelSpan) labelSpan.textContent = selectChoice.querySelector('span').textContent;
          hiddenSelect.dispatchEvent(new Event('change', { bubbles: true }));
        }
      }
      closeSelectSheet();
      return;
    }
    var openSelect = target.closest('[data-open-select]');
    if (openSelect) { event.preventDefault(); openSelectSheet(openSelect); return; }
    var closeBtn = target.closest('[data-sheet-close]');
    if (closeBtn) { closeSheet(); return; }
    var sheetBtn = target.closest('[data-sheet-action]');
    if (sheetBtn) {
      var handler = SHEET_ACTIONS[sheetBtn.dataset.sheetAction];
      if (handler) handler(sheetBtn);
      return;
    }
    var el = target.closest('[data-tab],[data-go],[data-back],[data-cat],[data-lang],[data-plat],[data-arch],[data-check],[data-switch],[data-act],[data-recent]');
    if (!el) return;
    if (el.disabled) return;
    if (el.dataset.tab) { switchTab(el.dataset.tab); return; }
    if (el.dataset.go) {
      var goScreen = el.dataset.go;
      if (goScreen === 'detail') {
        if (el.dataset.id) {
          var nextId = Number(el.dataset.id);
          if (nextId !== S.detailId) {
            S.detailRelease = null;
            S.detailTag = '';
            S.detailReleases = null;
            S.detailReadme = null;
            S.changelogOpen = false;
            resetAssetFilters();
          }
          S.detailId = nextId;
        }
        else if (S.screen === 'apps') { return; }
      }
      if (goScreen === 'apps') { switchTab('apps'); return; }
      if (S.screen === 'detail' && goScreen === 'detail') return;
      if (goScreen === 'detail' && S.screen === 'detail') {
        if (el.dataset.id) { S.detailId = Number(el.dataset.id); render(false); }
        return;
      }
      go(goScreen);
      return;
    }
    if (el.hasAttribute('data-back')) { back(); return; }
    if (el.dataset.cat) { S.cat = el.dataset.cat === 'all' ? 'all' : Number(el.dataset.cat); render(false); return; }
    if (el.dataset.lang) { S.lang = el.dataset.lang; render(true); return; }
    if (el.dataset.plat) { S.plat = el.dataset.plat; S.arch = 'all'; render(true); return; }
    if (el.dataset.arch) { S.arch = el.dataset.arch; render(true); return; }
    if (el.dataset.check) {
      var row = el.closest('.imp-row');
      if (row && row.classList.contains('dis')) return;
      var rowId = Number(el.dataset.check);
      if (S.checked.has(rowId)) S.checked.delete(rowId); else S.checked.add(rowId);
      render(true);
      return;
    }
    if (el.dataset.switch) { handleSwitch(el.dataset.switch, el); return; }
    if (el.dataset.recent) {
      S.queryInput = el.dataset.recent;
      runQuery();
      return;
    }
    if (el.dataset.act === 'query-add' && queryAddPointer !== el) return;
    if (el.dataset.act) { handleAction(el.dataset.act, el); return; }
  });

  document.addEventListener('pointerdown', function (event) {
    var target = event.target;
    queryAddPointer = target && target.closest ? target.closest('[data-act="query-add"]') : null;
  }, { passive: true });

  document.addEventListener('input', function (event) {
    var el = event.target;
    if (!el || !el.matches) return;
    if (el.matches('[data-input="search"]')) {
      S.search = el.value;
      refreshCardList();
    } else if (el.matches('[data-input="import-user"]')) {
      S.importUser = el.value;
    } else if (el.matches('[data-input="query"]')) {
      S.queryInput = el.value;
    }
  });

  document.addEventListener('change', function (event) {
    var el = event.target;
    if (!el || !el.matches) return;
    if (el.matches('[data-select="import-cat"]')) {
      S.importCat = Number(el.value);
    } else if (el.matches('[data-select="query-tag"]')) {
      loadQueryTag(el.value);
    } else if (el.matches('[data-select-setting]')) {
      var key = el.dataset.selectSetting;
      var value = el.value;
      if (['max_active', 'max_bytes_per_second', 'refresh_minutes', 'doh_index', 'segments', 'project_cache_hours', 'check_hours'].indexOf(key) >= 0) value = Number(value);
      patchSettings((function () { var patch = {}; patch[key] = value; return patch; })());
    }
  });

  window.__nativeEvent = function (kind, payload) {
    var data = payload;
    try { data = payload ? JSON.parse(payload) : null; } catch (e) { data = payload; }
    if (kind === 'task') {
      handleTaskEvent(data);
    } else if (kind === 'check') {
      if (data && data.check) {
        mergeCheck(data.check);
        if (S.screen === 'diagnostics' || S.screen === 'overview') scheduleRender();
      } else if (data && typeof data.total === 'number') {
        S.checkProgress = data;
        if (S.screen === 'apps') scheduleRender();
      }
    } else if (kind === 'library') {
      if (!S.ready) return;
      loadCards().then(function () {
        syncTabBadges();
        if (S.screen === 'apps' || S.screen === 'overview' || S.screen === 'detail') scheduleRender();
      }).catch(function () {});
    } else if (kind === 'hosts.local') {
      if (data && data.state === 'progress' && data.result) {
        S.hostsProgress = data.result;
        if (S.screen === 'addresses') scheduleRender();
      }
    } else if (kind === 'export') {
      scheduleRender();
    } else if (kind === 'update.ready') {
      if (data && data.path) { S.updatePath = data.path; render(S.screen === 'settings'); }
    } else if (kind === 'notice') {
      toast((data && data.message) || t('提示', 'Notice'));
    }
  };

  var completionTimer = null;

  function noteCompletion(task) {
    if (!task || (task.state !== 'Completed' && task.state !== 'Failed')) return;
    if (S.notified[task.id]) {
      if (S.completion && S.completion.task.id === task.id) S.completion.task = task;
      return;
    }
    S.notified[task.id] = true;
    S.completion = { task: task, until: Date.now() + 1800 };
    if (completionTimer) clearTimeout(completionTimer);
    completionTimer = setTimeout(function () {
      if (S.completion && S.completion.task.id === task.id) {
        S.completion = null;
        scheduleRender();
      }
    }, 1800);
    var badge = verifyBadge(task);
    toast(badge.label + (task.name ? ' · ' + task.name : ''));
  }

  function handleTaskEvent(data) {
    if (!data) return;
    if (Array.isArray(data.list)) {
      S.tasks = data.list;
      syncTabBadges();
      if (S.screen === 'downloads') scheduleRender();
      return;
    }
    if (!data.id) return;
    var index = -1;
    for (var i = 0; i < S.tasks.length; i++) if (S.tasks[i].id === data.id) { index = i; break; }
    var previous = index >= 0 ? S.tasks[index] : null;
    if (index >= 0) S.tasks[index] = data; else S.tasks.push(data);
    var terminal = data.state === 'Completed' || data.state === 'Failed';
    if (!terminal) {
      delete S.notified[data.id];
      if (S.completion && S.completion.task.id === data.id) S.completion = null;
    } else {
      noteCompletion(data);
    }
    if (data.state === 'Completed' && (!previous || previous.state !== 'Completed')) {
      loadCards().then(function () {
        syncTabBadges();
        if (S.screen === 'apps' || S.screen === 'overview' || S.screen === 'detail') scheduleRender();
      }).catch(function () {});
    }
    syncTabBadges();
    if (S.screen === 'downloads') scheduleRender();
  }

  window.addEventListener('resize', function () {
    syncAssetMarquees();
  });

  window.__setKeyboardOpen = function (open) {
    var app = document.getElementById('app');
    if (app) app.classList.toggle('kbd-open', !!open);
  };

  window.__nativeBack = function () {
    var pop = document.getElementById('select-pop');
    if (pop && !pop.hidden) { closeSelectSheet(); return true; }
    var sheet = document.getElementById('sheet');
    if (sheet && !sheet.hidden) { closeSheet(); return true; }
    if (S.stack.length) { back(); return true; }
    if (S.screen !== 'apps') { leaveScreen('apps'); S.screen = 'apps'; render(false); return true; }
    return false;
  };

  // ---------- boot ----------

  async function boot() {
    var app = document.getElementById('app');
    try {
      await refreshAll();
      S.ready = true;
      S.banner = '';
      S.screen = 'apps';
      S.stack = [];
      render(false);
      startupCheck();
      runDiagnostics(true);
    } catch (e) {
      S.ready = false;
      app.innerHTML = '<div class="boot"><div style="display:flex;flex-direction:column;gap:12px;align-items:center;max-width:420px">' +
        '<div class="banner">' + esc(friendlyError(e)) + '</div>' +
        '<button class="btn primary" onclick="window.__bootRetry && window.__bootRetry()">' + t('重试', 'Retry') + '</button>' +
        '<span style="font:400 10.5px/1.6 var(--mono);color:var(--outline)">' + esc(e && e.message ? e.message : String(e)) + '</span></div></div>';
      window.__bootRetry = boot;
    }
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();

})();
