(function () {
  'use strict';

  var APP_LOGO_DATA_URL = 'data:image/png;base64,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';

  var THEMES = {
    lavender: {
      bg1: '#fbf9ff',
      bg2: '#f4eefc',
      bg3: '#e1d3f5',
      glowTop: 'rgba(180, 146, 245, 0.22)',
      glowBottom: 'rgba(140, 110, 214, 0.20)',
      textMain: '#2a223a',
      textMuted: '#766c8c',
      accentPrimary: '#4e3b7a',
      accentComp: '#c26a1b',
      lineKeys: '#5b4398',
      lineKeysFillTop: 'rgba(91, 67, 152, 0.20)',
      lineKeysFillBottom: 'rgba(91, 67, 152, 0.01)',
      lineClicks: '#2b9a92',
      pillBg: '#dfd3f6',
      pillText: '#563f8b',
      titlePillBg: 'rgba(245, 158, 11, 0.18)',
      titlePillText: '#9a5408',
      cardBg: 'rgba(255, 255, 255, 0.90)',
      cardBorder: 'rgba(169, 148, 214, 0.30)',
      chartBg: 'rgba(255, 255, 255, 0.78)',
      gridLine: 'rgba(128, 110, 168, 0.18)',
      clockBg: 'rgba(43, 154, 146, 0.15)',
      clockText: '#227c75',
      brandFill: '#33254b'
    },
    cream: {
      bg1: '#fffdf8',
      bg2: '#fcf5e8',
      bg3: '#f2e2c7',
      glowTop: 'rgba(230, 180, 110, 0.22)',
      glowBottom: 'rgba(210, 154, 90, 0.18)',
      textMain: '#35281c',
      textMuted: '#84705d',
      accentPrimary: '#6b4423',
      accentComp: '#a15219',
      lineKeys: '#b86228',
      lineKeysFillTop: 'rgba(184, 98, 40, 0.18)',
      lineKeysFillBottom: 'rgba(184, 98, 40, 0.01)',
      lineClicks: '#2e8b82',
      pillBg: '#f2dec2',
      pillText: '#7e4b22',
      titlePillBg: 'rgba(184, 98, 40, 0.16)',
      titlePillText: '#8c4514',
      cardBg: 'rgba(255, 255, 255, 0.88)',
      cardBorder: 'rgba(201, 162, 112, 0.30)',
      chartBg: 'rgba(255, 255, 255, 0.78)',
      gridLine: 'rgba(160, 128, 92, 0.18)',
      clockBg: 'rgba(46, 139, 130, 0.14)',
      clockText: '#236e66',
      brandFill: '#45301f'
    },
    midnight: {
      bg1: '#201e2f',
      bg2: '#171522',
      bg3: '#100f18',
      glowTop: 'rgba(167, 139, 250, 0.20)',
      glowBottom: 'rgba(69, 209, 198, 0.16)',
      textMain: '#f4f1fc',
      textMuted: '#9d94b8',
      accentPrimary: '#e4d8ff',
      accentComp: '#fbbf24',
      lineKeys: '#a78bfa',
      lineKeysFillTop: 'rgba(167, 139, 250, 0.25)',
      lineKeysFillBottom: 'rgba(167, 139, 250, 0.01)',
      lineClicks: '#45d1c6',
      pillBg: 'rgba(167, 139, 250, 0.22)',
      pillText: '#dfd2ff',
      titlePillBg: 'rgba(251, 191, 36, 0.20)',
      titlePillText: '#fde68a',
      cardBg: 'rgba(255, 255, 255, 0.07)',
      cardBorder: 'rgba(188, 170, 240, 0.20)',
      chartBg: 'rgba(255, 255, 255, 0.06)',
      gridLine: 'rgba(190, 178, 224, 0.14)',
      clockBg: 'rgba(69, 209, 198, 0.18)',
      clockText: '#6de6dc',
      brandFill: '#f4f1fc'
    },
    obsidian: {
      bg1: '#151914',
      bg2: '#0f120f',
      bg3: '#090b09',
      glowTop: 'rgba(198, 244, 50, 0.18)',
      glowBottom: 'rgba(56, 189, 248, 0.15)',
      textMain: '#f5f9f2',
      textMuted: '#97a695',
      accentPrimary: '#d8ff5e',
      accentComp: '#fbbf24',
      lineKeys: '#c6f432',
      lineKeysFillTop: 'rgba(198, 244, 50, 0.22)',
      lineKeysFillBottom: 'rgba(198, 244, 50, 0.01)',
      lineClicks: '#38bdf8',
      pillBg: 'rgba(198, 244, 50, 0.18)',
      pillText: '#d8ff5e',
      titlePillBg: 'rgba(56, 189, 248, 0.18)',
      titlePillText: '#7dd3fc',
      cardBg: 'rgba(255, 255, 255, 0.05)',
      cardBorder: 'rgba(198, 244, 50, 0.20)',
      chartBg: 'rgba(255, 255, 255, 0.04)',
      gridLine: 'rgba(198, 244, 50, 0.13)',
      clockBg: 'rgba(56, 189, 248, 0.18)',
      clockText: '#7dd3fc',
      brandFill: '#f5f9f2'
    }
  };

  var DAILY_TITLES = [
    {
      id: 'keyboard_god',
      emoji: '🔥',
      zh: '键盘战神',
      zhTw: '鍵盤戰神',
      en: 'Keyboard God',
      ja: 'キーボード戦神',
      ko: '키보드 전신',
      zhRule: '单日按键 ≥ 25,000，键盘火星四溅',
      enRule: '25,000+ keystrokes in a single day'
    },
    {
      id: 'night_owl',
      emoji: '🌙',
      zh: '午夜敲键侠',
      zhTw: '午夜敲鍵俠',
      en: 'Midnight Coder',
      ja: '真夜中タイパー',
      ko: '심야 타이퍼',
      zhRule: '00:00–04:59 按键 ≥ 400 且占当日 ≥ 20%',
      enRule: '400+ late-night keys (00:00–04:59, ≥20% of day)'
    },
    {
      id: 'early_bird',
      emoji: '🌅',
      zh: '早八先遣猫',
      zhTw: '早八先遣貓',
      en: 'Early Bird Cat',
      ja: '朝活にゃんこ',
      ko: '얼리버드 냥이',
      zhRule: '06:00–09:59 达到当日巅峰且按键 ≥ 1,200',
      enRule: 'Peak hour in 06:00–09:59 with 1,200+ keys'
    },
    {
      id: 'code_bulldozer',
      emoji: '⚡',
      zh: '代码推土机',
      zhTw: '程式碼推土機',
      en: 'Code Bulldozer',
      ja: '爆速コーダー',
      ko: '코드 불도저',
      zhRule: '单日按键 ≥ 10,000 且按键/点击 ≥ 4',
      enRule: '10,000+ keys with high keyboard-to-click ratio'
    },
    {
      id: 'mouse_sniper',
      emoji: '🎯',
      zh: '精准点点侠',
      zhTw: '精準點點俠',
      en: 'Click Sniper',
      ja: '精密クリッカー',
      ko: '정밀 클릭 마스터',
      zhRule: '单日鼠标点击 ≥ 2,000 且点击占比 ≥ 40%',
      enRule: '2,000+ mouse clicks (≥40% of total actions)'
    },
    {
      id: 'desk_guardian',
      emoji: '🐾',
      zh: '桌面铁杆搭子',
      zhTw: '桌面鐵桿搭子',
      en: 'Desk Guardian',
      ja: 'デスク相棒',
      ko: '데스크 단짝',
      zhRule: '当日小猫陪伴时长 ≥ 6 小时',
      enRule: '6+ hours of desktop cat companionship today'
    },
    {
      id: 'steady_paw',
      emoji: '✨',
      zh: '稳健输出手',
      zhTw: '穩健輸出手',
      en: 'Steady Paws',
      ja: '安定ワーカー',
      ko: '꾸준한 워커',
      zhRule: '单日按键 ≥ 3,000 或陪伴 ≥ 2 小时',
      enRule: '3,000+ keys or 2+ hours accompanied today'
    },
    {
      id: 'warm_companion',
      emoji: '☕',
      zh: '暖心陪护员',
      zhTw: '暖心陪護員',
      en: 'Cozy Companion',
      ja: 'まったり同伴',
      ko: '포근한 동반자',
      zhRule: '当日小猫陪伴 ≥ 30 分钟，轻松自在',
      enRule: '30+ minutes of calm companionship today'
    },
    {
      id: 'zen_napper',
      emoji: '🐟',
      zh: '优雅摸鱼猫',
      zhTw: '優雅摸魚貓',
      en: 'Zen Napper',
      ja: '優雅なお昼寝猫',
      ko: '여유로운 냥이',
      zhRule: '轻松蓄能中，猫咪陪你随时开机',
      enRule: 'Warming up & enjoying peaceful desk vibes'
    }
  ];

  var I18N = {
    zh: {
      title: '今日全服战绩',
      titleHistory: '历史全服战绩',
      titleLocal: '今日打字战绩',
      titleHistoryLocal: '历史打字战绩',
      titleNamed: '{cat} · 今日全服战绩',
      titleHistoryNamed: '{cat} · 历史全服战绩',
      titleLocalNamed: '{cat} · 今日打字战绩',
      titleHistoryLocalNamed: '{cat} · 历史打字战绩',
      keys: '按键次数',
      clicks: '鼠标点击',
      companion: '陪伴时间',
      curveTitle: '效率曲线 · 每小时',
      globalSyncing: '🏆 全服同步中…',
      globalRankBeat: '🏆 全服第 {n} 名 · 超越 {p}%',
      globalRankTop1: '👑 全服第 1 名 · 登顶榜首',
      globalRankSolo: '🏆 全服第 1 名 · 首发占榜',
      globalRankOnly: '🏆 全服第 {n} 名',
      globalUnranked: '🌐 全服 {total} 位猫友在榜',
      localRankFmt: '个人第 {n} 名（离线）',
      localRankUpgradeFmt: '个人第 {n} 名 · 升级解锁全服',
      localRankPureFmt: '个人第 {n} 名',
      localRankNew: '个人第 1 名 · 历史新高',
      localRankSolo: '个人第 1 名',
      tabGlobalKeys: '🏆 全服按键',
      tabGlobalComp: '⏱️ 全服陪伴',
      tabPersonal: '📅 个人历史',
      lbSummaryGlobalKeys: '按今日按键降序 · 全服 {total} 位猫友 · 人均 {avgK} 键',
      lbSummaryGlobalComp: '按今日陪伴降序 · 全服 {total} 位猫友 · 人均 {avgC}',
      lbSummaryPersonal: '本地历史（按日按键降序，共 {total} 天，点日期切换）',
      lbSummaryOffline: '当前离线或网络异常，已自动切换为本地个人榜',
      lbSummaryUpgrade: '全服战绩榜需更新 KuroCat 客户端至 v5.3.0+，当前已自动显示本地个人榜',
      lbSummaryDisabled: '全服排名已关闭，仅在本地统计个人历史（可随时在底部重新开启）',
      lbEmptyGlobal: '今日暂无全服上榜记录，敲几个字成为今日首位榜首吧！',
      lbEmptyPersonal: '暂无历史统计记录',
      lbMeFmt: '我的全服排名：第 {n} 名（{extra}）',
      lbMeBeat: '超越 {p}% 猫友',
      titleDrawerHeading: '🏅 今日称号与全图鉴',
      titleCurrentFmt: '当前称号：{emoji} {name} — {rule}',
      subAvgKeys: '全服均 {v}',
      subBestKeys: '最高 {v}',
      subPeakHour: '巅峰 {h}:00',
      subNoPeak: '等待起飞',
      subActive: '活跃 {t}',
      subCompRank: '陪伴第 {n} 名',
      streakFmt: '🔥 连打 {n} 天',
      cpmFmt: '⚡ {v} CPM',
      clockedOutFmt: '已下班 {t}',
      btnClockOut: '手动下班打卡',
      btnClockedOut: '已下班 {t} ✓（点此撤销）',
      scheduleOff: '下班提醒：关',
      scheduleOn: '下班时间 {t}',
      lblEnable: '开启每日下班提醒',
      lblTime: '下班时间',
      lblAutoOpen: '到点自动弹出今日战绩',
      lblGlobalEnable: '参与全服战绩排名（关闭仅本地）',
      globalToggleOn: '🌐 全服榜：开',
      globalToggleOff: '🔒 仅本地',
      globalTurnedOn: '已开启全服战绩排名，正在同步最新名次…',
      globalTurnedOff: '已关闭全服排名并撤下今日榜上记录，切换为纯本地统计',
      copyImg: '复制战绩图',
      saveImg: '保存高清 PNG',
      openSource: '查看开源代码 ↗',
      privacy: '🔒 仅同步脱敏数字 · 输密码自动暂停',
      privacyLocal: '🔒 纯本地统计 · 输密码自动暂停',
      pausedBanner: '统计开关已暂停，请在右键菜单「互动」中重新开启此技能。',
      poseExhausted: '累瘫',
      poseCurrent: '当前',
      poseHappy: '开心',
      demoOn: '示例预览',
      demoBtnShow: '预览示例',
      demoBtnExit: '返回真实数据',
      copiedOk: '全服战绩图已复制到剪贴板，可直接粘贴分享！',
      savedOk: '高清战绩图已保存：{path}',
      clockOutOk: '已打卡下班（{t}），全服战绩已更新！',
      clockOutUndo: '已撤销今日下班打卡',
      refreshedOk: '全服战绩榜已刷新！',
      offlineRefresh: '当前离线，显示本地数据',
      hourReadout: '{h}:00 · 按键 {k} · 点击 {c}',
      unitKeys: '键',
      unitMin: '{n} 分钟',
      unitSec: '{n} 秒',
      quotes: {
        idle: [
          '今天也在认真摸鱼，猫咪先睡一觉。',
          '键盘还凉着呢，猫猫等你开第一行字。',
          '风平浪静的一天，小猫决定先打个盹。'
        ],
        light: [
          '手感刚好，不急不躁，猫咪陪你慢慢敲。',
          '今日主打一个优雅输出，拒绝内耗。',
          '节奏稳稳的，猫猫给你点个赞。'
        ],
        heavy: [
          '键盘还撑得住，猫咪先累瘫了。',
          '今天的键盘冒着微光，猫爪已经敲到发烫。',
          '高效搬砖的一天，建议给自己加顿好的！'
        ],
        extreme: [
          '键盘差点冒火星，猫咪已经彻底累瘫了。',
          '今日手速封神，快给小猫加一根龙虾猫条！',
          '纯正打工人天花板，猫猫申请提前下班。'
        ],
        night: [
          '深夜还在敲？猫咪已经替你困到闭眼了。',
          '熬夜战神上线，但猫猫提醒你早点休息。'
        ]
      }
    },
    'zh-tw': {
      title: '今日全服戰績',
      titleHistory: '歷史全服戰績',
      titleLocal: '今日打字戰績',
      titleHistoryLocal: '歷史打字戰績',
      titleNamed: '{cat} · 今日全服戰績',
      titleHistoryNamed: '{cat} · 歷史全服戰績',
      titleLocalNamed: '{cat} · 今日打字戰績',
      titleHistoryLocalNamed: '{cat} · 歷史打字戰績',
      keys: '按鍵次數',
      clicks: '滑鼠點擊',
      companion: '陪伴時間',
      curveTitle: '效率曲線 · 每小時',
      globalSyncing: '🏆 全服同步中…',
      globalRankBeat: '🏆 全服第 {n} 名 · 超越 {p}%',
      globalRankTop1: '👑 全服第 1 名 · 登頂榜首',
      globalRankSolo: '🏆 全服第 1 名 · 首發占榜',
      globalRankOnly: '🏆 全服第 {n} 名',
      globalUnranked: '🌐 全服 {total} 位貓友在榜',
      localRankFmt: '個人第 {n} 名（離線）',
      localRankUpgradeFmt: '個人第 {n} 名 · 升級解鎖全服',
      localRankPureFmt: '個人第 {n} 名',
      localRankNew: '個人第 1 名 · 歷史新高',
      localRankSolo: '個人第 1 名',
      tabGlobalKeys: '🏆 全服按鍵',
      tabGlobalComp: '⏱️ 全服陪伴',
      tabPersonal: '📅 個人歷史',
      lbSummaryGlobalKeys: '依今日按鍵降序 · 全服 {total} 位貓友 · 人均 {avgK} 鍵',
      lbSummaryGlobalComp: '依今日陪伴降序 · 全服 {total} 位貓友 · 人均 {avgC}',
      lbSummaryPersonal: '本機歷史（依日按鍵降序，共 {total} 天，點擊日期切換）',
      lbSummaryOffline: '目前離線或網路異常，已自動切換為本機個人榜',
      lbSummaryUpgrade: '全服戰績榜需更新 KuroCat 用戶端至 v5.3.0+，目前已自動顯示本機個人榜',
      lbSummaryDisabled: '全服排名已關閉，僅在本機統計個人歷史（可隨時在底部重新開啟）',
      lbEmptyGlobal: '今日尚無全服上榜紀錄，敲幾個字成為今日榜首吧！',
      lbEmptyPersonal: '尚無歷史統計紀錄',
      lbMeFmt: '我的全服排名：第 {n} 名（{extra}）',
      lbMeBeat: '超越 {p}% 貓友',
      titleDrawerHeading: '🏅 今日稱號與全圖鑑',
      titleCurrentFmt: '目前稱號：{emoji} {name} — {rule}',
      subAvgKeys: '全服均 {v}',
      subBestKeys: '最高 {v}',
      subPeakHour: '巔峰 {h}:00',
      subNoPeak: '等待起飛',
      subActive: '活躍 {t}',
      subCompRank: '陪伴第 {n} 名',
      streakFmt: '🔥 連打 {n} 天',
      cpmFmt: '⚡ {v} CPM',
      clockedOutFmt: '已下班 {t}',
      btnClockOut: '手動下班打卡',
      btnClockedOut: '已下班 {t} ✓（點此撤銷）',
      scheduleOff: '下班提醒：關',
      scheduleOn: '下班時間 {t}',
      lblEnable: '開啟每日下班提醒',
      lblTime: '下班時間',
      lblAutoOpen: '到點自動彈出今日戰績',
      lblGlobalEnable: '參與全服戰績排名（關閉僅本機）',
      globalToggleOn: '🌐 全服榜：開',
      globalToggleOff: '🔒 僅本機',
      globalTurnedOn: '已開啟全服戰績排名，正在同步最新名次…',
      globalTurnedOff: '已關閉全服排名並撤下今日榜上紀錄，切換為純本機統計',
      copyImg: '複製戰績圖',
      saveImg: '儲存高清 PNG',
      openSource: '查看開源程式碼 ↗',
      privacy: '🔒 僅同步去識別化數字 · 輸密碼自動暫停',
      privacyLocal: '🔒 純本機統計 · 輸密碼自動暫停',
      pausedBanner: '統計開關已暫停，請在右鍵選單「互動」中重新開啟此技能。',
      poseExhausted: '累癱',
      poseCurrent: '目前',
      poseHappy: '開心',
      demoOn: '範例預覽',
      demoBtnShow: '預覽範例',
      demoBtnExit: '返回真實資料',
      copiedOk: '全服戰績圖已複製到剪貼簿！',
      savedOk: '高清戰績圖已儲存：{path}',
      clockOutOk: '已打卡下班（{t}），全服戰績已更新！',
      clockOutUndo: '已撤銷今日下班打卡',
      refreshedOk: '全服戰績榜已更新！',
      offlineRefresh: '目前離線，顯示本機資料',
      hourReadout: '{h}:00 · 按鍵 {k} · 點擊 {c}',
      unitKeys: '鍵',
      unitMin: '{n} 分鐘',
      unitSec: '{n} 秒',
      quotes: {
        idle: ['今天也在認真摸魚，貓咪先睡一覺。', '鍵盤還涼著呢，貓貓等你開第一行字。'],
        light: ['手感剛好，不急不躁，貓咪陪你慢慢敲。', '節奏穩穩的，貓貓給你點個讚。'],
        heavy: ['鍵盤還撐得住，貓咪先累癱了。', '高效輸出的一天，記得犒勞自己！'],
        extreme: ['鍵盤差點冒火星，貓咪已經徹底累癱了。', '今日手速封神，快給小貓加根貓條！'],
        night: ['深夜還在敲？貓咪已經替你睏到閉眼了。']
      }
    },
    en: {
      title: 'Global Daily Report',
      titleHistory: 'Global History Report',
      titleLocal: 'Daily Typing Report',
      titleHistoryLocal: 'Typing History Report',
      titleNamed: '{cat} · Global Daily Report',
      titleHistoryNamed: '{cat} · History Report',
      titleLocalNamed: '{cat} · Daily Typing Report',
      titleHistoryLocalNamed: '{cat} · Typing History',
      keys: 'Keystrokes',
      clicks: 'Mouse Clicks',
      companion: 'Companion',
      curveTitle: 'Efficiency Curve · Hourly',
      globalSyncing: '🏆 Syncing Global…',
      globalRankBeat: '🏆 Global #{n} · Top {top}%',
      globalRankTop1: '👑 Global #1 · Leading All',
      globalRankSolo: '🏆 Global #1 · First Today',
      globalRankOnly: '🏆 Global #{n}',
      globalUnranked: '🌐 {total} Cats Online Today',
      localRankFmt: 'Local #{n} (Offline)',
      localRankUpgradeFmt: 'Local #{n} · Update for Global',
      localRankPureFmt: 'Local #{n}',
      localRankNew: 'Local #1 · Personal Best',
      localRankSolo: 'Local #1',
      tabGlobalKeys: '🏆 Global Keys',
      tabGlobalComp: '⏱️ Companion',
      tabPersonal: '📅 My History',
      lbSummaryGlobalKeys: 'Ranked by daily keystrokes · {total} cats · Avg {avgK}',
      lbSummaryGlobalComp: 'Ranked by companion time · {total} cats · Avg {avgC}',
      lbSummaryPersonal: 'Local history by daily keys ({total} days, click a day)',
      lbSummaryOffline: 'Offline — showing local personal rank',
      lbSummaryUpgrade: 'Global leaderboard requires KuroCat v5.3.0+ — showing local personal rank',
      lbSummaryDisabled: 'Global ranking is OFF — local-only stats (re-enable anytime below)',
      lbEmptyGlobal: 'No global entries yet today. Type a few keys to claim #1!',
      lbEmptyPersonal: 'No local history yet',
      lbMeFmt: 'My Global Rank: #{n} ({extra})',
      lbMeBeat: 'Beat {p}%',
      titleDrawerHeading: '🏅 Daily Title & Gallery',
      titleCurrentFmt: 'Earned: {emoji} {name} — {rule}',
      subAvgKeys: 'Avg {v}',
      subBestKeys: 'Best {v}',
      subPeakHour: 'Peak {h}:00',
      subNoPeak: 'Warming up',
      subActive: 'Active {t}',
      subCompRank: 'Comp #{n}',
      streakFmt: '🔥 {n}d streak',
      cpmFmt: '⚡ {v} CPM',
      clockedOutFmt: 'Off work {t}',
      btnClockOut: 'Clock Out Now',
      btnClockedOut: 'Clocked out {t} ✓ (Undo)',
      scheduleOff: 'Clock-out alert: Off',
      scheduleOn: 'Clock out {t}',
      lblEnable: 'Daily clock-out reminder',
      lblTime: 'Clock-out time',
      lblAutoOpen: 'Auto-open report at clock-out',
      lblGlobalEnable: 'Join global daily ranking (off = local only)',
      globalToggleOn: '🌐 Global: ON',
      globalToggleOff: '🔒 Local Only',
      globalTurnedOn: 'Global ranking enabled — syncing rank…',
      globalTurnedOff: 'Global ranking turned off & removed today’s entry (local-only mode)',
      copyImg: 'Copy Poster',
      saveImg: 'Save HD PNG',
      openSource: 'Source Code ↗',
      privacy: '🔒 Syncs counts only · Pauses on passwords',
      privacyLocal: '🔒 100% Local · Pauses on passwords',
      pausedBanner: 'Tracking is paused. Re-enable this skill under Interact menu.',
      poseExhausted: 'Tired',
      poseCurrent: 'Live',
      poseHappy: 'Happy',
      demoOn: 'Demo Preview',
      demoBtnShow: 'Preview Demo',
      demoBtnExit: 'Back to Real Data',
      copiedOk: 'Global report poster copied to clipboard!',
      savedOk: 'Saved HD poster: {path}',
      clockOutOk: 'Clocked out at {t}. Global stats updated!',
      clockOutUndo: 'Clock-out mark cleared',
      refreshedOk: 'Global leaderboard refreshed!',
      offlineRefresh: 'Offline — showing local data',
      hourReadout: '{h}:00 · {k} keys · {c} clicks',
      unitKeys: 'keys',
      unitMin: '{n}m',
      unitSec: '{n}s',
      quotes: {
        idle: ['Quiet keyboard today. The cat is enjoying a peaceful nap.', 'Waiting for your first burst of inspiration.'],
        light: ['Smooth and steady rhythm—your cat approves.', 'Calm focus, clean output, happy paws.'],
        heavy: ['The keyboard survived, but your cat is completely wiped out.', 'Solid hustle today. Time to stretch those paws!'],
        extreme: ['Sparks flew off the keyboard—your cat earned extra treats!', 'Peak keyboard warrior mode unlocked today.'],
        night: ['Late-night typing shift? Your cat is already half asleep.', 'Midnight grind detected—don’t forget to rest!']
      }
    }
  };

  var DEMO_DAY = {
    date: '',
    totalKeys: 18091,
    totalClicks: 2030,
    hourlyKeys: [0, 0, 0, 0, 0, 0, 0, 0, 120, 460, 3080, 3680, 2760, 2410, 1340, 2240, 1180, 821, 0, 0, 0, 0, 0, 0],
    hourlyClicks: [0, 0, 0, 0, 0, 0, 0, 0, 22, 65, 365, 290, 255, 210, 175, 238, 225, 185, 0, 0, 0, 0, 0, 0],
    peakHour: 11,
    clockOutAt: '18:00',
    personalRank: 1,
    personalRankTotalDays: 14,
    bestKeys: 18091,
    isNewRecord: true,
    streakDays: 5,
    trackingEnabled: true,
    companionMins: 402,
    activeMins: 255,
    companionSecsToday: 24120,
    totalCompanionMins: 4820
  };

  var DEMO_GLOBAL_KEYS = {
    ok: true,
    metric: 'keys',
    totalPlayers: 1428,
    avgKeys: 8420,
    avgClicks: 1840,
    avgCompanionMins: 312,
    entries: [
      { rank: 1, playerId: 'demo_1', playerName: '深夜键盘猫', breed: 'black', totalKeys: 39420, totalClicks: 4210, companionMins: 585, titleId: 'keyboard_god', isMe: false },
      { rank: 2, playerId: 'demo_2', playerName: '橘座大人', breed: 'orange', totalKeys: 31280, totalClicks: 3120, companionMins: 510, titleId: 'keyboard_god', isMe: false },
      { rank: 3, playerId: 'demo_3', playerName: '奶牛咖啡师', breed: 'cow', totalKeys: 26540, totalClicks: 2890, companionMins: 472, titleId: 'keyboard_god', isMe: false },
      { rank: 4, playerId: 'demo_me', playerName: '煤球（我）', breed: 'black', totalKeys: 18091, totalClicks: 2030, companionMins: 402, titleId: 'code_bulldozer', isMe: true },
      { rank: 5, playerId: 'demo_5', playerName: '三花摸鱼中', breed: 'calico', totalKeys: 14220, totalClicks: 3650, companionMins: 368, titleId: 'desk_guardian', isMe: false }
    ],
    me: {
      rank: 4,
      totalPlayers: 1428,
      beatPercent: 99.7,
      keysRank: 4,
      companionRank: 5,
      playerName: '煤球（我）',
      totalKeys: 18091,
      totalClicks: 2030,
      companionMins: 402,
      titleId: 'code_bulldozer'
    }
  };

  var DEMO_GLOBAL_COMP = {
    ok: true,
    metric: 'companion',
    totalPlayers: 1428,
    avgKeys: 8420,
    avgClicks: 1840,
    avgCompanionMins: 312,
    entries: [
      { rank: 1, playerId: 'demo_c1', playerName: '桌面守望橘', breed: 'orange', totalKeys: 12460, totalClicks: 2180, companionMins: 645, titleId: 'desk_guardian', isMe: false },
      { rank: 2, playerId: 'demo_c2', playerName: '暖心布偶猫', breed: 'ragdoll', totalKeys: 9680, totalClicks: 1640, companionMins: 598, titleId: 'desk_guardian', isMe: false },
      { rank: 3, playerId: 'demo_1', playerName: '深夜键盘猫', breed: 'black', totalKeys: 39420, totalClicks: 4210, companionMins: 585, titleId: 'keyboard_god', isMe: false },
      { rank: 4, playerId: 'demo_2', playerName: '橘座大人', breed: 'orange', totalKeys: 31280, totalClicks: 3120, companionMins: 510, titleId: 'keyboard_god', isMe: false },
      { rank: 5, playerId: 'demo_me', playerName: '煤球（我）', breed: 'black', totalKeys: 18091, totalClicks: 2030, companionMins: 402, titleId: 'code_bulldozer', isMe: true }
    ],
    me: {
      rank: 5,
      totalPlayers: 1428,
      beatPercent: 99.6,
      keysRank: 4,
      companionRank: 5,
      playerName: '煤球（我）',
      totalKeys: 18091,
      totalClicks: 2030,
      companionMins: 402,
      titleId: 'code_bulldozer'
    }
  };

  var FALLBACK_CAT_SVG =
    '<svg viewBox="0 0 280 210" width="236" height="176" fill="none" xmlns="http://www.w3.org/2000/svg">' +
    '<ellipse cx="42" cy="176" rx="18" ry="12" fill="#f3f2ee" stroke="#d5d3cc" stroke-width="2"/>' +
    '<line x1="42" y1="164" x2="42" y2="175" stroke="#bcb9b0" stroke-width="1.6"/>' +
    '<rect x="66" y="156" width="194" height="40" rx="10" fill="#23252c" stroke="#363945" stroke-width="2"/>' +
    '<rect x="75" y="163" width="24" height="11" rx="3" fill="#e88a2a"/>' +
    '<rect x="103" y="163" width="18" height="11" rx="3" fill="#f5f3ec"/>' +
    '<rect x="125" y="163" width="18" height="11" rx="3" fill="#f5f3ec"/>' +
    '<rect x="147" y="163" width="18" height="11" rx="3" fill="#f5f3ec"/>' +
    '<rect x="169" y="163" width="18" height="11" rx="3" fill="#f5f3ec"/>' +
    '<rect x="191" y="163" width="18" height="11" rx="3" fill="#f5f3ec"/>' +
    '<rect x="213" y="163" width="18" height="11" rx="3" fill="#f5f3ec"/>' +
    '<rect x="235" y="163" width="17" height="11" rx="3" fill="#e88a2a"/>' +
    '<rect x="106" y="178" width="96" height="10" rx="3.5" fill="#f5f3ec"/>' +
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
    '<path d="M88 73H104M88 79H103M188 73H204M189 79H204" stroke="#858894" stroke-width="2" stroke-linecap="round"/>' +
    '<path d="M100 84Q146 102 192 84" stroke="#d9382e" stroke-width="6" stroke-linecap="round"/>' +
    '<circle cx="146" cy="98" r="6" fill="#f5c842" stroke="#d19a1c" stroke-width="1.5"/>' +
    '<ellipse cx="116" cy="156" rx="14" ry="9" fill="#1b1c20"/>' +
    '<ellipse cx="176" cy="156" rx="14" ry="9" fill="#1b1c20"/>' +
    '</svg>';

  var state = {
    lang: 'zh',
    theme: 'lavender',
    pose: 'current',
    todayDate: '',
    selectedDate: '',
    day: null,
    live: null,
    history: [],
    workday: { enabled: false, clockOutTime: '18:00', autoOpen: false },
    catSnapshotUrl: '',
    catMeta: { breed: 'black', name: 'KuroCat', renderMode: '3d' },
    demoMode: false,
    quoteIndex: 0,
    hoverHour: -1,
    toastTimer: null,
    isLiveHost: false,
    globalEnabled: true,
    lbTab: 'global_keys',
    globalStatus: 'loading',
    globalKeys: null,
    globalComp: null,
    globalDate: '',
    lastGlobalSyncMs: 0,
    bootMs: Date.now()
  };

  function $(id) {
    return document.getElementById(id);
  }

  function dict() {
    if (state.lang === 'zh-tw') return I18N['zh-tw'];
    if (state.lang === 'zh') return I18N.zh;
    return I18N.en;
  }

  function isZhLike() {
    return state.lang === 'zh' || state.lang === 'zh-tw';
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

  function formatCompanion(mins, secs) {
    var m = Math.max(0, Math.floor(Number(mins) || 0));
    var s = Math.max(0, Math.floor(Number(secs) || 0));
    if (m === 0 && s >= 60) {
      m = Math.floor(s / 60);
    }
    if (m >= 60) {
      var h = Math.floor(m / 60);
      var rm = m % 60;
      return rm > 0 ? (h + 'h ' + rm + 'm') : (h + 'h');
    }
    if (m >= 1) {
      return fmt(dict().unitMin, { n: m });
    }
    if (s > 0) {
      return fmt(dict().unitSec, { n: s });
    }
    return fmt(dict().unitMin, { n: 0 });
  }

  function formatCompanionShort(mins, secs) {
    var m = Math.max(0, Math.floor(Number(mins) || 0));
    var s = Math.max(0, Math.floor(Number(secs) || 0));
    if (m === 0 && s >= 60) m = Math.floor(s / 60);
    if (m >= 60) {
      var h = Math.floor(m / 60);
      var rm = m % 60;
      return rm > 0 ? (h + 'h' + rm + 'm') : (h + 'h');
    }
    if (m >= 1) return m + 'm';
    if (s > 0) return s + 's';
    return '0m';
  }

  function todayIsoLocal() {
    var d = new Date();
    var y = d.getFullYear();
    var m = String(d.getMonth() + 1).padStart(2, '0');
    var day = String(d.getDate()).padStart(2, '0');
    return y + '-' + m + '-' + day;
  }

  function shiftIsoDate(iso, deltaDays) {
    var parts = iso.split('-');
    var d = new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
    d.setDate(d.getDate() + deltaDays);
    var y = d.getFullYear();
    var m = String(d.getMonth() + 1).padStart(2, '0');
    var day = String(d.getDate()).padStart(2, '0');
    return y + '-' + m + '-' + day;
  }

  function titleName(t) {
    if (!t) return '';
    if (state.lang === 'zh-tw') return t.zhTw || t.zh;
    if (state.lang === 'zh') return t.zh;
    return t.en;
  }

  function titleRule(t) {
    if (!t) return '';
    return isZhLike() ? t.zhRule : t.enRule;
  }

  function findTitleById(id) {
    if (!id) return null;
    for (var i = 0; i < DAILY_TITLES.length; i++) {
      if (DAILY_TITLES[i].id === id) return DAILY_TITLES[i];
    }
    return null;
  }

  function evaluateDailyTitle(day) {
    var keys = Number(day.totalKeys || 0);
    var clicks = Number(day.totalClicks || 0);
    var comp = Number(day.companionMins || 0);
    var hours = day.hourlyKeys || [];
    var lateKeys = 0;
    for (var h = 0; h <= 4; h++) lateKeys += Number(hours[h] || 0);
    var peakH = Number(day.peakHour || 0);

    if (keys >= 25000) return findTitleById('keyboard_god');
    if (lateKeys >= 400 && keys > 0 && lateKeys >= keys * 0.2) return findTitleById('night_owl');
    if (peakH >= 6 && peakH <= 9 && keys >= 1200) return findTitleById('early_bird');
    if (keys >= 10000 && (clicks === 0 || keys / Math.max(1, clicks) >= 4)) return findTitleById('code_bulldozer');
    if (clicks >= 2000 && clicks >= (keys + clicks) * 0.4) return findTitleById('mouse_sniper');
    if (comp >= 360) return findTitleById('desk_guardian');
    if (keys >= 3000 || comp >= 120) return findTitleById('steady_paw');
    if (comp >= 30 || keys >= 300) return findTitleById('warm_companion');
    return findTitleById('zen_napper');
  }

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
        streakDays: DEMO_DAY.streakDays,
        trackingEnabled: true,
        companionMins: DEMO_DAY.companionMins,
        activeMins: DEMO_DAY.activeMins,
        companionSecsToday: DEMO_DAY.companionSecsToday,
        totalCompanionMins: DEMO_DAY.totalCompanionMins
      };
    }
    if (state.day) {
      var d = state.day;
      var compMins = Number(d.companionMins || 0);
      var compSecs = Number(d.companionSecsToday || 0);
      if (d.date === state.todayDate) {
        if (state.live && typeof state.live.todayCompanionSecs === 'number') {
          compSecs = Math.max(compSecs, state.live.todayCompanionSecs);
        }
        if (state.live && typeof state.live.todayCompanionMins === 'number') {
          compMins = Math.max(compMins, state.live.todayCompanionMins);
        }
        if (compMins === 0 && compSecs === 0) {
          compSecs = Math.max(1, Math.floor((Date.now() - state.bootMs) / 1000));
        }
      }
      return {
        date: d.date || state.selectedDate || todayIsoLocal(),
        totalKeys: Number(d.totalKeys || 0),
        totalClicks: Number(d.totalClicks || 0),
        hourlyKeys: Array.isArray(d.hourlyKeys) ? d.hourlyKeys : new Array(24).fill(0),
        hourlyClicks: Array.isArray(d.hourlyClicks) ? d.hourlyClicks : new Array(24).fill(0),
        peakHour: Number(d.peakHour || 0),
        clockOutAt: d.clockOutAt || null,
        personalRank: Number(d.personalRank || 1),
        personalRankTotalDays: Number(d.personalRankTotalDays || 1),
        bestKeys: Number(d.bestKeys || 0),
        isNewRecord: !!d.isNewRecord,
        streakDays: Number(d.streakDays || 0),
        trackingEnabled: d.trackingEnabled !== false,
        companionMins: compMins,
        activeMins: Number(d.activeMins || (state.live && d.date === state.todayDate ? state.live.todayActiveMins : 0) || 0),
        companionSecsToday: compSecs || compMins * 60,
        totalCompanionMins: Number(d.totalCompanionMins || compMins)
      };
    }
    return {
      date: state.selectedDate || todayIsoLocal(),
      totalKeys: 0,
      totalClicks: 0,
      hourlyKeys: new Array(24).fill(0),
      hourlyClicks: new Array(24).fill(0),
      peakHour: 0,
      clockOutAt: null,
      personalRank: 1,
      personalRankTotalDays: 1,
      bestKeys: 0,
      isNewRecord: false,
      streakDays: 0,
      trackingEnabled: true,
      companionMins: 0,
      activeMins: 0,
      companionSecsToday: 0,
      totalCompanionMins: 0
    };
  }

  function activeGlobalPayload(metric) {
    if (!state.globalEnabled) return null;
    if (state.demoMode) {
      return metric === 'companion' ? DEMO_GLOBAL_COMP : DEMO_GLOBAL_KEYS;
    }
    if (state.globalDate !== (state.selectedDate || state.todayDate)) {
      return null;
    }
    return metric === 'companion' ? state.globalComp : state.globalKeys;
  }

  function buildRankPillText(day) {
    var d = dict();
    if (!state.globalEnabled) {
      if (day.personalRank === 1 && day.isNewRecord && day.personalRankTotalDays > 1) {
        return d.localRankNew;
      }
      if (day.personalRankTotalDays <= 1) {
        return d.localRankSolo;
      }
      return fmt(d.localRankPureFmt, { n: day.personalRank || 1 });
    }
    var g = activeGlobalPayload('keys');
    if (g && g.ok) {
      var me = g.me;
      var total = Number(g.totalPlayers || 0);
      if (me && typeof me.rank === 'number' && me.rank > 0) {
        if (me.rank === 1 && total > 1) return d.globalRankTop1;
        if (me.rank === 1 && total <= 1) return d.globalRankSolo;
        if (typeof me.beatPercent === 'number' && total > 1) {
          if (isZhLike()) {
            return fmt(d.globalRankBeat, { n: me.rank, p: me.beatPercent.toFixed(1) });
          }
          var topPct = Math.max(0.1, 100 - me.beatPercent).toFixed(1);
          return fmt(d.globalRankBeat, { n: me.rank, top: topPct });
        }
        return fmt(d.globalRankOnly, { n: me.rank });
      }
      if (total > 0) {
        return fmt(d.globalUnranked, { total: formatNumber(total) });
      }
      return d.globalRankSolo;
    }
    if (state.globalStatus === 'loading' && !state.demoMode) {
      return d.globalSyncing;
    }
    if (state.globalStatus === 'upgrade_required' && !state.demoMode) {
      return fmt(d.localRankUpgradeFmt, { n: day.personalRank || 1 });
    }
    if (day.personalRank === 1 && day.isNewRecord && day.personalRankTotalDays > 1) {
      return d.localRankNew;
    }
    if (day.personalRankTotalDays <= 1) {
      return d.localRankSolo;
    }
    return fmt(d.localRankFmt, { n: day.personalRank || 1 });
  }

  function heroTitleText(day, includeCatName) {
    var d = dict();
    var isToday = day.date === state.todayDate;
    var catName = state.catMeta && state.catMeta.name ? String(state.catMeta.name).trim() : '';
    var isCustomName =
      includeCatName &&
      catName.length > 0 &&
      catName.toLowerCase() !== 'kurocat' &&
      catName !== '小黑猫';
    if (!state.globalEnabled) {
      if (isCustomName) {
        return fmt(isToday ? d.titleLocalNamed : d.titleHistoryLocalNamed, { cat: catName });
      }
      return isToday ? d.titleLocal : d.titleHistoryLocal;
    }
    if (isCustomName) {
      return fmt(isToday ? d.titleNamed : d.titleHistoryNamed, { cat: catName });
    }
    return isToday ? d.title : d.titleHistory;
  }

  function pickQuotePool(day) {
    var q = dict().quotes;
    var lateKeys = 0;
    for (var h = 0; h <= 4; h++) {
      lateKeys += Number(day.hourlyKeys[h] || 0);
    }
    if (lateKeys >= 400 && lateKeys > day.totalKeys * 0.25) {
      return q.night;
    }
    if (day.totalKeys >= 22000) return q.extreme;
    if (day.totalKeys >= 5000) return q.heavy;
    if (day.totalKeys >= 300 || day.companionMins >= 30) return q.light;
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
    }, 2800);
  }

  function renderFallbackCatSvg() {
    var wrap = $('cat-fallback-art');
    if (!wrap) return;
    wrap.innerHTML = FALLBACK_CAT_SVG;
  }

  function applyStaticLabels() {
    var d = dict();
    var day = activeDayData();
    $('hero-title').textContent = heroTitleText(day, false);
    $('label-keys').textContent = d.keys;
    $('label-clicks').textContent = d.clicks;
    $('label-companion').textContent = d.companion;
    $('chart-title').textContent = d.curveTitle;
    $('legend-keys').textContent = d.keys;
    $('legend-clicks').textContent = d.clicks;
    $('tab-lb-keys').textContent = d.tabGlobalKeys;
    $('tab-lb-comp').textContent = d.tabGlobalComp;
    $('tab-lb-personal').textContent = d.tabPersonal;
    $('title-drawer-heading').textContent = d.titleDrawerHeading;
    $('lbl-workday-enable').textContent = d.lblEnable;
    $('lbl-workday-time').textContent = d.lblTime;
    $('lbl-workday-auto-open').textContent = d.lblAutoOpen;
    $('lbl-global-enable').textContent = d.lblGlobalEnable;
    $('lbl-copy-img').textContent = d.copyImg;
    $('lbl-save-img').textContent = d.saveImg;
    $('btn-open-source').textContent = d.openSource;
    $('privacy-pill').textContent = state.globalEnabled ? d.privacy : d.privacyLocal;
    var gtBtn = $('btn-global-toggle');
    if (gtBtn) {
      gtBtn.textContent = state.globalEnabled ? d.globalToggleOn : d.globalToggleOff;
      gtBtn.classList.toggle('is-on', !!state.globalEnabled);
    }
    var gtChk = $('chk-global-enabled');
    if (gtChk) gtChk.checked = !!state.globalEnabled;
    $('tracking-paused-text').textContent = d.pausedBanner;
    $('pose-exhausted').textContent = d.poseExhausted;
    $('pose-current').textContent = d.poseCurrent;
    $('pose-happy').textContent = d.poseHappy;
    $('demo-pill').textContent = d.demoOn;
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

  function traceSmoothLine(ctx, pts, baselineY) {
    if (pts.length === 0) return;
    ctx.moveTo(pts[0].x, pts[0].y);
    if (pts.length === 1) return;
    for (var i = 0; i < pts.length - 1; i++) {
      var p0 = pts[Math.max(0, i - 1)];
      var p1 = pts[i];
      var p2 = pts[i + 1];
      var p3 = pts[Math.min(pts.length - 1, i + 2)];
      var cp1x = p1.x + (p2.x - p0.x) / 6;
      var cp1y = Math.min(baselineY, p1.y + (p2.y - p0.y) / 6);
      var cp2x = p2.x - (p3.x - p1.x) / 6;
      var cp2y = Math.min(baselineY, p2.y - (p3.y - p1.y) / 6);
      if (p1.y >= baselineY - 0.5 && p2.y >= baselineY - 0.5) {
        cp1y = baselineY;
        cp2y = baselineY;
      }
      ctx.bezierCurveTo(cp1x, cp1y, cp2x, cp2y, p2.x, p2.y);
    }
  }

  function drawEfficiencyCurve(canvas, day, themeObj, hoverHour, scaleBoost) {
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
    var padT = 18 * s;
    var padB = 22 * s;
    var plotW = W - padL - padR;
    var plotH = H - padT - padB;
    var baselineY = padT + plotH;

    var keys = day.hourlyKeys || [];
    var clicks = day.hourlyClicks || [];
    var rawMax = 0;
    var peakHr = -1;
    var peakVal = 0;
    for (var i = 0; i < 24; i++) {
      var kv = Number(keys[i] || 0);
      var cv = Number(clicks[i] || 0);
      if (kv > rawMax) rawMax = kv;
      if (cv > rawMax) rawMax = cv;
      if (kv > peakVal) {
        peakVal = kv;
        peakHr = i;
      }
    }
    var yMax = niceMaxTick(rawMax);
    var yMid = Math.round(yMax / 2);

    var yTicks = [0, yMid, yMax];
    ctx.font = '600 ' + (10 * s) + 'px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';
    for (var t = 0; t < yTicks.length; t++) {
      var val = yTicks[t];
      var y = baselineY - (val / yMax) * plotH;
      ctx.strokeStyle = themeObj.gridLine;
      ctx.lineWidth = 1 * s;
      ctx.setLineDash([]);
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
      if (hr === 24) ctx.textAlign = 'right';
      else if (hr === 0) ctx.textAlign = 'left';
      else ctx.textAlign = 'center';
      ctx.fillText(lbl, x, baselineY + 6 * s);
    }

    var lastHour = 23;
    if (day.date === state.todayDate && !state.demoMode) {
      var nowH = new Date().getHours();
      var maxNonZero = nowH;
      for (var k = 23; k >= 0; k--) {
        if ((keys[k] || 0) > 0 || (clicks[k] || 0) > 0) {
          if (k > maxNonZero) maxNonZero = k;
          break;
        }
      }
      lastHour = Math.min(23, maxNonZero);
    } else if (state.demoMode) {
      lastHour = 18;
    }

    function ptX(hourIdx) {
      return padL + (hourIdx / 24) * plotW;
    }
    function ptY(v) {
      return baselineY - (Math.max(0, v) / yMax) * plotH;
    }

    if (lastHour >= 0) {
      var keyPts = [];
      var clickPts = [];
      for (var h = 0; h <= lastHour; h++) {
        keyPts.push({ x: ptX(h), y: ptY(Number(keys[h] || 0)) });
        clickPts.push({ x: ptX(h), y: ptY(Number(clicks[h] || 0)) });
      }

      var grad = ctx.createLinearGradient(0, padT, 0, baselineY);
      grad.addColorStop(0, themeObj.lineKeysFillTop);
      grad.addColorStop(1, themeObj.lineKeysFillBottom);
      ctx.beginPath();
      ctx.moveTo(keyPts[0].x, baselineY);
      ctx.lineTo(keyPts[0].x, keyPts[0].y);
      traceSmoothLine(ctx, keyPts, baselineY);
      ctx.lineTo(keyPts[keyPts.length - 1].x, baselineY);
      ctx.closePath();
      ctx.fillStyle = grad;
      ctx.fill();

      ctx.beginPath();
      traceSmoothLine(ctx, keyPts, baselineY);
      ctx.strokeStyle = themeObj.lineKeys;
      ctx.lineWidth = 2.3 * s;
      ctx.lineJoin = 'round';
      ctx.lineCap = 'round';
      ctx.setLineDash([]);
      ctx.stroke();

      ctx.beginPath();
      traceSmoothLine(ctx, clickPts, baselineY);
      ctx.strokeStyle = themeObj.lineClicks;
      ctx.lineWidth = 1.9 * s;
      ctx.setLineDash([4 * s, 3 * s]);
      ctx.stroke();
      ctx.setLineDash([]);

      // Peak hour highlight dot + subtle label
      if (peakHr >= 0 && peakHr <= lastHour && peakVal > 0) {
        var px = ptX(peakHr);
        var py = ptY(peakVal);
        ctx.save();
        ctx.fillStyle = themeObj.lineKeysFillTop;
        ctx.beginPath();
        ctx.arc(px, py, 6.2 * s, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = themeObj.lineKeys;
        ctx.beginPath();
        ctx.arc(px, py, 3.2 * s, 0, Math.PI * 2);
        ctx.fill();
        var peakTag = (peakHr < 10 ? '0' + peakHr : '' + peakHr) + ':00';
        ctx.font = '700 ' + (9.5 * s) + 'px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
        ctx.fillStyle = themeObj.accentPrimary;
        ctx.textAlign = peakHr >= 19 ? 'right' : (peakHr <= 3 ? 'left' : 'center');
        ctx.textBaseline = 'bottom';
        ctx.fillText('⚡' + peakTag, px, Math.max(12 * s, py - 7 * s));
        ctx.restore();
      }
    }

    if (!scaleBoost && hoverHour >= 0 && hoverHour <= 23) {
      var hx = ptX(hoverHour);
      ctx.strokeStyle = themeObj.gridLine;
      ctx.lineWidth = 1;
      ctx.setLineDash([2, 2]);
      ctx.beginPath();
      ctx.moveTo(hx, padT);
      ctx.lineTo(hx, baselineY);
      ctx.stroke();
      ctx.setLineDash([]);

      var kDotY = ptY(Number(keys[hoverHour] || 0));
      var cDotY = ptY(Number(clicks[hoverHour] || 0));

      ctx.fillStyle = themeObj.lineKeys;
      ctx.beginPath();
      ctx.arc(hx, kDotY, 3.8, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = themeObj.lineClicks;
      ctx.beginPath();
      ctx.arc(hx, cDotY, 3.2, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function positionDrawerBelowHero(drawerEl) {
    if (!drawerEl) return;
    var hero = document.querySelector('.hero-head');
    if (hero) {
      drawerEl.style.top = (hero.offsetTop + hero.offsetHeight + 6) + 'px';
    }
  }

  function renderLeaderboard() {
    var d = dict();
    var list = $('leaderboard-list');
    var summaryEl = $('lb-summary');
    var meBar = $('lb-me-bar');
    if (!list || !summaryEl || !meBar) return;

    var tabBtns = document.querySelectorAll('.lb-tab');
    for (var ti = 0; ti < tabBtns.length; ti++) {
      tabBtns[ti].classList.toggle('active', tabBtns[ti].getAttribute('data-lb-tab') === state.lbTab);
    }

    list.innerHTML = '';
    meBar.classList.add('hidden');

    if (state.lbTab === 'personal') {
      var items = state.history.slice();
      if (!items.length && state.day) {
        items.push({
          date: state.day.date,
          totalKeys: state.day.totalKeys,
          totalClicks: state.day.totalClicks,
          companionMins: state.day.companionMins || 0,
          clockOutAt: state.day.clockOutAt
        });
      }
      summaryEl.textContent = fmt(d.lbSummaryPersonal, { total: items.length });
      items.sort(function (a, b) {
        if ((b.totalKeys || 0) !== (a.totalKeys || 0)) {
          return (b.totalKeys || 0) - (a.totalKeys || 0);
        }
        return String(b.date).localeCompare(String(a.date));
      });
      var top = items.slice(0, 15);
      if (!top.length) {
        list.innerHTML = '<div class="lb-empty">' + d.lbEmptyPersonal + '</div>';
        return;
      }
      for (var i = 0; i < top.length; i++) {
        (function (entry, idx) {
          var btn = document.createElement('button');
          btn.type = 'button';
          btn.className = 'lb-item' + (entry.date === state.selectedDate ? ' is-selected' : '');
          var medal = idx === 0 ? '🥇' : (idx === 1 ? '🥈' : (idx === 2 ? '🥉' : '#' + (idx + 1)));
          var compTxt = formatCompanionShort(entry.companionMins || 0, 0);
          btn.innerHTML =
            '<span class="lb-left"><span class="lb-rank">' + medal + '</span>' +
            '<span class="lb-date">' + entry.date + '</span></span>' +
            '<span class="lb-right"><span class="lb-val">' + formatNumber(entry.totalKeys) + ' ' + d.unitKeys + '</span>' +
            '<span class="lb-sub">⏱️ ' + compTxt + '</span></span>';
          btn.addEventListener('click', function () {
            if (state.isLiveHost) {
              state.demoMode = false;
              loadDay(entry.date);
            } else {
              state.selectedDate = entry.date;
              renderAll();
            }
            $('leaderboard-drawer').classList.add('hidden');
          });
          list.appendChild(btn);
        })(top[i], i);
      }
      return;
    }

    var metric = state.lbTab === 'global_companion' ? 'companion' : 'keys';
    if (!state.globalEnabled) {
      summaryEl.textContent = d.lbSummaryDisabled;
      list.innerHTML = '<div class="lb-empty">' + d.lbSummaryDisabled + '</div>';
      return;
    }
    var payload = activeGlobalPayload(metric);
    if (!payload || !payload.ok) {
      var fallbackMsg = state.globalStatus === 'loading'
        ? d.globalSyncing
        : (state.globalStatus === 'upgrade_required' ? d.lbSummaryUpgrade : d.lbSummaryOffline);
      summaryEl.textContent = fallbackMsg;
      list.innerHTML = '<div class="lb-empty">' + fallbackMsg + '</div>';
      return;
    }

    summaryEl.textContent = fmt(metric === 'companion' ? d.lbSummaryGlobalComp : d.lbSummaryGlobalKeys, {
      total: formatNumber(payload.totalPlayers || 0),
      avgK: formatNumber(payload.avgKeys || 0),
      avgC: formatCompanionShort(payload.avgCompanionMins || 0, 0)
    });

    var entries = Array.isArray(payload.entries) ? payload.entries : [];
    if (!entries.length) {
      list.innerHTML = '<div class="lb-empty">' + d.lbEmptyGlobal + '</div>';
      return;
    }

    for (var j = 0; j < entries.length; j++) {
      var row = entries[j];
      var el = document.createElement('div');
      el.className = 'lb-item is-static' + (row.isMe ? ' is-selected' : '');
      var rankNum = Number(row.rank || (j + 1));
      var rBadge = rankNum === 1 ? '🥇' : (rankNum === 2 ? '🥈' : (rankNum === 3 ? '🥉' : '#' + rankNum));
      var tObj = findTitleById(row.titleId);

      var left = document.createElement('span');
      left.className = 'lb-left';
      var rk = document.createElement('span');
      rk.className = 'lb-rank';
      rk.textContent = rBadge;
      var nm = document.createElement('span');
      nm.className = 'lb-name';
      nm.textContent = row.playerName || 'KuroCat';
      left.append(rk, nm);
      if (tObj) {
        var tg = document.createElement('span');
        tg.className = 'lb-title-tag';
        tg.textContent = tObj.emoji + ' ' + titleName(tObj);
        left.appendChild(tg);
      }

      var right = document.createElement('span');
      right.className = 'lb-right';
      var primaryVal = document.createElement('span');
      primaryVal.className = 'lb-val';
      var secondaryVal = document.createElement('span');
      secondaryVal.className = 'lb-sub';
      if (metric === 'companion') {
        primaryVal.textContent = formatCompanionShort(row.companionMins || 0, 0);
        secondaryVal.textContent = formatNumber(row.totalKeys || 0) + ' ' + d.unitKeys;
      } else {
        primaryVal.textContent = formatNumber(row.totalKeys || 0) + ' ' + d.unitKeys;
        secondaryVal.textContent = '⏱️ ' + formatCompanionShort(row.companionMins || 0, 0);
      }
      right.append(primaryVal, secondaryVal);
      el.append(left, right);
      list.appendChild(el);
    }

    if (payload.me && typeof payload.me.rank === 'number') {
      var me = payload.me;
      var extraTxt = typeof me.beatPercent === 'number'
        ? fmt(d.lbMeBeat, { p: me.beatPercent.toFixed(1) })
        : (metric === 'companion' ? formatCompanionShort(me.companionMins || 0, 0) : (formatNumber(me.totalKeys || 0) + ' ' + d.unitKeys));
      meBar.innerHTML = '';
      var meLeft = document.createElement('span');
      meLeft.textContent = fmt(d.lbMeFmt, { n: me.rank, extra: extraTxt });
      var meRight = document.createElement('span');
      meRight.textContent = metric === 'companion'
        ? formatCompanionShort(me.companionMins || 0, 0)
        : (formatNumber(me.totalKeys || 0) + ' ' + d.unitKeys);
      meBar.append(meLeft, meRight);
      meBar.classList.remove('hidden');
    }
  }

  function renderTitleDrawer(day) {
    var d = dict();
    var earned = evaluateDailyTitle(day);
    var descEl = $('title-current-desc');
    var galEl = $('title-gallery');
    if (!descEl || !galEl || !earned) return;

    descEl.textContent = fmt(d.titleCurrentFmt, {
      emoji: earned.emoji,
      name: titleName(earned),
      rule: titleRule(earned)
    });

    galEl.innerHTML = '';
    for (var i = 0; i < DAILY_TITLES.length; i++) {
      var item = DAILY_TITLES[i];
      var card = document.createElement('div');
      card.className = 'title-card' + (item.id === earned.id ? ' is-active' : '');
      var nm = document.createElement('div');
      nm.className = 'title-card-name';
      nm.textContent = item.emoji + ' ' + titleName(item);
      var rl = document.createElement('div');
      rl.className = 'title-card-rule';
      rl.textContent = titleRule(item);
      card.append(nm, rl);
      galEl.appendChild(card);
    }
  }

  function renderAll() {
    applyStaticLabels();
    var d = dict();
    var day = activeDayData();
    var themeObj = THEMES[state.theme] || THEMES.lavender;
    var earnedTitle = evaluateDailyTitle(day);
    var gKeys = activeGlobalPayload('keys');

    document.body.setAttribute('data-theme', state.theme);
    $('report-date').textContent = day.date || todayIsoLocal();
    $('btn-next-day').disabled = !day.date || day.date >= state.todayDate;

    $('val-keys').textContent = formatNumber(day.totalKeys);
    $('val-clicks').textContent = formatNumber(day.totalClicks);
    $('val-companion').textContent = formatCompanion(day.companionMins, day.companionSecsToday);

    // Metric sub-captions
    if (gKeys && gKeys.ok && gKeys.avgKeys > 0) {
      $('sub-keys').textContent = fmt(d.subAvgKeys, { v: formatNumber(gKeys.avgKeys) });
    } else if (day.bestKeys > 0) {
      $('sub-keys').textContent = fmt(d.subBestKeys, { v: formatNumber(day.bestKeys) });
    } else {
      $('sub-keys').textContent = d.subNoPeak;
    }

    var peakVal = Number((day.hourlyKeys && day.hourlyKeys[day.peakHour]) || 0);
    if (peakVal > 0) {
      var phStr = day.peakHour < 10 ? '0' + day.peakHour : '' + day.peakHour;
      $('sub-clicks').textContent = fmt(d.subPeakHour, { h: phStr });
    } else {
      $('sub-clicks').textContent = d.subNoPeak;
    }

    if (gKeys && gKeys.ok && gKeys.me && typeof gKeys.me.companionRank === 'number' && gKeys.totalPlayers > 1) {
      $('sub-companion').textContent = fmt(d.subCompRank, { n: gKeys.me.companionRank });
    } else {
      $('sub-companion').textContent = fmt(d.subActive, { t: formatCompanionShort(day.activeMins || 0, 0) });
    }

    // Global Rank & Daily Title badges
    $('rank-pill-text').textContent = buildRankPillText(day);
    if (earnedTitle) {
      $('title-pill-text').textContent = earnedTitle.emoji + ' ' + titleName(earnedTitle);
    }

    // Live telemetry pill (CPM + Streak)
    var telEl = $('live-telemetry-pill');
    if (telEl) {
      var telParts = [];
      if (state.live && state.live.cpm > 0 && day.date === state.todayDate && !state.demoMode) {
        telParts.push(fmt(d.cpmFmt, { v: state.live.cpm }));
      }
      if (day.streakDays >= 2) {
        telParts.push(fmt(d.streakFmt, { n: day.streakDays }));
      }
      if (telParts.length > 0) {
        telEl.textContent = telParts.join(' · ');
        telEl.classList.remove('hidden');
      } else {
        telEl.classList.add('hidden');
      }
    }

    // Clock-out badge & button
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

    var hasZeroReal = !state.demoMode && state.day && state.day.totalKeys === 0 && state.day.totalClicks === 0;
    $('demo-pill').classList.toggle('hidden', !state.demoMode);
    var demoBtn = $('btn-toggle-demo');
    if (state.isLiveHost && (state.demoMode || hasZeroReal)) {
      demoBtn.classList.remove('hidden');
      demoBtn.textContent = state.demoMode ? d.demoBtnExit : d.demoBtnShow;
    } else {
      demoBtn.classList.add('hidden');
    }

    var paused = !state.demoMode && state.day && state.day.trackingEnabled === false;
    $('tracking-paused-banner').classList.toggle('hidden', !paused);

    $('schedule-summary').textContent = state.workday.enabled
      ? fmt(d.scheduleOn, { t: state.workday.clockOutTime || '18:00' })
      : d.scheduleOff;
    $('chk-workday-enabled').checked = !!state.workday.enabled;
    $('inp-clockout-time').value = state.workday.clockOutTime || '18:00';
    $('chk-workday-auto-open').checked = !!state.workday.autoOpen;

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
      var pb = poseBtns[p];
      pb.classList.toggle('active', pb.getAttribute('data-pose') === state.pose);
    }

    var dots = document.querySelectorAll('.theme-dot');
    for (var td = 0; td < dots.length; td++) {
      dots[td].classList.toggle('active', dots[td].getAttribute('data-theme-pick') === state.theme);
    }

    $('quote-text').textContent = currentQuoteText(day);

    drawEfficiencyCurve($('curve-canvas'), day, themeObj, state.hoverHour, 0);
    renderLeaderboard();
    renderTitleDrawer(day);
  }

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
      if (!src) {
        resolve(null);
        return;
      }
      var img = new Image();
      img.onload = function () { resolve(img); };
      img.onerror = function () { resolve(null); };
      img.src = src;
    });
  }

  function renderPosterDataUrl() {
    var d = dict();
    var day = activeDayData();
    var themeObj = THEMES[state.theme] || THEMES.lavender;
    var earnedTitle = evaluateDailyTitle(day);
    var gKeys = activeGlobalPayload('keys');
    var W = 1080;
    var H = 1440;
    var canvas = document.createElement('canvas');
    canvas.width = W;
    canvas.height = H;
    var ctx = canvas.getContext('2d');

    var bg = ctx.createLinearGradient(0, 0, W * 0.4, H);
    bg.addColorStop(0, themeObj.bg1);
    bg.addColorStop(0.55, themeObj.bg2);
    bg.addColorStop(1, themeObj.bg3);
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    var g1 = ctx.createRadialGradient(140, 120, 10, 140, 120, 440);
    g1.addColorStop(0, themeObj.glowTop);
    g1.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g1;
    ctx.fillRect(0, 0, W, H);

    var g2 = ctx.createRadialGradient(940, 1280, 20, 940, 1280, 500);
    g2.addColorStop(0, themeObj.glowBottom);
    g2.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g2;
    ctx.fillRect(0, 0, W, H);

    // Top bar
    ctx.fillStyle = themeObj.brandFill;
    ctx.font = '800 44px -apple-system, BlinkMacSystemFont, "Segoe UI", "PingFang SC", "Microsoft YaHei", sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText('KuroCat', 164, 90);

    var dateTxt = day.date || todayIsoLocal();
    if (day.streakDays >= 2) {
      dateTxt = fmt(d.streakFmt, { n: day.streakDays }) + '  ·  ' + dateTxt;
    }
    ctx.fillStyle = themeObj.textMuted;
    ctx.font = '600 28px -apple-system, BlinkMacSystemFont, "Segoe UI", "PingFang SC", sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText(dateTxt, W - 68, 90);

    // Main title
    ctx.fillStyle = themeObj.textMain;
    ctx.font = '800 54px -apple-system, BlinkMacSystemFont, "Segoe UI", "PingFang SC", "Microsoft YaHei", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(heroTitleText(day, true), W / 2, 180);

    // Badges row: Global Rank + Daily Title + optional Clock-out
    var pills = [];
    pills.push({ text: buildRankPillText(day), bg: themeObj.pillBg, fg: themeObj.pillText });
    if (earnedTitle) {
      pills.push({
        text: earnedTitle.emoji + ' ' + titleName(earnedTitle),
        bg: themeObj.titlePillBg,
        fg: themeObj.titlePillText
      });
    }
    if (day.clockOutAt) {
      pills.push({
        text: fmt(d.clockedOutFmt, { t: day.clockOutAt }),
        bg: themeObj.clockBg,
        fg: themeObj.clockText
      });
    }

    ctx.font = '700 25px -apple-system, BlinkMacSystemFont, "Segoe UI", "PingFang SC", "Microsoft YaHei", sans-serif';
    var totalPillW = 0;
    for (var pi = 0; pi < pills.length; pi++) {
      pills[pi].w = ctx.measureText(pills[pi].text).width + 44;
      totalPillW += pills[pi].w + (pi > 0 ? 14 : 0);
    }
    var curPillX = (W - totalPillW) / 2;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (var pj = 0; pj < pills.length; pj++) {
      var pItem = pills[pj];
      roundedRectPath(ctx, curPillX, 224, pItem.w, 46, 23);
      ctx.fillStyle = pItem.bg;
      ctx.fill();
      ctx.fillStyle = pItem.fg;
      ctx.fillText(pItem.text, curPillX + pItem.w / 2, 248);
      curPillX += pItem.w + 14;
    }

    // 3 Metric Cards: Keys, Clicks, Companion Time
    var cardY = 292;
    var cardW = 300;
    var cardH = 148;
    var gap = 22;
    var startCardX = (W - (cardW * 3 + gap * 2)) / 2;
    var peakVal = Number((day.hourlyKeys && day.hourlyKeys[day.peakHour]) || 0);
    var phStr = day.peakHour < 10 ? '0' + day.peakHour : '' + day.peakHour;
    var keysSub = (gKeys && gKeys.ok && gKeys.avgKeys > 0)
      ? fmt(d.subAvgKeys, { v: formatNumber(gKeys.avgKeys) })
      : (day.bestKeys > 0 ? fmt(d.subBestKeys, { v: formatNumber(day.bestKeys) }) : d.subNoPeak);
    var clicksSub = peakVal > 0 ? fmt(d.subPeakHour, { h: phStr }) : d.subNoPeak;
    var compSub = (gKeys && gKeys.ok && gKeys.me && typeof gKeys.me.companionRank === 'number' && gKeys.totalPlayers > 1)
      ? fmt(d.subCompRank, { n: gKeys.me.companionRank })
      : fmt(d.subActive, { t: formatCompanionShort(day.activeMins || 0, 0) });

    var cards = [
      { x: startCardX, label: d.keys, val: formatNumber(day.totalKeys), sub: keysSub, color: themeObj.accentPrimary },
      { x: startCardX + cardW + gap, label: d.clicks, val: formatNumber(day.totalClicks), sub: clicksSub, color: themeObj.accentPrimary },
      { x: startCardX + (cardW + gap) * 2, label: d.companion, val: formatCompanion(day.companionMins, day.companionSecsToday), sub: compSub, color: themeObj.accentComp }
    ];

    for (var c = 0; c < cards.length; c++) {
      roundedRectPath(ctx, cards[c].x, cardY, cardW, cardH, 26);
      ctx.fillStyle = themeObj.cardBg;
      ctx.fill();
      ctx.strokeStyle = themeObj.cardBorder;
      ctx.lineWidth = 2;
      ctx.stroke();

      ctx.fillStyle = themeObj.textMuted;
      ctx.font = '700 24px -apple-system, BlinkMacSystemFont, "Segoe UI", "PingFang SC", "Microsoft YaHei", sans-serif';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      ctx.fillText(cards[c].label, cards[c].x + 26, cardY + 20);

      ctx.fillStyle = cards[c].color;
      ctx.font = '800 46px -apple-system, BlinkMacSystemFont, "Segoe UI", "PingFang SC", sans-serif';
      ctx.fillText(cards[c].val, cards[c].x + 26, cardY + 54);

      ctx.fillStyle = themeObj.textMuted;
      ctx.font = '600 21px -apple-system, BlinkMacSystemFont, "Segoe UI", "PingFang SC", sans-serif';
      ctx.fillText(cards[c].sub, cards[c].x + 26, cardY + 110);
    }

    // Hero cat showcase
    var catBoxX = 50;
    var catBoxY = 458;
    var catBoxW = 980;
    var catBoxH = 486;

    ctx.save();
    ctx.fillStyle = 'rgba(72, 52, 114, 0.16)';
    ctx.beginPath();
    ctx.ellipse(W / 2, catBoxY + catBoxH - 18, 330, 28, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    var fallbackCatDataUrl = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(FALLBACK_CAT_SVG);
    var catSrc = state.catSnapshotUrl || fallbackCatDataUrl;

    return Promise.all([
      loadImageEl(APP_LOGO_DATA_URL),
      loadImageEl(catSrc)
    ]).then(function (imgs) {
      var logoImg = imgs[0];
      var catImg = imgs[1];
      if (logoImg && logoImg.naturalWidth > 0) {
        ctx.save();
        ctx.shadowColor = 'rgba(45, 32, 72, 0.16)';
        ctx.shadowBlur = 16;
        ctx.shadowOffsetY = 5;
        ctx.drawImage(logoImg, 62, 46, 86, 86);
        ctx.restore();
      }
      if (catImg && catImg.naturalWidth > 0) {
        var scale = Math.min(catBoxW / catImg.naturalWidth, catBoxH / catImg.naturalHeight);
        var dw = catImg.naturalWidth * scale;
        var dh = catImg.naturalHeight * scale;
        var dx = (W - dw) / 2;
        var dy = catBoxY + (catBoxH - dh) / 2;
        ctx.drawImage(catImg, dx, dy, dw, dh);
      }

      var chX = 68;
      var chY = 958;
      var chW = W - 136;
      var chH = 368;
      roundedRectPath(ctx, chX, chY, chW, chH, 30);
      ctx.fillStyle = themeObj.chartBg;
      ctx.fill();
      ctx.strokeStyle = themeObj.cardBorder;
      ctx.lineWidth = 2;
      ctx.stroke();

      ctx.fillStyle = themeObj.textMain;
      ctx.font = '700 30px -apple-system, BlinkMacSystemFont, "Segoe UI", "PingFang SC", "Microsoft YaHei", sans-serif';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      ctx.fillText(d.curveTitle, chX + 34, chY + 22);

      var offChart = document.createElement('canvas');
      offChart.width = chW - 44;
      offChart.height = 238;
      drawEfficiencyCurve(offChart, day, themeObj, -1, 2.15);
      ctx.drawImage(offChart, chX + 22, chY + 66);

      var legY = chY + chH - 34;
      ctx.font = '600 24px -apple-system, BlinkMacSystemFont, "Segoe UI", "PingFang SC", "Microsoft YaHei", sans-serif';
      ctx.textBaseline = 'middle';
      ctx.textAlign = 'left';

      var kTextW = ctx.measureText(d.keys).width;
      var cTextW = ctx.measureText(d.clicks).width;
      var legTotalW = 46 + kTextW + 76 + 46 + cTextW;
      var legX = (W - legTotalW) / 2;

      ctx.strokeStyle = themeObj.lineKeys;
      ctx.lineWidth = 5;
      ctx.setLineDash([]);
      ctx.beginPath();
      ctx.moveTo(legX, legY);
      ctx.lineTo(legX + 36, legY);
      ctx.stroke();
      ctx.fillStyle = themeObj.textMuted;
      ctx.fillText(d.keys, legX + 46, legY);

      var legX2 = legX + 46 + kTextW + 76;
      ctx.strokeStyle = themeObj.lineClicks;
      ctx.lineWidth = 5;
      ctx.setLineDash([10, 7]);
      ctx.beginPath();
      ctx.moveTo(legX2, legY);
      ctx.lineTo(legX2 + 36, legY);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillText(d.clicks, legX2 + 46, legY);

      ctx.fillStyle = themeObj.textMuted;
      ctx.font = '600 30px -apple-system, BlinkMacSystemFont, "Segoe UI", "PingFang SC", "Microsoft YaHei", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(currentQuoteText(day), W / 2, 1384);

      return canvas.toDataURL('image/png');
    });
  }

  function refreshCatSnapshot(retryAttempt) {
    var attempt = typeof retryAttempt === 'number' ? retryAttempt : 0;
    if (!window.KuroSkill || !window.KuroSkill.pet || typeof window.KuroSkill.pet.captureSnapshot !== 'function') {
      return Promise.resolve();
    }
    var reqPose = (attempt >= 2 && state.pose !== 'current') ? 'current' : state.pose;
    return window.KuroSkill.pet.captureSnapshot({
      pose: reqPose,
      width: 960,
      height: 640
    }).then(function (res) {
      if (res && res.dataUrl && String(res.dataUrl).indexOf('data:image/') === 0) {
        state.catSnapshotUrl = res.dataUrl;
        renderAll();
        return;
      }
      if (attempt < 2) {
        setTimeout(function () {
          refreshCatSnapshot(attempt + 1);
        }, attempt === 0 ? 650 : 1300);
      } else {
        renderAll();
      }
    }).catch(function () {
      if (attempt < 2) {
        setTimeout(function () {
          refreshCatSnapshot(attempt + 1);
        }, attempt === 0 ? 650 : 1300);
      } else {
        renderAll();
      }
    });
  }

  function syncGlobalLeaderboard(opts) {
    opts = opts || {};
    if (!state.globalEnabled) {
      state.globalStatus = 'disabled';
      return Promise.resolve(null);
    }
    var metric = opts.metric || (state.lbTab === 'global_companion' ? 'companion' : 'keys');
    var force = !!opts.force;
    var targetDate = state.selectedDate || state.todayDate || todayIsoLocal();

    if (state.demoMode) {
      state.globalStatus = 'online';
      state.globalDate = targetDate;
      state.globalKeys = DEMO_GLOBAL_KEYS;
      state.globalComp = DEMO_GLOBAL_COMP;
      renderAll();
      return Promise.resolve(metric === 'companion' ? DEMO_GLOBAL_COMP : DEMO_GLOBAL_KEYS);
    }

    var lbApi = window.KuroSkill && window.KuroSkill.leaderboard;
    if (!lbApi || typeof lbApi.dailySubmit !== 'function' || typeof lbApi.dailyGet !== 'function') {
      state.globalStatus = 'upgrade_required';
      renderAll();
      return Promise.resolve(null);
    }

    var nowMs = Date.now();
    if (!force && state.globalDate === targetDate && (nowMs - state.lastGlobalSyncMs) < 25000) {
      if (metric === 'keys' && state.globalKeys) return Promise.resolve(state.globalKeys);
      if (metric === 'companion' && state.globalComp) return Promise.resolve(state.globalComp);
    }

    var day = activeDayData();
    var earned = evaluateDailyTitle(day);
    var isToday = targetDate === state.todayDate;

    var reqPromise;
    if (isToday && !opts.readOnly) {
      reqPromise = lbApi.dailySubmit({
        date: targetDate,
        metric: metric,
        limit: 30,
        title_id: earned ? earned.id : 'zen_napper',
        total_keys: day.totalKeys,
        total_clicks: day.totalClicks,
        companion_mins: day.companionMins,
        active_mins: day.activeMins,
        peak_hour: day.peakHour,
        streak_days: day.streakDays,
        clock_out_at: day.clockOutAt || null
      });
    } else {
      reqPromise = lbApi.dailyGet({
        date: targetDate,
        metric: metric,
        limit: 30
      });
    }

    return reqPromise.then(function (res) {
      if (res && res.ok) {
        state.globalStatus = 'online';
        state.globalDate = targetDate;
        state.lastGlobalSyncMs = Date.now();
        if (metric === 'companion') {
          state.globalComp = res;
        } else {
          state.globalKeys = res;
        }
      } else {
        state.globalStatus = 'offline';
      }
      renderAll();
      return res;
    }).catch(function () {
      state.globalStatus = 'offline';
      renderAll();
      return null;
    });
  }

  function refreshLiveState() {
    if (!window.KuroSkill || !window.KuroSkill.activity || typeof window.KuroSkill.activity.getLiveState !== 'function') {
      return Promise.resolve();
    }
    return window.KuroSkill.activity.getLiveState().then(function (live) {
      if (live && typeof live === 'object') {
        state.live = live;
        if (!state.demoMode) renderAll();
      }
    }).catch(function () {});
  }

  function loadDay(dateStr) {
    state.selectedDate = dateStr || state.todayDate;
    state.globalKeys = null;
    state.globalComp = null;
    state.globalDate = '';
    state.globalStatus = 'loading';
    if (!window.KuroSkill || !window.KuroSkill.activity) {
      state.demoMode = true;
      renderAll();
      return Promise.resolve();
    }
    return window.KuroSkill.activity.getDay(state.selectedDate).then(function (day) {
      state.day = day;
      renderAll();
      return syncGlobalLeaderboard({ force: true, metric: 'keys' });
    }).catch(function () {
      renderAll();
    });
  }

  function loadHistory() {
    if (!window.KuroSkill || !window.KuroSkill.activity) return Promise.resolve();
    return window.KuroSkill.activity.getHistory(90).then(function (list) {
      state.history = Array.isArray(list) ? list : [];
      renderLeaderboard();
    }).catch(function () {});
  }

  function persistLocalPrefs() {
    if (!window.KuroSkill || !window.KuroSkill.storage) return;
    window.KuroSkill.storage.set('prefs', {
      theme: state.theme,
      pose: state.pose,
      quoteIndex: state.quoteIndex,
      globalEnabled: !!state.globalEnabled
    }).catch(function () {});
  }

  function setGlobalEnabled(nextVal) {
    var enabled = !!nextVal;
    if (state.globalEnabled === enabled) return;
    state.globalEnabled = enabled;
    persistLocalPrefs();
    if (!enabled) {
      state.globalKeys = null;
      state.globalComp = null;
      state.globalDate = '';
      state.globalStatus = 'disabled';
      state.lbTab = 'personal';
      renderAll();
      showToast(dict().globalTurnedOff);
      var lbApi = window.KuroSkill && window.KuroSkill.leaderboard;
      if (!state.demoMode && lbApi && typeof lbApi.dailyOptOut === 'function') {
        lbApi.dailyOptOut({ date: state.todayDate || todayIsoLocal() }).catch(function () {});
      }
    } else {
      state.lbTab = 'global_keys';
      state.globalStatus = 'loading';
      renderAll();
      showToast(dict().globalTurnedOn);
      syncGlobalLeaderboard({ force: true, metric: 'keys' });
    }
  }

  function saveWorkdayFromInputs() {
    state.workday = {
      enabled: $('chk-workday-enabled').checked,
      clockOutTime: $('inp-clockout-time').value || '18:00',
      autoOpen: $('chk-workday-auto-open').checked
    };
    renderAll();
    if (window.KuroSkill && window.KuroSkill.activity) {
      window.KuroSkill.activity.setWorkdayConfig(state.workday).catch(function () {});
    }
  }

  function bindEvents() {
    $('btn-prev-day').addEventListener('click', function () {
      state.demoMode = false;
      loadDay(shiftIsoDate(state.selectedDate || state.todayDate, -1));
    });

    $('btn-next-day').addEventListener('click', function () {
      if (!state.selectedDate || state.selectedDate >= state.todayDate) return;
      state.demoMode = false;
      loadDay(shiftIsoDate(state.selectedDate, 1));
    });

    $('rank-pill').addEventListener('click', function () {
      $('title-drawer').classList.add('hidden');
      var drawer = $('leaderboard-drawer');
      drawer.classList.toggle('hidden');
      if (!drawer.classList.contains('hidden')) {
        positionDrawerBelowHero(drawer);
        if (!state.globalEnabled) {
          state.lbTab = 'personal';
          renderLeaderboard();
          loadHistory();
        } else if (state.lbTab === 'personal') {
          loadHistory();
        } else {
          syncGlobalLeaderboard({
            force: true,
            metric: state.lbTab === 'global_companion' ? 'companion' : 'keys'
          });
        }
      }
    });

    $('btn-lb-close').addEventListener('click', function () {
      $('leaderboard-drawer').classList.add('hidden');
    });

    $('btn-lb-refresh').addEventListener('click', function () {
      if (state.lbTab === 'personal') {
        loadHistory();
        return;
      }
      syncGlobalLeaderboard({
        force: true,
        metric: state.lbTab === 'global_companion' ? 'companion' : 'keys'
      }).then(function (res) {
        showToast(res && res.ok ? dict().refreshedOk : dict().offlineRefresh);
      });
    });

    var lbTabs = document.querySelectorAll('.lb-tab');
    for (var ti = 0; ti < lbTabs.length; ti++) {
      lbTabs[ti].addEventListener('click', function (ev) {
        var nextTab = ev.currentTarget.getAttribute('data-lb-tab');
        if (!nextTab) return;
        state.lbTab = nextTab;
        renderLeaderboard();
        if (nextTab === 'personal') {
          loadHistory();
        } else {
          syncGlobalLeaderboard({
            force: true,
            readOnly: nextTab === 'global_companion' && !!state.globalKeys,
            metric: nextTab === 'global_companion' ? 'companion' : 'keys'
          });
        }
      });
    }

    $('title-pill').addEventListener('click', function () {
      $('leaderboard-drawer').classList.add('hidden');
      var tDrawer = $('title-drawer');
      tDrawer.classList.toggle('hidden');
      if (!tDrawer.classList.contains('hidden')) {
        positionDrawerBelowHero(tDrawer);
      }
    });

    $('btn-title-close').addEventListener('click', function () {
      $('title-drawer').classList.add('hidden');
    });

    var poseBtns = document.querySelectorAll('.pose-chip[data-pose]');
    for (var i = 0; i < poseBtns.length; i++) {
      poseBtns[i].addEventListener('click', function (ev) {
        var nextPose = ev.currentTarget.getAttribute('data-pose');
        if (!nextPose) return;
        state.pose = nextPose;
        persistLocalPrefs();
        refreshCatSnapshot();
      });
    }

    $('btn-refresh-cat').addEventListener('click', function () {
      refreshCatSnapshot();
    });

    $('btn-quote').addEventListener('click', function () {
      state.quoteIndex += 1;
      persistLocalPrefs();
      renderAll();
    });

    $('btn-clock-out').addEventListener('click', function () {
      var day = activeDayData();
      var d = dict();
      if (state.demoMode) {
        showToast(fmt(d.clockOutOk, { t: '18:00' }));
        return;
      }
      if (!window.KuroSkill || !window.KuroSkill.activity) return;
      if (day.clockOutAt) {
        window.KuroSkill.activity.clearClockOut().then(function (updated) {
          state.day = updated;
          renderAll();
          loadHistory();
          syncGlobalLeaderboard({ force: true, metric: 'keys' });
          showToast(d.clockOutUndo);
        }).catch(function () {});
      } else {
        window.KuroSkill.activity.clockOut().then(function (updated) {
          state.day = updated;
          renderAll();
          loadHistory();
          syncGlobalLeaderboard({ force: true, metric: 'keys' });
          showToast(fmt(d.clockOutOk, { t: updated.clockOutAt || '' }));
        }).catch(function () {});
      }
    });

    $('btn-schedule-toggle').addEventListener('click', function () {
      var panel = $('schedule-panel');
      var open = panel.classList.toggle('hidden') === false;
      $('btn-schedule-toggle').setAttribute('aria-expanded', open ? 'true' : 'false');
    });

    $('chk-workday-enabled').addEventListener('change', saveWorkdayFromInputs);
    $('inp-clockout-time').addEventListener('change', saveWorkdayFromInputs);
    $('chk-workday-auto-open').addEventListener('change', saveWorkdayFromInputs);
    $('chk-global-enabled').addEventListener('change', function () {
      setGlobalEnabled($('chk-global-enabled').checked);
    });
    $('btn-global-toggle').addEventListener('click', function () {
      setGlobalEnabled(!state.globalEnabled);
    });

    var themeDots = document.querySelectorAll('.theme-dot');
    for (var t = 0; t < themeDots.length; t++) {
      themeDots[t].addEventListener('click', function (ev) {
        var pick = ev.currentTarget.getAttribute('data-theme-pick');
        if (!pick || !THEMES[pick]) return;
        state.theme = pick;
        persistLocalPrefs();
        renderAll();
      });
    }

    $('btn-toggle-demo').addEventListener('click', function () {
      state.demoMode = !state.demoMode;
      renderAll();
    });

    $('btn-copy-img').addEventListener('click', function () {
      renderPosterDataUrl().then(function (dataUrl) {
        if (window.KuroSkill && window.KuroSkill.image) {
          return window.KuroSkill.image.copyPng(dataUrl).then(function () {
            showToast(dict().copiedOk);
          });
        }
      }).catch(function (err) {
        showToast(String(err || 'Copy failed'));
      });
    });

    $('btn-save-img').addEventListener('click', function () {
      var day = activeDayData();
      var fname = 'KuroCat-Global-Report-' + (day.date || todayIsoLocal()) + '.png';
      renderPosterDataUrl().then(function (dataUrl) {
        if (window.KuroSkill && window.KuroSkill.image) {
          return window.KuroSkill.image.savePng(dataUrl, fname).then(function (res) {
            if (res && res.path) {
              showToast(fmt(dict().savedOk, { path: res.path }));
            }
          });
        }
      }).catch(function (err) {
        showToast(String(err || 'Save failed'));
      });
    });

    $('btn-open-source').addEventListener('click', function () {
      if (window.KuroSkill && window.KuroSkill.window) {
        window.KuroSkill.window.openSource().catch(function () {});
      }
    });

    var canvas = $('curve-canvas');
    canvas.addEventListener('mousemove', function (ev) {
      var rect = canvas.getBoundingClientRect();
      var padL = 42;
      var padR = 14;
      var relX = ev.clientX - rect.left - padL;
      var plotW = rect.width - padL - padR;
      if (plotW <= 0) return;
      var hr = Math.round((relX / plotW) * 24);
      if (hr < 0) hr = 0;
      if (hr > 23) hr = 23;
      if (hr !== state.hoverHour) {
        state.hoverHour = hr;
        var day = activeDayData();
        var hrStr = hr < 10 ? '0' + hr : '' + hr;
        $('chart-hover-readout').textContent = fmt(dict().hourReadout, {
          h: hrStr,
          k: formatNumber(day.hourlyKeys[hr] || 0),
          c: formatNumber(day.hourlyClicks[hr] || 0)
        });
        drawEfficiencyCurve(canvas, day, THEMES[state.theme] || THEMES.lavender, state.hoverHour, 0);
      }
    });

    canvas.addEventListener('mouseleave', function () {
      state.hoverHour = -1;
      $('chart-hover-readout').textContent = '';
      drawEfficiencyCurve(canvas, activeDayData(), THEMES[state.theme] || THEMES.lavender, -1, 0);
    });

    window.addEventListener('resize', function () {
      drawEfficiencyCurve(canvas, activeDayData(), THEMES[state.theme] || THEMES.lavender, state.hoverHour, 0);
    });
  }

  function bootstrap() {
    var logoEl = $('brand-logo-img');
    if (logoEl && APP_LOGO_DATA_URL) {
      logoEl.src = APP_LOGO_DATA_URL;
    }
    renderFallbackCatSvg();
    state.todayDate = todayIsoLocal();
    state.selectedDate = state.todayDate;
    bindEvents();

    if (!window.KuroSkill) {
      state.demoMode = true;
      state.history = [
        { date: state.todayDate, totalKeys: 18091, totalClicks: 2030, companionMins: 402, clockOutAt: '18:00' },
        { date: shiftIsoDate(state.todayDate, -1), totalKeys: 15420, totalClicks: 1890, companionMins: 375, clockOutAt: '18:30' },
        { date: shiftIsoDate(state.todayDate, -2), totalKeys: 13280, totalClicks: 1640, companionMins: 340, clockOutAt: '18:10' },
        { date: shiftIsoDate(state.todayDate, -3), totalKeys: 11850, totalClicks: 1420, companionMins: 295, clockOutAt: '17:55' },
        { date: shiftIsoDate(state.todayDate, -4), totalKeys: 9410, totalClicks: 1210, companionMins: 260, clockOutAt: '18:05' }
      ];
      renderAll();
      return;
    }

    state.isLiveHost = true;
    window.KuroSkill.ready().then(function (init) {
      var loc = (init && init.locale) ? String(init.locale).toLowerCase() : 'zh-cn';
      if (loc === 'zh-tw' || loc === 'zh-hk' || loc.indexOf('hant') >= 0) {
        state.lang = 'zh-tw';
      } else if (loc.indexOf('zh') === 0) {
        state.lang = 'zh';
      } else {
        state.lang = 'en';
      }
      if (init && init.petMeta) {
        state.catMeta = init.petMeta;
      }
      return Promise.all([
        window.KuroSkill.storage.get('prefs').catch(function () { return null; }),
        window.KuroSkill.activity.getWorkdayConfig().catch(function () { return null; }),
        window.KuroSkill.activity.getDay(state.todayDate).catch(function () { return null; }),
        window.KuroSkill.activity.getHistory(90).catch(function () { return []; }),
        (typeof window.KuroSkill.activity.getLiveState === 'function'
          ? window.KuroSkill.activity.getLiveState().catch(function () { return null; })
          : Promise.resolve(null))
      ]);
    }).then(function (results) {
      var prefs = results[0];
      var workday = results[1];
      var day = results[2];
      var history = results[3];
      var live = results[4];
      if (prefs && typeof prefs === 'object') {
        if (prefs.theme && THEMES[prefs.theme]) state.theme = prefs.theme;
        if (prefs.pose) state.pose = prefs.pose;
        if (typeof prefs.quoteIndex === 'number') state.quoteIndex = prefs.quoteIndex;
        if (typeof prefs.globalEnabled === 'boolean') {
          state.globalEnabled = prefs.globalEnabled;
          if (!state.globalEnabled) {
            state.lbTab = 'personal';
            state.globalStatus = 'disabled';
          }
        }
      }
      if (workday && typeof workday === 'object') {
        state.workday = {
          enabled: !!workday.enabled,
          clockOutTime: workday.clockOutTime || '18:00',
          autoOpen: !!workday.autoOpen
        };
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
      }
      if (live) {
        state.live = live;
      }
      try { renderAll(); } catch (e) {}
      refreshCatSnapshot(0);
      syncGlobalLeaderboard({ force: true, metric: 'keys' });

      if (window.KuroSkill.on) {
        window.KuroSkill.on('activity-tick', function (liveDay) {
          if (liveDay && liveDay.date === state.selectedDate) {
            state.day = liveDay;
            if (!state.demoMode) {
              renderAll();
              syncGlobalLeaderboard({ force: false, metric: 'keys' });
            }
          }
        });
        window.KuroSkill.on('pet-changed', function () {
          if (window.KuroSkill.pet && typeof window.KuroSkill.pet.getMeta === 'function') {
            window.KuroSkill.pet.getMeta().then(function (meta) {
              if (meta) state.catMeta = meta;
              refreshCatSnapshot(0);
              syncGlobalLeaderboard({ force: true, metric: 'keys' });
            }).catch(function () {
              refreshCatSnapshot(0);
            });
          } else {
            refreshCatSnapshot(0);
          }
        });
      }

      // Periodically refresh live CPM & companion time while report window stays open
      setInterval(function () {
        if (!state.demoMode && state.selectedDate === state.todayDate) {
          refreshLiveState();
        }
      }, 15000);
    }).catch(function () {
      try { renderAll(); } catch (e) {}
      refreshCatSnapshot(0);
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', bootstrap);
  } else {
    bootstrap();
  }
})();
