(function () {
  'use strict';

  var HUB_FRONTEND_VERSION = '5.0.0';
  var SESSION_KEY = 'sm_gh_vault_session_v4';
  var APPEARANCE_CACHE_KEY = 'sm_hub_appearance_cache_v5';

  var FONT_CDN_MAP = {
    Vazirmatn: '',
    Sahel: 'https://cdn.jsdelivr.net/gh/rastikerdar/sahel-font@v3.4.0/dist/font-face.css',
    Shabnam: 'https://cdn.jsdelivr.net/gh/rastikerdar/shabnam-font@v5.0.1/dist/font-face.css',
    Tanha: 'https://cdn.jsdelivr.net/gh/rastikerdar/tanha-font@v0.9/dist/font-face.css',
    Estedad: 'https://cdn.jsdelivr.net/gh/aminabedi68/Estedad@v7.3/dist/font-face.css',
    Tahoma: ''
  };

  var THEME_PRESETS = [
    { id: 'classic_indigo',  name: 'نیلی کلاسیک',     accent: '#4f46e5', accent_2: '#2563eb', header_start: '#1e1b4b', header_end: '#4338ca', hero_start: '#1e3a8a', hero_end: '#0f766e' },
    { id: 'official_emerald',name: 'زمردی رسمی',      accent: '#059669', accent_2: '#0d9488', header_start: '#064e3b', header_end: '#0f766e', hero_start: '#065f46', hero_end: '#1d4ed8' },
    { id: 'ocean_sky',       name: 'اقیانوسی مدرن',   accent: '#0284c7', accent_2: '#2563eb', header_start: '#0c4a6e', header_end: '#0284c7', hero_start: '#0369a1', hero_end: '#0f766e' },
    { id: 'royal_violet',    name: 'سلطنتی بنفش',     accent: '#7c3aed', accent_2: '#9333ea', header_start: '#2e1065', header_end: '#6d28d9', hero_start: '#4c1d95', hero_end: '#be185d' },
    { id: 'warm_amber',      name: 'کهربایی گرم',     accent: '#d97706', accent_2: '#ea580c', header_start: '#78350f', header_end: '#b45309', hero_start: '#9a3412', hero_end: '#d97706' },
    { id: 'ruby_crimson',    name: 'یاقوتی پرانرژی',  accent: '#e11d48', accent_2: '#be123c', header_start: '#4c0519', header_end: '#be123c', hero_start: '#881337', hero_end: '#4338ca' },
    { id: 'minimal_slate',   name: 'گرافیتی مینیمال', accent: '#334155', accent_2: '#475569', header_start: '#0f172a', header_end: '#334155', hero_start: '#1e293b', hero_end: '#0f766e' },
    { id: 'midnight_aurora', name: 'شب‌تاب نئون',     accent: '#6366f1', accent_2: '#06b6d4', header_start: '#090d24', header_end: '#312e81', hero_start: '#1e1b4b', hero_end: '#0e7490' }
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
    base_font_size: 13,
    mobile_scale: 84,
    heading_weight: 900,
    density: 'compact',
    field_size: 'compact',
    radius_style: 'rounded',
    shadow_style: 'soft',
    header_height: 48,
    sidebar_width: 224,
    mob_nav_height: 40,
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
    login_subtitle: 'لطفاً کد ورود اختصاصی خود را وارد کنید',
    login_hint: '🔑 دانش‌آموزان با کد ملی ثبت‌شده و مدیریت با کد مدیریتی وارد می‌شوند.',
    login_btn_text: 'ورود به سامانه ←',
    login_footer_text: '',
    student_welcome_title: 'سلام {name}، خوش آمدید!',
    student_welcome_sub: 'سامانه مورد نظر خود را از منوی سمت راست یا کارت‌های زیر انتخاب کنید.',
    admin_hero_title: 'داشبورد مرکزی پلتفرم جامع هوشمند',
    admin_hero_sub: 'مدیریت دانش‌آموزان، کدهای ورود، سطح دسترسی سامانه‌ها، پوسته و خروجی‌های گزارش.',
    sidebar_modules_label: 'سامانه‌ها'
  };

  var state = {
    sessionToken: '',
    user: null,
    portalConfig: {},
    hubPatch: {},
    appearance: extendObj(DEFAULT_APPEARANCE, {}),
    draftLogoDataUrl: '',
    hubApiVersion: '—',
    hubSchemaVersion: '—',
    todayIran: '',
    modules: [],
    theme: 'light',
    activeSection: '',
    currentModule: null,
    currentAsAdmin: false,
    adminStudents: [],
    deferredPrompt: null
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

  function loadStoredSession() {
    try { state.sessionToken = sessionStorage.getItem(SESSION_KEY) || localStorage.getItem(SESSION_KEY) || ''; }
    catch (e) { state.sessionToken = ''; }
  }

  function saveStoredSession(tok) {
    state.sessionToken = tok || '';
    try {
      if (tok) { sessionStorage.setItem(SESSION_KEY, tok); localStorage.setItem(SESSION_KEY, tok); }
      else { sessionStorage.removeItem(SESSION_KEY); localStorage.removeItem(SESSION_KEY); }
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

  function showAlert(elId, msg, type) {
    var el = $(elId);
    if (!el) return;
    if (!msg) { el.classList.add('hidden'); return; }
    el.className = 'alert alert-' + (type || 'info');
    el.textContent = msg;
    el.classList.remove('hidden');
  }

  function vaultCall(action, payload) {
    var ep = getEndpointConfig();
    if (!ep.configured) return Promise.reject(new Error('NOT_CONFIGURED'));
    var bodyObj = extendObj({ action: action }, payload || {});
    var targetUrl = ep.fnUrl + '?action=' + encodeURIComponent(action);
    var bodyStr = JSON.stringify(bodyObj);

    if (typeof window.fetch === 'function') {
      var headers = {
        'Content-Type': 'application/json',
        'apikey': ep.anonKey,
        'Authorization': 'Bearer ' + ep.anonKey
      };
      if (state.sessionToken) headers['X-Session-Token'] = state.sessionToken;
      return fetch(targetUrl, { method: 'POST', headers: headers, body: bodyStr }).then(function (r) { return r.json(); });
    }

    return new Promise(function (resolve, reject) {
      var xhr = new XMLHttpRequest();
      xhr.open('POST', targetUrl, true);
      xhr.setRequestHeader('Content-Type', 'application/json');
      xhr.setRequestHeader('apikey', ep.anonKey);
      xhr.setRequestHeader('Authorization', 'Bearer ' + ep.anonKey);
      if (state.sessionToken) xhr.setRequestHeader('X-Session-Token', state.sessionToken);
      xhr.onload = function () {
        try { resolve(JSON.parse(xhr.responseText || '{}')); } catch (err) { reject(err); }
      };
      xhr.onerror = function () { reject(new Error('NETWORK_ERROR')); };
      xhr.send(bodyStr);
    });
  }

  // =================================================================
  // ADVANCED THEME, FONT, LAYOUT & TEXTS ENGINE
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
      try { frame.contentWindow.postMessage({ source: 'SM_PORTAL', type: 'set_theme', theme: state.theme }, '*'); } catch (e) {}
    }
  }

  function applyAppearance(rawAp, persistCache) {
    var ap = extendObj(DEFAULT_APPEARANCE, rawAp || {});
    state.appearance = ap;
    state.draftLogoDataUrl = ap.logo_data_url || '';

    if (persistCache) {
      try { localStorage.setItem(APPEARANCE_CACHE_KEY, JSON.stringify(ap)); } catch (e) {}
    }

    // 1. Dynamic Persian Web Font Loading
    var fontLink = $('dynamicFontCss');
    var cdnHref = FONT_CDN_MAP[ap.font_family] || '';
    if (fontLink && fontLink.getAttribute('href') !== cdnHref) {
      fontLink.setAttribute('href', cdnHref);
    }
    var fontStack = (ap.font_family === 'Tahoma')
      ? "Tahoma, 'Segoe UI', sans-serif"
      : ("'" + ap.font_family + "', 'Vazirmatn', Tahoma, sans-serif");

    // 2. Apply CSS Custom Properties
    var rootStyle = document.documentElement.style;
    rootStyle.setProperty('--user-font', fontStack);
    rootStyle.setProperty('--base-font', String(ap.base_font_size || 13) + 'px');
    rootStyle.setProperty('--mobile-scale', String((Number(ap.mobile_scale || 84)) / 100));
    rootStyle.setProperty('--heading-weight', String(ap.heading_weight || 900));
    rootStyle.setProperty('--accent', ap.accent || '#4f46e5');
    rootStyle.setProperty('--accent-2', ap.accent_2 || '#2563eb');
    rootStyle.setProperty('--header-start', ap.header_start || '#1e1b4b');
    rootStyle.setProperty('--header-end', ap.header_end || '#4338ca');
    rootStyle.setProperty('--hero-start', ap.hero_start || '#1e3a8a');
    rootStyle.setProperty('--hero-end', ap.hero_end || '#0f766e');
    rootStyle.setProperty('--hdr-h', String(ap.header_height || 48) + 'px');
    rootStyle.setProperty('--sb-w', String(ap.sidebar_width || 224) + 'px');
    rootStyle.setProperty('--mob-nav-h', String(ap.mob_nav_height || 40) + 'px');
    rootStyle.setProperty('--logo-size', String(ap.logo_size || 34) + 'px');
    rootStyle.setProperty('--logo-radius', String(ap.logo_radius || 11) + 'px');

    // Update browser theme-color meta
    var metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) metaTheme.setAttribute('content', ap.header_start || '#1e1b4b');

    // 3. Body Layout / Density / Field / Radius / Shadow / Mobile Classes
    var b = document.body;
    b.classList.remove('density-compact', 'density-normal', 'density-spacious');
    b.classList.add('density-' + (ap.density || 'compact'));

    b.classList.remove('fields-compact', 'fields-normal', 'fields-large');
    b.classList.add('fields-' + (ap.field_size || 'compact'));

    b.classList.remove('radius-sharp', 'radius-balanced', 'radius-rounded', 'radius-pill');
    b.classList.add('radius-' + (ap.radius_style || 'rounded'));

    b.classList.remove('shadow-flat', 'shadow-soft', 'shadow-elevated');
    b.classList.add('shadow-' + (ap.shadow_style || 'soft'));

    b.classList.toggle('auto-compact-mobile', ap.auto_compact_mobile !== false);
    b.classList.toggle('hide-mob-hero', !!ap.hide_hero_mobile);
    b.classList.toggle('hide-mob-nav', ap.mob_nav_mode === 'drawer_only');

    // 4. Logo & Header Visibility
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

    // 5. All Editable Texts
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
    $('ap_density').value = ap.density || 'compact';
    $('ap_field_size').value = ap.field_size || 'compact';

    $('ap_base_font_size').value = String(ap.base_font_size || 13);
    $('ap_mobile_scale').value = String(ap.mobile_scale || 84);
    $('ap_header_height').value = String(ap.header_height || 48);
    $('ap_sidebar_width').value = String(ap.sidebar_width || 224);
    $('ap_mob_nav_height').value = String(ap.mob_nav_height || 40);
    $('ap_mob_nav_mode').value = ap.mob_nav_mode || 'bar_and_drawer';

    $('ap_auto_compact_mobile').checked = ap.auto_compact_mobile !== false;
    $('ap_hide_hero_mobile').checked = !!ap.hide_hero_mobile;
    $('ap_show_logo').checked = ap.show_logo !== false;
    $('ap_show_install_btn').checked = ap.show_install_btn !== false;
    $('ap_show_theme_btn').checked = ap.show_theme_btn !== false;

    $('ap_logo_size').value = String(ap.logo_size || 34);
    $('ap_logo_radius').value = String(ap.logo_radius || 11);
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
      header_height: Number($('ap_header_height').value || 48),
      sidebar_width: Number($('ap_sidebar_width').value || 224),
      mob_nav_height: Number($('ap_mob_nav_height').value || 40),
      mob_nav_mode: $('ap_mob_nav_mode').value,
      auto_compact_mobile: $('ap_auto_compact_mobile').checked,
      hide_hero_mobile: $('ap_hide_hero_mobile').checked,
      show_logo: $('ap_show_logo').checked,
      show_install_btn: $('ap_show_install_btn').checked,
      show_theme_btn: $('ap_show_theme_btn').checked,
      logo_data_url: state.draftLogoDataUrl || '',
      logo_size: Number($('ap_logo_size').value || 34),
      logo_radius: Number($('ap_logo_radius').value || 11),
      app_name: $('ap_app_name').value.trim() || 'پلتفرم جامع هوشمند',
      login_subtitle: $('ap_login_subtitle').value.trim(),
      login_hint: $('ap_login_hint').value.trim(),
      login_btn_text: $('ap_login_btn_text').value.trim() || 'ورود به سامانه ←',
      login_footer_text: $('ap_login_footer_text').value.trim(),
      student_welcome_title: $('ap_student_welcome_title').value.trim(),
      student_welcome_sub: $('ap_student_welcome_sub').value.trim(),
      admin_hero_title: $('ap_admin_hero_title').value.trim(),
      admin_hero_sub: $('ap_admin_hero_sub').value.trim(),
      sidebar_modules_label: $('ap_sidebar_modules_label').value.trim() || 'سامانه‌ها'
    };
  }

  function applyHubRuntimePatch() {
    var hp = state.hubPatch || {};
    var styleEl = $('hubRuntimeCustomCss');
    if (styleEl) styleEl.textContent = hp.custom_css || '';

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
    var ids = ['secStuHome', 'secModuleHost', 'secAdmDashboard', 'secAdmStudents', 'secAdmAppearance', 'secAdmModules', 'secAdmHubUpdate', 'secAdmSettings'];
    for (var i = 0; i < ids.length; i++) {
      var el = $(ids[i]);
      if (el) el.classList.add('hidden');
    }
    var vp = $('mainViewport');
    if (vp) vp.classList.remove('iframe-mode');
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

  function renderNav() {
    var sb = $('sidebarNav');
    var mob = $('mobileNav');
    if (!sb || !mob || !state.user) return;

    var sbHtml = '';
    var mobHtml = '';
    var modsLbl = (state.appearance && state.appearance.sidebar_modules_label) || 'سامانه‌ها';

    function addNavBtn(id, icon, label, fn) {
      var isAct = (state.activeSection === id);
      sbHtml += '<button type="button" class="nav-item' + (isAct ? ' active' : '') + '" onclick="Portal.closeMobileDrawer();' + fn + '" title="' + escHtml(label) + '">' +
        '<span class="nav-ico">' + escHtml(icon) + '</span><span class="nav-txt">' + escHtml(label) + '</span></button>';
      mobHtml += '<button type="button" class="mob-btn' + (isAct ? ' active' : '') + '" onclick="Portal.closeMobileDrawer();' + fn + '">' +
        '<span>' + escHtml(icon) + '</span><span>' + escHtml(label) + '</span></button>';
    }

    if (state.user.role === 'admin') {
      sbHtml += '<div class="sb-section-lbl">مدیریت مرکزی</div>';
      addNavBtn('adm_dashboard',  '📊', 'داشبورد', "Portal.showAdminTab('dashboard')");
      addNavBtn('adm_students',   '🎓', 'دانش‌آموزان', "Portal.showAdminTab('students')");
      addNavBtn('adm_appearance', '🎨', 'پوسته و ظاهر', "Portal.showAdminTab('appearance')");
      addNavBtn('adm_modules',    '🧩', 'سامانه‌ها', "Portal.showAdminTab('modules')");
      addNavBtn('adm_hubupdate',  '🚀', 'آپدیت و بکاپ', "Portal.showAdminTab('hubupdate')");
      addNavBtn('adm_settings',   '⚙️', 'کد ورود و امنیت', "Portal.showAdminTab('settings')");

      var adminMods = state.modules.filter(function (m) { return m.has_admin_view !== false; });
      if (adminMods.length) {
        sbHtml += '<div class="sb-section-lbl">' + escHtml(modsLbl) + '</div>';
        for (var a = 0; a < adminMods.length; a++) {
          var am = adminMods[a];
          var aid = 'adm_mod_' + am.module_key;
          var isA = (state.activeSection === aid);
          sbHtml += '<button type="button" class="nav-item' + (isA ? ' active' : '') + '" onclick="Portal.closeMobileDrawer();Portal.openModule(\'' + escHtml(am.module_key) + '\', true)" title="' + escHtml(am.title) + '">' +
            '<span class="nav-ico">' + escHtml(am.icon || '📦') + '</span><span class="nav-txt">' + escHtml(am.title) + '</span></button>';
        }
      }
    } else {
      addNavBtn('stu_home', '🏠', 'پیشخوان', "Portal.showStudentHome()");
      sbHtml += '<div class="sb-section-lbl">' + escHtml(modsLbl) + '</div>';
      for (var m = 0; m < state.modules.length; m++) {
        var mod = state.modules[m];
        if (!mod.enabled) continue;
        addNavBtn('mod_' + mod.module_key, mod.icon || '📦', mod.title, "Portal.openModule('" + escHtml(mod.module_key) + "', false)");
      }
    }

    sb.innerHTML = sbHtml;
    mob.innerHTML = mobHtml;
  }

  function renderStudentModulesGrid() {
    var grid = $('stuDynamicModulesGrid');
    if (!grid) return;
    var activeMods = state.modules.filter(function (m) { return m.enabled; });
    var cntPill = $('stuModCountPill');
    if (cntPill) cntPill.textContent = toFa(activeMods.length) + ' سامانه فعال';

    if (!activeMods.length) {
      grid.innerHTML = '<div class="card" style="color:var(--muted);text-align:center;padding:24px">در حال حاضر هیچ سامانه‌ای برای کد ورود شما فعال نشده است.</div>';
      return;
    }
    var html = '';
    for (var i = 0; i < activeMods.length; i++) {
      var m = activeMods[i];
      var th = escHtml(m.color_theme || 'indigo');
      html += '<div class="mod-card mod-strip-' + th + '">' +
        '<div class="mod-card-top">' +
          '<div class="mod-icon-box theme-' + th + '">' + escHtml(m.icon || '📦') + '</div>' +
          '<div>' +
            '<div class="mod-title">' + escHtml(m.title) + '</div>' +
            '<div class="mod-desc">' + escHtml(m.subtitle || 'برای ورود و استفاده از امکانات این سامانه کلیک کنید.') + '</div>' +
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

  function updateHeaderAndSidebar() {
    if (!state.user) return;
    document.body.classList.toggle('role-admin', state.user.role === 'admin');
    document.body.classList.toggle('role-student', state.user.role === 'student');

    $('sbUserName').textContent = state.user.display_name || state.user.username;
    $('sbUserMeta').textContent = state.user.role === 'admin'
      ? 'مدیر کل پلتفرم'
      : (toFa(state.user.nationalId || state.user.username) + (state.user.grade ? (' • ' + state.user.grade) : ''));
    $('sbAvatar').textContent = state.user.role === 'admin' ? '👑' : '🎓';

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
    $('bootSubMsg').textContent = msg || 'ارتباط با سرور برقرار نشد. لطفاً اتصال اینترنت خود را بررسی کرده و دوباره تلاش کنید.';
    if ($('bootRetryBox')) $('bootRetryBox').classList.remove('hidden');
  }

  function bootstrap(retryCount) {
    var attempt = typeof retryCount === 'number' ? retryCount : 0;
    if ($('bootRetryBox')) $('bootRetryBox').classList.add('hidden');
    $('bootSubMsg').textContent = 'در حال بارگذاری...';

    if (attempt === 0) {
      // Apply cached appearance instantly for zero-flicker boot!
      try {
        var cachedAp = JSON.parse(localStorage.getItem(APPEARANCE_CACHE_KEY) || 'null');
        if (cachedAp && typeof cachedAp === 'object') applyAppearance(cachedAp, false);
        else applyAppearance(DEFAULT_APPEARANCE, false);
      } catch (e) { applyAppearance(DEFAULT_APPEARANCE, false); }

      var savedTheme = '';
      try { savedTheme = localStorage.getItem('sm_portal_theme') || ''; } catch (e) {}
      applyTheme(savedTheme || resolveDefaultThemeMode(state.appearance.default_mode), true);
      loadStoredSession();
    }

    var ep = getEndpointConfig();
    if (!ep.configured) {
      showBootFailure('تنظیمات اتصال سامانه در فایل config.js تکمیل نشده است.');
      return;
    }

    vaultCall('status', {}).then(function (res) {
      if (!res || !res.ok) {
        if (attempt < 1) { setTimeout(function () { bootstrap(attempt + 1); }, 1200); return; }
        showBootFailure((res && res.error) || 'پاسخ مناسبی از سرور دریافت نشد.');
        return;
      }
      state.portalConfig = res.portal_config || {};
      state.hubPatch = res.hub_patch || {};
      state.hubApiVersion = res.hub_api_version || '—';
      state.hubSchemaVersion = res.hub_schema_version || '—';
      state.todayIran = res.today_iran || '';
      state.modules = Array.isArray(res.modules) ? res.modules : [];
      state.user = res.authenticated ? res.user : null;
      if (!res.authenticated && state.sessionToken) saveStoredSession('');

      // Apply server appearance globally
      var serverAp = (res.hub_appearance && typeof res.hub_appearance === 'object') ? res.hub_appearance : {};
      if (!serverAp.app_name && state.portalConfig.app_name) serverAp.app_name = state.portalConfig.app_name;
      applyAppearance(serverAp, true);

      // Respect user's manual toggle if set, else server's default_mode
      var userThemeChoice = '';
      try { userThemeChoice = localStorage.getItem('sm_portal_theme') || ''; } catch (e) {}
      if (!userThemeChoice) {
        applyTheme(resolveDefaultThemeMode(state.appearance.default_mode), true);
      }

      if (state.hubPatch.maintenance_mode && state.user && state.user.role !== 'admin') {
        saveStoredSession('');
        state.user = null;
      }

      $('viewBoot').classList.add('hidden');
      applyHubRuntimePatch();
      updateHeaderAndSidebar();

      if (!state.user) {
        $('viewShell').classList.add('hidden');
        $('viewAuth').classList.remove('hidden');
        var inp = $('accessCodeInput');
        if (inp) { inp.value = ''; setTimeout(function () { inp.focus(); }, 80); }
      } else {
        $('viewAuth').classList.add('hidden');
        $('viewShell').classList.remove('hidden');
        if (state.user.role === 'admin') Portal.showAdminTab('dashboard');
        else Portal.showStudentHome();
      }
    }).catch(function () {
      if (attempt < 1) { setTimeout(function () { bootstrap(attempt + 1); }, 1500); return; }
      showBootFailure('ارتباط با سرور برقرار نشد. لطفاً اتصال اینترنت را بررسی کرده و دوباره تلاش کنید.');
    });
  }

  window.addEventListener('message', function (ev) {
    var frame = $('moduleIframe');
    if (!frame || ev.source !== frame.contentWindow) return;
    var msg = ev.data || {};
    if (msg.source !== 'SM_CLOUD_BRIDGE') return;

    var badge = $('iframeSyncBadge');
    if (msg.type === 'module_ready') {
      if (badge) { badge.className = 'pill pill-green hide-xs'; badge.textContent = '✓ آماده (' + (msg.payload.version || '') + ')'; }
      return;
    }
    if (msg.type === 'sync_status' && msg.payload.status === 'pending') {
      if (badge) { badge.className = 'pill pill-amber hide-xs'; badge.textContent = '⏳ ذخیره...'; }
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

  // =================================================================
  // FILTERED STUDENTS & WORD / PDF / EXCEL EXPORTS
  // =================================================================
  function getFilteredStudents() {
    var q = ($('admSearchStu') ? $('admSearchStu').value : '').trim().toLowerCase();
    var qEn = toEn(q);
    var g = $('admFilterGrade') ? $('admFilterGrade').value : '';
    var maj = $('admFilterMajor') ? $('admFilterMajor').value : '';
    var st = $('admFilterStatus') ? $('admFilterStatus').value : '';

    return state.adminStudents.filter(function (s) {
      if (g && s.grade !== g) return false;
      if (maj && s.major !== maj) return false;
      if (st === 'active' && !s.is_active) return false;
      if (st === 'locked' && s.is_active) return false;
      if (q) {
        var hay = (
          (s.firstName || '') + ' ' + (s.lastName || '') + ' ' + (s.fatherName || '') + ' ' +
          (s.nationalId || '') + ' ' + (s.studentMobile || '') + ' ' + (s.parentMobile || '') + ' ' +
          (s.address || '') + ' ' + (s.className || '') + ' ' + (s.notes || '')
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
      if (allowed[m.module_key] !== false) names.push(m.title);
    }
    return names.length ? names.join('، ') : 'هیچ سامانه‌ای فعال نیست';
  }

  function buildExportTableHtml(rows, titleText) {
    var trs = '';
    for (var i = 0; i < rows.length; i++) {
      var s = rows[i];
      var bg = (i % 2 === 1) ? '#f8fafc' : '#ffffff';
      trs += '<tr style="background:' + bg + '">' +
        '<td>' + toFa(i + 1) + '</td>' +
        '<td style="font-weight:bold;mso-number-format:\'\\@\'">' + escHtml(toFa(s.nationalId || '—')) + '</td>' +
        '<td>' + escHtml(s.firstName || '—') + '</td>' +
        '<td>' + escHtml(s.lastName || '—') + '</td>' +
        '<td>' + escHtml(s.fatherName || '—') + '</td>' +
        '<td>' + escHtml(toFa(s.birthDate || '—')) + '</td>' +
        '<td>' + escHtml(s.grade || '—') + '</td>' +
        '<td>' + escHtml(s.major || '—') + '</td>' +
        '<td>' + escHtml(toFa(s.className || '—')) + '</td>' +
        '<td style="mso-number-format:\'\\@\'">' + escHtml(toFa(s.studentMobile || '—')) + '</td>' +
        '<td style="mso-number-format:\'\\@\'">' + escHtml(toFa(s.parentMobile || '—')) + '</td>' +
        '<td>' + escHtml(s.address || '—') + '</td>' +
        '<td>' + escHtml(toFa(s.gpa || '—')) + '</td>' +
        '<td>' + escHtml(formatAllowedModulesText(s)) + '</td>' +
        '<td>' + (s.is_active ? 'فعال' : 'مسدود') + '</td>' +
        '<td>' + escHtml(s.notes || '—') + '</td>' +
      '</tr>';
    }
    return '<!DOCTYPE html><html lang="fa" dir="rtl"><head><meta charset="UTF-8"><title>' + escHtml(titleText) + '</title>' +
      '<style>@page{size:A4 landscape;margin:12mm}body{font-family:"Vazirmatn",Tahoma,Arial,sans-serif;direction:rtl;background:#fff;color:#0f172a;margin:0;padding:16px;font-size:11.5px}h1{margin:0 0 6px;font-size:16px;color:#1e1b4b;text-align:center}.meta{text-align:center;font-size:11px;color:#475569;margin-bottom:14px}table{width:100%;border-collapse:collapse}th,td{border:1px solid #cbd5e1;padding:6px 7px;text-align:right;vertical-align:middle;line-height:1.6}th{background:#1e1b4b;color:#fff;font-weight:bold;font-size:11px;white-space:nowrap}</style></head><body>' +
      '<h1>' + escHtml(titleText) + '</h1><div class="meta">تعداد پرونده‌ها: ' + toFa(rows.length) + ' نفر • تاریخ تهیه گزارش: ' + escHtml(state.todayIran || '') + '</div>' +
      '<table><thead><tr><th>ردیف</th><th>کد ملی (کد ورود)</th><th>نام</th><th>نام خانوادگی</th><th>نام پدر</th><th>تاریخ تولد</th><th>پایه</th><th>رشته</th><th>کلاس</th><th>تماس دانش‌آموز</th><th>تماس ولی</th><th>محل سکونت / آدرس</th><th>معدل</th><th>سامانه‌های مجاز</th><th>وضعیت</th><th>یادداشت</th></tr></thead><tbody>' + trs + '</tbody></table></body></html>';
  }

  function buildSingleStudentCardHtml(s) {
    var fullName = ((s.firstName || '') + ' ' + (s.lastName || '')).trim() || s.nationalId;
    var rows = [
      ['کد ملی (کد ورود)', toFa(s.nationalId || '—')],
      ['نام و نام خانوادگی', fullName],
      ['نام پدر', s.fatherName || '—'],
      ['تاریخ تولد (شمسی)', toFa(s.birthDate || '—')],
      ['پایه تحصیلی', s.grade || '—'],
      ['رشته تحصیلی', s.major || '—'],
      ['کلاس / شعبه', toFa(s.className || '—')],
      ['شماره تماس دانش‌آموز', toFa(s.studentMobile || '—')],
      ['شماره تماس ولی', toFa(s.parentMobile || '—')],
      ['محل سکونت / آدرس', s.address || '—'],
      ['معدل / وضعیت تحصیلی', toFa(s.gpa || '—')],
      ['وضعیت کد ورود', s.is_active ? 'فعال' : 'مسدود'],
      ['سامانه‌های مجاز', formatAllowedModulesText(s)],
      ['تاریخ ثبت در سامانه', s.created_at || '—'],
      ['آخرین ورود', s.last_login_at || 'هنوز وارد نشده'],
      ['توضیحات و یادداشت', s.notes || '—']
    ];
    var trs = '';
    for (var i = 0; i < rows.length; i++) {
      trs += '<tr><th style="width:32%;background:#f1f5f9;color:#1e293b">' + escHtml(rows[i][0]) + '</th><td>' + escHtml(rows[i][1]) + '</td></tr>';
    }
    return '<!DOCTYPE html><html lang="fa" dir="rtl"><head><meta charset="UTF-8"><title>پرونده ' + escHtml(fullName) + '</title>' +
      '<style>@page{size:A4 portrait;margin:16mm}body{font-family:"Vazirmatn",Tahoma,Arial,sans-serif;direction:rtl;background:#fff;color:#0f172a;padding:20px;font-size:13px}.box{max-width:740px;margin:0 auto;border:2px solid #1e1b4b;border-radius:14px;padding:22px}h1{margin:0 0 6px;font-size:18px;color:#1e1b4b;text-align:center}.sub{text-align:center;font-size:12px;color:#64748b;margin-bottom:16px}table{width:100%;border-collapse:collapse}th,td{border:1px solid #cbd5e1;padding:9px 12px;text-align:right;line-height:1.75}</style></head><body><div class="box">' +
      '<h1>پرونده مشخصات دانش‌آموز</h1><div class="sub">' + escHtml((state.appearance && state.appearance.app_name) || 'پلتفرم جامع هوشمند') + ' • ' + escHtml(state.todayIran || '') + '</div>' +
      '<table><tbody>' + trs + '</tbody></table></div></body></html>';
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

  function openPrintPdfWindow(htmlContent) {
    var win = window.open('', '_blank', 'width=1050,height=740');
    if (!win) {
      alert('مرورگر شما پنجره چاپ را مسدود کرده است. لطفاً اجازه Pop-up را برای این سایت فعال کنید.');
      return;
    }
    win.document.open();
    win.document.write(htmlContent);
    win.document.close();
    win.focus();
    setTimeout(function () { try { win.print(); } catch (e) {} }, 350);
  }

  // =================================================================
  // PUBLIC PORTAL CONTROLLER
  // =================================================================
  window.Portal = {
    retryBoot: function () { bootstrap(0); },
    toggleTheme: function () { applyTheme(state.theme === 'dark' ? 'light' : 'dark', false); },

    toggleMobileDrawer: function () {
      var sb = $('rightSidebar');
      var bd = $('mobileDrawerBackdrop');
      if (!sb || !bd) return;
      var open = !sb.classList.contains('drawer-open');
      sb.classList.toggle('drawer-open', open);
      bd.classList.toggle('open', open);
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

    installPwa: function () {
      if (state.deferredPrompt) {
        state.deferredPrompt.prompt();
        state.deferredPrompt.userChoice.then(function () { state.deferredPrompt = null; });
      } else {
        $('pwaModal').classList.remove('hidden');
      }
    },

    closePwaModal: function () { $('pwaModal').classList.add('hidden'); },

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
        saveStoredSession(res.session_token || '');
        showAlert('authAlert', '');
        bootstrap(0);
      }).catch(function () {
        if (btn) btn.disabled = false;
        showAlert('authAlert', 'خطا در برقراری ارتباط با سرور.', 'err');
      });
    },

    logout: function () {
      Portal.closeMobileDrawer();
      saveStoredSession('');
      state.user = null;
      $('moduleIframe').removeAttribute('srcdoc');
      $('moduleIframe').src = 'about:blank';
      bootstrap(0);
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

      var mTitle = mod ? ((mod.icon || '📦') + ' ' + mod.title) : moduleKey;
      $('iframeTitle').textContent = asAdmin ? ('مدیریت: ' + mTitle) : mTitle;
      $('iframeSyncBadge').className = 'pill pill-indigo hide-xs';
      $('iframeSyncBadge').textContent = '⏳ بارگذاری...';
      renderNav();

      var baseHref = window.location.href.replace(/[^\/]*(\?.*)?$/, '');
      vaultCall('module_open', {
        module_key: moduleKey,
        as_admin: !!asAdmin,
        theme: state.theme,
        portal_base_url: baseHref
      }).then(function (res) {
        if (!res || !res.ok) {
          $('iframeSyncBadge').className = 'pill pill-rose hide-xs';
          $('iframeSyncBadge').textContent = '⚠️ خطا';
          $('moduleIframe').srcdoc = '<div dir="rtl" style="font-family:Tahoma;padding:30px;text-align:center;color:#991b1b">' + escHtml((res && res.error) || 'خطای دسترسی') + '</div>';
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
        frame.contentWindow.postMessage({ source: 'SM_PORTAL', type: 'force_sync' }, '*');
      }
    },

    // =================================================================
    // ADMIN TABS & APPEARANCE STUDIO
    // =================================================================
    showAdminTab: function (tab) {
      Portal.closeMobileDrawer();
      hideAllSections();
      state.activeSection = 'adm_' + tab;
      renderNav();
      if (tab === 'dashboard') { $('secAdmDashboard').classList.remove('hidden'); Portal.loadAdminOverview(); }
      else if (tab === 'students') { $('secAdmStudents').classList.remove('hidden'); Portal.loadAdminStudents(); }
      else if (tab === 'appearance') { $('secAdmAppearance').classList.remove('hidden'); populateAppearanceForm(); }
      else if (tab === 'modules') { $('secAdmModules').classList.remove('hidden'); Portal.loadAdminModules(); }
      else if (tab === 'hubupdate') { $('secAdmHubUpdate').classList.remove('hidden'); Portal.loadAdminOverview(); }
      else if (tab === 'settings') { $('secAdmSettings').classList.remove('hidden'); Portal.loadAdminOverview(); Portal.loadAdminAudit(); }
    },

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
      applyAppearance(draft, false);
      renderNav();
      if (applyDefaultModeNow) {
        applyTheme(resolveDefaultThemeMode(draft.default_mode), true);
      }
    },

    saveAppearance: function () {
      var payload = collectAppearanceForm();
      showAlert('apAlert', 'در حال ذخیره پوسته و ظاهر برای تمام کاربران...', 'info');
      vaultCall('admin_appearance_save', { appearance: payload }).then(function (res) {
        if (!res || !res.ok) { showAlert('apAlert', (res && res.error) || 'خطا در ذخیره پوسته', 'err'); return; }
        applyAppearance(res.hub_appearance || payload, true);
        renderNav();
        showAlert('apAlert', '✓ ' + res.message, 'ok');
      }).catch(function () {
        showAlert('apAlert', 'خطا در ارتباط با سرور.', 'err');
      });
    },

    resetAppearance: function () {
      if (!confirm('آیا مطمئن هستید که می‌خواهید کل تنظیمات پوسته، فونت، رنگ‌ها و نوشته‌ها به حالت پیش‌فرض برگردد؟')) return;
      showAlert('apAlert', 'در حال بازگردانی تنظیمات پیش‌فرض...', 'info');
      vaultCall('admin_appearance_reset', {}).then(function (res) {
        if (!res || !res.ok) { showAlert('apAlert', (res && res.error) || 'خطا در بازگردانی', 'err'); return; }
        applyAppearance(DEFAULT_APPEARANCE, true);
        populateAppearanceForm();
        applyTheme('light', false);
        renderNav();
        showAlert('apAlert', '✓ ' + res.message, 'ok');
      });
    },

    loadAdminOverview: function () {
      vaultCall('admin_overview', {}).then(function (res) {
        if (!res.ok) return;
        state.modules = Array.isArray(res.modules) ? res.modules : [];
        state.hubPatch = res.hub_patch || {};
        state.hubApiVersion = res.hub_api_version || '—';
        state.hubSchemaVersion = res.hub_schema_version || '—';
        if (res.today_iran) state.todayIran = res.today_iran;
        if (res.hub_appearance && typeof res.hub_appearance === 'object' && Object.keys(res.hub_appearance).length) {
          applyAppearance(res.hub_appearance, true);
        }
        renderNav();

        $('kpiStuTotal').textContent = toFa(res.kpis.total_students) + ' نفر';
        $('kpiStuActive').textContent = toFa(res.kpis.active_students) + ' کد';
        $('kpiModTotal').textContent = toFa(res.kpis.total_modules) + ' سامانه';
        $('kpiRecTotal').textContent = toFa(res.kpis.total_records) + ' پرونده';

        var counts = res.module_counts || {};
        var launchHtml = '';
        for (var i = 0; i < state.modules.length; i++) {
          var m = state.modules[i];
          var th = escHtml(m.color_theme || 'indigo');
          var cnt = counts[m.module_key] || 0;
          launchHtml += '<div class="mod-card mod-strip-' + th + '">' +
            '<div class="mod-card-top">' +
              '<div class="mod-icon-box theme-' + th + '">' + escHtml(m.icon || '📦') + '</div>' +
              '<div style="min-width:0">' +
                '<div class="mod-title">' + escHtml(m.title) + '</div>' +
                '<div class="mod-desc">نسخه <b>' + escHtml(m.version) + '</b> • ' + toFa(cnt) + ' پرونده</div>' +
              '</div>' +
            '</div>' +
            '<div class="mod-footer">' +
              (m.enabled ? '<span class="pill pill-green">فعال</span>' : '<span class="pill pill-rose">مخفی</span>') +
              (m.has_admin_view ? '<button type="button" class="btn ' + colorBtnClass(m.color_theme) + ' btn-sm" onclick="Portal.openModule(\'' + escHtml(m.module_key) + '\', true)">پنل مدیریت ←</button>' : '<span style="font-size:0.85em;color:var(--muted)">فقط دانش‌آموز</span>') +
            '</div>' +
          '</div>';
        }
        $('admModulesLaunchGrid').innerHTML = launchHtml || '<div style="color:var(--muted)">هنوز سامانه‌ای متصل نشده است.</div>';

        var sec = res.security || {};
        $('admSecuritySummary').innerHTML =
          '<div>• رمزنگاری: <span class="pill pill-green">AES-256-GCM فعال</span></div>' +
          '<div>• کد مدیریت: ' + (sec.admin_code_customized ? '<span class="pill pill-green">شخصی‌سازی شده ✓</span>' : '<span class="pill pill-amber">پیش‌فرض (توصیه به تغییر)</span>') + '</div>' +
          '<div>• قفل دامنه: ' + (sec.domain_lock ? '<span class="pill pill-green">فعال</span>' : '<span class="pill pill-amber">غیرفعال</span>') + '</div>';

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
        $('hubVerSchema').textContent = 'Schema v' + state.hubSchemaVersion;
        $('hubVerPatch').textContent = state.hubPatch.patch_version || 'بدون پچ';

        $('hpAnnText').value = state.hubPatch.announcement_text || '';
        $('hpAnnType').value = state.hubPatch.announcement_type || 'info';
        $('hpVer').value = state.hubPatch.patch_version || '';
        $('hpCss').value = state.hubPatch.custom_css || '';
        $('hpMaint').checked = !!state.hubPatch.maintenance_mode;
      });
    },

    // =================================================================
    // ADMIN: STUDENTS CRUD, PER-CODE ACCESS & EXPORTS
    // =================================================================
    loadAdminStudents: function () {
      vaultCall('admin_students', {}).then(function (res) {
        if (!res.ok) return;
        state.modules = Array.isArray(res.modules) ? res.modules : state.modules;
        state.adminStudents = res.students || [];
        Portal.renderAdminStudents();
      });
    },

    renderAdminStudents: function () {
      var rows = getFilteredStudents();
      if ($('admStuCountInfo')) $('admStuCountInfo').textContent = 'نمایش ' + toFa(rows.length) + ' پرونده از ' + toFa(state.adminStudents.length) + ' دانش‌آموز';

      var tbody = $('admStudentsTbody');
      if (!rows.length) {
        tbody.innerHTML = '<tr><td colspan="7" style="text-align:center;color:var(--muted);padding:24px">هنوز دانش‌آموزی ثبت نشده یا با فیلتر شما مطابقت ندارد.</td></tr>';
        return;
      }

      var html = '';
      for (var i = 0; i < rows.length; i++) {
        var s = rows[i];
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
            (isOn ? '✓ ' : '✕ ') + escHtml(mod.icon || '') + ' ' + escHtml(mod.title) +
          '</button>';
        }

        html += '<tr>' +
          '<td><b>' + escHtml(fullName) + '</b><div style="font-size:0.85em;color:var(--muted);margin-top:2px">' + escHtml(fatherTxt + birthTxt || '—') + '</div></td>' +
          '<td><code dir="ltr" style="font-weight:900;background:var(--accent-soft);color:var(--accent);padding:2px 7px;border-radius:7px">' + escHtml(toFa(s.nationalId)) + '</code>' +
            '<div style="font-size:0.78em;color:var(--muted);margin-top:3px">' + (s.last_login_at ? ('ورود: ' + escHtml(s.last_login_at)) : 'هنوز وارد نشده') + '</div></td>' +
          '<td>' + escHtml(s.grade || '—') + '<div style="font-size:0.85em;color:var(--muted)">' + escHtml((s.major || '—') + (s.className ? (' • کلاس ' + toFa(s.className)) : '')) + '</div></td>' +
          '<td style="font-size:0.88em;max-width:180px">' +
            '<div>📱 ' + escHtml(toFa(s.studentMobile || '—')) + (s.parentMobile ? (' | ولی: ' + escHtml(toFa(s.parentMobile))) : '') + '</div>' +
            '<div style="color:var(--muted);margin-top:2px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis" title="' + escHtml(s.address || '') + '">📍 ' + escHtml(s.address || '—') + '</div></td>' +
          '<td style="max-width:240px">' + (modChips || '<span style="color:var(--muted)">—</span>') + '</td>' +
          '<td>' + (s.is_active ? '<span class="pill pill-green">فعال</span>' : '<span class="pill pill-rose">مسدود</span>') + '</td>' +
          '<td style="white-space:nowrap">' +
            '<button type="button" class="btn btn-primary btn-sm" onclick="Portal.openStudentModal(' + s.id + ')">✏️</button> ' +
            '<button type="button" class="btn btn-word btn-sm" onclick="Portal.exportSingleStudent(' + s.id + ', \'word\')" title="ورد">📘</button> ' +
            '<button type="button" class="btn btn-pdf btn-sm" onclick="Portal.exportSingleStudent(' + s.id + ', \'pdf\')" title="پی‌دی‌اف">📕</button> ' +
            '<button type="button" class="btn btn-amber btn-sm" onclick="Portal.adminStudentToggle(' + s.id + ')">' + (s.is_active ? 'قفل' : 'باز') + '</button> ' +
            '<button type="button" class="btn btn-rose btn-sm" onclick="Portal.adminStudentDelete(' + s.id + ')">حذف</button>' +
          '</td></tr>';
      }
      tbody.innerHTML = html;
    },

    openStudentModal: function (uid) {
      showAlert('stuModalAlert', '');
      var stu = uid ? findStudent(uid) : null;
      $('sm_userId').value = stu ? String(stu.id) : '0';
      $('stuModalTitle').textContent = stu
        ? ('✏️ ویرایش پرونده: ' + (((stu.firstName || '') + ' ' + (stu.lastName || '')).trim() || stu.nationalId))
        : '➕ ثبت دانش‌آموز و کد ملی جدید';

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
      $('sm_className').value = stu ? (stu.className || '') : '';
      $('sm_address').value = stu ? (stu.address || '') : '';
      $('sm_gpa').value = stu ? (stu.gpa || '') : '';
      $('sm_notes').value = stu ? (stu.notes || '') : '';

      var allowed = (stu && stu.allowed_modules) ? stu.allowed_modules : {};
      var box = $('sm_modulesAccessBox');
      var mHtml = '';
      for (var i = 0; i < state.modules.length; i++) {
        var m = state.modules[i];
        var chk = stu ? (allowed[m.module_key] !== false) : true;
        mHtml += '<label class="mod-access-chip"><input type="checkbox" class="sm-mod-chk" data-mkey="' + escHtml(m.module_key) + '"' + (chk ? ' checked' : '') + '><span>' + escHtml(m.icon || '📦') + ' ' + escHtml(m.title) + '</span></label>';
      }
      box.innerHTML = mHtml || '<span style="color:var(--muted)">هیچ سامانه‌ای ثبت نشده است.</span>';

      $('studentModal').classList.remove('hidden');
      setTimeout(function () { $('sm_nationalId').focus(); }, 60);
    },

    closeStudentModal: function () { $('studentModal').classList.add('hidden'); },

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
        className: $('sm_className').value.trim(),
        address: $('sm_address').value.trim(),
        gpa: $('sm_gpa').value.trim(),
        notes: $('sm_notes').value.trim(),
        allowed_modules: allowedMap
      };

      showAlert('stuModalAlert', 'در حال ذخیره پرونده...', 'info');
      vaultCall('admin_student_save', payload).then(function (res) {
        if (!res || !res.ok) { showAlert('stuModalAlert', (res && res.error) || 'خطا در ذخیره پرونده.', 'err'); return; }
        Portal.closeStudentModal();
        showAlert('admStuAlert', '✓ ' + res.message, 'ok');
        if (state.activeSection === 'adm_students') Portal.loadAdminStudents();
        else Portal.showAdminTab('students');
      }).catch(function () {
        showAlert('stuModalAlert', 'خطا در ارتباط با سرور.', 'err');
      });
    },

    toggleStudentModule: function (uid, moduleKey, nextAllowed) {
      vaultCall('admin_student_toggle_module', { user_id: uid, module_key: moduleKey, allowed: !!nextAllowed }).then(function (res) {
        if (!res || !res.ok) { showAlert('admStuAlert', (res && res.error) || 'خطا در تغییر دسترسی', 'err'); return; }
        var stu = findStudent(uid);
        if (stu) {
          if (!stu.allowed_modules) stu.allowed_modules = {};
          stu.allowed_modules[moduleKey] = !!nextAllowed;
          Portal.renderAdminStudents();
        }
      });
    },

    adminStudentToggle: function (uid) {
      vaultCall('admin_student_action', { sub_action: 'toggle_active', user_id: uid }).then(function (res) {
        if (!res.ok) { showAlert('admStuAlert', res.error, 'err'); return; }
        Portal.loadAdminStudents();
      });
    },

    adminStudentDelete: function (uid) {
      if (!confirm('آیا از حذف کامل این دانش‌آموز، کد ورود و تمام داده‌های او مطمئن هستید؟')) return;
      vaultCall('admin_student_action', { sub_action: 'delete', user_id: uid }).then(function (res) {
        showAlert('admStuAlert', res.ok ? res.message : res.error, res.ok ? 'ok' : 'err');
        Portal.loadAdminStudents();
      });
    },

    exportStudents: function (format) {
      var rows = getFilteredStudents();
      if (!rows.length) { showAlert('admStuAlert', 'هیچ دانش‌آموزی برای خروجی گرفتن وجود ندارد.', 'warn'); return; }
      var html = buildExportTableHtml(rows, 'فهرست مشخصات و کدهای ورود دانش‌آموزان');
      if (format === 'excel') { downloadFile('Students_List.xls', html, 'application/vnd.ms-excel;charset=utf-8'); showAlert('admStuAlert', '✓ فایل اکسل (.xls) دانلود شد.', 'ok'); }
      else if (format === 'word') { downloadFile('Students_List.doc', html, 'application/msword;charset=utf-8'); showAlert('admStuAlert', '✓ فایل ورد (.doc) دانلود شد.', 'ok'); }
      else if (format === 'pdf') { openPrintPdfWindow(html); }
    },

    exportSingleStudent: function (uid, format) {
      var s = findStudent(uid);
      if (!s) return;
      var html = buildSingleStudentCardHtml(s);
      var fname = 'Student_' + (s.nationalId || s.id);
      if (format === 'word') downloadFile(fname + '.doc', html, 'application/msword;charset=utf-8');
      else openPrintPdfWindow(html);
    },

    // =================================================================
    // ADMIN: MODULES REGISTRY, UPDATER, HUB PATCH, BACKUP & CODES
    // =================================================================
    loadAdminModules: function () {
      vaultCall('admin_vault_list_modules', {}).then(function (res) {
        if (!res.ok) return;
        state.modules = Array.isArray(res.modules) ? res.modules : [];
        renderNav();

        var html = '';
        var selOpts = '';
        for (var i = 0; i < state.modules.length; i++) {
          var m = state.modules[i];
          var th = escHtml(m.color_theme || 'indigo');
          var kb = Math.round((m.orig_bytes || 0) / 1024);
          selOpts += '<option value="' + escHtml(m.module_key) + '">' + escHtml((m.icon || '📦') + ' ' + m.title + ' (' + m.module_key + ')') + '</option>';

          html += '<div class="mod-card mod-strip-' + th + '">' +
            '<div class="mod-card-top">' +
              '<div class="mod-icon-box theme-' + th + '">' + escHtml(m.icon || '📦') + '</div>' +
              '<div style="flex:1;min-width:0">' +
                '<div class="mod-title">' + escHtml(m.title) + ' <code dir="ltr" style="font-size:0.82em;color:var(--muted)">(' + escHtml(m.module_key) + ')</code></div>' +
                '<div class="mod-desc" style="margin-bottom:5px">' + escHtml(m.subtitle || '—') + '</div>' +
                '<div style="font-size:0.88em;line-height:1.85">' +
                  (m.is_starter ? '<span class="pill pill-amber">آماده آپلود فایل کامل</span> ' : '<span class="pill pill-green">نصب کامل ✓</span> ') +
                  (m.enabled ? '<span class="pill pill-green">فعال</span>' : '<span class="pill pill-rose">غیرفعال</span>') +
                  '<br>نسخه: <b>' + escHtml(m.version) + '</b> • حجم: <b>' + toFa(kb) + ' KB</b> • ترتیب: <b>' + toFa(m.sort_order) + '</b>' +
                '</div>' +
              '</div>' +
            '</div>' +
            '<div class="mod-footer" style="justify-content:flex-end">' +
              '<button type="button" class="btn btn-soft btn-sm" onclick="Portal.toggleModuleEnabled(\'' + escHtml(m.module_key) + '\', ' + (!m.enabled) + ')">' + (m.enabled ? 'مخفی' : 'فعال') + '</button>' +
              '<button type="button" class="btn btn-soft btn-sm" onclick="Portal.renameModuleQuick(\'' + escHtml(m.module_key) + '\')">✏️</button>' +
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
            rHtml += '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;padding:8px 0;border-bottom:1px solid var(--border)">' +
              '<div><b>' + escHtml(r.module_key) + ' — نسخه ' + escHtml(r.version) + '</b><div style="font-size:0.85em;color:var(--muted)">' + escHtml(r.packed_at) + ' (' + toFa(r.size_kb) + ' KB)</div></div>' +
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

    renameModuleQuick: function (mk) {
      var mod = findModule(mk);
      if (!mod) return;
      var newTitle = prompt('عنوان فارسی جدید سامانه را وارد کنید:', mod.title);
      if (!newTitle) return;
      var newOrder = prompt('عدد ترتیب نمایش در منو:', String(mod.sort_order));
      vaultCall('admin_module_update_meta', { module_key: mk, title: newTitle.trim(), sort_order: Number(newOrder || mod.sort_order) }).then(function (res) {
        showAlert('modAlert', res.ok ? res.message : res.error, res.ok ? 'ok' : 'err');
        if (res.ok) Portal.loadAdminModules();
      });
    },

    deleteModule: function (mk, title) {
      if (!confirm('آیا از حذف کامل سامانه «' + title + '» مطمئن هستید؟')) return;
      var vp = prompt('رمز اختصاصی گاوصندوق را وارد کنید:');
      if (!vp) return;
      vaultCall('admin_module_delete', { module_key: mk, vault_password: vp }).then(function (res) {
        showAlert('modAlert', res.ok ? res.message : res.error, res.ok ? 'ok' : 'err');
        if (res.ok) Portal.loadAdminModules();
      });
    },

    createNewModule: function (ev) {
      ev.preventDefault();
      var hideRaw = ($('fm_hide').value || '').trim();
      var hideArr = hideRaw ? hideRaw.split(/[,\s،]+/).filter(Boolean) : [];
      var basePayload = {
        module_key: $('newModKey').value.trim().toLowerCase(),
        title: $('newModTitle').value.trim(),
        subtitle: $('newModSub').value.trim(),
        icon: $('newModIcon').value.trim() || '📦',
        color_theme: $('newModColor').value,
        sort_order: Number($('newModOrder').value || 10),
        version: $('newModVer').value.trim(),
        has_admin_view: $('newModHasAdm').checked,
        vault_password: $('newModVaultPass').value,
        hide_for_student: hideArr
      };

      function sendCreate(extra) {
        showAlert('modAlert', 'در حال ثبت و رمزنگاری سامانه جدید...', 'info');
        vaultCall('admin_module_create', extendObj(basePayload, extra || {})).then(function (res) {
          if (!res.ok) { showAlert('modAlert', res.error || 'خطا در اتصال سامانه جدید', 'err'); return; }
          $('newModKey').value = ''; $('newModTitle').value = ''; $('newModSub').value = '';
          $('newModVer').value = ''; $('newModVaultPass').value = ''; $('newModFile').value = '';
          showAlert('modAlert', '✓ ' + res.message, 'ok');
          Portal.loadAdminModules();
        }).catch(function () { showAlert('modAlert', 'خطا در ارتباط با سرور.', 'err'); });
      }

      var fi = $('newModFile');
      if (fi.files && fi.files[0]) {
        var file = fi.files[0];
        var reader = new FileReader();
        reader.onload = function (e) { sendCreate({ file_name: file.name, file_content: String(e.target.result || '') }); };
        reader.readAsText(file, 'UTF-8');
      } else { sendCreate({}); }
    },

    uploadModuleToVault: function (ev) {
      ev.preventDefault();
      var fi = $('upModFile');
      if (!fi.files || !fi.files[0]) return;
      var file = fi.files[0];
      showAlert('modAlert', 'در حال ساخت نقطه بازیابی و رمزنگاری فایل...', 'info');
      var reader = new FileReader();
      reader.onload = function (e) {
        vaultCall('admin_vault_upload_module', {
          module_key: $('upModKey').value,
          version: $('upModVer').value.trim(),
          notes: $('upModNotes').value.trim(),
          vault_password: $('upVaultPass').value,
          file_name: file.name,
          file_content: String(e.target.result || '')
        }).then(function (res) {
          if (!res.ok) { showAlert('modAlert', res.error || 'خطا در آپدیت سامانه', 'err'); return; }
          $('upVaultPass').value = ''; fi.value = '';
          showAlert('modAlert', '✓ ' + res.message + ' (نسخه: ' + res.version + ')', 'ok');
          Portal.loadAdminModules();
        }).catch(function () { showAlert('modAlert', 'خطا در ارتباط با سرور هنگام آپلود.', 'err'); });
      };
      reader.readAsText(file, 'UTF-8');
    },

    rollbackModule: function (filename) {
      var vp = prompt('برای بازگردانی نسخه قبلی، رمز اختصاصی گاوصندوق را وارد کنید:');
      if (!vp) return;
      vaultCall('admin_vault_restore_point', { filename: filename, vault_password: vp }).then(function (res) {
        showAlert('modAlert', res.ok ? ('✓ ' + res.message) : res.error, res.ok ? 'ok' : 'err');
        if (res.ok) Portal.loadAdminModules();
      });
    },

    saveHubLivePatch: function (ev) {
      ev.preventDefault();
      showAlert('hubUpdAlert', 'در حال اعمال تغییرات زنده...', 'info');
      vaultCall('admin_hub_patch_save', {
        patch_version: $('hpVer').value.trim(),
        announcement_text: $('hpAnnText').value.trim(),
        announcement_type: $('hpAnnType').value,
        custom_css: $('hpCss').value,
        maintenance_mode: $('hpMaint').checked,
        vault_password: $('hpVaultPass').value
      }).then(function (res) {
        if (!res.ok) { showAlert('hubUpdAlert', res.error || 'خطا در اعمال پچ', 'err'); return; }
        $('hpVaultPass').value = '';
        state.hubPatch = res.hub_patch || {};
        applyHubRuntimePatch();
        $('hubVerPatch').textContent = state.hubPatch.patch_version || '—';
        showAlert('hubUpdAlert', '✓ ' + res.message, 'ok');
      }).catch(function () { showAlert('hubUpdAlert', 'خطا در ارتباط با سرور.', 'err'); });
    },

    exportEncryptedBackup: function () {
      var vp = $('bakVaultPass').value;
      if (!vp) { showAlert('hubUpdAlert', 'ابتدا رمز اختصاصی گاوصندوق را وارد کنید.', 'warn'); return; }
      showAlert('hubUpdAlert', 'در حال تولید فایل پشتیبان...', 'info');
      vaultCall('admin_vault_backup_export', { vault_password: vp }).then(function (res) {
        if (!res.ok) { showAlert('hubUpdAlert', res.error || 'خطای بکاپ', 'err'); return; }
        downloadFile(res.filename || 'Samane_Hub_v5_Backup.smbak', res.content, 'application/octet-stream');
        showAlert('hubUpdAlert', '✓ پشتیبان کامل دانلود شد.', 'ok');
      });
    },

    restoreEncryptedBackup: function () {
      var vp = $('bakVaultPass').value;
      var fi = $('bakRestoreFile');
      if (!vp || !fi.files || !fi.files[0]) { showAlert('hubUpdAlert', 'رمز گاوصندوق و فایل پشتیبان هر دو الزامی هستند.', 'warn'); return; }
      if (!confirm('بازیابی پشتیبان کل دیتابیس فعلی را جایگزین می‌کند. ادامه می‌دهید؟')) return;
      var reader = new FileReader();
      reader.onload = function (e) {
        vaultCall('admin_vault_backup_restore', { vault_password: vp, backup_content: String(e.target.result || '') }).then(function (res) {
          showAlert('hubUpdAlert', res.ok ? ('✓ ' + res.message) : res.error, res.ok ? 'ok' : 'err');
          if (res.ok) Portal.loadAdminOverview();
        });
      };
      reader.readAsText(fi.files[0], 'UTF-8');
    },

    changeAdminPassword: function (ev) {
      ev.preventDefault();
      vaultCall('admin_change_passwords', {
        target_type: $('chgPassType').value,
        current_password: $('chgPassCur').value,
        new_password: $('chgPassNew').value
      }).then(function (res) {
        showAlert('passAlert', res.ok ? ('✓ ' + res.message) : res.error, res.ok ? 'ok' : 'err');
        if (res.ok) { $('chgPassCur').value = ''; $('chgPassNew').value = ''; }
      });
    },

    loadAdminAudit: function () {
      vaultCall('admin_audit_logs', {}).then(function (res) {
        if (!res.ok) return;
        var logs = res.logs || [];
        var tbody = $('admAuditTbody');
        if (!logs.length) { tbody.innerHTML = '<tr><td colspan="5" style="text-align:center;color:var(--muted)">موردی ثبت نشده است.</td></tr>'; return; }
        var html = '';
        for (var i = 0; i < logs.length; i++) {
          var l = logs[i];
          html += '<tr>' +
            '<td style="white-space:nowrap">' + escHtml(l.created_at) + '</td>' +
            '<td><span class="pill ' + (l.actor_role === 'admin' ? 'pill-green' : 'pill-indigo') + '">' + escHtml(l.actor_role) + '</span></td>' +
            '<td><b>' + escHtml(l.action) + '</b></td>' +
            '<td dir="ltr">' + escHtml(l.ip) + '</td>' +
            '<td style="font-size:0.85em;color:var(--muted)">' + escHtml(JSON.stringify(l.details || {})) + '</td></tr>';
        }
        tbody.innerHTML = html;
      });
    }
  };

  document.addEventListener('DOMContentLoaded', function () { bootstrap(0); });
})();
