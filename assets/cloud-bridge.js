(function () {
  'use strict';

  var ctx = window.__SM_CLOUD_BOOT__;
  if (!ctx) return;

  // -----------------------------------------------------------------
  // 1. ISOLATED IN-MEMORY STORAGE BACKED BY HUB -> SUPABASE AES-256 VAULT
  //    Works transparently for existing HTML apps (localStorage) AND
  //    provides native SMHub SDK for any future systems you connect!
  // -----------------------------------------------------------------
  var initialKv = {};
  if (ctx.as_admin && ctx.admin_state && ctx.admin_state.kv) {
    initialKv = ctx.admin_state.kv;
  } else if (!ctx.as_admin && ctx.saved_payload && ctx.saved_payload.kv) {
    initialKv = ctx.saved_payload.kv;
  }

  var memStore = {};
  for (var k in initialKv) {
    if (Object.prototype.hasOwnProperty.call(initialKv, k)) {
      memStore[k] = String(initialKv[k]);
    }
  }

  var syncTimer = null;
  var isDirty = false;
  var profileListeners = [];
  var themeListeners = [];

  function postToParent(type, payload) {
    try {
      if (window.parent && window.parent !== window) {
        window.parent.postMessage({
          source: 'SM_CLOUD_BRIDGE',
          module: ctx.module_key,
          type: type,
          payload: payload || {}
        }, '*');
      }
    } catch (e) {}
  }

  function buildSummary() {
    var keys = Object.keys(memStore);
    var totalSize = 0;
    for (var i = 0; i < keys.length; i++) {
      totalSize += (memStore[keys[i]] || '').length;
    }
    return { keys_count: keys.length, bytes: totalSize, updated_client: new Date().toISOString() };
  }

  function pushToParent() {
    if (!isDirty) return;
    isDirty = false;
    postToParent('save_kv', {
      module_key: ctx.module_key,
      as_admin: !!ctx.as_admin,
      payload: { kv: memStore, version: ctx.module_version },
      summary: buildSummary()
    });
  }

  function scheduleSync() {
    isDirty = true;
    postToParent('sync_status', { status: 'pending' });
    if (syncTimer) clearTimeout(syncTimer);
    syncTimer = setTimeout(pushToParent, 900);
  }

  try {
    var virtualStorage = {
      getItem: function (key) {
        key = String(key);
        return Object.prototype.hasOwnProperty.call(memStore, key) ? memStore[key] : null;
      },
      setItem: function (key, value) {
        key = String(key);
        var valStr = String(value);
        if (memStore[key] !== valStr) {
          memStore[key] = valStr;
          scheduleSync();
        }
      },
      removeItem: function (key) {
        key = String(key);
        if (Object.prototype.hasOwnProperty.call(memStore, key)) {
          delete memStore[key];
          scheduleSync();
        }
      },
      clear: function () {
        memStore = {};
        scheduleSync();
      },
      key: function (index) {
        var keys = Object.keys(memStore);
        return keys[index] !== undefined ? keys[index] : null;
      },
      get length() {
        return Object.keys(memStore).length;
      }
    };
    Object.defineProperty(window, 'localStorage', {
      configurable: true,
      enumerable: true,
      get: function () { return virtualStorage; }
    });
  } catch (e) {}

  window.addEventListener('pagehide', pushToParent);
  window.addEventListener('beforeunload', pushToParent);

  // Official Modular Hub SDK (window.SMHub & alias window.SMCloudBridge)
  var sdk = {
    hubVersion: ctx.hub_version || '2.0.0',
    moduleKey: ctx.module_key,
    moduleVersion: ctx.module_version,
    context: ctx,
    getUser: function () {
      return { id: ctx.user_id, username: ctx.username, role: ctx.role, asAdmin: !!ctx.as_admin };
    },
    getProfile: function () {
      return ctx.profile || {};
    },
    getAllStudentRecords: function () {
      return ctx.student_records || [];
    },
    saveData: function (obj) {
      memStore['__sm_hub_app_data__'] = JSON.stringify(obj || {});
      isDirty = true;
      pushToParent();
    },
    loadData: function () {
      try {
        return JSON.parse(memStore['__sm_hub_app_data__'] || 'null');
      } catch (e) { return null; }
    },
    forceSync: function () {
      isDirty = true;
      pushToParent();
    },
    onProfileChange: function (cb) {
      if (typeof cb === 'function') profileListeners.push(cb);
    },
    onThemeChange: function (cb) {
      if (typeof cb === 'function') themeListeners.push(cb);
    }
  };
  window.SMHub = sdk;
  window.SMCloudBridge = sdk;

  // -----------------------------------------------------------------
  // 2. DYNAMIC FIELD-MAP + SMART AUTO-HEURISTIC PROFILE INJECTION
  //    Works for Assessment v41, Planner v34, AND any future HTML app!
  // -----------------------------------------------------------------
  function toFa(str) {
    if (str === null || str === undefined) return '';
    var fa = ['۰','۱','۲','۳','۴','۵','۶','۷','۸','۹'];
    return String(str).replace(/[0-9]/g, function (d) { return fa[Number(d)]; });
  }

  function setElValue(el, value, lockField) {
    if (!el || value === undefined || value === null || String(value).trim() === '') return false;
    var valStr = String(value);
    if (el.tagName === 'SELECT') {
      for (var i = 0; i < el.options.length; i++) {
        var ov = el.options[i].value;
        var ot = el.options[i].textContent.trim();
        if (ov === valStr || ov === toFa(valStr) || ot === valStr || ot === toFa(valStr)) {
          if (el.selectedIndex !== i) {
            el.selectedIndex = i;
            el.dispatchEvent(new Event('change', { bubbles: true }));
          }
          return true;
        }
      }
      return false;
    } else {
      var targetVal = (el.getAttribute('inputmode') === 'numeric') ? toFa(valStr) : valStr;
      if (el.value !== targetVal && el.value !== valStr) {
        el.value = targetVal;
        el.dispatchEvent(new Event('input', { bubbles: true }));
        el.dispatchEvent(new Event('change', { bubbles: true }));
      }
      if (lockField) {
        el.readOnly = true;
        el.title = 'همگام‌سازی خودکار از پروفایل واحد';
        el.style.opacity = '0.92';
      }
      return true;
    }
  }

  function applyPhoto(imgId, phId, dataUrl) {
    if (!dataUrl) return;
    var img = document.getElementById(imgId);
    if (img && img.src !== dataUrl) {
      img.src = dataUrl;
      img.classList.remove('hidden');
      img.style.display = 'block';
    }
    if (phId) {
      var ph = document.getElementById(phId);
      if (ph) ph.classList.add('hidden');
    }
  }

  function syncDomWithPortal() {
    var prof = ctx.profile || {};
    var fmap = ctx.field_map || {};
    var fullName = ((prof.firstName || '') + ' ' + (prof.lastName || '')).trim();

    // A. Role Isolation for Students
    if (!ctx.as_admin) {
      var hideList = Array.isArray(fmap.hide_for_student) && fmap.hide_for_student.length
        ? fmap.hide_for_student
        : ['btnSwitchAdmin', 'headerModeSwitcher', 'adminPanelView', 'portableControlBar', 'adminLoginModal', 'adminPasswordModal'];

      for (var h = 0; h < hideList.length; h++) {
        var sel = String(hideList[h] || '').trim();
        if (!sel) continue;
        var node = (sel.charAt(0) === '#' || sel.charAt(0) === '.' || sel.charAt(0) === '[')
          ? document.querySelector(sel)
          : document.getElementById(sel);
        if (node) {
          node.style.display = 'none';
          node.setAttribute('aria-hidden', 'true');
        }
      }

      if (typeof window.switchMode === 'function' && !window.__smWrappedSwitchMode) {
        var origSwitch = window.switchMode;
        window.switchMode = function (mode) {
          if (mode === 'admin') return;
          return origSwitch.apply(this, arguments);
        };
        window.__smWrappedSwitchMode = true;
      }

      // Bypass module's own login gate if configured
      if (fmap.bypass_auth_gate_id) {
        var gate = document.getElementById(fmap.bypass_auth_gate_id);
        var ws = fmap.show_workspace_id ? document.getElementById(fmap.show_workspace_id) : null;
        if (gate) {
          gate.classList.add('hidden');
          gate.style.display = 'none';
        }
        if (ws) ws.classList.remove('hidden');
      }
    }

    if (ctx.as_admin) return;

    // B. Explicit Field Map Injection (configured in sm_modules_registry)
    var profileLookup = {
      firstName: prof.firstName,
      lastName: prof.lastName,
      fullName: fullName,
      nationalId: prof.nationalId,
      grade: prof.grade,
      major: prof.major,
      studentMobile: prof.studentMobile,
      birthDay: prof.birthDay,
      birthMonth: prof.birthMonth,
      birthYear: prof.birthYear
    };
    var lockable = { firstName: true, lastName: true, fullName: true, nationalId: true, studentMobile: true };

    var explicitFields = (fmap.fields && typeof fmap.fields === 'object') ? fmap.fields : {};
    var mappedAny = false;
    for (var pKey in explicitFields) {
      if (Object.prototype.hasOwnProperty.call(explicitFields, pKey)) {
        var domId = String(explicitFields[pKey] || '').trim();
        if (!domId) continue;
        var el = document.getElementById(domId);
        if (el && setElValue(el, profileLookup[pKey], !!lockable[pKey])) {
          mappedAny = true;
        }
      }
    }

    // C. Smart Auto-Heuristic for Future Connected Systems (if no explicit field_map provided)
    if (!mappedAny) {
      var autoPatterns = [
        { key: 'fullName',      selectors: '[data-sm-field="fullName"], [name="fullName"], [name="studentName"], #fullName, #studentName' },
        { key: 'firstName',     selectors: '[data-sm-field="firstName"], [name="firstName"], #firstName, #fld_firstName, #sp_firstName' },
        { key: 'lastName',      selectors: '[data-sm-field="lastName"], [name="lastName"], #lastName, #fld_lastName, #sp_lastName' },
        { key: 'nationalId',    selectors: '[data-sm-field="nationalId"], [name="nationalId"], #nationalId, #fld_nationalId, #sp_nationalId' },
        { key: 'studentMobile', selectors: '[data-sm-field="studentMobile"], [name="studentMobile"], [name="mobile"], #studentMobile, #mobile, #fld_studentMobile, #sp_mobile' },
        { key: 'grade',         selectors: '[data-sm-field="grade"], [name="grade"], #grade, #fld_grade, #sp_grade' },
        { key: 'major',         selectors: '[data-sm-field="major"], [name="major"], #major, #fld_major, #sp_major' }
      ];
      for (var a = 0; a < autoPatterns.length; a++) {
        var found = document.querySelectorAll(autoPatterns[a].selectors);
        for (var j = 0; j < found.length; j++) {
          setElValue(found[j], profileLookup[autoPatterns[a].key], !!lockable[autoPatterns[a].key]);
        }
      }
    }

    // D. Photo Injection
    if (prof.photoDataUrl) {
      var photoPairs = Array.isArray(fmap.photos) ? fmap.photos : [
        ['headerStudentPhoto', 'headerPhotoPlaceholder'],
        ['formStudentPhoto', 'formPhotoPlaceholder'],
        ['stuAccountPhotoImg', 'stuAccountPhotoIcon']
      ];
      for (var p = 0; p < photoPairs.length; p++) {
        if (Array.isArray(photoPairs[p])) {
          applyPhoto(photoPairs[p][0], photoPairs[p][1], prof.photoDataUrl);
        }
      }
    }
  }

  function applyTheme(mode) {
    try {
      if (typeof window.setDisplayThemeMode === 'function') {
        window.setDisplayThemeMode(mode);
      } else {
        document.body.classList.remove('mode-light', 'mode-dark');
        document.body.classList.add(mode === 'dark' ? 'mode-dark' : 'mode-light');
      }
    } catch (e) {}
    for (var i = 0; i < themeListeners.length; i++) {
      try { themeListeners[i](mode); } catch (e) {}
    }
  }

  window.addEventListener('message', function (ev) {
    var msg = ev.data || {};
    if (msg.source === 'SM_PORTAL') {
      if (msg.type === 'set_theme' && msg.theme) applyTheme(msg.theme);
      else if (msg.type === 'profile_updated' && msg.profile) {
        ctx.profile = msg.profile;
        syncDomWithPortal();
        for (var i = 0; i < profileListeners.length; i++) {
          try { profileListeners[i](ctx.profile); } catch (e) {}
        }
      } else if (msg.type === 'force_sync') {
        isDirty = true;
        pushToParent();
      }
    }
  });

  document.addEventListener('DOMContentLoaded', function () {
    applyTheme(ctx.theme || 'light');
    syncDomWithPortal();
    setTimeout(syncDomWithPortal, 350);
    setTimeout(syncDomWithPortal, 1200);
    if (typeof MutationObserver !== 'undefined') {
      var moTimer = null;
      var observer = new MutationObserver(function () {
        if (moTimer) clearTimeout(moTimer);
        moTimer = setTimeout(syncDomWithPortal, 250);
      });
      observer.observe(document.body, { childList: true, subtree: true });
    }
    postToParent('module_ready', { version: ctx.module_version, module_key: ctx.module_key });
  });
})();
