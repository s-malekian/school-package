(function () {
  'use strict';

  var ctx = window.__SM_CLOUD_BOOT__;
  if (!ctx) return;

  var autoSaveEnabled = (ctx.auto_save !== false);
  var bridgeNonce = String(ctx.bridge_nonce || '');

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
  var themeListeners = [];

  function postToParent(type, payload) {
    try {
      if (window.parent && window.parent !== window) {
        window.parent.postMessage({
          source: 'SM_CLOUD_BRIDGE',
          nonce: bridgeNonce,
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
    for (var i = 0; i < keys.length; i++) totalSize += (memStore[keys[i]] || '').length;
    return { keys_count: keys.length, bytes: totalSize, updated_client: new Date().toISOString() };
  }

  function pushToParent(forceEvenIfClean) {
    if (!isDirty && !forceEvenIfClean) return;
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
    if (!autoSaveEnabled) {
      postToParent('sync_status', { status: 'manual_pending' });
      return;
    }
    postToParent('sync_status', { status: 'pending' });
    if (syncTimer) clearTimeout(syncTimer);
    syncTimer = setTimeout(function () { pushToParent(false); }, 650);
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
      get length() { return Object.keys(memStore).length; }
    };
    Object.defineProperty(window, 'localStorage', {
      configurable: true,
      enumerable: true,
      get: function () { return virtualStorage; }
    });
  } catch (e) {}

  window.addEventListener('pagehide', function () { if (autoSaveEnabled) pushToParent(false); });
  window.addEventListener('beforeunload', function () { if (autoSaveEnabled) pushToParent(false); });

  var sdk = {
    hubVersion: ctx.hub_version || '8.6.0',
    moduleKey: ctx.module_key,
    moduleVersion: ctx.module_version,
    context: ctx,
    isAutoSave: function () { return autoSaveEnabled; },
    getAllStudentRecords: function () { return ctx.student_records || []; },
    saveData: function (obj) {
      memStore['__sm_hub_app_data__'] = JSON.stringify(obj || {});
      isDirty = true;
      pushToParent(true);
    },
    loadData: function () {
      try { return JSON.parse(memStore['__sm_hub_app_data__'] || 'null'); } catch (e) { return null; }
    },
    forceSync: function () { pushToParent(true); },
    onThemeChange: function (cb) { if (typeof cb === 'function') themeListeners.push(cb); }
  };
  window.SMHub = sdk;
  window.SMCloudBridge = sdk;

  function applyStudentIsolation() {
    if (ctx.as_admin) return;
    var hideList = Array.isArray(ctx.hide_for_student) && ctx.hide_for_student.length
      ? ctx.hide_for_student
      : ['btnSwitchAdmin', 'headerModeSwitcher', 'adminPanelView', 'portableControlBar', 'adminLoginModal', 'adminPasswordModal'];

    for (var h = 0; h < hideList.length; h++) {
      var sel = String(hideList[h] || '').trim();
      if (!sel || sel === 'stuTabBtn_account' || sel === 'studentAuthGateView') continue;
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
  }

  function applyTheme(mode) {
    try {
      if (typeof window.setDisplayThemeMode === 'function') window.setDisplayThemeMode(mode);
      else {
        document.body.classList.remove('mode-light', 'mode-dark');
        document.body.classList.add(mode === 'dark' ? 'mode-dark' : 'mode-light');
      }
    } catch (e) {}
    for (var i = 0; i < themeListeners.length; i++) {
      try { themeListeners[i](mode); } catch (e) {}
    }
  }

  // Forward user activity to parent portal so idle timer resets when student works inside module
  var lastActivityPing = 0;
  function pingActivity() {
    var now = Date.now();
    if (now - lastActivityPing > 15000) {
      lastActivityPing = now;
      postToParent('user_activity', {});
    }
  }

  window.addEventListener('message', function (ev) {
    var msg = ev.data || {};
    if (msg.source !== 'SM_PORTAL') return;
    if (bridgeNonce && msg.nonce && msg.nonce !== bridgeNonce) return;
    if (msg.type === 'set_theme' && msg.theme) applyTheme(msg.theme);
    else if (msg.type === 'force_sync') pushToParent(true);
    else if (msg.type === 'set_auto_save') {
      autoSaveEnabled = !!msg.enabled;
      if (autoSaveEnabled && isDirty) pushToParent(false);
    }
  });

  document.addEventListener('DOMContentLoaded', function () {
    applyTheme(ctx.theme || 'light');
    applyStudentIsolation();

    // Activate Student Security Shield inside embedded module automatically!
    if (!ctx.as_admin && ctx.security_policy && window.SMShield) {
      window.SMShield.activate(ctx.security_policy, function (evtType) {
        postToParent('security_event', { event_type: evtType, module_key: ctx.module_key });
      });
    }

    document.addEventListener('click', pingActivity, true);
    document.addEventListener('keydown', pingActivity, true);
    document.addEventListener('touchstart', pingActivity, true);

    setTimeout(function () { applyStudentIsolation(); applyTheme(ctx.theme || 'light'); }, 380);
    if (typeof MutationObserver !== 'undefined') {
      var moTimer = null;
      var observer = new MutationObserver(function () {
        if (moTimer) clearTimeout(moTimer);
        moTimer = setTimeout(applyStudentIsolation, 250);
      });
      observer.observe(document.body, { childList: true, subtree: true });
    }
    postToParent('module_ready', { version: ctx.module_version, module_key: ctx.module_key, auto_save: autoSaveEnabled });
  });
})();
