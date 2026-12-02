(function () {
  'use strict';

  var activePolicy = null;
  var activeWatermark = '';
  var reportCallback = null;
  var initialized = false;
  var devtoolsTimer = null;
  var lastReported = {};
  var devtoolsLocked = false;
  var privacyBlurred = false;
  var wmObserver = null;

  function isEditableTarget(el) {
    if (!el) return false;
    var tag = (el.tagName || '').toUpperCase();
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || tag === 'OPTION') return true;
    if (el.isContentEditable) return true;
    return false;
  }

  function reportEvent(evtType) {
    if (!reportCallback) return;
    var now = Date.now();
    if (lastReported[evtType] && (now - lastReported[evtType]) < 45000) return;
    lastReported[evtType] = now;
    try { reportCallback(evtType); } catch (e) {}
  }

  function ensureShieldStyle() {
    if (document.getElementById('smShieldCoreStyle')) return;
    var st = document.createElement('style');
    st.id = 'smShieldCoreStyle';
    st.textContent =
      'body.sm-shield-noselect, body.sm-shield-noselect * { -webkit-user-select: none !important; -moz-user-select: none !important; -ms-user-select: none !important; user-select: none !important; -webkit-touch-callout: none !important; }' +
      'body.sm-shield-noselect input, body.sm-shield-noselect textarea, body.sm-shield-noselect select, body.sm-shield-noselect option, body.sm-shield-noselect [contenteditable="true"] { -webkit-user-select: text !important; -moz-user-select: text !important; -ms-user-select: text !important; user-select: text !important; }' +
      '#smShieldWatermark { position: fixed; inset: 0; pointer-events: none !important; z-index: 9998; background-repeat: repeat; opacity: 0.085; }' +
      '#smShieldOverlay { position: fixed; inset: 0; z-index: 2147483640; background: rgba(6, 11, 24, 0.94); backdrop-filter: blur(14px); -webkit-backdrop-filter: blur(14px); color: #f8fafc; display: none; flex-direction: column; align-items: center; justify-content: center; text-align: center; padding: 24px; font-family: Vazirmatn, Tahoma, sans-serif; direction: rtl; }' +
      '#smShieldOverlay.show { display: flex !important; }' +
      '#smShieldOverlay .sm-sh-card { max-width: 390px; width: 100%; background: #0f172a; border: 1.5px solid rgba(251, 113, 133, 0.48); border-radius: 20px; padding: 22px 20px; box-shadow: 0 24px 60px rgba(0,0,0,0.75); }' +
      '#smShieldOverlay .sm-sh-btn { margin-top: 14px; border: none; border-radius: 10px; padding: 9px 18px; background: linear-gradient(125deg,#4f46e5,#2563eb); color: #fff; font-family: inherit; font-size: 13px; font-weight: 800; cursor: pointer; }';
    (document.head || document.documentElement).appendChild(st);
  }

  function ensureOverlay() {
    var ov = document.getElementById('smShieldOverlay');
    if (ov) return ov;
    ov = document.createElement('div');
    ov.id = 'smShieldOverlay';
    ov.innerHTML =
      '<div class="sm-sh-card">' +
        '<div style="font-size:34px;margin-bottom:8px" id="smShIcon">🛡️</div>' +
        '<div style="font-size:15px;font-weight:900;margin-bottom:8px;color:#fff" id="smShTitle">محافظت امنیتی فعال است</div>' +
        '<div style="font-size:12.5px;color:#cbd5e1;line-height:1.85" id="smShMsg"></div>' +
        '<button type="button" class="sm-sh-btn" id="smShResumeBtn">ادامه و بازگشت به صفحه</button>' +
      '</div>';
    document.body.appendChild(ov);
    var btn = document.getElementById('smShResumeBtn');
    if (btn) {
      btn.addEventListener('click', function () {
        if (!devtoolsLocked) {
          privacyBlurred = false;
          ov.classList.remove('show');
        }
      });
    }
    return ov;
  }

  function showOverlay(icon, title, msg, allowResume) {
    if (!document.body) return;
    var ov = ensureOverlay();
    var iEl = document.getElementById('smShIcon');
    var tEl = document.getElementById('smShTitle');
    var mEl = document.getElementById('smShMsg');
    var bEl = document.getElementById('smShResumeBtn');
    if (iEl) iEl.textContent = icon;
    if (tEl) tEl.textContent = title;
    if (mEl) mEl.textContent = msg;
    if (bEl) bEl.style.display = allowResume ? 'inline-block' : 'none';
    ov.classList.add('show');
  }

  function hideOverlay() {
    var ov = document.getElementById('smShieldOverlay');
    if (ov) ov.classList.remove('show');
  }

  function removeWatermark() {
    if (wmObserver) { try { wmObserver.disconnect(); } catch (e) {} wmObserver = null; }
    var el = document.getElementById('smShieldWatermark');
    if (el && el.parentNode) el.parentNode.removeChild(el);
  }

  function applyWatermark() {
    removeWatermark();
    if (!activePolicy || !activePolicy.student_watermark || !activeWatermark || !document.body) return;
    var safeText = String(activeWatermark).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    var svg = '<svg xmlns="http://www.w3.org/2000/svg" width="300" height="190">' +
      '<text x="150" y="95" text-anchor="middle" fill="#64748b" font-family="Tahoma, sans-serif" font-size="13" font-weight="700" transform="rotate(-24 150 95)">' + safeText + '</text>' +
      '</svg>';
    var dataUri = 'url("data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg) + '")';

    var div = document.createElement('div');
    div.id = 'smShieldWatermark';
    div.style.backgroundImage = dataUri;
    document.body.appendChild(div);

    // Anti-tamper observer: immediately restores watermark if removed via inspect
    if (typeof MutationObserver !== 'undefined') {
      wmObserver = new MutationObserver(function () {
        if (activePolicy && activePolicy.student_watermark && activeWatermark && !document.getElementById('smShieldWatermark')) {
          applyWatermark();
        }
      });
      wmObserver.observe(document.body, { childList: true });
    }
  }

  function onContextMenu(e) {
    if (!activePolicy || !activePolicy.block_right_click) return;
    if (isEditableTarget(e.target)) return;
    e.preventDefault();
    reportEvent('right_click_blocked');
  }

  function onDragStart(e) {
    if (!activePolicy || !activePolicy.block_right_click) return;
    if (isEditableTarget(e.target)) return;
    e.preventDefault();
  }

  function onKeyDown(e) {
    if (!activePolicy) return;
    var key = String(e.key || '').toLowerCase();
    var code = e.keyCode || 0;
    var ctrl = !!(e.ctrlKey || e.metaKey);
    var shift = !!e.shiftKey;

    // PrintScreen detection
    if (activePolicy.privacy_blur && (key === 'printscreen' || code === 44)) {
      privacyBlurred = true;
      showOverlay('🔒', 'محافظت از محرمانگی صفحه', 'تلاش برای ثبت تصویر صفحه شناسایی شد. این رویداد در تاریخچه امنیتی ثبت گردید.', true);
      reportEvent('printscreen_attempt');
      try { if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(''); } catch (err) {}
      return;
    }

    if (!activePolicy.block_shortcuts) return;

    // F12
    if (key === 'f12' || code === 123) {
      e.preventDefault();
      e.stopPropagation();
      reportEvent('shortcut_blocked');
      return;
    }
    // Ctrl+Shift+I / J / C / K
    if (ctrl && shift && (key === 'i' || key === 'j' || key === 'c' || key === 'k' || code === 73 || code === 74 || code === 67)) {
      e.preventDefault();
      e.stopPropagation();
      reportEvent('shortcut_blocked');
      return;
    }
    // Ctrl+U (View Source), Ctrl+S (Save Page), Ctrl+P (Print)
    if (ctrl && (key === 'u' || key === 's' || key === 'p' || code === 85 || code === 83 || code === 80)) {
      e.preventDefault();
      e.stopPropagation();
      reportEvent('shortcut_blocked');
      return;
    }
    // Ctrl+C / Ctrl+A outside editable inputs
    if (ctrl && (key === 'c' || key === 'a' || code === 67 || code === 65) && !isEditableTarget(e.target)) {
      e.preventDefault();
      e.stopPropagation();
      return;
    }
  }

  function onCopy(e) {
    if (!activePolicy || !activePolicy.block_text_select) return;
    if (isEditableTarget(e.target)) return;
    e.preventDefault();
  }

  function onVisibilityChange() {
    if (!activePolicy || !activePolicy.privacy_blur || devtoolsLocked) return;
    if (document.hidden) {
      privacyBlurred = true;
      showOverlay('🛡️', 'صفحه به حالت محرمانه رفت', 'به دلیل خروج موقت از صفحه، محتوا برای حفظ امنیت مخفی شد. برای ادامه کلیک کنید.', true);
    }
  }

  function checkDevToolsLoop() {
    if (!activePolicy || !activePolicy.devtools_guard) return;
    // Skip mobile phones to avoid false positives from virtual keyboards or browser toolbars
    var isDesktop = (window.screen && window.screen.width >= 920) && (window.outerWidth >= 900);
    if (!isDesktop) return;

    var wGap = Math.abs((window.outerWidth || 0) - (window.innerWidth || 0));
    var hGap = Math.abs((window.outerHeight || 0) - (window.innerHeight || 0));
    var suspicious = (wGap > 180) || (hGap > 180);

    if (suspicious) {
      if (!devtoolsLocked) {
        devtoolsLocked = true;
        showOverlay('⚠️', 'هشدار امنیتی: ابزار توسعه‌دهنده باز است', 'برای ادامه استفاده از سامانه، لطفاً پنجره Inspect / DevTools مرورگر را ببندید. این رویداد ثبت شد.', false);
        reportEvent('devtools_detected');
      }
    } else if (devtoolsLocked) {
      devtoolsLocked = false;
      if (!privacyBlurred) hideOverlay();
    }
  }

  function bindEventsOnce() {
    if (initialized) return;
    initialized = true;
    document.addEventListener('contextmenu', onContextMenu, true);
    document.addEventListener('dragstart', onDragStart, true);
    document.addEventListener('keydown', onKeyDown, true);
    document.addEventListener('copy', onCopy, true);
    document.addEventListener('visibilitychange', onVisibilityChange);
  }

  window.SMShield = {
    activate: function (policy, watermarkText, onReportFn) {
      if (!policy || typeof policy !== 'object') {
        this.deactivate();
        return;
      }
      activePolicy = policy;
      activeWatermark = watermarkText || '';
      reportCallback = typeof onReportFn === 'function' ? onReportFn : null;

      ensureShieldStyle();
      bindEventsOnce();

      if (document.body) {
        document.body.classList.toggle('sm-shield-noselect', !!activePolicy.block_text_select);
      }
      applyWatermark();

      if (devtoolsTimer) { clearInterval(devtoolsTimer); devtoolsTimer = null; }
      if (activePolicy.devtools_guard) {
        devtoolsTimer = setInterval(checkDevToolsLoop, 1500);
      }
    },

    deactivate: function () {
      activePolicy = null;
      activeWatermark = '';
      devtoolsLocked = false;
      privacyBlurred = false;
      if (devtoolsTimer) { clearInterval(devtoolsTimer); devtoolsTimer = null; }
      if (document.body) document.body.classList.remove('sm-shield-noselect');
      removeWatermark();
      hideOverlay();
    }
  };
})();
