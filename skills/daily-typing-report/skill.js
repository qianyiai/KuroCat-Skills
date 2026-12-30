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
      lbSummaryGlobalKeys: '按今日按键降序 · 全服 {total} 位猫友 · 人均 {avgK} 键 · 点猫友看形象',
      lbSummaryGlobalComp: '按今日陪伴降序 · 全服 {total} 位猫友 · 人均 {avgC} · 点猫友看形象',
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
      lbRowHint: '点击查看对方形象',
      peerMeTag: '我',
      peerKeys: '按键',
      peerClicks: '点击',
      peerComp: '陪伴',
      peerPeak: '巅峰',
      peerStreak: '连打',
      peerClockOut: '下班',
      peerStreakVal: '{n} 天',
      peerPrev: '‹ 上一位',
      peerNext: '下一位 ›',
      peerLoading: '加载实时形象…',
      peerSourceLive: '📸 实时实拍',
      peerSourceLive3d: '📸 3D 实时实拍',
      peerSourceLive2d: '📸 2D 实时实拍',
      peerSourcePlaza: '🎨 皮肤广场形象',
      peerSourcePlaza2d: '🎨 皮肤广场 2D',
      peerSourcePlaza3d: '🧊 皮肤广场 3D',
      peerSourceBuiltin: '🐾 内置形象',
      peerHintWaitUpgrade: '对方更新战绩技能后将自动展示实时实拍形象',
      peerHintAuthor: '皮肤作者：{author} · 领养码可在右键衣柜粘贴领养',
      peerCodeTitle: '皮肤广场领养码（可选中复制）',
      breedSkinFallback: '皮肤广场角色',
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
      lbSummaryGlobalKeys: '依今日按鍵降序 · 全服 {total} 位貓友 · 人均 {avgK} 鍵 · 點貓友看形象',
      lbSummaryGlobalComp: '依今日陪伴降序 · 全服 {total} 位貓友 · 人均 {avgC} · 點貓友看形象',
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
      lbRowHint: '點擊查看對方形象',
      peerMeTag: '我',
      peerKeys: '按鍵',
      peerClicks: '點擊',
      peerComp: '陪伴',
      peerPeak: '巔峰',
      peerStreak: '連打',
      peerClockOut: '下班',
      peerStreakVal: '{n} 天',
      peerPrev: '‹ 上一位',
      peerNext: '下一位 ›',
      peerLoading: '載入即時形象…',
      peerSourceLive: '📸 即時實拍',
      peerSourceLive3d: '📸 3D 即時實拍',
      peerSourceLive2d: '📸 2D 即時實拍',
      peerSourcePlaza: '🎨 皮膚廣場形象',
      peerSourcePlaza2d: '🎨 皮膚廣場 2D',
      peerSourcePlaza3d: '🧊 皮膚廣場 3D',
      peerSourceBuiltin: '🐾 內建形象',
      peerHintWaitUpgrade: '對方更新戰績技能後將自動展示即時實拍形象',
      peerHintAuthor: '皮膚作者：{author} · 領養碼可在右鍵衣櫃貼上領養',
      peerCodeTitle: '皮膚廣場領養碼（可選取複製）',
      breedSkinFallback: '皮膚廣場角色',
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
      lbSummaryGlobalKeys: 'By keystrokes · {total} cats · Avg {avgK} · Click to inspect',
      lbSummaryGlobalComp: 'By companion time · {total} cats · Avg {avgC} · Click to inspect',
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
      lbRowHint: 'Click to view appearance',
      peerMeTag: 'Me',
      peerKeys: 'Keys',
      peerClicks: 'Clicks',
      peerComp: 'Time',
      peerPeak: 'Peak',
      peerStreak: 'Streak',
      peerClockOut: 'Off',
      peerStreakVal: '{n}d',
      peerPrev: '‹ Prev',
      peerNext: 'Next ›',
      peerLoading: 'Loading live look…',
      peerSourceLive: '📸 Live Snapshot',
      peerSourceLive3d: '📸 3D Live Look',
      peerSourceLive2d: '📸 2D Live Look',
      peerSourcePlaza: '🎨 Skin Plaza Look',
      peerSourcePlaza2d: '🎨 Skin Plaza 2D',
      peerSourcePlaza3d: '🧊 Skin Plaza 3D',
      peerSourceBuiltin: '🐾 Built-in Look',
      peerHintWaitUpgrade: 'Will show their real-time snapshot once they update this skill',
      peerHintAuthor: 'By {author} · Paste adopt code in Wardrobe to adopt',
      peerCodeTitle: 'Skin Plaza Adopt Code',
      breedSkinFallback: 'Skin Plaza Character',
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
      { rank: 1, playerId: 'demo_1', playerName: '花卷', breed: 'calico', totalKeys: 39420, totalClicks: 4210, companionMins: 585, peakHour: 15, streakDays: 12, titleId: 'keyboard_god', isMe: false },
      { rank: 2, playerId: 'demo_2', playerName: '大肥鱼摸鱼中', breed: 'dafeiyu', totalKeys: 31280, totalClicks: 3120, companionMins: 510, peakHour: 14, streakDays: 7, titleId: 'keyboard_god', isMe: false },
      { rank: 3, playerId: 'demo_3', playerName: '橘座大人', breed: 'orange-tabby', totalKeys: 26540, totalClicks: 2890, companionMins: 472, peakHour: 11, streakDays: 5, titleId: 'keyboard_god', isMe: false },
      { rank: 4, playerId: 'demo_me', playerName: '煤球（我）', breed: 'black', totalKeys: 18091, totalClicks: 2030, companionMins: 402, peakHour: 11, streakDays: 5, clockOutAt: '18:00', titleId: 'code_bulldozer', isMe: true },
      { rank: 5, playerId: 'demo_5', playerName: '奶蛙敲代码', breed: 'naiwa', totalKeys: 14220, totalClicks: 3650, companionMins: 368, peakHour: 16, streakDays: 4, titleId: 'desk_guardian', isMe: false },
      { rank: 6, playerId: 'demo_6', playerName: '小暹罗', breed: 'siamese', totalKeys: 11980, totalClicks: 1920, companionMins: 325, peakHour: 10, streakDays: 3, titleId: 'code_bulldozer', isMe: false }
    ],
    me: {
      rank: 4,
      totalPlayers: 1428,
      beatPercent: 99.7,
      keysRank: 4,
      companionRank: 5,
      playerId: 'demo_me',
      playerName: '煤球（我）',
      breed: 'black',
      totalKeys: 18091,
      totalClicks: 2030,
      companionMins: 402,
      peakHour: 11,
      streakDays: 5,
      clockOutAt: '18:00',
      titleId: 'code_bulldozer',
      isMe: true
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
      { rank: 1, playerId: 'demo_c1', playerName: '暖心布偶猫', breed: 'ragdoll', totalKeys: 12460, totalClicks: 2180, companionMins: 645, peakHour: 14, streakDays: 14, titleId: 'desk_guardian', isMe: false },
      { rank: 2, playerId: 'demo_c2', playerName: '奶牛咖啡师', breed: 'tuxedo', totalKeys: 9680, totalClicks: 1640, companionMins: 598, peakHour: 10, streakDays: 9, titleId: 'desk_guardian', isMe: false },
      { rank: 3, playerId: 'demo_1', playerName: '花卷', breed: 'calico', totalKeys: 39420, totalClicks: 4210, companionMins: 585, peakHour: 15, streakDays: 12, titleId: 'keyboard_god', isMe: false },
      { rank: 4, playerId: 'demo_2', playerName: '大肥鱼摸鱼中', breed: 'dafeiyu', totalKeys: 31280, totalClicks: 3120, companionMins: 510, peakHour: 14, streakDays: 7, titleId: 'keyboard_god', isMe: false },
      { rank: 5, playerId: 'demo_me', playerName: '煤球（我）', breed: 'black', totalKeys: 18091, totalClicks: 2030, companionMins: 402, peakHour: 11, streakDays: 5, clockOutAt: '18:00', titleId: 'code_bulldozer', isMe: true }
    ],
    me: {
      rank: 5,
      totalPlayers: 1428,
      beatPercent: 99.6,
      keysRank: 4,
      companionRank: 5,
      playerId: 'demo_me',
      playerName: '煤球（我）',
      breed: 'black',
      totalKeys: 18091,
      totalClicks: 2030,
      companionMins: 402,
      peakHour: 11,
      streakDays: 5,
      clockOutAt: '18:00',
      titleId: 'code_bulldozer',
      isMe: true
    }
  };

  var DAFEIYU_PORTRAIT_DATA_URL = 'data:image/webp;base64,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';

  var BUILTIN_BREED_META = {
    black: {
      emoji: '🐈‍⬛',
      zh: '小黑猫',
      zhTw: '小黑貓',
      en: 'Black Cat',
      palette: {
        furColor: '#1b1c20',
        furSecondaryColor: '#141519',
        outlineColor: '#101114',
        pattern: 'solid',
        earOuterColor: '#1b1c20',
        earInnerColor: '#31333c',
        eyeColorTop: '#c8f538',
        eyeColorBottom: '#d4f044',
        pupilColor: '#121316',
        noseColor: '#343640',
        whiskerColor: '#858894',
        pawColor: '#1b1c20',
        tailColor: '#1b1c20'
      },
      accessories: { neck: 'bell', neckColor: '#d9382e', neckAccent: '#f5c842' }
    },
    ragdoll: {
      emoji: '🐱',
      zh: '布偶猫',
      zhTw: '布偶貓',
      en: 'Ragdoll',
      palette: {
        furColor: '#f6f0e6',
        furSecondaryColor: '#ebe3d5',
        outlineColor: '#6b5e54',
        pattern: 'bicolor',
        maskColor: '#9a897d',
        earOuterColor: '#968579',
        earInnerColor: '#f4c0c7',
        eyeColorTop: '#244b8f',
        eyeColorBottom: '#92d6ff',
        pupilColor: '#101624',
        noseColor: '#ee8e9e',
        blushColor: '#f492a6',
        blushAlways: true,
        whiskerColor: '#9c8a7a',
        pawColor: '#f6f0e6',
        tailColor: '#948276',
        tailFluffy: true
      }
    },
    'orange-tabby': {
      emoji: '🍊',
      zh: '大橘猫',
      zhTw: '大橘貓',
      en: 'Orange Tabby',
      palette: {
        furColor: '#f2a452',
        furSecondaryColor: '#e38c38',
        outlineColor: '#6b4322',
        pattern: 'tabby',
        bellyBibColor: '#fdf6e8',
        stripeColor: '#b85d19',
        earOuterColor: '#e38c38',
        earInnerColor: '#f3b9b5',
        eyeColorTop: '#b86b14',
        eyeColorBottom: '#ffd369',
        pupilColor: '#141210',
        noseColor: '#ee8d98',
        blushColor: '#f596a2',
        whiskerColor: '#8d5d36',
        pawColor: '#fdf6e8',
        tailColor: '#eb9640',
        tailStripes: true
      }
    },
    calico: {
      emoji: '🌸',
      zh: '三花猫',
      zhTw: '三花貓',
      en: 'Calico',
      palette: {
        furColor: '#fcfaf5',
        furSecondaryColor: '#f1ece2',
        outlineColor: '#4f4640',
        pattern: 'calico',
        maskColor: '#ea9446',
        calicoPatchColor: '#3c3634',
        earOuterColor: '#3c3634',
        earInnerColor: '#f2bfc4',
        eyeColorTop: '#5a8f3d',
        eyeColorBottom: '#c9e87c',
        pupilColor: '#101412',
        noseColor: '#ef95a2',
        blushColor: '#f498a8',
        whiskerColor: '#86766c',
        pawColor: '#fcfaf5',
        tailColor: '#ea9446'
      }
    },
    tuxedo: {
      emoji: '🐄',
      zh: '奶牛猫',
      zhTw: '乳牛貓',
      en: 'Tuxedo',
      palette: {
        furColor: '#1d1f24',
        furSecondaryColor: '#15171b',
        outlineColor: '#141519',
        pattern: 'tuxedo',
        bellyBibColor: '#faf9f5',
        earOuterColor: '#1d1f24',
        earInnerColor: '#dfb6bc',
        eyeColorTop: '#6db840',
        eyeColorBottom: '#d8f568',
        pupilColor: '#0e1012',
        noseColor: '#ee9aa6',
        whiskerColor: '#c8ccd4',
        pawColor: '#faf9f5',
        tailColor: '#1d1f24',
        tailTipColor: '#faf9f5'
      }
    },
    siamese: {
      emoji: '🤎',
      zh: '暹罗猫',
      zhTw: '暹羅貓',
      en: 'Siamese',
      palette: {
        furColor: '#f3eadb',
        furSecondaryColor: '#e2d4be',
        outlineColor: '#4c3b30',
        pattern: 'siamese',
        maskColor: '#4a382c',
        flankColor: '#cbb9a0',
        earOuterColor: '#3e2e24',
        earInnerColor: '#bfa494',
        eyeColorTop: '#245ab8',
        eyeColorBottom: '#8ad4ff',
        pupilColor: '#0e1320',
        noseColor: '#3c2b22',
        whiskerColor: '#826e5e',
        pawColor: '#3c2c22',
        tailColor: '#4a382c'
      }
    },
    dafeiyu: {
      emoji: '🐳',
      zh: '大肥鱼',
      zhTw: '大肥魚',
      en: 'DaFeiYu'
    },
    naiwa: {
      emoji: '🐸',
      zh: '奶蛙',
      zhTw: '奶蛙',
      en: 'Naiwa Frog'
    }
  };

  function canonicalBreedId(raw) {
    var s = String(raw || 'black').trim().toLowerCase();
    if (s === 'orange' || s === 'tabby') return 'orange-tabby';
    if (s === 'cow') return 'tuxedo';
    return s || 'black';
  }

  function resolveBreedDisplay(breed, skinTitle) {
    var cid = canonicalBreedId(breed);
    var meta = BUILTIN_BREED_META[cid];
    if (meta) {
      var label = state.lang === 'zh-tw' ? meta.zhTw : (state.lang === 'zh' ? meta.zh : meta.en);
      return { id: cid, emoji: meta.emoji, label: label, isBuiltin: true };
    }
    if (cid.indexOf('skin-') === 0) {
      return {
        id: cid,
        emoji: '🎨',
        label: skinTitle ? String(skinTitle) : dict().breedSkinFallback,
        isBuiltin: false
      };
    }
    return {
      id: cid,
      emoji: '🐾',
      label: skinTitle ? String(skinTitle) : dict().breedSkinFallback,
      isBuiltin: false
    };
  }

  function safeSvgColor(val, fallback) {
    if (typeof val !== 'string') return fallback;
    var s = val.trim();
    if (/^#[0-9a-fA-F]{3,8}$/.test(s)) return s;
    if (/^rgba?\(\s*\d{1,3}\s*,\s*\d{1,3}\s*,\s*\d{1,3}(?:\s*,\s*(?:0|1|0?\.\d+))?\s*\)$/.test(s)) return s;
    return fallback;
  }

  function buildNaiwaSvg() {
    return (
      '<svg viewBox="0 0 280 210" width="236" height="176" fill="none" xmlns="http://www.w3.org/2000/svg">' +
      '<rect x="52" y="158" width="176" height="36" rx="10" fill="#23252c" stroke="#383b48" stroke-width="2"/>' +
      '<rect x="61" y="165" width="22" height="10" rx="3" fill="#ffe14d"/>' +
      '<rect x="87" y="165" width="16" height="10" rx="3" fill="#f5f3ec"/>' +
      '<rect x="107" y="165" width="16" height="10" rx="3" fill="#f5f3ec"/>' +
      '<rect x="127" y="165" width="16" height="10" rx="3" fill="#f5f3ec"/>' +
      '<rect x="147" y="165" width="16" height="10" rx="3" fill="#f5f3ec"/>' +
      '<rect x="167" y="165" width="16" height="10" rx="3" fill="#f5f3ec"/>' +
      '<rect x="187" y="165" width="32" height="10" rx="3" fill="#ffe14d"/>' +
      '<rect x="92" y="179" width="96" height="9" rx="3.5" fill="#f5f3ec"/>' +
      '<ellipse cx="140" cy="116" rx="64" ry="52" fill="#f8df49" stroke="#7a5a10" stroke-width="3"/>' +
      '<ellipse cx="140" cy="126" rx="44" ry="34" fill="#fff7d6"/>' +
      '<ellipse cx="140" cy="74" rx="52" ry="38" fill="#f8df49" stroke="#7a5a10" stroke-width="3"/>' +
      '<circle cx="114" cy="48" r="22" fill="#f8df49" stroke="#7a5a10" stroke-width="3"/>' +
      '<circle cx="166" cy="48" r="22" fill="#f8df49" stroke="#7a5a10" stroke-width="3"/>' +
      '<circle cx="114" cy="49" r="15.5" fill="#ffffff" stroke="#7a5a10" stroke-width="2"/>' +
      '<circle cx="166" cy="49" r="15.5" fill="#ffffff" stroke="#7a5a10" stroke-width="2"/>' +
      '<circle cx="116" cy="50" r="8.2" fill="#121318"/>' +
      '<circle cx="164" cy="50" r="8.2" fill="#121318"/>' +
      '<circle cx="119" cy="46" r="2.8" fill="#ffffff"/>' +
      '<circle cx="167" cy="46" r="2.8" fill="#ffffff"/>' +
      '<ellipse cx="97" cy="82" rx="10" ry="5.5" fill="#ff8a75" opacity="0.58"/>' +
      '<ellipse cx="183" cy="82" rx="10" ry="5.5" fill="#ff8a75" opacity="0.58"/>' +
      '<circle cx="132" cy="74" r="2.1" fill="#8d6612"/>' +
      '<circle cx="148" cy="74" r="2.1" fill="#8d6612"/>' +
      '<path d="M108 86Q140 108 172 86" stroke="#5c3c0a" stroke-width="3.4" stroke-linecap="round" fill="none"/>' +
      '<path d="M126 95Q140 105 154 95" fill="#ff6e92" opacity="0.88"/>' +
      '<ellipse cx="102" cy="156" rx="16" ry="10" fill="#f5d438" stroke="#7a5a10" stroke-width="2.5"/>' +
      '<ellipse cx="178" cy="156" rx="16" ry="10" fill="#f5d438" stroke="#7a5a10" stroke-width="2.5"/>' +
      '</svg>'
    );
  }

  function buildProceduralCatSvg(rawPalette, rawAcc, is3dBadge) {
    var p = rawPalette || BUILTIN_BREED_META.black.palette;
    var acc = rawAcc || {};
    var fur = safeSvgColor(p.furColor, '#1b1c20');
    var outline = safeSvgColor(p.outlineColor, 'rgba(30,26,38,0.42)');
    var earOuter = safeSvgColor(p.earOuterColor, fur);
    var earInner = safeSvgColor(p.earInnerColor, '#f2b8c0');
    var tailCol = safeSvgColor(p.tailColor, fur);
    var tailTip = safeSvgColor(p.tailTipColor, '');
    var pawCol = safeSvgColor(p.pawColor, fur);
    var eyeLTop = safeSvgColor(p.eyeColorTop, '#c8f538');
    var eyeLBot = safeSvgColor(p.eyeColorBottom, eyeLTop);
    var eyeRTop = safeSvgColor(p.rightEyeColorTop, eyeLTop);
    var eyeRBot = safeSvgColor(p.rightEyeColorBottom, eyeLBot);
    var pupil = safeSvgColor(p.pupilColor, '#121316');
    var nose = safeSvgColor(p.noseColor, '#ef92a0');
    var whisker = safeSvgColor(p.whiskerColor, 'rgba(130,126,140,0.58)');
    var blush = safeSvgColor(p.blushColor, '#f492a6');
    var pat = String(p.pattern || 'solid').toLowerCase();
    var maskCol = safeSvgColor(p.maskColor, '#9a897d');
    var bibCol = safeSvgColor(p.bellyBibColor, '#fdf8ef');
    var stripeCol = safeSvgColor(p.stripeColor, '#b85d19');
    var calicoCol = safeSvgColor(p.calicoPatchColor, '#3c3634');
    var earShape = String(p.earShape || 'cat').toLowerCase();
    var uid = 'kc' + Math.floor(Math.random() * 99999);

    var svg = '<svg viewBox="0 0 280 210" width="236" height="176" fill="none" xmlns="http://www.w3.org/2000/svg">';
    svg += '<defs>';
    svg += '<linearGradient id="' + uid + 'eL" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="' + eyeLTop + '"/><stop offset="100%" stop-color="' + eyeLBot + '"/></linearGradient>';
    svg += '<linearGradient id="' + uid + 'eR" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="' + eyeRTop + '"/><stop offset="100%" stop-color="' + eyeRBot + '"/></linearGradient>';
    svg += '<clipPath id="' + uid + 'body"><path d="M98 64C98 36 114 28 146 28C178 28 194 36 194 64C202 90 206 114 200 140C194 157 176 163 146 163C116 163 98 157 92 140C86 114 90 90 98 64Z"/></clipPath>';
    svg += '</defs>';

    // Mouse + Keyboard
    svg += '<ellipse cx="42" cy="176" rx="18" ry="12" fill="#f3f2ee" stroke="#d5d3cc" stroke-width="2"/>';
    svg += '<line x1="42" y1="164" x2="42" y2="175" stroke="#bcb9b0" stroke-width="1.6"/>';
    svg += '<rect x="66" y="156" width="194" height="40" rx="10" fill="#23252c" stroke="#363945" stroke-width="2"/>';
    svg += '<rect x="75" y="163" width="24" height="11" rx="3" fill="#e88a2a"/>';
    svg += '<rect x="103" y="163" width="18" height="11" rx="3" fill="#f5f3ec"/>';
    svg += '<rect x="125" y="163" width="18" height="11" rx="3" fill="#f5f3ec"/>';
    svg += '<rect x="147" y="163" width="18" height="11" rx="3" fill="#f5f3ec"/>';
    svg += '<rect x="169" y="163" width="18" height="11" rx="3" fill="#f5f3ec"/>';
    svg += '<rect x="191" y="163" width="18" height="11" rx="3" fill="#f5f3ec"/>';
    svg += '<rect x="213" y="163" width="18" height="11" rx="3" fill="#f5f3ec"/>';
    svg += '<rect x="235" y="163" width="17" height="11" rx="3" fill="#e88a2a"/>';
    svg += '<rect x="106" y="178" width="96" height="10" rx="3.5" fill="#f5f3ec"/>';

    // Tail
    if (!p.tailHidden) {
      var tailW = p.tailFluffy ? 18 : 13;
      svg += '<path d="M196 134C225 130 245 117 256 99" stroke="' + tailCol + '" stroke-width="' + tailW + '" stroke-linecap="round"/>';
      if (p.tailStripes) {
        svg += '<path d="M214 127L219 135M229 119L235 127M243 108L249 115" stroke="' + stripeCol + '" stroke-width="3.5" stroke-linecap="round"/>';
      }
      if (tailTip) {
        svg += '<circle cx="255" cy="100" r="' + (tailW * 0.48) + '" fill="' + tailTip + '"/>';
      }
    }

    // Ears
    if (earShape === 'round' || earShape === 'bear') {
      svg += '<circle cx="111" cy="34" r="16" fill="' + earOuter + '" stroke="' + outline + '" stroke-width="2"/>';
      svg += '<circle cx="181" cy="34" r="16" fill="' + earOuter + '" stroke="' + outline + '" stroke-width="2"/>';
      svg += '<circle cx="111" cy="35" r="8.5" fill="' + earInner + '"/>';
      svg += '<circle cx="181" cy="35" r="8.5" fill="' + earInner + '"/>';
    } else if (earShape === 'bunny') {
      svg += '<ellipse cx="119" cy="20" rx="10" ry="23" transform="rotate(-10 119 20)" fill="' + earOuter + '" stroke="' + outline + '" stroke-width="2"/>';
      svg += '<ellipse cx="173" cy="20" rx="10" ry="23" transform="rotate(10 173 20)" fill="' + earOuter + '" stroke="' + outline + '" stroke-width="2"/>';
      svg += '<ellipse cx="119" cy="21" rx="5" ry="14" transform="rotate(-10 119 21)" fill="' + earInner + '"/>';
      svg += '<ellipse cx="173" cy="21" rx="5" ry="14" transform="rotate(10 173 21)" fill="' + earInner + '"/>';
    } else if (earShape === 'folded') {
      svg += '<path d="M98 46C95 28 112 22 128 32L116 48Z" fill="' + earOuter + '" stroke="' + outline + '" stroke-width="2"/>';
      svg += '<path d="M194 46C197 28 180 22 164 32L176 48Z" fill="' + earOuter + '" stroke="' + outline + '" stroke-width="2"/>';
    } else {
      var leftEarFill = pat === 'calico' ? maskCol : earOuter;
      var rightEarFill = pat === 'calico' ? calicoCol : earOuter;
      svg += '<path d="M103 44L112 13C114 8 121 8 124 13L135 34Z" fill="' + leftEarFill + '" stroke="' + outline + '" stroke-width="2" stroke-linejoin="round"/>';
      svg += '<path d="M189 44L180 13C178 8 171 8 168 13L157 34Z" fill="' + rightEarFill + '" stroke="' + outline + '" stroke-width="2" stroke-linejoin="round"/>';
      svg += '<path d="M110 38L116 20L127 34Z" fill="' + earInner + '" opacity="0.88"/>';
      svg += '<path d="M182 38L176 20L165 34Z" fill="' + earInner + '" opacity="0.88"/>';
    }

    // Body silhouette + coat patterns clipped cleanly inside
    svg += '<path d="M98 64C98 36 114 28 146 28C178 28 194 36 194 64C202 90 206 114 200 140C194 157 176 163 146 163C116 163 98 157 92 140C86 114 90 90 98 64Z" fill="' + fur + '"/>';
    svg += '<g clip-path="url(#' + uid + 'body)">';
    if (pat === 'bicolor') {
      svg += '<path d="M84 22H144L134 62L92 78Z" fill="' + maskCol + '" opacity="0.9"/>';
      svg += '<path d="M208 22H148L158 62L200 78Z" fill="' + maskCol + '" opacity="0.9"/>';
      svg += '<ellipse cx="146" cy="132" rx="34" ry="30" fill="#ffffff" opacity="0.5"/>';
    } else if (pat === 'tabby') {
      svg += '<ellipse cx="146" cy="128" rx="34" ry="36" fill="' + bibCol + '"/>';
      svg += '<path d="M132 34L138 44L146 35L154 44L160 34" stroke="' + stripeCol + '" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round"/>';
      svg += '<path d="M92 66L108 68M91 75L107 76M200 66L184 68M201 75L185 76" stroke="' + stripeCol + '" stroke-width="3" stroke-linecap="round"/>';
      svg += '<path d="M92 104L112 108M90 120L110 122M200 104L180 108M202 120L182 122" stroke="' + stripeCol + '" stroke-width="3.5" stroke-linecap="round" opacity="0.82"/>';
    } else if (pat === 'calico') {
      svg += '<path d="M86 22C116 24 134 40 128 66C116 74 98 76 86 64Z" fill="' + maskCol + '"/>';
      svg += '<path d="M206 24C182 26 164 42 168 68C180 76 196 76 208 62Z" fill="' + calicoCol + '"/>';
      svg += '<ellipse cx="104" cy="126" rx="22" ry="18" fill="' + maskCol + '" opacity="0.9"/>';
      svg += '<ellipse cx="188" cy="134" rx="20" ry="16" fill="' + calicoCol + '" opacity="0.9"/>';
    } else if (pat === 'tuxedo') {
      svg += '<path d="M116 76C126 68 166 68 176 76C182 104 176 146 146 165C116 146 110 104 116 76Z" fill="' + bibCol + '"/>';
      svg += '<ellipse cx="146" cy="77" rx="18" ry="11" fill="' + bibCol + '"/>';
    } else if (pat === 'siamese') {
      svg += '<ellipse cx="146" cy="118" rx="56" ry="44" fill="' + safeSvgColor(p.flankColor, '#cbb9a0') + '" opacity="0.38"/>';
      svg += '<ellipse cx="146" cy="64" rx="34" ry="24" fill="' + maskCol + '" opacity="0.88"/>';
    }
    svg += '</g>';
    svg += '<path d="M98 64C98 36 114 28 146 28C178 28 194 36 194 64C202 90 206 114 200 140C194 157 176 163 146 163C116 163 98 157 92 140C86 114 90 90 98 64Z" stroke="' + outline + '" stroke-width="2.2" fill="none"/>';

    // Eyes
    svg += '<ellipse cx="129" cy="62" rx="13" ry="14.5" fill="url(#' + uid + 'eL)" stroke="' + outline + '" stroke-width="1.2"/>';
    svg += '<ellipse cx="163" cy="62" rx="13" ry="14.5" fill="url(#' + uid + 'eR)" stroke="' + outline + '" stroke-width="1.2"/>';
    svg += '<ellipse cx="129" cy="62.5" rx="6.4" ry="8.8" fill="' + pupil + '"/>';
    svg += '<ellipse cx="163" cy="62.5" rx="6.4" ry="8.8" fill="' + pupil + '"/>';
    svg += '<circle cx="132.5" cy="57.5" r="2.7" fill="#ffffff" opacity="0.92"/>';
    svg += '<circle cx="166.5" cy="57.5" r="2.7" fill="#ffffff" opacity="0.92"/>';

    // Nose, mouth, blush & whiskers
    svg += '<path d="M142 73L150 73L146 78Z" fill="' + nose + '"/>';
    svg += '<path d="M138 80Q142 84 146 80Q150 84 154 80" stroke="' + outline + '" stroke-width="1.8" stroke-linecap="round" fill="none"/>';
    if (p.blushAlways || acc.face === 'blush' || acc.face === 'heart-blush') {
      svg += '<ellipse cx="111" cy="76" rx="7.5" ry="4.5" fill="' + blush + '" opacity="0.52"/>';
      svg += '<ellipse cx="181" cy="76" rx="7.5" ry="4.5" fill="' + blush + '" opacity="0.52"/>';
    }
    svg += '<path d="M88 74H104M88 80H103M188 74H204M189 80H204" stroke="' + whisker + '" stroke-width="2" stroke-linecap="round"/>';

    // Accessories: Neck
    if (acc.neck) {
      var nCol = safeSvgColor(acc.neckColor, '#d9382e');
      var nAcc = safeSvgColor(acc.neckAccent, '#f5c842');
      if (acc.neck === 'scarf') {
        svg += '<path d="M98 85Q146 104 194 85" stroke="' + nCol + '" stroke-width="11" stroke-linecap="round"/>';
        svg += '<rect x="160" y="90" width="16" height="28" rx="5" fill="' + nCol + '"/>';
        svg += '<rect x="160" y="102" width="16" height="5" fill="' + nAcc + '"/>';
      } else {
        svg += '<path d="M100 86Q146 104 192 86" stroke="' + nCol + '" stroke-width="6" stroke-linecap="round"/>';
        if (acc.neck === 'bowtie') {
          svg += '<path d="M134 94L146 100L134 106Z M158 94L146 100L158 106Z" fill="' + nAcc + '"/>';
          svg += '<circle cx="146" cy="100" r="3.5" fill="' + nCol + '"/>';
        } else {
          svg += '<circle cx="146" cy="100" r="6" fill="' + nAcc + '" stroke="' + outline + '" stroke-width="1.2"/>';
        }
      }
    }

    // Accessories: Face (glasses)
    if (acc.face && String(acc.face).indexOf('glass') >= 0) {
      var fCol = safeSvgColor(acc.faceColor, '#2a2a32');
      svg += '<circle cx="129" cy="62" r="15.5" stroke="' + fCol + '" stroke-width="2.6" fill="rgba(255,255,255,0.16)"/>';
      svg += '<circle cx="163" cy="62" r="15.5" stroke="' + fCol + '" stroke-width="2.6" fill="rgba(255,255,255,0.16)"/>';
      svg += '<line x1="144.5" y1="62" x2="147.5" y2="62" stroke="' + fCol + '" stroke-width="2.6"/>';
    }

    // Accessories: Headset
    if (acc.headset) {
      var hsCol = safeSvgColor(acc.headsetColor, '#4e3b7a');
      svg += '<path d="M96 58C96 20 196 20 196 58" stroke="' + hsCol + '" stroke-width="5" fill="none"/>';
      svg += '<rect x="88" y="52" width="12" height="24" rx="5" fill="' + hsCol + '"/>';
      svg += '<rect x="192" y="52" width="12" height="24" rx="5" fill="' + hsCol + '"/>';
    }

    // Accessories: HeadTop
    if (acc.headTop) {
      var ht = String(acc.headTop).toLowerCase();
      var htCol = safeSvgColor(acc.headTopColor, '#f5c842');
      var htAcc = safeSvgColor(acc.headTopAccent, '#ff8aa8');
      if (ht.indexOf('crown') >= 0) {
        svg += '<path d="M126 30L131 12L141 22L146 10L151 22L161 12L166 30Z" fill="' + htCol + '" stroke="#a87412" stroke-width="1.6" stroke-linejoin="round"/>';
      } else if (ht.indexOf('sprout') >= 0 || ht.indexOf('leaf') >= 0) {
        svg += '<path d="M146 28V14" stroke="#4d9b36" stroke-width="3" stroke-linecap="round"/>';
        svg += '<ellipse cx="137" cy="14" rx="9" ry="5" transform="rotate(-24 137 14)" fill="#6bc948"/>';
        svg += '<ellipse cx="155" cy="14" rx="9" ry="5" transform="rotate(24 155 14)" fill="#6bc948"/>';
      } else if (ht.indexOf('halo') >= 0) {
        svg += '<ellipse cx="146" cy="12" rx="24" ry="5.5" stroke="' + htCol + '" stroke-width="3.4" fill="none"/>';
      } else if (ht.indexOf('fish') >= 0) {
        svg += '<ellipse cx="164" cy="30" rx="11" ry="6" transform="rotate(14 164 30)" fill="' + htCol + '"/>';
        svg += '<path d="M174 32L183 27L181 38Z" fill="' + htAcc + '"/>';
      } else {
        svg += '<path d="M132 28L146 22L134 15Z M160 28L146 22L158 15Z" fill="' + htCol + '"/>';
        svg += '<circle cx="146" cy="22" r="4.5" fill="' + htAcc + '"/>';
      }
    }

    // Paws on keyboard
    svg += '<ellipse cx="116" cy="157" rx="14" ry="9" fill="' + pawCol + '" stroke="' + outline + '" stroke-width="1.8"/>';
    svg += '<ellipse cx="176" cy="157" rx="14" ry="9" fill="' + pawCol + '" stroke="' + outline + '" stroke-width="1.8"/>';

    if (is3dBadge) {
      svg += '<rect x="206" y="18" width="44" height="22" rx="11" fill="#5b4398" opacity="0.9"/>';
      svg += '<text x="228" y="33" text-anchor="middle" fill="#ffffff" font-size="11" font-weight="800" font-family="-apple-system,sans-serif">3D</text>';
    }
    svg += '</svg>';
    return svg;
  }

  var FALLBACK_CAT_SVG = buildProceduralCatSvg(BUILTIN_BREED_META.black.palette, BUILTIN_BREED_META.black.accessories, false);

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
    avatarThumbDataUrl: '',
    avatarThumbKey: '',
    lastUploadedAvatarKey: '',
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
    peerProfileCache: {},
    peerPreview: { open: false, entries: [], index: 0, loading: false, reqSeq: 0 },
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
      (function (row, idx) {
        var el = document.createElement('button');
        el.type = 'button';
        el.className = 'lb-item' + (row.isMe ? ' is-selected' : '');
        el.title = d.lbRowHint;
        var rankNum = Number(row.rank || (idx + 1));
        var rBadge = rankNum === 1 ? '🥇' : (rankNum === 2 ? '🥈' : (rankNum === 3 ? '🥉' : '#' + rankNum));
        var tObj = findTitleById(row.titleId);
        var bInfo = resolveBreedDisplay(row.breed, row.skinTitle);
        var hasLiveLook = !!(row.hasAvatar || (row.isMe && state.catSnapshotUrl));

        var left = document.createElement('span');
        left.className = 'lb-left';
        var rk = document.createElement('span');
        rk.className = 'lb-rank';
        rk.textContent = rBadge;
        var bDot = document.createElement('span');
        bDot.className = 'lb-breed-dot' + (hasLiveLook ? ' has-live' : '');
        bDot.textContent = bInfo.emoji;
        bDot.title = bInfo.label;
        var nm = document.createElement('span');
        nm.className = 'lb-name';
        nm.textContent = row.playerName || 'KuroCat';
        left.append(rk, bDot, nm);
        if (tObj) {
          var tg = document.createElement('span');
          tg.className = 'lb-title-tag';
          tg.textContent = tObj.emoji + ' ' + titleName(tObj);
          left.appendChild(tg);
        }

        var rightWrap = document.createElement('span');
        rightWrap.className = 'lb-right-wrap';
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
        var chev = document.createElement('span');
        chev.className = 'lb-chevron';
        chev.setAttribute('aria-hidden', 'true');
        chev.textContent = '›';
        rightWrap.append(right, chev);
        el.append(left, rightWrap);
        el.addEventListener('click', function () {
          openPeerPreview(entries, idx);
        });
        list.appendChild(el);
      })(entries[j], j);
    }

    if (payload.me && typeof payload.me.rank === 'number') {
      var me = payload.me;
      var extraTxt = typeof me.beatPercent === 'number'
        ? fmt(d.lbMeBeat, { p: me.beatPercent.toFixed(1) })
        : (metric === 'companion' ? formatCompanionShort(me.companionMins || 0, 0) : (formatNumber(me.totalKeys || 0) + ' ' + d.unitKeys));
      meBar.innerHTML = '';
      meBar.classList.add('is-clickable');
      meBar.title = d.lbRowHint;
      var meLeft = document.createElement('span');
      meLeft.textContent = fmt(d.lbMeFmt, { n: me.rank, extra: extraTxt });
      var meRight = document.createElement('span');
      meRight.textContent = (metric === 'companion'
        ? formatCompanionShort(me.companionMins || 0, 0)
        : (formatNumber(me.totalKeys || 0) + ' ' + d.unitKeys)) + ' ›';
      meBar.append(meLeft, meRight);
      meBar.onclick = function () {
        var myIdx = -1;
        for (var k = 0; k < entries.length; k++) {
          if (entries[k].isMe || (me.playerId && entries[k].playerId === me.playerId)) {
            myIdx = k;
            break;
          }
        }
        if (myIdx >= 0) {
          openPeerPreview(entries, myIdx);
        } else {
          openPeerPreview([me], 0);
        }
      };
      meBar.classList.remove('hidden');
    } else {
      meBar.classList.remove('is-clickable');
      meBar.onclick = null;
    }
  }

  function closePeerPreview() {
    state.peerPreview.open = false;
    state.peerPreview.loading = false;
    var ov = $('peer-preview-overlay');
    if (ov) ov.classList.add('hidden');
  }

  function renderPeerPreview() {
    var pp = state.peerPreview;
    var ov = $('peer-preview-overlay');
    if (!ov) return;
    if (!pp.open || !pp.entries || !pp.entries.length) {
      ov.classList.add('hidden');
      return;
    }
    ov.classList.remove('hidden');
    var d = dict();
    var idx = Math.max(0, Math.min(pp.entries.length - 1, pp.index));
    pp.index = idx;
    var baseEntry = pp.entries[idx];
    var targetDate = state.selectedDate || state.todayDate || todayIsoLocal();
    var cacheKey = targetDate + ':' + String(baseEntry.playerId || '');
    var cached = state.peerProfileCache[cacheKey];
    var detail = (cached && cached.data) ? cached.data : null;
    // IMPORTANT: `dailyGet({ player_id: target, limit: 1 })` returns `me.isMe = true`
    // relative to the queried target ID, so ALWAYS preserve `baseEntry.isMe`!
    var entry = detail ? Object.assign({}, baseEntry, detail, { isMe: !!baseEntry.isMe }) : baseEntry;

    var rankNum = Number(entry.rank || (idx + 1));
    var rBadge = rankNum === 1 ? '🥇 #1' : (rankNum === 2 ? '🥈 #2' : (rankNum === 3 ? '🥉 #3' : '#' + rankNum));
    $('peer-rank-badge').textContent = rBadge;
    $('peer-name').textContent = entry.playerName || 'KuroCat';

    var meTag = $('peer-me-tag');
    meTag.textContent = d.peerMeTag;
    meTag.classList.toggle('hidden', !entry.isMe);

    var tObj = findTitleById(entry.titleId);
    var tPill = $('peer-title-pill');
    if (tObj) {
      tPill.textContent = tObj.emoji + ' ' + titleName(tObj);
      tPill.classList.remove('hidden');
    } else {
      tPill.classList.add('hidden');
    }

    var skinProfile = entry.skinProfile || null;
    var skinTitle = (skinProfile && skinProfile.title) || entry.skinTitle || '';
    var skinCode = (skinProfile && skinProfile.shortCode) || entry.skinCode || '';
    var skinKind = (skinProfile && skinProfile.kind) || entry.skinKind || '';
    var skinAuthor = (skinProfile && skinProfile.author) || '';
    var bInfo = resolveBreedDisplay(entry.breed, skinTitle);

    $('peer-breed-pill').textContent = bInfo.emoji + ' ' + bInfo.label;

    var codePill = $('peer-code-pill');
    if (skinCode) {
      codePill.textContent = skinCode;
      codePill.title = d.peerCodeTitle;
      codePill.classList.remove('hidden');
    } else {
      codePill.classList.add('hidden');
    }

    var imgEl = $('peer-avatar-img');
    var svgEl = $('peer-svg-art');
    var srcPill = $('peer-source-pill');
    var hintEl = $('peer-hint');
    var loadEl = $('peer-loading-pill');

    loadEl.textContent = d.peerLoading;
    loadEl.classList.toggle('hidden', !pp.loading);

    var liveAvatarUrl = (entry.avatarDataUrl && String(entry.avatarDataUrl).indexOf('data:image/') === 0)
      ? String(entry.avatarDataUrl)
      : (entry.isMe && state.catSnapshotUrl && String(state.catSnapshotUrl).indexOf('data:image/') === 0
        ? state.catSnapshotUrl
        : '');

    var spriteFallbackUrl = (!liveAvatarUrl && skinProfile && skinProfile.previewDataUrl && String(skinProfile.previewDataUrl).indexOf('data:image/') === 0)
      ? String(skinProfile.previewDataUrl)
      : '';

    srcPill.classList.remove('is-live');
    var hintText = '';

    if (liveAvatarUrl) {
      imgEl.src = liveAvatarUrl;
      imgEl.classList.remove('hidden');
      svgEl.classList.add('hidden');
      svgEl.innerHTML = '';
      var rm = String(entry.renderMode || (entry.isMe && state.catMeta ? state.catMeta.renderMode : '') || '').toLowerCase();
      srcPill.textContent = rm === '3d' ? d.peerSourceLive3d : (rm === '2d' ? d.peerSourceLive2d : d.peerSourceLive);
      srcPill.classList.add('is-live');
      srcPill.classList.remove('hidden');
      if (skinAuthor && skinCode) {
        hintText = fmt(d.peerHintAuthor, { author: skinAuthor });
      }
    } else if (spriteFallbackUrl) {
      imgEl.src = spriteFallbackUrl;
      imgEl.classList.remove('hidden');
      svgEl.classList.add('hidden');
      svgEl.innerHTML = '';
      srcPill.textContent = d.peerSourcePlaza2d;
      srcPill.classList.remove('hidden');
      if (skinAuthor) {
        hintText = fmt(d.peerHintAuthor, { author: skinAuthor });
      }
    } else if (skinProfile && skinProfile.skinPalette) {
      imgEl.classList.add('hidden');
      imgEl.removeAttribute('src');
      svgEl.innerHTML = buildProceduralCatSvg(skinProfile.skinPalette, skinProfile.accessories || {}, false);
      svgEl.classList.remove('hidden');
      srcPill.textContent = d.peerSourcePlaza;
      srcPill.classList.remove('hidden');
      hintText = skinAuthor ? fmt(d.peerHintAuthor, { author: skinAuthor }) : d.peerHintWaitUpgrade;
    } else if (bInfo.id === 'dafeiyu' && DAFEIYU_PORTRAIT_DATA_URL.indexOf('data:image/') === 0) {
      imgEl.src = DAFEIYU_PORTRAIT_DATA_URL;
      imgEl.classList.remove('hidden');
      svgEl.classList.add('hidden');
      svgEl.innerHTML = '';
      srcPill.textContent = d.peerSourceBuiltin;
      srcPill.classList.remove('hidden');
      if (!entry.isMe && !state.demoMode && !pp.loading) hintText = d.peerHintWaitUpgrade;
    } else if (bInfo.id === 'naiwa') {
      imgEl.classList.add('hidden');
      imgEl.removeAttribute('src');
      svgEl.innerHTML = buildNaiwaSvg();
      svgEl.classList.remove('hidden');
      srcPill.textContent = d.peerSourceBuiltin;
      srcPill.classList.remove('hidden');
      if (!entry.isMe && !state.demoMode && !pp.loading) hintText = d.peerHintWaitUpgrade;
    } else if (BUILTIN_BREED_META[bInfo.id] && BUILTIN_BREED_META[bInfo.id].palette) {
      var bMeta = BUILTIN_BREED_META[bInfo.id];
      imgEl.classList.add('hidden');
      imgEl.removeAttribute('src');
      svgEl.innerHTML = buildProceduralCatSvg(bMeta.palette, bMeta.accessories || {}, false);
      svgEl.classList.remove('hidden');
      srcPill.textContent = d.peerSourceBuiltin;
      srcPill.classList.remove('hidden');
      if (!entry.isMe && !state.demoMode && !pp.loading) hintText = d.peerHintWaitUpgrade;
    } else {
      imgEl.classList.add('hidden');
      imgEl.removeAttribute('src');
      var is3dSkin = skinKind === 'glb_3d' || skinKind === 'procedural_3d' || String(entry.breed || '').indexOf('-3d') >= 0;
      svgEl.innerHTML = buildProceduralCatSvg(BUILTIN_BREED_META.black.palette, null, is3dSkin);
      svgEl.classList.remove('hidden');
      srcPill.textContent = is3dSkin ? d.peerSourcePlaza3d : d.peerSourcePlaza;
      srcPill.classList.remove('hidden');
      if (skinAuthor) {
        hintText = fmt(d.peerHintAuthor, { author: skinAuthor });
      } else if (!entry.isMe && !state.demoMode && !pp.loading) {
        hintText = d.peerHintWaitUpgrade;
      }
    }

    if (hintText) {
      hintEl.textContent = hintText;
      hintEl.classList.remove('hidden');
    } else {
      hintEl.classList.add('hidden');
    }

    $('peer-lbl-keys').textContent = d.peerKeys;
    $('peer-val-keys').textContent = formatNumber(entry.totalKeys || 0);
    $('peer-lbl-clicks').textContent = d.peerClicks;
    $('peer-val-clicks').textContent = formatNumber(entry.totalClicks || 0);
    $('peer-lbl-comp').textContent = d.peerComp;
    $('peer-val-comp').textContent = formatCompanionShort(entry.companionMins || 0, 0);

    if (entry.clockOutAt) {
      $('peer-lbl-extra').textContent = d.peerClockOut;
      $('peer-val-extra').textContent = String(entry.clockOutAt);
    } else if (Number(entry.streakDays || 0) >= 2) {
      $('peer-lbl-extra').textContent = d.peerStreak;
      $('peer-val-extra').textContent = fmt(d.peerStreakVal, { n: entry.streakDays });
    } else {
      $('peer-lbl-extra').textContent = d.peerPeak;
      var ph = Number(entry.peakHour || 0);
      $('peer-val-extra').textContent = (ph < 10 ? '0' + ph : '' + ph) + ':00';
    }

    var prevBtn = $('btn-peer-prev');
    var nextBtn = $('btn-peer-next');
    prevBtn.textContent = d.peerPrev;
    nextBtn.textContent = d.peerNext;
    prevBtn.disabled = idx <= 0;
    nextBtn.disabled = idx >= pp.entries.length - 1;
    $('peer-pos-label').textContent = (idx + 1) + ' / ' + pp.entries.length;
  }

  function fetchPeerProfile(entry, reqSeq) {
    if (state.demoMode || !entry || !entry.playerId) return;
    var lbApi = window.KuroSkill && window.KuroSkill.leaderboard;
    if (!lbApi || typeof lbApi.dailyGet !== 'function') return;

    var targetDate = state.selectedDate || state.todayDate || todayIsoLocal();
    var cacheKey = targetDate + ':' + String(entry.playerId);
    var cached = state.peerProfileCache[cacheKey];
    if (cached && (Date.now() - cached.ts) < 60000) {
      state.peerPreview.loading = false;
      renderPeerPreview();
      return;
    }

    state.peerPreview.loading = true;
    renderPeerPreview();
    var metric = state.lbTab === 'global_companion' ? 'companion' : 'keys';
    lbApi.dailyGet({
      date: targetDate,
      metric: metric,
      player_id: entry.playerId,
      limit: 1
    }).then(function (res) {
      if (res && res.ok && res.me) {
        state.peerProfileCache[cacheKey] = { ts: Date.now(), data: res.me };
      }
      if (state.peerPreview.reqSeq !== reqSeq) return;
      state.peerPreview.loading = false;
      renderPeerPreview();
    }).catch(function () {
      if (state.peerPreview.reqSeq !== reqSeq) return;
      state.peerPreview.loading = false;
      renderPeerPreview();
    });
  }

  function openPeerPreview(entries, index) {
    if (!Array.isArray(entries) || !entries.length) return;
    var clamped = Math.max(0, Math.min(entries.length - 1, Number(index) || 0));
    state.peerPreview.open = true;
    state.peerPreview.entries = entries.slice();
    state.peerPreview.index = clamped;
    state.peerPreview.loading = false;
    state.peerPreview.reqSeq += 1;
    var seq = state.peerPreview.reqSeq;
    renderPeerPreview();
    fetchPeerProfile(entries[clamped], seq);
  }

  function stepPeerPreview(delta) {
    var pp = state.peerPreview;
    if (!pp.open || !pp.entries || !pp.entries.length) return;
    var nextIdx = pp.index + delta;
    if (nextIdx < 0 || nextIdx >= pp.entries.length) return;
    pp.index = nextIdx;
    pp.loading = false;
    pp.reqSeq += 1;
    var seq = pp.reqSeq;
    renderPeerPreview();
    fetchPeerProfile(pp.entries[nextIdx], seq);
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
    if (state.peerPreview.open) renderPeerPreview();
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

  function makeAvatarThumbnailDataUrl(srcDataUrl) {
    return loadImageEl(srcDataUrl).then(function (img) {
      if (!img || !img.naturalWidth || !img.naturalHeight) return '';
      var iw = img.naturalWidth;
      var ih = img.naturalHeight;
      var sx = 0;
      var sy = 0;
      var sw = iw;
      var sh = ih;
      // Crop tight transparent bounding box on a fast downscaled probe canvas
      try {
        var pw = 160;
        var ph = Math.max(24, Math.round((ih / iw) * pw));
        var probe = document.createElement('canvas');
        probe.width = pw;
        probe.height = ph;
        var pctx = probe.getContext('2d');
        if (pctx) {
          pctx.drawImage(img, 0, 0, pw, ph);
          var rgba = pctx.getImageData(0, 0, pw, ph).data;
          var minX = pw;
          var minY = ph;
          var maxX = -1;
          var maxY = -1;
          for (var y = 0; y < ph; y++) {
            var rowOff = y * pw * 4;
            for (var x = 0; x < pw; x++) {
              if (rgba[rowOff + x * 4 + 3] > 18) {
                if (x < minX) minX = x;
                if (x > maxX) maxX = x;
                if (y < minY) minY = y;
                if (y > maxY) maxY = y;
              }
            }
          }
          if (maxX > minX + 4 && maxY > minY + 4) {
            var padX = Math.max(3, Math.round((maxX - minX) * 0.06));
            var padY = Math.max(3, Math.round((maxY - minY) * 0.06));
            minX = Math.max(0, minX - padX);
            minY = Math.max(0, minY - padY);
            maxX = Math.min(pw - 1, maxX + padX);
            maxY = Math.min(ph - 1, maxY + padY);
            sx = Math.floor((minX / pw) * iw);
            sy = Math.floor((minY / ph) * ih);
            sw = Math.max(16, Math.ceil(((maxX - minX + 1) / pw) * iw));
            sh = Math.max(16, Math.ceil(((maxY - minY + 1) / ph) * ih));
            if (sx + sw > iw) sw = iw - sx;
            if (sy + sh > ih) sh = ih - sy;
          }
        }
      } catch (e) {}

      var MAX_LEN = 11500;
      var attempts = [
        { maxW: 300, maxH: 240, q: 0.80 },
        { maxW: 300, maxH: 240, q: 0.68 },
        { maxW: 240, maxH: 192, q: 0.70 },
        { maxW: 220, maxH: 176, q: 0.56 },
        { maxW: 184, maxH: 148, q: 0.48 }
      ];
      for (var i = 0; i < attempts.length; i++) {
        var cfg = attempts[i];
        var ratio = Math.min(1, cfg.maxW / sw, cfg.maxH / sh);
        var dw = Math.max(32, Math.round(sw * ratio));
        var dh = Math.max(32, Math.round(sh * ratio));
        var c = document.createElement('canvas');
        c.width = dw;
        c.height = dh;
        var ctx = c.getContext('2d');
        if (!ctx) continue;
        ctx.clearRect(0, 0, dw, dh);
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = 'high';
        ctx.drawImage(img, sx, sy, sw, sh, 0, 0, dw, dh);
        var webpUrl = '';
        try { webpUrl = c.toDataURL('image/webp', cfg.q); } catch (e2) { webpUrl = ''; }
        if (webpUrl && webpUrl.indexOf('data:image/webp;base64,') === 0 && webpUrl.length <= MAX_LEN) {
          return webpUrl;
        }
      }

      // Fallback for WebViews without WebP encoder: compact JPEG on soft lavender tint
      var jSizes = [220, 176, 144];
      for (var j = 0; j < jSizes.length; j++) {
        var lim = jSizes[j];
        var jr = Math.min(1, lim / sw, lim / sh);
        var jw = Math.max(32, Math.round(sw * jr));
        var jh = Math.max(32, Math.round(sh * jr));
        var jc = document.createElement('canvas');
        jc.width = jw;
        jc.height = jh;
        var jctx = jc.getContext('2d');
        if (!jctx) continue;
        jctx.fillStyle = '#f4eefc';
        jctx.fillRect(0, 0, jw, jh);
        jctx.drawImage(img, sx, sy, sw, sh, 0, 0, jw, jh);
        var jpgUrl = '';
        try { jpgUrl = jc.toDataURL('image/jpeg', 0.72); } catch (e3) { jpgUrl = ''; }
        if (jpgUrl && jpgUrl.indexOf('data:image/jpeg;base64,') === 0 && jpgUrl.length <= MAX_LEN) {
          return jpgUrl;
        }
      }
      return '';
    });
  }

  function fingerprintAvatar(breed, thumbUrl) {
    if (!thumbUrl) return '';
    var len = thumbUrl.length;
    return String(breed || 'black') + ':' + len + ':' + thumbUrl.slice(24, 56) + ':' + thumbUrl.slice(Math.max(0, len - 32));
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
        if (res.breed && state.catMeta) state.catMeta.breed = String(res.breed);
        if (res.mode && state.catMeta) state.catMeta.renderMode = String(res.mode);
        renderAll();
        return makeAvatarThumbnailDataUrl(res.dataUrl).then(function (thumb) {
          if (!thumb) return;
          var nextKey = fingerprintAvatar(state.catMeta && state.catMeta.breed, thumb);
          state.avatarThumbDataUrl = thumb;
          state.avatarThumbKey = nextKey;
          if (state.globalEnabled && !state.demoMode && state.selectedDate === state.todayDate && nextKey !== state.lastUploadedAvatarKey) {
            syncGlobalLeaderboard({ force: true, includeAvatar: true, metric: state.lbTab === 'global_companion' ? 'companion' : 'keys' });
          }
        }).catch(function () {});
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
    var shouldAttachAvatar = !!(
      state.avatarThumbDataUrl &&
      (opts.includeAvatar || state.avatarThumbKey !== state.lastUploadedAvatarKey)
    );
    var uploadedKeyForReq = shouldAttachAvatar ? state.avatarThumbKey : '';

    var reqPromise;
    if (isToday && !opts.readOnly) {
      var submitPayload = {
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
        clock_out_at: day.clockOutAt || null,
        render_mode: (state.catMeta && state.catMeta.renderMode) ? String(state.catMeta.renderMode) : ''
      };
      if (shouldAttachAvatar) {
        submitPayload.avatar_data_url = state.avatarThumbDataUrl;
      }
      reqPromise = lbApi.dailySubmit(submitPayload);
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
        if (uploadedKeyForReq) {
          state.lastUploadedAvatarKey = uploadedKeyForReq;
        }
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
    closePeerPreview();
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
      closePeerPreview();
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
      closePeerPreview();
      $('leaderboard-drawer').classList.add('hidden');
    });

    $('btn-lb-refresh').addEventListener('click', function () {
      state.peerProfileCache = {};
      if (state.lbTab === 'personal') {
        loadHistory();
        return;
      }
      syncGlobalLeaderboard({
        force: true,
        includeAvatar: true,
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

    $('btn-peer-close').addEventListener('click', closePeerPreview);
    $('btn-peer-prev').addEventListener('click', function () { stepPeerPreview(-1); });
    $('btn-peer-next').addEventListener('click', function () { stepPeerPreview(1); });
    $('peer-preview-overlay').addEventListener('click', function (ev) {
      if (ev.target === $('peer-preview-overlay')) {
        closePeerPreview();
      }
    });
    window.addEventListener('keydown', function (ev) {
      if (!state.peerPreview.open) return;
      if (ev.key === 'Escape') {
        ev.stopPropagation();
        closePeerPreview();
      } else if (ev.key === 'ArrowLeft') {
        ev.preventDefault();
        stepPeerPreview(-1);
      } else if (ev.key === 'ArrowRight') {
        ev.preventDefault();
        stepPeerPreview(1);
      }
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
