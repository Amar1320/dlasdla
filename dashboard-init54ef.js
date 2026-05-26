/**
 * 3arbHost Dashboard Initialization
 * Handles: notifications bell, real-time updates, sidebar, toasts, API helpers
 * Version: 2.0
 */
(function() {
  'use strict';

  // ===== CONFIG (set by inline script in dashboard.ejs) =====
  var C = window.__3arb || {};
  var htmlLang = (document.documentElement.getAttribute('lang') || '').toLowerCase();
  var htmlDir = (document.documentElement.getAttribute('dir') || '').toLowerCase();
  var lang = String(C.lang || htmlLang || '').toLowerCase();
  var isAr =
    C.isAr === true ||
    lang === 'ar' ||
    lang.indexOf('ar-') === 0 ||
    lang.indexOf('ar_') === 0 ||
    String(C.dir || '').toLowerCase() === 'rtl' ||
    htmlDir === 'rtl';
  var userId = C.userId;
  var csrf   = C.csrf || '';
  var dir    = C.dir || 'ltr';

  console.log('[3arbHost] dashboard-init v2 | user=' + userId + ' lang=' + C.lang);

  // ===================================================================
  //  SIDEBAR
  // ===================================================================
  function toggleSidebar() {
    var s = document.querySelector('.sidebar');
    var o = document.querySelector('.sidebar-overlay');
    if (s) s.classList.toggle('open');
    if (o) o.classList.toggle('active');
  }
  window.toggleSidebar = toggleSidebar;

  // Close sidebar on mobile nav-link click
  document.querySelectorAll('.sidebar .nav-item').forEach(function(link) {
    link.addEventListener('click', function() {
      if (window.innerWidth <= 768) {
        var s = document.querySelector('.sidebar');
        var o = document.querySelector('.sidebar-overlay');
        if (s) s.classList.remove('open');
        if (o) o.classList.remove('active');
      }
    });
  });

  // Close sidebar when clicking outside on mobile
  document.addEventListener('click', function(e) {
    if (window.innerWidth > 768) return;
    var sidebar = document.querySelector('.sidebar');
    var toggle  = document.querySelector('.mobile-toggle');
    if (sidebar && sidebar.classList.contains('open') &&
        !sidebar.contains(e.target) &&
        !(toggle && toggle.contains(e.target))) {
      sidebar.classList.remove('open');
      var o = document.querySelector('.sidebar-overlay');
      if (o) o.classList.remove('active');
    }
  });

  // ===================================================================
  //  NOTIFICATION BELL & DROPDOWN
  // ===================================================================
  var bellEl     = document.getElementById('notifBell');
  var dropdownEl = document.getElementById('notifDropdown');
  var badgeEl    = document.getElementById('notifBadge');
  var listEl     = document.getElementById('notifList');

  if (bellEl && dropdownEl) {
    // 1) Click bell → toggle dropdown
    bellEl.addEventListener('click', function(e) {
      e.stopPropagation();
      var opened = dropdownEl.classList.toggle('active');
      console.log('[BELL] click → open=' + opened);
      if (opened) refreshNotifications();
    });

    // 2) Click inside dropdown → don't close
    dropdownEl.addEventListener('click', function(e) {
      e.stopPropagation();
    });

    // 3) Click anywhere else → close dropdown
    document.addEventListener('click', function() {
      if (dropdownEl.classList.contains('active')) {
        dropdownEl.classList.remove('active');
      }
    });

    console.log('[BELL] Listeners attached');
  } else {
    console.warn('[BELL] DOM elements missing. bell=' + !!bellEl + ' dropdown=' + !!dropdownEl);
  }

  // ===================================================================
  //  FETCH NOTIFICATIONS (HTTP)
  // ===================================================================
  function refreshNotifications() {
    fetch('/dashboard/notifications/data?limit=20', {
      headers: { 'X-Requested-With': 'XMLHttpRequest' },
      credentials: 'same-origin'
    })
    .then(function(r) {
      if (!r.ok) throw new Error('HTTP ' + r.status);
      return r.json();
    })
    .then(function(d) {
      if (d && d.success) {
        renderDropdown(d.notifications || []);
        updateBadge(d.unreadCount || 0);
        console.log('[NOTIF] Loaded ' + (d.notifications || []).length + ' items, unread=' + d.unreadCount);
      }
    })
    .catch(function(err) {
      console.error('[NOTIF] fetch error:', err);
    });
  }
  // Expose for child pages (notifications.ejs etc.)
  window.refreshNotificationsFallback = refreshNotifications;

  // ===================================================================
  //  BADGE
  // ===================================================================
  function updateBadge(count) {
    if (!badgeEl) return;
    count = parseInt(count) || 0;
    if (count > 0) {
      badgeEl.textContent = count > 99 ? '99+' : String(count);
      badgeEl.style.display = 'flex';
    } else {
      badgeEl.style.display = 'none';
    }
  }

  // ===================================================================
  //  RENDER DROPDOWN LIST
  // ===================================================================
  function renderDropdown(items) {
    if (!listEl) return;
    if (!items || items.length === 0) {
      listEl.innerHTML = '<div class="notification-empty">' +
        '<svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">' +
        '<path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"></path>' +
        '<path d="M13.73 21a2 2 0 0 1-3.46 0"></path></svg>' +
        '<span>' + (isAr ? 'لا توجد إشعارات' : 'No notifications') + '</span></div>';
      return;
    }
    listEl.innerHTML = items.map(function(n) {
      var title = isAr ? (n.title_ar || n.title) : n.title;
      var msg   = isAr ? (n.message_ar || n.message) : n.message;
      var safeLink = (n.link || '').replace(/'/g, "\\'");
      return '<div class="notification-item ' + (n.is_read ? '' : 'unread') +
        '" onclick="openNotification(' + n.id + ',\'' + safeLink + '\')">' +
        '<div class="notification-icon">' + (n.icon || '🔔') + '</div>' +
        '<div class="notification-content">' +
          '<div class="notification-title">' + _esc(title) + '</div>' +
          '<div class="notification-message">' + _esc(msg) + '</div>' +
          '<div class="notification-time">' + _timeAgo(n.created_at) + '</div>' +
        '</div></div>';
    }).join('');
  }

  function _esc(s) {
    if (!s) return '';
    var d = document.createElement('div');
    d.textContent = s;
    return d.innerHTML;
  }

  // ===================================================================
  //  NOTIFICATION ACTIONS
  // ===================================================================
  function openNotification(id, link) {
    fetch('/dashboard/notifications/' + id + '/read', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-CSRF-Token': csrf },
      credentials: 'same-origin'
    }).catch(function() {});
    if (link && link !== 'null' && link !== '') {
      window.location.href = link;
    }
  }
  window.openNotification = openNotification;

  function markAllRead() {
    fetch('/dashboard/notifications/read-all', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-CSRF-Token': csrf },
      credentials: 'same-origin'
    })
    .then(function() {
      document.querySelectorAll('.notification-item.unread').forEach(function(el) {
        el.classList.remove('unread');
      });
      updateBadge(0);
    })
    .catch(function() {});
  }
  window.markAllRead = markAllRead;

  // ===================================================================
  //  SOCKET.IO (real-time enhancement)
  // ===================================================================
  window._notifSocket = null;

  try {
    if (typeof io === 'function' && userId) {
      var socket = io({ path: '/socket.io', transports: ['websocket', 'polling'] });
      window._notifSocket = socket;

      socket.on('connect', function() {
        console.log('[WS] Connected id=' + socket.id);
        socket.emit('authenticate', userId);
      });

      socket.on('notification_count', function(count) {
        updateBadge(count);
      });

      socket.on('notification', function(notif) {
        console.log('[WS] Incoming notification id=' + (notif ? notif.id : '?'));
        // Update badge
        var cur = parseInt(badgeEl ? badgeEl.textContent : '0') || 0;
        updateBadge(cur + 1);
        // Animate bell
        _animateBell();
        _playSound();
        // Toast
        var msg = isAr ? (notif.message_ar || notif.message) : notif.message;
        showToast(msg, 'info');
        // If dropdown is open, refresh
        if (dropdownEl && dropdownEl.classList.contains('active')) {
          refreshNotifications();
        }
      });

      socket.on('notifications', function(list) {
        renderDropdown(list || []);
      });

      socket.on('disconnect', function() {
        console.log('[WS] Disconnected');
      });

      console.log('[WS] Socket created');
    } else {
      console.log('[WS] Skipped (io=' + (typeof io) + ', userId=' + userId + ')');
    }
  } catch (e) {
    console.error('[WS] Init error:', e);
  }

  // ===================================================================
  //  POLLING (badge keep-alive, works with or without socket)
  // ===================================================================
  setInterval(function() {
    fetch('/dashboard/notifications/data?limit=1', {
      headers: { 'X-Requested-With': 'XMLHttpRequest' },
      credentials: 'same-origin'
    })
    .then(function(r) { return r.ok ? r.json() : null; })
    .then(function(d) {
      if (d && d.success) updateBadge(d.unreadCount || 0);
    })
    .catch(function() {});
  }, 15000);

  // Initial load
  refreshNotifications();

  // ===================================================================
  //  BELL ANIMATION & SOUND
  // ===================================================================
  function _animateBell() {
    var svg = bellEl ? bellEl.querySelector('svg') : null;
    if (svg) {
      svg.style.animation = 'bellShake 0.6s ease';
      setTimeout(function() { svg.style.animation = ''; }, 700);
    }
  }

  function _playSound() {
    try {
      var ctx = new (window.AudioContext || window.webkitAudioContext)();
      var osc = ctx.createOscillator();
      var gain = ctx.createGain();
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.frequency.setValueAtTime(800, ctx.currentTime);
      osc.frequency.setValueAtTime(600, ctx.currentTime + 0.1);
      gain.gain.setValueAtTime(0.3, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.3);
      osc.start(ctx.currentTime);
      osc.stop(ctx.currentTime + 0.3);
    } catch (e) {}
  }

  // ===================================================================
  //  TIME AGO
  // ===================================================================
  function _timeAgo(dateStr) {
    var secs = Math.floor((Date.now() - new Date(dateStr).getTime()) / 1000);
    var intervals = [
      [31536000, isAr ? 'سنة' : 'year'],
      [2592000,  isAr ? 'شهر' : 'month'],
      [86400,    isAr ? 'يوم' : 'day'],
      [3600,     isAr ? 'ساعة' : 'hour'],
      [60,       isAr ? 'دقيقة' : 'min']
    ];
    for (var i = 0; i < intervals.length; i++) {
      var c = Math.floor(secs / intervals[i][0]);
      if (c >= 1) return isAr ? 'منذ ' + c + ' ' + intervals[i][1] : c + ' ' + intervals[i][1] + ' ago';
    }
    return isAr ? 'الآن' : 'Just now';
  }

  // ===================================================================
  //  TOAST NOTIFICATIONS
  // ===================================================================
  function showToast(message, type) {
    type = type || 'success';
    var side = dir === 'rtl' ? 'left' : 'right';
    var alertCls = type === 'error' ? 'danger' : type;
    var icon = type === 'success' ? '✅' : type === 'error' ? '❌' : 'ℹ️';
    var el = document.createElement('div');
    el.className = 'alert alert-' + alertCls;
    el.style.cssText = 'position:fixed;top:20px;' + side + ':20px;z-index:9999;' +
      'max-width:350px;animation:fadeIn .3s ease;transition:opacity .3s;';
    el.innerHTML = '<div style="display:flex;align-items:center;gap:.5rem">' +
      '<span>' + icon + '</span><span>' + message + '</span></div>';
    document.body.appendChild(el);
    setTimeout(function() {
      el.style.opacity = '0';
      setTimeout(function() { if (el.parentNode) el.remove(); }, 300);
    }, 3500);
  }
  window.showToast = showToast;

  // ===================================================================
  //  CSRF & API HELPERS
  // ===================================================================
  function getCSRFToken() { return csrf; }
  window.getCSRFToken = getCSRFToken;

  function fetchWithCSRF(url, options) {
    options = options || {};
    var h = options.headers || {};
    h['Content-Type'] = h['Content-Type'] || 'application/json';
    h['X-CSRF-Token'] = csrf;
    if (options.body instanceof FormData) delete h['Content-Type'];
    options.headers = h;
    return fetch(url, options);
  }
  window.fetchWithCSRF = fetchWithCSRF;

  function api(url, method, data) {
    method = method || 'GET';
    var opts = {
      method: method,
      headers: {
        'Content-Type': 'application/json',
        'X-CSRF-Token': csrf
      }
    };

    if (data) opts.body = JSON.stringify(data);

    return fetch(url, opts).then(function(res) {
      return res.json().then(function(result) {
        if (!res.ok) throw new Error(result.error_ar || result.error || 'Error');
        return result;
      });
    });
  }
  window.api = api;

  // ===================================================================
  //  DOM-READY HANDLERS
  // ===================================================================
  document.addEventListener('DOMContentLoaded', function() {
    // Sidebar overlay click
    var overlay = document.querySelector('.sidebar-overlay');
    if (overlay) overlay.addEventListener('click', toggleSidebar);

    // Close sidebar on resize
    window.addEventListener('resize', function() {
      if (window.innerWidth > 768) {
        var s = document.querySelector('.sidebar');
        var o = document.querySelector('.sidebar-overlay');
        if (s) s.classList.remove('open');
        if (o) o.classList.remove('active');
      }
    });

    // Image fallback handler
    document.querySelectorAll('img[data-fallback]').forEach(function(img) {
      img.addEventListener('error', function() {
        var fb = this.getAttribute('data-fallback');
        if (fb && this.src !== fb) this.src = fb;
      }, { once: true });
    });
  });

  console.log('[3arbHost] dashboard-init ready');
})();
