(function () {
  'use strict';

  var HUB_FRONTEND_VERSION = '4.0.0';
  var SESSION_KEY = 'sm_gh_vault_session_v4';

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

  function extendObj(target, src) {
    var out = {};
    var k;
    if (target) {
      for (k in target) if (Object.prototype.hasOwnProperty.call(target, k)) out[k] = target[k];
    }
    if (src) {
      for (k in src) if (Object.prototype.hasOwnProperty.call(src, k)) out[k] = src[k];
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
      return fetch(targetUrl, {
        method: 'POST',
        headers: headers,
        body: bodyStr
      }).then(function (r) { return r.json(); });
    }

    return new Promise(function (resolve, reject) {
      var xhr = new XMLHttpRequest();
      xhr.open('POST', targetUrl, true);
      xhr.setRequestHeader('Content-Type', 'application/json');
      xhr.setRequestHeader('apikey', ep.anonKey);
      xhr.setRequestHeader('Authorization', 'Bearer ' + ep.anonKey);
      if (state.sessionToken) xhr.setRequestHeader('X-Session-Token', state.sessionToken);
      xhr.onload = function () {
        try { resolve(JSON.parse(xhr.responseText || '{}')); }
        catch (err) { reject(err); }
      };
      xhr.onerror = function () { reject(new Error('NETWORK_ERROR')); };
      xhr.send(bodyStr);
    });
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

    function addNavBtn(id, icon, label, fn) {
      var isAct = (state.activeSection === id);
      sbHtml += '<button type="button" class="nav-item' + (isAct ? ' active' : '') + '" onclick="' + fn + '" title="' + escHtml(label) + '">' +
        '<span class="nav-ico">' + escHtml(icon) + '</span><span class="nav-txt">' + escHtml(label) + '</span></button>';
      mobHtml += '<button type="button" class="mob-btn' + (isAct ? ' active' : '') + '" onclick="' + fn + '">' +
        '<span style="font-size:16px">' + escHtml(icon) + '</span><span>' + escHtml(label) + '</span></button>';
    }

    if (state.user.role === 'admin') {
      sbHtml += '<div class="sb-section-lbl">مدیریت مرکزی</div>';
      addNavBtn('adm_dashboard', '📊', 'داشبورد مرکزی', "Portal.showAdminTab('dashboard')");
      addNavBtn('adm_students',  '🎓', 'دانش‌آموزان و کدها', "Portal.showAdminTab('students')");
      addNavBtn('adm_modules',   '🧩', 'سامانه‌ها و آپدیت', "Portal.showAdminTab('modules')");
      addNavBtn('adm_hubupdate', '🚀', 'آپدیت پلتفرم و بکاپ', "Portal.showAdminTab('hubupdate')");
      addNavBtn('adm_settings',  '⚙️', 'تنظیمات و کد ورود', "Portal.showAdminTab('settings')");

      var adminMods = state.modules.filter(function (m) { return m.has_admin_view !== false; });
      if (adminMods.length) {
        sbHtml += '<div class="sb-section-lbl">پنل مدیریت سامانه‌ها</div>';
        for (var a = 0; a < adminMods.length; a++) {
          var am = adminMods[a];
          var aid = 'adm_mod_' + am.module_key;
          var isA = (state.activeSection === aid);
          sbHtml += '<button type="button" class="nav-item' + (isA ? ' active' : '') + '" onclick="Portal.openModule(\'' + escHtml(am.module_key) + '\', true)" title="' + escHtml(am.title) + '">' +
            '<span class="nav-ico">' + escHtml(am.icon || '📦') + '</span><span class="nav-txt">' + escHtml(am.title) + '</span></button>';
        }
      }
    } else {
      addNavBtn('stu_home', '🏠', 'پیشخوان', "Portal.showStudentHome()");
      sbHtml += '<div class="sb-section-lbl">سامانه‌ها</div>';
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
      grid.innerHTML = '<div class="card" style="color:var(--muted);text-align:center;padding:32px">در حال حاضر هیچ سامانه‌ای برای کد ورود شما فعال نشده است. لطفاً با مدیریت تماس بگیرید.</div>';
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
    document.body.classList.toggle('role-student', state.user.role === 'student');

    $('sbUserName').textContent = state.user.display_name || state.user.username;
    $('sbUserMeta').textContent = state.user.role === 'admin'
      ? 'مدیر کل پلتفرم'
      : (toFa(state.user.nationalId || state.user.username) + (state.user.grade ? (' • ' + state.user.grade) : ''));
    $('sbAvatar').textContent = state.user.role === 'admin' ? '👑' : '🎓';

    if (state.todayIran) {
      var sd = $('stuHeroDate');
      if (sd) sd.textContent = '📅 ' + state.todayIran;
      var ad = $('admHeroDate');
      if (ad) ad.textContent = '📅 ' + state.todayIran;
    }
    var sw = $('stuHeroWelcome');
    if (sw) sw.textContent = 'سلام ' + (state.user.display_name || '') + '، خوش آمدید!';
  }

  function showBootFailure(msg) {
    $('bootSubMsg').textContent = msg || 'ارتباط با سرور برقرار نشد. لطفاً اتصال اینترنت خود را بررسی کرده و دوباره تلاش کنید.';
    var rb = $('bootRetryBox');
    if (rb) rb.classList.remove('hidden');
  }

  function bootstrap(retryCount) {
    var attempt = typeof retryCount === 'number' ? retryCount : 0;
    var rb = $('bootRetryBox');
    if (rb) rb.classList.add('hidden');
    $('bootSubMsg').textContent = 'در حال بارگذاری...';

    if (attempt === 0) {
      var savedTheme = 'light';
      try { savedTheme = localStorage.getItem('sm_portal_theme') || 'light'; } catch (e) {}
      applyTheme(savedTheme);
      loadStoredSession();
    }

    var ep = getEndpointConfig();
    if (!ep.configured) {
      showBootFailure('تنظیمات اتصال سامانه در فایل config.js تکمیل نشده است.');
      return;
    }

    vaultCall('status', {}).then(function (res) {
      if (!res || !res.ok) {
        if (attempt < 1) {
          setTimeout(function () { bootstrap(attempt + 1); }, 1200);
          return;
        }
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
        if (state.user.role === 'admin') {
          Portal.showAdminTab('dashboard');
        } else {
          Portal.showStudentHome();
        }
      }
    }).catch(function () {
      if (attempt < 1) {
        setTimeout(function () { bootstrap(attempt + 1); }, 1500);
        return;
      }
      showBootFailure('ارتباط با سرور برقرار نشد. لطفاً اتصال اینترنت را بررسی کرده و دوباره تلاش کنید.');
    });
  }

  // Receive Cloud Bridge sync messages from embedded modules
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

  // =================================================================
  // FILTERED STUDENTS HELPER & WORD / PDF / EXCEL EXPORT ENGINE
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

    return '<!DOCTYPE html><html lang="fa" dir="rtl"><head><meta charset="UTF-8">' +
      '<title>' + escHtml(titleText) + '</title>' +
      '<style>' +
        '@page { size: A4 landscape; margin: 12mm; }' +
        'body{font-family:"Vazirmatn",Tahoma,Arial,sans-serif;direction:rtl;background:#ffffff;color:#0f172a;margin:0;padding:16px;font-size:11.5px}' +
        'h1{margin:0 0 6px;font-size:16px;color:#1e1b4b;text-align:center}' +
        '.meta{text-align:center;font-size:11px;color:#475569;margin-bottom:14px}' +
        'table{width:100%;border-collapse:collapse;table-layout:auto}' +
        'th,td{border:1px solid #cbd5e1;padding:6px 7px;text-align:right;vertical-align:middle;line-height:1.6}' +
        'th{background:#1e1b4b;color:#ffffff;font-weight:bold;font-size:11px;white-space:nowrap}' +
      '</style></head><body>' +
      '<h1>' + escHtml(titleText) + '</h1>' +
      '<div class="meta">تعداد پرونده‌ها: ' + toFa(rows.length) + ' نفر • تاریخ تهیه گزارش: ' + escHtml(state.todayIran || '') + '</div>' +
      '<table><thead><tr>' +
        '<th>ردیف</th><th>کد ملی (کد ورود)</th><th>نام</th><th>نام خانوادگی</th><th>نام پدر</th><th>تاریخ تولد</th>' +
        '<th>پایه</th><th>رشته</th><th>کلاس</th><th>تماس دانش‌آموز</th><th>تماس ولی</th><th>محل سکونت / آدرس</th>' +
        '<th>معدل</th><th>سامانه‌های مجاز</th><th>وضعیت</th><th>یادداشت</th>' +
      '</tr></thead><tbody>' + trs + '</tbody></table></body></html>';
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
      '<style>' +
        '@page { size: A4 portrait; margin: 16mm; }' +
        'body{font-family:"Vazirmatn",Tahoma,Arial,sans-serif;direction:rtl;background:#ffffff;color:#0f172a;padding:20px;font-size:13px}' +
        '.box{max-width:740px;margin:0 auto;border:2px solid #1e1b4b;border-radius:14px;padding:22px}' +
        'h1{margin:0 0 6px;font-size:18px;color:#1e1b4b;text-align:center}' +
        '.sub{text-align:center;font-size:12px;color:#64748b;margin-bottom:16px}' +
        'table{width:100%;border-collapse:collapse}' +
        'th,td{border:1px solid #cbd5e1;padding:9px 12px;text-align:right;line-height:1.75}' +
      '</style></head><body><div class="box">' +
      '<h1>پرونده مشخصات دانش‌آموز</h1>' +
      '<div class="sub">' + escHtml((state.portalConfig && state.portalConfig.app_name) || 'پلتفرم جامع هوشمند') + ' • ' + escHtml(state.todayIran || '') + '</div>' +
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
    setTimeout(function () {
      try { win.print(); } catch (e) {}
    }, 350);
  }

  // =================================================================
  // PUBLIC PORTAL CONTROLLER
  // =================================================================
  window.Portal = {
    retryBoot: function () { bootstrap(0); },

    toggleTheme: function () { applyTheme(state.theme === 'dark' ? 'light' : 'dark'); },

    toggleCodeVisibility: function () {
      var inp = $('accessCodeInput');
      var btn = $('btnCodeEye');
      if (!inp) return;
      if (inp.type === 'password') {
        inp.type = 'text';
        if (btn) btn.textContent = '🙈';
      } else {
        inp.type = 'password';
        if (btn) btn.textContent = '👁️';
      }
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
      if (!codeVal) {
        showAlert('authAlert', 'لطفاً کد ورود خود را وارد کنید.', 'warn');
        return;
      }
      var btn = $('btnCodeSubmit');
      if (btn) btn.disabled = true;
      showAlert('authAlert', 'در حال بررسی کد ورود...', 'info');

      vaultCall('login_code', { code: codeVal }).then(function (res) {
        if (btn) btn.disabled = false;
        if (!res || !res.ok) {
          showAlert('authAlert', (res && res.error) || 'کد ورود نامعتبر است.', 'err');
          return;
        }
        saveStoredSession(res.session_token || '');
        showAlert('authAlert', '');
        bootstrap(0);
      }).catch(function () {
        if (btn) btn.disabled = false;
        showAlert('authAlert', 'خطا در برقراری ارتباط با سرور. اتصال اینترنت را بررسی کنید.', 'err');
      });
    },

    logout: function () {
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
                '<div class="mod-desc">نسخه <b>' + escHtml(m.version) + '</b> • ' + toFa(cnt) + ' پرونده ثبت‌شده</div>' +
              '</div>' +
            '</div>' +
            '<div class="mod-footer">' +
              (m.enabled ? '<span class="pill pill-green">فعال</span>' : '<span class="pill pill-rose">مخفی</span>') +
              (m.has_admin_view ? '<button type="button" class="btn ' + colorBtnClass(m.color_theme) + ' btn-sm" onclick="Portal.openModule(\'' + escHtml(m.module_key) + '\', true)">پنل مدیریت ←</button>' : '<span style="font-size:11.5px;color:var(--muted)">فقط دانش‌آموز</span>') +
            '</div>' +
          '</div>';
        }
        $('admModulesLaunchGrid').innerHTML = launchHtml || '<div style="color:var(--muted)">هنوز سامانه‌ای متصل نشده است.</div>';

        var sec = res.security || {};
        $('admSecuritySummary').innerHTML =
          '<div>• رمزنگاری پرونده‌ها: <span class="pill pill-green">AES-256-GCM فعال</span></div>' +
          '<div>• کد ورود مدیریت: ' + (sec.admin_code_customized ? '<span class="pill pill-green">شخصی‌سازی شده ✓</span>' : '<span class="pill pill-amber">پیش‌فرض (توصیه به تغییر)</span>') + '</div>' +
          '<div>• قفل دامنه ضدکپی: ' + (sec.domain_lock ? '<span class="pill pill-green">فعال</span>' : '<span class="pill pill-amber">غیرفعال</span>') + '</div>';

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

        var pc = res.portal_config || {};
        $('setAppName').value = pc.app_name || 'پلتفرم جامع هوشمند';
      });
    },

    // =================================================================
    // ADMIN: FULL STUDENT DOSSIERS, ACCESS CODES & EXPORTS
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
      var cntEl = $('admStuCountInfo');
      if (cntEl) cntEl.textContent = 'نمایش ' + toFa(rows.length) + ' پرونده از مجموع ' + toFa(state.adminStudents.length) + ' دانش‌آموز';

      var tbody = $('admStudentsTbody');
      if (!rows.length) {
        tbody.innerHTML = '<tr><td colspan="7" style="text-align:center;color:var(--muted);padding:28px">هنوز دانش‌آموزی ثبت نشده یا با فیلتر شما مطابقت ندارد. روی دکمه «➕ افزودن دانش‌آموز جدید» کلیک کنید.</td></tr>';
        return;
      }

      var html = '';
      for (var i = 0; i < rows.length; i++) {
        var s = rows[i];
        var fullName = ((s.firstName || '') + ' ' + (s.lastName || '')).trim() || 'بدون نام';
        var fatherTxt = s.fatherName ? ('فرزند ' + s.fatherName) : '';
        var birthTxt = s.birthDate ? (' • متولد ' + toFa(s.birthDate)) : '';

        // Interactive Per-Student Module Toggle Chips
        var modChips = '';
        var allowed = s.allowed_modules || {};
        for (var m = 0; m < state.modules.length; m++) {
          var mod = state.modules[m];
          var isOn = allowed[mod.module_key] !== false;
          modChips += '<button type="button" class="mini-toggle ' + (isOn ? 'on' : 'off') + '" ' +
            'onclick="Portal.toggleStudentModule(' + s.id + ', \'' + escHtml(mod.module_key) + '\', ' + (!isOn) + ')" ' +
            'title="کلیک برای ' + (isOn ? 'غیرفعال‌سازی' : 'فعال‌سازی') + ' این سامانه برای این دانش‌آموز">' +
            (isOn ? '✓ ' : '✕ ') + escHtml(mod.icon || '') + ' ' + escHtml(mod.title) +
          '</button>';
        }

        html += '<tr>' +
          '<td><b>' + escHtml(fullName) + '</b><div style="font-size:11px;color:var(--muted);margin-top:2px">' + escHtml(fatherTxt + birthTxt || '—') + '</div></td>' +
          '<td><code dir="ltr" style="font-weight:900;font-size:13px;background:var(--accent-soft);color:var(--accent);padding:3px 8px;border-radius:8px">' + escHtml(toFa(s.nationalId)) + '</code>' +
            (s.last_login_at ? ('<div style="font-size:10px;color:var(--muted);margin-top:4px">آخرین ورود: ' + escHtml(s.last_login_at) + '</div>') : '<div style="font-size:10px;color:var(--muted);margin-top:4px">هنوز وارد نشده</div>') +
          '</td>' +
          '<td>' + escHtml(s.grade || '—') + '<div style="font-size:11px;color:var(--muted)">' + escHtml((s.major || '—') + (s.className ? (' • کلاس ' + toFa(s.className)) : '')) + '</div></td>' +
          '<td style="font-size:11.5px;max-width:200px">' +
            '<div>📱 ' + escHtml(toFa(s.studentMobile || '—')) + (s.parentMobile ? (' | ولی: ' + escHtml(toFa(s.parentMobile))) : '') + '</div>' +
            '<div style="color:var(--muted);margin-top:2px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis" title="' + escHtml(s.address || '') + '">📍 ' + escHtml(s.address || '—') + '</div>' +
          '</td>' +
          '<td style="max-width:260px">' + (modChips || '<span style="color:var(--muted)">—</span>') + '</td>' +
          '<td>' + (s.is_active ? '<span class="pill pill-green">فعال</span>' : '<span class="pill pill-rose">مسدود</span>') + '</td>' +
          '<td style="white-space:nowrap">' +
            '<button type="button" class="btn btn-primary btn-sm" onclick="Portal.openStudentModal(' + s.id + ')">✏️ ویرایش</button> ' +
            '<button type="button" class="btn btn-word btn-sm" onclick="Portal.exportSingleStudent(' + s.id + ', \'word\')" title="دانلود پرونده فردی Word">📘</button> ' +
            '<button type="button" class="btn btn-pdf btn-sm" onclick="Portal.exportSingleStudent(' + s.id + ', \'pdf\')" title="چاپ / PDF پرونده فردی">📕</button> ' +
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
        ? ('✏️ ویرایش مشخصات و دسترسی: ' + (((stu.firstName || '') + ' ' + (stu.lastName || '')).trim() || stu.nationalId))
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

      // Render per-module checkboxes
      var allowed = (stu && stu.allowed_modules) ? stu.allowed_modules : {};
      var box = $('sm_modulesAccessBox');
      var mHtml = '';
      for (var i = 0; i < state.modules.length; i++) {
        var m = state.modules[i];
        var chk = stu ? (allowed[m.module_key] !== false) : true;
        mHtml += '<label class="mod-access-chip">' +
          '<input type="checkbox" class="sm-mod-chk" data-mkey="' + escHtml(m.module_key) + '"' + (chk ? ' checked' : '') + '>' +
          '<span>' + escHtml(m.icon || '📦') + ' ' + escHtml(m.title) + '</span>' +
        '</label>';
      }
      box.innerHTML = mHtml || '<span style="color:var(--muted);font-size:12px">هیچ سامانه‌ای ثبت نشده است.</span>';

      $('studentModal').classList.remove('hidden');
      setTimeout(function () { $('sm_nationalId').focus(); }, 60);
    },

    closeStudentModal: function () {
      $('studentModal').classList.add('hidden');
    },

    saveStudentModal: function (ev) {
      ev.preventDefault();
      var allowedMap = {};
      var chks = document.querySelectorAll('.sm-mod-chk');
      for (var i = 0; i < chks.length; i++) {
        allowedMap[chks[i].getAttribute('data-mkey')] = !!chks[i].checked;
      }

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

      showAlert('stuModalAlert', 'در حال رمزنگاری و ذخیره پرونده...', 'info');
      vaultCall('admin_student_save', payload).then(function (res) {
        if (!res || !res.ok) {
          showAlert('stuModalAlert', (res && res.error) || 'خطا در ذخیره پرونده.', 'err');
          return;
        }
        Portal.closeStudentModal();
        showAlert('admStuAlert', '✓ ' + res.message, 'ok');
        if (state.activeSection === 'adm_students') Portal.loadAdminStudents();
        else Portal.showAdminTab('students');
      }).catch(function () {
        showAlert('stuModalAlert', 'خطا در ارتباط با سرور.', 'err');
      });
    },

    toggleStudentModule: function (uid, moduleKey, nextAllowed) {
      vaultCall('admin_student_toggle_module', {
        user_id: uid,
        module_key: moduleKey,
        allowed: !!nextAllowed
      }).then(function (res) {
        if (!res || !res.ok) {
          showAlert('admStuAlert', (res && res.error) || 'خطا در تغییر دسترسی', 'err');
          return;
        }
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
      if (!rows.length) {
        showAlert('admStuAlert', 'هیچ دانش‌آموزی برای خروجی گرفتن وجود ندارد.', 'warn');
        return;
      }
      var title = 'فهرست مشخصات و کدهای ورود دانش‌آموزان';
      var html = buildExportTableHtml(rows, title);
      if (format === 'excel') {
        downloadFile('Students_List.xls', html, 'application/vnd.ms-excel;charset=utf-8');
        showAlert('admStuAlert', '✓ فایل اکسل (.xls) با موفقیت دانلود شد.', 'ok');
      } else if (format === 'word') {
        downloadFile('Students_List.doc', html, 'application/msword;charset=utf-8');
        showAlert('admStuAlert', '✓ فایل ورد (.doc) با موفقیت دانلود شد.', 'ok');
      } else if (format === 'pdf') {
        openPrintPdfWindow(html);
      }
    },

    exportSingleStudent: function (uid, format) {
      var s = findStudent(uid);
      if (!s) return;
      var html = buildSingleStudentCardHtml(s);
      var fname = 'Student_' + (s.nationalId || s.id);
      if (format === 'word') {
        downloadFile(fname + '.doc', html, 'application/msword;charset=utf-8');
      } else {
        openPrintPdfWindow(html);
      }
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
                '<div class="mod-title">' + escHtml(m.title) + ' <code dir="ltr" style="font-size:11px;color:var(--muted)">(' + escHtml(m.module_key) + ')</code></div>' +
                '<div class="mod-desc" style="margin-bottom:6px">' + escHtml(m.subtitle || '—') + '</div>' +
                '<div style="font-size:12px;line-height:1.9">' +
                  (m.is_starter ? '<span class="pill pill-amber">آماده آپلود فایل کامل</span> ' : '<span class="pill pill-green">نصب کامل ✓</span> ') +
                  (m.enabled ? '<span class="pill pill-green">فعال سراسری</span>' : '<span class="pill pill-rose">غیرفعال سراسری</span>') +
                  '<br>نسخه: <b>' + escHtml(m.version) + '</b> • حجم: <b>' + toFa(kb) + ' KB</b> • ترتیب: <b>' + toFa(m.sort_order) + '</b>' +
                '</div>' +
              '</div>' +
            '</div>' +
            '<div class="mod-footer" style="justify-content:flex-end">' +
              '<button type="button" class="btn btn-soft btn-sm" onclick="Portal.toggleModuleEnabled(\'' + escHtml(m.module_key) + '\', ' + (!m.enabled) + ')">' + (m.enabled ? 'غیرفعال‌سازی' : 'فعال‌سازی') + '</button>' +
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
        vaultCall('admin_module_create', extendObj(basePayload, extra || {})).then(function (res) {
          if (!res.ok) { showAlert('modAlert', res.error || 'خطا در اتصال سامانه جدید', 'err'); return; }
          $('newModKey').value = ''; $('newModTitle').value = ''; $('newModSub').value = '';
          $('newModVer').value = ''; $('newModVaultPass').value = ''; $('newModFile').value = '';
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
        reader.onload = function (e) { sendCreate({ file_name: file.name, file_content: String(e.target.result || '') }); };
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
          $('upVaultPass').value = ''; fi.value = '';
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
        downloadFile(res.filename || 'Samane_Hub_v4_Backup.smbak', res.content, 'application/octet-stream');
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
        app_name: $('setAppName').value.trim() || 'پلتفرم جامع هوشمند'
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

  document.addEventListener('DOMContentLoaded', function () { bootstrap(0); });
})();
