(function () {
  'use strict';

  var HUB_FRONTEND_VERSION = '8.9.0';
  var SESSION_KEY = 'sm_gh_vault_session_v4';
  var APPEARANCE_CACHE_KEY = 'sm_hub_appearance_cache_v8_9';

  var FONT_CDN_MAP = {
    Vazirmatn: '',
    Sahel: 'https://cdn.jsdelivr.net/gh/rastikerdar/sahel-font@v3.4.0/dist/font-face.css',
    Shabnam: 'https://cdn.jsdelivr.net/gh/rastikerdar/shabnam-font@v5.0.1/dist/font-face.css',
    Tanha: 'https://cdn.jsdelivr.net/gh/rastikerdar/tanha-font@v0.9/dist/font-face.css',
    Estedad: 'https://cdn.jsdelivr.net/gh/aminabedi68/Estedad@v7.3/dist/font-face.css',
    Tahoma: ''
  };

  var THEME_PRESETS = [
    { id: 'classic_indigo',   name: 'نیلی کلاسیک',     accent: '#4f46e5', accent_2: '#2563eb', header_start: '#1e1b4b', header_end: '#4338ca', hero_start: '#1e3a8a', hero_end: '#0f766e' },
    { id: 'official_emerald', name: 'زمردی رسمی',      accent: '#059669', accent_2: '#0d9488', header_start: '#064e3b', header_end: '#0f766e', hero_start: '#065f46', hero_end: '#1d4ed8' },
    { id: 'ocean_sky',        name: 'اقیانوسی مدرن',   accent: '#0284c7', accent_2: '#2563eb', header_start: '#0c4a6e', header_end: '#0284c7', hero_start: '#0369a1', hero_end: '#0f766e' },
    { id: 'royal_violet',     name: 'سلطنتی بنفش',     accent: '#7c3aed', accent_2: '#9333ea', header_start: '#2e1065', header_end: '#6d28d9', hero_start: '#4c1d95', hero_end: '#be185d' },
    { id: 'warm_amber',       name: 'کهربایی گرم',     accent: '#d97706', accent_2: '#ea580c', header_start: '#78350f', header_end: '#b45309', hero_start: '#9a3412', hero_end: '#d97706' },
    { id: 'ruby_crimson',     name: 'یاقوتی پرانرژی',  accent: '#e11d48', accent_2: '#be123c', header_start: '#4c0519', header_end: '#be123c', hero_start: '#881337', hero_end: '#4338ca' },
    { id: 'minimal_slate',    name: 'گرافیتی مینیمال', accent: '#334155', accent_2: '#475569', header_start: '#0f172a', header_end: '#334155', hero_start: '#1e293b', hero_end: '#0f766e' },
    { id: 'midnight_aurora',  name: 'شب‌تاب نئون',     accent: '#6366f1', accent_2: '#06b6d4', header_start: '#090d24', header_end: '#312e81', hero_start: '#1e1b4b', hero_end: '#0e7490' }
  ];

  var DEFAULT_APPEARANCE = {
    preset_id: 'classic_indigo',
    default_mode: 'light',
    accent: '#4f46e5',
    accent_2: '#2563eb',
    header_start: '#1e1b4b',
    header_end: '#4338ca',
    hero_start: '#1e3a8a',
    hero_end: '#0f766e',
    font_family: 'Vazirmatn',
    base_font_size: 14,
    mobile_scale: 100,
    heading_weight: 900,
    density: 'normal',
    field_size: 'normal',
    radius_style: 'rounded',
    shadow_style: 'soft',
    header_height: 50,
    sidebar_width: 232,
    mob_nav_height: 52,
    mob_nav_mode: 'bar_and_drawer',
    auto_compact_mobile: true,
    hide_hero_mobile: false,
    show_logo: true,
    show_install_btn: true,
    show_theme_btn: true,
    logo_data_url: '',
    logo_size: 34,
    logo_radius: 11,
    app_name: 'پلتفرم جامع هوشمند',
    login_subtitle: 'کد ورود اختصاصی خود را وارد کنید',
    login_hint: '🔑 دانش‌آموزان با کد ملی و مدیریت با کد مدیریتی وارد می‌شوند.',
    login_btn_text: 'ورود به سامانه ←',
    login_footer_text: '',
    student_welcome_title: 'سلام {name}، خوش آمدید!',
    student_welcome_sub: 'سامانه مورد نظر خود را از منوی راست، نوار پایین یا کارت‌های زیر انتخاب کنید.',
    admin_hero_title: 'داشبورد مرکزی پلتفرم هوشمند',
    admin_hero_sub: 'مدیریت سریع دانش‌آموزان، دسترسی سامانه‌ها، فضای ابری، پوسته و آمار ورود و خروج.',
    sidebar_modules_label: 'سامانه‌ها'
  };

  var DEFAULT_SECURITY_POLICY = {
    single_session_student: true,
    single_session_admin: false,
    admin_2fa_enabled: false,
    ua_binding_enabled: true,
    max_login_attempts: 5,
    lockout_minutes: 15,
    idle_timeout_min: 25,
    session_storage_mode: 'session_only',
    block_right_click: true,
    block_shortcuts: true,
    block_text_select: true,
    devtools_guard: true,
    privacy_blur: true,
    iframe_sandbox_strict: true,
    global_session_not_before: 0
  };

  var state = {
    sessionToken: '',
    user: null,
    portalConfig: { auto_save_enabled: true },
    autoSaveEnabled: true,
    cloudSpace: null,
    lastLatencyMs: 0,
    hubPatch: {},
    appearance: extendObj(DEFAULT_APPEARANCE, {}),
    draftLogoDataUrl: '',
    draftNewModLogo: '',
    draftEditModLogo: '',
    draftUpModLogo: '',
    hubApiVersion: '—',
    hubSchemaVersion: '—',
    todayIran: '',
    modules: [],
    theme: 'light',
    activeSection: '',
    currentModule: null,
    currentAsAdmin: false,
    adminStudents: [],
    adminStudentsLoaded: false,
    stuPage: 1,
    stuPageSize: 20,
    jpYear: 1388,
    jpMonth: 1,
    adminAuditLogs: [],
    auditShowLimit: 25,
    adminOverviewLoaded: false,
    deferredPrompt: null,
    lastPrintHtml: '',
    lastPrintFilename: 'Report.doc',
    securityPolicy: extendObj(DEFAULT_SECURITY_POLICY, {}),
    pending2faChallenge: '',
    currentBridgeNonce: '',
    idleLastActivity: Date.now(),
    idleCheckInterval: null,
    apAutoSaveTimer: null
  };

  function $(id) { return document.getElementById(id); }

  function extendObj(target, src) {
    var out = {};
    var k;
    if (target) {
      for (k in target) if (Object.prototype.hasOwnProperty.call(target, k)) out[k] = target[k];
    }
    if (src) {
      for (k in src) if (Object.prototype.hasOwnProperty.call(src, k) && src[k] !== undefined) out[k] = src[k];
    }
    return out;
  }

  var JALALI_MONTH_NAMES = ['فروردین','اردیبهشت','خرداد','تیر','مرداد','شهریور','مهر','آبان','آذر','دی','بهمن','اسفند'];
  var JALALI_WEEK_SHORT  = ['ش','ی','د','س','چ','پ','ج'];

  function isJalaliLeapYear(jy) {
    var breaks = [-61, 9, 38, 199, 426, 686, 756, 818, 1111, 1181, 1210, 1635, 2060, 2097, 2192, 2262, 2324, 2394, 2456, 3178];
    var bl = breaks.length, jp = breaks[0], jump = 0, leapJ = -14;
    for (var i = 1; i < bl; i++) {
      var jm = breaks[i];
      jump = jm - jp;
      if (jy < jm) break;
      leapJ += Math.floor(jump / 33) * 8 + Math.floor((jump % 33) / 4);
      jp = jm;
    }
    var n = jy - jp;
    if (jump - n < 6) n = n - jump + Math.floor((jump + 4) / 33) * 33;
    var leap = (((n + 1) % 33) - 1) % 4;
    if (leap === -1) leap = 4;
    return leap === 0;
  }

  function jalaliMonthLength(jy, jm) {
    if (jm <= 6) return 31;
    if (jm <= 11) return 30;
    return isJalaliLeapYear(jy) ? 30 : 29;
  }

  function jalaliToGregorian(jy, jm, jd) {
    var gy = (jy <= 979) ? 621 : 1600;
    jy -= (jy <= 979) ? 0 : 979;
    var days = (365 * jy) + (Math.floor(jy / 33) * 8) + Math.floor(((jy % 33) + 3) / 4) + 78 + jd + ((jm < 7) ? ((jm - 1) * 31) : (((jm - 7) * 30) + 186));
    gy += 400 * Math.floor(days / 146097);
    days %= 146097;
    if (days > 36524) {
      gy += 100 * Math.floor(--days / 36524);
      days %= 36524;
      if (days >= 365) days++;
    }
    gy += 4 * Math.floor(days / 1461);
    days %= 1461;
    gy += Math.floor((days - 1) / 365);
    if (days > 365) days = (days - 1) % 365;
    var gd = days + 1;
    var salA = [0, 31, ((gy % 4 === 0 && gy % 100 !== 0) || (gy % 400 === 0)) ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
    var gm = 1;
    for (gm = 1; gm <= 12; gm++) {
      if (gd <= salA[gm]) break;
      gd -= salA[gm];
    }
    return [gy, gm, gd];
  }

  function jalaliFirstWeekday(jy, jm) {
    var g = jalaliToGregorian(jy, jm, 1);
    var dt = new Date(Date.UTC(g[0], g[1] - 1, g[2]));
    // Convert JS Sunday=0..Saturday=6 -> Persian Saturday=0..Friday=6
    return (dt.getUTCDay() + 1) % 7;
  }

  function parseJalaliStr(str) {
    var clean = toEn(String(str || '')).trim();
    var m = clean.match(/^(\d{4})[\/\-\.](\d{1,2})[\/\-\.](\d{1,2})$/);
    if (!m) return null;
    var y = Number(m[1]), mo = Number(m[2]), d = Number(m[3]);
    if (y < 1300 || y > 1450 || mo < 1 || mo > 12 || d < 1 || d > 31) return null;
    return { y: y, m: mo, d: d };
  }

  function renderJalaliPickerBody() {
    var pop = $('jalaliPickerPop');
    if (!pop) return;
    var y = state.jpYear || 1388;
    var mo = state.jpMonth || 1;
    var sel = parseJalaliStr($('sm_birthDate') ? $('sm_birthDate').value : '');

    var mOpts = '';
    for (var mi = 1; mi <= 12; mi++) {
      mOpts += '<option value="' + mi + '"' + (mi === mo ? ' selected' : '') + '>' + JALALI_MONTH_NAMES[mi - 1] + '</option>';
    }
    var yOpts = '';
    for (var yi = 1405; yi >= 1350; yi--) {
      yOpts += '<option value="' + yi + '"' + (yi === y ? ' selected' : '') + '>' + toFa(yi) + '</option>';
    }

    var wkHtml = '';
    for (var w = 0; w < 7; w++) wkHtml += '<span>' + JALALI_WEEK_SHORT[w] + '</span>';

    var firstW = jalaliFirstWeekday(y, mo);
    var daysCnt = jalaliMonthLength(y, mo);
    var dHtml = '';
    for (var b = 0; b < firstW; b++) dHtml += '<span class="jpicker-day is-empty"></span>';
    for (var d = 1; d <= daysCnt; d++) {
      var isSel = sel && sel.y === y && sel.m === mo && sel.d === d;
      dHtml += '<button type="button" class="jpicker-day' + (isSel ? ' is-sel' : '') + '" onclick="Portal.pickJalaliDate(' + y + ',' + mo + ',' + d + ')">' + toFa(d) + '</button>';
    }

    pop.innerHTML =
      '<div class="jpicker-hdr">' +
        '<button type="button" class="jpicker-nav" onclick="Portal.stepJalaliMonth(-1)" title="ماه قبل">›</button>' +
        '<select class="jpicker-sel" onchange="Portal.setJalaliMonth(this.value)">' + mOpts + '</select>' +
        '<select class="jpicker-sel" onchange="Portal.setJalaliYear(this.value)">' + yOpts + '</select>' +
        '<button type="button" class="jpicker-nav" onclick="Portal.stepJalaliMonth(1)" title="ماه بعد">‹</button>' +
      '</div>' +
      '<div class="jpicker-wk">' + wkHtml + '</div>' +
      '<div class="jpicker-days">' + dHtml + '</div>' +
      '<div class="jpicker-ftr">' +
        '<button type="button" class="btn btn-soft btn-sm" onclick="Portal.clearBirthDate()">پاک کردن</button>' +
        '<button type="button" class="btn btn-primary btn-sm" onclick="Portal.closeJalaliPicker()">بستن</button>' +
      '</div>';
  }


  function shortModuleTitle(title, forBottomBar) {
    var t = String(title || '').trim();
    if (!t) return 'سامانه';
    if (t.indexOf('شناختی') !== -1 || t.indexOf('ارزیابی') !== -1) {
      return forBottomBar ? 'ارزیابی' : 'ارزیابی شناختی';
    }
    if (t.indexOf('مطالعه') !== -1 || t.indexOf('برنامه‌ریزی') !== -1) {
      return forBottomBar ? 'مطالعه' : 'برنامه مطالعه';
    }
    var limit = forBottomBar ? 11 : 18;
    if (t.length <= limit) return t;
    var words = t.split(/[\s،,\-–]+/).filter(Boolean);
    if (forBottomBar) {
      return words[0].length <= 12 ? words[0] : (words[0].slice(0, 10) + '…');
    }
    var acc = words[0];
    for (var i = 1; i < words.length; i++) {
      if ((acc + ' ' + words[i]).length <= limit) acc += ' ' + words[i];
      else break;
    }
    return acc.length > limit ? (acc.slice(0, limit - 1) + '…') : acc;
  }

  function getEndpointConfig() {
    try { localStorage.removeItem('sm_gh_supa_override_v1'); } catch (e) {}
    var cfg = window.SAMANE_CLOUD_CONFIG || {};
    var url = String(cfg.SUPABASE_URL || '').trim().replace(/\/rest\/v1\/?$/i, '').replace(/\/+$/, '');
    var key = String(cfg.SUPABASE_ANON_KEY || '').trim();
    var fn  = String(cfg.FUNCTION_NAME || 'vault-api').trim();
    var configured = Boolean(url && key && url.indexOf('YOUR-PROJECT-ID') === -1 && key.indexOf('YOUR-SUPABASE') === -1);
    return {
      configured: configured,
      supabaseUrl: url,
      anonKey: key,
      fnUrl: url ? (url + '/functions/v1/' + fn) : ''
    };
  }

  function generateNonce() {
    var chars = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
    var out = '';
    for (var i = 0; i < 24; i++) out += chars.charAt(Math.floor(Math.random() * chars.length));
    return out;
  }

  function loadStoredSession() {
    try {
      var mode = (state.securityPolicy && state.securityPolicy.session_storage_mode) || 'session_only';
      if (mode === 'remember') {
        state.sessionToken = sessionStorage.getItem(SESSION_KEY) || localStorage.getItem(SESSION_KEY) || '';
      } else {
        state.sessionToken = sessionStorage.getItem(SESSION_KEY) || '';
        localStorage.removeItem(SESSION_KEY);
      }
    } catch (e) { state.sessionToken = ''; }
  }

  function saveStoredSession(tok) {
    state.sessionToken = tok || '';
    var mode = (state.securityPolicy && state.securityPolicy.session_storage_mode) || 'session_only';
    try {
      if (tok) {
        sessionStorage.setItem(SESSION_KEY, tok);
        if (mode === 'remember') localStorage.setItem(SESSION_KEY, tok);
        else localStorage.removeItem(SESSION_KEY);
      } else {
        sessionStorage.removeItem(SESSION_KEY);
        localStorage.removeItem(SESSION_KEY);
      }
    } catch (e) {}
  }

  function toFa(s) {
    if (s === null || s === undefined) return '';
    var fa = ['۰','۱','۲','۳','۴','۵','۶','۷','۸','۹'];
    return String(s).replace(/[0-9]/g, function (d) { return fa[Number(d)]; });
  }

  function toEn(s) {
    if (!s) return '';
    var fa = '۰۱۲۳۴۵۶۷۸۹٠١٢٣٤٥٦٧٨٩';
    var en = '01234567890123456789';
    var out = '';
    for (var i = 0; i < s.length; i++) {
      var idx = fa.indexOf(s[i]);
      out += idx >= 0 ? en[idx] : s[i];
    }
    return out;
  }

  function escHtml(s) {
    return String(s === null || s === undefined ? '' : s)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/\x22/g, '&quot;');
  }

  function colorBtnClass(theme) {
    var map = { indigo: 'btn-primary', emerald: 'btn-emerald', amber: 'btn-amber', rose: 'btn-rose', sky: 'btn-sky', purple: 'btn-purple' };
    return map[theme] || 'btn-primary';
  }

  var alertTimers = {};
  var inlineTimers = {};

  function clearAlertTimer(elId) {
    if (alertTimers[elId]) {
      clearTimeout(alertTimers[elId]);
      delete alertTimers[elId];
    }
  }

  function clearInlineTimer(elId) {
    if (inlineTimers[elId]) {
      clearTimeout(inlineTimers[elId]);
      delete inlineTimers[elId];
    }
  }

  function showToast(msg, type, durationMs) {
    var stack = $('smToastStack');
    if (!stack || !msg) return;
    var t = type || 'info';
    if (t === 'info') return;
    var dur = (typeof durationMs === 'number') ? durationMs : (t === 'ok' ? 3600 : 5600);
    var ico = t === 'ok' ? '✅' : (t === 'err' ? '❌' : '⚠️');
    var node = document.createElement('div');
    node.className = 'toast-item t-' + t;
    node.innerHTML =
      '<span class="alert-body"><span class="sm-st-ico">' + ico + '</span><span>' + escHtml(msg) + '</span></span>' +
      '<button type="button" class="alert-close" title="بستن">✕</button>' +
      '<div class="toast-bar" style="animation-duration:' + dur + 'ms"></div>';
    var closeBtn = node.querySelector('.alert-close');
    var removed = false;
    function killToast() {
      if (removed) return;
      removed = true;
      node.classList.add('is-leaving');
      setTimeout(function () { if (node.parentNode) node.parentNode.removeChild(node); }, 270);
    }
    if (closeBtn) closeBtn.addEventListener('click', killToast);
    stack.appendChild(node);
    while (stack.children.length > 3) stack.removeChild(stack.firstChild);
    setTimeout(killToast, dur);
  }

  function showAlert(elId, msg, type, customMs) {
    var el = $(elId);
    if (!el) return;
    clearAlertTimer(elId);
    if (!msg) {
      el.classList.add('hidden');
      el.classList.remove('is-fading');
      el.style.display = 'none';
      el.innerHTML = '';
      return;
    }
    var t = type || 'info';
    msg = String(msg).replace(/^[✓✅❌⚠️\s]+/, '').trim() || String(msg);
    el.style.display = '';
    el.className = 'alert alert-' + t;
    var ico = t === 'info'
      ? '<span class="sm-spin-ico"></span>'
      : (t === 'ok' ? '<span class="sm-st-ico">✅</span>' : (t === 'err' ? '<span class="sm-st-ico">❌</span>' : '<span class="sm-st-ico">⚠️</span>'));
    el.innerHTML =
      '<span class="alert-body">' + ico + '<span>' + escHtml(msg) + '</span></span>' +
      '<button type="button" class="alert-close" onclick="Portal.dismissAlert(\'' + escHtml(elId) + '\')" title="بستن">✕</button>';
    el.classList.remove('hidden', 'is-fading');

    var duration = (typeof customMs === 'number') ? customMs : (t === 'info' ? 0 : (t === 'ok' ? 3600 : 5800));
    if (elId !== 'authAlert') showToast(msg, t, duration || 3600);

    if (duration > 0) {
      alertTimers[elId] = setTimeout(function () {
        el.classList.add('is-fading');
        alertTimers[elId] = setTimeout(function () {
          el.classList.add('hidden');
          el.classList.remove('is-fading');
          el.style.display = 'none';
          el.innerHTML = '';
          delete alertTimers[elId];
        }, 280);
      }, duration);
    }
  }

  function setInlineStatus(elId, mode, msg, customMs) {
    var el = $(elId);
    if (!el) return;
    clearInlineTimer(elId);
    if (!mode || !msg) {
      el.className = 'inline-status hidden';
      el.style.display = 'none';
      el.innerHTML = '';
      return;
    }
    msg = String(msg).replace(/^[✓✅❌⚠️\s]+/, '').trim() || String(msg);
    el.style.display = '';
    if (mode === 'loading') {
      el.className = 'inline-status is-loading';
      el.innerHTML = '<span class="sm-spin-ico"></span><span>' + escHtml(msg) + '</span>';
    } else if (mode === 'ok') {
      el.className = 'inline-status is-ok';
      el.innerHTML = '<span class="sm-st-ico">✅</span><span>' + escHtml(msg) + '</span>';
    } else {
      el.className = 'inline-status is-err';
      el.innerHTML = '<span class="sm-st-ico">❌</span><span>' + escHtml(msg) + '</span>';
    }

    var duration = (typeof customMs === 'number') ? customMs : (mode === 'loading' ? 0 : (mode === 'ok' ? 3800 : 6000));
    if (duration > 0) {
      inlineTimers[elId] = setTimeout(function () {
        el.classList.add('is-fading');
        inlineTimers[elId] = setTimeout(function () {
          el.className = 'inline-status hidden';
          el.style.display = 'none';
          el.innerHTML = '';
          delete inlineTimers[elId];
        }, 280);
      }, duration);
    }
  }

  // Browser-side Gzip compression for large single-file HTML uploads (shrinks 2MB+ files to ~450KB!)
  function prepareUploadFilePayload(fileName, textStr) {
    if (typeof CompressionStream === 'function' && typeof TextEncoder === 'function' && textStr.length > 60000) {
      try {
        var bytes = new TextEncoder().encode(textStr);
        var cs = new CompressionStream('gzip');
        var writer = cs.writable.getWriter();
        writer.write(bytes);
        writer.close();
        return new Response(cs.readable).arrayBuffer().then(function (buf) {
          var arr = new Uint8Array(buf);
          var bin = '';
          var chunk = 0x8000;
          for (var i = 0; i < arr.length; i += chunk) {
            bin += String.fromCharCode.apply(null, arr.subarray(i, i + chunk));
          }
          return { file_name: fileName, file_content_gz_b64: btoa(bin) };
        }).catch(function () {
          return { file_name: fileName, file_content: textStr };
        });
      } catch (e) {}
    }
    return Promise.resolve({ file_name: fileName, file_content: textStr });
  }

  function isValidLogoDataUrl(s) {
    return typeof s === 'string' && /^data:image\/(png|jpeg|jpg|webp|gif|svg\+xml);/i.test(s) && s.length <= 180000;
  }

  function renderModuleGraphicHtml(mod) {
    if (mod && isValidLogoDataUrl(mod.logo_data_url)) {
      return '<img src="' + escHtml(mod.logo_data_url) + '" alt="' + escHtml(mod.title || 'لوگو') + '">';
    }
    return escHtml((mod && mod.icon) || '📦');
  }

  function renderModuleMiniHtml(mod) {
    if (mod && isValidLogoDataUrl(mod.logo_data_url)) {
      return '<img src="' + escHtml(mod.logo_data_url) + '" alt="" class="mod-mini-logo">';
    }
    return escHtml((mod && mod.icon) || '📦');
  }

  function compressModuleLogoDataUrl(dataUrl, cb) {
    if (!dataUrl || !/^data:image\//i.test(dataUrl)) { cb(''); return; }
    // Keep crisp SVG vectors directly (tiny & resolution-independent)
    if (/^data:image\/svg\+xml/i.test(dataUrl)) {
      cb(dataUrl.length <= 180000 ? dataUrl : '');
      return;
    }
    try {
      var img = new Image();
      img.onload = function () {
        try {
          var maxDim = 112;
          var ratio = Math.min(maxDim / img.width, maxDim / img.height, 1);
          var w = Math.max(1, Math.round(img.width * ratio));
          var h = Math.max(1, Math.round(img.height * ratio));
          var canvas = document.createElement('canvas');
          canvas.width = w;
          canvas.height = h;
          var c2d = canvas.getContext('2d');
          c2d.clearRect(0, 0, w, h);
          c2d.drawImage(img, 0, 0, w, h);
          var out = canvas.toDataURL('image/png');
          if (out.length > 26000) out = canvas.toDataURL('image/jpeg', 0.86);
          cb(out.length <= 180000 ? out : '');
        } catch (err) {
          cb(dataUrl.length <= 180000 ? dataUrl : '');
        }
      };
      img.onerror = function () { cb(dataUrl.length <= 180000 ? dataUrl : ''); };
      img.src = dataUrl;
    } catch (e) {
      cb(dataUrl.length <= 180000 ? dataUrl : '');
    }
  }

  function extractEmbeddedLogoClient(htmlText) {
    var html = String(htmlText || '');
    if (html.length < 100) return '';
    var imgTags = html.match(/<img\b[^>]*>/gi) || [];
    function getAttr(tag, name) {
      var re = new RegExp('\\b' + name + '\\s*=\\s*(?:"([^"]*)"|\'([^\']*)\')', 'i');
      var m = tag.match(re);
      return m ? String(m[1] || m[2] || '').trim() : '';
    }
    var pIds = ['adminHeaderAvatarImg', 'headerStudentBrandLogoImg', 'studentHeaderLogoImg', 'hdrLogoImg', 'appLogoImg', 'creatorPhotoAvatar', 'brandLogoPreviewImg'];
    for (var p = 0; p < pIds.length; p++) {
      var target = pIds[p].toLowerCase();
      for (var i = 0; i < imgTags.length; i++) {
        if (getAttr(imgTags[i], 'id').toLowerCase() === target) {
          var s1 = getAttr(imgTags[i], 'src');
          if (isValidLogoDataUrl(s1)) return s1;
        }
      }
    }
    var linkTags = html.match(/<link\b[^>]*>/gi) || [];
    for (var l = 0; l < linkTags.length; l++) {
      if (/icon/i.test(getAttr(linkTags[l], 'rel'))) {
        var lh = getAttr(linkTags[l], 'href');
        if (isValidLogoDataUrl(lh)) return lh;
      }
    }
    for (var j = 0; j < imgTags.length; j++) {
      var idAlt = getAttr(imgTags[j], 'id') + ' ' + getAttr(imgTags[j], 'alt');
      if (/logo|لوگو|آرم/i.test(idAlt)) {
        var s2 = getAttr(imgTags[j], 'src');
        if (isValidLogoDataUrl(s2)) return s2;
      }
    }
    for (var k = 0; k < imgTags.length; k++) {
      var s3 = getAttr(imgTags[k], 'src');
      if (isValidLogoDataUrl(s3) && s3.length > 200) return s3;
    }
    return '';
  }

  // Smart HTML Metadata Extractor (auto-fills Persian title, subtitle, English key, version, icon, color & admin hide list)
  function extractModuleMetaFromHtml(fileName, htmlText) {
    var txt = String(htmlText || '');
    var fn = String(fileName || '');
    var isSmVault = /\.smvault$/i.test(fn);

    var res = {
      valid: true,
      error: '',
      title: '',
      subtitle: '',
      module_key: '',
      version: '',
      icon: '📦',
      logo_data_url: '',
      color_theme: 'indigo',
      has_admin_view: true,
      hide_for_student: [],
      checks: { hasStudent: false, hasAdmin: false, hasTheme: false, sizeKb: Math.round(txt.length / 1024) }
    };

    if (isSmVault) {
      try {
        var env = JSON.parse(txt);
        res.module_key = String(env.module_key || 'module_pkg');
        res.version = String(env.version || 'v1.0');
        res.title = String(env.notes || env.module_key || 'بسته سامانه');
        res.subtitle = 'بسته رمزنگاری‌شده آماده نصب در گاوصندوق';
        return res;
      } catch (e) {
        res.valid = false;
        res.error = 'فایل .smvault انتخاب‌شده معتبر نیست.';
        return res;
      }
    }

    if (txt.length < 200 || !/<html|<!doctype/i.test(txt)) {
      res.valid = false;
      res.error = 'فایل انتخاب‌شده یک فایل HTML معتبر نیست.';
      return res;
    }
    if (txt.indexOf('id="APP_CORE_VAULT"') !== -1 && txt.indexOf('id="studentPanelView"') === -1) {
      res.valid = false;
      res.error = 'این فایل نسخه قفل‌شده پرتابل (Portable) است. لطفاً فایل نسخه کدباز (OpenSource / Source_Editable) را انتخاب کنید.';
      return res;
    }

    var stripTags = function (s) {
      return String(s || '').replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();
    };
    var cleanTitle = function (s) {
      return stripTags(s)
        .replace(/^سورس\s*باز\s+/i, '')
        .replace(/\s*[—\-–]\s*نسخه.*$/i, '')
        .replace(/\s*\(نسخه[^)]*\)/g, '')
        .replace(/\s+/g, ' ')
        .trim();
    };

    // 1. Extract Persian Title (prefer dedicated student H1, then first H1, then <title>)
    var titleMatch =
      txt.match(/<h1[^>]*id=["'](?:headerStudentTitleText|studentHeaderMainTitle)["'][^>]*>([\s\S]*?)<\/h1>/i) ||
      txt.match(/<h1[^>]*>([\s\S]*?)<\/h1>/i) ||
      txt.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
    if (titleMatch && titleMatch[1]) {
      res.title = cleanTitle(titleMatch[1]).slice(0, 80);
    }
    if (!res.title) {
      res.title = fn.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' ').trim().slice(0, 60) || 'سامانه جدید';
    }

    // 2. Extract Version (from <title>, filename, or version markers)
    var rawTitleTag = (txt.match(/<title[^>]*>([\s\S]*?)<\/title>/i) || ['', ''])[1];
    var vFromTitle = rawTitleTag.match(/نسخه\s*([0-9۰-۹]+(?:[.\-/_][0-9۰-۹]+)*)/i);
    var vFromFnComplex = fn.match(/v([0-9]+)[-_]v?([0-9]+)[-_]([0-9]+)/i);
    var vFromFnSimple = fn.match(/v([0-9]+(?:[._][0-9]+)*)/i);
    if (vFromTitle && vFromTitle[1]) {
      res.version = 'v' + toEn(vFromTitle[1]).replace(/[_/]/g, '.');
    } else if (vFromFnComplex) {
      res.version = 'v' + vFromFnComplex[1] + '.' + vFromFnComplex[3];
    } else if (vFromFnSimple) {
      res.version = 'v' + vFromFnSimple[1].replace(/_/g, '.');
    } else {
      res.version = 'v1.0';
    }

    // 3. Extract Short Description / Subtitle
    var metaDesc = txt.match(/<meta[^>]*name=["']description["'][^>]*content=["']([^"']+)["']/i);
    var heroP = txt.match(/data-cms-key=["']stu_heroDesc["'][^>]*>([\s\S]*?)<\/p>/i) ||
                txt.match(/id=["']studentJourneyHeading["'][^>]*>([\s\S]*?)<\/h2>/i) ||
                txt.match(/<h2[^>]*>([\s\S]*?)<\/h2>/i);
    if (metaDesc && metaDesc[1]) {
      res.subtitle = stripTags(metaDesc[1]).slice(0, 130);
    } else if (res.title.indexOf('شناختی') !== -1 || res.title.indexOf('ارزیابی') !== -1) {
      res.subtitle = 'تکمیل پرونده دانش‌آموزی، ارزیابی شناختی–تربیتی و دریافت کارنامه تحلیلی';
    } else if (res.title.indexOf('مطالعه') !== -1 || res.title.indexOf('مطالعاتی') !== -1 || res.title.indexOf('برنامه‌ریزی') !== -1) {
      res.subtitle = 'طراحی هوشمند برنامه مطالعه هفتگی، ثبت گزارش مطالعه و پایش پیشرفت درسی';
    } else if (heroP && heroP[1]) {
      var subTxt = stripTags(heroP[1]);
      res.subtitle = subTxt.length > 120 ? (subTxt.slice(0, 117) + '...') : subTxt;
    } else {
      res.subtitle = 'سامانه آموزشی متصل به پلتفرم جامع هوشمند';
    }

    // 4. Smart Unique English Key + Icon + Color Theme
    var baseKey = '';
    if (res.title.indexOf('شناختی') !== -1 || res.title.indexOf('ارزیابی') !== -1 || /v41/i.test(fn)) {
      baseKey = 'assessment';
      res.icon = '🧠';
      res.color_theme = 'indigo';
    } else if (res.title.indexOf('مطالعه') !== -1 || res.title.indexOf('مطالعاتی') !== -1 || /motaleati|barname|planner/i.test(fn)) {
      baseKey = 'planner';
      res.icon = '📅';
      res.color_theme = 'emerald';
    } else if (res.title.indexOf('آزمون') !== -1 || /exam|quiz|test/i.test(fn)) {
      baseKey = 'exam_studio';
      res.icon = '📝';
      res.color_theme = 'sky';
    } else if (res.title.indexOf('مشاوره') !== -1 || /counsel/i.test(fn)) {
      baseKey = 'counseling';
      res.icon = '💬';
      res.color_theme = 'purple';
    } else {
      baseKey = toEn(fn).replace(/\.[^.]+$/, '').toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '').slice(0, 24);
      if (baseKey.length < 3) baseKey = 'sys_' + String(Date.now()).slice(-4);
    }

    // Ensure English key does not collide with an already connected module!
    var existingKeys = {};
    for (var i = 0; i < (state.modules || []).length; i++) {
      existingKeys[state.modules[i].module_key] = true;
    }
    var finalKey = baseKey;
    var suffix = 2;
    while (existingKeys[finalKey]) {
      finalKey = baseKey + '_' + suffix;
      suffix++;
    }
    res.module_key = finalKey;

    // 4b. Auto-extract real embedded logo image from inside the HTML system!
    res.logo_data_url = extractEmbeddedLogoClient(txt);

    // 5. Auto-detect internal student/admin/theme capabilities & admin elements to hide for students
    res.checks.hasStudent = txt.indexOf('id="studentPanelView"') !== -1;
    res.checks.hasAdmin = txt.indexOf('id="adminPanelView"') !== -1;
    res.checks.hasTheme = /function\s+setDisplayThemeMode\b/.test(txt);
    res.has_admin_view = res.checks.hasAdmin;

    var candidateHideIds = ['btnSwitchAdmin', 'headerModeSwitcher', 'adminPanelView', 'portableControlBar', 'adminLoginModal', 'adminPasswordModal'];
    for (var h = 0; h < candidateHideIds.length; h++) {
      if (txt.indexOf('id="' + candidateHideIds[h] + '"') !== -1 || txt.indexOf("id='" + candidateHideIds[h] + "'") !== -1) {
        res.hide_for_student.push(candidateHideIds[h]);
      }
    }

    return res;
  }


  function vaultCall(action, payload, opts) {
    var ep = getEndpointConfig();
    if (!ep.configured) return Promise.reject(new Error('NOT_CONFIGURED'));
    var bodyObj = extendObj({ action: action }, payload || {});
    var targetUrl = ep.fnUrl + '?action=' + encodeURIComponent(action);
    var bodyStr = JSON.stringify(bodyObj);
    var t0 = Date.now();

    if (typeof window.fetch === 'function') {
      var headers = {
        'Content-Type': 'application/json',
        'apikey': ep.anonKey,
        'Authorization': 'Bearer ' + ep.anonKey
      };
      if (state.sessionToken) headers['X-Session-Token'] = state.sessionToken;
      var fetchOpts = { method: 'POST', headers: headers, body: bodyStr };
      if (opts && opts.keepalive) fetchOpts.keepalive = true;
      return fetch(targetUrl, fetchOpts).then(function (r) { return r.json(); }).then(function (data) {
        state.lastLatencyMs = Math.max(1, Date.now() - t0);
        if (data && data.session_expired && state.user) {
          forceLocalSessionKick(data.error || 'نشست شما به پایان رسید. لطفاً مجدداً وارد شوید.');
        }
        return data;
      });
    }

    return new Promise(function (resolve, reject) {
      var xhr = new XMLHttpRequest();
      xhr.open('POST', targetUrl, true);
      xhr.setRequestHeader('Content-Type', 'application/json');
      xhr.setRequestHeader('apikey', ep.anonKey);
      xhr.setRequestHeader('Authorization', 'Bearer ' + ep.anonKey);
      if (state.sessionToken) xhr.setRequestHeader('X-Session-Token', state.sessionToken);
      xhr.onload = function () {
        state.lastLatencyMs = Math.max(1, Date.now() - t0);
        try { resolve(JSON.parse(xhr.responseText || '{}')); } catch (err) { reject(err); }
      };
      xhr.onerror = function () { reject(new Error('NETWORK_ERROR')); };
      xhr.send(bodyStr);
    });
  }

  // =================================================================
  // AUTO-SAVE UI & CLOUD SPACE SYNC
  // =================================================================
  function syncAutoSaveUi() {
    var on = state.autoSaveEnabled !== false;
    if ($('chkAutoSaveDash')) $('chkAutoSaveDash').checked = on;
    if ($('chkAutoSaveHub')) $('chkAutoSaveHub').checked = on;

    var badge = $('cloudAutoSaveBadge');
    if (badge) {
      badge.className = on ? 'pill pill-green' : 'pill pill-amber';
      badge.textContent = on ? '✓ ذخیره خودکار فعال' : '✋ ذخیره دستی';
    }
    var hint = $('apAutoSaveHint');
    if (hint) {
      hint.textContent = on
        ? 'ذخیره خودکار فعال است: هر تغییری پس از ۱ ثانیه به‌صورت خودکار در فضای ابری ذخیره می‌شود.'
        : 'حالت ذخیره دستی فعال است: پس از انجام تغییرات روی «💾 ذخیره پوسته» کلیک کنید.';
    }

    // Notify open iframe module immediately
    var frame = $('moduleIframe');
    if (frame && frame.contentWindow) {
      try { frame.contentWindow.postMessage({ source: 'SM_PORTAL', nonce: state.currentBridgeNonce, type: 'set_auto_save', enabled: on }, '*'); } catch (e) {}
    }
  }

  function renderCloudSpaceMetrics(cs) {
    if (!cs) return;
    state.cloudSpace = cs;
    var totalKb = Math.round(((cs.modules_kb || 0) + (cs.records_kb || 0) + (cs.backups_kb || 0)) * 10) / 10;
    if ($('cmModKb')) $('cmModKb').textContent = toFa(cs.modules_kb || 0) + ' KB';
    if ($('cmRecInfo')) $('cmRecInfo').textContent = toFa(cs.records_count || 0) + ' (' + toFa(cs.records_kb || 0) + ' KB)';
    if ($('cmRpCnt')) $('cmRpCnt').textContent = toFa(cs.restore_points_count || 0) + ' نسخه';
    if ($('cmPingMs')) $('cmPingMs').textContent = toFa(state.lastLatencyMs || 0) + ' ms';
    if ($('cmLastSync')) $('cmLastSync').textContent = cs.last_sync_at || 'هم‌اکنون';
    if ($('hubCloudTotalKb')) $('hubCloudTotalKb').textContent = toFa(totalKb) + ' KB';
  }

  // =================================================================
  // THEME, FONT, LAYOUT & TEXTS STUDIO ENGINE
  // =================================================================
  function resolveDefaultThemeMode(modePref) {
    if (modePref === 'dark') return 'dark';
    if (modePref === 'auto' && window.matchMedia) {
      try { return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'; } catch (e) {}
    }
    return 'light';
  }

  function applyTheme(mode, skipSave) {
    state.theme = (mode === 'dark') ? 'dark' : 'light';
    document.body.classList.remove('mode-light', 'mode-dark');
    document.body.classList.add(state.theme === 'dark' ? 'mode-dark' : 'mode-light');
    if (!skipSave) {
      try { localStorage.setItem('sm_portal_theme', state.theme); } catch (e) {}
    }
    var hdrBtn = $('btnThemeToggle');
    if (hdrBtn) {
      hdrBtn.innerHTML = (state.theme === 'dark')
        ? '☀️ <span class="btn-lbl-hide-xs">روشن</span>'
        : '🌙 <span class="btn-lbl-hide-xs">تاریک</span>';
    }
    var abtn = $('btnAuthTheme');
    if (abtn) abtn.textContent = (state.theme === 'dark') ? '☀️ حالت روشن' : '🌙 حالت تاریک';

    var frame = $('moduleIframe');
    if (frame && frame.contentWindow) {
      try { frame.contentWindow.postMessage({ source: 'SM_PORTAL', nonce: state.currentBridgeNonce, type: 'set_theme', theme: state.theme }, '*'); } catch (e) {}
    }
  }

  function hexToRgbTuple(hex) {
    var h = String(hex || '').replace('#', '').trim();
    if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
    if (!/^[0-9a-fA-F]{6}$/.test(h)) return [79, 70, 229];
    return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
  }

  function computeDarkSafeAccentHex(hex) {
    var rgb = hexToRgbTuple(hex);
    var lum = (0.299 * rgb[0] + 0.587 * rgb[1] + 0.114 * rgb[2]) / 255;
    if (lum >= 0.58) return hex;
    var mix = lum < 0.35 ? 0.58 : 0.42;
    var r = Math.min(255, Math.round(rgb[0] + (255 - rgb[0]) * mix));
    var g = Math.min(255, Math.round(rgb[1] + (255 - rgb[1]) * mix));
    var b = Math.min(255, Math.round(rgb[2] + (255 - rgb[2]) * mix));
    var toH = function (n) { var s = n.toString(16); return s.length < 2 ? ('0' + s) : s; };
    return '#' + toH(r) + toH(g) + toH(b);
  }

  function fitMobileDrawerNoScroll() {
    var sb = $('rightSidebar');
    if (!sb) return;
    sb.classList.remove('sb-fit-compact', 'sb-fit-2col');
    if (window.innerWidth > 900) return;
    if (sb.scrollHeight > sb.clientHeight + 2) {
      sb.classList.add('sb-fit-compact');
    }
    if (sb.scrollHeight > sb.clientHeight + 2) {
      sb.classList.add('sb-fit-2col');
    }
  }

  function applyAppearance(rawAp, persistCache) {
    var srcAp = rawAp && typeof rawAp === 'object' ? extendObj({}, rawAp) : {};
    if (!srcAp.standard_mobile_v81) {
      if (srcAp.mobile_scale && Number(srcAp.mobile_scale) < 92) srcAp.mobile_scale = 100;
      if (srcAp.base_font_size && Number(srcAp.base_font_size) < 14) srcAp.base_font_size = 14;
      if (srcAp.mob_nav_height && Number(srcAp.mob_nav_height) < 48) srcAp.mob_nav_height = 52;
      if (srcAp.density === 'compact') srcAp.density = 'normal';
      if (srcAp.field_size === 'compact') srcAp.field_size = 'normal';
    }
    var ap = extendObj(DEFAULT_APPEARANCE, srcAp);
    state.appearance = ap;
    state.draftLogoDataUrl = ap.logo_data_url || '';

    if (persistCache) {
      try { localStorage.setItem(APPEARANCE_CACHE_KEY, JSON.stringify(ap)); } catch (e) {}
    }

    var fontLink = $('dynamicFontCss');
    var cdnHref = FONT_CDN_MAP[ap.font_family] || '';
    if (fontLink && fontLink.getAttribute('href') !== cdnHref) {
      fontLink.setAttribute('href', cdnHref);
    }
    var fontStack = (ap.font_family === 'Tahoma')
      ? "Tahoma, 'Segoe UI', sans-serif"
      : ("'" + ap.font_family + "', 'Vazirmatn', Tahoma, sans-serif");

    var rootStyle = document.documentElement.style;
    rootStyle.setProperty('--user-font', fontStack);
    rootStyle.setProperty('--base-font', String(ap.base_font_size || 14) + 'px');
    rootStyle.setProperty('--mobile-scale', String((Number(ap.mobile_scale || 100)) / 100));
    rootStyle.setProperty('--heading-weight', String(ap.heading_weight || 900));
    var accHex = ap.accent || '#4f46e5';
    var accRgb = hexToRgbTuple(accHex);
    rootStyle.setProperty('--accent', accHex);
    rootStyle.setProperty('--accent-2', ap.accent_2 || '#2563eb');
    rootStyle.setProperty('--accent-rgb', accRgb[0] + ', ' + accRgb[1] + ', ' + accRgb[2]);
    rootStyle.setProperty('--accent-dark-fg', computeDarkSafeAccentHex(accHex));
    rootStyle.setProperty('--header-start', ap.header_start || '#1e1b4b');
    rootStyle.setProperty('--header-end', ap.header_end || '#4338ca');
    rootStyle.setProperty('--hero-start', ap.hero_start || '#1e3a8a');
    rootStyle.setProperty('--hero-end', ap.hero_end || '#0f766e');
    rootStyle.setProperty('--hdr-h', String(ap.header_height || 50) + 'px');
    rootStyle.setProperty('--sb-w', String(ap.sidebar_width || 232) + 'px');
    rootStyle.setProperty('--mob-nav-h', String(ap.mob_nav_height || 52) + 'px');
    rootStyle.setProperty('--logo-size', String(ap.logo_size || 32) + 'px');
    rootStyle.setProperty('--logo-radius', String(ap.logo_radius || 10) + 'px');

    var metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) metaTheme.setAttribute('content', ap.header_start || '#1e1b4b');

    var b = document.body;
    b.classList.remove('density-compact', 'density-normal', 'density-spacious');
    b.classList.add('density-' + (ap.density || 'normal'));

    b.classList.remove('fields-compact', 'fields-normal', 'fields-large');
    b.classList.add('fields-' + (ap.field_size || 'normal'));

    b.classList.remove('radius-sharp', 'radius-balanced', 'radius-rounded', 'radius-pill');
    b.classList.add('radius-' + (ap.radius_style || 'rounded'));

    b.classList.remove('shadow-flat', 'shadow-soft', 'shadow-elevated');
    b.classList.add('shadow-' + (ap.shadow_style || 'soft'));

    b.classList.toggle('auto-compact-mobile', ap.auto_compact_mobile !== false);
    b.classList.toggle('hide-mob-hero', !!ap.hide_hero_mobile);
    b.classList.toggle('hide-mob-nav', ap.mob_nav_mode === 'drawer_only');

    var logoSrc = ap.logo_data_url || 'assets/icon.svg';
    var logoImgs = ['bootLogoImg', 'authLogoImg', 'hdrLogoImg', 'apLogoPreview'];
    for (var i = 0; i < logoImgs.length; i++) {
      var imgEl = $(logoImgs[i]);
      if (imgEl && imgEl.src !== logoSrc) imgEl.src = logoSrc;
    }
    var showLogo = ap.show_logo !== false;
    if ($('hdrLogoWrap')) $('hdrLogoWrap').classList.toggle('hidden', !showLogo);
    if ($('authLogoWrap')) $('authLogoWrap').classList.toggle('hidden', !showLogo);
    if ($('btnInstallPwa')) $('btnInstallPwa').classList.toggle('hidden', ap.show_install_btn === false);
    if ($('btnThemeToggle')) $('btnThemeToggle').classList.toggle('hidden', ap.show_theme_btn === false);

    var appTitle = ap.app_name || 'پلتفرم جامع هوشمند';
    document.title = appTitle;
    if ($('bootAppName')) $('bootAppName').textContent = appTitle;
    if ($('authAppName')) $('authAppName').textContent = appTitle;
    if ($('hdrAppTitle')) $('hdrAppTitle').textContent = appTitle;
    if ($('authLoginSub')) $('authLoginSub').textContent = ap.login_subtitle || '';
    if ($('authLoginHint')) $('authLoginHint').textContent = ap.login_hint || '';
    if ($('btnCodeSubmit')) $('btnCodeSubmit').textContent = ap.login_btn_text || 'ورود به سامانه ←';
    if ($('authFooterNote')) {
      var ft = (ap.login_footer_text || '').trim();
      $('authFooterNote').textContent = ft;
      $('authFooterNote').classList.toggle('hidden', !ft);
    }
    if ($('stuHeroSub')) $('stuHeroSub').textContent = ap.student_welcome_sub || '';
    if ($('admHeroTitle')) $('admHeroTitle').textContent = ap.admin_hero_title || '';
    if ($('admHeroSub')) $('admHeroSub').textContent = ap.admin_hero_sub || '';

    if (state.user && state.user.role === 'student' && $('stuHeroWelcome')) {
      var tpl = ap.student_welcome_title || 'سلام {name}، خوش آمدید!';
      $('stuHeroWelcome').textContent = tpl.replace(/\{name\}/g, state.user.display_name || '');
    }
  }

  function renderPresetsGrid(activeId) {
    var grid = $('apPresetsGrid');
    if (!grid) return;
    var html = '';
    for (var i = 0; i < THEME_PRESETS.length; i++) {
      var p = THEME_PRESETS[i];
      html += '<button type="button" class="preset-card' + (p.id === activeId ? ' active' : '') + '" onclick="Portal.applyPreset(\'' + p.id + '\')">' +
        '<div class="preset-bar" style="background:linear-gradient(120deg,' + p.header_start + ' 0%,' + p.header_end + ' 55%,' + p.accent + ' 100%)"></div>' +
        '<div class="preset-name">' + escHtml(p.name) + '</div>' +
      '</button>';
    }
    grid.innerHTML = html;
  }

  function populateAppearanceForm() {
    var ap = state.appearance || DEFAULT_APPEARANCE;
    renderPresetsGrid(ap.preset_id || 'classic_indigo');

    $('ap_accent').value = ap.accent || '#4f46e5';
    $('ap_accent_2').value = ap.accent_2 || '#2563eb';
    $('ap_header_start').value = ap.header_start || '#1e1b4b';
    $('ap_header_end').value = ap.header_end || '#4338ca';
    $('ap_hero_start').value = ap.hero_start || '#1e3a8a';
    $('ap_hero_end').value = ap.hero_end || '#0f766e';

    $('ap_default_mode').value = ap.default_mode || 'light';
    $('ap_radius_style').value = ap.radius_style || 'rounded';
    $('ap_shadow_style').value = ap.shadow_style || 'soft';
    $('ap_font_family').value = ap.font_family || 'Vazirmatn';
    $('ap_heading_weight').value = String(ap.heading_weight || 900);
    $('ap_density').value = ap.density || 'normal';
    $('ap_field_size').value = ap.field_size || 'normal';

    $('ap_base_font_size').value = String(ap.base_font_size || 14);
    $('ap_mobile_scale').value = String(ap.mobile_scale || 100);
    $('ap_header_height').value = String(ap.header_height || 50);
    $('ap_sidebar_width').value = String(ap.sidebar_width || 232);
    $('ap_mob_nav_height').value = String(ap.mob_nav_height || 52);
    $('ap_mob_nav_mode').value = ap.mob_nav_mode || 'bar_and_drawer';

    $('ap_auto_compact_mobile').checked = ap.auto_compact_mobile !== false;
    $('ap_hide_hero_mobile').checked = !!ap.hide_hero_mobile;
    $('ap_show_logo').checked = ap.show_logo !== false;
    $('ap_show_install_btn').checked = ap.show_install_btn !== false;
    $('ap_show_theme_btn').checked = ap.show_theme_btn !== false;

    $('ap_logo_size').value = String(ap.logo_size || 32);
    $('ap_logo_radius').value = String(ap.logo_radius || 10);
    $('apLogoPreview').src = ap.logo_data_url || 'assets/icon.svg';
    state.draftLogoDataUrl = ap.logo_data_url || '';

    $('ap_app_name').value = ap.app_name || '';
    $('ap_login_subtitle').value = ap.login_subtitle || '';
    $('ap_login_hint').value = ap.login_hint || '';
    $('ap_login_btn_text').value = ap.login_btn_text || '';
    $('ap_login_footer_text').value = ap.login_footer_text || '';
    $('ap_student_welcome_title').value = ap.student_welcome_title || '';
    $('ap_student_welcome_sub').value = ap.student_welcome_sub || '';
    $('ap_admin_hero_title').value = ap.admin_hero_title || '';
    $('ap_admin_hero_sub').value = ap.admin_hero_sub || '';
    $('ap_sidebar_modules_label').value = ap.sidebar_modules_label || '';

    updateRangeReadouts();
    syncAutoSaveUi();
  }

  function updateRangeReadouts() {
    if ($('ap_base_font_val')) $('ap_base_font_val').textContent = $('ap_base_font_size').value + 'px';
    if ($('ap_mobile_scale_val')) $('ap_mobile_scale_val').textContent = $('ap_mobile_scale').value + '%';
    if ($('ap_hdr_h_val')) $('ap_hdr_h_val').textContent = $('ap_header_height').value + 'px';
    if ($('ap_sb_w_val')) $('ap_sb_w_val').textContent = $('ap_sidebar_width').value + 'px';
    if ($('ap_mob_h_val')) $('ap_mob_h_val').textContent = $('ap_mob_nav_height').value + 'px';
    if ($('ap_logo_sz_val')) $('ap_logo_sz_val').textContent = $('ap_logo_size').value + 'px';
    if ($('ap_logo_rad_val')) $('ap_logo_rad_val').textContent = $('ap_logo_radius').value + 'px';
  }

  function collectAppearanceForm() {
    return {
      preset_id: state.appearance.preset_id || 'custom',
      default_mode: $('ap_default_mode').value,
      accent: $('ap_accent').value,
      accent_2: $('ap_accent_2').value,
      header_start: $('ap_header_start').value,
      header_end: $('ap_header_end').value,
      hero_start: $('ap_hero_start').value,
      hero_end: $('ap_hero_end').value,
      font_family: $('ap_font_family').value,
      base_font_size: Number($('ap_base_font_size').value || 13),
      mobile_scale: Number($('ap_mobile_scale').value || 84),
      heading_weight: Number($('ap_heading_weight').value || 900),
      density: $('ap_density').value,
      field_size: $('ap_field_size').value,
      radius_style: $('ap_radius_style').value,
      shadow_style: $('ap_shadow_style').value,
      header_height: Number($('ap_header_height').value || 46),
      sidebar_width: Number($('ap_sidebar_width').value || 220),
      mob_nav_height: Number($('ap_mob_nav_height').value || 40),
      mob_nav_mode: $('ap_mob_nav_mode').value,
      auto_compact_mobile: $('ap_auto_compact_mobile').checked,
      hide_hero_mobile: $('ap_hide_hero_mobile').checked,
      show_logo: $('ap_show_logo').checked,
      show_install_btn: $('ap_show_install_btn').checked,
      show_theme_btn: $('ap_show_theme_btn').checked,
      logo_data_url: state.draftLogoDataUrl || '',
      logo_size: Number($('ap_logo_size').value || 32),
      logo_radius: Number($('ap_logo_radius').value || 10),
      app_name: $('ap_app_name').value.trim() || 'پلتفرم جامع هوشمند',
      login_subtitle: $('ap_login_subtitle').value.trim(),
      login_hint: $('ap_login_hint').value.trim(),
      login_btn_text: $('ap_login_btn_text').value.trim() || 'ورود به سامانه ←',
      login_footer_text: $('ap_login_footer_text').value.trim(),
      student_welcome_title: $('ap_student_welcome_title').value.trim(),
      student_welcome_sub: $('ap_student_welcome_sub').value.trim(),
      admin_hero_title: $('ap_admin_hero_title').value.trim(),
      admin_hero_sub: $('ap_admin_hero_sub').value.trim(),
      sidebar_modules_label: $('ap_sidebar_modules_label').value.trim() || 'سامانه‌ها',
      standard_mobile_v81: true
    };
  }

  function sanitizeCssClient(raw) {
    return String(raw || '')
      .replace(/<\/?style[^>]*>/gi, '')
      .replace(/<\/?script[^>]*>/gi, '')
      .replace(/@import\b[^;]*;?/gi, '')
      .replace(/javascript\s*:/gi, 'blocked:')
      .replace(/expression\s*\(/gi, 'blocked(');
  }

  function applyClientSecurityShield() {
    if (!window.SMShield) return;
    if (state.user && state.user.role === 'student') {
      window.SMShield.activate(state.securityPolicy || DEFAULT_SECURITY_POLICY, function (evtType) {
        vaultCall('report_security_event', { event_type: evtType, module_key: state.currentModule || 'portal' }).catch(function () {});
      });
    } else {
      window.SMShield.deactivate();
    }
  }

  function stopIdleMonitor() {
    if (state.idleCheckInterval) { clearInterval(state.idleCheckInterval); state.idleCheckInterval = null; }
    if ($('idleWarnBar')) $('idleWarnBar').classList.add('hidden');
  }

  var idleListenersBound = false;
  function markUserActivity() {
    state.idleLastActivity = Date.now();
    if ($('idleWarnBar')) $('idleWarnBar').classList.add('hidden');
  }

  function startIdleMonitor() {
    stopIdleMonitor();
    if (!state.user) return;
    var mins = Number((state.securityPolicy && state.securityPolicy.idle_timeout_min) || 0);
    if (!mins || mins <= 0) return;

    state.idleLastActivity = Date.now();
    if (!idleListenersBound) {
      idleListenersBound = true;
      ['mousemove', 'keydown', 'click', 'touchstart', 'scroll'].forEach(function (evName) {
        document.addEventListener(evName, markUserActivity, { passive: true, capture: true });
      });
    }

    var totalMs = mins * 60 * 1000;
    state.idleCheckInterval = setInterval(function () {
      if (!state.user) { stopIdleMonitor(); return; }
      var elapsed = Date.now() - state.idleLastActivity;
      var remainSec = Math.ceil((totalMs - elapsed) / 1000);
      if (remainSec <= 0) {
        stopIdleMonitor();
        Portal.logout('idle', 'به دلیل عدم فعالیت بیش از ' + toFa(mins) + ' دقیقه، جهت حفظ امنیت از سامانه خارج شدید.');
      } else if (remainSec <= 60) {
        if ($('idleWarnText')) $('idleWarnText').textContent = '⏳ عدم فعالیت: خروج خودکار تا ' + toFa(remainSec) + ' ثانیه دیگر...';
        if ($('idleWarnBar')) $('idleWarnBar').classList.remove('hidden');
      } else {
        if ($('idleWarnBar')) $('idleWarnBar').classList.add('hidden');
      }
    }, 1000);
  }

  function forceLocalSessionKick(reasonMsg) {
    stopIdleMonitor();
    if (window.SMShield) window.SMShield.deactivate();
    saveStoredSession('');
    state.user = null;
    state.adminStudents = [];
    state.adminStudentsLoaded = false;
    state.adminOverviewLoaded = false;
    if ($('moduleIframe')) { $('moduleIframe').removeAttribute('srcdoc'); $('moduleIframe').src = 'about:blank'; }
    if ($('viewShell')) $('viewShell').classList.add('hidden');
    if ($('viewAuth')) $('viewAuth').classList.remove('hidden');
    if ($('formAdmin2fa')) $('formAdmin2fa').classList.add('hidden');
    if ($('formCodeLogin')) $('formCodeLogin').classList.remove('hidden');
    if (reasonMsg) showAlert('authAlert', reasonMsg, 'warn');
  }

  function applyHubRuntimePatch() {
    var hp = state.hubPatch || {};
    var styleEl = $('hubRuntimeCustomCss');
    if (styleEl) styleEl.textContent = sanitizeCssClient(hp.custom_css || '');

    var bar = $('hubAnnouncementBar');
    if (bar) {
      if (hp.announcement_text) {
        var tMap = { ok: 'alert-ok', warn: 'alert-warn', err: 'alert-err', info: 'alert-info' };
        bar.className = 'hub-announce ' + (tMap[hp.announcement_type] || 'alert-info');
        bar.textContent = '📢 ' + hp.announcement_text;
        bar.classList.remove('hidden');
      } else {
        bar.classList.add('hidden');
      }
    }

    var maint = $('authMaintNotice');
    if (maint) maint.classList.toggle('hidden', !hp.maintenance_mode);
  }

  function hideAllSections() {
    var ids = ['secStuHome', 'secModuleHost', 'secAdmDashboard', 'secAdmStudents', 'secAdmAppearance', 'secAdmModules', 'secAdmHubUpdate', 'secAdmSecurity', 'secAdmSettings'];
    for (var i = 0; i < ids.length; i++) {
      var el = $(ids[i]);
      if (el) el.classList.add('hidden');
    }
    var vp = $('mainViewport');
    if (vp) { vp.classList.remove('iframe-mode'); vp.scrollTop = 0; }
  }

  function findModule(moduleKey) {
    for (var i = 0; i < state.modules.length; i++) {
      if (state.modules[i].module_key === moduleKey) return state.modules[i];
    }
    return null;
  }

  function findStudent(uid) {
    for (var i = 0; i < state.adminStudents.length; i++) {
      if (Number(state.adminStudents[i].id) === Number(uid)) return state.adminStudents[i];
    }
    return null;
  }

  // Dynamic sync of both the Module Filter dropdown AND Bulk Module Access dropdown!
  function syncDynamicModuleSelectors() {
    var mods = state.modules || [];

    var filterSel = $('admFilterModule');
    if (filterSel) {
      var prevF = filterSel.value;
      var fHtml = '<option value="">همه سامانه‌ها</option>';
      for (var i = 0; i < mods.length; i++) {
        var m = mods[i];
        var st = shortModuleTitle(m.title, false);
        fHtml += '<option value="has:' + escHtml(m.module_key) + '">✓ دارای ' + escHtml(st) + '</option>';
        fHtml += '<option value="no:' + escHtml(m.module_key) + '">✕ فاقد ' + escHtml(st) + '</option>';
      }
      filterSel.innerHTML = fHtml;
      filterSel.value = prevF;
      if (filterSel.selectedIndex === -1) filterSel.selectedIndex = 0;
    }

    var bulkSel = $('admBulkModSelect');
    if (bulkSel) {
      var prevB = bulkSel.value;
      var bHtml = '';
      for (var j = 0; j < mods.length; j++) {
        var mb = mods[j];
        bHtml += '<option value="' + escHtml(mb.module_key) + '">' + escHtml((mb.icon || '📦') + ' ' + mb.title) + '</option>';
      }
      bulkSel.innerHTML = bHtml || '<option value="">سامانه‌ای ثبت نشده</option>';
      if (prevB) bulkSel.value = prevB;
      if (bulkSel.selectedIndex === -1 && bulkSel.options.length > 0) bulkSel.selectedIndex = 0;
    }
  }

  function syncDynamicSchoolOptions() {
    var schoolsMap = {};
    var schools = [];
    for (var i = 0; i < state.adminStudents.length; i++) {
      var sc = String(state.adminStudents[i].schoolName || '').trim();
      if (sc && !schoolsMap[sc]) {
        schoolsMap[sc] = true;
        schools.push(sc);
      }
    }
    schools.sort();

    var fSel = $('admFilterSchool');
    if (fSel) {
      var prev = fSel.value;
      var html = '<option value="">همه مدارس</option>';
      for (var j = 0; j < schools.length; j++) {
        html += '<option value="' + escHtml(schools[j]) + '">🏫 ' + escHtml(schools[j]) + '</option>';
      }
      html += '<option value="__empty__">بدون نام مدرسه</option>';
      fSel.innerHTML = html;
      fSel.value = prev;
      if (fSel.selectedIndex === -1) fSel.selectedIndex = 0;
    }

    var dl = $('sm_schoolsList');
    if (dl) {
      var dHtml = '';
      for (var k = 0; k < schools.length; k++) {
        dHtml += '<option value="' + escHtml(schools[k]) + '">';
      }
      dl.innerHTML = dHtml;
    }
  }


  // =================================================================
  // NAVIGATION (RIGHT SIDEBAR + EQUAL-GRID BOTTOM BAR)
  // =================================================================
  function renderNav() {
    var sb = $('sidebarNav');
    var mob = $('mobileNav');
    if (!sb || !mob || !state.user) return;

    var sbHtml = '';
    var mobItems = [];
    var modsLbl = (state.appearance && state.appearance.sidebar_modules_label) || 'سامانه‌ها';

    function pushSb(id, icon, label, fullTitle, fn, logoUrl) {
      var isAct = (state.activeSection === id);
      var hasLg = isValidLogoDataUrl(logoUrl);
      var icoHtml = hasLg
        ? '<span class="nav-ico has-logo"><img src="' + escHtml(logoUrl) + '" alt=""></span>'
        : '<span class="nav-ico">' + escHtml(icon) + '</span>';
      sbHtml += '<button type="button" class="nav-item' + (isAct ? ' active' : '') + '" onclick="Portal.closeMobileDrawer();' + fn + '" title="' + escHtml(fullTitle || label) + '">' +
        icoHtml + '<span class="nav-txt">' + escHtml(label) + '</span></button>';
    }

    if (state.user.role === 'admin') {
      sbHtml += '<div class="sb-section-lbl">مدیریت مرکزی</div>';
      pushSb('adm_dashboard',  '📊', 'داشبورد',          'داشبورد مرکزی',        "Portal.showAdminTab('dashboard')");
      pushSb('adm_students',   '🎓', 'دانش‌آموزان',       'دانش‌آموزان و کدها',   "Portal.showAdminTab('students')");
      pushSb('adm_modules',    '🧩', 'مدیریت سامانه‌ها',  'مدیریت و آپدیت سامانه‌ها', "Portal.showAdminTab('modules')");
      pushSb('adm_appearance', '🎨', 'پوسته و ظاهر',      'استودیوی پوسته و ظاهر', "Portal.showAdminTab('appearance')");
      pushSb('adm_hubupdate',  '☁️', 'فضای ابری و بکاپ',  'فضای ابری، آپدیت و بکاپ', "Portal.showAdminTab('hubupdate')");
      pushSb('adm_security',   '🛡️', 'سپر امنیتی',        'مرکز کنترل سپر امنیتی',   "Portal.showAdminTab('security')");
      pushSb('adm_settings',   '⚙️', 'کد ورود و لاگ',     'تغییر کد و تاریخچه',      "Portal.showAdminTab('settings')");

      var adminMods = state.modules.filter(function (m) { return m.has_admin_view !== false; });
      if (adminMods.length) {
        sbHtml += '<div class="sb-section-lbl">' + escHtml(modsLbl) + '</div>';
        for (var a = 0; a < adminMods.length; a++) {
          var am = adminMods[a];
          pushSb('adm_mod_' + am.module_key, am.icon || '📦', shortModuleTitle(am.title, false), am.title, "Portal.openModule('" + escHtml(am.module_key) + "', true)", am.logo_data_url);
        }
      }

      mobItems.push({ id: 'adm_dashboard',  icon: '📊', label: 'داشبورد',    fn: "Portal.showAdminTab('dashboard')" });
      mobItems.push({ id: 'adm_students',   icon: '🎓', label: 'دانش‌آموزان', fn: "Portal.showAdminTab('students')" });
      mobItems.push({ id: 'adm_modules',    icon: '🧩', label: shortModuleTitle(modsLbl, true), fn: "Portal.showAdminTab('modules')" });
      mobItems.push({ id: 'adm_appearance', icon: '🎨', label: 'پوسته',      fn: "Portal.showAdminTab('appearance')" });
      mobItems.push({ id: '__drawer__',     icon: '☰',  label: 'منو',        fn: "Portal.toggleMobileDrawer()" });
    } else {
      pushSb('stu_home', '🏠', 'پیشخوان', 'پیشخوان اصلی', "Portal.showStudentHome()");
      mobItems.push({ id: 'stu_home', icon: '🏠', label: 'پیشخوان', fn: "Portal.showStudentHome()" });

      var activeMods = state.modules.filter(function (m) { return m.enabled; });
      sbHtml += '<div class="sb-section-lbl">' + escHtml(modsLbl) + '</div>';
      for (var m = 0; m < activeMods.length; m++) {
        var mod = activeMods[m];
        pushSb('mod_' + mod.module_key, mod.icon || '📦', shortModuleTitle(mod.title, false), mod.title, "Portal.openModule('" + escHtml(mod.module_key) + "', false)", mod.logo_data_url);
      }

      if (activeMods.length <= 4) {
        for (var k = 0; k < activeMods.length; k++) {
          var sm = activeMods[k];
          mobItems.push({ id: 'mod_' + sm.module_key, icon: sm.icon || '📦', logo: sm.logo_data_url || '', label: shortModuleTitle(sm.title, true), fn: "Portal.openModule('" + escHtml(sm.module_key) + "', false)" });
        }
      } else {
        for (var k2 = 0; k2 < 3; k2++) {
          var sm2 = activeMods[k2];
          mobItems.push({ id: 'mod_' + sm2.module_key, icon: sm2.icon || '📦', logo: sm2.logo_data_url || '', label: shortModuleTitle(sm2.title, true), fn: "Portal.openModule('" + escHtml(sm2.module_key) + "', false)" });
        }
        mobItems.push({ id: '__drawer__', icon: '🧩', label: 'همه', fn: "Portal.toggleMobileDrawer()" });
      }
    }

    sb.innerHTML = sbHtml;

    var colCount = Math.max(1, mobItems.length);
    mob.style.gridTemplateColumns = 'repeat(' + colCount + ', minmax(0, 1fr))';
    var mobHtml = '';
    for (var j = 0; j < mobItems.length; j++) {
      var it = mobItems[j];
      var act = (state.activeSection === it.id);
      var clickCode = (it.id === '__drawer__') ? it.fn : ('Portal.closeMobileDrawer();' + it.fn);
      mobHtml += '<button type="button" class="mob-btn' + (act ? ' active' : '') + '" onclick="' + clickCode + '">' +
        (isValidLogoDataUrl(it.logo) ? '<span class="mob-ico has-logo"><img src="' + escHtml(it.logo) + '" alt=""></span>' : '<span class="mob-ico">' + escHtml(it.icon) + '</span>') +
        '<span class="mob-lbl">' + escHtml(it.label) + '</span>' +
      '</button>';
    }
    mob.innerHTML = mobHtml;
    fitMobileDrawerNoScroll();
  }

  function renderStudentModulesGrid() {
    var grid = $('stuDynamicModulesGrid');
    if (!grid) return;
    var activeMods = state.modules.filter(function (m) { return m.enabled; });
    if ($('stuModCountPill')) $('stuModCountPill').textContent = toFa(activeMods.length) + ' سامانه';

    if (!activeMods.length) {
      grid.innerHTML = '<div class="card" style="color:var(--muted);text-align:center;padding:22px">در حال حاضر هیچ سامانه‌ای برای کد ورود شما فعال نشده است.</div>';
      return;
    }
    var html = '';
    for (var i = 0; i < activeMods.length; i++) {
      var m = activeMods[i];
      var th = escHtml(m.color_theme || 'indigo');
      html += '<div class="mod-card mod-strip-' + th + '">' +
        '<div class="mod-card-top">' +
          '<div class="mod-icon-box' + (isValidLogoDataUrl(m.logo_data_url) ? ' has-logo' : '') + ' theme-' + th + '">' + renderModuleGraphicHtml(m) + '</div>' +
          '<div style="min-width:0;flex:1">' +
            '<div class="mod-title">' + escHtml(m.title) + '</div>' +
            '<div class="mod-desc">' + escHtml(m.subtitle || 'برای ورود به این سامانه کلیک کنید.') + '</div>' +
          '</div>' +
        '</div>' +
        '<div class="mod-footer">' +
          '<span class="pill pill-indigo">نسخه ' + escHtml(m.version || '1.0') + '</span>' +
          '<button type="button" class="btn ' + colorBtnClass(m.color_theme) + ' btn-sm" onclick="Portal.openModule(\'' + escHtml(m.module_key) + '\', false)">ورود ←</button>' +
        '</div>' +
      '</div>';
    }
    grid.innerHTML = html;
  }

  // Single-line clean profile box for Admin (duplicate line completely removed!)
  function updateHeaderAndSidebar() {
    if (!state.user) return;
    var isAdmin = (state.user.role === 'admin');
    document.body.classList.toggle('role-admin', isAdmin);
    document.body.classList.toggle('role-student', !isAdmin);

    $('sbUserName').textContent = state.user.display_name || state.user.username;
    var metaEl = $('sbUserMeta');
    if (isAdmin) {
      metaEl.textContent = '';
      metaEl.classList.add('hidden');
    } else {
      metaEl.textContent = toFa(state.user.nationalId || state.user.username) + (state.user.grade ? (' • ' + state.user.grade) : '');
      metaEl.classList.remove('hidden');
    }
    $('sbAvatar').textContent = isAdmin ? '👑' : '🎓';

    if (state.todayIran) {
      if ($('stuHeroDate')) $('stuHeroDate').textContent = '📅 ' + state.todayIran;
      if ($('admHeroDate')) $('admHeroDate').textContent = '📅 ' + state.todayIran;
    }
    if ($('stuHeroWelcome')) {
      var tpl = (state.appearance && state.appearance.student_welcome_title) || 'سلام {name}، خوش آمدید!';
      $('stuHeroWelcome').textContent = tpl.replace(/\{name\}/g, state.user.display_name || '');
    }
  }

  function showBootFailure(msg) {
    $('bootSubMsg').textContent = msg || 'ارتباط با سرور برقرار نشد. اتصال اینترنت را بررسی کرده و دوباره تلاش کنید.';
    if ($('bootRetryBox')) $('bootRetryBox').classList.remove('hidden');
  }

  function bootstrap(retryCount) {
    var attempt = typeof retryCount === 'number' ? retryCount : 0;
    if ($('bootRetryBox')) $('bootRetryBox').classList.add('hidden');
    $('bootSubMsg').textContent = 'در حال بارگذاری...';

    if (attempt === 0) {
      try {
        var cachedAp = JSON.parse(localStorage.getItem(APPEARANCE_CACHE_KEY) || 'null');
        if (cachedAp && typeof cachedAp === 'object') applyAppearance(cachedAp, false);
        else applyAppearance(DEFAULT_APPEARANCE, false);
      } catch (e) { applyAppearance(DEFAULT_APPEARANCE, false); }

      var savedTheme = '';
      try { savedTheme = localStorage.getItem('sm_portal_theme') || ''; } catch (e) {}
      applyTheme(savedTheme || resolveDefaultThemeMode(state.appearance.default_mode), true);
      try {
        if (localStorage.getItem('sm_desktop_sb_collapsed') === '1') {
          document.body.classList.add('desktop-sb-collapsed');
        }
      } catch (e) {}
      loadStoredSession();
    }

    var ep = getEndpointConfig();
    if (!ep.configured) {
      showBootFailure('تنظیمات اتصال سامانه در فایل config.js تکمیل نشده است.');
      return;
    }

    vaultCall('status', {}).then(function (res) {
      if (!res || !res.ok) {
        if (attempt < 1) { setTimeout(function () { bootstrap(attempt + 1); }, 1000); return; }
        showBootFailure((res && res.error) || 'پاسخ مناسبی از سرور دریافت نشد.');
        return;
      }
      state.portalConfig = res.portal_config || {};
      state.autoSaveEnabled = state.portalConfig.auto_save_enabled !== false;
      state.hubPatch = res.hub_patch || {};
      state.securityPolicy = extendObj(DEFAULT_SECURITY_POLICY, res.hub_security || {});
      state.hubApiVersion = res.hub_api_version || '—';
      state.hubSchemaVersion = res.hub_schema_version || '—';
      state.todayIran = res.today_iran || '';
      state.modules = Array.isArray(res.modules) ? res.modules : [];
      state.user = res.authenticated ? res.user : null;
      if (!res.authenticated && state.sessionToken) saveStoredSession('');
      if (res.kicked_reason) showAlert('authAlert', res.kicked_reason, 'warn');

      var serverAp = (res.hub_appearance && typeof res.hub_appearance === 'object') ? res.hub_appearance : {};
      if (!serverAp.app_name && state.portalConfig.app_name) serverAp.app_name = state.portalConfig.app_name;
      applyAppearance(serverAp, true);
      syncAutoSaveUi();
      syncDynamicModuleSelectors();

      var userThemeChoice = '';
      try { userThemeChoice = localStorage.getItem('sm_portal_theme') || ''; } catch (e) {}
      if (!userThemeChoice) applyTheme(resolveDefaultThemeMode(state.appearance.default_mode), true);

      if (state.hubPatch.maintenance_mode && state.user && state.user.role !== 'admin') {
        saveStoredSession('');
        state.user = null;
      }

      $('viewBoot').classList.add('hidden');
      applyHubRuntimePatch();
      updateHeaderAndSidebar();

      applyClientSecurityShield();
      if (!state.user) {
        stopIdleMonitor();
        $('viewShell').classList.add('hidden');
        $('viewAuth').classList.remove('hidden');
        if ($('formAdmin2fa')) $('formAdmin2fa').classList.add('hidden');
        if ($('formCodeLogin')) $('formCodeLogin').classList.remove('hidden');
        var inp = $('accessCodeInput');
        if (inp) { inp.value = ''; setTimeout(function () { inp.focus(); }, 60); }
      } else {
        $('viewAuth').classList.add('hidden');
        $('viewShell').classList.remove('hidden');
        startIdleMonitor();
        if (state.user.role === 'admin') {
          Portal.showAdminTab('dashboard');
          Portal.loadAdminStudents(true);
        } else {
          Portal.showStudentHome();
        }
      }
    }).catch(function () {
      if (attempt < 1) { setTimeout(function () { bootstrap(attempt + 1); }, 1200); return; }
      showBootFailure('ارتباط با سرور برقرار نشد. اتصال اینترنت را بررسی کرده و دوباره تلاش کنید.');
    });
  }

  window.addEventListener('message', function (ev) {
    var frame = $('moduleIframe');
    if (!frame || ev.source !== frame.contentWindow) return;
    var msg = ev.data || {};
    if (msg.source !== 'SM_CLOUD_BRIDGE') return;
    if (state.currentBridgeNonce && msg.nonce !== state.currentBridgeNonce) return;

    if (msg.type === 'user_activity') { markUserActivity(); return; }
    if (msg.type === 'security_event' && msg.payload && msg.payload.event_type) {
      vaultCall('report_security_event', {
        event_type: msg.payload.event_type,
        module_key: msg.payload.module_key || state.currentModule || 'module'
      }).catch(function () {});
      return;
    }

    var badge = $('iframeSyncBadge');
    if (msg.type === 'module_ready') {
      if (badge) {
        badge.className = state.autoSaveEnabled ? 'pill pill-green hide-xs' : 'pill pill-amber hide-xs';
        badge.textContent = state.autoSaveEnabled ? '✓ ذخیره خودکار' : '✋ ذخیره دستی';
      }
      return;
    }
    if (msg.type === 'sync_status') {
      if (badge && msg.payload.status === 'pending') {
        badge.className = 'pill pill-amber hide-xs'; badge.textContent = '⏳ ذخیره...';
      } else if (badge && msg.payload.status === 'manual_pending') {
        badge.className = 'pill pill-amber hide-xs'; badge.textContent = '● ذخیره نشده (دستی)';
      }
      return;
    }
    if (msg.type === 'save_kv') {
      if (badge) { badge.className = 'pill pill-amber hide-xs'; badge.textContent = '⏳ ذخیره ابری...'; }
      vaultCall('module_sync_save', msg.payload).then(function (res) {
        if (res && res.ok) {
          if (badge) { badge.className = 'pill pill-green hide-xs'; badge.textContent = '✓ ذخیره شد'; }
        } else {
          if (badge) { badge.className = 'pill pill-rose hide-xs'; badge.textContent = '⚠️ خطا'; }
        }
      }).catch(function () {
        if (badge) { badge.className = 'pill pill-rose hide-xs'; badge.textContent = '⚠️ خطای شبکه'; }
      });
    }
  });

  if ('serviceWorker' in navigator) {
    window.addEventListener('load', function () {
      navigator.serviceWorker.register('./sw.js').catch(function () {});
    });
  }
  window.addEventListener('beforeinstallprompt', function (e) {
    e.preventDefault();
    state.deferredPrompt = e;
  });
  var resizeRafTimer = null;
  var lastIsMobileView = window.innerWidth <= 900;
  window.addEventListener('resize', function () {
    if (resizeRafTimer) clearTimeout(resizeRafTimer);
    resizeRafTimer = setTimeout(function () {
      fitMobileDrawerNoScroll();
      var nowMob = window.innerWidth <= 900;
      if (nowMob !== lastIsMobileView) {
        lastIsMobileView = nowMob;
        if (state.activeSection === 'adm_students' && state.adminStudentsLoaded) {
          Portal.renderAdminStudents();
        } else if (state.activeSection === 'adm_settings' && state.adminAuditLogs.length) {
          Portal.renderAdminAudit();
        }
      }
    }, 120);
  });

  document.addEventListener('keydown', function (ev) {
    if (ev.key === 'Escape' || ev.keyCode === 27) {
      if ($('printPreviewModal') && !$('printPreviewModal').classList.contains('hidden')) { Portal.closePrintModal(); return; }
      if ($('moduleEditModal') && !$('moduleEditModal').classList.contains('hidden')) { Portal.closeModuleEditModal(); return; }
      if ($('studentModal') && !$('studentModal').classList.contains('hidden')) { Portal.closeStudentModal(); return; }
      if ($('jalaliPickerPop') && !$('jalaliPickerPop').classList.contains('hidden')) { Portal.closeJalaliPicker(); return; }
      if ($('pwaModal') && !$('pwaModal').classList.contains('hidden')) { Portal.closePwaModal(); return; }
      Portal.closeMobileDrawer();
    }
  });

  // =================================================================
  // FILTERED STUDENTS + WORD / PDF / PRINT / EXCEL EXPORTS (WITH LOGIN/LOGOUT STATS)
  // =================================================================
  function getFilteredStudents() {
    var q = ($('admSearchStu') ? $('admSearchStu').value : '').trim().toLowerCase();
    var qEn = toEn(q);
    var scF = $('admFilterSchool') ? $('admFilterSchool').value : '';
    var g = $('admFilterGrade') ? $('admFilterGrade').value : '';
    var maj = $('admFilterMajor') ? $('admFilterMajor').value : '';
    var st = $('admFilterStatus') ? $('admFilterStatus').value : '';
    var mf = $('admFilterModule') ? $('admFilterModule').value : '';

    return state.adminStudents.filter(function (s) {
      if (scF === '__empty__' && (s.schoolName || '').trim() !== '') return false;
      if (scF && scF !== '__empty__' && (s.schoolName || '') !== scF) return false;
      if (g && s.grade !== g) return false;
      if (maj && s.major !== maj) return false;
      if (st === 'active' && !s.is_active) return false;
      if (st === 'locked' && s.is_active) return false;
      if (mf) {
        var allowed = s.allowed_modules || {};
        if (mf.indexOf('has:') === 0) {
          var mk1 = mf.slice(4);
          if (allowed[mk1] === false) return false;
        } else if (mf.indexOf('no:') === 0) {
          var mk2 = mf.slice(3);
          if (allowed[mk2] !== false) return false;
        }
      }
      if (q) {
        var hay = (
          (s.firstName || '') + ' ' + (s.lastName || '') + ' ' + (s.fatherName || '') + ' ' +
          (s.nationalId || '') + ' ' + (s.studentMobile || '') + ' ' + (s.parentMobile || '') + ' ' +
          (s.address || '') + ' ' + (s.schoolName || '') + ' ' + (s.notes || '')
        ).toLowerCase();
        if (hay.indexOf(q) === -1 && hay.indexOf(qEn) === -1) return false;
      }
      return true;
    });
  }

  function formatAllowedModulesText(s) {
    var allowed = s.allowed_modules || {};
    var names = [];
    for (var i = 0; i < state.modules.length; i++) {
      var m = state.modules[i];
      if (allowed[m.module_key] !== false) names.push(shortModuleTitle(m.title, false));
    }
    return names.length ? names.join('، ') : 'غیرفعال';
  }

  function buildExcelExportHtml(rows, titleText) {
    var appName = (state.appearance && state.appearance.app_name) || 'پلتفرم جامع هوشمند';
    var trs = '';
    for (var i = 0; i < rows.length; i++) {
      var s = rows[i];
      var rowBg = (i % 2 === 1) ? '#f4f7fb' : '#ffffff';
      var nidBg = (i % 2 === 1) ? '#e8edff' : '#f3f5ff';
      var statusBg = s.is_active ? '#dcfce7' : '#ffe4e6';
      var statusFg = s.is_active ? '#166534' : '#9f1239';
      var ioInBg = (i % 2 === 1) ? '#ecfdf5' : '#f0fdf4';
      var ioOutBg = (i % 2 === 1) ? '#fffbeb' : '#fefce8';

      trs += '<tr style="height:28pt;background:' + rowBg + '">' +
        '<td style="text-align:center;font-weight:bold;color:#334155;background:' + ((i % 2 === 1) ? '#e2e8f0' : '#f1f5f9') + '">' + toFa(i + 1) + '</td>' +
        '<td style="text-align:center;font-weight:bold;color:#1e1b4b;background:' + nidBg + ';mso-number-format:\'\\@\'">' + escHtml(toFa(s.nationalId || '—')) + '</td>' +
        '<td style="font-weight:bold;color:#0f172a">' + escHtml(s.firstName || '—') + '</td>' +
        '<td style="font-weight:bold;color:#0f172a">' + escHtml(s.lastName || '—') + '</td>' +
        '<td>' + escHtml(s.fatherName || '—') + '</td>' +
        '<td style="text-align:center;mso-number-format:\'\\@\'">' + escHtml(toFa(s.birthDate || '—')) + '</td>' +
        '<td style="font-weight:bold;color:#065f46">' + escHtml(s.schoolName || '—') + '</td>' +
        '<td style="text-align:center">' + escHtml(s.grade || '—') + '</td>' +
        '<td style="text-align:center">' + escHtml(s.major || '—') + '</td>' +
        '<td style="text-align:center;font-weight:bold;mso-number-format:\'\\@\'">' + escHtml(toFa(s.gpa || '—')) + '</td>' +
        '<td style="text-align:center;mso-number-format:\'\\@\'">' + escHtml(toFa(s.studentMobile || '—')) + '</td>' +
        '<td style="text-align:center;mso-number-format:\'\\@\'">' + escHtml(toFa(s.parentMobile || '—')) + '</td>' +
        '<td>' + escHtml(s.address || '—') + '</td>' +
        '<td style="color:#4c1d95;font-weight:bold">' + escHtml(formatAllowedModulesText(s)) + '</td>' +
        '<td style="text-align:center;font-weight:bold;background:' + statusBg + ';color:' + statusFg + '">' + (s.is_active ? 'فعال' : 'مسدود') + '</td>' +
        '<td style="text-align:center;font-size:10.5pt;background:' + ioInBg + ';color:#065f46;mso-number-format:\'\\@\'">' + escHtml(s.first_login_at || '—') + '</td>' +
        '<td style="text-align:center;font-size:10.5pt;background:' + ioInBg + ';color:#0f172a;mso-number-format:\'\\@\'">' + escHtml(s.last_login_at || '—') + '</td>' +
        '<td style="text-align:center;font-size:10.5pt;background:' + ioOutBg + ';color:#92400e;mso-number-format:\'\\@\'">' + escHtml(s.last_logout_at || '—') + '</td>' +
        '<td style="text-align:center;font-weight:bold;color:#047857;background:' + ioInBg + '">' + toFa(s.login_count || 0) + '</td>' +
        '<td style="text-align:center;font-weight:bold;color:#b45309;background:' + ioOutBg + '">' + toFa(s.logout_count || 0) + '</td>' +
        '<td>' + escHtml(s.notes || '—') + '</td>' +
      '</tr>';
    }

    return '<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:x="urn:schemas-microsoft-com:office:excel" lang="fa" dir="rtl"><head><meta charset="UTF-8">' +
      '<!--[if gte mso 9]><xml><x:ExcelWorkbook><x:ExcelWorksheets><x:ExcelWorksheet><x:Name>گزارش دانش‌آموزان</x:Name><x:WorksheetOptions><x:DisplayRightToLeft/><x:FreezePanes/><x:FrozenNoSplit/><x:SplitHorizontal>4</x:SplitHorizontal><x:TopRowBottomPane>4</x:TopRowBottomPane></x:WorksheetOptions></x:ExcelWorksheet></x:ExcelWorksheets></x:ExcelWorkbook></xml><![endif]-->' +
      '<title>' + escHtml(titleText) + '</title>' +
      '<style>' +
        'html,body{color-scheme:light;background:#ffffff;color:#0f172a;direction:rtl;font-family:"B Nazanin","Vazirmatn","IRANSans","Segoe UI",Tahoma,sans-serif;mso-font-charset:178}' +
        'table{border-collapse:collapse;width:100%}' +
        'th,td{font-family:"B Nazanin","Vazirmatn","IRANSans","Segoe UI",Tahoma,sans-serif;mso-font-charset:178;border:1pt solid #94a3b8;padding:6px 8px;text-align:right;vertical-align:middle;font-size:12pt;color:#0f172a;white-space:normal}' +
        '.title-cell{background:#1e1b4b;color:#ffffff;font-size:16pt;font-weight:bold;text-align:center;border:1.5pt solid #1e1b4b}' +
        '.meta-cell{background:#eef2ff;color:#312e81;font-size:11.5pt;font-weight:bold;text-align:center;border:1pt solid #c7d2fe}' +
        '.grp-id{background:#312e81;color:#ffffff;font-size:12.5pt;font-weight:bold;text-align:center;border:1pt solid #1e1b4b}' +
        '.grp-edu{background:#065f46;color:#ffffff;font-size:12.5pt;font-weight:bold;text-align:center;border:1pt solid #064e3b}' +
        '.grp-cnt{background:#0369a1;color:#ffffff;font-size:12.5pt;font-weight:bold;text-align:center;border:1pt solid #0c4a6e}' +
        '.grp-acc{background:#6d28d9;color:#ffffff;font-size:12.5pt;font-weight:bold;text-align:center;border:1pt solid #4c1d95}' +
        '.grp-io{background:#92400e;color:#ffffff;font-size:12.5pt;font-weight:bold;text-align:center;border:1pt solid #78350f}' +
        '.sub-id{background:#e0e7ff;color:#1e1b4b;font-weight:bold;text-align:center;font-size:11.5pt;border-bottom:2pt solid #312e81}' +
        '.sub-edu{background:#d1fae5;color:#064e3b;font-weight:bold;text-align:center;font-size:11.5pt;border-bottom:2pt solid #065f46}' +
        '.sub-cnt{background:#e0f2fe;color:#0c4a6e;font-weight:bold;text-align:center;font-size:11.5pt;border-bottom:2pt solid #0369a1}' +
        '.sub-acc{background:#ede9fe;color:#4c1d95;font-weight:bold;text-align:center;font-size:11.5pt;border-bottom:2pt solid #6d28d9}' +
        '.sub-io{background:#fef3c7;color:#78350f;font-weight:bold;text-align:center;font-size:11.5pt;border-bottom:2pt solid #92400e}' +
      '</style></head><body>' +
      '<table>' +
        '<colgroup>' +
          '<col style="width:48px"><col style="width:115px"><col style="width:105px"><col style="width:135px"><col style="width:95px"><col style="width:105px">' +
          '<col style="width:165px"><col style="width:95px"><col style="width:115px"><col style="width:72px">' +
          '<col style="width:118px"><col style="width:118px"><col style="width:190px">' +
          '<col style="width:165px"><col style="width:78px">' +
          '<col style="width:148px"><col style="width:148px"><col style="width:148px"><col style="width:72px"><col style="width:72px"><col style="width:185px">' +
        '</colgroup>' +
        '<thead>' +
          '<tr style="height:36pt"><th colspan="21" class="title-cell">' + escHtml(titleText) + ' — ' + escHtml(appName) + '</th></tr>' +
          '<tr style="height:24pt"><th colspan="21" class="meta-cell">تعداد کل پرونده‌ها: ' + toFa(rows.length) + ' نفر  |  تاریخ تهیه گزارش: ' + escHtml(state.todayIran || '') + '</th></tr>' +
          '<tr style="height:28pt">' +
            '<th colspan="6" class="grp-id">مشخصات هویتی و کد ورود</th>' +
            '<th colspan="4" class="grp-edu">اطلاعات مدرسه و تحصیلی</th>' +
            '<th colspan="3" class="grp-cnt">اطلاعات تماس و نشانی</th>' +
            '<th colspan="2" class="grp-acc">دسترسی و وضعیت</th>' +
            '<th colspan="6" class="grp-io">آمار ورود و خروج و یادداشت</th>' +
          '</tr>' +
          '<tr style="height:28pt">' +
            '<th class="sub-id">ردیف</th><th class="sub-id">کد ملی (ورود)</th><th class="sub-id">نام</th><th class="sub-id">نام خانوادگی</th><th class="sub-id">نام پدر</th><th class="sub-id">تاریخ تولد</th>' +
            '<th class="sub-edu">نام مدرسه</th><th class="sub-edu">پایه</th><th class="sub-edu">رشته</th><th class="sub-edu">معدل</th>' +
            '<th class="sub-cnt">تماس دانش‌آموز</th><th class="sub-cnt">تماس ولی</th><th class="sub-cnt">محل سکونت</th>' +
            '<th class="sub-acc">سامانه‌های مجاز</th><th class="sub-acc">وضعیت</th>' +
            '<th class="sub-io">اولین ورود</th><th class="sub-io">آخرین ورود</th><th class="sub-io">آخرین خروج</th><th class="sub-io">تعداد ورود</th><th class="sub-io">تعداد خروج</th><th class="sub-io">یادداشت</th>' +
          '</tr>' +
        '</thead>' +
        '<tbody>' + trs + '</tbody>' +
      '</table></body></html>';
  }

  function buildPrintAndWordListHtml(rows, titleText) {
    var appName = (state.appearance && state.appearance.app_name) || 'پلتفرم جامع هوشمند';
    var trs = '';
    for (var i = 0; i < rows.length; i++) {
      var s = rows[i];
      var fullName = ((s.firstName || '') + ' ' + (s.lastName || '')).trim() || '—';
      var father = s.fatherName ? ('فرزند ' + s.fatherName) : '';
      var birthGpa = [];
      if (s.birthDate) birthGpa.push('تولد: ' + toFa(s.birthDate));
      if (s.gpa) birthGpa.push('معدل: ' + toFa(s.gpa));

      var eduLines = [];
      if (s.schoolName) eduLines.push('🏫 ' + s.schoolName);
      var gm = [];
      if (s.grade) gm.push(s.grade);
      if (s.major) gm.push(s.major);
      if (gm.length) eduLines.push(gm.join(' / '));

      var phones = [];
      if (s.studentMobile) phones.push('خودش: ' + toFa(s.studentMobile));
      if (s.parentMobile) phones.push('ولی: ' + toFa(s.parentMobile));

      var locNotes = [];
      if (s.address) locNotes.push(s.address);
      if (s.notes) locNotes.push('یادداشت: ' + s.notes);

      var ioLine =
        'اولین ورود: ' + escHtml(s.first_login_at || '—') +
        '<br>آخرین ورود (' + toFa(s.login_count || 0) + '): ' + escHtml(s.last_login_at || '—') +
        '<br>آخرین خروج (' + toFa(s.logout_count || 0) + '): ' + escHtml(s.last_logout_at || '—');

      var bg = (i % 2 === 1) ? '#f8fafc' : '#ffffff';
      trs += '<tr style="background:' + bg + '">' +
        '<td style="text-align:center;font-weight:bold">' + toFa(i + 1) + '</td>' +
        '<td><div style="font-weight:bold;color:#0f172a">' + escHtml(fullName) + '</div>' + (father ? ('<div style="font-size:10px;color:#475569">' + escHtml(father) + '</div>') : '') + '</td>' +
        '<td style="text-align:center;direction:ltr;font-weight:bold;color:#1e1b4b;mso-number-format:\'\\@\'">' + escHtml(toFa(s.nationalId || '—')) + '<div style="direction:rtl;font-size:9.5px;color:' + (s.is_active ? '#059669' : '#be123c') + ';margin-top:2px">' + (s.is_active ? 'فعال' : 'مسدود') + '</div></td>' +
        '<td>' + (eduLines.length ? eduLines.map(escHtml).join('<br>') : '—') + (birthGpa.length ? ('<div style="font-size:10px;color:#475569;margin-top:2px">' + escHtml(birthGpa.join(' • ')) + '</div>') : '') + '</td>' +
        '<td style="font-size:10px;line-height:1.55">' + (phones.length ? phones.map(escHtml).join('<br>') : '—') + (locNotes.length ? ('<div style="color:#475569;margin-top:2px">' + locNotes.map(escHtml).join(' | ') + '</div>') : '') + '</td>' +
        '<td style="font-size:10px;line-height:1.55">' + escHtml(formatAllowedModulesText(s)) + '</td>' +
        '<td style="font-size:9.3px;line-height:1.55;color:#334155">' + ioLine + '</td>' +
      '</tr>';
    }

    return '<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word" lang="fa" dir="rtl"><head><meta charset="UTF-8"><title>' + escHtml(titleText) + '</title>' +
      '<link href="https://cdn.jsdelivr.net/gh/rastikerdar/vazirmatn@v33.003/Vazirmatn-font-face.css" rel="stylesheet"/>' +
      '<style>' +
        '@page Section1 { size: 29.7cm 21.0cm; mso-page-orientation: landscape; margin: 1.0cm; }' +
        'div.Section1 { page: Section1; }' +
        '@page { size: A4 landscape; margin: 10mm; }' +
        'html, body { color-scheme: light !important; background: #ffffff !important; color: #0f172a !important; }' +
        '* { box-sizing: border-box; -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; }' +
        'body { font-family: "Vazirmatn", "B Nazanin", Tahoma, Arial, sans-serif; direction: rtl; margin: 0; padding: 12px; font-size: 11px; }' +
        '@media screen and (max-width: 640px) { body { padding: 8px; font-size: 10px; } .Section1 { overflow-x: auto; } table { min-width: 720px; } }' +
        '.doc-hdr { border-bottom: 2px solid #1e1b4b; padding-bottom: 7px; margin-bottom: 10px; text-align: center; }' +
        '.doc-hdr h1 { margin: 0 0 3px; font-size: 14.5px; color: #1e1b4b; }' +
        '.doc-meta { font-size: 10px; color: #475569; }' +
        'table { width: 100%; border-collapse: collapse; table-layout: fixed; }' +
        'thead { display: table-header-group; }' +
        'tr { page-break-inside: avoid; break-inside: avoid; }' +
        'th, td { border: 1px solid #cbd5e1; padding: 5px 6px; text-align: right; vertical-align: top; word-wrap: break-word; overflow-wrap: break-word; line-height: 1.5; }' +
        'th { background: #1e1b4b; color: #ffffff; font-weight: bold; font-size: 10px; text-align: center; }' +
      '</style></head><body><div class="Section1">' +
      '<div class="doc-hdr"><h1>' + escHtml(titleText) + ' — ' + escHtml(appName) + '</h1>' +
      '<div class="doc-meta">تعداد کل: ' + toFa(rows.length) + ' نفر • تاریخ تهیه گزارش: ' + escHtml(state.todayIran || '') + '</div></div>' +
      '<table>' +
        '<colgroup><col style="width:4%"><col style="width:13%"><col style="width:11%"><col style="width:16%"><col style="width:20%"><col style="width:14%"><col style="width:22%"></colgroup>' +
        '<thead><tr><th>ردیف</th><th>نام و نام خانوادگی</th><th>کد ملی و وضعیت</th><th>مدرسه / پایه / رشته</th><th>تماس، سکونت و یادداشت</th><th>سامانه‌های مجاز</th><th>اولین و آخرین ورود / خروج</th></tr></thead>' +
        '<tbody>' + trs + '</tbody>' +
      '</table></div></body></html>';
  }

  function buildSingleStudentCardHtml(s) {
    var appName = (state.appearance && state.appearance.app_name) || 'پلتفرم جامع هوشمند';
    var fullName = ((s.firstName || '') + ' ' + (s.lastName || '')).trim() || s.nationalId;
    var rows = [
      ['کد ملی (کد ورود)', toFa(s.nationalId || '—'), 'وضعیت کد ورود', s.is_active ? 'فعال' : 'مسدود'],
      ['نام و نام خانوادگی', fullName, 'نام پدر', s.fatherName || '—'],
      ['تاریخ تولد (شمسی)', toFa(s.birthDate || '—'), 'نام مدرسه', s.schoolName || '—'],
      ['پایه / رشته', ((s.grade || '—') + (s.major ? (' • ' + s.major) : '')), 'معدل / وضعیت', toFa(s.gpa || '—')],
      ['تماس دانش‌آموز', toFa(s.studentMobile || '—'), 'تماس ولی', toFa(s.parentMobile || '—')],
      ['اولین ورود', s.first_login_at || 'هنوز وارد نشده', 'آخرین ورود', s.last_login_at || 'هنوز وارد نشده'],
      ['تعداد ورود / خروج', toFa(s.login_count || 0) + ' ورود / ' + toFa(s.logout_count || 0) + ' خروج', 'آخرین خروج', s.last_logout_at || 'ثبت نشده']
    ];
    var trs = '';
    for (var i = 0; i < rows.length; i++) {
      trs += '<tr><th style="width:20%">' + escHtml(rows[i][0]) + '</th><td style="width:30%">' + escHtml(rows[i][1]) + '</td><th style="width:20%">' + escHtml(rows[i][2]) + '</th><td style="width:30%">' + escHtml(rows[i][3]) + '</td></tr>';
    }
    trs += '<tr><th>محل سکونت / آدرس</th><td colspan="3">' + escHtml(s.address || '—') + '</td></tr>';
    trs += '<tr><th>سامانه‌های مجاز</th><td colspan="3">' + escHtml(formatAllowedModulesText(s)) + '</td></tr>';
    trs += '<tr><th>یادداشت مدیریتی</th><td colspan="3">' + escHtml(s.notes || '—') + '</td></tr>';

    return '<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word" lang="fa" dir="rtl"><head><meta charset="UTF-8"><title>پرونده ' + escHtml(fullName) + '</title>' +
      '<link href="https://cdn.jsdelivr.net/gh/rastikerdar/vazirmatn@v33.003/Vazirmatn-font-face.css" rel="stylesheet"/>' +
      '<style>@page Section1{size:21.0cm 29.7cm;margin:1.5cm}div.Section1{page:Section1}@page{size:A4 portrait;margin:14mm}html,body{color-scheme:light!important;background:#ffffff!important;color:#0f172a!important}*{box-sizing:border-box;-webkit-print-color-adjust:exact!important;print-color-adjust:exact!important}body{font-family:"Vazirmatn","B Nazanin",Tahoma,Arial,sans-serif;direction:rtl;margin:0;padding:14px;font-size:12.5px}.card-frame{max-width:720px;margin:0 auto;border:2px solid #1e1b4b;border-radius:12px;padding:18px;background:#ffffff}.hdr{background:#1e1b4b;color:#ffffff;padding:12px 16px;border-radius:8px;text-align:center;margin-bottom:14px}.hdr h1{margin:0 0 3px;font-size:16px;color:#ffffff}.hdr div{font-size:11.5px;opacity:.92;color:#e2e8f0}table{width:100%;border-collapse:collapse;table-layout:fixed}th,td{border:1px solid #cbd5e1;padding:8px 9px;text-align:right;vertical-align:middle;word-wrap:break-word;line-height:1.7;color:#0f172a}th{background:#f1f5f9;color:#1e293b;font-weight:bold;font-size:11.5px}@media screen and (max-width:560px){body{padding:8px;font-size:11.5px}.card-frame{padding:10px}th,td{padding:6px 5px;font-size:11px}}</style></head><body><div class="Section1"><div class="card-frame">' +
      '<div class="hdr"><h1>پرونده مشخصات دانش‌آموز</h1><div>' + escHtml(appName) + ' • ' + escHtml(state.todayIran || '') + '</div></div>' +
      '<table><tbody>' + trs + '</tbody></table></div></div></body></html>';
  }

  function downloadFile(filename, content, mimeType) {
    var blob = new Blob(['\uFEFF' + content], { type: mimeType });
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  }

  function openInAppPrintPreview(htmlContent, titleText, wordFilename) {
    state.lastPrintHtml = htmlContent;
    state.lastPrintFilename = wordFilename || 'Students_Report.doc';
    $('printModalTitle').textContent = titleText || 'پیش‌نمایش چاپ / پی‌دی‌اف';
    $('printPreviewFrame').srcdoc = htmlContent;
    $('printPreviewModal').classList.remove('hidden');
  }

  // =================================================================
  // PUBLIC PORTAL CONTROLLER
  // =================================================================
  window.Portal = {
    retryBoot: function () { bootstrap(0); },
    dismissAlert: function (elId) { showAlert(elId, ''); },
    toggleTheme: function () { applyTheme(state.theme === 'dark' ? 'light' : 'dark', false); },

    toggleMobileDrawer: function () {
      var sb = $('rightSidebar');
      var bd = $('mobileDrawerBackdrop');
      if (!sb) return;
      if (window.innerWidth > 900) {
        var collapsed = !document.body.classList.contains('desktop-sb-collapsed');
        document.body.classList.toggle('desktop-sb-collapsed', collapsed);
        try { localStorage.setItem('sm_desktop_sb_collapsed', collapsed ? '1' : '0'); } catch (e) {}
        return;
      }
      if (!bd) return;
      var open = !sb.classList.contains('drawer-open');
      sb.classList.toggle('drawer-open', open);
      bd.classList.toggle('open', open);
      if (open) setTimeout(fitMobileDrawerNoScroll, 20);
    },

    closeMobileDrawer: function () {
      if ($('rightSidebar')) $('rightSidebar').classList.remove('drawer-open');
      if ($('mobileDrawerBackdrop')) $('mobileDrawerBackdrop').classList.remove('open');
    },

    toggleCodeVisibility: function () {
      var inp = $('accessCodeInput');
      var btn = $('btnCodeEye');
      if (!inp) return;
      if (inp.type === 'password') { inp.type = 'text'; if (btn) btn.textContent = '🙈'; }
      else { inp.type = 'password'; if (btn) btn.textContent = '👁️'; }
    },

    toggleFieldEye: function (inputId, btnEl) {
      var inp = $(inputId);
      if (!inp) return;
      if (inp.type === 'password') { inp.type = 'text'; if (btnEl) btnEl.textContent = '🙈'; }
      else { inp.type = 'password'; if (btnEl) btnEl.textContent = '👁️'; }
    },

    installPwa: function () {
      if (state.deferredPrompt) {
        state.deferredPrompt.prompt();
        state.deferredPrompt.userChoice.then(function () { state.deferredPrompt = null; });
      } else {
        $('pwaModal').classList.remove('hidden');
      }
    },

    closePwaModal: function () { $('pwaModal').classList.add('hidden'); },

    closePrintModal: function () {
      $('printPreviewModal').classList.add('hidden');
      $('printPreviewFrame').srcdoc = '';
    },

    triggerIframePrint: function () {
      var frame = $('printPreviewFrame');
      if (frame && frame.contentWindow) {
        try {
          frame.contentWindow.focus();
          frame.contentWindow.print();
          return;
        } catch (e) {}
      }
      Portal.openPrintInNewTab();
    },

    openPrintInNewTab: function () {
      if (!state.lastPrintHtml) return;
      var autoBar = '<div class="no-print" style="position:sticky;top:0;z-index:50;background:#1e1b4b;color:#fff;padding:10px 14px;display:flex;justify-content:space-between;align-items:center;gap:8px;font-family:Vazirmatn,Tahoma,sans-serif;direction:rtl;margin-bottom:10px;border-radius:10px">' +
        '<span style="font-size:12.5px;font-weight:800">صفحه آماده چاپ و ذخیره PDF</span>' +
        '<button onclick="window.print()" style="border:none;border-radius:8px;padding:7px 14px;background:#10b981;color:#fff;font-family:inherit;font-weight:800;font-size:12.5px;cursor:pointer">🖨️ چاپ / ذخیره PDF</button>' +
      '</div><style>@media print{.no-print{display:none!important}}</style>';
      var printable = state.lastPrintHtml.replace('<body>', '<body>' + autoBar);
      try {
        var blob = new Blob([printable], { type: 'text/html;charset=utf-8' });
        var url = URL.createObjectURL(blob);
        var w = window.open(url, '_blank');
        if (w) {
          setTimeout(function () { try { URL.revokeObjectURL(url); } catch (e) {} }, 60000);
          return;
        }
      } catch (e) {}
      var win = window.open('', '_blank');
      if (win) {
        win.document.open(); win.document.write(printable); win.document.close();
        win.focus();
      } else {
        alert('لطفاً اجازه باز شدن پنجره جدید (Pop-up) را بدهید یا از دکمه «📘 ورد» استفاده کنید.');
      }
    },

    downloadCurrentPrintAsWord: function () {
      if (!state.lastPrintHtml) return;
      downloadFile(state.lastPrintFilename || 'Report.doc', state.lastPrintHtml, 'application/msword;charset=utf-8');
    },

    handleCodeLogin: function (ev) {
      ev.preventDefault();
      var codeVal = toEn(($('accessCodeInput').value || '').trim());
      if (!codeVal) { showAlert('authAlert', 'لطفاً کد ورود خود را وارد کنید.', 'warn'); return; }
      var btn = $('btnCodeSubmit');
      if (btn) btn.disabled = true;
      showAlert('authAlert', 'در حال بررسی کد ورود...', 'info');

      vaultCall('login_code', { code: codeVal }).then(function (res) {
        if (btn) btn.disabled = false;
        if (!res || !res.ok) { showAlert('authAlert', (res && res.error) || 'کد ورود نامعتبر است.', 'err'); return; }
        if (res.requires_2fa && res.challenge_token) {
          state.pending2faChallenge = res.challenge_token;
          showAlert('authAlert', '');
          $('formCodeLogin').classList.add('hidden');
          $('formAdmin2fa').classList.remove('hidden');
          $('admin2faInput').value = '';
          setTimeout(function () { $('admin2faInput').focus(); }, 60);
          return;
        }
        saveStoredSession(res.session_token || '');
        showAlert('authAlert', '');
        bootstrap(0);
      }).catch(function () {
        if (btn) btn.disabled = false;
        showAlert('authAlert', 'خطا در برقراری ارتباط با سرور.', 'err');
      });
    },

    handleAdmin2fa: function (ev) {
      ev.preventDefault();
      var secCode = ($('admin2faInput').value || '').trim();
      if (!secCode || !state.pending2faChallenge) return;
      var btn = $('btn2faSubmit');
      if (btn) btn.disabled = true;
      showAlert('authAlert', 'در حال تأیید مرحله دوم...', 'info');
      vaultCall('login_admin_2fa', { challenge_token: state.pending2faChallenge, second_code: secCode }).then(function (res) {
        if (btn) btn.disabled = false;
        if (!res || !res.ok) { showAlert('authAlert', (res && res.error) || 'رمز دوم نادرست است.', 'err'); return; }
        state.pending2faChallenge = '';
        saveStoredSession(res.session_token || '');
        showAlert('authAlert', '');
        bootstrap(0);
      }).catch(function () {
        if (btn) btn.disabled = false;
        showAlert('authAlert', 'خطا در ارتباط با سرور.', 'err');
      });
    },

    cancelAdmin2fa: function () {
      state.pending2faChallenge = '';
      $('formAdmin2fa').classList.add('hidden');
      $('formCodeLogin').classList.remove('hidden');
      showAlert('authAlert', '');
      $('accessCodeInput').value = '';
      $('accessCodeInput').focus();
    },

    resetIdleTimer: function () {
      markUserActivity();
    },

    logout: function (reason, noticeMsg) {
      Portal.closeMobileDrawer();
      stopIdleMonitor();
      if (window.SMShield) window.SMShield.deactivate();
      var tok = state.sessionToken;
      if (tok) {
        vaultCall('logout', { reason: reason || 'manual' }, { keepalive: true }).catch(function () {});
      }
      saveStoredSession('');
      state.user = null;
      state.pending2faChallenge = '';
      state.adminStudents = [];
      state.adminStudentsLoaded = false;
      state.adminOverviewLoaded = false;
      $('moduleIframe').removeAttribute('srcdoc');
      $('moduleIframe').src = 'about:blank';
      $('viewShell').classList.add('hidden');
      $('viewAuth').classList.remove('hidden');
      if ($('formAdmin2fa')) $('formAdmin2fa').classList.add('hidden');
      if ($('formCodeLogin')) $('formCodeLogin').classList.remove('hidden');
      if (noticeMsg) showAlert('authAlert', noticeMsg, 'warn');
      else showAlert('authAlert', '');
      var inp = $('accessCodeInput');
      if (inp) { inp.value = ''; setTimeout(function () { inp.focus(); }, 60); }
    },

    showStudentHome: function () {
      hideAllSections();
      state.activeSection = 'stu_home';
      $('secStuHome').classList.remove('hidden');
      renderStudentModulesGrid();
      renderNav();
    },

    goHome: function () {
      if (state.user && state.user.role === 'admin') Portal.showAdminTab('dashboard');
      else Portal.showStudentHome();
    },

    openModule: function (moduleKey, asAdmin) {
      Portal.closeMobileDrawer();
      var mod = findModule(moduleKey);
      hideAllSections();
      state.activeSection = asAdmin ? ('adm_mod_' + moduleKey) : ('mod_' + moduleKey);
      state.currentModule = moduleKey;
      state.currentAsAdmin = !!asAdmin;

      $('mainViewport').classList.add('iframe-mode');
      $('secModuleHost').classList.remove('hidden');

      var mName = mod ? shortModuleTitle(mod.title, false) : moduleKey;
      var mGfx = mod ? renderModuleMiniHtml(mod) : '📦';
      $('iframeTitle').innerHTML = '<span style="display:inline-flex;align-items:center;gap:6px">' + mGfx + '<span>' + escHtml(asAdmin ? ('مدیریت: ' + mName) : mName) + '</span></span>';
      $('iframeSyncBadge').className = 'pill pill-indigo hide-xs';
      $('iframeSyncBadge').textContent = '⏳ بارگذاری...';
      renderNav();

      var frameEl = $('moduleIframe');
      if (frameEl) {
        if (!asAdmin && state.securityPolicy && state.securityPolicy.iframe_sandbox_strict) {
          frameEl.setAttribute('sandbox', 'allow-scripts allow-forms allow-same-origin allow-downloads allow-modals allow-popups');
        } else {
          frameEl.removeAttribute('sandbox');
        }
      }
      state.currentBridgeNonce = generateNonce();
      var baseHref = window.location.href.replace(/[^\/]*(\?.*)?$/, '');
      vaultCall('module_open', {
        module_key: moduleKey,
        as_admin: !!asAdmin,
        theme: state.theme,
        bridge_nonce: state.currentBridgeNonce,
        portal_base_url: baseHref
      }).then(function (res) {
        if (!res || !res.ok) {
          $('iframeSyncBadge').className = 'pill pill-rose hide-xs';
          $('iframeSyncBadge').textContent = '⚠️ خطا';
          var isDk = (state.theme === 'dark');
          $('moduleIframe').srcdoc = '<!DOCTYPE html><html lang="fa" dir="rtl"><body style="margin:0;padding:28px;font-family:Vazirmatn,Tahoma,sans-serif;text-align:center;background:' + (isDk ? '#070c1b' : '#f8fafc') + ';color:' + (isDk ? '#fda4af' : '#991b1b') + '"><div style="max-width:420px;margin:20px auto;padding:18px;border-radius:14px;border:1px solid ' + (isDk ? 'rgba(251,113,133,0.4)' : '#fecdd3') + ';background:' + (isDk ? '#0f172a' : '#fff1f2') + '">' + escHtml((res && res.error) || 'خطای دسترسی') + '</div></body></html>';
          return;
        }
        $('moduleIframe').srcdoc = res.html;
      }).catch(function () {
        $('iframeSyncBadge').className = 'pill pill-rose hide-xs';
        $('iframeSyncBadge').textContent = '⚠️ خطای شبکه';
      });
    },

    reloadCurrentModule: function () {
      if (state.currentModule) Portal.openModule(state.currentModule, state.currentAsAdmin);
    },

    forceModuleSync: function () {
      var frame = $('moduleIframe');
      if (frame && frame.contentWindow) {
        frame.contentWindow.postMessage({ source: 'SM_PORTAL', nonce: state.currentBridgeNonce, type: 'force_sync' }, '*');
      }
    },

    // =================================================================
    // ADMIN TABS (INSTANT SWITCHING WITH BACKGROUND REFRESH!)
    // =================================================================
    showAdminTab: function (tab) {
      Portal.closeMobileDrawer();
      hideAllSections();
      state.activeSection = 'adm_' + tab;
      renderNav();
      if (tab === 'dashboard') {
        $('secAdmDashboard').classList.remove('hidden');
        Portal.loadAdminOverview();
      } else if (tab === 'students') {
        $('secAdmStudents').classList.remove('hidden');
        syncDynamicModuleSelectors();
        if (state.adminStudentsLoaded) Portal.renderAdminStudents(); // Instant 0ms render!
        Portal.loadAdminStudents(false); // Fresh sync in background
      } else if (tab === 'appearance') {
        $('secAdmAppearance').classList.remove('hidden');
        populateAppearanceForm();
      } else if (tab === 'modules') {
        $('secAdmModules').classList.remove('hidden');
        Portal.loadAdminModules();
      } else if (tab === 'hubupdate') {
        $('secAdmHubUpdate').classList.remove('hidden');
        syncAutoSaveUi();
        if (!state.adminOverviewLoaded) Portal.loadAdminOverview();
      } else if (tab === 'security') {
        $('secAdmSecurity').classList.remove('hidden');
        Portal.populateSecurityForm();
        Portal.loadSecurityAlerts();
      } else if (tab === 'settings') {
        $('secAdmSettings').classList.remove('hidden');
        Portal.loadAdminAudit();
      }
    },

    // =================================================================
    // CLOUD SPACE & AUTO-SAVE CONTROLS
    // =================================================================
    toggleAutoSave: function (nextEnabled) {
      var prev = state.autoSaveEnabled;
      // Optimistic UI update (0ms lag!)
      state.autoSaveEnabled = !!nextEnabled;
      syncAutoSaveUi();

      vaultCall('admin_toggle_autosave', { auto_save_enabled: state.autoSaveEnabled }).then(function (res) {
        if (!res || !res.ok) {
          state.autoSaveEnabled = prev;
          syncAutoSaveUi();
          showAlert('admDashAlert', (res && res.error) || 'خطا در تغییر حالت ذخیره', 'err');
          return;
        }
        showAlert('admDashAlert', res.message, 'ok');
        showAlert('hubUpdAlert', res.message, 'ok');
      }).catch(function () {
        state.autoSaveEnabled = prev;
        syncAutoSaveUi();
      });
    },

    refreshCloudStatus: function () {
      showAlert('admDashAlert', 'در حال همگام‌سازی با فضای ابری...', 'info');
      Portal.loadAdminOverview(function () {
        showAlert('admDashAlert', '✓ همگام‌سازی فضای ابری انجام شد (پینگ: ' + toFa(state.lastLatencyMs) + ' میلی‌ثانیه).', 'ok');
      });
    },

    // =================================================================
    // APPEARANCE STUDIO (SUPPORTS AUTO-SAVE WHEN ENABLED!)
    // =================================================================
    applyPreset: function (presetId) {
      for (var i = 0; i < THEME_PRESETS.length; i++) {
        var p = THEME_PRESETS[i];
        if (p.id === presetId) {
          state.appearance.preset_id = p.id;
          $('ap_accent').value = p.accent;
          $('ap_accent_2').value = p.accent_2;
          $('ap_header_start').value = p.header_start;
          $('ap_header_end').value = p.header_end;
          $('ap_hero_start').value = p.hero_start;
          $('ap_hero_end').value = p.hero_end;
          renderPresetsGrid(p.id);
          Portal.previewAppearance();
          break;
        }
      }
    },

    handleLogoUpload: function (ev) {
      var file = ev.target.files && ev.target.files[0];
      if (!file) return;
      var reader = new FileReader();
      reader.onload = function (e) {
        var img = new Image();
        img.onload = function () {
          var maxDim = 180;
          var ratio = Math.min(maxDim / img.width, maxDim / img.height, 1);
          var w = Math.round(img.width * ratio), h = Math.round(img.height * ratio);
          var canvas = document.createElement('canvas');
          canvas.width = w; canvas.height = h;
          var c2d = canvas.getContext('2d');
          c2d.clearRect(0, 0, w, h);
          c2d.drawImage(img, 0, 0, w, h);
          var dataUrl = canvas.toDataURL('image/png');
          if (dataUrl.length > 150000) dataUrl = canvas.toDataURL('image/jpeg', 0.82);
          state.draftLogoDataUrl = dataUrl;
          $('apLogoPreview').src = dataUrl;
          Portal.previewAppearance();
        };
        img.src = e.target.result;
      };
      reader.readAsDataURL(file);
    },

    clearCustomLogo: function () {
      state.draftLogoDataUrl = '';
      $('apLogoPreview').src = 'assets/icon.svg';
      if ($('apLogoInput')) $('apLogoInput').value = '';
      Portal.previewAppearance();
    },

    previewAppearance: function (applyDefaultModeNow) {
      updateRangeReadouts();
      var draft = collectAppearanceForm();
      applyAppearance(draft, true);
      renderNav();
      if (applyDefaultModeNow) applyTheme(resolveDefaultThemeMode(draft.default_mode), true);

      // If Auto-Save is ON, debounce-save automatically to cloud after 1.1s!
      if (state.autoSaveEnabled) {
        if (state.apAutoSaveTimer) clearTimeout(state.apAutoSaveTimer);
        state.apAutoSaveTimer = setTimeout(function () {
          Portal.saveAppearance(true);
        }, 1100);
      }
    },

    saveAppearance: function (isAuto) {
      if (state.apAutoSaveTimer) { clearTimeout(state.apAutoSaveTimer); state.apAutoSaveTimer = null; }
      var payload = collectAppearanceForm();
      if (!isAuto) showAlert('apAlert', 'در حال ذخیره پوسته در فضای ابری...', 'info');
      vaultCall('admin_appearance_save', { appearance: payload }).then(function (res) {
        if (!res || !res.ok) { showAlert('apAlert', (res && res.error) || 'خطا در ذخیره پوسته', 'err'); return; }
        applyAppearance(res.hub_appearance || payload, true);
        renderNav();
        showAlert('apAlert', isAuto ? '✓ پوسته به‌صورت خودکار در فضای ابری ذخیره شد.' : ('✓ ' + res.message), 'ok');
      }).catch(function () {
        if (!isAuto) showAlert('apAlert', 'خطا در ارتباط با سرور.', 'err');
      });
    },

    resetAppearance: function () {
      if (!confirm('تنظیمات پوسته، فونت، رنگ‌ها و نوشته‌ها به حالت پیش‌فرض برگردد؟')) return;
      showAlert('apAlert', 'در حال بازگردانی...', 'info');
      vaultCall('admin_appearance_reset', {}).then(function (res) {
        if (!res || !res.ok) { showAlert('apAlert', (res && res.error) || 'خطا در بازگردانی', 'err'); return; }
        applyAppearance(DEFAULT_APPEARANCE, true);
        populateAppearanceForm();
        applyTheme('light', false);
        renderNav();
        showAlert('apAlert', res.message, 'ok');
      });
    },

    // =================================================================
    // ULTRA-SECURITY SHIELD CONTROL CENTER (ADMIN TAB)
    // =================================================================
    populateSecurityForm: function () {
      var sp = extendObj(DEFAULT_SECURITY_POLICY, state.securityPolicy || {});
      $('sec_single_stu').checked = !!sp.single_session_student;
      $('sec_single_adm').checked = !!sp.single_session_admin;
      $('sec_admin_2fa').checked = !!sp.admin_2fa_enabled;
      $('sec_ua_bind').checked = !!sp.ua_binding_enabled;
      $('sec_storage_mode').value = sp.session_storage_mode || 'session_only';
      $('sec_idle_min').value = String(sp.idle_timeout_min !== undefined ? sp.idle_timeout_min : 25);
      $('sec_max_attempts').value = String(sp.max_login_attempts || 5);
      $('sec_lock_min').value = String(sp.lockout_minutes || 15);
      $('sec_right_click').checked = !!sp.block_right_click;
      $('sec_shortcuts').checked = !!sp.block_shortcuts;
      $('sec_text_select').checked = !!sp.block_text_select;
      $('sec_devtools').checked = !!sp.devtools_guard;
      $('sec_privacy_blur').checked = !!sp.privacy_blur;
      $('sec_sandbox').checked = !!sp.iframe_sandbox_strict;
      Portal.updateSecurityScorePreview();
    },

    collectSecurityForm: function () {
      return {
        single_session_student: $('sec_single_stu').checked,
        single_session_admin: $('sec_single_adm').checked,
        admin_2fa_enabled: $('sec_admin_2fa').checked,
        ua_binding_enabled: $('sec_ua_bind').checked,
        session_storage_mode: $('sec_storage_mode').value,
        idle_timeout_min: Number($('sec_idle_min').value || 0),
        max_login_attempts: Number($('sec_max_attempts').value || 5),
        lockout_minutes: Number($('sec_lock_min').value || 15),
        block_right_click: $('sec_right_click').checked,
        block_shortcuts: $('sec_shortcuts').checked,
        block_text_select: $('sec_text_select').checked,
        devtools_guard: $('sec_devtools').checked,
        privacy_blur: $('sec_privacy_blur').checked,
        iframe_sandbox_strict: $('sec_sandbox').checked
      };
    },

    updateSecurityScorePreview: function () {
      var s = Portal.collectSecurityForm();
      var score = 35; // Base AES-256-GCM + Zero-Public RLS
      if (s.single_session_student) score += 10;
      if (s.ua_binding_enabled) score += 8;
      if (s.admin_2fa_enabled) score += 10;
      if (s.session_storage_mode === 'session_only') score += 7;
      if (s.idle_timeout_min > 0 && s.idle_timeout_min <= 45) score += 5;
      if (s.max_login_attempts <= 6) score += 5;
      if (s.block_right_click) score += 4;
      if (s.block_shortcuts) score += 4;
      if (s.block_text_select) score += 3;
      if (s.devtools_guard) score += 3;
      if (s.privacy_blur) score += 2;
      if (s.iframe_sandbox_strict) score += 4;
      if (score > 100) score = 100;
      var level = score >= 90 ? 'فوق‌امنیتی' : (score >= 75 ? 'بسیار بالا' : 'متوسط');
      if ($('secScoreBadge')) $('secScoreBadge').textContent = 'امتیاز امنیتی: ' + toFa(score) + '٪ (' + level + ')';
    },

    saveSecurityPolicy: function () {
      var payload = Portal.collectSecurityForm();
      showAlert('secShieldAlert', 'در حال ذخیره و فعال‌سازی سپر امنیتی...', 'info');
      vaultCall('admin_security_save', { security: payload }).then(function (res) {
        if (!res || !res.ok) { showAlert('secShieldAlert', (res && res.error) || 'خطا در ذخیره', 'err'); return; }
        state.securityPolicy = extendObj(DEFAULT_SECURITY_POLICY, res.hub_security || payload);
        if (state.securityPolicy.session_storage_mode === 'session_only') {
          try { localStorage.removeItem(SESSION_KEY); } catch (e) {}
        }
        startIdleMonitor();
        Portal.updateSecurityScorePreview();
        showAlert('secShieldAlert', res.message, 'ok');
      }).catch(function () {
        showAlert('secShieldAlert', 'خطا در ارتباط با سرور.', 'err');
      });
    },

    revokeAllStudentSessions: function () {
      if (!confirm('آیا از قطع فوری نشست فعال تمام دانش‌آموزان روی همه گوشی‌ها و کامپیوترها مطمئن هستید؟')) return;
      showAlert('secShieldAlert', 'در حال ابطال نشست همه دانش‌آموزان...', 'info');
      vaultCall('admin_revoke_all_sessions', {}).then(function (res) {
        if (!res || !res.ok) { showAlert('secShieldAlert', (res && res.error) || 'خطا در ابطال نشست‌ها', 'err'); return; }
        if (res.hub_security) state.securityPolicy = extendObj(DEFAULT_SECURITY_POLICY, res.hub_security);
        showAlert('secShieldAlert', res.message, 'ok');
      });
    },

    loadSecurityAlerts: function () {
      vaultCall('admin_audit_logs', {}).then(function (res) {
        if (!res || !res.ok) return;
        var all = res.logs || [];
        var alerts = all.filter(function (l) {
          var a = String(l.action || '');
          return a.indexOf('security_') === 0 || a.indexOf('failed') !== -1 || a.indexOf('kicked') !== -1 || a.indexOf('revoked') !== -1;
        });
        var box = $('secAlertsList');
        if (!box) return;
        if (!alerts.length) {
          box.innerHTML = '<div style="color:var(--emerald);font-weight:700;padding:8px 0">✓ هیچ هشدار امنیتی مشکوکی ثبت نشده است.</div>';
          return;
        }
        var labels = {
          security_devtools_detected: '⚠️ باز شدن ابزار توسعه‌دهنده (DevTools)',
          security_printscreen_attempt: '📸 تلاش برای اسکرین‌شات (PrintScreen)',
          security_shortcut_blocked: '⌨️ تلاش برای میانبر غیرمجاز (F12 / View Source)',
          security_right_click_blocked: '🖱️ تلاش برای کلیک راست',
          security_rate_lockout: '🚫 قفل موقت به دلیل تلاش ناموفق مکرر',
          security_ua_mismatch: '🕵️ عدم تطابق مرورگر توکن (نشست رد شد)',
          student_concurrent_login_kicked: '📱 ورود هم‌زمان از دستگاه دوم (نشست قبلی بسته شد)',
          code_login_failed: '❌ کد ورود اشتباه',
          admin_2fa_failed: '❌ رمز دوم نامعتبر مدیریت'
        };
        var html = '';
        var maxShow = Math.min(25, alerts.length);
        for (var i = 0; i < maxShow; i++) {
          var l = alerts[i];
          var lbl = labels[l.action] || l.action;
          html += '<div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:6px;padding:7px 0;border-bottom:1px solid var(--border)">' +
            '<div><b>' + escHtml(lbl) + '</b> <span style="font-size:0.86em;color:var(--muted)">(' + escHtml(JSON.stringify(l.details || {})) + ')</span></div>' +
            '<div style="font-size:0.84em;color:var(--muted)">' + escHtml(l.created_at) + ' • <code dir="ltr">' + escHtml(l.ip) + '</code></div>' +
          '</div>';
        }
        box.innerHTML = html;
      });
    },

    adminStudentRevokeSession: function (uid) {
      vaultCall('admin_student_action', { sub_action: 'revoke_session', user_id: uid }).then(function (res) {
        showAlert('admStuAlert', res && res.ok ? ('✓ ' + res.message) : ((res && res.error) || 'خطا'), res && res.ok ? 'ok' : 'err');
      });
    },

    // =================================================================
    // ADMIN OVERVIEW
    // =================================================================
    loadAdminOverview: function (onDone) {
      vaultCall('admin_overview', {}).then(function (res) {
        if (!res || !res.ok) return;
        state.adminOverviewLoaded = true;
        state.modules = Array.isArray(res.modules) ? res.modules : [];
        state.hubPatch = res.hub_patch || {};
        state.hubApiVersion = res.hub_api_version || '—';
        state.hubSchemaVersion = res.hub_schema_version || '—';
        state.autoSaveEnabled = !(res.portal_config && res.portal_config.auto_save_enabled === false);
        if (res.today_iran) state.todayIran = res.today_iran;
        if (res.hub_appearance && typeof res.hub_appearance === 'object' && Object.keys(res.hub_appearance).length) {
          applyAppearance(res.hub_appearance, true);
        }
        syncAutoSaveUi();
        syncDynamicModuleSelectors();
        renderNav();

        $('kpiStuTotal').textContent = toFa(res.kpis.total_students) + ' نفر';
        $('kpiStuActive').textContent = toFa(res.kpis.active_students) + ' کد';
        $('kpiModTotal').textContent = toFa(res.kpis.total_modules) + ' سامانه';
        $('kpiIoTotal').textContent = toFa(res.kpis.total_student_logins || 0) + ' ورود / ' + toFa(res.kpis.total_student_logouts || 0) + ' خروج';

        if (res.cloud_space) renderCloudSpaceMetrics(res.cloud_space);

        var counts = res.module_counts || {};
        var launchHtml = '';
        for (var i = 0; i < state.modules.length; i++) {
          var m = state.modules[i];
          var th = escHtml(m.color_theme || 'indigo');
          var cnt = counts[m.module_key] || 0;
          launchHtml += '<div class="mod-card mod-strip-' + th + '">' +
            '<div class="mod-card-top">' +
              '<div class="mod-icon-box' + (isValidLogoDataUrl(m.logo_data_url) ? ' has-logo' : '') + ' theme-' + th + '">' + renderModuleGraphicHtml(m) + '</div>' +
              '<div style="min-width:0;flex:1">' +
                '<div class="mod-title">' + escHtml(m.title) + '</div>' +
                '<div class="mod-desc">نسخه <b>' + escHtml(m.version) + '</b> • ' + toFa(cnt) + ' پرونده</div>' +
              '</div>' +
            '</div>' +
            '<div class="mod-footer">' +
              (m.enabled ? '<span class="pill pill-green">فعال</span>' : '<span class="pill pill-rose">مخفی</span>') +
              (m.has_admin_view ? '<button type="button" class="btn ' + colorBtnClass(m.color_theme) + ' btn-sm" onclick="Portal.openModule(\'' + escHtml(m.module_key) + '\', true)">پنل مدیریت ←</button>' : '<span style="font-size:0.84em;color:var(--muted)">فقط دانش‌آموز</span>') +
            '</div>' +
          '</div>';
        }
        $('admModulesLaunchGrid').innerHTML = launchHtml || '<div style="color:var(--muted)">هنوز سامانه‌ای متصل نشده است.</div>';

        if (res.hub_security && typeof res.hub_security === 'object') {
          state.securityPolicy = extendObj(DEFAULT_SECURITY_POLICY, res.hub_security);
        }
        var sec = res.security || {};
        var alCnt = Number((res.kpis && res.kpis.security_alerts) || 0);
        $('admSecuritySummary').innerHTML =
          '<div>• رمزنگاری: <span class="pill pill-green">AES-256-GCM فعال</span></div>' +
          '<div>• سپر ضدکپی دانش‌آموز: ' + (state.securityPolicy.block_right_click ? '<span class="pill pill-green">فعال ✓</span>' : '<span class="pill pill-amber">سفارشی</span>') + '</div>' +
          '<div>• قفل تک‌دستگاهی: ' + (state.securityPolicy.single_session_student ? '<span class="pill pill-green">فعال ✓</span>' : '<span class="pill pill-amber">غیرفعال</span>') + '</div>' +
          '<div>• قفل دامنه: ' + (sec.domain_lock ? '<span class="pill pill-green">فعال</span>' : '<span class="pill pill-amber">تنظیم در Secrets</span>') + ' • هشدارها: <b>' + toFa(alCnt) + '</b></div>';

        var scHtml = '';
        (res.by_school || []).forEach(function (r) {
          scHtml += '<div style="display:flex;justify-content:space-between;gap:8px;padding:4px 0;border-bottom:1px solid var(--border)"><span>🏫 ' + escHtml(r.label) + '</span><b>' + toFa(r.cnt) + ' نفر</b></div>';
        });
        if ($('admSchoolDist')) $('admSchoolDist').innerHTML = scHtml || '<span style="color:var(--muted)">هنوز دانش‌آموزی ثبت نشده است.</span>';

        var gHtml = '';
        (res.by_grade || []).forEach(function (r) {
          gHtml += '<div style="display:flex;justify-content:space-between;padding:4px 0;border-bottom:1px solid var(--border)"><span>' + escHtml(r.label) + '</span><b>' + toFa(r.cnt) + ' نفر</b></div>';
        });
        $('admGradeDist').innerHTML = gHtml || '<span style="color:var(--muted)">هنوز دانش‌آموزی ثبت نشده است.</span>';

        var mHtml = '';
        (res.by_major || []).forEach(function (r) {
          mHtml += '<div style="display:flex;justify-content:space-between;padding:4px 0;border-bottom:1px solid var(--border)"><span>' + escHtml(r.label) + '</span><b>' + toFa(r.cnt) + ' نفر</b></div>';
        });
        $('admMajorDist').innerHTML = mHtml || '<span style="color:var(--muted)">هنوز دانش‌آموزی ثبت نشده است.</span>';

        $('hubVerFront').textContent = 'v' + HUB_FRONTEND_VERSION;
        $('hubVerApi').textContent = 'v' + state.hubApiVersion;
        $('hubVerPatch').textContent = state.hubPatch.patch_version || '—';

        $('hpAnnText').value = state.hubPatch.announcement_text || '';
        $('hpAnnType').value = state.hubPatch.announcement_type || 'info';
        $('hpVer').value = state.hubPatch.patch_version || '';
        $('hpCss').value = state.hubPatch.custom_css || '';
        $('hpMaint').checked = !!state.hubPatch.maintenance_mode;

        if (typeof onDone === 'function') onDone();
      });
    },

    // =================================================================
    // ADMIN: STUDENTS CRUD, BULK MODULE TOGGLE, DEMO SEED & DELETE ALL
    // =================================================================
    loadAdminStudents: function (silent) {
      vaultCall('admin_students', {}).then(function (res) {
        if (!res || !res.ok) return;
        state.modules = Array.isArray(res.modules) ? res.modules : state.modules;
        state.adminStudents = res.students || [];
        state.adminStudentsLoaded = true;
        syncDynamicModuleSelectors();
        syncDynamicSchoolOptions();
        if (!silent || state.activeSection === 'adm_students') {
          Portal.renderAdminStudents();
        }
      });
    },

    onStudentFilterChange: function () {
      state.stuPage = 1;
      Portal.renderAdminStudents();
    },

    setStudentPage: function (p) {
      state.stuPage = Math.max(1, Number(p || 1));
      Portal.renderAdminStudents();
      if ($('mainViewport')) $('mainViewport').scrollTop = 0;
    },

    setStudentPageSize: function (sz) {
      state.stuPageSize = Number(sz || 20);
      state.stuPage = 1;
      Portal.renderAdminStudents();
    },

    renderAdminStudents: function () {
      var rows = getFilteredStudents();
      var totalFiltered = rows.length;
      var pageSize = Number(state.stuPageSize || 20);
      var totalPages = pageSize > 0 ? Math.max(1, Math.ceil(totalFiltered / pageSize)) : 1;
      if (state.stuPage > totalPages) state.stuPage = totalPages;
      if (state.stuPage < 1) state.stuPage = 1;

      var startIdx = pageSize > 0 ? (state.stuPage - 1) * pageSize : 0;
      var endIdx = pageSize > 0 ? Math.min(totalFiltered, startIdx + pageSize) : totalFiltered;
      var pageRows = rows.slice(startIdx, endIdx);

      if ($('admStuCountInfo')) {
        if (totalFiltered === 0) {
          $('admStuCountInfo').textContent = '۰ از ' + toFa(state.adminStudents.length) + ' دانش‌آموز';
        } else if (totalPages > 1) {
          $('admStuCountInfo').textContent = 'نمایش ' + toFa(startIdx + 1) + ' تا ' + toFa(endIdx) + ' از ' + toFa(totalFiltered) + ' دانش‌آموز (خروجی و دسترسی گروهی روی کل ' + toFa(totalFiltered) + ' نفر اعمال می‌شود)';
        } else {
          $('admStuCountInfo').textContent = 'نمایش ' + toFa(totalFiltered) + ' از ' + toFa(state.adminStudents.length) + ' دانش‌آموز';
        }
      }

      var tbody = $('admStudentsTbody');
      var mobBox = $('admStudentsMobCards');
      var pagerEl = $('admStudentsPager');

      if (!totalFiltered) {
        tbody.innerHTML = '<tr><td colspan="7" style="text-align:center;color:var(--muted);padding:22px">دانش‌آموزی یافت نشد.</td></tr>';
        mobBox.innerHTML = '<div style="text-align:center;color:var(--muted);padding:18px;font-size:0.9em">دانش‌آموزی یافت نشد. از دکمه‌های بالا دانش‌آموز جدید یا آزمایشی اضافه کنید.</div>';
        if (pagerEl) pagerEl.classList.add('hidden');
        return;
      }

      var isMobileLayout = window.innerWidth <= 900;
      var tbHtml = '';
      var mbHtml = '';

      for (var i = 0; i < pageRows.length; i++) {
        var s = pageRows[i];
        var fullName = ((s.firstName || '') + ' ' + (s.lastName || '')).trim() || 'بدون نام';
        var fatherTxt = s.fatherName ? ('فرزند ' + s.fatherName) : '';
        var birthTxt = s.birthDate ? (' • ' + toFa(s.birthDate)) : '';

        var modChips = '';
        var allowed = s.allowed_modules || {};
        for (var m = 0; m < state.modules.length; m++) {
          var mod = state.modules[m];
          var isOn = allowed[mod.module_key] !== false;
          modChips += '<button type="button" class="mini-toggle ' + (isOn ? 'on' : 'off') + '" ' +
            'onclick="Portal.toggleStudentModule(' + s.id + ', \'' + escHtml(mod.module_key) + '\', ' + (!isOn) + ')">' +
            (isOn ? '✓ ' : '✕ ') + escHtml(shortModuleTitle(mod.title, false)) +
          '</button>';
        }

        if (!isMobileLayout) {
          var ioHtml = '<div class="io-stat-line">' +
            '<span class="io-badge-in" title="تعداد ورود">ورود: ' + toFa(s.login_count || 0) + '</span>' +
            '<span class="io-badge-out" title="تعداد خروج">خروج: ' + toFa(s.logout_count || 0) + '</span>' +
          '</div>' +
          '<div style="font-size:0.74em;color:var(--muted);margin-top:2px;line-height:1.55">' +
            'اولین ورود: ' + escHtml(s.first_login_at || '—') +
            '<br>آخرین ورود: ' + escHtml(s.last_login_at || '—') +
            '<br>آخرین خروج: ' + escHtml(s.last_logout_at || '—') +
          '</div>';

          tbHtml += '<tr>' +
            '<td><b>' + escHtml(fullName) + '</b><div style="font-size:0.84em;color:var(--muted)">' + escHtml(fatherTxt + birthTxt || '—') + '</div></td>' +
            '<td><code dir="ltr">' + escHtml(toFa(s.nationalId)) + '</code>' + ioHtml + '</td>' +
            '<td>' + (s.schoolName ? ('<div class="school-chip">🏫 ' + escHtml(s.schoolName) + '</div>') : '') + '<div style="margin-top:2px">' + escHtml(s.grade || '—') + '</div><div style="font-size:0.84em;color:var(--muted)">' + escHtml(s.major || '—') + '</div></td>' +
            '<td style="font-size:0.86em"><div>📱 ' + escHtml(toFa(s.studentMobile || '—')) + (s.parentMobile ? (' | ولی: ' + escHtml(toFa(s.parentMobile))) : '') + '</div><div style="color:var(--muted)">📍 ' + escHtml(s.address || '—') + '</div></td>' +
            '<td>' + (modChips || '—') + '</td>' +
            '<td>' + (s.is_active ? '<span class="pill pill-green">فعال</span>' : '<span class="pill pill-rose">مسدود</span>') + '</td>' +
            '<td style="white-space:nowrap">' +
              '<button type="button" class="btn btn-primary btn-sm" onclick="Portal.openStudentModal(' + s.id + ')" title="ویرایش">✏️</button> ' +
              '<button type="button" class="btn btn-word btn-sm" onclick="Portal.exportSingleStudent(' + s.id + ', \'word\')" title="ورد">📘</button> ' +
              '<button type="button" class="btn btn-pdf btn-sm" onclick="Portal.exportSingleStudent(' + s.id + ', \'pdf\')" title="پی‌دی‌اف">📕</button> ' +
              '<button type="button" class="btn btn-soft btn-sm" onclick="Portal.adminStudentRevokeSession(' + s.id + ')" title="قطع فوری نشست فعال">⚡</button> ' +
              '<button type="button" class="btn btn-amber btn-sm" onclick="Portal.adminStudentToggle(' + s.id + ')">' + (s.is_active ? 'قفل' : 'باز') + '</button> ' +
              '<button type="button" class="btn btn-rose btn-sm" onclick="Portal.adminStudentDelete(' + s.id + ')">حذف</button>' +
            '</td></tr>';
        } else {
          mbHtml += '<div class="stu-mob-card">' +
            '<div class="smc-top">' +
              '<div style="min-width:0"><b style="font-size:1.05em">' + escHtml(fullName) + '</b>' + (fatherTxt ? (' <span style="font-size:0.84em;color:var(--muted)">(' + escHtml(fatherTxt) + ')</span>') : '') + '</div>' +
              (s.is_active ? '<span class="pill pill-green">فعال</span>' : '<span class="pill pill-rose">مسدود</span>') +
            '</div>' +
            '<div class="smc-grid">' +
              '<div class="smc-kv"><span class="smc-k">کد ملی (ورود)</span><span class="smc-v"><code dir="ltr">' + escHtml(toFa(s.nationalId)) + '</code></span></div>' +
              '<div class="smc-kv"><span class="smc-k">نام مدرسه</span><span class="smc-v">' + escHtml(s.schoolName || '—') + '</span></div>' +
              '<div class="smc-kv"><span class="smc-k">پایه / رشته</span><span class="smc-v">' + escHtml((s.grade || '—') + (s.major ? (' • ' + s.major) : '')) + '</span></div>' +
              '<div class="smc-kv"><span class="smc-k">تاریخ تولد</span><span class="smc-v">' + escHtml(toFa(s.birthDate) || '—') + '</span></div>' +
              '<div class="smc-kv"><span class="smc-k">اولین ورود</span><span class="smc-v" style="font-size:0.84em">' + escHtml(s.first_login_at || '—') + '</span></div>' +
              '<div class="smc-kv"><span class="smc-k">آخرین ورود (' + toFa(s.login_count || 0) + ')</span><span class="smc-v" style="font-size:0.84em">' + escHtml(s.last_login_at || '—') + '</span></div>' +
              '<div class="smc-kv"><span class="smc-k">آخرین خروج (' + toFa(s.logout_count || 0) + ')</span><span class="smc-v" style="font-size:0.84em">' + escHtml(s.last_logout_at || '—') + '</span></div>' +
              '<div class="smc-kv"><span class="smc-k">تماس</span><span class="smc-v">' + escHtml(toFa(s.studentMobile || s.parentMobile || '—')) + '</span></div>' +
            '</div>' +
            (s.address ? ('<div style="font-size:0.84em;color:var(--muted)">📍 ' + escHtml(s.address) + '</div>') : '') +
            '<div class="smc-mods">' + (modChips || '<span style="font-size:0.84em;color:var(--muted)">بدون سامانه</span>') + '</div>' +
            '<div class="smc-actions">' +
              '<button type="button" class="btn btn-primary btn-sm" onclick="Portal.openStudentModal(' + s.id + ')">✏️ ویرایش</button>' +
              '<button type="button" class="btn btn-word btn-sm" onclick="Portal.exportSingleStudent(' + s.id + ', \'word\')">📘 ورد</button>' +
              '<button type="button" class="btn btn-pdf btn-sm" onclick="Portal.exportSingleStudent(' + s.id + ', \'pdf\')">📕 چاپ</button>' +
              '<button type="button" class="btn btn-soft btn-sm" onclick="Portal.adminStudentRevokeSession(' + s.id + ')">⚡ نشست</button>' +
              '<button type="button" class="btn btn-amber btn-sm" onclick="Portal.adminStudentToggle(' + s.id + ')">' + (s.is_active ? '🔒 قفل' : '🔓 باز') + '</button>' +
              '<button type="button" class="btn btn-rose btn-sm" onclick="Portal.adminStudentDelete(' + s.id + ')">🗑 حذف</button>' +
            '</div>' +
          '</div>';
        }
      }

      if (!isMobileLayout) { tbody.innerHTML = tbHtml; mobBox.innerHTML = ''; }
      else { mobBox.innerHTML = mbHtml; tbody.innerHTML = ''; }

      // Render Pagination Controls when > 15 students
      if (pagerEl) {
        if (totalFiltered <= 15 && pageSize <= 20) {
          pagerEl.classList.add('hidden');
        } else {
          pagerEl.classList.remove('hidden');
          pagerEl.innerHTML =
            '<div>صفحه ' + toFa(state.stuPage) + ' از ' + toFa(totalPages) + '</div>' +
            '<div class="pager-controls">' +
              '<select class="filter-input pager-size-sel" onchange="Portal.setStudentPageSize(this.value)" title="تعداد در هر صفحه">' +
                '<option value="15"' + (pageSize === 15 ? ' selected' : '') + '>۱۵ نفر</option>' +
                '<option value="20"' + (pageSize === 20 ? ' selected' : '') + '>۲۰ نفر</option>' +
                '<option value="50"' + (pageSize === 50 ? ' selected' : '') + '>۵۰ نفر</option>' +
                '<option value="0"' + (pageSize === 0 ? ' selected' : '') + '>همه</option>' +
              '</select>' +
              '<button type="button" class="btn btn-soft btn-sm" ' + (state.stuPage <= 1 ? 'disabled ' : '') + 'onclick="Portal.setStudentPage(' + (state.stuPage - 1) + ')">قبلی</button>' +
              '<button type="button" class="btn btn-soft btn-sm" ' + (state.stuPage >= totalPages ? 'disabled ' : '') + 'onclick="Portal.setStudentPage(' + (state.stuPage + 1) + ')">بعدی</button>' +
            '</div>';
        }
      }
    },

    // Optimistic 0ms instant toggle!
    toggleStudentModule: function (uid, moduleKey, nextAllowed) {
      var stu = findStudent(uid);
      var prevVal = true;
      if (stu) {
        if (!stu.allowed_modules) stu.allowed_modules = {};
        prevVal = stu.allowed_modules[moduleKey] !== false;
        stu.allowed_modules[moduleKey] = !!nextAllowed;
        Portal.renderAdminStudents(); // Immediate 0ms visual feedback!
      }
      vaultCall('admin_student_toggle_module', { user_id: uid, module_key: moduleKey, allowed: !!nextAllowed }).then(function (res) {
        if (!res || !res.ok) {
          if (stu) { stu.allowed_modules[moduleKey] = prevVal; Portal.renderAdminStudents(); }
          showAlert('admStuAlert', (res && res.error) || 'خطا در تغییر دسترسی', 'err');
        }
      }).catch(function () {
        if (stu) { stu.allowed_modules[moduleKey] = prevVal; Portal.renderAdminStudents(); }
        showAlert('admStuAlert', 'خطا در ارتباط با سرور.', 'err');
      });
    },

    // Bulk Enable / Disable a Selected Dynamic System for All Filtered Students (Optimistic 0ms!)
    bulkSetModuleAccess: function (allowed) {
      var sel = $('admBulkModSelect');
      var mk = sel ? sel.value : '';
      if (!mk) { showAlert('admStuAlert', 'لطفاً ابتدا یک سامانه انتخاب کنید.', 'warn'); return; }
      var rows = getFilteredStudents();
      if (!rows.length) { showAlert('admStuAlert', 'هیچ دانش‌آموزی در فهرست فعلی وجود ندارد.', 'warn'); return; }

      var mod = findModule(mk);
      var modName = mod ? mod.title : mk;
      if (!confirm('سامانه «' + modName + '» برای ' + toFa(rows.length) + ' دانش‌آموز موجود در فهرست ' + (allowed ? 'فعال' : 'غیرفعال') + ' شود؟')) return;

      var ids = [];
      for (var i = 0; i < rows.length; i++) {
        ids.push(rows[i].id);
        if (!rows[i].allowed_modules) rows[i].allowed_modules = {};
        rows[i].allowed_modules[mk] = !!allowed;
      }
      Portal.renderAdminStudents(); // Instant 0ms update!
      showAlert('admStuAlert', 'در حال ثبت گروهی در فضای ابری...', 'info');

      vaultCall('admin_students_bulk_module', { module_key: mk, allowed: !!allowed, user_ids: ids }).then(function (res) {
        if (!res || !res.ok) {
          showAlert('admStuAlert', (res && res.error) || 'خطا در اعمال گروهی', 'err');
          Portal.loadAdminStudents(false);
          return;
        }
        showAlert('admStuAlert', res.message, 'ok');
      }).catch(function () {
        showAlert('admStuAlert', 'خطا در ارتباط با سرور.', 'err');
        Portal.loadAdminStudents(false);
      });
    },

    // Add 1 or 5 Demo Students instantly!
    seedDemoStudents: function (count) {
      var alertId = (state.activeSection === 'adm_students') ? 'admStuAlert' : 'admDashAlert';
      showAlert(alertId, 'در حال ایجاد ' + toFa(count) + ' دانش‌آموز آزمایشی...', 'info');
      vaultCall('admin_students_seed_demo', { count: count }).then(function (res) {
        if (!res || !res.ok) { showAlert(alertId, (res && res.error) || 'خطا در افزودن آزمایشی', 'err'); return; }
        var sampleCodes = (res.codes && res.codes.length) ? res.codes.slice(0, 3) : [];
        var extraCnt = Math.max(0, Number(res.created_count || sampleCodes.length) - sampleCodes.length);
        var codesTxt = sampleCodes.length ? (' (نمونه کد: ' + toFa(sampleCodes.join(' ، ')) + (extraCnt > 0 ? (' و ' + toFa(extraCnt) + ' کد دیگر') : '') + ')') : '';
        showAlert(alertId, res.message + codesTxt, 'ok');
        Portal.loadAdminStudents(false);
        Portal.loadAdminOverview();
      }).catch(function () {
        showAlert(alertId, 'خطا در ارتباط با سرور.', 'err');
      });
    },

    // Delete ALL Students with strong confirmation
    deleteAllStudents: function () {
      var alertId = (state.activeSection === 'adm_students') ? 'admStuAlert' : 'admDashAlert';
      if (!confirm('⚠️ هشدار: آیا از پاک کردن کل دانش‌آموزان و کدهای ورود آن‌ها مطمئن هستید؟\n(حساب مدیریت، سامانه‌های متصل و تنظیمات پوسته دست‌نخورده باقی می‌مانند.)')) return;
      if (!confirm('تأیید نهایی: این عملیات غیرقابل بازگشت است. کل دانش‌آموزان پاک شوند؟')) return;

      showAlert(alertId, 'در حال پاک‌سازی کل دانش‌آموزان...', 'info');
      vaultCall('admin_students_delete_all', { confirm: true }).then(function (res) {
        if (!res || !res.ok) { showAlert(alertId, (res && res.error) || 'خطا در پاک‌سازی', 'err'); return; }
        state.adminStudents = [];
        Portal.renderAdminStudents();
        Portal.loadAdminOverview();
        showAlert(alertId, '✓ ' + res.message, 'ok');
      }).catch(function () {
        showAlert(alertId, 'خطا در ارتباط با سرور.', 'err');
      });
    },

    openStudentModal: function (uid) {
      showAlert('stuModalAlert', '');
      var stu = uid ? findStudent(uid) : null;
      $('sm_userId').value = stu ? String(stu.id) : '0';
      $('stuModalTitle').textContent = stu
        ? ('✏️ ویرایش: ' + (((stu.firstName || '') + ' ' + (stu.lastName || '')).trim() || stu.nationalId))
        : '➕ ثبت دانش‌آموز جدید';

      $('sm_nationalId').value = stu ? (stu.nationalId || '') : '';
      $('sm_isActive').checked = stu ? !!stu.is_active : true;
      $('sm_firstName').value = stu ? (stu.firstName || '') : '';
      $('sm_lastName').value = stu ? (stu.lastName || '') : '';
      $('sm_fatherName').value = stu ? (stu.fatherName || '') : '';
      $('sm_birthDate').value = stu ? (stu.birthDate || '') : '';
      $('sm_studentMobile').value = stu ? (stu.studentMobile || '') : '';
      $('sm_parentMobile').value = stu ? (stu.parentMobile || '') : '';
      $('sm_grade').value = stu ? (stu.grade || '') : '';
      $('sm_major').value = stu ? (stu.major || '') : '';
      $('sm_schoolName').value = stu ? (stu.schoolName || '') : '';
      Portal.closeJalaliPicker();
      syncDynamicSchoolOptions();
      $('sm_address').value = stu ? (stu.address || '') : '';
      $('sm_gpa').value = stu ? (stu.gpa || '') : '';
      $('sm_notes').value = stu ? (stu.notes || '') : '';

      var allowed = (stu && stu.allowed_modules) ? stu.allowed_modules : {};
      var box = $('sm_modulesAccessBox');
      var mHtml = '';
      for (var i = 0; i < state.modules.length; i++) {
        var m = state.modules[i];
        var chk = stu ? (allowed[m.module_key] !== false) : true;
        mHtml += '<label class="mod-access-chip"><input type="checkbox" class="sm-mod-chk" data-mkey="' + escHtml(m.module_key) + '"' + (chk ? ' checked' : '') + '><span style="display:inline-flex;align-items:center;gap:5px">' + renderModuleMiniHtml(m) + '<span>' + escHtml(shortModuleTitle(m.title, false)) + '</span></span></label>';
      }
      box.innerHTML = mHtml || '<span style="color:var(--muted)">هیچ سامانه‌ای ثبت نشده است.</span>';

      $('studentModal').classList.remove('hidden');
      setTimeout(function () { $('sm_nationalId').focus(); }, 60);
    },

    closeStudentModal: function () { Portal.closeJalaliPicker(); $('studentModal').classList.add('hidden'); },

    toggleJalaliPicker: function (ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      var pop = $('jalaliPickerPop');
      if (!pop) return;
      if (!pop.classList.contains('hidden')) {
        pop.classList.add('hidden');
        return;
      }
      var parsed = parseJalaliStr($('sm_birthDate') ? $('sm_birthDate').value : '');
      state.jpYear = parsed ? parsed.y : 1388;
      state.jpMonth = parsed ? parsed.m : 1;
      renderJalaliPickerBody();
      pop.classList.remove('hidden');
    },

    closeJalaliPicker: function () {
      var pop = $('jalaliPickerPop');
      if (pop) pop.classList.add('hidden');
    },

    setJalaliMonth: function (m) {
      state.jpMonth = Math.min(12, Math.max(1, Number(m || 1)));
      renderJalaliPickerBody();
    },

    setJalaliYear: function (y) {
      state.jpYear = Math.min(1405, Math.max(1350, Number(y || 1388)));
      renderJalaliPickerBody();
    },

    stepJalaliMonth: function (delta) {
      var m = (state.jpMonth || 1) + Number(delta || 0);
      var y = state.jpYear || 1388;
      if (m < 1) { m = 12; y--; }
      else if (m > 12) { m = 1; y++; }
      if (y < 1350) y = 1350;
      if (y > 1405) y = 1405;
      state.jpYear = y;
      state.jpMonth = m;
      renderJalaliPickerBody();
    },

    pickJalaliDate: function (y, m, d) {
      var pad2 = function (n) { return n < 10 ? ('0' + n) : String(n); };
      var formatted = toFa(String(y) + '/' + pad2(m) + '/' + pad2(d));
      if ($('sm_birthDate')) $('sm_birthDate').value = formatted;
      Portal.closeJalaliPicker();
    },

    clearBirthDate: function () {
      if ($('sm_birthDate')) $('sm_birthDate').value = '';
      Portal.closeJalaliPicker();
    },


    saveStudentModal: function (ev) {
      ev.preventDefault();
      var allowedMap = {};
      var chks = document.querySelectorAll('.sm-mod-chk');
      for (var i = 0; i < chks.length; i++) allowedMap[chks[i].getAttribute('data-mkey')] = !!chks[i].checked;

      var payload = {
        user_id: Number($('sm_userId').value || 0),
        nationalId: toEn($('sm_nationalId').value.trim()),
        is_active: $('sm_isActive').checked,
        firstName: $('sm_firstName').value.trim(),
        lastName: $('sm_lastName').value.trim(),
        fatherName: $('sm_fatherName').value.trim(),
        birthDate: $('sm_birthDate').value.trim(),
        studentMobile: toEn($('sm_studentMobile').value.trim()),
        parentMobile: toEn($('sm_parentMobile').value.trim()),
        grade: $('sm_grade').value,
        major: $('sm_major').value,
        schoolName: $('sm_schoolName').value.trim(),
        address: $('sm_address').value.trim(),
        gpa: $('sm_gpa').value.trim(),
        notes: $('sm_notes').value.trim(),
        allowed_modules: allowedMap
      };

      showAlert('stuModalAlert', 'در حال ذخیره پرونده...', 'info');
      vaultCall('admin_student_save', payload).then(function (res) {
        if (!res || !res.ok) { showAlert('stuModalAlert', (res && res.error) || 'خطا در ذخیره پرونده.', 'err'); return; }
        Portal.closeStudentModal();
        showAlert('admStuAlert', res.message, 'ok');
        if (state.activeSection === 'adm_students') Portal.loadAdminStudents(false);
        else Portal.showAdminTab('students');
        Portal.loadAdminOverview();
      }).catch(function () { showAlert('stuModalAlert', 'خطا در ارتباط با سرور.', 'err'); });
    },

    // Optimistic 0ms Active/Lock Toggle!
    adminStudentToggle: function (uid) {
      var stu = findStudent(uid);
      var prev = stu ? stu.is_active : true;
      if (stu) { stu.is_active = !prev; Portal.renderAdminStudents(); }
      vaultCall('admin_student_action', { sub_action: 'toggle_active', user_id: uid }).then(function (res) {
        if (!res || !res.ok) {
          if (stu) { stu.is_active = prev; Portal.renderAdminStudents(); }
          showAlert('admStuAlert', (res && res.error) || 'خطا در تغییر وضعیت', 'err');
        }
      }).catch(function () {
        if (stu) { stu.is_active = prev; Portal.renderAdminStudents(); }
      });
    },

    // Optimistic 0ms Single Student Delete!
    adminStudentDelete: function (uid) {
      if (!confirm('آیا از حذف کامل این دانش‌آموز، کد ورود و داده‌های او مطمئن هستید؟')) return;
      var backupList = state.adminStudents.slice();
      state.adminStudents = state.adminStudents.filter(function (s) { return Number(s.id) !== Number(uid); });
      Portal.renderAdminStudents();

      vaultCall('admin_student_action', { sub_action: 'delete', user_id: uid }).then(function (res) {
        if (!res || !res.ok) {
          state.adminStudents = backupList;
          Portal.renderAdminStudents();
          showAlert('admStuAlert', (res && res.error) || 'خطا در حذف', 'err');
          return;
        }
        showAlert('admStuAlert', res.message, 'ok');
        Portal.loadAdminOverview();
      }).catch(function () {
        state.adminStudents = backupList;
        Portal.renderAdminStudents();
      });
    },

    exportStudents: function (format) {
      var rows = getFilteredStudents();
      if (!rows.length) { showAlert('admStuAlert', 'هیچ دانش‌آموزی برای خروجی گرفتن وجود ندارد.', 'warn'); return; }
      var title = 'فهرست مشخصات، کدهای ورود و آمار دانش‌آموزان';
      if (format === 'excel') {
        downloadFile('Students_List.xls', buildExcelExportHtml(rows, title), 'application/vnd.ms-excel;charset=utf-8');
        showAlert('admStuAlert', '✓ فایل اکسل (.xls) دانلود شد.', 'ok');
      } else if (format === 'word') {
        downloadFile('Students_List.doc', buildPrintAndWordListHtml(rows, title), 'application/msword;charset=utf-8');
        showAlert('admStuAlert', '✓ فایل ورد (.doc) دانلود شد.', 'ok');
      } else if (format === 'pdf') {
        openInAppPrintPreview(buildPrintAndWordListHtml(rows, title), 'پیش‌نمایش چاپ و پی‌دی‌اف فهرست دانش‌آموزان', 'Students_List.doc');
      }
    },

    exportSingleStudent: function (uid, format) {
      var s = findStudent(uid);
      if (!s) return;
      var html = buildSingleStudentCardHtml(s);
      var fname = 'Student_' + (s.nationalId || s.id) + '.doc';
      if (format === 'word') {
        downloadFile(fname, html, 'application/msword;charset=utf-8');
        showAlert('admStuAlert', '✓ پرونده فردی Word دانلود شد.', 'ok');
      } else {
        var fullName = ((s.firstName || '') + ' ' + (s.lastName || '')).trim() || s.nationalId;
        openInAppPrintPreview(html, 'پرونده فردی: ' + fullName, fname);
      }
    },

    // =================================================================
    // ADMIN: MODULES REGISTRY, UPDATER, HUB PATCH, BACKUP & AUDIT
    // =================================================================
    loadAdminModules: function () {
      vaultCall('admin_vault_list_modules', {}).then(function (res) {
        if (!res || !res.ok) return;
        state.modules = Array.isArray(res.modules) ? res.modules : [];
        syncDynamicModuleSelectors();
        renderNav();

        var html = '';
        var selOpts = '';
        for (var i = 0; i < state.modules.length; i++) {
          var m = state.modules[i];
          var th = escHtml(m.color_theme || 'indigo');
          var kb = Math.round((m.orig_bytes || 0) / 1024);
          selOpts += '<option value="' + escHtml(m.module_key) + '">' + escHtml((m.icon || '📦') + ' ' + m.title) + '</option>';

          html += '<div class="mod-card mod-strip-' + th + '">' +
            '<div class="mod-card-top">' +
              '<div class="mod-icon-box' + (isValidLogoDataUrl(m.logo_data_url) ? ' has-logo' : '') + ' theme-' + th + '">' + renderModuleGraphicHtml(m) + '</div>' +
              '<div style="flex:1;min-width:0">' +
                '<div class="mod-title">' + escHtml(m.title) + '</div>' +
                '<div class="mod-desc" style="margin-bottom:5px">' + escHtml(m.subtitle || '—') + '</div>' +
                '<div style="font-size:0.86em;line-height:1.8">' +
                  (m.is_starter ? '<span class="pill pill-amber">نسخه اولیه</span> ' : '<span class="pill pill-green">نصب کامل ✓</span> ') +
                  (m.enabled ? '<span class="pill pill-green">فعال</span>' : '<span class="pill pill-rose">مخفی</span>') +
                  '<br>نسخه: <b>' + escHtml(m.version) + '</b> • حجم: <b>' + toFa(kb) + ' KB</b>' +
                '</div>' +
              '</div>' +
            '</div>' +
            '<div class="mod-footer" style="justify-content:flex-end">' +
              (m.has_admin_view ? '<button type="button" class="btn btn-emerald btn-sm" onclick="Portal.openModule(\'' + escHtml(m.module_key) + '\', true)">ورود</button>' : '') +
              '<button type="button" class="btn btn-soft btn-sm" onclick="Portal.toggleModuleEnabled(\'' + escHtml(m.module_key) + '\', ' + (!m.enabled) + ')">' + (m.enabled ? 'مخفی' : 'فعال') + '</button>' +
              '<button type="button" class="btn btn-soft btn-sm" onclick="Portal.openModuleEditModal(\'' + escHtml(m.module_key) + '\')">✏️ ویرایش</button>' +
              '<button type="button" class="btn btn-primary btn-sm" onclick="Portal.selectModuleForUpdate(\'' + escHtml(m.module_key) + '\')">🔄 آپدیت</button>' +
              '<button type="button" class="btn btn-rose btn-sm" onclick="Portal.deleteModule(\'' + escHtml(m.module_key) + '\', \'' + escHtml(m.title) + '\')">حذف</button>' +
            '</div>' +
          '</div>';
        }
        $('admModulesManagerList').innerHTML = html || '<div style="color:var(--muted)">هنوز سامانه‌ای متصل نشده است.</div>';
        $('upModKey').innerHTML = selOpts;

        var rps = res.restore_points || [];
        if (!rps.length) {
          $('vaultRestorePointsList').innerHTML = '<div style="color:var(--muted)">هنوز نقطه بازیابی ثبت نشده است.</div>';
        } else {
          var rHtml = '';
          for (var j = 0; j < rps.length; j++) {
            var r = rps[j];
            rHtml += '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;padding:7px 0;border-bottom:1px solid var(--border)">' +
              '<div style="min-width:0"><b>' + escHtml(r.module_key) + ' — ' + escHtml(r.version) + '</b><div style="font-size:0.84em;color:var(--muted)">' + escHtml(r.packed_at) + ' (' + toFa(r.size_kb) + ' KB)</div></div>' +
              '<button type="button" class="btn btn-amber btn-sm" onclick="Portal.rollbackModule(\'' + escHtml(r.filename) + '\')">بازگردانی</button>' +
            '</div>';
          }
          $('vaultRestorePointsList').innerHTML = rHtml;
        }
      });
    },

    selectModuleForUpdate: function (mk) {
      $('upModKey').value = mk;
      $('upModVer').focus();
      $('upModKey').scrollIntoView({ behavior: 'smooth', block: 'center' });
    },

    toggleModuleEnabled: function (mk, nextEnabled) {
      vaultCall('admin_module_update_meta', { module_key: mk, enabled: !!nextEnabled }).then(function (res) {
        showAlert('modAlert', res.ok ? res.message : res.error, res.ok ? 'ok' : 'err');
        if (res.ok) Portal.loadAdminModules();
      });
    },

    refreshModuleLogoThumb: function (which) {
      var isNew = (which === 'new');
      var thumb = $(isNew ? 'newModLogoThumb' : 'emLogoThumb');
      var clrBtn = $(isNew ? 'btnClearNewModLogo' : 'btnClearEmLogo');
      var iconInp = $(isNew ? 'newModIcon' : 'em_icon');
      var logoUrl = isNew ? state.draftNewModLogo : state.draftEditModLogo;
      if (!thumb) return;
      if (isValidLogoDataUrl(logoUrl)) {
        thumb.innerHTML = '<img src="' + escHtml(logoUrl) + '" alt="لوگو">';
        if (clrBtn) clrBtn.classList.remove('hidden');
      } else {
        thumb.textContent = (iconInp && iconInp.value.trim()) ? iconInp.value.trim() : '📦';
        if (clrBtn) clrBtn.classList.add('hidden');
      }
    },

    handleModuleCustomLogoUpload: function (ev, which) {
      var file = ev.target && ev.target.files && ev.target.files[0];
      if (!file) return;
      var reader = new FileReader();
      reader.onload = function (e) {
        compressModuleLogoDataUrl(String(e.target.result || ''), function (outUrl) {
          if (which === 'new') state.draftNewModLogo = outUrl;
          else state.draftEditModLogo = outUrl;
          Portal.refreshModuleLogoThumb(which);
        });
      };
      reader.readAsDataURL(file);
    },

    clearModuleCustomLogo: function (which) {
      if (which === 'new') {
        state.draftNewModLogo = '';
        if ($('newModLogoFile')) $('newModLogoFile').value = '';
      } else {
        state.draftEditModLogo = '';
        if ($('emLogoFile')) $('emLogoFile').value = '';
      }
      Portal.refreshModuleLogoThumb(which);
    },

    openModuleEditModal: function (mk) {
      var mod = findModule(mk);
      if (!mod) return;
      showAlert('emModalAlert', '');
      setInlineStatus('emInlineStatus', '', '');
      $('emModalTitle').textContent = '✏️ ویرایش کامل: ' + (mod.title || mk);
      $('em_key').value = mod.module_key;
      $('em_keyView').value = mod.module_key;
      $('em_title').value = mod.title || '';
      $('em_icon').value = mod.icon || '📦';
      $('em_color').value = mod.color_theme || 'indigo';
      $('em_subtitle').value = mod.subtitle || '';
      $('em_order').value = String(mod.sort_order !== undefined ? mod.sort_order : 10);
      $('em_version').value = mod.version || '';
      $('em_enabled').checked = mod.enabled !== false;
      $('em_hasAdmin').checked = mod.has_admin_view !== false;
      $('em_hide').value = Array.isArray(mod.hide_for_student) ? mod.hide_for_student.join(', ') : '';
      $('em_file').value = '';
      $('em_vaultPass').value = '';
      $('em_notes').value = '';
      if ($('emLogoFile')) $('emLogoFile').value = '';
      state.draftEditModLogo = isValidLogoDataUrl(mod.logo_data_url) ? mod.logo_data_url : '';
      Portal.refreshModuleLogoThumb('edit');
      $('moduleEditModal').classList.remove('hidden');
      setTimeout(function () { $('em_title').focus(); }, 60);
    },

    closeModuleEditModal: function () {
      $('moduleEditModal').classList.add('hidden');
    },

    saveModuleEditModal: function (ev) {
      ev.preventDefault();
      var btn = $('btnSaveModEdit');
      var hideRaw = ($('em_hide').value || '').trim();
      var hideArr = hideRaw ? hideRaw.split(/[,\s،]+/).filter(Boolean) : [];
      var basePayload = {
        module_key: $('em_key').value,
        title: $('em_title').value.trim(),
        subtitle: $('em_subtitle').value.trim(),
        icon: $('em_icon').value.trim() || '📦',
        logo_data_url: state.draftEditModLogo || '',
        color_theme: $('em_color').value,
        sort_order: Number($('em_order').value || 10),
        version: $('em_version').value.trim(),
        enabled: $('em_enabled').checked,
        has_admin_view: $('em_hasAdmin').checked,
        hide_for_student: hideArr,
        notes: $('em_notes').value.trim(),
        vault_password: toEn($('em_vaultPass').value).trim()
      };

      function sendSave(extra) {
        if (btn) btn.disabled = true;
        setInlineStatus('emInlineStatus', 'loading', 'در حال ذخیره تغییرات سامانه...');
        vaultCall('admin_module_update_meta', extendObj(basePayload, extra || {})).then(function (res) {
          if (btn) btn.disabled = false;
          if (!res || !res.ok) {
            var errMsg = (res && res.error) || 'خطا در ویرایش سامانه';
            setInlineStatus('emInlineStatus', 'err', errMsg);
            showAlert('emModalAlert', errMsg, 'err');
            return;
          }
          Portal.closeModuleEditModal();
          showAlert('modAlert', res.message || 'تغییرات سامانه ذخیره شد.', 'ok');
          Portal.loadAdminModules();
          Portal.loadAdminOverview();
        }).catch(function () {
          if (btn) btn.disabled = false;
          setInlineStatus('emInlineStatus', 'err', 'خطا در ارتباط با سرور.');
          showAlert('emModalAlert', 'خطا در ارتباط با سرور.', 'err');
        });
      }

      var fi = $('em_file');
      if (fi.files && fi.files[0]) {
        if (!basePayload.vault_password) {
          setInlineStatus('emInlineStatus', 'err', 'برای آپلود فایل جدید، رمز اختصاصی گاوصندوق را وارد کنید.');
          return;
        }
        var file = fi.files[0];
        if (btn) btn.disabled = true;
        setInlineStatus('emInlineStatus', 'loading', 'در حال فشرده‌سازی و ارسال فایل...');
        var reader = new FileReader();
        reader.onload = function (e) {
          prepareUploadFilePayload(file.name, String(e.target.result || '')).then(sendSave);
        };
        reader.onerror = function () {
          if (btn) btn.disabled = false;
          setInlineStatus('emInlineStatus', 'err', 'خطا در خواندن فایل.');
        };
        reader.readAsText(file, 'UTF-8');
      } else {
        sendSave({});
      }
    },

    handleNewModFileSelected: function (ev) {
      var fi = ev.target;
      var box = $('newModAutoInspectBox');
      if (!fi || !fi.files || !fi.files[0]) {
        if (box) box.classList.add('hidden');
        return;
      }
      var file = fi.files[0];
      if (box) {
        box.className = 'smart-file-meta';
        box.textContent = '⏳ در حال خواندن و بررسی فنی فایل سامانه...';
        box.classList.remove('hidden');
      }
      var reader = new FileReader();
      reader.onload = function (e) {
        var meta = extractModuleMetaFromHtml(file.name, String(e.target.result || ''));
        if (!meta.valid) {
          if (box) {
            box.className = 'smart-file-meta err';
            box.textContent = '❌ ' + meta.error;
          }
          setInlineStatus('newModInlineStatus', 'err', meta.error);
          return;
        }
        $('newModTitle').value = meta.title;
        $('newModKey').value = meta.module_key;
        $('newModSub').value = meta.subtitle;
        $('newModVer').value = meta.version;
        $('newModIcon').value = meta.icon;
        $('newModColor').value = meta.color_theme;
        state.draftNewModLogo = '';
        if (meta.logo_data_url) {
          compressModuleLogoDataUrl(meta.logo_data_url, function (optLogo) {
            state.draftNewModLogo = optLogo;
            Portal.refreshModuleLogoThumb('new');
          });
        } else {
          Portal.refreshModuleLogoThumb('new');
        }
        $('newModOrder').value = String((state.modules ? state.modules.length : 0) + 1);
        $('newModHasAdm').checked = !!meta.has_admin_view;
        $('fm_hide').value = meta.hide_for_student.join(', ');

        if (box) {
          var badges = [];
          badges.push('حجم خام: ' + toFa(meta.checks.sizeKb) + ' KB (ارسال فشرده Gzip)');
          if (meta.checks.hasStudent) badges.push('پنل دانش‌آموز ✓');
          if (meta.checks.hasAdmin) badges.push('پنل مدیریت ✓');
          if (meta.checks.hasTheme) badges.push('هماهنگ با تم روز/شب ✓');
          if (meta.logo_data_url) badges.push('لوگوی اختصاصی استخراج شد ✓');
          box.className = 'smart-file-meta ok';
          box.innerHTML = '✅ <b>فایل سالم است و تمام مشخصات خودکار پر شد</b> (پیش از تأیید می‌توانید هر فیلد را ویرایش کنید)<br><span style="opacity:0.9">' + escHtml(badges.join(' • ')) + '</span>';
        }
        setInlineStatus('newModInlineStatus', '', '');
      };
      reader.onerror = function () {
        if (box) {
          box.className = 'smart-file-meta err';
          box.textContent = '❌ خطا در خواندن فایل انتخاب‌شده.';
        }
      };
      reader.readAsText(file, 'UTF-8');
    },

    handleUpdateModFileSelected: function (ev, verInputId, statusElId) {
      var fi = ev.target;
      if (!fi || !fi.files || !fi.files[0]) return;
      var file = fi.files[0];
      var reader = new FileReader();
      reader.onload = function (e) {
        var meta = extractModuleMetaFromHtml(file.name, String(e.target.result || ''));
        if (!meta.valid) {
          setInlineStatus(statusElId, 'err', meta.error);
          return;
        }
        var verEl = $(verInputId);
        if (verEl && meta.version) verEl.value = meta.version;
        if (meta.logo_data_url) {
          compressModuleLogoDataUrl(meta.logo_data_url, function (optLogo) {
            if (verInputId === 'em_version') {
              state.draftEditModLogo = optLogo;
              Portal.refreshModuleLogoThumb('edit');
            } else {
              state.draftUpModLogo = optLogo;
            }
          });
        }
        setInlineStatus(statusElId, 'ok', 'فایل تأیید شد (نسخه ' + meta.version + ' — ' + toFa(meta.checks.sizeKb) + ' KB' + (meta.logo_data_url ? ' • لوگو شناسایی شد' : '') + ')');
      };
      reader.readAsText(file, 'UTF-8');
    },

    clearAllModules: function () {
      if (!state.modules || !state.modules.length) {
        showAlert('modAlert', 'در حال حاضر هیچ سامانه‌ای ثبت نشده است.', 'warn');
        return;
      }
      if (!confirm('⚠️ آیا از حذف کامل تمام سامانه‌های فعلی (' + toFa(state.modules.length) + ' سامانه) مطمئن هستید؟\n(دانش‌آموزان، کدهای ورود و تنظیمات پوسته حفظ می‌شوند.)')) return;
      var vp = prompt('برای تأیید، رمز اختصاصی گاوصندوق را وارد کنید:');
      if (!vp) return;
      showAlert('modAlert', 'در حال حذف سامانه‌های قبلی...', 'info');
      vaultCall('admin_modules_clear_all', { vault_password: toEn(vp).trim() }).then(function (res) {
        showAlert('modAlert', res && res.ok ? res.message : ((res && res.error) || 'خطا در حذف'), res && res.ok ? 'ok' : 'err');
        if (res && res.ok) { Portal.loadAdminModules(); Portal.loadAdminOverview(); }
      }).catch(function () {
        showAlert('modAlert', 'خطا در ارتباط با سرور.', 'err');
      });
    },

    deleteModule: function (mk, title) {
      if (!confirm('حذف کامل سامانه «' + title + '»؟')) return;
      var vp = prompt('رمز اختصاصی گاوصندوق را وارد کنید:');
      if (!vp) return;
      showAlert('modAlert', 'در حال حذف سامانه...', 'info');
      vaultCall('admin_module_delete', { module_key: mk, vault_password: toEn(vp).trim() }).then(function (res) {
        showAlert('modAlert', res && res.ok ? res.message : ((res && res.error) || 'خطا در حذف'), res && res.ok ? 'ok' : 'err');
        if (res && res.ok) { Portal.loadAdminModules(); Portal.loadAdminOverview(); }
      });
    },

    createNewModule: function (ev) {
      ev.preventDefault();
      var btn = $('btnCreateModSubmit');
      var hideRaw = ($('fm_hide').value || '').trim();
      var hideArr = hideRaw ? hideRaw.split(/[,\s،]+/).filter(Boolean) : [];
      var basePayload = {
        module_key: toEn($('newModKey').value.trim()).toLowerCase(),
        title: $('newModTitle').value.trim(),
        subtitle: $('newModSub').value.trim(),
        icon: $('newModIcon').value.trim() || '📦',
        logo_data_url: state.draftNewModLogo || '',
        color_theme: $('newModColor').value,
        sort_order: Number($('newModOrder').value || 10),
        version: $('newModVer').value.trim(),
        has_admin_view: $('newModHasAdm').checked,
        vault_password: toEn($('newModVaultPass').value).trim(),
        hide_for_student: hideArr
      };

      function sendCreate(extra) {
        if (btn) btn.disabled = true;
        setInlineStatus('newModInlineStatus', 'loading', 'در حال ارسال و رمزنگاری سامانه...');
        showAlert('modAlert', 'در حال ثبت و اتصال سامانه جدید...', 'info');
        vaultCall('admin_module_create', extendObj(basePayload, extra || {})).then(function (res) {
          if (btn) btn.disabled = false;
          if (!res || !res.ok) {
            var errMsg = (res && res.error) || 'خطا در اتصال سامانه';
            setInlineStatus('newModInlineStatus', 'err', errMsg);
            showAlert('modAlert', errMsg, 'err');
            return;
          }
          var okMsg = res.message || 'سامانه با موفقیت متصل شد.';
          $('newModKey').value = ''; $('newModTitle').value = ''; $('newModSub').value = '';
          $('newModVer').value = ''; $('newModVaultPass').value = ''; $('newModFile').value = ''; if ($('newModAutoInspectBox')) $('newModAutoInspectBox').classList.add('hidden'); state.draftNewModLogo = ''; if ($('newModLogoFile')) $('newModLogoFile').value = ''; Portal.refreshModuleLogoThumb('new');
          setInlineStatus('newModInlineStatus', 'ok', okMsg);
          showAlert('modAlert', okMsg, 'ok');
          Portal.loadAdminModules();
          Portal.loadAdminOverview();
        }).catch(function () {
          if (btn) btn.disabled = false;
          setInlineStatus('newModInlineStatus', 'err', 'خطا در ارتباط با سرور.');
          showAlert('modAlert', 'خطا در ارتباط با سرور.', 'err');
        });
      }

      var fi = $('newModFile');
      if (fi.files && fi.files[0]) {
        var file = fi.files[0];
        if (btn) btn.disabled = true;
        setInlineStatus('newModInlineStatus', 'loading', 'در حال فشرده‌سازی فایل...');
        showAlert('modAlert', 'در حال فشرده‌سازی و ارسال فایل سامانه...', 'info');
        var reader = new FileReader();
        reader.onload = function (e) {
          prepareUploadFilePayload(file.name, String(e.target.result || '')).then(sendCreate);
        };
        reader.onerror = function () {
          if (btn) btn.disabled = false;
          setInlineStatus('newModInlineStatus', 'err', 'خطا در خواندن فایل انتخاب‌شده.');
          showAlert('modAlert', 'خطا در خواندن فایل انتخاب‌شده.', 'err');
        };
        reader.readAsText(file, 'UTF-8');
      } else { sendCreate({}); }
    },

    uploadModuleToVault: function (ev) {
      ev.preventDefault();
      var fi = $('upModFile');
      if (!fi.files || !fi.files[0]) {
        setInlineStatus('upModInlineStatus', 'err', 'لطفاً فایل سامانه را انتخاب کنید.');
        showAlert('modAlert', 'لطفاً فایل سامانه را انتخاب کنید.', 'err');
        return;
      }
      var btn = $('btnUpdateModSubmit');
      if (btn) btn.disabled = true;
      var file = fi.files[0];
      setInlineStatus('upModInlineStatus', 'loading', 'در حال فشرده‌سازی و رمزنگاری...');
      showAlert('modAlert', 'در حال فشرده‌سازی و بروزرسانی سامانه...', 'info');
      var reader = new FileReader();
      reader.onload = function (e) {
        prepareUploadFilePayload(file.name, String(e.target.result || '')).then(function (filePart) {
          return vaultCall('admin_vault_upload_module', extendObj({
            module_key: $('upModKey').value,
            version: $('upModVer').value.trim(),
            notes: $('upModNotes').value.trim(),
            logo_data_url: state.draftUpModLogo || '',
            vault_password: toEn($('upVaultPass').value).trim()
          }, filePart));
        }).then(function (res) {
          if (btn) btn.disabled = false;
          if (!res || !res.ok) {
            var errMsg = (res && res.error) || 'خطا در بروزرسانی سامانه';
            setInlineStatus('upModInlineStatus', 'err', errMsg);
            showAlert('modAlert', errMsg, 'err');
            return;
          }
          var okMsg = (res.message || 'بروزرسانی انجام شد.') + (res.version ? (' (' + res.version + ')') : '');
          $('upVaultPass').value = ''; fi.value = ''; state.draftUpModLogo = '';
          setInlineStatus('upModInlineStatus', 'ok', okMsg);
          showAlert('modAlert', okMsg, 'ok');
          Portal.loadAdminModules();
          Portal.loadAdminOverview();
        }).catch(function () {
          if (btn) btn.disabled = false;
          setInlineStatus('upModInlineStatus', 'err', 'خطا در ارسال فایل به سرور.');
          showAlert('modAlert', 'خطا در ارسال فایل به سرور.', 'err');
        });
      };
      reader.onerror = function () {
        if (btn) btn.disabled = false;
        setInlineStatus('upModInlineStatus', 'err', 'خطا در خواندن فایل.');
        showAlert('modAlert', 'خطا در خواندن فایل.', 'err');
      };
      reader.readAsText(file, 'UTF-8');
    },

    rollbackModule: function (filename) {
      var vp = prompt('رمز اختصاصی گاوصندوق را وارد کنید:');
      if (!vp) return;
      vaultCall('admin_vault_restore_point', { filename: filename, vault_password: vp }).then(function (res) {
        showAlert('modAlert', res.ok ? ('✓ ' + res.message) : res.error, res.ok ? 'ok' : 'err');
        if (res.ok) Portal.loadAdminModules();
      });
    },

    saveHubLivePatch: function (ev) {
      ev.preventDefault();
      var btn = $('btnHubPatchSubmit');
      if (btn) btn.disabled = true;
      setInlineStatus('hpInlineStatus', 'loading', 'در حال اعمال تغییرات زنده...');
      vaultCall('admin_hub_patch_save', {
        patch_version: $('hpVer').value.trim(),
        announcement_text: $('hpAnnText').value.trim(),
        announcement_type: $('hpAnnType').value,
        custom_css: $('hpCss').value,
        maintenance_mode: $('hpMaint').checked,
        vault_password: toEn($('hpVaultPass').value).trim()
      }).then(function (res) {
        if (btn) btn.disabled = false;
        if (!res || !res.ok) { var em = (res && res.error) || 'خطا در اعمال پچ'; setInlineStatus('hpInlineStatus', 'err', em); showAlert('hubUpdAlert', em, 'err'); return; }
        $('hpVaultPass').value = '';
        state.hubPatch = res.hub_patch || {};
        applyHubRuntimePatch();
        $('hubVerPatch').textContent = state.hubPatch.patch_version || '—';
        setInlineStatus('hpInlineStatus', 'ok', res.message || 'اعمال شد.'); showAlert('hubUpdAlert', res.message || 'اعمال شد.', 'ok');
      }).catch(function () {
        if (btn) btn.disabled = false;
        setInlineStatus('hpInlineStatus', 'err', 'خطا در ارتباط با سرور.');
      });
    },

    exportEncryptedBackup: function () {
      var vp = toEn($('bakVaultPass').value).trim();
      if (!vp) { setInlineStatus('bakInlineStatus', 'err', 'رمز اختصاصی گاوصندوق را وارد کنید.'); return; }
      setInlineStatus('bakInlineStatus', 'loading', 'در حال تهیه بکاپ کامل...');
      vaultCall('admin_vault_backup_export', { vault_password: vp }).then(function (res) {
        if (!res || !res.ok) { setInlineStatus('bakInlineStatus', 'err', (res && res.error) || 'خطای بکاپ'); return; }
        downloadFile(res.filename || 'Samane_Hub_v8_3_Backup.smbak', res.content, 'application/octet-stream');
        setInlineStatus('bakInlineStatus', 'ok', 'پشتیبان کامل با موفقیت دانلود شد.'); showAlert('hubUpdAlert', 'پشتیبان کامل با موفقیت دانلود شد.', 'ok');
      }).catch(function () { setInlineStatus('bakInlineStatus', 'err', 'خطا در ارتباط با سرور.'); });
    },

    restoreEncryptedBackup: function () {
      var vp = toEn($('bakVaultPass').value).trim();
      var fi = $('bakRestoreFile');
      if (!vp || !fi.files || !fi.files[0]) { setInlineStatus('bakInlineStatus', 'err', 'رمز و فایل پشتیبان (.smbak) هر دو الزامی هستند.'); return; }
      if (!confirm('بازیابی پشتیبان کل دیتابیس فعلی را جایگزین می‌کند. ادامه می‌دهید؟')) return;
      setInlineStatus('bakInlineStatus', 'loading', 'در حال بازیابی دیتابیس...');
      var reader = new FileReader();
      reader.onload = function (e) {
        vaultCall('admin_vault_backup_restore', { vault_password: vp, backup_content: String(e.target.result || '') }).then(function (res) {
          setInlineStatus('bakInlineStatus', res && res.ok ? 'ok' : 'err', (res && (res.message || res.error)) || 'خطا');
          if (res && res.ok) { Portal.loadAdminOverview(); Portal.loadAdminStudents(false); }
        }).catch(function () { setInlineStatus('bakInlineStatus', 'err', 'خطا در ارتباط با سرور.'); });
      };
      reader.readAsText(fi.files[0], 'UTF-8');
    },

    changeAdminPassword: function (ev) {
      ev.preventDefault();
      var btn = $('btnChgPassSubmit');
      if (btn) btn.disabled = true;
      setInlineStatus('passInlineStatus', 'loading', 'در حال ثبت کد / رمز جدید...');
      vaultCall('admin_change_passwords', {
        target_type: $('chgPassType').value,
        current_password: toEn($('chgPassCur').value).trim(),
        new_password: toEn($('chgPassNew').value).trim()
      }).then(function (res) {
        if (btn) btn.disabled = false;
        var pm = (res && (res.message || res.error)) || 'خطا'; setInlineStatus('passInlineStatus', res && res.ok ? 'ok' : 'err', pm); showAlert('passAlert', pm, res && res.ok ? 'ok' : 'err');
        if (res && res.ok) { $('chgPassCur').value = ''; $('chgPassNew').value = ''; }
      }).catch(function () {
        if (btn) btn.disabled = false;
        setInlineStatus('passInlineStatus', 'err', 'خطا در ارتباط با سرور.');
      });
    },

    loadAdminAudit: function () {
      state.auditShowLimit = 25;
      vaultCall('admin_audit_logs', {}).then(function (res) {
        if (!res || !res.ok) return;
        state.adminAuditLogs = res.logs || [];
        Portal.renderAdminAudit();
      });
    },

    showMoreAuditLogs: function () {
      state.auditShowLimit += 35;
      Portal.renderAdminAudit();
    },

    renderAdminAudit: function () {
      var logs = state.adminAuditLogs || [];
      var tbody = $('admAuditTbody');
      var mobBox = $('admAuditMobCards');
      var pager = $('admAuditPager');
      if (!logs.length) {
        tbody.innerHTML = '<tr><td colspan="5" style="text-align:center;color:var(--muted)">موردی ثبت نشده است.</td></tr>';
        mobBox.innerHTML = '<div style="text-align:center;color:var(--muted);padding:12px">موردی ثبت نشده است.</div>';
        if (pager) pager.classList.add('hidden');
        return;
      }
      var isMob = window.innerWidth <= 900;
      var slice = logs.slice(0, state.auditShowLimit || 25);
      var tbHtml = '';
      var mbHtml = '';
      for (var i = 0; i < slice.length; i++) {
        var l = slice[i];
        var detStr = JSON.stringify(l.details || {});
        var rolePill = '<span class="pill ' + (l.actor_role === 'admin' ? 'pill-green' : 'pill-indigo') + '">' + escHtml(l.actor_role) + '</span>';
        if (!isMob) {
          tbHtml += '<tr>' +
            '<td style="white-space:nowrap">' + escHtml(l.created_at) + '</td>' +
            '<td>' + rolePill + '</td>' +
            '<td><b>' + escHtml(l.action) + '</b></td>' +
            '<td dir="ltr">' + escHtml(l.ip) + '</td>' +
            '<td style="font-size:0.84em;color:var(--muted)">' + escHtml(detStr) + '</td></tr>';
        } else {
          mbHtml += '<div class="audit-mob-card">' +
            '<div style="display:flex;justify-content:space-between;align-items:center;gap:6px"><b>' + escHtml(l.action) + '</b>' + rolePill + '</div>' +
            '<div style="font-size:0.84em;color:var(--muted);display:flex;justify-content:space-between;gap:6px"><span>' + escHtml(l.created_at) + '</span><span dir="ltr">' + escHtml(l.ip) + '</span></div>' +
            (detStr !== '{}' ? ('<div style="font-size:0.8em;color:var(--muted);word-break:break-all">' + escHtml(detStr) + '</div>') : '') +
          '</div>';
        }
      }
      if (!isMob) { tbody.innerHTML = tbHtml; mobBox.innerHTML = ''; }
      else { mobBox.innerHTML = mbHtml; tbody.innerHTML = ''; }

      if (pager) {
        if (slice.length < logs.length) {
          pager.classList.remove('hidden');
          pager.innerHTML =
            '<span>نمایش ' + toFa(slice.length) + ' از ' + toFa(logs.length) + ' رویداد</span>' +
            '<button type="button" class="btn btn-soft btn-sm" onclick="Portal.showMoreAuditLogs()">نمایش بیشتر ↓</button>';
        } else {
          pager.classList.add('hidden');
        }
      }
    }
  };

  document.addEventListener('click', function () { Portal.closeJalaliPicker(); });
  document.addEventListener('DOMContentLoaded', function () { bootstrap(0); });
})();
