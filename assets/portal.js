(function () {
  'use strict';

  var HUB_FRONTEND_VERSION = '2.0.0';
  var SESSION_KEY = 'sm_gh_vault_session_v2';
  var ENDPOINT_OVERRIDE_KEY = 'sm_gh_supa_override_v1';

  var state = {
    sessionToken: '',
    user: null,
    profile: {},
    portalConfig: {},
    hubPatch: {},
    hubApiVersion: '—',
    hubSchemaVersion: '—',
    modules: [],
    theme: 'light',
    activeSection: '',
    currentModule: null,
    currentAsAdmin: false,
    adminStudents: [],
    adminModulesMeta: [],
    pendingPhotoDataUrl: '__KEEP__',
    deferredPrompt: null
  };

  function $(id) { return document.getElementById(id); }

  function getEndpointConfig() {
    var cfg = window.SAMANE_CLOUD_CONFIG || {};
    var url = String(cfg.SUPABASE_URL || '').trim().replace(/\/+$/, '');
    var key = String(cfg.SUPABASE_ANON_KEY || '').trim();
    var fn  = String(cfg.FUNCTION_NAME || 'vault-api').trim();

    if (!url || url.indexOf('YOUR-PROJECT-ID') !== -1 || !key || key.indexOf('YOUR-SUPABASE') !== -1) {
      try {
        var ov = JSON.parse(localStorage.getItem(ENDPOINT_OVERRIDE_KEY) || 'null');
        if (ov && ov.url && ov.key) {
          url = String(ov.url).trim().replace(/\/+$/, '');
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
    var btn = $('btnThemeToggle');
    if (btn) btn.textContent = (state.theme === 'dark') ? '☀️ حالت روشن' : '🌙 حالت تاریک';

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
    var ids = ['secStuProfile', 'secModuleHost', 'secAdmDashboard', 'secAdmStudents', 'secAdmModules', 'secAdmHubUpdate', 'secAdmSettings'];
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

    var items = [];
    if (state.user.role === 'admin') {
      items = [
        { id: 'adm_dashboard', icon: '📊', label: 'داشبورد مرکزی', fn: "Portal.showAdminTab('dashboard')" },
        { id: 'adm_students',  icon: '👥', label: 'پرونده دانش‌آموزان', fn: "Portal.showAdminTab('students')" },
        { id: 'adm_modules',   icon: '🧩', label: 'سامانه‌ها و آپدیت مجزا', fn: "Portal.showAdminTab('modules')" },
        { id: 'adm_hubupdate', icon: '🚀', label: 'آپدیت سامانه اصلی و بکاپ', fn: "Portal.showAdminTab('hubupdate')" },
        { id: 'adm_settings',  icon: '⚙️', label: 'تنظیمات و امنیت', fn: "Portal.showAdminTab('settings')" }
      ];
    } else {
      items.push({ id: 'stu_profile', icon: '🪪', label: 'پروفایل واحد من', fn: "Portal.showStudentProfile()" });
      for (var m = 0; m < state.modules.length; m++) {
        var mod = state.modules[m];
        if (!mod.enabled) continue;
        items.push({
          id: 'mod_' + mod.module_key,
          icon: mod.icon || '📦',
          label: mod.title,
          fn: "Portal.openModule('" + mod.module_key + "', false)"
        });
      }
    }

    var sbHtml = '', mobHtml = '';
    for (var i = 0; i < items.length; i++) {
      var it = items[i];
      var isAct = (state.activeSection === it.id);
      sbHtml += '<button type="button" class="nav-item' + (isAct ? ' active' : '') + '" onclick="' + it.fn + '"><span>' + escHtml(it.icon) + '</span><span>' + escHtml(it.label) + '</span></button>';
      mobHtml += '<button type="button" class="mob-btn' + (isAct ? ' active' : '') + '" onclick="' + it.fn + '"><span style="font-size:16px">' + escHtml(it.icon) + '</span><span>' + escHtml(it.label) + '</span></button>';
    }
    sb.innerHTML = sbHtml;
    mob.innerHTML = mobHtml;
  }

  function renderStudentModulesGrid() {
    var grid = $('stuDynamicModulesGrid');
    if (!grid) return;
    var activeMods = state.modules.filter(function (m) { return m.enabled; });
    if (!activeMods.length) {
      grid.innerHTML = '<div class="card" style="color:var(--muted)">در حال حاضر هیچ سامانه‌ای برای دانش‌آموزان فعال نیست.</div>';
      return;
    }
    var html = '';
    for (var i = 0; i < activeMods.length; i++) {
      var m = activeMods[i];
      html += '<div class="mod-card">' +
        '<div class="mod-card-top">' +
          '<div class="mod-icon-box theme-' + escHtml(m.color_theme || 'indigo') + '">' + escHtml(m.icon || '📦') + '</div>' +
          '<div><div style="font-size:15px;font-weight:800;margin-bottom:4px">' + escHtml(m.title) + '</div>' +
          '<div style="font-size:12px;color:var(--muted);line-height:1.7">' + escHtml(m.subtitle || 'متصل به پروفایل واحد و گاوصندوق ابری') + '</div></div>' +
        '</div>' +
        '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px">' +
          '<span class="pill pill-indigo">نسخه ' + escHtml(m.version || '1.0') + '</span>' +
          '<button type="button" class="btn ' + colorBtnClass(m.color_theme) + ' btn-sm" onclick="Portal.openModule(\'' + escHtml(m.module_key) + '\', false)">ورود به سامانه ←</button>' +
        '</div>' +
      '</div>';
    }
    grid.innerHTML = html;
  }

  function updateHeaderAndSidebar() {
    var cfg = state.portalConfig || {};
    var appTitle = cfg.app_name || 'پلتفرم جامع هوشمند دبیرستان';
    var schoolName = cfg.school_name || 'دبیرستان دوره دوم';

    $('authAppName').textContent = appTitle;
    $('authSchoolName').textContent = schoolName + ' — پلتفرم مرکزی ماژولار';
    $('hdrAppTitle').textContent = appTitle;
    $('hdrSchoolName').textContent = schoolName;
    $('hdrHubVerPill').textContent = 'Hub v' + HUB_FRONTEND_VERSION;
    document.title = appTitle;

    if (!state.user) return;
    document.body.classList.toggle('role-admin', state.user.role === 'admin');
    $('sbUserName').textContent = state.user.display_name || state.user.username;
    $('sbUserMeta').textContent = state.user.role === 'admin'
      ? 'مدیر کل پلتفرم'
      : ((state.user.grade || 'پایه نامشخص') + (state.user.major ? ' • ' + state.user.major : ''));

    var av = $('sbAvatar');
    if (state.user.photo) {
      av.innerHTML = '<img src="' + escHtml(state.user.photo) + '" alt="عکس">';
    } else {
      av.textContent = state.user.role === 'admin' ? '👑' : '🎓';
    }
  }

  function populateProfileForm() {
    var p = state.profile || {};
    $('p_firstName').value = p.firstName || '';
    $('p_lastName').value = p.lastName || '';
    $('p_nationalId').value = toFa(p.nationalId || '');
    $('p_grade').value = p.grade || '';
    $('p_major').value = p.major || '';
    $('p_studentMobile').value = toFa(p.studentMobile || '');
    $('p_birthDay').value = toFa(p.birthDay || '');
    $('p_birthMonth').value = p.birthMonth || '';
    $('p_birthYear').value = toFa(p.birthYear || '');
    state.pendingPhotoDataUrl = '__KEEP__';
    var box = $('profPhotoBox');
    if (p.photoDataUrl) {
      box.innerHTML = '<img src="' + escHtml(p.photoDataUrl) + '" style="width:100%;height:100%;object-fit:cover">';
    } else {
      box.textContent = '🎓';
    }
  }

  function bootstrap() {
    var savedTheme = 'light';
    try { savedTheme = localStorage.getItem('sm_portal_theme') || 'light'; } catch (e) {}
    applyTheme(savedTheme);
    loadStoredSession();

    var ep = getEndpointConfig();
    if (!ep.configured) {
      $('bootSubMsg').textContent = 'اتصال به سرور ابری Supabase هنوز تنظیم نشده است.';
      $('bootSetupCta').classList.remove('hidden');
      return;
    }

    vaultCall('status', {}).then(function (res) {
      if (!res || !res.ok) {
        $('bootSubMsg').textContent = (res && res.error) || 'پاسخ نامعتبر از گاوصندوق Supabase.';
        $('bootSetupCta').classList.remove('hidden');
        return;
      }
      state.portalConfig = res.portal_config || {};
      state.hubPatch = res.hub_patch || {};
      state.hubApiVersion = res.hub_api_version || '—';
      state.hubSchemaVersion = res.hub_schema_version || '—';
      state.modules = Array.isArray(res.modules) ? res.modules : [];
      state.user = res.authenticated ? res.user : null;
      state.profile = res.profile || {};
      if (!res.authenticated && state.sessionToken) saveStoredSession('');

      // If maintenance mode is ON and logged-in user is student, log them out cleanly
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
          Portal.showStudentProfile();
        }
      }
    }).catch(function () {
      $('bootSubMsg').textContent = 'خطا در اتصال به Edge Function (vault-api). آدرس پروژه، کلید عمومی و وضعیت Deploy تابع را بررسی کنید.';
      $('bootSetupCta').classList.remove('hidden');
    });
  }

  window.addEventListener('message', function (ev) {
    var frame = $('moduleIframe');
    if (!frame || ev.source !== frame.contentWindow) return;
    var msg = ev.data || {};
    if (msg.source !== 'SM_CLOUD_BRIDGE') return;

    var badge = $('iframeSyncBadge');
    var hdrPill = $('hdrSyncPill');

    if (msg.type === 'module_ready') {
      if (badge) { badge.className = 'pill pill-green'; badge.textContent = '✓ متصل به گاوصندوق AES-256 (' + (msg.payload.version || '') + ')'; }
      return;
    }
    if (msg.type === 'sync_status' && msg.payload.status === 'pending') {
      if (badge) { badge.className = 'pill pill-amber'; badge.textContent = '⏳ در حال آماده‌سازی ذخیره...'; }
      return;
    }
    if (msg.type === 'save_kv') {
      if (badge) { badge.className = 'pill pill-amber'; badge.textContent = '⏳ رمزنگاری و ذخیره روی Supabase...'; }
      if (hdrPill) { hdrPill.textContent = '⏳ در حال ذخیره...'; hdrPill.classList.remove('hidden'); }
      vaultCall('module_sync_save', msg.payload).then(function (res) {
        if (res && res.ok) {
          var t = res.saved_at ? (' (' + res.saved_at + ')') : '';
          if (badge) { badge.className = 'pill pill-green'; badge.textContent = '✓ ذخیره امن در گاوصندوق' + t; }
          if (hdrPill) { hdrPill.textContent = '✓ همگام با سرور'; hdrPill.classList.remove('hidden'); }
        } else {
          if (badge) { badge.className = 'pill pill-rose'; badge.textContent = '⚠️ خطای ذخیره: ' + ((res && res.error) || ''); }
        }
      }).catch(function () {
        if (badge) { badge.className = 'pill pill-rose'; badge.textContent = '⚠️ خطای ارتباط با سرور ابری'; }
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
    var btn = $('btnInstallPwa');
    if (btn) btn.classList.remove('hidden');
  });

  window.Portal = {
    saveLocalEndpointOverride: function () {
      var u = ($('cfgSupaUrl').value || '').trim().replace(/\/+$/, '');
      var k = ($('cfgSupaKey').value || '').trim();
      if (!u || !k) { alert('هر دو فیلد آدرس پروژه و کلید عمومی الزامی هستند.'); return; }
      try { localStorage.setItem(ENDPOINT_OVERRIDE_KEY, JSON.stringify({ url: u, key: k })); } catch (e) {}
      $('bootSetupCta').classList.add('hidden');
      $('bootSubMsg').textContent = 'در حال برقراری اتصال امن به گاوصندوق...';
      bootstrap();
    },

    toggleTheme: function () {
      applyTheme(state.theme === 'dark' ? 'light' : 'dark');
    },

    installPwa: function () {
      if (!state.deferredPrompt) return;
      state.deferredPrompt.prompt();
      state.deferredPrompt.userChoice.then(function () {
        state.deferredPrompt = null;
        var btn = $('btnInstallPwa');
        if (btn) btn.classList.add('hidden');
      });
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
        showAlert('authAlert', 'سامانه موقتاً در حالت بروزرسانی و نگهداری است. لطفاً دقایقی دیگر تلاش کنید.', 'warn');
        return;
      }
      showAlert('authAlert', 'در حال احراز هویت امن...', 'info');
      var idVal = (mode === 'admin') ? $('loginAdmId').value.trim() : $('loginStuId').value.trim();
      var pwVal = (mode === 'admin') ? $('loginAdmPass').value : $('loginStuPass').value;

      vaultCall('login', { mode: mode, identifier: idVal, password: pwVal }).then(function (res) {
        if (!res.ok) { showAlert('authAlert', res.error || 'خطا در ورود', 'err'); return; }
        saveStoredSession(res.session_token || '');
        showAlert('authAlert', '');
        bootstrap();
      }).catch(function () {
        showAlert('authAlert', 'خطا در ارتباط با سرور ابری.', 'err');
      });
    },

    handleRegister: function (ev) {
      ev.preventDefault();
      if (state.hubPatch && state.hubPatch.maintenance_mode) {
        showAlert('authAlert', 'سامانه موقتاً در حالت بروزرسانی است.', 'warn');
        return;
      }
      showAlert('authAlert', 'در حال ایجاد حساب و رمزنگاری در گاوصندوق...', 'info');
      var payload = {
        username: $('regUser').value.trim(),
        password: $('regPass').value,
        firstName: $('regFirst').value.trim(),
        lastName: $('regLast').value.trim(),
        nationalId: toEn($('regNid').value.trim()),
        studentMobile: toEn($('regMob').value.trim()),
        grade: $('regGrade').value,
        major: $('regMajor').value
      };
      vaultCall('register_student', payload).then(function (res) {
        if (!res.ok) { showAlert('authAlert', res.error || 'خطا در ثبت‌نام', 'err'); return; }
        saveStoredSession(res.session_token || '');
        showAlert('authAlert', '');
        bootstrap();
      }).catch(function () {
        showAlert('authAlert', 'خطا در ارتباط با سرور ابری.', 'err');
      });
    },

    logout: function () {
      saveStoredSession('');
      state.user = null;
      state.profile = {};
      $('moduleIframe').removeAttribute('srcdoc');
      $('moduleIframe').src = 'about:blank';
      bootstrap();
    },

    handlePhotoSelect: function (ev) {
      var file = ev.target.files && ev.target.files[0];
      if (!file) return;
      var reader = new FileReader();
      reader.onload = function (e) {
        var img = new Image();
        img.onload = function () {
          var ratio = Math.min(240 / img.width, 300 / img.height, 1);
          var w = Math.round(img.width * ratio), h = Math.round(img.height * ratio);
          var canvas = document.createElement('canvas');
          canvas.width = w; canvas.height = h;
          var c2d = canvas.getContext('2d');
          c2d.fillStyle = '#ffffff';
          c2d.fillRect(0, 0, w, h);
          c2d.drawImage(img, 0, 0, w, h);
          var dataUrl = canvas.toDataURL('image/jpeg', 0.72);
          state.pendingPhotoDataUrl = dataUrl;
          $('profPhotoBox').innerHTML = '<img src="' + dataUrl + '" style="width:100%;height:100%;object-fit:cover">';
        };
        img.src = e.target.result;
      };
      reader.readAsDataURL(file);
    },

    showStudentProfile: function () {
      hideAllSections();
      state.activeSection = 'stu_profile';
      $('secStuProfile').classList.remove('hidden');
      populateProfileForm();
      renderStudentModulesGrid();
      renderNav();
    },

    saveProfile: function (ev) {
      ev.preventDefault();
      showAlert('profAlert', 'در حال رمزنگاری و ذخیره پروفایل واحد...', 'info');
      var payload = {
        firstName: $('p_firstName').value.trim(),
        lastName: $('p_lastName').value.trim(),
        nationalId: toEn($('p_nationalId').value.trim()),
        grade: $('p_grade').value,
        major: $('p_major').value,
        studentMobile: toEn($('p_studentMobile').value.trim()),
        birthDay: toEn($('p_birthDay').value.trim()),
        birthMonth: $('p_birthMonth').value,
        birthYear: toEn($('p_birthYear').value.trim()),
        photoDataUrl: state.pendingPhotoDataUrl
      };
      vaultCall('profile_save', payload).then(function (res) {
        if (!res.ok) { showAlert('profAlert', res.error || 'خطا در ذخیره پروفایل', 'err'); return; }
        state.profile = res.profile || payload;
        state.user.display_name = state.profile.firstName + ' ' + state.profile.lastName;
        state.user.grade = state.profile.grade;
        state.user.major = state.profile.major;
        state.user.profile_complete = true;
        if (state.profile.photoDataUrl) state.user.photo = state.profile.photoDataUrl;
        updateHeaderAndSidebar();
        showAlert('profAlert', '✓ پروفایل واحد شما با رمزنگاری AES-256-GCM ذخیره شد و در تمام سامانه‌های متصل همگام گردید.', 'ok');
      }).catch(function () {
        showAlert('profAlert', 'خطا در ارتباط با سرور ابری.', 'err');
      });
    },

    openModule: function (moduleKey, asAdmin) {
      var mod = findModule(moduleKey);
      var needsProf = !asAdmin && state.portalConfig.require_profile_complete !== false && (!mod || mod.require_profile !== false);
      if (needsProf && state.user && !state.user.profile_complete) {
        Portal.showStudentProfile();
        showAlert('profAlert', 'لطفاً ابتدا مشخصات ستاره‌دار پروفایل واحد را یک‌بار تکمیل و ذخیره کنید تا تمام سامانه‌ها فعال شوند.', 'warn');
        return;
      }
      hideAllSections();
      state.activeSection = asAdmin ? 'adm_dashboard' : ('mod_' + moduleKey);
      state.currentModule = moduleKey;
      state.currentAsAdmin = !!asAdmin;

      $('mainViewport').classList.add('iframe-mode');
      $('secModuleHost').classList.remove('hidden');
      $('btnBackToAdmin').classList.toggle('hidden', !asAdmin);

      var mTitle = mod ? ((mod.icon || '📦') + ' ' + mod.title) : moduleKey;
      $('iframeTitle').textContent = asAdmin ? ('نمای مدیریت: ' + mTitle) : mTitle;
      $('iframeSyncBadge').className = 'pill pill-indigo';
      $('iframeSyncBadge').textContent = '⏳ در حال رمزگشایی ماژول از گاوصندوق Supabase...';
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
          $('iframeSyncBadge').textContent = '⚠️ ' + ((res && res.error) || 'خطا در بازگشایی ماژول');
          $('moduleIframe').srcdoc = '<div dir="rtl" style="font-family:Tahoma;padding:40px;text-align:center;color:#991b1b">' + escHtml((res && res.error) || 'خطای دسترسی') + '</div>';
          return;
        }
        $('moduleIframe').srcdoc = res.html;
      }).catch(function () {
        $('iframeSyncBadge').className = 'pill pill-rose';
        $('iframeSyncBadge').textContent = '⚠️ خطای شبکه هنگام دریافت ماژول';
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

        $('kpiStuTotal').textContent = toFa(res.kpis.total_students) + ' نفر';
        $('kpiStuActive').textContent = toFa(res.kpis.active_students) + ' نفر';
        $('kpiModTotal').textContent = toFa(res.kpis.total_modules) + ' سامانه';
        $('kpiRecTotal').textContent = toFa(res.kpis.total_records) + ' پرونده';

        // Dynamic Admin Module Launch Cards
        var counts = res.module_counts || {};
        var launchHtml = '';
        for (var i = 0; i < state.modules.length; i++) {
          var m = state.modules[i];
          var cnt = counts[m.module_key] || 0;
          launchHtml += '<div class="mod-card" style="padding:14px">' +
            '<div class="mod-card-top">' +
              '<div class="mod-icon-box theme-' + escHtml(m.color_theme || 'indigo') + '" style="width:40px;height:40px;font-size:19px">' + escHtml(m.icon || '📦') + '</div>' +
              '<div style="min-width:0"><div style="font-size:13.5px;font-weight:800">' + escHtml(m.title) + '</div>' +
              '<div style="font-size:11px;color:var(--muted);margin-top:2px">نسخه ' + escHtml(m.version) + ' • ' + toFa(cnt) + ' پرونده ثبت‌شده</div></div>' +
            '</div>' +
            '<div style="display:flex;justify-content:space-between;align-items:center;gap:6px">' +
              (m.enabled ? '<span class="pill pill-green">فعال</span>' : '<span class="pill pill-rose">غیرفعال</span>') +
              (m.has_admin_view ? '<button type="button" class="btn ' + colorBtnClass(m.color_theme) + ' btn-sm" onclick="Portal.openModule(\'' + escHtml(m.module_key) + '\', true)">ورود به پنل مدیریت ←</button>' : '<span style="font-size:11px;color:var(--muted)">فقط دانش‌آموز</span>') +
            '</div>' +
          '</div>';
        }
        $('admModulesLaunchGrid').innerHTML = launchHtml || '<div style="color:var(--muted)">هنوز سامانه‌ای متصل نشده است.</div>';

        var sec = res.security || {};
        $('admSecuritySummary').innerHTML =
          '<div>• رمزنگاری: <span class="pill pill-green">AES-256-GCM + HKDF</span></div>' +
          '<div>• دیتابیس: <b>' + escHtml(sec.db_driver || 'Supabase') + '</b></div>' +
          '<div>• قفل دامنه: ' + (sec.domain_lock ? '<span class="pill pill-green">فعال</span>' : '<span class="pill pill-amber">غیرفعال</span>') + '</div>';

        var gHtml = '';
        (res.by_grade || []).forEach(function (r) {
          gHtml += '<div style="display:flex;justify-content:space-between;padding:4px 0;border-bottom:1px solid var(--border)"><span>' + escHtml(r.label) + '</span><b>' + toFa(r.cnt) + ' نفر</b></div>';
        });
        $('admGradeDist').innerHTML = gHtml || '<span style="color:var(--muted)">داده‌ای ثبت نشده است.</span>';

        var mHtml = '';
        (res.by_major || []).forEach(function (r) {
          mHtml += '<div style="display:flex;justify-content:space-between;padding:4px 0;border-bottom:1px solid var(--border)"><span>' + escHtml(r.label) + '</span><b>' + toFa(r.cnt) + ' نفر</b></div>';
        });
        $('admMajorDist').innerHTML = mHtml || '<span style="color:var(--muted)">داده‌ای ثبت نشده است.</span>';

        // Populate Hub Update Center versions & patch form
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
        $('setAppName').value = pc.app_name || '';
        $('setSchoolName').value = pc.school_name || '';
        $('setAllowReg').checked = pc.allow_student_register !== false;
        $('setReqProf').checked = pc.require_profile_complete !== false;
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
      var headHtml = '<tr><th>دانش‌آموز</th><th>کد ملی / نام کاربری</th><th>پایه و رشته</th>';
      for (var m = 0; m < mods.length; m++) {
        headHtml += '<th>' + escHtml((mods[m].icon || '📦') + ' ' + mods[m].title) + '</th>';
      }
      headHtml += '<th>وضعیت</th><th>عملیات</th></tr>';
      thead.innerHTML = headHtml;

      var q = ($('admSearchStu').value || '').trim().toLowerCase();
      var g = $('admFilterGrade').value;
      var maj = $('admFilterMajor').value;
      var rows = state.adminStudents.filter(function (s) {
        if (g && s.grade !== g) return false;
        if (maj && s.major !== maj) return false;
        if (q) {
          var hay = (s.firstName + ' ' + s.lastName + ' ' + s.nationalId + ' ' + s.username).toLowerCase();
          if (hay.indexOf(q) === -1 && hay.indexOf(toEn(q)) === -1) return false;
        }
        return true;
      });

      var tbody = $('admStudentsTbody');
      if (!rows.length) {
        tbody.innerHTML = '<tr><td colspan="' + (5 + mods.length) + '" style="text-align:center;color:var(--muted);padding:24px">دانش‌آموزی یافت نشد.</td></tr>';
        return;
      }
      var html = '';
      for (var i = 0; i < rows.length; i++) {
        var s = rows[i];
        var fullName = (s.firstName || s.lastName) ? (s.firstName + ' ' + s.lastName) : s.username;
        var av = s.photoDataUrl
          ? '<img src="' + escHtml(s.photoDataUrl) + '" style="width:34px;height:34px;border-radius:8px;object-fit:cover;vertical-align:middle;margin-left:8px">'
          : '<span style="display:inline-flex;width:34px;height:34px;border-radius:8px;background:var(--accent-soft);align-items:center;justify-content:center;margin-left:8px">🎓</span>';
        html += '<tr>' +
          '<td>' + av + '<b>' + escHtml(fullName) + '</b></td>' +
          '<td><div>' + escHtml(toFa(s.nationalId || '—')) + '</div><div style="font-size:11px;color:var(--muted)">@' + escHtml(s.username) + '</div></td>' +
          '<td>' + escHtml(s.grade || '—') + '<br><span style="font-size:11px;color:var(--muted)">' + escHtml(s.major || '—') + '</span></td>';

        var stMap = s.module_statuses || {};
        for (var k = 0; k < mods.length; k++) {
          var ms = stMap[mods[k].module_key];
          html += '<td>' + (ms ? '<span class="pill pill-green">ثبت‌شده ✓</span><div style="font-size:10px;color:var(--muted);margin-top:2px">' + escHtml(ms.updated_at) + '</div>' : '<span class="pill pill-amber">تکمیل‌نشده</span>') + '</td>';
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
      var np = prompt('رمز عبور جدید برای این دانش‌آموز (حداقل ۶ کاراکتر):');
      if (!np) return;
      vaultCall('admin_student_action', { sub_action: 'reset_password', user_id: uid, new_password: np }).then(function (res) {
        showAlert('admStuAlert', res.ok ? res.message : res.error, res.ok ? 'ok' : 'err');
      });
    },

    adminStudentDelete: function (uid) {
      if (!confirm('آیا از حذف کامل پرونده و داده‌های رمزنگاری‌شده این دانش‌آموز مطمئن هستید؟')) return;
      vaultCall('admin_student_action', { sub_action: 'delete', user_id: uid }).then(function (res) {
        showAlert('admStuAlert', res.ok ? res.message : res.error, res.ok ? 'ok' : 'err');
        Portal.loadAdminStudents();
      });
    },

    // =================================================================
    // DYNAMIC MODULES REGISTRY & INDEPENDENT UPDATER
    // =================================================================
    loadAdminModules: function () {
      vaultCall('admin_vault_list_modules', {}).then(function (res) {
        if (!res.ok) return;
        state.modules = Array.isArray(res.modules) ? res.modules : [];
        state.adminModulesMeta = state.modules;

        // Populate module manager cards
        var html = '';
        var selOpts = '';
        for (var i = 0; i < state.modules.length; i++) {
          var m = state.modules[i];
          var kb = Math.round((m.orig_bytes || 0) / 1024);
          selOpts += '<option value="' + escHtml(m.module_key) + '">' + escHtml((m.icon || '📦') + ' ' + m.title + ' (' + m.module_key + ')') + '</option>';

          html += '<div class="mod-card" style="padding:15px">' +
            '<div class="mod-card-top">' +
              '<div class="mod-icon-box theme-' + escHtml(m.color_theme || 'indigo') + '">' + escHtml(m.icon || '📦') + '</div>' +
              '<div style="flex:1;min-width:0">' +
                '<div style="font-weight:800;font-size:14px">' + escHtml(m.title) + ' <code dir="ltr" style="font-size:11px;color:var(--muted)">(' + escHtml(m.module_key) + ')</code></div>' +
                '<div style="font-size:11.5px;color:var(--muted);margin:3px 0">' + escHtml(m.subtitle || '—') + '</div>' +
                '<div style="font-size:11.5px;line-height:1.9">' +
                  (m.is_starter ? '<span class="pill pill-amber">نسخه اولیه — آماده آپلود فایل کامل</span> ' : '<span class="pill pill-green">رمزنگاری‌شده کامل ✓</span> ') +
                  (m.enabled ? '<span class="pill pill-green">فعال در منو</span>' : '<span class="pill pill-rose">مخفی</span>') +
                  '<br>نسخه: <b>' + escHtml(m.version) + '</b> | حجم: <b>' + toFa(kb) + ' KB</b> | ترتیب: <b>' + toFa(m.sort_order) + '</b>' +
                '</div>' +
              '</div>' +
            '</div>' +
            '<div style="display:flex;flex-wrap:wrap;gap:6px;justify-content:flex-end;border-top:1px solid var(--border);padding-top:10px">' +
              '<button type="button" class="btn btn-soft btn-sm" onclick="Portal.toggleModuleEnabled(\'' + escHtml(m.module_key) + '\', ' + (!m.enabled) + ')">' + (m.enabled ? 'مخفی‌سازی' : 'فعال‌سازی') + '</button>' +
              '<button type="button" class="btn btn-soft btn-sm" onclick="Portal.renameModuleQuick(\'' + escHtml(m.module_key) + '\')">✏️ تغییر نام/ترتیب</button>' +
              '<button type="button" class="btn btn-primary btn-sm" onclick="Portal.selectModuleForUpdate(\'' + escHtml(m.module_key) + '\')">🔄 آپدیت این سامانه</button>' +
              '<button type="button" class="btn btn-rose btn-sm" onclick="Portal.deleteModule(\'' + escHtml(m.module_key) + '\', \'' + escHtml(m.title) + '\')">حذف</button>' +
            '</div>' +
          '</div>';
        }
        $('admModulesManagerList').innerHTML = html || '<div style="color:var(--muted)">هنوز سامانه‌ای متصل نشده است.</div>';
        $('upModKey').innerHTML = selOpts;

        // Restore points
        var rps = res.restore_points || [];
        if (!rps.length) {
          $('vaultRestorePointsList').innerHTML = '<div style="color:var(--muted)">هنوز نقطه بازیابی ثبت نشده است. با هر بروزرسانی هر سامانه، نقطه بازیابی آن خودکار ذخیره می‌شود.</div>';
        } else {
          var rHtml = '';
          for (var j = 0; j < rps.length; j++) {
            var r = rps[j];
            rHtml += '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;padding:8px 0;border-bottom:1px solid var(--border)">' +
              '<div><b>' + escHtml(r.module_key) + ' — نسخه ' + escHtml(r.version) + '</b><div style="font-size:10.5px;color:var(--muted)">' + escHtml(r.packed_at) + ' (' + toFa(r.size_kb) + ' KB)</div></div>' +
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
      if (!confirm('آیا از حذف کامل سامانه «' + title + '» و تمام رکوردهای ذخیره شده آن مطمئن هستید؟')) return;
      var vp = prompt('برای تأیید حذف، رمز اختصاصی گاوصندوق را وارد کنید:');
      if (!vp) return;
      vaultCall('admin_module_delete', { module_key: mk, vault_password: vp }).then(function (res) {
        showAlert('modAlert', res.ok ? res.message : res.error, res.ok ? 'ok' : 'err');
        if (res.ok) Portal.loadAdminModules();
      });
    },

    createNewModule: function (ev) {
      ev.preventDefault();
      var fieldsMap = {};
      var mapPairs = [
        ['firstName', 'fm_firstName'], ['lastName', 'fm_lastName'], ['nationalId', 'fm_nationalId'],
        ['grade', 'fm_grade'], ['major', 'fm_major'], ['studentMobile', 'fm_mobile']
      ];
      for (var i = 0; i < mapPairs.length; i++) {
        var v = ($((mapPairs[i][1])).value || '').trim();
        if (v) fieldsMap[mapPairs[i][0]] = v;
      }
      var hideRaw = ($('fm_hide').value || '').trim();
      var hideArr = hideRaw ? hideRaw.split(/[,\s،]+/).filter(Boolean) : [];
      var fieldMapObj = {
        fields: fieldsMap,
        hide_for_student: hideArr,
        bypass_auth_gate_id: ($('fm_gate').value || '').trim(),
        show_workspace_id: ($('fm_ws').value || '').trim()
      };

      var basePayload = {
        module_key: $('newModKey').value.trim().toLowerCase(),
        title: $('newModTitle').value.trim(),
        subtitle: $('newModSub').value.trim(),
        icon: $('newModIcon').value.trim() || '📦',
        color_theme: $('newModColor').value,
        sort_order: Number($('newModOrder').value || 10),
        version: $('newModVer').value.trim(),
        require_profile: $('newModReqProf').checked,
        has_admin_view: $('newModHasAdm').checked,
        vault_password: $('newModVaultPass').value,
        field_map: fieldMapObj
      };

      function sendCreate(extra) {
        showAlert('modAlert', 'در حال ثبت و رمزنگاری سامانه جدید در گاوصندوق...', 'info');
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
      showAlert('modAlert', 'در حال ساخت نقطه بازیابی و رمزنگاری AES-256-GCM...', 'info');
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
          if (!res.ok) { showAlert('modAlert', res.error || 'خطا در آپدیت ماژول', 'err'); return; }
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

    // =================================================================
    // MAIN HUB LIVE PATCH & FULL ENCRYPTED BACKUP
    // =================================================================
    saveHubLivePatch: function (ev) {
      ev.preventDefault();
      showAlert('hubUpdAlert', 'در حال رمزنگاری و اعمال بروزرسانی زنده روی پلتفرم...', 'info');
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
        a.download = res.filename || 'Samane_Hub_v2_Backup.smbak';
        document.body.appendChild(a);
        a.click();
        a.remove();
        URL.revokeObjectURL(url);
        showAlert('hubUpdAlert', '✓ پشتیبان کامل (شامل همه سامانه‌های متصل و پرونده‌ها) با موفقیت دانلود شد.', 'ok');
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
        app_name: $('setAppName').value.trim(),
        school_name: $('setSchoolName').value.trim(),
        allow_student_register: $('setAllowReg').checked,
        require_profile_complete: $('setReqProf').checked
      }).then(function (res) {
        showAlert('setAlert', res.ok ? '✓ تنظیمات عمومی پلتفرم ذخیره شد.' : res.error, res.ok ? 'ok' : 'err');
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
            '<td style="font-size:11px;color:var(--muted)">' + escHtml(JSON.stringify(l.details || {})) + '</td></tr>';
        }
        tbody.innerHTML = html;
      });
    }
  };

  document.addEventListener('DOMContentLoaded', bootstrap);
})();
