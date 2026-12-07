// The Last Lighthouse — page wiring: hotspots, inventory, dialogue, scene.
// Classic script, no modules: it runs from file:// as well as over HTTP.
(function () {
  'use strict';

  var S = window.LighthouseState;
  var Audio = window.LighthouseAudio;
  var Shots = window.LighthouseShots;

  var stage = document.getElementById('stage');
  var dialogueLine = document.getElementById('dialogue-line');
  var stepsEl = document.getElementById('steps');
  var clockEl = document.getElementById('clock');
  var winBanner = document.getElementById('win-banner');
  var winStats = document.getElementById('win-stats');
  var game = S.createGame();
  var timer = null;

  // Seeded rain and stars, so the scene is the same on every load.
  function seeded(seed) {
    var s = seed >>> 0;
    return function () {
      s = (s * 1664525 + 1013904223) >>> 0;
      return s / 4294967296;
    };
  }

  function buildSky() {
    var rand = seeded(20261207);
    var stars = document.getElementById('stars');
    var rain = document.getElementById('rain');
    var i, parts;
    parts = [];
    for (i = 0; i < 70; i++) {
      parts.push(
        '<circle cx="' + (rand() * 1280).toFixed(1) + '" cy="' + (rand() * 420).toFixed(1) +
        '" r="' + (0.8 + rand() * 1.6).toFixed(2) + '" class="star" style="animation-delay:' +
        (rand() * 4).toFixed(2) + 's"/>',
      );
    }
    stars.innerHTML = parts.join('');
    parts = [];
    for (i = 0; i < 60; i++) {
      var x = rand() * 1320 - 20;
      var y = rand() * 800;
      parts.push(
        '<line x1="' + x.toFixed(1) + '" y1="' + y.toFixed(1) +
        '" x2="' + (x - 14).toFixed(1) + '" y2="' + (y + 34).toFixed(1) +
        '" class="rain-drop" style="animation-duration:' + (0.7 + rand() * 0.5).toFixed(2) +
        's;animation-delay:' + (-rand() * 1.2).toFixed(2) + 's"/>',
      );
    }
    rain.innerHTML = parts.join('');
  }

  function fmtTime(sec) {
    var m = Math.floor(sec / 60);
    var s = sec % 60;
    return m + ':' + (s < 10 ? '0' : '') + s;
  }

  function tickClock() {
    clockEl.textContent = fmtTime(S.elapsedSeconds(game));
  }

  function render() {
    dialogueLine.textContent = game.dialogue;
    stepsEl.textContent = game.clicks;
    tickClock();
    stage.classList.toggle('has-key', game.hasKey);
    stage.classList.toggle('chest-open', game.chestOpen);
    stage.classList.toggle('wick-in', game.wickInstalled);
    stage.classList.toggle('oil-in', game.oilPoured);
    stage.classList.toggle('lit', game.lit);
    stage.classList.toggle('won', game.lit);
    var slots = { oil: true, matches: true, key: game.hasKey, wick: game.hasWick };
    Object.keys(slots).forEach(function (item) {
      var el = document.getElementById('inv-' + item);
      if (el) el.classList.toggle('have', !!slots[item]);
    });
    if (game.lit) {
      winStats.textContent = 'Lit in ' + game.clicks + ' clicks · ' + fmtTime(S.elapsedSeconds(game));
      winBanner.classList.add('show');
    } else {
      winBanner.classList.remove('show');
    }
  }

  function say(line) {
    game.dialogue = line;
    dialogueLine.classList.remove('flash');
    void dialogueLine.offsetWidth; // restart the flash animation
    dialogueLine.classList.add('flash');
    render();
  }

  function act(id) {
    var result = S.clickHotspot(game, id);
    Audio.playEvent(result.event);
    if (timer === null) timer = setInterval(tickClock, 1000);
    say(result.line);
  }

  function bind() {
    var spots = document.querySelectorAll('[data-hotspot]');
    spots.forEach(function (el) {
      el.addEventListener('click', function () {
        act(el.getAttribute('data-hotspot'));
      });
      el.addEventListener('keydown', function (ev) {
        if (ev.key === 'Enter' || ev.key === ' ') {
          ev.preventDefault();
          act(el.getAttribute('data-hotspot'));
        }
      });
    });

    document.querySelectorAll('[data-item]').forEach(function (el) {
      el.addEventListener('click', function () {
        var item = el.getAttribute('data-item');
        if (!el.classList.contains('have')) {
          say('Nothing there yet.');
          return;
        }
        Audio.click();
        say(S.describeItem(game, item));
      });
    });

    document.getElementById('restart-btn').addEventListener('click', restart);
    document.getElementById('play-again-btn').addEventListener('click', restart);
    document.getElementById('mute-btn').addEventListener('click', function () {
      var muted = Audio.setMuted(!Audio.isMuted());
      this.textContent = muted ? '🔇 Muted' : '🔊 Sound';
      this.setAttribute('aria-pressed', String(muted));
    });

    document.addEventListener('keydown', function (ev) {
      if (ev.key === '1') act('lamp');
      else if (ev.key === '2') act('chest');
      else if (ev.key === '3') act('hook');
      else if (ev.key === 'r' || ev.key === 'R') restart();
      else if (ev.key === 'm' || ev.key === 'M') document.getElementById('mute-btn').click();
    });
  }

  function restart() {
    game = S.createGame();
    if (timer !== null) {
      clearInterval(timer);
      timer = null;
    }
    render();
  }

  // Test and screenshot hook: the live game, its state and its actions.
  window.__game = {
    get state() {
      return game;
    },
    act: act,
    restart: restart,
    render: render,
  };

  buildSky();
  bind();
  var shot = new URLSearchParams(window.location.search).get('shot');
  if (shot) Shots.stageShot(shot, game, S);
  render();
})();
