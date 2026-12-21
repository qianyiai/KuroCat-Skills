/**
 * Dual-Cat Chat Log (双猫聊天记录 · KCS-DUAL-CHATLOG)
 * KuroCat Skills API v3.1 · visit.coop + pet.meta + pet.react + storage.local
 *
 * 一个给双猫串门好友用的聊天记录本：
 * - 双方都装了这个技能后，在面板底部输入文字发送，两边的面板会同步出现同一条记录，
 *   不再像头顶气泡那样几秒就消失；记录存在本机隔离存储里，重启后仍在（最多 160 条）。
 * - 发送时可顺手在双猫头顶弹出气泡（气泡仍由宿主按原有规则自动消失）。
 * - 陌生人房间不发送自由文字，只提供官方预设短语气泡 + 加好友入口；
 *   互加好友（freeChatUnlocked）后自动解锁自由文字聊天与记录。
 * - 面板顶部显示双方真实 2D/3D 头像与昵称；支持一键邀请当前串门好友（对方未安装会自动弹一键安装）。
 */
(function () {
  'use strict';

  var SDK = typeof window.KuroSkill !== 'undefined' ? window.KuroSkill : null;

  var STORAGE_KEY = 'kuro_dual_chat_log_v1';
  var MAX_ENTRIES = 160;
  var MAX_TEXT_LEN = 120;
  var INVITE_META = { mode: 'chatlog1' };

  var state = {
    meta: null,
    room: null,
    history: [],
    presets: [],
    waitingInvite: false,
    bubbleEnabled: true,
    clearArmed: false,
    clearTimer: 0,
    noteTimer: 0,
    sending: false,
    lastReactAt: 0,
    lastBubbleAt: 0
  };

  var ui = {};

  function $(id) {
    return document.getElementById(id);
  }

  function collectUi() {
    ui.sub = $('dcl-sub');
    ui.status = $('dcl-status');
    ui.inviteBtn = $('dcl-invite-btn');
    ui.friendBtn = $('dcl-friend-btn');
    ui.clearBtn = $('dcl-clear-btn');
    ui.inviteBanner = $('dcl-invite-banner');
    ui.inviteText = $('dcl-invite-text');
    ui.inviteAccept = $('dcl-invite-accept');
    ui.inviteDecline = $('dcl-invite-decline');
    ui.selfAvatar = $('dcl-self-avatar');
    ui.selfFallback = $('dcl-self-fallback');
    ui.selfNick = $('dcl-self-nick');
    ui.peerAvatar = $('dcl-peer-avatar');
    ui.peerFallback = $('dcl-peer-fallback');
    ui.peerNick = $('dcl-peer-nick');
    ui.log = $('dcl-log');
    ui.empty = $('dcl-empty');
    ui.strangerTip = $('dcl-stranger-tip');
    ui.presets = $('dcl-presets');
    ui.freeRow = $('dcl-free-row');
    ui.input = $('dcl-input');
    ui.sendBtn = $('dcl-send-btn');
    ui.idleTip = $('dcl-idle-tip');
    ui.bubbleToggle = $('dcl-bubble-toggle');
    ui.count = $('dcl-count');
    ui.note = $('dcl-note');
  }

  /* ───────────────────── 小工具 ───────────────────── */

  function pad2(n) {
    return n < 10 ? '0' + n : '' + n;
  }

  function cleanText(raw, max) {
    if (typeof raw !== 'string') return '';
    return raw.replace(/\s+/g, ' ').trim().slice(0, max);
  }

  function errMsg(err) {
    if (!err) return '未知错误';
    if (typeof err === 'string') return err;
    return err.msg || err.message || err.code || '操作失败';
  }

  function fmtTime(ts) {
    var d = new Date(ts);
    if (isNaN(d.getTime())) return '';
    var now = new Date();
    var hm = pad2(d.getHours()) + ':' + pad2(d.getMinutes());
    if (
      d.getFullYear() === now.getFullYear() &&
      d.getMonth() === now.getMonth() &&
      d.getDate() === now.getDate()
    ) {
      return hm;
    }
    return pad2(d.getMonth() + 1) + '-' + pad2(d.getDate()) + ' ' + hm;
  }

  function peerLabel() {
    var r = state.room;
    if (r && r.peer && typeof r.peer.nick === 'string' && r.peer.nick.trim()) {
      return r.peer.nick.trim().slice(0, 16);
    }
    return '好友';
  }

  function toast(text, ms) {
    if (!ui.note) return;
    ui.note.textContent = String(text);
    ui.note.classList.remove('hidden');
    if (state.noteTimer) window.clearTimeout(state.noteTimer);
    state.noteTimer = window.setTimeout(function () {
      ui.note.classList.add('hidden');
      state.noteTimer = 0;
    }, ms || 2600);
  }

  function react(action) {
    if (!SDK || !SDK.pet || typeof SDK.pet.react !== 'function') return;
    var now = Date.now();
    if (now - state.lastReactAt < 1300) return;
    state.lastReactAt = now;
    try {
      Promise.resolve(SDK.pet.react(action, { durationMs: 1800 })).catch(function () {});
    } catch (_e) {
      // ignore host bridge errors
    }
  }

  /* ───────────────────── 头像与房间状态 ───────────────────── */

  function setAvatar(imgEl, fbEl, url) {
    if (!imgEl || !fbEl) return;
    if (typeof url === 'string' && url.indexOf('data:image/') === 0) {
      imgEl.src = url;
      imgEl.classList.remove('hidden');
      fbEl.classList.add('hidden');
    } else {
      imgEl.removeAttribute('src');
      imgEl.classList.add('hidden');
      fbEl.classList.remove('hidden');
    }
  }

  function renderPeers() {
    var m = state.meta || {};
    var r = state.room;
    var selfNick =
      (r && r.self && typeof r.self.nick === 'string' && r.self.nick.trim()) ||
      (typeof m.name === 'string' && m.name.trim()) ||
      '我的猫猫';
    var selfAvatar = (r && r.self && r.self.avatarDataUrl) || m.avatarDataUrl;
    if (ui.selfNick) ui.selfNick.textContent = selfNick.slice(0, 16);
    setAvatar(ui.selfAvatar, ui.selfFallback, selfAvatar);

    var peerNick = '等待好友…';
    var peerAvatar = '';
    if (r && r.peer) {
      peerNick = (typeof r.peer.nick === 'string' && r.peer.nick.trim()) || '好友猫';
      peerAvatar = r.peer.avatarDataUrl;
    }
    if (ui.peerNick) ui.peerNick.textContent = peerNick.slice(0, 16);
    setAvatar(ui.peerAvatar, ui.peerFallback, peerAvatar);
  }

  function renderRoomState() {
    var room = state.room;
    var inRoom = !!room;
    var free = !!(room && room.freeChatUnlocked);

    if (ui.status) {
      ui.status.className = 'dcl-status ' + (!inRoom ? 'off' : free ? 'free' : 'stranger');
      ui.status.textContent = !inRoom
        ? '未进入串门'
        : free
          ? '好友 · 可自由聊'
          : '陌生人 · 仅预设气泡';
    }

    if (ui.sub) {
      ui.sub.textContent = !inRoom
        ? '串门好友之间说过的文字，都会留在这里'
        : free
          ? '和 ' + peerLabel() + ' 的文字聊天会同步记录在两边'
          : '互加好友后即可自由打字并保存聊天记录';
    }

    if (ui.inviteBtn) {
      ui.inviteBtn.disabled = !inRoom;
      if (!inRoom) {
        ui.inviteBtn.textContent = '💌 邀请好友一起记';
        ui.inviteBtn.title = '先进入串门房间（联机 → 好友 → 敲门 或 盲盒匹配）才能邀请';
      } else if (state.waitingInvite) {
        ui.inviteBtn.textContent = '⏳ 取消邀请';
        ui.inviteBtn.title = '点击取消本次邀请';
      } else {
        ui.inviteBtn.textContent = '💌 邀请好友一起记';
        ui.inviteBtn.title = '邀请当前串门好友一起用「双猫聊天记录」；对方没装时会自动弹一键安全安装卡';
      }
    }

    if (ui.friendBtn) {
      var fs = room ? room.friendState : '';
      var showFriend = inRoom && fs !== 'friends';
      ui.friendBtn.classList.toggle('hidden', !showFriend);
      ui.friendBtn.hidden = !showFriend;
      ui.friendBtn.disabled = false;
      if (showFriend) {
        if (fs === 'sent') {
          ui.friendBtn.textContent = '⏳ 好友申请待同意';
          ui.friendBtn.disabled = true;
          ui.friendBtn.title = '已发送好友申请，等待对方同意';
        } else if (fs === 'received') {
          ui.friendBtn.textContent = '⭐ 同意好友申请';
          ui.friendBtn.title = '同意后互加好友，解锁自由文字聊天与记录';
        } else if (fs === 'declined') {
          ui.friendBtn.textContent = '⭐ 再申请加好友';
          ui.friendBtn.title = '重新向对方发送好友申请';
        } else {
          ui.friendBtn.textContent = '⭐ 加为好友';
          ui.friendBtn.title = '互加好友后解锁自由打字聊天';
        }
      }
    }

    var showFree = inRoom && free;
    var showStranger = inRoom && !free;
    if (ui.freeRow) ui.freeRow.classList.toggle('hidden', !showFree);
    if (ui.strangerTip) ui.strangerTip.classList.toggle('hidden', !showStranger);
    if (ui.presets) ui.presets.classList.toggle('hidden', !showStranger);
    if (ui.idleTip) ui.idleTip.classList.toggle('hidden', inRoom);
    if (ui.input) ui.input.disabled = !showFree;
    if (ui.sendBtn) ui.sendBtn.disabled = !showFree || state.sending;
  }

  /* ───────────────────── 预设短语（陌生人模式） ───────────────────── */

  function sendPreset(presetId) {
    if (!presetId) return;
    if (!SDK || !SDK.visit || typeof SDK.visit.sendBubble !== 'function') {
      toast('当前宿主暂不支持发送预设气泡');
      return;
    }
    if (!state.room || state.room.freeChatUnlocked) return;
    try {
      Promise.resolve(SDK.visit.sendBubble({ presetId: presetId }))
        .then(function (res) {
          if (res && res.ok === false && res.throttled) {
            toast('气泡发得太快啦，等一小下再发～');
          }
        })
        .catch(function (err) {
          toast('发送失败：' + errMsg(err));
        });
    } catch (err) {
      toast('发送失败：' + errMsg(err));
    }
  }

  function renderPresets() {
    var box = ui.presets;
    if (!box) return;
    box.textContent = '';
    var list = Array.isArray(state.presets) ? state.presets : [];
    for (var i = 0; i < list.length; i++) {
      var p = list[i];
      if (!p || typeof p.id !== 'string' || !p.id) continue;
      var chip = document.createElement('button');
      chip.type = 'button';
      chip.className = 'dcl-chip';
      chip.textContent =
        (p.emoji ? p.emoji + ' ' : '') + (p.shortLabel || p.text || p.id);
      chip.title = (p.text || p.id) + '（预设气泡只弹头顶，不计入聊天记录）';
      (function (pid) {
        chip.addEventListener('click', function () {
          sendPreset(pid);
        });
      })(p.id);
      box.appendChild(chip);
    }
  }

  /* ───────────────────── 聊天记录渲染与存储 ───────────────────── */

  function renderLog(forceBottom) {
    var log = ui.log;
    if (!log) return;
    var nearBottom = log.scrollHeight - log.scrollTop - log.clientHeight < 60;
    log.textContent = '';

    for (var i = 0; i < state.history.length; i++) {
      var item = state.history[i];
      var row = document.createElement('div');
      row.className = 'dcl-item ' + (item.f === 'me' ? 'me' : 'peer');

      var meta = document.createElement('div');
      meta.className = 'dcl-meta';
      var from = document.createElement('span');
      from.className = 'dcl-from';
      from.textContent = item.f === 'me' ? '🐾 我' : '🐈 ' + (item.peer || '好友');
      var tm = document.createElement('span');
      tm.className = 'dcl-time';
      tm.textContent = fmtTime(item.ts);
      meta.appendChild(from);
      meta.appendChild(tm);

      var bubble = document.createElement('div');
      bubble.className = 'dcl-bubble';
      bubble.textContent = item.s;

      row.appendChild(meta);
      row.appendChild(bubble);
      log.appendChild(row);
    }

    if (ui.empty) ui.empty.classList.toggle('hidden', state.history.length > 0);
    if (ui.count) ui.count.textContent = '已记录 ' + state.history.length + ' 条 · 仅存本机';
    if (forceBottom || nearBottom) log.scrollTop = log.scrollHeight;
  }

  function pushEntry(entry, scrollBottom) {
    state.history.push(entry);
    if (state.history.length > MAX_ENTRIES) {
      state.history.splice(0, state.history.length - MAX_ENTRIES);
    }
    renderLog(scrollBottom !== false);
    saveHistory();
  }

  var saveTimer = 0;
  function saveHistory() {
    if (!SDK || !SDK.storage || typeof SDK.storage.set !== 'function') return;
    if (saveTimer) window.clearTimeout(saveTimer);
    saveTimer = window.setTimeout(function () {
      saveTimer = 0;
      try {
        var payload = {
          v: 1,
          bubble: state.bubbleEnabled ? 1 : 0,
          entries: state.history.slice(-MAX_ENTRIES)
        };
        Promise.resolve(SDK.storage.set(STORAGE_KEY, payload)).catch(function () {});
      } catch (_e) {
        // ignore storage errors
      }
    }, 200);
  }

  async function loadHistory() {
    if (!SDK || !SDK.storage || typeof SDK.storage.get !== 'function') return;
    var saved = null;
    try {
      saved = await SDK.storage.get(STORAGE_KEY);
    } catch (_e) {
      saved = null;
    }
    if (!saved || typeof saved !== 'object') return;
    if (saved.bubble === 0) state.bubbleEnabled = false;
    if (!Array.isArray(saved.entries)) return;
    var arr = [];
    for (var i = 0; i < saved.entries.length; i++) {
      var e = saved.entries[i];
      if (!e || typeof e !== 'object') continue;
      var txt = cleanText(e.s, MAX_TEXT_LEN);
      if (!txt) continue;
      var ts =
        typeof e.ts === 'number' && isFinite(e.ts) && e.ts > 0 ? Math.round(e.ts) : Date.now();
      arr.push({
        id: typeof e.id === 'string' ? e.id.slice(0, 32) : '',
        f: e.f === 'me' ? 'me' : 'peer',
        s: txt,
        ts: ts,
        peer: cleanText(e.peer || '好友', 16) || '好友'
      });
    }
    state.history = arr.slice(-MAX_ENTRIES);
  }

  /* ───────────────────── 发送 / 接收 ───────────────────── */

  function sendCurrent() {
    if (state.sending) return;
    if (!SDK || !SDK.visit || typeof SDK.visit.send !== 'function') {
      toast('联机接口暂不可用');
      return;
    }
    var room = state.room;
    if (!room) {
      toast('请先进入串门房间再聊天~');
      return;
    }
    if (!room.freeChatUnlocked) {
      toast('陌生人阶段请用上方预设气泡，互加好友后就能自由打字啦');
      return;
    }
    var text = cleanText(ui.input ? ui.input.value : '', MAX_TEXT_LEN);
    if (!text) return;

    var ts = Date.now();
    var id = 'c' + ts.toString(36) + '-' + Math.floor(Math.random() * 1e6).toString(36);
    state.sending = true;
    if (ui.sendBtn) ui.sendBtn.disabled = true;

    var pending;
    try {
      pending = SDK.visit.send({ t: 'chat', i: id, s: text, ts: ts });
    } catch (err) {
      state.sending = false;
      if (ui.sendBtn) ui.sendBtn.disabled = false;
      toast('发送失败：' + errMsg(err));
      return;
    }

    Promise.resolve(pending)
      .then(function () {
        state.sending = false;
        if (ui.sendBtn) ui.sendBtn.disabled = false;
        if (ui.input) {
          ui.input.value = '';
          ui.input.focus();
        }
        pushEntry({ id: id, f: 'me', s: text, ts: ts, peer: peerLabel() }, true);
        react('happy');

        if (state.bubbleEnabled && typeof SDK.visit.sendBubble === 'function') {
          var now = Date.now();
          if (now - state.lastBubbleAt >= 1250) {
            state.lastBubbleAt = now;
            try {
              Promise.resolve(SDK.visit.sendBubble({ text: text.slice(0, 80) })).catch(function () {});
            } catch (_e) {
              // ignore bubble errors, the log entry is already saved
            }
          }
        }
      })
      .catch(function (err) {
        state.sending = false;
        if (ui.sendBtn) ui.sendBtn.disabled = false;
        toast('发送失败：' + errMsg(err));
      });
  }

  function onPeerMsg(payload) {
    if (!payload || typeof payload !== 'object') return;
    if (payload.t !== 'chat') return;
    if (!state.room || !state.room.freeChatUnlocked) return;
    var text = cleanText(payload.s, MAX_TEXT_LEN);
    if (!text) return;

    var id = typeof payload.i === 'string' ? payload.i.slice(0, 32) : '';
    if (id) {
      for (var i = 0; i < state.history.length; i++) {
        if (state.history[i].id === id) return;
      }
    }
    var ts =
      typeof payload.ts === 'number' &&
      isFinite(payload.ts) &&
      payload.ts > 1500000000000 &&
      payload.ts < 4102444800000
        ? Math.round(payload.ts)
        : Date.now();
    pushEntry(
      {
        id: id || 'p-' + ts.toString(36) + '-' + Math.floor(Math.random() * 1e6).toString(36),
        f: 'peer',
        s: text,
        ts: ts,
        peer: peerLabel()
      },
      true
    );
    react('happy');
  }

  /* ───────────────────── 邀请 / 加好友 / 清空 ───────────────────── */

  function showInviteBanner(show) {
    if (!ui.inviteBanner) return;
    ui.inviteBanner.classList.toggle('hidden', !show);
  }

  function onInviteClick() {
    if (!SDK || !SDK.visit) return;
    if (!state.room) {
      toast('请先进入串门房间再邀请好友~');
      return;
    }
    if (state.waitingInvite) {
      state.waitingInvite = false;
      renderRoomState();
      try {
        Promise.resolve(SDK.visit.cancelInvite()).catch(function () {});
      } catch (_e) {
        // ignore
      }
      toast('已取消邀请');
      return;
    }
    state.waitingInvite = true;
    renderRoomState();
    try {
      Promise.resolve(SDK.visit.invite(INVITE_META))
        .then(function () {
          toast('💌 已向好友发出邀请，等对方一起加入记录本…');
        })
        .catch(function (err) {
          state.waitingInvite = false;
          renderRoomState();
          toast('邀请失败：' + errMsg(err));
        });
    } catch (err) {
      state.waitingInvite = false;
      renderRoomState();
      toast('邀请失败：' + errMsg(err));
    }
  }

  function onFriendClick() {
    var room = state.room;
    if (!room || !SDK || !SDK.visit) return;
    var fs = room.friendState;
    if (fs === 'sent') return;
    var pending;
    try {
      pending =
        fs === 'received'
          ? SDK.visit.acceptFriend()
          : SDK.visit.requestFriend();
    } catch (err) {
      toast('操作失败：' + errMsg(err));
      return;
    }
    Promise.resolve(pending)
      .then(function () {
        toast(
          fs === 'received'
            ? '🎉 已同意好友申请，可以自由打字并保存聊天记录啦！'
            : '⭐ 已发送好友申请，等对方同意即可自由聊天~'
        );
      })
      .catch(function (err) {
        toast('操作失败：' + errMsg(err));
      });
  }

  function disarmClear() {
    state.clearArmed = false;
    if (state.clearTimer) {
      window.clearTimeout(state.clearTimer);
      state.clearTimer = 0;
    }
    if (ui.clearBtn) {
      ui.clearBtn.textContent = '🧹 清空';
      ui.clearBtn.classList.remove('armed');
    }
  }

  function onClearClick() {
    if (!state.history.length) {
      toast('本机还没有聊天记录哦~');
      return;
    }
    if (!state.clearArmed) {
      state.clearArmed = true;
      if (ui.clearBtn) {
        ui.clearBtn.textContent = '⚠️ 再点一次确认清空';
        ui.clearBtn.classList.add('armed');
      }
      state.clearTimer = window.setTimeout(disarmClear, 3000);
      return;
    }
    disarmClear();
    state.history = [];
    renderLog(true);
    saveHistory();
    toast('已清空本机聊天记录');
  }

  /* ───────────────────── 宿主事件与启动 ───────────────────── */

  function bindSdkEvents() {
    if (!SDK) return;

    if (typeof SDK.on === 'function') {
      SDK.on('pet-changed', function (meta) {
        if (meta && typeof meta === 'object') {
          state.meta = meta;
          renderPeers();
        }
      });
    }

    if (SDK.visit && typeof SDK.visit.on === 'function') {
      SDK.visit.on('roomChanged', function (nextRoom) {
        state.room = nextRoom || null;
        if (!state.room) {
          state.waitingInvite = false;
          showInviteBanner(false);
        }
        renderPeers();
        renderRoomState();
      });

      SDK.visit.on('invite', function () {
        if (ui.inviteText) {
          ui.inviteText.textContent = '💌 ' + peerLabel() + ' 邀请你一起用「双猫聊天记录」！';
        }
        showInviteBanner(true);
      });

      SDK.visit.on('inviteReply', function (ev) {
        state.waitingInvite = false;
        renderRoomState();
        if (ev && ev.accept) {
          toast('🎉 好友接受了邀请，一起来记录聊天吧！');
          react('happy');
        } else {
          toast('😅 好友暂时没接受邀请');
        }
      });

      SDK.visit.on('inviteCancel', function () {
        showInviteBanner(false);
        toast('好友取消了邀请');
      });

      SDK.visit.on('msg', onPeerMsg);

      SDK.visit.on('exit', function () {
        toast('🚪 好友离开了串门房间');
      });

      SDK.visit.on('error', function (err) {
        toast('⚠️ ' + (err && (err.msg || err.code || err.message) ? err.msg || err.code || err.message : '联机提示'));
      });
    }
  }

  function bindDom() {
    collectUi();

    if (ui.inviteBtn) ui.inviteBtn.addEventListener('click', onInviteClick);
    if (ui.friendBtn) ui.friendBtn.addEventListener('click', onFriendClick);
    if (ui.clearBtn) ui.clearBtn.addEventListener('click', onClearClick);
    if (ui.sendBtn) ui.sendBtn.addEventListener('click', sendCurrent);

    if (ui.input) {
      ui.input.addEventListener('keydown', function (e) {
        if (e.key === 'Enter' && !e.isComposing) {
          e.preventDefault();
          sendCurrent();
        }
      });
    }

    if (ui.bubbleToggle) {
      ui.bubbleToggle.checked = state.bubbleEnabled;
      ui.bubbleToggle.addEventListener('change', function () {
        state.bubbleEnabled = !!ui.bubbleToggle.checked;
        saveHistory();
      });
    }

    if (ui.inviteAccept) {
      ui.inviteAccept.addEventListener('click', function () {
        showInviteBanner(false);
        if (!SDK || !SDK.visit || typeof SDK.visit.acceptInvite !== 'function') return;
        try {
          Promise.resolve(SDK.visit.acceptInvite())
            .then(function () {
              toast('🎉 已接受邀请，一起来记聊天记录吧！');
              react('happy');
            })
            .catch(function (err) {
              toast('加入失败：' + errMsg(err));
            });
        } catch (err) {
          toast('加入失败：' + errMsg(err));
        }
      });
    }

    if (ui.inviteDecline) {
      ui.inviteDecline.addEventListener('click', function () {
        showInviteBanner(false);
        if (!SDK || !SDK.visit || typeof SDK.visit.declineInvite !== 'function') return;
        try {
          Promise.resolve(SDK.visit.declineInvite()).catch(function () {});
        } catch (_e) {
          // ignore
        }
      });
    }

    if (ui.selfAvatar) {
      ui.selfAvatar.addEventListener('error', function () {
        ui.selfAvatar.classList.add('hidden');
        if (ui.selfFallback) ui.selfFallback.classList.remove('hidden');
      });
    }
    if (ui.peerAvatar) {
      ui.peerAvatar.addEventListener('error', function () {
        ui.peerAvatar.classList.add('hidden');
        if (ui.peerFallback) ui.peerFallback.classList.remove('hidden');
      });
    }
  }

  async function boot() {
    bindDom();
    renderPeers();
    renderRoomState();
    renderLog(true);

    if (!SDK) return;

    bindSdkEvents();

    var init = null;
    try {
      init = await SDK.ready();
    } catch (_e) {
      init = null;
    }

    if (init && init.petMeta) state.meta = init.petMeta;
    try {
      if (SDK.pet && typeof SDK.pet.getMeta === 'function') {
        var fresh = await SDK.pet.getMeta();
        if (fresh) state.meta = fresh;
      }
    } catch (_e) {
      // fall back to init.petMeta
    }

    await loadHistory();
    if (ui.bubbleToggle) ui.bubbleToggle.checked = state.bubbleEnabled;

    try {
      if (SDK.visit && typeof SDK.visit.getPresets === 'function') {
        var ps = await SDK.visit.getPresets();
        if (Array.isArray(ps)) state.presets = ps;
      }
    } catch (_e) {
      state.presets = [];
    }
    renderPresets();

    state.room = (init && init.room) || null;
    if (!state.room && SDK.visit && typeof SDK.visit.getRoom === 'function') {
      try {
        state.room = await SDK.visit.getRoom();
      } catch (_e) {
        state.room = null;
      }
    }

    renderPeers();
    renderRoomState();
    renderLog(true);
  }

  void boot();
})();
