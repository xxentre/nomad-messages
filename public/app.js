/* Nomad Messages 1.3.0 — web app (also runs inside N-Messages for Android and N-Messages for Mac). No outside libraries; works offline on nomad1. */
(function () {
'use strict';
var VERSION = '1.3.0';
// 1.1.1: the Admin setting "Admins can read all conversations" (on to start). x = the /api/public answer or S.settings.
function adminReadsAll(x) { x = x || (S && S.settings) || {}; return x.admin_read_all !== false; }
function adminRuleText(x) { return adminReadsAll(x) ? 'Admins can read all conversations on this server.' : "🔒 Admins can't open chats they aren't in. Only the people in a chat can read it."; }
var COLORS = ['#2e7d6b', '#3d6fb6', '#b5543c', '#8a5bb5', '#c08a1e', '#3f8f3a', '#c2477a', '#4f6d7a', '#6b6b6b', '#1f8fa3'];
var QUICK = ['👍', '❤️', '😂', '😮', '😢', '🙏'];
var MAXPICS = 6;
var APP = window.NMApp || null;
var MAC = !!(APP && APP.platform && APP.platform() === 'mac');   // N-Messages for Mac
// No Android app built on nomad1 (a web-only install): every Android part stays hidden.
function noApk() { return !APP && !(S && S.android && S.android.apk); }
// In N-Messages for Mac, "phone" wording becomes "Mac".
function macWords(t) {
  if (!MAC || typeof t !== 'string') return t;
  return t.replace(/📱 This phone \(N-Messages\)/g, '💻 This Mac (N-Messages)').replace(/this phone/g, 'this Mac').replace(/This phone/g, 'This Mac')
    .replace("Open the Android permission screen", 'Ask the Mac to allow notifications').replace("Pick one of the phone's own ringtones or notification sounds", "Pick one of the Mac's own sounds")
    .replace('even when N-Messages is closed', 'even when the N-Messages window is closed');
}          // the Android app's bridge (N-Messages); null in a browser
var BASE = '';                           // server address inside the app; '' in a browser
var NET = { online: true, why: '' };     // connection state (the app can be offline)

// ---------------------------------------------------------------- helpers
function $(sel, el) { return (el || document).querySelector(sel); }
function $$(sel, el) { return Array.prototype.slice.call((el || document).querySelectorAll(sel)); }
function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
function h(tag, attrs, kids) {
  var el = document.createElement(tag);
  if (attrs) for (var k in attrs) {
    var v = attrs[k];
    if (v == null || v === false) continue;
    if (MAC && (k === 'html' || k === 'text' || k === 'title' || k === 'placeholder')) v = macWords(v);
    if (k === 'class') el.className = v;
    else if (k === 'html') el.innerHTML = v;
    else if (k === 'text') el.textContent = v;
    else if (k.slice(0, 2) === 'on') el.addEventListener(k.slice(2), v);
    else if (k === 'style') el.style.cssText = v;
    else el.setAttribute(k, v === true ? '' : v);
  }
  (kids || []).forEach(function (c) { if (c != null) el.appendChild(typeof c === 'string' ? document.createTextNode(c) : c); });
  if (tag === 'button' && !el.title && attrs && typeof attrs.text === 'string') { var tip = TIPS[attrs.text.trim()]; if (tip) el.title = macWords(tip); }
  return el;
}
// tooltips for buttons (hover on a computer); buttons that pass their own title keep it
var TIPS = {
  '✕': 'Close', '✕ Close': 'Close', '‹': 'Previous picture', '›': 'Next picture', '▶': 'Play this sound', '▶ Preview': 'Play the selected sound', '■ Stop': 'Stop the sound',
  'Save': 'Save these settings', 'Save…': 'Shows exactly what will happen before anything is saved', '📝 Change log': "What's new in each version of N-Messages",
  '＋ Add my own sound…': 'Upload an MP3, WAV, OGG or M4A file (up to 1 MB). It is kept on nomad1 with your profile.', 'Remove picture': 'Take this picture out of the message',
  'Choose…': 'Pick the notification sound', 'Allow…': 'Open the Android permission screen', '🚪 Leave group': 'Leave this group (you can be added again)',
  '🗑 Remove from this phone': 'Delete this server\'s copy from this phone only; nothing on the server changes', '🗑 Delete': 'Delete for everyone',
  '🗑 Delete conversation': 'Delete this conversation and its messages for everyone', '🖼 Change picture': 'Choose a picture for this group', '🖥 Server address…': 'Change the Nomad Messages server address',
  '🔍 Search this conversation': 'Search the messages in this conversation', '📦 Restore Full Backup file…': 'Replace everything with a backup file from this computer',
  '📄 Export as text (.txt)': 'Save this conversation as plain text', '🌐 Export as web page (.zip)': 'Save this conversation with its pictures as a web page',
  '💾 Save to phone': 'Save this picture to the phone (Pictures › N-Messages)', '💾 Back Up Now': 'Make a backup on nomad1 now', '✏️ Rename': 'Rename this group',
  '↺ Restore from Backup…': 'Pick a backup on nomad1 to go back to', '↓ New messages': 'Jump to the newest messages', 'Update': 'Download the new version of N-Messages',
  'Try again': 'Try to reach nomad1 again', 'Sync now': 'Send waiting messages and get new ones now', 'Switch to': 'Use this server on this phone',
  'Show the Get N-Messages box again': 'Show the Get N-Messages box on this browser again', 'Rename': 'Rename this sound', 'Remove': 'Remove',
  'Open the download page': 'Open http://nomad1:8580/android', 'Open Android notification settings…': "Android's own settings for N-Messages notifications (lock screen, pop-up, badges)",
  'Load earlier messages': 'Show older messages', 'Import ▾': 'Restore a backup (Admins)', 'Export ▾': 'Save a conversation, or a full backup (Admins)',
  'From this device…': 'Pick one of the phone\'s own ringtones or notification sounds', 'Audio file…': 'Pick a sound file on this phone (up to 5 MB)',
  'Create group': 'Make the group with the people ticked', 'Create and sign in': 'Make your Admin account', '+ New': 'Start a direct message or a group chat',
  '+ Add': 'Add people to this group', '+ Add person': 'Add someone to Nomad Messages', 'Edit': 'Change this', 'Delete': 'Delete', 'Cancel': 'Close without saving',
  'Not now': 'Ask again later', 'Download': 'Download N-Messages for Android', '⬇ Get N-Messages': 'Open the N-Messages download page', '⬇ Download': 'Download N-Messages for Android',
  'Reset PIN': 'Give a temporary PIN', 'Keep': 'Keep this person', 'OK': 'Close'
};
function load(k, d) { try { var v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } }
function store(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
function fmtSize(b) { if (b < 1024) return b + ' B'; if (b < 1048576) return (b / 1024).toFixed(1) + ' KB'; if (b < 1073741824) return (b / 1048576).toFixed(1) + ' MB'; return (b / 1073741824).toFixed(2) + ' GB'; }
function tz() { return new Date().getTimezoneOffset(); }
function timeStr(ts) { return new Date(ts * 1000).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }); }
function dayKey(ts) { var d = new Date(ts * 1000); return d.getFullYear() + '-' + d.getMonth() + '-' + d.getDate(); }
function dayLabel(ts) {
  var d = new Date(ts * 1000), n = new Date(), y = new Date(); y.setDate(n.getDate() - 1);
  if (dayKey(ts) === dayKey(n / 1000)) return 'Today';
  if (dayKey(ts) === dayKey(y / 1000)) return 'Yesterday';
  var opt = { weekday: 'short', month: 'short', day: 'numeric' };
  if (d.getFullYear() !== n.getFullYear()) opt.year = 'numeric';
  return d.toLocaleDateString([], opt);
}
function shortWhen(ts) {
  if (!ts) return '';
  if (dayKey(ts) === dayKey(Date.now() / 1000)) return timeStr(ts);
  var d = new Date(ts * 1000), n = new Date();
  if ((n - d) < 6 * 86400000) return d.toLocaleDateString([], { weekday: 'short' });
  return d.toLocaleDateString([], { month: 'short', day: 'numeric' });
}
function fullWhen(ts) { return new Date(ts * 1000).toLocaleString([], { month: 'short', day: 'numeric', year: 'numeric', hour: 'numeric', minute: '2-digit' }); }
function linkify(s) {
  return esc(s).replace(/\bhttps?:\/\/[^\s<]+[^\s<.,;:!?)\]'"]/g, function (u) { return '<a href="' + u + '" target="_blank" rel="noopener noreferrer">' + u + '</a>'; });
}
var segmenter = window.Intl && Intl.Segmenter ? new Intl.Segmenter() : null;
function isBigEmoji(t) {
  t = (t || '').trim();
  if (!t || t.length > 40) return false;
  var parts = segmenter ? Array.from(segmenter.segment(t.replace(/\s+/g, ''))).map(function (x) { return x.segment; }) : Array.from(t.replace(/\s+/g, ''));
  if (!parts.length || parts.length > 3) return false;
  try { return parts.every(function (g) { return /\p{Extended_Pictographic}|\p{Regional_Indicator}/u.test(g) && !/[A-Za-z0-9]/.test(g); }); } catch (e) { return false; }
}
var EMOTICONS = [[":'(", '😢'], [':-)', '🙂'], [':)', '🙂'], [':-(', '🙁'], [':(', '🙁'], [':-D', '😄'], [':D', '😄'], [';-)', '😉'], [';)', '😉'],
  [':-P', '😛'], [':P', '😛'], [':p', '😛'], [':-O', '😮'], [':O', '😮'], [':o', '😮'], ['<3', '❤️'], ['</3', '💔'], [':|', '😐'], ['B-)', '😎'], ['XD', '😆'], ['xD', '😆'], [':*', '😘'], ['^_^', '😊']];
function emoticons(t) {
  EMOTICONS.forEach(function (p) {
    var re = new RegExp('(^|\\s)' + p[0].replace(/[-[\]{}()*+?.,\\^$|#\s]/g, '\\$&') + '(?=$|\\s|[.,!?])', 'g');
    t = t.replace(re, '$1' + p[1]);
  });
  return t;
}

// ---------------------------------------------------------------- app state
var tok = load('nm_token', '');
var dev = Object.assign({ sound: 'ping', enterSend: true, emoticons: true, textSize: 'm', muted: [], picSize: 'm', chatSounds: {}, reactNotify: true }, load('nm_device', {}));
function saveDev() { store('nm_device', dev); }
// ---- this device, as nomad1 remembers it
function devId() {
  if (APP) { try { var a = APP.deviceId && APP.deviceId(); if (a) return 'a-' + a; } catch (e) {} }
  var d = load('nm_devid', ''); if (!d) { d = 'b-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 12); store('nm_devid', d); }
  return d;
}
function devName() {
  if (APP) { try { return (APP.deviceName ? APP.deviceName() : 'Android') + ' · N-Messages'; } catch (e) { return 'N-Messages'; } }
  var u = navigator.userAgent, b = /Edg\//.test(u) ? 'Edge' : /Firefox\//.test(u) ? 'Firefox' : /Chrome\//.test(u) ? 'Chrome' : /Safari\//.test(u) ? 'Safari' : 'Browser';
  var o = /Android/.test(u) ? 'Android' : /iPhone|iPad/.test(u) ? 'iPhone/iPad' : /Mac OS X/.test(u) ? 'Mac' : /Windows/.test(u) ? 'Windows' : /Linux/.test(u) ? 'Linux' : '';
  return b + (o ? ' on ' + o : '');
}
function devBody(b) { b.dev = devId(); b.dev_name = devName(); b.dev_kind = APP ? 'app' : 'browser'; return b; }
// ---- Simple view (children)
function kid() { return !!(S && S.me && S.me.simple); }
function canEditMsg(m) {
  if (!kid()) return true;
  var mins = (S.kid && S.kid.edit_min != null) ? S.kid.edit_min : (S.settings.kid_edit_min || 0);
  return mins > 0 && Date.now() / 1000 - m.ts <= mins * 60;
}
function editMins() { return (S.kid && S.kid.edit_min != null) ? S.kid.edit_min : 0; }
// ---- emojis: one emoji = one, whatever it's made of (same rules as server.py)
function _strong(c) { return (c >= 0x1F000 && c <= 0x1FAFF) || (c >= 0x2600 && c <= 0x27BF); }
function _weak(c) { return [0xA9, 0xAE, 0x203C, 0x2049, 0x2122, 0x2139, 0x24C2, 0x3030, 0x303D, 0x3297, 0x3299].indexOf(c) >= 0 || (c >= 0x2190 && c <= 0x21FF) || (c >= 0x2300 && c <= 0x23FF) || (c >= 0x25A0 && c <= 0x25FF) || (c >= 0x2B00 && c <= 0x2BFF); }
function _ext(c) { return c === 0xFE0F || (c >= 0x1F3FB && c <= 0x1F3FF) || (c >= 0xE0020 && c <= 0xE007F) || c === 0x20E3; }
function emojiSplit(text) {
  var cps = Array.from(text || '').map(function (ch) { return ch.codePointAt(0); }), n = cps.length, i = 0, out = [];
  while (i < n) {
    var c = cps[i], start = i, nxt = i + 1 < n ? cps[i + 1] : 0;
    if (c >= 0x1F1E6 && c <= 0x1F1FF) i += (nxt >= 0x1F1E6 && nxt <= 0x1F1FF) ? 2 : 1;
    else if (((c >= 0x30 && c <= 0x39) || c === 0x23 || c === 0x2A) && (nxt === 0x20E3 || (nxt === 0xFE0F && i + 2 < n && cps[i + 2] === 0x20E3))) i += nxt === 0x20E3 ? 2 : 3;
    else if (_strong(c) || (_weak(c) && nxt === 0xFE0F)) {
      i++;
      for (;;) {
        while (i < n && _ext(cps[i])) i++;
        if (i + 1 < n && cps[i] === 0x200D && (_strong(cps[i + 1]) || _weak(cps[i + 1]))) { i += 2; continue; }
        break;
      }
    } else { out.push([String.fromCodePoint(c), false]); i++; continue; }
    out.push([String.fromCodePoint.apply(null, cps.slice(start, i)), true]);
  }
  return out;
}
function emojiCount(t) { return emojiSplit(t).filter(function (x) { return x[1]; }).length; }
function emojiKeep(t, keep) {
  var n = 0, gone = 0, res = emojiSplit(t).filter(function (x) { if (!x[1]) return true; n++; if (n > keep) { gone++; return false; } return true; }).map(function (x) { return x[0]; }).join('');
  if (gone) res = res.replace(/[ \t]{2,}/g, ' ');
  return { text: res, gone: gone };
}
// how many emojis a child can still send: {left, wait (seconds), max} — null when there's no limit
function emojiLeft() {
  var k = S && S.kid && S.kid.emoji; if (!kid() || !k) return null;
  var win = Math.max(1, k.minutes || 10) * 60, t = Date.now() / 1000;
  var log = (k.log || []).filter(function (x) { return t - x[0] < win; }); k.log = log;
  var used = log.reduce(function (a, x) { return a + x[1]; }, 0);
  var wait = log.length ? Math.max(0, Math.ceil(Math.min.apply(null, log.map(function (x) { return x[0]; })) + win - t)) : 0;
  return { left: Math.max(0, (k.max || 0) - used), wait: wait, max: k.max, minutes: k.minutes };
}
function waitText(sec) { var m = Math.max(1, Math.ceil(sec / 60)); return m + ' minute' + (m === 1 ? '' : 's'); }
function emojiUsed(n) { var k = S && S.kid && S.kid.emoji; if (k && n > 0) { (k.log = k.log || []).push([Date.now() / 1000, n]); if (APP && M) saveMirror(); } }
function noMoreEmojis() { var el = emojiLeft(); return 'No more emojis for ' + waitText(el ? el.wait : 60) + '.'; }
function boxEmojis() { var ta = $('#ta'); return ta ? emojiCount(ta.value) - (editing ? emojiCount(editing.text) : 0) : 0; }
var S = null;            // state from server
var openId = null;       // open conversation
var cache = {};          // cid -> {list, rev, more, reads, purge}
var pending = [];        // pictures waiting to send
var replyTo = null, editing = null;
var lastRev = 0, lastTick = 0, polling = false, pollGen = 0;
var lastSeenMsg = {};    // cid -> last message id we've heard (for sounds)
var audioCtx = null, soundBlocked = false;
var lastPing = 0, lastTyping = 0, readPosted = {};
var searchMode = null;   // {q, results}
var infoOpen = false;
var viewer = null;

function people() { return S ? S.people : []; }
function P(id) { return people().find(function (p) { return p.id === id; }) || { id: id, name: 'Unknown', color: '#999', deleted: true }; }
function me() { return S && S.me; }
function isAdmin() { return S && S.me.role === 'admin'; }
function C(id) { return S && S.conversations.find(function (c) { return c.id === id; }); }
function personName(id) { var p = P(id); return p.name + (p.radio ? ' 📡' : '') + (p.deleted ? ' (former member)' : ''); }
function convTitle(c) {
  if (c.type === 'dm') {
    var others = c.member ? c.members.filter(function (x) { return x !== me().id; }) : c.members;
    return others.map(personName).join(' & ') || 'Direct message';
  }
  return c.name || 'Group';
}
function avatarFor(p, cls) {
  var el = h('div', { class: 'av ' + (cls || ''), style: 'background-color:' + (p.color || '#999') + (p.avatar ? ';background-image:url(/pic/' + p.avatar + '_t.jpg)' : ''), title: p.name });
  if (!p.avatar) el.textContent = (p.name || '?').trim().charAt(0).toUpperCase();
  return el;
}
function convAvatar(c, cls) {
  if (c.type === 'dm') {
    var o = c.members.filter(function (x) { return x !== me().id; });
    if (!c.member) o = c.members;
    return avatarFor(P(o[0]), cls);
  }
  if (c.picture) return h('div', { class: 'av ' + (cls || ''), style: 'background-image:url(' + picUrl(c.picture, true) + ')' });
  return h('div', { class: 'av emoji ' + (cls || ''), text: c.emoji || '💬' });
}
function picUrl(id, thumb, dl) { return (APP ? (window.NM_PICBASE || '') : '') + '/pic/' + id + (thumb ? '_t' : '') + '.jpg?t=' + encodeURIComponent(tok) + (dl ? '&dl=1' : ''); }

// ---------------------------------------------------------------- server calls
function api(path, body, opts) {
  return APP ? appApi(path, body, opts || {}) : net(path, body, opts);
}
function net(path, body, opts) {
  opts = opts || {};
  var init = { method: body !== undefined ? 'POST' : 'GET', headers: { 'X-Token': tok } };
  if (body !== undefined) {
    if (body instanceof Blob || body instanceof ArrayBuffer) { init.body = body; init.headers['Content-Type'] = 'application/zip'; }
    else { init.body = JSON.stringify(body); init.headers['Content-Type'] = 'application/json'; }
  }
  return fetch(BASE + '/api/' + path, init).catch(function (e) { e.netFail = true; throw e; }).then(function (r) {
    return r.json().catch(function () { return {}; }).then(function (j) {
      if (r.status === 401 && !opts.noAuth) { signedOut(); throw new Error('Signed out.'); }
      if (!r.ok) { var e = new Error(j.error || ('Error ' + r.status)); e.status = r.status; throw e; }
      return j;
    });
  });
}
function toast(msg, bad) {
  var t = h('div', { class: 'toast' + (bad ? ' bad' : ''), text: msg });
  document.body.appendChild(t);
  setTimeout(function () { t.remove(); }, bad ? 5000 : 2800);
}
function fail(e) { if (e && e.message !== 'Signed out.') toast(e.message || String(e), true); }

// ---------------------------------------------------------------- modal
function modal(title, body, buttons, opts) {
  opts = opts || {};
  var ov = h('div', { class: 'overlay' });
  var m = h('div', { class: 'modal' + (opts.wide ? ' wide' : '') });
  var close = function () { ov.remove(); document.removeEventListener('keydown', onKey); if (opts.onClose) opts.onClose(); };
  var hd = h('div', { class: 'mh' }, [h('span', { text: title }), h('button', { class: 'iconbtn', text: '✕', title: 'Close', onclick: close })]);
  var mb = h('div', { class: 'mb' });
  if (typeof body === 'string') mb.innerHTML = body; else if (body) mb.appendChild(body);
  m.appendChild(hd); m.appendChild(mb);
  if (buttons && buttons.length) {
    var mf = h('div', { class: 'mf' });
    buttons.forEach(function (b) {
      var bt = h('button', { class: 'btn ' + (b.cls || ''), text: b.text });
      bt.onclick = function () { var r = b.click ? b.click(close, bt) : close(); if (r !== false && !b.click) close(); };
      mf.appendChild(bt);
    });
    m.appendChild(mf);
  }
  ov.appendChild(m);
  ov.addEventListener('mousedown', function (e) { if (e.target === ov && !opts.sticky) close(); });
  function onKey(e) { if (e.key === 'Escape' && !opts.sticky) close(); }
  document.addEventListener('keydown', onKey);
  document.body.appendChild(ov);
  var f = $('input:not([type=checkbox]):not([type=hidden]), textarea, select', mb);
  if (f && !opts.noFocus) setTimeout(function () { f.focus(); }, 30);
  return { close: close, body: mb, el: m };
}
function confirmBox(title, html, okText, cls) {
  return new Promise(function (res) {
    modal(title, html, [{ text: 'Cancel', click: function (c) { res(false); c(); } }, { text: okText || 'OK', cls: cls || 'primary', click: function (c) { res(true); c(); } }], { onClose: function () { res(false); } });
  });
}
function pinPrompt(title, text, okText) {
  return new Promise(function (res) {
    var inp = h('input', { type: 'password', inputmode: 'numeric', class: 'pinin', maxlength: 8, autocomplete: 'off' });
    var err = h('div', { class: 'err' });
    var body = h('div', {}, [h('p', { html: text }), inp, err]);
    var done = false;
    var m = modal(title, body, [{ text: 'Cancel', click: function (c) { c(); } }, { text: okText || 'OK', cls: 'primary', click: function (c) {
      if (!/^\d{4,8}$/.test(inp.value)) { err.textContent = 'The PIN is 4 to 8 digits.'; return false; }
      done = true; c(); res(inp.value);
    } }], { onClose: function () { if (!done) res(null); } });
    inp.addEventListener('keydown', function (e) { if (e.key === 'Enter') $('.mf .primary', m.el).click(); });
  });
}
function newPinPrompt(title, text) {
  return new Promise(function (res) {
    var a = h('input', { type: 'password', inputmode: 'numeric', class: 'pinin', maxlength: 8, placeholder: 'New PIN' });
    var b = h('input', { type: 'password', inputmode: 'numeric', class: 'pinin', maxlength: 8, placeholder: 'Again', style: 'margin-top:8px' });
    var err = h('div', { class: 'err' });
    var done = false;
    var m = modal(title, h('div', {}, [h('p', { html: text || 'Choose a PIN of 4 to 8 digits.' }), a, b, err]), [{ text: 'Cancel' }, { text: 'Save PIN', cls: 'primary', click: function (c) {
      if (!/^\d{4,8}$/.test(a.value)) { err.textContent = 'The PIN must be 4 to 8 digits.'; return false; }
      if (a.value !== b.value) { err.textContent = "The two PINs don't match."; return false; }
      done = true; c(); res(a.value);
    } }], { onClose: function () { if (!done) res(null); } });
    b.addEventListener('keydown', function (e) { if (e.key === 'Enter') $('.mf .primary', m.el).click(); });
  });
}

// ---------------------------------------------------------------- sign in
function signedOut() {
  if (APP) return appSignedOut();
  tok = ''; store('nm_token', '');
  S = null; openId = null; cache = {}; pollGen++;
  showSignin('You were signed out. Sign in again.');
}
function showSignin(note) {
  if (APP) return appShowSignin(note);
  document.title = 'Nomad Messages';
  var root = $('#root'); root.innerHTML = '';
  fetch('/api/public?dev=' + encodeURIComponent(devId())).then(function (r) { return r.json(); }).then(function (pub) {
    var box = h('div', { class: 'box' });
    root.appendChild(h('div', { class: 'signin' }, [h('div', { class: 'sh' }, [h('img', { src: 'favicon.svg', alt: '' }), 'Nomad Messages']), box]));
    if (pub.setup) return setupScreen(box);
    if (note) box.appendChild(h('div', { class: 'warnbox', text: note }));
    peopleGrid(box, pub, function (p) { pickPerson(p); });
    box.appendChild(h('div', { class: 'foot', html: (pub.pins_off_all ? '<b>PINs are off</b>' + (pub.keep_admin_pin ? ' (Admins 🔒 still use theirs)' : '') + '.<br>' : '') +
      esc(adminRuleText(pub)) + '<br>Nomad Messages ' + esc(pub.version) }));
  }).catch(function () {
    root.appendChild(h('div', { class: 'signin' }, [h('div', { class: 'sh', text: 'Nomad Messages' }), h('div', { class: 'box' }, [h('p', { text: "Can't reach nomad1. Trying again…" })])]));
    setTimeout(function () { showSignin(note); }, 4000);
  });
}
// "Who's using this device?" — a child's device shows only the child (an Admin's PIN lets someone else in)
function peopleGrid(box, pub, pick, filter) {
  var d = pub.device || {}, owner = d.locked && pub.people.find(function (p) { return p.id === d.pid; });
  var all = !owner;
  function draw() {
    grid.innerHTML = ''; extra.innerHTML = '';
    pub.people.forEach(function (p) {
      if (!all && p.id !== owner.id) return;
      if (filter && !filter(p)) return;
      grid.appendChild(h('div', { class: 'ptile', title: 'Sign in as ' + p.name + (p.pin_required ? ' (PIN needed)' : ''), onclick: function () { pick(p); } }, [avatarFor(p), h('div', { class: 'pn', text: p.name }),
        h('div', { class: 'pl', text: (p.role === 'admin' ? '⭐ Admin' : '') + (p.pin_required ? ' 🔒' : '') })]));
    });
    if (owner && !all) extra.appendChild(h('div', { class: 'note', style: 'text-align:center;margin-top:8px' }, ['📱 This is ' + owner.name + "'s device. ",
      h('button', { class: 'btn small', text: '🔒 Someone else…', title: "An Admin's PIN is needed to sign in as someone else on this device", onclick: function () { all = true; draw(); } })]));
    else if (pub.new_device_pin && !(d.known && d.pid)) extra.appendChild(h('div', { class: 'note', style: 'text-align:center;margin-top:8px', text: "🔒 New device: an Admin's PIN is needed to choose who uses it." }));
  }
  box.appendChild(h('h2', { text: "Who's using this device?" }));
  var grid = h('div', { class: 'people' }), extra = h('div', {});
  box.appendChild(grid); box.appendChild(extra);
  draw();
  // a child's device that needs no PIN signs straight back in
  if (owner && !owner.pin_required && !load('nm_noauto', false)) setTimeout(function () { pick(owner); }, 50);
  return owner;
}
function setupScreen(box) {
  var color = COLORS[0];
  var name = h('input', { type: 'text', maxlength: 40, placeholder: 'Your name' });
  var sw = h('div', { class: 'swatches' });
  COLORS.forEach(function (c) { var b = h('button', { style: 'background:' + c, class: c === color ? 'on' : '', onclick: function () { color = c; $$('button', sw).forEach(function (x) { x.classList.remove('on'); }); b.classList.add('on'); } }); sw.appendChild(b); });
  var p1 = h('input', { type: 'password', inputmode: 'numeric', maxlength: 8, placeholder: '4 to 8 digits' });
  var p2 = h('input', { type: 'password', inputmode: 'numeric', maxlength: 8, placeholder: 'Type it again' });
  var err = h('div', { class: 'err' });
  var go = h('button', { class: 'btn primary', text: 'Create and sign in', onclick: function () {
    if (!name.value.trim()) { err.textContent = 'Type your name.'; return; }
    if (!/^\d{4,8}$/.test(p1.value)) { err.textContent = 'The PIN must be 4 to 8 digits.'; return; }
    if (p1.value !== p2.value) { err.textContent = "The two PINs don't match."; return; }
    api('setup', devBody({ name: name.value.trim(), color: color, pin: p1.value, tz: tz() }), { noAuth: true }).then(function (r) { setToken(r.token); enter(); }).catch(function (e) { err.textContent = e.message; });
  } });
  box.appendChild(h('h2', { text: 'Set up Nomad Messages' }));
  box.appendChild(h('div', { class: 'setup' }, [
    h('p', { text: 'You are the first person, so you will be the Admin (⭐). Admins add people, manage PINs and backups, and can read all conversations (you can turn that off later in ⚙ › 🔑 Sign-in).' }),
    h('div', { class: 'field' }, [h('label', { text: 'Your name' }), name]),
    h('div', { class: 'field' }, [h('label', { text: 'Your color' }), sw]),
    h('div', { class: 'field' }, [h('label', { text: 'Your PIN' }), p1]),
    h('div', { class: 'field' }, [h('label', { text: 'PIN again' }), p2]), err, go]));
  name.focus();
}
function pickPerson(p) {
  var extra = {};
  var login = function (body) {
    body.pid = p.id; body.tz = tz(); devBody(body); Object.assign(body, extra);
    return api('login', body, { noAuth: true }).then(function (r) {
      if (r.need_admin_pin) return pinPrompt("Admin's PIN", r.why === 'locked' ? 'This is <b>' + esc(r.owner || 'a child') + "'s</b> device. To sign in as " + esc(p.name) + ", an Admin types their PIN." : "This is a new device. An Admin types their PIN to let " + esc(p.name) + ' use it.', 'OK').then(function (ap) { if (ap) { extra.admin_pin = ap; return login({}); } });
      if (r.need_pin) return pinPrompt('Hi ' + p.name, 'Type your PIN.', 'Sign in').then(function (pin) { if (pin) return login({ pin: pin }); });
      if (r.need_new_pin) return newPinPrompt('Create your PIN', 'Hi ' + esc(p.name) + '! Choose your own PIN of 4 to 8 digits. You will use it to sign in.').then(function (np) { if (np) return login({ new_pin: np }); });
      setToken(r.token);
      if (r.must_change) {
        var cur = body.pin;
        return newPinPrompt('Choose your own PIN', 'You signed in with a temporary PIN. Choose your own PIN now.').then(function (np) {
          if (np) return net('me/pin', { current: cur, 'new': np }).then(function () { toast('PIN saved.'); });
        }).then(function () { enter(p.id); });
      }
      enter(p.id);
    }).catch(function (e) {
      toast(e.message, true);
      if (e.status === 403 && extra.admin_pin && !body.pin && !body.new_pin) { delete extra.admin_pin; return login({}); }
      if (e.status === 403 && body.pin) return login({});
    });
  };
  login({});
}

function setToken(t) { tok = t; if (!APP) store('nm_token', t); }
function enter(pid) { if (APP) appAfterLogin(pid, tok); else startApp(); }

// ---------------------------------------------------------------- main shell
function startApp() {
  var root = $('#root'); root.innerHTML = '';
  document.body.className = 'ts-' + dev.textSize;
  root.appendChild(h('div', { id: 'app' }, [
    h('header', {}, [
      h('div', { class: 'title' }, [h('img', { src: 'favicon.svg', alt: '' }), h('span', { class: 'tt', text: 'Nomad Messages' })]),
      h('div', { class: 'syncwrap', title: 'Connection to nomad1' }, [h('span', { class: 'sync', id: 'sync' }), h('span', { id: 'synctext', class: 'hide-sm', text: '' })]),
      h('div', { class: 'spacer' }),
      h('div', { class: 'dropdown' }, [h('button', { class: 'hbtn', id: 'mebtn', onclick: function (e) { toggleMenu(e, meMenu()); } })]),
      h('div', { class: 'dropdown', id: 'impwrap' }, [h('button', { class: 'hbtn', text: 'Import ▾', onclick: function (e) { toggleMenu(e, importMenu()); } })]),
      h('div', { class: 'dropdown' }, [h('button', { class: 'hbtn', text: 'Export ▾', onclick: function (e) { toggleMenu(e, exportMenu()); } })]),
      h('button', { class: 'hbtn gear', text: '❓', title: 'Help', onclick: function () { openHelp(); } }),
      h('button', { class: 'hbtn gear', text: '⚙', title: 'Settings', onclick: function () { openSettings(); } })]),
    h('div', { id: 'soundbar', class: 'soundbar hidden', text: '🔔 Click anywhere to turn on message sounds', onclick: unlockAudio }),
    h('div', { id: 'updbar', class: 'updbar hidden' }),
    h('div', { id: 'netbar', class: 'netbar hidden' }),
    h('main', { id: 'main' }, [h('aside', { id: 'list' }), h('section', { id: 'chat' }), h('aside', { id: 'info', class: 'hidden' })])]));
  ['mousedown', 'keydown', 'touchstart'].forEach(function (ev) { document.addEventListener(ev, onActivity, { passive: true }); });
  lastAct = Date.now();
  api('ping', {}).catch(function () {});
  refresh(true).then(function () {
    renderChat(); pollLoop();
    afterStart();
  }).catch(function (e) {
    if (APP && (!M || !M.me)) return appShowSignin('Connect to nomad1 once to load your messages onto this phone.');
    fail(e);
  });
}
var lastAct = Date.now();
function afterStart() {
  if (isAdmin()) unusedWarnings();
  askNote();
  if (APP) { appAfterStart(); return; }
  androidPopup();
}
function onActivity() {
  lastAct = Date.now();
  unlockAudio();
  var t = Date.now();
  if (tok && t - lastPing > 60000) { lastPing = t; api('ping', {}).catch(function () {}); }
}
function toggleMenu(e, items) {
  e.stopPropagation();
  var wrap = e.currentTarget.parentNode;
  var old = $('.menu', wrap);
  $$('.menu').forEach(function (m) { m.remove(); });
  if (old) return;
  var m = h('div', { class: 'menu' });
  items.forEach(function (it) {
    if (it === '-') return m.appendChild(h('hr'));
    if (it.head) return m.appendChild(h('div', { class: 'mhead', text: it.head }));
    m.appendChild(h('button', { text: it.text, disabled: it.disabled, onclick: function () { m.remove(); it.click(); } }));
  });
  wrap.appendChild(m);
  setTimeout(function () { document.addEventListener('click', function off() { m.remove(); document.removeEventListener('click', off); }); }, 0);
}
function meMenu() {
  return [{ head: 'Signed in as ' + me().name }, { text: '👤 My profile', click: function () { openSettings('profile'); } },
    { text: '🔑 Change PIN / No PIN', click: function () { openSettings('profile'); } },
    { text: '❓ Help', click: function () { openHelp(); } }, { text: 'ℹ️ About', click: function () { openHelp('about'); } }]
    .concat(!APP && S.android && S.android.apk ? [{ text: '📱 Get N-Messages for Android', click: getAppBox }] : []).concat(kid() ? [] : ['-',
    { text: '🔄 Switch person', click: function () { if (APP) return appSignOut(); api('logout', {}).finally(signedOut); } },
    { text: '🚪 Sign out', click: function () { if (APP) return appSignOut(); api('logout', {}).finally(function () { tok = ''; store('nm_token', ''); S = null; pollGen++; showSignin(); }); } }]);
}
function importMenu() {
  return [{ text: '📦 Restore Full Backup file…', click: restoreFromFile }, { text: '🗂 Restore from a backup on nomad1…', click: function () { openSettings('backups', true); } }];
}
function exportMenu() {
  var c = openId && C(openId);
  var items = [{ head: c ? 'This conversation: ' + convTitle(c) : 'Open a conversation to export it' },
    { text: '🌐 Export conversation as a web page (.zip)', disabled: !c, click: function () { download('export/conv?id=' + c.id + '&fmt=html&tz=' + tz()); } },
    { text: '📄 Export conversation as text (.txt)', disabled: !c, click: function () { download('export/conv?id=' + c.id + '&fmt=txt&tz=' + tz()); } }];
  if (isAdmin()) items.push('-', { text: '💾 Export Full Backup (.zip)…', click: function () { backupInfoBox('export'); } });
  return items;
}
function download(path) {
  if (APP && !NET.online) return needNet().catch(fail);
  var a = h('a', { href: BASE + '/api/' + path + (path.indexOf('?') >= 0 ? '&' : '?') + 't=' + encodeURIComponent(tok), download: '' });
  document.body.appendChild(a); a.click(); a.remove();
}
function setSync(st) {
  var d = $('#sync'), t = $('#synctext'); if (!d) return;
  d.className = 'sync' + (st === 'ok' ? '' : st === 'busy' ? ' busy' : ' off');
  t.textContent = st === 'ok' ? '' : st === 'busy' ? 'Connecting…' : 'Offline – retrying';
}

// ---------------------------------------------------------------- live updates
function pollLoop() {
  if (APP) return appPollLoop();
  var gen = ++pollGen;
  (function loop() {
    if (gen !== pollGen || !tok) return;
    fetch('/api/poll?rev=' + lastRev + '&tick=' + lastTick + '&t=' + encodeURIComponent(tok)).then(function (r) {
      if (r.status === 401) { signedOut(); throw 'stop'; }
      return r.json();
    }).then(function (j) {
      setSync('ok'); NET.online = true;
      if (gen !== pollGen) return;
      if (j.rev !== lastRev || j.tick !== lastTick) return refresh().then(loop);
      loop();
    }).catch(function (e) {
      if (e === 'stop') return;
      setSync('off'); NET.online = false;
      setTimeout(loop, 3000);
    });
  })();
}
function refresh(first) {
  var pre = APP ? appSync().catch(function () {}) : Promise.resolve();
  return pre.then(function () { return api('state'); }).then(function (st) {
    var prevRev = lastRev;
    S = st; lastRev = st.rev; lastTick = st.tick;
    document.body.className = 'ts-' + dev.textSize;
    $('#mebtn').textContent = '👤 ' + S.me.name + ' ▾';
    $('#impwrap').classList.toggle('hidden', !isAdmin());
    checkSounds(first);
    renderList();
    updateTitle();
    Object.keys(cache).forEach(function (k) { if (!C(k)) delete cache[k]; });   // 1.1.1: chats no longer visible (deleted, or hidden from Admins)
    if (openId && !C(openId)) { openId = null; renderChat(); }
    else if (openId && APP && mConv(openId)) { reloadOpenFromMirror(); renderHeadOnly(); renderMessages(); markRead(); }
    else if (openId) {
      var c = C(openId), ch = cache[openId];
      if (ch && ch.purge !== c.purge_rev) return loadConv(openId).then(function () { renderMessages(true); });
      if (ch && st.rev !== prevRev) return api('messages?conv=' + openId + '&since=' + ch.rev).then(function (r) { if (r.conv !== openId) return; mergeMsgs(r.conv, r); renderHeadOnly(); renderMessages(); markRead(); });
      renderTyping(); renderHeadOnly();
    }
    if (infoOpen) renderInfo();
    if (APP) appAfterRefresh();
  });
}
function mergeMsgs(cid, r) {
  var ch = cache[cid]; if (!ch) return;
  r.messages.forEach(function (m) {
    var i = ch.list.findIndex(function (x) { return x.id === m.id; });
    if (i >= 0) ch.list[i] = m; else ch.list.push(m);
  });
  ch.list.sort(function (a, b) { return a.ts - b.ts; });
  ch.rev = r.rev; ch.reads = r.reads; ch.purge = r.purge_rev;
}
function loadConv(cid, fromId) {
  return api('messages?conv=' + cid + (fromId ? '&from_id=' + fromId : '')).then(function (r) {
    cache[cid] = { list: r.messages, rev: r.rev, more: r.more, reads: r.reads, purge: r.purge_rev };
  });
}
function updateTitle() {
  var n = 0;
  S.conversations.forEach(function (c) { if (c.member && dev.muted.indexOf(c.id) < 0) n += c.unread; });
  document.title = (n ? '(' + n + ') ' : '') + 'Nomad Messages';
}

// ---------------------------------------------------------------- sounds
function unlockAudio() {
  try {
    if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    if (audioCtx.state === 'suspended') audioCtx.resume();
  } catch (e) {}
  soundBlocked = false;
  var b = $('#soundbar'); if (b) b.classList.add('hidden');
}
var SOUNDS = {
  ping: { name: 'Soft Ping', notes: [[880, 0, .25]] },
  chime: { name: 'Chime', notes: [[660, 0, .3], [990, .15, .4]] },
  pop: { name: 'Pop', notes: [[520, 0, .08], [780, .06, .1]] },
  twotone: { name: 'Two-tone', notes: [[740, 0, .14], [554, .16, .2]] },
  bubble: { name: 'Bubble', notes: [[400, 0, .07], [600, .07, .07], [900, .14, .1]] },
  bell: { name: 'Bell', notes: [[1046, 0, .9], [1318, .02, .7]] },
  off: { name: 'Off (no sound)', notes: [] }
};
function playSound(key) {
  key = key || dev.sound;
  if (key && key.indexOf('snd:') === 0) return playCustom(key);
  var s = SOUNDS[key] || SOUNDS.ping;
  if (!s.notes.length) return;
  try {
    if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    if (audioCtx.state === 'suspended') { audioCtx.resume(); if (audioCtx.state === 'suspended') { soundBlocked = true; var b = $('#soundbar'); if (b) b.classList.remove('hidden'); } }
    var t0 = audioCtx.currentTime + .02;
    s.notes.forEach(function (n) {
      var o = audioCtx.createOscillator(), g = audioCtx.createGain();
      o.type = key === 'bell' ? 'triangle' : 'sine'; o.frequency.value = n[0];
      g.gain.setValueAtTime(0, t0 + n[1]); g.gain.linearRampToValueAtTime(.35, t0 + n[1] + .01);
      g.gain.exponentialRampToValueAtTime(.001, t0 + n[1] + n[2]);
      o.connect(g); g.connect(audioCtx.destination); o.start(t0 + n[1]); o.stop(t0 + n[1] + n[2] + .05);
    });
  } catch (e) {}
}
function checkSounds(first) {
  var ring = null;
  S.conversations.forEach(function (c) {
    var prev = lastSeenMsg[c.id];
    lastSeenMsg[c.id] = c.last_id;
    if (first || !c.member || !c.last_id || prev === c.last_id) return;
    if (c.last_from === me().id || dev.muted.indexOf(c.id) >= 0 || !c.unread) return;
    if (c.id === openId && !document.hidden) return;
    ring = c.id;
  });
  checkReacts(first, !!ring);
  if (!ring) return;
  ringChat(ring);
}
function ringChat(cid) {
  if (APP) { try { APP.playChatSound(cid); } catch (e) {} return; }
  var key = (dev.chatSounds || {})[cid] || dev.sound;
  if (key !== 'off') playSound(key);
}
// ---- someone reacted to one of my messages (setting per device, on to start)
function reactNotifyOn() { if (APP) { try { return APP.getReactNotify(); } catch (e) { return true; } } return dev.reactNotify !== false; }
function checkReacts(first, rang) {
  var list = (S && S.my_reacts) || [], key = 'nm_react_seen_' + me().id + (APP && SRV ? '_' + SRV.id : '');
  var seen = load(key, null), top = list.reduce(function (a, x) { return Math.max(a, x.ts); }, seen || 0);
  if (seen === null || first) { store(key, Math.max(top, Date.now() / 1000 - 5)); if (seen === null) return; }
  var fresh = list.filter(function (x) { return x.ts > seen; });
  if (top > (seen || 0)) store(key, top);
  if (!fresh.length || !reactNotifyOn()) return;
  if (APP && document.hidden) return;      // the phone's own notification takes care of it
  fresh = fresh.filter(function (x) { return dev.muted.indexOf(x.conv) < 0 && !(x.conv === openId && !document.hidden); });
  if (!fresh.length) return;
  var names = [];
  fresh.forEach(function (x) { if (names.indexOf(x.from) < 0) names.push(x.from); });
  var who = names.length === 1 ? names[0] : names.slice(0, -1).join(', ') + ' and ' + names[names.length - 1];
  var x = fresh[fresh.length - 1];
  toast(fresh.length === 1 ? x.from + ' reacted ' + x.emoji + ' to "' + (x.text || 'your message') + '"' : who + ' reacted to your messages (' + fresh.map(function (y) { return y.emoji; }).join(' ') + ')');
  if (!rang) ringChat(x.conv);
}

// ---------------------------------------------------------------- conversation list
function renderList() {
  var el = $('#list'); if (!el) return;
  var q = ($('#search') || {}).value || '';
  var focused = document.activeElement && document.activeElement.id === 'search';
  el.innerHTML = '';
  var input = h('input', { id: 'search', type: 'search', placeholder: '🔍 Search conversations and messages', value: q });
  input.addEventListener('input', function () { searchMode = null; renderConvs(); });
  input.addEventListener('keydown', function (e) { if (e.key === 'Enter') runSearch(input.value); });
  el.appendChild(h('div', { class: 'listtop' }, [input, h('button', { class: 'btn primary', text: '+ New', onclick: newConversation })]));
  el.appendChild(h('div', { class: 'convs', id: 'convs' }));
  if (focused) { input.focus(); input.setSelectionRange(q.length, q.length); }
  renderConvs();
}
function renderConvs() {
  var box = $('#convs'); if (!box) return;
  box.innerHTML = '';
  var q = ($('#search').value || '').trim().toLowerCase();
  if (searchMode) return renderResults(box);
  var mine = S.conversations.filter(function (c) { return c.member; });
  var others = S.conversations.filter(function (c) { return !c.member; });
  var sorter = function (a, b) { return (b.pinned - a.pinned) || (b.last_ts - a.last_ts); };
  mine.sort(sorter); others.sort(function (a, b) { return b.last_ts - a.last_ts; });
  var match = function (c) { return !q || convTitle(c).toLowerCase().indexOf(q) >= 0; };
  mine.filter(match).forEach(function (c) { box.appendChild(convItem(c)); });
  if (!mine.length) box.appendChild(h('div', { class: 'empty', text: 'No conversations yet.' }));
  if (isAdmin() && others.length) {
    box.appendChild(h('div', { class: 'sect', text: '⭐ All conversations (Admin)' }));
    others.filter(match).forEach(function (c) { box.appendChild(convItem(c)); });
  }
  if (q) box.appendChild(h('div', { style: 'padding:10px;text-align:center' }, [h('button', { class: 'btn', text: '🔍 Search messages for "' + q + '"', onclick: function () { runSearch(q); } })]));
}
function convItem(c) {
  var muted = dev.muted.indexOf(c.id) >= 0;
  var sub = c.type === 'dm' || c.member ? '' : c.members.map(function (x) { return P(x).name; }).join(', ');
  var prev = c.preview ? ((c.last_from && c.type !== 'dm' && c.last_from !== me().id ? P(c.last_from).name + ': ' : c.last_from === me().id ? 'You: ' : '') + c.preview) : (sub || 'No messages yet');
  var typing = S.typing[c.id];
  if (typing && c.member) prev = typing.map(function (x) { return P(x).name; }).join(', ') + ' typing…';
  return h('div', { class: 'citem' + (c.id === openId ? ' active' : '') + (c.unread && !muted ? ' unread' : ''), onclick: function () { openConversation(c.id); } }, [
    convAvatar(c),
    h('div', { class: 'cbody' }, [
      h('div', { class: 'crow' }, [h('span', { class: 'cname', text: (c.pinned ? '📌 ' : '') + convTitle(c) }), h('span', { class: 'ctime', text: shortWhen(c.last_ts) })]),
      h('div', { class: 'crow' }, [h('span', { class: 'cprev', text: prev, style: 'flex:1' }), muted ? h('span', { class: 'muted-ic', text: '🔕' }) : null,
        c.unread && c.member ? h('span', { class: 'badge', text: String(c.unread), style: muted ? 'background:#aaa' : '' }) : null])])]);
}
function runSearch(q, opts) {
  opts = opts || {};
  q = (q || '').trim();
  if (!q && !opts.from) return;
  var p = 'search?q=' + encodeURIComponent(q) + (opts.conv ? '&conv=' + opts.conv : '') + (opts.from ? '&from=' + opts.from : '') + (opts.all ? '&all=1' : '');
  api(p).then(function (r) { searchMode = { q: q, results: r.results, opts: opts }; renderConvs(); }).catch(fail);
}
function renderResults(box) {
  var sm = searchMode;
  var bar = h('div', { style: 'padding:8px 12px;display:flex;gap:6px;align-items:center;flex-wrap:wrap;border-bottom:1px solid var(--line)' }, [
    h('b', { style: 'flex:1', text: sm.results.length + ' result' + (sm.results.length === 1 ? '' : 's') + (sm.q ? ' for "' + sm.q + '"' : '') }),
    h('button', { class: 'btn small', text: '✕ Close', onclick: function () { searchMode = null; $('#search').value = ''; renderConvs(); } })]);
  var who = h('select', { class: 'btn small' }, [h('option', { value: '', text: 'Anyone' })].concat(people().map(function (p) { return h('option', { value: p.id, text: p.name, selected: sm.opts.from === p.id }); })));
  who.onchange = function () { runSearch(sm.q, Object.assign({}, sm.opts, { from: who.value })); };
  bar.appendChild(who);
  if (isAdmin() && adminReadsAll()) {
    var all = h('label', { class: 'note' }, [h('input', { type: 'checkbox', checked: !!sm.opts.all, onchange: function (e) { runSearch(sm.q, Object.assign({}, sm.opts, { all: e.target.checked })); } }), ' All conversations (Admin)']);
    bar.appendChild(all);
  }
  box.appendChild(bar);
  var list = h('div', { class: 'results' });
  sm.results.forEach(function (r) {
    var c = C(r.conv); if (!c) return;
    var txt = esc(r.text || (r.pics ? '📷 Picture' : ''));
    if (sm.q) txt = txt.replace(new RegExp('(' + esc(sm.q).replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + ')', 'ig'), '<mark>$1</mark>');
    list.appendChild(h('div', { class: 'r', onclick: function () { openConversation(c.id, r.id); } }, [
      h('div', { class: 'rh', text: convTitle(c) + ' · ' + P(r.from).name + ' · ' + fullWhen(r.ts) }), h('div', { html: txt })]));
  });
  if (!sm.results.length) list.appendChild(h('div', { class: 'empty', text: 'Nothing found.' }));
  box.appendChild(list);
}

// ---------------------------------------------------------------- open conversation
function openConversation(cid, jumpTo) {
  if (openId !== cid) { replyTo = null; editing = null; pending = []; }
  openId = cid;
  $('#main').classList.add('inchat');
  var p = (!cache[cid] || jumpTo) ? loadConv(cid, jumpTo) : Promise.resolve();
  if (cache[cid] && !jumpTo) p = api('messages?conv=' + cid + '&since=' + cache[cid].rev).then(function (r) { mergeMsgs(cid, r); });
  return p.then(function () {
    renderConvs(); renderChat();
    if (jumpTo) flashMsg(jumpTo); else scrollBottom();
    markRead();
  }).catch(fail);
}
function closeConversation() {
  openId = null; $('#main').classList.remove('inchat'); infoOpen = false;
  $('#info').classList.add('hidden'); renderConvs(); renderChat();
}
function markRead() {
  if (!openId || document.hidden) return;
  var c = C(openId), ch = cache[openId];
  if (!c || !c.member || !ch || !ch.list.length) return;
  var last = ch.list[ch.list.length - 1];
  if ((readPosted[openId] || 0) >= last.ts) return;
  readPosted[openId] = last.ts;
  api('read', { conv: openId, ts: last.ts }).catch(function () {});
}
document.addEventListener('visibilitychange', function () { if (!document.hidden) markRead(); });

function renderChat() {
  var el = $('#chat'); if (!el) return;
  el.innerHTML = '';
  var c = openId && C(openId);
  if (!c) {
    el.appendChild(h('div', { class: 'empty' }, [h('div', { class: 'big', text: '💬' }), h('div', { text: 'Pick a conversation, or start a new one with + New.' })]));
    return;
  }
  el.appendChild(h('div', { class: 'chathead', id: 'chathead' }));
  renderHeadOnly();
  if (!c.member) el.appendChild(h('div', { class: 'adminbar', text: '👁 Viewing as Admin — read-only. You are not in this conversation.' }));
  var msgs = h('div', { class: 'msgs', id: 'msgs' });
  msgs.addEventListener('scroll', function () { var j = $('#jump'); if (j && nearBottom()) j.remove(); });
  el.appendChild(msgs);
  el.appendChild(h('div', { class: 'typingline', id: 'typingline' }));
  if (c.member) el.appendChild(composer(c));
  else el.appendChild(h('div', { class: 'composer note', style: 'text-align:center', text: 'To take part, ask someone in this conversation to add you.' }));
  renderMessages(true);
  setupDrop(el, c);
}
function renderHeadOnly() {
  var hd = $('#chathead'), c = C(openId); if (!hd || !c) return;
  hd.innerHTML = '';
  var sub = c.type === 'everyone' ? c.members.length + ' people' : c.type === 'group' ? c.members.map(function (x) { return P(x).name; }).join(', ') : (c.member ? 'Direct message' : 'Direct message (Admin view)');
  hd.appendChild(h('button', { class: 'iconbtn back', text: '←', title: 'Back', onclick: closeConversation }));
  hd.appendChild(convAvatar(c, 'sm'));
  if (c.mesh || c.mcore) sub = '📡 ' + convRadioText(c) + ' · ' + sub;
  hd.appendChild(h('div', { class: 'ctitle', onclick: toggleInfo, style: 'cursor:pointer', title: c.mesh || c.mcore ? 'This chat also goes over the radio (' + convRadioText(c) + ')' : '' }, [h('b', { text: convTitle(c) }), h('span', { text: sub })]));
  hd.appendChild(h('button', { class: 'iconbtn', text: '🔍', title: 'Search this conversation', onclick: function () {
    var q = prompt('Search in ' + convTitle(c) + ':'); if (q) { $('#main').classList.remove('inchat'); runSearch(q, { conv: c.id }); }
  } }));
  hd.appendChild(h('button', { class: 'iconbtn', text: 'ⓘ', title: 'Details', onclick: toggleInfo }));
}
function nearBottom() { var m = $('#msgs'); return !m || m.scrollHeight - m.scrollTop - m.clientHeight < 80; }
function scrollBottom() { var m = $('#msgs'); if (m) m.scrollTop = m.scrollHeight; }
function flashMsg(id) {
  var el = $('[data-mid="' + id + '"] .bubble');
  if (!el) return;
  el.scrollIntoView({ block: 'center' });
  el.classList.remove('flash'); void el.offsetWidth; el.classList.add('flash');
}
function renderTyping() {
  var t = $('#typingline'); if (!t) return;
  var ids = (S.typing[openId] || []);
  t.textContent = ids.length ? ids.map(function (x) { return P(x).name; }).join(', ') + (ids.length > 1 ? ' are' : ' is') + ' typing…' : '';
}

function renderMessages(forceBottom) {
  var box = $('#msgs'); if (!box) return;
  var c = C(openId), ch = cache[openId]; if (!c || !ch) return;
  var wasBottom = nearBottom(), oldH = box.scrollHeight, oldTop = box.scrollTop;
  var countBefore = box.querySelectorAll('.m').length;
  box.innerHTML = '';
  if (ch.more) box.appendChild(h('div', { class: 'loadmore' }, [h('button', { class: 'btn small', text: 'Load earlier messages', onclick: function () {
    api('messages?conv=' + c.id + '&before=' + ch.list[0].id).then(function (r) {
      ch.list = r.messages.concat(ch.list); ch.more = r.more;
      var mb = $('#msgs'), before = mb.scrollHeight; renderMessages(); mb.scrollTop = mb.scrollHeight - before;
    }).catch(fail);
  } })]));
  if (!ch.list.length) box.appendChild(h('div', { class: 'empty' }, [h('div', { class: 'big', text: c.emoji || '👋' }), h('div', { text: 'No messages yet. Say hello!' })]));
  var byId = {}; ch.list.forEach(function (m) { byId[m.id] = m; });
  // who has read up to which message
  var seenAt = {};
  if (ch.reads) Object.keys(ch.reads).forEach(function (pid) {
    if (pid === me().id) return;
    if (c.members.indexOf(pid) < 0) return;
    var ts = ch.reads[pid], best = null;
    ch.list.forEach(function (m) { if (m.ts <= ts && !m.deleted && !m.pending) best = m; });
    if (best) (seenAt[best.id] = seenAt[best.id] || []).push(pid);
  });
  var myRead = (ch.reads || {})[me().id] || 0, newShown = false;
  if (ch.newMark === undefined) ch.newMark = myRead;
  var prev = null;
  ch.list.forEach(function (m) {
    if (!prev || dayKey(prev.ts) !== dayKey(m.ts)) box.appendChild(h('div', { class: 'day' }, [h('span', { text: dayLabel(m.ts) })]));
    if (!newShown && ch.newMark && m.ts > ch.newMark && m.from !== me().id) { newShown = true; box.appendChild(h('div', { class: 'newdiv' }, [h('span', { text: 'New messages' })])); }
    var cont = prev && prev.from === m.from && m.ts - prev.ts < 300 && dayKey(prev.ts) === dayKey(m.ts);
    box.appendChild(messageEl(c, m, cont, byId, seenAt[m.id]));
    prev = m;
  });
  var added = box.querySelectorAll('.m').length > countBefore;
  if (forceBottom || wasBottom) scrollBottom();
  else {
    box.scrollTop = oldTop;
    if (added && !$('#jump')) $('#chat').appendChild(h('button', { class: 'jump', id: 'jump', text: '↓ New messages', onclick: function () { scrollBottom(); this.remove(); } }));
  }
  renderTyping();
}
function messageEl(c, m, cont, byId, seen) {
  var mine = m.from === me().id;
  var row = h('div', { class: 'm' + (mine ? ' mine' : '') + (cont ? ' cont' : ''), 'data-mid': m.id });
  var slot = h('div', { class: 'avslot' });
  if (!mine && !cont) slot.appendChild(avatarFor(P(m.from), 'sm'));
  row.appendChild(slot);
  var col = h('div', { class: 'col' });
  if (!mine && !cont && c.type !== 'dm') col.appendChild(h('div', { class: 'who', text: personName(m.from) }));
  if (m.deleted) {
    col.appendChild(h('div', { class: 'bubble del', text: m.deleted_by ? '🚫 Message deleted by an Admin' : '🚫 Message deleted' }));
  } else {
    var big = !m.pics.length && !m.reply_to && isBigEmoji(m.text);
    var b = h('div', { class: 'bubble' + (big ? ' bigemoji' : '') });
    if (m.reply_to) {
      var o = byId[m.reply_to];
      var qt = h('div', { class: 'quote', title: 'Go to the original message', onclick: function (e) { e.stopPropagation(); jumpToMsg(m.reply_to); } });
      qt.innerHTML = o ? '<b>' + esc(P(o.from).name) + '</b> ' + esc(o.deleted ? 'Message deleted' : (o.text || (o.pics.length ? '📷 Picture' : ''))) : '<b>Reply</b> to an earlier message';
      b.appendChild(qt);
    }
    var live = m.pics.filter(function (p) { return !p.removed; });
    if (live.length) {
      var g = h('div', { class: 'pics n' + live.length });
      live.forEach(function (p) { g.appendChild(h('img', { src: p.local || picUrl(p.id, true), loading: 'lazy', alt: 'Picture', onclick: function (e) { e.stopPropagation(); if (!p.local) openViewer(p.id); } })); });
      b.appendChild(g);
    }
    m.pics.filter(function (p) { return p.removed; }).forEach(function (p) {
      b.appendChild(h('div', { class: 'picgone', text: '🖼 Picture removed (older than ' + daysText(p.removed_days) + ')' }));
    });
    if (m.text) { var t = h('span', { html: linkify(m.text) }); b.appendChild(t); }
    var meta = h('span', { class: 'meta' + (m.pending ? ' waiting' : ''), text: m.pending ? '🕓 Waiting to send' : (m.edited ? 'edited · ' : '') + timeStr(m.ts), title: m.pending ? 'This message goes out by itself when nomad1 can be reached.' : fullWhen(m.ts) });
    meshMarks(m, meta);
    var rk = Object.keys(m.reactions || {});
    if (rk.length) {
      // reactions sit inside the bubble, under the words, on the same line as the time
      var rr = h('div', { class: 'reacts' });
      rk.forEach(function (e) {
        var who = m.reactions[e], mineR = who.indexOf(me().id) >= 0;
        rr.appendChild(h('button', { class: mineR ? 'minec' : '', text: e + ' ' + who.length,
          title: who.map(function (x) { return P(x).name; }).join(', ') + (c.member ? (mineR ? ' — tap to take yours off' : ' — tap to add yours') : ''),
          disabled: !c.member, onclick: function (ev) { ev.stopPropagation(); react(m, e); } }));
      });
      rr.appendChild(meta);
      b.appendChild(rr);
    } else b.appendChild(meta);
    col.appendChild(b);
    // long press for touch
    var timer = null;
    b.addEventListener('touchstart', function () { timer = setTimeout(function () { timer = null; msgMenu(c, m, b); }, 500); }, { passive: true });
    b.addEventListener('touchend', function () { if (timer) clearTimeout(timer); });
    b.addEventListener('touchmove', function () { if (timer) clearTimeout(timer); });
    b.addEventListener('contextmenu', function (e) { if (window.matchMedia('(max-width: 760px)').matches) { e.preventDefault(); } });
  }
  if (seen && seen.length) {
    var sd = h('div', { class: 'seen', title: 'Seen by ' + seen.map(function (x) { return P(x).name; }).join(', ') });
    seen.slice(0, 8).forEach(function (pid) { sd.appendChild(avatarFor(P(pid), 'xs')); });
    col.appendChild(sd);
  }
  row.appendChild(col);
  if (!m.deleted && !m.pending) {
    var tools = h('div', { class: 'mtools' });
    if (c.member) {
      var noE = emojiLeft() && emojiLeft().left < 1;
      QUICK.forEach(function (e) { tools.appendChild(h('button', { text: e, class: noE ? 'eoff' : '', title: noE ? noMoreEmojis() : 'React ' + e, onclick: function () { react(m, e); } })); });
      tools.appendChild(h('button', { text: '➕', class: noE ? 'eoff' : '', title: noE ? noMoreEmojis() : 'More emojis', onclick: function (ev) { emojiPicker(ev.currentTarget, function (e) { react(m, e); }, true); } }));
      tools.appendChild(h('button', { text: '↩', title: 'Reply', onclick: function () { startReply(m); } }));
    }
    tools.appendChild(h('button', { text: '⋯', title: 'More', onclick: function (ev) { msgMenu(c, m, ev.currentTarget); } }));
    row.appendChild(tools);
  }
  return row;
}
function daysText(d) { return d >= 730 ? '2 years' : d >= 365 ? '1 year' : d >= 182 ? '6 months' : d + ' days'; }
function msgMenu(c, m, anchor) {
  var items = [];
  if (c.member) {
    items.push({ html: QUICK.join(' ') + ' ➕', react: true });
    items.push({ text: '↩ Reply', click: function () { startReply(m); } });
  }
  if (m.text) items.push({ text: '📋 Copy text', click: function () { copyText(m.text); } });
  if (m.from === me().id && c.member && canEditMsg(m)) items.push({ text: '✏️ Edit', click: function () { startEdit(m); } });
  if ((m.from === me().id && !kid()) || isAdmin()) items.push({ text: '🗑 Delete', click: function () { deleteMsg(m); } });
  if (kid() && m.from === me().id) items.push({ text: canEditMsg(m) ? '⏱ You can edit this for ' + Math.max(1, Math.ceil((editMins() * 60 - (Date.now() / 1000 - m.ts)) / 60)) + ' more min' : (editMins() ? '⏱ Too late to edit (' + editMins() + ' minutes)' : '⏱ Editing is off for you'), click: function () {} });
  items.push({ text: 'ℹ️ Sent ' + fullWhen(m.ts), click: function () {} });
  var body = h('div', {});
  var md;
  items.forEach(function (it) {
    if (it.react) {
      var row = h('div', { style: 'display:flex;gap:4px;justify-content:center;font-size:1.5em;margin-bottom:8px' });
      var noE = emojiLeft() && emojiLeft().left < 1;
      QUICK.forEach(function (e) { row.appendChild(h('button', { class: 'iconbtn' + (noE ? ' eoff' : ''), text: e, title: noE ? noMoreEmojis() : 'React ' + e, onclick: function () { md.close(); react(m, e); } })); });
      row.appendChild(h('button', { class: 'iconbtn' + (noE ? ' eoff' : ''), text: '➕', title: noE ? noMoreEmojis() : 'More emojis', onclick: function (ev) { md.close(); emojiPicker(null, function (e) { react(m, e); }, true); } }));
      body.appendChild(row); return;
    }
    body.appendChild(h('button', { class: 'btn', style: 'display:block;width:100%;text-align:left;margin-bottom:6px', text: it.text, onclick: function () { md.close(); it.click(); } }));
  });
  md = modal('Message', body, null, { noFocus: true });
}
function copyText(t) {
  if (navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(t).then(function () { toast('Copied.'); });
  else { var ta = h('textarea', { style: 'position:fixed;opacity:0' }); ta.value = t; document.body.appendChild(ta); ta.select(); try { document.execCommand('copy'); toast('Copied.'); } catch (e) {} ta.remove(); }
}
function jumpToMsg(id) {
  if ($('[data-mid="' + id + '"]')) return flashMsg(id);
  loadConv(openId, id).then(function () { renderMessages(); flashMsg(id); }).catch(fail);
}
function react(m, e) {
  var adding = !((m.reactions || {})[e] || []).some(function (x) { return x === me().id; }), el = emojiLeft();
  if (adding && el && el.left < 1) return toast(noMoreEmojis(), true);
  api('msg/react', { id: m.id, emoji: e }).then(function () { addRecent(e); if (adding) emojiUsed(1); }).catch(fail);
}
function deleteMsg(m) {
  confirmBox('Delete message?', m.from === me().id ? 'Delete this message for everyone? It will show as "Message deleted".' : 'Delete <b>' + esc(P(m.from).name) + "'s</b> message for everyone? (Admin)", 'Delete', 'danger').then(function (ok) {
    if (ok) api('msg/delete', { id: m.id }).catch(fail);
  });
}

// ---------------------------------------------------------------- composer
function composer(c) {
  var wrap = h('div', { class: 'composer', id: 'composer' });
  var bars = h('div', { id: 'cbars' });
  var prevBox = h('div', { class: 'preview', id: 'pv' });
  var ta = h('textarea', { id: 'ta', rows: 1, placeholder: 'Message ' + convTitle(c), maxlength: 20000 });
  var file = h('input', { type: 'file', accept: 'image/*', multiple: true, class: 'hidden' });
  var send = h('button', { class: 'sendbtn', id: 'sendbtn', text: '➤', title: 'Send', onclick: doSend });
  var sugg = h('div', { class: 'suggest hidden', id: 'sugg' });
  file.onchange = function () { addFiles(file.files); file.value = ''; };
  var cam = h('input', { type: 'file', accept: 'image/*', capture: 'environment', class: 'hidden' });
  cam.onchange = function () { addFiles(cam.files); cam.value = ''; };
  wrap.appendChild(sugg);
  wrap.appendChild(bars); wrap.appendChild(prevBox);
  if (c.mesh || c.mcore) wrap.appendChild(h('div', { class: 'meshcount', id: 'meshcount' }));
  wrap.appendChild(h('div', { class: 'crow2' }, [
    h('button', { class: 'iconbtn', text: '😊', title: 'Emojis', onclick: function (e) { emojiPicker(e.currentTarget, insertAtCursor); } }),
    APP && !MAC ? h('button', { class: 'iconbtn', text: '📷', title: 'Take a photo', onclick: function () { cam.click(); } }) : null,
    APP && !MAC ? cam : null,
    h('button', { class: 'iconbtn', text: '🖼', title: 'Add pictures (up to ' + MAXPICS + ')', onclick: function () { file.click(); } }),
    file, ta, send]));
  ta.addEventListener('input', function () { autosize(ta); updateSend(); shortcodeSuggest(ta); typingPing(); store('nm_draft_' + c.id, ta.value); meshCount(c); });
  ta.addEventListener('keydown', function (e) {
    if (!$('#sugg').classList.contains('hidden') && suggestKey(e)) return;
    if (e.key === 'Enter' && !e.isComposing) {
      var sendIt = dev.enterSend ? !e.shiftKey : (e.ctrlKey || e.metaKey);
      if (sendIt) { e.preventDefault(); doSend(); }
    }
    if (e.key === 'Escape') { if (editing) cancelEdit(); else if (replyTo) { replyTo = null; renderBars(); } }
    if (e.key === 'ArrowUp' && !ta.value) {
      var ch = cache[openId], mineLast = ch && ch.list.slice().reverse().find(function (x) { return x.from === me().id && !x.deleted; });
      if (mineLast && canEditMsg(mineLast)) { e.preventDefault(); startEdit(mineLast); }
    }
  });
  ta.addEventListener('paste', function (e) {
    var files = Array.prototype.filter.call((e.clipboardData || {}).files || [], function (f) { return /^image\//.test(f.type); });
    if (files.length) { e.preventDefault(); addFiles(files); }
  });
  setTimeout(function () {
    var d = load('nm_draft_' + c.id, ''); if (d && !ta.value) ta.value = d;
    renderBars(); renderPreview(); autosize(ta); updateSend(); meshCount(c);
    if (!('ontouchstart' in window)) ta.focus();
  }, 0);
  return wrap;
}
function autosize(ta) { ta.style.height = 'auto'; ta.style.height = Math.min(160, ta.scrollHeight + 2) + 'px'; }
function updateSend() {
  var ta = $('#ta'), b = $('#sendbtn'); if (!ta || !b) return;
  var busy = pending.some(function (p) { return !p.full; });
  b.disabled = busy || (!ta.value.trim() && !pending.length);
}
function insertAtCursor(text) {
  var ta = $('#ta'); if (!ta) return;
  var s = ta.selectionStart || ta.value.length, e = ta.selectionEnd || s;
  ta.value = ta.value.slice(0, s) + text + ta.value.slice(e);
  ta.focus(); ta.setSelectionRange(s + text.length, s + text.length);
  addRecent(text); autosize(ta); updateSend();
}
function typingPing() {
  var t = Date.now();
  if (t - lastTyping > 3000 && openId && $('#ta').value) { lastTyping = t; api('typing', { conv: openId }).catch(function () {}); }
}
function renderBars() {
  var b = $('#cbars'); if (!b) return;
  b.innerHTML = '';
  if (replyTo) b.appendChild(h('div', { class: 'replybar' }, [h('div', { html: '↩ Replying to <b>' + esc(P(replyTo.from).name) + '</b>: ' + esc(replyTo.text || '📷 Picture') }),
    h('button', { class: 'iconbtn', text: '✕', onclick: function () { replyTo = null; renderBars(); } })]));
  if (editing) b.appendChild(h('div', { class: 'editbar' }, [h('div', { html: '✏️ <b>Editing your message</b> — Enter to save, Esc to cancel' }), h('button', { class: 'iconbtn', text: '✕', onclick: cancelEdit })]));
}
function startReply(m) { editing = null; replyTo = m; renderBars(); var ta = $('#ta'); if (ta) ta.focus(); }
function startEdit(m) {
  replyTo = null; editing = m; var ta = $('#ta');
  ta.dataset.before = ta.value; ta.value = m.text || ''; autosize(ta); updateSend(); renderBars(); ta.focus();
}
function cancelEdit() { var ta = $('#ta'); editing = null; ta.value = ta.dataset.before || ''; autosize(ta); renderBars(); updateSend(); }
function doSend() {
  var ta = $('#ta'); if (!ta || !openId) return;
  var text = ta.value, el = emojiLeft();
  if (dev.emoticons && !(el && el.left < 1)) text = emoticons(text);
  if (editing) {
    var em = editing;
    if (!canEditMsg(em)) { cancelEdit(); return toast(editMins() ? 'Too late to edit (' + editMins() + ' minutes).' : 'Editing is turned off for you.', true); }
    var gone = 0, newE = 0;
    if (el) {
      var before = emojiCount(em.text), nowE = emojiCount(text);
      if (nowE - before > el.left) { var k = emojiKeep(text, before + el.left); text = k.text; gone = k.gone; }
      newE = Math.max(0, emojiCount(text) - before);
    }
    api('msg/edit', { id: em.id, text: text }).then(function () {
      emojiUsed(newE);
      if (gone) toast(gone + ' emoji' + (gone === 1 ? ' was' : 's were') + ' taken out — ' + noMoreEmojis().replace('No more emojis for', 'you can send more in'));
      editing = null; ta.value = ta.dataset.before || ''; autosize(ta); renderBars(); updateSend();
    }).catch(fail);
    return;
  }
  if (!text.trim() && !pending.length) return;
  var taken = 0;
  if (el) {
    var cnt = emojiCount(text);
    if (cnt > el.left) {
      var kk = emojiKeep(text, el.left);
      if (!kk.text.trim() && !pending.length) return toast(noMoreEmojis() + ' Your message is still in the box.', true);
      text = kk.text; taken = kk.gone;
    }
  }
  var useE = el ? emojiCount(text) : 0;
  if (pending.some(function (p) { return !p.full; })) return toast('Pictures are still being prepared…');
  var body = { conv: openId, text: text, reply_to: replyTo ? replyTo.id : null, pics: pending.map(function (p) { return { full: p.full, thumb: p.thumb, w: p.w, h: p.h }; }) };
  var sendBtn = $('#sendbtn'); sendBtn.disabled = true;
  var cid = openId;
  api('send', body).then(function (res) {
    emojiUsed(useE);
    taken += (res && res.stripped) || 0;
    if (taken) toast(taken + ' emoji' + (taken === 1 ? ' was' : 's were') + ' taken out — you can send more in ' + waitText((emojiLeft() || {}).wait || 60) + '.');
    if (openId === cid) { ta.value = ''; pending = []; replyTo = null; renderBars(); renderPreview(); autosize(ta); }
    store('nm_draft_' + cid, '');
    lastTyping = 0;
    var ch = cache[cid]; if (ch) ch.newMark = Infinity;
    updateSend(); setTimeout(scrollBottom, 50);
  }).catch(function (e) { updateSend(); fail(e.message === 'Failed to fetch' ? new Error("Couldn't reach nomad1. Your message is still in the box — try Send again.") : e); });
}

// pictures
function addFiles(files) {
  files = Array.prototype.slice.call(files || []).filter(function (f) { return /^image\//.test(f.type) || /\.(jpe?g|png|gif|webp|heic)$/i.test(f.name); });
  if (!files.length) return;
  var room = MAXPICS - pending.length;
  if (room <= 0) return toast('Up to ' + MAXPICS + ' pictures per message.', true);
  if (files.length > room) toast('Only ' + room + ' more picture' + (room === 1 ? '' : 's') + ' fit in this message.', true);
  files.slice(0, room).forEach(function (f) {
    var item = { name: f.name, url: URL.createObjectURL(f) };
    pending.push(item);
    shrink(f, 1600, .82).then(function (r) {
      item.full = r.data; item.w = r.w; item.h = r.h;
      return shrink(f, 400, .72);
    }).then(function (t) { item.thumb = t.data; renderPreview(); updateSend(); }).catch(function () {
      pending = pending.filter(function (x) { return x !== item; });
      toast("Couldn't open " + f.name + '. Use a JPG, PNG, GIF or WebP picture (HEIC photos: export as JPEG first).', true);
      renderPreview(); updateSend();
    });
  });
  renderPreview(); updateSend();
}
function shrink(file, max, q) {
  return new Promise(function (res, rej) {
    var img = new Image();
    img.onload = function () {
      var w = img.naturalWidth, hh = img.naturalHeight, s = Math.min(1, max / Math.max(w, hh));
      var cv = document.createElement('canvas'); cv.width = Math.round(w * s); cv.height = Math.round(hh * s);
      var cx = cv.getContext('2d'); cx.fillStyle = '#fff'; cx.fillRect(0, 0, cv.width, cv.height);
      cx.drawImage(img, 0, 0, cv.width, cv.height);
      res({ data: cv.toDataURL('image/jpeg', q), w: cv.width, h: cv.height });
    };
    img.onerror = rej;
    img.src = typeof file === 'string' ? file : URL.createObjectURL(file);
  });
}
function renderPreview() {
  var box = $('#pv'); if (!box) return;
  box.innerHTML = '';
  pending.forEach(function (p) {
    box.appendChild(h('div', { class: 'pv' }, [h('img', { src: p.url }), !p.thumb ? h('div', { class: 'spin', text: '…' }) : null,
      h('button', { text: '✕', title: 'Remove', onclick: function () { pending = pending.filter(function (x) { return x !== p; }); renderPreview(); updateSend(); } })]));
  });
  if (pending.length) box.appendChild(h('div', { class: 'note', style: 'align-self:center', text: pending.length + ' of ' + MAXPICS + ' · type a caption below (optional)' }));
}
function setupDrop(el, c) {
  if (!c.member) return;
  var dz = null, depth = 0;
  el.addEventListener('dragenter', function (e) { if (!e.dataTransfer || Array.prototype.indexOf.call(e.dataTransfer.types, 'Files') < 0) return; depth++; if (!dz) { dz = h('div', { class: 'dropzone', text: '🖼 Drop pictures to add them' }); el.style.position = 'relative'; el.appendChild(dz); } });
  el.addEventListener('dragleave', function () { depth--; if (depth <= 0 && dz) { dz.remove(); dz = null; depth = 0; } });
  el.addEventListener('dragover', function (e) { e.preventDefault(); });
  el.addEventListener('drop', function (e) { e.preventDefault(); depth = 0; if (dz) { dz.remove(); dz = null; } addFiles(e.dataTransfer.files); });
}

// ---------------------------------------------------------------- emojis
var EMOJI = window.EMOJI_GROUPS || [];
var ALL = []; EMOJI.forEach(function (g) { g.e.forEach(function (e) { ALL.push(e); }); });
var BYCHAR = {}; ALL.forEach(function (e) { BYCHAR[e[0]] = e; });
function pkey(k) { return 'nm_' + k + '_' + (S ? S.me.id : ''); }
function skinIdx() { return load(pkey('skin'), 0); }
function withSkin(e) { var s = skinIdx(); return s && e[4] ? e[4][s - 1] : e[0]; }
function recent() { return load(pkey('recent'), []); }
function addRecent(ch) {
  if (!S || !(BYCHAR[ch] || /\p{Extended_Pictographic}/u.test(ch))) return;
  var r = recent().filter(function (x) { return x !== ch; }); r.unshift(ch); store(pkey('recent'), r.slice(0, 32));
}
function searchEmoji(q, limit) {
  q = q.toLowerCase().replace(/^:/, '');
  var out = [];
  ALL.forEach(function (e) {
    var sc = (e[3] || ''), nm = e[1].toLowerCase(), score = -1;
    if (sc === q) score = 0; else if (sc.indexOf(q) === 0) score = 1; else if (nm.indexOf(q) === 0) score = 2;
    else if ((' ' + nm).indexOf(' ' + q) >= 0) score = 3; else if ((' ' + e[2]).indexOf(' ' + q) >= 0) score = 4; else if (nm.indexOf(q) >= 0) score = 5;
    if (score >= 0) out.push([score, e]);
  });
  out.sort(function (a, b) { return a[0] - b[0]; });
  return out.slice(0, limit || 400).map(function (x) { return x[1]; });
}
function emojiPicker(anchor, onPick, forReact) {
  $$('.epick').forEach(function (p) { p.remove(); });
  var pk = h('div', { class: 'epick' });
  var lim = emojiLeft(), avail = lim ? lim.left - (forReact ? 0 : boxEmojis()) : Infinity;
  if (lim) {
    pk.appendChild(h('div', { class: 'ecount' + (avail < 1 ? ' none' : ''), title: 'An Admin set a limit for Simple view: ' + lim.max + ' emojis every ' + lim.minutes + ' minutes. Reactions count too.',
      text: avail < 1 ? '🚫 ' + noMoreEmojis() : '🙂 ' + avail + ' of ' + lim.max + ' left' + (lim.wait ? ' (more in ' + waitText(lim.wait) + ')' : '') }));
    if (avail < 1) pk.classList.add('eoffall');
  }
  var inp = h('input', { type: 'search', placeholder: 'Search emojis (smile, dog, pizza…)' });
  var skinBtn = h('button', { class: 'skin', title: 'Skin tone' });
  var grid = h('div', { class: 'egrid' });
  var name = h('div', { class: 'ename', text: ' ' });
  var tabs = h('div', { class: 'etabs' });
  var tones = ['✋', '✋🏻', '✋🏼', '✋🏽', '✋🏾', '✋🏿'];
  skinBtn.textContent = tones[skinIdx()];
  skinBtn.onclick = function () {
    var sp = h('div', { class: 'skinpick' });
    tones.forEach(function (t, i) { sp.appendChild(h('button', { text: t, class: i === skinIdx() ? 'on' : '', onclick: function () { store(pkey('skin'), i); skinBtn.textContent = t; sp.remove(); fill(); } })); });
    pk.insertBefore(sp, tabs);
  };
  pk.appendChild(h('div', { class: 'etop' }, [inp, skinBtn]));
  pk.appendChild(tabs); pk.appendChild(grid); pk.appendChild(name);
  var groups = [{ name: 'Recently used', icon: '🕘', recent: true }].concat(EMOJI);
  groups.forEach(function (g, i) {
    tabs.appendChild(h('button', { text: g.icon, title: g.name, onclick: function () { var t = $('#eg' + i, grid); if (t) grid.scrollTop = t.offsetTop - grid.offsetTop; } }));
  });
  function cell(ch, label) {
    return h('button', { text: ch, title: label, onmouseenter: function () { name.textContent = ch + '  ' + label; }, onclick: function () { if (avail < 1) return toast(noMoreEmojis(), true); addRecent(ch); onPick(ch); close(); } });
  }
  function fill() {
    grid.innerHTML = '';
    var q = inp.value.trim();
    if (q) {
      var cells = h('div', { class: 'ecells' });
      var res = searchEmoji(q);
      res.forEach(function (e) { cells.appendChild(cell(withSkin(e), e[1] + (e[3] ? '  :' + e[3] + ':' : ''))); });
      grid.appendChild(h('div', { class: 'eg', text: res.length ? res.length + ' found' : 'No emojis found' }));
      grid.appendChild(cells); tabs.style.visibility = 'hidden'; return;
    }
    tabs.style.visibility = '';
    groups.forEach(function (g, i) {
      var list = g.recent ? recent().map(function (ch) { return BYCHAR[ch] || [ch, '', '', '']; }) : g.e;
      if (g.recent && !list.length) return;
      grid.appendChild(h('div', { class: 'eg', id: 'eg' + i, text: g.name }));
      var cells = h('div', { class: 'ecells' });
      list.forEach(function (e) { cells.appendChild(cell(g.recent ? e[0] : withSkin(e), e[1] + (e[3] ? '  :' + e[3] + ':' : ''))); });
      grid.appendChild(cells);
    });
  }
  inp.addEventListener('input', fill);
  inp.addEventListener('keydown', function (e) { if (e.key === 'Enter') { var b = $('.ecells button', grid); if (b) b.click(); } if (e.key === 'Escape') close(); });
  fill();
  document.body.appendChild(pk);
  var r = anchor ? anchor.getBoundingClientRect() : { left: window.innerWidth / 2 - 176, top: window.innerHeight / 2 + 200, bottom: window.innerHeight / 2 };
  var W = pk.offsetWidth, H = pk.offsetHeight;
  var left = Math.max(8, Math.min(window.innerWidth - W - 8, r.left - 10));
  var top = r.top - H - 8; if (top < 8) top = Math.min(window.innerHeight - H - 8, r.bottom + 8);
  pk.style.left = left + 'px'; pk.style.top = Math.max(8, top) + 'px';
  if (!('ontouchstart' in window)) inp.focus();
  function outside(e) { if (!pk.contains(e.target) && e.target !== anchor) close(); }
  function close() { pk.remove(); document.removeEventListener('mousedown', outside); }
  setTimeout(function () { document.addEventListener('mousedown', outside); }, 0);
}
// :shortcode suggestions while typing
var suggList = [], suggSel = 0;
function shortcodeSuggest(ta) {
  var box = $('#sugg'); if (!box) return;
  var before = ta.value.slice(0, ta.selectionStart);
  var m = /(?:^|\s):([a-z0-9_+\-]{2,})$/i.exec(before);
  var el = emojiLeft();
  if (!dev.emoticons || !m || (el && el.left - boxEmojis() < 1)) { box.classList.add('hidden'); suggList = []; return; }
  suggList = searchEmoji(m[1], 8); suggSel = 0;
  if (!suggList.length) { box.classList.add('hidden'); return; }
  box.innerHTML = '';
  suggList.forEach(function (e, i) {
    box.appendChild(h('div', { class: i === suggSel ? 'sel' : '', html: '<span style="font-size:1.3em">' + esc(withSkin(e)) + '</span> ' + esc(e[1]) + (e[3] ? ' <small>:' + esc(e[3]) + ':</small>' : ''), onmousedown: function (ev) { ev.preventDefault(); pickSuggest(i); } }));
  });
  box.appendChild(h('small', { style: 'display:block;padding:2px 8px', text: '↑↓ to choose · Enter or Tab to insert · Esc to close' }));
  box.classList.remove('hidden');
}
function suggestKey(e) {
  var box = $('#sugg');
  if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
    e.preventDefault(); suggSel = (suggSel + (e.key === 'ArrowDown' ? 1 : suggList.length - 1)) % suggList.length;
    $$('div', box).forEach(function (d, i) { d.classList.toggle('sel', i === suggSel); }); return true;
  }
  if (e.key === 'Enter' || e.key === 'Tab') { e.preventDefault(); pickSuggest(suggSel); return true; }
  if (e.key === 'Escape') { e.preventDefault(); box.classList.add('hidden'); return true; }
  return false;
}
function pickSuggest(i) {
  var ta = $('#ta'), e = suggList[i]; if (!e) return;
  var pos = ta.selectionStart, before = ta.value.slice(0, pos);
  var m = /:([a-z0-9_+\-]{2,})$/i.exec(before);
  var ch = withSkin(e);
  ta.value = before.slice(0, m.index) + ch + ta.value.slice(pos);
  var np = m.index + ch.length; ta.setSelectionRange(np, np);
  addRecent(ch); $('#sugg').classList.add('hidden'); updateSend(); ta.focus();
}

// ---------------------------------------------------------------- picture viewer
function convPictures() {
  var ch = cache[openId], out = [];
  if (!ch) return out;
  ch.list.forEach(function (m) { if (!m.deleted) m.pics.forEach(function (p) { if (!p.removed) out.push({ id: p.id, msg: m }); }); });
  return out;
}
function openViewer(picId, list) {
  list = list || convPictures();
  var idx = Math.max(0, list.findIndex(function (x) { return x.id === picId; }));
  var ov = h('div', { class: 'viewer' });
  function show() {
    ov.innerHTML = '';
    var it = list[idx]; if (!it) return close();
    var m = it.msg;
    var canDel = m && ((m.from === me().id && !kid()) || isAdmin());
    ov.appendChild(h('div', { class: 'vtop' }, [
      h('div', { class: 'vt', html: m ? '<b>' + esc(P(m.from).name) + '</b> · ' + esc(fullWhen(m.ts)) : '' }),
      APP ? h('button', { text: '💾 Save to phone', onclick: function () { var r = APP.savePicture(it.id); toast(r === 'ok' ? 'Saved to the phone\'s pictures (N-Messages album).' : r, r !== 'ok'); } })
        : h('a', { href: picUrl(it.id, false, true), download: 'picture.jpg', text: '⬇ Download' }),
      canDel ? h('button', { text: '🗑 Delete', onclick: function () {
        confirmBox('Delete picture?', 'Delete this picture for everyone?', 'Delete', 'danger').then(function (ok) {
          if (!ok) return;
          api('msg/pic-delete', { id: m.id, pic: it.id }).then(function () { list.splice(idx, 1); if (idx >= list.length) idx = list.length - 1; show(); }).catch(fail);
        });
      } }) : null,
      h('button', { text: '✕ Close', onclick: close })]));
    var im = h('div', { class: 'vimg' }, [h('img', { src: picUrl(it.id), alt: 'Picture' })]);
    if (idx > 0) im.appendChild(h('button', { class: 'nav l', text: '‹', onclick: function () { idx--; show(); } }));
    if (idx < list.length - 1) im.appendChild(h('button', { class: 'nav r', text: '›', onclick: function () { idx++; show(); } }));
    var sx = null;
    im.addEventListener('touchstart', function (e) { sx = e.touches[0].clientX; }, { passive: true });
    im.addEventListener('touchend', function (e) { if (sx == null) return; var dx = e.changedTouches[0].clientX - sx; if (dx > 50 && idx > 0) { idx--; show(); } else if (dx < -50 && idx < list.length - 1) { idx++; show(); } sx = null; });
    im.addEventListener('click', function (e) { if (e.target === im) close(); });
    ov.appendChild(im);
    ov.appendChild(h('div', { class: 'vcount', text: (idx + 1) + ' of ' + list.length }));
  }
  function key(e) {
    if (e.key === 'Escape') close();
    if (e.key === 'ArrowLeft' && idx > 0) { idx--; show(); }
    if (e.key === 'ArrowRight' && idx < list.length - 1) { idx++; show(); }
  }
  function close() { ov.remove(); document.removeEventListener('keydown', key); }
  document.addEventListener('keydown', key);
  document.body.appendChild(ov);
  show();
}

// ---------------------------------------------------------------- new conversation
function newConversation() {
  var others = people().filter(function (p) { return !p.deleted && p.id !== me().id; });
  var body = h('div', {});
  var tabsEl = h('div', { class: 'tabs', style: 'margin:-14px -18px 12px' });
  var pane = h('div', {});
  var mode = 'dm';
  var md;
  function tab(k, t) { return h('button', { class: mode === k ? 'on' : '', text: t, onclick: function () { mode = k; draw(); } }); }
  function draw() {
    tabsEl.innerHTML = ''; tabsEl.appendChild(tab('dm', '👤 Direct message')); tabsEl.appendChild(tab('group', '👥 Group chat'));
    pane.innerHTML = '';
    if (!others.length) { pane.appendChild(h('p', { text: 'Nobody else is here yet. ' + (isAdmin() ? 'Add people in ⚙ › People.' : 'Ask an Admin to add people.') })); return; }
    if (mode === 'dm') {
      pane.appendChild(h('p', { class: 'note', text: 'Pick who to message. Only the two of you will see it' + (adminReadsAll() ? ' (Admins can read all conversations).' : '.') }));
      others.forEach(function (p) {
        pane.appendChild(h('div', { class: 'pickrow', onclick: function () {
          api('conv/new', { type: 'dm', 'with': p.id }).then(function (r) { md.close(); return refresh().then(function () { openConversation(r.id); }); }).catch(fail);
        } }, [avatarFor(p, 'sm'), h('b', { text: p.name })]));
      });
    } else {
      var emoji = '💬', chosen = {};
      var nm = h('input', { type: 'text', maxlength: 60, placeholder: 'e.g. Camping trip' });
      var eb = h('button', { class: 'btn', text: emoji, title: 'Pick an emoji', style: 'font-size:1.3em', onclick: function (e) { emojiPicker(e.currentTarget, function (ch) { emoji = ch; eb.textContent = ch; }); } });
      pane.appendChild(h('div', { class: 'field' }, [h('label', { text: 'Group name and emoji' }), h('div', { style: 'display:flex;gap:6px' }, [eb, nm])]));
      pane.appendChild(h('label', { class: 'note', text: 'Members (you are included)' }));
      others.forEach(function (p) {
        var r = h('div', { class: 'pickrow' }, [h('input', { type: 'checkbox' }), avatarFor(p, 'sm'), h('span', { text: p.name })]);
        r.onclick = function (e) { var cb = $('input', r); if (e.target !== cb) cb.checked = !cb.checked; chosen[p.id] = cb.checked; r.classList.toggle('on', cb.checked); };
        pane.appendChild(r);
      });
      var err = h('div', { class: 'err' });
      pane.appendChild(err);
      pane.appendChild(h('div', { style: 'text-align:right;margin-top:10px' }, [h('button', { class: 'btn primary', text: 'Create group', onclick: function () {
        var mem = Object.keys(chosen).filter(function (k) { return chosen[k]; });
        if (!nm.value.trim()) { err.textContent = 'Give the group a name.'; return; }
        if (!mem.length) { err.textContent = 'Pick at least one other person.'; return; }
        api('conv/new', { type: 'group', name: nm.value.trim(), emoji: emoji, members: mem }).then(function (r) { md.close(); return refresh().then(function () { openConversation(r.id); }); }).catch(function (e) { err.textContent = e.message; });
      } })]));
    }
  }
  body.appendChild(tabsEl); body.appendChild(pane); draw();
  md = modal('New conversation', body, null, { noFocus: true });
}

// ---------------------------------------------------------------- info panel
function toggleInfo() { infoOpen = !infoOpen; $('#info').classList.toggle('hidden', !infoOpen); if (infoOpen) renderInfo(); }
function renderInfo() {
  var el = $('#info'), c = C(openId);
  if (!el || !c) { if (el) el.classList.add('hidden'); infoOpen = false; return; }
  el.innerHTML = '';
  var boss = c.type === 'group' && (c.created_by === me().id || isAdmin());
  var muted = dev.muted.indexOf(c.id) >= 0;
  var head = h('div', { class: 'ihead' }, [h('div', { style: 'text-align:right;margin:-10px -4px 0' }, [h('button', { class: 'iconbtn', text: '✕', onclick: toggleInfo })]), convAvatar(c, 'lg'), h('h3', { text: convTitle(c) }),
    h('div', { class: 'note', text: c.type === 'everyone' ? 'Everyone on this server is in this chat.' : c.type === 'dm' ? 'Direct message' : 'Group chat · made by ' + P(c.created_by).name })]);
  if (c.type === 'group' && c.member) {
    head.appendChild(h('div', { style: 'margin-top:8px;display:flex;gap:6px;justify-content:center;flex-wrap:wrap' }, [
      h('button', { class: 'btn small', text: '✏️ Rename', onclick: function () { var n = prompt('Group name:', c.name); if (n && n.trim()) api('conv/update', { id: c.id, name: n.trim() }).catch(fail); } }),
      h('button', { class: 'btn small', text: c.emoji + ' Emoji', onclick: function (e) { emojiPicker(e.currentTarget, function (ch) { api('conv/update', { id: c.id, emoji: ch }).catch(fail); }); } }),
      h('button', { class: 'btn small', text: '🖼 Picture', onclick: function () { pickImage(function (data) { api('conv/update', { id: c.id, picture: data }).catch(fail); }, 600); } }),
      c.picture ? h('button', { class: 'btn small', text: 'Remove picture', onclick: function () { api('conv/update', { id: c.id, remove_picture: true }).catch(fail); } }) : null]));
  }
  el.appendChild(head);
  var opts = h('div', { class: 'isec' });
  if (c.member) {
    opts.appendChild(h('div', { class: 'irow' }, [h('label', { text: '🔕 Mute on this device' }), h('input', { type: 'checkbox', checked: muted, onchange: function (e) {
      dev.muted = dev.muted.filter(function (x) { return x !== c.id; }); if (e.target.checked) dev.muted.push(c.id); saveDev(); renderConvs(); updateTitle(); if (APP) APP.setMuted(JSON.stringify(dev.muted));
    } })]));
  }
  if (APP && c.member) opts.appendChild(h('div', { class: 'irow' }, [h('label', { text: '🔔 Notification sound: ' + (JSON.parse(APP.getSound(c.id) || '{}').label || 'Same as this phone') }), h('button', { class: 'btn small', text: 'Choose…', onclick: function () { soundPicker(c.id, convTitle(c)); } })]));
  if (!APP && c.member) {
    var cs = soundSelect((dev.chatSounds || {})[c.id] || '', true);
    cs.onchange = function () { dev.chatSounds = dev.chatSounds || {}; if (cs.value) dev.chatSounds[c.id] = cs.value; else delete dev.chatSounds[c.id]; saveDev(); unlockAudio(); playSound(cs.value || dev.sound); };
    opts.appendChild(h('div', { class: 'field', style: 'margin:6px 0' }, [h('label', {}, ['🔔 Sound for this chat on this device ', helpLink('sounds')]), h('div', { style: 'display:flex;gap:6px' }, [cs, h('button', { class: 'btn small', text: '▶', title: 'Preview', onclick: function () { unlockAudio(); playSound(cs.value || dev.sound); } })])]));
  }
  opts.appendChild(h('div', { class: 'irow' }, [h('label', { text: '📌 Pin to the top' }), h('input', { type: 'checkbox', checked: c.pinned, onchange: function (e) { api('conv/pin', { id: c.id, value: e.target.checked }).catch(fail); } })]));
  el.appendChild(opts);
  if (radioOn()) el.appendChild(meshInfo(c));
  if (c.type !== 'dm') {
    var ms = h('div', { class: 'isec' }, [h('h4', {}, [h('span', { text: 'Members (' + c.members.length + ')' }),
      c.type === 'group' && c.member ? h('button', { class: 'btn small', text: '+ Add', onclick: function () { addMembers(c); } }) : null])]);
    c.members.forEach(function (pid) {
      var p = P(pid);
      ms.appendChild(h('div', { class: 'mem' }, [avatarFor(p, 'sm'), h('span', { class: 'n', text: p.name + (pid === me().id ? ' (you)' : '') }), p.role === 'admin' ? h('small', { text: '⭐' }) : null,
        boss && pid !== me().id && c.type === 'group' ? h('button', { class: 'btn small', text: 'Remove', onclick: function () {
          confirmBox('Remove ' + p.name + '?', 'Remove <b>' + esc(p.name) + '</b> from <b>' + esc(c.name) + '</b>?', 'Remove', 'danger').then(function (ok) { if (ok) api('conv/update', { id: c.id, remove: [pid] }).catch(fail); });
        } }) : null]));
    });
    el.appendChild(ms);
  }
  var ps = h('div', { class: 'isec' }, [h('h4', {}, [h('span', { text: 'Pictures' })])]);
  var grid = h('div', { class: 'pgrid' }, [h('div', { class: 'note', text: 'Loading…' })]);
  ps.appendChild(grid); el.appendChild(ps);
  api('pictures?conv=' + c.id).then(function (r) {
    grid.innerHTML = '';
    if (!r.pictures.length) grid.appendChild(h('div', { class: 'note', style: 'grid-column:1/-1', text: 'No pictures yet.' }));
    var list = r.pictures.slice().reverse().map(function (p) { return { id: p.id, msg: { id: p.msg, from: p.from, ts: p.ts } }; });
    list.forEach(function (it) { grid.appendChild(h('img', { src: picUrl(it.id, true), loading: 'lazy', onclick: function () { openViewer(it.id, list); } })); });
  }).catch(function () {});
  var act = h('div', { class: 'isec' });
  act.appendChild(h('button', { class: 'btn', style: 'width:100%;margin-bottom:6px', text: '🔍 Search this conversation', onclick: function () { var q = prompt('Search for:'); if (q) { $('#main').classList.remove('inchat'); runSearch(q, { conv: c.id }); } } }));
  act.appendChild(h('button', { class: 'btn', style: 'width:100%;margin-bottom:6px', text: '🌐 Export as web page (.zip)', onclick: function () { download('export/conv?id=' + c.id + '&fmt=html&tz=' + tz()); } }));
  act.appendChild(h('button', { class: 'btn', style: 'width:100%;margin-bottom:6px', text: '📄 Export as text (.txt)', onclick: function () { download('export/conv?id=' + c.id + '&fmt=txt&tz=' + tz()); } }));
  if (c.type === 'group' && c.member) act.appendChild(h('button', { class: 'btn', style: 'width:100%;margin-bottom:6px', text: '🚪 Leave group', onclick: function () {
    confirmBox('Leave group?', 'Leave <b>' + esc(c.name) + '</b>? Someone in the group can add you back.', 'Leave', 'danger').then(function (ok) { if (ok) api('conv/leave', { id: c.id }).then(closeConversation).catch(fail); });
  } }));
  if ((c.type === 'group' && boss) || (c.type === 'dm' && isAdmin())) act.appendChild(h('button', { class: 'btn danger', style: 'width:100%', text: '🗑 Delete conversation', onclick: function () {
    confirmBox('Delete conversation?', 'Delete <b>' + esc(convTitle(c)) + '</b> and all its messages and pictures for everyone? This can only be undone by restoring a backup.', 'Delete', 'danger').then(function (ok) { if (ok) api('conv/delete', { id: c.id }).then(closeConversation).catch(fail); });
  } }));
  el.appendChild(act);
}
function addMembers(c) {
  var others = people().filter(function (p) { return !p.deleted && c.members.indexOf(p.id) < 0; });
  if (!others.length) return toast('Everyone is already in this group.');
  var chosen = {}, body = h('div', {});
  others.forEach(function (p) {
    var r = h('div', { class: 'pickrow' }, [h('input', { type: 'checkbox' }), avatarFor(p, 'sm'), h('span', { text: p.name })]);
    r.onclick = function (e) { var cb = $('input', r); if (e.target !== cb) cb.checked = !cb.checked; chosen[p.id] = cb.checked; r.classList.toggle('on', cb.checked); };
    body.appendChild(r);
  });
  modal('Add people to ' + c.name, body, [{ text: 'Cancel' }, { text: 'Add', cls: 'primary', click: function (close) {
    var add = Object.keys(chosen).filter(function (k) { return chosen[k]; });
    if (add.length) api('conv/update', { id: c.id, add: add }).catch(fail);
    close();
  } }], { noFocus: true });
}
function pickImage(cb, max) {
  var f = h('input', { type: 'file', accept: 'image/*' });
  f.onchange = function () { if (f.files[0]) shrink(f.files[0], max || 600, .85).then(function (r) { cb(r.data); }).catch(function () { toast("Couldn't open that picture.", true); }); };
  f.click();
}

// ---------------------------------------------------------------- settings
function openSettings(tabName, openRestore) {
  var tabs = [['device', '📱 This device'], ['profile', '👤 My profile']];
  if (isAdmin()) tabs.push(['people', '👥 People'], ['signin', '🔑 Sign-in'], ['cleanup', '🧹 Message cleanup'], ['backups', '💾 Backups'], ['mesh', '📡 Radios']);
  if (isAdmin() && !noApk()) tabs.push(['android', '📦 Android app']);
  tabs.push(['about', 'ℹ️ About']);
  var cur = tabName || 'device';
  var body = h('div', {});
  var tabsEl = h('div', { class: 'tabs', style: 'margin:-14px -18px 14px' });
  var pane = h('div', {});
  var foot = h('div', { class: 'version', style: 'margin:14px -18px -14px', text: 'Nomad Messages ' + (APP ? S.version + ' · N-Messages ' + APP.appVersion() : VERSION + (S.version !== VERSION ? ' — nomad1 has ' + S.version + ': reload the page (Cmd+Shift+R) to finish updating.' : '')) });
  body.appendChild(tabsEl); body.appendChild(pane); body.appendChild(foot);
  function draw() {
    tabsEl.innerHTML = '';
    tabs.forEach(function (t) { tabsEl.appendChild(h('button', { class: t[0] === cur ? 'on' : '', text: t[1], onclick: function () { cur = t[0]; draw(); } })); });
    pane.innerHTML = '';
    ({ device: setDevice, profile: setProfile, people: setPeople, signin: setSignin, cleanup: setCleanup, backups: setBackups, android: setAndroid, mesh: setMesh, about: setAbout })[cur](pane, draw);
    if (openRestore && cur === 'backups') { openRestore = false; setTimeout(function () { var b = $('#restorebtn'); if (b) b.click(); }, 300); }
  }
  draw();
  modal('Settings', body, null, { wide: true, noFocus: true });
}
function setDevice(p, redraw) {
  if (APP) {
    var cur = JSON.parse(APP.getSound('') || '{}');
    p.appendChild(h('div', { class: 'field' }, [h('label', {}, ['🔔 Notification sound (this phone) ', helpLink('android')]), h('div', { style: 'display:flex;gap:6px;align-items:center' }, [h('b', { text: cur.label || 'Soft Ping' }),
      h('button', { class: 'btn small', text: 'Choose…', onclick: function () { soundPicker('', ''); } })]),
      h('div', { class: 'note', text: 'Used for notifications and new messages. Each chat can have its own sound in its ⓘ panel.' })]));
  } else {
    var snd = soundSelect(dev.sound, false);
    snd.onchange = function () { dev.sound = snd.value; saveDev(); unlockAudio(); playSound(); };
    p.appendChild(h('div', { class: 'field' }, [h('label', {}, ['New-message sound (this device) ', helpLink('sounds')]), h('div', { style: 'display:flex;gap:6px;flex-wrap:wrap' }, [snd,
      h('button', { class: 'btn', text: '▶ Preview', onclick: function () { unlockAudio(); playSound(); } }), h('button', { class: 'btn', text: '■ Stop', onclick: stopSound }),
      h('button', { class: 'btn', text: '＋ Add my own sound…', onclick: function () { addMySound(function () { openSettings('device'); $$('.overlay')[0].remove(); }); } })])]));
    var nChat = Object.keys(dev.chatSounds || {}).length;
    p.appendChild(h('p', { class: 'note', text: 'This is the default for every chat on this device. ' + (nChat ? nChat + ' chat(s) have their own sound (ⓘ panel). ' : 'A chat can have its own sound in its ⓘ panel. ') + 'Sounds play only while Nomad Messages is open in a browser tab.' }));
  }
  function chk(key, label, note) {
    p.appendChild(h('label', { class: 'check' }, [h('input', { type: 'checkbox', checked: !!dev[key], onchange: function (e) { dev[key] = e.target.checked; saveDev(); } }), h('div', {}, [h('div', { text: label }), note ? h('div', { class: 'note', text: note }) : null])]));
  }
  var rn = h('input', { type: 'checkbox', checked: reactNotifyOn(), title: 'When someone reacts to one of your messages, play the chat\'s sound and show who reacted. Just for this device.', onchange: function (e) {
    if (APP) { try { APP.setReactNotify(e.target.checked); } catch (er) {} } else { dev.reactNotify = e.target.checked; saveDev(); }
  } });
  p.appendChild(h('label', { class: 'check', title: rn.title }, [rn, h('div', {}, [h('div', {}, ['🔔 Tell me when someone reacts to my messages ', helpLink('sounds')]),
    h('div', { class: 'note', text: APP ? 'A notification with the chat\'s sound, even when N-Messages is closed. Just for this phone.' : 'The chat\'s sound and a short note, while Nomad Messages is open in a tab. Just for this device.' })])]));
  chk('enterSend', 'Enter sends the message', 'Shift+Enter adds a new line. When this is off, Enter adds a new line and Ctrl/Cmd+Enter sends.');
  chk('emoticons', 'Emoji shortcuts', 'Type :smile to pick an emoji, and :) :( <3 turn into 🙂 🙁 ❤️ when you send.');
  var ts = h('div', { class: 'swatches' });
  [['s', 'Small'], ['m', 'Normal'], ['l', 'Large']].forEach(function (o) {
    ts.appendChild(h('button', { class: 'btn' + (dev.textSize === o[0] ? ' primary' : ''), style: 'width:auto;height:auto;border-radius:8px', text: o[1], onclick: function () { dev.textSize = o[0]; saveDev(); document.body.className = 'ts-' + dev.textSize; $$('button', ts).forEach(function (b) { b.classList.remove('primary'); }); this.classList.add('primary'); } }));
  });
  p.appendChild(h('div', { class: 'field' }, [h('label', { text: 'Text size' }), ts]));
  p.appendChild(h('p', { class: 'note', text: dev.muted.length ? dev.muted.length + ' conversation(s) muted on this device. Unmute from each conversation\'s ⓘ panel.' : 'No conversations muted on this device.' }));
  if (APP) appDeviceSettings(p);
  else if (S.android && S.android.apk) {
    var gp = h('div', { class: 'field', style: 'margin-top:14px' }, [h('label', {}, ['📱 Get the Android app ', helpLink('android')]),
      h('div', { style: 'display:flex;gap:8px;align-items:center;flex-wrap:wrap' }, [h('span', { text: 'N-Messages ' + apkText(S.android.apk) }), getAppButton('⬇ Download'), h('button', { class: 'btn small', text: '📝 Change log', onclick: changelogBox })])]);
    if (isComputer()) gp.appendChild(qrBox(downloadUrl()));
    if (load('nm_apk_never', false) || load('nm_apk_later', 0) > Date.now()) gp.appendChild(h('button', { class: 'btn small', style: 'margin-top:6px', text: 'Show the Get N-Messages box again', onclick: function () { store('nm_apk_never', false); store('nm_apk_later', 0); toast('It will show again on Android browsers.'); } }));
    p.appendChild(gp);
  }
}
function setProfile(p, redraw) {
  var m = me();
  setTimeout(function () { mySoundsSection(p, redraw); if (radioOn()) myRadioSection(p, redraw); }, 0);
  var nm = h('input', { type: 'text', value: m.name, maxlength: 40 });
  var sw = h('div', { class: 'swatches' });
  COLORS.forEach(function (c) { sw.appendChild(h('button', { style: 'background:' + c, class: c === m.color ? 'on' : '', onclick: function () { api('me', { color: c }).then(function () { return refresh(); }).then(redraw).catch(fail); } })); });
  p.appendChild(h('div', { style: 'display:flex;gap:14px;align-items:center;margin-bottom:14px' }, [avatarFor(m, 'lg'), h('div', {}, [
    h('button', { class: 'btn small', text: '🖼 Change picture', onclick: function () { pickAvatar(redraw); } }), ' ',
    m.avatar ? h('button', { class: 'btn small', text: 'Remove picture', onclick: function () { api('me', { remove_avatar: true }).then(function () { return refresh(); }).then(redraw).catch(fail); } }) : null])]));
  p.appendChild(h('div', { class: 'field' }, [h('label', { text: 'Name' }), h('div', { style: 'display:flex;gap:6px' }, [nm, h('button', { class: 'btn', text: 'Save', onclick: function () { api('me', { name: nm.value }).then(function () { toast('Name saved.'); return refresh(); }).catch(fail); } })])]));
  p.appendChild(h('div', { class: 'field' }, [h('label', { text: 'Color' }), sw]));
  p.appendChild(h('h4', { text: '🔑 PIN' }));
  var off = S.settings.pins_off_all;
  var adminKeeps = off && m.role === 'admin' && S.settings.keep_admin_pin;
  if (off && !adminKeeps) {
    p.appendChild(h('label', { class: 'check disabled' }, [h('input', { type: 'checkbox', checked: true, disabled: true }), h('div', {}, [h('div', { text: 'No PIN for me' }), h('div', { class: 'note', text: 'PINs are off for everyone (set by an Admin).' })])]));
  } else if (adminKeeps) {
    p.appendChild(h('p', { class: 'note', text: 'PINs are off for everyone, but "Keep the Admin PIN on" is ticked, so you still sign in with your PIN.' }));
  } else {
    p.appendChild(h('label', { class: 'check' }, [h('input', { type: 'checkbox', checked: m.no_pin, onchange: function (e) {
      var want = e.target.checked; e.target.checked = !want;
      if (want) {
        var go = function (pin) { return api('me/nopin', { value: true, current: pin }).then(function () { toast('No PIN for you from now on.'); return refresh(); }).then(redraw); };
        (m.has_pin ? pinPrompt('No PIN for me', 'Type your current PIN to turn it off. Anyone using this server could then sign in as you.', 'Turn off my PIN') : Promise.resolve(''))
          .then(function (pin) { if (pin !== null) return go(pin); }).catch(fail);
      } else {
        newPinPrompt('Use a PIN again', 'Choose a new PIN of 4 to 8 digits.').then(function (np) { if (np) return api('me/nopin', { value: false, 'new': np }).then(function () { toast('PIN saved.'); return refresh(); }).then(redraw); }).catch(fail);
      }
    } }), h('div', {}, [h('div', { text: 'No PIN for me' }), h('div', { class: 'note', text: 'Tapping your name signs you straight in.' })])]));
  }
  p.appendChild(h('button', { class: 'btn', text: m.has_pin ? 'Change my PIN' : 'Set a PIN', onclick: function () {
    (m.has_pin ? pinPrompt('Change PIN', 'Type your current PIN.', 'Next') : Promise.resolve('')).then(function (cur) {
      if (cur === null) return;
      return newPinPrompt('Change PIN', 'Choose your new PIN of 4 to 8 digits.').then(function (np) { if (np) return api('me/pin', { current: cur, 'new': np }).then(function () { toast('PIN changed.'); return refresh(); }).then(redraw); });
    }).catch(fail);
  } }));
}
function pickAvatar(redraw) {
  var f = h('input', { type: 'file', accept: 'image/*' });
  f.onchange = function () {
    var file = f.files[0]; if (!file) return;
    var img = new Image();
    img.onload = function () {
      var s = Math.min(img.naturalWidth, img.naturalHeight), cv = document.createElement('canvas'); cv.width = cv.height = 256;
      cv.getContext('2d').drawImage(img, (img.naturalWidth - s) / 2, (img.naturalHeight - s) / 2, s, s, 0, 0, 256, 256);
      api('me', { avatar: cv.toDataURL('image/jpeg', .85) }).then(function () { return refresh(); }).then(redraw).catch(fail);
    };
    img.onerror = function () { toast("Couldn't open that picture.", true); };
    img.src = URL.createObjectURL(file);
  };
  f.click();
}
function setPeople(p, redraw) {
  var off = S.settings.pins_off_all, A = S.admin;
  var en = h('input', { type: 'checkbox', checked: A.unused_enabled });
  var days = h('input', { type: 'number', min: 30, max: 3650, value: A.unused_days, style: 'width:80px;padding:4px 6px;border:1px solid var(--line);border-radius:6px' });
  p.appendChild(h('div', { class: 'isec', style: 'border:1px solid var(--line);border-radius:10px;margin-bottom:14px;background:#fbfaf5' }, [
    h('h4', { style: 'margin:0 0 6px' }, [h('span', { text: 'Unused people' }), helpLink('adminpeople')]),
    h('label', { class: 'check' }, [en, h('div', {}, [h('span', { text: "Delete people who haven't used Nomad Messages in " }), days, h('span', { text: ' days' }),
      h('div', { class: 'note', text: 'Checked every night after the backup. Admins are never deleted this way. Their messages stay for everyone else (shown as "former member"). Opening the app, sending, reacting or reading counts as using it; a phone syncing in the background does not.' })])]),
    h('button', { class: 'btn small', text: 'Save', onclick: function () {
      var d = +days.value;
      if (!(d >= 30 && d <= 3650)) return toast('Pick a number of days from 30 to 3650.', true);
      (en.checked ? api('admin/unused?days=' + d) : Promise.resolve({ names: [] })).then(function (r) {
        if (!r.names.length) return true;
        return confirmBox('Save?', 'Saving <b>' + d + ' days</b> will delete <b>' + r.names.length + (r.names.length === 1 ? ' person' : ' people') + '</b> tonight: ' + esc(r.names.join(', ')) + '. Their messages stay for everyone else.', 'Save', 'danger');
      }).then(function (ok) { if (ok) return api('admin/settings', { unused_enabled: en.checked, unused_days: d }).then(function () { toast('Saved.'); return refresh(); }).then(redraw); }).catch(fail);
    } })]));
  kidSettings(p, redraw);
  p.appendChild(h('div', { style: 'display:flex;align-items:center;margin-bottom:8px' }, [h('div', { class: 'note', style: 'flex:1', text: off ? 'PINs are off for everyone (see 🔑 Sign-in), so the No PIN boxes are greyed out.' : 'Tick "No PIN" for anyone who should sign in just by tapping their name.' }),
    h('button', { class: 'btn primary', text: '+ Add person', onclick: function () { editPerson(null, redraw); } })]));
  var t = h('table', { class: 'list' }, [h('tr', {}, [h('th', { text: '' }), h('th', { text: 'Name' }), h('th', { text: 'Role' }), h('th', { text: 'Last used' }), h('th', { text: 'PIN' }), h('th', { text: 'No PIN', title: 'Tick for anyone who should sign in just by tapping their name' }), h('th', {}, [h('span', { text: 'Simple view', title: SIMPLE_TIP }), helpLink('simple')]), h('th', { text: '' })])]);
  var radioOnly = people().filter(function (x) { return !x.deleted && x.radio; }).length;
  if (radioOnly) p.appendChild(h('p', { class: 'note', text: radioOnly + ' radio-only ' + (radioOnly === 1 ? 'person' : 'people') + ' (📡) heard over a radio ' + (radioOnly === 1 ? 'is' : 'are') + ' listed in ⚙ › 📡 Radios › 📻 Radios.' }));
  people().filter(function (x) { return !x.deleted && !x.radio; }).forEach(function (x) {
    var pinTxt = x.pin_required ? (x.has_pin ? '🔒 Needed' : 'Will create at sign-in') : 'Not needed';
    var lu = (S.last_used || {})[x.id], luCell = h('td', { class: 'note', text: lastUsedText(lu) });
    if (lu && A.unused_enabled && x.role !== 'admin') {
      var left = Math.ceil(A.unused_days - (Date.now() / 1000 - lu) / 86400);
      if (left <= 30) luCell.appendChild(h('div', { style: 'color:#a86b00;font-weight:600', text: left <= 0 ? 'Will be deleted tonight' : 'Will be deleted in ' + left + ' day' + (left === 1 ? '' : 's') }));
    }
    t.appendChild(h('tr', {}, [h('td', {}, [avatarFor(x, 'sm')]), h('td', { text: x.name + (x.id === me().id ? ' (you)' : '') }), h('td', { text: x.role === 'admin' ? '⭐ Admin' : 'Member' }), luCell, h('td', { class: 'note', text: pinTxt }),
      h('td', {}, [h('input', { type: 'checkbox', checked: x.no_pin || off, disabled: off, title: off ? 'PINs are off for everyone' : 'No PIN for this person', onchange: function (e) {
        api('admin/person', { id: x.id, name: x.name, no_pin: e.target.checked }).then(function () { return refresh(); }).then(redraw).catch(fail);
      } })]),
      h('td', {}, [x.role === 'admin' ? h('span', { class: 'note', text: '—', title: "Admins can't be in Simple view" }) : h('input', { type: 'checkbox', checked: x.simple, title: SIMPLE_TIP, onchange: function (e) {
        api('admin/person', { id: x.id, name: x.name, simple: e.target.checked }).then(function () { toast(x.name + (e.target.checked ? ' is in Simple view now.' : ' is out of Simple view.')); return refresh(); }).then(redraw).catch(fail);
      } })]),
      h('td', { style: 'white-space:nowrap' }, [h('button', { class: 'btn small', text: 'Edit', title: 'Change ' + x.name + "'s name, color, Admin or Simple view", onclick: function () { editPerson(x, redraw); } }), ' ',
        h('button', { class: 'btn small', text: 'Reset PIN', title: 'Give ' + x.name + ' a temporary PIN (they choose their own at the next sign-in)', onclick: function () {
          newPinPrompt('Reset PIN for ' + x.name, 'Type a temporary PIN for <b>' + esc(x.name) + '</b>. Tell them the PIN; they will choose their own the next time they sign in.').then(function (np) {
            if (np) api('admin/person', { id: x.id, name: x.name, pin: np }).then(function () { toast('Temporary PIN set for ' + x.name + '.'); return refresh(); }).then(redraw).catch(fail);
          });
        } }), ' ',
        x.id !== me().id ? h('button', { class: 'btn small', text: 'Delete', title: 'Delete ' + x.name + ' (asks whether to keep their messages)', onclick: function () { deletePerson(x, redraw); } }) : null])]));
  });
  p.appendChild(t);
  devicesSection(p, redraw);
}
var SIMPLE_TIP = "Simple view (for children): no Switch person or Sign out, so they stay on their own devices; they can't delete their messages; they can edit a message only for the minutes set below, and send a limited number of emojis (reactions count too). It applies on every device they use.";
function numBox(v, min, max, w) { return h('input', { type: 'number', min: min, max: max, value: v, style: 'width:' + (w || 70) + 'px;padding:4px 6px;border:1px solid var(--line);border-radius:6px' }); }
// ⚙ › People › Simple view settings (for everyone in Simple view)
function kidSettings(p, redraw) {
  var A = S.admin;
  var em = numBox(A.kid_edit_min, 0, 10080, 80), on = h('input', { type: 'checkbox', checked: A.kid_emoji_on, title: 'Untick for no emoji limit' });
  var mx = numBox(A.kid_emoji_max, 0, 1000), mn = numBox(A.kid_emoji_min, 1, 1440);
  em.title = 'Minutes after sending that a child can still edit a message. 0 = children can\'t edit.';
  mx.title = 'How many emojis (and reactions) a child can send. 0 = none.'; mn.title = 'Over how many minutes. The count frees up as older emojis pass this time.';
  p.appendChild(h('div', { class: 'isec', style: 'border:1px solid var(--line);border-radius:10px;margin-bottom:14px;background:#fbfaf5' }, [
    h('h4', { style: 'margin:0 0 6px' }, [h('span', { text: 'Simple view (for children) ', title: SIMPLE_TIP }), helpLink('simple')]),
    h('div', { class: 'note', style: 'margin-bottom:8px', text: 'Tick Simple view beside a person below. They have no Switch person or Sign out, and can\'t delete their messages. These limits are for everyone in Simple view:' }),
    h('div', { style: 'margin:6px 0' }, [h('span', { text: 'Children can edit a message for ' }), em, h('span', { text: ' minutes after sending it ' }), h('span', { class: 'note', text: '(0 = no editing)' })]),
    h('label', { class: 'check' }, [on, h('div', {}, [h('span', { text: 'Children can send up to ' }), mx, h('span', { text: ' emojis every ' }), mn, h('span', { text: ' minutes' }),
      h('div', { class: 'note', text: 'Reactions count too. When the limit is reached, the emoji picker and reactions are greyed out, and extra emojis typed on the keyboard are taken out of the message (the rest is sent).' })])]),
    h('button', { class: 'btn small', text: 'Save', title: 'Save the Simple view limits', onclick: function () {
      var e = +em.value, x = +mx.value, n = +mn.value;
      if (!(em.value !== '' && e >= 0 && e <= 10080 && e === Math.floor(e))) return toast('Type a number of minutes from 0 to 10080 (one week).', true);
      if (!(mx.value !== '' && x >= 0 && x <= 1000)) return toast('Type a number of emojis from 0 to 1000.', true);
      if (!(n >= 1 && n <= 1440)) return toast('Type a number of minutes from 1 to 1440 (one day).', true);
      api('admin/settings', { kid_edit_min: e, kid_emoji_on: on.checked, kid_emoji_max: x, kid_emoji_min: n }).then(function () { toast('Saved.'); return refresh(); }).then(redraw).catch(fail);
    } })]));
}
// ⚙ › People › 📱 Devices: which person uses each device
function devicesSection(p, redraw) {
  var box = h('div', { class: 'isec', style: 'border:1px solid var(--line);border-radius:10px;margin-top:14px;background:#fbfaf5' }, [
    h('h4', { style: 'margin:0 0 6px' }, [h('span', { text: '📱 Devices ' }), helpLink('devices')]),
    h('div', { class: 'note', text: 'Every browser and phone that has signed in, and whose it is. A child\'s device (Simple view) stays theirs; change it here. Devices not seen for 90 days are removed by themselves.' })]);
  var tb = h('div', { class: 'note', text: 'Loading…' });
  box.appendChild(tb); p.appendChild(box);
  api('admin/devices').then(function (r) {
    tb.innerHTML = '';
    if (!r.devices.length) { tb.textContent = 'No devices yet.'; return; }
    var t = h('table', { class: 'list' }, [h('tr', {}, [h('th', { text: 'Device' }), h('th', { text: 'Last seen' }), h('th', { text: 'Whose device' }), h('th', { text: '' })])]);
    r.devices.forEach(function (d) {
      var sel = h('select', { title: 'Who uses this device. "Ask on the device" shows "Who\'s using this device?" there.' }, [h('option', { value: '', text: '— ask on the device —' })].concat(people().filter(function (x) { return !x.deleted; }).map(function (x) {
        return h('option', { value: x.id, text: x.name + (x.simple ? ' (Simple view)' : ''), selected: d.pid === x.id });
      })));
      sel.onchange = function () {
        var nm = sel.value ? P(sel.value).name : 'ask on the device';
        confirmBox('Change this device?', '<b>' + esc(d.name) + '</b> will be <b>' + esc(nm) + (sel.value ? "'s" : '') + '</b>' + (sel.value ? ' device' : '') + '. Whoever is signed in there now is signed out.', 'Change').then(function (ok) {
          if (!ok) { sel.value = d.pid || ''; return; }
          api('admin/device', { id: d.id, pid: sel.value }).then(function () { toast('Saved.'); redraw(); }).catch(fail);
        });
      };
      var isMe = d.id === devId();
      t.appendChild(h('tr', {}, [h('td', {}, [h('div', { text: (d.kind === 'app' ? '📱 ' : '💻 ') + d.name + (isMe ? ' (this one)' : '') }), h('div', { class: 'note', text: d.signed_in ? 'Signed in' : 'Signed out' })]),
        h('td', { class: 'note', text: d.last_seen ? shortWhen(d.last_seen) : '—', title: d.last_seen ? fullWhen(d.last_seen) : '' }), h('td', {}, [sel]),
        h('td', {}, [isMe ? null : h('button', { class: 'btn small', text: 'Remove', title: 'Forget this device (signs it out). It shows "Who\'s using this device?" next time.', onclick: function () {
          confirmBox('Remove device?', 'Remove <b>' + esc(d.name) + '</b>? It is signed out, and shows "Who\'s using this device?" the next time it opens Nomad Messages.', 'Remove', 'danger').then(function (ok) {
            if (ok) api('admin/device', { id: d.id, remove: true }).then(function () { toast('Removed.'); redraw(); }).catch(fail);
          });
        } })])]));
    });
    tb.appendChild(t);
  }).catch(function (e) { tb.textContent = e.message; });
}
function lastUsedText(ts) {
  if (!ts) return 'Never';
  var d = Math.floor((Date.now() / 1000 - ts) / 86400);
  if (dayKey(ts) === dayKey(Date.now() / 1000)) return 'Today';
  if (d <= 1) return 'Yesterday';
  if (d < 30) return d + ' days ago';
  return new Date(ts * 1000).toLocaleDateString([], { month: 'short', day: 'numeric', year: 'numeric' });
}
function unusedWarnings() {
  var today = new Date().toDateString();
  (S.unused_warn || []).forEach(function (w) {
    var key = 'nm_warned_' + w.id;
    if (load(key, '') === today) return;
    store(key, today);
    var when = w.days_left <= 0 ? 'tonight' : 'in ' + w.days_left + ' day' + (w.days_left === 1 ? '' : 's');
    modal('Unused person', '<p><b>' + esc(w.name) + '</b> will be deleted ' + when + ' for not using Nomad Messages. Their messages stay for everyone else.</p><p class="note">Keep ' + esc(w.name) + ' resets their "Last used" date to today.</p>',
      [{ text: 'OK' }, { text: 'Keep ' + w.name, cls: 'primary', click: function (close) { api('admin/person/keep', { id: w.id }).then(function () { toast(w.name + ' will be kept.'); close(); }).catch(fail); return false; } }], { noFocus: true });
  });
}
function setAndroid(p, redraw) {
  var nm = h('input', { type: 'text', maxlength: 60, value: S.server_name || '', placeholder: 'Nomad Messages' });
  p.appendChild(h('div', { class: 'field' }, [h('label', { text: 'Server name (shown in N-Messages when a phone keeps several servers)' }), h('div', { style: 'display:flex;gap:6px' }, [nm,
    h('button', { class: 'btn', text: 'Save', onclick: function () { api('admin/settings', { server_name: nm.value }).then(function () { toast('Saved.'); return refresh(); }).catch(fail); } })])]));
  p.appendChild(h('label', { class: 'check' }, [h('input', { type: 'checkbox', checked: S.android.popup, onchange: function (e) { api('admin/settings', { android_popup: e.target.checked }).then(function () { toast('Saved.'); return refresh(); }).catch(fail); } }),
    h('div', {}, [h('div', { text: 'Offer N-Messages to Android browsers' }), h('div', { class: 'note', text: 'Android phones and tablets that open Nomad Messages in a browser see a "Get N-Messages" box (Not now asks again the next day; Never ask again stops it on that browser).' })])]));
  var a = S.android.apk;
  p.appendChild(h('div', { class: 'warnbox', html: 'N-Messages on nomad1: <b>' + esc(apkText(a)) + '</b>' }));
  p.appendChild(h('p', {}, [h('button', { class: 'btn', text: '📝 Change log', onclick: changelogBox })]));
  var url = (BASE || location.origin) + '/android';
  p.appendChild(h('p', {}, [APP ? h('button', { class: 'btn', text: 'Open the download page', onclick: function () { APP.openUrl(url); } }) : h('a', { href: '/android', target: '_blank', text: 'Open the download page (' + url + ')' })]));
}
function androidPopup() {
  if (!/Android/i.test(navigator.userAgent) || !S.android || !S.android.popup || !S.android.apk) return;
  if (load('nm_apk_never', false) || load('nm_apk_later', 0) > Date.now()) return;
  var pb = h('div', {}, [h('p', { html: 'There\'s an Android app for Nomad Messages: <b>N-Messages</b>. It shows notifications when the app is closed, and keeps your messages on the phone so you can read them away from home.' }),
    h('p', { class: 'note', text: 'N-Messages ' + apkText(S.android.apk) }), h('p', {}, [h('button', { class: 'btn small', text: "📝 What's new", onclick: changelogBox })])]);
  modal('Get N-Messages', pb,
    [{ text: 'Never ask again', click: function (c) { store('nm_apk_never', true); c(); } },
     { text: 'Not now', click: function (c) { store('nm_apk_later', Date.now() + 86400000); c(); } },
     { text: '⬇ Download and install', cls: 'primary', click: function (c) { c(); location.href = '/android'; } }],
    { noFocus: true, onClose: function () { if (!load('nm_apk_never', false)) store('nm_apk_later', Math.max(load('nm_apk_later', 0), Date.now() + 86400000)); } });
}
function editPerson(x, redraw) {
  var color = x ? x.color : COLORS[people().length % COLORS.length];
  var nm = h('input', { type: 'text', maxlength: 40, value: x ? x.name : '' });
  var sw = h('div', { class: 'swatches' });
  COLORS.forEach(function (c) { var b = h('button', { style: 'background:' + c, class: c === color ? 'on' : '', onclick: function () { color = c; $$('button', sw).forEach(function (q) { q.classList.remove('on'); }); b.classList.add('on'); } }); sw.appendChild(b); });
  var adm = h('input', { type: 'checkbox', checked: x && x.role === 'admin' });
  var nop = h('input', { type: 'checkbox', checked: x && x.no_pin });
  var smp = h('input', { type: 'checkbox', checked: x && x.simple, title: SIMPLE_TIP });
  var pin = h('input', { type: 'password', inputmode: 'numeric', maxlength: 8, placeholder: x ? 'Leave empty to keep their PIN' : 'Optional' });
  var err = h('div', { class: 'err' });
  var body = h('div', {}, [h('div', { class: 'field' }, [h('label', { text: 'Name' }), nm]), h('div', { class: 'field' }, [h('label', { text: 'Color' }), sw]),
    h('label', { class: 'check' }, [adm, h('div', {}, [h('div', { text: '⭐ Admin' }), h('div', { class: 'note', text: 'Admins manage people, PINs and backups' + (adminReadsAll() ? ', and can read all conversations.' : '. They can only read the chats they are in (⚙ › 🔑 Sign-in).') })])]),
    h('label', { class: 'check' }, [nop, h('div', {}, [h('div', { text: 'No PIN for this person' }), h('div', { class: 'note', text: 'Tapping their name signs them straight in.' })])]),
    h('label', { class: 'check', title: SIMPLE_TIP }, [smp, h('div', {}, [h('div', {}, ['Simple view (for children) ', helpLink('simple')]), h('div', { class: 'note', text: "No Switch person or Sign out, can't delete messages, limited editing time and emojis. Not for Admins." })])]),
    x ? null : h('div', { class: 'field' }, [h('label', { text: 'Starting PIN (optional)' }), pin, h('div', { class: 'note', text: 'Leave empty and they choose their own PIN the first time they sign in. If you give one, they must change it at first sign-in.' })]), err]);
  modal(x ? 'Edit ' + x.name : 'Add person', body, [{ text: 'Cancel' }, { text: 'Save', cls: 'primary', click: function (close) {
    var b = { id: x ? x.id : null, name: nm.value.trim(), color: color, role: adm.checked ? 'admin' : 'member', no_pin: nop.checked, simple: smp.checked && !adm.checked };
    if (!x && pin.value) { if (!/^\d{4,8}$/.test(pin.value)) { err.textContent = 'The PIN must be 4 to 8 digits.'; return false; } b.pin = pin.value; }
    api('admin/person', b).then(function () { close(); toast('Saved.'); return refresh(); }).then(redraw).catch(function (e) { err.textContent = e.message; });
    return false;
  } }]);
}
function deletePerson(x, redraw) {
  var keep = h('input', { type: 'radio', name: 'keep', checked: true }), del = h('input', { type: 'radio', name: 'keep' });
  var body = h('div', {}, [h('p', { html: 'Delete <b>' + esc(x.name) + '</b>? They will no longer be able to sign in.' }),
    h('label', { class: 'check' }, [keep, h('div', {}, [h('div', { text: 'Keep their old messages' }), h('div', { class: 'note', text: 'Shown as "' + x.name + ' (former member)".' })])]),
    h('label', { class: 'check' }, [del, h('div', {}, [h('div', { text: 'Delete their messages and pictures too' }), h('div', { class: 'note', text: 'Also deletes their direct message conversations.' })])]),
    h('p', { class: 'note', text: 'Only a restore from backup can undo this.' })]);
  modal('Delete person', body, [{ text: 'Cancel' }, { text: 'Delete', cls: 'danger', click: function (close) {
    api('admin/person/delete', { id: x.id, keep_messages: keep.checked }).then(function () { close(); toast(x.name + ' deleted.'); return refresh(); }).then(redraw).catch(fail); return false;
  } }]);
}
function setSignin(p, redraw) {
  var s = S.admin;
  var off = h('input', { type: 'checkbox', checked: s.pins_off_all });
  p.appendChild(h('label', { class: 'check' }, [off, h('div', {}, [h('div', {}, [h('b', { text: 'Turn off PINs for everyone ' }), helpLink('pins')]), h('div', { class: 'note', text: 'Nobody is asked for a PIN, whatever their own "No PIN" box says. Turning it back off brings back each person\'s own setting.' })])]));
  off.onchange = function () {
    var want = off.checked; off.checked = !want;
    if (want) {
      confirmBox('Turn off PINs for everyone?', '<div class="warnbox">Members will not be asked for a PIN. Anyone using a device on your network can sign in as any Member and read their messages.</div><p>"Keep the Admin PIN on" will be ticked, so Admins still need their PIN. You can change that next.</p>', 'Turn off PINs').then(function (ok) {
        if (!ok) return;
        return askAdminPin('Type your Admin PIN to turn off PINs for everyone.').then(function (pin) {
          if (pin === null) return;
          return api('admin/settings', { pins_off_all: true, admin_pin: pin, tz: tz() }).then(function () { toast('PINs are off for everyone.'); return refresh(); }).then(redraw);
        });
      }).catch(fail);
    } else {
      api('admin/settings', { pins_off_all: false }).then(function () { toast("PINs are back on. Each person's own setting applies."); return refresh(); }).then(redraw).catch(fail);
    }
  };
  if (s.pins_off_all) {
    var keep = h('input', { type: 'checkbox', checked: s.keep_admin_pin });
    p.appendChild(h('label', { class: 'check', style: 'margin-left:28px' }, [keep, h('div', {}, [h('div', { html: '<b>Keep the Admin PIN on</b>' }), h('div', { class: 'note', text: 'Admins still type their PIN, which protects Admin accounts' + (adminReadsAll() ? ' (they can read every conversation)' : '') + '. Untick only if you want no PINs at all.' })])]));
    keep.onchange = function () {
      var want = keep.checked; keep.checked = !want;
      if (!want) {
        confirmBox('Turn off the Admin PIN too?', '<div class="warnbox">Anyone on your network will be able to sign in as an Admin and read every conversation.</div>', 'Turn off Admin PIN', 'danger').then(function (ok) {
          if (!ok) return;
          return askAdminPin('Type your Admin PIN to confirm.').then(function (pin) {
            if (pin === null) return;
            return api('admin/settings', { keep_admin_pin: false, admin_pin: pin }).then(function () { toast('Admins sign in without a PIN now.'); return refresh(); }).then(redraw);
          });
        }).catch(fail);
      } else {
        api('admin/settings', { keep_admin_pin: true }).then(function () { toast('The Admin PIN is on again.'); return refresh(); }).then(redraw).catch(fail);
      }
    };
  }
  // 1.1.1: Admins can read all conversations
  var ra = h('input', { type: 'checkbox', checked: adminReadsAll(s) });
  p.appendChild(h('label', { class: 'check', style: 'margin-top:14px' }, [ra, h('div', {}, [h('div', {}, [h('b', { text: 'Admins can read all conversations ' }), helpLink('adminread')]),
    h('div', { class: 'note', text: adminReadsAll(s) ? 'On: Admins can open every chat, including direct messages and groups they aren\'t in.' : "Off: Admins only see the chats they are in. Other direct messages and groups don't show at all for Admins." }),
    h('div', { class: 'note', text: 'This is a rule in the app, not encryption: messages are still saved on nomad1 and in backup files. Everyone sees this setting on the sign-in screen and in ℹ️ About. Changing it asks for your Admin PIN.' })])]));
  ra.onchange = function () {
    var want = ra.checked; ra.checked = !want;
    var title = want ? 'Let Admins read all conversations?' : "Stop Admins reading chats they aren't in?";
    var html = want ? '<div class="warnbox">Every Admin will be able to open every chat again, including direct messages and groups they aren\'t in, and their old messages.</div><p>The sign-in screen and ℹ️ About will say so.</p>'
      : "<p>Direct messages and groups an Admin isn't in will disappear from every Admin's list and search. Admins can't open, export or delete them.</p><div class=\"warnbox\">It's not encryption. The messages are still saved on nomad1 and in backup files, so anyone who can sign in to nomad1 itself, or has a backup file, can still read them.</div><p>You can turn it back on at any time. Nothing is deleted.</p>";
    confirmBox(title, html, want ? 'Turn on' : 'Turn off').then(function (ok) {
      if (!ok) return;
      return askAdminPin('Type your Admin PIN to change who can read conversations.').then(function (pin) {
        if (pin === null) return;
        return api('admin/settings', { admin_read_all: want, admin_pin: pin }).then(function () {
          toast(want ? 'Admins can read all conversations again.' : "Admins now see only the chats they are in.");
          return refresh();
        }).then(redraw);
      });
    }).catch(fail);
  };
  var so = h('select', {}, [[0, 'Never'], [15, 'After 15 minutes'], [60, 'After 1 hour'], [240, 'After 4 hours']].map(function (o) { return h('option', { value: o[0], text: o[1], selected: s.auto_signout === o[0] }); }));
  so.onchange = function () { api('admin/settings', { auto_signout: +so.value }).then(function () { toast('Saved.'); return refresh(); }).catch(fail); };
  so.title = 'Signs a device out after this long with no activity. Children in Simple view are never signed out this way.';
  p.appendChild(h('div', { class: 'field', style: 'margin-top:18px' }, [h('label', { text: 'Auto sign-out after no activity (every device)' }), so,
    h('div', { class: 'note', text: 'Children in Simple view are never signed out this way, so they stay on their own device.' })]));
  var nd = h('input', { type: 'checkbox', checked: s.new_device_pin, title: "When ticked, a new browser, a private tab or a new phone needs an Admin's PIN before anyone is chosen" });
  nd.onchange = function () { api('admin/settings', { new_device_pin: nd.checked }).then(function () { toast('Saved.'); return refresh(); }).catch(fail); };
  p.appendChild(h('label', { class: 'check', style: 'margin-top:14px' }, [nd, h('div', {}, [h('div', {}, [h('b', { text: "Ask for an Admin's PIN to choose any person on a new device or browser " }), helpLink('devices')]),
    h('div', { class: 'note', text: "A new browser (or a private tab), or a phone nomad1 hasn't seen, needs an Admin's PIN before anyone signs in. Devices already used keep working. Off to start." })])]));
}
function askAdminPin(text) {
  if (!me().has_pin) return Promise.resolve('');
  return pinPrompt('Admin PIN', text, 'Confirm');
}
function setCleanup(p) {
  var opts = [[0, 'Never (keep forever)'], [30, '30 days'], [90, '90 days'], [182, '6 months'], [365, '1 year'], [730, '2 years']];
  var info = h('div', { class: 'note', text: 'Checking space…' });
  var ms = h('select', {}), ps = h('select', {});
  var kp = h('input', { type: 'checkbox' });
  p.appendChild(h('p', {}, ['Old messages and pictures can be deleted automatically, for everyone, to save space. This runs every night on nomad1, right after the nightly backup. ', helpLink('cleanup')]));
  p.appendChild(h('div', { class: 'field' }, [h('label', { text: 'Delete messages older than' }), ms]));
  p.appendChild(h('div', { class: 'field' }, [h('label', { text: 'Delete pictures older than (the text stays; a small "Picture removed" note is left)' }), ps]));
  p.appendChild(h('label', { class: 'check' }, [kp, h('div', { text: 'Keep pinned conversations (anyone\'s 📌 pins)' })]));
  p.appendChild(info);
  var save = h('button', { class: 'btn primary', text: 'Save…', style: 'margin-top:12px' });
  p.appendChild(save);
  api('admin/cleanup?msgs=0&pics=0').then(function (r) {
    opts.forEach(function (o) { ms.appendChild(h('option', { value: o[0], text: o[1], selected: r.settings.cleanup_msgs_days === o[0] })); ps.appendChild(h('option', { value: o[0], text: o[1], selected: r.settings.cleanup_pics_days === o[0] })); });
    kp.checked = r.settings.cleanup_keep_pinned;
    info.textContent = 'Space used now: Messages ' + fmtSize(r.msg_bytes) + ' · Pictures ' + fmtSize(r.pic_bytes);
  }).catch(fail);
  save.onclick = function () {
    var md = +ms.value, pd = +ps.value;
    api('admin/cleanup?msgs=' + md + '&pics=' + pd + '&keep_pinned=' + (kp.checked ? 1 : 0)).then(function (r) {
      var what = md || pd ? (r.messages || r.pictures ? 'This will delete <b>' + r.messages + ' message' + (r.messages === 1 ? '' : 's') + '</b> and <b>' + r.pictures + ' picture' + (r.pictures === 1 ? '' : 's') + '</b> that are old enough right now, for everyone.' : 'Nothing is old enough to delete right now.') + ' After that it runs every night.' : 'Messages and pictures will be kept forever.';
      return confirmBox('Message cleanup', '<p>' + what + '</p><p class="note">A backup is made first.</p>', 'Save & clean up', (r.messages || r.pictures) ? 'danger' : 'primary').then(function (ok) {
        if (!ok) return;
        return api('admin/cleanup', { msgs: md, pics: pd, keep_pinned: kp.checked }).then(function (x) { toast('Saved. ' + (x.messages || x.pictures ? 'Deleted ' + x.messages + ' messages and ' + x.pictures + ' pictures.' : '')); });
      });
    }).catch(fail);
  };
}
function setBackups(p, redraw) {
  var keep = h('input', { type: 'number', min: 1, max: 50, value: S.admin.backups_keep, style: 'width:90px' });
  p.appendChild(h('div', { class: 'field' }, [h('label', { text: 'Backups to keep on nomad1 (the oldest is deleted first)' }), h('div', { style: 'display:flex;gap:6px' }, [keep, h('button', { class: 'btn', text: 'Save', onclick: function () {
    api('admin/settings', { backups_keep: +keep.value }).then(function () { toast('Saved.'); return refresh(); }).then(redraw).catch(fail);
  } })])]));
  p.appendChild(h('p', { class: 'note' }, ['Automatic backups are made every night (when something changed), before every restore and before a cleanup change. ', helpLink('backups')]));
  p.appendChild(h('div', { style: 'display:flex;gap:8px;flex-wrap:wrap;margin-bottom:12px' }, [
    h('button', { class: 'btn primary', text: '💾 Back Up Now', onclick: function () { backupInfoBox('now', redraw); } }),
    h('button', { class: 'btn', id: 'restorebtn', text: '↺ Restore from Backup…', onclick: function () { restorePicker(); } }),
    h('button', { class: 'btn', text: '📦 Restore Full Backup file…', onclick: restoreFromFile })]));
  var list = h('div', { class: 'note', text: 'Loading…' });
  p.appendChild(list);
  api('admin/backups').then(function (r) {
    list.innerHTML = '';
    list.appendChild(h('div', { class: 'note', style: 'margin-bottom:6px', text: r.backups.length + ' backup(s) on nomad1 · total ' + fmtSize(r.total) }));
    var t = h('table', { class: 'list' }, [h('tr', {}, [h('th', { text: 'Date' }), h('th', { text: 'Reason' }), h('th', { text: 'Contents' }), h('th', { text: 'Size' }), h('th', { text: '' })])]);
    r.backups.forEach(function (b) {
      t.appendChild(h('tr', {}, [h('td', { text: fullWhen(b.created || b.mtime) }), h('td', { text: b.reason_text }), h('td', { text: b.counts ? b.counts.people + ' people, ' + b.counts.conversations + ' conv., ' + b.counts.messages + ' msgs' : '' }), h('td', { text: fmtSize(b.size) }),
        h('td', {}, [h('a', { href: '/api/admin/backup/download?name=' + encodeURIComponent(b.name) + '&t=' + encodeURIComponent(tok), text: 'Download' })])]));
    });
    list.appendChild(t);
  }).catch(fail);
}
function backupInfoBox(kind, redraw) {
  api('admin/backup/info').then(function (r) {
    var c = r.counts;
    var html = '<p><b>What\'s included:</b></p><ul>' +
      '<li>' + r.people + ' people, with colors, Admin setting and PINs (scrambled, never readable), plus PIN settings</li>' +
      '<li>' + c.conversations + ' conversations (Everyone, direct messages and groups) and their members</li>' +
      '<li>' + c.messages + ' messages, with replies, reactions and who has read what</li>' +
      '<li>' + c.pictures + ' pictures, plus profile and group pictures</li>' +
      '<li>Settings: sign-in, auto sign-out, message cleanup, backups to keep</li></ul>' +
      '<p><b>Not included:</b> who is signed in on which device (after a restore everyone signs in again), each device\'s own sound and mute choices, and earlier backups.</p>' +
      '<p><b>Size:</b> about ' + fmtSize(r.size) + '</p>' +
      '<div class="warnbox">Backups contain every message and picture. Keep backup files private.</div>';
    if (kind === 'now') html += '<p><b>Where it goes:</b> saved on nomad1. Keeping ' + r.keep + ' backups' + (r.will_delete ? '; the oldest one (<code>' + esc(r.will_delete) + '</code>) will be deleted to make room.' : '.') + '</p>';
    else html += '<p><b>Where it goes:</b> downloads to this computer as <code>' + esc(r.filename) + '</code>. Copy it off nomad1 now and then (USB stick, another computer).</p>';
    modal(kind === 'now' ? 'Back Up Now' : 'Export Full Backup', html, [{ text: 'Cancel' }, { text: kind === 'now' ? '💾 Back Up Now' : '⬇ Download Backup', cls: 'primary', click: function (close) {
      close();
      if (kind === 'now') api('admin/backup/now', {}).then(function (x) { toast('Backup saved — ' + c.messages + ' messages, ' + fmtSize(x.size) + '.'); if (redraw) redraw(); }).catch(fail);
      else { download('admin/export/full'); toast('Preparing the backup download…'); }
    } }], { noFocus: true });
  }).catch(fail);
}
function restorePicker() {
  api('admin/backups').then(function (r) {
    if (!r.backups.length) return toast('There are no backups on nomad1 yet.', true);
    var chosen = null, body = h('div', {});
    body.appendChild(h('p', { text: 'Pick a backup to restore:' }));
    r.backups.forEach(function (b) {
      var row = h('div', { class: 'pickrow', onclick: function () { chosen = b; $$('.pickrow', body).forEach(function (x) { x.classList.remove('on'); }); row.classList.add('on'); } }, [
        h('div', { style: 'flex:1' }, [h('b', { text: fullWhen(b.created || b.mtime) }), h('div', { class: 'note', text: b.reason_text + (b.counts ? ' · ' + b.counts.people + ' people, ' + b.counts.conversations + ' conversations, ' + b.counts.messages + ' messages' : '') + ' · ' + fmtSize(b.size) })])]);
      body.appendChild(row);
    });
    modal('Restore from Backup', body, [{ text: 'Cancel' }, { text: 'Next…', cls: 'primary', click: function (close) {
      if (!chosen) { toast('Pick a backup first.'); return false; }
      close();
      api('admin/restore/inspect', { name: chosen.name }).then(function (x) { confirmRestore(x, true); }).catch(fail);
      return false;
    } }], { noFocus: true });
  }).catch(fail);
}
function restoreFromFile() {
  var f = h('input', { type: 'file', accept: '.zip,application/zip' });
  f.onchange = function () {
    var file = f.files[0]; if (!file) return;
    toast('Checking the backup file…');
    api('admin/restore/inspect', file).then(function (x) { confirmRestore(x, false); }).catch(fail);
  };
  f.click();
}
function confirmRestore(x, onServer) {
  var c = x.counts;
  var html = '<div class="warnbox">This will <b>REPLACE</b> all people, conversations, messages and pictures <b>for everyone</b> with the backup from <b>' + esc(fullWhen(x.created)) + '</b> (' +
    c.people + ' people, ' + c.conversations + ' conversations, ' + c.messages + ' messages, ' + c.pictures + ' pictures).</div>' +
    '<p>A safety backup of your current data is made first.' + (onServer ? ' The backup you chose is not deleted during cleanup.' : '') + '</p><p>Everyone will need to sign in again afterwards.</p>';
  confirmBox('Restore backup?', html, 'Restore', 'danger').then(function (ok) {
    if (!ok) return;
    api('admin/restore', { token: x.token }).then(function () { toast('Restored. Please sign in again.'); }).catch(fail);
  });
}
function setAbout(p) {
  aboutPane(p);
  p.appendChild(h('p', { html: '<b>Nomad Messages</b> — private messages for your group, running on nomad1. No internet needed. <button class="btn small" id="helpfromabout">❓ Help topics</button>' }));
  setTimeout(function () { var b = $('#helpfromabout'); if (b) b.onclick = function () { openHelp('topics'); }; }, 0);
  p.appendChild(h('p', { html: 'Members see only the conversations they are in. Pictures are shrunk before sending. Emojis are built in and work offline.<br>Sounds play only while Nomad Messages is open in a browser tab.' }));
  p.appendChild(h('p', { class: 'note', text: 'Signed in as ' + me().name + (isAdmin() ? ' (⭐ Admin)' : '') + '.' }));
}

// ---------------------------------------------------------------- ❓ Help, ℹ️ About, change log, getting the app
function isComputer() { return !APP && !/Android|iPhone|iPad|Mobile/i.test(navigator.userAgent); }
function apkText(a) {
  if (!a) return 'Not built yet — see the N-Messages directions';
  return a.version + ' · built ' + new Date(a.built * 1000).toLocaleString([], { month: 'short', day: 'numeric', year: 'numeric', hour: 'numeric', minute: '2-digit' }) + ' · ' + fmtSize(a.size);
}
function downloadUrl() { return (BASE || location.origin) + '/android'; }
function qrBox(url) {
  var box = h('div', { class: 'qrbox' });
  try {
    var q = qrcode(0, 'M'); q.addData(url); q.make();
    box.innerHTML = q.createSvgTag({ cellSize: 4, margin: 2 });
    box.appendChild(h('div', {}, [h('b', { text: "Scan with your phone's camera" }), h('div', { class: 'note', text: 'to get N-Messages (works with no internet; the phone must be on your home Wi-Fi).' }), h('code', { text: url })]));
  } catch (e) { box.appendChild(h('code', { text: url })); }
  return box;
}
function getAppButton(label) {
  return h('button', { class: 'btn primary', text: label || '⬇ Get N-Messages', onclick: function () { if (APP) APP.openUrl(downloadUrl()); else window.open('/android', '_blank'); } });
}
function getAppBox() {
  var a = S.android && S.android.apk, body = h('div', {});
  body.appendChild(h('p', { html: a ? 'N-Messages <b>' + esc(apkText(a)) + '</b>' : esc(apkText(a)) }));
  if (a) {
    body.appendChild(h('p', {}, [getAppButton('⬇ Download N-Messages'), ' ', h('button', { class: 'btn', text: '📝 Change log', onclick: changelogBox })]));
    if (isComputer()) body.appendChild(qrBox(downloadUrl()));
  }
  modal('Get N-Messages for Android', body, null, { noFocus: true });
}
function changelogBox() {
  var body = h('div', {}, [h('p', { class: 'note', text: 'Loading…' })]);
  modal(MAC ? "N-Messages for Mac — What's new" : "N-Messages — What's new", body, null, { noFocus: true });
  var show = function (list, note) {
    body.innerHTML = '';
    if (note) body.appendChild(h('p', { class: 'note', text: note }));
    if (!list || !list.length) { body.appendChild(h('p', { text: 'No change log yet. It appears once N-Messages has been built on nomad1.' })); return; }
    var entry = function (e) { return h('div', { class: 'clentry' }, [h('h3', { text: e.title }), h('ul', { html: e.items.map(function (i) { return '<li>' + i + '</li>'; }).join('') })]); };
    list.slice(0, 3).forEach(function (e) { body.appendChild(entry(e)); });
    if (list.length > 3) {
      var d = h('details', {}, [h('summary', { text: 'Show older versions (' + (list.length - 3) + ')' })]);
      list.slice(3).forEach(function (e) { d.appendChild(entry(e)); });
      body.appendChild(d);
    }
  };
  if (MAC) { fetch('mac-changelog.json').then(function (r) { return r.json(); }).then(function (l) { show(l); }).catch(function () { show([]); }); return; }
  (APP ? net('android') : api('android')).then(function (r) { store('nm_changelog', { list: r.changelog || [], at: Date.now() }); show(r.changelog); })
    .catch(function () { var c = load('nm_changelog', null); show(c && c.list, c ? 'Offline — the change log as last seen ' + shortWhen(c.at / 1000) + '.' : "Offline — the change log needs a connection to nomad1 the first time."); });
}
function helpLink(topic) {
  if (topic === 'android' && noApk()) return null;   // that topic is hidden without an Android app
  return h('button', { class: 'helplink', type: 'button', text: '❓', title: 'Help', onclick: function (e) { e.preventDefault(); e.stopPropagation(); openHelp('topics', topic); } });
}
function openHelp(tab, topic) {
  var cur = tab || 'topics', body = h('div', {}), tabsEl = h('div', { class: 'tabs', style: 'margin:-14px -18px 14px' }), pane = h('div', {});
  body.appendChild(tabsEl); body.appendChild(pane);
  function draw() {
    tabsEl.innerHTML = '';
    [['topics', '📖 Help topics'], ['about', 'ℹ️ About']].forEach(function (t) { tabsEl.appendChild(h('button', { class: t[0] === cur ? 'on' : '', text: t[1], onclick: function () { cur = t[0]; topic = null; draw(); } })); });
    pane.innerHTML = '';
    if (cur === 'about') return aboutPane(pane);
    var q = h('input', { type: 'search', placeholder: "Search help… e.g. 'reply'", style: 'width:100%;padding:8px 12px;border:1px solid var(--line);border-radius:18px;margin-bottom:10px' });
    var list = h('div', {});
    pane.appendChild(q); pane.appendChild(list);
    function fill() {
      list.innerHTML = '';
      var words = q.value.trim().toLowerCase().split(/\s+/).filter(Boolean), n = 0;
      var web = noApk();
      (window.NM_HELP || []).forEach(function (t) {
        if (web && t.app) return;   // no Android app built: no app topics or app lines
        var html = web ? t.html.replace(/<li class="nmapp">[\s\S]*?<\/li>/g, '').replace(/<span class="nmapp">[\s\S]*?<\/span>/g, '') : t.html;
        var hay = (t.title + ' ' + t.words + ' ' + html.replace(/<[^>]+>/g, ' ')).toLowerCase();
        if (words.some(function (w) { return hay.indexOf(w) < 0; })) return;
        n++;
        var open = (topic && t.id === topic) || (words.length > 0);
        var d = h('details', { class: 'helptopic', open: open }, [h('summary', { text: t.title }), h('div', { class: 'helpbody', html: html })]);
        list.appendChild(d);
        if (topic && t.id === topic) setTimeout(function () { d.scrollIntoView({ block: 'start' }); }, 50);
      });
      if (!n) list.appendChild(h('p', { class: 'note', text: 'Nothing found. Try another word.' }));
    }
    q.addEventListener('input', function () { topic = null; fill(); });
    fill();
  }
  draw();
  modal('❓ Help', body, null, { wide: true, noFocus: true });
}
function aboutPane(p) {
  var a = S.android && S.android.apk, online = NET.online;
  var seen = APP && !online && M && M.lastSync ? ' (last seen ' + shortWhen(M.lastSync / 1000) + ')' : '';
  var row = function (icon, label, value, note) { return h('div', { class: 'aboutrow' }, [h('div', { class: 'ai', text: icon }), h('div', { style: 'flex:1' }, [h('b', { text: label }), h('div', { text: value }), note ? h('div', { class: 'note', html: note }) : null])]); };
  p.appendChild(h('div', { class: adminReadsAll() ? 'warnbox' : 'okbox', text: adminRuleText() }));
  p.appendChild(row('💬', 'Nomad Messages server', (S.version || '?') + seen, esc(BASE || location.origin) + ' · ' + (online ? '🟢 Connected' : '🔴 Offline')));
  var match = APP ? null : (S.version === VERSION ? '✓ matches the server' : 'Reload the page (Cmd+Shift+R or Ctrl+Shift+R) to finish updating.');
  p.appendChild(row('📄', 'This page', VERSION, match ? esc(match) : null));
  RNETS.forEach(function (N) { var x = S[N.s]; if (x && x.on) p.appendChild(row('📡', N.name + ' radio', x.ok ? '🟢 Connected to ' + (x.base || 'the base radio') + (x.fw ? ' · firmware ' + x.fw : '') : '🔴 Not connected', 'Chats marked 📡 also go over the LoRa radio. See ❓ › 📖 Help topics › Radios.')); });
  if (MAC) {
    p.appendChild(row('💻', 'N-Messages on this Mac', APP.appVersion(), 'Apple silicon · built on this Mac'));
    p.appendChild(h('p', {}, [h('button', { class: 'btn', text: '📝 Change log', onclick: changelogBox })]));
    p.appendChild(h('p', { class: 'note', text: 'Signed in as ' + me().name + (isAdmin() ? ' (⭐ Admin)' : '') + '. Members see only the conversations they are in.' }));
    return;
  }
  if (APP) {
    var mine = APP.appVersion(), newer = a && verNewer(a.version, mine);
    var r = row('📱', 'N-Messages on this phone', mine, newer ? '⬆️ ' + esc(a.version) + ' is ready' : '✓ Up to date');
    if (newer) r.appendChild(h('button', { class: 'btn small primary', text: '⬆️ Update to ' + a.version, onclick: function () { APP.openUrl(downloadUrl()); } }));
    p.appendChild(r);
  }
  if (!noApk()) {   // a web-only install (no Android app built) doesn't mention it
    p.appendChild(row('⬇', 'N-Messages (Android) on nomad1', apkText(a) + seen, null));
    var btns = h('p', {}, [h('button', { class: 'btn', text: '📝 Change log', onclick: changelogBox })]);
    if (a && (!APP || verNewer(a.version, APP.appVersion()))) { btns.appendChild(document.createTextNode(' ')); btns.appendChild(getAppButton()); }
    p.appendChild(btns);
    if (a && isComputer()) p.appendChild(qrBox(downloadUrl()));
  }
  p.appendChild(h('p', { class: 'note', text: 'Signed in as ' + me().name + (isAdmin() ? ' (⭐ Admin)' : '') + '. Members see only the conversations they are in.' }));
}

// ---------------------------------------------------------------- Radios: Meshtastic (1.1.0) and MeshCore (1.2.0)
var RNETS = [
  { k: 'mt', name: 'Meshtastic', s: 'mesh', api: 'admin/mesh', port: 4403, via: 'mesh', help: 'mesh' },
  { k: 'mc', name: 'MeshCore', s: 'mcore', api: 'admin/meshcore', port: 4404, via: 'meshcore', help: 'meshcore' }
];
function rnet(k) { return k === 'mc' ? RNETS[1] : RNETS[0]; }
function netOn(k) { var x = S && S[rnet(k).s]; return !!(x && x.on); }
function radioOn() { return netOn('mt') || netOn('mc'); }
function convNets(c) { var o = []; if (c && c.mesh) o.push(['mt', c.mesh]); if (c && c.mcore) o.push(['mc', c.mcore]); return o; }
function meshLabel(mm) { return !mm ? '' : mm.mode === 'ch' ? 'channel ' + mm.ch + (mm.name ? ' (' + mm.name + ')' : '') : "people's radios"; }
function convRadioText(c) {
  return convNets(c).map(function (x) { return (netOn('mt') && netOn('mc') ? rnet(x[0]).name + ': ' : '') + (c.type === 'dm' ? 'Radio' : meshLabel(x[1])); }).join(' · ');
}
function meshBytes(t) { try { return new TextEncoder().encode(t).length; } catch (e) { return t.length; } }
function meshMarks(m, meta) {
  if (m.via === 'mesh' || m.via === 'meshcore') meta.appendChild(h('span', { class: 'mmesh', text: ' · 📡', title: 'Came over the ' + (m.via === 'meshcore' ? 'MeshCore' : 'Meshtastic') + ' radio' + (m.node ? ' from ' + m.node : '') }));
  if (m.pending) return;
  var both = m.mesh && m.mcore;
  [['mt', m.mesh], ['mc', m.mcore]].forEach(function (x) {
    var mm = x[1]; if (!mm) return;
    var nm = rnet(x[0]).name, pre = both ? nm + ': ' : '';
    var parts = mm.n > 1 ? ' (' + mm.n + ' radio messages)' : '';
    var map = {
      wait: ['🕓📡', pre + 'Waiting for the ' + nm + ' radio' + parts + '. It goes out by itself when the radio is connected.'],
      sent: ['📡', pre + 'Sent over the ' + nm + ' radio' + parts + (mm.chsent ? '. Messages on a channel get no delivery confirmation.' : ', waiting to hear it was delivered.')],
      ok: ['✓📡', pre + 'Delivered over the ' + nm + ' radio' + parts + '.'],
      fail: ['⚠️📡', pre + 'The ' + nm + ' radio didn\'t confirm delivery' + (mm.err ? ' (' + mm.err + ')' : '') + (mm.ok ? '; ' + mm.ok + ' of ' + mm.n + ' got through' : '') + '. Click to send it over ' + nm + ' again.'],
      kid: ['📡✕', pre + 'Stayed on nomad1: messages from people in Simple view don\'t go over the radio (an Admin can change this in ⚙ › 📡 Radios).']
    };
    var y = map[mm.st]; if (!y) return;
    var sp = h('span', { class: 'mstate ' + mm.st, text: ' ' + y[0], title: y[1] });
    if (mm.st === 'fail' && (m.from === me().id || isAdmin())) sp.addEventListener('click', function (e) {
      e.stopPropagation();
      confirmBox('Send over the radio again?', 'Send this message over the ' + nm + ' radio again?', 'Send again').then(function (ok) { if (ok) api('msg/mesh_retry', { id: m.id, net: x[0] }).then(function () { toast('Waiting for the radio…'); }).catch(fail); });
    });
    meta.appendChild(sp);
  });
}
function netLimit(k, mm) {
  var x = S && S[rnet(k).s] || {};
  if (k === 'mc') return mm && mm.mode === 'ch' ? (x.ch_limit || 140) : (x.limit || 156);
  return x.limit || 200;
}
function meshCount(c) {
  var el = $('#meshcount'), ta = $('#ta'); if (!el || !ta) return;
  var nets = convNets(c); if (!nets.length) { el.textContent = ''; return; }
  var lim = Math.min.apply(null, nets.map(function (x) { return netLimit(x[0], x[1]); }));
  var radios = nets.some(function (x) { return x[1].mode === 'radios'; });
  var pre = radios && c.type === 'group' ? '[' + (c.name || '') + '] ' + me().name + ': ' : me().name + ': ';
  var n = meshBytes(pre + ta.value.trim()), parts = n <= lim ? 1 : Math.ceil(meshBytes(ta.value.trim()) / (lim - meshBytes(pre) - 8));
  var kidOff = kid() && !(S.mesh && S.mesh.kids_send);
  el.className = 'meshcount' + (kidOff ? '' : n > lim ? ' over' : n > lim * 0.85 ? ' near' : '');
  el.textContent = kidOff ? '📡 This chat goes over the radio, but your messages stay on nomad1.' :
    '📡 Radio: ' + n + '/' + lim + (n > lim ? ' — will go out as ' + parts + ' radio messages' : '') + (pending.length ? ' · pictures go as "[📷 picture]"' : '');
  el.title = 'This chat also goes over ' + nets.map(function (x) { return 'the ' + rnet(x[0]).name + ' radio (' + meshLabel(x[1]) + ')'; }).join(' and ') +
    '. Each radio message holds about ' + lim + ' bytes, including your name. Longer messages are split.';
}
function meshModeOptions(c, channels, net, maxCh) {
  var o = [];
  if (c.type === 'dm') return [['auto', '📡 Yes, when one of you has a ' + rnet(net).name + ' radio'], ['off', '🔒 Keep on nomad1 only']];
  o.push(['off', '🔒 Keep on nomad1 only']);
  var seen = {};
  (channels || []).forEach(function (ch) { seen[ch.ch] = 1; o.push(['ch' + ch.ch, '📡 Channel ' + ch.ch + ' · ' + ch.name + (ch.ch === 0 ? (net === 'mc' ? ' (public: anyone can read)' : ' (primary)') : '')]); });
  var n = net === 'mc' ? Math.min(maxCh || 8, 8) : 8;
  for (var i = 0; i < n; i++) if (!seen[i]) o.push(['ch' + i, '📡 Channel ' + i + (channels && channels.length ? ' (not on the radio yet)' : '')]);
  if (c.type === 'group') o.push(['radios', "📡 Send to each member's own radio"]);
  return o;
}
function meshSelect(c, cur, channels, after, net, maxCh) {
  net = net || 'mt';
  var sel = h('select', { title: 'How this chat goes over the ' + rnet(net).name + ' radio' });
  meshModeOptions(c, channels, net, maxCh).forEach(function (o) { sel.appendChild(h('option', { value: o[0], text: o[1], selected: o[0] === cur })); });
  sel.onchange = function () {
    api(rnet(net).api, { bridge: { conv: c.id, mode: sel.value } }).then(function () { toast('Saved.'); return refresh(); }).then(after).catch(fail);
  };
  return sel;
}
function meshInfo(c) {
  var box = h('div', { class: 'isec' }, [h('h4', {}, [h('span', { text: '📡 Radios' }), helpLink('meshchats')])]);
  RNETS.forEach(function (N) {
    if (!netOn(N.k)) return;
    var mm = N.k === 'mc' ? c.mcore : c.mesh;
    var how = !mm ? (c.type === 'dm' ? 'Stays on nomad1 (neither of you has a ' + N.name + ' radio linked, or an Admin kept it on nomad1).' : 'Stays on nomad1.')
      : mm.mode === 'ch' ? 'Also goes over ' + N.name + ' on ' + meshLabel(mm) + '. Anyone with that channel on their radio sees it.'
      : c.type === 'dm' ? 'Also goes to the other person\'s ' + N.name + ' radio. Their replies come back here.'
      : 'Also goes to each member\'s own ' + N.name + ' radio, as "[' + c.name + '] Name: …". Their replies come back here.';
    var sub = h('div', { style: 'margin-top:4px' }, [h('div', {}, [h('b', { text: N.name })]), h('div', { class: 'note', text: how })]);
    box.appendChild(sub);
    if (isAdmin()) {
      api(N.api).then(function (r) {
        var mine = (r.chats || []).find(function (x) { return x.id === c.id; });
        sub.appendChild(h('div', { style: 'margin-top:4px' }, [meshSelect(c, mine ? mine.mode : 'off', r.channels, function () { renderInfo(); renderHeadOnly(); }, N.k, r.max_ch)]));
      }).catch(function () {});
    }
  });
  if (c.mesh && c.mcore) box.appendChild(h('div', { class: 'note', style: 'margin-top:6px' }, ['🔀 This chat uses both networks: a message from a radio on one is passed on to the other. ', helpLink('meshrelay')]));
  return box;
}
function agoText(ts) { if (!ts) return 'not heard yet'; var s = Date.now() / 1000 - ts; return s < 90 ? 'just now' : s < 5400 ? Math.round(s / 60) + ' min ago' : s < 172800 ? Math.round(s / 3600) + ' h ago' : Math.round(s / 86400) + ' days ago'; }
var BOXSTYLE = 'border:1px solid var(--line);border-radius:10px;margin:10px 0;background:#fbfaf5';
function netBox(p, N, r, redraw) {
  var st = r.settings;
  var det = h('details', { class: 'isec', style: BOXSTYLE, open: st.enabled || undefined });
  var dot = !st.enabled ? '⚪ Off' : r.ok ? '🟢 Connected' : '🔴 Not connected';
  det.appendChild(h('summary', { style: 'cursor:pointer;font-weight:700;font-size:1.05em' }, [h('span', { text: '📡 ' + N.name + ' · ' + dot }), helpLink(N.help)]));
  var stat = !st.enabled ? '⚪ Off. Tick Use this radio below to turn it on.' : r.ok ? '🟢 Connected to <b>' + esc(r.base || 'the base radio') + '</b> (' + esc(r.base_id) + ')' + (r.fw ? ' · firmware ' + esc(r.fw) : '') + ' · ' + r.nodes.filter(function (n) { return n.heard; }).length + ' radios heard · last packet ' + esc(agoText(r.last_packet)) + (r.queue ? ' · <b>' + r.queue + '</b> waiting to send' : '')
    : '🔴 Not connected to ' + esc(r.addr) + (r.error ? ': ' + esc(r.error) : ' — connecting…') + (r.queue ? ' · <b>' + r.queue + '</b> waiting to send' : '');
  var sbox = h('div', { class: 'warnbox', html: stat });
  if (st.enabled && !r.ok && r.help) { sbox.appendChild(document.createTextNode(' ')); sbox.appendChild(helpLink(r.help)); }
  det.appendChild(sbox);
  // connection
  var en = h('input', { type: 'checkbox', checked: st.enabled, title: 'Turn the ' + N.name + ' base radio on or off. Chats, messages and people stay either way.' });
  var host = h('input', { type: 'text', value: st.host, style: 'width:170px', title: 'auto = nomad1 itself (where nomad-mesh-bridge runs). Or the radio\'s IP address.' });
  var port = numBox(st.port, 1, 65535, 80);
  port.title = N.k === 'mc' ? 'MeshCore\'s bridge port: 4404 to start (Meshtastic uses 4403)' : 'Meshtastic\'s port: 4403';
  var out = h('div', { class: 'note' });
  det.appendChild(h('label', { class: 'check' }, [en, h('div', {}, [h('div', {}, ['Use this radio (' + N.name + ') ', helpLink(N.help)]), h('div', { class: 'note', text: N.k === 'mc' ? 'A base radio with MeshCore\'s Companion USB firmware, through its own nomad-mesh-bridge. Meshtastic can be on too, with a second base radio.' : 'A base radio with Meshtastic firmware, through nomad-mesh-bridge. MeshCore can be on too, with a second base radio.' })])]));
  det.appendChild(h('div', { style: 'display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin:6px 0' }, [h('span', { text: 'Address' }), host, h('span', { text: 'Port' }), port, helpLink(N.help),
    h('button', { class: 'btn primary small', text: 'Save', title: 'Save and connect', onclick: function () {
      api(N.api, { enabled: en.checked, host: host.value, port: +port.value }).then(function () { toast(en.checked ? 'Saved. Connecting to the ' + N.name + ' radio…' : 'Saved. ' + N.name + ' is off.'); return refresh(); }).then(function () { setTimeout(redraw, 2500); }).catch(fail);
    } }),
    h('button', { class: 'btn small', text: '🔌 Test', title: 'Check that something answers at this address', onclick: function () { out.textContent = 'Testing…'; api('admin/mesh/test', { net: N.k, host: host.value, port: +port.value }).then(function (x) { out.textContent = x.text; }).catch(fail); } }),
    h('button', { class: 'btn small', text: '↻ Refresh', title: 'Show the newest status', onclick: redraw }),
    N.k === 'mc' && r.ok ? h('button', { class: 'btn small', text: '📣 Send an Advert', title: 'The base radio announces itself, so radios nearby can add it as a contact', onclick: function () { api(N.api, { advert: true }).then(function () { toast('Advert sent.'); }).catch(fail); } }) : null]));
  det.appendChild(out);
  det.appendChild(h('div', { class: 'note', text: 'Leave the address as auto when the USB radio is plugged into nomad1 and its nomad-mesh-bridge is running (see the directions). Port ' + N.port + '.' }));
  if (N.k === 'mc' && r.ok && r.radio && r.radio.freq) det.appendChild(h('div', { class: 'note', text: 'Base radio: ' + r.radio.freq.toFixed(3) + ' MHz · ' + r.radio.bw + ' kHz · SF' + r.radio.sf + ' · CR' + r.radio.cr + '. Every radio must use the same settings.' }));
  if (!st.enabled) { p.appendChild(det); return; }
  if (N.k === 'mc') askPart(det, r, redraw);
  // chats
  var ct = h('table', { class: 'list' }, [h('tr', {}, [h('th', { text: 'Chat' }), h('th', {}, [h('span', { text: 'Goes over ' + N.name }), helpLink('meshchats')])])]);
  r.chats.forEach(function (x) {
    var c = C(x.id) || { id: x.id, type: x.type, name: x.name, members: x.members };
    var name = x.type === 'everyone' ? '👥 Everyone' : x.type === 'group' ? (c.emoji || '💬') + ' ' + x.name : '👤 ' + x.members.map(function (pid) { return P(pid).name; }).join(' & ');
    ct.appendChild(h('tr', {}, [h('td', { text: name }), h('td', {}, [meshSelect(c, x.mode, r.channels, redraw, N.k, r.max_ch), x.type === 'dm' && x.mode === 'auto' ? h('div', { class: 'note', text: x.now ? 'Now: goes to the radio' : 'Now: neither has a ' + N.name + ' radio linked' }) : null])]));
  });
  det.appendChild(h('h4', { text: '💬 Chats' }));
  det.appendChild(h('p', { class: 'note', text: N.k === 'mc' ?
    'One chat per channel. MeshCore\'s channel 0 is usually Public: its key is known to everyone, so strangers nearby can read and write there. For family only, use a private or hashtag channel (for example #ourfamily) on all your radios. Direct messages go to the person\'s own MeshCore radio when they have one.' :
    'One chat per radio channel. Channel 0 is the radio\'s primary channel: on the default public channel (LongFast), strangers nearby can read and write in that chat. For family only, give your radios a private primary channel, or link Everyone to a private secondary channel. Direct messages go to the person\'s own radio when they have one.' }));
  det.appendChild(ct);
  // radios
  det.appendChild(h('h4', {}, [h('span', { text: '📻 Radios' }), N.k === 'mc' ? helpLink('meshadvert') : null]));
  det.appendChild(h('p', { class: 'note', text: (N.k === 'mc' ? 'MeshCore radios show here once the base radio has heard their Advert (in the MeshCore app: Advert). A direct message can only go to a radio listed here. ' : '') + 'Match each radio to a person, so its messages show under their name and picture and their direct messages reach it. A radio nobody matched shows as its own 📡 person the first time it sends a message. Anyone can also link their own radio in ⚙ › 👤 My profile › 📡 My radios.' }));
  var rt = h('table', { class: 'list' }, [h('tr', {}, [h('th', { text: 'Radio' }), h('th', { text: 'Last heard' }), h('th', { text: N.k === 'mc' ? 'Hops' : 'Battery · hops' }), h('th', { text: 'Position' }), h('th', { text: 'This is' })])]);
  var real = people().filter(function (x) { return !x.deleted && !x.radio; });
  if (!r.nodes.length) rt.appendChild(h('tr', {}, [h('td', { colspan: 5, class: 'note', text: r.ok ? (N.k === 'mc' ? 'No radios heard yet. Send an Advert from each radio.' : 'No other radios heard yet.') : 'Connect the base radio to see the radios it has heard.' })]));
  r.nodes.forEach(function (n) {
    var sel = h('select', { title: 'Who carries this radio' });
    sel.appendChild(h('option', { value: '', text: n.radio_only ? '📡 Its own person (not matched)' : '— Not matched —', selected: !n.pid || n.radio_only }));
    if (n.radio_only) sel.appendChild(h('option', { value: 'new', text: '＋ Make "' + (P(n.pid).name) + '" a full person' }));
    real.forEach(function (x) { sel.appendChild(h('option', { value: x.id, text: x.name, selected: x.id === n.pid })); });
    sel.onchange = function () {
      var target = sel.value, txt = target === 'new' ? 'Make <b>' + esc(P(n.pid).name) + '</b> a full person? They can then sign in on a device too.' :
        target ? 'Radio <b>' + esc(n.long || n.id) + '</b> is <b>' + esc(P(target).name) + '</b>?' + (n.radio_only ? ' Its messages so far move to ' + esc(P(target).name) + '.' : '') : 'Unmatch radio <b>' + esc(n.long || n.id) + '</b>?';
      confirmBox('Radio', txt, 'Save').then(function (ok) {
        if (!ok) { redraw(); return; }
        api(N.api, { match: { node: n.id, pid: target } }).then(function () { toast('Saved.'); return refresh(); }).then(redraw).catch(fail);
      });
    };
    var third = N.k === 'mc' ? (n.hops != null ? (n.hops === 0 ? 'direct' : n.hops + (n.hops === 1 ? ' hop' : ' hops')) : 'flood (no path yet)')
      : (n.battery != null ? (n.battery > 100 ? '🔌' : n.battery + '%') : '—') + ' · ' + (n.hops != null ? n.hops + (n.hops === 1 ? ' hop' : ' hops') : '?');
    rt.appendChild(h('tr', {}, [h('td', {}, [h('b', { text: n.long || n.id }), h('div', { class: 'note', text: (n.short ? n.short + ' · ' : '') + n.id })]), h('td', { class: 'note', text: agoText(n.heard) }),
      h('td', { class: 'note', text: third }),
      posCell(N, n, r, redraw), h('td', {}, [sel])]));
  });
  det.appendChild(rt);
  p.appendChild(det);
}
function posCell(N, n, r, redraw) {
  var td = h('td', { class: 'note' });
  var a = n.ask || {};
  var src = a.pos_src === 'asked' ? ' · asked' : a.pos_src === 'advert' ? ' · advert' : '';
  td.appendChild(h('div', { text: n.pos ? '📍 ' + agoText(n.pos) + src + (a.alt != null && a.pos_src === 'asked' ? ' · ' + Math.round(a.alt) + ' m' : '') : '—',
    title: n.pos ? 'Last position' : (N.k === 'mc' ? 'No position yet: no Advert with a location, and not asked (or not allowed)' : 'This radio hasn\'t sent a position (no GPS, position off, or reduced precision on a channel the base radio doesn\'t share)') }));
  if (N.k !== 'mc' || !n.pid || n.radio_only) return td;
  if (a.volts != null) td.appendChild(h('div', { text: '🔋 ' + a.volts.toFixed(2) + ' V' }));
  if (a.sensors && Object.keys(a.sensors).length) td.appendChild(h('div', { text: Object.keys(a.sensors).map(function (k) { return k + ' ' + a.sensors[k]; }).join(' · ') }));
  var rt = askResultText(a, n.ask_off, r.base);
  if ((r.positions || {}).ask || a.result) td.appendChild(h('div', { text: rt.t, style: rt.warn ? 'color:#b45309' : '' }));
  if (r.ok && !n.ask_off) td.appendChild(h('button', { class: 'btn small', text: '📍 Locate now', title: 'Ask this radio for its position now (once a minute at most)', onclick: function () {
    api('admin/meshcore', { locate: n.id }).then(function (x) { toast(x.text); setTimeout(redraw, 15000); }).catch(fail);
  } }));
  var P_ = P(n.pid);
  if (P_ && P_.simple) {
    var cb = h('input', { type: 'checkbox', checked: !n.ask_off, title: 'Children can\'t change this themselves', onchange: function (e) { api('admin/meshcore', { ask_person: { pid: n.pid, ask: e.target.checked } }).then(function () { toast('Saved.'); }).then(redraw).catch(fail); } });
    td.appendChild(h('label', { class: 'check', style: 'margin:4px 0 0' }, [cb, h('span', { text: 'Ask ' + P_.name + '\'s radio (Simple view)' })]));
  }
  return td;
}
function setMesh(p, redraw) {
  p.appendChild(h('p', { class: 'note', text: 'Loading…' }));
  Promise.all([api('admin/mesh'), api('admin/meshcore')]).then(function (rs) {
    var r = rs[0], rc = rs[1];
    p.innerHTML = '';
    var st = r.settings;
    p.appendChild(h('p', { class: 'note' }, ['Nomad Messages can use a Meshtastic radio, a MeshCore radio, both, or neither. Each one is turned on by itself. Without a radio, everything works the same. ', helpLink('mesh'), ' ', helpLink('meshchoose')]));
    foundBar(p, r, rc, redraw);
    netBox(p, RNETS[0], r, redraw);
    netBox(p, RNETS[1], rc, redraw);
    if (st.enabled && rc.settings.enabled) p.appendChild(h('div', { class: 'okbox' }, ['🔀 Both networks are on. In a chat that uses both, a message from a radio on one network is also sent out on the other (never back to the network it came from). ', helpLink('meshrelay')]));
    // catch-up (both networks)
    var cu = st.catchup || {};
    var cuOn = h('input', { type: 'checkbox', checked: !!cu.enabled, title: 'Off to start. When on, nomad1 re-sends missed radio messages to a radio that comes back in range.' });
    var cuAway = numBox(cu.away_min || 30, 5, 1440, 70), cuMax = numBox(cu.max || 10, 1, 50, 60), cuHours = numBox(cu.hours || 2, 1, 72, 60);
    cuAway.title = 'How long a radio must be unheard before it counts as away (and the least time between two catch-ups for the same radio)';
    cuMax.title = 'The most messages sent in one catch-up'; cuHours.title = 'Messages older than this are not sent';
    p.appendChild(h('div', { class: 'isec', style: BOXSTYLE }, [
      h('h4', { style: 'margin:0 0 6px' }, [h('span', { text: '🔁 Catch-up' }), helpLink('meshcatch')]),
      h('label', { class: 'check' }, [cuOn, h('div', {}, [h('div', {}, ['Catch up radios that come back in range ', helpLink('meshcatch')]), h('div', { class: 'note', text: 'When a person\'s radio is heard again after being away, nomad1 sends it, as direct messages, the radio messages it missed in that person\'s chats ("📬 You missed 4 messages"). Messages the radio already confirmed are skipped. Uses airtime: keep the numbers small.' })])]),
      h('div', { style: 'display:flex;gap:6px;align-items:center;flex-wrap:wrap;margin:6px 0' }, [h('span', { text: 'Away for at least' }), cuAway, h('span', { text: 'minutes · at most' }), cuMax, h('span', { text: 'messages · none older than' }), cuHours, h('span', { text: 'hours' }), helpLink('meshcatch')]),
      h('button', { class: 'btn small', text: 'Save', onclick: function () { api('admin/mesh', { catchup: { enabled: cuOn.checked, away_min: +cuAway.value, max: +cuMax.value, hours: +cuHours.value } }).then(function () { toast('Saved.'); return refresh(); }).then(redraw).catch(fail); } })]));
    // 1.1.2: share positions with Nomad Navigator (both networks)
    var sh = st.share || { enabled: false, key: '' };
    var shOn = h('input', { type: 'checkbox', checked: !!sh.enabled });
    var shKey = h('input', { type: 'text', value: sh.key || '', placeholder: 'Press Make one', style: 'width:300px;font-family:monospace', autocomplete: 'off' });
    var shSave = function () {
      api('admin/mesh', { share: { key: shKey.value.trim(), enabled: shOn.checked } }).then(function () { toast(shOn.checked ? 'Saved. Nomad Navigator can show the radios now.' : 'Saved. Positions are not shared.'); return refresh(); }).then(redraw).catch(function (e) { shOn.checked = false; fail(e); });
    };
    p.appendChild(h('div', { class: 'isec', style: BOXSTYLE }, [
      h('h4', { style: 'margin:0 0 6px' }, [h('span', { text: '🧭 Share radio positions with Nomad Navigator' }), helpLink('meshpos')]),
      h('p', { class: 'note', text: 'Radios that send their position (Meshtastic position reports, or MeshCore Adverts with a location) can show on Nomad Navigator\'s map. ' + (r.positions ? r.positions + ' radio' + (r.positions === 1 ? ' has' : 's have') + ' a position now.' : 'No positions heard yet.') + (r.share_last ? ' Nomad Navigator last asked ' + agoText(r.share_last) + '.' : '') }),
      h('label', { class: 'check' }, [shOn, h('div', {}, [h('div', { text: 'Share radio positions with Nomad Navigator' }), h('div', { class: 'note', text: 'Only an app that knows the key can read them. Who sees them is chosen in Nomad Navigator (⚙ › Admin › 📡 Radio positions).' })])]),
      h('div', { style: 'display:flex;gap:6px;align-items:center;flex-wrap:wrap;margin:6px 0' }, [h('span', { text: 'Shared key' }), shKey,
        h('button', { class: 'btn small', text: 'Make one', title: 'Make a new random key', onclick: function () { var a = new Uint8Array(16); crypto.getRandomValues(a); shKey.value = Array.prototype.map.call(a, function (x) { return ('0' + x.toString(16)).slice(-2); }).join(''); } }),
        h('button', { class: 'btn small', text: '📋 Copy', title: 'Copy the key', onclick: function () { copyText(shKey.value); } }),
        h('button', { class: 'btn primary small', text: 'Save', onclick: shSave })]),
      h('div', { class: 'note', text: 'Paste the same key in Nomad Navigator › ⚙ › Admin › 📡 Radio positions › Shared key. Positions stay on nomad1; they aren\'t in backups.' })]));
    // other settings (both networks)
    var ks = h('input', { type: 'checkbox', checked: st.kids_send });
    var rm = numBox(st.reply_min, 1, 1440, 70);
    p.appendChild(h('div', { class: 'isec', style: BOXSTYLE }, [
      h('h4', { style: 'margin:0 0 6px', text: 'More (both networks)' }),
      h('label', { class: 'check' }, [ks, h('div', {}, [h('div', {}, ['Children (Simple view) can send over the radio ', helpLink('simple')]), h('div', { class: 'note', text: 'Off: their messages stay on nomad1 (they still see radio messages), and they aren\'t passed on between networks. Radio airtime is shared by everyone nearby.' })])]),
      h('div', { style: 'display:flex;gap:6px;align-items:center;flex-wrap:wrap;margin:6px 0' }, [h('span', { text: 'A plain reply from a radio goes to the chat that last messaged it, for' }), rm, h('span', { text: 'minutes' }), helpLink('myradio')]),
      h('button', { class: 'btn small', text: 'Save', onclick: function () { api('admin/mesh', { kids_send: ks.checked, reply_min: +rm.value }).then(function () { toast('Saved.'); return refresh(); }).then(redraw).catch(fail); } })]));
  }).catch(function (e) { p.innerHTML = ''; fail(e); });
}
// ---------------------------------------------------------------- 1.3.0: asking MeshCore radios for their position
function askNote() {
  if (!netOn('mc')) return;
  api('me/radio').then(function (r) {
    if (!r.ask || !r.ask.note) return;
    modal('📍 Your radio\'s position', '<p>Nomad Messages now asks your MeshCore radio for its position every <b>' + r.ask.every_min + ' minutes</b>, so it can show on the map, <b>if your radio allows it</b>.</p>' +
      '<p>Your radio only answers with a location if, in the MeshCore app, telemetry requests and location are allowed for <b>' + esc(r.mc_base || 'the base radio') + '</b> (or for anyone).</p>' +
      '<p class="note">You can turn this off any time: ⚙ › 👤 My profile › 📡 My radios. ❓ Help › MeshCore radio positions explains it.</p>',
      [{ text: 'OK', cls: 'primary', click: function (close) { close(); api('me/radio', { ask_note_seen: true }).catch(function () {}); } }]);
  }).catch(function () {});
}
function askResultText(a, off, base) {
  base = base || 'the base radio';
  if (off) return { t: '⏸ Not asked: they turned it off in My profile', warn: false };
  if (!a || !a.result) return { t: a && a.waiting ? '⏳ Asking…' : 'Not asked yet', warn: false };
  if (a.waiting) return { t: '⏳ Asking…', warn: false };
  if (a.result === 'ok') return { t: '✅ Position ' + agoText(a.pos_t || a.rt), warn: false };
  if (a.result === 'no-gps') return { t: '⚠️ Answered without a location: in the MeshCore app, allow location for ' + base + ' (or the radio has no GPS fix yet)', warn: true };
  if (a.result === 'no-answer') return { t: '⚠️ No answer' + (a.fails > 1 ? ' (' + a.fails + ' times)' : '') + ': in the MeshCore app, allow telemetry requests for ' + base + ', or the radio is out of range or off', warn: true };
  if (a.result === 'not-contact') return { t: '⚠️ ' + base + ' doesn\'t know this radio yet: send an Advert from it', warn: true };
  return { t: '⚠️ The base radio couldn\'t ask (' + a.result + ')', warn: true };
}
function askPart(det, r, redraw) {
  var ps = r.positions || {};
  var on = h('input', { type: 'checkbox', checked: !!ps.ask, title: 'Off to start. When on, the base radio asks each linked MeshCore radio where it is.' });
  var ev = numBox(ps.every_min || 15, 5, 240, 70);
  ev.title = 'Minutes between two asks of the same radio (5 to 240)';
  var sens = h('input', { type: 'checkbox', checked: !!ps.sensors, title: 'Also keep temperature and other sensor values a radio sends (if it allows environment data)' });
  var per = Math.round((ps.radios || 0) * 2 * 60 / Math.max(5, ps.every_min || 15));
  det.appendChild(h('h4', {}, [h('span', { text: '📍 Positions (asking the radios)' }), helpLink('meshask')]));
  det.appendChild(h('p', { class: 'note', text: 'MeshCore radios don\'t send their position by themselves. When this is on, the base radio asks each linked radio, one at a time, privately (like a direct message, along the route to that radio). A radio answers with its location only if its owner allowed telemetry requests and location for ' + (r.base || 'the base radio') + ' in the MeshCore app. People can turn it off for their radio in My profile.' }));
  det.appendChild(h('label', { class: 'check' }, [on, h('div', {}, [h('div', {}, ['Ask linked radios for their position ', helpLink('meshask')]), h('div', { class: 'note', text: ps.ask ? '📍 Asking ' + (ps.radios || 0) + ' radio' + (ps.radios === 1 ? '' : 's') + ' every ' + (ps.every_min || 15) + ' min (' + (ps.working || 0) + ' working). About ' + per + ' radio packets an hour.' : 'Off. Each ask is one radio packet there and one back.' })])]));
  det.appendChild(h('div', { style: 'display:flex;gap:6px;align-items:center;flex-wrap:wrap;margin:6px 0' }, [h('span', { text: 'Every' }), ev, h('span', { text: 'minutes' }),
    h('label', { class: 'check', style: 'margin:0' }, [sens, h('span', { text: 'Also keep sensor data (temperature…)' })]),
    h('button', { class: 'btn primary small', text: 'Save', onclick: function () {
      api('admin/meshcore', { positions: { ask: on.checked, every_min: +ev.value, sensors: sens.checked } }).then(function () { toast(on.checked ? 'Saved. Asking the radios for their position.' : 'Saved. Not asking.'); return refresh(); }).then(redraw).catch(fail);
    } })]));
}
function foundBar(p, r, rc, redraw) {
  var f = rc.found || r.found;
  if (!f || f.mode !== 'auto') return;
  var parts = [];
  [['mt', 'Meshtastic', r], ['mc', 'MeshCore', rc]].forEach(function (x) {
    var fx = f[x[0]] || {};
    parts.push(fx.radio ? '<b>' + x[1] + '</b> radio on ' + esc(fx.radio) + ' (port ' + fx.port + ')' : 'no ' + x[1] + ' radio');
  });
  var box = h('div', { class: 'okbox' }, [h('span', { html: '🔎 nomad-mesh-bridge ' + esc(f.bridge) + ' (automatic) found: ' + parts.join(' · ') + '. ' }), helpLink('meshplug')]);
  [['mt', 'Meshtastic', r, 'admin/mesh'], ['mc', 'MeshCore', rc, 'admin/meshcore']].forEach(function (x) {
    var fx = f[x[0]] || {}, st = x[2].settings;
    if (fx.radio && !st.enabled) box.appendChild(h('div', { style: 'margin-top:6px' }, [h('button', { class: 'btn primary small', text: 'Turn on the ' + x[1] + ' radio', title: 'Ticks Use this radio in the ' + x[1] + ' box, with Address auto and port ' + fx.port, onclick: function () {
      api(x[3], { enabled: true, host: 'auto', port: fx.port }).then(function () { toast('Connecting to the ' + x[1] + ' radio…'); return refresh(); }).then(function () { setTimeout(redraw, 2500); }).catch(fail);
    } })]));
  });
  // a box pointed at the other firmware's port
  [['mt', 'mc', 'Meshtastic', 'MeshCore', r, 'admin/mesh', 'admin/meshcore'], ['mc', 'mt', 'MeshCore', 'Meshtastic', rc, 'admin/meshcore', 'admin/mesh']].forEach(function (x) {
    var st = x[4].settings, other = f[x[1]] || {};
    if (st.enabled && other.radio && +st.port === other.port && (st.host || 'auto') === 'auto') box.appendChild(h('div', { style: 'margin-top:6px' }, [
      h('span', { html: '⚠️ The <b>' + x[2] + '</b> box uses port ' + st.port + ', where the <b>' + x[3] + '</b> radio is. ' }),
      h('button', { class: 'btn small', text: 'Move it to the ' + x[3] + ' box', onclick: function () {
        api(x[5], { enabled: false }).then(function () { return api(x[6], { enabled: true, host: 'auto', port: other.port }); }).then(function () { toast('Moved.'); return refresh(); }).then(function () { setTimeout(redraw, 2500); }).catch(fail);
      } })]));
  });
  if (f.spare && f.spare.length) box.appendChild(h('div', { class: 'note', text: 'Also plugged in: a second ' + f.spare.map(function (x) { return (x.kind === 'mc' ? 'MeshCore' : 'Meshtastic') + ' radio (' + x.radio + ')'; }).join(', ') + '. Only one radio per network is used.' }));
  if (f.unknown && f.unknown.length) box.appendChild(h('div', { class: 'note', text: 'Other USB devices left alone (not radios): ' + f.unknown.join(', ') + '.' }));
  p.appendChild(box);
}
function myRadioSection(p, redraw) {
  var box = h('div', { style: 'margin-top:16px' }, [h('h4', {}, [h('span', { text: '📡 My radios' }), helpLink('myradio')])]);
  p.appendChild(box);
  api('me/radio').then(function (r) {
    if (r.radios.length) r.radios.forEach(function (x) {
      if (x.net === 'mc' && x.id.indexOf('mc-') === 0 && r.ask && r.ask.on) {
        var rt = askResultText(x.ask, !r.ask.me, r.mc_base);
        box.appendChild(h('div', { class: 'note', style: 'margin:2px 0 0 22px' + (rt.warn ? ';color:#b45309' : '') }, [h('span', { text: '📍 ' + rt.t + ' ' }), r.ask.me ? h('button', { class: 'btn small', text: '📍 Check my radio', title: 'Ask your radio once, now, and show what it answers', onclick: function () {
          api('me/radio', { check: x.id }).then(function (y) { toast(y.text); setTimeout(redraw, 15000); }).catch(fail);
        } }) : null, helpLink('meshask')]));
      }
      box.appendChild(h('div', { class: 'irow' }, [h('span', { text: '📻 ' + rnet(x.net).name + ': ' + (x.long || x.id) + ' · ' + x.id + ' · ' + agoText(x.heard) }),
        h('button', { class: 'btn small', text: 'Unlink', title: 'This radio is no longer yours', onclick: function () { confirmBox('Unlink radio?', 'Unlink <b>' + esc(x.long || x.id) + '</b> from you? Your messages stay.', 'Unlink', 'danger').then(function (ok) { if (ok) api('me/radio', { unlink: x.id }).then(function () { return refresh(); }).then(redraw).catch(fail); }); } })]));
    });
    else box.appendChild(h('p', { class: 'note', text: 'No radio linked to you yet.' }));
    box.appendChild(h('p', { class: 'note', text: 'You can link one radio on each network that\'s on' + (netOn('mt') && netOn('mc') ? ' (Meshtastic and MeshCore)' : '') + '.' }));
    box.appendChild(h('button', { class: 'btn', text: '📡 Link my radio', title: 'Get a 4-digit code to send from your radio', onclick: function () {
      api('me/radio', { code: true }).then(function (x) {
        var where = [];
        if (x.mt_on) where.push('<li><b>Meshtastic radio:</b> in the <b>Meshtastic</b> app connected to your radio, find <b>' + esc(x.base || 'the base radio') + '</b> in the node list and send it a <b>direct message</b> with just this code.</li>');
        if (x.mc_on) where.push('<li><b>MeshCore radio:</b> in the <b>MeshCore</b> app connected to your radio, open <b>' + esc(x.mc_base || 'the base radio') + '</b> in Contacts and send it this code as a message. (Not listed? Send an Advert from your radio, and ask an Admin to press 📣 Send an Advert.)</li>');
        modal('📡 Link my radio', '<p>Send this code from <b>your</b> radio:</p><ul>' + where.join('') + '</ul>' +
          '<p style="font-size:2em;font-weight:700;text-align:center;letter-spacing:.2em">' + esc(x.code) + '</p><p class="note">The code works for 15 minutes, on either network. Your radio gets "✓ Nomad Messages: this radio is now ' + esc(me().name) + '." Then close this box.</p>', [{ text: 'Done', cls: 'primary', click: function (close) { close(); refresh().then(redraw); } }]);
      }).catch(fail);
    } }));
    var snd = h('input', { type: 'checkbox', checked: r.send, onchange: function (e) { api('me/radio', { send: e.target.checked }).then(function () { toast('Saved.'); }).catch(fail); } });
    if (r.ask && r.ask.on && r.radios.some(function (x) { return x.net === 'mc'; })) {
      var ak = h('input', { type: 'checkbox', checked: r.ask.me, disabled: r.ask.simple || undefined, title: r.ask.simple ? 'An Admin changes this for you' : 'Untick and your MeshCore radio is never asked', onchange: function (e) { api('me/radio', { ask: e.target.checked }).then(function () { toast('Saved.'); return refresh(); }).then(redraw).catch(fail); } });
      box.appendChild(h('label', { class: 'check', style: 'margin-top:8px' }, [ak, h('div', {}, [h('div', {}, ['📍 Let Nomad Messages ask my radio where it is ', helpLink('meshask')]), h('div', { class: 'note', text: 'Every ' + r.ask.every_min + ' minutes, the base radio asks your MeshCore radio privately. It only answers with a location if, in the MeshCore app, telemetry requests and location are allowed for ' + (r.mc_base || 'the base radio') + '. Then it can show on Nomad Navigator\'s map.' + (r.ask.simple ? ' An Admin changes this for you.' : '') })])]));
    }
    box.appendChild(h('label', { class: 'check', style: 'margin-top:8px' }, [snd, h('div', {}, [h('div', { text: 'Send my chats to my radios too' }), h('div', { class: 'note', text: 'Direct messages and group chats set to "each member\'s own radio" also go to your radios, so you get them out of Wi-Fi range. Untick if you only use the radio sometimes.' })])]));
  }).catch(function () { box.appendChild(h('p', { class: 'note', text: 'Needs a connection to nomad1.' })); });
}

// ---------------------------------------------------------------- My sounds (custom tones, kept on nomad1)
var soundCache = {};
function mySounds() { return (S && S.my_sounds) || []; }
function soundUrl(s) { return (APP ? BASE : '') + '/snd/' + s.id + '.' + s.ext + '?t=' + encodeURIComponent(tok); }
function soundName(key) {
  if (!key) return '';
  if (key.indexOf('snd:') === 0) { var s = mySounds().find(function (x) { return 'snd:' + x.id === key; }); return s ? '🎵 ' + s.name : '🎵 (deleted sound)'; }
  return (SOUNDS[key] || SOUNDS.ping).name;
}
var playing = null;
function stopSound() { if (playing) { try { playing.pause(); } catch (e) {} playing = null; } }
function playCustom(key) {
  var s = mySounds().find(function (x) { return 'snd:' + x.id === key; });
  if (!s) return playSound('ping');
  stopSound();
  var au = soundCache[s.id] || (soundCache[s.id] = new Audio(soundUrl(s)));
  try { au.currentTime = 0; } catch (e) {}
  playing = au;
  var p = au.play(); if (p && p.catch) p.catch(function () { var b = $('#soundbar'); if (b) b.classList.remove('hidden'); });
  setTimeout(function () { if (playing === au) stopSound(); }, 10000);
}
function soundSelect(value, withSame) {
  var sel = h('select', {});
  if (withSame) sel.appendChild(h('option', { value: '', text: 'Same as this device (' + soundName(dev.sound) + ')', selected: !value }));
  var g1 = h('optgroup', { label: 'Built-in sounds' });
  Object.keys(SOUNDS).forEach(function (k) { if (k === 'off') return; g1.appendChild(h('option', { value: k, text: SOUNDS[k].name, selected: value === k })); });
  sel.appendChild(g1);
  if (mySounds().length) {
    var g2 = h('optgroup', { label: '🎵 My sounds' });
    mySounds().forEach(function (s) { g2.appendChild(h('option', { value: 'snd:' + s.id, text: s.name, selected: value === 'snd:' + s.id })); });
    sel.appendChild(g2);
  }
  sel.appendChild(h('option', { value: 'off', text: withSame ? 'Silent' : 'Off (no sound)', selected: value === 'off' }));
  return sel;
}
function addMySound(after) {
  if (mySounds().length >= 5) return toast('You can keep up to 5 sounds. Delete one first (⚙ › My profile › My sounds).', true);
  var f = h('input', { type: 'file', accept: 'audio/mpeg,audio/mp3,audio/wav,audio/x-wav,audio/ogg,audio/mp4,audio/x-m4a,.mp3,.wav,.ogg,.m4a' });
  f.onchange = function () {
    var file = f.files[0]; if (!file) return;
    var ext = (file.name.split('.').pop() || '').toLowerCase();
    if (['mp3', 'wav', 'ogg', 'm4a'].indexOf(ext) < 0) return toast('Use an MP3, WAV, OGG or M4A sound file.', true);
    if (file.size > 1024 * 1024) return toast('That sound is bigger than 1 MB. Use a shorter sound.', true);
    var rd = new FileReader();
    rd.onload = function () {
      var data = rd.result, test = new Audio(data);
      var nm = h('input', { type: 'text', maxlength: 40, value: file.name.replace(/\.[^.]+$/, '').slice(0, 40) });
      var body = h('div', {}, [h('div', { class: 'field' }, [h('label', { text: 'Name' }), nm]),
        h('p', {}, [h('button', { class: 'btn', text: '▶ Preview', onclick: function () { try { test.currentTime = 0; } catch (e) {} test.play(); setTimeout(function () { test.pause(); }, 10000); } }), ' ',
          h('button', { class: 'btn', text: '■ Stop', onclick: function () { test.pause(); } })]),
        h('p', { class: 'note', text: 'Kept on nomad1 with your profile, so it is in every browser you sign in on and in N-Messages. Only the first 10 seconds play.' })]);
      modal('Add my own sound', body, [{ text: 'Cancel', click: function (c) { test.pause(); c(); } }, { text: 'Save', cls: 'primary', click: function (c) {
        test.pause();
        net('me/sound', { name: nm.value.trim() || 'My sound', ext: ext, data: data }).then(function () { c(); toast('Sound saved.'); return refresh(); }).then(function () { if (after) after(); }).catch(fail);
        return false;
      } }]);
    };
    rd.readAsDataURL(file);
  };
  f.click();
}

function mySoundsSection(p, redraw) {
  p.appendChild(h('h4', {}, ['🎵 My sounds ', helpLink('sounds')]));
  var list = mySounds();
  if (!list.length) p.appendChild(h('p', { class: 'note', text: 'No sounds yet. Add an MP3, WAV, OGG or M4A file (up to 1 MB). Your sounds are kept on nomad1, so they are in every browser you sign in on and in N-Messages.' }));
  list.forEach(function (s) {
    p.appendChild(h('div', { class: 'mem' }, [h('span', { class: 'n', text: '🎵 ' + s.name }), h('small', { text: fmtSize(s.size || 0) }),
      h('button', { class: 'btn small', text: '▶', onclick: function () { unlockAudio(); playCustom('snd:' + s.id); } }),
      h('button', { class: 'btn small', text: 'Rename', onclick: function () { var n = prompt('Name for this sound:', s.name); if (n && n.trim()) net('me/sound/rename', { id: s.id, name: n.trim() }).then(function () { return refresh(); }).then(redraw).catch(fail); } }),
      h('button', { class: 'btn small', text: 'Delete', onclick: function () { confirmBox('Delete sound?', 'Delete <b>' + esc(s.name) + '</b>? Devices and chats using it go back to their default sound.', 'Delete', 'danger').then(function (ok) { if (ok) net('me/sound/delete', { id: s.id }).then(function () { return refresh(); }).then(redraw).catch(fail); }); } })]));
  });
  if (list.length < 5) p.appendChild(h('button', { class: 'btn small', style: 'margin-top:6px', text: '＋ Add my own sound…', onclick: function () { if (APP && !NET.online) return needNet().catch(fail); addMySound(redraw); } }));
}

// ================================================================ N-Messages (Android app) mode
// Inside the app the screens are the same, but everything is kept on the phone (M, "the mirror"):
// it's shown from the phone's copy, synced with nomad1 when it can be reached, and changes made
// away from home wait in the outbox (OUT) and are sent by themselves later.
var M = null, OUT = [], PID = null, SRV = null, syncing = null, flushing = null, adminExtra = [];
var stuck = 0;   // refreshes in a row that didn't catch up with nomad1
var netTimer = null, backoff = 2000, serverMismatch = false, pendingOpenConv = null, pendingShare = false;
function appRead(scope, name, d) { try { var s = APP.read(scope, name); return s ? JSON.parse(s) : d; } catch (e) { return d; } }
function appWrite(scope, name, v) { try { APP.write(scope, name, v == null ? '' : JSON.stringify(v)); } catch (e) {} }
var saveTimer = null;
function saveMirror() { clearTimeout(saveTimer); saveTimer = setTimeout(function () { if (PID && M) appWrite(PID, 'mirror.json', M); }, 400); }
function saveOutbox() { if (PID) appWrite(PID, 'outbox.json', OUT); updateNetUI(); }
function emptyMirror() { return { rev: 0, convs: [], messages: {}, reads: {}, people: [], settings: {}, me: null, typing: {} }; }
function uid() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 10); }
function parseQ(path) { var q = {}; (path.split('?')[1] || '').split('&').forEach(function (kv) { if (!kv) return; var i = kv.indexOf('='); q[decodeURIComponent(kv.slice(0, i))] = decodeURIComponent(kv.slice(i + 1)); }); return q; }
function needNet() { return Promise.reject(new Error('This needs a connection to nomad1. ' + (NET.why === 'nowifi' ? 'Turn on Wi-Fi, or untick "Sync only on Wi-Fi" in ⚙ › This device.' : 'Try again when the phone can reach nomad1.'))); }
function mConv(cid) { return M && M.convs.find(function (c) { return c.id === cid; }); }
function mMsg(id) { for (var cid in M.messages) { var m = M.messages[cid].find(function (x) { return x.id === id; }); if (m) return { cid: cid, m: m }; } return null; }
function fetchJSON(url, ms) {
  var ctl = window.AbortController ? new AbortController() : null, t = setTimeout(function () { if (ctl) ctl.abort(); }, ms || 8000);
  return fetch(url, ctl ? { signal: ctl.signal } : {}).then(function (r) { clearTimeout(t); if (!r.ok) { var e = new Error('Error ' + r.status); e.status = r.status; throw e; } return r.json(); });
}
function verNewer(a, b) { a = (a || '0').split('.').map(Number); b = (b || '0').split('.').map(Number); for (var i = 0; i < 3; i++) { if ((a[i] || 0) !== (b[i] || 0)) return (a[i] || 0) > (b[i] || 0); } return false; }

// ---- requests: answered from the phone's copy where possible
function appApi(path, body, opts) {
  var p = path.split('?')[0], q = parseQ(path);
  if (!M || !M.me || opts.noAuth) return NET.online ? net(path, body, opts) : needNet();
  switch (p) {
    case 'state': return Promise.resolve(buildState());
    case 'messages': if (mConv(q.conv)) return Promise.resolve(localMessages(q.conv)); break;
    case 'pictures': if (mConv(q.conv)) return Promise.resolve(localPictures(q.conv)); break;
    case 'search': if (q.all !== '1' && (!q.conv || mConv(q.conv))) return Promise.resolve(localSearch(q)); break;
    case 'send': if (mConv(body.conv)) return localSend(body); break;
    case 'msg/react': case 'msg/edit': case 'msg/delete': case 'read': case 'conv/pin': return localOp(p, body);
    case 'typing': case 'ping': return NET.online ? net(path, body, opts).catch(function () { return {}; }) : Promise.resolve({});
    case 'logout': return Promise.resolve({});
  }
  if (!NET.online) return needNet();
  return net(path, body, opts);
}
function summary(c) {
  var msgs = M.messages[c.id] || [], last = msgs[msgs.length - 1], me = M.me.id;
  var rd = (M.reads[c.id] || {})[me] || 0, unread = 0;
  for (var i = msgs.length - 1; i >= 0; i--) { var m = msgs[i]; if (m.ts <= rd) break; if (m.from !== me && !m.deleted) unread++; }
  var preview = '';
  if (last) {
    if (last.deleted) preview = 'Message deleted';
    else { preview = (last.text || '').trim().replace(/\n/g, ' ').slice(0, 120); if (!preview && last.pics && last.pics.length) preview = last.pics.length === 1 ? '📷 Picture' : '📷 ' + last.pics.length + ' pictures'; }
    if (last.pending) preview = '🕓 ' + preview;
  }
  return { id: c.id, type: c.type, name: c.name || '', emoji: c.emoji || '', picture: c.picture, members: c.members, created_by: c.created_by,
    last_ts: last ? last.ts : (c.created || 0), last_from: last ? last.from : null, last_id: last ? last.id : null, preview: preview, unread: unread,
    member: true, pinned: !!c.pinned, purge_rev: c.purge_rev || 0, count: msgs.length, mesh: c.mesh || null, mcore: c.mcore || null };
}
function buildState() {
  var convs = M.convs.map(summary);
  if (NET.online && M.me.role === 'admin') adminExtra.forEach(function (c) { if (!mConv(c.id)) convs.push(c); });
  return { rev: M.rev, tick: lastTick, me: M.me, version: M.version, people: M.people, conversations: convs, typing: NET.online ? (M.typing || {}) : {},
    settings: M.settings || {}, admin: M.admin, last_used: M.last_used, unused_warn: M.unused_warn || [], android: M.android || {}, server_name: M.server_name || '', my_sounds: M.my_sounds || [], kid: M.kid || null, my_reacts: M.my_reacts || [], mesh: M.mesh || null, mcore: M.mcore || null, radio_catchup: !!M.radio_catchup,
    must_change: false, restored_at: M.restored_at || 0 };
}
function localMessages(cid) {
  var c = mConv(cid);
  return { rev: M.rev, conv: cid, messages: (M.messages[cid] || []).slice(), more: false, reads: M.reads[cid] || {}, purge_rev: c.purge_rev || 0 };
}
function localPictures(cid) {
  var out = [];
  (M.messages[cid] || []).forEach(function (m) { if (!m.deleted && !m.pending) (m.pics || []).forEach(function (p) { if (!p.removed) out.push({ id: p.id, w: p.w, h: p.h, msg: m.id, from: m.from, ts: m.ts }); }); });
  return { pictures: out };
}
function localSearch(q) {
  var text = (q.q || '').trim().toLowerCase(), res = [];
  M.convs.forEach(function (c) {
    if (q.conv && c.id !== q.conv) return;
    (M.messages[c.id] || []).forEach(function (m) {
      if (m.deleted || m.pending) return;
      if (q.from && m.from !== q.from) return;
      if (text && (m.text || '').toLowerCase().indexOf(text) < 0) return;
      res.push({ conv: c.id, id: m.id, from: m.from, ts: m.ts, text: (m.text || '').slice(0, 300), pics: (m.pics || []).length });
    });
  });
  res.sort(function (a, b) { return b.ts - a.ts; });
  return { results: res.slice(0, 200) };
}
function localSend(body) {
  var cid = uid(), t = Date.now() / 1000;
  var msg = { id: 'local-' + cid, cid: cid, from: M.me.id, ts: t, text: body.text || '', reply_to: body.reply_to || null, reactions: {}, edited: false, deleted: false, pending: true,
    pics: (body.pics || []).map(function (x, i) { return { id: 'local-' + cid + '-' + i, local: x.thumb, w: x.w, h: x.h }; }) };
  (M.messages[body.conv] = M.messages[body.conv] || []).push(msg);
  (M.reads[body.conv] = M.reads[body.conv] || {})[M.me.id] = t;
  OUT.push({ id: cid, op: 'send', body: Object.assign({}, body, { cid: cid }) });
  saveMirror(); saveOutbox(); localChanged(); flushSoon();
  return Promise.resolve({ ok: true, id: msg.id, ts: t });
}
function localOp(op, body) {
  if (op === 'read') {
    if (!mConv(body.conv)) return NET.online ? net(op, body) : Promise.resolve({});
    var r = M.reads[body.conv] = M.reads[body.conv] || {};
    if (body.ts > (r[M.me.id] || 0)) {
      r[M.me.id] = body.ts;
      OUT = OUT.filter(function (x) { return !(x.op === 'read' && x.body.conv === body.conv); });
      OUT.push({ id: uid(), op: 'read', body: body });
    }
  } else if (op === 'conv/pin') {
    var c = mConv(body.id);
    if (!c) return NET.online ? net(op, body) : needNet();
    c.pinned = !!body.value;
    OUT.push({ id: uid(), op: op, body: body });
  } else {
    var f = mMsg(body.id);
    if (!f) return NET.online ? net(op, body) : needNet();
    var m = f.m;
    if (m.pending) {
      var send = OUT.find(function (x) { return x.op === 'send' && x.id === m.cid; });
      if (op === 'msg/delete') { if (kid()) return Promise.reject(new Error('Ask a parent to delete a message.')); M.messages[f.cid] = M.messages[f.cid].filter(function (x) { return x !== m; }); OUT = OUT.filter(function (x) { return x !== send; }); }
      else if (op === 'msg/edit') { m.text = body.text; if (send) send.body.text = body.text; }
      else return Promise.reject(new Error('Wait until this message has been sent.'));
    } else {
      if (op === 'msg/delete' && kid()) return Promise.reject(new Error('Ask a parent to delete a message.'));
      if (op === 'msg/edit' && !canEditMsg(m)) return Promise.reject(new Error(editMins() ? 'Too late to edit (' + editMins() + ' minutes).' : 'Editing is turned off for you.'));
      if (op === 'msg/react') {
        var rr = m.reactions = m.reactions || {}, l = rr[body.emoji] = rr[body.emoji] || [], i = l.indexOf(M.me.id);
        if (i >= 0) l.splice(i, 1); else l.push(M.me.id);
        if (!l.length) delete rr[body.emoji];
      }
      if (op === 'msg/edit') { m.text = body.text; m.edited = true; }
      if (op === 'msg/delete') { m.deleted = true; m.text = ''; m.pics = []; m.reactions = {}; if (m.from !== M.me.id) m.deleted_by = M.me.id; }
      OUT.push({ id: uid(), op: op, body: body });
    }
  }
  saveMirror(); saveOutbox(); localChanged(); flushSoon();
  return Promise.resolve({ ok: true });
}
function localChanged() {
  if (!S || !M || !M.me) return;
  S = buildState();
  renderConvs(); updateTitle();
  if (openId && mConv(openId)) { reloadOpenFromMirror(); renderHeadOnly(); renderMessages(); }
  if (infoOpen) renderInfo();
}
function reloadOpenFromMirror() {
  var old = cache[openId], r = localMessages(openId);
  cache[openId] = { list: r.messages, rev: r.rev, more: false, reads: r.reads, purge: r.purge_rev, newMark: old ? old.newMark : undefined };
}
function removePending(cid) {
  Object.keys(M.messages).forEach(function (k) { M.messages[k] = M.messages[k].filter(function (m) { return !(m.pending && m.cid === cid); }); });
}

// ---- sending what's waiting, then syncing the phone's copy
function flushSoon() { if (NET.online) setTimeout(function () { flushOutbox().then(function (force) { if (force.length) appSync(force); }); }, 30); }
function flushOutbox() {
  if (flushing) return flushing;
  if (!NET.online || !OUT.length || serverMismatch) return Promise.resolve([]);
  var force = [];
  flushing = (function next() {
    if (!OUT.length || !NET.online) return Promise.resolve();
    var it = OUT[0];
    return net(it.op, it.body).then(function (res) {
      OUT.shift(); saveOutbox();
      if (res && res.stripped) toast('While you were offline: ' + res.stripped + ' emoji' + (res.stripped === 1 ? ' was' : 's were') + ' taken out (Simple view limit).');
      return next();
    }, function (e) {
      if (e.status && e.status < 500 && e.status !== 401) {
        OUT.shift(); saveOutbox();
        if (it.op === 'send') { removePending(it.id); toast("A message couldn't be sent: " + e.message, true); }
        else if (e.status === 403 || e.status === 429) toast('While you were offline: ' + e.message, true);
        var f = it.body.conv || (it.body.id && mMsg(it.body.id) ? mMsg(it.body.id).cid : null);
        if (f) force.push(f);
        return next();
      }
      if (!e.status) goOffline('nonet');
      throw e;
    });
  })().then(function () { flushing = null; return force; }, function () { flushing = null; return force; });
  return flushing;
}
function appSync(force) {
  if (!M || !NET.online || serverMismatch) return Promise.resolve();
  if (syncing) return syncing;
  syncing = flushOutbox().then(function (f) {
    var full = (force || []).concat(f || []);
    return net('app/sync?since=' + (M.rev || 0) + (full.length ? '&full=' + full.join(',') : ''));
  }).then(function (r) {
    if (SRV && r.server_id && r.server_id !== SRV.id) { serverMismatch = true; updateNetUI(); return; }
    mergeSync(r);
    if (M.me.role === 'admin') return net('state').then(function (st) { adminExtra = st.conversations.filter(function (c) { return !c.member; }); }).catch(function () {});
    adminExtra = [];
  }).then(function () { syncing = null; NET.syncErr = ''; updateNetUI(); }, function (e) {
    syncing = null;
    if (e && e.netFail) goOffline('nonet');
    else if (e && e.message !== 'Signed out.') { NET.syncErr = (e && e.message) || String(e); updateNetUI(); }
    throw e;
  });
  return syncing;
}
function mergeSync(r) {
  var keep = {}, myId = r.me.id;
  r.convs.forEach(function (c) { keep[c.id] = 1; });
  Object.keys(M.messages).forEach(function (cid) { if (!keep[cid]) { delete M.messages[cid]; delete M.reads[cid]; } });
  r.convs.forEach(function (c) {
    var arrived = r.msgs[c.id] || [], cur = M.messages[c.id] || [];
    var pend = cur.filter(function (m) { return m.pending; });
    if (r.full.indexOf(c.id) >= 0) cur = arrived.slice();
    else {
      cur = cur.filter(function (m) { return !m.pending; });
      arrived.forEach(function (m) { var i = cur.findIndex(function (x) { return x.id === m.id; }); if (i >= 0) cur[i] = m; else cur.push(m); });
    }
    var got = {}; cur.forEach(function (m) { if (m.cid) got[m.cid] = 1; });
    pend.forEach(function (m) { if (!got[m.cid] && OUT.some(function (x) { return x.id === m.cid; })) cur.push(m); });
    cur.sort(function (a, b) { return a.ts - b.ts; });
    M.messages[c.id] = cur;
    var mine = (M.reads[c.id] || {})[myId] || 0;
    M.reads[c.id] = Object.assign({}, r.reads[c.id] || {});
    if (mine > (M.reads[c.id][myId] || 0)) M.reads[c.id][myId] = mine;
  });
  M.convs = r.convs;
  ['rev', 'me', 'people', 'settings', 'admin', 'typing', 'version', 'android', 'unused_warn', 'last_used', 'server_name', 'restored_at', 'my_sounds', 'kid', 'my_reacts', 'mesh', 'mcore', 'radio_catchup'].forEach(function (k) { M[k] = r[k]; });
  M.lastSync = Date.now();
  saveMirror();
  // keep every picture on the phone; drop ones nomad1 no longer has
  var ids = [];
  Object.keys(M.messages).forEach(function (cid) { M.messages[cid].forEach(function (m) { (m.pics || []).forEach(function (p) { if (!p.removed && !p.local) ids.push(p.id); }); }); });
  M.people.forEach(function (p) { if (p.avatar) ids.push(p.avatar); });
  M.convs.forEach(function (c) { if (c.picture) ids.push(c.picture); });
  try { APP.prefetch(JSON.stringify(ids)); } catch (e) {}
}

// ---- live connection
function appPollLoop() {
  var gen = ++pollGen;
  (function loop() {
    if (gen !== pollGen || !tok) return;
    var cs = APP.canSync();
    if (cs !== 'ok') { goOffline(cs); return waitNet(loop, gen); }
    if (serverMismatch) return waitNet(loop, gen, 60000);
    fetch(BASE + '/api/poll?rev=' + lastRev + '&tick=' + lastTick + '&wait=25&t=' + encodeURIComponent(tok)).then(function (r) {
      if (r.status === 401) { signedOut(); throw 'stop'; }
      if (!r.ok) throw new Error('poll ' + r.status);
      return r.json();
    }).then(function (j) {
      if (gen !== pollGen) return;
      var was = NET.online; goOnline(); backoff = 2000;
      var changed = !was || j.rev !== lastRev || j.tick !== lastTick;
      lastTick = j.tick;
      if (!changed) return loop();
      var started = Date.now();
      var next = function () {
        if (gen !== pollGen) return;
        // still behind nomad1 after refreshing (for example sync keeps failing): wait longer each time
        stuck = (lastRev || 0) < j.rev ? Math.min(stuck + 1, 9) : 0;
        var wait = stuck ? Math.min(1000 * Math.pow(2, stuck), 300000) : Math.max(0, 1000 - (Date.now() - started));
        if (wait) { clearTimeout(netTimer); netTimer = setTimeout(function () { if (gen === pollGen) loop(); }, wait); NET.retry = function () { clearTimeout(netTimer); NET.retry = null; stuck = 0; if (gen === pollGen) loop(); }; }
        else loop();
      };
      return refresh().then(next, next);
    }).catch(function (e) { if (e === 'stop') return; goOffline('nonet'); waitNet(loop, gen); });
  })();
}
function waitNet(fn, gen, ms) {
  clearTimeout(netTimer);
  var d = ms || backoff; backoff = Math.min(backoff * 2, 300000);
  NET.retry = function () { clearTimeout(netTimer); backoff = 2000; NET.retry = null; if (gen === pollGen) fn(); };
  netTimer = setTimeout(function () { NET.retry = null; if (gen === pollGen) fn(); }, d);
}
window.NM_net = function () { if (NET.retry) NET.retry(); };
function goOnline() { NET.online = true; NET.why = ''; updateNetUI(); }
function goOffline(why) { var was = NET.online; NET.online = false; NET.why = why || 'nonet'; updateNetUI(); if (was && S && M && M.me) localChanged(); }
function updateNetUI() {
  if (!APP) return;
  var bar = $('#netbar'); if (!bar) return;
  var n = OUT.filter(function (x) { return x.op === 'send'; }).length, txt = '', st = 'ok';
  if (serverMismatch) { st = 'off'; txt = '⚠️ Different server – see ⚙ › This device'; }
  else if (NET.online && NET.syncErr) { st = 'off'; txt = "⚠️ Couldn't sync with nomad1: " + NET.syncErr; }
  else if (NET.online) txt = n ? '🟢 Sending ' + n + ' waiting message' + (n === 1 ? '' : 's') + '…' : '';
  else { st = 'off'; txt = (NET.why === 'nowifi' ? '📶 Waiting for Wi-Fi' : '⚪ Offline – everything you can see is on this phone') + (n ? ' · ' + n + ' message' + (n === 1 ? '' : 's') + ' waiting to send' : ''); }
  setSync(st);
  bar.innerHTML = '';
  bar.classList.toggle('hidden', !txt);
  bar.className = 'netbar' + (txt ? '' : ' hidden') + (st === 'off' ? ' off' : '');
  if (txt && NET.online && NET.syncErr && !serverMismatch) { bar.appendChild(h('span', { text: txt })); bar.appendChild(h('button', { class: 'btn small', text: 'Try again', title: 'Try to sync with nomad1 again now', onclick: function () { NET.syncErr = ''; stuck = 0; if (NET.retry) return NET.retry(); refresh().catch(function () {}); } })); return; }
  if (txt) { bar.appendChild(h('span', { text: txt })); if (!NET.online && !serverMismatch) bar.appendChild(h('button', { class: 'btn small', text: 'Sync now', onclick: function () { if (NET.retry) return NET.retry(); pollLoop(); if (APP.canSync() === 'ok') { goOnline(); refresh().catch(function () {}); } } })); }
}

// ---- start, sign-in and sign-out inside the app
function appBoot() {
  var s = APP.getServer(); SRV = s ? JSON.parse(s) : null;
  if (!SRV) return serverBox(true);
  BASE = SRV.address; window.NM_PICBASE = window.NM_PICBASE || '';
  var last = load('nm_last_' + SRV.id, null), sess = last && appRead(last, 'session.json', null);
  if (sess && sess.token) return appEnter(last, sess.token);
  appShowSignin();
}
function appShowSignin(note) {
  document.title = 'Nomad Messages';
  var root = $('#root'); root.innerHTML = '';
  var box = h('div', { class: 'box' });
  root.appendChild(h('div', { class: 'signin' }, [h('div', { class: 'sh' }, [h('img', { src: 'favicon.svg', alt: '' }), 'N-Messages']), box]));
  box.appendChild(h('div', { class: 'note', text: 'Checking ' + BASE + '…' }));
  fetchJSON(BASE + '/api/public?dev=' + encodeURIComponent(devId()), 6000).then(function (pub) {
    appWrite('server', 'public.json', pub);
    var active = pub.people.map(function (p) { return p.id; });
    var mine = appRead('server', 'persons.json', []);
    mine.forEach(function (pid) { if (active.indexOf(pid) < 0) APP.deletePerson(pid); });   // deleted people: remove their copy
    appWrite('server', 'persons.json', mine.filter(function (pid) { return active.indexOf(pid) >= 0; }));
    draw(pub, true);
  }).catch(function () {
    var pub = appRead('server', 'public.json', null);
    if (!pub) { box.innerHTML = ''; box.appendChild(h('p', { text: "Can't reach " + BASE + '. Connect to your home Wi-Fi the first time.' })); box.appendChild(h('button', { class: 'btn primary', text: 'Try again', onclick: function () { appShowSignin(note); } })); box.appendChild(h('p', {}, [h('button', { class: 'btn', text: '🖥 Server address…', onclick: function () { serverBox(false); } })])); return; }
    draw(pub, false);
  });
  function draw(pub, online) {
    NET.online = online;
    box.innerHTML = '';
    if (pub.setup) { if (online) return setupScreen(box); }
    if (note) box.appendChild(h('div', { class: 'warnbox', text: note }));
    if (!online) box.appendChild(h('div', { class: 'warnbox', text: '⚪ Offline. You can sign in if you have used this phone before.' }));
    var mine = appRead('server', 'persons.json', []);
    var owner = peopleGrid(box, pub, function (p) { if (online) pickPerson(p); else offlinePick(p, pub); }, function (p) { return online || mine.indexOf(p.id) >= 0; });
    box.appendChild(h('div', { class: 'foot', html: (pub.pins_off_all ? '<b>PINs are off</b>' + (pub.keep_admin_pin ? ' (Admins 🔒 still use theirs)' : '') + '.<br>' : '') +
      esc(adminRuleText(pub)) + '<br>' + esc((SRV && SRV.name) || 'Nomad Messages') + ' · ' + esc(BASE) + '<br>N-Messages ' + esc(APP.appVersion()) }));
    if (!owner) box.appendChild(h('p', {}, [h('button', { class: 'btn small', text: '🖥 Server…', title: 'Change the Nomad Messages server address', onclick: function () { serverBox(false); } })]));
  }
}
function offlinePick(p, pub) {
  var d = pub.device || {};
  if (d.locked && d.pid !== p.id) return toast("This device belongs to someone else. Connect to nomad1, then an Admin's PIN is needed.", true);
  var sess = appRead(p.id, 'session.json', null), pin = appRead(p.id, 'pin.json', null);
  if (!sess || !sess.token || !pin) return toast('Sign in once while connected to nomad1. After that it works on this phone offline too.', true);
  var req = pub.pins_off_all ? (pin.role === 'admin' && pub.keep_admin_pin) : !pin.no_pin;
  if (!req) return appEnter(p.id, sess.token);
  if (!pin.hash) return toast('Sign in once while connected to nomad1 to set up your PIN on this phone.', true);
  var key = 'nm_lock_' + p.id, lk = load(key, { n: 0, until: 0 });
  if (lk.until > Date.now()) return toast('Too many wrong PINs. Try again in ' + Math.ceil((lk.until - Date.now()) / 1000) + ' seconds.', true);
  pinPrompt('Hi ' + p.name, 'Type your PIN.', 'Sign in').then(function (v) {
    if (v === null) return;
    if (APP.checkPin(v, pin.salt, pin.hash)) { store(key, { n: 0, until: 0 }); return appEnter(p.id, sess.token); }
    lk.n++;
    if (lk.n >= 5) { lk = { n: 0, until: Date.now() + 60000 }; toast('Wrong PIN 5 times. ' + p.name + ' is locked for 1 minute.', true); }
    else toast('Wrong PIN. ' + (5 - lk.n) + ' tr' + (5 - lk.n === 1 ? 'y' : 'ies') + ' left.', true);
    store(key, lk);
  });
}
function appAfterLogin(pid, token) {
  tok = token;
  return net('app/pin').then(function (pin) {
    appWrite(pin.id, 'pin.json', pin);
    appWrite(pin.id, 'session.json', { token: token });
    var lst = appRead('server', 'persons.json', []);
    if (lst.indexOf(pin.id) < 0) { lst.push(pin.id); appWrite('server', 'persons.json', lst); }
    appEnter(pin.id, token);
  }).catch(fail);
}
function appEnter(pid, token) {
  PID = pid; tok = token; serverMismatch = false;
  store('nm_last_' + SRV.id, pid);
  M = appRead(pid, 'mirror.json', null) || emptyMirror();
  OUT = appRead(pid, 'outbox.json', []) || [];
  var cs = APP.canSync(); NET.online = cs === 'ok'; NET.why = NET.online ? '' : cs;
  APP.setSession(JSON.stringify({ token: token, pid: pid, server: BASE, muted: dev.muted }));
  startApp();
}
function appSignOut(note) {
  try { APP.clearSession(); } catch (e) {}
  if (SRV) localStorage.removeItem('nm_last_' + SRV.id);
  if (M && PID) appWrite(PID, 'mirror.json', M);
  tok = ''; S = null; M = null; PID = null; OUT = []; openId = null; cache = {}; pollGen++;
  appShowSignin(note);
}
function appSignedOut() {
  if (PID) appWrite(PID, 'session.json', '');
  appSignOut('Sign in again to sync. (Your sign-in on nomad1 ended, for example after a restore.) Messages waiting to send are kept.');
}
setInterval(function () {
  if (!APP || !S || !S.settings || !S.settings.auto_signout || kid()) return;
  if (Date.now() - lastAct > S.settings.auto_signout * 60000) appSignOut('Signed out after no activity.');
}, 30000);
function appAfterStart() {
  updateNetUI();
  // Ask once for notifications, then to keep checking in the background.
  try {
    var pm = JSON.parse(APP.perms() || '{}');
    if (!pm.notify && !load('nm_asked_notify', false)) { store('nm_asked_notify', true); APP.askNotify(); }
    else if (!pm.battery && !load('nm_asked_battery', false)) {
      store('nm_asked_battery', true);
      modal('Keep checking for messages', '<p>To show new messages when N-Messages is closed, Android needs to let it keep checking in the background.</p><p>On the next screen tap <b>Allow</b>. (On some phones: <b>Battery › Unrestricted</b>.)</p>',
        [{ text: 'Not now' }, { text: 'Continue', cls: 'primary', click: function (c) { c(); APP.askBattery(); } }], { noFocus: true });
    }
  } catch (e) {}
  if (pendingOpenConv) { openConversation(pendingOpenConv); pendingOpenConv = null; }
  var po = APP.pendingOpen && APP.pendingOpen(); if (po) openConversation(po);
  if (pendingShare || (APP.hasShared && APP.hasShared())) { pendingShare = false; window.NM_shared(); }
}
function appAfterRefresh() {
  updateNetUI();
  try { APP.setMySounds(JSON.stringify(mySounds())); } catch (e) {}
  var bar = $('#updbar'), a = S.android && S.android.apk;
  if (!bar) return;
  if (MAC) { bar.classList.add('hidden'); return; }
  if (a && verNewer(a.version, APP.appVersion())) {
    bar.innerHTML = ''; bar.classList.remove('hidden');
    bar.appendChild(h('span', { text: '⬆️ N-Messages ' + a.version + ' is ready' }));
    bar.appendChild(h('button', { class: 'btn small', text: 'Update', onclick: function () { APP.openUrl(BASE + '/android'); } }));
    bar.appendChild(h('button', { class: 'btn small', text: "What's new", onclick: changelogBox }));
  } else bar.classList.add('hidden');
}
// ---- the phone's notification sound (N-Messages plays it itself, so any sound works)
function soundPicker(cid, title) {
  var cur = JSON.parse(APP.getSound(cid) || '{}'), sel = cur.key || (cid ? 'default' : 'app:ping'), label = cur.label || '';
  var body = h('div', {});
  function opt(key, text) {
    body.appendChild(h('label', { class: 'check', style: 'margin:4px 0' }, [h('input', { type: 'radio', name: 'nmsnd', checked: sel === key, onchange: function () { sel = key; label = text; } }), h('span', { text: text })]));
  }
  function head(t) { body.appendChild(h('div', { class: 'note', style: 'margin-top:10px;font-weight:600', text: t })); }
  if (cid) opt('default', 'Same as this phone');
  head('N-Messages sounds');
  [['app:ping', 'Soft Ping'], ['app:chime', 'Chime'], ['app:pop', 'Pop'], ['app:twotone', 'Two-tone'], ['app:bubble', 'Bubble'], ['app:bell', 'Bell']].forEach(function (x) { opt(x[0], x[1]); });
  if (mySounds().length) { head('🎵 My sounds from nomad1'); mySounds().forEach(function (s) { opt('my:' + s.id, '🎵 ' + s.name); }); }
  head('On this phone');
  if (cur.key && /^(device|file):/.test(cur.key)) opt(cur.key, cur.label);
  body.appendChild(h('p', {}, [h('button', { class: 'btn small', text: MAC ? 'From this Mac…' : 'From this device…', title: MAC ? "Pick one of the Mac's own sounds" : null, onclick: function () { APP.pickDeviceSound(cid); } }), ' ',
    h('button', { class: 'btn small', text: 'Audio file…', onclick: function () { APP.pickAudioFile(cid); } })]));
  opt('silent', 'Silent (notification shows, no sound)');
  if (!MAC) opt('vibrate', 'Vibrate only');
  body.appendChild(h('p', { class: 'note', text: MAC ? 'The sound plays with the notification, so it follows Focus and Do Not Disturb on the Mac, and the Mac\'s alert volume.' : 'N-Messages stays quiet when the phone is in Do Not Disturb or silent mode, and only vibrates in vibrate mode.' }));
  modal('🔔 Notification sound' + (title ? ' — ' + title : ' — this phone'), body, [
    { text: '■ Stop', click: function () { APP.stopSound(); return false; } },
    { text: '▶ Preview', click: function () { APP.previewSound(sel); return false; } },
    { text: 'Save', cls: 'primary', click: function (c) { APP.stopSound(); APP.setSound(cid, sel, label); toast('Saved.'); c(); if (infoOpen) renderInfo(); } }], { noFocus: true, onClose: function () { try { APP.stopSound(); } catch (e) {} } });
}
window.NM_soundPicked = function (cid, label) {
  toast('Sound set: ' + label);
  $$('.overlay').forEach(function (o) { o.remove(); });
  if (infoOpen) renderInfo();
};
// notification tapped / picture shared into the app / Android back button
window.NM_open = function (cid) { if (S) openConversation(cid); else pendingOpenConv = cid; };
window.NM_shared = function () {
  if (!S) { pendingShare = true; return; }
  var arr = []; try { arr = JSON.parse(APP.takeShared() || '[]'); } catch (e) {}
  if (!arr.length) return;
  var body = h('div', {}, [h('p', { text: arr.length === 1 ? 'Send this picture to:' : 'Send these ' + arr.length + ' pictures to:' })]), md;
  S.conversations.filter(function (c) { return c.member; }).sort(function (a, b) { return b.last_ts - a.last_ts; }).forEach(function (c) {
    body.appendChild(h('div', { class: 'pickrow', onclick: function () {
      md.close();
      openConversation(c.id).then(function () {
        return Promise.all(arr.slice(0, MAXPICS).map(function (d) { return fetch(d).then(function (r) { return r.blob(); }).then(function (b) { return new File([b], 'shared.jpg', { type: b.type || 'image/jpeg' }); }); }));
      }).then(addFiles).catch(fail);
    } }, [convAvatar(c, 'sm'), h('b', { text: convTitle(c) })]));
  });
  md = modal('Share to N-Messages', body, null, { noFocus: true });
};
window.NM_back = function () {
  var v = $('.viewer'); if (v) { v.remove(); return true; }
  var ep = $('.epick'); if (ep) { ep.remove(); return true; }
  var ov = $$('.overlay'); if (ov.length) { var x = $('.mh .iconbtn', ov[ov.length - 1]); if (x) x.click(); else ov[ov.length - 1].remove(); return true; }
  var mn = $('.menu'); if (mn) { mn.remove(); return true; }
  if (infoOpen) { toggleInfo(); return true; }
  if (searchMode) { searchMode = null; renderConvs(); return true; }
  var main = $('#main'); if (main && main.classList.contains('inchat')) { closeConversation(); return true; }
  return false;
};

// ---- server address, switching servers, saved servers
function normAddr(a) {
  a = (a || '').trim().replace(/\/+$/, '');
  if (!/^https?:\/\//i.test(a)) a = 'http://' + a;
  var m = /^(https?:\/\/)([^\/:]+)(:\d+)?(.*)$/i.exec(a);
  if (m && !m[3]) a = m[1] + m[2] + ':8580' + m[4];
  return a;
}
function serverBox(first) {
  var inp = h('input', { type: 'text', value: (SRV && SRV.address) || 'http://nomad1:8580', autocapitalize: 'off', autocorrect: 'off', spellcheck: 'false' });
  var msg = h('div', { class: 'err' });
  var body = h('div', {}, [h('p', { html: 'Type the address of <b>Nomad Messages</b> on your Nomad server — its own port, <b>8580</b> — for example <code>http://nomad1:8580</code> or <code>http://192.168.1.50:8580</code>. Not the Nomad home page (port 8080).' }),
    h('div', { class: 'field' }, [inp]), msg]);
  if (!first && SRV) body.appendChild(h('p', { class: 'note', text: APP.getMode() === 'several' ? 'This phone keeps several servers: the current one stays on the phone.' : "This phone keeps one server at a time: switching removes the current server's chats from the phone (they stay on that server)." }));
  var md = modal(first ? 'Server address' : 'Switch server', body, [first ? null : { text: 'Cancel' }, { text: 'Connect', cls: 'primary', click: function () {
    var addr = normAddr(inp.value); inp.value = addr; msg.className = 'note'; msg.textContent = 'Checking ' + addr + '…';
    fetchJSON(addr + '/api/app/hello', 7000).then(function (hl) {
      if (hl.app !== 'nomad-messages') throw new Error('notnm');
      msg.className = 'note'; msg.textContent = '✅ Connected to ' + (hl.name || 'Nomad Messages');
      setTimeout(function () { md.close(); switchTo(addr, hl); }, 500);
    }).catch(function (e) {
      msg.className = 'err';
      if (/:8080\b/.test(addr) || e.message === 'notnm' || e.status) msg.textContent = "❌ That's not Nomad Messages — use the Nomad Messages port (8580), not the Nomad home page (8080).";
      else msg.textContent = '❌ Nothing answered at that address — check the server name, that the phone is on your home Wi-Fi, and that Nomad Messages is running.';
    });
    return false;
  } }].filter(Boolean), { sticky: first, noFocus: true });
}
function switchTo(addr, hl) {
  var cur = SRV;
  var go = function () {
    var mode = APP.getMode();
    APP.setServer(JSON.stringify({ id: hl.server_id, address: addr, name: hl.name || 'Nomad Messages' }));
    if (cur && cur.id !== hl.server_id && mode !== 'several') APP.removeServer(cur.id);
    try { APP.clearSession(); } catch (e) {}
    location.reload();
  };
  if (cur && cur.id === hl.server_id) { cur.address = addr; cur.name = hl.name || cur.name; APP.setServer(JSON.stringify(cur)); location.reload(); return; }
  if (!cur || APP.getMode() === 'several') return go();
  var info = JSON.parse(APP.servers() || '[]').find(function (s) { return s.id === cur.id; }) || {};
  var waiting = info.waiting || 0;
  if (waiting) {
    modal('Messages waiting', '<p><b>' + waiting + '</b> message' + (waiting === 1 ? ' is' : 's are') + ' still waiting to send to ' + esc(cur.name || cur.address) + '.</p><p class="note">This phone keeps one server at a time, so switching removes them.</p>',
      [{ text: 'Cancel' },
       NET.online && tok ? { text: 'Send them first, then switch', cls: 'primary', click: function (c) { c(); flushOutbox().then(function () { if (OUT.some(function (x) { return x.op === 'send'; })) toast('Some messages still could not be sent.', true); else go(); }); } } : null,
       { text: 'Switch anyway (lose them)', cls: 'danger', click: function (c) { c(); go(); } }].filter(Boolean));
  } else {
    confirmBox('Switch server?', 'This phone keeps one server at a time. <b>' + esc(cur.name || cur.address) + "</b>'s chats will be removed from this phone. They stay on that server, and switching back downloads them again.", 'Switch').then(function (ok) { if (ok) go(); });
  }
}
function macDeviceSettings(p) {
  var li = h('input', { type: 'checkbox', checked: APP.getLoginItem(), title: 'Open N-Messages by itself (in the menu bar) when you log in, so notifications come without opening it', onchange: function (e) {
    var r = APP.setLoginItem(e.target.checked); if (r && r !== 'ok') { toast(r, true); e.target.checked = APP.getLoginItem(); }
  } });
  p.appendChild(h('label', { class: 'check', title: li.title }, [li, h('div', {}, [h('div', { text: 'Start N-Messages when I log in to this Mac' }), h('div', { class: 'note', text: 'Closing the window keeps N-Messages running in the menu bar (💬), so notifications keep coming. Quit it from the 💬 menu.' })])]));
  var pm = JSON.parse(APP.perms() || '{}');
  p.appendChild(h('div', { class: 'field' }, [h('label', { text: 'Mac notifications' }),
    h('div', { class: 'irow' }, [h('label', { text: (pm.notify ? '✅' : '⚠️') + ' Notifications' }), pm.notify ? null : h('button', { class: 'btn small', text: 'Allow…', title: 'Ask the Mac to allow N-Messages notifications', onclick: function () { APP.askNotify(); } })]),
    h('button', { class: 'btn small', text: 'Open Mac notification settings…', title: "The Mac's own settings for N-Messages notifications (banners, previews, Focus)", onclick: function () { APP.soundSettings('', ''); } }),
    h('div', { class: 'note', text: 'Banners or alerts, message previews and Focus are set there. The sound itself is chosen above (🔔 Notification sound).' })]));
  var stg = JSON.parse(APP.storage() || '{}');
  p.appendChild(h('div', { class: 'field' }, [h('label', { text: 'On this Mac' }), h('div', { class: 'note', text: (M ? Object.keys(M.messages).length : 0) + ' conversations, ' + (M ? Object.keys(M.messages).reduce(function (n, k) { return n + M.messages[k].length; }, 0) : 0) + ' messages, ' + (stg.pics || 0) + ' pictures · ' + fmtSize(stg.bytes || 0) + ' used' })]));
}
function appDeviceSettings(p) {
  p.appendChild(h('h3', { text: '📱 This phone (N-Messages)', style: 'margin-top:18px' }));
  var sync = M && M.lastSync ? 'last sync ' + shortWhen(M.lastSync / 1000) : 'not synced yet';
  var st = serverMismatch ? '⚠️ Different server answered' : NET.online ? '🟢 Connected' : NET.why === 'nowifi' ? '📶 Waiting for Wi-Fi' : '⚪ Offline';
  p.appendChild(h('div', { class: 'field' }, [h('label', { text: '🖥 Server' }), h('div', { html: '<b>' + esc((SRV && SRV.name) || 'Nomad Messages') + '</b> · ' + esc(BASE) + '<br>' + st + ' · ' + sync }),
    kid() ? null : h('button', { class: 'btn small', style: 'margin-top:6px', text: 'Switch…', title: 'Connect this phone to a different Nomad Messages server', onclick: function () { serverBox(false); } })]));
  if (serverMismatch) p.appendChild(h('div', { class: 'warnbox', text: 'A different Nomad Messages server answered at this address (for example nomad1 was set up again from scratch). Nothing is sent to it. If it is the server you want, use Switch… with its address.' }));
  var mode = APP.getMode();
  if (kid()) mode = 'kid';
  var one = h('input', { type: 'radio', name: 'srvmode', checked: mode !== 'several', onchange: function () { APP.setMode('one'); } });
  var sev = h('input', { type: 'radio', name: 'srvmode', checked: mode === 'several', onchange: function () { APP.setMode('several'); } });
  if (mode !== 'kid') p.appendChild(h('div', { class: 'field' }, [h('label', {}, ['When switching servers ', helpLink('android')]),
    h('label', { class: 'check' }, [one, h('div', {}, [h('div', { text: 'One server at a time' }), h('div', { class: 'note', text: "Switching removes the old server's chats from this phone (they stay on that server)." })])]),
    h('label', { class: 'check' }, [sev, h('div', {}, [h('div', { text: 'Keep several servers on this phone' }), h('div', { class: 'note', text: 'Each server is kept separately; only the current one syncs and notifies.' })])])]));
  var list = JSON.parse(APP.servers() || '[]');
  if (mode !== 'kid' && (list.length > 1 || mode === 'several')) {
    var box = h('div', { class: 'field' }, [h('label', { text: 'Saved servers on this phone' })]);
    list.forEach(function (s) {
      box.appendChild(h('div', { class: 'pickrow', style: 'cursor:default' }, [h('div', { style: 'flex:1' }, [h('b', { text: (s.name || 'Nomad Messages') + (s.current ? ' (current)' : '') }),
        h('div', { class: 'note', text: s.address + ' · ' + fmtSize(s.bytes || 0) + ' · ' + (s.lastSync ? 'last sync ' + shortWhen(s.lastSync / 1000) : 'never synced') + (s.waiting ? ' · ' + s.waiting + ' waiting' : '') })]),
        s.current ? null : h('button', { class: 'btn small', text: 'Switch to', onclick: function () { APP.setServer(JSON.stringify({ id: s.id, address: s.address, name: s.name })); try { APP.clearSession(); } catch (e) {} location.reload(); } }),
        s.current ? null : h('button', { class: 'btn small', text: '🗑 Remove from this phone', onclick: function () {
          confirmBox('Remove from this phone?', 'Remove <b>' + esc(s.name || s.address) + '</b> (' + fmtSize(s.bytes || 0) + ') from this phone? Your messages stay on that server.' + (s.waiting ? ' <b>' + s.waiting + ' message' + (s.waiting === 1 ? '' : 's') + ' waiting to send will be lost.</b>' : ''), 'Remove', 'danger').then(function (ok) { if (ok) { APP.removeServer(s.id); toast('Removed from this phone.'); openSettings('device'); $$('.overlay')[0].remove(); } });
        } })]));
    });
    box.appendChild(h('div', { class: 'note', text: "The server you're using now can't be removed; switch to another one first." }));
    p.appendChild(box);
  }
  if (MAC) { macDeviceSettings(p); return; }
  p.appendChild(h('label', { class: 'check' }, [h('input', { type: 'checkbox', checked: APP.wifiOnly(), onchange: function (e) { APP.setWifiOnly(e.target.checked); if (NET.retry) NET.retry(); } }),
    h('div', {}, [h('div', {}, ['Sync only on Wi-Fi ', helpLink('android')]), h('div', { class: 'note', text: "On mobile data the phone doesn't contact nomad1; it works offline and syncs when it's back on Wi-Fi." })])]));
  var pm = JSON.parse(APP.perms() || '{}');
  p.appendChild(h('div', { class: 'field' }, [h('label', { text: 'Android permissions' }),
    h('div', { class: 'irow' }, [h('label', { text: (pm.notify ? '✅' : '⚠️') + ' Notifications' }), pm.notify ? null : h('button', { class: 'btn small', text: 'Allow…', onclick: function () { APP.askNotify(); } })]),
    h('div', { class: 'irow' }, [h('label', { text: (pm.battery ? '✅' : '⚠️') + ' Keep checking in the background (battery: Unrestricted)' }), pm.battery ? null : h('button', { class: 'btn small', text: 'Allow…', onclick: function () { APP.askBattery(); } })])]));
  p.appendChild(h('div', { class: 'field' }, [h('label', { text: 'Android notification settings' }), h('button', { class: 'btn small', text: 'Open Android notification settings…', onclick: function () { APP.soundSettings('', ''); } }),
    h('div', { class: 'note', text: "For importance, the lock screen and Do Not Disturb. The sound itself is chosen above (🔔 Notification sound)." })]));
  var stg = JSON.parse(APP.storage() || '{}');
  p.appendChild(h('div', { class: 'field' }, [h('label', { text: 'On this phone' }), h('div', { class: 'note', text: (M ? Object.keys(M.messages).length : 0) + ' conversations, ' + (M ? Object.keys(M.messages).reduce(function (n, k) { return n + M.messages[k].length; }, 0) : 0) + ' messages, ' + (stg.pics || 0) + ' pictures · ' + fmtSize(stg.bytes || 0) + ' used' })]));
}

// ---------------------------------------------------------------- start
if (APP) appBoot();
else if (tok) {
  fetch('/api/state', { headers: { 'X-Token': tok } }).then(function (r) { if (r.ok) startApp(); else { tok = ''; store('nm_token', ''); showSignin(); } }).catch(function () { showSignin(); });
} else showSignin();
})();
