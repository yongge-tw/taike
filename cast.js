/* 常駐角色（照頻道定裝圖捏）與勇哥茶行 */
const Cast = (() => {
  const { T, box, ball, cyl, lathe, torus, strip, slab, bend, roof, glyph, Lump } = Clay, { C } = Models, TAU = Math.PI * 2, V2 = p => new T.Vector2(...p);
  const SKIN = 0xfbf5ea, INK = 0x1c1b1e;

  // 共用：頭（白色大圓球）、五官、手臂
  function person(o) {
    const R = new T.Group(), [hx, hy, hz] = o.head, sz = (x, y) => hz * Math.sqrt(Math.max(0, 1 - (x / hx) ** 2 - (y / hy) ** 2)), m = o.mat || Clay.matFine;
    const B = new Lump({ wob: .006, ao: .7 }); o.body(B); R.add(B.mesh(m));
    const H = new T.Group(); H.position.y = o.neck; R.add(H);
    const L = new Lump({ wob: .004, ao: .22, base: .1 }); L.push(0, hy * .93, 0);
    L.add(ball(1, 2.6), o.skin || SKIN, 0, 0, 0, { s: [hx, hy, hz] });
    for (const s of [-1, 1]) L.add(ball(.068, 1.3), 0x0d0c0e, s * o.eye[0], o.eye[1], sz(...o.eye) + .01, { s: [1, 1, .6], gl: 1, ao: 0, wob: 0 });
    if (o.brow) for (const s of [-1, 1]) L.add(strip(o.brow.p.map(([x, y]) => [s * x, y, sz(x, y) + .02]), o.brow.r, 12, 8), o.brow.c ?? INK);
    o.top(L, sz); L.pop(); H.add(L.mesh(m));
    const oy = hy * .93, M1 = new Lump({ wob: 0, ao: 0 }), M2 = new Lump({ wob: 0, ao: 0 });
    if (o.smile) M1.add(strip(o.smile.p.map(([x, y]) => [x, y, sz(x, y) + .008]), o.smile.r, 12, 7), o.smile.c, 0, oy, 0); else M1.add(ball(.001, .3), INK);
    const [mw, mh, my] = o.open; M2.add(ball(1), o.lip ?? INK, 0, oy + my, sz(0, my) - .02, { s: [mw + .03, mh + .03, .05], r: [-my * 1.3, 0, 0] }); M2.add(ball(1), o.tongue ?? 0xe05a5a, 0, oy + my, sz(0, my) - .005, { s: [mw, mh, .055], r: [-my * 1.3, 0, 0] });
    const smile = M1.mesh(m), open = M2.mesh(m); open.visible = false; H.add(smile, open);
    const arm = s => {
      const A = new T.Group(); A.position.set(s * o.arm.x, o.arm.y, 0); const Q = new Lump({ wob: 0, ao: .2, base: -1 }), q = o.arm;
      Q.add(strip([[0, 0, 0], [s * q.l * .5, -q.l * .42, .05], [s * q.l * .6, -q.l, .18]], [q.r, q.r, q.r * .85], 12, 9), q.c ?? 0x242226);
      Q.add(ball(q.h), o.skin || SKIN, s * q.l * .62, -q.l * 1.12, .22); Q.add(ball(q.h * .42), o.skin || SKIN, s * q.l * .5, -q.l * 1.06, .31);
      if (q.sleeve) q.sleeve(Q, s);
      Q.push(s * q.l * .62, -q.l * 1.12, .22); if (o.hold) o.hold(Q, s); Q.pop();
      A.add(Q.mesh(m)); R.add(A); return A;
    };
    const aR = arm(-1), aL = arm(1);
    R.userData = { head: H, aL, aR, talk(v) { open.visible = v; smile.visible = !v; }, h: o.neck + hy * 1.95 };
    return R;
  }
  const slipper = (L, x, y, z, r, s = 1) => { L.push(x, y, z, r[1], s, r[0], r[2]); const sole = k => Array.from({ length: 18 }, (_, i) => { const a = i / 18 * TAU; return [Math.cos(a) * (.13 + .025 * Math.sin(a)) * k, Math.sin(a) * .3 * k]; }); L.add(slab(sole(1), .05, .02), 0x2356a8, 0, 0, 0); L.add(slab(sole(.9), .03, .015), 0xf7f4ec, 0, 0, .035); L.add(strip([[-.13, -.02, .03], [-.03, .1, .13], [0, .17, .05]], .03, 9, 7), 0x2356a8); L.add(strip([[.13, -.02, .03], [.03, .1, .13], [0, .17, .05]], .03, 9, 7), 0x2356a8); L.pop(); };

  // 阿明：反戴橘帽、白 T、細黑手腳
  const ming = () => person({
    head: [.74, .68, .69], neck: 1.12, eye: [.2, -.03], open: [.1, .13, -.27], smile: { p: [[-.12, -.25], [0, -.235], [.13, -.25]], r: .016, c: INK },
    arm: { x: .27, y: 1.02, l: .4, r: .06, h: .115, sleeve: (Q, s) => Q.add(cyl(.15, .1, .26, .05, 14), 0xf4ead6, s * .1, -.17, .01, { r: [0, 0, s * .62] }) },
    body(B) { for (const s of [-1, 1]) { B.add(cyl(.075, .075, .5, .02, 12), 0x242226, s * .15, .12, 0); B.add(ball(.15), 0xf7f0e2, s * .17, .1, .06, { s: [1, .72, 1.4] }); } B.add(cyl(.37, .22, .62, .07, 20), 0xf4ead6, 0, .52, 0, { s: [1, 1, .82] }); B.add(torus(.15, .035), 0xe9dcc2, 0, 1.12, 0, { r: [Math.PI / 2, 0, 0] }); },
    top(L, sz) {
      const O = 0xec6f1f, O2 = 0xd95f17;
      L.add(new T.SphereGeometry(1, 48, 18, 0, TAU, 0, 1.35), O, 0, .05, -.03, { s: [.785, .73, .745], r: [-.2, 0, 0], ao: .1 });
      L.add(torus(1, .05), O2, 0, .2, -.06, { s: [.755, .7, 1.1], r: [Math.PI / 2 - .2, 0, 0] }); L.add(ball(.06), O2, 0, .76, -.18);
      L.add(ball(1), SKIN, 0, .33, .575, { s: [.25, .15, .07], r: [-.55, 0, 0], ao: 0 }); L.add(torus(1, .1, Math.PI), O2, 0, .3, .635, { s: [.27, .2, .36], r: [-.5, 0, 0], ao: 0 });   // 後扣的洞
      L.add(bend(box(.95, .07, .52, .03), (x, y, z) => [x * (1 - Math.max(0, -z) * .5), y - x * x * .35, z]), O, 0, .02, -.86, { r: [-.5, 0, 0] });   // 帽簷朝後
    },
    hold(Q, s) { if (s > 0) { Q.add(lathe([[0, 0], [.07, 0], [.13, .07], [.15, .18], [.13, .18], [.11, .08], [0, .06]], 16), 0xcfd5cf, -.02, .02, .1); Q.add(cyl(.125, .125, .02, .005, 14), 0x9fb64a, -.02, .15, .1); } },
  });

  // 表舅：旁分黑髮、倒八字眉、紅 POLO 衫、大肚子、手機、牙籤
  const biao = () => person({
    head: [.7, .62, .65], neck: 1.3, eye: [.19, -.02], open: [.17, .15, -.27], lip: 0xb3231f, tongue: 0xc9322c, smile: { p: [[-.16, -.27], [.02, -.27], [.2, -.17]], r: .032, c: 0xcf2a33 },
    brow: { p: [[.36, .25], [.22, .18], [.09, .09]], r: [.045, .055, .05] }, arm: { x: .46, y: 1.22, l: .42, r: .075, h: .125, sleeve: (Q, s) => Q.add(cyl(.19, .14, .26, .05, 14), 0xc8281f, s * .09, -.18, .01, { r: [0, 0, s * .6] }) },
    body(B) { const g = 0x65666c; for (const s of [-1, 1]) { B.add(cyl(.2, .2, .36, .05, 14), g, s * .24, .1, 0); B.add(ball(.16), 0xf4ead6, s * .25, .09, .09, { s: [1, .65, 1.4] }); } B.add(ball(.56), g, 0, .68, 0, { s: [1.02, .78, .92] }); B.add(ball(.5), 0xc8281f, 0, 1.06, 0, { s: [1.02, .66, .88] }); B.add(torus(.5, .05), 0x4b4c52, 0, .9, 0, { r: [Math.PI / 2, 0, 0], s: [1.03, .92, 1] }); B.add(box(.15, .1, .05, .02), 0x8b8d93, 0, .9, .48); for (const s of [-1, 1]) B.add(slab([[0, 0], [s * .26, .06], [s * .24, -.09], [s * .05, -.13]], .04, .02), 0xb32018, 0, 1.33, .3, { r: [-.5, s * .25, 0] }); for (const y of [1.2, 1.1]) B.add(ball(.022, .5), 0xf7e7d0, 0, y, .42 + (1.2 - y) * .2); },
    top(L) {
      const h = 0x211d1d; L.add(new T.SphereGeometry(1, 26, 12, 0, TAU, 0, 1.5), h, 0, .02, -.05, { s: [.73, .655, .68], r: [-.62, 0, .12] });
      L.add(strip([[.4, .52, .02], [0, .7, .12], [-.42, .55, .2], [-.72, .12, .16]], [.1, .22, .22, .07], 20, 10, .65), h); L.add(strip([[.36, .5, .24], [0, .6, .36], [-.38, .42, .45], [-.63, .1, .36]], [.07, .16, .16, .05], 20, 10, .7), 0x2b2625); L.add(strip([[.2, .62, .08], [.5, .48, .14], [.7, .12, .1]], [.08, .17, .06], 16, 10, .7), h);
    },
    hold(Q, s) { if (s < 0) { Q.add(box(.24, .46, .045, .03), 0x1f1f23, -.02, .2, .1, { r: [-.1, .25, .08], gl: .8 }); Q.add(box(.2, .39, .02, .01), 0x8fd18a, -.012, .2, .122, { r: [-.1, .25, .08], glow: 1 }); } },
  });
  // 牙籤另外加在嘴角
  const biaoFull = () => { const g = biao(), L = new Lump({ wob: 0, ao: 0 }); L.add(cyl(.014, .008, .34, .003, 6), 0xd9a35c, .2, .4, .6, { r: [1.25, 0, -.75] }); g.userData.head.add(L.mesh(Clay.matFine)); return g; };

  // 阿桑：捲燙髮、碎花圍裙袖套、藍白拖、紅白塑膠袋
  const flowers = (L, f, n, seed) => { for (let i = 0; i < n; i++) { const [x, y, z, a] = f(i, seed); L.push(x, y, z, a); for (let k = 0; k < 5; k++) L.add(ball(.03, .45), i % 3 ? 0xd94a78 : 0xe98aa8, Math.cos(k * 1.257) * .04, Math.sin(k * 1.257) * .04, 0, { s: [1, 1, .5], wob: 0, ao: 0 }); L.add(ball(.022, .45), 0xf3c94a, 0, 0, .012, { s: [1, 1, .6], ao: 0, wob: 0 }); L.pop(); } };
  const asang = () => person({
    head: [.7, .64, .66], neck: 1.22, eye: [.2, 0], open: [.14, .15, -.27], smile: { p: [[-.12, -.24], [0, -.28], [.13, -.24]], r: .018, c: 0xb9353a }, brow: { p: [[.32, .17], [.22, .235], [.1, .215]], r: [.018, .026, .018] },
    arm: { x: .33, y: 1.1, l: .44, r: .075, h: .12, sleeve: (Q, s) => { Q.push(s * .27, -.34, .15, 0, 1, -.3, s * .2); Q.add(cyl(.11, .135, .26, .04, 14), 0xf6e6d4, 0, -.12, 0); flowers(Q, i => { const a = i * 1.26; return [Math.sin(a) * .13, .03 + (i % 2) * .08, Math.cos(a) * .13, a]; }, 5); Q.pop(); } },
    body(B) { for (const s of [-1, 1]) { B.add(cyl(.09, .09, .4, .02, 12), 0x242226, s * .17, .1, 0); B.add(ball(.15), 0x8a3b46, s * .19, .09, .07, { s: [1, .65, 1.4] }); } B.add(cyl(.42, .24, .86, .1, 20), 0x242226, 0, .34, 0, { s: [1, 1, .84] }); B.add(cyl(.45, .27, .74, .08, 22), 0xf6e6d4, 0, .36, .025, { s: [1, 1, .86] }); B.add(box(.3, .22, .05, .03), 0xf3dcc6, 0, .62, .36, { r: [-.22, 0, 0] }); B.add(torus(.14, .018, Math.PI), 0xc8344f, 0, .73, .36, { r: [-.22 + Math.PI, 0, 0], s: [1.05, .1, 1] }); B.add(strip([[-.22, 1.06, .2], [0, 1.03, .25], [.22, 1.06, .2]], .022, 10, 6), 0xc8344f); flowers(B, i => { const a = (i % 6 - 2.5) * .42, y = .46 + Math.floor(i / 6) * .17, r = .45 - (y - .36) * .24; return [Math.sin(a) * r, y, Math.cos(a) * r * .86 + .035, a]; }, 24); },
    top(L) { const P = [], n = 74; for (let i = 0; i < n; i++) { const y = 1 - (i + .5) / n * 1.5, r = Math.sqrt(Math.max(0, 1 - y * y)), a = i * 2.39996, x = Math.cos(a) * r, z = Math.sin(a) * r; if (z > .1 && y < .5 + Math.abs(x) * -.35) continue; if (z > .45 && y < .62) continue; P.push([x, y, z]); } P.forEach(([x, y, z], i) => L.add(ball(.165, .75), [0x5b3322, 0x6a3c28, 0x4f2c1e][i % 3], x * .74, y * .68 + .03, z * .7, { s: [1, .85, 1], r: [0, i, i], ao: .1 })); },
    hold(Q, s) { if (s < 0) slipper(Q, -.04, .2, .06, [.1, .5, .25], 1.05); else { Q.add(bend(new T.SphereGeometry(.24, 20, 12), (x, y, z) => [x * (y > .05 ? 1 - (y - .05) * 3.4 : 1), y * 1.15, z * (y > .05 ? .8 - (y - .05) * 2.6 : .8)]), 0, 0, -.32, 0, { cf: x => Math.floor((x + 1) * 15) % 2 ? 0xd8322a : 0xf7efe4, ao: .2 }); } },
  });

  // 阿祖：淡藍色鬼魂、竹編斗笠、白長鬍子、下面是一縷煙
  let ghost;
  const azu = () => {
    ghost = ghost || Clay.patch(new T.MeshStandardMaterial({ vertexColors: true, roughness: .35, emissive: 0x2f86c8, emissiveIntensity: .28 }), 1.5, .5);
    const S = 0x9fd6ee, g = person({
      mat: ghost, skin: S, head: [.64, .6, .61], neck: 1.22, eye: [.19, -.05], open: [.07, .06, -.3], tongue: 0x7fb8d8, lip: 0x5f97bb, brow: { p: [[.34, .13], [.22, .17], [.1, .14]], r: [.045, .065, .05], c: 0xfffaf0 },
      arm: { x: .33, y: 1.1, l: .42, r: .12, h: .115, c: 0x5b93c4 },
      body(B) { B.add(cyl(.36, .25, .72, .1, 20), 0x5b93c4, 0, .46, 0, { s: [1, 1, .84], ao: .3 }); for (const s of [-1, 1]) B.add(strip([[s * .2, 1.12, .17], [s * .03, .86, .3], [-s * .1, .6, .31]], .035, 10, 7), 0x86b7dc, 0, 0, 0, { ao: 0 }); B.add(strip([[0, .62, 0], [.06, .34, .02], [-.14, .1, .04], [.04, -.08, .04], [.26, -.04, .02]], [.35, .3, .19, .1, .02], 24, 14), 0x8fcdec, 0, 0, 0, { ao: 0 }); B.add(torus(.33, .03), 0x3f74a8, 0, .68, 0, { r: [Math.PI / 2, 0, 0], s: [1, .86, 1] }); },
      top(L) {
        L.add(lathe([[1.02, 0], [1.03, .035], [.66, .24], [.3, .46], [.05, .58], [0, .58]], 34), 0, 0, .3, -.02, { ao: .1, cf: (x, y, z) => ((Math.floor(Math.hypot(x, z) * 11) + Math.floor(Math.atan2(z, x) * 5.1)) & 1) ? 0xc99a5b : 0xa97a41, r: [-.1, 0, .05] }); L.add(torus(1.0, .035), 0xb98a4e, 0, .31, -.02, { r: [Math.PI / 2 - .1, .05, 0], ao: 0 }); L.add(lathe([[0, .0], [1.0, 0]], 30), 0x7d5a30, 0, .295, -.02, { r: [Math.PI - .1, 0, .05], ao: 0 });
        for (let i = 0; i < 13; i++) { const a = (i - 6) / 6, x = a * .24; L.add(strip([[x * .8, -.24, .585 - a * a * .07], [x * 1.15, -.48, .63 - a * a * .1], [x * .9 + Math.sin(i * 2) * .02, -.86 - (1 - a * a) * .3, .52]], [.05, .065, .02], 12, 7), i % 2 ? 0xfffaf0 : 0xeeeade, 0, 0, 0, { ao: 0 }); } for (const s of [-1, 1]) L.add(strip([[0, -.2, .62], [s * .14, -.23, .61], [s * .25, -.36, .54]], [.05, .055, .02], 10, 7), 0xfffaf0, 0, 0, 0, { ao: 0 });
      },
      hold(Q, s) { if (s > 0) slipper(Q, .02, .1, .1, [.1, -.4, -.3], .9); },
    });
    g.userData.float = true; return g;
  };

  // ---- 角色動作：mood 是 idle／ask／good／bad
  function act(g, mood, t, t0) {
    const u = g.userData, k = Math.floor(t * 12) / 12, e = t - t0, base = u.y0 ?? (u.y0 = g.position.y);   // 一秒 12 格，做出定格的感覺
    let y = u.float ? .22 + Math.sin(k * 1.6) * .07 : 0, hz = Math.sin(k * 1.3 + base) * .035, hy = Math.sin(k * .7) * .1, aR = Math.sin(k * 1.9) * .06, aL = -Math.sin(k * 1.7) * .06, talk = false;
    if (mood === 'ask') { talk = e < 2.2 && Math.floor(e * 7) % 2 === 0; aR = e < 2.4 ? -.7 + Math.sin(k * 9) * .16 : aR; hz += e < 2.2 ? Math.sin(k * 7) * .05 : 0; }
    if (mood === 'good') { const j = Math.max(0, 1 - e / 2.6); y += Math.abs(Math.sin(Math.min(e, 2.6) * 6.6)) * .42 * j; aR = -1.9 - Math.sin(k * 14) * .2; aL = 1.9 + Math.sin(k * 14) * .2; talk = e < 2.4; if (e > 3) { aR = aL = 0; } }
    if (mood === 'bad') { hz = e < 1.8 ? Math.sin(k * 11) * .13 * Math.max(0, 1 - e / 2) + .12 : .12; hy = e < 1.8 ? Math.sin(k * 8) * .4 * Math.max(0, 1 - e / 2) : 0; aR = .18; aL = -.18; talk = e < .7; }
    g.position.y = base + y * g.scale.y; u.head.rotation.set(0, hy, hz); u.aR.rotation.z = aR; u.aL.rotation.z = aL; u.talk(talk);
  }

  // ---- 勇哥茶行：黑板、茶櫃、木櫃台、茶桌、吊燈、紅磚地
  // 黑板底：擦過的粉筆灰；chalk 是分數旁邊的粉筆塗鴉
  function chalkboard(w, h) {
    const c = document.createElement('canvas'), k = 230; c.width = w * k; c.height = h * k; const g = c.getContext('2d'), W = c.width, H = c.height; let sd = 5; const r = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
    const b = g.createRadialGradient(W * .4, H * .3, 0, W * .5, H * .5, W * .62); b.addColorStop(0, '#2f6e4e'); b.addColorStop(.6, '#27603f'); b.addColorStop(1, '#1d4b33'); g.fillStyle = b; g.fillRect(0, 0, W, H);
    g.lineCap = 'round'; for (let i = 0; i < 46; i++) { const x = r() * W, y = r() * H, a = -.35 + r() * .5, l = 160 + r() * 380; g.strokeStyle = `rgba(226,240,226,${.008 + r() * .02})`; g.lineWidth = 46 + r() * 50; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + Math.cos(a) * l * .5, y + Math.sin(a) * l * .5 - 30, x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke(); }
    for (let i = 0; i < 2600; i++) { g.fillStyle = `rgba(240,248,238,${r() * .09})`; g.fillRect(r() * W, r() * H, 1 + r() * 2, 1 + r() * 2); }
    const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshStandardMaterial({ map: t, roughness: .94 })); m.receiveShadow = true; return m;
  }
  function chalkLine(w, h, draw, dust = 1) {
    const c = document.createElement('canvas'), k = 230; c.width = w * k; c.height = h * k; const g = c.getContext('2d'); g.scale(k, k); g.translate(w / 2, h / 2); g.lineCap = g.lineJoin = 'round'; g.strokeStyle = g.fillStyle = '#f4f1e4'; draw(g);
    g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'destination-out'; let sd = 9; const r = () => (sd = (sd * 16807) % 2147483647) / 2147483647; for (let i = 0; i < w * h * 5200 * dust; i++) { g.fillStyle = `rgba(0,0,0,${r() * .8})`; g.fillRect(r() * c.width, r() * c.height, 1 + r() * 2.4, 1 + r() * 1.6); }   // 粉筆的顆粒
    const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshStandardMaterial({ map: t, roughness: 1, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 })); m.receiveShadow = true; return m;
  }
  function teashop() {
    const G = new T.Group(), L = new Lump({ wob: .005, ao: .25 }), w1 = 0x8a5230, w2 = 0x6f3f24, w3 = 0xa9683c, K = { wob: 0 }; let sd = 4; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
    L.add(box(40, 16, .3, .05), 0xe6cfa6, 0, 7.9, -1.75, { ao: 0, mt: 5, wob: 0 });
    // 紅磚地、木牆裙、樑
    L.add(box(40, .1, 26, .03), 0x5d3020, 0, -.14, 10.5, { ao: 0, mt: 0 }); for (let x = -9; x <= 9; x++) for (let z = 0; z < 15; z++) L.add(box(1.0, .12, 1.0, .03), [0xa5523a, 0xb15c41, 0x984a33, 0xab573c][(x * 7 + z * 3 + 90) % 4], x * 1.05 + (z % 2) * .525, -.06, -1.3 + z * 1.05, { ao: 0, wob: 0, gl: .18, mt: 0 });
    for (let i = -22; i <= 22; i++) L.add(box(.43, 1.7, .07, .018), w3, i * .44, 1.0, -1.57, K); L.add(box(20, .12, .16, .03), w1, 0, 1.9, -1.54, K); L.add(box(20, .3, .14, .03), w2, 0, .15, -1.53, K);
    L.add(box(22, .4, .5, .05), w2, 0, 7.5, -1.4, K); for (let i = -5; i <= 5; i++) L.add(box(.24, .3, 5, .04), w2, i * 1.7, 7.9, .8, K);
    // 黑板
    L.push(0, .72, 0); for (const q of [-1, 1]) { L.add(box(.19, 3.3, .2, .04), w3, q * 2.72, 3.72, -1.49, K); L.add(box(5.63, .19, .2, .04), w3, 0, 3.72 + q * 1.56, -1.48, K); L.add(box(.04, 2.95, .06, .01), w2, q * 2.6, 3.72, -1.45, K); }
    L.add(box(5.0, .06, .3, .02), w1, 0, 2.17, -1.33, K); L.add(box(5.0, .07, .04, .015), w3, 0, 2.2, -1.18, K); for (const [x, c, l] of [[-2.1, 0xfffaf0, .28], [-1.75, 0xf3c94a, .24], [-1.43, 0xf0949c, .26], [-1.1, 0x8fd0e6, .18]]) L.add(cyl(.036, .036, l, .008, 12), c, x, 2.24, -1.3, { r: [0, .1, Math.PI / 2], wob: 0 }); L.add(box(.5, .08, .2, .02), w1, 1.85, 2.24, -1.3, K); L.add(box(.5, .07, .19, .015), 0x3a3f4a, 1.85, 2.31, -1.3, K); L.pop();
    const cb = chalkboard(5.26, 2.96); cb.position.set(0, 4.44, -1.545); G.add(cb);
    // 兩側茶櫃：上面四層茶罐，下面藥櫃式抽屜
    const lab = [];
    for (const q of [-1, 1]) { L.push(q * 4.2, 0, -1.12); L.add(box(2.5, 5.62, .08, .02), w2, 0, 2.81, -.32, K); for (const e of [-1.2, 1.2]) { L.add(box(.13, 5.62, .74, .025), w1, e, 2.81, 0, K); L.add(box(.16, .12, .78, .03), w3, e, 5.6, 0, K); } L.add(box(2.72, .14, .86, .035), w3, 0, 5.7, .01, K); L.add(box(2.58, .08, .8, .02), w1, 0, 5.59, .01, K); L.add(box(2.6, .22, .8, .03), w2, 0, .11, .01, K);
      for (let r = 1; r < 5; r++) { const y = .1 + r * 1.08; L.add(box(2.36, .09, .7, .02), w1, 0, y, 0, K); L.add(box(2.36, .1, .04, .015), w3, 0, y - .005, .35, K); }
      for (let r = 0; r < 2; r++) for (let i = 0; i < 3; i++) { const x = (i - 1) * .77, y = .44 + r * .44; L.add(box(.73, .4, .06, .02), w3, x, y, .32, K); L.add(box(.61, .28, .03, .012), w1, x, y, .352, K); L.add(ball(.032, .8), 0xd9a441, x, y + .03, .375, { gl: .75, wob: 0 }); L.add(torus(.05, .011), 0xd9a441, x, y - .03, .385, { gl: .75, wob: 0 }); } L.add(box(2.36, .7, .5, .02), w2, 0, .66, .02, K);
      for (let r = 1; r < 5; r++) for (let i = 0; i < 4; i++) {
        const v = (r * 5 + i * 3 + (q > 0 ? 2 : 0)) % 7, x = -.86 + i * .573, y = .15 + r * 1.08, cs = [0xa8352a, 0x27604b, 0xc08f2e, 0x2f4f80, 0x7d4a2c, 0xe7e0cf, 0x5f7f58][v], dk = new T.Color(cs).offsetHSL(0, 0, -.07).getHex(), ty = (r + i + (q > 0 ? 1 : 0)) % 3, zz = .03, g = { gl: .62, wob: 0, ao: .12 }; let R, h;
        if (ty === 0) { R = .2; h = .5 + (i % 2) * .07; L.add(cyl(R, R, h, .025, 28), cs, x, y, zz, g); for (const e of [.05, h - .06]) L.add(torus(R + .003, .011), 0xd9a441, x, y + e, zz, { r: [Math.PI / 2, 0, 0], gl: .75, wob: 0 }); L.add(cyl(R + .012, R + .006, .11, .025, 28), dk, x, y + h, zz, g); L.add(cyl(.035, .045, .045, .015, 12), 0xd9a441, x, y + h + .1, zz, { gl: .75, wob: 0 }); }
        else if (ty === 1) { R = .225; h = .44; L.add(lathe([[0, 0], [.13, 0], [.17, .04], [.225, .2], [.215, .33], [.13, .43], [.125, .47]], 30), cs, x, y, zz, g); L.add(lathe([[0, .1], [.03, .1], [.05, .075], [.125, .05], [.15, .01], [.15, -.03]], 28), dk, x, y + .47, zz, g); L.add(ball(.032), 0xd9a441, x, y + .585, zz, { gl: .7, wob: 0 }); for (const e of [.07, .36]) L.add(torus(e < .1 ? .188 : .2, .007), 0xf2ead8, x, y + e, zz, { r: [Math.PI / 2, 0, 0], gl: .5, wob: 0 }); }
        else { R = .2; h = .62; L.add(cyl(R, R * .97, h, .05, 28), cs, x, y, zz, g); L.add(cyl(R * .8, R * .8, .05, .01, 24), dk, x, y + h, zz, g); L.add(cyl(R * .9, R * .78, .1, .035, 26), cs, x, y + h + .04, zz, g); }
        lab.push([q * 4.2 + x, y + (ty === 1 ? .215 : h * .5), -1.12 + zz, R + .004, v % 6, ty]); }
      L.pop(); }
    // 茶罐標籤：一張圖裝六種，貼在罐子弧面上
    { const c = document.createElement('canvas'); c.width = 768; c.height = 256; const g = c.getContext('2d'); g.textAlign = 'center'; g.textBaseline = 'middle';
      ['茶', '烏龍', '包種', '紅茶', '高山', '綠茶'].forEach((t, i) => { g.setTransform(1, 0, 0, 1, i * 128, 0); g.fillStyle = '#f5ead0'; g.fillRect(0, 0, 128, 256); if (!i) { g.fillStyle = '#b3261d'; g.save(); g.translate(64, 128); g.rotate(Math.PI / 4); g.fillRect(-43, -43, 86, 86); g.restore(); g.fillStyle = '#f7d77a'; g.font = '800 62px "TW Round",sans-serif'; g.fillText(t, 64, 131); } else { g.strokeStyle = '#a8342a'; g.lineWidth = 5; g.strokeRect(11, 13, 106, 230); g.lineWidth = 2; g.strokeRect(19, 21, 90, 214); g.fillStyle = '#3a2418'; g.font = '800 70px "TW Round",sans-serif'; [...t].forEach((q, k) => g.fillText(q, 64, 82 + k * 92)); } });
      const P = [], N = [], U = [], I = []; lab.forEach(([x, y, z, R, v, ty]) => { const k = P.length / 3, hh = ty === 1 ? .1 : .165, sp = ty === 1 ? .36 : .42; for (let i = 0; i <= 6; i++) { const a = (i / 6 - .5) * 2 * sp; for (const e of [-1, 1]) { P.push(x + Math.sin(a) * R, y + e * hh, z + Math.cos(a) * R); N.push(Math.sin(a), 0, Math.cos(a)); U.push((v + .02 + i / 6 * .96) / 6, e > 0 ? 1 : 0); } } for (let i = 0; i < 6; i++) { const a = k + i * 2; I.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); } });
      const q = new T.BufferGeometry(); q.setAttribute('position', new T.Float32BufferAttribute(P, 3)); q.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); q.setAttribute('uv', new T.Float32BufferAttribute(U, 2)); q.setIndex(I); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; const m = new T.Mesh(q, new T.MeshStandardMaterial({ map: t, roughness: .7 })); m.receiveShadow = true; G.add(m); }
    // 櫃頂：竹籃、茶箱、綠色電鍋
    L.push(-4.2, 5.77, -1.1); L.add(cyl(.3, .34, .26, .03, 22), 0xc79a5b, -.62, 0, 0, { mt: 1, wob: 0 }); L.add(torus(.34, .025), 0xa97a41, -.62, .26, 0, { r: [Math.PI / 2, 0, 0] }); for (const [x, w, h, c] of [[.1, .5, .3, 0xb08a5a], [.72, .46, .4, 0xa57c4c]]) { L.add(box(w, h, .44, .015), c, x, h / 2, 0, K); L.add(box(.09, h + .01, .45, .01), 0xe0cda2, x, h / 2, 0, K); } L.pop();
    L.push(4.2, 5.77, -1.1); L.add(cyl(.3, .32, .28, .06, 26), 0x4f8a4a, -.5, .02, 0, { gl: .6, wob: 0 }); L.add(torus(.33, .018), 0xd9dcd8, -.5, .3, 0, { r: [Math.PI / 2, 0, 0], gl: .8, wob: 0 }); L.add(lathe([[0, .1], [.12, .09], [.26, .04], [.33, 0]], 26), 0xd9dfe0, -.5, .31, 0, { gl: .85, wob: 0 }); L.add(cyl(.045, .05, .05, .015, 12), 0x26262a, -.5, .41, 0, { gl: .5 }); L.add(box(.16, .09, .03, .01), 0xf3ede0, -.5, .13, .31, { gl: .4 }); for (const e of [-1, 1]) L.add(box(.07, .05, .12, .015), 0x26262a, -.5 + e * .35, .2, 0); for (let i = 0; i < 3; i++) L.add(box(.62 - i * .04, .11, .42, .012), [0xa8352a, 0xe7dcc0, 0x27604b][i], .55, .056 + i * .112, 0, { r: [0, .12 - i * .1, 0], gl: .2, wob: 0 }); L.pop();
    // 牆邊：掛鐘、日曆、盆栽、電扇、茶箱
    L.push(-6.35, 4.5, -1.55); L.add(cyl(.56, .56, .12, .04, 36), w1, 0, 0, 0, { r: [Math.PI / 2, 0, 0], wob: 0, mt: 0 }); L.add(cyl(.47, .47, .03, .01, 36), 0xfbf5e6, 0, 0, .11, { r: [Math.PI / 2, 0, 0], wob: 0, gl: .3 }); for (let i = 0; i < 12; i++) L.add(box(.022, i % 3 ? .05 : .09, .015, .004), 0x2b2320, Math.sin(i * .5236) * .39, Math.cos(i * .5236) * .39, .145, { r: [0, 0, -i * .5236], wob: 0 }); L.add(box(.03, .26, .015, .006), 0x2b2320, -.085, .07, .15, { r: [0, 0, .9], wob: 0 }); L.add(box(.022, .36, .015, .006), 0x2b2320, .1, .13, .155, { r: [0, 0, -.65], wob: 0 }); L.add(ball(.03), 0xb3261d, 0, 0, .16); L.pop();
    L.push(-6.5, 0, -.3); L.add(lathe([[0, 0], [.34, 0], [.44, .2], [.5, .5], [.43, .74], [.47, .8], [.4, .8], [.36, .7], [0, .68]], 30), 0x2f6f74, 0, 0, 0, { gl: .68, wob: 0 }); for (let i = 0; i < 15; i++) { const a = i * 2.4, l = 1.0 + (i % 5) * .3, t = .25 + (i % 3) * .16; L.add(strip([[0, .7, 0], [Math.cos(a) * l * t * .5, .7 + l * .7, Math.sin(a) * l * t * .5], [Math.cos(a) * l * t * 1.5, .7 + l * 1.15, Math.sin(a) * l * t * 1.5]], [.03, .13, .015], 12, 7, .22, [0, 0, 1]), i % 2 ? 0x4c8f4a : 0x3b7a45); } L.pop();
    L.push(6.35, 4.35, -1.56); L.add(box(.86, 1.16, .05, .015), 0xb3261d, 0, 0, 0, K); L.add(box(.74, .78, .07, .01), 0xfbf6ea, 0, -.14, .02, K); L.pop();
    L.push(6.45, 0, -.35); L.add(cyl(.34, .3, .1, .04, 26), 0x3f6f9a, 0, 0, 0, { gl: .55, wob: 0 }); L.add(cyl(.035, .03, 1.5, .01, 12), 0xd5d8d6, 0, .08, 0, { gl: .7, wob: 0 }); L.add(cyl(.13, .1, .3, .05, 18), 0x3f6f9a, 0, 1.72, -.22, { r: [Math.PI / 2, 0, 0], gl: .55, wob: 0 }); for (let i = 0; i < 3; i++) { const a = i * TAU / 3 + .4; L.add(ball(1, .9), 0x9cc3da, Math.cos(a) * .22, 1.72 + Math.sin(a) * .22, .1, { s: [.24, .13, .018], r: [.25, 0, a], gl: .6, wob: 0 }); } for (const r of [.16, .3, .46]) for (const z of [.03, .2]) L.add(torus(r, .009), 0xd5d8d6, 0, 1.72, z, { gl: .75, wob: 0 }); for (let i = 0; i < 18; i++) { const a = i / 18 * TAU; L.add(strip([[Math.cos(a) * .08, 1.72 + Math.sin(a) * .08, .23], [Math.cos(a) * .34, 1.72 + Math.sin(a) * .34, .22], [Math.cos(a) * .47, 1.72 + Math.sin(a) * .47, .11]], .006, 6, 4), 0xd5d8d6, 0, 0, 0, { gl: .75, wob: 0 }); } L.add(cyl(.08, .08, .03, .01, 16), 0xb3261d, 0, 1.72, .22, { r: [Math.PI / 2, 0, 0], gl: .5, wob: 0 }); L.pop();
    // 吊燈
    for (const x of [-2.86, 2.86]) { L.add(cyl(.014, .014, 2.6, .003, 6), 0x1c1b1e, x, 5.95, .1, K); L.add(lathe([[.05, .32], [.1, .3], [.17, .2], [.4, .04], [.42, 0], [.39, 0], [.14, .17], [0, .2]], 34), 0x2f6b4f, x, 5.66, .1, { gl: .55, wob: 0 }); L.add(torus(.41, .012), 0xd9a441, x, 5.67, .1, { r: [Math.PI / 2, 0, 0], gl: .75, wob: 0 }); L.add(ball(.105), 0xffdf9c, x, 5.7, .1, { glow: 1, wob: 0 }); }
    // 茶桌與茶具
    for (let i = 0; i < 4; i++) L.add(box(4.6, .13, .275, .025), w3, 0, 1.01, 1.74 + i * .28, K); L.add(box(4.3, .18, .86, .03), w1, 0, .86, 2.15, K); for (const q of [-1, 1]) for (const z of [-.36, .36]) L.add(box(.19, .9, .19, .03), w1, q * 2.02, .44, 2.15 + z, K); for (const q of [-1, 1]) L.add(box(.1, .1, .72, .02), w2, q * 2.02, .24, 2.15, K);
    const TL = new Lump({ wob: .005, ao: .25 }); TL.push(-1.24, 1.08, 2.2, .04, .84); TL.add(box(1.36, .1, .74, .025), w2, 0, .05, 0, K); for (let i = 0; i < 9; i++) TL.add(box(.115, .025, .62, .008), 0x8a5a32, -.54 + i * .135, .108, 0, K);
    const pot = 0x8e3f28, g1 = { gl: .42, wob: 0 }; TL.add(lathe([[0, 0], [.15, 0], [.19, .02], [.27, .12], [.285, .22], [.2, .33], [.13, .35]], 34), pot, -.3, .12, 0, g1); TL.add(lathe([[0, .075], [.05, .07], [.13, .03], [.15, 0]], 30), pot, -.3, .465, 0, g1); TL.add(ball(.042, 1.2), pot, -.3, .565, 0, g1); TL.add(strip([[-.06, .2, 0], [.05, .27, 0], [.12, .4, 0], [.17, .42, 0]], [.062, .045, .032, .03], 14, 10), pot, 0, .02, 0, g1); TL.add(torus(.115, .027), pot, -.6, .32, 0, g1); TL.add(cyl(.14, .14, .004, .001, 26), 0xd9a441, -.3, .46, 0, { gl: .6, wob: 0 });
    for (const [x, z] of [[.18, -.16], [.45, .03], [.16, .2], [.47, -.24]]) { TL.add(lathe([[0, 0], [.055, 0], [.06, .015], [.1, .07], [.112, .135], [.1, .135], [.07, .05], [0, .035]], 26), 0xf7f0e2, x, .12, z, { gl: .8, wob: 0 }); TL.add(torus(.107, .006), 0x3f6fae, x, .25, z, { r: [Math.PI / 2, 0, 0], gl: .7, wob: 0 }); TL.add(cyl(.088, .088, .012, .003, 20), 0xb56a22, x, .215, z, { gl: .9, wob: 0 }); } TL.pop(); const tray = TL.mesh(Clay.mat); G.add(tray);
    L.push(-.05, 1.08, 2.32); L.add(lathe([[0, .02], [.2, .02], [.27, .06], [.3, .075], [.28, .05], [.2, 0], [0, 0]], 30), 0xf7f0e2, 0, 0, 0, { gl: .75, wob: 0 }); for (const [x, z, a] of [[-.09, -.06, .2], [.09, -.05, -.3], [0, .09, .9]]) L.add(box(.13, .08, .11, .02), 0xe0a94a, x, .07, z, { r: [0, a, 0], wob: 0 }); L.pop();   // 一碟鳳梨酥
    L.push(1.5, 1.09, 2.2, -.12); for (const z of [-.25, .25]) L.add(box(.92, .09, .05, .012), w2, 0, .05, z, K); for (const x of [-.45, .45]) L.add(box(.05, .09, .5, .012), w2, x, .05, 0, K); L.add(box(.9, .06, .03, .008), w2, 0, .06, -.08, K); for (let i = 0; i < 9; i++) { const x = -.37 + i * .0925; L.add(cyl(.007, .007, .48, .002, 6), 0xd9a441, x, .07, -.24, { r: [Math.PI / 2, 0, 0], gl: .7, wob: 0 }); for (const z of [-.19, .0 + (i % 3) * .016, .052 + (i % 3) * .016, .12, .17, .215]) L.add(ball(.042, .7), 0x3a2116, x, .07, z, { s: [1, 1, .58], gl: .55, wob: 0 }); } L.pop();   // 算盤
    G.add(L.mesh(Clay.mat));
    const day = new Date, cal = chalkLine(.7, .74, g => { g.globalAlpha = 1; g.fillStyle = '#b3261d'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '900 .5px "TW Round",sans-serif'; g.fillText(String(day.getDate()), 0, .03); g.fillStyle = '#3a2418'; g.font = '700 .1px "TW Round",sans-serif'; g.fillText(['一', '二', '三', '四', '五', '六', '七', '八', '九', '十', '十一', '十二'][day.getMonth()] + '月', 0, -.3); g.fillText('宜環島', 0, .31); }, 0); cal.position.set(6.35, 4.21, -1.49); G.add(cal);
    const big = (txt, s, cols, y, z, gap = 1.02) => { const Q = new Lump({ wob: .003, ao: 0 }); [...txt].forEach((c, i) => Q.add(glyph(c), cols[i % cols.length], (i - (txt.length - 1) / 2) * s * gap, y, z, { s, r: [0, 0, (i % 2 ? -1 : 1) * .02], gl: .12 })); return Q; };
    const title = new T.Group(); title.add(big('測測您的', .9, [0xfff6e4], 4.99, -1.3).mesh(Clay.matBig), big('台客指數', 1.16, [0xf0ae24, 0xe0452f, 0x3fb0d6, 0x7dc043], 3.88, -1.26).mesh(Clay.matBig)); G.add(title);
    { const u = chalkLine(3.2, .3, g => { g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '700 .19px "TW Round",sans-serif'; g.fillText('勇哥大聲公　特輯', 0, .01); g.lineWidth = .014; for (const q of [-1, 1]) { g.beginPath(); g.moveTo(q * .98, .01); g.lineTo(q * 1.5, .01); g.stroke(); } }); u.position.set(0, 5.66, -1.535); title.add(u); }
    const score = new T.Group(); G.add(score); let doodle;
    { // 分數旁邊的粉筆塗鴉：台灣、茶杯、星星
      const C0 = COAST[0], u = chalkLine(5.2, 2.9, g => { g.lineWidth = .026; g.globalAlpha = .8; g.beginPath(); for (let i = 0; i < C0.length; i += 2) { const x = -1.98 + (C0[i] - 120.95) * .916 * .52, y = .12 - (C0[i + 1] - 23.65) * .52; i ? g.lineTo(x, y) : g.moveTo(x, y); } g.closePath(); g.stroke(); g.fillStyle = '#f0949c'; g.beginPath(); g.arc(-1.98 + (121.5 - 120.95) * .48, .12 - 1.35 * .52, .05, 0, TAU); g.fill();
        g.beginPath(); g.moveTo(1.6, .28); g.quadraticCurveTo(1.66, .78, 1.98, .8); g.quadraticCurveTo(2.3, .78, 2.36, .28); g.closePath(); g.stroke(); g.beginPath(); g.ellipse(1.98, .28, .38, .075, 0, 0, TAU); g.stroke(); for (const k of [-.14, .02, .18]) { g.beginPath(); g.moveTo(1.96 + k, .12); g.bezierCurveTo(1.84 + k, -.02, 2.1 + k, -.1, 1.96 + k, -.26); g.stroke(); }
        g.strokeStyle = '#f3c94a'; g.lineWidth = .02; for (const [x, y, r] of [[1.55, -.75, .11], [2.1, -.95, .08], [-2.3, 1.1, .08], [2.35, -.6, .06]]) { g.beginPath(); for (let i = 0; i <= 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, q = i % 2 ? r * .45 : r; g.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } g.stroke(); } }); u.position.set(0, 4.44, -1.535); doodle = u; G.add(u); u.visible = false; }
    const mk = { yong: Models.yong, ming, biao: biaoFull, asang, azu }, crew = {};
    for (const k in mk) { crew[k] = mk[k](); G.add(crew[k]); }
    function layout(wide) {
      tray.position.x = wide ? 0 : -.4;
      const P = wide ? { yong: [0, 0, .75, 1.12], ming: [-1.75, 0, .85, 1.02], asang: [-3.35, 0, .55, 1.02], biao: [1.85, 0, .8, 1.02], azu: [3.45, .25, .5, 1.02] }
        : { yong: [0, 0, 1.0, 1.0], ming: [-1.42, 0, 1.0, .88], biao: [1.45, 0, .9, .88], asang: [-2.2, .3, -.1, .84], azu: [2.1, .72, -.2, .8] };
      for (const k in P) { const [x, y, z, s] = P[k]; crew[k].position.set(x, y, z); crew[k].scale.setScalar(s); crew[k].userData.y0 = y; crew[k].rotation.y = -x * .07; }
    }
    layout(true);
    function setScore(n) { title.visible = false; score.visible = doodle.visible = true; score.traverse(o => o.isMesh && o.geometry.dispose()); score.clear(); score.add(big(String(n), 2.0, [n >= 75 ? 0xf0ae24 : n >= 45 ? 0xec7a2c : 0x45b2d8], 4.14, -1.22, .66).mesh(Clay.matBig), big('台客指數', .42, [0xfff6e4], 5.56, -1.42).mesh(Clay.matBig)); }
    function setTitle() { title.visible = true; score.visible = doodle.visible = false; }
    return { group: G, crew, layout, setScore, setTitle, score, title };
  }

  const make = { yong: Models.yong, ming, biao: biaoFull, asang, azu };
  return { make, act, teashop, slipper };
})();
