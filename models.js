/* 模型：勇哥、小發財車、筊杯、12 個站的場景。
   每個場景以自己的中心為原點，+z 朝鏡頭，地面 y=0，半徑約 3.8。 */
const Models = (() => {
  const { T, leaf, fir, weld, box, ball, cyl, lathe, torus, strip, slab, sheet, bend, taper, rock, roof, roofY, glyph, Lump } = Clay;
  const C = { red: 0xd8322a, dred: 0x9e2420, blue: 0x1f63b0, sky: 0x58a9d6, navy: 0x27316f, white: 0xf5efe4, cream: 0xf0dfbc, black: 0x1c1b1e, grey: 0x9aa0a3, dgrey: 0x55595d,
    green: 0x58a03e, dgreen: 0x2f7040, lime: 0x9cc24a, yellow: 0xf3b731, orange: 0xe9742b, teal: 0x46aca0, brown: 0x6e4428, wood: 0xb07a45, brick: 0xb34a30, pink: 0xf0949c, sand: 0xe6c88f, water: 0x3a9fc4, gold: 0xe0a526, win: 0xffd98a, lamp: 0xff5a32 };
  let seed = 3; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const TAU = Math.PI * 2;

  // ---- 招牌（手寫店招的質感，用畫布畫字）
  function sign(text, w, h, o = {}) {
    const k = 150, c = document.createElement('canvas'); c.width = w * k; c.height = h * k;
    const g = c.getContext('2d'), V = o.v, n = [...text].length;
    g.fillStyle = o.bg || '#d8322a'; g.fillRect(0, 0, c.width, c.height);
    if (o.line) { g.strokeStyle = o.line; g.lineWidth = 7; g.strokeRect(9, 9, c.width - 18, c.height - 18); }
    g.fillStyle = o.fg || '#fff6e0'; g.textAlign = 'center'; g.textBaseline = 'middle';
    const fs = o.fs || Math.min(V ? c.width * .74 : c.height * .7, (V ? c.height : c.width) * .9 / n);
    g.font = `900 ${fs}px "TW Round", sans-serif`;
    if (V) [...text].forEach((t, i) => g.fillText(t, c.width / 2, c.height * (i + .5) / n + (c.height / n - fs) * 0));
    else g.fillText(text, c.width / 2, c.height * .53);
    const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4;
    const face = Clay.patch(new T.MeshStandardMaterial({ map: t, roughness: .75, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: 0 }), .7, .6);
    signMats.push(face);
    const m = new T.Mesh(new T.PlaneGeometry(w, h), face); m.receiveShadow = true;
    return m;
  }
  const signMats = [];
  const put = (G, o, x, y, z, ry = 0) => { o.position.set(x, y, z); o.rotation.y = ry; G.add(o); return o; };

  // ---- 共用小物
  function tree(L, x, z, s = 1, kind = 0, y = 0) {
    L.add(cyl(.09, .07, .5), C.brown, x, y, z, { s });
    const g = [0x5d9a46, 0x4c8a48, 0x7ba84a][Math.floor(rnd() * 3)], sd = Math.floor(rnd() * 4);
    if (kind === 1) L.add(fir(.9, 4), [0x3a7a4c, 0x447f4a, 0x2f6c45][sd % 3], x, y + .05 * s, z, { s: [s * .98, s * 1.02, s * .98], r: [0, sd, 0], ao: .3 });
    else if (kind === 2) {                                                        // 椰子樹
      L.add(strip([[0, 0, 0], [.08, .7, 0], [.02, 1.5, 0]], [.1, .07]), C.wood, x, y, z, { s });
      for (let i = 0; i < 7; i++) { const a = i / 7 * TAU; L.add(strip([[0, 0, 0], [.34, .16, 0], [.72, -.16, 0]], [.05, .13, .03], 9, 7, .35), i % 2 ? 0x4c9a3e : 0x3d8a44, x + .02 * s, y + 1.5 * s, z, { s, r: [0, a, 0] }); }
      L.add(ball(.09), C.wood, x + .1 * s, y + 1.42 * s, z + .08 * s, { s });
    } else {
      L.add(leaf(sd, .95, 15, .9), g, x, y + .84 * s, z, { s: [s * .5, s * .5, s * .5], r: [0, sd * 1.3, 0], ao: .25 }); L.add(leaf(sd + 1, .7, 11, .85), g, x + .22 * s, y + .62 * s, z + .1 * s, { s: s * .29, ao: .3 });
    }
  }
  // 山坡上的樹叢：從山的外皮挑點種上去
  function forest(L, geo, x, y, z, n, s = .3, cs = [0x4c8a48, 0x5d9a46, 0x3d7c46, 0x6fa24a], ok = () => true) {
    const P = geo.attributes.position, N = geo.attributes.normal; let k = 0, g = 0;
    while (k < n && g++ < n * 20) { const i = Math.floor(rnd() * P.count); if (N.getY(i) < .3) continue; const a = P.getX(i), b = P.getY(i), c = P.getZ(i); if (!ok(a + x, b + y, c + z)) continue; const q = s * (.7 + rnd() * .6); if (k % 4 === 3) L.add(fir(.45, 3), 0x3a7a4c, a + x, b + y - .1, c + z, { s: q * 1.9, ao: 0 }); else L.add(leaf(k % 4, .5, 11, .85), cs[k % cs.length], a + x, b + y + q * .15, c + z, { s: q, r: [0, k, 0], ao: 0 }); k++; }
  }
  const hill = (L, w, h, d, sd, rough, round, col, x, y, z, n, s, o = {}) => { const g = rock(w, h, d, sd, rough, round); L.add(g, col, x, y, z, o); forest(L, g, x, y, z, n, s, o.cs, o.ok); };
  // 街屋：騎樓、鐵捲門、鐵窗、冷氣、招牌、頂樓加蓋、水塔
  function shop(L, x, z, o = {}) {
    const { w = .9, d = .9, n = 3, col = C.cream, top = C.red, ry = 0, y = 0 } = o, fh = .52, h = n * fh, F = d / 2, dk = new T.Color(col).offsetHSL(0, -.02, -.12).getHex(), sg = [C.red, C.blue, C.yellow, C.teal, C.green][Math.floor(rnd() * 5)];
    L.push(x, y, z, ry);
    L.add(box(w, h, d, .03), col, 0, h / 2, 0);
    for (let i = 1; i <= n; i++) L.add(box(w * 1.03, .045, d * 1.03, .015), dk, 0, i * fh, 0);
    L.add(box(w * .84, .4, .05, .01), 0x2f3236, 0, .22, F); L.add(box(w * .46, .3, .04, .01), C.win, -w * .16, .18, F + .015, { glow: 1, wob: 0 }); L.add(box(w * .03, .32, .05, .005), 0x6d7074, -w * .16, .19, F + .02);
    for (let i = 0; i < 5; i++) L.add(box(w * .3, .05, .03, .01), i % 2 ? 0xaab0b3 : 0x9aa1a5, w * .25, .1 + i * .062, F + .02, { gl: .25 });
    for (const s of [-1, 1]) L.add(box(.075, .46, .075, .015), dk, s * (w / 2 - .05), .23, F + .2);
    L.add(box(w * 1.02, .05, .3, .015), dk, 0, .475, F + .12); for (let i = 0; i < 6; i++) L.add(box(w / 6, .03, .2, .008), i % 2 ? C.white : top, (i - 2.5) * w / 6, .44, F + .32, { r: [.5, 0, 0] });
    L.add(box(w * .9, .15, .05, .015), sg, 0, .585, F + .25, { gl: .2 }); for (let i = 0; i < 4; i++) L.add(box(.085, .075, .02, .006), sg === C.yellow ? C.dred : 0xfff6e0, (i - 1.5) * w * .19, .585, F + .28, { ao: 0 });
    const vs = rnd() > .5 ? 1 : -1, vc = [C.green, C.red, C.blue][Math.floor(rnd() * 3)]; if (n > 2) { L.add(box(.05, .54, .2, .012), vc, vs * (w / 2 - .02), fh * 1.95, F + .16, { gl: .2 }); for (let i = 0; i < 3; i++) for (const q of [-1, 1]) L.add(box(.01, .1, .1, .003), 0xfff6e0, vs * (w / 2 - .02) + q * .028, fh * 1.95 + (1 - i) * .16, F + .16, { ao: 0 }); }
    for (let i = 1; i < n; i++) for (const sx of [-1, 1]) {
      const X = sx * w * .23, Y = i * fh + .28, lit = rnd() > .3;
      L.add(box(w * .36, .29, .04, .012), 0xf3eee2, X, Y, F); L.add(box(w * .31, .24, .04, .01), lit ? C.win : 0x86a9b5, X, Y, F + .012, lit ? { glow: 1, wob: 0 } : { gl: .8 }); L.add(box(.018, .25, .03, .004), 0xf3eee2, X, Y, F + .025); L.add(box(w * .38, .03, .1, .01), 0xf3eee2, X, Y - .16, F + .04);
      const k = Math.floor(rnd() * 4);
      if (k === 0) { for (let b = 0; b < 5; b++) L.add(cyl(.007, .007, .27, .002, 5), 0x8d9498, X + (b - 2) * w * .078, Y - .14, F + .1); for (const b of [-.13, .13]) L.add(box(w * .36, .014, .014, .004), 0x8d9498, X, Y + b, F + .1); }
      if (k === 1) { L.add(box(.19, .13, .11, .02), 0xe9e7df, X, Y - .25, F + .07, { gl: .25 }); L.add(cyl(.045, .045, .01, .003, 12), 0x6d7378, X + .03, Y - .25, F + .125, { r: [Math.PI / 2, 0, 0] }); }
      if (k === 2) for (const b of [-1, 0, 1]) { L.add(cyl(.028, .034, .05, .008, 8), 0xb5623f, X + b * .09, Y - .145, F + .07); L.add(leaf(1, .35, 9, .9), 0x5d9a46, X + b * .09, Y - .07, F + .07, { s: .055, ao: 0 }); }
    }
    for (let i = 1; i < n; i++) for (const sx of [-1, 1]) { L.add(box(.03, .22, .26, .01), 0x86a9b5, sx * w / 2, i * fh + .28, 0, { gl: .8 }); L.add(box(.05, .025, .3, .008), 0xf3eee2, sx * w / 2, i * fh + .155, 0); }
    if (o.add !== 0) { const tc = new T.Color(top).offsetHSL(0, -.12, .09).getHex(); L.add(box(w * .88, .3, d * .74, .02), tc, 0, h + .15, -.06); for (let i = 0; i < 9; i++) L.add(box(.022, .28, .02, .005), new T.Color(tc).offsetHSL(0, 0, -.05).getHex(), (i - 4) * w * .1, h + .15, d * .31, { ao: 0 }); L.add(box(w * 1.04, .035, d * .98, .012), top, 0, h + .335, -.02, { r: [.12, 0, 0] }); for (let i = 0; i < 9; i++) L.add(box(.025, .02, d * .97, .006), new T.Color(top).offsetHSL(0, 0, .05).getHex(), (i - 4) * w * .118, h + .357, -.02, { r: [.12, 0, 0], ao: 0 }); }
    else { for (const s of [-1, 1]) { L.add(box(.05, .14, d, .012), dk, s * (w / 2 - .02), h + .08, 0); L.add(box(w, .14, .05, .012), dk, 0, h + .08, s * (F - .02)); } L.add(box(.26, .2, .24, .02), 0xd9d6cc, -w * .2, h + .12, -.1); }
    if (o.tank) { const ty = h + (o.add !== 0 ? .4 : .1); for (const a of [0, 1, 2, 3]) L.add(cyl(.01, .01, .1, .002, 5), 0x77797c, w * .22 + Math.cos(a * 1.57) * .1, ty, -.12 + Math.sin(a * 1.57) * .1); L.add(cyl(.13, .13, .27, .035, 18), 0xcdd5d9, w * .22, ty + .09, -.12, { gl: .72, wob: 0 }); for (const a of [.14, .2, .26]) L.add(torus(.131, .005), 0xa9b2b7, w * .22, ty + a, -.12, { r: [Math.PI / 2, 0, 0], gl: .7 }); L.add(cyl(.05, .04, .03, .01, 10), 0xb7c0c5, w * .22, ty + .355, -.12, { gl: .7 }); }
    else { L.add(cyl(.008, .005, .34, .002, 5), 0x77797c, -w * .3, h + (o.add !== 0 ? .36 : .1), -.15); for (const a of [.18, .25, .31]) L.add(box(.16, .01, .01, .002), 0x77797c, -w * .3, h + (o.add !== 0 ? .36 : .1) + a, -.15); }
    L.pop();
  }
  function lantern(L, x, y, z, s = 1, col = C.lamp) {
    L.add(ball(.13, .8), col, x, y, z, { s: [s, s * 1.15, s], glow: 1, wob: 0 });
    L.add(cyl(.06, .06, .05, .01, 10), C.gold, x, y + .12 * s, z, { s }); L.add(cyl(.06, .06, .05, .01, 10), C.gold, x, y - .17 * s, z, { s });
  }
  function boat(L, x, y, z, ry, col, s = 1) {
    L.push(x, y, z, ry, s);
    L.add(bend(box(1.3, .3, .5, .1), (a, b, c) => [a, b + Math.pow(Math.abs(a) / .65, 3) * .14, c * (1 - Math.pow(Math.abs(a) / .68, 2.4) * .8) * (1 + b)]), col, 0, .12, 0);
    L.add(box(.9, .05, .32, .02), C.wood, 0, .26, 0);
    L.pop();
  }
  // 廟：紅柱、燕尾脊
  function temple(L, x, z, w = 2.6, d = 1.6, s = 1, y = 0) {
    L.push(x, y, z, 0, s);
    L.add(box(w + .5, .18, d + .5, .05), 0xc9b9a0, 0, .09, 0); L.add(box(w * .7, .1, .4, .04), 0xd8cab2, 0, .05, d / 2 + .38);
    L.add(box(w * .92, 1, d * .7, .04), 0xc8553a, 0, .66, -.12);
    L.add(box(.5, .78, .06, .02), C.dred, 0, .56, d * .35 - .1); L.add(box(.04, .7, .07, .01), C.gold, 0, .56, d * .35 - .09);
    for (const sx of [-1, 1]) { L.add(cyl(.24, .24, .04, .01), C.win, sx * w * .3, .72, d * .35 - .13, { r: [Math.PI / 2, 0, 0], glow: 1, wob: 0 }); L.add(torus(.24, .04), C.teal, sx * w * .3, .72, d * .35 - .09); }
    for (const sx of [-.47, -.2, .2, .47]) { L.add(cyl(.085, .08, 1.02, .02, 12), C.red, sx * w, .18, d / 2 - .02); L.add(torus(.09, .03), C.gold, sx * w, .36, d / 2 - .02, { r: [1.3, 0, 0] }); L.add(torus(.09, .03), C.gold, sx * w, .74, d / 2 - .02, { r: [1.8, 0, 0] }); }
    L.add(box(w * 1.02, .16, d * .9, .03), 0x2f7d77, 0, 1.24, 0); L.add(box(w * .5, .12, .05, .02), C.gold, 0, 1.24, d * .46);
    const R = (rw, rd, rh, up, ry) => {
      L.add(roof(rw, rd, rh, up), 0xd9622c, 0, ry, 0, { ao: .5 });
      for (let i = 0; i <= 10; i++) for (const q of [-1, 1]) {
        const rx = (i / 10 - .5) * rw * .94, pts = []; for (let j = 0; j <= 4; j++) { const zz = q * rd / 2 * (.06 + .94 * j / 4); pts.push([rx, ry + .07 + roofY(rx, zz, rw, rd, rh, up), zz]); }
        L.add(strip(pts, .035, 7, 6), 0xe98a3d, 0, 0, 0, { ao: 0 });
      }
      const rp = []; for (let i = 0; i <= 10; i++) { const a = (i / 10 - .5) * rw * 1.06; rp.push([a, ry + .1 + roofY(Math.max(-rw / 2, Math.min(rw / 2, a)), 0, rw, rd, rh, up) + (Math.abs(a) > rw * .47 ? .1 : 0), 0]); }
      L.add(strip(rp, [.07, .09, .1, .09, .07], 24, 8), 0x2f8f84, 0, 0, 0, { ao: 0 });
      return ry + rh;
    };
    const t = R(w * 1.34, d * 1.35, .5, .3, 1.32);
    L.add(box(w * .5, .3, d * .4, .04), 0xc8553a, 0, t + .08, 0);
    const t2 = R(w * .78, d * .72, .34, .24, t + .22);
    for (const sx of [-1, 1]) { L.add(strip([[0, 0, 0], [.16, .14, 0], [.34, .02, 0], [.48, .2, 0], [.44, .34, 0]], [.03, .07, .07, .07, .05], 14, 7), sx > 0 ? 0x3fae8f : 0x3a8fc0, sx * .16, t2 + .1, 0, { s: [sx * .8, .8, .8], ao: 0 }); }
    L.add(ball(.1), C.lamp, 0, t2 + .25, 0, { glow: 1, wob: 0 });
    lantern(L, -w * .34, 1.0, d / 2 + .08, 1.1); lantern(L, w * .34, 1.0, d / 2 + .08, 1.1);
    L.pop();
  }
  const cloud = s => { const L = new Lump({ ao: .35 }); [[0, 0, 0, .7], [.7, -.08, .1, .52], [-.72, -.1, 0, .5], [.25, .3, -.1, .5], [-.3, .24, .12, .44], [1.15, -.2, 0, .3], [-1.15, -.2, .05, .3]].forEach(b => L.add(ball(b[3]), 0xfffaf0, b[0], b[1], b[2], { s: [1, .82, 1] })); const g = L.mesh(Clay.matBig); g.scale.setScalar(s); return g; };

  // ---- 勇哥：白色大圓頭、沒有鼻子耳朵、粗黑眉、紅色小嘴、藏青麻花毛背心
  function yong() {
    const R = new T.Group(), hx = .71, hy = .635, hz = .66, sz = (x, y) => hz * Math.sqrt(Math.max(0, 1 - (x / hx) ** 2 - (y / hy) ** 2));
    const B = new Lump({ wob: .006, ao: .7 });
    for (const s of [-1, 1]) {
      B.add(cyl(.17, .15, .56, .05, 14), 0x242226, s * .19, .1, 0);
      B.add(ball(.19), 0x2b2623, s * .21, .12, .07, { s: [.95, .7, 1.3] });
    }
    B.add(box(.72, .2, .5, .1), 0x242226, 0, .64, 0);
    B.add(bend(box(.84, .78, .56, .2), (x, y, z) => [x * (1 + .06 * Math.cos(y * 3)), y, z]), C.navy, 0, 1.0, 0);
    for (let c = 0; c < 18; c++) {                                                // 麻花針織
      const a = c / 18 * TAU, ca = Math.cos(a), sa = Math.sin(a), k = Math.pow(Math.pow(Math.abs(ca) / .44, 4) + Math.pow(Math.abs(sa) / .3, 4), -.25), x = ca * k, z = sa * k;
      for (let r = 0; r < 8; r++) { const y = .74 + r * .083; if (sa > .55 && y > 1.04 && Math.abs(x) < (y - 1.0) * .62) continue; for (const q of [-1, 1]) B.add(ball(.05, .45), q > 0 ? 0x2d3880 : 0x28326f, x - sa * q * .032, y, z + ca * q * .032, { s: [.95, 1.15, .95], r: [0, -a, q * .5], wob: 0, ao: .2 }); }
    }
    B.add(box(.9, .12, .62, .06), 0x222b66, 0, .67, 0);
    B.add(slab([[0, -.34], [.2, .1], [-.2, .1]], .05, .02), C.white, 0, 1.3, .28, { r: [-.06, 0, 0] });
    for (const s of [-1, 1]) {
      B.add(strip([[0, -.36, 0], [s * .13, -.08, .015], [s * .24, .1, -.03]], .035, 10, 7), 0x222b66, 0, 1.3, .315);
      B.add(slab([[0, 0], [s * .25, .07], [s * .24, -.09], [s * .07, -.15]], .035, .02), 0xfffaf0, 0, 1.4, .33, { r: [-.25, s * .2, 0] });
      B.add(ball(.02, .5), 0xd9d0c0, 0, 1.2 - (s + 1) * .035, .325);
    }
    R.add(B.mesh(Clay.matFine));
    // 頭
    const H = new T.Group(); H.position.y = 1.42; R.add(H);
    const L = new Lump({ wob: .004, ao: .25, base: .1 }); L.push(0, .58, 0);
    L.add(ball(1, 2.6), 0xfbf5ea, 0, 0, 0, { s: [hx, hy, hz] });
    const hair = 0x211d1d, h2 = 0x2b2625;
    L.add(new T.SphereGeometry(1, 26, 12, 0, TAU, 0, 1.62), hair, 0, .015, -.03, { s: [hx * 1.045, hy * 1.06, hz * 1.05], r: [-.62, 0, .1] });
    L.add(strip([[.38, .6, -.08], [-.02, .78, .0], [-.48, .6, .08], [-.78, .14, .08]], [.12, .24, .24, .09], 22, 11, .7), hair, 0, 0, 0);
    L.add(strip([[.34, .6, .14], [-.02, .72, .26], [-.42, .55, .36], [-.74, .16, .3]], [.09, .2, .2, .07], 22, 11, .7), h2, 0, 0, 0);
    L.add(strip([[.28, .53, .32], [-.02, .58, .43], [-.34, .42, .52], [-.62, .13, .44]], [.06, .145, .145, .05], 22, 11, .75), hair, 0, 0, 0);
    L.add(strip([[.18, .66, .2], [.48, .54, .26], [.69, .22, .22], [.73, -.1, .12]], [.08, .17, .16, .06], 20, 11, .7), h2, 0, 0, 0);
    L.add(strip([[.1, .72, -.05], [.5, .6, -.05], [.76, .2, -.05], [.75, -.2, -.1]], [.1, .2, .2, .08], 20, 11, .7), hair, 0, 0, 0);
    for (const [q, a] of [[-1, .16], [-1, .3], [1, .2]]) L.add(strip(q < 0 ? [[.3, .62 - a * .2, .3 + a * .25], [-.1, .74 - a * .3, .33 + a * .4], [-.5, .5 - a * .3, .42 + a * .28]] : [[.3, .66, .3], [.56, .46, .34], [.73, .12, .24]], .012, 12, 5), 0x3a3331, 0, .02, .02);
    for (const s of [-1, 1]) L.add(ball(.066, 1.3), 0x0d0c0e, s * .205, -.03, sz(.205, -.03) + .012, { s: [1, 1, .6], gl: 1, ao: 0, wob: 0 });
    L.add(strip([[-.4, .2, sz(.4, .2)], [-.25, .165, sz(.25, .165) + .03], [-.09, .09, sz(.09, .09) + .025]], [.045, .052, .05], 12, 9), C.black);
    L.add(strip([[.4, .2, sz(.4, .2)], [.25, .185, sz(.25, .185) + .03], [.09, .09, sz(.09, .09) + .025]], [.045, .052, .05], 12, 9), C.black);
    L.pop(); H.add(L.mesh(Clay.matFine));
    const M1 = new Lump({ wob: 0, ao: 0 }); M1.add(strip([[-.11, -.245, sz(.11, .245)], [.03, -.25, sz(.03, .25) + .012], [.19, -.15, sz(.19, .15) + .006]], .03, 12, 8), 0xcf2a33, 0, .58, 0);
    const M2 = new Lump({ wob: 0, ao: 0 }), mo = []; for (let i = 0; i <= 12; i++) { const a = Math.PI + i / 12 * Math.PI; mo.push([Math.cos(a) * .15, Math.sin(a) * .17]); }
    M2.add(slab(mo, .03, .022), 0xd6303a, 0, .58 - .13, sz(0, .2) + .012, { r: [.24, 0, 0] });
    const smile = M1.mesh(Clay.matFine), open = M2.mesh(Clay.matFine); open.visible = false; H.add(smile, open);
    // 手
    const arm = s => {
      const A = new T.Group(); A.position.set(s * .4, 1.3, 0); const Q = new Lump({ wob: 0, ao: .2, base: -1 });
      Q.add(strip([[0, 0, 0], [s * .24, -.16, .06], [s * .34, -.38, .16]], [.11, .1, .09], 12, 10), 0x242226); Q.add(ball(.13), 0xfbf5ea, s * .36, -.46, .2); Q.add(ball(.055), 0xfbf5ea, s * .28, -.42, .31);
      if (s < 0) {                                                                 // 紅色大聲公
        Q.push(-.36, -.42, .28, 0, .95, 0, 0);
        Q.add(cyl(.045, .045, .24, .02, 10), C.dred, 0, -.1, 0);
        Q.add(new T.LatheGeometry([[.0, 0], [.085, .01], [.1, .06], [.1, .15], [.2, .36], [.31, .58], [.335, .6], [.33, .56], [.2, .32], [.03, .12], [0, .12]].map(p => new T.Vector2(...p)), 24), C.red, 0, .2, -.16, { r: [Math.PI / 2 - .12, 0, 0] });
        Q.add(torus(.325, .026), 0xe8463c, 0, .135, .415, { r: [-.12, 0, 0] });
        Q.pop();
      }
      A.add(Q.mesh(Clay.matFine)); R.add(A); return A;
    };
    const aR = arm(-1), aL = arm(1);
    R.userData = { head: H, aL, aR, talk(v) { open.visible = v; smile.visible = !v; } };
    return R;
  }

  // ---- 藍色小發財車（車頭朝 +z）
  function truck() {
    const G = new T.Group(), L = new Lump({ wob: .008, ao: .8 }), b = 0x1f68bd;
    L.add(box(1.16, .16, 2.5, .06), 0x33363a, 0, .34, 0);
    L.add(bend(box(1.2, .92, .86, .14), (x, y, z) => [x * (1 - Math.max(0, y) * .12), y, z - Math.max(0, y) * (z > 0 ? .42 : 0)]), b, 0, .86, .86, { gl: .42 });
    L.add(box(1.24, .1, .1, .04), C.white, 0, .5, 1.3); L.add(box(1.22, .14, .9, .05), C.white, 0, .52, .86, { s: [1, .6, 1] });
    L.add(slab([[-.44, 0], [.44, 0], [.38, .34], [-.38, .34]], .03, .03), 0x9fc9d6, 0, .93, 1.235, { r: [-.4, 0, 0], gl: .92 }); for (const s of [-1, 1]) L.add(strip([[s * .05, .95, 1.27], [s * .2, 1.02, 1.245], [s * .34, 1.04, 1.235]], .012, 8, 5), 0x1f2124); L.add(box(.62, .1, .03, .01), 0x23262a, 0, .68, 1.315); for (let i = 0; i < 3; i++) L.add(box(.58, .012, .02, .004), 0x8d9498, 0, .65 + i * .03, 1.332);
    for (const s of [-1, 1]) {
      L.add(slab([[-.24, 0], [.2, 0], [.06, .3], [-.24, .3]], .03, .02), 0x9fc9d6, s * .575, .94, .84, { r: [0, s * -Math.PI / 2, 0], s: [s * -1, 1, 1], gl: .92 }); L.add(box(.02, .03, .1, .008), 0xd5d8d6, s * .605, .82, .62, { gl: .6 }); L.add(box(.015, .5, .012, .004), 0x174f92, s * .603, .78, .52);
      L.add(ball(.1), 0xfff3c4, s * .42, .66, 1.28, { s: [1.1, .9, .5], glow: 1, wob: 0 }); L.add(ball(.05), C.orange, s * .55, .66, 1.24, { glow: 1, wob: 0 });
      L.add(box(.05, .14, .1, .02), C.black, s * .68, 1.02, 1.12); L.add(box(.1, .03, .03, .01), C.black, s * .63, 1.0, 1.12);
      L.add(box(.08, .34, 1.62, .03), b, s * .58, .66, -.42); L.add(box(.09, .05, 1.64, .02), C.white, s * .59, .84, -.42);
      L.add(ball(.05), 0xff4030, s * .48, .46, -1.27, { glow: 1, wob: 0 });
    }
    L.add(box(1.16, .34, .08, .03), b, 0, .66, -1.24); L.add(box(1.1, .08, 1.6, .02), C.wood, 0, .46, -.42); L.add(box(1.1, .5, .06, .03), 0x1a56a0, 0, .8, .4);
    L.add(box(.5, .12, .03, .01), C.white, 0, .48, 1.36);
    for (const s of [-1, 1]) { L.push(s * .3, 1.42, .7); L.add(new T.LatheGeometry([[0, 0], [.05, 0], [.07, .12], [.17, .28], [.15, .28], [.03, .1], [0, .1]].map(p => new T.Vector2(...p)), 16), 0xd9dcd8, 0, 0, 0, { r: [Math.PI / 2, 0, 0] }); L.add(box(.06, .14, .06, .02), C.dgrey, 0, -.08, .04); L.pop(); }   // 車頂喇叭
    G.add(L.mesh(Clay.matFine));
    const W = [];
    for (const x of [-.52, .52]) for (const z of [.82, -.78]) {
      const w = new Lump({ wob: 0, ao: 0 }); w.add(cyl(.27, .27, .2, .07, 18), 0x26262a, 0, -.1, 0); w.add(cyl(.13, .13, .22, .03, 12), 0xd5d8d6, 0, -.11, 0); w.add(box(.2, .225, .05, .02), 0x9aa0a3, 0, 0, 0);
      const g = new T.Group(), m = w.mesh(Clay.matFine); m.rotation.z = Math.PI / 2; g.add(m); g.position.set(x, .27, z); G.add(g); W.push(g);
    }
    for (const s of [-1, 1]) put(G, sign('勇哥大聲公', 1.4, .26, { bg: '#f5efe4', fg: '#d8322a' }), s * .63, .665, -.42, s * Math.PI / 2);
    const Y = yong(); Y.scale.setScalar(.62); Y.position.set(0, .5, -.5); G.add(Y);
    G.userData = { wheels: W, yong: Y };
    return G;
  }

  // ---- 筊杯：一面平、一面凸的紅色半月
  function bwei() {
    const L = new Lump({ wob: 0, ao: 0 });
    L.add(bend(new T.SphereGeometry(1, 30, 20), (x, y, z) => [x * 1.15, Math.max(-.02, y) * .36, z * .46 * Math.pow(1 - Math.min(.99, Math.abs(x)) ** 2.5, .25) + .42 * x * x]), 0xc32a24, 0, 0, -.15, { cf: (x, y) => y < 0 ? 0xe26a50 : 0xc22a24 });
    return L.mesh(Clay.matFine);
  }

  // ---- 站名立體字（站在場景前緣）
  function nameplate(name, col) {
    const L = new Lump({ wob: .004, ao: .6 }), s = 1.05;
    [...name].forEach((c, i) => L.add(glyph(c), col, (i - (name.length - 1) / 2) * s * 1.03, .52, 0, { s }));
    L.add(box(name.length * s * 1.06, .1, .62, .03), 0xd9d2c2, 0, .03, 0); L.add(box(name.length * s * 1.0, .07, .52, .025), 0xf3ede0, 0, .1, 0);
    return L.mesh(Clay.matBig);
  }

  // ================= 12 站 =================
  const D = [];
  const scene = f => D.push(f);

  scene((G, L) => {                                                                // 0 台北：101、北門、捷運
    const t = 0x5cb7a4, t2 = 0x3f9587; L.push(.9, 0, -.9);
    L.add(box(1.9, .42, 1.7, .06), 0xcfc4b0, 0, .21, 0); L.add(taper(1.16, .95, 1.16, .84), t2, 0, .88, 0);
    for (let i = 0; i < 8; i++) { const y = 1.5 + i * .35; L.add(taper(.88, .34, .88, 1.2), i % 2 ? t : 0x69c3b0, 0, y, 0, { ao: .4 }); L.add(box(1.08, .045, 1.08, .02), 0xd8efe2, 0, y + .175, 0, { ao: 0 }); for (const a of [0, 1, 2, 3]) for (const q of [-.22, 0, .22]) L.add(box(.1, .13, .03, .01), C.win, Math.sin(a * Math.PI / 2) * .48 + Math.cos(a * Math.PI / 2) * q, y + .01, Math.cos(a * Math.PI / 2) * .48 - Math.sin(a * Math.PI / 2) * q, { r: [0, a * Math.PI / 2, 0], glow: 1, wob: 0 }); }
    for (const a of [0, 1, 2, 3]) L.add(cyl(.17, .17, .05, .01), C.gold, Math.sin(a * Math.PI / 2) * .5, 1.28, Math.cos(a * Math.PI / 2) * .5, { r: [Math.PI / 2, 0, a * -Math.PI / 2], s: 1 });
    L.add(taper(.6, .34, .6, .6), t2, 0, 4.42, 0); L.add(taper(.34, .3, .34, .5), t, 0, 4.72, 0); L.add(cyl(.06, .015, .75, .01), 0xe6efe8, 0, 4.84, 0); L.pop();
    L.push(-1.75, 0, .75, .3);                                                     // 北門
    L.add(slab([[-.95, 0], [-.26, 0], [-.26, .34], [-.18, .52], [0, .6], [.18, .52], [.26, .34], [.26, 0], [.95, 0], [.88, .86], [-.88, .86]], .95, .05), C.brick, 0, 0, 0); L.add(box(.5, .6, .6, .02), 0x3a2420, 0, .3, 0);
    L.add(box(1.5, .5, .85, .05), 0xe9dcc4, 0, 1.1, 0); for (const q of [-.4, .4]) { L.add(cyl(.13, .13, .04, .01), C.dred, q, 1.12, .42, { r: [Math.PI / 2, 0, 0] }); } L.add(box(.3, .24, .04, .02), C.dred, 0, 1.12, .43);
    L.add(roof(2.1, 1.35, .42, .2), C.brick, 0, 1.38, 0); { const p = []; for (let i = 0; i <= 8; i++) { const a = (i / 8 - .5) * 2.16; p.push([a, 1.49 + roofY(Math.max(-1.05, Math.min(1.05, a)), 0, 2.1, 1.35, .42, .2), 0]); } L.add(strip(p, .07, 18, 8), 0xe9dcc4); } L.pop();
    shop(L, -.95, -1.9, { n: 4, col: 0xf0d9a8, top: C.green, tank: 1 }); shop(L, -2.0, -1.7, { n: 3, col: 0xe8b9a0, top: C.blue, ry: .15 }); shop(L, 2.55, -.5, { n: 3, col: 0xd9e3d6, top: C.red, ry: -.4, tank: 1 }); shop(L, 2.35, .65, { n: 2, col: 0xf3e3c0, top: C.orange, ry: -.5 });
    tree(L, -.35, 1.4, .8); tree(L, .55, .9, .7); tree(L, -2.95, -.5, .9); tree(L, 1.5, 1.35, .75); tree(L, 2.1, -2.2, 1);
    const pts = [[-3.6, 1.15, -2.3], [-1.5, 1.15, -2.9], [1.5, 1.15, -2.85], [3.6, 1.15, -1.9]]; L.add(strip(pts, .17, 26, 8, .5), 0xc9c6bd); pts.forEach(p => L.add(cyl(.13, .1, 1.1), 0xb9b6ad, p[0] * .96, 0, p[2]));
    const cv = new T.CatmullRomCurve3(pts.map(p => new T.Vector3(p[0], p[1] + .28, p[2]))), cars = [0, 1, 2].map(() => { const Q = new Lump({ wob: 0, ao: 0 }); Q.add(box(.3, .32, .74, .08), C.white); Q.add(box(.32, .07, .75, .02), C.blue, 0, -.07, 0); Q.add(box(.315, .1, .58, .02), C.win, 0, .06, 0, { glow: 1 }); const m = Q.mesh(); G.add(m); return m; });
    return t => cars.forEach((m, i) => { const u = (t * .07 + 1 - i * .085) % 1.25; m.visible = u > .01 && u < .99; if (m.visible) { cv.getPointAt(u, m.position); m.lookAt(m.parent.localToWorld(cv.getPointAt(Math.min(1, u + .01)))); } });
  });

  scene((G, L) => {                                                                // 1 新竹：風車、晶片、米粉
    L.push(-.2, 0, -.9, .25); L.add(box(1.9, .22, 1.9, .06), 0x1f5b45, 0, 1.15, 0, { r: [1.15, 0, 0] });
    L.push(0, 1.15, 0, 0, 1, 1.15); L.add(box(1.05, .2, 1.05, .05), 0x2a2b30, 0, .15, 0); L.add(box(.72, .05, .72, .02), 0x777d86, 0, .27, 0);
    for (let i = 0; i < 6; i++) for (let a = 0; a < 4; a++) { const q = (i - 2.5) * .24; L.add(box(.09, .07, .36, .02), C.gold, Math.sin(a * Math.PI / 2) * .72 + Math.cos(a * Math.PI / 2) * q, .14, Math.cos(a * Math.PI / 2) * .72 - Math.sin(a * Math.PI / 2) * q, { r: [0, a * Math.PI / 2, 0] }); } L.pop(); L.pop();
    for (const r of [0, 1]) { L.push(-2.1 + r * .1, 0, .35 + r * 1.05, .15); for (const s of [-.85, .85]) L.add(cyl(.05, .05, .75), C.wood, s, 0, 0); L.add(box(1.85, .06, .5, .02), C.wood, 0, .72, 0, { r: [.35, 0, 0] }); for (let i = 0; i < 6; i++) { L.add(torus(.13, .05), 0xfbf3df, -.72 + i * .29, .82, .02, { r: [1.9, 0, 0], s: [1, .75, 1] }); L.add(ball(.08), 0xfbf3df, -.72 + i * .29, .81, .02, { s: [1, .5, 1] }); } L.pop(); }   // 曬米粉
    L.push(1.9, 0, .95); L.add(lathe([[0, .06], [.3, .05], [.36, .1], [.62, .42], [.72, .62], [.66, .6], [.4, .3], [0, .3]]), C.white); L.add(cyl(.6, .6, .06, .02), 0xe7c98a, 0, .46, 0); L.add(torus(.67, .03), C.blue, 0, .58, 0, { r: [Math.PI / 2, 0, 0] });
    [[-.2, .1], [.22, .16], [0, -.24], [.28, -.2], [-.3, -.22]].forEach(p => L.add(ball(.19), 0xc79a78, p[0], .58, p[1])); for (let i = 0; i < 7; i++) L.add(box(.07, .03, .05, .01), C.green, Math.cos(i * 2.2) * .4, .53, Math.sin(i * 2.2) * .38); L.pop();      // 貢丸湯
    shop(L, 2.5, -.9, { n: 3, col: 0xe9d6b4, top: C.blue, ry: -.4 }); shop(L, 1.6, -1.7, { n: 2, col: 0xd7dfe2, top: C.grey, add: 0, w: 1.2 }); tree(L, -2.9, -.6, 1, 1); tree(L, .9, .2, .7, 1); tree(L, -1.6, -2.3, 1.1, 1); tree(L, 2.9, .1, .7);
    const rot = [[-2.1, -1.5, 3.1, 1], [.75, -2.5, 3.5, 1.1]].map(([x, z, h, s], k) => { L.add(cyl(.13, .07, h, .03), C.white, x, 0, z); L.add(box(.18, .2, .4, .06), C.white, x, h, z + .05); const Q = new Lump({ wob: 0, ao: 0 }); Q.add(ball(.13), C.red); for (let i = 0; i < 3; i++) Q.add(strip([[0, .05, 0], [.05, .6, 0], [0, 1.35, 0]], [.05, .12, .02], 10, 8, .3, [0, 0, 1]), C.white, 0, 0, 0, { r: [0, 0, i * TAU / 3], s }); const m = put(G, Q.mesh(), x, h, z + .32); m.rotation.z = k; return m; });
    return (t, dt) => rot.forEach((m, i) => m.rotation.z -= dt * (1.5 + i * .4));
  });

  scene((G, L) => {                                                                // 2 台中：珍奶、太陽餅、夜市攤
    L.push(.1, 0, -.7); const tea = 0xc9905c; L.add(cyl(.82, 1.06, 2.3, .1, 26), tea, 0, .05, 0, { c2: 0xe3b98a });
    for (let i = 0; i < 46; i++) { const y = .2 + Math.pow(rnd(), 1.5) * .75, a = rnd() * TAU, r = .8 + (y / 2.3) * .24; L.add(ball(.115, .7), 0x2a1712, Math.cos(a) * r, y, Math.sin(a) * r, { ao: 0 }); }
    L.add(cyl(1.1, 1.1, .14, .05, 26), C.white, 0, 2.32, 0); L.add(lathe([[1.02, 0], [1, .12], [.78, .3], [.4, .42], [0, .46]]), 0xfff6e6, 0, 2.42, 0); L.add(cyl(.11, .11, 1.9, .02, 12), 0xf06a86, .25, 2.1, 0, { r: [0, 0, -.16] });
    L.add(box(1.2, .62, .05, .02), C.red, 0, 1.3, .955, { r: [-.1, 0, 0] }); L.pop();
    put(G, sign('珍奶', 1.1, .54, { bg: '#d8322a' }), .1, 1.3, .3).rotation.x = -.1;
    for (const [x, z, c, ry, n] of [[-2.2, -.3, C.red, .35, '大雞排'], [2.25, -.35, C.blue, -.35, '蚵仔煎']]) {                // 攤車
      L.push(x, 0, z, ry); L.add(box(1.4, .7, .8, .05), 0xd9dcdb, 0, .5, 0); L.add(box(1.3, .08, .7, .03), 0x8a8f92, 0, .9, 0); for (const s of [-.6, .6]) { L.add(cyl(.035, .035, 1.25), C.grey, s, .8, -.3); L.add(cyl(.035, .035, 1.05), C.grey, s, .8, .4); L.add(cyl(.16, .16, .1, .03), C.black, s, .16, .36, { r: [Math.PI / 2, 0, 0] }); }
      for (let i = 0; i < 8; i++) L.add(box(.2, .06, 1.15, .03), i % 2 ? C.white : c, -.7 + i * .2, 1.98, .08, { r: [.2, 0, 0] });
      for (let i = 0; i < 4; i++) L.add(ball(.11), i % 2 ? 0xd98a35 : 0xe6b04a, -.42 + i * .27, 1.0, .1, { s: [1.1, .7, 1] }); for (const s of [-.45, 0, .45]) L.add(ball(.07), 0xfff0b0, s, 1.72, .45, { glow: 1, wob: 0 }); L.pop();
      const S = sign(n, 1.2, .34, { bg: '#fff6e0', fg: '#d8322a', line: '#d8322a' }); put(G, S, x + Math.sin(ry) * .43, .5, z + Math.cos(ry) * .43, ry);
    }
    L.push(-1.25, 0, 1.45); L.add(cyl(.55, .6, .08, .03), C.white, 0, 0, 0); [[-.18, .08, .1], [.2, .08, .02], [0, .24, .04]].forEach(p => { L.add(cyl(.27, .25, .15, .06), 0xe8bd72, p[0], p[1], p[2], { c2: 0xf3d596 }); L.add(ball(.05), 0xd8322a, p[0], p[1] + .15, p[2], { s: [1, .25, 1] }); }); L.pop();
    shop(L, -1.5, -2.1, { n: 3, col: 0xf1d2a4, top: C.orange, tank: 1 }); shop(L, 1.6, -2.2, { n: 4, col: 0xdbe2dd, top: C.green }); tree(L, 2.9, .9, .8); tree(L, -3, .8, .85); tree(L, 2.8, -1.7, 1); tree(L, 1.35, 1.35, .6);
  });

  scene((G, L) => {                                                                // 3 南投：日月潭
    const lake = []; for (let i = 0; i < 36; i++) { const a = i / 36 * TAU, r = 2.55 + .28 * Math.sin(a * 2 + .6) + .18 * Math.sin(a * 3 + 2); lake.push([Math.cos(a) * r, Math.sin(a) * r * .68]); }
    L.add(slab(lake.map(p => [p[0] * 1.08, p[1] * 1.1]), .12, .05), C.sand, .1, .03, .35, { r: [-Math.PI / 2, 0, 0] }); L.add(slab(lake, .12, .05), 0x2f97ad, .1, .075, .35, { r: [-Math.PI / 2, 0, 0], ao: 0 });
    for (let i = 0; i < 7; i++) L.add(strip([[-.25, 0, 0], [0, .02, .05], [.25, 0, 0]], .018, 8, 5), 0xa9dbe2, -1.4 + rnd() * 3, .17, -.4 + rnd() * 1.5, { ao: 0 });
    L.add(rock(.9, .5, .7, 2, .1), 0x6f9a42, .35, .2, .1); tree(L, .25, .05, .7, 0, .38); tree(L, .55, .2, .5, 0, .34); L.add(ball(.1), C.white, .05, .48, .35, { s: [1.3, .8, .7] });
    [[-2.2, -1.9, 1.5, 1.5], [-.9, -2.5, 1.9, 1.9], [.9, -2.5, 2.3, 2.2], [2.5, -1.8, 1.7, 1.7]].forEach((p, i) => hill(L, p[2] * 1.5, p[3], 1.7, i + 3, .1, .8, [0x4b8a45, 0x3f7d4a, 0x55934a, 0x448348][i], p[0], p[3] * .32, p[1], 20, .25));
    L.push(1.05, 1.55, -2.1);                                                      // 慈恩塔
    for (let i = 0; i < 5; i++) { const r = .42 - i * .055; L.add(cyl(r, r * .95, .3, .02, 8), 0xe9d9bc, 0, i * .34, 0); L.add(cyl(r * 1.55, r * .8, .13, .03, 8), 0xc9502f, 0, i * .34 + .26, 0); L.add(box(.1, .14, .03, .01), C.win, 0, i * .34 + .13, r * .93, { glow: 1, wob: 0 }); } L.add(cyl(.05, .01, .4), C.gold, 0, 1.72, 0); L.pop();
    for (let r = 0; r < 4; r++) for (let i = 0; i < 6; i++) L.add(ball(.17, .8), r % 2 ? 0x5fa23c : 0x4b9139, -2.9 + i * .3, .16 + (3 - r) * .09, -1.1 + r * .32 + i * .06, { s: [1.15, .7, .7] });   // 茶園
    for (const [x, z, s] of [[2.95, .2, .9], [2.7, 1.5, .8], [-2.9, 1.4, .9], [-3.1, .5, .75], [2.95, -.8, 1]]) tree(L, x, z, s, 1);
    L.add(box(.5, .07, 1.3, .03), C.wood, -1.35, .24, 1.6); for (const s of [-.2, .2]) for (const q of [-.5, .4]) L.add(cyl(.04, .04, .4), C.brown, -1.35 + s, 0, 1.6 + q);
    const mk = (c, r) => { const Q = new Lump({ wob: 0, ao: .2 }); boat(Q, 0, 0, 0, 0, c); if (r) { Q.add(box(.66, .26, .34, .05), C.white, -.05, .4, 0); Q.add(box(.8, .05, .44, .02), C.red, -.05, .56, 0); } else { Q.add(cyl(.1, .07, .3), C.red, .1, .28, 0); Q.add(ball(.1), C.white, .1, .66, 0); Q.add(cyl(.16, .01, .1, .01, 10), C.sand, .1, .72, 0); } const m = Q.mesh(); G.add(m); return m; }, b1 = mk(C.white, 1), b2 = mk(C.wood, 0); b2.scale.setScalar(.75);
    return t => { const a = t * .16; b1.position.set(.1 + Math.cos(a) * 1.65, .1 + Math.sin(t * 1.6) * .02, .35 + Math.sin(a) * .95); b1.rotation.y = -a - Math.PI / 2; b2.position.set(-.9 + Math.sin(t * .2) * .2, .1 + Math.sin(t * 1.9) * .02, .75); b2.rotation.y = .5 + Math.sin(t * .3) * .2; };
  });

  scene((G, L) => {                                                                // 4 嘉義：阿里山小火車、神木、雲海
    [[0, -1.7, 4.6, 2.3, 2.2], [-2, -1.1, 2.6, 1.5, 2], [2.1, -1, 2.6, 1.7, 2]].forEach((p, i) => hill(L, p[2], p[3], p[4], i + 8, .09, .75, [0x47824a, 0x5a9145, 0x3c7648][i], p[0], p[3] * .3, p[1], 22, .22));
    const P = []; for (let i = 0; i < 24; i++) { const a = i / 24 * TAU; P.push(new T.Vector3(Math.cos(a) * 2.75, .62 + .35 * Math.sin(a + 2.6), Math.sin(a) * 1.75 - .25)); } const cv = new T.CatmullRomCurve3(P, true);
    for (let i = 0; i < 64; i++) { const p = cv.getPointAt(i / 64), t = cv.getTangentAt(i / 64); L.add(box(.42, .05, .09, .02), C.brown, p.x, p.y, p.z, { r: [0, Math.atan2(t.x, t.z), 0] }); if (i % 4 === 0) { L.add(cyl(.05, .045, p.y, .01, 8), C.wood, p.x + t.z * .14, 0, p.z - t.x * .14); L.add(cyl(.05, .045, p.y, .01, 8), C.wood, p.x - t.z * .14, 0, p.z + t.x * .14); } }
    for (const s of [-.12, .12]) { const q = []; for (let i = 0; i <= 40; i++) { const p = cv.getPointAt(i / 40 % 1), t = cv.getTangentAt(i / 40 % 1); q.push([p.x + t.z * s, p.y + .05, p.z - t.x * s]); } L.add(strip(q, .022, 90, 5), 0x8f9499); }
    for (const [x, z, h, r] of [[-.75, -.35, 3.1, .34], [.35, -.15, 3.7, .42], [1.3, -.75, 3, .3]]) {                       // 神木
      L.add(bend(cyl(r * 1.5, r * .55, h, .05, 14), (a, y, c) => { const k = 1 + .35 * Math.exp(-y * 2.4) + .07 * Math.sin(Math.atan2(c, a) * 6); return [a * k, y, c * k]; }), 0x8a5533, x, 0, z, { c2: 0x9d6b45 });
      for (let i = 0; i < 9; i++) { const a = i * 2.4, y = h * (.58 + i * .05); L.add(ball(.42), i % 2 ? 0x2f6c41 : 0x3b7d47, x + Math.cos(a) * .42, y, z + Math.sin(a) * .42, { s: [1, .55, 1], ao: .5 }); } L.add(ball(.45), 0x3b7d47, x, h + .1, z, { s: [1, .7, 1] });
    }
    for (const [x, z, s] of [[-2.9, .9, .85], [2.95, .8, .9], [-1.9, -2.3, 1.1], [1.9, -2.3, 1.2], [.3, -2.6, 1.3], [-.1, 2, .55], [-3.2, -.6, 1]]) tree(L, x, z, s, 1);
    L.push(-1.6, 0, .55, .2); L.add(box(1, .5, .6, .05), C.wood, 0, .3, 0); L.add(box(1.3, .08, .95, .03), C.dred, 0, .62, .05, { r: [.14, 0, 0] }); L.add(box(.3, .22, .03, .01), C.win, -.2, .33, .31, { glow: 1, wob: 0 }); L.pop();
    const red = 0xc8281f, cars = [0, 1, 2, 3].map(i => { const Q = new Lump({ wob: 0, ao: 0 }); if (!i) { Q.add(box(.36, .34, .74, .07), red, 0, .26, 0); Q.add(box(.38, .06, .76, .02), C.white, 0, .2, 0); Q.add(box(.3, .14, .05, .02), C.win, 0, .33, .36, { glow: 1 }); Q.add(ball(.05), 0xfff3c4, 0, .16, .38, { glow: 1 }); } else { Q.add(box(.36, .36, .66, .07), red, 0, .27, 0); Q.add(box(.38, .05, .67, .02), C.cream, 0, .4, 0); Q.add(box(.375, .13, .5, .02), C.win, 0, .3, 0, { glow: 1 }); } Q.add(box(.28, .1, .6, .02), C.black, 0, .08, 0); const m = Q.mesh(); G.add(m); return m; });
    const cl = [[-2.6, .5, 1.9, .42], [2.3, .45, 1.9, .48], [3.1, 1.3, -1.2, .55], [-3.1, 1.2, -1.5, .5]].map(c => { const m = cloud(c[3]); m.position.set(c[0], c[1], c[2]); G.add(m); return m; });
    return t => { cars.forEach((m, i) => { const u = (t * .035 + 1 - i * .047) % 1; cv.getPointAt(u, m.position); m.position.y += .05; m.lookAt(m.parent.localToWorld(cv.getPointAt((u + .012) % 1).add(new T.Vector3(0, .05, 0)))); }); cl.forEach((m, i) => m.position.x += Math.sin(t * .3 + i * 2) * .0016); };
  });

  scene((G, L) => {                                                                // 5 台南：廟、安平古堡、擔仔麵
    temple(L, .35, -1.15, 2.7, 1.6, 1.12);
    L.push(-2.35, 0, -1.1, .2); L.add(box(1.5, .6, 1.3, .05), C.brick, 0, .3, 0); for (let i = 0; i < 6; i++) L.add(box(.16, .14, .14, .03), C.brick, -.65 + i * .26, .66, .58); L.add(cyl(.3, .26, 1.5, .04, 8), C.white, .1, .6, -.1); L.add(cyl(.36, .36, .1, .03, 8), C.brick, .1, 2.0, -.1); L.add(cyl(.24, .24, .32, .03, 8), C.white, .1, 2.1, -.1); L.add(cyl(.34, .03, .4, .03, 8), C.red, .1, 2.42, -.1); L.add(box(.1, .18, .03, .01), C.win, .1, 2.26, .14, { glow: 1, wob: 0 }); L.pop();   // 安平古堡
    L.push(-1.75, 0, 1.05, .25); for (const s of [-.62, .62]) { L.add(cyl(.28, .3, .5, .04), C.wood, s, 0, 0); L.add(cyl(.24, .24, .08, .02), s < 0 ? 0xe7c07a : C.grey, s, .48, 0); L.add(strip([[s - .2, .5, 0], [s, 1.05, 0], [s + .2, .5, 0]], .025, 10, 6), C.brown); } L.add(strip([[-.9, 1.0, 0], [0, 1.1, 0], [.9, 1.0, 0]], .05, 12, 7), 0x8a5a32); lantern(L, 0, .82, 0, 1.5); L.pop();
    L.push(1.95, 0, 1.15); L.add(lathe([[0, .06], [.3, .05], [.36, .1], [.6, .4], [.7, .6], [.64, .58], [.4, .3], [0, .3]]), 0xf3ead8, 0, 0, 0); L.add(torus(.65, .03), C.red, 0, .56, 0, { r: [Math.PI / 2, 0, 0] }); L.add(cyl(.58, .58, .06, .02), 0xb8622f, 0, .44, 0);
    for (let i = 0; i < 9; i++) L.add(strip([[-.4, .5, -.3 + i * .07], [0, .56, -.25 + i * .07], [.4, .5, -.3 + i * .08]], .03, 10, 6), 0xf5dc96, 0, 0, 0, { ao: 0 }); L.add(strip([[-.14, .62, 0], [0, .68, .08], [.15, .62, .02], [.1, .6, -.1]], [.03, .07, .07, .03], 12, 7), 0xf08a5a); L.add(ball(.2), 0x7a4023, -.15, .56, -.15, { s: [1.2, .5, 1] }); L.pop();     // 擔仔麵
    tree(L, 2.9, -.6, .95); tree(L, 2.6, -1.9, 1.1); tree(L, -3.05, .6, .75); tree(L, -1.6, -2.4, 1); tree(L, .2, 1.5, .45); shop(L, 2.35, -2.7, { n: 2, col: 0xe8cfa2, top: C.brick });
    const sm = [0, 1, 2].map(i => { const Q = new Lump({ wob: 0, ao: 0 }); Q.add(ball(.12), 0xfffaf0); const m = Q.mesh(); G.add(m); return m; });
    return t => sm.forEach((m, i) => { const u = (t * .3 + i / 3) % 1; m.position.set(1.95 + Math.sin(u * 5 + i) * .1, .8 + u * 1.1, 1.15); m.scale.setScalar(Math.sin(u * Math.PI) * .9 + .01); });
  });

  scene((G, L) => {                                                                // 6 高雄：港口、貨櫃、高樓
    L.add(slab([[-3.5, -1.5], [3.5, -1.5], [3.3, .6], [-3.3, .6]], .14, .05), 0x2b86ab, 0, .03, .5, { r: [-Math.PI / 2, 0, 0], ao: 0 }); for (let i = 0; i < 9; i++) L.add(strip([[-.25, 0, 0], [0, .02, .05], [.25, 0, 0]], .018, 8, 5), 0xa9dbe2, -2.8 + rnd() * 5.6, .13, .2 + rnd() * 1.5, { ao: 0 });
    L.push(-.55, 0, -1.9); for (const s of [-.42, .42]) L.add(box(.46, 1.9, .8, .05), 0x7f9fb0, s, .95, 0); L.add(box(1.34, 1.5, .84, .05), 0x8fb0bf, 0, 2.6, 0); L.add(taper(.7, 1, .6, .6), 0x7f9fb0, 0, 3.8, 0); L.add(cyl(.04, .01, .5), C.white, 0, 4.3, 0); for (let r = 0; r < 6; r++) for (const q of [-.42, 0, .42]) if (r > 2 || q) L.add(box(.2, .12, .03, .01), C.win, q, .5 + r * .5, .43, { glow: 1, wob: 0 }); L.pop();   // 高樓，中間有大洞
    const cc = [C.red, C.blue, C.yellow, C.teal, C.orange, C.green]; for (let c = 0; c < 4; c++) for (let h = 0; h < [3, 2, 3, 1][c]; h++) { const k = cc[(c * 2 + h) % 6]; L.push(1.1 + (c % 2) * 1.02, 0, -1.0 - Math.floor(c / 2) * .62); L.add(box(.96, .42, .5, .03), k, 0, .24 + h * .44, 0); for (let i = 0; i < 6; i++) L.add(box(.05, .34, .04, .01), new T.Color(k).offsetHSL(0, 0, -.06).getHex(), -.38 + i * .15, .24 + h * .44, .25, { ao: 0 }); L.pop(); }
    L.push(2.35, 0, -.55); const or = 0xe5502c; for (const x of [-.45, .45]) for (const z of [-.5, .35]) L.add(box(.12, 2.1, .12, .03), or, x, 1.05, z); for (const z of [-.5, .35]) L.add(box(1.05, .12, .12, .03), or, 0, 2.05, z); L.add(box(.2, .16, 3.1, .04), or, 0, 2.2, .55); L.add(strip([[0, 2.2, -.5], [0, 2.9, -.1], [0, 2.25, 1.8]], .04, 12, 6), or); L.add(box(.5, .3, .35, .04), C.white, 0, 2, .5); L.add(cyl(.02, .02, .7), C.black, 0, 1.3, 1.4); L.add(box(.8, .32, .42, .03), C.teal, 0, 1.16, 1.4); L.pop();       // 橋式起重機
    shop(L, -2.1, -1.5, { n: 3, col: 0xf0d5a5, top: C.blue, tank: 1 }); shop(L, -3, -1.2, { n: 2, col: 0xe3a98d, top: C.green, ry: .3 }); tree(L, -1.6, -.6, .75, 2); tree(L, -2.7, -.35, .7, 2); tree(L, .55, -2.6, 1);
    const Q = new Lump({ wob: .01, ao: .3 }); Q.add(bend(box(3.1, .55, .95, .12), (a, b, c) => [a + (a > 0 ? b * .35 : 0), b, c * (a > .6 ? 1 - (a - .6) * .85 : 1) * (1 + b * .25)]), 0x263a66, 0, .2, 0); Q.add(box(2.7, .06, .8, .02), C.red, -.1, .47, 0); Q.add(box(.5, .7, .66, .05), C.white, -1.15, .84, 0); Q.add(box(.54, .12, .7, .02), C.win, -1.15, 1.0, 0, { glow: 1 }); Q.add(cyl(.1, .1, .36), C.orange, -1.3, 1.18, 0); for (let i = 0; i < 4; i++) for (let h = 0; h < 2; h++) Q.add(box(.4, .22, .6, .02), cc[(i + h * 2) % 6], -.55 + i * .44, .62 + h * .24, 0); const ship = Q.mesh(); G.add(ship);
    return t => { ship.position.set(-1 + Math.sin(t * .12) * .7, .02 + Math.sin(t * 1.2) * .025, .8); ship.rotation.z = Math.sin(t * .9) * .012; };
  });

  scene((G, L) => {                                                                // 7 屏東：鵝鑾鼻燈塔、黑鮪魚
    L.add(rock(4.6, 1.5, 2.6, 4, .1, .7), 0x86b04a, -.7, .15, -1.1, { cf: (x, y) => y > .2 ? 0x7ba44a : 0xd8b67c }); forest(L, rock(4.6, 1.5, 2.6, 4, .1, .7), -.7, .15, -1.1, 22, .13, undefined, (x, y, z) => z < -1.9 || x > .6 || x < -2);
    L.push(-.9, .72, -1.2); L.add(cyl(.5, .36, 2.3, .05, 22), C.white, 0, 0, 0); L.add(cyl(.56, .56, .12, .04, 22), C.white, 0, 2.28, 0); L.add(torus(.53, .03), C.black, 0, 2.52, 0, { r: [Math.PI / 2, 0, 0] }); for (let i = 0; i < 10; i++) L.add(cyl(.015, .015, .16, .005, 6), C.black, Math.cos(i * .628) * .53, 2.38, Math.sin(i * .628) * .53); L.add(cyl(.28, .28, .42, .03, 14), 0xfff0b8, 0, 2.38, 0, { glow: 1, wob: 0 }); L.add(lathe([[.38, 0], [.36, .06], [.2, .26], [0, .34]]), 0x2b2b30, 0, 2.78, 0); L.add(ball(.06), C.gold, 0, 3.15, 0); L.add(box(.24, .44, .05, .02), 0x394b57, 0, .24, .47); for (const y of [.95, 1.6]) L.add(box(.14, .2, .05, .02), 0x394b57, 0, y, .42);
    L.add(box(1.3, .5, .7, .05), C.white, 1.05, .1, .1); L.add(box(1.4, .08, .82, .03), 0xcfc8ba, 1.05, .38, .1); L.pop();
    tree(L, .95, -1.6, 1.15, 2, .6); tree(L, -2.3, -.9, 1, 2, .55); tree(L, 1.55, -.75, .95, 2, .2); tree(L, -2.9, -1.5, 1.05, 2, .2);
    L.add(slab([[-3.6, -1.1], [3.6, -1.1], [3.4, 1.15], [1.2, .9], [-.6, .55], [-3.3, .8]], .12, .05), 0x2c93b8, 0, .03, .95, { r: [-Math.PI / 2, 0, 0], ao: 0 }); for (let i = 0; i < 9; i++) L.add(rock(.36 + rnd() * .3, .3, .36, i, .2), i % 2 ? 0xa98f74 : 0xc2a888, -3 + i * .72, .12, .35 - Math.abs(i - 3) * .05 + rnd() * .2);
    for (let i = 0; i < 9; i++) { const a = i / 9 * TAU; L.add(strip([[Math.cos(a) * .3, .05, Math.sin(a) * .2], [Math.cos(a) * .5, .45, Math.sin(a) * .32], [Math.cos(a) * .66, .3, Math.sin(a) * .42]], [.05, .08, .03], 8, 7), 0xe9f6f4, 1.65, .1, 1.2, { ao: 0 }); }
    const F = new Lump({ wob: 0, ao: 0 }); F.add(bend(new T.SphereGeometry(1, 30, 18), (x, y, z) => { const k = Math.pow(Math.max(0, 1 - Math.abs(x)), .1) * (x < 0 ? 1 - Math.pow(-x, 2.2) * .55 : 1); return [x * 1.35, y * .5 * k, z * .36 * k]; }), 0, 0, 0, 0, { cf: (x, y) => y > .02 ? 0x1d2f55 : y > -.16 ? 0x5f7f9c : 0xe5ebe8 });
    for (const s of [-1, 1]) { F.add(strip([[0, 0, 0], [-.18, s * .42, 0], [-.42, s * .72, 0]], [.08, .13, .02], 10, 8, .3, [0, 0, 1]), 0x1d2f55, -1.28, 0, 0); F.add(ball(.06), C.white, 1, .1, s * .225, { s: [1, 1, .5] }); F.add(ball(.035), C.black, 1.02, .1, s * .25); F.add(strip([[0, 0, 0], [-.3, -.1, s * .12], [-.55, -.12, s * .1]], [.07, .07, .02], 9, 7, .4), 0x24375e, .5, -.06, s * .33); }
    F.add(strip([[0, 0, 0], [-.12, .3, 0], [-.36, .46, 0]], [.1, .09, .02], 9, 8, .3, [0, 0, 1]), 0x1d2f55, .1, .44, 0); F.add(strip([[0, 0, 0], [-.1, -.24, 0], [-.3, -.4, 0]], [.08, .07, .02], 9, 8, .3, [0, 0, 1]), C.yellow, -.35, -.4, 0); for (let i = 0; i < 5; i++) for (const s of [-1, 1]) F.add(ball(.05), C.yellow, -.55 - i * .13, s * (.34 - i * .05), 0, { s: [.8, .9, .4] });
    const fish = F.mesh(Clay.matFine); fish.scale.setScalar(.95); G.add(fish);
    const bm = new T.MeshBasicMaterial({ color: 0xfff0b0, transparent: true, opacity: 0, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending }), bg = new T.ConeGeometry(.9, 7, 20, 1, true); bg.translate(0, -3.5, 0); bg.rotateZ(Math.PI / 2); const beam = new T.Mesh(bg, bm); beam.position.set(-.9, 3.3, -1.2); G.add(beam);
    return (t, dt, n) => { const u = (t * .22) % 1, a = Math.min(1, u / .62); fish.visible = u < .66; fish.position.set(.75 + a * 1.9, .05 + Math.sin(a * Math.PI) * 1.55, 1.25); fish.rotation.z = Math.cos(a * Math.PI) * .95; beam.rotation.y = t * .7; bm.opacity = n * .22; };
  });

  scene((G, L) => {                                                                // 8 台東：熱氣球、稻田、拼板舟
    [[-1.9, -2, 2.4, 1.6, 1.8], [.1, -2.3, 2.8, 2, 1.8], [2.1, -1.9, 2.3, 1.5, 1.8]].forEach((p, i) => hill(L, p[2], p[3], p[4], i + 20, .1, .8, [0x4b8c4a, 0x417f4d, 0x59964b][i], p[0], p[3] * .28, p[1], 24, .24));
    for (let r = 0; r < 4; r++) for (let i = 0; i < 4; i++) { const k = [0xe5c24d, 0xa9c64b, 0x86b845, 0xd8b43f][(r + i * 3) % 4]; L.add(box(1.02, .2, .62, .06), k, -1.35 + i * 1.06 - r * .12, .1 + (3 - r) * .03, -.95 + r * .66); for (let j = 0; j < 4; j++) L.add(strip([[-.44, 0, 0], [0, .03, 0], [.44, 0, 0]], .03, 6, 5), new T.Color(k).offsetHSL(0, 0, .06).getHex(), -1.35 + i * 1.06 - r * .12, .21 + (3 - r) * .03, -1.16 + r * .66 + j * .14, { ao: 0 }); }
    L.push(-2.75, 0, 1.2, .5); const bt = bend(box(1.9, .36, .5, .1), (a, b, c) => [a, b + Math.pow(Math.abs(a) / .95, 3) * .62, c * (1 - Math.pow(Math.abs(a) / .97, 2.2) * .85) * (1 + b * .6)]); L.add(bt, 0, 0, .24, 0, { cf: (x, y) => { const b = y - Math.pow(Math.abs(x) / .95, 3) * .62; return b > .1 ? 0xc3271f : b > -.03 ? 0xf5efe4 : 0x1f1d20; } }); for (const s of [-.5, 0, .5]) { L.add(cyl(.1, .1, .03, .01), C.red, s, .3, .25, { r: [Math.PI / 2, 0, 0], ao: 0 }); L.add(cyl(.05, .05, .05, .01), C.black, s, .3, .25, { r: [Math.PI / 2, 0, 0], ao: 0 }); } L.pop();   // 拼板舟
    tree(L, 2.9, .2, .9); tree(L, 2.8, 1.4, .6, 2); tree(L, -2.9, -.5, .95); tree(L, -2.2, 2, .6, 2); L.push(2.4, 0, -.7, -.3); L.add(box(.8, .44, .6, .05), C.white, 0, .22, 0); L.add(roof(1.1, .9, .3, .02), C.brick, 0, .5, 0); L.pop();
    const mk = (cs, s) => { const Q = new Lump({ wob: 0, ao: .25, base: -1 }); Q.add(bend(new T.SphereGeometry(1, 32, 20), (x, y, z) => { const k = y < 0 ? 1 - Math.pow(-y, 1.7) * .62 : 1; return [x * k, y * (y < 0 ? 1.28 : 1), z * k]; }), 0, 0, 0, 0, { cf: (x, y, z) => cs[((Math.floor((Math.atan2(z, x) / TAU + 1) * 16 + .01) % 16) + (Math.abs(y) < .16 ? 1 : 0)) % cs.length] }); Q.add(cyl(.16, .2, .3, .04, 10), C.wood, 0, -1.95, 0); for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + .7; Q.add(strip([[Math.cos(a) * .17, -1.68, Math.sin(a) * .17], [Math.cos(a) * .34, -1.2, Math.sin(a) * .34]], .012, 4, 5), C.brown); } Q.add(ball(.1), 0xffb347, 0, -1.48, 0, { glow: 1, s: [.7, 1.2, .7] }); const m = Q.mesh(); m.scale.setScalar(s); G.add(m); return m; };
    const B = [[mk([C.red, C.yellow, C.white, C.yellow], .92), -1.35, 3.1, -.9], [mk([C.blue, C.white], .74), 1.35, 3.75, -1.3], [mk([C.orange, C.pink, C.teal, C.white], .56), .35, 2.35, .5]];
    return t => B.forEach(([m, x, y, z], i) => { m.position.set(x + Math.sin(t * .25 + i * 2) * .22, y + Math.sin(t * .45 + i * 1.7) * .22, z); m.rotation.y = t * .12 + i; });
  });

  scene((G, L) => {                                                                // 9 花蓮：太魯閣峽谷、長春祠、紅橋
    const st = (x, y) => { const k = Math.sin(y * 9 + Math.sin(x * 3) * 1.3); return k > .55 ? 0x8d9498 : k > -.2 ? 0xd9d6cc : 0xbfc0ba; };
    L.add(rock(2.5, 5, 2.6, 31, .09, .35), 0, -2.05, 1.75, -1, { cf: st }); L.add(rock(2.3, 4.4, 2.5, 34, .1, .35), 0, 2.2, 1.5, -1.25, { cf: st }); L.add(rock(3, 3.4, 1.2, 37, .1, .5), 0, .1, 1, -2.7, { cf: st });
    for (const [x, y, z, s] of [[-2.3, 4.05, -1, .9], [-1.6, 3.95, -1.4, .75], [2.2, 3.55, -1.2, .9], [2.8, 3.2, -.8, .7], [-2.9, 3.7, -.6, .7], [.2, 2.6, -2.7, .9], [-.6, 2.5, -2.6, .7]]) tree(L, x, z, s, s > .8 ? 1 : 0, y);
    L.add(bend(box(1.5, .12, 5.2, .05), (x, y, z) => [x + Math.sin(z * .8) * .35, y, z]), 0x3aa6b5, .1, .08, 0, { ao: 0 }); for (let i = 0; i < 8; i++) L.add(rock(.3 + rnd() * .25, .28, .3, i + 40, .15), 0xe4e1d7, (i % 2 ? .9 : -.65) + rnd() * .15 + Math.sin((-2 + i * .55) * .8) * .35, .12, -1.8 + i * .5);
    L.push(.1, 1.15, .35); L.add(strip([[-1.5, 0, 0], [0, .22, 0], [1.5, 0, 0]], .12, 18, 8, .5), C.white); for (const z of [-.2, .2]) { L.add(strip([[-1.5, .28, z], [0, .5, z], [1.5, .28, z]], .045, 18, 7), C.red); for (let i = 0; i < 9; i++) { const x = -1.35 + i * .34; L.add(cyl(.03, .03, .28, .01, 7), C.red, x, .22 - x * x * .1, z); } } L.pop();
    L.push(-1.05, .95, .55, .55); L.add(box(1.1, .1, .7, .03), C.white, 0, 0, 0); L.add(box(.8, .4, .4, .03), 0xc8553a, 0, .25, -.05); for (const s of [-.38, 0, .38]) L.add(cyl(.045, .045, .4, .01, 9), C.red, s, .05, .24); L.add(roof(1.25, .85, .26, .14), 0xd68a2c, 0, .5, 0); L.add(box(.2, .2, .03, .01), C.win, 0, .25, .17, { glow: 1, wob: 0 }); L.pop();   // 長春祠
    L.add(strip([[-.72, 1.0, .75], [-.62, .6, .95], [-.55, .12, 1.05]], [.1, .13, .2], 12, 8, .5), 0xeaf7f6, 0, 0, 0, { ao: 0 });
    for (const [x, z, s] of [[2.9, .9, .8], [1.6, 1.3, .6], [-2.7, 1.1, .85], [-3.2, .3, .7], [3.3, -.1, .8]]) tree(L, x, z, s, 1);
    const dr = [0, 1, 2, 3].map(i => { const Q = new Lump({ wob: 0, ao: 0 }); Q.add(ball(.05), 0xf2fbfa); const m = Q.mesh(); G.add(m); return m; });
    return t => dr.forEach((m, i) => { const u = (t * .8 + i / 4) % 1; m.position.set(-.72 + u * .18 + Math.sin(i * 7) * .07, 1 - u * .85, .8 + u * .3); });
  });

  scene((G, L) => {                                                                // 10 宜蘭：雪隧、三星蔥、龜山島
    hill(L, 5.2, 3.3, 2.4, 51, .09, .75, 0x447f4b, -.5, .75, -1.7, 95, .25, { ok: (x, y, z) => !(z > -1.05 && y < 1.75 && x > -2.2 && x < 0) });
    L.push(-1.1, 0, -.5); L.add(slab([[-.95, 0], [-.58, 0], [-.58, .55], [-.4, .88], [0, 1.02], [.4, .88], [.58, .55], [.58, 0], [.95, 0], [.95, 1.4], [-.95, 1.4]], .4, .05), 0xd5cdbb, 0, 0, 0); L.add(box(1.2, 1.05, .1, .02), 0x1b1a20, 0, .5, -.14, { ao: 0 }); L.pop(); put(G, sign('雪山隧道', 1.3, .26, { bg: '#1f6b45', fg: '#ffffff' }), -1.1, 1.2, -.235);
    L.add(slab([[-.45, 0], [.45, 0], [.75, -2.6], [-.75, -2.6]], .08, .02), 0x5d6063, -1.1, .05, -.5, { r: [-Math.PI / 2, 0, 0] }); for (let i = 0; i < 5; i++) L.add(box(.06, .03, .26, .01), C.white, -1.1, .11, -.2 + i * .5, { ao: 0 });
    const on = (x, z, h, ry) => { L.push(x, 0, z, ry); for (let i = 0; i < 5; i++) { const a = (i - 2) * .17; L.add(strip([[i * .09 - .18, .05, 0], [i * .11 - .22, h * .45, .02], [Math.sin(a) * h * .8, h * .8, .05 * i]], [.1, .085, .08], 12, 9), C.white, 0, 0, i % 2 * .1, { c2: 0x7fbb4a }); for (const q of [-1, 1]) L.add(strip([[Math.sin(a) * h * .8, h * .76, .05 * i], [Math.sin(a) * h + q * .1, h * 1.08, .05 * i], [Math.sin(a) * h * 1.15 + q * .3, h * 1.36 - Math.abs(i - 2) * .06, .05 * i]], [.075, .07, .015], 10, 8), q > 0 ? 0x3f9440 : 0x55a845, 0, 0, i % 2 * .1); } L.add(torus(.3, .05), C.red, 0, h * .42, .05, { r: [Math.PI / 2, 0, 0], s: [1, .55, 1] }); L.pop(); };
    on(1.45, .3, 1.9, -.15);                                                      // 一把大蔥
    for (let r = 0; r < 2; r++) for (let i = 0; i < 3; i++) { L.add(box(.8, .14, .55, .05), r ? 0x6fb5a8 : 0x77b04a, .55 + i * .88, .08, 1.15 + r * .62); for (let j = 0; j < 5; j++) L.add(ball(.05, .6), 0x69ad3e, .26 + i * .88 + j * .15, .18, 1.1 + r * .62, { s: [.7, 1.8, .7] }); }
    L.push(2.75, 0, -1.2); L.add(cyl(1.1, 1.15, .1, .04), C.water, 0, 0, 0, { ao: 0 }); L.add(rock(1.35, .9, .7, 60, .07, .9), 0x4d8a4a, .05, .22, 0); L.add(rock(.5, .4, .4, 61, .08, .9), 0x4d8a4a, -.75, .14, .15); L.pop();    // 龜山島
    tree(L, -2.6, -.1, .95); tree(L, -3, .9, .75); tree(L, -2.2, 1.5, .6); tree(L, .3, -.3, .75, 1); tree(L, -1.4, -1.9, 1, 1, 2.1); tree(L, .2, -1.8, .9, 1, 2.2); tree(L, -2.3, -1.6, .8, 0, 1.6); tree(L, 1.1, -1.9, .8, 0, 1.5);
    const duck = [0, 1, 2].map(i => { const Q = new Lump({ wob: 0, ao: 0 }); Q.add(ball(.13), C.white, 0, .12, 0, { s: [.85, .8, 1.25] }); Q.add(ball(.09), C.white, 0, .29, .12); Q.add(ball(.04), C.orange, 0, .28, .22, { s: [1.3, .6, 1.3] }); for (const s of [-1, 1]) Q.add(ball(.015), C.black, s * .05, .32, .18); const m = Q.mesh(); G.add(m); return m; });
    const Q = new Lump({ wob: 0, ao: .2 }); Q.add(box(.5, .42, 1.1, .1), C.white, 0, .34, 0); Q.add(box(.52, .16, .8, .03), 0x9fd2df, 0, .44, .02); Q.add(box(.52, .08, 1.12, .02), C.green, 0, .22, 0); for (const s of [-1, 1]) { Q.add(ball(.05), 0xfff3c4, s * .17, .25, .55, { glow: 1 }); for (const z of [-.34, .34]) Q.add(cyl(.11, .11, .08, .03), C.black, s * .27, .12, z, { r: [0, 0, Math.PI / 2] }); } const bus = Q.mesh(); G.add(bus);
    return t => { duck.forEach((m, i) => { const a = t * .5 - i * .28; m.position.set(-2.35 + Math.sin(a) * .45, Math.abs(Math.sin(t * 6 + i)) * .025, .75 + Math.cos(a) * .3); m.rotation.y = a + Math.PI / 2; }); const u = (t * .16) % 1; bus.position.set(-1.1 + u * .1, .07, -1.1 + u * 3.1); bus.visible = u < .96; bus.scale.setScalar(Math.min(1, u * 9, (.96 - u) * 9) + .001); };
  });

  scene((G, L) => {                                                                // 11 九份：山城、茶樓、紅燈籠
    hill(L, 7, 3.2, 3.2, 71, .07, .6, 0x3a6a48, 0, .55, -2, 90, .26, { cs: [0x3f7546, 0x4c824a, 0x356a42], ok: (x, y, z) => Math.abs(x) > 2.6 || z < -2.4 });
    const tier = [[.0, 1.55, 3.3], [.85, .3, 3.1], [1.7, -.8, 2.8]]; tier.forEach(([y, z, r], k) => { if (k) L.add(box(r * 2, y, 1.5, .1), 0x8a8478, 0, y / 2, z - .35); });
    const house = (x, y, z, w, n, c, rc) => { L.push(x, y, z); const h = n * .62; L.add(box(w, h, .85, .05), c, 0, h / 2, 0); for (let f = 0; f < n; f++) { const m = Math.max(2, Math.round(w / .36)); for (let i = 0; i < m; i++) { L.add(box(w / m * .68, .3, .04, .01), 0xffc46a, (i - (m - 1) / 2) * w / m * .95, f * .62 + .32, .43, { glow: 1, wob: 0 }); L.add(box(.03, .32, .06, .01), C.brown, (i - (m - 1) / 2) * w / m * .95, f * .62 + .32, .435, { ao: 0 }); } L.add(box(w * 1.06, .07, .3, .02), 0x6b3a22, 0, f * .62 + .6, .5); for (let i = 0; i < m + 1; i++) lantern(L, (i - m / 2) * w / m * .95, f * .62 + .48, .6, .72); } L.add(roof(w * 1.18, 1.35, .34, .06), rc, 0, h + .03, 0); L.add(strip([[-w * .6, h + .46, 0], [0, h + .42, 0], [w * .6, h + .46, 0]], .05, 12, 7), 0xd9c9a8); L.pop(); };
    house(-1.95, 0, .35, 1.7, 2, 0x8f3f27, 0x3b3f45); house(1.95, 0, .3, 1.7, 2, 0x5f7a4a, 0x42474d); house(-1.5, .85, -.85, 1.9, 2, 0xa3502e, 0x3b3f45); house(1.45, .85, -.9, 2, 2, 0x8f3f27, 0x42474d); house(0, 1.7, -1.9, 2.3, 2, 0x7a3a26, 0x3b3f45);
    for (let i = 0; i < 15; i++) L.add(box(1.05, .13, .24, .03), i % 2 ? 0xa9a294 : 0x98917f, Math.sin(i * .25) * .06, .06 + i * .118, 1.35 - i * .215);
    for (let r = 0; r < 4; r++) { const z = 1.1 - r * .72, y = 1.45 + r * .46, p = []; for (let i = 0; i <= 6; i++) { const x = (i / 6 - .5) * 2.1, q = y - Math.cos((i / 6 - .5) * Math.PI) * .22; p.push([x, q, z]); if (i && i < 6) lantern(L, x, q - .16, z, .85); } L.add(strip(p, .014, 14, 5), C.black, 0, 0, 0, { ao: 0 }); }
    put(G, sign('茶', .46, .46, { bg: '#d8322a', fg: '#fff3cf' }), -1.95, 1.62, .95); put(G, sign('芋圓', .8, .36, { bg: '#fff3cf', fg: '#8a3a8a' }), 1.95, 1.62, .95);
    for (const [x, z, s, y] of [[-3.1, 1.2, .8, 0], [3.1, 1.2, .8, 0], [-2.95, -1.2, .9, .9], [3, -1.3, .9, .9], [-1.7, -2.5, 1, 1.9], [1.8, -2.5, 1, 1.9]]) tree(L, x, z, s, 0, y);
    const sk = Array.from({ length: 9 }, (_, i) => { const m = skyLantern(); G.add(m); return m; });
    return (t, dt, n) => sk.forEach((m, i) => { const u = (t * .045 + i / 9) % 1; m.visible = n > .25; m.position.set(Math.sin(i * 2.3) * 3.2 + Math.sin(t * .3 + i) * .3, 2.4 + u * 6, -1.5 + Math.cos(i * 1.7) * 1.8); m.scale.setScalar(.55 * Math.min(1, u * 8, (1 - u) * 5)); });
  });

  function skyLantern() {
    const Q = new Lump({ wob: 0, ao: 0 }); Q.add(lathe([[.3, 0], [.42, .4], [.44, .8], [.3, 1.05], [0, 1.12]], 12), 0xff7a34, 0, 0, 0, { glow: 1, c2: 0xffc27a }); Q.add(torus(.3, .03), C.brown, 0, 0, 0, { r: [Math.PI / 2, 0, 0] }); return Q.mesh(Clay.mat, false);
  }

  const plates = [C.red, C.blue, C.orange, C.yellow, C.red, C.yellow, C.blue, C.red, C.yellow, C.red, C.orange, C.yellow];
  function station(i) {
    seed = 11 + i * 97;
    const G = new T.Group(), L = new Lump({ wob: .016 }), name = STATIONS[i].name;
    const bc = [0xcdbb98, 0xc3c6a0, 0xd9bd90, 0x8fb063, 0x86a862, 0xd8b488, 0xc9c3b0, 0xe0c793, 0x9bb766, 0xb0b888, 0x98b872, 0x9a9788][i], urban = [0, 1, 2, 5, 6, 11].includes(i);
    L.add(cyl(4.05, 3.95, .34, .12, 64), bc, 0, -.33, 0, { ao: 0, wob: 0, mt: 0 }); if (urban) L.add(cyl(3.84, 3.84, .02, .004, 64), bc, 0, -.003, 0, { ao: 0, wob: 0, mt: 6 });
    const rim = new T.Color(bc).offsetHSL(0, -.12, urban ? .07 : 0);
    if (urban) for (let k = 0; k < 46; k++) { const a = k / 46 * TAU; L.add(box(.5, .12, .2, .035), rim.clone().offsetHSL(0, 0, (k * 7 % 5 - 2) * .012).getHex(), Math.sin(a) * 3.92, .035, Math.cos(a) * 3.92, { r: [0, a, 0], ao: .1, mt: 0 }); }
    else for (let k = 0; k < 40; k++) { const a = k / 40 * TAU + rnd() * .06, q = .2 + rnd() * .2; L.add(rock(.5, .32, .36, k % 6, .12, .9), [0xb7b0a0, 0xa69f90, 0xc6bfac][k % 3], Math.sin(a) * 3.9, .02, Math.cos(a) * 3.9, { s: q * 2.2, r: [0, a + k, 0], ao: .1 }); if (k % 3 === 0) L.add(leaf(k % 4, .4, 9, .8), 0x6a9c4c, Math.sin(a + .06) * 3.7, .07, Math.cos(a + .06) * 3.7, { s: .13 + rnd() * .07, ao: .2 }); }
    const tick = D[i](G, L);
    G.add(L.mesh());
    put(G, nameplate(name, plates[i]), -1.75, 0, 2.95, .12);
    G.userData.tick = tick || (() => { });
    return G;
  }

  return { C, station, yong, truck, bwei, cloud, skyLantern, sign, signMats, tree, rnd };
})();
