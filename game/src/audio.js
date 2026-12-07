// The Last Lighthouse — every sound is synthesized with WebAudio.
// No audio files, no network: short oscillator blips and filtered noise.
(function (root) {
  'use strict';

  var ctx = null;
  var muted = false;

  function audio() {
    if (typeof window === 'undefined') return null;
    if (!ctx) {
      var AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
    }
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  }

  function tone(freq, start, dur, type, vol) {
    if (muted) return;
    var ac = audio();
    if (!ac) return;
    var osc = ac.createOscillator();
    var gain = ac.createGain();
    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(freq, ac.currentTime + start);
    gain.gain.setValueAtTime(0, ac.currentTime + start);
    gain.gain.linearRampToValueAtTime(vol || 0.12, ac.currentTime + start + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + start + dur);
    osc.connect(gain);
    gain.connect(ac.destination);
    osc.start(ac.currentTime + start);
    osc.stop(ac.currentTime + start + dur + 0.05);
  }

  function noise(start, dur, freq, vol) {
    if (muted) return;
    var ac = audio();
    if (!ac) return;
    var len = Math.floor(ac.sampleRate * dur);
    var buf = ac.createBuffer(1, len, ac.sampleRate);
    var data = buf.getChannelData(0);
    for (var i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    var src = ac.createBufferSource();
    src.buffer = buf;
    var filter = ac.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = freq || 1200;
    filter.Q.value = 0.8;
    var gain = ac.createGain();
    gain.gain.setValueAtTime(vol || 0.1, ac.currentTime + start);
    gain.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + start + dur);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(ac.destination);
    src.start(ac.currentTime + start);
  }

  var sounds = {
    click: function () {
      tone(660, 0, 0.07, 'triangle', 0.08);
    },
    key: function () {
      tone(880, 0, 0.09, 'triangle', 0.1);
      tone(1318, 0.07, 0.12, 'triangle', 0.1);
    },
    unlock: function () {
      tone(180, 0, 0.16, 'square', 0.07);
      tone(320, 0.1, 0.14, 'triangle', 0.1);
    },
    wick: function () {
      noise(0, 0.12, 2400, 0.06);
      tone(520, 0.05, 0.1, 'sine', 0.08);
    },
    oil: function () {
      noise(0, 0.5, 500, 0.09);
    },
    strike: function () {
      noise(0, 0.18, 3000, 0.12);
      tone(392, 0.1, 0.25, 'sine', 0.1);
    },
    win: function () {
      tone(523, 0, 0.22, 'triangle', 0.12);
      tone(659, 0.14, 0.22, 'triangle', 0.12);
      tone(784, 0.28, 0.3, 'triangle', 0.12);
      tone(1046, 0.42, 0.5, 'triangle', 0.12);
    },
    denied: function () {
      tone(220, 0, 0.12, 'sine', 0.07);
    },
  };

  /** Play the sound for a state-machine event: key, chest, wick, oil, lit, none. */
  function playEvent(event) {
    if (event === 'key') sounds.key();
    else if (event === 'chest') sounds.unlock();
    else if (event === 'wick') sounds.wick();
    else if (event === 'oil') sounds.oil();
    else if (event === 'lit') {
      sounds.strike();
      setTimeout(sounds.win, 350);
    } else if (event === 'none') sounds.denied();
    else sounds.click();
  }

  function setMuted(value) {
    muted = !!value;
    return muted;
  }

  function isMuted() {
    return muted;
  }

  var api = {
    playEvent: playEvent,
    click: sounds.click,
    setMuted: setMuted,
    isMuted: isMuted,
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  } else {
    root.LighthouseAudio = api;
  }
})(typeof window !== 'undefined' ? window : globalThis);
