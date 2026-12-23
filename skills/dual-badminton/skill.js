/* 双猫羽毛球 · Copyright (c) 2026 野草 · MIT. */
(function () {
  'use strict';
  const E = window.Badminton, $ = id => document.getElementById(id);
  const canvas = $('court'), ctx = canvas.getContext('2d');
  const sdk = window.KuroSkill || null, outbox = new E.Outbox();
  const reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const STORAGE_KEY = 'badminton_v1', MAX_STORE = 4096;
  let room = null, selfMeta = {}, live = false, userSolo = false, initialized = false, stopped = false;
  let state = E.create(), side = 0, target = 180, targetY = 210, session = 0, cmdSeq = 0, netSeq = 0, peerSeq = 0;
  let pending = [], lastPeer = 0, snapshotAt = 0, manualPause = false, focusPause = document.hidden;
  let stale = false, accumulator = 0, lastFrame = 0, lastUi = 0, lastEffect = -1;
  let lastReaction = -Infinity, lastSound = -Infinity, lastSocial = -Infinity, lastInvite = -Infinity;
  let awaitingInvite = false, inviteBusy = false, inviteShown = false, accepted = false, seenResult = '';
  let saved = { v:1, sound:false, practice:0, wins:0, losses:0, best:0 }, writeBusy = false, writeAgain = false;
  const sprites = [ {avatar:null,paw:null}, {avatar:null,paw:null} ], trails = [], unsub = [];
  const names = ['我的小猫','橘子陪练'];
  let lastInput = -Infinity, selectedEffect = 0;
  let rescuePending=0, peerRescueSeq=0, rescuePreview=null;
  const previousPaws=[null,null];
  const armCache = new WeakMap(), fallbackArms = [];
  const causes = ['', '触网', '出界', '落地', '同侧连击'];
  const impacts=[], energyTrails=[[],[]], skillSeen=[0,0];
  let effectRally=0, effectPoint=0, audio=null, master=null;
  const voices=new Set();
  let pendingLightning=0,pendingCheer=0,cheerBuffer=null;
  function unlockAudio(){
    // Native panels always use host sounds: never bypass the host's global mute.
    if(sdk || !saved.sound || document.hidden || stopped)return;
    try{
      if(!audio){const Audio=window.AudioContext || window.webkitAudioContext;if(!Audio)return;audio=new Audio();master=audio.createGain();master.gain.value=.16;master.connect(audio.destination);}
      // Prepare the local cheer on user opt-in, so the scoring frame only starts playback.
      if(!cheerBuffer)cheerBuffer=makeCheerBuffer();
      if(audio.state==='suspended')void audio.resume().catch(()=>{});
    }catch{}
  }
  function muteAudio(){
    pendingLightning=0;pendingCheer=0;
    if(master)master.gain.setValueAtTime(0,audio.currentTime);
    // Do not let an old cheer/shot reappear if sound is toggled back on immediately.
    for(const voice of voices){try{voice.stop();}catch{}}
  }
  function makeCheerBuffer(){
    // Original local synthesis: three voiced "wa/woo" formants plus a small applause burst.
    // No recorded speech, speech service, external sample or identifiable person's voice.
    const duration=.94,buffer=audio.createBuffer(1,Math.ceil(audio.sampleRate*duration),audio.sampleRate),data=buffer.getChannelData(0);
    const phases=[0,0,0],claps=[.025,.15,.29,.44,.59];let seed=16391,peak=0;
    for(let n=0;n<data.length;n++){
      const t=n/audio.sampleRate;let sample=0;
      for(let voice=0;voice<3;voice++){
        const u=t-voice*.032;if(u<0 || u>.86)continue;
        const env=Math.min(1,u/.025)*Math.pow(Math.max(0,1-u/.86),.65);
        const f0=164+voice*29+58*Math.sin(Math.min(1,u/.52)*Math.PI/2)+3*Math.sin(u*33+voice);
        phases[voice]+=Math.PI*2*f0/audio.sampleRate;
        const first=720-300*Math.min(1,u/.7),second=1220-220*Math.min(1,u/.7);
        for(let harmonic=1;harmonic<=12;harmonic++){
          const hz=f0*harmonic,weight=(.12+.8*Math.exp(-Math.pow((hz-first)/230,2))+.45*Math.exp(-Math.pow((hz-second)/300,2)))/harmonic;
          sample+=Math.sin(phases[voice]*harmonic)*weight*env*.38;
        }
      }
      seed=(Math.imul(seed,1664525)+1013904223)>>>0;
      let clap=0;for(const at of claps){const age=t-at;if(age>=0 && age<.075)clap+=Math.exp(-age*65);}
      sample+=(seed/2147483648-1)*clap*.14;
      // Soft tail ends before the one-second confetti animation ends.
      sample*=Math.min(1,Math.max(0,(duration-t)/.12));data[n]=sample;peak=Math.max(peak,Math.abs(sample));
    }
    const scale=peak>0?.9/peak:1;for(let n=0;n<data.length;n++)data[n]*=scale;
    return buffer;
  }
  function playCheerAudio(){
    if(!cheerBuffer)cheerBuffer=makeCheerBuffer();
    const source=audio.createBufferSource(),gain=audio.createGain();source.buffer=cheerBuffer;gain.gain.value=.9;
    source.connect(gain);gain.connect(master);voices.add(source);
    source.onended=()=>{voices.delete(source);source.disconnect();gain.disconnect();};
    source.start(audio.currentTime);source.stop(audio.currentTime+.94);
  }
  function playLightningAudio(){
    // One bounded voice group: swept wind, sharp electric crackle and a low impact.
    // This runs only in the standalone preview; native audio stays host-controlled.
    const now=audio.currentTime,duration=.46,nodes=[],sources=[];
    const buffer=audio.createBuffer(1,Math.ceil(audio.sampleRate*duration),audio.sampleRate),data=buffer.getChannelData(0);
    let seed=19760423;
    for(let n=0;n<data.length;n++){seed=(Math.imul(seed,1664525)+1013904223)>>>0;data[n]=seed/2147483648-1;}
    const noise=audio.createBufferSource();noise.buffer=buffer;sources.push(noise);
    const wind=audio.createBiquadFilter(),windGain=audio.createGain();wind.type='bandpass';wind.Q.value=.75;
    wind.frequency.setValueAtTime(420,now);wind.frequency.exponentialRampToValueAtTime(5200,now+.08);wind.frequency.exponentialRampToValueAtTime(180,now+.40);
    windGain.gain.setValueAtTime(.001,now);windGain.gain.linearRampToValueAtTime(1.3,now+.025);windGain.gain.exponentialRampToValueAtTime(.001,now+.42);
    noise.connect(wind);wind.connect(windGain);windGain.connect(master);nodes.push(wind,windGain);
    const crackle=audio.createBiquadFilter(),crackleGain=audio.createGain();crackle.type='highpass';crackle.frequency.value=3200;
    crackleGain.gain.setValueAtTime(.001,now);crackleGain.gain.linearRampToValueAtTime(.72,now+.006);crackleGain.gain.exponentialRampToValueAtTime(.001,now+.06);
    crackleGain.gain.linearRampToValueAtTime(.28,now+.075);crackleGain.gain.exponentialRampToValueAtTime(.001,now+.13);
    noise.connect(crackle);crackle.connect(crackleGain);crackleGain.connect(master);nodes.push(crackle,crackleGain);
    const zap=audio.createOscillator(),zapGain=audio.createGain();zap.type='sawtooth';zap.frequency.setValueAtTime(1700,now);
    zap.frequency.exponentialRampToValueAtTime(90,now+.16);zap.frequency.exponentialRampToValueAtTime(45,now+.34);
    zapGain.gain.setValueAtTime(.001,now);zapGain.gain.linearRampToValueAtTime(.22,now+.004);zapGain.gain.exponentialRampToValueAtTime(.001,now+.34);
    zap.connect(zapGain);zapGain.connect(master);sources.push(zap);nodes.push(zapGain);
    const thump=audio.createOscillator(),thumpGain=audio.createGain();thump.type='sine';thump.frequency.setValueAtTime(140,now);thump.frequency.exponentialRampToValueAtTime(42,now+.22);
    thumpGain.gain.setValueAtTime(.001,now);thumpGain.gain.linearRampToValueAtTime(.8,now+.009);thumpGain.gain.exponentialRampToValueAtTime(.001,now+.26);
    thump.connect(thumpGain);thumpGain.connect(master);sources.push(thump);nodes.push(thumpGain);
    const voice={stop(){for(const source of sources){try{source.stop();}catch{}}}};voices.add(voice);
    let remaining=sources.length;
    for(const source of sources){source.onended=()=>{source.disconnect();if(--remaining===0){nodes.forEach(node=>node.disconnect());voices.delete(voice);}};source.start(now);source.stop(now+duration);}
  }
  function playSound(kind,ts){
    if(!saved.sound || currentPause() || state.pause.some(Boolean) || stale || stopped)return;
    if(sdk){
      if(ts-lastSound<800){
        if(kind===3){pendingCheer=ts+1000;pendingLightning=0;}
        else if(kind===2 && !pendingCheer)pendingLightning=ts+900;
        return;
      }
      if(pendingCheer && kind!==3 || pendingLightning && kind!==2 && kind!==3)return;
      if(kind===3){pendingCheer=0;pendingLightning=0;}
      if(kind===2)pendingLightning=0;
      lastSound=ts;
      const preset=['click','land','alert','chime'][kind];
      void safeCall(()=>sdk.pet.playSfx(preset));return;
    }
    if(!audio || audio.state!=='running')return;
    if(voices.size>=4){
      if(kind!==3)return;
      const oldest=voices.values().next().value;voices.delete(oldest);try{oldest.stop();}catch{}
    }
    master.gain.setValueAtTime(.16,audio.currentTime);
    if(kind===2){playLightningAudio();return;}
    if(kind===3){playCheerAudio();return;}
    const specs=[[740,300,.09,'sine'],[210,55,.18,'triangle'],[330,1400,.27,'sine'],[660,990,.30,'sine']];
    const [from,to,duration,wave]=specs[kind],now=audio.currentTime;
    const oscillator=audio.createOscillator(),gain=audio.createGain();
    oscillator.type=wave;oscillator.frequency.setValueAtTime(from,now);oscillator.frequency.exponentialRampToValueAtTime(to,now+duration);
    gain.gain.setValueAtTime(.001,now);gain.gain.linearRampToValueAtTime(kind===1?.9:.55,now+.008);gain.gain.exponentialRampToValueAtTime(.001,now+duration);
    oscillator.connect(gain);gain.connect(master);voices.add(oscillator);
    oscillator.onended=()=>{voices.delete(oscillator);oscillator.disconnect();gain.disconnect();};
    oscillator.start(now);oscillator.stop(now+duration+.02);
  }
  function sid() { const a = new Uint32Array(1); crypto.getRandomValues(a); return a[0] || 1; }
  function message(text) { $('live-status').textContent = text; }
  async function safeCall(fn, fallbackText) {
    try { const result = await fn(); if (result && result.ok === false && !result.throttled) message(fallbackText || '宿主暂未完成操作'); return result; }
    catch (err) {
      const code = String(err && err.message || '');
      message(code.includes('NOT_IN_ROOM') ? '请先进入 KuroCat 串门房间' : (fallbackText || '宿主暂不可用，本地练球不受影响'));
      return null;
    }
  }
  function loadSprite(url) {
    if (typeof url !== 'string' || url.length > 3000000 || !/^data:image\/(png|webp);base64,[A-Za-z0-9+/=]+$/.test(url)) return null;
    const img = new Image(); img.src = url; return img;
  }
  function imageForCard(id, url) {
    const el = $(id), img = loadSprite(url);
    el.hidden = true; el.removeAttribute('src');
    if (img) { el.onerror = () => { el.hidden = true; }; el.onload = () => { el.hidden = false; }; el.src = url; }
    return img;
  }
  function refreshCats() {
    const self = room && room.self || {};
    // pet-changed supplies current local appearance; an older room self must not override it.
    const mine = { avatarDataUrl:selfMeta.avatarDataUrl || self.avatarDataUrl, pawDataUrl:selfMeta.pawDataUrl || self.pawDataUrl };
    const profiles = live ? (side === 0 ? [mine,room.peer || {}] : [room.peer || {},mine]) : [mine,{}];
    names[side] = String(self.nick || selfMeta.name || '我的小猫').slice(0,40);
    if (!live) { names[0] = String(selfMeta.name || self.nick || '我的小猫').slice(0,40); names[1] = '橘子陪练'; }
    else names[1-side] = String(room.peer && room.peer.nick || '来访搭子').slice(0,40);
    ['left','right'].forEach((label,i) => {
      if(sprites[i].avatarUrl!==profiles[i].avatarDataUrl){sprites[i].avatarUrl=profiles[i].avatarDataUrl;sprites[i].avatar=imageForCard('avatar-'+label,profiles[i].avatarDataUrl);}
      if(sprites[i].pawUrl!==profiles[i].pawDataUrl){sprites[i].pawUrl=profiles[i].pawDataUrl;sprites[i].paw=loadSprite(profiles[i].pawDataUrl);}
      $('name-' + label).textContent = names[i];
      $('tag-' + label).textContent = i === side ? '你 · ' + (i ? '右' : '左') + '半场' : (live ? '搭子 · ' : 'AI · ') + (i ? '右' : '左') + '半场';
    });
  }
  function resetRoundState() {
    pending = []; cmdSeq = 0; netSeq = 0; peerSeq = 0; session = 0; outbox.reset();
    accumulator = 0; stale = false; manualPause = false; lastEffect = -1; trails.length = 0;
    impacts.length=0;energyTrails.forEach(t=>t.length=0);skillSeen.fill(0);effectRally=0;effectPoint=0;
    rescuePending=0;peerRescueSeq=0;rescuePreview=null;previousPaws.fill(null);courtCelebration=null;muteAudio();
    lastPeer = performance.now(); snapshotAt = lastPeer; seenResult = ''; accepted = false;
  }
  function enterSolo(explicit = false) {
    live = false; side = 0; target = 180; targetY = 210; resetRoundState(); state = E.create(); userSolo = explicit;
    state.ready[1] = true; awaitingInvite = false; inviteShown = false; $('invitation').hidden = true;
    refreshCats(); syncUi();
  }
  function enterCoop() {
    if (!room || stopped) return;
    if (live) return;
    live = true; userSolo = false; side = room.role === 'guest' ? 1 : 0;
    target = side ? 660 : 180; targetY = 210; resetRoundState(); session = side === 0 ? sid() : 0;
    state = E.create(session || 1); focusPause = document.hidden;
    if (focusPause) issue(3,1);
    awaitingInvite = false; inviteShown = false; $('invitation').hidden = true;
    refreshCats(); syncUi();
  }
  function issue(type, value = 0) {
    if (stopped || !initialized || (live && stale && type !== 3)) return;
    if (pending.length >= 8) {
      if (type === 3) pending = pending.filter(c => c[1] !== 1 && c[1] !== 2 && c[1] !== 3);
      else { message('动作正在同步，稍等一拍'); return; }
    }
    const command = [++cmdSeq,type,value];
    const rescuing=type===1 && value===2 && state.phase===E.PH.play;
    if (!live || side === 0) {
      E.command(state,side,command);
      if(rescuing){target=state.p[side].target;targetY=state.p[side].targetY;}
    }
    if (live && side === 1) {
      if(rescuing){rescuePending=cmdSeq;rescuePreview=E.rescueTarget(state,side);}
      pending.push(command);
    }
  }
  function currentPause() { return manualPause || focusPause; }
  function pauseUpdate() { if(currentPause())muteAudio();issue(3,currentPause() ? 1 : 0); syncUi(); }
  function handleRoom(next) {
    const changed = room && next && (room.roomId !== next.roomId || room.role !== next.role || room.peer && next.peer && room.peer.uid !== next.peer.uid);
    room = next || null;
    if (!room) { if (live) { enterSolo(); message('串门已断开，比分未计入战绩。可继续本地练球'); } }
    else {
      if (changed && live) enterSolo();
      if ((room.autoJoined || room.loopback) && !userSolo) enterCoop();
    }
    refreshCats(); syncUi();
  }
  function receive(payload) {
    if (!room || userSolo || !E.validPacket(payload)) return;
    if (!live) {
      if (!(room.autoJoined || room.loopback || awaitingInvite || accepted)) return;
      enterCoop();
    }
    if (payload.n <= peerSeq) return;
    if (side === 0) {
      if (payload.s !== null || payload.x < 486 || payload.id !== session) return;
      peerSeq = payload.n; lastPeer = performance.now(); stale = false;
      // Retries still carry the old mouse target until the visitor receives ACK.
      // Do not let those packets pull a teleported paw back to its previous position.
      const retryingRescue=peerRescueSeq && payload.c.some(c=>c[0]===peerRescueSeq);
      if(!retryingRescue){E.setTarget(state,1,payload.x,payload.y);peerRescueSeq=0;}
      for (const c of payload.c) {
        const before=state.p[1].skill;
        E.command(state,1,c);
        if(c[1]===1 && c[2]===2 && state.p[1].skill>before)peerRescueSeq=c[0];
      }
    } else {
      if (!payload.s || payload.x > 354 || payload.id === 0 || (session !== 0 && payload.id !== session)) return;
      const next = E.restore(payload.id,payload.s); if (!next) return;
      session = payload.id; peerSeq = payload.n; state = next;
      pending = pending.filter(c => c[0] > state.ack[1]);
      if(rescuePending && state.ack[1]>=rescuePending){
        target=state.p[1].target;targetY=state.p[1].targetY;rescuePending=0;rescuePreview=null;
      }
      lastPeer = performance.now(); snapshotAt = lastPeer; stale = false;
    }
  }
  async function syncNet(ts) {
    if (!live || !sdk || !room || stopped) return;
    const payload = E.packet(session, netSeq + 1, target, side ? pending : [], side === 0 ? state : null,targetY);
    try {
      const sent = await outbox.send(ts,payload,p => { netSeq++; return sdk.visit.send(p); });
      if (sent) $('net-status').textContent = (room.loopback ? 'LOCAL LOOPBACK' : 'HOST RELAY') + ' · 12.5 Hz';
    } catch (err) {
      message(String(err && err.message || '').includes('PLUGIN_RATE_LIMIT') ? '宿主限流，正在等待下一次同步' : '同步暂不可用，已保护当前比分');
    }
  }
  function saveLocal() {
    if (!sdk || stopped) return;
    if (writeBusy) { writeAgain = true; return; }
    const copy = {...saved};
    if (new TextEncoder().encode(JSON.stringify({[STORAGE_KEY]:copy})).length > MAX_STORE) return;
    writeBusy = true;
    safeCall(() => sdk.storage.set(STORAGE_KEY,copy),'设置未能保存，本局仍可继续').finally(() => {
      writeBusy = false; if (writeAgain) { writeAgain = false; saveLocal(); }
    });
  }
  async function loadLocal() {
    if (!sdk) return;
    const v = await safeCall(() => sdk.storage.get(STORAGE_KEY),'本地记录不可用，使用默认设置');
    if (v && v.v === 1) {
      saved.sound = v.sound === true;
      for (const key of ['practice','wins','losses','best']) saved[key] = Number.isInteger(v[key]) ? E.clamp(v[key],0,999999) : 0;
    }
  }
  function resultAndEffects(ts) {
    if (state.phase === E.PH.end) {
      const key = state.session + ':' + state.match;
      if (key !== seenResult) {
        seenResult = key;
        if (live) { const key = state.winner === side ? 'wins' : 'losses'; saved[key] = Math.min(999999,saved[key]+1); }
        else saved.practice = Math.min(999999,saved.practice+1);
        saved.best = Math.max(saved.best,state.best); saveLocal();
        if (sdk && state.winner === side && ts-lastReaction >= 1200) {
          lastReaction = ts; void safeCall(() => sdk.pet.react('cheer'),'猫咪正在休息，战绩照常记录');
        }
      }
    }
    for(let i=0;i<2;i++){
      const p=state.p[i];
      if(p.skill>skillSeen[i]+.2 && !stale && !currentPause()){
        const origin=previousPaws[i];
        if(origin && !reduced){energyTrails[i].push([origin.x,origin.y,ts-50],[p.x,p.y,ts]);impacts.push({x:origin.x,y:origin.y,kind:2,at:ts});}
        impacts.push({x:p.x,y:p.y,kind:2,at:ts});playSound(2,ts);
      }
      skillSeen[i]=p.skill;previousPaws[i]={x:p.x,y:p.y};
    }
    if(state.event!==lastEffect){
      if(lastEffect>=0 && !currentPause() && !stale){
        if(state.point>effectPoint){
          if(state.winner===0 || state.winner===1)courtCelebration={side:state.winner,at:ts,seed:state.point};
          playSound(3,ts);
        }
        else if(state.rally>effectRally){
          const p=state.p[state.b.last],r=E.racket(state,state.b.last);
          impacts.push({x:r.x,y:r.y,kind:p.kind,at:ts});playSound(p.kind===1?1:0,ts);
        }
      }
      lastEffect=state.event;effectRally=state.rally;effectPoint=state.point;
    }
    while(impacts.length>12)impacts.shift();
  }
  function syncUi() {
    $('mode').textContent = live ? (room && room.loopback ? '本机双猫回环' : '双猫联机') : '本地 AI 陪练';
    $('mode').classList.toggle('live',live); $('court-label').textContent = 'SUNNY CAT CLUB / ' + (live ? '双猫共玩' : '本地练球');
    $('score-left').textContent = state.score[0]; $('score-right').textContent = state.score[1];
    $('rally').textContent = '回合 ' + state.rally + ' 拍';
    $('invite').disabled = !initialized || !sdk || !room || live || inviteBusy;
    $('invite').textContent = awaitingInvite ? '取消邀请' : '邀请搭子'; $('solo').hidden = !live;
    $('invitation').hidden = !inviteShown; $('start').disabled = !initialized || (live && side === 1 && session === 0);
    $('sound').textContent = saved.sound ? '声音开' : '声音关'; $('sound').setAttribute('aria-pressed',String(saved.sound));
    $('stats').textContent = '练球 '+saved.practice+' 场 · 联机 '+saved.wins+' 胜 / '+saved.losses+' 负';
    const active = initialized && (state.phase === E.PH.serve || state.phase === E.PH.play) && !state.pause.some(Boolean) && !stale;
    $('hit').disabled = !active;
    const player=state.p[side], awaiting=player.swing>0;
    $('rescue-state').textContent=rescuePending ? '同步中' : player.skill>0 ? Math.ceil(player.skill)+' 秒' : '就绪';
    $('hit').textContent=state.phase===E.PH.serve ? '发球' : '接球';
    $('action-tip').textContent=awaiting ? (player.kind===1 ? '重击挥拍！窗口更短，瞄准再出手' : player.kind===2 ? '闪电闪现！已到预测落点，短时救球中' : '轻击挥拍！球拍靠近来球才能接住') : player.cool>0 ? '挥空也有后摇，先跑位，别连点' : '移动鼠标自由跑位 → 靠近来球再点击 · 左键轻击 / 右键重击 / 空格爆发';
    $('pause').disabled = !initialized || state.phase === E.PH.wait || state.phase === E.PH.end;
    $('pause').textContent = manualPause ? '继续' : '暂停';
    for (const id of ['hi','cute','coffee']) $(id).disabled = !room || !sdk;
    const friend = room && room.friendState || 'none';
    $('friend').textContent = friend === 'friends' ? '已是好友' : friend === 'received' ? '同意好友' : friend === 'sent' ? '申请已发送' : '加为好友';
    $('friend').disabled = !room || !sdk || friend === 'friends' || friend === 'sent';
    $('friend-decline').hidden = friend !== 'received';
    const paused = state.pause.some(Boolean) || currentPause();
    $('overlay').hidden = state.phase === E.PH.serve || state.phase === E.PH.play || state.phase === E.PH.point;
    if (stale || paused) {
      $('overlay').hidden = false; $('start').hidden = true;
      $('headline').textContent = stale ? '搭子信号暂时走神了' : '休息一下，也是一种配合';
      $('hint').textContent = stale ? '已冻结比分。恢复同步后继续；持续失联会转为本地陪练。' : '双方都解除暂停后继续。点击「继续」或回到窗口即可。';
    } else {
      $('start').hidden = false;
      if (state.phase === E.PH.end) {
        $('headline').textContent = state.winner === side ? '这一局，你和小猫都很棒' : '胜负是一阵风，搭子一直在';
        $('hint').textContent = '最终比分 '+state.score.join(' : ')+'，最长回合 '+state.best+' 拍。'+(live ? '双方点击准备，再来一局。' : '再练一局，把快乐接回来。');
        $('start').textContent = state.ready[side] ? '已准备，等搭子' : '再来一局'; $('start').disabled = state.ready[side];
      } else if (state.phase === E.PH.wait) {
        $('headline').textContent = live ? '两只猫，一个快乐球场' : '今天，也要接住一点快乐';
        $('hint').textContent = (live ? '你在'+(side ? '右' : '左')+'半场。双方准备开局。' : '')+'先移动鼠标跑位，再点左键轻击或右键重击。空格立即闪现到预测落点，10 秒冷却。';
        $('start').textContent = state.ready[side] ? '已准备，等搭子' : live ? '我准备好了' : '开始练球';
        $('start').disabled = !initialized || state.ready[side] || (live && side === 1 && session === 0);
      }
    }
    if (!stale) {
      if (state.phase === E.PH.serve) message(state.server === side ? '轮到你发球：点球场或按空格' : '搭子发球，先移动鼠标赶往落点');
      else if (state.phase === E.PH.point || state.phase === E.PH.end) message(names[state.winner]+'得分 · '+causes[state.cause]);
      else if (state.phase === E.PH.play) message(state.b.last===side ? '已回球，等搭子接住' : player.swing>0 ? '挥拍中，靠近来球才会接住' : player.cool>0 ? '挥拍后摇中，移动鼠标调整位置' : '先跑位，球拍接近来球再点击 · 右键重击 · 空格爆发');
      else message(live ? '双方准备后开始' : '本地 AI 已就位');
    }
    if (!live) $('net-status').textContent = 'LOCAL ONLY';
  }
  function sampleFur(image){
    // Dominant opaque shaft color, not a single pixel (which may be padding or a toe pad).
    // The real source texture below remains responsible for stripes and multicolor markings.
    const sample=document.createElement('canvas');sample.width=32;sample.height=48;
    const sg=sample.getContext('2d',{willReadFrequently:true});sg.drawImage(image,0,0,32,48);
    const pixels=sg.getImageData(0,0,32,26).data,buckets=new Map();
    for(let n=0;n<pixels.length;n+=4){
      if(pixels[n+3]<180)continue;
      const r=pixels[n],g=pixels[n+1],b=pixels[n+2],key=(r>>4)*256+(g>>4)*16+(b>>4);
      const group=buckets.get(key) || [0,0,0,0];group[0]++;group[1]+=r;group[2]+=g;group[3]+=b;buckets.set(key,group);
    }
    let best=null;for(const group of buckets.values())if(!best || group[0]>best[0])best=group;
    return best?'rgb('+best.slice(1).map(value=>Math.round(value/best[0])).join(',')+')':null;
  }
  function makeArm(image,i){
    // Local cached raster; rear transparency is part of the sprite, not the whole paw.
    const raw=document.createElement('canvas');raw.width=280;raw.height=140;
    const g=raw.getContext('2d');g.translate(232,70);
    // Standalone preview keeps the original cream-white / orange example cats.
    // Missing native user metadata is neutral; actual images always take precedence.
    let fur=!sdk?(i===1?'#d99a58':'#fffdf6'):!live && i===1?'#d99a58':'#b6b3ac';
    if(image){try{fur=sampleFur(image) || fur;}catch{}}
    g.fillStyle=fur;g.beginPath();g.roundRect(-215,-20,218,40,20);g.fill();
    if(image){
      // Extend the actual upper arm texture, preserving its colors and markings.
      // Do not guess a breed palette or recolor the user's source paw.
      g.save();g.beginPath();g.roundRect(-215,-20,218,40,20);g.clip();g.rotate(-Math.PI/2);
      g.drawImage(image,0,0,image.naturalWidth,Math.max(1,image.naturalHeight*.5),-20,-215,40,200);g.restore();
    }
    // User-requested pale rear: blend only the extended forearm, never recolor the real paw tip.
    const rearWhite=g.createLinearGradient(-215,0,0,0);
    rearWhite.addColorStop(0,'rgba(255,253,248,.96)');rearWhite.addColorStop(.28,'rgba(255,253,248,.84)');
    rearWhite.addColorStop(.62,'rgba(255,253,248,.38)');rearWhite.addColorStop(.90,'rgba(255,253,248,0)');rearWhite.addColorStop(1,'rgba(255,253,248,0)');
    g.fillStyle=rearWhite;g.beginPath();g.roundRect(-215,-20,215,40,20);g.fill();
    const cylinder=g.createLinearGradient(0,-20,0,20);
    cylinder.addColorStop(0,'#51453718');cylinder.addColorStop(.3,'#ffffff46');cylinder.addColorStop(.7,'#ffffff10');cylinder.addColorStop(1,'#45372d26');
    g.fillStyle=cylinder;g.beginPath();g.roundRect(-210,-20,215,40,20);g.fill();
    // Round paw tip with gently separated toes; no face or body silhouette.
    g.fillStyle=fur;g.shadowColor='#203b3025';g.shadowBlur=3;g.shadowOffsetY=2;
    g.beginPath();g.ellipse(0,0,27,28,0,0,Math.PI*2);g.fill();g.shadowColor='transparent';
    if(image){
      // Natural aspect ratio: host paw extends vertically towards its bottom tip.
      const scale=Math.min(52/image.naturalWidth,126/image.naturalHeight);
      const w=image.naturalWidth*scale,h=image.naturalHeight*scale;
      g.save();g.rotate(-Math.PI/2);g.drawImage(image,-w/2,-h+22,w,h);g.restore();
    }else{
      g.strokeStyle='#766c5b80';g.lineWidth=1.7;g.lineCap='round';
      for(const yy of [-11,0,11]){g.beginPath();g.moveTo(13,yy);g.lineTo(21,yy);g.stroke();}
    }
    g.setTransform(1,0,0,1,0,0);
    // Mask the rear to fully transparent; keep the fingers and grip crisp.
    g.globalCompositeOperation='destination-in';
    const fade=g.createLinearGradient(0,0,280,0);
    fade.addColorStop(0,'rgba(0,0,0,0)');fade.addColorStop(.1,'rgba(0,0,0,0)');fade.addColorStop(.3,'rgba(0,0,0,.65)');fade.addColorStop(.5,'rgba(0,0,0,1)');fade.addColorStop(1,'rgba(0,0,0,1)');
    g.fillStyle=fade;g.fillRect(0,0,280,140);
    const final=document.createElement('canvas');final.width=280;final.height=140;
    const f=final.getContext('2d');
    // Rear blur is drawn first, then a feathered sharp front is composited on top.
    const blurred=document.createElement('canvas');blurred.width=280;blurred.height=140;
    const bg=blurred.getContext('2d');bg.filter='blur(5px)';bg.drawImage(raw,0,0);bg.filter='none';
    bg.globalCompositeOperation='destination-in';
    const rear=bg.createLinearGradient(80,0,160,0);rear.addColorStop(0,'rgba(0,0,0,1)');rear.addColorStop(1,'rgba(0,0,0,0)');bg.fillStyle=rear;bg.fillRect(0,0,280,140);
    f.drawImage(blurred,0,0);
    const sharp=document.createElement('canvas');sharp.width=280;sharp.height=140;
    const h=sharp.getContext('2d');h.drawImage(raw,0,0);h.globalCompositeOperation='destination-in';
    const edge=h.createLinearGradient(80,0,160,0);edge.addColorStop(0,'rgba(0,0,0,0)');edge.addColorStop(1,'rgba(0,0,0,1)');h.fillStyle=edge;h.fillRect(0,0,280,140);
    f.drawImage(sharp,0,0);return final;
  }
  function armSprite(i){
    const image=sprites[i].paw;
    if(image && image.complete && image.naturalWidth){if(!armCache.has(image))armCache.set(image,makeArm(image,i));return armCache.get(image);}
    const fallbackIndex=!sdk?i+2:!live && i===1?1:0;
    if(!fallbackArms[fallbackIndex])fallbackArms[fallbackIndex]=makeArm(null,i);return fallbackArms[fallbackIndex];
  }
  function drawPaw(i,ts) {
    const p=state.p[i];let x=p.x,y=p.y;
    if(live && side===1 && i===side && !stale && !state.pause.some(Boolean)){
      const dx=target-x,dy=targetY-y,distance=Math.hypot(dx,dy),speed=p.dash>0?E.C.dashSpeed:E.C.moveSpeed;
      const ratio=distance?Math.min(1,speed*Math.min(.08,(ts-snapshotAt)/1000)/distance):0;x+=dx*ratio;y+=dy*ratio;
      if(rescuePreview){x=rescuePreview.x;y=rescuePreview.y;}
    }
    // Soft diagonal extension towards an off-court origin, like the supplied reference.
    // Paw stays at the logical player position; the extended forearm is decorative only.
    const recovery=p.kind===1?.68:p.kind===2?.60:.48;
    const phase=E.clamp(1-p.cool/recovery,0,1);
    const sweep=p.cool>0 && !reduced?Math.sin(phase*Math.PI)*(p.kind===1?.65:.35):0;
    const angle=(i?Math.PI:0)+(i?-.34:.34)+sweep;
    ctx.save();ctx.translate(x,y);
    if(p.dash>0){
      ctx.fillStyle='#aff5e33f';ctx.beginPath();ctx.ellipse(i?55:-55,0,65,24,0,0,Math.PI*2);ctx.fill();
      ctx.strokeStyle='#cefbee';ctx.lineWidth=2;for(let n=-1;n<=1;n++){ctx.beginPath();ctx.moveTo(i?35:-35,n*13);ctx.lineTo(i?100:-100,n*13);ctx.stroke();}
    }
    ctx.save();ctx.rotate(angle);ctx.shadowColor='#152b352a';ctx.shadowBlur=8;ctx.shadowOffsetY=5;
    ctx.drawImage(armSprite(i),-232,-70);ctx.restore();
    // The grip extends from the one paw towards the physically aligned racket head.
    const reach=i?-42:42;
    ctx.strokeStyle='#eee6cc';ctx.lineWidth=5;ctx.lineCap='round';ctx.beginPath();ctx.moveTo(i?-13:13,0);ctx.lineTo(reach+(i?18:-18),0);ctx.stroke();
    ctx.strokeStyle=p.kind===1 && p.cool>0?'#ffbb6b':i?'#edbb78':'#dfedc5';ctx.lineWidth=p.kind===1 && p.cool>0?4:3;
    ctx.beginPath();ctx.ellipse(reach,0,23,17,0,0,Math.PI*2);ctx.stroke();
    ctx.save();ctx.beginPath();ctx.ellipse(reach,0,21,15,0,0,Math.PI*2);ctx.clip();ctx.strokeStyle='#f6f8e6b0';ctx.lineWidth=.8;
    for(let n=-20;n<=20;n+=5){ctx.beginPath();ctx.moveTo(reach+n,-17);ctx.lineTo(reach+n,17);ctx.moveTo(reach-23,n);ctx.lineTo(reach+23,n);ctx.stroke();}ctx.restore();
    if(p.swing>0){ctx.strokeStyle=p.kind===1?'#ffd192':p.kind===2?'#bcffeb':'#eef5d8';ctx.lineWidth=2;ctx.setLineDash([3,5]);ctx.beginPath();ctx.arc(reach,0,31,0,Math.PI*2);ctx.stroke();ctx.setLineDash([]);}
    ctx.restore();
  }
  function drawEnergy(ts){
    const active=!currentPause() && !state.pause.some(Boolean) && !stale;
    ctx.save();ctx.globalCompositeOperation='lighter';
    for(let side=0;side<2;side++){
      const p=state.p[side],tail=energyTrails[side];
      if(!reduced && active && p.dash>0){tail.push([p.x,p.y,ts]);if(tail.length>18)tail.shift();}
      while(tail.length && ts-tail[0][2]>260)tail.shift();
      if(tail.length>1){
        ctx.lineCap='round';
        for(let n=1;n<tail.length;n++){
          ctx.globalAlpha=(n/tail.length)*.45;ctx.strokeStyle=n%2?'#69f7ff':'#b895ff';ctx.lineWidth=6+n*.8;
          ctx.beginPath();ctx.moveTo(tail[n-1][0],tail[n-1][1]);ctx.lineTo(tail[n][0],tail[n][1]);ctx.stroke();
        }
      }
      if((p.dash>0 || p.skill>E.C.skillCooldown-E.C.skillGlow) && active){
        ctx.globalAlpha=.85;ctx.shadowColor='#70f5ff';ctx.shadowBlur=reduced?0:18;
        const glow=ctx.createRadialGradient(p.x,p.y,8,p.x,p.y,72);glow.addColorStop(0,'#93faff66');glow.addColorStop(1,'#ad94ff00');ctx.fillStyle=glow;ctx.beginPath();ctx.arc(p.x,p.y,72,0,Math.PI*2);ctx.fill();
        for(let ring=0;ring<2;ring++){ctx.strokeStyle=ring?'#c7a5ff':'#88fff1';ctx.lineWidth=2.5;ctx.beginPath();ctx.arc(p.x,p.y,38+ring*17,reduced?0:ts/180+ring, (reduced?0:ts/180+ring)+Math.PI*1.5);ctx.stroke();}
        if(!reduced){ctx.lineWidth=2;for(let n=0;n<6;n++){const a=ts/320+n*Math.PI/3;ctx.beginPath();for(let k=0;k<5;k++){const r=24+k*11,angle=a+(k%2?.09:-.09),x=p.x+Math.cos(angle)*r,y=p.y+Math.sin(angle)*r;if(k===0)ctx.moveTo(x,y);else ctx.lineTo(x,y);}ctx.stroke();}}
      }
    }
    ctx.shadowBlur=0;
    for(let n=impacts.length-1;n>=0;n--){
      const f=impacts[n],age=(ts-f.at)/600;if(age>1){impacts.splice(n,1);continue;}if(!active)continue;
      const color=f.kind===1?'#ffb451':f.kind===2?'#8efcff':'#fff5d3';
      ctx.globalAlpha=(1-age)*.8;ctx.strokeStyle=color;ctx.lineWidth=f.kind===1?3:2;
      ctx.beginPath();ctx.arc(f.x,f.y,12+age*(f.kind===2?95:52),0,Math.PI*2);ctx.stroke();
      if(!reduced){const rays=f.kind===2?18:f.kind===1?12:6;for(let j=0;j<rays;j++){const a=j*Math.PI*2/rays,r=14+age*65;ctx.beginPath();ctx.moveTo(f.x+Math.cos(a)*r,f.y+Math.sin(a)*r);ctx.lineTo(f.x+Math.cos(a)*(r+10*(1-age)),f.y+Math.sin(a)*(r+10*(1-age)));ctx.stroke();}}
    }
    ctx.restore();
  }
  let courtPawPattern=null,courtCelebration=null;
  function drawCourtPawMarks(){
    // Static, low-contrast court decoration: cached once, below all court lines and play objects.
    // These are printed paw motifs, not player positions, footprints or collision geometry.
    if(!courtPawPattern){
      courtPawPattern=document.createElement('canvas');courtPawPattern.width=840;courtPawPattern.height=420;
      const g=courtPawPattern.getContext('2d'),C=E.C;
      g.save();g.beginPath();g.rect(C.left,C.top,C.right-C.left,C.bottom-C.top);g.clip();
      for(const [x,y,scale,angle,opacity] of [[125,110,.70,-.30,.050],[420,214,1.55,-.04,.055],[718,310,.80,.28,.045]]){
        g.save();g.translate(x,y);g.rotate(angle);g.scale(scale,scale);g.globalAlpha=opacity;g.fillStyle='#e0f1d9';
        g.beginPath();g.ellipse(0,14,26,20,0,0,Math.PI*2);g.fill();
        for(const [tx,ty,tilt] of [[-25,-8,-.42],[-9,-25,-.16],[10,-24,.16],[26,-6,.42]]){
          g.beginPath();g.ellipse(tx,ty,8.5,12,tilt,0,Math.PI*2);g.fill();
        }
        g.restore();
      }
      g.restore();
    }
    ctx.drawImage(courtPawPattern,0,0);
  }
  function drawCourtCelebration(ts){
    // One second, winning half only; effects stay near the outer two corners below play objects.
    if(!courtCelebration)return;
    const age=(ts-courtCelebration.at)/1000;
    if(age>=1){courtCelebration=null;return;}
    if(age<0 || currentPause() || state.pause.some(Boolean) || stale)return;
    const C=E.C,side=courtCelebration.side,direction=side===0?1:-1;
    const x=side===0?C.left+9:C.right-9,colors=['#ffe6a1','#b8f4de','#f5c9e6','#d4ddff'];
    ctx.save();ctx.beginPath();ctx.rect(C.left,C.top,C.right-C.left,C.bottom-C.top);ctx.clip();
    ctx.globalAlpha=(1-age)*(reduced?.35:.85);
    for(let corner=0;corner<2;corner++){
      const y=corner===0?C.top+9:C.bottom-9,vertical=corner===0?1:-1;
      // About 140 x 90 court units per corner, matching the reference boxes.
      ctx.save();ctx.beginPath();ctx.rect(side===0?C.left:C.right-140,corner===0?C.top:C.bottom-90,140,90);ctx.clip();
      ctx.save();ctx.translate(x,y);ctx.rotate(Math.atan2(vertical,direction));
      ctx.fillStyle='#4e847b';ctx.beginPath();ctx.moveTo(0,-4);ctx.lineTo(24,-10);ctx.lineTo(24,10);ctx.lineTo(0,4);ctx.closePath();ctx.fill();
      ctx.fillStyle='#f6d894';ctx.beginPath();ctx.ellipse(24,0,4,10,0,0,Math.PI*2);ctx.fill();ctx.restore();
      const travel=reduced?.8:Math.min(1,age/.32);
      for(let n=0;n<22;n++){
        const u=((n*17+courtCelebration.seed*13+corner*11)%31)/30,v=((n*7+corner*5)%19)/18;
        const px=x+direction*(14+u*108)*travel,py=y+vertical*((12+v*62)*travel+(reduced?0:6*age*age));
        ctx.save();ctx.translate(px,py);ctx.rotate(reduced?u:direction*(u*3+age*(2+n%3)));
        ctx.fillStyle=colors[(n+corner)%colors.length];ctx.fillRect(-1.75,-3.5,3.5,7);ctx.restore();
      }
      if(!reduced && age<.35){ctx.strokeStyle='#fff0b6';ctx.lineWidth=1.6;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+direction*28*(1-age),y+vertical*24*(1-age));ctx.stroke();}
      ctx.restore();
    }
    ctx.restore();
  }
  function render(ts) {
    ctx.clearRect(0,0,840,420);
    ctx.fillStyle='#dce9d7';ctx.fillRect(0,0,840,420);
    // True orthographic rectangle: parallel sidelines, no scenery or perspective.
    ctx.fillStyle='#2f785d';ctx.fillRect(34,44,772,332);
    const C=E.C;
    for(let band=0;band<8;band++){ctx.fillStyle=band%2?'#438969':'#3b8163';ctx.fillRect(C.left+band*93,C.top,93,C.bottom-C.top);}
    drawCourtPawMarks();
    ctx.strokeStyle='#f0f5df';ctx.lineWidth=2.4;ctx.strokeRect(C.left,C.top,C.right-C.left,C.bottom-C.top);
    ctx.lineWidth=1.6;ctx.strokeRect(C.left,C.top+24,C.right-C.left,C.bottom-C.top-48);
    ctx.beginPath();
    for(const x of [C.left+32,C.netX-112,C.netX+112,C.right-32]){ctx.moveTo(x,C.top);ctx.lineTo(x,C.bottom);}
    ctx.moveTo(C.left,210);ctx.lineTo(C.netX-112,210);ctx.moveTo(C.netX+112,210);ctx.lineTo(C.right,210);ctx.stroke();
    ctx.fillStyle='#28543e2b';ctx.fillRect(C.netX+3,C.top,8,C.bottom-C.top);
    ctx.fillStyle='#eaf1d94d';ctx.fillRect(C.netX-3,C.top,6,C.bottom-C.top);
    ctx.strokeStyle='#f2f4df';ctx.lineWidth=2.5;ctx.beginPath();ctx.moveTo(C.netX,C.top-7);ctx.lineTo(C.netX,C.bottom+7);ctx.stroke();
    ctx.fillStyle='#d8e9ce';for(const y of [C.top-7,C.bottom+7]){ctx.beginPath();ctx.arc(C.netX,y,4,0,Math.PI*2);ctx.fill();}
    ctx.font='600 10px sans-serif';ctx.textAlign='center';ctx.fillStyle='#b8d4b55c';
    ctx.fillText('LEFT COURT',206,78);ctx.fillText('RIGHT COURT',634,78);
    drawCourtCelebration(ts);
    if(!reduced && state.phase===E.PH.play && !state.pause.some(Boolean) && !stale){
      trails.push([state.b.x,state.b.y]);if(trails.length>12)trails.shift();
    }else trails.length=0;
    const power=state.p[state.b.last].kind===1;
    ctx.save();ctx.lineCap='round';
    trails.forEach((p,i)=>{const alpha=i/trails.length;ctx.fillStyle=power?'rgba(255,161,70,'+(alpha*.8)+')':'rgba(245,250,220,'+(alpha*.4)+')';ctx.beginPath();ctx.arc(p[0],p[1],power?2+i*.4:1+i/5,0,Math.PI*2);ctx.fill();
      if(power && i>0){ctx.strokeStyle='rgba(255,206,108,'+(alpha*.65)+')';ctx.lineWidth=2+i*.28;ctx.beginPath();ctx.moveTo(trails[i-1][0],trails[i-1][1]);ctx.lineTo(p[0],p[1]);ctx.stroke();}});
    ctx.restore();
    let bx=state.b.x,by=state.b.y,bz=state.b.z;
    if(live && side===1 && state.phase===E.PH.play && !state.pause.some(Boolean) && !stale){
      const dt=Math.min(0.08,Math.max(0,(ts-snapshotAt)/1000));bx+=state.b.vx*dt;by+=state.b.vy*dt;bz=Math.max(0,bz+state.b.vz*dt-450*dt*dt);
    }
    if(state.phase===E.PH.play){
      const floor=E.landing(state),lx=floor.x,ly=floor.y;
      if(lx>=C.left && lx<=C.right && ly>=C.top && ly<=C.bottom){
        const mine=state.b.last!==side && (side===0?lx<C.netX:lx>C.netX),armed=mine && state.p[side].swing>0;
        ctx.fillStyle=armed?'#caffdb34':mine?'#ffe9a930':'#f4e4a214';ctx.beginPath();ctx.arc(lx,ly,mine?29:16,0,Math.PI*2);ctx.fill();
        ctx.strokeStyle=armed?'#c2ffd6':mine?'#ffe3a0':'#f4e4a280';ctx.lineWidth=mine?2.4:1.2;
        ctx.setLineDash(armed?[]:[5,5]);ctx.beginPath();ctx.arc(lx,ly,mine?29:16,0,Math.PI*2);ctx.stroke();ctx.setLineDash([]);
        ctx.fillStyle=mine?'#ffe7ad':'#f4e4a280';ctx.beginPath();ctx.arc(lx,ly,3,0,Math.PI*2);ctx.fill();
        if(mine){ctx.font='600 12px sans-serif';ctx.textAlign='center';ctx.fillStyle='#ffefc9';ctx.fillText(armed?'挥拍中':'跑到这里 · 再挥拍',lx,E.clamp(ly+47,90,350));}
      }
    }
    // Manual movement marker: not the landing ring and never an automatic target.
    ctx.strokeStyle='#d9ffe58c';ctx.lineWidth=1.5;ctx.setLineDash([3,4]);ctx.beginPath();ctx.arc(target+(side?-42:42),targetY,9,0,Math.PI*2);ctx.stroke();ctx.setLineDash([]);
    drawEnergy(ts);
    // Exactly one paw per player. Portraits are confined to the HTML scoreboard.
    drawPaw(0,ts);drawPaw(1,ts);
    const height=E.clamp(bz,0,260), radius=5+height/70;
    ctx.fillStyle='rgba(20,44,31,'+(0.36-height/1100)+')';ctx.beginPath();ctx.ellipse(bx+height/24,by+height/32,radius,radius*.65,0,0,Math.PI*2);ctx.fill();
    ctx.save();ctx.translate(bx,by);ctx.rotate(Math.atan2(state.b.vy,state.b.vx)+Math.PI/2);ctx.scale(1+height/420,1+height/420);
    ctx.shadowColor=power?'#ffac49':'#183e3038';ctx.shadowBlur=power&&!reduced?16:4;ctx.fillStyle=power?'#fff0c5':'#fffdef';ctx.strokeStyle=power?'#ffc172':'#d9e2c9';ctx.lineWidth=1;
    ctx.beginPath();ctx.moveTo(-9,-16);ctx.lineTo(9,-16);ctx.lineTo(4,0);ctx.lineTo(-4,0);ctx.closePath();ctx.fill();ctx.stroke();
    ctx.strokeStyle='#cbdac0';ctx.lineWidth=.8;for(const x of [-5,0,5]){ctx.beginPath();ctx.moveTo(x,-14);ctx.lineTo(x*.3,-1);ctx.stroke();}
    ctx.fillStyle='#f3c873';ctx.beginPath();ctx.arc(0,2,4,0,Math.PI*2);ctx.fill();ctx.restore();
    if(state.phase===E.PH.point){
      ctx.fillStyle='#f9fbedee';ctx.beginPath();ctx.roundRect(280,10,280,32,16);ctx.fill();
      ctx.fillStyle='#365e49';ctx.font='600 13px sans-serif';ctx.textAlign='center';ctx.fillText((state.winner===side?'漂亮！':'下一球，加油！')+'  '+state.score.join(' : '),420,31);
    }
  }
  function frame(ts) {
    if(stopped)return;
    const dt=lastFrame ? Math.min(0.05,(ts-lastFrame)/1000) : 0; lastFrame=ts;
    if(initialized){
      if(live){
        stale=ts-lastPeer>1800;
        if(ts-lastPeer>8000){enterSolo(true);message('搭子持续失联，已转为本地练球，未计入战绩');}
        if(live)void syncNet(ts);
      }
      if((!live || side===0) && !currentPause() && !stale){
        accumulator+=dt;E.setTarget(state,side,target,targetY);
        while(accumulator>=E.C.dt){if(!live)E.ai(state,1,E.C.dt);E.step(state);accumulator-=E.C.dt;}
      }else accumulator=0;
      if(currentPause() || state.pause.some(Boolean) || stale)muteAudio();
      resultAndEffects(ts);
      if(pendingCheer && ts-lastSound>=800){const expiry=pendingCheer;pendingCheer=0;if(ts<expiry)playSound(3,ts);}
      else if(pendingLightning && ts-lastSound>=800){const expiry=pendingLightning;pendingLightning=0;if(ts<=expiry)playSound(2,ts);}
      if(ts-lastUi>100){syncUi();lastUi=ts;}
    }
    render(ts);requestAnimationFrame(frame);
  }
  function playAction(kind,point=null) {
    if(!initialized || stopped || stale || (live && side===1 && session===0))return;
    if(currentPause() || state.pause.some(Boolean))return;
    const now=performance.now();if(now-lastInput<140)return;
    if(state.phase===E.PH.wait || state.phase===E.PH.end){lastInput=now;issue(0);syncUi();return;}
    if(state.phase===E.PH.serve){
      if(state.server!==side)return;
      if(point && (side===0 ? point.x>=E.C.netX : point.x<=E.C.netX))return;
      lastInput=now;selectedEffect=kind===1?1:0;issue(1,selectedEffect);syncUi();return;
    }
    if(state.phase!==E.PH.play || state.b.last===side)return;
    if(point && (side===0 ? point.x>=E.C.netX : point.x<=E.C.netX))return;
    if(rescuePending){message('闪现正在同步，稍等一瞬');return;}
    if(state.p[side].cool>0){message('挥拍后摇中，先调整跑位');return;}
    if(kind===2 && state.p[side].skill>0){message('闪电救球冷却中，请用左键或右键');return;}
    if(kind===2 && !E.rescueTarget(state,side)){message('没有可闪现的己方有效落点');return;}
    // Clicking swings at the current position. It never changes the movement target.
    lastInput=now;selectedEffect=kind;
    issue(1,kind);syncUi();
  }
  function pointAt(event){
    const r=canvas.getBoundingClientRect();
    return {x:(event.clientX-r.left)/r.width*840,y:(event.clientY-r.top)/r.height*420};
  }
  function movePlayer(point) {
    if(!initialized || stopped || stale || rescuePending || currentPause() || state.pause.some(Boolean))return;
    if(side===0 ? point.x>=E.C.netX : point.x<=E.C.netX)return;
    // Pointer is the racket's ground position. The paw approaches at bounded speed.
    target=E.clamp(point.x+(side?42:-42),side?486:62,side?778:354);
    targetY=E.clamp(point.y,82,338);
    E.setTarget(state,side,target,targetY);
  }
  let touchStart=null;
  canvas.addEventListener('pointermove',event=>{movePlayer(pointAt(event));if(touchStart && event.pointerId===touchStart.id && Math.hypot(event.clientX-touchStart.x,event.clientY-touchStart.y)>6)touchStart.dragged=true;});
  canvas.addEventListener('pointerdown',event=>{
    if(event.button!==0 && event.button!==2)return;
    event.preventDefault();canvas.focus({preventScroll:true});unlockAudio();
    if(event.pointerType==='touch'){touchStart={id:event.pointerId,x:event.clientX,y:event.clientY,dragged:false};canvas.setPointerCapture(event.pointerId);return;}
    playAction(event.button===2?1:0,pointAt(event));
  });
  canvas.addEventListener('pointerup',event=>{if(touchStart && event.pointerId===touchStart.id){if(!touchStart.dragged)playAction(0,pointAt(event));touchStart=null;}});
  canvas.addEventListener('pointercancel',()=>{touchStart=null;});
  canvas.addEventListener('contextmenu',event=>event.preventDefault());
  function spaceAction(event){
    // Only this panel's fixed Space action is recognized. No raw input is stored,
    // logged, copied into state or sent to the relay; all other keys are ignored.
    if(event.code!=='Space' || event.repeat || event.altKey || event.ctrlKey || event.metaKey)return;
    const element=event.target;
    if(element && element.closest && element.closest('input,textarea,select,[contenteditable="true"],button,summary'))return;
    event.preventDefault();unlockAudio();playAction(2);
  }
  document.addEventListener('keydown',spaceAction);
  $('start').onclick=()=>{unlockAudio();issue(0);canvas.focus({preventScroll:true});syncUi();};
  $('hit').onclick=()=>{unlockAudio();playAction(0);canvas.focus({preventScroll:true});};
  $('pause').onclick=()=>{manualPause=!manualPause;pauseUpdate();};
  $('sound').onclick=()=>{saved.sound=!saved.sound;if(saved.sound){unlockAudio();playSound(0,performance.now());}else muteAudio();saveLocal();syncUi();};
  $('solo').onclick=async()=>{if(!live)return;enterSolo(true);if(sdk && room)await safeCall(()=>sdk.visit.exit('solo'));};
  $('invite').onclick=async()=>{
    if(!sdk || !room || inviteBusy || live)return;
    if(awaitingInvite){await safeCall(()=>sdk.visit.cancelInvite());awaitingInvite=false;syncUi();return;}
    const now=performance.now();if(now-lastInvite<1500)return;lastInvite=now;inviteBusy=true;userSolo=false;awaitingInvite=true;syncUi();
    const result=await safeCall(()=>sdk.visit.invite({t:'bm',v:6}),'邀请未发出，请检查串门房间');
    inviteBusy=false;if(!result || result.ok===false)awaitingInvite=false;syncUi();
  };
  $('accept').onclick=async()=>{
    if(!sdk || !room || !inviteShown)return;
    $('accept').disabled=true;accepted=true;
    const result=await safeCall(()=>sdk.visit.acceptInvite(),'接受邀请未成功');
    $('accept').disabled=false;if(result && result.ok!==false)enterCoop();else accepted=false;
  };
  $('decline').onclick=async()=>{inviteShown=false;syncUi();if(sdk)await safeCall(()=>sdk.visit.declineInvite());};
  for(const id of ['hi','cute','coffee'])$(id).onclick=async()=>{
    const now=performance.now();if(!sdk || !room || now-lastSocial<1200)return;lastSocial=now;
    await safeCall(()=>sdk.visit.sendBubble({presetId:id}),'气泡暂未发送');
  };
  $('friend').onclick=async()=>{
    if(!sdk || !room)return;const incoming=room.friendState==='received';$('friend').disabled=true;
    await safeCall(()=>incoming?sdk.visit.acceptFriend():sdk.visit.requestFriend(),'好友操作暂未完成');syncUi();
  };
  $('friend-decline').onclick=async()=>{if(sdk && room)await safeCall(()=>sdk.visit.declineFriend());};
  function focusChanged() {focusPause=document.hidden;if(focusPause)muteAudio();pauseUpdate();}
  document.addEventListener('visibilitychange',focusChanged);
  // A co-op workbench has two visible panes: changing panes must not pause the other cat.
  window.addEventListener('blur',()=>{if(!live){focusPause=true;muteAudio();pauseUpdate();}});
  window.addEventListener('focus',()=>{focusPause=document.hidden;pauseUpdate();});
  function cleanup() {
    if(stopped)return;stopped=true;
    for(const off of unsub)if(typeof off==='function')off();pending=[];trails.length=0;
    document.removeEventListener('keydown',spaceAction);
    muteAudio();for(const voice of voices){try{voice.stop();}catch{}}voices.clear();if(audio)void audio.close().catch(()=>{});
    if(live && sdk && room)void sdk.visit.exit('closed').catch(()=>{});
  }
  window.addEventListener('pagehide',cleanup);
  window.addEventListener('beforeunload',cleanup);
  async function init() {
    if(sdk){
      const ready=await safeCall(()=>sdk.ready(),'宿主未就绪，已切换本地练球');
      selfMeta=ready && ready.petMeta || await safeCall(()=>sdk.pet.getMeta()) || {};
      await loadLocal();
      initialized=true;
      unsub.push(sdk.pet.on('pet-changed',meta=>{selfMeta=meta || {};refreshCats();}));
      unsub.push(sdk.visit.on('roomChanged',handleRoom),sdk.visit.on('msg',receive));
      unsub.push(sdk.visit.on('invite',()=>{if(!room || live)return;inviteShown=true;syncUi();}));
      unsub.push(sdk.visit.on('inviteReply',reply=>{if(!awaitingInvite)return;awaitingInvite=false;if(reply && reply.accept && room)enterCoop();else message('搭子这次先休息，继续本地练球吧');syncUi();}));
      unsub.push(sdk.visit.on('inviteCancel',()=>{inviteShown=false;syncUi();}));
      unsub.push(sdk.visit.on('exit',()=>{if(live){enterSolo(true);message('搭子已离开，本局未计战绩');}}));
      unsub.push(sdk.visit.on('error',()=>{awaitingInvite=false;inviteBusy=false;syncUi();message('宿主联机暂不可用，可以继续本地练球');}));
      // Only metadata permission is used. No desktop pose/event permission is requested.
      enterSolo();handleRoom(await safeCall(()=>sdk.visit.getRoom()) || ready && ready.room || null);
    }else{initialized=true;enterSolo();}
    syncUi();
  }
  render(0);requestAnimationFrame(frame);void init();
})();
