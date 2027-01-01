/* 3D 世界：茶行（開場、中場、結算）與黏土台灣（環島 12 站） */
const World = (() => {
  const { T, ball, cyl, box, rock, Lump } = Clay, TAU = Math.PI * 2, D2R = Math.PI / 180;
  const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), sst = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); }, lerp = (a, b, t) => a + (b - a) * t;
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

  // ---- 經緯度 → 場景座標
  const S = 30, GX = (lon, lat) => [(lon - 120.95) * .916 * S, -(lat - 23.65) * S], GROUND = .55;
  const AT = [[121.45, 25.0, -22], [120.95, 24.72, -50], [120.6, 24.2, -58], [121.0, 23.85, -42], [120.62, 23.42, -52], [120.18, 23.05, -60], [120.38, 22.6, -55], [120.82, 22.04, -14], [121.13, 22.85, 48], [121.5, 23.9, 58], [121.7, 24.53, 62], [121.88, 25.08, 34]];
  const ST = AT.map(([lo, la, az]) => { const [x, z] = GX(lo, la), a = az * D2R; return { x, z, az: a, to: (lx, lz) => [x + lx * Math.cos(a) + lz * Math.sin(a), z - lx * Math.sin(a) + lz * Math.cos(a)] }; });
  const ISLES = [[121.49, 22.66, 1.5], [121.55, 22.05, 1.9], [120.37, 22.34, 1.1], [121.95, 24.84, 1.1], [119.57, 23.57, 2.2], [119.62, 23.3, 1], [118.35, 24.44, 2.4], [119.95, 26.15, 1.6]].map(([a, b, r]) => [...GX(a, b), r]);

  let renderer, island, shop, active, camera, post, free = { x: 0, y: 0, w: 1, h: 1 }, freeT = null, W = 1, H = 1, tier = 0, lowPower = false, night = 0;
  let groves = [], wires, route, stopU = [], truck, truckU = 0, stations = [], hosts = {}, host = null, teashop, clouds = [], pins = [], confetti, bw, skyMat, seaMat, tod = 0, todT = 0;
  const cam = { p: V(), az: 0, el: .4, d: 30 }, goal = { p: V(), az: 0, el: .4, d: 30, hw: 4.3, hh: 3.4 }, drag = { az: 0, el: 0, taz: 0, tel: 0 };
  const moods = {}; let now = 0, speed = 1, job = null;

  // ---- 天色：跟著站次走，早上出發、晚上到九份
  const KEYS = [
    [0, '#4a9fe2', '#dcecee', '#ffe9c6', 2.75, 1.0, 38], [3, '#2f8fdc', '#cdeaf6', '#fff4e2', 2.8, 1.05, 52], [5.5, '#3b93d8', '#e2ecdf', '#ffe3b2', 2.8, 1.0, 40],
    [7, '#5f7ccb', '#ffa65c', '#ffab66', 3.0, .85, 24], [8.3, '#4f55a8', '#ff8468', '#ff9272', 2.4, .8, 22], [9.3, '#2c3378', '#c06a98', '#ab95e0', 1.5, .72, 34], [10.3, '#121845', '#38488f', '#93aaff', 1.15, .5, 46], [11.5, '#0b1032', '#332f70', '#9aacff', 1.05, .46, 48],
  ].map(k => [k[0], new T.Color(k[1]), new T.Color(k[2]), new T.Color(k[3]), ...k.slice(4)]);
  const sky = { top: new T.Color(), hor: new T.Color(), sun: new T.Color(), si: 1, am: 1, el: 40 };
  function skyAt(t) { let i = 0; while (i < KEYS.length - 2 && KEYS[i + 1][0] < t) i++; const a = KEYS[i], b = KEYS[i + 1], k = clamp((t - a[0]) / (b[0] - a[0])); sky.top.lerpColors(a[1], b[1], k); sky.hor.lerpColors(a[2], b[2], k); sky.sun.lerpColors(a[3], b[3], k); sky.si = lerp(a[4], b[4], k); sky.am = lerp(a[5], b[5], k); sky.el = lerp(a[6], b[6], k); night = sst(7.6, 10, t); }

  // ---- 地形
  let hFn, sdf;
  function buildField() {
    const C0 = COAST[0], poly = []; for (let i = 0; i < C0.length; i += 2) poly.push(GX(C0[i], C0[i + 1]));
    const coast = (x, z) => { let d = 1e9, inside = false; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const [ax, az] = poly[i], [bx, bz] = poly[j], ex = bx - ax, ez = bz - az, t = clamp(((x - ax) * ex + (z - az) * ez) / (ex * ex + ez * ez)), dx = x - ax - ex * t, dz = z - az - ez * t; d = Math.min(d, dx * dx + dz * dz); if ((az > z) !== (bz > z) && x < (bx - ax) * (z - az) / (bz - az) + ax) inside = !inside; } return inside ? Math.sqrt(d) : -Math.sqrt(d); };
    const R = []; for (let i = 0; i < 420; i++) { const p = route.getPointAt(i / 420); R.push([p.x, p.z]); }
    const hills = []; Models.rnd(); const ridge = [[121.52, 24.72], [121.3, 24.35], [121.2, 24.0], [121.02, 23.5], [120.9, 23.1], [120.78, 22.62], [120.8, 22.35]].map(p => GX(...p));
    for (let i = 0; i < 92; i++) { const u = Math.random2() * (ridge.length - 1), k = u | 0, f = u - k, o = Math.random2() + Math.random2() - 1; hills.push([lerp(ridge[k][0], ridge[k + 1][0], f) + o * 8.5, lerp(ridge[k][1], ridge[k + 1][1], f) + (Math.random2() - .5) * 4, 2.6 + Math.random2() * 2.4, (1.3 + Math.random2() * 2.6) * (1 - Math.abs(o) * .55)]); }
    for (const [lo, la, r, h] of [[120.957, 23.47, 4.6, 5.3], [121.232, 24.3, 4, 3.7], [121.28, 24.1, 4, 3.9], [120.76, 22.627, 4, 4.4], [121.555, 25.17, 3.6, 2.1], [121.35, 23.35, 3, 1.5], [121.42, 23.55, 3, 1.5]]) hills.push([...GX(lo, la), r, h]);
    sdf = (x, z) => { let p = -1e9; for (const s of ST) p = Math.max(p, 4.9 - Math.hypot(x - s.x, z - s.z)); let r = 1e9; for (const q of R) { const a = x - q[0], b = z - q[1], e = a * a + b * b; if (e < r) r = e; } r = 1.35 - Math.sqrt(r); return [Math.max(coast(x, z), p, r), p, r]; };
    hFn = (x, z, f = sdf(x, z)) => { const land = sst(-1, .55, f[0]); let m = 0; const mask = sst(.3, -2.4, f[1]) * sst(.1, -1.6, f[2]) * sst(1, 4, f[0]); if (mask > 0) for (const h of hills) { const k = 1 - ((x - h[0]) ** 2 + (z - h[1]) ** 2) / (h[2] * h[2]); if (k > 0) m = Math.max(m, h[3] * Math.pow(k, .8)); } return lerp(-1.9, GROUND, land) + m * mask + (f[1] < -.5 && f[2] < -.3 ? Math.sin(x * .9) * Math.sin(z * .8) * .09 * land : 0); };
  }
  Math.random2 = (() => { let s = 91; return () => (s = (s * 16807) % 2147483647) / 2147483647; })();

  // 草地：遠看有色塊、近看有草絲，靠近沙灘和路邊自動換成沙
  function grassMat() {
    const m = new T.MeshStandardMaterial({ vertexColors: true, roughness: .93 });
    m.onBeforeCompile = s => {
      s.uniforms.uClay = { value: Clay.tex };
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vG, vGn;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvG = position; vGn = normal;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vG, vGn; uniform sampler2D uClay; uniform mat3 normalMatrix;')
        .replace('#include <color_fragment>', `#include <color_fragment>
          vec4 a1 = texture2D(uClay, vG.xz * .028), a2 = texture2D(uClay, vG.xz * .15 + .37), a3 = texture2D(uClay, vG.xz * .62), a4 = texture2D(uClay, vG.xz * vec2(2.6, 1.9)); float gr = smoothstep(.02, .16, diffuseColor.g - diffuseColor.r * .88);
          diffuseColor.rgb *= 1. + (a1.z - .5) * .42 + (a2.z - .5) * .26; diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(1.16, 1.04, .78), gr * smoothstep(.5, .8, a2.w) * .5);
          diffuseColor.rgb *= 1. + gr * ((a3.w - .5) * .5 + (a4.w - .5) * .75) + (1. - gr) * (a4.w - .5) * .22; diffuseColor.rgb *= mix(1., .82, smoothstep(.95, .72, normalize(vGn).y) * gr);`)
        .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nvec2 gb = (a2.xy - .5) * .5 + (a3.xy - .5) * .55 + (a4.xy - .5) * .6 * gr; normal = normalize(normal - normalMatrix * vec3(gb.x, 0., gb.y) * .8);');
    };
    return m;
  }

  function buildTerrain() {
    const x0 = -33, x1 = 34, z0 = -54, z1 = 56, st = lowPower ? .56 : .44, nx = Math.ceil((x1 - x0) / st), nz = Math.ceil((z1 - z0) / st), pos = [], col = [], idx = [], F = [], HH = [], c = new T.Color();
    const sand = new T.Color(0xe9d3a2), low = [0x6d9a49, 0x7aa44e, 0x639246, 0x86a852].map(h => new T.Color(h)), mid = new T.Color(0x51874a), hi = new T.Color(0x3a6c48), rk = new T.Color(0x8b8f86), sn = new T.Color(0xf8f6ee);
    for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) {
      const x = x0 + i * st, z = z0 + j * st, f = sdf(x, z), h = hFn(x, z, f); F.push(f[0]); HH.push(h); pos.push(x, h, z);
      const q = (Math.sin(x * .31 + z * .17) * Math.cos(z * .27 - x * .11) + 1) * 1.49, q0 = q | 0;
      c.copy(low[q0]).lerp(low[Math.min(3, q0 + 1)], q - q0).lerp(mid, sst(.75, 1.5, h)); if (h > 2) c.lerp(hi, sst(2, 3.4, h)); if (h > 3.6) c.lerp(rk, sst(3.7, 4.5, h) * .8); if (h > 4.6) c.lerp(sn, sst(4.75, 5.1, h)); c.lerp(sand, 1 - sst(.3, 1.3, f[0])); if (f[2] > -.9 || f[1] > -.6) c.lerp(sand, .35);
      col.push(c.r, c.g, c.b);
    }
    const n = nx + 1; for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const a = j * n + i; if (Math.max(HH[a], HH[a + 1], HH[a + n], HH[a + n + 1]) < -1.5) continue; idx.push(a, a + n, a + 1, a + 1, a + n, a + n + 1); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new T.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals();
    const m = new T.Mesh(g, grassMat()); m.receiveShadow = m.castShadow = true; island.add(m);
    // 海：用離岸距離圖決定深淺和白浪
    const tw = 128, th = 200, px = new Uint8Array(tw * th * 4), ext = [-58, 46, -82, 72];
    for (let j = 0; j < th; j++) for (let i = 0; i < tw; i++) { const x = lerp(ext[0], ext[1], (i + .5) / tw), z = lerp(ext[2], ext[3], (j + .5) / th); let d = sdf(x, z)[0]; for (const s of ISLES) d = Math.max(d, s[2] * 1.15 - Math.hypot(x - s[0], z - s[1])); const k = (j * tw + i) * 4; px[k] = clamp((d + 9) / 12) * 255; px[k + 3] = 255; }
    const dt = new T.DataTexture(px, tw, th); dt.magFilter = dt.minFilter = T.LinearFilter; dt.needsUpdate = true;
    seaMat = new T.MeshStandardMaterial({ color: 0x2f8fc0, roughness: .42 }); const U = seaMat.userData.u = { uT: { value: 0 }, uD: { value: dt }, uE: { value: new T.Vector4(...ext) }, uClay: { value: Clay.tex } };
    seaMat.onBeforeCompile = s => {
      Object.assign(s.uniforms, U);
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvW=(modelMatrix*vec4(position,1.)).xyz;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vW; uniform float uT; uniform sampler2D uD,uClay; uniform vec4 uE; uniform mat3 normalMatrix;')
        .replace('#include <color_fragment>', `vec2 q=(vW.xz-uE.xz)/(uE.yw-uE.xz); float dd=texture2D(uD,clamp(q,0.,1.)).r*12.-9.;
          vec4 n1=texture2D(uClay,vW.xz*.05+uT*vec2(.006,.003)),n2=texture2D(uClay,vW.zx*.13-uT*vec2(.008,.005)),n3=texture2D(uClay,vW.xz*.37+uT*vec2(-.014,.011)); float w=dd+(n2.z-.5)*.9;
          diffuseColor.rgb=mix(vec3(.012,.12,.27),vec3(.025,.27,.45),smoothstep(-9.,-3.,w)); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.07,.50,.56),smoothstep(-3.6,-1.1,w)); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.34,.74,.70),smoothstep(-1.3,-.1,w)); diffuseColor.rgb*=.9+.22*n1.z;
          float ph=w*2.7-uT*.7; float band=smoothstep(.80,.97,sin(ph))*smoothstep(-2.6,-.5,w)*smoothstep(.30,.62,n3.w+.12*n2.z); float edge=smoothstep(-.50,-.26,dd+(n2.z-.5)*.32+(n3.w-.5)*.22+.07*sin(uT*1.1+vW.x*.8)); float lace=edge*(.62+.38*smoothstep(.34,.5,n3.w));
          float foam=clamp(band*.62+lace,0.,1.); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.95,.97,.95),foam);`)
        .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor=mix(.2,.9,foam);')
        .replace('#include <normal_fragment_maps>', 'normal=normalize(normal+normalMatrix*vec3((n1.x-.5)*.5+(n2.x-.5)*.55+(n3.x-.5)*.5,0.,(n1.y-.5)*.5+(n2.y-.5)*.55+(n3.y-.5)*.5)*.5*(1.-foam*.7));');
    };
    const sea = new T.Mesh(new T.PlaneGeometry(900, 900).rotateX(-Math.PI / 2), seaMat); sea.receiveShadow = true; island.add(sea);
    // 離島
    const L = new Lump({ wob: .03, ao: .3 }); ISLES.forEach(([x, z, r], i) => { L.add(cyl(r * 1.05, r * .9, .34, .12, 22), 0xe8cf98, x, -.12, z); L.add(rock(r * 1.5, r * .95, r * 1.25, i + 5, .1, .9), 0x66a04c, x, r * .2, z); L.add(rock(r * .8, r * .6, r * .7, i + 9, .1, .9), 0x4d8a48, x + r * .25, r * .42, z - r * .1); }); island.add(L.mesh());
    // 公路
    const rp = [], ri = [], rc = [], N = 900, grey = new T.Color(0x54565c), wh = new T.Color(0xf7efdc); for (let i = 0; i <= N; i++) { const p = route.getPointAt(i / N % 1), t = route.getTangentAt(i / N % 1); for (const s of [-.8, -.67, -.65, -.06, -.05, .05, .06, .65, .67, .8]) { rp.push(p.x - t.z * s, GROUND + .035 + (Math.abs(s) > .7 ? -.03 : 0), p.z + t.x * s); const a = Math.abs(s); const k = a > .66 ? wh : a < .055 && i % 6 < 3 ? wh : grey; rc.push(k.r, k.g, k.b); } if (i < N) for (let k = 0; k < 9; k++) { const a = i * 10 + k; ri.push(a, a + 1, a + 10, a + 1, a + 11, a + 10); } }
    const rg = new T.BufferGeometry(); rg.setAttribute('position', new T.Float32BufferAttribute(rp, 3)); rg.setAttribute('color', new T.Float32BufferAttribute(rc, 3)); rg.setIndex(ri); rg.computeVertexNormals(); const rm = new T.Mesh(rg, Clay.patch(new T.MeshStandardMaterial({ vertexColors: true, roughness: .85, side: T.DoubleSide }), .4, .8)); rm.receiveShadow = true; island.add(rm);
    const lane = (x, z, w) => ST.some(s => { const a = x - s.x, b = z - s.z, lx = a * Math.cos(s.az) - b * Math.sin(s.az), lz = a * Math.sin(s.az) + b * Math.cos(s.az); return lz > 1 && lz < 31 && Math.abs(lx) < Math.min(w, Math.max((17 - lz) * .5, (30 - lz) * .26) + 1.2); });   // 鏡頭到站之間留空
    // 西部平原的田：一格一格的黏土片
    const FD = [], ca = Math.cos(.32), sa = Math.sin(.32); for (let i = -34; i < 34; i++) for (let j = -40; j < 40; j++) { const u = i * 1.62, v = j * 1.12, x = u * ca + v * sa - 6, z = -u * sa + v * ca + 2, f = sdf(x, z); if (f[0] < 1.3 || f[1] > -1 || f[2] > -1 || hFn(x, z, f) > .72 || Math.sin(i * .9 + j * .35) + Math.sin(j * .7 - i * .3) < -.35) continue; FD.push([x, z, i, j]); }
    const fm = new T.InstancedMesh(box(1.5, .16, 1, .07, 3), Clay.matInst, FD.length), fq = new T.Quaternion().setFromEuler(new T.Euler(0, .32, 0)), fM = new T.Matrix4(); FD.forEach(([x, z, i, j], k) => { fm.setMatrixAt(k, fM.compose(V(x, GROUND + .03, z), fq, V(1, 1, 1))); fm.setColorAt(k, c.setHex([0x9cc04e, 0xc9b94c, 0x7fae48, 0xb3c552, 0x8fb7a0][Math.abs(i * 7 + j * 3 + (i * j) % 5) % 5])); }); fm.receiveShadow = true; fm.frustumCulled = false; island.add(fm);
    // 樹林：照最近的站分區，遠的區不畫；看地圖時換成簡單版
    const near = (x, z) => { let b = 0, m = 1e9; ST.forEach((s, i) => { const d = Math.hypot(x - s.x, z - s.z); if (d < m) m = d, b = i; }); return [b, m]; }, max = lowPower ? 460 : 900;
    const chunk = Array.from({ length: 12 }, () => [[], [], []]); let cnt = 0, guard = 0;
    while (cnt < max && guard++ < 12000) { const x = lerp(-27, 30, Math.random2()), z = lerp(-50, 52, Math.random2()), f = sdf(x, z); if (f[0] < 1 || f[1] > -.5 || f[2] > -.5) continue; const h = hFn(x, z, f); if (h > 4.6 || (h < .8 && Math.random2() > .24) || lane(x, z, 5.6)) continue; const k = h > 1.4 && Math.random2() > .35 ? 2 : Math.random2() > .5 ? 1 : 0; chunk[near(x, z)[0]][k].push([x, h, z, .6 + Math.random2() * .5]); cnt++; }
    const trunk = new Lump({ wob: 0, ao: 0 }); trunk.add(cyl(.085, .06, .62, .02, 8), 0x7a5236); const join = (q, kind) => { const L = new Lump({ wob: 0, ao: 0 }); L.add(cyl(.09, .06, .6, .02, 7), 0x8c5f3c, 0, 0, 0, { mt: 0 }); if (kind === 2) L.add(Clay.fir(q, 4), 0xffffff, 0, 0, 0); else L.add(Clay.leaf(kind + 2, q, kind ? 17 : 13, kind ? 1.05 : .86), 0xffffff, 0, kind ? 1.02 : .9, 0, { s: kind ? [.44, .52, .44] : .5 }); const m = L.mesh(Clay.matLeaf).children[0].geometry; return m; };
    const GE = [0, 1, 2].map(k => [join(lowPower ? .7 : 1.05, k), join(.5, k)]), cols = [[0x7fae4c, 0x6ba048, 0x92b552, 0x5f9648], [0x5b9447, 0x76a549, 0x4f8a48, 0x86a848], [0x3a7a4c, 0x447f4a, 0x2f6c45, 0x4d8a50]], M = new T.Matrix4(), q = new T.Quaternion();
    groves = chunk.map((set, ci) => { const G = new T.Group(); G.userData.lod = [[], []]; set.forEach((list, k) => { if (!list.length) return; GE[k].forEach((g, l) => { const m = new T.InstancedMesh(g, Clay.matLeaf, list.length); list.forEach(([x, y, z, s], i) => { m.setMatrixAt(i, M.compose(V(x, y - .07, z), q.setFromEuler(new T.Euler(0, i * 2.4, 0)), V(s, s * (.92 + (i % 5) * .05), s))); m.setColorAt(i, new T.Color(cols[k][i % 4])); }); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; G.userData.lod[l].push(m); G.add(m); }); }); island.add(G); return G; });
    // 站邊的草叢、小花、石頭
    const tuft = (() => { const P = [], C = [], I = []; for (let b = 0; b < 7; b++) { const a = b * 2.4, r = .05 + (b % 3) * .03, l = .17 + (b % 4) * .035, k = P.length / 3, w = .017, cx = Math.cos(a), sx = Math.sin(a); for (let i = 0; i < 3; i++) { const u = i / 2, o = r + u * u * .11, ww = w * (1 - u * .9); for (const e of [-1, 1]) { P.push(cx * o - sx * ww * e, u * l, sx * o + cx * ww * e); const t = .8 + u * .45; C.push(t, t, t * .9); } } for (let i = 0; i < 2; i++) I.push(k + i * 2, k + i * 2 + 1, k + i * 2 + 2, k + i * 2 + 1, k + i * 2 + 3, k + i * 2 + 2); } const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('color', new T.Float32BufferAttribute(C, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(P.map((_, i) => i % 3 === 1 ? 1 : 0), 3)); g.setIndex(I); return g; })();
    const bloom = (() => { const L = new Lump({ wob: 0, ao: 0 }); for (let k = 0; k < 5; k++) L.add(ball(.032, .35), 0xffffff, Math.cos(k * 1.257) * .036, .15, Math.sin(k * 1.257) * .036, { s: [1, .5, 1] }); L.add(ball(.024, .35), 0xffd34d, 0, .162, 0); L.add(cyl(.008, .008, .15, .002, 5), 0x6f9a48); return L.mesh().children[0].geometry; })(), stone = rock(.3, .18, .26, 3, .1, .9);
    const tuftMat = Clay.patch(new T.MeshStandardMaterial({ vertexColors: true, roughness: .9, side: T.DoubleSide }), .8, 0), bits = [[tuft, tuftMat, lowPower ? 190 : 430, [0x86ad50, 0x789f48, 0x9bb85a, 0x6b964a]], [bloom, Clay.matLeaf, lowPower ? 16 : 32, [0xfff6ea, 0xf7c24c, 0xee8f9f, 0xfff6ea]], [stone, Clay.matInst, 16, [0xb9b3a4, 0xa8a294, 0xc9c1ae]]];
    ST.forEach((s, ci) => bits.forEach(([g, mt, n, cs], bi) => { const list = []; let gd = 0; while (list.length < n && gd++ < n * 14) { const a = Math.random2() * TAU, r = 4.25 + Math.pow(Math.random2(), 1.5) * 7.5, x = s.x + Math.cos(a) * r, z = s.z + Math.sin(a) * r, f = sdf(x, z); if (f[0] < (bi === 2 ? .2 : 1.25) || f[1] > -.12 || f[2] > -.15) continue; if (!bi && Math.sin(x * 1.3) * Math.cos(z * 1.1) < -.25) continue; const h = hFn(x, z, f); if (h > 2.6) continue; list.push([x, h, z, .75 + Math.random2() * .65]); } if (!list.length) return; const m = new T.InstancedMesh(g, mt, list.length); list.forEach(([x, y, z, k], i) => { m.setMatrixAt(i, M.compose(V(x, y - .02, z), q.setFromEuler(new T.Euler(0, i * 2.1, 0)), V(k, k * (bi ? 1 : .8 + (i % 4) * .15), k))); m.setColorAt(i, new T.Color(cs[i % cs.length])); }); m.castShadow = bi > 0; m.receiveShadow = true; m.frustumCulled = false; m.userData.detail = 1; groves[ci].add(m); }));
    // 路邊電線桿：黃黑斜紋、礙子、三條線
    const PL = new Lump({ wob: 0, ao: .3 }), len = route.getLength(), np = Math.round(len / 5.2), tops = []; for (let i = 0; i < np; i++) { const u = i / np, pt = route.getPointAt(u), tg = route.getTangentAt(u), nr = near(pt.x, pt.z), sd = (pt.x * -tg.z + pt.z * tg.x) > 0 ? -1 : 1, x = pt.x - tg.z * sd * 1.32, z = pt.z + tg.x * sd * 1.32, f = sdf(x, z); const lc = ST.some(s => { const a = x - s.x, b = z - s.z, lx = a * Math.cos(s.az) - b * Math.sin(s.az), lz = a * Math.sin(s.az) + b * Math.cos(s.az); return lz > -2 && lz < 22 && Math.abs(lx) < 6.5 + Math.max(0, 8 - lz) * .4; }); if (nr[1] < 6.4 || lc || f[1] > -.5 || f[0] < .5) { tops.push(null); continue; } const y = hFn(x, z, f) - .1, ry = Math.atan2(tg.x, tg.z); PL.push(x, y, z, ry); PL.add(cyl(.085, .055, 3, .01, 9), 0xa9a79e); for (let k = 0; k < 4; k++) PL.add(cyl(.088 - k * .001, .087 - k * .001, .14, .004, 9), k % 2 ? 0x2b2a2c : 0xf2b92e, 0, .28 + k * .14, 0); PL.add(box(.95, .06, .07, .015), 0x8c8a82, 0, 2.72, 0); for (const k of [-.4, 0, .4]) PL.add(cyl(.03, .024, .1, .01, 7), 0xf2efe6, k, 2.75, 0, { gl: .7 }); if (i % 3 === 0) PL.add(cyl(.13, .13, .34, .03, 11), 0x9fa6a8, .2, 2.15, 0); PL.pop(); tops.push([-.4, 0, .4].map(k => [x + Math.cos(ry) * k, y + 2.87, z - Math.sin(ry) * k])); }
    tops.forEach((a, i) => { const b = tops[(i + 1) % tops.length]; if (!a || !b) return; a.forEach((p, k) => { const e = b[k], mid = [(p[0] + e[0]) / 2, (p[1] + e[1]) / 2 - .28, (p[2] + e[2]) / 2]; PL.add(Clay.strip([p, mid, e], .012, 8, 4), 0x2c2b2e, 0, 0, 0, { ao: 0 }); }); }); wires = PL.mesh(); island.add(wires);
  }

  // ---- 後製：接觸陰影 → 景深 → 光暈 → 調色
  function makePost() {
    const quad = new T.Mesh(new T.PlaneGeometry(2, 2)), sc = new T.Scene(), oc = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1); quad.frustumCulled = false; sc.add(quad);
    const o = { type: T.HalfFloatType, depthBuffer: false }, RT = (q = {}) => new T.WebGLRenderTarget(4, 4, { ...o, ...q }), dt = new T.DepthTexture(4, 4, T.UnsignedIntType);
    const rt = new T.WebGLRenderTarget(4, 4, { type: T.HalfFloatType, samples: 4, depthTexture: dt }), ao = RT({ magFilter: T.LinearFilter }), ao2 = RT(), pre = RT(), dof = RT(), q4 = RT(), b8 = RT(), b8t = RT(), b16 = RT(), b16t = RT();
    const vs = 'varying vec2 u; void main(){u=uv; gl_Position=vec4(position.xy,0.,1.);}', N = lowPower ? 9 : 16, G = lowPower ? 22 : 30;
    const P = { value: new T.Vector4() }, Q = { value: new T.Vector2() }, D = { value: dt }, px = { value: new T.Vector2() };   // P: P00,P11,P20,P21  Q: P22,P32
    const LZ = 'uniform sampler2D dz; uniform vec2 Q; float lz(vec2 q){ return Q.y/(texture2D(dz,q).x*2.-1.+Q.x); }';
    const sm = (fragmentShader, uniforms) => new T.ShaderMaterial({ vertexShader: vs, fragmentShader, uniforms, depthTest: false, depthWrite: false, toneMapped: false });
    // 接觸陰影：從深度還原表面，往外繞一圈看有沒有被擋住
    const mAO = sm(`varying vec2 u; uniform vec4 P; uniform vec2 px; uniform float rad; ${LZ}
      vec3 vp(vec2 q){ float z=lz(q); return vec3((q*2.-1.+P.zw)*z/P.xy,z); }
      void main(){ vec3 c=vp(u); if(c.z>260.){ gl_FragColor=vec4(1.,c.z,0.,1.); return; }
        vec3 l=c-vp(u-vec2(px.x,0.)),r=vp(u+vec2(px.x,0.))-c,d=c-vp(u-vec2(0.,px.y)),t=vp(u+vec2(0.,px.y))-c; vec3 dx=abs(l.z)<abs(r.z)?l:r,dy=abs(d.z)<abs(t.z)?d:t; vec3 n=normalize(cross(dy,dx)); if(dot(n,c)>0.) n=-n;
        float rot=6.2832*fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))),s=0.; vec2 R=rad*P.xy*.5/c.z;
        for(int i=0;i<${N};i++){ float f=(float(i)+.5)/${N}.; float a=f*${N > 10 ? '31.4' : '18.8'}+rot; vec2 q=u+vec2(cos(a),sin(a))*R*(f*f*.92+.03); if(q.x<0.||q.y<0.||q.x>1.||q.y>1.) continue; vec3 v=vp(q)-c; float vv=dot(v,v),vn=dot(v,n)-.012*rad-.0012*c.z; s+=max(0.,vn)/(vv+.02*rad)*smoothstep(rad*rad,rad*rad*.25,vv); }
        gl_FragColor=vec4(clamp(1.-s*rad*1.9/${N}.,0.,1.),c.z,0.,1.); }`, { dz: D, Q, P, px, rad: { value: 1 } });
    const mAB = sm(`varying vec2 u; uniform sampler2D t; uniform vec2 d; void main(){ vec2 c=texture2D(t,u).xy; float s=c.x,w=1.; for(int i=-4;i<=4;i++){ if(i==0) continue; vec2 q=texture2D(t,u+d*float(i)).xy; float k=exp(-float(i*i)*.09)*max(0.,1.-abs(q.y-c.y)*9./(.4+c.y*.06)); s+=q.x*k; w+=k; } gl_FragColor=vec4(s/w,c.y,0.,1.); }`, { t: { value: null }, d: { value: new T.Vector2() } });
    // 景深：先縮半並算失焦量，再用圓盤取樣做散景
    const mPre = sm(`varying vec2 u; uniform sampler2D t; uniform vec4 F; ${LZ} void main(){ float z=lz(u); float k=z>F.x?(z-F.x-F.y)/F.z:(F.x-F.y-z)/F.z*2.; gl_FragColor=vec4(min(texture2D(t,u).rgb,vec3(9.)),clamp(k,0.,1.)*F.w); }`, { t: { value: rt.texture }, dz: D, Q, F: { value: new T.Vector4(1, 1, 1, 1) } });
    const mDof = sm(`varying vec2 u; uniform sampler2D t; uniform vec2 px; uniform float R; void main(){ vec4 c=texture2D(t,u); vec3 s=c.rgb*.6; float w=.6; if(c.a>.02) for(int i=0;i<${G};i++){ float f=sqrt((float(i)+.5)/${G}.),a=float(i)*2.39996; vec4 q=texture2D(t,u+vec2(cos(a),sin(a))*f*R*c.a*px); float k=clamp(q.a/c.a*1.25-.25,0.,1.)*(1.+.5*min(dot(q.rgb,vec3(.33)),5.)); s+=q.rgb*k; w+=k; } gl_FragColor=vec4(s/w,c.a); }`, { t: { value: pre.texture }, px, R: { value: 8 } });
    const mBr = sm(`varying vec2 u; uniform sampler2D t; uniform vec2 d; uniform float th; void main(){ vec3 c=(texture2D(t,u+d).rgb+texture2D(t,u-d).rgb+texture2D(t,u+vec2(d.x,-d.y)).rgb+texture2D(t,u+vec2(-d.x,d.y)).rgb)*.25; float l=max(c.r,max(c.g,c.b)); gl_FragColor=vec4(c*max(0.,l-th)/max(l,.001),1.); }`, { t: { value: null }, d: { value: new T.Vector2() }, th: { value: 0 } });
    const mBl = sm(`varying vec2 u; uniform sampler2D t; uniform vec2 d; void main(){ vec3 c=texture2D(t,u).rgb*.1964; c+=(texture2D(t,u+d*1.41).rgb+texture2D(t,u-d*1.41).rgb)*.2969; c+=(texture2D(t,u+d*3.29).rgb+texture2D(t,u-d*3.29).rgb)*.0945; c+=(texture2D(t,u+d*5.2).rgb+texture2D(t,u-d*5.2).rgb)*.0104; gl_FragColor=vec4(c,1.); }`, { t: { value: null }, d: { value: new T.Vector2() } });
    const comp = new T.ShaderMaterial({ vertexShader: vs, depthTest: false, depthWrite: false, uniforms: { t: { value: rt.texture }, b: { value: dof.texture }, g: { value: b8.texture }, g2: { value: b16.texture }, a: { value: ao.texture }, dz: D, Q, F: mPre.uniforms.F, ak: { value: 1 }, bk: { value: .5 }, vg: { value: .3 }, asp: { value: 1 }, ctr: { value: new T.Vector2(.5, .5) }, sh: { value: lowPower ? 0 : .22 }, sp: { value: new T.Vector2() }, tone: { value: 0 } },
      fragmentShader: `varying vec2 u; uniform sampler2D t,b,g,g2,a; uniform vec4 F; uniform float ak,bk,vg,asp,sh,tone; uniform vec2 ctr,sp; ${LZ}
      void main(){ vec3 c=texture2D(t,u).rgb; if(sh>0.){ vec3 m=(texture2D(t,u+sp).rgb+texture2D(t,u-sp).rgb+texture2D(t,u+vec2(sp.x,-sp.y)).rgb+texture2D(t,u+vec2(-sp.x,sp.y)).rgb)*.25; c=max(c+clamp(c-m,-.25,.25)*sh*2.,0.); }
        float z=lz(u),k=clamp(z>F.x?(z-F.x-F.y)/F.z:(F.x-F.y-z)/F.z*2.,0.,1.)*F.w; vec4 bb=texture2D(b,u); c=mix(c,bb.rgb,smoothstep(.04,.3,k));
        float o=mix(1.,texture2D(a,u).x,ak*(1.-smoothstep(70.,150.,z))); float l0=max(c.r,max(c.g,c.b)); o=mix(o,1.,max(smoothstep(1.1,2.2,l0),smoothstep(.03,.35,k))); c*=pow(vec3(o),vec3(1.05,1.25,1.35));
        c+=(texture2D(g,u).rgb*.6+texture2D(g2,u).rgb*.55)*bk; vec2 q=(u-ctr)*vec2(min(1.15,asp),1.); c*=1.-vg*smoothstep(.3,1.,length(q)); gl_FragColor=vec4(c,1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
        vec3 e=gl_FragColor.rgb; float l=dot(e,vec3(.299,.587,.114)); float sat=max(e.r,max(e.g,e.b))-min(e.r,min(e.g,e.b)); e=mix(vec3(l),e,1.02+.12*(1.-sat)); e=mix(e,e*e*(3.-2.*e),.3); e+=mix(vec3(-.012,-.002,.016),vec3(.014,.004,-.014),l)*(1.-tone); e+=(fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))-.5)*.008; gl_FragColor=vec4(e,1.);
      }` });
    const draw = (m, to) => { quad.material = m; renderer.setRenderTarget(to); renderer.render(sc, oc); };
    const blur = (x, y, r) => { const U = mBl.uniforms; U.t.value = x.texture; U.d.value.set(r / x.width, 0); draw(mBl, y); U.t.value = y.texture; U.d.value.set(0, r / x.height); draw(mBl, x); };
    const down = (x, y, th) => { const U = mBr.uniforms; U.t.value = x.texture; U.d.value.set(.5 / x.width * 1.5, .5 / x.height * 1.5); U.th.value = th; draw(mBr, y); };
    return { comp, set(f) { mPre.uniforms.F.value.set(f.z, f.range, f.span, f.dof); mAO.uniforms.rad.value = f.rad; comp.uniforms.ak.value = f.ao; },
      size(w, h) { rt.setSize(w, h); const S = (r, k) => r.setSize(Math.max(2, w / k | 0), Math.max(2, h / k | 0)); for (const r of [ao, ao2, pre, dof]) S(r, 2); S(q4, 4); S(b8, 8); S(b8t, 8); S(b16, 16); S(b16t, 16); comp.uniforms.sp.value.set(.75 / w, .75 / h); },
      render(scene, cm, to = null) {
        renderer.setRenderTarget(rt); renderer.render(scene, cm); const e = cm.projectionMatrix.elements; P.value.set(e[0], e[5], e[8], e[9]); Q.value.set(e[10], e[14]); px.value.set(1 / ao.width, 1 / ao.height);
        if (comp.uniforms.ak.value > 0) { draw(mAO, ao); const U = mAB.uniforms; U.t.value = ao.texture; U.d.value.set(1 / ao.width, 0); draw(mAB, ao2); U.t.value = ao2.texture; U.d.value.set(0, 1 / ao.height); draw(mAB, ao); }
        draw(mPre, pre); if (mPre.uniforms.F.value.w > 0) { mDof.uniforms.R.value = Math.min(ao.height, ao.width * 1.2) / 450 * 7.5; draw(mDof, dof); }
        down(pre, q4, 1.15); down(q4, b8, 0); blur(b8, b8t, 1.5); down(b8, b16, 0); blur(b16, b16t, 1.9); draw(comp, to);
      } };
  }

  function lights(scene, o) {
    const hemi = new T.HemisphereLight(o.sky, o.gnd, o.amb), sun = new T.DirectionalLight(o.sun, o.si), pt = new T.PointLight(0xffc68c, 0, 26, 1.6); sun.castShadow = true; const rim = new T.DirectionalLight(o.rim, o.ri); scene.add(rim, rim.target); sun.shadow.mapSize.setScalar(lowPower ? 1024 : 2048); sun.shadow.bias = -.0006; sun.shadow.normalBias = .05; sun.shadow.radius = (o.soft || 6) * (lowPower ? .55 : 1); scene.add(hemi, sun, sun.target, pt); scene.userData = { hemi, sun, pt, rim }; return scene.userData;
  }

  async function init(canvas, progress) {
    const ua = navigator.userAgent; lowPower = /Android|iPhone|iPad|Mobile/i.test(ua) || (navigator.maxTouchPoints > 1 && Math.min(screen.width, screen.height) < 900);
    renderer = new T.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
    renderer.toneMapping = T.CustomToneMapping; renderer.toneMappingExposure = .74; renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFSoftShadowMap;
    camera = new T.PerspectiveCamera(28, 1, .5, 900); const breathe = () => new Promise(r => setTimeout(r));
    // 環境光：一個小小的漸層房間
    const studio = (lo, hi, key, kd, box2) => { const es = new T.Scene(); es.add(new T.Mesh(new T.SphereGeometry(10, 32, 24), new T.ShaderMaterial({ side: T.BackSide, uniforms: { lo: { value: new T.Color(...lo) }, hi: { value: new T.Color(...hi) }, key: { value: new T.Color(...key) }, kd: { value: V(...kd).normalize() }, b2: { value: box2 } }, vertexShader: 'varying vec3 p; void main(){p=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: `varying vec3 p; uniform vec3 lo,hi,key,kd; uniform float b2; void main(){ vec3 d=normalize(p); vec3 c=mix(lo,hi,smoothstep(-.25,.65,d.y)); vec3 a=normalize(cross(vec3(0.,1.,0.),kd)),b=cross(kd,a); vec2 q=vec2(dot(d,a),dot(d,b)); float w=step(0.,dot(d,kd))*smoothstep(.30,.24,abs(q.x))*smoothstep(.34,.28,abs(q.y)); w*=mix(1.,smoothstep(.0,.03,abs(q.x))*smoothstep(.0,.03,abs(q.y)),b2); c+=key*w; c+=key*.22*smoothstep(.75,.95,dot(d,normalize(vec3(.8,.25,.5)))); gl_FragColor=vec4(c,1.); }` }))); const pm = new T.PMREMGenerator(renderer), t = pm.fromScene(es, .012).texture; pm.dispose(); return t; };
    const envs = () => [studio([.34, .25, .18], [.72, .62, .52], [7, 5.8, 4.4], [-.6, .55, .7], 1), studio([.42, .44, .34], [.62, .84, 1.15], [6, 5.4, 4.4], [-.5, .75, .5], 0)]; let [env, envOut] = envs();
    renderer.domElement.addEventListener('webglcontextrestored', () => setTimeout(() => { [env, envOut] = envs(); shop.environment = env; island.environment = envOut; }, 0));   // 手機切走再回來，環境光要重做

    // 茶行
    shop = new T.Scene(); shop.background = new T.Color(0x3a2418); shop.environment = env; const sl = lights(shop, { sky: 0xfff2e2, gnd: 0x9a7458, amb: .85, sun: 0xffefdc, si: 2.9, soft: 8, rim: 0xa9c8ff, ri: 1.5 }); sl.sun.position.set(-7, 11, 12); sl.sun.target.position.set(0, 2, 0); sl.rim.position.set(9, 7, -5); sl.rim.target.position.set(0, 2, 1); Object.assign(sl.sun.shadow.camera, { left: -8, right: 8, top: 8, bottom: -6, near: 1, far: 34 }); sl.pt.position.set(0, 5.6, 3.2); sl.pt.intensity = 9; sl.pt.distance = 20;
    teashop = Cast.teashop(); shop.add(teashop.group); progress(.25); await breathe();

    // 台灣
    island = new T.Scene(); island.environment = envOut; island.fog = new T.Fog(0xffffff, 60, 260); lights(island, { sky: 0xffffff, gnd: 0xb59a6a, amb: 2, sun: 0xffffff, si: 3, rim: 0xffffff, ri: 1 });
    skyMat = new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, fog: false, uniforms: { a: { value: sky.top }, b: { value: sky.hor }, n: { value: 0 }, t: { value: 0 }, sd: { value: V(0, 1, 0) }, sc: { value: sky.sun }, uClay: { value: Clay.tex } }, vertexShader: 'varying vec3 p; void main(){p=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: `varying vec3 p; uniform vec3 a,b,sd,sc; uniform float n,t; uniform sampler2D uClay; float h(vec2 q){return fract(sin(dot(q,vec2(12.98,78.23)))*43758.5);}
      void main(){ vec3 d=normalize(p); float y=d.y,az=atan(d.z,d.x); vec3 c=mix(b*1.34,a*1.3,pow(smoothstep(-.03,.34,y),.62));
        float s0=max(0.,dot(d,sd)); c+=sc*(pow(s0,6.)*.16+pow(s0,40.)*.3)*(1.-n*.7);
        vec2 q=vec2(az*.9+t*.0016,y*2.6); float f=texture2D(uClay,q).z*.62+texture2D(uClay,q*2.7+.3).w*.28+texture2D(uClay,q*6.1).w*.16; float cov=smoothstep(.53,.70,f+.10*smoothstep(.0,.10,y)-.34*smoothstep(.12,.42,y)); float lit=texture2D(uClay,q+vec2(.0,.035)).z; vec3 cc=mix(b*1.05,vec3(1.35,1.3,1.22)*mix(vec3(1.),sc,.5),clamp(.75+(f-lit)*1.8,0.,1.))*mix(1.,.34,n); c=mix(c,cc,cov*.85*smoothstep(-.01,.05,y));
        vec2 g=vec2(az*26.,y*52.),i=floor(g),fr=fract(g)-.5; float r=h(i); float s=smoothstep(.15,.0,length(fr-vec2(h(i+3.)-.5,h(i+7.)-.5)*.6))*step(.86,r); c+=vec3(1.,.93,.75)*s*n*(1.-cov)*smoothstep(.05,.3,y)*(1.3+.6*sin(t*2.+r*60.)); gl_FragColor=vec4(c,1.); }` });
    const dome = new T.Mesh(new T.SphereGeometry(600, 32, 20), skyMat); dome.frustumCulled = false; island.add(dome); island.userData.dome = dome;
    const stops = ST.map(s => s.to(2.85, 4.35)), pts = [], via = { 6: [[120.6, 22.3]], 7: [[120.93, 22.28]], 8: [[121.4, 23.25]], 11: [[121.66, 25.24]] };
    stops.forEach((p, i) => { pts.push(V(p[0], GROUND, p[1])); (via[i] || []).forEach(q => { const g = GX(...q); pts.push(V(g[0], GROUND, g[1])); }); });
    route = new T.CatmullRomCurve3(pts, true, 'centripetal'); route.arcLengthDivisions = 1400;
    stopU = stops.map(p => { let b = 0, m = 1e9; for (let i = 0; i < 2400; i++) { const q = route.getPointAt(i / 2400), d = (q.x - p[0]) ** 2 + (q.z - p[1]) ** 2; if (d < m) m = d, b = i / 2400; } return b; });
    buildField(); buildTerrain(); progress(.45); await breathe();
    for (let i = 0; i < 12; i++) { const g = Models.station(i); g.position.set(ST[i].x, GROUND + .33, ST[i].z); g.rotation.y = ST[i].az; island.add(g); stations.push(g); progress(.45 + .035 * (i + 1)); await breathe(); }
    for (const k of ['ming', 'biao', 'asang', 'azu']) { const c = Cast.make[k](); c.visible = false; c.scale.setScalar(.8); island.add(c); hosts[k] = c; }
    truck = Models.truck(); island.add(truck); truckU = stopU[0]; placeTruck();
    for (let i = 0; i < 11; i++) { const c = Models.cloud(.8 + Math.random2() * .8); c.position.set(lerp(-22, 26, Math.random2()), 9 + Math.random2() * 4, lerp(-46, 50, i / 11)); island.add(c); clouds.push(c); }
    confetti = new T.InstancedMesh(box(.16, .05, .11, .02), Clay.matInst, 150); confetti.frustumCulled = false; confetti.visible = false; confetti.userData.p = []; const cc = [0xd8322a, 0x1f63b0, 0xf3b731, 0x46aca0, 0xf0949c, 0xfff6e4]; for (let i = 0; i < 150; i++) confetti.setColorAt(i, new T.Color(cc[i % 6]));
    bw = new T.Group(); bw.add(Models.bwei(), Models.bwei()); bw.visible = false; progress(.94); await breathe();
    const av = avatars(); post = makePost(); skyAt(0);
    try { renderer.compile(shop, camera); renderer.compile(island, camera); } catch (e) { }
    bindDrag(canvas); setShop('title'); cam.p.copy(goal.p); cam.az = goal.az; cam.el = goal.el; resize(); progress(1); requestAnimationFrame(loop);
    return av;
  }

  // 對話框用的大頭照
  function avatars() {
    const out = {}, s = new T.Scene(), c = new T.PerspectiveCamera(24, 1, .1, 30); s.environment = shop.environment; const l = lights(s, { sky: 0xfff4e0, gnd: 0xa08060, amb: 1.8, sun: 0xfff0d8, si: 2.5, rim: 0xbfd6ff, ri: 1.4 }); l.sun.position.set(-3, 5, 6); l.rim.position.set(5, 4, -4); l.sun.castShadow = false; renderer.setPixelRatio(1); renderer.setSize(168, 168, false); renderer.setClearColor(0, 0);
    for (const k of ['yong', 'ming', 'biao', 'asang', 'azu']) { const g = Cast.make[k](); s.add(g); const y = g.userData.head.position.y + .6; c.position.set(.35, y + .12, 4.5); c.lookAt(0, y, 0); renderer.setRenderTarget(null); renderer.clear(); renderer.render(s, c); out[k] = renderer.domElement.toDataURL('image/png'); s.remove(g); }
    renderer.setClearColor(0, 1); return out;
  }

  // ---- 鏡頭
  function resize() {
    W = innerWidth; H = innerHeight; const cap = [lowPower ? 1.7 : 2, lowPower ? 1.35 : 1.5, 1.1, .85][tier], pr = Math.min(devicePixelRatio || 1, cap); renderer.setPixelRatio(pr); renderer.setSize(W, H, false); post.size(Math.round(W * pr), Math.round(H * pr)); camera.aspect = W / H;
  }
  const fitD = () => { const f = H / 2 / Math.tan(camera.fov * D2R / 2); return f * Math.max(goal.hh / (free.h / 2), goal.hw / (free.w / 2)); };
  let wide = null; function shopFit() { const w = !freeT || freeT.w / freeT.h > 1.2; if (w !== wide) { wide = w; teashop.layout(w); } goal.hw = w ? 4.3 : 2.95; }
  function setFree(r) { freeT = r; if (!free.set) { Object.assign(free, r, { set: 1 }); } if (active === shop) shopFit(); }
  function setShop(mode) {
    active = shop; job = null; goal.p.set(0, 3.02, 0); goal.az = 0; goal.el = .05; shopFit(); goal.hh = 3.1; snapCam = true;
  }
  let snapCam = false, nf = 0;
  const EL = .215, HW = 4.75, stationC = i => ST[i].to(.45, .9);
  function stationGoal(i) { const s = ST[i]; const c = stationC(i); goal.p.set(c[0], GROUND + 1.75, c[1]); goal.az = s.az; goal.el = EL; goal.hw = HW; goal.hh = 3.55; }
  function placeTruck() { const p = route.getPointAt(truckU % 1), t = route.getTangentAt(truckU % 1); truck.position.set(p.x, GROUND + .05, p.z); truck.rotation.y = Math.atan2(t.x, t.z); }
  function goStation(i) { active = island; job = null; truckU = stopU[i]; placeTruck(); stationGoal(i); tod = todT = i; snapCam = true; speed = 1; }

  // 開車到下一站
  function driveTo(i, from) {
    if (host) host.visible = false;
    if (from == null || calm) { goStation(i); return Promise.resolve(); }
    active = island; const a = stopU[from]; let b = stopU[i]; if (b < a) b += 1; const len = (b - a) * route.getLength(), dur = clamp(len / 7.5, 2.6, 4.6), a0 = ST[from].az; let a1 = ST[i].az; while (a1 - a0 > Math.PI) a1 -= TAU; while (a1 - a0 < -Math.PI) a1 += TAU;
    speed = 1; todT = i; const C0 = stationC(from), C1 = stationC(i);
    return new Promise(done => { job = { k: 0, step(dt) { this.k = Math.min(1, this.k + dt * speed / dur); const e = this.k < .5 ? 2 * this.k * this.k : 1 - 2 * (1 - this.k) ** 2; truckU = a + (b - a) * e; placeTruck(); const s0 = C0, s1 = C1, w0 = 1 - sst(0, .32, e), w1 = sst(.62, 1, e), tr = truck.position; goal.p.set(s0[0] * w0 + s1[0] * w1 + tr.x * (1 - w0 - w1), GROUND + 1.75 * (w0 + w1) + .6 * (1 - w0 - w1), s0[1] * w0 + s1[1] * w1 + tr.z * (1 - w0 - w1)); goal.az = lerp(a0, a1, sst(.1, .95, e)); const mid = Math.sin(e * Math.PI); goal.el = EL + mid * .24; goal.hw = HW + mid * 1.2; goal.hh = 3.55 + mid * .9; for (const w of truck.userData.wheels) w.rotation.x += dt * speed * 9 * Math.max(.15, mid); truck.position.y += Math.abs(Math.sin(now * 17)) * .035 * mid; truck.rotation.z = Math.sin(now * 9) * .018 * mid; if (this.k >= 1) { truck.rotation.z = 0; job = null; stationGoal(i); done(); } } }; });
  }
  const skip = () => { speed = 5; };

  function ask(i, who) { for (const k in hosts) hosts[k].visible = false; host = null; if (who !== 'yong') { host = hosts[who]; const [x, z] = ST[i].to(.72, 3.1); host.userData.y0 = GROUND + .33; host.position.set(x, GROUND + .33, z); host.rotation.y = ST[i].az + .1; host.visible = true; } mood(who, 'ask'); moods.who = who; }
  function mood(k, m) { moods[k] = { m, t: now }; }
  function react(ok) { mood(moods.who || 'yong', ok ? 'good' : 'bad'); mood('yong', ok ? 'good' : 'bad'); if (ok) burst(host ? host.position.clone().add(V(0, 2, 0)) : truck.position.clone().add(V(0, 2.6, 0)), 1); }
  function burst(p, s = 1) { if (calm) return; active.add(confetti); confetti.visible = true; confetti.instanceColor.needsUpdate = true; confetti.userData.p = Array.from({ length: 150 }, () => { const a = Math.random() * TAU, u = .5 + Math.random(); return { p: p.clone(), v: V(Math.cos(a) * 2.3 * u * s, (3.6 + Math.random() * 3.4) * Math.sqrt(s), Math.sin(a) * 2.3 * u * s), r: Math.random() * 6, w: (Math.random() - .5) * 14, s }; }); confetti.userData.t = now; }

  // ---- 地圖題
  let prev = null, mapT = 0;
  function pinTexture(ch, col) { const c = document.createElement('canvas'); c.width = 128; c.height = 176; const g = c.getContext('2d'); g.fillStyle = 'rgba(0,0,0,.28)'; g.beginPath(); g.ellipse(64, 168, 15, 6, 0, 0, TAU); g.fill(); g.fillStyle = col; g.beginPath(); g.moveTo(64, 168); g.bezierCurveTo(50, 126, 8, 106, 8, 62); g.arc(64, 62, 56, Math.PI, 0); g.bezierCurveTo(120, 106, 78, 126, 64, 168); g.fill(); g.fillStyle = 'rgba(255,255,255,.28)'; g.beginPath(); g.ellipse(46, 34, 24, 13, -.6, 0, TAU); g.fill(); g.fillStyle = '#fffdf5'; g.beginPath(); g.arc(64, 62, 41, 0, TAU); g.fill(); g.fillStyle = '#26221f'; g.font = '900 58px "TW Round",sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(ch, 64, 66); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; return t; }
  function mapOn(list) { prev = { p: goal.p.clone(), az: goal.az, el: goal.el, hw: goal.hw, hh: goal.hh }; if (host) host.visible = false; goal.p.set(2.5, 0, 1); let az = 0; while (cam.az - az > Math.PI) az += TAU; while (cam.az - az < -Math.PI) az -= TAU; goal.az = az; goal.el = 1.12; goal.hw = 31; goal.hh = 51; mapT = now; pins = list.map(([ , lo, la], i) => { const [x, z] = GX(lo, la), m = new T.Sprite(new T.SpriteMaterial({ map: pinTexture('ABCD'[i], ['#d8322a', '#1f63b0', '#e39a12', '#2f8a50'][i]), depthTest: false, toneMapped: false, fog: false })); m.center.set(.5, .05); m.position.set(x, 1.4, z); m.renderOrder = 9; m.userData = { i, t: now + i * .12 }; island.add(m); return m; }); }
  function mapOff(back = true) { pins.forEach(p => { island.remove(p); p.material.map.dispose(); p.material.dispose(); }); pins = []; if (back && prev) { Object.assign(goal, { az: prev.az, el: prev.el, hw: prev.hw, hh: prev.hh }); goal.p.copy(prev.p); while (goal.az - cam.az > Math.PI) goal.az -= TAU; while (goal.az - cam.az < -Math.PI) goal.az += TAU; if (host) host.visible = true; } prev = null; }
  function mapMark(ok, pick) { pins.forEach((p, i) => { p.material.opacity = i === ok || i === pick ? 1 : .25; p.userData.win = i === ok; }); }
  const mapHide = i => { if (pins[i]) pins[i].visible = false; };
  function pinAt(x, y) { let b = -1, m = 46; pins.forEach((p, i) => { if (!p.visible) return; const q = p.position.clone().project(camera), sx = (q.x + 1) / 2 * W, sy = (1 - q.y) / 2 * H - 20, d = Math.hypot(sx - x, sy - y); if (d < m) m = d, b = i; }); return b; }

  // ---- 擲筊：flat[0..1] 代表平面朝上
  function throwBwei(flat) {
    active.add(bw); bw.visible = true; const t0 = now, dur = calm ? .05 : 1.5;
    return new Promise(done => { bw.userData.step = () => { const e = clamp((now - t0) / dur), D = 9, f = H / 2 / Math.tan(camera.fov * D2R / 2), s = Math.min(free.w * .145, free.h * .17, 120) * D / f, fwd = camera.getWorldDirection(V()), R = V(1, 0, 0).applyQuaternion(camera.quaternion), U = V(0, 1, 0).applyQuaternion(camera.quaternion); bw.position.copy(camera.position).addScaledVector(fwd, D); bw.quaternion.copy(camera.quaternion); bw.children.forEach((m, i) => { const q = clamp((e - i * .06) / .94), b = q < .55 ? 1 - (q / .55) ** 2 : q < .8 ? Math.sin((q - .55) / .25 * Math.PI) * .22 : q < .94 ? Math.sin((q - .8) / .14 * Math.PI) * .06 : 0, x = (i ? 1 : -1) * (1.3 - (1 - q) * .5); m.position.set(x * s, (b * 5 - 1.1 + i * .3) * s, 0); m.scale.setScalar(s); m.rotation.set(.95 + (flat[i] ? Math.PI : 0) + (1 - Math.min(1, q / .8)) * (11 + i * 2), (1 - q) * 3, (i ? -.35 : .3) + (1 - Math.min(1, q / .9)) * 5 * (i ? 1 : -1)); }); if (e >= 1 && done) { const d = done; done = null; d(); } }; });
  }
  const hideBwei = () => { bw.visible = false; bw.userData.step = null; };

  // ---- 茶行：中場、結算
  function half() { setShop('half'); teashop.setTitle(); for (const k in teashop.crew) mood('s_' + k, 'idle'); mood('s_yong', 'ask'); }
  const score = n => teashop.setScore(n);
  function result(n, stay) { if (!stay) setShop('result'); teashop.setScore(n); if (!stay) { for (const k in teashop.crew) mood('s_' + k, 'idle'); return; } for (const k in teashop.crew) mood('s_' + k, n >= 45 ? 'good' : 'ask'); if (n >= 45) burst(V(0, 4.4, 1.6), 1.3); }
  function title() { setShop('title'); teashop.setTitle(); tod = todT = 0; for (const k in teashop.crew) mood('s_' + k, 'idle'); }
  const cheer = k => mood('s_' + k, 'good');

  // 成績圖用的合照：直接把茶行畫進一張 2D 畫布
  function snap(w, h) {
    const o = { a: active, f: { ...free }, d: cam.d, p: cam.p.clone(), az: cam.az, el: cam.el, W, H }; active = shop; W = w; H = h; renderer.setPixelRatio(1); renderer.setSize(w, h, false); Object.assign(free, { x: 0, y: 0, w, h }); teashop.layout(true); wide = null;
    const f = h / 2 / Math.tan(camera.fov * D2R / 2), d = f * Math.max(3.02 / (h / 2), 4.25 / (w / 2)); camera.aspect = w / h; camera.near = d * .15; camera.clearViewOffset(); camera.position.set(0, 3.02 + Math.sin(.05) * d, Math.cos(.05) * d); camera.lookAt(0, 3.02, 0); camera.updateProjectionMatrix(); camera.updateMatrixWorld(); const cv = confetti.visible; confetti.visible = false; renderer.shadowMap.autoUpdate = true; post.size(w, h); post.set({ z: d, range: 99, span: 30, dof: 0, rad: .8, ao: tier > 1 ? 0 : 1 }); post.comp.uniforms.vg.value = .3; post.comp.uniforms.bk.value = .5; post.comp.uniforms.ctr.value.set(.5, .5); post.comp.uniforms.asp.value = w / h; post.render(shop, camera); confetti.visible = cv;
    const c = document.createElement('canvas'); c.width = w; c.height = h; c.getContext('2d').drawImage(renderer.domElement, 0, 0, w, h);
    active = o.a; Object.assign(free, o.f); resize(); shopFit(); step(0); draw(); return c;
  }

  function bindDrag(el) {
    let d = null; el.addEventListener('pointerdown', e => { d = { x: e.clientX, y: e.clientY, a: drag.taz, b: drag.tel, t: performance.now() }; try { el.setPointerCapture(e.pointerId); } catch (_) { } });
    el.addEventListener('pointermove', e => { if (!d) { if (e.pointerType === 'mouse' && !calm) { drag.taz = -(e.clientX / W - .5) * .16; drag.tel = (e.clientY / H - .5) * .06; } return; } drag.taz = clamp(d.a - (e.clientX - d.x) * .0045, -.75, .75); drag.tel = clamp(d.b + (e.clientY - d.y) * .003, -.18, .4); });
    const up = e => { if (!d) return; if (Math.hypot(e.clientX - d.x, e.clientY - d.y) < 9 && performance.now() - d.t < 600) { const i = pins.length ? pinAt(e.clientX, e.clientY) : -1; api.onTap && api.onTap(i, e.clientX, e.clientY); } d = null; }; el.addEventListener('pointerup', up); el.addEventListener('pointercancel', () => d = null);
  }

  // ---- 主迴圈
  let last = 0, acc = 0, frames = 0, grace = 0;
  function loop(ms) {
    requestAnimationFrame(loop); const raw = (ms - last) / 1000; last = ms; if (document.hidden) return; const dt = Math.min(.05, raw || .016); now += dt;
    if (raw < .25 && grace++ > 40) { acc += raw; if (++frames === 50) { const a = acc / 50; if (a > 1 / 33 && tier < 3) { tier++; if (tier === 3) for (const s of [shop, island]) s.userData.sun.castShadow = false; for (const s of [shop, island]) { const l = s.userData.sun; if (tier === 2) { l.shadow.mapSize.setScalar(1024); l.shadow.map?.dispose(); l.shadow.map = null; } } resize(); } frames = 0; acc = 0; grace = 0; } }
    step(dt); draw();
  }
  function step(dt) {
    if (job) job.step(dt); const k = 1 - Math.exp(-dt * 3.4), kf = 1 - Math.exp(-dt * 6);
    if (freeT) for (const q of ['x', 'y', 'w', 'h']) free[q] += (freeT[q] - free[q]) * (snapCam ? 1 : kf);
    const dist = fitD(); if (snapCam) { cam.p.copy(goal.p); cam.az = goal.az; cam.el = goal.el; cam.d = dist * (calm ? 1 : 1.12); drag.taz = drag.tel = 0; snapCam = false; } else { const kk = job ? 1 - Math.exp(-dt * 7) : k; cam.p.lerp(goal.p, kk); cam.az += (goal.az - cam.az) * kk; cam.el += (goal.el - cam.el) * kk; cam.d += (dist - cam.d) * k; }
    drag.az += (drag.taz - drag.az) * kf; drag.el += (drag.tel - drag.el) * kf; const inShop = active === shop, sw = calm || pins.length ? 0 : Math.sin(now * .22) * (inShop ? .035 : .06), lim = inShop ? .5 : 1, az = cam.az + drag.az * lim * (pins.length ? .25 : 1) + sw, el = clamp(cam.el + (inShop || pins.length ? 0 : sst(18, 27, cam.d) * .11) + drag.el * (inShop ? .4 : 1), .03, 1.35);
    camera.position.set(cam.p.x + Math.sin(az) * Math.cos(el) * cam.d, cam.p.y + Math.sin(el) * cam.d, cam.p.z + Math.cos(az) * Math.cos(el) * cam.d); camera.lookAt(cam.p);
    camera.near = Math.max(.5, cam.d * .15); camera.setViewOffset(W, H, W / 2 - (free.x + free.w / 2), H / 2 - (free.y + free.h / 2), W, H); camera.updateMatrixWorld();

    if (inShop) { for (const q in teashop.crew) { const m = moods['s_' + q] || { m: 'idle', t: 0 }; Cast.act(teashop.crew[q], m.m, now + q.length, m.t + q.length); } Clay.glow.color.setScalar(1.25); for (const m of Clay.clayMats) m.envMapIntensity = .62; }
    else {
      tod += (todT - tod) * (1 - Math.exp(-dt * .9)); skyAt(tod); const u = island.userData, far = pins.length || goal.hw > 20; skyMat.uniforms.n.value = night; skyMat.uniforms.t.value = now; u.dome.position.copy(camera.position);
      u.hemi.color.copy(sky.top).lerp(new T.Color(1, 1, 1), .62 - night * .34); u.hemi.groundColor.copy(sky.hor).multiplyScalar(.62); u.hemi.intensity = sky.am; u.sun.color.copy(sky.sun); u.sun.intensity = sky.si;
      const sa = cam.az - .95, se = sky.el * D2R, R = far ? 60 : 9.5 + cam.d * .05; u.sun.target.position.copy(cam.p); u.rim.target.position.copy(cam.p); u.rim.position.set(cam.p.x + Math.sin(cam.az + 2.5) * 30, cam.p.y + 16, cam.p.z + Math.cos(cam.az + 2.5) * 30); u.rim.color.copy(sky.top).lerp(sky.hor, .55); u.rim.intensity = lerp(1.1, 1.5, night); u.sun.position.set(cam.p.x + Math.sin(sa) * Math.cos(se) * 90, cam.p.y + Math.sin(se) * 90, cam.p.z + Math.cos(sa) * Math.cos(se) * 90); const sc = u.sun.shadow.camera; if (sc.right !== R) { sc.left = -R; sc.right = R; sc.top = R; sc.bottom = -R; sc.near = 1; sc.far = 190; sc.updateProjectionMatrix(); }
      u.pt.intensity = night * 52; u.pt.position.copy(cam.p).add(V(Math.sin(cam.az) * 5.4, 3.4, Math.cos(cam.az) * 5.4));
      island.fog.color.copy(sky.hor).multiplyScalar(1.2); skyMat.uniforms.sd.value.copy(u.sun.position).sub(u.sun.target.position).normalize(); island.fog.near = cam.d + (far ? 120 : 16); island.fog.far = cam.d + (far ? 400 : 120); seaMat.userData.u.uT.value = now;
      Clay.glow.color.setScalar(lerp(.82, 1.75, night)); for (const m of Clay.clayMats) m.envMapIntensity = lerp(.55, .26, night); for (const m of Models.signMats) m.emissiveIntensity = night * .55;
      stations.forEach((g, i) => { const d = Math.hypot(ST[i].x - cam.p.x, ST[i].z - cam.p.z); g.visible = far || d < 34; const gv = groves[i]; gv.visible = far || d < 44; if (gv.visible) { const hi = !far && d < 25; for (const m of gv.userData.lod[0]) m.visible = hi; for (const m of gv.userData.lod[1]) m.visible = !hi; for (const m of gv.children) if (m.userData.detail) m.visible = !far && d < 17; } if (d < 15 && !calm) g.userData.tick(now, dt, night); });
      clouds.forEach((c, i) => { c.position.x += dt * .22; if (c.position.x > 32) c.position.x = -30; const a = V().subVectors(cam.p, camera.position), L = a.length(), b = V().subVectors(c.position, camera.position), t = clamp(b.dot(a) / (L * L)), q = b.addScaledVector(a, -t).length(); c.visible = !far && q > 5.5 + cam.d * .1; });
      const y = truck.userData.yong, m = moods.yong || { m: 'idle', t: 0 }; y.userData.y0 = .5; Cast.act(y, m.m, now, m.t); let ty = cam.az - truck.rotation.y - .12; while (ty > Math.PI) ty -= TAU; while (ty < -Math.PI) ty += TAU; if (job) ty = 0; let dy = ty - y.rotation.y; while (dy > Math.PI) dy -= TAU; while (dy < -Math.PI) dy += TAU; y.rotation.y += dy * k;
      if (host && host.visible) { const q = moods[moods.who] || { m: 'idle', t: 0 }; Cast.act(host, q.m, now, q.t); }
      const ps = cam.d * Math.tan(camera.fov * D2R / 2) * 2 / H * 58; pins.forEach(p => { const e = clamp((now - p.userData.t) * 3), b = e < 1 ? 1 + Math.sin(e * 5) * .25 * (1 - e) : 1; p.scale.set(ps * .727 * e * b, ps * e * b, 1); p.position.y = 1.4 + (p.userData.win ? Math.abs(Math.sin(now * 5)) * 2.5 : 0); });
    }
    if (confetti.visible) { const M = new T.Matrix4(), q = new T.Quaternion(), a = now - confetti.userData.t; confetti.userData.p.forEach((c, i) => { c.v.y -= dt * 7.5; c.v.multiplyScalar(1 - dt * 1.1); c.p.addScaledVector(c.v, dt); c.r += c.w * dt; const s = Math.min(1, Math.max(0, 3.6 - a)) * c.s; M.compose(c.p, q.setFromEuler(new T.Euler(c.r, c.r * .7, 0)), V(s, s, s)); confetti.setMatrixAt(i, M); }); confetti.instanceMatrix.needsUpdate = true; if (a > 3.6) confetti.visible = false; }
    if (bw.visible && bw.userData.step) bw.userData.step();
  }
  function draw() {
    renderer.shadowMap.autoUpdate = !(pins.length && now - mapT > 3);   // 看地圖時畫面不動，影子算一次就好
if (tier > 2) { renderer.setRenderTarget(null); renderer.render(active, camera); return; }
    const sh = active === shop, mp = !sh && (pins.length || goal.hw > 20), u = post.comp.uniforms;
    renderer.shadowMap.autoUpdate = nf++ % (mp && !job ? 12 : lowPower ? 2 : 1) === 0;   // 畫面幾乎不動時，影子不用每格重畫
    post.set({ z: cam.d, range: 5.4, span: 32, dof: sh || mp || tier > 1 ? 0 : 1, rad: sh ? .8 : mp ? 2.4 : .9, ao: tier > 1 ? 0 : sh ? 1 : mp ? .75 : .95 }); u.vg.value = sh ? .42 : .2; u.bk.value = sh ? .42 : lerp(.4, .8, night); u.tone.value = sh ? .4 : 0; u.ctr.value.set((free.x + free.w / 2) / W, 1 - (free.y + free.h / 2) / H); u.asp.value = W / H; post.render(active, camera);
  }

  const api = { init, resize, setFree, title, half, result, score, cheer, goStation, driveTo, skip, ask, react, mapOn, mapOff, mapMark, mapHide, throwBwei, hideBwei, burst, snap, onTap: null, get driving() { return !!job; }, get night() { return sst(7.6, 10, todT); }, get tier() { return tier; }, set tier(v) { tier = v; resize(); }, debug: { cam, goal, step, draw, get r() { return renderer; }, get pins() { return pins.map(p => { const q = p.position.clone().project(camera); return [(q.x + 1) / 2 * W, (1 - q.y) / 2 * H]; }); }, get scene() { return active; }, set tod(v) { tod = todT = v; } } };
  return api;
})();
