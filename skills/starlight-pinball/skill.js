(function () {
  'use strict';

  var MAX_SCORE = Number.MAX_SAFE_INTEGER;
  var KEYS_PER_FOCUS_MARBLE = 150;
  var KEYS_PER_GOLD_CHARGE = 120;
  var KEYS_PER_COMPANION_LAUNCH = 12;
  var MOUSE_CLICK_WEIGHT = 4;
  var INITIAL_FOCUS_MARBLES = 5;
  var MAX_CHARGED_GOLD_MARBLES = 5;
  var MARBLES_PER_RUN = 5;
  var MAX_ACTIVE_RELICS = 3;
  var GRAVITY = 520;
  var MAX_SPEED = 780;
  var LAUNCH_SPEED = 590;
  var MARBLE_RADIUS = 6.2;
  var SUB_STEPS = 4;
  var FEVER_COMBO_THRESHOLD = 7;

  var RELICS = [
    { id: 'chain_bolt', icon: '⚡', color: '#38bdf8' },
    { id: 'head_split', icon: '🌈', color: '#f472b6' },
    { id: 'midas_touch', icon: '⭐', color: '#fbbf24' },
    { id: 'magnet_pull', icon: '🧲', color: '#a78bfa' },
    { id: 'hyper_bumper', icon: '🍄', color: '#fb7185' },
    { id: 'combo_surge', icon: '🔥', color: '#fb923c' },
    { id: 'portal_loop', icon: '🌀', color: '#2dd4bf' },
    { id: 'prism_echo', icon: '💎', color: '#60a5fa' },
  ];

  var BOARDS = [
    { id: 'archway', icon: '🏛️' },
    { id: 'constellation', icon: '✨' },
    { id: 'cascade', icon: '🌊' },
    { id: 'crown_vault', icon: '👑' },
  ];

  var THEMES = [
    { id: 'skin_sync', icon: '🎨', primary: '#6ee7b7', secondary: '#93c5fd', glow: '#38bdf8' },
    { id: 'starlight', icon: '✨', primary: '#7dd3fc', secondary: '#c4b5fd', glow: '#38bdf8' },
    { id: 'sakura', icon: '🌸', primary: '#f9a8d4', secondary: '#fde68a', glow: '#f472b6', unlockScore: 1500 },
    { id: 'cyber', icon: '⚡', primary: '#22d3ee', secondary: '#e879f9', glow: '#06b6d4', unlockScore: 5000 },
    { id: 'koi', icon: '🎏', primary: '#fb923c', secondary: '#fde047', glow: '#f59e0b', unlockScore: 12000 },
    { id: 'prism', icon: '💎', primary: '#c084fc', secondary: '#5eead4', glow: '#a855f7', unlockCombo: 12 },
  ];

  var I18N = {
    'zh-CN': {
      title: '星轨弹珠台 2.0',
      subOffline: '100% 离线 · 键鼠活跃联动',
      companion: '✨ 伴随',
      manual: '🎯 手动',
      casual: '🌿 休闲',
      focus: '⌨️ 专注',
      launch: '🎯 发射',
      launchCompanion: '✨ 起珠',
      leftPaw: '🐾 左爪',
      rightPaw: '右爪 🐾',
      tailWhip: '⚡ 尾击',
      high: '最高',
      total: '累计',
      combo: '连击',
      bestBall: '单球',
      relics: '遗物',
      today: '今日键鼠',
      hint: '鼠标瞄准点击 / Space 发射 · Z/X 左右爪 · Enter 尾击',
      draftTitle: '✨ 选择一件星轨遗物',
      draftSub: '最多装备 3 件，重复选取可升级至 Lv.3',
      roundOver: '🌟 本轮星轨结算',
      newRecord: '🎉 刷新个人最高分纪录！',
      runScore: '本局得分',
      runCombo: '最高连击',
      runBall: '最佳单球',
      runClears: '清盘次数',
      playAgain: '再来一局',
      switchCasual: '切换休闲继续',
      outOfMarbles: '专注弹珠已耗尽，继续打字/点击即可充能！',
      savedPng: '📷 战绩卡已保存',
      copiedPng: '📋 战绩卡已复制',
      exportFail: '导出失败，请重试',
      cardSub: 'KuroCat 星轨弹珠台 2.0 战绩卡',
      cardKeys: '今日键鼠',
      cardOrbit: '星环进化',
      boards: { archway: '拱廊', constellation: '双子', cascade: '潮汐', crown_vault: '金库' },
      themes: {
        skin_sync: '皮肤同色',
        starlight: '星辉',
        sakura: '樱花 (1500分)',
        cyber: '赛博 (5000分)',
        koi: '锦鲤 (1.2万分)',
        prism: '棱镜 (12连击)',
      },
      relicNames: {
        chain_bolt: '闪电连锁',
        head_split: '虹光分裂',
        midas_touch: '点金星辉',
        magnet_pull: '黄金磁力',
        hyper_bumper: '超级星环',
        combo_surge: '连击过载',
        portal_loop: '星门循环',
        prism_echo: '棱镜回响',
      },
      relicDescs: {
        chain_bolt: '每 3 次撞击电弧连锁引爆邻近星钉',
        head_split: '撞击头顶星环时分裂出额外彩虹弹珠',
        midas_touch: '立即将场上普通星钉点化为高分金钉',
        magnet_pull: '下落弹珠自动微调磁吸靠近金色目标',
        hyper_bumper: '扩大头顶星环并提升反弹暴击倍率',
        combo_surge: '降低连击倍率门槛并延长狂热时间',
        portal_loop: '每颗弹珠掉出底边时按等级经星门回顶 1–3 次并获加分',
        prism_echo: '命中星钉后 0.25s 触发额外棱镜回响分',
      },
      fx: {
        fever: '🔥 狂热 ×2!',
        headBonk: '⚡ 星环暴击',
        split: '🌈 虹光分裂!',
        freeBall: '✨ 免费 +1 珠!',
        corner: '💫 边角 +25%',
        portal: '🌀 星门回顶!',
        clear: '🌟 极光清盘!',
        link: '✨ 双子连锁!',
        gate: '👑 ×2 能量门!',
        midas: '⭐ 点金!',
        tail: '🐾 尾击 ×2!',
        save: '⚡ 肉垫救球!',
        chest: '🎁 水晶宝箱!',
        orbitUp: '🪐 星环进化 Lv.{tier}!',
      },
    },
    'zh-TW': {
      title: '星軌彈珠台 2.0',
      subOffline: '100% 離線 · 鍵鼠活躍連動',
      companion: '✨ 伴隨',
      manual: '🎯 手動',
      casual: '🌿 休閒',
      focus: '⌨️ 專注',
      launch: '🎯 發射',
      launchCompanion: '✨ 起珠',
      leftPaw: '🐾 左爪',
      rightPaw: '右爪 🐾',
      tailWhip: '⚡ 尾擊',
      high: '最高',
      total: '累計',
      combo: '連擊',
      bestBall: '單球',
      relics: '遺物',
      today: '今日鍵鼠',
      hint: '滑鼠瞄準點擊 / Space 發射 · Z/X 左右爪 · Enter 尾擊',
      draftTitle: '✨ 選擇一件星軌遺物',
      draftSub: '最多裝備 3 件，重複選取可升級至 Lv.3',
      roundOver: '🌟 本輪星軌結算',
      newRecord: '🎉 刷新最高分紀錄！',
      runScore: '本局得分',
      runCombo: '最高連擊',
      runBall: '最佳單球',
      runClears: '清盤次數',
      playAgain: '再來一局',
      switchCasual: '切換休閒繼續',
      outOfMarbles: '專注彈珠已耗盡，繼續打字/點擊即可充能！',
      savedPng: '📷 戰績卡已儲存',
      copiedPng: '📋 戰績卡已複製',
      exportFail: '匯出失敗，請重試',
      cardSub: 'KuroCat 星軌彈珠台 2.0 戰績卡',
      cardKeys: '今日鍵鼠',
      cardOrbit: '星環進化',
      boards: { archway: '拱廊', constellation: '雙子', cascade: '潮汐', crown_vault: '金庫' },
      themes: {
        skin_sync: '外觀同色',
        starlight: '星輝',
        sakura: '櫻花 (1500分)',
        cyber: '賽博 (5000分)',
        koi: '錦鯉 (1.2萬分)',
        prism: '稜鏡 (12連擊)',
      },
      relicNames: {
        chain_bolt: '閃電連鎖',
        head_split: '虹光分裂',
        midas_touch: '點金星輝',
        magnet_pull: '黃金磁力',
        hyper_bumper: '超級星環',
        combo_surge: '連擊過載',
        portal_loop: '星門循環',
        prism_echo: '稜鏡迴響',
      },
      relicDescs: {
        chain_bolt: '每 3 次撞擊電弧連鎖引爆鄰近星釘',
        head_split: '撞擊頭頂星環時分裂出額外彩虹彈珠',
        midas_touch: '立即將場上普通星釘點化為高分金釘',
        magnet_pull: '下落彈珠自動微調磁吸靠近金色目標',
        hyper_bumper: '擴大頭頂星環並提升反彈暴擊倍率',
        combo_surge: '降低連擊倍率門檻並延長狂熱時間',
        portal_loop: '每顆彈珠掉出底邊時按等級經星門回頂 1–3 次並獲加分',
        prism_echo: '命中星釘後 0.25s 觸發額外稜鏡迴響分',
      },
      fx: {
        fever: '🔥 狂熱 ×2!',
        headBonk: '⚡ 星環暴擊',
        split: '🌈 虹光分裂!',
        freeBall: '✨ 免費 +1 珠!',
        corner: '💫 邊角 +25%',
        portal: '🌀 星門回頂!',
        clear: '🌟 極光清盤!',
        link: '✨ 雙子連鎖!',
        gate: '👑 ×2 能量門!',
        midas: '⭐ 點金!',
        tail: '🐾 尾擊 ×2!',
        save: '⚡ 肉墊救球!',
        chest: '🎁 水晶寶箱!',
        orbitUp: '🪐 星環進化 Lv.{tier}!',
      },
    },
    'en-US': {
      title: 'Starlight Pinball 2.0',
      subOffline: '100% Offline · Live Activity Charge',
      companion: '✨ Auto',
      manual: '🎯 Aim',
      casual: '🌿 Casual',
      focus: '⌨️ Focus',
      launch: '🎯 Launch',
      launchCompanion: '✨ Drop',
      leftPaw: '🐾 L-Paw',
      rightPaw: 'R-Paw 🐾',
      tailWhip: '⚡ Tail',
      high: 'Best',
      total: 'Total',
      combo: 'Combo',
      bestBall: '1-Ball',
      relics: 'Relics',
      today: 'Today',
      hint: 'Aim & Click / Space Launch · Z/X Flippers · Enter Tail Whip',
      draftTitle: '✨ Pick a Starlight Relic',
      draftSub: 'Equip up to 3 relics; repeat picks upgrade to Lv.3',
      roundOver: '🌟 Round Summary',
      newRecord: '🎉 New High Score!',
      runScore: 'Run Score',
      runCombo: 'Best Combo',
      runBall: 'Best Ball',
      runClears: 'Clears',
      playAgain: 'Play Again',
      switchCasual: 'Switch to Casual',
      outOfMarbles: 'Out of Focus marbles — keep typing or clicking to recharge!',
      savedPng: '📷 Trophy Card Saved',
      copiedPng: '📋 Trophy Card Copied',
      exportFail: 'Export failed, try again',
      cardSub: 'KuroCat Starlight Pinball 2.0 Trophy Card',
      cardKeys: 'Keys / Clicks',
      cardOrbit: 'Star Orbit',
      boards: { archway: 'Arch', constellation: 'Twin', cascade: 'Wave', crown_vault: 'Vault' },
      themes: {
        skin_sync: 'Skin Sync',
        starlight: 'Starlight',
        sakura: 'Sakura (1.5K)',
        cyber: 'Cyber (5K)',
        koi: 'Koi (12K)',
        prism: 'Prism (12x Combo)',
      },
      relicNames: {
        chain_bolt: 'Chain Bolt',
        head_split: 'Prism Split',
        midas_touch: 'Midas Touch',
        magnet_pull: 'Gold Magnet',
        hyper_bumper: 'Hyper Halo',
        combo_surge: 'Combo Surge',
        portal_loop: 'Warp Loop',
        prism_echo: 'Prism Echo',
      },
      relicDescs: {
        chain_bolt: 'Every 3rd hit zaps nearby pegs with lightning',
        head_split: 'Head-bonks split your starball into rainbow twins',
        midas_touch: 'Instantly transmutes live pegs into Gold targets',
        magnet_pull: 'Curves falling marbles gently toward Gold pegs',
        hyper_bumper: 'Expands the Head Halo and boosts crit points',
        combo_surge: 'Faster combo scaling and longer Fever x2',
        portal_loop: 'Warps each marble back to the top 1–3× by level with bonus score',
        prism_echo: 'Hits echo 0.25s later for bonus combo points',
      },
      fx: {
        fever: '🔥 FEVER ×2!',
        headBonk: '⚡ CRIT',
        split: '🌈 SPLIT!',
        freeBall: '✨ +1 BALL!',
        corner: '💫 +25%',
        portal: '🌀 WARP!',
        clear: '🌟 AURORA CLEAR!',
        link: '✨ LINK!',
        gate: '👑 ×2 GATE!',
        midas: '⭐ MIDAS!',
        tail: '🐾 TAIL ×2!',
        save: '⚡ SAVE!',
        chest: '🎁 CHEST!',
        orbitUp: '🪐 ORBIT LV.{tier}!',
      },
    },
    'ja-JP': {
      title: 'スターライト・ピンボール 2.0',
      subOffline: '完全オフライン · 入力連動チャージ',
      companion: '✨ 伴走',
      manual: '🎯 手動',
      casual: '🌿 気楽',
      focus: '⌨️ 集中',
      launch: '🎯 発射',
      launchCompanion: '✨ 投下',
      leftPaw: '🐾 左爪',
      rightPaw: '右爪 🐾',
      tailWhip: '⚡ 尻尾',
      high: '最高',
      total: '累計',
      combo: '最大連',
      bestBall: '単球',
      relics: '遺物',
      today: '今日',
      hint: '狙ってクリック / Space 発射 · Z/X フリッパー · Enter 尻尾',
      draftTitle: '✨ レリックを1つ選択',
      draftSub: '最大3種装備、重複取得でLv.3まで強化',
      roundOver: '🌟 ラウンド結果',
      newRecord: '🎉 ハイスコア更新！',
      runScore: '今回スコア',
      runCombo: '最大コンボ',
      runBall: 'ベスト単球',
      runClears: 'クリア数',
      playAgain: 'もう一度',
      switchCasual: '気楽モードへ',
      outOfMarbles: '集中玉が0です。入力やクリックで再チャージ！',
      savedPng: '📷 戦績カードを保存',
      copiedPng: '📋 戦績カードをコピー',
      exportFail: '書き出しに失敗しました',
      cardSub: 'KuroCat スターライト・ピンボール 2.0 戦績カード',
      cardKeys: '今日の入力',
      cardOrbit: 'オービット',
      boards: { archway: 'アーチ', constellation: '双子座', cascade: '波動', crown_vault: '王冠庫' },
      themes: {
        skin_sync: 'スキン同期',
        starlight: '星輝',
        sakura: '桜 (1500)',
        cyber: 'サイバー (5000)',
        koi: '錦鯉 (1.2万)',
        prism: 'プリズム (12連)',
      },
      relicNames: {
        chain_bolt: 'チェイン電撃',
        head_split: '虹色分裂',
        midas_touch: 'ミダス変成',
        magnet_pull: '黄金磁力',
        hyper_bumper: '極大ヘイロー',
        combo_surge: 'コンボ加速',
        portal_loop: 'ワープ門',
        prism_echo: 'プリズム残響',
      },
      relicDescs: {
        chain_bolt: '3ヒット毎に周囲ペグへ電撃連鎖',
        head_split: '頭上ヒットで虹色ボールに分裂',
        midas_touch: '通常ペグを即座に金ペグへ変換',
        magnet_pull: '落下球を金ペグ方向へ軽く誘導',
        hyper_bumper: '頭上バンパー拡大＆クリ倍率上昇',
        combo_surge: '倍率上昇を早めフィーバー延長',
        portal_loop: 'Lvに応じ各球1〜3回下端から上部へワープ＋加点',
        prism_echo: 'ヒット0.25秒後に追加残響スコア',
      },
      fx: {
        fever: '🔥 フィーバー ×2!',
        headBonk: '⚡ クリティカル',
        split: '🌈 分裂!',
        freeBall: '✨ +1 ボール!',
        corner: '💫 +25%',
        portal: '🌀 ワープ!',
        clear: '🌟 全消し!',
        link: '✨ 双子連鎖!',
        gate: '👑 ×2 ゲート!',
        midas: '⭐ ミダス!',
        tail: '🐾 尻尾 ×2!',
        save: '⚡ セーブ!',
        chest: '🎁 宝箱!',
        orbitUp: '🪐 オービット Lv.{tier}!',
      },
    },
    'ko-KR': {
      title: '스타라이트 핀볼 2.0',
      subOffline: '100% 오프라인 · 타이핑 충전',
      companion: '✨ 자동',
      manual: '🎯 수동',
      casual: '🌿 캐주얼',
      focus: '⌨️ 집중',
      launch: '🎯 발사',
      launchCompanion: '✨ 투하',
      leftPaw: '🐾 왼발',
      rightPaw: '오른발 🐾',
      tailWhip: '⚡ 꼬리',
      high: '최고',
      total: '누적',
      combo: '콤보',
      bestBall: '단일구',
      relics: '유물',
      today: '오늘',
      hint: '클릭/Space 발사 · Z/X 플리퍼 · Enter 꼬리 강타',
      draftTitle: '✨ 별빛 유물 선택',
      draftSub: '최대 3개 장착, 중복 시 Lv.3 강화',
      roundOver: '🌟 라운드 결산',
      newRecord: '🎉 최고 기록 갱신!',
      runScore: '이번 점수',
      runCombo: '최대 콤보',
      runBall: '최고 단일구',
      runClears: '클리어',
      playAgain: '다시 플레이',
      switchCasual: '캐주얼로 전환',
      outOfMarbles: '집중 구슬이 부족합니다. 타이핑/클릭으로 충전하세요!',
      savedPng: '📷 전적 카드 저장됨',
      copiedPng: '📋 전적 카드 복사됨',
      exportFail: '내보내기 실패',
      cardSub: 'KuroCat 스타라이트 핀볼 2.0 전적 카드',
      cardKeys: '오늘 입력',
      cardOrbit: '오빗 진화',
      boards: { archway: '아치', constellation: '쌍둥이', cascade: '파동', crown_vault: '왕관고' },
      themes: {
        skin_sync: '스킨 맞춤',
        starlight: '별빛',
        sakura: '벚꽃 (1500)',
        cyber: '사이버 (5000)',
        koi: '비단잉어 (1.2만)',
        prism: '프리즘 (12콤보)',
      },
      relicNames: {
        chain_bolt: '연쇄 번개',
        head_split: '무지개 분열',
        midas_touch: '미다스 손길',
        magnet_pull: '황금 자석',
        hyper_bumper: '하이퍼 헤일로',
        combo_surge: '콤보 과부하',
        portal_loop: '워프 루프',
        prism_echo: '프리즘 메아리',
      },
      relicDescs: {
        chain_bolt: '3회 적중마다 주변 페그 연쇄 방전',
        head_split: '머리 범퍼 적중 시 구슬 분열',
        midas_touch: '필드 일반 페그를 즉시 황금 페그로 변환',
        magnet_pull: '낙하 구슬을 황금 페그 쪽으로 유도',
        hyper_bumper: '헤드 범퍼 크기와 치명타 보너스 증가',
        combo_surge: '콤보 배율 가속 및 피버 시간 연장',
        portal_loop: '레벨에 따라 각 구슬 1~3회 상단 워프 및 보너스 점수',
        prism_echo: '적중 0.25초 후 추가 메아리 점수 발생',
      },
      fx: {
        fever: '🔥 피버 ×2!',
        headBonk: '⚡ 크리티컬',
        split: '🌈 분열!',
        freeBall: '✨ +1 구슬!',
        corner: '💫 +25%',
        portal: '🌀 워프!',
        clear: '🌟 올클리어!',
        link: '✨ 쌍둥이 링크!',
        gate: '👑 ×2 게이트!',
        midas: '⭐ 미다스!',
        tail: '🐾 꼬리 ×2!',
        save: '⚡ 세이브!',
        chest: '🎁 보물상자!',
        orbitUp: '🪐 오빗 Lv.{tier}!',
      },
    },
    'es-ES': {
      title: 'Pinball Estelar 2.0',
      subOffline: '100% Sin conexión · Carga activa',
      companion: '✨ Auto',
      manual: '🎯 Manual',
      casual: '🌿 Casual',
      focus: '⌨️ Enfoque',
      launch: '🎯 Lanzar',
      launchCompanion: '✨ Soltar',
      leftPaw: '🐾 Izq',
      rightPaw: 'Der 🐾',
      tailWhip: '⚡ Cola',
      high: 'Récord',
      total: 'Total',
      combo: 'Combo',
      bestBall: '1 Bola',
      relics: 'Reliquias',
      today: 'Hoy',
      hint: 'Clic/Space lanzar · Z/X aletas · Enter golpe cola',
      draftTitle: '✨ Elige una Reliquia',
      draftSub: 'Equipa hasta 3; repetir sube hasta Nv.3',
      roundOver: '🌟 Resumen de Ronda',
      newRecord: '🎉 ¡Nuevo Récord!',
      runScore: 'Puntos',
      runCombo: 'Mejor Combo',
      runBall: 'Mejor Bola',
      runClears: 'Despejes',
      playAgain: 'Jugar de nuevo',
      switchCasual: 'Cambiar a Casual',
      outOfMarbles: 'Sin canicas de Enfoque: ¡escribe o haz clic para recargar!',
      savedPng: '📷 Tarjeta guardada',
      copiedPng: '📋 Tarjeta copiada',
      exportFail: 'Error al exportar',
      cardSub: 'Tarjeta Trofeo · Pinball Estelar 2.0',
      cardKeys: 'Teclas / Clics',
      cardOrbit: 'Órbita',
      boards: { archway: 'Arco', constellation: 'Gemelo', cascade: 'Olas', crown_vault: 'Bóveda' },
      themes: {
        skin_sync: 'Piel Sync',
        starlight: 'Estelar',
        sakura: 'Sakura (1.5K)',
        cyber: 'Ciber (5K)',
        koi: 'Koi (12K)',
        prism: 'Prisma (12x)',
      },
      relicNames: {
        chain_bolt: 'Rayo Cadena',
        head_split: 'División Arcoíris',
        midas_touch: 'Toque Midas',
        magnet_pull: 'Imán Dorado',
        hyper_bumper: 'Híper Halo',
        combo_surge: 'Impulso Combo',
        portal_loop: 'Bucle Portal',
        prism_echo: 'Eco Prisma',
      },
      relicDescs: {
        chain_bolt: 'Cada 3 golpes descarga rayos cercanos',
        head_split: 'El halo divide la bola en gemelas',
        midas_touch: 'Convierte clavijas activas en doradas',
        magnet_pull: 'Atrae suavemente bolas hacia oro',
        hyper_bumper: 'Amplía el halo y potencia críticos',
        combo_surge: 'Escala combos más rápido y extiende Fiebre',
        portal_loop: 'Teletransporta cada bola 1–3 veces según nivel con bono',
        prism_echo: 'Eco de puntos extra 0.25 s tras golpear',
      },
      fx: {
        fever: '🔥 FIEBRE ×2!',
        headBonk: '⚡ CRÍT',
        split: '🌈 ¡DIVISIÓN!',
        freeBall: '✨ +1 BOLA!',
        corner: '💫 +25%',
        portal: '🌀 PORTAL!',
        clear: '🌟 ¡DESPEJE!',
        link: '✨ ¡ENLACE!',
        gate: '👑 PUERTA ×2!',
        midas: '⭐ ¡MIDAS!',
        tail: '🐾 COLA ×2!',
        save: '⚡ ¡SALVADA!',
        chest: '🎁 ¡COFRE!',
        orbitUp: '🪐 ÓRBITA NV.{tier}!',
      },
    },
    'pt-BR': {
      title: 'Pinball Estelar 2.0',
      subOffline: '100% Offline · Carga ao vivo',
      companion: '✨ Auto',
      manual: '🎯 Manual',
      casual: '🌿 Casual',
      focus: '⌨️ Foco',
      launch: '🎯 Lançar',
      launchCompanion: '✨ Soltar',
      leftPaw: '🐾 Esq',
      rightPaw: 'Dir 🐾',
      tailWhip: '⚡ Cauda',
      high: 'Recorde',
      total: 'Total',
      combo: 'Combo',
      bestBall: '1 Bola',
      relics: 'Relíquias',
      today: 'Hoje',
      hint: 'Clique/Space lançar · Z/X pás · Enter golpe cauda',
      draftTitle: '✨ Escolha uma Relíquia',
      draftSub: 'Equipe até 3; repetir evolui até Nv.3',
      roundOver: '🌟 Resumo da Rodada',
      newRecord: '🎉 Novo Recorde!',
      runScore: 'Pontuação',
      runCombo: 'Melhor Combo',
      runBall: 'Melhor Bola',
      runClears: 'Limpezas',
      playAgain: 'Jogar de novo',
      switchCasual: 'Mudar para Casual',
      outOfMarbles: 'Sem bolinhas de Foco — digite ou clique para recarregar!',
      savedPng: '📷 Cartão salvo',
      copiedPng: '📋 Cartão copiado',
      exportFail: 'Falha ao exportar',
      cardSub: 'Cartão Troféu · Pinball Estelar 2.0',
      cardKeys: 'Teclas / Cliques',
      cardOrbit: 'Órbita',
      boards: { archway: 'Arco', constellation: 'Gêmeo', cascade: 'Onda', crown_vault: 'Cofre' },
      themes: {
        skin_sync: 'Cor do Pet',
        starlight: 'Estelar',
        sakura: 'Sakura (1.5K)',
        cyber: 'Cyber (5K)',
        koi: 'Koi (12K)',
        prism: 'Prisma (12x)',
      },
      relicNames: {
        chain_bolt: 'Raio em Cadeia',
        head_split: 'Divisão Prisma',
        midas_touch: 'Toque de Midas',
        magnet_pull: 'Ímã Dourado',
        hyper_bumper: 'Hiper Halo',
        combo_surge: 'Surto Combo',
        portal_loop: 'Portal Loop',
        prism_echo: 'Eco Prisma',
      },
      relicDescs: {
        chain_bolt: 'A cada 3 acertos solta raios em pinos próximos',
        head_split: 'Bater no halo divide a bola em gêmeas',
        midas_touch: 'Transforma pinos normais em ouro na hora',
        magnet_pull: 'Puxa bolas caindo para pinos dourados',
        hyper_bumper: 'Expande o halo e aumenta bônus crítico',
        combo_surge: 'Sobe multiplicador rápido e prolonga Febre',
        portal_loop: 'Teleporta cada bola 1–3× por nível com pontos bônus',
        prism_echo: 'Ecoa pontos bônus 0,25 s após acertar',
      },
      fx: {
        fever: '🔥 FEBRE ×2!',
        headBonk: '⚡ CRÍT',
        split: '🌈 DIVIDIU!',
        freeBall: '✨ +1 BOLA!',
        corner: '💫 +25%',
        portal: '🌀 PORTAL!',
        clear: '🌟 LIMPO!',
        link: '✨ LINK!',
        gate: '👑 PORTÃO ×2!',
        midas: '⭐ MIDAS!',
        tail: '🐾 CAUDA ×2!',
        save: '⚡ SALVOU!',
        chest: '🎁 BAÚ!',
        orbitUp: '🪐 ÓRBITA NV.{tier}!',
      },
    },
    'ru-RU': {
      title: 'Звёздный Пинбол 2.0',
      subOffline: '100% Офлайн · Заряд от ввода',
      companion: '✨ Авто',
      manual: '🎯 Ручн.',
      casual: '🌿 Отдых',
      focus: '⌨️ Фокус',
      launch: '🎯 Запуск',
      launchCompanion: '✨ Шар',
      leftPaw: '🐾 Лев',
      rightPaw: 'Прав 🐾',
      tailWhip: '⚡ Хвост',
      high: 'Рекорд',
      total: 'Всего',
      combo: 'Комбо',
      bestBall: '1 Шар',
      relics: 'Реликв.',
      today: 'Сегодня',
      hint: 'Клик/Space запуск · Z/X лапки · Enter удар хвостом',
      draftTitle: '✨ Выберите реликвию',
      draftSub: 'До 3 реликвий, повторы улучшают до ур. 3',
      roundOver: '🌟 Итоги раунда',
      newRecord: '🎉 Новый рекорд!',
      runScore: 'Очки раунда',
      runCombo: 'Макс. комбо',
      runBall: 'Лучший шар',
      runClears: 'Зачистки',
      playAgain: 'Ещё раз',
      switchCasual: 'В режим Отдых',
      outOfMarbles: 'Шары Фокуса закончились — печатайте или кликайте для заряда!',
      savedPng: '📷 Карточка сохранена',
      copiedPng: '📋 Карточка скопирована',
      exportFail: 'Ошибка экспорта',
      cardSub: 'Карточка рекордов · Звёздный Пинбол 2.0',
      cardKeys: 'Клавиши / Клики',
      cardOrbit: 'Орбита',
      boards: { archway: 'Арка', constellation: 'Звёзды', cascade: 'Волна', crown_vault: 'Свод' },
      themes: {
        skin_sync: 'Цвет питомца',
        starlight: 'Звёзды',
        sakura: 'Сакура (1.5K)',
        cyber: 'Кибер (5K)',
        koi: 'Кои (12K)',
        prism: 'Призма (12x)',
      },
      relicNames: {
        chain_bolt: 'Цепная молния',
        head_split: 'Радужный сплит',
        midas_touch: 'Дар Мидаса',
        magnet_pull: 'Магнит золота',
        hyper_bumper: 'Гипер-ореол',
        combo_surge: 'Импульс комбо',
        portal_loop: 'Портал-петля',
        prism_echo: 'Эхо призмы',
      },
      relicDescs: {
        chain_bolt: 'Каждое 3-е касание бьёт молнией по соседним',
        head_split: 'Отскок от ореола расщепляет шар',
        midas_touch: 'Сразу превращает обычные штырьки в золотые',
        magnet_pull: 'Мягко тянет падающие шары к золоту',
        hyper_bumper: 'Увеличивает ореол и бонус крита',
        combo_surge: 'Быстрее растит множитель и продлевает Лихорадку',
        portal_loop: '1–3 раза по ур. возвращает шар наверх с бонусом',
        prism_echo: 'Через 0.25 с даёт бонусный эхо-удар',
      },
      fx: {
        fever: '🔥 ЖАР ×2!',
        headBonk: '⚡ КРИТ',
        split: '🌈 СПЛИТ!',
        freeBall: '✨ +1 ШАР!',
        corner: '💫 +25%',
        portal: '🌀 ПОРТАЛ!',
        clear: '🌟 ЗАЧИСТКА!',
        link: '✨ СВЯЗЬ!',
        gate: '👑 ВРАТА ×2!',
        midas: '⭐ МИДАС!',
        tail: '🐾 ХВОСТ ×2!',
        save: '⚡ СЕЙВ!',
        chest: '🎁 СУНДУК!',
        orbitUp: '🪐 ОРБИТА УР.{tier}!',
      },
    },
    'de-DE': {
      title: 'Sternenlicht-Flipper 2.0',
      subOffline: '100% Offline · Aktivitäts-Ladung',
      companion: '✨ Auto',
      manual: '🎯 Ziel',
      casual: '🌿 Locker',
      focus: '⌨️ Fokus',
      launch: '🎯 Start',
      launchCompanion: '✨ Wurf',
      leftPaw: '🐾 Links',
      rightPaw: 'Rechts 🐾',
      tailWhip: '⚡ Schweif',
      high: 'Best',
      total: 'Gesamt',
      combo: 'Kombo',
      bestBall: '1-Ball',
      relics: 'Relikte',
      today: 'Heute',
      hint: 'Klick/Space Start · Z/X Flipper · Enter Schweifschlag',
      draftTitle: '✨ Wähle ein Relikt',
      draftSub: 'Bis zu 3 Relikte, Dopplungen bis Lv.3',
      roundOver: '🌟 Rundenbilanz',
      newRecord: '🎉 Neuer Rekord!',
      runScore: 'Rundenpunkte',
      runCombo: 'Max. Kombo',
      runBall: 'Bester Ball',
      runClears: 'Clears',
      playAgain: 'Nochmal',
      switchCasual: 'Zu Locker wechseln',
      outOfMarbles: 'Keine Fokus-Kugeln — tippe oder klicke zum Aufladen!',
      savedPng: '📷 Karte gespeichert',
      copiedPng: '📋 Karte kopiert',
      exportFail: 'Export fehlgeschlagen',
      cardSub: 'Trophäenkarte · Sternenlicht-Flipper 2.0',
      cardKeys: 'Tasten / Klicks',
      cardOrbit: 'Orbit',
      boards: { archway: 'Bogen', constellation: 'Zwilling', cascade: 'Welle', crown_vault: 'Tresor' },
      themes: {
        skin_sync: 'Skin-Sync',
        starlight: 'Sternlicht',
        sakura: 'Sakura (1.5K)',
        cyber: 'Cyber (5K)',
        koi: 'Koi (12K)',
        prism: 'Prisma (12x)',
      },
      relicNames: {
        chain_bolt: 'Kettenblitz',
        head_split: 'Prismen-Split',
        midas_touch: 'Midas-Glanz',
        magnet_pull: 'Goldmagnet',
        hyper_bumper: 'Hyper-Halo',
        combo_surge: 'Kombo-Schub',
        portal_loop: 'Portal-Loop',
        prism_echo: 'Prismen-Echo',
      },
      relicDescs: {
        chain_bolt: 'Jeder 3. Treffer blitzt Nachbar-Pins an',
        head_split: 'Kopf-Halo spaltet Kugeln in Zwillinge',
        midas_touch: 'Verwandelt normale Pins sofort in Gold',
        magnet_pull: 'Zieht fallende Kugeln sanft zu Gold-Pins',
        hyper_bumper: 'Vergrößert Halo & erhöht Krit-Punkte',
        combo_surge: 'Schnellere Multiplikatoren & längeres Fieber',
        portal_loop: 'Teleportiert jede Kugel je Stufe 1–3× nach oben + Bonus',
        prism_echo: 'Nach 0,25 s zusätzlicher Echo-Bonustreffer',
      },
      fx: {
        fever: '🔥 FIEBER ×2!',
        headBonk: '⚡ KRIT',
        split: '🌈 SPLIT!',
        freeBall: '✨ +1 BALL!',
        corner: '💫 +25%',
        portal: '🌀 PORTAL!',
        clear: '🌟 CLEAR!',
        link: '✨ LINK!',
        gate: '👑 TOR ×2!',
        midas: '⭐ MIDAS!',
        tail: '🐾 SCHWEIF ×2!',
        save: '⚡ SAVE!',
        chest: '🎁 TRUHE!',
        orbitUp: '🪐 ORBIT LV.{tier}!',
      },
    },
  };

  var REDUCED_MOTION =
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function clampScore(raw) {
    var n = Number(raw);
    if (!Number.isFinite(n)) return n === Infinity ? MAX_SCORE : 0;
    if (n <= 0) return 0;
    return Math.min(MAX_SCORE, Math.floor(n));
  }

  function addScore(a, b) {
    var base = clampScore(a);
    var inc = clampScore(b);
    if (inc >= MAX_SCORE - base) return MAX_SCORE;
    return base + inc;
  }

  function nonNegInt(raw, fallback, max) {
    var n = Number(raw);
    if (!Number.isFinite(n) || n < 0) return fallback;
    return Math.min(max || 999999999, Math.floor(n));
  }

  function resolveScoreTiers(locale) {
    var norm = String(locale || '').trim().replace(/_/g, '-').toLowerCase();
    if (norm.indexOf('zh') === 0) {
      var trad = norm.indexOf('tw') >= 0 || norm.indexOf('hk') >= 0 || norm.indexOf('hant') >= 0;
      return trad
        ? [{ t: 1e4, u: '萬' }, { t: 1e8, u: '億' }, { t: 1e12, u: '兆' }]
        : [{ t: 1e4, u: '万' }, { t: 1e8, u: '亿' }, { t: 1e12, u: '兆' }];
    }
    if (norm.indexOf('ja') === 0) return [{ t: 1e4, u: '万' }, { t: 1e8, u: '億' }, { t: 1e12, u: '兆' }];
    if (norm.indexOf('ko') === 0) return [{ t: 1e4, u: '만' }, { t: 1e8, u: '억' }, { t: 1e12, u: '조' }];
    return [
      { t: 1e3, u: 'K' },
      { t: 1e6, u: 'M' },
      { t: 1e9, u: 'B' },
      { t: 1e12, u: 'T' },
      { t: 1e15, u: 'Qa' },
    ];
  }

  function formatScore(raw, locale) {
    var n = clampScore(raw);
    if (n < 10000) return String(n);
    var tiers = resolveScoreTiers(locale);
    var idx = 0;
    for (var i = tiers.length - 1; i >= 0; i--) {
      if (n >= tiers[i].t) {
        idx = i;
        break;
      }
    }
    function fmt(ti) {
      var scaled = n / tiers[ti].t;
      var dec = scaled >= 100 ? 0 : scaled >= 10 ? 1 : 2;
      var fac = dec === 0 ? 1 : dec === 1 ? 10 : 100;
      var r = Math.round(scaled * fac) / fac;
      if (ti + 1 < tiers.length && r * tiers[ti].t >= tiers[ti + 1].t) {
        return { promoted: true, text: '' };
      }
      var s = r.toFixed(dec).replace(/\.0+$|(\.\d*[1-9])0+$/, '$1');
      return { promoted: false, text: s + tiers[ti].u };
    }
    var out = fmt(idx);
    if (out.promoted && idx + 1 < tiers.length) out = fmt(idx + 1);
    return out.text;
  }

  function resolveLocaleKey(raw) {
    var s = String(raw || '').trim().replace(/_/g, '-');
    if (I18N[s]) return s;
    var low = s.toLowerCase();
    if (low.indexOf('zh-tw') === 0 || low.indexOf('zh-hk') === 0 || low.indexOf('zh-hant') >= 0) return 'zh-TW';
    if (low.indexOf('zh') === 0) return 'zh-CN';
    if (low.indexOf('ja') === 0) return 'ja-JP';
    if (low.indexOf('ko') === 0) return 'ko-KR';
    if (low.indexOf('es') === 0) return 'es-ES';
    if (low.indexOf('pt') === 0) return 'pt-BR';
    if (low.indexOf('ru') === 0) return 'ru-RU';
    if (low.indexOf('de') === 0) return 'de-DE';
    return 'en-US';
  }

  function ensureLuminousHex(r, g, b, fallback) {
    var rn = r / 255;
    var gn = g / 255;
    var bn = b / 255;
    var max = Math.max(rn, gn, bn);
    var min = Math.min(rn, gn, bn);
    var d = max - min;
    if (d < 0.05 && max < 0.3) return fallback;
    var h = 0;
    var l = (max + min) * 0.5;
    var s = d === 0 ? 0 : d / (1 - Math.abs(2 * l - 1));
    if (d !== 0) {
      if (max === rn) h = ((gn - bn) / d + (gn < bn ? 6 : 0)) / 6;
      else if (max === gn) h = ((bn - rn) / d + 2) / 6;
      else h = ((rn - gn) / d + 4) / 6;
    }
    s = Math.max(0.55, Math.min(0.92, s));
    l = Math.max(0.64, Math.min(0.78, l));
    function h2r(p, q, t) {
      if (t < 0) t += 1;
      if (t > 1) t -= 1;
      if (t < 1 / 6) return p + (q - p) * 6 * t;
      if (t < 1 / 2) return q;
      if (t < 2 / 3) return p + (q - p) * (2 / 3 - t) * 6;
      return p;
    }
    var q = l < 0.5 ? l * (1 + s) : l + s - l * s;
    var p = 2 * l - q;
    function hex2(v) {
      var n = Math.round(Math.max(0, Math.min(255, v * 255)));
      return (n < 16 ? '0' : '') + n.toString(16);
    }
    return '#' + hex2(h2r(p, q, h + 1 / 3)) + hex2(h2r(p, q, h)) + hex2(h2r(p, q, h - 1 / 3));
  }

  function computeUnlockedThemes(totalScore, bestCombo, existing) {
    var set = { skin_sync: true, starlight: true };
    if (Array.isArray(existing)) {
      for (var i = 0; i < existing.length; i++) {
        for (var j = 0; j < THEMES.length; j++) {
          if (THEMES[j].id === existing[i]) set[existing[i]] = true;
        }
      }
    }
    for (var k = 0; k < THEMES.length; k++) {
      var sp = THEMES[k];
      if (sp.unlockScore && totalScore >= sp.unlockScore) set[sp.id] = true;
      if (sp.unlockCombo && bestCombo >= sp.unlockCombo) set[sp.id] = true;
    }
    var out = [];
    for (var m = 0; m < THEMES.length; m++) {
      if (set[THEMES[m].id]) out.push(THEMES[m].id);
    }
    return out;
  }

  function computeStarOrbitTier(totalScore, boardsCleared, bestCombo, relicsLen, prevTier) {
    var tier = Math.max(0, Math.min(4, prevTier || 0));
    if (totalScore >= 800 || boardsCleared >= 1) tier = Math.max(tier, 1);
    if (totalScore >= 3000 || boardsCleared >= 3) tier = Math.max(tier, 2);
    if (totalScore >= 9000 || bestCombo >= 8) tier = Math.max(tier, 3);
    if (totalScore >= 20000 || boardsCleared >= 10 || relicsLen >= RELICS.length) tier = Math.max(tier, 4);
    return tier;
  }

  function defaultPersisted() {
    return {
      ruleMode: 'casual',
      playMode: 'companion',
      boardId: 'archway',
      themeId: 'skin_sync',
      muted: false,
      highScore: 0,
      bestCombo: 0,
      bestSingleBall: 0,
      totalScore: 0,
      totalPegsHit: 0,
      runsPlayed: 0,
      boardsCleared: 0,
      chestsCracked: 0,
      typingLaunches: 0,
      typingProgress: 0,
      goldChargeProgress: 0,
      focusMarbles: INITIAL_FOCUS_MARBLES,
      chargedGoldMarbles: 1,
      starOrbitTier: 0,
      discoveredRelics: [],
      unlockedThemes: ['skin_sync', 'starlight'],
      lastActivityDate: '',
      lastActivityKeys: 0,
      lastActivityClicks: 0,
    };
  }

  function normalizePersisted(raw) {
    var base = defaultPersisted();
    if (!raw || typeof raw !== 'object') return base;
    base.ruleMode = raw.ruleMode === 'focus' ? 'focus' : 'casual';
    base.playMode = raw.playMode === 'manual' ? 'manual' : 'companion';
    for (var bi = 0; bi < BOARDS.length; bi++) {
      if (BOARDS[bi].id === raw.boardId) base.boardId = raw.boardId;
    }
    base.muted = Boolean(raw.muted);
    base.highScore = clampScore(raw.highScore);
    base.bestCombo = nonNegInt(raw.bestCombo, 0, 9999);
    base.bestSingleBall = clampScore(raw.bestSingleBall);
    base.totalScore = clampScore(raw.totalScore);
    base.totalPegsHit = nonNegInt(raw.totalPegsHit, 0);
    base.runsPlayed = nonNegInt(raw.runsPlayed, 0);
    base.boardsCleared = nonNegInt(raw.boardsCleared, 0);
    base.chestsCracked = nonNegInt(raw.chestsCracked, 0);
    base.typingLaunches = nonNegInt(raw.typingLaunches, 0);
    base.typingProgress = nonNegInt(raw.typingProgress, 0, KEYS_PER_FOCUS_MARBLE - 1);
    base.goldChargeProgress = nonNegInt(raw.goldChargeProgress, 0, KEYS_PER_GOLD_CHARGE - 1);
    base.focusMarbles = nonNegInt(raw.focusMarbles, INITIAL_FOCUS_MARBLES, 999);
    base.chargedGoldMarbles = nonNegInt(raw.chargedGoldMarbles, 1, MAX_CHARGED_GOLD_MARBLES);
    var relics = [];
    if (Array.isArray(raw.discoveredRelics)) {
      for (var ri = 0; ri < raw.discoveredRelics.length; ri++) {
        var rid = raw.discoveredRelics[ri];
        var valid = false;
        for (var rj = 0; rj < RELICS.length; rj++) {
          if (RELICS[rj].id === rid) valid = true;
        }
        if (valid && relics.indexOf(rid) < 0) relics.push(rid);
      }
    }
    base.discoveredRelics = relics;
    base.unlockedThemes = computeUnlockedThemes(base.totalScore, base.bestCombo, raw.unlockedThemes);
    base.themeId = base.unlockedThemes.indexOf(raw.themeId) >= 0 ? raw.themeId : 'skin_sync';
    base.starOrbitTier = computeStarOrbitTier(
      base.totalScore,
      base.boardsCleared,
      base.bestCombo,
      base.discoveredRelics.length,
      nonNegInt(raw.starOrbitTier, 0, 4),
    );
    base.lastActivityDate = typeof raw.lastActivityDate === 'string' ? raw.lastActivityDate : '';
    base.lastActivityKeys = nonNegInt(raw.lastActivityKeys, 0);
    base.lastActivityClicks = nonNegInt(raw.lastActivityClicks, 0);
    return base;
  }

  /* ---- Procedural Web Audio Synth (Zero external assets) ---- */
  function createAudio() {
    var ctx = null;
    var scale = [523.25, 587.33, 659.25, 783.99, 880, 1046.5, 1174.66, 1318.51];
    function ensureCtx() {
      if (persisted.muted) return null;
      var AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      if (!ctx) ctx = new AC();
      if (ctx.state === 'suspended') {
        try { ctx.resume(); } catch (e) {}
      }
      return ctx;
    }
    function tone(freq, dur, type, vol, delay) {
      var c = ensureCtx();
      if (!c) return;
      var t0 = c.currentTime + (delay || 0);
      var osc = c.createOscillator();
      var gain = c.createGain();
      osc.type = type || 'triangle';
      osc.frequency.setValueAtTime(freq, t0);
      gain.gain.setValueAtTime(0.0001, t0);
      gain.gain.exponentialRampToValueAtTime(vol || 0.08, t0 + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0001, t0 + (dur || 0.14));
      osc.connect(gain);
      gain.connect(c.destination);
      osc.start(t0);
      osc.stop(t0 + (dur || 0.14) + 0.02);
    }
    return {
      peg: function (combo, isGold) {
        var f = scale[Math.min(scale.length - 1, Math.max(0, combo || 0))];
        tone(isGold ? f * 1.25 : f, isGold ? 0.19 : 0.12, isGold ? 'sine' : 'triangle', isGold ? 0.09 : 0.065);
      },
      launch: function () {
        tone(340, 0.09, 'sine', 0.07, 0);
        tone(520, 0.11, 'triangle', 0.06, 0.04);
      },
      bonk: function () {
        tone(660, 0.11, 'sine', 0.085, 0);
        tone(987.77, 0.16, 'triangle', 0.08, 0.045);
      },
      freeBall: function () {
        tone(587.33, 0.11, 'sine', 0.08, 0);
        tone(880, 0.14, 'sine', 0.085, 0.06);
        tone(1174.66, 0.18, 'triangle', 0.08, 0.12);
      },
      celebrate: function () {
        tone(523.25, 0.14, 'triangle', 0.08, 0);
        tone(659.25, 0.14, 'triangle', 0.08, 0.07);
        tone(783.99, 0.16, 'triangle', 0.085, 0.14);
        tone(1046.5, 0.28, 'sine', 0.09, 0.21);
      },
    };
  }

  /* ---- Core Pinball Physics Simulation ---- */
  function createSimulation() {
    var sim = {
      width: 452,
      height: 468,
      playMode: 'companion',
      boardId: 'archway',
      pendingBoardId: null,
      phase: 'aiming',
      aimAngle: Math.PI * 0.5,
      launchOriginX: 226,
      launchOriginY: 30,
      headHaloTopY: 118,
      headBumperX: 226,
      headBumperY: 164,
      headBumperR: 46,
      headBumperBounce: 0,
      headBumperCooldown: 0,
      chest: { x: 298, y: 66, r: 11, hp: 3, maxHp: 3, flash: 0, cracked: false, hitCooldown: 0 },
      chestPhase: 0,
      flipperY: 374,
      leftFlipperX: 44,
      rightFlipperX: 408,
      flipperLen: 66,
      leftFlipperSwing: 0,
      rightFlipperSwing: 0,
      leftFlipperCooldown: 0,
      rightFlipperCooldown: 0,
      tailWhipCooldown: 0,
      tailWhipMaxCooldown: 1.6,
      tailWhipArcLife: 0,
      tailWhipSide: 1,
      gateLeftX: 154,
      gateRightX: 298,
      gateY: 74,
      gateFlash: 0,
      catcherX: 226,
      catcherY: 432,
      catcherW: 72,
      catcherDir: 1,
      catcherFlash: 0,
      pegs: [],
      marbles: [],
      particles: [],
      floatingTexts: [],
      lightningArcs: [],
      shockwaves: [],
      keyRipples: [],
      activeRelics: {},
      flightScores: {},
      draftOptions: [],
      score: 0,
      ballScore: 0,
      combo: 0,
      feverTriggeredInChain: false,
      bestRunCombo: 0,
      bestRunBallScore: 0,
      pegsHitInRun: 0,
      boardsClearedInRun: 0,
      goldTotalInBoard: 0,
      marblesLeft: MARBLES_PER_RUN,
      ballsFiredInRun: 0,
      nextBallIsGold: false,
      feverTimer: 0,
      hitstopTimer: 0,
      shakeTimer: 0,
      shakeAmp: 0,
      animPhase: 0,
      pendingBoardClear: false,
      companionPegMilestone: 0,
      petHappyTimer: 0,
      nextId: 1,
    };

    function getRelicLv(id) {
      return sim.activeRelics[id] || 0;
    }

    function activeRelicCount() {
      var n = 0;
      for (var k in sim.activeRelics) {
        if (Object.prototype.hasOwnProperty.call(sim.activeRelics, k) && sim.activeRelics[k] > 0) n += 1;
      }
      return n;
    }

    function getComboMult() {
      var surge = getRelicLv('combo_surge');
      var step = surge > 0 ? 3 : 4;
      var cap = surge > 0 ? 4 + surge : 4;
      var base = Math.min(cap, 1 + Math.floor(sim.combo / step));
      return sim.feverTimer > 0 ? base * 2 : base;
    }

    function resetCombo() {
      sim.combo = 0;
      sim.feverTriggeredInChain = false;
    }

    function advanceCombo(events) {
      sim.combo += 1;
      if (sim.combo > sim.bestRunCombo) sim.bestRunCombo = sim.combo;
      var surge = getRelicLv('combo_surge');
      var fThresh = Math.max(5, FEVER_COMBO_THRESHOLD - surge);
      if (events && !sim.feverTriggeredInChain && sim.combo >= fThresh) {
        sim.feverTriggeredInChain = true;
        sim.feverTimer = Math.max(sim.feverTimer, 5.2 + surge * 1.2);
        sim.petHappyTimer = Math.max(sim.petHappyTimer, 2.2);
        addFloat(sim.width * 0.5, sim.headHaloTopY - 8, tObj().fx.fever, '#fb923c', 1.18);
        events.push({ type: 'fever' });
      }
    }

    function addRunScore(points, marble, ownerId) {
      var safePts = clampScore(points);
      sim.score = addScore(sim.score, safePts);
      if (marble) {
        marble.flightScore = addScore(marble.flightScore, safePts);
        sim.flightScores[marble.id] = marble.flightScore;
        sim.ballScore = addScore(sim.ballScore, safePts);
        if (marble.flightScore > sim.bestRunBallScore) sim.bestRunBallScore = marble.flightScore;
      } else if (ownerId !== undefined && ownerId !== null) {
        var nextF = addScore(sim.flightScores[ownerId] || 0, safePts);
        sim.flightScores[ownerId] = nextF;
        if (sim.playMode === 'manual') sim.ballScore = addScore(sim.ballScore, safePts);
        var cand = sim.playMode === 'manual' ? Math.max(nextF, sim.ballScore) : nextF;
        if (cand > sim.bestRunBallScore) sim.bestRunBallScore = cand;
      } else if (sim.playMode === 'manual') {
        sim.ballScore = addScore(sim.ballScore, safePts);
        if (sim.ballScore > sim.bestRunBallScore) sim.bestRunBallScore = sim.ballScore;
      }
      return safePts;
    }

    function spawnParticles(x, y, color, count) {
      var n = REDUCED_MOTION ? Math.min(3, count) : count;
      for (var i = 0; i < n; i++) {
        if (sim.particles.length >= 64) sim.particles.shift();
        var ang = Math.random() * Math.PI * 2;
        var spd = 55 + Math.random() * 135;
        sim.particles.push({
          x: x,
          y: y,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd - 28,
          r: 1.9 + Math.random() * 2.1,
          color: color,
          life: 0.38 + Math.random() * 0.24,
          maxLife: 0.62,
        });
      }
    }

    function addFloat(x, y, text, color, scale, life) {
      if (sim.floatingTexts.length > 16) sim.floatingTexts.shift();
      var fx = Math.max(66, Math.min(sim.width - 66, x));
      var fy = Math.max(52, Math.min(sim.height - 68, y));
      for (var pass = 0; pass < 5; pass++) {
        var hit = false;
        for (var i = 0; i < sim.floatingTexts.length; i++) {
          var ft = sim.floatingTexts[i];
          if (Math.abs(ft.x - fx) < 82 && Math.abs(ft.y - fy) < 18) {
            hit = true;
            break;
          }
        }
        if (!hit) break;
        fy = fy <= 68 ? Math.min(sim.height - 68, fy + 19) : Math.max(52, fy - 19);
      }
      sim.floatingTexts.push({
        x: fx,
        y: fy,
        vy: -30,
        text: text,
        color: color,
        scale: scale || 1,
        life: life || 0.85,
        maxLife: life || 0.85,
      });
    }

    function addWave(x, y, maxR, color) {
      if (sim.shockwaves.length > 10) sim.shockwaves.shift();
      sim.shockwaves.push({ x: x, y: y, r: 8, maxR: maxR, color: color, life: 0.32, maxLife: 0.32 });
    }

    function hasPendingEcho() {
      for (var i = 0; i < sim.pegs.length; i++) {
        if (sim.pegs[i].echoTimer > 0) return true;
      }
      return false;
    }

    function triggerEcho(peg, events) {
      peg.echoTimer = 0;
      var lv = getRelicLv('prism_echo');
      var ownerId = peg.echoOwnerId;
      var owner = null;
      if (ownerId !== undefined) {
        for (var i = 0; i < sim.marbles.length; i++) {
          if (sim.marbles[i].id === ownerId) {
            owner = sim.marbles[i];
            break;
          }
        }
      }
      peg.echoOwnerId = undefined;
      if (lv <= 0) return;
      advanceCombo(events);
      var pts = addRunScore(25 * lv * getComboMult(), owner, ownerId);
      addFloat(peg.x, peg.y - 12, '💎 +' + formatScore(pts, localeKey), '#93c5fd', 0.9);
      addWave(peg.x, peg.y, 24, '#60a5fa');
    }

    function settlePendingEchoes() {
      for (var i = 0; i < sim.pegs.length; i++) {
        if (sim.pegs[i].echoTimer > 0) triggerEcho(sim.pegs[i], null);
      }
    }

    function countGold(onlyUnhit) {
      var n = 0;
      for (var i = 0; i < sim.pegs.length; i++) {
        if (sim.pegs[i].kind === 'gold' && (!onlyUnhit || !sim.pegs[i].hit)) n += 1;
      }
      return n;
    }

    function applyMidas(count, withFx) {
      var normals = [];
      for (var i = 0; i < sim.pegs.length; i++) {
        if (sim.pegs[i].kind === 'normal' && !sim.pegs[i].hit) normals.push(sim.pegs[i]);
      }
      var n = Math.min(normals.length, count);
      for (var j = 0; j < n; j++) {
        var idx = Math.floor(Math.random() * normals.length);
        var p = normals.splice(idx, 1)[0];
        if (!p) continue;
        p.kind = 'gold';
        p.r = 9.0;
        p.flash = 1;
        if (withFx) {
          spawnParticles(p.x, p.y, '#fde047', 9);
          addWave(p.x, p.y, 32, '#fde047');
        }
      }
      sim.goldTotalInBoard = countGold(false);
    }

    function resetChest() {
      sim.chestPhase = 0;
      sim.chest.x = sim.width * 0.66;
      sim.chest.y = Math.max(sim.launchOriginY + 26, Math.min(sim.headHaloTopY - 22, Math.round(sim.height * 0.145)));
      sim.chest.hp = 3;
      sim.chest.maxHp = 3;
      sim.chest.flash = 0;
      sim.chest.cracked = false;
      sim.chest.hitCooldown = 0;
    }

    function rebuildBoard(boardId) {
      sim.boardId = boardId;
      var w = sim.width;
      var h = sim.height;
      var hyper = getRelicLv('hyper_bumper');
      sim.headBumperR = Math.round(Math.min(w, h) * (hyper > 0 ? 0.125 + hyper * 0.01 : 0.112));
      sim.headBumperY = sim.headHaloTopY + sim.headBumperR;

      var raw = [];
      if (boardId === 'archway') {
        raw = [
          [0.20, 0.21, 'gold'], [0.31, 0.18], [0.69, 0.18], [0.80, 0.21, 'gold'],
          [0.11, 0.31], [0.23, 0.33], [0.77, 0.33], [0.89, 0.31],
          [0.10, 0.44, 'bumper'], [0.22, 0.46, 'gold'], [0.78, 0.46, 'gold'], [0.90, 0.44, 'bumper'],
          [0.12, 0.57], [0.24, 0.60], [0.76, 0.60], [0.88, 0.57],
          [0.15, 0.69, 'gold'], [0.27, 0.71], [0.73, 0.71], [0.85, 0.69, 'gold'],
        ];
      } else if (boardId === 'constellation') {
        raw = [
          [0.19, 0.21, 'gold', 1], [0.81, 0.21, 'gold', 1],
          [0.31, 0.19], [0.69, 0.19],
          [0.10, 0.33], [0.23, 0.35, 'gold', 2], [0.77, 0.35, 'gold', 2], [0.90, 0.33],
          [0.15, 0.47, 'bumper'], [0.85, 0.47, 'bumper'],
          [0.10, 0.58], [0.24, 0.57], [0.76, 0.57], [0.90, 0.58],
          [0.17, 0.69, 'gold', 3], [0.83, 0.69, 'gold', 3],
          [0.28, 0.71], [0.72, 0.71],
        ];
      } else if (boardId === 'cascade') {
        raw = [
          [0.24, 0.20, 'gold'], [0.76, 0.20, 'gold'],
          [0.12, 0.29], [0.25, 0.33, 'normal', null, 11], [0.75, 0.33, 'normal', null, 11], [0.88, 0.29],
          [0.10, 0.43, 'gold', null, 13], [0.23, 0.47], [0.77, 0.47], [0.90, 0.43, 'gold', null, 13],
          [0.15, 0.56, 'bumper'], [0.85, 0.56, 'bumper'],
          [0.11, 0.66], [0.25, 0.67, 'gold', null, 9], [0.75, 0.67, 'gold', null, 9], [0.89, 0.66],
          [0.18, 0.72], [0.82, 0.72],
        ];
      } else {
        raw = [
          [0.20, 0.20, 'gold'], [0.30, 0.24, 'gold'], [0.70, 0.24, 'gold'], [0.80, 0.20, 'gold'],
          [0.10, 0.32], [0.22, 0.36], [0.78, 0.36], [0.90, 0.32],
          [0.11, 0.46, 'bumper'], [0.24, 0.49, 'gold'], [0.76, 0.49, 'gold'], [0.89, 0.46, 'bumper'],
          [0.12, 0.60], [0.25, 0.63], [0.75, 0.63], [0.88, 0.60],
          [0.17, 0.71], [0.83, 0.71],
        ];
      }

      sim.pegs = [];
      for (var i = 0; i < raw.length; i++) {
        var r = raw[i];
        var kind = r[2] || 'normal';
        var px = r[0] * w;
        var py = r[1] * h;
        sim.pegs.push({
          id: sim.nextId++,
          x: px,
          y: py,
          baseY: py,
          nx: r[0],
          ny: r[1],
          r: kind === 'bumper' ? 10.6 : kind === 'gold' ? 9.0 : 7.5,
          kind: kind,
          hit: false,
          hitAge: 0,
          flash: 0,
          pulsePhase: (i * 0.62) % (Math.PI * 2),
          echoTimer: 0,
          echoOwnerId: undefined,
          pairId: r[3] || undefined,
          waveAmp: r[4] || undefined,
          waveSpeed: r[4] ? 1.8 + (i % 3) * 0.35 : undefined,
        });
      }
      resetChest();
      var midasLv = getRelicLv('midas_touch');
      if (midasLv > 0) applyMidas(midasLv * 3, false);
      sim.goldTotalInBoard = countGold(false);
    }

    function resize(width, height) {
      var w = Math.max(280, Math.round(width));
      var h = Math.max(290, Math.round(height));
      var prevW = Math.max(1, sim.width);
      var prevH = Math.max(1, sim.height);
      var changed = w !== sim.width || h !== sim.height;
      sim.width = w;
      sim.height = h;
      sim.launchOriginX = w * 0.5;
      sim.launchOriginY = Math.max(28, Math.round(h * 0.068));

      var hyper = getRelicLv('hyper_bumper');
      sim.headBumperR = Math.round(Math.min(w, h) * (hyper > 0 ? 0.125 + hyper * 0.01 : 0.112));
      sim.headHaloTopY = Math.round(h * 0.245);
      sim.headBumperX = w * 0.5;
      sim.headBumperY = sim.headHaloTopY + sim.headBumperR;

      sim.gateLeftX = w * 0.34;
      sim.gateRightX = w * 0.66;
      sim.gateY = Math.max(sim.launchOriginY + 30, sim.headHaloTopY - 26);

      sim.chest.x = w * (0.5 + 0.16 * Math.cos(sim.chestPhase));
      sim.chest.y = Math.max(sim.launchOriginY + 26, Math.min(sim.headHaloTopY - 22, Math.round(h * 0.145)));

      sim.flipperY = Math.round(h * 0.80);
      sim.leftFlipperX = Math.round(w * 0.09);
      sim.rightFlipperX = Math.round(w * 0.91);
      sim.flipperLen = Math.max(48, Math.round(w * 0.155));

      sim.catcherY = h - 36;
      sim.catcherW = Math.max(58, Math.round(w * 0.165));
      var effW = sim.feverTimer > 0 ? Math.round(sim.catcherW * 1.25) : sim.catcherW;
      var cMin = effW * 0.5 + 22;
      var cMax = Math.max(cMin, w - effW * 0.5 - 22);
      sim.catcherX = Math.max(cMin, Math.min(cMax, sim.catcherX * (w / prevW)));

      if (changed && sim.pegs.length > 0) {
        var sx = w / prevW;
        var sy = h / prevH;
        for (var i = 0; i < sim.pegs.length; i++) {
          var peg = sim.pegs[i];
          var minX = 12 + peg.r;
          var maxX = Math.max(minX, w - 12 - peg.r);
          var minY = 26 + peg.r;
          var maxY = Math.max(minY, h - 50);
          peg.x = Math.max(minX, Math.min(maxX, peg.nx !== undefined ? peg.nx * w : peg.x * sx));
          peg.baseY = Math.max(minY, Math.min(maxY, peg.ny !== undefined ? peg.ny * h : peg.baseY * sy));
          var ry = peg.waveAmp && !peg.hit ? peg.baseY + Math.sin(peg.pulsePhase) * peg.waveAmp : peg.baseY;
          peg.y = Math.max(minY, Math.min(maxY, ry));
        }
        for (var j = 0; j < sim.marbles.length; j++) {
          var m = sim.marbles[j];
          m.x = Math.max(10 + m.r, Math.min(w - 10 - m.r, m.x * sx));
          m.y = Math.max(24 + m.r, Math.min(h - 18, m.y * sy));
          for (var t = 0; t < m.trail.length; t++) {
            m.trail[t].x *= sx;
            m.trail[t].y *= sy;
          }
        }
      }
    }

    function startNewRun(boardId, marblesCount, firstBallGold) {
      sim.boardId = boardId;
      sim.pendingBoardId = null;
      sim.activeRelics = {};
      sim.flightScores = {};
      sim.draftOptions = [];
      sim.score = 0;
      sim.ballScore = 0;
      resetCombo();
      sim.bestRunCombo = 0;
      sim.bestRunBallScore = 0;
      sim.pegsHitInRun = 0;
      sim.boardsClearedInRun = 0;
      sim.marblesLeft = Math.max(0, marblesCount);
      sim.ballsFiredInRun = 0;
      sim.nextBallIsGold = Boolean(firstBallGold);
      sim.feverTimer = 0;
      sim.hitstopTimer = 0;
      sim.shakeTimer = 0;
      sim.gateFlash = 0;
      sim.pendingBoardClear = false;
      sim.marbles = [];
      sim.particles = [];
      sim.floatingTexts = [];
      sim.lightningArcs = [];
      sim.shockwaves = [];
      sim.keyRipples = [];
      sim.leftFlipperSwing = 0;
      sim.rightFlipperSwing = 0;
      sim.tailWhipArcLife = 0;
      sim.companionPegMilestone = 0;
      sim.phase = sim.playMode === 'companion' ? 'aiming' : sim.marblesLeft > 0 ? 'aiming' : 'round_over';
      sim.aimAngle = Math.PI * 0.5;
      rebuildBoard(boardId);
    }

    function setBoard(boardId) {
      if (sim.marbles.length === 0 && !hasPendingEcho()) {
        sim.pendingBoardId = null;
        sim.pendingBoardClear = false;
        rebuildBoard(boardId);
      } else {
        sim.pendingBoardId = boardId;
      }
    }

    function finalizePendingBoardTransition() {
      var events = [];
      if (sim.marbles.length > 0 || hasPendingEcho()) return events;
      var hadPendingClear = sim.pendingBoardClear;
      var needsRebuild = Boolean(sim.pendingBoardId) || hadPendingClear || (sim.goldTotalInBoard > 0 && countGold(true) === 0);
      if (!needsRebuild) return events;
      var targetBoard = sim.pendingBoardId || sim.boardId;
      sim.pendingBoardId = null;
      sim.pendingBoardClear = false;
      sim.draftOptions = [];
      rebuildBoard(targetBoard);
      if (sim.playMode === 'companion' && hadPendingClear) {
        var picked = autoPickCompanionRelic();
        if (picked) events.push({ type: 'auto_relic', relicId: picked.id, level: picked.level });
      }
      resetCombo();
      return events;
    }

    function setAimPoint(x, y) {
      var dx = x - sim.launchOriginX;
      var dy = Math.max(18, y - sim.launchOriginY);
      var ang = Math.atan2(dy, dx);
      sim.aimAngle = Math.max(0.24, Math.min(Math.PI - 0.24, ang));
    }

    function predictAim() {
      var pts = [];
      var bounces = [];
      var x = sim.launchOriginX;
      var y = sim.launchOriginY;
      var vx = Math.cos(sim.aimAngle) * LAUNCH_SPEED;
      var vy = Math.sin(sim.aimAngle) * LAUNCH_SPEED;
      var dt = 0.015;
      for (var i = 0; i < 42; i++) {
        vy += GRAVITY * dt;
        x += vx * dt;
        y += vy * dt;
        var hit = false;
        if (x - MARBLE_RADIUS < 10) {
          x = 10 + MARBLE_RADIUS;
          vx = Math.abs(vx) * 0.86;
          hit = true;
        } else if (x + MARBLE_RADIUS > sim.width - 10) {
          x = sim.width - 10 - MARBLE_RADIUS;
          vx = -Math.abs(vx) * 0.86;
          hit = true;
        }
        if (!hit) {
          var hdx = x - sim.headBumperX;
          var hdy = y - sim.headBumperY;
          var hd = Math.hypot(hdx, hdy);
          if (hd < MARBLE_RADIUS + sim.headBumperR && hdy < -sim.headBumperR * 0.3 && hd > 0.01) {
            var nx = hdx / hd;
            var ny = hdy / hd;
            var dot = vx * nx + vy * ny;
            vx = (vx - 2 * dot * nx) * 1.1;
            vy = Math.min(-220, (vy - 2 * dot * ny) * 1.1);
            hit = true;
          }
        }
        if (!hit) {
          for (var p = 0; p < sim.pegs.length; p++) {
            var peg = sim.pegs[p];
            if (peg.hit) continue;
            var dx = x - peg.x;
            var dy = y - peg.y;
            var d = Math.hypot(dx, dy);
            if (d < MARBLE_RADIUS + peg.r && d > 0.01) {
              var pnx = dx / d;
              var pny = dy / d;
              var pdot = vx * pnx + vy * pny;
              var b = peg.kind === 'bumper' ? 1.15 : 0.84;
              vx = (vx - 2 * pdot * pnx) * b;
              vy = (vy - 2 * pdot * pny) * b;
              hit = true;
              break;
            }
          }
        }
        if (hit) {
          bounces.push({ x: x, y: y });
          if (bounces.length >= 2) break;
        } else if (i % 2 === 0) {
          pts.push({ x: x, y: y });
        }
        if (y > sim.height - 46) break;
      }
      return { pts: pts, bounces: bounces };
    }

    function launchMarble(forceGold) {
      if (sim.phase !== 'aiming' || sim.marblesLeft <= 0) return false;
      var isGold = Boolean(forceGold || sim.nextBallIsGold);
      sim.nextBallIsGold = false;
      sim.marblesLeft -= 1;
      sim.ballsFiredInRun += 1;
      sim.ballScore = 0;
      resetCombo();
      sim.pendingBoardClear = false;
      sim.phase = 'playing';
      sim.marbles.push({
        id: sim.nextId++,
        x: sim.launchOriginX,
        y: sim.launchOriginY,
        vx: Math.cos(sim.aimAngle) * LAUNCH_SPEED,
        vy: Math.sin(sim.aimAngle) * LAUNCH_SPEED,
        r: isGold ? MARBLE_RADIUS + 1.0 : MARBLE_RADIUS,
        isGold: isGold,
        gateBoosted: false,
        tailCrit: false,
        isSplit: false,
        portalUses: 0,
        hitCount: 0,
        stallTime: 0,
        flightScore: 0,
        trail: [],
      });
      return true;
    }

    function launchFromKeycap(normX, isGold, tailCrit) {
      if (sim.marbles.length === 0 && !hasPendingEcho() && (sim.pendingBoardClear || sim.pendingBoardId)) {
        finalizePendingBoardTransition();
      }
      if (sim.marbles.length >= 5 || sim.pendingBoardClear || sim.pendingBoardId) return false;
      if (sim.marbles.length === 0) sim.ballScore = 0;
      var cx = Math.max(0.14, Math.min(0.86, normX));
      var sx = cx * sim.width;
      var sy = sim.height - 70;
      var side = cx < 0.5 ? -1 : 1;
      var vx = side * (45 + Math.random() * 85) + (0.5 - cx) * 145;
      var vy = -(545 + Math.random() * 65);
      sim.phase = 'playing';
      sim.marbles.push({
        id: sim.nextId++,
        x: sx,
        y: sy,
        vx: vx,
        vy: vy,
        r: isGold || tailCrit ? MARBLE_RADIUS + 1.0 : MARBLE_RADIUS,
        isGold: Boolean(isGold),
        gateBoosted: false,
        tailCrit: Boolean(tailCrit),
        isSplit: false,
        portalUses: 0,
        hitCount: 0,
        stallTime: 0,
        flightScore: 0,
        trail: [],
      });
      spawnParticles(sx, sy, tailCrit ? '#fde047' : activePalette().primary, 7);
      addWave(sx, sy, 26, tailCrit ? '#fde047' : activePalette().primary);
      return true;
    }

    function triggerFlipper(isLeft, normX) {
      var events = [];
      var pal = activePalette();
      var kx = Math.max(0.12, Math.min(0.88, normX !== undefined ? normX : isLeft ? 0.26 : 0.74)) * sim.width;
      if (sim.keyRipples.length > 12) sim.keyRipples.shift();
      sim.keyRipples.push({ x: kx, y: sim.height - 62, r: 5, maxR: 28, color: pal.primary, life: 0.34, maxLife: 0.34 });

      var canFlip = isLeft ? sim.leftFlipperCooldown <= 0 : sim.rightFlipperCooldown <= 0;
      if (canFlip) {
        if (isLeft) {
          sim.leftFlipperSwing = 1;
          sim.leftFlipperCooldown = 0.14;
        } else {
          sim.rightFlipperSwing = 1;
          sim.rightFlipperCooldown = 0.14;
        }
        var pivotX = isLeft ? sim.leftFlipperX : sim.rightFlipperX;
        var tipX = isLeft ? pivotX + sim.flipperLen : pivotX - sim.flipperLen;
        var midX = (pivotX + tipX) * 0.5;
        var drainingBoard = sim.playMode === 'companion' && (sim.pendingBoardClear || Boolean(sim.pendingBoardId));
        if (!drainingBoard) {
          for (var i = 0; i < sim.marbles.length; i++) {
            var m = sim.marbles[i];
            if (Math.abs(m.x - midX) <= sim.flipperLen * 0.92 && Math.abs(m.y - sim.flipperY) <= 44) {
              m.vy = Math.min(-355, -Math.abs(m.vy) * 0.8 - 255);
              m.vx += isLeft ? 135 : -135;
              advanceCombo(events);
              var pts = addRunScore(35 * getComboMult(), m);
              spawnParticles(m.x, m.y, '#7dd3fc', 7);
              addFloat(m.x, m.y - 12, tObj().fx.save + ' +' + formatScore(pts, localeKey), '#7dd3fc', 0.95);
              events.push({ type: 'flipper_save' });
            }
          }
        }
      }
      return events;
    }

    function triggerTailWhip(normX) {
      var events = [];
      if (sim.tailWhipCooldown > 0) return events;
      sim.tailWhipCooldown = sim.tailWhipMaxCooldown;
      sim.tailWhipArcLife = 0.34;
      sim.tailWhipSide = (normX !== undefined ? normX : 0.5) < 0.5 ? -1 : 1;
      var boosted = false;
      var drainingBoard = sim.playMode === 'companion' && (sim.pendingBoardClear || Boolean(sim.pendingBoardId));
      if (!drainingBoard) {
        for (var i = 0; i < sim.marbles.length; i++) {
          var m = sim.marbles[i];
          if (m.y >= sim.height * 0.48) {
            m.tailCrit = true;
            m.vy = -510;
            m.vx = (sim.width * 0.5 - m.x) * 1.15 + sim.tailWhipSide * 70;
            spawnParticles(m.x, m.y, '#fde047', 10);
            addWave(m.x, m.y, 38, '#fde047');
            boosted = true;
          }
        }
        if (!boosted && sim.playMode === 'companion' && sim.marbles.length < 5) {
          if (launchFromKeycap(normX !== undefined ? normX : 0.5, false, true)) {
            boosted = true;
          }
        }
      }
      if (boosted) {
        addFloat(sim.width * 0.5, sim.height - 96, tObj().fx.tail, '#fde047', 1.08);
        events.push({ type: 'tail_whip' });
      }
      return events;
    }

    function getEligibleRelics() {
      var canNew = activeRelicCount() < MAX_ACTIVE_RELICS;
      var out = [];
      for (var i = 0; i < RELICS.length; i++) {
        var lv = getRelicLv(RELICS[i].id);
        if (lv >= 3) continue;
        if (lv > 0 || canNew) out.push(RELICS[i]);
      }
      return out;
    }

    function openDraft() {
      var eligible = getEligibleRelics();
      if (eligible.length === 0) {
        sim.draftOptions = [];
        return false;
      }
      var bag = eligible.slice();
      var picks = [];
      while (picks.length < 3 && bag.length > 0) {
        var idx = Math.floor(Math.random() * bag.length);
        var sp = bag.splice(idx, 1)[0];
        picks.push({ spec: sp, nextLevel: Math.min(3, getRelicLv(sp.id) + 1) });
      }
      sim.draftOptions = picks;
      sim.phase = 'draft';
      return true;
    }

    function chooseRelic(id) {
      if (sim.phase !== 'draft') return false;
      var lv = getRelicLv(id);
      if (lv >= 3 || (lv === 0 && activeRelicCount() >= MAX_ACTIVE_RELICS)) return false;
      var nextLv = Math.min(3, lv + 1);
      sim.activeRelics[id] = nextLv;
      sim.draftOptions = [];
      if (persisted.discoveredRelics.indexOf(id) < 0) persisted.discoveredRelics.push(id);
      var hyper = getRelicLv('hyper_bumper');
      sim.headBumperR = Math.round(Math.min(sim.width, sim.height) * (hyper > 0 ? 0.125 + hyper * 0.01 : 0.112));
      sim.headBumperY = sim.headHaloTopY + sim.headBumperR;
      if (sim.pendingBoardId) {
        var nb = sim.pendingBoardId;
        sim.pendingBoardId = null;
        sim.pendingBoardClear = false;
        rebuildBoard(nb);
      } else if (sim.pendingBoardClear || countGold(true) === 0) {
        sim.pendingBoardClear = false;
        rebuildBoard(sim.boardId);
      } else if (id === 'midas_touch') {
        applyMidas(4, true);
      }
      sim.phase = sim.marblesLeft > 0 ? 'aiming' : 'round_over';
      return true;
    }

    function autoPickCompanionRelic() {
      var eligible = getEligibleRelics();
      if (eligible.length === 0) return null;
      var sp = eligible[Math.floor(Math.random() * eligible.length)];
      var nextLv = Math.min(3, getRelicLv(sp.id) + 1);
      sim.activeRelics[sp.id] = nextLv;
      if (persisted.discoveredRelics.indexOf(sp.id) < 0) persisted.discoveredRelics.push(sp.id);
      var hyper = getRelicLv('hyper_bumper');
      sim.headBumperR = Math.round(Math.min(sim.width, sim.height) * (hyper > 0 ? 0.125 + hyper * 0.01 : 0.112));
      sim.headBumperY = sim.headHaloTopY + sim.headBumperR;
      if (sp.id === 'midas_touch') applyMidas(3, true);
      return { id: sp.id, level: nextLv };
    }

    function scorePegHit(peg, marble, events, bonusFactor, allowTwin, allowBolt) {
      peg.flash = 1;
      if (peg.kind !== 'bumper' && !peg.hit) {
        peg.hit = true;
        peg.hitAge = 0;
        sim.pegsHitInRun += 1;
        if (getRelicLv('prism_echo') > 0) {
          peg.echoTimer = 0.25;
          peg.echoOwnerId = marble ? marble.id : undefined;
        }
      }
      advanceCombo(events);

      var basePts = peg.kind === 'gold' ? 90 : peg.kind === 'bumper' ? 35 : 20;
      var gMult = marble && marble.isGold ? 2 : 1;
      var gateMult = marble && marble.gateBoosted ? 2 : 1;
      var tailMult = marble && marble.tailCrit ? 2 : 1;
      var mult = getComboMult();
      var pts = addRunScore(Math.round(basePts * mult * gMult * gateMult * tailMult * (bonusFactor || 1)), marble);
      var col = peg.kind === 'gold' ? '#fde047' : peg.kind === 'bumper' ? '#f472b6' : activePalette().primary;
      spawnParticles(peg.x, peg.y, col, peg.kind === 'gold' ? 10 : 5);
      var txt = formatScore(pts, localeKey);
      addFloat(peg.x, peg.y - 10, mult > 1 ? '+' + txt + ' ×' + mult : '+' + txt, col, peg.kind === 'gold' ? 1.08 : 0.92);
      if (peg.kind === 'gold') {
        sim.hitstopTimer = Math.max(sim.hitstopTimer, 0.022);
        addWave(peg.x, peg.y, 38, '#fde047');
        events.push({ type: 'gold_hit', combo: sim.combo });
      } else {
        events.push({ type: 'peg_hit', combo: sim.combo });
      }

      if (allowTwin && peg.pairId !== undefined) {
        for (var i = 0; i < sim.pegs.length; i++) {
          var tw = sim.pegs[i];
          if (tw.id !== peg.id && tw.pairId === peg.pairId && !tw.hit) {
            sim.lightningArcs.push({ x1: peg.x, y1: peg.y, x2: tw.x, y2: tw.y, color: '#fde047', life: 0.3, maxLife: 0.3 });
            addFloat(tw.x, tw.y - 14, tObj().fx.link, '#fde047', 0.96);
            scorePegHit(tw, marble, events, 1.25, false, false);
            break;
          }
        }
      }

      var boltLv = getRelicLv('chain_bolt');
      if (allowBolt && boltLv > 0 && marble && marble.hitCount > 0 && marble.hitCount % 3 === 0) {
        var cands = [];
        for (var k = 0; k < sim.pegs.length; k++) {
          var cp = sim.pegs[k];
          if (cp.id !== peg.id && cp.kind !== 'bumper' && !cp.hit) {
            cands.push({ p: cp, d: Math.hypot(cp.x - peg.x, cp.y - peg.y) });
          }
        }
        cands.sort(function (a, b) { return a.d - b.d; });
        var lim = Math.min(cands.length, boltLv + 1);
        for (var c = 0; c < lim; c++) {
          var tg = cands[c].p;
          sim.lightningArcs.push({ x1: peg.x, y1: peg.y, x2: tg.x, y2: tg.y, color: '#38bdf8', life: 0.24, maxLife: 0.24 });
          scorePegHit(tg, marble, events, 1.35, false, false);
        }
      }
    }

    function isVisuallyIdle() {
      return (
        sim.marbles.length === 0 &&
        !hasPendingEcho() &&
        sim.particles.length === 0 &&
        sim.floatingTexts.length === 0 &&
        sim.lightningArcs.length === 0 &&
        sim.shockwaves.length === 0 &&
        sim.keyRipples.length === 0 &&
        sim.headBumperBounce <= 0 &&
        sim.leftFlipperSwing <= 0 &&
        sim.rightFlipperSwing <= 0 &&
        sim.tailWhipArcLife <= 0 &&
        sim.shakeTimer <= 0 &&
        sim.catcherFlash <= 0 &&
        sim.gateFlash <= 0 &&
        sim.chest.flash <= 0 &&
        sim.feverTimer <= 0 &&
        sim.petHappyTimer <= 0
      );
    }

    function step(rawDt) {
      var dt = Math.min(0.05, Math.max(0.001, rawDt));
      var events = [];
      sim.animPhase = (sim.animPhase + dt * 2.6) % (Math.PI * 2);
      if (!sim.chest.cracked) {
        sim.chestPhase = (sim.chestPhase + dt * 0.72) % (Math.PI * 2);
        sim.chest.x = sim.width * (0.5 + 0.16 * Math.cos(sim.chestPhase));
      }
      if (sim.headBumperBounce > 0) sim.headBumperBounce = Math.max(0, sim.headBumperBounce - dt * 4.5);
      if (sim.headBumperCooldown > 0) sim.headBumperCooldown = Math.max(0, sim.headBumperCooldown - dt);
      if (sim.leftFlipperSwing > 0) sim.leftFlipperSwing = Math.max(0, sim.leftFlipperSwing - dt * 5.2);
      if (sim.rightFlipperSwing > 0) sim.rightFlipperSwing = Math.max(0, sim.rightFlipperSwing - dt * 5.2);
      if (sim.leftFlipperCooldown > 0) sim.leftFlipperCooldown = Math.max(0, sim.leftFlipperCooldown - dt);
      if (sim.rightFlipperCooldown > 0) sim.rightFlipperCooldown = Math.max(0, sim.rightFlipperCooldown - dt);
      if (sim.tailWhipCooldown > 0) sim.tailWhipCooldown = Math.max(0, sim.tailWhipCooldown - dt);
      if (sim.tailWhipArcLife > 0) sim.tailWhipArcLife = Math.max(0, sim.tailWhipArcLife - dt);
      if (sim.chest.flash > 0) sim.chest.flash = Math.max(0, sim.chest.flash - dt * 3.5);
      if (sim.chest.hitCooldown > 0) sim.chest.hitCooldown = Math.max(0, sim.chest.hitCooldown - dt);
      if (sim.catcherFlash > 0) sim.catcherFlash = Math.max(0, sim.catcherFlash - dt * 2.6);
      if (sim.gateFlash > 0) sim.gateFlash = Math.max(0, sim.gateFlash - dt * 2.4);
      if (sim.feverTimer > 0) sim.feverTimer = Math.max(0, sim.feverTimer - dt);
      if (sim.shakeTimer > 0) sim.shakeTimer = Math.max(0, sim.shakeTimer - dt);
      if (sim.petHappyTimer > 0) sim.petHappyTimer = Math.max(0, sim.petHappyTimer - dt);

      var effW = sim.feverTimer > 0 ? Math.round(sim.catcherW * 1.25) : sim.catcherW;
      var cMin = effW * 0.5 + 22;
      var cMax = sim.width - effW * 0.5 - 22;
      sim.catcherX += sim.catcherDir * (sim.feverTimer > 0 ? 110 : 84) * dt;
      if (sim.catcherX >= cMax) { sim.catcherX = cMax; sim.catcherDir = -1; }
      else if (sim.catcherX <= cMin) { sim.catcherX = cMin; sim.catcherDir = 1; }

      for (var pi = sim.particles.length - 1; pi >= 0; pi--) {
        var pt = sim.particles[pi];
        pt.vy += 260 * dt; pt.x += pt.vx * dt; pt.y += pt.vy * dt; pt.life -= dt;
        if (pt.life <= 0) sim.particles.splice(pi, 1);
      }
      for (var fi = sim.floatingTexts.length - 1; fi >= 0; fi--) {
        var ft = sim.floatingTexts[fi];
        ft.y += ft.vy * dt; ft.vy *= 0.96; ft.life -= dt;
        if (ft.life <= 0) sim.floatingTexts.splice(fi, 1);
      }
      for (var li = sim.lightningArcs.length - 1; li >= 0; li--) {
        sim.lightningArcs[li].life -= dt;
        if (sim.lightningArcs[li].life <= 0) sim.lightningArcs.splice(li, 1);
      }
      for (var wi = sim.shockwaves.length - 1; wi >= 0; wi--) {
        var sw = sim.shockwaves[wi];
        sw.life -= dt;
        sw.r = 8 + (sw.maxR - 8) * (1 - Math.max(0, sw.life / sw.maxLife));
        if (sw.life <= 0) sim.shockwaves.splice(wi, 1);
      }
      for (var ki = sim.keyRipples.length - 1; ki >= 0; ki--) {
        var kr = sim.keyRipples[ki];
        kr.life -= dt;
        kr.r = 5 + (kr.maxR - 5) * (1 - Math.max(0, kr.life / kr.maxLife));
        if (kr.life <= 0) sim.keyRipples.splice(ki, 1);
      }

      for (var g = 0; g < sim.pegs.length; g++) {
        var peg = sim.pegs[g];
        peg.pulsePhase = (peg.pulsePhase + dt * (peg.waveSpeed || 2.2)) % (Math.PI * 2);
        if (peg.waveAmp && !peg.hit) peg.y = peg.baseY + Math.sin(peg.pulsePhase) * peg.waveAmp;
        if (peg.flash > 0) peg.flash = Math.max(0, peg.flash - dt * 3.4);
        if (peg.hit) peg.hitAge += dt;
        if (sim.phase !== 'round_over' && peg.echoTimer > 0) {
          peg.echoTimer -= dt;
          if (peg.echoTimer <= 0) triggerEcho(peg, events);
        }
      }

      if (sim.phase !== 'playing') return events;
      if (sim.hitstopTimer > 0) {
        sim.hitstopTimer = Math.max(0, sim.hitstopTimer - dt);
        return events;
      }

      var subDt = dt / SUB_STEPS;
      var magnetLv = getRelicLv('magnet_pull');
      var splitLv = getRelicLv('head_split');
      var hyperLv = getRelicLv('hyper_bumper');
      var portalLv = getRelicLv('portal_loop');

      for (var s = 0; s < SUB_STEPS; s++) {
        for (var mIdx = sim.marbles.length - 1; mIdx >= 0; mIdx--) {
          var m = sim.marbles[mIdx];
          var prevY = m.y;
          m.vy += GRAVITY * subDt;

          if (magnetLv > 0 && m.vy > 20) {
            var bestP = null;
            var bestD = 118 + magnetLv * 25;
            for (var p0 = 0; p0 < sim.pegs.length; p0++) {
              var pg = sim.pegs[p0];
              if (pg.hit || pg.kind === 'bumper') continue;
              var dist0 = Math.hypot(pg.x - m.x, pg.y - m.y);
              var effD = pg.kind === 'gold' ? dist0 * 0.65 : dist0;
              if (effD < bestD) { bestD = effD; bestP = pg; }
            }
            if (bestP) {
              var mdx = bestP.x - m.x;
              var mdy = bestP.y - m.y;
              var md = Math.max(12, Math.hypot(mdx, mdy));
              var pull = (165 + magnetLv * 75) * subDt;
              m.vx += (mdx / md) * pull;
              m.vy += (mdy / md) * pull;
            }
          }

          var spd = Math.hypot(m.vx, m.vy);
          if (spd > MAX_SPEED) {
            var kSpd = MAX_SPEED / spd;
            m.vx *= kSpd;
            m.vy *= kSpd;
          }
          m.x += m.vx * subDt;
          m.y += m.vy * subDt;

          if (
            sim.boardId === 'crown_vault' &&
            !m.gateBoosted &&
            prevY <= sim.gateY &&
            m.y >= sim.gateY &&
            m.x >= sim.gateLeftX &&
            m.x <= sim.gateRightX
          ) {
            m.gateBoosted = true;
            sim.gateFlash = 1;
            spawnParticles(m.x, sim.gateY, '#fde047', 9);
            addFloat(m.x, sim.gateY + 14, tObj().fx.gate, '#fde047', 1.02);
            events.push({ type: 'gold_hit', combo: sim.combo + 1 });
          }

          if (m.x - m.r < 10) { m.x = 10 + m.r; m.vx = Math.abs(m.vx) * 0.86; }
          else if (m.x + m.r > sim.width - 10) { m.x = sim.width - 10 - m.r; m.vx = -Math.abs(m.vx) * 0.86; }
          if (m.y - m.r < 24) { m.y = 24 + m.r; m.vy = Math.abs(m.vy) * 0.78; }

          if (spd < 38) {
            m.stallTime += subDt;
            if (m.stallTime > 0.65) {
              m.vx += (Math.random() < 0.5 ? -1 : 1) * 145;
              m.vy -= 120;
              m.stallTime = 0;
            }
          } else {
            m.stallTime = 0;
          }

          if (!sim.chest.cracked) {
            var cdx = m.x - sim.chest.x;
            var cdy = m.y - sim.chest.y;
            var cd = Math.hypot(cdx, cdy);
            var cMinD = m.r + sim.chest.r;
            if (cd < cMinD && cd > 0.001) {
              var cnx = cdx / cd;
              var cny = cdy / cd;
              m.x = sim.chest.x + cnx * (cMinD + 0.8);
              m.y = sim.chest.y + cny * (cMinD + 0.8);
              var cdot = m.vx * cnx + m.vy * cny;
              if (cdot < 0) {
                m.vx = (m.vx - 2 * cdot * cnx) * 1.06 + (cnx >= 0 ? 55 : -55);
                m.vy = (m.vy - 2 * cdot * cny) * 1.06;
              }
              if (sim.chest.hitCooldown <= 0) {
                sim.chest.hitCooldown = 0.14;
                sim.chest.flash = 1;
                var dmg = m.isGold || m.tailCrit || m.gateBoosted ? 2 : 1;
                sim.chest.hp = Math.max(0, sim.chest.hp - dmg);
                advanceCombo(events);
                if (sim.chest.hp <= 0) {
                  sim.chest.cracked = true;
                  sim.petHappyTimer = Math.max(sim.petHappyTimer, 2.2);
                  var cPts = addRunScore(260 * getComboMult(), m);
                  if (!REDUCED_MOTION) { sim.shakeTimer = 0.18; sim.shakeAmp = 3.2; }
                  spawnParticles(sim.chest.x, sim.chest.y, '#fde047', 14);
                  addWave(sim.chest.x, sim.chest.y, 60, '#fde047');
                  addFloat(sim.chest.x, sim.chest.y - 6, tObj().fx.chest + ' +' + formatScore(cPts, localeKey), '#fde047', 1.12);
                  events.push({ type: 'chest_cracked' });
                } else {
                  var hPts = addRunScore(65 * getComboMult(), m);
                  spawnParticles(sim.chest.x, sim.chest.y, '#c4b5fd', 6);
                  addWave(sim.chest.x, sim.chest.y, 30, '#c4b5fd');
                  addFloat(sim.chest.x, sim.chest.y - 8, '+' + formatScore(hPts, localeKey), '#e9d5ff', 0.96);
                  events.push({ type: 'peg_hit', combo: sim.combo });
                }
              }
            }
          }

          var hdx = m.x - sim.headBumperX;
          var hdy = m.y - sim.headBumperY;
          var hDist = Math.hypot(hdx, hdy);
          var hMin = m.r + sim.headBumperR;
          if (hDist < hMin && hDist > 0.001 && hdy < -sim.headBumperR * 0.25 && Math.abs(hdx) <= sim.headBumperR * 0.92) {
            var hnx = hdx / hDist;
            var hny = hdy / hDist;
            m.x = sim.headBumperX + hnx * (hMin + 1);
            m.y = sim.headBumperY + hny * (hMin + 1);
            var hdot = m.vx * hnx + m.vy * hny;
            var boost = hyperLv > 0 ? 1.24 + hyperLv * 0.06 : 1.14;
            if (hdot < 0) {
              m.vx = (m.vx - 2 * hdot * hnx) * boost;
              m.vy = Math.min(-245, (m.vy - 2 * hdot * hny) * boost);
            } else {
              m.vy = Math.min(m.vy, -245);
            }
            if (Math.abs(m.vx) < 75) m.vx += (Math.random() < 0.5 ? -1 : 1) * 135;

            if (sim.headBumperCooldown <= 0) {
              sim.headBumperBounce = 1;
              sim.headBumperCooldown = 0.16;
              sim.petHappyTimer = Math.max(sim.petHappyTimer, 1.3);
              if (!REDUCED_MOTION) { sim.shakeTimer = 0.13; sim.shakeAmp = 2.8; }
              advanceCombo(events);
              var bPts = addRunScore(Math.round((hyperLv > 0 ? 115 + hyperLv * 45 : 80) * getComboMult()), m);
              spawnParticles(m.x, m.y, '#fde047', 10);
              addWave(sim.headBumperX, sim.headHaloTopY, 54, '#fde047');
              addFloat(m.x, m.y - 14, tObj().fx.headBonk + ' +' + formatScore(bPts, localeKey), '#fde047', 1.06);
              events.push({ type: 'head_bonk' });

              if (splitLv > 0 && !m.isSplit && !sim.pendingBoardClear && !sim.pendingBoardId && sim.marbles.length < 4 + splitLv) {
                m.isSplit = true;
                for (var sp = 0; sp < splitLv; sp++) {
                  sim.marbles.push({
                    id: sim.nextId++,
                    x: m.x + (sp === 0 ? -12 : 12),
                    y: m.y - 4,
                    vx: -m.vx * 0.85 + (sp === 0 ? -90 : 90),
                    vy: m.vy * 0.92,
                    r: MARBLE_RADIUS - 0.5,
                    isGold: m.isGold,
                    gateBoosted: m.gateBoosted,
                    tailCrit: false,
                    isSplit: true,
                    portalUses: 0,
                    hitCount: 0,
                    stallTime: 0,
                    flightScore: 0,
                    trail: [],
                  });
                }
                addFloat(m.x, m.y - 28, tObj().fx.split, '#f472b6', 1.02);
              }
            }
          }

          for (var pIdx = 0; pIdx < sim.pegs.length; pIdx++) {
            var pObj = sim.pegs[pIdx];
            if (pObj.hit && pObj.kind !== 'bumper') continue;
            var pdx = m.x - pObj.x;
            var pdy = m.y - pObj.y;
            var pDist = Math.hypot(pdx, pdy);
            var pMin = m.r + pObj.r;
            if (pDist < pMin && pDist > 0.001) {
              var pnx = pdx / pDist;
              var pny = pdy / pDist;
              m.x = pObj.x + pnx * (pMin + 0.6);
              m.y = pObj.y + pny * (pMin + 0.6);
              var pdot = m.vx * pnx + m.vy * pny;
              var rest = pObj.kind === 'bumper' ? 1.18 : 0.86;
              if (pdot < 0) {
                m.vx = (m.vx - 2 * pdot * pnx) * rest + (Math.random() - 0.5) * 16;
                m.vy = (m.vy - 2 * pdot * pny) * rest;
              }
              m.hitCount += 1;
              scorePegHit(pObj, m, events, 1, true, true);
              break;
            }
          }

          if (
            m.vy > 0 &&
            Math.abs(m.y - sim.catcherY) <= m.r + 9 &&
            Math.abs(m.x - sim.catcherX) <= effW * 0.5 + m.r * 0.6
          ) {
            sim.marblesLeft += 1;
            sim.catcherFlash = 1;
            var catchPts = addRunScore(150 * getComboMult(), m);
            spawnParticles(sim.catcherX, sim.catcherY, '#34d399', 12);
            addWave(sim.catcherX, sim.catcherY, 44, '#34d399');
            addFloat(sim.catcherX, sim.catcherY - 18, tObj().fx.freeBall + ' +' + formatScore(catchPts, localeKey), '#34d399', 1.06);
            events.push({ type: 'free_ball' });
            sim.marbles.splice(mIdx, 1);
            continue;
          }

          if (m.y - m.r > sim.height - 12) {
            var inCorner = m.x < sim.width * 0.22 || m.x > sim.width * 0.78;
            if (inCorner) {
              var cb = addRunScore(Math.max(60, Math.round(m.flightScore * 0.25)), m);
              addFloat(m.x, sim.height - 42, tObj().fx.corner + ' +' + formatScore(cb, localeKey), '#c084fc', 0.96);
            }
            if (portalLv > 0 && m.portalUses < portalLv && !sim.pendingBoardClear && !sim.pendingBoardId) {
              m.portalUses += 1;
              m.y = sim.launchOriginY + 12;
              m.x = Math.max(44, Math.min(sim.width - 44, sim.width - m.x));
              m.vy = 185;
              m.vx = (Math.random() - 0.5) * 165;
              m.trail = [];
              var portalPts = addRunScore(35 * portalLv * getComboMult(), m);
              addWave(m.x, m.y, 32, '#2dd4bf');
              addFloat(
                m.x,
                m.y + 18,
                tObj().fx.portal + ' ' + m.portalUses + '/' + portalLv + ' +' + formatScore(portalPts, localeKey),
                '#2dd4bf',
                0.98
              );
            } else {
              sim.marbles.splice(mIdx, 1);
            }
          }
        }
      }

      for (var ti = 0; ti < sim.marbles.length; ti++) {
        var tm = sim.marbles[ti];
        tm.trail.push({ x: tm.x, y: tm.y });
        if (tm.trail.length > 10) tm.trail.shift();
      }

      if (sim.goldTotalInBoard > 0 && countGold(true) === 0 && !sim.pendingBoardClear) {
        sim.pendingBoardClear = true;
        sim.boardsClearedInRun += 1;
        sim.petHappyTimer = Math.max(sim.petHappyTimer, 2.6);
        if (!REDUCED_MOTION) { sim.shakeTimer = 0.2; sim.shakeAmp = 3.8; }
        var bonusCascade = 0;
        for (var ci = 0; ci < sim.pegs.length; ci++) {
          var cp2 = sim.pegs[ci];
          if (!cp2.hit && cp2.kind === 'normal') {
            cp2.hit = true;
            cp2.hitAge = 0;
            cp2.flash = 1;
            bonusCascade += 30;
            spawnParticles(cp2.x, cp2.y, '#7dd3fc', 3);
          }
        }
        var clearPts = addRunScore(500 * sim.boardsClearedInRun + bonusCascade);
        sim.marblesLeft += 1;
        addWave(sim.width * 0.5, sim.height * 0.36, 140, '#fde047');
        addFloat(sim.width * 0.5, sim.height * 0.3, tObj().fx.clear + ' +' + formatScore(clearPts, localeKey), '#fde047', 1.18);
        events.push({ type: 'board_clear' });
      }

      if (sim.playMode === 'companion') {
        var liveMilestone = Math.floor(sim.pegsHitInRun / 28);
        if (liveMilestone > sim.companionPegMilestone) {
          sim.companionPegMilestone = liveMilestone;
          var livePicked = autoPickCompanionRelic();
          if (livePicked) events.push({ type: 'auto_relic', relicId: livePicked.id, level: livePicked.level });
        }
      }

      if (sim.marbles.length === 0) {
        if (hasPendingEcho()) return events;
        sim.flightScores = {};
        if (sim.playMode === 'manual' && sim.ballScore > sim.bestRunBallScore) {
          sim.bestRunBallScore = sim.ballScore;
        }
        if (sim.playMode === 'companion') {
          sim.ballScore = 0;
          var milestone = Math.floor(sim.pegsHitInRun / 28);
          if (sim.pendingBoardClear || milestone > sim.companionPegMilestone) {
            sim.companionPegMilestone = milestone;
            var picked = autoPickCompanionRelic();
            if (picked) events.push({ type: 'auto_relic', relicId: picked.id, level: picked.level });
          }
          if (sim.pendingBoardId) {
            var nextB = sim.pendingBoardId;
            sim.pendingBoardId = null;
            sim.pendingBoardClear = false;
            rebuildBoard(nextB);
          } else if (sim.pendingBoardClear || countGold(true) === 0) {
            sim.pendingBoardClear = false;
            rebuildBoard(sim.boardId);
          }
          resetCombo();
          sim.phase = 'aiming';
          return events;
        }
        var shouldDraft = sim.marblesLeft > 0 && (sim.pendingBoardClear || sim.ballsFiredInRun === 1 || sim.ballsFiredInRun === 3);
        if (shouldDraft && openDraft()) {
          events.push({ type: 'draft_ready' });
        } else if (sim.marblesLeft > 0) {
          if (sim.pendingBoardId) {
            var nb2 = sim.pendingBoardId;
            sim.pendingBoardId = null;
            sim.pendingBoardClear = false;
            rebuildBoard(nb2);
          } else if (sim.pendingBoardClear || countGold(true) === 0) {
            sim.pendingBoardClear = false;
            rebuildBoard(sim.boardId);
          }
          sim.phase = 'aiming';
        } else {
          resetCombo();
          sim.feverTimer = 0;
          sim.phase = 'round_over';
          events.push({ type: 'round_over' });
        }
      }
      return events;
    }

    return {
      state: sim,
      resize: resize,
      startNewRun: startNewRun,
      setBoard: setBoard,
      setAimPoint: setAimPoint,
      predictAim: predictAim,
      launchMarble: launchMarble,
      launchFromKeycap: launchFromKeycap,
      triggerFlipper: triggerFlipper,
      triggerTailWhip: triggerTailWhip,
      chooseRelic: chooseRelic,
      finalizePendingBoardTransition: finalizePendingBoardTransition,
      settlePendingEchoes: settlePendingEchoes,
      isVisuallyIdle: isVisuallyIdle,
      step: step,
      addFloat: addFloat,
    };
  }

  /* ---- Runtime State & Host Bridge ---- */
  var persisted = defaultPersisted();
  var localeKey = resolveLocaleKey(typeof navigator !== 'undefined' ? navigator.language : 'zh-CN');
  var petMeta = { name: 'KuroCat', breed: 'black', renderMode: '3d', locale: localeKey };
  var skinSyncPalette = { primary: '#7dd3fc', secondary: '#c4b5fd', glow: '#38bdf8' };
  var petImgIdle = null;
  var petImgHappy = null;
  var todayKeys = 0;
  var todayClicks = 0;
  var companionKeyCounter = 0;
  var committedScore = 0;
  var committedPegs = 0;
  var committedClears = 0;
  var lastRunWasNewRecord = false;
  var saveTimer = null;
  var toastTimer = null;
  var rafId = null;
  var lastFrameMs = 0;
  var idleQuietSec = 0;
  var draggingAim = false;

  var engine = createSimulation();
  var audio = createAudio();
  var canvas = document.getElementById('pinball-canvas');
  var ctx = canvas ? canvas.getContext('2d') : null;
  var arenaWrap = document.getElementById('arena-wrap');
  var modalEl = document.getElementById('arena-modal');
  var toastEl = document.getElementById('arena-toast');

  function tObj() {
    return I18N[localeKey] || I18N['en-US'];
  }

  function activePalette() {
    if (persisted.themeId === 'skin_sync') return skinSyncPalette;
    for (var i = 0; i < THEMES.length; i++) {
      if (THEMES[i].id === persisted.themeId) {
        return { primary: THEMES[i].primary, secondary: THEMES[i].secondary, glow: THEMES[i].glow };
      }
    }
    return skinSyncPalette;
  }

  function applyThemeCss() {
    var pal = activePalette();
    var root = document.documentElement;
    root.style.setProperty('--accent-1', pal.primary);
    root.style.setProperty('--accent-2', pal.secondary);
    root.style.setProperty('--accent-glow', pal.glow);
  }

  function showToast(msg) {
    if (!toastEl) return;
    toastEl.textContent = msg;
    toastEl.classList.remove('hidden');
    if (toastTimer !== null) clearTimeout(toastTimer);
    toastTimer = setTimeout(function () {
      toastEl.classList.add('hidden');
    }, 2600);
  }

  function persistNow() {
    if (saveTimer !== null) {
      clearTimeout(saveTimer);
      saveTimer = null;
    }
    var api = window.KuroSkill;
    if (api && api.storage && typeof api.storage.set === 'function') {
      try {
        api.storage.set('state', persisted);
      } catch (e) {}
    }
  }

  function schedulePersist() {
    if (saveTimer !== null) return;
    saveTimer = setTimeout(function () {
      saveTimer = null;
      persistNow();
    }, 900);
  }

  function checkOrbitUpgrade() {
    var prev = persisted.starOrbitTier;
    var next = computeStarOrbitTier(
      persisted.totalScore,
      persisted.boardsCleared,
      persisted.bestCombo,
      persisted.discoveredRelics.length,
      prev,
    );
    if (next > prev) {
      persisted.starOrbitTier = next;
      engine.state.petHappyTimer = Math.max(engine.state.petHappyTimer, 2.8);
      audio.celebrate();
      var txt = tObj().fx.orbitUp.replace('{tier}', String(next));
      engine.addFloat(engine.state.width * 0.5, Math.max(60, engine.state.headHaloTopY - 12), txt, '#fde047', 1.15, 1.5);
      showToast(txt);
    }
  }

  function flushProgress(isRoundCommit) {
    var s = engine.state;
    var dScore = Math.max(0, s.score - committedScore);
    var dPegs = Math.max(0, s.pegsHitInRun - committedPegs);
    var dClears = Math.max(0, s.boardsClearedInRun - committedClears);
    var hasNewRelic = false;
    for (var rid in s.activeRelics) {
      if (Object.prototype.hasOwnProperty.call(s.activeRelics, rid) && persisted.discoveredRelics.indexOf(rid) < 0) {
        hasNewRelic = true;
      }
    }
    if (!isRoundCommit && dScore === 0 && dPegs === 0 && dClears === 0 && !hasNewRelic) return false;

    var prevHigh = persisted.highScore;
    committedScore = s.score;
    committedPegs = s.pegsHitInRun;
    committedClears = s.boardsClearedInRun;

    if (isRoundCommit) persisted.runsPlayed += 1;
    persisted.totalScore = addScore(persisted.totalScore, dScore);
    persisted.totalPegsHit += dPegs;
    persisted.boardsCleared += dClears;
    if (isRoundCommit) lastRunWasNewRecord = s.score > 0 && s.score > prevHigh;
    if (s.score > persisted.highScore) persisted.highScore = s.score;
    if (s.bestRunCombo > persisted.bestCombo) persisted.bestCombo = s.bestRunCombo;
    if (s.bestRunBallScore > persisted.bestSingleBall) persisted.bestSingleBall = s.bestRunBallScore;
    for (var rk in s.activeRelics) {
      if (Object.prototype.hasOwnProperty.call(s.activeRelics, rk) && persisted.discoveredRelics.indexOf(rk) < 0) {
        persisted.discoveredRelics.push(rk);
      }
    }
    persisted.unlockedThemes = computeUnlockedThemes(persisted.totalScore, persisted.bestCombo, persisted.unlockedThemes);
    checkOrbitUpgrade();
    schedulePersist();
    return true;
  }

  function beginFreshRun() {
    if (engine.state.phase !== 'round_over') {
      engine.settlePendingEchoes();
      flushProgress(false);
    }
    lastRunWasNewRecord = false;
    committedScore = 0;
    committedPegs = 0;
    committedClears = 0;
    engine.state.playMode = persisted.playMode;
    var marbles =
      persisted.playMode === 'companion'
        ? MARBLES_PER_RUN
        : persisted.ruleMode === 'focus'
          ? Math.min(MARBLES_PER_RUN, persisted.focusMarbles)
          : MARBLES_PER_RUN;
    engine.startNewRun(persisted.boardId, marbles, persisted.chargedGoldMarbles > 0);
    renderModal();
    syncUi();
    wakeLoop();
  }

  function tryLaunch() {
    var s = engine.state;
    if (persisted.playMode === 'companion') {
      var useG = persisted.chargedGoldMarbles > 0;
      if (engine.launchFromKeycap(0.2 + Math.random() * 0.6, useG, false)) {
        if (useG) persisted.chargedGoldMarbles = Math.max(0, persisted.chargedGoldMarbles - 1);
        persisted.typingLaunches += 1;
        audio.launch();
        schedulePersist();
        syncUi();
        wakeLoop();
      }
      return;
    }
    if (s.phase !== 'aiming') return;
    if (persisted.ruleMode === 'focus' && persisted.focusMarbles <= 0) {
      engine.settlePendingEchoes();
      var hadAct = s.ballsFiredInRun > 0 || s.score > 0 || s.pegsHitInRun > 0;
      s.marblesLeft = 0;
      s.combo = 0;
      s.feverTriggeredInChain = false;
      s.feverTimer = 0;
      if (hadAct) {
        flushProgress(true);
        audio.celebrate();
      }
      s.phase = 'round_over';
      renderModal();
      syncUi();
      return;
    }
    var useGold = persisted.chargedGoldMarbles > 0;
    if (!engine.launchMarble(useGold)) return;
    if (useGold) persisted.chargedGoldMarbles = Math.max(0, persisted.chargedGoldMarbles - 1);
    s.nextBallIsGold = persisted.chargedGoldMarbles > 0;
    if (persisted.ruleMode === 'focus') persisted.focusMarbles = Math.max(0, persisted.focusMarbles - 1);
    audio.launch();
    schedulePersist();
    syncUi();
    wakeLoop();
  }

  function syncGoldEligibility() {
    var nextGold = persisted.chargedGoldMarbles > 0;
    if (engine.state.nextBallIsGold !== nextGold) {
      engine.state.nextBallIsGold = nextGold;
      if (rafId === null) drawFrame();
    }
  }

  function handleSimEvents(events) {
    var dirty = false;
    for (var i = 0; i < events.length; i++) {
      var ev = events[i];
      if (ev.type === 'peg_hit') audio.peg(ev.combo, false);
      else if (ev.type === 'gold_hit') audio.peg(ev.combo, true);
      else if (ev.type === 'head_bonk') audio.bonk();
      else if (ev.type === 'flipper_save') audio.peg(3, false);
      else if (ev.type === 'tail_whip') audio.freeBall();
      else if (ev.type === 'fever') { audio.celebrate(); dirty = true; }
      else if (ev.type === 'chest_cracked') {
        audio.celebrate();
        persisted.chestsCracked += 1;
        persisted.chargedGoldMarbles = Math.min(MAX_CHARGED_GOLD_MARBLES, persisted.chargedGoldMarbles + 1);
        syncGoldEligibility();
        if (persisted.playMode === 'companion') flushProgress(false);
        dirty = true;
      } else if (ev.type === 'board_clear') {
        audio.celebrate();
        if (persisted.ruleMode === 'focus') persisted.focusMarbles = Math.min(999, persisted.focusMarbles + 1);
        if (persisted.playMode === 'companion') flushProgress(false);
        dirty = true;
      } else if (ev.type === 'free_ball') {
        audio.freeBall();
        if (persisted.ruleMode === 'focus') persisted.focusMarbles = Math.min(999, persisted.focusMarbles + 1);
        dirty = true;
      } else if (ev.type === 'auto_relic') {
        if (persisted.discoveredRelics.indexOf(ev.relicId) < 0) persisted.discoveredRelics.push(ev.relicId);
        var rName = tObj().relicNames[ev.relicId] || ev.relicId;
        engine.addFloat(engine.state.width * 0.5, Math.max(66, engine.state.headHaloTopY - 12), '✨ ' + rName + ' Lv.' + ev.level, '#c4b5fd', 1.0, 1.3);
        if (persisted.playMode === 'companion') flushProgress(false);
        dirty = true;
      } else if (ev.type === 'draft_ready') {
        renderModal();
        dirty = true;
      } else if (ev.type === 'round_over') {
        flushProgress(true);
        audio.celebrate();
        renderModal();
        dirty = true;
      }
    }
    if (dirty) syncUi();
  }

  function applyActivityDelta(weighted, keyDelta, clickDelta) {
    if (weighted <= 0) return;
    var fProg = persisted.typingProgress + weighted;
    var gainedFocus = Math.floor(fProg / KEYS_PER_FOCUS_MARBLE);
    persisted.typingProgress = fProg % KEYS_PER_FOCUS_MARBLE;
    if (gainedFocus > 0) {
      persisted.focusMarbles = Math.min(999, persisted.focusMarbles + gainedFocus);
      if (engine.state.phase === 'round_over') renderModal();
    }

    var gProg = persisted.goldChargeProgress + weighted;
    if (persisted.chargedGoldMarbles < MAX_CHARGED_GOLD_MARBLES && gProg >= KEYS_PER_GOLD_CHARGE) {
      var rawG = Math.floor(gProg / KEYS_PER_GOLD_CHARGE);
      var addG = Math.min(rawG, MAX_CHARGED_GOLD_MARBLES - persisted.chargedGoldMarbles);
      persisted.chargedGoldMarbles += addG;
      persisted.goldChargeProgress = persisted.chargedGoldMarbles >= MAX_CHARGED_GOLD_MARBLES ? 0 : gProg % KEYS_PER_GOLD_CHARGE;
    } else if (persisted.chargedGoldMarbles >= MAX_CHARGED_GOLD_MARBLES) {
      persisted.goldChargeProgress = 0;
    } else {
      persisted.goldChargeProgress = gProg;
    }
    syncGoldEligibility();

    if (persisted.playMode === 'companion') {
      companionKeyCounter += weighted;
      var launched = 0;
      while (launched < 3 && companionKeyCounter >= KEYS_PER_COMPANION_LAUNCH) {
        var normX = 0.16 + Math.random() * 0.68;
        var useGold = persisted.chargedGoldMarbles > 0;
        if (!engine.launchFromKeycap(normX, useGold, false)) break;
        companionKeyCounter -= KEYS_PER_COMPANION_LAUNCH;
        launched += 1;
        if (useGold) persisted.chargedGoldMarbles = Math.max(0, persisted.chargedGoldMarbles - 1);
        persisted.typingLaunches += 1;
        audio.launch();
      }
      companionKeyCounter = Math.min(companionKeyCounter, KEYS_PER_COMPANION_LAUNCH * 2);
      if (keyDelta > 0 || clickDelta > 0) {
        var rEvents = engine.triggerFlipper(Math.random() < 0.5, 0.2 + Math.random() * 0.6);
        if (rEvents.length > 0) handleSimEvents(rEvents);
      }
      wakeLoop();
    }
    schedulePersist();
    syncUi();
  }

  function ingestActivitySnapshot(snap) {
    if (!snap || typeof snap !== 'object') return;
    var date = String(snap.date || '');
    var keys = nonNegInt(snap.totalKeys, 0);
    var clicks = nonNegInt(snap.totalClicks, 0);
    todayKeys = keys;
    todayClicks = clicks;

    if (!persisted.lastActivityDate || persisted.lastActivityDate !== date) {
      persisted.lastActivityDate = date;
      persisted.lastActivityKeys = keys;
      persisted.lastActivityClicks = clicks;
      schedulePersist();
      syncUi();
      return;
    }
    var dKeys = Math.max(0, keys - persisted.lastActivityKeys);
    var dClicks = Math.max(0, clicks - persisted.lastActivityClicks);
    persisted.lastActivityKeys = Math.max(persisted.lastActivityKeys, keys);
    persisted.lastActivityClicks = Math.max(persisted.lastActivityClicks, clicks);
    var weighted = Math.min(600, dKeys + dClicks * MOUSE_CLICK_WEIGHT);
    if (weighted > 0) {
      applyActivityDelta(weighted, dKeys, dClicks);
    } else {
      syncUi();
    }
  }

  /* ---- Pet Snapshot & Auto Skin-Sync Color Sampling ---- */
  function samplePaletteFromImage(img) {
    try {
      var c = document.createElement('canvas');
      c.width = 48;
      c.height = 48;
      var c2 = c.getContext('2d');
      c2.drawImage(img, 0, 0, 48, 48);
      var data = c2.getImageData(0, 0, 48, 48).data;
      var rSum = 0;
      var gSum = 0;
      var bSum = 0;
      var weight = 0;
      for (var i = 0; i < data.length; i += 4) {
        var a = data[i + 3];
        if (a < 140) continue;
        var r = data[i];
        var g = data[i + 1];
        var b = data[i + 2];
        var max = Math.max(r, g, b);
        var min = Math.min(r, g, b);
        var sat = max === 0 ? 0 : (max - min) / max;
        var w = 0.25 + sat * 2.5;
        rSum += r * w;
        gSum += g * w;
        bSum += b * w;
        weight += w;
      }
      if (weight > 0) {
        var pr = ensureLuminousHex(rSum / weight, gSum / weight, bSum / weight, '#7dd3fc');
        var sec = ensureLuminousHex(bSum / weight, rSum / weight, gSum / weight, '#c4b5fd');
        skinSyncPalette = { primary: pr, secondary: sec, glow: pr };
        applyThemeCss();
      }
    } catch (e) {}
  }

  function loadDataUrlImage(dataUrl) {
    return new Promise(function (resolve) {
      if (!dataUrl || typeof dataUrl !== 'string') { resolve(null); return; }
      var img = new Image();
      img.onload = function () { resolve(img); };
      img.onerror = function () { resolve(null); };
      img.src = dataUrl;
    });
  }

  async function refreshPetSnapshots() {
    var api = window.KuroSkill;
    if (!api || !api.pet || typeof api.pet.captureSnapshot !== 'function') return;
    try {
      var resIdle = await api.pet.captureSnapshot({ pose: 'current', width: 512, height: 512 });
      if (resIdle && resIdle.dataUrl) {
        var img1 = await loadDataUrlImage(resIdle.dataUrl);
        if (img1) {
          petImgIdle = img1;
          samplePaletteFromImage(img1);
        }
      }
      var resHappy = await api.pet.captureSnapshot({ pose: 'happy', width: 512, height: 512 });
      if (resHappy && resHappy.dataUrl) {
        var img2 = await loadDataUrlImage(resHappy.dataUrl);
        if (img2) petImgHappy = img2;
      }
      drawFrame();
    } catch (e) {}
  }

  /* ---- Canvas Rendering ---- */
  function drawFallbackMascot(c, cx, cy, r, happy, pal) {
    c.save();
    c.translate(cx, cy);
    // Cute KuroCat silhouette fallback when previewed outside Tauri host
    c.fillStyle = '#141b2d';
    c.strokeStyle = pal.primary;
    c.lineWidth = 1.6;
    c.beginPath();
    c.moveTo(-r * 0.68, -r * 0.28);
    c.lineTo(-r * 0.56, -r * 0.92);
    c.lineTo(-r * 0.14, -r * 0.54);
    c.lineTo(r * 0.14, -r * 0.54);
    c.lineTo(r * 0.56, -r * 0.92);
    c.lineTo(r * 0.68, -r * 0.28);
    c.arc(0, r * 0.05, r * 0.72, -0.35, Math.PI + 0.35);
    c.closePath();
    c.fill();
    c.stroke();

    // Eyes
    c.fillStyle = happy ? '#fde047' : '#a3e635';
    if (happy) {
      c.strokeStyle = '#fde047';
      c.lineWidth = 2.4;
      c.beginPath();
      c.arc(-r * 0.25, -r * 0.02, r * 0.14, Math.PI * 1.1, Math.PI * 1.9);
      c.stroke();
      c.beginPath();
      c.arc(r * 0.25, -r * 0.02, r * 0.14, Math.PI * 1.1, Math.PI * 1.9);
      c.stroke();
    } else {
      c.beginPath();
      c.ellipse(-r * 0.25, -r * 0.02, r * 0.11, r * 0.14, 0, 0, Math.PI * 2);
      c.ellipse(r * 0.25, -r * 0.02, r * 0.11, r * 0.14, 0, 0, Math.PI * 2);
      c.fill();
    }
    // Tiny nose & smile
    c.fillStyle = '#f472b6';
    c.beginPath();
    c.arc(0, r * 0.14, r * 0.055, 0, Math.PI * 2);
    c.fill();
    c.restore();
  }

  function drawStarOrbit(c, cx, cy, rx, ry, tier, phase, pal) {
    if (tier <= 0) return;
    c.save();
    c.translate(cx, cy);
    for (var ring = 0; ring < Math.min(2, tier); ring++) {
      c.save();
      c.rotate(ring === 0 ? -0.18 : 0.22);
      c.strokeStyle = ring === 0 ? pal.primary : '#fde047';
      c.globalAlpha = 0.28 + tier * 0.08;
      c.lineWidth = 1.4 + ring * 0.4;
      c.beginPath();
      c.ellipse(0, 0, rx + ring * 10, ry + ring * 4, 0, 0, Math.PI * 2);
      c.stroke();
      c.restore();
    }
    var count = tier + 2;
    for (var i = 0; i < count; i++) {
      var ang = phase * (1.1 + tier * 0.18) + (i * Math.PI * 2) / count;
      var ox = Math.cos(ang) * (rx + 5);
      var oy = Math.sin(ang) * (ry + 3);
      c.fillStyle = i % 2 === 0 ? '#fde047' : pal.primary;
      c.globalAlpha = 0.85;
      c.beginPath();
      c.arc(ox, oy, 2.3 + tier * 0.35, 0, Math.PI * 2);
      c.fill();
    }
    c.restore();
  }

  function drawFrame() {
    if (!ctx || !canvas) return;
    var s = engine.state;
    var pal = activePalette();
    var dpr = Math.min(2, window.devicePixelRatio || 1);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, s.width, s.height);

    ctx.save();
    if (!REDUCED_MOTION && s.shakeTimer > 0) {
      var amp = s.shakeAmp * (s.shakeTimer / 0.22);
      ctx.translate((Math.random() - 0.5) * amp * 2, (Math.random() - 0.5) * amp * 2);
    }

    // Subtle cosmic backdrop rings
    ctx.strokeStyle = pal.primary;
    ctx.globalAlpha = 0.09;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(s.width * 0.5, s.headBumperY + 42, Math.min(s.width, s.height) * 0.37, 0, Math.PI * 2);
    ctx.stroke();
    ctx.globalAlpha = 1;

    // Crown Vault x2 Golden Gate
    if (s.boardId === 'crown_vault') {
      ctx.save();
      ctx.strokeStyle = '#fde047';
      ctx.lineWidth = 3 + s.gateFlash * 3;
      ctx.shadowColor = '#fde047';
      ctx.shadowBlur = 10 + s.gateFlash * 10;
      ctx.beginPath();
      ctx.moveTo(s.gateLeftX, s.gateY);
      ctx.lineTo(s.gateRightX, s.gateY);
      ctx.stroke();
      ctx.fillStyle = '#fde047';
      ctx.font = '700 10px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('👑 ×2 GATE', (s.gateLeftX + s.gateRightX) * 0.5, s.gateY - 10);
      ctx.restore();
    }

    // Center Pet Stage + Starlight Orbit + Head-Bonk Halo
    var petCx = s.width * 0.5;
    var petCy = s.headBumperY + 48;
    var bounceY = s.headBumperBounce > 0 ? Math.sin(s.headBumperBounce * Math.PI) * 7 : Math.sin(s.animPhase) * 2.2;
    var squashX = s.headBumperBounce > 0 ? 1 + s.headBumperBounce * 0.09 : 1;
    var squashY = s.headBumperBounce > 0 ? 1 - s.headBumperBounce * 0.08 : 1;
    var useHappy = s.petHappyTimer > 0 || s.feverTimer > 0;
    var petImg = useHappy && petImgHappy ? petImgHappy : petImgIdle;

    drawStarOrbit(ctx, petCx, petCy + bounceY, 72, 26, persisted.starOrbitTier, s.animPhase, pal);

    ctx.save();
    ctx.translate(petCx, petCy + bounceY);
    ctx.scale(squashX, squashY);
    if (petImg) {
      var maxSide = Math.min(138, s.width * 0.34);
      var ratio = Math.min(maxSide / petImg.width, maxSide / petImg.height);
      var dw = petImg.width * ratio;
      var dh = petImg.height * ratio;
      ctx.drawImage(petImg, -dw * 0.5, -dh * 0.5, dw, dh);
    } else {
      drawFallbackMascot(ctx, 0, 4, 46, useHappy, pal);
    }
    ctx.restore();

    // Head-Bonk Starlight Halo Arc (strictly above pet head)
    ctx.save();
    ctx.strokeStyle = s.headBumperBounce > 0 ? '#fde047' : pal.primary;
    ctx.lineWidth = 3.2 + s.headBumperBounce * 2.2;
    ctx.shadowColor = s.headBumperBounce > 0 ? '#fde047' : pal.glow;
    ctx.shadowBlur = 10 + s.headBumperBounce * 8;
    ctx.beginPath();
    ctx.arc(s.headBumperX, s.headBumperY, s.headBumperR, Math.PI * 1.18, Math.PI * 1.82);
    ctx.stroke();
    ctx.restore();

    // Crystal Chest Pinata
    if (!s.chest.cracked) {
      ctx.save();
      ctx.translate(s.chest.x, s.chest.y);
      var pulse = 1 + s.chest.flash * 0.22;
      ctx.scale(pulse, pulse);
      ctx.fillStyle = s.chest.flash > 0 ? '#fef08a' : '#c084fc';
      ctx.strokeStyle = '#fde047';
      ctx.lineWidth = 2;
      ctx.shadowColor = '#fde047';
      ctx.shadowBlur = 10;
      ctx.beginPath();
      ctx.moveTo(0, -s.chest.r);
      ctx.lineTo(s.chest.r, 0);
      ctx.lineTo(0, s.chest.r);
      ctx.lineTo(-s.chest.r, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#0f172a';
      ctx.font = '800 9px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(String(s.chest.hp), 0, 0.5);
      ctx.restore();
    }

    // Twin-Star Constellation link lines
    if (s.boardId === 'constellation') {
      ctx.save();
      ctx.strokeStyle = 'rgba(253, 224, 71, 0.24)';
      ctx.setLineDash([4, 4]);
      ctx.lineWidth = 1.2;
      for (var t1 = 0; t1 < s.pegs.length; t1++) {
        if (s.pegs[t1].pairId === undefined || s.pegs[t1].hit) continue;
        for (var t2 = t1 + 1; t2 < s.pegs.length; t2++) {
          if (s.pegs[t2].pairId === s.pegs[t1].pairId && !s.pegs[t2].hit) {
            ctx.beginPath();
            ctx.moveTo(s.pegs[t1].x, s.pegs[t1].y);
            ctx.lineTo(s.pegs[t2].x, s.pegs[t2].y);
            ctx.stroke();
          }
        }
      }
      ctx.restore();
    }

    // Pegs
    for (var pi = 0; pi < s.pegs.length; pi++) {
      var peg = s.pegs[pi];
      if (peg.hit && peg.kind !== 'bumper' && peg.hitAge > 0.32 && peg.echoTimer <= 0) continue;
      ctx.save();
      var alpha = peg.hit && peg.kind !== 'bumper' ? Math.max(0.2, 1 - peg.hitAge / 0.35) : 1;
      ctx.globalAlpha = alpha;
      var col = peg.kind === 'gold' ? '#fde047' : peg.kind === 'bumper' ? '#f472b6' : pal.primary;
      ctx.fillStyle = peg.flash > 0.2 ? '#ffffff' : col;
      ctx.shadowColor = col;
      ctx.shadowBlur = peg.kind === 'gold' ? 11 : 6;
      ctx.beginPath();
      ctx.arc(peg.x, peg.y, peg.r + peg.flash * 2.2, 0, Math.PI * 2);
      ctx.fill();
      if (peg.echoTimer > 0) {
        ctx.strokeStyle = '#93c5fd';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.arc(peg.x, peg.y, peg.r + 4 + (0.25 - peg.echoTimer) * 18, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.restore();
    }

    // Manual Aim Cannon & 1-bounce Laser Preview
    if (persisted.playMode === 'manual' && s.phase === 'aiming' && s.marblesLeft > 0) {
      var pred = engine.predictAim();
      ctx.save();
      ctx.fillStyle = s.nextBallIsGold ? '#fde047' : pal.primary;
      for (var ai = 0; ai < pred.pts.length; ai++) {
        ctx.globalAlpha = Math.max(0.14, 0.72 - ai * 0.03);
        ctx.beginPath();
        ctx.arc(pred.pts[ai].x, pred.pts[ai].y, 2.2, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    // Top Cannon Node
    ctx.save();
    ctx.translate(s.launchOriginX, s.launchOriginY);
    ctx.rotate(s.aimAngle - Math.PI * 0.5);
    ctx.fillStyle = s.nextBallIsGold ? '#fde047' : pal.primary;
    ctx.shadowColor = pal.glow;
    ctx.shadowBlur = 10;
    ctx.beginPath();
    ctx.arc(0, 0, 9.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(-3.5, 4, 7, 11);
    ctx.restore();

    // Left / Right Paw Star-Flippers
    function drawFlipper(px, py, isLeft, swing) {
      ctx.save();
      ctx.translate(px, py);
      var ang = isLeft ? 0.34 - swing * 0.78 : Math.PI - 0.34 + swing * 0.78;
      ctx.rotate(ang);
      ctx.strokeStyle = swing > 0.1 ? '#fde047' : pal.secondary;
      ctx.lineWidth = 7;
      ctx.lineCap = 'round';
      ctx.shadowColor = pal.glow;
      ctx.shadowBlur = swing > 0.1 ? 12 : 4;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(s.flipperLen, 0);
      ctx.stroke();
      ctx.restore();
    }
    drawFlipper(s.leftFlipperX, s.flipperY, true, s.leftFlipperSwing);
    drawFlipper(s.rightFlipperX, s.flipperY, false, s.rightFlipperSwing);

    // Tail-Whip Arc FX
    if (s.tailWhipArcLife > 0) {
      ctx.save();
      ctx.strokeStyle = '#fde047';
      ctx.globalAlpha = s.tailWhipArcLife / 0.34;
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.arc(s.width * 0.5, s.height - 62, s.width * 0.36, Math.PI * 1.15, Math.PI * 1.85);
      ctx.stroke();
      ctx.restore();
    }

    // Bottom Keycap Glow Strip & Ripples
    for (var kr = 0; kr < s.keyRipples.length; kr++) {
      var rObj = s.keyRipples[kr];
      ctx.save();
      ctx.strokeStyle = rObj.color;
      ctx.globalAlpha = Math.max(0, rObj.life / rObj.maxLife) * 0.75;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(rObj.x, rObj.y, rObj.r, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // Bottom Free-Ball Catcher
    var effW = s.feverTimer > 0 ? Math.round(s.catcherW * 1.25) : s.catcherW;
    ctx.save();
    ctx.fillStyle = s.catcherFlash > 0 ? '#6ee7b7' : '#34d399';
    ctx.shadowColor = '#34d399';
    ctx.shadowBlur = 10 + s.catcherFlash * 8;
    ctx.beginPath();
    ctx.roundRect(s.catcherX - effW * 0.5, s.catcherY - 5, effW, 10, 5);
    ctx.fill();
    ctx.restore();

    // Lightning Arcs & Shockwaves
    for (var li = 0; li < s.lightningArcs.length; li++) {
      var la = s.lightningArcs[li];
      ctx.save();
      ctx.strokeStyle = la.color;
      ctx.globalAlpha = Math.max(0, la.life / la.maxLife);
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(la.x1, la.y1);
      ctx.lineTo((la.x1 + la.x2) * 0.5 + (Math.random() - 0.5) * 14, (la.y1 + la.y2) * 0.5 + (Math.random() - 0.5) * 14);
      ctx.lineTo(la.x2, la.y2);
      ctx.stroke();
      ctx.restore();
    }
    for (var wi = 0; wi < s.shockwaves.length; wi++) {
      var sw = s.shockwaves[wi];
      ctx.save();
      ctx.strokeStyle = sw.color;
      ctx.globalAlpha = Math.max(0, sw.life / sw.maxLife) * 0.7;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(sw.x, sw.y, sw.r, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // Marbles & Trails
    for (var mi = 0; mi < s.marbles.length; mi++) {
      var m = s.marbles[mi];
      var mCol = m.isGold || m.tailCrit || m.gateBoosted ? '#fde047' : pal.primary;
      for (var tr = 0; tr < m.trail.length; tr++) {
        ctx.fillStyle = mCol;
        ctx.globalAlpha = ((tr + 1) / m.trail.length) * 0.34;
        ctx.beginPath();
        ctx.arc(m.trail[tr].x, m.trail[tr].y, m.r * (0.4 + 0.5 * (tr / m.trail.length)), 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.save();
      ctx.globalAlpha = 1;
      ctx.fillStyle = '#ffffff';
      ctx.strokeStyle = mCol;
      ctx.lineWidth = 2.6;
      ctx.shadowColor = mCol;
      ctx.shadowBlur = 12;
      ctx.beginPath();
      ctx.arc(m.x, m.y, m.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    // Particles
    for (var pti = 0; pti < s.particles.length; pti++) {
      var prt = s.particles[pti];
      ctx.fillStyle = prt.color;
      ctx.globalAlpha = Math.max(0, prt.life / prt.maxLife);
      ctx.beginPath();
      ctx.arc(prt.x, prt.y, prt.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    // Floating Texts (with maxWidth guard)
    for (var fti = 0; fti < s.floatingTexts.length; fti++) {
      var ft = s.floatingTexts[fti];
      ctx.save();
      ctx.globalAlpha = Math.max(0, Math.min(1, ft.life / ft.maxLife * 1.3));
      ctx.font = '800 ' + Math.round(12 * ft.scale) + 'px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#090e1c';
      ctx.fillText(ft.text, ft.x + 1, ft.y + 1, s.width - 28);
      ctx.fillStyle = ft.color;
      ctx.fillText(ft.text, ft.x, ft.y, s.width - 28);
      ctx.restore();
    }

    // Top-Left Score HUD Pill & Top-Right Combo / Relic HUD Pill (with maxWidth guard!)
    ctx.save();
    ctx.fillStyle = 'rgba(10, 16, 34, 0.78)';
    ctx.strokeStyle = 'rgba(125, 211, 252, 0.32)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.roundRect(10, 8, 122, 26, 999);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#f8fafc';
    ctx.font = '800 12px sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText('★ ' + formatScore(s.score, localeKey), 20, 21, 102);

    var rightPillText =
      s.feverTimer > 0
        ? '🔥 ×' + (s.combo || 1)
        : persisted.playMode === 'manual'
          ? '🔮 ' + s.marblesLeft + (s.combo > 1 ? ' · ' + s.combo + 'x' : '')
          : '✨ ' + (s.combo > 1 ? s.combo + 'x' : 'AUTO');
    ctx.fillStyle = 'rgba(10, 16, 34, 0.78)';
    ctx.beginPath();
    ctx.roundRect(s.width - 122, 8, 112, 26, 999);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = s.feverTimer > 0 ? '#fb923c' : '#fde047';
    ctx.textAlign = 'right';
    ctx.fillText(rightPillText, s.width - 20, 21, 94);

    // Active Relic Badges (top-left below score pill)
    var rx = 12;
    for (var rk in s.activeRelics) {
      if (!Object.prototype.hasOwnProperty.call(s.activeRelics, rk) || !s.activeRelics[rk]) continue;
      var icon = '✨';
      for (var ri = 0; ri < RELICS.length; ri++) {
        if (RELICS[ri].id === rk) icon = RELICS[ri].icon;
      }
      ctx.fillStyle = 'rgba(10, 16, 34, 0.82)';
      ctx.strokeStyle = 'rgba(253, 224, 71, 0.35)';
      ctx.beginPath();
      ctx.roundRect(rx, 40, 44, 19, 999);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#fde047';
      ctx.font = '700 10px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(icon + 'L' + s.activeRelics[rk], rx + 22, 50);
      rx += 48;
    }
    ctx.restore();

    ctx.restore();
  }

  /* ---- DOM UI Synchronization ---- */
  function renderBoardsAndThemes() {
    var txt = tObj();
    var bp = document.getElementById('board-pills');
    if (bp) {
      if (bp.children.length !== BOARDS.length) {
        bp.textContent = '';
        for (var i = 0; i < BOARDS.length; i++) {
          (function (b) {
            var btn = document.createElement('button');
            btn.type = 'button';
            btn.className = 'board-pill';
            btn.dataset.boardId = b.id;
            btn.addEventListener('click', function () {
              persisted.boardId = b.id;
              engine.setBoard(b.id);
              schedulePersist();
              renderBoardsAndThemes();
              wakeLoop();
            });
            bp.appendChild(btn);
          })(BOARDS[i]);
        }
      }
      for (var bi = 0; bi < BOARDS.length; bi++) {
        var bItem = BOARDS[bi];
        var bBtn = bp.children[bi];
        if (!bBtn) continue;
        var bActive = persisted.boardId === bItem.id;
        var bText = bItem.icon + ' ' + (txt.boards[bItem.id] || bItem.id);
        if (bBtn.textContent !== bText) bBtn.textContent = bText;
        bBtn.classList.toggle('active', bActive);
        bBtn.setAttribute('aria-pressed', bActive ? 'true' : 'false');
      }
    }
    var td = document.getElementById('theme-dots');
    if (td) {
      if (td.children.length !== THEMES.length) {
        td.textContent = '';
        for (var j = 0; j < THEMES.length; j++) {
          (function (th) {
            var btn = document.createElement('button');
            btn.type = 'button';
            btn.className = 'theme-dot';
            btn.dataset.themeId = th.id;
            btn.addEventListener('click', function () {
              if (persisted.unlockedThemes.indexOf(th.id) < 0) return;
              persisted.themeId = th.id;
              applyThemeCss();
              schedulePersist();
              renderBoardsAndThemes();
              drawFrame();
            });
            td.appendChild(btn);
          })(THEMES[j]);
        }
      }
      for (var ti = 0; ti < THEMES.length; ti++) {
        var thItem = THEMES[ti];
        var tBtn = td.children[ti];
        if (!tBtn) continue;
        var unlocked = persisted.unlockedThemes.indexOf(thItem.id) >= 0;
        var tActive = persisted.themeId === thItem.id;
        var pCol = thItem.id === 'skin_sync' && skinSyncPalette ? skinSyncPalette.primary : thItem.primary;
        var sCol = thItem.id === 'skin_sync' && skinSyncPalette ? skinSyncPalette.secondary : thItem.secondary;
        tBtn.classList.toggle('active', tActive);
        tBtn.classList.toggle('locked', !unlocked);
        tBtn.style.background = 'linear-gradient(135deg, ' + pCol + ', ' + sCol + ')';
        tBtn.title = thItem.icon + ' ' + (txt.themes[thItem.id] || thItem.id);
        tBtn.disabled = !unlocked;
        tBtn.setAttribute('aria-pressed', tActive ? 'true' : 'false');
      }
    }
  }

  function renderModal() {
    if (!modalEl) return;
    var s = engine.state;
    var txt = tObj();
    if (s.phase !== 'draft' && s.phase !== 'round_over') {
      modalEl.classList.add('hidden');
      modalEl.textContent = '';
      return;
    }
    var wasHidden = modalEl.classList.contains('hidden');
    var prevFocusIdx = -1;
    if (!wasHidden && document.activeElement && modalEl.contains(document.activeElement)) {
      var prevBtns = modalEl.querySelectorAll('button');
      for (var fi = 0; fi < prevBtns.length; fi++) {
        if (prevBtns[fi] === document.activeElement) {
          prevFocusIdx = fi;
          break;
        }
      }
    }
    modalEl.classList.remove('hidden');
    modalEl.textContent = '';
    var card = document.createElement('div');
    card.className = 'modal-card';

    if (s.phase === 'draft') {
      var title = document.createElement('div');
      title.className = 'modal-title';
      title.textContent = txt.draftTitle;
      var sub = document.createElement('div');
      sub.className = 'modal-sub';
      sub.textContent = txt.draftSub;
      var grid = document.createElement('div');
      grid.className = 'draft-grid' + (s.draftOptions.length === 2 ? ' cols-2' : s.draftOptions.length === 1 ? ' cols-1' : '');
      for (var i = 0; i < s.draftOptions.length; i++) {
        (function (opt) {
          var b = document.createElement('button');
          b.type = 'button';
          b.className = 'draft-card';
          var ico = document.createElement('span');
          ico.className = 'draft-ico';
          ico.textContent = opt.spec.icon;
          var nm = document.createElement('span');
          nm.className = 'draft-name';
          nm.textContent = txt.relicNames[opt.spec.id] || opt.spec.id;
          var lv = document.createElement('span');
          lv.className = 'draft-lv';
          lv.textContent = 'Lv.' + opt.nextLevel;
          var desc = document.createElement('span');
          desc.className = 'draft-desc';
          desc.textContent = txt.relicDescs[opt.spec.id] || '';
          b.append(ico, nm, lv, desc);
          b.addEventListener('click', function () {
            engine.chooseRelic(opt.spec.id);
            audio.freeBall();
            schedulePersist();
            renderModal();
            syncUi();
            wakeLoop();
          });
          grid.appendChild(b);
        })(s.draftOptions[i]);
      }
      card.append(title, sub, grid);
    } else {
      var t2 = document.createElement('div');
      t2.className = 'modal-title';
      t2.textContent = txt.roundOver;
      var s2 = document.createElement('div');
      s2.className = 'modal-sub';
      var outFocus = persisted.ruleMode === 'focus' && persisted.focusMarbles <= 0;
      s2.textContent = outFocus ? txt.outOfMarbles : lastRunWasNewRecord ? txt.newRecord : petMeta.name + ' · Lv.' + persisted.starOrbitTier;
      var sg = document.createElement('div');
      sg.className = 'summary-grid';
      var items = [
        [txt.runScore, formatScore(s.score, localeKey)],
        [txt.runCombo, s.bestRunCombo + 'x'],
        [txt.runBall, formatScore(s.bestRunBallScore, localeKey)],
        [txt.runClears, String(s.boardsClearedInRun)],
      ];
      for (var k = 0; k < items.length; k++) {
        var box = document.createElement('div');
        box.className = 'summary-box';
        var lb = document.createElement('span');
        lb.textContent = items[k][0];
        var vl = document.createElement('strong');
        vl.textContent = items[k][1];
        box.append(lb, vl);
        sg.appendChild(box);
      }
      var acts = document.createElement('div');
      acts.className = 'modal-actions';
      var primaryBtn = document.createElement('button');
      primaryBtn.type = 'button';
      primaryBtn.className = 'modal-btn primary';
      primaryBtn.textContent = outFocus ? txt.switchCasual : txt.playAgain;
      primaryBtn.addEventListener('click', function () {
        if (outFocus) persisted.ruleMode = 'casual';
        beginFreshRun();
      });
      var cardBtn = document.createElement('button');
      cardBtn.type = 'button';
      cardBtn.className = 'modal-btn';
      cardBtn.textContent = '📷 PNG';
      cardBtn.addEventListener('click', function () {
        void exportTrophyCard(false);
      });
      acts.append(primaryBtn, cardBtn);
      card.append(t2, s2, sg, acts);
    }
    modalEl.appendChild(card);
    if (wasHidden || prevFocusIdx >= 0) {
      var modalBtns = card.querySelectorAll('button');
      var targetBtn = modalBtns[prevFocusIdx >= 0 ? Math.min(prevFocusIdx, modalBtns.length - 1) : 0];
      if (targetBtn && typeof targetBtn.focus === 'function') {
        targetBtn.focus();
      }
    }
  }

  function syncUi() {
    syncGoldEligibility();
    var txt = tObj();
    var byId = function (id) { return document.getElementById(id); };
    if (byId('skill-title')) byId('skill-title').textContent = txt.title;
    if (byId('pet-subtitle')) byId('pet-subtitle').textContent = petMeta.name + ' · ' + txt.subOffline;
    if (byId('orbit-badge')) byId('orbit-badge').textContent = '🪐 Lv.' + persisted.starOrbitTier;
    if (byId('btn-mode-companion')) {
      byId('btn-mode-companion').textContent = txt.companion;
      byId('btn-mode-companion').classList.toggle('active', persisted.playMode === 'companion');
    }
    if (byId('btn-mode-manual')) {
      byId('btn-mode-manual').textContent = txt.manual;
      byId('btn-mode-manual').classList.toggle('active', persisted.playMode === 'manual');
    }
    if (byId('btn-rule-casual')) {
      byId('btn-rule-casual').textContent = txt.casual;
      byId('btn-rule-casual').classList.toggle('active', persisted.ruleMode === 'casual');
    }
    if (byId('btn-rule-focus')) {
      byId('btn-rule-focus').textContent = txt.focus;
      byId('btn-rule-focus').classList.toggle('active', persisted.ruleMode === 'focus');
    }
    if (byId('charge-text')) {
      byId('charge-text').textContent = '⭐ ' + persisted.chargedGoldMarbles + ' · 🔮 ' + persisted.focusMarbles;
    }
    if (byId('charge-fill')) {
      var pct = Math.min(100, Math.round((persisted.typingProgress / KEYS_PER_FOCUS_MARBLE) * 100));
      byId('charge-fill').style.width = pct + '%';
    }
    if (byId('btn-launch')) byId('btn-launch').textContent = persisted.playMode === 'companion' ? txt.launchCompanion : txt.launch;
    if (byId('btn-flip-left')) byId('btn-flip-left').textContent = txt.leftPaw;
    if (byId('btn-flip-right')) byId('btn-flip-right').textContent = txt.rightPaw;
    if (byId('btn-tail-whip')) byId('btn-tail-whip').textContent = txt.tailWhip;
    if (byId('btn-mute')) {
      byId('btn-mute').textContent = persisted.muted ? '🔇' : '🔊';
      byId('btn-mute').setAttribute('aria-pressed', persisted.muted ? 'true' : 'false');
    }
    if (byId('lbl-high')) byId('lbl-high').textContent = txt.high;
    if (byId('lbl-total')) byId('lbl-total').textContent = txt.total;
    if (byId('lbl-combo')) byId('lbl-combo').textContent = txt.combo;
    if (byId('lbl-best-ball')) byId('lbl-best-ball').textContent = txt.bestBall;
    if (byId('lbl-relics')) byId('lbl-relics').textContent = txt.relics;
    if (byId('lbl-today')) byId('lbl-today').textContent = txt.today;
    if (byId('hint-line')) byId('hint-line').textContent = txt.hint;

    if (byId('val-high')) byId('val-high').textContent = formatScore(persisted.highScore, localeKey);
    if (byId('val-total')) byId('val-total').textContent = formatScore(persisted.totalScore, localeKey);
    if (byId('val-combo')) byId('val-combo').textContent = persisted.bestCombo + 'x';
    if (byId('val-best-ball')) byId('val-best-ball').textContent = formatScore(persisted.bestSingleBall, localeKey);
    if (byId('val-relics')) byId('val-relics').textContent = persisted.discoveredRelics.length + '/' + RELICS.length;
    if (byId('val-today')) byId('val-today').textContent = formatScore(todayKeys, localeKey) + '/' + formatScore(todayClicks, localeKey);
    renderBoardsAndThemes();
  }

  /* ---- 960x640 Trophy Card PNG Export ---- */
  function buildTrophyCardDataUrl() {
    var c = document.createElement('canvas');
    c.width = 960;
    c.height = 640;
    var g = c.getContext('2d');
    var pal = activePalette();
    var txt = tObj();

    var bg = g.createLinearGradient(0, 0, 960, 640);
    bg.addColorStop(0, '#0f1730');
    bg.addColorStop(1, '#070b18');
    g.fillStyle = bg;
    g.fillRect(0, 0, 960, 640);

    var rad = g.createRadialGradient(255, 320, 20, 255, 320, 280);
    rad.addColorStop(0, 'rgba(56, 189, 248, 0.24)');
    rad.addColorStop(1, 'rgba(56, 189, 248, 0)');
    g.fillStyle = rad;
    g.fillRect(0, 0, 960, 640);

    g.strokeStyle = 'rgba(125, 211, 252, 0.32)';
    g.lineWidth = 2;
    g.beginPath();
    g.roundRect(26, 26, 908, 588, 28);
    g.stroke();

    // Left showcase: real pet snapshot + Starlight Orbit
    drawStarOrbit(g, 255, 320, 150, 56, Math.max(1, persisted.starOrbitTier), 0.7, pal);
    var pImg = petImgHappy || petImgIdle;
    if (pImg) {
      var scale = Math.min(280 / pImg.width, 280 / pImg.height);
      var pw = pImg.width * scale;
      var ph = pImg.height * scale;
      g.drawImage(pImg, 255 - pw * 0.5, 315 - ph * 0.5, pw, ph);
    } else {
      drawFallbackMascot(g, 255, 320, 108, true, pal);
    }

    // Right stats column
    g.fillStyle = pal.primary;
    g.font = '800 36px sans-serif';
    g.fillText(txt.title, 470, 108, 440);
    g.fillStyle = '#94a3b8';
    g.font = '600 18px sans-serif';
    g.fillText(petMeta.name + ' · ' + txt.cardSub, 470, 144, 440);

    var cards = [
      [txt.high, formatScore(persisted.highScore, localeKey), '#fde047'],
      [txt.total, formatScore(persisted.totalScore, localeKey), pal.primary],
      [txt.combo, persisted.bestCombo + 'x', '#fb923c'],
      [txt.bestBall, formatScore(persisted.bestSingleBall, localeKey), '#c4b5fd'],
      [txt.cardOrbit, 'Lv.' + persisted.starOrbitTier + ' / 4', '#34d399'],
      [txt.cardKeys, formatScore(todayKeys, localeKey) + ' / ' + formatScore(todayClicks, localeKey), '#7dd3fc'],
    ];
    for (var i = 0; i < cards.length; i++) {
      var col = i % 2;
      var row = Math.floor(i / 2);
      var bx = 470 + col * 218;
      var by = 186 + row * 116;
      g.fillStyle = 'rgba(15, 23, 42, 0.85)';
      g.strokeStyle = 'rgba(148, 163, 184, 0.22)';
      g.lineWidth = 1.5;
      g.beginPath();
      g.roundRect(bx, by, 202, 98, 16);
      g.fill();
      g.stroke();
      g.fillStyle = '#94a3b8';
      g.font = '600 15px sans-serif';
      g.fillText(cards[i][0], bx + 18, by + 32, 166);
      g.fillStyle = cards[i][2];
      g.font = '800 30px sans-serif';
      g.fillText(cards[i][1], bx + 18, by + 74, 166);
    }

    // Discovered relics row
    var relicLine = '';
    for (var r = 0; r < RELICS.length; r++) {
      relicLine += persisted.discoveredRelics.indexOf(RELICS[r].id) >= 0 ? RELICS[r].icon + ' ' : '· ';
    }
    g.fillStyle = '#cbd5e1';
    g.font = '600 18px sans-serif';
    g.fillText(txt.relics + ' (' + persisted.discoveredRelics.length + '/' + RELICS.length + '):  ' + relicLine, 64, 548, 830);

    g.fillStyle = '#64748b';
    g.font = '500 14px sans-serif';
    g.fillText('KuroCat Skill · KCS-STARLIGHT-PINBALL · Author: NanamiAshimato (@nix18) · MIT', 64, 586, 830);

    return c.toDataURL('image/png');
  }

  async function exportTrophyCard(copyOnly) {
    var txt = tObj();
    var dataUrl = buildTrophyCardDataUrl();
    var api = window.KuroSkill;
    try {
      if (api && api.image) {
        if (copyOnly && typeof api.image.copyPng === 'function') {
          await api.image.copyPng(dataUrl);
          showToast(txt.copiedPng);
          return;
        }
        if (!copyOnly && typeof api.image.savePng === 'function') {
          await api.image.savePng(dataUrl, 'KuroCat-Starlight-Pinball.png');
          showToast(txt.savedPng);
          return;
        }
      }
      // Browser standalone preview fallback
      var a = document.createElement('a');
      a.href = dataUrl;
      a.download = 'KuroCat-Starlight-Pinball.png';
      a.click();
      showToast(txt.savedPng);
    } catch (e) {
      showToast(txt.exportFail);
    }
  }

  /* ---- Animation Loop with True 0-FPS Companion Idle Sleep ---- */
  function wakeLoop() {
    idleQuietSec = 0;
    if (rafId !== null) return;
    lastFrameMs = performance.now();
    function tick(now) {
      var dt = Math.min(0.05, Math.max(0.004, (now - lastFrameMs) / 1000));
      lastFrameMs = now;
      var events = engine.step(dt);
      if (events.length > 0) handleSimEvents(events);
      drawFrame();

      if (persisted.playMode === 'companion' && engine.isVisuallyIdle()) {
        idleQuietSec += dt;
        if (idleQuietSec >= 1.8) {
          if (flushProgress(false)) syncUi();
          if (!engine.isVisuallyIdle()) {
            idleQuietSec = 0;
            rafId = requestAnimationFrame(tick);
            return;
          }
          rafId = null;
          return;
        }
      } else {
        idleQuietSec = 0;
      }
      rafId = requestAnimationFrame(tick);
    }
    rafId = requestAnimationFrame(tick);
  }

  function resizeCanvas() {
    if (!canvas || !arenaWrap) return;
    var rect = arenaWrap.getBoundingClientRect();
    var w = Math.max(280, Math.round(rect.width || 452));
    var h = Math.max(290, Math.round(rect.height || 468));
    var dpr = Math.min(2, window.devicePixelRatio || 1);
    if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
    }
    engine.resize(w, h);
    drawFrame();
  }

  /* ---- Input & Controls Binding ---- */
  function bindEvents() {
    var byId = function (id) { return document.getElementById(id); };
    if (byId('btn-mode-companion')) {
      byId('btn-mode-companion').addEventListener('click', function () {
        if (persisted.playMode === 'companion') return;
        engine.settlePendingEchoes();
        flushProgress(false);
        persisted.playMode = 'companion';
        engine.state.playMode = 'companion';
        engine.state.draftOptions = [];
        var transitionEvents = engine.finalizePendingBoardTransition();
        if (engine.state.phase === 'draft' || engine.state.phase === 'round_over') {
          engine.state.phase = 'aiming';
        }
        if (transitionEvents.length > 0) handleSimEvents(transitionEvents);
        renderModal();
        schedulePersist();
        syncUi();
        wakeLoop();
      });
    }
    if (byId('btn-mode-manual')) {
      byId('btn-mode-manual').addEventListener('click', function () {
        if (persisted.playMode === 'manual') return;
        engine.settlePendingEchoes();
        flushProgress(false);
        persisted.playMode = 'manual';
        beginFreshRun();
        schedulePersist();
      });
    }
    if (byId('btn-rule-casual')) {
      byId('btn-rule-casual').addEventListener('click', function () {
        persisted.ruleMode = 'casual';
        beginFreshRun();
        schedulePersist();
      });
    }
    if (byId('btn-rule-focus')) {
      byId('btn-rule-focus').addEventListener('click', function () {
        persisted.ruleMode = 'focus';
        beginFreshRun();
        schedulePersist();
      });
    }
    if (byId('btn-launch')) byId('btn-launch').addEventListener('click', tryLaunch);
    if (byId('btn-flip-left')) {
      byId('btn-flip-left').addEventListener('click', function () {
        handleSimEvents(engine.triggerFlipper(true, 0.24));
        wakeLoop();
      });
    }
    if (byId('btn-flip-right')) {
      byId('btn-flip-right').addEventListener('click', function () {
        handleSimEvents(engine.triggerFlipper(false, 0.76));
        wakeLoop();
      });
    }
    if (byId('btn-tail-whip')) {
      byId('btn-tail-whip').addEventListener('click', function () {
        handleSimEvents(engine.triggerTailWhip(0.5));
        wakeLoop();
      });
    }
    if (byId('btn-reset')) byId('btn-reset').addEventListener('click', beginFreshRun);
    if (byId('btn-mute')) {
      byId('btn-mute').addEventListener('click', function () {
        persisted.muted = !persisted.muted;
        schedulePersist();
        syncUi();
      });
    }
    if (byId('btn-save-card')) byId('btn-save-card').addEventListener('click', function () { void exportTrophyCard(false); });
    if (byId('btn-copy-card')) byId('btn-copy-card').addEventListener('click', function () { void exportTrophyCard(true); });

    if (canvas) {
      function canvasPos(ev) {
        var r = canvas.getBoundingClientRect();
        return { x: ev.clientX - r.left, y: ev.clientY - r.top };
      }
      canvas.addEventListener('pointermove', function (ev) {
        var p = canvasPos(ev);
        if (persisted.playMode === 'manual') {
          engine.setAimPoint(p.x, p.y);
          if (rafId === null) drawFrame();
        }
      });
      canvas.addEventListener('pointerdown', function (ev) {
        if (document.activeElement && document.activeElement !== document.body && typeof document.activeElement.blur === 'function') {
          document.activeElement.blur();
        }
        var p = canvasPos(ev);
        draggingAim = true;
        if (persisted.playMode === 'manual') {
          engine.setAimPoint(p.x, p.y);
          tryLaunch();
        } else {
          var normX = Math.max(0.14, Math.min(0.86, p.x / Math.max(1, engine.state.width)));
          var useG = persisted.chargedGoldMarbles > 0;
          if (engine.launchFromKeycap(normX, useG, false)) {
            if (useG) persisted.chargedGoldMarbles = Math.max(0, persisted.chargedGoldMarbles - 1);
            persisted.typingLaunches += 1;
            audio.launch();
            schedulePersist();
            syncUi();
            wakeLoop();
          }
        }
      });
      window.addEventListener('pointerup', function () { draggingAim = false; });
    }

    window.addEventListener('keydown', function (ev) {
      if (ev.repeat) return;
      var modalOpen =
        engine.state.phase === 'draft' ||
        engine.state.phase === 'round_over' ||
        (modalEl && !modalEl.classList.contains('hidden'));
      if (modalOpen) return;

      var targetEl = ev.target && ev.target.nodeType === 1 ? ev.target : document.activeElement;
      var onInteractiveControl = Boolean(
        targetEl &&
          typeof targetEl.closest === 'function' &&
          targetEl.closest('button, a, input, select, textarea, [role="button"]')
      );
      var code = ev.code || '';
      if (code === 'Space') {
        if (onInteractiveControl) return;
        ev.preventDefault();
        tryLaunch();
      } else if (code === 'KeyZ' || code === 'ArrowLeft') {
        ev.preventDefault();
        if (persisted.playMode === 'manual' && engine.state.phase === 'aiming') {
          engine.state.aimAngle = Math.min(Math.PI - 0.24, engine.state.aimAngle + 0.08);
          drawFrame();
        } else {
          handleSimEvents(engine.triggerFlipper(true, 0.24));
          wakeLoop();
        }
      } else if (code === 'KeyX' || code === 'ArrowRight') {
        ev.preventDefault();
        if (persisted.playMode === 'manual' && engine.state.phase === 'aiming') {
          engine.state.aimAngle = Math.max(0.24, engine.state.aimAngle - 0.08);
          drawFrame();
        } else {
          handleSimEvents(engine.triggerFlipper(false, 0.76));
          wakeLoop();
        }
      } else if (code === 'Enter' || code === 'ShiftLeft' || code === 'ShiftRight') {
        if (code === 'Enter' && onInteractiveControl) return;
        ev.preventDefault();
        handleSimEvents(engine.triggerTailWhip(0.5));
        wakeLoop();
      }
    });

    window.addEventListener('resize', resizeCanvas);
    window.addEventListener('beforeunload', function () {
      engine.settlePendingEchoes();
      flushProgress(false);
      persistNow();
    });
  }

  /* ---- Bootstrap ---- */
  async function init() {
    var api = window.KuroSkill;
    if (api && typeof api.ready === 'function') {
      try {
        var readyInfo = await api.ready();
        if (readyInfo && readyInfo.locale) localeKey = resolveLocaleKey(readyInfo.locale);
        if (readyInfo && readyInfo.petMeta) {
          petMeta = {
            name: String(readyInfo.petMeta.name || 'KuroCat'),
            breed: String(readyInfo.petMeta.breed || 'black'),
            renderMode: String(readyInfo.petMeta.renderMode || '3d'),
            locale: localeKey,
          };
        }
      } catch (e) {}
    }

    if (api && api.storage && typeof api.storage.get === 'function') {
      try {
        var saved = await api.storage.get('state');
        if (saved && typeof saved === 'object') {
          persisted = normalizePersisted(saved);
        }
      } catch (e) {}
    }

    if (api && api.pet && typeof api.pet.getMeta === 'function') {
      try {
        var pm = await api.pet.getMeta();
        if (pm && typeof pm === 'object') {
          petMeta.name = String(pm.name || petMeta.name);
          petMeta.breed = String(pm.breed || petMeta.breed);
          if (pm.locale) localeKey = resolveLocaleKey(pm.locale);
        }
      } catch (e) {}
    }

    applyThemeCss();
    bindEvents();
    resizeCanvas();
    beginFreshRun();
    syncUi();

    void refreshPetSnapshots();

    if (api && api.activity && typeof api.activity.getDay === 'function') {
      try {
        var daySnap = await api.activity.getDay();
        ingestActivitySnapshot(daySnap);
      } catch (e) {}
      setInterval(function () {
        if (document.hidden) return;
        api.activity.getDay().then(ingestActivitySnapshot).catch(function () {});
      }, 1500);
    }

    if (api && typeof api.on === 'function') {
      api.on('activity-tick', function (payload) {
        ingestActivitySnapshot(payload);
      });
      api.on('pet-changed', function (payload) {
        if (payload && typeof payload === 'object') {
          petMeta.name = String(payload.name || petMeta.name);
          petMeta.breed = String(payload.breed || petMeta.breed);
          if (payload.locale) localeKey = resolveLocaleKey(payload.locale);
          syncUi();
        }
        void refreshPetSnapshots();
      });
    }

    // Standalone demo preview helper for automated verification (strictly offline, no side effects)
    window.__kuroPinballSkill = {
      getState: function () { return { persisted: persisted, sim: engine.state, locale: localeKey }; },
      launch: tryLaunch,
      setPlayMode: function (mode) {
        persisted.playMode = mode === 'manual' ? 'manual' : 'companion';
        beginFreshRun();
      },
      setBoard: function (id) {
        persisted.boardId = id;
        engine.setBoard(id);
        renderBoardsAndThemes();
        drawFrame();
      },
      triggerActivity: function (keys, clicks) {
        applyActivityDelta(keys + clicks * MOUSE_CLICK_WEIGHT, keys, clicks);
      },
      openDraftDemo: function () {
        engine.state.marblesLeft = 3;
        engine.state.marbles = [];
        engine.state.phase = 'playing';
        engine.state.ballsFiredInRun = 1;
        handleSimEvents(engine.step(0.016));
      },
      renderTrophyCard: buildTrophyCardDataUrl,
    };
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', function () { void init(); });
  } else {
    void init();
  }
})();
