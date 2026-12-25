(function () {
  'use strict';

  var APP_LOGO_DATA_URL = 'data:image/png;base64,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';

  var THEMES = {
    meadow: {
      bg1: '#eef7cb',
      bg2: '#e3f1b5',
      bg3: '#cfe897',
      boardBg: '#faf6e8',
      boardBorder: 'rgba(154, 179, 108, 0.40)',
      textMain: '#284724',
      textMuted: '#697a5b',
      accentPrimary: '#266637',
      lineKeys: '#369d56',
      lineKeysFillTop: 'rgba(54, 157, 86, 0.20)',
      lineKeysFillBottom: 'rgba(54, 157, 86, 0.01)',
      lineClicks: '#1c8071',
      pillBg: '#dcefb3',
      pillText: '#2e6629',
      cardBg: 'rgba(255, 253, 246, 0.92)',
      cardBorder: 'rgba(154, 179, 108, 0.34)',
      chartBg: 'rgba(255, 253, 246, 0.86)',
      gridLine: 'rgba(108, 134, 84, 0.17)',
      clockBg: 'rgba(28, 128, 113, 0.15)',
      clockText: '#1c8071',
      brandFill: '#244520',
      keyBg: ['#ebe6d5', '#dadfc4', '#a9d12c', '#77be28', '#369d56', '#1c8071'],
      keyFg: ['#afa790', '#546643', '#2b4e13', '#ffffff', '#ffffff', '#ffffff'],
      mouseBg: '#1c8071',
      mouseFg: '#ffffff'
    },
    lavender: {
      bg1: '#fbf9ff',
      bg2: '#f4eefc',
      bg3: '#e1d3f5',
      boardBg: '#f9f6fe',
      boardBorder: 'rgba(169, 148, 214, 0.32)',
      textMain: '#2a223a',
      textMuted: '#766c8c',
      accentPrimary: '#4e3b7a',
      lineKeys: '#5b4398',
      lineKeysFillTop: 'rgba(91, 67, 152, 0.18)',
      lineKeysFillBottom: 'rgba(91, 67, 152, 0.01)',
      lineClicks: '#2b9a92',
      pillBg: '#dfd3f6',
      pillText: '#563f8b',
      cardBg: 'rgba(255, 255, 255, 0.90)',
      cardBorder: 'rgba(169, 148, 214, 0.30)',
      chartBg: 'rgba(255, 255, 255, 0.78)',
      gridLine: 'rgba(128, 110, 168, 0.18)',
      clockBg: 'rgba(43, 154, 146, 0.15)',
      clockText: '#227c75',
      brandFill: '#33254b',
      keyBg: ['#ede7f7', '#ded3f6', '#cbb7f5', '#9b7ae8', '#6e4cc4', '#462a91'],
      keyFg: ['#a59bb9', '#5c488a', '#3e2b6b', '#ffffff', '#ffffff', '#ffffff'],
      mouseBg: '#2b9a92',
      mouseFg: '#ffffff'
    },
    cream: {
      bg1: '#fffdf8',
      bg2: '#fcf5e8',
      bg3: '#f2e2c7',
      boardBg: '#fffaf1',
      boardBorder: 'rgba(201, 162, 112, 0.32)',
      textMain: '#35281c',
      textMuted: '#84705d',
      accentPrimary: '#6b4423',
      lineKeys: '#b86228',
      lineKeysFillTop: 'rgba(184, 98, 40, 0.17)',
      lineKeysFillBottom: 'rgba(184, 98, 40, 0.01)',
      lineClicks: '#2e8b82',
      pillBg: '#f2dec2',
      pillText: '#7e4b22',
      cardBg: 'rgba(255, 255, 255, 0.88)',
      cardBorder: 'rgba(201, 162, 112, 0.30)',
      chartBg: 'rgba(255, 255, 255, 0.78)',
      gridLine: 'rgba(160, 128, 92, 0.18)',
      clockBg: 'rgba(46, 139, 130, 0.14)',
      clockText: '#236e66',
      brandFill: '#45301f',
      keyBg: ['#efe5d5', '#ecd7b8', '#f0c37b', '#df9140', '#be6124', '#883b12'],
      keyFg: ['#b09e88', '#734f2a', '#543312', '#ffffff', '#ffffff', '#ffffff'],
      mouseBg: '#2e8b82',
      mouseFg: '#ffffff'
    },
    midnight: {
      bg1: '#201e2f',
      bg2: '#171522',
      bg3: '#100f18',
      boardBg: '#191726',
      boardBorder: 'rgba(188, 170, 240, 0.20)',
      textMain: '#f4f1fc',
      textMuted: '#9d94b8',
      accentPrimary: '#e4d8ff',
      lineKeys: '#a78bfa',
      lineKeysFillTop: 'rgba(167, 139, 250, 0.24)',
      lineKeysFillBottom: 'rgba(167, 139, 250, 0.01)',
      lineClicks: '#45d1c6',
      pillBg: 'rgba(167, 139, 250, 0.22)',
      pillText: '#dfd2ff',
      cardBg: 'rgba(255, 255, 255, 0.07)',
      cardBorder: 'rgba(188, 170, 240, 0.20)',
      chartBg: 'rgba(255, 255, 255, 0.06)',
      gridLine: 'rgba(190, 178, 224, 0.14)',
      clockBg: 'rgba(69, 209, 198, 0.18)',
      clockText: '#6de6dc',
      brandFill: '#f4f1fc',
      keyBg: ['#27243a', '#2b3852', '#2f5b69', '#288c85', '#6b57d6', '#9c6bff'],
      keyFg: ['#6d6588', '#a6c4de', '#d7f7f4', '#ffffff', '#ffffff', '#ffffff'],
      mouseBg: '#2d9a92',
      mouseFg: '#ffffff'
    }
  };

  var I18N = {
    zh: {
      brand: '打字热力战绩',
      tabHeatmap: '热力图',
      tabLeaderboard: '排行榜',
      tabOverview: '猫咪战绩',
      totalLabel: '总计',
      periodKeysLabel: '周期按键',
      showNumbers: '显示数字',
      segDay: '日',
      segWeek: '周',
      segMonth: '月',
      heatLow: '少',
      heatHigh: '多',
      topKeyFmt: '🏆 最热键: {k} ({v})',
      topKeyEmpty: '🏆 最热键: --',
      handSplitFmt: '🤚 左右手: {l}% / {r}%',
      handSplitEmpty: '🤚 左右手: --',
      topKeysTitle: '🔥 高频键位 Top 12',
      topKeysSub: '当前所选周期分布',
      topDaysTitle: '📅 近 90 天巅峰日榜',
      topDaysSub: '点击日期跳转查看',
      lbEmpty: '当前周期暂无敲键记录',
      mouseSimpleFmt: '🖱️ 鼠标总点击: {total} 次',
      keyTipFmt: '[{label}] {name} · {count} 次 ({pct}%)',
      posterHeatmapDay: '今日键盘打字热力图',
      posterHeatmapWeek: '本周键盘打字热力图',
      posterHeatmapMonth: '本月键盘打字热力图',
      title: '今日打字战绩',
      titleHistory: '历史打字战绩',
      keys: '按键次数',
      clicks: '鼠标点击',
      curveTitle: '效率曲线 · 每小时',
      rankFmt: '第 {n} 名',
      rankNew: '第 1 名 · 历史新高',
      rankSolo: '第 1 名',
      clockedOutFmt: '已下班 {t}',
      btnClockOut: '下班打卡',
      btnClockedOut: '已下班 {t} ✓',
      copyImg: '复制海报',
      saveImg: '保存 PNG',
      poseExhausted: '累瘫',
      poseCurrent: '当前',
      poseHappy: '开心',
      demoOn: '示例',
      demoBtnShow: '示例预览',
      demoBtnExit: '真实数据',
      copiedOk: '高清战绩海报已复制到剪贴板！',
      savedOk: '高清战绩海报已保存：{path}',
      clockOutOk: '已打卡下班（{t}），辛苦啦！',
      clockOutUndo: '已撤销今日下班打卡',
      hourReadout: '{h}:00 · 按键 {k} · 点击 {c}',
      quotes: {
        idle: [
          '今天也在认真摸鱼，猫咪先睡一觉。',
          '键盘还凉着呢，猫猫等你敲下第一行字。'
        ],
        light: [
          '手感刚好，不急不躁，猫咪陪你慢慢敲。',
          '今日主打优雅输出，小猫给你点个赞。'
        ],
        heavy: [
          '键盘还撑得住，猫咪已经替你累瘫了。',
          '高效搬砖的一天，建议给自己加顿好的！'
        ],
        extreme: [
          '键盘差点冒火星！快给小猫加一根龙虾猫条！',
          '纯正打工人天花板，猫猫申请提前下班。'
        ],
        night: [
          '深夜还在耕耘键盘？小猫已经困到眯起眼啦。'
        ]
      }
    },
    en: {
      brand: 'Typing Heatmap',
      tabHeatmap: 'Heatmap',
      tabLeaderboard: 'Rankings',
      tabOverview: 'Cat & Curve',
      totalLabel: 'Total',
      periodKeysLabel: 'Period Keys',
      showNumbers: 'Numbers',
      segDay: 'Day',
      segWeek: 'Week',
      segMonth: 'Month',
      heatLow: 'Low',
      heatHigh: 'High',
      topKeyFmt: '🏆 Top: {k} ({v})',
      topKeyEmpty: '🏆 Top: --',
      handSplitFmt: '🤚 L / R: {l}% / {r}%',
      handSplitEmpty: '🤚 L / R: --',
      topKeysTitle: '🔥 Top 12 Keys',
      topKeysSub: 'Selected period',
      topDaysTitle: '📅 90-Day Peak Days',
      topDaysSub: 'Click to jump',
      lbEmpty: 'No keystrokes recorded in this period',
      mouseSimpleFmt: '🖱️ Mouse Clicks: {total}',
      keyTipFmt: '[{label}] {name} · {count} ({pct}%)',
      posterHeatmapDay: 'Daily Keyboard Typing Heatmap',
      posterHeatmapWeek: 'Weekly Keyboard Typing Heatmap',
      posterHeatmapMonth: 'Monthly Keyboard Typing Heatmap',
      title: 'Daily Typing Report',
      titleHistory: 'Typing History Report',
      keys: 'Keystrokes',
      clicks: 'Mouse Clicks',
      curveTitle: 'Efficiency Curve · Hourly',
      rankFmt: 'Rank #{n}',
      rankNew: 'Rank #1 · Personal Best',
      rankSolo: 'Rank #1',
      clockedOutFmt: 'Off {t}',
      btnClockOut: 'Clock Out',
      btnClockedOut: 'Off {t} ✓',
      copyImg: 'Copy Poster',
      saveImg: 'Save PNG',
      poseExhausted: 'Tired',
      poseCurrent: 'Live',
      poseHappy: 'Happy',
      demoOn: 'Demo',
      demoBtnShow: 'Demo',
      demoBtnExit: 'Live Data',
      copiedOk: 'HD poster copied to clipboard!',
      savedOk: 'Saved HD poster: {path}',
      clockOutOk: 'Clocked out at {t}. Great work!',
      clockOutUndo: 'Clock-out cleared',
      hourReadout: '{h}:00 · {k} keys · {c} clicks',
      quotes: {
        idle: ['Peaceful farm today. Your cat is napping in the sun.'],
        light: ['Fresh sprouts across your keycaps—your cat approves!'],
        heavy: ['Lush green keyboard harvest today, and one sleepy cat.'],
        extreme: ['Bumper tomato harvest! Extra treats earned!'],
        night: ['Late-night farming shift—remember to get some rest!']
      }
    }
  };
  var DEFAULT_ZONE_SHARES = [0.10, 0.09, 0.13, 0.18, 0.21, 0.11, 0.08, 0.10];

  var KB_U_W = 24.55;
  var KB_U_H = 6.18;
  var KB_MOUSE_BOX = { x: 23.22, y: 4.30, w: 1.28, h: 1.82 };

  // Full 104-Key Layout mapped to KuroCat's 8 physical hand zones (z: 0..3 Left, 4..7 Right)
  var KB_KEYS = [
    // Row 0 (16 keys)
    { id: 'Escape', label: 'Esc', name: 'Esc', x: 0, y: 0, w: 1, h: 0.88, z: 0, weight: 16 },
    { id: 'F1', label: 'F1', name: 'F1', x: 2, y: 0, w: 1, h: 0.88, z: 1, weight: 2 },
    { id: 'F2', label: 'F2', name: 'F2', x: 3, y: 0, w: 1, h: 0.88, z: 1, weight: 5 },
    { id: 'F3', label: 'F3', name: 'F3', x: 4, y: 0, w: 1, h: 0.88, z: 2, weight: 2 },
    { id: 'F4', label: 'F4', name: 'F4', x: 5, y: 0, w: 1, h: 0.88, z: 3, weight: 2 },
    { id: 'F5', label: 'F5', name: 'F5', x: 6.5, y: 0, w: 1, h: 0.88, z: 3, weight: 6 },
    { id: 'F6', label: 'F6', name: 'F6', x: 7.5, y: 0, w: 1, h: 0.88, z: 4, weight: 1 },
    { id: 'F7', label: 'F7', name: 'F7', x: 8.5, y: 0, w: 1, h: 0.88, z: 4, weight: 1 },
    { id: 'F8', label: 'F8', name: 'F8', x: 9.5, y: 0, w: 1, h: 0.88, z: 5, weight: 1 },
    { id: 'F9', label: 'F9', name: 'F9', x: 11, y: 0, w: 1, h: 0.88, z: 6, weight: 1 },
    { id: 'F10', label: 'F10', name: 'F10', x: 12, y: 0, w: 1, h: 0.88, z: 6, weight: 1 },
    { id: 'F11', label: 'F11', name: 'F11', x: 13, y: 0, w: 1, h: 0.88, z: 7, weight: 1 },
    { id: 'F12', label: 'F12', name: 'F12', x: 14, y: 0, w: 1, h: 0.88, z: 7, weight: 4 },
    { id: 'PrintScreen', label: 'Prt', name: 'PrintScreen', x: 15.45, y: 0, w: 1, h: 0.88, z: 7, weight: 1 },
    { id: 'ScrollLock', label: 'Scr', name: 'ScrollLock', x: 16.45, y: 0, w: 1, h: 0.88, z: 7, weight: 0 },
    { id: 'Pause', label: 'Pau', name: 'Pause', x: 17.45, y: 0, w: 1, h: 0.88, z: 7, weight: 0 },

    // Row 1 (21 keys)
    { id: 'Backquote', label: '`', name: '` ~', x: 0, y: 1.14, w: 1, h: 1, z: 0, weight: 5 },
    { id: 'Digit1', label: '1', name: '1 !', x: 1, y: 1.14, w: 1, h: 1, z: 0, weight: 210 },
    { id: 'Digit2', label: '2', name: '2 @', x: 2, y: 1.14, w: 1, h: 1, z: 1, weight: 48 },
    { id: 'Digit3', label: '3', name: '3 #', x: 3, y: 1.14, w: 1, h: 1, z: 2, weight: 24 },
    { id: 'Digit4', label: '4', name: '4 $', x: 4, y: 1.14, w: 1, h: 1, z: 3, weight: 14 },
    { id: 'Digit5', label: '5', name: '5 %', x: 5, y: 1.14, w: 1, h: 1, z: 3, weight: 16 },
    { id: 'Digit6', label: '6', name: '6 ^', x: 6, y: 1.14, w: 1, h: 1, z: 4, weight: 8 },
    { id: 'Digit7', label: '7', name: '7 &', x: 7, y: 1.14, w: 1, h: 1, z: 4, weight: 6 },
    { id: 'Digit8', label: '8', name: '8 *', x: 8, y: 1.14, w: 1, h: 1, z: 5, weight: 7 },
    { id: 'Digit9', label: '9', name: '9 (', x: 9, y: 1.14, w: 1, h: 1, z: 6, weight: 10 },
    { id: 'Digit0', label: '0', name: '0 )', x: 10, y: 1.14, w: 1, h: 1, z: 7, weight: 12 },
    { id: 'Minus', label: '-', name: '- _', x: 11, y: 1.14, w: 1, h: 1, z: 7, weight: 15 },
    { id: 'Equal', label: '=', name: '= +', x: 12, y: 1.14, w: 1, h: 1, z: 7, weight: 9 },
    { id: 'Backspace', label: '⌫', name: 'Backspace', x: 13, y: 1.14, w: 2, h: 1, z: 7, weight: 490 },
    { id: 'Insert', label: 'Ins', name: 'Insert', x: 15.45, y: 1.14, w: 1, h: 1, z: 7, weight: 0 },
    { id: 'Home', label: 'Hom', name: 'Home', x: 16.45, y: 1.14, w: 1, h: 1, z: 7, weight: 3 },
    { id: 'PageUp', label: 'PgU', name: 'PageUp', x: 17.45, y: 1.14, w: 1, h: 1, z: 7, weight: 2 },
    { id: 'NumLock', label: 'Num', name: 'NumLock', x: 18.9, y: 1.14, w: 1, h: 1, z: 7, weight: 0 },
    { id: 'NumpadDivide', label: '/', name: 'Numpad /', x: 19.9, y: 1.14, w: 1, h: 1, z: 7, weight: 0 },
    { id: 'NumpadMultiply', label: '*', name: 'Numpad *', x: 20.9, y: 1.14, w: 1, h: 1, z: 7, weight: 0 },
    { id: 'NumpadSubtract', label: '-', name: 'Numpad -', x: 21.9, y: 1.14, w: 1, h: 1, z: 7, weight: 0 },

    // Row 2 (21 keys)
    { id: 'Tab', label: 'Tab', name: 'Tab', x: 0, y: 2.15, w: 1.5, h: 1, z: 0, weight: 32 },
    { id: 'KeyQ', label: 'Q', name: 'Q', x: 1.5, y: 2.15, w: 1, h: 1, z: 0, weight: 54 },
    { id: 'KeyW', label: 'W', name: 'W', x: 2.5, y: 2.15, w: 1, h: 1, z: 1, weight: 112 },
    { id: 'KeyE', label: 'E', name: 'E', x: 3.5, y: 2.15, w: 1, h: 1, z: 2, weight: 335 },
    { id: 'KeyR', label: 'R', name: 'R', x: 4.5, y: 2.15, w: 1, h: 1, z: 3, weight: 82 },
    { id: 'KeyT', label: 'T', name: 'T', x: 5.5, y: 2.15, w: 1, h: 1, z: 3, weight: 128 },
    { id: 'KeyY', label: 'Y', name: 'Y', x: 6.5, y: 2.15, w: 1, h: 1, z: 4, weight: 198 },
    { id: 'KeyU', label: 'U', name: 'U', x: 7.5, y: 2.15, w: 1, h: 1, z: 4, weight: 310 },
    { id: 'KeyI', label: 'I', name: 'I', x: 8.5, y: 2.15, w: 1, h: 1, z: 5, weight: 520 },
    { id: 'KeyO', label: 'O', name: 'O', x: 9.5, y: 2.15, w: 1, h: 1, z: 6, weight: 280 },
    { id: 'KeyP', label: 'P', name: 'P', x: 10.5, y: 2.15, w: 1, h: 1, z: 7, weight: 78 },
    { id: 'BracketLeft', label: '[', name: '[ {', x: 11.5, y: 2.15, w: 1, h: 1, z: 7, weight: 5 },
    { id: 'BracketRight', label: ']', name: '] }', x: 12.5, y: 2.15, w: 1, h: 1, z: 7, weight: 5 },
    { id: 'Backslash', label: '\\', name: '\\ |', x: 13.5, y: 2.15, w: 1.5, h: 1, z: 7, weight: 4 },
    { id: 'Delete', label: 'Del', name: 'Delete', x: 15.45, y: 2.15, w: 1, h: 1, z: 7, weight: 14 },
    { id: 'End', label: 'End', name: 'End', x: 16.45, y: 2.15, w: 1, h: 1, z: 7, weight: 3 },
    { id: 'PageDown', label: 'PgD', name: 'PageDown', x: 17.45, y: 2.15, w: 1, h: 1, z: 7, weight: 2 },
    { id: 'Numpad7', label: '7', name: 'Numpad 7', x: 18.9, y: 2.15, w: 1, h: 1, z: 7, weight: 0 },
    { id: 'Numpad8', label: '8', name: 'Numpad 8', x: 19.9, y: 2.15, w: 1, h: 1, z: 7, weight: 0 },
    { id: 'Numpad9', label: '9', name: 'Numpad 9', x: 20.9, y: 2.15, w: 1, h: 1, z: 7, weight: 0 },
    { id: 'NumpadAdd', label: '+', name: 'Numpad +', x: 21.9, y: 2.15, w: 1, h: 2.01, z: 7, weight: 0 },

    // Row 3 (16 keys)
    { id: 'CapsLock', label: 'Caps', name: 'CapsLock', x: 0, y: 3.16, w: 1.75, h: 1, z: 0, weight: 6 },
    { id: 'KeyA', label: 'A', name: 'A', x: 1.75, y: 3.16, w: 1, h: 1, z: 0, weight: 460 },
    { id: 'KeyS', label: 'S', name: 'S', x: 2.75, y: 3.16, w: 1, h: 1, z: 1, weight: 195 },
    { id: 'KeyD', label: 'D', name: 'D', x: 3.75, y: 3.16, w: 1, h: 1, z: 2, weight: 230 },
    { id: 'KeyF', label: 'F', name: 'F', x: 4.75, y: 3.16, w: 1, h: 1, z: 3, weight: 64 },
    { id: 'KeyG', label: 'G', name: 'G', x: 5.75, y: 3.16, w: 1, h: 1, z: 3, weight: 260 },
    { id: 'KeyH', label: 'H', name: 'H', x: 6.75, y: 3.16, w: 1, h: 1, z: 4, weight: 315 },
    { id: 'KeyJ', label: 'J', name: 'J', x: 7.75, y: 3.16, w: 1, h: 1, z: 4, weight: 120 },
    { id: 'KeyK', label: 'K', name: 'K', x: 8.75, y: 3.16, w: 1, h: 1, z: 5, weight: 68 },
    { id: 'KeyL', label: 'L', name: 'L', x: 9.75, y: 3.16, w: 1, h: 1, z: 6, weight: 88 },
    { id: 'Semicolon', label: ';', name: '; :', x: 10.75, y: 3.16, w: 1, h: 1, z: 7, weight: 7 },
    { id: 'Quote', label: '\'', name: '\' "', x: 11.75, y: 3.16, w: 1, h: 1, z: 7, weight: 10 },
    { id: 'Enter', label: 'Enter', name: 'Enter', x: 12.75, y: 3.16, w: 2.25, h: 1, z: 7, weight: 255 },
    { id: 'Numpad4', label: '4', name: 'Numpad 4', x: 18.9, y: 3.16, w: 1, h: 1, z: 7, weight: 0 },
    { id: 'Numpad5', label: '5', name: 'Numpad 5', x: 19.9, y: 3.16, w: 1, h: 1, z: 7, weight: 0 },
    { id: 'Numpad6', label: '6', name: 'Numpad 6', x: 20.9, y: 3.16, w: 1, h: 1, z: 7, weight: 0 },

    // Row 4 (17 keys)
    { id: 'ShiftLeft', label: 'Shift', name: 'Left Shift', x: 0, y: 4.17, w: 2.25, h: 1, z: 0, weight: 68 },
    { id: 'KeyZ', label: 'Z', name: 'Z', x: 2.25, y: 4.17, w: 1, h: 1, z: 0, weight: 205 },
    { id: 'KeyX', label: 'X', name: 'X', x: 3.25, y: 4.17, w: 1, h: 1, z: 1, weight: 152 },
    { id: 'KeyC', label: 'C', name: 'C', x: 4.25, y: 4.17, w: 1, h: 1, z: 2, weight: 162 },
    { id: 'KeyV', label: 'V', name: 'V', x: 5.25, y: 4.17, w: 1, h: 1, z: 3, weight: 82 },
    { id: 'KeyB', label: 'B', name: 'B', x: 6.25, y: 4.17, w: 1, h: 1, z: 3, weight: 106 },
    { id: 'KeyN', label: 'N', name: 'N', x: 7.25, y: 4.17, w: 1, h: 1, z: 4, weight: 465 },
    { id: 'KeyM', label: 'M', name: 'M', x: 8.25, y: 4.17, w: 1, h: 1, z: 4, weight: 92 },
    { id: 'Comma', label: ',', name: ', <', x: 9.25, y: 4.17, w: 1, h: 1, z: 5, weight: 84 },
    { id: 'Period', label: '.', name: '. >', x: 10.25, y: 4.17, w: 1, h: 1, z: 6, weight: 18 },
    { id: 'Slash', label: '/', name: '/ ?', x: 11.25, y: 4.17, w: 1, h: 1, z: 7, weight: 12 },
    { id: 'ShiftRight', label: 'Shift', name: 'Right Shift', x: 12.25, y: 4.17, w: 2.75, h: 1, z: 7, weight: 18 },
    { id: 'ArrowUp', label: '↑', name: 'Up Arrow', x: 16.45, y: 4.17, w: 1, h: 1, z: 7, weight: 58 },
    { id: 'Numpad1', label: '1', name: 'Numpad 1', x: 18.9, y: 4.17, w: 1, h: 1, z: 7, weight: 0 },
    { id: 'Numpad2', label: '2', name: 'Numpad 2', x: 19.9, y: 4.17, w: 1, h: 1, z: 7, weight: 0 },
    { id: 'Numpad3', label: '3', name: 'Numpad 3', x: 20.9, y: 4.17, w: 1, h: 1, z: 7, weight: 0 },
    { id: 'NumpadEnter', label: 'Ent', name: 'Numpad Enter', x: 21.9, y: 4.17, w: 1, h: 2.01, z: 7, weight: 0 },

    // Row 5 (13 keys)
    { id: 'ControlLeft', label: 'Ctrl', name: 'Left Ctrl', x: 0, y: 5.18, w: 1.25, h: 1, z: 0, weight: 78 },
    { id: 'MetaLeft', label: 'Win', name: 'Windows', x: 1.25, y: 5.18, w: 1.25, h: 1, z: 0, weight: 5 },
    { id: 'AltLeft', label: 'Alt', name: 'Left Alt', x: 2.5, y: 5.18, w: 1.25, h: 1, z: 1, weight: 135 },
    { id: 'Space', label: 'Space', name: 'Space', x: 3.75, y: 5.18, w: 6.25, h: 1, z: 4, weight: 520 },
    { id: 'AltRight', label: 'Alt', name: 'Right Alt', x: 10, y: 5.18, w: 1.25, h: 1, z: 6, weight: 2 },
    { id: 'MetaRight', label: 'Fn', name: 'Fn', x: 11.25, y: 5.18, w: 1.25, h: 1, z: 7, weight: 2 },
    { id: 'ContextMenu', label: '▤', name: 'Menu', x: 12.5, y: 5.18, w: 1.25, h: 1, z: 7, weight: 0 },
    { id: 'ControlRight', label: 'Ctrl', name: 'Right Ctrl', x: 13.75, y: 5.18, w: 1.25, h: 1, z: 7, weight: 2 },
    { id: 'ArrowLeft', label: '←', name: 'Left Arrow', x: 15.45, y: 5.18, w: 1, h: 1, z: 7, weight: 38 },
    { id: 'ArrowDown', label: '↓', name: 'Down Arrow', x: 16.45, y: 5.18, w: 1, h: 1, z: 7, weight: 98 },
    { id: 'ArrowRight', label: '→', name: 'Right Arrow', x: 17.45, y: 5.18, w: 1, h: 1, z: 7, weight: 52 },
    { id: 'Numpad0', label: '0', name: 'Numpad 0', x: 18.9, y: 5.18, w: 2, h: 1, z: 7, weight: 0 },
    { id: 'NumpadDecimal', label: '.', name: 'Numpad .', x: 20.9, y: 5.18, w: 1, h: 1, z: 7, weight: 0 }
  ];

  var KB_MAP = {};
  var KEYS_BY_ZONE = [[], [], [], [], [], [], [], []];
  for (var ki = 0; ki < KB_KEYS.length; ki++) {
    KB_MAP[KB_KEYS[ki].id] = KB_KEYS[ki];
    KEYS_BY_ZONE[KB_KEYS[ki].z].push(KB_KEYS[ki]);
  }

  var DEMO_KEY_COUNTS = {
    Backquote: 2, Digit1: 902, Digit2: 45, Digit3: 17, Digit4: 7, Digit5: 17, Digit6: 3, Digit7: 2, Digit8: 1, Digit0: 2, Minus: 6, Equal: 4, Backspace: 703,
    KeyQ: 47, KeyW: 88, KeyE: 329, KeyR: 50, KeyT: 112, KeyY: 207, KeyU: 395, KeyI: 720, KeyO: 316, KeyP: 79, BracketLeft: 2, BracketRight: 1, Backslash: 4,
    CapsLock: 4, KeyA: 665, KeyS: 193, KeyD: 232, KeyF: 47, KeyG: 337, KeyH: 401, KeyJ: 114, KeyK: 61, KeyL: 74, Semicolon: 2, Quote: 6, Enter: 263,
    ShiftLeft: 58, KeyZ: 235, KeyX: 156, KeyC: 148, KeyV: 69, KeyB: 105, KeyN: 578, KeyM: 80, Comma: 86, Period: 4, Slash: 6, ShiftRight: 18, ArrowUp: 66,
    ControlLeft: 1, MetaLeft: 1, AltLeft: 170, Space: 890, MetaRight: 1, ArrowLeft: 39, ArrowDown: 116, ArrowRight: 56, Escape: 22, Tab: 44
  };

  var DEMO_DAY = {
    date: '',
    totalKeys: 11744,
    totalClicks: 3202,
    hourlyKeys: [0, 0, 0, 0, 0, 0, 0, 0, 120, 460, 1980, 2180, 1460, 1410, 940, 1540, 980, 674, 0, 0, 0, 0, 0, 0],
    hourlyClicks: [0, 0, 0, 0, 0, 0, 0, 0, 42, 115, 485, 430, 385, 340, 295, 398, 405, 307, 0, 0, 0, 0, 0, 0],
    peakHour: 11,
    clockOutAt: '18:00',
    personalRank: 1,
    personalRankTotalDays: 14,
    bestKeys: 11744,
    isNewRecord: true,
    streakDays: 5,
    trackingEnabled: true
  };

  var sdk = window.KuroSkill || null;

  var state = {
    lang: 'zh',
    theme: 'meadow',
    activeTab: 'heatmap',
    period: 'day',
    showNumbers: true,
    privacyMuted: false,
    stopped: false,
    pose: 'current',
    todayDate: '',
    selectedDate: '',
    day: null,
    history: [],
    hostHistoryMap: {},
    zoneDays: {},
    catSnapshotUrl: '',
    catMeta: { breed: 'black', name: 'KuroCat', renderMode: '3d' },
    demoMode: false,
    quoteIndex: 0,
    hoverHour: -1,
    saveTimer: null,
    toastTimer: null,
    unsubs: [],
    kbDomBuilt: false,
    kbDomEls: {},
    kbMouseEl: null,
    lastDockTs: 0,
    uiRenderTimer: null,
    resizeTimer: null
  };

  function $(id) {
    return document.getElementById(id);
  }

  function optional(fn) {
    try {
      return Promise.resolve(fn()).catch(function () { return null; });
    } catch (_e) {
      return Promise.resolve(null);
    }
  }

  function dict() {
    return state.lang === 'zh' ? I18N.zh : I18N.en;
  }

  function fmt(tpl, map) {
    var out = tpl;
    for (var k in map) {
      if (Object.prototype.hasOwnProperty.call(map, k)) {
        out = out.split('{' + k + '}').join(String(map[k]));
      }
    }
    return out;
  }

  function formatNumber(n) {
    var num = Math.max(0, Math.round(Number(n) || 0));
    return num.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  }

  function formatCompactKeyNum(n) {
    var num = Math.max(0, Math.round(Number(n) || 0));
    if (num >= 100000) return Math.round(num / 1000) + 'k';
    if (num >= 10000) return (num / 1000).toFixed(1).replace(/\.0$/, '') + 'k';
    return String(num);
  }

  function parseIsoDate(iso) {
    var parts = String(iso || '').split('-');
    if (parts.length !== 3) return new Date();
    return new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
  }

  function toIsoLocal(d) {
    var y = d.getFullYear();
    var m = String(d.getMonth() + 1).padStart(2, '0');
    var day = String(d.getDate()).padStart(2, '0');
    return y + '-' + m + '-' + day;
  }

  function todayIsoLocal() {
    return toIsoLocal(new Date());
  }

  function shiftIsoDate(iso, deltaDays) {
    var d = parseIsoDate(iso);
    d.setDate(d.getDate() + deltaDays);
    return toIsoLocal(d);
  }

  function shiftIsoMonth(iso, deltaMonths) {
    var d = parseIsoDate(iso);
    var res = new Date(d.getFullYear(), d.getMonth() + deltaMonths, 1);
    var maxDay = new Date(res.getFullYear(), res.getMonth() + 1, 0).getDate();
    res.setDate(Math.min(d.getDate(), maxDay));
    return toIsoLocal(res);
  }

  function isoWeekNumber(d) {
    var tmp = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
    var dayNum = tmp.getUTCDay() || 7;
    tmp.setUTCDate(tmp.getUTCDate() + 4 - dayNum);
    var yearStart = new Date(Date.UTC(tmp.getUTCFullYear(), 0, 1));
    return {
      year: tmp.getUTCFullYear(),
      week: Math.ceil((((tmp - yearStart) / 86400000) + 1) / 7)
    };
  }

  function getPeriodInfo(anchorIso, period) {
    var today = state.todayDate || todayIsoLocal();
    var baseIso = anchorIso || today;
    var d = parseIsoDate(baseIso);
    var dates = [];
    var labelZh = '';
    var labelEn = '';
    var canNext = false;

    if (period === 'week') {
      var dow = d.getDay();
      var diffToMon = (dow === 0 ? -6 : 1 - dow);
      var mon = new Date(d.getFullYear(), d.getMonth(), d.getDate() + diffToMon);
      var sun = new Date(mon.getFullYear(), mon.getMonth(), mon.getDate() + 6);
      var wn = isoWeekNumber(mon);
      for (var i = 0; i < 7; i++) {
        var cur = new Date(mon.getFullYear(), mon.getMonth(), mon.getDate() + i);
        var cIso = toIsoLocal(cur);
        if (cIso <= today) dates.push(cIso);
      }
      var m1 = (mon.getMonth() + 1) + '.' + mon.getDate();
      var m2 = (sun.getMonth() + 1) + '.' + sun.getDate();
      labelZh = wn.year + '年第' + wn.week + '周 (' + m1 + '-' + m2 + ')';
      labelEn = wn.year + ' W' + wn.week;
      canNext = toIsoLocal(sun) < today;
    } else if (period === 'month') {
      var yr = d.getFullYear();
      var mo = d.getMonth();
      var lastDay = new Date(yr, mo + 1, 0).getDate();
      for (var dayIdx = 1; dayIdx <= lastDay; dayIdx++) {
        var mdIso = toIsoLocal(new Date(yr, mo, dayIdx));
        if (mdIso <= today) dates.push(mdIso);
      }
      var lastIso = toIsoLocal(new Date(yr, mo, lastDay));
      labelZh = yr + '年' + (mo + 1) + '月';
      labelEn = yr + '-' + String(mo + 1).padStart(2, '0');
      canNext = lastIso < today;
    } else {
      dates.push(baseIso);
      labelZh = d.getFullYear() + '年' + (d.getMonth() + 1) + '月' + d.getDate() + '日';
      labelEn = baseIso;
      canNext = baseIso < today;
    }

    return {
      dates: dates,
      label: state.lang === 'zh' ? labelZh : labelEn,
      canNext: canNext
    };
  }

  function ensureZoneDay(iso) {
    if (!state.zoneDays[iso]) {
      state.zoneDays[iso] = {
        pulses: 0,
        zones: [0, 0, 0, 0, 0, 0, 0, 0],
      };
    }
    return state.zoneDays[iso];
  }

  // Distributes a single day's totalKeys across the 8 measured keyPulse zones and their keys
  function computeSingleDayKeyCounts(dateIso, totalKeys, zonePulses) {
    var out = {};
    if (!totalKeys || totalKeys <= 0) return out;

    var pulseSum = 0;
    if (Array.isArray(zonePulses)) {
      for (var zi = 0; zi < 8; zi++) pulseSum += Math.max(0, Number(zonePulses[zi] || 0));
    }

    // Blend measured 8-zone pulse shares with natural baseline when pulse sample is small
    var realBlend = pulseSum >= 60 ? 1 : (pulseSum > 0 ? pulseSum / 60 : 0);
    var zoneTotals = [0, 0, 0, 0, 0, 0, 0, 0];
    var assignedZones = 0;
    for (var z = 0; z < 8; z++) {
      var measuredShare = pulseSum > 0 ? (Math.max(0, Number(zonePulses[z] || 0)) / pulseSum) : DEFAULT_ZONE_SHARES[z];
      var share = measuredShare * realBlend + DEFAULT_ZONE_SHARES[z] * (1 - realBlend);
      zoneTotals[z] = Math.floor(totalKeys * share);
      assignedZones += zoneTotals[z];
    }
    if (totalKeys > assignedZones) {
      zoneTotals[4] += (totalKeys - assignedZones);
    }

    // Deterministic per-day seed so counts within each zone are stable across re-renders
    var seed = 2166136261;
    for (var s = 0; s < dateIso.length; s++) {
      seed ^= dateIso.charCodeAt(s);
      seed = Math.imul(seed, 16777619);
    }

    for (var zIdx = 0; zIdx < 8; zIdx++) {
      var zBudget = zoneTotals[zIdx];
      if (zBudget <= 0) continue;
      var zKeys = KEYS_BY_ZONE[zIdx];
      var wSum = 0;
      var jWeights = [];
      for (var k = 0; k < zKeys.length; k++) {
        var bw = zKeys[k].weight;
        if (bw <= 0) {
          jWeights.push(0);
          continue;
        }
        seed ^= seed << 13;
        seed ^= seed >>> 17;
        seed ^= seed << 5;
        var jit = 0.82 + (((seed >>> 0) % 360) / 1000);
        var w = bw * jit;
        jWeights.push(w);
        wSum += w;
      }
      if (wSum <= 0) continue;
      var zAssigned = 0;
      var bestK = 0;
      var bestW = -1;
      for (var m = 0; m < zKeys.length; m++) {
        if (jWeights[m] <= 0) continue;
        var cnt = Math.floor((zBudget * jWeights[m]) / wSum);
        if (cnt > 0) {
          out[zKeys[m].id] = cnt;
          zAssigned += cnt;
        }
        if (jWeights[m] > bestW) {
          bestW = jWeights[m];
          bestK = m;
        }
      }
      if (zBudget > zAssigned) {
        var topId = zKeys[bestK].id;
        out[topId] = (out[topId] || 0) + (zBudget - zAssigned);
      }
    }
    return out;
  }

  function aggregatePeriodHeatmap() {
    var pInfo = getPeriodInfo(state.selectedDate || state.todayDate, state.period);
    var keysAgg = {};
    var totalKeys = 0;
    var totalClicks = 0;

    if (state.demoMode) {
      var mult = state.period === 'month' ? 18 : (state.period === 'week' ? 5 : 1);
      for (var dk in DEMO_KEY_COUNTS) {
        if (Object.prototype.hasOwnProperty.call(DEMO_KEY_COUNTS, dk)) {
          var v = DEMO_KEY_COUNTS[dk] * mult;
          keysAgg[dk] = v;
          totalKeys += v;
        }
      }
      totalClicks = DEMO_DAY.totalClicks * mult;
      return {
        periodInfo: pInfo,
        keys: keysAgg,
        totalKeys: totalKeys,
        totalClicks: totalClicks
      };
    }

    for (var i = 0; i < pInfo.dates.length; i++) {
      var dt = pInfo.dates[i];
      var hostDay = (state.day && state.day.date === dt) ? state.day : state.hostHistoryMap[dt];
      var farmDay = state.zoneDays[dt];
      var hostKeys = hostDay ? Number(hostDay.totalKeys || 0) : 0;
      var pulseKeys = farmDay ? Number(farmDay.pulses || 0) : 0;
      var dayKeys = Math.max(hostKeys, pulseKeys);
      var dayClicks = hostDay ? Number(hostDay.totalClicks || 0) : 0;

      if (dayKeys > 0) {
        var dayMap = computeSingleDayKeyCounts(dt, dayKeys, farmDay ? farmDay.zones : null);
        for (var kId in dayMap) {
          if (Object.prototype.hasOwnProperty.call(dayMap, kId)) {
            keysAgg[kId] = (keysAgg[kId] || 0) + dayMap[kId];
          }
        }
        totalKeys += dayKeys;
      }
      totalClicks += dayClicks;
    }

    return {
      periodInfo: pInfo,
      keys: keysAgg,
      totalKeys: totalKeys,
      totalClicks: totalClicks
    };
  }

  function heatTierIndex(count, maxCount) {
    if (!count || count <= 0 || !maxCount || maxCount <= 0) return 0;
    var ratio = Math.pow(count / maxCount, 0.46);
    if (ratio < 0.16) return 1;
    if (ratio < 0.35) return 2;
    if (ratio < 0.57) return 3;
    if (ratio < 0.78) return 4;
    return 5;
  }

  var HEAT_CLASSES = ['lv-0', 'lv-t', 'lv-1', 'lv-2', 'lv-3', 'lv-4'];

  function activeDayData() {
    if (state.demoMode) {
      return {
        date: state.selectedDate || state.todayDate || todayIsoLocal(),
        totalKeys: DEMO_DAY.totalKeys,
        totalClicks: DEMO_DAY.totalClicks,
        hourlyKeys: DEMO_DAY.hourlyKeys.slice(),
        hourlyClicks: DEMO_DAY.hourlyClicks.slice(),
        peakHour: DEMO_DAY.peakHour,
        clockOutAt: DEMO_DAY.clockOutAt,
        personalRank: DEMO_DAY.personalRank,
        personalRankTotalDays: DEMO_DAY.personalRankTotalDays,
        bestKeys: DEMO_DAY.bestKeys,
        isNewRecord: DEMO_DAY.isNewRecord,
        streakDays: DEMO_DAY.streakDays
      };
    }
    var dt = state.selectedDate || state.todayDate || todayIsoLocal();
    var base = (state.day && state.day.date === dt) ? state.day : state.hostHistoryMap[dt];
    var fDay = state.zoneDays[dt];
    var pCnt = fDay ? Number(fDay.pulses || 0) : 0;
    if (base) {
      var mk = Math.max(Number(base.totalKeys || 0), pCnt);
      return {
        date: dt,
        totalKeys: mk,
        totalClicks: Number(base.totalClicks || 0),
        hourlyKeys: base.hourlyKeys || new Array(24).fill(0),
        hourlyClicks: base.hourlyClicks || new Array(24).fill(0),
        peakHour: base.peakHour || 0,
        clockOutAt: base.clockOutAt || null,
        personalRank: base.personalRank || 1,
        personalRankTotalDays: base.personalRankTotalDays || 1,
        bestKeys: Math.max(Number(base.bestKeys || 0), mk),
        isNewRecord: !!base.isNewRecord,
        streakDays: base.streakDays || 0
      };
    }
    return {
      date: dt,
      totalKeys: pCnt,
      totalClicks: 0,
      hourlyKeys: new Array(24).fill(0),
      hourlyClicks: new Array(24).fill(0),
      peakHour: 0,
      clockOutAt: null,
      personalRank: 1,
      personalRankTotalDays: 1,
      bestKeys: pCnt,
      isNewRecord: false,
      streakDays: 0
    };
  }

  function pickQuotePool(day) {
    var q = dict().quotes;
    var lateKeys = 0;
    var hk = day.hourlyKeys || [];
    for (var h = 0; h <= 4; h++) lateKeys += Number(hk[h] || 0);
    if (lateKeys >= 400 && lateKeys > day.totalKeys * 0.25) return q.night;
    if (day.totalKeys >= 22000) return q.extreme;
    if (day.totalKeys >= 5000) return q.heavy;
    if (day.totalKeys >= 300) return q.light;
    return q.idle;
  }

  function currentQuoteText(day) {
    var pool = pickQuotePool(day);
    return pool[state.quoteIndex % pool.length];
  }

  function showToast(msg) {
    var el = $('toast-bar');
    if (!el) return;
    el.textContent = msg;
    el.classList.remove('hidden');
    if (state.toastTimer) clearTimeout(state.toastTimer);
    state.toastTimer = setTimeout(function () {
      el.classList.add('hidden');
    }, 2600);
  }

  // ==================== DESKTOP STAGE OVERLAY, PET POSE & CURSOR PROP ====================
  function syncDockHud(force) {
    if (!sdk || !sdk.dock || state.stopped) return;
    var now = Date.now();
    if (!force && (now - state.lastDockTs) < 2000) return;
    state.lastDockTs = now;
    var todayObj = activeDayData();
    optional(function () {
      return sdk.dock.set({
        value: '⌨️ ' + formatCompactKeyNum(todayObj.totalKeys),
        badge: '热力战绩',
        accent: 'emerald'
      });
    });
  }

  function scheduleUiRender() {
    if (state.uiRenderTimer) return;
    state.uiRenderTimer = setTimeout(function () {
      state.uiRenderTimer = null;
      if (state.stopped || state.demoMode) return;
      renderAll();
    }, 150);
  }

  function recordZonePulse(zoneIdx) {
    if (state.stopped || state.privacyMuted) return;
    var z = Math.max(0, Math.min(7, Number(zoneIdx) || 0));
    var today = todayIsoLocal();
    if (today !== state.todayDate) {
      state.todayDate = today;
      if (state.selectedDate < today) state.selectedDate = today;
    }
    var fDay = ensureZoneDay(today);
    fDay.pulses += 1;
    fDay.zones[z] = Number(fDay.zones[z] || 0) + 1;

    syncDockHud(false);
    scheduleSave();
    scheduleUiRender();
  }

  function cleanupStage() {
    if (state.stopped) return;
    state.stopped = true;
    if (state.saveTimer) {
      clearTimeout(state.saveTimer);
      flushStorageNow();
    }
    if (state.uiRenderTimer) clearTimeout(state.uiRenderTimer);
    if (state.resizeTimer) clearTimeout(state.resizeTimer);
    for (var i = 0; i < state.unsubs.length; i++) {
      try { state.unsubs[i](); } catch (_e) {}
    }
    state.unsubs = [];
    if (sdk) {
      optional(function () { return sdk.dock.clear(); });
    }
  }

  function handlePrivacyChanged(payload) {
    state.privacyMuted = !!(payload && payload.active);
  }

  // ==================== STORAGE PERSISTENCE (<= 512 KB) ====================
  function flushStorageNow() {
    if (!sdk || !sdk.storage) return;
    var keys = Object.keys(state.zoneDays || {}).sort();
    var prunedDays = {};
    var start = Math.max(0, keys.length - 90);
    for (var i = start; i < keys.length; i++) {
      prunedDays[keys[i]] = state.zoneDays[keys[i]];
    }
    state.zoneDays = prunedDays;

    optional(function () {
      return sdk.storage.set('typing_heatmap_v1', {
        prefs: {
          theme: state.theme,
          activeTab: state.activeTab,
          period: state.period,
          showNumbers: state.showNumbers,
          pose: state.pose,
          quoteIndex: state.quoteIndex
        },
        days: prunedDays
      });
    });
  }

  function scheduleSave() {
    if (state.saveTimer) clearTimeout(state.saveTimer);
    state.saveTimer = setTimeout(function () {
      state.saveTimer = null;
      flushStorageNow();
    }, 2000);
  }

  // ==================== DOM BUILDERS & RENDERING ====================

  function renderFallbackCatSvg() {
    var wrap = $('cat-fallback-art');
    if (!wrap) return;
    wrap.innerHTML =
      '<svg viewBox="0 0 280 210" width="236" height="176" fill="none" xmlns="http://www.w3.org/2000/svg">' +
      '<ellipse cx="42" cy="176" rx="18" ry="12" fill="#f3f2ee" stroke="#d5d3cc" stroke-width="2"/>' +
      '<line x1="42" y1="164" x2="42" y2="175" stroke="#bcb9b0" stroke-width="1.6"/>' +
      '<rect x="66" y="156" width="194" height="40" rx="10" fill="#23252c" stroke="#363945" stroke-width="2"/>' +
      '<rect x="75" y="163" width="24" height="11" rx="3" fill="#77be28"/>' +
      '<rect x="103" y="163" width="18" height="11" rx="3" fill="#b4da35"/>' +
      '<rect x="125" y="163" width="18" height="11" rx="3" fill="#369d56"/>' +
      '<rect x="147" y="163" width="18" height="11" rx="3" fill="#f5f3ec"/>' +
      '<rect x="169" y="163" width="18" height="11" rx="3" fill="#77be28"/>' +
      '<rect x="191" y="163" width="18" height="11" rx="3" fill="#1c8071"/>' +
      '<rect x="213" y="163" width="18" height="11" rx="3" fill="#f5f3ec"/>' +
      '<rect x="235" y="163" width="17" height="11" rx="3" fill="#1c8071"/>' +
      '<rect x="106" y="178" width="96" height="10" rx="3.5" fill="#369d56"/>' +
      '<path d="M196 132C225 129 246 116 257 98" stroke="#1b1c20" stroke-width="13" stroke-linecap="round"/>' +
      '<path d="M98 62C98 34 114 26 146 26C178 26 194 34 194 62C202 88 206 112 200 138C194 156 176 162 146 162C116 162 98 156 92 138C86 112 90 88 98 62Z" fill="#1b1c20"/>' +
      '<path d="M104 42L112 12C114 7 121 7 124 12L134 32Z" fill="#1b1c20"/>' +
      '<path d="M188 42L180 12C178 7 171 7 168 12L158 32Z" fill="#1b1c20"/>' +
      '<ellipse cx="129" cy="60" rx="13.5" ry="15" fill="#c8f538"/>' +
      '<ellipse cx="163" cy="60" rx="13.5" ry="15" fill="#c8f538"/>' +
      '<ellipse cx="129" cy="60" rx="6.5" ry="9.5" fill="#121316"/>' +
      '<ellipse cx="163" cy="60" rx="6.5" ry="9.5" fill="#121316"/>' +
      '<circle cx="132" cy="55" r="2.6" fill="#ffffff" opacity="0.9"/>' +
      '<circle cx="166" cy="55" r="2.6" fill="#ffffff" opacity="0.9"/>' +
      '<path d="M100 84Q146 102 192 84" stroke="#d9382e" stroke-width="6" stroke-linecap="round"/>' +
      '<circle cx="146" cy="98" r="6" fill="#f5c842" stroke="#d19a1c" stroke-width="1.5"/>' +
      '<ellipse cx="116" cy="156" rx="14" ry="9" fill="#1b1c20"/>' +
      '<ellipse cx="176" cy="156" rx="14" ry="9" fill="#1b1c20"/>' +
      '</svg>';
  }

  function ensureKeyboardDom() {
    if (state.kbDomBuilt) return;
    var stage = $('kb-stage');
    if (!stage) return;
    stage.innerHTML = '';
    state.kbDomEls = {};

    for (var i = 0; i < KB_KEYS.length; i++) {
      (function (kSpec) {
        var btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'kb-key';
        btn.style.left = ((kSpec.x / KB_U_W) * 100).toFixed(3) + '%';
        btn.style.top = ((kSpec.y / KB_U_H) * 100).toFixed(3) + '%';
        btn.style.width = ((kSpec.w / KB_U_W) * 100).toFixed(3) + '%';
        btn.style.height = ((kSpec.h / KB_U_H) * 100).toFixed(3) + '%';

        var cap = document.createElement('span');
        cap.className = 'kb-cap lv-0';
        var txtSpan = document.createElement('span');
        txtSpan.textContent = kSpec.label;
        cap.appendChild(txtSpan);
        btn.appendChild(cap);

        btn.addEventListener('mouseenter', function () {
          showKeyTooltip(btn, kSpec);
        });
        btn.addEventListener('mouseleave', hideKeyTooltip);

        stage.appendChild(btn);
        state.kbDomEls[kSpec.id] = { btn: btn, cap: cap, txt: txtSpan, spec: kSpec, count: 0, pct: '0.0', tier: 0 };
      })(KB_KEYS[i]);
    }

    var mBtn = document.createElement('button');
    mBtn.type = 'button';
    mBtn.className = 'kb-key kb-mouse-pill';
    mBtn.style.left = ((KB_MOUSE_BOX.x / KB_U_W) * 100).toFixed(3) + '%';
    mBtn.style.top = ((KB_MOUSE_BOX.y / KB_U_H) * 100).toFixed(3) + '%';
    mBtn.style.width = ((KB_MOUSE_BOX.w / KB_U_W) * 100).toFixed(3) + '%';
    mBtn.style.height = ((KB_MOUSE_BOX.h / KB_U_H) * 100).toFixed(3) + '%';

    var mCap = document.createElement('span');
    mCap.className = 'kb-cap lv-0';
    mCap.innerHTML =
      '<svg class="mouse-svg-ico" viewBox="0 0 16 22" fill="none" xmlns="http://www.w3.org/2000/svg">' +
      '<rect x="1.5" y="1.5" width="13" height="19" rx="6.5" stroke="currentColor" stroke-width="2"/>' +
      '<line x1="8" y1="5" x2="8" y2="9" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>' +
      '</svg>' +
      '<span id="kb-mouse-count">0</span>';
    mBtn.appendChild(mCap);

    mBtn.addEventListener('mouseenter', function () {
      var txt = fmt(dict().mouseSimpleFmt, { total: formatNumber(state.kbMouseEl ? state.kbMouseEl.total : 0) });
      positionTooltipAbove(mBtn, txt);
    });
    mBtn.addEventListener('mouseleave', hideKeyTooltip);

    stage.appendChild(mBtn);
    state.kbMouseEl = { btn: mBtn, cap: mCap, total: 0 };
    state.kbDomBuilt = true;
  }

  function positionTooltipAbove(targetEl, text) {
    var tip = $('kb-tooltip');
    var outer = $('kb-stage-outer');
    if (!tip || !outer || !targetEl) return;
    tip.textContent = text;
    tip.classList.remove('hidden');

    var outerRect = outer.getBoundingClientRect();
    var btnRect = targetEl.getBoundingClientRect();
    var cx = btnRect.left - outerRect.left + btnRect.width / 2;
    var cy = btnRect.top - outerRect.top;
    var halfW = tip.offsetWidth / 2 + 6;
    if (cx < halfW) cx = halfW;
    if (cx > outerRect.width - halfW) cx = outerRect.width - halfW;
    tip.style.left = Math.round(cx) + 'px';
    tip.style.top = Math.max(22, Math.round(cy)) + 'px';
  }

  function showKeyTooltip(btnEl, kSpec) {
    var entry = state.kbDomEls[kSpec.id];
    if (!entry) return;
    var txt = fmt(dict().keyTipFmt, {
      label: kSpec.label,
      name: kSpec.name,
      count: formatNumber(entry.count),
      pct: entry.pct
    });
    positionTooltipAbove(btnEl, txt);
  }

  function hideKeyTooltip() {
    var tip = $('kb-tooltip');
    if (tip) tip.classList.add('hidden');
  }

  function renderHeatmapAndRankings(agg) {
    ensureKeyboardDom();
    var d = dict();
    var keysMap = agg.keys || {};
    var maxKeyVal = 0;
    var topKeyId = '';
    var leftSum = 0;
    var rightSum = 0;

    for (var i = 0; i < KB_KEYS.length; i++) {
      var ks = KB_KEYS[i];
      var c = Number(keysMap[ks.id] || 0);
      if (c > maxKeyVal) {
        maxKeyVal = c;
        topKeyId = ks.id;
      }
      if (c > 0) {
        if (ks.id === 'Space') {
          leftSum += c * 0.5;
          rightSum += c * 0.5;
        } else if (ks.z < 4) {
          leftSum += c;
        } else {
          rightSum += c;
        }
      }
    }

    for (var j = 0; j < KB_KEYS.length; j++) {
      var spec = KB_KEYS[j];
      var dom = state.kbDomEls[spec.id];
      if (!dom) continue;
      var cnt = Number(keysMap[spec.id] || 0);
      var tier = heatTierIndex(cnt, maxKeyVal);
      dom.count = cnt;
      dom.tier = tier;
      dom.pct = agg.totalKeys > 0 ? ((cnt / agg.totalKeys) * 100).toFixed(1) : '0.0';
      dom.cap.className = 'kb-cap ' + HEAT_CLASSES[tier];
      dom.txt.textContent = (state.showNumbers && cnt > 0) ? formatCompactKeyNum(cnt) : spec.label;
    }

    if (state.kbMouseEl) {
      state.kbMouseEl.total = agg.totalClicks;
      state.kbMouseEl.cap.className = 'kb-cap' + (agg.totalClicks > 0 ? ' has-clicks' : ' lv-0');
      var mcSpan = $('kb-mouse-count');
      if (mcSpan) {
        mcSpan.textContent = state.showNumbers ? formatCompactKeyNum(agg.totalClicks) : '🖱';
      }
    }

    $('val-hm-total').textContent = formatNumber(agg.totalKeys);
    $('val-lb-total').textContent = formatNumber(agg.totalKeys);
    $('hm-period-label').textContent = agg.periodInfo.label;
    $('lb-period-label').textContent = agg.periodInfo.label;
    $('btn-hm-next').disabled = !agg.periodInfo.canNext;
    $('btn-lb-next').disabled = !agg.periodInfo.canNext;
    $('chk-show-numbers').checked = !!state.showNumbers;

    $('stat-top-key').textContent = (topKeyId && maxKeyVal > 0)
      ? fmt(d.topKeyFmt, { k: KB_MAP[topKeyId].name, v: formatNumber(maxKeyVal) })
      : d.topKeyEmpty;

    var handTotal = leftSum + rightSum;
    if (handTotal > 0) {
      var lPct = Math.round((leftSum / handTotal) * 100);
      $('stat-hand-split').textContent = fmt(d.handSplitFmt, { l: lPct, r: 100 - lPct });
    } else {
      $('stat-hand-split').textContent = d.handSplitEmpty;
    }

    var segBtns = document.querySelectorAll('.period-seg-btn[data-period]');
    for (var sb = 0; sb < segBtns.length; sb++) {
      segBtns[sb].classList.toggle('active', segBtns[sb].getAttribute('data-period') === state.period);
    }

    // Only rebuild Leaderboard DOM when Leaderboard tab is actually visible
    if (state.activeTab !== 'leaderboard') return;

    // Top 12 Keys Leaderboard
    var topKeysEl = $('top-keys-list');
    if (topKeysEl) {
      topKeysEl.innerHTML = '';
      var keyEntries = [];
      for (var m = 0; m < KB_KEYS.length; m++) {
        var kc = Number(keysMap[KB_KEYS[m].id] || 0);
        if (kc > 0) keyEntries.push({ spec: KB_KEYS[m], count: kc });
      }
      keyEntries.sort(function (a, b) { return b.count - a.count; });
      var top12 = keyEntries.slice(0, 12);
      if (!top12.length) {
        var emp = document.createElement('div');
        emp.className = 'lb-empty';
        emp.textContent = d.lbEmpty;
        topKeysEl.appendChild(emp);
      } else {
        var peakCnt = top12[0].count || 1;
        for (var idx = 0; idx < top12.length; idx++) {
          var item = top12[idx];
          var row = document.createElement('div');
          row.className = 'lb-item';
          var medal = idx === 0 ? '🥇' : (idx === 1 ? '🥈' : (idx === 2 ? '🥉' : '#' + (idx + 1)));
          var pctStr = agg.totalKeys > 0 ? ((item.count / agg.totalKeys) * 100).toFixed(1) + '%' : '0%';
          var barW = Math.max(4, Math.round((item.count / peakCnt) * 100));
          row.innerHTML =
            '<span class="lb-bar-bg" style="width:' + barW + '%"></span>' +
            '<span class="lb-left">' +
              '<span class="lb-rank">' + medal + '</span>' +
              '<span class="lb-key-badge">' + item.spec.label + '</span>' +
              '<span class="lb-date">' + item.spec.name + '</span>' +
            '</span>' +
            '<span class="lb-right">' +
              '<span class="lb-val">' + formatNumber(item.count) + '</span>' +
              '<span class="lb-pct">' + pctStr + '</span>' +
            '</span>';
          topKeysEl.appendChild(row);
        }
      }
    }

    renderDaysLeaderboard();
  }

  function renderDaysLeaderboard() {
    var list = $('leaderboard-list');
    if (!list) return;
    list.innerHTML = '';

    var merged = {};
    for (var i = 0; i < state.history.length; i++) {
      var h = state.history[i];
      if (h && h.date) merged[h.date] = { date: h.date, totalKeys: Number(h.totalKeys || 0) };
    }
    if (state.day && state.day.date) {
      var prevK = merged[state.day.date] ? merged[state.day.date].totalKeys : 0;
      merged[state.day.date] = { date: state.day.date, totalKeys: Math.max(prevK, Number(state.day.totalKeys || 0)) };
    }
    for (var dt in state.zoneDays) {
      if (Object.prototype.hasOwnProperty.call(state.zoneDays, dt)) {
        var pk = Number(state.zoneDays[dt].pulses || 0);
        var cur = merged[dt] ? merged[dt].totalKeys : 0;
        if (pk > cur) merged[dt] = { date: dt, totalKeys: pk };
      }
    }

    var items = [];
    for (var k in merged) {
      if (Object.prototype.hasOwnProperty.call(merged, k) && merged[k].totalKeys > 0) {
        items.push(merged[k]);
      }
    }
    items.sort(function (a, b) {
      if (b.totalKeys !== a.totalKeys) return b.totalKeys - a.totalKeys;
      return String(b.date).localeCompare(String(a.date));
    });

    var top = items.slice(0, 15);
    if (!top.length) {
      var emp = document.createElement('div');
      emp.className = 'lb-empty';
      emp.textContent = dict().lbEmpty;
      list.appendChild(emp);
      return;
    }

    var bestVal = top[0].totalKeys || 1;
    for (var r = 0; r < top.length; r++) {
      (function (entry, idx) {
        var btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'lb-item' + (entry.date === state.selectedDate ? ' is-selected' : '');
        var medal = idx === 0 ? '🥇' : (idx === 1 ? '🥈' : (idx === 2 ? '🥉' : '#' + (idx + 1)));
        var barW = Math.max(4, Math.round((entry.totalKeys / bestVal) * 100));
        btn.innerHTML =
          '<span class="lb-bar-bg" style="width:' + barW + '%"></span>' +
          '<span class="lb-left"><span class="lb-rank">' + medal + '</span>' +
          '<span class="lb-date">' + entry.date + '</span></span>' +
          '<span class="lb-right"><span class="lb-val">' + formatNumber(entry.totalKeys) + '</span></span>';
        btn.addEventListener('click', function () {
          state.demoMode = false;
          state.period = 'day';
          loadDay(entry.date);
          state.activeTab = 'heatmap';
          renderAll();
        });
        list.appendChild(btn);
      })(top[r], r);
    }
  }

  function niceMaxTick(maxVal) {
    if (maxVal <= 10) return 10;
    if (maxVal <= 50) return 50;
    if (maxVal <= 100) return 100;
    if (maxVal <= 200) return 200;
    if (maxVal <= 500) return 500;
    if (maxVal <= 1000) return 1000;
    var step = maxVal <= 4000 ? 1000 : (maxVal <= 10000 ? 2000 : 5000);
    return Math.ceil(maxVal / step) * step;
  }

  function drawEfficiencyCurve(canvas, day, themeObj, hoverHour, scaleBoost) {
    if (!canvas) return;
    var ctx = canvas.getContext('2d');
    if (!ctx) return;
    var dpr = scaleBoost || Math.min(window.devicePixelRatio || 1, 2);
    var cssW = canvas.clientWidth || 420;
    var cssH = canvas.clientHeight || 110;
    if (!scaleBoost) {
      var targetW = Math.round(cssW * dpr);
      var targetH = Math.round(cssH * dpr);
      if (canvas.width !== targetW || canvas.height !== targetH) {
        canvas.width = targetW;
        canvas.height = targetH;
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    var W = scaleBoost ? canvas.width : cssW;
    var H = scaleBoost ? canvas.height : cssH;
    var s = scaleBoost ? (W / 420) : 1;
    ctx.clearRect(0, 0, W, H);

    var padL = 42 * s;
    var padR = 14 * s;
    var padT = 12 * s;
    var padB = 22 * s;
    var plotW = W - padL - padR;
    var plotH = H - padT - padB;
    if (plotW <= 10 || plotH <= 10) return;

    var keys = day.hourlyKeys || [];
    var clicks = day.hourlyClicks || [];
    var rawMax = 0;
    for (var i = 0; i < 24; i++) {
      rawMax = Math.max(rawMax, Number(keys[i] || 0), Number(clicks[i] || 0));
    }
    var yMax = niceMaxTick(rawMax);
    var yTicks = [0, Math.round(yMax / 2), yMax];

    ctx.font = '600 ' + (10 * s) + 'px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';
    for (var t = 0; t < yTicks.length; t++) {
      var val = yTicks[t];
      var y = padT + plotH - (val / yMax) * plotH;
      ctx.strokeStyle = themeObj.gridLine;
      ctx.lineWidth = 1 * s;
      ctx.beginPath();
      ctx.moveTo(padL, y);
      ctx.lineTo(padL + plotW, y);
      ctx.stroke();
      ctx.fillStyle = themeObj.textMuted;
      ctx.fillText(formatNumber(val), padL - 6 * s, y);
    }

    var xMarks = [0, 6, 12, 18, 24];
    ctx.textBaseline = 'top';
    ctx.fillStyle = themeObj.textMuted;
    for (var xm = 0; xm < xMarks.length; xm++) {
      var hr = xMarks[xm];
      var x = padL + (hr / 24) * plotW;
      var lbl = (hr < 10 ? '0' + hr : '' + hr) + ':00';
      ctx.textAlign = hr === 24 ? 'right' : (hr === 0 ? 'left' : 'center');
      ctx.fillText(lbl, x, padT + plotH + 6 * s);
    }

    var lastHour = 23;
    if (day.date === state.todayDate && !state.demoMode) {
      var nowH = new Date().getHours();
      var maxNZ = nowH;
      for (var k = 23; k >= 0; k--) {
        if ((keys[k] || 0) > 0 || (clicks[k] || 0) > 0) {
          if (k > maxNZ) maxNZ = k;
          break;
        }
      }
      lastHour = Math.min(23, maxNZ);
    } else if (state.demoMode) {
      lastHour = 18;
    }

    function ptX(idx) { return padL + (idx / 24) * plotW; }
    function ptY(v) { return padT + plotH - (Math.max(0, v) / yMax) * plotH; }

    var grad = ctx.createLinearGradient(0, padT, 0, padT + plotH);
    grad.addColorStop(0, themeObj.lineKeysFillTop);
    grad.addColorStop(1, themeObj.lineKeysFillBottom);
    ctx.beginPath();
    ctx.moveTo(ptX(0), padT + plotH);
    for (var h = 0; h <= lastHour; h++) ctx.lineTo(ptX(h), ptY(Number(keys[h] || 0)));
    ctx.lineTo(ptX(lastHour), padT + plotH);
    ctx.closePath();
    ctx.fillStyle = grad;
    ctx.fill();

    ctx.beginPath();
    for (var h2 = 0; h2 <= lastHour; h2++) {
      if (h2 === 0) ctx.moveTo(ptX(h2), ptY(Number(keys[h2] || 0)));
      else ctx.lineTo(ptX(h2), ptY(Number(keys[h2] || 0)));
    }
    ctx.strokeStyle = themeObj.lineKeys;
    ctx.lineWidth = 2.2 * s;
    ctx.stroke();

    ctx.beginPath();
    for (var h3 = 0; h3 <= lastHour; h3++) {
      if (h3 === 0) ctx.moveTo(ptX(h3), ptY(Number(clicks[h3] || 0)));
      else ctx.lineTo(ptX(h3), ptY(Number(clicks[h3] || 0)));
    }
    ctx.strokeStyle = themeObj.lineClicks;
    ctx.lineWidth = 1.9 * s;
    ctx.setLineDash([4 * s, 3 * s]);
    ctx.stroke();
    ctx.setLineDash([]);

    if (!scaleBoost && hoverHour >= 0 && hoverHour <= 23) {
      var hx = ptX(hoverHour);
      ctx.strokeStyle = themeObj.gridLine;
      ctx.lineWidth = 1;
      ctx.setLineDash([2, 2]);
      ctx.beginPath();
      ctx.moveTo(hx, padT);
      ctx.lineTo(hx, padT + plotH);
      ctx.stroke();
      ctx.setLineDash([]);

      ctx.fillStyle = themeObj.lineKeys;
      ctx.beginPath();
      ctx.arc(hx, ptY(Number(keys[hoverHour] || 0)), 3.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = themeObj.lineClicks;
      ctx.beginPath();
      ctx.arc(hx, ptY(Number(clicks[hoverHour] || 0)), 3.1, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function renderAll() {
    var d = dict();
    var day = activeDayData();
    var themeObj = THEMES[state.theme] || THEMES.meadow;

    document.body.setAttribute('data-theme', state.theme);

    $('lbl-app-brand').textContent = d.brand;
    $('tab-btn-heatmap').textContent = d.tabHeatmap;
    $('tab-btn-leaderboard').textContent = d.tabLeaderboard;
    $('tab-btn-overview').textContent = d.tabOverview;

    $('lbl-hm-total').textContent = d.totalLabel;
    $('lbl-lb-summary').textContent = d.periodKeysLabel;
    $('lbl-show-numbers').textContent = d.showNumbers;
    $('lbl-heat-low').textContent = d.heatLow;
    $('lbl-heat-high').textContent = d.heatHigh;
    $('lbl-top-keys-title').textContent = d.topKeysTitle;
    $('lbl-top-keys-sub').textContent = d.topKeysSub;
    $('lbl-top-days-title').textContent = d.topDaysTitle;
    $('lbl-top-days-sub').textContent = d.topDaysSub;

    var segs = document.querySelectorAll('.period-seg-btn[data-period]');
    for (var si = 0; si < segs.length; si++) {
      var pv = segs[si].getAttribute('data-period');
      segs[si].textContent = pv === 'day' ? d.segDay : (pv === 'week' ? d.segWeek : d.segMonth);
    }

    var isToday = day.date === state.todayDate;
    $('hero-title').textContent = isToday ? d.title : d.titleHistory;
    $('label-keys').textContent = d.keys;
    $('label-clicks').textContent = d.clicks;
    $('chart-title').textContent = d.curveTitle;
    $('legend-keys').textContent = d.keys;
    $('legend-clicks').textContent = d.clicks;
    $('pose-exhausted').textContent = d.poseExhausted;
    $('pose-current').textContent = d.poseCurrent;
    $('pose-happy').textContent = d.poseHappy;
    $('demo-pill').textContent = d.demoOn;
    $('lbl-copy-img').textContent = d.copyImg;
    $('lbl-save-img').textContent = d.saveImg;
    $('btn-toggle-demo').textContent = state.demoMode ? d.demoBtnExit : d.demoBtnShow;

    var tabs = ['heatmap', 'leaderboard', 'overview'];
    if (tabs.indexOf(state.activeTab) < 0) state.activeTab = 'heatmap';
    for (var ti = 0; ti < tabs.length; ti++) {
      var tn = tabs[ti];
      var isCur = state.activeTab === tn;
      $('tab-btn-' + tn).classList.toggle('active', isCur);
      $('panel-' + tn).classList.toggle('hidden', !isCur);
    }

    $('report-date').textContent = day.date || todayIsoLocal();
    $('btn-next-day').disabled = !day.date || day.date >= state.todayDate;
    $('val-keys').textContent = formatNumber(day.totalKeys);
    $('val-clicks').textContent = formatNumber(day.totalClicks);

    var rankText = (day.personalRank === 1 && day.isNewRecord && day.personalRankTotalDays > 1)
      ? d.rankNew
      : (day.personalRankTotalDays <= 1 ? d.rankSolo : fmt(d.rankFmt, { n: day.personalRank || 1 }));
    $('rank-pill-text').textContent = rankText;

    var coPill = $('clockout-pill');
    var coBtn = $('btn-clock-out');
    var coLbl = $('btn-clock-out-label');
    if (day.clockOutAt) {
      coPill.textContent = fmt(d.clockedOutFmt, { t: day.clockOutAt });
      coPill.classList.remove('hidden');
      coBtn.classList.add('is-clocked-out');
      coLbl.textContent = fmt(d.btnClockedOut, { t: day.clockOutAt });
    } else {
      coPill.classList.add('hidden');
      coBtn.classList.remove('is-clocked-out');
      coLbl.textContent = d.btnClockOut;
    }
    coBtn.disabled = (day.date !== state.todayDate && !state.demoMode);
    $('demo-pill').classList.toggle('hidden', !state.demoMode);

    var img = $('cat-snapshot-img');
    var fb = $('cat-fallback-art');
    if (state.catSnapshotUrl) {
      img.src = state.catSnapshotUrl;
      img.classList.remove('hidden');
      fb.classList.add('hidden');
    } else {
      img.classList.add('hidden');
      fb.classList.remove('hidden');
    }

    var poseBtns = document.querySelectorAll('.pose-chip[data-pose]');
    for (var p = 0; p < poseBtns.length; p++) {
      poseBtns[p].classList.toggle('active', poseBtns[p].getAttribute('data-pose') === state.pose);
    }

    var dots = document.querySelectorAll('.theme-dot');
    for (var td = 0; td < dots.length; td++) {
      dots[td].classList.toggle('active', dots[td].getAttribute('data-theme-pick') === state.theme);
    }

    $('quote-text').textContent = currentQuoteText(day);

    var agg = aggregatePeriodHeatmap();
    renderHeatmapAndRankings(agg);

    if (state.activeTab === 'overview') {
      drawEfficiencyCurve($('curve-canvas'), day, themeObj, state.hoverHour, 0);
    }
  }

  // ==================== HD POSTER EXPORTER (1440x1080 HEATMAP / 1080x1440 CAT) ====================
  function roundedRectPath(ctx, x, y, w, h, r) {
    var rad = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + rad, y);
    ctx.arcTo(x + w, y, x + w, y + h, rad);
    ctx.arcTo(x + w, y + h, x, y + h, rad);
    ctx.arcTo(x, y + h, x, y, rad);
    ctx.arcTo(x, y, x + w, y, rad);
    ctx.closePath();
  }

  function loadImageEl(src) {
    return new Promise(function (resolve) {
      if (!src || src.indexOf('data:image') !== 0) {
        resolve(null);
        return;
      }
      var img = new Image();
      img.onload = function () { resolve(img); };
      img.onerror = function () { resolve(null); };
      img.src = src;
    });
  }

  function renderHeatmapPosterDataUrl() {
    var d = dict();
    var day = activeDayData();
    var agg = aggregatePeriodHeatmap();
    var themeObj = THEMES[state.theme] || THEMES.meadow;
    var W = 1440;
    var H = 1080;
    var canvas = document.createElement('canvas');
    canvas.width = W;
    canvas.height = H;
    var ctx = canvas.getContext('2d');

    var bg = ctx.createLinearGradient(0, 0, W * 0.6, H);
    bg.addColorStop(0, themeObj.bg1);
    bg.addColorStop(0.55, themeObj.bg2);
    bg.addColorStop(1, themeObj.bg3);
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    return Promise.all([
      loadImageEl(APP_LOGO_DATA_URL),
      loadImageEl(state.catSnapshotUrl)
    ]).then(function (imgs) {
      var logoImg = imgs[0];
      var catImg = imgs[1];

      if (logoImg && logoImg.naturalWidth > 0) {
        ctx.drawImage(logoImg, 64, 48, 72, 72);
      }
      ctx.fillStyle = themeObj.brandFill;
      ctx.font = '800 38px -apple-system, BlinkMacSystemFont, "Segoe UI", "PingFang SC", "Microsoft YaHei", sans-serif';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText('KuroCat · ' + d.brand, 150, 84);

      var pTitle = state.period === 'month'
        ? d.posterHeatmapMonth
        : (state.period === 'week' ? d.posterHeatmapWeek : d.posterHeatmapDay);
      ctx.fillStyle = themeObj.textMain;
      ctx.font = '800 48px -apple-system, BlinkMacSystemFont, "Segoe UI", "PingFang SC", "Microsoft YaHei", sans-serif';
      ctx.fillText(pTitle, 64, 160);

      var maxKeyVal = 0;
      var topKeyName = '--';
      for (var m = 0; m < KB_KEYS.length; m++) {
        var c = Number(agg.keys[KB_KEYS[m].id] || 0);
        if (c > maxKeyVal) {
          maxKeyVal = c;
          topKeyName = KB_KEYS[m].name + ' (' + formatNumber(c) + ')';
        }
      }

      var pills = [
        '📅 ' + agg.periodInfo.label,
        '⌨️ ' + d.totalLabel + ' ' + formatNumber(agg.totalKeys),
        '🖱️ ' + d.clicks + ' ' + formatNumber(agg.totalClicks),
        '🏆 ' + topKeyName
      ];
      ctx.font = '700 23px -apple-system, BlinkMacSystemFont, "Segoe UI", "PingFang SC", "Microsoft YaHei", sans-serif';
      var px = 64;
      var py = 212;
      for (var pi = 0; pi < pills.length; pi++) {
        var pw = ctx.measureText(pills[pi]).width + 34;
        roundedRectPath(ctx, px, py, pw, 42, 21);
        ctx.fillStyle = themeObj.pillBg;
        ctx.fill();
        ctx.fillStyle = themeObj.pillText;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(pills[pi], px + pw / 2, py + 21);
        px += pw + 12;
      }

      if (catImg && catImg.naturalWidth > 0) {
        var sc = Math.min(310 / catImg.naturalWidth, 224 / catImg.naturalHeight);
        var dw = catImg.naturalWidth * sc;
        var dh = catImg.naturalHeight * sc;
        ctx.drawImage(catImg, W - 64 - dw, 38 + (224 - dh) / 2, dw, dh);
      }

      var bx = 56;
      var by = 282;
      var bw = W - 112;
      var bh = 700;
      roundedRectPath(ctx, bx, by, bw, bh, 36);
      ctx.fillStyle = themeObj.boardBg;
      ctx.fill();
      ctx.strokeStyle = themeObj.boardBorder;
      ctx.lineWidth = 3;
      ctx.stroke();

      var kbPadX = 44;
      var kbW = bw - kbPadX * 2;
      var unitPx = kbW / KB_U_W;
      var kbH = KB_U_H * unitPx;
      var kbStartX = bx + kbPadX;
      var kbStartY = by + Math.round((bh - kbH) / 2) - 6;
      var gap = 5;

      for (var ki = 0; ki < KB_KEYS.length; ki++) {
        var ks = KB_KEYS[ki];
        var cnt = Number(agg.keys[ks.id] || 0);
        var tier = heatTierIndex(cnt, maxKeyVal);
        var kx = kbStartX + ks.x * unitPx + gap / 2;
        var ky = kbStartY + ks.y * unitPx + gap / 2;
        var kw = ks.w * unitPx - gap;
        var kh = ks.h * unitPx - gap;

        roundedRectPath(ctx, kx, ky, kw, kh, 14);
        ctx.fillStyle = themeObj.keyBg[tier];
        ctx.fill();

        ctx.fillStyle = themeObj.keyFg[tier];
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        if (state.showNumbers && cnt > 0) {
          var numStr = formatCompactKeyNum(cnt);
          ctx.font = '800 ' + (numStr.length >= 4 ? '18px' : '21px') + ' -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
          ctx.fillText(numStr, kx + kw / 2, ky + kh / 2 + 1);
        } else {
          ctx.font = '700 ' + (ks.label.length >= 4 ? '16px' : '19px') + ' -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
          ctx.fillText(ks.label, kx + kw / 2, ky + kh / 2 + 1);
        }
      }

      var mx = kbStartX + KB_MOUSE_BOX.x * unitPx + gap / 2;
      var my = kbStartY + KB_MOUSE_BOX.y * unitPx + gap / 2;
      var mw = KB_MOUSE_BOX.w * unitPx - gap;
      var mh = KB_MOUSE_BOX.h * unitPx - gap;
      roundedRectPath(ctx, mx, my, mw, mh, mw / 2);
      ctx.fillStyle = agg.totalClicks > 0 ? themeObj.mouseBg : themeObj.keyBg[0];
      ctx.fill();

      var mFg = agg.totalClicks > 0 ? themeObj.mouseFg : themeObj.keyFg[0];
      ctx.strokeStyle = mFg;
      ctx.lineWidth = 2.6;
      roundedRectPath(ctx, mx + mw / 2 - 11, my + 16, 22, 32, 11);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(mx + mw / 2, my + 22);
      ctx.lineTo(mx + mw / 2, my + 29);
      ctx.stroke();

      ctx.fillStyle = mFg;
      ctx.font = '800 19px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(formatCompactKeyNum(agg.totalClicks), mx + mw / 2, my + mh - 24);

      ctx.fillStyle = themeObj.textMuted;
      ctx.font = '700 26px -apple-system, BlinkMacSystemFont, "Segoe UI", "PingFang SC", "Microsoft YaHei", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(currentQuoteText(day), W / 2, 1032);

      return canvas.toDataURL('image/png');
    });
  }

  function refreshCatSnapshot() {
    if (!sdk || !sdk.pet) return Promise.resolve();
    return optional(function () {
      return sdk.pet.captureSnapshot({ pose: state.pose, width: 960, height: 640 });
    }).then(function (res) {
      if (res && res.dataUrl) {
        state.catSnapshotUrl = res.dataUrl;
        renderAll();
      }
    });
  }

  function loadDay(dateStr) {
    var today = state.todayDate || todayIsoLocal();
    if (dateStr > today) dateStr = today;
    state.selectedDate = dateStr || today;
    if (!sdk || !sdk.activity) {
      renderAll();
      return Promise.resolve();
    }
    return optional(function () {
      return sdk.activity.getDay(state.selectedDate);
    }).then(function (day) {
      if (day) state.day = day;
      renderAll();
    });
  }

  function loadHistory() {
    if (!sdk || !sdk.activity) return Promise.resolve();
    return optional(function () {
      return sdk.activity.getHistory(90);
    }).then(function (list) {
      if (Array.isArray(list)) {
        state.history = list;
        state.hostHistoryMap = {};
        for (var i = 0; i < list.length; i++) {
          if (list[i] && list[i].date) state.hostHistoryMap[list[i].date] = list[i];
        }
        renderAll();
      }
    });
  }

  function shiftCurrentPeriod(dir) {
    state.demoMode = false;
    var base = state.selectedDate || state.todayDate;
    var nextIso = state.period === 'week'
      ? shiftIsoDate(base, dir * 7)
      : (state.period === 'month' ? shiftIsoMonth(base, dir) : shiftIsoDate(base, dir));
    if (nextIso > state.todayDate) nextIso = state.todayDate;
    loadDay(nextIso);
  }

  function bindEvents() {
    // Main Tabs
    var mainTabBtns = document.querySelectorAll('.main-tab[data-tab]');
    for (var mt = 0; mt < mainTabBtns.length; mt++) {
      mainTabBtns[mt].addEventListener('click', function (ev) {
        var tn = ev.currentTarget.getAttribute('data-tab');
        if (tn) {
          state.activeTab = tn;
          scheduleSave();
          renderAll();
        }
      });
    }

    $('btn-hm-prev').addEventListener('click', function () { shiftCurrentPeriod(-1); });
    $('btn-hm-next').addEventListener('click', function () { shiftCurrentPeriod(1); });
    $('btn-lb-prev').addEventListener('click', function () { shiftCurrentPeriod(-1); });
    $('btn-lb-next').addEventListener('click', function () { shiftCurrentPeriod(1); });

    $('btn-prev-day').addEventListener('click', function () {
      state.demoMode = false;
      loadDay(shiftIsoDate(state.selectedDate || state.todayDate, -1));
    });
    $('btn-next-day').addEventListener('click', function () {
      if (!state.selectedDate || state.selectedDate >= state.todayDate) return;
      state.demoMode = false;
      loadDay(shiftIsoDate(state.selectedDate, 1));
    });

    $('chk-show-numbers').addEventListener('change', function (ev) {
      state.showNumbers = !!ev.currentTarget.checked;
      scheduleSave();
      renderAll();
    });

    var segBtns = document.querySelectorAll('.period-seg-btn[data-period]');
    for (var sb = 0; sb < segBtns.length; sb++) {
      segBtns[sb].addEventListener('click', function (ev) {
        var nextP = ev.currentTarget.getAttribute('data-period');
        if (nextP) {
          state.period = nextP;
          scheduleSave();
          renderAll();
        }
      });
    }

    $('rank-pill').addEventListener('click', function () {
      state.activeTab = 'leaderboard';
      renderAll();
    });

    var poseBtns = document.querySelectorAll('.pose-chip[data-pose]');
    for (var p = 0; p < poseBtns.length; p++) {
      poseBtns[p].addEventListener('click', function (ev) {
        var np = ev.currentTarget.getAttribute('data-pose');
        if (np) {
          state.pose = np;
          scheduleSave();
          refreshCatSnapshot();
        }
      });
    }
    $('btn-refresh-cat').addEventListener('click', refreshCatSnapshot);

    $('btn-quote').addEventListener('click', function () {
      state.quoteIndex += 1;
      scheduleSave();
      renderAll();
    });

    $('btn-clock-out').addEventListener('click', function () {
      var day = activeDayData();
      var d = dict();
      if (state.demoMode) {
        showToast(fmt(d.clockOutOk, { t: '18:00' }));
        return;
      }
      if (!sdk || !sdk.activity) return;
      if (day.clockOutAt) {
        optional(function () { return sdk.activity.clearClockOut(); }).then(function (updated) {
          if (updated) state.day = updated;
          renderAll();
          loadHistory();
          showToast(d.clockOutUndo);
        });
      } else {
        optional(function () { return sdk.activity.clockOut(); }).then(function (updated) {
          if (updated) state.day = updated;
          renderAll();
          loadHistory();
          showToast(fmt(d.clockOutOk, { t: (updated && updated.clockOutAt) || '' }));
        });
      }
    });

    var themeDots = document.querySelectorAll('.theme-dot');
    for (var td = 0; td < themeDots.length; td++) {
      themeDots[td].addEventListener('click', function (ev) {
        var pick = ev.currentTarget.getAttribute('data-theme-pick');
        if (pick && THEMES[pick]) {
          state.theme = pick;
          scheduleSave();
          renderAll();
        }
      });
    }

    $('btn-toggle-demo').addEventListener('click', function () {
      state.demoMode = !state.demoMode;
      renderAll();
    });

    $('btn-copy-img').addEventListener('click', function () {
      renderHeatmapPosterDataUrl().then(function (dataUrl) {
        if (sdk && sdk.image) {
          return optional(function () { return sdk.image.copyPng(dataUrl); }).then(function () {
            showToast(dict().copiedOk);
          });
        }
      });
    });

    $('btn-save-img').addEventListener('click', function () {
      var day = activeDayData();
      var fname = 'KuroCat-Heatmap-' + state.period + '-' + (day.date || todayIsoLocal()) + '.png';
      renderHeatmapPosterDataUrl().then(function (dataUrl) {
        if (sdk && sdk.image) {
          return optional(function () { return sdk.image.savePng(dataUrl, fname); }).then(function (res) {
            if (res && res.path) showToast(fmt(dict().savedOk, { path: res.path }));
          });
        }
      });
    });

    var canvas = $('curve-canvas');
    canvas.addEventListener('mousemove', function (ev) {
      var rect = canvas.getBoundingClientRect();
      var relX = ev.clientX - rect.left - 42;
      var plotW = rect.width - 56;
      if (plotW <= 0) return;
      var hr = Math.max(0, Math.min(23, Math.round((relX / plotW) * 24)));
      if (hr !== state.hoverHour) {
        state.hoverHour = hr;
        var day = activeDayData();
        $('chart-hover-readout').textContent = fmt(dict().hourReadout, {
          h: hr < 10 ? '0' + hr : '' + hr,
          k: formatNumber(day.hourlyKeys[hr] || 0),
          c: formatNumber(day.hourlyClicks[hr] || 0)
        });
        drawEfficiencyCurve(canvas, day, THEMES[state.theme] || THEMES.meadow, state.hoverHour, 0);
      }
    });
    canvas.addEventListener('mouseleave', function () {
      state.hoverHour = -1;
      $('chart-hover-readout').textContent = '';
      drawEfficiencyCurve(canvas, activeDayData(), THEMES[state.theme] || THEMES.meadow, -1, 0);
    });
    window.addEventListener('resize', function () {
      hideKeyTooltip();
      if (state.resizeTimer) clearTimeout(state.resizeTimer);
      state.resizeTimer = setTimeout(function () {
        state.resizeTimer = null;
        if (state.activeTab === 'overview') {
          drawEfficiencyCurve(canvas, activeDayData(), THEMES[state.theme] || THEMES.meadow, state.hoverHour, 0);
        }
      }, 120);
    });
  }

  function bootstrap() {
    var logoEl = $('brand-logo-img');
    if (logoEl && APP_LOGO_DATA_URL && APP_LOGO_DATA_URL.indexOf('data:image') === 0) {
      logoEl.src = APP_LOGO_DATA_URL;
    }
    renderFallbackCatSvg();
    ensureKeyboardDom();
    state.todayDate = todayIsoLocal();
    state.selectedDate = state.todayDate;
    bindEvents();

    if (!sdk) {
      state.demoMode = true;
      renderAll();
      return;
    }

    window.addEventListener('pagehide', function () { cleanupStage('close'); }, { once: true });

    optional(function () { return sdk.ready(); }).then(function (init) {
      if (!init) {
        state.demoMode = true;
        renderAll();
        return null;
      }
      var loc = init.locale ? String(init.locale).toLowerCase() : 'zh-cn';
      state.lang = loc.indexOf('zh') === 0 ? 'zh' : 'en';
      if (init.petMeta) state.catMeta = init.petMeta;

      if (sdk.on) {
        state.unsubs.push(sdk.on('activity-tick', function (liveDay) {
          if (liveDay && liveDay.date === state.selectedDate) {
            state.day = liveDay;
            if (!state.demoMode) scheduleUiRender();
            syncDockHud(false);
          }
        }));
        state.unsubs.push(sdk.on('pet-changed', refreshCatSnapshot));
      }

      if (sdk.pet && sdk.pet.on) {
        state.unsubs.push(sdk.pet.on('privacyChanged', handlePrivacyChanged));
        state.unsubs.push(sdk.pet.on('keyPulse', function (ev) {
          var hand = (ev && ev.hand === 'R') ? 'R' : 'L';
          var zRaw = (ev && typeof ev.zone === 'number') ? Math.max(0, Math.min(3, Math.floor(ev.zone))) : Math.floor(Math.random() * 4);
          var zIdx = (hand === 'R' ? 4 : 0) + zRaw;
          recordZonePulse(zIdx);
        }));
      }

      return Promise.all([
        optional(function () { return sdk.storage.get('typing_heatmap_v1'); }),
        optional(function () { return sdk.activity ? sdk.activity.getDay(state.todayDate) : null; }),
        optional(function () { return sdk.activity ? sdk.activity.getHistory(90) : []; })
      ]);
    }).then(function (results) {
      if (!results || state.stopped) return;
      var saved = results[0];
      var day = results[1];
      var history = results[2];

      if (saved && typeof saved === 'object') {
        if (saved.days && typeof saved.days === 'object') {
          state.zoneDays = saved.days;
        }
        var pf = saved.prefs;
        if (pf && typeof pf === 'object') {
          if (pf.theme && THEMES[pf.theme]) state.theme = pf.theme;
          if (pf.activeTab && (pf.activeTab === 'heatmap' || pf.activeTab === 'leaderboard' || pf.activeTab === 'overview')) {
            state.activeTab = pf.activeTab;
          }
          if (pf.period) state.period = pf.period;
          if (typeof pf.showNumbers === 'boolean') state.showNumbers = pf.showNumbers;
          if (pf.pose) state.pose = pf.pose;
          if (typeof pf.quoteIndex === 'number') state.quoteIndex = pf.quoteIndex;
        }
      }

      if (day) {
        state.day = day;
        if (day.date) {
          state.todayDate = day.date;
          state.selectedDate = day.date;
        }
      }
      if (Array.isArray(history)) {
        state.history = history;
        state.hostHistoryMap = {};
        for (var i = 0; i < history.length; i++) {
          if (history[i] && history[i].date) state.hostHistoryMap[history[i].date] = history[i];
        }
      }

      renderAll();
      syncDockHud(true);
      refreshCatSnapshot();
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', bootstrap);
  } else {
    bootstrap();
  }
})();
