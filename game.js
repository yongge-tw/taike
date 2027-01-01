/* 遊戲流程：抽題、出題、擲筊、計分、結算 */
(() => {
  const $ = id => document.getElementById(id), el = (t, c, h) => { const e = document.createElement(t); if (c) e.className = c; if (h != null) e.textContent = h; return e; };
  const pick = a => a[Math.random() * a.length | 0], wait = ms => new Promise(r => setTimeout(r, ms)), L4 = 'ABCD', QS = {}; QUESTIONS.forEach(q => QS[q.id] = q);
  const nameOf = a => Array.isArray(a) ? a[0] : a, CH = 'https://www.youtube.com/channel/UC6RNJKLejEJuLN87pGBH89w';
  let has3d = false, face = {};

  // ---- 介面的木紋、黑板、黏土質感：開場時畫一次，當成底圖
  (() => {
    let sd = 7; const r = () => (sd = (sd * 16807) % 2147483647) / 2147483647, TAU = Math.PI * 2;
    const tx = (name, w, h, f) => { try { const c = el('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); document.documentElement.style.setProperty(name, `url(${c.toDataURL('image/jpeg', .86)})`); } catch (e) { } };
    tx('--woodt', 720, 640, (g, W, H) => {
      g.fillStyle = '#9a5c33'; g.fillRect(0, 0, W, H); const knots = [[190, 130, 26], [560, 420, 34], [90, 540, 18]], P = [1, 2, 3].map(() => r() * TAU);
      const at = (x, y) => { let d = Math.sin(x / W * TAU + P[0] + y * .008) * 7 + Math.sin(x / W * TAU * 2 + P[1] + y * .02) * 3.5 + Math.sin(x / W * TAU * 5 + P[2]) * 1; for (const [kx, ky, k] of knots) { const q = y - ky, e = Math.exp(-((x - kx) ** 2) / (k * k * 9)); d += Math.sign(q || 1) * k * .8 * e * Math.exp(-Math.abs(q) / (k * 2.2)); } return d; };
      for (let i = 0; i < 46; i++) { const y = r() * H, h = 8 + r() * 34; g.fillStyle = r() > .5 ? `rgba(66,30,12,${.03 + r() * .06})` : `rgba(226,160,98,${.03 + r() * .07})`; for (const o of [0, H, -H]) { g.beginPath(); for (let x = 0; x <= W; x += 12) g.lineTo(x, y + o + at(x, y)); for (let x = W; x >= 0; x -= 12) g.lineTo(x, y + o + h + at(x, y + h)); g.fill(); } }
      for (let i = 0; i < 330; i++) { const y = r() * H, dk = r() > .36; g.strokeStyle = dk ? `rgba(52,22,8,${.06 + r() * .2})` : `rgba(240,184,122,${.05 + r() * .13})`; g.lineWidth = .5 + r() * (dk ? 1.5 : 2); for (const o of [0, H, -H]) { g.beginPath(); for (let x = 0; x <= W; x += 10) g.lineTo(x, y + o + at(x, y)); g.stroke(); } }
      for (const [x, y, k] of knots) for (let i = 6; i > 0; i--) { g.fillStyle = `rgba(48,20,8,${.12 + (6 - i) * .035})`; g.beginPath(); g.ellipse(x, y, k * i / 7, k * i / 13, 0, 0, TAU); g.fill(); }
      for (let i = 0; i < 1500; i++) { g.fillStyle = `rgba(40,16,6,${.06 + r() * .2})`; g.fillRect(r() * W, r() * H, 3 + r() * 15, .7 + r() * .7); }
    });
    tx('--slatet', 560, 560, (g, W, H) => {
      g.fillStyle = '#26593f'; g.fillRect(0, 0, W, H); g.lineCap = 'round';
      for (let i = 0; i < 44; i++) { const x = r() * W, y = r() * H, a = -.4 + r() * .5, l = 90 + r() * 230; g.strokeStyle = r() > .25 ? `rgba(228,242,228,${.007 + r() * .02})` : `rgba(8,32,20,${.02 + r() * .04})`; g.lineWidth = 24 + r() * 34; for (const ox of [0, W, -W]) for (const oy of [0, H, -H]) { g.beginPath(); g.moveTo(x + ox, y + oy); g.quadraticCurveTo(x + ox + Math.cos(a) * l * .5, y + oy + Math.sin(a) * l * .5 - 20, x + ox + Math.cos(a) * l, y + oy + Math.sin(a) * l); g.stroke(); } }
      for (let i = 0; i < 5200; i++) { g.fillStyle = r() > .4 ? `rgba(240,250,238,${r() * .075})` : `rgba(4,24,14,${r() * .13})`; g.fillRect(r() * W, r() * H, .8 + r() * 1.4, .8 + r() * 1.4); }
    });
    tx('--clayt', 300, 300, (g, W, H) => {
      g.fillStyle = '#fff'; g.fillRect(0, 0, W, H); for (let i = 0; i < 70; i++) { const x = r() * W, y = r() * H, k = 14 + r() * 40; for (const ox of [0, W, -W]) for (const oy of [0, H, -H]) { const q = g.createRadialGradient(x + ox, y + oy, 0, x + ox, y + oy, k); q.addColorStop(0, `rgba(150,104,58,${.02 + r() * .045})`); q.addColorStop(1, 'rgba(150,104,58,0)'); g.fillStyle = q; g.fillRect(x + ox - k, y + oy - k, k * 2, k * 2); } }
      for (let i = 0; i < 2600; i++) { g.fillStyle = `rgba(120,80,44,${r() * .075})`; g.fillRect(r() * W, r() * H, 1 + r(), 1 + r()); }
    });
  })();

  // ---- 存檔（存不了就只記在這一頁）
  const KEY = 'taike-index-v1', save = Object.assign({ seen: {}, first: {}, best: 0, runs: 0, sound: true, run: null }, (() => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { return {}; } })());
  const keep = () => { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch (e) { } };

  // ---- 抽題：每趟 12 題、難度和類別固定，剛好 100 分；沒看過的題優先
  const PLAN = ['吃喝1 吃喝2 地理1 地理2 地理3 歷史1 歷史2 歷史3 生活1 生活2 文化2 文化3', '吃喝1 吃喝2 地理1 地理2 地理3 歷史2 歷史3 生活1 生活2 文化1 文化2 文化3'].map(s => s.split(' '));
  function shuffle(a) { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; }
  const cells = {}; QUESTIONS.forEach(q => (cells[q.cat + q.lv] ||= []).push(q));
  function draw(seen, n) {
    const plan = PLAN[n % 2]; let best, bc = 1e9;
    for (let k = 0; k < 320; k++) {
      const slots = shuffle(plan), used = new Set, qs = []; let c = 0;
      for (let i = 0; i < 12; i++) {
        let b, bs = 1e9; for (const q of cells[slots[i]]) { if (used.has(q.id) || (q.st !== i && q.st !== -1)) continue; const s = (seen[q.id] || 0) * 40 + (q.st === -1 ? 3 : 0) + Math.random() * 6; if (s < bs) bs = s, b = q; }
        if (!b) { c = 1e9; break; } used.add(b.id); qs.push(b); c += bs; if (i && b.lv === 3 && qs[i - 1].lv === 3) c += 30; if (i && b.cat === qs[i - 1].cat) c += 12;
      }
      if (c >= 1e9) continue; if (qs[0].lv !== 1) c += 40; if (qs[11].lv === 1) c += 8;
      const ty = t => qs.filter(q => q.type === t).length, sp = [ty('map'), ty('order'), ty('sound')]; c += sp.reduce((s, x, i) => s + (x === 0 ? 16 : x > (i ? 1 : 2) ? 25 : 0), 0);
      if (c < bc) bc = c, best = qs;
    }
    return best;
  }
  const newRun = () => ({ qs: draw(save.seen, save.runs).map(q => ({ id: q.id, o: shuffle([0, 1, 2, 3]) })), i: 0, log: [], bwei: 3, t: Date.now() });

  // ---- 角色台詞
  const WHO = { 吃喝: 'asang', 地理: 'ming', 歷史: 'azu', 生活: 'biao', 文化: 'yong' }, NAME = { yong: '勇哥', ming: '阿明', biao: '表舅', asang: '阿桑', azu: '阿祖' };
  const SAY = {
    asang: { ask: ['來，阿桑考你一題。', '這題我巷口阿婆都會。', '吃飽沒？吃飽來答題。', '菜市場走一圈就會的啦。'], good: ['哎喲，巷仔內的喔！', '這個有在買菜。', '讚，蔥多送你一把。'], bad: ['哎喲喂，我拖鞋勒？', '沒關係，阿桑也記錯過。', '站過來，我講給你聽。'] },
    ming: { ask: ['欸，這題我好像會。', '你先答，我看一下。', '老師有教，我那天睡著了。', '等一下，我導航還沒開。'], good: ['你怎麼會！', '我剛剛也是要選這個啦。', '罩我，下一題也要。'], bad: ['呃，我也選錯。', '還好有人陪我。', '這題不算啦……算喔？'] },
    azu: { ask: ['這件事，阿祖親眼看過。', '少年的，坐好聽我問。', '我那個年代沒手機，都記在頭殼。', '我講古，你來答。'], good: ['有讀冊。', '阿祖欣慰。', '少年的，有出脫。'], bad: ['阿祖晚上要去找你了。', '免驚，聽完就會了。', '回去問你阿公啦。'] },
    biao: { ask: ['表舅跟你講，這題穩的。', '這題我賭一杯珍奶。', '我有研究過，你先講。', '群組有人傳答案，我沒敢信。'], good: ['跟我想的一樣。', '早就跟你講了吧。', '這個要截圖傳群組。'], bad: ['群組傳錯了，我也信了。', '我本來要提醒你的。', '這題出得有點難啦。'] },
    yong: { ask: ['大聲公拿好，這題我來問。', '茶先放著，這題聽清楚。', '來，勇哥考你一題。', '這題答對，茶我請。'], good: ['漂亮！茶倒給你。', '這個在地的！', '對啦，就是這樣。'], bad: ['差一點，聽我講。', '記起來就是你的了。', '茶喝一口，再來。'] },
  };
  const line = (() => { const last = {}; return (w, k) => { const a = SAY[w][k]; let s; do s = pick(a); while (s === last[w + k] && a.length > 1); return last[w + k] = s; }; })();
  const RANK = [[100, '活土地公', '滿分。土地公看到你，都要起來讓位。'], [90, '里長伯等級', '整條街大小事，問你就好。'], [75, '在地老台客', '走到哪裡，都有人跟你點頭。'], [60, '巷口熟客', '老闆看到你，不用問就先切滷蛋。'], [40, '半糖少冰', '台灣味有了，再濃一點更好喝。'], [20, '剛下飛機', '行李先放著，出門走走。'], [-1, '迷路觀光客', '來，上車，勇哥帶你再繞一圈。']];
  const KOL = { 吃喝: '#f2a33a', 地理: '#6cc4e0', 歷史: '#e9776c', 生活: '#8ccb62', 文化: '#f0a6c4' };

  // ---- 版面：告訴 3D 世界哪一塊畫面是空的
  const card = $('card'), W3 = fn => { if (has3d) return fn(); };
  function measure() {
    if (!has3d) return; const W = innerWidth, H = innerHeight, land = W / H >= .95, r = !card.hidden && card.getBoundingClientRect(), s = !$('start').hidden && $('start').getBoundingClientRect(), top = $('sign').hidden ? 6 : $('road').hidden || !$('road').offsetHeight ? 58 : 80;
    let f = { x: 0, y: top, w: W, h: H - top }; if (r && land) f = { x: 0, y: top * .6, w: r.left, h: H - top * .6 }; else if (r) f = { x: 0, y: top, w: W, h: Math.max(120, r.top - 22 - top) }; else if (s) f = { x: 0, y: 4, w: W, h: H - s.height * .92 }; World.setFree(f);
  }
  new ResizeObserver(measure).observe(card); addEventListener('resize', () => { W3(() => World.resize()); measure(); });
  const show = (id, v) => { $(id).hidden = !v; if (id === 'card') document.body.classList.toggle('playing', v); if (id === 'sign') document.body.classList.toggle('trip', v); };
  async function wipe(mid) { const w = $('wipe'); w.className = ''; void w.offsetWidth; Sound.whoosh(); w.className = 'in'; await wait(380); await mid(); await wait(60); w.className = 'outt'; await wait(400); w.className = ''; }
  const speak = s => { $('live').textContent = s; };
  function hud(run) { const i = run.i, s = STATIONS[i]; $('sno').textContent = i + 1; $('sname').textContent = s.name; $('ssub').textContent = s.sub; $('pts').textContent = run.log.reduce((a, l) => a + l.p, 0); [...$('road').children].forEach((d, k) => d.className = k < run.log.length ? (run.log[k].p === run.log[k].m ? 'ok' : run.log[k].p ? 'half' : 'no') : k === i ? 'now' : ''); }

  // ---- 題卡
  const ICON = { play: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M7 4.5v15l12-7.5z"/></svg>', bwei: '<svg viewBox="0 0 34 24" aria-hidden="true"><path d="M2 15C3 5 13 2 16 6c-5 1-7 6-6 12-4 2-8 1-8-3z" fill="#d2332a"/><path d="M32 9c-1 10-11 13-14 9 5-1 7-6 6-12 4-2 8-1 8 3z" fill="#b3241d"/></svg>' };
  let key = null;    // 鍵盤目前能做的事
  function frame(big) { card.className = 'board' + (big ? ' big' : ''); card.replaceChildren(); card.scrollTop = 0; const h = el('div', 'host'), im = el('img'), b = el('p', 'bubble'); h.append(im, b); const s = el('div', 'slate'), t = el('div', 'tray'); card.append(h, s, t); return { s, t, say(w, x) { im.hidden = !face[w]; if (face[w]) im.src = face[w]; im.alt = NAME[w]; b.textContent = x; } }; }

  function ask(run) {
    const i = run.i, slot = run.qs[i], q = QS[slot.id], who = WHO[q.cat], max = POINTS[q.lv], type = q.type || 'pick', F = frame(), out = new Set; let hinted = false, busy = false;
    F.say(who, line(who, 'ask')); const tag = el('p', 'tag'); tag.append(el('b', '', q.cat), el('span', '', ['', '暖身題', '普通題', '巷仔內等級'][q.lv]), el('span', '', `答對 +${max}`)); const h = el('h2', 'q', q.q); h.tabIndex = -1; F.s.append(tag, h);
    let stop; const box = el('div', 'opts' + (type === 'map' ? ' map' : ''));
    if (type === 'sound') { const p = el('button', 'play'); p.innerHTML = ICON.play + '<span>放給我聽</span><span class="bars">' + '<i></i>'.repeat(7) + '</span>'; const go = () => { Sound.unlock(); if (!Sound.on) { p.children[1].textContent = '聲音是關的，先開右上角喇叭'; return; } const d = Sound.tune(q.tune); if (!d) return; p.classList.add('on'); p.children[1].textContent = '再聽一次'; p.disabled = true; clearTimeout(stop); stop = setTimeout(() => { p.classList.remove('on'); p.disabled = false; }, d * 1000); }; p.onclick = go; F.s.append(p); setTimeout(() => card.contains(p) && go(), 900); }
    const btn = slot.o.map((oi, k) => { const b = el('button', 'opt'), n = nameOf(q.a[oi]); b.append(el('i', '', L4[k])); if (type !== 'map') b.append(el('span', '', n)); else b.setAttribute('aria-label', '旗子 ' + L4[k]); b.onclick = () => choose(k); box.append(b); return b; }); F.s.append(box);
    const right = slot.o.indexOf(0); let order = [], sub;
    if (type === 'map') { const pos = slot.o.map(oi => q.a[oi]); if (has3d) { World.mapOn(pos); World.onTap = k => k >= 0 && !out.has(k) && choose(k); } else btn.forEach((b, k) => { b.append(el('span', '', `北緯 ${pos[k][2].toFixed(1)}、東經 ${pos[k][1].toFixed(1)}`)); }); }
    const bw = el('button', 'btn alt bwei'); bw.innerHTML = ICON.bwei; bw.append(el('span', '', `擲筊 剩 ${run.bwei} 次`)); bw.disabled = run.bwei < 1; bw.title = '問土地公，刪掉錯的答案；用了提示，答對拿一半分數';
    if (type === 'order') { sub = el('button', 'btn grow', '照順序點四個'); sub.disabled = true; F.t.append(sub); } else { const tip = el('small', 'note', '問土地公刪答案，答對拿一半'); tip.style.cssText = 'margin:0;color:#fff2dc;font-size:14px;line-height:1.35'; F.t.append(bw, tip); }

    return new Promise(done => {
      let over = false;
      choose = k => {
        if (over || busy || out.has(k)) return;
        if (type === 'order') { const at = order.indexOf(k); if (at >= 0) order.splice(at); else if (order.length < 4) order.push(k); Sound.pick(order.length); btn.forEach((b, n) => { const p = order.indexOf(n); b.classList.toggle('pickd', p >= 0); b.firstChild.textContent = p >= 0 ? p + 1 : L4[n]; }); sub.disabled = order.length < 4; sub.textContent = order.length < 4 ? `還要選 ${4 - order.length} 個` : '排好了，就這樣'; return; }
        finish(k === right, k);
      };
      if (sub) sub.onclick = () => finish(order.every((k, n) => slot.o[k] === n));
      bw.onclick = async () => {
        if (busy || over || run.bwei < 1) return; busy = true; run.bwei--; hinted = true; bw.disabled = true; bw.lastChild.textContent = '等一下…'; Sound.unlock(); Sound.bwei();
        const f = [Math.random() < .5, Math.random() < .5]; if (has3d) await World.throwBwei(f); else await wait(1500);
        const kind = f[0] !== f[1] ? '聖筊' : f[0] ? '笑筊' : '陰筊', n = { 聖筊: 2, 笑筊: 1, 陰筊: 0 }[kind]; if (n) Sound.holy(); else { Sound.bad(); hinted = btn.some(b => b.classList.contains('out')); }
        for (const k of shuffle([0, 1, 2, 3].filter(k => k !== right && !out.has(k))).slice(0, n)) { out.add(k); btn[k].classList.add('out'); btn[k].disabled = true; if (type === 'map') W3(() => World.mapHide(k)); }
        toast(kind + '！', n === 2 ? '土地公刪掉兩個錯的' : n ? '土地公笑一笑，只刪一個' : '土地公不講，這題不扣分'); await wait(1500); W3(() => World.hideBwei()); show('toast', false); bw.lastChild.textContent = `擲筊 剩 ${run.bwei} 次`; bw.disabled = run.bwei < 1 || out.size >= 2; busy = false; keep();
      };
      const finish = (ok, k) => {
        if (over) return; over = true; clearTimeout(stop); const p = ok ? (hinted ? max / 2 : max) : 0; run.log.push({ id: q.id, ok, p, m: max, a: type === 'order' ? order.map(n => nameOf(q.a[slot.o[n]])).join(' → ') : nameOf(q.a[slot.o[k]]) });
        save.seen[q.id] = (save.seen[q.id] || 0) + 1; if (!save.first[q.id]) save.first[q.id] = [p, max]; W3(() => { World.onTap = null; World.react(ok); if (type === 'map') World.mapMark(right, k); });
        ok ? Sound.good() : Sound.bad(); F.say(who, line(who, ok ? 'good' : 'bad')); card.classList.add('done'); h.scrollIntoView({ block: 'nearest' });
        btn.forEach((b, n) => { b.disabled = true; const r = type === 'order' ? slot.o[n] : -1; if (type === 'order') { b.style.order = r; b.firstChild.textContent = r + 1; b.classList.add('yes'); b.classList.remove('pickd'); return; } b.classList.add(n === right ? 'yes' : n === k ? 'nope' : type === 'map' ? 'x' : 'gone'); b.classList.remove('out'); if (type === 'map' && !b.children[1]) b.append(el('span', '', nameOf(q.a[slot.o[n]]))); });
        const why = el('div', 'why'), st = el('strong', ok ? '' : 'miss', ok ? `答對了 +${p}${streak(run)}` : type === 'order' ? '順序是這樣才對' : `是「${nameOf(q.a[0])}」`); why.append(st, el('span', '', q.why)); F.s.append(why); speak(st.textContent + '。' + q.why);
        const next = el('button', 'btn grow', i < 11 ? (i === 5 ? '回茶行喝口茶' : `開車去${STATIONS[i + 1].name}`) : '回茶行看成績'); F.t.replaceChildren(next); run.i++; save.run = run; keep(); hud({ ...run, i: Math.min(i, 11) }); key = { enter: () => next.click() };
        next.onclick = () => { key = null; Sound.tap(); if (type === 'map') W3(() => World.mapOff(false)); done(); }; setTimeout(() => { next.focus({ preventScroll: true }); why.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); }, 60);
      };
      key = { num: k => choose(k), enter: () => type === 'order' && !sub.disabled && sub.click() }; h.focus({ preventScroll: true });
    });
  }
  let choose = () => { };
  const streak = run => { let n = 0; for (let k = run.log.length - 1; k >= 0 && run.log[k].ok; k--) n++; return n >= 3 ? `，連對 ${n} 題` : ''; };
  function toast(a, b) { const t = $('toast'); t.hidden = true; void t.offsetWidth; t.replaceChildren(el('b', '', a), el('span', '', b)); t.hidden = false; speak(a + b); }

  // ---- 一趟環島
  async function travel(run) {
    show('start', false); show('sign', true); show('chip', true); show('road', true); $('road').replaceChildren(...Array.from({ length: 12 }, () => el('i')));
    let from = null;
    while (run.i < 12) {
      const i = run.i; if (from === null) { await wipe(() => { show('card', false); hud(run); W3(() => World.goStation(i)); measure(); Sound.music(has3d ? World.night : 0); }); Sound.horn(); }
      else { show('card', false); hud(run); $('dname').textContent = STATIONS[i].name; show('drive', has3d); measure(); W3(() => World.mapOff(false)); const go = W3(() => World.driveTo(i, from)); Sound.horn(); Sound.engine(3.4); Sound.music(has3d ? World.night : 0); W3(() => { World.onTap = () => World.skip(); }); key = { enter: () => World.skip() }; await go; key = null; W3(() => { World.onTap = null; }); show('drive', false); }
      W3(() => World.ask(i, WHO[QS[run.qs[i].id].cat])); const a = ask(run); show('card', true); measure(); await a; from = i;
      if (i === 5) { await half(run); from = null; }
    }
    await result(run);
  }
  $('drive').onclick = () => W3(() => World.skip());

  async function half(run) {
    const ok = run.log.filter(l => l.ok).length, pts = run.log.reduce((a, l) => a + l.p, 0), gift = run.bwei < 3; let go;
    await wipe(() => { const F = frame(); F.say('yong', ok >= 5 ? '不簡單，這杯好茶給你。' : ok >= 3 ? '不錯喔，先喝口茶。' : '別急，茶喝完運氣就來。'); F.s.append(el('p', 'rank', '勇哥茶行，中場休息'), el('p', 'say', `前六站答對 ${ok} 題，目前 ${pts} 分。`)); if (gift) { run.bwei++; F.s.append(el('p', 'note', '阿祖去幫你跟土地公講了一聲，多送你一次擲筊。')); } else F.s.append(el('p', 'note', '三次擲筊都還留著，下半場不會的就拿來用。')); go = el('button', 'btn grow', `喝完了，往${STATIONS[6].name}出發`); F.t.append(go); show('card', true); W3(() => World.half()); measure(); }); keep();
    await new Promise(r => { go.onclick = () => { key = null; Sound.tap(); r(); }; key = { enter: () => go.click() }; go.focus({ preventScroll: true }); });
  }

  // ---- 結算
  const sum = (a, k) => a.reduce((s, x) => s + x[k], 0);
  function total() { const v = Object.entries(save.first).filter(([id]) => QS[id]).map(x => x[1]), w = v.reduce((s, x) => s + x[1], 0), g = v.reduce((s, x) => s + x[0], 0), p = w ? g / w : 0, n = w * w / (v.reduce((s, x) => s + x[1] ** 2, 0) || 1); return { n: v.length, p: Math.round(p * 100), e: Math.max(1, Math.round(Math.sqrt(Math.max(p * (1 - p), .04) / (n || 1)) * 100)) }; }
  async function result(run) {
    const pts = sum(run.log, 'p'), rk = RANK.find(r => pts >= r[0]), best = pts > save.best; save.best = Math.max(save.best, pts); save.runs++; save.run = null; keep();
    const cats = CATS.map(c => { const l = run.log.filter(x => QS[x.id].cat === c); return [c, Math.round(sum(l, 'p') / (sum(l, 'm') || 1) * 100)]; }), T = total(), wrong = run.log.filter(l => !l.ok), hi = [...cats].sort((a, b) => b[1] - a[1]);
    await wipe(() => { show('card', false); show('sign', false); show('chip', false); show('road', false); W3(() => World.result(0)); measure(); Sound.music(0); });
    const F = frame(true); F.say('yong', pts >= 75 ? '坐，這泡是自己要喝的。' : pts >= 45 ? '不錯，茶喝完再跑一趟。' : '免煩惱，多跑幾趟就熟了。');
    const a = el('p', 'tag'); a.append(el('b', '', best && save.runs > 1 ? '新紀錄' : '測出來了'), el('span', '', `答對 ${run.log.filter(l => l.ok).length} 題，共 12 題`)); F.s.append(a); if (!has3d) F.s.append(el('p', 'rank', `台客指數 ${pts}`)); F.s.append(el('p', 'rank', rk[1]), el('p', 'say', rk[2]));
    const g = el('div', 'bar5'); cats.forEach(([c, v]) => { const u = el('u'), i = el('i'); i.style.cssText = `--k:${KOL[c]};--w:${v}%`; u.append(i); g.append(el('span', '', c), u, el('em', '', v + '%')); }); F.s.append(g);
    const n = el('p', 'note'); if (hi[0][1] - hi[4][1] >= 25) n.append(`「${hi[0][0]}」最拿手，「${hi[4][0]}」可以再補一補。`, el('br')); n.append('累計指數 ', el('b', '', String(T.p)), `，從你看過的 ${T.n} 題算出來，誤差大約 ±${T.e}。每趟會先出沒看過的題，玩越多趟越準。全部用猜的，平均大約 25 分。`); F.s.append(n);
    if (wrong.length) { const d = el('details'), o = el('ol'); d.className = 'miss'; d.append(el('summary', '', `看錯的 ${wrong.length} 題`), o); wrong.forEach(l => { const q = QS[l.id], li = el('li'), s = el('s', '', l.a), m = el('mark', '', q.type === 'order' ? q.a.map(nameOf).join(' → ') : nameOf(q.a[0])); li.append(el('b', '', q.q), el('br'), '你選 ', s, '，答案是 ', m, '。', el('br'), q.why); o.append(li); }); F.s.append(d); }
    const act = el('div', 'acts'), B = (t, c, f) => { const b = el('button', 'btn ' + c, t); b.onclick = f; act.append(b); return b; }; const again = B('再環島一趟', '', () => { key = null; Sound.tap(); travel(save.run = newRun()); }); B('存成績圖', 'alt', () => picture(run, pts, rk, cats)); const cp = B('複製成績', 'alt', async () => { const s = `我的台客指數 ${pts} 分，稱號「${rk[1]}」。\n${cats.map(c => c[0] + ' ' + c[1] + '%').join('｜')}\n勇哥大聲公特輯「測測您的台客指數」，換你來測。${!/^https:/.test(location.href) ? '' : '\n' + location.href.split(/[?#]/)[0]}`; cp.textContent = await copy(s) ? '複製好了' : '複製不了，請截圖'; setTimeout(() => cp.textContent = '複製成績', 2200); }); const yt = el('a', 'btn alt', '去看勇哥頻道'); yt.href = CH; yt.target = '_blank'; yt.rel = 'noopener'; act.append(yt); F.t.append(act);
    // 分數用黏土數字往上跳
    if (has3d) { const S = 11; for (let k = 1; k <= S; k++) { World.score(Math.round(pts * (1 - (1 - k / S) ** 2))); Sound.count(Math.round(k * pts / 100)); await wait(70 + k * 9); } World.result(pts, true); }
    Sound.fanfare(pts >= 40); show('card', true); measure(); speak(`台客指數 ${pts} 分，${rk[1]}。${rk[2]}`); again.focus({ preventScroll: true }); F.s.scrollTop = 0;
  }
  async function copy(s) { try { await navigator.clipboard.writeText(s); return true; } catch (e) { } try { const t = el('textarea'); t.value = s; t.style.cssText = 'position:fixed;opacity:0'; document.body.append(t); t.select(); const ok = document.execCommand('copy'); t.remove(); return ok; } catch (e) { return false; } }

  // ---- 成績圖：一張環島車票
  async function picture(run, pts, rk, cats) {
    await document.fonts.load('900 40px "TW Round"', '台'); const c = el('canvas'), g = c.getContext('2d'), W = c.width = 1080, H = c.height = 1440, f = (w, s) => g.font = `${w} ${s}px "TW Round",sans-serif`, rr = (x, y, w, h, r) => { g.beginPath(); g.roundRect ? g.roundRect(x, y, w, h, r) : g.rect(x, y, w, h); };
    const stripe = (y, h) => { const C = ['#d8322a', '#f6ead2', '#1f63b0', '#f6ead2', '#58a03e', '#f6ead2'], S = [34, 9, 34, 9, 34, 9]; for (let x = 0, k = 0; x < W; x += S[k % 6], k++) { g.fillStyle = C[k % 6]; g.fillRect(x, y, S[k % 6] + 1, h); } };
    { const q = g.createLinearGradient(0, 660, 0, H); q.addColorStop(0, '#fff5e0'); q.addColorStop(1, '#fbe6c0'); g.fillStyle = q; g.fillRect(0, 0, W, H); for (let i = 0; i < 9000; i++) { g.fillStyle = `rgba(122,74,34,${Math.random() * .07})`; g.fillRect(Math.random() * W, 660 + Math.random() * 780, 1 + Math.random() * 3, 1 + Math.random() * 1.5); } } const ph = 660; if (has3d) g.drawImage(World.snap(1080, ph), 0, 0); else { g.fillStyle = '#22573f'; g.fillRect(0, 0, W, ph); g.fillStyle = '#f8d873'; g.textAlign = 'center'; f(900, 330); g.fillText(pts, W / 2, 440); } stripe(ph, 44);
    g.textBaseline = 'alphabetic'; g.textAlign = 'left'; g.fillStyle = '#7a4a2a'; f(700, 36); g.fillText('台客指數', 64, 790); g.fillStyle = '#d2332a'; f(900, 190); g.fillText(pts, 56, 958); const w = g.measureText(pts).width; g.fillStyle = '#2c211b'; f(900, 78); g.fillText(rk[1], 56 + w + 44, 872); f(600, 35); const t = rk[2]; let y = 926, x0 = 56 + w + 46, ln = ''; for (const ch of t) { if (g.measureText(ln + ch).width > W - 60 - x0) { g.fillText(ln, x0, y); y += 46; ln = ''; } ln += ch; } g.fillText(ln, x0, y);
    g.setLineDash([16, 13]); g.lineWidth = 5; g.strokeStyle = '#c9a677'; g.beginPath(); g.moveTo(40, 1012); g.lineTo(W - 40, 1012); g.stroke(); g.setLineDash([]); g.fillStyle = '#3a2418'; for (const x of [0, W]) { g.beginPath(); g.arc(x, 1012, 27, 0, 7); g.fill(); }
    cats.forEach(([n, v], i) => { const yy = 1052 + i * 53; g.fillStyle = '#2c211b'; f(800, 36); g.textAlign = 'left'; g.fillText(n, 64, yy + 31); g.fillStyle = '#e8d2a8'; rr(160, yy + 3, 720, 32, 16); g.fill(); if (v) { g.fillStyle = { 吃喝: '#e8892a', 地理: '#2f8fc4', 歷史: '#cf4a3d', 生活: '#58a03e', 文化: '#d3679a' }[n]; rr(160, yy + 3, Math.max(32, 7.2 * v), 32, 16); g.fill(); const q = g.createLinearGradient(0, yy + 3, 0, yy + 35); q.addColorStop(0, '#ffffff66'); q.addColorStop(.5, '#ffffff00'); q.addColorStop(1, '#00000026'); g.fillStyle = q; g.fill(); } g.fillStyle = '#2c211b'; g.textAlign = 'right'; g.fillText(v + '%', W - 64, yy + 31); });
    stripe(H - 104, 14); g.fillStyle = '#2c211b'; g.textAlign = 'left'; f(800, 36); g.fillText('勇哥大聲公特輯', 64, H - 32); g.textAlign = 'right'; f(600, 31); const d = new Date; g.fillText(`環島 12 站　${d.getFullYear()}.${d.getMonth() + 1}.${d.getDate()}`, W - 64, H - 33);
    const url = c.toDataURL('image/jpeg', .92), P = $('pic'), im = el('img'), row = el('div', 'row'), x = el('button', 'btn alt', '關閉'), from = document.activeElement; im.src = url; im.alt = `台客指數 ${pts} 分，${rk[1]}`; const shut = () => { P.hidden = true; key = null; from?.focus?.({ preventScroll: true }); }; x.onclick = shut; P.onclick = e => e.target === P && shut(); const tip = el('p', '', '手機長按圖片、電腦按右鍵，就可以存起來'); row.append(x); P.replaceChildren(im, tip, row); P.hidden = false; key = { esc: shut }; x.focus();
    const name = `台客指數_${pts}分.jpg`; const dl = () => { const a = el('a'); a.href = url; a.download = name; a.click(); };
    if (dl) { const b = el('button', 'btn', '下載圖片'); b.onclick = async () => { try { await dl(); } catch (e) { tip.textContent = '下載沒成功，請長按圖片存檔'; } }; row.prepend(b); }
  }

  // ---- 開場
  function home() {
    const g = $('go'), r = save.run, ok = r && r.i > 0 && r.i < 12 && Date.now() - r.t < 2 * 864e5 && r.qs.every(q => QS[q.id]); g.replaceChildren(); const B = (t, c, f) => { const b = el('button', 'btn ' + c, t); b.onclick = () => { key = null; Sound.unlock(); Sound.tap(); f(); }; g.append(b); return b; };
    const a = ok ? B(`接著玩第 ${r.i + 1} 站`, '', () => travel(r)) : B('上車出發', '', () => travel(save.run = newRun())); if (ok) B('重新出發', 'alt', () => travel(save.run = newRun())); key = { enter: () => a.click() };
    const T = total(); $('rec').textContent = save.runs ? `最高 ${save.best} 分，累計指數 ${T.p}（看過 ${T.n} 題，題庫共 ${QUESTIONS.length} 題）` : `一趟大約五分鐘，題庫 ${QUESTIONS.length} 題，每趟先出沒看過的`; show('start', true); measure();
  }
  addEventListener('keydown', e => { if (!key || e.ctrlKey || e.metaKey || e.altKey) return; const k = '1234'.indexOf(e.key), l = 'abcd'.indexOf(e.key.toLowerCase()); if (k >= 0 || l >= 0) { key.num?.(k >= 0 ? k : l); } else if (e.key === 'Enter' && !/^(BUTTON|A|SUMMARY)$/.test(document.activeElement?.tagName)) { e.preventDefault(); key.enter?.(); } else if (e.key === 'Escape') key.esc?.(); });
  const snd = $('snd'), paint = () => { snd.setAttribute('aria-pressed', save.sound); snd.setAttribute('aria-label', save.sound ? '關聲音' : '開聲音'); }; Sound.toggle(save.sound); paint(); snd.onclick = () => { save.sound = !save.sound; keep(); paint(); Sound.unlock(); Sound.toggle(save.sound); Sound.tap(); };
  addEventListener('pointerdown', () => Sound.unlock(), { passive: true });

  // ---- 載入：先顯示標題，再抓字型和 3D
  const prog = p => { $('bar').style.width = Math.round(4 + p * 96) + '%'; };
  const script = s => new Promise((ok, no) => { const e = el('script'); e.src = s; e.onload = ok; e.onerror = () => no(new Error(s)); document.head.append(e); });
  const boot = async d => {
    if (d?.run && !save.run) save.run = d.run;
    try {
      const t = el('canvas'); if (!(t.getContext('webgl2') || t.getContext('webgl'))) throw new Error('no webgl');
      let n = 0; const files = ['three.min.js', 'shapes.js', 'clay.js', 'models.js', 'cast.js', 'world.js']; const font = Promise.race([Promise.all(['900', '500'].map(w => document.fonts.load(w + ' 40px "TW Round"', '台'))), wait(9000)]).catch(() => { });
      for (const f of files) { await script(f); prog(++n * .05); } await font; prog(.35); await wait(20);
      face = await World.init($('c'), p => prog(.35 + p * .65)); has3d = true;
    } catch (e) { console.warn('3D 開不起來，改用簡單版', e.message); document.body.classList.add('no3d'); }
    home(); measure(); if (!has3d) { const h = el('h1', '', '測測您的台客指數'); h.style.cssText = 'font-size:clamp(30px,9vw,60px);font-weight:900'; $('start').prepend(h); }
    await wait(has3d ? 250 : 0); $('load').classList.add('bye'); setTimeout(() => $('load').remove(), 700);
  };
  boot();
  window.__game = { draw, save, newRun, PLAN };
})();
