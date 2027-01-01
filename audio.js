/* 聲音：兩首循環配樂（白天／晚上）＋全部用 WebAudio 合成的音效 */
const Sound = (() => {
  let ac, master, mus, fx, verb, on = true, playing = {}, mix = { day: 0, night: 0 }, duckT = 0; const buf = {};
  const LOOPS = { day: [9.7429, 72.558], night: [25.254, 66.212] }, NOTE = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
  const hz = s => 440 * 2 ** ((NOTE[s[0]] + (s[1] === '#' ? 1 : 0) - 9) / 12 + (+s.at(-1)) - 4);

  function unlock() {
    if (ac) { if (ac.state !== 'running') ac.resume().catch(() => { }); return; }
    const A = window.AudioContext || window.webkitAudioContext; if (!A) return;
    ac = new A(); master = ac.createGain(); master.gain.value = on ? 1 : 0; const cmp = ac.createDynamicsCompressor(); cmp.threshold.value = -10; cmp.ratio.value = 5; master.connect(cmp); cmp.connect(ac.destination);
    mus = ac.createGain(); mus.gain.value = .5; mus.connect(master); fx = ac.createGain(); fx.gain.value = .8; fx.connect(master);
    verb = ac.createConvolver(); const n = ac.sampleRate * 1.6 | 0, ir = ac.createBuffer(2, n, ac.sampleRate); for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.exp(-i / n * 6.5); } verb.buffer = ir; const vg = ac.createGain(); vg.gain.value = .22; verb.connect(vg); vg.connect(master);
    // iPhone 靜音鍵開著時也能出聲
    try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch (e) { }
    for (const k in LOOPS) load(k);
  }
  async function load(k) { try { const r = await fetch(k + '.mp3'); if (!r.ok) return; buf[k] = await ac.decodeAudioData(await r.arrayBuffer()); start(k); } catch (e) { } }
  function start(k) { const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = buf[k]; s.loop = true; s.loopStart = LOOPS[k][0] + .15; s.loopEnd = s.loopStart + LOOPS[k][1]; g.gain.value = 0; s.connect(g); g.connect(mus); s.start(0); playing[k] = g; g.gain.setTargetAtTime(mix[k], ac.currentTime, 1); }
  function music(night) { mix = { day: Math.cos(night * Math.PI / 2), night: Math.sin(night * Math.PI / 2) * 1.1 }; if (ac) for (const k in playing) playing[k].gain.setTargetAtTime(mix[k], ac.currentTime, 1.2); }
  function duck(sec, to = .06) { if (!ac) return; duckT = Math.max(duckT, ac.currentTime + sec); mus.gain.cancelScheduledValues(ac.currentTime); mus.gain.setTargetAtTime(to, ac.currentTime, .12); mus.gain.setTargetAtTime(.5, duckT, .6); }
  function toggle(v) { on = v; if (ac) { master.gain.setTargetAtTime(on ? 1 : 0, ac.currentTime, .05); } }

  // ---- 合成器
  function tone(f, t, d, o = {}) { const { type = 'sine', g = .3, a = .004, to, wet = .3, det = 0, out = fx, pw } = o, os = ac.createOscillator(), e = ac.createGain(); pw ? os.setPeriodicWave(wave(pw)) : os.type = type; os.detune.value = det; os.frequency.setValueAtTime(f, t); if (to) os.frequency.exponentialRampToValueAtTime(to, t + d * .8); e.gain.setValueAtTime(0, t); e.gain.linearRampToValueAtTime(g, t + a); e.gain.exponentialRampToValueAtTime(.0008, t + d); os.connect(e); e.connect(out); if (wet) { const w = ac.createGain(); w.gain.value = wet; e.connect(w); w.connect(verb); } os.start(t); os.stop(t + d + .05); return os; }
  let nb; function hiss(t, d, o = {}) { if (!nb) { nb = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const x = nb.getChannelData(0); for (let i = 0; i < x.length; i++) x[i] = Math.random() * 2 - 1; } const { f = 2000, q = .8, g = .2, type = 'bandpass', to, a = .005 } = o, s = ac.createBufferSource(), b = ac.createBiquadFilter(), e = ac.createGain(); s.buffer = nb; s.loop = true; b.type = type; b.Q.value = q; b.frequency.setValueAtTime(f, t); if (to) b.frequency.exponentialRampToValueAtTime(to, t + d); e.gain.setValueAtTime(0, t); e.gain.linearRampToValueAtTime(g, t + a); e.gain.exponentialRampToValueAtTime(.0008, t + d); s.connect(b); b.connect(e); e.connect(fx); s.start(t, Math.random() * .5); s.stop(t + d + .05); }
  const marimba = (f, t, g = .3) => { tone(f, t, .7, { g, wet: .5 }); tone(f * 3.93, t, .12, { g: g * .35, wet: .2 }); };
  const wood = (t, f = 880, g = .3) => { tone(f * 1.12, t, .09, { g, to: f, wet: .35 }); tone(f * 1.52, t, .05, { g: g * .4, wet: 0 }); };
  const go = fn => (...a) => { if (!ac || !on) return 0; try { return fn(ac.currentTime + .02, ...a) || 0; } catch (e) { return 0; } };

  // 依真實錄音量到的泛音比例（dB）做的音色，用均方根拉齊音量
  const WV = {
    ba: [-13.5, 0, -18, -4, -22, -15, -7.5, -9.5, -19, -11, -14, -18, -21, -26, -27, -26, -34, -35, -38, -40], bu: [0, -11, -9, -14, -22, -17, -10, -12, -14, -24, -34, -46, -38, -31, -34, -36, -31],
    hornL: [-9, -9, -9, -14, -12, -3, 0, -7, -14, -20], hornH: [-9, -10, -12, -12, -8, -3, -4, -6, -18], motor: [0, -5, -3, -9, -6, -12, -13, -16, -18, -21, -24, -27], flute: [0, -15, -19, -29, -34, -42], truck: [0, -22, -13, -24, -20, -30, -26, -32],
  }, wv = {};
  const wave = k => { if (wv[k]) return wv[k]; const d = WV[k], r = new Float32Array(d.length + 1), m = new Float32Array(d.length + 1), n = Math.sqrt(d.reduce((q, x) => q + 10 ** (x / 10), 0)); d.forEach((x, i) => { r[i + 1] = 10 ** (x / 20) / n * Math.cos(i * i * .9); m[i + 1] = 10 ** (x / 20) / n * Math.sin(i * i * .9); }); return wv[k] = ac.createPeriodicWave(r, m, { disableNormalization: true }); };
  const line = (P, t, a, k = 1) => a.forEach(([d, v], i) => i ? P.linearRampToValueAtTime(v * k, t + d) : P.setValueAtTime(v * k, t));
  // 戶外的聲音：撞到對面房子再彈回來
  let st; function street() { if (!st) { st = ac.createGain(); for (const [d, g, f] of [[.083, .1, 2600], [.171, .06, 1500]]) { const D = ac.createDelay(.5), L = ac.createBiquadFilter(), G = ac.createGain(); D.delayTime.value = d; L.type = 'lowpass'; L.frequency.value = f; G.gain.value = g; st.connect(D); D.connect(L); L.connect(G); G.connect(fx); } } return st; }
  function blow(k, t, fs, gs, o = {}) { const { g = .2, s = 1, wet = .15, out = fx, far = true } = o, os = ac.createOscillator(), e = ac.createGain(), end = t + gs.at(-1)[0]; os.setPeriodicWave(wave(k)); line(os.frequency, t, fs, s); line(e.gain, t, gs, g); os.connect(e); e.connect(out); if (far) e.connect(street()); if (wet) { const w = ac.createGain(); w.gain.value = wet; e.connect(w); w.connect(verb); } os.start(t); os.stop(end + .02); return os; }

  // 叭噗：捏下去是「叭」，放開吸氣是「噗」，音高反而往上跳
  const bapu = (t, g = 1, s = 1) => {
    blow('ba', t, [[0, 590], [.02, 571], [.1, 571], [.135, 577], [.18, 588]], [[0, 0], [.008, .5], [.016, .9], [.03, 1], [.07, .97], [.11, .9], [.125, .7], [.137, .25], [.15, .04], [.165, 0]], { g: .2 * g, s, wet: .05 });
    blow('bu', t + .16, [[0, 655], [.023, 698], [.04, 706], [.07, 702], [.095, 679], [.13, 648], [.155, 676], [.18, 790]], [[0, .02], [.015, .16], [.027, .42], [.036, .7], [.048, .76], [.077, .75], [.09, .64], [.11, .44], [.125, .2], [.145, .03], [.17, 0]], { g: .2 * g, s, wet: .05 });
  };
  // 筊杯落地：兩片硬木前後腳碰到地，又脆又短，帶一點悶響
  const clack = (t, g = 1, k = 1) => { for (const [d, v] of [[0, .85], [.009, 1]]) { [[3447, .3], [3904, .34], [4340, .22], [1835, .12], [1130, .1]].forEach(([f, a]) => tone(f * k, t + d, .022, { g: a * v * g * 1.15, a: .0006, wet: .1 })); tone(310 * k, t + d, .06, { g: .09 * v * g, a: .001, to: 190 * k, wet: .05 }); hiss(t + d, .012, { f: 4000, q: 1.2, g: .3 * v * g, a: .0006 }); } };
  // 撥弦（月琴那種短短的聲音）
  const kb = {}; function pluck(f, t, g = .2) { const sr = ac.sampleRate, N = Math.round(sr / f); let b = kb[N]; if (!b) { const n = sr * 1.5 | 0; b = kb[N] = ac.createBuffer(1, n, sr); const x = b.getChannelData(0); let q = 0, sd = 7; for (let i = 0; i < N; i++) { sd = sd * 16807 % 2147483647; q += ((sd / 2147483647 * 2 - 1) - q) * .55; x[i] = q; } for (let i = N; i < n; i++) x[i] = .4965 * (x[i - N] + x[i - N + 1]); } const s = ac.createBufferSource(), e = ac.createGain(), w = ac.createGain(); s.buffer = b; s.playbackRate.value = f / (sr / (N - .5)); e.gain.value = g; w.gain.value = .3; s.connect(e); e.connect(fx); e.connect(w); w.connect(verb); s.start(t); }
  const bell = (t, f, g, d = 2.4) => [[1, 1], [1.003, .5], [2.71, .5], [5.1, .22], [8.2, .08]].forEach(([r, a], i) => tone(f * r, t, d / (1 + i * .45), { g: g * a, a: .002, wet: .5 }));

  const sfx = {
    tap: go(t => wood(t, 940, .22)),
    pick: go((t, n = 0) => wood(t, [700, 830, 940, 1120][n % 4], .26)),
    good: go(t => { ['G4', 'A4', 'B4', 'D5', 'E5', 'G5'].forEach((n, i) => marimba(hz(n), t + i * .065, .24)); tone(hz('G5'), t + .42, 1.2, { g: .12, type: 'triangle' }); tone(hz('B5'), t + .46, 1.2, { g: .09, type: 'triangle' }); tone(hz('D6'), t + .5, 1.3, { g: .07, type: 'triangle' }); }),
    bad: go(t => { marimba(311, t, .17); marimba(233, t + .17, .2); tone(117, t + .17, .5, { type: 'triangle', g: .14, to: 104 }); }),
    horn: go(t => { for (const [d, l, g] of [[0, .1, .8], [.19, .24, 1]]) for (const [k, f] of [['hornL', 472], ['hornH', 578]]) blow(k, t + d, [[0, f * .97], [.015, f], [l, f], [l + .06, f * .985]], [[0, 0], [.012, 1], [l, .95], [l + .03, .35], [l + .07, 0]], { g: .062 * g, wet: .08 }); }),
    // 三缸小發財車：起步、換檔兩次、到站放慢
    engine: go((t, d = 3) => { const lp = ac.createBiquadFilter(), am = ac.createGain(), lf = ac.createOscillator(), lg = ac.createGain(); lp.type = 'lowpass'; lp.frequency.value = 1500; am.gain.value = .8; lp.connect(am); am.connect(fx); const F = [[0, 84], [.06, 96], [.27, 186], [.31, 124], [.6, 180], [.64, 132], [.8, 158], [1, 80]], G = [[0, 0], [.05, .7], [.27, 1], [.295, .45], [.33, .9], [.6, .95], [.625, .42], [.66, .8], [.8, .7], [.93, .4], [1, 0]], T = a => a.map(([q, v]) => [q * d, v]);
      const o = blow('motor', t, T(F), T(G), { g: .1, out: lp, far: false, wet: 0 }); blow('motor', t, T(F.map(([q, f]) => [q, f / 3])), T(G), { g: .05, out: lp, far: false, wet: 0 }); lf.frequency.value = 13; lg.gain.value = 9; lf.connect(lg); lg.connect(o.detune); const l2 = ac.createGain(); l2.gain.value = .12; lf.connect(l2); l2.connect(am.gain); lf.start(t); lf.stop(t + d + .1); return d; }),
    whoosh: go(t => hiss(t, .42, { type: 'lowpass', f: 260, to: 950, g: .1, a: .2, q: .4 })),
    bwei: go(t => { for (const [d, g, k] of [[.78, 1, 1], [.84, .85, 1.07], [1.1, .5, .97], [1.17, .42, 1.05], [1.33, .22, 1.01], [1.38, .17, 1.08], [1.45, .1, 1], [1.49, .07, 1.06]]) clack(t + d, g * .62, k * (.98 + Math.random() * .04)); }),
    holy: go(t => { bell(t, 587, .14); ['G5', 'B5', 'D6'].forEach((n, i) => tone(hz(n), t + .12 + i * .09, 1.5, { g: .09, wet: .7 })); }),
    count: go((t, k = 0) => tone(hz('G4') * 2 ** ([0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24, 26][Math.min(11, k)] / 12), t, .22, { type: 'triangle', g: .17 })),
    fanfare: go((t, big = true) => { const m = big ? [['G4', 0], ['B4', .12], ['D5', .24], ['G5', .36], ['E5', .6], ['G5', .78], ['B5', .96]] : [['G4', 0], ['B4', .16], ['A4', .34], ['G4', .52]]; m.forEach(([n, d]) => { marimba(hz(n), t + d, .28); tone(hz(n), t + d, .5, { type: 'triangle', g: .11 }); }); if (big) { for (const n of ['G4', 'B4', 'D5', 'G5']) tone(hz(n), t + 1.14, 1.8, { type: 'triangle', g: .09, wet: .7 });
      // 煙火：咻上去、砰、幾點劈啪
      for (let i = 0; i < 4; i++) { const q = t + 1.1 + i * .34; tone(520 + i * 90, q, .3, { g: .022, a: .05, to: 1700 + i * 150, wet: .4 }); tone(150, q + .3, .32, { g: .3, a: .002, to: 48, wet: .5 }); hiss(q + .3, .12, { type: 'lowpass', f: 900, to: 200, g: .2, q: .4, a: .002 }); for (let j = 0; j < 7; j++) tone(2200 + Math.random() * 1900, q + .36 + Math.random() * .4, .025, { g: .035, a: .001, wet: .4 }); } } }),
  };

  // ---- 聽音樂的題目：旋律都是公版曲。n 是主旋律，b 是伴奏，R 是休息
  let spk; const speaker = () => { if (!spk) { const h = ac.createBiquadFilter(), p = ac.createBiquadFilter(), l = ac.createBiquadFilter(); h.type = 'highpass'; h.frequency.value = 480; p.type = 'peaking'; p.frequency.value = 2420; p.Q.value = 2.6; p.gain.value = 14; l.type = 'lowpass'; l.frequency.value = 3300; h.connect(p); p.connect(l); l.connect(fx); l.connect(street()); spk = h; } return spk; };
  const TUNES = {
    // 洞簫吹旋律、月琴撥伴奏
    bangchhunhong: { q: 60 / 76, n: 'G4:1.5 G4:.5 A4:1 C5:1 D5:1 C5:.5 D5:.5 E5:2 G5:1.5 E5:.5 E5:.5 D5:.5 C5:1 D5:3', b: 'C4:1 E4:1 A4:1 E4:1 D4:1 G4:1 C4:1 G4:1 C4:1 G4:1 A4:1 E4:1 G4:1 D4:1 G4:1',
      v: (f, t, d) => { const o = blow('flute', t, [[0, f * .985], [.05, f], [d, f]], [[0, 0], [.05, .8], [.16, 1], [Math.max(.2, d * .8), .85], [d, .5], [d + .12, 0]], { g: .17, wet: .55, far: false }); if (d > .6) { const l = ac.createOscillator(), g = ac.createGain(); l.frequency.value = 5.1; g.gain.setValueAtTime(0, t + .22); g.gain.linearRampToValueAtTime(15, t + .6); l.connect(g); g.connect(o.detune); l.start(t); l.stop(t + d + .15); } hiss(t, .07, { f: f * 3, q: 2, g: .018, a: .01 }); }, w: (f, t) => pluck(f, t, .34) },
    // 學校鐘聲：西敏寺鐘聲的後兩句，從走廊的擴音器出來
    bell: { q: .62, n: 'A4:1 F4:1 G4:1 C4:2 C4:1 G4:1 A4:1 F4:2.6', b: 'R:10.6',
      v: (f, t, d) => { for (const [m, a, l] of [[1, .2, 2.3], [2, .11, 1.5], [3, .05, .9], [4.2, .035, .5], [5.4, .02, .3]]) tone(f * m, t, l, { g: a, a: .004, wet: .35 }); tone(f * 1.003, t, 2, { g: .08, a: .004, wet: .35 }); } , w: () => { } },
    // 垃圾車：車頂喇叭筒放出來的電子音，速度和音高照真車
    elise: { q: .458, k: 1.614, n: 'E5:.5 D#5:.5 E5:.5 D#5:.5 E5:.5 B4:.5 D5:.5 C5:.5 A4:1.5 C4:.5 E4:.5 A4:.5 B4:1.5 E4:.5 G#4:.5 B4:.5 C5:1.5 E4:.5 E5:.5 D#5:.5 E5:.5 D#5:.5 E5:.5 B4:.5 D5:.5 C5:.5 A4:2', b: 'R:4 A2:.5 E3:.5 A3:.5 R:1.5 E2:.5 E3:.5 G#3:.5 R:1.5 A2:.5 E3:.5 A3:.5 R:4.5 A2:.5 E3:.5 A3:.5',
      v: (f, t, d) => tone(f, t, d + .5, { pw: 'truck', g: .13, a: .006, wet: .03, out: speaker() }), w: (f, t) => tone(f, t, .6, { pw: 'truck', g: .08, a: .006, wet: 0, out: speaker() }) },
  };
  const tune = go((t, id) => {
    // 兩聲兩聲按，車子越來越近
    if (id === 'bapu') { [[0, .72, .995], [.43, .76, 1], [1.2, .95, 1.004], [1.64, 1, .998]].forEach(([d, g, s]) => bapu(t + d, g, s)); duck(2.6, .03); return 2.4; }
    // 擲筊：丟兩次，第二次彈得久一點
    if (id === 'jiao') { for (const [q, g, n] of [[.1, .62, 6], [1.5, .68, 8]]) [[0, 1, 1], [.06, .85, 1.07], [.32, .5, .97], [.39, .42, 1.05], [.55, .22, 1.01], [.6, .17, 1.08], [.67, .1, 1], [.71, .07, 1.06]].slice(0, n).forEach(([d, a, k]) => clack(t + q + d, a * g, k)); duck(2.8, .03); return 2.5; }
    const S = TUNES[id]; if (!S) return 0; let end = 0; for (const [m, v] of [[S.n, S.v], [S.b, S.w]]) { let c = t + .15; for (const s of m.split(' ')) { const [n, d] = s.split(':'), l = d * S.q; if (n !== 'R') v(hz(n) * (S.k || 1), c, l); c += l; } end = Math.max(end, c); } duck(end - t + .2); return end - t;
  });

  document.addEventListener('visibilitychange', () => { if (!ac) return; document.hidden ? ac.suspend().catch(() => { }) : ac.resume().catch(() => { }); });
  return { unlock, music, toggle, duck, tune, ...sfx, get on() { return on; }, get state() { return { ac: ac?.state, loaded: Object.keys(playing), mix }; } };
})();
