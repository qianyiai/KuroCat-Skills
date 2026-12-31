(function () {
  'use strict';

  var fishButton = document.getElementById('fish-button');
  var countLabel = document.getElementById('tap-count');
  var affirmation = document.getElementById('affirmation');
  var soundToggle = document.getElementById('sound-toggle');
  var soundLabel = document.getElementById('sound-label');
  var resetButton = document.getElementById('reset-button');
  var breathButton = document.getElementById('breath-button');
  var breathState = document.getElementById('breath-state');
  var breathOrbit = document.getElementById('breath-orbit');
  var count = 0;
  var soundEnabled = true;
  var lastTapAt = 0;
  var lastReactionAt = 0;
  var audioContext = null;
  var host = null;
  var breathTimer = null;
  var breathRunning = false;
  var affirmations = [
    '心静一寸，烦恼少一点。',
    '愿你今天顺顺当当。',
    '轻轻一下，慢慢来。',
    '这一刻，只要呼吸就好。',
    '给自己一点温柔的空隙。',
    '好事正在慢慢靠近。'
  ];

  function updateCount() {
    countLabel.textContent = String(count);
  }

  function playWoodTone() {
    if (!soundEnabled) return;

    try {
      var AudioCtor = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtor) return;
      if (!audioContext) audioContext = new AudioCtor();
      if (audioContext.state === 'suspended') void audioContext.resume();

      var now = audioContext.currentTime;
      var body = audioContext.createOscillator();
      var bodyGain = audioContext.createGain();
      body.type = 'triangle';
      body.frequency.setValueAtTime(132, now);
      body.frequency.exponentialRampToValueAtTime(76, now + 0.11);
      bodyGain.gain.setValueAtTime(0.0001, now);
      bodyGain.gain.exponentialRampToValueAtTime(0.11, now + 0.008);
      bodyGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.17);
      body.connect(bodyGain);
      bodyGain.connect(audioContext.destination);
      body.start(now);
      body.stop(now + 0.18);

      var tick = audioContext.createOscillator();
      var tickGain = audioContext.createGain();
      tick.type = 'sine';
      tick.frequency.setValueAtTime(420, now);
      tick.frequency.exponentialRampToValueAtTime(210, now + 0.045);
      tickGain.gain.setValueAtTime(0.0001, now);
      tickGain.gain.exponentialRampToValueAtTime(0.035, now + 0.004);
      tickGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.065);
      tick.connect(tickGain);
      tickGain.connect(audioContext.destination);
      tick.start(now);
      tick.stop(now + 0.07);
    } catch (_error) {
      // The visual tap still works if Web Audio is unavailable.
    }
  }

  function moveTheDesktopCat() {
    if (!host || !host.pet || typeof host.pet.playMotion !== 'function') return;
    try {
      var motion = host.pet.playMotion('bonk', { progress: 1, intensity: 0.72 });
      if (motion && typeof motion.catch === 'function') motion.catch(function () {});

      var now = Date.now();
      if (count % 8 === 0 && now - lastReactionAt > 1200 && typeof host.pet.react === 'function') {
        lastReactionAt = now;
        var reaction = host.pet.react('cheer');
        if (reaction && typeof reaction.catch === 'function') reaction.catch(function () {});
      }
    } catch (_error) {
      // The panel stays usable if the host animation bridge is unavailable.
    }
  }

  function showAffirmation() {
    var line = affirmations[(count - 1) % affirmations.length];
    affirmation.textContent = line;
    affirmation.classList.remove('pop');
    void affirmation.offsetWidth;
    affirmation.classList.add('pop');
  }

  function tapFish() {
    var now = Date.now();
    if (now - lastTapAt < 130) return;
    lastTapAt = now;
    count += 1;
    updateCount();
    showAffirmation();
    fishButton.classList.remove('hit');
    void fishButton.offsetWidth;
    fishButton.classList.add('hit');
    window.setTimeout(function () { fishButton.classList.remove('hit'); }, 360);
    playWoodTone();
    moveTheDesktopCat();
  }

  function runBreathPhase(cycleIndex, phaseIndex) {
    var phases = [
      { label: '吸气', className: 'inhale', duration: 3000 },
      { label: '停一停', className: 'hold', duration: 1000 },
      { label: '呼气', className: 'exhale', duration: 4000 }
    ];

    if (cycleIndex >= 3) {
      breathRunning = false;
      breathOrbit.className = 'breath-orbit';
      breathState.textContent = '三息完成，心里松一点。';
      breathButton.disabled = false;
      breathButton.textContent = '再来三息';
      return;
    }

    if (phaseIndex >= phases.length) {
      runBreathPhase(cycleIndex + 1, 0);
      return;
    }

    var phase = phases[phaseIndex];
    breathState.textContent = '第 ' + (cycleIndex + 1) + ' 息 · ' + phase.label;
    breathOrbit.className = 'breath-orbit ' + phase.className;
    breathTimer = window.setTimeout(function () {
      runBreathPhase(cycleIndex, phaseIndex + 1);
    }, phase.duration);
  }

  breathButton.addEventListener('click', function () {
    if (breathRunning) return;
    breathRunning = true;
    breathButton.disabled = true;
    breathButton.textContent = '慢慢呼吸…';
    runBreathPhase(0, 0);
  });

  fishButton.addEventListener('click', tapFish);

  soundToggle.addEventListener('click', function () {
    soundEnabled = !soundEnabled;
    soundToggle.setAttribute('aria-pressed', String(soundEnabled));
    soundLabel.textContent = soundEnabled ? '木音开' : '木音关';
  });

  resetButton.addEventListener('click', function () {
    count = 0;
    updateCount();
    affirmation.textContent = '计数归零了，继续慢慢来。';
    affirmation.classList.remove('pop');
  });

  if (window.KuroSkill && typeof window.KuroSkill.ready === 'function') {
    window.KuroSkill.ready().then(function () {
      host = window.KuroSkill;
    }).catch(function () {});
  }
})();
