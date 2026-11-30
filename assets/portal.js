(function () {
  'use strict';

  var HUB_FRONTEND_VERSION = '3.0.0';
  var SESSION_KEY = 'sm_gh_vault_session_v3';
  var ENDPOINT_OVERRIDE_KEY = 'sm_gh_supa_override_v1';

  var state = {
    sessionToken: '',
    user: null,
    portalConfig: {},
    hubPatch: {},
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

  function getEndpointConfig() {
    var cfg = window.SAMANE_CLOUD_CONFIG || {};
    var url = String(cfg.SUPABASE_URL || '').trim().replace(/\/rest\/v1\/?$/i, '').replace(/\/+$/, '');
    var key = String(cfg.SUPABASE_ANON_KEY || '').trim();
    var fn  = String(cfg.FUNCTION_NAME || 'vault-api').trim();

    if (!url || url.indexOf('YOUR-PROJECT-ID') !== -1 || !key || key.indexOf('YOUR-SUPABASE') !== -1) {
      try {
        var ov = JSON.parse(localStorage.getItem(ENDPOINT_OVERRIDE_KEY) || 'null');
        if (ov && ov.url && ov.key) {
          url = String(ov.url).trim().replace(/\/rest\/v1\/?$/i, '').replace(/\/+$/, '');
          key = String(ov.key).trim();
        }
      } catch (e) {}
    }

    var configured = Boolean(url && key && url.indexOf('YOUR-PROJECT-ID') === -1 && key.indexOf('YOUR-SUPABASE') === -1);
    return {
      configured: configured,
      supabaseUrl: url,
      anonKey: key,
      fnUrl: url ? (url + '/functions/v1/' + fn) : ''
    };
  }

  function loadStoredSession() {
    try {
      state.sessionToken = sessionStorage.getItem(SESSION_KEY) || localStorage.getItem(SESSION_KEY) || '';
    } catch (e) { state.sessionToken = ''; }
  }

  function saveStoredSession(tok) {
    state.sessionToken = tok || '';
    try {
      if (tok) {
        sessionStorage.setItem(SESSION_KEY, tok);
        localStorage.setItem(SESSION_KEY, tok);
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
    var bodyObj = Object.assign({ action: action }, payload || {});
    var headers = {
      'Content-Type': 'application/json',
      'apikey': ep.anonKey,
      'Authorization': 'Bearer ' + ep.anonKey
    };
    if (state.sessionToken) headers['X-Session-Token'] = state.sessionToken;

    return fetch(ep.fnUrl + '?action=' + encodeURIComponent(action), {
      method: 'POST',
      headers: headers,
      body: JSON.stringify(bodyObj)
    }).then(function (r) { return r.json(); });
  }

  function applyTheme(mode) {
    state.theme = (mode === 'dark') ? 'dark' : 'light';
    document.body.classList.remove('mode-light', 'mode-dark');
    document.body.classList.add(state.theme === 'dark' ? 'mode-dark' : 'mode-light');
    try { localStorage.setItem('sm_portal_theme', state.theme); } catch (e) {}
    var label = (state.theme === 'dark') ? '☀️ حالت روشن' : '🌙 حالت تاریک';
    var btn = $('btnThemeToggle');
    if (btn) btn.textContent = label;
    var abtn = $('btnAuthTheme');
    if (abtn) abtn.textContent = label;

    var frame = $('moduleIframe');
    if (frame && frame.contentWindow) {
      try {
        frame.contentWindow.postMessage({ source: 'SM_PORTAL', type: 'set_theme', theme: state.theme }, '*');
      } catch (e) {}
    }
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
    var ids = ['secStuHome', 'secModuleHost', 'secAdmDashboard', 'secAdmStudents', 'secAdmModules', 'secAdmHubUpdate', 'secAdmSettings'];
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

  function renderNav() {
    var sb = $('sidebarNav');
    var mob = $('mobileNav');
    if (!sb || !mob || !state.user) return;

    var sbHtml = '';
    var mobHtml = '';

    function addNavBtn(id, icon, label, fn) {
      var isAct = (state.activeSection === id);
      sbHtml += '<button type="button" class="nav-item' + (isAct ? ' active' : '') + '" onclick="' + fn + '">' +
        '<span class="nav-ico">' + escHtml(icon) + '</span><span>' + escHtml(label) + '</span></button>';
      mobHtml += '<button type="button" class="mob-btn' + (isAct ? ' active' : '') + '" onclick="' + fn + '">' +
        '<span style="font-size:17px">' + escHtml(icon) + '</span><span>' + escHtml(label) + '</span></button>';
    }

    if (state.user.role === 'admin') {
      sbHtml += '<div class="sb-section-lbl">مدیریت مرکزی</div>';
      addNavBtn('adm_dashboard', '📊', 'داشبورد مرکزی', "Portal.showAdminTab('dashboard')");
      addNavBtn('adm_students',  '👥', 'کاربران پلتفرم', "Portal.showAdminTab('students')");
      addNavBtn('adm_modules',   '🧩', 'سامانه‌ها و آپدیت مجزا', "Portal.showAdminTab('modules')");
      addNavBtn('adm_hubupdate', '🚀', 'آپدیت پلتفرم و بکاپ', "Portal.showAdminTab('hubupdate')");
      addNavBtn('adm_settings',  '⚙️', 'تنظیمات و امنیت', "Portal.showAdminTab('settings')");

      var adminMods = state.modules.filter(function (m) { return m.has_admin_view !== false; });
      if (adminMods.length) {
        sbHtml += '<div class="sb-section-lbl">ورود مستقیم به سامانه‌ها</div>';
        for (var a = 0; a < adminMods.length; a++) {
          var am = adminMods[a];
          var aid = 'adm_mod_' + am.module_key;
          var isA = (state.activeSection === aid);
          sbHtml += '<button type="button" class="nav-item' + (isA ? ' active' : '') + '" onclick="Portal.openModule(\'' + escHtml(am.module_key) + '\', true)">' +
            '<span class="nav-ico">' + escHtml(am.icon || '📦') + '</span><span>' + escHtml(am.title) + '</span></button>';
        }
      }
    } else {
      addNavBtn('stu_home', '🏠', 'پیشخوان اصلی', "Portal.showStudentHome()");
      sbHtml += '<div class="sb-section-lbl">انتخاب سامانه</div>';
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
      grid.innerHTML = '<div class="card" style="color:var(--muted)">در حال حاضر سامانه‌ای فعال نشده است.</div>';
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
          '<button type="button" class="btn ' + colorBtnClass(m.color_theme) + ' btn-sm" onclick="Portal.openModule(\'' + escHtml(m.module_key) + '\', false)">ورود به سامانه ←</button>' +
        '</div>' +
      '</div>';
    }
    grid.innerHTML = html;
  }

  function updateHeaderAndSidebar() {
    var cfg = state.portalConfig || {};
    var appTitle = cfg.app_name || 'پلتفرم جامع هوشمند';

    $('authAppName').textContent = appTitle;
    $('hdrAppTitle').textContent = appTitle;
    document.title = appTitle;

    if (!state.user) return;
    document.body.classList.toggle('role-admin', state.user.role === 'admin');
    $('sbUserName').textContent = state.user.display_name || state.user.username;
    $('sbUserMeta').textContent = state.user.role === 'admin' ? 'مدیر کل سیستم' : ('@' + state.user.username);
    $('sbAvatar').textContent = state.user.role === 'admin' ? '👑' : '🎓';

    if (state.todayIran) {
      var sd = $('stuHeroDate');
      if (sd) sd.textContent = '📅 ' + state.todayIran;
      var ad = $('admHeroDate');
      if (ad) ad.textContent = '📅 ' + state.todayIran;
    }
    var sw = $('stuHeroWelcome');
    if (sw) sw.textContent = 'سلام ' + (state.user.username || '') + '، خوش آمدید!';
  }

  function bootstrap() {
    var savedTheme = 'light';
    try { savedTheme = localStorage.getItem('sm_portal_theme') || 'light'; } catch (e) {}
    applyTheme(savedTheme);
    loadStoredSession();

    var ep = getEndpointConfig();
    if (!ep.configured) {
      $('bootSubMsg').textContent = 'اتصال به سرور Supabase هنوز تنظیم نشده است.';
      $('bootSetupCta').classList.remove('hidden');
      return;
    }

    vaultCall('status', {}).then(function (res) {
      if (!res || !res.ok) {
        $('bootSubMsg').textContent = (res && res.error) || 'خطا در اتصال به سرور.';
        $('bootSetupCta').classList.remove('hidden');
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
        var regTab = document.querySelector('[data-auth-tab="register"]');
        if (regTab) regTab.style.display = (state.portalConfig.allow_student_register === false) ? 'none' : '';
      } else {
        $('viewAuth').classList.add('hidden');
        $('viewShell').classList.remove('hidden');
        if (state.user.role === 'admin') {
          Portal.showAdminTab('dashboard');
        } else {
          Portal.showStudentHome();
        }
      }
    }).catch(function () {
      $('bootSubMsg').textContent = 'خطا در ارتباط با سرور. آدرس پروژه و وضعیت اتصال اینترنت را بررسی کنید.';
      $('bootSetupCta').classList.remove('hidden');
    });
  }

  window.addEventListener('message', function (ev) {
    var frame = $('moduleIframe');
    if (!frame || ev.source !== frame.contentWindow) return;
    var msg = ev.data || {};
    if (msg.source !== 'SM_CLOUD_BRIDGE') return;

    var badge = $('iframeSyncBadge');
    if (msg.type === 'module_ready') {
      if (badge) { badge.className = 'pill pill-green'; badge.textContent = '✓ متصل و آماده (' + (msg.payload.version || '') + ')'; }
      return;
    }
    if (msg.type === 'sync_status' && msg.payload.status === 'pending') {
      if (badge) { badge.className = 'pill pill-amber'; badge.textContent = '⏳ در حال ذخیره‌سازی...'; }
      return;
    }
    if (msg.type === 'save_kv') {
      if (badge) { badge.className = 'pill pill-amber'; badge.textContent = '⏳ در حال ذخیره ابری...'; }
      vaultCall('module_sync_save', msg.payload).then(function (res) {
        if (res && res.ok) {
          var t = res.saved_at ? (' (' + res.saved_at + ')') : '';
          if (badge) { badge.className = 'pill pill-green'; badge.textContent = '✓ ذخیره شد' + t; }
        } else {
          if (badge) { badge.className = 'pill pill-rose'; badge.textContent = '⚠️ خطای ذخیره: ' + ((res && res.error) || ''); }
        }
      }).catch(function () {
        if (badge) { badge.className = 'pill pill-rose'; badge.textContent = '⚠️ خطای ارتباط با سرور'; }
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

  window.Portal = {
    saveLocalEndpointOverride: function () {
      var u = ($('cfgSupaUrl').value || '').trim().replace(/\/rest\/v1\/?$/i, '').replace(/\/+$/, '');
      var k = ($('cfgSupaKey').value || '').trim();
      if (!u || !k) { alert('هر دو فیلد آدرس پروژه و کلید عمومی الزامی هستند.'); return; }
      try { localStorage.setItem(ENDPOINT_OVERRIDE_KEY, JSON.stringify({ url: u, key: k })); } catch (e) {}
      $('bootSetupCta').classList.add('hidden');
      $('bootSubMsg').textContent = 'در حال اتصال به سرور...';
      bootstrap();
    },

    toggleTheme: function () {
      applyTheme(state.theme === 'dark' ? 'light' : 'dark');
    },

    installPwa: function () {
      if (state.deferredPrompt) {
        state.deferredPrompt.prompt();
        state.deferredPrompt.userChoice.then(function () {
          state.deferredPrompt = null;
        });
      } else {
        $('pwaModal').classList.remove('hidden');
      }
    },

    closePwaModal: function () {
      $('pwaModal').classList.add('hidden');
    },

    switchAuthTab: function (tab) {
      showAlert('authAlert', '');
      var tabs = document.querySelectorAll('.auth-tab');
      for (var i = 0; i < tabs.length; i++) {
        tabs[i].classList.toggle('active', tabs[i].getAttribute('data-auth-tab') === tab);
      }
      $('formStuLogin').classList.toggle('hidden', tab !== 'login');
      $('formStuRegister').classList.toggle('hidden', tab !== 'register');
      $('formAdmLogin').classList.toggle('hidden', tab !== 'admin');
    },

    handleLogin: function (ev, mode) {
      ev.preventDefault();
      if (mode === 'student' && state.hubPatch && state.hubPatch.maintenance_mode) {
        showAlert('authAlert', 'پلتفرم موقتاً در حال بروزرسانی است. لطفاً دقایقی دیگر تلاش کنید.', 'warn');
        return;
      }
      showAlert('authAlert', 'در حال ورود...', 'info');
      var idVal = (mode === 'admin') ? $('loginAdmId').value.trim() : $('loginStuId').value.trim();
      var pwVal = (mode === 'admin') ? $('loginAdmPass').value : $('loginStuPass').value;

      vaultCall('login', { mode: mode, identifier: idVal, password: pwVal }).then(function (res) {
        if (!res.ok) { showAlert('authAlert', res.error || 'خطا در ورود', 'err'); return; }
        saveStoredSession(res.session_token || '');
        showAlert('authAlert', '');
        bootstrap();
      }).catch(function () {
        showAlert('authAlert', 'خطا در ارتباط با سرور.', 'err');
      });
    },

    handleRegister: function (ev) {
      ev.preventDefault();
      if (state.hubPatch && state.hubPatch.maintenance_mode) {
        showAlert('authAlert', 'پلتفرم موقتاً در حال بروزرسانی است.', 'warn');
        return;
      }
      showAlert('authAlert', 'در حال ایجاد حساب کاربری...', 'info');
      vaultCall('register_student', {
        username: $('regUser').value.trim(),
        password: $('regPass').value
      }).then(function (res) {
        if (!res.ok) { showAlert('authAlert', res.error || 'خطا در ثبت‌نام', 'err'); return; }
        saveStoredSession(res.session_token || '');
        showAlert('authAlert', '');
        bootstrap();
      }).catch(function () {
        showAlert('authAlert', 'خطا در ارتباط با سرور.', 'err');
      });
    },

    logout: function () {
      saveStoredSession('');
      state.user = null;
      $('moduleIframe').removeAttribute('srcdoc');
      $('moduleIframe').src = 'about:blank';
      bootstrap();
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
      var mod = findModule(moduleKey);
      hideAllSections();
      state.activeSection = asAdmin ? ('adm_mod_' + moduleKey) : ('mod_' + moduleKey);
      state.currentModule = moduleKey;
      state.currentAsAdmin = !!asAdmin;

      $('mainViewport').classList.add('iframe-mode');
      $('secModuleHost').classList.remove('hidden');

      var mTitle = mod ? ((mod.icon || '📦') + ' ' + mod.title) : moduleKey;
      $('iframeTitle').textContent = asAdmin ? ('نمای مدیریت: ' + mTitle) : mTitle;
      $('iframeSyncBadge').className = 'pill pill-indigo';
      $('iframeSyncBadge').textContent = '⏳ در حال بارگذاری سامانه...';
      renderNav();

      var baseHref = window.location.href.replace(/[^\/]*(\?.*)?$/, '');
      vaultCall('module_open', {
        module_key: moduleKey,
        as_admin: !!asAdmin,
        theme: state.theme,
        portal_base_url: baseHref
      }).then(function (res) {
        if (!res || !res.ok) {
          $('iframeSyncBadge').className = 'pill pill-rose';
          $('iframeSyncBadge').textContent = '⚠️ ' + ((res && res.error) || 'خطا در باز کردن سامانه');
          $('moduleIframe').srcdoc = '<div dir="rtl" style="font-family:Tahoma;padding:40px;text-align:center;color:#991b1b">' + escHtml((res && res.error) || 'خطای دسترسی') + '</div>';
          return;
        }
        $('moduleIframe').srcdoc = res.html;
      }).catch(function () {
        $('iframeSyncBadge').className = 'pill pill-rose';
        $('iframeSyncBadge').textContent = '⚠️ خطای شبکه هنگام دریافت سامانه';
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
    // ADMIN TABS
    // =================================================================
    showAdminTab: function (tab) {
      hideAllSections();
      state.activeSection = 'adm_' + tab;
      renderNav();
      if (tab === 'dashboard') { $('secAdmDashboard').classList.remove('hidden'); Portal.loadAdminOverview(); }
      else if (tab === 'students') { $('secAdmStudents').classList.remove('hidden'); Portal.loadAdminStudents(); }
      else if (tab === 'modules') { $('secAdmModules').classList.remove('hidden'); Portal.loadAdminModules(); }
      else if (tab === 'hubupdate') { $('secAdmHubUpdate').classList.remove('hidden'); Portal.loadAdminOverview(); }
      else if (tab === 'settings') { $('secAdmSettings').classList.remove('hidden'); Portal.loadAdminOverview(); Portal.loadAdminAudit(); }
    },

    loadAdminOverview: function () {
      vaultCall('admin_overview', {}).then(function (res) {
        if (!res.ok) return;
        state.modules = Array.isArray(res.modules) ? res.modules : [];
        state.hubPatch = res.hub_patch || {};
        state.hubApiVersion = res.hub_api_version || '—';
        state.hubSchemaVersion = res.hub_schema_version || '—';
        if (res.today_iran) state.todayIran = res.today_iran;
        renderNav();

        $('kpiStuTotal').textContent = toFa(res.kpis.total_students) + ' نفر';
        $('kpiStuActive').textContent = toFa(res.kpis.active_students) + ' نفر';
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
                '<div class="mod-desc">نسخه <b>' + escHtml(m.version) + '</b> • ' + toFa(cnt) + ' پرونده ثبت‌شده</div>' +
              '</div>' +
            '</div>' +
            '<div class="mod-footer">' +
              (m.enabled ? '<span class="pill pill-green">فعال</span>' : '<span class="pill pill-rose">مخفی</span>') +
              (m.has_admin_view ? '<button type="button" class="btn ' + colorBtnClass(m.color_theme) + ' btn-sm" onclick="Portal.openModule(\'' + escHtml(m.module_key) + '\', true)">پنل مدیریت ←</button>' : '<span style="font-size:11.5px;color:var(--muted)">فقط کاربر</span>') +
            '</div>' +
          '</div>';
        }
        $('admModulesLaunchGrid').innerHTML = launchHtml || '<div style="color:var(--muted)">هنوز سامانه‌ای متصل نشده است.</div>';

        var sec = res.security || {};
        $('admSecuritySummary').innerHTML =
          '<div style="background:var(--surface-2);border:1px solid var(--border);border-radius:14px;padding:14px">' +
            '<div style="font-size:11.5px;color:var(--muted);margin-bottom:4px">رمزنگاری داده‌ها</div>' +
            '<span class="pill pill-green">AES-256-GCM فعال</span>' +
          '</div>' +
          '<div style="background:var(--surface-2);border:1px solid var(--border);border-radius:14px;padding:14px">' +
            '<div style="font-size:11.5px;color:var(--muted);margin-bottom:4px">دیتابیس و امنیت سطرها</div>' +
            '<div style="font-weight:800;font-size:13px">' + escHtml(sec.db_driver || 'Supabase PostgreSQL') + '</div>' +
          '</div>' +
          '<div style="background:var(--surface-2);border:1px solid var(--border);border-radius:14px;padding:14px">' +
            '<div style="font-size:11.5px;color:var(--muted);margin-bottom:4px">قفل دامنه ضدکپی</div>' +
            (sec.domain_lock ? '<span class="pill pill-green">فعال</span>' : '<span class="pill pill-amber">قابل فعال‌سازی در Secrets</span>') +
          '</div>';

        $('hubVerFront').textContent = 'v' + HUB_FRONTEND_VERSION;
        $('hubVerApi').textContent = 'v' + state.hubApiVersion;
        $('hubVerSchema').textContent = 'Schema v' + state.hubSchemaVersion;
        $('hubVerPatch').textContent = state.hubPatch.patch_version || 'بدون پچ';

        $('hpAnnText').value = state.hubPatch.announcement_text || '';
        $('hpAnnType').value = state.hubPatch.announcement_type || 'info';
        $('hpVer').value = state.hubPatch.patch_version || '';
        $('hpCss').value = state.hubPatch.custom_css || '';
        $('hpMaint').checked = !!state.hubPatch.maintenance_mode;

        var pc = res.portal_config || {};
        $('setAppName').value = pc.app_name || 'پلتفرم جامع هوشمند';
        $('setAllowReg').checked = pc.allow_student_register !== false;
      });
    },

    loadAdminStudents: function () {
      vaultCall('admin_students', {}).then(function (res) {
        if (!res.ok) return;
        state.modules = Array.isArray(res.modules) ? res.modules : state.modules;
        state.adminStudents = res.students || [];
        Portal.renderAdminStudents();
      });
    },

    renderAdminStudents: function () {
      var mods = state.modules || [];
      var thead = $('admStudentsThead');
      var headHtml = '<tr><th>نام کاربری</th><th>تاریخ ثبت‌نام / آخرین ورود</th>';
      for (var m = 0; m < mods.length; m++) {
        headHtml += '<th>' + escHtml((mods[m].icon || '📦') + ' ' + mods[m].title) + '</th>';
      }
      headHtml += '<th>وضعیت</th><th>عملیات</th></tr>';
      thead.innerHTML = headHtml;

      var q = ($('admSearchStu').value || '').trim().toLowerCase();
      var rows = state.adminStudents.filter(function (s) {
        if (!q) return true;
        return String(s.username || '').toLowerCase().indexOf(q) !== -1;
      });

      var tbody = $('admStudentsTbody');
      if (!rows.length) {
        tbody.innerHTML = '<tr><td colspan="' + (4 + mods.length) + '" style="text-align:center;color:var(--muted);padding:26px">کاربری یافت نشد.</td></tr>';
        return;
      }
      var html = '';
      for (var i = 0; i < rows.length; i++) {
        var s = rows[i];
        html += '<tr>' +
          '<td><span style="display:inline-flex;width:32px;height:32px;border-radius:10px;background:var(--accent-soft);color:var(--accent);align-items:center;justify-content:center;margin-left:8px;font-weight:800">👤</span><b>' + escHtml(s.username) + '</b></td>' +
          '<td style="font-size:11.5px;color:var(--muted)"><div>ثبت: ' + escHtml(s.created_at || '—') + '</div><div>ورود: ' + escHtml(s.last_login_at || '—') + '</div></td>';

        var stMap = s.module_statuses || {};
        for (var k = 0; k < mods.length; k++) {
          var ms = stMap[mods[k].module_key];
          html += '<td>' + (ms ? '<span class="pill pill-green">فعال ✓</span><div style="font-size:10.5px;color:var(--muted);margin-top:3px">' + escHtml(ms.updated_at) + '</div>' : '<span class="pill pill-amber">بدون داده</span>') + '</td>';
        }

        html += '<td>' + (s.is_active ? '<span class="pill pill-green">فعال</span>' : '<span class="pill pill-rose">مسدود</span>') + '</td>' +
          '<td style="white-space:nowrap">' +
            '<button type="button" class="btn btn-soft btn-sm" onclick="Portal.adminStudentResetPass(' + s.id + ')">🔑 رمز</button> ' +
            '<button type="button" class="btn btn-amber btn-sm" onclick="Portal.adminStudentToggle(' + s.id + ')">' + (s.is_active ? 'قفل' : 'بازکردن') + '</button> ' +
            '<button type="button" class="btn btn-rose btn-sm" onclick="Portal.adminStudentDelete(' + s.id + ')">حذف</button>' +
          '</td></tr>';
      }
      tbody.innerHTML = html;
    },

    adminStudentToggle: function (uid) {
      vaultCall('admin_student_action', { sub_action: 'toggle_active', user_id: uid }).then(function (res) {
        if (!res.ok) { showAlert('admStuAlert', res.error, 'err'); return; }
        Portal.loadAdminStudents();
      });
    },

    adminStudentResetPass: function (uid) {
      var np = prompt('رمز عبور جدید برای این کاربر (حداقل ۶ کاراکتر):');
      if (!np) return;
      vaultCall('admin_student_action', { sub_action: 'reset_password', user_id: uid, new_password: np }).then(function (res) {
        showAlert('admStuAlert', res.ok ? res.message : res.error, res.ok ? 'ok' : 'err');
      });
    },

    adminStudentDelete: function (uid) {
      if (!confirm('آیا از حذف کامل این حساب کاربری و داده‌های مرتبط مطمئن هستید؟')) return;
      vaultCall('admin_student_action', { sub_action: 'delete', user_id: uid }).then(function (res) {
        showAlert('admStuAlert', res.ok ? res.message : res.error, res.ok ? 'ok' : 'err');
        Portal.loadAdminStudents();
      });
    },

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
                '<div class="mod-title">' + escHtml(m.title) + ' <code dir="ltr" style="font-size:11px;color:var(--muted)">(' + escHtml(m.module_key) + ')</code></div>' +
                '<div class="mod-desc" style="margin-bottom:6px">' + escHtml(m.subtitle || '—') + '</div>' +
                '<div style="font-size:12px;line-height:1.9">' +
                  (m.is_starter ? '<span class="pill pill-amber">آماده آپلود فایل کامل</span> ' : '<span class="pill pill-green">نصب کامل ✓</span> ') +
                  (m.enabled ? '<span class="pill pill-green">فعال در منو</span>' : '<span class="pill pill-rose">مخفی</span>') +
                  '<br>نسخه: <b>' + escHtml(m.version) + '</b> • حجم: <b>' + toFa(kb) + ' KB</b> • ترتیب: <b>' + toFa(m.sort_order) + '</b>' +
                '</div>' +
              '</div>' +
            '</div>' +
            '<div class="mod-footer" style="justify-content:flex-end">' +
              '<button type="button" class="btn btn-soft btn-sm" onclick="Portal.toggleModuleEnabled(\'' + escHtml(m.module_key) + '\', ' + (!m.enabled) + ')">' + (m.enabled ? 'مخفی‌سازی' : 'فعال‌سازی') + '</button>' +
              '<button type="button" class="btn btn-soft btn-sm" onclick="Portal.renameModuleQuick(\'' + escHtml(m.module_key) + '\')">✏️ ویرایش</button>' +
              '<button type="button" class="btn btn-primary btn-sm" onclick="Portal.selectModuleForUpdate(\'' + escHtml(m.module_key) + '\')">🔄 آپدیت</button>' +
              '<button type="button" class="btn btn-rose btn-sm" onclick="Portal.deleteModule(\'' + escHtml(m.module_key) + '\', \'' + escHtml(m.title) + '\')">حذف</button>' +
            '</div>' +
          '</div>';
        }
        $('admModulesManagerList').innerHTML = html || '<div style="color:var(--muted)">هنوز سامانه‌ای متصل نشده است.</div>';
        $('upModKey').innerHTML = selOpts;

        var rps = res.restore_points || [];
        if (!rps.length) {
          $('vaultRestorePointsList').innerHTML = '<div style="color:var(--muted)">هنوز نقطه بازیابی ثبت نشده است. با هر بروزرسانی هر سامانه، نقطه بازیابی آن خودکار ساخته می‌شود.</div>';
        } else {
          var rHtml = '';
          for (var j = 0; j < rps.length; j++) {
            var r = rps[j];
            rHtml += '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;padding:10px 0;border-bottom:1px solid var(--border)">' +
              '<div><b>' + escHtml(r.module_key) + ' — نسخه ' + escHtml(r.version) + '</b><div style="font-size:11px;color:var(--muted)">' + escHtml(r.packed_at) + ' (' + toFa(r.size_kb) + ' KB)</div></div>' +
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
      var newOrder = prompt('عدد ترتیب نمایش در منو (مثلاً ۱، ۲، ۳):', String(mod.sort_order));
      vaultCall('admin_module_update_meta', {
        module_key: mk,
        title: newTitle.trim(),
        sort_order: Number(newOrder || mod.sort_order)
      }).then(function (res) {
        showAlert('modAlert', res.ok ? res.message : res.error, res.ok ? 'ok' : 'err');
        if (res.ok) Portal.loadAdminModules();
      });
    },

    deleteModule: function (mk, title) {
      if (!confirm('آیا از حذف کامل سامانه «' + title + '» مطمئن هستید؟')) return;
      var vp = prompt('برای تأیید حذف، رمز اختصاصی گاوصندوق را وارد کنید:');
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
        vaultCall('admin_module_create', Object.assign(basePayload, extra || {})).then(function (res) {
          if (!res.ok) { showAlert('modAlert', res.error || 'خطا در اتصال سامانه جدید', 'err'); return; }
          $('newModKey').value = '';
          $('newModTitle').value = '';
          $('newModSub').value = '';
          $('newModVer').value = '';
          $('newModVaultPass').value = '';
          $('newModFile').value = '';
          showAlert('modAlert', '✓ ' + res.message, 'ok');
          Portal.loadAdminModules();
        }).catch(function () {
          showAlert('modAlert', 'خطا در ارتباط با سرور.', 'err');
        });
      }

      var fi = $('newModFile');
      if (fi.files && fi.files[0]) {
        var file = fi.files[0];
        var reader = new FileReader();
        reader.onload = function (e) {
          sendCreate({ file_name: file.name, file_content: String(e.target.result || '') });
        };
        reader.readAsText(file, 'UTF-8');
      } else {
        sendCreate({});
      }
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
          $('upVaultPass').value = '';
          fi.value = '';
          showAlert('modAlert', '✓ ' + res.message + ' (نسخه: ' + res.version + ')', 'ok');
          Portal.loadAdminModules();
        }).catch(function () {
          showAlert('modAlert', 'خطا در ارتباط با سرور هنگام آپلود.', 'err');
        });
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
      showAlert('hubUpdAlert', 'در حال اعمال تغییرات زنده روی پلتفرم...', 'info');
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
      }).catch(function () {
        showAlert('hubUpdAlert', 'خطا در ارتباط با سرور.', 'err');
      });
    },

    exportEncryptedBackup: function () {
      var vp = $('bakVaultPass').value;
      if (!vp) { showAlert('hubUpdAlert', 'ابتدا رمز اختصاصی گاوصندوق را وارد کنید.', 'warn'); return; }
      showAlert('hubUpdAlert', 'در حال تولید فایل پشتیبان کامل رمزنگاری‌شده...', 'info');
      vaultCall('admin_vault_backup_export', { vault_password: vp }).then(function (res) {
        if (!res.ok) { showAlert('hubUpdAlert', res.error || 'خطای بکاپ', 'err'); return; }
        var blob = new Blob([res.content], { type: 'application/octet-stream' });
        var url = URL.createObjectURL(blob);
        var a = document.createElement('a');
        a.href = url;
        a.download = res.filename || 'Samane_Hub_v3_Backup.smbak';
        document.body.appendChild(a);
        a.click();
        a.remove();
        URL.revokeObjectURL(url);
        showAlert('hubUpdAlert', '✓ پشتیبان کامل با موفقیت دانلود شد.', 'ok');
      });
    },

    restoreEncryptedBackup: function () {
      var vp = $('bakVaultPass').value;
      var fi = $('bakRestoreFile');
      if (!vp || !fi.files || !fi.files[0]) {
        showAlert('hubUpdAlert', 'رمز گاوصندوق و فایل پشتیبان (.smbak) هر دو الزامی هستند.', 'warn');
        return;
      }
      if (!confirm('توجه: بازیابی پشتیبان، کل دیتابیس فعلی را با محتوای فایل پشتیبان جایگزین می‌کند. ادامه می‌دهید؟')) return;
      var reader = new FileReader();
      reader.onload = function (e) {
        vaultCall('admin_vault_backup_restore', {
          vault_password: vp,
          backup_content: String(e.target.result || '')
        }).then(function (res) {
          showAlert('hubUpdAlert', res.ok ? ('✓ ' + res.message) : res.error, res.ok ? 'ok' : 'err');
          if (res.ok) Portal.loadAdminOverview();
        });
      };
      reader.readAsText(fi.files[0], 'UTF-8');
    },

    saveAdminSettings: function (ev) {
      ev.preventDefault();
      vaultCall('admin_settings_save', {
        app_name: $('setAppName').value.trim() || 'پلتفرم جامع هوشمند',
        allow_student_register: $('setAllowReg').checked
      }).then(function (res) {
        showAlert('setAlert', res.ok ? '✓ تنظیمات پلتفرم ذخیره شد.' : res.error, res.ok ? 'ok' : 'err');
        if (res.ok) {
          state.portalConfig = res.portal_config;
          updateHeaderAndSidebar();
        }
      });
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
        if (!logs.length) {
          tbody.innerHTML = '<tr><td colspan="5" style="text-align:center;color:var(--muted)">موردی ثبت نشده است.</td></tr>';
          return;
        }
        var html = '';
        for (var i = 0; i < logs.length; i++) {
          var l = logs[i];
          html += '<tr>' +
            '<td style="white-space:nowrap">' + escHtml(l.created_at) + '</td>' +
            '<td><span class="pill ' + (l.actor_role === 'admin' ? 'pill-green' : 'pill-indigo') + '">' + escHtml(l.actor_role) + '</span></td>' +
            '<td><b>' + escHtml(l.action) + '</b></td>' +
            '<td dir="ltr">' + escHtml(l.ip) + '</td>' +
            '<td style="font-size:11.5px;color:var(--muted)">' + escHtml(JSON.stringify(l.details || {})) + '</td></tr>';
        }
        tbody.innerHTML = html;
      });
    }
  };

  document.addEventListener('DOMContentLoaded', bootstrap);
})();
