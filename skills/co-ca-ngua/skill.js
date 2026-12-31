// Co ca ngua / Horse Race Ludo for KuroCat. Built from src/ (JSX compiled to plain JS, not minified).
(async () => {
  const K = window.KuroSkill
  if (K) try {
    const d = await K.ready()
    window.__ccnNgonNgu = d && d.locale
    window.__ccnPhong = (d && d.room) || null
    window.__ccnKho = (await K.storage.get('cai-dat')) || {}
  } catch (e) { console.warn(e) }
(function(react_dom_client, react, react_dom, react_jsx_runtime, three, three_examples_jsm_environments_RoomEnvironment_js, three_examples_jsm_geometries_RoundedBoxGeometry_js, three_examples_jsm_utils_BufferGeometryUtils_js) {
	// \0rolldown/runtime.js
	var __create = Object.create;
	var __defProp = Object.defineProperty;
	var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
	var __getOwnPropNames = Object.getOwnPropertyNames;
	var __getProtoOf = Object.getPrototypeOf;
	var __hasOwnProp = Object.prototype.hasOwnProperty;
	var __esmMin = (fn, res, err) => () => {
		if (err) throw err[0];
		try {
			return fn && (res = fn(fn = 0)), res;
		} catch (e) {
			throw err = [e], e;
		}
	};
	var __exportAll = (all, flags) => {
		let target = Object.setPrototypeOf({}, null);
		for (var name in all) __defProp(target, name, {
			get: all[name],
			enumerable: true
		});
		if (!(flags & 1)) __defProp(target, Symbol.toStringTag, { value: "Module" });
		return flags & 2 ? target : Object.preventExtensions(target);
	};
	var __copyProps = (to, from, except, desc) => {
		if (from && typeof from === "object" || typeof from === "function") {
			for (let key of __getOwnPropNames(from)) if (!__hasOwnProp.call(to, key) && key !== except) {
				desc = __getOwnPropDesc(from, key);
				__defProp(to, key, {
					get: desc && desc.get && !desc.configurable ? desc.get : () => from[key],
					enumerable: !desc || desc.enumerable
				});
			}
		}
		return to;
	};
	var __toESM = (mod, isNodeMode, target) => (target = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(isNodeMode || !mod || !mod.__esModule || !__hasOwnProp.call(mod, "default") ? __defProp(target, "default", {
		value: mod,
		enumerable: true
	}) : target, mod));
	three = __toESM(three, 1);
	// ma/kho.js
	var m, hen, ghi, kho;
	var init_kho = __esmMin((() => {
		m = new Map(Object.entries(globalThis.__ccnKho || {}));
		hen = 0;
		ghi = () => {
			clearTimeout(hen);
			hen = setTimeout(() => {
				try {
					globalThis.KuroSkill?.storage?.set("cai-dat", Object.fromEntries(m))?.catch?.(() => {});
				} catch {}
			}, 400);
		};
		kho = {
			getItem: (k) => m.has(k) ? m.get(k) : null,
			setItem: (k, v) => {
				m.set(k, String(v));
				ghi();
			}
		};
	}));
	// ma/hinh.js
	var bang, H, buf, NGUA;
	var init_hinh = __esmMin((() => {
		bang = window.CCN_IMAGES;
		H = (ten) => bang[ten] || (console.warn("thiếu hình", ten), "");
		buf = null;
		NGUA = () => {
			if (buf) return buf;
			const s = atob(window.CCN_HORSE), a = new Uint8Array(s.length);
			for (let i = 0; i < s.length; i++) a[i] = s.charCodeAt(i);
			return buf = a.buffer;
		};
	}));
	// ma/sfx.js
	function unlockSfx() {
		if (!ac) {
			const AC = window.AudioContext || window.webkitAudioContext;
			if (!AC) return;
			ac = new AC();
			master = ac.createGain();
			master.connect(ac.destination);
			musicGain = ac.createGain();
			musicGain.connect(ac.destination);
			applyVol();
		}
		if (ac.state === "suspended") ac.resume().catch(() => {});
		if (music.el && !music.node) try {
			music.node = ac.createMediaElementSource(music.el);
			music.node.connect(musicGain);
		} catch {}
		if (music.want && music.el && music.el.paused) music.el.play().catch(() => {});
	}
	function setMuted(v) {
		muted = v;
		try {
			kho.setItem("aecg-fl-mute", v ? "1" : "0");
		} catch {}
		applyVol();
	}
	function setVolumes({ sfx, music: m }) {
		if (sfx !== void 0) {
			sfxVol = sfx;
			try {
				kho.setItem("aecg-sfx-vol", String(sfx));
			} catch {}
		}
		if (m !== void 0) {
			musicVol = m;
			try {
				kho.setItem("aecg-bgm-vol", String(m));
			} catch {}
		}
		applyVol();
	}
	function tone(type, f0, f1, dur, vol = .5, delay = 0) {
		if (!ac || off()) return;
		const t = ac.currentTime + delay;
		const o = ac.createOscillator();
		const g = ac.createGain();
		o.type = type;
		o.frequency.setValueAtTime(f0, t);
		o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
		g.gain.setValueAtTime(vol, t);
		g.gain.exponentialRampToValueAtTime(.001, t + dur);
		o.connect(g).connect(master);
		o.start(t);
		o.stop(t + dur + .02);
	}
	function noise(dur, vol = .5, freq = 1200, delay = 0) {
		if (!ac || off()) return;
		const t = ac.currentTime + delay;
		const len = Math.ceil(ac.sampleRate * dur);
		const buf = ac.createBuffer(1, len, ac.sampleRate);
		const d = buf.getChannelData(0);
		for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
		const src = ac.createBufferSource();
		src.buffer = buf;
		const f = ac.createBiquadFilter();
		f.type = "lowpass";
		f.frequency.value = freq;
		const g = ac.createGain();
		g.gain.setValueAtTime(vol, t);
		g.gain.exponentialRampToValueAtTime(.001, t + dur);
		src.connect(f).connect(g).connect(master);
		src.start(t);
	}
	function mnote(type, midi, t, dur, vol) {
		const o = ac.createOscillator(), g = ac.createGain();
		o.type = type;
		o.frequency.value = hz(midi);
		g.gain.setValueAtTime(1e-4, t);
		g.gain.linearRampToValueAtTime(vol, t + .015);
		g.gain.exponentialRampToValueAtTime(8e-4, t + dur);
		o.connect(g).connect(musicGain);
		o.start(t);
		o.stop(t + dur + .03);
	}
	function tuneTick() {
		if (!ac || ac.state !== "running") return;
		if (tune.at < ac.currentTime) tune.at = ac.currentTime + .05;
		while (tune.at < ac.currentTime + .4) {
			const i = tune.step % 8, bar = Math.floor(tune.step / 8) % 16, c = CH[bar % 4], t = tune.at;
			if (!off() && musicVol > 0) {
				if (i === 0 || i === 4) mnote("sine", c[0] - 12, t, BEAT * 3.6, .2);
				mnote("triangle", [
					c[0] + 12,
					c[1] + 12,
					c[2] + 12,
					c[1] + 12,
					c[0] + 24,
					c[1] + 12,
					c[2] + 12,
					c[1] + 12
				][i], t, BEAT * .95, .07);
				const mel = SECT[Math.floor(bar / 4)];
				if (mel) {
					for (const [at, m, len] of mel[bar % 4]) if (at === i) {
						mnote("triangle", m, t, BEAT * len * .95, .11);
						mnote("sine", m, t, BEAT * len * .95, .06);
					}
				}
			}
			tune.step++;
			tune.at += BEAT;
		}
	}
	function startTune() {
		if (tune.id) return;
		tune.step = 0;
		tune.at = 0;
		tune.id = setInterval(tuneTick, 100);
	}
	var ac, master, musicGain, muted, readVol, hold, off, sfxVol, musicVol, applyVol, isMuted, getVolumes, music, seq, S$1, hz, BEAT, CH, MEL_A, SECT, tune;
	var init_sfx = __esmMin((() => {
		init_kho();
		ac = null;
		master = null;
		musicGain = null;
		muted = (() => {
			try {
				return kho.getItem("aecg-fl-mute") === "1";
			} catch {
				return false;
			}
		})();
		readVol = (k, d) => {
			try {
				const v = parseFloat(kho.getItem(k));
				return Number.isFinite(v) ? Math.max(0, Math.min(1, v)) : d;
			} catch {
				return d;
			}
		};
		hold = false;
		off = () => muted || hold;
		sfxVol = readVol("aecg-sfx-vol", .8);
		musicVol = readVol("aecg-bgm-vol", .5);
		applyVol = () => {
			if (master) master.gain.value = off() ? 0 : .45 * sfxVol;
			if (musicGain) musicGain.gain.value = off() ? 0 : .6 * musicVol;
		};
		isMuted = () => muted;
		getVolumes = () => ({
			sfx: sfxVol,
			music: musicVol
		});
		music = {
			el: null,
			url: "",
			want: false,
			node: null
		};
		seq = (notes, type, dur, vol, gap) => notes.forEach((f, i) => tone(type, f, f, dur, vol, i * gap));
		S$1 = {
			roll: () => {
				for (let i = 0; i < 9; i++) noise(.045, .32, 2600 + i % 3 * 700, i * .1 + i % 2 * .02);
			},
			land: () => {
				tone("triangle", 300, 220, .12, .3);
				noise(.05, .3, 1500);
			},
			step: () => {
				tone("triangle", 540, 380, .06, .34);
				noise(.03, .16, 1900);
			},
			lane: () => tone("sine", 720, 960, .09, .3),
			capture: () => {
				noise(.22, .75, 700);
				tone("square", 230, 70, .24, .32);
				tone("sine", 900, 200, .18, .2, .05);
			},
			home: () => seq([
				660,
				880,
				1100
			], "square", .12, .18, .09),
			turn: () => {
				tone("sine", 880, 880, .12, .25);
				tone("sine", 1320, 1320, .18, .25, .12);
			},
			win: () => seq([
				523,
				659,
				784,
				1047,
				1319
			], "square", .16, .2, .12),
			start: () => seq([
				392,
				523,
				659,
				784
			], "triangle", .14, .28, .1),
			gift: () => {
				seq([
					660,
					880,
					1175,
					1568
				], "sine", .16, .28, .07);
				noise(.25, .12, 6e3, .1);
			},
			bolt: () => {
				noise(.38, .8, 5200);
				tone("sawtooth", 1800, 110, .32, .28);
				noise(.5, .35, 500, .15);
			},
			boots: () => {
				noise(.32, .4, 3200);
				tone("sine", 300, 1300, .3, .22);
			},
			jump: () => {
				tone("sine", 320, 920, .17, .3);
				tone("sine", 920, 520, .16, .24, .18);
			},
			swap: () => {
				tone("sine", 300, 900, .3, .25);
				tone("sine", 900, 300, .3, .2, .05);
			},
			shield: () => tone("triangle", 520, 1040, .25, .25),
			click: () => tone("square", 700, 700, .04, .14)
		};
		hz = (m) => 440 * Math.pow(2, (m - 69) / 12);
		BEAT = .3;
		CH = [
			[
				48,
				52,
				55
			],
			[
				45,
				48,
				52
			],
			[
				41,
				45,
				48
			],
			[
				43,
				47,
				50
			]
		];
		MEL_A = [
			[
				[
					0,
					76,
					2
				],
				[
					2,
					79,
					2
				],
				[
					4,
					84,
					3
				],
				[
					7,
					81,
					1
				]
			],
			[
				[
					0,
					81,
					3
				],
				[
					3,
					79,
					1
				],
				[
					4,
					76,
					4
				]
			],
			[
				[
					0,
					77,
					2
				],
				[
					2,
					81,
					2
				],
				[
					4,
					84,
					2
				],
				[
					6,
					81,
					2
				]
			],
			[
				[
					0,
					79,
					3
				],
				[
					3,
					74,
					1
				],
				[
					4,
					79,
					2
				],
				[
					6,
					83,
					2
				]
			]
		];
		SECT = [
			null,
			MEL_A,
			[
				[
					[
						0,
						84,
						2
					],
					[
						2,
						79,
						2
					],
					[
						4,
						76,
						2
					],
					[
						6,
						79,
						2
					]
				],
				[
					[
						0,
						81,
						2
					],
					[
						2,
						84,
						2
					],
					[
						4,
						88,
						4
					]
				],
				[
					[
						0,
						86,
						2
					],
					[
						2,
						84,
						2
					],
					[
						4,
						81,
						2
					],
					[
						6,
						77,
						2
					]
				],
				[
					[
						0,
						79,
						2
					],
					[
						2,
						83,
						2
					],
					[
						4,
						86,
						3
					],
					[
						7,
						83,
						1
					]
				]
			],
			MEL_A
		];
		tune = {
			id: 0,
			step: 0,
			at: 0
		};
		if (typeof location !== "undefined" && /^(localhost|127\.0\.0\.1)$/.test(location.hostname)) window.__ccnAudio = () => ({
			state: ac ? ac.state : "none",
			step: tune.step,
			on: !!tune.id
		});
	}));
	// ma/i18n.js
	function setLang(l) {
		lang = l;
		kho.setItem("ccn-lang", l);
	}
	function t$1(key, params) {
		let v = D[lang][key];
		if (v === void 0) v = D.en[key];
		if (v === void 0) return key;
		if (typeof v !== "string") return v;
		return params ? v.replace(/\{(\w+)\}/g, (_, k) => params[k] !== void 0 ? params[k] : "") : v;
	}
	var doan, NGON_NGU, lang, getLang, langHtml, D, ERR_EN, ERR_ZH, errText, hien;
	var init_i18n = __esmMin((() => {
		init_kho();
		doan = (l) => /^zh/i.test(l || "") ? "zh" : /^en/i.test(l || "") ? "en" : "vi";
		NGON_NGU = [
			[
				"vi",
				"Tiếng Việt",
				"VI"
			],
			[
				"en",
				"English",
				"EN"
			],
			[
				"zh",
				"中文",
				"中文"
			]
		];
		lang = NGON_NGU.some((x) => x[0] === kho.getItem("ccn-lang")) ? kho.getItem("ccn-lang") : doan(globalThis.__ccnNgonNgu);
		getLang = () => lang;
		langHtml = () => lang === "zh" ? "zh-CN" : lang;
		D = {
			en: {
				"title": "Horse Race Ludo 3D",
				"you": "You",
				"bots": [
					"Max",
					"Lily",
					"Sam"
				],
				"color.0": "Red",
				"color.1": "Blue",
				"color.2": "Yellow",
				"color.3": "Green",
				"home.color": "Pick your horses",
				"home.rivals": "Opponents",
				"home.items": "Power-ups",
				"home.len": "Game length",
				"len.quick": "Quick",
				"len.classic": "Classic",
				"home.len.quick": "First horse home wins. Everyone starts with one horse on the track.",
				"home.len.classic": "Bring all four horses home to win. A long game.",
				"home.items.on": "Gift boxes on the board: Reroll, Wind Boots, Hurdle Jump, Shield, Lightning, Swap",
				"home.items.off": "Classic rules, no power-ups",
				"on": "On",
				"off": "Off",
				"play": "Play",
				"again": "Play again",
				"tohome": "Menu",
				"help": "How to play",
				"gotit": "Got it",
				"close": "Close",
				"btn.exit": "Menu",
				"btn.settings": "Settings",
				"btn.sound": "Sound",
				"btn.help": "Help",
				"set.music": "Music",
				"set.sfx": "Sound effects",
				"set.lock": "Lock board rotation",
				"set.view": "Camera",
				"set.view.top": "Top down",
				"set.view.tilt": "Tilted",
				"set.reset": "Reset camera",
				"set.lang": "Language",
				"loading": "Setting up the board…",
				"turn": "TO MOVE!",
				"roll": "Roll the dice",
				"stuck": "You rolled {d}. No horse can move.",
				"stuck.reroll": "Use Reroll",
				"stuck.pass": "Skip turn",
				"pop.gift": "+ {item}",
				"pop.use": "used {item}",
				"pop.broke": "broke a Shield",
				"win.you": "You win!",
				"win.other": "{n} wins!",
				"rank": "Final ranking",
				"item.reroll": "Reroll",
				"item.boots": "Wind Boots",
				"item.jump": "Hurdle Jump",
				"item.shield": "Shield",
				"item.bolt": "Lightning",
				"item.swap": "Swap",
				"tip.reroll": "Not happy with your roll? Roll again once.",
				"tip.boots": "This move goes 3 extra steps.",
				"tip.jump": "This move may jump over horses that block the way.",
				"tip.shield": "One of your horses cannot be kicked, stunned or swapped for 3 rounds. Lightning breaks the shield. Using it ends your turn.",
				"tip.bolt": "Stuns one enemy horse for its owner's next 2 turns. On a shielded horse it only breaks the shield. Using it ends your turn.",
				"tip.swap": "Swaps one of your horses with an enemy horse. Using it ends your turn.",
				"how.need": "Pick it, then tap a horse on the board.",
				"how.roll": "Pick it, then press the dice button.",
				"how.move": "After rolling, pick it and press the dice button to roll again.",
				"log.three6": "{n} rolled three sixes in a row and loses the turn",
				"log.nomove": "{n} rolled {d}, no move",
				"log.boots": "{n} runs {x} extra steps with Wind Boots",
				"log.kick": "{n} kicked {o} back to the stable!",
				"log.gift": "{n} picked up {item}",
				"log.bagfull": "{n}: bag full, the gift is gone",
				"log.home1": "{n} brought a horse home",
				"log.home4": "{n} brought all 4 horses home!",
				"log.wins": "{n} wins!",
				"log.use": "{n} used {item}",
				"log.u.reroll": "(dropping the {d})",
				"log.u.boots": "(+{x} steps this move)",
				"log.u.jump": "(may jump over blockers this move)",
				"log.u.shield": "on a horse",
				"log.u.broke": "and broke the shield of {o}",
				"log.u.bolt": "and stunned {o} ({x} turns)",
				"log.u.swap": "with {o}",
				"rules": [
					"Everyone has 4 horses in a stable. On your turn press the dice button. You need a <b>1 or a 6</b> to bring a horse out to your start square.",
					"Horses run <b>counter-clockwise</b> once around the board (56 squares), then turn into the lane numbered <b>1 to 6</b> in their colour and finish at the <b>trophy</b> in the middle. You need the <b>exact</b> number to finish.",
					"<b>You cannot pass another horse</b>, not even your own. If a horse blocks the way, that move is not allowed.",
					"Land <b>exactly</b> on an enemy horse to <b>kick</b> it back to its stable. You cannot land on your own horse.",
					"Rolling a <b>1 or a 6</b>, kicking a horse or bringing one home gives you <b>another roll</b>. Three sixes in a row and you lose the turn.",
					"The first player with all 4 horses home wins.",
					"<b>Power-ups</b>: stop exactly on a gift box to get one (you can hold 2). On your turn tap a power-up above the dice button to pick it, tap again to cancel. One power-up per turn. Shield, Lightning and Swap end your turn. Reroll, Wind Boots and Hurdle Jump do not."
				],
				"cc.solo": "Play vs bots",
				"cc.nut": "Play with friends",
				"cc.hint": "Up to 4 players. Bots fill the empty seats.",
				"cc.tao": "Create room",
				"cc.dangtao": "Creating…",
				"cc.ma": "Room code",
				"cc.mavd": "Code, e.g. KCR-7M9P",
				"cc.vao": "Join",
				"cc.dangvao": "Joining…",
				"cc.goicua": "Or knock on a friend from your cat's Visit tab. The game picks up that room by itself.",
				"cc.lui": "Back",
				"cc.phong": "Lobby",
				"cc.ban": "{n} (you)",
				"cc.chu": "Host",
				"cc.ss": "Ready",
				"cc.chuamo": "Game not open",
				"cc.nhan": "Accept invite",
				"cc.mau": "Your horse colour",
				"cc.dachon": "Taken by {n}",
				"cc.so": "Players",
				"cc.comay": "People: {a}, bots: {b}",
				"cc.khongmay": "People: {a}, no bots",
				"cc.batdau": "Start",
				"cc.moi": "Invite people who have not opened the game",
				"cc.moilai": "Invited. Press to invite again",
				"cc.chobd": "Waiting for the host to start…",
				"cc.chomo": "Waiting for the host to open Horse Race Ludo…",
				"cc.chovan": "Waiting for the host to start a new game…",
				"cc.vecho": "Back to lobby",
				"cc.dihoi": "Bot is playing for: {n}",
				"cc.chuavao": "Your friend could not join yet",
				"cc.daroi": "Left",
				"cc.meo": "Cat",
				"tb.matchu": "Lost contact with the host",
				"tb.churoi": "The host left the room",
				"tb.roi": "You left the room",
				"loi.NOT_IN_ROOM": "You are not in a room",
				"loi.PLUGIN_RATE_LIMIT": "Too fast, wait a moment",
				"loi.PLUGIN_STRANGER_TEXT_BLOCKED": "Blocked because you are not friends yet. Add each other first",
				"loi.DEV_PLUGIN_FRIENDS_ONLY": "Everyone in the room must be KuroCat friends to play this game",
				"loi.ROOM_CODE_NOT_FOUND": "Room not found, check the code",
				"loi.ROOM_CODE_EXPIRED": "This code has expired, ask for a new one",
				"loi.ROOM_FULL": "The room is full",
				"loi.ROOM_LOCKED": "The room is locked",
				"loi.ALREADY_IN_ROOM": "You are already in a room",
				"loi.CLIENT_UPDATE_REQUIRED": "Please update KuroCat",
				"loi.TARGET_BUSY": "Your friend is busy",
				"loi.khac": "KuroCat reported an error {c}",
				"rules.free": "A casual game, completely free. No betting, no top-ups or cash-outs, no paid items.",
				"rules.cam": "Drag the board to rotate it, pinch or scroll to zoom. Lock rotation and change the camera in Settings."
			},
			vi: {
				"title": "Cờ cá ngựa",
				"you": "Bạn",
				"bots": [
					"Máy Tí",
					"Máy Tèo",
					"Máy Bin"
				],
				"color.0": "Đỏ",
				"color.1": "Xanh dương",
				"color.2": "Vàng",
				"color.3": "Xanh lá",
				"home.color": "Chọn màu ngựa",
				"home.rivals": "Số đối thủ",
				"home.items": "Vật phẩm",
				"home.len": "Độ dài ván",
				"len.quick": "Nhanh",
				"len.classic": "Cổ điển",
				"home.len.quick": "Ngựa đầu tiên về đích là thắng. Mỗi người có sẵn một ngựa trên đường đua.",
				"home.len.classic": "Đưa cả bốn ngựa về đích mới thắng. Ván dài.",
				"home.items.on": "Hộp quà trên bàn: Gieo lại, Giày gió, Nhảy rào, Khiên, Sét, Đổi chỗ",
				"home.items.off": "Luật cờ cá ngựa gốc",
				"on": "Bật",
				"off": "Tắt",
				"play": "Chơi",
				"again": "Ván mới",
				"tohome": "Về đầu",
				"help": "Cách chơi",
				"gotit": "Đã hiểu",
				"close": "Đóng",
				"btn.exit": "Thoát",
				"btn.settings": "Cài đặt",
				"btn.sound": "Âm thanh",
				"btn.help": "Trợ giúp",
				"set.music": "Nhạc nền",
				"set.sfx": "Hiệu ứng",
				"set.lock": "Khoá xoay bàn",
				"set.view": "Góc nhìn",
				"set.view.top": "Từ trên",
				"set.view.tilt": "Nghiêng",
				"set.reset": "Về góc nhìn ban đầu",
				"set.lang": "Ngôn ngữ",
				"loading": "Đang dựng bàn 3D…",
				"turn": "ĐẾN LƯỢT!",
				"roll": "Đổ xúc xắc",
				"stuck": "Gieo {d}, không đi được.",
				"stuck.reroll": "Dùng Gieo lại",
				"stuck.pass": "Bỏ lượt",
				"pop.gift": "+ {item}",
				"pop.use": "dùng {item}",
				"pop.broke": "phá Khiên",
				"win.you": "Bạn thắng!",
				"win.other": "{n} thắng!",
				"rank": "Xếp hạng",
				"item.reroll": "Gieo lại",
				"item.boots": "Giày gió",
				"item.jump": "Nhảy rào",
				"item.shield": "Khiên",
				"item.bolt": "Sét",
				"item.swap": "Đổi chỗ",
				"tip.reroll": "Không ưng số vừa gieo thì gieo lại 1 lần.",
				"tip.boots": "Lần đi này được đi thêm 3 bước.",
				"tip.jump": "Lần đi này được đi vượt qua ngựa chắn đường.",
				"tip.shield": "1 ngựa của bạn không bị đá, choáng, đổi chỗ trong 3 vòng. Sét đánh vào thì vỡ khiên. Dùng xong là hết lượt.",
				"tip.bolt": "1 ngựa đối thủ bị choáng, không đi được trong 2 lượt kế của họ. Đánh vào ngựa có khiên thì chỉ phá khiên. Dùng xong là hết lượt.",
				"tip.swap": "Hoán đổi vị trí 1 ngựa của bạn với 1 ngựa đối thủ. Dùng xong là hết lượt.",
				"how.need": "Chọn món rồi chạm vào ngựa trên bàn.",
				"how.roll": "Chọn món rồi bấm nút đổ.",
				"how.move": "Sau khi gieo, chọn món rồi bấm nút đổ để gieo lại.",
				"log.three6": "{n} gieo 6 ba lần liền, mất lượt",
				"log.nomove": "{n} gieo {d}, không đi được",
				"log.boots": "{n} đi thêm {x} bước nhờ Giày gió",
				"log.kick": "{n} đá quân của {o} về chuồng!",
				"log.gift": "{n} nhặt được {item}",
				"log.bagfull": "{n} đầy túi, hộp quà bay mất",
				"log.home1": "{n} đưa 1 quân về đích",
				"log.home4": "{n} về đích cả 4 quân!",
				"log.wins": "{n} thắng!",
				"log.use": "{n} dùng {item}",
				"log.u.reroll": "(bỏ số {d})",
				"log.u.boots": "(+{x} bước lần đi này)",
				"log.u.jump": "(được đi vượt qua ngựa chắn lần đi này)",
				"log.u.shield": "che chắn 1 ngựa",
				"log.u.broke": "phá khiên ngựa của {o}",
				"log.u.bolt": "đánh choáng ngựa của {o} ({x} lượt)",
				"log.u.swap": "với ngựa của {o}",
				"rules": [
					"Mỗi người 4 ngựa trong chuồng. Tới lượt bấm nút đổ để gieo xúc xắc. Gieo được <b>1 hoặc 6</b> mới đưa 1 ngựa ra ô xuất phát.",
					"Ngựa đi <b>ngược chiều kim đồng hồ</b> hết 1 vòng (56 ô), rồi rẽ vào đường số <b>1 đến 6</b> cùng màu và về <b>cúp</b> ở giữa. Phải gieo <b>vừa đủ</b> mới về đích.",
					"<b>Không được đi vượt qua đầu ngựa khác</b>, kể cả ngựa mình. Có ngựa chắn giữa đường thì nước đó không đi được.",
					"Đi <b>vừa đúng</b> vào ô có ngựa đối thủ thì <b>đá</b> ngựa đó về chuồng. Không được đi vào ô đang có ngựa mình.",
					"Gieo <b>1 hoặc 6</b>, đá được ngựa hoặc về đích 1 ngựa thì được <b>gieo thêm</b>. Gieo 6 ba lần liền thì mất lượt.",
					"Ai đưa đủ 4 ngựa về đích trước thắng.",
					"<b>Vật phẩm</b>: dừng đúng ô có hộp quà thì nhận 1 món (giữ tối đa 2). Tới lượt, bấm món phía trên nút đổ để chọn, bấm lại để bỏ chọn. Mỗi lượt chỉ dùng 1 món. Khiên, Sét, Đổi chỗ dùng xong là hết lượt. Gieo lại, Giày gió, Nhảy rào thì vẫn đi bình thường."
				],
				"cc.solo": "Chơi với máy",
				"cc.nut": "Chơi với bạn bè",
				"cc.hint": "Tối đa 4 người. Thiếu người thì máy chơi thay.",
				"cc.tao": "Tạo phòng",
				"cc.dangtao": "Đang tạo…",
				"cc.ma": "Mã phòng",
				"cc.mavd": "Mã phòng, vd. KCR-7M9P",
				"cc.vao": "Vào phòng",
				"cc.dangvao": "Đang vào…",
				"cc.goicua": "Hoặc gõ cửa bạn bè trong tab Ghé thăm của mèo, trò sẽ tự nhận ra phòng đó.",
				"cc.lui": "Quay lại",
				"cc.phong": "Phòng chờ",
				"cc.ban": "{n} (bạn)",
				"cc.chu": "Chủ bàn",
				"cc.ss": "Sẵn sàng",
				"cc.chuamo": "Chưa mở trò",
				"cc.nhan": "Nhận lời mời vào bàn",
				"cc.mau": "Màu ngựa của bạn",
				"cc.dachon": "{n} đã chọn",
				"cc.so": "Số người chơi",
				"cc.comay": "{a} người và {b} máy",
				"cc.khongmay": "{a} người, không có máy",
				"cc.batdau": "Bắt đầu",
				"cc.moi": "Mời người chưa mở trò",
				"cc.moilai": "Đã mời, bấm để mời lại",
				"cc.chobd": "Chờ chủ bàn bấm bắt đầu…",
				"cc.chomo": "Chờ chủ bàn mở trò Cờ cá ngựa…",
				"cc.chovan": "Chờ chủ bàn mở ván mới…",
				"cc.vecho": "Về phòng chờ",
				"cc.dihoi": "Máy đi hộ: {n}",
				"cc.chuavao": "Bạn ấy chưa vào được",
				"cc.daroi": "Đã rời",
				"cc.meo": "Mèo",
				"tb.matchu": "Mất liên lạc với chủ bàn",
				"tb.churoi": "Chủ bàn đã rời phòng",
				"tb.roi": "Bạn đã rời phòng",
				"loi.NOT_IN_ROOM": "Bạn chưa ở trong phòng nào",
				"loi.PLUGIN_RATE_LIMIT": "Gửi nhanh quá, chờ một chút",
				"loi.PLUGIN_STRANGER_TEXT_BLOCKED": "Chưa kết bạn nên bị chặn, hãy kết bạn trước",
				"loi.DEV_PLUGIN_FRIENDS_ONLY": "Mọi người trong phòng phải kết bạn trên KuroCat mới chơi được trò này",
				"loi.ROOM_CODE_NOT_FOUND": "Không tìm thấy phòng, xem lại mã",
				"loi.ROOM_CODE_EXPIRED": "Mã phòng đã hết hạn, xin mã mới",
				"loi.ROOM_FULL": "Phòng đã đủ người",
				"loi.ROOM_LOCKED": "Phòng đang khoá",
				"loi.ALREADY_IN_ROOM": "Bạn đang ở trong một phòng rồi",
				"loi.CLIENT_UPDATE_REQUIRED": "Cần cập nhật KuroCat",
				"loi.TARGET_BUSY": "Bạn ấy đang bận",
				"loi.khac": "KuroCat báo lỗi {c}",
				"rules.free": "Trò chơi giải trí, miễn phí hoàn toàn. Không cá cược, không nạp hay đổi tiền, không vật phẩm trả phí.",
				"rules.cam": "Kéo trên bàn để xoay, chụm 2 ngón hoặc lăn chuột để phóng to. Khoá xoay và đổi góc nhìn trong Cài đặt."
			},
			zh: {
				"title": "赛马棋",
				"you": "你",
				"bots": [
					"电脑小黑",
					"电脑小橘",
					"电脑小白"
				],
				"color.0": "红",
				"color.1": "蓝",
				"color.2": "黄",
				"color.3": "绿",
				"home.color": "选择马的颜色",
				"home.rivals": "对手数量",
				"home.items": "道具",
				"home.len": "对局长度",
				"len.quick": "快速",
				"len.classic": "经典",
				"home.len.quick": "第一匹马到终点即获胜，每人开局已有一匹马在赛道上。",
				"home.len.classic": "四匹马全部到终点才获胜，对局较长。",
				"home.items.on": "棋盘上的礼盒：重掷、疾风靴、跨栏、护盾、闪电、换位",
				"home.items.off": "传统规则，没有道具",
				"on": "开",
				"off": "关",
				"play": "开始",
				"again": "再来一局",
				"tohome": "返回主页",
				"help": "玩法说明",
				"gotit": "知道了",
				"close": "关闭",
				"btn.exit": "退出",
				"btn.settings": "设置",
				"btn.sound": "声音",
				"btn.help": "帮助",
				"set.music": "背景音乐",
				"set.sfx": "音效",
				"set.lock": "锁定棋盘旋转",
				"set.view": "视角",
				"set.view.top": "俯视",
				"set.view.tilt": "倾斜",
				"set.reset": "恢复初始视角",
				"set.lang": "语言",
				"loading": "正在布置 3D 棋盘…",
				"turn": "轮到了！",
				"roll": "掷骰子",
				"stuck": "掷出 {d}，没有马能走。",
				"stuck.reroll": "使用重掷",
				"stuck.pass": "跳过",
				"pop.gift": "+ {item}",
				"pop.use": "使用了{item}",
				"pop.broke": "击破护盾",
				"win.you": "你赢了！",
				"win.other": "{n} 获胜！",
				"rank": "最终排名",
				"item.reroll": "重掷",
				"item.boots": "疾风靴",
				"item.jump": "跨栏",
				"item.shield": "护盾",
				"item.bolt": "闪电",
				"item.swap": "换位",
				"tip.reroll": "对点数不满意？可以重掷一次。",
				"tip.boots": "这一步多走 3 格。",
				"tip.jump": "这一步可以越过挡路的马。",
				"tip.shield": "你的一匹马 3 轮内不会被踢、被击晕或被换位。闪电会击破护盾。使用后回合结束。",
				"tip.bolt": "击晕对手一匹马，它在主人接下来的 2 个回合不能动。对有护盾的马只能击破护盾。使用后回合结束。",
				"tip.swap": "把你的一匹马和对手的一匹马互换位置。使用后回合结束。",
				"how.need": "选中道具，再点棋盘上的马。",
				"how.roll": "选中道具，再按掷骰按钮。",
				"how.move": "掷骰后选中它，再按掷骰按钮重掷。",
				"log.three6": "{n} 连续三次掷出 6，失去回合",
				"log.nomove": "{n} 掷出 {d}，无法移动",
				"log.boots": "{n} 靠疾风靴多走 {x} 格",
				"log.kick": "{n} 把 {o} 的马踢回马厩！",
				"log.gift": "{n} 捡到{item}",
				"log.bagfull": "{n} 的背包已满，礼盒飞走了",
				"log.home1": "{n} 有一匹马到达终点",
				"log.home4": "{n} 的 4 匹马全部到达终点！",
				"log.wins": "{n} 获胜！",
				"log.use": "{n} 使用了{item}",
				"log.u.reroll": "（放弃 {d} 点）",
				"log.u.boots": "（这一步 +{x} 格）",
				"log.u.jump": "（这一步可以越过挡路的马）",
				"log.u.shield": "，保护了一匹马",
				"log.u.broke": "，击破了 {o} 的护盾",
				"log.u.bolt": "，击晕了 {o} 的马（{x} 回合）",
				"log.u.swap": "，与 {o} 的马互换",
				"rules": [
					"每人的马厩里有 4 匹马。轮到你时按掷骰按钮。掷出 <b>1 或 6</b> 才能让一匹马出发到起点。",
					"马沿<b>逆时针</b>跑完一圈（56 格），再转入同色的 <b>1 到 6</b> 号通道，最后到达中间的<b>奖杯</b>。点数必须<b>正好</b>才能到终点。",
					"<b>不能越过其他马</b>，自己的马也不行。路上有马挡住时，这步不能走。",
					"<b>正好</b>走到对手马所在的格子，就能把它<b>踢</b>回马厩。不能走到自己的马所在的格子。",
					"掷出 <b>1 或 6</b>、踢走对手的马或有马到终点，都可以<b>再掷一次</b>。连续三次掷出 6 会失去回合。",
					"最先让 4 匹马全部到终点的人获胜。",
					"<b>道具</b>：正好停在礼盒格可获得一个（最多持有 2 个）。轮到你时，点掷骰按钮上方的道具选中，再点一次取消。每回合只能用一个。护盾、闪电、换位使用后回合结束；重掷、疾风靴、跨栏不会。"
				],
				"rules.free": "绿色休闲游戏，完全免费。不涉及赌博、充值、提现或任何付费道具。",
				"rules.cam": "拖动棋盘可旋转，双指捏合或滚轮可缩放。可在设置里锁定旋转、切换视角。",
				"cc.solo": "和电脑玩",
				"cc.nut": "和好友一起玩",
				"cc.hint": "最多 4 人，空位由电脑补上。",
				"cc.tao": "创建房间",
				"cc.dangtao": "正在创建…",
				"cc.ma": "房间码",
				"cc.mavd": "房间码，如 KCR-7M9P",
				"cc.vao": "加入",
				"cc.dangvao": "正在加入…",
				"cc.goicua": "也可以在猫咪的「串门」标签里敲好友的门，游戏会自动识别那个房间。",
				"cc.lui": "返回",
				"cc.phong": "等候室",
				"cc.ban": "{n}（你）",
				"cc.chu": "房主",
				"cc.ss": "已准备",
				"cc.chuamo": "未打开游戏",
				"cc.nhan": "接受邀请",
				"cc.mau": "你的马的颜色",
				"cc.dachon": "{n} 已选",
				"cc.so": "玩家数量",
				"cc.comay": "{a} 人 + {b} 个电脑",
				"cc.khongmay": "{a} 人，没有电脑",
				"cc.batdau": "开始",
				"cc.moi": "邀请还没打开游戏的人",
				"cc.moilai": "已邀请，点击再次邀请",
				"cc.chobd": "等待房主开始…",
				"cc.chomo": "等待房主打开赛马棋…",
				"cc.chovan": "等待房主开新局…",
				"cc.vecho": "返回等候室",
				"cc.dihoi": "电脑代走：{n}",
				"cc.chuavao": "好友暂时没能加入",
				"cc.daroi": "已离开",
				"cc.meo": "猫咪",
				"tb.matchu": "与房主失去联系",
				"tb.churoi": "房主离开了房间",
				"tb.roi": "你已离开房间",
				"loi.NOT_IN_ROOM": "你还没有进入房间",
				"loi.PLUGIN_RATE_LIMIT": "发送太快，请稍等",
				"loi.PLUGIN_STRANGER_TEXT_BLOCKED": "还不是好友，已被拦截，请先加好友",
				"loi.DEV_PLUGIN_FRIENDS_ONLY": "房间里所有人都要先在 KuroCat 互加好友才能玩",
				"loi.ROOM_CODE_NOT_FOUND": "找不到房间，请检查房间码",
				"loi.ROOM_CODE_EXPIRED": "房间码已过期，请索取新的",
				"loi.ROOM_FULL": "房间已满",
				"loi.ROOM_LOCKED": "房间已锁定",
				"loi.ALREADY_IN_ROOM": "你已经在一个房间里了",
				"loi.CLIENT_UPDATE_REQUIRED": "请更新 KuroCat",
				"loi.TARGET_BUSY": "对方正忙",
				"loi.khac": "KuroCat 报错 {c}"
			}
		};
		ERR_EN = {
			"Chưa tới lượt bạn": "It is not your turn",
			"Dùng Gieo lại hoặc bỏ lượt": "Use Reroll or skip your turn",
			"Hãy đi quân": "Move a horse first",
			"Không bỏ lượt lúc này được": "You cannot skip now",
			"Hãy gieo xúc xắc": "Roll the dice first",
			"Quân này không đi được": "That horse cannot move",
			"Mỗi lượt chỉ dùng 1 vật phẩm": "Only one power-up per turn",
			"Không có vật phẩm này": "You do not have that power-up",
			"Cần có ngựa ra khỏi chuồng mới dùng được vật phẩm": "Bring a horse out before using power-ups",
			"Gieo xúc xắc trước rồi mới gieo lại được": "Roll first, then you can reroll",
			"Dùng trước khi gieo xúc xắc": "Use it before you roll",
			"Chưa dùng được lúc này": "You cannot use it right now",
			"Chọn 1 ngựa của bạn đang ở vòng ngoài": "Pick one of your horses on the track",
			"Chọn 1 ngựa đối thủ đang ở vòng ngoài": "Pick an enemy horse on the track",
			"Ngựa đó đang có khiên": "That horse has a shield",
			"Ván đã xong": "The game is over",
			"Bạn không ở trong ván này": "You are not in this game",
			"Ván này không bật vật phẩm": "Power-ups are off in this game"
		};
		ERR_ZH = {
			"Chưa tới lượt bạn": "还没轮到你",
			"Dùng Gieo lại hoặc bỏ lượt": "请使用重掷或跳过",
			"Hãy đi quân": "请先走马",
			"Không bỏ lượt lúc này được": "现在不能跳过",
			"Hãy gieo xúc xắc": "请先掷骰子",
			"Quân này không đi được": "这匹马不能走",
			"Mỗi lượt chỉ dùng 1 vật phẩm": "每回合只能用一个道具",
			"Không có vật phẩm này": "你没有这个道具",
			"Cần có ngựa ra khỏi chuồng mới dùng được vật phẩm": "有马出厩后才能使用道具",
			"Gieo xúc xắc trước rồi mới gieo lại được": "先掷骰子才能重掷",
			"Dùng trước khi gieo xúc xắc": "要在掷骰子之前使用",
			"Chưa dùng được lúc này": "现在还不能使用",
			"Chọn 1 ngựa của bạn đang ở vòng ngoài": "请选择你在外圈的一匹马",
			"Chọn 1 ngựa đối thủ đang ở vòng ngoài": "请选择对手在外圈的一匹马",
			"Ngựa đó đang có khiên": "那匹马有护盾",
			"Ván đã xong": "对局已结束",
			"Bạn không ở trong ván này": "你不在这局里",
			"Ván này không bật vật phẩm": "本局没有开启道具"
		};
		errText = (msg) => lang === "vi" ? msg : (lang === "zh" ? ERR_ZH : ERR_EN)[msg] || msg;
		hien = (x) => {
			if (Array.isArray(x)) return x.map(hien).join(lang === "zh" ? "" : " ");
			if (x && typeof x === "object") return String(t$1(String(x.k), Object.fromEntries(Object.entries(x.p || {}).map(([k, v]) => [k, hien(v)]))));
			return String(x ?? "");
		};
	})), 
	// \0vite/preload-helper.js
	__vitePreload;
	var init_preload_helper = __esmMin((() => {
		__vitePreload = function preload(baseModule, deps, importerUrl) {
			function handlePreloadError(err) {
				const e = new Event("vite:preloadError", { cancelable: true });
				e.payload = err;
				window.dispatchEvent(e);
				if (!e.defaultPrevented) throw err;
			}
			return Promise.resolve().then((res) => {
				for (const item of res || []) {
					if (item.status !== "rejected") continue;
					handlePreloadError(item.reason);
				}
				return baseModule().catch(handlePreloadError);
			});
		};
	}));
	// ma/Ludo3D.jsx
	var Ludo3D_exports = /* @__PURE__ */ __exportAll({
		default: () => Board3D$1,
		loadKnight: () => loadKnight,
		loadKnightGoc: () => loadKnightGoc,
		makeHorse: () => makeHorse
	});
	function toonGrad() {
		if (gradTex) return gradTex;
		gradTex = new three.DataTexture(new Uint8Array([
			90,
			90,
			90,
			255,
			170,
			170,
			170,
			255,
			255,
			255,
			255,
			255
		]), 3, 1, three.RGBAFormat);
		gradTex.minFilter = gradTex.magFilter = three.NearestFilter;
		gradTex.needsUpdate = true;
		return gradTex;
	}
	function withOutline(mesh, k = 1.06) {
		const o = new three.Mesh(mesh.geometry, outlineMat);
		o.scale.setScalar(k);
		o.position.copy(mesh.position);
		o.rotation.copy(mesh.rotation);
		return o;
	}
	function cartoonMat(color) {
		const m = toon(color);
		m.onBeforeCompile = (sh) => {
			sh.fragmentShader = sh.fragmentShader.replace("#include <opaque_fragment>", `
      {
        vec3 N = normalize(normal), V = normalize(vViewPosition);
        vec3 L = normalize(vec3(-0.35, 0.75, 0.55));
        float sp = pow(max(dot(reflect(-L, N), V), 0.0), 18.0);
        outgoingLight += vec3(1.0) * smoothstep(0.5, 0.56, sp) * 0.7; // chấm bóng trắng
        float rim = 1.0 - max(dot(N, V), 0.0);
        outgoingLight += diffuseColor.rgb * smoothstep(0.8, 0.84, rim) * 0.3; // vệt sáng mép
      }
      #include <opaque_fragment>`);
		};
		return m;
	}
	function outlineFor(geo, color, thick) {
		const m = new three.ShaderMaterial({
			side: three.BackSide,
			polygonOffset: true,
			polygonOffsetFactor: 6,
			polygonOffsetUnits: 6,
			uniforms: {
				c: { value: new three.Color(color) },
				t: { value: thick }
			},
			vertexShader: "uniform float t; void main(){ vec3 p = position + normal * t; gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0); }",
			fragmentShader: "uniform vec3 c; void main(){ gl_FragColor = vec4(c, 1.0); }"
		});
		return new three.Mesh(geo, m);
	}
	function paintMat(color) {
		const glow = new three.Color(0, 0, 0);
		const m = new three.ShaderMaterial({
			uniforms: {
				base: { value: new three.Color(color) },
				glow: { value: glow }
			},
			vertexShader: `
      varying vec3 vN; varying vec3 vV; varying vec3 vP;
      void main(){
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        vN = normalize(normalMatrix * normal); vV = normalize(-mv.xyz); vP = position;
        gl_Position = projectionMatrix * mv;
      }`,
			fragmentShader: NOISE + `
      uniform vec3 base; uniform vec3 glow;
      varying vec3 vN; varying vec3 vV; varying vec3 vP;
      void main(){
        vec3 N = normalize(vN), V = normalize(vV);
        vec3 L = normalize(vec3(-0.45, 0.7, 0.55));
        float brush = n3(vP * vec3(14.0, 3.5, 14.0)) * 0.65 + n3(vP * 9.0) * 0.35;      // vân cọ: vệt dài chạy dọc thân
        float d = dot(N, L) + (brush - 0.5) * 0.22;                                  // ranh giới sáng tối loang nét cọ
        float lit = smoothstep(-0.05, 0.12, d);
        vec3 shade = base * vec3(0.42, 0.45, 0.68) + vec3(0.03, 0.02, 0.08);        // bóng: lạnh, ngả tím
        vec3 light = base * vec3(1.12, 1.0, 0.86) + vec3(0.06, 0.03, 0.0);           // sáng: ấm như nắng chiều
        vec3 col = mix(shade, light, lit);
        col *= 0.96 + (brush - 0.5) * 0.12;                                          // vệt cọ nhẹ
        float sp = pow(max(dot(reflect(-L, N), V), 0.0), 14.0);
        col += vec3(1.0, 0.95, 0.85) * smoothstep(0.45, 0.6, sp + (brush - 0.5) * 0.3) * 0.45; // vệt sáng loang
        float rim = pow(1.0 - max(dot(N, V), 0.0), 3.0);
        col += vec3(1.0, 0.62, 0.28) * smoothstep(0.35, 0.6, rim) * 0.55 * (1.0 - lit * 0.5); // viền ngược nắng cam
        gl_FragColor = vec4(col + glow, 1.0);
        #include <colorspace_fragment>
      }`
		});
		m.emissive = glow;
		return m;
	}
	function paintOutline(geo, color, thick) {
		const c = new three.Color(color).multiplyScalar(.35).lerp(new three.Color(2824722), .5);
		const m = new three.ShaderMaterial({
			side: three.BackSide,
			polygonOffset: true,
			polygonOffsetFactor: 6,
			polygonOffsetUnits: 6,
			uniforms: {
				c: { value: c },
				t: { value: thick }
			},
			vertexShader: NOISE + "uniform float t; void main(){ float w = 0.6 + 0.8 * n3(position * 6.0); vec3 p = position + normal * t * w; gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0); }",
			fragmentShader: "uniform vec3 c; void main(){ gl_FragColor = vec4(c, 1.0); }"
		});
		return new three.Mesh(geo, m);
	}
	function makeHorse(seat, style = "toon") {
		const g = new three.Group();
		const paint = style === "paint", plain = style === "plain" && knightGoc;
		const mat = plain ? new three.MeshPhysicalMaterial({
			color: COL[seat],
			roughness: .45,
			metalness: 0,
			clearcoat: .8,
			clearcoatRoughness: .12
		}) : paint ? paintMat(COL[seat]) : cartoonMat(COL[seat]);
		const body = new three.Mesh(plain ? knightGoc : knightFlat, mat);
		body.castShadow = true;
		body.receiveShadow = !!plain;
		g.add(body);
		if (!plain) g.add(paint ? paintOutline(knightGeo, COL[seat], .015) : outlineFor(knightGeo, DARK[seat], .016));
		const ring = new three.Mesh(new three.RingGeometry(.26, .34, 32), new three.MeshBasicMaterial({
			color: 0xffe066,
			transparent: true,
			opacity: .9,
			side: three.DoubleSide
		}));
		ring.rotation.x = -Math.PI / 2;
		ring.position.y = .01;
		ring.visible = false;
		g.add(ring);
		const hit = new three.Mesh(new three.CylinderGeometry(.5, .5, 1.1, 10), new three.MeshBasicMaterial({ visible: false }));
		hit.position.y = .5;
		g.add(hit);
		g.userData = {
			ring,
			hit,
			mat
		};
		g.scale.set(HS, HS, 1);
		return g;
	}
	function pipTexture(n) {
		const c = document.createElement("canvas");
		c.width = c.height = 128;
		const x = c.getContext("2d");
		x.fillStyle = "#fbf7ee";
		x.fillRect(0, 0, 128, 128);
		const P = {
			1: [[64, 64]],
			2: [[34, 34], [94, 94]],
			3: [
				[30, 30],
				[64, 64],
				[98, 98]
			],
			4: [
				[34, 34],
				[94, 34],
				[34, 94],
				[94, 94]
			],
			5: [
				[30, 30],
				[98, 30],
				[64, 64],
				[30, 98],
				[98, 98]
			],
			6: [
				[34, 28],
				[94, 28],
				[34, 64],
				[94, 64],
				[34, 100],
				[94, 100]
			]
		}[n];
		x.fillStyle = n === 1 || n === 4 ? "#d62828" : "#1c4fd1";
		for (const [px, py] of P) {
			x.beginPath();
			x.arc(px, py, n === 1 ? 20 : 12, 0, Math.PI * 2);
			x.fill();
		}
		const t = new three.CanvasTexture(c);
		t.colorSpace = three.SRGBColorSpace;
		return t;
	}
	function makeDice() {
		const geo = new three_examples_jsm_geometries_RoundedBoxGeometry_js.RoundedBoxGeometry(1.15, 1.15, 1.15, 4, .18);
		const mats = [];
		for (const [n, f] of Object.entries(FACE_OF)) mats[f] = toon(0xffffff, { map: pipTexture(+n) });
		const m = new three.Mesh(geo, mats);
		m.castShadow = true;
		const g = new three.Group();
		g.add(m, withOutline(m, 1.07));
		g.userData.cube = m;
		return g;
	}
	function qTexture() {
		const c = document.createElement("canvas");
		c.width = c.height = 128;
		const x = c.getContext("2d");
		x.fillStyle = "#7b3fe4";
		x.fillRect(0, 0, 128, 128);
		x.fillStyle = "rgba(255,255,255,.12)";
		for (let i = -128; i < 128; i += 22) {
			x.beginPath();
			x.moveTo(i, 0);
			x.lineTo(i + 10, 0);
			x.lineTo(i + 138, 128);
			x.lineTo(i + 128, 128);
			x.fill();
		}
		x.fillStyle = "#ffd43b";
		x.fillRect(54, 0, 20, 128);
		x.font = "bold 64px system-ui, sans-serif";
		x.textAlign = "center";
		x.textBaseline = "middle";
		x.lineWidth = 8;
		x.strokeStyle = "#4c1d95";
		x.strokeText("?", 64, 68);
		x.fillStyle = "#fff";
		x.fillText("?", 64, 68);
		const t = new three.CanvasTexture(c);
		t.colorSpace = three.SRGBColorSpace;
		return t;
	}
	function makeGift() {
		qTex ||= qTexture();
		const g = new three.Group();
		const sideMat = new three.MeshPhysicalMaterial({
			map: qTex,
			roughness: .35,
			clearcoat: .6,
			emissive: 3870602,
			emissiveIntensity: .25
		});
		const body = new three.Mesh(new three_examples_jsm_geometries_RoundedBoxGeometry_js.RoundedBoxGeometry(.42, .36, .42, 3, .05), sideMat);
		body.castShadow = true;
		const lid = new three.Mesh(new three_examples_jsm_geometries_RoundedBoxGeometry_js.RoundedBoxGeometry(.47, .1, .47, 3, .04), new three.MeshPhysicalMaterial({
			color: 0x9b5cff,
			roughness: .3,
			clearcoat: .7
		}));
		lid.position.y = .21;
		lid.castShadow = true;
		const gold = new three.MeshPhysicalMaterial({
			color: 0xffc928,
			roughness: .25,
			metalness: .3,
			clearcoat: .8,
			emissive: 7031296,
			emissiveIntensity: .3
		});
		const r1 = new three.Mesh(new three.BoxGeometry(.49, .12, .09), gold);
		r1.position.y = .21;
		const r2 = new three.Mesh(new three.BoxGeometry(.09, .12, .49), gold);
		r2.position.y = .21;
		const bowL = new three.Mesh(new three.TorusGeometry(.075, .03, 8, 16), gold);
		bowL.position.set(-.06, .31, 0);
		bowL.rotation.set(0, Math.PI / 2, .6);
		const bowR = bowL.clone();
		bowR.position.x = .06;
		bowR.rotation.z = -.6;
		g.add(body, lid, r1, r2, bowL, bowR);
		const glow = new three.Mesh(new three.CircleGeometry(.3, 24), new three.MeshBasicMaterial({
			color: 0xffe066,
			transparent: true,
			opacity: .35,
			depthWrite: false
		}));
		glow.rotation.x = -Math.PI / 2;
		glow.position.y = .012;
		const holder = new three.Group();
		holder.add(g, glow);
		holder.userData = {
			box: g,
			glow
		};
		return holder;
	}
	function makeStars() {
		const g = new three.Group();
		const c = document.createElement("canvas");
		c.width = c.height = 64;
		const x = c.getContext("2d");
		x.beginPath();
		for (let i = 0; i < 10; i++) {
			const r = i % 2 ? 12 : 28, a = -Math.PI / 2 + i * Math.PI / 5;
			x.lineTo(32 + Math.cos(a) * r, 32 + Math.sin(a) * r);
		}
		x.closePath();
		x.fillStyle = "#ffe066";
		x.fill();
		x.lineWidth = 4;
		x.strokeStyle = "#e8590c";
		x.stroke();
		const tex = new three.CanvasTexture(c);
		for (let i = 0; i < 3; i++) {
			const sp = new three.Sprite(new three.SpriteMaterial({
				map: tex,
				depthTest: false
			}));
			sp.scale.setScalar(.34);
			sp.userData.a = i / 3 * Math.PI * 2;
			g.add(sp);
		}
		return g;
	}
	function streakTexture() {
		if (streakTex) return streakTex;
		const W = 16, H = 64, data = /* @__PURE__ */ new Uint8Array(4096);
		for (let y = 0; y < H; y++) for (let xx = 0; xx < W; xx++) {
			const dx = (xx + .5 - W / 2) / 3.5, dy = (y + .5 - H / 2) / 30, d = Math.sqrt(dx * dx + dy * dy);
			const i = (y * W + xx) * 4;
			data[i] = data[i + 1] = data[i + 2] = 255;
			data[i + 3] = Math.round(255 * Math.max(0, 1 - d) ** 1.5);
		}
		streakTex = new three.DataTexture(data, W, H);
		streakTex.needsUpdate = true;
		streakTex.magFilter = three.LinearFilter;
		streakTex.minFilter = three.LinearFilter;
		return streakTex;
	}
	function makeAura() {
		const g = new three.Group();
		const col = { value: new three.Color(0xffffff) }, t = { value: 0 };
		const ring = new three.Mesh(new three.RingGeometry(.05, .7, 72, 1), new three.ShaderMaterial({
			transparent: true,
			depthWrite: false,
			side: three.DoubleSide,
			uniforms: {
				c: col,
				t
			},
			vertexShader: "varying vec2 vP; void main(){ vP = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }",
			fragmentShader: `uniform vec3 c; uniform float t; varying vec2 vP;
      void main(){
        float r = length(vP), a = atan(vP.y, vP.x);
        float pulse = 0.8 + 0.2 * sin(t * 6.0);
        float core = smoothstep(0.045, 0.0, abs(r - 0.4));
        float glow = smoothstep(0.28, 0.0, abs(r - 0.4)) * 0.8 * pulse;
        float inner = smoothstep(0.4, 0.05, r) * 0.3 * pulse;
        float al = clamp(core + glow + inner, 0.0, 1.0);
        // lõi trắng, càng ra xa càng ngả sang màu toả
        vec3 rgb = mix(c, vec3(1.0), clamp(core * 1.2 + inner * 0.8, 0.0, 1.0));
        gl_FragColor = vec4(rgb, al);
      }`
		}));
		ring.rotation.x = -Math.PI / 2;
		ring.position.y = .02;
		const beam = new three.Mesh(new three.CylinderGeometry(.38, .42, 2.2, 40, 1, true), new three.ShaderMaterial({
			transparent: true,
			depthWrite: false,
			side: three.BackSide,
			uniforms: {
				c: col,
				t
			},
			vertexShader: "varying vec2 vU; void main(){ vU = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }",
			fragmentShader: `uniform vec3 c; uniform float t; varying vec2 vU;
      float h(float n){ return fract(sin(n) * 43758.5453); }
      void main(){
        float col = floor(vU.x * 48.0);
        float s = h(col) * 0.7 + 0.3;
        float flow = 0.6 + 0.4 * sin(vU.y * 9.0 - t * (3.0 + h(col + 7.0) * 3.0) + h(col) * 6.28);
        float fade = pow(1.0 - vU.y, 1.8);
        float v = fade * s * flow * 0.75;
        gl_FragColor = vec4(mix(c, vec3(1.0), 0.45 + 0.35 * flow * s), v);
      }`
		}));
		beam.position.y = 1.1;
		const N = 14, pos = /* @__PURE__ */ new Float32Array(42), seed = [];
		for (let i = 0; i < N; i++) seed.push([
			Math.random() * Math.PI * 2,
			.15 + Math.random() * .3,
			Math.random(),
			.6 + Math.random() * .8
		]);
		const pg = new three.BufferGeometry();
		pg.setAttribute("position", new three.BufferAttribute(pos, 3));
		const pts = new three.Points(pg, new three.PointsMaterial({
			size: .3,
			map: streakTexture(),
			transparent: true,
			depthWrite: false,
			color: 0xffffff,
			toneMapped: false
		}));
		g.add(ring, beam, pts);
		g.userData = { update(now, color, strong) {
			t.value = now / 1e3;
			col.value.copy(color).convertLinearToSRGB();
			pts.material.color.copy(color).lerp(new three.Color(1, 1, 1), .5);
			for (let i = 0; i < N; i++) {
				const [a, r, ph, sp] = seed[i], y = (now / 1e3 * sp * .6 + ph) % 1;
				pos[i * 3] = Math.cos(a) * r;
				pos[i * 3 + 1] = .1 + y * 2.2;
				pos[i * 3 + 2] = Math.sin(a) * r;
			}
			pg.attributes.position.needsUpdate = true;
			pts.material.opacity = strong ? 1 : .8;
			const k = strong ? 1.1 : 1;
			g.scale.set(k, 1, k);
		} };
		return g;
	}
	function makeBoard() {
		const g = new three.Group();
		const tex = new three.TextureLoader().load(H("ban-co-3"));
		tex.colorSpace = three.SRGBColorSpace;
		tex.anisotropy = 4;
		const top = new three.Mesh(new three.PlaneGeometry(S, S), new three.MeshLambertMaterial({
			map: tex,
			alphaTest: .5,
			emissive: 0xffffff,
			emissiveMap: tex,
			emissiveIntensity: .3
		}));
		top.rotation.x = -Math.PI / 2;
		top.position.y = TOP;
		top.receiveShadow = true;
		const r = .38, w = 9.96;
		const sh = new three.Shape();
		sh.moveTo(-4.6000000000000005, -4.98);
		sh.lineTo(w / 2 - r, -4.98);
		sh.quadraticCurveTo(w / 2, -4.98, w / 2, -4.6000000000000005);
		sh.lineTo(w / 2, w / 2 - r);
		sh.quadraticCurveTo(w / 2, w / 2, w / 2 - r, w / 2);
		sh.lineTo(-4.6000000000000005, w / 2);
		sh.quadraticCurveTo(-4.98, w / 2, -4.98, w / 2 - r);
		sh.lineTo(-4.98, -4.6000000000000005);
		sh.quadraticCurveTo(-4.98, -4.98, -4.6000000000000005, -4.98);
		const slab = new three.Mesh(new three.ExtrudeGeometry(sh, {
			depth: .45,
			bevelEnabled: false,
			curveSegments: 6
		}), toon(9128479));
		slab.rotation.x = Math.PI / 2;
		slab.position.y = 0;
		slab.castShadow = true;
		g.add(top, slab);
		return g;
	}
	function Board3D$1(props) {
		const wrapRef = (0, react.useRef)(null);
		const api = (0, react.useRef)({});
		const live = (0, react.useRef)(props);
		live.current = {
			...props,
			api: api.current
		};
		const first = (0, react.useRef)(true);
		(0, react.useEffect)(() => {
			if (first.current) {
				first.current = false;
				return;
			}
			api.current.reset?.(props.view);
		}, [props.view, props.resetKey]);
		(0, react.useEffect)(() => {
			const wrap = wrapRef.current;
			const renderer = new three.WebGLRenderer({
				antialias: true,
				alpha: true,
				powerPreference: "high-performance"
			});
			renderer.setClearColor(0, 0);
			renderer.shadowMap.enabled = true;
			renderer.shadowMap.type = three.PCFSoftShadowMap;
			renderer.outputColorSpace = three.SRGBColorSpace;
			const canvas = renderer.domElement;
			canvas.className = "l4-canvas";
			wrap.prepend(canvas);
			const scene = new three.Scene();
			scene.environment = new three.PMREMGenerator(renderer).fromScene(new three_examples_jsm_environments_RoomEnvironment_js.RoomEnvironment(), .04).texture;
			scene.environmentIntensity = .3;
			loadKnightGoc().then(() => prewarm()).catch(() => {});
			const camera = new three.PerspectiveCamera(30, 1, .5, 120);
			scene.add(new three.HemisphereLight(0xfff3dd, 3024456, .45));
			const rim = new three.DirectionalLight(0xffe7c4, 1.8);
			rim.position.set(7, 6, -10);
			scene.add(rim);
			const sun = new three.DirectionalLight(0xfff1d6, 3.2);
			sun.position.set(-10, 11, 6);
			sun.castShadow = true;
			sun.shadow.mapSize.set(1024, 1024);
			Object.assign(sun.shadow.camera, {
				left: -9,
				right: 9,
				top: 9,
				bottom: -9,
				near: 1,
				far: 40
			});
			sun.shadow.bias = -6e-4;
			scene.add(sun);
			const ground = new three.Mesh(new three.PlaneGeometry(40, 40), new three.ShadowMaterial({ opacity: .22 }));
			ground.rotation.x = -Math.PI / 2;
			ground.position.y = -1.6;
			ground.receiveShadow = true;
			scene.add(ground);
			const board = makeBoard();
			scene.add(board);
			const gifts = /* @__PURE__ */ new Map();
			const bolts = [];
			loadBoltTex();
			const boltLight = new three.PointLight(0xa8dcff, 0, 9, 1.4);
			boltLight.position.set(0, -5, 0);
			const bubbles = /* @__PURE__ */ new Map();
			const starsOf = /* @__PURE__ */ new Map();
			const auras = /* @__PURE__ */ new Map();
			const dice = makeDice();
			scene.add(boltLight);
			let warmed = false;
			const prewarm = () => {
				if (warmed || !knightGoc) return;
				warmed = true;
				const g = new three.Group();
				for (let seat = 0; seat < 4; seat++) {
					const h = makeHorse(seat, "plain");
					h.position.x = seat;
					g.add(h);
				}
				g.add(makeGift(), new three.Mesh(new three.SphereGeometry(.62, 48, 32), shieldMat), makeStars(), makeAura());
				const sp = new three.Sprite(new three.SpriteMaterial({
					map: loadBoltTex(),
					transparent: true,
					blending: three.AdditiveBlending,
					depthTest: false,
					depthWrite: false
				}));
				g.add(sp);
				g.position.set(0, .5, 0);
				scene.add(g);
				try {
					renderer.compile(scene, camera);
					renderer.initTexture(loadBoltTex());
					if (qTex) renderer.initTexture(qTex);
				} catch {}
				scene.remove(g);
			};
			dice.visible = false;
			scene.add(dice);
			const pieces = /* @__PURE__ */ new Map();
			const badges = /* @__PURE__ */ new Map();
			const badgeLayer = wrap.querySelector(".l4-badges");
			const fxLayer = wrap.querySelector(".l4-fx");
			let W = 1, H = 1, areaH = 1, areaCy = 0;
			const VIEW_EL = {
				tilt: 46,
				top: 89
			};
			const VIEW_AZ = {
				tilt: 0,
				top: Math.PI / 4
			};
			const want = {
				az: VIEW_AZ[live.current.view] || 0,
				el: VIEW_EL[live.current.view] || 46,
				zoom: 1
			};
			const cam = { ...want };
			live.current.api.reset = (view) => {
				want.az = VIEW_AZ[view] || 0;
				want.el = VIEW_EL[view] || 46;
				want.zoom = 1;
			};
			const setCam = (az, elDeg, d) => {
				const el = three.MathUtils.degToRad(elDeg);
				camera.position.set(Math.sin(az) * Math.cos(el) * d, Math.sin(el) * d, Math.cos(az) * Math.cos(el) * d);
				const top = elDeg > 80;
				camera.up.set(top ? -Math.sin(az) : 0, top ? 0 : 1, top ? -Math.cos(az) : 0);
				camera.lookAt(0, 0, 0);
				camera.updateMatrixWorld();
			};
			let fits = {
				tilt: {
					d: 20,
					oy: 0
				},
				top: {
					d: 24,
					oy: 0
				}
			};
			const fitView = (az, elDeg, wFrac) => {
				board.rotation.y = -live.current.angle * Math.PI / 180;
				board.updateMatrixWorld();
				const pts = [];
				for (const x of [-5, S / 2]) for (const z of [-5, S / 2]) for (const y of [0, 1.1]) pts.push(new three.Vector3(x, y, z).applyMatrix4(board.matrixWorld));
				camera.clearViewOffset();
				let d = 20, box = null;
				for (let it = 0; it < 6; it++) {
					setCam(az, elDeg, d);
					camera.updateProjectionMatrix();
					let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9, b0 = 1e9, b1 = -1e9;
					for (const p of pts) {
						const v = p.clone().project(camera);
						const px = (v.x * .5 + .5) * W, py = (-v.y * .5 + .5) * H;
						x0 = Math.min(x0, px);
						x1 = Math.max(x1, px);
						y0 = Math.min(y0, py);
						y1 = Math.max(y1, py);
						if (p.y < .5) {
							b0 = Math.min(b0, py);
							b1 = Math.max(b1, py);
						}
					}
					box = {
						x0,
						x1,
						y0,
						y1,
						b0,
						b1
					};
					d *= Math.max((x1 - x0) / (W * wFrac), (y1 - y0) / (areaH * .95));
				}
				return {
					d,
					oy: (box.b0 + box.b1) / 2 - areaCy
				};
			};
			const placeCamera = () => {
				const k = Math.max(0, Math.min(1, (cam.el - 46) / 43));
				const d = (fits.tilt.d * (1 - k) + fits.top.d * k) * cam.zoom;
				const oy = fits.tilt.oy * (1 - k) + fits.top.oy * k;
				setCam(cam.az, cam.el, d);
				camera.setViewOffset(W, H, 0, oy, W, H);
				camera.updateProjectionMatrix();
			};
			let lastFitKey = "", lastSizeKey = "";
			const fit = () => {
				W = Math.max(1, wrap.clientWidth);
				H = Math.max(1, wrap.clientHeight);
				const px = live.current.pixel;
				const pr = px ? Math.min(1, 360 / W) : Math.min(window.devicePixelRatio || 1, Q_PR[quality]);
				const sizeKey = `${W}x${H}@${pr}`;
				if (sizeKey !== lastSizeKey) {
					lastSizeKey = sizeKey;
					renderer.setPixelRatio(pr);
					renderer.setSize(W, H, false);
				}
				canvas.classList.toggle("px", !!px);
				camera.aspect = W / H;
				const rects = (sel) => [...document.querySelectorAll(sel)].map((e) => e.getBoundingClientRect()).filter((r) => r.height > 0);
				const wr = wrap.getBoundingClientRect();
				const tops = rects(".l3-pc.tl .l3-pc-plate, .l3-pc.tr .l3-pc-plate, .l3-title"), bots = rects(".l3-pc.bl .l3-pc-av, .l3-pc.br .l3-pc-av");
				const wide = W / H >= 1.6 && H >= 340;
				const y0 = Math.max(wr.top + 8, ...(wide ? rects(".l3-title") : tops).map((r) => r.bottom)) - wr.top;
				const y1 = (wide ? wr.bottom - 10 : Math.min(wr.bottom - 8, ...bots.map((r) => r.top))) - wr.top;
				areaH = Math.max(H * .4, y1 - y0);
				areaCy = y1 > y0 ? (y0 + y1) / 2 : H / 2;
				const key = `${W}x${H}|${Math.round(areaH)}|${Math.round(areaCy)}|${live.current.angle}`;
				if (key === lastFitKey) return;
				lastFitKey = key;
				fits = {
					tilt: fitView(0, 46, .96),
					top: fitView(Math.PI / 4, 89, .98)
				};
				placeCamera();
			};
			const ro = new ResizeObserver(fit);
			ro.observe(wrap);
			fit();
			const refit = setInterval(fit, 1e3);
			let lastPixel = live.current.pixel;
			const ray = new three.Raycaster(), ndc = new three.Vector2();
			const pick = (e) => {
				const r = canvas.getBoundingClientRect();
				ndc.set((e.clientX - r.left) / r.width * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
				ray.setFromCamera(ndc, camera);
				const A = live.current.aim;
				if (A) {
					const list = [...pieces.entries()].filter(([k, p]) => p.g.visible && A.ok(k));
					const h = ray.intersectObjects(list.map(([, p]) => p.g.userData.hit), false)[0];
					if (h) A.pick(list.find(([, p]) => p.g.userData.hit === h.object)[0]);
					return;
				}
				const hits = [...pieces.values()].filter((p) => p.g.visible && p.mk !== void 0).map((p) => p.g.userData.hit);
				const h = ray.intersectObjects(hits, false)[0];
				if (h) {
					const p = [...pieces.values()].find((x) => x.g.userData.hit === h.object);
					live.current.onMove(p.mk);
				}
			};
			const ptrs = /* @__PURE__ */ new Map();
			let moved = 0, pinch0 = 0, zoom0 = 1;
			const clampWant = () => {
				want.el = Math.max(22, Math.min(89, want.el));
				want.zoom = Math.max(.45, Math.min(1.6, want.zoom));
			};
			const onDown = (e) => {
				if (e.pointerType === "mouse" && e.button !== 0) return;
				ptrs.set(e.pointerId, {
					x: e.clientX,
					y: e.clientY
				});
				if (ptrs.size === 1) moved = 0;
				if (ptrs.size === 2) {
					const [a, b] = [...ptrs.values()];
					pinch0 = Math.hypot(a.x - b.x, a.y - b.y);
					zoom0 = want.zoom;
					moved = 99;
				}
				try {
					canvas.setPointerCapture(e.pointerId);
				} catch {}
			};
			const onMovePtr = (e) => {
				const p = ptrs.get(e.pointerId);
				if (!p) return;
				const dx = e.clientX - p.x, dy = e.clientY - p.y;
				p.x = e.clientX;
				p.y = e.clientY;
				if (live.current.locked) return;
				if (ptrs.size >= 2) {
					const [a, b] = [...ptrs.values()];
					const d = Math.hypot(a.x - b.x, a.y - b.y);
					if (pinch0 > 0) want.zoom = zoom0 * (pinch0 / Math.max(20, d));
				} else {
					moved += Math.abs(dx) + Math.abs(dy);
					if (moved < 6) return;
					want.az -= dx * .009;
					want.el += dy * .25;
				}
				clampWant();
			};
			const onUp = (e) => {
				if (!ptrs.has(e.pointerId)) return;
				if (ptrs.size === 1 && moved < 6) pick(e);
				ptrs.delete(e.pointerId);
				if (ptrs.size < 2) pinch0 = 0;
			};
			const onWheel = (e) => {
				if (live.current.locked) return;
				e.preventDefault();
				want.zoom *= Math.exp(e.deltaY * .0012);
				clampWant();
			};
			canvas.addEventListener("pointerdown", onDown);
			canvas.addEventListener("pointermove", onMovePtr);
			canvas.addEventListener("pointerup", onUp);
			canvas.addEventListener("pointercancel", onUp);
			canvas.addEventListener("wheel", onWheel, { passive: false });
			window.__l4pick = () => {
				const p = [...pieces.values()].find((x) => x.g.visible && x.mk !== void 0);
				if (p) live.current.onMove(p.mk);
				return !!p;
			};
			let thrown = null;
			const tmpQ = new three.Quaternion(), tmpV = new three.Vector3();
			const startThrow = (id, value) => {
				const endQ = new three.Quaternion().setFromAxisAngle(new three.Vector3(0, 1, 0), Math.random() * Math.PI * 2).multiply(UP_Q[value] || UP_Q[1]);
				const right = new three.Vector3().setFromMatrixColumn(camera.matrixWorld, 0).setY(0).normalize();
				thrown = {
					id,
					t0: performance.now(),
					value,
					endQ,
					land: [0, 0],
					start: right.clone().multiplyScalar(-10).setY(2.4),
					axis: new three.Vector3(Math.random() - .5, .3, Math.random() - .5).normalize()
				};
			};
			const project = (obj, dy = .7) => {
				obj.getWorldPosition(tmpV);
				tmpV.y += dy;
				tmpV.project(camera);
				return [(tmpV.x * .5 + .5) * W, (-tmpV.y * .5 + .5) * H];
			};
			const burst = (g) => {
				const [x, y] = project(g, .6);
				const d = document.createElement("div");
				d.className = "l3-burst";
				d.style.left = `${x}px`;
				d.style.top = `${y}px`;
				d.innerHTML = "<i></i><span>💥</span>";
				fxLayer.appendChild(d);
				setTimeout(() => d.remove(), 900);
			};
			const ghosts = [];
			const LAUNCH_MS = KICK_HIT$1;
			const spawnGhost = (it, seat, fwd, now) => {
				const g = makeHorse(seat, "plain");
				g.userData.ring.visible = false;
				g.rotation.order = "YXZ";
				g.rotation.y = it.g.rotation.y;
				const m = g.userData.mat;
				m.transparent = true;
				g.position.set(it.g.position.x + fwd[0] * .12, TOP, it.g.position.z + fwd[1] * .12);
				board.add(g);
				const side = (Math.random() - .5) * .45;
				const sp = 3.4 + Math.random() * 1;
				ghosts.push({
					g,
					m,
					t0: now,
					last: now,
					state: "wait",
					bounces: 0,
					v: [
						(fwd[0] + -fwd[1] * side) * sp,
						6.2 + Math.random() * 1,
						(fwd[1] + fwd[0] * side) * sp
					],
					w: [
						(Math.random() < .5 ? -1 : 1) * (15 + Math.random() * 8),
						(Math.random() - .5) * 12,
						(Math.random() < .5 ? -1 : 1) * (13 + Math.random() * 8)
					]
				});
			};
			const angDiff = (a, target) => Math.atan2(Math.sin(target - a), Math.cos(target - a));
			const updateGhosts = (now) => {
				const half = S / 2 - .15;
				for (let i = ghosts.length - 1; i >= 0; i--) {
					const o = ghosts[i], g = o.g;
					const dt = Math.min(.05, (now - o.last) / 1e3);
					o.last = now;
					let gone = false;
					if (o.state === "wait") {
						g.rotation.z = Math.sin(now / 28) * .08;
						if (now - o.t0 >= LAUNCH_MS) {
							o.state = "fly";
							burst(g);
						}
					} else if (o.state === "fly" || o.state === "fall") {
						o.v[1] -= 22 * dt;
						g.position.x += o.v[0] * dt;
						g.position.y += o.v[1] * dt;
						g.position.z += o.v[2] * dt;
						g.rotation.x += o.w[0] * dt;
						g.rotation.y += o.w[1] * dt;
						g.rotation.z += o.w[2] * dt;
						const out = Math.abs(g.position.x) > half || Math.abs(g.position.z) > half;
						if (o.state === "fly" && out && g.position.y < 1.2) o.state = "fall";
						if (o.state === "fly" && g.position.y <= .22 && o.v[1] < 0) {
							o.bounces++;
							g.position.y = .22;
							o.v[1] = -o.v[1] * .45;
							o.v[0] *= .62;
							o.v[2] *= .62;
							o.w = o.w.map((x) => x * .7);
							if (o.bounces >= 3 || o.v[1] < 1) {
								o.state = "lie";
								o.lieT = now;
								o.side = Math.abs(angDiff(g.rotation.x, Math.PI / 2)) < Math.abs(angDiff(g.rotation.x, -Math.PI / 2)) ? Math.PI / 2 : -Math.PI / 2;
							}
						}
						if (o.state === "fall") {
							if (g.position.y < -.5) o.m.opacity = Math.max(0, 1 + (g.position.y + .5) / 3);
							if (g.position.y < -4) gone = true;
						}
					} else if (o.state === "lie") {
						g.position.x += o.v[0] * dt;
						g.position.z += o.v[2] * dt;
						o.v[0] *= Math.pow(.02, dt);
						o.v[2] *= Math.pow(.02, dt);
						const k = Math.min(1, dt * 14);
						g.rotation.x += angDiff(g.rotation.x, o.side) * k;
						g.rotation.z += angDiff(g.rotation.z, 0) * k;
						g.position.y += (.24 - g.position.y) * k;
						const lt = now - o.lieT;
						if (lt > 1e3) o.m.opacity = Math.max(0, 1 - (lt - 1e3) / 600);
						if (lt > 1600) gone = true;
					}
					if (gone) {
						board.remove(g);
						ghosts.splice(i, 1);
					}
				}
			};
			let raf = 0, prevKick = {}, lastEvId = live.current.ev ? live.current.ev.id : "none";
			let lastFrame = performance.now();
			let ema = 16, lastRaf = 0, evalAt = performance.now() + 3e3, smoothFor = 0, raised = false;
			const applyQuality = () => {
				lastSizeKey = "";
				fit();
				sun.castShadow = quality < 3;
				if (quality >= 2 && sun.shadow.mapSize.x > 512) {
					sun.shadow.mapSize.set(512, 512);
					sun.shadow.map?.dispose();
					sun.shadow.map = null;
				}
			};
			applyQuality();
			const loop = (now) => {
				raf = requestAnimationFrame(loop);
				if (lastRaf) {
					const d = now - lastRaf;
					if (d < 250) ema = ema * .92 + d * .08;
				}
				lastRaf = now;
				if (now > evalAt) {
					evalAt = now + 2e3;
					if (ema > 42 && quality < Q_PR.length - 1) {
						quality++;
						try {
							kho.setItem("aecg-ludo-q2", String(quality));
						} catch {}
						applyQuality();
						ema = 16;
						evalAt = now + 3e3;
						smoothFor = 0;
					} else if (ema < 36 && quality > 0 && !raised) {
						smoothFor += 2e3;
						if (smoothFor >= 1e4) {
							quality--;
							raised = true;
							smoothFor = 0;
							try {
								kho.setItem("aecg-ludo-q2", String(quality));
							} catch {}
							applyQuality();
						}
					} else smoothFor = 0;
				}
				tick(now);
			};
			const watchdog = setInterval(() => {
				const t = performance.now();
				if (document.visibilityState === "visible" && t - lastFrame > 400) tick(t);
			}, 100);
			const tick = (now) => {
				lastFrame = performance.now();
				const P = live.current;
				if (P.pixel !== lastPixel) {
					lastPixel = P.pixel;
					fit();
				}
				board.rotation.y = -P.angle * Math.PI / 180;
				if (Math.abs(cam.az - want.az) + Math.abs(cam.el - want.el) + Math.abs(cam.zoom - want.zoom) > 1e-4) {
					cam.az += (want.az - cam.az) * .2;
					cam.el += (want.el - cam.el) * .2;
					cam.zoom += (want.zoom - cam.zoom) * .2;
					placeCamera();
				}
				const seen = /* @__PURE__ */ new Set();
				const yardCount = {};
				for (const p of P.players) {
					const shownOf = (k) => P.disp[`${p.name}:${k}`] ?? p.pieces[k];
					const yard = [
						0,
						1,
						2,
						3
					].filter((k) => shownOf(k) < 0);
					const yardRep = yard.find((k) => !P.kick[`${p.name}:${k}`]) ?? yard[0];
					yardCount[p.seat] = yard.length;
					const yardCan = P.showMovable && p.name === P.me ? yard.find((k) => P.movable.includes(k)) : void 0;
					p.pieces.forEach((q, k) => {
						const key = `${p.name}:${k}`;
						const shown = shownOf(k);
						const inYard = shown < 0;
						const kickSt = P.kick[key];
						let it = pieces.get(key);
						if (!it && !knightGoc) return;
						if (it && it.seat !== p.seat) {
							board.remove(it.g);
							pieces.delete(key);
							it = null;
						}
						if (!it) {
							it = {
								g: makeHorse(p.seat, "plain"),
								last: null,
								seat: p.seat
							};
							board.add(it.g);
							pieces.set(key, it);
						}
						seen.add(key);
						it.g.visible = !(inYard && k !== yardRep) && shown !== void 0 && kickSt !== "hit" && kickSt !== "fly";
						const mk = inYard ? yardCan : k;
						const can = P.showMovable && p.name === P.me && mk !== void 0 && P.movable.includes(mk);
						it.mk = can ? mk : void 0;
						const [tx, tz] = toWorld(posOf(p.seat, shown, k));
						const sig = `${shown}`;
						if (it.last === null) {
							it.g.position.set(tx, TOP, tz);
							it.last = sig;
							it.from = [tx, tz];
							it.to = [tx, tz];
							it.t0 = 0;
							it.dur = 1;
						} else if (it.last !== sig) {
							const home = shown < 0;
							it.from = [it.g.position.x, it.g.position.z];
							it.to = [tx, tz];
							it.t0 = now;
							const far = !home && Math.hypot(tx - it.from[0], tz - it.from[1]) > 1.2;
							it.dur = home ? 1e3 : far ? 900 : HOP_MS;
							it.arc = home ? 3.2 : far ? 2.4 : .42;
							it.spin = home ? Math.PI * 4 : far ? Math.PI * 2 : 0;
							it.kickHop = !home && kickSt === "kick";
							if (it.kickHop) {
								it.dur = KICK_HOP_MS;
								it.arc = 0;
								it.kickH = far ? 1.7 : 1;
							}
							it.last = sig;
						}
						const t = Math.min(1, (now - it.t0) / it.dur);
						const e = t < .5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
						it.g.position.x = it.from[0] + (it.to[0] - it.from[0]) * e;
						it.g.position.z = it.from[1] + (it.to[1] - it.from[1]) * e;
						let y = TOP + Math.sin(Math.PI * t) * (it.arc || 0);
						if (can) y += .08 + Math.abs(Math.sin(now / 220)) * .16;
						it.g.position.y = y;
						const look = (a, b) => {
							const [ax, az] = toWorld(posOf(p.seat, a, k)), [bx, bz] = toWorld(posOf(p.seat, b, k));
							return Math.hypot(bx - ax, bz - az) > .001 ? Math.atan2(bz - az, -(bx - ax)) : null;
						};
						let want = shown < 0 ? look(-1, 0) : shown >= 62 ? look(shown - 1, shown) : t < 1 ? Math.atan2(it.to[1] - it.from[1], -(it.to[0] - it.from[0])) : look(shown, shown + 1);
						if (want == null) want = it.g.rotation.y;
						let dr = want - it.g.rotation.y;
						dr = Math.atan2(Math.sin(dr), Math.cos(dr));
						it.g.rotation.y += dr * .25;
						if (it.spin && t < 1) it.g.rotation.y += it.spin * .016;
						if (kickSt === "kick" || it.kickHop && t < 1) {
							if (kickSt === "kick" && prevKick[key] !== "kick") it.kickT0 = now;
							const hop = it.kickHop && it.t0 >= (it.kickT0 || 0) - 50;
							const kt = now - (hop ? it.t0 : it.kickT0);
							const [ax, az] = hop ? it.from : it.to, [bx, bz] = it.to;
							let f, h, tilt;
							if (kt < 180) {
								const u = kt / 180;
								f = .5 * (1 - (1 - u) ** 2);
								h = .6 * Math.sin(u * Math.PI / 2);
								tilt = .15 * u;
							} else if (kt < 520) {
								const e = 1 - (1 - (kt - 180) / 340) ** 3;
								f = .5 + .05 * e;
								h = .6 + .14 * e;
								tilt = .15 + .75 * e;
							} else if (kt < 590) {
								const u = (kt - KICK_HIT$1 + 50) / 70;
								f = .55 + .45 * u * u;
								h = .74 - .62 * u * u;
								tilt = .9 - 1.65 * u;
							} else {
								const u = Math.min(1, (kt - KICK_HIT$1 - 20) / 160);
								f = 1;
								h = .12 * (1 - u);
								tilt = -.75 * (1 - u);
							}
							it.g.position.x = ax + (bx - ax) * f;
							it.g.position.z = az + (bz - az) * f;
							it.g.position.y = TOP + h * (hop ? it.kickH || 1 : 1);
							it.g.rotation.z = tilt;
						} else it.g.rotation.z *= .8;
						if (kickSt === "hit" && prevKick[key] !== "hit") {
							const atk = Object.keys(P.kick).find((x) => P.kick[x] === "kick");
							const ai = atk && pieces.get(atk);
							let fwd;
							const dx = ai ? it.g.position.x - ai.g.position.x : 0, dz = ai ? it.g.position.z - ai.g.position.z : 0, dl = Math.hypot(dx, dz);
							const hx = ai ? ai.to[0] - ai.from[0] : 0, hz = ai ? ai.to[1] - ai.from[1] : 0, hl = Math.hypot(hx, hz);
							if (ai && dl > .15) fwd = [dx / dl, dz / dl];
							else if (ai && hl > .05) fwd = [hx / hl, hz / hl];
							else if (ai) fwd = [-Math.cos(ai.g.rotation.y), Math.sin(ai.g.rotation.y)];
							else {
								const l = Math.hypot(it.g.position.x, it.g.position.z) || 1;
								fwd = [it.g.position.x / l, it.g.position.z / l];
							}
							spawnGhost(it, p.seat, fwd, now);
						}
						let sc = HS;
						if (shown >= 62) {
							if (it.finT == null) it.finT = it.t0 + it.dur;
							const ft = (now - it.finT) / 700;
							if (ft > 0) {
								sc *= Math.max(0, 1 - ft);
								it.g.position.y += Math.sin(Math.min(1, ft) * Math.PI) * .6;
								it.g.rotation.y += .15;
							}
							if (ft >= 1) it.g.visible = false;
						} else it.finT = null;
						it.g.scale.set(sc, sc, sc * THIN);
						const target = !!P.aim && P.aim.ok(key);
						const picked = !!P.aim && (P.aim.picked || []).includes(key);
						it.g.userData.ring.visible = false;
						const auraCol = picked ? AURA.picked : target ? P.aim.kind === "own" ? AURA.own : AURA.foe : can ? AURA.can : null;
						let au = auras.get(key);
						if (auraCol && it.g.visible) {
							if (!au) {
								au = makeAura();
								auras.set(key, au);
								board.add(au);
							}
							au.position.set(it.g.position.x, TOP, it.g.position.z);
							au.userData.update(now, auraCol, picked || target);
						} else if (au) {
							board.remove(au);
							auras.delete(key);
						}
						const isStun = P.stun.includes(key);
						it.g.userData.mat.emissive.setRGB(can ? .18 + .12 * Math.sin(now / 200) : target ? .12 + .1 * Math.sin(now / 150) : 0, can ? .14 : 0, 0);
						it.g.userData.mat.color.set(isStun ? "#7d7d86" : COL[p.seat]);
						let bub = bubbles.get(key);
						if (P.shield.includes(key) && it.g.visible) {
							if (!bub) {
								bub = new three.Mesh(new three.SphereGeometry(.62, 48, 32), shieldMat);
								bubbles.set(key, bub);
								board.add(bub);
							}
							bub.position.set(it.g.position.x, it.g.position.y + .5, it.g.position.z);
						} else if (bub) {
							board.remove(bub);
							bubbles.delete(key);
						}
						let st = starsOf.get(key);
						if (isStun && it.g.visible) {
							if (!st) {
								st = makeStars();
								starsOf.set(key, st);
								board.add(st);
							}
							st.position.set(it.g.position.x, it.g.position.y + 1.25, it.g.position.z);
							st.children.forEach((c) => {
								const a = c.userData.a + now / 400;
								c.position.set(Math.cos(a) * .38, Math.sin(now / 300 + c.userData.a) * .06, Math.sin(a) * .38);
							});
						} else if (st) {
							board.remove(st);
							starsOf.delete(key);
						}
					});
				}
				prevKick = { ...P.kick };
				updateGhosts(now);
				for (const [key, it] of pieces) if (!seen.has(key)) {
					board.remove(it.g);
					pieces.delete(key);
				}
				let flash = 0, boltLit = 0;
				for (let i = bolts.length - 1; i >= 0; i--) {
					const b = bolts[i];
					if (b.t0 === null) b.t0 = now;
					const f = Math.floor((now - b.t0) / 1e3 * BOLT_FPS);
					if (f >= BOLT_FRAMES) {
						scene.remove(b.sprite);
						b.sprite.material.map.dispose();
						b.sprite.material.dispose();
						bolts.splice(i, 1);
						continue;
					}
					b.sprite.material.map.offset.set(f % 4 / 4, 1 - (Math.floor(f / 4) + 1) / 3);
					boltLit = Math.max(boltLit, 26 * BOLT_LIT[f]);
					flash = Math.max(flash, BOLT_FLASH[f] || 0);
				}
				wrap.style.setProperty("--flash", flash);
				boltLight.intensity = boltLit;
				shieldMat.uniforms.t.value = now / 1e3;
				const wantBoxes = new Set(P.boxes || []);
				for (const c of wantBoxes) if (!gifts.has(c)) {
					const gft = makeGift();
					const [gx, gz] = toWorld(posOf(0, c, 0));
					gft.position.set(gx, TOP, gz);
					gft.userData.born = now;
					gifts.set(c, gft);
					board.add(gft);
				}
				for (const [c, gft] of gifts) if (!wantBoxes.has(c)) {
					board.remove(gft);
					gifts.delete(c);
				}
				for (const [c, gft] of gifts) {
					const b = gft.userData.box, grow = Math.min(1, (now - gft.userData.born) / 400);
					b.position.y = .32 + Math.sin(now / 450 + c) * .07;
					b.rotation.y = now / 900 + c;
					b.scale.setScalar(grow * (1 + .04 * Math.sin(now / 200 + c)));
					gft.userData.glow.material.opacity = .25 + .15 * Math.sin(now / 300 + c);
				}
				if (P.ev && P.ev.id !== lastEvId) {
					if (P.ev.type === "use" && P.ev.item === "bolt" && pieces.get(P.ev.key)) {
						const target = pieces.get(P.ev.key).g.getWorldPosition(new three.Vector3());
						const tex = loadBoltTex().clone();
						tex.needsUpdate = true;
						tex.offset.set(0, 2 / 3);
						const sprite = new three.Sprite(new three.SpriteMaterial({
							map: tex,
							transparent: true,
							blending: three.AdditiveBlending,
							depthTest: false,
							depthWrite: false
						}));
						sprite.center.set(.5, .03);
						const H = 4.6;
						sprite.scale.set(H * .488, H, 1);
						sprite.position.set(target.x, TOP, target.z);
						sprite.renderOrder = 10;
						boltLight.position.set(target.x, 1.6, target.z);
						scene.add(sprite);
						bolts.push({
							sprite,
							t0: null
						});
					}
					lastEvId = P.ev.id;
				}
				for (const p of P.players) {
					const n = yardCount[p.seat];
					let b = badges.get(p.seat);
					if (!b) {
						b = document.createElement("b");
						b.className = "l3-count";
						b.style.background = COL[p.seat];
						badgeLayer.appendChild(b);
						badges.set(p.seat, b);
					}
					if (n > 1) {
						const rep = [...pieces.entries()].find(([k, it]) => k.startsWith(`${p.name}:`) && it.g.visible && (P.disp[k] ?? p.pieces[+k.split(":")[1]]) < 0);
						if (rep) {
							const [x, y1] = project(rep[1].g, 1.4), [, y0] = project(rep[1].g, 0);
							const y = Math.min(y1, y0 - 34);
							const L = `${Math.round(x)}px`, T = `${Math.round(y)}px`, txt = `×${n}`;
							if (b.style.left !== L) b.style.left = L;
							if (b.style.top !== T) b.style.top = T;
							if (b.textContent !== txt) b.textContent = txt;
							if (b.style.display) b.style.display = "";
						} else if (b.style.display !== "none") b.style.display = "none";
					} else if (b.style.display !== "none") b.style.display = "none";
				}
				for (const [seat, b] of badges) if (!P.players.some((p) => p.seat === seat)) {
					b.remove();
					badges.delete(seat);
				}
				const pending = !!P.thr?.pending;
				const show = P.thr && (P.dice > 0 || pending) && (P.flying || P.holding);
				if (show && (!thrown || thrown.id !== P.thr.id)) startThrow(P.thr.id, P.dice || 1 + Math.floor(Math.random() * 6));
				if (show && thrown && !pending && P.dice > 0 && thrown.value !== P.dice) {
					thrown.value = P.dice;
					thrown.endQ = new three.Quaternion().setFromAxisAngle(new three.Vector3(0, 1, 0), Math.random() * Math.PI * 2).multiply(UP_Q[P.dice] || UP_Q[1]);
				}
				if (show && thrown && pending && now - thrown.t0 > 770) thrown.t0 = now - 770;
				dice.visible = !!show && !!thrown;
				if (dice.visible) {
					const t = Math.min(1, (now - thrown.t0) / 1100);
					const ex = 1 - Math.pow(1 - t, 2.2);
					dice.position.x = thrown.start.x * (1 - ex) + thrown.land[0] * ex;
					dice.position.z = thrown.start.z * (1 - ex) + thrown.land[1] * ex;
					const bounces = [
						[
							0,
							.42,
							2.4
						],
						[
							.42,
							.72,
							.9
						],
						[
							.72,
							.9,
							.35
						],
						[
							.9,
							1,
							.1
						]
					];
					let by = 0;
					for (const [a, b, hgt] of bounces) if (t >= a && t <= b) {
						const u = (t - a) / (b - a);
						by = a === 0 ? thrown.start.y * (1 - u) + Math.sin(Math.PI * u) * .6 : Math.sin(Math.PI * u) * hgt;
					}
					dice.position.y = .6 + by;
					if (t < .8) {
						tmpQ.setFromAxisAngle(thrown.axis, .32 * (1 - t));
						dice.quaternion.premultiply(tmpQ);
					} else dice.quaternion.slerp(thrown.endQ, .25);
					if (t >= 1) dice.quaternion.copy(thrown.endQ);
				}
				renderer.render(scene, camera);
			};
			raf = requestAnimationFrame(loop);
			return () => {
				cancelAnimationFrame(raf);
				clearInterval(watchdog);
				ro.disconnect();
				clearInterval(refit);
				canvas.removeEventListener("pointerdown", onDown);
				canvas.removeEventListener("pointermove", onMovePtr);
				canvas.removeEventListener("pointerup", onUp);
				canvas.removeEventListener("pointercancel", onUp);
				canvas.removeEventListener("wheel", onWheel);
				renderer.dispose();
				canvas.remove();
				for (const b of badges.values()) b.remove();
			};
		}, []);
		return /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
			className: `l4 ${props.locked ? "locked" : ""}`,
			ref: wrapRef,
			children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", { className: "l4-badges" }), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", { className: "l4-fx" })]
		});
	}
	var S, TOP, toWorld, HOP_MS, Q_PR, quality, KICK_HIT$1, KICK_HOP_MS, HS, THIN, gradTex, toon, outlineMat, knightGeo, knightFlat, knightP, loadKnight, knightGoc, loadKnightGoc, NOISE, FACE_OF, UP_Q, qTex, shieldMat, BOLT_FPS, BOLT_FRAMES, BOLT_LIT, BOLT_FLASH, boltTex, loadBoltTex, AURA, streakTex;
	var init_Ludo3D = __esmMin((() => {
		init_hinh();
		init_kho();
		init_Ludo();
		S = 10;
		TOP = .02;
		toWorld = ([x, y]) => [(x / 100 - .5) * S, (y / 100 - .5) * S];
		HOP_MS = 250;
		Q_PR = [
			2,
			1.75,
			1.5,
			1.5
		];
		quality = (() => {
			try {
				return Math.min(3, Math.max(0, Number(kho.getItem("aecg-ludo-q2")) || 0));
			} catch {
				return 0;
			}
		})();
		KICK_HIT$1 = 570;
		KICK_HOP_MS = 750;
		HS = 1;
		THIN = 1;
		gradTex = null;
		toon = (color, extra = {}) => new three.MeshToonMaterial({
			color,
			gradientMap: toonGrad(),
			...extra
		});
		outlineMat = new three.MeshBasicMaterial({
			color: 2759186,
			side: three.BackSide
		});
		knightGeo = null, knightFlat = null;
		knightP = null;
		loadKnight = () => knightP ||= Promise.resolve(NGUA()).then((buf) => {
			const [nv, nf] = new Uint32Array(buf, 0, 2);
			const g = new three.BufferGeometry();
			g.setAttribute("position", new three.BufferAttribute(new Float32Array(buf, 8, nv * 3), 3));
			g.setIndex(new three.BufferAttribute(new Uint16Array(buf, 8 + nv * 12, nf * 3), 1));
			g.computeVertexNormals();
			knightGeo = g;
			knightFlat = (0, three_examples_jsm_utils_BufferGeometryUtils_js.toCreasedNormals)(g, three.MathUtils.degToRad(35));
		}).catch(() => {});
		knightGoc = null;
		loadKnightGoc = () => knightGoc ? Promise.resolve(knightGoc) : Promise.resolve(NGUA()).then((buf) => {
			const [nv, nf] = new Uint32Array(buf, 0, 2);
			const g = new three.BufferGeometry();
			g.setAttribute("position", new three.BufferAttribute(new Float32Array(buf, 8, nv * 3), 3));
			g.setIndex(new three.BufferAttribute(new Uint16Array(buf, 8 + nv * 12, nf * 3), 1));
			knightGoc = (0, three_examples_jsm_utils_BufferGeometryUtils_js.toCreasedNormals)(g, three.MathUtils.degToRad(30));
			return knightGoc;
		});
		NOISE = `
  float h3(vec3 p){ p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
  float n3(vec3 x){ vec3 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f);
    return mix(mix(mix(h3(i), h3(i + vec3(1,0,0)), f.x), mix(h3(i + vec3(0,1,0)), h3(i + vec3(1,1,0)), f.x), f.y),
               mix(mix(h3(i + vec3(0,0,1)), h3(i + vec3(1,0,1)), f.x), mix(h3(i + vec3(0,1,1)), h3(i + vec3(1,1,1)), f.x), f.y), f.z); }
`;
		FACE_OF = {
			1: 2,
			6: 3,
			3: 0,
			4: 1,
			2: 4,
			5: 5
		};
		UP_Q = {
			1: new three.Quaternion(),
			6: new three.Quaternion().setFromAxisAngle(new three.Vector3(1, 0, 0), Math.PI),
			2: new three.Quaternion().setFromAxisAngle(new three.Vector3(1, 0, 0), -Math.PI / 2),
			5: new three.Quaternion().setFromAxisAngle(new three.Vector3(1, 0, 0), Math.PI / 2),
			3: new three.Quaternion().setFromAxisAngle(new three.Vector3(0, 0, 1), Math.PI / 2),
			4: new three.Quaternion().setFromAxisAngle(new three.Vector3(0, 0, 1), -Math.PI / 2)
		};
		qTex = null;
		shieldMat = new three.ShaderMaterial({
			transparent: true,
			depthWrite: false,
			side: three.DoubleSide,
			uniforms: { t: { value: 0 } },
			vertexShader: `
    varying vec3 vN; varying vec3 vV; varying vec3 vL;
    void main(){
      vec4 mv = modelViewMatrix * vec4(position, 1.0);
      vN = normalize(normalMatrix * normal); vV = normalize(-mv.xyz); vL = normalize(position);
      gl_Position = projectionMatrix * mv;
    }`,
			fragmentShader: `
    uniform float t;
    varying vec3 vN; varying vec3 vV; varying vec3 vL;
    // Khoảng cách tới tâm ô lục giác (lưới lục giác dạng "nhọn trên")
    float hexD(vec2 p){ p = abs(p); return max(dot(p, normalize(vec2(1.0, 1.7320508))), p.x); }
    void main(){
      vec3 N = normalize(vN), V = normalize(vV);
      float facing = abs(dot(N, V));
      float fres = pow(1.0 - facing, 2.4);
      // Toạ độ trên mặt cầu → lưới lục giác
      vec2 uv = vec2(atan(vL.z, vL.x) / 6.2831853 * 14.0, acos(clamp(vL.y, -1.0, 1.0)) / 3.1415926 * 7.5);
      vec2 r = vec2(1.0, 1.7320508), h = r * 0.5;
      vec2 a = mod(uv, r) - h, b = mod(uv - h, r) - h;
      vec2 g = dot(a, a) < dot(b, b) ? a : b;
      float d = hexD(g);
      float line = smoothstep(0.40, 0.47, d);                 // viền ô

      float inner = smoothstep(0.47, 0.40, d) * smoothstep(0.30, 0.40, d); // mép trong ô (sáng nhẹ)
      float pole = smoothstep(0.93, 0.72, abs(vL.y));     // 2 đỉnh cầu ô bị dồn lại: cho lưới mờ dần
      line *= pole; inner *= pole;
      // Vệt sáng chạy từ dưới lên
      float wave = smoothstep(0.18, 0.0, abs(fract(vL.y * 0.5 + 0.5 - t * 0.35) - 0.5));
      vec3 glass = vec3(0.78, 0.84, 0.92);
      vec3 col = glass * 0.55;
      col = mix(col, vec3(0.86, 0.97, 1.0), line * 0.6);      // viền ô trắng xanh trong suốt
      col += vec3(0.65, 0.95, 1.0) * inner * 0.25;
      col += vec3(0.55, 1.0, 0.95) * line * wave * 0.9;      // lưới loé sáng theo vệt chạy
      col += vec3(0.75, 1.0, 0.98) * fres * 1.2;             // viền ngoài xanh ngọc
      float spec = pow(max(dot(reflect(-normalize(vec3(-0.4, 0.8, 0.5)), N), V), 0.0), 40.0);
      col += vec3(1.0) * spec * 0.8;                          // bóng kính
      float alpha = 0.08 + line * 0.14 + inner * 0.03 + fres * 0.75 + wave * line * 0.45 + spec * 0.5;
      gl_FragColor = vec4(col, clamp(alpha, 0.0, 0.95));
    }`
		});
		BOLT_FPS = 20, BOLT_FRAMES = 12;
		BOLT_LIT = [
			1,
			1,
			1,
			1,
			1,
			0,
			1,
			0,
			0,
			.6,
			0,
			.5
		];
		BOLT_FLASH = {
			0: .85,
			1: .35,
			2: .7,
			4: .5,
			6: .75,
			9: .3
		};
		boltTex = null;
		loadBoltTex = () => {
			if (boltTex) return boltTex;
			boltTex = new three.TextureLoader().load(H("set"));
			boltTex.colorSpace = three.SRGBColorSpace;
			boltTex.repeat.set(.25, 1 / 3);
			return boltTex;
		};
		AURA = {
			can: new three.Color(2879594),
			own: new three.Color(2879594),
			foe: new three.Color(0xff3b3b),
			picked: new three.Color(2879594)
		};
		streakTex = null;
	}));
	// ma/Ludo.jsx
	function facing(a, b, angle, prev) {
		const dx = b[0] - a[0], dy = b[1] - a[1];
		if (Math.abs(dx) < .01 && Math.abs(dy) < .01) return prev;
		const r = angle * Math.PI / 180;
		const sx = dx * Math.cos(r) - dy * Math.sin(r), sy = dx * Math.sin(r) + dy * Math.cos(r);
		if (Math.abs(sx) < .05) return sy > 0 ? prev?.[1] === "r" ? "dr" : "dl" : prev?.[1] === "r" ? "ur" : "ul";
		return (sy > .05 ? "d" : sy < -.05 ? "u" : prev?.[0] || "d") + (sx < 0 ? "l" : "r");
	}
	function posOf(seat, p, k) {
		if (p < 0) return YARD[seat];
		if (p <= 55) return TRACK$1[(seat * 14 + p) % 56];
		if (p < 62) return HOME[seat][p - 55 - 1];
		return FIN[seat];
	}
	function Immersive({ view, table, me, act, playing, onExit, openRules, emotes = [], hud, onLang }) {
		const [muted, setMutedUI] = (0, react.useState)(isMuted);
		const [emoOpen, setEmoOpen] = (0, react.useState)(false);
		const [menu, setMenu] = (0, react.useState)(false);
		const [vols, setVols] = (0, react.useState)(getVolumes), pixel = false;
		const [locked, setLocked] = (0, react.useState)(() => readFlag("aecg-ludo-lock", false));
		const [camView, setCamView] = (0, react.useState)(() => {
			try {
				return kho.getItem("aecg-ludo-view") || "tilt";
			} catch {
				return "tilt";
			}
		});
		const [resetKey, setResetKey] = (0, react.useState)(0);
		const tv = {
			on: false,
			talking: /* @__PURE__ */ new Set(),
			inVoice: /* @__PURE__ */ new Set(),
			muted: true
		};
		const [aim, setAim] = (0, react.useState)(null);
		const changeVol = (k, v) => {
			setVolumes({ [k]: v });
			setVols(getVolumes());
			unlockSfx();
		};
		const players = view?.players || table?.players.map((p, i, all) => ({
			name: p.name,
			seat: p.pref ?? (all.length === 2 ? [0, 2][i] : i),
			pieces: [
				-1,
				-1,
				-1,
				-1
			]
		})) || [];
		const mine = players.find((p) => p.name === me);
		const mySeat = mine?.seat ?? 0;
		const angle = -45 + 90 * mySeat;
		const BASE_SHIFT = .118 * HORSE_H / Math.cos(TILT * Math.PI / 180);
		BASE_SHIFT * Math.sin(angle * Math.PI / 180);
		BASE_SHIFT * Math.cos(angle * Math.PI / 180);
		const slotOf = (p) => p.name === me ? "bl" : [
			"bl",
			"br",
			"tr",
			"tl"
		][(p.seat - mySeat + 4) % 4];
		const FROM = {
			bl: [-1, 1],
			tl: [-1, -1],
			tr: [1, -1],
			br: [1, 1]
		};
		const [thr, setThr] = (0, react.useState)(null);
		const holdUntil = (0, react.useRef)(0);
		const [, setTick] = (0, react.useState)(0);
		const lastRoll = (0, react.useRef)(null);
		const preRoll = (0, react.useRef)(0);
		const preRollGiveUp = (0, react.useRef)(0);
		(0, react.useEffect)(() => {
			if (!view) return;
			if (lastRoll.current === null) {
				lastRoll.current = view.rollId;
				return;
			}
			if (view.rollId === lastRoll.current) return;
			lastRoll.current = view.rollId;
			if (preRoll.current && view.roller === me) {
				const elapsed = Date.now() - preRoll.current;
				preRoll.current = 0;
				clearTimeout(preRollGiveUp.current);
				const landIn = Math.max(300, 1100 - elapsed);
				setThr((x) => x && {
					...x,
					pending: false
				});
				holdUntil.current = Date.now() + landIn + 1e3;
				const t1 = setTimeout(() => {
					setThr((x) => x && {
						...x,
						phase: "land"
					});
					sfx.land();
				}, landIn);
				const t2 = setTimeout(() => setTick((x) => x + 1), landIn + 1050);
				return () => {
					clearTimeout(t1);
					clearTimeout(t2);
				};
			}
			const roller = players.find((p) => p.name === view.roller);
			const from = FROM[roller ? slotOf(roller) : "bl"];
			const sr = stageRef.current?.getBoundingClientRect(), bb = boardRef.current?.getBoundingClientRect();
			const land = sr && bb ? [Math.round(bb.left + bb.width / 2 - sr.left), Math.round(bb.top + bb.height / 2 - sr.top) - 14] : [sr ? sr.width / 2 : 0, sr ? sr.height * .46 : 0];
			setThr({
				id: view.rollId,
				from,
				land,
				phase: "fly"
			});
			sfx.roll();
			holdUntil.current = Date.now() + 2100;
			const t1 = setTimeout(() => {
				setThr((x) => x && {
					...x,
					phase: "land"
				});
				sfx.land();
			}, 1100);
			const t2 = setTimeout(() => setTick((x) => x + 1), 2150);
			return () => {
				clearTimeout(t1);
				clearTimeout(t2);
			};
		}, [view?.rollId]);
		const flying = thr?.phase === "fly";
		const holding = flying || Date.now() < holdUntil.current;
		const rolling = holding;
		const [disp, setDisp] = (0, react.useState)({});
		const face = (0, react.useRef)({});
		const target = (0, react.useMemo)(() => {
			const m = {};
			for (const p of players) p.pieces.forEach((q, k) => {
				m[`${p.name}:${k}`] = q;
			});
			return m;
		}, [view]);
		const [kick, setKick] = (0, react.useState)({});
		const kickRef = (0, react.useRef)({});
		const pendingKick = (0, react.useRef)(null);
		const [bursts, setBursts] = (0, react.useState)([]);
		const stageRef = (0, react.useRef)(null);
		const boardRef = (0, react.useRef)(null);
		const startKick = (victims, atk = null, land = null) => {
			if (!atk) atk = view?.moved ? `${view.moved.name}:${view.moved.k}` : null;
			const st = {};
			for (const v of victims) {
				kickRef.current[v] = "hit";
				st[v] = "hit";
			}
			if (atk) st[atk] = "kick";
			setKick((k) => ({
				...k,
				...st
			}));
			if (land !== null) setDisp((d) => ({
				...d,
				[atk]: land
			}));
			setTimeout(() => sfx.capture(), KICK_HIT);
			setTimeout(() => {
				setDisp((d) => {
					const n = { ...d };
					for (const v of victims) n[v] = -1;
					return n;
				});
				setKick((k) => {
					const n = { ...k };
					for (const v of victims) n[v] = "fly";
					if (atk) delete n[atk];
					return n;
				});
				pendingKick.current = null;
			}, 820);
			setTimeout(() => {
				setKick((k) => {
					const n = { ...k };
					for (const v of victims) delete n[v];
					return n;
				});
				for (const v of victims) delete kickRef.current[v];
			}, 2070);
		};
		const stepping = Object.keys(kick).length > 0 || Object.keys(target).some((k) => target[k] < 0 && disp[k] >= 0) || Object.keys(target).some((k) => disp[k] !== void 0 && target[k] > disp[k] && disp[k] >= 0);
		(0, react.useEffect)(() => {
			const t = setTimeout(() => {
				setDisp((d) => {
					const n = { ...d };
					let moving = false;
					for (const k of Object.keys(target)) {
						const want = target[k], cur = n[k];
						if (cur === void 0) {
							n[k] = want;
							continue;
						}
						const [pn, kk] = k.split(":");
						const seat = players.find((p) => p.name === pn)?.seat ?? 0;
						const turnTo = (from, to) => {
							face.current[k] = facing(posOf(seat, from, +kk), posOf(seat, to, +kk), angle, face.current[k]);
						};
						const next = want > cur && cur >= 0 ? cur + 1 : want === 0 && cur < 0 ? 0 : null;
						if (next !== null && next === want && view?.moved && k === `${view.moved.name}:${view.moved.k}`) {
							if (pendingKick.current === k) {
								moving = true;
								continue;
							}
							const dest = posOf(seat, want, +kk);
							const victims = Object.keys(target).filter((v) => {
								if (v === k || target[v] >= 0 || n[v] === void 0 || n[v] < 0 || kickRef.current[v]) return false;
								const [vn, vk] = v.split(":");
								const pos = posOf(players.find((p) => p.name === vn)?.seat ?? 0, n[v], +vk);
								return Math.abs(pos[0] - dest[0]) + Math.abs(pos[1] - dest[1]) < .5;
							});
							if (victims.length) {
								turnTo(cur, want);
								pendingKick.current = k;
								moving = true;
								setTimeout(() => startKick(victims, k, want), 0);
								continue;
							}
						}
						if (want > cur && cur >= 0) {
							turnTo(cur, cur + 1);
							n[k] = cur + 1;
							moving = true;
							if (n[k] === 62) sfx.home();
							else if (n[k] > 55) sfx.lane();
							else sfx.step();
						} else if (want === 0 && cur < 0) {
							turnTo(cur, 0);
							n[k] = 0;
							moving = true;
							sfx.step();
						} else if (want >= 0 && cur >= 0 && want < cur) n[k] = want;
					}
					if (!moving) {
						const victims = Object.keys(target).filter((k) => target[k] < 0 && n[k] >= 0 && !kickRef.current[k]);
						if (victims.length) setTimeout(() => startKick(victims), 0);
					}
					for (const k of Object.keys(n)) if (!(k in target)) delete n[k];
					return Object.keys(n).length === Object.keys(d).length && Object.keys(n).every((k) => n[k] === d[k]) ? d : n;
				});
			}, Math.max(0, holdUntil.current - Date.now()) + STEP_MS);
			return () => clearTimeout(t);
		}, [
			target,
			disp,
			thr
		]);
		const myTurn = playing && view?.turn === me;
		const rerollSel = aim?.id === "reroll" && myTurn && (view.phase === "move" || view.phase === "stuck") && !rolling && !stepping;
		const canRoll = myTurn && view.phase === "roll" && !rolling && !stepping || rerollSel;
		(0, react.useEffect)(() => {
			if (canRoll) sfx.turn();
		}, [canRoll, view?.rollId]);
		(0, react.useEffect)(() => {
			if (view?.over) sfx.win();
		}, [!!view?.over]);
		(0, react.useEffect)(() => {
			window.addEventListener("pointerdown", unlockSfx);
			return () => window.removeEventListener("pointerdown", unlockSfx);
		}, []);
		const wasPlaying = (0, react.useRef)(false);
		(0, react.useEffect)(() => {
			if (playing && !wasPlaying.current) sfx.start();
			wasPlaying.current = !!playing;
		}, [playing]);
		const [sparks, setSparks] = (0, react.useState)([]);
		const roll = (e) => {
			unlockSfx();
			const sr = stageRef.current?.getBoundingClientRect(), br = e?.currentTarget?.getBoundingClientRect();
			if (sr && br) {
				const COLS = [
					"#ffe066",
					"#ffd43b",
					"#ff922b",
					"#fff",
					"#ffa94d",
					"#fff3bf"
				];
				const id = Math.random();
				const parts = Array.from({ length: 22 }, (_, i) => {
					const a = i / 22 * Math.PI * 2 + Math.random() * .3, d = 70 + Math.random() * 90;
					return {
						dx: Math.cos(a) * d,
						dy: Math.sin(a) * d - 20,
						c: COLS[i % COLS.length],
						k: [
							"★",
							"●",
							"✦",
							"▬"
						][i % 4],
						s: .7 + Math.random() * .8,
						r: Math.round(a * 57.3)
					};
				});
				const b = {
					id,
					x: br.left - sr.left + br.width / 2,
					y: br.top - sr.top + br.height / 2,
					parts
				};
				setSparks((l) => [...l, b]);
				setTimeout(() => setSparks((l) => l.filter((x) => x.id !== id)), 900);
			}
			if (aim && aim.id === "reroll") {
				act({ use: aim.idx });
				setAim(null);
				startPreRoll();
				return;
			}
			if (aim && (aim.id === "boots" || aim.id === "jump")) {
				act({ use: aim.idx });
				setAim(null);
			}
			act({ roll: true });
			startPreRoll();
		};
		const startPreRoll = () => {
			preRoll.current = Date.now();
			setThr({
				id: `pre${Date.now()}`,
				from: FROM.bl,
				land: [0, 0],
				phase: "fly",
				pending: true
			});
			sfx.roll();
			holdUntil.current = Date.now() + 4e3;
			clearTimeout(preRollGiveUp.current);
			preRollGiveUp.current = setTimeout(() => {
				if (preRoll.current) {
					preRoll.current = 0;
					setThr(null);
					holdUntil.current = 0;
					setTick((x) => x + 1);
				}
			}, 3e3);
		};
		const showMovable = myTurn && view.phase === "move" && !rolling && !stepping && !aim;
		const myBag = mine?.inv || [];
		const canUseNow = (id) => {
			if (!view?.items || !myTurn || view.used || rolling || stepping) return false;
			if (id !== "reroll" && !(mine?.pieces || []).some((q) => q >= 0 && q < 62)) return false;
			const w = ITEMS$1[id]?.when;
			return w === "roll" ? view.phase === "roll" : w === "move" ? view.phase === "move" || view.phase === "stuck" : view.phase === "roll" || view.phase === "move";
		};
		const onTrackKey = (key) => {
			const [n, k] = [key.slice(0, key.lastIndexOf(":")), +key.slice(key.lastIndexOf(":") + 1)];
			const p = players.find((x) => x.name === n);
			const q = p?.pieces[k];
			return {
				p,
				k,
				ok: q >= 0 && q <= 55
			};
		};
		const startUse = (idx) => {
			unlockSfx();
			const id = myBag[idx], it = ITEMS$1[id];
			if (aim?.idx === idx) {
				setAim(null);
				return;
			}
			if (!it || !canUseNow(id)) return;
			setAim({
				idx,
				id,
				picks: []
			});
		};
		const aimOk = (key) => {
			if (!aim) return false;
			const t = onTrackKey(key);
			if (!t.ok) return false;
			if (ITEMS$1[aim.id].need[aim.picks.length] === "own") return t.p?.name === me;
			return t.p && t.p.name !== me && (aim.id === "bolt" || !(view.shield || []).includes(key));
		};
		const aimPick = (key) => {
			if (!aimOk(key)) return;
			const picks = [...aim.picks, key];
			if (picks.length < ITEMS$1[aim.id].need.length) {
				setAim({
					...aim,
					picks
				});
				return;
			}
			act({
				use: aim.idx,
				target: picks[0],
				target2: picks[1]
			});
			setAim(null);
		};
		(0, react.useEffect)(() => {
			if (!myTurn) setAim(null);
		}, [myTurn]);
		const [pops, setPops] = (0, react.useState)([]);
		const lastEv = (0, react.useRef)(null);
		(0, react.useEffect)(() => {
			if (!view) return;
			const ev = view.ev;
			if (lastEv.current === null) {
				lastEv.current = ev ? ev.id : "none";
				return;
			}
			if (!ev || ev.id === lastEv.current) return;
			lastEv.current = ev.id;
			if (ev.type === "gift" && stepping) {
				pendingGift.current = ev;
				return;
			}
			fireEv(ev);
		}, [!!view, view?.ev?.id]);
		const pendingGift = (0, react.useRef)(null);
		(0, react.useEffect)(() => {
			if (stepping || !pendingGift.current) return;
			const ev = pendingGift.current;
			pendingGift.current = null;
			fireEv(ev);
		}, [stepping]);
		const lastBoxes = (0, react.useRef)([]);
		const boxesNow = view?.items ? view.boxes || [] : [];
		if (!stepping) lastBoxes.current = boxesNow;
		const boxesShown = stepping ? [.../* @__PURE__ */ new Set([...boxesNow, ...lastBoxes.current])] : boxesNow;
		function fireEv(ev) {
			if (!ITEMS$1[ev.item]) return;
			if (ev.type === "gift") sfx.gift();
			else if (sfx[ev.item]) sfx[ev.item]();
			else sfx.shield();
			const pop = {
				id: Math.random(),
				name: ev.by,
				item: ev.item,
				text: ev.broke ? t$1("pop.broke") : t$1(ev.type === "gift" ? "pop.gift" : "pop.use", { item: itName(ev.item) }),
				gift: ev.type === "gift"
			};
			setPops((l) => [...l.slice(-4), pop]);
			setTimeout(() => setPops((l) => l.filter((x) => x !== pop)), 2200);
			if (ev.item === "swap" && ev.key && ev.key2) setDisp((d) => ({
				...d,
				[ev.key]: target[ev.key],
				[ev.key2]: target[ev.key2]
			}));
		}
		const others = players.filter((p) => p.name !== me);
		const voiceOf = (n) => !tv.on ? null : tv.talking.has(n) ? "talk" : n === me && tv.muted ? "mute" : tv.inVoice.has(n) ? "on" : null;
		const total = (p) => p.pieces.reduce((s, q) => s + Math.max(0, q + 1), 0) / 252;
		return /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
			className: "l3",
			onPointerDown: unlockSfx,
			children: [
				/* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", { className: "l3-sky" }),
				/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("header", {
					className: "l3-top",
					children: [
						/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("button", {
							className: "l3-btn",
							onClick: onExit,
							children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("img", {
								src: H("nut-thoat"),
								alt: ""
							}), t$1("btn.exit")]
						}),
						/* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", { className: "l3-sp" }),
						/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
							className: "l3-menu-wrap",
							children: [/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("button", {
								className: "l3-btn",
								onClick: () => setMenu((v) => !v),
								children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("img", {
									src: H("nut-caidat"),
									alt: ""
								}), t$1("btn.settings")]
							}), menu && /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
								className: "l3-menu",
								onClick: () => setMenu(false),
								children: [
									/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
										className: "l3-vol",
										onClick: (e) => e.stopPropagation(),
										children: [/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("label", { children: [
											t$1("set.sfx"),
											" ",
											/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("b", { children: [Math.round(vols.sfx * 100), "%"] }),
											/* @__PURE__ */ (0, react_jsx_runtime.jsx)("input", {
												type: "range",
												min: "0",
												max: "1",
												step: "0.05",
												value: vols.sfx,
												onChange: (e) => {
													changeVol("sfx", +e.target.value);
													sfx.step();
												}
											})
										] }), /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("label", { children: [
											t$1("set.music"),
											" ",
											/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("b", { children: [Math.round(vols.music * 100), "%"] }),
											/* @__PURE__ */ (0, react_jsx_runtime.jsx)("input", {
												type: "range",
												min: "0",
												max: "1",
												step: "0.05",
												value: vols.music,
												onChange: (e) => changeVol("music", +e.target.value)
											})
										] })]
									}),
									/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("button", {
										onClick: () => {
											setLocked(!locked);
											saveFlag("aecg-ludo-lock", !locked);
										},
										children: [
											t$1("set.lock"),
											": ",
											/* @__PURE__ */ (0, react_jsx_runtime.jsx)("b", { children: locked ? t$1("on") : t$1("off") })
										]
									}),
									/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("button", {
										onClick: () => {
											const v = camView === "top" ? "tilt" : "top";
											setCamView(v);
											try {
												kho.setItem("aecg-ludo-view", v);
											} catch {}
										},
										children: [
											t$1("set.view"),
											": ",
											/* @__PURE__ */ (0, react_jsx_runtime.jsx)("b", { children: camView === "top" ? t$1("set.view.top") : t$1("set.view.tilt") })
										]
									}),
									/* @__PURE__ */ (0, react_jsx_runtime.jsx)("button", {
										onClick: () => setResetKey((k) => k + 1),
										children: t$1("set.reset")
									}),
									/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("button", {
										onClick: (e) => {
											e.stopPropagation();
											const i = NGON_NGU.findIndex((x) => x[0] === getLang());
											onLang(NGON_NGU[(i + 1) % NGON_NGU.length][0]);
										},
										children: [
											t$1("set.lang"),
											": ",
											/* @__PURE__ */ (0, react_jsx_runtime.jsx)("b", { children: NGON_NGU.find((x) => x[0] === getLang())[1] })
										]
									}),
									/* @__PURE__ */ (0, react_jsx_runtime.jsx)("button", {
										onClick: onExit,
										children: t$1("tohome")
									})
								]
							})]
						}),
						/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("button", {
							className: `l3-btn ${muted ? "off" : ""}`,
							onClick: () => {
								unlockSfx();
								setMuted(!muted);
								setMutedUI(!muted);
							},
							children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("img", {
								src: H("nut-amthanh"),
								alt: ""
							}), t$1("btn.sound")]
						}),
						/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("button", {
							className: "l3-btn",
							onClick: openRules,
							children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("img", {
								src: H("nut-trogiup"),
								alt: ""
							}), t$1("btn.help")]
						})
					]
				}),
				/* @__PURE__ */ (0, react_jsx_runtime.jsx)("h1", {
					className: "l3-title",
					children: /* @__PURE__ */ (0, react_jsx_runtime.jsx)(Logo, {})
				}),
				/* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
					className: "l3-ticker-slot",
					children: view?.log?.length > 0 && /* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
						className: "l3-ticker",
						children: view.log[view.log.length - 1]
					}, view.log[view.log.length - 1])
				}),
				/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
					className: `l3-stage v2`,
					ref: stageRef,
					children: [
						/* @__PURE__ */ (0, react_jsx_runtime.jsx)(react.Suspense, {
							fallback: /* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
								className: "l4-load",
								children: t$1("loading")
							}),
							children: /* @__PURE__ */ (0, react_jsx_runtime.jsx)(Board3D, {
								players,
								disp,
								kick,
								me,
								angle,
								pixel,
								locked,
								view: camView,
								resetKey,
								showMovable,
								movable: view?.movable || [],
								onMove: (mk) => act({ move: mk }),
								boxes: boxesShown,
								shield: view?.shield || [],
								stun: view?.stun || [],
								ev: view?.ev,
								aim: aim && ITEMS$1[aim.id].need ? {
									ok: aimOk,
									pick: aimPick,
									kind: ITEMS$1[aim.id].need[aim.picks.length],
									picked: aim.picks
								} : null,
								thr,
								dice: thr?.pending ? 0 : view?.dice || 0,
								flying,
								holding
							})
						}),
						false,
						/* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
							className: "l3-sparks",
							children: sparks.map((b) => /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
								className: "l3-spark-src",
								style: {
									left: b.x,
									top: b.y
								},
								children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("i", { className: "l3-spark-ring" }), b.parts.map((p, i) => /* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
									style: {
										"--dx": `${p.dx}px`,
										"--dy": `${p.dy}px`,
										"--s": p.s,
										"--r": `${p.r}deg`,
										color: p.c
									},
									children: p.k
								}, i))]
							}, b.id))
						}),
						/* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
							className: "l3-bursts",
							children: bursts.map((b) => /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
								className: "l3-burst",
								style: {
									left: b.x,
									top: b.y
								},
								children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("i", {}), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {})]
							}, b.id))
						}),
						false,
						false,
						canRoll && (0, react_dom.createPortal)(/* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
							className: "l3-float",
							children: /* @__PURE__ */ (0, react_jsx_runtime.jsx)("button", {
								className: "l3-roll",
								onClick: roll,
								"aria-label": t$1("roll"),
								children: getLang() === "zh" ? /* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
									className: "l3-roll-chu",
									children: "掷骰"
								}) : /* @__PURE__ */ (0, react_jsx_runtime.jsx)("img", {
									src: H(getLang() === "vi" ? "nut-do-3" : "nut-do-3-en"),
									alt: ""
								})
							})
						}), document.body),
						myTurn && view.phase === "stuck" && !rolling && !stepping && aim?.id !== "reroll" && /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
							className: "l3-stuck",
							ref: (el) => {
								const bag = el && document.querySelector(".l3-bag");
								if (bag) el.style.setProperty("--bag-top", `${Math.round(window.innerHeight - bag.getBoundingClientRect().top)}px`);
							},
							children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", { children: t$1("stuck", { d: view.dice }) }), /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
								className: "row",
								children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("button", {
									className: "primary",
									onClick: () => {
										unlockSfx();
										setAim(null);
										act({ use: myBag.indexOf("reroll") });
									},
									children: t$1("stuck.reroll")
								}), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("button", {
									onClick: () => act({ pass: true }),
									children: t$1("stuck.pass")
								})]
							})]
						}),
						view?.items && mine && myTurn && myBag.some((id) => canUseNow(id)) && /* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
							className: `l3-bag on ${view.phase === "roll" ? "" : "thap"}`,
							children: myBag.map((id, i) => canUseNow(id) && /* @__PURE__ */ (0, react_jsx_runtime.jsx)("button", {
								className: `l3-item ${aim?.idx === i ? "aiming" : ""}`,
								onClick: () => aim?.idx === i ? setAim(null) : startUse(i),
								title: `${itName(id)}: ${itTip(id)}`,
								children: /* @__PURE__ */ (0, react_jsx_runtime.jsx)(ItemIcon, {
									id,
									className: "l3-item-img"
								})
							}, i))
						}),
						/* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
							className: "l3-pops",
							children: pops.map((x) => /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
								className: `l3-pop ${x.gift ? "gift" : ""}`,
								children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)(ItemIcon, {
									id: x.item,
									className: "l3-pop-img"
								}), /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("span", { children: [
									/* @__PURE__ */ (0, react_jsx_runtime.jsx)("b", { children: x.name }),
									" ",
									x.text
								] })]
							}, x.id))
						}),
						view?.over && /* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
							className: "l3-win",
							children: view.over.winners?.[0] === me ? t$1("win.you") : view.over.text
						})
					]
				}),
				hud,
				mine && /* @__PURE__ */ (0, react_jsx_runtime.jsx)(PlayerCard, {
					p: mine,
					turn: view?.turn === me && playing,
					slot: "bl",
					me: true,
					emotes,
					total: total(mine),
					voice: voiceOf(me),
					face: SPRITE[mine.seat]
				}),
				others.map((p) => /* @__PURE__ */ (0, react_jsx_runtime.jsx)(PlayerCard, {
					p,
					turn: view?.turn === p.name && playing,
					slot: mine ? slotOf(p) : [
						"tl",
						"tr",
						"br",
						"bl"
					][others.indexOf(p)],
					emotes,
					total: total(p),
					bot: table?.players.find((x) => x.name === p.name)?.bot,
					face: p.name === me ? null : SPRITE[p.seat],
					voice: voiceOf(p.name)
				}, p.name))
			]
		});
	}
	function PlayerCard({ p, turn, slot, me, emotes, total, bot, voice, face }) {
		const mine = emotes.filter((e) => e.name === p.name);
		const done = p.pieces.filter((q) => q === 62).length;
		return /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
			className: `l3-pc ${slot} ${turn ? "turn" : ""} ${me ? "me" : ""}`,
			style: {
				"--c": COL[p.seat],
				"--d": DARK[p.seat],
				"--l": LIGHT[p.seat],
				"--p": `${Math.round(total * 360)}deg`
			},
			children: [
				/* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
					className: "l3-pc-av",
					children: /* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
						className: "l3-pc-ring",
						children: /* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
							className: "l3-pc-face",
							children: /* @__PURE__ */ (0, react_jsx_runtime.jsx)("img", {
								className: p.avatar ? "ccn-face meo" : "ccn-face",
								src: p.avatar || H(`ngua-${SPRITE[p.seat]}-dr`),
								alt: "",
								draggable: "false"
							})
						})
					})
				}),
				/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
					className: "l3-pc-plate",
					children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("b", {
						className: "l3-pc-name",
						title: p.name,
						children: p.name
					}), /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
						className: "l3-pc-bar",
						children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("i", { style: { width: `${Math.max(4, Math.round(total * 100))}%` } }), /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("span", { children: [
							done,
							"/",
							p.goal || 4
						] })]
					})]
				}),
				p.inv?.length > 0 && /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
					className: "l3-pc-gift",
					title: p.inv.map((id) => itName(id)).join(", "),
					children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("img", {
						className: "ccn-gift",
						src: H("items/reroll"),
						alt: ""
					}), p.inv.length]
				}),
				turn && /* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
					className: "l3-pc-turn",
					children: t$1("turn")
				}),
				voice && /* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
					className: `l3-pc-voice ${voice === "talk" ? "talk" : ""}`,
					title: voice === "talk" ? "Đang nói" : "Đang ở trong voice",
					children: voice === "talk" ? "🔊" : voice === "mute" ? "🔇" : "🎧"
				}),
				/* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
					className: "l3-bubbles",
					children: mine.map((e) => /* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", { children: e.e }, e.id))
				})
			]
		});
	}
	function Rules() {
		return /* @__PURE__ */ (0, react_jsx_runtime.jsxs)(react_jsx_runtime.Fragment, { children: [
			/* @__PURE__ */ (0, react_jsx_runtime.jsx)("h3", { children: t$1("title") }),
			/* @__PURE__ */ (0, react_jsx_runtime.jsx)("ol", { children: t$1("rules").map((r, i) => /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("li", { children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", { dangerouslySetInnerHTML: { __html: r } }), i === 6 && /* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
				className: "l3-help-items",
				children: Object.entries(ITEMS$1).map(([id, it]) => /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("img", {
					src: itemImg(id),
					alt: ""
				}), /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("span", { children: [
					/* @__PURE__ */ (0, react_jsx_runtime.jsx)("b", { children: itName(id) }),
					" ",
					itTip(id),
					" ",
					it.need ? t$1("how.need") : it.when === "roll" ? t$1("how.roll") : t$1("how.move")
				] })] }, id))
			})] }, i)) }),
			/* @__PURE__ */ (0, react_jsx_runtime.jsx)("p", {
				className: "muted",
				children: t$1("rules.cam")
			}),
			/* @__PURE__ */ (0, react_jsx_runtime.jsx)("p", {
				className: "muted",
				children: t$1("rules.free")
			})
		] });
	}
	var GX, GY, PX, PY, cell, TRACK$1, HOME, YARD, FIN, COL, DARK, LIGHT, TILT, HORSE_H, SPRITE, STEP_MS, KICK_HIT, ITEMS$1, itName, itTip, itemImg, ItemIcon, sfx, Board3D, readFlag, saveFlag, Logo;
	var init_Ludo = __esmMin((() => {
		init_hinh();
		init_kho();
		init_sfx();
		init_i18n();
		init_preload_helper();
		GX = (c) => c <= 6 ? 114 + 52.3 * c : c === 7 ? 506 : 582 + 52.7 * (c - 8);
		GY = (r) => r <= 6 ? 125 + 52.4 * r : r === 7 ? 513 : 586 + 53 * (r - 8);
		PX = (x) => (x - 58) / 906 * 100;
		PY = (y) => (y - 64) / 900 * 100;
		cell = ([c, r]) => [PX(GX(c)), PY(GY(r))];
		TRACK$1 = [
			...[
				0,
				1,
				2,
				3,
				4,
				5,
				6
			].map((x) => [x, 8]),
			...[
				9,
				10,
				11,
				12,
				13,
				14
			].map((y) => [6, y]),
			[7, 14],
			...[
				14,
				13,
				12,
				11,
				10,
				9
			].map((y) => [8, y]),
			...[
				8,
				9,
				10,
				11,
				12,
				13,
				14
			].map((x) => [x, 8]),
			[14, 7],
			...[
				14,
				13,
				12,
				11,
				10,
				9,
				8
			].map((x) => [x, 6]),
			...[
				5,
				4,
				3,
				2,
				1,
				0
			].map((y) => [8, y]),
			[7, 0],
			...[
				0,
				1,
				2,
				3,
				4,
				5
			].map((y) => [6, y]),
			...[
				6,
				5,
				4,
				3,
				2,
				1,
				0
			].map((x) => [x, 6]),
			[0, 7]
		].map(cell);
		HOME = [
			[
				1,
				2,
				3,
				4,
				5,
				6
			].map((x) => [x, 7]),
			[
				13,
				12,
				11,
				10,
				9,
				8
			].map((y) => [7, y]),
			[
				13,
				12,
				11,
				10,
				9,
				8
			].map((x) => [x, 7]),
			[
				1,
				2,
				3,
				4,
				5,
				6
			].map((y) => [7, y])
		].map((l) => l.map(cell));
		YARD = [
			[238, 780],
			[775, 780],
			[775, 242],
			[238, 242]
		].map(([x, y]) => [PX(x), PY(y)]);
		FIN = [
			[-2.4, 0],
			[0, 2.4],
			[2.4, 0],
			[0, -2.4]
		].map(([dx, dy]) => [PX(506) + dx, PY(513) + dy]);
		COL = [
			"#e5383b",
			"#1e7ae0",
			"#f5b800",
			"#2fb344"
		];
		DARK = [
			"#9d0208",
			"#0d4ea6",
			"#b07d00",
			"#1b7a2c"
		];
		LIGHT = [
			"#ffd6d6",
			"#d0ebff",
			"#fff3bf",
			"#d3f9d8"
		];
		TILT = 52;
		HORSE_H = 205;
		SPRITE = [
			"red",
			"blue",
			"yellow",
			"green"
		];
		STEP_MS = 280;
		KICK_HIT = 570;
		ITEMS$1 = {
			reroll: { when: "move" },
			boots: { when: "roll" },
			jump: { when: "roll" },
			shield: {
				when: "any",
				need: ["own"]
			},
			bolt: {
				when: "any",
				need: ["foe"]
			},
			swap: {
				when: "any",
				need: ["own", "foe"]
			}
		};
		itName = (id) => t$1("item." + id);
		itTip = (id) => t$1("tip." + id);
		itemImg = (id) => H("items/" + id);
		if (typeof window !== "undefined") for (const id of [
			"reroll",
			"boots",
			"jump",
			"shield",
			"bolt",
			"swap"
		]) {
			const i = new Image();
			i.src = itemImg(id);
		}
		ItemIcon = ({ id, className }) => /* @__PURE__ */ (0, react_jsx_runtime.jsx)("img", {
			className: className || "l3-ii",
			src: itemImg(id),
			alt: ITEMS$1[id] ? itName(id) : "",
			draggable: "false"
		});
		sfx = S$1;
		Board3D = (0, react.lazy)(() => __vitePreload(() => Promise.resolve().then(() => (init_Ludo3D(), Ludo3D_exports)), void 0, {}.url));
		readFlag = (k, d) => {
			try {
				const v = kho.getItem(k);
				return v === null ? d : v === "1";
			} catch {
				return d;
			}
		};
		saveFlag = (k, v) => {
			try {
				kho.setItem(k, v ? "1" : "0");
			} catch {}
		};
		Logo = () => getLang() === "zh" ? /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("span", {
			className: "ccn-title-zh",
			children: ["赛马棋 ", /* @__PURE__ */ (0, react_jsx_runtime.jsx)("em", { children: "3D" })]
		}) : /* @__PURE__ */ (0, react_jsx_runtime.jsx)("img", {
			src: H(getLang() === "vi" ? "logo-3d" : "logo-3d-en"),
			alt: t$1("title")
		});
	}));
	// ma/engine.js
	var t = (k, p) => p ? {
		k,
		p
	} : { k };
	var log = (s, msg) => {
		s.log.push(msg);
		if (s.log.length > 60) s.log.splice(0, s.log.length - 60);
	};
	var itn = (id) => t("item." + id);
	var COLORS = [
		"red",
		"blue",
		"yellow",
		"green"
	];
	var TRACK = 56;
	var LAST = 55;
	var trackIdx = (seat, p) => (seat * 14 + p) % TRACK;
	var progOf = (seat, cell) => (cell - seat * 14 + 112) % TRACK;
	var LUCKY = (d) => d === 1 || d === 6;
	var ITEMS = {
		reroll: {
			name: "Gieo lại",
			icon: "🎲",
			w: 3
		},
		boots: {
			name: "Giày gió",
			icon: "👟",
			w: 3
		},
		jump: {
			name: "Nhảy rào",
			icon: "🦘",
			w: 2
		},
		shield: {
			name: "Khiên",
			icon: "🛡",
			w: 2
		},
		bolt: {
			name: "Sét",
			icon: "⚡",
			w: 2
		},
		swap: {
			name: "Đổi chỗ",
			icon: "🔄",
			w: 1
		}
	};
	var BOXES = 4, BAG = 2, BOOTS = 3;
	var SHIELD_ROUNDS = 3;
	var STUN_TURNS = 2;
	var START_CELLS = [
		0,
		14,
		28,
		42
	];
	var keyOf = (name, k) => `${name}:${k}`;
	var engine_default = {
		name: "Cờ cá ngựa",
		min: 2,
		max: 4,
		botDelay: 1700,
		prefs: 4,
		create(names, options = {}, prefs = []) {
			const seats = names.map((_, i) => Number.isInteger(prefs[i]) ? prefs[i] : null);
			for (let i = 0; i < seats.length; i++) if (seats[i] !== null && seats.indexOf(seats[i]) !== i) seats[i] = null;
			for (let i = 0; i < seats.length; i++) {
				if (seats[i] !== null) continue;
				const other = names.length === 2 ? seats[1 - i] : null;
				const order = other !== null ? [
					(other + 2) % 4,
					0,
					1,
					2,
					3
				] : names.length === 2 ? [
					0,
					2,
					1,
					3
				] : [
					0,
					1,
					2,
					3
				];
				seats[i] = order.find((s) => !seats.includes(s));
			}
			const players = names.map((n, i) => ({
				name: n,
				seat: seats[i],
				color: COLORS[seats[i]],
				pieces: [
					-1,
					-1,
					-1,
					-1
				]
			})).sort((a, b) => a.seat - b.seat);
			const s = {
				players,
				turn: 0,
				dice: 0,
				rolls: 0,
				phase: "roll",
				sixes: 0,
				moved: null,
				log: [],
				over: null,
				finished: [],
				items: options.items !== false,
				goal: [1, 2].includes(options.goal) ? options.goal : 4,
				boxes: [],
				inv: {},
				shield: {},
				stun: {},
				mod: {
					boots: 0,
					jump: false
				},
				used: false,
				turnNo: 0,
				ev: null,
				evId: 0
			};
			for (const p of players) s.inv[p.name] = [];
			if (s.goal < 4) for (const p of players) p.pieces[0] = 0;
			if (s.items) for (let i = 0; i < BOXES; i++) spawnBox(s);
			return s;
		},
		act(s, name, a) {
			const p = s.players[s.turn];
			if (p.name !== name) throw new Error("Chưa tới lượt bạn");
			if (a.roll) {
				if (s.phase !== "roll") throw new Error(s.phase === "stuck" ? "Dùng Gieo lại hoặc bỏ lượt" : "Hãy đi quân");
				s.dice = 1 + Math.floor(Math.random() * 6);
				s.rolls++;
				s.roller = name;
				s.moved = null;
				s.sixes = s.dice === 6 ? s.sixes + 1 : 0;
				if (s.sixes === 3) {
					log(s, t("log.three6", { n: p.name }));
					return next(s);
				}
				return afterRoll(s, p);
			}
			if (a.pass) {
				if (s.phase !== "stuck") throw new Error("Không bỏ lượt lúc này được");
				log(s, t("log.nomove", {
					n: p.name,
					d: s.dice
				}));
				return LUCKY(s.dice) ? s.phase = "roll" : next(s);
			}
			if (a.use !== void 0) return useItem(s, p, a);
			if (a.move !== void 0) {
				if (s.phase !== "move") throw new Error("Hãy gieo xúc xắc");
				const k = Number(a.move);
				const to = moveTarget(s, p, k);
				if (to === null) throw new Error("Quân này không đi được");
				const from = p.pieces[k];
				const boosted = from >= 0 && to - from > s.dice;
				p.pieces[k] = to;
				s.moved = {
					name,
					k,
					from,
					to
				};
				if (boosted) log(s, t("log.boots", {
					n: p.name,
					x: to - from - s.dice
				}));
				s.mod = {
					boots: 0,
					jump: false
				};
				let bonus = LUCKY(s.dice);
				if (to <= LAST) {
					const cell = trackIdx(p.seat, to);
					for (const o of s.players) {
						if (o === p) continue;
						o.pieces.forEach((q, i) => {
							if (q >= 0 && q <= LAST && trackIdx(o.seat, q) === cell) {
								o.pieces[i] = -1;
								delete s.stun[keyOf(o.name, i)];
								bonus = true;
								log(s, t("log.kick", {
									n: p.name,
									o: o.name
								}));
							}
						});
					}
					if (s.items && s.boxes.includes(cell)) {
						s.boxes = s.boxes.filter((c) => c !== cell);
						const bag = s.inv[p.name];
						if (bag.length < BAG || s.cheat?.[p.name]) {
							const it = randomItem(s, p);
							bag.push(it);
							event(s, {
								type: "gift",
								by: p.name,
								item: it,
								key: keyOf(p.name, k)
							});
							log(s, t("log.gift", {
								n: p.name,
								item: itn(it)
							}));
						} else log(s, t("log.bagfull", { n: p.name }));
						spawnBox(s);
					}
				}
				if (to === 62) {
					log(s, t("log.home1", { n: p.name }));
					if (p.pieces.filter((q) => q === 62).length >= (s.goal || 4)) {
						s.finished.push(p.name);
						if ((s.goal || 4) === 4) log(s, t("log.home4", { n: p.name }));
						const prog = (o) => o.pieces.filter((q) => q === 62).length * 1e3 + o.pieces.reduce((a, q) => a + Math.max(0, q), 0);
						const left = s.players.filter((o) => o.name !== p.name).sort((a, b) => prog(b) - prog(a));
						s.over = {
							text: t("log.wins", { n: p.name }),
							winners: [p.name],
							ranking: [p.name, ...left.map((o) => o.name)]
						};
						return;
					}
					bonus = true;
				}
				if (bonus) {
					s.phase = "roll";
					return;
				}
				return next(s);
			}
		},
		view(s, name) {
			const me = s.players[s.turn];
			return {
				players: s.players.map((p) => ({
					name: p.name,
					color: p.color,
					seat: p.seat,
					pieces: p.pieces,
					goal: s.goal || 4,
					done: s.finished.includes(p.name),
					inv: s.inv?.[p.name] || []
				})),
				turn: me.name,
				dice: s.dice,
				rollId: s.rolls,
				roller: s.roller,
				phase: s.phase,
				moved: s.moved,
				log: s.log.slice(-12),
				over: s.over,
				movable: me.name === name && s.phase === "move" ? movable(s, me) : [],
				items: !!s.items,
				boxes: s.boxes || [],
				used: !!s.used,
				cheat: !!s.cheat?.[name],
				mod: s.mod || {},
				ev: s.ev,
				shield: Object.keys(s.shield || {}).filter((k) => s.shield[k] > 0),
				stun: Object.keys(s.stun || {}).filter((k) => s.stun[k])
			};
		},
		bot(s, name) {
			const p = s.players[s.turn];
			if (p.name !== name || s.over) return null;
			const use = s.items && !s.used ? botItem(s, p) : null;
			if (use) return use;
			if (s.phase === "stuck") return { pass: true };
			if (s.phase === "roll") return { roll: true };
			const can = movable(s, p);
			let best = can[0], bestScore = -1e9;
			for (const k of can) {
				const from = p.pieces[k], to = moveTarget(s, p, k);
				let sc = to / 10;
				if (to === 62) sc += 60;
				if (from < 0) sc += 40;
				if (to > LAST && from <= LAST) sc += 25;
				if (to <= LAST) {
					const cell = trackIdx(p.seat, to);
					if (s.players.some((o) => o !== p && o.pieces.some((q) => q >= 0 && q <= LAST && trackIdx(o.seat, q) === cell))) sc += 80;
					if (s.items && s.boxes.includes(cell) && s.inv[p.name].length < BAG) sc += 15;
				}
				if (sc > bestScore) {
					bestScore = sc;
					best = k;
				}
			}
			return { move: best };
		}
	};
	function afterRoll(s, p) {
		if (movable(s, p).length) {
			s.phase = "move";
			return;
		}
		if (s.items && !s.used && s.inv[p.name].includes("reroll")) {
			s.phase = "stuck";
			return;
		}
		log(s, t("log.nomove", {
			n: p.name,
			d: s.dice
		}));
		return LUCKY(s.dice) ? s.phase = "roll" : next(s);
	}
	var shielded = (s, name, k) => (s.shield?.[keyOf(name, k)] || 0) > 0;
	var stunned = (s, name, k) => !!s.stun?.[keyOf(name, k)];
	function event(s, e) {
		s.evId = (s.evId || 0) + 1;
		s.ev = {
			id: s.evId,
			...e
		};
	}
	function pieceAt(s, cell) {
		for (const o of s.players) for (let k = 0; k < 4; k++) {
			const q = o.pieces[k];
			if (q >= 0 && q <= LAST && trackIdx(o.seat, q) === cell) return {
				o,
				k
			};
		}
		return null;
	}
	var ownerAt = (s, cell) => pieceAt(s, cell)?.o || null;
	function moveTarget(s, p, k) {
		const q = p.pieces[k];
		if (q === 62 || stunned(s, p.name, k)) return null;
		if (q < 0) {
			if (!LUCKY(s.dice)) return null;
			const at = pieceAt(s, trackIdx(p.seat, 0));
			if (at && (at.o === p || shielded(s, at.o.name, at.k))) return null;
			return 0;
		}
		const tries = s.mod?.boots ? [s.dice + s.mod.boots, s.dice] : [s.dice];
		for (const step of tries) {
			let to = q + step;
			if (to > 62) {
				if (s.goal < 4 && q > LAST) to = 62;
				else continue;
			}
			let ok = true;
			for (let x = q + 1; x < to && ok; x++) if (x <= LAST) {
				if (!s.mod?.jump && ownerAt(s, trackIdx(p.seat, x))) ok = false;
			} else if (p.pieces.includes(x)) ok = false;
			if (!ok) continue;
			if (to <= LAST) {
				const at = pieceAt(s, trackIdx(p.seat, to));
				if (at && (at.o === p || shielded(s, at.o.name, at.k))) continue;
			} else if (to < 62 && p.pieces.includes(to)) continue;
			return to;
		}
		return null;
	}
	function movable(s, p) {
		const out = [];
		for (let k = 0; k < 4; k++) if (moveTarget(s, p, k) !== null) out.push(k);
		return out;
	}
	function spawnBox(s) {
		const busy = /* @__PURE__ */ new Set([...s.boxes, ...START_CELLS]);
		for (const o of s.players) for (const q of o.pieces) if (q >= 0 && q <= LAST) busy.add(trackIdx(o.seat, q));
		const free = [];
		for (let c = 0; c < TRACK; c++) if (!busy.has(c) && !s.boxes.some((b) => Math.abs(b - c) < 3)) free.push(c);
		if (free.length) s.boxes.push(free[Math.floor(Math.random() * free.length)]);
	}
	function randomItem(s, p) {
		const prog = (o) => o.pieces.reduce((t, q) => t + q + 1, 0);
		const sorted = [...s.players].sort((a, b) => prog(b) - prog(a));
		const lead = sorted[0] === p, last = sorted[sorted.length - 1] === p;
		const w = Object.entries(ITEMS).map(([id, it]) => [id, it.w * (last && (id === "bolt" || id === "swap") ? 2 : 1) * (lead && (id === "shield" || id === "reroll") ? 2 : 1)]);
		let r = Math.random() * w.reduce((t, [, x]) => t + x, 0);
		for (const [id, x] of w) if ((r -= x) <= 0) return id;
		return "reroll";
	}
	var parseKey = (s, key) => {
		const i = String(key || "").lastIndexOf(":");
		const o = s.players.find((x) => x.name === String(key).slice(0, i)), k = Number(String(key).slice(i + 1));
		return o && k >= 0 && k < 4 ? {
			o,
			k,
			q: o.pieces[k]
		} : null;
	};
	var onTrack = (t) => t && t.q >= 0 && t.q <= LAST;
	function useItem(s, p, a) {
		if (!s.items) throw new Error("Ván này không bật vật phẩm");
		if (s.used) throw new Error("Mỗi lượt chỉ dùng 1 vật phẩm");
		const out = p.pieces.some((q) => q >= 0 && q < 62);
		const bag = s.inv[p.name];
		const idx = Number(a.use);
		const id = bag[idx];
		if (!id) throw new Error("Không có vật phẩm này");
		ITEMS[id];
		if (!out && id !== "reroll") throw new Error("Cần có ngựa ra khỏi chuồng mới dùng được vật phẩm");
		const done = (e, msg) => {
			bag.splice(idx, 1);
			s.used = true;
			event(s, {
				type: "use",
				by: p.name,
				item: id,
				...e
			});
			log(s, msg ? [t("log.use", {
				n: p.name,
				item: itn(id)
			}), msg] : t("log.use", {
				n: p.name,
				item: itn(id)
			}));
		};
		if (id === "reroll") {
			if (s.phase !== "move" && s.phase !== "stuck") throw new Error("Gieo xúc xắc trước rồi mới gieo lại được");
			done({}, t("log.u.reroll", { d: s.dice }));
			s.dice = 1 + Math.floor(Math.random() * 6);
			s.rolls++;
			s.roller = p.name;
			s.moved = null;
			return afterRoll(s, p);
		}
		if (id === "boots" || id === "jump") {
			if (s.phase !== "roll") throw new Error("Dùng trước khi gieo xúc xắc");
			if (id === "boots") s.mod.boots = BOOTS;
			else s.mod.jump = true;
			return done({}, id === "boots" ? t("log.u.boots", { x: BOOTS }) : t("log.u.jump"));
		}
		if (s.phase !== "roll" && s.phase !== "move") throw new Error("Chưa dùng được lúc này");
		const tg = parseKey(s, a.target);
		if (id === "shield") {
			if (!tg || tg.o !== p || !onTrack(tg)) throw new Error("Chọn 1 ngựa của bạn đang ở vòng ngoài");
			s.shield[keyOf(p.name, tg.k)] = SHIELD_ROUNDS;
			done({ key: keyOf(p.name, tg.k) }, t("log.u.shield"));
			return next(s);
		}
		if (id === "bolt") {
			if (!tg || tg.o === p || !onTrack(tg)) throw new Error("Chọn 1 ngựa đối thủ đang ở vòng ngoài");
			const key = keyOf(tg.o.name, tg.k);
			if (shielded(s, tg.o.name, tg.k)) {
				delete s.shield[key];
				done({
					key,
					victim: tg.o.name,
					broke: true
				}, t("log.u.broke", { o: tg.o.name }));
				return next(s);
			}
			s.stun[key] = STUN_TURNS;
			done({
				key,
				victim: tg.o.name
			}, t("log.u.bolt", {
				o: tg.o.name,
				x: STUN_TURNS
			}));
			return next(s);
		}
		if (id === "swap") {
			const t2 = parseKey(s, a.target2);
			if (!tg || tg.o !== p || !onTrack(tg)) throw new Error("Chọn 1 ngựa của bạn đang ở vòng ngoài");
			if (!t2 || t2.o === p || !onTrack(t2)) throw new Error("Chọn 1 ngựa đối thủ đang ở vòng ngoài");
			if (shielded(s, t2.o.name, t2.k)) throw new Error("Ngựa đó đang có khiên");
			const cellA = trackIdx(p.seat, tg.q), cellB = trackIdx(t2.o.seat, t2.q);
			p.pieces[tg.k] = progOf(p.seat, cellB);
			t2.o.pieces[t2.k] = progOf(t2.o.seat, cellA);
			done({
				key: keyOf(p.name, tg.k),
				key2: keyOf(t2.o.name, t2.k),
				victim: t2.o.name
			}, t("log.u.swap", { o: t2.o.name }));
			return next(s);
		}
		throw new Error("Vật phẩm chưa hỗ trợ");
	}
	function botItem(s, p) {
		const bag = s.inv[p.name];
		if (!bag.length) return null;
		const at = (id) => bag.indexOf(id);
		const mine = [
			0,
			1,
			2,
			3
		].filter((k) => p.pieces[k] >= 0 && p.pieces[k] <= LAST);
		const foes = [];
		for (const o of s.players) if (o !== p) {
			for (let k = 0; k < 4; k++) if (o.pieces[k] >= 0 && o.pieces[k] <= LAST && !shielded(s, o.name, k)) foes.push({
				o,
				k,
				q: o.pieces[k]
			});
		}
		if (s.phase === "stuck" && at("reroll") >= 0) return { use: at("reroll") };
		if (!p.pieces.some((q) => q >= 0 && q < 62)) return null;
		if (s.phase === "move" && at("reroll") >= 0 && s.dice <= 2 && !LUCKY(s.dice) && Math.random() < .5) return { use: at("reroll") };
		if (s.phase !== "roll") return null;
		if (at("bolt") >= 0 && foes.length) {
			const f = foes.sort((a, b) => b.q - a.q)[0];
			if (f.q > 20) return {
				use: at("bolt"),
				target: keyOf(f.o.name, f.k)
			};
		}
		if (at("swap") >= 0 && mine.length && foes.length) {
			let best = null;
			for (const k of mine) for (const f of foes) {
				const gain = progOf(p.seat, trackIdx(f.o.seat, f.q)) - p.pieces[k];
				if (gain > 12 && (!best || gain > best.gain)) best = {
					k,
					f,
					gain
				};
			}
			if (best) return {
				use: at("swap"),
				target: keyOf(p.name, best.k),
				target2: keyOf(best.f.o.name, best.f.k)
			};
		}
		if (at("shield") >= 0 && mine.length) {
			const k = mine.sort((a, b) => p.pieces[b] - p.pieces[a])[0];
			const cell = trackIdx(p.seat, p.pieces[k]);
			if (foes.some((f) => {
				const d = (cell - trackIdx(f.o.seat, f.q) + TRACK) % TRACK;
				return d >= 1 && d <= 6;
			}) && !shielded(s, p.name, k)) return {
				use: at("shield"),
				target: keyOf(p.name, k)
			};
		}
		if (at("boots") >= 0 && mine.length) return { use: at("boots") };
		if (at("jump") >= 0 && mine.some((k) => {
			for (let x = 1; x <= 6; x++) if (ownerAt(s, trackIdx(p.seat, p.pieces[k] + x))) return true;
			return false;
		})) return { use: at("jump") };
		return null;
	}
	function next(s) {
		const cur = s.players[s.turn];
		if (s.stun) for (let k = 0; k < 4; k++) {
			const key = keyOf(cur.name, k);
			if (s.stun[key] && (s.stun[key] === true || --s.stun[key] <= 0)) delete s.stun[key];
		}
		s.turnNo = (s.turnNo || 0) + 1;
		s.mod = {
			boots: 0,
			jump: false
		};
		s.used = false;
		do
			s.turn = (s.turn + 1) % s.players.length;
		while (s.finished.includes(s.players[s.turn].name));
		const now = s.players[s.turn].name;
		if (s.shield) {
			for (const k of Object.keys(s.shield)) if (k.slice(0, k.lastIndexOf(":")) === now && --s.shield[k] <= 0) delete s.shield[k];
		}
		s.phase = "roll";
		s.sixes = 0;
	}
	// ma/local.js
	init_i18n();
	var clone$1 = (o) => JSON.parse(JSON.stringify(o));
	function useLocalGame() {
		const g = (0, react.useRef)(null);
		const [view, setView] = (0, react.useState)(null);
		const [table, setTable] = (0, react.useState)(null);
		const [err, setErr] = (0, react.useState)("");
		const errT = (0, react.useRef)(0);
		const push = (0, react.useCallback)(() => {
			const x = g.current;
			if (!x) {
				setView(null);
				setTable(null);
				return;
			}
			const v = clone$1(engine_default.view(x.s, x.me));
			v.log = v.log.map(hien);
			if (v.over) v.over.text = hien(v.over.text);
			setView(v);
			setTable({
				players: x.names.map((n, i) => ({
					name: n,
					online: true,
					bot: x.bots.has(n),
					pref: x.prefs[i] ?? null,
					ready: true
				})),
				host: x.me,
				started: true,
				over: x.s.over ? clone$1(x.s.over) : null,
				options: x.options,
				min: engine_default.min,
				max: engine_default.max,
				bots: true
			});
		}, []);
		const schedule = (0, react.useCallback)(() => {
			const x = g.current;
			if (!x) return;
			clearTimeout(x.timer);
			if (x.s.over) return;
			const cur = x.s.players[x.s.turn].name;
			if (!x.bots.has(cur)) return;
			x.timer = setTimeout(() => {
				const y = g.current;
				if (!y || y !== x || y.s.over) return;
				let a = null;
				try {
					a = engine_default.bot(y.s, cur);
				} catch (e) {
					console.error("bot", e);
				}
				if (a) try {
					engine_default.act(y.s, cur, a);
				} catch (e) {
					console.error("bot act", e);
					try {
						engine_default.act(y.s, cur, y.s.phase === "roll" ? { roll: true } : { pass: true });
					} catch {}
				}
				push();
				schedule();
			}, x.delay);
		}, [push]);
		const start = (0, react.useCallback)(({ seat, rivals, items, goal, delay }) => {
			if (g.current) clearTimeout(g.current.timer);
			const me = t$1("you");
			const botNames = t$1("bots").slice(0, rivals);
			const names = [me, ...botNames];
			const prefs = [seat];
			const options = {
				items,
				goal
			};
			g.current = {
				s: engine_default.create(names, options, prefs),
				me,
				names,
				prefs,
				options,
				bots: new Set(botNames),
				timer: 0,
				delay: delay || engine_default.botDelay
			};
			push();
			schedule();
		}, [push, schedule]);
		const act = (0, react.useCallback)((a) => {
			const x = g.current;
			if (!x) return;
			try {
				engine_default.act(x.s, x.me, a);
			} catch (e) {
				setErr(errText(e.message));
				clearTimeout(errT.current);
				errT.current = setTimeout(() => setErr(""), 3e3);
				return;
			}
			push();
			schedule();
		}, [push, schedule]);
		const quit = (0, react.useCallback)(() => {
			if (g.current) clearTimeout(g.current.timer);
			g.current = null;
			push();
		}, [push]);
		(0, react.useEffect)(() => () => {
			if (g.current) clearTimeout(g.current.timer);
		}, []);
		if (typeof window !== "undefined" && /^(localhost|127\.)/.test(location.hostname)) window.__ccn = {
			state: () => g.current?.s,
			me: () => g.current?.me,
			act,
			G: engine_default,
			auto: (on) => {
				const x = g.current;
				if (!x) return;
				if (on) x.bots.add(x.me);
				else x.bots.delete(x.me);
				schedule();
			},
			speed: (ms) => {
				if (g.current) {
					g.current.delay = ms;
					schedule();
				}
			}
		};
		return {
			view,
			table,
			err,
			me: g.current?.me,
			playing: !!(g.current && !g.current.s.over),
			start,
			act,
			quit
		};
	}
	// ma/ban.js
	init_i18n();
	var MA = /^p[0-3]$/;
	var clone = (o) => JSON.parse(JSON.stringify(o));
	function doiTen(v, ten) {
		if (typeof v === "string") return v.replace(/\bp[0-3]\b/g, (m) => ten[m] || m);
		if (Array.isArray(v)) return v.map((x) => doiTen(x, ten));
		if (v && typeof v === "object") return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, doiTen(x, ten)]));
		return v;
	}
	var nguoc = (a, ten) => {
		const r = { ...a };
		for (const k of ["target", "target2"]) if (typeof r[k] === "string") {
			const i = r[k].lastIndexOf(":");
			r[k] = `${Object.keys(ten).find((x) => ten[x] === r[k].slice(0, i))}${r[k].slice(i)}`;
		}
		return r;
	};
	function thanhVien(room) {
		if (!room) return [];
		const self = room.self || {}, peer = room.peer || {};
		const chu = room.hostUid || (room.role === "host" ? self.uid : peer.uid);
		return (Array.isArray(room.members) && room.members.length ? room.members : [self, peer].filter((x) => x.uid)).filter((m) => m && m.uid).map((m, i) => {
			const them = m.uid === self.uid ? self : m.uid === peer.uid ? peer : {};
			return {
				uid: m.uid,
				ghe: Number.isInteger(m.seat) ? m.seat : i,
				nick: String(m.nick || them.nick || t$1("cc.meo")).replace(/:/g, " ").slice(0, 24),
				avatar: m.avatarDataUrl || them.avatarDataUrl || "",
				chu: m.uid === chu,
				minh: m.uid === (room.selfUid || self.uid)
			};
		});
	}
	function taoBan({ gui, bao, gio = Date.now }) {
		let room = null, tv = [], minh = null, laChu = false, chuUid = "";
		let mau = null;
		let phongCho = {
			it: 1,
			go: 1,
			may: 2
		};
		let coMat = /* @__PURE__ */ new Map();
		let van = null;
		let nhan = null;
		let cho = null;
		let soDi = 0;
		const phien = Math.floor(gio() % 9e4);
		const daNhan = /* @__PURE__ */ new Map();
		let guiCuoi = -1e9, ngheChu = gio(), soVan = 0, thongBao = "";
		const uidCuaGhe = (gh) => tv.find((m) => m.ghe === gh)?.uid || null;
		const gheCuaUid = (u) => tv.find((m) => m.uid === u)?.ghe ?? -1;
		const tim = (u) => tv.find((m) => m.uid === u);
		const coMatKhong = (u) => u === minh?.uid || !!tim(u) && coMat.has(u) && gio() - coMat.get(u).luc < 7e4;
		function goiVan() {
			const s = van.s;
			const v = engine_default.view(s, s.players[s.turn].name);
			v.log = v.log.slice(-1);
			delete v.cheat;
			if (v.over) v.over = {
				winners: v.over.winners,
				ranking: v.over.ranking
			};
			return {
				t: "s",
				g: van.g,
				q: van.q,
				p: van.ghe.map((x) => [
					x.id,
					x.uid ? gheCuaUid(x.uid) : -1,
					x.vang ? 1 : 0
				]),
				v
			};
		}
		const goiCho = () => ({
			t: "l",
			...phongCho,
			m: tv.filter((m) => coMatKhong(m.uid)).map((m) => [m.ghe, mauCua(m.uid)])
		});
		const phat = (uid) => {
			if (!laChu) return;
			if (!uid) guiCuoi = gio();
			gui(van ? goiVan() : goiCho(), uid);
		};
		function mauCua(uid) {
			const lay = /* @__PURE__ */ new Set();
			for (const m of tv) {
				if (!coMatKhong(m.uid)) continue;
				let c = m.uid === minh.uid ? mau : coMat.get(m.uid)?.mau;
				if (!(c >= 0 && c <= 3) || lay.has(c)) c = -1;
				if (m.uid === uid) return c;
				if (c >= 0) lay.add(c);
			}
			return -1;
		}
		function batDau() {
			if (!laChu) return false;
			const nguoi = tv.filter((m) => coMatKhong(m.uid)).slice(0, 4);
			const tong = Math.max(2, nguoi.length, Math.min(4, phongCho.may));
			const ghe = Array.from({ length: tong }, (_, i) => ({
				id: `p${i}`,
				uid: nguoi[i]?.uid || null,
				vang: false
			}));
			const uu = ghe.map((x) => {
				const c = x.uid ? mauCua(x.uid) : -1;
				return c >= 0 ? c : null;
			});
			const s = engine_default.create(ghe.map((x) => x.id), {
				items: !!phongCho.it,
				goal: phongCho.go
			}, uu);
			van = {
				g: ++soVan + gio() % 1e3 * 100,
				s,
				ghe,
				q: 1,
				tu: gio(),
				luot: s.turnNo,
				mayDi: gio(),
				hetGio: false
			};
			daNhan.clear();
			phat();
			bao();
			return true;
		}
		function ghiNhan(laNguoi) {
			van.q++;
			if (van.s.turnNo !== van.luot) {
				van.luot = van.s.turnNo;
				van.hetGio = false;
				van.tu = gio();
			} else if (laNguoi) van.tu = gio();
			van.mayDi = gio();
			phat();
			bao();
		}
		function di(uid, a) {
			if (!van || van.s.over) return "Ván đã xong";
			const x = van.ghe.find((y) => y.uid === uid);
			if (!x) return "Bạn không ở trong ván này";
			x.vang = false;
			try {
				engine_default.act(van.s, x.id, a);
			} catch (e) {
				return e.message;
			}
			ghiNhan(true);
			return "";
		}
		function mayDi() {
			const s = van.s, id = s.players[s.turn].name;
			let a = null;
			try {
				a = engine_default.bot(s, id);
			} catch {}
			try {
				engine_default.act(s, id, a);
			} catch {
				try {
					engine_default.act(s, id, s.phase === "roll" ? { roll: true } : s.phase === "stuck" ? { pass: true } : { move: engine_default.view(s, id).movable[0] });
				} catch {
					return;
				}
			}
			ghiNhan(false);
		}
		function nhip() {
			const n = gio();
			if (!room || !minh) return;
			if (laChu) {
				if (van) {
					for (const x of van.ghe) if (x.uid && !x.vang && !coMatKhong(x.uid)) {
						x.vang = true;
						van.q++;
						bao();
					}
					const s = van.s;
					if (!s.over) {
						const x = van.ghe.find((y) => y.id === s.players[s.turn].name);
						if (!van.hetGio && x.uid && n - van.tu > 45e3) van.hetGio = true;
						if ((!x.uid || x.vang || van.hetGio) && n - van.mayDi >= engine_default.botDelay) mayDi();
					}
				}
				if (n - guiCuoi >= 2500) phat();
			} else {
				if (n - guiCuoi >= 2500) chao();
				if (nhan && n - ngheChu > 7e4) {
					nhan = null;
					cho = null;
					thongBao = "tb.matchu";
					bao();
				}
			}
		}
		const chao = () => {
			guiCuoi = gio();
			gui({
				t: "h",
				c: mau ?? -1,
				g: nhan?.g || 0,
				q: nhan?.q || 0
			}, chuUid);
		};
		function nhanTin(m, tu) {
			if (!m || typeof m !== "object" || !room) return;
			const uid = tu?.fromUid || (tv.length === 2 ? tv.find((x) => !x.minh)?.uid : "");
			if (!uid || uid === minh?.uid || !tim(uid)) return;
			if (laChu) {
				if (m.t === "b") {
					coMat.delete(uid);
					nhip();
					phat();
					bao();
					return;
				}
				if (m.t !== "h" && m.t !== "a") return;
				const cu = coMat.get(uid);
				coMat.set(uid, {
					luc: gio(),
					mau: m.t === "h" ? m.c : cu?.mau ?? -1
				});
				if (m.t === "h") {
					const x = van?.ghe.find((y) => y.uid === uid);
					if (x?.vang) {
						x.vang = false;
						ghiNhan(true);
					} else if (van ? m.g !== van.g || m.q !== van.q : !cu || cu.mau !== m.c) van ? phat(uid) : phat();
					if (!cu || cu.mau !== m.c) bao();
				} else if (van && m.g === van.g && m.a && typeof m.a === "object") {
					const d = daNhan.get(uid);
					if (d && d.k === m.k && m.n <= d.n) return;
					daNhan.set(uid, {
						k: m.k,
						n: m.n
					});
					const a = {};
					if (m.a.roll) a.roll = true;
					else if (m.a.pass) a.pass = true;
					else if (Number.isInteger(m.a.move)) a.move = m.a.move;
					else if (Number.isInteger(m.a.use)) {
						a.use = m.a.use;
						for (const k of ["target", "target2"]) if (/^p[0-3]:[0-3]$/.test(m.a[k] || "")) a[k] = m.a[k];
					} else return;
					if (di(uid, a)) phat(uid);
				}
				return;
			}
			if (uid !== chuUid) return;
			if (m.t === "l") {
				ngheChu = gio();
				nhan = null;
				cho = m;
				thongBao = "";
				bao();
			}
			if (m.t === "s" && m.v && Array.isArray(m.p)) {
				ngheChu = gio();
				thongBao = "";
				if (nhan && nhan.g === m.g && m.q <= nhan.q) return;
				if (!m.v.players?.every((p) => MA.test(p.name) && p.pieces?.length === 4)) return;
				nhan = m;
				bao();
			}
		}
		function doiPhong(r) {
			const cuPhong = room?.roomId, cuChu = chuUid;
			room = r || null;
			tv = thanhVien(room);
			minh = tv.find((m) => m.minh) || null;
			chuUid = tv.find((m) => m.chu)?.uid || "";
			laChu = !!minh && minh.uid === chuUid;
			if (!room || room.roomId !== cuPhong || cuChu !== chuUid) {
				const dangChoi = !!(van || nhan);
				van = null;
				nhan = null;
				cho = null;
				coMat = /* @__PURE__ */ new Map();
				guiCuoi = -1e9;
				ngheChu = gio();
				thongBao = dangChoi ? room ? "tb.churoi" : "tb.roi" : "";
			}
			nhip();
			bao();
		}
		function xem() {
			const goi = laChu ? van && clone(goiVan()) : nhan && clone(nhan);
			const kq = {
				phong: room && {
					ma: room.roomCode || "",
					tv: tv.map((m) => ({
						...m,
						coMat: laChu ? coMatKhong(m.uid) : m.minh || m.chu || !!cho?.m?.some((x) => x[0] === m.ghe) || !!nhan,
						mau: laChu ? mauCua(m.uid) : cho?.m?.find((x) => x[0] === m.ghe)?.[1] ?? (m.minh ? mau ?? -1 : -1)
					}))
				},
				laChu,
				chuDaMo: laChu || !!cho || !!nhan,
				tuyChon: laChu ? phongCho : cho ? {
					it: cho.it,
					go: cho.go,
					may: cho.may
				} : null,
				thongBao,
				view: null,
				table: null,
				me: null,
				mauMinh: mau
			};
			if (!goi) return kq;
			const ten = {}, dung = /* @__PURE__ */ new Set(), may = [...t$1("bots")];
			for (const [id, gh] of goi.p) {
				const uid = gh >= 0 ? uidCuaGhe(gh) : null, m = uid && tim(uid);
				let n = m ? m.minh ? t$1("you") : m.nick : gh >= 0 ? t$1("cc.daroi") : may.shift();
				const goc = n;
				for (let i = 2; dung.has(n); i++) n = `${goc} ${i}`;
				dung.add(n);
				ten[id] = n;
				if (m?.minh) kq.me = n;
			}
			kq.ten = ten;
			const v = doiTen(goi.v, ten);
			v.log = (v.log || []).map(hien);
			for (const p of v.players) {
				const g = goi.p.find((x) => ten[x[0]] === p.name);
				const m = g[1] >= 0 && tim(uidCuaGhe(g[1]));
				if (m?.avatar) p.avatar = m.avatar;
				p.vang = !!g[2];
			}
			if (v.turn !== kq.me) v.movable = [];
			if (v.over) v.over.text = t$1("win.other", { n: v.over.winners[0] });
			kq.view = v;
			kq.g = goi.g;
			kq.table = {
				players: v.players.map((p) => ({
					name: p.name,
					bot: goi.p.find((x) => ten[x[0]] === p.name)[1] < 0
				})),
				started: true,
				over: v.over
			};
			return kq;
		}
		return {
			doiPhong,
			nhanTin,
			nhip,
			xem,
			batDau,
			act(a) {
				const x = xem();
				if (!x.view) return "";
				const b = nguoc(a, x.ten);
				if (laChu) return di(minh.uid, b);
				gui({
					t: "a",
					g: nhan.g,
					k: phien,
					n: ++soDi,
					a: b
				}, chuUid);
				return "";
			},
			chonMau(c) {
				mau = c;
				if (laChu) phat();
				else if (room) chao();
				bao();
			},
			datTuyChon(o) {
				if (!laChu || van) return;
				phongCho = {
					...phongCho,
					...o
				};
				phat();
				bao();
			},
			veCho() {
				if (!laChu) return;
				van = null;
				phat();
				bao();
			},
			roi() {
				if (room && !laChu) gui({ t: "b" }, chuUid);
			},
			_van: () => van
		};
	}
	// ma/choi-chung.jsx
	init_i18n();
	init_Ludo();
	init_hinh();
	init_kho();
	init_sfx();
	var V = () => globalThis.KuroSkill?.visit;
	var MA_LOI = [
		"NOT_IN_ROOM",
		"PLUGIN_RATE_LIMIT",
		"PLUGIN_STRANGER_TEXT_BLOCKED",
		"DEV_PLUGIN_FRIENDS_ONLY",
		"ROOM_CODE_NOT_FOUND",
		"ROOM_CODE_EXPIRED",
		"ROOM_FULL",
		"ROOM_LOCKED",
		"ALREADY_IN_ROOM",
		"CLIENT_UPDATE_REQUIRED",
		"TARGET_BUSY"
	];
	var cauLoi = (e) => {
		const c = String(e?.code || e?.message || e || ""), k = MA_LOI.find((x) => c.includes(x));
		return k ? t$1("loi." + k) : t$1("loi.khac", { c: c && `(${c.slice(0, 40)})` });
	};
	function useBan() {
		const co = !!V();
		const [, ve] = (0, react.useState)(0);
		const [err, setErr] = (0, react.useState)("");
		const [moi, setMoi] = (0, react.useState)(false);
		const henLoi = (0, react.useRef)(0);
		const bao = (s) => {
			setErr(s);
			clearTimeout(henLoi.current);
			if (s) henLoi.current = setTimeout(() => setErr(""), 4e3);
		};
		const loiNgam = (0, react.useRef)(0);
		const ban = (0, react.useMemo)(() => taoBan({
			gui: (m, uid) => {
				if (!co) return;
				Promise.resolve(uid ? V().send(m, { toUid: uid }) : V().send(m)).catch((e) => {
					if (m.t === "a" || Date.now() - loiNgam.current > 3e4) {
						loiNgam.current = Date.now();
						bao(cauLoi(e));
					}
				});
			},
			bao: () => ve((x) => x + 1)
		}), []);
		(0, react.useEffect)(() => {
			if (!co) return;
			const mau = kho.getItem("ccn-seat");
			if (mau !== null) ban.chonMau(+mau);
			const bo = [
				V().on("roomChanged", (r) => {
					ban.doiPhong(r);
					if (!r) setMoi(false);
				}),
				V().on("msg", (m, tu) => ban.nhanTin(m, tu)),
				V().on("invite", () => setMoi(true)),
				V().on("inviteCancel", () => setMoi(false)),
				V().on("inviteReply", (r) => {
					if (r && !r.accept) bao(t$1("cc.chuavao"));
				}),
				V().on("error", (e) => {
					if (Date.now() - loiNgam.current > 6e3) {
						loiNgam.current = Date.now();
						bao(cauLoi(e));
					}
				})
			];
			const dau = globalThis.__ccnPhong;
			if (dau) ban.doiPhong(dau);
			else V().getRoom().then((r) => r && ban.doiPhong(r)).catch(() => {});
			const id = setInterval(ban.nhip, 300);
			const roi = () => ban.roi();
			window.addEventListener("pagehide", roi);
			return () => {
				clearInterval(id);
				bo.forEach((f) => typeof f === "function" && f());
				window.removeEventListener("pagehide", roi);
			};
		}, []);
		const x = ban.xem();
		const nho = (0, react.useRef)({});
		const khoa = x.view ? JSON.stringify([x.view, x.me]) : "";
		if (nho.current.khoa !== khoa) nho.current = {
			khoa,
			view: x.view,
			table: x.table
		};
		const lam = (f) => async (...a) => {
			try {
				const r = await f(...a);
				if (r && r.ok === false) bao(cauLoi(r.reason));
				return r;
			} catch (e) {
				bao(cauLoi(e));
			}
		};
		const vang = x.view?.players.filter((p) => p.vang).map((p) => p.name) || [];
		return {
			...x,
			co,
			err,
			moi,
			view: nho.current.view,
			table: nho.current.table,
			playing: !!(x.view && !x.view.over),
			act: (a) => {
				const e = ban.act(a);
				if (e) bao(errText(e));
			},
			quit: () => {
				if (x.laChu) ban.veCho();
				else {
					ban.roi();
					globalThis.KuroSkill?.window?.close?.();
				}
			},
			batDau: () => {
				unlockSfx();
				startTune();
				ban.batDau();
			},
			chonMau: (c) => {
				kho.setItem("ccn-seat", c);
				ban.chonMau(c);
			},
			datTuyChon: ban.datTuyChon,
			taoPhong: lam(() => V().createLobbyRoom({
				capacity: 4,
				matchOpen: false
			})),
			vaoMa: lam((c) => V().joinRoomCode(c)),
			moiBan: lam(() => V().invite({})),
			nhanMoi: lam(async () => {
				setMoi(false);
				return V().acceptInvite();
			}),
			hud: vang.length ? /* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
				className: "cc-vang",
				children: t$1("cc.dihoi", { n: vang.join(", ") })
			}) : null
		};
	}
	var Chon = ({ gt, ds, dat, khoa }) => /* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
		className: "ccn-seg",
		children: ds.map(([v, n]) => /* @__PURE__ */ (0, react_jsx_runtime.jsx)("button", {
			disabled: khoa,
			className: gt === v ? "on" : "",
			"aria-pressed": gt === v,
			onClick: () => {
				S$1.click();
				dat(v);
			},
			children: n
		}, v))
	});
	function PhongCho({ ban, onVe, onLuat }) {
		const [ma, setMa] = (0, react.useState)("");
		const [dang, setDang] = (0, react.useState)("");
		const [daMoi, setDaMoi] = (0, react.useState)(false);
		(0, react.useEffect)(() => {
			if (ban.phong) setDang("");
		}, [!!ban.phong]);
		(0, react.useEffect)(() => {
			if (!dang) return;
			const id = setTimeout(() => setDang(""), 12e3);
			return () => clearTimeout(id);
		}, [dang]);
		(0, react.useEffect)(() => {
			if (ban.err) setDang("");
		}, [ban.err]);
		const p = ban.phong, o = ban.tuyChon;
		const loi = ban.err || ban.thongBao && t$1(ban.thongBao);
		const vao = () => {
			if (!ma.trim() || dang) return;
			S$1.click();
			setDang("vao");
			ban.vaoMa(ma.trim().toUpperCase());
		};
		if (!p) return /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("section", {
			className: "ccn-panel cc",
			children: [
				/* @__PURE__ */ (0, react_jsx_runtime.jsx)("h2", { children: t$1("cc.nut") }),
				/* @__PURE__ */ (0, react_jsx_runtime.jsx)("p", {
					className: "ccn-hint",
					children: t$1("cc.hint")
				}),
				/* @__PURE__ */ (0, react_jsx_runtime.jsx)("button", {
					className: "ccn-play",
					disabled: !!dang,
					onClick: () => {
						S$1.click();
						setDang("tao");
						ban.taoPhong();
					},
					children: dang === "tao" ? t$1("cc.dangtao") : t$1("cc.tao")
				}),
				/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
					className: "cc-ma",
					children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("input", {
						value: ma,
						onChange: (e) => setMa(e.target.value),
						onKeyDown: (e) => {
							if (e.key === "Enter" && !e.nativeEvent.isComposing) vao();
						},
						placeholder: t$1("cc.mavd"),
						"aria-label": t$1("cc.ma"),
						maxLength: 12,
						spellCheck: false
					}), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("button", {
						disabled: !ma.trim() || !!dang,
						onClick: vao,
						children: dang === "vao" ? t$1("cc.dangvao") : t$1("cc.vao")
					})]
				}),
				/* @__PURE__ */ (0, react_jsx_runtime.jsx)("p", {
					className: "ccn-hint",
					children: t$1("cc.goicua")
				}),
				loi && /* @__PURE__ */ (0, react_jsx_runtime.jsx)("p", {
					className: "cc-loi",
					role: "alert",
					children: loi
				}),
				/* @__PURE__ */ (0, react_jsx_runtime.jsx)("button", {
					className: "ccn-link",
					onClick: onVe,
					children: t$1("cc.lui")
				})
			]
		});
		const minh = p.tv.find((m) => m.minh), sanSang = p.tv.filter((m) => m.coMat).length;
		const tong = Math.max(2, sanSang, o?.may || 2);
		return /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("section", {
			className: "ccn-panel cc",
			children: [
				/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("h2", { children: [
					t$1("cc.phong"),
					" ",
					p.ma && /* @__PURE__ */ (0, react_jsx_runtime.jsx)("small", { children: p.ma })
				] }),
				/* @__PURE__ */ (0, react_jsx_runtime.jsx)("ul", {
					className: "cc-ds",
					children: p.tv.map((m) => /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("li", {
						className: m.coMat ? "" : "mo",
						children: [
							/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
								className: "cc-anh",
								style: { "--c": m.mau >= 0 ? COL[m.mau] : "#5c6bb5" },
								children: m.avatar ? /* @__PURE__ */ (0, react_jsx_runtime.jsx)("img", {
									src: m.avatar,
									alt: ""
								}) : /* @__PURE__ */ (0, react_jsx_runtime.jsx)("img", {
									src: H(`ngua-${SPRITE[m.mau >= 0 ? m.mau : m.ghe % 4]}-dr`),
									alt: ""
								})
							}),
							/* @__PURE__ */ (0, react_jsx_runtime.jsx)("b", { children: m.minh ? t$1("cc.ban", { n: m.nick }) : m.nick }),
							/* @__PURE__ */ (0, react_jsx_runtime.jsx)("i", { children: m.chu ? t$1("cc.chu") : m.coMat ? t$1("cc.ss") : t$1("cc.chuamo") })
						]
					}, m.uid))
				}),
				ban.moi && !ban.laChu && /* @__PURE__ */ (0, react_jsx_runtime.jsx)("button", {
					className: "ccn-play small",
					onClick: () => {
						S$1.click();
						ban.nhanMoi();
					},
					children: t$1("cc.nhan")
				}),
				/* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
					className: "ccn-label",
					children: t$1("cc.mau")
				}),
				/* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
					className: "cc-mau",
					children: [
						0,
						1,
						2,
						3
					].map((c) => {
						const ai = p.tv.find((m) => m.mau === c && !m.minh && m.coMat);
						return /* @__PURE__ */ (0, react_jsx_runtime.jsx)("button", {
							disabled: !!ai,
							title: ai ? t$1("cc.dachon", { n: ai.nick }) : t$1("color." + c),
							"aria-label": t$1("color." + c),
							"aria-pressed": ban.mauMinh === c && minh?.mau === c,
							style: {
								"--c": COL[c],
								"--d": DARK[c]
							},
							onClick: () => {
								S$1.click();
								ban.chonMau(c);
							},
							children: /* @__PURE__ */ (0, react_jsx_runtime.jsx)("img", {
								src: H(`ngua-${SPRITE[c]}-dr`),
								alt: ""
							})
						}, c);
					})
				}),
				o && /* @__PURE__ */ (0, react_jsx_runtime.jsxs)(react_jsx_runtime.Fragment, { children: [
					/* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
						className: "ccn-label",
						children: t$1("home.len")
					}),
					/* @__PURE__ */ (0, react_jsx_runtime.jsx)(Chon, {
						gt: o.go,
						khoa: !ban.laChu,
						dat: (go) => ban.datTuyChon({ go }),
						ds: [[1, t$1("len.quick")], [4, t$1("len.classic")]]
					}),
					/* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
						className: "ccn-label",
						children: t$1("home.items")
					}),
					/* @__PURE__ */ (0, react_jsx_runtime.jsx)(Chon, {
						gt: o.it,
						khoa: !ban.laChu,
						dat: (it) => ban.datTuyChon({ it }),
						ds: [[1, t$1("on")], [0, t$1("off")]]
					}),
					/* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
						className: "ccn-label",
						children: t$1("cc.so")
					}),
					/* @__PURE__ */ (0, react_jsx_runtime.jsx)(Chon, {
						gt: tong,
						khoa: !ban.laChu,
						dat: (may) => ban.datTuyChon({ may }),
						ds: [
							2,
							3,
							4
						].filter((n) => n >= Math.max(2, sanSang)).map((n) => [n, n])
					}),
					/* @__PURE__ */ (0, react_jsx_runtime.jsx)("p", {
						className: "ccn-hint",
						children: tong > sanSang ? t$1("cc.comay", {
							a: sanSang,
							b: tong - sanSang
						}) : t$1("cc.khongmay", { a: sanSang })
					})
				] }),
				ban.laChu ? /* @__PURE__ */ (0, react_jsx_runtime.jsxs)(react_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("button", {
					className: "ccn-play",
					onClick: () => {
						S$1.click();
						ban.batDau();
					},
					children: t$1("cc.batdau")
				}), p.tv.length > sanSang && /* @__PURE__ */ (0, react_jsx_runtime.jsx)("button", {
					className: "ccn-link",
					onClick: () => {
						S$1.click();
						setDaMoi(true);
						ban.moiBan();
					},
					children: daMoi ? t$1("cc.moilai") : t$1("cc.moi")
				})] }) : /* @__PURE__ */ (0, react_jsx_runtime.jsx)("p", {
					className: "cc-cho",
					children: ban.chuDaMo ? t$1("cc.chobd") : t$1("cc.chomo")
				}),
				loi && /* @__PURE__ */ (0, react_jsx_runtime.jsx)("p", {
					className: "cc-loi",
					role: "alert",
					children: loi
				}),
				/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
					className: "cc-duoi",
					children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("button", {
						className: "ccn-link",
						onClick: onVe,
						children: t$1("cc.solo")
					}), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("button", {
						className: "ccn-link",
						onClick: onLuat,
						children: t$1("help")
					})]
				})
			]
		});
	}
	// ma/App.jsx
	init_kho();
	init_Ludo();
	init_hinh();
	init_i18n();
	init_sfx();
	var readNum = (k, d) => {
		try {
			const v = kho.getItem(k);
			return v === null ? d : +v;
		} catch {
			return d;
		}
	};
	var save = (k, v) => {
		try {
			kho.setItem(k, String(v));
		} catch {}
	};
	function App() {
		const may = useLocalGame();
		const ban = useBan();
		const chung = !!ban.view;
		const [manChung, setManChung] = (0, react.useState)(false);
		(0, react.useEffect)(() => {
			if (ban.phong) setManChung(true);
		}, [ban.phong?.ma, !!ban.phong]);
		(0, react.useEffect)(() => {
			if (chung && may.view) may.quit();
		}, [chung]);
		const game = chung ? ban : may;
		const [seat, setSeat] = (0, react.useState)(() => readNum("ccn-seat", 0));
		const [rivals, setRivals] = (0, react.useState)(() => readNum("ccn-rivals", 3));
		const [items, setItems] = (0, react.useState)(() => readNum("ccn-items", 1) === 1);
		const [quick, setQuick] = (0, react.useState)(() => readNum("ccn-quick", 1) === 1);
		const [showRules, setShowRules] = (0, react.useState)(false);
		const [overShown, setOverShown] = (0, react.useState)(false);
		const [ngu, setNgu] = (0, react.useState)(getLang);
		const doiNgu = (l) => {
			S$1.click();
			setLang(l);
			setNgu(l);
		};
		(0, react.useLayoutEffect)(() => {
			document.body.classList.toggle("co-chat", !!ban.phong);
		}, [!!ban.phong]);
		(0, react.useEffect)(() => {
			document.documentElement.lang = langHtml();
			document.title = t$1("title");
		}, [ngu]);
		const homeRef = (0, react.useRef)(null);
		const atHome = !game.view;
		(0, react.useEffect)(() => {
			if (!atHome) return;
			const fitHome = () => {
				const el = homeRef.current;
				if (!el) return;
				el.style.zoom = 1;
				const z = Math.min(1, (window.innerHeight - (ban.phong ? 60 : 28)) / el.offsetHeight, (window.innerWidth - 24) / el.offsetWidth);
				el.style.zoom = z;
			};
			fitHome();
			const id = setTimeout(fitHome, 400);
			const cao = new MutationObserver(() => requestAnimationFrame(fitHome));
			if (homeRef.current) cao.observe(homeRef.current, {
				childList: true,
				subtree: true
			});
			window.addEventListener("resize", fitHome);
			return () => {
				cao.disconnect();
				clearTimeout(id);
				window.removeEventListener("resize", fitHome);
			};
		}, [
			atHome,
			items,
			quick,
			manChung,
			ngu,
			!!ban.phong
		]);
		const over = game.view?.over;
		(0, react.useEffect)(() => {
			if (!over) {
				setOverShown(false);
				return;
			}
			const id = setTimeout(() => setOverShown(true), 3500);
			return () => clearTimeout(id);
		}, [!!over]);
		(0, react.useEffect)(() => {
			if (over && over.winners?.[0] === game.me) globalThis.KuroSkill?.pet?.react("cheer", { durationMs: 4e3 })?.catch?.(() => {});
		}, [!!over]);
		const play = () => {
			unlockSfx();
			S$1.click();
			save("ccn-seat", seat);
			save("ccn-rivals", rivals);
			save("ccn-items", items ? 1 : 0);
			save("ccn-quick", quick ? 1 : 0);
			startTune();
			may.start({
				seat,
				rivals,
				items,
				goal: quick ? 1 : 4
			});
		};
		const again = () => {
			S$1.click();
			chung ? ban.batDau() : play();
		};
		const rules = showRules && /* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
			className: "qr-back",
			onClick: () => setShowRules(false),
			children: /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("section", {
				className: "card tb-rules imm-rules",
				onClick: (e) => e.stopPropagation(),
				children: [
					/* @__PURE__ */ (0, react_jsx_runtime.jsx)("button", {
						className: "imm-x",
						onClick: () => setShowRules(false),
						"aria-label": t$1("close"),
						children: "×"
					}),
					/* @__PURE__ */ (0, react_jsx_runtime.jsx)(Rules, {}),
					/* @__PURE__ */ (0, react_jsx_runtime.jsx)("button", {
						onClick: () => setShowRules(false),
						children: t$1("gotit")
					})
				]
			})
		});
		if (!game.view) return /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
			className: "ccn-home",
			onPointerDown: unlockSfx,
			children: [
				/* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", { className: "l3-sky" }),
				/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
					className: "ccn-home-in",
					ref: homeRef,
					children: [
						/* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
							className: "ccn-ngu",
							role: "group",
							"aria-label": t$1("set.lang"),
							children: NGON_NGU.map(([l, ten, ngan]) => /* @__PURE__ */ (0, react_jsx_runtime.jsx)("button", {
								title: ten,
								"aria-label": ten,
								"aria-pressed": ngu === l,
								onClick: () => doiNgu(l),
								children: ngan
							}, l))
						}),
						/* @__PURE__ */ (0, react_jsx_runtime.jsx)("h1", {
							className: "ccn-logo",
							children: /* @__PURE__ */ (0, react_jsx_runtime.jsx)(Logo, {})
						}),
						manChung ? /* @__PURE__ */ (0, react_jsx_runtime.jsx)(PhongCho, {
							ban,
							onVe: () => setManChung(false),
							onLuat: () => setShowRules(true)
						}) : /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("section", {
							className: "ccn-panel",
							children: [
								/* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
									className: "ccn-label",
									children: t$1("home.color")
								}),
								/* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
									className: "l3-pick-row",
									children: [
										0,
										1,
										2,
										3
									].map((c) => /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("button", {
										className: `l3-pick-c ${seat === c ? "me" : ""}`,
										style: {
											"--c": COL[c],
											"--d": DARK[c]
										},
										onClick: () => {
											setSeat(c);
											S$1.click();
										},
										"aria-pressed": seat === c,
										children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("img", {
											src: H(`ngua-${SPRITE[c]}-dr`),
											alt: ""
										}), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("b", { children: t$1("color." + c) })]
									}, c))
								}),
								/* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
									className: "ccn-label",
									children: t$1("home.rivals")
								}),
								/* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
									className: "ccn-seg",
									children: [
										1,
										2,
										3
									].map((n) => /* @__PURE__ */ (0, react_jsx_runtime.jsx)("button", {
										className: rivals === n ? "on" : "",
										onClick: () => {
											setRivals(n);
											S$1.click();
										},
										"aria-pressed": rivals === n,
										children: n
									}, n))
								}),
								/* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
									className: "ccn-label",
									children: t$1("home.len")
								}),
								/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
									className: "ccn-seg",
									children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("button", {
										className: quick ? "on" : "",
										onClick: () => {
											setQuick(true);
											S$1.click();
										},
										"aria-pressed": quick,
										children: t$1("len.quick")
									}), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("button", {
										className: !quick ? "on" : "",
										onClick: () => {
											setQuick(false);
											S$1.click();
										},
										"aria-pressed": !quick,
										children: t$1("len.classic")
									})]
								}),
								/* @__PURE__ */ (0, react_jsx_runtime.jsx)("p", {
									className: "ccn-hint",
									children: quick ? t$1("home.len.quick") : t$1("home.len.classic")
								}),
								/* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
									className: "ccn-label",
									children: t$1("home.items")
								}),
								/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
									className: "ccn-seg",
									children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("button", {
										className: items ? "on" : "",
										onClick: () => {
											setItems(true);
											S$1.click();
										},
										"aria-pressed": items,
										children: t$1("on")
									}), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("button", {
										className: !items ? "on" : "",
										onClick: () => {
											setItems(false);
											S$1.click();
										},
										"aria-pressed": !items,
										children: t$1("off")
									})]
								}),
								/* @__PURE__ */ (0, react_jsx_runtime.jsx)("p", {
									className: "ccn-hint",
									children: items ? t$1("home.items.on") : t$1("home.items.off")
								}),
								/* @__PURE__ */ (0, react_jsx_runtime.jsx)("button", {
									className: "ccn-play",
									onClick: play,
									children: t$1("cc.solo")
								}),
								ban.co && /* @__PURE__ */ (0, react_jsx_runtime.jsx)("button", {
									className: "ccn-chung",
									onClick: () => {
										unlockSfx();
										S$1.click();
										setManChung(true);
									},
									children: t$1("cc.nut")
								}),
								/* @__PURE__ */ (0, react_jsx_runtime.jsx)("button", {
									className: "ccn-link",
									onClick: () => setShowRules(true),
									children: t$1("help")
								})
							]
						})
					]
				}),
				rules
			]
		});
		const ranking = over?.ranking || [];
		return /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
			className: "mini-page imm imm-ludo",
			children: [
				/* @__PURE__ */ (0, react_jsx_runtime.jsx)(Immersive, {
					view: game.view,
					table: game.table,
					me: game.me,
					act: game.act,
					playing: game.playing,
					onExit: game.quit,
					openRules: () => setShowRules(true),
					hud: chung ? ban.hud : null,
					onLang: doiNgu
				}),
				game.err && /* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
					className: "imm-toast",
					children: game.err
				}),
				over && overShown && /* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
					className: "imm-overlay",
					children: /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("section", {
						className: "card ccn-over",
						children: [
							/* @__PURE__ */ (0, react_jsx_runtime.jsx)("h2", { children: over.winners?.[0] === game.me ? t$1("win.you") : t$1("win.other", { n: over.winners?.[0] }) }),
							/* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
								className: "ccn-label",
								children: t$1("rank")
							}),
							/* @__PURE__ */ (0, react_jsx_runtime.jsx)("ol", {
								className: "ccn-rank",
								children: ranking.map((n) => {
									const p = game.view.players.find((x) => x.name === n);
									return /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("li", { children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("img", {
										src: H(`ngua-${SPRITE[p?.seat ?? 0]}-dr`),
										alt: ""
									}), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("b", { children: n })] }, n);
								})
							}),
							/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
								className: "row",
								children: [!chung || ban.laChu ? /* @__PURE__ */ (0, react_jsx_runtime.jsx)("button", {
									className: "ccn-play small",
									onClick: again,
									children: t$1("again")
								}) : /* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
									className: "ccn-hint",
									children: t$1("cc.chovan")
								}), (!chung || ban.laChu) && /* @__PURE__ */ (0, react_jsx_runtime.jsx)("button", {
									onClick: game.quit,
									children: chung ? t$1("cc.vecho") : t$1("tohome")
								})]
							})
						]
					})
				}),
				rules
			]
		});
	}
	// ma/main.jsx
	(0, react_dom_client.createRoot)(document.getElementById("root")).render(/* @__PURE__ */ (0, react_jsx_runtime.jsx)(App, {}));
})(CCN.Client, CCN.React, CCN.ReactDOM, CCN.JSX, CCN.THREE, CCN.THREE_THEM, CCN.THREE_THEM, CCN.THREE_THEM);

})()
